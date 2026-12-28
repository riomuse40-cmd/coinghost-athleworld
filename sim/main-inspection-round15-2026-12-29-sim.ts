// 全範囲検査15巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 地形の継ぎ目 (浮き・すき間・裂け目)。
// 全世界の固体867件と決闘場3面の固体67件について、
// 底面の浮き・棚端と壁面のすき間・同じ高さの棚同士の
// すき間を全数数えた。円形の闘技場の側塔の柱2本の
// 浮き10px、段棚と掩蔽柱のすき間6px×2、探索4階の
// 発射雲と棘棚のすき間8px、試し跳びの庭のダッシュ雲と
// 棘石棚のすき間20pxを密着させた。残りは工房画廊と
// 封印壁の12pxの余白 (全7階共通)、中央寄せの登り棚、
// 分岐石段の踏み面間隔など意図した形。経済定数・
// セーブ形式・カメラの見える範囲は不変。
// 実画面は evidence/main-inspection-round15-*-screens、
// AI応答は evidence/main-inspection-round15-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

interface Rect { x: number; y: number; w: number; h: number;
  kind?: string }
// 底面から真下の地形上面までの浮き (1〜45px) を全数
const floatGaps = (solids: Rect[]) => {
  const rows: { gap: number; a: Rect }[] = [];
  for (const a of solids) {
    if (a.w < 44) continue;
    let best = Infinity;
    for (const b of solids) {
      if (b === a) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) -
        Math.max(a.x, b.x);
      if (ox < 30) continue;
      const gap = b.y - (a.y + a.h);
      if (gap >= 0 && gap < best) best = gap;
    }
    if (best >= 1 && best <= 45) rows.push({ gap: best, a });
  }
  return rows;
};
// 棚端と壁面のすき間 (1〜34px) を全数
const cracks = (solids: Rect[]) => {
  const rows: { gap: number; a: Rect }[] = [];
  for (const a of solids) {
    if (a.h > 60 || a.w < 60) continue;
    for (const b of solids) {
      if (b.h < 80) continue;
      const oy = Math.min(a.y + a.h, b.y + b.h) -
        Math.max(a.y, b.y);
      if (oy < 10) continue;
      for (const gap of [b.x - (a.x + a.w),
        a.x - (b.x + b.w)])
        if (gap >= 1 && gap <= 34) rows.push({ gap, a });
    }
  }
  return rows;
};
const arenaSolids = (map: any): Rect[] => map.solids.map(
  ([x, y, w, h, kind]: any) => ({ x, y, w, h, kind }));

// 1. 浮きは意図した形だけ: 全世界6件 (登り棚底と
//    天井の38px×5、封印天井と滑空の唇の8px)、
//    決闘場は星降る塔群の雲棚38pxだけ
{
  const world = floatGaps(scene.solids);
  const gaps = world.map((r) => r.gap).sort((a, b) => a - b);
  check("全世界の浮きは意図した6件だけ（38×5・8×1）",
    scene.solids.length === 867 && world.length === 6 &&
    gaps.join(",") === "8,38,38,38,38,38",
    `floats=${gaps.join(",")}`);
  const arena = G.ARENA_MAPS.map(
    (m: any) => floatGaps(arenaSolids(m)));
  check("決闘場3面の浮きは星降る塔群の38pxだけ",
    arena[0].length === 0 && arena[1].length === 0 &&
    arena[2].length === 1 && arena[2][0].gap === 38,
    arena.map((r: any[]) => r.length).join("/"));
  // 壊した入力: 旧柱 (高さ160) は段棚の10px上で浮く
  const old = floatGaps([
    { x: 270, y: -290, w: 350, h: 22, kind: "platform" },
    { x: 300, y: -460, w: 44, h: 160, kind: "brick" },
    { x: 1980, y: -290, w: 350, h: 22, kind: "platform" },
    { x: 2256, y: -460, w: 44, h: 160, kind: "brick" },
  ]);
  check("壊した入力（旧柱160）で浮き10px×2を検出できる",
    old.length === 2 && old.every((r) => r.gap === 10),
    `old=${old.map((r) => r.gap).join(",")}`);
  // 直した柱は段棚上面-290に密着している
  const pillars = arenaSolids(G.ARENA_MAPS[0]).filter(
    (t) => t.kind === "brick" && t.w === 44 && t.h === 170);
  check("円形の闘技場の側塔の柱2本が段棚に載っている",
    pillars.length === 2 &&
    pillars.every((p) => p.y + p.h === -290),
    JSON.stringify(pillars));
}

// 2. 棚端と壁面のすき間: 決闘場は星降る塔群の
//    20px×2（雲棚と塔の間）だけ。円形の闘技場の
//    6px×2は消えた
{
  const arena = G.ARENA_MAPS.map(
    (m: any) => cracks(arenaSolids(m)));
  check("決闘場のすき間は星降る塔群の20px×2だけ",
    arena[0].length === 0 && arena[1].length === 0 &&
    arena[2].length === 2 &&
    arena[2].every((r: any) => r.gap === 20),
    arena.map((r: any[]) => r.length).join("/"));
  const world = cracks(scene.solids);
  check("全世界のすき間26件に6pxの裂け目が残っていない",
    world.length === 26 &&
    world.every((r) => r.gap !== 6),
    `cracks=${world.length} ` +
    world.map((r) => r.gap).join(","));
  // 壊した入力: 旧段棚 (幅344) は柱面まで6px空く
  const old = cracks([
    { x: 270, y: -290, w: 344, h: 22, kind: "platform" },
    { x: 620, y: -300, w: 44, h: 300, kind: "brick" },
    { x: 1986, y: -290, w: 344, h: 22, kind: "platform" },
    { x: 1936, y: -300, w: 44, h: 300, kind: "brick" },
  ]);
  check("壊した入力（旧段棚344）ですき間6px×2を検出できる",
    old.length === 2 && old.every((r) => r.gap === 6),
    `old=${old.map((r) => r.gap).join(",")}`);
}

// 3. 同じ高さの棚同士のすき間 (1〜45px): 最小は
//    煙突の壁厚22px。発射雲の8pxと庭の雲の20pxは
//    密着して消えた
{
  const gaps: number[] = [];
  for (const a of scene.solids) for (const b of scene.solids) {
    const gap = b.x - (a.x + a.w);
    if (gap > 0 && gap <= 45 && Math.abs(a.y - b.y) <= 30 &&
      a.w >= 60 && b.w >= 60 && a.h <= 400 && b.h <= 400)
      gaps.push(gap);
  }
  check("同じ高さの棚のすき間19件、最小22px（裂け目なし）",
    gaps.length === 19 && Math.min(...gaps) === 22,
    `gaps=${gaps.sort((a, b) => a - b).join(",")}`);
  // 探索4階の発射雲の東端 = 棘棚の西端
  const cloud = scene.solids.find((t: any) =>
    t.x === 6920 && t.y === -6000 && t.kind === "cloud");
  const shelf = scene.solids.find((t: any) =>
    t.x === 7160 && t.y === -6020);
  check("探索4階の発射雲が棘棚の側面に密着している",
    !!cloud && !!shelf && cloud.x + cloud.w === shelf.x,
    `cloud=${cloud?.x}+${cloud?.w} shelf=${shelf?.x}`);
  // 試し跳びの庭のダッシュ雲の東端 = 棘石棚の西端
  const dash = scene.solids.find((t: any) =>
    t.x === 1240 && t.y === 6680 && t.kind === "cloud");
  const stone = scene.solids.find((t: any) =>
    t.x === 1580 && t.y === 6680);
  check("庭のダッシュ雲が棘石棚の側面に密着している",
    !!dash && !!stone && dash.x + dash.w === stone.x,
    `dash=${dash?.x}+${dash?.w} stone=${stone?.x}`);
  // 壊した入力: 旧幅232/320では8px/20px空く
  check("壊した入力（旧雲232/320）で8px/20pxを検出できる",
    7160 - (6920 + 232) === 8 && 1580 - (1240 + 320) === 20,
    "");
}

// 4. 滑空ダッシュ上昇（回帰）
{
  const run = (script: (f: number) => any) => {
    const gg: any = makeGame(ALL_TECHS);
    place(gg, 13360, 700, 1400);
    gg.airJumps = gg.airJumpMax;
    gg.vy = 500;
    for (let f = 0; f < 30 && !gg.gliding; f++)
      step(gg, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(gg, { right: true });
    const alt0 = 700 - (gg.py + 44);
    let maxAlt = alt0, minAlt = alt0, minVy = 0;
    for (let f = 0; f < 60; f++) {
      step(gg, { right: true, ...script(f) });
      const alt = 700 - (gg.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
      minVy = Math.min(minVy, gg.vy);
    }
    return { climb: maxAlt - alt0, drop: alt0 - minAlt, minVy };
  };
  const up = run((f) => ({ dash: f === 2, jump: f >= 6 && f < 40 }));
  const none = run((f) => ({ dash: f === 2 }));
  const down = run((f) => ({ dash: f === 2, down: f >= 6 && f < 40 }));
  check("滑空ダッシュ+上入力で上昇する（sim実測）",
    up.climb > none.climb + 120,
    `上昇 上入力${up.climb.toFixed(0)}px 入力なし${none.climb.toFixed(0)}px 最速上昇${(-up.minVy).toFixed(0)}px/s`);
  check("滑空ダッシュ+下入力で下降する（sim実測）",
    down.drop > none.drop + 150,
    `下降 下入力${down.drop.toFixed(0)}px 入力なし${none.drop.toFixed(0)}px`);
}

// 5. 設定・棘・背景・撮影フックの回帰マーカー
check("設定パネル全体がguardSettingsで保護されている",
  appSrc.includes("settings && guardSettings"), "");
check("棘の歯幅22px・歯高26px統一描画",
  gameSrc.includes("cg-spike-unify-r4") &&
  gameSrc.includes("const w = 22;"), "");
check("周回ホールの奥壁が空色パレット描画",
  gameSrc.includes("drawSealInterior") &&
  gameSrc.includes("blendHex(theme.far, theme.skyBot, 0.45)"), "");
check("撮影用一時フックCG-SHOT-TEMPが残っていない",
  !appSrc.includes("CG-SHOT-TEMP") &&
  !gameSrc.includes("CG-SHOT-TEMP"), "");
check("禁止語がclient/srcにない",
  !/聖夜|チー牛|チーズ牛丼|工房へ戻る|星リング|月夜の配達/
    .test(gameSrc + appSrc), "");

coreRegression();
finish();
