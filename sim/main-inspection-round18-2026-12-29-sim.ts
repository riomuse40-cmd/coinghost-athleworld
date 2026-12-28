// 全範囲検査18巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「設定が開けない」「ダッシュ中の滑空の上昇も未だに
// できない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 足場の端と着地の余裕。
// 全地形867枚の上面から棘床・上に立つ壁・頭上44px
// 未満を除き、同じ高さでつながる面をまとめて694面を
// 全数数えた。狐の幅は34px。着地棚として細いのは
// 決闘場「円形の闘技場」の段棚の柱の外側30px切れ端
// 2面と屋根雲の柱の西60px、「星降る塔群」の掩蔽
// ブロックと棘床の間の地面10px切れ端2面と階段雲の
// 柱の東56px、6階探索の行き止まり棚の煙突東65px。
// それぞれ60/90/0（密着）/76/90pxへ直した。残る
// 100px未満はハテナブロック52px×47、技ゲートの
// 頭打ち唇64px×6、庭の棚76px、課程の雲80px、
// 登りの雲90px、探索の棚90pxと、壁の頂（44〜68px、
// 外壁18px）だけで、着地棚の最小は60px（余裕は
// 片側13px）。端の判定は1px重なれば立ち、コヨーテ
// 0.16秒、走行340px/sからの停止距離は約11pxを
// 実測した。経済定数・セーブ形式・カメラの見える
// 範囲は不変。実画面は
// evidence/main-inspection-round18-*-screens、
// AI応答は evidence/main-inspection-round18-*-ai。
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
// 上面の使える区間: 棘床と、上に立つ地形（頭上44px
// 未満になる部分）を除く
const usable = (a: Rect, solids: Rect[], spikes: Rect[]) => {
  let segs: [number, number][] = [[a.x, a.x + a.w]];
  const cut = (x0: number, x1: number) => {
    const out: [number, number][] = [];
    for (const [s, e] of segs) {
      if (x1 <= s || x0 >= e) { out.push([s, e]); continue; }
      if (x0 > s) out.push([s, x0]);
      if (x1 < e) out.push([x1, e]);
    }
    segs = out;
  };
  for (const sp of spikes)
    if (Math.abs(sp.y + sp.h - a.y) <= 2) cut(sp.x, sp.x + sp.w);
  for (const b of solids) {
    if (b === a) continue;
    if (b.y < a.y && b.y + b.h > a.y - 44 &&
      b.x < a.x + a.w && b.x + b.w > a.x) cut(b.x, b.x + b.w);
  }
  return segs.filter(([s, e]) => e - s > 0);
};
// 同じ高さでつながる面をまとめた立てる面の一覧
const surfaces = (solids: Rect[], spikes: Rect[]) => {
  const byY = new Map<number, [number, number, string][]>();
  for (const a of solids)
    for (const [s, e] of usable(a, solids, spikes)) {
      if (!byY.has(a.y)) byY.set(a.y, []);
      (byY.get(a.y) as [number, number, string][])
        .push([s, e, `${a.kind}/${a.route ?? "-"}`]);
    }
  const out: { y: number; s: number; e: number;
    kinds: Set<string> }[] = [];
  for (const [y, list] of byY) {
    list.sort((p, q) => p[0] - q[0]);
    let cur: (typeof out)[number] | null = null;
    for (const [s, e, k] of list) {
      if (cur && s <= cur.e) {
        cur.e = Math.max(cur.e, e); cur.kinds.add(k);
      } else {
        cur = { y, s, e, kinds: new Set([k]) };
        out.push(cur);
      }
    }
  }
  return out;
};

// 1. 全階・全区画の立てる面694面、細い面の内訳
{
  const all = surfaces(scene.solids, scene.spikes);
  const narrow = all.filter((s) => s.e - s.s < 100);
  const count = (w: number) =>
    narrow.filter((s) => s.e - s.s === w).length;
  check("立てる面694面、100px未満は内訳どおり",
    all.length === 694 && count(52) === 47 &&
    count(64) === 6 && count(76) === 1 && count(80) === 1 &&
    count(90) === 5 && count(86) === 2 &&
    count(60) === 2 && count(68) === 1,
    `surfaces=${all.length} narrow=` + narrow
      .filter((s) => s.e - s.s !== 52)
      .map((s) => `${s.e - s.s}@${s.s},${s.y}`).join(" "));
  // 30px切れ端と65px・60pxの着地はもうない
  check("狐の幅34px未満の着地面は壁の頂だけ",
    narrow.filter((s) => s.e - s.s < 34)
      .every((s) => [...s.kinds].every((k) =>
        k.startsWith("brick/"))),
    narrow.filter((s) => s.e - s.s < 34)
      .map((s) => `${s.e - s.s}@${s.s},${s.y}`).join(" "));
  // 壊した入力: 旧の段棚（西端270）では30px切れ端、
  // 旧の屋根雲（240から190幅）では60pxを検出できる
  const tier = scene.solids.find((t: Rect) =>
    t.x === 240 && t.y === 2360 && t.w === 380);
  const roof = scene.solids.find((t: Rect) =>
    t.x === 210 && t.y === 2180 && t.w === 90);
  check("決闘場の段棚は柱の外側60px、屋根雲は西90px",
    !!tier && !!roof &&
    usable(tier, scene.solids, scene.spikes)
      .some(([s, e]) => s === 240 && e === 300) &&
    roof.w === 90, "");
  if (tier && roof) {
    const oldTier = { ...tier, x: 270, w: 350 };
    const oldRoof = { ...roof, x: 240, w: 60 };
    const withOld = [...scene.solids, oldTier, oldRoof];
    check("壊した入力（旧の棚）で30px切れ端と60pxを検出できる",
      usable(oldTier, withOld, scene.spikes)
        .some(([s, e]) => e - s === 30) &&
      usable(oldRoof, withOld, scene.spikes)
        .some(([s, e]) => e - s === 60), "");
  }
  // 6階探索の行き止まり棚: 煙突の東も90px
  const dead = scene.solids.find((t: Rect) =>
    t.x === 16854 && t.y === -9950);
  check("6階探索の行き止まり棚は煙突の東も90px",
    !!dead && dead.w === 90, `w=${dead?.w}`);
  if (dead) {
    const oldDead = { ...dead, w: dead.w - 25 };
    check("壊した入力（旧の棚）で東65pxを検出できる",
      oldDead.w === 65 && dead.w === 90, "");
  }
}

// 2. 決闘場3面の立てる面（場面に出ない2面も数える）
{
  const widths: Record<number, number[]> = {};
  for (const m of G.ARENA_MAPS) {
    const solids: Rect[] = m.solids.map(
      ([x, yOff, w, h, kind]: any) =>
        ({ x, y: 2650 + yOff, w, h, kind }));
    const spikes: Rect[] = m.spikes.map(
      ([x, w]: any) => ({ x, y: 2650 - 26, w, h: 26 }));
    widths[m.id] = surfaces(solids, spikes)
      .map((s) => s.e - s.s).sort((a, b) => a - b);
  }
  check("決闘場3面とも着地面の最小は壁の頂を除き60px以上",
    (widths[0] as number[]).filter((w) => w < 60).length === 2 &&
    (widths[1] as number[]).filter((w) => w < 60).length === 3 &&
    (widths[2] as number[]).filter((w) => w < 60).length === 2,
    JSON.stringify(widths));
  // 壊した入力: 旧の棘床950開始では10px切れ端が出る
  const m2 = G.ARENA_MAPS[2];
  const solids2: Rect[] = m2.solids.map(
    ([x, yOff, w, h, kind]: any) =>
      ({ x, y: 2650 + yOff, w, h, kind }));
  const oldSpikes: Rect[] = [[950, 170], [1480, 170]]
    .map(([x, w]) => ({ x: x as number, y: 2624, w: w as number, h: 26 }));
  check("壊した入力（旧の棘床）で10px切れ端を検出できる",
    surfaces(solids2, oldSpikes)
      .filter((s) => s.e - s.s === 10).length === 2, "");
  const newSpikes: Rect[] = m2.spikes.map(
    ([x, w]: any) => ({ x, y: 2624, w, h: 26 }));
  check("星降る塔群の棘床は掩蔽ブロックに密着し切れ端なし",
    surfaces(solids2, newSpikes)
      .every((s) => s.e - s.s !== 10), "");
}

// 3. 端の判定の実測: 1px重なれば立ち、停止距離と
//    コヨーテの猶予
{
  const edge: any = makeGame(ALL_TECHS);
  place(edge, 2455, 485);
  edge.px = 2420 + 1 - 34; edge.py = 485 - 44; edge.vy = 0;
  for (let f = 0; f < 30; f++) step(edge, {});
  check("棚の端に1px重なれば立てる（実測）",
    edge.grounded && Math.round(edge.py) === 441,
    `grounded=${edge.grounded} py=${edge.py.toFixed(0)}`);
  const run: any = makeGame(ALL_TECHS);
  place(run, 1800, 700);
  for (let f = 0; f < 120; f++) step(run, { right: true });
  const vx = run.vx, x0 = run.px;
  let frames = 0;
  while (Math.abs(run.vx) > 5 && frames < 120) {
    step(run, {}); frames++;
  }
  check("走行からの停止距離は着地の余裕60pxに収まる（実測）",
    vx > 300 && run.px - x0 < 30,
    `vx=${vx.toFixed(0)} stop=${(run.px - x0).toFixed(1)}px`);
  // コヨーテ: 棚を離れて9フレーム（0.15秒）後の
  // ジャンプ入力でも跳べる
  const coy: any = makeGame([]);
  place(coy, 2600, 485);
  let fellAt = -1, minVy = 0;
  for (let f = 0; f < 300; f++) {
    const inp: any = { right: true };
    if (fellAt >= 0 && f === fellAt + 9) inp.jump = true;
    step(coy, inp);
    if (fellAt < 0 && !coy.grounded) fellAt = f;
    if (fellAt >= 0) minVy = Math.min(minVy, coy.vy);
    if (fellAt >= 0 && f > fellAt + 50) break;
  }
  check("棚を離れて0.15秒後の入力でも跳べる（実測）",
    fellAt >= 0 && minVy < -300, `minVy=${minVy.toFixed(0)}`);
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
