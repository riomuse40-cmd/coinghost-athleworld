// 全アスレ作り直し (2026-12-30 user): スタート直後に
// 死ぬ要素がないこと、周回中の棘・落下が死亡にならず
// 直前の安全な足場へ戻ること、各周回コースに移動棚・
// バネの拍があること、技ゲートの壁・棘床が残っている
// ことを実入力と数値で固定する。壊した入力（棘へ落とす、
// 床下へ落とす）は死亡0のまま足場へ戻らなければ赤。
import { G, check, finish, makeGame, step } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const off = (id: number) => G.floorOff ? G.floorOff(id) : 0;

// コースごとの拍: 移動棚とバネの数（コース範囲内）
for (const c of G.COURSES) {
  const cs0 = scene.courseStarts.find((s: any) => s.courseId === c.id);
  const x0 = cs0.startX - 60, x1 = cs0.startX + 900;
  const movers = scene.movers.filter((m: any) =>
    m.x0 >= x0 && m.x0 <= x1 && Math.abs(m.y0 - c.floorY) < 1100).length;
  const springs = scene.springs.filter((s: any) =>
    s.x >= x0 && s.x <= x1 && Math.abs(s.y - c.floorY) < 1100).length;
  check(`${c.id}階周回: 移動棚・バネの拍がある`,
    movers + springs >= 2, `movers=${movers} springs=${springs}`);
  // スタート直後の安全: 門から150px以内に棘がない
  const cs = scene.courseStarts.find((s: any) => s.courseId === c.id);
  const near = scene.spikes.filter((sp: any) =>
    sp.x + sp.w > cs.startX && sp.x < cs.startX + 150 &&
    Math.abs(sp.y - (c.floorY - 26)) < 60).length;
  check(`${c.id}階周回: スタート直後150pxに棘なし`,
    near === 0, `startX=${cs.startX} nearSpikes=${near}`);
}

// 棘へ落としても死なない（4階ダッシュ棘床、実入力）
{
  const g = makeGame(["double", "triple", "dash"]);
  const c = G.COURSES[3];
  g.enterCourse(4, true);
  // 安全な足場を記録させる: 門の西で接地
  g.px = off(4) + 860; g.py = c.floorY - 44; g.vx = 0; g.vy = 0;
  g.grounded = true;
  step(g, {});
  const safeX = g.lastSafe.x;
  // 棘床の真上へ落とす
  g.px = off(4) + 1100; g.py = c.floorY - 60; g.vy = 300;
  g.grounded = false; g.invuln = 0;
  for (let i = 0; i < 30; i++) step(g, {});
  check("周回の棘: 死亡せず足場へ戻る",
    g.deaths === 0 && Math.abs(g.px - safeX) < 80 &&
    g.activeCourseId === 4,
    `deaths=${g.deaths} px=${Math.round(g.px)} safeX=${Math.round(safeX)} course=${g.activeCourseId}`);
  // 床下へ落としても死なない
  g.py = c.floorY + 500; g.vy = 400; g.grounded = false;
  step(g, {});
  check("周回の落下: 死亡せず足場へ戻る",
    g.deaths === 0 && g.py < c.floorY,
    `deaths=${g.deaths} py=${Math.round(g.py)} floorY=${c.floorY}`);
}

// 技ゲートが残っている: 2階300壁・3階450壁・4階棘床
{
  const solids = scene.solids;
  const has = (id: number, x: number, h: number) => solids.some((s: any) =>
    Math.abs(s.x - (off(id) + x)) < 2 && s.h === h);
  check("技ゲート維持: 2階二段壁・3階三段壁",
    has(2, 1380, 300) && has(3, 1380, 450), "walls");
  const bed = scene.spikes.some((sp: any) =>
    Math.abs(sp.x - (off(4) + 980)) < 2 && sp.w === 360);
  check("技ゲート維持: 4階ダッシュ棘床（東へ寄せた位置）",
    bed, "spike bed");
}

// 登り: 中間棚の拍が各階にあり、経路が門の先で増えている
for (const d of G.CLIMB_ATHLETIC) {
  check(`${d.floor}階登り: 中間棚と経路の拍`,
    d.shelves.length >= 2 && d.route.length >= 7,
    `shelves=${d.shelves.length} route=${d.route.length}`);
}
// 探索: 各階に分岐バネと往復棚、入口1本道に棘なし
for (const c of G.COURSES) {
  const S = off(c.id) + 1700;
  const springs = scene.springs.filter((s: any) =>
    s.x > S && Math.abs(s.y - c.floorY) < 60).length;
  const movers = scene.movers.filter((m: any) =>
    m.x0 > S && Math.abs(m.y0 - c.floorY) < 1200).length;
  check(`${c.id}階探索: 分岐バネと往復棚の拍`,
    springs >= 4 && movers >= 3,
    `springs=${springs} movers=${movers}`);
  const near = scene.spikes.filter((sp: any) =>
    sp.x > S && sp.x < S + 900 &&
    Math.abs(sp.y - (c.floorY - 26)) < 60).length;
  check(`${c.id}階探索: 入口1本道900pxに棘なし`,
    near === 0, `nearSpikes=${near}`);
}

finish();
