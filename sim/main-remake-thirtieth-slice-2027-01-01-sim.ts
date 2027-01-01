// Slice 30 sim: corridor step remake (flat 426px/1.29s ->
// per-floor technique step, longest flat <=280px), mover
// wait re-measurement (phase is seconds in patrolPos, so
// the slice-29 0.5s stagger left a longer max gap than
// claimed, and a half-period stagger makes both clouds
// arrive at ends together; the stagger is now a quarter
// period in seconds and the max gap between
// end arrivals matches the claimed 0.75/0.70/0.65s), and
// the exploration road table. Imports real tables from
// game.ts; CG30_BREAK=1 flips expectations so it must go red.
import { readFileSync } from "node:fs";
import {
  LEFT_ATHLETIC, EXPLORE_ROAD_BRANCH_XS, exploreRoadSegments,
} from "../client/src/game.ts";

const breakIt = process.env.CG30_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};
const V = 330; // run speed px/s
const PLAIN_JUMP = 187;
const DOUBLE_JUMP = 346;

// upper-block centres per floor (upperXs by row length in
// buildWorld; row lengths 5/3/3/3/2/1/2)
const UPPER_XS: Record<number, number[]> = {
  1: [152, 280, 408, 536, 664],
  2: [320, 500, 660],
  3: [320, 500, 660],
  4: [320, 500, 660],
  5: [400, 600],
  6: [528],
  7: [400, 600],
};

let corridorMax = 0;
for (const d of LEFT_ATHLETIC) {
  // flat stretches of the gallery, split by the step
  const flats: number[] = [];
  for (const g of d.gallery) {
    if (d.step && d.step.x >= g.x && d.step.x + d.step.w <= g.x + g.w) {
      flats.push(d.step.x - g.x, g.x + g.w - (d.step.x + d.step.w));
    } else flats.push(g.w);
  }
  const flat = Math.max(...flats);
  corridorMax = Math.max(corridorMax, flat);
  console.log(`TABLE corridor F${d.floor} flat=${flat}px ` +
    `${(flat / V).toFixed(2)}s step=` +
    (d.step ? `${d.step.move} top=${d.step.top}` : "none (gap)"));
  check(`F${d.floor} corridor flat <= 280px`, (flat <= 280) !== breakIt);
  // every upper block keeps a gallery foothold at h285 and
  // the step never covers a block centre or its card
  for (const bx of UPPER_XS[d.floor] as number[]) {
    const cover = d.gallery.find((g) => bx >= g.x && bx <= g.x + g.w);
    check(`F${d.floor} block ${bx} gallery foothold`,
      (cover !== undefined) !== breakIt);
    if (d.step) {
      const cardClear = d.step.x + d.step.w <= bx - 56 ||
        d.step.x >= bx + 56;
      check(`F${d.floor} step clear of block ${bx} card`,
        cardClear !== breakIt);
    }
  }
  if (d.step) {
    const rise = d.step.top - 285;
    check(`F${d.floor} step rise ${rise} > plain jump`,
      (rise > PLAIN_JUMP) !== breakIt);
    if (d.floor === 2)
      check("F2 step rise needs double jump (<=346)",
        (rise <= DOUBLE_JUMP) !== breakIt);
    if (d.floor === 3)
      check("F3 step rise needs triple jump (>346)",
        (rise > DOUBLE_JUMP) !== breakIt);
  }
}
console.log(`TABLE corridor max flat=${corridorMax}px ` +
  `${(corridorMax / V).toFixed(2)}s (was 426px 1.29s)`);
check("corridor max flat improved from 426px",
  (corridorMax < 426) !== breakIt);

// Mover wait, re-measured from the real motion: patrolPos
// adds phase (seconds) to time; a cloud is at an end of its
// run when ((time+phase) mod period) is 0 or period/2.
// The wait a player faces is the longest gap between end
// arrivals of either cloud.
function maxEndGap(movers: { period: number; phase: number }[]): number {
  const period = (movers[0] as { period: number }).period;
  const arrivals: number[] = [];
  for (const m of movers) {
    for (const end of [0, period / 2]) {
      arrivals.push(((end - m.phase) % period + period) % period);
    }
  }
  arrivals.sort((a, b) => a - b);
  let gap = 0;
  for (let i = 0; i < arrivals.length; i++) {
    const next = i + 1 < arrivals.length
      ? (arrivals[i + 1] as number)
      : (arrivals[0] as number) + period;
    gap = Math.max(gap, next - (arrivals[i] as number));
  }
  return gap;
}
const CLAIM: Record<number, number> = { 2: 0.70, 4: 0.65, 7: 0.75 };
for (const d of LEFT_ATHLETIC) {
  if (!d.movers.length) continue;
  const gap = maxEndGap(d.movers);
  // what slice 29 actually shipped: 0.5s stagger
  const shipped29 = maxEndGap(d.movers.map((m, i) => ({
    period: m.period,
    phase: (d.movers[0] as { phase: number }).phase + i * 0.5,
  })));
  console.log(`TABLE mover F${d.floor} period=` +
    `${(d.movers[0] as { period: number }).period}s ` +
    `claim=${CLAIM[d.floor]}s shipped29max=${shipped29.toFixed(2)}s ` +
    `nowmax=${gap.toFixed(2)}s`);
  check(`F${d.floor} mover max wait matches claim ${CLAIM[d.floor]}s`,
    (Math.abs(gap - (CLAIM[d.floor] as number)) < 0.001) !== breakIt);
  check(`F${d.floor} two staggered clouds`,
    (d.movers.length === 2) !== breakIt);
  const [a, b] = d.movers as [typeof d.movers[0], typeof d.movers[0]];
  check(`F${d.floor} stagger is quarter period in seconds`,
    (Math.abs((b.phase - a.phase) - a.period / 4) < 0.001) !== breakIt);
  check(`F${d.floor} same path both ways (returnable)`,
    (a.x === b.x && a.h === b.h && a.dx === b.dx &&
      a.dy === b.dy && a.period === b.period) !== breakIt);
}

// exploration road: branch anchors flat, longest flat bounded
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
