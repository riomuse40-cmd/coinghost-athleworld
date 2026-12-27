// 正規ルート以外の足場・壁内空洞・埋没物・階ごとの
// カメラ差 (2026-12-27, SPEC-2026-12-24.2, packet
// main-route-only-platforms-2026-12-27)。
//
// 配置データを直接検査する: 全階 (1F〜6F) の棚に
// 用途 (登り/探索/報酬/帰り道/施設/課程) が付いて
// いること、壁・床内部に埋まったコイン・品・報酬・
// 足場・移動棚が0件、重なって二重になった棚が0件、
// 壁に見せかけて中へ入れる空洞 (偽壁) が0件、
// カメラ定数が全階で1階と一致すること (差0)、
// 登り区画と探索区画のカメラが混ざらないことを
// 直接assertする。
//
// 是正前実測 (2026-12-27 初回実行): 用途なし棚
// 全件、埋没キャッシュ6件、床スラブ内棚26件、
// 移動棚の床内到達8件、重複棚4件、偽壁24件
// (1F〜6F)、カメラ定数の共通定義なし、登り東棚
// と探索高棚で区画が全幅に開いていた。
//
//   bun sim/main-route-only-platforms-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
// 棚の帰属階: 棚の上面から登ってきた階。登り棚は
// 上の階の床スラブの高さまで届くので、上面の属する
// 帯ではなく「その棚へ登る階」で数える。
const shelfFloor = (s: any) => {
  // 棚の下面が属する1950px帯の階。登り棚は上の階の
  // 床スラブの高さまで届くが、登ってきた階に数える。
  // 決闘場・試し跳びの庭 (1Fより下) は0。
  const id = Math.floor((700 - (s.y + s.h)) / 1950) + 1;
  return id < 1 ? 0 : Math.min(8, id);
};
const isShelf = (s: any) => s.h <= 30 &&
  (s.kind === "platform" || s.kind === "cloud" ||
   s.kind === "ice");
const overlap = (a: any, b: any) => ({
  ox: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
  oy: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y),
});

const g: any = makeGame(
  ["double", "triple", "dash", "glide", "rope"]);
const sc = g.scene;

// ---- 足場の用途と総数 (階ごと) ----
const PURPOSES = ["登り", "探索", "報酬", "帰り道",
  "施設", "課程"];
let totalShelves = 0, routeless = 0;
for (let id = 1; id <= 6; id++) {
  const shelves = sc.solids.filter(
    (s: any) => isShelf(s) && shelfFloor(s) === id);
  const byPurpose: Record<string, number> = {};
  let noRoute = 0;
  for (const s of shelves) {
    if (PURPOSES.includes(s.route))
      byPurpose[s.route] = (byPurpose[s.route] ?? 0) + 1;
    else noRoute++;
  }
  totalShelves += shelves.length;
  routeless += noRoute;
  console.log(`floor ${id} shelves=${shelves.length}`,
    JSON.stringify(byPurpose), `用途なし=${noRoute}`);
  check(`${id}F 棚すべてに用途`, noRoute === 0,
    `棚${shelves.length} 用途なし${noRoute}`);
}
check("正規ルート外足場0件", routeless === 0,
  `全階棚${totalShelves} 用途なし${routeless}`);

// ---- 埋没物: コイン・品・報酬・台座が壁・床の中 ----
const items = [
  ...sc.caches.map((c: any) => ({ ...c, what: "隠しコイン" })),
  ...sc.shards.map((c: any) => ({ ...c, what: "星のかけら" })),
  ...sc.rewards.map((c: any) => ({ ...c, what: "探索報酬" })),
  ...sc.pedestals.map((c: any) => ({ ...c, what: "武器の台座" })),
];
let buried = 0;
for (const it of items)
  for (const s of sc.solids)
    if (it.x > s.x && it.x < s.x + s.w &&
        it.y > s.y && it.y < s.y + s.h) {
      buried++;
      console.log(`埋没 ${it.what} ${it.id} (${it.x},${it.y})` +
        ` in ${s.kind}(${s.x},${s.y},${s.w}x${s.h})`);
    }
check("埋没したコイン・品・報酬0件", buried === 0,
  `物件${items.length} 埋没${buried}`);

// ---- 床スラブ内部の棚・移動棚 ----
let shelfInGround = 0;
for (const a of sc.solids) {
  if (!isShelf(a) || shelfFloor(a) < 1 || shelfFloor(a) > 6) continue;
  for (const b of sc.solids) {
    if (b.kind !== "ground") continue;
    const { ox, oy } = overlap(a, b);
    if (ox > 2 && oy > 2) {
      shelfInGround++;
      console.log(`床内棚 ${a.kind}(${a.x},${a.y},${a.w})` +
        ` ground(${b.x},${b.y}) ox=${ox}`);
    }
  }
}
check("床内部の足場0件", shelfInGround === 0,
  `床内棚${shelfInGround}`);
let moverInGround = 0;
for (const a of sc.movers) {
  if (a.arena) continue;
  for (const t of [0, 1]) {
    const r = { x: a.x0 + a.dx * t, y: a.y0 + a.dy * t,
      w: a.w, h: 20 };
    if (shelfFloor(r) < 1 || shelfFloor(r) > 6) continue;
    for (const b of sc.solids) {
      if (b.kind !== "ground") continue;
      const { ox, oy } = overlap(r, b);
      if (ox > 2 && oy > 2) moverInGround++;
    }
  }
}
check("床内部へ入る移動棚0件", moverInGround === 0,
  `床内到達${moverInGround}`);

// ---- 重なって二重になった棚 ----
let dup = 0;
const mainShelves = sc.solids.filter(
  (s: any) => isShelf(s) && shelfFloor(s) >= 1 && shelfFloor(s) <= 6);
for (let i = 0; i < mainShelves.length; i++)
  for (let j = i + 1; j < mainShelves.length; j++) {
    const a = mainShelves[i], b = mainShelves[j];
    const { ox, oy } = overlap(a, b);
    if (ox > 10 && oy > 4) {
      dup++;
      console.log(`重複棚 ${a.kind}(${a.x},${a.y},${a.w}) x ` +
        `${b.kind}(${b.x},${b.y},${b.w}) ox=${ox} oy=${oy}`);
    }
  }
check("重複した棚0件", dup === 0, `重複${dup}`);

// ---- 壁内空洞: 壁に見せかけて中へ入れる偽壁 ----
const fakeMain = sc.fakeWalls.filter((f: any) => {
  for (let id = 1; id <= 6; id++)
    if (f.y + f.h > FLOOR_Y(id) - 1950 &&
        f.y + f.h <= FLOOR_Y(id) + 10) return true;
  return false;
});
check("壁内空洞0件 (偽壁なし)", fakeMain.length === 0,
  `偽壁${fakeMain.length} 全体${sc.fakeWalls.length}`);

// ---- カメラ定数: 全階で1階と一致 (差0) ----
const camParams = (id: number) =>
  typeof G.cameraParamsForFloor === "function"
    ? G.cameraParamsForFloor(id) : null;
const base = camParams(1);
check("カメラ定数の共通定義", !!base,
  base ? JSON.stringify(base) : "cameraParamsForFloorなし");
let camDiff = 0;
for (let id = 2; id <= 6; id++) {
  const p = camParams(id);
  if (!p || !base) { camDiff++; continue; }
  for (const k of Object.keys(base))
    if (p[k] !== base[k]) {
      camDiff++;
      console.log(`カメラ差 ${id}F ${k}: ${p[k]} != 1F ${base[k]}`);
    }
}
check("全階カメラ定数が1階と一致 (差0)", camDiff === 0,
  `差${camDiff}`);
// 倍率そのものも階で変わらない (窓幅ごとの見える幅)
for (const [w, h] of [[390, 844], [760, 800],
    [1280, 800], [1920, 1080]] as const) {
  const s = G.cameraViewScale(w, h);
  check(`見える幅 ${w}x${h}`,
    Math.abs(w / s - (w === 390 ? 680 : 1240)) < 2 ||
    h / s <= 1550,
    `scale=${s.toFixed(3)} 見える幅${Math.round(w / s)}`);
}

// ---- 区画: 登りと探索のカメラが混ざらない ----
const boundsAt = (id: number, localX: number, h: number) => {
  const F = FLOOR_Y(id);
  const b = G.cameraCompartmentBounds({
    districtId: id, px: OFF(id) + localX - 17,
    py: F - h - 44, inArena: false, inPractice: false,
    viewW: 1240,
  });
  return { x0: b.x0 - OFF(id), x1: b.x1 - OFF(id),
    sealL: b.sealL, sealR: b.sealR,
    yTop: F - b.y0, yBot: b.y1 - F };
};
for (let id = 1; id <= 6; id++) {
  const climb = boundsAt(id, 1500, 1200);
  check(`${id}F 登り区画は探索へ開かない`,
    climb.x1 <= 1750 && climb.sealR,
    `x1=${climb.x1} sealR=${climb.sealR}`);
  const look = boundsAt(id, 24180, 1080);
  check(`${id}F 探索高棚区画は登りへ開かない`,
    look.x0 >= 1616 && look.sealL,
    `x0=${look.x0} sealL=${look.sealL}`);
  const hall = boundsAt(id, 1000, 0);
  check(`${id}F 結界内区画が1階と同じ`,
    hall.x0 === 736 && hall.x1 === 1638 &&
    hall.yTop === 1520 && hall.yBot === 330,
    JSON.stringify(hall));
}

// ---- 登り報酬が正規ルートの棚・柱の上で取れる ----
for (let id = 1; id <= 6; id++) {
  const cache = sc.caches.find(
    (c: any) => c.id === `climb-branch-c${id}`);
  const F = FLOOR_Y(id);
  const shelf = sc.solids.find((s: any) =>
    (isShelf(s) || (s.kind === "brick" && s.h > 100)) &&
    cache && cache.x >= s.x && cache.x <= s.x + s.w &&
    Math.abs(s.y - (cache.y + 38)) < 2);
  check(`${id}F 登り報酬が正規ルートの棚・柱の上`,
    !!cache && !!shelf && cache.y > F - 1610,
    cache ? `cache h=${F - cache.y} shelf=${!!shelf}` : "なし");
}

// ---- 探索報酬・台座が残っている ----
check("探索報酬40件・台座6件が残る",
  sc.rewards.length === 40 && sc.pedestals.length === 6,
  `報酬${sc.rewards.length} 台座${sc.pedestals.length}`);

// ---- 撮影用一時コード残存なし ----
const src = fs.readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
check("撮影用一時コード残存0件",
  !/__shot|shotMode|撮影用一時/.test(src), "game.ts検査");

// ---- 核心後退なし ----
coreRegression();
finish();
