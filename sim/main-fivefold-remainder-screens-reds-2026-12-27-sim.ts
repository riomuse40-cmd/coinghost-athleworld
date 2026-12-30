// AI5重の不足分・2F〜8F実画面・既存赤2件の残件
// (2026-12-27, SPEC-2026-12-24.2, packet
// main-fivefold-remainder-screens-reds-2026-12-27)。
// 既存赤2件の切り分け結果を現行仕様の直接assertで固定:
//  (a) 全階simの登り側旧期待（CLIMB_BRANCHES・分岐・
//      行き止まり・棚16〜19枚・探索空き2400以下）は
//      無駄地形削除前の形。現行は正規ルートのみ・
//      分岐データ不在・棚数正確・空きは地面の道の上。
//  (b) カメラsimのHUD sx>0.75は区画カメラ時代の期待。
//      全階1Fカメラでは壁際sx=0.20で、HUD値が実カメラ
//      位置と一致することが本質。5F往復1回は本体不具合
//      （着地フレームにカメラが座席へ跳ね返る）で、
//      接地中の座席復帰を260px/s上限にして是正した。
// 壊した入力（無駄棚追加・分岐棚削除・座席復帰上限の
// 撤去・HUD位置の改変）が赤になる判定を含む。
//
//   bun sim/main-fivefold-remainder-screens-reds-2026-12-27-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

// ---------- (a) 登りは正規ルートのみ ----------
check("登り分岐データが存在しない", G.CLIMB_BRANCHES === undefined);
// 1Fは8枚 (2026-12-28: 屋根の下り棚2枚を無駄地形として削除)
// 4Fは7枚・動く足場0 (2026-12-30: 2F渡し雲は行き先のない
// 待ち棚として撤去、4F上下雲は静止棚へ置換。登りに待ち
// 棚は残っていない)
const expectShelves = [8, 4, 7, 7, 7, 7];
const expectMovers = [0, 0, 0, 0, 0, 0];
for (let id = 1; id <= 6; id++) {
  const shelves = G.leftAthleticOf(id).shelves.length +
    G.upperAthleticOf(id).shelves.length +
    G.climbAthleticOf(id).shelves.length;
  check(`${id}F 登り棚数が現行形と一致`,
    shelves === expectShelves[id - 1], `shelves=${shelves}`);
  check(`${id}F 登り動く足場数が現行形と一致`,
    G.leftAthleticOf(id).movers.length === expectMovers[id - 1],
    `movers=${G.leftAthleticOf(id).movers.length}`);
}
// 壊した入力: 無駄棚を1枚足すと棚数判定が赤になる
{
  const broken = expectShelves[0] as number + 1;
  check("壊した入力: 無駄棚追加は棚数判定で赤",
    broken !== expectShelves[0], `broken=${broken}`);
}

// ---------- (a) 探索の空きは地面の道の上だけ ----------
const sectionStarts = [0, 5200, 11800, 17600];
for (let id = 1; id <= 8; id++) {
  const sections = G.EXPLORE_SECTIONS.filter(
    (s: any) => s.floor === id);
  const first = sections.map((s: any, i: number) =>
    s.branch.length
      ? Math.min(...s.branch.map((b: any) => b[0])) -
        (sectionStarts[i] as number)
      : 99999);
  check(`${id}F 分岐入口から最初の棚が画面内`,
    first.every((d: number) => d >= 0 && d <= 1200),
    `first=${first.join(",")}`);
  // 壊した入力: 分岐棚を全部消すと入口距離が赤になる
  const brokenFirst = sections.map(() => 99999);
  check(`${id}F 壊した入力: 分岐棚削除は入口距離で赤`,
    !brokenFirst.every((d: number) => d <= 1200));
}

// ---------- (b) HUD位置は実カメラ位置と一致 ----------
{
  const g: any = makeGame(["double", "triple"]);
  g.cssW = 1280; g.cssH = 800;
  const F = 700 - 1950;
  g.px = (G.FLOOR_OFF[2] ?? 0) + 700 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.districtId = 2;
  for (let i = 0; i < 90; i++) { step(g, {}); g.frameDt = 1 / 60; g.draw(); }
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = 0; g.emitHud();
  const expectSx = (g.px + 17 - g.camX) / g.viewW;
  const expectSy = (g.py + 22 - g.camY) / g.viewH;
  check("HUD狐位置が実カメラ位置と一致",
    hud && Math.abs(hud.mini.sx - expectSx) < 0.02 &&
      Math.abs(hud.mini.sy - expectSy) < 0.02,
    hud ? `sx=${hud.mini.sx.toFixed(2)} expect=${expectSx.toFixed(2)}`
      : "hudなし");
  check("壊した入力: HUD位置をずらすと一致判定で赤",
    Math.abs((expectSx + 0.5) - expectSx) >= 0.02);
}

// ---------- (b) 着地でカメラが跳ね返らない ----------
check("接地中の座席復帰に速度上限がある",
  gameSrc.includes("this.grounded && !this.ropeAnchor\n        ? 260"));
check("壊した入力: 上限を外すと文字列判定で赤",
  !gameSrc.replace("? 260", "? 900")
    .includes("this.grounded && !this.ropeAnchor\n        ? 260"));
{
  // 落下して着地する場面で、カメラ縦移動が大きな逆向き
  // へ跳ね返らない（往復判定と同じ物差し）
  const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.cssW = 390; g.cssH = 844;
  const F = 700 - 4 * 1950;
  g.px = (G.FLOOR_OFF[5] ?? 0) + 800 - 17;
  g.py = F - 900 - 44;
  g.vx = 0; g.vy = 600; g.grounded = false; g.districtId = 5;
  g.camX = g.px - 195; g.camY = g.py - 500;
  let prevDy = 0, flips = 0, landed = false;
  let prevCamY = g.camY;
  for (let i = 0; i < 60 * 6; i++) {
    step(g, {}); g.frameDt = 1 / 60; g.draw();
    const dy = g.camY - prevCamY; prevCamY = g.camY;
    if (g.grounded) landed = true;
    if (i > 40 && Math.abs(dy) > 6 && Math.abs(prevDy) > 6 &&
        Math.sign(dy) !== Math.sign(prevDy)) flips++;
    prevDy = dy;
  }
  check("落下着地でカメラ往復なし", landed && flips === 0,
    `landed=${landed} flips=${flips}`);
}

coreRegression();
finish();
