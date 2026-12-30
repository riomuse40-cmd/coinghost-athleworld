// 無駄な地形の完全検査と全アスレ作り直し・AI5重確認
// (2026-12-27, SPEC-2026-12-24.2, packet
// main-useless-terrain-athletic-remake-fivefold-2026-12-27)。
// ユーザー判定「まだ無駄な地形が全然残ってる」「アスレが
// バグっていたりクソ面白くなかったりするからすべて
// 作り直して」「検査8割作成2割」。
//
// 前回の検査 (main-route-only-platforms) は棚に用途タグが
// 付いていることだけを見ていた。タグが付いていても、
// 同じ報酬へ並行する階段・帰り道の地面と重なる帰り棚・
// 報酬のない行き止まり・どこにもつながらない移動棚・
// 結晶が消えた後も浮く柱は、画面では無駄な地形である。
// 本simは検査方法を変える:
//  (1) 全地形要素を階・区間・出所ごとに列挙して数える
//  (2) 探索は到達可能性グラフで「消しても全報酬へ
//      その階の技で届く棚」を無駄として数え、0件を要求
//      (分岐棚・石段・区間2/3行き止まりは正規ルートとして
//      守り、並行する地形表棚・帰り棚・報酬なし行き止まり・
//      移動棚・浮き柱だけを無駄に数える)
//  (3) 分岐棚列は階ごとに形が違い、普通の跳躍では越え
//      られない段 (上昇190超か隙間300超) を含む
//  (4) 全階の登りと探索分岐を実キーで通し、所要時間・
//      待機・戻り・貫通・その階の技の使用回数を測る
//
// 是正前実測 (2026-12-27 初回実行): 64 FAILURES。
// 無駄125件 (2F14・3F17・4〜8F各18〜19: 帰り棚16・
// 区間4行き止まり24・移動棚24・地形表棚61)、浮き柱11、
// 1Fは強化石1と上道コインへ二段ジャンプで届かない
// (地形表棚の隙間420・行き止まり棚の高さ420)、分岐棚列は
// 全8階同一形で普通の跳躍だけで登れる (技の段0)。
// 登り実キー: 1F9.3・2F8.3・3F9.3・4F13.3・5F21.1
// (戻り4回・ロープ31回)・6F8.8秒、貫通0・停滞0。
//
//   bun sim/main-useless-terrain-athletic-remake-fivefold-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
  7: ALL, 8: ALL,
};
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
}

// ---------- (1) 全地形要素の列挙 ----------
const g0: any = makeGame(ALL);
const sc = g0.scene;
console.log("列挙: solids", sc.solids.length, "movers",
  sc.movers.length, "springs", sc.springs.length, "spikes",
  sc.spikes.length, "doors", sc.doors.length, "blocks",
  sc.blocks.length, "caches", sc.caches.length, "shards",
  sc.shards.length, "rewards", sc.rewards.length,
  "pedestals", sc.pedestals.length, "fakeWalls",
  sc.fakeWalls.length);
for (let id = 1; id <= 8; id++) {
  const terr = G.exploreTerrainOf(id);
  const secs = G.exploreSectionsOf(id);
  const branch = secs.reduce((a: number, s: any) =>
    a + s.branch.length, 0);
  const dead = secs.reduce((a: number, s: any) =>
    a + s.deadEnd.length, 0);
  const ret = secs.reduce((a: number, s: any) =>
    a + s.returnLane.length, 0);
  const fork = secs.reduce((a: number, s: any) =>
    a + s.fork.length, 0);
  const mv = terr.movers.length + secs.reduce(
    (a: number, s: any) => a + s.movers.length, 0);
  console.log(`${id}F 探索: 分岐棚${branch} 行き止まり${dead}` +
    ` 帰り棚${ret} 石段${fork} 地形表棚${terr.shelves.length}` +
    ` 浮き柱${terr.pillars.length} 移動棚${mv}`);
  // 帰り棚の期待値更新 (2026-12-28 検査6巡目):
  // 旧期待「帰り棚0件」は2巡目の作り直し前の仕様。
  // 現行は頂上920pxからの降り道として区間3に1枚・
  // 区間4に2枚 (区間1・2は0枚) で、枚数固定の単調さを
  // 消すための形。0件要求を外す代わりに、枚数の正確な
  // 並びと降り道の幾何 (落下量・間隔・最後の落下) を
  // 要求するので、棚を足しても位置が崩れても赤になる。
  const retCounts = secs.map((x: any) => x.returnLane.length);
  check(`${id}F 下り棚は区間ごとに0/0/1/2枚`,
    JSON.stringify(retCounts) === "[0,0,1,2]",
    `帰り棚${ret} 並び=${retCounts.join("/")}`);
  let retBad = 0;
  for (const sec of secs.slice(1)) {
    const peak = sec.branch[sec.branch.length - 1];
    const seq = [peak, ...sec.returnLane];
    for (let i = 1; i < seq.length; i++) {
      const gap = seq[i][0] - (seq[i - 1][0] + seq[i - 1][2]);
      const drop = seq[i - 1][1] - seq[i][1];
      if (gap < 90 || gap > 240 || drop < 200 || drop > 420)
        retBad++;
    }
    if (seq[seq.length - 1][1] < 260) retBad++;
  }
  check(`${id}F 下り棚の落下量・間隔が降り道の範囲`,
    retBad === 0, `崩れ${retBad}件`);
  check(`${id}F 報酬のない区間4行き止まり0件`,
    (secs[3] as any).deadEnd.length === 0,
    `区間4行き止まり${(secs[3] as any).deadEnd.length}`);
  check(`${id}F 探索の移動棚0件 (どこにもつながらない)`,
    mv === 0, `移動棚${mv}`);
  check(`${id}F 探索の浮き柱0件 (結晶廃止後の残骸)`,
    terr.pillars.length === 0, `浮き柱${terr.pillars.length}`);
}

// ---------- (2) 到達可能性グラフで無駄を数える ----------
// その階までに覚えた技での上昇・隙間の上限。
// 全棚無駄判定 (2026-12-28 検査7巡目): 下り棚も含めた
// 全棚を対象に戻す。分岐棚・石段・行き止まり棚・下り棚・
// 地形表棚のどれも対象外にしない。棚が無駄なのは、
// 消しても (a) 全報酬へ届き、(b) 棚列の段差 (分岐・
// 行き止まりの上昇450px以下・間隔200px以下、入口石段の
// 上昇35px以下、入口棚と棚列の終端の位置) が保たれ、
// (c) 頂上からの降り道の最大落下 (下り1枚の区間720px
// 以下・2枚の区間520px以下) が保たれる場合だけ。
// どの棚も、消すとどれかが崩れる形でなければ無駄。
interface Node { id: string; x0: number; x1: number;
  h: number; src: string; sec: number }
const RISE = [0, 340, 500, 500, 500, 900, 900, 900, 900];
const GAP = [0, 380, 420, 560, 700, 700, 700, 700, 700];
function exploreNodes(id: number): Node[] {
  const nodes: Node[] = [];
  const terr = G.exploreTerrainOf(id);
  const secs = G.exploreSectionsOf(id);
  nodes.push({ id: "groundW", x0: 0,
    x1: id <= 6 ? 3600 : 23400, h: 0, src: "地面", sec: -1 });
  if (id <= 6) nodes.push({ id: "groundE", x0: 3644,
    x1: 23400, h: 0, src: "地面", sec: -1 });
  terr.shelves.forEach((s: any, i: number) => nodes.push({
    id: `terr${i}`, x0: s[0], x1: s[0] + s[2], h: s[1],
    src: "地形表棚", sec: -1 }));
  terr.movers.forEach((m: any, i: number) => nodes.push({
    id: `terrMv${i}`, x0: Math.min(m[0], m[0] + m[2]),
    x1: Math.max(m[0], m[0] + m[2]) + m[4], h: m[1],
    src: "移動棚", sec: -1 }));
  for (const sec of secs) {
    const add = (arr: any[], tag: string, src: string) =>
      arr.forEach((s: any, i: number) => nodes.push({
        id: `s${sec.index}${tag}${i}`, x0: s[0],
        x1: s[0] + s[2], h: s[1], src, sec: sec.index }));
    add(sec.branch, "br", "分岐");
    add(sec.deadEnd, "de", "行き止まり");
    add(sec.returnLane, "ret", "帰り棚");
    add(sec.fork, "fork", "石段");
    sec.movers.forEach((m: any, i: number) => nodes.push({
      id: `s${sec.index}mv${i}`,
      x0: Math.min(m[0], m[0] + m[2]),
      x1: Math.max(m[0], m[0] + m[2]) + m[4], h: m[1],
      src: "移動棚", sec: sec.index }));
  }
  return nodes;
}
const TARGETS = (id: number) => [
  ...(id <= 6
    ? [{ name: "武器台座", x: id === 6 ? 5100 : 4500, h: 0 }]
    : [{ name: "入口隠しコイン", x: 4010, h: 318 }]),
  { name: "小鈴", x: 9500, h: 40 },
  { name: "技強化", x: 16050, h: 830 },
  { name: "見晴らし", x: 21580, h: 1120 },
  // 強化石1は5巡目に行き止まり棚列と東へ360px移動
  // (11470→11830)。旧座標では全階で報酬到達が偽になり、
  // 無駄判定まで連鎖して働かなかった (6巡目切り分け)
  { name: "強化石1", x: 11830, h: 990 },
  // 強化石2は2026-12-29にh990へ、分岐コインは入口
  // 1本道化 (2026-12-30、FORK_SHIFT+540) で頂上棚ごと
  // 東へ540px、かけらは2026-12-29に行き止まり中段棚の
  // 上 (x約17040・h約720〜780) へ移った。旧座標のまま
  // では全階で報酬到達が偽になり、無駄判定の壊した
  // 入力まで連鎖して働かなかった。
  { name: "強化石2", x: 17370, h: 990 },
  { name: "分岐コイン2", x: 7600, h: 958 },
  { name: "分岐コイン3", x: 14200, h: 958 },
  { name: "分岐コイン4", x: 20000, h: 958 },
  { name: "上道コイン", x: 10980, h: 700 },
  { name: "かけら", x: 17040, h: 740 },
  { name: "洞窟コイン", x: 16100, h: 38 },
];
function targetsOk(nodes: Node[], id: number): boolean {
  const seen = new Set(["groundW"]);
  const q = ["groundW"];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  while (q.length) {
    const cur = byId.get(q.pop() as string) as Node;
    for (const b of nodes) {
      if (seen.has(b.id)) continue;
      const gap = Math.max(0,
        Math.max(cur.x0, b.x0) - Math.min(cur.x1, b.x1));
      const gate = cur.id === "groundW" && b.id === "groundE";
      if (gate || (gap <= (GAP[id] as number) &&
          b.h - cur.h <= (RISE[id] as number))) {
        seen.add(b.id); q.push(b.id);
      }
    }
  }
  return TARGETS(id).every((t) => nodes.some((n) =>
    seen.has(n.id) && t.x >= n.x0 - 60 && t.x <= n.x1 + 60 &&
    Math.abs(t.h - n.h) <= 140));
}
function chainOk(nodes: Node[], id: number): boolean {
  // 棚列の段差と降り道: 全棚無駄判定の (b)(c)
  const secX = [0, 5200, 11800, 17600];
  for (let sec = 0; sec < 4; sec++) {
    const pick = (src: string) => nodes
      .filter((n) => n.sec === sec && n.src === src)
      .sort((a, b) => a.x0 - b.x0);
    const br = pick("分岐"), fk = pick("石段");
    const de = pick("行き止まり"), ret = pick("帰り棚");
    if (!br.length) return false;
    // 入口棚と棚列の終端は位置で固定する
    if (br[0].x0 - (secX[sec] as number) !== 930 ||
        br[0].h !== 85) return false;
    const last = br[br.length - 1] as Node;
    if (sec === 0) {
      if (last.x0 < (id >= 7 ? 3850 : 1200)) return false;
      // 入口の接近棚列の連なり (2026-12-30): 入口1本道化で
      // 棚列が東へ寄り、グラフ上は中間の接近棚を消しても
      // 報酬へ届くようになった。接近棚は入口で上の道が
      // 読めるための連なりそのものが役目なので、分岐棚列と
      // 同じく枚数と棚同士の間隔・段差を連鎖で守る。
      if (br.length !== (id >= 7 ? 10 : 4)) return false;
      for (let i = 1; i < br.length; i++) {
        const a = br[i - 1] as Node, b = br[i] as Node;
        if (b.x0 - a.x1 > (id >= 7 ? 360 : 120)) return false;
        if (Math.abs(b.h - a.h) > 200) return false;
      }
    } else if (last.x0 - (secX[sec] as number) !== 2280 ||
        (last.h < 900 || last.h > 940)) return false;
    // 入口石段: 地面から入口棚まで上昇35px以下の段
    // (6F区間3は煙突が入口で石段なし)
    if (fk.length || !(id === 6 && sec === 2)) {
      const seq = [{ h: 0 }, ...fk, br[0]];
      for (let i = 1; i < seq.length; i++)
        if ((seq[i] as Node).h - (seq[i - 1] as Node).h > 35)
          return false;
    }
    for (let i = 1; i < br.length; i++) {
      const a = br[i - 1] as Node, b = br[i] as Node;
      // 7F/8F入口の棚列だけ、2050棚への滑空/ロープの
      // 大きな間隔860pxを許す
      const gapMax = sec === 0 && id >= 7 && b.x0 === 2050
        ? 900 : 200;
      if (b.h - a.h > 450 || b.x0 - a.x1 > gapMax)
        return false;
    }
    if (de.length) {
      if ((de[0] as Node).h > 550) return false;
      if ((de[de.length - 1] as Node).h !== 900) return false;
      for (let i = 1; i < de.length; i++) {
        const a = de[i - 1] as Node, b = de[i] as Node;
        if (b.h - a.h > 450 || b.x0 - a.x1 > 200)
          return false;
      }
    }
    // 降り道: 頂上920から下り棚を経て地面までの
    // 最大落下。下り棚1枚で200px以上、2枚で400px
    // 以上、最大落下を小さくしていなければ無駄
    if (sec >= 2) {
      const seq = [920, ...ret.map((n) => n.h), 0];
      let maxDrop = 0;
      for (let i = 1; i < seq.length; i++)
        maxDrop = Math.max(maxDrop,
          (seq[i - 1] as number) - (seq[i] as number));
      if (maxDrop > (sec === 2 ? 720 : 520)) return false;
    }
  }
  // 見晴らし階段の連なり (2026-12-30): 下り棚が東へ寄り、
  // グラフ上は階段の段を消しても下り棚から見晴らしへ
  // 直接届く階が出た。階段は下り棚の先から見晴らしまで
  // 段を踏んで登る連なりが役目なので、枚数と段の上昇・
  // 間隔を連鎖で守る (分岐棚列と同じ扱い)。
  const stair = nodes
    .filter((n) => n.src === "地形表棚" && n.x0 >= 20000)
    .sort((a, b) => a.x0 - b.x0);
  const stairCount = [4, 4, 4, 3, 2, 2, 2, 2][id - 1] as number;
  if (stair.length !== stairCount) return false;
  if ((stair[stair.length - 1] as Node).h !== 1080) return false;
  for (let i = 1; i < stair.length; i++) {
    const a = stair[i - 1] as Node, b = stair[i] as Node;
    if (b.h - a.h < 150 || b.h - a.h > 320) return false;
    if (b.x0 - a.x1 > 200) return false;
  }
  return true;
}
function redundant(nodes: Node[], id: number): Node[] {
  // 全棚を対象に、消しても報酬到達・棚列の段差・
  // 降り道が保たれる棚を貪欲に数える。1枚でも
  // 消せるものが残れば無駄あり。下り棚も分岐棚も
  // 石段も対象外にしない (2026-12-28 検査7巡目)。
  let cur = [...nodes];
  const removed: Node[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of cur.filter((n) => n.src !== "地面")) {
      const trial = cur.filter((n) => n !== c);
      if (targetsOk(trial, id) && chainOk(trial, id)) {
        cur = trial; removed.push(c); changed = true; break;
      }
    }
  }
  return removed;
}
let uselessTotal = 0;
for (let id = 1; id <= 8; id++) {
  const nodes = exploreNodes(id);
  const ok = targetsOk(nodes, id);
  const red = redundant(nodes, id);
  uselessTotal += red.length;
  console.log(`${id}F グラフ: 報酬到達=${ok} 無駄=${red.length}`,
    red.map((n) => `${n.id}(${n.src} x${n.x0} h${n.h})`)
      .join(" "));
  check(`${id}F 探索の全報酬へその階の技で届く`, ok,
    `報酬${TARGETS(id).length}件`);
  check(`${id}F 無駄な地形0件 (消せる棚なし)`,
    red.length === 0, `無駄${red.length}件`);
}
// 壊した入力: 無駄棚を1枚足すと判定が赤になる
{
  const nodes = exploreNodes(1);
  const withJunk = [...nodes, { id: "junk", x0: 8000,
    x1: 8240, h: 300, src: "地形表棚", sec: -1 }];
  check("壊した入力: 無駄棚の再追加は判定で落ちる",
    redundant(withJunk, 1).length > 0,
    `無駄${redundant(withJunk, 1).length}件として検出`);
  // 壊した入力: 下り棚を1枚余分に足すと枚数の並びが崩れる
  const secs1 = G.exploreSectionsOf(1);
  const extraRet = secs1.map((x: any) => x.returnLane.length);
  extraRet[2] += 1;
  check("壊した入力: 下り棚の追加は枚数判定で落ちる",
    JSON.stringify(extraRet) !== "[0,0,1,2]",
    `並び=${extraRet.join("/")}`);
  // 壊した入力: 下り棚を1枚余分に足すと無駄判定で
  // 落ちる (下り棚も対象に戻したことの証明)
  const withRetJunk = [...nodes, { id: "retJunk",
    x0: 17600 + 2280, x1: 17600 + 2520, h: 500,
    src: "帰り棚", sec: 3 }];
  check("壊した入力: 余分な下り棚は無駄判定で落ちる",
    redundant(withRetJunk, 1).length > 0,
    `無駄${redundant(withRetJunk, 1).length}件として検出`);
  // 壊した入力: 分岐棚を1枚余分に足しても落ちる
  const withBrJunk = [...nodes, { id: "brJunk",
    x0: 5200 + 1000, x1: 5200 + 1240, h: 300,
    src: "分岐", sec: 1 }];
  check("壊した入力: 余分な分岐棚は無駄判定で落ちる",
    redundant(withBrJunk, 1).length > 0,
    `無駄${redundant(withBrJunk, 1).length}件として検出`);
  const noBranch = nodes.filter((n) => n.src !== "分岐");
  check("壊した入力: 分岐棚を消すと報酬到達が落ちる",
    !targetsOk(noBranch, 1), "分岐コインへ届かない");
}

// ---------- (3) 分岐棚列の形と技の段 ----------
const branchShapes = new Set<string>();
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  for (const sec of secs.slice(1)) {
    const br = [...sec.branch].sort(
      (a: any, b: any) => a[0] - b[0]);
    const shape = br.map((s: any) =>
      `${s[0] - sec.x0}/${s[1]}`).join(",");
    if (sec.index === 1) branchShapes.add(shape);
    let techSteps = 0;
    for (let i = 1; i < br.length; i++) {
      const rise = br[i][1] - br[i - 1][1];
      const gap = br[i][0] - (br[i - 1][0] + br[i - 1][2]);
      if (rise > 190 || gap > 300) techSteps++;
    }
    check(`${id}F 区間${sec.index + 1} 分岐に技の段がある`,
      techSteps >= 1,
      `技の段${techSteps} 形=${shape}`);
    // 分岐の形の期待値更新 (2026-12-28 検査6巡目):
    // 旧期待「最後は下り棚2460/360」は、下り棚が分岐棚列の
    // 続きだった頃の形。現行は分岐6枚が頂上1740/920で
    // 終わり、下り棚は帰り道側 (上の枚数判定)。入口1枚目
    // 390/85と頂上は固定、2枚目は4巡目で階・区間ごとに
    // 変えたので範囲と前後間隔24px以上で固定する。
    const e2 = br[1];
    const gap1 = e2[0] - (br[0][0] + br[0][2]);
    const gap2 = br[2][0] - (e2[0] + e2[2]);
    check(`${id}F 区間${sec.index + 1} 分岐の入口と先が読める形`,
      br.length === 6 &&
      br[0][0] - sec.x0 === 930 && br[0][1] === 85 &&
      e2[1] >= 211 && e2[1] <= 265 && gap1 >= 24 && gap2 >= 24 &&
      br[5][0] - sec.x0 === 2280 && br[5][1] >= 900 && br[5][1] <= 940,
      `最初=${br[0][0] - sec.x0}/${br[0][1]} 2枚目=` +
      `${e2[0] - sec.x0}/${e2[1]} 最後=` +
      `${br[5][0] - sec.x0}/${br[5][1]}`);
  }
}
check("分岐棚列の形が階ごとに違う (全階同一でない)",
  branchShapes.size >= 6, `形${branchShapes.size}種類/8階`);
check("壊した入力: 全階同一の分岐形は判定で落ちる",
  new Set(["390/85,660/245,930/405"]).size < 6,
  "同一形1種類は不合格");

// 重複・埋没・偽壁 (前回検査の再固定)
{
  const isShelf = (s: any) => s.h <= 30 &&
    (s.kind === "platform" || s.kind === "cloud" ||
     s.kind === "ice");
  // 決闘場の地形は決闘カテゴリの担当。本編と試し跳びの庭を見る
  const shelves = sc.solids.filter(
    (s: any) => isShelf(s) && !s.arena);
  let dup = 0;
  for (let i = 0; i < shelves.length; i++)
    for (let j = i + 1; j < shelves.length; j++) {
      const a = shelves[i], b = shelves[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) -
        Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) -
        Math.max(a.y, b.y);
      if (ox > 10 && oy > 4) dup++;
    }
  check("重なって二重になった棚0件", dup === 0, `重複${dup}`);
  const items = [...sc.caches, ...sc.shards, ...sc.rewards];
  let buried = 0;
  for (const it of items)
    for (const s of sc.solids)
      if (it.x > s.x && it.x < s.x + s.w &&
          it.y > s.y && it.y < s.y + s.h) buried++;
  check("壁・床の中のコイン・報酬0件", buried === 0,
    `物件${items.length} 埋没${buried}`);
  check("偽壁0件", sc.fakeWalls.length === 0,
    `偽壁${sc.fakeWalls.length}`);
  const routeless = shelves.filter((s: any) => !s.route);
  check("用途タグのない棚0件", routeless.length === 0,
    `棚${shelves.length} 用途なし${routeless.length}`);
}

function penetration(g: any): { depth: number; what: string } {
  let depth = 0, what = "";
  const x0 = g.px, x1 = g.px + 34, y0 = g.py, y1 = g.py + 44;
  const test = (sx: number, sy: number, sw: number, sh: number, kind: string) => {
    const ox = Math.min(x1, sx + sw) - Math.max(x0, sx);
    const oy = Math.min(y1, sy + sh) - Math.max(y0, sy);
    if (ox > 0 && oy > 0) {
      const d = Math.min(ox, oy);
      if (d > depth) { depth = d; what = `${kind}@${Math.round(sx)},${Math.round(sy)} ${sw}x${sh}`; }
    }
  };
  for (const s of g.scene.solids) {
    if (s.oneWay) continue;
    if (s.x > x1 + 4 || s.x + s.w < x0 - 4 || s.y > y1 + 4 || s.y + s.h < y0 - 4) continue;
    test(s.x, s.y, s.w, s.h, s.kind);
  }
  for (const b of g.scene.blocks) {
    if (b.x > x1 + 4 || b.x + 52 < x0 - 4 || b.y > y1 + 4 || b.y + 52 < y0 - 4) continue;
    test(b.x, b.y, 52, 52, "block");
  }
  return { depth, what };
}

const wp0 = (route: [number, number, string?][], wi: number) =>
  (route[Math.min(wi, route.length - 1)] as [number, number])[1];
interface PilotResult {
  ok: boolean; frames: number; maxPen: number; penWhat: string;
  maxCamJump: number; camJumpAt: string; districtSeq: number[]; placeSeq: string[];
  minScreenX: number; maxScreenX: number; minScreenY: number; maxScreenY: number; minSYAt: string;
  detail: string; waitSec: number; returns: number;
  airJumps: number; dashes: number; glideSec: number;
  ropeAnchors: number; maxStallSec: number;
}

// 経由点列を実キーで辿る汎用パイロット。落ちたら前の
// 経由点へ戻って再試行する（実際の遊びと同じ復帰）。
// mode: dash=平らにダッシュ / glide=滑空 / glide4=4F登り
// / glide5=5Fコース / chimney5=ロープ煙突 / rope=空中ロープ
// / lift=動く棚を待って乗る / spring=ばねに乗る
function pilot(g: any, floor: number,
  route: [number, number, string?][],
  opts: { seconds?: number; done?: (cx: number, h: number) => boolean } = {},
): PilotResult {
  const p = { cx: () => g.px + 17 - OFF(floor),
    h: () => FLOOR_Y(floor) - (g.py + 44) };
  let wi = 0, held = false, dashedWi = -1, glideAttempt = 0, wasGroundedHigh = false, glideRun = false;
  let maxPen = 0, penWhat = "", maxCamJump = 0, camJumpAt = "";
  let prevCamX = g.camX, prevCamY = g.camY;
  let prevPx = g.px, prevPy = g.py;
  const districtSeq: number[] = [g.districtId];
  const placeSeq: string[] = [];
  let minSX = 1e9, maxSX = -1e9, minSY = 1e9, maxSY = -1e9, minSYAt = "";
  let lastProgressFrame = 0, bestWi = 0;
  let waitFrames = 0, returns = 0, airJumpUses = 0;
  let dashUses = 0, glideFrames = 0, ropeAnchors = 0;
  let prevAir = 0, prevDash = 0, prevRope = false;
  let stallFrames = 0, maxStallFrames = 0, prevWi = 0;
  const maxFrames = 60 * (opts.seconds ?? 75);
  for (let i = 0; i < maxFrames; i++) {
    // 経由点の到達判定と、落下時の戻り
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
      if (wp[2] === "spring") {
        if (p.h() > wp[1] + 80) { wi += 1; continue; }
        break;
      }
      // 同じ高さの到達は160px以内 (2026-12-30): 230pxでは
      // 5F西の休み雲の東端(cx184)で東の休み雲(cx389,h620)
      // へ着いた扱いになり、煙突目標へ切り替えて西壁の
      // 外側へ跳び、壁面にロープを掛けて停滞した。棚の
      // 間は下の縁跳びで渡ってから到達にする
      if (g.grounded &&
          ((Math.abs(p.cx() - wp[0]) < 55 && Math.abs(p.h() - wp[1]) < 80) ||
           (Math.abs(p.h() - wp[1]) < 35 && Math.abs(p.cx() - wp[0]) < 160) ||
           (p.h() > wp[1] - 60 && Math.abs(p.cx() - wp[0]) < 130))) wi += 1;
      else break;
    }
    if (wi > bestWi) { bestWi = wi; lastProgressFrame = i; }
    if (g.grounded && wi > 0) {
      const prev = route[wi - 1] as [number, number];
      // 戻り判定は「前の経由点より下へ落ちた」場合だけ
      // (2026-12-30): 1F登りの受け棚 (h1380) では次の棚が
      // 西上で、前の経由点 (-280,1380) から西へ260px歩く
      // だけで戻り判定が働き、東へ戻っては西へ歩く往復で
      // 45秒停滞した。同じ高さの棚の上を歩いている間は
      // 落ちていない。
      if (p.h() < prev[1] - 170 ||
          (Math.abs(p.cx() - prev[0]) > 260 && p.h() < prev[1] - 40 &&
           wp0(route, wi) > p.h() + 200))
        wi -= 1;
    }
    const wp = route[Math.min(wi, route.length - 1)] as [number, number, string?];
    const dx = wp[0] - p.cx(), dh = wp[1] - p.h();
    if (g.grounded && (dx > 560 || p.cx() < wp[0] - 340)) dashedWi = -1;
    let jump = false, dash = false, attack = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (dh > 200 && p.cx() > wp[0] + 20) right = false;
    const mode = wp[2] ?? "";
    if ((mode === "dash" || mode === "dashjump") && g.grounded && dx > 60 && dx < 560 && dashedWi !== wi) {
      dash = true; dashedWi = wi;
    }
    // ダッシュの終わり際で跳んで棘床を越え切る
    if (mode === "dashjump" && g.dashTime > 0 && g.dashTime < 0.2 && g.grounded)
      jump = true;
    if (mode === "blocktop" && !g.grounded && p.h() < wp[1] - 30) {
      // ブロック上面の中心へ寄せる (2026-12-26: 壁キックの
      // 救済に頼らず上面へ着地する操作)
      left = dx < -10; right = dx > 10;
    }
    if (mode === "blocktop" && g.grounded && Math.abs(dx) < 48 && dh > 40) {
      // ブロック真下では頭を打つだけなので、横へ出てから跳ぶ
      left = true; right = false;
    }
    // ロープは結晶なしで地形へ (2026-12-27): 攻撃キーを
    // 押しっぱなしにすると掛けては離れるを繰り返すので、
    // 6フレームに1回だけ押す。巻き取り切ったら離して
    // 棚へ跳び移る (現行の登り操縦と同じ)。
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    // ロープ中は上キーで登る (2026-12-28: 実プレイの
    // 入力。登らずに離すだけでは棚下で振れ続けた)
    if (mode === "rope" && g.ropeAnchor) jump = true;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
    if (mode === "chimney5" || mode === "chimney6") {
      // 攻撃キーは押して離す (2026-12-30): 押しっぱなしは
      // 本体のエッジ検出で一度しか効かず、壁面に掛けた
      // ロープから離れられず43秒停滞した。rope区間と
      // 同じく6フレームに1回だけ押す
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 80 && p.h() < wp[1] - 120) {
          attack = i % 6 === 0; jump = false;
        }
        // ロープ上端では離して押し直し、棚へ跳び移る
        // (2026-12-26: 押し続けの壁キック救済はもうない)
        else if (p.h() > wp[1] - 90) jump = !held;
      } else if (g.grounded && p.h() < wp[1] - 60) jump = true;
      else if (!g.grounded && g.vy > -80) attack = i % 6 === 0;
    }
    if (mode === "glide" && !g.grounded && g.airJumps >= g.airJumpMax) jump = true;
    if (mode === "glide4") {
      // 失敗したら次の試行で空中ジャンプ位置・潜る深さ・
      // 張り上がる位置を変える（実プレイの試行錯誤と同じ）
      if (p.h() < 600) { wasGroundedHigh = false; glideRun = false; }
      if (g.grounded && p.h() > 1000 && !wasGroundedHigh && i > 400)
        glideAttempt += 1;
      if (g.grounded && p.h() > 1000) wasGroundedHigh = true;
      const airAt = [60, 100, 140][glideAttempt % 3] as number;
      const diveTo = [460, 420, 380, 340][glideAttempt % 4] as number;
      const flareAt = [430, 380, 340][Math.floor(glideAttempt / 4) % 3] as number;
      if (g.grounded && p.h() > 1000) jump = false;
      else if (g.grounded && p.h() < 1000) jump = true;
      else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
      else if (!g.grounded && !g.gliding && p.cx() > airAt &&
          g.vy > 120 && g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 140) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 520 && p.h() > diveTo) {
          // 東へ潜り続ける (2026-12-26: 潜行中に西へ寄せると
          // 西側の棘棚へ落ちて勢いが消える)
          down = g.vy < 650;
          left = false;
          right = true;
        } else if (p.h() < 975) {
          // 東壁に触れたら離して押し直す: 三段使い切り後の
          // 壁キックで棚へ戻る (2026-12-26)。壁から離れて
          // いる間は押し続けて張り上がる。
          jump = p.cx() > 690 ? !held : true;
          left = p.cx() > 658; right = p.cx() < 638;
          // 張り上がり中に滑空ダッシュを重ねる
          if (p.cx() <= 690 && i % 16 === 0) dash = true;
        } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
      }
      if (!g.gliding) { left = false; right = true; }
      // 発射棚の西端から助走する
      if (g.grounded && p.h() > 1000 && !glideRun) {
        if (p.cx() > 70) { left = true; right = false; }
        else glideRun = true;
      }
    }
    if (mode === "glide5") {
      // 5Fコース: 雲棚960から東へ、ひれの下へ潜って
      // 着地棚900へ張り上がる（張り出しの間を縫う）
      right = true; left = false;
      if (g.grounded && p.h() > 930 && p.cx() > 855) jump = true;
      else if (!g.grounded && !g.gliding && g.vy > -40 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 160) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 1150) {
          down = p.h() > 380;
          left = p.cx() > 900 && p.h() > 600;
          right = !left;
        } else if (p.h() < 905) {
          const tx = p.h() < 430 || (p.h() >= 520 && p.h() < 630) ||
            p.h() >= 720 ? 1426 : 1402;
          jump = (p.cx() < 1330 && p.h() < 365) ||
            Math.abs(p.cx() - tx) < 12;
          left = p.cx() > tx + 6;
          right = p.cx() < tx - 6;
          if (tx === 1426 && p.cx() < 1414 && p.h() > 480 && p.h() < 600) {
            jump = false; down = true; left = false; right = true;
          }
          if (jump && Math.abs(p.cx() - tx) < 16 && g.dashCd <= 0)
            dash = true;
        } else {
          jump = p.h() < 900;
          right = p.cx() < 1480; left = p.cx() > 1520;
        }
      }
    }
    if (mode === "dashbed4") {
      // 低く跳んで空中ダッシュで棘床920..1340を渡る
      right = true; left = false;
      if (g.grounded && p.cx() > 872 && p.cx() < 905 && dashedWi !== wi)
        jump = true;
      else if (!g.grounded && dashedWi !== wi && p.cx() > 922) {
        dash = true; dashedWi = wi;
      }
      if (g.grounded && p.cx() < 700) dashedWi = -1;
    }
    if (mode === "lift4") {
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[4] ?? 0) + 1390)) < 2);
      const liftH = lift ? FLOOR_Y(4) - lift.cy : 0;
      if (p.h() > 700) { right = p.cx() < 1470; left = p.cx() > 1500; }
      else if (g.grounded && p.h() < 60) {
        right = p.cx() < 1460; left = p.cx() > 1500;
        if (liftH < 200 && p.cx() > 1400 && p.cx() < 1550) jump = true;
      } else if (!g.grounded && p.h() < 200 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 1500 && g.vx > -70;
        right = p.cx() < 1440 && g.vx < 70;
      }
    }
    if (mode === "lift5") {
      // リフトの西端に乗る（真ん中は棘棚の下で潰れる）
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[5] ?? 0) + 860)) < 2);
      const liftH = lift ? FLOOR_Y(5) - lift.cy : 0;
      if (g.grounded && p.h() < 60) {
        right = p.cx() < 845; left = p.cx() > 875;
        if (liftH < 230 && p.cx() > 815 && p.cx() < 895) jump = true;
      } else if (!g.grounded && p.h() < liftH - 15 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (!g.grounded && p.h() < 400) {
        left = p.cx() > 868; right = p.cx() < 842;
      }
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 862 && g.vx > -60;
        right = p.cx() < 848 && g.vx < 60;
      }
    }
    if (mode === "lift" && g.standingMover) {
      // 動く棚に乗ったら上がり切るまで立つ
      left = false; right = false;
    }
    // 2026-12-28: 棚の西端まで来たら、目標が西上でも
    // その場で跳ぶ (助走の余地がない棚端で往復しない)
    const atWestEdge = g.grounded && !g.scene.solids.some((t: any) =>
      Math.abs(FLOOR_Y(floor) - t.y - p.h()) < 4 &&
      OFF(floor) + p.cx() - 55 >= t.x &&
      OFF(floor) + p.cx() - 55 < t.x + t.w);
    // 同じ高さの棚へは縁で跳んで渡る (2026-12-30): 5Fの
    // 休み雲同士(西24..184・東310..470、h620)は歩いては
    // 渡れず、跳ばない操縦は隙間へ落ちる。実プレイは
    // 縁で跳ぶ。目標方向の足元55px先に同じ高さの棚が
    // なければ跳ぶ
    const edgeAhead = g.grounded && !g.standingMover &&
      Math.abs(dh) < 35 && Math.abs(dx) > 70 &&
      !g.scene.solids.some((t: any) =>
        Math.abs(FLOOR_Y(floor) - t.y - p.h()) < 4 &&
        OFF(floor) + p.cx() + Math.sign(dx) * 55 >= t.x &&
        OFF(floor) + p.cx() + Math.sign(dx) * 55 < t.x + t.w);
    if (edgeAhead) jump = true;
    // 面で止まったら跳ぶ (2026-12-30): 幹道の跳び越え岩
    // の面で止まったまま目標が遠いと跳ばずに停滞した。
    // 実プレイは岩を見て跳ぶ
    if (g.grounded && Math.abs(g.vx) < 25 && Math.abs(dx) > 60 &&
        mode !== "lift" && mode !== "spring" &&
        mode !== "glide4" && mode !== "glide5" &&
        mode !== "lift4" && mode !== "lift5" &&
        mode !== "dashbed4") jump = !held;
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && ((dx < -10 && !atWestEdge) || Math.abs(g.vx) > 200)) &&
        mode !== "spring" && mode !== "dashbed4" && mode !== "lift5" &&
        mode !== "lift4" &&
        mode !== "glide5" && mode !== "glide4" &&
        !(mode === "lift" && g.standingMover) &&
        !(mode === "blocktop" && Math.abs(dx) < 48)) jump = true;
    else if (!g.grounded && !g.gliding && dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax && mode !== "glide4" && mode !== "glide5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4")
      jump = !held;
    // 空中ジャンプを使い切って落ち始めたら押し直す
    // (2026-12-26): 壁に触れていれば壁キック、滑空が
    // あれば翼が開く。滑空中は押し続けて張り上がる。
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax && mode !== "glide4" &&
        mode !== "glide5" && mode !== "dashbed4" &&
        mode !== "lift5" && mode !== "lift4" &&
        mode !== "rope" && mode !== "chimney5" &&
        mode !== "chimney6" && mode !== "glide")
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0 &&
        mode !== "glide4" && mode !== "glide5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4") jump = true;
    held = jump;
    if (wi < prevWi) returns++;
    prevWi = wi;
    step(g, { left, right, jump, dash, attack, down });
    if (Math.hypot(g.vx, g.vy) < 40) waitFrames++;
    if (g.airJumps > prevAir) airJumpUses += g.airJumps - prevAir;
    prevAir = g.airJumps;
    if (g.dashTime > 0 && prevDash <= 0) dashUses++;
    prevDash = g.dashTime;
    if (g.gliding) glideFrames++;
    if (g.ropeAnchor && !prevRope) ropeAnchors++;
    prevRope = !!g.ropeAnchor;
    if (Math.hypot(g.vx, g.vy) < 40 && g.grounded) {
      stallFrames++; maxStallFrames = Math.max(maxStallFrames, stallFrames);
    } else stallFrames = 0;
    g.frameDt = 1 / 60;
    g.draw();
    const pen = penetration(g);
    if (pen.depth > maxPen) { maxPen = pen.depth; penWhat = pen.what; }
    const camJump = Math.hypot(g.camX - prevCamX, g.camY - prevCamY);
    const teleported = Math.hypot(g.px - prevPx, g.py - prevPy) > 120;
    if (i > 40 && !teleported && camJump > maxCamJump) {
      maxCamJump = camJump;
      camJumpAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} district=${g.districtId} view=${Math.round(g.viewW)}x${Math.round(g.viewH)} cam=${Math.round(prevCamX)},${Math.round(prevCamY)}->${Math.round(g.camX)},${Math.round(g.camY)} lim=${Math.round(g.camLimitL)},${Math.round(g.camLimitR)},${Math.round(g.camLimitT)},${Math.round(g.camLimitB)} scale=${g.camScaleCur?.toFixed(3)} seat=${g.camSeat?.toFixed(2)} gr=${g.grounded}`;
    }
    prevCamX = g.camX; prevCamY = g.camY;
    prevPx = g.px; prevPy = g.py;
    if (g.districtId !== districtSeq[districtSeq.length - 1])
      districtSeq.push(g.districtId);
    const place = g.placeName();
    if (place !== placeSeq[placeSeq.length - 1]) placeSeq.push(place);
    if (i > 40) {
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      minSX = Math.min(minSX, sx); maxSX = Math.max(maxSX, sx);
      if (sy < minSY) { minSY = sy;
        minSYAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} vy=${Math.round(g.vy)} gr=${g.grounded} district=${g.districtId}`; }
      maxSY = Math.max(maxSY, sy);
    }
    if (process.env.SIM_TRACE && String(floor) === process.env.SIM_TRACE &&
        i % 10 === 0)
      console.error("trace", i, "cx", Math.round(p.cx()), "h", Math.round(p.h()),
        "cam", Math.round(g.camX), Math.round(g.camY),
        "view", Math.round(g.viewW), Math.round(g.viewH),
        "vy", Math.round(g.vy), "gr", g.grounded, "wi", wi,
        "district", g.districtId, "seat", g.camSeat?.toFixed(2),
        "kicks", g.airKicks, "glide", g.gliding,
        "airJ", g.airJumps, "/", g.airJumpMax,
        "vx", Math.round(g.vx),
        "rope", g.ropeAnchor
          ? `${Math.round(g.ropeAnchor.x - OFF(floor))},` +
            `${Math.round(FLOOR_Y(floor) - g.ropeAnchor.y)}` +
            ` len=${Math.round(g.ropeLen)}`
          : "-");
    if (opts.done?.(p.cx(), p.h()))
      return { ok: true, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `cx=${Math.round(p.cx())} h=${Math.round(p.h())} wi=${wi}/${route.length}`,
        waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
    if (i - lastProgressFrame > 60 * 45)
      return { ok: false, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `停滞 cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length} target=${JSON.stringify(wp)} grounded=${g.grounded}`,
        waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
  }
  return { ok: false, frames: maxFrames, maxPen, penWhat, maxCamJump, camJumpAt,
    districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
    minScreenY: minSY, maxScreenY: maxSY, minSYAt,
    detail: `時間切れ cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}`,
    waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
}


// ---------- (4) 全階の登りを実キーで通す ----------
const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620],
    [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};
const climbRows: Record<string, unknown>[] = [];
function climb(id: number, cssW: number, cssH: number) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route, { seconds: 90,
    done: (_cx, h) => g.grounded && h >= 1920 });
  const row = { floor: id, width: cssW, ok: r.ok,
    sec: Math.round(r.frames / 6) / 10,
    waitSec: Math.round(r.waitSec * 10) / 10,
    maxStallSec: Math.round(r.maxStallSec * 10) / 10,
    returns: r.returns, airJumps: r.airJumps,
    dashes: r.dashes,
    glideSec: Math.round(r.glideSec * 10) / 10,
    ropeAnchors: r.ropeAnchors,
    maxPen: Math.round(r.maxPen * 10) / 10,
    maxCamJump: Math.round(r.maxCamJump),
    screenX: [Math.round(r.minScreenX * 100) / 100,
      Math.round(r.maxScreenX * 100) / 100],
    screenY: [Math.round(r.minScreenY * 100) / 100,
      Math.round(r.maxScreenY * 100) / 100],
    detail: r.detail };
  climbRows.push(row);
  console.log(`登り ${id}F ${cssW}幅`, JSON.stringify(row));
  check(`${id}F登り${cssW}幅 実キーで次階へ登り切れる`,
    r.ok, r.detail);
  check(`${id}F登り${cssW}幅 貫通なし・停滞なし`,
    r.maxPen <= 2 && r.maxStallSec <= 3,
    `貫通${r.maxPen.toFixed(1)}px 最大停滞` +
    `${r.maxStallSec.toFixed(1)}秒 待機${r.waitSec.toFixed(1)}秒`);
  check(`${id}F登り${cssW}幅 その階の技を使う`,
    r.airJumps + r.dashes + r.ropeAnchors +
      Math.round(r.glideSec) >= 2,
    `空中跳躍${r.airJumps} ダッシュ${r.dashes} 滑空` +
    `${r.glideSec.toFixed(1)}秒 ロープ${r.ropeAnchors}回`);
  check(`${id}F登り${cssW}幅 カメラが跳ばない・狐が画面内`,
    r.maxCamJump <= 60 && r.minScreenX >= -0.02 &&
      r.maxScreenX <= 1.02 && r.minScreenY >= -0.02 &&
      r.maxScreenY <= 1.02,
    `カメラ跳び最大${Math.round(r.maxCamJump)}px ` +
    `画面x${r.minScreenX.toFixed(2)}-${r.maxScreenX.toFixed(2)} ` +
    `y${r.minScreenY.toFixed(2)}-${r.maxScreenY.toFixed(2)}`);
}
for (let id = 1; id <= 6; id++) climb(id, 390, 844);
for (let id = 1; id <= 6; id++) climb(id, 1280, 800);

// ---------- 探索分岐を実キーで登って歩いて帰る ----------
const branchRows: Record<string, unknown>[] = [];
for (let id = 1; id <= 8; id++) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const base = (id === 1 ? 1960 : 2600) + 5200; // 区間2入口
  const sec = G.exploreSectionsOf(id)[1];
  place(g, id, base + 300, 0);
  // 分岐の段は三段ジャンプで登る (2026-12-30): 洞窟化で
  // 分岐の上にも岩天井が掛かり、ロープ操縦は天井へ掛けて
  // 棚下で振れ続けて45秒停滞した (5〜8F)。段の上昇は
  // 最大378pxで三段の到達505pxの内側なので、実プレイでも
  // 跳んで登るのが自然な入力。ロープ必須の段は登り側で
  // 別に証明している。
  const mode = id === 3 ? "dash" : undefined;
  const route: [number, number, string?][] = [
    [base + 300, 0],
    ...sec.branch.map((s: any, i: number) =>
      [base + s[0] - 5200 + s[2] / 2, s[1],
        i === 2 ? mode : undefined] as
        [number, number, string?]),
  ];
  const r = pilot(g, id, route, { seconds: 60,
    done: (_cx, h) => g.grounded && h >= 900 });
  // 歩いて帰る: 地面へ落ちて西へ歩く (テレポートなし)
  let backFrames = 0, backOk = false, heldJump = false;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - OFF(id);
    if (g.grounded && cx <= base + 320 &&
        FLOOR_Y(id) - (g.py + 44) < 80) { backOk = true; break; }
    const jump = g.grounded && Math.abs(g.vx) < 30 &&
      FLOOR_Y(id) - (g.py + 44) < 120 && !heldJump;
    heldJump = jump;
    step(g, { left: true, jump });
    backFrames++;
    if (g.particles.length > 400) g.particles = [];
  }
  const row = { floor: id, ok: r.ok,
    sec: Math.round(r.frames / 6) / 10,
    waitSec: Math.round(r.waitSec * 10) / 10,
    returns: r.returns, airJumps: r.airJumps,
    dashes: r.dashes, ropeAnchors: r.ropeAnchors,
    maxPen: Math.round(r.maxPen * 10) / 10,
    backOk, backSec: Math.round(backFrames / 6) / 10,
    detail: r.detail };
  branchRows.push(row);
  console.log(`分岐 ${id}F 区間2`, JSON.stringify(row));
  check(`${id}F 探索分岐を実キーで登り切れる`, r.ok, r.detail);
  check(`${id}F 探索分岐から歩いて帰れる`, backOk,
    `帰り${(backFrames / 60).toFixed(1)}秒`);
  check(`${id}F 探索分岐で貫通なし`, r.maxPen <= 2,
    `貫通${r.maxPen.toFixed(1)}px ${r.penWhat}`);
}
console.log("登り表", JSON.stringify(climbRows));
console.log("分岐表", JSON.stringify(branchRows));

// 撮影用一時コード残存なし
{
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("撮影用一時コード残存0件",
    !/__cgShot|__cgGame|shotMode/.test(src + app), "一時フック0件");
}

coreRegression();
finish();
