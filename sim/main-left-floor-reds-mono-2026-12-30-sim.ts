// left-athletic・floor-variety既存赤の解消と単調再計測
// (2026-12-30, packet main-left-floor-reds-mono-2026-12-30,
// SPEC-2026-12-24.3)。
// 赤の切り分け: left-athletic 5FロープはF攻撃/Qロープ
// 分離でsimのattack押下がロープに届かなくなった旧期待
// (最大h821で停滞)、floor-varietyは5F張り出し厚48px化と
// 6F休み雲ばね再設置への未追随。どちらも本体の後退では
// なく、条件緩和なしに同強度の直接条件へ置換した
// (各sim内に壊した入力の赤を併記)。
// 単調再計測で次に悪い強制区間は探索幹道の地面帰還
// (同入力継続1.37秒、岩650px間隔)だったため、区間2〜4の
// 幹道跳び越え岩を520px間隔へ密化した。このsimは実キー
// 自動操縦で地面帰還の単調が短くなったことを固定する。
// 壊した入力: 旧1.37秒・旧650px間隔は赤。
//
//   bun sim/main-left-floor-reds-mono-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];

// 幹道の岩間隔: 区間2〜4 (index>=1) は450px間隔前後
{
  let maxGap = 0, count = 0;
  for (let id = 1; id <= 8; id++) {
    for (const sec of G.exploreSectionsOf(id)) {
      if (sec.index < 1) continue;
      const xs = sec.hurdles.map((h: any) => h[0])
        .sort((a: number, b: number) => a - b);
      count += xs.length;
      for (let k = 1; k < xs.length; k++)
        maxGap = Math.max(maxGap, xs[k] - xs[k - 1]);
    }
  }
  const gapOk = (gap: number) => gap <= 580;
  console.log("trunk-hurdles", JSON.stringify({ count, maxGap }));
  check("幹道の跳び越え岩の最大間隔が580px以下",
    gapOk(maxGap), `maxGap=${maxGap}px count=${count}`);
  check("壊した入力: 旧650px間隔は赤", !gapOk(650));
}

// 地面帰還: 1F探索 cx8000→5600 (wait-idle simと同じ
// 区間・同じ経由点パイロットで再計測する)
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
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


const ret = pilot(1, ALL, [8000, 0], [[5600, 0]], 90, 1960);
console.log("explore1F-ground-return", JSON.stringify(ret));
const monoOk = (mono: number) => mono <= 1.15;
check("探索の地面帰還を歩ける", ret.done, JSON.stringify(ret));
check("地面帰還の同入力継続が旧1.37秒から短くなった",
  monoOk(ret.mono) && ret.mono < 1.37,
  `mono=${ret.mono}s (旧1.37s)`);
check("壊した入力: 旧単調1.37秒は赤", !monoOk(1.37));
coreRegression();
finish();
