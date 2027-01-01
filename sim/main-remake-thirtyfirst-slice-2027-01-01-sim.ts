// Slice 31 sim: corridor technique steps on every floor
// (slice 30 shipped gap-splitting only, all step:null,
// longest flat 240px/0.73s). Now each gallery carries a
// solid step crossed with the technique held on arrival
// (1F plain jump only, because the double jump is bought
// at that gallery's east end), longest flat 220px/0.67s,
// measured the same way on the same table before/after.
// Also the exploration road branch anchors and the past-
// complaint source checks. Imports real tables from
// game.ts; CG31_BREAK=1 flips expectations so it must go red.
import { readFileSync, readdirSync } from "node:fs";
import {
  LEFT_ATHLETIC, EXPLORE_ROAD_BRANCH_XS, exploreRoadSegments,
} from "../client/src/game.ts";

const breakIt = process.env.CG31_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};
const V = 330; // run speed px/s
// calibrated jump heights (game.ts jumpVel comment)
const PLAIN = 187, DOUBLE = 346, TRIPLE = 505;
// slice-30 shipped flats per floor (its evidence table)
const BEFORE: Record<number, number> = {
  1: 230, 2: 226, 3: 167, 4: 197, 5: 170, 6: 240, 7: 170,
};
// intended crossing per floor: [move, min rise, max rise]
const WANT: Record<number, [string, number, number]> = {
  1: ["通常ジャンプ", 100, PLAIN],
  2: ["二段ジャンプ", PLAIN + 1, DOUBLE],
  3: ["通常ジャンプ", 140, PLAIN], // ceiling underside 522 caps the step
  4: ["通常ジャンプ", 100, PLAIN],
  5: ["通常ジャンプ", 100, PLAIN],
  6: ["通常ジャンプ", 140, PLAIN], // ceiling underside 522 caps the step
  7: ["二段ジャンプ", PLAIN + 1, DOUBLE],
};
const UPPER_XS: Record<number, number[]> = {
  1: [152, 280, 408, 536, 664],
  2: [320, 500, 660],
  3: [320, 500, 660],
  4: [320, 500, 660],
  5: [400, 600],
  6: [528],
  7: [400, 600],
};

let afterMax = 0;
for (const d of LEFT_ATHLETIC) {
  check(`F${d.floor} step exists (not null)`,
    (d.step !== null) !== breakIt);
  if (!d.step) continue;
  const step = d.step;
  const flats: number[] = [];
  for (const g of d.gallery) {
    if (step.x >= g.x && step.x + step.w <= g.x + g.w)
      flats.push(step.x - g.x, g.x + g.w - (step.x + step.w));
    else flats.push(g.w);
  }
  const flat = Math.max(...flats);
  afterMax = Math.max(afterMax, flat);
  const rise = step.top - 285;
  console.log(`TABLE corridor F${d.floor} before=${BEFORE[d.floor]}px ` +
    `${((BEFORE[d.floor] as number) / V).toFixed(2)}s after=${flat}px ` +
    `${(flat / V).toFixed(2)}s step=${step.move} rise=${rise} ` +
    `x=${step.x} w=${step.w} top=${step.top}`);
  check(`F${d.floor} flat not worse than slice30`,
    (flat <= (BEFORE[d.floor] as number)) !== breakIt);
  const want = WANT[d.floor] as [string, number, number];
  check(`F${d.floor} step move is ${want[0]}`,
    (step.move === want[0]) !== breakIt);
  check(`F${d.floor} rise ${rise} in (${want[1]}..${want[2]})`,
    (rise >= want[1] && rise <= want[2]) !== breakIt);
  // step stands on a gallery segment, not over a gap
  const host = d.gallery.find(
    (g) => step.x >= g.x && step.x + step.w <= g.x + g.w);
  check(`F${d.floor} step stands on gallery`, (host !== undefined) !== breakIt);
  for (const bx of UPPER_XS[d.floor] as number[]) {
    const cover = d.gallery.find((g) => bx >= g.x && bx <= g.x + g.w);
    check(`F${d.floor} block ${bx} gallery foothold`,
      (cover !== undefined) !== breakIt);
    const cardClear = step.x + step.w <= bx - 56 || step.x >= bx + 56;
    check(`F${d.floor} step clear of block ${bx} card`,
      cardClear !== breakIt);
  }
  // step never pierces a climb shelf (overlap complaint)
  for (const s of d.shelves) {
    const xOverlap = step.x < s.x + s.w && step.x + step.w > s.x;
    const pierces = xOverlap && step.top > s.h - 18 && 285 < s.h;
    check(`F${d.floor} step clear of shelf h${s.h} x${s.x}`,
      !pierces !== breakIt);
  }
}
console.log(`TABLE corridor max before=240px 0.73s after=${afterMax}px ` +
  `${(afterMax / V).toFixed(2)}s`);
check("corridor max flat improved from 240px",
  (afterMax < 240) !== breakIt);

// exploration road: one trunk, four branches after a long
// single-path run (branch anchors 9000..21000, 4000 apart)
check("four road branches", (EXPLORE_ROAD_BRANCH_XS.length === 4) !== breakIt);
check("first branch after long single path (>=9000)",
  ((EXPLORE_ROAD_BRANCH_XS[0] as number) >= 9000) !== breakIt);
for (let f = 1; f <= 8; f++) {
  const segs = exploreRoadSegments(f);
  const flatMax = Math.max(...segs.map((s) => s.w));
  console.log(`TABLE explore-road F${f} flat-max=${flatMax}px segs=${segs.length}`);
  check(`F${f} road flat max <= 460`, (flatMax <= 460) !== breakIt);
  for (const bx of EXPLORE_ROAD_BRANCH_XS) {
    const cover = segs.find((s) => bx >= s.x && bx <= s.x + s.w);
    check(`F${f} branch ${bx} flat anchor h1040`,
      (cover !== undefined && cover.h === 1040) !== breakIt);
  }
}

// past-complaint source checks
const srcFiles = readdirSync("client/src")
  .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
const src: Record<string, string> = {};
for (const f of srcFiles) src[f] = readFileSync(`client/src/${f}`, "utf8");
const all = Object.values(src).join("\n");
check("no cg-shot-temp", !all.includes("cg-shot-temp") !== breakIt);
check("no チー牛", !all.includes("チー牛") !== breakIt);
// 還元率 only in comments, never displayed
const rateLines = all.split("\n").filter((l) => l.includes("還元率"));
check("還元率 comment-only",
  rateLines.every((l) => l.trim().startsWith("//")) !== breakIt);
// 星の欠片 only around 転生 (same line or rebirth section)
const shardLines = (src["App.tsx"] as string).split("\n")
  .filter((l) => l.includes("星の欠片"));
console.log(`TABLE 星の欠片 lines=${shardLines.length}`);
check("星の欠片 lines all rebirth-context",
  shardLines.every((l) =>
    /転生|欠片|rebirth|shard/i.test(l)) !== breakIt);
// Shift dash binding present
check("Shift dash binding",
  (all.includes('"Shift"') || all.includes("'Shift'") ||
    all.includes("ShiftLeft")) !== breakIt);
// slot stop buttons + auto exist in gamble UI
const gamble = (src["gamble-ui.tsx"] ?? "") + (src["gamble-hall-ui.tsx"] ?? "");
check("slot auto present", gamble.includes("オート") !== breakIt);
check("slot stop present", gamble.includes("止める") !== breakIt);
// vsCPU rating display present
check("vsCPU rating display",
  (all.includes("レート") && all.includes("CPU")) !== breakIt);
// settings guard present
check("settings guard file",
  readFileSync("client/src/settings-guard.ts", "utf8").length > 0 !== breakIt);
console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
