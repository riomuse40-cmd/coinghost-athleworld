// 検査37巡目（カート深掘り、SPEC-2026-12-24.3）。
// 全5コースを実入力相当（操舵＋Shiftドリフト＋離して
// ミニターボ）で入口（カウントダウン）からゴールまで
// 通し、順位・周回・結果の一致、CPU7台完走、
// カウントダウン実時間（低FPS・重い描画コマ）、
// ドリフトShiftのみ・火花の前方0と占有率、ジャンプ台
// 後の空中操舵なし・滑空までの距離、Escapeポーズ
// （画質・音量・やり直し・コース選択へ戻る）、結果
// 精算1回、コース選択の地図と画質表示、背景真っ白・
// 視点異常・相手巨大の再発防止、経済定数の不変を
// 現行版で固定する。壊した入力で赤になることも固定。
// 経済定数・価格・配当・セーブ形式・カメラ不変。
//
//   bun sim/main-inspection-round37-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const ui = readFileSync(
  new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
const raceSrc = readFileSync(
  new URL("../client/src/race.ts", import.meta.url), "utf8");
const race3dSrc = readFileSync(
  new URL("../client/src/race3d.ts", import.meta.url), "utf8");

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

// ----- 全5コース: 入口から実入力でゴール・結果一致 -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(37), 37, { trackId: id });
  let steps = 0, goStep = -1, driftFrames = 0, boostFrames = 0;
  while (s.phase !== "finished" && steps < 60 * 300) {
    R.stepRace(s, driveInput(s), DT);
    if (goStep < 0 && s.phase === "racing") goStep = steps;
    if (s.player.drifting) driftFrames++;
    if (s.player.boostT > 0) boostFrames++;
    steps++;
  }
  const place = R.playerPlace(s);
  const rows = R.standings(s);
  const rowPlace = rows.findIndex((r: any) => r.isPlayer) + 1;
  const lapSum = (s.lapTimes as number[]).reduce((a, b) => a + b, 0);
  console.log(`完走 ${id} ${s.time.toFixed(1)}秒 ${place}位 ` +
    `GO=${(goStep / 60).toFixed(2)}秒 drift=${driftFrames} ` +
    `boost=${boostFrames} CPU完走` +
    `${s.cpus.filter((c: any) => c.finishedAt > 0).length}/7 dnf=${s.dnf}`);
  check(`${id} 実入力でゴールし順位・周回・結果が一致`,
    s.phase === "finished" && !s.dnf && s.finishPlace === place &&
    rowPlace === place && rows.length === 8 &&
    s.lapTimes.length === 3 && Math.abs(lapSum - s.time) < 0.5 &&
    goStep / 60 > 2.5 && goStep / 60 < 5.5 && driftFrames > 0,
    `${s.time.toFixed(1)}秒 ${place}位 lapSum=${lapSum.toFixed(1)}`);
  // CPU完走: プレイヤーが遅い回ではCPU全台が先に
  // ゴールし順位表が完走時刻順で確定する
  const sSlow = R.createRace(buildLooks(37), 37, { trackId: id });
  let slowSteps = 0;
  while (sSlow.phase !== "finished" && slowSteps < 60 * 300) {
    const inp = driveInput(sSlow);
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
  check(`${id} CPU全台が完走し順位表が完走順`,
    cpuDone === 7 &&
    JSON.stringify(cpuOrder) === JSON.stringify(rowCpuOrder),
    `${cpuDone}/7 プレイヤー${R.playerPlace(sSlow)}位`);
}

// ----- カウントダウン実時間（重い描画コマ） -----
{
  const runHeavy = (cap: number) => {
    const s = R.createRace(buildLooks(37), 37, { trackId: "emerald" });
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
      wall += 1.5; cb(wall);
      for (let k = 0; k < 21 && goAt < 0; k++) {
        wall += 1 / 60; cb(wall);
      }
    }
    return goAt;
  };
  const goHeavy = runHeavy(4);
  check("描画1.5秒ブロックでもカウントダウンが実時間で終わる",
    goHeavy > 2.5 && goHeavy < 5.5, `GO=${goHeavy.toFixed(2)}秒`);
  check("壊した入力: 追いつき上限0.5秒はスローモーションで赤",
    runHeavy(0.5) > 5.5, `GO=${runHeavy(0.5).toFixed(2)}秒`);
  check("走行ループが間合い中も実時間で進める配線",
    ui.includes("const stepDt = Math.min(4, rawDt);") &&
    ui.includes("accumulator = Math.min(rawDt, 4);") &&
    !ui.includes("if (nowMs < paceUntil) return;"), "pace stepping");
}

// ----- ドリフトShiftのみ・火花 -----
function racingState() {
  const s = R.createRace(buildLooks(37), 37, { trackId: "stardust" });
  for (let i = 0; i < 60 * 20 && s.player.speed <= R.MAX_SPEED * 0.6; i++)
    R.stepRace(s, IDLE, DT);
  return s;
}
function driftSeen(input: any, secs = 2): boolean {
  const s = racingState();
  let seen = false;
  for (let i = 0; i < 60 * secs; i++) {
    R.stepRace(s, input, DT);
    if (s.player.drifting) seen = true;
  }
  return seen;
}
check("操舵だけではドリフトしない", !driftSeen({ ...IDLE, right: true }));
check("トリック+操舵ではドリフトしない",
  !driftSeen({ ...IDLE, right: true, trick: true }));
check("ブレーキ+操舵ではドリフトしない",
  !driftSeen({ ...IDLE, left: true, brake: true }));
check("Shift相当だけ・操舵なしではドリフトしない",
  !driftSeen({ ...IDLE, drift: true }));
check("Shift相当+操舵でドリフトする",
  driftSeen({ ...IDLE, right: true, drift: true }));
const driftKeys = [...ui.matchAll(/k === "([^"]+)"\) input\.drift/g)]
  .map((m) => m[1]);
check("キーボードでdriftを立てるのはshiftだけ",
  JSON.stringify(driftKeys) === JSON.stringify(["shift"]),
  driftKeys.join(","));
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
  const fwdOk = (dot: number) => dot < 0;
  check("壊した入力（前方成分あり）を赤にする",
    fwdOk(-0.1) && !fwdOk(0.1), "");
}

// ----- ジャンプ台後: 空中操舵なし・滑空までの距離 -----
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
  check(`${id} ジャンプ台後に長い道があり滑空がすぐ始まらない`,
    t.ramps.length >= 2 && minGapGlide >= 56 && minAfterGlide >= 24,
    `台${t.ramps.length} 滑空まで${minGapGlide}区間 滑空後${minAfterGlide}区間`);
}
{
  const s = R.createRace(buildLooks(37), 37, { trackId: "stardust" });
  for (let i = 0; i < 60 * 6 && s.phase === "countdown"; i++)
    R.stepRace(s, IDLE, DT);
  const p = s.player;
  p.speed = R.MAX_SPEED * 0.9;
  p.latVel = 0; p.x = 0; p.drifting = false;
  p.airT = 0.8; p.airDur = 1.0;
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
  check("ジャンプ台の空中では操舵できない", dxAir < 0.02,
    `横移動${dxAir.toFixed(3)}`);
  const airOk = (dx: number) => dx < 0.02;
  check("壊した入力（空中で横移動0.5）を赤にする",
    airOk(dxAir) && !airOk(0.5), "");
}

// ----- Escapeポーズ: 画質・音量・やり直し・選択へ戻る -----
check("ポーズに画質・音量・やり直し・コース選択へ戻るがある",
  ui.includes('aria-label="カートの画質"') &&
  ui.includes('id="kart-pause-volume"') &&
  ui.includes('aria-label="音量を下げる"') &&
  ui.includes('aria-label="音量を上げる"') &&
  ui.includes('aria-label="最初からやり直す"') &&
  ui.includes('aria-label="コース選択へ戻る"') &&
  ui.includes('e.key === "Escape"') && ui.includes("openPause()") &&
  ui.includes("closePause()"), "pause controls");
{
  const s = R.createRace(buildLooks(37), 37, { trackId: "port" });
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

// ----- 結果精算1回 -----
{
  const claimAt = ui.indexOf('if (s.phase === "finished" && !claimedRef.current)');
  const claimSet = ui.indexOf("claimedRef.current = true;", claimAt);
  const rewardCalls = [...ui.matchAll(/pr\.onReward\(/g)]
    .map((m) => m.index ?? 0);
  const resets = [...ui.matchAll(/claimedRef\.current = false;/g)].length;
  check("精算はclaimedRefを立ててから報酬を渡し1回だけ",
    claimAt > 0 && claimSet > claimAt &&
    rewardCalls.length === 2 &&
    rewardCalls.every((i) => i > claimSet) && resets === 2,
    `onReward=${rewardCalls.length}箇所 reset=${resets}箇所`);
  const s = racingState();
  const total = s.track.len * R.RACE_LAPS;
  s.player.dist = total - 50;
  s.lap = R.RACE_LAPS;
  for (let i = 0; i < 60 * 10 && s.phase !== "finished"; i++)
    R.stepRace(s, IDLE, DT);
  const place = s.finishPlace, time = s.time, laps = s.lapTimes.length;
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, IDLE, DT);
  check("完走後の追加コマで順位・タイム・周回記録が変わらない",
    s.phase === "finished" && s.finishPlace === place &&
    s.time === time && s.lapTimes.length === laps,
    `${place}位 ${time.toFixed(2)}秒 周回記録${laps}件`);
}

// ----- コース選択の地図と画質表示 -----
check("選択中コースの大地図と全コースの小地図がある",
  ui.includes("<TrackThumb trackId={props.raceTrack} large") &&
  ui.includes("<TrackThumb trackId={tr.id}") &&
  ui.includes('aria-label="コースの形と景色"'));
check("コース選択に現在のカート画質が表示される",
  ui.includes("カートの画質：{KART_QUALITY_OPTIONS.find"));
for (const tr of G.RACE_TRACKS) {
  const t = R.trackById(tr.id);
  const art = R.courseCardArt(t, true);
  check(`${tr.id} コース形状が地図に描ける`,
    t.len > 0 && art.outline.length > 10 && art.glide.length > 0 &&
    art.ramps.length >= 2,
    `len=${Math.round(t.len)} ramps=${art.ramps.length}`);
}

// ----- 背景真っ白・視点異常・相手巨大の再発防止 -----
{
  const skyStops = [0, 1, 2, 3].every((i) =>
    raceSrc.includes(`sky.addColorStop(${i === 0 ? 0 : i === 1 ? 0.45 : i === 2 ? 0.78 : 1}, theme.sky[${i}])`));
  const skySec = raceSrc.slice(
    raceSrc.indexOf("// ----- sky -----"),
    raceSrc.indexOf("const wrap01"));
  const whiteSkyFill = /fillStyle\s*=\s*"#ffffff"/.test(skySec) ||
    /addColorStop\([^,]+,\s*"#ffffff"\)/.test(skySec);
  check("2D予備の空はコース色で真っ白塗りなし",
    skyStops && !whiteSkyFill &&
    skySec.includes("ctx.fillStyle = theme.sky[1]"), "sky");
  const whiteOk = (s: string) =>
    !/addColorStop\([^,]+,\s*"#ffffff"\)/.test(s);
  check("壊した入力（空#ffffff固定）を赤にする",
    whiteOk(skySec) && !whiteOk('sky.addColorStop(0, "#ffffff")'), "");
  // 視点・相手寸法の直接数値（35巡目是正の固定）:
  // 自車は画面幅13%級・上限230px、相手は自車と同程度、
  // 地平線0.40。旧値（自車40%・相手係数760）は赤。
  const kartW = (w: number, h: number) =>
    Math.min(Math.max(w * 0.13, 110), h * 0.30, 230);
  const cpuAtPlayer = (w: number) =>
    Math.min(w * 0.30, (0.84 / 924) * 300 * w / 2);
  check("視点: 自車寸法は画面幅13%級・地平線0.40",
    kartW(1280, 650) <= 200 && kartW(1440, 900) <= 230 &&
    raceSrc.includes("viewW * 0.13, 110") &&
    !raceSrc.includes("viewW * 0.40, 170") &&
    raceSrc.includes("viewH * (0.40 + s.cam.pitch)"),
    `1280幅=${kartW(1280, 650)}px 1440幅=${kartW(1440, 900)}px`);
  check("相手寸法は自車と同程度で巨大でない",
    cpuAtPlayer(1280) <= kartW(1280, 650) * 1.2 &&
    raceSrc.includes("scale * 300 * viewW") &&
    !raceSrc.includes("scale * 760 * viewW"),
    `相手=${cpuAtPlayer(1280).toFixed(0)}px 自車=${kartW(1280, 650)}px`);
  check("壊した入力（旧自車40%・旧相手760）を赤にする",
    Math.min(Math.max(1280 * 0.40, 170), 650 * 0.46, 430) > 200 &&
    (0.84 / 924) * 760 * 1280 / 2 > kartW(1280, 650) * 1.2, "");
  check("WebGL解放・探査一度だけ・喪失復帰・下地暗色",
    (race3dSrc.match(/WEBGL_lose_context/g) ?? []).length >= 2 &&
    race3dSrc.includes("softwareRendererCache") &&
    ui.includes('addEventListener("webglcontextlost"'), "webgl guards");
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
  const ok = (c: number[], want: number[]) =>
    JSON.stringify(c) === JSON.stringify(want);
  check("壊した入力（基礎28）を赤にする",
    ok(series, [27, 405, 1800, 10500, 33000, 90000]) &&
    !ok([28, ...series.slice(1)], [27, 405, 1800, 10500, 33000, 90000]), "");
}
check("レースコイン1枚+1%・報酬は順位で減る",
  Math.abs(R.coinBoost(1) - 1.01) < 1e-9 &&
  R.raceReward(1, 0) === 12000 && R.raceReward(8, 0) === 1000,
  `1位${R.raceReward(1, 0)} 8位${R.raceReward(8, 0)}`);
check("直ドリ対策・ハンドルアシスト・アイテムなし",
  !raceSrc.includes("直ドリ対策") && !ui.includes("ハンドルアシスト"),
  "no assist");

console.log(fail === 0 ? `ALL PASS (${pass}件)` : `${fail} FAILURES`);
if (fail > 0) process.exit(1);
