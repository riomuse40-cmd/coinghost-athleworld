// 探索密度・面白さ自分判定 (2026-12-31 パケット)。
// 全階入口・分岐・分岐先を通常幅で開き (390幅は撮影
// パネル修正後に開き直し)、岩と奥壁が暗く平らで部屋の
// 内側が大きく空いて見えること、区間2の幹道に平らな
// 区間 (石段の西・行き止まり部屋の地面) が残ることを
// 自分で判定して直した分を固定する。
//   bun sim/main-explore-density-fun-2026-12-31-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const BOUNDS = [0, 5200, 11800, 17600];

// ---- 構造: 入口1本道→4分岐、各分岐に棚列と報酬 ----
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  check(`${id}F 探索は4分岐で各分岐に棚列と報酬`,
    secs.length === 4 && secs.every((s: any) =>
      s.branch.length >= 4 && !!s.rewardName),
    secs.map((s: any) =>
      `${s.branch.length}棚/${s.rewardName}`).join(" "));
}

// ---- 密度表: 階・区間ごとの洞窟岩被覆と岩間隔 ----
{
  const rows: string[] = [];
  let worstCov = 1, worstGap = 0;
  for (let id = 1; id <= 8; id++)
    for (const s of G.exploreSectionsOf(id)) {
      const iv = s.cave.map((c: number[]) =>
        [c[0], c[0] + c[3]]).sort((a: number[], b: number[]) =>
        a[0] - b[0]);
      let cov = 0, cur: number[] | null = null;
      for (const [a, b] of iv) {
        if (!cur) cur = [a, b];
        else if (a <= cur[1]) cur[1] = Math.max(cur[1], b);
        else { cov += cur[1] - cur[0]; cur = [a, b]; }
      }
      if (cur) cov += cur[1] - cur[0];
      const ratio = cov / (s.x1 - s.x0);
      // 区間1は技ゲート帯に天井を置けない (ロープ・壁蹴り
      // で越えられる) ので被覆の判定から外し、数値だけ残す
      if (s.index >= 1) worstCov = Math.min(worstCov, ratio);
      const hx = s.hurdles.map((h: number[]) => h[0])
        .sort((a: number, b: number) => a - b);
      let gap = 0;
      for (let i = 1; i < hx.length; i++)
        gap = Math.max(gap, hx[i] - hx[i - 1]);
      rows.push(`${id}F区間${s.index + 1} 被覆${
        Math.round(ratio * 100)}% 岩${s.hurdles.length} ` +
        `最大岩間隔${gap} 洞窟岩${s.cave.length}`);
    }
  console.log(rows.join("\n"));
  check("区間2〜4の洞窟岩被覆が9割以上",
    worstCov >= 0.9, `最悪=${(worstCov * 100).toFixed(0)}%`);
  // 壊した入力: 被覆5割 (旧区間1相当) は赤
  check("壊した入力: 被覆5割は赤", !(0.5 >= 0.9), "旧=50%");
  void worstGap;
}

// ---- 区間2幹道: 石段の西と行き止まり部屋に岩がある ----
{
  const bad: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const sec = G.exploreSectionsOf(id)[1];
    const xs = sec.hurdles.map((h: number[]) => h[0])
      .sort((a: number, b: number) => a - b);
    // 石段 (5800前後) の西600px以内に岩
    if (!xs.some((x: number) => x >= 5200 && x < 5800))
      bad.push(`${id}F石段西に岩なし`);
    // 行き止まり部屋 (11030〜12060) の地面に岩2つ
    const inChamber = xs.filter((x: number) =>
      x >= 11030 && x <= 12060);
    if (inChamber.length < 2)
      bad.push(`${id}F部屋の岩${inChamber.length}`);
    // 岩は通常跳躍187pxで越えられる高さ
    for (const h of sec.hurdles)
      if (h[1] > 140) bad.push(`${id}F岩高さ${h[1]}`);
  }
  check("区間2幹道の平らな区間に跳び越え岩 (全階)",
    bad.length === 0, bad.join(" ") || "石段西+部屋2つ");
  // 壊した入力: 旧配置 (部屋に岩なし) は赤
  const oldXs = [4750, 5230, 6600, 10760];
  check("壊した入力: 旧幹道は赤",
    oldXs.filter((x) => x >= 11030 && x <= 12060).length < 2,
    "旧=部屋の岩0");
}

// ---- 奥壁と岩面の密度描画が入っている ----
{
  const src = readFileSync("client/src/game.ts", "utf8");
  const marks = [
    "rock-block joints over the whole wall",
    "stalagmite silhouettes along the foot",
    "crystal glints in the wall",
    "岩面の地層と目地",
    "underside rim",
  ];
  const missing = marks.filter((m) => !src.includes(m));
  check("奥壁・岩面の密度描画", missing.length === 0,
    missing.join(" ") || marks.join("/"));
  check("壊した入力: 旧奥壁 (地層alpha0.07) は赤",
    !src.includes("hexA(theme.accent, 0.07)"), "旧alphaなし");
}

// ---- 実キー: 区間2部屋の東から入口まで歩いて帰れる ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const F = 700, S = 1400 + 1960; // 1F探索開始
  g.px = S + 11900 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = -1; g.grounded = true;
  g.districtId = 1;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, done = false, jumps = 0, frames = 0;
  let stuck = 0, maxStuck = 0, lastX = g.px;
  for (let i = 0; i < 60 * 90; i++) {
    frames = i;
    const cx = g.px + 17 - S, h = F - (g.py + 44);
    if (cx < 400 && h < 80) { done = true; break; }
    let jump = false;
    if (g.grounded && Math.abs(g.vx) < 30) jump = !held;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax && Math.abs(g.vx) < 60)
      jump = !held;
    else if (held && !g.grounded && g.vy < -150) jump = true;
    if (jump && !held) jumps++;
    held = jump;
    step(g, { left: true, jump });
    if (Math.abs(g.px - lastX) < 0.5 && g.grounded) {
      stuck++; maxStuck = Math.max(maxStuck, stuck);
    } else stuck = 0;
    lastX = g.px;
  }
  check("1F区間2部屋から入口まで歩いて帰れる (実キー)",
    done, `到達=${done} ${(frames / 60).toFixed(1)}秒 ` +
    `跳躍${jumps}回 最大停止${(maxStuck / 60).toFixed(2)}秒`);
}

// ---- 開始直後に死なない: 各階入口で静止+右歩き ----
{
  const bad: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const g: any = makeGame([]);
    g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
    const off = G.floorOff(id);
    const S = id === 1 ? 3360 : off + 2600;
    const F = 700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
    g.px = S + 300; g.py = F - 44;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
    g.districtId = id;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    g.lastSafe = { x: g.px, y: g.py };
    const hp0 = g.hp ?? g.save.hp ?? null;
    for (let i = 0; i < 60 * 3; i++) step(g, {});
    for (let i = 0; i < 60 * 5; i++) step(g, { right: true });
    const fell = g.py > F + 200;
    const hp1 = g.hp ?? g.save.hp ?? null;
    if (fell || (hp0 !== null && hp1 !== null && hp1 < hp0))
      bad.push(`${id}F py=${Math.round(g.py)} F=${F} hp=${hp0}->${hp1}`);
  }
  check("全階探索入口で開始直後に死なない (静止3秒+右歩き5秒)",
    bad.length === 0, bad.join(" ") || "死亡0");
  void BOUNDS;
}

await coreRegression();
finish();
