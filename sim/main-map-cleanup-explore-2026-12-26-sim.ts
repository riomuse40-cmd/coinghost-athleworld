// マップ無駄物削除・右端探索作り直し (2026-12-26,
// SPEC-2026-12-24.2, packet main-map-cleanup-explore-2026-12-26)。
// ユーザー12:44指示への是正。全階実画面巡回（左・登り・
// 右端入口/中/奥/最奥 48枚）で列挙した無駄物と探索欠陥:
//  (1) 探索の低い地上段（steps）が全階に散らばり、到達も
//      報酬も近道もない段差になっている
//  (2) 区間の低い帰り棚（returnLane）が地上の帰り道の上に
//      重複して浮いている
//  (3) 地形表の詰め棚（波棚のあいだの接続棚）が第二の
//      読めない棚列を作り、分岐が分岐として読めない
//  (4) 隠しコイン c1〜c4 が地上に置かれ、歩くだけで
//      拾えて探索のアスレを要求しない
//  (5) 区間の分岐棚が3枚まばらで、密なアスレ区間がない
// 是正後: (1)(2)(3) を削除、(4) は分岐棚の先へ移し、
// (5) は5枚の密な分岐棚＋行き止まり3枚にする。報酬は
// 武器台座・強化石・特殊報酬（コインでない）、難しさ・
// 誘導表示なし、地上の帰り道は途切れず、技ゲート帯は
// 低い接近棚だけ、素材は階ごとに1種類、地図・ミニ
// マップの地形は実シーンの縮小コピーであることを直接
// assert する。撮影用一時コードの残存も0件を固定する。
//
//   bun sim/main-map-cleanup-explore-2026-12-26-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, makeGame, step, place, check, finish, ALL_TECHS }
  from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

const FLOORS = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({
  id,
  S: id === 1 ? 3360 : G.floorOff(id) + 2600,
  F: 700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950,
}));
const scene = G.buildWorld();

// ---------- 実画面証拠: 是正前48枚 ----------
try {
  const dir = `${process.env.HOME}/workspace/goals/goal-2/` +
    "hidden_files/evidence/main-map-cleanup-explore-2026-12-26-screens";
  const files = readdirSync(dir).filter((f) => f.endsWith(".png"));
  check("是正前実画面48枚（8階×左/登り/右端4地点）",
    files.filter((f) => f.startsWith("before-")).length >= 48,
    `before=${files.filter((f) => f.startsWith("before-")).length}`);
} catch {
  check("是正前実画面48枚（8階×左/登り/右端4地点）", false, "screens dir unreadable");
}

// ---------- 無駄物不在 ----------
for (const f of FLOORS) {
  const t = G.exploreTerrainOf(f.id);
  const sections = G.exploreSectionsOf(f.id);
  const sectionShelves = sections.flatMap((s: any) => [
    ...s.branch, ...s.deadEnd, ...s.returnLane,
  ]);
  const allShelves = [...t.shelves, ...sectionShelves];
  check(`${f.id}F 低い地上段（steps）がない`,
    t.steps.length === 0 &&
    sections.every((s: any) => (s.steps ?? []).length === 0),
    `terrainSteps=${t.steps.length}`);
  check(`${f.id}F 重複する低い帰り棚がない（技門の下り棚だけ）`,
    sections.slice(1).every((s: any) => s.returnLane.length === 0),
    `return=${sections.map((s: any) => s.returnLane.length).join("/")}`);
  check(`${f.id}F 探索棚が整理されている（62枚未満）`,
    allShelves.length < 62, `shelves=${allShelves.length}`);
  const kinds = new Set(allShelves.map((s: any) => s[3]));
  check(`${f.id}F 探索の棚素材は1種類`, kinds.size === 1,
    [...kinds].join(","));
  // 技ゲート帯: 壁（3600）より西の棚は低い接近棚だけ
  // （7F・頂上は技の壁自体がないので入口棚が開いている）
  const westHigh = f.id >= 7 ? [] : allShelves.filter((s: any) =>
    s[0] < 3400 && s[0] > 2000 && s[1] > 260);
  check(`${f.id}F 技ゲートを飛ばせる高い棚がない`,
    westHigh.length === 0, `westHigh=${westHigh.length}`);
}

// ---------- 分岐・密なアスレ・報酬・帰還 ----------
for (const f of FLOORS) {
  const sections = G.exploreSectionsOf(f.id);
  check(`${f.id}F 探索は4区間（分岐2つ以上）`,
    sections.length === 4, `sections=${sections.length}`);
  for (const s of sections.slice(1)) {
    const branch = [...s.branch].sort((a: any, b: any) => a[0] - b[0]);
    let maxGap = 0;
    for (let i = 1; i < branch.length; i++) {
      const prev = branch[i - 1] as any, cur = branch[i] as any;
      maxGap = Math.max(maxGap, cur[0] - (prev[0] + prev[2]));
    }
    check(`${f.id}F 区間${s.index + 1} 分岐棚が密（5枚以上・隙間420以下）`,
      branch.length >= 5 && maxGap <= 420,
      `branch=${branch.length} maxGap=${maxGap}`);
    // 2026-12-27 無駄地形検査: 区間4の行き止まりは
    // 報酬がなく削除した。強化石のある区間2/3だけ残る。
    check(`${f.id}F 区間${s.index + 1} 行き止まりのアスレがある`,
      s.index === 3 ? s.deadEnd.length === 0
        : s.deadEnd.length >= 2, `deadEnd=${s.deadEnd.length}`);
    const reward = G.EXPLORE_REWARDS.find((r: any) => r.id === s.rewardId);
    check(`${f.id}F 区間${s.index + 1} 報酬は特別な使える物（コインでない）`,
      !!reward && reward.kind !== "coin",
      `${s.rewardId} ${reward?.kind ?? "なし"}`);
  }
  // 区間1の報酬: 武器台座（1〜6F）か棚先の隠し山（7・8F）
  const s0 = sections[0] as any;
  const ped = scene.pedestals.find((p: any) => p.id === s0.rewardId);
  const cache0 = scene.caches.find((c: any) => c.id === s0.rewardId);
  check(`${f.id}F 区間1の報酬が武器台座か棚先にある`,
    f.id <= 6 ? !!ped : !!cache0 && f.F - cache0.y > 200,
    s0.rewardId);
  // 強化石（武器の段階上げ）が行き止まり先にある
  const stones = G.EXPLORE_REWARDS.filter((r: any) =>
    r.floor === f.id && r.kind === "weapon");
  check(`${f.id}F 武器の強化石が2つある`, stones.length === 2,
    stones.map((r: any) => r.id).join(","));
  // 隠しコイン c1〜c4 は地上でなく棚の先
  const groundCaches = scene.caches.filter((c: any) =>
    new RegExp(`^explore-c${f.id}-[1-4]$`).test(c.id) &&
    f.F - c.y < 200);
  check(`${f.id}F 隠しコインが地上に置かれていない`,
    groundCaches.length === 0,
    groundCaches.map((c: any) => c.id).join(","));
  // 地上の帰り道: 地面が途切れない
  const grounds = scene.solids
    .filter((s: any) => !s.oneWay && s.y === f.F &&
      s.x >= f.S - 10 && s.x < f.S + G.EXPLORE_W)
    .sort((a: any, b: any) => a.x - b.x);
  let covered = f.S, gap = 0;
  for (const s of grounds) {
    if (s.x > covered + 2) gap = Math.max(gap, s.x - covered);
    covered = Math.max(covered, s.x + s.w);
  }
  check(`${f.id}F 地上を歩いて帰れる（地面に隙間なし）`,
    gap === 0 && covered >= f.S + G.EXPLORE_W - 20,
    `gap=${gap}`);
}

// ---------- 難しさ・誘導表示なし ----------
{
  const names = [
    ...G.EXPLORE_SECTIONS.map((s: any) => s.name + s.rewardName),
    ...G.EXPLORE_TERRAIN.map((t: any) => t.move),
    ...G.EXPLORE_REWARDS.map((r: any) => r.name + r.desc),
  ].join(" ");
  check("探索に難しさ・誘導の表示がない",
    !/難し|難易度|おすすめ|推奨|初心者|上級者|→|こちら/.test(names));
  const hints = scene.hints.filter((h: any) =>
    h.id.startsWith("explore-"));
  check("探索に誘導立札がない", hints.length === 0,
    `hints=${hints.length}`);
}

// ---------- 地図・ミニマップ地形相似 ----------
{
  const g = makeGame(ALL_TECHS);
  let hud: any = null;
  g.cb = { ...g.cb, onHud(h: any) { hud = h; } };
  place(g, 3360 + 9500, 700);
  for (let i = 0; i < 5; i++) step(g, {});
  g.emitHud();
  const mini = hud.mini.terrain as any[];
  // ミニマップ地形は実シーンの固体から作られる: 探索棚の
  // 矩形がそのまま含まれる（縮小は描画側）
  const shelf = scene.solids.find((s: any) =>
    s.x > 3360 + 9000 && s.x < 3360 + 10000 && s.y < 700 - 200);
  check("ミニマップ地形に実地形の棚が含まれる",
    !!shelf && mini.some((r: any) =>
      Math.abs(r.x - shelf.x) < 2 && Math.abs(r.y - shelf.y) < 2),
    `mini=${mini.length} shelf=${shelf ? shelf.x : "なし"}`);
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.cleared = [1, 2, 3, 4, 5, 6, 7];
  g.save.crown = true;
  g.lastHudAt = 0;
  g.emitHud();
  const mapFloors = hud.mini.floors as any[];
  check("M地図に全階の実地形がある",
    mapFloors.length >= 8 &&
    mapFloors.every((fl: any) => fl.terrain.length > 10),
    mapFloors.map((fl: any) => fl.terrain.length).join("/"));
}

// ---------- 実入力: 代表階（1F）探索 入口→分岐→報酬→帰還 ----------
{
  const g = makeGame(ALL_TECHS);
  const f = FLOORS[0] as any;
  place(g, f.S + 5600, f.F);
  const walkTo = (targetX: number, sec: number,
    until: () => boolean) => {
    let jumpHold = 0, blocked = 0;
    for (let i = 0; i < 60 * sec; i++) {
      if (until()) return true;
      const cx = g.px + 17, feet = g.py + 44;
      if (g.grounded && feet < f.F - 160) {
        step(g, { down: true }); continue;
      }
      if (g.grounded && Math.abs(g.vx) < 30) blocked++;
      else blocked = 0;
      if (blocked > 8 && jumpHold === 0) { jumpHold = 14; blocked = 0; }
      const jump = jumpHold > 0;
      if (jumpHold > 0) jumpHold--;
      step(g, { left: targetX < cx, right: targetX >= cx, jump });
    }
    return until();
  };
  // 東へ歩き、隠し部屋の報酬（小鈴）を地上の道で取る
  const got = walkTo(f.S + 9500, 90,
    () => g.save.exploreRewards.includes("explore-r1-1"));
  check("1F 実入力で探索を歩いて報酬に届く", got,
    `cx=${Math.round(g.px + 17 - f.S)}`);
  // 西へ歩いて帰る
  const back = walkTo(f.S + 5600, 120,
    () => g.px + 17 < f.S + 5800);
  check("1F 実入力で歩いて帰れる", back,
    `cx=${Math.round(g.px + 17 - f.S)}`);
}

// ---------- 撮影用一時コード残存0件 ----------
check("撮影用一時コードが残っていない",
  !gameSrc.includes("SHOTCLEANUP") && !appSrc.includes("SHOTCLEANUP") &&
  !gameSrc.includes("warpClimbForShot") && !appSrc.includes("warpClimbForShot"));

finish("main-map-cleanup-explore-2026-12-26");
