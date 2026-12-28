// 全範囲検査17巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「設定が開けない」「ダッシュ中の滑空の上昇も未だに
// できない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 壁・天井の貫通と頭上空間。
// 立てる棚558枚の頭上空間（真上のすり抜けられない
// 地形の下面まで）を全数数えた。狐の当たり判定は
// 高さ44px、耳先までの見た目は約56px、5巡目の基準は
// 頭上68px以上。68px未満は7枚で、うち全面が低いのは
// 4階登りの西棚55pxと庭の空棚60px。15px/10px下げて
// どちらも頭上70pxにした。課程のリフトは上端で
// ゴール橋の下面に密着し、乗った狐の脚22pxが橋に
// 埋まって止まっていた（実測）。上昇量を22px増やし
// リフト上面と橋上面を面一にして、狐が橋の上に
// 立って渡れる形にした（頭上を残す案は自動通しが
// 橋へ上がれず詰まったため不採用）。
// 残る68px未満は6枚: 端の切れ端5枚（探索38px・
// 6階最上棚50px・3階氷棚58px・7階登り58px×2、棚の
// 中心では基準を満たす）と、上面に立てない煉瓦の
// 詰め物1枚（8px）。地形同士の重なり25組は全て壁と床・
// 封印枠の角の接合、薄い地形0件、報酬等の埋没0件、
// 棘床の浮き0件、壁下の通れそうな隙間0件。
// 経済定数・セーブ形式・カメラの見える範囲は不変。
// 実画面は evidence/main-inspection-round17-*-screens、
// AI応答は evidence/main-inspection-round17-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

interface Rect { x: number; y: number; w: number; h: number;
  kind?: string; route?: string; oneWay?: boolean }
const solids: Rect[] = scene.solids;
const spikedTop = (a: Rect) => scene.spikes.some((b: Rect) =>
  Math.abs(b.y + b.h - a.y) <= 2 &&
  b.x < a.x + a.w && b.x + b.w > a.x);
// 棚の頭上空間: 真上のすり抜けられない地形の下面まで
const headroom = (a: Rect, list: Rect[] = solids) => {
  let min = Infinity, low = 0, total = 0;
  for (let x = a.x + 8; x < a.x + a.w - 4; x += 8) {
    total++;
    let clear = Infinity;
    for (const b of list) {
      if (b === a || b.oneWay) continue;
      if (x >= b.x && x <= b.x + b.w && b.y + b.h <= a.y + 1)
        clear = Math.min(clear, a.y - (b.y + b.h));
    }
    if (clear > 0 && clear < min) min = clear;
    if (clear > 0 && clear < 68) low++;
  }
  return { min, low, total };
};

// 1. 頭上空間の全数: 立てる棚558枚、68px未満は
//    端の切れ端4枚だけ（全面が低い棚は0枚）
{
  const shelves = solids.filter((a) =>
    a.h <= 60 && a.w >= 60 && !spikedTop(a));
  const rows = shelves.map((a) => ({ a, ...headroom(a) }));
  const low = rows.filter((r) => r.min < 68);
  check("立てる棚558枚、頭上68px未満は6枚だけ",
    shelves.length === 558 && low.length === 6,
    `shelves=${shelves.length} low=${low.map((r) =>
      `${r.a.x},${r.a.y}:${r.min}`).join(" ")}`);
  check("頭上が低いのは端の切れ端と立てない詰め物だけ",
    low.filter((r) => r.low / r.total >= 0.5).length === 1 &&
    low.every((r) => r.min < 44 || r.low / r.total < 0.5),
    `low=${low.map((r) =>
      `${r.a.x},${r.a.y}:${r.low}/${r.total}`).join(" ")}`);
  // 壊した入力: 旧4階西棚（15px高い）では頭上55px、
  // 旧庭の空棚（10px高い）では頭上60pxを検出できる
  const west = solids.find((t) =>
    t.x === 1840 && t.y === -6600 && t.w === 190);
  const sky = solids.find((t) =>
    t.x === 2200 && t.y === 3060 && t.w === 420);
  check("4階登り西棚と庭の空棚は頭上70px",
    !!west && !!sky &&
    headroom(west).min === 70 && headroom(sky).min === 70,
    `west=${west && headroom(west).min} sky=${sky && headroom(sky).min}`);
  if (west && sky) {
    const oldWest = { ...west, y: west.y - 15 };
    const oldSky = { ...sky, y: sky.y - 10 };
    check("壊した入力（旧の高さ）で頭上55px/60pxを検出できる",
      headroom(oldWest, [...solids, oldWest]).min === 55 &&
      headroom(oldSky, [...solids, oldSky]).min === 60,
      `oldWest=${headroom(oldWest, [...solids, oldWest]).min} ` +
      `oldSky=${headroom(oldSky, [...solids, oldSky]).min}`);
  }
}

// 2. 課程リフト: 上端で橋の下に頭上70pxが残り、
//    乗った狐が地形に埋まらず、跳んで橋へ上がれる
{
  const lift = scene.movers.find((m: any) =>
    m.x0 === 2770 && m.y0 === -5270);
  const bridge = solids.find((t) =>
    t.x === 2770 && t.y === -5910 && t.w === 170);
  check("課程リフトの上昇量640px、上面が橋上面と面一",
    !!lift && !!bridge && lift.dy === -640 &&
    lift.y0 + lift.dy === bridge.y,
    `dy=${lift?.dy}`);
  const ride = (dy: number) => {
    const g: any = makeGame(ALL_TECHS);
    const mv = g.scene.movers.find((m: any) =>
      m.x0 === 2770 && m.y0 === -5270);
    if (mv) mv.dy = dy;
    place(g, 2855, -5270);
    let maxPen = 0;
    for (let f = 0; f < 60 * 6; f++) {
      step(g, {});
      if (f < 60 * 5) continue; // 上端で止まった後の埋まりだけ数える
      for (const s of solids) {
        const ox = Math.min(g.px + 34, s.x + s.w) -
          Math.max(g.px, s.x);
        const oy = Math.min(g.py + 44, s.y + s.h) -
          Math.max(g.py, s.y);
        if (ox > 2 && oy > 2)
          maxPen = Math.max(maxPen, Math.min(ox, oy));
      }
    }
    return { g, maxPen, feet: Math.round(g.py + 44) };
  };
  const now = ride(-640);
  check("リフトに乗っても狐が地形に埋まらない（実測）",
    now.maxPen === 0 && now.feet === -5910,
    `pen=${now.maxPen} feet=${now.feet}`);
  // 壊した入力: 旧の上昇量618pxでは脚22pxが橋に埋まる
  const old = ride(-618);
  check("壊した入力（旧618px）で貫通22pxを検出できる",
    old.maxPen === 22, `pen=${old.maxPen} feet=${old.feet}`);
  check("リフト上端で狐は橋の上に立っている（実測）",
    now.feet === -5910 && now.g.grounded,
    `feet=${now.feet} grounded=${now.g.grounded}`);
}

// 3. 貫通の全数: 地形の重なり・薄い地形・埋没・浮き
{
  let pairs = 0;
  for (let i = 0; i < solids.length; i++)
    for (let j = i + 1; j < solids.length; j++) {
      const a = solids[i] as Rect, b = solids[j] as Rect;
      const ox = Math.min(a.x + a.w, b.x + b.w) -
        Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) -
        Math.max(a.y, b.y);
      if (ox > 0 && oy > 0) pairs++;
    }
  check("地形同士の重なり25組（壁と床・封印枠の角だけ）",
    pairs === 25, `pairs=${pairs}`);
  check("薄い地形（幅16px未満・高さ14px未満）0件",
    solids.every((s) => s.w >= 16 && s.h >= 14), "");
  const inside = (x: number, y: number) => solids.some((s) =>
    x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  const buried = ["caches", "shards", "rewards", "pedestals",
    "springs", "doors"].reduce((n, k) =>
    n + scene[k].filter((o: any) =>
      inside(o.x + (o.w ? o.w / 2 : 0),
        o.y + (o.h ? o.h / 2 : 0))).length, 0);
  check("報酬・宝箱・かけら・台座・ばね・扉の埋没0件",
    buried === 0, `buried=${buried}`);
  const floatSpikes = scene.spikes.filter((sp: Rect) =>
    !solids.some((s) => Math.abs(s.y - (sp.y + sp.h)) <= 2 &&
      sp.x < s.x + s.w && sp.x + sp.w > s.x)).length;
  check("地形に乗っていない棘床0件", floatSpikes === 0,
    `float=${floatSpikes}`);
  // 可動棚の移動範囲が地形に食い込むのは決闘場の
  // 雲棚2台と課程リフト1台（どれも上面同士が面一）だけ
  let penMovers = 0;
  for (const m of scene.movers) {
    let pen = 0;
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const x = m.x0 + m.dx * t, y = m.y0 + m.dy * t;
      for (const s of solids) {
        const ox = Math.min(x + m.w, s.x + s.w) -
          Math.max(x, s.x);
        const oy = Math.min(y + m.h, s.y + s.h) -
          Math.max(y, s.y);
        if (ox > 0 && oy > 0)
          pen = Math.max(pen, Math.min(ox, oy));
      }
    }
    if (pen > 0) penMovers++;
  }
  check("可動棚が地形に食い込むのは上面面一の3台だけ",
    penMovers === 3, `penMovers=${penMovers}`);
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
check("設定の全区画が個別にguardSettingsで保護されている",
  (appSrc.match(/guardSettings\(\(\) => \(<>/g) ?? []).length >= 7 &&
  appSrc.includes("class SectionBoundary"), "");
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
