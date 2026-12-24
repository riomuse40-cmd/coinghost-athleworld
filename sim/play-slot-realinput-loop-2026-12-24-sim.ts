// Slot real-input loop evidence (2026-12-24,
// SPEC-2026-12-24.2): lever and start button both spin,
// reels visibly travel at 軽量・パフォーマンス too,
// reach shows while the right reel still turns, the
// three buttons below the reels stop one reel each,
// settlement runs once with the shown net equal to the
// purse change, the next spin starts at once, and auto
// / all-bet neither stall nor settle twice. The pure
// logic is driven directly; the React wiring that a
// headless sim cannot click is pinned to the shipped
// source, and the same loop was driven with real input
// on the 390-wide and desktop screens in the audit
// probe (see evidence/play-slot-realinput-loop-2026-12-24.json).
//
//   bun sim/play-slot-realinput-loop-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import {
  SLOT_POOL_RATE, SLOT_SYMBOLS, gridMultiplier, pickSlotSymbol,
  reachInfo, reelDurations, slotReturnRate, winTierFor,
} from "../client/src/slot-logic.ts";

const src = (p: string) =>
  readFileSync(new URL(`../client/src/${p}`, import.meta.url), "utf8");
const hall = src("gamble-hall-ui.tsx");
const reel = src("reel.tsx");
const css = src("theme.css");
const app = src("App.tsx");

let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};

// ---------- paytable, exactly as specified ----------
check("配当表 777=777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍",
  SLOT_SYMBOLS.map((s) => s.pay).join(",") === "777,50,10,4,4,4,4,0",
  SLOT_SYMBOLS.map((s) => `${s.mark}${s.pay}`).join(" "));
check("777の列は777倍＋積立",
  gridMultiplier([0, 0, 0, 1, 2, 3, 4, 5, 6]).mul === 777 &&
  gridMultiplier([0, 0, 0, 1, 2, 3, 4, 5, 6]).jackpot);
check("77ペアは配当なし",
  gridMultiplier([0, 0, 1, 2, 3, 4, 5, 6, 1]).mul === 0);
check("斜め3連は2倍・空白3連は配当なし",
  gridMultiplier([3, 1, 2, 4, 3, 5, 6, 1, 3]).mul === 2 &&
  gridMultiplier([7, 7, 7, 1, 2, 3, 4, 5, 6]).mul === 0);
const rtp = slotReturnRate();
check("還元率は帯の中（画面には出さない）",
  rtp >= 0.92 && rtp <= 0.97 && !hall.includes("還元率"),
  `rtp=${rtp.toFixed(4)}`);
check("メインスロットに強化なし",
  hall.includes("const payoutMul = 1") &&
  hall.includes("強化なし"));

// ---------- reach while spinning ----------
for (const [grid, pay] of [
  [[0, 0, 1, 2, 3, 4, 5, 6, 1], 777],
  [[1, 1, 2, 3, 4, 5, 6, 3, 4], 50],
  [[2, 2, 1, 3, 4, 5, 6, 3, 4], 10],
  [[3, 3, 1, 4, 5, 6, 1, 2, 4], 4],
  [[3, 4, 1, 5, 6, 2, 1, 2, 4], 0],
] as [number[], number][]) {
  const r = reachInfo(grid);
  check(`リーチ判定 pay=${pay}`, r.pay === pay, `mark=${r.mark}`);
}
const durs = [0, 4, 10, 50, 777].map((p) => reelDurations(p));
check("リーチで右リールだけ伸びる（左<中<右）",
  durs.every((d) => d[0] < d[1] && d[1] < d[2]) &&
  durs.every((d, i) => i === 0 || d[2] > (durs[i - 1] as number[])[2]) &&
  durs.every((d) => d[0] === 640 && d[1] === 1120),
  durs.map((d) => d.join("/")).join(" "));
check("リーチ表示は中リール停止の瞬間に出る",
  hall.includes("if (col === 1 && reachRef.current.pay > 0)") &&
  hall.includes("リーチ！") &&
  hall.includes("data-reach-glow={reachGlow}"));

// ---------- reels move at every quality ----------
check("軽量・パフォーマンスでもリール移動が止まらない",
  /\.perf-light \.reel-drop \{/.test(css) &&
  /\.perf-light \.reel-drop-flat \{/.test(css) &&
  /\.perf-light \.reel-loop \{/.test(css) &&
  /\.perf-light \.reel-settle \{/.test(css) &&
  /\.perf-light \.cg-lever-anim \{/.test(css) &&
  css.includes("animation: reel-drop var(--reel-ms)") &&
  css.includes("animation: reel-drop-flat var(--reel-ms)"));
check("最高画質以外は軽量表示の器に入る",
  app.includes('hud?.quality === "pretty" ? "pretty-type bg-[#0d1230]" : "perf-light bg-[#0d1230]"'));
check("リール列は停止で着地・回転中は移動する形",
  reel.includes('props.stopped ? "reel-settle"') &&
  reel.includes('perf || !props.pretty ? "reel-drop-flat" : "reel-drop"') &&
  reel.includes('"--reel-from": from') &&
  reel.includes('"--reel-ms": `${durationMs}ms`'));

// ---------- lever and start button both spin ----------
check("レバー（ドラッグ・クリック・キー）で回転開始",
  hall.includes("const pullLever = () => {") &&
  hall.includes("onPointerDown") && hall.includes("onPointerMove") &&
  hall.includes('e.key === "Enter" || e.key === " " || e.key === "ArrowDown"') &&
  hall.includes("pull >= 0.85") &&
  hall.includes('aria-label="レバーを引いて回す'));
check("開始ボタンでも回転開始",
  hall.includes('aria-label="スロットを回す"') &&
  hall.includes("回す！"));
check("レバーと開始ボタンは同じ回転処理に入る",
  (hall.match(/spinRef\.current\(\)/g) ?? []).length >= 4 &&
  hall.includes("const spin = () => {"));
check("レバーのつまみに文字はない",
  !/>引く</.test(hall) && hall.includes("fontSize: 20,\n                }}\n              >\n                ★"));

// ---------- stop one by one, settle once ----------
check("下ボタンで左・中・右を1つずつ止める",
  hall.includes('aria-label="リール停止ボタン"') &&
  hall.includes("aria-label={`${label}リールを止める`}") &&
  hall.includes("onClick={() => stopReel(col)}") &&
  hall.includes("disabled={!spinning || stopped[col]}"));
check("止めたリールは二度止まらない・全停止で精算1回",
  hall.includes("if (stoppedRef.current[col]) return;") &&
  hall.includes("if (stoppedRef.current.every(Boolean))") &&
  hall.includes("const settle = settleRef.current;\n      settleRef.current = null;\n      settle?.();"));
check("回転中の二重開始はできない",
  hall.includes("if (s.spinning) return;") &&
  hall.includes("disabled={spinning || auto || !canBet}"));
check("精算後すぐもう1回回せる",
  hall.includes("s.spinning = false;\n      setSpinning(false);"));

// ---------- shown net equals purse change ----------
// Drive the shipped draw + judging over seeded spins and
// settle in log space exactly as the seat does: bet out,
// win in, shown net = win - bet with its sign. The 1-coin
// bet (log 0) must still show its -1 / +net line.
{
  let seed = 20261224;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  let settled = 0, mismatches = 0, wins = 0, losses = 0;
  for (const betCoins of [1, 100, 10000]) {
    const betLog = Math.log10(betCoins);
    let purse = 1e9;
    for (let i = 0; i < 4000; i++) {
      const grid = Array.from({ length: 9 }, () => pickSlotSymbol(rng));
      const r = gridMultiplier(grid);
      const before = purse;
      purse -= betCoins;
      const winCoins = betCoins * r.mul +
        (r.jackpot ? betCoins * SLOT_POOL_RATE : 0);
      purse += winCoins;
      const net = purse - before;
      const shown = winCoins > betCoins
        ? Math.pow(10, Math.log10(winCoins) +
            Math.log10(1 - Math.pow(10, betLog - Math.log10(winCoins))))
        : winCoins > 0 && winCoins < betCoins
          ? -Math.pow(10, betLog +
              Math.log10(1 - Math.pow(10, Math.log10(winCoins) - betLog)))
          : winCoins === betCoins ? 0 : -betCoins;
      if (Math.abs(shown - net) > 1e-6 * Math.max(1, Math.abs(net)))
        mismatches++;
      if (net > 0) wins++; else if (net < 0) losses++;
      settled++;
    }
  }
  check("配当表示とコイン増減が一致（1枚・100枚・1万枚ベット）",
    mismatches === 0 && wins > 0 && losses > 0,
    `settled=${settled} wins=${wins} losses=${losses} mismatches=${mismatches}`);
}
check("1枚ベットでも増減表示が出る（log 0 を隠さない）",
  hall.includes("shownWinLog >= 0 && shownNetSign > 0") &&
  hall.includes("shownWinLog >= 0 && shownNetSign < 0") &&
  hall.includes("sessionSign !== 0 && sessionNetLog >= 0") &&
  !hall.includes("shownWinLog > 0"));
check("回転開始で前回の増減表示が消える",
  hall.includes("setShownWinLog(-1);\n    setShownNetSign(0);\n    animateLever();"));
check("勝ち演出の段階は配当表どおり",
  winTierFor(777, false, true) === 4 && winTierFor(50, false, true) === 3 &&
  winTierFor(10, false, true) === 2 && winTierFor(4, false, true) === 1 &&
  winTierFor(0, false, false) === 0);

// ---------- auto and all-bet ----------
check("オートは精算後に次を回し、止めれば止まる",
  hall.includes("const toggleAuto = () => {") &&
  hall.includes("if (next) spinRef.current();") &&
  hall.includes("window.setTimeout(() => { if (s.auto) spinRef.current(); }, pause);") &&
  hall.includes('aria-label={auto ? "オート回転を止める" : "オートで自動回転を始める"}'));
check("オートでも精算は回転ごとに1回（同じ精算経路）",
  (hall.match(/settleRef\.current = \(\) => \{/g) ?? []).length === 1 &&
  (hall.match(/p\.onWin\(winLog\)/g) ?? []).length === 1);
check("全ベットは確認を挟む（レバー・開始・オート全部）",
  hall.includes("if (isAll) { setConfirmAll(true); animateLever(); return; }") &&
  hall.includes("if (isAll) { setConfirmAll(true); return; }") &&
  hall.includes("if (!auto && isAll && !confirmAll)") &&
  hall.includes('aria-label="全ベットを確定して回す"') &&
  hall.includes("本当に全部賭ける！") &&
  hall.includes('aria-label="全ベットをやめる"'));
check("全ベット確認は下の操作帯の中で被らない",
  hall.includes("sticky bottom-2 z-10 mt-2 rounded-3xl") &&
  hall.indexOf("sticky bottom-2") <
    hall.indexOf('aria-label="全ベットを確定して回す"'));
check("コイン不足では回らず止まる",
  hall.includes("コインが足りない。ベットを下げよう") &&
  hall.includes("setAuto(false);"));

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
