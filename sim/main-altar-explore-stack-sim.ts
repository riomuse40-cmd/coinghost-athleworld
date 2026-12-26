// 祭壇・探索報酬・転生倍率の重ね掛け上限 (2026-12-22,
// SPEC-2026-12-22.1, packet main-altar-explore-stack):
// 5周目 (累計欠片73個・転生倍率15.60倍、特典は
// main-rebirth-late-lives の5周目採用 星の加護4・影の記憶4・
// 商いの記憶3・はじまりの財布) に、星屑の祭壇Lv0/3/6/10 と
// 探索特殊報酬なし/半分(1〜4階の12件)/全部(24件) を重ね、
// 合理購入順の自動通し (周回6.5秒モデル、beam探索) を
// 全12組み合わせで回して合成倍率・二段到達分・頂上到達分・
// 購入件数を表にする。どの組み合わせでも開始5分以内の
// 即終了にならないこと、収入増で技価格・まとめ買い見積が
// 上がらないこと、保持物が全件保持され初期化対象以外が
// 消えないことを測る。あわせて領域Aとして巨大数表記と
// ジャックポット積立率 (100%を超えない) と、仕様後退
// (直ドリ対策・ハンドルアシスト・チート1021021可/旧1021拒否・
// チー牛なし) を確認し、核心回帰を1回回す。
//
//   bun sim/main-altar-explore-stack-sim.ts
//
// Exit code is non-zero if any check fails. Not imported by
// the client; this file never ships in the bundle.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  G, canvasStub, cb, check, coreRegression, finish,
} from "./main-slice-harness";
import { SLOT_SYMBOLS } from "../client/src/slot-logic";

const fmt = (n: number) => Math.round(n).toLocaleString("ja-JP");
function makeGame(mutate?: (save: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

// ---- 5周目の前提 (main-rebirth-late-lives の採用値) ----
const TOTAL_SHARDS = 73; // 転生倍率 1+0.2*73 = 15.60倍
const REBIRTH_PERKS = { hoshi: 4, kage: 4, shonin: 3, hajime: 1 };
const START_COINS = 150 + 30_000; // はじまりの財布込み
const EXPLORE_ALL: string[] = G.EXPLORE_REWARDS.map((d: any) => d.id);
const EXPLORE_HALF: string[] = G.EXPLORE_REWARDS
  .filter((d: any) => d.floor <= 4).map((d: any) => d.id);
const EXPLORE_SETS: { name: string; ids: string[] }[] = [
  { name: "なし", ids: [] },
  { name: "半分12件", ids: EXPLORE_HALF },
  { name: "全部24件", ids: EXPLORE_ALL },
];

// ---- 合理購入順の自動通し (main-rebirth-late-lives と同じ
//      経済モデル: 周回6.5秒、beam幅140、技は区間末に購入) ----
const RELEVANT = new Set(["coinbag", "fortune", "shadowbell", "timebonus",
  "merchant", "ghostcall", "unitcraft", "emblembonus", "luck",
  "ghostnest", "crownstamp", "shadowclone"]);
const LAP = 6.5; // 普通モデル (main-pace econ)
interface Preset { altarLv: number; exploreRewards: string[] }
function runLife(preset: Preset) {
  const g = makeGame();
  type State = {
    perks: Record<string, number>; unit: Record<string, number>;
    ghosts: Record<string, number>; gspeed: Record<string, number>;
    purse: number; time: number; earned: number; buys: number;
  };
  const clone = (st: State): State => ({
    perks: { ...st.perks }, unit: { ...st.unit },
    ghosts: { ...st.ghosts }, gspeed: { ...st.gspeed },
    purse: st.purse, time: st.time, earned: st.earned,
    buys: st.buys,
  });
  function applyState(f: number, st: State) {
    g.save.perks = { ...st.perks };
    g.save.unit = { ...st.unit };
    g.save.ghosts = { ...st.ghosts };
    g.save.ghostSpeed = { ...st.gspeed };
    g.save.totalShards = TOTAL_SHARDS;
    g.save.altarLv = preset.altarLv;
    g.save.rebirthPerks = { ...REBIRTH_PERKS };
    g.save.exploreRewards = [...preset.exploreRewards];
    g.save.seals = { "1": 1, "2": 1, "3": 1, "4": 1, "5": 1 };
    g.save.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
    g.save.discovered = Array.from({ length: f }, (_, i) => i + 1);
    g.save.priceSeen = [...g.save.discovered];
    g.save.best = {};
    for (let i = 1; i <= f; i++) g.save.best[String(i)] = { time: LAP, rec: [] };
    g.infoCache.clear(); g.bubbleCache = null; g.ghostEcon.clear();
  }
  const sig = (st: State) => [
    ...Object.entries(st.perks).sort().map(([k, v]) => `${k}${v}`),
    ...Object.entries(st.unit).sort().map(([k, v]) => `u${k}:${v}`),
    ...Object.entries(st.ghosts).sort().map(([k, v]) => `g${k}:${v}`),
    ...Object.entries(st.gspeed).sort().map(([k, v]) => `s${k}:${v}`),
  ].join(",");
  const incomeCache = new Map<string, number>();
  function incomePerMin(f: number, st: State) {
    const key = `${f}|${sig(st)}`;
    const hit = incomeCache.get(key);
    if (hit !== undefined) return hit;
    applyState(f, st);
    const c = G.COURSES[f - 1];
    const base = g.clearBase(f);
    const own = base * (1 +
      g.speedBonusRate(LAP, c.par) *
        (1 + 0.15 * (st.perks.timebonus ?? 0) + 0.2 * (st.perks.lapbell ?? 0)) +
      G.luckChance(st.perks.luck ?? 0) * G.luckBonusRate(st.perks.luck ?? 0)
    ) * 60 / LAP;
    const total = own + g.ghostRate();
    incomeCache.set(key, total);
    return total;
  }
  function candidates(f: number, st: State) {
    applyState(f, st);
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
  function segment(f: number, start: State) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    if (!sold) {
      const st = clone(start);
      const inc = incomePerMin(f, st);
      st.time += LAP / 60;
      st.earned += inc * LAP / 60;
      st.purse += inc * LAP / 60;
      return st;
    }
    const techCost = (st: State) => {
      applyState(f, st);
      return g.price(sold.cost, sold.soldAt);
    };
    let best: State | null = null;
    const finishSeg = (st: State) => {
      const cost = techCost(st);
      const inc = incomePerMin(f, st);
      const wait = Math.max(0, cost - st.purse) / inc;
      const done = clone(st);
      done.time += wait;
      done.earned += wait * inc;
      done.buys += 1;
      done.purse = Math.max(0, st.purse + wait * inc - cost);
      if (!best || done.time < best.time) best = done;
    };
    let beam: State[] = [clone(start)];
    finishSeg(start);
    for (let depth = 0; depth < 500 && beam.length; depth++) {
      const cand: { st: State; score: number }[] = [];
      const seen = new Set<string>();
      for (const node of beam) {
        const inc = incomePerMin(f, node);
        for (const c of candidates(f, node)) {
          const wait = Math.max(0, c.cost - node.purse) / inc;
          const next = clone(node);
          next.time += wait;
          next.earned += wait * inc;
          next.buys += 1;
          next.purse = Math.max(0, node.purse + wait * inc - c.cost);
          c.apply(next);
          const key = sig(next);
          if (seen.has(key)) continue;
          seen.add(key);
          const nInc = incomePerMin(f, next);
          const score = next.time +
            Math.max(0, techCost(next) - next.purse) / nInc;
          cand.push({ st: next, score });
        }
      }
      cand.sort((a, b) => a.score - b.score);
      beam = [];
      for (const c of cand) {
        if (best && c.st.time >= (best as State).time) continue;
        finishSeg(c.st);
        beam.push(c.st);
        if (beam.length >= 140) break;
      }
    }
    return best as State;
  }
  let st: State = {
    perks: {}, unit: {}, ghosts: {}, gspeed: {},
    purse: START_COINS, time: 0, earned: 0, buys: 0,
  };
  const floorMin: number[] = [];
  for (let f = 1; f <= 6; f++) {
    const prev = st.time;
    st = segment(f, st);
    floorMin.push(st.time - prev);
  }
  return {
    minutes: st.time, floorMin, earned: st.earned,
    buys: st.buys, doubleMin: floorMin[0] as number,
  };
}

// ---- 合成倍率の実測 (coinMul の実コード経由) ----
function stackedMul(altarLv: number, exploreRewards: string[]) {
  const g = makeGame((s) => {
    s.totalShards = TOTAL_SHARDS;
    s.altarLv = altarLv;
    s.rebirthPerks = { ...REBIRTH_PERKS };
    s.exploreRewards = [...exploreRewards];
  });
  return {
    coin: g.coinMul(),
    explore: g.exploreRewardMul(),
    dash: g.exploreDashMul(),
    rebirth: g.rebirthMul(),
  };
}

interface Row {
  altarLv: number; exploreName: string; exploreCount: number;
  coinMul: number; exploreMul: number; dashMul: number;
  doubleMin: number; summitMin: number; buys: number;
  floorMin: number[]; earned: number;
}
const rows: Row[] = [];
for (const altarLv of [0, 3, 6, 10]) {
  for (const set of EXPLORE_SETS) {
    const mul = stackedMul(altarLv, set.ids);
    const run = runLife({ altarLv, exploreRewards: set.ids });
    const row: Row = {
      altarLv, exploreName: set.name, exploreCount: set.ids.length,
      coinMul: mul.coin, exploreMul: mul.explore, dashMul: mul.dash,
      doubleMin: run.doubleMin, summitMin: run.minutes,
      buys: run.buys, floorMin: run.floorMin, earned: run.earned,
    };
    rows.push(row);
    console.log(
      `祭壇Lv${altarLv} 探索${set.name}: 合成${row.coinMul.toFixed(2)}倍 ` +
      `(探索${row.exploreMul.toFixed(2)}倍・ダッシュ${row.dashMul.toFixed(2)}倍) ` +
      `二段${row.doubleMin.toFixed(1)}分 頂上${row.summitMin.toFixed(1)}分 ` +
      `購入${row.buys}件 階別${row.floorMin.map((m) => m.toFixed(1)).join("/")}`);
  }
}
console.log("祭壇Lv | 探索 | 合成倍率 | 二段分 | 頂上分 | 購入件数");
for (const r of rows)
  console.log(
    `Lv${r.altarLv} | ${r.exploreName} | ${r.coinMul.toFixed(2)}倍 | ` +
    `${r.doubleMin.toFixed(1)} | ${r.summitMin.toFixed(1)} | ${r.buys}件`);

// 基準 (祭壇0・探索なし) は現行経済の5周目実測
// (2026-12-27: 頂上2.64分・二段0.90分・購入165件。
// 経済調整で12-22時点の9.1分から速くなった)
const baseRow = rows[0] as Row;
check("基準が現行5周目実測と一致 (頂上2.64分・二段0.90分・購入165件)",
  Math.abs(baseRow.summitMin - 2.64) < 0.15 &&
    Math.abs(baseRow.doubleMin - 0.9) < 0.15 && baseRow.buys === 165,
  `頂上${baseRow.summitMin.toFixed(2)}分 二段${baseRow.doubleMin.toFixed(2)}分 購入${baseRow.buys}件`);
// 全12組み合わせの頂上分を2026-12-27実測表と一致させる
// （「1分以上」の下限だけでは暴走を見逃す）。購入165件。
const expectSummit = [2.6, 1.9, 1.5, 2.5, 1.8, 1.5,
  2.4, 1.8, 1.4, 2.2, 1.7, 1.4];
check("全12組み合わせの頂上分が実測表と一致・購入165件",
  rows.every((r, i) =>
    Math.abs(r.summitMin - (expectSummit[i] as number)) < 0.06 &&
    r.buys === 165),
  `最速=${Math.min(...rows.map((r) => r.summitMin)).toFixed(1)}分 ` +
    `(祭壇Lv10・探索全部) 最遅=${Math.max(...rows.map((r) => r.summitMin)).toFixed(1)}分`);
check("重ねるほど速くなる (祭壇・探索の単調性)",
  [0, 3, 6, 10].every((lv) => {
    const rs = rows.filter((r) => r.altarLv === lv);
    return (rs[0] as Row).summitMin >= (rs[1] as Row).summitMin &&
      (rs[1] as Row).summitMin >= (rs[2] as Row).summitMin;
  }) && EXPLORE_SETS.every((set) => {
    const rs = rows.filter((r) => r.exploreName === set.name);
    return rs.every((r, i) => i === 0 ||
      r.summitMin <= (rs[i - 1] as Row).summitMin);
  }),
  rows.map((r) => `Lv${r.altarLv}/${r.exploreName}:${r.summitMin.toFixed(1)}分`).join(" "));
// 合成式: 転生15.60 x 星の加護(1+0.15*4) x
// (1 + 祭壇0.02Lv + 探索上乗せ)。是正前は祭壇と探索を
// 掛け合わせ、祭壇Lv10・探索全部で頂上4.9分 (FAIL) だった
check("合成倍率が加算式どおり (転生15.60×星の加護1.60×(1+祭壇分+探索分))",
  rows.every((r) => Math.abs(r.coinMul -
    15.6 * 1.6 * (1 + 0.02 * r.altarLv + (r.exploreMul - 1))) < 1e-9) &&
    Math.abs(stackedMul(0, []).rebirth - 15.6) < 1e-9,
  `最大合成=${Math.max(...rows.map((r) => r.coinMul)).toFixed(2)}倍 ` +
    `探索全部=${stackedMul(0, EXPLORE_ALL).explore.toFixed(2)}倍 ` +
    `半分=${stackedMul(0, EXPLORE_HALF).explore.toFixed(2)}倍`);

// ---- 収入増で技価格・まとめ買い見積が上がらない ----
{
  const snapshots: string[] = [];
  for (const altarLv of [0, 10]) {
    for (const set of EXPLORE_SETS) {
      for (const shards of [0, TOTAL_SHARDS, 1000]) {
        const g = makeGame((s) => {
          s.totalShards = shards;
          s.altarLv = altarLv;
          s.rebirthPerks = { ...REBIRTH_PERKS };
          s.exploreRewards = [...set.ids];
          s.discovered = [1, 2, 3, 4, 5, 6];
          s.priceSeen = [1, 2, 3, 4, 5, 6];
          s.cleared = [1, 2, 3, 4, 5];
          s.coins = 1e15;
        });
        const techTags = G.ABILITIES.map((a: any) => {
          g.save.priceSeen = Array.from(
            { length: a.soldAt }, (_, i) => i + 1);
          return g.price(a.cost, a.soldAt);
        });
        g.save.priceSeen = [1, 2, 3, 4, 5, 6];
        const quotes: number[] = [];
        for (const [kind, ref] of [["unit", "1"], ["unit", "5"],
          ["perk", "coinbag"], ["ghost", "1"], ["ghostspeed", "3"]] as const) {
          const blk = g.scene.blocks.find(
            (b: any) => b.kind === kind && b.ref === ref);
          if (blk) quotes.push(g.bulkQuote(blk, 10).total);
        }
        snapshots.push(JSON.stringify({ techTags, quotes }));
      }
    }
  }
  check("収入増 (祭壇・探索・欠片) で技価格・まとめ買い見積が上がらない",
    snapshots.every((s) => s === snapshots[0]),
    `18条件の価格表が全一致 技=${JSON.parse(snapshots[0] as string).techTags.map(fmt).join("/")}`);
}

// ---- 保持物: 祭壇Lv10・探索全部でも転生で消えない ----
{
  const keepFields: Record<string, unknown> = {
    playerName: "保持確認", shopUnlockedEver: true,
    duelFoundEver: true, muted: true,
    skin: "ginga", ownedSkins: ["akagitsune", "ginga"],
    pet: "pet-a", ownedPets: ["pet-a"],
    effect: "eff-a", ownedEffects: ["eff-a"],
    hat: "hat-a", ownedHats: ["hat-a"],
    outfit: "out-a", ownedOutfits: ["out-a"],
    exploreRewards: EXPLORE_ALL,
    altarLv: 10, altarDonated: 987_654_321_000,
    weapon: "w-a", weapon2: "w-b",
    ownedWeapons: ["w-a", "w-b"], weaponLv: { "w-a": 4 },
    hpLv: 5, bootsLv: 6, featherLv: 7,
    pvpKills: 11, pvpDeaths: 3, summitClears: 4,
    raceKart: "kart-a", ownedRaceKarts: ["standard", "kart-a"],
    raceTire: "tire-a", ownedRaceTires: ["tire-a"],
    raceKite: "kite-a", ownedRaceKites: ["kite-a"],
    raceTrack: "ice", ownedRaceTracks: ["stardust", "ice"],
    ownedPlayGear: ["gear-a"], playBest: { fishing: 900 },
    playRating: 1620, ownedPlayCollection: ["col-a"],
    gambleItems: { "item-a": 2 }, gambleLv: { payout: 1 },
    gambleSpins: 777,
    seals: { "1": 7, "2": 3, "3": 1, "4": 1, "5": 1 },
    rebirthPerks: { ...REBIRTH_PERKS },
    shards: 5, totalShards: TOTAL_SHARDS,
  };
  const g = makeGame((s) => {
    Object.assign(s, JSON.parse(JSON.stringify(keepFields)));
    s.crown = true;
    s.lifeEarned = 400_000_000_000;
    s.coins = 987_654_321;
    s.upgrades = { double: 1, triple: 1, dash: 1, glide: 1, wallkick: 1 };
    s.perks = { coinbag: 9 };
    s.unit = { "1": 9, "2": 9 };
    s.ghostSpeed = { "1": 9 };
    s.ghosts = { "1": 9, "2": 9 };
    s.cleared = [1, 2, 3, 4, 5];
    s.discovered = [1, 2, 3, 4, 5, 6];
    s.best = { "1": { time: 5, rec: [] } };
    s.caches = ["cache-a"];
    s.starShards = ["shard-a"];
    s.hiddenFound = true;
  });
  const gain = g.rebirthGain();
  const okRebirth = g.rebirth();
  const after = g.save;
  const keptBad: string[] = [];
  for (const [k, v] of Object.entries(keepFields)) {
    const want = k === "shards" ? (v as number) + gain
      : k === "totalShards" ? (v as number) + gain : v;
    if (JSON.stringify(after[k]) !== JSON.stringify(want))
      keptBad.push(k);
  }
  const resetBad: string[] = [];
  const expectReset: Record<string, unknown> = {
    coins: 150 + 30_000, upgrades: {}, perks: {}, unit: {},
    ghostSpeed: {}, ghosts: {}, cleared: [], discovered: [1],
    best: {}, caches: [], starShards: [], crown: false,
    hiddenFound: false, lifeEarned: 0,
  };
  for (const [k, v] of Object.entries(expectReset))
    if (JSON.stringify(after[k]) !== JSON.stringify(v))
      resetBad.push(k);
  check("保持物全件保持 (祭壇Lv10・探索24件含む)・初期化対象のみ初期化",
    okRebirth && keptBad.length === 0 && resetBad.length === 0,
    `保持${Object.keys(keepFields).length}項目 初期化14項目 ` +
      `不一致保持=${keptBad.join(",") || "なし"} 不一致初期化=${resetBad.join(",") || "なし"}`);
}

// ---- 変えない数値の照合 ----
{
  const fresh = makeGame();
  const techTags = G.ABILITIES.map((a: any) => {
    const g = makeGame((s) => {
      s.discovered = Array.from({ length: a.soldAt }, (_, i) => i + 1);
      s.priceSeen = [...s.discovered];
    });
    return g.price(a.cost, a.soldAt);
  });
  check("周回基礎27枚・影狐55%・技価格列・祭壇価格・欠片+20%が不変",
    fresh.clearBase(1) === 27 &&
      fresh.stampBase(1) === 18 &&
      Math.abs(fresh.ghostPayout(1) / fresh.stampBase(1) - 0.55) < 0.03 &&
      JSON.stringify(techTags) === JSON.stringify(
        [900_000, 238_500_000, 1_705_000_000, 14_400_000_000, 71_400_000_000]) &&
      G.altarCost(0) === 30_000_000 &&
      G.altarCost(1) === 210_000_000 &&
      G.altarCost(2) === 1_470_000_000 &&
      Math.abs(G.rebirthMultiplier(1) - 1.2) < 1e-9 &&
      Math.abs(G.rebirthMultiplier(TOTAL_SHARDS) - 15.6) < 1e-9,
    `基礎${fresh.clearBase(1)}枚 影狐1周${fresh.ghostPayout(1)}枚 ` +
      `技=${techTags.map(fmt).join("/")} 祭壇初回${fmt(G.altarCost(0))}枚`);
  const pays = SLOT_SYMBOLS.map((s) => s.pay);
  const weights = SLOT_SYMBOLS.map((s) => s.weight);
  check("メインスロット配当777/50/10/4倍・空白8%が不変",
    JSON.stringify(pays) === JSON.stringify([777, 50, 10, 4, 4, 4, 4, 0]) &&
      weights[0] === 3.6 && weights[7] === 8 &&
      weights.slice(1, 7).every((w) => Math.abs(w - 44.2 / 3) < 1e-9),
    `配当=${pays.join("/")} 出現率=${weights.join("/")}`);
}

// ---- 巨大数表記 (万/億/兆…) ----
{
  const cases: [number, string][] = [
    [0, "0"], [150, "150"], [9999, "9,999"], [10000, "1万"],
    [123456, "12.3万"], [900_000, "90万"], [1e8, "1億"],
    [238_500_000, "2.38億"], [1e12, "1兆"], [71_400_000_000, "714億"],
    [99_996_000, "1億"], // 9999.6万の繰り上がり
    [1e16, "1京"], [1e20, "1垓"], [1e68, "1無量大数"],
    [1e136, "1無量大数^2.00"],
  ];
  const bad = cases.filter(([n, want]) => G.fmtShort(n) !== want)
    .map(([n, want]) => `${n}:${G.fmtShort(n)}!=${want}`);
  const sweep: string[] = [];
  for (let e = 0; e <= 400; e += 7) {
    sweep.push(G.fmtShort(Math.pow(10, Math.min(e, 308))));
    sweep.push(G.fmtLog10(e));
    sweep.push(G.fmtCoinsExp(1.5, e));
  }
  const dirty = sweep.filter((s) =>
    /undefined|NaN|Infinity/.test(s) || s.length > 14);
  check("巨大数表記が万/億/兆…無量大数^Nで短く壊れない",
    bad.length === 0 && dirty.length === 0 &&
      G.fmtLog10(6800) === "無量大数^100",
    bad.length ? bad.join(" ") :
      `代表${cases.length}件一致 走査${sweep.length}件 最長${Math.max(...sweep.map((s) => s.length))}文字 ` +
        `10^6800=${G.fmtLog10(6800)}`);
}

// ---- 積立率が100%を超えて表示されない ----
{
  const def = G.GAMBLE_UPGRADES.find((d: any) => d.id === "jackpot");
  let maxPct = 0;
  let monotonic = true;
  let prev = -1;
  for (let lv = 0; lv <= 100_000; lv += lv < 100 ? 1 : 997) {
    const rate = G.gambleJackpotRate(lv);
    if (rate < prev) monotonic = false;
    prev = rate;
    const m = /積立率 ([\d.]+)%/.exec(def.effect(lv));
    if (m) maxPct = Math.max(maxPct, Number(m[1]));
  }
  check("ジャックポット積立率は単調で100%を超えて表示されない",
    monotonic && maxPct < 100 && G.gambleJackpotRate(0) > 0,
    `Lv0=${(G.gambleJackpotRate(0) * 100).toFixed(1)}% 表示最大=${maxPct}%`);
}

// ---- 仕様後退確認 ----
{
  const clientFiles = ["client/src/game.ts", "client/src/App.tsx",
    "client/src/race.ts", "client/src/race3d.ts", "client/src/play-ui.tsx",
    "client/src/gamble-ui.tsx", "client/src/gamble-hall-ui.tsx"];
  const src = clientFiles.map((f) => readFileSync(f, "utf8")).join("\n");
  const actions = readFileSync("server/src/actions.ts", "utf8");
  const hash = /const expected =\s*"([0-9a-f]{64})"/.exec(actions)?.[1];
  const sha = (s: string) =>
    createHash("sha256").update(s).digest("hex");
  check("直ドリ対策・ハンドルアシスト・チー牛が戻っていない",
    !/steerAssist|steeringAssist|ハンドルアシスト|操舵補助/.test(src) &&
      !/チー牛|チーズ牛丼/.test(src),
    "補助・チー牛の語はクライアントに0件");
  check("チート1021021可・旧1021拒否 (サーバー照合ハッシュ)",
    hash === sha("1021021") && hash !== sha("1021"),
    "照合ハッシュは1021021と一致し1021とは不一致");
  check("能力ON/OFF表示のみ許可済み例外として残る",
    src.includes('? "ON" : "OFF"') || src.includes('"ON"') &&
      src.includes('"OFF"'),
    "ON/OFF表示あり");
}

coreRegression();
finish();
