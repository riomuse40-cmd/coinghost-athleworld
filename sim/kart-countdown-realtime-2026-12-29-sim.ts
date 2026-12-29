// 2026-12-29 ユーザー判定「カートレースが超バグってる」。
// 実画面で再現: 重いコマ後の間合い待ち（最大1.5秒）で
// 走行計算まで止まり、dt上限0.066秒で実時間が捨てられ、
// カウントダウン「3」が約30秒続くスローモーションだった。
// 間合い中も実時間ぶん走行を進め、描画だけ空ける形に
// 直したことを固定する。
import { readFileSync } from "node:fs";
import * as R from "../client/src/race.ts";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

const src = readFileSync(
  new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");

// 間合い中も走行を進める（描画だけ空ける）
check("間合い中もstepRaceを実時間ぶん進める",
  src.includes("if (nowMs < paceUntil) {") &&
  src.includes("const stepDt = Math.min(0.5, rawDt);") &&
  src.includes("stepRace(sPace, inputRef.current, sub);"),
  "pace stepping wired");
check("間合いで無条件returnしない",
  !src.includes("if (nowMs < paceUntil) return;"), "no bare pace return");
// 描画コマ側のステップ上限も実時間0.5秒
check("走行ステップ上限は実時間0.5秒（4/60で捨てない）",
  src.includes("accumulator = Math.min(rawDt, 0.5);") &&
  !src.includes("accumulator = Math.min(dt, 4 / 60);"),
  "step cap 0.5s");
// FPS表示は描いたコマの間隔基準
check("コマ数表示は描いたコマの間隔で数える",
  src.includes("const renderDt = lastRenderFrameAt > 0") &&
  src.includes("fpsEma += (1 / renderDt - fpsEma) * emaK;"),
  "honest fps");
// 間合いそのものは残す（重いコマ後の入力・合成の割り込み）
check("間合い待ち自体は残っている",
  R.kartRenderPaceWaitMs(5000) === 1500 &&
  src.includes("paceUntil = nowMs + kartRenderPaceWaitMs(heavyMs);"),
  "pace kept");

// 実入力相当: 重い端末（描画1.5秒間隔）でもカウントダウンが
// 実時間で終わる。1コマ=実時間1.5秒ぶんを上限0.5秒ずつ
// 間合い中rAF（約16ミリ秒間隔）で進める形を再現する。
const G = await import("../client/src/game.ts");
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
const pool = G.SKINS.filter((x: any) => x.id !== "akagitsune");
const looks = [lookOf("akagitsune", "あなた"),
  ...pool.slice(0, 7).map((x: any) => lookOf(x.id))];
const s = R.createRace(looks, 7, { trackId: "stardust" });
const input = { left: false, right: false, drift: false,
  brake: false, trick: false };
let realT = 0;
while (s.phase === "countdown" && realT < 30) {
  // 間合い中rAF: 16ミリ秒ごとに実時間ぶん進む
  const stepDt = Math.min(0.5, 0.016);
  const subCount = Math.max(1, Math.ceil(stepDt / (1 / 60)));
  for (let i = 0; i < subCount; i++)
    R.stepRace(s, input, stepDt / subCount);
  realT += 0.016;
}
check("重い端末でもカウントダウンは実時間約3.5秒で終わる",
  s.phase === "racing" && realT > 3 && realT < 4.5,
  `phase=${s.phase} realT=${realT.toFixed(2)}`);

// 壊した入力で赤: 旧方式（1.5秒ごとに0.066秒だけ進む）では
// 30秒たってもカウントダウンが終わらない
const sOld = R.createRace(looks, 7, { trackId: "stardust" });
let oldT = 0;
while (sOld.phase === "countdown" && oldT < 30) {
  R.stepRace(sOld, input, Math.min(0.066, 1.5));
  oldT += 1.5;
}
check("旧方式（間合いで計算停止+dt上限）は30秒でも始まらない",
  sOld.phase === "countdown", `phase=${sOld.phase} oldT=${oldT}`);

console.log(fail === 0 ? "ALL PASS" : `${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
