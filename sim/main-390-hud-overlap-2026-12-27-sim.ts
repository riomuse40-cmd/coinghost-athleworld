// 390幅で情報欄・ミニマップ・入口吹き出し・タッチボタンが
// 狐と工房札を隠す配置の是正 (2026-12-27,
// SPEC-2026-12-24.2, packet main-390-hud-overlap-2026-12-27)。
//
// 前スライスの390幅20枚で、情報欄（左・高さ約196px）と
// ミニマップ（右・144x101px）・入口ボタン・大きなタッチ
// キーが狐や札に被る画面があった（390-4f-climb-entryでは
// 狐が見えない、390-hallでは入口ボタンが狐を隠す）。
//
// 本simは App.tsx / theme.css の実際のクラス文字列から
// 390x844 のHUD矩形を組み立て、狐の代表位置ごとに
// 可視割合（重なり面積 x 不透明度を引いた割合）と
// HUD同士の重なり・横はみ出しを直接assertする。
// 是正前の矩形は前スライス撮影画像の実測値で、是正の
// 印（情報欄の開閉入口・狭幅用クラス）が無い間はその
// 実測矩形で評価されるため是正前はFAILする。
// 実画面の矩形は probe 撮影時に DOM 実測で別途記録する。
//
//   bun sim/main-390-hud-overlap-2026-12-27-sim.ts
import * as fs from "node:fs";
import { check, finish, coreRegression } from "./main-slice-harness.ts";

const app = fs.readFileSync("client/src/App.tsx", "utf8");
const css = fs.readFileSync("client/src/theme.css", "utf8");

const W = 390, H = 844;
interface Rect { name: string; x: number; y: number; w: number; h: number; op: number }
const overlap = (a: Rect, b: { x: number; y: number; w: number; h: number }) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};

// ---- 是正の印を実ソースから読む ----
const hasInfoToggle = app.includes("cg-hud-info-toggle") &&
  app.includes("aria-expanded={hudInfoOpen}");
const infoCollapsedDefault = hasInfoToggle &&
  app.includes("hudInfoOpen || hud?.inArena") &&
  /cg-hud-info[^`]*sm:flex/.test(app);
const facilityOneRow = /cg-hud-facility[^"]*max-sm:flex-nowrap/.test(app) &&
  /cg-hud-facility[^"]*max-sm:max-w-full/.test(app);
// ミニマップ狭幅寸法: クラス文字列から w-/h-/top- を読む
const miniCls = (app.match(/cg-minimap[^"]*/) ?? [""])[0];
const rem = (s: string | undefined, d: number) =>
  s ? parseFloat(s) * 16 : d;
const miniW = miniCls.includes("w-24") ? 96
  : miniCls.includes("w-36") ? 144 : 0;
const miniH = /(?:^|\s)h-16(?:\s|$)/.test(miniCls) ? 64
  : rem((miniCls.match(/h-\[([\d.]+)rem\]/) ?? [])[1], 0);
const miniTop = rem((miniCls.match(/(?:^|\s)top-\[([\d.]+)rem\]/) ?? [])[1], 0);
const touchSmall = app.includes("max-sm:h-[20vw]") &&
  app.includes("max-sm:h-[17vw]") && app.includes("max-sm:h-[13vw]");
const interactLow = /cg-interact[^`]*max-sm:bottom-\[10\.75rem\]/.test(app);
const emoteSide = /cg-emote[\s\S]{0,700}max-sm:left-2/.test(app) &&
  /cg-emote[\s\S]{0,700}max-sm:bottom-\[10\.75rem\]/.test(app);
const fadeZones = app.includes("cg-hud-fade") || app.includes("hudFade");

// ---- 390x844 HUD矩形（是正前=撮影実測、是正後=クラス値） ----
function hudRects(): Rect[] {
  const r: Rect[] = [
    // 上段1段（財布＋ボタン。2026-12-27 bubble-foxで2段化）
    { name: "上段", x: 6, y: 8, w: 378, h: 32, op: 0.72 },
  ];
  r.push(facilityOneRow
    ? { name: "施設ボタン", x: 6, y: 44, w: 247, h: 32, op: 0.88 }
    : { name: "施設ボタン", x: 6, y: 88, w: 214, h: 70, op: 0.88 });
  if (infoCollapsedDefault) {
    // 施設ボタンと同じ段に情報入口と装備（短い札）
    r.push({ name: "情報入口", x: 257, y: 44, w: 44, h: 32, op: 0.85 });
    r.push({ name: "装備ロッカー", x: 305, y: 44, w: 38, h: 32, op: 0.85 });
  } else {
    r.push({ name: "情報欄", x: 6, y: 162, w: 180, h: 196, op: 0.62 });
    r.push({ name: "装備ロッカー", x: 6, y: 362, w: 118, h: 40, op: 0.85 });
  }
  r.push({
    name: "ミニマップ", x: W - 10 - miniW, y: miniTop,
    w: miniW, h: miniH, op: 0.8,
  });
  r.push(interactLow
    ? { name: "入口ボタン", x: 140, y: H - 172 - 44, w: 240, h: 44, op: 0.95 }
    : { name: "入口ボタン", x: 148, y: 604, w: 232, h: 52, op: 0.95 });
  r.push(emoteSide
    ? { name: "エモート", x: 8, y: H - 172 - 40, w: 118, h: 40, op: 0.78 }
    : { name: "エモート", x: 170, y: 548, w: 130, h: 44, op: 0.78 });
  if (touchSmall) {
    // 上13vw+矢印17vw+余白 ≒ 高さ135px
    r.push({ name: "タッチ左", x: 10, y: H - 145, w: 150, h: 135, op: 0.55 });
    r.push({ name: "タッチ右", x: 230, y: H - 145, w: 150, h: 135, op: 0.6 });
  } else {
    r.push({ name: "タッチ左", x: 10, y: 670, w: 160, h: 164, op: 0.7 });
    r.push({ name: "タッチ右", x: 220, y: 670, w: 160, h: 164, op: 0.75 });
  }
  return r;
}
const rects = hudRects();
for (const r of rects)
  console.log(`RECT ${r.name} x=${r.x} y=${r.y} w=${r.w} h=${r.h} op=${r.op}`);

// 狐がHUDの下に入ったら退く（不透明度を下げる）対象。
// 是正前はミニマップだけ（sx>0.78 の狭い条件）。
function effectiveOp(r: Rect, foxCx: number, foxCy: number): number {
  const sx = foxCx / W, sy = foxCy / H;
  if (r.name === "ミニマップ") {
    const fades = fadeZones
      ? sx > 0.66 && sy > 0.14 && sy < 0.32
      : sx > 0.78 && sy > 0.14 && sy < 0.44;
    if (fades) return 0.22;
  }
  if (fadeZones && (r.name === "施設ボタン" || r.name === "情報入口" ||
      r.name === "装備ロッカー")) {
    if (sy < 0.22) return 0.25;
  }
  return r.op;
}

// 狐の代表位置（前スライス390幅20枚の目視位置から）:
// 登り入口・中間・到達直前、工房、集いの広間
const FOX_W = 44, FOX_H = 56;
const scenes: [string, number, number][] = [
  ["390-1f-climb-entry", 120, 470],
  ["390-1f-climb-mid", 175, 300],
  ["390-1f-climb-neartop", 240, 215],
  ["390-2f-climb-entry", 300, 250],
  ["390-2f-climb-mid", 280, 330],
  ["390-2f-climb-neartop", 205, 225],
  ["390-3f-climb-entry", 70, 300],
  ["390-3f-climb-mid", 195, 320],
  ["390-3f-climb-neartop", 205, 215],
  ["390-4f-climb-entry", 45, 300],
  ["390-4f-climb-mid", 195, 320],
  ["390-4f-climb-neartop", 205, 215],
  ["390-5f-climb-entry", 185, 300],
  ["390-5f-climb-mid", 190, 320],
  ["390-5f-climb-neartop", 205, 215],
  ["390-6f-climb-entry", 120, 385],
  ["390-6f-climb-mid", 195, 320],
  ["390-6f-climb-neartop", 185, 260],
  ["390-hall", 195, 582],
  ["390-hall-rope", 195, 582],
  ["390-workshop", 195, 560],
];
let worst = 1, worstName = "";
for (const [name, cx, cy] of scenes) {
  const fox = { x: cx - FOX_W / 2, y: cy - FOX_H / 2, w: FOX_W, h: FOX_H };
  let hidden = 0;
  const parts: string[] = [];
  for (const r of rects) {
    const a = overlap(r, fox);
    if (a > 0) {
      hidden += a * effectiveOp(r, cx, cy);
      parts.push(`${r.name}:${Math.round(a)}px2`);
    }
  }
  const visible = Math.max(0, 1 - hidden / (FOX_W * FOX_H));
  if (visible < worst) { worst = visible; worstName = name; }
  console.log(`SCENE ${name} fox=(${cx},${cy}) visible=${visible.toFixed(3)} ${parts.join(" ") || "重なりなし"}`);
  check(`${name} 狐可視割合>=0.8`, visible >= 0.8,
    `visible=${visible.toFixed(3)} ${parts.join(" ")}`);
}
console.log(`WORST ${worstName} visible=${worst.toFixed(3)}`);

// 画面中央（中央 1/3 x 1/3）がHUDで塞がれていない
{
  const center = { x: W / 3, y: H / 3, w: W / 3, h: H / 3 };
  const area = rects.reduce((s, r) => s + overlap(r, center), 0);
  check("画面中央のHUD占有が小さい", area < center.w * center.h * 0.08,
    `占有=${Math.round(area)}px2 / ${Math.round(center.w * center.h)}px2`);
}

// HUD同士の重なり0・横はみ出し0
{
  let pairs = 0, detail = "";
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i] as Rect, b = rects[j] as Rect;
      const o = overlap(a, b);
      if (o > 0) { pairs++; detail += ` ${a.name}x${b.name}:${Math.round(o)}`; }
    }
  check("HUD同士の重なり0", pairs === 0, detail || "0組");
  const out = rects.filter((r) => r.x < 0 || r.x + r.w > W);
  check("横はみ出し0", out.length === 0,
    out.map((r) => r.name).join(",") || "なし");
}

// 情報欄とミニマップの入口が390幅で開いて読める
check("情報欄の開閉入口がある", hasInfoToggle,
  hasInfoToggle ? "cg-hud-info-toggle + aria-expanded" : "入口なし");
check("情報欄は狭幅で畳んで始まる", infoCollapsedDefault,
  infoCollapsedDefault ? "畳み既定・sm:flexで通常幅は常時表示" : "常時展開");
check("情報欄の中身（場所・効率・技ON/OFF）が残る",
  app.includes("hud?.place") && app.includes("周回効率") &&
  app.includes("toggleTech") && app.includes("cg-tech-chips"),
  "place/周回効率/技チップ");
check("決闘・課程・試し跳びでは情報欄が自動で開く",
  /inArena/.test(app) && /inCourse/.test(app) && /inPractice/.test(app) &&
  infoCollapsedDefault, "体力・タイマーは畳まない");
check("ミニマップが狭幅でも見えて全体マップを開ける",
  miniW > 0 && miniW <= 110 && miniH > 0 && miniH <= 72 &&
  app.includes('aria-label="ミニマップから全体マップを開く"') &&
  (app.match(/onClick=\{openMap\}/g) ?? []).length >= 2,
  `狭幅 ${miniW}x${miniH} top=${miniTop}`);
check("施設ボタンが狭幅で1段に収まる", facilityOneRow,
  facilityOneRow ? "max-sm:flex-nowrap + max-w-full" : "2段に折り返す");
check("タッチキーが狭幅で小さく半透明寄り", touchSmall &&
  app.includes("max-sm:bg-[#f57c00]/65"),
  touchSmall ? "上13vw/矢印17vw/跳ぶ20vw" : "従来寸法");
check("入口ボタンとエモートが狐の立つ帯から退く",
  interactLow && emoteSide,
  `入口low=${interactLow} エモート横=${emoteSide}`);
check("狐が下に入るHUDが退く", fadeZones,
  fadeZones ? "施設・情報入口・ロッカー・ミニマップ" : "ミニマップのみ");

// 通常幅の後退なし: sm以上の寸法・表示が従来どおり
check("通常幅のミニマップ寸法が従来どおり",
  miniCls.includes("sm:h-36") && miniCls.includes("sm:w-52") &&
  miniCls.includes("sm:top-[10.75rem]"), miniCls.slice(0, 120));
check("通常幅の情報欄は常時表示", /cg-hud-info[^`]*sm:flex/.test(app) &&
  app.includes("max-w-[min(46vw,14.5rem)]"), "sm:flex");
check("情報入口は通常幅で出ない",
  /cg-hud-info-toggle[^"]*sm:hidden/.test(app), "sm:hidden");
check("タッチ縮小は狭幅だけ（max-sm）",
  !app.includes("h-[min(6.5rem,23vw)] w-[min(6.5rem,23vw)] max-sm") ||
  touchSmall, "通常幅の携帯キーは従来寸法");

// 仕様後退なし
check("撮影用一時コード残存0件",
  !/cg-capture|__cgShot|shotHook|cg-shot-temp/.test(app), "なし");
check("指示語・チー牛なし（変更範囲）",
  !app.includes("チーズ牛丼") && !css.includes("チーズ牛丼"), "なし");

coreRegression();
finish();
