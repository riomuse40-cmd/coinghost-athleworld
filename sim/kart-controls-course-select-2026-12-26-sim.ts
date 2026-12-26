// Kart controls / ramp-glide spacing / course-select art
// (packet kart-controls-course-select-2026-12-26; user
// 2026-12-25: 操作感が悪すぎる／ジャンプ台の後グライダーが
// スグあるとかやめて／コースはマップとコースアイコンで／
// コースアイコンは4kで最新ゲームに負けないように).
//
// Measured through the shipped physics (stepRace) with
// real held inputs, not source strings:
//  - steering: input -> nose angle / lateral velocity /
//    lane change times, and counter-steer stop time
//  - acceleration: 0 -> 50% / 90% of top speed
//  - drift: Shift+steer start, slip angle build, a 2.5s
//    hold staying in drift, release -> mini-turbo boost
//  - every course: forward distance from each jump ramp
//    to the glide zone (and to the glider pad), so a ramp
//    never lands the kart straight into the glide
//  - course-select art data (courseCardArt): every course
//    carries its outline, glide stretch, ramp marks and
//    landmark scenery; the rich (top quality) scene has
//    strictly more detail than the light scene, and no
//    shortcut is ever drawn
//  - a driven 3-lap finish on every course with the new
//    response (steer + Shift drift + release boosts)
//
//   bun sim/kart-controls-course-select-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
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
const TRACK_IDS = ["stardust", "emerald", "ice", "port", "summit"];
const DT = 1 / 60;
const IDLE = { left: false, right: false, drift: false, brake: false, trick: false };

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
// calmest ground stretch outside the glide zone
function calmDist(track: any) {
  let best = 4000, bestScore = Infinity;
  for (let d = 4000; d < track.len - 8000; d += 200) {
    if (R.inGlideZone(track, d + R.PLAYER_Z)) continue;
    let worst = 0;
    for (let k = 0; k < 24; k++)
      worst = Math.max(worst,
        Math.abs(R.curveAt(d + R.PLAYER_Z + k * 200, track)));
    if (worst < bestScore) { bestScore = worst; best = d; }
  }
  return { dist: best, curve: R.curveAt(best + R.PLAYER_Z, track) };
}
function freshRace(trackId: string) {
  const s = R.createRace(buildLooks(7), 7, { trackId, mode: "ta" });
  s.phase = "racing";
  return s;
}

// ----- steering response: held input from straight -----
{
  const s = freshRace("stardust");
  const spot = calmDist(s.track);
  const p = s.player;
  p.dist = spot.dist; p.x = 0; p.speed = R.MAX_SPEED * 0.9;
  let tAngle = -1, tLat = -1, tLane = -1, tSteerVis = -1;
  for (let i = 0; i < 90; i++) {
    p.dist = spot.dist; p.speed = R.MAX_SPEED * 0.9; p.airT = 0;
    R.stepRace(s, { ...IDLE, right: true }, DT);
    const t = (i + 1) * DT;
    if (tSteerVis < 0 && p.steerVis >= 0.8) tSteerVis = t;
    if (tAngle < 0 && p.angle >= 0.10) tAngle = t;
    if (tLat < 0 && p.latVel >= 0.5) tLat = t;
    if (tLane < 0 && p.x >= 0.25) tLane = t;
  }
  console.log(
    `ハンドル応答 曲率${spot.curve.toFixed(2)} 車輪${tSteerVis.toFixed(3)}秒 ` +
    `向き0.10rad=${tAngle.toFixed(3)}秒 横速度0.5=${tLat.toFixed(3)}秒 ` +
    `0.25車線=${tLane.toFixed(3)}秒`);
  check("ハンドル: 向きが0.12秒以内に付く", tAngle > 0 && tAngle <= 0.12,
    `${tAngle.toFixed(3)}秒`);
  check("ハンドル: 横速度0.5が0.15秒以内", tLat > 0 && tLat <= 0.15,
    `${tLat.toFixed(3)}秒`);
  check("ハンドル: 0.25車線が0.45秒以内", tLane > 0 && tLane <= 0.45,
    `${tLane.toFixed(3)}秒`);
  // counter-steer: from the built-up slide, full opposite
  // input must stop the sideways motion promptly (the
  // driver stops it by hand — no assist — so the hand
  // must be strong enough)
  let tStop = -1;
  for (let i = 0; i < 90; i++) {
    p.dist = spot.dist; p.speed = R.MAX_SPEED * 0.9; p.airT = 0;
    R.stepRace(s, { ...IDLE, left: true }, DT);
    if (tStop < 0 && p.latVel <= 0) { tStop = (i + 1) * DT; break; }
  }
  console.log(`逆ハンドル停止 ${tStop.toFixed(3)}秒`);
  check("逆ハンドル: 横滑りが0.25秒以内に止まる",
    tStop > 0 && tStop <= 0.25, `${tStop.toFixed(3)}秒`);
}

// ----- acceleration from standstill -----
{
  const s = freshRace("stardust");
  const spot = calmDist(s.track);
  const p = s.player;
  p.dist = spot.dist; p.x = 0; p.speed = 0;
  let t50 = -1, t90 = -1;
  for (let i = 0; i < 60 * 8; i++) {
    p.dist = spot.dist; p.x = 0; p.latVel = 0; p.airT = 0;
    R.stepRace(s, IDLE, DT);
    const t = (i + 1) * DT;
    if (t50 < 0 && p.speed >= R.MAX_SPEED * 0.5) t50 = t;
    if (t90 < 0 && p.speed >= R.MAX_SPEED * 0.9) { t90 = t; break; }
  }
  console.log(`加速 50%=${t50.toFixed(2)}秒 90%=${t90.toFixed(2)}秒`);
  check("加速: 最高速の50%まで1.15秒以内", t50 > 0 && t50 <= 1.15,
    `${t50.toFixed(2)}秒`);
  check("加速: 最高速の90%まで2.6秒以内", t90 > 0 && t90 <= 2.6,
    `${t90.toFixed(2)}秒`);
}

// ----- drift: Shift hold, stability, release boost -----
{
  const s = freshRace("stardust");
  const spot = calmDist(s.track);
  const p = s.player;
  p.dist = spot.dist; p.x = 0; p.speed = R.MAX_SPEED * 0.92;
  let tDrift = -1, tAngle = -1, heldAll = true, minSpeed = Infinity;
  for (let i = 0; i < 150; i++) { // 2.5s hold
    p.dist = spot.dist; p.airT = 0;
    // keep the kart on the road picture: lane pinned,
    // speed free (drift speed holding is what we read)
    p.x = clamp(p.x, -0.9, 0.9);
    R.stepRace(s, { ...IDLE, right: true, drift: true }, DT);
    const t = (i + 1) * DT;
    if (tDrift < 0 && p.drifting) tDrift = t;
    if (tAngle < 0 && p.angle >= 0.4) tAngle = t;
    if (t > 0.2 && !p.drifting) heldAll = false;
    if (t > 0.5) minSpeed = Math.min(minSpeed, p.speed);
  }
  const charge = p.charge, speedBefore = p.speed;
  R.stepRace(s, { ...IDLE, right: true }, DT); // release Shift
  console.log(
    `ドリフト 開始${tDrift.toFixed(3)}秒 滑り角0.4=${tAngle.toFixed(3)}秒 ` +
    `2.5秒保持=${heldAll} 最低速度比${(minSpeed / R.MAX_SPEED).toFixed(2)} ` +
    `充電${charge.toFixed(2)} 解放後ブースト${p.boostT.toFixed(2)}秒 ` +
    `速度${speedBefore.toFixed(0)}→${p.speed.toFixed(0)}`);
  check("ドリフト: Shift+ハンドルで即開始", tDrift > 0 && tDrift <= DT * 1.5,
    `${tDrift.toFixed(3)}秒`);
  check("ドリフト: 滑り角0.4radが0.35秒以内",
    tAngle > 0 && tAngle <= 0.35, `${tAngle.toFixed(3)}秒`);
  check("ドリフト: Shift長押し2.5秒安定して続く", heldAll,
    `最低速度比${(minSpeed / R.MAX_SPEED).toFixed(2)}`);
  check("ドリフト: 離すとミニターボが出る",
    p.boostT > 0 && p.speed > speedBefore,
    `充電${charge.toFixed(2)} ブースト${p.boostT.toFixed(2)}秒`);
}

// ----- ramp -> glide spacing, every course -----
for (const id of TRACK_IDS) {
  const track = R.trackById(id);
  const N = track.segs.length;
  const rows = track.ramps.map((ramp: any) => {
    const gapSegs = ((track.glideFrom - ramp.seg) % N + N) % N;
    const padStartSeg = (R.glidePadEnd(track) - R.GLIDE_PAD_LEN) / R.SEG_LEN;
    let gapToPad = padStartSeg - ramp.seg;
    if (gapToPad < -N / 2) gapToPad += N;
    // flight at top speed, then driving room to the pad
    const flightSegs = (0.82 + 0.38) * R.MAX_SPEED / R.SEG_LEN;
    const afterGlide = ramp.seg - track.glideTo;
    return { seg: ramp.seg, gapSegs, gapToPad, landRoom: gapToPad - flightSegs, afterGlide };
  });
  console.log(
    `ジャンプ台→滑空 ${id} 台${rows.length}基 ` +
    rows.map((r: any) =>
      `台seg${r.seg}:滑空まで${r.gapSegs}seg 着地後走行${r.landRoom.toFixed(1)}seg`).join(" "));
  check(`ジャンプ台の直後に滑空がない ${id}`,
    rows.length >= 3 && rows.every((r: any) => r.gapSegs >= 45),
    rows.map((r: any) => `${r.gapSegs}seg`).join(","));
  check(`着地後に走る区間がある ${id}`,
    rows.every((r: any) => r.landRoom >= 24 || r.gapSegs > N / 2),
    rows.map((r: any) => `${r.landRoom.toFixed(1)}seg`).join(","));
  check(`滑空の出口直後にジャンプ台がない ${id}`,
    rows.every((r: any) => r.afterGlide < 0 || r.afterGlide >= 24),
    rows.map((r: any) => `${r.afterGlide}seg`).join(","));
}

// ----- course-select art data, every course -----
check("コース選択の絵データがある", typeof R.courseCardArt === "function",
  typeof R.courseCardArt);
if (typeof R.courseCardArt === "function") {
  for (const id of TRACK_IDS) {
    const track = R.trackById(id);
    const rich = R.courseCardArt(track, true);
    const light = R.courseCardArt(track, false);
    const kinds = new Set(rich.landmarks.map((l: any) => l.kind));
    console.log(
      `コース絵 ${id} 輪郭${rich.outline.length}点 滑空${rich.glide.length}点 ` +
      `台${rich.ramps.length}基 目印 rich${rich.landmarks.length}個/${kinds.size}種 ` +
      `light${light.landmarks.length}個 山${rich.mountains.length} 水面${rich.waters.length} ` +
      `破線${rich.dashes.length}`);
    check(`コース絵: 形と特徴が読める ${id}`,
      rich.outline.length >= 100 && rich.glide.length >= 10 &&
      rich.ramps.length === track.ramps.length &&
      rich.landmarks.length >= 14 && kinds.size >= 4 &&
      rich.mountains.length >= 2 && rich.waters.length >= 1,
      `目印${rich.landmarks.length}個/${kinds.size}種`);
    check(`コース絵: 最高画質は細部まで・軽い画質は同じ形を軽く ${id}`,
      rich.dashes.length >= 20 &&
      light.landmarks.length >= 5 &&
      light.landmarks.length < rich.landmarks.length &&
      light.outline.length === rich.outline.length &&
      light.glide.length === rich.glide.length,
      `rich目印${rich.landmarks.length} light目印${light.landmarks.length}`);
    check(`コース絵: 近道は描かない ${id}`,
      !("shortcuts" in rich) &&
      rich.landmarks.every((l: any) => l.kind !== "shortcut"),
      "近道の印なし");
  }
}

// ----- driven finish on every course -----
function driveFinish(trackId: string) {
  const s = R.createRace(buildLooks(11), 11, { trackId });
  const total = s.track.len * R.RACE_LAPS;
  let boosts = 0, wasBoost = false, drifts = 0, wasDrift = false;
  for (let i = 0; i < 60 * 300; i++) {
    const p = s.player;
    if (s.phase === "countdown") {
      R.stepRace(s, { ...IDLE, drift: s.countT <= 2.3 }, DT);
      continue;
    }
    if (p.dist >= total || s.phase === "finished")
      return { time: s.time, boosts, drifts, place: R.playerPlace(s) };
    const curveMid = R.curveAt(p.dist + R.PLAYER_Z + 1400, s.track);
    const curveNow = R.curveAt(p.dist + R.PLAYER_Z, s.track);
    // aim at a lane that answers the bend ahead; PD on
    // lateral velocity, drift the hard bends with Shift
    const targetX = clamp(curveMid * 0.16, -0.55, 0.55);
    const wantLat = clamp((targetX - p.x) * 2.2, -1.4, 1.4);
    const steer = p.latVel < wantLat - 0.12 ? 1
      : p.latVel > wantLat + 0.12 ? -1 : 0;
    const wantDrift = Math.abs(curveMid) > 1.7 &&
      Math.sign(curveMid) === (steer || Math.sign(curveMid)) &&
      p.speed > R.MAX_SPEED * 0.55 && !p.gliding;
    const drift = p.drifting
      ? (Math.abs(curveNow) > 0.7 || p.charge < 0.5)
      : wantDrift && steer !== 0;
    R.stepRace(s, {
      left: steer < 0, right: steer > 0, drift,
      brake: false, trick: false,
    }, DT);
    if (p.boostT > 0 && !wasBoost) boosts++;
    wasBoost = p.boostT > 0;
    if (p.drifting && !wasDrift) drifts++;
    wasDrift = p.drifting;
  }
  return { time: -1, boosts, drifts, place: R.playerPlace(s) };
}
for (const id of TRACK_IDS) {
  const r = driveFinish(id);
  const limit = R.raceTimeLimit(R.trackById(id));
  console.log(
    `完走 ${id} ${r.time.toFixed(1)}秒（制限${limit.toFixed(1)}秒） ` +
    `ドリフト${r.drifts}回 ミニターボ等${r.boosts}回 ${r.place}位`);
  check(`実入力でドリフト→ミニターボ→完走 ${id}`,
    r.time > 0 && r.time < limit && r.drifts >= 3 && r.boosts >= 2,
    `${r.time.toFixed(1)}秒 ドリフト${r.drifts}回 ブースト${r.boosts}回`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
