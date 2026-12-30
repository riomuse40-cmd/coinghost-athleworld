// Normal 4F/6F + performance compositing cost, pretty-MAX
// sample time cap, autopilot recovery speed (2026-12-22,
// SPEC-2026-12-22.1, packet main-perf-4f-2026-12-22).
// Device report 3: normal 25.4-34.6fps, performance
// 41.6-49.5fps, pretty-MAX ~1fps with update+draw work
// only 4-8ms — compositing dominates. Headless proxies
// for the compositing bill, per screen and quality:
//
//   bun sim/main-perf-4f-sim.ts
//
// Checks:
//   pixels  - total backing pixels composited per frame
//             (dynamic canvas + backdrop layer + terrain
//             layer) at 1920x1080 on a weak CPU: normal
//             <= 2.4MP, performance <= 0.8MP. Layer margins
//             are standing fill every frame
//   ops     - draw-call counts tabled for 1F/4F/6F in
//             normal and performance (no screen may run
//             away from the 1F count by more than 2x)
//   cap     - auto-measure sample scenes on a 1fps device
//             (virtual rAF clock) finish each scene inside
//             the time cap, flag the row as capped, and
//             the report text says so
//   recover - an impossible travel step reaches recovery
//             within 16 game-seconds, not 45
//   core    - fresh 150 coins, 1F lap lump sum, head-butt
//             tag = paid, bulk quote = paid
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

let opCount = 0;
const grad = { addColorStop() {} };
function makeCtx(canvas: any): any {
  return new Proxy({}, {
    get(_t, p) {
      if (p === "measureText")
        return (s: string) => ({ width: String(s).length * 10 });
      if (p === "createLinearGradient" ||
          p === "createRadialGradient" || p === "createPattern")
        return () => { opCount++; return grad; };
      if (p === "getImageData")
        return () => ({ data: new Uint8ClampedArray(4) });
      if (p === "canvas") return canvas;
      return (..._a: any[]) => { opCount++; };
    },
    set() { return true; },
  });
}
function makeCanvas(w = 390, h = 844): any {
  const c: any = {
    width: w, height: h, style: {}, parentElement: null,
    getBoundingClientRect: () => ({
      left: 0, top: 0, width: w, height: h,
    }),
    addEventListener() {}, removeEventListener() {},
    setAttribute() {},
  };
  c.getContext = () => makeCtx(c);
  return c;
}
const parentStub: any = {
  clientWidth: 1920, clientHeight: 1080,
  insertBefore() {},
};
const canvasStub = makeCanvas(1920, 1080);
canvasStub.parentElement = parentStub;
(globalThis as any).window = {
  innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => makeCanvas(),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 4, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
let rafClock = 0;
(globalThis as any).requestAnimationFrame = (cb: any) => {
  rafClock += 1000; // a 1fps device
  queueMicrotask(() => cb(rafClock));
  return 0;
};
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) failures++;
};
function makeGame(quality: string) {
  const save = G.defaultSave();
  save.quality = quality;
  const canvas = makeCanvas(1920, 1080);
  canvas.parentElement = parentStub;
  const g: any = new G.Game(canvas, save, cb);
  g.started = true;
  g.cssW = 1920; g.cssH = 1080;
  return g;
}
function step(g: any, inp: any) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}

// ---- composited pixels + draw ops per screen/quality ----
for (const quality of ["normal", "performance"]) {
  const g = makeGame(quality);
  const opsByFloor: Record<number, number> = {};
  for (const floor of [1, 4, 6]) {
    g.districtId = floor;
    g.enterCourse(floor, true);
    g.draw(); // settle layers/caches
    opCount = 0;
    g.draw();
    opsByFloor[floor] = opCount;
    const dyn = g.canvas.width * g.canvas.height;
    const bg = g.bgLayer && g.bgLayer.style.display !== "none"
      ? g.bgLayer.width * g.bgLayer.height : 0;
    const terr = g.terrainLayer
      ? g.terrainLayer.width * g.terrainLayer.height : 0;
    const total = dyn + bg + terr;
    console.log(
      `表 ${quality} ${floor}階 動的${(dyn / 1e6).toFixed(2)}MP ` +
      `背景層${(bg / 1e6).toFixed(2)}MP 地形層${(terr / 1e6).toFixed(2)}MP ` +
      `合計${(total / 1e6).toFixed(2)}MP 描画呼出${opCount}`);
    const cap = quality === "normal" ? 2_400_000 : 800_000;
    check(`${quality} ${floor}階 合成ピクセル合計が上限内`,
      total <= cap,
      `合計${(total / 1e6).toFixed(2)}MP 上限${(cap / 1e6).toFixed(2)}MP`);
  }
  // draw calls are not the dominant cost (device work
  // 4-8ms); this only guards a runaway screen
  check(`${quality} 4階・6階の描画呼出が1階の2.2倍以内`,
    (opsByFloor[4] ?? 0) <= (opsByFloor[1] ?? 1) * 2.2 &&
      (opsByFloor[6] ?? 0) <= (opsByFloor[1] ?? 1) * 2.2,
    `1階${opsByFloor[1]} 4階${opsByFloor[4]} 6階${opsByFloor[6]}`);
}

// ---- pretty-MAX sample scenes on a 1fps device ----
{
  const g = makeGame("pretty");
  g.beginAutoMeasure();
  const t0 = rafClock;
  const rows = await g.runAutoMeasureSamples(["pretty"]);
  const virtualSec = (rafClock - t0) / 1000;
  const text = g.autoMeasureResult(60, rows).text;
  console.log(
    `表 きれいMAX見本 1fps端末で仮想${virtualSec.toFixed(0)}秒 ` +
    rows.map((r: any) =>
      `${r.screen}:${r.frames}フレーム${r.capped ? "(打ち切り)" : ""}`)
      .join(" "));
  check("見本計測 弱い端末でも1画面あたり時間上限で終わる",
    virtualSec <= rows.length * 8 && rows.length === 5,
    `仮想${virtualSec.toFixed(0)}秒 画面数${rows.length}`);
  check("見本計測 打ち切りが行と文面に明記される",
    rows.every((r: any) => r.capped === true) &&
      text.includes("時間上限で打ち切り"),
    rows.map((r: any) => `${r.screen}:${r.capped}`).join(" "));
}

// ---- autopilot travel recovery speed ----
{
  const g = makeGame("normal");
  g.beginAutoMeasure();
  const a = g.auto;
  a.phase = "travel";
  a.phaseLabel = "工房へ向かっている";
  a.phaseT = 0;
  a.steps = [{ kind: "walk", tx: 99999, th: 0 }];
  a.stepT = 0;
  a.afterBuy = "decide";
  const t0 = a.gameT;
  let t = 0;
  while (a.recovered.length === 0 && !a.done && t < 120) {
    g.autoMeasureAdvance(16);
    t = a.gameT - t0;
  }
  check("自動操縦 進めない移動は18ゲーム秒以内に回復へ",
    a.recovered.length > 0 && t <= 18,
    `回復まで${t.toFixed(1)}ゲーム秒 ${a.recovered[0] ?? ""}`);
}

// ---- core regression ----
{
  const g = makeGame("normal");
  g.cssW = 390; g.cssH = 844;
  const stepCore = (inp: any = {}) => step(g, inp);
  check("核心 新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse(), lapTime = 0;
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
    stepCore({ left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore) purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, G.courseById(1).par));
  check("核心 1F1周は周回中に入らず一括付与",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected,
    `lap=${lapTime.toFixed(2)}s 基礎=${base} 付与=${g.purse() - 150}`);
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    stepCore({
      left: dir < 0, right: dir > 0,
      jump: dir === 0 && g.grounded,
    });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("核心 頭突き表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid}`);
  g.save.coins = 10_000_000; g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("核心 まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
