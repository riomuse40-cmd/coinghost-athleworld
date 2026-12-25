// カート最高（4K）の火花と画質維持
// (packet kart-4k-spark-quality-2026-12-26,
// SPEC-2026-12-24.2): 2026-12-26 00:31-00:33判定——
// MTなどの火花が画面いっぱいに広がって前が見えず
// （青い画面は空ではなく火花）、画質が悪く、一定時間で
// モザイク状に粗くなる。是正前実測: 火花はフレーム単位
// 発生で3段目60fpsでも同時228粒、点の直径上限90画素が
// 描画先と無関係で、カメラ接近時（depth6）の占有率は
// 3840x2160でも17.5%、960x540では280%。最高（4K）は
// 開始抑制1920x1080相当から25fpsでは永遠に上がらず、
// 重い区間では576x324・詳細低下まで落ちて戻らなかった。
// 是正後: 火花はタイヤの横と後ろだけ（後方±30度以内）、
// 占有率5%以下、前方を塞ぐ火花0件。最高（4K）は長時間
// 経過後も内部解像度・描き込み段階が下がらない。
// ドリフト・加速の手触り数値、コース形状、本編描画、
// セーブキーは不変。軽量側は重くしない。
//
//   bun sim/kart-4k-spark-quality-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const raceSrc = readFileSync("client/src/race.ts", "utf8");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");

// ---------- 火花の描画計画（実数値） ----------
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目の占有率が5%以下`,
    plan.coverageFrac <= 0.05,
    `alive=${plan.maxAlive.toFixed(1)} coverage=${(plan.coverageFrac * 100).toFixed(2)}%`);
  check(`火花${tier}段目の直径上限は短辺の3%以下`,
    plan.maxDiamFrac <= 0.03, String(plan.maxDiamFrac));
  check(`火花${tier}段目の方向は後方±30度以内`,
    plan.rearHalfAngleDeg <= 30,
    `${plan.rearHalfAngleDeg.toFixed(1)}deg`);
  // 発生は秒単位: 120fpsでも同時数は増えない
  const p120 = R.driftSparkPlan(tier);
  check(`火花${tier}段目は高fpsでも同時数が増えない`,
    p120.maxAlive === plan.maxAlive &&
    plan.ratePerSec === 2 * R.driftSparkStyle(tier).count *
      R.DRIFT_SPARK_SPAWN_P * 60,
    `rate=${plan.ratePerSec}/s`);
}

// 速度の実数値: 前方成分なし・後方±30度以内・上向き小
{
  let forward = 0, overAngle = 0, maxUp = 0, maxAngle = 0;
  const N = 60000;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const tx = Math.cos(a), tz = Math.sin(a);
    const rx = -tz, rz = tx;
    const side = i % 2 === 0 ? -1 : 1;
    const tier = 1 + (i % 3);
    const v = R.driftSparkVelocity(tx, tz, rx, rz, side, tier,
      Math.random(), Math.random(), Math.random());
    const along = v[0] * tx + v[2] * tz; // 正=前方
    const lat = v[0] * rx + v[2] * rz;
    if (along >= 0) forward++;
    const ang = Math.atan2(Math.abs(lat), -along) * 180 / Math.PI;
    if (ang > 30) overAngle++;
    if (ang > maxAngle) maxAngle = ang;
    if (v[1] > maxUp) maxUp = v[1];
    // 横成分は自分の側だけ（反対側へ回り込まない）
    if (lat * side < 0) forward++;
  }
  check("前方へ飛ぶ火花は0件", forward === 0, `${forward}/${N}`);
  check("後方±30度を越える火花は0件", overAngle === 0,
    `max=${maxAngle.toFixed(1)}deg`);
  check("火花の上向き速度は視界中央へ上がらない範囲",
    maxUp <= 2.4, `maxUp=${maxUp.toFixed(2)}`);
}

// 描画側が計画どおりであること
{
  check("3D火花は計画の速度と秒単位発生を使う",
    race3dSrc.includes("driftSparkVelocity(pf.tx, pf.tz") &&
    race3dSrc.includes("DRIFT_SPARK_SPAWN_P * dt * 60") &&
    !race3dSrc.includes("Math.random() < 0.95)\n                this.spawn(rear(player, side)"),
    "");
  check("点の直径は短辺割合で上限が付く",
    race3dSrc.includes("uPtMax") &&
    race3dSrc.includes("DRIFT_SPARK_MAX_DIAM_FRAC") &&
    !race3dSrc.includes("clamp(aSize * 340.0"),
    "");
  check("カメラへ近づいた粒は薄れて消える",
    race3dSrc.includes("DRIFT_SPARK_NEAR_FADE") &&
    race3dSrc.includes("nearFade"), "");
  check("2D予備の火花も秒単位発生で小さい",
    raceSrc.includes("DRIFT_SPARK_SPAWN_P * dt * 60"), "");
  check("火花は後輪から出る",
    /const rear = \(r: RacerDraw, side: number\)/.test(race3dSrc) &&
    race3dSrc.includes("this.spawn(rear(player, side)"), "");
}

// ---------- 最高（4K）の解像度・描き込み維持 ----------
{
  const plan = R.kartRenderPlan("max4k", "normal", 1920, 1080, 1, false);
  check("最高は3840x2160相当・自動調整なし・最高詳細",
    Math.abs(plan.width * plan.height - 3840 * 2160) <
      3840 * 2160 * 0.03 &&
    plan.adaptive === false && plan.quality === "pretty",
    `${plan.width}x${plan.height}`);
  check("最高は開始直後から計画どおりの倍率",
    R.kartInitialScale("max4k", plan, 1920, 1080) === plan.scale,
    String(R.kartInitialScale("max4k", plan, 1920, 1080)));
  // 長時間: 重いフレーム・通常・軽いフレームを混ぜて
  // 10分ぶん回しても倍率も詳細も下がらない
  let st = {
    renderScale: plan.scale, emergencyFactor: 1,
    slowFrames: 0, fastT: 0, detailDropped: false,
  };
  let minScale = Infinity, dropped = false;
  const pattern = [0.04, 0.15, 0.08, 0.15, 0.08, 0.15, 0.033, 0.5, 0.016];
  for (let i = 0; i < 60 * 600; i++) {
    st = R.kartScaleStep("max4k", plan.scale, st,
      pattern[i % pattern.length]);
    if (st.renderScale < minScale) minScale = st.renderScale;
    if (st.detailDropped) dropped = true;
  }
  check("最高は10分経過後も内部解像度が下がらない",
    minScale === plan.scale && st.renderScale === plan.scale,
    `min=${minScale} plan=${plan.scale}`);
  check("最高は10分経過後も描き込み段階が下がらない",
    !dropped && st.emergencyFactor === 1, "");
  const phone = R.kartRenderPlan("max4k", "normal", 390, 844, 1, false,
    { maxDim: 4096 });
  check("390幅の最高も自動調整なしで画素数を保つ",
    phone.adaptive === false && phone.quality === "pretty" &&
    phone.width * phone.height > 3840 * 2160 * 0.85,
    `${phone.width}x${phone.height}`);
  // 2026-12-26後続是正: 名前不明をソフトウェア描画と
  // みなして最高の画素数を抑える判定は廃止。名前不明でも
  // 最高は3840x2160相当・詳細最上段を維持する
  // （詳細は kart-4k-renderer-unknown-2026-12-26-sim）。
  check("描画器名が取れない端末でも最高の計画を落とさない",
    R.rendererNameIsSoftware("") === false &&
    !race3dSrc.includes("if (!name) return true;") &&
    R.kartDetailFor("pretty", true, true) === 3, "");
  check("走行画面は最高で段階下げを働かせない",
    raceUiSrc.includes("kartScaleStep(") &&
    raceUiSrc.includes('props.kartQuality === "max4k"') &&
    raceUiSrc.includes("kartInitialScale("), "");
  // 高画質の守りは残る（最高以外を変えない）
  const high = R.kartRenderPlan("high", "normal", 1920, 1080, 1, false);
  let hs = {
    renderScale: R.kartInitialScale("high", high, 1920, 1080),
    emergencyFactor: 1, slowFrames: 0, fastT: 0, detailDropped: false,
  };
  check("高画質は開始抑制のまま",
    hs.renderScale < high.scale, `${hs.renderScale} < ${high.scale}`);
  for (let i = 0; i < 600; i++)
    hs = R.kartScaleStep("high", high.scale, hs, 1 / 60);
  check("高画質はなめらかなら目標まで上がる",
    hs.renderScale === high.scale, String(hs.renderScale));
}

// ---------- 軽量側は重くしない・手触り不変 ----------
{
  const light = R.kartRenderPlan("light", "pretty", 1920, 1080, 1, true);
  check("軽量は全体がきれいMAXでも軽いまま",
    light.quality === "light" &&
    light.width * light.height <= 900_000,
    `${light.width}x${light.height}`);
  const perf = R.kartRenderPlan("follow", "performance", 390, 844, 2, true);
  check("パフォーマンスの画素予算は小さいまま",
    perf.pixelBudget <= 560_000, String(perf.pixelBudget));
  check("溜まり具合の段階境目は従来どおり",
    R.chargeTier(0.44) === 0 && R.chargeTier(0.45) === 1 &&
    R.chargeTier(1.05) === 2 && R.chargeTier(1.9) === 3, "");
  const s1 = R.driftSparkStyle(1), s2 = R.driftSparkStyle(2),
    s3 = R.driftSparkStyle(3);
  check("火花は青→橙→紫で大きく多くなるまま",
    s1.color === "#42a5f5" && s2.color === "#ffa726" &&
    s3.color === "#ba68c8" &&
    s1.size < s2.size && s2.size < s3.size &&
    s1.count < s2.count && s2.count < s3.count, "");
}

finish();
