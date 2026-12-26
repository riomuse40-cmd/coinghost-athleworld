// Play-plaza public-nine quality measurement (packet
// play-public9-quality-2026-12-22): for each published
// kind, the idle ceiling and the losing/draw settlement
// expectation (every bonus stacked, all-in included —
// the fee cancels in the multiplier), and the win-rate
// gap between no input and skilled input. Scores come
// from the shipped conversion functions in play.ts;
// skilled scores are strong-but-attainable formula
// inputs (a tier-8 win, five clean rarity-2 fish, three
// two-stroke par-4 holes, a held defense), tabled per
// kind. Win rates use the session model documented in
// play.ts (score/rival normal, sd 0.2): the idle mean is
// the idle ceiling over the rival target, the skilled
// mean is the skilled score over the rival target.
// Entrance -> start -> end -> settlement -> replay
// wiring is asserted on the shipped sources, as in
// play-patrol-sim.ts. Real-device feel/dopa stay
// unverified_manual.
//
//   bun sim/play-public9-quality-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  BATTING_PITCHERS, PK_KEEPERS, PLAY_FEATURED_BONUS,
  PLAY_GEAR, PLAY_KINDS, PLAY_MAX_MULT, PLAY_PUBLISHED,
  PLAY_RIVAL_TARGET, PUTT_TOURS, SLASH_OPPONENTS,
  battingConvertScore, bossConvertScore, bossScore,
  boxingConvertScore, boxingRawScore, defenseConvertScore,
  fishConvertScore, gambleItemBonus, hockeyConvertScore,
  pkConvertScore, playCollectionBonus, playGearRewardBonus,
  playMatchRewardMult, puttConvertScore, slashConvertScore,
  slashScoreMul, type PlayKind,
} from "../client/src/play";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const pve = readFileSync("client/src/pve-ui.tsx", "utf8");
const versus = readFileSync("client/src/versus-games-ui.tsx", "utf8");
const versusBatting = readFileSync("client/src/versus-batting.ts", "utf8");
const versusPk = readFileSync("client/src/versus-pk.ts", "utf8");

// settlement multiplier with every bonus stacked at its
// maximum, replicated from play-ui finish() (the same
// replication play-patrol-sim.ts measures)
function rewardMult(score: number, rival: number): number {
  const outcome = score > rival ? "win"
    : score < rival ? "lose" : "draw";
  const winMul = outcome === "win" ? 1.3
    : outcome === "draw" ? 1.05 : 1;
  const maxPower = Math.max(...PLAY_GEAR.map((g) => g.power));
  const bonusRaw = winMul * 1.16 *
    playCollectionBonus(5) * gambleItemBonus(48) *
    playGearRewardBonus(maxPower) * PLAY_FEATURED_BONUS;
  const bonusCap = Math.max(1.18, winMul);
  const outcomeCap = outcome === "win" ? PLAY_MAX_MULT
    : outcome === "draw" ? 0.98 : 0.92;
  return Math.min(outcomeCap,
    playMatchRewardMult(score, rival) *
    Math.min(bonusCap, bonusRaw));
}
// standard normal CDF (Abramowitz-Stegun 7.1.26)
function phi(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 +
    t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
const winRate = (score: number, rival: number) =>
  phi((score / rival - 1) / 0.2);

const slashTop = SLASH_OPPONENTS[SLASH_OPPONENTS.length - 1] as
  typeof SLASH_OPPONENTS[number];
const ROWS: {
  kind: PlayKind; component: string; endSource: string;
  endFile: string; idleBound: number; idleWhy: string;
  skilled: number; skilledWhy: string;
}[] = [
  { kind: "defense", component: "DefenseGame",
    endSource: "if (s.castle <= 0)", endFile: pve,
    idleBound: defenseConvertScore(10 * 8 + 18, 0, 0),
    idleWhy: "援護は最後の操作から5秒だけ",
    skilled: defenseConvertScore(1200, 0, 0),
    skilledWhy: "波を守り続けて素点1200" },
  { kind: "boss", component: "BossGame",
    endSource: "const endBout = (win: boolean, how: string)",
    endFile: pve,
    idleBound: bossScore(8, false, 0, 0, 0, 0, false),
    idleWhy: "動かなければ得点0",
    skilled: bossConvertScore(
      bossScore(8, true, 1, 12, 3, 90, true), 0, 0),
    skilledWhy: "最上位撃破・反撃12・部位破壊3・残り90秒" },
  { kind: "slash", component: "SlashGame",
    endSource: "const endBout = (result: \"win\" | \"lose\" | \"draw\"",
    endFile: pve,
    idleBound: slashConvertScore(
      Math.round(110 * slashScoreMul(8)), 0, 0),
    idleWhy: "与ダメージ0・引き分けでも上限",
    skilled: slashConvertScore(Math.round(
      (slashTop.hp * 0.8 + 12 * 10 + 8 * 10 + 260 + 100 * 1.4) *
      slashScoreMul(8)), 0, 0),
    skilledWhy: "最上位撃破・反撃12・会心8・残り体力100" },
  { kind: "airhockey", component: "AirHockeyGame",
    endSource: "if ((s.me >= 5 || s.cpu >= 5)", endFile: versus,
    idleBound: hockeyConvertScore(4, 5, 8, 0, 0, 3),
    idleWhy: "静止マレットで4-5負けでも上限",
    skilled: hockeyConvertScore(5, 2, 8, 0, 0, 2),
    skilledWhy: "最上位に5-2・壁反射2" },
  { kind: "baseball", component: "BaseballGame",
    endSource: "const BAT_PITCHES = 12;", endFile: versusBatting,
    idleBound: battingConvertScore(12 * 50, 8, 0, 0),
    idleWhy: "全12球ボール球を見送っても上限",
    skilled: battingConvertScore(
      (BATTING_PITCHERS[7] as typeof BATTING_PITCHERS[number]).target,
      8, 0, 0),
    skilledWhy: "最上位投手の勝ち点ちょうど" },
  { kind: "soccerpk", component: "SoccerPkGame",
    endSource: "const PK_KICKS = 10;", endFile: versusPk,
    idleBound: pkConvertScore(0, 8, 0, 0),
    idleWhy: "蹴らなければ得点0",
    skilled: pkConvertScore(
      (PK_KEEPERS[7] as typeof PK_KEEPERS[number]).target, 8, 0, 0),
    skilledWhy: "最上位キーパーの勝ち点ちょうど" },
  { kind: "boxing", component: "BoxingGame",
    endSource: "if (s.round >= BOX_ROUNDS)", endFile: versus,
    idleBound: boxingConvertScore(
      boxingRawScore(0, 0, 0, 0, "draw", 0, 8), 0, 0),
    idleWhy: "与ダメージ0・引き分けでも上限",
    skilled: boxingConvertScore(
      boxingRawScore(1, 16, 10, 3, "win", 1, 8), 0, 0),
    skilledWhy: "最上位に3ダウン勝ち・反撃16・会心10" },
  { kind: "fishing", component: "FishingGame",
    endSource: "if (s.castIndex >= 5) { finishRound(); return; }",
    endFile: playUi,
    idleBound: 0, idleWhy: "投げなければ精算も起きない",
    skilled: fishConvertScore(5 * (220 + 40), 6, 0, 0),
    skilledWhy: "深淵で稀少度2を5匹きれいに釣る" },
  { kind: "golf", component: "GolfGame",
    endSource: "if (s.holeIdx >= 2) finishTour();", endFile: playUi,
    idleBound: 0, idleWhy: "打たなければ精算も起きない",
    skilled: puttConvertScore(3 * (170 + 100),
      PUTT_TOURS[5] as typeof PUTT_TOURS[number], 0, 0),
    skilledWhy: "銀河の巡り3ホールとも2打" },
];

check("公開は厳選9種ちょうど",
  PLAY_PUBLISHED.size === 9 &&
  ROWS.every((r) => PLAY_PUBLISHED.has(r.kind)) &&
  [...PLAY_PUBLISHED].every((k) => ROWS.some((r) => r.kind === k)),
  [...PLAY_PUBLISHED].join(","));

for (const row of ROWS) {
  const def = PLAY_KINDS.find((k) => k.kind === row.kind);
  const rival = PLAY_RIVAL_TARGET[row.kind];
  const idleMult = rewardMult(row.idleBound, rival);
  const loseMult = rewardMult(rival - 1, rival);
  const drawMult = rewardMult(rival, rival);
  const idleWin = winRate(row.idleBound, rival);
  const skilledWin = winRate(row.skilled, rival);
  console.log(
    `表 ${def?.name ?? row.kind} ライバル${rival}点 ` +
    `放置上限${row.idleBound}点(${row.idleWhy}) 還元${idleMult.toFixed(3)}倍 ` +
    `負け際還元${loseMult.toFixed(3)}倍 引き分け還元${drawMult.toFixed(3)}倍 ` +
    `熟練${row.skilled}点(${row.skilledWhy}) ` +
    `勝率 放置${(idleWin * 100).toFixed(1)}% 熟練${(skilledWin * 100).toFixed(1)}%`);
  check(`${row.kind} 放置・負け・引き分け期待値0以下（全ボーナス・全ベットでも倍率不変）`,
    idleMult - 1 <= 0 && loseMult - 1 <= 0 && drawMult - 1 <= 0 &&
    row.idleBound < rival,
    `放置${(idleMult - 1).toFixed(3)} 負け${(loseMult - 1).toFixed(3)} ` +
    `引き分け${(drawMult - 1).toFixed(3)}（参加費比）`);
  check(`${row.kind} 操作あり/なし勝率差10ポイント以上`,
    row.skilled > rival && skilledWin - idleWin >= 0.10,
    `放置${(idleWin * 100).toFixed(1)}% 熟練${(skilledWin * 100).toFixed(1)}% ` +
    `差${((skilledWin - idleWin) * 100).toFixed(1)}ポイント`);
  const entry = !!def && def.name.length > 0 &&
    playUi.includes(`session?.kind === "${row.kind}"`) &&
    playUi.includes(`<${row.component}`) &&
    playUi.includes(
      `finish("${row.kind}", session.feeLog, score, ratio, note)`);
  const start = playUi.includes("if (!PLAY_PUBLISHED.has(tab)) return;") &&
    playUi.includes("参加費 ${fmtLog10(fee)}枚で${def.name}を始める") &&
    game.includes("payPlayFeeLog10(kind: PlayKind, feeLog: number");
  const end = row.endFile.includes(row.endSource);
  check(`${row.kind} 入口→開始→勝敗→精算→もう1回`,
    entry && start && end &&
    playUi.includes("startRef.current(result.feeLog)") &&
    playUi.includes("もう1回！（{fmtLog10(result.feeLog)}枚）"),
    `入口=${entry} 開始=${start} 終了=${end}`);
}
check("精算表示額=付与額",
  playUi.includes("戻ったコイン {result.rewardLog < 0") &&
  playUi.includes("fmtLog10(result.rewardLog)}枚") &&
  game.includes("if (rewardLog >= 0) {\n      this.earnCoinsLog10(rewardLog);"),
  "結果表示のrewardLogをそのまま付与");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
