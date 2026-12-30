// カート視点・真っ白背景・相手巨大の検査（2026-12-30
// パケット kart-viewpoint-white）。全5コースの開始位置で
// カメラ距離と高さが前の高く遠い構図の範囲か、空の色が
// 真っ白でないか、2D予備の自車・相手寸法、投影の縦横比が
// 表示比かを確認する。壊した入力（カメラを近づける・空を
// 白にする・バッファ比へ戻す）で赤になる判定を含む。
//   bun sim/kart-viewpoint-white-2026-12-30-sim.ts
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
const race = readFileSync(new URL("../client/src/race.ts", import.meta.url), "utf8");
const race3d = readFileSync(new URL("../client/src/race3d.ts", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

function lookOf(id: string) {
  const sk = G.skinById(id); const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: sk.name, ear: sk.ear, body: sk.body, dark: sk.dark,
    cream: sk.cream, accent: sk.accent, outline: sk.outline, cheek: sk.cheek,
    kart: "#ef5350", kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
const looks = [lookOf("akagitsune"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((s: any) => lookOf(s.id))];

const hexLum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) +
    0.0722 * (n & 255)) / 255;
};
// 前の構図: カメラは1220後方・高さ15.5で、開始位置の
// 水平距離は約30・高さ差約16（実測）。近い・低い構図
// （距離18未満や高さ差8未満）は赤。
const framingOk = (dist: number, height: number) =>
  dist >= 26 && dist <= 34 && height >= 12 && height <= 20;

for (const id of ["stardust", "emerald", "ice", "port", "summit"]) {
  const s = R.createRace(looks, 7, { trackId: id, mode: "gp" });
  const p = s.player;
  const pf = R.frameAt(s.track, p.dist);
  const cf = R.frameAt(s.track, p.dist - 1220);
  const kart = [pf.x + pf.rx * p.x * R.ROAD_HALF, pf.y,
    pf.z + pf.rz * p.x * R.ROAD_HALF];
  const cam = [cf.x + cf.rx * s.cam.x * R.ROAD_HALF, cf.y + 15.5,
    cf.z + cf.rz * s.cam.x * R.ROAD_HALF];
  const dist = Math.hypot(cam[0] - kart[0], cam[2] - kart[2]);
  const height = cam[1] - kart[1];
  check(`framing-${id}`, framingOk(dist, height),
    `距離=${dist.toFixed(1)} 高さ差=${height.toFixed(1)}`);
  // 周回全体でも中心線のカメラ距離が崩れない
  let min = Infinity;
  for (let d = 0; d < s.track.len; d += 20) {
    const a = R.frameAt(s.track, d), b = R.frameAt(s.track, d - 1220);
    min = Math.min(min, Math.hypot(b.x - a.x, b.z - a.z));
  }
  check(`lap-min-${id}`, min >= 26, `最小距離=${min.toFixed(1)}`);
  // 空は真っ白でない（上空2色の明度が白に近くない）
  const sky = s.track.theme.sky;
  check(`sky-not-white-${id}`,
    hexLum(sky[0]) < 0.75 && hexLum(sky[1]) < 0.85,
    `空=${sky[0]}/${sky[1]} 明度=${hexLum(sky[0]).toFixed(2)}/${hexLum(sky[1]).toFixed(2)}`);
}

// 投影の縦横比は表示比（バッファ比で巨大化しない）
check("aspect-from-client",
  race3d.includes("canvas.clientWidth / canvas.clientHeight"));
// カメラ定数は前の構図のまま（新しい構図にしない）
check("camera-constants",
  race3d.includes("p.dist - 1220") && race3d.includes("cf.y + 15.5")
  && race3d.includes("0.187 * lookHd"));
// 2D予備: 空はコース色・自車13%・相手は自車同等・地平線0.40
check("fallback-sky", race.includes("ctx.fillStyle = theme.sky[1];")
  && !/if \(perf\) \{\s*ctx\.fillStyle = "#ffffff"/.test(race));
check("fallback-sizes", race.includes("viewW * 0.13, 110")
  && race.includes("scale * 300 * viewW")
  && race.includes("viewH * (0.40 + s.cam.pitch)"));

// 壊した入力で赤: カメラを近づける（距離15・高さ差6）、
// 空を白にする、バッファ比だけの投影
check("broken-near-camera-red", !framingOk(15, 6),
  "距離15・高さ差6では赤になる");
check("broken-white-sky-red", !(hexLum("#ffffff") < 0.75),
  "白い空では赤になる");
const kartFrac = (aspect: number) => {
  const fov = Math.max(62, Math.min(78,
    64 + (aspect < 1 ? (1 - aspect) * 18 : 0)));
  return 1 / (Math.tan((fov * Math.PI) / 360) * aspect);
};
check("broken-buffer-aspect-red",
  kartFrac(390 / 844) > kartFrac(1440 / 900) * 2,
  `縦バッファ比の自車占有は表示比の${(kartFrac(390 / 844) / kartFrac(1440 / 900)).toFixed(1)}倍で赤になる`);

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
