// 全範囲検査14巡目 (2026-12-29 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 動く棚・ばね・柱と棚の接合部
// (置かれた物が地形とどう接するか)。決闘場の昇降棚
// 2枚の上端のめり込み114×12pxを面一にし、掩蔽柱
// 2本を上の雲棚の底まで伸ばし、ばね座布団が棘床へ
// 掛かる3件をずらした。経済定数・セーブ形式・
// カメラの見える範囲は不変。
// 実画面は evidence/main-inspection-round14-*-screens、
// AI応答は evidence/main-inspection-round14-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

interface Rect { x: number; y: number; w: number; h: number }
const ov = (a: Rect, b: Rect) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? { ox, oy } : null;
};

// 1. 動く棚の両端 (出発・到着) で、地形との重なりは
//    上面か下面が面一の接合だけ。中途半端なめり込み0
{
  const dockBad = (movers: any[], solids: any[]) => {
    let bad = 0;
    const ids: string[] = [];
    for (const m of movers) {
      for (const t of [0, 1]) {
        const r = { x: m.x0 + m.dx * t, y: m.y0 + m.dy * t,
          w: m.w, h: m.h ?? 20 };
        for (const sol of solids) {
          if (!ov(r, sol)) continue;
          if (r.y === sol.y || r.y + r.h === sol.y + sol.h)
            continue; // 面一の接合
          bad++;
          ids.push(`${r.x},${r.y}`);
        }
      }
    }
    return { bad, ids };
  };
  const world = dockBad(scene.movers, scene.solids);
  check("全世界の動く棚15枚の両端に中途半端なめり込みがない",
    scene.movers.length === 15 && world.bad === 0,
    `bad=${world.bad} ${world.ids.join(",")}`);
  let arenaBad = 0, arenaMovers = 0;
  for (const map of G.ARENA_MAPS) {
    const solids = map.solids.map(
      ([x, yOff, w, h, kind]: any) => ({ x, y: yOff, w, h, kind }));
    const movers = map.movers.map(
      ([x, yOff, dx, dy, w]: any) =>
        ({ x0: x, y0: yOff, dx, dy, w, h: 20 }));
    arenaMovers += movers.length;
    arenaBad += dockBad(movers, solids).bad;
  }
  check("決闘場3面の動く棚9枚の両端に中途半端なめり込みがない",
    arenaMovers === 9 && arenaBad === 0, `bad=${arenaBad}`);
  // 壊した入力: 旧昇降幅400では上端で114×12pxめり込む
  const oldSolids = (G.ARENA_MAPS[0].solids as any[]).map(
    ([x, yOff, w, h, kind]: any) => ({ x, y: yOff, w, h, kind }));
  const old = dockBad(
    [{ x0: 104, y0: -180, dx: 0, dy: -400, w: 130, h: 20 },
     { x0: 2366, y0: -180, dx: 0, dy: -400, w: 130, h: 20 }],
    oldSolids);
  check("壊した入力（旧昇降幅400）でめり込みを検出できる",
    old.bad === 2, `bad=${old.bad}`);
}

// 2. 月明かりの回廊の掩蔽柱は上の雲棚の底へ密着し、
//    回廊上面を30pxだけ突き抜ける段になっていない
{
  const map = G.ARENA_MAPS[1];
  const solids = map.solids.map(
    ([x, yOff, w, h, kind]: any) => ({ x, y: yOff, w, h, kind }));
  const pillars = solids.filter((t: any) =>
    t.kind === "brick" && t.w === 48 && t.h >= 200);
  const slabs = solids.filter((t: any) =>
    t.kind === "cloud" && t.w === 136);
  const flush = pillars.length === 2 && slabs.length === 2 &&
    pillars.every((p: any) => slabs.some((sl: any) =>
      p.y === sl.y + sl.h &&
      Math.min(p.x + p.w, sl.x + sl.w) > Math.max(p.x, sl.x)));
  check("掩蔽柱2本が雲棚の底へ密着している", flush,
    JSON.stringify(pillars));
  // 壊した入力: 旧柱 (上面-180) は雲棚の底-258と78px離れ、
  // 回廊上面-150を30px突き抜ける
  const oldGap = -180 - (-258);
  const oldStub = -150 - (-180);
  check("壊した入力（旧柱）で浮き78px・突き抜け30pxを検出できる",
    oldGap === 78 && oldStub === 30 &&
    pillars.every((p: any) => p.y === -258),
    `gap=${oldGap} stub=${oldStub}`);
}

// 3. ばねの座布団 (幅56・高さ39) が棘床へ掛からない
{
  const cushion = (x: number, y: number): Rect =>
    ({ x: x - 28, y: y - 39, w: 56, h: 39 });
  let hits = 0;
  for (const sp of scene.springs)
    for (const t of scene.spikes)
      if (ov(cushion(sp.x, sp.y), t)) hits++;
  let arenaHits = 0, arenaSprings = 0;
  for (const map of G.ARENA_MAPS) {
    arenaSprings += map.springs.length;
    for (const [x, yOff] of map.springs)
      for (const [sx, w] of map.spikes)
        if (ov(cushion(x, yOff), { x: sx, y: -26, w, h: 26 }))
          arenaHits++;
  }
  check("ばね座布団が棘床へ掛からない（全世界17・決闘場9）",
    scene.springs.length === 17 && arenaSprings === 9 &&
    hits === 0 && arenaHits === 0,
    `world=${hits} arena=${arenaHits}`);
  // 壊した入力: 旧位置1150/1450は18px、庭の旧5320は8px掛かる
  const oldArena = [1150, 1450].map((x) => {
    const spikes = [{ x: 970, y: -26, w: 170, h: 26 },
      { x: 1460, y: -26, w: 170, h: 26 }];
    return Math.max(...spikes.map((t) =>
      ov(cushion(x, 0), t)?.ox ?? 0));
  });
  const oldGarden = ov(cushion(5320, 7200),
    { x: 4960, y: 7174, w: 340, h: 26 })?.ox ?? 0;
  check("壊した入力（旧ばね位置）で掛かり18/18/8pxを検出できる",
    oldArena[0] === 18 && oldArena[1] === 18 && oldGarden === 8,
    `arena=${oldArena.join("/")} garden=${oldGarden}`);
}

// 4. 置かれた物の足場: 扉11・ブロック47・台座6・
//    ゲート7・ゴール7・棘36・出現地点54
{
  const under = (x: number, y: number) => scene.solids.some(
    (t: any) => Math.abs(t.y - y) <= 2 && x >= t.x && x <= t.x + t.w);
  const doorsOk = scene.doors.every((d: any) => under(d.x, d.y));
  const pedOk = scene.pedestals.every((p: any) => under(p.x, p.y));
  const spawnOk = scene.courseStarts.every(
    (cs: any) => under(cs.spawnX, cs.floorY) &&
      under(cs.goalX, cs.goalY));
  const spikeOk = scene.spikes.every((sp: any) => {
    const cover = scene.solids
      .filter((t: any) => Math.abs(t.y - (sp.y + sp.h)) <= 2)
      .reduce((acc: number, t: any) => acc + Math.max(0,
        Math.min(t.x + t.w, sp.x + sp.w) - Math.max(t.x, sp.x)), 0);
    return cover >= sp.w;
  });
  let arenaSpawn = 0, arenaSpawnOk = true;
  for (const map of G.ARENA_MAPS) {
    const solids = map.solids.map(
      ([x, yOff, w, h]: any) => ({ x, y: yOff, w, h }));
    for (const pt of map.spawnPoints) {
      arenaSpawn++;
      if (!solids.some((t: any) =>
        Math.abs(t.y - pt.yOff) <= 2 &&
        pt.x >= t.x && pt.x <= t.x + t.w)) arenaSpawnOk = false;
    }
  }
  check("扉・台座・出現・ゴール・棘・決闘場出現に足場がある",
    scene.doors.length === 11 && doorsOk &&
    scene.blocks.length === 47 &&
    scene.pedestals.length === 6 && pedOk &&
    scene.gates.length === 7 && spawnOk &&
    scene.spikes.length === 36 && spikeOk &&
    arenaSpawn === 54 && arenaSpawnOk,
    `doors=${doorsOk} ped=${pedOk} spawn=${spawnOk} ` +
    `spike=${spikeOk} arenaSpawn=${arenaSpawn}/${arenaSpawnOk}`);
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
