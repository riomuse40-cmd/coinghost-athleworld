// 右側探索の分岐の棚列と報酬方向の読みやすさ
// (2026-12-26, SPEC-2026-12-24.2,
// packet main-explore-readability-2026-12-26)。
// 是正前: 分岐棚は間隔420・同幅・同上昇150の均一な平棚列で、
// 分岐入口（1枚目の棚の中心、見える幅1200）から次の棚は
// 1枚しか読めず、3Fは幅560が間隔420より広く重なって
// 一枚の長い平棚に見えた。入口棚も間隔約600で次が見えない。
// 背景の山は半透明で太陽の光が透け、中央だけ明るく割れて見えた。
// 是正後: 分岐入口画面で次の棚が2枚以上見え、棚の幅・上昇が
// ばらけて形が違い、重なりがなく、報酬のある東へ登る向きが
// 棚列そのもので読める。山は不透明で割れず、太陽は1つ。
// 実入力で1F分岐を登って報酬地点へ行き、歩いて帰れること、
// 技なしでは技の壁を越えられないことも直接assertする。
//
//   bun sim/main-explore-readability-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, step, place, check, finish, ALL_TECHS }
  from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// 見える幅は不変（通常幅1200相当・390幅680相当）
{
  const vw = (w: number, h: number) =>
    Math.round(w / G.cameraViewScale(w, h));
  check("見える幅 通常幅1200・390幅680のまま",
    vw(1280, 800) === 1200 && vw(390, 844) === 680,
    `1280=${vw(1280, 800)} 390=${vw(390, 844)}`);
}

// 入口画面で見える次の棚: 狐が1枚目の棚の中心にいる画面
// （見える幅1200・高さ750、地面が下端近く）で、幅の半分以上が
// 画面に入り高さ640以下の棚を数える
const visibleNext = (shelves: any[]) => {
  const first = shelves[0];
  const cx = first[0] + first[2] / 2;
  return shelves.slice(1).filter((s: any) => {
    const overlap = Math.min(s[0] + s[2], cx + 600) -
      Math.max(s[0], cx - 600);
    return overlap >= s[2] * 0.5 && s[1] <= 640;
  }).length;
};

for (let id = 1; id <= 8; id++) {
  const sections = G.exploreSectionsOf(id);
  for (const sec of sections.slice(1)) {
    const branch = [...sec.branch].sort((a: any, b: any) => a[0] - b[0]);
    const next = visibleNext(branch);
    check(`${id}F 区間${sec.index + 1} 分岐入口で次の棚が2枚以上見える`,
      next >= 2, `next=${next} shelves=${branch.length}`);
    const widths = new Set(branch.map((s: any) => s[2]));
    const rises = new Set(branch.slice(1).map(
      (s: any, i: number) => s[1] - branch[i][1]));
    check(`${id}F 区間${sec.index + 1} 棚の幅と上昇が均一でない`,
      widths.size >= 3 && rises.size >= 3,
      `widths=${[...widths].join("/")} rises=${[...rises].join("/")}`);
    let minGap = Infinity, maxW = 0;
    for (let i = 1; i < branch.length; i++)
      minGap = Math.min(minGap,
        branch[i][0] - (branch[i - 1][0] + branch[i - 1][2]));
    for (const s of branch) maxW = Math.max(maxW, s[2]);
    check(`${id}F 区間${sec.index + 1} 棚同士が重ならず平棚化しない`,
      minGap >= 24 && maxW <= 340,
      `minGap=${minGap} maxW=${maxW}`);
    // 報酬方向: 棚列は東へ登り、最後の棚が一番高い
    const last = branch[branch.length - 1];
    check(`${id}F 区間${sec.index + 1} 棚列が東へ登って報酬向きが読める`,
      branch.every((s: any, i: number) =>
        i === 0 || (s[0] > branch[i - 1][0] && s[1] > branch[i - 1][1])) &&
      last[1] === Math.max(...branch.map((s: any) => s[1])),
      `last=${last[0]},${last[1]}`);
  }
  // 入口棚（地形表の西端の棚列）も次が読める
  const entry = G.exploreTerrainOf(id).shelves
    .filter((s: any) => s[0] < 2000)
    .sort((a: any, b: any) => a[0] - b[0]);
  const next = visibleNext(entry);
  const widths = new Set(entry.map((s: any) => s[2]));
  check(`${id}F 探索入口で次の棚が2枚以上見え幅がばらける`,
    next >= 2 && widths.size >= 2,
    `next=${next} widths=${[...widths].join("/")}`);
}

// 背景: 太陽は1つ、山は不透明で中央で明暗に割れない
{
  const tile = gameSrc.slice(
    gameSrc.indexOf("private backdropTile"),
    gameSrc.indexOf("private drawBackdropAreaCrossfade"));
  const sunDiscs = (tile.match(/arc\(glowX, glowY/g) ?? []).length;
  check("背景の太陽は1つだけ", sunDiscs === 1, `sun=${sunDiscs}`);
  check("背景の山が半透明でなく中央で割れて見えない",
    /ridge\(430, 190, theme\.far,/.test(tile) &&
    /ridge\(478, 130, theme\.deep,/.test(tile) &&
    !/hexA\(theme\.(far|deep), 0\./.test(tile),
    "ridge fill opaque");
}

// 実入力: 1F区間2の分岐を登って先の隠しコインを取り、
// テレポートなしで歩いて分岐入口へ帰る
{
  const g = makeGame(ALL_TECHS);
  const S = 3360, F = 700;
  const sec = G.exploreSectionsOf(1)[1];
  const branch = [...sec.branch].sort((a: any, b: any) => a[0] - b[0]);
  place(g, S + sec.x0 + 300, F);
  let target = 0, jumpHold = 0, reached = false, airJump = 0;
  for (let i = 0; i < 60 * 90 && !reached; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    const shelf = branch[target];
    if (g.grounded && Math.abs(feetH - shelf[1]) < 6 &&
        cx > shelf[0] - 10 && cx < shelf[0] + shelf[2] + 10) {
      if (target === branch.length - 1) { reached = true; break; }
      target++;
    }
    const t = branch[target];
    const tx = t[0] + t[2] / 2;
    if (g.grounded) {
      airJump = 0;
      if (jumpHold === 0 && feetH < t[1] - 40 &&
          Math.abs(cx - tx) < 150)
        jumpHold = 16;
    } else if (jumpHold === 0 && airJump < 2 &&
        g.vy > 60 && feetH < t[1] - 50) {
      // 落ちかけたら空中ジャンプで棚へ届かせる
      jumpHold = 12; airJump++;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: cx > tx + 6, right: cx < tx - 6, jump });
  }
  check("1F 実入力で分岐棚列を登って先へ届く", reached,
    `target=${target}/${branch.length - 1} cx=${Math.round(g.px + 17 - S)} h=${Math.round(F - (g.py + 44))}`);
  // 降りて西へ歩いて帰る（地面の道）
  let back = false, jumpHold2 = 0;
  for (let i = 0; i < 60 * 60 && !back; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (cx < sec.x0 + 420 && feetH < 60) { back = true; break; }
    if (g.grounded && feetH > 60) { step(g, { down: true }); continue; }
    if (g.grounded && Math.abs(g.vx) < 30 && jumpHold2 === 0)
      jumpHold2 = 12;
    const jump = jumpHold2 > 0;
    if (jumpHold2 > 0) jumpHold2--;
    step(g, { left: true, jump });
  }
  check("1F 実入力で歩いて分岐入口へ帰れる", back,
    `cx=${Math.round(g.px + 17 - S)}`);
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

// 撮影用一時コード残存0件
check("撮影用一時コードが残っていない",
  !gameSrc.includes("SHOTREAD") && !appSrc.includes("SHOTREAD"));

finish();
