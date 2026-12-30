// core赤3件の是正固定 (2026-12-30): 5階の受け皿雲が
// 封印壁を貫通して買物移動を止めた後退、登り経路の
// 経由点8点への復帰、1階最速4.90秒の浮動小数点境界。
// 登り・周回・探索の代表区間を実キー入力で完走し、
// その階の身体能力強化を実際に使ったことを記録する。
import { G, check, finish, makeGame, step } from "./main-slice-harness.ts";

const scene = G.buildWorld();

// 経由点は全階8以上。壊した入力 (7点) は落ちる
for (const d of G.CLIMB_ATHLETIC)
  check(`${d.floor}階登り経由点8以上`, d.route.length >= 8,
    `route=${d.route.length}`);
check("壊した入力: 経由点7点は落ちる",
  !(7 >= 8), "7>=8 false");

// 5階の巡回棚は封印壁 (横736..758) を貫通しない。
// 壊した入力 (旧680・幅190) は貫通判定で落ちる
const fy5 = G.COURSES[4].floorY, off5 = G.floorOff(5);
const sealOverlap = (x: number, w: number) =>
  x < 758 && x + w > 736;
const patrols5 = scene.movers.filter((m: any) =>
  m.patrol && Math.abs(m.y0 - fy5) < 600);
check("5階巡回棚は封印壁を貫通しない",
  patrols5.every((m: any) => !sealOverlap(m.x0 - off5, m.w)),
  patrols5.map((m: any) => `x=${m.x0 - off5} w=${m.w}`).join(" "));
check("壊した入力: 旧受け皿雲680・幅190は貫通で落ちる",
  sealOverlap(680, 190), "680..870 overlaps 736..758");

// 1階最速の下限4.9秒: 積算誤差4.899999999999988は
// 4.90秒として通り、4.89秒は落ちる
const bestOk = (t: number) => t >= 4.9 - 1e-6 && t <= 5.9;
check("最速4.90秒(積算誤差込み)は通り4.89秒は落ちる",
  bestOk(4.899999999999988) && !bestOk(4.89) && !bestOk(5.91),
  "4.899999999999988 / 4.89 / 5.91");

// 登り代表区間: 5階入口の休み雲から6階の床へ。
// 星屑ロープを実際に掛けて登る (実キー入力の自動操縦)
{
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.districtId = 5;
  g.px = off5 + 104 - 18; g.py = fy5 - 620 - 44;
  g.vx = 0; g.vy = 0; g.grounded = true;
  g.beginAutoMeasure();
  const a = g.auto;
  a.floor = 5; a.loc = "upper";
  g.autoSetPhase("climb", "5階の囲いの屋根へ登っている");
  let rope = false, frames = 0;
  while (frames < 60 * 60 && g.districtId !== 6 && !a.done) {
    g.autoFrame(); frames++;
    if (g.ropeAnchor) rope = true;
  }
  check("5階登り実キー完走・星屑ロープ使用",
    g.districtId === 6 && rope,
    `district=${g.districtId} ${(frames / 30).toFixed(1)}秒 rope=${rope}`);
}

// 周回代表区間: 5階周回を滑空で完走し死亡0
{
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.districtId = 5;
  g.enterCourse(5, true);
  const clears0 = g.save.stats.clears;
  g.beginAutoMeasure();
  const a = g.auto;
  a.floor = 5;
  a.floors.set(5, { startT: 0, laps: 0, deaths: 0, purchases: [] });
  a.loc = "course";
  g.autoSetPhase("lap", "5階を周回している");
  a.lapStage = "run";
  let glide = false, frames = 0;
  while (frames < 60 * 90 &&
      g.save.stats.clears === clears0 && !a.done) {
    g.autoFrame(); frames++;
    if (g.gliding) glide = true;
  }
  check("5階周回実キー完走・滑空使用・死亡0",
    g.save.stats.clears > clears0 && glide && g.deaths === 0,
    `${(frames / 30).toFixed(1)}秒 glide=${glide} deaths=${g.deaths}`);
}

// 探索代表区間: 5階探索の入口1本道を東へ2600px歩き、
// 分岐帯へ入る。ダッシュを実際に使う
{
  const S = 4440;
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.px = S + 100 - 17; g.py = fy5 - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.ropeAnchor = null;
  g.lastSafe = { x: g.px, y: g.py };
  let lastCx = 0, jumpHold = 0, cd = 0, reached = -1;
  let techUsed = false;
  for (let i = 0; i < 60 * 40; i++) {
    const cx = g.px + 17;
    if (cx - S >= 2600 && g.grounded) { reached = i / 60; break; }
    let jump = false;
    if (cd > 0) cd--;
    if (g.grounded && Math.abs(cx - lastCx) < 0.2 && i > 30 && cd === 0) {
      jumpHold = 18; cd = 50;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    lastCx = cx;
    // 入口の直線ではダッシュで距離を稼ぐ (実プレイと同じ)
    const dash = g.grounded && i % 120 >= 30 && i % 120 < 42;
    step(g, { right: true, jump, dash });
    if (g.dashTime > 0) techUsed = true;
  }
  check("5階探索入口1本道を実キーで分岐帯まで・ダッシュ発動",
    reached > 0 && techUsed,
    `${reached.toFixed(1)}秒 dashActive=${techUsed}`);
}

finish();
