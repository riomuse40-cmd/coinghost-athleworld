import { readFileSync } from "node:fs";
const race = readFileSync("client/src/race.ts", "utf8");
const race3d = readFileSync("client/src/race3d.ts", "utf8");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
// countdown steering is smoothed like racing (no raw +-1 snap)
check("カウントダウンの舵も平滑", !race.includes('p.steerVis = (input.right ? 1 : 0) - (input.left ? 1 : 0);'));
// no stall shake / offroad bounce judder
check("失速揺れなし", !race3d.includes("stallShake"));
check("路面バウンスなし", !race3d.includes("Math.abs(Math.sin(t * 22))"));
// roll is low-passed in the renderer (no back-and-forth)
check("ロール平滑化", race3d.includes("rollSmooth"));
// camera height smoothing is frame-rate independent
check("カメラ高さは指数平滑", race3d.includes("1 - Math.exp(-dt * 1.9)"));
// variable-dt stepping in the UI loop (no 2/3-step judder at low fps)
check("実dtステップ", raceUi.includes("stepRace(s, inputRef.current, sub)"));
// drift only on Shift input is in race-ui input mapping
check("ドリフトはShift", raceUi.includes("Shift"));
console.log(fails ? `${fails} FAIL` : "ALL PASS"); process.exit(fails ? 1 : 0);
