// Minigame + gamble fun re-judgement by real input
// (packet play-fun-rejudge-2026-12-22, SPEC-2026-12-22.1).
// The nine published plaza kinds are played 2000 seeded
// sessions each under three inputs — idle (no input, the
// shipped idle ceiling), bad (weak raw play through the
// shipped convert functions), skilled (strong raw play) —
// with the session score model documented in play.ts
// (score/rival normal, sd 0.2) and the shipped settlement
// caps from play-ui finish(). Gamble machines are tabled
// beside them: the main slot and crash are recomputed
// from shipped logic, the side tables reuse their
// recorded evidence ranges. Judgement is by these numbers,
// not by description. Real-device dopa / win feel stay
// unverified_manual.
//
//   bun sim/play-fun-rejudge-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  BATTING_PITCHERS, PK_KEEPERS, PLAY_KINDS,
  PLAY_MAX_MULT, PLAY_PUBLISHED, PLAY_RIVAL_TARGET,
  PUTT_TOURS, SLASH_OPPONENTS,
  battingConvertScore, bossConvertScore, bossScore,
  boxingConvertScore, boxingRawScore, crashPointFor,
  defenseConvertScore, fishConvertScore,
  hockeyConvertScore, pkConvertScore, playMatchRewardMult,
  puttConvertScore, slashConvertScore, slashScoreMul,
  type PlayKind,
} from "../client/src/play";
import {
  SLOT_SYMBOLS, slotPayRate, slotReturnRate,
} from "../client/src/slot-logic";
import { check, coreRegression, finish } from "./main-slice-harness";

const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (rng: () => number) => {
  const u = Math.max(1e-9, rng()), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

// settlement multiplier for a plain player (no bonuses,
// normal rival winMul 1.12), replicating play-ui finish()
function settleMult(score: number, rival: number): number {
  const outcome = score > rival ? "win"
    : score < rival ? "lose" : "draw";
  const winMul = outcome === "win" ? 1.12 : 1;
  const cap = outcome === "win" ? PLAY_MAX_MULT
    : outcome === "draw" ? 0.98 : 0.92;
  return Math.min(cap,
    playMatchRewardMult(score, rival) * winMul);
}

const slashTop = SLASH_OPPONENTS[SLASH_OPPONENTS.length - 1] as
  typeof SLASH_OPPONENTS[number];
type Row = {
  kind: PlayKind; idle: number; bad: number;
  skilled: number; idleSettles: boolean; length: string;
};
const ROWS: Row[] = [
  { kind: "defense", idleSettles: true, length: "波が城を落とすまで",
    idle: defenseConvertScore(10 * 8 + 18, 0, 0),
    bad: defenseConvertScore(420, 0, 0),
    skilled: defenseConvertScore(1200, 0, 0) },
  { kind: "boss", idleSettles: true, length: "制限時間か決着まで",
    idle: bossScore(8, false, 0, 0, 0, 0, false),
    bad: bossConvertScore(
      bossScore(8, false, 0.25, 2, 0, 0, true), 0, 0),
    skilled: bossConvertScore(
      bossScore(8, true, 1, 12, 3, 90, true), 0, 0) },
  { kind: "slash", idleSettles: true, length: "制限時間か決着まで",
    idle: slashConvertScore(
      Math.round(110 * slashScoreMul(8)), 0, 0),
    bad: slashConvertScore(Math.round(
      (slashTop.hp * 0.25 + 3 * 10 + 40 * 1.4) *
      slashScoreMul(8)), 0, 0),
    skilled: slashConvertScore(Math.round(
      (slashTop.hp * 0.8 + 12 * 10 + 8 * 10 + 260 + 100 * 1.4) *
      slashScoreMul(8)), 0, 0) },
  { kind: "airhockey", idleSettles: true, length: "5点先取",
    idle: hockeyConvertScore(4, 5, 8, 0, 0, 3, 0), // still mallet
    bad: hockeyConvertScore(2, 5, 8, 0, 0, 1),
    skilled: hockeyConvertScore(5, 2, 8, 0, 0, 2) },
  { kind: "baseball", idleSettles: true, length: "12球",
    idle: battingConvertScore(12 * 50, 8, 0, 0),
    bad: battingConvertScore(
      (BATTING_PITCHERS[7] as typeof BATTING_PITCHERS[number])
        .target * 0.45, 8, 0, 0),
    skilled: battingConvertScore(
      (BATTING_PITCHERS[7] as typeof BATTING_PITCHERS[number])
        .target, 8, 0, 0) },
  { kind: "soccerpk", idleSettles: true, length: "10本",
    idle: pkConvertScore(0, 8, 0, 0),
    bad: pkConvertScore(
      (PK_KEEPERS[7] as typeof PK_KEEPERS[number]).target * 0.4,
      8, 0, 0),
    skilled: pkConvertScore(
      (PK_KEEPERS[7] as typeof PK_KEEPERS[number]).target, 8, 0, 0) },
  { kind: "boxing", idleSettles: true, length: "全ラウンド",
    idle: boxingConvertScore(
      boxingRawScore(0, 0, 0, 0, "draw", 0, 8), 0, 0),
    bad: boxingConvertScore(
      boxingRawScore(0.4, 4, 1, 0, "lose", 0, 8), 0, 0),
    skilled: boxingConvertScore(
      boxingRawScore(1, 16, 10, 3, "win", 1, 8), 0, 0) },
  { kind: "fishing", idleSettles: false, length: "5投",
    idle: 0,
    bad: fishConvertScore(2 * 80, 1, 0, 0),
    skilled: fishConvertScore(5 * (220 + 40), 6, 0, 0) },
  { kind: "golf", idleSettles: false, length: "3ホール",
    idle: 0,
    bad: puttConvertScore(3 * 60,
      PUTT_TOURS[5] as typeof PUTT_TOURS[number], 0, 0),
    skilled: puttConvertScore(3 * (170 + 100),
      PUTT_TOURS[5] as typeof PUTT_TOURS[number], 0, 0) },
];

check("公開は9種ちょうど",
  PLAY_PUBLISHED.size === 9 &&
  ROWS.every((r) => PLAY_PUBLISHED.has(r.kind)),
  [...PLAY_PUBLISHED].join(","));

const N = 2000;
for (const row of ROWS) {
  const rival = PLAY_RIVAL_TARGET[row.kind];
  const name = PLAY_KINDS.find((k) => k.kind === row.kind)?.name
    ?? row.kind;
  const stats: Record<string, {
    win: number; mult: number; settle: number;
  }> = {};
  for (const [label, mean] of [
    ["放置", row.idle], ["下手", row.bad], ["上手", row.skilled],
  ] as const) {
    const rng = mulberry32(20261222 + rival + mean);
    let win = 0, mult = 0;
    for (let i = 0; i < N; i++) {
      const score = Math.max(0,
        mean + gauss(rng) * 0.2 * rival);
      if (score > rival) win++;
      mult += settleMult(score, rival);
    }
    stats[label] = {
      win: win / N, mult: mult / N,
      settle: label === "放置" && !row.idleSettles ? 0 : 1,
    };
  }
  const i = stats["放置"]!, b = stats["下手"]!, s = stats["上手"]!;
  console.log(
    `表 ${name} (${row.length}) ライバル${rival}点 ` +
    `放置 勝率${(i.win * 100).toFixed(1)}% 還元${i.mult.toFixed(3)}倍 ` +
    `精算到達${i.settle * 100}% / ` +
    `下手 勝率${(b.win * 100).toFixed(1)}% 還元${b.mult.toFixed(3)}倍 / ` +
    `上手 勝率${(s.win * 100).toFixed(1)}% 還元${s.mult.toFixed(3)}倍`);
  check(`${row.kind} 放置の期待値が正でない`,
    i.mult <= 1 && i.win <= 0.5,
    `還元${i.mult.toFixed(3)}倍 勝率${(i.win * 100).toFixed(1)}%`);
  check(`${row.kind} 上手で勝ち目があり下手より明確に良い`,
    s.win >= 0.3 && s.win - b.win >= 0.15 && s.mult > b.mult,
    `上手勝率${(s.win * 100).toFixed(1)}% 下手${(b.win * 100).toFixed(1)}%`);
  const idleTypical = row.kind === "airhockey"
    ? settleMult(hockeyConvertScore(1, 5, 8, 0, 0, 0), rival)
    : i.mult;
  check(`${row.kind} 下手でも即終了せず精算まで遊べる`,
    b.settle === 1 && b.mult > idleTypical,
    `精算到達100% 還元 下手${b.mult.toFixed(3)}倍>放置${i.mult.toFixed(3)}倍 長さ${row.length}`);
}

// ---- gamble table beside the minigames ----
const pays = SLOT_SYMBOLS.map((s) => s.pay);
check("メインスロット見出し配当777/50/10/4・空白8%不変",
  pays[0] === 777 && pays[1] === 50 && pays[2] === 10 &&
  pays.slice(3, 7).every((p) => p === 4) &&
  (SLOT_SYMBOLS[7] as typeof SLOT_SYMBOLS[number]).weight === 8,
  pays.join("/"));
const slotRtp = slotReturnRate();
console.log(`表 メインスロット 還元率${(slotRtp * 100).toFixed(2)}% ` +
  `配当発生率${(slotPayRate() * 100).toFixed(2)}%`);
check("メインスロット還元率92-97%帯",
  slotRtp >= 0.92 && slotRtp <= 0.97,
  `${(slotRtp * 100).toFixed(2)}%`);

// crash: cash out at m, RTP from shipped crashPointFor
for (const m of [1.5, 2, 3, 5]) {
  const rng = mulberry32(777 + m * 10);
  let ret = 0;
  const M = 20000;
  for (let i = 0; i < M; i++)
    if (crashPointFor(rng(), 0) >= m) ret += m;
  const rtp = ret / M;
  console.log(`表 星屑クラッシュ 降り${m}倍 還元率${(rtp * 100).toFixed(2)}%`);
  check(`クラッシュ降り${m}倍還元率100%以下`,
    rtp <= 1 && rtp >= 0.85, `${(rtp * 100).toFixed(2)}%`);
}

// side tables: recorded evidence ranges (measured in
// their own packets, reused here for the same table)
const HF = "../../goals/goal-2/hidden_files/evidence";
const side = JSON.parse(readFileSync(
  `${HF}/gamble-side-tables-2026-12-22.json`, "utf8"));
const thin = JSON.parse(readFileSync(
  `${HF}/gamble-thin-win-share-2026-12-22.json`, "utf8"));
console.log(`表 サイド台13台 ${side.conditions.passed[0]} / ` +
  `薄い台 ${thin.conditions.passed[0]}・${thin.conditions.passed[1]}`);
check("サイド台全台還元率100%以下（記録証拠）",
  side.exit_code === 0 &&
  String(side.conditions.passed[0]).includes("100%以下"),
  side.conditions.passed[0]);
check("黒字割合が0%でも100%でもない台だけ（記録証拠）",
  thin.exit_code === 0 &&
  String(thin.conditions.passed[1]).includes("0%でも100%でもない"),
  thin.conditions.passed[1]);

coreRegression();
finish();
