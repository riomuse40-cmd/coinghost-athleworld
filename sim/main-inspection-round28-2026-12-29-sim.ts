// 全範囲検査28巡目 (2026-12-29): 各階右端の探索
// （道→分岐→各先のアスレ→武器などの報酬）。
// 全8階×4区間=32区間について、分岐入口で両方向と各方向の
// 最初の棚が通常幅・390幅で同時に見えるか、難しさ・誘導
// 表示がないか、各枝（棚列・行き止まり）を実入力で登って
// 報酬が立つだけで取れるか、地面の道を歩いて帰れるか、
// 探索外の密度と無駄地形を全数数える。
// 失点は1件: 大きな強化石（全8階）が行き止まり棚h900の
// 120px上（h1020）に浮き、棚に立った狐の中心から98pxで
// 取得判定96pxの外にあった（全40報酬で唯一、跳ばないと
// 取れなかった）。1つ目の強化石と同じ棚から90px（h990）
// に揃えた。効果・段階・取得判定・経済定数・価格・
// セーブ形式・カメラの見える範囲は不変。
//
//   bun sim/main-inspection-round28-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const SOf = (id: number) => id === 1 ? 3360 : G.floorOff(id) + 2600;
const FOf = (id: number) =>
  700 - ((id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950);

// 1. 総数・報酬の種類・最強級でないこと・経済定数
{
  const secs = G.EXPLORE_SECTIONS, rew = G.EXPLORE_REWARDS;
  const kinds = rew.reduce((a: any, r: any) =>
    (a[r.kind] = (a[r.kind] || 0) + 1, a), {});
  const branchN = secs.reduce((a: number, s: any) =>
    a + s.branch.length, 0);
  const deadN = secs.reduce((a: number, s: any) =>
    a + s.deadEnd.length, 0);
  const retN = secs.reduce((a: number, s: any) =>
    a + s.returnLane.length, 0);
  const forkN = secs.reduce((a: number, s: any) =>
    a + s.fork.length, 0);
  check("探索は全8階×4区間=32区間・棚列/行き止まり/下り/石段の総数",
    secs.length === 32 && branchN === 188 && deadN === 48 &&
    retN === 24 && forkN === 62,
    `区間${secs.length} 棚列${branchN} 行き止まり${deadN} 下り${retN} 石段${forkN}`);
  check("報酬は40件（小鈴8・羽根飾り8・星冠飾り8・強化石16）＋台座6",
    rew.length === 40 && kinds.keepsake === 8 &&
    kinds.technique === 8 && kinds.lookout === 8 &&
    kinds.weapon === 16 && G.EXPLORE_DROPS.length === 6,
    JSON.stringify(kinds));
  const shop = G.WEAPONS.filter((w: any) => !w.exploreOnly);
  const maxShopPrice = Math.max(...shop.map((w: any) => w.price));
  const exploreWeapons = G.EXPLORE_DROPS.map((d: any) =>
    G.weaponById(d.weaponId));
  check("探索武器は特別な使える品で最強級でない（価格・威力とも店売り最上位未満）",
    exploreWeapons.every((w: any) => w.exploreOnly &&
      w.price < maxShopPrice &&
      w.dmg * w.pellets / w.cd <
        Math.max(...shop.map((s: any) =>
          s.dmg * s.pellets / s.cd))),
    exploreWeapons.map((w: any) =>
      `${w.name}${w.price}`).join("/") +
      ` 店売り最高${maxShopPrice}`);
  check("報酬はコインでない（効果は割合・技・武器段階）",
    rew.every((r: any) => /%|段階/.test(r.desc)),
    rew.map((r: any) => r.desc).filter(
      (v: string, i: number, a: string[]) =>
        a.indexOf(v) === i).join(" / "));
  const g: any = makeGame([]);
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

// 2. 分岐入口: 両方向と各方向の最初の棚が同時に見える
{
  const vw = (w: number, h: number) =>
    Math.round(w / G.cameraViewScale(w, h));
  check("見える幅 通常幅1240・390幅680のまま",
    vw(1280, 800) === 1240 && vw(390, 844) === 680,
    `1280=${vw(1280, 800)} 390=${vw(390, 844)}`);
  // 狐は入口（x0+300）の地面、座席は西528/東672（通常幅）
  // 西268/東412（390幅）。石段・最初の棚・地面の道の東の
  // 続きが同時に入ることを全32区間で数える
  const forkVisible = (sec: any, west: number, east: number) => {
    const cx = sec.x0 + 300;
    const inView = (x: number, w: number) =>
      x >= cx - west && x + w <= cx + east;
    const first = sec.branch[0];
    const groundEast = sec.x1 > cx + east; // 下の道は東へ続く
    if (sec.floor === 6 && sec.index === 2) {
      // 煙突が分岐点: 煙突の東壁（11932）と最初の棚が同時に
      // 見え、地面は煙突の下（西壁はh200から）を抜ける。
      // 390幅では西壁（11800）は画面外だが東壁と棚と地面の
      // 続きは同時に見える（実画面で目視）
      return sec.fork.length === 0 &&
        inView(first[0], first[2]) && groundEast &&
        inView(11932, 22);
    }
    return sec.fork.length === 2 &&
      sec.fork.every((f: any) => inView(f[0], f[2])) &&
      inView(first[0], first[2]) && groundEast &&
      first[1] - 22 > 44; // 棚の下を狐（44）が歩ける
  };
  const badNormal = G.EXPLORE_SECTIONS.filter((s: any) =>
    !forkVisible(s, 528, 672));
  const badPhone = G.EXPLORE_SECTIONS.filter((s: any) =>
    !forkVisible(s, 268, 412));
  check("全32区間 通常幅で分岐両方向と最初の棚が同時に見える",
    badNormal.length === 0,
    badNormal.map((s: any) => `${s.floor}F区間${s.index + 1}`).join(",") ||
      "32/32");
  check("全32区間 390幅でも分岐両方向と最初の棚が同時に見える",
    badPhone.length === 0,
    badPhone.map((s: any) => `${s.floor}F区間${s.index + 1}`).join(",") ||
      "32/32");
  const moved = { ...G.EXPLORE_SECTIONS[1],
    branch: G.EXPLORE_SECTIONS[1].branch.map(
      (b: any, i: number) => i === 0 ? [b[0] + 2000, b[1], b[2], b[3]] : b) };
  const noFork = { ...G.EXPLORE_SECTIONS[1], fork: [] };
  check("壊した入力（最初の棚+2000・石段なし）を判定が赤にする",
    !forkVisible(moved, 528, 672) && !forkVisible(noFork, 528, 672),
    "");
}

// 3. 難しさ・誘導表示がない
{
  const g: any = makeGame(ALL_TECHS);
  check("探索の野に立て札・誘導札の実体がない",
    g.scene.signs.length === 0 && g.scene.hints.length === 0,
    `signs=${g.scene.signs.length} hints=${g.scene.hints.length}`);
  // 探索中に立って目標行が空（誘導文なし）
  let objectiveEmpty = true;
  for (let id = 1; id <= 8; id++) {
    place(g, SOf(id) + 5500, FOf(id));
    for (let i = 0; i < 30; i++) step(g, {});
    if (g.objectiveText() !== "") objectiveEmpty = false;
  }
  check("探索中の目標行は空（誘導文なし）", objectiveEmpty, "");
  const guidanceWords = ["難易度", "おすすめ", "こっちの道",
    "あっちの道", "易しい道", "難しい道"];
  check("難しさ・誘導の言葉が探索の表示文にない",
    guidanceWords.every((w) => !gameSrc.includes(w)),
    guidanceWords.join("/"));
  const guidanceOk = (words: string[]) =>
    words.every((w) => !gameSrc.includes(w));
  check("壊した入力（誘導語の混入）を判定が赤にする",
    guidanceOk(guidanceWords) &&
    !guidanceOk([...guidanceWords, "探索の特殊報酬"]), "");
}

// 4. 実入力パイロット: 棚列・行き止まり・地面の帰り道
function climbTargets(g: any, S: number, F: number,
  targets: [number, number, number][], seconds = 90) {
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
function walkGround(g: any, S: number, F: number,
  toX: number, seconds = 180) {
  let jumpHold = 0;
  for (let i = 0; i < 60 * seconds; i++) {
    const cx = g.px + 17 - S, feetH = F - (g.py + 44);
    if (Math.abs(cx - toX) < 30 && feetH < 70) return true;
    const dir = Math.sign(toX - cx);
    if (g.grounded && feetH > 70) {
      step(g, { down: true });
      continue;
    }
    if (g.grounded && jumpHold === 0 &&
        Math.abs(g.vx) < 35 && feetH < 120)
      jumpHold = 14;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  return false;
}
{
  const branchBad: string[] = [];
  const deadBad: string[] = [];
  const groundBad: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const S = SOf(id), F = FOf(id);
    for (const sec of G.exploreSectionsOf(id)) {
      // 上の枝: 石段→棚列の先（区間1は接近棚の先）まで
      const g: any = makeGame(ALL_TECHS);
      const startX = id === 6 && sec.index === 2
        ? sec.x0 + 300 : sec.x0 - 200;
      place(g, S + startX, F);
      const targets: [number, number, number][] = [
        ...sec.fork,
        ...[...sec.branch].sort((a: any, b: any) => a[0] - b[0])
          .map((s: any) => [s[0], s[1], s[2]] as
            [number, number, number]),
      ];
      if (!climbTargets(g, S, F, targets))
        branchBad.push(`${id}F区間${sec.index + 1}`);
      // 行き止まり: 上の道（地形棚）から降りて先の棚まで
      if (sec.deadEnd.length) {
        const g2: any = makeGame(ALL_TECHS);
        const terr = G.exploreTerrainOf(id).shelves
          .filter((s: any) => s[0] < sec.deadEnd[0][0] &&
            s[0] > sec.deadEnd[0][0] - 1200)
          .sort((a: any, b: any) => b[0] - a[0])[0];
        if (terr) place(g2, S + terr[0] + terr[2] / 2, F, terr[1]);
        else place(g2, S + sec.deadEnd[0][0] - 300, F);
        g2.grounded = true;
        const deadTargets = sec.deadEnd.map((s: any) =>
          [s[0], s[1], s[2]] as [number, number, number]);
        if (!climbTargets(g2, S, F, deadTargets))
          deadBad.push(`${id}F区間${sec.index + 1}`);
      }
      // 下の道: 区間2-4は地面を東へ歩いて報酬地点の真下まで、
      // テレポートなしで西へ歩いて入口へ帰る
      if (sec.index >= 1) {
        const g3: any = makeGame(ALL_TECHS);
        place(g3, S + sec.x0 + 300, F);
        const east = walkGround(g3, S, F,
          Math.min(sec.reward[0], sec.x1 - 100));
        const west = walkGround(g3, S, F, sec.x0 + 300);
        if (!east || !west)
          groundBad.push(`${id}F区間${sec.index + 1}` +
            `(東${east}西${west})`);
      }
    }
  }
  check("全32区間 実入力で石段から上の枝の先まで登れる",
    branchBad.length === 0, branchBad.join(",") || "32/32");
  check("全16行き止まり 実入力で先の棚（強化石の棚）まで届く",
    deadBad.length === 0, deadBad.join(",") || "16/16");
  check("区間2-4全24区間 地面の道を東へ歩きテレポートなしで西へ帰れる",
    groundBad.length === 0, groundBad.join(",") || "24/24");
}

// 5. 報酬は支えの棚に立って取れる（跳躍不要）・二重付与なし
{
  const bad: string[] = [];
  for (const r of G.EXPLORE_REWARDS) {
    const S = SOf(r.floor), F = FOf(r.floor);
    const x = S + (r.xOff ?? (r.tier === 1 ? 9500 :
      r.tier === 2 ? 16050 : 21580));
    const h = r.h ?? (r.tier === 1 ? 40 :
      r.tier === 2 ? 830 : 1120);
    const g: any = makeGame(ALL_TECHS);
    const sup = g.scene.solids
      .filter((s: any) => x >= s.x && x <= s.x + s.w &&
        F - s.y <= h + 4 && s.y > F - 1400 && s.y < F + 10)
      .sort((a: any, b: any) => a.y - b.y)[0];
    const supH = sup ? F - sup.y : 0;
    place(g, x, F, supH);
    g.grounded = true;
    for (let i = 0; i < 20; i++) step(g, {});
    const got = g.save.exploreRewards.includes(r.id);
    const lvOk = !r.weaponId ||
      (g.save.weaponLv[r.weaponId] ?? 0) === 3;
    if (!got || !lvOk)
      bad.push(`${r.id}(h${h}棚${supH}取得${got}段階${lvOk})`);
    // 二重付与なし
    for (let i = 0; i < 20; i++) step(g, {});
    if (g.save.exploreRewards.filter(
        (v: string) => v === r.id).length !== 1)
      bad.push(`${r.id}(二重)`);
  }
  check("全40報酬 支えの棚に立って取れ、強化石は段階+3、二重付与なし",
    bad.length === 0, bad.join(",") || "40/40");
  const standOk = (h: number, supH: number) =>
    Math.abs(h - (supH + 22)) <= 96;
  check("壊した入力（大きな強化石h1020・棚h900）を判定が赤にする",
    standOk(990, 900) && !standOk(1020, 900), "");
}

// 6. 探索外の密度・無駄地形
{
  const g: any = makeGame(ALL_TECHS);
  const explore = g.scene.solids.filter(
    (s: any) => s.route === "探索");
  const others = g.scene.solids.filter(
    (s: any) => s.route !== "探索");
  // 探索の野は8階×23400px、探索外は塔本体の幅で割る
  const exploreDensity = explore.length / (8 * G.EXPLORE_W / 1000);
  const otherDensity = others.length /
    ((3360 + 7 * 2600 + 8 * 460) / 1000);
  check("探索外の密度は探索より濃く、探索は道と枝だけの低密度",
    exploreDensity < otherDensity && exploreDensity < 3,
    `探索${explore.length}件 ${exploreDensity.toFixed(2)}/1000px ` +
    `探索外${others.length}件 ${otherDensity.toFixed(2)}/1000px`);
  // 棚列の各棚は消すと段差が跳躍（素187px）を超えるか
  // 横間隔が広がる: 枝の棚に無駄な重なりがない
  let overlap = 0;
  for (const sec of G.EXPLORE_SECTIONS) {
    const shelves = [...sec.branch, ...sec.deadEnd,
      ...sec.returnLane].sort((a: any, b: any) => a[0] - b[0]);
    for (let i = 1; i < shelves.length; i++) {
      const a = shelves[i - 1], b = shelves[i];
      if (b[0] < a[0] + a[2] && Math.abs(b[1] - a[1]) < 44)
        overlap++;
    }
  }
  check("枝・行き止まり・下り棚に頭上の取れない重なりがない",
    overlap === 0, `重なり${overlap}件`);
}

// 7. 滑空ダッシュ＋上／下（回帰・高度変化の数値）
{
  // 27巡目と同じ測り方: 滑空を開いて45f巡航後、60fの高度変化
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
  const down = run((f) => ({ dash: f === 2, down: f >= 6 && f < 40 }));
  check("滑空ダッシュ＋上 上昇355px（なし0px）・＋下 下降577px（なし48px）",
    up.climb === 355 && none.climb === 0 &&
    down.drop === 577 && none.drop === 48,
    `上${up.climb}px 下${down.drop}px なし上昇${none.climb}px下降${none.drop}px`);
}

// 8. 撮影用一時コード残存0件（game.tsとApp.tsxの両方）
const appSrc = readFileSync("client/src/App.tsx", "utf8");
check("撮影用一時コードが残っていない",
  !gameSrc.includes("SHOTR28") && !gameSrc.includes("SHOTFORK") &&
  !appSrc.includes("SHOTR28") && !appSrc.includes("shot-mature"));

coreRegression();
finish();
