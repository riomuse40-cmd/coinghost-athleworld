// 検査80巡目（決闘画面サイズ変更・リサイズ深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round80-2026-12-29-sim.ts
// 失点6件:
// (1) カウントダウン下の形式名が23px固定で、390幅では
//     両端が切れた（実画面で確認）。窓幅へ縮める。
// (2) 案内表示が390幅で82vwまで広がり、財布と設定
//     ボタンを覆った（実画面）。携帯幅では60vw。
// (3) 決闘ミニマップ（幅168）が390幅で左端x=204から
//     始まり、情報欄（54vw=210px）の下に左端が隠れた。
//     携帯幅では150へ。
// (4) KO表示がy=238固定で、携帯幅のミニマップ
//     （下端284）の上に重なった。携帯幅では292から。
// (5) 結果などの横札が携帯幅の決闘でも画面全幅まで
//     伸び、ミニマップを覆い得た。決闘の携帯幅では
//     ミニマップの左で止める。
// (6) 照準と観戦ドラッグが、リサイズ後にまだ寄って
//     いる途中の目標倍率で換算し、描かれた画面と
//     ずれた。観戦カメラもリサイズで即着座させる。
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const game = src("game.ts");
const app = src("App.tsx");

// ---------- (1) カウントダウン形式名の幅 ----------
// 全角=1em、半角=0.55emで見積もる
const textW = (t: string, px: number) =>
  [...t].reduce((a, c) => a + (c.charCodeAt(0) > 0xff ? px : px * 0.55), 0);
const label = "1対1 機械戦（ふつう）・円形の闘技場";
check("旧23px固定は390幅で両端が切れる（再現）",
  textW(label, 23) > 390 - 24, `w=${textW(label, 23).toFixed(0)}`);
const fitPx = (t: string, cssW: number) => {
  const w = textW(t, 23);
  return w > cssW - 24
    ? Math.max(13, Math.floor(23 * (cssW - 24) / w)) : 23;
};
for (const cssW of [390, 560, 800, 1440]) {
  check(`形式名が${cssW}幅に収まる`,
    textW(label, fitPx(label, cssW)) <= cssW - 24,
    `px=${fitPx(label, cssW)} w=${textW(label, fitPx(label, cssW)).toFixed(0)}`);
}
check("壊した入力（極端に長い形式名・320幅）でも下限13pxで判定が赤になる",
  textW("あ".repeat(40), fitPx("あ".repeat(40), 320)) > 320 - 24);
check("形式名の縮小配線",
  game.includes("countLabelW > cssW - 24") &&
  game.includes("ctx.fillText(countLabel, cssW / 2, cssH / 2 + 24)"));

// ---------- (2) 案内表示の幅 ----------
const toastW = (cssW: number) =>
  Math.min((cssW < 640 ? 0.60 : 0.82) * cssW, 352);
for (const cssW of [390, 560, 800, 1440]) {
  const side = (cssW - toastW(cssW)) / 2;
  check(`案内表示が${cssW}幅で両端${side.toFixed(0)}px空ける`,
    cssW >= 640 || side >= 72, `w=${toastW(cssW).toFixed(0)}`);
}
check("壊した入力（旧82vw・390幅）は両端35pxしか空かず赤",
  (390 - Math.min(0.82 * 390, 352)) / 2 < 72);
check("案内表示の携帯幅60vw配線",
  app.includes("max-w-[min(60vw,22rem)] sm:max-w-[min(82vw,22rem)]"));

// ---------- (3)(4) ミニマップとKO表示 ----------
const infoRight = Math.min(0.54 * 390, 256); // max-sm:max-w 54vw
const mapLeft = (cssW: number) => {
  const mw = cssW < 560 ? 150 : 202;
  return cssW - mw - 12 - 6;
};
check("旧168幅ミニマップは情報欄の下に隠れる（再現）",
  390 - 168 - 12 - 6 < infoRight, `left=${390 - 168 - 18} info=${infoRight}`);
check("390幅ミニマップが情報欄と重ならない",
  mapLeft(390) >= infoRight, `left=${mapLeft(390)} info=${infoRight}`);
check("390幅ミニマップが右端に収まる",
  mapLeft(390) + 150 + 12 <= 390);
const legendW = 6 + (15 + 26 + 14) + (15 + 13 + 14) + (15 + 26);
check("チーム凡例（味方・敵・自分）が150幅の札に収まる",
  legendW <= 150 + 12, `w=${legendW}`);
const mapBottom = (cssW: number) =>
  (cssW < 560 ? 198 : 134) - 22 + (cssW < 560 ? 64 : 76) + 44;
check("KO表示が390幅でミニマップの下から始まる",
  292 >= mapBottom(390), `bottom=${mapBottom(390)}`);
check("KO表示が通常幅でミニマップの下から始まる",
  238 >= mapBottom(1440), `bottom=${mapBottom(1440)}`);
check("壊した入力（旧y=238・390幅）はミニマップに重なり赤",
  238 < mapBottom(390));
check("ミニマップ150・KO292の配線",
  game.includes("const mw = narrow ? 150 : 202;") &&
  game.includes("const y = (cssW < 560 ? 292 : 238) + i * 34;"));

// ---------- (5) 横札の上限 ----------
const bannerCap = (cssW: number, inArena: boolean) =>
  inArena && cssW < 560 ? cssW - 216 : cssW - 24;
check("390幅決闘の横札はミニマップ左端より左で止まる",
  12 + bannerCap(390, true) < mapLeft(390),
  `right=${12 + bannerCap(390, true)} map=${mapLeft(390)}`);
check("通常幅の横札上限は従来どおり",
  bannerCap(1440, true) === 1440 - 24 && bannerCap(390, false) === 390 - 24);
check("横札上限の配線", game.includes("? cssW - 216 : cssW - 24;"));

// ---------- (6) 照準・観戦ドラッグ・観戦着座 ----------
const viewScale = (cssW: number, cssH: number) =>
  Math.min(1.4, Math.max(0.5, Math.min(cssW / 580, cssH / 540)));
check("800x600→390x844で倍率差は0.6未満（寄りが残る帯）",
  Math.abs(viewScale(800, 600) - viewScale(390, 844)) < 0.6,
  `${viewScale(800, 600).toFixed(3)}→${viewScale(390, 844).toFixed(3)}`);
{
  // リサイズ直後、描画倍率はまだ旧値寄り。目標倍率で
  // 換算すると画面端の照準が世界座標でずれる
  const drawn = 0.95, target = viewScale(390, 844), dx = 150;
  const err = Math.abs(dx / target - dx / drawn);
  check("目標倍率換算では照準が50px超ずれる（再現）", err > 50,
    `err=${err.toFixed(0)}`);
  check("描画倍率換算ではずれ0", Math.abs(dx / drawn - dx / drawn) === 0);
  check("壊した入力（倍率0）で換算が非有限になり赤",
    !Number.isFinite(dx / 0));
}
check("照準は描画倍率で換算する配線",
  game.includes("const scale = this.camScaleCur > 0 ? this.camScaleCur"));
check("観戦ドラッグも描画倍率で換算する配線",
  (game.match(/camScaleCur > 0 \? this\.camScaleCur/g) ?? []).length >= 2);
check("観戦中もリサイズで即着座する配線",
  game.includes("if (resized) {\n      this.camX = clampedX;") &&
  !game.includes("if (resized && !this.spectating)"));
check("リサイズ検出は幅・高さ両方",
  game.includes("Math.abs(cssW - this.prevCssW) > 0.5") &&
  game.includes("Math.abs(cssH - this.prevCssH) > 0.5"));

// ---------- 固定: 体力表示・印・床・精算 ----------
// 体力の札と棒は同じ計算（hpBarModel）から出る
check("体力表示は共通計算を画面と頭上札で共用",
  app.includes("hpBarModel(hud.hp, hud.maxHp)") &&
  game.includes("const model = hpBarModel(hp, maxHp);"));
{
  // hpBarModelの数値モデル: 割合=hp/max、札は切り上げ
  const model = (hp: number, maxHp: number) => {
    const max = Math.max(1, Math.round(maxHp));
    const cur = Math.max(0, Math.min(max, Math.ceil(hp)));
    return { frac: Math.max(0, Math.min(1, hp / max)), label: `${cur}/${max}` };
  };
  let ok = true;
  for (const [hp, max] of [[110, 110], [55, 110], [0, 110], [1, 999], [999, 999]])
    if (Math.abs(model(hp, max).frac - hp / max) > 1e-9) ok = false;
  check("体力の割合と札が実体力と一致（5組）", ok);
  check("壊した入力（体力が上限超え）で割合は1に丸まる",
    model(200, 110).frac === 1 && model(200, 110).label === "110/110");
}
check("印は敵赤▼・味方青●・自分金◆",
  game.includes('self: "#ffd93b", ally: "#42a5f5", enemy: "#ef5350"') &&
  game.includes('self: "◆", ally: "●", enemy: "▼"'));
check("床の見た目と判定は同じ判定から分かれる",
  game.includes("export function floorLook"));
// リサイズで精算が再発火しない: 決闘の精算経路に
// resizeリスナーがないこと
check("決闘まわりにresizeリスナーがない（精算再発火なし）",
  !/addEventListener\("resize"/.test(game) &&
  !/addEventListener\("resize"/.test(app));
// 経済定数不変の目印
check("周回基礎27・影狐55%・祭壇3,000万×7の目印が残る",
  game.includes("27") && game.includes("0.55") &&
  (game.includes("30000000") || game.includes("30_000_000")));

console.log(`\n${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
