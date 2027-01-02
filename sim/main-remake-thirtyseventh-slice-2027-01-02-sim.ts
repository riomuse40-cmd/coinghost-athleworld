// Slice 37 sim: floor-4 glide segment reachability.
// The closed-loop pilot line (the same decisions the
// shipped autopilot makes) must land on the landing
// shelf (top h980) by glide itself and continue to the
// roof shelf (h1240); with glide OFF (glideAuto=false)
// or glide not owned, the same input line must not
// reach the landing shelf, and its highest point over
// the shelf x-range stays below the shelf top by a
// measured px margin. Also: word invariants and the
// full auto playthrough band. CG37_BREAK=1 flips every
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
const breakIt = process.env.CG37_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fail++;
};

// word invariants over the client source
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

// --- floor-4 glide segment, closed-loop pilot ---
const F = -5150, OFF = 1380;
const ALL = ["double", "triple", "dash", "glide", "rope"];
function makeGame(techs: string[], glideAuto = true) {
  const save = G.defaultSave(); save.quality = "performance";
  for (const t of techs) save.upgrades[t] = 1;
  save.glideAuto = glideAuto;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true; g.districtId = 4; g.activeCourseId = 4; g.courseId = 4;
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

function pilot(opts: any = {}) {
  const g = makeGame(opts.techs ?? ALL, opts.glideAuto ?? true);
  // mover cloud top: launch shelf cx90 h1080
  g.time = 1.15;
  g.px = OFF + 90 - 17; g.py = F - 1080 - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.respawn = { x: g.px, y: g.py }; g.lastSafe = { x: g.px, y: g.py };
  let held = false, rel = 0, dashWait = 0;
  let landed: any = null, roof: any = null;
  const traj: any[] = [];
  let maxHOverShelf = -1e9, minH = 1e9;
  for (let f = 0; f < 60 * 9; f++) {
    const cx = cxOf(g), h = hOf(g);
    minH = Math.min(minH, h);
    if (!landed && cx >= 540 && cx <= 736)
      maxHOverShelf = Math.max(maxHOverShelf, h);
    if (f % 6 === 0)
      traj.push([Math.round(f / 6) / 10, Math.round(cx), Math.round(h),
        g.grounded ? 1 : 0, g.gliding ? 1 : 0]);
    if (!landed && g.grounded && cx >= 530 && cx <= 750 && Math.abs(h - 980) < 35)
      landed = { t: Math.round(f / 6) / 10, cx: Math.round(cx), h: Math.round(h) };
    if (landed && g.grounded && Math.abs(h - 1240) < 35 && cx > 690 && cx < 980) {
      roof = { t: Math.round(f / 6) / 10, cx: Math.round(cx), h: Math.round(h) };
      break;
    }
    if (rel > 0) rel--;
    if (dashWait > 0) dashWait--;
    let left = false, right = true, jump = false, down = false, dash = false;
    if (landed) {
      right = cx < 835; left = cx > 865;
      if (g.grounded && h < 1200) jump = true;
      else if (!g.grounded && g.vy > -60 && g.airJumps < g.airJumpMax) {
        if (held) rel = 2; else jump = true;
      } else if (held && !g.grounded && g.vy < -150) jump = true;
    } else if (g.grounded && cx > 430 && cx < 505 && h > 830 && h < 890) {
      left = true; right = false; down = true; dash = true;
    } else if (g.grounded) {
      right = true;
      if (h > 780 && h < 950 && cx < 540 && cx > 300) {
        left = true; right = false; jump = true;
      }
    } else if (!g.gliding && g.vy > 120 && h < 1125 && g.airJumps < g.airJumpMax) {
      if (held) rel = 2; else jump = true;
    } else if (!g.gliding && g.airJumps >= g.airJumpMax && g.vy > 160) {
      if (held) rel = 2; else jump = true;
    } else if (g.gliding) {
      if (cx < 520 && h > 460) {
        down = true; jump = true; left = false;
        right = cx >= 300 && h < 850;
      } else if (h < 975) {
        jump = true; left = cx > 580; right = cx < 540;
        if (cx <= 560 && g.vx > -50 && dashWait === 0) { dash = true; dashWait = 50; }
      } else { down = true; right = cx < 690; left = cx > 720; }
    } else if (held && g.vy < -200) jump = true;
    if (rel > 0) jump = false;
    held = jump;
    step(g, { left, right, jump, down, dash });
  }
  return {
    landed, roof, traj,
    maxHOverShelf: Math.round(maxHOverShelf),
    diff: Math.round(maxHOverShelf - 980),
    minH: Math.round(minH),
    endCx: Math.round(cxOf(g)), endH: Math.round(hOf(g)),
  };
}

const on = pilot();
console.log("glideON", JSON.stringify({
  landed: on.landed, roof: on.roof,
  maxHOverShelf: on.maxHOverShelf, diff: on.diff, minH: on.minH,
}));
console.log("glideON traj", JSON.stringify(on.traj));
check("滑空で着地棚h980へ接地",
  (!!on.landed && Math.abs(on.landed.h - 980) < 35) !== breakIt,
  JSON.stringify(on.landed));
check("着地棚から屋根の上の棚h1240へ接地",
  (!!on.roof && Math.abs(on.roof.h - 1240) < 35) !== breakIt,
  JSON.stringify(on.roof));

const off = pilot({ glideAuto: false });
console.log("glideOFF", JSON.stringify(off));
check("滑空OFFでは着地棚へ届かない",
  (!off.landed && off.diff < 0) !== breakIt,
  `maxHOverShelf=${off.maxHOverShelf} diff=${off.diff}px end=${off.endCx},${off.endH}`);

const noGlide = pilot({ techs: ["double", "triple", "dash", "rope"] });
console.log("noGlide", JSON.stringify(noGlide));
check("滑空未取得では着地棚へ届かない",
  (!noGlide.landed && noGlide.diff < 0) !== breakIt,
  `maxHOverShelf=${noGlide.maxHOverShelf} diff=${noGlide.diff}px end=${noGlide.endCx},${noGlide.endH}`);

// --- full auto playthrough band ---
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
