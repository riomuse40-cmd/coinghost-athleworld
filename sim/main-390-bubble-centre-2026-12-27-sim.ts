// 390幅で説明吹き出しが画面中央を大きく占める配置の是正
// (2026-12-27, SPEC-2026-12-24.2,
// packet main-390-bubble-centre-2026-12-27)。
//
// drawBubble の配置探索を実際に呼び、代表場面ごとに
// 吹き出し占有率（画面面積比）、画面中央矩形（中央
// 50%x50%）との重なり面積・割合、狐可視割合を測る。
// 狭幅では折りたたみ表示が既定で、吹き出しを押すと
// 説明文全文へ広がる到達方法も同じ場面で確かめる。
// 通常幅は従来どおり全文・384px幅で後退なし。
//
//   bun sim/main-390-bubble-centre-2026-12-27-sim.ts
import * as fs from "node:fs";
import { G, makeGame, check, finish, coreRegression } from "./main-slice-harness.ts";

const game = fs.readFileSync("client/src/game.ts", "utf8");

interface Rect { x: number; y: number; w: number; h: number }
const overlap = (a: Rect, b: Rect) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};

const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
g.save.coins = 150;
// 文字幅を実物寄りに測る（全角=フォントpx、半角=0.55倍）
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

// 代表ブロック: 各種類1件（工房・案内広場相当の入口配置）
const kinds = ["upgrade", "ghost", "unit", "perk", "ghostspeed", "rebirth"];
const reps = kinds.map((k) =>
  g.scene.blocks.find((b: any) => b.kind === k)).filter(Boolean);
console.log(`REPS ${reps.map((b: any) => `${b.kind}@${b.floorY}`).join(" ")}`);

function stage(blk: any, W: number, H: number, foxCx: number, feetRatio: number) {
  const scale = G.cameraViewScale(W, H);
  const cx = blk.x + 26;
  g.px = cx - 17; g.py = blk.floorY - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.started = true;
  g.activeCourseId = null;
  g.viewW = W / scale; g.viewH = H / scale;
  g.camX = cx - foxCx / scale;
  g.camY = blk.floorY - (H * feetRatio) / scale;
  g.nearBlock = blk; g.bubbleT = 1;
  g.bubblePlace = null; g.bubbleCache = null; g.bubbleSprite = null;
  // 実DOMのHUD矩形（390x844実画面 390-4f-entry.png 実測:
  // 上部2段はy84まで、ミニマップは右上y92-156、左の帯は空く）
  g.hudAvoidRects = W < 560 ? [
    { x: 2, y: 4, w: W - 4, h: 84 },
    { x: W - 106, y: 92, w: 96, h: 64 },
    { x: 8, y: H - 256, w: W - 16, h: 68 },
    { x: 6, y: H - 154, w: 170, h: 148 },
    { x: W - 176, y: H - 154, w: 170, h: 148 },
  ] : null;
  g.hudAvoidSig = "sim-dom";
  g.hudAvoidAt = performance.now();
  g.drawBubble(W, H, scale);
  const place = g.bubblePlace, layout = g.bubbleCache;
  if (!place || !layout) return null;
  const bubble: Rect = { x: place.x, y: place.y, w: layout.bw, h: layout.bh };
  const fox: Rect = {
    x: (g.px - 18 - g.camX) * scale,
    y: (g.py - 36 - g.camY) * scale,
    w: 70 * scale, h: 86 * scale,
  };
  const centre: Rect = { x: W * 0.25, y: H * 0.25, w: W * 0.5, h: H * 0.5 };
  const foxArea = overlap(bubble, fox);
  return {
    bubble, layout, scale,
    occupancy: (bubble.w * bubble.h) / (W * H),
    centreArea: overlap(bubble, centre),
    centreRatio: overlap(bubble, centre) / (bubble.w * bubble.h),
    foxVisible: Math.max(0, 1 - foxArea / (fox.w * fox.h)),
  };
}

let worstOcc = 0, worstCentre = 0, worstFox = 1, scenes = 0;
for (const [W, H] of [[390, 844], [390, 590]] as [number, number][]) {
  for (const blk of reps) {
    for (const [foxCx, feet] of [[195, 0.56], [255, 0.5], [120, 0.56]] as [number, number][]) {
      const r = stage(blk, W, H, foxCx, feet);
      const name = `${W}x${H} ${blk.kind} foxCx=${foxCx}`;
      if (!r) { check(`${name} 吹き出しが出る`, false, "なし"); continue; }
      scenes++;
      worstOcc = Math.max(worstOcc, r.occupancy);
      worstCentre = Math.max(worstCentre, r.centreRatio);
      worstFox = Math.min(worstFox, r.foxVisible);
      console.log(
        `SCENE ${name} bubble=(${r.bubble.x},${Math.round(r.bubble.y)},` +
        `${r.bubble.w}x${Math.round(r.bubble.h)}) ` +
        `占有率=${(r.occupancy * 100).toFixed(1)}% ` +
        `中央重なり=${Math.round(r.centreArea)}px2(${(r.centreRatio * 100).toFixed(0)}%) ` +
        `狐可視=${r.foxVisible.toFixed(3)}`);
      check(`${name} 狐可視割合1.000`, r.foxVisible === 1,
        r.foxVisible.toFixed(3));
      check(`${name} 占有率が小さい`,
        r.occupancy <= (H >= 800 ? 0.085 : 0.12),
        `${(r.occupancy * 100).toFixed(1)}%`);
      check(`${name} 中央重なりは端のみ（吹き出し面積の30%以下）`,
        r.centreRatio <= 0.30,
        `${Math.round(r.centreArea)}px2 ${(r.centreRatio * 100).toFixed(0)}%`);
      check(`${name} 画面内`, r.bubble.x >= 0 && r.bubble.y >= 0 &&
        r.bubble.x + r.bubble.w <= W && r.bubble.y + r.bubble.h <= H,
        `(${r.bubble.x},${Math.round(r.bubble.y)}) ${r.bubble.w}x${Math.round(r.bubble.h)}`);
    }
  }
}
console.log(`WORST 占有率=${(worstOcc * 100).toFixed(1)}% 中央割合=${(worstCentre * 100).toFixed(0)}% 狐可視=${worstFox.toFixed(3)} scenes=${scenes}`);

// 説明文全文への到達: 狭幅の吹き出しを押すと全文へ広がり、
// もう一度押すと折りたたみへ戻る。押す前は本文が畳まれている。
{
  const blk = reps.find((b: any) => b.kind === "upgrade");
  const folded = stage(blk, 390, 844, 195, 0.56);
  const info = g.blockInfo(blk);
  const foldedText = folded
    ? [...folded.layout.title, ...folded.layout.scope,
       folded.layout.scopePill ?? "", folded.layout.hint ?? "",
       ...folded.layout.body, ...folded.layout.status].join("")
    : "";
  console.log(`FOLD folded=${folded?.bubble.w}x${Math.round(folded?.bubble.h ?? 0)} bodyLines=${folded?.layout.body.length}`);
  check("狭幅の既定は折りたたみ（本文は畳まれ、押す案内がある）",
    !!folded && !foldedText.includes(info.lines[0].slice(0, 12)) &&
    foldedText.includes("詳しい説明"),
    foldedText.slice(0, 80));
  // 吹き出しの中心を実入力相当で押す
  const cx = (folded?.bubble.x ?? 0) + (folded?.bubble.w ?? 0) / 2;
  const cy = (folded?.bubble.y ?? 0) + (folded?.bubble.h ?? 0) / 2;
  const hit = typeof g.toggleBubbleAt === "function"
    ? g.toggleBubbleAt(cx, cy) : false;
  check("吹き出しを押すと開く判定になる", hit === true, `hit=${hit}`);
  const expanded = stage(blk, 390, 844, 195, 0.56);
  const expandedText = expanded
    ? [...expanded.layout.title, ...expanded.layout.scope,
       ...expanded.layout.body, ...expanded.layout.status].join("")
    : "";
  console.log(`EXPAND expanded=${expanded?.bubble.w}x${Math.round(expanded?.bubble.h ?? 0)} bodyLines=${expanded?.layout.body.length}`);
  check("開くと説明文全文へ到達できる",
    !!expanded && expanded.layout.body.length >= 1 &&
    expanded.bubble.h > folded.bubble.h &&
    expandedText.replace(/\s/g, "").includes(
      info.lines[0].replace(/\s/g, "").slice(0, 20)),
    expandedText.slice(0, 80));
  check("開いた吹き出しも狐を覆わない",
    !!expanded && expanded.foxVisible === 1,
    expanded?.foxVisible.toFixed(3) ?? "なし");
  // もう一度押すと畳まれる
  const cx2 = (expanded?.bubble.x ?? 0) + (expanded?.bubble.w ?? 0) / 2;
  const cy2 = (expanded?.bubble.y ?? 0) + (expanded?.bubble.h ?? 0) / 2;
  if (typeof g.toggleBubbleAt === "function") g.toggleBubbleAt(cx2, cy2);
  const refolded = stage(blk, 390, 844, 195, 0.56);
  check("もう一度押すと折りたたみへ戻る",
    !!refolded && !!folded &&
    Math.round(refolded.bubble.h) === Math.round(folded.bubble.h),
    `refolded h=${Math.round(refolded?.bubble.h ?? 0)} folded h=${Math.round(folded?.bubble.h ?? 0)}`);
  // 別のブロックへ移ると折りたたみから始まる
  const other = reps.find((b: any) => b.kind === "rebirth");
  const otherStage = stage(other, 390, 844, 195, 0.56);
  const otherText = otherStage
    ? [...otherStage.layout.body, otherStage.layout.hint ?? ""].join("") : "";
  check("別のブロックでは折りたたみから始まる",
    !!otherStage && otherText.includes("詳しい説明"),
    otherText.slice(0, 60));
}

// 通常幅: 従来どおり全文・384px幅（後退なし）
{
  const blk = reps.find((b: any) => b.kind === "upgrade");
  const r = stage(blk, 1280, 800, 640, 0.56);
  console.log(`NORMAL bubble=${r?.bubble.w}x${Math.round(r?.bubble.h ?? 0)} bodyLines=${r?.layout.body.length} 狐可視=${r?.foxVisible.toFixed(3)}`);
  check("通常幅は384px・全文表示のまま",
    !!r && r.bubble.w === 384 && r.layout.body.length >= 1 &&
    ![...r.layout.body].join("").includes("詳しい説明"),
    `w=${r?.bubble.w} body=${r?.layout.body.length}`);
  check("通常幅でも狐可視割合1.000", !!r && r.foxVisible === 1,
    r?.foxVisible.toFixed(3) ?? "なし");
}

// 文字サイズ下限・配置の仕組み
check("狭幅の文字サイズ下限を守る（本文15px・状態16.5px・題17px）",
  game.includes("phoneBubble ? 17") && game.includes("phoneBubble ? 15") &&
  game.includes("phoneBubble ? 16.5"), "17/15/16.5px");
check("配置探索が画面中央の重なりを避ける",
  game.includes("cg-390centre"), "中央回避スコア");
check("吹き出しを押す到達方法が実入力に配線されている",
  game.includes("toggleBubbleAt") &&
  /onPointerDown[\s\S]{0,900}toggleBubbleAt/.test(game),
  "onPointerDown -> toggleBubbleAt");
check("撮影用一時コード残存0件",
  !/cg-capture|__cgShot|shotHook|cg-shot-temp/.test(game), "なし");

coreRegression();
finish();
