// カート最高（4K）で描画器名が取れない端末でも解像度を
// 落とさない (packet kart-4k-renderer-unknown-2026-12-26,
// SPEC-2026-12-24.2): 描画器名が空・取得不可の端末を
// ソフトウェア描画と判定して画素数を抑える現行判定は、
// 「最高（4K）では自動で解像度・描き込みを落とさない」
// 必須条件と矛盾する。名前不明はソフトウェア描画では
// なく、明示ソフトウェア描画名でも最高（4K）の計画
// 解像度3840x2160相当と描き込み段階は落とさない
// （固まる端末向けの救済は軽量側設定の役割）。
// 軽量・パフォーマンス・高画質側の画素予算と守り、
// 火花条件（占有率5%以下・前方火花0件）、経済・
// セーブ・価格・報酬・コース・CPU性能は不変。
//
//   bun sim/kart-4k-renderer-unknown-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");

// 描画器名の判定。判定関数が無い間は現行挙動
// （名前不明→ソフトウェア描画扱い）を再現して、
// 是正前FAILの数値をそのまま出す。
const isSoftware = (name: string): boolean =>
  typeof R.rendererNameIsSoftware === "function"
    ? R.rendererNameIsSoftware(name)
    : name === "" ||
      /swiftshader|llvmpipe|software|basic render/i.test(name);
// 描き込み段階。関数が無い間は現行の上限
// （ソフトウェア描画では詳細2まで）を再現する。
const detailFor = (quality: string, software: boolean,
  keepMax: boolean): number =>
  typeof R.kartDetailFor === "function"
    ? R.kartDetailFor(quality, software, keepMax)
    : Math.min(
        quality === "performance" ? 0
        : quality === "light" || quality === "auto" ? 1
        : quality === "pretty" ? 3 : 2,
        software ? 2 : 3);

const TARGET = 3840 * 2160;
const cases: { label: string; name: string; software: boolean }[] = [
  { label: "通常GPU名", name: "ANGLE (NVIDIA GeForce RTX 4070)",
    software: false },
  { label: "名前不明", name: "", software: false },
  { label: "明示ソフトウェア描画",
    name: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))",
    software: true },
];

// ---------- 描画器名3条件×最高（4K）の不変 ----------
for (const c of cases) {
  const software = isSoftware(c.name);
  check(`${c.label}: ソフトウェア描画判定が正しい`,
    software === c.software,
    `name="${c.name}" software=${software}`);
  for (const [w, h] of [[1920, 1080], [390, 590]] as const) {
    const plan = R.kartRenderPlan("max4k", "normal", w, h, 1,
      false, { maxDim: 8192, software });
    const pixels = plan.width * plan.height;
    check(`${c.label} ${w}x${h}: 最高の計画解像度は3840x2160相当`,
      Math.abs(pixels - TARGET) < TARGET * 0.03 &&
      plan.adaptive === false && plan.quality === "pretty",
      `${plan.width}x${plan.height}=${pixels}`);
    check(`${c.label} ${w}x${h}: 開始直後から計画どおりの倍率`,
      R.kartInitialScale("max4k", plan, w, h) === plan.scale,
      `initial=${R.kartInitialScale("max4k", plan, w, h)} plan=${plan.scale}`);
    // 10分経過: 通常・重い・軽いフレームを混ぜて回す
    let st = {
      renderScale: plan.scale, emergencyFactor: 1,
      slowFrames: 0, fastT: 0, detailDropped: false,
    };
    const pattern = [0.04, 0.15, 0.08, 0.15, 0.033, 0.5, 0.016];
    let minScale = Infinity;
    for (let i = 0; i < 60 * 600; i++) {
      st = R.kartScaleStep("max4k", plan.scale, st,
        pattern[i % pattern.length]);
      if (st.renderScale < minScale) minScale = st.renderScale;
    }
    check(`${c.label} ${w}x${h}: 10分経過後も解像度・描き込み不変`,
      minScale === plan.scale && st.renderScale === plan.scale &&
      st.emergencyFactor === 1 && st.detailDropped === false,
      `min=${minScale} plan=${plan.scale} dropped=${st.detailDropped}`);
    // 重い区間: 遅いフレームだけを続ける
    let heavy = {
      renderScale: plan.scale, emergencyFactor: 1,
      slowFrames: 0, fastT: 0, detailDropped: false,
    };
    let heavyMin = Infinity;
    for (let i = 0; i < 60 * 120; i++) {
      heavy = R.kartScaleStep("max4k", plan.scale, heavy, 0.2);
      if (heavy.renderScale < heavyMin)
        heavyMin = heavy.renderScale;
    }
    check(`${c.label} ${w}x${h}: 重い区間後も解像度・描き込み不変`,
      heavyMin === plan.scale &&
      heavy.renderScale === plan.scale &&
      heavy.emergencyFactor === 1 &&
      heavy.detailDropped === false,
      `min=${heavyMin} plan=${plan.scale} dropped=${heavy.detailDropped}`);
  }
  check(`${c.label}: 最高の描き込み段階は最上段のまま`,
    detailFor("pretty", software, true) === 3,
    `detail=${detailFor("pretty", software, true)}`);
  // 縦長390幅・一辺4096上限でも画素数を大きく落とさない
  const phone = R.kartRenderPlan("max4k", "normal", 390, 844, 1,
    false, { maxDim: 4096, software });
  check(`${c.label}: 390x844でも一辺上限内で4K相当に近い`,
    phone.width <= 4096 && phone.height <= 4096 &&
    phone.width * phone.height > TARGET * 0.85,
    `${phone.width}x${phone.height}=${phone.width * phone.height}`);
}

// 名前が取れない形（null・空白）もソフトウェア描画ではない
check("名前null・空白もソフトウェア描画と判定しない",
  typeof R.rendererNameIsSoftware === "function" &&
  R.rendererNameIsSoftware(null) === false &&
  R.rendererNameIsSoftware(undefined) === false &&
  R.rendererNameIsSoftware("   ") === false, "");
check("既知のソフトウェア描画名は判定できるまま",
  isSoftware("llvmpipe (LLVM 17.0)") === true &&
  isSoftware("Microsoft Basic Render Driver") === true &&
  isSoftware("ANGLE (Apple, ANGLE Metal Renderer: Apple M2)") === false,
  "");

// 描画側が同じ判定を使う（名前不明を倒す旧判定が残らない）
check("3D描画は共通の名前判定を使い旧判定が残らない",
  race3dSrc.includes("rendererNameIsSoftware") &&
  !race3dSrc.includes("if (!name) return true;"), "");
check("走行画面は最高の描き込み維持を描画器へ渡す",
  raceUiSrc.includes('props.kartQuality === "max4k"') &&
  race3dSrc.includes("kartDetailFor"), "");

// ---------- 軽量・パフォーマンス・高画質側は不変 ----------
{
  const lightWeak = R.kartRenderPlan("light", "pretty",
    1920, 1080, 1, true, { software: true });
  const lightStrong = R.kartRenderPlan("light", "pretty",
    1920, 1080, 1, false, { software: false });
  check("軽量の画素予算は現行値のまま",
    lightWeak.pixelBudget === 800_000 &&
    lightStrong.pixelBudget === 1_700_000 &&
    lightWeak.quality === "light",
    `weak=${lightWeak.pixelBudget} strong=${lightStrong.pixelBudget}`);
  const perf = R.kartRenderPlan("follow", "performance",
    390, 844, 2, true, { software: true });
  check("パフォーマンスの画素予算は現行値のまま",
    perf.pixelBudget === 560_000 && perf.quality === "performance",
    `budget=${perf.pixelBudget}`);
  const normalWeak = R.kartRenderPlan("normal", "normal",
    1920, 1080, 1, true, { software: false });
  const normalStrong = R.kartRenderPlan("normal", "normal",
    1920, 1080, 1, false, { software: false });
  check("普通の画素予算は現行値のまま",
    normalWeak.pixelBudget === 1_300_000 &&
    normalStrong.pixelBudget === 2_800_000,
    `weak=${normalWeak.pixelBudget} strong=${normalStrong.pixelBudget}`);
  // 高画質の守り: 通常は2560x1440相当、ソフトウェア
  // 描画では固まらない画素数、開始抑制も残る
  const high = R.kartRenderPlan("high", "normal", 1920, 1080, 1,
    false, { maxDim: 8192, software: false });
  check("高画質は2560x1440相当で固定のまま",
    Math.abs(high.width * high.height - 2560 * 1440) <
      2560 * 1440 * 0.03 && high.adaptive === false,
    `${high.width}x${high.height}`);
  const highSoft = R.kartRenderPlan("high", "normal", 1920, 1080,
    1, false, { maxDim: 8192, software: true });
  check("高画質のソフトウェア描画の守りは残る",
    highSoft.width * highSoft.height <= 960 * 540,
    `${highSoft.width}x${highSoft.height}`);
  check("高画質は開始抑制のまま",
    R.kartInitialScale("high", high, 1920, 1080) < high.scale,
    `${R.kartInitialScale("high", high, 1920, 1080)} < ${high.scale}`);
  check("最高以外はソフトウェア描画で詳細上限が残る",
    detailFor("pretty", true, false) === 2 &&
    detailFor("pretty", false, false) === 3 &&
    detailFor("normal", true, false) === 2 &&
    detailFor("light", true, false) === 1 &&
    detailFor("performance", true, false) === 0, "");
}

// ---------- 火花条件の後退なし ----------
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目の占有率が5%以下のまま`,
    plan.coverageFrac <= 0.05,
    `coverage=${(plan.coverageFrac * 100).toFixed(2)}%`);
}
{
  let forward = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const tx = Math.cos(a), tz = Math.sin(a);
    const v = R.driftSparkVelocity(tx, tz, -tz, tx,
      i % 2 === 0 ? -1 : 1, 1 + (i % 3),
      Math.random(), Math.random(), Math.random());
    if (v[0] * tx + v[2] * tz >= 0) forward++;
  }
  check("前方へ飛ぶ火花は0件のまま", forward === 0,
    `${forward}/${N}`);
}

finish();
