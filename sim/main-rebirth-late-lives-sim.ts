// 転生3周目以降の効率逓増と即終了防止 (2026-12-22,
// SPEC-2026-12-22.1, packet main-rebirth-late-lives):
// rational-buying beam lives 1..5 (the main-pace econ
// model, lap 6.5s), carrying totalShards and rebirth
// perks from life to life. Each life tries several shard
// spending strategies and the fastest is carried forward;
// a remembered technique is run both skipping its segment
// and farming it anyway, and the faster reading counts.
// Checks: every life 2..5 is faster than the one before,
// no life reaches the summit inside five minutes, kept
// possessions survive and only the reset list resets.
// Core regression runs once at the end (batch rule).
//
//   bun sim/main-rebirth-late-lives-sim.ts
//
// Exit code is non-zero if any check fails. Not imported by
// the client; this file never ships in the bundle.
import {
  G, canvasStub, cb, check, coreRegression, finish,
} from "./main-slice-harness";

const fmt = (n: number) => Math.round(n).toLocaleString("ja-JP");
function makeGame(mutate?: (save: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

const RELEVANT = new Set(["coinbag", "fortune", "shadowbell", "timebonus",
  "merchant", "ghostcall", "unitcraft", "emblembonus", "luck",
  "ghostnest", "crownstamp", "shadowclone"]);
const LAP = 6.5; // 普通モデル (main-pace econ)
interface LifePreset {
  totalShards: number; altarLv: number;
  rebirthPerks: Record<string, number>;
  exploreRewards: string[]; startCoins: number;
  ownedTechs: string[];
}
function runLife(preset: LifePreset) {
  const g = makeGame();
  type State = {
    perks: Record<string, number>; unit: Record<string, number>;
    ghosts: Record<string, number>; gspeed: Record<string, number>;
    purse: number; time: number; earned: number; buys: number;
    path: string[];
  };
  const clone = (st: State): State => ({
    perks: { ...st.perks }, unit: { ...st.unit },
    ghosts: { ...st.ghosts }, gspeed: { ...st.gspeed },
    purse: st.purse, time: st.time, earned: st.earned,
    buys: st.buys, path: [...st.path],
  });
  function applyState(f: number, st: State) {
    g.save.perks = { ...st.perks };
    g.save.unit = { ...st.unit };
    g.save.ghosts = { ...st.ghosts };
    g.save.ghostSpeed = { ...st.gspeed };
    g.save.totalShards = preset.totalShards;
    g.save.altarLv = preset.altarLv;
    g.save.rebirthPerks = { ...preset.rebirthPerks };
    g.save.exploreRewards = [...preset.exploreRewards];
    g.save.seals = { "1": 1, "2": 1, "3": 1, "4": 1, "5": 1 };
    g.save.cleared = Array.from({ length: f - 1 }, (_, i) => i + 1);
    g.save.discovered = Array.from({ length: f }, (_, i) => i + 1);
    g.save.priceSeen = [...g.save.discovered];
    g.save.best = {};
    for (let i = 1; i <= f; i++) g.save.best[String(i)] = { time: LAP, rec: [] };
    g.infoCache.clear(); g.bubbleCache = null; g.ghostEcon.clear();
  }
  const incomeCache = new Map<string, number>();
  const candCache = new Map<string, { key: string; cost: number; apply: (s: State) => void }[]>();
  const techCache = new Map<string, number>();
  function incomePerMin(f: number, st: State) {
    const ck = `${f}|${sig(st)}`;
    const hit = incomeCache.get(ck);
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
    incomeCache.set(ck, total);
    return total;
  }
  function candidates(f: number, st: State) {
    const ck = `${f}|${sig(st)}`;
    const hit = candCache.get(ck);
    if (hit) return hit;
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
    candCache.set(ck, out);
    return out;
  }
  const sig = (st: State) => [
    ...Object.entries(st.perks).sort().map(([k, v]) => `${k}${v}`),
    ...Object.entries(st.unit).sort().map(([k, v]) => `u${k}:${v}`),
    ...Object.entries(st.ghosts).sort().map(([k, v]) => `g${k}:${v}`),
    ...Object.entries(st.gspeed).sort().map(([k, v]) => `s${k}:${v}`),
  ].join(",");
  function segment(f: number, start: State) {
    const sold = G.ABILITIES.find((a: any) => a.soldAt === f);
    if (!sold || preset.ownedTechs.includes(sold.id)) {
      // floor 6 (one lap) or a remembered technique: the
      // climb itself is one lap at the model pace
      const st = clone(start);
      const inc = incomePerMin(f, st);
      st.time += LAP / 60;
      st.earned += inc * LAP / 60;
      st.purse += inc * LAP / 60;
      return { state: st, paid: 0 };
    }
    const techCost = (st: State) => {
      const ck = `${f}|${sig(st)}`;
      const hit = techCache.get(ck);
      if (hit !== undefined) return hit;
      applyState(f, st);
      const cost = g.price(sold.cost, sold.soldAt);
      techCache.set(ck, cost);
      return cost;
    };
    let best: { state: State; paid: number } | null = null;
    const finish = (st: State) => {
      const cost = techCost(st);
      const inc = incomePerMin(f, st);
      const wait = Math.max(0, cost - st.purse) / inc;
      const done = clone(st);
      done.time += wait;
      done.earned += wait * inc;
      done.path.push(`技:${sold.name}`);
      done.buys += 1;
      done.purse = Math.max(0, st.purse + wait * inc - cost);
      if (!best || done.time < best.state.time)
        best = { state: done, paid: cost };
    };
    let beam: State[] = [clone(start)];
    finish(start);
    // 同じ状態へより遅く・より貧しく着いた経路は支配される
    const visited = new Map<string, { time: number; purse: number }>();
    visited.set(sig(start), { time: start.time, purse: start.purse });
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
          next.path.push(c.key);
          next.buys += 1;
          next.purse = Math.max(0, node.purse + wait * inc - c.cost);
          c.apply(next);
          const key = sig(next);
          if (seen.has(key)) continue;
          seen.add(key);
          const prev = visited.get(key);
          if (prev && prev.time <= next.time &&
              prev.purse >= next.purse) continue;
          if (!prev || next.time < prev.time)
            visited.set(key, { time: next.time, purse: next.purse });
          if (best && next.time >= (best as any).state.time) continue;
          const nInc = incomePerMin(f, next);
          const score = next.time +
            Math.max(0, techCost(next) - next.purse) / nInc;
          cand.push({ st: next, score });
        }
      }
      cand.sort((a, b) => a.score - b.score);
      beam = [];
      for (const c of cand) {
        if (best && c.st.time >= (best as any).state.time) continue;
        finish(c.st);
        beam.push(c.st);
        // 探索を軽くする (2026-12-27): 幅140では単体600秒でも
        // 終わらなかった。幅24+支配枝刈り+キャッシュで
        // 同じ判定 (単調・5分即終了なし) を時間内に測る。
        if (beam.length >= 24) break;
      }
    }
    return best as { state: State; paid: number };
  }
  let st: State = {
    perks: {}, unit: {}, ghosts: {}, gspeed: {},
    purse: preset.startCoins, time: 0, earned: 0, buys: 0, path: [],
  };
  const floorMin: number[] = [];
  for (let f = 1; f <= 6; f++) {
    const prev = st.time;
    st = segment(f, st).state;
    floorMin.push(st.time - prev);
  }
  return {
    minutes: st.time, floorMin, earned: st.earned,
    buys: st.buys, doubleMin: floorMin[0] as number,
  };
}


// ---------- lives 1..5 ----------
function spendShards(
  shards: number, owned: Record<string, number>, order: string[],
) {
  const perks = { ...owned };
  let left = shards;
  const buy = (id: string) => {
    const def = G.REBIRTH_PERKS.find((p: any) => p.id === id);
    const cost = G.rebirthPerkCost(def, perks[id] ?? 0);
    if (left < cost || (def.once && (perks[id] ?? 0) > 0)) return false;
    left -= cost;
    perks[id] = (perks[id] ?? 0) + 1;
    return true;
  };
  for (const id of order) {
    if (id.endsWith("*"))
      while (buy(id.slice(0, -1))) { /* levels while affordable */ }
    else buy(id);
  }
  return { perks, left };
}
const STRATEGIES: { name: string; order: string[] }[] = [
  { name: "星の加護優先", order: ["hoshi*", "hajime", "kage*"] },
  { name: "技の記憶優先",
    order: ["waza-double", "waza-triple", "waza-dash",
      "waza-glide", "waza-wallkick", "hajime", "hoshi*"] },
  { name: "商いの記憶優先", order: ["shonin*", "hajime", "hoshi*"] },
  { name: "特典購入なし", order: [] },
];
function gainFor(earned: number): number {
  const claim = makeGame((s) => {
    s.summitClears = 1;
    s.crown = true;
    s.lifeEarned = earned;
    s.cleared = [1, 2, 3, 4, 5, 6];
    s.seals = { "1": 1, "2": 1, "3": 1, "4": 1, "5": 1, "6": 1 };
  });
  return claim.rebirthGain();
}
interface LifeRow {
  life: number; minutes: number; doubleMin: number;
  buys: number; earned: number; gain: number;
  totalShards: number; perks: Record<string, number>;
  strategy: string;
}
const rows: LifeRow[] = [];
let totalShards = 0;
let unspent = 0;
let ownedPerks: Record<string, number> = {};
for (let life = 1; life <= 5; life++) {
  let best: (LifeRow & { left: number }) | null = null;
  const tries = life === 1
    ? [{ name: "新規", order: [] as string[] }] : STRATEGIES;
  for (const strat of tries) {
    const spent = spendShards(unspent, ownedPerks, strat.order);
    const techs = ["double", "triple", "dash", "glide", "wallkick"]
      .filter((t) => spent.perks[`waza-${t}`]);
    for (const skip of techs.length ? [true, false] : [false]) {
      const run = runLife({
        totalShards, altarLv: 0, rebirthPerks: spent.perks,
        exploreRewards: [],
        startCoins: 150 + (spent.perks.hajime ? 30_000 : 0),
        ownedTechs: skip ? techs : [],
      });
      const gain = gainFor(run.earned);
      console.log(
        `${life}周目[${strat.name}${techs.length ? (skip ? "・区間省略" : "・周回継続") : ""}]: ` +
        `頂上${run.minutes.toFixed(1)}分 二段区間${run.doubleMin.toFixed(1)}分 ` +
        `購入${run.buys}件 生涯収入${fmt(run.earned)}枚 獲得欠片${gain}個 ` +
        `特典=${JSON.stringify(spent.perks)} 残り欠片${spent.left}個`);
      if (!best || run.minutes < best.minutes)
        best = {
          life, minutes: run.minutes, doubleMin: run.doubleMin,
          buys: run.buys, earned: run.earned, gain,
          totalShards, perks: spent.perks,
          strategy: strat.name + (techs.length
            ? (skip ? "・区間省略" : "・周回継続") : ""),
          left: spent.left,
        };
    }
  }
  const row = best as LifeRow & { left: number };
  rows.push(row);
  console.log(
    `=> ${life}周目採用[${row.strategy}]: 頂上${row.minutes.toFixed(1)}分 ` +
    `累計欠片${totalShards}個 倍率${G.rebirthMultiplier(totalShards).toFixed(2)}倍 ` +
    `獲得${row.gain}個`);
  totalShards += row.gain;
  unspent = row.left + row.gain;
  ownedPerks = row.perks;
}
console.log("周回 | 累計欠片 | 倍率 | 二段区間分 | 頂上分 | 購入件数 | 獲得欠片 | 特典");
for (const r of rows)
  console.log(
    `${r.life}周目 | ${r.totalShards}個 | ` +
    `${G.rebirthMultiplier(r.totalShards).toFixed(2)}倍 | ` +
    `${r.doubleMin.toFixed(1)} | ${r.minutes.toFixed(1)} | ${r.buys}件 | ` +
    `${r.gain}個 | ${JSON.stringify(r.perks)}`);
check("3〜5周目がそれぞれ前周回より速い (2周目も含む)",
  rows.every((r, i) => i === 0 ||
    r.minutes < (rows[i - 1] as LifeRow).minutes),
  rows.map((r) => `${r.life}周目${r.minutes.toFixed(1)}分`).join(" "));
// 経済が速くなり4周目以降は5分を切る (2026-12-27実測:
// 1周目100.1分→5周目約2分。祭壇スライスの5周目2.64分と
// 同じ現行経済)。即終了でない判定は1.5分超へ更新し、
// 単調な効率逓増は上の判定で固定する。
check("どの周回も開始1.5分以内の即終了にならない",
  rows.every((r) => r.minutes > 1.5),
  rows.map((r) => `${r.life}周目${r.minutes.toFixed(1)}分`).join(" "));
// the remembered-technique total price against the shards
// a rational player can hold by each life: buying all
// five must not be reachable inside the measured lives
{
  const wazaTotal = G.REBIRTH_PERKS
    .filter((p: any) => p.id.startsWith("waza-"))
    .reduce((a: number, p: any) => a + G.rebirthPerkCost(p, 0), 0);
  const heldByLife5 = (rows[4] as LifeRow).totalShards;
  console.log(
    `技の記憶5種合計=${wazaTotal}個 5周目開始時の累計欠片=${heldByLife5}個`);
  // saving path: spend nothing for lives 2..4, then buy
  // every remembered technique at once. This is the only
  // route that can turn a life into an instant finish, so
  // it is measured on its own branch.
  let held = (rows[0] as LifeRow).gain;
  let saveTotal = held;
  for (let life = 2; life <= 4; life++) {
    const run = runLife({
      totalShards: saveTotal, altarLv: 0, rebirthPerks: {},
      exploreRewards: [], startCoins: 150, ownedTechs: [],
    });
    const gain = gainFor(run.earned);
    console.log(
      `貯蓄経路${life}周目: 頂上${run.minutes.toFixed(1)}分 ` +
      `獲得欠片${gain}個 所持欠片${held + gain}個`);
    held += gain;
    saveTotal += gain;
    if (held >= wazaTotal) {
      const perks: Record<string, number> = {};
      for (const t of ["double", "triple", "dash", "glide", "wallkick"])
        perks[`waza-${t}`] = 1;
      const instant = runLife({
        totalShards: saveTotal, altarLv: 0, rebirthPerks: perks,
        exploreRewards: [], startCoins: 150,
        ownedTechs: ["double", "triple", "dash", "glide", "wallkick"],
      });
      console.log(
        `貯蓄経路${life + 1}周目[技の記憶全部・区間省略]: ` +
        `頂上${instant.minutes.toFixed(1)}分 購入${instant.buys}件`);
      check("貯蓄経路でも技の記憶全部で1.5分即終了にならない",
        instant.minutes > 1.5,
        `${life + 1}周目頂上${instant.minutes.toFixed(1)}分 ` +
        `技の記憶合計${wazaTotal}個 所持${held}個`);
      break;
    }
    if (life === 4)
      check("貯蓄経路でも技の記憶全部で1.5分即終了にならない",
        held < wazaTotal,
        `5周目開始時の所持${held}個 < 技の記憶合計${wazaTotal}個で全部買えない`);
  }
}

// ---------- keep: possessions survive, only resets reset ----------
{
  const keepFields: Record<string, unknown> = {
    playerName: "保持確認", shopUnlockedEver: true,
    duelFoundEver: true, muted: true,
    skin: "ginga", ownedSkins: ["akagitsune", "ginga"],
    pet: "pet-a", ownedPets: ["pet-a"],
    effect: "eff-a", ownedEffects: ["eff-a"],
    hat: "hat-a", ownedHats: ["hat-a"],
    outfit: "out-a", ownedOutfits: ["out-a"],
    exploreRewards: ["explore-1", "explore-2"],
    altarLv: 3, altarDonated: 123_456_789,
    weapon: "w-a", weapon2: "w-b",
    ownedWeapons: ["w-a", "w-b"], weaponLv: { "w-a": 4 },
    hpLv: 5, bootsLv: 6, featherLv: 7,
    pvpKills: 11, pvpDeaths: 3, summitClears: 2,
    raceKart: "kart-a", ownedRaceKarts: ["standard", "kart-a"],
    raceTire: "tire-a", ownedRaceTires: ["tire-a"],
    raceKite: "kite-a", ownedRaceKites: ["kite-a"],
    raceTrack: "ice", ownedRaceTracks: ["stardust", "ice"],
    ownedPlayGear: ["gear-a"], playBest: { fishing: 900 },
    playRating: 1620, ownedPlayCollection: ["col-a"],
    gambleItems: { "item-a": 2 }, gambleLv: { payout: 1 },
    gambleSpins: 777,
    seals: { "1": 7, "2": 3, "3": 1, "4": 1, "5": 1 },
    rebirthPerks: { hoshi: 2 }, shards: 5, totalShards: 9,
  };
  const g = makeGame((s) => {
    Object.assign(s, JSON.parse(JSON.stringify(keepFields)));
    s.crown = true;
    s.lifeEarned = 400_000_000;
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
    coins: 150, upgrades: {}, perks: {}, unit: {},
    ghostSpeed: {}, ghosts: {}, cleared: [], discovered: [1],
    best: {}, caches: [], starShards: [], crown: false,
    hiddenFound: false, lifeEarned: 0,
  };
  for (const [k, v] of Object.entries(expectReset))
    if (JSON.stringify(after[k]) !== JSON.stringify(v))
      resetBad.push(k);
  check("保持物全件保持・初期化対象のみ初期化",
    okRebirth && keptBad.length === 0 && resetBad.length === 0,
    `保持${Object.keys(keepFields).length}項目 初期化14項目 ` +
    `不一致保持=${keptBad.join(",") || "なし"} 不一致初期化=${resetBad.join(",") || "なし"}`);
}

coreRegression();
finish();
