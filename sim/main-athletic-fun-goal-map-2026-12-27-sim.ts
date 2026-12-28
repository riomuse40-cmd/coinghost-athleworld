// 全階アスレ作り替え・ゴール・マップ実画面全確認
// (2026-12-27, SPEC-2026-12-24.2,
// packet main-athletic-fun-goal-map-2026-12-27)。
// ユーザー判定「どのアスレも面白くない」「ゴールも
// カメラもおかしい」「マップで確認もして」への是正を
// 直接assertする。面白さ自体は数値で証明しない:
// ここで測るのは単調さの実測 (同じ棚の繰り返し・
// 技区間の形の重複)、ゴール門が棚の上に収まること、
// 地図地形が実地形 (動く棚・ばね・ゴール含む) と
// 一致すること、ミニマップの窓と枠の縦横比が一致
// して地形が相似に映ること。実キー登攀と技OFFは
// main-map-fullscreen-door-climb sim が担う。
//
//   bun sim/main-athletic-fun-goal-map-2026-12-27-sim.ts
import { G, check, finish, makeGame, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const app = fs.readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;

// ---------- 登りの単調さ実測 ----------
// 屋根 (h1062) から上の棚・柱・経由点の形を階ごとに
// 署名化し、同じ棚 (x,h,w,素材) が何階で繰り返され
// るか、区間の形 (横移動の向きと大きさ・上昇・技印)
// が階の間で重複しないかを数える。
{
  const shelfUse = new Map<string, number[]>();
  const segUse = new Map<string, number[]>();
  const signatures = new Map<number, string>();
  const table: Record<string, unknown> = {};
  for (let id = 1; id <= 6; id++) {
    const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
    const upper = G.UPPER_ATHLETIC.find((d: any) => d.floor === id);
    const shelves = [...upper.shelves, ...def.shelves];
    for (const sh of shelves) {
      const key = `${sh.x},${sh.h},${sh.w}`;
      shelfUse.set(key, [...(shelfUse.get(key) ?? []), id]);
    }
    const route = def.route as [number, number, string?][];
    const roofIdx = id === 1
      ? route.findIndex((wp) => wp[1] >= 1150)
      : id === 5
        ? route.findIndex((wp) => wp[0] === 700 && wp[1] === 1480)
        : route.findIndex((wp) => wp[1] === 1062);
    const segs: string[] = [];
    let techKinds = new Set<string>();
    for (let i = roofIdx; i < route.length - 1; i++) {
      const a = route[i] as [number, number, string?];
      const b = route[i + 1] as [number, number, string?];
      const dx = b[0] - a[0], rise = b[1] - a[1];
      const tag = b[2] ?? (rise > 380 ? "airjump"
        : id === 1 && rise > 210 ? "double" : "plain");
      techKinds.add(tag);
      segs.push(`${dx >= 0 ? "東" : "西"}${Math.abs(dx)}` +
        `/上昇${rise}/${tag}`);
      const sk = `${dx},${rise}`;
      segUse.set(sk, [...(segUse.get(sk) ?? []), id]);
    }
    const sig = [
      upper.pillar
        ? `柱${upper.pillar.x},${upper.pillar.top},${upper.pillar.w}`
        : "柱なし",
      ...shelves.map((s: any) => `${s.x},${s.h},${s.w},${s.kind}`),
      ...segs,
    ].join(" ");
    signatures.set(id, sig);
    table[`${id}F`] = { move: def.move, segs,
      techKinds: [...techKinds] };
  }
  console.log("登り区間表", JSON.stringify(table));
  const repeated = [...shelfUse.entries()]
    .filter(([, floors]) => floors.length >= 3);
  check("単調さ: 同じ登り棚が3階以上で繰り返されていない",
    repeated.length === 0,
    repeated.map(([k, f]) => `${k}→${f.join("/")}F`).join(" ") ||
      "繰り返し0件");
  const repeatedSeg = [...segUse.entries()]
    .filter(([, floors]) => new Set(floors).size >= 3);
  check("単調さ: 同じ横移動と上昇の区間が3階以上で繰り返されていない",
    repeatedSeg.length === 0,
    repeatedSeg.map(([k, f]) =>
      `${k}→${[...new Set(f)].join("/")}F`).join(" ") ||
      "繰り返し0件");
  const sigs = [...signatures.values()];
  check("単調さ: 屋根から上の登りの形が全階で違う",
    new Set(sigs).size === 6,
    `署名${new Set(sigs).size}種/6階`);
  // 棚の素材・幅の種類: 階ごとに少なくとも素材か幅が
  // 隣の階と違う (同じ雲棚の並びを全階に置かない)
  let sameNeighbour = 0;
  for (let id = 1; id < 6; id++) {
    const a = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
    const b = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id + 1);
    const ka = a.shelves.map((s: any) => `${s.w},${s.kind}`).join(" ");
    const kb = b.shelves.map((s: any) => `${s.w},${s.kind}`).join(" ");
    if (ka === kb) sameNeighbour++;
  }
  check("単調さ: 隣り合う階で棚の幅・素材の並びが同じでない",
    sameNeighbour === 0, `同じ並び=${sameNeighbour}組`);
}

// ---------- ゴール門と判定 ----------
{
  const g: any = makeGame(ALL);
  for (const cs of g.scene.courseStarts) {
    const off = (G.FLOOR_OFF[cs.courseId] ?? 0) +
      (cs.courseId === 1 ? 1400 : 0);
    const gx = cs.goalX - off;
    const min = cs.goalMinX - off, max = cs.goalMaxX - off;
    // 門の旗の端 (中心±100) がゴール棚の上に収まる
    check(`${cs.courseId}Fゴール: 門が棚の上に収まる`,
      gx - 100 >= min && gx + 100 <= max,
      `門${gx - 100}..${gx + 100} 棚${min}..${max}`);
    const on = G.goalTouched(cs.goalX, cs.goalX,
      cs.goalY - 44 - 30, cs.goalY - 44, true,
      cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    const under = G.goalTouched(cs.goalX, cs.goalX,
      cs.goalY + 90 - 44, cs.goalY + 90 - 44, false,
      cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    const west = G.goalTouched(cs.goalMinX - 80, cs.goalMinX - 80,
      cs.goalY - 44, cs.goalY - 44, true,
      cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    check(`${cs.courseId}Fゴール判定: 棚上成立・棚下と棚外は不成立`,
      on === true && under === false && west === false,
      `棚上=${on} 棚下=${under} 棚外=${west}`);
  }
}

// ---------- 地図地形と実地形の一致 ----------
// miniTerrain がその階の帯にある固体・棘・動く棚・
// ばね・ゴールを落とさず含むこと。動く棚とばねが
// 地図にないと、実画面にある物が地図から消える。
{
  const g: any = makeGame(ALL);
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.hiddenFound = true; g.save.crown = true;
  for (let id = 1; id <= 8; id++) {
    const terrain = g.miniTerrain(id) as any[];
    const fy = FLOOR_Y(id);
    const left = G.FLOOR_OFF[id] ?? 0;
    const width = (id === 1 ? 1400 + 1960
      : left + G.FLOOR_W) + G.EXPLORE_W - left;
    const inBand = (x: number, y: number, w: number, h: number) =>
      x + w >= left && x <= left + width &&
      y <= fy + 60 && y + h >= fy - 1950;
    const has = (x: number, y: number, k: string) =>
      terrain.some((r) => r.k === k &&
        Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2);
    let missSolid = 0, missMover = 0, missSpring = 0;
    for (const s of g.scene.solids)
      if (s.kind !== "barrier" && inBand(s.x, s.y, s.w, s.h) &&
          !has(s.x, s.y, s.kind)) missSolid++;
    for (const m of g.scene.movers)
      if (inBand(m.x0, m.y0, m.w, 20) && !has(m.x0, m.y0, "mover"))
        missMover++;
    for (const sp of g.scene.springs)
      if (inBand(sp.x - 26, sp.y - 18, 52, 18) &&
          !has(sp.x - 26, sp.y - 18, "spring")) missSpring++;
    const goal = terrain.some((r) => r.k === "goal");
    check(`${id}F地図: 固体・動く棚・ばね・ゴールが実地形どおり`,
      missSolid === 0 && missMover === 0 && missSpring === 0 &&
        (id >= 7 || goal),
      `固体欠落=${missSolid} 動く棚欠落=${missMover} ` +
      `ばね欠落=${missSpring} ゴール=${goal} 地形=${terrain.length}件`);
  }
  // 地図の凡例に動く棚・ばね・ゴールがある
  check("地図凡例: 動く棚・ばね・ゴールの説明がある",
    app.includes('"mover"') && app.includes('"spring"') &&
      app.includes('"goal"'),
    "App.tsx の凡例と描画を確認");
}

// ---------- ミニマップの窓と枠 ----------
{
  const m = app.match(/const VW = tall \? 5200 : (\d+);/);
  const vh = app.match(/const VH = tall \? mini\.height : (\d+);/);
  const vw = Number(m?.[1] ?? 0), vhh = Number(vh?.[1] ?? 0);
  check("ミニマップ: 窓が広い (横1600px以上)",
    vw >= 1600, `窓=${vw}x${vhh}`);
  check("ミニマップ: 窓の縦横比が枠 (3:2) と一致し相似に映る",
    Math.abs(vw / vhh - 1.5) < 0.01,
    `窓比=${(vw / vhh).toFixed(3)} 枠比=1.500`);
  check("ミニマップ: 携帯幅でも枠が横144px以上で読める",
    /cg-minimap[^"]*w-36/.test(app) &&
      /cg-minimap[^"]*aspect-\[3\/2\]/.test(app),
    "cg-minimap の枠寸法を確認");
}

coreRegression();
finish();
