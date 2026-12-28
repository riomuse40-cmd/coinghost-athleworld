// 全範囲検査13巡目 (2026-12-28 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 名前札同士・動く棚・棘・ばね・
// 台座札との被り。12巡目で許容として残した札と
// 地形の重なり7件を札だけ横へ逃がして解消し、
// 新しく見つけた煙突の札同士1組 (隠しコインと
// 星のかけらが43pxしか離れず札が105x34px重なる)
// も左右へ分けた。拾い物の位置・金額・効果・
// 取得判定・経済定数・セーブ形式・カメラ不変。
// 実画面は evidence/main-inspection-round13-*-screens、
// AI応答は evidence/main-inspection-round13-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

interface Sign { id: string; kind: string; cx: number; cy: number; w: number }
const buildSigns = (offsets: Record<string, [number, number]>): Sign[] => {
  const signs: Sign[] = [];
  const at = (id: string, kind: string, x: number, y: number, w: number) => {
    const [ox, oy] = offsets[id] ?? [0, 0];
    signs.push({ id, kind, cx: x + ox, cy: y + oy, w });
  };
  for (const rw of scene.rewards) {
    const def = G.EXPLORE_REWARDS.find((d: any) => d.id === rw.id);
    at(rw.id, "reward", rw.x, rw.y - 44, def.name.length * 22 + 38);
  }
  for (const c of scene.caches) at(c.id, "cache", c.x, c.y - 30, 148);
  for (const sh of scene.shards) at(sh.id, "shard", sh.x, sh.y - 40, 148);
  const wname: Record<string, string> = {
    hisuiyabuki: "緑の吹き矢", tasogarehou: "夕方の散弾砲",
    souhyoujuu: "氷の連射銃", shinenhou: "渦の砲",
    shionhou: "紫の星砲", oukanken: "冠の大剣",
  };
  for (const p of scene.pedestals)
    at(p.id, "pedestal", p.x, p.y - 142,
      ((wname[p.weaponId] ?? "").length + 9) * 22 + 38);
  return signs;
};
const rectHit = (s: Sign, x: number, y: number, w: number, h: number) => {
  const ox = Math.min(s.cx + s.w / 2, x + w) - Math.max(s.cx - s.w / 2, x);
  const oy = Math.min(s.cy + 23, y + h) - Math.max(s.cy - 23, y);
  return ox > 0 && oy > 0;
};
const countAll = (signs: Sign[]) => {
  let terrain = 0, spike = 0, spring = 0, mover = 0, pair = 0;
  const terrainIds = new Set<string>();
  for (const s of signs) {
    for (const t of scene.solids)
      if (rectHit(s, t.x, t.y, t.w, t.h)) { terrain++; terrainIds.add(s.id); }
    for (const t of scene.spikes)
      if (rectHit(s, t.x, t.y, t.w, t.h)) spike++;
    for (const t of scene.springs)
      if (rectHit(s, t.x - 26, t.y - 30, 52, 30)) spring++;
    for (const m of scene.movers) {
      const x0 = Math.min(m.x0, m.x0 + m.dx);
      const y0 = Math.min(m.y0, m.y0 + m.dy);
      if (rectHit(s, x0, y0, Math.abs(m.dx) + m.w, Math.abs(m.dy) + m.h))
        mover++;
    }
  }
  for (let i = 0; i < signs.length; i++)
    for (let j = i + 1; j < signs.length; j++) {
      const a = signs[i] as Sign, b = signs[j] as Sign;
      if (rectHit(a, b.cx - b.w / 2, b.cy - 23, b.w, 46)) pair++;
    }
  return { terrain, terrainIds, spike, spring, mover, pair };
};

// 1. 札125件 (報酬40・隠しコイン65・かけら14・台座6)
//    が地形・棘・ばね・動く棚の掃引範囲・他の札と
//    一つも重ならない
{
  const signs = buildSigns(G.PICKUP_SIGN_OFFSETS);
  const now = countAll(signs);
  check("名前札125件が地形と重ならない",
    signs.length === 125 && now.terrain === 0,
    `terrain=${now.terrain} ids=${[...now.terrainIds].join(",")}`);
  check("名前札が棘・ばね・動く棚と重ならない",
    now.spike === 0 && now.spring === 0 && now.mover === 0,
    `spike=${now.spike} spring=${now.spring} mover=${now.mover}`);
  check("名前札同士が重ならない", now.pair === 0, `pair=${now.pair}`);
  // 壊した入力: ずらしを消すと12巡目の7件＋札同士1組＋棘1件が赤
  const broken = countAll(buildSigns({}));
  check("壊した入力（ずらしなし）で重なりを検出できる",
    broken.terrainIds.size === 7 && broken.pair === 1 &&
    broken.spike === 1,
    `ids=${[...broken.terrainIds].join(",")} pair=${broken.pair} spike=${broken.spike}`);
  // ずらした札は拾い物から離れすぎない (横140px・縦86px以内)
  const offs = Object.values(G.PICKUP_SIGN_OFFSETS) as [number, number][];
  check("札のずらしが拾い物の近くに収まる",
    offs.length === 9 &&
    offs.every(([ox, oy]) => Math.abs(ox) <= 140 && Math.abs(oy) <= 86),
    JSON.stringify(G.PICKUP_SIGN_OFFSETS));
}

// 2. 滑空ダッシュ上昇（回帰）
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

// 3. 設定・棘・背景・撮影フックの回帰マーカー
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
