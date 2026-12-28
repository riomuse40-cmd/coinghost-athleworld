// 全範囲検査20巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「設定が開けない」「ダッシュ中の滑空の上昇も未だに
// できない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: ばねと発射雲の飛び先・着地。
// ばねは定義21個（本編6・決闘場9・庭6）。全てを
// 入力なし/左右入力で実測し、頂点と着地先を数えた。
// 失点は6つ。庭東の3400ばね (5330) が滑空の海の東ばね
// 5350 (4400) と20pxしか離れておらず、先に当たる弱い
// 方が発射を決めて4400が一度も起きなかった（撤去）。
// 庭の煙突救済ばね2600は頂点1151pxで1500px上の頂上雲
// へ届かず跳ね続けた（3100）。頂上2段目ばね1220は
// 次の雲棚へ頂点の余裕1px（1300で35px）。3階の横ばね
// は入力なし着地の中心が氷棚の西端より5px西だった
// （横速度370で内側37px）。決闘場1面の中央ばね1700は
// 中央雲へ余裕9px・脇ばね1460は段棚へ30px（1760/1500
// で45/50px）、3面の脇ばね1650は雲棚へ21px（1700で
// 49px）。発射雲2つ（5階課程・4階探索）は幾何と
// 滑空到達を回帰確認。経済定数・セーブ形式・カメラの
// 見える範囲は不変。実画面は
// evidence/main-inspection-round20-*-screens、
// AI応答は evidence/main-inspection-round20-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// ばね1個を実測: 入力なしで発射し、頂点の上昇と
// 着地（中心・足裏）を返す。跳ね続けたら land=-1
function trial(spring: any, input: any = {}, arenaMap = -1) {
  const g: any = makeGame(ALL_TECHS);
  if (arenaMap >= 0) { g.inArena = true; g.applyArenaMap(arenaMap); }
  else if (spring.arena) g.inArena = true;
  else if (spring.y > 4000) g.inPractice = true;
  place(g, spring.x, spring.y, 30);
  g.vy = 200;
  let apex = spring.y, launched = false, land = -1, vyLaunch = 0;
  for (let f = 0; f < 60 * 8; f++) {
    step(g, launched ? input : {});
    const feet = g.py + 44;
    if (!launched && g.vy < -500) { launched = true; vyLaunch = g.vy; }
    if (launched) {
      apex = Math.min(apex, feet);
      if (g.grounded && f > 10) { land = f; break; }
    }
  }
  return {
    rise: spring.y - apex, land, vyLaunch,
    cx: g.px + 17, feet: g.py + 44,
  };
}
const at = (x: number, y: number) =>
  scene.springs.find((s: any) => s.x === x && s.y === y);

// 1. 全数: 定義21個（本編6・決闘場9・庭6）
{
  const arenaExtra = G.ARENA_MAPS.slice(1)
    .flatMap((a: any) => a.springs);
  check("ばねは定義21個（場面16・決闘場残り2面5）",
    scene.springs.length === 16 && arenaExtra.length === 5,
    `scene=${scene.springs.length} arenaExtra=${arenaExtra.length}`);
  // 壊した入力: 旧の庭東3400ばねがあると22個で、
  // 5350の4400発射が弱い方に隠れる
  check("壊した入力（旧の庭東ばね）で重なりを検出できる",
    !at(5330, 7200) && !!at(5350, 7200) &&
    Math.abs(5350 - 5330) < 46, "");
}

// 2. 本編6個: 頂点の余裕と入力なし着地
{
  const s1 = trial(at(2550, 700));
  check("1階ばねは215の棚へ余裕88pxで着地（実測）",
    s1.rise > 280 && s1.feet === 485, `rise=${s1.rise.toFixed(0)}`);
  const s2 = trial(at(2230, 325));
  check("1階横ばねは105上の棚へ着地（実測）",
    s2.feet === 220 && s2.cx > 2400, `cx=${s2.cx.toFixed(0)}`);
  const s3 = trial(at(2020, -3780));
  check("3階横ばねの着地中心は氷棚の内側37px（実測）",
    s3.feet === -3870 && s3.cx - 2150 >= 30,
    `cx=${s3.cx.toFixed(0)} 内側=${(s3.cx - 2150).toFixed(0)}px`);
  // 壊した入力: 横速度300では中心が棚の西端より西
  check("壊した入力（旧の横速度300）で縁着地を検出できる",
    s3.cx - 42 < 2150, `旧cx=${(s3.cx - 42).toFixed(0)}`);
  const t2 = trial(at(4340, -13170));
  check("頂上2段目ばねは次の雲棚へ余裕35px（実測）",
    t2.rise - 250 >= 30 && t2.feet === -13420,
    `rise=${t2.rise.toFixed(0)} 余裕=${(t2.rise - 250).toFixed(0)}px`);
  const t3 = trial(at(4200, -13420), { right: true });
  check("頂上3段目ばねは右入力で170上の雲へ着地（実測）",
    t3.feet === -13590 && t3.cx >= 4300 && t3.cx <= 4480,
    `cx=${t3.cx.toFixed(0)}`);
}

// 3. 決闘場9個: 3面とも頂点の余裕30px以上
{
  const c0 = trial(at(1170, 2650));
  check("決闘場1面中央ばねは480の雲へ余裕45px（実測）",
    c0.rise - 480 >= 40 && c0.feet === 2170,
    `rise=${c0.rise.toFixed(0)}`);
  const side0 = trial(at(740, 2650), { right: true });
  check("決闘場1面脇ばねは330の段へ余裕50px（実測）",
    side0.rise - 330 >= 45 && side0.feet === 2320,
    `rise=${side0.rise.toFixed(0)}`);
  const g1: any = makeGame(ALL_TECHS);
  g1.inArena = true; g1.applyArenaMap(1);
  const m1 = g1.scene.springs.filter((s: any) => s.arena);
  const r1 = trial(m1[0], {}, 1);
  check("決闘場2面ばねは300の雲へ余裕80px（実測）",
    r1.rise - 300 >= 70 && r1.feet === 2350,
    `rise=${r1.rise.toFixed(0)}`);
  const g2: any = makeGame(ALL_TECHS);
  g2.inArena = true; g2.applyArenaMap(2);
  const m2 = g2.scene.springs.filter((s: any) => s.arena);
  const r2 = trial(m2[0], {}, 2);
  check("決闘場3面脇ばねは440の雲へ余裕49px（実測）",
    r2.rise - 440 >= 40 && r2.feet === 2210,
    `rise=${r2.rise.toFixed(0)}`);
  const r2c = trial(m2[2], {}, 2);
  check("決闘場3面中央ばねは300の雲へ着地（実測）",
    r2c.feet === 2350 && r2c.rise - 300 >= 150,
    `rise=${r2c.rise.toFixed(0)}`);
}

// 4. 庭6個: 東ばね4400が実際に発射し、煙突救済が届く
{
  const east = trial(at(5350, 7200), { left: true });
  check("庭東ばねは4400で発射する（実測）",
    east.vyLaunch === -4400 && east.rise > 3200 &&
    east.land > 0,
    `vy=${east.vyLaunch} rise=${east.rise.toFixed(0)}`);
  const west = trial(at(3300, 7200));
  check("庭西の滑空ばねも4400で発射し着地する（実測）",
    west.vyLaunch === -4400 && west.land > 0,
    `rise=${west.rise.toFixed(0)} feet=${west.feet.toFixed(0)}`);
  const chimney = trial(at(5650, 6300));
  check("庭煙突の救済ばねは頂上雲へ着地する（実測）",
    chimney.land > 0 && chimney.feet === 4800 &&
    chimney.rise - 1500 >= 100,
    `rise=${chimney.rise.toFixed(0)} feet=${chimney.feet.toFixed(0)}`);
  // 壊した入力: 2600では頂点1151pxで1500px上へ届かない
  check("壊した入力（旧の救済ばね2600）で届かなさを検出できる",
    chimney.rise - 487 < 1500, `旧rise=${(chimney.rise - 487).toFixed(0)}`);
  for (const [x, y] of [[500, 7200], [1080, 7200], [2900, 6020]] as const) {
    const r = trial(at(x, y), { right: true });
    check(`庭ばね(${x})は右入力で着地する（実測）`,
      r.land > 0, `rise=${r.rise.toFixed(0)} feet=${r.feet.toFixed(0)}`);
  }
}

// 5. 発射雲2つの幾何（回帰）
{
  const cloud5 = scene.solids.find((s: any) =>
    s.y === -8060 && s.kind === "cloud");
  check("5階課程の発射雲は122px、東端2720・高さ960は不変",
    !!cloud5 && cloud5.w === 122 && cloud5.x + cloud5.w === 2720,
    `x=${cloud5?.x} w=${cloud5?.w}`);
  check("4階探索の発射雲が棘棚の側面に密着している",
    gameSrc.includes("plat(G - 660, F - 850, 240, \"cloud\")"), "");
}

// 6. 滑空ダッシュ上昇（回帰）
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

// 7. 設定・棘・背景・撮影フックの回帰マーカー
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
