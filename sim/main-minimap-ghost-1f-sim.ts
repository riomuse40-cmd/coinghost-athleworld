// 地図の相似縮小・最速ゴースト表示条件・1階壁蹴り前提要素
// (packet main-minimap-ghost-1f-2026-12-22, SPEC-2026-12-22.1)
//   bun sim/main-minimap-ghost-1f-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const gameSrc = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");

// 1. 地図は均一倍率: preserveAspectRatio="none"（縦横別倍率）なし、
//    地形の高さを水増ししない
check("地図の縦横倍率が一致（none指定なし）",
  !app.includes('preserveAspectRatio="none"'),
  `none=${app.includes('preserveAspectRatio="none"')}`);
check("地図の地形高さが実寸（水増しなし）",
  !app.includes("Math.max(r.h, 26)") && !gameSrc.includes("h: Math.min(sol.h, 240)"),
  `app水増し=${app.includes("Math.max(r.h, 26)")} game頭打ち=${gameSrc.includes("h: Math.min(sol.h, 240)")}`);

// 地形矩形が実地形と一致（位置誤差0）
{
  const g = makeGame();
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = -10000; g.emitHud();
  const mini = hud.mini;
  let worst = 0, matched = 0;
  for (const r of mini.terrain) {
    const sol = g.scene.solids.find((s: any) =>
      s.x === r.x && s.y === r.y && s.w === r.w);
    if (sol) { matched++; worst = Math.max(worst, Math.abs(sol.h - r.h)); }
  }
  check("地図の地形が実地形と一致（高さ誤差0）",
    matched > 20 && worst === 0,
    `照合${matched}件 高さ誤差最大${worst}px`);
  const kinds = new Set(mini.spots.map((s: any) => s.kind));
  check("地図の印は工房のみ",
    kinds.size === 1 && kinds.has("workshop"),
    `kinds=${[...kinds].join(",")}`);
}

// 2. 最速ゴースト: 影狐購入済み かつ 記録あり のときだけ
{
  const rows: string[] = [];
  let okAll = true;
  for (const ghosts of [0, 1]) for (const hasBest of [false, true]) {
    const g = makeGame();
    g.activeCourseId = 1;
    g.save.ghosts["1"] = ghosts;
    if (hasBest) g.save.best["1"] = { time: 5, rec: [[2400, 600, 1], [2500, 600, 1]] };
    else delete g.save.best["1"];
    g.timer = 1; g.camX = 1800; g.camY = 0; g.viewW = 1600; g.viewH = 900;
    let drew = false;
    const orig = g.drawNameplate.bind(g);
    g.drawNameplate = (...a: any[]) => { if (String(a[2]).includes("自己ベスト")) drew = true; return orig(...a); };
    g.drawOwnBestGhost();
    const want = ghosts > 0 && hasBest;
    rows.push(`影狐${ghosts}体・記録${hasBest ? "あり" : "なし"}=${drew ? "表示" : "非表示"}`);
    if (drew !== want) okAll = false;
  }
  check("最速ゴーストは影狐購入済みかつ記録ありのときだけ", okAll, rows.join(" / "));
}

// 3. 1階に壁蹴り前提要素なし（刻み壁・壁蹴り看板が1階アスレに0件）
{
  const g = makeGame();
  const F = 700, off = 1400; // 1階: HALL_W shift
  const walls = g.scene.solids.filter((s: any) =>
    s.icon === "wallkick" && s.x >= off + 700 && s.x < off + 1700 &&
    s.y + s.h > F - 1100 && s.y < F);
  const signs = g.scene.signs.filter((s: any) =>
    s.icon === "wallkick" && s.x >= off + 700 && s.x < off + 1700 &&
    s.y > F - 1100 && s.y < F);
  check("1階アスレに壁蹴り前提要素0件",
    walls.length === 0 && signs.length === 0,
    `刻み壁${walls.length}件 看板${signs.length}件`);
  // ほかの階の技ゲートは残る（6階煙突）
  const chimney = g.scene.solids.filter((s: any) => s.icon === "wallkick").length;
  check("ほかの階の壁蹴りゲートは残る", chimney > 0, `刻み壁合計${chimney}件`);
}

coreRegression();
finish();
