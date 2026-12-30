// Kart camera follow + background continuity measurement
// (2026-12-22): the chase camera keeps the player's kart
// near the frame centre at a steady speed and through
// hard steering, at both 30fps and 60fps steps, and the
// background coordinates never jump -- not across the lap
// line, not when the course is switched. Driven headlessly
// through the shipped race physics (stepRace); the screen
// position uses the shipped 2D painter formula and a
// replication of the shipped 3D camera (race3d.ts: camera
// 1220 behind, aim 10 ahead of the kart, fixed FOV).
//
//   bun sim/kart-camera-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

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
const R: any = await import("../client/src/race.ts");

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));

function lookOf(skinId: string, name?: string): any {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: name ?? sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
function buildLooks(seed: number) {
  const pool = G.SKINS.filter((s: any) => s.id !== "akagitsune");
  const keyed = pool.map((sk: any, i: number) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a: any, b: any) => a.k - b.k);
  return [lookOf("akagitsune", "じぶん"),
    ...keyed.slice(0, 7).map((e: any) => lookOf(e.sk.id))];
}

// clean-line pilot (the kart-ghost-sim pattern): steady
// speed, steering only to hold the racing line
function lanePilot(s: any) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  const lane = clamp(
    Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
    Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
  return { left: steer < 0, right: steer > 0, drift: false, brake: false, trick: false };
}
// hard steering: full lock alternating, drift held through
// the second half of each swing
function makeHardPilot() {
  let t = 0;
  return (_s: any, dt: number) => {
    t += dt;
    const phase = Math.floor(t / 1.4) % 2;
    const inPhase = t % 1.4;
    return {
      left: phase === 0, right: phase === 1,
      drift: inPhase > 0.7, brake: false, trick: false,
    };
  };
}

const VIEW_W = 390, VIEW_H = 590;
// 2D painter screen x of the kart centre (drawRace)
const kartScreenX2d = (s: any) =>
  VIEW_W / 2 + (s.player.x - s.cam.x) * VIEW_W * 0.3 +
  s.player.steerVis * VIEW_W * 0.012 - s.player.angle * VIEW_W * 0.02;

// 3D camera replication (race3d.ts render): camera frame
// 1220 behind, lateral cam.x, smoothed height, aim 10
// ahead of the kart at p.x*0.98, fixed FOV by aspect.
function makeProjector() {
  let camY = Number.NaN;
  return (s: any, dt: number) => {
    const p = s.player;
    const pf = R.frameAt(s.track, p.dist);
    const lift = p.height * 6.5;
    const kart = [
      pf.x + pf.rx * p.x * R.ROAD_HALF,
      pf.y + lift,
      pf.z + pf.rz * p.x * R.ROAD_HALF,
    ];
    const cf = R.frameAt(s.track, p.dist - 1220);
    const camYTarget = cf.y + 15.5 + p.height * 5.6;
    if (!Number.isFinite(camY) || Math.abs(camYTarget - camY) > 60)
      camY = camYTarget;
    else camY += (camYTarget - camY) * Math.min(1, dt * 1.9);
    const cam = [
      cf.x + cf.rx * s.cam.x * R.ROAD_HALF, camY,
      cf.z + cf.rz * s.cam.x * R.ROAD_HALF,
    ];
    // camera depth ease (race3d.ts): where the course folds
    // back, the point 1220 behind can land on the kart;
    // below depth 28 ease in polar form toward 28 behind
    // the kart along the track tangent (full by 18)
    const camDepth = Math.hypot(cam[0] - kart[0], cam[2] - kart[2]);
    if (camDepth < 28) {
      const w = Math.min(1, (28 - camDepth) / 10);
      const from = Math.atan2(cam[2] - kart[2], cam[0] - kart[0]);
      let turn = Math.atan2(-pf.tz, -pf.tx) - from;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const ang = from + turn * w;
      const rad = camDepth + (28 - camDepth) * w;
      cam[0] = kart[0] + Math.cos(ang) * rad;
      cam[2] = kart[2] + Math.sin(ang) * rad;
    }
    const lookX = pf.x + pf.tx * 10 + pf.rx * p.x * R.ROAD_HALF * 0.98;
    const lookZ = pf.z + pf.tz * 10 + pf.rz * p.x * R.ROAD_HALF * 0.98;
    const lookHd = Math.hypot(lookX - cam[0], lookZ - cam[2]);
    const look = [lookX, camY - 0.187 * lookHd + p.height * 4.6, lookZ];
    // lookAt basis, up = +Y (horizon level, no roll)
    let fx = look[0] - cam[0], fy = look[1] - cam[1], fz = look[2] - cam[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx; // right = f x up, normalised in xz
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    const dx = kart[0] - cam[0], dy = kart[1] - cam[1], dz = kart[2] - cam[2];
    const depth = dx * fx + dy * fy + dz * fz;
    const side = dx * rx + dz * rz;
    const aspect = VIEW_W / VIEW_H;
    const fovDeg = clamp(64 + (aspect < 1 ? (1 - aspect) * 18 : 0), 62, 78);
    const tanH = Math.tan((fovDeg * Math.PI / 180) / 2) * aspect;
    const ndcX = depth > 0 ? (side / depth) / tanH : 0;
    return { x: (ndcX * 0.5 + 0.5) * VIEW_W, depth };
  };
}

// background coordinates as the 2D painter places them
const wrap01 = (v: number) => ((v % 1) + 1) % 1;
const bgCoords = (bg: number) => ({
  sun: VIEW_W * (0.63 - 0.09 * Math.sin(bg * Math.PI * 2)),
  star: wrap01(0.37 + bg * 0.12) * VIEW_W,
  cloud: (wrap01((0.41 - bg * 0.3) / 1.2) * 1.2 - 0.1) * VIEW_W,
  ridgeFar: bg * 0.55,
  ridgeNear: bg * 1.1,
  tower: VIEW_W * (1.2 - wrap01((bg * 0.8) / 1.4) * 1.4),
});
// wrap-aware delta for coordinates that wrap around the sky
const wrapDelta = (a: number, b: number, period: number) => {
  let d = Math.abs(a - b) % period;
  return Math.min(d, period - d);
};

interface RunStat {
  maxOff2d: number; maxOff3d: number; meanOff3d: number;
  maxLag: number; minDepth: number;
  maxBgStep: number; lapCrossBgStep: number;
  laps: number; seconds: number; topSpeedSeen: number;
}
function run(trackId: string, fps: number, hard: boolean,
             seconds: number): RunStat {
  const s = R.createRace(buildLooks(7), 7, { trackId, mode: "ta" });
  s.phase = "racing";
  const dt = 1 / fps;
  const pilot = hard ? makeHardPilot() : null;
  const project = makeProjector();
  const stat: RunStat = {
    maxOff2d: 0, maxOff3d: 0, meanOff3d: 0, maxLag: 0, minDepth: 1e9,
    maxBgStep: 0, lapCrossBgStep: 0, laps: 0,
    seconds: 0, topSpeedSeen: 0,
  };
  let prevBg = bgCoords(s.bgOffset);
  let prevLap = 0, n = 0, sum3d = 0;
  const steps = Math.floor(seconds * fps);
  for (let i = 0; i < steps; i++) {
    R.stepRace(s, hard ? (pilot as any)(s, dt) : lanePilot(s), dt);
    if (s.phase === "finished") break;
    const p = s.player;
    stat.topSpeedSeen = Math.max(stat.topSpeedSeen, p.speed);
    // skip the launch transient: measure at speed
    if (p.speed < R.MAX_SPEED * 0.55) { prevBg = bgCoords(s.bgOffset); continue; }
    const off2d = Math.abs(kartScreenX2d(s) - VIEW_W / 2);
    const proj = project(s, dt);
    const off3d = Math.abs(proj.x - VIEW_W / 2);
    stat.maxOff2d = Math.max(stat.maxOff2d, off2d);
    stat.maxOff3d = Math.max(stat.maxOff3d, off3d);
    sum3d += off3d; n++;
    stat.minDepth = Math.min(stat.minDepth, proj.depth);
    stat.maxLag = Math.max(stat.maxLag, Math.abs(p.x * 0.98 - s.cam.x));
    const bg = bgCoords(s.bgOffset);
    const step = Math.max(
      Math.abs(bg.sun - prevBg.sun),
      wrapDelta(bg.star, prevBg.star, VIEW_W),
      wrapDelta(bg.cloud, prevBg.cloud, VIEW_W * 1.2),
      Math.abs(bg.ridgeFar - prevBg.ridgeFar) * VIEW_W,
      Math.abs(bg.ridgeNear - prevBg.ridgeNear) * VIEW_W,
      wrapDelta(bg.tower, prevBg.tower, VIEW_W * 1.4),
    );
    stat.maxBgStep = Math.max(stat.maxBgStep, step);
    const lap = Math.floor(p.dist / s.track.len);
    if (lap > prevLap) {
      stat.lapCrossBgStep = Math.max(stat.lapCrossBgStep, step);
      stat.laps = lap;
      prevLap = lap;
    }
    prevBg = bg;
  }
  stat.meanOff3d = n ? sum3d / n : 0;
  stat.seconds = s.time;
  return stat;
}

// ---- steady speed and hard steering, 30/60fps ----
for (const fps of [60, 30]) {
  const steady = run("stardust", fps, false, 150);
  console.log(
    `一定速度 ${fps}fps: 2Dずれ最大${steady.maxOff2d.toFixed(1)}px ` +
    `3Dずれ最大${steady.maxOff3d.toFixed(1)}px 平均${steady.meanOff3d.toFixed(1)}px ` +
    `深さ最小${steady.minDepth.toFixed(1)} 遅れ最大${steady.maxLag.toFixed(3)} 背景1歩最大${steady.maxBgStep.toFixed(2)}px ` +
    `周回跨ぎ${steady.lapCrossBgStep.toFixed(2)}px 周回${steady.laps}`);
  check(`一定速度${fps}fps 自車は中央付近（画面端に張り付かない）`,
    steady.maxOff2d < VIEW_W * 0.25 && steady.maxOff3d < VIEW_W * 0.30 &&
    steady.meanOff3d < VIEW_W * 0.12,
    `2D最大${steady.maxOff2d.toFixed(1)} 3D最大${steady.maxOff3d.toFixed(1)} ` +
    `3D平均${steady.meanOff3d.toFixed(1)} / 中央から${VIEW_W / 2}pxが端`);
  check(`一定速度${fps}fps 背景は跳ばない（周回跨ぎ含む）`,
    steady.laps >= 1 && steady.maxBgStep < 6 &&
    steady.lapCrossBgStep < 6,
    `1歩最大${steady.maxBgStep.toFixed(2)}px 周回跨ぎ${steady.lapCrossBgStep.toFixed(2)}px`);
  const hard = run("stardust", fps, true, 90);
  console.log(
    `急旋回 ${fps}fps: 2Dずれ最大${hard.maxOff2d.toFixed(1)}px ` +
    `3Dずれ最大${hard.maxOff3d.toFixed(1)}px 平均${hard.meanOff3d.toFixed(1)}px ` +
    `深さ最小${hard.minDepth.toFixed(1)} 遅れ最大${hard.maxLag.toFixed(3)} 背景1歩最大${hard.maxBgStep.toFixed(2)}px`);
  check(`急旋回${fps}fps 自車は中央付近（画面端に張り付かない）`,
    hard.maxOff2d < VIEW_W * 0.30 && hard.maxOff3d < VIEW_W * 0.38 &&
    hard.meanOff3d < VIEW_W * 0.15,
    `2D最大${hard.maxOff2d.toFixed(1)} 3D最大${hard.maxOff3d.toFixed(1)} ` +
    `3D平均${hard.meanOff3d.toFixed(1)}`);
  check(`急旋回${fps}fps カメラ遅れは小さい`,
    hard.maxLag < 0.45,
    `|自車位置×0.98-カメラ|最大${hard.maxLag.toFixed(3)}（道幅半分=1）`);
}

// ---- lag recovery: 90% catch-up after a lane step ----
// cam.x follows p.x*0.98 with rate 10/s in the physics;
// measure it through stepRace by parking the kart at the
// road edge with the camera centred.
for (const fps of [60, 30]) {
  const s = R.createRace(buildLooks(7), 7, { trackId: "stardust", mode: "ta" });
  s.phase = "racing";
  s.player.speed = R.MAX_SPEED * 0.8;
  s.player.x = 0.9;
  s.cam.x = 0;
  let t90 = -1;
  for (let i = 0; i < fps * 2; i++) {
    const before = s.player.x;
    R.stepRace(s, { left: false, right: false, drift: false, brake: false, trick: false }, 1 / fps);
    s.player.x = before; // hold the lane: isolate camera lag
    if (t90 < 0 && s.cam.x >= 0.9 * 0.98 * 0.9) t90 = (i + 1) / fps;
  }
  check(`カメラ追従${fps}fps 90%到達は0.35秒以内`,
    t90 > 0 && t90 <= 0.35, `90%到達=${t90.toFixed(3)}秒`);
}

// ---- lap-line and course-switch continuity (geometry) ----
const TRACK_IDS = ["stardust", "emerald", "ice", "port", "summit"];
for (const id of TRACK_IDS) {
  const track = R.trackById(id);
  // frame just before / after the lap line, one physics
  // step apart at top speed
  const stepDist = R.MAX_SPEED / 30;
  const a = R.frameAt(track, track.len - stepDist / 2);
  const b = R.frameAt(track, track.len + stepDist / 2);
  const jump = Math.hypot(b.x - a.x, b.z - a.z);
  const expect = stepDist / R.SEG_LEN * R.SEG_WORLD;
  check(`周回跨ぎ座標連続 ${id}`,
    jump < expect * 1.6 + 1,
    `跨ぎ移動=${jump.toFixed(2)} 通常1歩=${expect.toFixed(2)}`);
}
// course switch: every course starts from the same
// background state, so switching never lands mid-jump
{
  const starts = TRACK_IDS.map((id) => {
    const s = R.createRace(buildLooks(7), 7, { trackId: id, mode: "ta" });
    return { id, bg: s.bgOffset, camX: s.cam.x, dist: s.player.dist };
  });
  const same = starts.every((v) => v.bg === 0 && v.camX === 0);
  check("コース切替で背景座標が跳ばない（全コース同じ初期状態）",
    same,
    starts.map((v) => `${v.id}:bg=${v.bg}`).join(" "));
  const sun0 = bgCoords(0).sun;
  check("切替直後の太陽位置は全コース同一",
    starts.every((v) => bgCoords(v.bg).sun === sun0),
    `太陽x=${sun0.toFixed(1)}px`);
}
// the shipped 3D camera constants this sim replicates
const race3d = readFileSync("client/src/race3d.ts", "utf8");
check("3Dカメラ定数が複製と一致",
  race3d.includes("p.dist - 1220") &&
  race3d.includes("pf.tx * 10") &&
  race3d.includes("p.x * ROAD_HALF * 0.98") &&
  race3d.includes("const up: V3 = [0, 1, 0]") &&
  race3d.includes("camDepth + (28 - camDepth) * w"),
  "後方1220・前方10狙い・横0.98・ロールなし・距離28未満で接線後方28へ寄せる");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
