// 星屑パット 芝の熱→環境値 (packet play-putt-heat-env-2026-12-25,
// SPEC-2026-12-24.2): the heat stage (0..3) must change the actual
// difficulty values the ball physics uses — slope accel, grain
// accel, wind accel and cup radius — not only the HUD text.
// Every assertion runs the shipped pure env builder in play.ts
// and the shipped puttStep physics in play-ui.tsx with those
// values; no source-string proxy conditions.
//
//   bun sim/play-putt-heat-env-2026-12-25-sim.ts
import * as play from "../client/src/play";
import { GOLF_COURSES, GOLF_EXTRAS, puttStep } from "../client/src/play-ui";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

type HeatEnv = {
  heatStage: number; heatMul: number;
  slopeAcc: number; grainAcc: number;
  windAccX: number; windAccY: number; cupR: number;
};
type HeatEnvFn = (input: {
  heat: number;
  baseSlopeAcc: number; baseGrainAcc: number;
  condSlopeMul: number; condGrainMul: number;
  windAcc: number; windDeg: number; cupBaseR: number;
}) => HeatEnv;
const heatEnv = (play as unknown as Record<string, unknown>)
  .puttHeatEnvValues as HeatEnvFn | undefined;

check("芝の熱から環境値を出す共有実装がある",
  typeof heatEnv === "function",
  `puttHeatEnvValues=${typeof heatEnv}`);

if (heatEnv) {
  // one fixed hole reading: course 9 extras (slope 36, grain 14)
  // under a fixed condition, so only the heat varies
  const base = GOLF_EXTRAS[9]!;
  const input = {
    baseSlopeAcc: base.slopeAcc, baseGrainAcc: base.grainAcc,
    condSlopeMul: 1.1, condGrainMul: 0.9,
    windAcc: 26, windDeg: 45, cupBaseR: 13,
  };
  const envs = [0, 1, 2, 3].map((heat) => heatEnv({ ...input, heat }));
  const windMag = envs.map((e) => Math.hypot(e.windAccX, e.windAccY));
  console.log(
    "表 " + envs.map((e, i) =>
      `段階${i} 傾斜${e.slopeAcc.toFixed(2)} 芝目${e.grainAcc.toFixed(2)} ` +
      `風${(windMag[i] as number).toFixed(2)} カップ径${(e.cupR * 2).toFixed(2)}`,
    ).join(" / "));

  check("段階0〜3で傾斜・芝の目・風が数値で強くなる",
    envs.every((e, i) => e.heatStage === i &&
      near(e.heatMul, 1 + 0.12 * i) &&
      near(e.slopeAcc, base.slopeAcc * 1.1 * (1 + 0.12 * i)) &&
      near(e.grainAcc, base.grainAcc * 0.9 * (1 + 0.12 * i)) &&
      near(windMag[i] as number, 26 * (1 + 0.12 * i)) &&
      (i === 0 ||
        (e.slopeAcc > (envs[i - 1] as HeatEnv).slopeAcc &&
         e.grainAcc > (envs[i - 1] as HeatEnv).grainAcc &&
         (windMag[i] as number) > (windMag[i - 1] as number)))),
    `傾斜${envs.map((e) => e.slopeAcc.toFixed(1)).join("→")} ` +
    `芝目${envs.map((e) => e.grainAcc.toFixed(1)).join("→")} ` +
    `風${windMag.map((w) => w.toFixed(1)).join("→")}`);

  check("段階0〜3でカップが数値で小さくなる",
    envs.every((e, i) =>
      near(e.cupR, 13 * (1 - 0.04 * i)) &&
      (i === 0 || e.cupR < (envs[i - 1] as HeatEnv).cupR)),
    `カップ半径${envs.map((e) => e.cupR.toFixed(2)).join("→")}`);

  check("熱が段階上限を超えても3で止まり、負でも0に戻る",
    heatEnv({ ...input, heat: 9 }).heatStage === 3 &&
    near(heatEnv({ ...input, heat: 9 }).slopeAcc,
      (envs[3] as HeatEnv).slopeAcc) &&
    heatEnv({ ...input, heat: -2 }).heatStage === 0 &&
    near(heatEnv({ ...input, heat: -2 }).cupR,
      (envs[0] as HeatEnv).cupR),
    `heat9→段階${heatEnv({ ...input, heat: 9 }).heatStage} ` +
    `heat-2→段階${heatEnv({ ...input, heat: -2 }).heatStage}`);

  // the values actually move the shipped physics: the same
  // stroke on the same course ends measurably elsewhere at
  // stage 3 than at stage 0, and a dying ball that drops at
  // stage 0's cup radius hangs outside stage 3's smaller cup
  const course = GOLF_COURSES[9]!;
  const mkEnv = (e: HeatEnv) => ({
    courseIdx: 9, course,
    extras: {
      ...base, slopeAcc: e.slopeAcc, grainAcc: e.grainAcc,
    },
    condMul: 1, calmMul: 1, spinMul: 1,
    baseFriction: 150, cupR: e.cupR, captureSpeed: 245,
    windAccX: e.windAccX, windAccY: e.windAccY,
  });
  const roll = (e: HeatEnv) => {
    const b = {
      x: course.ball[0], y: course.ball[1],
      vx: 260, vy: -180, spin: 0, spinT: 0, lipWarned: false,
    };
    for (let i = 0; i < 600; i++) {
      const ev = puttStep(mkEnv(e), b, 1 / 240);
      if (ev === "sunk" || ev === "pond") break;
      if (Math.hypot(b.vx, b.vy) < 8) break;
    }
    return b;
  };
  const end0 = roll(envs[0] as HeatEnv);
  const end3 = roll(envs[3] as HeatEnv);
  const drift = Math.hypot(end3.x - end0.x, end3.y - end0.y);
  check("同じ打球でも段階3の環境では止まる場所が変わる",
    drift > 5,
    `段階0(${end0.x.toFixed(1)},${end0.y.toFixed(1)}) ` +
    `段階3(${end3.x.toFixed(1)},${end3.y.toFixed(1)}) ずれ${drift.toFixed(1)}`);

  const lipDist = ((envs[0] as HeatEnv).cupR +
    (envs[3] as HeatEnv).cupR) / 2;
  const drop = (e: HeatEnv) => {
    const b = {
      x: course.hole[0] + lipDist, y: course.hole[1],
      vx: 0, vy: 0, spin: 0, spinT: 0, lipWarned: false,
    };
    return puttStep(mkEnv(e), b, 1 / 240);
  };
  check("段階0で入る縁の球が段階3の小さいカップでは入らない",
    drop(envs[0] as HeatEnv) === "sunk" &&
    drop(envs[3] as HeatEnv) !== "sunk",
    `縁の距離${lipDist.toFixed(2)} 段階0=${drop(envs[0] as HeatEnv)} ` +
    `段階3=${drop(envs[3] as HeatEnv) || "入らない"}`);

  // payout path untouched by the heat env: same points ceiling
  check("配当側の得点計算は熱の環境値で変わらない",
    [0, 1, 2, 3].every((st) =>
      play.playDepthPoints("golf", 270, st, true).points <= 270) &&
    play.puttShardGain(6, true, 2, 3, 9) === 27,
    `段階3でも1ホール${play.playDepthPoints("golf", 270, 3, true).points}点以下`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
