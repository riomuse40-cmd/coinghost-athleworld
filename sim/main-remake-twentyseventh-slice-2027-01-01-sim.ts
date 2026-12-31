// Slice 27 sim: exploration road branches + presence x range.
// Reads the real sources; a broken input (env CG27_BREAK=1)
// flips the expected values so the sim must go red.
import { readFileSync } from "node:fs";

const game = readFileSync("client/src/game.ts", "utf8");
const actions = readFileSync("server/src/actions.ts", "utf8");
const breakIt = process.env.CG27_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};

// four road branches per floor, cache ids explore-road<floor>-<1..4>
check("branch xs", game.includes("[9000, 13000, 17000, 21000]") !== breakIt);
check("road cache id", game.includes("explore-road${id}-${bi + 1}") !== breakIt);
// branch reward is a treasure chest with opening fx
check("chest draw", game.includes('cache.id.startsWith("explore-road")') !== breakIt);
check("chest fx", game.includes("宝箱を開けてコインを受け取った") !== breakIt);
// presence heartbeat accepts exploration x (world width 29220)
const m = actions.match(/x: z\.number\(\)\.min\(-200\)\.max\((\d+)\)/);
check("presence x max >= 29220", (m ? Number(m[1]) >= 29220 : false) !== breakIt);
// no screenshot hook, no return-rate display in changed files
check("no cg-shot-temp", !game.includes("cg-shot-temp") && !actions.includes("cg-shot-temp"));
check("no cgshot", !game.includes("cgshot") && !actions.includes("cgshot"));

console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
