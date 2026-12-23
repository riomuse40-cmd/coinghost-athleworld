// 勝手ドリフト解消と操作感 (packet kart-drift-input-handling-2026-12-22)
//   bun sim/kart-drift-input-handling-sim.ts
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
(globalThis as any).localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const raceUi = readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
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
const looks = () => [lookOf("akagitsune", "じぶん"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((sk: any) => lookOf(sk.id))];
const TRACKS = ["stardust", "emerald", "ice", "port", "summit"];

// Shake (2026-12-23 user video): body roll jumped with raw
// steerVis, a constant road bounce oscillated the kart, and
// the camera transmitted every lateral step.
const race3d = readFileSync(new URL("../client/src/race3d.ts", import.meta.url), "utf8");
{
  const s = R.createRace(looks(), 7, { trackId: "stardust", mode: "ta" });
  s.phase = "race"; s.player.speed = R.MAX_SPEED * 0.85;
  let maxSteerDelta = 0, maxRollDelta = 0, maxCamDelta = 0, prevRoll = 0, prevSteer = 0, prevCam = s.cam.x;
  for (let i = 0; i < 60 * 20; i++) {
    const phase = Math.floor(i / 45) % 4;
    R.stepRace(s, { left: phase === 2, right: phase === 0, drift: false, brake: false, trick: false }, 1 / 60);
    const roll = Math.max(-0.22, Math.min(0.22, -s.player.steerVis * 0.05 - s.player.angle * 0.16));
    maxSteerDelta = Math.max(maxSteerDelta, Math.abs(s.player.steerVis - prevSteer));
    maxRollDelta = Math.max(maxRollDelta, Math.abs(roll - prevRoll));
    maxCamDelta = Math.max(maxCamDelta, Math.abs(s.cam.x - prevCam));
    prevSteer = s.player.steerVis; prevRoll = roll; prevCam = s.cam.x;
  }
  check("操舵表示が1ステップで跳ばない", maxSteerDelta <= 0.35, `maxDelta=${maxSteerDelta.toFixed(3)}`);
  check("車体ロールのフレーム間変化が小さい", maxRollDelta <= 0.02, `maxRollDelta=${maxRollDelta.toFixed(4)}rad`);
  check("カメラ横移動のフレーム間変化が小さい", maxCamDelta <= 0.03, `maxCamDelta=${maxCamDelta.toFixed(4)}`);
}
check("路面での常時バウンスなし", !race3d.includes("Math.sin(t * 16)"));
check("CPU車体の常時バウンスなし", !race3d.includes("Math.sin(t * 14 + c.phase)"));
console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
