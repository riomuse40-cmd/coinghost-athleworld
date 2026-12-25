// 決闘の名前是正と入口・対戦・決着・復帰通し
// (packet duel-names-traversal-2026-12-24,
// SPEC-2026-12-24.1): every duel display name follows
// the plain-words standard (CPU fighters are animal
// names only, weapons and arena places are ordinary
// words, no alphabet abbreviations in duel text), ids/
// prices/stats and old-save ownership stay put, shown
// price = paid and ownership never shrinks, and a
// discovered duel walks entrance -> match -> finish
// (winner banner, rating only in rated CPU) -> again
// -> gathering hall, settling even against an idle
// player. Spec-confirmed exceptions kept as-is: floor
// names inside exploration-weapon source text
// (翡翠の回廊ほか, the tower's own floor names) and
// 星屑ロープ (the confirmed technique name).
//
//   bun sim/duel-names-traversal-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, check, finish } from "./main-slice-harness.ts";

const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const stripComments = (s: string) =>
  s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const gameCode = stripComments(gameSrc);
const appCode = stripComments(appSrc);

// ---------- names: weapons are ordinary words ----------
const FANCY = ["星冠", "月影", "深淵", "終焉", "蒼氷", "翡翠",
  "紫苑", "黄昏", "極光", "星海", "極星", "黄金"];
const FLOOR_NAMES = ["翡翠の回廊", "黄昏の礼拝堂", "蒼氷の聖堂",
  "深淵の泉", "紫苑の回廊", "星冠への階段"];
const stripFloors = (s: string) =>
  FLOOR_NAMES.reduce((a, f) => a.split(f).join(""), s);
{
  const bad = G.WEAPONS.filter((w: any) =>
    FANCY.some((f) => w.name.includes(f)) ||
    /[A-Za-z]/.test(w.name) ||
    FANCY.some((f) => stripFloors(w.desc).includes(f)));
  check("武器名・説明は普通の言葉（造語・英字なし、階名は例外）",
    bad.length === 0,
    bad.map((w: any) => `${w.name}:${w.desc}`).join("、") ||
    `${G.WEAPONS.length}種すべて普通の言葉`);
  check("武器の表示名は重ならない",
    new Set(G.WEAPONS.map((w: any) => w.name)).size ===
      G.WEAPONS.length,
    G.WEAPONS.map((w: any) => w.name).join("・"));
}
// ---------- names: arena places are ordinary words ----------
{
  const bad = G.ARENA_MAPS.filter((m: any) =>
    FANCY.some((f) => m.name.includes(f)) ||
    m.name.includes("星屑") || /[A-Za-z]/.test(m.name));
  check("闘技場の場所名は普通の言葉", bad.length === 0,
    bad.map((m: any) => m.name).join("、") ||
    G.ARENA_MAPS.map((m: any) => m.name).join("・"));
}
// ---------- names: CPU fighters are animal names only ----------
const ANIMALS = new Set(["きつね", "ぎつね", "ねこ", "うさぎ", "ぱんだ",
  "たぬき", "りす", "しか", "ぺんぎん", "ふくろう", "おおかみ",
  "くま", "はやぶさ", "きりん", "ぞう", "さめ", "うま", "かめ"]);
// 2026-12-25 同名区別: 普通の言葉＋動物の名前も可
const isAnimalName = (n: string) =>
  [...ANIMALS].some((a) => n.replace("（味方）", "").endsWith(a)) &&
  /^[ぁ-んー]+$/.test(n.replace("（味方）", ""));
{
  const roster = [...gameCode.matchAll(
    /\["([^"]+)",\s*"([a-z]+)",\s*"([a-z-]+)",\s*"([a-z-]+)"\]/g)]
    .filter((m) => G.WEAPONS.some((w: any) => w.id === m[3]));
  const bad = roster.filter((m) => !isAnimalName(m[1] as string));
  check("機械の対戦相手は普通の言葉＋動物の名前",
    roster.length === 12 && bad.length === 0,
    bad.map((m) => m[1]).join("、") ||
    roster.map((m) => m[1]).join("・"));
  const skinBad = roster.filter((m) =>
    G.skinById(m[2]).name !== m[1]);
  check("機械の名前は姿の動物と一致", skinBad.length === 0,
    skinBad.map((m) => `${m[1]}:${m[2]}`).join("、") || "全12体一致");
}
// ---------- duel text: no alphabet abbreviations ----------
for (const [label, src] of [["game.ts", gameCode],
  ["App.tsx", appCode]] as const) {
  const hits = ["KO", "フリーフォーオール", "マッチポイント",
    "黄金パチンコ砲", "星屑円形闘技場",
    "月影回廊", "カジュアル"].filter((w) => src.includes(w));
  check(`${label}の決闘文言に英字略語・造語なし`,
    hits.length === 0, hits.join("、") || "なし");
}

// ---------- price = paid, ownership never shrinks ----------
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  const shop = G.WEAPONS.filter((w: any) =>
    !w.exploreOnly && !w.gambleOnly && !w.season &&
    !g.save.ownedWeapons.includes(w.id));
  const total = shop.reduce((a: number, w: any) => a + w.price, 0);
  g.save.coins = total + 1000;
  g.save.coinExp = 0;
  let prevOwned = g.save.ownedWeapons.length;
  let paidOk = true;
  let shrink = false;
  for (const w of shop) {
    const before = g.purse();
    const ok = g.buyWeapon(w.id);
    if (!ok || before - g.purse() !== w.price) paidOk = false;
    if (g.save.ownedWeapons.length < prevOwned) shrink = true;
    prevOwned = g.save.ownedWeapons.length;
  }
  check("武器の表示価格=支払い（店売り全品）", paidOk,
    `${shop.length}種 合計${total}枚 残り${g.purse()}枚`);
  check("購入後に所持数が減らない",
    !shrink && g.save.ownedWeapons.length === shop.length + 1,
    `所持${g.save.ownedWeapons.length}種`);
  // old save: owned ids survive a save round-trip untouched
  const restored = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("旧セーブの所持が消えない",
    restored.ownedWeapons.length === g.save.ownedWeapons.length &&
    shop.every((w: any) => restored.ownedWeapons.includes(w.id)),
    `復元後${restored.ownedWeapons.length}種`);
}

// ---------- traversal: entrance -> finish -> again -> hall ----------
function idleUntilOver(g: any, capSec = 220) {
  for (let i = 0; i < capSec * 60; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.matchOver) return true;
  }
  return false;
}
function waitHall(g: any) {
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  return !g.inArena && g.district === "集いの広間";
}
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  const ratingBefore = g.rating;
  check("発見済みで決闘入口が開く", g.duelUnlocked() === true, "");
  const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
  check("決闘入口から対戦開始", entered && g.inArena &&
    g.bots.length === 1 && isAnimalName(g.bots[0].name),
    `相手=${g.bots[0]?.name}`);
  const over = idleUntilOver(g);
  check("放置相手でも機械が決着する", over,
    `banner=${g.banner} 相手の倒した数=${g.bots[0]?.kills}`);
  check("勝者表示が出る",
    g.banner === "勝利！" || g.banner === "敗北…", g.banner);
  check("通常の機械戦でレートは動かない",
    g.rating === ratingBefore && g.ratedCpuResult === "",
    `rating=${g.rating}`);
  check("決着後に集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
  // もう1回: enter again from the hall and settle again
  const again = g.enterCpuArena(1, "cpu", 2, "all", 0);
  const over2 = again && idleUntilOver(g);
  check("もう1回対戦して決着・復帰", !!over2 && waitHall(g),
    `banner=${g.banner} district=${g.district}`);
}
// rated CPU: rating moves only there, idle loss is -16
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  g.rating = 1500;
  const ok = g.enterCpuRatedArena(1, "all", 0);
  check("機械レート戦が始まる", ok && g.cpuRatingEq === 1500,
    `eq=${g.cpuRatingEq}`);
  const over = idleUntilOver(g);
  check("機械レート戦は放置でも決着しレートが動く",
    over && ((g.ratedCpuResult === "loss" &&
      g.ratedCpuPredicted === 1484) ||
      (g.ratedCpuResult === "win" &&
      g.ratedCpuPredicted === 1516)),
    `result=${g.ratedCpuResult} predicted=${g.ratedCpuPredicted}`);
  check("機械レート戦の決着後も集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
}
// fresh state: unopened duel nowhere
{
  const g = makeGame();
  check("新規状態で決闘は未開放",
    g.duelFound() === false && g.duelUnlocked() === false, "");
  check("新規状態で決闘入口から入れない",
    g.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    !g.inArena, "");
}
finish();
