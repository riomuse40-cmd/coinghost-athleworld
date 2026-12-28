// 390x590で入口・工房・案内広場・店・設定・遊び広場・
// ギャンブルホール入口の重なりとはみ出し
// (packet main-390x590-viewport-2026-12-28,
// SPEC-2026-12-24.3)。実画面はprobeの390幅で開いて
// 撮影・矩形測定し (evidence)、高さ590は短画面CSS
// (theme.css max-height:640px) と出荷クラスから矩形を
// 組み立てて同じ測り方 (交わり面積・組数・横はみ出し)
// で数える。probeの画面高は844で590に固定できない
// ため、実機そのものの390x590表示は未確認に残す。
// 是正2件を固定する: 台ボタンと解説ボタンの隙間
// (実画面で縦1px・面積342の重なり1組)、パネル表示中
// の案内文は下端へ寄せて見出しと閉じるを覆わない。
// 壊した入力が赤になる判定を含む。
//
//   bun sim/main-390x590-viewport-2026-12-28-sim.ts
import { readFileSync } from "node:fs";

const W = 390, H = 590;
let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const theme = readFileSync("client/src/theme.css", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
const gamble = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const play = readFileSync("client/src/play-ui.tsx", "utf8");

interface Rect { name: string; x: number; y: number; w: number; h: number }
function measure(rects: Rect[]) {
  const pairs: string[] = [];
  let area = 0, spill = 0;
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i] as Rect;
    if (a.x < -0.5 || a.x + a.w > W + 0.5) spill++;
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j] as Rect;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.5 && oy > 0.5) {
        pairs.push(`${a.name}×${b.name}`);
        area += Math.round(ox * oy);
      }
    }
  }
  const centre = rects.filter((r) =>
    r.x <= W / 2 && r.x + r.w >= W / 2 &&
    r.y <= H / 2 && r.y + r.h >= H / 2).map((r) => r.name);
  return { pairs, area, spill, centre };
}
function screen(name: string, rects: Rect[], scrollable: boolean) {
  const m = measure(rects);
  check(`${name} 重なり0・横はみ出し0`,
    m.pairs.length === 0 && m.spill === 0,
    `要素${rects.length} 重なり${m.pairs.length}組 面積${m.area}` +
    (m.pairs.length ? `(${m.pairs.join(",")})` : "") +
    ` はみ出し${m.spill}${scrollable ? " 縦送り可" : ""}`);
  return m;
}
const grid = (rects: Rect[], label: string, x: number, y: number,
  innerW: number, cols: number, gap: number, h: number, count = cols) => {
  const cw = (innerW - gap * (cols - 1)) / cols;
  for (let i = 0; i < count; i++)
    rects.push({ name: `${label}${i + 1}`,
      x: x + (i % cols) * (cw + gap),
      y: y + Math.floor(i / cols) * (h + gap), w: cw, h });
  return y + Math.ceil(count / cols) * h + (Math.ceil(count / cols) - 1) * gap;
};

// 短画面CSS帯が590に効く (640以下) ことを固定
check("短画面CSS帯は高さ590に効く",
  theme.includes("@media (max-height: 640px)") && H <= 640);

// ---- 入口 (タイトル): 短画面で開始と3入口が最初の画面内 ----
{
  const r: Rect[] = [];
  const innerX = 36, innerW = W - 72; // px-4 + panel px-5
  let y = 26;
  r.push({ name: "題字", x: innerX, y, w: innerW, h: 58 }); y += 58;
  y = grid(r, "流れ札", innerX, y + 8, innerW, 3, 8, 62);
  r.push({ name: "塔へ入る", x: innerX, y: y + 10, w: innerW, h: 53 });
  y += 10 + 53;
  y = grid(r, "入口札", innerX, y + 8, innerW, 3, 8, 56);
  screen("入口", r, true);
  check("入口 開始と3入口が590内", y <= H, `入口下端=${Math.round(y)}/${H}`);
  check("入口 縦送りと短画面圧縮",
    app.includes("cg-title-wrap absolute inset-0 flex overflow-y-auto") &&
    theme.includes(".cg-title-name { font-size: 26px"));
}

// ---- 工房 (HUD): 上段・施設・ミニマップ・まとめ買い・キー ----
{
  const r: Rect[] = [];
  r.push({ name: "所持", x: 6, y: 8, w: 62, h: 32 });
  let x = 115;
  for (const [n, w] of [["ポーズ", 32], ["地図", 34], ["チャット", 56],
    ["店札", 62], ["設定", 34], ["遊び方", 32]] as [string, number][]) {
    r.push({ name: n, x, y: 8, w, h: 32 }); x += w + 4;
  }
  x = 6;
  for (const [n, w] of [["レース", 44], ["広場", 34], ["勝負", 34],
    ["賭け場", 45], ["情報", 48], ["装備", 38]] as [string, number][]) {
    r.push({ name: n, x, y: 44, w, h: 32 }); x += w + 4;
  }
  r.push({ name: "ミニマップ", x: 236, y: 92, w: 144, h: 96 });
  // まとめ買い: 短画面 bottom 10.75rem=172、高さ64
  const bulkW = Math.min(0.96 * W, 448);
  r.push({ name: "まとめ買い", x: (W - bulkW) / 2, y: H - 172 - 64, w: bulkW, h: 64 });
  // キー群: 短画面 scale(0.84) で高さ約171
  r.push({ name: "左キー", x: 10, y: H - 171, w: 160, h: 171 });
  r.push({ name: "右キー", x: W - 170, y: H - 171, w: 160, h: 171 });
  const m = screen("工房", r, false);
  check("工房 画面中央が空いている", m.centre.length === 0,
    `中央=${m.centre.join(",") || "なし"}`);
  check("工房 まとめ買いとキーの隙間",
    theme.includes(".cg-bulk { bottom: 10.75rem; }") &&
    theme.includes(".cg-touch { transform: scale(0.84)"));
}

// ---- 案内広場: p-3、max-w-md、max-h calc(100svh-1.5rem) ----
{
  const panelW = Math.min(W - 24, 448), px = (W - panelW) / 2;
  const innerX = px + 20, innerW = panelW - 40;
  const r: Rect[] = [];
  let y = 12 + 20;
  r.push({ name: "案内見出し", x: innerX, y, w: innerW, h: 42 }); y += 42 + 4;
  r.push({ name: "案内説明", x: innerX, y, w: innerW, h: 48 }); y += 48 + 16;
  r.push({ name: "技のキー札", x: innerX, y, w: innerW, h: 190 }); y += 190 + 16;
  r.push({ name: "最初の遊び札", x: innerX, y, w: innerW, h: 120 });
  screen("案内広場", r, true);
  check("案内広場 札の高さは590-24で頭打ち・縦送り",
    app.includes("max-h-[calc(100svh-1.5rem)]") &&
    app.includes('aria-label="案内広場を閉じる"') && H - 24 === 566);
  check("案内広場 新規表示に決闘・転生なし",
    app.includes("shownGuideEntries({") &&
    app.includes("duelFound: !!hud?.duelFound"));
}

// ---- 店: p-4、max-w-xl、max-h-full 縦送り、棚タブ3列 ----
{
  const panelW = Math.min(W - 32, 576), px = (W - panelW) / 2;
  const innerX = px + 20, innerW = panelW - 40;
  const r: Rect[] = [];
  let y = 16 + 20;
  r.push({ name: "店見出し", x: innerX, y, w: 120, h: 36 });
  r.push({ name: "所持枚数", x: innerX + innerW - 110, y, w: 110, h: 36 });
  y += 36 + 12;
  y = grid(r, "棚タブ", innerX, y, innerW, 3, 6, 40, 6);
  r.push({ name: "品物の列", x: innerX, y: y + 12, w: innerW, h: 120 });
  screen("店", r, true);
  check("店 札は画面内で縦送り・未開放は？？？",
    app.includes('lobbyPanel === "shop"') &&
    app.includes("max-h-full w-full max-w-xl overflow-y-auto") &&
    app.includes("🔒 ？？？"));
}

// ---- 設定: p-4、max-w-lg、見出し固定、端末3列 ----
{
  const panelW = Math.min(W - 32, 512), px = (W - panelW) / 2;
  const innerX = px + 24, innerW = panelW - 48;
  const r: Rect[] = [];
  r.push({ name: "設定見出し", x: innerX, y: 36, w: 80, h: 36 });
  r.push({ name: "設定を閉じる", x: innerX + innerW - 76, y: 36, w: 76, h: 36 });
  let y = 36 + 36 + 12;
  r.push({ name: "端末見出し", x: innerX, y, w: innerW, h: 26 }); y += 26 + 8;
  y = grid(r, "端末札", innerX, y, innerW, 3, 8, 64);
  r.push({ name: "セーブ札", x: innerX, y: y + 16, w: innerW, h: 180 });
  screen("設定", r, true);
  check("設定 見出し固定・縦送り",
    app.includes("cg-settings-head sticky top-0") &&
    app.includes('aria-label="設定を閉じる"'));
}

// ---- 遊び広場: 短画面で入口札と分類が最初の画面内 ----
{
  const r: Rect[] = [];
  const innerX = 12, innerW = W - 24;
  let y = 6;
  r.push({ name: "広場見出し行", x: innerX, y, w: innerW, h: 41 }); y += 41 + 8;
  for (let i = 0; i < 3; i++) {
    r.push({ name: `入口札${i + 1}`, x: innerX, y, w: innerW, h: 51 });
    y += 51 + 6;
  }
  y = grid(r, "入口小札", innerX, y, innerW, 2, 6, 51);
  y = grid(r, "分類札", innerX, y + 8, innerW, 4, 5, 29, 4);
  y = grid(r, "遊び札", innerX, y + 8, innerW, 4, 5, 64, 8);
  screen("遊び広場", r, true);
  check("遊び広場 短画面規則と縦送り",
    theme.includes(".cg-play-entries") &&
    play.includes("cg-short-panel absolute inset-0 z-40 overflow-y-auto"));
}

// ---- ギャンブル入口: 集計・案内文・最初の台と解説の隙間 ----
{
  const gap = gamble.includes('<div className="px-3 pb-3 pt-1">') ? 4 : 0;
  const r: Rect[] = [];
  const innerX = 12, innerW = W - 24;
  let y = 6;
  r.push({ name: "ホール見出し行", x: innerX, y, w: innerW, h: 41 }); y += 41 + 8;
  r.push({ name: "集計札", x: innerX, y, w: innerW, h: 104 }); y += 104 + 8;
  r.push({ name: "案内文", x: innerX, y, w: innerW, h: 26 }); y += 26 + 12;
  const cabH = 72 + 118; // 短画面の台画面4.5rem + 名前・説明・配当
  r.push({ name: "台ボタン", x: innerX, y, w: innerW, h: cabH });
  r.push({ name: "解説ボタン", x: innerX + 12, y: y + cabH + gap,
    w: innerW - 24, h: 42 });
  screen("ギャンブル入口", r, true);
  check("ギャンブル入口 台と解説に隙間がある", gap === 4,
    `隙間=${gap}px`);
  check("ギャンブル入口 短画面の台画面高さ",
    theme.includes(".cg-cabinet-screen { height: 4.5rem; }") &&
    gamble.includes("cg-short-panel absolute inset-0 z-40 overflow-y-auto"));
}

// ---- 案内文: パネル表示中は下端、見出しを覆わない ----
check("案内文 パネル表示中は下端へ寄る",
  app.includes('panelOpen ? "bottom-4" : "top-2"'));
{
  // 設定見出し (y36..72) と下端の案内文 (高さ36想定)
  const toast: Rect = { name: "案内文", x: 35, y: H - 16 - 36, w: 320, h: 36 };
  const head: Rect = { name: "設定見出し", x: 40, y: 36, w: 310, h: 36 };
  check("案内文 見出しと重ならない",
    measure([toast, head]).pairs.length === 0);
  const old: Rect = { ...toast, y: 8 };
  check("壊した入力: 案内文を上端へ戻すと重なりが赤になる",
    measure([old, head]).pairs.length === 1);
}

// ---- 壊した入力 ----
{
  const a: Rect = { name: "台", x: 12, y: 200, w: 366, h: 190 };
  const b: Rect = { name: "解説", x: 24, y: 389, w: 342, h: 42 };
  const m = measure([a, b]);
  check("壊した入力: 隙間なしで1px重なると赤になる",
    m.pairs.length === 1 && m.area === 342,
    `組=${m.pairs.length} 面積=${m.area}`);
  const spill = measure([{ name: "札", x: 300, y: 0, w: 120, h: 40 }]);
  check("壊した入力: 横へはみ出すと赤になる", spill.spill === 1);
  const centre = measure([{ name: "札", x: 100, y: 260, w: 190, h: 70 }]);
  check("壊した入力: 中央を覆うと赤になる", centre.centre.length === 1);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
