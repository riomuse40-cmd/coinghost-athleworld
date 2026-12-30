// Payoff-cadence measurement (2026-12-22): a proxy for
// ドパ in the first 30 minutes from a fresh save. It does
// not prove feel. It measures when visible payoff events
// land — lap lump sums, purchases, technique/floor
// unlocks — under shipped price/payout formulas.
//
// Models follow the standing pace premises recorded in
// DATA-PLAN.md:
//   optimal - 4.5s lap, 5.0s cycle, 4s purchase travel,
//             beam-search buying over shipped formulas
//   normal  - 5.5s lap, 6.5s cycle, 8s purchase travel,
//             shortest-payback buying
//   slow    - 7.5s lap, 10s cycle, 15s purchase travel,
//             shortest-payback buying
//   cheap   - normal pace, cheapest affordable purchase
//             first, saving once half the technique price
//             is in hand
//   save    - normal pace, no intermediate purchases
//             (sensitivity: lap rewards alone)
//
// Timeline allowances: 20s orientation at the start and
// 20s floor transition, plus per-model purchase travel.
// Ghost income accrues continuously in the purse; lap
// rewards land as one lump sum at each lap completion.
//
//   bun sim/payoff-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; never ships in the bundle.

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 4, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) failures++;
}
const fmt = (n: number) => Math.round(n).toLocaleString("ja-JP");
const mmss = (min: number) => {
  const sec = Math.round(min * 60);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

function makeGame(mutate?: (save: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

// ---------- economy state driven through shipped formulas ----------
type State = {
  perks: Record<string, number>;
  unit: Record<string, number>;
  ghosts: Record<string, number>;
  gspeed: Record<string, number>;
  purse: number;
  time: number; // minutes
  path: string[];
};
type EventKind = "start" | "reward" | "purchase" | "unlock";
interface PayEvent {
  t: number; // minutes
  kind: EventKind;
  label: string;
  amount: number;
}

interface PaceModel {
  lapSec: number; // best lap: speed bonus + shadow-fox pace
  cycleSec: number; // full lap cycle incl. return to start
  travelSec: number; // workshop travel per purchase
}
const OPTIMAL: PaceModel = { lapSec: 4.5, cycleSec: 5.0, travelSec: 4 };
const NORMAL: PaceModel = { lapSec: 5.5, cycleSec: 6.5, travelSec: 8 };
const SLOW: PaceModel = { lapSec: 7.5, cycleSec: 10, travelSec: 15 };

const g = makeGame();
const RELEVANT = new Set(["coinbag", "fortune", "shadowbell", "timebonus",
  "merchant", "ghostcall", "unitcraft", "emblembonus", "luck",
  "ghostnest", "crownstamp", "shadowclone"]);

function applyState(f: number, st: State, model: PaceModel) {
  g.save.perks = { ...st.perks };
  g.save.unit = { ...st.unit };
  g.save.ghosts = { ...st.ghosts };
  g.save.ghostSpeed = { ...st.gspeed };
  g.save.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
  g.save.discovered = Array.from({ length: f }, (_, i) => i + 1);
  g.save.priceSeen = [...g.save.discovered];
  g.save.best = {};
  for (let i = 1; i <= f; i++) g.save.best[String(i)] = { time: model.lapSec, rec: [] };
  g.infoCache.clear(); g.bubbleCache = null; g.ghostEcon.clear();
}
function incomePerMin(f: number, st: State, model: PaceModel) {
  applyState(f, st, model);
  const c = G.COURSES[f - 1];
  const t = model.lapSec;
  const base = g.clearBase(f);
  const own = base * (1 +
    g.speedBonusRate(t, c.par) *
      (1 + 0.15 * (st.perks.timebonus ?? 0) +
        0.2 * (st.perks.lapbell ?? 0)) +
    G.luckChance(st.perks.luck ?? 0) * G.luckBonusRate(st.perks.luck ?? 0)
  ) * 60 / model.cycleSec;
  return own + g.ghostRate();
}
function ghostPerMin(f: number, st: State, model: PaceModel) {
  applyState(f, st, model);
  return g.ghostRate();
}
interface Candidate {
  key: string;
  name: string;
  cost: number;
  apply: (s: State) => void;
  level: (s: State) => number;
}
function candidates(f: number, st: State, model: PaceModel): Candidate[] {
  applyState(f, st, model);
  const out: Candidate[] = [];
  for (const def of G.PERKS) {
    if (def.stage > f || !RELEVANT.has(def.id)) continue;
    const lv = st.perks[def.id] ?? 0;
    out.push({
      key: `p:${def.id}`,
      name: def.name,
      cost: Math.pow(10, g.priceLog(G.perkCostLog(def, lv), def.stage)),
      apply: (s) => { s.perks[def.id] = (s.perks[def.id] ?? 0) + 1; },
      level: (s) => s.perks[def.id] ?? 0,
    });
  }
  for (let i = 1; i <= f; i++) {
    const ulv = st.unit[String(i)] ?? 0;
    out.push({
      key: `u:${i}`,
      name: `${i}階の刻印`,
      cost: Math.pow(10, g.unitPriceLog(i, ulv)),
      apply: (s) => { s.unit[String(i)] = (s.unit[String(i)] ?? 0) + 1; },
      level: (s) => s.unit[String(i)] ?? 0,
    });
    out.push({
      key: `g:${i}`,
      name: `${i}階の影狐`,
      cost: g.ghostCost(i),
      apply: (s) => { s.ghosts[String(i)] = (s.ghosts[String(i)] ?? 0) + 1; },
      level: (s) => s.ghosts[String(i)] ?? 0,
    });
    const slv = st.gspeed[String(i)] ?? 0;
    out.push({
      key: `s:${i}`,
      name: `${i}階の影狐の速さ`,
      cost: Math.pow(10, g.priceLog(G.ghostSpeedCostLog(i, slv), i)),
      apply: (s) => { s.gspeed[String(i)] = (s.gspeed[String(i)] ?? 0) + 1; },
      level: (s) => s.gspeed[String(i)] ?? 0,
    });
  }
  return out;
}
const clone = (st: State): State => ({
  perks: { ...st.perks }, unit: { ...st.unit },
  ghosts: { ...st.ghosts }, gspeed: { ...st.gspeed },
  purse: st.purse, time: st.time, path: [...st.path],
});
const sig = (st: State) => [
  ...Object.entries(st.perks).sort().map(([k, v]) => `${k}${v}`),
  ...Object.entries(st.unit).sort().map(([k, v]) => `u${k}:${v}`),
  ...Object.entries(st.ghosts).sort().map(([k, v]) => `g${k}:${v}`),
  ...Object.entries(st.gspeed).sort().map(([k, v]) => `s${k}:${v}`),
].join(",");

// Beam segment: arrival -> technique purchase (floor 6:
// one lap), as in main-pace-sim. Returns the finishing
// state; the purchase path is replayed below for events.
function segment(f: number, start: State, model: PaceModel) {
  const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
  if (!sold) {
    const st = clone(start);
    st.time += model.cycleSec / 60;
    st.purse += incomePerMin(f, st, model) * model.cycleSec / 60;
    return { state: st, paid: 0, buys: 0 };
  }
  const techCost = (st: State) => {
    applyState(f, st, model);
    return g.price(sold.cost, sold.soldAt);
  };
  let best: { state: State; paid: number; buys: number } | null = null;
  const finish = (st: State, buys: number) => {
    const cost = techCost(st);
    const inc = incomePerMin(f, st, model);
    const wait = Math.max(0, cost - st.purse) / inc;
    const done = clone(st);
    done.time += wait;
    done.path.push(`技:${sold.name}`);
    done.purse = Math.max(0, st.purse + wait * inc - cost);
    if (!best || done.time < best.state.time)
      best = { state: done, paid: cost, buys };
  };
  let beam: { st: State; buys: number }[] = [{ st: clone(start), buys: 0 }];
  finish(start, 0);
  for (let depth = 0; depth < 500 && beam.length; depth++) {
    const cand: { st: State; buys: number; score: number }[] = [];
    const seen = new Set<string>();
    for (const node of beam) {
      const inc = incomePerMin(f, node.st, model);
      for (const c of candidates(f, node.st, model)) {
        const wait = Math.max(0, c.cost - node.st.purse) / inc;
        const next = clone(node.st);
        next.time += wait;
        next.path.push(c.key);
        next.purse = Math.max(0, node.st.purse + wait * inc - c.cost);
        c.apply(next);
        const key = sig(next);
        if (seen.has(key)) continue;
        seen.add(key);
        const nInc = incomePerMin(f, next, model);
        const score = next.time +
          Math.max(0, techCost(next) - next.purse) / nInc;
        cand.push({ st: next, buys: node.buys + 1, score });
      }
    }
    cand.sort((a, b) => a.score - b.score);
    beam = [];
    for (const c of cand) {
      if (best && c.st.time >= (best as any).state.time) continue;
      finish(c.st, c.buys);
      beam.push({ st: c.st, buys: c.buys });
      if (beam.length >= 140) break;
    }
  }
  return best as { state: State; paid: number; buys: number };
}

// Advance through a waiting stretch, landing one lap
// lump sum per lap completion.
function advanceLaps(
  st: State, f: number, model: PaceModel,
  waitMin: number, events: PayEvent[], firstLapBonus: { done: boolean },
) {
  const inc = incomePerMin(f, st, model);
  const ghost = ghostPerMin(f, st, model);
  const lapSec = model.cycleSec;
  const ownPayout = (inc - ghost) * lapSec / 60;
  const ghostPayout = ghost * lapSec / 60;
  const start = st.time;
  const end = start + waitMin;
  for (let t = start + lapSec / 60; t <= end + 1e-9; t += lapSec / 60) {
    events.push({
      t, kind: "reward",
      label: ghostPayout > 0 ? `${f}階周回+影狐` : `${f}階周回`,
      amount: ownPayout + ghostPayout,
    });
    if (!firstLapBonus.done) {
      firstLapBonus.done = true;
      applyState(f, st, model);
      events.push({
        t, kind: "unlock",
        label: `${f}階初回クリア`,
        amount: g.clearBase(f),
      });
    }
  }
  st.purse += waitMin * inc;
  st.time = end;
}

function beamTimeline(model: PaceModel) {
  const events: PayEvent[] = [
    { t: 0, kind: "start", label: "新規開始（150枚）", amount: 150 },
  ];
  let st: State = {
    perks: {}, unit: {}, ghosts: {}, gspeed: {},
    purse: 150, time: 20 / 60, path: [],
  };
  let techniqueAt = -1;
  for (let f = 1; f <= 6 && st.time < 45; f++) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    const r = segment(f, st, model);
    const path = r.state.path.slice(st.path.length);
    const firstLapBonus = { done: f === 1 ? false : false };
    // Replay the beam path to land purchase events.
    const replay = clone(st);
    for (const key of path) {
      if (key.startsWith("技:")) {
        applyState(f, replay, model);
        const cost = g.price(sold.cost, sold.soldAt);
        const inc = incomePerMin(f, replay, model);
        const wait = Math.max(0, cost - replay.purse) / inc;
        advanceLaps(replay, f, model, wait, events, firstLapBonus);
        replay.purse -= cost;
        events.push({
          t: replay.time, kind: "unlock",
          label: `${sold.name}を覚えた`, amount: cost,
        });
        if (techniqueAt < 0) techniqueAt = replay.time;
        // floor transition: ghost income only, no laps
        replay.purse += ghostPerMin(f, replay, model) * 20 / 60;
        replay.time += 20 / 60;
        if (f < 6) events.push({
          t: replay.time, kind: "unlock",
          label: `${f + 1}階へ到達`, amount: 0,
        });
      } else {
        const cand = candidates(f, replay, model).find((c) => c.key === key);
        if (!cand) continue;
        const inc = incomePerMin(f, replay, model);
        const wait = Math.max(0, cand.cost - replay.purse) / inc;
        advanceLaps(replay, f, model, wait, events, firstLapBonus);
        replay.purse -= cand.cost;
        cand.apply(replay);
        events.push({
          t: replay.time, kind: "purchase",
          label: `${cand.name} Lv${cand.level(replay)}`,
          amount: cand.cost,
        });
        replay.purse += ghostPerMin(f, replay, model) * model.travelSec / 60;
        replay.time += model.travelSec / 60;
      }
    }
    if (!sold) {
      advanceLaps(replay, f, model, model.cycleSec / 60, events, firstLapBonus);
    }
    st = { ...r.state, time: replay.time, purse: replay.purse };
    if (st.time >= 30 && f >= 1) {
      // keep going only until the technique lands, for
      // the technique-time readout; events past 30 are
      // filtered by the metrics
      if (techniqueAt >= 0) break;
    }
  }
  return { events, techniqueAt, endState: st };
}

function greedyTimeline(mode: "payback" | "cheap" | "save", model: PaceModel) {
  const events: PayEvent[] = [
    { t: 0, kind: "start", label: "新規開始（150枚）", amount: 150 },
  ];
  const st: State = {
    perks: {}, unit: {}, ghosts: {}, gspeed: {},
    purse: 150, time: 20 / 60, path: [],
  };
  let techniqueAt = -1;
  for (let f = 1; f <= 6 && st.time < 45; f++) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    const firstLapBonus = { done: false };
    let guard = 0;
    while (st.time < 45 && guard++ < 20000) {
      if (sold) {
        applyState(f, st, model);
        const techCost = g.price(sold.cost, sold.soldAt);
        if (st.purse >= techCost) {
          st.purse -= techCost;
          events.push({
            t: st.time, kind: "unlock",
            label: `${sold.name}を覚えた`, amount: techCost,
          });
          if (techniqueAt < 0) techniqueAt = st.time;
          st.purse += ghostPerMin(f, st, model) * 20 / 60;
          st.time += 20 / 60;
          if (f < 6) events.push({
            t: st.time, kind: "unlock",
            label: `${f + 1}階へ到達`, amount: 0,
          });
          break;
        }
        if (mode !== "save") {
          const affordable = candidates(f, st, model)
            .filter((c) => c.cost <= st.purse);
          let cand: Candidate | undefined;
          if (mode === "cheap") {
            cand = affordable.sort((a, b) => a.cost - b.cost)[0];
          } else {
            const baseInc = incomePerMin(f, st, model);
            cand = affordable
              .map((c) => {
                const next = clone(st);
                c.apply(next);
                const delta = incomePerMin(f, next, model) - baseInc;
                return { c, payback: delta > 0 ? c.cost / delta : Infinity };
              })
              .filter((x) => Number.isFinite(x.payback))
              .sort((a, b) => a.payback - b.payback)[0]?.c;
          }
          const reserve = mode === "cheap" ? 0.55 : 0.75;
          if (cand && st.purse < techCost * reserve) {
            st.purse -= cand.cost;
            cand.apply(st);
            events.push({
              t: st.time, kind: "purchase",
              label: `${cand.name} Lv${cand.level(st)}`,
              amount: cand.cost,
            });
            st.purse += ghostPerMin(f, st, model) * model.travelSec / 60;
            st.time += model.travelSec / 60;
            continue;
          }
        }
      }
      advanceLaps(st, f, model, model.cycleSec / 60, events, firstLapBonus);
      if (!sold) break;
    }
    if (techniqueAt >= 0 && st.time >= 30) break;
  }
  return { events, techniqueAt, endState: st };
}

interface Metrics {
  events: PayEvent[];
  rewardCount: number;
  purchaseCount: number;
  unlockCount: number;
  firstReward: number;
  firstPurchase: number;
  rewardGapMax: number;
  rewardGapAfterFirstMax: number;
  rewardGapP90: number;
  payoffGapAfterFirstMax: number;
  buyGapMax: number;
  buyGapP90: number;
  buyGapWhere: string;
  bins: number[]; // purchase+unlock per 5-minute bin
  rewardBins: number[];
}
function percentileOf(values: number[], q: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.min(sorted.length - 1, lo + 1);
  return (sorted[lo] as number) * (1 - (pos - lo)) +
    (sorted[hi] as number) * (pos - lo);
}
function metrics(all: PayEvent[]): Metrics {
  const events = all
    .filter((e) => e.t <= 30)
    .sort((a, b) => a.t - b.t);
  const rewards = events.filter((e) => e.kind === "reward");
  const buys = events.filter(
    (e) => e.kind === "purchase" || e.kind === "unlock");
  const gapsOf = (list: PayEvent[]) => {
    const gaps: number[] = [];
    let prev = 0;
    for (const e of list) {
      gaps.push((e.t - prev) * 60);
      prev = e.t;
    }
    return gaps;
  };
  const rewardGaps = gapsOf(rewards);
  const buyGaps = gapsOf(buys);
  // a shopping spree emits purchases instead of lap
  // rewards; the dead-air measure is the gap with no
  // reward, purchase or unlock at all
  const payoffGaps = gapsOf(events.filter((e) => e.kind !== "start"));
  let buyGapWhere = "";
  {
    let prev = 0;
    let prevLabel = "新規開始";
    let worst = -1;
    for (const e of buys) {
      const gap = (e.t - prev) * 60;
      if (gap > worst) {
        worst = gap;
        buyGapWhere = `${prevLabel}（${mmss(prev)}）→${e.label}（${mmss(e.t)}）`;
      }
      prev = e.t;
      prevLabel = e.label;
    }
  }
  const bins = Array.from({ length: 6 }, (_, i) =>
    buys.filter((e) => e.t >= i * 5 && e.t < (i + 1) * 5).length);
  const rewardBins = Array.from({ length: 6 }, (_, i) =>
    rewards.filter((e) => e.t >= i * 5 && e.t < (i + 1) * 5).length);
  return {
    events,
    rewardCount: rewards.length,
    purchaseCount: events.filter((e) => e.kind === "purchase").length,
    unlockCount: events.filter((e) => e.kind === "unlock").length,
    firstReward: rewards[0] ? rewards[0].t * 60 : -1,
    firstPurchase: buys[0] ? buys[0].t * 60 : -1,
    rewardGapMax: rewardGaps.length ? Math.max(...rewardGaps) : -1,
    rewardGapAfterFirstMax: rewardGaps.length > 1
      ? Math.max(...rewardGaps.slice(1)) : 0,
    rewardGapP90: percentileOf(rewardGaps, 0.9),
    payoffGapAfterFirstMax: payoffGaps.length > 1
      ? Math.max(...payoffGaps.slice(1)) : 0,
    buyGapMax: buyGaps.length ? Math.max(...buyGaps) : -1,
    buyGapP90: percentileOf(buyGaps, 0.9),
    buyGapWhere,
    bins,
    rewardBins,
  };
}

const MODELS: {
  name: string;
  run: () => { events: PayEvent[]; techniqueAt: number };
}[] = [
  { name: "最適・beam買い", run: () => beamTimeline(OPTIMAL) },
  { name: "普通・beam買い", run: () => beamTimeline(NORMAL) },
  { name: "普通・回収期間順", run: () => greedyTimeline("payback", NORMAL) },
  { name: "遅い・回収期間順", run: () => greedyTimeline("payback", SLOW) },
  { name: "普通・安い順買い", run: () => greedyTimeline("cheap", NORMAL) },
  { name: "普通・買わずに貯める", run: () => greedyTimeline("save", NORMAL) },
];

const results = new Map<string, { m: Metrics; techniqueAt: number }>();
for (const model of MODELS) {
  const { events, techniqueAt } = model.run();
  const m = metrics(events);
  results.set(model.name, { m, techniqueAt });
  console.log(`== ${model.name} ==`);
  console.log(
    `報酬${m.rewardCount}回 購入${m.purchaseCount}回 解放${m.unlockCount}回 ` +
    `初報酬${m.firstReward.toFixed(1)}秒 初購入/解放${m.firstPurchase.toFixed(1)}秒 ` +
    `二段ジャンプ${techniqueAt >= 0 ? mmss(techniqueAt) : "45分超"}`);
  console.log(
    `報酬間隔 p90=${m.rewardGapP90.toFixed(1)}秒 最大=${m.rewardGapMax.toFixed(1)}秒 ` +
    `無報酬区間最大=${m.payoffGapAfterFirstMax.toFixed(1)}秒 / ` +
    `購入・解放間隔 p90=${m.buyGapP90.toFixed(1)}秒 最大=${m.buyGapMax.toFixed(1)}秒 ` +
    `（${m.buyGapWhere}）`);
  console.log(
    `5分ごとの購入・解放 ${m.bins.join("/")} / 報酬 ${m.rewardBins.join("/")}`);
  const buys = m.events.filter(
    (e) => e.kind === "purchase" || e.kind === "unlock");
  console.log(
    "購入・解放の流れ: " +
    buys.slice(0, 24).map((e) => `${mmss(e.t)} ${e.label}`).join(" → ") +
    (buys.length > 24 ? ` → …（全${buys.length}件）` : ""));
}

// Bands: the standing goals are a newcomer grasping the
// loop in 5 minutes and wanting to continue 30 minutes
// toward 二段ジャンプ (reaching it inside 30 minutes is
// not the stated goal). Proxy bands for the first
// 30 minutes: first reward inside a minute, no reward
// gap over 30s after the first while lapping (35s at
// slow pace), and a purchase/unlock at least every
// 5 minutes in the greedy buying models. Beam buying is
// the saving extreme: it deliberately skips cheap
// purchases to compound the stamp, so its purchase gap
// is recorded as a choice, with lap rewards landing
// throughout the gap.
for (const name of ["最適・beam買い", "普通・beam買い",
  "普通・回収期間順", "普通・安い順買い"]) {
  const { m } = results.get(name) as { m: Metrics; techniqueAt: number };
  check(`${name} 初報酬60秒以内・初回後の報酬間隔最大30秒以内`,
    m.firstReward >= 0 && m.firstReward <= 60 &&
      m.payoffGapAfterFirstMax <= 30,
    `初報酬${m.firstReward.toFixed(1)}秒 初回後無報酬区間最大${m.payoffGapAfterFirstMax.toFixed(1)}秒`);
}
for (const name of ["普通・回収期間順", "普通・安い順買い"]) {
  const { m } = results.get(name) as { m: Metrics; techniqueAt: number };
  check(`${name} 購入・解放の最大間隔5分以内・各5分に1件以上`,
    m.buyGapMax <= 300 && m.bins.every((n) => n >= 1),
    `最大間隔${m.buyGapMax.toFixed(1)}秒（${m.buyGapWhere}） bins=${m.bins.join("/")}`);
}
{
  const slow = results.get("遅い・回収期間順") as
    { m: Metrics; techniqueAt: number };
  check("遅いモデル 初報酬60秒以内・初回後の報酬間隔最大35秒以内",
    slow.m.firstReward >= 0 && slow.m.firstReward <= 60 &&
      slow.m.payoffGapAfterFirstMax <= 35,
    `初報酬${slow.m.firstReward.toFixed(1)}秒 初回後無報酬区間最大${slow.m.payoffGapAfterFirstMax.toFixed(1)}秒`);
  check("遅いモデル 購入・解放の最大間隔5分以内・各5分に1件以上",
    slow.m.buyGapMax <= 300 && slow.m.bins.every((n) => n >= 1),
    `最大間隔${slow.m.buyGapMax.toFixed(1)}秒（${slow.m.buyGapWhere}） bins=${slow.m.bins.join("/")}`);
}
{
  const optimal = results.get("最適・beam買い") as
    { m: Metrics; techniqueAt: number };
  const normalBeam = results.get("普通・beam買い") as
    { m: Metrics; techniqueAt: number };
  const normal = results.get("普通・回収期間順") as
    { m: Metrics; techniqueAt: number };
  const firstGhost = normal.m.events.find(
    (e) => e.label === "1階の影狐 Lv1");
  check("普通モデル 影狐1体目が5分の理解窓以内",
    !!firstGhost && firstGhost.t <= 5,
    `影狐1体目${firstGhost ? mmss(firstGhost.t) : "30分超"}`);
  check("beam買いの貯蓄区間も周回報酬が続く",
    optimal.m.payoffGapAfterFirstMax <= 30 &&
      normalBeam.m.payoffGapAfterFirstMax <= 30 &&
      optimal.m.bins.every((n) => n >= 1),
    `最適 購入最大間隔${optimal.m.buyGapMax.toFixed(1)}秒 二段${mmss(optimal.techniqueAt)} / ` +
    `普通 購入最大間隔${normalBeam.m.buyGapMax.toFixed(1)}秒 二段${mmss(normalBeam.techniqueAt)} ` +
    `bins=${normalBeam.m.bins.join("/")}（安い購入を飛ばす貯蓄の選択）`);
  const save = results.get("普通・買わずに貯める") as
    { m: Metrics; techniqueAt: number };
  check("買わずに貯める場合も周回報酬は30秒間隔以内",
    save.m.payoffGapAfterFirstMax <= 30 && save.m.rewardCount >= 200,
    `報酬${save.m.rewardCount}回 初回後無報酬区間最大${save.m.payoffGapAfterFirstMax.toFixed(1)}秒 ` +
    `二段ジャンプ${save.techniqueAt >= 0 ? mmss(save.techniqueAt) : "45分超"}（購入間隔はプレイヤーの選択）`);
}

// ---------- core regression ----------
{
  const game = makeGame();
  const step = (inp: any = {}) => {
    const prev = game.input;
    const next = {
      left: false, right: false, down: false,
      jump: false, dash: false, attack: false, ...inp,
    };
    game.input = next;
    if (next.jump && !prev.jump) game.jumpPressed = true;
    if (next.dash && !prev.dash) game.dashPressed = true;
    if (next.down && !prev.down) game.downPressed = true;
    game.update(1 / 60);
    game.jumpPressed = false;
    game.dashPressed = false;
    game.downPressed = false;
    if (game.particles.length > 400) game.particles = [];
  };
  check("核心 新規150枚", game.purse() === 150, `purse=${game.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = game.purse(), lapTime = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = game.px + 17 - 1400, h = 700 - (game.py + 44);
    if (game.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (game.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && game.grounded && cx > 500 &&
        Math.abs(game.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && game.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const clearsBefore = game.save.stats.clears;
    step({ left: dir < 0, right: dir > 0, jump });
    if (game.save.stats.clears === clearsBefore) purseDuring = game.purse();
    if (game.save.stats.clears > clearsBefore) {
      lapTime = game.save.best["1"].time;
      break;
    }
  }
  const base = game.clearBase(1);
  const expected = base +
    Math.round(base * game.speedBonusRate(lapTime, G.courseById(1).par));
  check("核心 1F1周は周回中に入らず一括付与",
    game.save.stats.clears === 1 && purseDuring === 150 &&
      game.purse() === 150 + expected,
    `lap=${lapTime.toFixed(2)}s 基礎=${base} 付与=${game.purse() - 150}`);
  const blk = game.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = game.blockInfo(blk).cost;
  const before = game.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = game.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    step({ left: dir < 0, right: dir > 0, jump: dir === 0 && game.grounded });
    if (game.purse() !== before) { paid = before - game.purse(); break; }
  }
  check("核心 頭突き表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid}`);
  game.save.coins = 10_000_000; game.save.coinExp = 0;
  game.nearBlock = blk;
  const quote = game.bulkQuote(blk, 10);
  const beforeBulk = game.purse();
  const ok = game.buyBulk("unit", "1", 10);
  check("核心 まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - game.purse(),
    `見積${fmt(quote.total)} 支払${fmt(beforeBulk - game.purse())}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
