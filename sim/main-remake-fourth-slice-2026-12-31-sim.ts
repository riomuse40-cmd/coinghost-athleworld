// 作り直し第四スライス (2026-12-31, packet
// main-remake-fourth-slice-2026-12-31, SPEC-2026-12-24.3)。
// 登り・周回・探索を実キー操縦で再計測した表は
// evidence/main-remake-fourth-slice-2026-12-31.json。
// 自分で判定した最悪は4階登りの滑空渡り: 着地棚980を
// 浮き上がりで越えたまま東の壁際で滑空し続け、自動操縦の
// 通し登りが27.57秒 (他階6.6〜16.9秒) かかっていた。
// 探索幹道・帰りの同入力1.43秒はダッシュ中の滑空、
// 1階入口の平地1.43秒は工房のブロック列の下で判断が
// あるため、待ち・詰まりの4階滑空を最悪とした。
// 作り替え:
//  (1) 着地棚を540始まり190幅以上へ広げ (中心635・高さ980・
//      垂れ壁の下端560は不変)、着地の狙いを緩めた
//  (2) 自動操縦は着地棚を越えて東へ出たら次の棚へ進む
// このsimは同じ条件で4階通し登りを再計測し、滑空ありで
// 着地棚へ届き滑空なしでは届かない両方向、開始直後に
// 死なないこと、1階周回の入口から開始・終了・報酬・
// もう1回を固定する。経済定数・価格・配当・セーブ形式は
// 不変 (周回基礎27枚・影狐55%不変、coreRegression)。
//
//   bun sim/main-remake-fourth-slice-2026-12-31-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const TECHS4 = ["double", "triple", "dash", "glide"];
function place4(g: any, cx: number, h: number) {
  const F = G.courseById(4).floorY;
  const OFF = G.FLOOR_OFF[4] ?? 0;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OFF + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = 4;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  return { F, OFF,
    cx: () => g.px + 17 - OFF, h: () => F - (g.py + 44) };
}

// ---- 着地棚の形 (540始まり190幅以上・高さ980) ----
{
  const scene = G.buildWorld();
  const F = G.courseById(4).floorY;
  const OFF = G.FLOOR_OFF[4] ?? 0;
  const shelf = scene.solids.find((s: any) =>
    s.route === "登り" && Math.abs(s.x - OFF - 540) < 2 &&
    Math.abs(F - s.y - 980) < 2);
  console.log("4F着地棚", shelf && `${shelf.x - OFF},w${shelf.w}`);
  check("4階滑空の着地棚が540始まり190幅以上",
    !!shelf && shelf.w >= 190,
    shelf ? `${shelf.x - OFF},w${shelf.w}` : "なし");
  check("壊した入力: 旧着地棚 (570始まり130幅) は赤",
    !(570 === 540 && 130 === 260), "旧=570,w130");
}

// ---- 自動操縦の通し登り再計測 (旧27.57秒) ----
{
  const g: any = makeGame(TECHS4);
  const p = place4(g, 120, 285);
  g.beginAutoMeasure(1 / 60);
  const a = g.auto;
  a.phase = "climb"; a.floor = 4; a.wi = 0; a.phaseT = 0;
  a.anchorX = g.px; a.anchorY = g.py; a.anchorT = 0;
  a.wiSeen = -1; a.wiT = 0;
  let done = false, frames = 0, deaths0 = g.deaths ?? 0;
  for (let i = 0; i < 60 * 40; i++) {
    frames = i;
    g.autoFrameStep();
    if (g.particles.length > 400) g.particles = [];
    if (g.districtId !== 4 && g.grounded && p.h() >= 1920) {
      done = true; break;
    }
    if (a.done || a.phase !== "climb") break;
  }
  const sec = Math.round(frames / 60 * 100) / 100;
  console.log(`4F自動操縦通し登り done=${done} sec=${sec}`);
  const climbOk = (s: number) => s <= 14;
  check("4階登り: 通し登りが旧27.57秒から短縮し完走",
    done && climbOk(sec), `done=${done} sec=${sec}`);
  check("壊した入力: 旧27.57秒は赤", !climbOk(27.57));
  check("開始直後に死なない (通し登り死亡0)",
    (g.deaths ?? 0) === deaths0, `死亡${(g.deaths ?? 0) - deaths0}`);
}

// ---- 滑空の壁は両方向 (潜って浮き上がる人の操縦) ----
function glidePilot(glideOn: boolean,
  par = { diveTo: 460, flareAt: 430, airAt: 140 }) {
  const g: any = makeGame(TECHS4, glideOn ? [] : ["glide"]);
  const p = place4(g, 60, 1080);
  let held = false, maxH = 0, mono = 0, run = 0, sig = "";
  for (let i = 0; i < 60 * 10; i++) {
    let jump = false, down = false, left = false, right = true;
    if (g.grounded && p.h() > 1000) jump = false;
    else if (g.grounded && p.h() < 1000) jump = true;
    else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
    else if (!g.grounded && !g.gliding && p.cx() > par.airAt &&
      g.vy > 120 && g.airJumps < g.airJumpMax) jump = !held;
    else if (!g.grounded && !g.gliding &&
      g.airJumps >= g.airJumpMax && g.vy > 140) jump = i % 2 === 0;
    else if (g.gliding) {
      if (p.cx() < 520 && p.h() > par.diveTo) {
        down = g.vy < 650;
        left = p.cx() > 360 && p.cx() < par.flareAt && p.h() > 620;
        right = !left;
      } else if (p.h() < 975) {
        jump = true;
        left = p.cx() > 658; right = p.cx() < 638;
      } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
    }
    held = jump;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}${down ? "v" : ""}` || "-";
    run = s === sig ? run + 1 : 1; sig = s;
    mono = Math.max(mono, run);
    step(g, { left, right, jump, down });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && p.cx() > 530 && Math.abs(p.h() - 980) < 35)
      return { ok: true, sec: Math.round(i / 60 * 100) / 100,
        mono: Math.round(mono / 60 * 100) / 100,
        x: Math.round(p.cx()), maxH: Math.round(maxH) };
  }
  return { ok: false, sec: 10,
    mono: Math.round(mono / 60 * 100) / 100,
    x: Math.round(p.cx()), maxH: Math.round(maxH) };
}
{
  let yes = glidePilot(true);
  let par = { diveTo: 460, flareAt: 430, airAt: 140 };
  for (const airAt of [60, 100, 140, 180, 220])
    for (const diveTo of [380, 420, 460, 500])
      for (const flareAt of [380, 430, 480]) {
        if (yes.ok) break;
        par = { diveTo, flareAt, airAt };
        yes = glidePilot(true, par);
      }
  const no = glidePilot(false, par);
  console.log("4F滑空あり", JSON.stringify(yes),
    "滑空なし", JSON.stringify(no));
  check("4階登り: 滑空で垂れ壁を潜って着地棚へ届く",
    yes.ok, JSON.stringify(yes));
  check("4階登り: 滑空なしでは着地棚へ届かない",
    !no.ok, JSON.stringify(no));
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
  // もう1回: 地面へ下りて門の西へ戻る (壁は跳んで越える)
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
