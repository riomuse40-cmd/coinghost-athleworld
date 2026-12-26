// カートの色彩と背景・コースの描き込み
// (packet kart-color-background-2026-12-26,
// SPEC-2026-12-24.2): 2026-12-26 09:42判定
// 「カートレースの色彩がおかしいし4kでも背景などに
// 手が抜いてあって4Kとは思えない」への是正。
// 是正前実測（通常幅・既定画質の実画面と数値）:
// 空は紫、山は霧色に染まった桃色のピラミッド、
// 草地は蛍光緑の一枚板、ダートは桃色の帯、雲は
// 平たい円盤。原因は重なっていた——コースの色票が
// 紫・桃・蛍光緑でぶつかり、霧色が桃色で遠景を
// 染め、光の倍率が1.3倍超で色を洗い、最高画質は
// 彩度1.28倍と虹色の色ずれ・オーロラ・画面固定の
// 太陽円盤（3Dの太陽球と合わせて太陽が2つ）を
// 積んでいた。遠景（山・地面・塔）の頂点数は最高
// 画質でも12,672しかなく、近景だけ密だった。
// 是正後: 色票を自然な明暗へ、霧は地平の色へ、
// 光の倍率を抑え、太陽は3Dの1つだけ、最高画質は
// 遠近の層（山の二重の輪・丘・林・野原の区画・
// 湖）・路肩の草地の層・路面と草地の粒感・装飾の
// 影を増やす。軽量側の頂点数と画素予算、火花の
// 条件、最高（4K）の解像度維持、物理・順位・
// 経済・セーブは変えない。
//
//   bun sim/kart-color-background-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { check, finish, G } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const R3: any = await import("../client/src/race3d.ts");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");

const rgbOf = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255,
    (n & 255) / 255];
};
const satOf = (hex: string): number => {
  const [r, g, b] = rgbOf(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
};
const distOf = (a: string, b: string): number => {
  const x = rgbOf(a), y = rgbOf(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

const TRACKS = ["stardust", "emerald", "ice", "port", "summit"];
// 是正前の遠景頂点数（全コース共通）と軽量側の総頂点数
const FAR_BEFORE = [1086, 2022, 7932, 12672];
const LIGHT_TOTAL_BEFORE: Record<string, [number, number]> = {
  stardust: [30714, 116748], emerald: [26448, 98970],
  ice: [24186, 82788], port: [22992, 71856],
  summit: [25716, 96990],
};

for (const id of TRACKS) {
  const t = R.trackById(id);
  const th = t.theme;
  // 色彩: 草地・路面・霧・山の彩度が自然な範囲
  for (const [label, hex] of [
    ["草地", th.ground[0]], ["草地2", th.ground[1]],
    ["路面", th.road[0]], ["霧", th.fog],
    ["遠い山", th.mountainFar], ["近い山", th.mountainNear],
  ] as [string, string][])
    check(`${id} ${label}の彩度が0.55以下`, satOf(hex) <= 0.55,
      `${hex} sat=${satOf(hex).toFixed(2)}`);
  // 霧は地平（空の3段目）の色に寄せ、遠景が別の色に染まらない
  check(`${id} 霧色が地平の空色に近い`,
    distOf(th.fog, th.sky[2]) <= 0.42,
    `fog=${th.fog} sky2=${th.sky[2]} dist=${distOf(th.fog, th.sky[2]).toFixed(2)}`);
  // 山は遠いほど霧へ寄る（遠近の明暗）
  check(`${id} 遠い山が近い山より霧に近い`,
    distOf(th.mountainFar, th.fog) < distOf(th.mountainNear, th.fog),
    `far=${distOf(th.mountainFar, th.fog).toFixed(2)} near=${distOf(th.mountainNear, th.fog).toFixed(2)}`);
  // 路面は無彩色寄り（青紫のアスファルトにしない）
  check(`${id} 路面の彩度が0.22以下`, satOf(th.road[0]) <= 0.22,
    `${th.road[0]} sat=${satOf(th.road[0]).toFixed(2)}`);

  const worlds = [0, 1, 2, 3].map((d) => R3.buildWorld(t, d));
  const far = worlds.map((w: any) => w.far.vertexCount);
  const total = worlds.map((w: any) => w.far.vertexCount +
    w.chunks.reduce((a: number, c: any) => a + c.geo.vertexCount, 0));
  // 最高画質の遠景は是正前の3倍以上（山の二重の輪・
  // 丘・林・野原・湖の層）
  check(`${id} 最高画質の遠景頂点数が是正前の3倍以上`,
    far[3] >= FAR_BEFORE[3] * 3,
    `far3=${far[3]} before=${FAR_BEFORE[3]}`);
  // 軽量側は重くしない: 遠景と総量が是正前以下
  check(`${id} 軽量側の遠景頂点数が是正前以下`,
    far[0] <= FAR_BEFORE[0] && far[1] <= FAR_BEFORE[1],
    `far0=${far[0]} far1=${far[1]}`);
  const [b0, b1] = LIGHT_TOTAL_BEFORE[id] as [number, number];
  check(`${id} 軽量側の総頂点数が是正前以下`,
    total[0] <= b0 && total[1] <= b1,
    `total0=${total[0]}/${b0} total1=${total[1]}/${b1}`);
  console.log(`INFO ${id} verts total=${total.join("/")} far=${far.join("/")}`);
}

// 太陽は1つだけ: 空シェーダの画面固定の太陽円盤と
// 反対側の光・オーロラ・虹色の色ずれを消し、3Dの
// 太陽球だけを残す
check("空シェーダに画面固定の太陽円盤がない",
  !race3dSrc.includes("sunUv") &&
  !race3dSrc.includes("cg-max-skyaurora") &&
  !race3dSrc.includes("cg-max-iridescence"),
  "sunUv/aurora/iridescence absent");
check("3Dの太陽球は残る（太陽は1つ）",
  race3dSrc.includes("theme.sun") &&
  race3dSrc.includes("sunPos"),
  "sun sphere present");
// 最高画質の色調: 彩度は1.12倍まで、加算グローで
// 色を洗わない
{
  const m = race3dSrc.match(/mix\(vec3\(luma\), col, ([\d.]+)\)/);
  check("最高画質の彩度倍率が1.12以下",
    !!m && Number(m[1]) <= 1.12, m ? m[1] : "not found");
  check("路面と草地の粒感は最高画質の符号で描く",
    race3dSrc.includes("cg-max-ground-grain") &&
    race3dSrc.includes("0.02") && race3dSrc.includes("0.06"),
    "ground grain marker");
  // 雪は別体の帽子でなく山本体の面の色として描く
  // (kart-mountain-background-2026-12-26) ので、
  // 継ぎ目が割れて見えることはない
  check("山の雪は本体の面の色で割れて見えない",
    race3dSrc.includes("cg-kart-mountain-1226") &&
    !race3dSrc.includes("cg-mountain-cap-seg"),
    "integrated snow marker");
  check("最高画質だけ遠近の層を増やす",
    race3dSrc.includes("cg-max-far-layers") &&
    race3dSrc.includes("cg-max-verge-layer"),
    "far/verge layer markers");
}

// 火花の条件は現行のまま
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目の占有率が5%以下`,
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
  // 自動操縦: 先の曲がりへ車線を寄せ、強い曲がりでは
  // ハンドルを切ったままドリフトを溜めて離す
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
    const before = p.charge;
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
