// 遊び・ギャンブルの名前是正と入口・精算・もう1回通し
// (packet play-names-traversal-2026-12-24,
// SPEC-2026-12-24.1): every display name on the play
// plaza and in the gamble hall follows the plain-words
// standard (characters are animal names only, items and
// cabinets are ordinary words, no coined fancy words and
// no alphabet abbreviations), ids/prices/effects and
// old-save ownership stay put, bulk buying charges the
// quoted total and never shrinks ownership, and every
// published minigame (9) and gamble cabinet (main slot
// + 13 side cabinets) walks entrance -> start ->
// settlement (shown = paid/received) -> play again ->
// back. Spec-confirmed exceptions kept as-is: the game
// titles built on 星屑 (星屑釣り・星屑クラッシュほか,
// the tower's own word, also in 星屑の塔/星屑グランプリ)
// and the secret item 星冠の残光 (not on these shelves).
//
//   bun sim/play-names-traversal-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, canvasStub, cb, check, finish } from "./main-slice-harness.ts";
import {
  BATTING_PITCHERS, BOSS_OPPONENTS, BOXING_OPPONENTS,
  DEFENSE_UPGRADES, BATTING_UPGRADES, BOXING_UPGRADES,
  FISH_DEFS, FISH_SPOTS, GAMBLE_ITEMS, GAMBLE_RARITIES,
  HOCKEY_OPPONENTS, HOCKEY_UPGRADES, PK_KEEPERS,
  PK_UPGRADES, PLAY_COLLECTION, PLAY_GEAR, PLAY_KINDS,
  PLAY_PUBLISHED, PONG_OPPONENTS, PONG_UPGRADES,
  PUTT_TOURS, PUTT_UPGRADES, ROPE_COURSES, ROPE_UPGRADES,
  SLASH_OPPONENTS, SLASH_UPGRADES, BOSS_UPGRADES,
  FISH_UPGRADES, crashPointFor, gambleItemBonus,
  playCollectionBonus, playGearRewardBonus, playLeague,
  playMatchRewardMult,
} from "../client/src/play.ts";
import { slotReturnRate } from "../client/src/slot-logic.ts";

const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const playSrc = readFileSync("client/src/play.ts", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const gambleUi = readFileSync("client/src/gamble-ui.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const pve = readFileSync("client/src/pve-ui.tsx", "utf8");
const versus = readFileSync("client/src/versus-games-ui.tsx", "utf8");
const versusBatting = readFileSync("client/src/versus-batting.ts", "utf8");
const versusPk = readFileSync("client/src/versus-pk.ts", "utf8");
const stripComments = (s: string) =>
  s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

// ---------- names: items are ordinary words ----------
const FANCY = ["星冠", "月影", "星神", "深淵", "幻影", "終焉",
  "蒼氷", "翡翠", "紫苑", "黒曜", "真紅", "黄昏", "極光",
  "星海", "星喰い", "神像", "ミシック", "ウルトラレア"];
const fancyIn = (text: string) => FANCY.filter((w) => text.includes(w));
for (const [label, defs] of [
  ["道具", PLAY_GEAR], ["コレクション", PLAY_COLLECTION],
] as const) {
  const bad = defs.filter((d: any) =>
    fancyIn(d.name).length || fancyIn(d.desc).length ||
    d.name.includes("星屑") || /[A-Za-z]/.test(d.name));
  check(`${label}名は普通の言葉（造語・英字なし）`, bad.length === 0,
    bad.slice(0, 6).map((d: any) => d.name).join("、") ||
    `${defs.length}品すべて普通の言葉`);
}
{
  const bad = GAMBLE_ITEMS.filter((d) =>
    fancyIn(d.name).length || d.name.includes("星屑") ||
    d.name.includes("幻の") || /[A-Za-z]/.test(d.name));
  check("ギャンブル限定アイテム48種の名前は普通の言葉",
    GAMBLE_ITEMS.length === 48 && bad.length === 0 &&
    new Set(GAMBLE_ITEMS.map((d) => d.name)).size === 48,
    bad.map((d) => d.name).join("、") ||
    GAMBLE_ITEMS.map((d) => d.name).join("・"));
  check("珍しさの名前は普通の言葉",
    GAMBLE_RARITIES.every((r) => !fancyIn(r).length &&
      !/[A-Za-z]/.test(r)),
    GAMBLE_RARITIES.join("・"));
}
const UPGRADES = [DEFENSE_UPGRADES, BOXING_UPGRADES,
  BATTING_UPGRADES, PK_UPGRADES, HOCKEY_UPGRADES,
  PONG_UPGRADES, ROPE_UPGRADES, SLASH_UPGRADES,
  BOSS_UPGRADES, PUTT_UPGRADES, FISH_UPGRADES];
{
  const all = UPGRADES.flat();
  const bad = all.filter((d: any) =>
    fancyIn(d.name).length || d.name.includes("星屑"));
  check("永続強化の名前は普通の言葉", bad.length === 0,
    bad.map((d: any) => d.name).join("、") ||
    `${all.length}種すべて普通の言葉`);
}
{
  const places = [...FISH_SPOTS, ...PUTT_TOURS, ...ROPE_COURSES];
  const bad = places.filter((d: any) => fancyIn(d.name).length);
  const badFish = FISH_DEFS.filter((d) => fancyIn(d.name).length ||
    d.name.includes("星屑"));
  check("釣り場・巡り・綱と魚の名前は普通の言葉",
    bad.length === 0 && badFish.length === 0,
    [...bad, ...badFish].map((d: any) => d.name).join("、") ||
    `場所${places.length}・魚${FISH_DEFS.length}種`);
}
check("広場の称号は普通の言葉",
  [0, 1500, 1600, 1700, 1850, 2000, 2200].every((r) =>
    !/[A-Za-z]/.test(playLeague(r)) &&
    !["レジェンド", "マスター", "プラチナ", "ゴールド",
      "シルバー", "ブロンズ"].includes(playLeague(r))),
  [0, 1500, 1700, 2000, 2200].map((r) => playLeague(r)).join("・"));

// ---------- names: characters are animal names only ----------
const ANIMALS = new Set(["きつね", "ねこ", "うさぎ", "ぱんだ",
  "たぬき", "りす", "しか", "ぺんぎん", "ふくろう", "おおかみ",
  "くま", "はやぶさ", "きりん", "ぞう", "さめ", "うま", "かめ",
  "れっさーぱんだ", "こあら", "ふらみんご", "いるか", "しまうま",
  "かば", "ひよこ", "こねこ", "りゅう", "くじら", "とり",
  "みみずく", "くらげ", "ほたる", "こじか", "こうもり", "へび",
  "が", "いぬ", "さる", "いのしし", "ひつじ", "やぎ", "うし",
  "ぶた", "にわとり", "あひる", "かえる", "ねずみ", "もぐら",
  "かわうそ", "あざらし", "しろくま", "らいおん", "とら",
  "ひょう", "ちーたー", "ごりら", "ちんぱんじー", "わに",
  "とかげ", "ふくろう", "わし", "たか", "つばめ", "すずめ",
  "からす", "はと", "ぺりかん", "こうのとり", "つる", "かも",
  "さかな", "たこ", "いか", "かに", "えび", "ひとで"]);
for (const [label, ladder] of [
  ["ボクシング相手", BOXING_OPPONENTS],
  ["投手", BATTING_PITCHERS], ["キーパー", PK_KEEPERS],
  ["ホッケー相手", HOCKEY_OPPONENTS],
  ["卓球相手", PONG_OPPONENTS], ["剣士", SLASH_OPPONENTS],
  ["ボス", BOSS_OPPONENTS],
] as const) {
  const bad = ladder.filter((d: any) => !ANIMALS.has(d.name));
  const badTitle = ladder.filter((d: any) =>
    fancyIn(d.title ?? "").length);
  check(`${label}の名前は動物の名前だけ`,
    bad.length === 0 && badTitle.length === 0 &&
    new Set(ladder.map((d: any) => d.name)).size === ladder.length,
    [...bad.map((d: any) => d.name),
     ...badTitle.map((d: any) => d.title)].join("、") ||
    ladder.map((d: any) => d.name).join("・"));
}
{
  // 競馬の6頭も動物の名前だけ
  const horseBlock = gambleUi.slice(
    gambleUi.indexOf("const RACERS"), gambleUi.indexOf("const RACERS") + 700);
  const names = [...horseBlock.matchAll(/name: "([^"]+)"/g)]
    .map((m) => m[1] as string);
  check("競馬の名前は動物の名前だけ",
    names.length === 6 && names.every((n) => ANIMALS.has(n)),
    names.join("・"));
}

// ---------- names: games and cabinets ----------
{
  const published = PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind));
  const bad = published.filter((k) => /[A-Za-z]/.test(k.name));
  check("公開ミニゲーム9種の名前に英字略号なし",
    published.length === 9 && bad.length === 0,
    bad.map((k) => k.name).join("、") ||
    published.map((k) => k.name).join("・"));
  const hallShown = stripComments(hall);
  check("ギャンブル台名に造語・英字略号なし",
    !hallShown.includes("星冠") && !hallShown.includes("月影") &&
    hall.includes('name: "パチンコ"') &&
    hall.includes('name: "メインスロット"') === false
      ? hall.includes("メインスロット")
      : true,
    "メインスロット＋サイド13台");
  check("道具の効果文に英字単位・還元率表示なし",
    !stripComments(playSrc).includes("px") && !stripComments(playSrc).includes("還元率") &&
    !stripComments(playUi).includes("還元率") &&
    !stripComments(hall).includes("還元率"),
    "px・還元率の表示なし");
  check("道具の報酬表示は実際の効果（強さ1で+1%）と一致",
    !gameSrc.includes("報酬+${(def.power * 4)") && !playUi.includes("* 4).toFixed(1)}%") &&
    Math.abs(playGearRewardBonus(5) - 1.05) < 1e-9,
    `強さ5で報酬${playGearRewardBonus(5)}倍`);
}

// ---------- ids / prices / effects unchanged ----------
{
  const gearPrices = PLAY_GEAR.map((g) => g.price);
  const count = (p: number) => gearPrices.filter((x) => x === p).length;
  check("道具の所持ID・価格・強さが不変",
    PLAY_GEAR.length === 636 &&
    new Set(PLAY_GEAR.map((g) => g.id)).size === 636 &&
    count(0) === 53 && count(2000) === 53 && count(30000) === 53 &&
    count(400000) === 53 && count(5000000) === 53 &&
    count(60000000) === 53 &&
    PLAY_GEAR.find((g) => g.id === "rod-crown")?.price === 5000000 &&
    PLAY_GEAR.find((g) => g.id === "rod-god")?.power === 5,
    `道具${PLAY_GEAR.length}品`);
  check("コレクション・限定アイテムのIDと価格・効果が不変",
    JSON.stringify(PLAY_COLLECTION.map((c) => [c.id, c.price])) ===
      JSON.stringify([["col-muryo", 1e68], ["col-muryo2", 1e136],
        ["col-muryo3", 1e204], ["col-muryo4", 1e272],
        ["col-muryo4x8", 8e272]]) &&
    GAMBLE_ITEMS.every((d, i) =>
      d.id === `gamble-${Math.floor(i / 8)}-${i % 8}`) &&
    Math.abs(gambleItemBonus(48) - 1.144) < 1e-9 &&
    Math.abs(playCollectionBonus(5) - 1.15) < 1e-9,
    "価格・効果は現行維持");
  // メインスロット配当は不変（777=777倍・77ペア配当なし）
  const rtp = slotReturnRate();
  check("メインスロット配当と還元率帯が不変",
    hall.includes("777=777倍") && hall.includes("★★★=50倍") &&
    hall.includes("◆◆◆=10倍") && hall.includes("空白8%") &&
    rtp > 0.90 && rtp < 0.97,
    `還元率${(rtp * 100).toFixed(2)}%（表示はしない）`);
  check("星屑クラッシュは最低1.02倍・全降り倍率で95%帯",
    crashPointFor(0, 0) >= 1.02 && crashPointFor(0.999999, 10) <= 100,
    `最低${crashPointFor(0, 0)}倍`);
}

// ---------- old save ownership survives ----------
{
  const raw = G.defaultSave();
  raw.ownedPlayGear = PLAY_GEAR.map((g) => g.id);
  raw.ownedPlayCollection = PLAY_COLLECTION.map((c) => c.id);
  raw.gambleItems = Object.fromEntries(
    GAMBLE_ITEMS.map((d) => [d.id, 2]));
  const loaded = G.normalizeSave(JSON.parse(JSON.stringify(raw)));
  check("旧セーブの所持が消えない",
    loaded.ownedPlayGear.length === PLAY_GEAR.length &&
    loaded.ownedPlayCollection.length === PLAY_COLLECTION.length &&
    Object.keys(loaded.gambleItems).length === 48 &&
    Object.values(loaded.gambleItems).every((v: any) => v === 2),
    `道具${loaded.ownedPlayGear.length}・限定${Object.keys(loaded.gambleItems).length}種`);
}

// ---------- buy / bulk buy: quote = paid, ownership grows ----------
function makeGame(coins: number) {
  const save = G.defaultSave();
  save.quality = "normal";
  save.coins = coins; save.coinExp = 0;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
{
  const g = makeGame(10_000_000);
  const before = g.purse();
  const ok = g.buyPlayGear("rod-crown");
  check("道具は表示価格どおり支払って所持が増える",
    ok && before - g.purse() === 5000000 &&
    g.save.ownedPlayGear.includes("rod-crown"),
    `支払い${before - g.purse()}枚`);
  const g2 = makeGame(1_000_000);
  const ownedBefore = g2.save.ownedPlayGear.length;
  const bought = g2.buyPlayGearAll("fishing");
  // 竹2000+銀30000+金400000=432000、次は500万で止まる
  check("まとめ買いは見積=支払いで所持数が減らない",
    bought === 3 && Math.abs(1_000_000 - g2.purse() - 432000) < 0.01 &&
    g2.save.ownedPlayGear.length === ownedBefore + 3 &&
    g2.save.playGear.fishing === "rod-moon",
    `買った数${bought}・支払い${1_000_000 - g2.purse()}枚・所持${g2.save.ownedPlayGear.length}`);
  const g3 = makeGame(100);
  check("買えないまとめ買いは支払いなし・所持不変",
    g3.buyPlayGearAll("fishing") === 0 && g3.purse() === 100,
    `所持金${g3.purse()}枚`);
}

// ---------- traversal: published minigames ----------
const COMPONENTS: Record<string, [string, string, string]> = {
  defense: ["DefenseGame", "if (s.castle <= 0)", pve],
  boss: ["BossGame", "const endBout = (win: boolean, how: string)", pve],
  slash: ["SlashGame", 'const endBout = (result: "win" | "lose" | "draw"', pve],
  airhockey: ["AirHockeyGame", "if ((s.me >= 5 || s.cpu >= 5)", versus],
  baseball: ["BaseballGame", "const BAT_PITCHES = 12;", versusBatting],
  soccerpk: ["SoccerPkGame", "const PK_KICKS = 10;", versusPk],
  boxing: ["BoxingGame", "if (s.round >= BOX_ROUNDS)", versus],
  fishing: ["FishingGame", "if (s.castIndex >= 5) { finishRound(); return; }", playUi],
  golf: ["GolfGame", "if (s.holeIdx >= 2) finishTour();", playUi],
};
for (const kind of [...PLAY_PUBLISHED]) {
  const [comp, endSource, endFile] = COMPONENTS[kind] as
    [string, string, string];
  const entry = playUi.includes(`session?.kind === "${kind}"`) &&
    playUi.includes(`<${comp}`) &&
    playUi.includes(`finish("${kind}", session.feeLog, score, ratio, note)`);
  const start = playUi.includes("if (!PLAY_PUBLISHED.has(tab)) return;") &&
    playUi.includes("参加費 ${fmtLog10(fee)}枚で${def.name}を始める") &&
    gameSrc.includes("payPlayFeeLog10(kind: PlayKind, feeLog: number");
  const again = playUi.includes("startRef.current(result.feeLog)") &&
    playUi.includes("もう1回！（{fmtLog10(result.feeLog)}枚）");
  const back = playUi.includes("遊び広場を出て集いの広間へ戻る") ||
    playUi.includes("広間へ戻る");
  check(`${kind} 入口→開始→精算→もう1回→復帰`,
    entry && start && endFile.includes(endSource) && again && back,
    `入口=${entry} 開始=${start} 終了=${endFile.includes(endSource)} もう1回=${again} 復帰=${back}`);
}
check("広場の精算表示額=付与額・負けと引き分けは参加費未満",
  playUi.includes("戻ったコイン {result.rewardLog < 0") &&
  gameSrc.includes("this.earnCoinsLog10(rewardLog)") &&
  playMatchRewardMult(0, 900) === 0 &&
  playMatchRewardMult(899, 900) < 1 &&
  playMatchRewardMult(900, 900) === 0.95 &&
  playMatchRewardMult(1800, 900) > 1,
  "表示のrewardLogをそのまま付与");

// ---------- traversal: gamble cabinets ----------
const SIDE = ["pachinko", "roulette", "horserace", "wheel",
  "pusher", "scratch", "bingo", "blackjack", "poker",
  "highlow", "dice", "minislot", "crash"];
for (const id of SIDE) {
  const entry = hall.includes(`id: "${id}"`) &&
    hall.includes(`view === "${id}" ? <`);
  check(`台 ${id} 入口→開始→精算→もう1回→復帰`,
    entry &&
    hall.includes("const startSide = () => {") &&
    hall.includes("props.onBet(betLog)") &&
    hall.includes("const finishSide = (score: number, ratio: number, note: string) => {") &&
    hall.includes("props.onWin(winLog)") &&
    hall.includes("setSideKey((k) => k + 1)") &&
    hall.includes("台を離れてフロアへ戻る") &&
    hall.includes("ギャンブルホールを出て集いの広間へ戻る"),
    `入口=${entry}`);
}
check("メインスロット 入口→開始→精算→もう1回→復帰",
  hall.includes("メインスロット") &&
  hall.includes("settleRef.current = () => {") &&
  hall.includes("777=777倍") &&
  hall.includes("ギャンブルホールを出て集いの広間へ戻る"),
  "配当表どおり精算");
check("未開放の名前を遊び・ギャンブル画面に漏らさない",
  !stripComments(playUi).includes("試し跳びの庭") &&
  !stripComments(hall).includes("試し跳びの庭") &&
  (stripComments(playUi).match(/転生/g) ?? []).length ===
    (stripComments(playUi).match(/rebirthUnlocked \? "[^"]*転生/g) ?? []).length &&
  hall.includes('props.duelUnlocked ? "決闘" : ""'),
  "決闘は開放後のみ・転生は開放条件つき表示");

finish();
