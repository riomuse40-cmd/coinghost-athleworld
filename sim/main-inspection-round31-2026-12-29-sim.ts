// 全範囲検査31巡目 (2026-12-29): 1階の入口と被り。
// 工房・集いの広間・店・案内広場など1階の入口8件
// （新規では決闘場・試し跳びの庭が隠れて6件）を全数
// 数え、札・本体・近接判定の被り、歩行到達と実入力で
// 開くこと、未開放漏れ、雲段と施設の間隔、広間帯の
// 地形貫通、経済定数・カメラ不変を固定する。
// あわせて配信未反映の原因（29巡目pushでgame.tsが
// 二重base64化され1行2,391,428バイトになっていた）を
// ローカル平文の行数・先頭で再発防止として固定する。
// 経済定数・価格・セーブ形式・カメラの見える範囲は不変。
//
//   bun sim/main-inspection-round31-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// 1. 配信再発防止: game.tsは平文・複数行・先頭が題字
{
  const lines = gameSrc.split("\n").length;
  const plain = (src: string) =>
    src.startsWith("// コインゴースト") &&
    src.split("\n").length > 40000;
  check("game.tsは平文で4万行超（base64化していない）",
    plain(gameSrc) && gameSrc.length > 1_700_000,
    `行${lines} 文字${gameSrc.length}`);
  check("壊した入力（base64 1行）を判定が赤にする",
    plain(gameSrc) &&
    !plain(Buffer.from(gameSrc).toString("base64")), "");
}

// 2. 経済定数・カメラ不変
{
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  const params = [1, 2, 3, 4, 5, 6, 7, 8].map((f) =>
    JSON.stringify(G.cameraParamsForFloor(f)));
  check("周回基礎27系列・影狐55%・祭壇・カメラ全階同一",
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000 &&
    new Set(params).size === 1 &&
    G.CAMERA.viewWCap === 1240 &&
    G.CAMERA.viewWPhone === 680, clear.join("/"));
  const econOk = (c: number[]) => JSON.stringify(c) ===
    JSON.stringify([27, 405, 1800, 10500, 33000, 90000]);
  check("壊した入力（基礎41）を判定が赤にする",
    econOk(clear) && !econOk([41, ...clear.slice(1)]), "");
}

// 1階入口の期待値（西から東）
const want: [string, string, number][] = [
  ["arena", "決闘場", 140], ["shop", "ショップ", 360],
  ["race", "星屑グランプリ", 474], ["trade", "取引所", 624],
  ["guide", "案内広場", 800], ["play", "遊び広場", 1020],
  ["gamble", "ギャンブルホール", 1240],
  ["practice", "試し跳びの庭", 1500],
];
const plateY: Record<string, number> = {
  trade: -172, arena: -176, shop: -190, play: -140,
  gamble: -206, race: -140, guide: -160, practice: -176,
};
// 本体の横半幅（drawDoorBodyの実寸、raceは展示カート）
const bodyHalf: Record<string, [number, number]> = {
  arena: [-44, 44], shop: [-62, 62], race: [-50, 56],
  trade: [-54, 54], guide: [-56, 56], play: [-62, 62],
  gamble: [-83, 83], practice: [-56, 56],
};

// 3. 全数・順序・未開放漏れ
{
  const g: any = makeGame([]);
  const doors = g.scene.doors.filter((d: any) => d.y === 700)
    .sort((a: any, b: any) => a.x - b.x);
  check("1階入口は8件・西から東の順序と位置が固定",
    doors.length === 8 && doors.every((d: any, i: number) =>
      d.kind === want[i]?.[0] && d.label === want[i]?.[1] &&
      d.x === want[i]?.[2]),
    doors.map((d: any) => `${d.label}@${d.x}`).join(" "));
  // 新規: 決闘場（広間側）と試し跳びの庭は近づいても無反応
  let freshSeen: string[] = [];
  for (const d of doors) {
    place(g, d.x, 700); step(g, {}); step(g, {});
    if (g.nearDoor) freshSeen.push(g.nearDoor.kind);
  }
  check("新規では入口6件だけ反応し決闘/庭は漏れない",
    freshSeen.length === 6 && !freshSeen.includes("arena") &&
    !freshSeen.includes("practice"), freshSeen.join(","));
}

// 4. 札・本体・近接判定の被り（保守的な札幅22px/字+38）
{
  const rects = want.map(([kind, label, x]) => {
    const w = label.length * 22 + 38;
    return { kind, x0: x - w / 2, x1: x + w / 2,
      y0: 700 + (plateY[kind] as number) - 23,
      y1: 700 + (plateY[kind] as number) + 23 };
  });
  let plateOv = 0, minPlateGap = Infinity;
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i] as any, b = rects[j] as any;
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (ox > 0 && oy > 0) plateOv++;
      if (oy > 0) minPlateGap = Math.min(minPlateGap, -ox);
    }
  let bodyOv = 0, minBodyGap = Infinity;
  for (let i = 0; i + 1 < want.length; i++) {
    const a = want[i] as any, b = want[i + 1] as any;
    const gap = (b[2] + bodyHalf[b[0]][0]) -
      (a[2] + bodyHalf[a[0]][1]);
    minBodyGap = Math.min(minBodyGap, gap);
    if (gap <= 0) bodyOv++;
  }
  let nearOv = 0, minNearGap = Infinity;
  for (let i = 0; i + 1 < want.length; i++) {
    const gap = ((want[i + 1] as any)[2] - 56) -
      ((want[i] as any)[2] + 56);
    minNearGap = Math.min(minNearGap, gap);
    if (gap <= 0) nearOv++;
  }
  check("札の被り0・本体の被り0・近接判定の被り0",
    plateOv === 0 && bodyOv === 0 && nearOv === 0,
    `札最小間隔${minPlateGap}px 本体最小間隔${minBodyGap}px ` +
    `近接最小間隔${minNearGap}px（いずれもショップ-グランプリ間）`);
  const gapOk = (v: number) => v > 0;
  check("壊した入力（間隔-10px）を判定が赤にする",
    gapOk(minBodyGap) && !gapOk(-10), "");
  // 横断幕（x170-778, y418-470）と札の間隔
  const bannerGap = Math.min(...rects.map((r) =>
    r.x1 < 170 || r.x0 > 778 ? Infinity : r.y0 - 470));
  check("グランプリ横断幕は全ての札より上・間隔17px以上",
    bannerGap >= 17, `最小${bannerGap}px`);
}

// 5. 成熟状態で全入口が実入力で開く・歩行で全件辿れる
{
  const g: any = makeGame([]);
  g.save.duelFoundEver = true; g.save.crown = true;
  const opened: string[] = [];
  g.cb = { ...g.cb,
    onOpenPanel: (k: string) => opened.push(k) };
  for (const [kind, , x] of want) {
    place(g, x, 700); step(g, {}); step(g, {});
    if (g.nearDoor?.kind !== kind)
      opened.push(`near-miss:${kind}`);
    g.interact();
    if (kind === "practice") {
      if (g.inPractice) opened.push("practice");
      g.inPractice = false;
    }
  }
  check("成熟状態で8入口すべて近接し開く",
    JSON.stringify(opened) === JSON.stringify(
      ["arena", "shop", "race", "trade", "guide", "play",
        "gamble", "practice"]), opened.join(","));
  // 工房（x1756）から西へ歩いて全入口を順に辿る
  place(g, 1756, 700);
  const seen: string[] = [];
  for (let i = 0; i < 60 * 30; i++) {
    step(g, { left: true });
    const k = g.nearDoor?.kind;
    if (k && seen[seen.length - 1] !== k) seen.push(k);
    if (g.px < 60) break;
  }
  check("工房から西へ歩行で8入口を東から西へ全て辿れる",
    JSON.stringify(seen) === JSON.stringify(
      ["practice", "gamble", "play", "guide", "trade",
        "race", "shop", "arena"]) && g.px < 60,
    `${seen.join(">")} px=${Math.round(g.px)}`);
}

// 6. 雲段・画廊・施設の間隔と広間帯の地形貫通
{
  const g: any = makeGame([]);
  const stepCloud = g.scene.solids.find((s: any) =>
    s.x === 1330 && s.y === 550 && s.w === 110);
  const gallery = g.scene.solids.find((s: any) =>
    s.x === 1424 && s.y === 415 && s.w === 700);
  check("雲段はギャンブル外壁と7px・庭の柵と4px・画廊と重なる",
    !!stepCloud && !!gallery &&
    stepCloud.x - 1323 === 7 && 1444 - (stepCloud.x + 110) === 4 &&
    stepCloud.x + 110 > gallery.x,
    `雲段${stepCloud?.x}..${(stepCloud?.x ?? 0) + 110}`);
  const band = g.scene.solids.filter((s: any) =>
    s.x < 1750 && s.x + s.w > 0 && s.y < 720 && s.y + s.h > 380);
  let ov = 0;
  for (let i = 0; i < band.length; i++)
    for (let j = i + 1; j < band.length; j++) {
      const a = band[i], b = band[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) -
        Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) -
        Math.max(a.y, b.y);
      // 地面と西壁・地面同士の継ぎ目だけ許す
      if (ox > 0 && oy > 0 && !(oy <= 340 && ox <= 26) &&
          !(a.y === 700 && b.y === 700)) ov++;
    }
  check("広間帯の地形に継ぎ目以外の貫通なし",
    ov === 0, `地形${band.length} 貫通${ov}`);
}

// 7. 棘・滑空の回帰（数値の固定）
{
  const spikeBlock = gameSrc.slice(
    gameSrc.indexOf("for (const sp of spikeSeen)"),
    gameSrc.indexOf("spikeSprites.set") + 200)
    .split("\n").filter((l: string) =>
      !l.trim().startsWith("//")).join("\n");
  check("棘は(w,h)だけの焼き付け絵・歯22px固定・時間の項なし",
    spikeBlock.includes("const w = 22;") &&
    !/this\.time|Date\.now/.test(spikeBlock), "");
}

coreRegression();
finish();
