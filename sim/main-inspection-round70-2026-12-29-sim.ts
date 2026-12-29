// 検査70巡目（カート長時間放置・タイマー・時刻変更）
//   bun sim/main-inspection-round70-2026-12-29-sim.ts
const R: any = await import("../client/src/race.ts");
const G: any = await import("../client/src/game.ts");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const idle = { left: false, right: false, drift: false, brake: false, trick: false };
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
const looks = () => [lookOf("akagitsune", "じぶん"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((s: any) => lookOf(s.id))];

// 空白判定の境界: 重い描画（数秒）は進め、10秒超と
// 壊れた間隔はポーズ側へ倒す
check("空白 0.016秒は進める", R.kartGapNeedsPause(0.016) === false);
check("空白 4秒（重い描画の上限）は進める", R.kartGapNeedsPause(4) === false);
check("空白 10秒ちょうどは進める", R.kartGapNeedsPause(10) === false);
check("空白 10.01秒はポーズ", R.kartGapNeedsPause(10.01) === true);
check("空白 8時間（スリープ）はポーズ", R.kartGapNeedsPause(8 * 3600) === true);
check("空白 NaNはポーズ", R.kartGapNeedsPause(NaN) === true);
check("空白 Infinityはポーズ", R.kartGapNeedsPause(Infinity) === true);

// ポーズ中はカウントダウンも走行時間も進まない
{
  const s = R.createRace(looks(), 7, { trackId: "stardust" });
  R.setRacePaused(s, true);
  const countT = s.countT;
  for (let i = 0; i < 60 * 60; i++) R.stepRace(s, idle, 1 / 60);
  check("ポーズ1時間ぶん カウントダウン不変",
    s.countT === countT && s.phase === "countdown" && s.time === 0,
    `countT=${s.countT} phase=${s.phase}`);
  R.setRacePaused(s, false);
  for (let i = 0; i < 60 * 4; i++) R.stepRace(s, idle, 1 / 60);
  check("ポーズ解除後はカウントダウンが進み走行開始",
    s.phase === "racing" && s.time > 0, `phase=${s.phase} time=${s.time.toFixed(2)}`);
}

// 放置（無操作）レースは制限時間でDNFになり、以後
// 何時間進めても時刻・順位が巻き戻らない
{
  const s = R.createRace(looks(), 8, { trackId: "stardust" });
  const limit = R.raceTimeLimit(s.track);
  let guard = 0;
  while (s.phase !== "finished" && guard++ < 60 * 600) R.stepRace(s, idle, 1 / 60);
  check("放置レースは制限時間でDNF終了",
    s.phase === "finished" && s.dnf === true && s.time > limit &&
    s.time < limit + 1,
    `time=${s.time.toFixed(2)} limit=${limit.toFixed(2)} place=${s.finishPlace}`);
  const t0 = s.time, place0 = s.finishPlace;
  for (let i = 0; i < 60 * 3600; i++) R.stepRace(s, idle, 1 / 60);
  check("終了後1時間ぶん進めても時刻・順位不変",
    s.time === t0 && s.finishPlace === place0 && s.dnf === true);
}

// 壊れたdt（負・NaN・巨大）で時刻が負・爆発しない
{
  const s = R.createRace(looks(), 9, { trackId: "emerald" });
  for (let i = 0; i < 60 * 4; i++) R.stepRace(s, idle, 1 / 60);
  const t0 = s.time;
  R.stepRace(s, idle, -3600);
  R.stepRace(s, idle, NaN);
  check("負・NaNのdtで時刻が進まない・壊れない",
    s.time === t0 && Number.isFinite(s.time), `time=${s.time}`);
  R.stepRace(s, idle, 8 * 3600);
  check("巨大dt1回は1/20秒までしか進まない",
    s.time - t0 <= 1 / 20 + 1e-9, `進み=${(s.time - t0).toFixed(4)}`);
}

// ラップ合計と合計タイムの一致（サーバー検証の前提）
{
  const s = R.createRace(looks(), 10, { trackId: "ice", mode: "ta" });
  // 一定速度で完走させるため距離を直接進めるのではなく、
  // ラップ境界の判定だけを距離操作で確認する
  s.phase = "racing";
  const len = s.track.len;
  for (const [dist, t] of [[len + 1, 40], [len * 2 + 1, 81], [len * 3 + 1, 123]] as const) {
    s.player.dist = dist; s.time = t - 1 / 60;
    R.stepRace(s, idle, 1 / 60);
  }
  const sum = s.lapTimes.reduce((a: number, b: number) => a + b, 0);
  check("ラップ3本の合計=完走タイム",
    s.lapTimes.length === 3 && Math.abs(sum - s.time) < 0.05 &&
    s.phase === "finished" && !s.dnf,
    `laps=${s.lapTimes.map((v: number) => v.toFixed(2)).join("/")} sum=${sum.toFixed(2)} time=${s.time.toFixed(2)}`);
  check("TAゴーストサンプルは時刻順に増えるだけ",
    s.recSamples.every((v: number[], i: number, a: number[][]) =>
      i === 0 || v[0] >= a[i - 1][0] - 5));
}

// 端末時計の巻き戻し・進み過ぎ（TA記録の保存時刻）で
// ベスト判定が壊れない: 判定はタイムのみ、atは表示用
{
  const base = { time: 100, bestLap: 32, lapTimes: [33, 33, 34],
    samples: [[0, 0, 0, 0], [400000, 0, 0, 0]],
    skin: "akagitsune", kart: "standard", name: "じぶん", dnf: false };
  const prev = { ...base, at: Date.now() };
  const rewound = R.taBestUpdate(prev, { ...base, time: 99, at: 0 });
  check("時計巻き戻し（at=0）でも速い記録はベスト更新",
    rewound.isBest === true && rewound.best.time === 99);
  const future = R.taBestUpdate(prev, { ...base, time: 101, at: Date.now() + 10 * 365 * 86400e3 });
  check("時計進み過ぎ（at=10年後）でも遅い記録は更新しない",
    future.isBest === false && future.best.time === 100);
  const broken = R.taBestUpdate(prev, { ...base, time: -5, at: NaN });
  check("負タイム・NaN時刻は記録にならない",
    broken.isBest === false && broken.best.time === 100);
}

// タイム表示の境界（放置後の大きな時刻・壊れた値）
check("表示 59.999秒は0:60にならない", R.raceTimeText(59.999) === "1:00.00",
  R.raceTimeText(59.999));
check("表示 制限時間級は分:秒.百分", /^\d+:\d\d\.\d\d$/.test(R.raceTimeText(184.32)),
  R.raceTimeText(184.32));
check("表示 NaN・負は0:00.00",
  R.raceTimeText(NaN) === "0:00.00" && R.raceTimeText(-3600) === "0:00.00");

// 報酬は順位のみで決まり、放置DNFは呼び出し側で0
// （race-uiのclaimed 1回精算と対）。壊れた順位でも有限
check("報酬 1位>8位、壊れた順位でも有限",
  R.raceReward(1, 0) > R.raceReward(8, 0) &&
  Number.isFinite(R.raceReward(NaN, NaN)) &&
  Number.isFinite(R.raceReward(999, 999)));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
