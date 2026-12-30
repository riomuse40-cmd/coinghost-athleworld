// 2026-12-30 user report: ギャンブルで1回回すと、一度
// 出ないと回せずボタンも押せない。Main-slot settle had
// an early return (pending record already settled) that
// never cleared spinning, leaving 回す/lever dead in the
// seat. This sim pins the re-arm paths and proves the
// old shape is caught (broken input).
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { pass++; console.log(`PASS ${name} ${extra}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
};
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");

// settle mismatch path re-arms spinning
const mismatch = hall.slice(hall.indexOf("loadPendingSlotSpin()?.id !== spinId"));
ok("精算の早期returnでspinningを戻す",
  /id !== spinId\) \{[^}]*s\.spinning = false;[^}]*setSpinning\(false\);[^}]*return;/.test(mismatch.slice(0, 600)));
// broken input: old shape (bare return) must be caught
const oldShape = "if (pendingSaved && loadPendingSlotSpin()?.id !== spinId) return;";
ok("壊した入力（旧形の素return）を検出できる",
  !/id !== spinId\) \{[^}]*s\.spinning = false;/.test(oldShape));
// watchdog forces settle/re-arm within 9s
ok("spinning詰まりの見張り（9秒で強制停止・再武装）",
  hall.includes("force the reels") && hall.includes("}, 9000);") &&
  hall.includes("stopReelRef.current(2);"));
// 回す button is not dead when bet exceeds purse
ok("回すボタンがベット超過で死なない（1%へ下げて案内）",
  hall.includes("ベットが所持を超えたので、所持の1%に下げた。もう一度回そう") &&
  hall.includes("disabled={spinning || auto}"));
// insert-coin button same
ok("コイン投入ボタンもベット超過で死なない",
  hall.includes("もう一度入れよう"));
// leaveSeat clears all-bet confirm for the next cabinet
const leave = hall.slice(hall.indexOf("const leaveSeat"), hall.indexOf("const leaveSeat") + 500);
ok("台を離れると全ベット確認を消す", leave.includes("setConfirmAll(false);"));
// normal settle still clears spinning and auto continues
ok("通常精算でspinning解除・オート継続",
  hall.includes("s.spinning = false;\n      setSpinning(false);\n      if (s.auto)"));
// side cabinets clear spinning in their timers
const ui = readFileSync("client/src/gamble-ui.tsx", "utf8");
ok("側台タイマーでspinning/racing解除",
  (ui.match(/s\.spinning = false;/g) ?? []).length >= 3 &&
  ui.includes("s.racing = false;"));
// economy invariants untouched
ok("777=777倍の表示が残る", hall.includes("777=777倍"));
ok("還元率表示なし", !hall.includes("還元率"));

console.log(fail === 0 ? "ALL PASS" : `${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
