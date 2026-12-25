// カートのエスケープポーズ（packet kart-escape-pause-2026-12-25,
// SPEC-2026-12-24.2）: レース中にポーズを開くと時間・自車と
// CPUの位置・順位が止まり、画質（カート画質の全段階）と音量の
// 変更が既存設定と同じ保存経路（セーブ）へ残り、最初から
// やり直すと同じコース・同じ構成で時間・順位・周回が初期化
// され、ポーズを閉じた直後に位置の跳び・時間の飛びがない
// ことを数値で直接assertする。選択画面から戻る操作と
// エスケープキーの分岐は実画面（プローブ実入力）で確認し、
// ここでは分岐の前提（ガレージでは閉じ、走行中はポーズ、
// ポーズ中は再開）になる状態遷移を数値で固定する。
//
//   bun sim/kart-escape-pause-2026-12-25-sim.ts
import { G, canvasStub, cb, check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");

const INPUT = { left: false, right: true, drift: false, brake: false, trick: false };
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
function makeRace() {
  const looks = [lookOf("akagitsune", "きつね"),
    ...G.SKINS.slice(1, 8).map((s: any) => lookOf(s.id))];
  return R.createRace(looks, 4242, { trackId: "stardust", mode: "gp" });
}
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
function pilot(s: any) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  const lane = clamp(
    Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
    Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
  return { left: steer < 0, right: steer > 0, drift: false, brake: false, trick: false };
}
function driveToRacing(s: any, seconds: number) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) R.stepRace(s, pilot(s), 1 / 60);
}
const snap = (s: any) => ({
  time: s.time, countT: s.countT, phase: s.phase, lap: s.lap,
  place: R.playerPlace(s),
  order: R.standings(s).map((r: any) => r.look).join(","),
  playerDist: s.player.dist, playerX: s.player.x,
  playerSpeed: s.player.speed,
  cpuDists: s.cpus.map((c: any) => c.dist),
  cpuSpeeds: s.cpus.map((c: any) => c.speed),
});

// ---------- ポーズ中は時間・位置・順位が止まる ----------
{
  const s = makeRace();
  driveToRacing(s, 3.45 + 6); // カウントダウン後、走行中
  check("前提: 走行中で時間と位置が進んでいる",
    s.phase === "racing" && s.time > 5 && s.player.dist > 0 &&
      s.cpus.every((c: any) => c.dist > 0),
    `phase=${s.phase} time=${s.time.toFixed(3)} playerDist=${s.player.dist.toFixed(1)}`);
  const before = snap(s);
  const canPause = typeof R.setRacePaused === "function";
  check("ポーズの開閉がレース状態へ反映される入口がある", canPause,
    canPause ? "setRacePaused あり" : "setRacePaused なし（是正前）");
  if (canPause) R.setRacePaused(s, true);
  // ポーズ中に10秒ぶんの入力と更新が来ても何も進まない
  for (let i = 0; i < 600; i++) R.stepRace(s, INPUT, 1 / 60);
  const during = snap(s);
  check("ポーズ中は時間が止まる（差0）",
    during.time === before.time && during.countT === before.countT,
    `time ${before.time} -> ${during.time}`);
  check("ポーズ中は自車の位置と速度が止まる（差0）",
    during.playerDist === before.playerDist &&
      during.playerX === before.playerX &&
      during.playerSpeed === before.playerSpeed,
    `dist ${before.playerDist} -> ${during.playerDist}, x ${before.playerX} -> ${during.playerX}`);
  check("ポーズ中はCPU全車の位置と速度が止まる（差0）",
    during.cpuDists.every((d: number, i: number) => d === before.cpuDists[i]) &&
      during.cpuSpeeds.every((v: number, i: number) => v === before.cpuSpeeds[i]),
    `cpu0 dist ${before.cpuDists[0]} -> ${during.cpuDists[0]}`);
  check("ポーズ中は順位と周回が変わらない",
    during.place === before.place && during.order === before.order &&
      during.lap === before.lap && during.phase === before.phase,
    `place=${before.place}->${during.place} order=${during.order} lap=${during.lap}`);

  // ---------- 復帰直後に跳び・飛びがない ----------
  if (canPause) R.setRacePaused(s, false);
  const resumeFrom = snap(s);
  R.stepRace(s, IDLE, 1 / 60);
  const afterOne = snap(s);
  const timeDelta = afterOne.time - resumeFrom.time;
  const distDelta = afterOne.playerDist - resumeFrom.playerDist;
  const maxDistDelta = resumeFrom.playerSpeed / 60 + 60; // 加速ぶんの余裕
  check("再開直後の1更新で時間が飛ばない（1/60秒ぶんだけ）",
    Math.abs(timeDelta - 1 / 60) < 1e-9,
    `timeDelta=${timeDelta}`);
  check("再開直後の1更新で位置が跳ばない",
    distDelta >= 0 && distDelta <= maxDistDelta &&
      Math.abs(afterOne.playerX - resumeFrom.playerX) < 0.2,
    `distDelta=${distDelta.toFixed(2)} 上限=${maxDistDelta.toFixed(2)}`);
  // 再開後は通常どおり進む
  driveToRacing(s, 2);
  check("再開後はレースが通常どおり進む",
    s.time > afterOne.time + 1.9 && s.player.dist > afterOne.playerDist,
    `time=${s.time.toFixed(3)} dist=${s.player.dist.toFixed(1)}`);
}

// ---------- カウントダウン中もポーズで止まる ----------
{
  const s = makeRace();
  for (let i = 0; i < 60; i++) R.stepRace(s, IDLE, 1 / 60);
  const countBefore = s.countT;
  if (typeof R.setRacePaused === "function") R.setRacePaused(s, true);
  for (let i = 0; i < 600; i++) R.stepRace(s, INPUT, 1 / 60);
  check("カウントダウン中のポーズで残り時間が止まる（差0）",
    s.phase === "countdown" && s.countT === countBefore && s.time === 0,
    `countT ${countBefore} -> ${s.countT}`);
  if (typeof R.setRacePaused === "function") R.setRacePaused(s, false);
  R.stepRace(s, IDLE, 1 / 60);
  check("カウントダウンの再開直後に時間が飛ばない",
    Math.abs((countBefore - s.countT) - 1 / 60) < 1e-9,
    `countT=${s.countT}`);
}

// ---------- 最初からやり直す: 同じ構成で初期化 ----------
{
  const s = makeRace();
  driveToRacing(s, 3.45 + 20);
  const midPlace = R.playerPlace(s);
  const canRestart = typeof R.restartRace === "function";
  check("やり直しの入口がある", canRestart,
    canRestart ? "restartRace あり" : "restartRace なし（是正前）");
  const fresh = canRestart ? R.restartRace(s) : s;
  check("やり直しで時間・周回・順位の元が初期化される",
    fresh !== s && fresh.time === 0 && fresh.lap === 1 &&
      fresh.lapTimes.length === 0 && fresh.phase === "countdown" &&
      fresh.countT === 3.45 && fresh.finishPlace === 0 &&
      fresh.dnf === false && fresh.recSamples.length === 0,
    `time=${fresh.time} lap=${fresh.lap} phase=${fresh.phase} countT=${fresh.countT} やり直し前の順位=${midPlace}`);
  check("やり直しで自車とCPUがスタート位置へ戻る",
    fresh.player.dist === 0 && fresh.player.speed === 0 &&
      fresh.cpus.length === 7 &&
      fresh.cpus.every((c: any, i: number) =>
        c.dist === 500 + i * 420 && c.speed === 0 && c.finishedAt === 0),
    `playerDist=${fresh.player.dist} cpu0=${fresh.cpus[0]?.dist}`);
  check("やり直しでも同じコース・同じ構成・同じ種",
    fresh.trackId === s.trackId && fresh.mode === s.mode &&
      fresh.seed === s.seed && fresh.looks.length === s.looks.length &&
      fresh.looks.every((l: any, i: number) =>
        l.id === s.looks[i].id && l.name === s.looks[i].name) &&
      fresh.tire === s.tire && fresh.kite === s.kite,
    `track=${fresh.trackId} seed=${fresh.seed} looks=${fresh.looks.length}`);
  check("やり直し後のレースはポーズ状態を引き継がない",
    fresh.paused === false,
    `paused=${fresh.paused}`);
  // やり直し前のレースは報酬・記録の精算対象にならない:
  // 精算は finished への遷移でだけ起き、やり直しは未完走の
  // 状態を捨てて新しい状態へ替える。捨てた側が後から
  // finished になる経路（更新）がUI側に残らないことは
  // 実画面確認と合わせて固定し、ここでは未精算のまま
  // 捨てられること（finishPlace=0・dnf=false）を数値で見る。
  check("やり直し前のレースは未精算のまま捨てられる",
    s.phase === "racing" && s.finishPlace === 0 && s.dnf === false,
    `phase=${s.phase} finishPlace=${s.finishPlace}`);
}

// ---------- 画質と音量: 既存設定と同じ保存経路 ----------
{
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  // カート画質の全段階（最高画質を含む）が設定へ残り、
  // セーブの往復（保存→読み直し）でも同じ値になる
  let qualityBad = 0;
  for (const q of R.KART_QUALITY_OPTIONS) {
    g.setKartQuality(q.id);
    const roundTrip = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
    if (g.save.kartQuality !== q.id || roundTrip.kartQuality !== q.id)
      qualityBad++;
  }
  check("カート画質の全段階が保存と読み直しで残る",
    qualityBad === 0,
    `段階=${R.KART_QUALITY_OPTIONS.map((q: any) => q.id).join("/")} 不一致=${qualityBad}`);
  // 画質変更は描画計画へその場で反映される（最高画質は
  // 3840x2160相当の画素数、軽量はそれより小さい）
  const maxPlan = R.kartRenderPlan("max4k", "normal", 1280, 800, 1, false);
  const lightPlan = R.kartRenderPlan("light", "normal", 1280, 800, 1, false);
  check("最高画質の描画計画は3840x2160相当で軽量より大きい",
    maxPlan.width * maxPlan.height >= 3840 * 2160 * 0.98 &&
      lightPlan.width * lightPlan.height < maxPlan.width * maxPlan.height,
    `max=${maxPlan.width}x${maxPlan.height} light=${lightPlan.width}x${lightPlan.height}`);

  // 音量: 設定として保存され、読み直しでも残り、範囲外は丸まる
  const canVolume = typeof g.setVolume === "function";
  check("音量の設定入口がある", canVolume,
    canVolume ? "setVolume あり" : "setVolume なし（是正前）");
  if (canVolume) {
    g.setVolume(0.35);
    const roundTrip = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
    check("音量の変更が保存と読み直しで残る",
      Math.abs(g.save.volume - 0.35) < 1e-9 &&
        Math.abs(roundTrip.volume - 0.35) < 1e-9,
      `volume=${g.save.volume} 読み直し=${roundTrip.volume}`);
    g.setVolume(2);
    const over = g.save.volume;
    g.setVolume(-1);
    check("音量は0から1の範囲へ丸まる",
      over === 1 && g.save.volume === 0,
      `上限=${over} 下限=${g.save.volume}`);
    // 音量0でも消音の切替とは独立（音量を戻せば鳴る設定に戻る）
    g.setVolume(0.6);
    check("音量を戻すと保存値も戻る",
      Math.abs(g.save.volume - 0.6) < 1e-9 && g.save.muted === false,
      `volume=${g.save.volume} muted=${g.save.muted}`);
  }
  // 音量変更は画面表示へも届く（表示の重複判定キーに
  // 音量がないと、塔が止まっているカートのポーズ中は
  // 変更が画面へ出ないままになる。実画面で実測）
  {
    let lastHud: any = null;
    const g2: any = new G.Game(canvasStub, G.defaultSave(),
      { ...cb, onHud: (h: any) => { lastHud = h; } });
    g2.started = true;
    g2.emitHud(); // 表示済みの状態を作ってから変える
    g2.setVolume(0.4);
    check("音量変更が画面表示へ届く",
      lastHud !== null && Math.abs(lastHud.volume - 0.4) < 1e-9,
      `hud.volume=${lastHud?.volume}`);
    g2.setVolume(0.7);
    check("音量の再変更も画面表示へ届く",
      Math.abs(lastHud.volume - 0.7) < 1e-9,
      `hud.volume=${lastHud?.volume}`);
  }
  // 旧セーブ（音量キーなし）は既定の音量で読める
  const legacy = G.normalizeSave({ ...G.defaultSave(), volume: undefined });
  check("音量キーのない旧セーブも既定値で読める",
    typeof legacy.volume === "number" && legacy.volume > 0 && legacy.volume <= 1,
    `volume=${legacy.volume}`);
}

finish();
