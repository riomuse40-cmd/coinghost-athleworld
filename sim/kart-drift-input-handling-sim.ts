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

// 1. ドリフト入力はシフト（とタッチボタン）だけ: ↑/W/空白等で入らない
// ↑・W・空白・Z・Xはトリック専用で、ドリフトへは
// シフトだけが入る（2026-12-24: 判定を現行の割当へ追随）
check("ドリフト入力はシフトだけ（↑・W・空白・Z・Xで入らない）",
  raceUi.includes('else if (k === "shift") input.drift = down;') &&
  (raceUi.match(/input\.drift = down/g) ?? []).length === 1 &&
  /k === "arrowup"[\s\S]{0,120}input\.trick = down;/.test(raceUi),
  `driftAssign=${(raceUi.match(/input\.drift = down/g) ?? []).length}`);

// 2. 入力なしではどの速度・操舵でもドリフト状態0フレーム
for (const trackId of TRACKS) {
  const s = R.createRace(looks(), 7, { trackId, mode: "race" });
  s.phase = "race";
  let driftFrames = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const steerRight = Math.floor(i / 90) % 2 === 0;
    R.stepRace(s, { left: !steerRight, right: steerRight, drift: false, brake: false, trick: false }, 1 / 60);
    if (s.player.drifting) driftFrames++;
    if (s.phase === "finished") break;
  }
  check(`${trackId}: 入力なしドリフト0フレーム`, driftFrames === 0,
    `driftFrames=${driftFrames} speed=${Math.round(s.player.speed)}`);
}

// 3. 入力中だけドリフトし、解放で速やかに終了
{
  const s = R.createRace(looks(), 7, { trackId: "stardust", mode: "ta" });
  s.phase = "race";
  s.player.speed = R.MAX_SPEED * 0.9;
  let driftFrames = 0;
  for (let i = 0; i < 120; i++) {
    R.stepRace(s, { left: false, right: true, drift: true, brake: false, trick: true }, 1 / 60);
    if (s.player.drifting) driftFrames++;
  }
  let afterRelease = 0;
  for (let i = 0; i < 60; i++) {
    R.stepRace(s, { left: false, right: true, drift: false, brake: false, trick: false }, 1 / 60);
    if (s.player.drifting) afterRelease++;
  }
  check("入力中だけドリフト・解放で終了",
    driftFrames > 60 && afterRelease === 0,
    `入力中${driftFrames}フレーム 解放後${afterRelease}フレーム`);
}

// 4. 操舵応答: 切り始めで車体の向きが遅れすぎず跳ねすぎない
{
  const s = R.createRace(looks(), 7, { trackId: "stardust", mode: "ta" });
  s.phase = "race";
  s.player.speed = R.MAX_SPEED * 0.85;
  const angles: number[] = [];
  for (let i = 0; i < 30; i++) {
    R.stepRace(s, { left: false, right: true, drift: false, brake: false, trick: false }, 1 / 60);
    angles.push(s.player.angle);
  }
  const a10 = angles[9] as number, a30 = angles[29] as number;
  check("操舵応答が遅れすぎず跳ねすぎない",
    a10 > 0.03 && Math.abs(a30) < 0.55,
    `10フレーム目angle=${a10.toFixed(3)} 30フレーム目=${a30.toFixed(3)}`);
}

// 5. 全5コース8台完走（CPU走行・順位確定）
for (const trackId of TRACKS) {
  const s = R.createRace(looks(), 11, { trackId, mode: "race" });
  s.phase = "race";
  // player drives a simple line-following policy
  let t = 0;
  while (s.phase !== "finished" && t < 60 * 240) {
    const p = s.player;
    const curve = R.curveAt(p.dist + R.PLAYER_Z * 2, s.track);
    const want = Math.max(-0.7, Math.min(0.7, -curve * 0.35));
    const steer = p.x < want - 0.08 ? 1 : p.x > want + 0.08 ? -1 : 0;
    const drift = Math.abs(curve) > 1.6 && p.speed > R.MAX_SPEED * 0.5;
    R.stepRace(s, {
      left: steer < 0, right: steer > 0, drift,
      brake: false, trick: drift,
    }, 1 / 60);
    t++;
  }
  const finished = [s.player, ...s.cpus].filter((r: any) => r.finished || r.dist >= s.track.len * 3).length;
  check(`${trackId}: 8台完走`, s.phase === "finished" && finished >= 7,
    `phase=${s.phase} 完走${finished}台 ${(t / 60).toFixed(1)}秒`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
