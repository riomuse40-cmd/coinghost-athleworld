// Kart triple check (packet kart-triple-check-2026-12-27;
// user 2026-12-27: 失点は自分とAI3重で見つけて直す).
// Every course is driven to the finish with held inputs
// (steer + Shift drift + release) and judged on numbers:
// finish time, drifts, mini-turbos, off-road time, the
// longest dull straight, height range. Sparks, fixed
// quality, background colour/detail, pause/restart and
// the garage structure are checked directly. Broken
// inputs (spark coverage over a tenth of the screen, a
// quality scale that drops under slow frames, a dull
// course) must turn the judges red.
//
//   bun sim/kart-triple-check-2026-12-27-sim.ts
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
const R3: any = await import("../client/src/race3d.ts");
const fs = await import("node:fs");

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

// ----- fun judge (broken inputs must fail it) -----
interface DriveMetrics {
  time: number; limit: number; drifts: number; boosts: number;
  grassSec: number; maxStraightSegs: number; heightRange: number;
  hardSegs: number;
}
const funOk = (m: DriveMetrics) =>
  m.time > 0 && m.time < m.limit && m.drifts >= 15 &&
  m.boosts >= 12 && m.grassSec <= 2 &&
  m.maxStraightSegs <= 48 && m.heightRange >= 12 &&
  m.hardSegs >= 25;
check("壊した入力: ドリフトの少ない単調なコースは赤",
  !funOk({ time: 98, limit: 132, drifts: 11, boosts: 12,
    grassSec: 0, maxStraightSegs: 47, heightRange: 8, hardSegs: 26 }),
  "是正前の夕焼け港町の実測値");
check("壊した入力: 長い直線だけのコースは赤",
  !funOk({ time: 90, limit: 140, drifts: 30, boosts: 25,
    grassSec: 0, maxStraightSegs: 90, heightRange: 20, hardSegs: 40 }),
  "直線90区間");

function driveFinish(trackId: string): DriveMetrics & {
  place: number; dirtSec: number; maxAbsX: number;
  coinsMax: number; miniTurbos: number; otherBoosts: number;
  lapStdDev: number;
} {
  const track = R.trackById(trackId);
  let straight = 0, maxStraight = 0, hard = 0;
  for (const sg of track.segs) {
    if (Math.abs(sg.curve) < 0.5) {
      straight++; maxStraight = Math.max(maxStraight, straight);
    } else straight = 0;
    if (Math.abs(sg.curve) >= 2.5) hard++;
  }
  const ys = track.path.map((p: any) => p.y);
  const s = R.createRace(buildLooks(11), 11, { trackId });
  const total = track.len * R.RACE_LAPS;
  let boosts = 0, wasBoost = false, drifts = 0, wasDrift = false;
  let grassSec = 0, dirtSec = 0, maxAbsX = 0, coinsMax = 0;
  let miniTurbos = 0, otherBoosts = 0;
  for (let i = 0; i < 60 * 300; i++) {
    const p = s.player;
    if (s.phase === "countdown") {
      R.stepRace(s, { ...IDLE, drift: s.countT <= 2.3 }, DT);
      continue;
    }
    if (p.dist >= total || s.phase === "finished") break;
    const curveMid = R.curveAt(p.dist + R.PLAYER_Z + 1400, s.track);
    const curveNow = R.curveAt(p.dist + R.PLAYER_Z, s.track);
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
    if (p.boostT > 0 && !wasBoost) {
      boosts++;
      // ミニターボ（段階つき）と、スタートダッシュ・
      // ジャンプ台の技などの段階なしブーストを分ける
      if (p.boostTier > 0) miniTurbos++; else otherBoosts++;
    }
    coinsMax = Math.max(coinsMax, p.coins);
    wasBoost = p.boostT > 0;
    if (p.drifting && !wasDrift) drifts++;
    wasDrift = p.drifting;
    if (p.surface === 1) dirtSec += DT;
    if (p.surface === 2) grassSec += DT;
    maxAbsX = Math.max(maxAbsX, Math.abs(p.x));
  }
  return {
    time: s.time, limit: R.raceTimeLimit(track), drifts, boosts,
    grassSec, maxStraightSegs: maxStraight,
    heightRange: Math.max(...ys) - Math.min(...ys),
    hardSegs: hard, place: R.playerPlace(s), dirtSec, maxAbsX,
    coinsMax, miniTurbos, otherBoosts,
    lapStdDev: (() => {
      const lt = s.lapTimes as number[];
      if (lt.length < 2) return 0;
      const mean = lt.reduce((a, b) => a + b, 0) / lt.length;
      return Math.sqrt(
        lt.reduce((a, b) => a + (b - mean) ** 2, 0) / lt.length);
    })(),
  };
}
for (const id of TRACK_IDS) {
  const m = driveFinish(id);
  console.log(
    `完走 ${id} ${m.time.toFixed(1)}秒（制限${m.limit.toFixed(1)}秒） ` +
    `${m.place}位 ドリフト${m.drifts}回 ミニターボ等${m.boosts}回 ` +
    `ダート${m.dirtSec.toFixed(1)}秒 草地${m.grassSec.toFixed(1)}秒 ` +
    `最長直線${m.maxStraightSegs}区間 高低差${m.heightRange.toFixed(1)} ` +
    `急カーブ${m.hardSegs}区間 コイン最大${m.coinsMax}枚 ` +
    `ミニターボ${m.miniTurbos}回 他ブースト${m.otherBoosts}回 ` +
    `ラップばらつき${m.lapStdDev.toFixed(2)}秒`);
  check(`実入力完走と面白さの根拠 ${id}`, funOk(m),
    `${m.time.toFixed(1)}秒 ドリフト${m.drifts}回`);
  check(`レースコインが集まり最高速に効く ${id}`,
    m.coinsMax >= 5 && m.miniTurbos >= 10,
    `コイン最大${m.coinsMax}枚 ミニターボ${m.miniTurbos}回`);
}

check("レースコイン1枚で最高速+1%・10枚で+10%",
  R.coinBoost(0) === 1 && Math.abs(R.coinBoost(1) - 1.01) < 1e-9 &&
  Math.abs(R.coinBoost(10) - 1.1) < 1e-9 &&
  Math.abs(R.coinBoost(99) - 1.1) < 1e-9,
  `0枚${R.coinBoost(0)} 1枚${R.coinBoost(1)} 10枚${R.coinBoost(10)}`);

// ----- sparks: readable at the tyre, never fill the screen -----
const sparkOk = (coverage: number, rearHalfAngleDeg: number) =>
  coverage <= 0.1 && rearHalfAngleDeg <= 30;
check("壊した入力: 火花占有率が画面の1割超は赤",
  !sparkOk(0.24, 26) && !sparkOk(0.03, 80), "占有率24%・前方へ飛ぶ火花");
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目の占有率と飛ぶ向き`,
    sparkOk(plan.coverageFrac, plan.rearHalfAngleDeg),
    `占有率${(plan.coverageFrac * 100).toFixed(1)}% 後方±${plan.rearHalfAngleDeg.toFixed(0)}度`);
}
{
  // velocity never has a forward component, any randoms
  let forward = 0;
  for (let i = 0; i < 500; i++) {
    const a = (i / 500) * Math.PI * 2;
    const tx = Math.sin(a), tz = Math.cos(a);
    const [vx, , vz] = R.driftSparkVelocity(
      tx, tz, tz, -tx, i % 2 ? 1 : -1, 1 + (i % 3),
      ((i * 37) % 100) / 100, ((i * 53) % 100) / 100,
      ((i * 71) % 100) / 100);
    if (vx * tx + vz * tz >= 0) forward++;
  }
  check("火花は前へ飛ばない（道を隠さない）", forward === 0,
    `前方成分あり${forward}/500`);
}

// ----- quality: 4K selectable, never coarsens while driving -----
check("画質設定に最高（4K）がある",
  R.KART_QUALITY_OPTIONS.some((q: any) => q.id === "max4k"),
  R.KART_QUALITY_OPTIONS.map((q: any) => q.name).join("・"));
const qualityOk = (startScale: number, endScale: number,
  detailDropped: boolean) =>
  endScale === startScale && !detailDropped;
check("壊した入力: 走行中に解像度が落ちる画質は赤",
  !qualityOk(2.53, 0.3, true), "倍率2.53→0.30・描き込み低下");
{
  const plan = R.kartRenderPlan("max4k", "pretty", 1440, 900, 1, false);
  let st = {
    renderScale: R.kartInitialScale("max4k", plan, 1440, 900),
    emergencyFactor: 1, slowFrames: 0, fastT: 0, detailDropped: false,
  };
  const start = st.renderScale;
  for (let i = 0; i < 60 * 120; i++)
    st = R.kartScaleStep("max4k", plan.scale, st, 0.2);
  check("最高（4K）は重いフレームが続いても粗くならない",
    qualityOk(start, st.renderScale, st.detailDropped) &&
    plan.width * plan.height >= 3840 * 2160 * 0.95 &&
    !plan.adaptive,
    `${plan.width}x${plan.height} 倍率${start.toFixed(2)}→${st.renderScale.toFixed(2)}`);
}

// ----- background: detail, snow, per-course colours -----
const hexRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const countColor = (data: number[], hex: string, tol = 0.02) => {
  const [r, g, b] = hexRgb(hex);
  let n = 0;
  for (let i = 0; i < data.length; i += 10)
    if (Math.abs((data[i + 6] as number) - r) < tol &&
        Math.abs((data[i + 7] as number) - g) < tol &&
        Math.abs((data[i + 8] as number) - b) < tol) n++;
  return n;
};
const snowVerts = (data: number[]) => {
  let n = 0;
  for (let i = 0; i < data.length; i += 10) {
    const r = data[i + 6] as number, g = data[i + 7] as number,
      b = data[i + 8] as number;
    if (r > 0.82 && g > 0.86 && b > 0.9) n++;
  }
  return n;
};
for (const id of TRACK_IDS) {
  const track = R.trackById(id);
  const w2 = R3.buildWorld(track, 2);
  const w3 = R3.buildWorld(track, 3);
  const far2 = w2.far.data.length / 10, far3 = w3.far.data.length / 10;
  const snow = snowVerts(w3.far.data);
  console.log(
    `背景 ${id} 遠景頂点 普通${Math.round(far2)} 最高${Math.round(far3)} ` +
    `雪色の頂点${snow}`);
  check(`最高画質の遠景は普通より描き込む ${id}`, far3 > far2 * 4,
    `普通${Math.round(far2)}→最高${Math.round(far3)}`);
  check(`山の雪が読める量ある ${id}`, snow >= (id === "port" ? 200 : 300), `雪色頂点${snow}`);
  const chunkData = w3.chunks.flatMap((c: any) => c.geo.data);
  if (id === "ice" || id === "summit") {
    check(`路肩と区画がコースの色 ${id}`,
      countColor(chunkData, "#9a7b5f") === 0 &&
      countColor(w3.far.data, "#c2ab7d") === 0,
      "茶色い土と麦色の区画なし");
  }
  if (id === "ice")
    check("雪原の路肩は踏み固めた雪の色",
      countColor(chunkData, "#b7c9d6") > 100,
      `雪色路肩頂点${countColor(chunkData, "#b7c9d6")}`);
  // course-select art: rich scene, one sun, no shortcut marks
  const rich = R.courseCardArt(track, true);
  const light = R.courseCardArt(track, false);
  check(`コース選択の絵 ${id}`,
    rich.outline.length === track.segs.length &&
    rich.landmarks.length > light.landmarks.length &&
    rich.mountains.length > light.mountains.length &&
    rich.sun.r > 0 && rich.ramps.length === track.ramps.length,
    `輪郭${rich.outline.length}点 景物${rich.landmarks.length}件`);
}

// ----- pause / restart / reward loop -----
{
  const s = R.createRace(buildLooks(5), 5, { trackId: "port" });
  s.phase = "racing";
  for (let i = 0; i < 120; i++) R.stepRace(s, IDLE, DT);
  const t0 = s.time, d0 = s.player.dist;
  R.setRacePaused(s, true);
  for (let i = 0; i < 120; i++)
    R.stepRace(s, { ...IDLE, right: true, drift: true }, DT);
  check("一時停止中は時間も位置も動かない",
    s.time === t0 && s.player.dist === d0,
    `時間${t0.toFixed(2)}秒のまま`);
  R.setRacePaused(s, false);
  R.stepRace(s, IDLE, DT);
  check("再開で続きから動く", s.time > t0, `${s.time.toFixed(2)}秒`);
  const again = R.restartRace(s);
  check("最初からやり直すは同じコースで初期状態",
    again.trackId === "port" && again.player.dist < s.player.dist &&
    again.phase === "countdown", again.phase);
  check("報酬は順位で減り最下位でも出る",
    R.raceReward(1, 0) > R.raceReward(8, 0) && R.raceReward(8, 0) > 0,
    `1位${R.raceReward(1, 0)}枚 8位${R.raceReward(8, 0)}枚`);
}

// ----- garage structure (structural waste removed) -----
{
  const ui = fs.readFileSync(
    new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
  const taPanelAt = ui.indexOf("タイムアタック・オンラインランキング");
  const taGateAt = ui.lastIndexOf('{mode === "ta" && (', taPanelAt);
  check("グランプリ選択時はタイムアタック順位表を出さない",
    taGateAt > 0 && taPanelAt - taGateAt < 400,
    "順位表はタイムアタック選択時だけ");
  check("遊び方の長文は開閉式で開始操作を押し下げない",
    ui.includes("<details") && ui.includes("遊び方（ドリフト・滑空・コイン・ジャンプ台）"),
    "summaryで開く");
  check("開始ボタンのそばに現在のカート画質が見える",
    ui.includes("カートの画質：") &&
    ui.includes("KART_QUALITY_OPTIONS.find"),
    "画質名を表示");
  check("一時停止に画質・音量・再開・やり直し・選択へ戻るがある",
    ui.includes('aria-label="カートの画質"') &&
    ui.includes('aria-label="音量を上げる"') &&
    ui.includes("最初からやり直す") &&
    ui.includes("コース選択へ戻る"),
    "一時停止画面の操作");
  const r3 = fs.readFileSync(
    new URL("../client/src/race3d.ts", import.meta.url), "utf8");
  check("雲の色は空に合わせる（夜に真っ白な雲を出さない）",
    r3.includes("cloudTop") && r3.includes("skyLuma"),
    "空の明るさで雲色を決める");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
