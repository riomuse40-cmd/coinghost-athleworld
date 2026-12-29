// 全範囲検査32巡目 (2026-12-29): 各階右端の探索を
// 全階・全枝、その階までに覚えた技だけで実入力で辿る。
// 28巡目は全技ありで登ったため、今回は技を階ごとの
// 累積（1F二段→2F三段→3Fダッシュ→4F滑空→5Fロープ）
// に絞り、分岐入口で両方向と最初の棚が通常幅・390幅で
// 同時に見えること、枝・行き止まり・地形棚の先の報酬、
// 降りて歩いて入口へ帰る道、拾い物が支えの棚に立って
// 取れること、貫通・頭上空間・札の被りを全数数える。
// 失点は1件: 星のかけら explore-s{1..8} が全階とも
// x16920・h600固定で行き止まり中段棚の西端の外の
// 空中に浮き、棚に立っても取得判定の外だった。
// 中段棚の上面から38pxへ移し、立ったまま取れる形に
// 揃えた（id・金額・取得判定は不変）。
// 経済定数・価格・セーブ形式・カメラの見える範囲は不変。
//
//   bun sim/main-inspection-round32-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const SOf = (id: number) => id === 1 ? 3360 : G.floorOff(id) + 2600;
const FOf = (id: number) =>
  700 - ((id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950);
// その階までに覚えた技だけ（後の技で誤魔化さない）
const TECHS: Record<number, string[]> = {
  1: ["double"],
  2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"],
  5: ["double", "triple", "dash", "glide", "rope"],
  6: ["double", "triple", "dash", "glide", "rope"],
  7: ["double", "triple", "dash", "glide", "rope"],
  8: ["double", "triple", "dash", "glide", "rope"],
};

// 1. 総数・経済定数・カメラ・棘（回帰の固定）
{
  const secs = G.EXPLORE_SECTIONS;
  const branchN = secs.reduce((a: number, s: any) =>
    a + s.branch.length, 0);
  const deadN = secs.reduce((a: number, s: any) =>
    a + s.deadEnd.length, 0);
  const retN = secs.reduce((a: number, s: any) =>
    a + s.returnLane.length, 0);
  const forkN = secs.reduce((a: number, s: any) =>
    a + s.fork.length, 0);
  const terrN = G.EXPLORE_TERRAIN.reduce((a: number, t: any) =>
    a + t.shelves.length, 0);
  check("探索は全8階×4区間=32区間・棚の総数",
    secs.length === 32 && branchN === 188 && deadN === 48 &&
    retN === 24 && forkN === 62 && terrN === 45,
    `区間${secs.length} 枝${branchN} 行き止まり${deadN} ` +
    `下り${retN} 石段${forkN} 地形棚${terrN}`);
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
    G.CAMERA.viewWCap === 1240 && G.CAMERA.viewWPhone === 680,
    clear.join("/"));
  const econOk = (c: number[]) => JSON.stringify(c) ===
    JSON.stringify([27, 405, 1800, 10500, 33000, 90000]);
  check("壊した入力（基礎41）を判定が赤にする",
    econOk(clear) && !econOk([41, ...clear.slice(1)]), "");
  const spikeBlock = gameSrc.slice(
    gameSrc.indexOf("for (const sp of spikeSeen)"),
    gameSrc.indexOf("spikeSprites.set") + 200)
    .split("\n").filter((l: string) =>
      !l.trim().startsWith("//")).join("\n");
  check("棘は(w,h)だけの焼き付け絵・歯22px固定・時間の項なし",
    spikeBlock.includes("const w = 22;") &&
    !/this\.time|Date\.now/.test(spikeBlock), "");
}

// 2. 分岐入口: 実地形で両方向と最初の棚が同時に見える
{
  const g: any = makeGame(ALL_TECHS);
  const forkVisible = (sec: any, west: number, east: number) => {
    const S = SOf(sec.floor), F = FOf(sec.floor);
    const cx = sec.x0 + 300;
    const inView = (x: number, w: number) =>
      x >= cx - west && x + w <= cx + east;
    const first = sec.branch[0];
    // 最初の棚と石段が実地形として存在する
    const solidAt = (x: number, h: number, w: number) =>
      g.scene.solids.some((s: any) =>
        Math.abs(s.x - (S + x)) < 1 && Math.abs(F - s.y - h) < 1 &&
        Math.abs(s.w - w) < 1);
    if (!solidAt(first[0], first[1], first[2])) return false;
    if (sec.floor === 6 && sec.index === 2)
      return sec.fork.length === 0 &&
        inView(first[0], first[2]) && inView(11932, 22) &&
        sec.x1 > cx + east;
    return sec.fork.length === 2 &&
      sec.fork.every((f: any) =>
        inView(f[0], f[2]) && solidAt(f[0], f[1], f[2])) &&
      inView(first[0], first[2]) && sec.x1 > cx + east &&
      first[1] - 22 > 44; // 棚の下を狐（44）が歩ける
  };
  const badN = G.EXPLORE_SECTIONS.filter((s: any) =>
    !forkVisible(s, 528, 672));
  const badP = G.EXPLORE_SECTIONS.filter((s: any) =>
    !forkVisible(s, 268, 412));
  check("全32区間 通常幅で分岐両方向と最初の棚が同時に見える",
    badN.length === 0,
    badN.map((s: any) => `${s.floor}F区間${s.index + 1}`)
      .join(",") || "32/32");
  check("全32区間 390幅でも分岐両方向と最初の棚が同時に見える",
    badP.length === 0,
    badP.map((s: any) => `${s.floor}F区間${s.index + 1}`)
      .join(",") || "32/32");
  const moved = { ...G.EXPLORE_SECTIONS[1],
    branch: G.EXPLORE_SECTIONS[1].branch.map(
      (b: any, i: number) =>
        i === 0 ? [b[0] + 2000, b[1], b[2], b[3]] : b) };
  check("壊した入力（最初の棚+2000）を判定が赤にする",
    !forkVisible(moved, 528, 672), "");
  // 難しさ・誘導表示なし
  let objectiveEmpty = true;
  for (let id = 1; id <= 8; id++) {
    place(g, SOf(id) + 5500, FOf(id));
    for (let i = 0; i < 30; i++) step(g, {});
    if (g.objectiveText() !== "") objectiveEmpty = false;
  }
  check("探索の野に立て札・誘導札がなく目標行も空",
    g.scene.signs.length === 0 && g.scene.hints.length === 0 &&
    objectiveEmpty,
    `signs=${g.scene.signs.length} hints=${g.scene.hints.length}`);
}

// 実入力パイロット（28巡目と同じ操縦、技だけ階の累積に絞る）
function climb(g: any, S: number, F: number,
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
function walkBack(g: any, S: number, F: number, toX: number,
  seconds = 180) {
  let jumpHold = 0, airJump = 0;
  for (let i = 0; i < 60 * seconds; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (Math.abs(cx - toX) < 30 && feetH < 70) return true;
    const dir = Math.sign(toX - cx);
    if (g.grounded && feetH > 70) {
      step(g, { down: true });
      continue;
    }
    if (g.grounded) {
      airJump = 0;
      if (jumpHold === 0 && Math.abs(g.vx) < 35 && feetH < 120)
        jumpHold = 14;
    } else if (jumpHold === 0 && airJump < 2 &&
        g.vy > 60 && feetH < 260) {
      jumpHold = 12; airJump++;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  return false;
}

// 3. 全枝をその階までの技で登り、降りて歩いて帰る
{
  const branchBad: string[] = [], deadBad: string[] = [],
    returnBad: string[] = [], terrBad: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const S = SOf(id), F = FOf(id);
    for (const sec of G.exploreSectionsOf(id)) {
      const g: any = makeGame(TECHS[id]);
      place(g, S + (id === 6 && sec.index === 2
        ? sec.x0 + 300 : sec.x0 - 200), F);
      const targets: [number, number, number][] = [
        ...sec.fork,
        ...[...sec.branch].sort((a: any, b: any) => a[0] - b[0])
          .map((s: any) => [s[0], s[1], s[2]] as
            [number, number, number]),
      ];
      if (!climb(g, S, F, targets))
        branchBad.push(`${id}F区間${sec.index + 1}`);
      if (!walkBack(g, S, F, sec.x0 + 300))
        returnBad.push(`${id}F区間${sec.index + 1}枝先`);
      if (sec.deadEnd.length) {
        const g2: any = makeGame(TECHS[id]);
        const terr = G.exploreTerrainOf(id).shelves
          .filter((s: any) => s[0] < sec.deadEnd[0][0] &&
            s[0] > sec.deadEnd[0][0] - 1200)
          .sort((a: any, b: any) => b[0] - a[0])[0];
        if (terr) place(g2, S + terr[0] + terr[2] / 2, F, terr[1]);
        else place(g2, S + sec.deadEnd[0][0] - 300, F);
        g2.grounded = true;
        if (!climb(g2, S, F, sec.deadEnd.map((s: any) =>
          [s[0], s[1], s[2]] as [number, number, number])))
          deadBad.push(`${id}F区間${sec.index + 1}`);
        if (!walkBack(g2, S, F, sec.x0 + 300))
          returnBad.push(`${id}F区間${sec.index + 1}行き止まり`);
      }
    }
    // 地形棚は孤立していない: 地面・枝・行き止まり・
    // 下り棚のどれかから、その階までの跳躍（1F二段346・
    // 2F以降三段505）で届く棚だけが置かれている
    const secs = G.exploreSectionsOf(id);
    // 上昇・横間隔の上限はその階までの技で決める
    // （二段346／三段505／ダッシュ跳び／滑空／ロープ）
    const [rise, gapMax] = ([[346, 420], [505, 560],
      [560, 760], [620, 1150], [700, 1150], [700, 1150],
      [700, 1150], [700, 1150]][id - 1] as [number, number]);
    const nodes: [number, number, number][] = [
      [0, 0, G.EXPLORE_W],
      ...secs.flatMap((sec: any) =>
        [...sec.fork, ...sec.branch, ...sec.deadEnd,
          ...sec.returnLane].map((s: any) =>
          [s[0], s[1], s[2]] as [number, number, number])),
      ...G.exploreTerrainOf(id).shelves.map((s: any) =>
        [s[0], s[1], s[2]] as [number, number, number]),
    ];
    const reach = new Set<number>([0]);
    let grew = true;
    while (grew) {
      grew = false;
      nodes.forEach((n, i) => {
        if (reach.has(i)) return;
        for (const j of reach) {
          const m = nodes[j] as [number, number, number];
          const gap = Math.max(0,
            Math.max(n[0], m[0]) -
            Math.min(n[0] + n[2], m[0] + m[2]));
          if (n[1] - m[1] <= rise && gap <= gapMax) {
            reach.add(i); grew = true; break;
          }
        }
      });
    }
    const terrStart = nodes.length -
      G.exploreTerrainOf(id).shelves.length;
    G.exploreTerrainOf(id).shelves.forEach((s: any, i: number) => {
      if (!reach.has(terrStart + i))
        terrBad.push(`${id}F地形棚${s[0]}/h${s[1]}`);
    });
  }
  check("全32区間 その階までの技で石段から枝の先まで登れる",
    branchBad.length === 0, branchBad.join(",") || "32/32");
  check("全16行き止まり その階までの技で先の棚まで届く",
    deadBad.length === 0, deadBad.join(",") || "16/16");
  check("地形棚45枚は孤立せず地面・枝から跳躍で届く",
    terrBad.length === 0, terrBad.join(",") || "45/45");
  check("枝先・行き止まりから降りて歩いて入口へ帰れる",
    returnBad.length === 0, returnBad.join(",") || "全件");
}

// 4. 拾い物は支えの棚に立って取れる・二重付与なし
{
  const bad: string[] = [];
  let n = 0;
  const supportH = (g: any, x: number, F: number, h: number) => {
    const sup = g.scene.solids
      .filter((s: any) => x >= s.x && x <= s.x + s.w &&
        F - s.y <= h + 4 && s.y > F - 1600 && s.y < F + 10)
      .sort((a: any, b: any) => a.y - b.y)[0];
    return sup ? F - sup.y : 0;
  };
  for (let id = 1; id <= 8; id++) {
    const S = SOf(id), F = FOf(id);
    const probe: any = makeGame(TECHS[id]);
    const items: [string, number, number, string][] = [
      ...probe.scene.caches
        .filter((c: any) =>
          new RegExp(`^explore-(c${id}-[1-4]|upper${id}|` +
            `cave${id}|section${id}-0)$`).test(c.id) ||
          (id === 6 && c.id === "explore-c6-chimney"))
        .map((c: any) => [c.id, c.x, F - c.y, "caches"]),
      ...probe.scene.shards
        .filter((c: any) => c.id === `explore-s${id}` ||
          (id === 6 && c.id === "explore-s6-chimney"))
        .map((c: any) => [c.id, c.x, F - c.y, "starShards"]),
      ...G.EXPLORE_REWARDS.filter((r: any) => r.floor === id)
        .map((r: any) => [r.id,
          S + (r.xOff ?? (r.tier === 1 ? 9500 :
            r.tier === 2 ? 16050 : 21580)),
          r.h ?? (r.tier === 1 ? 40 : 1120), "exploreRewards"]),
    ];
    for (const [itemId, x, h, key] of items) {
      n++;
      const g: any = makeGame(TECHS[id]);
      const supH = supportH(g, x, F, h);
      // 支えから38px（隠しコイン・かけら）か報酬の高さで
      // 立った狐の中心から取得判定内にあること
      if (Math.abs(h - (supH + 22)) > 74)
        bad.push(`${itemId}(h${h}棚${supH})`);
      place(g, x, F, supH);
      g.grounded = true;
      for (let i = 0; i < 20; i++) step(g, {});
      if (!g.save[key].includes(itemId))
        bad.push(`${itemId}(立って取れない)`);
      for (let i = 0; i < 20; i++) step(g, {});
      if (g.save[key].filter((v: string) => v === itemId)
          .length !== 1)
        bad.push(`${itemId}(二重)`);
    }
    // 台座武器（1〜6階）は地面に立って触れて入手、二重なし
    const ped = probe.scene.pedestals
      .find((p: any) => p.floorId === id);
    if (ped) {
      n++;
      const g: any = makeGame(TECHS[id]);
      place(g, ped.x, F);
      g.grounded = true;
      for (let i = 0; i < 20; i++) step(g, {});
      if (!g.save.ownedWeapons.includes(ped.weaponId))
        bad.push(`${ped.id}(入手できない)`);
    }
  }
  check("探索の拾い物すべて支えの棚に立って取れ二重付与なし",
    bad.length === 0, bad.join(",") || `${n}件`);
  const standOk = (h: number, supH: number) =>
    Math.abs(h - (supH + 22)) <= 74;
  check("壊した入力（かけらh600・棚h660の西端外）を判定が赤にする",
    standOk(698, 660) && !standOk(600, 440), "");
}

// 5. 貫通・頭上空間・札の被り
{
  const g: any = makeGame(ALL_TECHS);
  let pen = 0, seam = 0;
  for (let id = 1; id <= 8; id++) {
    const S = SOf(id), F = FOf(id);
    const solids = g.scene.solids.filter((s: any) =>
      s.x >= S - 800 && s.x < S + G.EXPLORE_W &&
      s.y < F + 10 && s.y + s.h > F - 1600);
    for (let i = 0; i < solids.length; i++)
      for (let j = i + 1; j < solids.length; j++) {
        const a = solids[i], b = solids[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) -
          Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) -
          Math.max(a.y, b.y);
        if (ox > 0 && oy > 0) {
          // 東端の外壁が地面の板に継ぐ継ぎ目だけ許す
          if (ox === 18 && oy === 340) seam++;
          else pen++;
        }
      }
  }
  check("探索地形の貫通なし（外壁と地面の継ぎ目だけ）",
    pen === 0, `貫通${pen} 継ぎ目${seam}`);
  let lowHead = 0;
  for (const sec of G.EXPLORE_SECTIONS) {
    const S = SOf(sec.floor), F = FOf(sec.floor);
    const shelves = [...sec.branch, ...sec.deadEnd,
      ...sec.returnLane,
      ...G.exploreTerrainOf(sec.floor).shelves
        .filter((s: any) => s[0] >= sec.x0 && s[0] < sec.x1)];
    for (const sh of shelves) {
      const x0 = S + sh[0], x1 = x0 + sh[2], top = F - sh[1];
      for (const s of g.scene.solids)
        if (s.x < x1 && s.x + s.w > x0 && s.y + s.h <= top &&
            s.y + s.h > top - 200 && top - (s.y + s.h) < 44)
          lowHead++;
    }
  }
  check("探索の棚の頭上に狐が立てない重なりがない",
    lowHead === 0, `頭上不足${lowHead}件`);
  // 札（幅=文字数×22+38・高さ46）が地形・棘・他の札と重ならない
  const signs: any[] = [];
  for (let id = 1; id <= 8; id++) {
    const S = SOf(id), F = FOf(id);
    const add = (itemId: string, label: string,
      x: number, y: number) => {
      const [sox, soy] = G.PICKUP_SIGN_OFFSETS[itemId] ?? [0, 0];
      const w = label.length * 22 + 38;
      signs.push({ itemId, floor: id, x0: x + sox - w / 2,
        x1: x + sox + w / 2, y0: y + soy - 23, y1: y + soy + 23 });
    };
    for (const c of g.scene.caches)
      if (new RegExp(`^explore-(c${id}-[1-4]|upper${id}|` +
          `cave${id}|section${id}-0)$`).test(c.id) ||
          (id === 6 && c.id === "explore-c6-chimney"))
        add(c.id, "隠しコイン", c.x, c.y - 30);
    for (const c of g.scene.shards)
      if (c.id === `explore-s${id}` ||
          (id === 6 && c.id === "explore-s6-chimney"))
        add(c.id, "星のかけら", c.x, c.y - 40);
    for (const r of G.EXPLORE_REWARDS.filter(
      (r: any) => r.floor === id))
      add(r.id, r.name,
        S + (r.xOff ?? (r.tier === 1 ? 9500 :
          r.tier === 2 ? 16050 : 21580)),
        F - (r.h ?? (r.tier === 1 ? 40 : 1120)) - 44);
  }
  let signOv = 0;
  const ovRect = (a: any, b: any) =>
    Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 &&
    Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0;
  for (const sg of signs) {
    const F = FOf(sg.floor);
    for (const s of g.scene.solids)
      if (Math.abs(s.y - F) < 1700 &&
          ovRect(sg, { x0: s.x, x1: s.x + s.w,
            y0: s.y, y1: s.y + s.h })) signOv++;
    for (const sp of g.scene.spikes)
      if (Math.abs(sp.y - F) < 1700 &&
          ovRect(sg, { x0: sp.x, x1: sp.x + sp.w,
            y0: sp.y, y1: sp.y + sp.h })) signOv++;
  }
  for (let i = 0; i < signs.length; i++)
    for (let j = i + 1; j < signs.length; j++)
      if (signs[i].floor === signs[j].floor &&
          ovRect(signs[i], signs[j])) signOv++;
  check("探索の札が地形・棘・他の札と重ならない",
    signOv === 0, `札${signs.length}件 重なり${signOv}`);
}

// 6. 技の壁はその技なしでは地面歩行で越えられない
{
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const S = SOf(id), F = FOf(id);
    const ped = makeGame([]).scene.pedestals
      .find((p: any) => p.floorId === id);
    const prev = (TECHS[id] as string[]).slice(0, -1);
    const g: any = makeGame(prev);
    place(g, S + 300, F);
    const reached = walkBack(g, S, F, ped.x - S, 60);
    if (reached || g.save.ownedWeapons.includes(ped.weaponId))
      bad.push(`${id}F`);
  }
  check("技の壁はその技なしでは台座へ届かない（全6階）",
    bad.length === 0, bad.join(",") || "6/6");
}

// 7. 滑空ダッシュ＋上／下（回帰・高度変化の数値）
{
  const run = (script: (f: number) => any) => {
    const g: any = makeGame(ALL_TECHS);
    place(g, 13360, 700, 1400);
    g.airJumps = g.airJumpMax; g.vy = 500;
    for (let f = 0; f < 30 && !g.gliding; f++)
      step(g, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(g, { right: true });
    const alt0 = 700 - (g.py + 44);
    let maxAlt = alt0, minAlt = alt0;
    for (let f = 0; f < 60; f++) {
      step(g, { right: true, ...script(f) });
      const alt = 700 - (g.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
    }
    return { climb: Math.round(maxAlt - alt0),
      drop: Math.round(alt0 - minAlt) };
  };
  const up = run((f) => ({ dash: f === 2, jump: f >= 6 && f < 40 }));
  const none = run((f) => ({ dash: f === 2 }));
  const down = run((f) =>
    ({ dash: f === 2, down: f >= 6 && f < 40 }));
  check("滑空ダッシュ＋上 上昇355px（なし0px）・＋下 下降577px（なし48px）",
    up.climb === 355 && none.climb === 0 &&
    down.drop === 577 && none.drop === 48,
    `上${up.climb}px 下${down.drop}px ` +
    `なし上昇${none.climb}px下降${none.drop}px`);
}

// 8. 撮影用一時コード残存0件
const appSrc = readFileSync("client/src/App.tsx", "utf8");
check("撮影用一時コードが残っていない",
  !gameSrc.includes("SHOTR32") && !appSrc.includes("SHOTR32") &&
  !appSrc.includes("shot-mature"));

coreRegression();
finish();
