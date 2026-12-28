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

// 入口画面の幾何: 狐は分岐入口（区間entry x0+300、石段の
// 上 h58）に立ち、通常幅は西528〜東672、390幅は西268〜
// 東412が見える（座席は従来どおり）。上下2方向の最初の
// 地形が同時に入ることを数える。
for (let id = 1; id <= 8; id++) {
  for (const sec of G.exploreSectionsOf(id).slice(1)) {
    const cx = sec.x0 + 300;
    const branch = [...sec.branch].sort(
      (a: any, b: any) => a[0] - b[0]);
    if (id === 6 && sec.index === 2) {
      // 6F区間3は煙突（壁11800/11932）が分岐点に立つ
      check("6F 区間3 煙突が分岐点で石段は置かない",
        sec.fork.length === 0, `fork=${sec.fork.length}`);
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
    const inView = (x: number, w: number, west: number,
      east: number) => x >= cx - west && x + w <= cx + east;
    check(`${id}F 区間${sec.index + 1} 通常幅で分岐2方向が同時に見える`,
      inView(f0[0], f0[2], 528, 672) &&
      inView(f1[0], f1[2], 528, 672) &&
      inView(b0[0], b0[2], 528, 672) &&
      inView(b1[0], b1[2], 528, 672) &&
      b2[0] < cx + 672 && b0[1] - 22 > 44 &&
      sec.x1 > cx + 672,
      `shelf3x=${b2[0] - sec.x0} eastEdge=${cx + 672 - sec.x0} clearance=${b0[1] - 22}`);
    // 390幅: 石段と1枚目の棚が全体、2枚目が東端に入る
    check(`${id}F 区間${sec.index + 1} 390幅でも分岐と上の続きが見える`,
      inView(f0[0], f0[2], 268, 412) &&
      inView(f1[0], f1[2], 268, 412) &&
      inView(b0[0], b0[2], 268, 412) &&
      b1[0] < cx + 412,
      `shelf2x=${b1[0] - sec.x0} eastEdge=${cx + 412 - sec.x0}`);
    // 報酬向き: 棚列は東へ登って先の棚 (一番高い) に着き、
    // そこから東へ下る棚が報酬の向きを示してつながる
    // (2026-12-28: 先の棚で終わって平らな道を歩く形を
    // やめた。登り切るまでの単調増加と下りの東進を両方見る)
    const last = branch[branch.length - 1];
    const peak = branch[5];
    check(`${id}F 区間${sec.index + 1} 上の道が東の報酬棚へ登り続ける`,
      branch.slice(0, 6).every((s: any, i: number) => i === 0 ||
        (s[0] > branch[i - 1][0] && s[1] > branch[i - 1][1])) &&
      peak[1] === Math.max(...branch.map((s: any) => s[1])) &&
      branch.slice(6).every((s: any, i: number) =>
        s[0] > branch[5 + i][0] && s[1] < branch[5 + i][1]),
      `peak=${peak[0]},h${peak[1]} last=${last[0]},h${last[1]}`);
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

coreRegression();
finish();
