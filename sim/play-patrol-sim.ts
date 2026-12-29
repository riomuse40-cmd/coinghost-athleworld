// Play-plaza patrol measurement (2026-12-22): the nine
// published plaza games — entrance, start, end condition,
// settlement (shown reward = granted reward) and the
// もう1回 path — plus the idle bound (no input, coins
// never grow). Measured from the shipped pure functions
// in play.ts and source asserts on the wiring in
// play-ui.tsx / game.ts / pve-ui.tsx / versus-games-ui.tsx.
//
//   bun sim/play-patrol-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  PLAY_FEATURED_BONUS, PLAY_GEAR, PLAY_KINDS, PLAY_MAX_MULT,
  PLAY_PUBLISHED, PLAY_RIVAL_LEVELS, PLAY_RIVAL_TARGET,
  battingConvertScore, bossScore, boxingConvertScore,
  boxingRawScore, defenseConvertScore, gambleItemBonus,
  hockeyConvertScore, pkConvertScore, playCollectionBonus,
  playGearRewardBonus, playMatchRewardMult, slashConvertScore,
  slashScoreMul, type PlayKind,
} from "../client/src/play";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const pve = readFileSync("client/src/pve-ui.tsx", "utf8");
const versus = readFileSync("client/src/versus-games-ui.tsx", "utf8");
const versusBatting = readFileSync("client/src/versus-batting.ts", "utf8");
const versusPk = readFileSync("client/src/versus-pk.ts", "utf8");

// component + end condition per published kind, as wired
// in the plaza session render (play-ui.tsx)
const ROWS: {
  kind: PlayKind; component: string; end: string;
  endSource: string; endFile: string;
  // highest score reachable with zero input, from the
  // shipped score functions (see idle checks below)
  idleBound: number; idleWhy: string;
}[] = [
  { kind: "defense", component: "DefenseGame",
    end: "城の体力0か撤退", endSource: "if (s.castle <= 0)",
    endFile: pve,
    // support fire runs only 5s after the last tap; wave 1
    // is 10 normals (8 pts) + wave bonus 18, converted
    idleBound: defenseConvertScore(10 * 8 + 18, 0, 0),
    idleWhy: "援護は最後の操作から5秒だけ・第1波全滅でも上限" },
  { kind: "boss", component: "BossGame",
    end: "ボス撃破か自分の体力0か時間切れ",
    endSource: "const endBout = (win: boolean, how: string)",
    endFile: pve,
    idleBound: bossScore(8, false, 0, 0, 0, 0, false),
    idleWhy: "動かなければ得点0（bossScoreのmoved=false）" },
  { kind: "slash", component: "SlashGame",
    end: "どちらかの体力0か判定",
    endSource: "const endBout = (result: \"win\" | \"lose\" | \"draw\"",
    endFile: pve,
    // dealt 0 / counters 0 / draw is the idle ceiling
    idleBound: slashConvertScore(
      Math.round(110 * slashScoreMul(8)), 0, 0),
    idleWhy: "与ダメージ0・反撃0・引き分けでも上限" },
  { kind: "airhockey", component: "AirHockeyGame",
    end: "先に5点", endSource: "if ((s.me >= 5 || s.cpu >= 5)",
    endFile: versus,
    // stationary mallet: even a lucky 4-5 loss at tier 8
    idleBound: hockeyConvertScore(4, 5, 8, 0, 0, 3),
    idleWhy: "静止マレットで4-5負け・壁反射3回でも上限" },
  { kind: "baseball", component: "BaseballGame",
    end: "12球", endSource: "const BAT_PITCHES = 12;",
    endFile: versusBatting,
    // taking every pitch: only ball pitches pay 50, and
    // even 12 balls in a row convert below the rival
    idleBound: battingConvertScore(12 * 50, 8, 0, 0),
    idleWhy: "全12球ボール球を見送っても上限" },
  { kind: "soccerpk", component: "SoccerPkGame",
    end: "10本", endSource: "const PK_KICKS = 10;",
    endFile: versusPk,
    idleBound: pkConvertScore(0, 8, 0, 0),
    idleWhy: "蹴らなければ得点0" },
  { kind: "boxing", component: "BoxingGame",
    end: "3回ダウンか3ラウンド判定",
    endSource: "if (s.round >= BOX_ROUNDS)",
    endFile: versus,
    idleBound: boxingConvertScore(
      boxingRawScore(0, 0, 0, 0, "draw", 0, 8), 0, 0),
    idleWhy: "与ダメージ0・反撃0・引き分けでも上限" },
  { kind: "fishing", component: "FishingGame",
    end: "5匹に挑んで終了",
    endSource: "if (s.castIndex >= 5) { finishRound(); return; }",
    endFile: playUi,
    idleBound: 0,
    idleWhy: "投げなければ始まらず精算も起きない" },
  { kind: "golf", component: "GolfGame",
    end: "3ホール終了",
    endSource: "if (s.holeIdx >= 2) finishTour();",
    endFile: playUi,
    idleBound: 0,
    idleWhy: "打たなければ進まず精算も起きない" },
];

check("published kinds are exactly the nine rows",
  PLAY_PUBLISHED.size === 9 &&
  ROWS.every((r) => PLAY_PUBLISHED.has(r.kind)) &&
  [...PLAY_PUBLISHED].every((k) => ROWS.some((r) => r.kind === k)),
  [...PLAY_PUBLISHED].join(","));

// settlement, replicated from play-ui finish(): the
// reward multiplier for a score against the rival faced,
// with every bonus stacked at its maximum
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

for (const row of ROWS) {
  const def = PLAY_KINDS.find((k) => k.kind === row.kind);
  const rival = PLAY_RIVAL_TARGET[row.kind];
  const entry = !!def && def.name.length > 0 &&
    playUi.includes(`session?.kind === "${row.kind}"`) &&
    playUi.includes(`<${row.component}`) &&
    // round 50: finish takes the session object itself
    playUi.includes("finish(session, score, ratio, note)");
  const start = playUi.includes("if (!PLAY_PUBLISHED.has(tab)) return;") &&
    playUi.includes("参加費 ${fmtLog10(fee)}枚で${def.name}を始める") &&
    game.includes("payPlayFeeLog10(kind: PlayKind, feeLog: number");
  const end = row.endFile.includes(row.endSource);
  const idleMult = rewardMult(row.idleBound, rival);
  const idleOk = row.idleBound < rival && idleMult < 1;
  console.log(
    `row ${def?.name ?? row.kind} 入口=遊び広場タブ+参加費ボタン ` +
    `開始=参加費支払いで${row.component} 終了=${row.end} ` +
    `精算=表示額をそのまま付与 もう1回=同じ参加費ボタン ` +
    `放置上限=${row.idleBound}点/ライバル${rival}点 ` +
    `放置還元=${idleMult.toFixed(3)}倍 (${row.idleWhy})`);
  check(`${row.kind} entrance+start+end wiring`,
    entry && start && end,
    `entry=${entry} start=${start} end=${end}`);
  check(`${row.kind} idle never grows coins`, idleOk,
    `bound=${row.idleBound} rival=${rival} mult=${idleMult.toFixed(3)}`);
}

// shown reward = granted reward: the result panel prints
// the exact rewardLog, and the grant adds exactly that
check("settlement display = grant",
  playUi.includes("戻ったコイン {result.rewardLog < 0") &&
  playUi.includes("fmtLog10(result.rewardLog)}枚") &&
  playUi.includes("const delta = propsRef.current.onReward(kind, score, rewardLog,") &&
  game.includes("if (rewardLog >= 0) {\n      this.earnCoinsLog10(rewardLog);"),
  "panel prints rewardLog / grant adds rewardLog");
check("zero reward wording",
  playUi.includes("戻ったコインはなかった") &&
  playUi.includes("result.rewardLog === result.feeLog") &&
  playUi.includes("参加費が全額戻った") &&
  playUi.includes("参加費の一部が戻った") &&
  !playUi.includes("参加費がそのまま戻った"),
  "0枚 and exact-fee returns are not called a partial return");
// もう1回 stakes the shown fee exactly, all-in included
check("replay stakes the shown fee",
  playUi.includes("startRef.current(result.feeLog)") &&
  playUi.includes("もう1回！（{fmtLog10(result.feeLog)}枚）") &&
  game.includes("Math.min(feeLog, this.purseLog10())"),
  "result.feeLog is re-staked verbatim");
// outcome caps with every bonus stacked
{
  const rival = 900;
  check("idle score 0 pays 0", rewardMult(0, rival) === 0, "");
  check("loss never returns the fee",
    rewardMult(rival - 1, rival) < 1 &&
    rewardMult(Math.floor(rival / 2), rival) < 1,
    `near=${rewardMult(rival - 1, rival).toFixed(3)}`);
  check("draw never returns the fee",
    rewardMult(rival, rival) <= 0.98,
    `draw=${rewardMult(rival, rival).toFixed(3)}`);
  check("win caps at PLAY_MAX_MULT",
    rewardMult(rival * 4, rival) <= PLAY_MAX_MULT,
    `win=${rewardMult(rival * 4, rival).toFixed(3)} cap=${PLAY_MAX_MULT}`);
  const easy = PLAY_RIVAL_LEVELS[0];
  check("rival levels present",
    PLAY_RIVAL_LEVELS.length === 4 && easy.targetMul === 0.86,
    PLAY_RIVAL_LEVELS.map((l) => `${l.name}:${l.winMul}`).join("/"));
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
