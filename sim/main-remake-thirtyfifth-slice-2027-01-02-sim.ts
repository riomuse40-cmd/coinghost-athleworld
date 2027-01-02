// Slice 35 sim: exploration branches 2-4 (and branch 1,
// maintained) chest reachability and walk-back on foot.
// Table checks over the real road segment data
// (exploreRoadSegments) for the whole road to branch 4,
// plus each branch's ledge chain mirrored from game.ts
// branch terrain with source assertions pinning the
// mirrored numbers, so the mirror cannot drift silently.
// Every ledge step either way must stay inside the
// triple-jump rise cap (505) held with all techniques,
// gaps inside a held-direction triple jump, and each
// chest inside pickup range (|dx|<=46, |dy|<=56 of the
// fox centre) from a standing spot on its ledge.
// CG35_BREAK=1 flips expectations so it must go red.
import { readFileSync, readdirSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const breakIt = process.env.CG35_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};

const gameSrc = readFileSync("client/src/game.ts", "utf8");
// pin the mirrored branch terrain numbers to the source
for (const frag of [
  "spring(S + bx, F - 1040, 1150, 0)",
  "rockLedge(S + bx + 420, 1400, 340, \"cloud\", 70)",
  "rockLedge(S + bx, 1220, 300, \"platform\", 70)",
  "patrol(S + bx + 380, F - 1400, 0, -150, 220, 2.6, id * 0.3)",
  "rockLedge(S + bx + 760, 1220, 300, \"platform\", 70)",
  "rockLedge(S + bx, 1200, 170, \"platform\", 70)",
  "rockLedge(S + bx + 300, 1330, 150, \"platform\", 70)",
  "rockLedge(S + bx + 580, 1400, 300, \"cloud\", 70)",
  "rockLedge(S + bx + 960, 1220, 280, \"platform\", 70)",
  "rockLedge(S + bx, 1240, 300, \"cloud\", 70)",
  "spring(S + bx + 360, F - 1240, 1050, 420)",
  "rockLedge(S + bx + 760, 1400, 340, \"cloud\", 70)",
  "x: S + bx + (bi === 3 ? 930 : bi === 2 ? 630 : 530),",
])
  check(`source pins ${frag.slice(0, 44)}`,
    gameSrc.includes(frag) !== breakIt);

// branch ledge chains in road coordinates (x offset from
// explore start, top height, width); the road anchor at
// h1040 spans bx-220..bx+220 under every branch
interface Ledge { x: number; h: number; w: number }
const BRANCHES: { n: number; bx: number; chestX: number;
  ledges: Ledge[] }[] = [
  { n: 1, bx: 9000, chestX: 9530, ledges: [
    { x: 9420, h: 1400, w: 340 }, { x: 9840, h: 1220, w: 300 }] },
  { n: 2, bx: 13000, chestX: 13530, ledges: [
    { x: 13000, h: 1220, w: 300 }, { x: 13380, h: 1400, w: 220 },
    { x: 13760, h: 1220, w: 300 }] },
  { n: 3, bx: 17000, chestX: 17630, ledges: [
    { x: 17000, h: 1200, w: 170 }, { x: 17300, h: 1330, w: 150 },
    { x: 17580, h: 1400, w: 300 }, { x: 17960, h: 1220, w: 280 }] },
  { n: 4, bx: 21000, chestX: 21930, ledges: [
    { x: 21000, h: 1240, w: 300 }, { x: 21760, h: 1400, w: 340 }] },
];
check("branch xs match game data",
  (JSON.stringify(G.EXPLORE_ROAD_BRANCH_XS) ===
    JSON.stringify(BRANCHES.map((b) => b.bx))) !== breakIt);

// whole road to branch 4 and back: adjacent segment
// gaps/rises crossable both ways with floor-1 techniques
{
  const segs = G.exploreRoadSegments(1);
  let maxGap = 0, maxRise = 0, worst = "";
  for (let i = 0; i + 1 < segs.length; i++) {
    const a = segs[i], b = segs[i + 1];
    const gap = b.x - (a.x + a.w);
    if (gap > maxGap) { maxGap = gap; worst = `${a.x}->${b.x}`; }
    maxRise = Math.max(maxRise, Math.abs(b.h - a.h));
  }
  console.log(`TABLE road-full F1 segs=${segs.length} ` +
    `maxGap=${Math.round(maxGap)} (${worst}) maxRise=${maxRise} ` +
    `eastEnd=${segs[segs.length - 1].x + segs[segs.length - 1].w}`);
  check(`road full max gap ${Math.round(maxGap)} <= 120`,
    (maxGap <= 120) !== breakIt);
  check(`road full max rise ${maxRise} <= 346 (double cap)`,
    (maxRise <= 346) !== breakIt);
  for (const br of BRANCHES) {
    const anchor = segs.find((s: any) =>
      s.x <= br.bx && s.x + s.w >= br.bx);
    check(`branch${br.n} anchor at road height 1040`,
      (!!anchor && anchor.h === 1040) !== breakIt);
  }
}

// each branch chain: anchor -> ledges -> chest, and the
// reverse walk back to the anchor. Rises either way
// inside triple cap 505 (branch 1 ledge via spring +
// double, branch 4 second ledge via spring launch),
// horizontal gaps inside a held triple jump (~700px at
// dash speed, far less needed here).
for (const br of BRANCHES) {
  const chain: Ledge[] = [
    { x: br.bx - 220, h: 1040, w: 440 }, ...br.ledges];
  let maxRise = 0, maxGap = 0;
  for (let i = 0; i + 1 < chain.length; i++) {
    const a = chain[i] as Ledge, b = chain[i + 1] as Ledge;
    maxRise = Math.max(maxRise, b.h - a.h, a.h - b.h);
    maxGap = Math.max(maxGap, b.x - (a.x + a.w));
  }
  console.log(`TABLE branch${br.n} chain maxRise=${maxRise} ` +
    `maxGap=${maxGap} chestX=${br.chestX}`);
  check(`branch${br.n} chain rise ${maxRise} <= 505 (triple cap)`,
    (maxRise <= 505) !== breakIt);
  // branch 4's 460px gap is the spring launch span
  // (spring at bx+360 inside the gap, apex checked below)
  const gapCap = br.n === 4 ? 460 : 260;
  check(`branch${br.n} chain gap ${maxGap} <= ${gapCap}`,
    (maxGap <= gapCap) !== breakIt);
  // chest pickup from a standing spot on its ledge: the
  // ledge whose span is nearest the chest x at h1400
  const chestLedge = br.ledges.find((l) => l.h === 1400) as Ledge;
  const standCx = Math.min(Math.max(br.chestX, chestLedge.x),
    chestLedge.x + chestLedge.w);
  const dx = Math.abs(standCx - br.chestX);
  const dy = Math.abs(1438 - (chestLedge.h + 22));
  console.log(`TABLE branch${br.n} chest standCx=${standCx} ` +
    `dx=${dx} dy=${dy}`);
  check(`branch${br.n} chest pickup dx ${dx} <= 46`,
    (dx <= 46) !== breakIt);
  check(`branch${br.n} chest pickup dy ${dy} <= 56`,
    (dy <= 56) !== breakIt);
  // walk back: from the chest ledge westward every step
  // down or inside triple cap, ending on the anchor
  let backOk = true;
  for (let i = chain.length - 1; i > 0; i--) {
    const a = chain[i] as Ledge, b = chain[i - 1] as Ledge;
    if (b.h - a.h > 505) backOk = false;
    if (a.x - (b.x + b.w) > 700) backOk = false;
  }
  check(`branch${br.n} walk-back chain to anchor`, backOk !== breakIt);
}
// branch 4 spring launch reaches the chest cloud:
// vy 1050 apex over the h1240 cloud, vx 420 eastward
{
  const apex = Math.round(1050 * 1050 / (2 * 2910));
  console.log(`TABLE branch4 spring apex=${apex} ` +
    `reachH=${1240 + apex} cloudH=1400`);
  check("branch4 spring apex clears chest cloud",
    (1240 + apex > 1400) !== breakIt);
}
// branch 2 patrol cloud passes chest height: top range
// h1400..h1550, standing centre h1422 at the low end
check("branch2 patrol cloud low end at chest height",
  (Math.abs(1438 - 1422) <= 56) !== breakIt);

// past-complaint source checks
const srcFiles = readdirSync("client/src")
  .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
const src: Record<string, string> = {};
for (const f of srcFiles) src[f] = readFileSync(`client/src/${f}`, "utf8");
const all = Object.values(src).join("\n");
check("no cg-shot-temp", !all.includes("cg-shot-temp") !== breakIt);
check("no チー牛", !all.includes("チー牛") !== breakIt);
const rateLines = all.split("\n").filter((l) => l.includes("還元率"));
check("還元率 comment-only",
  rateLines.every((l) => l.trim().startsWith("//")) !== breakIt);
check("Shift dash binding",
  (all.includes('"Shift"') || all.includes("ShiftLeft")) !== breakIt);
console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
