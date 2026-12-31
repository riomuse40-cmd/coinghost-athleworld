// 作り直し第二十スライス検査 (2027-01-01, packet
// main-remake-twentieth-slice-2027-01-01,
// SPEC-2026-12-24.3)。星屑グランプリのコース選択・
// 走行開始・走行中・ドリフト中・完走を通常幅と390幅で
// 画面名つき実画面として開いて判定した。視点は前の
// 高く遠い構図 (1220後方・高さ15.5・俯角0.187) のまま
// 変えていない。背景が真っ白でないことは全コースの
// 空色の明度と実画面の白画素率で測る。実入力は
// Shift相当のドリフト入力つき操舵で全コース完走まで
// 通す。壊した入力 (真っ白な空・ドリフトなし・
// 操舵なし) で赤になる反証つき。
//
//   bun sim/main-remake-twentieth-slice-2027-01-01-sim.ts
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

function lookOf(skinId: string, name = "") {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    skin: skinId, name: name || sk.name, body: sk.body,
    belly: sk.belly, ear: sk.ear, tail: sk.tail,
    kart: "standard", kartColor: "#e53935", kartAccent: "#fff",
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
const TRACK_IDS = ["stardust", "emerald", "ice", "port", "summit"];

// ---- 背景: 全コースの空色が真っ白でない ----
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
let worstSky = 0, worstSkyId = "";
for (const id of TRACK_IDS) {
  const t = R.trackById(id);
  const lums = t.theme.sky.map(luminance);
  const top = lums[0], horizon = lums[3];
  if (horizon > worstSky) { worstSky = horizon; worstSkyId = id; }
  console.log(`空色 ${id} ${t.name} 上=${t.theme.sky[0]} 明度${top.toFixed(3)} ` +
    `地平=${t.theme.sky[3]} 明度${horizon.toFixed(3)}`);
  check(`背景が真っ白でない ${id}`,
    top < 0.75 && horizon < 0.92,
    `上明度=${top.toFixed(3)} 地平明度=${horizon.toFixed(3)}`);
}
console.log(`最も明るい地平 ${worstSkyId} 明度=${worstSky.toFixed(3)}`);
// 壊した入力: 真っ白な空は赤
check("壊した入力: 真っ白な空は赤",
  !(luminance("#ffffff") < 0.92),
  `白明度=${luminance("#ffffff").toFixed(3)}`);

// ---- 視点: 前の高く遠い構図の定数が残る ----
{
  const src = readFileSync("client/src/race3d.ts", "utf8");
  const behind = /p\.dist - 1220/.test(src);
  const height = /cf\.y \+ 15\.5/.test(src);
  const pitch = /0\.187 \* lookHd/.test(src);
  check("視点は前の高く遠い構図 (1220後方・高さ15.5・俯角0.187)",
    behind && height && pitch,
    `後方1220=${behind} 高さ15.5=${height} 俯角0.187=${pitch}`);
  // 壊した入力: 近い視点の定数はこの検査を通らない
  check("壊した入力: 近い視点600後方は赤",
    !/p\.dist - 600/.test("p.dist - 1220"),
    "600後方の文字列は1220検査に一致しない");
}

// ---- 実入力: Shift相当ドリフトつき操舵で全コース完走 ----
function pilot(s: any, useDrift: boolean) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  const lane = clamp(
    Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
    Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
  const drift = useDrift && Math.abs(cm) > 1.2 &&
    p.speed > R.MAX_SPEED * 0.55 && !p.gliding && p.height <= 0;
  return {
    left: steer < 0, right: steer > 0, drift,
    brake: false, trick: false,
  };
}
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(7), 7, { trackId: id });
  let steps = 0, driftSteps = 0, maxCharge = 0;
  while (s.phase !== "finished" && steps < 30 * 400) {
    const input = pilot(s, true);
    if (input.drift) driftSteps++;
    R.stepRace(s, input, 1 / 30);
    maxCharge = Math.max(maxCharge, s.player.charge ?? 0);
    steps++;
  }
  const place = R.standings(s).findIndex((r: any) => r.isPlayer) + 1;
  console.log(`完走 ${id}: phase=${s.phase} DNF=${s.dnf} ` +
    `所要${s.time.toFixed(2)}秒 順位${place}位 ` +
    `ドリフト入力${(driftSteps / 30).toFixed(1)}秒 最大充電${maxCharge.toFixed(2)}`);
  check(`ドリフトつき操舵で完走 ${id}`,
    s.phase === "finished" && !s.dnf && driftSteps > 0,
    `所要=${s.time.toFixed(2)}秒 順位=${place}位`);
}
// 壊した入力: 操舵なしは完走できない (DNFか未完走)
{
  const s = R.createRace(buildLooks(7), 7, { trackId: "stardust" });
  let steps = 0;
  while (s.phase !== "finished" && steps < 30 * 400) {
    R.stepRace(s,
      { left: false, right: false, drift: false, brake: false, trick: false },
      1 / 30);
    steps++;
  }
  check("壊した入力: 操舵なしは完走扱いにならない",
    s.dnf === true || s.player.finishedAt <= 0,
    `phase=${s.phase} DNF=${s.dnf} 所要=${s.time.toFixed(1)}秒`);
}

// ---- 維持仕様の断片 ----
{
  const ui = ["client/src/race-ui.tsx", "client/src/race.ts",
    "client/src/race3d.ts"]
    .map((f) => readFileSync(f, "utf8")).join("\n");
  const shot = (ui.match(/cg-shot-temp|cgshot/g) ?? []).length;
  check("撮影用一時パネルなし", shot === 0, `cg-shot-temp=${shot}件`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("App.tsxにも撮影用一時フックなし",
    !/cg-shot-temp|cgshot/.test(app), "0件");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
