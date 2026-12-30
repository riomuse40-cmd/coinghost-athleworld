// 探索分岐入口の読みやすさ (2026-12-27,
// SPEC-2026-12-24.2, packet
// main-explore-entrance-readable-2026-12-27)。
// 全階・全区間の分岐入口（entry x0+840。2026-12-30
// 入口1本道化で分岐は540px東へ、相対形は不変）で、上の道の
// 石段と最初の棚、下の地面の道（最初の棚の下を狐が
// 通れるすき間）が通常幅1240・390幅680の両方で
// 一画面に同時に入ることを数値で判定する。
// 是正前は区間1入口だけ最初の棚が1750（7・8階は
// 2050）で見える幅の外にあり、入口画面は平たい地面
// 一本だった（実画面 before-f*-sec1 を目視）。
// 6階区間3は煙突（壁11800/11932）が分岐点に立つため
// 石段なしで、最初の棚と地面の道だけを判定する。
// 棚を遠ざけた壊した入力・石段を消した壊した入力が
// 赤になることも同じ判定関数で確認する。
// 実画面の代替にはしない（画面は証拠JSONに目視記録）。
//
//   bun sim/main-explore-entrance-readable-2026-12-27-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, step, place, check, finish,
  ALL_TECHS, coreRegression } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// 見える幅は不変（通常幅1240・390幅680）
{
  const vw = (w: number, h: number) =>
    Math.round(w / G.cameraViewScale(w, h));
  check("見える幅 通常幅1240・390幅680のまま",
    vw(1280, 800) === 1240 && vw(390, 844) === 680,
    `1280=${vw(1280, 800)} 390=${vw(390, 844)}`);
}

// 入口判定: 狐は入口（entry x0+840）に立ち、通常幅は
// 西528〜東672、390幅は西268〜東412が見える。
// 上の道の石段2段と最初の棚が全体入り、下の道は
// 最初の棚の下（すき間>狐44）を東へ抜けること。
type Sec = {
  floor: number; index: number; x0: number; x1: number;
  entry: [number, number];
  fork: [number, number, number][];
  branch: [number, number, number, string][];
  returnLane: [number, number, number, string][];
};
function entranceReadable(sec: Sec, west: number,
  east: number): boolean {
  const cx = sec.entry[0];
  const branch = [...sec.branch].sort((a, b) => a[0] - b[0]);
  const b0 = branch[0];
  if (!b0) return false;
  const inView = (x: number, w: number) =>
    x >= cx - west && x + w <= cx + east;
  const chimney = sec.floor === 6 && sec.index === 2;
  const forkOk = chimney
    ? sec.fork.length === 0
    : sec.fork.length === 2 &&
      sec.fork.every(([x, , w]) => inView(x, w)) &&
      // 石段の寸法は階・区間で変える (2026-12-28 検査9巡目)。
      // 高さの範囲と最初の棚との間隔24px以上が不変条件
      (sec.fork[0] as [number, number, number])[1] >= 20 &&
      (sec.fork[0] as [number, number, number])[1] <= 28 &&
      (sec.fork[1] as [number, number, number])[1] >= 44 &&
      (sec.fork[1] as [number, number, number])[1] <= 57 &&
      b0[0] - ((sec.fork[1] as [number, number, number])[0] +
        (sec.fork[1] as [number, number, number])[2]) >= 24;
  return forkOk && inView(b0[0], b0[2]) &&
    b0[0] - cx === 90 && b0[1] - 22 > 44 &&
    sec.x1 > cx + east;
}

let judged = 0;
for (let id = 1; id <= 8; id++) {
  for (const sec of G.exploreSectionsOf(id) as Sec[]) {
    judged++;
    const branch = [...sec.branch].sort((a, b) => a[0] - b[0]);
    const b0 = branch[0] as [number, number, number, string];
    // 上の道の2枚目: 7・8階区間1は帰り棚列が続きになる
    const lane = [...sec.branch, ...sec.returnLane]
      .sort((a, b) => a[0] - b[0]);
    const b1 = lane[1] as [number, number, number, string];
    check(`${id}F 区間${sec.index + 1} 通常幅で分岐2方向と最初の棚が同時に見える`,
      entranceReadable(sec, 528, 672) &&
      b1[0] < sec.entry[0] + 672,
      `first=${b0[0] - sec.x0},h${b0[1]},w${b0[2]} ` +
      `dist=${b0[0] - sec.entry[0]} second=${b1[0] - sec.x0} ` +
      `fork=${JSON.stringify(sec.fork.map(
        ([x, h, w]) => [x - sec.x0, h, w]))}`);
    check(`${id}F 区間${sec.index + 1} 390幅でも分岐と最初の棚が見える`,
      entranceReadable(sec, 268, 412),
      `first=${b0[0] - sec.x0},h${b0[1]},w${b0[2]} ` +
      `eastEdge=${sec.entry[0] + 412 - sec.x0}`);
    // 技の壁の帯（区間1の2600〜5200）に棚を入れていない
    if (sec.index === 0 && id <= 6) {
      const east = Math.max(...branch.map((s) => s[0] + s[2]));
      check(`${id}F 区間1 接近棚は技の壁の帯に入らない`,
        east < 2600 && branch.every((s) => s[1] <= 260),
        `eastEnd=${east} shelves=${branch.length}`);
    }
  }
}
check("全階・全区間を判定した", judged === 32, `judged=${judged}`);

// 壊した入力が赤になる: 最初の棚を遠ざける／石段を消す
{
  const sec = G.exploreSectionsOf(1)[0] as Sec;
  const far: Sec = {
    ...sec,
    branch: sec.branch.map((s, i) =>
      i === 0 ? [s[0] + 2000, s[1], s[2], s[3]] as
        [number, number, number, string] : s),
  };
  check("壊した入力（最初の棚+2000）は赤になる",
    !entranceReadable(far, 528, 672) &&
    !entranceReadable(far, 268, 412),
    `first=${(far.branch[0] as [number, number, number])[0]}`);
  const noFork: Sec = { ...sec, fork: [] };
  check("壊した入力（石段なし）は赤になる",
    !entranceReadable(noFork, 528, 672),
    `fork=${noFork.fork.length}`);
  const old: Sec = {
    ...sec,
    fork: [],
    branch: [[1750, 120, 380, "platform"],
      [2050, 150, 380, "platform"],
      [2320, 210, 304, "platform"]],
  };
  check("是正前の区間1入口（棚1750・石段なし）は赤になる",
    !entranceReadable(old, 528, 672) &&
    !entranceReadable(old, 268, 412),
    `first=1750 dist=1450`);
}

// 実入力: 1F区間1の上の道を石段から登り、降りて
// 地面の道を東へ歩いて技の壁の手前まで行き、
// 西へ歩いて入口へ帰れる。技なしでは壁を越えられない。
{
  const S = 3360, F = 700;
  const sec = G.exploreSectionsOf(1)[0] as Sec;
  const g = makeGame(ALL_TECHS);
  place(g, S - 200, F);
  const targets: [number, number, number][] = [
    ...sec.fork,
    ...[...sec.branch].sort((a, b) => a[0] - b[0])
      .map((s) => [s[0], s[1], s[2]] as [number, number, number]),
  ];
  let target = 0, jumpHold = 0, airJump = 0, climbed = false;
  for (let i = 0; i < 60 * 90 && !climbed; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    const t = targets[target] as [number, number, number];
    if (g.grounded && Math.abs(feetH - t[1]) < 8 &&
        cx > t[0] - 12 && cx < t[0] + t[2] + 12) {
      if (target === targets.length - 1) { climbed = true; break; }
      target++;
      continue;
    }
    const tx = t[0] + t[2] / 2;
    if (g.grounded) {
      airJump = 0;
      if (jumpHold === 0 && feetH < t[1] - 24 &&
          Math.abs(cx - tx) < 190)
        jumpHold = 16;
    } else if (jumpHold === 0 && airJump < 2 &&
        g.vy > 60 && feetH < t[1] - 50) {
      jumpHold = 12; airJump++;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: cx > tx + 6, right: cx < tx - 6, jump });
  }
  check("1F 実入力で入口の石段から上の道を登れる", climbed,
    `cx=${Math.round(g.px + 17 - S)} h=${Math.round(F - (g.py + 44))}`);
  // 地面へ降りて東へ歩き、技の壁（3600）の手前まで
  let east = false, jh = 0;
  for (let i = 0; i < 60 * 90 && !east; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (cx > 3300 && feetH < 70) { east = true; break; }
    if (g.grounded && feetH > 70) { step(g, { down: true }); continue; }
    if (g.grounded && Math.abs(g.vx) < 35 && jh === 0) jh = 14;
    const jump = jh > 0;
    if (jh > 0) jh--;
    step(g, { right: true, jump });
  }
  check("1F 実入力で下の道を歩いて技の壁の手前へ届く", east,
    `cx=${Math.round(g.px + 17 - S)}`);
  let back = false;
  jh = 0;
  for (let i = 0; i < 60 * 90 && !back; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (cx < 60 && feetH < 70) { back = true; break; }
    if (g.grounded && feetH > 70) { step(g, { down: true }); continue; }
    if (g.grounded && Math.abs(g.vx) < 35 && jh === 0) jh = 14;
    const jump = jh > 0;
    if (jh > 0) jh--;
    step(g, { left: true, jump });
  }
  check("1F 実入力で歩いて入口へ帰れる", back,
    `cx=${Math.round(g.px + 17 - S)}`);
}
{
  const g = makeGame([]);
  const S = 3360, F = 700;
  place(g, S + 2400, F);
  let jumpHold = 0, maxCx = 0;
  for (let i = 0; i < 60 * 25; i++) {
    maxCx = Math.max(maxCx, g.px + 17 - S);
    if (g.grounded && jumpHold === 0 && Math.abs(g.vx) < 40)
      jumpHold = 16;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { right: true, jump });
  }
  check("技なしでは技の壁を越えられない", maxCx < 3650,
    `maxCx=${Math.round(maxCx)}`);
}

// 撮影用一時コード残存0件・誘導文字なし
check("撮影用一時コードが残っていない",
  !gameSrc.includes("SHOTENT") && !gameSrc.includes("SHOTFORK"));
check("入口の分岐が地形として描かれる",
  gameSrc.includes("入口の分岐") && gameSrc.includes("分岐の石段"));

coreRegression();
finish();
