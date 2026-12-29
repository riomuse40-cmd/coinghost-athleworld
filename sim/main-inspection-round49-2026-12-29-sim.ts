// 検査49巡目（カート再入場・繰り返し深掘り、SPEC-2026-12-24.3）。
//   bun sim/main-inspection-round49-2026-12-29-sim.ts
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

// 検査49巡目（カート再入場・繰り返し深掘り）。
// 開始→ポーズ→やり直し→選択へ戻る→再入場の繰り返しで
// 前回の状態・順位・精算が混ざらないこと、TA再挑戦の
// 記録保持、オンライン失敗後の復帰、画質・音量の
// 再読み込み保持、ドリフト解除とジャンプ台通過後の
// 走行復帰、二重開始・文脈変化・ランキング応答交錯の
// ガード（race-uiソース）を固定する。
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (t: string) => ({ width: String(t).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern") return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  }, set() { return true; },
});
const canvasStub: any = { width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {} };
(globalThis as any).window = { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: "http://sim/", origin: "http://sim" }, history: { pushState() {}, replaceState() {} },
  getComputedStyle: () => ({ getPropertyValue: () => "" }), scrollTo() {}, scrollX: 0, scrollY: 0 };
(globalThis as any).document = { createElement: () => ({ ...canvasStub, style: {} }), fonts: undefined, hidden: false,
  addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, activeElement: null,
  documentElement: { hasAttribute: () => false, getAttribute: () => null, setAttribute() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} } },
  body: { style: {}, classList: { add() {}, remove() {} } } };
Object.defineProperty(globalThis, "navigator", { value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true });
(globalThis as any).localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver = class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };
const fs = await import("node:fs");
function driveInput(s: any) {
  const p = s.player;
  if (s.phase === "countdown") return { ...IDLE, drift: s.countT <= 2.3 };
  const curveMid = R.curveAt(p.dist + R.PLAYER_Z + 1400, s.track);
  const targetX = clamp(curveMid * 0.16, -0.55, 0.55);
  const wantLat = clamp((targetX - p.x) * 2.2, -1.4, 1.4);
  const steer = p.latVel < wantLat - 0.12 ? 1 : p.latVel > wantLat + 0.12 ? -1 : 0;
  const wantDrift = Math.abs(curveMid) > 1.7 &&
    Math.sign(curveMid) === (steer || Math.sign(curveMid)) &&
    p.speed > R.MAX_SPEED * 0.55 && !p.gliding;
  return { left: steer < 0, right: steer > 0, drift: wantDrift, brake: false, trick: false };
}
const fresh = (s: any) =>
  s.phase === "countdown" && s.time === 0 && s.lap === 1 &&
  s.lapTimes.length === 0 && s.finishPlace === 0 && !s.dnf &&
  s.player.dist === 0 && s.player.speed === 0 && s.player.coins === 0 &&
  s.player.charge === 0 && s.player.boostT === 0 && !s.player.drifting &&
  s.player.airT === 0 && s.player.height === 0 && !s.player.gliding &&
  s.cpus.every((c: any) => !c.finishedAt && c.coins === 0) &&
  s.recSamples.length === 0 && !s.paused;

// 開始→走行→ポーズ→再開→やり直し を5回繰り返しても混ざらない
{
  let s: any = R.createRace(buildLooks(7), 7, { trackId: "stardust" });
  let okAll = true, notes: string[] = [];
  for (let cycle = 0; cycle < 5; cycle++) {
    if (!fresh(s)) { okAll = false; notes.push(`cycle${cycle} not fresh`); }
    for (let i = 0; i < 60 * 12; i++) R.stepRace(s, driveInput(s), 1 / 60);
    if (!(s.phase === "racing" && s.player.dist > 0)) { okAll = false; notes.push(`cycle${cycle} not racing`); }
    R.setRacePaused(s, true);
    const frozen = s.time, frozenDist = s.player.dist;
    for (let i = 0; i < 120; i++) R.stepRace(s, driveInput(s), 1 / 60);
    if (s.time !== frozen || s.player.dist !== frozenDist) { okAll = false; notes.push(`cycle${cycle} pause moved`); }
    R.setRacePaused(s, false);
    for (let i = 0; i < 60 * 3; i++) R.stepRace(s, driveInput(s), 1 / 60);
    s = R.restartRace(s);
  }
  check("repeat-start-pause-restart-clean", okAll && fresh(s), notes.join(","));
  check("restart-keeps-course-field-seed", s.trackId === "stardust" && s.cpus.length === 7 && s.seed === 7);
}

// コース・モードを替えて再入場しても前回が混ざらない
{
  const tracks = ["stardust", "emerald", "ice", "port", "summit"];
  let okAll = true;
  for (const [i, t] of tracks.entries()) {
    const mode = i % 2 ? "ta" : "gp";
    const s: any = R.createRace(mode === "ta" ? [lookOf("akagitsune")] : buildLooks(i + 1),
      i + 1, { trackId: t, mode });
    if (!fresh(s) || s.trackId !== t || s.mode !== mode ||
        (mode === "ta" ? s.cpus.length !== 0 : s.cpus.length !== 7)) okAll = false;
    for (let k = 0; k < 60 * 8; k++) R.stepRace(s, driveInput(s), 1 / 60);
    const s2: any = R.restartRace(s);
    if (!fresh(s2) || s2.trackId !== t || s2.mode !== mode) okAll = false;
  }
  check("reenter-each-course-mode-clean", okAll);
}

// 完走→もう一度（restartRace）で順位・記録が混ざらず、精算は1回ぶん
{
  const s: any = R.createRace(buildLooks(3), 3, { trackId: "ice" });
  let steps = 0;
  while (s.phase !== "finished" && steps++ < 60 * 400) R.stepRace(s, driveInput(s), 1 / 60);
  const place = s.finishPlace;
  const s2: any = R.restartRace(s);
  check("finish-then-retry-clean", s.phase === "finished" && place >= 1 && fresh(s2),
    `place=${place} time=${s.time.toFixed(1)}`);
  const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
  const g: any = new G.Game(canvasStub,
    G.normalizeSave(JSON.parse(JSON.stringify({ ...G.defaultSave(), coins: 1000 }))), cb);
  g.grantRaceReward(R.raceReward(place, 0));
  check("reward-once-amount", g.purse() === 1000 + R.raceReward(place, 0), `purse=${g.purse()}`);
}

// TA再挑戦: 記録が保持・更新され続け、壊れた記録値で壊れない
{
  const run = (time: number, dnf = false) => ({
    time, bestLap: time / 3, lapTimes: [time / 3, time / 3, time / 3],
    samples: [[0, 0, 0, 0], [100, 0.1, 0, 0]], skin: "akagitsune",
    kart: "standard", name: "me", at: 1, dnf });
  let best: any = undefined;
  const seq: boolean[] = [];
  for (const t of [120, 130, 110, 110, 115, 100]) {
    const r = R.taBestUpdate(best, run(t)); seq.push(r.isBest); best = r.best;
  }
  check("ta-retry-keeps-and-updates",
    JSON.stringify(seq) === JSON.stringify([true, false, true, false, false, true]) && best.time === 100,
    seq.join(","));
  const dnfRun = R.taBestUpdate(best, run(50, true));
  check("ta-dnf-retry-keeps-best", !dnfRun.isBest && dnfRun.best.time === 100);
  const broken = R.taBestUpdate({ time: "100", samples: "x" } as any, run(140));
  check("ta-broken-prev-replaced", broken.isBest && broken.best.time === 140);
  const brokenRun = R.taBestUpdate(best, { ...run(Number.NaN) });
  check("ta-broken-run-keeps-best", !brokenRun.isBest && brokenRun.best.time === 100);
}

// 画質・音量: 変更→保存形→再読み込み（normalizeSave）で保持、4Kが落ちない
{
  const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(G.defaultSave()))), cb);
  for (let i = 0; i < 3; i++) { g.setKartQuality("max4k"); g.setVolume(0.8); }
  const reloaded = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("quality-volume-reload-kept", reloaded.kartQuality === "max4k" && reloaded.volume === 0.8,
    `${reloaded.kartQuality} ${reloaded.volume}`);
  g.setKartQuality("light"); g.setVolume(0);
  const re2 = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("quality-volume-reload-kept-2", re2.kartQuality === "light" && re2.volume === 0);
  const broken = G.normalizeSave(JSON.parse(JSON.stringify(
    { ...G.defaultSave(), kartQuality: "8k", volume: Number.NaN })));
  check("broken-quality-volume-normalized",
    broken.kartQuality === "follow" && Number.isFinite(broken.volume));
}

// ドリフト解除でブーストして走行復帰、ジャンプ台通過後に着地して走行復帰
{
  const s: any = R.createRace([lookOf("akagitsune")], 5, { trackId: "stardust", mode: "ta" });
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s, IDLE, 1 / 60); // カウントダウン消化
  s.player.speed = R.MAX_SPEED * 0.9;
  let maxCharge = 0;
  for (let i = 0; i < 60 * 4 && s.player.charge < 1.1; i++) {
    // 操舵しながらドリフト保持（直線ドリフト可）。壁際では切り返す
    const dir = s.player.x > 0.7 ? -1 : 1;
    R.stepRace(s, { ...IDLE, drift: true, left: dir < 0, right: dir > 0 }, 1 / 60);
    maxCharge = Math.max(maxCharge, s.player.charge);
  }
  const drifted = s.player.drifting && maxCharge >= 1.1;
  R.stepRace(s, IDLE, 1 / 60); // 離す
  const boosted = s.player.boostT > 0 && !s.player.drifting && s.player.charge === 0;
  check("drift-release-boosts", drifted && boosted,
    `maxCharge=${maxCharge.toFixed(2)} boostT=${s.player.boostT.toFixed(2)} speed=${Math.round(s.player.speed)}`);
  const speedBefore = s.player.speed;
  for (let i = 0; i < 60 * 3; i++) R.stepRace(s, driveInput(s), 1 / 60);
  check("drift-release-recovers-driving",
    s.phase === "racing" && s.player.speed > R.MAX_SPEED * 0.4 && Number.isFinite(s.player.x),
    `speed ${Math.round(speedBefore)}→${Math.round(s.player.speed)}`);

  // ジャンプ台: 台の手前に置いて高速で踏み、空中→着地→走行継続
  const s2: any = R.createRace([lookOf("akagitsune")], 5, { trackId: "stardust", mode: "ta" });
  for (let i = 0; i < 60 * 5; i++) R.stepRace(s2, IDLE, 1 / 60); // カウントダウン消化
  const ramp = s2.track.ramps[0];
  s2.player.dist = ramp.seg * R.SEG_LEN - 3000;
  s2.player.x = ramp.x; s2.player.speed = R.MAX_SPEED * 0.95;
  let airborne = false, landed = false, maxH = 0;
  for (let i = 0; i < 60 * 10; i++) {
    R.stepRace(s2, IDLE, 1 / 60);
    if (s2.player.airT > 0) { airborne = true; maxH = Math.max(maxH, s2.player.height); }
    if (airborne && s2.player.airT <= 0 && s2.player.height === 0) { landed = true; break; }
  }
  const distAfterLand = s2.player.dist;
  for (let i = 0; i < 60 * 2; i++) R.stepRace(s2, driveInput(s2), 1 / 60);
  check("jump-pad-airborne-then-lands", airborne && landed && maxH > 0,
    `maxH=${maxH.toFixed(2)}`);
  check("jump-pad-recovers-driving",
    s2.player.dist > distAfterLand && s2.player.speed > 0 && Number.isFinite(s2.player.x),
    `speed=${Math.round(s2.player.speed)}`);
}

// race-uiソースのガード（49巡目失点: 二重開始・文脈変化・応答交錯）
{
  const src = fs.readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
  check("ui-start-reentry-guard", src.includes("startingRef.current") &&
    src.includes("if (startingRef.current) return;"));
  check("ui-result-retry-disabled-while-starting",
    /もう一度タイムアタックする[\s\S]{0,200}disabled=\{starting\}/.test(src) ||
    src.includes("disabled={starting}\n                onClick={() => void startRace(result.mode)}"));
  check("ui-start-context-generation", src.includes("startGenRef") &&
    src.includes("gen !== startGenRef.current"));
  check("ui-ranking-response-sequence", src.includes("rankingSeqRef") &&
    src.includes("seq !== rankingSeqRef.current"));
  check("ui-online-failure-retryable", src.includes('setRankingState("error")') &&
    src.includes("オンラインランキングを更新する") &&
    src.includes("記録なしでタイムアタックは走れる"));
  check("ui-claimed-once-and-reset-on-start",
    src.includes('s.phase === "finished" && !claimedRef.current') &&
    [...src.matchAll(/claimedRef\.current = false;/g)].length >= 2);
  check("ui-back-to-garage-clears-result",
    src.includes("closePause(); setResult(null); setInGarage(true);") &&
    src.includes("setResult(null); setInGarage(true);"));
}
console.log(`round49: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
console.log("ALL PASS");
