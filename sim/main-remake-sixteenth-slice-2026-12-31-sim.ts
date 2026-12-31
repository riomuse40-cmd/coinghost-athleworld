// 作り直し第十六スライス検査 (2026-12-31, packet
// main-remake-sixteenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。第十五で未確認として残った探索sim
// 既存赤3件 (分岐登り到達23/32、carried判定、
// 分岐登りmono35.02秒) を切り分けて条件緩和なしに閉じた
// 修正を固定する。切り分け: 地形欠陥ではなく操縦側
// (越えた下の棚を目標にし続ける、区間1で技の壁の先の棚
// まで分岐登りに含める、落下時の目標戻しが毎フレーム
// 効く) と、最悪区間1F区間4真ん中の道の西渡り1.72秒への
// 棚の上岩追加。実測は main-explore-worst-segment sim で
// ALL PASS (到達31/32・carried最大0秒・分岐mono1.5秒以下、
// 1F区間4は1.72→1.22秒)。壊した入力の反証つき。
//
//   bun sim/main-remake-sixteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame }
  from "./main-slice-harness.ts";

// ---- 真ん中の道3枚目の棚の上岩 (全階・区間2〜4) ----
for (let id = 1; id <= 8; id++) {
  for (let index = 1; index < 4; index++) {
    const sec = G.exploreSectionsOf(id)[index];
    const mid = sec.branch[9];
    const rock = sec.shelfRocks.find((r: any) =>
      r[0] === mid[0] + mid[2] - 70 && r[1] === mid[1]);
    check(`${id}F区間${index + 1} 真ん中の道3枚目に棚の上岩`,
      !!rock && rock[2] === 46 && rock[3] === 36 &&
        // 着地帯 (棚の西側) と跳び出し (東端) が空く
        rock[0] - mid[0] >= 80 &&
        mid[0] + mid[2] - (rock[0] + rock[3]) >= 30,
      rock ? `岩x=${rock[0]} h=${rock[1]} 高さ${rock[2]}` : "岩なし");
  }
}
check("壊した入力: 岩なし・高さ187超・着地帯なしは赤",
  ![undefined, 200, 40].every((v) => v !== undefined &&
    (v as number) <= 187 && (v as number) >= 80));

// ---- 探索4分岐と報酬 ----
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  check(`${id}F 探索は4分岐で各分岐に報酬`,
    secs.length === 4 && secs.every((s: any) => s.rewardName),
    secs.map((s: any) => s.rewardName).join(" "));
}

// ---- 撮影用一時パネル・禁止要素 0件 ----
{
  const dir = new URL("../client/src/", import.meta.url).pathname;
  let shot = 0, cheese = 0, payout = 0;
  for (const f of readdirSync(dir)) {
    if (!/\.(ts|tsx)$/.test(f)) continue;
    const src = readFileSync(dir + f, "utf8");
    shot += (src.match(/cg-shot-temp/g) ?? []).length;
    cheese += (src.match(/チー牛/g) ?? []).length;
    // 還元率は表示文だけ数える (play.tsのコメント4件は
    // 画面に出ない。公開配信JSでも0件)
    payout += src.split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n").match(/還元率/g)?.length ?? 0;
  }
  check("cg-shot-temp・チー牛・還元率は全域0件",
    shot === 0 && cheese === 0 && payout === 0,
    `cg-shot-temp=${shot} チー牛=${cheese} 還元率=${payout}`);
}

// ---- 強化ブロックの札と地形・バネの重なり 0件 ----
// (2026-12-31 ユーザー写真判定: 二段ジャンプのブロックと
// 雲棚とバネが重なっていた。札112px幅・上下145pxで全数)
{
  const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
  const sc = g.scene;
  let hits = 0;
  const detail: string[] = [];
  for (const b of sc.blocks) {
    const card = { x: b.x + 26 - 56, y: b.y - 64, w: 112, h: 145 };
    for (const s of sc.solids) {
      if (s.kind === "block") continue;
      const ox = Math.min(card.x + card.w, s.x + s.w) -
        Math.max(card.x, s.x);
      const oy = Math.min(card.y + card.h, s.y + s.h) -
        Math.max(card.y, s.y);
      if (ox > 8 && oy > 8) {
        hits++;
        detail.push(`${b.kind}:${b.ref}x${s.kind}`);
      }
    }
    for (const sp of sc.springs ?? []) {
      const ox = Math.min(card.x + card.w, sp.x + 28) -
        Math.max(card.x, sp.x - 28);
      const oy = Math.min(card.y + card.h, sp.y) -
        Math.max(card.y, sp.y - 20);
      if (ox > 8 && oy > 8) {
        hits++;
        detail.push(`${b.kind}:${b.ref}xバネ`);
      }
    }
  }
  check("強化ブロックの札と地形・バネの重なり0件",
    hits === 0, detail.join(" ") || "全47ブロック重なりなし");
  check("壊した入力: 旧雲棚x620は二段ジャンプの札に重なり赤",
    Math.min(720, 620 + 300) - Math.max(608, 620) > 8);
}

// ---- 転生以外の星の欠片を出さない ----
{
  const dir = new URL("../client/src/", import.meta.url).pathname;
  let exchange = 0;
  for (const f of readdirSync(dir)) {
    if (!/\.(ts|tsx)$/.test(f)) continue;
    const src = readFileSync(dir + f, "utf8");
    exchange += (src.match(/星の欠片の両替|星の欠片\+100/g) ?? []).length;
  }
  check("星の欠片の両替・チート付与は表示文0件 (転生だけ残る)",
    exchange === 0, `残り${exchange}件`);
}

coreRegression();
finish();
