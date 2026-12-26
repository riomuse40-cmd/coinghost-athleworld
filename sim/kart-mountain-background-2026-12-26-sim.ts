// カートレースの背景の山の作り込み
// (packet kart-mountain-background-2026-12-26,
// SPEC-2026-12-24.2): 2026-12-26 14:41判定
// 「後カートレースの背景の山が適当すぎる」への是正。
// 是正前実測（通常幅・既定画質、全5コース実画面 +
// 頂点データ）: 山は滑らかな円錐の繰り返しで、面の
// 色は山域で11色だけ、斜面の明暗も稜線の凹凸も
// 雪・岩・木立の描き込みもなく、霧色に洗われた
// 平たい三角が並ぶだけだった。
// 是正後: 山ごとに高さ・幅・峰の寄り・稜線の凹凸を
// 変えた多面体の山を、遠い山・中間の山・近い丘の
// 3層に重ね、斜面は面ごとに明暗と色（麓の木立・
// 中腹の岩肌・稜線の雪）を描き分ける。最高画質
// だけ分割と描き込みを増やし、軽量側（段階0・1）と
// 普通（段階2）の頂点数は現行値以下に保つ。太陽は
// 1つ、火花占有率最大3.05%・前方0件、最高（4K）
// 3840x2160相当と描き込み段階3、ドリフト物理・
// 順位・経済・セーブは不変。
//
//   bun sim/kart-mountain-background-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { check, finish, G } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const R3: any = await import("../client/src/race3d.ts");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");

const TRACKS = ["stardust", "emerald", "ice", "port", "summit"];
// 是正前の頂点数（全コース共通の遠景と、軽量側の総量）
const FAR_BEFORE = [1086, 2022, 7476];
const LIGHT_TOTAL_BEFORE: Record<string, [number, number]> = {
  stardust: [30714, 116748], emerald: [26448, 98970],
  ice: [24186, 82788], port: [22992, 71856],
  summit: [25716, 96990],
};

interface Tri {
  mx: number; my: number; mz: number; rad: number;
  r: number; g: number; b: number; ny: number; topY: number;
}
function mountainTris(track: any, detail: number): Tri[] {
  const w = R3.buildWorld(track, detail);
  const data: number[] = w.far.data;
  const xs = track.path.map((p: any) => p.x);
  const zs = track.path.map((p: any) => p.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs),
    Math.max(...zs) - Math.min(...zs));
  const minY = Math.min(...track.path.map((p: any) => p.y));
  const out: Tri[] = [];
  for (let i = 0; i + 29 < data.length; i += 30) {
    let mx = 0, my = 0, mz = 0, topY = -Infinity;
    for (let v = 0; v < 3; v++) {
      mx += data[i + v * 10] as number;
      my += data[i + v * 10 + 1] as number;
      mz += data[i + v * 10 + 2] as number;
      topY = Math.max(topY, data[i + v * 10 + 1] as number);
    }
    mx /= 3; my /= 3; mz /= 3;
    const rad = Math.hypot(mx - cx, mz - cz) / span;
    if (rad > 0.38 && my > minY + 16)
      out.push({
        mx, my, mz, rad, topY: topY - minY,
        r: data[i + 6] as number, g: data[i + 7] as number,
        b: data[i + 8] as number, ny: data[i + 4] as number,
      });
  }
  return out;
}

for (const id of TRACKS) {
  const t = R.trackById(id);
  const worlds = [0, 1, 2, 3].map((d) => R3.buildWorld(t, d));
  const far = worlds.map((w: any) => w.far.vertexCount);
  const total = worlds.map((w: any) => w.far.vertexCount +
    w.chunks.reduce((a: number, c: any) => a + c.geo.vertexCount, 0));
  // 軽量側と普通の頂点数は現行値以下（描き込みは
  // 最高画質だけ増やす）
  check(`${id} 軽量側・普通の遠景頂点数が是正前以下`,
    far[0] <= FAR_BEFORE[0] && far[1] <= FAR_BEFORE[1] &&
    far[2] <= FAR_BEFORE[2],
    `far=${far.slice(0, 3).join("/")} before=${FAR_BEFORE.join("/")}`);
  const [b0, b1] = LIGHT_TOTAL_BEFORE[id] as [number, number];
  check(`${id} 軽量側の総頂点数が是正前以下`,
    total[0] <= b0 && total[1] <= b1,
    `total0=${total[0]}/${b0} total1=${total[1]}/${b1}`);

  const tris = mountainTris(t, 3);
  // 色と描き込みは中間・遠い山の本体で数える（林や
  // 家並みの色で水増ししない）
  const mtn = tris.filter((tr) => tr.rad >= 0.68 &&
    tr.my > Math.min(...t.path.map((p: any) => p.y)) + 34);
  // 3層の重なり: 近い丘・中間の山・遠い山の各帯に
  // 面があり、峰の高さが奥ほど高い
  const bands: [string, number, number][] = [
    ["近い丘", 0.38, 0.70], ["中間の山", 0.70, 1.02],
    ["遠い山", 1.02, 9],
  ];
  const peaks: number[] = [];
  for (const [label, lo, hi] of bands) {
    const inBand = tris.filter((tr) => tr.rad >= lo && tr.rad < hi);
    const peak = inBand.reduce((a, tr) => Math.max(a, tr.topY), 0);
    peaks.push(peak);
    check(`${id} 最高画質 ${label}の層に面がある`,
      inBand.length >= 240, `tris=${inBand.length} peak=${peak.toFixed(0)}`);
  }
  check(`${id} 最高画質 峰が奥の層ほど高い`,
    (peaks[0] as number) < (peaks[1] as number) &&
    (peaks[1] as number) < (peaks[2] as number),
    `peaks=${peaks.map((p) => p.toFixed(0)).join("<")}`);

  // 斜面の明暗と描き込み: 山域の面の色が十分に
  // 分かれ（是正前11色）、雪・岩肌・木立の色の面が
  // それぞれ実在する
  const colors = new Set(mtn.map((tr) =>
    [tr.r, tr.g, tr.b].map((v) => v.toFixed(3)).join(",")));
  check(`${id} 最高画質 山域の面の色が60色以上`,
    colors.size >= 60, `colors=${colors.size} tris=${mtn.length}`);
  const snow = mtn.filter((tr) =>
    tr.r > 0.7 && tr.g > 0.73 && tr.b > 0.76 && tr.b >= tr.r && tr.topY > 70).length;
  const rock = mtn.filter((tr) => {
    const mx = Math.max(tr.r, tr.g, tr.b);
    const mn = Math.min(tr.r, tr.g, tr.b);
    return mx - mn < 0.16 && mx > 0.22 && mx < 0.72 &&
      tr.topY > 40 && tr.topY < 190;
  }).length;
  const forest = mtn.filter((tr) =>
    tr.g > tr.r + 0.04 && tr.g >= tr.b && tr.topY < 120).length;
  check(`${id} 最高画質 雪の面がある`, snow >= 40, `snow=${snow}`);
  check(`${id} 最高画質 岩肌の面がある`, rock >= 240, `rock=${rock}`);
  check(`${id} 最高画質 木立の面がある`, forest >= 240,
    `forest=${forest}`);

  // 稜線の変化: 山域の頂点の高さと斜面の向きが
  // 単調でない（円錐の繰り返しでない）
  const heights = new Set(mtn.map((tr) => Math.round(tr.topY / 2)));
  const slopes = new Set(mtn.map((tr) => tr.ny.toFixed(2)));
  check(`${id} 最高画質 稜線の高さが40段以上に分かれる`,
    heights.size >= 40, `heights=${heights.size}`);
  check(`${id} 最高画質 斜面の向きが14種以上に分かれる`,
    slopes.size >= 14, `slopes=${slopes.size}`);

  // 普通画質でも山は多面体で色が分かれる（頂点数は
  // 上の検査どおり是正前以下）
  const tris2 = mountainTris(t, 2).filter((tr) => tr.rad >= 0.68 &&
    tr.my > Math.min(...t.path.map((p: any) => p.y)) + 34);
  const colors2 = new Set(tris2.map((tr) =>
    [tr.r, tr.g, tr.b].map((v) => v.toFixed(3)).join(",")));
  check(`${id} 普通画質 山域の面の色が24色以上`,
    colors2.size >= 24, `colors2=${colors2.size}`);
  console.log(`INFO ${id} far=${far.join("/")} total=${total.join("/")}` +
    ` mtnTris3=${tris.length} colors3=${colors.size}` +
    ` snow=${snow} rock=${rock} forest=${forest}`);
}

// 太陽は1つだけ
check("空シェーダに画面固定の太陽円盤がない",
  !race3dSrc.includes("sunUv") &&
  !race3dSrc.includes("cg-max-skyaurora"),
  "sunUv/aurora absent");
check("3Dの太陽球は残る（太陽は1つ）",
  race3dSrc.includes("theme.sun") && race3dSrc.includes("sunPos"),
  "sun sphere present");

// 火花の条件は現行のまま（占有率最大3.05%・前方0件）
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

// 最高（4K）の解像度維持と軽量側予算は現行のまま
{
  const max = R.kartRenderPlan("max4k", "pretty", 1920, 1080, 1, false);
  check("最高（4K）は3840x2160相当を維持",
    max.width * max.height >= 3840 * 2160 * 0.99 &&
    max.adaptive === false,
    `${max.width}x${max.height}`);
  const light = R.kartRenderPlan("light", "pretty", 1920, 1080, 1, true);
  const perf = R.kartRenderPlan("follow", "performance", 1920, 1080, 1, true);
  check("軽量・パフォーマンスの画素予算は現行値",
    light.pixelBudget === 800_000 && perf.pixelBudget === 560_000,
    `light=${light.pixelBudget} perf=${perf.pixelBudget}`);
  check("最高（4K）の描き込み段階は最上段",
    R.kartDetailFor("pretty", true, true) === 3, "detail=3");
}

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
  const s = R.createRace(looks, 7, { trackId: "stardust" });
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
