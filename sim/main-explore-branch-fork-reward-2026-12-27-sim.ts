// 探索入口の分岐と報酬向き (2026-12-27,
// SPEC-2026-12-24.2, packet
// main-explore-branch-fork-reward-2026-12-27)。
// 是正前: 全階の分岐入口（区間2入口の地面、通常幅）で
// 地面は一本の平たい線、登る棚は浮いて見えるだけで、
// 道の分かれ目も各分岐先の報酬向きも読めなかった
// （実画面 before-f1〜f8-branch-desktop.png を目視）。
// 是正後: 分岐に石段（h30→h58）が立ち、上の道は石段から
// 分岐棚列（h85→h920、東へ登って隠しコインの棚へ）へ
// 続き、下の道は舗装された地面の道が1枚目の棚の下を
// 東へ抜ける。入口画面で上下2方向と各方向の続きが
// 同時に見えることを全階・全区間で直接assertし、
// 実入力で2階の分岐を両方向とも進んで報酬地点へ行き、
// テレポートなしで歩いて帰れること、技なしでは技の壁を
// 越えられないこともassertする。画面撮影の代替には
// しない（実画面は証拠JSONに目視記録）。
//
//   bun sim/main-explore-branch-fork-reward-2026-12-27-sim.ts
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

// 入口画面の幾何: 狐は分岐入口（区間entry、石段の
// 上）に立ち、通常幅は西528〜東672、390幅は西268〜
// 東412が見える（座席は従来どおり）。上下2方向の最初の
// 地形が同時に入ることを数える。
// 2026-12-30 陳腐化切り分け: 入口1本道化で分岐全体が
// 東へ540px移り entry も x0+840 へ移った (旧期待の
// cx=x0+300 が陳腐化、本体の後退ではない)。幾何は
// そのまま平行移動なので、cx は entry そのもので見る。
type ShelfLike = [number, number, number, ...unknown[]];
const forkViewOk = (cx: number, fork: ShelfLike[],
  branch: ShelfLike[], x1: number) => {
  const [f0, f1] = fork as [ShelfLike, ShelfLike];
  const [b0, b1, b2] = branch as
    [ShelfLike, ShelfLike, ShelfLike];
  const inView = (x: number, w: number, west: number,
    east: number) => x >= cx - west && x + w <= cx + east;
  return {
    normal: inView(f0[0], f0[2], 528, 672) &&
      inView(f1[0], f1[2], 528, 672) &&
      inView(b0[0], b0[2], 528, 672) &&
      inView(b1[0], b1[2], 528, 672) &&
      b2[0] < cx + 672 && b0[1] - 22 > 44 &&
      x1 > cx + 672,
    narrow: inView(f0[0], f0[2], 268, 412) &&
      inView(f1[0], f1[2], 268, 412) &&
      inView(b0[0], b0[2], 268, 412) &&
      b1[0] < cx + 412,
  };
};
// 上の道の形 (2026-12-30): 棚6枚が東へ登り、最後の
// 頂上棚が一番高い。中3枚の緩急で休み棚が1段だけ
// 平ら/最大10px下がる区間がある (区間3・4の作り直し)
// ので、単調増加の旧期待ではなく「休みは1段だけ・
// 下りは10pxまで・他の段は10px以上登る・頂上は最後で
// 厳密に最高」を直接見る。頂上から東の下り棚は
// returnLane (区間2は0枚・区間3は1枚・区間4は2枚) が
// 東へ240px以上ずつ下って報酬の向きを示す。
const climbOk = (branch: ShelfLike[], ret: ShelfLike[],
  index: number) => {
  if (branch.length !== 6) return false;
  const rises = branch.slice(1).map(
    (s, i) => s[1] - (branch[i] as ShelfLike)[1]);
  const rests = rises.filter((r) => r < 10);
  const peak = branch[branch.length - 1] as ShelfLike;
  const eastGaps = branch.slice(1).every((s, i) =>
    s[0] - ((branch[i] as ShelfLike)[0] +
      (branch[i] as ShelfLike)[2]) >= 24);
  const retCount = index === 1 ? 0 : index === 2 ? 1 : 2;
  let prev = peak;
  const retOk = ret.length === retCount && ret.every((s) => {
    const okStep = s[0] - (prev[0] + prev[2]) >= 100 &&
      prev[1] - s[1] >= 240;
    prev = s;
    return okStep;
  });
  return eastGaps &&
    (branch[0] as ShelfLike)[1] === 85 &&
    rests.length <= 1 &&
    rests.every((r) => r >= -10) &&
    peak[1] >= 905 &&
    branch.slice(0, -1).every((s) => s[1] < peak[1]) &&
    retOk;
};
for (let id = 1; id <= 8; id++) {
  for (const sec of G.exploreSectionsOf(id).slice(1)) {
    const cx = sec.entry[0];
    const branch = [...sec.branch].sort(
      (a: any, b: any) => a[0] - b[0]);
    if (id === 6 && sec.index === 2) {
      // 6F区間3は煙突（壁11800/11932）が分岐点に立つ
      check("6F 区間3 煙突が分岐点で石段は置かない",
        sec.fork.length === 0, `fork=${sec.fork.length}`);
      check("6F 区間3 上の道が東の報酬棚へ登り続ける",
        climbOk(branch, sec.returnLane, sec.index),
        `heights=${branch.map((s: any) => s[1]).join("/")}`);
      continue;
    }
    const [f0, f1] = sec.fork;
    const [b0, b1, b2] = branch;
    check(`${id}F 区間${sec.index + 1} 石段が地面の道から棚列へ登る`,
      // 石段の寸法は階・区間で変える (2026-12-28 検査9巡目)。
      // 高さの範囲と最初の棚との間隔24px以上が不変条件
      sec.fork.length === 2 && f0[1] >= 20 && f0[1] <= 28 &&
      f1[1] >= 44 && f1[1] <= 57 && f1[1] - f0[1] >= 20 &&
      f1[1] - f0[1] <= 28 &&
      f0[0] + f0[2] === f1[0] && b0[0] - (f1[0] + f1[2]) >= 24 &&
      f1[1] < b0[1],
      `fork=${JSON.stringify(sec.fork)} first=${b0[0]},h${b0[1]}`);
    // 通常幅: 石段2段と棚2枚が全体、3枚目が東端に入り、
    // 下の道は棚の下（すき間63>狐44）を東端まで抜ける
    const view = forkViewOk(cx, sec.fork, branch, sec.x1);
    check(`${id}F 区間${sec.index + 1} 通常幅で分岐2方向が同時に見える`,
      view.normal,
      `shelf3x=${b2[0] - sec.x0} eastEdge=${cx + 672 - sec.x0} clearance=${b0[1] - 22}`);
    // 390幅: 石段と1枚目の棚が全体、2枚目が東端に入る
    check(`${id}F 区間${sec.index + 1} 390幅でも分岐と上の続きが見える`,
      view.narrow,
      `shelf2x=${b1[0] - sec.x0} eastEdge=${cx + 412 - sec.x0}`);
    // 報酬向き: 棚列は東へ登って頂上棚 (一番高い) に着き、
    // そこから東へ下る棚が報酬の向きを示してつながる
    const last = branch[branch.length - 1];
    check(`${id}F 区間${sec.index + 1} 上の道が東の報酬棚へ登り続ける`,
      climbOk(branch, sec.returnLane, sec.index),
      `heights=${branch.map((s: any) => s[1]).join("/")} ret=${sec.returnLane.map((s: any) => s[1]).join("/")} last=${last[0]},h${last[1]}`);
  }
}

// 実入力パイロット: 目標地形の列を順に踏む
function climbTargets(g: any, S: number, F: number,
  targets: [number, number, number][], seconds = 120) {
  let target = 0, jumpHold = 0, airJump = 0;
  for (let i = 0; i < 60 * seconds; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    const t = targets[target] as [number, number, number];
    if (g.grounded && Math.abs(feetH - t[1]) < 8 &&
        cx > t[0] - 12 && cx < t[0] + t[2] + 12) {
      if (target === targets.length - 1) return true;
      target++;
      continue;
    }
    const tx = t[0] + t[2] / 2;
    if (g.grounded && feetH > t[1] + 24 &&
        cx > t[0] - 40 && cx < t[0] + t[2] + 40) {
      // 目標の上の棚（帰り棚など）に乗ったら降りる
      step(g, { down: true });
      continue;
    }
    if (g.grounded) {
      airJump = 0;
      if (jumpHold === 0 && feetH < t[1] - 24 &&
          Math.abs(cx - tx) < 190)
        jumpHold = 16;
      // 幹道の跳び越え岩 (2026-12-30) に当たって止まったら
      // 跳び越える。旧パイロットは岩の前で永久に止まった
      // (cx=区間入口+24 で停止を実測)。届く条件は不変
      else if (jumpHold === 0 && Math.abs(g.vx) < 35 &&
          Math.abs(cx - tx) > 40)
        jumpHold = 14;
    } else if (jumpHold === 0 && airJump < 2 &&
        g.vy > 60 && feetH < t[1] - 50) {
      jumpHold = 12; airJump++;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: cx > tx + 6, right: cx < tx - 6, jump });
  }
  return false;
}

// 地面の道を歩く: 段差で止まったら跳ぶ
function walkGround(g: any, S: number, F: number,
  toX: number, seconds = 120) {
  let jumpHold = 0;
  for (let i = 0; i < 60 * seconds; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (Math.abs(cx - toX) < 30 && feetH < 70) return true;
    const dir = Math.sign(toX - cx);
    if (g.grounded && jumpHold === 0 &&
        Math.abs(g.vx) < 35 && feetH < 120)
      jumpHold = 14;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  return false;
}

for (const [id, S, F] of [[1, 3360, 700],
  [4, 3980, 700 - 3 * 1950]] as const) {
  const sec = G.exploreSectionsOf(id)[1];
  // 上の分岐: 分岐の西の地面から石段→棚列→報酬棚
  {
    const g = makeGame(ALL_TECHS);
    place(g, S + sec.x0 - 200, F);
    const targets: [number, number, number][] = [
      ...sec.fork,
      ...[...sec.branch].sort((a: any, b: any) => a[0] - b[0])
        .map((s: any) => [s[0], s[1], s[2]] as
          [number, number, number]),
    ];
    const reached = climbTargets(g, S, F, targets);
    check(`${id}F 実入力で石段から上の分岐を登って報酬棚へ届く`,
      reached,
      `cx=${Math.round(g.px + 17 - S)} h=${Math.round(F - (g.py + 44))}`);
    // 降りて西へ歩いて分岐入口へ帰る
    let back = false, jumpHold = 0;
    for (let i = 0; i < 60 * 90 && !back; i++) {
      const cx = g.px + 17 - S, feetH = F - (g.py + 44);
      if (cx < sec.x0 + 60 && feetH < 70) { back = true; break; }
      if (g.grounded && feetH > 70) {
        step(g, { down: true }); continue;
      }
      if (g.grounded && Math.abs(g.vx) < 35 && jumpHold === 0)
        jumpHold = 12;
      const jump = jumpHold > 0;
      if (jumpHold > 0) jumpHold--;
      step(g, { left: true, jump });
    }
    check(`${id}F 実入力で上の分岐から歩いて分岐入口へ帰れる`,
      back, `cx=${Math.round(g.px + 17 - S)}`);
  }
  // 下の分岐: 地面の道を東へ歩いて区間報酬（9500）へ、
  // テレポートなしで西へ歩いて帰る
  {
    const g = makeGame(ALL_TECHS);
    place(g, S + sec.x0 - 200, F);
    const east = walkGround(g, S, F, sec.reward[0]);
    check(`${id}F 実入力で下の道を歩いて報酬地点へ届く`,
      east, `cx=${Math.round(g.px + 17 - S)} reward=${sec.reward[0]}`);
    const west = walkGround(g, S, F, sec.x0 - 200);
    check(`${id}F 実入力で下の道を歩いて分岐入口へ帰れる`,
      west, `cx=${Math.round(g.px + 17 - S)}`);
  }
}

// 技なしでは1Fの技の壁（二段ジャンプの壁）を越えられない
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
  !gameSrc.includes("SHOTFORK") && !gameSrc.includes("SHOTREAD"));
check("分岐の石段と舗装の道が地形として描かれる",
  gameSrc.includes("分岐の石段") &&
  gameSrc.includes("探索の道"));

// 壊した入力: 置換条件がそれぞれ赤になる
{
  const sec = G.exploreSectionsOf(1)[2] as any;
  const branch = [...sec.branch].sort(
    (a: any, b: any) => a[0] - b[0]);
  const shifted = branch.map((s: any, i: number) =>
    i >= 1 ? [s[0] + 600, s[1], s[2], s[3]] : s);
  const v = forkViewOk(sec.entry[0], sec.fork, shifted, sec.x1);
  check("壊した入力: 棚列が東へずれると入口画面は赤",
    !v.normal && !v.narrow);
  const twoRests = branch.map((s: any, i: number) =>
    i === 3 ? [s[0], branch[2][1] - 5, s[2], s[3]] :
    i === 4 ? [s[0], branch[2][1] - 8, s[2], s[3]] : s);
  check("壊した入力: 休み棚が2段あると登りは赤",
    !climbOk(twoRests, sec.returnLane, sec.index));
  const peakDown = branch.map((s: any, i: number) =>
    i === branch.length - 1 ? [s[0], 700, s[2], s[3]] : s);
  check("壊した入力: 頂上が最後で最高でないと赤",
    !climbOk(peakDown, sec.returnLane, sec.index));
  const retUp = sec.returnLane.map((s: any) =>
    [s[0], 1000, s[2], s[3]]);
  check("壊した入力: 下り棚が登り返すと赤",
    !climbOk(branch, retUp, sec.index));
  check("壊した入力なし: 元の区間は合格のまま",
    climbOk(branch, sec.returnLane, sec.index) &&
    forkViewOk(sec.entry[0], sec.fork, branch, sec.x1).normal);
}

coreRegression();
finish();
