// Shared headless harness for the 2026-12-22 main slices
// (guide/minimap/digits, exploration complex, glide-dash):
// stub canvas/DOM (the techgate-sim pattern), a condition
// checker, and the core regression every slice must keep —
// fresh 150 coins, 1F lap base 27 paid as one lump sum,
// head-butt tag price = paid, bulk quote = paid.
// Not imported by the client; never ships in the bundle.
const grad = { addColorStop() {} };
export const ctxStub: any = new Proxy({}, {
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
export const canvasStub: any = {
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

export const G: any = await import("../client/src/game.ts");
export const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
export let failures = 0;
export function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
}
export function finish() {
  console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
}
export const ALL_TECHS = ["double", "triple", "dash", "glide", "rope"];
export function makeGame(techs: string[] = [], techOff: string[] = []) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of techs) save.upgrades[t] = 1;
  save.techOff = techOff.filter((t) => t !== "glide");
  if (techOff.includes("glide")) save.glideAuto = false;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
export function step(g: any, inp: any = {}) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, rope: false, ...inp,
  };
  // 旧simの attack は塔ではロープ押下の意味だった
  // (2026-12-30 F/E分離): 庭・決闘では武器のまま、
  // 塔ではロープへ読み替える。明示の rope が優先
  if (inp.rope === undefined && inp.attack &&
      !g.inPractice && !g.inArena) next.rope = true;
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
export function place(g: any, cx: number, floorY: number, alt = 0) {
  g.px = cx - 17; g.py = floorY - alt - 44;
  g.vx = 0; g.vy = 0; g.facing = 1;
  g.grounded = alt === 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
}

// ---- core regression: fresh lap, head-butt, bulk ----
export function coreRegression() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  check("核心: 新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse();
  let lapTime = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const clearsBefore = g.save.stats.clears;
    step(g, { left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore)
      purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const par = G.courseById(1).par;
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, par));
  check("核心: 1F周回基礎27枚・一括付与（表示=付与）",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected && base === 27,
    `lap=${lapTime.toFixed(2)}s base=${base} delta=${g.purse() - 150} expected=${expected}`);
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    step(g, { left: dir < 0, right: dir > 0, jump: dir === 0 && g.grounded });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("核心: 表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid} purse=${g.purse()}`);
  g.save.coins = 10_000_000;
  g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("核心: まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}
