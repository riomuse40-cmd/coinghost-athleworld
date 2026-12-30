// 待ち・無操作・単調区間の計測 (2026-12-30, packet
// main-athletic-fun-wait-idle-2026-12-30, SPEC-2026-12-24.3).
// 登り・周回・探索の代表区間を実キー自動操縦で走らせ、
// 入力トレースから「待ち(接地してほぼ止まっている)」「
// 無操作で運ばれる(動く棚の上でキー押下なし)」「同じ入力
// の単調継続(最長)」を秒で測る。最も悪かったのは周回
// リフトの乗りっぱなし1.7秒(4F・5F、毎周回)で、リフトは
// Shift(ダッシュキー)で漕いで速く上がれる形へ作り替えた:
// 基礎の上昇も1.7→1.25秒、漕ぐたびに勢いが付く。下降は
// 乗っていない間の戻りで待ちではないが1.4→1.0秒。
// 壊した入力(旧1.7秒乗りっぱなしのトレース)が赤になる
// 判定を含む。
//
//   bun sim/main-athletic-fun-wait-idle-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
// 1Fだけ西に集いの広間1400px分ずれる
const OFF = (id: number) =>
  id === 1 ? 1400 : (G.FLOOR_OFF[id] ?? 0);

interface Trace {
  frames: number; wait: number; carried: number;
  mono: number; presses: number; done: boolean;
}
// 入力トレースの集計: 1フレーム分の状態を受け取る
class Meter {
  frames = 0; wait = 0; carried = 0; presses = 0;
  private sig = ""; private run = 0; mono = 0;
  private prevJump = false; private prevDash = false;
  tick(g: any, inp: any) {
    this.frames++;
    const s = `${inp.left ? "L" : ""}${inp.right ? "R" : ""}` +
      `${inp.jump ? "J" : ""}${inp.dash ? "D" : ""}` +
      `${inp.down ? "v" : ""}` || "-";
    this.run = s === this.sig ? this.run + 1 : 1;
    this.sig = s;
    this.mono = Math.max(this.mono, this.run);
    if ((inp.jump && !this.prevJump) ||
        (inp.dash && !this.prevDash)) this.presses++;
    this.prevJump = !!inp.jump; this.prevDash = !!inp.dash;
    if (g.standingMover && !inp.jump && !inp.dash &&
        !inp.left && !inp.right) this.carried++;
    else if (g.grounded && Math.abs(g.vx) < 40 &&
        !g.standingMover) this.wait++;
  }
  out(done: boolean): Trace {
    const f = (n: number) => Math.round(n / 60 * 100) / 100;
    return { frames: this.frames, wait: f(this.wait),
      carried: f(this.carried), mono: f(this.mono),
      presses: this.presses, done };
  }
}
const table: Record<string, Trace> = {};
function report(name: string, t: Trace) {
  table[name] = t;
  console.log(name, JSON.stringify({
    sec: Math.round(t.frames / 60 * 100) / 100,
    wait: t.wait, carriedIdle: t.carried, mono: t.mono,
    presses: t.presses, done: t.done }));
}

// 経由点パイロット(実キーだけ)。座標は階ローカル [cx, h]
function pilot(id: number, techs: string[],
  start: [number, number], route: [number, number][],
  maxSec: number, xBase = 0): Trace {
  const F = FLOOR_Y(id), OX = OFF(id) + xBase;
  const g: any = makeGame(techs);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OX + start[0] - 17; g.py = F - start[1] - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  const cx = () => g.px + 17 - OX;
  const h = () => F - (g.py + 44);
  const m = new Meter();
  let wi = 0, held = false, blocked = 0, done = false;
  let jumpHold = 0;
  for (let i = 0; i < 60 * maxSec; i++) {
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number];
      if (g.grounded && Math.abs(cx() - wp[0]) < 55 &&
          Math.abs(h() - wp[1]) < 60) wi++;
      else break;
    }
    const wp = route[Math.min(wi, route.length - 1)] as
      [number, number];
    if (wi >= route.length - 1 && g.grounded &&
        Math.abs(cx() - wp[0]) < 70 &&
        Math.abs(h() - wp[1]) < 70) { done = true; break; }
    if (g.grounded && wi > 0 && wp[1] > h() + 200) {
      const prev = route[wi - 1] as [number, number];
      if (h() < prev[1] - 170 &&
          Math.abs(cx() - prev[0]) > 240) { wi -= 1; continue; }
      if (wp[1] - h() > 560) { wi -= 1; continue; }
    }
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false, dash = false;
    let left = dx < -10, right = dx > 10;
    if (g.grounded && Math.abs(g.vx) < 30 &&
        Math.abs(dx) > 70) blocked++;
    else blocked = 0;
    if (g.grounded && dh > 40 && Math.abs(dx) < 460)
      jump = true;
    // 面で止まったら跳躍を保持して跳び越える
    // (2026-12-30 探索入口の岩壁。1フレームだけの
    // 跳躍では低く跳んで壁を越えられず、実プレイヤー
    // の押し続けと合わなかった)
    else if (g.grounded && blocked > 18 && jumpHold === 0)
      jumpHold = 18;
    // 壁が見えたら助走のまま跳ぶ (2026-12-30):
    // 実プレイヤーは跳び越え壁を見て手前で跳ぶ。
    // 面に当たって止まってから跳ぶ操縦では入口の
    // 計測が待ちだらけになり実プレイと合わない
    if (g.grounded && jumpHold === 0 && Math.abs(dx) > 70) {
      const dir = Math.sign(dx);
      const wallAhead = (g.scene.solids as any[]).some((s) => {
        if (s.oneWay || s.kind === "block" ||
            s.kind === "barrier") return false;
        const face = dir > 0 ? s.x - (g.px + 34)
          : g.px - (s.x + s.w);
        return face > 30 && face < 130 &&
          s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
      });
      if (wallAhead) jumpHold = 18;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    else if (!g.grounded && !g.gliding && dh > 24 &&
        g.vy > -60 && g.airJumps < g.airJumpMax)
      jump = !held;
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0)
      jump = true;
    // 壁の面へ向けてはダッシュしない (2026-12-30):
    // 壁前で地面ちょうどに着いたままダッシュを連打
    // すると重力が止まり接地判定が立たず、パイロット
    // が壁前で永久に止まった
    const wallNear = (g.scene.solids as any[]).some((s) => {
      if (s.oneWay || s.kind === "block" ||
          s.kind === "barrier") return false;
      const face = dx > 0 ? s.x - (g.px + 34)
        : g.px - (s.x + s.w);
      return face > -10 && face < 220 &&
        s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
    });
    if (!g.grounded && Math.abs(dx) > 320 && dh > -80 &&
        dh < 100 && g.dashCd <= 0 && g.vy > -100 &&
        !wallNear)
      dash = true;
    if (!g.grounded && g.vy > 0 && Math.abs(dx) < 160 &&
        dh <= 0 && dh > -160) {
      left = g.vx > 60; right = g.vx < -60;
    }
    held = jump;
    if (process.env.SIM_TRACE && i % 300 === 0)
      console.error("trace", id, i, Math.round(cx()),
        Math.round(h()), "wi", wi, "vx", Math.round(g.vx),
        "gr", g.grounded);
    const inp = { left, right, jump, dash };
    m.tick(g, inp);
    step(g, inp);
  }
  return m.out(done);
}

// ---- 登り: 1F(二段)・4F(滑空の階)の棚列 ----
report("climb1F", pilot(1, ["double"], [522, 428],
  [[522, 720], [320, 850], [174, 970], [455, 1030]], 60));
report("climb4F", pilot(4, ALL, [89, 620],
  [[89, 880], [69, 1080]], 60));

// ---- 周回: 1F全周(核心回帰と同じ操縦) ----
{
  const g: any = makeGame([]);
  const m = new Meter();
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, done = false;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const inp = { left: dir < 0, right: dir > 0, jump };
    m.tick(g, inp);
    step(g, inp);
    if (g.save.stats.clears > 0) { done = true; break; }
  }
  report("lap1F", m.out(done));
}

// ---- 周回リフト: 4F・5F。乗り込んでから降りるまで ----
// pump=true は Shift を連打して漕ぐ操縦、false は乗りっぱなし
function liftRide(id: number, pump: boolean): Trace {
  const F = FLOOR_Y(id), OX = OFF(id);
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const lift = g.scene.movers.find((mv: any) =>
    !mv.patrol && Math.abs(mv.x0 - OX -
      (id === 4 ? 1390 : 860)) < 4);
  const m = new Meter();
  // リフト下端の地面に立って乗り込む(配置は開始だけ)
  g.px = lift.x0 + lift.w / 2 - 17; g.py = lift.y0 - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let done = false, boarded = false;
  for (let i = 0; i < 60 * 20; i++) {
    if (g.standingMover === lift) boarded = true;
    if (boarded && g.grounded &&
        (lift.p >= 1 || F - (g.py + 44) >=
          (id === 4 ? 730 : 880))) {
      done = true; break;
    }
    // 漕ぎ: Shift を6フレームごとに押す(押下の立ち上がり)
    const dash = pump && boarded && i % 6 < 3;
    const inp = { dash };
    m.tick(g, inp);
    step(g, inp);
  }
  const t = m.out(done);
  (t as any).liftP = lift.p;
  return t;
}
report("lap4F-lift-idle", liftRide(4, false));
report("lap4F-lift-pump", liftRide(4, true));
report("lap5F-lift-idle", liftRide(5, false));
report("lap5F-lift-pump", liftRide(5, true));

// ---- 周回2F渡し雲: 棚450から雲を待って乗り、670棚へ ----
{
  const F = FLOOR_Y(2), OX = OFF(2);
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const ferry = g.scene.movers.find((mv: any) =>
    mv.patrol && Math.abs(mv.x0 - OX - 1100) < 4);
  const m = new Meter();
  g.px = OX + 1200 - 17; g.py = F - 450 - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.districtId = 2;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let done = false, held = false;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    if (g.grounded && h > 640 && cx > 1080 && cx < 1420) {
      done = true; break;
    }
    let jump = false, left = false, right = false;
    const fc = ferry.cx - OX + ferry.w / 2;
    if (g.standingMover === ferry) {
      // 雲の中央に寄り、東端近くで跳んで670棚へ
      if (cx < fc - 20) right = true;
      else if (cx > fc + 20) left = true;
      if (fc > 1210) jump = !held;
    } else if (g.grounded && h < 520) {
      // 450棚の上で雲が下へ来るのを待つ。雲の上面は565
      if (fc > 1120 && fc < 1280) jump = !held;
      else if (cx < 1180) right = true;
      else if (cx > 1220) left = true;
    } else if (!g.grounded && g.vy > 60 &&
        g.airJumps < g.airJumpMax && h < 600) {
      jump = !held;
    }
    held = jump;
    const inp = { left, right, jump };
    m.tick(g, inp);
    step(g, inp);
  }
  report("lap2F-ferry", m.out(done));
}

// ---- 探索: 1F入口トンネル東進と区間2分岐棚列、地面帰還 ----
report("explore1F-entrance", pilot(1, ALL, [100, 0],
  [[2600, 0]], 60, 1960));
{
  const sec = G.exploreSectionsOf(1)[1];
  const route = sec.branch.map((s: any) =>
    [s[0] + s[2] / 2, s[1]] as [number, number]);
  report("explore1F-branch2", pilot(1, ALL,
    [sec.x0 + 840, 0], route, 90, 1960));
}
report("explore1F-ground-return", pilot(1, ALL, [8000, 0],
  [[5600, 0]], 90, 1960));

// ---- 判定 ----
const t = table;
check("登り1Fが実キーで登れる", t["climb1F"]?.done === true,
  JSON.stringify(t["climb1F"]));
check("登り4Fが実キーで登れる", t["climb4F"]?.done === true,
  JSON.stringify(t["climb4F"]));
check("登りに動く棚の無操作区間がない",
  (t["climb1F"]?.carried ?? 9) === 0 &&
  (t["climb4F"]?.carried ?? 9) === 0,
  `1F=${t["climb1F"]?.carried} 4F=${t["climb4F"]?.carried}`);
check("周回1Fが完走する", t["lap1F"]?.done === true,
  JSON.stringify(t["lap1F"]));
// リフト: 乗りっぱなしでも旧1.7秒より短く、漕げばさらに
// 短い。無操作で運ばれる時間も旧値未満に固定する
const liftOk = (idle: Trace, pump: Trace) =>
  idle.done && pump.done &&
  idle.frames / 60 <= 1.45 && pump.frames / 60 <= 0.95 &&
  pump.frames < idle.frames && pump.presses >= 3;
check("4Fリフト: 乗りっぱなし短縮+漕ぎでさらに短縮",
  liftOk(t["lap4F-lift-idle"] as Trace,
    t["lap4F-lift-pump"] as Trace),
  `idle=${(t["lap4F-lift-idle"]?.frames ?? 0) / 60}s ` +
  `pump=${(t["lap4F-lift-pump"]?.frames ?? 0) / 60}s`);
check("5Fリフト: 乗りっぱなし短縮+漕ぎでさらに短縮",
  liftOk(t["lap5F-lift-idle"] as Trace,
    t["lap5F-lift-pump"] as Trace),
  `idle=${(t["lap5F-lift-idle"]?.frames ?? 0) / 60}s ` +
  `pump=${(t["lap5F-lift-pump"]?.frames ?? 0) / 60}s`);
// 壊した入力: 旧1.7秒乗りっぱなし(102フレーム)は不合格
check("壊した入力: 旧リフト1.7秒は赤",
  !liftOk({ frames: 102, wait: 0, carried: 1.7, mono: 1.7,
    presses: 0, done: true },
    { frames: 102, wait: 0, carried: 1.7, mono: 1.7,
      presses: 0, done: true }));
check("2F渡し雲を待って渡れる", t["lap2F-ferry"]?.done === true,
  JSON.stringify(t["lap2F-ferry"]));
check("探索入口を歩き通せる",
  t["explore1F-entrance"]?.done === true,
  JSON.stringify(t["explore1F-entrance"]));
check("探索分岐棚列を登れる",
  t["explore1F-branch2"]?.done === true,
  JSON.stringify(t["explore1F-branch2"]));
check("探索の地面帰還を歩ける",
  t["explore1F-ground-return"]?.done === true,
  JSON.stringify(t["explore1F-ground-return"]));
check("探索に動く棚の無操作区間がない",
  (t["explore1F-branch2"]?.carried ?? 9) === 0 &&
  (t["explore1F-ground-return"]?.carried ?? 9) === 0, "");
coreRegression();
finish();
