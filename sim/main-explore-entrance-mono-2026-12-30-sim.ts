// 探索入口の単調区間 (2026-12-30, packet
// main-explore-entrance-mono-2026-12-30,
// SPEC-2026-12-24.3)。
// 入口トンネルは岩天井の下の平たい1本道で、実キー
// 自動操縦の同入力継続が2.45秒 (右押しっぱなし
// x100→920) と単調だった。トンネルの地面に岩の
// 跳び越え壁を2つ置き (通常跳躍187pxに対して
// h68〜87、階ごとに位置・高さを少し変える)、
// 入口1本道→分岐・岩天井・密度・歩いて帰れる
// 帰り道・技ゲートを壊さずに跳ぶ緩急へ作り替えた。
// 壊した入力: 旧単調2.45秒は判定で赤、跳ばずに
// 右押しっぱなしでは岩壁で止まり通れない。
//
//   bun sim/main-explore-entrance-mono-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];

// 入口東進の実キー操縦 (壁が見えたら助走で跳ぶ。
// wait-idle sim のパイロットと同じ操縦)
function entrancePilot(techs: string[], jump: boolean) {
  const OX = 1400 + 1960, F = 700;
  const g: any = makeGame(techs);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OX + 100 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = 1;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, blocked = 0, jumpHold = 0, done = false;
  let sig = "", run = 0, mono = 0, presses = 0, prevJ = false;
  let frames = 0;
  for (let i = 0; i < 60 * 30; i++) {
    frames = i;
    const cx = g.px + 17 - OX, h = F - (g.py + 44);
    if (g.grounded && Math.abs(cx - 2600) < 70 &&
        Math.abs(h) < 70) { done = true; break; }
    const dx = 2600 - cx, dh = -h;
    let jumpIn = false, dash = false;
    let left = dx < -10, right = dx > 10;
    if (g.grounded && Math.abs(g.vx) < 30 &&
        Math.abs(dx) > 70) blocked++;
    else blocked = 0;
    if (jump && g.grounded && blocked > 18 &&
        jumpHold === 0) jumpHold = 18;
    if (jump && g.grounded && jumpHold === 0 &&
        Math.abs(dx) > 70) {
      const wallAhead = (g.scene.solids as any[]).some((s) => {
        if (s.oneWay || s.kind === "block" ||
            s.kind === "barrier") return false;
        const face = s.x - (g.px + 34);
        return face > 30 && face < 130 &&
          s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
      });
      if (wallAhead) jumpHold = 18;
    }
    if (jumpHold > 0) { jumpIn = true; jumpHold--; }
    else if (jump && !g.grounded && !g.gliding &&
        dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jumpIn = !held;
    const wallNear = (g.scene.solids as any[]).some((s) => {
      if (s.oneWay || s.kind === "block" ||
          s.kind === "barrier") return false;
      const face = s.x - (g.px + 34);
      return face > -10 && face < 220 &&
        s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
    });
    if (!g.grounded && Math.abs(dx) > 320 && dh > -80 &&
        dh < 100 && g.dashCd <= 0 && g.vy > -100 &&
        !wallNear) dash = true;
    held = jumpIn;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jumpIn ? "J" : ""}${dash ? "D" : ""}` || "-";
    run = s === sig ? run + 1 : 1;
    sig = s;
    mono = Math.max(mono, run);
    if (jumpIn && !prevJ) presses++;
    prevJ = jumpIn;
    step(g, { left, right, jump: jumpIn, dash });
  }
  return { done, mono: Math.round(mono / 60 * 100) / 100,
    presses, sec: Math.round(frames / 60 * 100) / 100,
    cx: Math.round(g.px + 17 - OX) };
}

const monoOk = (mono: number) => mono <= 1.6;
const ent = entrancePilot(ALL, true);
console.log("explore1F-entrance", JSON.stringify(ent));
check("探索入口を跳び越え岩を跳んで通れる", ent.done,
  JSON.stringify(ent));
check("探索入口の同入力継続が旧2.45秒より短い",
  monoOk(ent.mono) && ent.mono < 2.45,
  `mono=${ent.mono}s (旧2.45s)`);
check("壊した入力: 旧単調2.45秒は赤", !monoOk(2.45));
const noJump = entrancePilot(ALL, false);
console.log("explore1F-entrance-nojump",
  JSON.stringify(noJump));
check("跳ばず右押しっぱなしでは岩壁で止まり通れない",
  !noJump.done && noJump.cx < 400, JSON.stringify(noJump));
// 技なしでも通常跳躍で入口を通れる (帰り道の前提)
const plain = entrancePilot([], true);
console.log("explore1F-entrance-plain", JSON.stringify(plain));
check("技なし通常跳躍でも探索入口を通れる", plain.done,
  JSON.stringify(plain));

// 岩壁は入口トンネルに2つ (分岐の石段より西)、分岐の
// 先の幹道に5つ (7・8階は7つ)。通常跳躍187pxで
// 越えられる高さで、最後の岩は技の壁 (3600) の500px
// 以上西にあり、岩の上から技の壁を越える近道にならない
// (2026-12-31 探索最悪区間: 分岐から技の壁までの平らな
// 地面が最悪の単調区間だったため幹道にも岩を置いた)
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  const hs = (secs[0] as any).hurdles;
  const forkX = (secs[0] as any).fork[0][0];
  const west = hs.filter(([x]: number[]) => x < forkX);
  const east = hs.filter(([x]: number[]) => x >= forkX);
  check(`${id}F 入口トンネルの岩壁は2つだけ`,
    west.length === 2 &&
      east.length === (id >= 7 ? 7 : 5),
    JSON.stringify(hs));
  check(`${id}F 岩壁は通常跳躍の範囲で技の壁の近道にならない`,
    west.every(([x, h, w]: number[]) =>
      x > 150 && x + w < forkX && h >= 60 && h <= 100 &&
      w === 44) &&
    east.every(([x, h, w]: number[]) =>
      h >= 60 && h <= 140 && w === 44 &&
      (id >= 7 || x + w <= 3100)),
    `forkX=${forkX} ${JSON.stringify(hs)}`);
}
coreRegression();
finish();
