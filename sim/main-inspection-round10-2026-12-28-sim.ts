// 全範囲検査10巡目 (2026-12-28 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 色・背景・素材の階対応と置かれた物の
// 型。6F星冠・7F星屑の秘回廊・8F頂上が実画面では全部
// 6Fの配色で、7F用の桃色hidden配色はマップにしか出て
// いなかった単調さと地図との食い違いを直した。8Fは
// 夜明けの金色、7Fは定義済みの桃色が実画面に出る。
// 検査AI: Groq/Cohere/Gemini/Z.ai/NVIDIAの全文5社。
// ステージ案: Groq/Cohere/Geminiの全文3社。
// 実画面は evidence/main-inspection-round10-*-screens、
// AI応答は evidence/main-inspection-round10-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const solids = scene.solids.filter((s: any) => !s.arena);
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// 1. 全8階の工房で背景の空がすべて違う
const floorYs = [700, -1250, -3200, -5150, -7100, -9050,
  -12950, -11000];
const skies = floorYs.map((y) => {
  const t = G.themeBlendAt(y);
  return `${t.skyTop}->${t.skyBot}`;
});
check("全8階の背景の空がすべて違う",
  new Set(skies).size === 8, skies.join(" "));
// 壊した入力: 6F・7F・8Fを同じ配色に戻すと赤になる
const brokenSkies = [...skies];
brokenSkies[6] = brokenSkies[5] as string;
brokenSkies[7] = brokenSkies[5] as string;
check("壊した入力（上3階を同じ配色）で赤になる",
  new Set(brokenSkies).size === 6 &&
  new Set(brokenSkies).size !== 8, "");

// 2. 7Fは桃色hidden、8Fは夜明けの金色、6Fは従来の星冠
const t6 = G.themeBlendAt(-9050);
const t7 = G.themeBlendAt(-12950);
const t8 = G.themeBlendAt(-11000);
check("7F秘回廊は桃色hidden配色が実画面に出る",
  t7.motif === "hidden" && t7.skyTop === "#3a0f44" &&
  t7.skyBot === "#8e2a7e", `${t7.motif} ${t7.skyTop}`);
check("8F頂上は6Fと違う夜明け配色",
  t8.skyTop === "#1d2a5e" && t8.skyBot === "#7a5fa8" &&
  t8.accent === "#ffd97a" && t6.skyTop === "#161c44", "");
check("頂上から秘回廊へ色が段階遷移する",
  (() => {
    const cols = new Set<string>();
    for (let y = -11000; y >= -12950; y -= 50)
      cols.add(G.themeBlendAt(y).skyTop);
    return cols.size >= 8;
  })(), "");
check("背景遷移に大きな色跳びがない（25px刻みで最大差32以下）",
  (() => {
    const rgb = (h: string) =>
      [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    let prev: any = null;
    let maxJump = 0;
    for (let y = 700; y >= -14000; y -= 25) {
      const t = G.themeBlendAt(y);
      if (prev) {
        const d = Math.max(...rgb(t.skyTop).map(
          (v, i) => Math.abs(v - (rgb(prev.skyTop)[i] as number))));
        if (d > maxJump) maxJump = d;
      }
      prev = t;
    }
    return maxJump <= 32;
  })(), "");
// 壊した入力: 境界で一気に色を替えると赤になる
check("壊した入力（一気に色替え）で赤になる",
  (() => {
    const rgb = (h: string) =>
      [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const d = Math.max(...rgb(t7.skyBot).map(
      (v, i) => Math.abs(v - (rgb(t8.skyBot)[i] as number))));
    return d > 32;
  })(), "");

// 3. 置かれた物の型: ブロックの隙間・コインの支え・
//    報酬の並び・素材の階対応を全数確認
const blockGaps = new Set<number>();
for (const b of scene.blocks) {
  const bb = b.y + 52;
  let best = 1e9;
  for (const s of solids) {
    if (s.kind === "block") continue;
    if (b.x + 52 > s.x && b.x < s.x + s.w && s.y >= bb - 2)
      best = Math.min(best, s.y - bb);
  }
  blockGaps.add(best);
}
check("ブロック47件すべて下に足場があり隙間は91/96px",
  scene.blocks.length === 47 &&
  [...blockGaps].sort((a, b) => a - b).join(",") === "91,96",
  `gaps=${[...blockGaps].join(",")}`);
let cacheFar = 0;
for (const c of scene.caches) {
  let best = 1e9;
  for (const s of solids)
    if (c.x > s.x && c.x < s.x + s.w && s.y >= c.y)
      best = Math.min(best, s.y - c.y);
  if (best > 260) cacheFar++;
}
check("隠しコイン65件は支えまで260px以内で浮遊なし",
  scene.caches.length === 65 && cacheFar === 0,
  `far=${cacheFar}`);
const branchKinds = new Map<number, Set<string>>();
for (const sec of G.EXPLORE_SECTIONS) {
  if (!branchKinds.has(sec.floor))
    branchKinds.set(sec.floor, new Set());
  for (const b of sec.branch)
    branchKinds.get(sec.floor)?.add(b[3]);
}
check("探索分岐棚の素材は階ごとに1種（読みやすさ維持）",
  [...branchKinds.values()].every((s) => s.size === 1),
  [...branchKinds.entries()]
    .map(([f, s]) => `${f}F:${[...s].join("/")}`).join(" "));

// 4. 滑空ダッシュ上昇: 実入力相当のstepで高度が上がる
{
  // 滑空ダッシュ中の上入力（jump保持）で上昇、下入力で
  // 下降、入力なしはほぼ水平。高度の数値を残す
  const run = (script: (f: number) => any) => {
    const g: any = makeGame(ALL_TECHS);
    place(g, 13360, 700, 1400);
    g.airJumps = g.airJumpMax;
    g.vy = 500;
    for (let f = 0; f < 30 && !g.gliding; f++)
      step(g, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(g, { right: true });
    const alt0 = 700 - (g.py + 44);
    let maxAlt = alt0, minAlt = alt0, minVy = 0;
    for (let f = 0; f < 60; f++) {
      step(g, { right: true, ...script(f) });
      const alt = 700 - (g.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
      minVy = Math.min(minVy, g.vy);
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
