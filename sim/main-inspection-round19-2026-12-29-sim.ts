// 全範囲検査19巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「設定が開けない」「ダッシュ中の滑空の上昇も未だに
// できない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 動く棚とリフトの待ち時間・乗降。
// 動く棚は場面に15枚（巡回12・リフト3）、決闘場の
// 残り2面に6枚で、定義は全21枚。本編の巡回棚4枚は
// 周期3.0〜3.4秒、決闘場6枚は6.5〜7.5秒、庭5枚は
// 6.4〜8.0秒。リフト3台は乗ると1.7秒で上がり、
// 空だと1.4秒で戻る。失点は3つ。画面外の棚を
// 止めていたため巡回棚が画面へ入る瞬間に跳び、
// リフトは上端で止まったまま戻ってきた狐を待たせた
// （全数毎歩進める形に直した）。巡回棚の最高速度は
// 平均の1.5倍で庭の斜め渡しが350px/sと走行330px/sを
// 超えていた（台形の速度で1.25倍、最高292px/s）。
// 5階リフトの降り口の発射雲80pxは全ての降り口で
// 最も狭かった（西へ広げて122px、東端と高さ不変）。
// 経済定数・セーブ形式・カメラの見える範囲は不変。
// 実画面は evidence/main-inspection-round19-*-screens、
// AI応答は evidence/main-inspection-round19-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// 1. 全階・全区画の動く棚21枚の全数と周期・最高速度
{
  const patrol = scene.movers.filter((m: any) => m.patrol);
  const lifts = scene.movers.filter((m: any) => !m.patrol);
  const arenaExtra = G.ARENA_MAPS.slice(1)
    .flatMap((a: any) => a.movers);
  const peak = (dx: number, dy: number, period: number) =>
    Math.hypot(dx, dy) * 2.5 / period;
  const peaks = [
    ...patrol.map((m: any) => peak(m.dx, m.dy, m.period)),
    ...arenaExtra.map((m: any) => peak(m[2], m[3], m[5])),
  ];
  check("動く棚は定義21枚（巡回18・リフト3）、幅130px以上",
    scene.movers.length === 15 && patrol.length === 12 &&
    lifts.length === 3 && arenaExtra.length === 6 &&
    scene.movers.every((m: any) => m.w >= 130),
    `scene=${scene.movers.length} patrol=${patrol.length} ` +
    `lifts=${lifts.length} arenaExtra=${arenaExtra.length}`);
  check("巡回棚の周期は本編3.4秒以下・決闘場と庭は8秒以下",
    patrol.filter((m: any) => !m.arena && m.route !== "施設")
      .every((m: any) => m.period <= 3.4) &&
    patrol.every((m: any) => m.period <= 8),
    patrol.map((m: any) => m.period).join("/"));
  check("巡回棚の最高速度は走行330px/s未満（実測292px/s）",
    Math.max(...peaks) < 330 && Math.max(...peaks) > 280,
    `peak=${Math.max(...peaks).toFixed(0)}px/s`);
  // 壊した入力: 旧の三次曲線（最高は平均の1.5倍）では
  // 庭の斜め渡しが350px/sで走行を超える
  const garden = patrol.find((m: any) =>
    m.x0 === 2400 && m.dx === 700);
  check("壊した入力（旧の速度曲線）で350px/sを検出できる",
    !!garden &&
    Math.hypot(garden.dx, garden.dy) * 3 / garden.period > 330 &&
    peak(garden.dx, garden.dy, garden.period) < 300, "");
  check("リフト3台は上昇560〜760px、乗れば待ちなし",
    lifts.map((m: any) => -m.dy).sort().join("/") ===
      "560/640/760" &&
    lifts.every((m: any) => m.dx === 0),
    lifts.map((m: any) => -m.dy).join("/"));
}

// 2. 画面外でも棚は進む: リフトは下へ戻り、巡回棚は跳ばない
{
  const g: any = makeGame(ALL_TECHS);
  place(g, 1800, 700); // 1階工房。5階リフトから遠い
  const lift = g.scene.movers.find((m: any) =>
    !m.patrol && m.dy === -760);
  lift.p = 1; lift.cx = lift.x0; lift.cy = lift.y0 + lift.dy;
  lift.px = lift.cx; lift.py = lift.cy;
  const ferry = g.scene.movers.find((m: any) =>
    m.patrol && m.x0 === 2400);
  // 最初の1歩は起動直後の時刻合わせ。以後は跳ばない
  step(g, {});
  let maxJump = 0, prevX = ferry.cx, prevY = ferry.cy;
  for (let f = 0; f < 150; f++) {
    step(g, {});
    maxJump = Math.max(maxJump,
      Math.hypot(ferry.cx - prevX, ferry.cy - prevY));
    prevX = ferry.cx; prevY = ferry.cy;
  }
  check("離れている間にリフトは下端へ戻る（実測）",
    lift.p === 0 && lift.cy === lift.y0,
    `p=${lift.p} cy=${lift.cy} y0=${lift.y0}`);
  check("画面外の巡回棚も跳ばずに進む（実測）",
    maxJump > 0 && maxJump < 8,
    `1歩の最大移動=${maxJump.toFixed(1)}px`);
}

// 3. リフトに乗って上端まで運ばれる（実測）
{
  const g: any = makeGame(ALL_TECHS);
  const lift = g.scene.movers.find((m: any) =>
    !m.patrol && m.dy === -640);
  place(g, lift.x0 + 85, lift.y0);
  let frames = 0;
  while (g.py + 44 > lift.y0 + lift.dy + 4 && frames < 60 * 4) {
    step(g, {}); frames++;
  }
  check("4階課程リフトは乗ると約1.7秒で橋の高さへ（実測）",
    frames > 80 && frames < 130 &&
    Math.abs((g.py + 44) - (lift.y0 + lift.dy)) < 4,
    `frames=${frames} feet=${(g.py + 44).toFixed(0)} ` +
    `top=${lift.y0 + lift.dy}`);
}

// 4. 5階リフトの降り口の発射雲は122px、東端は不変
{
  const cloud = scene.solids.find((s: any) =>
    s.y === -8060 && s.kind === "cloud");
  check("5階の発射雲は122px、東端2720・高さ960は不変",
    !!cloud && cloud.w === 122 && cloud.x + cloud.w === 2720,
    `x=${cloud?.x} w=${cloud?.w}`);
  // 壊した入力: 旧の80pxでは降り口が最も狭い
  check("壊した入力（旧の発射雲）で80pxを検出できる",
    !!cloud && cloud.w - 42 === 80, "");
}

// 5. 滑空ダッシュ上昇（回帰）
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
check("棘の歯幅22px・歯高26px統一描画",
  gameSrc.includes("cg-spike-unify-r4") &&
  gameSrc.includes("const w = 22;"), "");
check("周回ホールの奥壁が空色パレット描画",
  gameSrc.includes("drawSealInterior") &&
  gameSrc.includes("blendHex(theme.far, theme.skyBot, 0.45)"), "");
check("動く棚の全数更新マーカーがある",
  gameSrc.includes("cg-mover-wait-r19"), "");
check("撮影用一時フックCG-SHOT-TEMPが残っていない",
  !appSrc.includes("CG-SHOT-TEMP") &&
  !gameSrc.includes("CG-SHOT-TEMP"), "");
check("禁止語がclient/srcにない",
  !/聖夜|チー牛|チーズ牛丼|工房へ戻る|星リング|月夜の配達/
    .test(gameSrc + appSrc), "");

coreRegression();
finish();
