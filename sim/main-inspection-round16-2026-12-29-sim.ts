// 全範囲検査16巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 棚から落ちた先と立て直し。
// 立てる棚の両端1094件の落下先を全数数えた。塔の中で
// 突出した長落下は1階登りの最上部だけ: 細い棚
// (620..780, 高さ1660) は2階の床スラブ開口の真下で
// 両側が壁、下の受け棚 (高さ1380) は東へずれて
// 真下になく、落ちると1660px下の集いの広間まで
// 落ちて登り直しだった (設計コメントの「下の広い棚へ
// 落ちて立て直せる」が成り立っていなかった)。
// 受け棚を西へ広げて細い棚の真下まで延ばした
// (620..1360、東端と高さは不変、棚は増やしていない)。
// 受け棚から最上棚 (1860) への480pxは二段ジャンプの
// 実測331pxでは届かず近道にならない。探索の最上棚
// から地面の帰り道へ約900〜1080px、封印の屋根から
// 床へ1062px、庭の長落下は意図した形として残す。
// 経済定数・セーブ形式・カメラの見える範囲は不変。
// 実画面は evidence/main-inspection-round16-*-screens、
// AI応答は evidence/main-inspection-round16-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

interface Rect { x: number; y: number; w: number; h: number;
  kind?: string; route?: string }
const spikedTop = (a: Rect) => scene.spikes.some((b: Rect) =>
  Math.abs(b.y + b.h - a.y) <= 2 &&
  b.x < a.x + a.w && b.x + b.w > a.x);
// 立てる棚の両端から真下へ落ちた距離を全数
const edgeFalls = (solids: Rect[]) => {
  const rows: { a: Rect; fall: number; spike: boolean }[] = [];
  for (const a of solids) {
    if (a.h > 60 || a.w < 80 || spikedTop(a)) continue;
    for (const x of [a.x + 10, a.x + a.w - 10]) {
      let bestY = Infinity;
      for (const b of solids) {
        if (b === a) continue;
        if (x >= b.x && x <= b.x + b.w &&
          b.y >= a.y + a.h - 1 && b.y < bestY) bestY = b.y;
      }
      const spike = scene.spikes.some((b: Rect) =>
        x >= b.x && x <= b.x + b.w &&
        b.y >= a.y - 30 && b.y < bestY);
      rows.push({ a, fall: bestY - a.y, spike });
    }
  }
  return rows;
};

// 1. 落下先の全数: 端1094件、棘へ落ちる端32件。
//    塔の中 (庭・案内・決闘場を除く y<2000) で
//    1200px超の落下は受け棚自身の両端だけ
//    (西1380px・東1230px)。西端は二段ジャンプを
//    残していれば受け棚へ戻れる (下で実測)。
//    次点は探索の帰り道約1080pxと封印の屋根1062px
{
  const rows = edgeFalls(scene.solids);
  check("立てる棚の端1094件、棘へ落ちる端32件",
    rows.length === 1094 &&
    rows.filter((r) => r.spike).length === 32,
    `edges=${rows.length} spike=${rows.filter((r) => r.spike).length}`);
  const tower = rows.filter((r) => r.a.y < 2000);
  const long = tower.filter((r) => r.fall > 1200);
  check("塔の1200px超の落下は受け棚の両端1380/1230pxだけ",
    long.length === 2 &&
    long.every((r) => r.a.x === 620 && r.a.y === -680) &&
    long.map((r) => r.fall).sort((x, y) => x - y)
      .join(",") === "1230,1380",
    `long=${long.map((r) => `${r.a.x},${r.a.y}:${r.fall}`).join(" ")}`);
  const sorted = tower.map((r) => r.fall).sort((x, y) => x - y);
  check("塔の落下の最大は受け棚西端の1380px",
    sorted[sorted.length - 1] === 1380,
    `max=${sorted[sorted.length - 1]}`);
  // 壊した入力: 旧受け棚 (880..1360) では細い棚の
  // 真下に何もなく1660px落ちる
  const old: Rect[] = [
    { x: 620, y: -960, w: 160, h: 22 },
    { x: 880, y: -680, w: 480, h: 22 },
    { x: 0, y: 700, w: 1400, h: 340 },
  ];
  const oldFalls = edgeFalls(old).filter((r) => r.a.y === -960);
  check("壊した入力（旧受け棚880始まり）で1660px落下を検出できる",
    oldFalls.length === 2 &&
    oldFalls.every((r) => r.fall === 1660),
    `old=${oldFalls.map((r) => r.fall).join(",")}`);
}

// 2. 1階登り: 受け棚が細い棚の真下を覆い、落ちても
//    280px下の受け棚で立て直せる。東端と高さは不変
{
  const narrow = scene.solids.find((t: Rect) =>
    t.x === 620 && t.y === -960 && t.w === 160);
  const catchShelf = scene.solids.find((t: Rect) =>
    t.y === -680 && t.route === "登り");
  check("受け棚620..1360が細い棚620..780の真下を覆う",
    !!narrow && !!catchShelf &&
    catchShelf.x === 620 && catchShelf.w === 740 &&
    catchShelf.x + catchShelf.w === 1360,
    `catch=${catchShelf?.x}+${catchShelf?.w}`);
  const falls = edgeFalls(scene.solids).filter(
    (r) => r.a.x === 620 && r.a.y === -960);
  check("細い棚から落ちても280px下の受け棚に着く",
    falls.length === 2 && falls.every((r) => r.fall === 280),
    `falls=${falls.map((r) => r.fall).join(",")}`);
  // 実キー相当: 受け棚の西寄りから二段ジャンプで
  // 細い棚へ登れ、最上棚 (-1160) へは届かない
  const trial = (script: (f: number) => any) => {
    const g: any = makeGame(["double"]);
    place(g, 700, -680);
    let left = false, landed: any = null, apex = Infinity;
    for (let f = 0; f < 240; f++) {
      step(g, script(f));
      apex = Math.min(apex, g.py + 44);
      if (!g.grounded) left = true;
      else if (left) {
        landed = { x: Math.round(g.px + 17),
          feet: Math.round(g.py + 44) };
        break;
      }
    }
    return { rise: -680 - apex, landed };
  };
  const up = trial((f) => ({
    jump: f < 12 || (f >= 22 && f < 34) }));
  check("受け棚から二段ジャンプで細い棚へ登れる（実測）",
    up.landed?.feet === -960 && up.rise > 280 && up.rise < 480,
    `rise=${up.rise.toFixed(0)}px landed=${JSON.stringify(up.landed)}`);
  // 受け棚の西端から落ちても、二段ジャンプを残して
  // いれば受け棚へ戻れる。使わなければ広間まで落ちる
  const west = (dj: number) => {
    const g: any = makeGame(["double"]);
    place(g, 645, -680);
    let left = false, landed: any = null;
    for (let f = 0; f < 360; f++) {
      step(g, { left: f < 22, right: f >= 22,
        jump: f >= dj && f < dj + 12 });
      if (!g.grounded) left = true;
      else if (left) {
        landed = { feet: Math.round(g.py + 44) };
        break;
      }
    }
    return landed;
  };
  check("受け棚西端の落下は二段ジャンプで戻れる（実測）",
    west(24)?.feet === -680 && west(-100)?.feet === 700,
    `戻れる=${JSON.stringify(west(24))} 使わない=${JSON.stringify(west(-100))}`);
}

// 3. 滑空ダッシュ上昇（回帰）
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

// 4. 設定・棘・背景・撮影フックの回帰マーカー
check("設定パネル全体がguardSettingsで保護されている",
  appSrc.includes("settings && guardSettings"), "");
// 2026-12-29: 無量大数^1681級セーブでも設定が開けない
// 判定を受け、全区画を個別に守る形にした。1区画の
// 投げ値で全体が落ちないことをマーカーで固定する。
check("設定の全区画が個別にguardSettingsで保護されている",
  (appSrc.match(/guardSettings\(\(\) => \(<>/g) ?? []).length >= 7 &&
  appSrc.includes("class SectionBoundary") &&
  appSrc.includes("<SectionBoundary>                  <BulkRow") &&
  appSrc.includes("<SectionBoundary><ItemIcon"), "");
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
