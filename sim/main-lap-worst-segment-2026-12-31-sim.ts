// 周回アスレ全階の単調・待ち再計測と最悪区間の作り替え
// (2026-12-31, packet main-lap-worst-segment-2026-12-31,
// SPEC-2026-12-24.3)。実キー操縦で階ごとの代表区間
// (入口の平地・技の門・帰り道の動く棚) の同入力継続
// (mono)・接地待ち (wait)・無操作で運ばれる時間
// (carried) を測る。最悪は5Fリフト乗りっぱなし
// carried1.13秒・4F1.08秒、次が7F入口からバネまでの
// 平地 mono1.02秒だった。作り替え:
//  (1) リフト基礎上昇1.25→0.9秒、漕ぎ0.16→0.22、
//      乗り込んだ最初の1回だけ漕ぎ方を知らせる
//  (2) 7F入口からバネまでの平地に跳び越え壁1つ
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎
// 27枚・影狐55%不変、clearBase表で固定)。
// 壊した入力 (旧数値・跳ばず押しっぱなし) が赤になる
// 判定を含む。
//
//   bun sim/main-lap-worst-segment-2026-12-31-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FY = (id: number) => 700 - (id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  id === 1 ? 1400 : (G.FLOOR_OFF[id] ?? 0);
const CX = (g: any, id: number) => g.px + 17 - OFF(id);
const H = (g: any, id: number) => FY(id) - (g.py + 44);

interface Trace {
  sec: number; wait: number; carried: number;
  mono: number; presses: number; done: boolean;
}
class Meter {
  frames = 0; wait = 0; carried = 0; presses = 0; mono = 0;
  private sig = ""; private run = 0;
  private pj = false; private pd = false;
  tick(g: any, inp: any) {
    this.frames++;
    const s = `${inp.left ? "L" : ""}${inp.right ? "R" : ""}` +
      `${inp.jump ? "J" : ""}${inp.dash ? "D" : ""}` +
      `${inp.down ? "v" : ""}${inp.rope ? "Q" : ""}` || "-";
    this.run = s === this.sig ? this.run + 1 : 1;
    this.sig = s;
    this.mono = Math.max(this.mono, this.run);
    if ((inp.jump && !this.pj) || (inp.dash && !this.pd))
      this.presses++;
    this.pj = !!inp.jump; this.pd = !!inp.dash;
    if (g.standingMover && !inp.jump && !inp.dash &&
        !inp.left && !inp.right) this.carried++;
    else if (g.grounded && Math.abs(g.vx) < 40 &&
        !g.standingMover) this.wait++;
  }
  out(done: boolean): Trace {
    const f = (n: number) => Math.round(n / 60 * 100) / 100;
    return { sec: f(this.frames), wait: f(this.wait),
      carried: f(this.carried), mono: f(this.mono),
      presses: this.presses, done };
  }
}
function place(g: any, id: number, cx: number, h: number) {
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OFF(id) + cx - 17; g.py = FY(id) - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
}
const table: Record<string, Trace> = {};
function report(name: string, t: Trace) {
  table[name] = t;
  console.log(name, JSON.stringify(t));
}

// 入口の平地: 門790から技の門・バネ・リフトまで。
// 跳び越え壁は見て跳ぶ (人の手)。4Fは棘床を跳躍+
// ダッシュで渡る
function runway(id: number, techs: string[], endX: number,
  dashAt = -1, jumpWalls = true): Trace {
  const g: any = makeGame(techs);
  place(g, id, 790, 0);
  const m = new Meter();
  let done = false, jh = 0, dashed = false;
  for (let i = 0; i < 60 * 15; i++) {
    const cx = CX(g, id);
    if (cx >= endX) { done = true; break; }
    if (jumpWalls && g.grounded && jh === 0) {
      const wall = (g.scene.solids as any[]).some((s: any) => {
        if (s.oneWay) return false;
        const face = s.x - (g.px + 34);
        return face > 55 && face < 115 &&
          s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10 &&
          s.h < 200;
      });
      if (wall) jh = 18;
      if (Math.abs(g.vx) < 25 && cx > 820) jh = 18;
    }
    const dash = dashAt > 0 && !dashed && cx >= dashAt;
    if (dash) dashed = true;
    const jump = jh > 0 || dash;
    if (jh > 0) jh--;
    const inp = { right: true, jump, dash };
    m.tick(g, inp);
    step(g, inp);
  }
  return m.out(done);
}
report("1F入口→バネ", runway(1, [], 1120));
report("2F入口→壁", runway(2, ["double"], 1360));
report("3F入口→壁", runway(3, ["double", "triple"], 1360));
report("4F入口→リフト(棘床ダッシュ)",
  runway(4, ["double", "triple", "dash"], 1420, 900));
report("5F入口→リフト", runway(5, ALL, 900));
report("6F入口→煙突", runway(6, ALL, 1280));
report("7F入口→バネ", runway(7, ALL, 1120));
// 壊した入力: 跳ばず右押しっぱなしでは7F壁で止まる
report("7F跳ばず押しっぱなし", runway(7, ALL, 1120, -1, false));

// リフト: 乗りっぱなしと漕ぎ (4F・5F)
function lift(id: number, pump: boolean): Trace {
  const g: any = makeGame(ALL);
  place(g, id, id === 4 ? 1475 : 935, 0);
  const mv = g.scene.movers.find((x: any) => !x.patrol &&
    Math.abs(x.x0 - OFF(id) - (id === 4 ? 1390 : 860)) < 4);
  g.px = mv.x0 + mv.w / 2 - 17; g.py = mv.y0 - 44;
  const m = new Meter();
  let done = false, boarded = false, still = 0, prevP = mv.p;
  for (let i = 0; i < 60 * 20; i++) {
    if (g.standingMover === mv) boarded = true;
    if (boarded && g.grounded &&
        (mv.p >= 1 || H(g, id) >= (id === 4 ? 730 : 880))) {
      done = true; break;
    }
    // 漕ぎ門 (2026-12-31 作り直し第二スライス): 乗りっ
    // ぱなしは行程55%で止まる。止まったリフトの上に
    // 立つ時間は搬送ではないので carried から除き、
    // 門で止まったら計測を終える
    if (boarded && !pump && mv.p >= 0.55 && mv.p === prevP) {
      if (++still > 5) break;
    } else still = 0;
    const inp = { dash: pump && boarded && i % 6 < 3 };
    m.tick(g, inp);
    if (g.standingMover === mv && mv.p === prevP && m.carried > 0)
      m.carried--;
    prevP = mv.p;
    step(g, inp);
  }
  return m.out(done);
}
report("4Fリフト乗りっぱなし", lift(4, false));
report("4Fリフト漕ぎ", lift(4, true));
report("5Fリフト乗りっぱなし", lift(5, false));
report("5Fリフト漕ぎ", lift(5, true));

// 2F渡し雲: 位相を振って最悪の待ち+乗りを取る
function ferry(phase: number): Trace {
  const g: any = makeGame(ALL);
  place(g, 2, 1200, 450);
  g.time = phase;
  const mv = g.scene.movers.find((x: any) => x.patrol &&
    Math.abs(x.x0 - OFF(2) - 1100) < 4);
  const m = new Meter();
  let done = false, held = false;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = CX(g, 2), h = H(g, 2);
    if (g.grounded && h > 640 && cx > 1080 && cx < 1420) {
      done = true; break;
    }
    let jump = false, left = false, right = false;
    const fc = mv.cx - OFF(2) + mv.w / 2;
    if (g.standingMover === mv) {
      if (cx < fc - 20) right = true;
      else if (cx > fc + 20) left = true;
      if (fc > 1210) jump = !held;
    } else if (g.grounded && h < 520) {
      if (fc > 1120 && fc < 1280) jump = !held;
      else if (cx < 1180) right = true;
      else if (cx > 1220) left = true;
    } else if (!g.grounded && g.vy > 60 &&
        g.airJumps < g.airJumpMax && h < 600) jump = !held;
    held = jump;
    const inp = { left, right, jump };
    m.tick(g, inp);
    step(g, inp);
  }
  return m.out(done);
}
let worstFerry: Trace | null = null;
for (let p = 0; p < 2.8; p += 0.2) {
  const r = ferry(p);
  if (!worstFerry || r.sec > worstFerry.sec) worstFerry = r;
}
report("2F渡し雲(最悪位相)", worstFerry as Trace);

// 6F煙突ロープ登り
function chimney(): Trace {
  const g: any = makeGame(ALL);
  place(g, 6, 1330, 0);
  const m = new Meter();
  let cd = 0, done = false;
  for (let i = 0; i < 60 * 16; i++) {
    const x = CX(g, 6), h = H(g, 6);
    let jump = false, left = false, right = false, rope = false;
    cd = Math.max(0, cd - 1);
    if (h > 815 && g.ropeAnchor) {
      rope = cd === 0; if (rope) cd = 8;
      left = x > 1410; right = x < 1388;
    } else if (h > 815) {
      left = x > 1410; right = x < 1388;
    } else if (g.ropeAnchor) {
      jump = true; left = x > 1405; right = x < 1393;
      if (g.ropeLen <= 100) {
        rope = cd === 0; if (rope) cd = 8; jump = false;
      }
    } else if (g.grounded) {
      jump = h < 815; right = x < 1370; left = x > 1430;
    } else {
      rope = cd === 0; if (rope) cd = 8; jump = true;
    }
    const inp = { left, right, jump, rope };
    m.tick(g, inp);
    step(g, inp);
    if (g.grounded && Math.abs(H(g, 6) - 860) < 35 &&
        CX(g, 6) > 1310 && CX(g, 6) < 1490) {
      done = true; break;
    }
  }
  return m.out(done);
}
report("6F煙突ロープ", chimney());

// 1F全周 (核心回帰と同じ操縦) と付与表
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
  report("1F全周", m.out(done));
  console.log("1F周回時間", g.save.best["1"]?.time,
    "付与後purse", g.purse());
}
{
  const g: any = makeGame(ALL);
  const rows = G.ALL_COURSES.map((c: any) =>
    `${c.id}F par${c.par} 基礎${g.clearBase(c.id)} ` +
    `影狐1周${g.ghostPayout(c.id)}`);
  console.log("付与表", rows.join(" / "));
  const want = [27, 405, 1800, 10500, 33000, 90000, 60000];
  check("周回基礎付与が不変 (1F27枚)",
    G.ALL_COURSES.every((c: any, i: number) =>
      g.clearBase(c.id) === want[i]),
    rows.join(" / "));
}

// ---- 判定 ----
const t = table;
const runways = ["1F入口→バネ", "2F入口→壁", "3F入口→壁",
  "4F入口→リフト(棘床ダッシュ)", "5F入口→リフト",
  "6F入口→煙突", "7F入口→バネ"];
check("全階入口の平地を実キーで抜けられる",
  runways.every((k) => t[k]?.done),
  runways.map((k) => `${k}=${t[k]?.sec}s/mono${t[k]?.mono}`)
    .join(" "));
// 漕ぎ門の後は乗りっぱなしでは頂上へ着かず、無操作搬送は
// 0.7秒以下で切れる。漕げば速く頂上へ着く
const liftOk = (idle: Trace, pump: Trace) =>
  !idle.done && pump.done && idle.carried <= 0.7 &&
  pump.sec <= 0.4 && pump.presses >= 3;
check("5Fリフト: 乗りっぱなし無操作が旧1.13秒から短縮",
  liftOk(t["5Fリフト乗りっぱなし"] as Trace,
    t["5Fリフト漕ぎ"] as Trace),
  `idle carried=${t["5Fリフト乗りっぱなし"]?.carried}s ` +
  `pump=${t["5Fリフト漕ぎ"]?.sec}s`);
check("4Fリフト: 乗りっぱなし無操作が旧1.08秒から短縮",
  liftOk(t["4Fリフト乗りっぱなし"] as Trace,
    t["4Fリフト漕ぎ"] as Trace),
  `idle carried=${t["4Fリフト乗りっぱなし"]?.carried}s ` +
  `pump=${t["4Fリフト漕ぎ"]?.sec}s`);
// 壊した入力: 旧リフト (carried1.13) は不合格
check("壊した入力: 旧リフト乗りっぱなし1.13秒は赤",
  !liftOk({ sec: 1.15, wait: 0.02, carried: 1.13, mono: 1.15,
    presses: 0, done: false },
    { sec: 0.35, wait: 0.02, carried: 0.15, mono: 0.05,
      presses: 4, done: true }));
const monoOk = (mono: number) => mono <= 0.9;
check("7F入口の同入力継続が旧1.02秒から短縮",
  (t["7F入口→バネ"]?.done ?? false) &&
    monoOk(t["7F入口→バネ"]?.mono ?? 9),
  `mono=${t["7F入口→バネ"]?.mono}s sec=${t["7F入口→バネ"]?.sec}s (旧mono1.02s)`);
check("壊した入力: 旧7F平地mono1.02秒は赤", !monoOk(1.02));
check("壊した入力: 7F跳ばず押しっぱなしでは完走できない",
  !(t["7F跳ばず押しっぱなし"]?.done ?? true),
  JSON.stringify(t["7F跳ばず押しっぱなし"]));
check("2F渡し雲・6F煙突ロープが実キーで通れる",
  (t["2F渡し雲(最悪位相)"]?.done ?? false) &&
    (t["6F煙突ロープ"]?.done ?? false),
  `ferry=${JSON.stringify(t["2F渡し雲(最悪位相)"])} ` +
  `chimney=${JSON.stringify(t["6F煙突ロープ"])}`);
check("1F全周が完走する", t["1F全周"]?.done === true,
  JSON.stringify(t["1F全周"]));
// 全区間の最悪が旧最悪1.13秒を下回る
const worst = Math.max(...Object.entries(t)
  .filter(([k]) => !k.includes("押しっぱなし") &&
    !k.includes("1F全周"))
  .map(([, v]) => Math.max(v.mono, v.carried + v.wait)));
check("全階代表区間の最悪単調・待ちが旧1.13秒未満",
  worst < 1.13, `worst=${worst.toFixed(2)}s`);
coreRegression();
finish();
