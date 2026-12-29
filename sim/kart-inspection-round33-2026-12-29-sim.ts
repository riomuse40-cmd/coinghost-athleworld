// 検査33巡目（kart観点、SPEC-2026-12-24.3）残り項目。
// 直前main33で全5コース完走・空中操舵・追いつき上限・
// kart-4k-390赤5件は閉じているため重複させず、残りの
// コース選択の地図/アイコンと画質表示、結果精算が
// 1回だけ、Escapeポーズのやり直し・選択へ戻る、
// 最高画質設定、ドリフトShiftのみを固定する。
// 壊した入力で判定が赤になることも固定する。
//
//   bun sim/kart-inspection-round33-2026-12-29-sim.ts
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
const DT = 1 / 60;
const IDLE = { left: false, right: false, drift: false, brake: false, trick: false };

function lookOf(skinId: string): any {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
function looks() {
  const pool = G.SKINS.filter((s: any) => s.id !== "akagitsune");
  return [lookOf("akagitsune"), ...pool.slice(0, 7).map((s: any) => lookOf(s.id))];
}
// カウントダウンを終えて速度が出るまで走らせる
function racingState() {
  const s = R.createRace(looks(), 33, { trackId: "stardust" });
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

// ----- ドリフトはShiftのみ -----
check("操舵だけではドリフトしない",
  !driftSeen({ ...IDLE, right: true }));
check("トリック(↑/W/Space/Z/X相当)+操舵ではドリフトしない",
  !driftSeen({ ...IDLE, right: true, trick: true }));
check("ブレーキ+操舵ではドリフトしない",
  !driftSeen({ ...IDLE, left: true, brake: true }));
check("Shift相当(drift)だけ・操舵なしではドリフトしない",
  !driftSeen({ ...IDLE, drift: true }));
check("Shift相当(drift)+操舵でドリフトする",
  driftSeen({ ...IDLE, right: true, drift: true }));
// キーボード配線: input.driftを立てるキーはshiftだけ
const driftKeys = [...ui.matchAll(/k === "([^"]+)"\) input\.drift/g)]
  .map((m) => m[1]);
check("キーボードでdriftを立てるのはshiftだけ",
  JSON.stringify(driftKeys) === JSON.stringify(["shift"]),
  driftKeys.join(","));
check("走行側のドリフト開始はinput.drift必須(2箇所とも)",
  (raceSrc.match(/input\.drift && steer !== 0/g) ?? []).length === 2);
// 壊した入力: 判定器がShiftなしドリフトを赤にできる
check("壊した入力(Shiftなしでドリフトしたと偽る)は赤になる",
  driftSeen({ ...IDLE, right: true }) !== true);

// ----- 結果精算は1回だけ -----
// claimedRefを立ててからonRewardする順序で、両モードとも
// その内側にあり、リセットは開始/やり直しだけ
const claimAt = ui.indexOf("if (s.phase === \"finished\" && !claimedRef.current)");
const claimSet = ui.indexOf("claimedRef.current = true;", claimAt);
const rewardCalls = [...ui.matchAll(/pr\.onReward\(/g)].map((m) => m.index ?? 0);
check("精算はclaimedRefを立ててから報酬を渡す",
  claimAt > 0 && claimSet > claimAt &&
  rewardCalls.length === 2 && rewardCalls.every((i) => i > claimSet),
  `onReward=${rewardCalls.length}箇所`);
const resets = [...ui.matchAll(/claimedRef\.current = false;/g)].length;
check("claimedRefのリセットは開始とやり直しの2箇所だけ",
  resets === 2, `${resets}箇所`);
// 完走後に何コマ進めても順位・タイム・周回記録は不変
{
  const s = racingState();
  // ゴール直前へ置いて実入力で越える
  const total = s.track.len * R.RACE_LAPS;
  s.player.dist = total - 50;
  s.lap = R.RACE_LAPS;
  for (let i = 0; i < 60 * 10 && s.phase !== "finished"; i++)
    R.stepRace(s, IDLE, DT);
  const place = s.finishPlace, time = s.time;
  const laps = s.lapTimes.length;
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, IDLE, DT);
  check("完走後の追加コマで順位・タイム・周回記録が変わらない",
    s.phase === "finished" && s.finishPlace === place &&
    s.time === time && s.lapTimes.length === laps,
    `${place}位 ${time.toFixed(2)}秒 周回記録${laps}件`);
}

// ----- Escapeポーズのやり直し・選択へ戻る -----
{
  const s = racingState();
  R.setRacePaused(s, true);
  const t = s.time, d = s.player.dist;
  for (let i = 0; i < 120; i++) R.stepRace(s, IDLE, DT);
  check("ポーズ中は時間が止まる", s.time === t && s.player.dist === d);
  const r = R.restartRace(s);
  check("やり直しは同じコースでカウントダウンから",
    r.trackId === s.trackId && r.phase === "countdown" &&
    r.time === 0 && r.player.dist < s.player.dist,
    `${r.trackId} ${r.phase}`);
}
check("ポーズにやり直し・コース選択へ戻る・画質・音量がある",
  ui.includes('aria-label="最初からやり直す"') &&
  ui.includes('aria-label="コース選択へ戻る"') &&
  ui.includes("onClick={restartFromPause}") &&
  ui.includes("setInGarage(true)") &&
  ui.includes('aria-label="カートの画質"') &&
  ui.includes('aria-label="効果音の音量"'));
// 実画面で見つけた失点: 軽量画質ではbox-shadow無効化で
// ring表示が消え選択中画質が見えなかった→outlineへ。
// ポーズ盤面が画面より高いと見出し上部が切れて
// スクロールでも届かなかった→m-auto中央寄せへ
check("選択中画質はoutlineで見える(ring依存なし)",
  ui.includes('outline-4 outline-[#ffd93b]'));
check("ポーズ盤面はm-autoで上部が切れない",
  ui.includes('className="m-auto w-full max-w-[520px]'));
check("Escapeはポーズ開閉に配線されている",
  ui.includes('e.key === "Escape"') && ui.includes("openPause()") &&
  ui.includes("closePause()"));

// ----- コース選択の地図/アイコンと画質表示 -----
check("選択中コースの大地図と全コースの小地図がある",
  ui.includes("<TrackThumb trackId={props.raceTrack} large") &&
  ui.includes("<TrackThumb trackId={tr.id}") &&
  ui.includes('aria-label="コースの形と景色"'));
check("コース選択に現在のカート画質が表示される",
  ui.includes("カートの画質：{KART_QUALITY_OPTIONS.find"));
const max = R.KART_QUALITY_OPTIONS.find((q: any) => q.id === "max4k");
check("最高画質は最高（4K）で解像度を落とさない説明",
  !!max && max.name.includes("4K") && max.desc.includes("3840×2160") &&
  max.desc.includes("落とさない"), max?.name ?? "なし");
check("最高画質ではコース地図が詳細表示(rich)になる",
  ui.includes('props.kartQuality === "max4k"'));
// 全コースに地図の素(形・滑空区間・ジャンプ台)がある
for (const tr of G.RACE_TRACKS) {
  const t = R.trackById(tr.id);
  const art = R.courseCardArt(t, true);
  check(`${tr.id} コース形状が地図に描ける`,
    t.len > 0 && art.outline.length > 10 && art.glide.length > 0 &&
    art.ramps.length >= 2,
    `len=${Math.round(t.len)} outline=${art.outline.length} ` +
    `glide=${art.glide.length} ramps=${art.ramps.length}`);
}

// 2026-12-29追加判定: 視点位置が変・背景が真っ白(再発)
// 画質変更で描画器を作り直さず、探査コンテキストは
// 一度だけ、喪失時は復帰で作り直し、下地は暗色。
// レース状態が変わったらカメラ高さを初期化する
const race3dSrc = readFileSync(
  new URL("../client/src/race3d.ts", import.meta.url), "utf8");
check("探査用WebGLコンテキストは一度だけ",
  race3dSrc.includes("softwareRendererCache"));
check("画質変更で描画器を使い回す",
  ui.includes("rendererRef.current && !rendererRef.current.isContextLost()") &&
  ui.includes("renderer?.setQuality(provisional.quality"));
check("コンテキスト喪失から復帰して作り直す",
  ui.includes('"webglcontextlost"') && ui.includes("e.preventDefault()") &&
  ui.includes("if (!renderer && !fallbackCtx)"));
check("描画先の下地は暗色で真っ白にならない",
  ui.includes('className="absolute inset-0 bg-[#141b3d]"'));
check("レース状態が変わったらカメラ高さを初期化",
  race3dSrc.includes("if (s !== this.lastState)") &&
  race3dSrc.includes("this.camY = Number.NaN;"));

// 経済定数不変(報酬表)
check("報酬1位12000・8位1000が不変",
  R.raceReward(1, 0) === 12000 && R.raceReward(8, 0) === 1000,
  `${R.raceReward(1, 0)}/${R.raceReward(8, 0)}`);

console.log(fail === 0 ? `ALL PASS (${pass}件)` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
