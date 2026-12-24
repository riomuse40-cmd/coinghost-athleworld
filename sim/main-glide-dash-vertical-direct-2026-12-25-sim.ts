// Glide/dash vertical movement, direct execution
// (2026-12-25, SPEC-2026-12-24.2): the user's evening
// real play on 2026-12-24 judged glide-dash vertical
// movement impossible. Every condition below runs the
// real Game.update movement through the shared harness
// and asserts on measured altitude / velocity numbers —
// no source strings, no decision-function return values.
//
//   bun sim/main-glide-dash-vertical-direct-2026-12-25-sim.ts
import {
  check, finish, makeGame, step, place, coreRegression, ALL_TECHS,
} from "./main-slice-harness.ts";

// empty sky over floor 1's eastern field (same field the
// glide-dash sim uses): no shelves at this height
const FIELD = { x: 3360 + 10000, floorY: 700 };
const altOf = (g: any) => FIELD.floorY - (g.py + 44);

// open the wings the way a player does: falling fast with
// every air jump spent, one fresh airborne ↑ press, then
// settle into level cruise before measuring
function openGlideCruise() {
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1400);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  for (let f = 0; f < 45; f++) step(g, { right: true });
  return g;
}

// ---- (1) glide ↓: fall speed grows, altitude drops ----
{
  const cruise = openGlideCruise();
  const cruiseAlt0 = altOf(cruise);
  let cruiseVy = 0;
  for (let f = 0; f < 40; f++) {
    step(cruise, { right: true });
    cruiseVy = Math.max(cruiseVy, cruise.vy);
  }
  const dive = openGlideCruise();
  const diveAlt0 = altOf(dive);
  let diveVy = 0;
  for (let f = 0; f < 40; f++) {
    step(dive, { right: true, down: true });
    diveVy = Math.max(diveVy, dive.vy);
  }
  const cruiseDrop = cruiseAlt0 - altOf(cruise);
  const diveDrop = diveAlt0 - altOf(dive);
  check("(1) 滑空中の下入力で下降速度が増え高度が下がる",
    dive.gliding && diveVy > cruiseVy + 400 && diveDrop > cruiseDrop + 180,
    `下降速度 巡航${cruiseVy.toFixed(0)}→下入力${diveVy.toFixed(0)}px/s 高度低下 巡航${cruiseDrop.toFixed(0)}→下入力${diveDrop.toFixed(0)}px/0.67s`);
}

// ---- (2) glide ↑: climbs, altitude rises ----
// from level cruise (the sink during cruise is the only
// bank), holding ↑ must visibly rise, not merely sink
// slower; and after a dive the rise must be strong
{
  const g = openGlideCruise();
  const alt0 = altOf(g);
  let maxAlt = alt0, minVy = 0;
  for (let f = 0; f < 90; f++) {
    step(g, { right: true, jump: true });
    maxAlt = Math.max(maxAlt, altOf(g));
    minVy = Math.min(minVy, g.vy);
  }
  check("(2) 滑空中の上入力で上昇し高度が上がる",
    g.gliding && minVy < -150 && maxAlt - alt0 > 60,
    `開始高度${alt0.toFixed(0)}px 最高${maxAlt.toFixed(0)}px 上昇${(maxAlt - alt0).toFixed(0)}px 最速上昇${(-minVy).toFixed(0)}px/s`);
}

// ---- (2b) glide-dash ↑/↓ steering from cruise ----
{
  const up = openGlideCruise();
  const upAlt0 = altOf(up);
  let upMax = upAlt0, upMinVy = 0;
  for (let f = 0; f < 60; f++) {
    step(up, { right: true, jump: f >= 2, dash: f === 2 });
    upMax = Math.max(upMax, altOf(up));
    upMinVy = Math.min(upMinVy, up.vy);
  }
  const down = openGlideCruise();
  const downAlt0 = altOf(down);
  let downMin = downAlt0, downMaxVy = 0;
  for (let f = 0; f < 60; f++) {
    step(down, { right: true, down: f >= 2, dash: f === 2 });
    downMin = Math.min(downMin, altOf(down));
    downMaxVy = Math.max(downMaxVy, down.vy);
  }
  check("(2b) 滑空ダッシュ中の上入力で上昇・下入力で下降する",
    upMinVy < -300 && upMax - upAlt0 > 80 &&
      downMaxVy > 900 && downAlt0 - downMin > 300,
    `上ダッシュ 上昇${(upMax - upAlt0).toFixed(0)}px 最速上昇${(-upMinVy).toFixed(0)}px/s 下ダッシュ 下降${(downAlt0 - downMin).toFixed(0)}px 最速下降${downMaxVy.toFixed(0)}px/s`);
}


// ---- (2c/2d) ↑ right after opening / bank spent ----
// the player's actual sequence: open the wings and at
// once hold ↑ (or ↑+dash) with no dive and no cruise
// sink banked yet — vertical movement must still answer
function openGlideImmediate() {
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1400);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  return g;
}
{
  const g = openGlideImmediate();
  const alt0 = altOf(g);
  let maxAlt = alt0, minVy = 0;
  for (let f = 0; f < 90; f++) {
    step(g, { right: true, jump: true });
    maxAlt = Math.max(maxAlt, altOf(g));
    minVy = Math.min(minVy, g.vy);
  }
  check("(2c) 滑空を開いた直後の上入力でも上昇する",
    maxAlt - alt0 > 12 && minVy < -200,
    `開始高度${alt0.toFixed(0)}px 最高${maxAlt.toFixed(0)}px 上昇${(maxAlt - alt0).toFixed(0)}px 最速上昇${(-minVy).toFixed(0)}px/s`);
  const d = openGlideImmediate();
  const dAlt0 = altOf(d);
  let dMax = dAlt0, dMinVy = 0;
  for (let f = 0; f < 60; f++) {
    step(d, { right: true, jump: f >= 2, dash: f === 2 });
    dMax = Math.max(dMax, altOf(d));
    dMinVy = Math.min(dMinVy, d.vy);
  }
  check("(2d) 滑空を開いた直後の上ダッシュでも上昇する",
    dMax - dAlt0 > 28 && dMinVy < -800,
    `開始高度${dAlt0.toFixed(0)}px 最高${dMax.toFixed(0)}px 上昇${(dMax - dAlt0).toFixed(0)}px 最速上昇${(-dMinVy).toFixed(0)}px/s`);
}

// ---- (3) dive momentum converts back to climb ----
{
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1500);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  const altTop = altOf(g);
  for (let f = 0; f < 55; f++) step(g, { right: true, down: true });
  const altBottom = altOf(g);
  let maxAlt = altBottom, minVy = 0;
  for (let f = 0; f < 180; f++) {
    step(g, { right: true, jump: true });
    maxAlt = Math.max(maxAlt, altOf(g));
    minVy = Math.min(minVy, g.vy);
  }
  const spent = altTop - altBottom;
  const regained = maxAlt - altBottom;
  check("(3) 下降の勢いを上入力へ切り替えると高度がおおむね戻る",
    spent > 250 && regained / spent >= 0.75 && minVy < -400,
    `頂${altTop.toFixed(0)}→底${altBottom.toFixed(0)}→戻り${maxAlt.toFixed(0)}px 戻り率${(regained / spent).toFixed(2)} 最速上昇${(-minVy).toFixed(0)}px/s`);
}

// ---- (4) holding ↑ from the ground never opens glide ----
{
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 0);
  let glided = false, jumps = 0, wasGrounded = true;
  for (let f = 0; f < 240; f++) {
    step(g, { jump: true });
    if (g.gliding) glided = true;
    if (wasGrounded && !g.grounded) jumps++;
    wasGrounded = g.grounded;
  }
  check("(4) 上押しっぱなしでは滑空が開かない",
    !glided && jumps >= 2,
    `滑空発動=${glided} 押しっぱなし跳躍${jumps}回`);
}

// ---- (5) glide stays shut while an air jump remains ----
// fresh airborne ↑ presses while falling fast spend the
// double then the triple jump; the wings open only on a
// later press once both are spent
{
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1400);
  g.vy = 500;
  const seen: string[] = [];
  for (let press = 0; press < 4; press++) {
    const jumpsBefore = g.airJumps;
    // one fresh press, then release and fall fast again
    step(g, { right: true, jump: true });
    for (let f = 0; f < 8; f++) step(g, { right: true });
    seen.push(
      g.gliding ? "glide"
        : g.airJumps > jumpsBefore ? `airjump${g.airJumps}`
        : "none");
    g.vy = Math.max(g.vy, 500);
  }
  check("(5) 三段ジャンプが残る間は滑空が開かず、使い切ってから開く",
    seen[0] === "airjump1" && seen[1] === "airjump2" &&
      seen[2] === "glide",
    `押下ごとの結果=${seen.join("→")}`);
}

// ---- (6) dash+jump simultaneous rapid rise ----
function jumpRun(withDash: boolean) {
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 0);
  g.facing = -1; // dash west over open ground, no shelves
  let maxAlt = 0, minVy = 0, apexFrame = 0;
  for (let f = 0; f < 60; f++) {
    step(g, {
      left: true, jump: f < 45, dash: withDash && f === 0,
    });
    if (altOf(g) > maxAlt) { maxAlt = altOf(g); apexFrame = f; }
    minVy = Math.min(minVy, g.vy);
  }
  return { maxAlt, minVy, apexFrame };
}
{
  const plain = jumpRun(false);
  const boosted = jumpRun(true);
  check("(6) ダッシュ+ジャンプ同時で通常より速く高く上がる",
    boosted.minVy < plain.minVy - 80 &&
      boosted.maxAlt > plain.maxAlt + 30,
    `通常 頂点${plain.maxAlt.toFixed(0)}px 最速上昇${(-plain.minVy).toFixed(0)}px/s 頂点到達${plain.apexFrame}コマ ダッシュ同時 頂点${boosted.maxAlt.toFixed(0)}px 最速上昇${(-boosted.minVy).toFixed(0)}px/s 頂点到達${boosted.apexFrame}コマ`);
}

// ---- wall kick / rope regression (packet condition) ----
// wall kick usable from the start with no techniques and
// repeated kicks never net-climb; rope is the bought
// wall technique (absent without purchase, present with)
{
  const g = makeGame([]);
  const wall = g.scene.solids.find(
    (s: any) => !s.oneWay && s.h >= 1500 && s.w <= 60 && s.y < 2000);
  let kicked = false;
  if (wall) {
    g.px = wall.x - 36; g.py = wall.y + 300; g.vx = 0; g.vy = 400;
    g.grounded = false; g.airJumps = 99;
    g.airStartY = g.py; g.airKicks = 0;
    g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    step(g, { jump: true, right: true });
    kicked = g.airKicks === 1 && g.vy < -500;
  }
  const noRope = makeGame([]);
  const withRope = makeGame(["rope"]);
  check("壁キックは最初から使え、星屑ロープは購入技のまま",
    kicked && !noRope.has("rope") && withRope.has("rope") &&
      noRope.has("wallkick"),
    `新規状態で壁キック発動=${kicked} ロープ未購入所持=${noRope.has("rope")} 購入後所持=${withRope.has("rope")}`);
}

coreRegression();
finish();
