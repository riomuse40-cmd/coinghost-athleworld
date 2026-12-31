// Main-stage pace / route / goal measurement: drives the
// shipped Game (real price/payout formulas and real physics)
// headlessly and checks, for floors 1-6,
//   econ  - lap base, speed-bonus cap, first shadow-fox price
//           and coins/min, next-technique tag, and the time
//           from arriving on a floor to affording its
//           technique under three lap-pace models
//           (optimal 4.5s / normal 6.5s / slow = par; the
//           lap seconds are the full cycle incl. re-arm,
//           the speed bonus and the shadow foxes' best time
//           use the same seconds; buying is beam search over
//           the shipped formulas, so times are a near-optimal
//           buying bound, not a real-play proof)
//   price - a tag climbs only with its own level (+ the
//           discovered-stage price level; discount札 only
//           bend tags down), no purchase cap, displayed
//           price = paid, bulk quote = paid
//   route - forward stairs locked until the floor is cleared
//           (technique taken; one lap on floor 6), no move
//           doors anywhere, down by the west edge, workshop left /
//           athletic right, map teleport to cleared floors,
//           descending never plunges into the floor below,
//           pause rescues (stage 1 / this floor's workshop /
//           nearest spawn)
//   goal  - high-speed (dash/glide, coarse dt) passes count,
//           grazes above the flag / under the bridge / east
//           of the seal wall / beside the ledge do not, the
//           reward lands once in a lump sum at the goal and
//           never during the lap, and a 0.8s best is kept
//           as-is and drives the shadow foxes
//   core  - fresh purse 150, floor-1 lap base 27 paid once,
//           workshop block overlap 0, rebirth gated behind
//           the first summit clear (hidden + impossible
//           before, open after and through rebirth, old
//           saves migrated with possessions intact), and
//           the floor-1 duel gate standing only after
//           floor 3's gate is found
//
//   cause - technique-arrival delay attribution (packet
//           main-pace-cause-2026-12-22): formula variants on
//           floor 1 split the 二段ジャンプ delay into buying
//           order (one-step vs three-step lookahead), lap
//           pace / best-time linkage (recorded best 6.03s
//           with the pacing wait inside the lap timer vs
//           the ordinary 5.5s lap / 6.5s cycle premise),
//           and the residual (travel, discrete laps,
//           rounding); then the shipped auto playthrough
//           itself must land 二段 around 30 minutes and
//           the summit in the roughly-five-hour band with
//           no stuck phase, and floor 6 after 壁キック is
//           tabled (seconds, laps, purchases) so the
//           post-acquisition main-course use is a number,
//           not a claim
//
//   bun sim/main-pace-sim.ts
//   SIM_ONLY=econ|price|route|goal|core|cause bun sim/main-pace-sim.ts
//
// Exit code is non-zero if any check fails. Not imported by
// the client; this file never ships in the bundle.

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };

function makeGame(mutate?: (save: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
function step(g: any, inp: Partial<Record<string, boolean>> = {}, dt = 1 / 60) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, ...inp };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(dt);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
const FLOOR_Y = (id: number) => 700 - (id - 1) * 1950;
const OFF = (id: number) => G.FLOOR_OFF[id] ?? 0;
const L = (id: number) => OFF(id) + (id === 1 ? 1400 : 0); // authored local x origin
const fmt = (n: number) => Math.round(n).toLocaleString("ja-JP");

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const ONLY = process.env.SIM_ONLY;

// ---------- econ: static table + beam-search pace ----------
if (!ONLY || ONLY === "econ") {
  console.log("== 階別表（到達直後・強化Lv0・商いの札なし） ==");
  console.log("階 | 周回基礎 | 速度上限+75% | 影狐1体目 | 影狐1周 | 影狐枚/分(最速6.5s) | 次技 | 次技価格");
  for (let f = 1; f <= 6; f++) {
    const g = makeGame((s) => {
      s.discovered = Array.from({ length: f }, (_, i) => i + 1);
      s.priceSeen = [...s.discovered];
      s.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
      s.best[String(f)] = { time: 6.5, rec: [] };
    });
    const c = G.COURSES[f - 1];
    const base = g.clearBase(f);
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    console.log(
      `${f}F ${c.name} | ${fmt(base)}枚 | +${fmt(base * 0.75)}枚 | ${fmt(g.ghostCost(f))}枚 | ` +
      `${fmt(g.ghostPayout(f))}枚 | ${fmt(g.ghostPayout(f) * 60 / 6.5)}枚/分 | ` +
      (sold ? `${sold.name} | ${fmt(g.price(sold.cost, sold.soldAt))}枚` : "なし（1周で頂上ドア） | -"));
  }
  // speed bonus: cap +75%, never negative, at every par
  {
    const g = makeGame();
    let ok = true;
    for (const c of G.COURSES) {
      if (g.speedBonusRate(0, c.par) !== 0.75) ok = false;
      if (g.speedBonusRate(c.par * 3, c.par) !== 0) ok = false;
      if (g.speedBonusRate(c.par, c.par) !== 0) ok = false;
      const mid = g.speedBonusRate(c.par * 0.9, c.par);
      if (mid !== 0) ok = false;
    }
    check("速度ボーナス上限+75%・負なし・parの9割から発生", ok);
  }

  // Beam search over purchase sequences per floor segment,
  // evaluating income/prices with the shipped Game formulas
  // (one Game instance, save fields mutated per node).
  const RELEVANT = new Set(["coinbag", "fortune", "shadowbell", "timebonus",
    "merchant", "ghostcall", "unitcraft", "emblembonus", "luck",
    "ghostnest", "crownstamp", "shadowclone"]);
  const MODELS = [
    { name: "最適4.5s", lap: (_f: number) => 4.5 },
    { name: "普通6.5s", lap: (_f: number) => 6.5 },
    { name: "遅いpar", lap: (f: number) => G.COURSES[f - 1].par },
  ];
  type State = {
    perks: Record<string, number>; unit: Record<string, number>;
    ghosts: Record<string, number>; gspeed: Record<string, number>;
    purse: number; time: number; // minutes
    ghostEarned: number; // shadow-fox coins along the path
    path: string[]; // purchase keys in order
  };
  const g = makeGame();
  function applyState(f: number, st: State, lap: (f: number) => number) {
    g.save.perks = { ...st.perks };
    g.save.unit = { ...st.unit };
    g.save.ghosts = { ...st.ghosts };
    g.save.ghostSpeed = { ...st.gspeed };
    g.save.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
    g.save.discovered = Array.from({ length: f }, (_, i) => i + 1);
    g.save.priceSeen = [...g.save.discovered];
    g.save.best = {};
    for (let i = 1; i <= f; i++) g.save.best[String(i)] = { time: lap(i), rec: [] };
    g.infoCache.clear(); g.bubbleCache = null; g.ghostEcon.clear();
  }
  function incomePerMin(f: number, st: State, lap: (f: number) => number) {
    applyState(f, st, lap);
    const c = G.COURSES[f - 1];
    const t = lap(f);
    const base = g.clearBase(f);
    const own = base * (1 +
      g.speedBonusRate(t, c.par) *
        (1 + 0.15 * (st.perks.timebonus ?? 0) + 0.2 * (st.perks.lapbell ?? 0)) +
      G.luckChance(st.perks.luck ?? 0) * G.luckBonusRate(st.perks.luck ?? 0)
    ) * 60 / t;
    return own + g.ghostRate();
  }
  function ghostPerMin(f: number, st: State, lap: (f: number) => number) {
    applyState(f, st, lap);
    return g.ghostRate();
  }
  function candidates(f: number, st: State) {
    applyState(f, st, () => 6.5); // prices do not depend on lap pace
    const out: { key: string; cost: number; apply: (s: State) => void }[] = [];
    for (const def of G.PERKS) {
      if (def.stage > f || !RELEVANT.has(def.id)) continue;
      const lv = st.perks[def.id] ?? 0;
      out.push({
        key: `p:${def.id}`,
        cost: Math.pow(10, g.priceLog(G.perkCostLog(def, lv), def.stage)),
        apply: (s) => { s.perks[def.id] = (s.perks[def.id] ?? 0) + 1; },
      });
    }
    for (let i = 1; i <= f; i++) {
      const ulv = st.unit[String(i)] ?? 0;
      out.push({
        key: `u:${i}`, cost: Math.pow(10, g.unitPriceLog(i, ulv)),
        apply: (s) => { s.unit[String(i)] = (s.unit[String(i)] ?? 0) + 1; },
      });
      out.push({
        key: `g:${i}`, cost: g.ghostCost(i),
        apply: (s) => { s.ghosts[String(i)] = (s.ghosts[String(i)] ?? 0) + 1; },
      });
      const slv = st.gspeed[String(i)] ?? 0;
      out.push({
        key: `s:${i}`,
        cost: Math.pow(10, g.priceLog(G.ghostSpeedCostLog(i, slv), i)),
        apply: (s) => { s.gspeed[String(i)] = (s.gspeed[String(i)] ?? 0) + 1; },
      });
    }
    return out;
  }
  const clone = (st: State): State => ({
    perks: { ...st.perks }, unit: { ...st.unit },
    ghosts: { ...st.ghosts }, gspeed: { ...st.gspeed },
    purse: st.purse, time: st.time,
    ghostEarned: st.ghostEarned, path: [...st.path],
  });
  const sig = (st: State) => [
    ...Object.entries(st.perks).sort().map(([k, v]) => `${k}${v}`),
    ...Object.entries(st.unit).sort().map(([k, v]) => `u${k}:${v}`),
    ...Object.entries(st.ghosts).sort().map(([k, v]) => `g${k}:${v}`),
    ...Object.entries(st.gspeed).sort().map(([k, v]) => `s${k}:${v}`),
  ].join(",");
  // one floor segment: from arrival state to buying the
  // technique sold here (floor 6: one lap). Returns the
  // finishing state and the price actually paid.
  function segment(f: number, start: State, lap: (f: number) => number) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    if (!sold) { // floor 6: one lap clears it
      const st = clone(start);
      st.time += lap(f) / 60;
      st.ghostEarned += ghostPerMin(f, st, lap) * lap(f) / 60;
      st.purse += incomePerMin(f, st, lap) * lap(f) / 60;
      return { state: st, paid: 0, buys: 0 };
    }
    const techCost = (st: State) => {
      applyState(f, st, lap);
      return g.price(sold.cost, sold.soldAt);
    };
    let best: { state: State; paid: number; buys: number } | null = null;
    const finish = (st: State, buys: number) => {
      const cost = techCost(st);
      const inc = incomePerMin(f, st, lap);
      const wait = Math.max(0, cost - st.purse) / inc;
      const done = clone(st);
      done.time += wait;
      done.ghostEarned += ghostPerMin(f, st, lap) * wait;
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
        const inc = incomePerMin(f, node.st, lap);
        for (const c of candidates(f, node.st)) {
          const wait = Math.max(0, c.cost - node.st.purse) / inc;
          const next = clone(node.st);
          next.time += wait;
          next.ghostEarned += ghostPerMin(f, node.st, lap) * wait;
          next.path.push(c.key);
          next.purse = Math.max(0, node.st.purse + wait * inc - c.cost);
          c.apply(next);
          const key = sig(next);
          if (seen.has(key)) continue;
          seen.add(key);
          const nInc = incomePerMin(f, next, lap);
          const score = next.time +
            Math.max(0, techCost(next) - next.purse) / nInc;
          cand.push({ st: next, buys: node.buys + 1, score });
        }
      }
      cand.sort((a, b) => a.score - b.score);
      beam = [];
      for (const c of cand) {
        // c.score is the stop-buying-now finish, NOT a lower
        // bound: more purchases can still beat it, so it
        // must never prune. Only a node whose elapsed time
        // alone already exceeds the best finish is dead.
        if (best && c.st.time >= (best as any).state.time) continue;
        finish(c.st, c.buys);
        beam.push({ st: c.st, buys: c.buys });
        if (beam.length >= 140) break;
      }
    }
    return best as { state: State; paid: number; buys: number };
  }
  for (const model of MODELS) {
    let st: State = { perks: {}, unit: {}, ghosts: {}, gspeed: {},
      purse: 150, time: 0, ghostEarned: 0, path: [] };
    const rows: string[] = [];
    const segLaps: number[] = [];
    const segIncome: number[] = [];
    let prevTime = 0;
    let prevGhost = 0;
    for (let f = 1; f <= 6; f++) {
      const arrivalPurse = st.purse;
      segIncome.push(incomePerMin(f, st, model.lap));
      const r = segment(f, st, model.lap);
      const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
      const segMin = r.state.time - prevTime;
      const laps = segMin * 60 / model.lap(f);
      segLaps.push(laps);
      rows.push(
        `${f}F到達(所持${fmt(arrivalPurse)}枚)→${sold ? sold.name : "1周クリア"}: ` +
        `${segMin.toFixed(1)}分 (累計${r.state.time.toFixed(1)}分, ` +
        `必要周回${Math.ceil(laps)}周, 影狐収入${fmt(r.state.ghostEarned - prevGhost)}枚` +
        (sold ? `, 支払${fmt(r.paid)}枚, 強化購入${r.buys}回` : "") + `)`);
      prevTime = r.state.time;
      prevGhost = r.state.ghostEarned;
      st = r.state;
    }
    console.log(`-- ${model.name} --`);
    for (const r of rows) console.log("  " + r);
    console.log(`  合計(頂上ドアまで) ${st.time.toFixed(1)}分 = ${(st.time / 60).toFixed(2)}時間（周回のみ）` +
      ` / 非周回+30%目安 ${(st.time * 1.3 / 60).toFixed(2)}時間` +
      ` / 影狐収入合計${fmt(st.ghostEarned)}枚 / 購入順 ${st.path.join("→")}`);
    check(`${model.name} 全階到達`, st.time > 0 && st.time < 60 * 24);
    check(`${model.name} どの区間も収入0で詰まらない`,
      segIncome.every((v) => v > 0),
      segIncome.map((v) => fmt(v)).join("/") + "枚/分");
    // technique segments 1-5: laps needed must not jump
    // more than 3x over the previous segment
    const lapRatios = segLaps.slice(1, 5).map(
      (v, i) => v / (segLaps[i] as number));
    check(`${model.name} 次技までの必要周回数が前区間の3倍以内`,
      lapRatios.every((v) => v <= 3),
      "周回 " + segLaps.slice(0, 5).map((v) => Math.ceil(v)).join("→") +
      " 比率 " + lapRatios.map((v) => v.toFixed(2)).join("/"));
    if (model.name.startsWith("普通")) {
      const hours = st.time / 60;
      // 2026-12-22 価格は購入回数だけ（発見階で上がらない）:
      // 下の階へ戻って買う式モデルは速くなる。実測の自動通し
      // （その階で買う）は下の 4.5〜7.0時間帯チェックが守る。
      check("普通モデル合計が1〜8時間帯（価格は購入回数だけ・戻り買いで速い）",
        hours >= 1 && hours <= 8 && hours * 1.3 <= 8,
        `周回のみ${hours.toFixed(2)}時間 +30%目安${(hours * 1.3).toFixed(2)}時間`);
    }
  }
  // maintained constants: lap base 27, first shadow fox
  // 800 coins paying 55% of the stamp base, altar
  // 30,000,000 x7 per level
  {
    const g0 = makeGame((s) => { s.best["1"] = { time: 6.5, rec: [] }; });
    check("維持仕様 周回基礎27枚・影狐55%/800枚・祭壇3,000万×7",
      g0.clearBase(1) === 27 && g0.ghostCost(1) === 800 &&
      g0.ghostPayout(1) === Math.round(g0.stampBase(1) * 0.55) &&
      G.altarCost(0) === 30_000_000 &&
      G.altarCost(1) === 210_000_000 &&
      G.altarCost(2) === 1_470_000_000,
      `基礎${g0.clearBase(1)} 影狐価格${g0.ghostCost(1)} ` +
      `影狐1周${g0.ghostPayout(1)} 祭壇${G.altarCost(0)}/${G.altarCost(1)}`);
  }
}

// ---------- price: own-level only, no cap, display = paid ----------
if (!ONLY || ONLY === "price") {
  const setup = () => makeGame((s) => {
    s.discovered = [1, 2, 3]; s.priceSeen = [1, 2, 3]; s.cleared = [1, 2];
    s.coins = 1e12;
  });
  const targetPrices = (g: any) => ({
    perk: Math.pow(10, g.priceLog(G.perkCostLog(G.perkById("timebonus"), g.perk("timebonus")), 1)),
    unit: Math.pow(10, g.unitPriceLog(3, g.unitOwned(3))),
    ghost: g.ghostCost(3),
    tech: g.price(G.ABILITIES[2].cost, 3),
  });
  {
    const g = setup();
    const before = targetPrices(g);
    // income explodes and other items level up: no tag may rise
    g.save.perks.coinbag = 40; g.save.perks.fortune = 40;
    g.save.perks.shadowbell = 40; g.save.unit["1"] = 40;
    g.save.ghosts["1"] = 40; g.save.coins = 1e15;
    const after = targetPrices(g);
    check("所得・他項目Lvが増えても価格は上がらない",
      JSON.stringify(before) === JSON.stringify(after),
      JSON.stringify({ before, after }));
    // buying something else (a stamp) moves no other tag
    const unitBlock = g.scene.blocks.find((b: any) => b.kind === "unit" && b.ref === "1");
    g.bonk(unitBlock);
    const afterBuy = targetPrices(g);
    check("他項目を買っても価格は上がらない",
      JSON.stringify(before) === JSON.stringify(afterBuy));
    // own level raises the tag, forever (no cap)
    const g2 = setup();
    const logs = [0, 1, 10, 100, 1000, 10000, 20000].map((lv) =>
      g2.unitPriceLog(3, lv));
    check("刻印価格は自身のLvでのみ上がり上限なし",
      logs.every((v, i) => i === 0 || v > (logs[i - 1] as number)) &&
      logs.every(Number.isFinite), logs.map((v) => v.toFixed(1)).join(" < "));
    const perkLogs = [0, 100, 10000].map((lv) =>
      g2.priceLog(G.perkCostLog(G.perkById("coinbag"), lv), 1));
    const ghostLogs = [0, 100, 10000].map((lv) => g2.ghostCostLog(3, lv));
    check("強化・影狐価格も上限なし",
      perkLogs[2] > perkLogs[1] && ghostLogs[2] > ghostLogs[1]);
    // bulk quote at a huge level still quotes (never sold out)
    g2.save.unit["3"] = 10000;
    g2.save.coins = 1; g2.save.coinExp = 200000;
    const blk = g2.scene.blocks.find((b: any) => b.kind === "unit" && b.ref === "3");
    const q = g2.bulkQuote(blk, 100);
    check("Lv10000でもまとめ買い見積が出る（販売終了なし）",
      q.count === 100 && Number.isFinite(q.totalLog) && q.affordable,
      `totalLog=${q.totalLog.toFixed(1)}`);
  }
  // displayed price = paid, every block kind (floor 2)
  for (const [kind, ref] of [["perk", "merchant"], ["unit", "2"],
    ["ghost", "2"], ["ghostspeed", "2"], ["upgrade", "triple"]] as const) {
    const g = makeGame((s) => {
      s.discovered = [1, 2]; s.priceSeen = [1, 2]; s.cleared = [1];
      s.upgrades.double = 1; s.coins = 1e12;
    });
    const blk = g.scene.blocks.find((b: any) => b.kind === kind && b.ref === ref);
    const shown = g.blockInfo(blk).cost;
    const before = g.purse();
    g.bonk(blk);
    const paid = before - g.purse();
    check(`表示価格=支払い ${kind}:${ref}`, shown === paid,
      `表示${fmt(shown)} 支払${fmt(paid)}`);
  }
  // bulk quote = paid: x10 / x100 / as-many, incl. the
  // discount-deepening merchant batch and shadow foxes
  for (const [kind, ref, count] of [["unit", "2", 10], ["unit", "2", 100],
    ["perk", "merchant", 10], ["ghost", "2", 10]] as const) {
    const g = makeGame((s) => {
      s.discovered = [1, 2]; s.priceSeen = [1, 2]; s.cleared = [1];
      s.upgrades.double = 1; s.coins = 1e14;
    });
    const blk = g.scene.blocks.find((b: any) => b.kind === kind && b.ref === ref);
    g.nearBlock = blk;
    const quote = g.bulkQuote(blk, count);
    if (quote.total > g.purse()) { g.save.coins = quote.total; g.save.coinExp = 0; }
    const before = g.purse();
    const ok = g.buyBulk(kind, ref, count);
    const paid = before - g.purse();
    check(`まとめ買い見積=支払い ${kind}:${ref} x${count}`,
      ok && quote.total === paid, `見積${fmt(quote.total)} 支払${fmt(paid)}`);
  }
  {
    const g = makeGame((s) => {
      s.discovered = [1, 2]; s.priceSeen = [1, 2]; s.cleared = [1];
      s.upgrades.double = 1; s.coins = 1_000_000;
    });
    const blk = g.scene.blocks.find((b: any) => b.kind === "unit" && b.ref === "2");
    g.nearBlock = blk;
    const info = g.bulkInfo();
    const max = info.options[2];
    const before = g.purse();
    const ok = g.buyBulk("unit", "2", max.count);
    const paid = before - g.purse();
    check("まとめ買い買えるだけ見積=支払い",
      ok && max.total === paid && g.purse() < max.next,
      `${max.count}個 見積${fmt(max.total)} 支払${fmt(paid)} 残${fmt(g.purse())} 次${fmt(max.next)}`);
  }
}

// ---------- route: doors, layout, clear, map, rescue ----------
if (!ONLY || ONLY === "route") {
  const probe = makeGame();
  const doors = probe.scene.doors;
  const blocks = probe.scene.blocks;
  for (let f = 1; f <= 6; f++) {
    const F = FLOOR_Y(f), l = L(f);
    const climb = (G.CLIMB_ATHLETIC ?? []).find((t: any) => t.floor === f);
    const floorBlocks = blocks.filter((b: any) => Math.abs(b.floorY - F) < 1);
    const maxBlockRight = Math.max(...floorBlocks.map((b: any) => b.x + 52 - l));
    const cs = probe.courseStart(f);
    console.log(`${f}F 登りアスレ終点=${climb?.route?.at(-1)} ` +
      `強化ブロック右端=${Math.round(maxBlockRight)} 門x=${Math.round(cs.gateX - l)} ` +
      `ゴールx=${Math.round(cs.goalX - l)}`);
    check(`${f}F 登りアスレが次階の床まで続く（接触移動なし）`,
      !!climb && climb.route.at(-1)[1] >= 1950 &&
      doors.every((d: any) => d.kind !== "stair"));
    check(`${f}F 工房・強化は左（門より西）・アスレは右`,
      maxBlockRight < cs.gateX - l && cs.goalX - l > cs.gateX - l);
  }
  // arrival: landing on the next floor's ground through
  // the climb opening discovers it and never plunges
  for (let f = 1; f <= 6; f++) {
    const F = FLOOR_Y(f);
    const g = makeGame((s) => {
      s.discovered = Array.from({ length: f }, (_, i) => i + 1);
      s.priceSeen = [...s.discovered];
      s.cleared = [f];
    });
    const climb = (G.CLIMB_ATHLETIC ?? []).find((t: any) => t.floor === f);
    const end = climb.route.at(-1);
    g.px = L(f) + end[0] - 17; g.py = F - 1950 - 44;
    g.vx = 0; g.vy = 0; g.grounded = true;
    g.districtId = f;
    for (let i = 0; i < 90; i++) step(g);
    const destY = f < 6 ? FLOOR_Y(f + 1) : 700 - 6 * 1950;
    check(`${f}F 登り切って次階の床へ着く`,
      Math.abs(g.py + 44 - destY) < 2 &&
      g.districtId === (f < 6 ? f + 1 : 8),
      `district=${g.districtId} feet=${Math.round(g.py + 44)} dest=${destY}`);
    if (f >= 2) {
      // no return door (2026-12-23): down is walking off
      // the workshop's west edge onto the floor below,
      // usable from the first visit with nothing cleared
      const g2 = makeGame();
      const edgeX = OFF(f);
      g2.px = edgeX + 70 - 17; g2.py = F - 44; g2.vx = 0; g2.vy = 0;
      g2.grounded = true; g2.districtId = f;
      let phase = 0, arrived = false;
      for (let i = 0; i < 60 * 12; i++) {
        const feet = g2.py + 44;
        if (phase === 0 && g2.px + 17 < edgeX - 60) phase = 1;
        if (phase === 1 && g2.grounded && feet > F + 200) {
          phase = 2;
        }
        // 下の階の登り棚・屋根に降りたら東へ降りてから
        // 西へ跳び戻って工房へ降りる (2026-12-27: 登り棚が
        // 技の線だけになり、5F西端の落下先は4F登り棚に
        // なった。東の壁際から西へ跳ぶのが帰り道)
        step(g2, phase === 0 ? { left: true }
          : phase === 1 ? { right: g2.vx < -40 }
          : feet > F + 1400 ? { left: true,
              jump: g2.grounded && i % 50 < 2 }
          : feet < F + 900 ? { right: true,
              down: g2.grounded && feet < F + 1500 && i % 90 === 0 }
          : { left: true, jump: g2.grounded && i % 50 < 2 });
        if (g2.districtId === f - 1 && g2.grounded &&
            feet > F + 900) { arrived = true; break; }
      }
      check(`${f}F 西端から降りて下の階へ（扉なし）`, arrived,
        `district=${g2.districtId} feet=${Math.round(g2.py + 44)}`);
      for (let i = 0; i < 120; i++) step(g2);
      check(`${f}F 降りた先で下の階へ落ち込まない`,
        g2.districtId === f - 1 &&
        Math.abs(g2.py + 44 - FLOOR_Y(f - 1)) < 330,
        `feet=${Math.round(g2.py + 44)} floorY=${FLOOR_Y(f - 1)} district=${g2.districtId}`);
    }
  }
  // clear definition: technique floors clear by taking the
  // technique, not by lapping; floor 6 clears by one lap
  for (let f = 1; f <= 5; f++) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    const g = makeGame((s) => {
      s.discovered = Array.from({ length: f }, (_, i) => i + 1);
      s.priceSeen = [...s.discovered]; s.coins = 1e13;
    });
    g.activeCourseId = f; g.courseId = f; g.timer = 6; g.state = "play";
    g.clearCourse();
    check(`${f}F 1周だけではクリアにならない`, !g.save.cleared.includes(f));
    const blk = g.scene.blocks.find((b: any) => b.kind === "upgrade" && b.ref === sold.id);
    g.bonk(blk);
    check(`${f}F 技入手でクリア`, g.save.cleared.includes(f) &&
      g.save.upgrades[sold.id] === 1);
  }
  {
    const g = makeGame((s) => {
      s.discovered = [1, 2, 3, 4, 5, 6]; s.priceSeen = [...s.discovered];
    });
    g.activeCourseId = 6; g.courseId = 6; g.timer = 6; g.state = "play";
    g.clearCourse();
    check("6F 技なし階は1周でクリア", g.save.cleared.includes(6));
  }
  // map teleport: cleared only, lands at the workshop spawn
  {
    const g = makeGame((s) => { s.cleared = [1, 2]; });
    const px0 = g.px;
    check("地図移動 未クリア階へは行けない",
      g.teleportToStage(3) === false && g.px === px0);
    check("地図移動 クリア済み階へ行ける",
      g.teleportToStage(2) === true && g.districtId === 2 &&
      Math.abs(g.py + 44 - FLOOR_Y(2)) < 1);
    check("地図移動 頂上は星冠なしでは行けない", g.teleportToStage(8) === false);
    g.save.crown = true;
    check("地図移動 星冠ありで頂上へ",
      g.teleportToStage(8) === true && g.districtId === 8);
  }
  // pause rescues
  {
    const g = makeGame((s) => { s.cleared = [1, 2, 3]; });
    g.teleportToStage(3);
    g.px += 900; g.py -= 800; g.districtId = 3; // wedged high on floor 3
    g.returnToWorkshop();
    check("救済 この階の工房へ戻る",
      g.districtId === 3 && Math.abs(g.py + 44 - FLOOR_Y(3)) < 1);
    g.px += 900; g.py -= 800;
    g.returnToStage1();
    check("救済 1階へ戻る",
      g.districtId === 1 && Math.abs(g.py + 44 - FLOOR_Y(1)) < 1);
    // mid-lap: back to the claimed respawn, timer/coins kept
    g.activeCourseId = 1; g.courseId = 1; g.state = "play";
    g.respawn = { x: L(1) + 1000, y: FLOOR_Y(1) - 44 };
    g.px = L(1) + 1500; g.py = FLOOR_Y(1) - 700; g.timer = 3.3;
    const purse0 = g.purse();
    g.returnToSpawn();
    check("救済 直近スポーンへ戻る（周回中）",
      g.px === L(1) + 1000 && g.timer === 3.3 && g.purse() === purse0);
    g.activeCourseId = 0; g.districtId = 2;
    g.px = L(2) + 1500; g.py = FLOOR_Y(2) - 900;
    g.returnToSpawn();
    check("救済 直近スポーンへ戻る（周回外は工房）",
      Math.abs(g.py + 44 - FLOOR_Y(2)) < 1);
  }
}

// ---------- goal: real-physics passes and near misses ----------
if (!ONLY || ONLY === "goal") {
  function lapGame(f: number) {
    const g = makeGame((s) => {
      s.discovered = Array.from({ length: f }, (_, i) => i + 1);
      s.priceSeen = [...s.discovered];
      s.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
      for (const a of G.ABILITIES) if (a.soldAt < f) s.upgrades[a.id] = 1;
      s.best[String(f)] = { time: 9, rec: [] }; // no first-clear bonus
      s.coins = 1000;
    });
    g.activeCourseId = f; g.courseId = f; g.state = "play";
    g.timer = 5; g.deaths = 0; g.districtId = f;
    const cs0 = g.courseStart(f);
    g.respawn = { x: cs0.runX - 17, y: cs0.floorY - 44 };
    return g;
  }
  function place(g: any, cx: number, feet: number, vx: number, vy = 0) {
    g.px = cx - 17; g.py = feet - 44; g.vx = vx; g.vy = vy;
    g.grounded = false; g.facing = vx < 0 ? -1 : 1;
    g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
    g.lastSafe = { x: g.px, y: g.py };
  }
  for (let f = 1; f <= 6; f++) {
    const cs = makeGame().courseStart(f);
    // dash-speed pass through the flag pole
    {
      const g = lapGame(f);
      place(g, f === 5 ? L(f) + 1360 : cs.goalX - 260, cs.goalY - 56, 780);
      g.dashTime = 0.55;
      const purse0 = g.purse();
      let frames = 0;
      while (g.save.stats.clears === 0 && frames < 90) {
        step(g, { right: true }); frames++;
      }
      const paid = g.purse() - purse0;
      for (let i = 0; i < 120; i++) step(g);
      check(`${f}F ダッシュ高速通過でゴール判定・報酬1回だけ`,
        g.save.stats.clears === 1 && paid > 0 && g.purse() - purse0 === paid,
        `frames=${frames} paid=${fmt(paid)}`);
    }
    // glide pass at pole height: cruise (no ↑ held).
    // Holding ↑ now climbs at once even with an empty
    // dive bank (cg-glide-overdraft-1225), so a flaring
    // pass rises over the pole — that is the 誤判定なし
    // flag-top case below, not a missed goal判定.
    {
      const g = lapGame(f);
      for (const a of G.ABILITIES) g.save.upgrades[a.id] = 1;
      place(g, f === 5 ? L(f) + 1350 : cs.goalX - 220, cs.goalY - (f === 5 ? 80 : 120), 620);
      g.gliding = true;
      let frames = 0;
      while (g.save.stats.clears === 0 && frames < 90) {
        step(g, { right: true }); frames++;
      }
      check(`${f}F 滑空通過でゴール判定`, g.save.stats.clears === 1,
        `frames=${frames}`);
    }
    // coarse dt (laggy device): swept body must not tunnel
    {
      const g = lapGame(f);
      place(g, f === 5 ? L(f) + 1360 : cs.goalX - 200, cs.goalY - 56, 780);
      g.dashTime = 0.55;
      let frames = 0;
      while (g.save.stats.clears === 0 && frames < 40) {
        step(g, { right: true }, 1 / 20); frames++;
      }
      check(`${f}F 粗いdt(1/20)でもすり抜けない`, g.save.stats.clears === 1,
        `frames=${frames}`);
    }
    // near misses must not count
    const misses: [string, (g: any) => void, Partial<Record<string, boolean>>][] = [
      ...(f <= 4 ? [["旗の上をかすめる", (g: any) => {
        place(g, cs.goalX - 180, cs.goalY - 236, 780); g.dashTime = 0.55;
      }, { right: true }] as [string, (g: any) => void, Partial<Record<string, boolean>>]] : []),
      ["橋の下を通る", (g) => {
        place(g, f === 5 ? L(f) + 1360 : cs.goalX - 260, cs.goalY + 84, 780);
        g.dashTime = 0.55;
      }, { right: true }],
      ["棚の西端の外を落下", (g) => place(g, cs.goalMinX - 34, cs.goalY - 96, 0, 500), {}],
      ["棚の東（壁の向こう）を落下", (g) => place(g, cs.goalMaxX + 90, cs.goalY - 160, 0, 500), {}],
      ["壁越しに西へ突っ込む", (g) => place(g, cs.goalX + 320, cs.goalY - 56, -780), { left: true }],
    ];
    for (const [name, setupMiss, inp] of misses) {
      const g = lapGame(f);
      setupMiss(g);
      if (name.includes("壁越し")) g.dashTime = 0.55;
      const purse0 = g.purse();
      for (let i = 0; i < 45; i++) step(g, inp);
      check(`${f}F 誤判定なし: ${name}`,
        g.save.stats.clears === 0 && g.purse() === purse0,
        `cx=${Math.round(g.px + 17 - L(f))} feet=${Math.round(g.py + 44 - cs.goalY)}`);
    }
    // landing on the ledge edge counts
    {
      const g = lapGame(f);
      place(g, cs.goalMinX - 8, cs.goalY - 90, 60, 420);
      let frames = 0;
      while (g.save.stats.clears === 0 && frames < 60) { step(g, { right: true }); frames++; }
      check(`${f}F 棚の端への着地で判定`, g.save.stats.clears === 1,
        `frames=${frames}`);
    }
  }
  for (let f = 1; f <= 6; f++) {
    const cs = makeGame().courseStart(f);
    const T = (pcx: number, cx: number, pfeet: number, feet: number, gr: boolean) =>
      G.goalTouched(pcx, cx, pfeet - 44, feet - 44, gr,
        cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    // 2026-12-25: flag removed; only landing on the
    // goal ledge counts, airborne passage does not
    check(`${f}F 判定形状: 空中通過× 橋下× 棚着地○ 棚東落下×`,
      T(cs.goalX - 20, cs.goalX + 20, cs.goalY - 56, cs.goalY - 56, false) === false &&
      T(cs.goalX - 20, cs.goalX + 20, cs.goalY + 40, cs.goalY + 40, true) === false &&
      T(cs.goalMinX + 40, cs.goalMinX + 60, cs.goalY, cs.goalY, true) === true &&
      T(cs.goalMaxX + 90, cs.goalMaxX + 90, cs.goalY, cs.goalY, true) === false);
  }
  // no payout during the lap; lump sum at the goal
  {
    const g = lapGame(1);
    const cs = g.courseStart(1);
    place(g, cs.startX + 60, FLOOR_Y(1), 330);
    g.grounded = true;
    const purse0 = g.purse();
    for (let i = 0; i < 90; i++) step(g, { right: true });
    check("周回中は報酬が入らない", g.purse() === purse0 &&
      g.save.stats.clears === 0, `cx=${Math.round(g.px + 17 - L(1))}`);
  }
  // 0.8s best: kept as-is, shown as 0.80, drives the foxes
  {
    const g = makeGame((s) => { s.coins = 1000; s.ghosts["1"] = 1; });
    g.activeCourseId = 1; g.courseId = 1; g.state = "play"; g.timer = 0.8;
    g.clearCourse();
    const rate = g.ghostRate();
    check("最速0.8秒に下限なし・表示0.80・影狐に効く",
      g.save.best["1"].time === 0.8 && g.lapTime(1) === 0.8 &&
      G.fmtLapSec(g.lapTime(1)) === "0.80" &&
      Math.abs(g.ghostLap(1) - 0.8) < 1e-9 &&
      Math.abs(rate - g.ghostPayout(1) * 60 / 0.8) < 1,
      `best=${g.save.best["1"].time} rate=${fmt(rate)}枚/分 payout=${g.ghostPayout(1)}`);
  }
}

// ---------- core regression ----------
if (!ONLY || ONLY === "core") {
  const save = G.defaultSave();
  check("新規150枚", save.coins === 150);
  const g = makeGame((s) => { s.best["1"] = { time: 9, rec: [] }; });
  check("1F周回基礎27枚", g.clearBase(1) === 27, `clearBase=${g.clearBase(1)}`);
  g.activeCourseId = 1; g.courseId = 1; g.state = "play"; g.timer = 9; // past par: no speed/first/best bonus
  const before = g.purse();
  g.clearCourse();
  check("1F1周+27枚を一括", g.purse() - before === 27,
    `delta=${g.purse() - before}`);
  const blocks = g.scene.blocks;
  let pairs = 0;
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      if (a.x < b.x + 52 && b.x < a.x + 52 && a.y < b.y + 52 && b.y < a.y + 52) pairs++;
    }
  check("工房ブロック重なり0組", pairs === 0, `blocks=${blocks.length}`);
  check("影狐1F基礎800枚", g.ghostBase(1) === 800);
  check("星屑の祭壇3,000万枚×7/Lv",
    G.altarCost(0) === 30_000_000 && G.altarCost(1) === 210_000_000);

  // ---------- 転生開放（頂上クリア）と決闘の1階入口 ----------
  // fresh life: rebirth entrances hidden, rebirth impossible
  // even with a claimable gain, hall duel gate absent
  {
    const g = makeGame((sv) => {
      sv.cleared = [1]; sv.lifeEarned = 400_000_000; sv.coins = 100_000_000;
    });
    const hallDoor = g.scene.doors.find((d: any) => d.hallDuel);
    const rebirthBlock = g.scene.blocks.find((b: any) => b.kind === "rebirth");
    g.px = hallDoor.x - 17; g.py = hallDoor.y - 44; g.grounded = true;
    const nearHallBefore = g.findNearDoor();
    g.px = rebirthBlock.x + 26 - 17; g.py = rebirthBlock.y + 26 - 22;
    const nearBlockBefore = g.nearestBlock();
    const solidBefore = g.scene.solids.find(
      (x: any) => x.block === rebirthBlock);
    check("新規状態: 転生未開放・決闘未発見・獲得見込み0",
      g.rebirthUnlocked() === false && g.duelFound() === false &&
      g.rebirthGain() === 0,
      `gain=${g.rebirthGain()}`);
    check("新規状態: 転生・特典・祭壇を実行できない (星の欠片の両替はない)",
      g.rebirth() === false && g.buyRebirthPerk("hoshi") === false &&
      g.donateAltar() === false && typeof g.buyShard === "undefined" &&
      g.save.rebirths === 0 && g.save.altarLv === 0);
    check("新規状態: 1階に決闘入口がなく転生ブロックも無い",
      nearHallBefore === null && nearBlockBefore?.kind !== "rebirth" &&
      g.solidLive(solidBefore) === false,
      `hallDoor x=${hallDoor.x} block x=${rebirthBlock.x}`);
    // 決闘の門は元衣装の鏡の場所 (140)、案内広場は東端 (1500):
    // plate/body spacing against neighbours (390幅でも重ならない)
    const gamble = g.scene.doors.find((d: any) => d.kind === "gamble");
    const guide = g.scene.doors.find((d: any) => d.kind === "guide");
    const shop = g.scene.doors.find((d: any) => d.kind === "shop" && d.y === 700);
    const firstLower = g.scene.blocks
      .filter((b: any) => b.floorY === 700 && b.y === 700 - 148)
      .sort((a: any, b: any) => a.x - b.x)[0];
    // 案内広場 moved to x=800 (2026-12-23, user: move it to
    // open space), so the old fixed left-to-right order no
    // longer holds; assert the actual invariant instead:
    // every facility sign/body interval is disjoint from
    // its neighbours, whatever order they stand in.
    const spans: [string, number, number][] = [
      ["duel", hallDoor.x - 53, hallDoor.x + 53],
      ["shop", shop.x - 53, shop.x + 53],
      ["guide", guide.x - 53, guide.x + 53],
      ["gamble", gamble.x - 83, gamble.x + 83],
      ["blockCard", firstLower.x + 26 - 56, firstLower.x + 26 + 56],
    ].sort((a, b) => a[1] - b[1]);
    const disjoint = spans.every((sp, i) =>
      i === 0 || (spans[i - 1] as [string, number, number])[2] < sp[1]);
    check("決闘入口の札・体が隣と重ならない",
      hallDoor.x === 140 && hallDoor.x - 53 > 18 && disjoint,
      `duel=${hallDoor.x} shop=${shop.x} gamble=${gamble.x} guide=${guide.x} blockCard=${firstLower.x + 26 - 56} spans=${spans.map((sp) => `${sp[0]}:${sp[1]}-${sp[2]}`).join("/")}`);
  }
  // summit clear opens rebirth; rebirth keeps it (and the
  // floor-1 duel gate) open in the next life
  {
    const g = makeGame();
    g.discoverArea(3);
    const duelAfterFind = g.duelFound();
    const hallDoor = g.scene.doors.find((d: any) => d.hallDuel);
    g.px = hallDoor.x - 17; g.py = hallDoor.y - 44; g.grounded = true;
    const nearHallAfter = g.findNearDoor();
    // stand on the summit goal (FLOOR_OFF[8]+1700, TOP_Y)
    g.px = G.FLOOR_OFF[8] + 1700 - 17; g.py = -11000 - 44;
    g.vx = 0; g.vy = 0; g.grounded = true; g.activeCourseId = 0;
    for (let i = 0; i < 10 && g.save.summitClears === 0; i++) step(g);
    check("3階到達で決闘発見・1階入口が使える",
      duelAfterFind === true && nearHallAfter === hallDoor);
    check("頂上クリアで転生開放",
      g.save.summitClears === 1 && g.save.crown === true &&
      g.rebirthUnlocked() === true && g.rebirthGain() > 0,
      `gain=${g.rebirthGain()}`);
    const shardsBefore = g.save.shards;
    const ok = g.rebirth();
    check("転生後も開放済み・決闘入口も残る",
      ok === true && g.save.rebirths === 1 &&
      g.save.shards > shardsBefore &&
      g.rebirthUnlocked() === true && g.duelFound() === true &&
      !g.save.discovered.includes(3),
      `shards=${g.save.shards} discovered=${g.save.discovered}`);
    g.px = hallDoor.x - 17; g.py = hallDoor.y - 44; g.grounded = true;
    check("転生後の1階から決闘へ入れる",
      g.findNearDoor() === hallDoor && g.duelUnlocked() === true);
  }
  // existing saves migrate to opened, possessions intact;
  // a save that never reached floor 3 keeps the hall gate shut
  {
    const raw: any = G.defaultSave();
    delete raw.rebirthUnlockedEver; delete raw.duelFoundEver;
    raw.v = 31;
    raw.rebirths = 2; raw.shards = 5; raw.totalShards = 9;
    raw.rebirthPerks = { hoshi: 2 }; raw.altarLv = 3;
    raw.ownedSkins = ["akagitsune", "yukigistune"];
    raw.discovered = [1, 2, 3]; raw.cleared = [1, 2];
    const mig = G.normalizeSave(raw);
    check("既存セーブ移行: 転生済みは開放済み・所持品が消えない",
      mig.rebirthUnlockedEver === true && mig.duelFoundEver === true &&
      mig.rebirths === 2 && mig.shards === 5 &&
      mig.rebirthPerks.hoshi === 2 && mig.altarLv === 3 &&
      mig.ownedSkins.includes("yukigistune"));
    const raw2: any = G.defaultSave();
    delete raw2.rebirthUnlockedEver; delete raw2.duelFoundEver;
    raw2.v = 31; raw2.crown = true; raw2.summitClears = 1;
    raw2.discovered = [1, 2]; raw2.cleared = [1, 2];
    const mig2 = G.normalizeSave(raw2);
    check("既存セーブ移行: 頂上クリア済みは開放済み・決闘も発見済み",
      mig2.rebirthUnlockedEver === true && mig2.duelFoundEver === true);
    const raw4: any = G.defaultSave();
    delete raw4.rebirthUnlockedEver; delete raw4.duelFoundEver;
    raw4.v = 31; raw4.discovered = [1, 2]; raw4.cleared = [1, 2];
    const mig4 = G.normalizeSave(raw4);
    check("既存セーブ移行: 3階未到達は決闘入口なし・転生も未開放",
      mig4.duelFoundEver === false && mig4.rebirthUnlockedEver === false);
    const raw3: any = G.defaultSave();
    delete raw3.rebirthUnlockedEver; delete raw3.duelFoundEver;
    raw3.v = 31; raw3.shards = 1;
    const mig3 = G.normalizeSave(raw3);
    check("既存セーブ移行: 星の欠片所持は開放済み",
      mig3.rebirthUnlockedEver === true && mig3.shards === 1);
  }
}

// ---------- cause: technique-arrival delay attribution ----------
// Packet main-pace-cause-2026-12-22. The device auto
// playthrough reached 二段ジャンプ at about 54 minutes
// (490 laps on floor 1, 5h11m total) against the recorded
// ordinary model of about 31.2 minutes. The variants below
// replay floor 1 with the shipped price/payout formulas
// and change one premise at a time, so the delay is split
// into minutes per cause; the shipped pilot then has to
// land in the acceptance band itself.
if (!ONLY || ONLY === "cause") {
  type CState = {
    perks: Record<string, number>; unit: Record<string, number>;
    ghosts: Record<string, number>; gspeed: Record<string, number>;
    purse: number; time: number; path: string[];
  };
  const cClone = (st: CState): CState => ({
    perks: { ...st.perks }, unit: { ...st.unit },
    ghosts: { ...st.ghosts }, gspeed: { ...st.gspeed },
    purse: st.purse, time: st.time, path: [...st.path],
  });
  const cg = makeGame();
  const AUTO_PERKS_1 = ["coinbag", "fortune", "shadowbell", "timebonus"];
  function cApply(st: CState, lapSec: number) {
    cg.save.perks = { ...st.perks };
    cg.save.unit = { ...st.unit };
    cg.save.ghosts = { ...st.ghosts };
    cg.save.ghostSpeed = { ...st.gspeed };
    cg.save.cleared = [];
    cg.save.discovered = [1];
    cg.save.priceSeen = [1];
    cg.save.best = { "1": { time: lapSec, rec: [] } };
    cg.infoCache.clear(); cg.bubbleCache = null; cg.ghostEcon.clear();
  }
  // coins per minute: own lap payout (speed bonus figured
  // on the recorded lap time) over the 6.5s cycle, plus
  // shadow-fox income at the recorded best pace
  function cIncome(st: CState, lapSec: number) {
    cApply(st, lapSec);
    const c = G.COURSES[0];
    const own = cg.clearBase(1) * (1 +
      cg.speedBonusRate(lapSec, c.par) *
        (1 + 0.15 * (st.perks.timebonus ?? 0)) +
      G.luckChance(st.perks.luck ?? 0) *
        G.luckBonusRate(st.perks.luck ?? 0)) * 60 / 6.5;
    return own + cg.ghostRate();
  }
  interface CCand { key: string; cost: number; apply: (s: CState) => void }
  function cCandidates(st: CState, lapSec: number): CCand[] {
    cApply(st, lapSec);
    const out: CCand[] = [];
    for (const def of G.PERKS) {
      if (!AUTO_PERKS_1.includes(def.id)) continue;
      const lv = st.perks[def.id] ?? 0;
      out.push({
        key: `p:${def.id}`,
        cost: Math.pow(10, cg.priceLog(G.perkCostLog(def, lv), def.stage)),
        apply: (s) => { s.perks[def.id] = (s.perks[def.id] ?? 0) + 1; },
      });
    }
    const ulv = st.unit["1"] ?? 0;
    out.push({
      key: "u:1", cost: Math.pow(10, cg.unitPriceLog(1, ulv)),
      apply: (s) => { s.unit["1"] = (s.unit["1"] ?? 0) + 1; },
    });
    out.push({
      key: "g:1", cost: cg.ghostCost(1),
      apply: (s) => { s.ghosts["1"] = (s.ghosts["1"] ?? 0) + 1; },
    });
    const slv = st.gspeed["1"] ?? 0;
    out.push({
      key: "s:1",
      cost: Math.pow(10, cg.priceLog(G.ghostSpeedCostLog(1, slv), 1)),
      apply: (s) => { s.gspeed["1"] = (s.gspeed["1"] ?? 0) + 1; },
    });
    return out;
  }
  const techCostOf = (st: CState, lapSec: number) => {
    cApply(st, lapSec);
    const sold = G.ABILITIES.find((a: any) => a.soldAt === 1);
    return cg.price(sold.cost, sold.soldAt);
  };
  // buying policy replay: discrete 6.5s cycles, buy only
  // when the purse covers the pick (as the pilot does).
  // depth 1 is the pilot's old one-step lookahead; depth 3
  // searches three purchases ahead before saving for the
  // technique. The income estimate figures the speed bonus
  // on estLap, as the pilot's estimate did (6.5s, the cycle,
  // before the fix).
  function cSegment(depth: number, lapSec: number, estLap: number) {
    const st: CState = {
      perks: {}, unit: {}, ghosts: {}, gspeed: {},
      purse: 150, time: 0, path: [],
    };
    const est = (s: CState) => {
      cApply(s, lapSec);
      const c = G.COURSES[0];
      const own = cg.clearBase(1) * (1 +
        cg.speedBonusRate(estLap, c.par) *
          (1 + 0.15 * (s.perks.timebonus ?? 0)) +
        G.luckChance(s.perks.luck ?? 0) *
          G.luckBonusRate(s.perks.luck ?? 0)) * 60 / 6.5;
      return own + cg.ghostRate();
    };
    function search(s: CState, d: number): { t: number; first: string | null } {
      const inc = est(s);
      const tc = techCostOf(s, lapSec);
      let best = {
        t: Math.max(0, (tc - s.purse) / inc),
        first: null as string | null,
      };
      if (d === 0) return best;
      for (const c of cCandidates(s, lapSec)) {
        const wait = Math.max(0, (c.cost - s.purse) / inc);
        const s2 = cClone(s);
        s2.purse = Math.max(0, s.purse + wait * inc - c.cost);
        c.apply(s2);
        const t = wait + search(s2, d - 1).t;
        if (t < best.t) best = { t, first: c.key };
      }
      return best;
    }
    let guard = 0;
    while (guard++ < 100000) {
      if (st.purse >= techCostOf(st, lapSec)) {
        st.purse -= techCostOf(st, lapSec);
        st.path.push("技:二段ジャンプ");
        return st;
      }
      const plan = search(st, depth);
      if (plan.first) {
        const c = cCandidates(st, lapSec)
          .find((x) => x.key === plan.first);
        if (c && st.purse >= c.cost) {
          st.purse -= c.cost;
          c.apply(st);
          st.path.push(c.key);
          continue;
        }
      }
      st.purse += cIncome(st, lapSec) * 6.5 / 60;
      st.time += 6.5 / 60;
    }
    return st;
  }
  const vOld = cSegment(1, 6.03, 6.5); // pilot before: 1-step, best 6.03, estimate on cycle
  const vBuy = cSegment(3, 6.03, 6.5); // buying order only
  const vLap = cSegment(3, 5.5, 5.5); // + ordinary lap premise
  console.log(
    `帰属表 1階二段ジャンプ: 旧操縦前提(1手先読み・最速6.03秒・推定は周期6.5秒) ` +
    `${vOld.time.toFixed(1)}分 / 購入順だけ3手先読み ${vBuy.time.toFixed(1)}分 ` +
    `(差${(vOld.time - vBuy.time).toFixed(1)}分) / 周回前提も普通(最速5.5秒・周期6.5秒) ` +
    `${vLap.time.toFixed(1)}分 (差${(vBuy.time - vLap.time).toFixed(1)}分)`);
  console.log(`  3手先読み購入順: ${vLap.path.join("→")}`);
  // best-time linkage at a fixed late state: how much of
  // the lap-pace term is the speed bonus and how much is
  // shadow-fox pace following the recorded best
  {
    const late: CState = {
      perks: { coinbag: 7, fortune: 4, shadowbell: 2 },
      unit: { "1": 8 }, ghosts: { "1": 5 }, gspeed: { "1": 4 },
      purse: 0, time: 0, path: [],
    };
    cApply(late, 6.03);
    const ghost603 = cg.ghostRate();
    const own603 = cIncome(late, 6.03) - ghost603;
    cApply(late, 5.5);
    const ghost55 = cg.ghostRate();
    const own55 = cIncome(late, 5.5) - ghost55;
    console.log(
      `  最速連動(刻印8・袋7・影狐5の状態): 自分周回 ${fmt(own603)}→${fmt(own55)}枚/分 ` +
      `影狐 ${fmt(ghost603)}→${fmt(ghost55)}枚/分 (最速6.03秒→5.5秒)`);
    check("帰属 購入順が最大要因で3手先読みが10分以上速い",
      vOld.time - vBuy.time >= 10,
      `1手${vOld.time.toFixed(1)}分 3手${vBuy.time.toFixed(1)}分`);
    check("帰属 周回前提(最速6.03→5.5秒)も遅れに寄与する",
      vBuy.time - vLap.time >= 1 && own55 > own603 && ghost55 > ghost603,
      `差${(vBuy.time - vLap.time).toFixed(1)}分 自分+${fmt(own55 - own603)} 影狐+${fmt(ghost55 - ghost603)}枚/分`);
    check("帰属 普通前提+3手先読みで二段30分前後(式モデル)",
      vLap.time >= 25 && vLap.time <= 38,
      `${vLap.time.toFixed(1)}分`);
  }
  // the shipped pilot itself, fresh 150 coins to the summit
  {
    const save = G.defaultSave();
    save.quality = "performance";
    const g: any = new G.Game(canvasStub, save, cb);
    g.beginAutoMeasure();
    const t0 = performance.now();
    let done = false;
    while (!done) {
      done = g.autoMeasureAdvance(5000);
      if (performance.now() - t0 > 600_000) break;
    }
    const r = g.autoMeasureResult((performance.now() - t0) / 1000, []);
    const f1 = r.floors.find((f: any) => f.floor === 1);
    const f6 = r.floors.find((f: any) => f.floor === 6);
    const doubleMin = (f1?.seconds ?? 0) / 60;
    const totalH = r.gameSeconds / 3600;
    console.log(
      `自動通し実測: 二段${doubleMin.toFixed(1)}分 (1階${f1?.laps}周・最速${f1?.bestLap?.toFixed(2)}秒) ` +
      `合計${totalH.toFixed(2)}時間 階別分=${r.floors.map((f: any) => Math.round(f.seconds / 60)).join("/")}`);
    console.log(
      `壁キック取得後: 6階${f6?.seconds.toFixed(0)}秒・${f6?.laps}周・購入${f6?.purchases.length}件 ` +
      `(本編の使用場面は5階囲いの煙突、6階周回の煙突登り590→900と頂上への登り。` +
      `技なし・OFFで迂回できないことは techgate-sim の6F煙突で別途実証。` +
      `購入順末尾=${r.floors.find((f: any) => f.floor === 5)?.purchases.slice(-1)[0] ?? ""}) ` +
      `報酬間隔最大${r.rewardGapMax.toFixed(1)}秒 (${r.rewardGapWhere})`);
    console.log(`自動通し回復: ${JSON.stringify(r.recovered ?? [])}`);
    check("自動通し 詰まりなしで頂上到達",
      r.ok === true && r.stuck === null, `stuck=${r.stuck}`);
    check("自動通し 二段ジャンプ25〜35分",
      doubleMin >= 25 && doubleMin <= 35,
      `${doubleMin.toFixed(1)}分 1階${f1?.laps}周 最速${f1?.bestLap?.toFixed(2)}秒`);
    // Packet main-tech-price-5h-2026-12-22 (user decision
    // 2026-12-22 14:20): the four later technique tags rose
    // about x2.4 (二段 untouched), bringing the rational
    // buying order from 3.50h into the band. User decision
    // 2026-12-23 12:35 relaxed the upper edge only: 6.61h
    // is acceptable, so the band is 4.5-7.0h; the lower
    // edge and every other economy condition stay put.
    check("自動通し 総時間4.5〜7.0時間帯",
      totalH >= 4.5 && totalH <= 7.0,
      `${totalH.toFixed(2)}時間 階別分=${r.floors.map((f: any) => Math.round(f.seconds / 60)).join("/")}`);
    check("自動通し 報酬間隔最大30秒以内",
      r.rewardGapMax <= 30,
      `最大${r.rewardGapMax.toFixed(1)}秒 (${r.rewardGapWhere}) 中央値${r.rewardGapMedian.toFixed(1)}秒`);
    // 下限4.9秒ちょうど (294刻み×1/60) は浮動小数点の
    // 積算で4.899999999999988になり、表示4.90秒のまま
    // 赤になった (2026-12-30)。下限そのものは変えず、
    // 刻み1つ分未満の誤差だけを許す直接判定にする。
    // 壊した入力 (4.89秒) は下限未満で赤のまま。
    check("自動通し 1階最速が待ちで膨らまない(旧6.03秒より速く5.9秒以下)",
      (f1?.bestLap ?? 99) >= 4.9 - 1e-6 &&
      (f1?.bestLap ?? 99) <= 5.9 &&
      !(4.89 >= 4.9 - 1e-6),
      `最速${f1?.bestLap?.toFixed(2)}秒`);
    check("壁キック取得後の本編使用場面(6階煙突590→900を登る1周・購入0)",
      !!f6 && f6.laps === 1 && f6.purchases.length === 0 &&
        f6.seconds > 10 && f6.seconds < 180,
      `6階${f6?.seconds.toFixed(0)}秒 ${f6?.laps}周 購入${f6?.purchases.length}件`);
  }
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
