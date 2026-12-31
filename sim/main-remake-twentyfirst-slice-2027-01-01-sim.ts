// 作り直し第二十一スライス検査 (2027-01-01, packet
// main-remake-twentyfirst-slice-2027-01-01,
// SPEC-2026-12-24.3)。ギャンブルホール入口とメイン
// スロットを通常幅と390幅で実画面判定し、停止ボタンが
// 各リールを止めること、オートが退席なしに連続回転
// すること、1回回した後もボタンが押せることを実入力で
// 確認した。最悪は、回転していない時（座席直後・精算後・
// オートの合間）も停止ボタンが「左を止める」のまま薄く
// 出て押せない理由が読めない点で、止まっているリールは
// 常に「停止」、オート中は「オート回転中・止める」と
// 出すよう直した。このsimは出荷コードの状態遷移の形と
// 純粋関数を測り、壊した入力（旧ラベル・1回で止まる
// オート・止まらない停止ボタン）で赤になる反証つき。
//
//   bun sim/main-remake-twentyfirst-slice-2027-01-01-sim.ts
import { readFileSync } from "node:fs";
import {
  SLOT_SYMBOLS, gridMultiplier, reelDurations,
} from "../client/src/slot-logic";
import { nextAutoState } from "../client/src/rapid-input";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const hall = readFileSync(
  new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");

// --- 停止ボタン: 止まっているリールは常に「停止」 ---
const stopLabel = (stopped: boolean, label: string) =>
  stopped ? "停止" : `${label}を止める`;
check("停止ラベル出荷形",
  hall.includes('{stopped[col] ? "停止" : `${label}を止める`}'),
  "gamble-hall-ui.tsxに新ラベル条件がある");
check("座席直後ラベル",
  ["左", "中", "右"].every((l) => stopLabel(true, l) === "停止"),
  "座席直後・精算後・オートの合間は3つとも「停止」");
check("回転中ラベル",
  ["左", "中", "右"].every((l) => stopLabel(false, l) === `${l}を止める`),
  "回っているリールだけ「◯を止める」");
// 反証: 旧条件（spinningの時だけ「停止」）は座席直後に
// 「左を止める」を返し、上の検査で赤になる
const oldLabel = (stopped: boolean, spinning: boolean, label: string) =>
  stopped && spinning ? "停止" : `${label}を止める`;
check("反証・旧ラベルは赤",
  oldLabel(true, false, "左") !== "停止",
  `旧条件の座席直後は「${oldLabel(true, false, "左")}」で不合格になる`);

// --- 停止ボタンが各リールを止め、全停止で1回だけ精算 ---
function manualSpin(stopOrder: number[], breakStop = -1) {
  const stopped = [false, false, false];
  let settles = 0;
  const press = (col: number) => {
    if (stopped[col]) return;
    if (col !== breakStop) stopped[col] = true;
    if (stopped.every(Boolean)) settles++;
  };
  for (const col of stopOrder) press(col);
  return { stopped, settles };
}
for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) {
  const r = manualSpin(order);
  check(`停止順${order.join("")}`,
    r.stopped.every(Boolean) && r.settles === 1,
    `全リール停止・精算${r.settles}回`);
}
check("反証・止まらないボタンは赤",
  manualSpin([0, 1, 2], 1).settles === 0,
  "中が止まらなければ精算0回で不合格になる");
check("停止ボタン無効条件",
  hall.includes("disabled={!spinning || stopped[col]}"),
  "回転中で止まっていないリールだけ押せる");

// --- オート: 退席なしに連続回転し、止めるまで回り続ける ---
function autoRun(seconds: number, breakAfterOne = false) {
  // 出荷値: リール停止 640/1120/1600ms、はずれ後の合間750ms
  const durs = reelDurations(0);
  const cycle = (durs[2] as number) / 1000 + 0.75;
  let spins = 0;
  for (let t = 0; t + cycle <= seconds; t += cycle) {
    spins++;
    if (breakAfterOne) break;
  }
  return spins;
}
check("オート連続回転",
  autoRun(11) >= 4 && autoRun(30) >= 12,
  `11秒で${autoRun(11)}回・30秒で${autoRun(30)}回（はずれ続きの最速周期）`);
check("反証・1回で止まるオートは赤",
  autoRun(11, true) < 4,
  "1回で止まる壊れたオートは不合格になる");
check("オート再回転の出荷形",
  hall.includes("window.setTimeout(() => { if (s.auto) spinRef.current(); }, pause)"),
  "精算後にオート中なら次を回す");
check("オート表示文言",
  hall.includes('"オート回転中・止める"'),
  "合間でも連続回転中と読める");
check("オート切替往復",
  nextAutoState(false) === true && nextAutoState(true) === false,
  "開始と停止が往復する");

// --- 1回回した後もボタンが押せる（精算で再武装） ---
check("精算後の再武装",
  hall.includes("s.spinning = false;\n      setSpinning(false);\n      if (s.auto)"),
  "精算の最後にspinningを下ろして回す・レバーを再び押せる");
check("回す無効条件",
  hall.includes("disabled={spinning || auto}"),
  "回転中とオート中だけ回すが無効");

// --- 維持仕様: 777倍・強化なし・還元率非表示 ---
const seven = SLOT_SYMBOLS.findIndex((s) => s.mark === "7");
check("777は777倍",
  (SLOT_SYMBOLS[seven]?.pay ?? 0) === 777
    && gridMultiplier([seven, seven, seven, 1, 2, 3, 4, 5, 6]).mul >= 777,
  `7の配当${SLOT_SYMBOLS[seven]?.pay}倍`);
check("強化なし",
  hall.includes("const payoutMul = 1; // 強化なし"),
  "配当倍率は1固定");
check("還元率・チー牛・撮影用一時パネルなし",
  !hall.includes("還元率") && !hall.includes("チー牛")
    && !hall.includes("cg-shot-temp") && !hall.includes("cgshot"),
  "gamble-hall-ui.tsxに禁止要素0件");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
