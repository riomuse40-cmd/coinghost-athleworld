// 無駄な影の削除と階別マップ表示 (2026-12-23 21:56 / 22:00,
// SPEC-2026-12-23.5): 物体と対応しない影・半透明の重ね面・
// ぼかし状の面を全画面から消し、M地図は現在の階を主表示
// して到達済みの別階を選んで切り替えられ、ミニマップは
// 現在の階を大きく表示する。
//
//   bun sim/main-shadow-floormap-2026-12-23-sim.ts
import { readFileSync, readdirSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const game = read("client/src/game.ts");
const app = read("client/src/App.tsx");
const miniStage = read("client/src/mini-stage.ts");
const race = read("client/src/race.ts");
const theme = read("client/src/theme.css");
const tsxFiles = readdirSync(new URL("../client/src", import.meta.url))
  .filter((f) => f.endsWith(".tsx"));
const tsx = tsxFiles.map((f) => read(`client/src/${f}`)).join("\n");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) fails++;
};

// ---- 塔: 前景の半透明レイヤー・ビネット・光の帯なし ----
check("塔の前景半透明レイヤーなし",
  !game.includes("drawPrettyForeground") &&
    !/fg-(vignette|shaft|bokeh|mist|prism|aurora|crystal|frond|topglow|starfall)/.test(game));
check("塔の画面ビネットなし", !game.includes("vignetteGrad"));
check("塔の斜め光帯なし", !game.includes("sun-shaft"));

// ---- 遊び広場: 舞台のビネット・光束・地面の影帯なし ----
check("遊び舞台のビネット・光束・影帯なし",
  !miniStage.includes("vignette") && !miniStage.includes("beam") &&
    !miniStage.includes("ground shadow"));
// 足元の接地表示だけは最小1枚・薄く残してよい
const stageShadowBody = miniStage.slice(
  miniStage.indexOf("export function stageShadow"));
check("足元表示は最小1枚",
  (stageShadowBody.match(/ctx\.ellipse/g) ?? []).length === 1 &&
    stageShadowBody.includes("rgba(4,8,20,0.18)"),
  `ellipse=${(stageShadowBody.match(/ctx\.ellipse/g) ?? []).length}`);

// ---- カート: ビネットと文字のぼかし影なし ----
check("カートのビネットなし",
  !race.includes("rgba(10,10,30,0.34)"));
check("カートのぼかし影なし", !race.includes("shadowBlur"));

// ---- パネル・ボタン: 落ち影・文字影・ぼかし面なし ----
check("画面部品の落ち影クラスなし",
  !/(?<![\w"\'])shadow(-(sm|md|lg|xl|2xl|inner))?(?![\w-])(?!\s*:)/.test(tsx) &&
    !tsx.includes("shadow-["),
  `残り=${(tsx.match(/(?<![\w"\'])shadow(-(sm|md|lg|xl|2xl|inner))?(?![\w-])(?!\s*:)/g) ?? []).length}` +
    ` 任意=${(tsx.match(/shadow-\[/g) ?? []).length}`);
check("画面部品の影スタイルなし",
  !tsx.includes("boxShadow") && !tsx.includes("textShadow"));
check("タイトル放射帯なし",
  !theme.includes("title-rays") && !app.includes("title-rays") &&
    !theme.includes("repeating-conic-gradient"));
check("共通CSSの影なし",
  !/box-shadow: (?!none)|text-shadow:|drop-shadow/.test(theme));

// ---- M地図: 現在の階が主表示、階選択で切替 ----
const mapFn = app.slice(app.indexOf("function CathedralMap"),
  app.indexOf("export function App"));
check("地図は現在の階を初期主表示",
  mapFn.includes("useState<number | null>(null)") &&
    mapFn.includes("hud?.mini.floorId"));
check("地図に階選択ボタン（到達済み階だけ）",
  mapFn.includes("aria-label={`${floorLabel(f.id)}の地図を表示`}") &&
    mapFn.includes("floors.map"));
check("地図の主表示が最大面積",
  /height: "(1[6-9]|2[0-9])rem"/.test(mapFn));
check("いまいる階へ戻す選択あり",
  mapFn.includes("いまいる階の地図に戻す"));
check("未到達階は地図データに入らない",
  game.includes('if (!this.spotReached("workshop", fid) && fid !== id) continue;'));
check("地図に未開放の転生なし", !mapFn.includes("転生"));
check("地図移動は工房のみ維持",
  game.includes('if (kind !== "workshop"'));

// ---- ミニマップ: 現在の階を大きく ----
const miniBtn = app.slice(app.indexOf("cg-minimap absolute"),
  app.indexOf("cg-minimap absolute") + 320);
check("ミニマップが大きい（幅12rem以上）",
  /w-48|w-\[1[2-9]rem\]/.test(miniBtn), miniBtn.replace(/\s+/g, " ").slice(0, 160));

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
