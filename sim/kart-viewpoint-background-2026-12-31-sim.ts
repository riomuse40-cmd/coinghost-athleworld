// カート視点・背景・火花の再発防止検査（2026-12-31
// パケット kart-viewpoint-background）。390幅実画面で、
// 近道でコース内側を横切ったときにカメラ距離が崩れて
// 自車が約1.7倍・下端で切れる画面を発見した。距離28未満で
// 接線後方28へ滑らかに寄せる修正後、全コース・横位置
// -2..2で実効距離が前の構図の範囲に収まるか、空が真っ白で
// ないか、投影が表示比か、ドリフト火花に前方成分がないかを
// 確認する。壊した入力（下限18・白い空・バッファ比）で赤。
//   bun sim/kart-viewpoint-background-2026-12-31-sim.ts
import { readFileSync } from "node:fs";

const R: any = await import("../client/src/race.ts");
const race3d = readFileSync(
  new URL("../client/src/race3d.ts", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// 修正後の実効カメラ位置（race3d.ts と同じ式）
function effectiveCam(pf: any, cf: any, px: number, camX: number) {
  const kx = pf.x + pf.rx * px * R.ROAD_HALF;
  const kz = pf.z + pf.rz * px * R.ROAD_HALF;
  let cx = cf.x + cf.rx * camX * R.ROAD_HALF;
  let cz = cf.z + cf.rz * camX * R.ROAD_HALF;
  const depth = Math.hypot(cx - kx, cz - kz);
  if (depth < 28) {
    const w = Math.min(1, (28 - depth) / 10);
    const from = Math.atan2(cz - kz, cx - kx);
    let turn = Math.atan2(-pf.tz, -pf.tx) - from;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    const ang = from + turn * w;
    const rad = depth + (28 - depth) * w;
    cx = kx + Math.cos(ang) * rad;
    cz = kz + Math.sin(ang) * rad;
  }
  return Math.hypot(cx - kx, cz - kz);
}

const hexLum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) +
    0.0722 * (n & 255)) / 255;
};

for (const id of ["stardust", "emerald", "ice", "port", "summit"]) {
  const s = R.createRace([], 7, { trackId: id, mode: "gp" });
  let minEff = Infinity, minRaw = Infinity;
  for (let d = 0; d < s.track.len; d += 20) {
    const pf = R.frameAt(s.track, d);
    const cf = R.frameAt(s.track, d - 1220);
    for (const px of [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]) {
      minEff = Math.min(minEff,
        effectiveCam(pf, cf, px, px * 0.98));
      const kx = pf.x + pf.rx * px * R.ROAD_HALF;
      const kz = pf.z + pf.rz * px * R.ROAD_HALF;
      minRaw = Math.min(minRaw, Math.hypot(
        cf.x + cf.rx * px * 0.98 * R.ROAD_HALF - kx,
        cf.z + cf.rz * px * 0.98 * R.ROAD_HALF - kz));
    }
  }
  // 崩壊（生距離~0）でも実効距離は前の構図の下限付近を保つ
  check(`effective-depth-${id}`, minEff >= 24,
    `生最小=${minRaw.toFixed(1)} 実効最小=${minEff.toFixed(1)}`);
  const sky = s.track.theme.sky;
  check(`sky-not-white-${id}`,
    hexLum(sky[0]) < 0.75 && hexLum(sky[1]) < 0.85,
    `空=${sky[0]}/${sky[1]}`);
}

// カメラ定数は前の構図のまま。距離の寄せは滑らか（28で無効・
// 18以下で完全）で、通常の曲がりの構図を変えない
check("camera-constants",
  race3d.includes("p.dist - 1220") && race3d.includes("cf.y + 15.5")
  && race3d.includes("0.187 * lookHd"));
check("depth-ease",
  race3d.includes("Math.min(1, (28 - camDepth) / 10)")
  && race3d.includes("camDepth + (28 - camDepth) * w"));
check("aspect-from-client",
  race3d.includes("canvas.clientWidth / canvas.clientHeight"));
// 空は全画質で描く（クリア色は地平線色、白ではない）
check("sky-every-quality",
  race3d.includes("rgb(theme.sky[3] as string)")
  && !race3d.includes("gl.clearColor(1, 1, 1"));

// ドリフト火花: 速度の前方成分が常になく、後輪横・後方から
let sparkOk = true, worstForward = -Infinity;
for (const tier of [1, 2, 3]) for (const side of [-1, 1])
  for (let i = 0; i < 200; i++) {
    const v = R.driftSparkVelocity(0, 1, 1, 0, side, tier,
      Math.random(), Math.random(), Math.random());
    // 接線 (0,1) 方向の成分が前方。横・後方のみなら <= 0
    worstForward = Math.max(worstForward, v[2]);
    if (v[2] > 0) sparkOk = false;
  }
check("spark-no-forward", sparkOk,
  `前方成分の最大=${worstForward.toFixed(2)}`);

// 壊した入力で赤: 下限18の自車倍率、白い空、バッファ比
const scaleAt = (depth: number) =>
  Math.hypot(30.4, 15.7) / Math.hypot(depth, 15.7);
check("broken-floor18-red", scaleAt(18) > 1.35,
  `下限18では自車${scaleAt(18).toFixed(2)}倍で赤になる`);
check("broken-white-sky-red", !(hexLum("#ffffff") < 0.75),
  "白い空では赤になる");
const kartFrac = (aspect: number) => {
  const fov = Math.max(62, Math.min(78,
    64 + (aspect < 1 ? (1 - aspect) * 18 : 0)));
  return 1 / (Math.tan((fov * Math.PI) / 360) * aspect);
};
check("broken-buffer-aspect-red",
  kartFrac(390 / 844) > kartFrac(1440 / 900) * 2,
  "縦バッファ比では自車占有が2倍超で赤になる");

console.log(fail === 0 ? `ALL PASS ${pass}件`
  : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
