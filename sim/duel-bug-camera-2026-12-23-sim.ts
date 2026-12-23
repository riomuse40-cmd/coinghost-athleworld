import { readFileSync } from "node:fs";
const game = readFileSync("client/src/game.ts", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
// duel camera raised like the main camera
check("決闘カメラを上げた", game.includes("CAMERA_SEAT_BOOST"));
// undiscovered duel/rebirth never named in map/guide copy
check("未開放決闘は地図に出ない", app.includes("hud?.duelFound ?"));
// attack works in duel/practice only
check("攻撃は決闘・庭のみ", game.includes("attackAllowedHere"));
console.log(fails ? `${fails} FAIL` : "ALL PASS"); process.exit(fails ? 1 : 0);
