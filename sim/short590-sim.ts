// Short-screen (390x590) entrance measurement
// (2026-12-22): every entrance surface -- title, practice
// garden HUD, race, duel lobby, gamble hall, play plaza --
// is modelled at 390x590 from the shipped short-height CSS
// (theme.css @media max-height:640px / 860px) and the
// shipped class strings, and the modelled rectangles must
// not overlap, must not spill past the 390px width, and
// the primary controls must sit inside the first screen or
// inside a scrollable column that starts at the top. The
// entrance -> start -> finish/close -> play-again wiring
// of each surface is asserted against the shipped source.
//
//   bun sim/short590-sim.ts
//
// This is a layout model, not a real 390x590 device: the
// real-size check stays unverified. Exit code is non-zero
// if any check fails. Not imported by the client.
import { readFileSync } from "node:fs";

const W = 390, H = 590;
let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const theme = readFileSync("client/src/theme.css", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");
const gambleUi = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const playUi = readFileSync("client/src/play-ui.tsx", "utf8");

// ---- parse the short-height media blocks ----
function mediaBlock(maxH: number): string {
  const at = theme.indexOf(`@media (max-height: ${maxH}px)`);
  if (at < 0) return "";
  let i = theme.indexOf("{", at), depth = 0;
  const start = i;
  for (; i < theme.length; i++) {
    if (theme[i] === "{") depth++;
    else if (theme[i] === "}" && --depth === 0) break;
  }
  return theme.slice(start, i + 1);
}
const short = mediaBlock(640);
const raceShort = mediaBlock(860);
function decl(block: string, selector: string, prop: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = block.match(new RegExp(`${esc}\\s*\\{([^}]*)\\}`));
  if (!m) return "";
  const d = (m[1] as string).match(
    new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
  return d ? (d[1] as string).trim() : "";
}
const px = (v: string, fallback: number) => {
  const m = v.match(/([\d.]+)px/);
  return m ? Number(m[1]) : fallback;
};
const rem = (v: string, fallback: number) => {
  const m = v.match(/([\d.]+)rem/);
  return m ? Number(m[1]) * 16 : fallback;
};

check("短画面CSS帯がある", short.length > 0 && raceShort.length > 0,
  `max-height640=${short.length}字 max-height860=${raceShort.length}字`);
for (const sel of [
  ".cg-title-wrap", ".cg-title-panel", ".cg-title-name",
  ".cg-title-start", ".cg-title-entries > button",
  ".cg-hud-info", ".cg-hud-objective", ".cg-touch", ".cg-bulk",
  ".cg-duel-wrap", ".cg-duel-head", ".cg-duel-scroll",
  ".cg-duel-close", ".cg-play-entries", ".cg-play-cats",
  ".cg-gamble-summary", ".cg-cabinet-screen",
]) {
  const has = short.includes(sel);
  if (!has) check(`短画面規則 ${sel}`, false, "規則なし");
}
check("短画面規則が全入口面にある", failures === 0,
  "タイトル/HUD/決闘/遊び広場/ギャンブル");
check("レース画面は短画面で画面いっぱいに固定",
  decl(raceShort, ".cg-race-dialog", "position") === "fixed" &&
  decl(raceShort, ".cg-race-dialog", "inset") === "0",
  `position=${decl(raceShort, ".cg-race-dialog", "position")}`);

// ---- rectangle model helpers ----
interface Rect { name: string; x: number; y: number; w: number; h: number }
const surfaces: { name: string; rects: Rect[]; scrollable: boolean }[] = [];
function gridRow(
  rects: Rect[], label: string, x: number, y: number,
  innerW: number, cols: number, gap: number, h: number,
  count = cols,
): number {
  const cellW = (innerW - gap * (cols - 1)) / cols;
  for (let i = 0; i < count; i++)
    rects.push({
      name: `${label}${i + 1}`,
      x: x + (i % cols) * (cellW + gap),
      y: y + Math.floor(i / cols) * (h + gap),
      w: cellW, h,
    });
  return y + Math.ceil(count / cols) * h +
    (Math.ceil(count / cols) - 1) * gap;
}
function flexWrap(
  rects: Rect[], label: string, x: number, y: number,
  innerW: number, gap: number, h: number, widths: number[],
): number {
  let cx = x, cy = y;
  widths.forEach((w, i) => {
    if (cx > x && cx + w > x + innerW) { cx = x; cy += h + gap; }
    rects.push({ name: `${label}${i + 1}`, x: cx, y: cy, w, h });
    cx += w + gap;
  });
  return cy + h;
}
// full-width Japanese label button: chars at font size + padding
const labelW = (label: string, font: number, padX: number) =>
  [...label].length * font + padX * 2;

// ---- title ----
{
  const rects: Rect[] = [];
  const panelW = Math.min(W - 32, 448); // px-4 wrap, max-w-md
  const panelX = (W - panelW) / 2;
  const innerX = panelX + 20, innerW = panelW - 40; // px-5
  const padY = px(decl(short, ".cg-title-panel", "padding-top"), 16);
  let y = 16 + padY; // pt-safe-offset-4
  rects.push({ name: "タイトル眉", x: innerX, y, w: innerW, h: 15 * 1.5 });
  y += 15 * 1.5 + 12; // mb-3
  const nameFont = px(decl(short, ".cg-title-name", "font-size"), 33);
  const nameH = nameFont * 1.12 * 2;
  rects.push({ name: "タイトル名", x: innerX, y, w: innerW, h: nameH });
  y += nameH;
  const flowMt = px(decl(short, ".cg-title-flow", "margin-top"), 16);
  const flowPad = px(decl(short, ".cg-title-flow > div", "padding-top"), 8);
  const flowH = flowPad * 2 + 13 * 1.5 + 13.5 * 1.25 + 2 + 11.5 * 1.375 * 2;
  y = gridRow(rects, "流れ札", innerX, y + flowMt, innerW, 3, 8, flowH);
  const startMt = px(decl(short, ".cg-title-start", "margin-top"), 16);
  const startPad = px(decl(short, ".cg-title-start", "padding-top"), 14);
  const startH = startPad * 2 + 22 * 1.5;
  rects.push({ name: "開始ボタン", x: innerX, y: y + startMt, w: innerW, h: startH });
  y += startMt + startH;
  const entMt = px(decl(short, ".cg-title-entries", "margin-top"), 12);
  const entPad = px(
    decl(short, ".cg-title-entries > button", "padding-top"), 12);
  const entH = entPad * 2 + 16 * 1.5 + 11.5 * 1.375;
  y = gridRow(rects, "入口札", innerX, y + entMt, innerW, 3, 8, entH);
  // device row + second entrance row wrap inside the panel
  y = flexWrap(rects, "端末札", innerX, y + 12, innerW, 6, 13.5 * 1.5 + 16,
    [labelW("操作", 14, 0), labelW("自動", 13.5, 12),
     labelW("携帯キー", 13.5, 12), labelW("鍵盤操作", 13.5, 12)]);
  y = flexWrap(rects, "下段入口", innerX, y + 12, innerW, 6, 15 * 1.5 + 16,
    ["ショップ", "試し跳びの庭", "星屑グランプリ", "対戦アリーナ", "ランキング"]
      .map((s) => labelW(s, 15, 16)));
  surfaces.push({ name: "タイトル", rects, scrollable: true });
  const start = rects.find((r) => r.name === "開始ボタン") as Rect;
  const entries = rects.filter((r) => r.name.startsWith("入口札"));
  check("タイトル開始と3入口が最初の画面内",
    start.y + start.h <= H &&
    entries.every((r) => r.y + r.h <= H),
    `開始下端=${Math.round(start.y + start.h)} 入口下端=` +
    `${Math.round(Math.max(...entries.map((r) => r.y + r.h)))} / ${H}`);
  check("タイトルは上端から送れる",
    decl(short, ".cg-title-wrap", "align-items") === "flex-start" &&
    app.includes("cg-title-wrap absolute inset-0 flex overflow-y-auto"),
    "align-items=flex-start + overflow-y-auto");
}

// ---- practice garden HUD (in-game controls) ----
{
  const rects: Rect[] = [];
  const topBtnH = rem(decl(short, ".cg-hud-top button", "height"), 36);
  rects.push({ name: "所持表示", x: 6, y: 8, w: 120, h: topBtnH });
  // right-hand icon buttons wrap (flex-wrap, justify-end);
  // the facility row is the next flex-column child, so it
  // stacks below however many rows the top bar wrapped to
  const topBottom = flexWrap(rects, "上段ボタン", 134, 8, W - 134 - 6, 6, topBtnH,
    [36, 64, 76, 52, 52, 52, 36]);
  const facY = Math.max(8 + topBtnH, topBottom) + 4;
  const facH = rem(decl(short, ".cg-hud-facility button", "height"), 32);
  const facBottom = flexWrap(rects, "施設ボタン", 6, facY, W - 12, 6, facH,
    ["決闘場", "星屑グランプリ", "遊び広場", "対戦アリーナ", "ギャンブル",
     "試し跳びの庭"].map((s) => labelW(s, 12.5, 11)));
  const infoW = Math.min(0.52 * W, 15 * 16);
  const objFont = px(decl(short, ".cg-hud-objective", "font-size"), 16);
  const objMaxH = 4.15 * objFont;
  const infoH = 4 + 14 * 1.25 + objMaxH + 16; // title + objective + timer
  rects.push({
    name: "案内欄", x: 6, y: facBottom + 4, w: infoW, h: infoH,
  });
  // touch keys, scaled down on short screens
  const scaleM = decl(short, ".cg-touch", "transform")
    .match(/scale\(([\d.]+)\)/);
  const scale = scaleM ? Number(scaleM[1]) : 1;
  const leftH = (Math.min(5.5 * 16, 0.19 * W) + 8 +
    Math.min(7 * 16, 0.24 * W)) * scale;
  const rightH = (Math.min(5.5 * 16, 0.19 * W) + 8 +
    Math.min(7.5 * 16, 0.26 * W)) * scale;
  // container padding (p-2.5 both ends) scales with it
  const touchH = Math.max(leftH, rightH) + 20 * scale;
  const touchY = H - touchH;
  rects.push({ name: "左キー群", x: 10, y: touchY, w: 0.42 * W, h: touchH });
  rects.push({
    name: "右キー群", x: W - 10 - 0.42 * W, y: touchY,
    w: 0.42 * W, h: touchH,
  });
  // bulk-buy bar rides above the touch keys
  const bulkBottom = rem(decl(short, ".cg-bulk", "bottom"), 188);
  const bulkW = Math.min(0.96 * W, 28 * 16);
  rects.push({
    name: "まとめ買い欄", x: (W - bulkW) / 2,
    y: H - bulkBottom - 64, w: bulkW, h: 64,
  });
  surfaces.push({ name: "試し跳びの庭HUD", rects, scrollable: false });
  check("案内欄は3行で頭打ち",
    decl(short, ".cg-hud-objective", "-webkit-line-clamp") === "3" &&
    decl(short, ".cg-hud-info", "max-width").includes("52vw"),
    `案内幅=${Math.round(infoW)} 目標文最大高=${Math.round(objMaxH)}`);
  check("まとめ買い欄はキー群に被らない",
    H - bulkBottom <= touchY + 1,
    `欄下端=${Math.round(H - bulkBottom)} キー上端=${Math.round(touchY)}`);
}

// ---- race garage + in-race buttons ----
{
  const rects: Rect[] = [];
  const innerX = 16, innerW = W - 32; // p-4, max-w-680 capped
  let y = 16;
  rects.push({ name: "レース見出し", x: innerX, y, w: innerW, h: 26 * 1.5 });
  y += 26 * 1.5 + 4;
  rects.push({ name: "レース説明", x: innerX, y, w: innerW, h: 16 * 1.5 * 2 });
  y += 16 * 1.5 * 2 + 8;
  rects.push({ name: "レース注意札", x: innerX, y, w: innerW, h: 15.5 * 1.5 + 20 });
  y += 15.5 * 1.5 + 20 + 16;
  y = gridRow(rects, "モード札", innerX, y, innerW, 2, 8, 12 * 2 + 19 * 1.5 + 13.5 * 1.5 * 2);
  rects.push({ name: "ガレージ札", x: innerX, y: y + 12, w: innerW, h: 180 });
  surfaces.push({ name: "レース入口", rects, scrollable: true });
  const mode = rects.filter((r) => r.name.startsWith("モード札"));
  check("レースのモード札が最初の画面内",
    mode.every((r) => r.y + r.h <= H),
    `下端=${Math.round(Math.max(...mode.map((r) => r.y + r.h)))} / ${H}`);
  // in-race corner buttons at fixed tops
  const raceBtns: Rect[] = [
    { name: "レース中断", x: 12, y: 248, w: labelW("広間へ戻る", 16, 16), h: 16 * 1.5 + 16 },
    { name: "やり直し", x: 12, y: 296, w: labelW("最初からやり直す", 16, 16), h: 16 * 1.5 + 16 },
  ];
  surfaces.push({ name: "レース中ボタン", rects: raceBtns, scrollable: false });
  check("レース中ボタンは画面内に収まる",
    raceBtns.every((r) => r.y + r.h <= H && r.x + r.w <= W),
    raceBtns.map((r) => `${r.name}下端=${Math.round(r.y + r.h)}`).join(" "));
}

// ---- duel lobby ----
{
  const rects: Rect[] = [];
  const wrapPad = px(decl(short, ".cg-duel-wrap", "padding"), 16);
  const panelW = Math.min(W - wrapPad * 2, 512); // max-w-lg
  const panelX = (W - panelW) / 2;
  const headPad = 14; // .cg-duel-head short padding 10px 14px 0
  const innerX = panelX + headPad, innerW = panelW - headPad * 2;
  let y = wrapPad + 10;
  const titleFont = px(decl(short, ".cg-duel-head .font-display", "font-size"), 24);
  rects.push({ name: "決闘見出し", x: innerX, y, w: innerW, h: titleFont * 1.5 });
  y += titleFont * 1.5;
  const noteFont = px(decl(short, ".cg-duel-note", "font-size"), 14.5);
  const noteH = 12 + noteFont * 1.45 * 2;
  rects.push({ name: "決闘注意札", x: innerX, y: y + 6, w: innerW, h: noteH });
  y += 6 + noteH;
  const shopPad = px(decl(short, ".cg-duel-shop", "padding-top"), 10);
  const shopH = shopPad * 2 + 15.5 * 1.5;
  rects.push({ name: "決闘ショップ札", x: innerX, y: y + 6, w: innerW, h: shopH });
  y += 6 + shopH;
  const nameH = rem(decl(short, ".cg-duel-name input, .cg-duel-name button", "height"), 40);
  rects.push({ name: "名前欄", x: innerX, y: y + 6, w: innerW, h: nameH });
  y += 6 + nameH;
  const tabH = rem(decl(short, ".cg-duel-tabs > button", "height"), 40);
  y = gridRow(rects, "決闘タブ", innerX, y + 6, innerW, 4, 6, tabH);
  // scroll column between head and close bar (flex-1 min-h-0)
  const closePadB = 10;
  const closeH = 16 + 16 * 1.5;
  const closeY = H - wrapPad - closePadB - closeH;
  rects.push({
    name: "決闘ロビー送り欄", x: panelX, y: y + 10,
    w: panelW, h: closeY - (y + 10),
  });
  rects.push({
    name: "決闘閉じる", x: innerX, y: closeY, w: innerW, h: closeH,
  });
  surfaces.push({ name: "決闘ロビー", rects, scrollable: false });
  const scroll = rects.find((r) => r.name === "決闘ロビー送り欄") as Rect;
  check("決闘ロビーの送り欄に高さが残る",
    scroll.h >= 140 && app.includes("cg-duel-scroll min-h-0 flex-1 overflow-y-auto"),
    `送り欄高=${Math.round(scroll.h)}`);
}

// ---- gamble hall ----
{
  const rects: Rect[] = [];
  const innerX = 12, innerW = W - 24; // px-3, max-w-3xl capped
  let y = 6; // cg-short-inner short padding-top
  rects.push({ name: "ホール見出し行", x: innerX, y, w: innerW, h: 19 * 1.5 + 12 });
  y += 19 * 1.5 + 12 + 8;
  const sumPad = px(decl(short, ".cg-gamble-summary", "padding-top"), 12);
  const sumH = sumPad * 2 + 22 * 1.5 + 14.5 * 1.5 + 36;
  rects.push({ name: "ホール集計札", x: innerX, y, w: innerW, h: sumH });
  y += sumH;
  const promptMt = px(decl(short, ".cg-gamble-prompt", "margin-top"), 12);
  const promptFont = px(decl(short, ".cg-gamble-prompt", "font-size"), 19);
  rects.push({
    name: "ホール案内文", x: innerX, y: y + promptMt,
    w: innerW, h: promptFont * 1.5,
  });
  y += promptMt + promptFont * 1.5 + 12;
  const screenH = rem(decl(short, ".cg-cabinet-screen", "height"), 96);
  const cabH = screenH + 64;
  y = gridRow(rects, "台札", innerX, y, innerW, 2, 12, cabH, 4);
  surfaces.push({ name: "ギャンブルホール", rects, scrollable: true });
  const firstRow = rects.filter((r) => r.name === "台札1" || r.name === "台札2");
  check("ギャンブルの最初の台が最初の画面内",
    firstRow.every((r) => r.y + r.h <= H),
    `台下端=${Math.round(Math.max(...firstRow.map((r) => r.y + r.h)))} / ${H}`);
}

// ---- play plaza ----
{
  const rects: Rect[] = [];
  const innerX = 12, innerW = W - 24; // px-3
  let y = 6;
  rects.push({ name: "広場見出し行", x: innerX, y, w: innerW, h: 26 * 1.25 + 8 });
  y += 26 * 1.25 + 8;
  const entGap = px(decl(short, ".cg-play-entries", "gap"), 8);
  const entPad = 7; // short .cg-play-entries > button padding
  const entH = entPad * 2 + 16 * 1.25 + 12.5 * 1.4;
  // three full-width banners then a two-column row
  for (let i = 0; i < 3; i++) {
    rects.push({
      name: `広場入口札${i + 1}`, x: innerX, y: y + 8 + i * (entH + entGap),
      w: innerW, h: entH,
    });
  }
  y += 8 + 3 * (entH + entGap);
  y = gridRow(rects, "広場入口小札", innerX, y, innerW, 2, entGap, entH);
  const catGap = px(decl(short, ".cg-play-cats", "gap"), 8);
  y = flexWrap(rects, "分類札", innerX, y + 8, innerW, catGap, 14 * 1.5 + 8,
    ["すべて", "対戦", "運だめし", "腕だめし", "じっくり"]
      .map((s) => labelW(s, 14, 10)));
  y = gridRow(rects, "遊び札", innerX, y + 8, innerW, 4, 5, 64, 9);
  surfaces.push({ name: "遊び広場", rects, scrollable: true });
  const first = rects.find((r) => r.name === "広場入口札1") as Rect;
  check("遊び広場の最初の入口が最初の画面内",
    first.y + first.h <= H,
    `入口下端=${Math.round(first.y + first.h)} / ${H}`);
}

// ---- overlap + horizontal spill, every surface ----
for (const s of surfaces) {
  let overlaps = 0, spill = 0;
  const pairs: string[] = [];
  for (let i = 0; i < s.rects.length; i++) {
    const a = s.rects[i] as Rect;
    if (a.x < -0.5 || a.x + a.w > W + 0.5) spill++;
    for (let j = i + 1; j < s.rects.length; j++) {
      const b = s.rects[j] as Rect;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.5 && oy > 0.5) {
        overlaps++;
        pairs.push(`${a.name}×${b.name}`);
      }
    }
  }
  check(`${s.name} 重なり0・横はみ出し0`,
    overlaps === 0 && spill === 0,
    `要素${s.rects.length} 重なり${overlaps}` +
    (pairs.length ? `(${pairs.join(",")})` : "") +
    ` はみ出し${spill}` +
    (s.scrollable ? " 縦送り可" : ""));
}

// ---- entrance -> start -> finish -> again wiring ----
const wiring: [string, string, string[]][] = [
  ["タイトル", app, [
    "onClick={start}",
    'onClick={() => openOnline("arena")}',
    "onClick={openGamble}",
    "onClick={() => openPlay()}",
    "onClick={() => enterPracticeFromUi()}",
    "onClick={openRace}",
  ]],
  ["試し跳びの庭", app, [
    'aria-label="試し跳びの庭へ行く"',
    "試し跳びの庭の入口へ戻る",
    "cycleTrialWeapon(1)",
  ]],
  ["レース", raceUi, [
    "グランプリスタート",
    "レースをやめて集いの広間へ戻る",
    "もう一度レースする",
    "もう一度タイムアタックする",
  ]],
  ["決闘", app, [
    "チーム戦オンライン${teamSizeSel}対${teamSizeSel}を始める",
    "オンライン フリーフォーオール（最大8人・参加者募集中）を始める",
    "onClick={closeOnline}",
  ]],
  ["ギャンブル", gambleUi, [
    "ギャンブルホールを出て集いの広間へ戻る",
  ]],
  ["遊び広場", playUi, [
    'aria-label="集いの広間へ戻る"',
    "もう1回！",
    "途中でやめる（参加費は戻らず、報酬もなし）",
  ]],
];
for (const [name, src, needles] of wiring) {
  const missing = needles.filter((n) => !src.includes(n));
  check(`${name} 入口→開始→終了→もう1回導線`,
    missing.length === 0,
    missing.length ? `不足: ${missing.join(" / ")}` : `${needles.length}件あり`);
}
// gamble machines: spin + settle + spin again lives in the
// hall machine components
const gambleAll = gambleUi + readFileSync("client/src/gamble-ui.tsx", "utf8");
check("ギャンブル 回す→精算→もう一度導線",
  gambleAll.includes("精算") && gambleAll.includes("もう一度オート"),
  "精算ともう一度オートの文言あり");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
