// Performance patrol (2026-12-22): drives the shipped
// Game / race renderer headlessly with a counting
// 2D-context stub and measures, for every canvas screen
// at 普通 / 軽量 / パフォーマンス, the update+draw work
// distribution (p50/p95/p99), its ratio to the frame
// budget (普通33.3ms, 軽量・パフォーマンス16.7ms), an
// input-delay estimate (uniform frame wait + work), and
// the canvas command load.
//
//   bun sim/perf-patrol-sim.ts
//
// Screens: gathering hall, floors 1-6 courses and east
// fields, hidden corridor, summit, practice garden,
// duel arena (fighting), kart race + HUD. The gamble
// hall is DOM, not canvas: its load is checked as
// cabinet count plus the perf-light CSS that kills
// animation and shadow there. The stub does not
// rasterise, so work times exclude GPU/compositor cost
// and are NOT a frame-rate proof on any real device
// (the 15fps report came from real hardware). Real
// numbers come from the settings measurement report.
//
// Checks:
//   budget  - p95/p99 work and p95 input estimate stay
//             inside the per-quality frame budget
//   perf    - no gradient creation, no shadowBlur,
//             particles stay at the perf cap, and no
//             screen exceeds the command budget
//   measure - the opt-in 60-second report groups by
//             screen/quality, drops old samples, and
//             never writes the save
//   spec    - perf keeps the white background and big
//             text paths; normal/pretty spike drawing
//             is untouched by the perf tooth widening
//
// Exit code is non-zero if any check fails. Not
// imported by the client; never ships in the bundle.
import { readFileSync } from "node:fs";

const counts: Record<string, number> = {};
let shadowSets = 0;
const grad = {
  addColorStop() {
    counts.addColorStop = (counts.addColorStop || 0) + 1;
  },
};
const ctxFnCache = new Map<string, (..._a: any[]) => any>();
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (typeof p !== "string") return undefined;
    let fn = ctxFnCache.get(p);
    if (!fn) {
      // Cache one closure per canvas method: creating a
      // fresh closure for every command made the stub's
      // own garbage collection dominate p99, especially
      // on the command-heavy kart screen.
      if (p === "measureText")
        fn = (s: string) => ({ width: String(s).length * 10 });
      else if (p === "createLinearGradient" ||
          p === "createRadialGradient" || p === "createPattern")
        fn = () => {
          counts[p] = (counts[p] || 0) + 1;
          return grad;
        };
      else if (p === "getImageData")
        fn = () => ({ data: new Uint8ClampedArray(4) });
      else if (p === "canvas")
        fn = (() => canvasStub) as any;
      else
        fn = (..._a: any[]) => {
          counts[p] = (counts[p] || 0) + 1;
        };
      ctxFnCache.set(p, fn);
    }
    return p === "canvas" ? canvasStub : fn;
  },
  set(_t, p, v) {
    if (p === "shadowBlur" && v) shadowSets++;
    if (typeof p === "string")
      counts["set:" + p] = (counts["set:" + p] || 0) + 1;
    return true;
  },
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
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 4, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

interface Row {
  quality: string; screen: string; cmds: number; sets: number;
  grads: number; shadows: number; particles: number;
  p50: number; p95: number; p99: number; budget: number;
  inputP50: number; inputP95: number; inputP99: number;
}
const BUDGETS: Record<string, number> = {
  normal: 33.3, light: 16.7, performance: 16.7,
};
const QUALITY_NAMES: Record<string, string> = {
  normal: "普通", light: "軽量", performance: "パフォーマンス",
};
function percentile(samples: number[], q: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.min(sorted.length - 1, lo + 1);
  return (sorted[lo] as number) * (1 - (pos - lo)) +
    (sorted[hi] as number) * (pos - lo);
}
function measure(
  quality: string, label: string, frame: () => void,
): Row {
  for (let i = 0; i < 30; i++) frame(); // warm sprite caches / JIT
  for (const k of Object.keys(counts)) delete counts[k];
  shadowSets = 0;
  // Five batches, median batch quantile: the shared host
  // occasionally steals a whole slice mid-frame, and one
  // stolen slice must not read as the game's p99. A real
  // regression slows every batch and still fails.
  const BATCHES = 5;
  const PER_BATCH = 120;
  const F = BATCHES * PER_BATCH;
  const batchWork: number[][] = [];
  for (let b = 0; b < BATCHES; b++) {
    const work: number[] = [];
    for (let i = 0; i < PER_BATCH; i++) {
      // CPU time, not wall time: the shared host preempts
      // this process for tens of ms at random, and wall
      // p99 then measures the host, not the game. CPU
      // time still counts garbage collection the frame
      // itself provokes.
      const c0 = process.cpuUsage();
      frame();
      const d = process.cpuUsage(c0);
      work.push((d.user + d.system) / 1000);
    }
    batchWork.push(work);
  }
  const sum = (pred: (k: string) => boolean) =>
    Object.entries(counts)
      .filter(([k]) => pred(k))
      .reduce((a, [, v]) => a + v, 0) / F;
  const budget = BUDGETS[quality] as number;
  const p50 = percentile(batchWork.map((w) => percentile(w, 0.5)), 0.5);
  const p95 = percentile(batchWork.map((w) => percentile(w, 0.95)), 0.5);
  const p99 = percentile(batchWork.map((w) => percentile(w, 0.99)), 0.5);
  // Input estimate: a press lands uniformly inside one
  // budget frame, then waits for update+draw work. Summing
  // matching quantiles is deliberately conservative.
  const row: Row = {
    quality,
    screen: label,
    cmds: sum((k) => !k.startsWith("set:")),
    sets: sum((k) => k.startsWith("set:")),
    grads: ((counts.createLinearGradient || 0) +
      (counts.createRadialGradient || 0)) / F,
    shadows: shadowSets / F,
    particles: 0,
    p50, p95, p99, budget,
    inputP50: budget * 0.5 + p50,
    inputP95: budget * 0.95 + p95,
    inputP99: budget * 0.99 + p99,
  };
  console.log(
    `${(QUALITY_NAMES[quality] as string).padEnd(8)} ${label.padEnd(14)} ` +
    `work p50=${p50.toFixed(2)} p95=${p95.toFixed(2)} ` +
    `p99=${p99.toFixed(2)}ms budget=${budget}ms ` +
    `p95比=${(p95 / budget).toFixed(2)} p99比=${(p99 / budget).toFixed(2)} ` +
    `input p50=${row.inputP50.toFixed(1)} p95=${row.inputP95.toFixed(1)} ` +
    `p99=${row.inputP99.toFixed(1)}ms cmds=${row.cmds.toFixed(0)} ` +
    `sets=${row.sets.toFixed(0)} grad=${row.grads.toFixed(1)} ` +
    `shadow=${row.shadows.toFixed(1)}`);
  return row;
}

function makeGame(quality: string) {
  const save = G.defaultSave();
  save.quality = quality;
  save.cleared = [1, 2, 3, 4, 5, 6];
  save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

const rows: Record<string, Row[]> = {};
for (const quality of ["normal", "light", "performance"]) {
  console.log(`== ${QUALITY_NAMES[quality]} (390x844) ==`);
  const list: Row[] = [];
  const g = makeGame(quality);
  const frame = () => { g.update(1 / 60); g.draw(); };
  const stage = (district: number, x: number, floorY: number) => {
    g.districtId = district;
    g.px = x; g.py = floorY - 44; g.vx = 0; g.vy = 0;
    g.camX = g.px - 400; g.camY = g.py - 500;
  };
  stage(1, 360, 700);
  list.push(measure(quality, "集いの広間", frame));
  for (let f = 1; f <= 6; f++) {
    const off = G.FLOOR_OFF[f] ?? 0;
    const y = 700 - (f - 1) * 1950;
    stage(f, off + (f === 1 ? 1400 : 0) + 600, y);
    list.push(measure(quality, `${f}階アスレ`, frame));
  }
  for (let f = 1; f <= 6; f++) {
    const off = G.FLOOR_OFF[f] ?? 0;
    const y = 700 - (f - 1) * 1950;
    stage(f, off + (f === 1 ? 3360 : 2600) + 700, y);
    list.push(measure(quality, `${f}階東の野`, frame));
  }
  stage(7, (G.FLOOR_OFF[7] ?? 0) + 700, 700 - 7 * 1950);
  list.push(measure(quality, "星屑の秘回廊", frame));
  stage(8, (G.FLOOR_OFF[8] ?? 0) + 700, 700 - 6 * 1950);
  list.push(measure(quality, "頂上", frame));
  g.save.crown = true; g.enterPractice();
  list.push(measure(quality, "試し跳びの庭", frame));
  // duel arena, fighting (bots active, player idle)
  g.enterCpuArena(1, "cpu", 2, "all", 0);
  for (let i = 0; i < 60 * 6; i++) g.update(1 / 60);
  const duel = measure(quality, "決闘場", frame);
  duel.particles = g.particles.length;
  list.push(duel);
  // kart race + HUD on the shipped renderer
  const lookOf = (skinId: string, name?: string): any => {
    const sk = G.skinById(skinId);
    const st = G.raceStatsOf(sk);
    return {
      id: sk.id, name: name ?? sk.name, ear: sk.ear,
      body: sk.body, dark: sk.dark, cream: sk.cream,
      accent: sk.accent, outline: sk.outline, cheek: sk.cheek,
      kart: "#ef5350", kartDark: "#b71c1c",
      kartStyle: "standard",
      topSpeed: st.topSpeed, accel: st.accel,
      handling: st.handling, weight: st.weight,
      size: st.size, dirt: st.dirt, glide: st.glide,
      tireStripe: "#fff", tireHub: "#fff",
      tireWidth: 1, tireTread: 1,
      kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
    };
  };
  const looks = [lookOf("akagitsune", "じぶん"),
    ...G.SKINS.filter((s: any) => s.id !== "akagitsune")
      .slice(0, 7).map((s: any) => lookOf(s.id))];
  const race = R.createRace(looks, 7, { trackId: "stardust" });
  const idle = {
    left: false, right: false, drift: false,
    brake: false, trick: false,
  };
  for (let i = 0; i < 60 * 8; i++)
    R.stepRace(race, { ...idle, right: i % 120 < 60 }, 1 / 60);
  list.push(measure(quality, "カート", () => {
    R.stepRace(race, idle, 1 / 60);
    R.drawRace(ctxStub, 390, 844, race, quality, 1 / 60);
    R.drawRaceHud(ctxStub, 390, 844, race,
      quality === "performance");
  }));
  rows[quality] = list;
}

const allRows = Object.values(rows).flat();
check("all canvas screens x 3 qualities measured",
  allRows.length === 54 &&
  ["normal", "light", "performance"].every(
    (q) => (rows[q] as Row[]).length === 18),
  `rows=${allRows.length} screens/quality=18`);
{
  const worstP95 = allRows.reduce((a, r) =>
    r.p95 / r.budget > a.p95 / a.budget ? r : a);
  const worstP99 = allRows.reduce((a, r) =>
    r.p99 / r.budget > a.p99 / a.budget ? r : a);
  const worstInput = allRows.reduce((a, r) =>
    r.inputP95 / r.budget > a.inputP95 / a.budget ? r : a);
  const factor = (r: Row) =>
    `cmds=${r.cmds.toFixed(0)} sets=${r.sets.toFixed(0)} ` +
    `grad=${r.grads.toFixed(1)} shadow=${r.shadows.toFixed(1)}`;
  check("frame work p95 within budget on every screen",
    allRows.every((r) => r.p95 <= r.budget),
    `worst=${QUALITY_NAMES[worstP95.quality]}/${worstP95.screen} ` +
    `p95=${worstP95.p95.toFixed(2)}ms budget=${worstP95.budget}ms ` +
    `ratio=${(worstP95.p95 / worstP95.budget).toFixed(2)} ${factor(worstP95)}`);
  check("frame work p99 within budget on every screen",
    allRows.every((r) => r.p99 <= r.budget),
    `worst=${QUALITY_NAMES[worstP99.quality]}/${worstP99.screen} ` +
    `p99=${worstP99.p99.toFixed(2)}ms budget=${worstP99.budget}ms ` +
    `ratio=${(worstP99.p99 / worstP99.budget).toFixed(2)} ${factor(worstP99)}`);
  check("input delay estimate p95 within two frame budgets",
    allRows.every((r) => r.inputP95 <= r.budget * 2),
    `worst=${QUALITY_NAMES[worstInput.quality]}/${worstInput.screen} ` +
    `input p50=${worstInput.inputP50.toFixed(1)} ` +
    `p95=${worstInput.inputP95.toFixed(1)} ` +
    `p99=${worstInput.inputP99.toFixed(1)}ms ` +
    `limit=${(worstInput.budget * 2).toFixed(1)}ms`);
}

// Opt-in measurement report: grouping, 60-second window,
// percentiles, input latency, save isolation, ring cost.
{
  const frames = [
    { at: 0, frameMs: 100, screen: "古い画面", quality: "normal" },
    ...Array.from({ length: 100 }, (_, i) => ({
      at: 60_000 + i * 100,
      frameMs: i + 1,
      screen: "集いの広間",
      quality: "normal",
    })),
    ...Array.from({ length: 60 }, (_, i) => ({
      at: 69_000 + i * 16.7,
      frameMs: 16.7,
      screen: "星屑グランプリ",
      quality: "performance",
    })),
  ];
  const inputs = Array.from({ length: 20 }, (_, i) => ({
    at: 68_000 + i * 50,
    ms: i + 1,
    screen: "集いの広間",
    quality: "normal",
  }));
  const report = G.summarizeMeasurement(frames, inputs, false);
  const hall = report.rows.find((r: any) => r.screen === "集いの広間");
  const kartRow = report.rows.find(
    (r: any) => r.screen === "星屑グランプリ");
  check("measurement report groups screen/quality and drops old samples",
    report.rows.length === 2 && hall && kartRow &&
    !report.text.includes("古い画面") &&
    hall.qualityName === "普通" &&
    kartRow.qualityName === "パフォーマンス",
    `rows=${report.rows.length} frames=${report.frames} ` +
    `seconds=${report.seconds}`);
  check("measurement report percentiles and input latency",
    hall && Math.abs(hall.avgFps - 15.3) < 0.05 &&
    hall.minFps === 10 && hall.p50Ms === 65.5 &&
    Math.abs(hall.p95Ms - 96.6) < 0.05 &&
    Math.abs(hall.p99Ms - 99.3) < 0.05 &&
    hall.inputCount === 20 && hall.inputAvgMs === 10.5 &&
    Math.abs(hall.inputP95Ms - 19.1) < 0.05 &&
    hall.inputMaxMs === 20 &&
    report.text.includes("平均毎秒15.3回") &&
    report.text.includes("入力遅延 平均10.5ミリ秒"),
    hall ? `avg=${hall.avgFps} min=${hall.minFps} ` +
      `p50=${hall.p50Ms} p95=${hall.p95Ms} p99=${hall.p99Ms} ` +
      `input=${hall.inputAvgMs}/${hall.inputP95Ms}/${hall.inputMaxMs}` : "no row");

  const g = makeGame("performance");
  const saveBefore = JSON.stringify(g.save);
  const idle = g.measurementReport();
  g.startMeasurement();
  g.setMeasurementScreen("星屑グランプリ");
  const t0 = performance.now();
  for (let i = 0; i < 60; i++)
    g.recordMeasurementFrame(t0 + i * 16.7, 16.7);
  g.recordMeasurementInput(t0 + 900, 24);
  const active = g.measurementReport();
  const stopped = g.stopMeasurement();
  const saveAfter = JSON.stringify(g.save);
  check("measurement starts empty, records named screen, stops cleanly",
    idle.frames === 0 && active.active && !stopped.active &&
    stopped.rows.length === 1 &&
    stopped.rows[0].screen === "星屑グランプリ" &&
    stopped.rows[0].qualityName === "パフォーマンス" &&
    stopped.rows[0].inputAvgMs === 24,
    `idle=${idle.frames} active=${active.frames} ` +
    `row=${stopped.rows[0]?.screen}/${stopped.rows[0]?.qualityName}`);
  check("measurement never writes the save",
    saveBefore === saveAfter,
    `save bytes before=${saveBefore.length} after=${saveAfter.length}`);

  g.startMeasurement();
  const rec0 = performance.now();
  for (let i = 0; i < 14_400; i++)
    g.recordMeasurementFrame(rec0 + i * 16.7, 16.7);
  const perFrameMs = (performance.now() - rec0) / 14_400;
  g.stopMeasurement();
  const gameSource = readFileSync("client/src/game.ts", "utf8");
  check("measurement ring cost and normal-play gate",
    perFrameMs < 0.01 &&
    gameSource.includes("if (this.measuring && this.started"),
    `record=${perFrameMs.toFixed(5)}ms/frame budget=0.01ms`);
}

const perf = rows.performance as Row[];
// budgets from the 2026-12-22 measurement: before the
// fix the kart screen issued 5,343 commands/frame and
// 4F 785 (wide spike beds); after, kart ~3,100 and
// every tower/duel screen under 400
const tower = perf.filter((r) => r.screen !== "カート");
const worstTower = tower.reduce((a, r) => (r.cmds > a.cmds ? r : a));
check("perf tower/duel screens within budget",
  worstTower.cmds <= 600,
  `worst=${worstTower.screen} cmds=${worstTower.cmds.toFixed(0)} budget=600`);
const kart = perf.find((r) => r.screen === "カート") as Row;
check("perf kart within budget", kart.cmds <= 3400,
  `kart cmds=${kart.cmds.toFixed(0)} budget=3400 (was 5343)`);
check("perf no gradient creation",
  perf.every((r) => r.grads === 0),
  `max grad/frame=${Math.max(...perf.map((r) => r.grads)).toFixed(1)}`);
check("perf no shadowBlur",
  perf.every((r) => r.shadows === 0),
  `max shadow sets/frame=${Math.max(...perf.map((r) => r.shadows)).toFixed(1)}`);
const duelRow = perf.find((r) => r.screen === "決闘場") as Row;
check("perf particles at cap", duelRow.particles <= 3,
  `duel particles=${duelRow.particles} cap=3`);

// gamble hall is DOM: cabinets are static cards, and
// perf-light CSS kills animation + shadow wholesale
{
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const theme = readFileSync("client/src/theme.css", "utf8");
  const cabinets = (hall.match(/\{ id: "/g) || []).length + 1;
  check("gamble hall perf load shape",
    cabinets >= 10 &&
    theme.includes(".perf-light *") &&
    theme.includes("animation: none !important") &&
    theme.includes("box-shadow: none !important"),
    `cabinets=${cabinets} (DOM, canvas cmds=0) perf-light kills animation/shadow`);
}
// perf spec: white background, big text; the spike-tooth
// widening is perf-only, normal/pretty teeth unchanged
{
  const game = readFileSync("client/src/game.ts", "utf8");
  const race = readFileSync("client/src/race.ts", "utf8");
  check("perf white background kept",
    race.includes('ctx.fillStyle = "#ffffff"') &&
    game.includes("perf"),
    "kart perf sky is white; tower perf paints bare shapes");
  check("spike teeth: perf wide, shed mid, others unchanged",
    game.includes(
      "const toothW = this.perf ? 66 : this.shed ? 44 : 22;") &&
    game.includes("const n = Math.max(1, Math.round(sp.w / toothW));"),
    "flat branch toothW 66 in perf / 44 shed / 22 otherwise");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
