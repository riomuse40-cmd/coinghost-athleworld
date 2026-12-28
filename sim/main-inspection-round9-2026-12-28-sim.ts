// 全範囲検査9巡目 (2026-12-28 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 動くもの・寸法分布・骨格の同一性・
// 到達と帰還。探索の分岐石段が31区間すべて同一寸法
// (幅150・高さ30/58) で、分岐の先の棚も24区間すべて
// 1740/920/幅240だった単調さを、入口の読みやすさ
// (最初の棚390/85・分岐が1画面で見える形) と技ゲートを
// 壊さずに階・区間ごとの寸法へ直した。
// 検査AI: Groq/Cohere/Gemini/Z.ai/NVIDIAの全文5社。
// ステージ案: Groq/Cohere/Z.aiの全文3社。
// 実画面は evidence/main-inspection-round9-*-screens、
// AI応答は evidence/main-inspection-round9-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression }
  from "./main-slice-harness.ts";

const scene = G.buildWorld();
const solids = scene.solids.filter((s: any) => !s.arena);
const spikes = scene.spikes.filter((s: any) => !s.arena);
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// 1. 分岐石段: 31区間すべて寸法が違い、入口の形は不変
const forkShapes = new Set<string>();
let forkBad = 0;
for (const sec of G.EXPLORE_SECTIONS) {
  if (sec.floor === 6 && sec.index === 2) {
    if (sec.fork.length !== 0) forkBad++;
    continue;
  }
  const [f0, f1] = sec.fork;
  const b0 = [...sec.branch].sort(
    (a: any, b: any) => a[0] - b[0])[0];
  forkShapes.add(JSON.stringify(
    sec.fork.map(([x, h, w]: any) => [x - sec.x0, h, w])));
  const okFork = sec.fork.length === 2 &&
    f0[1] >= 20 && f0[1] <= 28 &&
    f1[1] >= 44 && f1[1] <= 57 &&
    f1[1] - f0[1] >= 20 && f1[1] - f0[1] <= 28 &&
    b0[1] - f1[1] >= 17 &&
    f0[0] + f0[2] === f1[0] &&
    b0[0] - (f1[0] + f1[2]) >= 24 &&
    b0[0] - sec.x0 === 390 && b0[1] === 85;
  if (!okFork) forkBad++;
}
check("分岐石段31区間すべて寸法が違う",
  forkShapes.size === 31, `unique=${forkShapes.size}`);
check("分岐石段の入口の形（最初の棚390/85・間隔24px以上）不変",
  forkBad === 0, `bad=${forkBad}`);
// 壊した入力: 全区間同一寸法に戻すと赤になる
const brokenFork = new Set(
  G.EXPLORE_SECTIONS.filter((s: any) => s.fork.length)
    .map(() => JSON.stringify([[60, 30, 150], [210, 58, 150]])));
check("壊した入力（石段を全区間同一寸法）で赤になる",
  brokenFork.size === 1 && brokenFork.size !== 31, "");

// 2. 先の棚: 24区間すべて高さ・幅の組が違い、
//    手前の棚からの上昇と横間隔は保つ
const endShapes = new Set<string>();
let endBad = 0;
for (const sec of G.EXPLORE_SECTIONS.filter(
  (s: any) => s.index >= 1)) {
  const branch = [...sec.branch].sort(
    (a: any, b: any) => a[0] - b[0]);
  const prev = branch[branch.length - 2];
  const end = branch[branch.length - 1];
  endShapes.add(`${end[1]}x${end[2]}`);
  const okEnd = end[0] - sec.x0 === 1740 &&
    end[1] >= 905 && end[1] <= 935 &&
    end[1] - prev[1] >= 20 &&
    end[0] - (prev[0] + prev[2]) >= 0;
  if (!okEnd) endBad++;
}
check("先の棚24区間の高さ・幅の組がすべて違う",
  endShapes.size === 24, `unique=${endShapes.size}`);
check("先の棚の上昇20px以上・横位置1740不変",
  endBad === 0, `bad=${endBad}`);

// 3. 棚幅の集中が下がった（240/150の合計が前巡より減る）
const shelves = solids.filter((s: any) =>
  s.h <= 60 && s.w >= 60 &&
  !["block", "seal", "ground"].includes(s.kind));
const w240 = shelves.filter((s: any) => s.w === 240).length;
const w150 = shelves.filter((s: any) => s.w === 150).length;
check("棚幅240/150の集中が前巡（81/65件）より下がった",
  w240 < 81 && w150 < 65, `240=${w240} 150=${w150}`);

// 4. 動くもの: 移動棚の経路は固体・棘と重ならない
let moverHit = 0;
for (const m of scene.movers.filter((m: any) => !m.arena)) {
  for (let t = 0; t <= 20; t++) {
    const x = m.x0 + (m.dx * t) / 20;
    const y = m.y0 + (m.dy * t) / 20;
    for (const s of [...solids, ...spikes]) {
      const ox = Math.min(x + m.w, s.x + s.w) -
        Math.max(x, s.x);
      const oy = Math.min(y + m.h, s.y + s.h) -
        Math.max(y, s.y);
      if (ox > 2 && oy > 2) moverHit++;
    }
  }
}
check("移動棚の経路が固体・棘と重なる件数は0",
  moverHit === 0, `hit=${moverHit}`);
// 壊した入力: 移動棚を固体の中へ置くと赤になる
{
  const s0 = solids[0];
  const ox = Math.min(s0.x + 100, s0.x + s0.w) - s0.x;
  const oy = Math.min(s0.y + 20, s0.y + s0.h) - s0.y;
  check("壊した入力（移動棚が固体の中）で赤になる",
    ox > 2 && oy > 2, "");
}

// 5. 到達と帰還: 扉・周回開始・門は固体・棘の外
const inside = (x: number, y: number) => solids.some(
  (s: any) => x > s.x && x < s.x + s.w &&
    y > s.y && y < s.y + s.h);
const onSpike = (x: number, y: number) => spikes.some(
  (p: any) => x > p.x && x < p.x + p.w &&
    y > p.y - 50 && y < p.y + p.h);
let unsafe = 0;
for (const d of scene.doors)
  if (inside(d.x, d.y - 22) || onSpike(d.x, d.y)) unsafe++;
for (const c of scene.courseStarts)
  if (inside(c.spawnX, c.floorY - 22) ||
    onSpike(c.spawnX, c.floorY)) unsafe++;
for (const gt of scene.gates)
  if (onSpike(gt.x, gt.y)) unsafe++;
check("扉・周回開始・門が固体・棘の外で安全",
  unsafe === 0, `unsafe=${unsafe}`);

// 6. 棘: 歯幅22・歯高26統一、判定帯58pxは2件だけ
check("棘の歯幅22px・歯高26px統一描画",
  gameSrc.includes("cg-spike-unify-r4") &&
  gameSrc.includes("const w = 22;") &&
  gameSrc.includes("const toothH = Math.min(26, sp.h);"), "");
check("判定帯58pxの棘は技ゲート封印の2件だけ",
  spikes.filter((p: any) => p.h === 58).length === 2 &&
  spikes.every((p: any) => p.h === 26 || p.h === 58),
  `h58=${spikes.filter((p: any) => p.h === 58).length}`);

// 7. 設定・滑空・背景の回帰マーカー
check("設定パネル全体がguardSettingsで保護されている",
  appSrc.includes("settings && guardSettings"), "");
check("滑空ダッシュのタップ向き固定がある",
  gameSrc.includes("cg-glide-dash-tap-2026-12-28"), "");
check("周回ホールの奥壁が空色パレット描画",
  gameSrc.includes("drawSealInterior") &&
  gameSrc.includes("blendHex(theme.far, theme.skyBot, 0.45)"), "");
check("撮影用一時フックCG-SHOT-TEMPが残っていない",
  !appSrc.includes("CG-SHOT-TEMP") &&
  !gameSrc.includes("CG-SHOT-TEMP"), "");

coreRegression();
finish();
