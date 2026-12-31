// Slice 28 sim: all-floor athletic monotony table + the
// exploration road remake. Imports the real tables from
// game.ts; CG28_BREAK=1 flips expectations so it must go red.
import { readFileSync } from "node:fs";
import {
  LEFT_ATHLETIC, CLIMB_ATHLETIC, EXPLORE_SECTIONS,
  EXPLORE_ROAD_BRANCH_XS, exploreRoadSegments, exploreRoadMoveOf,
} from "../client/src/game.ts";

const breakIt = process.env.CG28_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};
const V = 330; // run speed px/s used by earlier slices

// --- monotony table (printed for the evidence JSON) ---
for (const d of LEFT_ATHLETIC) {
  const flat = Math.max(...d.gallery.map((g) => g.w),
    ...d.shelves.map((s) => s.w));
  const wait = d.movers.length
    ? Math.max(...d.movers.map((m) => m.period / 2)) : 0;
  console.log(`TABLE climb F${d.floor} flat=${flat}px ` +
    `${(flat / V).toFixed(2)}s wait=${wait.toFixed(2)}s`);
}
for (const d of CLIMB_ATHLETIC) {
  let seg = 0;
  for (let i = 1; i < d.route.length; i++) {
    const a = d.route[i - 1] as [number, number];
    const b = d.route[i] as [number, number];
    seg = Math.max(seg, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  console.log(`TABLE climb-route F${d.floor} longest=${Math.round(seg)}px`);
}
for (let f = 1; f <= 8; f++) {
  const secs = EXPLORE_SECTIONS.filter((s) => s.floor === f);
  let flat = 0;
  for (const s of secs)
    for (const sh of [...s.branch, ...s.deadEnd, ...s.returnLane])
      flat = Math.max(flat, sh[2]);
  console.log(`TABLE explore-branch F${f} flat=${flat}px ` +
    `${(flat / V).toFixed(2)}s road-before=860px 2.61s`);
}

// --- road remake assertions ---
for (let f = 1; f <= 8; f++) {
  const segs = exploreRoadSegments(f);
  const flatMax = Math.max(...segs.map((s) => s.w));
  // longest flat run is now a branch-entry anchor (440px)
  check(`F${f} road flat max <= 460 (was 860)`,
    (flatMax <= 460) !== breakIt);
  check(`F${f} road flat seconds < 1.40 (was 2.61)`,
    (flatMax / V < 1.4) !== breakIt);
  // every branch entrance stands on a flat 1040 segment
  for (const bx of EXPLORE_ROAD_BRANCH_XS) {
    const cover = segs.find((s) => bx >= s.x && bx <= s.x + s.w);
    check(`F${f} branch ${bx} covered flat`,
      (cover !== undefined && cover.h === 1040) !== breakIt);
  }
  // technique rhythm exists: a big rise or a wide gap
  let maxRise = 0, maxGap = 0;
  for (let i = 1; i < segs.length; i++) {
    const a = segs[i - 1] as typeof segs[number];
    const b = segs[i] as typeof segs[number];
    maxRise = Math.max(maxRise, Math.abs(b.h - a.h));
    maxGap = Math.max(maxGap, b.x - (a.x + a.w));
  }
  check(`F${f} road technique step (rise ${maxRise} gap ${Math.round(maxGap)})`,
    (maxRise >= 140 || maxGap >= 290) !== breakIt);
  console.log(`TABLE road-after F${f} flat=${Math.round(flatMax)}px ` +
    `${(flatMax / V).toFixed(2)}s move=${exploreRoadMoveOf(f)}`);
}
const game = readFileSync("client/src/game.ts", "utf8");
check("no cg-shot-temp", !game.includes("cg-shot-temp"));
check("road built from segments",
  game.includes("exploreRoadSegments(id)") !== breakIt);

console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
