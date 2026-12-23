// JA restore (2026-12-23): the trick press must exist
// apart from the drift key, so a player holding drift
// into a ramp can still fire JA with a fresh press.
// No in-game text names or hints at JA / SJ.
import { readFileSync } from "node:fs";
const ui = readFileSync("client/src/race-ui.tsx", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};
check("跳ぶキーがドリフトと別に技入力になる",
  /arrowup[\s\S]{0,120}input\.trick = down/.test(ui));
check("JA・SJのヒント表示なし",
  !/JA|SJ|ジャンプアクション|スライドジャンプ/.test(
    ui.replace(/\/\/[^\n]*/g, "")));
console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
