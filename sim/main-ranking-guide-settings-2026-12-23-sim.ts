// Ranking finished display / guide sign arrows inside
// the board / settings close reachable (2026-12-23).
import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const actions = readFileSync("server/src/actions.ts", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};
// ranking: economic power is rebuilt from ecoLog as a
// complete short notation, never the stored label that
// was cut mid-string ("33.3恒河沙無量…")
check("ランキング経済力はecoLogから完成表示",
  app.includes("EcoCoins log={e.ecoLog}") && app.includes("EcoCoins log={r.ecoLog}") && app.includes("fmtLog10(log)"));
check("ランキングに生ecoLabel表示なし",
  !app.includes("${r.ecoLabel}") && !app.includes("${e.ecoLabel}"));
check("決闘ランキング応答にecoLog",
  /pvp: fighters\.slice[\s\S]*?ecoLog:/.test(actions));
// guide board: pennant tips stay inside the board frame
const flag = game.match(/const fx = d\.x - (\d+) \+ i \* (\d+);[\s\S]*?ctx\.lineTo\(fx \+ (\d+), d\.y - 110\);/);
const board = game.match(/roundRect\(ctx, d\.x - (\d+), d\.y - 132, (\d+), 62, 8\);/);
let tipOk = false, tipDetail = "not found";
if (flag && board) {
  const start = -Number(flag[1]), step = Number(flag[2]), tip = Number(flag[3]);
  const half = Number(board[1]);
  const maxTip = start + 3 * step + tip;
  tipOk = maxTip <= half && start >= -half;
  tipDetail = `tip=${maxTip} boardHalf=${half}`;
}
check("案内看板の矢印が枠内", tipOk, tipDetail);
// settings: a sticky header carries the close button so
// it is reachable without scrolling the whole sheet
check("設定に常時見える閉じる",
  app.includes("cg-settings-head") && app.includes("sticky top-0"));
console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
