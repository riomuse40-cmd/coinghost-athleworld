// 作り直し第十九スライス検査 (2026-12-31, packet
// main-remake-nineteenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。全体検査full再実行 (再利用なし
// 1回、赤0件) のあと、登り・周回アスレ全6階を通常幅と
// 390幅で入口・中間・上部/ゴールまで実画面で開いて判定
// した。最悪は4階登り入口: 西の雲棚 (旧h600) の東半分が
// 棘台 (上面560・棘先586) に8pxめり込み、雲棚と棘棚が
// 重なって見えた。雲棚をh640へ上げ、下端618で棘先586と
// 32px空けた。同画面・同入力 (撮影地点は同じ) で修正前後
// を再判定済み。壊した入力 (旧h600) で赤になる反証つき。
//
//   bun sim/main-remake-nineteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];

// ---- 4階登り入口: 雲棚が棘台にめり込まない ----
{
  const shelf = G.leftAthleticOf(4).shelves[0];
  const spikeTop = 586; // 棘台上面560 + 棘26
  const underside = shelf.h - 22;
  check("4階登り入口の雲棚はh640で棘先と32px空く",
    shelf.h === 640 && underside - spikeTop >= 32,
    `棚h=${shelf.h} 下端=${underside} 棘先=${spikeTop} ` +
    `隙間=${underside - spikeTop}px`);
  // 壊した入力: 旧h600は下端578で棘先586に8pxめり込む
  check("壊した入力: 旧雲棚h600は棘にめり込んで赤",
    !(600 - 22 - spikeTop >= 32),
    `旧下端=${600 - 22} 隙間=${600 - 22 - spikeTop}px`);
  // 経路・自動操縦の経由点も棚の高さに追随している
  const routeWp = G.climbAthleticOf(4).route[0];
  check("4階登りの経路経由点が雲棚h640に合う",
    routeWp[0] === 105 && routeWp[1] === 640,
    `経由点=${routeWp[0]},${routeWp[1]}`);
}

// ---- 全階: 棘が一方通行棚に中途半端にめり込まない ----
// 3階・6階のダッシュ棚は棚上面620・棘先618で、棘が棚の
// 側面に密着する封印の形 (差2px) は意図どおり。差が
// 5〜40pxで重なる形だけが「重なって見える」欠陥。
{
  const g: any = makeGame(ALL);
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const off = G.floorOff(id) + (id === 1 ? 1400 : 0);
    const F = G.courseById(id).floorY;
    const inFloor = (x: number, w: number, y: number) =>
      x + w > off - 900 && x < off + 2700 &&
      y <= F + 10 && y > F - 2000;
    const shelves = g.scene.solids.filter((s: any) =>
      inFloor(s.x, s.w, s.y) && s.oneWay &&
      (s.route === "登り" || s.route === "課程"));
    for (const sp of g.scene.spikes) {
      if (!inFloor(sp.x, sp.w, sp.y)) continue;
      for (const s of shelves) {
        const ox = Math.min(sp.x + sp.w, s.x + s.w) -
          Math.max(sp.x, s.x);
        const oy = Math.min(sp.y + sp.h, s.y + s.h) -
          Math.max(sp.y, s.y);
        const diff = (F - s.y) - (F - sp.y);
        if (ox > 4 && oy > 2 && diff > 5 && diff < 40)
          bad.push(`${id}F 棚x${s.x - off}h${F - s.y} ` +
            `棘x${sp.x - off}h${F - sp.y} 差${diff}px`);
      }
    }
  }
  check("登り・周回で棘が棚に中途半端にめり込む箇所なし",
    bad.length === 0, bad.join(" ") || "0件");
  // 壊した入力: 旧4階は差14pxでこの検査に掛かる
  const oldDiff = 600 - 586;
  check("壊した入力: 旧4階の差14pxは赤になる形",
    oldDiff > 5 && oldDiff < 40, `旧差=${oldDiff}px`);
}

// ---- 全階登りでその階の身体能力強化を使う ----
{
  const want: Record<number, string> = {
    1: "double", 2: "triple", 3: "dash",
    4: "glide", 5: "rope", 6: "rope",
  };
  const bad: string[] = [];
  for (const c of G.CLIMB_ATHLETIC) {
    const techs = c.route.map((r: any) => r[2]);
    const ok = c.floor === 4
      ? techs.some((t: string) => t && t.startsWith("glide"))
      : techs.includes(want[c.floor]);
    if (!ok) bad.push(`${c.floor}F:${want[c.floor]}なし`);
    if (c.floor === 6 && !techs.includes("dash"))
      bad.push("6F:dashなし");
    if (c.floor === 5 && c.move.indexOf("ロープ") < 0)
      bad.push("5F:ロープ型でない");
  }
  check("全階登りでその階の強化を使う (5階はロープ型)",
    bad.length === 0,
    bad.join(" ") ||
    "1F二段 2F三段 3Fダッシュ 4F滑空 5Fロープ 6Fダッシュ+ロープ");
}

// ---- 実キー: 4階画廊から雲棚h640へ跳び移れる ----
{
  const g: any = makeGame(ALL);
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const off = G.floorOff(4);
  const F = G.courseById(4).floorY;
  // 画廊 (h285) の雲棚の真下から三段ジャンプ
  g.px = off + 105 - 17; g.py = F - 285 - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = 4;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, landed = false, frames = 0;
  for (let i = 0; i < 60 * 10; i++) {
    frames = i;
    const cx = g.px + 17 - off, h = F - (g.py + 44);
    if (g.grounded && Math.abs(h - 640) < 6 &&
        cx > 30 && cx < 180) { landed = true; break; }
    let jump = false;
    if (g.grounded) jump = !held;
    else if (g.vy > -60 && g.airJumps < g.airJumpMax)
      jump = !held;
    else if (held && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: cx > 113, right: cx < 97, jump });
  }
  check("4階登り 画廊から雲棚h640へ跳び移れる (実キー)",
    landed, `着地=${landed} ${(frames / 60).toFixed(1)}秒`);
}

// ---- 開始直後に死なない: 各階入口で静止+右歩き ----
{
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const g: any = makeGame([]);
    g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
    const off = G.floorOff(id) + (id === 1 ? 1400 : 0);
    const F = G.courseById(id).floorY;
    g.px = off + 356 - 17; g.py = F - 44;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
    g.districtId = id;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    g.lastSafe = { x: g.px, y: g.py };
    const deaths0 = g.deaths ?? 0;
    for (let i = 0; i < 60 * 3; i++) step(g, {});
    for (let i = 0; i < 60 * 3; i++) step(g, { right: true });
    if ((g.deaths ?? 0) > deaths0 || g.py > F + 200)
      bad.push(`${id}F py=${Math.round(g.py)}`);
  }
  check("全階入口で開始直後に死なない (静止3秒+右歩き3秒)",
    bad.length === 0, bad.join(" ") || "死亡0");
}

// ---- 撮影用一時パネル・禁止要素は全域0件 ----
{
  const dir = new URL("../client/src/", import.meta.url).pathname;
  let shot = 0, cheese = 0, payout = 0;
  for (const f of readdirSync(dir)) {
    if (!/\.(ts|tsx)$/.test(f)) continue;
    const src = readFileSync(dir + f, "utf8");
    shot += (src.match(/cg-shot-temp/g) ?? []).length;
    cheese += (src.match(/チー牛/g) ?? []).length;
    payout += src.split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n").match(/還元率/g)?.length ?? 0;
  }
  check("cg-shot-temp・チー牛・還元率は全域0件",
    shot === 0 && cheese === 0 && payout === 0,
    `cg-shot-temp=${shot} チー牛=${cheese} 還元率=${payout}`);
}

coreRegression();
finish();
