// 390幅で説明吹き出しが狐を覆い、上部ボタンが3段以上に
// 積み上がる配置の是正 (2026-12-27, SPEC-2026-12-24.2,
// packet main-390-bubble-fox-2026-12-27)。
//
// 前スライスの390-4f-climb-entry / 390-6f-climb-entryでは
// 白い説明吹き出しが狐の体を覆い耳と頭頂だけが見えた。
// 前スライスの狐可視割合は吹き出しを含めていなかった。
// 本simは drawBubble の配置探索を実際に呼び、吹き出し
// 矩形と狐の見た目矩形（耳から足まで）の重なり面積と
// 可視割合を、工房の各階・狐の立つ位置ごとに直接測る。
// 上部ボタンは App.tsx のクラスから段数を数える。
//
//   bun sim/main-390-bubble-fox-2026-12-27-sim.ts
import * as fs from "node:fs";
import { G, makeGame, check, finish, coreRegression } from "./main-slice-harness.ts";

const app = fs.readFileSync("client/src/App.tsx", "utf8");
const game = fs.readFileSync("client/src/game.ts", "utf8");

const W = 390, H = 844;
const scale = G.cameraViewScale(W, H);
console.log(`SCALE ${scale.toFixed(3)} viewW=${Math.round(W / scale)} viewH=${Math.round(H / scale)}`);

interface Rect { x: number; y: number; w: number; h: number }
const overlap = (a: Rect, b: Rect) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};

// 狐の見た目矩形（画面px）: 物理34x44の周りに耳・尾・
// 足がはみ出す分を含む。配置探索が避けるべき矩形。
function foxVisual(g: any): Rect {
  return {
    x: (g.px - 18 - g.camX) * scale,
    y: (g.py - 36 - g.camY) * scale,
    w: (34 + 36) * scale,
    h: (44 + 42) * scale,
  };
}

// ---- 吹き出し配置の実測: 各階工房 x 狐の位置 ----
// 狐は説明対象ブロックの真下（入口配置）と左右へずれた
// 位置、カメラは狐の足が画面の約56%に来る高さ。
const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
g.save.coins = 150;
// 文字幅を実物寄りに測る（全角=フォントpx、半角=0.55倍）。
// 共通スタブの「文字数x10」では吹き出しが実際より低く
// なり、画面の重なりが再現しない。
const ctxState: any = { font: "15px sans" };
g.ctx = new Proxy(ctxState, {
  get(t, p) {
    if (p === "font") return t.font;
    if (p === "measureText")
      return (s: string) => {
        const px = parseFloat((/([\d.]+)px/.exec(t.font ?? "") ?? [])[1] ?? "15");
        let w = 0;
        for (const ch of String(s))
          w += (ch.codePointAt(0) ?? 0) > 0x2000 ? px : px * 0.55;
        return { width: w };
      };
    if (p === "createLinearGradient" || p === "createRadialGradient")
      return () => ({ addColorStop() {} });
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    return (..._a: any[]) => undefined;
  },
  set(t, p, v) { t[p] = v; return true; },
});
const blocks = g.scene.blocks.filter(
  (b: any) => b.kind === "ghost" || b.kind === "unit");
const floors = [...new Set(blocks.map((b: any) => b.floorY))].sort(
  (a: number, b: number) => b - a);
console.log(`FLOORS ${floors.length} blocks=${blocks.length}`);

let worst = 1, worstName = "", scenes = 0, bubbleScenes = 0;
for (const floorY of floors as number[]) {
  const onFloor = blocks.filter((b: any) => b.floorY === floorY);
  // 階ごとに代表ブロック（影狐優先、なければ先頭）
  const blk = onFloor.find((b: any) => b.kind === "ghost") ?? onFloor[0];
  for (const [foxCx, feetRatio] of [
    [195, 0.56], [255, 0.56], [255, 0.5], [120, 0.5],
    [330, 0.56], [60, 0.56], [255, 0.64], [195, 0.42],
  ] as [number, number][]) {
    const dx = foxCx;
    const cx = blk.x + 26;
    g.px = cx - 17;
    g.py = floorY - 44;
    g.vx = 0; g.vy = 0; g.grounded = true; g.started = true;
    g.activeCourseId = null;
    g.viewW = W / scale; g.viewH = H / scale;
    // 区画で止まるカメラでは狐の画面位置が寄る。入口撮影の
    // 狐中心x・足の高さを振って全配置で重なりを測る。
    g.camX = cx - foxCx / scale;
    g.camY = floorY - (H * feetRatio) / scale;
    g.nearBlock = blk;
    g.bubbleT = 1;
    g.bubblePlace = null; g.bubbleCache = null; g.bubbleSprite = null;
    // 実DOMのHUD矩形（390x844撮影実測）: 上部ボタン群・
    // 施設・ミニマップ・まとめ買い・タッチキー。DOMなしの
    // 推測矩形では画面の重なりが再現しない。
    g.hudAvoidRects = [
      { x: 2, y: 4, w: 386, h: 80 },
      { x: 2, y: 88, w: 386, h: 36 },
      { x: 284, y: 164, w: 96, h: 64 },
      { x: 8, y: 588, w: 374, h: 68 },
      { x: 6, y: 690, w: 170, h: 148 },
      { x: 214, y: 690, w: 170, h: 148 },
    ];
    g.hudAvoidSig = "sim-dom";
    g.hudAvoidAt = performance.now();
    g.drawBubble(W, H, scale);
    scenes++;
    const place = g.bubblePlace, layout = g.bubbleCache;
    if (!place || !layout) {
      console.log(`SCENE floorY=${floorY} dx=${dx} 吹き出しなし`);
      continue;
    }
    bubbleScenes++;
    const bubble: Rect = { x: place.x, y: place.y, w: layout.bw, h: layout.bh };
    const fox = foxVisual(g);
    const area = overlap(bubble, fox);
    const visible = Math.max(0, 1 - area / (fox.w * fox.h));
    const name = `工房 floorY=${floorY} dx=${dx}`;
    if (visible < worst) { worst = visible; worstName = name; }
    console.log(
      `SCENE ${name} bubble=(${bubble.x},${bubble.y},${bubble.w}x${Math.round(bubble.h)}) ` +
      `fox=(${Math.round(fox.x)},${Math.round(fox.y)},${Math.round(fox.w)}x${Math.round(fox.h)}) ` +
      `overlap=${Math.round(area)}px2 visible=${visible.toFixed(3)}`);
    check(`${name} 吹き出しと狐の重なり0`, area === 0,
      `overlap=${Math.round(area)}px2 visible=${visible.toFixed(3)}`);
    check(`${name} 吹き出しが画面内・文が読める幅`,
      bubble.x >= 0 && bubble.x + bubble.w <= W &&
      bubble.y >= 0 && bubble.y + bubble.h <= H && bubble.w >= 196,
      `x=${bubble.x} y=${bubble.y} w=${bubble.w} h=${Math.round(bubble.h)}`);
  }
}
console.log(`WORST ${worstName} visible=${worst.toFixed(3)} scenes=${scenes} bubble=${bubbleScenes}`);
check("吹き出しが出る場面で測れている", bubbleScenes >= 10,
  `${bubbleScenes}/${scenes}`);

// キャッシュ中: 吹き出しを置いた後、量子化の範囲内で狐が
// 吹き出しの下へ歩き入っても、置き直して狐を隠さない。
{
  const blk = blocks.find((b: any) => b.kind === "ghost" && b.floorY === -5150);
  g.px = blk.x + 26 - 17; g.py = blk.floorY - 44;
  g.grounded = true; g.started = true; g.activeCourseId = null;
  g.viewW = W / scale; g.viewH = H / scale;
  g.camX = blk.x + 26 - 255 / scale;
  g.camY = blk.floorY - (H * 0.56) / scale;
  g.nearBlock = blk; g.bubbleT = 1;
  g.bubblePlace = null; g.bubbleCache = null; g.bubbleSprite = null;
  g.hudAvoidAt = performance.now();
  g.drawBubble(W, H, scale);
  const before = { ...g.bubblePlace };
  // 狐を吹き出しの真下へ（カメラはそのまま、量子化内）
  const bubbleCx = before.x + g.bubbleCache.bw / 2;
  g.px = g.camX + bubbleCx / scale - 17;
  g.py = g.camY + (before.y + g.bubbleCache.bh / 2) / scale - 22;
  g.hudAvoidAt = performance.now();
  g.drawBubble(W, H, scale);
  const bubble: Rect = {
    x: g.bubblePlace.x, y: g.bubblePlace.y,
    w: g.bubbleCache.bw, h: g.bubbleCache.bh,
  };
  const area = overlap(bubble, foxVisual(g));
  console.log(`CACHE before=(${before.x},${before.y}) after=(${bubble.x},${bubble.y}) overlap=${Math.round(area)}px2`);
  check("キャッシュ中も狐が入ったら吹き出しが退く", area === 0,
    `overlap=${Math.round(area)}px2`);
}

// 配置探索の優先順位: 狐が札・HUDより先に避けられる
check("配置スコアで狐回避が最優先",
  /return \[foxArea, census,/.test(game),
  /return \[foxArea, census,/.test(game) ? "[foxArea, census, 距離]" : "札・HUDが狐より優先");
check("狐の避け矩形が見た目（耳・尾）まで含む",
  game.includes("cg-390bubble") && /py - 36/.test(game),
  "py-36..py+PH+6");
check("キャッシュ中も狐が吹き出しへ入ったら置き直す",
  game.includes("bubbleCoversFox"),
  game.includes("bubbleCoversFox") ? "毎フレーム安く検査" : "量子化キャッシュのまま");
check("吹き出しの尾が狐を横切らない",
  game.includes("tailCrossesFox"),
  game.includes("tailCrossesFox") ? "尾の検査あり" : "尾の検査なし");
check("吹き出しの文の文字サイズを下げていない",
  game.includes("phoneBubble ? 15") && game.includes("phoneBubble ? 16.5"),
  "本文15px・状態16.5px");

// ---- 上部ボタン段数（390幅）----
// 是正前: 上段クラスタ2段（滑空・設定・?が2段目）+
// 施設1段 + 情報入口・ロッカー1段 = 4段。
// 是正後: 上段1段 + 施設・情報入口・ロッカー1段 = 2段。
const topOneRow = /cg-hud-top[^"]*max-sm:w-full/.test(app) &&
  app.includes("max-sm:flex-nowrap") &&
  /遊び方[\s\S]{0,400}max-sm:h-8 max-sm:w-8/.test(app);
const secondRowShared = /cg-hud-root[^"]*max-sm:flex-row/.test(app) &&
  /cg-hud-root[^"]*max-sm:flex-wrap/.test(app);
const shortLabels = app.includes("max-sm:hidden\">ロッカー") ||
  /装備<span className="max-sm:hidden">ロッカー<\/span>/.test(app);
const infoShort = /情報<span className="max-sm:hidden">/.test(app);
const rows = topOneRow && secondRowShared ? 2 : 4;
console.log(`TOPROWS ${rows} topOneRow=${topOneRow} shared=${secondRowShared} short=${shortLabels}/${infoShort}`);
check("上部ボタンが390幅で2段以内", rows <= 2, `${rows}段`);
check("情報入口と装備は狭幅で短い札", shortLabels && infoShort,
  `装備短縮=${shortLabels} 情報短縮=${infoShort}`);

// 各入口が消えていない（実入力到達の前提。撮影で押す）
for (const [name, needle] of [
  ["施設（決闘・レース・広場・勝負・賭け場）",
    "openOnline(\"arena\")|openRace|openPlay()|openPlay(true)|openGamble()"],
  ["設定", "openSettings(started ? \"hud\" : \"title\")"],
  ["ショップ", "openShop()"],
  ["地図", "onClick={openMap}"],
  ["チャット", "openOnline(\"chat\")"],
  ["情報欄開閉", "aria-expanded={hudInfoOpen}"],
  ["ミニマップ", "ミニマップから全体マップを開く"],
  ["装備ロッカー", "setLockerPanel(true)"],
  ["ポーズ（遊び方はポーズ内）", "onClick={openPause}"],
] as [string, string][]) {
  const ok = needle.split("|").every((n) => app.includes(n));
  check(`入口が残る: ${name}`, ok, ok ? "あり" : "不足");
}
check("遊び方はポーズ画面からも開ける",
  (app.match(/setHelp\(true\)/g) ?? []).length >= 2,
  `${(app.match(/setHelp\(true\)/g) ?? []).length}か所`);

// まとめ買い札は値段を読む札なので薄くしない
// (cg-bulk-nofade-1228)。代わりにカメラ下限を下げ、
// 390x844で工房の地面に立つ狐の足が札の上端より
// 上に来ることを実測する (2026-12-31)。旧下限330では
// 足が画面78%で札 (上端71%) の裏に全身が隠れた
{
  const viewH = H / scale;
  const seat = Math.min(G.CAMERA.seatMax,
    Math.max(G.CAMERA.seatMin, G.CAMERA.seatBase / viewH));
  const feetSy = (bottom: number) => {
    const targetY = -22 - viewH * seat; // F=0, 狐中心-22
    const camY = Math.min(bottom - viewH, targetY);
    return (0 - camY) / viewH;
  };
  const bulkTop = (H - 11.75 * 16 - 56) / H;
  console.log(`FOX390 seat=${seat.toFixed(3)} feet=${feetSy(G.CAMERA.bottom).toFixed(3)} ` +
    `bulkTop=${bulkTop.toFixed(3)} old330feet=${feetSy(330).toFixed(3)}`);
  check("390幅で狐の足がまとめ買い札より上",
    feetSy(G.CAMERA.bottom) < bulkTop - 0.04,
    `足${feetSy(G.CAMERA.bottom).toFixed(3)} 札上端${bulkTop.toFixed(3)}`);
  check("壊したカメラ下限330が赤になる判定",
    feetSy(330) > bulkTop, `旧下限の足${feetSy(330).toFixed(3)}`);
  check("まとめ買い札は薄くならない",
    !/cg-bulk[\s\S]{0,400}hudFade/.test(app), "値段の札は常時読める");
}

// ミニマップは2段の下へ（札を覆う高さに置かない）。
// 現仕様 (2026-12-27 main-athletic-fun-goal-map): 窓1680x1120
// (比1.500) と枠を相似にし、携帯枠144x96・通常枠208x約139
// (sm:w-52 + aspect-[3/2])。旧期待 sm:h-36 は相似化前の前提。
const miniCls = (app.match(/cg-minimap[^"]*/) ?? [""])[0];
const miniTopRem = parseFloat((miniCls.match(/top-\[([\d.]+)rem\]/) ?? [])[1] ?? "99");
const winW = Number((app.match(/const VW = tall \? 5200 : (\d+);/) ?? [])[1] ?? 0);
const winH = Number((app.match(/const VH = tall \? mini\.height : (\d+);/) ?? [])[1] ?? 0);
function parseMini(cls: string) {
  const wTok = (cls.match(/(?:^|\s)w-(\d+(?:\.\d+)?)(?:\s|$)/) ?? [])[1];
  const smWTok = (cls.match(/sm:w-(\d+(?:\.\d+)?)(?:\s|$)/) ?? [])[1];
  const asp = cls.match(/aspect-\[(\d+)\/(\d+)\]/);
  const w = wTok ? Number(wTok) * 4 : 0;
  const smW = smWTok ? Number(smWTok) * 4 : 0;
  const ratio = asp ? Number(asp[1]) / Number(asp[2]) : 0;
  const top = parseFloat((cls.match(/(?:^|\s)top-\[([\d.]+)rem\]/) ?? [])[1] ?? "0") * 16;
  const smTop = parseFloat((cls.match(/sm:top-\[([\d.]+)rem\]/) ?? [])[1] ?? "0") * 16;
  return { w, h: ratio > 0 ? w / ratio : 0, smW,
    smH: ratio > 0 ? smW / ratio : 0, ratio, top, smTop };
}
function miniSpecOk(cls: string): boolean {
  const m = parseMini(cls);
  return winW === 1680 && winH === 1120 &&
    m.w === 144 && m.h === 96 &&
    Math.abs(m.ratio - winW / winH) < 0.001 &&
    Math.abs(m.w / m.h - winW / winH) < 0.001 &&
    m.smW === 208 && Math.abs(m.smH - 208 * 2 / 3) < 0.01 &&
    m.top === 92 && m.smTop === 172 &&
    !/(?:^|\s|:)h-\d/.test(cls);
}
const mini = parseMini(miniCls);
check("ミニマップが上部2段のすぐ下", miniTopRem <= 6 && mini.top === 92,
  `top=${miniTopRem}rem (${mini.top}px)`);
check("携帯ミニマップ実寸144x96・窓1680x1120と相似",
  miniSpecOk(miniCls),
  `携帯 ${mini.w}x${mini.h} 窓${winW}x${winH} 枠比${(mini.w / mini.h).toFixed(3)}`);
check("通常幅のミニマップ寸法が現仕様どおり",
  miniSpecOk(miniCls),
  `通常 ${mini.smW}x${mini.smH.toFixed(1)} top=${mini.smTop} ${miniCls.slice(0, 120)}`);
check("壊したミニマップ寸法が赤になる判定",
  miniSpecOk(miniCls) &&
  !miniSpecOk(miniCls.replace("w-36", "w-24")) &&
  !miniSpecOk(miniCls.replace("aspect-[3/2]", "aspect-[4/3]")) &&
  !miniSpecOk(miniCls.replace("sm:w-52", "sm:w-40")) &&
  !miniSpecOk(miniCls + " sm:h-36"),
  "携帯96x64化・枠比4/3化・通常160幅化・旧sm:h-36追加はいずれも不合格");
check("通常幅の情報欄は常時表示",
  /cg-hud-info[^`]*sm:flex/.test(app), "sm:flex");

// 仕様後退なし
check("撮影用一時コード残存0件",
  !/cg-capture|__cgShot|shotHook|cg-shot-temp/.test(app + game), "なし");
check("指示語・チー牛なし（変更範囲）",
  !app.includes("チーズ牛丼") && !game.includes("チーズ牛丼"), "なし");
// 視点の倍率式は共通定数CAMERAへ移った (2026-12-27
// 全階1階カメラ)。値そのものと390幅の見える幅680を
// 直接assertする
check("視点の倍率式が不変",
  G.CAMERA.viewWPhone === 680 && G.CAMERA.viewWPhoneCss === 390 &&
  G.CAMERA.viewWSlopeNum === 560 && G.CAMERA.viewWSlopeDen === 370 &&
  G.CAMERA.viewWCap === 1240 &&
  Math.abs(W / scale - 680) < 2 &&
  [1,2,3,4,5,6,7,8].every((f:number) =>
    JSON.stringify(G.cameraParamsForFloor(f)) === JSON.stringify(G.CAMERA)),
  `viewW=${Math.round(W/scale)} CAMERA=${JSON.stringify(G.CAMERA)}`);

coreRegression();
finish();
