// 全範囲検査29巡目 (2026-12-29): 全階の周回アスレ。
// 1-6階＋秘回廊の7コースについて、背景が真っ黒でないか、
// 棘の歯の太さが時間・負荷で変わらないか、ゴール棚の
// 見た目の端と判定の端が一致するか（棚の西で落ちても
// 数えない・橋の下は数えない・棚に立てば必ず数える）、
// 門を戻る／屋根へ出る／地図移動／離脱でタイマーが
// 残らないか、周回区画の地形の重なり（貫通）と無駄地形、
// 影狐の自動周回と最速タイム表示（下限なし）を全数数える。
// 失点は1件: 4階・6階のゴール判定の西端が実際の棚の
// 西端より38px／54px西にあり、棚に届かず西で落ちても
// ゴールになっていた。判定の西端を棚の西端に揃えた。
// 経済定数・価格・セーブ形式・カメラの見える範囲は不変。
//
//   bun sim/main-inspection-round29-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// 1. 総数・経済定数
{
  const g: any = makeGame([]);
  check("周回は7コース（1-6階＋秘回廊）・開始地点7件",
    G.ALL_COURSES.length === 7 &&
    g.scene.courseStarts.length === 7 &&
    g.scene.courseStarts.every((cs: any, i: number) =>
      cs.courseId === i + 1),
    g.scene.courseStarts.map((cs: any) => cs.courseId).join("/"));
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("周回基礎27枚系列・影狐55%・祭壇3,000万×7/Lvは不変",
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000, clear.join("/"));
  const econOk = (c: number[]) => JSON.stringify(c) ===
    JSON.stringify([27, 405, 1800, 10500, 33000, 90000]);
  check("壊した入力（基礎41）を判定が赤にする",
    econOk(clear) && !econOk([41, ...clear.slice(1)]), "");
}

// 2. 背景: 全コースの空が真っ黒でなく階ごとに違う
{
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) +
      0.0722 * (n & 255);
  };
  const themes = [...gameSrc.matchAll(
    /skyTop: "(#[0-9a-f]{6})", skyBot: "(#[0-9a-f]{6})", flat: "(#[0-9a-f]{6})"/g,
  )].map((m) => ({ top: m[1] as string, bot: m[2] as string,
    flat: m[3] as string }));
  // 先頭9件 = 工房(=1階)・2-8階・決闘場
  const courseThemes = themes.slice(0, 8);
  check("全階の空（上・下・軽量flat）が真っ黒でない",
    courseThemes.length === 8 &&
    courseThemes.every((t) => lum(t.bot) > 40 &&
      lum(t.top) > 12 && lum(t.flat) > 12),
    courseThemes.map((t) =>
      `${Math.round(lum(t.top))}/${Math.round(lum(t.bot))}`).join(" "));
  const bots = new Set(courseThemes.map((t) => t.bot));
  check("空の下色は全階で違う（周回背景が階ごとに読める）",
    bots.size === 8, [...bots].join(" "));
  const lumOk = (hex: string) => lum(hex) > 40;
  check("壊した入力（真っ黒#000000）を判定が赤にする",
    lumOk("#2e7d6b") && !lumOk("#000000"), "");
}

// 3. 棘: 歯の太さは時間・負荷で変わらず、床は支えに密着
{
  const spikeBlock = gameSrc.slice(
    gameSrc.indexOf("for (const sp of spikeSeen)"),
    gameSrc.indexOf("spikeSprites.set") + 200)
    .split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  check("棘は(w,h)だけの焼き付け絵・歯の間隔22px固定・時間/負荷の項なし",
    spikeBlock.includes("const key = `${sp.w}x${sp.h}`") &&
    spikeBlock.includes("const w = 22;") &&
    spikeBlock.includes("const toothH = Math.min(26, sp.h);") &&
    !/this\.time|Date\.now|shedding|fxLevel|quality/.test(spikeBlock),
    "");
  const g: any = makeGame([]);
  let beds = 0, unsupported = 0;
  for (const cs of g.scene.courseStarts) {
    const off = cs.courseId === 1 ? 1400 : G.floorOff(cs.courseId);
    for (const sp of g.scene.spikes) {
      if (sp.x + sp.w <= off + 700 || sp.x >= off + 1650 ||
          sp.y <= cs.floorY - 1080 || sp.y >= cs.floorY + 50) continue;
      beds++;
      const sup = g.scene.solids.some((s: any) =>
        Math.abs(s.y - (sp.y + sp.h)) <= 2 &&
        s.x < sp.x + sp.w && s.x + s.w > sp.x);
      if (!sup) unsupported++;
    }
  }
  check("周回区画の棘床は全て支えに密着（浮いた棘なし）",
    beds > 0 && unsupported === 0, `棘床${beds} 支えなし${unsupported}`);
}

// 4. ゴール棚: 見た目の上面の端と判定の端が一致する
const surfaceOf = (g: any, cs: any) => {
  const tops = g.scene.solids
    .filter((s: any) => Math.abs(s.y - cs.goalY) < 1 &&
      s.x + s.w > cs.goalMinX - 120 && s.x < cs.goalMaxX + 120)
    .map((s: any) => [s.x, s.x + s.w] as [number, number])
    .sort((a: any, b: any) => a[0] - b[0]);
  // 判定範囲と重なる上面から、隙間なく続く範囲だけを棚とする
  let west = Infinity, east = -Infinity;
  for (const [a, b] of tops)
    if (b > cs.goalMinX && a < cs.goalMaxX) {
      west = Math.min(west, a); east = Math.max(east, b);
    }
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, b] of tops)
      if (a <= east + 1 && b >= west - 1 &&
          (a < west || b > east)) {
        west = Math.min(west, a); east = Math.max(east, b);
        grew = true;
      }
  }
  return { west, east, tops };
};
{
  const g: any = makeGame([]);
  const rows: string[] = [];
  let ok = true;
  for (const cs of g.scene.courseStarts) {
    const { west, east } = surfaceOf(g, cs);
    rows.push(`${cs.courseId}階 棚${west}..${east} 判定${cs.goalMinX}..${cs.goalMaxX}`);
    if (west !== cs.goalMinX || east !== cs.goalMaxX) ok = false;
  }
  check("全7コースでゴール棚の上面の端＝判定の端", ok, rows.join(" / "));
  const edgeOk = (west: number, min: number) => west === min;
  check("壊した入力（判定が38px西）を判定が赤にする",
    edgeOk(1368, 1368) && !edgeOk(1368, 1330), "");
}

// 5. ゴール判定の純粋関数: 棚の上だけ数える
{
  const g: any = makeGame([]);
  let ok = true; const rows: string[] = [];
  for (const cs of g.scene.courseStarts) {
    const mid = (cs.goalMinX + cs.goalMaxX) / 2;
    const onLedge = G.goalTouched(mid, mid, cs.goalY - 44,
      cs.goalY - 44, true, cs.goalX, cs.goalY,
      cs.goalMinX, cs.goalMaxX);
    const fallingOn = G.goalTouched(mid, mid, cs.goalY - 80,
      cs.goalY - 46, false, cs.goalX, cs.goalY,
      cs.goalMinX, cs.goalMaxX);
    const westMiss = G.goalTouched(cs.goalMinX - 60,
      cs.goalMinX - 60, cs.goalY - 80, cs.goalY - 46, false,
      cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    const underBridge = G.goalTouched(mid, mid, cs.goalY + 60,
      cs.goalY + 60, true, cs.goalX, cs.goalY,
      cs.goalMinX, cs.goalMaxX);
    const eastMiss = G.goalTouched(cs.goalMaxX + 60,
      cs.goalMaxX + 60, cs.goalY - 80, cs.goalY - 46, false,
      cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
    rows.push(`${cs.courseId}階 立${onLedge ? 1 : 0} 落${fallingOn ? 1 : 0}` +
      ` 西外${westMiss ? 1 : 0} 下${underBridge ? 1 : 0} 東外${eastMiss ? 1 : 0}`);
    if (!onLedge || !fallingOn || westMiss || underBridge || eastMiss)
      ok = false;
  }
  check("ゴール判定は棚の上・落下着地だけ（西外/橋下/東外は数えない）",
    ok, rows.join(" / "));
}

// 6. 実入力: 全コースで棚に落ちれば一括報酬＋次の周回が始まる
{
  const rows: string[] = []; let ok = true;
  for (let id = 1; id <= 7; id++) {
    const g: any = makeGame(ALL_TECHS);
    g.save.cleared = [1, 2, 3, 4, 5, 6, 7];
    g.enterCourse(id, true);
    const cs = g.scene.courseStarts[id - 1];
    const before = g.purse(), clears0 = g.save.stats.clears;
    g.timer = 5;
    place(g, (cs.goalMinX + cs.goalMaxX) / 2, cs.goalY, 30);
    for (let i = 0; i < 120 && g.save.stats.clears === clears0; i++)
      step(g, {});
    const paid = g.purse() - before;
    const rearmed = g.activeCourseId === id && g.timer < 1;
    rows.push(`${id}階 +${paid}枚 再開始${rearmed ? 1 : 0}`);
    if (g.save.stats.clears !== clears0 + 1 || paid <= 0 || !rearmed)
      ok = false;
  }
  check("全7コース実入力でゴール一括報酬＋次の周回が即始まる",
    ok, rows.join(" / "));
}

// 7. 実入力: 棚の西で落ちても・橋の下でもゴールにならない
{
  const rows: string[] = []; let ok = true;
  for (let id = 1; id <= 7; id++) {
    const g: any = makeGame(ALL_TECHS);
    g.enterCourse(id, true);
    const cs = g.scene.courseStarts[id - 1];
    const clears0 = g.save.stats.clears;
    place(g, cs.goalMinX - 60, cs.goalY, 30);
    for (let i = 0; i < 90; i++) step(g, {});
    const westClear = g.save.stats.clears !== clears0;
    const g2: any = makeGame(ALL_TECHS);
    g2.enterCourse(id, true);
    const clears2 = g2.save.stats.clears;
    place(g2, (cs.goalMinX + cs.goalMaxX) / 2, cs.floorY, 0);
    for (let i = 0; i < 90; i++) step(g2, {});
    const underClear = g2.save.stats.clears !== clears2;
    rows.push(`${id}階 西落${westClear ? 1 : 0} 橋下${underClear ? 1 : 0}`);
    if (westClear || underClear) ok = false;
  }
  check("棚の西で落ちる・橋の下に立つではゴールにならない",
    ok, rows.join(" / "));
}

// 8. 離脱: 門を戻る・屋根・地図移動・離脱でタイマーが残らない
{
  const g: any = makeGame(ALL_TECHS);
  g.enterCourse(2, true);
  for (let i = 0; i < 120; i++) step(g, { right: true });
  const tRun = g.timer;
  for (let i = 0; i < 60 * 8 && g.activeCourseId; i++)
    step(g, { left: true });
  const tLeft = g.timer;
  for (let i = 0; i < 120; i++) step(g, {});
  check("門を左へ戻ると周回取消・タイマーは進まない",
    tRun > 0.5 && g.activeCourseId === 0 && g.timer === tLeft,
    `走行中${tRun.toFixed(2)}s 離脱後${tLeft.toFixed(2)}s→${g.timer.toFixed(2)}s`);
  check("タイマー表示は周回中だけ（Appの表示条件）",
    appSrc.includes("{hud?.inCourse && (") &&
    appSrc.includes("fmtTime(hud.timer)"), "");

  const g2: any = makeGame(ALL_TECHS);
  g2.enterCourse(3, true);
  const cs3 = g2.scene.courseStarts[2];
  place(g2, cs3.goalX, cs3.floorY - 1080, 0);
  step(g2, {});
  check("屋根へ出ると周回取消", g2.activeCourseId === 0,
    `active=${g2.activeCourseId}`);

  const g3: any = makeGame(ALL_TECHS);
  g3.save.cleared = [1, 2, 3];
  g3.enterCourse(2, true);
  const moved = g3.teleportToStage(3);
  check("地図移動で周回取消", moved && g3.activeCourseId === 0,
    `active=${g3.activeCourseId}`);

  const g4: any = makeGame(ALL_TECHS);
  g4.enterCourse(4, true);
  g4.exitCourse();
  const t4 = g4.timer;
  for (let i = 0; i < 120; i++) step(g4, {});
  check("離脱で周回取消・タイマーは進まない",
    g4.activeCourseId === 0 && g4.timer === t4,
    `timer=${t4.toFixed(2)}s`);
}

// 9. 影狐: 最速をそのままなぞる（下限なし）・55%持ち帰り
{
  const g: any = makeGame(ALL_TECHS);
  g.save.ghosts = { "1": 2, "4": 1 };
  g.save.best = { "1": { time: 0.8, rec: [] },
    "4": { time: 3.25, rec: [] } };
  g.rebuildGhosts();
  check("影狐は最速タイムを下限なしでなぞる",
    g.lapTime(1) === 0.8 && g.lapTime(4) === 3.25 &&
    Math.abs(g.ghostLap(1) - 0.8 / g.ghostMul(1)) < 1e-9,
    `1階最速${g.lapTime(1)}s 1周${g.ghostLap(1).toFixed(3)}s`);
  const lapTimeBody = gameSrc.slice(
    gameSrc.indexOf("private lapTime"),
    gameSrc.indexOf("private lapTime") + 300);
  check("最速表示に下限がない（lapTimeにMath.maxの床なし）",
    !lapTimeBody.includes("Math.max") &&
    gameSrc.includes("fmtLapSec(this.lapTime(c.id))"), "");
  // 入金はサーバー精算、画面側は同じ率でghostPendingが増える
  g.tickGhosts(1_000_000);
  g.tickGhosts(1_006_000);
  const expectRate = 2 * g.ghostPayout(1) / g.ghostLap(1) +
    1 * g.ghostPayout(4) / g.ghostLap(4);
  check("影狐が自動周回してコインを持ち帰る（離脱中も・率どおり）",
    g.ghostsRt.length === 2 && g.ghostPending > 0 &&
    Math.abs(g.ghostPending - expectRate * 5) <
      expectRate * 5 * 0.05 + 2, // 2秒超は留守率75%
    `影狐${g.ghostsRt.length}階分 6sで約${Math.round(g.ghostPending)}枚` +
    `（率${Math.round(expectRate)}枚/s）`);
  const g2: any = makeGame([]);
  check("影狐未購入では自動周回しない",
    (g2.rebuildGhosts(), g2.ghostsRt.length === 0), "");
}

// 10. 周回区画の地形: 重なり（貫通）なし・課程棚の幅
{
  const g: any = makeGame([]);
  let overlaps = 0, courseSolids = 0, narrow = 0;
  const rows: string[] = [];
  for (const cs of g.scene.courseStarts) {
    const off = cs.courseId === 1 ? 1400 : G.floorOff(cs.courseId);
    const box = g.scene.solids.filter((s: any) =>
      s.x + s.w > off + 700 && s.x < off + 1650 &&
      s.y + s.h > cs.floorY - 1080 && s.y < cs.floorY + 50 &&
      !["ground", "seal", "block"].includes(s.kind));
    let ov = 0;
    for (let i = 0; i < box.length; i++)
      for (let j = i + 1; j < box.length; j++) {
        const a = box[i], b = box[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) -
          Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) -
          Math.max(a.y, b.y);
        if (ox > 0 && oy > 0) ov++;
      }
    overlaps += ov;
    const course = box.filter((s: any) => s.route === "課程");
    courseSolids += course.length;
    narrow += course.filter((s: any) => s.w < 44).length;
    rows.push(`${cs.courseId}階 地形${box.length} 課程${course.length} 重なり${ov}`);
  }
  check("周回区画の地形に重なり（貫通）なし・課程棚は44px以上",
    overlaps === 0 && narrow === 0 && courseSolids > 0,
    rows.join(" / "));
}

// 11. 開始地点: 棘の上で始まらない・門の位置
{
  const g: any = makeGame([]);
  let ok = true; const rows: string[] = [];
  for (const cs of g.scene.courseStarts) {
    const onSpike = g.scene.spikes.some((sp: any) =>
      cs.runX > sp.x - 20 && cs.runX < sp.x + sp.w + 20 &&
      Math.abs(sp.y + sp.h - cs.floorY) < 60);
    rows.push(`${cs.courseId}階 開始${cs.runX} 門${cs.gateX} 棘上${onSpike ? 1 : 0}`);
    if (onSpike || !(cs.startX < cs.gateX && cs.gateX < cs.goalMinX))
      ok = false;
  }
  check("開始地点は棘の上でなく門→ゴールの順に並ぶ", ok,
    rows.join(" / "));
}

coreRegression();
finish();

// 29巡目: 公開配信の再起動用注記（挙動不変）
