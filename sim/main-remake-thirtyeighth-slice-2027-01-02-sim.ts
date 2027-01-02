// Slice 38 sim: Shift-dash glide climb. A plain air dash
// (Shift) followed by a fresh airborne up-press opens the
// wings mid-dash; holding up must climb above the height
// where the wings opened. Repeated dive -> climb cycles
// must not raise the peak cycle over cycle (no net climb).
// With glide OFF (glideAuto=false) or glide not owned, the
// same inputs must not climb. Also: word invariants and
// the full auto playthrough band. CG38_BREAK=1 flips every
// expectation so the sim must go red. Economy constants,
// prices, payouts and save format are untouched.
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
  width: 1280, height: 800, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 1280, innerHeight: 800,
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
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
const breakIt = process.env.CG38_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fail++;
};

const srcFiles = readdirSync("client/src")
  .filter((f) => /\.(ts|tsx)$/.test(f));
let chigyu = 0, rateShown = 0;
for (const f of srcFiles) {
  const s = readFileSync(`client/src/${f}`, "utf8");
  chigyu += (s.match(/チー牛/g) ?? []).length;
  for (const line of s.split("\n"))
    if (line.includes("還元率") && !line.trim().startsWith("//"))
      rateShown++;
}
check("チー牛0件", (chigyu === 0) !== breakIt, `count=${chigyu}`);
check("還元率の表示なし（コメントのみ）",
  (rateShown === 0) !== breakIt, `shown=${rateShown}`);

const F = 700, OFF = 3360; // 1F exploration ground road
const ALL = ["double", "triple", "dash", "glide", "rope"];
function makeGame(techs: string[], glideAuto = true) {
  const save = G.defaultSave(); save.quality = "performance";
  for (const t of techs) save.upgrades[t] = 1;
  save.glideAuto = glideAuto;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true; g.districtId = 1; g.activeCourseId = 1; g.courseId = 1;
  return g;
}
function step(g: any, inp: any) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, rope: false, ...inp };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
const cxOf = (g: any) => g.px + 17 - OFF;
const hOf = (g: any) => F - (g.py + 44);

// Scripted real-input line from the floor-4 launch shelf:
// run east, triple jump, Shift dash, fresh up-press during
// the dash opens the wings, hold up to climb; then repeat
// dive (down) -> climb (up + Shift dash) cycles and record
// each cycle peak. Decisions read only position/velocity,
// the same signals a player sees.
function flight(opts: any = {}) {
  const g = makeGame(opts.techs ?? ALL, opts.glideAuto ?? true);
  g.time = 1.15;
  g.px = OFF + 7200 - 17; g.py = F - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.respawn = { x: g.px, y: g.py }; g.lastSafe = { x: g.px, y: g.py };
  const traj: any[] = [];
  let phase = "run"; // run -> dash -> climb -> dive -> climb2...
  let phaseAt = 0, jumps = 0, jumpHeld = false;
  let glideStart: any = null, pressPoint: any = null;
  let peak = -1e9, peakCx = 0;
  const peaks: number[] = [];
  let cyclePeak = -1e9, diveFrom = 0, cycles = 0;
  let dashAt = -1, dir = 1, maxAfterPress = -1e9;
  for (let f = 0; f < 60 * 26; f++) {
    const cx = cxOf(g), h = hOf(g);
    if (f % 6 === 0)
      traj.push([Math.round(f / 6) / 10, Math.round(cx), Math.round(h),
        g.grounded ? 1 : 0, g.gliding ? 1 : 0]);
    if (!glideStart && g.gliding) glideStart = { f, cx: Math.round(cx), h: Math.round(h) };
    if (glideStart && h > peak) { peak = h; peakCx = cx; }
    if (pressPoint && h > maxAfterPress) maxAfterPress = h;
    if (phase === "climb" || phase === "climb2")
      cyclePeak = Math.max(cyclePeak, h);
    let right = dir > 0, left = dir < 0, jump = false, down = false, dash = false;
    if (phase === "run") {
      // triple jump pulses while running east
      if (g.grounded && jumps === 0 && f > 6) { jump = true; }
      else if (!g.grounded && g.vy > 60 && jumps < 3 && !jumpHeld) jump = true;
      if (jump && !jumpHeld) jumps++;
      if (jumps >= 3 && g.vy > -80) { phase = "dash"; phaseAt = f; }
    } else if (phase === "dash") {
      if (dashAt < 0) { dash = true; dashAt = f; }
      else if (f - dashAt >= 9) {
        // fresh up-press during the Shift dash
        jump = true;
        if (!pressPoint) pressPoint = { f, cx: Math.round(cx), h: Math.round(h) };
        phase = "climb"; phaseAt = f; cyclePeak = h;
      }
    } else if (phase === "climb") {
      jump = true;
      if (f - phaseAt > 60 && g.vy > -40) {
        peaks.push(Math.round(cyclePeak));
        diveFrom = cyclePeak; phase = "dive"; phaseAt = f;
      }
    } else if (phase === "dive") {
      down = true;
      if (h < diveFrom - 330 || f - phaseAt > 150) {
        dir = -dir;
        phase = "climb2"; phaseAt = f; cyclePeak = h; cycles++;
        dash = true; // Shift dash up out of the dive
      }
    } else if (phase === "climb2") {
      jump = true;
      if (f - phaseAt > 70 && g.vy > -40) {
        peaks.push(Math.round(cyclePeak));
        if (cycles >= 4) break;
        diveFrom = cyclePeak; phase = "dive"; phaseAt = f;
      }
    }
    if (cx > 9200) { right = false; left = true; dir = -1; }
    if (cx < 6800) { left = false; right = true; dir = 1; }
    jumpHeld = jump;
    step(g, { left, right, jump, down, dash });
    if (g.grounded && f > 120 && phase !== "run") break;
  }
  return {
    glideStart, pressPoint, peaks,
    peak: Math.round(peak), peakCx: Math.round(peakCx),
    diff: glideStart ? Math.round(peak - glideStart.h) : null,
    endCx: Math.round(cxOf(g)), endH: Math.round(hOf(g)), traj,
    maxAfterPress: Math.round(maxAfterPress),
  };
}

const on = flight();
console.log("dashGlideON", JSON.stringify({
  glideStart: on.glideStart, pressPoint: on.pressPoint,
  peak: on.peak, peakCx: on.peakCx, diff: on.diff, peaks: on.peaks,
  end: [on.endCx, on.endH],
}));
console.log("dashGlideON traj", JSON.stringify(on.traj));
check("Shiftダッシュ中に滑空が開く",
  (!!on.glideStart) !== breakIt, JSON.stringify(on.glideStart));
check("ダッシュ滑空で開始高さより上昇する",
  ((on.diff ?? -1) > 40) !== breakIt,
  `start=${on.glideStart?.h} peak=${on.peak} diff=${on.diff}px`);
check("下り→上りの繰り返しで最高到達高さが増え続けない",
  (on.peaks.length >= 3 &&
    on.peaks.every((p, i) => i === 0 || p <= on.peaks[0]! + 12)) !== breakIt,
  `peaks=${JSON.stringify(on.peaks)}`);

const off = flight({ glideAuto: false });
console.log("dashGlideOFF", JSON.stringify({
  glideStart: off.glideStart, pressPoint: off.pressPoint,
  peak: off.peak, peaks: off.peaks, end: [off.endCx, off.endH],
}));
check("滑空OFFではダッシュ中に滑空が開かない",
  (!off.glideStart) !== breakIt, JSON.stringify(off.glideStart));
check("滑空OFFでは同じ入力で上昇しない",
  (off.maxAfterPress - (off.pressPoint?.h ?? 0) <= 12) !== breakIt,
  `press=${off.pressPoint?.h} maxAfter=${off.maxAfterPress} diff=${off.maxAfterPress - (off.pressPoint?.h ?? 0)}px`);

const noGlide = flight({ techs: ["double", "triple", "dash", "rope"] });
console.log("dashGlideNotOwned", JSON.stringify({
  glideStart: noGlide.glideStart, pressPoint: noGlide.pressPoint,
  peak: noGlide.peak, peaks: noGlide.peaks, end: [noGlide.endCx, noGlide.endH],
}));
check("滑空未取得ではダッシュ中に滑空が開かない",
  (!noGlide.glideStart) !== breakIt, JSON.stringify(noGlide.glideStart));
check("滑空未取得では同じ入力で上昇しない",
  (noGlide.maxAfterPress - (noGlide.pressPoint?.h ?? 0) <= 12) !== breakIt,
  `press=${noGlide.pressPoint?.h} maxAfter=${noGlide.maxAfterPress} diff=${noGlide.maxAfterPress - (noGlide.pressPoint?.h ?? 0)}px`);


// --- exploration remake topology (2027-01-02) ---
{
  const g: any = makeGame(ALL);
  const solids = g.scene.solids;
  console.log("solids total", solids.length,
    "cave", solids.filter((x: any) => x.cave).length,
    "springs", g.scene.springs.length, "movers", g.scene.movers.length);
  check("洞窟の岩0件", (solids.filter((x: any) => x.cave).length === 0) !== breakIt);
  check("地形総数が旧2469から大幅に減る",
    (solids.length < 800) !== breakIt, `total=${solids.length}`);
  for (let id = 1; id <= 7; id++) {
    const S = id === 1 ? 3360 : G.floorOff(id) + 2600;
    const cs = g.scene.courseStarts.find((c: any) => c.courseId === id);
    const FY = cs.floorY;
    const field = solids.filter((x: any) =>
      x.x >= S && x.x < S + 23400 && x.y > FY - 2600 && x.y <= FY + 10);
    // entrance single path: no shelf above the road west
    // of the technique gate (3600) except the gate itself
    const entranceShelves = field.filter((x: any) =>
      x.x - S < 2900 && FY - x.y > 60 && FY - x.y < 1500 && x.kind !== "ground");
    check(`${id}階 入口から技の壁まで棚・横道なし`,
      (entranceShelves.length === 0) !== breakIt,
      `count=${entranceShelves.length} fieldSolids=${field.length}`);
    for (let bi = 0; bi < 4; bi++) {
      const shelves = G.exploreBranchShelves(id, bi);
      const top = shelves[shelves.length - 1];
      check(`${id}階 分岐${bi + 1} 棚${shelves.length}枚・頂上h${top.h}`,
        (shelves.length >= 2 && top.h >= 600) !== breakIt,
        JSON.stringify(shelves.map((x: any) => [x.x, x.h])));
    }
  }
  console.log("branchXs", JSON.stringify(G.EXPLORE_BRANCH_XS),
    "entranceToFirstBranchPx", G.EXPLORE_BRANCH_XS[0]);
}

const RUNS = 8;
for (let run = 1; run <= RUNS; run++) {
  const save = G.defaultSave();
  save.quality = "performance";
  const g: any = new G.Game(canvasStub, save, cb);
  g.beginAutoMeasure();
  let done = false;
  const t0 = performance.now();
  while (!done) {
    done = g.autoMeasureAdvance(5000);
    if (performance.now() - t0 > 300_000) break;
  }
  const r = g.autoMeasureResult((performance.now() - t0) / 1000, []);
  const totalH = r.gameSeconds / 3600;
  console.log(
    `run${run}: ok=${r.ok} 合計${totalH.toFixed(2)}時間 ` +
    `階別分=${r.floors.map((f: any) => Math.round(f.seconds / 60)).join("/")} ` +
    `回復${r.recovered.length}件`);
  check(`run${run} 詰まりなしで頂上到達`,
    (r.ok === true && r.stuck === null) !== breakIt,
    `stuck=${r.stuck} recovered=${JSON.stringify(r.recovered)}`);
  check(`run${run} 総時間4.5〜7.0時間帯`,
    (totalH >= 4.5 && totalH <= 7.0) !== breakIt,
    `${totalH.toFixed(2)}時間`);
}

console.log(fail === 0 ? "ALL PASS" : `${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
