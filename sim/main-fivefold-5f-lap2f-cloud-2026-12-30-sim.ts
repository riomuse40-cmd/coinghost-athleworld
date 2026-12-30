// 五重simの5階登り停滞の赤を閉じ、周回2階渡し雲の
// 無操作を面白くする (2026-12-30, packet
// main-fivefold-5f-lap2f-cloud-2026-12-30,
// SPEC-2026-12-24.3)。
//
// 切り分け実測:
//  5F停滞は本体の後退ではなくsim操縦の旧期待の陳腐化。
//  経由点到達判定(同じ高さで横230px以内)が西の休み雲
//  東端(cx184)で東の休み雲(cx389,h620)到達扱いになり、
//  煙突西壁の外側(cx263,h926)へ跳んで壁面にロープを
//  掛け、離脱の攻撃キー押しっぱなし(本体はエッジ検出)
//  で離れられず43.2秒停滞した。本体は東雲から跳んで
//  ロープで煙突を登れる(81フレームで休み雲h1320)。
//  操縦を実プレイ入力へ直した(到達160px以内・棚の縁で
//  跳ぶ・攻撃キーは押して離す)。判定は緩めていない。
//  渡し雲は横移動の雲と上下雲が同じ場所に重なり、跳ん
//  だ狐が上下雲に乗って無操作1.37秒・単調1.57秒運ば
//  れていた。上下雲を撤去し渡し雲を斜め上り・周期2.8秒
//  へ作り替えた。
//
//   bun sim/main-fivefold-5f-lap2f-cloud-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) => 700 - (id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0);

function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
}

// ---- 壊した入力: 旧操縦(到達230px+攻撃押しっぱなし) ----
// 西雲から東へ走り、cx159で煙突目標へ切り替えて跳び、
// 壁面ロープから離れられないまま停滞することを赤として
// 固定する。停滞しなくなったらこの判定が赤になる。
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, 5, 111, 620);
  const F = FLOOR_Y(5), OX = OFF(5);
  let phase = 0, held = false;
  const pos: [number, number][] = [];
  for (let i = 0; i < 60 * 12; i++) {
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    let jump = false, attack = false;
    const right = true;
    if (phase === 0) {
      if (cx > 159) { phase = 1; jump = true; }
    } else if (g.ropeAnchor) {
      jump = true;
      if (g.ropeLen <= 80 && h < 1320 - 120) {
        attack = true; jump = false; // 旧操縦: 押しっぱなし
      } else if (h > 1320 - 90) jump = !held;
    } else if (g.grounded && h < 1320 - 60) jump = true;
    else if (!g.grounded && g.vy > -80) attack = true;
    if (!g.grounded && !g.gliding && g.vy > -60 &&
        g.airJumps < g.airJumpMax && phase === 1 && !g.ropeAnchor)
      jump = !held;
    held = jump;
    step(g, { right, jump, attack });
    pos.push([g.px, g.py]);
  }
  const [ax, ay] = pos[pos.length - 181] as [number, number];
  const [bx, by] = pos[pos.length - 1] as [number, number];
  const drift = Math.hypot(bx - ax, by - ay);
  const cx = g.px + 17 - OX, h = F - (g.py + 44);
  check("壊した入力: 旧操縦は壁面ロープで停滞する(赤)",
    drift < 5 && h < 1100,
    `cx=${Math.round(cx)} h=${Math.round(h)} ` +
    `最後3秒の移動=${drift.toFixed(1)}px rope=${!!g.ropeAnchor}`);
}

// ---- 直した操縦: 西雲→縁跳び→東雲→煙突→休み雲 ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, 5, 111, 620);
  const F = FLOOR_Y(5), OX = OFF(5);
  let held = false, done = false, frames = 0, ropeUses = 0;
  let prevRope = false;
  for (let i = 0; i < 60 * 20; i++) {
    frames = i;
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    if (h > 1320 && cx > 300 && cx < 470) {
      done = true; break;
    }
    let jump = false, attack = false, left = false, right = false;
    if (h < 700 && cx < 300) {
      // 西雲を東へ走り、縁(cx184)で跳んで東雲へ
      right = true;
      if (g.grounded && cx > 150) jump = true;
    } else {
      // 東雲の中央へ寄ってから跳んで煙突へロープ。
      // 東端(cx417)から跳ぶと東壁の低い面に掛けて
      // 上がれない。攻撃は押して離す
      right = cx < 379; left = cx > 399;
      if (g.grounded && h < 700 && cx > 399) {
        step(g, { left: true });
        continue;
      }
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 80 && h < 1320 - 120) {
          attack = i % 6 === 0; jump = false;
        } else if (h > 1320 - 90) jump = !held;
      } else if (g.grounded && h < 1320 - 60) jump = true;
      else if (!g.grounded && g.vy > -80) attack = i % 6 === 0;
      if (!g.grounded && !g.gliding && g.vy > -60 &&
          g.airJumps < g.airJumpMax && !g.ropeAnchor)
        jump = !held;
    }
    held = jump;
    step(g, { left, right, jump, attack });
    if (process.env.SIM_TRACE && i % 30 === 0)
      console.error("t", i, Math.round(cx), Math.round(h),
        "gr", g.grounded, "vy", Math.round(g.vy),
        "rope", g.ropeAnchor ? Math.round(g.ropeLen) : "-",
        "airJ", g.airJumps);
    if (g.ropeAnchor && !prevRope) ropeUses++;
    prevRope = !!g.ropeAnchor;
  }
  const cx = g.px + 17 - OX, h = F - (g.py + 44);
  check("5F煙突: 西雲から縁跳びとロープで休み雲へ登れる",
    done && ropeUses >= 1,
    `cx=${Math.round(cx)} h=${Math.round(h)} ` +
    `${(frames / 60).toFixed(1)}秒 ロープ${ropeUses}回`);
}

// ---- 周回2F渡し雲: 乗って渡る計測 ----
interface FerryTrace {
  sec: number; carried: number; mono: number; done: boolean;
  boarded?: boolean;
}
function ferryRide(): FerryTrace {
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const F = FLOOR_Y(2), OX = OFF(2);
  const ferry = g.scene.movers.find((mv: any) =>
    mv.patrol && Math.abs(mv.x0 - OX - 1100) < 4);
  place(g, 2, 1200, 450);
  let held = false, done = false, carried = 0, mono = 0, run = 0;
  let sig = "", frames = 0, boarded = false;
  for (let i = 0; i < 60 * 20; i++) {
    frames = i;
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    if (g.grounded && h > 640 && cx > 1080 && cx < 1420) {
      done = true; break;
    }
    let jump = false, left = false, right = false;
    const fc = ferry.cx - OX + ferry.w / 2;
    if (g.standingMover === ferry) {
      boarded = true;
      if (cx < fc - 20) right = true;
      else if (cx > fc + 20) left = true;
      // 東端近くで跳んで670棚へ(二段目も使う)
      if (fc > 1360) jump = !held;
    } else if (g.grounded && h < 520) {
      if (fc > 1120 && fc < 1280) jump = !held;
      else if (cx < 1180) right = true;
      else if (cx > 1220) left = true;
    } else if (!g.grounded && boarded && g.vy > 60 &&
        g.airJumps < g.airJumpMax && h < 680) {
      jump = !held;
    } else if (!g.grounded && !boarded) {
      // 雲へ寄せる。雲の上面へ落ちる位置を保つ
      right = cx < fc - 10; left = cx > fc + 10;
      if (g.vy > 120 && g.airJumps < g.airJumpMax && h < 540)
        jump = !held;
    }
    held = jump;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}` || "-";
    run = s === sig ? run + 1 : 1; sig = s;
    mono = Math.max(mono, run);
    if (g.standingMover && !jump && !left && !right) carried++;
    step(g, { left, right, jump });
  }
  const f = (n: number) => Math.round(n / 60 * 100) / 100;
  return { sec: f(frames), carried: f(carried),
    mono: f(mono), done, boarded } as FerryTrace;
}
const ride = ferryRide();
console.log("lap2F-ferry-ride", JSON.stringify(ride));
const ferryOk = (t: FerryTrace) =>
  t.done && t.carried <= 0.9 && t.mono <= 1.0 && t.sec <= 2.2;
check("2F渡し雲: 乗って渡っても無操作・単調が短い",
  ferryOk(ride),
  `sec=${ride.sec} 無操作=${ride.carried} 単調=${ride.mono}`);
// 壊した入力: 旧実測(無操作1.37・単調1.57・2.92秒)は赤
check("壊した入力: 旧渡し雲の無操作1.37秒は赤",
  !ferryOk({ sec: 2.92, carried: 1.37, mono: 1.57, done: true }));

// ---- 技ゲート: 二段ジャンプなしでは壁も渡し雲も越えない ----
{
  const g: any = makeGame([]);
  const F = FLOOR_Y(2), OX = OFF(2);
  place(g, 2, 1200, 0);
  let maxH = 0, maxCx = 0, held = false;
  for (let i = 0; i < 60 * 8; i++) {
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    maxH = Math.max(maxH, h); maxCx = Math.max(maxCx, cx);
    const jump = g.grounded && cx > 1300 ? !held : held && !g.grounded;
    held = jump;
    step(g, { right: true, jump });
  }
  check("2F技ゲート: 二段ジャンプなしでは300壁を越えない",
    maxCx < 1424 && maxH < 450,
    `最大cx=${Math.round(maxCx)} 最大h=${Math.round(maxH)}`);
}

// ---- 落ちても戻れる: 壁の東の地面から二段で西へ戻る ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const F = FLOOR_Y(2), OX = OFF(2);
  place(g, 2, 1520, 0);
  let held = false, done = false;
  for (let i = 0; i < 60 * 10; i++) {
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    if (g.grounded && cx < 1360 && h < 60) { done = true; break; }
    let jump = false;
    if (g.grounded && cx < 1500) jump = true;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (held && !g.grounded && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: true, jump });
  }
  const cx = g.px + 17 - OX, h = F - (g.py + 44);
  check("2F渡し雲から落ちても壁の東から戻れる",
    done, `cx=${Math.round(cx)} h=${Math.round(h)}`);
}

coreRegression();
finish();
