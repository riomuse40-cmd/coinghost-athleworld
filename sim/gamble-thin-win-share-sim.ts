// ギャンブル黒字割合の薄い台の勝ち目 (2026-12-22,
// SPEC-2026-12-22.1, packet gamble-thin-win-share):
// roulette / pachinko / scratch session distributions at
// 1 / 10 / 100 plays, and whether the thin 100-play
// profit share (0.2% / 0.2% / 0.7% in the seat-compound
// model of gamble-late-session) can be lifted by a
// minimal change that keeps the headline pays, keeps
// the return rate at or under 100% (92-97% band), and
// never makes one cabinet clearly more advantageous
// than the others. Two models are measured side by side:
//   per-play  - one play is one spin / one card / one
//               pachinko seat, betting 1% of the purse
//   seat      - the late-session model: one "play" is a
//               whole seat (30 rounds at 50/1000 chips)
//               compounded 100 times at 1%
// Maintained: main slot has no upgrades and keeps
// 777/50/10/4 with 10% blanks, auto/all-in expectation
// is never positive, displayed pay = settled pay.
// Real-device win feel stays unverified_manual.
//
//   bun sim/gamble-thin-win-share-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  SLOT_SYMBOLS, gridMultiplier,
} from "../client/src/slot-logic";
import { check, coreRegression, finish } from "./main-slice-harness";

const gamble = readFileSync("client/src/gamble-ui.tsx", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");

const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
interface Stats {
  median: number; p10: number; p90: number;
  profitShare: number; mean: number;
}
function statsOf(finals: number[]): Stats {
  const sorted = [...finals].sort((a, b) => a - b);
  const q = (p: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] as number;
  return {
    median: q(0.5), p10: q(0.1), p90: q(0.9),
    profitShare: finals.filter((v) => v > 1).length / finals.length,
    mean: finals.reduce((a, b) => a + b, 0) / finals.length,
  };
}
// sessions of n plays betting 1% of the current purse
function sessions(
  play: (rng: () => number) => number, seed: number,
): Record<number, Stats> {
  const out: Record<number, Stats> = {};
  for (const n of [1, 10, 100]) {
    const rng = mulberry32(seed + n);
    const finals: number[] = [];
    for (let s = 0; s < 20000; s++) {
      let purse = 1;
      for (let i = 0; i < n; i++)
        purse *= 0.99 + 0.01 * play(rng);
      finals.push(purse);
    }
    out[n] = statsOf(finals);
  }
  return out;
}
const report = (name: string, rtp: number, by: Record<number, Stats>) => {
  for (const n of [1, 10, 100]) {
    const st = by[n] as Stats;
    console.log(
      `row ${name} ${n}回: 還元率${(rtp * 100).toFixed(1)}% ` +
      `黒字${(st.profitShare * 100).toFixed(1)}% ` +
      `中央${st.median.toFixed(3)}倍 10%点${st.p10.toFixed(3)} ` +
      `90%点${st.p90.toFixed(3)}`);
  }
};

// ---------- per-play generators from the shipped tables ----------
// roulette: red (exactly half of 1..36) at the printed pay
const roulettePays = [...gamble.matchAll(
  /\{ id: "(red|number)", name: "[^"]*", pay: ([\d.]+) \}/g,
)].map((m) => Number(m[2]));
const redPay = roulettePays[0] ?? 0;
const numPay = roulettePays[1] ?? 0;
const roulette = sessions(
  (rng) => (rng() < 0.5 ? redPay : 0), 101);
report("ルーレット(赤)", redPay / 2, roulette);
// scratch: pay/weight table parsed; best mark only,
// extra copies add half each
const scratchTable = [...gamble.matchAll(
  /\{ mark: "([^"])", color: "[^"]*", pay: ([\d.]+), weight: (\d+) \}/g,
)].map((m) => ({ mark: m[1] as string,
  pay: Number(m[2]), weight: Number(m[3]) }));
const scratchTotalW = scratchTable.reduce((a, s) => a + s.weight, 0);
const scratchPlay = (rng: () => number) => {
  const counts = scratchTable.map(() => 0);
  for (let k = 0; k < 9; k++) {
    let roll = rng() * scratchTotalW, idx = scratchTable.length - 1;
    for (let j = 0; j < scratchTable.length; j++) {
      roll -= (scratchTable[j] as typeof scratchTable[number]).weight;
      if (roll <= 0) { idx = j; break; }
    }
    counts[idx] = (counts[idx] as number) + 1;
  }
  let best = 0;
  counts.forEach((c, j) => {
    if (c >= 3) best = Math.max(best,
      (scratchTable[j] as typeof scratchTable[number]).pay *
        (1 + 0.5 * (c - 3)));
  });
  return best;
};
{
  const rng = mulberry32(7);
  let sum = 0;
  const N = 200000;
  for (let i = 0; i < N; i++) sum += scratchPlay(rng);
  var scratchRtp = sum / N;
}
const scratch = sessions(scratchPlay, 104);
report("スクラッチ", scratchRtp, scratch);
// pachinko: one seat is the play (150 balls); the seat
// multiplier distribution comes from the shipped-physics
// generator of gamble-patrol-sim, 連勝ボーナス applied
const dumpPath = "/tmp/gamble-muls-thin-win.json";
execFileSync("bun", ["sim/gamble-patrol-sim.ts"], {
  env: { ...process.env, GAMBLE_MULS_OUT: dumpPath },
  stdio: "pipe",
});
const dump = JSON.parse(readFileSync(dumpPath, "utf8")) as
  Record<string, { name: string; muls: number[] }>;
const seatMuls = (id: string) => (dump[id] as { muls: number[] }).muls;
const streakMean = (muls: number[]): number => {
  let streak = 0, total = 0;
  for (const mul of muls) {
    const bonus = mul > 1.05 ? 1 + Math.min(0.05, streak * 0.01) : 1;
    const eff = mul * bonus;
    total += eff;
    streak = eff > 1 ? streak + 1 : 0;
  }
  return total / muls.length;
};
const pachinkoMuls = seatMuls("pachinko");
const pachinko = sessions(
  (rng) => pachinkoMuls[Math.floor(rng() * pachinkoMuls.length)] as number,
  105);
report("パチンコ(1着席)", streakMean(pachinkoMuls), pachinko);

// ---------- seat-compound model (late-session) ----------
// one "play" = a whole seat compounded: roulette and
// scratch seats are 30 rounds at 50/1000 chips, pachinko
// seats are the dumped multipliers; 100 such plays at 1%
function seatCompound(
  seat: (rng: () => number) => number, seed: number,
): Stats {
  const rng = mulberry32(seed);
  const finals: number[] = [];
  for (let s = 0; s < 20000; s++) {
    let purse = 1, streak = 0;
    for (let i = 0; i < 100; i++) {
      const raw = seat(rng);
      const bonus = raw > 1.05 ? 1 + Math.min(0.05, streak * 0.01) : 1;
      const eff = raw * bonus;
      streak = eff > 1 ? streak + 1 : 0;
      purse *= 0.99 + 0.01 * eff;
    }
    finals.push(purse);
  }
  return statsOf(finals);
}
const chipSeat = (round: (rng: () => number, stake: number) => number) =>
  (rng: () => number) => {
    let chips = 1000;
    for (let r = 0; r < 30 && chips > 0; r++) {
      const stake = Math.min(50, chips);
      chips -= stake;
      chips += round(rng, stake);
    }
    return chips / 1000;
  };
const seatRoulette = seatCompound(chipSeat((rng, stake) =>
  rng() < 0.5 ? Math.round(stake * redPay) : 0), 201);
const seatScratch = seatCompound(chipSeat((rng, stake) =>
  Math.round(stake * scratchPlay(rng))), 204);
const seatPachinko = seatCompound(
  (rng) => pachinkoMuls[Math.floor(rng() * pachinkoMuls.length)] as number,
  205);
for (const [name, st] of [
  ["ルーレット", seatRoulette],
  ["パチンコ", seatPachinko],
  ["スクラッチ", seatScratch],
] as const)
  console.log(
    `row ${name} 着席100回複利: 黒字${(st.profitShare * 100).toFixed(1)}% ` +
    `中央${st.median.toFixed(3)}倍 10%点${st.p10.toFixed(3)} ` +
    `90%点${st.p90.toFixed(3)}`);

// ---------- checks ----------
const rtps: [string, number][] = [
  ["ルーレット赤", redPay / 2],
  ["ルーレット数字", numPay / 36],
  ["パチンコ", streakMean(pachinkoMuls)],
  ["スクラッチ", scratchRtp],
];
check("対象3台の還元率が100%以下で92〜97%帯",
  rtps.every(([, r]) => r >= 0.92 && r <= 0.97),
  rtps.map(([n, r]) => `${n}${(r * 100).toFixed(1)}%`).join(" "));
check("見出し配当不変(ルーレット赤黒1.9倍・数字34倍、スクラッチ7=6.8倍)",
  redPay === 1.9 && numPay === 34 &&
    scratchTable[0]?.pay === 6.8 &&
    hall.includes("数字的中34倍・赤黒1.9倍") &&
    hall.includes("7がそろえば6.8倍"),
  `赤=${redPay} 数字=${numPay} 7=${scratchTable[0]?.pay}`);
for (const [name, by] of [
  ["ルーレット", roulette],
  ["パチンコ", pachinko],
  ["スクラッチ", scratch],
] as const) {
  const share = (by[100] as Stats).profitShare;
  check(`${name} 100回(1回=1勝負・1%賭け)黒字割合が0%でも100%でもなく薄くない`,
    share > 0.03 && share < 1,
    `黒字${(share * 100).toFixed(1)}% 単回${((by[1] as Stats).profitShare * 100).toFixed(1)}% ` +
    `10回${((by[10] as Stats).profitShare * 100).toFixed(1)}%`);
}
for (const [name, st] of [
  ["ルーレット", seatRoulette],
  ["パチンコ", seatPachinko],
  ["スクラッチ", seatScratch],
] as const)
  check(`${name} 着席100回複利でも黒字割合が0%でも100%でもない`,
    st.profitShare > 0 && st.profitShare < 1,
    `黒字${(st.profitShare * 100).toFixed(2)}%`);
check("オート放置と全ベットで期待値が正にならない",
  rtps.every(([, r]) => r - 1 < 0),
  `期待利益/賭け金 最大=${Math.max(...rtps.map(([, r]) => r - 1)).toFixed(4)}`);
{
  const pays = SLOT_SYMBOLS.map((s) => s.pay);
  const settled = [
    gridMultiplier([0, 0, 0, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([1, 1, 1, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([2, 2, 2, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([3, 3, 3, 7, 7, 7, 7, 7, 7]).mul,
  ];
  check("メインスロット強化なし・777/50/10/4倍・空白8%・表示配当=精算",
    JSON.stringify(pays) === "[777,50,10,4,4,4,4,0]" &&
      JSON.stringify(settled) === "[777,50,10,4]" &&
      (SLOT_SYMBOLS[7] as typeof SLOT_SYMBOLS[number]).weight === 8 &&
      hall.includes("777=777倍") &&
      hall.includes("const payoutMul = 1; // 強化なし"),
    `配当=${pays.join("/")} 精算=${settled.join("/")}`);
}
coreRegression();
finish();
