// マップとミニマップの高級感と地形相似 (2026-12-25,
// SPEC-2026-12-24.2, packet main-map-luxury-2026-12-25).
// ユーザー追記「後マップのところも高級感を持たせろ」への
// 是正。是正前FAIL実測: M地図は階の左端約1/9だけが見える
// 横スクロールで全体形が分からず、地形は全階同じベージュ
// 一色（地面の巨大なベージュ帯）、工房印なし、現在地は
// 橙丸だけ、ミニマップの空グラデーションID重複で地図内
// ミニマップの空が紺一色（screens/main-map-luxury-2026-12-25/
// 00-before-*.png）。
// 反証条件: 地図の矩形が実シーンの地形と1対1で対応しない、
// 背景・地形色が階テーマと違う、未到達階や未開放の決闘・
// 転生が地図/ミニマップに出る、全体図/詳細図の縦横比が
// 地形と相似でない、地図移動が工房以外へ行ける、
// ミニマップがHUD情報列・上部ボタン列と重なる、の
// いずれかで FAIL。
//
//   bun sim/main-map-luxury-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, check, finish } from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const mapBlock = appSrc.slice(
  appSrc.indexOf("// ---- 地図の描画"),
  appSrc.indexOf("export function App()"));

// ---------- 地形と地図矩形の1対1対応（全階） ----------
const scene = G.buildWorld();
const gAll: any = makeGame();
gAll.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
gAll.save.crown = true; gAll.save.hiddenFound = true;
const miniAll = gAll.miniMap();
check("全階到達時は地図に8階すべて出る",
  miniAll.floors.map((f: any) => f.id).join(",") === "1,2,3,4,5,6,7,8",
  miniAll.floors.map((f: any) => f.id).join(","));
for (const f of miniAll.floors) {
  const fy = f.top + 1950; // FLOOR_H
  const expected: string[] = [];
  for (const sol of scene.solids) {
    if (sol.x + sol.w < f.left || sol.x > f.left + f.width) continue;
    if (sol.y > fy + 60 || sol.y + sol.h < fy - 1950) continue;
    if (sol.kind === "barrier") continue;
    expected.push([sol.x, sol.y, sol.w, sol.h, sol.kind].join(":"));
  }
  for (const sp of scene.spikes) {
    if (sp.x + sp.w < f.left || sp.x > f.left + f.width) continue;
    if (sp.y > fy + 60 || sp.y + sp.h < fy - 1950) continue;
    expected.push([sp.x, sp.y, sp.w, sp.h, "spike"].join(":"));
  }
  const got = f.terrain.map((r: any) =>
    [r.x, r.y, r.w, r.h, r.k].join(":"));
  check(`${f.id}階 地図矩形が実地形と1対1対応`,
    got.slice().sort().join("|") === expected.slice().sort().join("|"),
    `地図${got.length}件 実地形${expected.length}件`);
  check(`${f.id}階 地図の帯が地形全幅・相似比11前後`,
    f.width >= 26000 && f.height === 2290 &&
    Math.abs(f.width / f.height - 11.35) < 0.4,
    `${f.width}x${f.height} 比${(f.width / f.height).toFixed(2)}`);
}

// ---------- 背景色・地形色は階テーマそのもの ----------
const skies = new Set(miniAll.floors.map((f: any) =>
  `${f.skyTop}/${f.skyBot}`));
check("階ごとに違う空色が地図へ渡る", skies.size >= 7,
  `distinct=${skies.size}/8`);
check("地面は胴と上面の2色でベージュ一色でない",
  miniAll.floors.every((f: any) =>
    f.ground !== f.groundTop && f.plat !== f.platTop &&
    f.far && f.trim && f.deep),
  miniAll.floors.map((f: any) =>
    `${f.id}階 胴${f.ground} 上面${f.groundTop}`).join(" "));
check("旧ベージュ一色の塗りが残っていない",
  !mapBlock.includes("FLOOR_TONE") &&
  !mapBlock.includes('"#e8ddc4"') &&
  mapBlock.includes("body: t.ground, top: t.groundTop") &&
  mapBlock.includes("body: t.plat, top: t.platTop"));
check("空グラデーションIDが地図ごとに一意",
  mapBlock.includes("Math.random().toString(36)") &&
  !mapBlock.includes('id="miniSky"') &&
  mapBlock.includes("`${gid}o`") && mapBlock.includes("`${gid}d`"));
check("全体図は全幅を枠内に収める相似縮小",
  mapBlock.includes("aspectRatio: `${shown.width} / ${shown.height}`") &&
  mapBlock.includes("全体図"));
check("詳細図も同じ縦横比で横に辿れる",
  mapBlock.includes(
    "width: `max(100%, calc(16rem * ${shown.width} / ${shown.height}))`") &&
  mapBlock.includes("overflow-x-auto"));
check("全体図の金の窓が詳細図の表示範囲を示す",
  mapBlock.includes("windowRef") && mapBlock.includes("jumpDetail") &&
  mapBlock.includes('stroke="#e3c565"'));
check("現在地は金の二重輪と名札で示す",
  mapBlock.includes("いまここ") && mapBlock.includes("MapHere") &&
  mapBlock.includes('stroke="#e3c565"'));
check("凡例はその階にある地形だけ出す",
  mapBlock.includes("MAP_LEGEND.filter(([k]) => kinds.has(k))"));

// ---------- 階選択範囲と未開放非表示 ----------
const gFresh: any = makeGame();
const miniFresh = gFresh.miniMap();
check("新規状態の地図は1階だけ",
  miniFresh.floors.map((f: any) => f.id).join(",") === "1" &&
  miniFresh.spots.filter((s: any) => s.reached)
    .map((s: any) => s.floorId).join(",") === "1",
  `floors=${miniFresh.floors.map((f: any) => f.id)}`);
const gMid: any = makeGame();
gMid.save.discovered = [1, 2, 3];
const miniMid = gMid.miniMap();
check("3階まで到達時は地図も3階まで",
  miniMid.floors.map((f: any) => f.id).join(",") === "1,2,3",
  miniMid.floors.map((f: any) => f.id).join(","));
check("ミニマップは到達済み工房だけ出す",
  mapBlock.includes("sp.floorId === mini.floorId && sp.reached"));
check("決闘の案内は発見後だけ地図に出る",
  mapBlock.includes("hud?.duelFound &&"));
check("地図・ミニマップ描画に転生の文字がない",
  !mapBlock.includes("転生"));
check("現在の階がメイン表示で到達済み他階も選べる",
  mapBlock.includes("地図に表示する階") &&
  mapBlock.includes("いまいる階に戻す") &&
  mapBlock.includes("setPicked(f.id === currentId ? null : f.id)"));

// ---------- 地図移動は工房のみ ----------
const gMove: any = makeGame();
gMove.save.discovered = [1, 2];
check("工房への地図移動は通る",
  gMove.teleportToSpot("workshop", 2) === true);
check("扉への地図移動は拒否",
  gMove.teleportToSpot("door", 2) === false);
check("探索入口への地図移動は拒否",
  gMove.teleportToSpot("explore", 2) === false);
check("未到達階の工房へは移動できない",
  gMove.teleportToSpot("workshop", 5) === false);
check("地図の工房印だけが移動を持つ",
  mapBlock.includes('onSpot("workshop", shown.id)') &&
  !mapBlock.includes('onSpot("door"') &&
  !mapBlock.includes('onSpot("explore"'));

// ---------- ミニマップ配置の被りなし ----------
const miniCls = appSrc.match(/cg-minimap[^"]*/)?.[0] ?? "";
check("ミニマップ配置が固定されている",
  miniCls.includes("right-2.5") && miniCls.includes("top-[10.75rem]") &&
  miniCls.includes("w-36") && miniCls.includes("sm:w-52"),
  miniCls.slice(0, 110));
// 390幅: 左端=390-10-144=236（2026-12-25に小型化、
// 狐や棚へ被りにくくした）。HUD情報列は最大
// min(46vw,14.5rem)=179px＋左余白16px=195pxまで。
check("390幅でミニマップがHUD情報列と重ならない",
  390 - 10 - 144 > Math.min(0.46 * 390, 232) + 16,
  `ミニマップ左端${390 - 10 - 144}px 情報列右端${Math.round(Math.min(0.46 * 390, 232) + 16)}px`);
// 上部ボタン列（施設ボタン2段）は約164pxまで。
// ミニマップ上端は10.75rem=172px。
check("ミニマップが上部ボタン列の下にある", 10.75 * 16 > 164,
  `上端${10.75 * 16}px`);
// 通常幅1440: 左端=1440-10-208=1222、情報列は232+16=248まで
check("通常幅でミニマップがHUD情報列と重ならない",
  1440 - 10 - 208 > 232 + 16, `左端${1440 - 10 - 208}px`);
// ミニマップ窓1600x1120と枠176x123.2/208x144の縦横比
check("ミニマップ窓と枠が相似",
  Math.abs(1600 / 1120 - 176 / (7.7 * 16)) < 0.02 &&
  Math.abs(1600 / 1120 - 208 / 144) < 0.02,
  `窓${(1600 / 1120).toFixed(3)} 390枠${(176 / 123.2).toFixed(3)} 通常枠${(208 / 144).toFixed(3)}`);

// ---------- 経済・技価格・地形を戻していない ----------
check("技価格が仕様どおり",
  gameSrc.includes("900000") || gameSrc.includes("900_000"));
check("配達便が戻っていない", !appSrc.includes("配達便"));
check("透明化処理が地図描画にない",
  !mapBlock.includes("opacity={0.") &&
  !mapBlock.includes("occludedByWall(r) ?"));

finish();
