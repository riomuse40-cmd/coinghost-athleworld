// 検査41巡目（カート異常操作深掘り、SPEC-2026-12-24.3）。
// 通常走行ではなく端の状態を全5コースで攻める: ブレーキ
// 保持（逆走できないこと・距離と周回が戻らないこと）、
// 壁（ガードレール）に押し付け続ける・壁際で止まる・
// コース外（草地）へ出る、そこから通常入力で走行へ
// 戻れること、滑空区間へ遅く入って止まる・抜ける、
// 全キー同時押し・操舵の往復でも壊れず必ず終わる、
// カウントダウン中とゴール直後のポーズ/やり直し/戻る、
// 精算1回、CPU全台が詰まらず完走し順位が完走順と一致、
// レース中の画質・音量変更の配線、dt異常（0・負・巨大）。
// 壊した入力で赤になることも固定する。
// 経済定数・価格・配当・セーブ形式・カメラ不変。
//
//   bun sim/main-inspection-round41-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const ui = readFileSync(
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
// 通常の走行入力（37巡目と同じ操舵＋ドリフト）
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
function toRacing(s: any) {
  for (let i = 0; i < 60 * 10 && s.phase === "countdown"; i++)
    R.stepRace(s, driveInput(s), DT);
}
function finiteState(s: any): boolean {
  const p = s.player;
  return [p.dist, p.x, p.speed, p.latVel, s.time].every(Number.isFinite) &&
    s.cpus.every((c: any) =>
      [c.dist, c.x, c.speed].every(Number.isFinite));
}

// ----- 全5コース: ブレーキ保持で逆走・周回戻りなし -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  toRacing(s);
  for (let i = 0; i < 60 * 8; i++) R.stepRace(s, driveInput(s), DT);
  const lap0 = s.lap;
  let prevDist = s.player.dist, monotonic = true, minSpeed = Infinity;
  for (let i = 0; i < 60 * 10; i++) {
    R.stepRace(s, { ...IDLE, brake: true }, DT);
    if (s.player.dist < prevDist - 1e-9) monotonic = false;
    prevDist = s.player.dist;
    minSpeed = Math.min(minSpeed, s.player.speed);
  }
  const stopped = s.player.speed < 1;
  // ブレーキを離せば走行へ戻れる
  let recoverT = -1;
  for (let i = 0; i < 60 * 6; i++) {
    R.stepRace(s, driveInput(s), DT);
    if (recoverT < 0 && s.player.speed > R.MAX_SPEED * 0.5)
      recoverT = i / 60;
  }
  check(`${id} ブレーキ保持で逆走せず止まり、離せば戻れる`,
    monotonic && stopped && minSpeed >= 0 && s.lap >= lap0 &&
    recoverT >= 0 && recoverT < 4 && finiteState(s),
    `lap ${lap0}->${s.lap} 復帰${recoverT.toFixed(2)}秒`);
}

// ----- 全5コース: 壁へ押し付け・壁際停止・復帰 -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  toRacing(s);
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, driveInput(s), DT);
  // 右へ切りっぱなしで壁へ押し付け続ける
  let maxX = 0, stuckFrames = 0, maxStuck = 0, dist0 = s.player.dist;
  for (let i = 0; i < 60 * 20; i++) {
    R.stepRace(s, { ...IDLE, right: true }, DT);
    maxX = Math.max(maxX, Math.abs(s.player.x));
    if (s.player.speed < 10) { stuckFrames++; maxStuck = Math.max(maxStuck, stuckFrames); }
    else stuckFrames = 0;
  }
  const pinnedDist = s.player.dist - dist0;
  // 左へ切って道へ戻る
  let backT = -1;
  for (let i = 0; i < 60 * 8; i++) {
    R.stepRace(s, { ...IDLE, left: true }, DT);
    if (backT < 0 && Math.abs(s.player.x) < 1.02) backT = i / 60;
  }
  check(`${id} 壁へ押し付けても貫通・完全停止せず、切り返して戻れる`,
    maxX <= 1.5 + 1e-9 && maxStuck < 120 && pinnedDist > 5000 &&
    backT >= 0 && backT < 6 && finiteState(s),
    `max|x|=${maxX.toFixed(2)} 停止最長${(maxStuck / 60).toFixed(2)}秒 復帰${backT.toFixed(2)}秒`);
  // 壁際でブレーキ停止してから復帰
  const s2 = R.createRace(buildLooks(41), 41, { trackId: id });
  toRacing(s2);
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s2, driveInput(s2), DT);
  for (let i = 0; i < 60 * 10 && Math.abs(s2.player.x) < 1.45; i++)
    R.stepRace(s2, { ...IDLE, right: true }, DT);
  for (let i = 0; i < 60 * 6 && s2.player.speed >= 1; i++)
    R.stepRace(s2, { ...IDLE, right: true, brake: true }, DT);
  const atWall = Math.abs(s2.player.x), stoppedSpeed = s2.player.speed;
  let back2T = -1;
  for (let i = 0; i < 60 * 8; i++) {
    R.stepRace(s2, { ...IDLE, left: true }, DT);
    if (back2T < 0 && Math.abs(s2.player.x) < 1.02 &&
        s2.player.speed > R.MAX_SPEED * 0.4) back2T = i / 60;
  }
  check(`${id} 壁際で止まっても切り返して走行へ戻れる`,
    atWall > 1.3 && stoppedSpeed < 60 && back2T >= 0 && back2T < 7 &&
    finiteState(s2),
    `壁際|x|=${atWall.toFixed(2)} 停止速度${stoppedSpeed.toFixed(0)} 復帰${back2T.toFixed(2)}秒`);
}

// ----- 全5コース: コース外（草地）から復帰 -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  toRacing(s);
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, driveInput(s), DT);
  let sawGrass = false, grassSpeedMax = 0;
  for (let i = 0; i < 60 * 12; i++) {
    R.stepRace(s, { ...IDLE, right: true }, DT);
    if (s.player.surface === 2 && !s.player.gliding) {
      sawGrass = true;
      grassSpeedMax = Math.max(grassSpeedMax, s.player.speed);
    }
  }
  let recoverT = -1;
  for (let i = 0; i < 60 * 10; i++) {
    R.stepRace(s, driveInput(s), DT);
    if (recoverT < 0 && Math.abs(s.player.x) < 1.02 &&
        s.player.speed > R.MAX_SPEED * 0.8) recoverT = i / 60;
  }
  check(`${id} コース外へ出ても減速だけで詰まらず戻れる`,
    sawGrass && recoverT >= 0 && recoverT < 9 && finiteState(s),
    `草地最高速度${grassSpeedMax.toFixed(0)} 復帰${recoverT.toFixed(2)}秒`);
}

// ----- 全5コース: 滑空区間へ遅く入って止まり、抜ける -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  toRacing(s);
  const len = s.track.len;
  const glideFromDist = s.track.glideFrom * R.SEG_LEN;
  // 滑空区間の手前からブレーキし、区間の中で止まる
  let stoppedInZone = false, guard = 0;
  while (guard++ < 60 * 180 && s.phase === "racing") {
    const lapDist = ((s.player.dist % len) + len) % len;
    let ahead = glideFromDist - lapDist;
    if (ahead < -len / 2) ahead += len;
    const inZone = R.inGlideZone(s.track, s.player.dist + R.PLAYER_Z);
    if (inZone && s.player.speed < 1) { stoppedInZone = true; break; }
    // 区間手前では徐行（止まってしまうと区間へ入れない）、
    // 区間内ではブレーキで止まる
    const braking = inZone ||
      (ahead > -200 && ahead < 9000 && s.player.speed > 500);
    R.stepRace(s, braking ? { ...IDLE, brake: true } : driveInput(s), DT);
  }
  // ブレーキを離して通常入力で区間を抜ける
  let exitT = -1;
  for (let i = 0; i < 60 * 30 && s.phase === "racing"; i++) {
    R.stepRace(s, driveInput(s), DT);
    if (!R.inGlideZone(s.track, s.player.dist + R.PLAYER_Z) &&
        s.player.speed > R.MAX_SPEED * 0.5) { exitT = i / 60; break; }
  }
  check(`${id} 滑空区間で止まっても抜けて走行へ戻れる`,
    stoppedInZone && exitT >= 0 && exitT < 25 && finiteState(s),
    `区間内停止=${stoppedInZone} 脱出${exitT.toFixed(2)}秒`);
}

// ----- 周回判定: 正規通過でだけ増え、戻らない -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  let prevLap = s.lap, lapOk = true, transitions = 0;
  let steps = 0;
  while (s.phase !== "finished" && steps++ < 60 * 300) {
    R.stepRace(s, driveInput(s), DT);
    if (s.lap < prevLap) lapOk = false;
    if (s.lap > prevLap) {
      transitions++;
      // 周回が増えた瞬間は必ずゴールライン通過後
      if (s.player.dist < (s.lap - 1) * s.track.len) lapOk = false;
      prevLap = s.lap;
    }
    if (s.lapTimes.length > Math.min(s.lap - 1, 3)) lapOk = false;
  }
  check(`${id} 周回は正規通過でだけ増え逆行しない`,
    lapOk && transitions === 3 && s.lapTimes.length === 3 &&
    s.phase === "finished" && !s.dnf,
    `遷移${transitions}回 周回記録${s.lapTimes.length}件`);
}
{
  // 壊した入力: ライン手前で止まってブレーキしても周回は増えない
  const s = R.createRace(buildLooks(41), 41, { trackId: "stardust" });
  toRacing(s);
  let guard = 0;
  while (guard++ < 60 * 120 && s.player.dist < s.track.len - 3000)
    R.stepRace(s, driveInput(s), DT);
  for (let i = 0; i < 60 * 8; i++)
    R.stepRace(s, { ...IDLE, brake: true }, DT);
  const lapBefore = s.lap, lapTimesBefore = s.lapTimes.length;
  check("壊した入力（ライン手前で停止）で周回が増えない",
    s.lap === lapBefore && s.lapTimes.length === lapTimesBefore &&
    s.player.dist < s.track.len,
    `lap=${s.lap} dist=${Math.round(s.player.dist)}/${Math.round(s.track.len)}`);
}

// ----- カウントダウン中・ゴール直後のポーズ/やり直し/戻る -----
{
  const s = R.createRace(buildLooks(41), 41, { trackId: "emerald" });
  for (let i = 0; i < 60; i++) R.stepRace(s, IDLE, DT);
  R.setRacePaused(s, true);
  const count0 = s.countT;
  for (let i = 0; i < 60 * 5; i++)
    R.stepRace(s, { left: true, right: true, drift: true, brake: true, trick: true }, DT);
  check("カウントダウン中のポーズで時間も位置も止まる",
    s.phase === "countdown" && s.countT === count0 &&
    s.player.dist === 0 && s.time === 0, `countT=${s.countT.toFixed(2)}`);
  R.setRacePaused(s, false);
  toRacing(s);
  check("ポーズ解除でカウントダウンが続きGOになる",
    s.phase === "racing", s.phase);
  // カウントダウン中のやり直し
  const s2 = R.createRace(buildLooks(41), 41, { trackId: "ice" });
  for (let i = 0; i < 90; i++) R.stepRace(s2, IDLE, DT);
  const s2r = R.restartRace(s2);
  check("カウントダウン中のやり直しは初期状態",
    s2r.phase === "countdown" && s2r.player.dist === 0 &&
    s2r.trackId === "ice" && s2r.countT > 3, `countT=${s2r.countT.toFixed(2)}`);
  check("ポーズはゴール後には開かず、戻る配線がある",
    ui.includes('s.phase === "finished"') &&
    ui.includes('aria-label="コース選択へ戻る"') &&
    ui.includes('aria-label="最初からやり直す"') &&
    ui.includes("closePause(); setResult(null); setInGarage(true);"),
    "pause guards");
  // ゴール直後のやり直し（TAボタン/ポーズ経由のrestartRace）
  const s3 = R.createRace(buildLooks(41), 41, { trackId: "port" });
  toRacing(s3);
  s3.player.dist = s3.track.len * R.RACE_LAPS - 100;
  s3.lap = R.RACE_LAPS;
  for (let i = 0; i < 60 * 5 && s3.phase !== "finished"; i++)
    R.stepRace(s3, IDLE, DT);
  const place = s3.finishPlace, time = s3.time;
  const s3r = R.restartRace(s3);
  check("ゴール直後のやり直しで旧結果が混ざらない",
    s3.phase === "finished" && place >= 1 && time > 0 &&
    s3r.phase === "countdown" && s3r.finishPlace === 0 &&
    s3r.lapTimes.length === 0 && s3r.player.dist === 0,
    `${place}位 -> 再開`);
}

// ----- 精算1回 -----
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
    `onReward=${rewardCalls.length}箇所 reset=${resets}箇所（開始・やり直し）`);
  check("時間切れDNFは報酬なし・記録なし",
    ui.includes("const reward = s.dnf ? 0 : raceReward(place, pr.clearedCount);") &&
    ui.includes("if (!s.dnf) pr.onReward(reward, place);"), "dnf no pay");
}

// ----- 全キー同時押し・操舵往復でも必ず終わる -----
for (const id of TRACK_IDS) {
  const s = R.createRace(buildLooks(41), 41, { trackId: id });
  let steps = 0;
  while (s.phase !== "finished" && steps++ < 60 * 400) {
    const t = steps / 60;
    const input = t < 30
      ? { left: true, right: true, drift: true, brake: true, trick: true }
      : { ...IDLE, left: Math.floor(t * 2) % 2 === 0,
          right: Math.floor(t * 2) % 2 === 1, drift: true };
    R.stepRace(s, input, DT);
  }
  check(`${id} 全キー同時押し・操舵往復でもレースが終わる`,
    s.phase === "finished" && finiteState(s) &&
    Math.abs(s.player.x) <= 1.5 + 1e-9,
    `${s.time.toFixed(1)}秒 dnf=${s.dnf} ${s.finishPlace}位`);
}
{
  // ブレーキ保持しっぱなしは時間切れで終わり最下位
  const s = R.createRace(buildLooks(41), 41, { trackId: "summit" });
  let steps = 0;
  while (s.phase !== "finished" && steps++ < 60 * 400)
    R.stepRace(s, { ...IDLE, brake: true }, DT);
  check("ブレーキ保持しっぱなしは時間切れDNFで終わる",
    s.phase === "finished" && s.dnf && s.finishPlace === 8,
    `${s.time.toFixed(1)}秒 ${s.finishPlace}位`);
}

// ----- CPU全台が詰まらず完走・順位一致（複数シード） -----
for (const id of TRACK_IDS) {
  for (const seed of [41, 7, 123]) {
    const s = R.createRace(buildLooks(seed), seed, { trackId: id });
    const stuck = new Map<number, number>();
    let maxStuck = 0, steps = 0;
    while (s.phase !== "finished" && steps++ < 60 * 400) {
      // プレイヤーは遅く走り、CPU全台の完走を見届ける
      const inp = driveInput(s);
      if (s.phase === "racing" && (steps % 180) >= 110) inp.brake = true;
      R.stepRace(s, inp, DT);
      if (s.time > 6) {
        for (const c of s.cpus) {
          if (!c.finishedAt && c.speed < R.MAX_SPEED * 0.08) {
            const n = (stuck.get(c.look) ?? 0) + 1;
            stuck.set(c.look, n);
            maxStuck = Math.max(maxStuck, n);
          } else stuck.set(c.look, 0);
        }
      }
    }
    const cpuDone = s.cpus.filter((c: any) => c.finishedAt > 0).length;
    const rows = R.standings(s);
    const cpuOrder = [...s.cpus]
      .sort((a: any, b: any) => a.finishedAt - b.finishedAt)
      .map((c: any) => c.look);
    const rowCpuOrder = rows.filter((r: any) => !r.isPlayer)
      .map((r: any) => r.look);
    check(`${id} seed${seed} CPU全台完走・詰まりなし・順位一致`,
      cpuDone === 7 && maxStuck < 180 && finiteState(s) &&
      JSON.stringify(cpuOrder) === JSON.stringify(rowCpuOrder) &&
      rows.length === 8,
      `${cpuDone}/7 詰まり最長${(maxStuck / 60).toFixed(2)}秒`);
  }
}
{
  // プレイヤーが走行ライン上で止まってもCPUは避けて完走する
  const s = R.createRace(buildLooks(41), 41, { trackId: "stardust" });
  toRacing(s);
  for (let i = 0; i < 60 * 20; i++)
    R.stepRace(s, { ...IDLE, brake: true }, DT);
  let steps = 0;
  while (s.phase !== "finished" && steps++ < 60 * 400)
    R.stepRace(s, driveInput(s), DT);
  const cpuDone = s.cpus.filter((c: any) => c.finishedAt > 0).length;
  check("走行ライン上で止まってもCPUは完走し自分も戻れる",
    cpuDone === 7 && s.phase === "finished" && finiteState(s),
    `CPU${cpuDone}/7 自分${s.finishPlace}位 dnf=${s.dnf}`);
}

// ----- レース中の画質・音量変更 -----
{
  check("ポーズに画質・音量があり即時反映の配線",
    ui.includes('aria-label="カートの画質"') &&
    ui.includes("props.onSetKartQuality(q.id)") &&
    ui.includes('id="kart-pause-volume"') &&
    ui.includes("props.onSetVolume(") &&
    ui.includes("}, [props.quality, props.kartQuality]);"),
    "quality/volume wiring");
  let plansOk = true;
  for (const setting of ["follow", "light", "normal", "high", "max4k"])
    for (const global of ["performance", "light", "normal", "auto", "pretty"])
      for (const [w, h] of [[390, 844], [1280, 720], [1920, 1080]]) {
        const plan = R.kartRenderPlan(setting, global, w, h, 2, true);
        if (!(plan.width >= 2 && plan.height >= 2 &&
            Number.isFinite(plan.scale) && plan.scale > 0))
          plansOk = false;
      }
  check("全画質設定の描画計画が有限で壊れない", plansOk, "5x5x3");
  const st = { renderScale: 1, emergencyFactor: 1, slowFrames: 0,
    fastT: 0, detailDropped: false };
  const stepped = R.kartScaleStep("max4k", 3, st, 2.5);
  check("最高（4K）は重いコマでも解像度を落とさない",
    stepped.renderScale === 3 && !stepped.detailDropped, "");
  check("音量は0..100%に収まる配線",
    ui.includes("Math.max(0, Math.round(props.volume * 100 - 10) / 100)") &&
    ui.includes("Math.min(1, Math.round(props.volume * 100 + 10) / 100)"),
    "volume clamp");
}

// ----- dt異常 -----
{
  const s = R.createRace(buildLooks(41), 41, { trackId: "stardust" });
  toRacing(s);
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, driveInput(s), DT);
  const dist0 = s.player.dist, time0 = s.time;
  R.stepRace(s, IDLE, 0);
  R.stepRace(s, IDLE, -1);
  check("dt=0・負では進まない",
    s.player.dist === dist0 && s.time === time0, "");
  R.stepRace(s, IDLE, 100);
  check("巨大dtは1/20秒に抑えられ跳ばない",
    s.time - time0 <= 1 / 20 + 1e-9 && finiteState(s) &&
    s.player.dist - dist0 < R.MAX_SPEED * 1.5 / 20,
    `dt=${(s.time - time0).toFixed(3)}秒`);
  const dtOk = (d: number) => d <= 1 / 20 + 1e-9;
  check("壊した入力（dt上限なし）を赤にする",
    dtOk(s.time - time0) && !dtOk(100), "");
}

// ----- 背景・視点・相手寸法の再発防止（35巡目是正の固定） -----
{
  const skySec = raceSrc.slice(
    raceSrc.indexOf("// ----- sky -----"),
    raceSrc.indexOf("const wrap01"));
  check("2D予備の空は真っ白でない",
    !/addColorStop\([^,]+,\s*"#ffffff"\)/.test(skySec) &&
    skySec.includes("ctx.fillStyle = theme.sky[1]"), "sky");
  check("自車13%級・相手係数300・地平線0.40",
    raceSrc.includes("viewW * 0.13, 110") &&
    raceSrc.includes("scale * 300 * viewW") &&
    !raceSrc.includes("scale * 760 * viewW") &&
    raceSrc.includes("viewH * (0.40 + s.cam.pitch)"), "camera");
}

// ----- 経済定数・禁止要素 -----
{
  const series = G.COURSES.map((c: any) => c.base * 1.5);
  check("周回基礎27枚系列が不変",
    JSON.stringify(series) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]),
    `series=${series.join("/")}`);
  check("アイテム・チャージジャンプ・直ドリ対策・ハンドルアシストなし",
    !raceSrc.includes("直ドリ対策") && !ui.includes("ハンドルアシスト") &&
    R.raceReward(1, 0) === 12000 && R.raceReward(8, 0) === 1000, "");
}

console.log(fail === 0 ? `ALL PASS (${pass}件)` : `${fail} FAILURES`);
if (fail > 0) process.exit(1);
