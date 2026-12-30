// Explore return + athletic fun (2026-12-30): the cave
// ceiling slabs filled rock to h2400, past the 1950px
// floor height, so each floor's ceiling protruded 450px
// into the floor above and blocked its entrance tunnel
// and ground road (2F entrance walk FAIL, 4F/6F return
// stuck on ceiling rock in round 89). Slab tops now stop
// at h1610, the underside of the floor above's ground
// slab. The two waiting movers in the climbs are gone:
// 2F's ferry cloud led nowhere west of the climb line,
// 4F's vertical cloud made the player ride a 3s cycle —
// replaced by a static zigzag shelf. Branch lanes get a
// real rhythm per section instead of one monotonic rise
// repeated 24 times. Broken-input checks prove the
// predicates go red on mutated data.
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
const G: any = await import("../client/src/game.ts");
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => {
  c ? pass++ : fail++; if (!c) console.log("FAIL", n);
};
// no cave rock protrudes into the floor above (floor
// height 1950; chamber ceilings may sit inside the
// above floor's ground slab band 1610..1950 only where
// their underside is already in that band)
const protrudes = (cave: [number, number, number, number][]) =>
  cave.some(([, top]) => top > 1950);
for (let id = 1; id <= 8; id++) {
  const cave = G.exploreSectionsOf(id)
    .flatMap((s: any) => s.cave);
  ok(!protrudes(cave), `${id}F cave rock stays below floor above`);
  const slabs = cave.filter((c: any) =>
    c[3] >= 500 && c[2] >= 400 && c[2] < 1500 && c[0] >= 780);
  ok(slabs.every((c: any) => c[1] === 1610),
    `${id}F ceiling slab tops at h1610 (${slabs.length} slabs)`);
}
// broken input: the old h2400 slab must go red
ok(protrudes([[780, 2400, 481, 600]]),
  "broken h2400 slab detected");
// no waiting mover in any floor's climb (left athletic)
for (const d of G.LEFT_ATHLETIC)
  ok(d.movers.length === 0, `${d.floor}F climb has no waiting mover`);
// 4F static shelf stands at the old mover's top height
// between the 620 and 1080 shelves
const left4 = G.leftAthleticOf(4);
ok(left4.shelves.some((s: any) => s.h === 880),
  "4F static shelf at mover top");
// branch rhythm: section 3 (index2) dips/plateaus in the
// middle, section 4 (index3) rises big then flattens —
// not one monotonic staircase repeated
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  const hs = (i: number) => secs[i].branch.map((b: any) => b[1]);
  const h2 = hs(2), h3 = hs(3);
  ok(h2[3] - h2[2] <= 60,
    `${id}F sec3 middle plateau/dip ${h2[2]}->${h2[3]}`);
  ok(h2[4] - h2[3] >= 200,
    `${id}F sec3 big rise after plateau ${h2[3]}->${h2[4]}`);
  ok(h3[3] - h3[2] >= 200 && h3[4] - h3[3] <= 90,
    `${id}F sec4 big rise then flat ${h3[2]}->${h3[3]}->${h3[4]}`);
  // every rise stays inside that floor's technique reach
  const cap = id === 1 ? 330 : id === 5 || id === 6 || id === 8
    ? 460 : 380;
  for (const i of [1, 2, 3]) {
    const h = hs(i);
    for (let k = 1; k < h.length; k++)
      ok(h[k] - h[k - 1] <= cap,
        `${id}F sec${i + 1} rise ${h[k - 1]}->${h[k]} <= ${cap}`);
  }
}
// broken input: a monotonic lane must fail the rhythm check
{
  const mono = [85, 245, 480, 640, 800, 920];
  ok(!(mono[3] - mono[2] <= 60), "broken monotonic lane detected");
}
// entrance walk, real keys only: hold east, tap jump
// when grounded and blocked. Every floor's tunnel and
// fork must walk through to the gate band west side.
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
const FLOORS = [
  { id: 1, S: 3360, F: 700 }, { id: 2, S: 3060, F: -1250 },
  { id: 3, S: 3520, F: -3200 }, { id: 4, S: 3980, F: -5150 },
  { id: 5, S: 4440, F: -7100 }, { id: 6, S: 4900, F: -9050 },
  { id: 7, S: 5820, F: -12950 }, { id: 8, S: 5360, F: -11000 },
];
for (const f of FLOORS) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of ["double", "triple", "dash", "glide", "rope"])
    save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  g.px = f.S + 100 - 17; g.py = f.F - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.ropeAnchor = null;
  g.lastSafe = { x: g.px, y: g.py };
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  let lastCx = 0, jumpHold = 0, cd = 0, reached = -1;
  for (let i = 0; i < 60 * 40; i++) {
    const cx = g.px + 17;
    if (cx - f.S >= 2600 && g.grounded) { reached = i / 60; break; }
    let jump = false;
    if (cd > 0) cd--;
    if (g.grounded && Math.abs(cx - lastCx) < 0.2 && i > 30 && cd === 0) {
      jumpHold = 6; cd = 50;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    lastCx = cx;
    const prev = g.input;
    const next = { left: false, right: true, down: false,
      jump, dash: false, attack: false };
    g.input = next;
    if (next.jump && !prev.jump) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false; g.dashPressed = false;
    g.downPressed = false;
    if (g.particles.length > 400) g.particles = [];
  }
  ok(reached > 0, `${f.id}F entrance tunnel walks through (${reached.toFixed(1)}s)`);
}

// 7F/8F far-east return: ground road walked west from
// the far end to the entrance fork, real keys only
for (const f of FLOORS.filter((x) => x.id >= 7)) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of ["double", "triple", "dash", "glide", "rope"])
    save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  g.px = f.S + 22900 - 17; g.py = f.F - 44;
  g.vx = 0; g.vy = 0; g.facing = -1; g.grounded = true;
  g.ropeAnchor = null;
  g.lastSafe = { x: g.px, y: g.py };
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  let lastCx = 0, jumpHold = 0, cd = 0, reached = -1;
  for (let i = 0; i < 60 * 180; i++) {
    const cx = g.px + 17;
    if (cx - f.S <= 1200 && g.grounded) { reached = i / 60; break; }
    let jump = false;
    if (cd > 0) cd--;
    if (g.grounded && Math.abs(cx - lastCx) < 0.2 && i > 30 && cd === 0) {
      jumpHold = 6; cd = 50;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    lastCx = cx;
    const prev = g.input;
    const next = { left: true, right: false, down: false,
      jump, dash: false, attack: false };
    g.input = next;
    if (next.jump && !prev.jump) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false; g.dashPressed = false;
    g.downPressed = false;
    if (g.particles.length > 400) g.particles = [];
  }
  ok(reached > 0,
    `${f.id}F far-east ground return walks west (${reached.toFixed(1)}s)`);
}
console.log(`sim explore-return-fun ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
