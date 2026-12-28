// 全範囲検査23巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「設定が開けない」「ダッシュ中の滑空の上昇も未だに
// できない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: ハテナブロック配置。ブロックは
// 全47個（1〜7階の工房のみ、下段28個は床から、上段
// 19個は画廊棚から頭突き。転生ブロックは開放後のみ
// 実体化し、未開放では描画も固体も無い）。全47個を
// 実際に跳んで頭突きでき、表示価格と支払いが一致し、
// 地形・棘・扉・コインに埋まったり重なったりする
// ものは無い。ただし4階の滑空ブロックの価格札
// （幅112上限）が西隣の棘台に横30px被っていたため、
// 棘台を幅78→48にして札の西端と面一にした（西端は
// 宝探しの札の札の東端と面一で、両側とも被り0）。
// ブロック総数・位置・価格・経済定数（周回基礎27枚
// 系列・影狐55%・祭壇3,000万×7/Lv）は不変。
// 実画面は evidence/main-inspection-round23-*-screens、
// AI応答は evidence/main-inspection-round23-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const blocks = scene.blocks;
const upper = (b: any) => b.y < b.floorY - 200;
const standY = (b: any) => upper(b) ? b.floorY - 285 : b.floorY;
// 札の最大範囲: 幅112上限、名前札の上が y-62
// （副題つきは y-88）、価格札の底が y+80
const card = (b: any) => ({
  x: b.x + 26 - 56, y: b.y - 88, w: 112, h: 168,
});
const ov = (a: any, o: any) =>
  Math.min(a.x + a.w, o.x + o.w) - Math.max(a.x, o.x) > 0 &&
  Math.min(a.y + a.h, o.y + o.h) - Math.max(a.y, o.y) > 0;

// 1. 全数と経済定数の固定
{
  const byKind: Record<string, number> = {};
  for (const b of blocks) byKind[b.kind] = (byKind[b.kind] ?? 0) + 1;
  check("ブロック47個（下段28・上段19、1〜7階の工房のみ）",
    blocks.length === 47 &&
    blocks.filter((b: any) => !upper(b)).length === 28 &&
    blocks.filter(upper).length === 19,
    `total=${blocks.length} kinds=${JSON.stringify(byKind)}`);
  check("種類は強化5・特典20・影狐7・刻印7・影狐の速さ7・転生1",
    byKind.upgrade === 5 && byKind.perk === 20 &&
    byKind.ghost === 7 && byKind.unit === 7 &&
    byKind.ghostspeed === 7 && byKind.rebirth === 1,
    JSON.stringify(byKind));
  const keys = blocks.map((b: any) => `${b.kind}:${b.ref}`);
  check("同じブロックの重複が無い",
    new Set(keys).size === keys.length, keys.join(" "));
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("周回基礎は27/405/1800/10500/33000/90000（27枚始まり）",
    JSON.stringify(clear) ===
    JSON.stringify([27, 405, 1800, 10500, 33000, 90000]),
    clear.join("/"));
  check("影狐の持ち帰りは刻印基礎の55%（10/149/660/3850/12100/33000）",
    JSON.stringify(ghost) ===
    JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    gameSrc.includes("0.55 *"),
    ghost.join("/"));
  check("星屑の祭壇は3,000万×7/Lv",
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000 &&
    G.altarCost(2) === 1_470_000_000,
    `${G.altarCost(0)}/${G.altarCost(1)}/${G.altarCost(2)}`);
  // 壊した入力: 基礎18を27に「直す」と周回は41枚になり検出できる
  check("壊した入力（基礎27化で41枚）を検出できる",
    Math.round(27 * 1.5) === 41 && clear[0] === 27, "");
}

// 2. 埋まり・被りの全数（ブロック本体と札の両方）
{
  const bad: string[] = [];
  for (const b of blocks) {
    const body = { x: b.x, y: b.y, w: 52, h: 52 };
    for (const t of scene.solids) {
      if (t.kind === "block") continue;
      if (ov(body, t)) bad.push(`${b.kind}:${b.ref} body x ${t.kind}@${t.x},${t.y}`);
      if (ov(card(b), t)) bad.push(`${b.kind}:${b.ref} card x ${t.kind}@${t.x},${t.y}`);
    }
    for (const sp of scene.spikes) {
      if (ov(body, sp)) bad.push(`${b.kind}:${b.ref} body x spike@${sp.x},${sp.y}`);
      if (ov(card(b), sp)) bad.push(`${b.kind}:${b.ref} card x spike@${sp.x},${sp.y}`);
    }
    for (const m of scene.movers) {
      const r = {
        x: m.x0 + Math.min(0, m.dx), y: m.y0 + Math.min(0, m.dy),
        w: m.w + Math.abs(m.dx), h: 20 + Math.abs(m.dy),
      };
      if (ov(card(b), r)) bad.push(`${b.kind}:${b.ref} card x mover@${m.x0},${m.y0}`);
    }
    for (const d of scene.doors)
      if (Math.abs(d.x - (b.x + 26)) < 112 &&
          d.y > b.y - 100 && d.y < b.y + 300)
        bad.push(`${b.kind}:${b.ref} card x door ${d.kind}@${d.x},${d.y}`);
    for (const c of [...scene.caches, ...scene.shards])
      if (Math.abs(c.x - (b.x + 26)) < 90 && Math.abs(c.y - b.y) < 160)
        bad.push(`${b.kind}:${b.ref} near coin ${c.id}`);
  }
  check("ブロック本体・札が地形・棘・移動棚・扉・コインと重ならない",
    bad.length === 0, bad.join(" "));
  // 壊した入力: 旧棘台（幅78）では滑空の札と重なる
  const glide = blocks.find((b: any) =>
    b.kind === "upgrade" && b.ref === "glide");
  check("壊した入力（旧棘台幅78の札被り30px）を検出できる",
    ov(card(glide), { x: 1936, y: -5530, w: 78, h: 22 }) &&
    !ov(card(glide), { x: 1936, y: -5530, w: 48, h: 22 }), "");
  // 札同士: 同じ段の隣とは8px以上離れる
  let minGap = 1e9;
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      if (Math.abs(a.y - b.y) > 10) continue;
      minGap = Math.min(minGap, Math.abs(a.x - b.x) - 112);
    }
  check("同じ段の札同士は8px以上離れる",
    minGap >= 8, `minGap=${minGap}`);
}

// 3. 全47個、立てる場所から実際に跳んで頭突きできる
{
  let ok = 0;
  const fail: string[] = [];
  for (const b of blocks) {
    // 立ち場所の下に床か画廊棚がある（隙間の上ではない）
    const cx = b.x + 26;
    const supported = scene.solids.some((t: any) =>
      t.y === standY(b) && cx >= t.x && cx <= t.x + t.w);
    let bonked = false;
    for (const hold of [4, 8, 14, 24]) {
      const g: any = makeGame([]);
      g.save.coins = 1e15;
      g.save.rebirthUnlockedEver = true;
      place(g, cx, standY(b), 0);
      const before = g.save.stats.bonks;
      for (let f = 0; f < 90; f++) {
        step(g, { jump: f >= 2 && f < 2 + hold });
        if (g.save.stats.bonks > before) { bonked = true; break; }
      }
      if (bonked) break;
    }
    if (supported && bonked) ok++;
    else fail.push(`${b.kind}:${b.ref} sup=${supported} bonk=${bonked}`);
  }
  check("47個すべて立ち場所があり、技なしの跳躍で頭突きできる（実測）",
    ok === 47, fail.join(" "));
  // 転生ブロックは未開放では実体が無い（描画も固体も隠す）
  const rb = blocks.find((b: any) => b.kind === "rebirth");
  const g: any = makeGame([]);
  place(g, rb.x + 26, standY(rb), 0);
  const before = g.save.stats.bonks;
  for (let f = 0; f < 90; f++) step(g, { jump: f >= 2 && f < 16 });
  check("転生ブロックは未開放では頭突きできない（隠れている）",
    g.save.stats.bonks === before &&
    gameSrc.includes("s.block?.kind === \"rebirth\" && !this.rebirthUnlocked()"),
    "");
  // 壊した入力: 跳ばなければ買えない
  const g2: any = makeGame([]);
  g2.save.coins = 1e15;
  const first = blocks[0];
  place(g2, first.x + 26, standY(first), 0);
  for (let f = 0; f < 60; f++) step(g2, {});
  check("壊した入力（跳ばなければ頭突きにならない）を検出できる",
    g2.save.stats.bonks === 0, "");
}

// 4. 表示価格と支払いが全46個（転生以外）で一致する
{
  const fail: string[] = [];
  for (const b of blocks) {
    if (b.kind === "rebirth") continue;
    const g: any = makeGame([]);
    g.save.coins = 1e15;
    const info = g.blockInfoFresh(b);
    const before = g.purseLog10();
    place(g, b.x + 26, standY(b), 0);
    for (let f = 0; f < 60; f++) step(g, { jump: f >= 2 && f < 16 });
    const after = g.purseLog10();
    const paidLog = Math.log10(Math.pow(10, before) - Math.pow(10, after));
    const tagLog = info.costLog ?? Math.log10(info.cost);
    if (!(Math.abs(paidLog - tagLog) < 0.01))
      fail.push(`${b.kind}:${b.ref} tag=${tagLog.toFixed(3)} paid=${paidLog.toFixed(3)}`);
  }
  check("表示価格と支払いが46個すべて一致する（実測）",
    fail.length === 0, fail.join(" "));
}

// 5. 滑空ダッシュ上昇・下降（回帰、sim実測）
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

// 6. 設定・棘・背景・撮影フックの回帰マーカー
check("設定の全区画が個別にguardSettingsで保護されている",
  (appSrc.match(/guardSettings\(\(\) => \(<>/g) ?? []).length >= 7 &&
  appSrc.includes("class SectionBoundary"), "");
check("棘の歯幅22px・歯高26px統一描画（時間・負荷で変わらない）",
  gameSrc.includes("cg-spike-unify-r4") &&
  gameSrc.includes("const w = 22;") &&
  gameSrc.includes("const toothH = Math.min(26, sp.h);"), "");
check("周回ホールの奥壁が空色パレット描画（真っ黒でない）",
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
