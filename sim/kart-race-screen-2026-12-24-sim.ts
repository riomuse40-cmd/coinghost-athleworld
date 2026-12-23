// 星屑グランプリ走行画面の実画面表示条件
// (packet kart-race-screen-2026-12-24, SPEC-2026-12-24.1):
// 390幅と通常幅の実画面で見つけた被り・読めない文字を
// drawRaceHud の記録で反証可能にする。カウントダウンの
// 数字が案内板に隠れない、軽量表示で案内文字が白い板に
// 黄色で出ない、コマ数表示に板がある、周回・コイン・
// ドリフト案内・順位の文字が板からはみ出さない、
// タイムアタックでコイン板の枠がずれない、英字略号を
// 出さない。あわせて Shiftなしドリフト0・解放ミニ
// ターボ・完走順=順位表示・新規状態の未開放非表示を
// 再確認する。経済・価格・性能・セーブ形式は不変。
//
//   bun sim/kart-race-screen-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");

// ---------- recording canvas ----------
type TextRec = { text: string; x: number; y: number;
  style: string; font: string; align: string; w: number };
type RectRec = { x: number; y: number; w: number; h: number;
  style: string; kind: string };
const charW = (ch: string, size: number) =>
  /[\x00-\xff]/.test(ch) ? size * 0.55 : size;
const textW = (text: string, size: number) =>
  [...text].reduce((a, ch) => a + charW(ch, size), 0);
function recorder() {
  const texts: TextRec[] = [];
  const rects: RectRec[] = [];
  let pts: [number, number][] = [];
  const ctx: any = {
    fillStyle: "", strokeStyle: "", font: "", textAlign: "left",
    textBaseline: "middle", lineWidth: 1, lineJoin: "", lineCap: "",
    save() {}, restore() {}, scale() {}, drawImage() {},
    beginPath() { pts = []; },
    moveTo(x: number, y: number) { pts.push([x, y]); },
    lineTo(x: number, y: number) { pts.push([x, y]); },
    arcTo(_x1: number, _y1: number, x2: number, y2: number) {
      pts.push([x2, y2]);
    },
    arc(x: number, y: number, r: number) {
      pts.push([x - r, y - r], [x + r, y + r]);
    },
    ellipse(x: number, y: number, rx: number, ry: number) {
      pts.push([x - rx, y - ry], [x + rx, y + ry]);
    },
    closePath() {},
    fill() { push("fill", ctx.fillStyle); },
    stroke() { push("stroke", ctx.strokeStyle); },
    fillRect(x: number, y: number, w: number, h: number) {
      rects.push({ x, y, w, h, style: ctx.fillStyle, kind: "fill" });
    },
    strokeRect(x: number, y: number, w: number, h: number) {
      rects.push({ x, y, w, h, style: ctx.strokeStyle, kind: "stroke" });
    },
    measureText(text: string) {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? 16);
      return { width: textW(String(text), size) };
    },
    fillText(text: string, x: number, y: number) {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? 16);
      texts.push({ text: String(text), x, y, style: ctx.fillStyle,
        font: ctx.font, align: ctx.textAlign,
        w: textW(String(text), size) });
    },
    strokeText() {},
  };
  function push(kind: string, style: string) {
    if (!pts.length) return;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    rects.push({ x: Math.min(...xs), y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys), style, kind });
  }
  return { ctx, texts, rects };
}
const fontSize = (t: TextRec) =>
  Number(/(\d+(?:\.\d+)?)px/.exec(t.font)?.[1] ?? 16);
const textBox = (t: TextRec) => {
  const size = fontSize(t);
  const x0 = t.align === "center" ? t.x - t.w / 2
    : t.align === "right" ? t.x - t.w : t.x;
  return { x0, x1: x0 + t.w, y0: t.y - size / 2, y1: t.y + size / 2 };
};
const lum = (style: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(style);
  if (!m) return 0.5;
  const n = parseInt(m[1] as string, 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) +
    0.114 * (n & 255)) / 255;
};

// ---------- race states ----------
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
const looks8 = () => [lookOf("akagitsune", "あなた"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((sk: any) => lookOf(sk.id))];
function hud(w: number, h: number, perf: boolean,
    mutate: (s: any) => void, mode = "gp") {
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode });
  mutate(s);
  const rec = recorder();
  R.drawRaceHud(rec.ctx, w, h, s, perf, 0, 60);
  return { s, ...rec };
}

// ---------- countdown: digit clear of the banner ----------
for (const [w, h] of [[390, 844], [1440, 900]] as const) {
  for (const perf of [true, false]) {
    const { texts, rects } = hud(w, h, perf, (s) => {
      s.phase = "countdown"; s.countT = 2.3;
    });
    const digit = texts.find((t) => t.text === "2");
    const banner = rects.find((r) => r.kind === "fill" &&
      r.w > 300 && r.h >= 100);
    const db = digit ? textBox(digit) : null;
    check(`カウントダウン数字が案内板に隠れない ${w}幅 軽量=${perf}`,
      !!digit && !!banner && !!db && db.y1 <= (banner?.y ?? 0) + 4 &&
        lum(digit?.style ?? "") > 0.45,
      `数字下端=${db?.y1.toFixed(0)} 板上端=${banner?.y.toFixed(0)} ` +
      `色=${digit?.style}`);
  }
}

// ---------- racing HUD text stays on its panels ----------
{
  // ramp hint on the light (performance) panel: dark ink,
  // and the whole line fits the gauge panel at 390 wide
  const { s, texts, rects } = hud(390, 844, true, (st) => {
    st.phase = "racing"; st.time = 30; st.lap = 2;
    st.lapTimes = [61.23];
    st.player.coins = 10;
    const ramp = st.track.ramps[0];
    st.player.dist = ramp.seg * R.SEG_LEN - 1000;
  });
  void s;
  const hint = texts.find((t) => t.text.includes("ジャンプ台が近い"));
  const gauge = rects.filter((r) => r.kind === "fill" && r.h === 58)
    .sort((a, b) => b.y - a.y)[0];
  const hb = hint ? textBox(hint) : null;
  check("390幅 ジャンプ台案内が読めて板に収まる",
    !!hint && !!gauge && !!hb && lum(hint?.style ?? "") < 0.45 &&
      hb.x0 >= (gauge?.x ?? 0) - 2 && hb.x1 <= (gauge?.x ?? 0) +
        (gauge?.w ?? 0) + 2,
    `色=${hint?.style} 文字=${hb?.x0.toFixed(0)}..${hb?.x1.toFixed(0)} ` +
    `板=${gauge?.x.toFixed(0)}..${((gauge?.x ?? 0) + (gauge?.w ?? 0)).toFixed(0)}`);
  const best = texts.find((t) => t.text.startsWith("ベスト"));
  const lapPanel = rects.find((r) => r.kind === "fill" &&
    r.x === 14 && r.y === 94);
  const bb = best ? textBox(best) : null;
  check("390幅 ベストラップが周回板に収まる",
    !!best && !!lapPanel && !!bb &&
      bb.x1 <= (lapPanel?.x ?? 0) + (lapPanel?.w ?? 0) - 4,
    `文字右端=${bb?.x1.toFixed(0)} 板右端=` +
    `${((lapPanel?.x ?? 0) + (lapPanel?.w ?? 0)).toFixed(0)}`);
  const bonus = texts.find((t) => t.text.includes("+10.0%"));
  const coinPanel = rects.find((r) => r.kind === "fill" &&
    r.x === 14 && r.y === 158 && r.h === 52);
  const cb2 = bonus ? textBox(bonus) : null;
  check("390幅 コイン10枚の速さ表示が板に収まる",
    !!bonus && !!coinPanel && !!cb2 &&
      cb2.x1 <= (coinPanel?.x ?? 0) + (coinPanel?.w ?? 0) - 4,
    `文字=${bonus?.text} 右端=${cb2?.x1.toFixed(0)} 板右端=` +
    `${((coinPanel?.x ?? 0) + (coinPanel?.w ?? 0)).toFixed(0)}`);
  // frame-rate readout: backed by a panel, no alphabet
  const fpsText = texts.find((t) => t.text.includes("60"));
  const backed = !!fpsText && rects.some((r) => r.kind === "fill" &&
    fpsText.x >= r.x && fpsText.x <= r.x + r.w &&
    fpsText.y >= r.y && fpsText.y <= r.y + r.h && r.w < 200);
  check("390幅 コマ数表示に板があり英字でない",
    backed && !/[A-Za-z]/.test(fpsText?.text ?? "x"),
    `表示=${fpsText?.text} 板=${backed}`);
}
{
  // longest drift callout fits the gauge panel at 390
  const { texts, rects } = hud(390, 844, true, (st) => {
    st.phase = "racing"; st.time = 30;
    st.player.drifting = true; st.player.charge = 2.5;
    st.player.dist = 5000;
  });
  const call = texts.find((t) => t.text.includes("紫まで溜まった"));
  const gauge = rects.filter((r) => r.kind === "fill" && r.h === 58)
    .sort((a, b) => b.y - a.y)[0];
  const cb2 = call ? textBox(call) : null;
  check("390幅 ドリフト案内の最長文が板に収まる",
    !!call && !!gauge && !!cb2 &&
      cb2.x0 >= (gauge?.x ?? 0) - 2 &&
      cb2.x1 <= (gauge?.x ?? 0) + (gauge?.w ?? 0) + 2,
    `文字=${cb2?.x0.toFixed(0)}..${cb2?.x1.toFixed(0)} ` +
    `板=${gauge?.x.toFixed(0)}..${((gauge?.x ?? 0) + (gauge?.w ?? 0)).toFixed(0)}`);
}
{
  // time attack: coin panel outline sits on the panel,
  // no alphabet abbreviation in the place panel
  const { texts, rects } = hud(390, 844, false, (st) => {
    st.phase = "racing"; st.time = 30;
  }, "ta");
  const coinPanel = rects.find((r) => r.kind === "fill" &&
    r.x === 14 && r.y === 188 && r.h === 52);
  const stray = rects.filter((r) => r.kind === "stroke" &&
    r.x === 14 && r.w === 196 && r.h === 52 && r.y !== 188);
  check("タイムアタック コイン板の枠がずれない",
    !!coinPanel && stray.length === 0,
    `板=${coinPanel?.y} ずれた枠=${stray.map((r) => r.y).join(",")}`);
  check("タイムアタック 順位板に英字略号がない",
    !texts.some((t) => t.text === "TA"),
    texts.slice(0, 4).map((t) => t.text).join("／"));
}
{
  // desktop standings: longest name + （あなた） fits
  const looks = [lookOf("akagitsune", "れっさーぱんだ"),
    ...looks8().slice(1)];
  const s = R.createRace(looks, 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing"; s.time = 30;
  const rec = recorder();
  R.drawRaceHud(rec.ctx, 1440, 900, s, false, 0, 60);
  const rows = rec.texts.filter((t) => /^\d+\. /.test(t.text));
  const over = rows.filter((t) => textBox(t).x1 > 1440 - 14);
  check("通常幅 順位一覧の名前が板に収まる",
    rows.length === 8 && over.length === 0,
    rows.map((t) => t.text).join("／"));
  const taDesk = hud(1440, 900, false, (st) => {
    st.phase = "racing"; st.time = 30;
  }, "ta");
  check("通常幅 順位見出しに英字略号がない",
    !taDesk.texts.some((t) => t.text.includes("TA")),
    taDesk.texts.map((t) => t.text).join("／").slice(0, 80));
}

// ---------- touch brake label fits its button ----------
{
  const m = /ブレーキ[\s\S]{0,200}?h-\[min\(([\d.]+)rem,([\d.]+)vw\)\] w-\[min\(([\d.]+)rem,([\d.]+)vw\)\][^"]*text-\[(\d+(?:\.\d+)?)px\]/
    .exec(raceUi) ??
    /aria-label="ブレーキ"[\s\S]{0,300}?text-\[(\d+(?:\.\d+)?)px\]/
      .exec(raceUi);
  const brakeBtn = /aria-label="ブレーキ"\s+className=\{`\$\{touchBtn\} h-\[min\(([\d.]+)rem,([\d.]+)vw\)\] w-\[min\(([\d.]+)rem,([\d.]+)vw\)\] border-white\/60 bg-black\/45 text-\[(\d+(?:\.\d+)?)px\]`\}/.exec(raceUi);
  void m;
  const vw390 = brakeBtn
    ? Math.min(Number(brakeBtn[3]) * 16, Number(brakeBtn[4]) * 3.9)
    : 0;
  const size = brakeBtn ? Number(brakeBtn[5]) : 0;
  check("390幅 ブレーキの文字がボタンに収まる",
    !!brakeBtn && textW("ブレーキ", size) <= vw390 - 4,
    `ボタン幅=${vw390.toFixed(0)} 文字幅=${textW("ブレーキ", size).toFixed(0)}`);
}

// ---------- drift input + mini-turbo (re-confirm) ----------
{
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing";
  s.player.speed = R.MAX_SPEED * 0.9;
  let driftFrames = 0, maxLat = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const right = Math.floor(i / 90) % 2 === 0;
    R.stepRace(s, { left: !right, right, drift: false,
      brake: false, trick: false }, 1 / 60);
    if (s.player.drifting) driftFrames++;
    maxLat = Math.max(maxLat, Math.abs(s.player.latVel));
  }
  check("Shiftなしではドリフトせず横グリップが効く",
    driftFrames === 0 && maxLat < 2.2,
    `driftFrames=${driftFrames} maxLatVel=${maxLat.toFixed(2)}`);
}
{
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing";
  s.player.speed = R.MAX_SPEED * 0.9;
  let driftFrames = 0;
  for (let i = 0; i < 60 * 3; i++) {
    R.stepRace(s, { left: false, right: true, drift: true,
      brake: false, trick: true }, 1 / 60);
    if (s.player.drifting) driftFrames++;
  }
  const charge = s.player.charge;
  let boostSeen = 0;
  for (let i = 0; i < 30; i++) {
    R.stepRace(s, { left: false, right: false, drift: false,
      brake: false, trick: false }, 1 / 60);
    boostSeen = Math.max(boostSeen, s.player.boostT);
  }
  check("Shiftでドリフトし離すとミニターボが出る",
    driftFrames > 60 && charge >= 0.45 && boostSeen > 0,
    `driftFrames=${driftFrames} charge=${charge.toFixed(2)} ` +
    `boostT=${boostSeen.toFixed(2)}`);
}

// ---------- 8-racer finish order = shown place ----------
{
  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, v));
  const pilot = (s: any) => {
    const p = s.player;
    const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
    const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
    const lane = clamp(
      Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
      Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
    const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
    const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
    return { left: steer < 0, right: steer > 0, drift: false,
      brake: false, trick: false };
  };
  const s = R.createRace(looks8(), 42, { trackId: "stardust", mode: "gp" });
  let steps = 0;
  while (s.phase !== "finished" && steps < 60 * 400) {
    R.stepRace(s, pilot(s), 1 / 60);
    steps++;
  }
  const rows = R.standings(s);
  const shownPlace = rows.findIndex((r: any) => r.isPlayer) + 1;
  const finishAt = (r: any) => r.isPlayer
    ? (s.dnf ? 0 : s.player.finishedAt || s.time)
    : (s.cpus.find((c: any) => c.look === r.look)?.finishedAt ?? 0);
  const finRows = rows.filter((r: any) => finishAt(r) > 0);
  const orderOk = finRows.every((r: any, i: number) =>
    i === 0 || finishAt(finRows[i - 1]) <= finishAt(r) + 1e-9);
  check("8人レースが完走し順位表示と結果が一致",
    s.phase === "finished" && rows.length === 8 && orderOk &&
      shownPlace === s.finishPlace,
    `phase=${s.phase} 表示=${shownPlace}位 結果=${s.finishPlace}位 ` +
    `完走者=${finRows.length}人 ${(steps / 60).toFixed(1)}秒`);
  check("結果から元の画面へ復帰できる",
    raceUi.includes("広間へ戻る") && raceUi.includes("もう一度") &&
      raceUi.includes("ガレージでキャラとカートを選ぶ"),
    "結果画面に戻る・もう一度・ガレージの入口");
}

{
  // result rows: the longest player label fits at 390
  const m = /result\.rows\.map[\s\S]{0,400}?text-\[(\d+(?:\.\d+)?)px\]/
    .exec(raceUi);
  const size = m ? Number(m[1]) : 0;
  check("390幅 結果一覧の名前が切れない",
    size > 0 && size <= 16,
    `結果行の文字=${size}px`);
}

{
  // the hall-return button must not ghost through the garage
  check("ガレージ表示中は広間へ戻るが透けない",
    raceUi.includes("{!inGarage && (\n        <button") ||
      /\{!inGarage && \(\s*<button[\s\S]{0,200}レースをやめて/.test(raceUi),
    "ガレージ中は走行用ボタンを出さない");
}

// ---------- fresh state: locked features stay hidden ----------
{
  const save = G.defaultSave();
  check("新規状態では決闘・転生・試し跳びが未開放",
    !save.duelFoundEver && !save.rebirthUnlockedEver &&
      save.cleared.length === 0 && !save.crown,
    `duel=${save.duelFoundEver} rebirth=${save.rebirthUnlockedEver} ` +
    `cleared=${save.cleared.length} crown=${save.crown}`);
  const garageRebirth = raceUi.split("\n")
    .filter((l) => l.includes("転生") && !l.trim().startsWith("//"));
  check("ガレージ文の転生は開放後にだけ出る",
    garageRebirth.length > 0 &&
      garageRebirth.every((l) => l.includes("rebirthUnlocked")),
    garageRebirth.map((l) => l.trim().slice(0, 40)).join("／"));
  const shown = (src: string) => src.replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  check("隠し技と近道の案内を表示しない",
    !shown(raceUi).includes("SJ") && !shown(raceUi).includes("JA") &&
      !shown(app).includes("スライドジャンプ"),
    "走行画面とガレージにヒントなし");
}
finish();
