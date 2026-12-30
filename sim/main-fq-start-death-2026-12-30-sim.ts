// F攻撃・Qロープ分離と開始直後死亡の計測
// (2026-12-30 パケット main-fq-start-death)。
// 実キーイベント(onKeyDown)で判定する。Qは押下イベント
// そのもので発動しなければならない: 以前はupdate()内の
// ポーリングだけだったため、フレーム間に始まって終わる
// 短いQ押下が消え、実画面でロープが出なかった。
// 開始直後は全階の登り(工房)・周回(門)・探索(入口)で
// 静止3秒+右歩き5秒の死亡0と最寄り棘距離を数値で固定。
//
//   bun sim/main-fq-start-death-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const ALL = ["double", "triple", "dash", "glide", "rope"];
function press(g: any, key: string) {
  g.onKeyDown({ key, target: null, preventDefault() {},
    repeat: false, timeStamp: 0, shiftKey: false });
}
function release(g: any, key: string) {
  g.onKeyUp({ key, target: null, preventDefault() {} });
}
function nearestSpike(g: any, x: number, y: number) {
  let best = { d: 1e9, dx: 0, dy: 0 };
  for (const s of g.scene.spikes) {
    if (s.arena) continue;
    const dx = Math.max(s.x - x, 0, x - (s.x + s.w));
    const dy = Math.max(s.y - y, 0, y - (s.y + s.h));
    const d = Math.hypot(dx, dy);
    if (d < best.d) best = { d: Math.round(d),
      dx: Math.round(dx), dy: Math.round(dy) };
  }
  return best;
}

// ---- F/Q分離: 押下イベントそのもので判定 ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.moveTo(1756, 700); g.districtId = 1;
  for (let i = 0; i < 30; i++) step(g, {});
  press(g, "f");
  check("塔・所持: F押下でロープは掛からず攻撃も出ない",
    !g.ropeAnchor && g.projectiles.length === 0 &&
    g.swings.length === 0,
    `rope=${!!g.ropeAnchor} proj=${g.projectiles.length}`);
  release(g, "f");
  // フレームを進めずに判定するのが要点 (短い押下の再現)
  press(g, "q");
  check("塔・所持: Q押下そのものでロープが掛かり攻撃は出ない",
    !!g.ropeAnchor && g.projectiles.length === 0 &&
    g.swings.length === 0 && g.fireCd === 0,
    `anchor=${JSON.stringify(g.ropeAnchor)}`);
  release(g, "q");
  for (let i = 0; i < 30; i++) step(g, {});
  check("塔・所持: Q離し後も二重トグルで外れない",
    !!g.ropeAnchor, `rope=${!!g.ropeAnchor}`);
  press(g, "q");
  check("塔・所持: Q再押下で離れる", !g.ropeAnchor, "");
  release(g, "q");
  // 壊した入力: FとQを入れ替えた期待は赤になる
  press(g, "f");
  const swappedExpectation = !!g.ropeAnchor; // Fでロープ、は誤り
  release(g, "f");
  check("壊した入力: Fでロープが掛かる期待は赤",
    swappedExpectation === false, "");
}
for (const [label, techs, off] of [
  ["未購入", ["double"], []],
  ["OFF", ALL, ["rope"]],
] as any[]) {
  const g: any = makeGame(techs, off);
  g.moveTo(1756, 700); g.districtId = 1;
  for (let i = 0; i < 30; i++) step(g, {});
  press(g, "q");
  check(`塔・${label}: Qで何も起きない`,
    !g.ropeAnchor && g.projectiles.length === 0 &&
    g.swings.length === 0, `rope=${!!g.ropeAnchor}`);
  release(g, "q");
  press(g, "f");
  check(`塔・${label}: Fでロープは掛からない`,
    !g.ropeAnchor, "");
  release(g, "f");
}
// 掛け先の種類: 工房の棚/ブロック・建物・探索の岩・
// 周回の壁・5階煙突。結晶は無く点線表示も無い。
{
  const spots: [string, number, number, number][] = [
    ["工房の棚・ブロック", 1756, 700, 1],
    ["ギャンブルホールの建物", 980, 700, 1],
    ["探索入口の岩地形", 3420, 700, 1],
    ["4階周回の壁", 2070, -5150, 4],
    ["5階煙突の壁", 2229, -7720, 5],
  ];
  for (const [name, x, fy, f] of spots) {
    const g: any = makeGame(ALL);
    g.save.cleared = [1, 2, 3, 4, 5, 6];
    g.moveTo(x, fy); g.districtId = f;
    for (let i = 0; i < 10; i++) step(g, {});
    press(g, "q");
    check(`掛け先: ${name}へQで掛かる`, !!g.ropeAnchor,
      `anchor=${JSON.stringify(g.ropeAnchor)}`);
    release(g, "q");
  }
  const g: any = makeGame(ALL);
  check("結晶は無い (ropeAnchors空)", g.ropeAnchors().length === 0, "");
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const drawRope = src.slice(src.indexOf("private drawRope()"),
    src.indexOf("private drawGhosts()"));
  check("ロープ描画 (drawRope) に点線が無く実線1本",
    drawRope.length > 0 && !/setLineDash/.test(drawRope) &&
    (drawRope.match(/ctx\.stroke\(\)/g) ?? []).length === 1, "");
}

// ---- 開始直後: 全階 静止+右歩きで死亡0 ----
const table: string[] = [];
{
  const g0: any = makeGame(ALL);
  for (const cs of g0.scene.courseStarts) {
    const g: any = makeGame(ALL);
    g.save.cleared = [1, 2, 3, 4, 5, 6];
    g.enterCourse(cs.courseId, true);
    for (let i = 0; i < 180; i++) step(g, {});
    let touches = 0, prevInv = 0, first = -1;
    for (let i = 0; i < 300; i++) {
      step(g, { right: true });
      if (g.invuln > prevInv + 0.01) {
        touches++; if (first < 0) first = i / 60;
      }
      prevInv = g.invuln;
    }
    const near = nearestSpike(g0, cs.runX, cs.floorY);
    table.push(`周回${cs.courseId}階 開始x=${cs.runX} ` +
      `最寄り棘=${near.d}px(dx${near.dx},dy${near.dy}) ` +
      `右歩き5秒 棘接触=${touches}` +
      (first >= 0 ? ` 初接触=${first.toFixed(2)}秒` : "") +
      ` 死亡=${g.deaths}`);
    check(`周回${cs.courseId}階: 開始直後に死なない`,
      g.deaths === 0, table[table.length - 1] as string);
    if (cs.courseId !== 4)
      check(`周回${cs.courseId}階: 右歩き5秒で棘に触れない`,
        touches === 0, `touches=${touches}`);
    else
      // 4階だけはダッシュの棘床が門の先にある。触れても
      // 死なず足場へ戻るだけであることを固定する
      check("周回4階: 棘床に触れても死亡0で足場へ戻る",
        g.deaths === 0 && touches > 0 && first > 0.5,
        `touches=${touches} first=${first.toFixed(2)}s`);
  }
  for (let f = 1; f <= 6; f++) {
    const fy = g0.floorYOf(f), ex = g0.exploreStartX(f);
    const g: any = makeGame(ALL);
    g.save.cleared = [1, 2, 3, 4, 5, 6];
    g.moveTo(ex + 60, fy); g.districtId = f;
    for (let i = 0; i < 180; i++) step(g, {});
    let touches = 0, prevInv = 0;
    for (let i = 0; i < 300; i++) {
      step(g, { right: true });
      if (g.invuln > prevInv + 0.01) touches++;
      prevInv = g.invuln;
    }
    const near = nearestSpike(g0, ex, fy);
    table.push(`探索${f}階 入口x=${ex} 最寄り棘=${near.d}px ` +
      `右歩き5秒 棘接触=${touches} 死亡=${g.deaths} ` +
      `接地=${g.grounded}`);
    check(`探索${f}階: 入口直後に死なず棘にも触れない`,
      g.deaths === 0 && touches === 0 && g.grounded,
      table[table.length - 1] as string);
    // 登り: 工房スポーン
    const cs = g0.scene.courseStarts.find(
      (c: any) => c.courseId === f);
    const h: any = makeGame(ALL);
    h.save.cleared = [1, 2, 3, 4, 5, 6];
    h.moveTo(cs.spawnX, fy); h.districtId = f;
    for (let i = 0; i < 180; i++) step(h, {});
    let t2 = 0, p2 = 0;
    for (let i = 0; i < 120; i++) {
      step(h, { right: true });
      if (h.invuln > p2 + 0.01) t2++;
      p2 = h.invuln;
    }
    const nearS = nearestSpike(g0, cs.spawnX, fy);
    table.push(`登り${f}階 工房x=${cs.spawnX} ` +
      `最寄り棘=${nearS.d}px(dx${nearS.dx},dy${nearS.dy}) ` +
      `静止3秒+右歩き2秒 棘接触=${t2} 死亡=${h.deaths}`);
    check(`登り${f}階: 工房開始直後に死なない`,
      h.deaths === 0, table[table.length - 1] as string);
  }
  // 壊した入力: 開始地点を棘床の真上へずらすと接触が
  // 検出される (判定が常に緑ではないこと)
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.enterCourse(4, true);
  g.px = 2360 + 100; g.py = -5150 - 44; // 棘床の真上
  let touches = 0, prevInv = 0;
  for (let i = 0; i < 120; i++) {
    step(g, { right: true });
    if (g.invuln > prevInv + 0.01) touches++;
    prevInv = g.invuln;
  }
  check("壊した入力: 開始を棘床へずらすと接触を検出する",
    touches > 0, `touches=${touches}`);
}
console.log("--- 開始直後 数値表 ---");
for (const row of table) console.log(row);

coreRegression();
finish();
