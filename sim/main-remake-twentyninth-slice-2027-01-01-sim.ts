// Slice 29 sim: mover-wait remake (staggered pair clouds)
// + exploration road table. Imports real tables from
// game.ts; CG29_BREAK=1 flips expectations so it must go red.
import { readFileSync } from "node:fs";
import {
  LEFT_ATHLETIC, EXPLORE_ROAD_BRANCH_XS, exploreRoadSegments,
} from "../client/src/game.ts";

const breakIt = process.env.CG29_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};
const V = 330;

for (const d of LEFT_ATHLETIC) {
  const flat = Math.max(...d.gallery.map((g) => g.w),
    ...d.shelves.map((s) => s.w));
  // staggered pair: a cloud arrives every period/2, so the
  // longest no-input wait is period/4 (was period/2 alone)
  const wait = d.movers.length
    ? Math.max(...d.movers.map((m) => m.period / 2)) /
      d.movers.length : 0;
  console.log(`TABLE climb F${d.floor} flat=${flat}px ` +
    `${(flat / V).toFixed(2)}s movers=${d.movers.length} ` +
    `wait=${wait.toFixed(2)}s`);
  check(`F${d.floor} mover wait <= 0.75s`, (wait <= 0.75) !== breakIt);
  if (d.movers.length) {
    check(`F${d.floor} two staggered clouds`,
      (d.movers.length === 2) !== breakIt);
    const [a, b] = d.movers as [typeof d.movers[0], typeof d.movers[0]];
    const dphase = Math.abs(((b.phase - a.phase) % 1 + 1) % 1 - 0.5);
    check(`F${d.floor} phase offset half period`,
      (dphase < 0.001) !== breakIt);
    check(`F${d.floor} same path both ways (returnable)`,
      (a.x === b.x && a.h === b.h && a.dx === b.dx &&
        a.dy === b.dy && a.period === b.period) !== breakIt);
  }
}
for (let f = 1; f <= 8; f++) {
  const segs = exploreRoadSegments(f);
  const flatMax = Math.max(...segs.map((s) => s.w));
  console.log(`TABLE explore-road F${f} flat-max=${flatMax}px ` +
    `${(flatMax / V).toFixed(2)}s segs=${segs.length}`);
  check(`F${f} road flat max <= 460`, (flatMax <= 460) !== breakIt);
  for (const bx of EXPLORE_ROAD_BRANCH_XS) {
    const cover = segs.find((s) => bx >= s.x && bx <= s.x + s.w);
    check(`F${f} branch ${bx} flat anchor`,
      (cover !== undefined && cover.h === 1040) !== breakIt);
  }
}
const game = readFileSync("client/src/game.ts", "utf8");
check("no cg-shot-temp", !game.includes("cg-shot-temp"));
console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
