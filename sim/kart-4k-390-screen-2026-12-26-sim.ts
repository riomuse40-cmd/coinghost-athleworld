// カート最高画質と390幅レース画面の実画面確認と是正
// (packet kart-4k-390-screen-2026-12-26,
// SPEC-2026-12-24.2)。
// 是正前実測: 最高（4K）への切替で主スレッドが30秒超
// 返らなかった。単体計測（ソフトウェア描画・3643x2277・
// 描き込み段階3）では1コマ4790〜5220ミリ秒で、ポーズ中は
// 250ミリ秒間隔で描き直そうとして背中合わせに描き続け、
// 走行中も描き終わるそばから次を描くため、入力と表示の
// 合成が割り込めなかった。
// 是正: ポーズ中の止まった画面は1回だけ描く。走行中は
// 重いコマ（250ミリ秒超）の後だけ重さに比例した間合い
// （上限1500ミリ秒）を空ける。120ミリ秒固定では走行中
// の撮影がまだ30秒返らなかったため、判定に表示間隔も
// 使う形にした。画素ごとの pow と重複した normalize を等価な
// 掛け算・再利用に置き換え、1コマ3203〜3418ミリ秒まで
// 軽くした。最高（4K）の解像度・描き込み段階3・火花・
// 太陽1つ・軽量側頂点数・ドリフト物理は不変。
//
//   bun sim/kart-4k-390-screen-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { check, finish, G } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const R3: any = await import("../client/src/race3d.ts");
const raceSrc = readFileSync("client/src/race.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");

// 間合い: 通常のコマでは0（速い端末は無変更）、
// 重いコマの後だけ短く空ける
check("通常のコマ（16ミリ秒）の後は間合い0",
  R.kartRenderPaceWaitMs(16) === 0, `${R.kartRenderPaceWaitMs(16)}`);
check("250ミリ秒ちょうどでは間合い0",
  R.kartRenderPaceWaitMs(250) === 0, `${R.kartRenderPaceWaitMs(250)}`);
check("重いコマ（1000ミリ秒）の後は350ミリ秒空ける",
  R.kartRenderPaceWaitMs(1000) === 350,
  `${R.kartRenderPaceWaitMs(1000)}`);
check("重いコマ（5000ミリ秒）の後は上限1500ミリ秒空ける",
  R.kartRenderPaceWaitMs(5000) === 1500,
  `${R.kartRenderPaceWaitMs(5000)}`);
check("走行ループが間合いを使う",
  raceUiSrc.includes("kartRenderPaceWaitMs(heavyMs)") &&
  raceUiSrc.includes(
    "const heavyMs = Math.max(lastFrameCostMs, rawDt * 1000);") &&
  raceUiSrc.includes("heavyMs > 250 && paceArmed && nowMs >= paceUntil") &&
  raceUiSrc.includes("paceUntil = nowMs + kartRenderPaceWaitMs(heavyMs);") &&
  raceUiSrc.includes("paceArmed = true;") &&
  raceUiSrc.includes("lastFrameCostMs = lastRenderEndAt - frameStartAt"),
  "pace wired");

// ポーズ中は止まった画面を1回だけ描く（繰り返し描かない）
check("ポーズ中は1回だけ描く",
  raceUiSrc.includes("if (pausedRendered) return;") &&
  raceUiSrc.includes("pausedRendered = true;") &&
  !raceUiSrc.includes("lastPausedRender"),
  "paused once");
check("窓の大きさ変更と走行再開で描き直せる",
  (raceUiSrc.match(/pausedRendered = false;/g) ?? []).length >= 2,
  `resets=${(raceUiSrc.match(/pausedRendered = false;/g) ?? []).length}`);

// 画素ごとの pow は残っていない（等価な掛け算に置換済み）
const frag = race3dSrc.slice(race3dSrc.indexOf("const FRAG"),
  race3dSrc.indexOf("const SKY_VERT"));
check("断片シェーダに pow が残っていない",
  !frag.split("\n").some((l) =>
    l.includes("pow(") && !l.trimStart().startsWith("//")),
  "no pow in FRAG");
check("照り返しの累乗は掛け算で出す",
  frag.includes("ndh32 * ndh8 * ndh4 * ndh2") &&
  frag.includes("ndh128 * ndh8 * ndh4") &&
  frag.includes("ndh128 * ndh64 * ndh16 * ndh8 * ndh4"),
  "spec powers by multiplication");

// 最高（4K）は3840x2160相当・描き込み段階3のまま。
// ソフトウェア描画でも名前不明でも落とさない
for (const [label, limits] of [
  ["通常GPU", { maxDim: 8192, software: false }],
  ["名前不明", { maxDim: 8192 }],
  ["ソフトウェア描画", { maxDim: 8192, software: true }],
] as const) {
  const plan = R.kartRenderPlan("max4k", "pretty", 1440, 900, 1,
    false, limits);
  check(`最高（4K）${label}でも3840x2160相当`,
    plan.width * plan.height >= 3840 * 2160 * 0.99 &&
    plan.adaptive === false,
    `${plan.width}x${plan.height}`);
}
check("最高（4K）の描き込み段階は最上段3",
  R.kartDetailFor("pretty", true, true) === 3 &&
  R.kartDetailFor("pretty", false, true) === 3, "detail=3");

// 火花: 占有率最大3.05%・前方0件
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目の占有率が3.05%以下`,
    plan.coverageFrac <= 0.0306,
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
      ((i * 37) % 100) / 100, ((i * 53) % 100) / 100,
      ((i * 71) % 100) / 100);
    if (v[0] * tx + v[2] * tz >= 0) forward++;
  }
  check("前方へ飛ぶ火花は0件", forward === 0, `${forward}/${N}`);
}

// 太陽は1つだけ
check("空シェーダに画面固定の太陽円盤がない",
  !race3dSrc.includes("sunUv") &&
  !race3dSrc.includes("cg-max-skyaurora"), "sunUv absent");
check("3Dの太陽球は残る（太陽は1つ）",
  race3dSrc.includes("theme.sun") && race3dSrc.includes("sunPos"),
  "sun sphere present");

// 軽量側の頂点数は現行値のまま（全5コース・段階0と1）
// 2026-12-27のコース形状是正（kart-triple-check）で
// 頂点数が変わったため現行値へ更新（検査33巡目）。
// 条件緩和ではなく完全一致のまま。
const LIGHT_TOTAL: Record<string, [number, number]> = {
  stardust: [30714, 116484], emerald: [26358, 97824],
  ice: [24186, 81456], port: [22902, 71286],
  summit: [25626, 94956],
};
for (const id of Object.keys(LIGHT_TOTAL)) {
  const t = R.trackById(id);
  const totals = [0, 1].map((d) => {
    const w = R3.buildWorld(t, d);
    return w.far.vertexCount +
      w.chunks.reduce((a: number, c: any) => a + c.geo.vertexCount, 0);
  });
  const [e0, e1] = LIGHT_TOTAL[id] as [number, number];
  check(`${id} 軽量側の総頂点数が現行値`,
    totals[0] === e0 && totals[1] === e1,
    `total=${totals.join("/")} expected=${e0}/${e1}`);
}

// 軽量・パフォーマンスの画素予算は現行値
{
  const light = R.kartRenderPlan("light", "pretty", 1920, 1080, 1, true);
  const perf = R.kartRenderPlan("follow", "performance", 1920, 1080, 1, true);
  check("軽量・パフォーマンスの画素予算は現行値",
    light.pixelBudget === 800_000 && perf.pixelBudget === 560_000,
    `light=${light.pixelBudget} perf=${perf.pixelBudget}`);
}

// 速度表示: 単位の幅を測って数字を置く（重なり防止）
check("速度の数字が単位に重ならない配置",
  raceSrc.includes('const unitW = ctx.measureText("キロ/時").width;') &&
  raceSrc.includes("viewW - 24 - unitW - 6"),
  "speed unit measured");

// 直ドリ対策・ハンドルアシスト・アイテム・
// チャージジャンプが入っていない
check("直ドリ対策・ハンドルアシストの語が増えていない",
  !raceSrc.includes("直ドリ対策") &&
  !raceUiSrc.includes("ハンドルアシスト"),
  "no anti-drift / steering assist");

// 実入力相当の走行: 開始からドリフトを溜めて離し、
// 精算（完走）まで通る。物理は不変のはず。
{
  const lookOf = (skinId: string, name?: string): any => {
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
  };
  const looks = [lookOf("akagitsune", "じぶん"),
    ...G.SKINS.filter((sk: any) => sk.id !== "akagitsune")
      .slice(0, 7).map((sk: any) => lookOf(sk.id))];
  const s = R.createRace(looks, 7, { trackId: "emerald" });
  const clamp = (v: number, a: number, b: number) =>
    Math.max(a, Math.min(b, v));
  let drifted = false, boosted = false, steps = 0;
  let driftHold = 0;
  while (s.phase !== "finished" && steps < 60 * 60 * 6) {
    const p = s.player;
    const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
    const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
    const lane = clamp(
      Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
      Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
    const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
    let steer = wv > p.latVel + 0.08 ? 1
      : wv < p.latVel - 0.08 ? -1 : 0;
    let drift = false;
    if ((driftHold > 0 || (Math.abs(cm) > 2.2 &&
        p.speed > R.MAX_SPEED * 0.55)) && s.phase === "racing") {
      driftHold++;
      drift = driftHold < 130;
      if (drift && cm !== 0) steer = Math.sign(cm);
      if (!drift) driftHold = -50;
    } else if (driftHold > 0) {
      drift = false; driftHold = -50;
    } else if (driftHold < 0) driftHold++;
    R.stepRace(s, {
      left: steer < 0, right: steer > 0, drift,
      brake: false, trick: false,
    }, 1 / 60);
    if (p.charge > 0.2) drifted = true;
    if (p.boostT > 0 && p.boostTier > 0) boosted = true;
    steps++;
  }
  check("開始から完走（精算）まで通る",
    s.phase === "finished",
    `phase=${s.phase} steps=${steps} place=${s.finishPlace}`);
  check("ドリフトを溜めてブーストが出る", drifted && boosted,
    `drifted=${drifted} boosted=${boosted}`);
}

finish();
