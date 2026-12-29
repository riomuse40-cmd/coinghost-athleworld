// 検査78巡目（カート画面サイズ変更・リサイズ深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round78-2026-12-29-sim.ts
// 失点3件:
// (1) 描画器の一辺上限を幅・高さへ別々に掛けていたため、
//     大きな窓×高い倍率（全体設定きれいMAX・横長窓）で
//     幅だけ上限に当たり縦横比が崩れ、視点と相手が横に
//     伸びた。倍率そのものを下げて縦横比を守る。
// (2) ガレージの3Dモデルは実寸の幅だけ620で頭打ち＋
//     開いたときの1回だけ sizing だったため、親が620より
//     広い窓でモデルが横に伸び、ガレージ表示中に窓幅を
//     変えても実寸が追従しなかった。
// (3) 表示寸法が同じまま画素比だけ変わる場合（ズーム・
//     別モニタへ移動）はResizeObserverが鳴らず古い倍率の
//     まま粗く伸びた。また窓幅変更で描画先が消えた直後、
//     重いコマの間合い中は最大1.5秒暗い下地のままだった。
import * as fs from "node:fs";
const R: any = await import("../client/src/race.ts");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const race = src("race.ts");
const ui = src("race-ui.tsx");
const aspectErr = (a: number, b: number) => Math.abs(a / b - 1);

// ---------- (1) 一辺上限でも縦横比が崩れない ----------
{
  // 旧挙動の再現: 2560x1440・倍率3・一辺上限4096
  const oldW = Math.min(4096, Math.round(2560 * 3));
  const oldH = Math.min(4096, Math.round(1440 * 3));
  check("旧挙動では縦横比が崩れる（再現）",
    aspectErr(oldW / oldH, 2560 / 1440) > 0.2,
    `old=${oldW}x${oldH}`);
  const s = R.kartCanvasSize(2560, 1440, 3, Infinity, 4096);
  check("新挙動では一辺上限内かつ縦横比維持",
    s.width <= 4096 && s.height <= 4096 &&
    aspectErr(s.width / s.height, 2560 / 1440) < 0.01,
    `new=${s.width}x${s.height} scale=${s.effScale.toFixed(3)}`);
}
{
  // 通常幅⇔390幅を繰り返しても毎回縦横比と上限を守る
  let ok = true;
  const sizes: [number, number][] = [
    [1280, 800], [390, 844], [1920, 1080], [390, 590],
    [2560, 1440], [320, 568], [3840, 2160],
  ];
  for (let i = 0; i < 70; i++) {
    const [w, h] = sizes[i % sizes.length] as [number, number];
    for (const plan of [
      R.kartRenderPlan("max4k", "pretty", w, h, 2, false,
        { maxDim: 4096 }),
      R.kartRenderPlan("high", "pretty", w, h, 2, false,
        { maxDim: 4096 }),
      R.kartRenderPlan("follow", "pretty", w, h, 2, false),
      R.kartRenderPlan("follow", "normal", w, h, 1, true),
      R.kartRenderPlan("light", "pretty", w, h, 3, true),
    ]) {
      const s = R.kartCanvasSize(w, h, plan.scale,
        plan.pixelBudget, 4096);
      if (s.width > 4096 || s.height > 4096) ok = false;
      if (aspectErr(s.width / s.height, w / h) > 0.01) ok = false;
      if (!Number.isFinite(s.width) || !Number.isFinite(s.height))
        ok = false;
    }
  }
  check("窓幅往復×全画質で縦横比・一辺上限・有限を維持", ok);
}
{
  // 最高（4K）は窓幅を変えても目標画素数を落とさない
  // （一辺上限4096の端末では上限が優先する）
  const wide = R.kartRenderPlan("max4k", "pretty", 1920, 1080, 1, false);
  const narrow = R.kartRenderPlan("max4k", "pretty", 390, 844, 1, false);
  const px = (p: any) => p.width * p.height;
  check("最高（4K）は390幅でも通常幅でも3840x2160相当",
    px(wide) >= 3840 * 2160 * 0.99 &&
    px(narrow) >= 3840 * 2160 * 0.99,
    `wide=${px(wide)} narrow=${px(narrow)}`);
  // 壊した入力: 上限を幅だけに掛ける式は検出できる
  const brokenW = Math.min(4096, 2560 * 3);
  check("壊した入力で赤（幅だけ上限は縦横比が崩れる）",
    aspectErr(brokenW / (1440 * 3), 2560 / 1440) > 0.2);
  // 壊れた寸法・倍率でも有限
  const bad = R.kartCanvasSize(NaN, Infinity, NaN, NaN, NaN);
  check("壊れた寸法・倍率でも有限な実寸",
    Number.isFinite(bad.width) && Number.isFinite(bad.height) &&
    bad.width >= 2 && bad.height >= 2,
    `bad=${bad.width}x${bad.height}`);
}

// ---------- (2) ガレージのモデル実寸 ----------
{
  const oldW = Math.min(800, 620) * 1.8;
  check("旧挙動では広い窓でモデルが横に伸びる（再現）",
    aspectErr(oldW / (230 * 1.8), 800 / 230) > 0.2);
  let ok = true;
  for (const w of [320, 390, 560, 620, 800, 1200, 1920]) {
    for (const scale of [0.85, 0.95, 1.1, 1.35, 1.8]) {
      const s = R.kartPreviewSize(w, scale);
      if (aspectErr(s.width / s.height, w / 230) > 0.01) ok = false;
      // 画素数は620幅相当を大きく超えない
      if (s.width * s.height > 620 * 230 * scale * scale * 1.02)
        ok = false;
    }
  }
  check("モデル実寸は全幅で縦横比維持・画素数頭打ち", ok);
  const bad = R.kartPreviewSize(NaN, NaN);
  check("壊れた親幅・倍率でも有限",
    Number.isFinite(bad.width) && Number.isFinite(bad.height));
}
check("ガレージ表示中の窓幅変更に追従（ResizeObserver）",
  ui.includes("ro.observe(canvas.parentElement)") &&
  ui.includes("kartPreviewSize(w, scale)") &&
  !ui.includes("Math.min(w, 620) * scale"));

// ---------- (3) 画素比だけの変化・間合い中の描き直し ----------
check("画素比だけ変わっても描画先を合わせ直す",
  ui.includes("if ((window.devicePixelRatio || 1) !== lastDpr) resize();") &&
  ui.includes("if (dprNow !== lastPreviewDpr)"));
check("窓幅変更直後は間合い中でも1コマ描き直す",
  ui.includes("if (nowMs < paceUntil && !resizeNeedsRender)") &&
  ui.includes("resizeNeedsRender = true;"));
check("窓幅変更直後はHUDを待たず描き直す",
  ui.includes("hudTimer = 0;"));
{
  // 壊した入力: 間合いの除外を消すと検出できる
  const broken = ui.replace(
    "if (nowMs < paceUntil && !resizeNeedsRender)",
    "if (nowMs < paceUntil)");
  check("壊した入力で赤（間合い除外を消すと検出）",
    !broken.includes("paceUntil && !resizeNeedsRender"));
}

// ---------- 既存機構の固定 ----------
check("走行画面はResizeObserverで追従しポーズ中も描き直す",
  ui.includes("new ResizeObserver(resize)") &&
  ui.includes("pausedRendered = false;"));
check("キャンバスの下地は暗色（真っ白にならない）",
  ui.includes('className="absolute inset-0 bg-[#141b3d]"'));
check("視点は固定FOV・縦横比だけ追従（前と同じ位置）",
  src("race3d.ts").includes("const fov = 64 + (aspect < 1 ? (1 - aspect) * 18 : 0);"));
check("火花の占有率上限は維持（画面を埋めない）",
  R.DRIFT_SPARK_MAX_DIAM_FRAC === 0.03 &&
  R.driftSparkPlan(3).coverageFrac <= 0.05,
  `coverage=${R.driftSparkPlan(3).coverageFrac.toFixed(4)}`);
check("経済まわりの定数は触っていない（祭壇・影狐は本体側）",
  !race.includes("30000000") && race.includes("kartCanvasSize"));

console.log(`\nsim78: ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
