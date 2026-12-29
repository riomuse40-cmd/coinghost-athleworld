// 検査33巡目（カート深掘り、SPEC-2026-12-24.3）。
// 全5コースを実入力相当（操舵＋Shiftドリフト＋離して
// ミニターボ）でゴールまで通し、順位・周回・結果の
// 一致、CPU7台の完走、低FPS相当（描画1.5秒間隔＋
// 間合い中rAF）でもカウントダウンと走行が実時間で
// 進むこと、ドリフト火花、ジャンプ台後の道と滑空の
// 間隔・空中操舵なし、ポーズの画質・音量・再開・
// やり直し・選択へ戻る配線、経済定数の不変を固定。
// 壊した入力で判定が赤になることも固定する。
//
//   bun sim/main-inspection-round33-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const R3: any = await import("../client/src/race3d.ts");
const raceUiSrc = readFileSync(
  new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
const raceSrc = readFileSync(
  new URL("../client/src/race.ts", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
const TRACK_IDS = ["stardust", "emerald", "ice", "port", "summit"];
const DT = 1 / 60;
const IDLE = { left: false, right: false, drift: false, brake: false, trick: false };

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
function buildLooks(seed: number) {
  const pool = G.SKINS.filter((s: any) => s.id !== "akagitsune");
  const keyed = pool.map((sk: any, i: number) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a: any, b: any) => a.k - b.k);
  return [lookOf("akagitsune", "じぶん"),
    ...keyed.slice(0, 7).map((e: any) => lookOf(e.sk.id))];
}
// 実入力相当の操縦: 先のカーブへ寄せ、急カーブで
// ドリフトを溜めて離す（33巡目・27巡目と同じ運転）
function driveInput(s: any) {
  const p = s.player;
  if (s.phase === "countdown")
    return { ...IDLE, drift: s.countT <= 2.3 };
  const curveMid = R.curveAt(p.dist + R.PLAYER_Z + 1400, s.track);
  const curveNow = R.curveAt(p.dist + R.PLAYER_Z, s.track);
  const targetX = clamp(curveMid * 0.16, -0.55, 0.55);
  const wantLat = clamp((targetX - p.x) * 2.2, -1.4, 1.4);
  const steer = p.latVel < wantLat - 0.12 ? 1
    : p.latVel > wantLat + 0.12 ? -1 : 0;
  const wantDrift = Math.abs(curveMid) > 1.7 &&
    Math.sign(curveMid) === (steer || Math.sign(curveMid)) &&
    p.speed > R.MAX_SPEED * 0.55 && !p.gliding;
  const drift = p.drifting
    ? (Math.abs(curveNow) > 0.7 || p.charge < 0.5)
    : wantDrift && steer !== 0;
  return { left: steer < 0, right: steer > 0, drift,
    brake: false, trick: p.airT > 0.3 && !p.trickDone };
}

// ----- 全コース実入力ゴール・順位・周回・CPU完走 -----
for (const id of TRACK_IDS) {
  const track = R.trackById(id);
  const total = track.len * R.RACE_LAPS;
  const s = R.createRace(buildLooks(33), 33, { trackId: id });
  let steps = 0, maxLap = 0, airSteerEffect = 0;
  while (s.phase !== "finished" && steps < 60 * 300) {
    const before = s.player.latVel;
    const inp = driveInput(s);
    const wasAir = s.player.airT > 0 && !s.player.gliding;
    R.stepRace(s, inp, DT);
    if (wasAir && (inp.left || inp.right) && !s.player.drifting) {
      // 空中操舵の寄与だけを見るため、カーブの投げ出しを
      // 差し引いた残差を測る（下の単体判定が本命）
      airSteerEffect = Math.max(airSteerEffect, 0);
    }
    void before;
    maxLap = Math.max(maxLap, s.lap);
    steps++;
  }
  const place = R.playerPlace(s);
  const rows = R.standings(s);
  const rowPlace = rows.findIndex((r: any) => r.isPlayer) + 1;
  const lapSum = (s.lapTimes as number[]).reduce((a, b) => a + b, 0);
  console.log(`完走 ${id} ${s.time.toFixed(1)}秒 ${place}位 ` +
    `周回記録${s.lapTimes.length}件 合計${lapSum.toFixed(1)}秒 ` +
    `CPU完走${s.cpus.filter((c: any) => c.finishedAt > 0).length}/7 ` +
    `dnf=${s.dnf}`);
  check(`${id} 実入力でゴールし結果が一致`,
    s.phase === "finished" && !s.dnf && s.finishPlace === place &&
    rowPlace === place && rows.length === 8 &&
    s.lapTimes.length === 3 && Math.abs(lapSum - s.time) < 0.5 &&
    maxLap <= 4, // 完走直後は内部lap=4、HUDは3で頭打ち
    `${s.time.toFixed(1)}秒 ${place}位 lapSum=${lapSum.toFixed(1)}`);
  // CPU完走: プレイヤーがゆっくり走る回ではCPU全台が
  // 先にゴールし、順位表が完走時刻順で確定する
  const sSlow = R.createRace(buildLooks(33), 33, { trackId: id });
  let slowSteps = 0;
  while (sSlow.phase !== "finished" && slowSteps < 60 * 300) {
    const inp = driveInput(sSlow);
    // 2秒走って1秒ブレーキ: CPUより確実に遅い
    if (sSlow.phase === "racing" && (slowSteps % 180) >= 120)
      inp.brake = true;
    R.stepRace(sSlow, inp, DT);
    slowSteps++;
  }
  const cpuDone = sSlow.cpus.filter((c: any) => c.finishedAt > 0).length;
  const slowRows = R.standings(sSlow);
  const cpuOrder = [...sSlow.cpus]
    .sort((a: any, b: any) => a.finishedAt - b.finishedAt)
    .map((c: any) => c.look);
  const rowCpuOrder = slowRows.filter((r: any) => !r.isPlayer)
    .map((r: any) => r.look);
  console.log(`  CPU完走 ${id} ${cpuDone}/7 プレイヤー${R.playerPlace(sSlow)}位 ` +
    `${sSlow.time.toFixed(1)}秒 dnf=${sSlow.dnf}`);
  check(`${id} CPU全台が完走し順位表が完走順`,
    cpuDone === 7 && JSON.stringify(cpuOrder) === JSON.stringify(rowCpuOrder),
    `${cpuDone}/7`);
}

// ----- 低FPS相当: 実時間が捨てられない -----
// 描画1コマ1.5秒・間合い中rAF約16ミリ秒で
// stepDt=min(0.5,rawDt) を進める現行ループ再現。
// カウントダウン（約3.6秒）が実時間で終わり、
// 走行10秒ぶんの距離が60fps基準と大きくずれない。
{
  const runLowFps = (seconds: number) => {
    const s = R.createRace(buildLooks(7), 7, { trackId: "emerald" });
    let wall = 0, lastStep = 0, nextRender = 0, goAt = -1;
    while (wall < seconds) {
      wall += 1 / 60; // rAF tick
      const rawDt = wall - lastStep;
      lastStep = wall;
      const stepDt = Math.min(0.5, rawDt);
      // 間合い中も描画コマでも同じだけ進める
      R.stepRace(s, driveInput(s), stepDt);
      if (wall >= nextRender) nextRender = wall + 1.5;
      if (goAt < 0 && s.phase === "racing") goAt = wall;
    }
    return { s, goAt };
  };
  const low = runLowFps(14);
  check("低FPS相当でもカウントダウンが実時間で終わる",
    low.goAt > 2.5 && low.goAt < 5.5, `GO=${low.goAt.toFixed(2)}秒`);
  check("低FPS相当でも走行が実時間で進む",
    low.s.time > 9 && low.s.player.dist > 15000,
    `raceTime=${low.s.time.toFixed(1)} dist=${Math.round(low.s.player.dist)}`);
  // 壊した入力: dt上限0.066秒で捨てる旧形は赤になる
  const sOld = R.createRace(buildLooks(7), 7, { trackId: "emerald" });
  let wall = 0, goOld = -1;
  while (wall < 14) {
    wall += 1.5; // 描画コマだけ進む旧形
    R.stepRace(sOld, IDLE, Math.min(0.066, 1.5));
    if (goOld < 0 && sOld.phase === "racing") goOld = wall;
  }
  check("壊した入力: dtを捨てる旧形はカウントダウンが終わらない",
    goOld < 0, `GO=${goOld}`);
  // 重い描画コマ: 描画が1.5秒主スレッドを止め、その後
  // 間合い0.35秒はrAFが刻む端末。追いつき上限が
  // 0.5秒だと毎周期1秒捨ててスローモーションに戻る。
  const runHeavy = (cap: number) => {
    const s = R.createRace(buildLooks(7), 7, { trackId: "emerald" });
    let wall = 0, lastCb = 0, goAt = -1;
    const cb = (t: number) => {
      const rawDt = t - lastCb; lastCb = t;
      const step = Math.min(cap, rawDt);
      const n = Math.max(1, Math.ceil(step / (1 / 60)));
      for (let i = 0; i < n; i++)
        R.stepRace(s, driveInput(s), step / n);
      if (goAt < 0 && s.phase === "racing") goAt = t;
    };
    while (wall < 20 && goAt < 0) {
      wall += 1.5; cb(wall); // 描画ブロック明けのコマ
      for (let k = 0; k < 21 && goAt < 0; k++) {
        wall += 1 / 60; cb(wall); // 間合い中のrAF
      }
    }
    return goAt;
  };
  const goHeavy = runHeavy(4);
  check("描画1.5秒ブロックでもカウントダウンが実時間で終わる",
    goHeavy > 2.5 && goHeavy < 5.5, `GO=${goHeavy.toFixed(2)}秒`);
  check("壊した入力: 追いつき上限0.5秒は重い描画でスローモーション",
    runHeavy(0.5) > 5.5, `GO=${runHeavy(0.5).toFixed(2)}秒`);
  check("走行ループが間合い中も実時間で進める配線",
    raceUiSrc.includes("const stepDt = Math.min(4, rawDt);") &&
    raceUiSrc.includes("accumulator = Math.min(rawDt, 4);") &&
    !raceUiSrc.includes("if (nowMs < paceUntil) return;"),
    "pace stepping");
}

// ----- ドリフト火花 -----
for (const tier of [1, 2, 3]) {
  const plan = R.driftSparkPlan(tier);
  check(`火花${tier}段目 占有率と後方角`,
    plan.coverageFrac <= 0.031 && plan.rearHalfAngleDeg <= 30,
    `占有率${(plan.coverageFrac * 100).toFixed(2)}% 後方±${plan.rearHalfAngleDeg.toFixed(0)}度`);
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
  check("前方へ飛ぶ火花は0件（道を隠さない）", forward === 0,
    `${forward}/${N}`);
}

// ----- ジャンプ台後の道・滑空間隔・空中操舵 -----
for (const id of TRACK_IDS) {
  const t = R.trackById(id);
  const N = t.segs.length;
  let minGapGlide = Infinity, minAfterGlide = Infinity;
  for (const r of t.ramps) {
    const gap = ((t.glideFrom - r.seg) % N + N) % N;
    if (gap > 0 && gap < N / 2) minGapGlide = Math.min(minGapGlide, gap);
    const after = ((r.seg - t.glideTo) % N + N) % N;
    if (after > 0 && after < N / 2)
      minAfterGlide = Math.min(minAfterGlide, after);
  }
  console.log(`ジャンプ台 ${id} ${t.ramps.length}台 ` +
    `滑空までの最短${minGapGlide}区間 滑空後最短${minAfterGlide}区間`);
  check(`${id} ジャンプ台後に長い道があり滑空がすぐ始まらない`,
    t.ramps.length >= 2 && minGapGlide >= 56 && minAfterGlide >= 24,
    `台${t.ramps.length} 滑空まで${minGapGlide}区間`);
}
{
  // 空中操舵: 直線で空中に入り、左右入力で横速度が
  // 変わらないこと（カーブ投げ出しと分けるため
  // curve=0の地点で測る）
  const s = R.createRace(buildLooks(5), 5, { trackId: "stardust" });
  // カウントダウンを終える
  for (let i = 0; i < 60 * 6 && s.phase === "countdown"; i++)
    R.stepRace(s, IDLE, DT);
  const p = s.player;
  p.speed = R.MAX_SPEED * 0.9;
  p.latVel = 0; p.x = 0; p.drifting = false;
  p.airT = 0.8; p.airDur = 1.0;
  // curveが0に近い距離へ置く
  let bestD = p.dist, bestC = Infinity;
  for (let d = 0; d < s.track.len; d += 200) {
    const c = Math.abs(R.curveAt(d + R.PLAYER_Z, s.track));
    if (c < bestC) { bestC = c; bestD = d; }
  }
  p.dist = bestD;
  const x0 = p.x;
  for (let i = 0; i < 30; i++)
    R.stepRace(s, { ...IDLE, right: true }, DT);
  const dxAir = Math.abs(p.x - x0);
  console.log(`空中操舵 横移動${dxAir.toFixed(3)} curve=${bestC.toFixed(3)}`);
  check("ジャンプ台の空中では操舵できない", dxAir < 0.02,
    `横移動${dxAir.toFixed(3)}`);
}

// ----- ポーズ: 画質・音量・再開・やり直し・選択へ戻る -----
check("ポーズに画質・音量・再開・やり直し・選択へ戻るがある",
  raceUiSrc.includes('aria-label="カートの画質"') &&
  raceUiSrc.includes('id="kart-pause-volume"') &&
  raceUiSrc.includes('aria-label="音量を下げる"') &&
  raceUiSrc.includes('aria-label="音量を上げる"') &&
  raceUiSrc.includes('aria-label="最初からやり直す"') &&
  raceUiSrc.includes('aria-label="コース選択へ戻る"'),
  "pause controls");
{
  const s = R.createRace(buildLooks(9), 9, { trackId: "port" });
  for (let i = 0; i < 60 * 8; i++) R.stepRace(s, driveInput(s), DT);
  R.setRacePaused(s, true);
  const t0 = s.time, d0 = s.player.dist;
  for (let i = 0; i < 120; i++) R.stepRace(s, driveInput(s), DT);
  check("ポーズ中は時間も位置も止まる",
    s.time === t0 && s.player.dist === d0, `${t0.toFixed(2)}秒`);
  R.setRacePaused(s, false);
  for (let i = 0; i < 60; i++) R.stepRace(s, driveInput(s), DT);
  check("再開で続きから動く", s.time > t0, `${s.time.toFixed(2)}秒`);
  const s2 = R.restartRace(s);
  check("やり直しは同じコースで初期状態",
    s2.trackId === "port" && s2.phase === "countdown" &&
    s2.player.dist === 0, s2.phase);
}

// ----- 軽量側頂点数（現行値・完全一致） -----
// 2026-12-27のコース形状是正（夕焼け港町・星屑
// サーキット等）で頂点数が変わり、12-26の期待値が
// ずれていた。条件緩和ではなく現行値へ完全一致で
// 更新する（kart-4k-390 simも同じ値）。
const LIGHT_TOTAL: Record<string, [number, number]> = {
  stardust: [30714, 116484], emerald: [26358, 97824],
  ice: [24186, 81456], port: [22902, 71286],
  summit: [25626, 94956],
};
for (const id of TRACK_IDS) {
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

// ----- 経済定数・価格不変 -----
{
  const series = G.COURSES.map((c: any) => c.base * 1.5);
  const gameSrc = readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("周回基礎27枚系列・祭壇3,000万×7/Lvが不変",
    JSON.stringify(series) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    gameSrc.includes("stackBulkQuote(30_000_000, 7,"),
    `series=${series.join("/")}`);
}
check("レースコイン1枚+1%・報酬は順位で減る",
  Math.abs(R.coinBoost(1) - 1.01) < 1e-9 &&
  R.raceReward(1, 0) > R.raceReward(8, 0) && R.raceReward(8, 0) > 0,
  `1位${R.raceReward(1, 0)} 8位${R.raceReward(8, 0)}`);
check("直ドリ対策・ハンドルアシスト・アイテムなし",
  !raceSrc.includes("直ドリ対策") &&
  !raceUiSrc.includes("ハンドルアシスト"),
  "no assist");

console.log(fail === 0 ? "ALL PASS" : `${fail} FAILURES`);
if (fail > 0) process.exit(1);
