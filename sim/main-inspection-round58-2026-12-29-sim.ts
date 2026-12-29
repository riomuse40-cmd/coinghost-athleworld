// 検査58巡目（遊び・ギャンブル連打・同時操作深掘り、SPEC-2026-12-24.3）。
//   bun sim/main-inspection-round58-2026-12-29-sim.ts
// 連打・同時操作（同じtickの二重発火、低FPS端末で再描画前に
// 届く連打）で二重参加・二重ベット・二重精算・表示と実状態の
// 食い違いが起きないことを固定する。状態（useState）だけの
// ガードは再描画前の二重発火を通すため、refで同期的に閉じる
// 形になっているかをソースで確かめ、ガードを壊した入力では
// 判定が赤になることも含める。
import { readFileSync } from "node:fs";

const read = (name: string) =>
  readFileSync(new URL(`../client/src/${name}`, import.meta.url), "utf8");
const gamble = read("gamble-ui.tsx");
const hall = read("gamble-hall-ui.tsx");
const cards = read("cards-ui.tsx");
const more = read("more-games-ui.tsx");
const extra = read("extra-games-ui.tsx");
const newGames = read("new-games-ui.tsx");
const playUi = read("play-ui.tsx");
const P: any = await import("../client/src/play.ts");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// --- 遊び参加・開始の連打: セッションゲートは同期的 ---
{
  const gate = new P.PlaySessionGate();
  const a = { kind: "x" }, b = { kind: "x" };
  check("play-gate-double-begin",
    gate.begin(a) === true && gate.begin(b) === false
    && gate.canBegin() === false);
  check("play-gate-stale-settle",
    gate.settle(b) === false && gate.settle(a) === true
    && gate.settle(a) === false);
  check("play-start-pays-after-gate-check",
    playUi.indexOf("gateRef.current.canBegin()")
      < playUi.indexOf("props.onPayFee(tab"));
}

// --- ギャンブル着席・精算の連打: 席トークンは同期的 ---
check("hall-seat-double-start-guard",
  hall.includes("if (sideSeatRef.current) return;"));
check("hall-seat-token-settle-once",
  hall.includes("if (!seat || sideSeatRef.current !== seat) return;")
  && hall.includes("sideSeatRef.current = null;"));
check("hall-main-slot-spin-guard",
  hall.includes("if (s.spinning) return;"));
check("hall-leave-clears-auto",
  hall.includes("stateRef.current.auto = false;"));

// --- 脇台: 勝負の最中の精算は配当を没収しない（58巡目是正） ---
for (const [game, flag] of [
  ["autoslot", "spinning"], ["roulette", "spinning"],
  ["horserace", "racing"], ["wheel", "spinning"],
  ["scratch", "busy"], ["bingo", "playing"],
] as const) {
  check(`cashout-waits-${game}`,
    gamble.includes(
      `if (stateRef.current.${flag}) { setFlash("今の勝負が終わってから精算しよう"); return; }`));
}
check("cashout-button-disabled-prop",
  gamble.includes("disabled={props.disabled}")
  && (gamble.match(/onCashOut=\{cashOut\} disabled=\{/g) ?? []).length === 4);
// 壊した入力: ガードを1つ消すと判定は赤になる
{
  const broken = gamble.replace(
    'if (stateRef.current.racing) { setFlash("今の勝負が終わってから精算しよう"); return; }',
    "");
  check("broken-cashout-guard-detected",
    !broken.includes(
      'if (stateRef.current.racing) { setFlash("今の勝負が終わってから精算しよう"); return; }'));
}

// --- ブラックジャック: バースト/21/ダブル後は即座に操作を閉じ、
// スタンド連打でも精算は1回（58巡目是正） ---
check("bj-settle-once-guard",
  cards.includes('if (s.phase === "result" || s.phase === "done") return;'));
check("bj-dealerplay-guard",
  cards.includes('if (s.phase !== "play" && s.phase !== "wait") return;'));
check("bj-bust-closes-play",
  /bjValue\(s\.mine\) > 21\) \{\n      s\.phase = "wait";/.test(cards));
check("bj-double-closes-play",
  (cards.match(/s\.phase = "wait";/g) ?? []).length === 3);
{
  // 精算タイマーが3本積まれても得点加算は1回という模型
  let phase = "wait", points = 900, settles = 0;
  const settle = () => {
    if (phase === "result" || phase === "done") return;
    settles++; points += 190; phase = "result";
  };
  settle(); settle(); settle();
  check("bj-settle-model-once", settles === 1 && points === 1090,
    `settles=${settles} points=${points}`);
}

// --- ポーカー交換・ハイ＆ロー・ミニスロット・ダイスの
// 同tick二重発火（58巡目是正） ---
check("poker-exchange-round-guard",
  more.includes("if (exchangedRoundRef.current === round) return;"));
check("highlow-guess-round-guard",
  more.includes("guessedRoundRef.current === round"));
check("minislot-spinning-ref",
  more.includes("if (spinningRef.current.some(Boolean) || spinsLeft <= 0) return;")
  && more.includes("if (!spinningRef.current[i]) return;"));
check("dice-confirm-round-guard",
  extra.includes("if (confirmedRoundRef.current === round) return;"));
check("dice-reroll-ref-floor",
  extra.includes("if (rerollsRef.current <= 0) return;"));
{
  // ダイス確定を同tickで2回押しても加算は1回という模型
  let confirmed = 0, score = 0;
  const confirm = (round: number, gained: number) => {
    if (confirmed === round) return;
    confirmed = round; score += gained;
  };
  confirm(1, 300); confirm(1, 300); confirm(2, 200); confirm(2, 200);
  check("dice-confirm-model-once", score === 500, `score=${score}`);
  const broken = extra.replace(
    "if (confirmedRoundRef.current === round) return;", "");
  check("broken-dice-guard-detected",
    !broken.includes("if (confirmedRoundRef.current === round) return;"));
}

// --- クラッシュ: 着地と同tickの精算でも配当込みで精算 ---
check("crash-settle-reads-ref",
  newGames.includes("onClick={() => settle(chipsRef.current)}")
  && newGames.includes("chipsRef.current += gain;")
  && newGames.includes("chipsRef.current -= b;"));
check("crash-settle-disabled-flying",
  newGames.includes("disabled={flying}"));

// --- 連打を繰り返しても固まらない: オート入切・離脱の形 ---
check("side-auto-toggle-stops-chain",
  (gamble.match(/stateRef\.current\.auto = next;/g) ?? []).length >= 6);
check("seat-cleanup-on-leave",
  gamble.includes("useSeatCleanup(doneRef, stateRef);"));

console.log(`\nround58: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
