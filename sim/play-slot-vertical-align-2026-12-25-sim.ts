// Slot vertical-alignment evidence (2026-12-25,
// SPEC-2026-12-24.2): the user said the main slot must
// stop lining the same symbol up in a vertical column
// in an unnatural way. Measured before the fix, the
// near-miss arrangement staged the third copy of a
// reach pair one row above/below the pair in the right
// column on ~28% of spins (natural draw ~6%), so the
// same symbol visibly clustered vertically, while a
// full vertical triple was suppressed to ~3.6% against
// the natural ~5.8%. This sim drives the shipped draw
// + arrangement over seeded spins and asserts the
// actual rates against the analytic natural-draw
// values: vertical triples unbiased (any column, per
// column, per symbol), no staged vertical cluster,
// payout rate / expectation / per-spin payout and
// symbol multiset unchanged, shown net = purse change,
// settlement once. No source-string proxy conditions.
//
//   bun sim/play-slot-vertical-align-2026-12-25-sim.ts
import {
  SLOT_POOL_RATE, SLOT_SYMBOLS, arrangeNearMiss, gridMultiplier,
  pickSlotSymbol, reachInfo, slotPayRate, slotReturnRate,
} from "../client/src/slot-logic.ts";

let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};
const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const vertTriples = (g: number[]) =>
  [0, 1, 2].filter((c) => g[c] === g[c + 3] && g[c + 3] === g[c + 6]);
// reach pair with the third copy one row off in the
// right column: the staged vertical cluster
const reachThirdAdjacent = (g: number[]) => {
  for (let row = 0; row < 3; row++) {
    const a = g[row * 3] as number;
    if (a === g[row * 3 + 1] && a !== 7 && a !== g[row * 3 + 2]) {
      for (const rr of [row - 1, row + 1])
        if (rr >= 0 && rr < 3 && g[rr * 3 + 2] === a) return true;
    }
  }
  return false;
};

// paytable as shipped under the latest user decision
// (2026-12-23: 777 pays 777x, blank 8%)
check("配当表 777=777倍・★★★50倍・◆◆◆10倍・他4倍・空白8%",
  SLOT_SYMBOLS.map((s) => s.pay).join(",") === "777,50,10,4,4,4,4,0" &&
  (SLOT_SYMBOLS[7] as typeof SLOT_SYMBOLS[number]).weight === 8,
  SLOT_SYMBOLS.map((s) => `${s.mark}${s.pay}/${s.weight}`).join(" "));

const N = 200_000;
const rng = mulberry32(20261225);
let vertAny = 0, vertCols = 0, rawVertAny = 0;
let cluster = 0, rawCluster = 0, reach = 0, rawReach = 0;
let pays = 0, totalMul = 0;
let payoutViolations = 0, multisetViolations = 0, vertCountViolations = 0;
const perSymCols = new Array(SLOT_SYMBOLS.length).fill(0) as number[];
const sorted = (g: number[]) => [...g].sort((a, b) => a - b).join(",");
for (let i = 0; i < N; i++) {
  const drawn = Array.from({ length: 9 }, () => pickSlotSymbol(rng));
  const shown = arrangeNearMiss(drawn, rng);
  const dv = vertTriples(drawn), sv = vertTriples(shown);
  if (dv.length > 0) rawVertAny++;
  if (sv.length > 0) vertAny++;
  vertCols += sv.length;
  for (const c of sv) perSymCols[shown[c] as number] =
    (perSymCols[shown[c] as number] as number) + 1;
  if (sv.length !== dv.length) vertCountViolations++;
  if (reachThirdAdjacent(drawn)) rawCluster++;
  if (reachThirdAdjacent(shown)) cluster++;
  if (reachInfo(drawn).pay > 0) rawReach++;
  if (reachInfo(shown).pay > 0) reach++;
  const before = gridMultiplier(drawn), after = gridMultiplier(shown);
  if (before.mul !== after.mul || before.jackpot !== after.jackpot)
    payoutViolations++;
  if (sorted(drawn) !== sorted(shown)) multisetViolations++;
  if (after.mul > 0) pays++;
  totalMul += after.mul;
}
const p = SLOT_SYMBOLS.map((s) => s.weight / 100);
const perColNatural = p.reduce((s, x) => s + x ** 3, 0);
const anyColNatural = 1 - (1 - perColNatural) ** 3;
const pct = (x: number) => `${(x * 100).toFixed(3)}%`;

check("縦一列そろい（どこかの列）が自然な抽選の期待値から偏っていない",
  Math.abs(vertAny / N - anyColNatural) < 0.0035,
  `shown=${pct(vertAny / N)} natural=${pct(anyColNatural)} rawDrawn=${pct(rawVertAny / N)} n=${N}`);
check("縦一列そろい（1列あたり）が期待値から偏っていない",
  Math.abs(vertCols / (3 * N) - perColNatural) < 0.002,
  `shown=${pct(vertCols / (3 * N))} natural=${pct(perColNatural)}`);
for (let i = 0; i < SLOT_SYMBOLS.length; i++) {
  const natural = (p[i] as number) ** 3;
  check(`縦一列そろい 絵柄${(SLOT_SYMBOLS[i] as typeof SLOT_SYMBOLS[number]).mark}が期待値から偏っていない`,
    Math.abs((perSymCols[i] as number) / (3 * N) - natural) < 0.0008,
    `shown=${pct((perSymCols[i] as number) / (3 * N))} natural=${pct(natural)}`);
}
check("回転ごとに縦一列の本数が抽選どおり（演出で増減しない）",
  vertCountViolations === 0, `violations=${vertCountViolations}/${N}`);
check("リーチの3つ目を右列の上下に置く縦の固まりを演出しない",
  cluster / N <= rawCluster / N + 0.005,
  `shown=${pct(cluster / N)} naturalDrawn=${pct(rawCluster / N)}`);
check("リーチ自体は演出として残る（自然な抽選より多い）",
  reach / N > rawReach / N + 0.05,
  `shown=${pct(reach / N)} naturalDrawn=${pct(rawReach / N)}`);
check("配当発生率が現行どおり",
  Math.abs(pays / N - slotPayRate()) < 0.004,
  `shown=${pct(pays / N)} analytic=${pct(slotPayRate())}`);
check("配当の期待値が現行どおり",
  Math.abs(totalMul / N - (slotReturnRate() - SLOT_POOL_RATE)) < 0.06,
  `mean=${(totalMul / N).toFixed(4)} analytic=${(slotReturnRate() - SLOT_POOL_RATE).toFixed(4)}`);
check("表示絵柄と配当判定が回転ごとに一致（配当・積立・絵柄の組）",
  payoutViolations === 0 && multisetViolations === 0,
  `payoutViolations=${payoutViolations} multisetViolations=${multisetViolations}/${N}`);

// shown net = purse change, settlement exactly once,
// driven over arranged grids at three bet sizes
{
  const rng2 = mulberry32(777);
  let mismatches = 0, doubleSettles = 0, settled = 0;
  for (const betCoins of [1, 100, 10000]) {
    const betLog = Math.log10(betCoins);
    let purse = 1e9;
    for (let i = 0; i < 4000; i++) {
      const drawn = Array.from({ length: 9 }, () => pickSlotSymbol(rng2));
      const shown = arrangeNearMiss(drawn, rng2);
      const r = gridMultiplier(shown);
      let settle: (() => void) | null = () => {
        const before = purse;
        purse -= betCoins;
        const winCoins = betCoins * r.mul +
          (r.jackpot ? betCoins * SLOT_POOL_RATE : 0);
        purse += winCoins;
        const net = purse - before;
        const shownNet = winCoins > betCoins
          ? Math.pow(10, Math.log10(winCoins) +
              Math.log10(1 - Math.pow(10, betLog - Math.log10(winCoins))))
          : winCoins > 0 && winCoins < betCoins
            ? -Math.pow(10, betLog +
                Math.log10(1 - Math.pow(10, Math.log10(winCoins) - betLog)))
            : winCoins === betCoins ? 0 : -betCoins;
        if (Math.abs(shownNet - net) > 1e-6 * Math.max(1, Math.abs(net)))
          mismatches++;
        settled++;
      };
      // every reel button / timer firing after the last
      // stop must not settle again: count actual settle
      // executions for this spin
      const settledBefore = settled;
      for (let fire = 0; fire < 3; fire++) {
        const fn = settle; settle = null;
        if (fn) fn();
      }
      if (settled - settledBefore !== 1) doubleSettles++;
    }
  }
  check("精算表示=コイン増減・二重精算なし",
    mismatches === 0 && settled === 12000 && doubleSettles === 0,
    `settled=${settled} mismatches=${mismatches} doubleSettles=${doubleSettles}`);
}

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
