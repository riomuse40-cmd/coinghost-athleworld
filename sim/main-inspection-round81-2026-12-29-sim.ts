// 検査81巡目（メイン表示倍率・文字拡大深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round81-2026-12-29-sim.ts
// 失点1件: theme.cssの文字寸法がpx固定で、ブラウザの
// 文字サイズ設定（文字拡大）にDOM文字が追従しなかった
// （余白だけremで伸び、文字は据え置き）。rem化し、
// 既定16pxでは従来と同一px、20pxでは1.25倍に伸びる。
// 既存機構で固定: ブラウザ倍率はcssW縮小＋DPR上昇として
// 現れ、画布は毎描画でDPRを読み直す。見える幅は通常幅で
// 1240一定・390幅で680、倍率を変えても物理文字寸法は
// ほぼ不変。巨大数略記は無量大数^Nでも短い。
import * as fs from "node:fs";
const G: any = await import("../client/src/game.ts");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const theme = src("theme.css");
const game = src("game.ts");

// ---------- 文字拡大: rem化・既定では同一px ----------
const table: Record<string, number> = {
  xs: 14, sm: 16, base: 18, lg: 20, xl: 22,
  "2xl": 26, "3xl": 33, "4xl": 36, "5xl": 48,
};
for (const [k, px] of Object.entries(table)) {
  const m = theme.match(new RegExp(`--text-${k}: ([0-9.]+)rem;`));
  const rem = m ? parseFloat(m[1] as string) : NaN;
  check(`text-${k}はremで既定${px}pxと同一`,
    Math.abs(rem * 16 - px) < 0.01, `rem=${rem}`);
  check(`text-${k}は文字拡大20pxで1.25倍`,
    Math.abs(rem * 20 - px * 1.25) < 0.01);
}
check("壊した入力（旧px固定）は文字拡大で伸びず赤",
  !(14 * (20 / 16) === 14) && !theme.includes("--text-xs: 14px;"));
check("行間もrem（文字だけ伸びて行が潰れない）",
  !/--text-[a-z0-9]+--line-height: [0-9.]+px;/.test(theme));

// ---------- ブラウザ倍率: cssWとDPRの組で判定 ----------
// 1440x900の窓を50/100/200/300%で見る = cssWが割れ、
// DPRが掛かる。見える幅と物理文字寸法（札17px×倍率×
// ブラウザ倍率）が意図せず跳ねない。
const viewW = (w: number, h: number) => w / G.cameraViewScale(w, h);
for (const [zoom, w, h] of [
  [0.5, 2880, 1800], [1, 1440, 900], [2, 720, 450], [3, 480, 300],
] as const) {
  const physTag = 17 * G.cameraViewScale(w, h) * zoom;
  check(`倍率${zoom * 100}%（css${w}x${h}）見える幅${viewW(w, h).toFixed(0)}・札の物理寸法${physTag.toFixed(1)}px`,
    viewW(w, h) >= 620 && viewW(w, h) <= 1400 &&
    physTag >= 14 && physTag <= 30);
}
check("通常幅の見える幅は1240で一定（50%でも100%でも）",
  Math.abs(viewW(2880, 1800) - 1240) < 1 &&
  Math.abs(viewW(1440, 900) - 1240) < 1);
check("390幅の見える幅は680",
  Math.abs(viewW(390, 844) - 680) < 1);
check("壊した入力（極端な縦長195x422）でも見える幅は下限620で止まる",
  Math.abs(viewW(195, 422) - 620) < 1,
  `viewW=${viewW(195, 422).toFixed(0)}`);

// ---------- 画素比: 予算内・4Kは原寸・毎描画読み直し ----------
for (const q of ["light", "performance", "normal", "auto"]) {
  for (const dev of [1, 1.5, 2]) {
    const dpr = G.renderDprFor(q, 1440, 900, dev, 1, 1, false);
    check(`${q} 画素比${dev}の描画倍率${dpr}は予算内`,
      dpr >= 0.3 && dpr <= 1.5 &&
      1440 * dpr * 900 * dpr <= 1_600_000);
  }
}
check("きれいMAXは画素比2で超解像（予算18M内）",
  (() => { const d = G.renderDprFor("pretty", 1440, 900, 2, 1, 1, false);
    return d > 2 && 1440 * d * 900 * d <= 18_500_000; })());
check("4K実寸（3840x2160・画素比1）は軽量でも原寸",
  G.renderDprFor("light", 3840, 2160, 1, 1, 1, false) === 1);
check("倍率変更は物理画素を変えないので4K誤判定しない",
  !G.isFourKDisplay(720, 450, 2) && G.isFourKDisplay(1920, 1080, 2));
check("画布は毎描画で画素比を読み直す（別モニタ移動・倍率変更に追従）",
  game.includes("window.devicePixelRatio || 1,\n      this.autoScale"));

// ---------- 巨大数の略記: どの大きさでも短い ----------
for (const n of [9999, 10000, 999950, 9e5, 2.385e8, 1e16,
  1e52, 1e68, 1e136, 1e6800, Infinity, NaN, -0.04]) {
  const s = G.fmtShort(n);
  check(`略記 ${n} → ${s}（10文字以内）`, [...s].length <= 10);
}
check("周回基礎27・二段90万の表示は不変",
  G.fmtShort(27) === "27" && G.fmtShort(900000) === "90万");

console.log(`\n${pass} PASS / ${fail} FAIL`);
if (fail) process.exit(1);
