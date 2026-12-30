// Measurement warmup exclusion wording (2026-12-22,
// SPEC-2026-12-22.1, packet duel-warmup-note-2026-12-22,
// audit P2 remainder): the measurement reports must do
// what their wording says about warmup frames, and the
// excluded count must be stated in the report itself.
//
//   bun sim/duel-warmup-sim.ts
//
// Checks:
//   row60   - a screen row with more than 60 recorded
//             frames drops its first 30 frames from every
//             statistic, carries warmupFrames=30, and its
//             report line states the excluded count
//   rowShort- a row with 60 or fewer frames drops nothing,
//             carries warmupFrames=0, states 0 excluded,
//             and the footer does not claim 30 frames were
//             excluded from every screen
//   header  - the report header frame count and the row
//             counts reconcile through the stated warmup
//             exclusions (header = rows + excluded)
//   longest - the longest-stall moment is worded from the
//             end of warmup, matching how it is computed,
//             in both the 60-second report and the auto
//             playthrough sample rows; sample rows state
//             their excluded warmup count per line
//   summary - summarizeFrameIntervals with a warmup count
//             excludes exactly that many leading frames
//   core    - fresh 150 coins, 1F lap lump sum, head-butt
//             tag = paid, bulk quote = paid
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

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
  getBoundingClientRect: () => ({
    left: 0, top: 0, width: 390, height: 844,
  }),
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
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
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
function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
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

// ---- 60-second measurement report warmup wording ----
// Screen A: 100 frames, the first 30 are 500ms stalls
// (warmup), the rest 16.7ms. Screen B: 40 frames of
// 16.7ms (short row, nothing to exclude).
{
  const frames: any[] = [];
  let at = 100_000;
  for (let i = 0; i < 30; i++) {
    at += 500;
    frames.push({
      at, frameMs: 500, screen: "1階工房", quality: "normal",
    });
  }
  for (let i = 0; i < 70; i++) {
    at += 16.7;
    frames.push({
      at, frameMs: 16.7, screen: "1階工房", quality: "normal",
    });
  }
  for (let i = 0; i < 40; i++) {
    at += 16.7;
    frames.push({
      at, frameMs: 16.7, screen: "集いの広間", quality: "normal",
    });
  }
  const report = G.summarizeMeasurement(frames, [], false);
  const a = report.rows.find((r: any) => r.screen === "1階工房");
  const b = report.rows.find((r: any) => r.screen === "集いの広間");
  const lineA = report.text.split("\n")
    .find((l: string) => l.includes("1階工房")) ?? "";
  const lineB = report.text.split("\n")
    .find((l: string) => l.includes("集いの広間")) ?? "";
  console.log(report.text);
  check("温め 61フレーム以上の行は先頭30フレームを統計から除外",
    !!a && a.frames === 70 && a.longestMs < 20 &&
      a.over100 === 0 && a.avgFps > 55,
    a ? `frames=${a.frames} longest=${a.longestMs} avgFps=${a.avgFps}` : "行なし");
  check("温め 除外フレーム数が行データと文面に明記される(30)",
    !!a && a.warmupFrames === 30 &&
      lineA.includes("除外した温め30フレーム"),
    `warmupFrames=${a?.warmupFrames} line=${lineA.slice(-60)}`);
  check("温め 60フレーム以下の行は除外0で文面にも0と明記",
    !!b && b.frames === 40 && b.warmupFrames === 0 &&
      lineB.includes("除外した温め0フレーム"),
    `frames=${b?.frames} warmupFrames=${b?.warmupFrames}`);
  check("温め 脚注が全画面30フレーム除外と断定しない",
    !report.text.includes("各画面の先頭30フレームは温めとして除外"),
    report.text.split("\n").slice(-1)[0] ?? "");
  const rowFrames = report.rows.reduce(
    (s: number, r: any) => s + r.frames, 0);
  const excluded = report.rows.reduce(
    (s: number, r: any) => s + (r.warmupFrames ?? 0), 0);
  check("温め 見出しフレーム数=行合計+除外数で照合できる",
    report.frames === rowFrames + excluded && excluded === 30,
    `header=${report.frames} rows=${rowFrames} excluded=${excluded}`);
  check("温め 最長停止の時刻は温め終了からの表記",
    lineA.includes("温め終了から") &&
      !report.text.includes("画面記録の先頭から"),
    lineA.match(/最長停止[^・]*/)?.[0] ?? lineA);
}

// ---- frame-interval summary warmup parameter ----
{
  const fn = G.summarizeFrameIntervals;
  const w = fn([500, 400, 300, ...Array(60).fill(16.7)], 3);
  check("温め 集計関数は指定数の先頭フレームだけ除外",
    w.frames === 60 && w.longestMs < 20 && w.over50 === 0,
    `frames=${w.frames} longest=${w.longestMs}`);
  const w0 = fn([500, ...Array(60).fill(16.7)], 0);
  check("温め 除外0では開始直後の停止も数える",
    w0.frames === 61 && w0.longestMs === 500 && w0.over100 === 1,
    `frames=${w0.frames} longest=${w0.longestMs}`);
}

// ---- auto playthrough sample-row wording ----
{
  const g = makeGame();
  g.beginAutoMeasure();
  const sample = {
    screen: "1階工房", qualityName: "普通", frames: 48,
    warmupFrames: 37, avgFps: 59.9, p1Fps: 55.0,
    over50: 0, over100: 0, longestMs: 18.2, longestAtSec: 0.4,
    minFps: 54.9, frameAvgMs: 16.7, frameP95Ms: 17.5,
    workAvgMs: 3.2, workMaxMs: 9.1,
    inputCount: 2, inputAvgMs: 4.0, inputMaxMs: 5.0,
  };
  const text = g.autoMeasureResult(60, [sample]).text;
  const line = text.split("\n")
    .find((l: string) => l.includes("1階工房")) ?? "";
  check("温め 見本画面の行に除外フレーム数が明記される(37)",
    line.includes("除外した温め37フレーム"), line.slice(-80));
  check("温め 見本画面の最長停止は温め終了からの表記",
    line.includes("温め終了から") && !line.includes("見本開始から"),
    line.match(/最長停止[^・]*/)?.[0] ?? line);
}

// ---- core regression ----
{
  const g = makeGame();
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
