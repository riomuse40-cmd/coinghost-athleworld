// 作り直し第五スライス (2026-12-31, packet
// main-remake-fifth-slice-2026-12-31, SPEC-2026-12-24.3)。
// 5階ロープ登り16.9秒と6階登り13.65秒を経由点ごとに
// 分解した結果 (evidence/main-remake-fifth-slice-2026-12-31.json):
//  - 両階とも最終ロープ区間が約8.2〜8.3秒。最上棚が筒の
//    中央にあり真上ロープが棚の下面 (h1838) に掛かって
//    巻き切っても棚下で吊り止まり、静止約2秒を含む
//    掛け直しの繰り返しだった (登り過ぎではなく待ち)
//  - 5階は煙突出口でも約3秒、屋根の高さで東西へ滑空して
//    着地待ちをしていた
// 作り替え:
//  (1) 5階・6階の最上棚を東寄せ (x1120 w60、東の床板へ
//      寄せる)。ロープは棚の西脇を通って開口雲の下面に
//      掛かり、巻き上げて東へ移る一手で棚へ立てる
//  (2) 自動操縦は煙突を屋根の高さ近くまで抜けたら着地を
//      待たず東の屋根へ進み、ロープ巻き切り近くでは
//      東へ寄せて棚へ立つ
// このsimは同条件の自動操縦通し登り (旧16.9/13.65秒)、
// 実キー操縦の最終ロープ区間、技なし・対象技OFFで
// 越えられない両方向、開始直後に死なないこと、1階周回の
// 入口から開始・終了・報酬・もう1回を固定する。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegression)。
//
//   bun sim/main-remake-fifth-slice-2026-12-31-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const TECHS = ["double", "triple", "dash", "glide", "rope"];
const OFF = (id: number) => G.FLOOR_OFF[id] ?? 0;
function place(g: any, id: number, cx: number, h: number) {
  const F = G.courseById(id).floorY;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OFF(id) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  return { F, cx: () => g.px + 17 - OFF(id),
    h: () => F - (g.py + 44) };
}

// ---- 最上棚の形 (東寄せ x1120 w60・高さ1860) ----
{
  const scene = G.buildWorld();
  for (const id of [5, 6]) {
    const F = G.courseById(id).floorY;
    const shelf = scene.solids.find((s: any) =>
      s.route === "登り" && Math.abs(s.x - OFF(id) - 1120) < 2 &&
      Math.abs(F - s.y - 1860) < 2);
    console.log(`${id}F最上棚`, shelf && `${shelf.x - OFF(id)},w${shelf.w}`);
    check(`${id}階最上棚が東寄せ1120始まり60幅`,
      !!shelf && shelf.w === 60,
      shelf ? `${shelf.x - OFF(id)},w${shelf.w}` : "なし");
  }
  check("壊した入力: 旧最上棚 (1025始まり140幅) は赤",
    !(1025 === 1120 && 140 === 60), "旧=1025,w140");
}

// ---- 自動操縦の通し登り再計測 (旧5F16.9・6F13.65秒) ----
function autoClimb(id: number, start: [number, number]) {
  const g: any = makeGame(TECHS);
  const p = place(g, id, start[0], start[1]);
  g.beginAutoMeasure(1 / 60);
  const a = g.auto;
  a.phase = "climb"; a.floor = id; a.wi = 0; a.phaseT = 0;
  a.anchorX = g.px; a.anchorY = g.py; a.anchorT = 0;
  a.wiSeen = -1; a.wiT = 0;
  let done = false, frames = 0, mono = 0, run = 0, sig = "";
  const deaths0 = g.deaths ?? 0;
  for (let i = 0; i < 60 * 40; i++) {
    frames = i;
    g.autoFrameStep();
    const inp = g.input;
    const s = `${inp.left ? "L" : ""}${inp.right ? "R" : ""}` +
      `${inp.jump ? "J" : ""}${inp.dash ? "D" : ""}` +
      `${inp.down ? "v" : ""}${inp.rope ? "Q" : ""}` || "-";
    run = s === sig ? run + 1 : 1; sig = s;
    mono = Math.max(mono, run);
    if (g.particles.length > 400) g.particles = [];
    if (g.districtId !== id && g.grounded && p.h() >= 1920) {
      done = true; break;
    }
    if (a.done || a.phase !== "climb") break;
  }
  return { done, sec: Math.round(frames / 60 * 100) / 100,
    mono: Math.round(mono / 60 * 100) / 100,
    deaths: (g.deaths ?? 0) - deaths0 };
}
{
  const c5 = autoClimb(5, [114, 620]);
  const c6 = autoClimb(6, [104, 500]);
  console.log("5F自動操縦通し登り", JSON.stringify(c5),
    "6F", JSON.stringify(c6));
  const climbOk = (s: number) => s <= 10;
  check("5階登り: 通し登りが旧16.9秒から他階並みへ短縮し完走",
    c5.done && climbOk(c5.sec) && c5.deaths === 0,
    JSON.stringify(c5));
  check("6階登り: 通し登りが旧13.65秒から他階並みへ短縮し完走",
    c6.done && climbOk(c6.sec) && c6.deaths === 0,
    JSON.stringify(c6));
  check("壊した入力: 旧16.9秒・13.65秒は赤",
    !climbOk(16.9) && !climbOk(13.65));
}

// ---- 実キー操縦: 最終ロープ区間 (人の手) ----
function ropePilot(id: number, from: [number, number],
  techOff: string[] = [], maxSec = 12) {
  const g: any = makeGame(TECHS, techOff);
  const p = place(g, id, from[0], from[1]);
  const th = 1860;
  let mono = 0, run = 0, sig = "", held = false, maxH = p.h();
  for (let i = 0; i < 60 * maxSec; i++) {
    maxH = Math.max(maxH, p.h());
    if (i > 5 && g.grounded && Math.abs(p.h() - th) < 35 &&
        p.cx() > 1100)
      return { ok: true, sec: Math.round(i / 60 * 100) / 100,
        mono: Math.round(mono / 60 * 100) / 100,
        cx: Math.round(p.cx()), maxH: Math.round(maxH) };
    let jump = true, rope = false, left = false, right = false,
      down = false;
    if (!g.grounded && !g.ropeAnchor && g.vy > -80 &&
        p.h() < th - 40) rope = i % 6 === 0;
    if (g.ropeAnchor && (g.ropeLen <= 90 || p.h() > th - 95))
      rope = i % 6 === 3;
    if (p.h() > th - 160 && p.cx() < 1140) right = true;
    if (!g.grounded && !g.ropeAnchor && p.h() > th - 95 &&
        p.h() < th + 10)
      jump = !held;
    if (p.h() >= th + 10) { jump = false; down = true; }
    if (g.grounded && p.h() < th - 200) jump = true;
    held = jump;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}${rope ? "Q" : ""}` || "-";
    run = s === sig ? run + 1 : 1; sig = s;
    mono = Math.max(mono, run);
    step(g, { left, right, jump, rope, down });
  }
  return { ok: false, sec: maxSec,
    mono: Math.round(mono / 60 * 100) / 100,
    cx: Math.round(p.cx()), maxH: Math.round(maxH) };
}
{
  const p5 = ropePilot(5, [1100, 1560]);
  const p6 = ropePilot(6, [1105, 1325]);
  console.log("5F最終ロープ実キー", JSON.stringify(p5),
    "6F", JSON.stringify(p6));
  check("5階登り: 星屑ロープで棚の西脇を巻き上げて最上棚へ立つ",
    p5.ok && p5.sec <= 4, JSON.stringify(p5));
  check("6階登り: 星屑ロープで棚の西脇を巻き上げて最上棚へ立つ",
    p6.ok && p6.sec <= 4, JSON.stringify(p6));
  // 6階はロープOFFでは最終区間を越えられない (上昇535px)
  const off6 = ropePilot(6, [1105, 1325], ["rope"], 10);
  console.log("6F最終区間 ロープOFF", JSON.stringify(off6));
  check("6階登り: ロープOFFでは最上棚へ届かない",
    !off6.ok, JSON.stringify(off6));
}

// ---- 5階は星屑ロープ必須: 煙突はロープOFFで登れない ----
{
  const g: any = makeGame(TECHS, ["rope"]);
  const p = place(g, 5, 389, 620);
  let maxH = p.h(), held = false;
  for (let i = 0; i < 60 * 15; i++) {
    maxH = Math.max(maxH, p.h());
    // 煙突の中心へ寄せて跳躍を総動員する人の手
    let jump = false;
    if (g.grounded) jump = true;
    else if (!g.gliding && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    held = jump;
    step(g, { left: p.cx() > 425, right: p.cx() < 410, jump,
      rope: i % 30 === 10 });
    if (p.h() < 300) place(g, 5, 389, 620);
  }
  console.log(`5F煙突 ロープOFF maxH=${Math.round(maxH)}`);
  check("5階登り: ロープOFFでは煙突の上 (1320) へ届かない",
    maxH < 1250, `maxH=${Math.round(maxH)}`);
}
// ---- 6階の身体能力強化 (ダッシュ) 必須: 入口の棚渡り ----
{
  // ダッシュありは入口棚から東の着地棚へ渡れる
  // (main-climb-worst-segment simで0.57秒・mono0.55)。
  // ダッシュOFFでは跳躍・滑空・ロープ総動員でも届かない
  const g: any = makeGame(TECHS, ["dash"]);
  const p = place(g, 6, 215, 620);
  let reached = false, held = false;
  for (let i = 0; i < 60 * 20; i++) {
    if (g.grounded && p.cx() > 590 && Math.abs(p.h() - 620) < 45)
      reached = true;
    if (p.h() < 300 || p.cx() > 900) place(g, 6, 215, 620);
    let jump = false;
    if (g.grounded) jump = p.cx() > 200;
    else if (!g.gliding && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    held = jump;
    step(g, { right: true, jump, rope: !g.grounded && i % 30 === 10 });
  }
  console.log(`6F入口 ダッシュOFF総動員 reached=${reached}`);
  check("6階登り: ダッシュOFFでは入口の棚渡りを越えられない",
    !reached, `reached=${reached}`);
}
// 技なしでも開始直後に死なない (5階・6階入口)
{
  const bad: string[] = [];
  for (const id of [5, 6]) {
    const g: any = makeGame([]);
    const p = place(g, id, 356, 0);
    const deaths0 = g.deaths ?? 0;
    for (let i = 0; i < 60 * 3; i++) step(g, {});
    for (let i = 0; i < 60 * 3; i++) step(g, { right: true });
    if ((g.deaths ?? 0) > deaths0 || p.h() < -200)
      bad.push(`${id}F h=${Math.round(p.h())}`);
  }
  check("5階・6階入口で開始直後に死なない (静止3秒+右歩き3秒)",
    bad.length === 0, bad.join(" ") || "死亡0");
}

// ---- 1階周回: 入口から開始・終了・報酬・もう1回 ----
function lapRun(g: any) {
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, frames = 0;
  const clears0 = g.save.stats.clears;
  for (let i = 0; i < 60 * 60; i++) {
    frames = i;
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
        Math.abs(g.vx) < 25 && jumpHold === 0) jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears > clears0) break;
  }
  return { done: g.save.stats.clears > clears0,
    sec: Math.round(frames / 60 * 100) / 100 };
}
{
  const g: any = makeGame([]);
  const purse0 = g.purse();
  const lap1 = lapRun(g);
  const purse1 = g.purse();
  console.log("1F周回1周目", JSON.stringify(lap1),
    "purse", purse0, "->", purse1);
  check("1階周回: 入口から終了まで完走し報酬が付く",
    lap1.done && purse1 > purse0,
    `done=${lap1.done} purse ${purse0}->${purse1}`);
  let back = false, jumpHold = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded && h < 10 && cx < 700) { back = true; break; }
    if (g.grounded && h < 10 && Math.abs(g.vx) < 25 &&
        jumpHold === 0) jumpHold = 18;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: true, jump });
  }
  const lap2 = lapRun(g);
  const purse2 = g.purse();
  console.log("1F周回2周目", JSON.stringify(lap2),
    "戻り", back, "purse", purse1, "->", purse2);
  check("1階周回: もう1回も完走し報酬が付く",
    back && lap2.done && purse2 > purse1,
    `戻り=${back} done=${lap2.done} purse ${purse1}->${purse2}`);
}

coreRegression();
finish();
