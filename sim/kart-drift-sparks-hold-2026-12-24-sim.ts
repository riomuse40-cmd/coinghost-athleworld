// ドリフト長押しでの火花段階の持続入力確認
// (packet kart-drift-sparks-hold-2026-12-24, SPEC-2026-12-24.2):
// Shiftを押しっぱなし（keydown1回・keyupまで物理更新）で
// 溜め段階が青→橙→紫へ進み、火花の大きさ・量・寿命が
// 単調に増え、離したときに段階に応じたミニターボが出て、
// 溜めが短い場合は出ないこと。パフォーマンス設定でも
// 火花だけ出ること。監査環境ではキー長押しの目視が
// できないため、出荷コードの実入力処理（race-uiの
// keydown/keyup割当と stepRace の物理）と描画計画
// （driftSparkStyle・race3dのessential火花・ゲージ描画）
// で固定する。ユーザー端末での火花目視は未確認に残す。
// 是正前FAIL: レース画面に画面外（blur）でキーを解除する
// 処理がなく、Shift長押し中に画面を離れるとkeyupを
// 取りこぼしてドリフトと操舵が張り付いた。
// ドリフト数値・溜め境目・隠し技の説明文なし・
// 直ドリ対策なし・ハンドルアシストなしは不変。
//
//   bun sim/kart-drift-sparks-hold-2026-12-24-sim.ts
import { readFileSync } from "node:fs";

const R: any = await import("../client/src/race.ts");
const raceSrc = readFileSync("client/src/race.ts", "utf8");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const look = {
  id: "x", name: "x", ear: "fox", body: "#f90", dark: "#000",
  cream: "#fff", accent: "#f00", outline: "#000", kart: "#f00",
  kartDark: "#900", kartStyle: "standard", topSpeed: 1, accel: 1,
  handling: 1, weight: 1, size: 1, dirt: 1, glide: 1,
  tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
  kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
};

// ---------- 実入力処理: keydown保持・keyup解除 ----------
check("Shiftのkeydown/keyupがドリフト入力へそのまま入る（トグルでない）",
  raceUiSrc.includes('else if (k === "shift") input.drift = down;') &&
  raceUiSrc.includes('window.addEventListener("keydown", onDown, true)') &&
  raceUiSrc.includes('window.addEventListener("keyup", onUp, true)'), "");
check("タッチのドリフトボタンも押し続け・離す・キャンセルで解除",
  /ドリフト（押し続けて溜め、離すとブースト）[\s\S]{0,600}onPointerUp[\s\S]{0,200}onPointerCancel/.test(raceUiSrc), "");
check("画面外へ出たら全キーを解除する（keyup取りこぼしで張り付かない）",
  /addEventListener\("blur"/.test(raceUiSrc) &&
  /inputRef\.current = \{ left: false, right: false, drift: false, brake: false, trick: false \}/.test(raceUiSrc), "");

// ---------- 持続ドリフト入力で青→橙→紫 ----------
function holdDrift(holdSec: number) {
  const s = R.createRace([look], 7, { trackId: "stardust", mode: "ta" });
  s.phase = "racing";
  const p = s.player;
  p.speed = R.MAX_SPEED * 0.95; p.dist = 2000; p.x = 0;
  // keydown1回: Shiftと右を押しっぱなし。keyupまで入力は不変
  const input = { left: false, right: true, drift: true, brake: false, trick: false };
  const tierAt: [number, number][] = [];
  let lastTier = 0, lastCharge = 0, monotonic = true, driftFrames = 0;
  const steps = Math.round(holdSec * 60);
  for (let i = 0; i < steps; i++) {
    R.stepRace(s, input, 1 / 60);
    if (p.drifting) driftFrames++;
    if (p.charge < lastCharge - 1e-9) monotonic = false;
    lastCharge = p.charge;
    const t = R.chargeTier(p.charge);
    if (t !== lastTier) { tierAt.push([i / 60, t]); lastTier = t; }
  }
  const held = {
    charge: p.charge, tier: R.chargeTier(p.charge),
    speed: p.speed, drifting: p.drifting,
  };
  input.drift = false; // keyup
  R.stepRace(s, input, 1 / 60);
  return { tierAt, monotonic, driftFrames, steps, held,
    after: { boostT: p.boostT, boostTier: p.boostTier,
      speed: p.speed, drifting: p.drifting, charge: p.charge } };
}

{
  const r = holdDrift(5);
  check("押しっぱなしの間ずっとドリフト状態が続く",
    r.driftFrames === r.steps && r.held.drifting,
    `${r.driftFrames}/${r.steps}`);
  check("溜めは押しっぱなしで単調に増える", r.monotonic, "");
  const order = r.tierAt.map(([, t]) => t).join(",");
  check("溜め段階は青→橙→紫の順に進む", order === "1,2,3",
    r.tierAt.map(([s, t]) => `${t}@${s.toFixed(2)}s`).join(" "));
  const [t1, t2, t3] = r.tierAt.map(([s]) => s);
  check("段階到達は設計どおりの長押し時間（青約1秒・橙約2秒・紫約4秒）",
    t1! > 0.6 && t1! < 1.3 && t2! > 1.8 && t2! < 2.6 &&
    t3! > 3.3 && t3! < 4.6,
    `${t1?.toFixed(2)} ${t2?.toFixed(2)} ${t3?.toFixed(2)}`);
  const s1 = R.driftSparkStyle(1), s2 = R.driftSparkStyle(2),
    s3 = R.driftSparkStyle(3);
  check("火花は青→橙→紫で色が変わる",
    s1.color === "#42a5f5" && s2.color === "#ffa726" &&
    s3.color === "#ba68c8", `${s1.color} ${s2.color} ${s3.color}`);
  check("火花の大きさ・量・寿命は段階ごとに単調に増える",
    s1.size < s2.size && s2.size < s3.size &&
    s1.count < s2.count && s2.count < s3.count &&
    s1.life < s2.life && s2.life < s3.life,
    `size ${s1.size}<${s2.size}<${s3.size} count ${s1.count}<${s2.count}<${s3.count} life ${s1.life}<${s2.life}<${s3.life}`);
  check("溜め境目は従来どおり（0.45/1.05/1.9）",
    R.chargeTier(0.44) === 0 && R.chargeTier(0.45) === 1 &&
    R.chargeTier(1.04) === 1 && R.chargeTier(1.05) === 2 &&
    R.chargeTier(1.89) === 2 && R.chargeTier(1.9) === 3, "");
}

// ---------- 離したときのミニターボ ----------
{
  const short = holdDrift(0.5);
  check("溜めが短いうちに離すとミニターボは出ない",
    short.held.tier === 0 && short.after.boostT === 0 &&
    !short.after.drifting && short.after.charge === 0,
    `charge=${short.held.charge.toFixed(2)} boostT=${short.after.boostT}`);
  // 2026-12-26に離し報酬を引き上げ済み（race.tsの
  // [0,1.02,1.68,2.35]×gripBite、stardustはgripBite=1）。
  // 旧期待値0.85/1.4/2.0のまま赤だったため現行値へ
  // 完全一致で更新（37巡目、条件緩和なし）。
  const cases: [number, number, number][] = [
    [1.2, 1, 1.02], [2.5, 2, 1.68], [4.5, 3, 2.35],
  ];
  let prevBoost = 0;
  for (const [hold, tier, want] of cases) {
    const r = holdDrift(hold);
    check(`段階${tier}で離すと段階に応じたミニターボが出る`,
      r.held.tier === tier && r.after.boostTier === tier &&
      Math.abs(r.after.boostT - (want - 1 / 60)) < 0.02 &&
      r.after.boostT > prevBoost && !r.after.drifting &&
      r.after.charge === 0,
      `hold=${hold}s boostT=${r.after.boostT.toFixed(2)}`);
    prevBoost = r.after.boostT;
  }
}

// ---------- パフォーマンスでも火花だけ出る ----------
check("3Dはパフォーマンスで火花（essential）以外を出さない",
  /if \(this\.detail === 0 && !essential\) return;/.test(race3dSrc) &&
  /spark\.color, spark\.size, spark\.life, 0\.25, 0\.9, true\)/.test(race3dSrc) &&
  /detail === 0 \? 90/.test(race3dSrc), "");
check("3Dの火花はドリフト中・段階1以上で段階定義どおり出る",
  race3dSrc.includes('if (p.drifting && s.phase === "racing")') &&
  race3dSrc.includes("const spark = driftSparkStyle(tier);") &&
  /if \(tier > 0\)\s*\n\s*for \(let i = 0; i < spark\.count; i\+\+\)/.test(race3dSrc), "");
check("2D予備もパフォーマンスで煙だけ止め、火花は出す",
  /if \(!perf\)\s*\n\s*fxPool\.push\(\{[\s\S]{0,600}kind: "smoke"/.test(raceSrc) &&
  /if \(tier > 0\)[\s\S]{0,900}kind: "spark"/.test(raceSrc), "");

// ---------- 溜めゲージ段階目盛り（実描画計画） ----------
function hudDraw(viewW: number, viewH: number, charge: number, perf: boolean) {
  const s = R.createRace([look], 7, { trackId: "stardust", mode: "ta" });
  s.phase = "racing";
  s.player.drifting = true;
  s.player.charge = charge;
  s.player.speed = R.MAX_SPEED * 0.9;
  const texts: string[] = [];
  const rects: { style: string; x: number; y: number; w: number; h: number }[] = [];
  let style = "";
  const ctx: any = new Proxy({}, {
    get(_t, prop) {
      if (prop === "measureText")
        return (v: string) => ({ width: String(v).length * 10 });
      if (prop === "fillText") return (v: string) => { texts.push(String(v)); };
      if (prop === "fillRect")
        return (x: number, y: number, w: number, h: number) =>
          rects.push({ style, x, y, w, h });
      if (prop === "createLinearGradient" || prop === "createRadialGradient")
        return () => ({ addColorStop() {} });
      return () => undefined;
    },
    set(_t, prop, v) { if (prop === "fillStyle") style = String(v); return true; },
  });
  R.drawRaceHud(ctx, viewW, viewH, s, perf, 1);
  return { texts, rects };
}
for (const [w, h] of [[390, 844], [1280, 800]] as const) {
  const bw = Math.min(w * (w < 640 ? 0.5 : 0.4), 380);
  const bx = (w - bw) / 2;
  for (const [charge, tier, word] of
    [[0.6, 1, "青"], [1.3, 2, "橙"], [2.2, 3, "紫"]] as const) {
    const { texts, rects } = hudDraw(w, h, charge, false);
    const color = R.driftSparkStyle(tier).color;
    const ticks = [0.45, 1.05, 1.9].map((th) => bx + (bw * th) / 3);
    const tickDrawn = ticks.every((tx) =>
      rects.some((r) => Math.abs(r.x + r.w / 2 - tx) < 2 && r.h >= 18));
    check(`${w}幅・段階${tier}でゲージ目盛りと段階表示が出る`,
      tickDrawn && texts.some((t) => t.includes(word)) &&
      rects.some((r) => r.style === color),
      texts.filter((t) => /青|橙|紫/.test(t)).join("/"));
  }
  const perf = hudDraw(w, h, 2.2, true);
  check(`${w}幅・パフォーマンスでもゲージ段階目盛りが出る`,
    perf.texts.some((t) => t.includes("紫")) &&
    perf.rects.some((r) => r.style === "#ba68c8"), "");
}

const uiText = (appSrc + raceSrc + raceUiSrc).replace(/\/\/[^\n]*/g, "");
check("隠し技の説明文を出さない", !/SJ|JA/.test(uiText), "");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
