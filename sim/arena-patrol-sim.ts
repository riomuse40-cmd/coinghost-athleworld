// Arena + weapon-PVE settlement proof (2026-12-22,
// SPEC-2026-12-22.1 slice 1): the eight versus games in
// versus-games-ui.tsx and the five weapon-PVE games in
// pve-ui.tsx, measured from the shipped pure functions in
// play.ts plus source asserts on the wiring.
//
//   bun sim/arena-patrol-sim.ts
//
// Published kinds (quality gate: nine plaza games total)
// must show an entrance, finish against an idle player,
// settle shown reward = granted reward, never profit on a
// loss/idle, and restart from もう1回. Unpublished kinds
// must NOT show an entrance or start (republishing judged
// games would be a spec regression); their component and
// settlement wiring is still asserted so a future remake
// cannot silently lose the settlement path, and their idle
// score bound must stay below the rival target.
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  PLAY_CATEGORY, PLAY_FEATURED_BONUS, PLAY_GEAR, PLAY_KINDS,
  PLAY_MAX_MULT, PLAY_PUBLISHED, PLAY_RIVAL_TARGET,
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

// ski idle score, replicated from SkiGame: the fox never
// steers (x stays at centre), gates sit at the shipped
// deterministic centres, widest gear gate half-width.
// The finish bonus requires actual steering (steered flag),
// so idle never collects it.
function skiIdleBound(): number {
  const maxPower = Math.max(...PLAY_GEAR.map((g) => g.power));
  const gateHalf = 86 + Math.min(44, maxPower * 4);
  let score = 0;
  for (let i = 0; i < 30; i++) {
    const cx = 170 + ((i * 197) % 380);
    if (Math.abs(360 - cx) <= gateHalf) score += 60;
    else score = Math.max(0, score - 40);
  }
  return score;
}

interface Row {
  kind: PlayKind;
  shelf: "versus" | "pve";
  component: string;
  end: string;
  endSource: string;
  endFile: string;
  // when the idle-finish mechanism lives in a different
  // file than the end condition (split constants)
  idleFile?: string;
  // published kinds: the shipped mechanism that ends the
  // match with zero player input
  idleFinish: string;
  idleFinishSource: string;
  // highest score reachable with zero input (or, for kinds
  // that cannot finish idle, the highest losing score)
  idleBound: number;
  idleWhy: string;
}

const ROWS: Row[] = [
  // ---- 対戦アリーナ 8種 (versus-games-ui.tsx) ----
  { kind: "connect4", shelf: "versus", component: "Connect4Game",
    end: "4つ並ぶか盤面満杯", endSource: 'finish("lose", b2)',
    endFile: versus,
    idleFinish: "未公開・入口なし（無入力では始まらない）",
    idleFinishSource: "if (turn !== \"me\" || doneRef.current) return;",
    // losing score 120 + stones*10, at most 21 own stones
    idleBound: 120 + 21 * 10,
    idleWhy: "負け得点の上限" },
  { kind: "airhockey", shelf: "versus", component: "AirHockeyGame",
    end: "先に5点", endSource: "if ((s.me >= 5 || s.cpu >= 5)",
    endFile: versus,
    idleFinish: "パックは自動で動き、止まれば再サーブ",
    idleFinishSource: "stallResets",
    idleBound: hockeyConvertScore(4, 5, 8, 0, 0, 3),
    idleWhy: "静止マレットで4-5負け・壁反射3回でも上限" },
  { kind: "baseball", shelf: "versus", component: "BaseballGame",
    end: "12球", endSource: "const BAT_PITCHES = 12;",
    endFile: versusBatting,
    idleFinish: "投球は自動で進み見送りで決着",
    idleFinishSource: "const BAT_PITCHES = 12;",
    idleBound: battingConvertScore(12 * 50, 8, 0, 0),
    idleWhy: "全12球ボール球を見送っても上限" },
  { kind: "soccerpk", shelf: "versus", component: "SoccerPkGame",
    end: "10本", endSource: "const PK_KICKS = 10;",
    endFile: versusPk, idleFile: versus,
    idleFinish: "蹴らなければ時間切れで1本消化",
    idleFinishSource: 's.resultKind = "timeout";',
    idleBound: pkConvertScore(0, 8, 0, 0),
    idleWhy: "蹴らなければ得点0" },
  { kind: "boxing", shelf: "versus", component: "BoxingGame",
    end: "3回ダウンか3ラウンド判定",
    endSource: "if (s.round >= BOX_ROUNDS)",
    endFile: versus,
    idleFinish: "ラウンド時計と相手の攻撃で決着",
    idleFinishSource: "if (s.roundLeft <= 0) {",
    idleBound: boxingConvertScore(
      boxingRawScore(0, 0, 0, 0, "draw", 0, 8), 0, 0),
    idleWhy: "与ダメージ0・反撃0・引き分けでも上限" },
  { kind: "billiards", shelf: "versus", component: "BilliardsGame",
    end: "10ショットか全落とし",
    endSource: "} else if (s.shots <= 0) {",
    endFile: versus,
    idleFinish: "未公開・入口なし（無入力では始まらない）",
    idleFinishSource: "s.shots -= 1;",
    idleBound: 0,
    idleWhy: "撞かなければ得点0" },
  { kind: "ski", shelf: "versus", component: "SkiGame",
    end: "30門通過", endSource: "const totalGates = 30;",
    endFile: versus,
    idleFinish: "未公開・入口なし（滑走自体は自動で進む）",
    idleFinishSource: "s.dist += speed * dt;",
    idleBound: skiIdleBound(),
    idleWhy: "最強道具の門幅でも中央固定の得点上限・完走加算は操作必須" },
  { kind: "hitblow", shelf: "versus", component: "HitBlowGame",
    end: "先に当てるか10回",
    endSource: "if (nextHistory.length >= 10) {",
    endFile: versus,
    idleFinish: "未公開・入口なし（無入力では始まらない）",
    idleFinishSource: "if (doneRef.current || guess.length !== 4) return;",
    // losing score 260 + bestHit*130, bestHit at most 3
    // without winning; only reachable by guessing 10 times
    idleBound: 260 + 3 * 130,
    idleWhy: "負け得点の上限（10回予想して初めて届く）" },
  // ---- 武器PVE 5種 (pve-ui.tsx) ----
  { kind: "defense", shelf: "pve", component: "DefenseGame",
    end: "城の体力0か撤退", endSource: "if (s.castle <= 0)",
    endFile: pve,
    idleFinish: "波は自動で寄せ、城が落ちて決着",
    idleFinishSource: "if (s.castle <= 0)",
    idleBound: defenseConvertScore(10 * 8 + 18, 0, 0),
    idleWhy: "援護は最後の操作から5秒だけ・第1波全滅でも上限" },
  { kind: "boss", shelf: "pve", component: "BossGame",
    end: "ボス撃破か自分の体力0か時間切れ",
    endSource: 'endBout(false, "時間切れ")',
    endFile: pve,
    idleFinish: "制限時間か被弾で決着",
    idleFinishSource: 'endBout(false, "動かない狐を見切って去った")',
    idleBound: bossScore(8, false, 0, 0, 0, 0, false),
    idleWhy: "動かなければ得点0" },
  { kind: "danmaku", shelf: "pve", component: "DanmakuGame",
    end: "60秒生存かライフ0",
    endSource: "if (elapsed >= 60) {",
    endFile: pve,
    idleFinish: "未公開・入口なし（時間と被弾で決着する作り）",
    idleFinishSource: "if (s.lives <= 0) {",
    // survival points 7/s for 60s + 150 clear bonus; the
    // weapon only scores on kills the player aims at
    idleBound: 7 * 60 + 150,
    idleWhy: "生存点と完走加算だけの上限" },
  { kind: "sniper", shelf: "pve", component: "SniperGame",
    end: "45秒", endSource: "if (elapsed >= 45) { finish(); return; }",
    endFile: pve,
    idleFinish: "未公開・入口なし（45秒で決着する作り）",
    idleFinishSource: "if (elapsed >= 45) { finish(); return; }",
    idleBound: 0,
    idleWhy: "撃たなければ得点0" },
  { kind: "slash", shelf: "pve", component: "SlashGame",
    end: "どちらかの体力0か判定",
    endSource: 'const endBout = (result: "win" | "lose" | "draw"',
    endFile: pve,
    idleFinish: "相手の攻撃と判定時計で決着",
    idleFinishSource: 'const endBout = (result: "win" | "lose" | "draw"',
    idleBound: slashConvertScore(
      Math.round(110 * slashScoreMul(8)), 0, 0),
    idleWhy: "与ダメージ0・反撃0・引き分けでも上限" },
];

const versusKinds = ROWS.filter((r) => r.shelf === "versus");
const pveKinds = ROWS.filter((r) => r.shelf === "pve");
check("arena shelf is exactly eight versus kinds",
  versusKinds.length === 8 &&
  versusKinds.every((r) => PLAY_CATEGORY[r.kind] === "versus"),
  versusKinds.map((r) => r.kind).join(","));
check("weapon PVE shelf is exactly five kinds",
  pveKinds.length === 5 &&
  pveKinds.every((r) => PLAY_CATEGORY[r.kind] === "pve"),
  pveKinds.map((r) => r.kind).join(","));
const publishedRows = ROWS.filter((r) => PLAY_PUBLISHED.has(r.kind));
check("published arena+PVE kinds are the seven judged kinds",
  publishedRows.length === 7 &&
  ["airhockey", "baseball", "soccerpk", "boxing",
   "defense", "boss", "slash"]
    .every((k) => PLAY_PUBLISHED.has(k as PlayKind)),
  publishedRows.map((r) => r.kind).join(","));

// settlement, replicated from play-ui finish(): reward
// multiplier for a score against the rival faced, with
// every bonus stacked at its maximum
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
  const published = PLAY_PUBLISHED.has(row.kind);
  // entrance: the plaza shelf lists published kinds only,
  // and start() refuses unpublished kinds outright
  const entrance = published
    ? playUi.includes("(k) => PLAY_PUBLISHED.has(k.kind) &&")
    : !PLAY_PUBLISHED.has(row.kind) &&
      playUi.includes("if (!PLAY_PUBLISHED.has(tab)) return;");
  const wiring = !!def && def.name.length > 0 &&
    playUi.includes(`session?.kind === "${row.kind}"`) &&
    playUi.includes(`<${row.component}`) &&
    playUi.includes(
      `finish("${row.kind}", session.feeLog, score, ratio, note)`);
  const end = row.endFile.includes(row.endSource);
  const idleFinish = (row.idleFile ?? row.endFile).includes(row.idleFinishSource);
  const idleMult = rewardMult(row.idleBound, rival);
  const idleOk = row.idleBound < rival && idleMult < 1;
  // a plain loss at any score below the rival, and a draw,
  // never return the fee even with every bonus stacked
  const lossOk = rewardMult(rival - 1, rival) <= 0.92 &&
    rewardMult(Math.floor(rival / 2), rival) < 1 &&
    rewardMult(rival, rival) <= 0.98;
  console.log(
    `row ${def?.name ?? row.kind} 公開=${published ? "入口あり" : "入口なし"} ` +
    `終了=${row.end} 無入力決着=${row.idleFinish} ` +
    `放置上限=${row.idleBound}点/ライバル${rival}点 ` +
    `放置還元=${idleMult.toFixed(3)}倍 (${row.idleWhy})`);
  check(`${row.kind} entrance matches publication`,
    entrance, `published=${published}`);
  check(`${row.kind} component+settlement wiring`, wiring,
    `component=${row.component}`);
  check(`${row.kind} end condition + idle finish mechanism`,
    end && idleFinish, `end=${end} idleFinish=${idleFinish}`);
  check(`${row.kind} idle/loss never grows coins`,
    idleOk && lossOk,
    `bound=${row.idleBound} rival=${rival} mult=${idleMult.toFixed(3)}`);
}

// ski finish bonus must require steering, or the widest
// gear lets an idle fox collect it (measured: idle score
// 740 + 300 bonus would beat the 900 rival target)
check("ski finish bonus requires steering",
  versus.includes("steered") &&
  versus.includes("if (s.steered) {"),
  "idle fox collects gate points only, no finish bonus");

// shown reward = granted reward, and もう1回 re-stakes
// exactly the fee the result panel showed
check("settlement display = grant",
  playUi.includes("戻ったコイン {result.rewardLog < 0") &&
  playUi.includes("fmtLog10(result.rewardLog)}枚") &&
  playUi.includes(
    "const delta = propsRef.current.onReward(kind, score, rewardLog,") &&
  game.includes("if (rewardLog >= 0) {\n      this.earnCoinsLog10(rewardLog);"),
  "panel prints rewardLog / grant adds rewardLog");
check("replay stakes the shown fee",
  playUi.includes("startRef.current(result.feeLog)") &&
  playUi.includes("もう1回！（{fmtLog10(result.feeLog)}枚）") &&
  game.includes("Math.min(feeLog, this.purseLog10())"),
  "result.feeLog is re-staked verbatim");
// quitting mid-match refunds nothing and pays nothing
check("quit refunds nothing",
  playUi.includes("途中でやめる（参加費は戻らず、報酬もなし）"),
  "fee already spent, no reward on quit");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
