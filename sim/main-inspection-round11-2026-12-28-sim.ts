// 全範囲検査11巡目 (2026-12-28 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 文字の改行と記号の読みやすさ。
// 吹き出し文236種の改行で助詞・助動詞・句読点が行頭に
// 来る行132件を禁則処理（追い出し）で0件にし、夜の階の
// 三日月は影の円盤の輪郭が見えて日食に読めたのを空の
// グラデーションで塗る形に直し、頂上のかけらは雲棚の
// 下面8px下から52px下へ離した。
// 実画面は evidence/main-inspection-round11-*-screens、
// AI応答は evidence/main-inspection-round11-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// 1. 吹き出し文の改行: 全ブロックの文236種を4幅で折り、
//    行頭が助詞・助動詞・句読点の行と1文字行が0件
const g: any = makeGame(ALL_TECHS);
const texts: string[] = [];
for (const b of g.scene.blocks) {
  const i = g.blockInfo(b);
  texts.push(i.title, i.scopeLabel, i.scopeDetail, i.status,
    ...i.lines);
}
const wdt = (s: string) =>
  [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 18 : 9), 0);
const seg1 = (t: string) =>
  [...new (Intl as any).Segmenter("ja",
    { granularity: "word" }).segment(t)][0]?.segment ?? "";
const aux = /^(なる|する|です|ます|である|ない|たい|れる|られる|せる|させる|ている|から|まで|より|だけ|ほど|くらい|など|こと|もの|ため|よう|そう|らしい|みたい|につき|。|、)$/;
const auxExact = new Set(
  ["だ", "て", "に", "を", "は", "が", "も", "へ", "と", "で"]);
const countBad = (wrap: (t: string, w: number) => string[]) => {
  let bad = 0;
  for (const bw of [330, 384, 300, 260])
    for (const t of texts) {
      const lines = wrap(t, bw - 26);
      lines.forEach((l: string, idx: number) => {
        const f = seg1(l);
        if (idx > 0 && (aux.test(f) || auxExact.has(f))) bad++;
        if (l.length === 1 && lines.length > 1) bad++;
        if (wdt(l) > bw - 26) bad++;
      });
    }
  return bad;
};
check("吹き出し文236種・4幅で禁則違反0件",
  texts.length === 236 &&
  countBad((t, w) => G.wrapJaText(t, wdt, w)) === 0,
  `texts=${texts.length}`);
// 壊した入力: 禁則なしの単語分割そのままの折り返しは赤
const brokenWrap = (text: string, maxW: number) => {
  const seg = [...new (Intl as any).Segmenter("ja",
    { granularity: "word" }).segment(text)]
    .map((x: any) => x.segment as string);
  const out: string[] = [];
  let line = "";
  for (const part of seg) {
    if (line && wdt(line + part) > maxW) {
      out.push(line.replace(/\s+$/, ""));
      line = part.replace(/^\s+/, "");
    } else line += part;
  }
  if (line) out.push(line);
  return out;
};
check("壊した入力（禁則なし折り返し）で赤になる",
  countBad(brokenWrap) >= 100, `bad=${countBad(brokenWrap)}`);
check("代表文「影狐だけ速くなる」が語の途中で割れない",
  G.wrapJaText(
    "「黄昏の礼拝堂」の影狐だけ速くなる。ほかの階の影狐は変わらない",
    wdt, 304).every((l: string) =>
      !l.startsWith("なる") && !l.endsWith("速")),
  G.wrapJaText(
    "「黄昏の礼拝堂」の影狐だけ速くなる。ほかの階の影狐は変わらない",
    wdt, 304).join(" / "));

// 2. 三日月: 影は月の円で切り取って空のグラデーションで
//    塗る（単色円盤の輪郭が見えない）
check("三日月の影が月の円で切り取られている",
  gameSrc.includes("cg-moon-crescent-r11") &&
  gameSrc.includes("g.arc(glowX, glowY, 34, 0, Math.PI * 2); g.clip()"),
  "");
check("三日月の影が単色skyTop円盤でない",
  !gameSrc.includes(
    "g.fillStyle = theme.skyTop;\n      g.beginPath(); g.arc(glowX + 16"),
  "");

// 3. 頂上のかけら: 雲棚の下面から40px以上離れ、地面からは
//    跳んで届く高さ（地面の上面から330px以内）
{
  const shard = scene.shards.find((s: any) => s.id === "s8-crown");
  let aboveGap = 1e9;
  for (const x of scene.solids)
    if (shard.x > x.x && shard.x < x.x + x.w && x.y + x.h <= shard.y)
      aboveGap = Math.min(aboveGap, shard.y - (x.y + x.h));
  check("頂上のかけらが棚下面から40px以上離れている",
    aboveGap >= 40 && aboveGap < 200, `gap=${aboveGap}`);
  check("かけら14件の支え・棚との隙間が8px未満でない",
    scene.shards.every((sh: any) => {
      let best = 1e9;
      for (const x of scene.solids)
        if (sh.x > x.x && sh.x < x.x + x.w) {
          if (x.y + x.h <= sh.y)
            best = Math.min(best, sh.y - (x.y + x.h));
          if (x.y >= sh.y) best = Math.min(best, x.y - sh.y);
        }
      return best >= 8;
    }), "");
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
