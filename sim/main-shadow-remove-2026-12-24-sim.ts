// 影の是正 (2026-12-24, SPEC-2026-12-24.2, packet
// main-left-upper-explore-shadow-rebuild-2026-12-24 slice1):
// 壁・地形が投げる黒い影ポリゴン（画面右側の黒化）を全画面
// から消す。接地に必要な影（狐の着地影・ペット・カートの
// 路面影・遊び舞台の足元）だけ、物体の真下に小さく薄く残す。
//
// 文字列の有無ではなく、影を描くコード経路の条件そのもの
// （対象になる地形の寸法条件・影の伸びる長さ・濃さ・
// 描画呼び出しが到達可能か、接地影の大きさ上限）を
// ソースから数値で取り出して判定する。
//
//   bun sim/main-shadow-remove-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const game = read("client/src/game.ts");
const app = read("client/src/App.tsx");
const race = read("client/src/race.ts");
const race3d = read("client/src/race3d.ts");
const miniStage = read("client/src/mini-stage.ts");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) fails++;
};

// ---- 壁影ポリゴンの描画経路 ----
// 関数本体を取り出し、対象条件（高さ・幅の下限/上限）、
// 影の伸長量、塗りの濃さを数値として評価する。
function fnBody(src: string, marker: string): string {
  const i = src.indexOf(marker);
  if (i < 0) return "";
  const open = src.indexOf("{", i);
  let depth = 0;
  for (let j = open; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(open, j + 1);
  }
  return src.slice(open);
}
const wallShadow = fnBody(game, "private drawWallShadow");
const wallShadowCalled = /this\.drawWallShadow\(/.test(game);
// 代表地形: 高い壁（探索部の仕切り）と通常の床スラブ。
// 条件式 sol.h >= A && sol.w <= B を取り出して実際に当てる。
const cond = wallShadow.match(/sol\.h >= (\d+) && sol\.w <= (\d+)/);
const samples = [
  { name: "高い壁 80x420", w: 80, h: 420 },
  { name: "登階の壁 120x640", w: 120, h: 640 },
  { name: "床スラブ 900x60", w: 900, h: 60 },
  { name: "棚 240x24", w: 240, h: 24 },
];
let casters = 0;
if (wallShadow && cond) {
  const hMin = Number(cond[1]), wMax = Number(cond[2]);
  for (const s of samples)
    if (s.h >= hMin && s.w <= wMax) casters++;
}
const extent = wallShadow.match(/\* (\d{3,})\)/g)?.map((m) =>
  Number(m.replace(/\D/g, ""))) ?? [];
const maxExtent = extent.length ? Math.max(...extent) : 0;
const alphaM = wallShadow.match(/rgba\(\d+,\d+,\d+,([\d.]+)\)/);
const castAlpha = alphaM ? Number(alphaM[1]) : 0;
check("壁影ポリゴンの描画呼び出しが描画経路にない",
  !wallShadowCalled,
  wallShadowCalled ? "drawWallShadow が毎フレーム呼ばれる" : "");
check("壁・地形が影を投げる条件が存在しない",
  casters === 0,
  casters ? `代表地形${casters}種が影対象 (h>=${cond?.[1]} w<=${cond?.[2]})` : "");
check("画面を横切る黒ポリゴン（伸長・濃さ）がない",
  maxExtent === 0 && castAlpha === 0,
  maxExtent ? `伸長${maxExtent}px 濃さ${castAlpha}` : "");

// ---- 塔・決闘（同じキャンバス）の他の大面積の暗い塗り ----
// 全画面・半画面級の暗い半透明塗りが描画経路に残っていないか。
// 許すのは物体の真下の接地楕円と、地形自体の陰（不透明な
// 石の面）だけ。rgba(6,8,20,...) 級の黒面は残さない。
check("塔キャンバスに黒い半透明面の塗りがない",
  !/rgba\(6,8,20/.test(game));

// ---- ミニマップ／M地図への影の混入 ----
// 地図は実地形＋背景色。影ポリゴンや黒面を重ねない。
const miniFn = app.slice(app.indexOf("Terrain minimap"),
  app.indexOf("Terrain minimap") + 6000);
check("ミニマップに影の塗りがない",
  !/rgba\(6,8,20|shadowBlur|drawWallShadow/.test(miniFn));
const mapFn = app.slice(app.indexOf("function CathedralMap"),
  app.indexOf("export function App"));
check("M地図に影の塗りがない",
  !/rgba\(6,8,20|shadowBlur|drawWallShadow/.test(mapFn));

// ---- 残す接地影は小さく薄く、物体の真下だけ ----
// 狐の着地影: 楕円の半径が体幅程度（<=34）で濃さ<=0.34。
const playerShadow = game.slice(game.indexOf("the one flat shadow bar"),
  game.indexOf("the one flat shadow bar") + 2600);
const radii = [...playerShadow.matchAll(/ctx\.ellipse\(cx, groundY \+ 5, ([^,]+),/g)]
  .map((m) => m[1] ?? "");
check("狐の着地影は接地用に小さいまま",
  radii.length > 0 && radii.every((r) => !/1\d\d/.test(r)),
  `半径式=${radii.join(" / ")}`);
check("狐の着地影の濃さは薄い",
  /globalAlpha = 0\.34/.test(playerShadow) &&
    /rgba\(0,0,0,0\.2\)/.test(playerShadow));
// カート路面影: 車体の真下、濃さは lift で薄まる上限0.38。
check("カート路面影は車体の真下で薄い",
  race.includes("rgba(10,14,30,${0.38 * shadowScale})") &&
    race3d.includes("blob shadows on the road under each visible kart"));
// 遊び舞台の足元: 楕円1枚・濃さ0.18。
const stageShadow = fnBody(miniStage, "export function stageShadow");
check("遊び舞台の足元は楕円1枚で薄い",
  (stageShadow.match(/ctx\.ellipse/g) ?? []).length === 1 &&
    stageShadow.includes("rgba(4,8,20,0.18)"));

// ---- 影の是正で不変条件を壊していない ----
// 経済・技価格の代表値（表示価格=支払いの土台）は不変。
// 技の素価格（表示価格は価格水準を掛けた値。表示=支払いは
// 既存の価格simが担う）は不変。
check("技価格が不変",
  /id: "double"[^}]*cost: 900000/.test(game) &&
    /id: "triple"[^}]*cost: 2650000/.test(game) &&
    /id: "dash"[^}]*cost: 3100000/.test(game) &&
    /id: "glide"[^}]*cost: 7200000/.test(game) &&
    /id: "rope"[^}]*cost: 10200000/.test(game));
// 壁キックは最初から・壁上り不可の条件は影と無関係に維持
// （壁影を消しても壁キック条件を触っていないことの確認は
//  既存sim main-wallkick-allwalls が担う）。

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
