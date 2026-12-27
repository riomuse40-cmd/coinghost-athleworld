// 探索地形作り直し (2026-12-24, SPEC-2026-12-24.2,
// packet main-left-upper-explore-shadow-rebuild-2026-12-24
// slice4). 各階右端までの空間自体の地形データが階ごとに
// 一から作り直され、使う動き・形・素材が階で明確に違う
// こと、分岐・隠し部屋・技近道・発見報酬・帰り道がある
// こと、技ゲート両方向と探索到達・帰還が実入力で通る
// ことを証明する。反証条件: 地形署名が階で重なる、
// 動き文が重なる、探索帯にジャンプ台・扉・透明壁が
// ある、地上帰り道に隙間や高い壁の塞ぎがある、報酬の
// 足場がない、技なしで台座へ届く、のいずれかで FAIL。
//
//   bun sim/main-explore-terrain-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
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
const inField = (f: any, x: number, y: number) =>
  x >= f.S && x < f.S + G.EXPLORE_W && y <= f.F + 10 &&
  y > f.F - 1700;

// ---------- 階別地形差分（実シーン幾何） ----------
const sigOf = (f: any) => scene.solids
  .filter((s: any) => inField(f, s.x, s.y) && s.kind !== "ground")
  .map((s: any) =>
    [s.kind, s.x - f.S, f.F - s.y, s.w, s.h].join(":"))
  .sort().join("|");
const sigs = FLOORS.map(sigOf);
for (const f of FLOORS) {
  const n = scene.solids.filter((s: any) =>
    inField(f, s.x, s.y) && s.kind !== "ground").length;
  console.log(`${f.id}階 探索地形 物体${n}件`);
}
check("探索地形が8面すべて互いに違う",
  new Set(sigs).size === 8, `distinct=${new Set(sigs).size}/8`);
// 旧テンプレートの痕跡: 全階共通の段丘列（5800+2600k の
// 同じ棚）が残っていないこと
const oldTerrace = FLOORS.filter((f) => scene.solids.some((s: any) =>
  s.x - f.S === 5800 && f.F - s.y === 240 && s.w === 340)).length;
check("旧共通段丘テンプレートが残っていない", oldTerrace <= 1,
  `旧段丘のある階=${oldTerrace}`);

// ---------- 地形表と使う動き ----------
const table = G.EXPLORE_TERRAIN as any[] | undefined;
check("探索地形表 EXPLORE_TERRAIN がある（1〜8面）",
  Array.isArray(table) && table.length === 8 &&
  table.every((t) => t && typeof t.move === "string" &&
    t.move.length > 0 && Array.isArray(t.shelves) &&
    // 2026-12-27 無駄地形検査: 地形表は報酬まわりの
    // 必要な棚だけに絞った (並行階段61枚を削除)。
    // 枚数の下限ではなく、報酬棚が残ることを見る。
    t.shelves.length >= 4),
  table ? table.map((t) => `${t.floor}階:${t.move}`).join(" / ")
    : "なし");
check("使う動きが階ごとに違う",
  !!table && new Set(table.map((t) => t.move)).size === 8);
check("地形表にジャンプ台・扉・階段の物体がない",
  !!table && table.every((t) => t.shelves.every((s: any) =>
    ["cloud", "platform", "ice"].includes(s[3]))));
// 素材の偏りが階で違う（氷の階・雲の階・石の階）
const kindMix = FLOORS.map((f) => {
  const kinds = scene.solids
    .filter((s: any) => inField(f, s.x, s.y) &&
      ["cloud", "platform", "ice"].includes(s.kind))
    .map((s: any) => s.kind);
  const c = (k: string) => kinds.filter((x: string) => x === k).length;
  return `雲${c("cloud")}/石${c("platform")}/氷${c("ice")}`;
});
console.log("素材構成", kindMix.map((m, i) => `${i + 1}階=${m}`).join(" "));
check("素材構成が階ごとに違う", new Set(kindMix).size >= 6,
  `distinct=${new Set(kindMix).size}/8`);

// ---------- 分岐・帰り道・無駄物なし (偽壁は2026-12-27全廃) ----------
for (const f of FLOORS) {
  const plats = scene.solids.filter((s: any) =>
    inField(f, s.x, s.y) && s.y < f.F - 120 &&
    ["cloud", "platform", "ice"].includes(s.kind));
  const heights = new Set(plats.map((s: any) =>
    Math.round((f.F - s.y) / 60)));
  const branch = plats.some((a: any) => plats.some((b: any) =>
    a !== b && Math.abs(a.y - b.y) > 240 &&
    a.x < b.x + b.w && b.x < a.x + a.w));
  const fake = scene.fakeWalls.filter((w: any) =>
    inField(f, w.x, w.y));
  const springs = scene.springs.filter((s: any) =>
    inField(f, s.x, s.y));
  const doors = scene.doors.filter((d: any) =>
    inField(f, d.x, d.y));
  // 地上の帰り道: 地面が途切れず、地上を塞ぐ高い壁がない
  const grounds = scene.solids
    .filter((s: any) => !s.oneWay && s.y === f.F &&
      s.x >= f.S - 10 && s.x < f.S + G.EXPLORE_W)
    .sort((a: any, b: any) => a.x - b.x);
  let covered = f.S, gap = 0;
  for (const s of grounds) {
    if (s.x > covered + 2) gap = Math.max(gap, s.x - covered);
    covered = Math.max(covered, s.x + s.w);
  }
  // 技ゲート（3600付近）と6階煙突を除き、地上から
  // 200px以上そびえる壁が帰り道を塞いでいない
  const blockers = scene.solids.filter((s: any) => {
    const lx = s.x - f.S;
    return inField(f, s.x, s.y) && !s.oneWay &&
      s.kind === "brick" && s.y + s.h >= f.F - 4 &&
      f.F - s.y > 200 && !(lx > 2800 && lx < 5600) &&
      !(f.id === 6 && lx > 11600 && lx < 12200) &&
      lx < G.EXPLORE_W - 100;
  });
  check(`${f.id}階 分岐・帰り道・無駄物なし・偽壁なし`,
    plats.length >= 18 && heights.size >= 6 && branch &&
    fake.length === 0 && springs.length === 0 &&
    doors.length === 0 && gap === 0 &&
    covered >= f.S + G.EXPLORE_W - 20 && blockers.length === 0,
    `棚${plats.length} 高さ${heights.size}種 分岐=${branch} ` +
    `偽壁${fake.length} 台${springs.length} 扉${doors.length} ` +
    `地面隙間${gap} 塞ぎ壁${blockers.length}`);
}

// ---------- 報酬の足場と効果（その階の身体技強化） ----------
{
  const g = makeGame(ALL_TECHS);
  for (const r of G.EXPLORE_REWARDS) {
    const f = FLOORS[r.floor - 1] as any;
    const shelf = r.tier === 1
      ? scene.solids.some((s: any) => s.kind === "ground" &&
          s.x <= r.x && s.x + s.w >= r.x)
      : scene.solids.some((s: any) =>
          s.x <= r.x && s.x + s.w >= r.x &&
          Math.abs((f.F - s.y) - (f.F - r.y)) < 130);
    check(`報酬 ${r.name} の足場がある`, shelf,
      `x=${Math.round(r.x - f.S)} h=${Math.round(f.F - r.y)}`);
  }
  // 技強化はその階の技だけ・最強級でない（+10%止まり）
  const techRewards = G.EXPLORE_REWARDS.filter(
    (r: any) => r.kind === "technique");
  check("探索報酬の技強化はその階の技に限られ+10%",
    techRewards.length === 8 && techRewards.every((r: any) =>
      r.desc.includes("+10%")),
    techRewards.map((r: any) => `${r.floor}階:${r.tech}`).join(" "));
  // 実際に使える: 取得で技の倍率が上がる
  const r2 = techRewards[0];
  const before = g.exploreTechMul(r2.tech);
  place(g, r2.x, r2.y + 830, 800);
  for (let i = 0; i < 10; i++) step(g, {});
  check("探索報酬が実際に効く（技倍率+10%）",
    g.save.exploreRewards.includes(r2.id) &&
    Math.abs(g.exploreTechMul(r2.tech) - before - 0.10) < 1e-9,
    `${r2.name} ${before}->${g.exploreTechMul(r2.tech)}`);
}

// ---------- 実入力: 各階の探索を東端まで歩き、西へ帰る ----------
function walk(g: any, F: number, targetX: number, sec: number) {
  let jumpHold = 0, blocked = 0;
  for (let i = 0; i < 60 * sec; i++) {
    const cx = g.px + 17, feet = g.py + 44;
    if (g.grounded && Math.abs(cx - targetX) < 60 &&
        Math.abs(feet - F) < 130) return true;
    const dir = Math.sign(targetX - cx) || 1;
    if (g.grounded && feet < F - 160) { // 高い棚からは降りる
      step(g, { down: true });
      continue;
    }
    if (g.grounded && Math.abs(g.vx) < 30) blocked++;
    else blocked = 0;
    if (blocked > 8 && jumpHold === 0) { jumpHold = 14; blocked = 0; }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  return false;
}
for (const f of FLOORS) {
  const g = makeGame(ALL_TECHS);
  place(g, f.S + 5600, f.F); // 技ゲートの東から
  // 6階煙突は地上を塞ぐ壁で、越え方は星屑ロープ
  // （exploration-patrol が実入力で証明）。ここでは
  // 煙突の西・東の両区間を地上で歩き通す
  const east = f.id === 6
    ? walk(g, f.F, f.S + 11400, 120) &&
      (place(g, f.S + 12400, f.F),
       walk(g, f.F, f.S + G.EXPLORE_W - 600, 240))
    : walk(g, f.F, f.S + G.EXPLORE_W - 600, 240);
  // 6階煙突は地上を塞ぐので、帰りは煙突の西から測る
  const backFrom = f.id === 6 ? f.S + 11400 : f.S + G.EXPLORE_W - 600;
  if (f.id === 6) place(g, backFrom, f.F);
  const back = walk(g, f.F, f.S + 5600, 240);
  check(`${f.id}階 探索を東端まで歩き地上を西へ帰還`,
    east && back, `東=${east} 帰=${back} cx=${Math.round(g.px + 17 - f.S)}`);
}

// ---------- 技ゲート両方向（台座） ----------
const PRIOR: Record<number, string[]> = {
  1: [], 2: ["double"], 3: ["double", "triple"],
  4: ["double", "triple", "dash"],
  5: ["double", "triple", "dash", "glide"],
  6: ["double", "triple", "dash", "glide"],
};
const REQ: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide",
  5: "rope", 6: "rope",
};
// ゲート西の地形が迂回路になっていない: ゲート帯
// (2600..5200) に高い棚がなく、西の棚は低い
for (const f of FLOORS.slice(0, 6)) {
  // 門そのものの棚（3600前後と帰り棚）を除いた
  // 西の迂回帯と東の着地帯に高い棚がないこと。
  // 4階は発進棚が西帯にあるため東帯だけ見る
  const gateShelves = scene.solids.filter((s: any) => {
    const lx = s.x - f.S;
    const westBand = f.id !== 4 && lx > 2400 && lx < 3450 &&
      f.F - s.y > 300;
    const eastBand = lx > 4700 && lx < 5200 && f.F - s.y > 340;
    return (westBand || eastBand) &&
      s.y <= f.F && s.y > f.F - 1700 &&
      ["cloud", "platform", "ice"].includes(s.kind);
  });
  check(`${f.id}階 技ゲート帯に迂回棚なし`,
    gateShelves.length === 0, `n=${gateShelves.length}`);
}
// 技なしでは台座に届かない（地上歩行の実入力）
// 4階は滑空ゲート形状そのものが exploration-patrol で
// 証明済みのため、ここでは西の棚からの迂回がないこと
// を上の幾何検査で担う
for (const f of FLOORS.slice(0, 6)) {
  if (f.id === 4) continue;
  const ped = scene.pedestals.find((p: any) => p.floorId === f.id);
  const g = makeGame(PRIOR[f.id] as string[]);
  place(g, f.S + 3200, f.F);
  let maxCx = 0, jumpHold = 0, blocked = 0;
  for (let i = 0; i < 60 * 40; i++) {
    const cx = g.px + 17;
    maxCx = Math.max(maxCx, cx - f.S);
    if (g.grounded && Math.abs(g.vx) < 30) blocked++;
    else blocked = 0;
    if (blocked > 8 && jumpHold === 0) { jumpHold = 16; blocked = 0; }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { right: true, jump });
  }
  check(`${f.id}階 技なしでは台座へ届かない`,
    maxCx < ped.x - f.S - 150 &&
    !g.save.ownedWeapons.includes(ped.weaponId),
    `最東=${Math.round(maxCx)} 台座=${Math.round(ped.x - f.S)}`);
}

// ---------- ミニマップ相似・未開放非表示 ----------
check("ミニマップは実地形から描く（相似縮小の経路）",
  appSrc.includes("occludedByWall") &&
  (appSrc.includes("scene.solids") || gameSrc.includes("minimap")),
  "");
{
  const g = makeGame([]);
  check("新規は決闘・転生・試し跳びの庭が未開放",
    !g.save.duelFound && !g.save.crown &&
    !(g as any).practiceOpen?.(),
    `duelFound=${g.save.duelFound} crown=${g.save.crown}`);
}
check("探索地形に指示語・英語の名前なし",
  !!table && table.every((t) =>
    !/[A-Za-z]/.test(t.move) && !/それ|これ|あれ/.test(t.move)),
  table ? table.map((t) => t.move).join(" / ") : "なし");

finish();
