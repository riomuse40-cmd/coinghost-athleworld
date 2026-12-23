import { readFileSync } from "node:fs";
import { crashPointFor } from "../client/src/play";
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const crashUi = readFileSync("client/src/new-games-ui.tsx", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
// distribution: never 1.00, RTP 92-97% at every cash-out
let minCrash = Infinity;
const N = 200000;
const pts: number[] = [];
for (let i = 0; i < N; i++) {
  const c = crashPointFor((i + 0.5) / N, 0);
  pts.push(c); if (c < minCrash) minCrash = c;
}
check("1.00倍即撃墜なし", minCrash > 1.0, `min=${minCrash.toFixed(3)}`);
for (const m of [1.02, 1.1, 1.5, 2, 3, 5, 10, 30, 50]) {
  const p = pts.filter((c) => c > m).length / N;
  const rtp = p * m;
  check(`降り${m}倍の還元率帯`, rtp >= 0.92 && rtp <= 0.97, `rtp=${rtp.toFixed(3)}`);
}
// no return-rate text on screen, no demonstratives in crash screen copy
check("還元率表示なし", !crashUi.includes("還元率 約") && !hall.includes("還元率約95%"));
// slot: stop buttons below reels, one by one, continuous spins
check("停止ボタン", hall.includes("リールを止める") && hall.includes("リール停止ボタン"));
check("止めたら精算", hall.includes("stopReel"));
console.log(fails ? `${fails} FAIL` : "ALL PASS"); process.exit(fails ? 1 : 0);
