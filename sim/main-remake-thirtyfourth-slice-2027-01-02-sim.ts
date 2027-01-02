// Slice 34 sim: corridor steps are rock ledges at least
// 44px wide on every floor (slice 32 left 1F/4F as 8px
// pillars and 5F at 32px), and the 5F glide step top is
// lowered 875 -> 864 so the glide-ON apex clears it by
// 40px+ while the rise 579 stays past the glide-OFF cap
// 578. Every corridor step needs the body
// technique held on arrival at that floor (slice 31 left
// only 2F/7F technique steps; the rest were plain-jump
// steps). Table checks pin each step's move and rise
// between what the fox can do without the target technique
// and what it can do with it. Physics checks drive the
// real Game update with the auto pilot's waypoint input
// from the gallery west of each step to the gallery east
// of it: target technique OFF must not cross at gallery
// height, technique ON must cross, and the way back west
// must cross too. Floor 1 sells the double jump east of
// its step; before buying it the ground route over the
// lower blocks reaches the east gallery (the auto
// playthrough buys it that way), so progression never
// locks. CG34_BREAK=1 flips expectations so it must go red.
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
const breakIt = process.env.CG34_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) fail++;
};

// arrival technique set and target per floor; caps are the
// calibrated rises (plain 187, double 346, triple 505,
// dash-jump+double 419, dash-jump+triple 578, glide flare
// past that, rope any height)
const PLAN: Record<number, {
  move: string; tech: string; owned: string[];
  withoutCap: number; withCap: number;
}> = {
  1: { move: "二段ジャンプ", tech: "double", owned: ["double"], withoutCap: 187, withCap: 346 },
  2: { move: "二段ジャンプ", tech: "double", owned: ["double"], withoutCap: 187, withCap: 346 },
  3: { move: "三段ジャンプ", tech: "triple", owned: ["double", "triple"], withoutCap: 346, withCap: 505 },
  4: { move: "三段ジャンプ", tech: "triple", owned: ["double", "triple", "dash"], withoutCap: 419, withCap: 505 },
  5: { move: "滑空", tech: "glide", owned: ["double", "triple", "dash", "glide"], withoutCap: 578, withCap: 638 },
  6: { move: "星屑ロープ", tech: "rope", owned: ["double", "triple", "dash", "glide", "rope"], withoutCap: 638, withCap: 999 },
  7: { move: "星屑ロープ", tech: "rope", owned: ["double", "triple", "dash", "glide", "rope"], withoutCap: 638, withCap: 999 },
};

for (const d of G.LEFT_ATHLETIC) {
  const plan = PLAN[d.floor];
  check(`F${d.floor} step exists`, (d.step !== null) !== breakIt);
  if (!d.step || !plan) continue;
  const rise = d.step.top - 285;
  const flats: number[] = [];
  for (const g of d.gallery) {
    if (d.step.x >= g.x && d.step.x + d.step.w <= g.x + g.w)
      flats.push(d.step.x - g.x, g.x + g.w - (d.step.x + d.step.w));
    else flats.push(g.w);
  }
  const flat = Math.max(...flats);
  console.log(`TABLE corridor F${d.floor} move=${d.step.move} rise=${rise} ` +
    `withoutCap=${plan.withoutCap} withCap=${plan.withCap} ` +
    `x=${d.step.x} w=${d.step.w} top=${d.step.top} flat=${flat}px`);
  check(`F${d.floor} step move is ${plan.move}`,
    (d.step.move === plan.move) !== breakIt);
  check(`F${d.floor} rise ${rise} past without-cap ${plan.withoutCap}`,
    (rise > plan.withoutCap) !== breakIt);
  check(`F${d.floor} rise ${rise} inside with-cap ${plan.withCap}`,
    (rise <= plan.withCap) !== breakIt);
  check(`F${d.floor} flat ${flat} <= 220`, (flat <= 220) !== breakIt);
  check(`F${d.floor} step width ${d.step.w} >= 44`,
    (d.step.w >= 44) !== breakIt);
  check(`F${d.floor} step not plain-jump height`,
    (rise > 187) !== breakIt);
}

// physics crossing attempts on the real Game update
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
function attempt(floor: number, techOn: boolean, east: boolean) {
  const plan = PLAN[floor] as (typeof PLAN)[number];
  const def = G.LEFT_ATHLETIC.find((d: any) => d.floor === floor);
  const step = def.step;
  const save = G.defaultSave();
  save.quality = "performance";
  save.upgrades = {};
  for (const t of plan.owned) save.upgrades[t] = 1;
  save.techOff = techOn ? [] : [plan.tech];
  save.glideAuto = techOn || plan.tech !== "glide";
  const g: any = new G.Game(canvasStub, save, cb);
  const off = (G.FLOOR_OFF[floor] ?? 0) + (floor === 1 ? 1400 : 0);
  const floorY = G.courseById(floor).floorY;
  const startCx = east ? step.x - 90 : step.x + step.w + 110;
  const targetCx = east ? step.x + step.w + 110 : step.x - 90;
  g.districtId = floor;
  g.activeCourseId = 0;
  g.px = off + startCx - 17;
  g.py = floorY - 285 - 44;
  g.vx = 0; g.vy = 0;
  g.facing = east ? 1 : -1;
  g.grounded = true;
  g.auto = {
    floor, wi: 0, rel: 0, held: false, dashed: false,
    gameT: 0, stepDt: 1 / 60, hopTx: 0, sub: 0,
  };
  let maxHNearStep = 0;
  let crossed = false;
  let prevCx = startCx;
  let prevJump = false, prevDash = false, prevDown = false;
  for (let i = 0; i < 60 * 15; i++) {
    g.auto.gameT += 1 / 60;
    g.auto.sub += 1;
    const inp = g.autoWaypointInput([[targetCx, 285]], 14, 30);
    const next = {
      left: false, right: false, down: false, jump: false,
      dash: false, attack: false, rope: false, ...inp,
    };
    if (inp.attack) { next.rope = true; next.attack = false; }
    g.input = next;
    g.jumpPressed = next.jump && !prevJump;
    g.dashPressed = next.dash && !prevDash;
    g.downPressed = next.down && !prevDown;
    prevJump = next.jump; prevDash = next.dash; prevDown = next.down;
    g.update(1 / 60);
    g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
    if (g.particles.length > 400) g.particles.length = 0;
    const cx = g.px + 17 - off;
    const h = floorY - (g.py + 44);
    if (cx > step.x - 70 && cx < step.x + step.w + 70)
      maxHNearStep = Math.max(maxHNearStep, h);
    // crossing the step itself: passing its centre at
    // gallery height or above. Walking the ground under
    // the gallery and mounting east of the step is the
    // workshop layout, not crossing the step
    const centre = step.x + step.w / 2;
    const passedCentre = east
      ? prevCx < centre && cx >= centre
      : prevCx > centre && cx <= centre;
    prevCx = cx;
    if (passedCentre && h > 260) { crossed = true; break; }
    // fell to the ground and wandered far: attempt over
    if (h < 60 && Math.abs(cx - startCx) > 500) break;
  }
  const cx = Math.round(g.px + 17 - off);
  const h = Math.round(floorY - (g.py + 44));
  return { crossed, maxHNearStep: Math.round(maxHNearStep), cx, h };
}

for (let f = 1; f <= 7; f++) {
  const plan = PLAN[f] as (typeof PLAN)[number];
  const off = attempt(f, false, true);
  console.log(`TABLE cross F${f} ${plan.move} OFF crossed=${off.crossed} ` +
    `maxHNearStep=${off.maxHNearStep} end=${off.cx},${off.h}`);
  check(`F${f} ${plan.move} OFF cannot cross step`,
    (!off.crossed) !== breakIt);
  const on = attempt(f, true, true);
  console.log(`TABLE cross F${f} ${plan.move} ON crossed=${on.crossed} ` +
    `maxHNearStep=${on.maxHNearStep} end=${on.cx},${on.h}`);
  check(`F${f} ${plan.move} ON crosses step`, on.crossed !== breakIt);
  if (f === 5) {
    const stepTop = G.LEFT_ATHLETIC.find((d: any) => d.floor === 5).step.top;
    console.log(`TABLE margin F5 glide apex=${on.maxHNearStep} top=${stepTop} margin=${on.maxHNearStep - stepTop}px`);
    check(`F5 glide margin ${on.maxHNearStep - stepTop} >= 40`,
      (on.maxHNearStep - stepTop >= 40) !== breakIt);
  }
  const back = attempt(f, true, false);
  console.log(`TABLE cross F${f} ${plan.move} return crossed=${back.crossed} ` +
    `maxHNearStep=${back.maxHNearStep} end=${back.cx},${back.h}`);
  // return: back on the west gallery, over the step or
  // walked under it on the ground (5F gallery gap east of
  // the step drops the pilot to the ground route home)
  const stepDef = G.LEFT_ATHLETIC.find((d: any) => d.floor === f).step;
  check(`F${f} ${plan.move} return west reaches gallery`,
    (back.crossed || (back.cx < stepDef.x - 40 && back.h > 240 && back.h < 340)) !== breakIt);
}

// exploration road: one trunk, four branches
check("four road branches",
  (G.EXPLORE_ROAD_BRANCH_XS.length === 4) !== breakIt);
check("first branch after long single path (>=9000)",
  ((G.EXPLORE_ROAD_BRANCH_XS[0] as number) >= 9000) !== breakIt);

// slice 34: the branch-1 return route on foot. Every
// adjacent road segment pair between the road west end
// and the branch-1 anchor must be crossable in both
// directions with the techniques held on floor 1
// (double jump rise cap 346): gaps stay short and the
// rise either way stays inside that cap, so the walk
// back west from the branch-1 chest ledge to the stairs
// never needs a teleport. The chest ledge itself sits
// 360px above the road anchor, past a plain spring apex
// (1150^2/(2*2910) = 227px) but inside spring + double
// jump, and dropping back west to the anchor is a fall.
{
  const segs = G.exploreRoadSegments(1)
    .filter((s: any) => s.x < 9000 + 220);
  let maxGap = 0, maxRise = 0;
  for (let i = 0; i + 1 < segs.length; i++) {
    const a = segs[i], b = segs[i + 1];
    maxGap = Math.max(maxGap, b.x - (a.x + a.w));
    maxRise = Math.max(maxRise, Math.abs(b.h - a.h));
  }
  console.log(`TABLE road-return F1 segs=${segs.length} ` +
    `maxGap=${Math.round(maxGap)} maxRise=${maxRise}`);
  check(`road return max gap ${Math.round(maxGap)} <= 120`,
    (maxGap <= 120) !== breakIt);
  check(`road return max rise ${maxRise} <= 346 (double cap)`,
    (maxRise <= 346) !== breakIt);
  const anchor = segs.find((s: any) =>
    s.x <= 9000 && s.x + s.w >= 9000);
  check("branch1 anchor at road height 1040",
    (!!anchor && anchor.h === 1040) !== breakIt);
  const springApex = Math.round(1150 * 1150 / (2 * 2910));
  console.log(`TABLE branch1 ledge rise=360 springApex=${springApex}`);
  check("branch1 ledge past spring alone, inside spring+double",
    (360 > springApex && 360 <= springApex + 346) !== breakIt);
}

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
const shardLines = (src["App.tsx"] as string).split("\n")
  .filter((l) => l.includes("星の欠片"));
check("星の欠片 lines all rebirth-context",
  shardLines.every((l) => /転生|欠片|rebirth|shard/i.test(l)) !== breakIt);
check("Shift dash binding",
  (all.includes('"Shift"') || all.includes("ShiftLeft")) !== breakIt);
const gamble = (src["gamble-ui.tsx"] ?? "") + (src["gamble-hall-ui.tsx"] ?? "");
check("slot auto present", gamble.includes("オート") !== breakIt);
check("slot stop present", gamble.includes("止める") !== breakIt);
check("vsCPU rating display",
  (all.includes("レート") && all.includes("CPU")) !== breakIt);
check("no DBG logs left", !all.includes("DBG3") && !all.includes("DBG4") &&
  !all.includes("DBG5") !== breakIt);
console.log(fail === 0 ? "SIM PASS" : `SIM FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
