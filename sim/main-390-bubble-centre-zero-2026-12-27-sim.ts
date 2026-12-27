// 390幅吹き出しの中央重なり最大26%を全場面0にする
// (2026-12-27, SPEC-2026-12-24.2,
// packet main-390-bubble-centre-zero-2026-12-27)。
//
// 前スライスと同じ36場面（390x844/390x590・6種類・
// 狐位置3通り）で drawBubble の配置探索を実際に呼び、
// 中央矩形（中央50%x50%）との重なりが正確に0、占有率
// 10.3%以下、狐可視割合1.000を直接assertする。短い
// 画面では全種類が2行折りたたみ（題・価格）になり、
// 押すと説明文全文へ広がる到達も同じ場面で確かめる。
// わざと壊した配置（旧寸法・画面中央置き）が赤になる
// 判定も含める。通常幅384px全文表示は後退なし。
//
//   bun sim/main-390-bubble-centre-zero-2026-12-27-sim.ts
import * as fs from "node:fs";
import { G, makeGame, check, finish, coreRegression } from "./main-slice-harness.ts";

const game = fs.readFileSync("client/src/game.ts", "utf8");

interface Rect { x: number; y: number; w: number; h: number }
const overlap = (a: Rect, b: Rect) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};
const centreOf = (W: number, H: number): Rect =>
  ({ x: W * 0.25, y: H * 0.25, w: W * 0.5, h: H * 0.5 });
// 受け入れ判定そのもの: 中央重なり0（端の接触のみ可）
const centreOk = (bubble: Rect, W: number, H: number) =>
  overlap(bubble, centreOf(W, H)) === 0;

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

// 代表ブロック: 各種類1件（前スライスと同じ36場面）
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
  // 実DOMのHUD矩形（前スライスと同じ実測値）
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
  const foxArea = overlap(bubble, fox);
  return {
    bubble, layout, scale,
    occupancy: (bubble.w * bubble.h) / (W * H),
    centreArea: overlap(bubble, centreOf(W, H)),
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
      worstCentre = Math.max(worstCentre, r.centreArea);
      worstFox = Math.min(worstFox, r.foxVisible);
      console.log(
        `SCENE ${name} bubble=(${r.bubble.x},${Math.round(r.bubble.y)},` +
        `${r.bubble.w}x${Math.round(r.bubble.h)}) ` +
        `占有率=${(r.occupancy * 100).toFixed(1)}% ` +
        `中央重なり=${Math.round(r.centreArea)}px2 ` +
        `狐可視=${r.foxVisible.toFixed(3)}`);
      check(`${name} 中央重なり0`, centreOk(r.bubble, W, H),
        `${Math.round(r.centreArea)}px2`);
      check(`${name} 狐可視割合1.000`, r.foxVisible === 1,
        r.foxVisible.toFixed(3));
      check(`${name} 占有率10.3%以下`, r.occupancy <= 0.103,
        `${(r.occupancy * 100).toFixed(1)}%`);
      check(`${name} 画面内`, r.bubble.x >= 0 && r.bubble.y >= 0 &&
        r.bubble.x + r.bubble.w <= W && r.bubble.y + r.bubble.h <= H,
        `(${r.bubble.x},${Math.round(r.bubble.y)}) ${r.bubble.w}x${Math.round(r.bubble.h)}`);
      if (H === 590)
        check(`${name} 短い画面は2行折りたたみ（題1行・価格1行）`,
          r.layout.tight === true && r.layout.title.length === 1 &&
          r.layout.status.length === 1 && r.layout.body.length === 0,
          `title=${r.layout.title.length} status=${r.layout.status.length}`);
    }
  }
}
console.log(`WORST 占有率=${(worstOcc * 100).toFixed(1)}% 中央重なり最大=${Math.round(worstCentre)}px2 狐可視=${worstFox.toFixed(3)} scenes=${scenes}`);
check("36場面すべて中央重なり0", scenes === 36 && worstCentre === 0,
  `scenes=${scenes} worst=${Math.round(worstCentre)}px2`);

// わざと壊した配置が赤になる判定: 旧寸法（270x88を
// 390x590の上部帯に置く）と画面中央置きは、同じ
// centreOk で必ず不合格になる
{
  const oldShape: Rect = { x: 8, y: 94, w: 270, h: 88 };
  const centred: Rect = { x: 83, y: 246, w: 224, h: 49 };
  const edgeTouch: Rect = { x: 8, y: 99, w: 224, h: 48.5 };
  check("壊した配置（旧寸法270x88）は中央重なりで赤",
    !centreOk(oldShape, 390, 590) &&
    overlap(oldShape, centreOf(390, 590)) > 0,
    `${Math.round(overlap(oldShape, centreOf(390, 590)))}px2`);
  check("壊した配置（画面中央置き）は中央重なりで赤",
    !centreOk(centred, 390, 590),
    `${Math.round(overlap(centred, centreOf(390, 590)))}px2`);
  check("端の接触のみは合格（下端=中央上端）",
    centreOk(edgeTouch, 390, 590), "接触のみ");
}

// 説明文全文への到達（390x590）: 全種類で折りたたみ
// 既定→吹き出し中心を押す→全文（題・範囲・本文・
// 価格）→もう一度押す→折りたたみへ戻る
for (const blk of reps) {
  const info = g.blockInfo(blk);
  const folded = stage(blk, 390, 590, 195, 0.56);
  const foldedText = folded
    ? [...folded.layout.title, folded.layout.hint ?? "",
       ...folded.layout.status].join("")
    : "";
  check(`390x590 ${blk.kind} 既定は折りたたみで押す案内がある`,
    !!folded && folded.layout.body.length === 0 &&
    foldedText.includes("詳しい説明") &&
    foldedText.includes(info.status.slice(0, 6)),
    foldedText.slice(0, 60));
  const cx = (folded?.bubble.x ?? 0) + (folded?.bubble.w ?? 0) / 2;
  const cy = (folded?.bubble.y ?? 0) + (folded?.bubble.h ?? 0) / 2;
  const hit = g.toggleBubbleAt(cx, cy);
  const expanded = stage(blk, 390, 590, 195, 0.56);
  const expandedText = expanded
    ? [...expanded.layout.title, ...expanded.layout.scope,
       ...expanded.layout.body, ...expanded.layout.status]
        .join("").replace(/\s/g, "")
    : "";
  const fullLines = info.lines.join("").replace(/\s/g, "");
  check(`390x590 ${blk.kind} 押すと説明文全文へ到達できる`,
    hit === true && !!expanded && expanded.layout.body.length >= 1 &&
    expandedText.includes(fullLines.slice(0, 24)) &&
    expandedText.includes(info.scopeLabel.replace(/\s/g, "")) &&
    expandedText.includes(info.status.replace(/\s/g, "").slice(0, 12)),
    expandedText.slice(0, 80));
  check(`390x590 ${blk.kind} 開いた吹き出しも狐を覆わない`,
    !!expanded && expanded.foxVisible === 1,
    expanded?.foxVisible.toFixed(3) ?? "なし");
  const cx2 = (expanded?.bubble.x ?? 0) + (expanded?.bubble.w ?? 0) / 2;
  const cy2 = (expanded?.bubble.y ?? 0) + (expanded?.bubble.h ?? 0) / 2;
  g.toggleBubbleAt(cx2, cy2);
  const refolded = stage(blk, 390, 590, 195, 0.56);
  check(`390x590 ${blk.kind} もう一度押すと折りたたみへ戻る`,
    !!refolded && !!folded &&
    Math.round(refolded.bubble.h) === Math.round(folded.bubble.h) &&
    centreOk(refolded.bubble, 390, 590),
    `refolded h=${Math.round(refolded?.bubble.h ?? 0)}`);
}

// 価格文から移した詳細が説明文に残っている（削除なし）
{
  const rebirth = reps.find((b: any) => b.kind === "rebirth");
  const info = g.blockInfo(rebirth);
  check("転生の条件詳細は説明文に残る",
    info.lines.join("").includes(
      "条件：星の欠片1個以上（紋章1つ、または生涯400万枚で1個）"),
    info.lines.join(" / "));
  const fresh: any = makeGame([]);
  fresh.save.coins = 0;
  const up = fresh.scene.blocks.find((b: any) => b.kind === "upgrade");
  const upInfo = fresh.blockInfo(up);
  check("技の周分詳細は説明文に残る",
    upInfo.lines.join("").includes("周分のコインがいる") &&
    !upInfo.status.includes("周分"),
    `${upInfo.status} / ${upInfo.lines.join(" / ")}`);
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
check("短い画面の2行折りたたみと中央0探索がある",
  game.includes("cg-390zero") &&
  game.includes("centreAreaAt(best.x, best.y) === 0"), "cg-390zero");
check("吹き出しを押す到達方法が実入力に配線されている",
  game.includes("toggleBubbleAt") &&
  /onPointerDown[\s\S]{0,900}toggleBubbleAt/.test(game),
  "onPointerDown -> toggleBubbleAt");
check("撮影用一時コード残存0件",
  !/cg-capture|__cgShot|shotHook|cg-shot-temp/.test(game), "なし");

coreRegression();
finish();
