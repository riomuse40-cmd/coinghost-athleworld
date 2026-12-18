// コインゴースト アスレワールド — a wide tower of six stages, one
// stage per floor. THE MAIN ROUTE: the fox starts in the workshop
// on the LEFT of each floor and laps the course sealed inside
// 試練の結界 to earn coins; the way UP is the move door at the
// far west, beside the always-open return door. It unlocks when
// the floor is cleared — taking that floor's technique in the
// workshop (floors 1-5), or lapping the course once where no
// technique is sold (floor 6, to the summit). There is no
// rooftop athletic any more: it never cleared reliably, so
// progression never waits on it. The heart of
// the game is that climb and the efficiency of the laps along
// it: faster laps, fatter payouts, shadow foxes replaying your
// best run. The arena in the crypt is a side diversion. The
// east shaft beyond the seal holds a fake-wall alcove,
// hidden coin caches, star shards and riddle signposts; on
// the first floor it is the gathering hall （集いの広間） with
// the shop, the exchange board and the wardrobe mirror. The
// duel gate stands in the third floor's door row, so the
// arena is for foxes who have climbed that far. Until the fox
// emerges on a floor, its name stays hidden too. The hall
// itself is sealed — the gate gap at its west foot is the only
// way in, its east wall and its whole roof are solid —
// but every technique can be bought and every shadow
// fox called whenever the player can reach it and pay for it, and
// each stage found this way pays better than the one below it.
// East of the summit goal a plain staircase climbs to the door
// of one last hidden course, 星屑の隠し回廊， whose yield grows
// with every emblem.
// The first stage needs no technique and is farmed for coins; the
// coins buy techniques in the workshop (its speech bubble explains
// the effect, the input and where it shines before you pay). Each
// next stage's course is shaped so the technique obtained on
// the floor below is physically mandatory there (max gear,
// every earlier technique, springs included in the
// margin). Later techniques may supersede earlier ones, as
// they should — the gate is the moment of obtaining. Discovery is by arriving through a door or
// standing on a floor's own ground, never by jump height, and
// doors only open for a fox standing at them.
// Finishing a lap puts the fox straight back at the stage's start.
// Techniques are new moves
// only — a second jump, a third jump, a dash, a glide, a wall kick —
// learned once, at a fixed strength. Nothing for sale ever changes
// the basic run speed or jump height, so the controls feel the same
// from the first run to the last; workshop refinements only grow
// the coin economy. Every refinement, stamp, fox and fox-speed
// level can be bought forever — there is no ceiling, only a price
// that keeps climbing with each purchase. The body itself moves at
// a calm, deliberate pace, and every course is built with honest
// margins: comfortably clearable with its technique. Clearing a
// stage wins its emblem; the summit and its star crown can be
// reached whenever the player finds a way up. Three seals per
// stage (emblem,
// swift, untouched) give every run a target. Shadow foxes replay
// your fastest run of a stage and bring coins home, and a dedicated
// block makes the foxes themselves faster. Their income runs on
// real elapsed time and drips in coin by coin at exactly the
// written 枚/分 — lag, the title screen, pause and settings never
// slow it below the promise, and only time away from the game
// itself pays the reduced offline rate.
// Rebirth （転生） is always on offer — from the pause screen, or
// the 転 block in the first workshop — never forced and never
// gated: giving up the current life (coins, techniques, workshop
// levels, foxes, emblems, seals, crown, discovery, best times)
// yields 星の欠片 for how far that life got, and every shard ever
// earned permanently multiplies all coin income, while shards in
// hand buy permanent blessings that likewise never cap out.
// Prices inflate with the tower: discovering a richer stage
// raises the whole workshop's price level by that stage's
// payout ratio, so old tags cannot be bought with new income
// and finish the game in minutes. Within a stage, income and
// other purchases never raise a price — an item's tag climbs
// only with its own levels. Rebirth and
// deleting the save return every price to its start, and both
// repaint the workshop price tags and speech bubble from the
// fresh life at once: a cached tag from the old life must never
// linger and look like a price rise that survived the reset.
// Coin amounts start small — the first stage pays about thirty
// coins a lap — while the techniques that break into the next
// stage are priced to make the fox hesitate (二段ジャンプ
// 90万, rising stage by stage with the price level), so each
// breakthrough is a long climb of stamps, foxes and
// refinements. Repeatable upgrades inflate violently from the
// second purchase on — the wider the effect, the steeper — so
// no single refinement can be hammered into trivialising a
// stage, and nothing ever caps: only the price keeps rising.
// The tower is paced so a first life clears the last stage in
// roughly five hours. The stamp is the engine: every level
// multiplies that stage's payout by another ×1.5. Holding
// the up key jumps forever: the fox bounces again the moment it
// lands (and keeps wall-kicking while held against a wall), so
// holding ↑ under a workshop block buys again and again while
// that item's own price climbs with its levels. Air jumps and glide still
// answer to a fresh press and a held fall respectively, exactly
// as the techniques describe.

// The workshop blocks and the fox are drawn as little illustrations
// (ornate framed medallions per kind of goods; a character whose
// species and colours the player picks in the settings screen).
// Everywhere a single kanji used to stand for an item — block
// faces, route signs, carved obstacles, HUD chips — there is now
// a drawn icon of the thing itself. Block faces, ghost
// silhouettes, clouds and the starfield are painted once into
// offscreen sprites and blitted per frame, the physics only tests
// solids near the fox through a spatial grid, and an adaptive
// render scale steps the resolution down before the frame rate
// does — the picture got richer and the lag lighter at the same
// time. Skins, pets, trail effects, hats, outfits and weapons
// are bought with coins in the one shop and each carries a
// small physical skill (run speed, jump power, coin bonus);
// the jump bonus is capped at +8% and run speed at +20%, so no
// outfit ever leaps a gate that needs a technique.

import {
GAMBLE_ITEMS, PLAY_COLLECTION, PLAY_FEES, PLAY_GEAR, PLAY_KIND_IDS,
defaultPlayGear, gearEffectText, playGearById, playRatingDelta,
type PlayKind,
} from "./play";

export interface BestRecord {
  time: number;
  rec: number[][]; // [x, y, facing] absolute samples every 0.08s
}

export type QualityMode = "performance" | "light" | "normal" | "auto" | "pretty";

// Duel formats: 1v1 online / CPU, free-for-all with many
// fighters (online without CPU, or against a CPU crowd),
// team battles 1v1..4v4 (online, or with CPU teammates and
// opponents), and spectating.
export type ArenaMode =
  | "online" | "cpu" | "spectate"
  | "ffa" | "ffaCpu" | "team" | "teamCpu" | "rated";
// weapon-kind rule for a duel, orthogonal to the format:
// free choice, guns only, or swords (melee) only. Sword-only
// also switches off every body-boosting skill (gear speed /
// jump, 俊足ブーツ, 跳躍の羽根) so the close fight is decided
// by the swing, not by who farmed the faster legs.
export type WeaponRule = "all" | "gun" | "sword";
export const weaponFitsRule = (def: WeaponDef, rule: WeaponRule) =>
  rule === "all" || (rule === "sword" ? isMelee(def) : !isMelee(def));
export const WEAPON_RULE_LABEL: Record<WeaponRule, string> = {
  all: "自由", gun: "銃だけ", sword: "剣だけ",
};

// きれいMAX is the gaming-PC mode: it never trades pixels or
// effects for frame rate. It renders at 200% supersampling on
// top of the device pixel ratio — a 4K-class canvas, capped
// only by a generous total pixel budget — keeps every
// particle, cloud and shadow fox, integrates physics at
// 120Hz, animates the whole backdrop (drifting mist, falling
// petals / snow / stardust, shooting stars, aurora curtains,
// god rays) and draws the fox and pet as live vector art so
// their motions are smooth at any refresh rate. Weak devices
// belong on 軽量 / パフォーマンス instead — that split is
// deliberate now.
export const PRETTY_SCALE = 2;

// A physical skill carried by a skin, a pet, a trail effect, a
// hat or an outfit: percentages added on top of the base body.
// Jump is a height bonus; the totals are capped (JUMP_CAP,
// SPEED_CAP) so gear alone can never leap a rise or stretch a
// jump across a gap that needs a technique.
export interface GearStats {
  speed: number; // run speed +%
  jump: number; // jump height +%
  coin: number; // all coin income +%
}
export const JUMP_CAP = 8;
export const SPEED_CAP = 20;

export interface SkinDef {
  id: string;
  name: string;
  desc: string;
  ear: "fox" | "rabbit" | "cat" | "panda" | "tanuki" | "wolf" | "deer" | "penguin" | "owl" | "squirrel" | "turtle"
    | "elephant" | "falcon" | "shark" | "bear" | "giraffe" | "horse";
  // drawn size multiplier (the giant turtle king is
  // simply bigger than everyone else, tower and race)
  scale?: number;
  body: string;
  dark: string;
  cream: string;
  accent: string; // scarf / collar
  outline: string;
  cheek: string;
  price: number; // coins; 0 = owned from the start
  stats: GearStats;
  // duel performance carried by the character itself:
  // extra max HP, attack +% and damage taken -%
  duel: { hp: number; atk: number; def: number };
}

// Skins are bought with coins in the shop. Each one
// carries its own physical skill, so the look you save up for is
// also a little faster, springier or luckier than the last.
export const SKINS: SkinDef[] = [
  { id: "akagitsune", name: "あかぎつね", desc: "青いマフラーの旅狐", ear: "fox",
    body: "#f58a3c", dark: "#d96a1e", cream: "#fff3e0", accent: "#29b6f6",
    outline: "#7a3c10", cheek: "#ffb59d", price: 0,
    stats: { speed: 3, jump: 0, coin: 0 },
    duel: { hp: 10, atk: 4, def: 2 } },
  { id: "yukigistune", name: "ゆきぎつね", desc: "雪原の白狐", ear: "fox",
    body: "#f4f8fb", dark: "#b9d4e4", cream: "#ffffff", accent: "#f48fb1",
    outline: "#5b7d94", cheek: "#ffc4d6", price: 1500,
    stats: { speed: 0, jump: 4, coin: 0 },
    duel: { hp: 0, atk: 3, def: 6 } },
  { id: "midorineko", name: "みどりねこ", desc: "鈴の首輪の猫", ear: "cat",
    body: "#7fd8be", dark: "#3aa98a", cream: "#effff8", accent: "#ffb300",
    outline: "#1f5c4a", cheek: "#ffb59d", price: 1800,
    stats: { speed: 6, jump: 0, coin: 2 },
    duel: { hp: 0, atk: 7, def: 0 } },
  { id: "sakurausagi", name: "さくらうさぎ", desc: "長い耳の桜うさぎ", ear: "rabbit",
    body: "#f8bbd0", dark: "#ec7fa5", cream: "#fff5f8", accent: "#e53935",
    outline: "#8e3a5b", cheek: "#ff8fab", price: 7500,
    stats: { speed: 0, jump: 6, coin: 0 },
    duel: { hp: 5, atk: 5, def: 3 } },
  { id: "yorugitsune", name: "よるぎつね", desc: "星空をまとう夜狐", ear: "fox",
    body: "#4a4e8f", dark: "#32356b", cream: "#e8eaf6", accent: "#ffd93b",
    outline: "#23254a", cheek: "#9fa8da", price: 36000,
    stats: { speed: 4, jump: 4, coin: 5 },
    duel: { hp: 10, atk: 8, def: 4 } },
  { id: "hoshipanda", name: "ほしぱんだ", desc: "星マフラーのぱんだ", ear: "panda",
    body: "#fafafa", dark: "#37474f", cream: "#ffffff", accent: "#8e24aa",
    outline: "#37474f", cheek: "#ffc4d6", price: 180000,
    stats: { speed: 0, jump: 5, coin: 10 },
    duel: { hp: 45, atk: 4, def: 9 } },
  { id: "kuroneko", name: "くろねこ", desc: "夜を駆ける黒猫", ear: "cat",
    body: "#454b63", dark: "#2c3049", cream: "#e8eaf6", accent: "#ff5252",
    outline: "#1c1f30", cheek: "#8f96b8", price: 3000000,
    stats: { speed: 9, jump: 4, coin: 0 },
    duel: { hp: 0, atk: 12, def: 0 } },
  { id: "kingitsune", name: "きんぎつね", desc: "黄金の毛並みの狐", ear: "fox",
    body: "#ffc93c", dark: "#f09a1d", cream: "#fff8e1", accent: "#e53935",
    outline: "#8d5a00", cheek: "#ffb59d", price: 15000000,
    stats: { speed: 7, jump: 5, coin: 18 },
    duel: { hp: 25, atk: 10, def: 6 } },
  { id: "tanuki", name: "たぬき", desc: "葉っぱをのせた福たぬき", ear: "tanuki",
    body: "#a1887f", dark: "#6d4c41", cream: "#fff8e1", accent: "#43a047",
    outline: "#4e342e", cheek: "#ffccbc", price: 12000,
    stats: { speed: 2, jump: 0, coin: 6 },
    duel: { hp: 30, atk: 2, def: 7 } },
  { id: "risu", name: "りす", desc: "大きな尾のすばしっこいリス", ear: "squirrel",
    body: "#d98a4b", dark: "#a85a24", cream: "#fff3e0", accent: "#66bb6a",
    outline: "#6d3a12", cheek: "#ffccbc", price: 60000,
    stats: { speed: 6, jump: 2, coin: 0 },
    duel: { hp: 0, atk: 9, def: 0 } },
  { id: "shika", name: "しか", desc: "星の角飾りの鹿", ear: "deer",
    body: "#c98d5f", dark: "#96613a", cream: "#fff8e1", accent: "#8e24aa",
    outline: "#5d3a1a", cheek: "#ffc4a3", price: 90000,
    stats: { speed: 2, jump: 6, coin: 0 },
    duel: { hp: 15, atk: 7, def: 3 } },
  { id: "pengin", name: "ぺんぎん", desc: "よちよち歩きの商人ペンギン", ear: "penguin",
    body: "#37474f", dark: "#263238", cream: "#ffffff", accent: "#ffb300",
    outline: "#16222a", cheek: "#ffc4d6", price: 450000,
    stats: { speed: 0, jump: 2, coin: 10 },
    duel: { hp: 25, atk: 2, def: 11 } },
  { id: "fukurou", name: "ふくろう", desc: "夜目が利く森の賢者", ear: "owl",
    body: "#8d6e63", dark: "#5d4037", cream: "#efebe9", accent: "#26a69a",
    outline: "#3e2723", cheek: "#ffccbc", price: 900000,
    stats: { speed: 5, jump: 5, coin: 4 },
    duel: { hp: 5, atk: 9, def: 5 } },
  { id: "ookami", name: "おおかみ", desc: "月夜を駆ける銀狼", ear: "wolf",
    body: "#90a4ae", dark: "#607d8b", cream: "#eceff1", accent: "#5e35b1",
    outline: "#37474f", cheek: "#b0bec5", price: 2000000,
    stats: { speed: 12, jump: 2, coin: 0 },
    duel: { hp: 10, atk: 14, def: 0 } },
  // the kart grand prix's own racer, visiting the tower:
  // checkered scarf and goggles (drawn in drawCharacter)
  { id: "racerfox", name: "レーサー狐", desc: "星屑カートグランプリのレーサー", ear: "fox",
    body: "#ef5350", dark: "#c62828", cream: "#fff8e1", accent: "#263238",
    outline: "#5f1212", cheek: "#ffb59d", price: 48000,
    stats: { speed: 8, jump: 2, coin: 2 },
    duel: { hp: 5, atk: 10, def: 2 } },
  { id: "kuma", name: "くま", desc: "力持ちの森のくま", ear: "bear",
    body: "#8d6e63", dark: "#5d4037", cream: "#efebe9", accent: "#43a047",
    outline: "#3e2723", cheek: "#ffccbc", price: 120000, scale: 1.08,
    stats: { speed: 2, jump: 0, coin: 6 },
    duel: { hp: 55, atk: 8, def: 10 } },
  { id: "hayabusa", name: "はやぶさ", desc: "風を切る俊足の隼", ear: "falcon",
    body: "#5b7fa6", dark: "#33475f", cream: "#f4f8fb", accent: "#ffb300",
    outline: "#22344a", cheek: "#ffc4d6", price: 250000,
    stats: { speed: 11, jump: 5, coin: 0 },
    duel: { hp: 0, atk: 13, def: 0 } },
  { id: "kirin", name: "きりん", desc: "星空に近い長い首のきりん", ear: "giraffe",
    body: "#f2c14e", dark: "#c47f2a", cream: "#fff8e1", accent: "#8e24aa",
    outline: "#7a4d12", cheek: "#ffb59d", price: 600000, scale: 1.1,
    stats: { speed: 5, jump: 7, coin: 4 },
    duel: { hp: 20, atk: 6, def: 6 } },
  { id: "zou", name: "ぞう", desc: "どっしり重い力自慢のぞう", ear: "elephant",
    body: "#9aa7b8", dark: "#66758a", cream: "#eef2f7", accent: "#e53935",
    outline: "#44536a", cheek: "#ffc4d6", price: 900000, scale: 1.16,
    stats: { speed: 4, jump: 0, coin: 10 },
    duel: { hp: 70, atk: 10, def: 12 } },
  { id: "same", name: "さめ", desc: "背びれが自慢の海のレーサー", ear: "shark",
    body: "#6fa8c9", dark: "#3d6e8f", cream: "#f2fbff", accent: "#ffd93b",
    outline: "#274b63", cheek: "#ffc4d6", price: 1800000,
    stats: { speed: 10, jump: 2, coin: 6 },
    duel: { hp: 25, atk: 15, def: 4 } },
  { id: "uma", name: "うま", desc: "たてがみなびく韋駄天のうま", ear: "horse",
    body: "#b07a4f", dark: "#6d4525", cream: "#fff3e0", accent: "#29b6f6",
    outline: "#4e2f16", cheek: "#ffb59d", price: 4000000,
    stats: { speed: 13, jump: 4, coin: 2 },
    duel: { hp: 30, atk: 12, def: 5 } },
  // the grand prix's heavyweight: an original giant
  // turtle king with a mossy stone shell set with amber
  // crystals. Slow to launch, the fastest top speed in
  // the field, and so heavy that bumps barely move him
  // (see raceStatsOf). Bought once, kept through rebirth
  // like every other character.
  { id: "gigagame", name: "ギガガメ王", desc: "琥珀の結晶を背負う巨大ガメの王。重くて最高速", ear: "turtle",
    body: "#8fbf6f", dark: "#2f6f5e", cream: "#fff3d6", accent: "#ffb300",
    outline: "#234034", cheek: "#d9a05b", price: 50000000, scale: 1.22,
    stats: { speed: 12, jump: 0, coin: 8 },
    duel: { hp: 80, atk: 16, def: 14 } },
  // ----- grand-prix additions: a big paddock of coin
  // characters, each with its own colours, face and
  // race profile (see RACE_STATS). Paid characters are
  // a little stronger overall, never in another league:
  // the free red fox stays a genuine all-rounder.
  { id: "mikeneko", name: "みけねこ", desc: "三毛模様ののんびり猫", ear: "cat",
    body: "#f5e6d3", dark: "#8d5a3a", cream: "#fffaf2", accent: "#e53935",
    outline: "#6d4525", cheek: "#ffb59d", price: 25000,
    stats: { speed: 4, jump: 3, coin: 2 },
    duel: { hp: 8, atk: 6, def: 3 } },
  { id: "yukiusagi", name: "ゆきうさぎ", desc: "雪原を跳ねる白うさぎ", ear: "rabbit",
    body: "#f7fbff", dark: "#b9d4e4", cream: "#ffffff", accent: "#42a5f5",
    outline: "#7a9bb5", cheek: "#ffc4d6", price: 40000,
    stats: { speed: 2, jump: 8, coin: 0 },
    duel: { hp: 4, atk: 5, def: 4 } },
  { id: "shimarisu", name: "しまりす", desc: "背中の縞が自慢のしまりす", ear: "squirrel",
    body: "#c97e46", dark: "#7a4a21", cream: "#fff3e0", accent: "#2e7d32",
    outline: "#5d3a1a", cheek: "#ffccbc", price: 55000,
    stats: { speed: 7, jump: 3, coin: 0 },
    duel: { hp: 2, atk: 8, def: 1 } },
  { id: "akapannda", name: "あかぱんだ", desc: "木登り上手なレッサーパンダ", ear: "panda",
    body: "#c96a3a", dark: "#6d3a1f", cream: "#fff3e0", accent: "#66bb6a",
    outline: "#5d2f16", cheek: "#ffb59d", price: 80000,
    stats: { speed: 3, jump: 5, coin: 3 },
    duel: { hp: 14, atk: 6, def: 5 } },
  { id: "koara", name: "こあら", desc: "ユーカリ大好きなこあら", ear: "bear",
    body: "#a8b6c4", dark: "#71879c", cream: "#f2f7fb", accent: "#43a047",
    outline: "#546e7a", cheek: "#ffc4d6", price: 110000, scale: 1.04,
    stats: { speed: 1, jump: 1, coin: 7 },
    duel: { hp: 34, atk: 5, def: 8 } },
  { id: "aozorapengin", name: "あおぞらぺんぎん", desc: "空色マフラーのぺんぎん", ear: "penguin",
    body: "#4a6b8a", dark: "#2c4356", cream: "#ffffff", accent: "#29b6f6",
    outline: "#1d2f3f", cheek: "#ffc4d6", price: 150000,
    stats: { speed: 2, jump: 3, coin: 6 },
    duel: { hp: 20, atk: 4, def: 10 } },
  { id: "sakurashika", name: "さくらしか", desc: "桜色の角飾りのしか", ear: "deer",
    body: "#e0a899", dark: "#a9715f", cream: "#fff5f0", accent: "#ec407a",
    outline: "#7a4a3a", cheek: "#ffabbb", price: 220000,
    stats: { speed: 5, jump: 7, coin: 1 },
    duel: { hp: 12, atk: 7, def: 4 } },
  { id: "furamingo", name: "ふらみんご", desc: "桃色の羽のふらみんご", ear: "falcon",
    body: "#f7a8b8", dark: "#d96a8a", cream: "#fff0f4", accent: "#26a69a",
    outline: "#a84a63", cheek: "#ff8fab", price: 340000,
    stats: { speed: 6, jump: 6, coin: 2 },
    duel: { hp: 6, atk: 9, def: 2 } },
  { id: "iruka", name: "いるか", desc: "海を跳ぶいるかレーサー", ear: "shark",
    body: "#7fc4de", dark: "#4a8fb5", cream: "#f2fbff", accent: "#ffd93b",
    outline: "#33617d", cheek: "#ffc4d6", price: 520000,
    stats: { speed: 9, jump: 4, coin: 3 },
    duel: { hp: 16, atk: 11, def: 4 } },
  { id: "shimauma", name: "しまうま", desc: "白黒縞のしまうま", ear: "horse",
    body: "#f2f2f2", dark: "#37474f", cream: "#ffffff", accent: "#e53935",
    outline: "#263238", cheek: "#ffc4d6", price: 780000, scale: 1.06,
    stats: { speed: 10, jump: 2, coin: 1 },
    duel: { hp: 22, atk: 10, def: 5 } },
  { id: "kaba", name: "かば", desc: "どっしり大きなかば", ear: "elephant",
    body: "#9a8fb5", dark: "#6d628f", cream: "#efeaf7", accent: "#42a5f5",
    outline: "#4a4266", cheek: "#ffc4d6", price: 1200000, scale: 1.14,
    stats: { speed: 3, jump: 0, coin: 8 },
    duel: { hp: 62, atk: 9, def: 11 } },
  { id: "yukifukurou", name: "ゆきふくろう", desc: "雪原の白ふくろう", ear: "owl",
    body: "#eef3f7", dark: "#9db4c6", cream: "#ffffff", accent: "#5e35b1",
    outline: "#71879c", cheek: "#ffc4d6", price: 1800000,
    stats: { speed: 6, jump: 6, coin: 5 },
    duel: { hp: 8, atk: 10, def: 5 } },
  { id: "kuroookami", name: "くろおおかみ", desc: "闇夜を駆ける黒狼", ear: "wolf",
    body: "#3d4457", dark: "#232936", cream: "#cfd8dc", accent: "#e53935",
    outline: "#141a24", cheek: "#8f9bb5", price: 2600000,
    stats: { speed: 12, jump: 2, coin: 0 },
    duel: { hp: 12, atk: 15, def: 1 } },
  { id: "honoogitsune", name: "ほのおぎつね", desc: "炎をまとう狐", ear: "fox",
    body: "#e85d2a", dark: "#b53a12", cream: "#fff0e0", accent: "#ffd93b",
    outline: "#7a2408", cheek: "#ffb59d", price: 3800000,
    stats: { speed: 10, jump: 3, coin: 4 },
    duel: { hp: 14, atk: 13, def: 3 } },
  { id: "tsukigitsune", name: "つきぎつね", desc: "月光をまとう銀狐", ear: "fox",
    body: "#d9e2ec", dark: "#9fb3c8", cream: "#ffffff", accent: "#5e35b1",
    outline: "#71879c", cheek: "#ffc4d6", price: 5500000,
    stats: { speed: 8, jump: 6, coin: 8 },
    duel: { hp: 16, atk: 11, def: 6 } },
  { id: "yuuyakekirin", name: "ゆうやけきりん", desc: "夕焼け色のきりん", ear: "giraffe",
    body: "#f0a35e", dark: "#b56a2e", cream: "#fff3e0", accent: "#8e24aa",
    outline: "#7a4a1f", cheek: "#ffb59d", price: 8000000, scale: 1.1,
    stats: { speed: 7, jump: 7, coin: 5 },
    duel: { hp: 24, atk: 8, def: 7 } },
  { id: "midorigame", name: "みどりがめ", desc: "のんびり屋のみどりがめ", ear: "turtle",
    body: "#7fbf7a", dark: "#3d7a44", cream: "#f2fbe9", accent: "#ffb300",
    outline: "#2c5c33", cheek: "#ffc4d6", price: 65000, scale: 1.02,
    stats: { speed: 1, jump: 1, coin: 6 },
    duel: { hp: 40, atk: 4, def: 12 } },
  { id: "hoshiusagi", name: "ほしうさぎ", desc: "星模様の耳のうさぎ", ear: "rabbit",
    body: "#b39ddb", dark: "#7e57c2", cream: "#f3efff", accent: "#ffd93b",
    outline: "#54357d", cheek: "#ffabbb", price: 950000,
    stats: { speed: 5, jump: 9, coin: 4 },
    duel: { hp: 8, atk: 8, def: 4 } },
];

// 星屑グランプリ performance per character. Every
// character has a real profile — a strength to play to
// and a weakness to drive around — across top speed,
// acceleration, handling, weight, dirt-shoulder speed
// and kite glide. Paid characters are a little stronger
// overall (their strengths run slightly higher), but
// the free red fox is a genuine all-rounder and wins
// races in the right hands; nobody is in another
// league, and the drift still decides.
export interface RaceStats {
  topSpeed: number; // multiplier on MAX_SPEED
  accel: number; // launch / recovery multiplier
  handling: number; // steering response multiplier
  weight: number; // 1 = normal; bumps divide by this
  size: number; // drawn kart scale
  dirt: number; // dirt-shoulder speed multiplier
  glide: number; // kite glide speed multiplier
}
const RACE_STATS: Record<string, RaceStats> = {
  // free starter: balanced everywhere, no weak spot
  akagitsune: { topSpeed: 1.012, accel: 1.06, handling: 1.06, weight: 1.0, size: 1, dirt: 1.05, glide: 1.02 },
  yukigistune: { topSpeed: 1.0, accel: 1.02, handling: 1.1, weight: 0.88, size: 0.97, dirt: 0.92, glide: 1.1 },
  midorineko: { topSpeed: 1.018, accel: 1.1, handling: 1.12, weight: 0.82, size: 0.95, dirt: 0.95, glide: 0.98 },
  sakurausagi: { topSpeed: 0.998, accel: 1.14, handling: 1.14, weight: 0.74, size: 0.94, dirt: 0.9, glide: 1.08 },
  yorugitsune: { topSpeed: 1.022, accel: 1.04, handling: 1.08, weight: 0.95, size: 1, dirt: 1.0, glide: 1.12 },
  hoshipanda: { topSpeed: 1.008, accel: 0.95, handling: 0.99, weight: 1.38, size: 1.08, dirt: 1.18, glide: 0.94 },
  kuroneko: { topSpeed: 1.032, accel: 1.1, handling: 1.13, weight: 0.85, size: 0.96, dirt: 0.94, glide: 1.0 },
  kingitsune: { topSpeed: 1.03, accel: 1.06, handling: 1.07, weight: 1.05, size: 1.02, dirt: 1.08, glide: 1.08 },
  tanuki: { topSpeed: 1.002, accel: 0.98, handling: 1.0, weight: 1.22, size: 1.03, dirt: 1.24, glide: 0.92 },
  risu: { topSpeed: 1.014, accel: 1.15, handling: 1.16, weight: 0.72, size: 0.92, dirt: 0.98, glide: 1.04 },
  shika: { topSpeed: 1.016, accel: 1.03, handling: 1.05, weight: 1.02, size: 1.03, dirt: 1.14, glide: 1.06 },
  pengin: { topSpeed: 0.995, accel: 1.03, handling: 1.11, weight: 0.9, size: 0.95, dirt: 0.9, glide: 1.13 },
  fukurou: { topSpeed: 1.02, accel: 1.02, handling: 1.09, weight: 0.9, size: 0.98, dirt: 0.94, glide: 1.17 },
  ookami: { topSpeed: 1.036, accel: 1.06, handling: 1.01, weight: 1.06, size: 1.04, dirt: 1.1, glide: 0.97 },
  racerfox: { topSpeed: 1.03, accel: 1.09, handling: 1.09, weight: 0.95, size: 1, dirt: 1.02, glide: 1.02 },
  kuma: { topSpeed: 1.03, accel: 0.93, handling: 0.96, weight: 1.56, size: 1.12, dirt: 1.2, glide: 0.92 },
  hayabusa: { topSpeed: 1.016, accel: 1.15, handling: 1.17, weight: 0.72, size: 0.94, dirt: 0.88, glide: 1.18 },
  kirin: { topSpeed: 1.02, accel: 0.97, handling: 1.0, weight: 1.2, size: 1.14, dirt: 1.06, glide: 1.1 },
  zou: { topSpeed: 1.037, accel: 0.89, handling: 0.92, weight: 1.9, size: 1.2, dirt: 1.16, glide: 0.9 },
  same: { topSpeed: 1.04, accel: 1.05, handling: 1.03, weight: 1.15, size: 1.05, dirt: 0.96, glide: 1.05 },
  uma: { topSpeed: 1.045, accel: 1.01, handling: 0.98, weight: 1.25, size: 1.08, dirt: 1.12, glide: 0.95 },
  gigagame: { topSpeed: 1.052, accel: 0.85, handling: 0.9, weight: 2.3, size: 1.3, dirt: 1.22, glide: 0.88 },
  mikeneko: { topSpeed: 1.01, accel: 1.07, handling: 1.12, weight: 0.88, size: 0.96, dirt: 1.04, glide: 1.0 },
  yukiusagi: { topSpeed: 1.0, accel: 1.13, handling: 1.12, weight: 0.76, size: 0.94, dirt: 0.92, glide: 1.12 },
  shimarisu: { topSpeed: 1.018, accel: 1.16, handling: 1.15, weight: 0.7, size: 0.92, dirt: 1.0, glide: 1.02 },
  akapannda: { topSpeed: 1.008, accel: 1.02, handling: 1.1, weight: 1.0, size: 1.0, dirt: 1.16, glide: 1.04 },
  koara: { topSpeed: 1.004, accel: 0.96, handling: 1.02, weight: 1.3, size: 1.05, dirt: 1.2, glide: 0.96 },
  aozorapengin: { topSpeed: 1.0, accel: 1.05, handling: 1.12, weight: 0.92, size: 0.96, dirt: 0.94, glide: 1.15 },
  sakurashika: { topSpeed: 1.02, accel: 1.05, handling: 1.07, weight: 1.0, size: 1.03, dirt: 1.12, glide: 1.1 },
  furamingo: { topSpeed: 1.018, accel: 1.06, handling: 1.1, weight: 0.86, size: 0.98, dirt: 0.92, glide: 1.16 },
  iruka: { topSpeed: 1.034, accel: 1.08, handling: 1.06, weight: 1.02, size: 1.02, dirt: 0.9, glide: 1.12 },
  shimauma: { topSpeed: 1.042, accel: 1.02, handling: 0.99, weight: 1.22, size: 1.08, dirt: 1.14, glide: 0.94 },
  kaba: { topSpeed: 1.026, accel: 0.9, handling: 0.93, weight: 1.95, size: 1.18, dirt: 1.26, glide: 0.89 },
  yukifukurou: { topSpeed: 1.024, accel: 1.04, handling: 1.11, weight: 0.92, size: 0.99, dirt: 0.96, glide: 1.18 },
  kuroookami: { topSpeed: 1.04, accel: 1.08, handling: 1.02, weight: 1.08, size: 1.05, dirt: 1.12, glide: 0.96 },
  honoogitsune: { topSpeed: 1.034, accel: 1.11, handling: 1.07, weight: 0.98, size: 1.01, dirt: 1.04, glide: 1.03 },
  tsukigitsune: { topSpeed: 1.028, accel: 1.07, handling: 1.1, weight: 0.94, size: 1, dirt: 1.0, glide: 1.14 },
  yuuyakekirin: { topSpeed: 1.026, accel: 1.0, handling: 1.02, weight: 1.22, size: 1.14, dirt: 1.1, glide: 1.12 },
  midorigame: { topSpeed: 1.006, accel: 0.94, handling: 0.97, weight: 1.6, size: 1.06, dirt: 1.28, glide: 0.9 },
  hoshiusagi: { topSpeed: 1.012, accel: 1.12, handling: 1.13, weight: 0.8, size: 0.95, dirt: 0.96, glide: 1.14 },
};
export function raceStatsOf(skin: SkinDef): RaceStats {
  const fixed = RACE_STATS[skin.id];
  if (fixed) return fixed;
  return {
    topSpeed: 1.01, accel: 1.04, handling: 1.05,
    weight: 1, size: skin.scale ?? 1, dirt: 1.02, glide: 1.02,
  };
}
// performance bars for the garage cards: six labelled
// 0..1 fills so a character's strengths read at a glance
export const raceStatBars = (
  skin: SkinDef,
): { label: string; v: number }[] => {
  const st = raceStatsOf(skin);
  const norm = (v: number, lo: number, hi: number) =>
    Math.max(0.06, Math.min(1, (v - lo) / (hi - lo)));
  return [
    { label: "最高速", v: norm(st.topSpeed, 0.99, 1.055) },
    { label: "加速", v: norm(st.accel, 0.84, 1.17) },
    { label: "曲がり", v: norm(st.handling, 0.89, 1.18) },
    { label: "重さ", v: norm(st.weight, 0.68, 2.32) },
    { label: "ダート", v: norm(st.dirt, 0.86, 1.3) },
    { label: "滑空", v: norm(st.glide, 0.87, 1.19) },
  ];
};
export const raceStatsText = (skin: SkinDef): string => {
  const st = raceStatsOf(skin);
  const stars = (v: number, lo: number, hi: number) => {
    const n = Math.max(1, Math.min(5, Math.round(1 + ((v - lo) / (hi - lo)) * 4)));
    return "★".repeat(n) + "☆".repeat(5 - n);
  };
  return `最高速 ${stars(st.topSpeed, 0.99, 1.055)} 重さ ${stars(st.weight, 0.68, 2.32)}`;
};
export const skinById = (id: string): SkinDef =>
  SKINS.find((sk) => sk.id === id) ?? (SKINS[0] as SkinDef);
export const duelStatsText = (sk: SkinDef): string =>
  `決闘 HP+${sk.duel.hp} ・ 攻撃+${sk.duel.atk}% ・ 被ダメ-${sk.duel.def}%`;

// 星屑グランプリ karts: bought with tower coins in the
// race garage, owned forever (rebirth included), purely
// paint and pride — every kart drives identically, so the
// drift is the whole contest. Prices are flat tags (no
// stage price level): the number on the tag is the number
// that leaves the purse.
export interface RaceKartDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  kart: string;
  kartDark: string;
  // bodywork shape: the paint is not the only difference
  style: "standard" | "wing" | "royal" | "heavy";
}
export const RACE_KARTS: RaceKartDef[] = [
  { id: "standard", name: "星屑カート", desc: "広間の展示カートと同じ赤", price: 0, kart: "#ef5350", kartDark: "#b71c1c", style: "standard" },
  { id: "emerald", name: "翡翠カート", desc: "翡翠の回廊の緑", price: 50000, kart: "#26a69a", kartDark: "#00695c", style: "standard" },
  { id: "sapphire", name: "蒼氷カート", desc: "蒼氷の聖堂の青・大きなリアウイング", price: 300000, kart: "#29b6f6", kartDark: "#01579b", style: "wing" },
  { id: "amethyst", name: "紫苑カート", desc: "紫苑の回廊の紫・大きなリアウイング", price: 1500000, kart: "#ab47bc", kartDark: "#6a1b9a", style: "wing" },
  { id: "obsidian", name: "黒曜カート", desc: "夜の塔の黒・どっしり重厚ボディ", price: 3000000, kart: "#37474f", kartDark: "#10181f", style: "heavy" },
  { id: "gold", name: "黄金カート", desc: "金棚のきらめき・王冠スポイラー", price: 8000000, kart: "#ffb300", kartDark: "#e65100", style: "royal" },
  { id: "crown", name: "星冠カート", desc: "星冠の白と金・王冠スポイラー", price: 40000000, kart: "#f5f0dc", kartDark: "#c9a227", style: "royal" },
  { id: "sakura", name: "桜カート", desc: "桜色の花びらボディ", price: 180000, kart: "#f48fb1", kartDark: "#c2185b", style: "standard" },
  { id: "mint", name: "ミントカート", desc: "爽やかミント・大きなリアウイング", price: 900000, kart: "#4db6ac", kartDark: "#00695c", style: "wing" },
  { id: "crimson", name: "真紅カート", desc: "燃える真紅・どっしり重厚ボディ", price: 6000000, kart: "#c62828", kartDark: "#5f0f0f", style: "heavy" },
  { id: "rainbow", name: "虹星カート", desc: "虹色に輝く伝説の王冠スポイラー", price: 90000000, kart: "#ba68c8", kartDark: "#4a148c", style: "royal" },
];

// タイヤ: bought with coins, kept through rebirth.
// Grip feeds steering and drift charge, top/accel feed
// speed, offroad softens the grass drag. The look —
// stripe colour, hub, width, tread — is drawn on the
// kart so the choice reads at a glance.
export interface RaceTireDef {
  id: string; name: string; desc: string; price: number;
  stripe: string; hub: string; width: number; tread: number;
  grip: number; top: number; accel: number; offroad: number;
}
export const RACE_TIRES: RaceTireDef[] = [
  { id: "standard", name: "星屑タイヤ", desc: "標準タイヤ。バランス型", price: 0,
    stripe: "#eceff1", hub: "#eceff1", width: 1, tread: 1, grip: 1, top: 1, accel: 1, offroad: 1 },
  { id: "grip", name: "グリップタイヤ", desc: "青ライン。曲がりやすくドリフトが溜まる", price: 80000,
    stripe: "#42a5f5", hub: "#bbdefb", width: 1.05, tread: 2, grip: 1.18, top: 0.995, accel: 1.02, offroad: 1 },
  { id: "dirt", name: "ダートタイヤ", desc: "茶色のゴツゴツ。ダートでもほとんど遅くならない", price: 250000,
    stripe: "#a1887f", hub: "#d7ccc8", width: 1.18, tread: 3, grip: 1.02, top: 0.99, accel: 1.0, offroad: 1.65 },
  { id: "speed", name: "スピードタイヤ", desc: "赤ライン。最高速が高いが少し滑る", price: 400000,
    stripe: "#ef5350", hub: "#ffcdd2", width: 0.92, tread: 1, grip: 0.94, top: 1.025, accel: 0.98, offroad: 0.9 },
  { id: "drift", name: "ドリフトタイヤ", desc: "紫ライン。ドリフト充電が速い", price: 1200000,
    stripe: "#ba68c8", hub: "#e1bee7", width: 1.1, tread: 2, grip: 1.3, top: 1.005, accel: 1.04, offroad: 1.05 },
  { id: "crown", name: "星冠タイヤ", desc: "金ライン。全性能が高い伝説のタイヤ", price: 6000000,
    stripe: "#ffd93b", hub: "#fff3c4", width: 1.12, tread: 3, grip: 1.16, top: 1.035, accel: 1.06, offroad: 1.3 },
];
export const raceTireById = (id: string): RaceTireDef =>
  RACE_TIRES.find((t) => t.id === id) ?? (RACE_TIRES[0] as RaceTireDef);
// dirt-shoulder speed as a percentage of top speed,
// for the garage's ダート速度 column (62% base, the
// tire's offroad factor on top, capped at 100%)
export const raceTireDirtPct = (t: RaceTireDef): number =>
  Math.min(100, Math.round(62 * t.offroad));

// カイト: the glide wing that opens over each course's
// glide zone (a cliff / river / gorge stretch). No
// items, no charge jump — the kite simply carries the
// kart, faster and higher the better the kite, and
// steering in the air answers to its handling.
export interface RaceKiteDef {
  id: string; name: string; desc: string; price: number;
  color: string; color2: string; shape: "wing" | "swallow" | "dragon" | "phoenix" | "shell" | "crown";
  lift: number; speed: number; handling: number;
}
export const RACE_KITES: RaceKiteDef[] = [
  { id: "standard", name: "星屑カイト", desc: "標準の滑空カイト", price: 0,
    color: "#ef5350", color2: "#ffffff", shape: "wing", lift: 1, speed: 1.04, handling: 1 },
  { id: "swallow", name: "つばめカイト", desc: "青いつばめ型。空中でよく曲がる", price: 150000,
    color: "#42a5f5", color2: "#e3f2fd", shape: "swallow", lift: 1.05, speed: 1.06, handling: 1.28 },
  { id: "dragon", name: "龍カイト", desc: "緑の龍型。高く速く滑空する", price: 900000,
    color: "#26a69a", color2: "#ffd93b", shape: "dragon", lift: 1.22, speed: 1.1, handling: 1.05 },
  { id: "phoenix", name: "不死鳥カイト", desc: "炎の翼。滑空速度が高い", price: 3000000,
    color: "#fb8c00", color2: "#e53935", shape: "phoenix", lift: 1.15, speed: 1.14, handling: 1.16 },
  { id: "shell", name: "甲羅カイト", desc: "巨大な甲羅型。ふわりと長く浮く", price: 5000000,
    color: "#2f6f5e", color2: "#ffb300", shape: "shell", lift: 1.45, speed: 1.11, handling: 0.95 },
  { id: "crown", name: "星冠カイト", desc: "白と金の星冠型。全性能が高い", price: 12000000,
    color: "#f5f0dc", color2: "#c9a227", shape: "crown", lift: 1.32, speed: 1.18, handling: 1.32 },
];
export const raceKiteById = (id: string): RaceKiteDef =>
  RACE_KITES.find((k) => k.id === id) ?? (RACE_KITES[0] as RaceKiteDef);

// ステージ: each course is its own layout, scenery and
// glide zone. Bought once with coins, kept through
// rebirth, chosen in the garage.
export interface RaceTrackDef {
  id: string; name: string; desc: string; price: number;
}
export const RACE_TRACKS: RaceTrackDef[] = [
  { id: "stardust", name: "星屑サーキット", desc: "夕暮れの大聖堂を回る基本コース", price: 0 },
  { id: "emerald", name: "翡翠渓谷", desc: "川の上をカイトで渡る緑の渓谷", price: 500000 },
  { id: "ice", name: "蒼氷峠", desc: "滑りやすい氷の峠。グリップが大事", price: 2000000 },
  { id: "port", name: "夕焼け港町", desc: "建物の間を抜ける港町コース", price: 5000000 },
  { id: "summit", name: "星冠山岳", desc: "高低差と長い滑空の山岳コース", price: 15000000 },
];
export const raceTrackById = (id: string): RaceTrackDef =>
  RACE_TRACKS.find((t) => t.id === id) ?? (RACE_TRACKS[0] as RaceTrackDef);
export const raceKartById = (id: string): RaceKartDef =>
  RACE_KARTS.find((k) => k.id === id) ?? (RACE_KARTS[0] as RaceKartDef);

// Every character moves differently, not just in name: a
// rabbit bounds, a penguin waddles, a panda rolls its
// weight, a wolf gallops flat, an owl floats. The profile
// bends bob, lean, leg/arm swing and idle rhythm in
// drawCharacter, so swapping character changes the feel
// of running, jumping and standing around.
export interface MotionProfile {
  bob: number; // run bob amplitude
  lean: number; // forward lean while running
  leg: number; // leg swing multiplier
  arm: number; // arm swing multiplier
  idle: number; // idle breathing rate
  sway: number; // side-to-side waddle while running
  squash: number; // landing/idle squash amount
}
const MOTION: Record<string, MotionProfile> = {
  akagitsune: { bob: 1, lean: 0.06, leg: 1, arm: 1, idle: 2.6, sway: 0.01, squash: 1 },
  yukigistune: { bob: 0.8, lean: 0.03, leg: 0.9, arm: 0.7, idle: 2, sway: 0.02, squash: 0.8 },
  midorineko: { bob: 1.2, lean: 0.1, leg: 1.15, arm: 1.3, idle: 3.4, sway: 0.03, squash: 1.1 },
  sakurausagi: { bob: 2.2, lean: 0.02, leg: 0.7, arm: 1.4, idle: 3, sway: 0.01, squash: 1.5 },
  yorugitsune: { bob: 0.6, lean: 0.04, leg: 0.85, arm: 0.6, idle: 1.7, sway: 0.04, squash: 0.7 },
  hoshipanda: { bob: 1.4, lean: 0, leg: 0.75, arm: 0.8, idle: 2.2, sway: 0.09, squash: 1.6 },
  kuroneko: { bob: 0.9, lean: 0.14, leg: 1.25, arm: 1.1, idle: 3.8, sway: 0.02, squash: 0.9 },
  kingitsune: { bob: 1.1, lean: 0.05, leg: 1, arm: 1.2, idle: 2.4, sway: 0.02, squash: 1 },
  tanuki: { bob: 1.3, lean: 0.01, leg: 0.8, arm: 1.5, idle: 2.8, sway: 0.08, squash: 1.4 },
  risu: { bob: 1.7, lean: 0.08, leg: 1.3, arm: 1.6, idle: 4.2, sway: 0.03, squash: 1.2 },
  shika: { bob: 1.6, lean: 0.03, leg: 1.05, arm: 0.7, idle: 2.1, sway: 0.01, squash: 0.9 },
  pengin: { bob: 0.7, lean: -0.02, leg: 0.55, arm: 1.8, idle: 3.2, sway: 0.14, squash: 1.1 },
  fukurou: { bob: 0.5, lean: 0.02, leg: 0.7, arm: 0.5, idle: 1.5, sway: 0.05, squash: 0.7 },
  ookami: { bob: 1.15, lean: 0.16, leg: 1.35, arm: 0.9, idle: 2.9, sway: 0.01, squash: 0.9 },
  racerfox: { bob: 0.9, lean: 0.18, leg: 1.3, arm: 1.25, idle: 3.6, sway: 0.01, squash: 0.9 },
  gigagame: { bob: 0.7, lean: 0.1, leg: 0.65, arm: 0.8, idle: 1.4, sway: 0.06, squash: 1.3 },
  kuma: { bob: 1.1, lean: 0.04, leg: 0.8, arm: 1.1, idle: 2, sway: 0.08, squash: 1.4 },
  hayabusa: { bob: 0.7, lean: 0.2, leg: 1.25, arm: 1.5, idle: 3.8, sway: 0.01, squash: 0.8 },
  kirin: { bob: 1.3, lean: 0.03, leg: 1.05, arm: 0.7, idle: 2, sway: 0.03, squash: 1 },
  zou: { bob: 0.8, lean: 0.02, leg: 0.65, arm: 0.9, idle: 1.6, sway: 0.09, squash: 1.5 },
  same: { bob: 0.9, lean: 0.16, leg: 1.2, arm: 1.2, idle: 3.2, sway: 0.05, squash: 0.9 },
  uma: { bob: 1.5, lean: 0.14, leg: 1.4, arm: 1, idle: 3, sway: 0.01, squash: 1.1 },
};
export const motionOf = (skinId: string): MotionProfile =>
  MOTION[skinId] ?? (MOTION.akagitsune as MotionProfile);

// Pets trail behind the fox, bobbing along; trail effects paint
// the path it runs. Both are bought with coins like skins, and
// each carries a physical skill of its own. "none" is free.
export interface PetDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  stats: GearStats;
}
export const PETS: PetDef[] = [
  { id: "none", name: "なし", desc: "ひとりで走る", price: 0,
    stats: { speed: 0, jump: 0, coin: 0 } },
  { id: "hiyoko", name: "ほしひよこ", desc: "星の羽根のひよこ", price: 2500,
    stats: { speed: 0, jump: 2, coin: 0 } },
  { id: "yukiusagi", name: "ゆきうさぎ", desc: "雪みたいに白いうさぎ", price: 9000,
    stats: { speed: 4, jump: 0, coin: 0 } },
  { id: "koneko", name: "こねこ", desc: "元気いっぱいの子猫", price: 40000,
    stats: { speed: 6, jump: 0, coin: 0 } },
  { id: "dragon", name: "ちびドラゴン", desc: "小さな翼のドラゴン", price: 240000,
    stats: { speed: 0, jump: 4, coin: 5 } },
  { id: "kujira", name: "ほしクジラ", desc: "星空を泳ぐクジラ", price: 4000000,
    stats: { speed: 0, jump: 2, coin: 12 } },
  { id: "kintori", name: "きんのとり", desc: "黄金の羽根の鳥", price: 12000000,
    stats: { speed: 8, jump: 3, coin: 10 } },
  { id: "mimizuku", name: "みみずく", desc: "静かに羽ばたく夜の見張り", price: 60000,
    stats: { speed: 3, jump: 3, coin: 0 } },
  { id: "kurage", name: "星クラゲ", desc: "星明かりに透けるクラゲ", price: 800000,
    stats: { speed: 0, jump: 5, coin: 4 } },
  { id: "kame", name: "ほしかめ", desc: "甲羅に星を背負う亀", price: 1500000,
    stats: { speed: 0, jump: 0, coin: 14 } },
  { id: "minikart", name: "ミニカート", desc: "星屑グランプリの小さなカート", price: 75000,
    stats: { speed: 7, jump: 1, coin: 3 } },
];
export const petById = (id: string): PetDef =>
  PETS.find((p) => p.id === id) ?? (PETS[0] as PetDef);

export interface EffectDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  stats: GearStats;
  secret?: boolean; // hidden until every condition is met
}
export const EFFECTS: EffectDef[] = [
  { id: "none", name: "なし", desc: "足跡だけ", price: 0,
    stats: { speed: 0, jump: 0, coin: 0 } },
  { id: "kirakira", name: "きらきら星", desc: "星屑がこぼれる", price: 6000,
    stats: { speed: 0, jump: 0, coin: 3 } },
  { id: "sakura", name: "さくら花びら", desc: "花びらが舞う", price: 25000,
    stats: { speed: 0, jump: 2, coin: 0 } },
  { id: "yuki", name: "ゆき結晶", desc: "雪の結晶が光る", price: 30000,
    stats: { speed: 3, jump: 0, coin: 0 } },
  { id: "niji", name: "にじ色リボン", desc: "虹色の軌跡", price: 600000,
    stats: { speed: 5, jump: 2, coin: 0 } },
  { id: "honoo", name: "ほのお", desc: "炎をまとって駆ける", price: 1200000,
    stats: { speed: 7, jump: 0, coin: 0 } },
  { id: "aurora", name: "オーロラ", desc: "極光のカーテン", price: 9000000,
    stats: { speed: 5, jump: 3, coin: 8 } },
  { id: "onpu", name: "おんぷ", desc: "音符が跳ねる", price: 45000,
    stats: { speed: 2, jump: 0, coin: 4 } },
  { id: "awa", name: "あわ", desc: "しゃぼん玉が浮かぶ", price: 150000,
    stats: { speed: 0, jump: 4, coin: 0 } },
  { id: "kaminari", name: "かみなり", desc: "稲妻が走る", price: 3000000,
    stats: { speed: 9, jump: 0, coin: 2 } },
  // the secret item: only appears in the shop once every
  // stage is cleared, everything else is bought, and the
  // major achievements are done (see secretProgress)
  { id: "crownlight", name: "星冠の残光", desc: "大聖堂を制した者だけの軌跡",
    price: 777777777, stats: { speed: 6, jump: 6, coin: 25 }, secret: true },
];
export const effectById = (id: string): EffectDef =>
  EFFECTS.find((e) => e.id === id) ?? (EFFECTS[0] as EffectDef);

// ---------- wardrobe: hats & outfits ----------
// Dressing-up pieces bought with coins (settings, or the
// mirror in the gathering hall), worn over any skin, and
// tradable on the exchange board. Each carries a small
// physical skill like the rest of the gear; the jump bonus
// still shares the one cap, so no hat ever leaps a gate.
export interface WardrobeDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  main: string;
  accent: string;
  stats: GearStats;
}
export const HATS: WardrobeDef[] = [
  { id: "none", name: "なし", desc: "耳をそのまま見せる", price: 0,
    main: "#90a4ae", accent: "#eceff1", stats: { speed: 0, jump: 0, coin: 0 } },
  { id: "cap", name: "星のキャップ", desc: "つばに星の刺繍", price: 1200,
    main: "#e53935", accent: "#ffd93b", stats: { speed: 2, jump: 0, coin: 0 } },
  { id: "straw", name: "麦わら帽子", desc: "夏の原っぱの香り", price: 3000,
    main: "#f2d38a", accent: "#e53935", stats: { speed: 0, jump: 0, coin: 3 } },
  { id: "ribbon", name: "大きなリボン", desc: "耳の横で揺れる", price: 6000,
    main: "#f48fb1", accent: "#e53935", stats: { speed: 0, jump: 2, coin: 0 } },
  { id: "hood", name: "旅人のフード", desc: "風をよける深い色", price: 15000,
    main: "#37474f", accent: "#ffd93b", stats: { speed: 3, jump: 0, coin: 2 } },
  { id: "wizard", name: "星読みの三角帽", desc: "先が星に触れそう", price: 60000,
    main: "#5e35b1", accent: "#ffd93b", stats: { speed: 0, jump: 3, coin: 5 } },
  { id: "helmet", name: "騎士のかぶと", desc: "羽根飾りつきの銀", price: 180000,
    main: "#b0bec5", accent: "#e53935", stats: { speed: 2, jump: 0, coin: 6 } },
  { id: "pirate", name: "船長の帽子", desc: "海の向こうの宝の地図", price: 450000,
    main: "#263238", accent: "#ffd93b", stats: { speed: 4, jump: 0, coin: 8 } },
  { id: "flower", name: "花冠", desc: "摘みたての花を編んだ", price: 900000,
    main: "#f8bbd0", accent: "#fff176", stats: { speed: 0, jump: 4, coin: 8 } },
  { id: "crownmini", name: "小さな王冠", desc: "星冠の弟分", price: 5000000,
    main: "#ffd93b", accent: "#e53935", stats: { speed: 3, jump: 3, coin: 14 } },
  { id: "halo", name: "星屑の輪", desc: "頭の上で静かに回る", price: 30000000,
    main: "#fff3c4", accent: "#ce93d8", stats: { speed: 5, jump: 5, coin: 20 } },
];
export const hatById = (id: string): WardrobeDef =>
  HATS.find((h) => h.id === id) ?? (HATS[0] as WardrobeDef);
export const OUTFITS: WardrobeDef[] = [
  { id: "none", name: "なし", desc: "マフラーだけの身軽さ", price: 0,
    main: "#90a4ae", accent: "#eceff1", stats: { speed: 0, jump: 0, coin: 0 } },
  { id: "vest", name: "探検ベスト", desc: "ポケットに星屑", price: 2000,
    main: "#8d6e63", accent: "#ffd93b", stats: { speed: 2, jump: 0, coin: 1 } },
  { id: "cape", name: "緋のマント", desc: "走るたびに翻る", price: 8000,
    main: "#c62828", accent: "#ffd93b", stats: { speed: 4, jump: 0, coin: 0 } },
  { id: "robe", name: "星読みのローブ", desc: "裾に星座の刺繍", price: 25000,
    main: "#3949ab", accent: "#fff176", stats: { speed: 0, jump: 2, coin: 5 } },
  { id: "dress", name: "桜のワンピース", desc: "花びらみたいな裾", price: 70000,
    main: "#f8bbd0", accent: "#ffffff", stats: { speed: 0, jump: 4, coin: 4 } },
  { id: "armor", name: "銀の鎧", desc: "決闘場でも映える", price: 220000,
    main: "#b0bec5", accent: "#37474f", stats: { speed: 2, jump: 0, coin: 8 } },
  { id: "ninja", name: "影の装束", desc: "音もなく駆ける", price: 800000,
    main: "#263238", accent: "#e53935", stats: { speed: 7, jump: 2, coin: 0 } },
  { id: "suit", name: "商人の燕尾服", desc: "取引所の顔役", price: 2000000,
    main: "#1d2b45", accent: "#ffd93b", stats: { speed: 0, jump: 0, coin: 16 } },
  { id: "royal", name: "星冠の式服", desc: "大聖堂の正装", price: 12000000,
    main: "#6a1b9a", accent: "#ffd93b", stats: { speed: 4, jump: 4, coin: 18 } },
];
export const outfitById = (id: string): WardrobeDef =>
  OUTFITS.find((o) => o.id === id) ?? (OUTFITS[0] as WardrobeDef);

// ---------- エモート (greeting choreography) ----------
// 15 skins × 11 pets = 165 emotes, and no two of them move
// alike. An emote is a four-figure routine, about three
// seconds long: the first figure is the character's own
// signature (the panda ground-rolls, the penguin waddles
// there and back, the owl pendulums in a hover, the wolf
// rears up and leaps), and the next three figures are dealt
// from a twenty-figure library by the exact skin+pet pair,
// so changing either partner changes the whole routine —
// where the body travels, how it rotates, how high it
// jumps, which limb pose it wears. The pet dances its own
// formation around the fox (the chick orbits its head, the
// kitten weaves a figure-eight at its feet, the whale arcs
// overhead, the turtle crawls a slow circle it hops over)
// and is coupled to the fox's figure — mirroring it,
// countering it, riding it — by a per-pet rule, so the
// pair's relative motion is as distinct as either half.
// Every figure starts and ends at the origin, so figures
// chain without a pop. emoteChoreography is a pure
// function of (skin, pet, progress): the local fox, its
// pet and every remote fox online all read the same
// routine from it, and the whole 165 can be checked for
// duplicates by sampling it (see the layout/emote audit
// notes in DATA-PLAN.md).
export type EmotePose =
  | "idle" | "run" | "skid" | "jump" | "fall" | "double"
  | "triple" | "dash" | "glide" | "land" | "crouch";

export interface EmoteBody {
  dx: number; // px from the fox's centre, facing-relative
  dy: number; // px, up is negative
  rot: number; // radians, facing-relative
  sx: number;
  sy: number;
  pose: EmotePose;
  flip: boolean; // sprite faces the other way this frame
}
export interface EmotePetFrame {
  visible: boolean;
  dx: number; // px from the fox's centre, facing-relative
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  facing: 1 | -1; // relative to the fox's facing
}
export interface EmoteFrame {
  segment: number; // 0..3, which figure is playing
  figure: number; // figure id of the current segment
  player: EmoteBody;
  pet: EmotePetFrame;
}

const EMOTE_SKIN: Record<string, string> = {
  akagitsune: "二回転バックフリップ",
  yukigistune: "雪面カービング",
  midorineko: "とびかかり前転",
  sakurausagi: "三段うさぎ跳び",
  yorugitsune: "月夜の逆さ浮遊",
  hoshipanda: "ころころ大回転",
  kuroneko: "影ふみジグザグ",
  kingitsune: "黄金ワルツ",
  tanuki: "ぽんぽこ腹太鼓ステップ",
  risu: "くるくる螺旋のぼり",
  shika: "跳ねて角のおじぎ",
  pengin: "よちよち往復ステップ",
  fukurou: "首かしげ振り子ホバー",
  ookami: "遠吠えリープ",
  racerfox: "チェッカーフラッグ・スピン",
  gigagame: "甲羅ドンドン大地踏み",
  kuma: "森の力自慢ステップ", hayabusa: "急降下ターン", kirin: "星空おじぎ",
  zou: "鼻シャワー行進", same: "海面ジャンプ回転", uma: "たてがみ疾走ステップ",
};
const EMOTE_PET: Record<string, string> = {
  none: "ひとりで四つの型",
  hiyoko: "頭のまわりを三周",
  yukiusagi: "向かいでシーソー跳び",
  koneko: "足もと八の字じゃれ",
  dragon: "頭上で宙返り二周",
  kujira: "頭上を大きく泳ぐ",
  kintori: "大回りして頭に着地",
  mimizuku: "向かい合って首かしげ",
  kurage: "横で浮き沈みエレベーター",
  kame: "足もとをのんびり一周",
};
const EMOTE_FX: Record<string, [string, string]> = {
  akagitsune: ["star", "#ffb74d"],
  yukigistune: ["snow", "#b3e5fc"],
  midorineko: ["petal", "#7fd8be"],
  sakurausagi: ["petal", "#f8bbd0"],
  yorugitsune: ["star", "#9fa8da"],
  hoshipanda: ["circle", "#ce93d8"],
  kuroneko: ["star", "#90caf9"],
  kingitsune: ["star", "#ffd93b"],
  tanuki: ["petal", "#a5d6a7"],
  risu: ["note", "#ffcc80"],
  shika: ["aurora", "#b39ddb"],
  pengin: ["bubble", "#81d4fa"],
  fukurou: ["feather", "#d7ccc8"],
  ookami: ["bolt", "#90caf9"],
  racerfox: ["star", "#ef5350"],
  gigagame: ["circle", "#ffb300"],
  kuma: ["petal", "#a5d6a7"], hayabusa: ["bolt", "#90caf9"], kirin: ["star", "#ffd93b"],
  zou: ["bubble", "#bbdefb"], same: ["bubble", "#81d4fa"], uma: ["note", "#ffcc80"],
};
// each character's signature sparkle: the shape and colour
// its high-tier motion flair is drawn in, so a dear skin
// does not just move more — it moves as itself
export const skinFlairOf = (skinId: string): [string, string] =>
  EMOTE_FX[skinId] ?? ["star", "#ffd93b"];

// Each character dances in its own grammar — tempo, the
// shape of its path across the floor, how it leaves the
// ground, how it turns, how it squashes on the beat, and
// the flourish it finishes with. The pet's formation is
// warped by the same tempo and phase, and the pair's seed
// mirrors, stretches and re-times the whole routine, so
// no two of the 165 are the same dance with a new label:
// they differ in trajectory, rhythm and silhouette, which
// the sampling audit measures directly.
interface DanceGrammar {
  beats: number; // rhythmic cycles across the routine
  path: "still" | "sway" | "circle" | "zigzag" | "outback" | "eight";
  pathAmp: number;
  hop: number; // px of lift at full envelope
  hopMode: "beats" | "levitate" | "roll" | "hops3";
  turn: "none" | "tilt" | "backflip" | "yaw" | "bow" | "roll";
  squash: number; // 0..0.35 beat squash depth
  finale: "leap" | "spin" | "bow" | "spread" | "crouch";
  pose: EmotePose;
}
const DANCE: Record<string, DanceGrammar> = {
  // 赤狐: high backflips on the spot, fast beat
  akagitsune: { beats: 4, path: "sway", pathAmp: 16, hop: 88, hopMode: "beats", turn: "backflip", squash: 0.12, finale: "leap", pose: "double" },
  // 雪狐: low carving circles, barely leaves the snow
  yukigistune: { beats: 2, path: "circle", pathAmp: 66, hop: 10, hopMode: "roll", turn: "tilt", squash: 0.2, finale: "bow", pose: "skid" },
  // 緑猫: pounce out and back, zigzag, quick
  midorineko: { beats: 5, path: "zigzag", pathAmp: 62, hop: 44, hopMode: "beats", turn: "tilt", squash: 0.26, finale: "leap", pose: "dash" },
  // 桜兎: three growing hops, tall and springy
  sakurausagi: { beats: 3, path: "outback", pathAmp: 40, hop: 84, hopMode: "hops3", turn: "none", squash: 0.3, finale: "spread", pose: "jump" },
  // 夜狐: slow levitation, upside down, dreamy
  yorugitsune: { beats: 1, path: "sway", pathAmp: 30, hop: 64, hopMode: "levitate", turn: "backflip", squash: 0.06, finale: "spread", pose: "glide" },
  // 星熊猫: rolling ball, travels far, deep squash
  hoshipanda: { beats: 2, path: "outback", pathAmp: 78, hop: 8, hopMode: "roll", turn: "roll", squash: 0.3, finale: "crouch", pose: "land" },
  // 黒猫: shadow-step zigzag, low and sharp
  kuroneko: { beats: 6, path: "zigzag", pathAmp: 58, hop: 18, hopMode: "beats", turn: "tilt", squash: 0.16, finale: "spin", pose: "dash" },
  // 金狐: waltz circle, turning, graceful lift
  kingitsune: { beats: 2, path: "circle", pathAmp: 52, hop: 40, hopMode: "levitate", turn: "yaw", squash: 0.1, finale: "bow", pose: "glide" },
  // 狸: belly-drum stomps in place, heaviest squash
  tanuki: { beats: 4, path: "still", pathAmp: 10, hop: 12, hopMode: "beats", turn: "tilt", squash: 0.35, finale: "crouch", pose: "land" },
  // 栗鼠: spiral figure-eight flight, fastest
  risu: { beats: 6, path: "eight", pathAmp: 48, hop: 66, hopMode: "levitate", turn: "tilt", squash: 0.12, finale: "spin", pose: "triple" },
  // 鹿: prance and deep bow, stately tempo
  shika: { beats: 2, path: "outback", pathAmp: 34, hop: 30, hopMode: "hops3", turn: "bow", squash: 0.14, finale: "bow", pose: "jump" },
  // ペンギン: waddle out and back, rocking side to side
  pengin: { beats: 3, path: "outback", pathAmp: 64, hop: 6, hopMode: "roll", turn: "tilt", squash: 0.22, finale: "crouch", pose: "run" },
  // 梟: pendulum hover, wide sway, slow
  fukurou: { beats: 2, path: "sway", pathAmp: 58, hop: 54, hopMode: "levitate", turn: "tilt", squash: 0.08, finale: "spread", pose: "glide" },
  // 狼: rear up, then a long leaping arc
  ookami: { beats: 2, path: "outback", pathAmp: 76, hop: 62, hopMode: "hops3", turn: "bow", squash: 0.18, finale: "leap", pose: "dash" },
  // レーサー狐: quick victory spin, travelling
  racerfox: { beats: 4, path: "circle", pathAmp: 56, hop: 36, hopMode: "beats", turn: "yaw", squash: 0.16, finale: "spread", pose: "dash" },
  // ギガガメ王: slow earth-shaking stomps, deep squash
  gigagame: { beats: 2, path: "still", pathAmp: 8, hop: 10, hopMode: "beats", turn: "tilt", squash: 0.32, finale: "crouch", pose: "land" },
  kuma: { beats: 2, path: "sway", pathAmp: 22, hop: 16, hopMode: "beats", turn: "tilt", squash: 0.3, finale: "spread", pose: "land" },
  hayabusa: { beats: 5, path: "zigzag", pathAmp: 60, hop: 52, hopMode: "beats", turn: "yaw", squash: 0.12, finale: "leap", pose: "dash" },
  kirin: { beats: 2, path: "sway", pathAmp: 26, hop: 24, hopMode: "beats", turn: "bow", squash: 0.14, finale: "bow", pose: "jump" },
  zou: { beats: 2, path: "outback", pathAmp: 44, hop: 8, hopMode: "beats", turn: "tilt", squash: 0.3, finale: "crouch", pose: "run" },
  same: { beats: 3, path: "circle", pathAmp: 54, hop: 46, hopMode: "roll", turn: "yaw", squash: 0.16, finale: "leap", pose: "dash" },
  uma: { beats: 4, path: "outback", pathAmp: 72, hop: 40, hopMode: "beats", turn: "tilt", squash: 0.18, finale: "leap", pose: "run" },
};

export interface EmoteDef {
  name: string;
  seed: number; // 0..139, unique per skin+pet pair
  duration: number; // seconds the routine plays
  figures: number[]; // act markers, kept for the beat bursts
  fxShape: string;
  fxColor: string;
}

export function emoteFor(skinId: string, petId: string): EmoteDef {
  const si = Math.max(0, SKINS.findIndex((x) => x.id === skinId));
  const pi = Math.max(0, PETS.findIndex((x) => x.id === petId));
  const seed = si * PETS.length + pi;
  const skin = skinById(skinId);
  const pet = petById(petId);
  const motion = EMOTE_SKIN[skin.id] ?? "二回転バックフリップ";
  const answer = EMOTE_PET[pet.id] ?? "ぴょん跳ね";
  const [fxShape, fxColor] = EMOTE_FX[skin.id] ?? ["star", "#ffd93b"];
  return {
    name: pet.id === "none"
      ? `${skin.name}の${motion}`
      : `${skin.name}と${pet.name}の${motion}・${answer}`,
    seed,
    duration: 3.0 + (seed % 4) * 0.2,
    figures: [si, pi, seed % 20, (si + pi) % 20],
    fxShape,
    fxColor,
  };
}

// The held weapon changes the dance: a blade cuts quick
// arcs, a heavy weapon swings slow and wide, a spear
// thrusts, a gun steps and points, a blaster hops, a
// staff or bow floats. Action only — no words, no hearts.
export type WeaponEmoteClass =
  "blade" | "heavy" | "spear" | "gun" | "blast" | "magic";
export function weaponEmoteClass(def: WeaponDef): WeaponEmoteClass {
  if (def.id === "nagayari") return "spear";
  if (["ootsuchi", "ryuurin", "oougama"].includes(def.id)) return "heavy";
  if (isMelee(def)) return "blade";
  if (["starbow", "flamestaff", "icespear", "fubuki", "tokidokei"]
    .includes(def.id)) return "magic";
  return def.splash > 0 ? "blast" : "gun";
}
// weapon angle during the emote, facing-relative radians
export function weaponEmoteAngle(def: WeaponDef, u: number): number {
  const t = clamp01(u);
  switch (weaponEmoteClass(def)) {
    case "blade": return -1.9 + 3.4 * bump((t * 3) % 1);
    case "heavy": return -2.4 + 3.8 * easeIO(seg(t, 0.08, 0.92));
    case "spear": return -0.25 + 0.5 * Math.sin(TAU * 2 * t);
    case "gun": return -0.7 + 0.9 * Math.abs(Math.sin(Math.PI * 4 * t));
    case "blast": return -1.2 + 1.6 * bump((t * 2) % 1);
    case "magic": return -1.5 + 1.1 * Math.sin(TAU * t);
  }
}

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (v: number, a: number, b: number) =>
  clamp01((v - a) / (b - a));
const bump = (v: number) => Math.sin(Math.PI * clamp01(v));
const easeIO = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
function keys(v: number, stops: number[]): number {
  const n = stops.length - 1;
  const at = clamp01(v) * n;
  const i = Math.min(n - 1, Math.floor(at));
  const a = stops[i] as number;
  const b = stops[i + 1] as number;
  return a + (b - a) * easeIO(at - i);
}

// The pet's own formation around the fox, before coupling.
// u runs over the whole routine; the caller warps u by the
// character's tempo and the pair's phase, so the same pet
// dances differently beside every character.
function emotePetFormation(petId: string, u: number): EmotePetFrame {
  const b = bump(u);
  const base: EmotePetFrame = {
    visible: true, dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, facing: 1,
  };
  switch (petId) {
    case "none":
      return { ...base, visible: false };
    case "hiyoko": {
      const a = TAU * 3 * u;
      return { ...base, dx: 48 * Math.cos(a),
        dy: -60 + 22 * Math.sin(a), rot: 0.32 * Math.sin(a),
        sy: 1 + 0.16 * Math.sin(TAU * 6 * u),
        facing: Math.sin(a) > 0 ? -1 : 1 };
    }
    case "yukiusagi":
      return { ...base,
        dx: -66 + 132 * easeIO(seg(u, 0.72, 0.96)),
        dy: -66 * Math.abs(Math.sin(Math.PI * 3 * u)),
        rot: 0.3 * Math.cos(Math.PI * 3 * u),
        sx: 0.92, sy: 1.14, facing: u > 0.72 ? 1 : -1 };
    case "koneko": {
      const a = TAU * 2 * u;
      return { ...base, dx: 68 * Math.sin(a),
        dy: 17 + 15 * Math.sin(2 * a),
        rot: 0.42 * Math.cos(a),
        facing: Math.cos(a) >= 0 ? 1 : -1 };
    }
    case "dragon": {
      const a = TAU * 2 * u;
      return { ...base, dx: 60 * Math.sin(a),
        dy: -76 + 36 * (1 - Math.cos(a)) / 2,
        rot: TAU * u, facing: Math.cos(a) >= 0 ? 1 : -1 };
    }
    case "kujira":
      return { ...base, dx: -86 * Math.cos(TAU * u),
        dy: -34 - 54 * Math.abs(Math.sin(Math.PI * u)),
        rot: 0.52 * Math.sin(TAU * u), sx: 1.28, sy: 1.12,
        facing: Math.sin(TAU * u) >= 0 ? 1 : -1 };
    case "kintori": {
      const a = TAU * 1.5 * u;
      const land = easeIO(seg(u, 0.8, 0.97));
      return { ...base,
        dx: 80 * Math.cos(a) * (1 - land),
        dy: (-44 + 40 * Math.sin(a)) * (1 - land) - 66 * land,
        rot: 0.4 * Math.cos(a) * (1 - land),
        facing: Math.sin(a) > 0 ? -1 : 1 };
    }
    case "mimizuku":
      return { ...base, dx: 64,
        dy: -36 + 17 * Math.sin(TAU * 2 * u),
        rot: -0.48 * Math.sin(TAU * u), facing: -1 };
    case "kurage":
      return { ...base, dx: -60, dy: -74 * Math.pow(b, 0.8),
        rot: 0.14 * Math.sin(TAU * 2 * u),
        sx: 1 - 0.18 * Math.sin(TAU * 3 * u),
        sy: 1 + 0.26 * Math.sin(TAU * 3 * u), facing: 1 };
    default: {
      const a = TAU * u;
      return { ...base, dx: 74 * Math.sin(a),
        dy: 20 - 11 * Math.cos(a), rot: 0.16 * Math.sin(a),
        sx: 1.12, sy: 0.94, facing: Math.cos(a) >= 0 ? 1 : -1 };
    }
  }
}

const EMOTE_COUPLING: Record<string, [number, number]> = {
  hiyoko: [0.3, 0.5], yukiusagi: [-0.6, -0.45],
  koneko: [0.8, 0], dragon: [-0.4, 0.3],
  kujira: [0.2, -0.2], kintori: [-0.7, 0.6],
  mimizuku: [0.5, 0.8], kurage: [0, 0.9], kame: [-0.3, 0],
};

// The whole routine at progress u (0..1). Three acts: a
// quiet intro at half size, the grammar at full stretch,
// and the character's finale flourish. Pure — same inputs,
// same frame, on every screen that draws the pair.
export function emoteChoreography(
  skinId: string, petId: string, u: number, weaponId = "",
): EmoteFrame {
  const def = emoteFor(skinId, petId);
  const g = DANCE[skinId] ?? (DANCE.akagitsune as DanceGrammar);
  const t = clamp01(u);
  const segment = Math.min(3, Math.floor(t * 4));
  // pair variation: mirror, amplitude, tempo, phase — the
  // same character beside a different pet is a visibly
  // different dance, not the same one re-labelled
  const seed = def.seed;
  const mirror = seed % 2 === 0 ? 1 : -1;
  const amp = 0.85 + ((seed * 37) % 40) / 100; // 0.85..1.24
  const tempo = g.beats * (0.88 + ((seed * 53) % 25) / 100);
  const phase = ((seed * 29) % 100) / 100;
  const env = Math.min(1, seg(t, 0, 0.16) * 1.6) *
    (1 - seg(t, 0.92, 1)) * (0.55 + 0.45 * seg(t, 0.1, 0.35));
  const beat = t * tempo + phase;
  const beatFrac = beat - Math.floor(beat);
  // path across the floor
  let dx = 0;
  let pathDy = 0;
  let flip = false;
  switch (g.path) {
    case "still":
      dx = g.pathAmp * Math.sin(TAU * beat);
      break;
    case "sway":
      dx = g.pathAmp * Math.sin(TAU * t * Math.max(1, tempo / 2) + phase * TAU);
      break;
    case "circle": {
      const a = TAU * t * Math.max(1, Math.round(tempo / 2)) + phase * TAU;
      dx = g.pathAmp * Math.sin(a);
      pathDy = -g.pathAmp * 0.42 * (1 - Math.cos(a)) / 2;
      flip = Math.cos(a) < 0;
      break;
    }
    case "zigzag":
      dx = g.pathAmp * keys((t * tempo / 2 + phase) % 1,
        [0, -1, 1, -0.55, 0.55, 0]);
      flip = Math.cos(TAU * beat) < 0;
      break;
    case "outback":
      dx = g.pathAmp * bump(seg(t, 0.04, 0.96));
      flip = t > 0.52 && t < 0.94;
      break;
    case "eight": {
      const a = TAU * t * 2 + phase * TAU;
      dx = g.pathAmp * Math.sin(a);
      pathDy = -g.hop * 0.5 * Math.sin(a) * Math.cos(a);
      flip = Math.cos(a) < 0;
      break;
    }
  }
  // lift
  let dy = pathDy;
  if (g.hopMode === "beats") {
    dy -= g.hop * bump(beatFrac) * env;
  } else if (g.hopMode === "levitate") {
    dy -= g.hop * Math.pow(bump(t), 0.7) *
      (0.82 + 0.18 * Math.sin(TAU * beat));
  } else if (g.hopMode === "roll") {
    dy += 6 * env - g.hop * Math.abs(Math.sin(Math.PI * beat)) * env;
  } else {
    const hopIdx = Math.min(2, Math.floor(t * 3));
    const lv = t * 3 - hopIdx;
    const heights = [0.3, 0.62, 1];
    dy -= g.hop * (heights[hopIdx] as number) * bump(lv) * env;
  }
  // turn
  let rot = 0;
  let sx = 1;
  if (g.turn === "tilt") rot = 0.5 * Math.sin(TAU * beat) * env;
  else if (g.turn === "backflip")
    rot = -TAU * Math.max(1, Math.round(tempo / 2)) * easeIO(t) * env;
  else if (g.turn === "yaw") {
    sx = Math.cos(TAU * tempo * t + phase * TAU);
    rot = 0.16 * Math.sin(TAU * beat) * env;
  } else if (g.turn === "bow")
    rot = keys(t, [0, -0.5, 0.75, -0.35, 0.9, 0]) * env;
  else if (g.turn === "roll") rot = (dx * amp) / 16;
  // beat squash
  const squashWave = Math.abs(Math.cos(Math.PI * beat));
  const sy = 1 - g.squash * squashWave * env +
    (dy < -30 ? 0.1 * env : 0);
  sx *= 1 + g.squash * 0.8 * squashWave * env;
  // finale flourish, last quarter
  const fin = seg(t, 0.74, 1);
  const finBump = bump(fin);
  if (fin > 0) {
    if (g.finale === "leap") dy -= 72 * finBump;
    else if (g.finale === "spin") rot += TAU * easeIO(fin);
    else if (g.finale === "bow") rot += 0.95 * finBump;
    else if (g.finale === "spread") {
      dy -= 46 * Math.pow(finBump, 0.6);
      sx *= 1 + 0.34 * finBump;
    } else {
      dy += 10 * finBump;
      sx *= 1 + 0.26 * finBump;
    }
  }
  const player: EmoteBody = {
    dx: mirror * dx * amp * env,
    dy: dy * amp,
    rot: mirror * rot,
    sx: Math.max(0.24, sx) * (mirror < 0 ? 1 : 1),
    sy,
    pose: dy < -34 ? (g.pose === "land" || g.pose === "run" ? "jump" : g.pose)
      : g.pose,
    flip,
  };
  // the held weapon re-choreographs the body around it
  if (weaponId) {
    const wdef = weaponById(weaponId);
    const wc = weaponEmoteClass(wdef);
    const wEnv = bump(t);
    if (wc === "blade") {
      player.rot += Math.sin(TAU * 3 * t) * 0.34 * wEnv;
      player.dy -= Math.abs(Math.sin(Math.PI * 3 * t)) * 20 * wEnv;
      player.pose = segment % 2 === 0 ? "dash" : "jump";
    } else if (wc === "heavy") {
      player.rot += keys(t, [0, -0.55, 0.7, -0.4, 0.55, 0]) * wEnv;
      player.dx += Math.sin(TAU * t) * 26 * wEnv;
      player.sy *= 1 - 0.1 * Math.abs(Math.sin(Math.PI * 2 * t)) * wEnv;
      player.pose = "land";
    } else if (wc === "spear") {
      player.dx += bump(seg(t, 0.05, 0.95)) * 44 * wEnv;
      player.dy -= 26 * wEnv;
      player.rot += 0.18 * Math.sin(TAU * 2 * t) * wEnv;
      player.pose = "dash";
    } else if (wc === "gun") {
      player.dx += Math.sin(TAU * 4 * t) * 18 * wEnv;
      player.dy -= Math.abs(Math.sin(Math.PI * 4 * t)) * 14 * wEnv;
      player.rot += 0.22 * Math.sin(TAU * 4 * t) * wEnv;
      player.pose = "run";
    } else if (wc === "blast") {
      player.dy -= Math.abs(Math.sin(Math.PI * 2 * t)) * 42 * wEnv;
      player.rot += TAU * easeIO(seg(t, 0.55, 0.95)) * wEnv;
      player.pose = "jump";
    } else {
      player.dy -= 38 * wEnv;
      player.rot += 0.3 * Math.sin(TAU * t) * wEnv;
      player.sx *= 1 + 0.12 * wEnv;
      player.pose = "glide";
    }
  }
  // the pet dances to the character's tempo, phase-shifted
  // by the pair, so its formation is re-timed per partner
  const petU = clamp01(
    0.5 + (t - 0.5) * (0.8 + tempo / 14) + (phase - 0.5) * 0.14,
  );
  const pet = emotePetFormation(petId, petU);
  if (pet.visible) {
    const [cx, cy] = EMOTE_COUPLING[petId] ?? [0, 0];
    pet.dx = mirror * (pet.dx * amp + player.dx * cx / Math.max(0.5, amp));
    pet.dy = pet.dy * amp + player.dy * cy;
    pet.sx *= 1 + 0.1 * Math.sin(TAU * beat);
    pet.sy *= 1 - 0.08 * Math.sin(TAU * beat);
    player.dx += pet.dx * 0.05 * bump(t);
    player.rot += (pet.dx > 0 ? 1 : -1) * 0.04 * bump(t);
  }
  return { segment, figure: def.figures[segment] as number, player, pet };
}

// ---------- しゃがみとなれ合い ----------
// Holding ↓ on solid ground crouches; keeping it held lets
// the pair settle into each other in stages — the pet comes
// over, snuggles in, plays, then sleeps beside the fox.
// This is deliberately not the emote: no airborne figures,
// everything stays low and close, and time (not a button)
// drives it. Like the emote it is a pure function of
// (skin, pet, crouch seconds), so the local pair and every
// remote fox online replay the same 165 routines, and the
// whole set can be sampled for duplicates. With no pet the
// fox stretches, digs, looks around and finally sleeps —
// still a different routine for every character.
export const BOND_STAGE_AT = [0, 1.5, 3.5, 6, 10];
export const bondStageAt = (t: number) =>
  t >= 10 ? 4 : t >= 6 ? 3 : t >= 3.5 ? 2 : t >= 1.5 ? 1 : 0;
export interface BondFrame {
  stage: number; // 0 crouch .. 4 asleep together
  player: EmoteBody;
  pet: EmotePetFrame;
}
// each character's way of being low: a gesture only it does
function bondGesture(si: number, t: number, amp: number): EmoteBody {
  const base: EmoteBody = {
    dx: 0, dy: 8, rot: 0, sx: 1.1, sy: 0.82, pose: "crouch",
    flip: false,
  };
  const s2 = Math.sin(t * 4.3);
  switch (si % 14) {
    case 0: // paw taps the ground, inviting, tail swishing
      return { ...base, dx: 9 * Math.sin(t * 3.4) * amp,
        dy: 8 - Math.abs(Math.cos(t * 3.4)) * 5 * amp,
        rot: 0.24 * Math.sin(t * 3.4) * amp };
    case 1: // slow head-tilt sway, snow-fox calm
      return { ...base, dx: 6 * Math.sin(t * 1.3) * amp,
        rot: 0.26 * Math.sin(t * 1.3) * amp, sy: 0.86 };
    case 2: // pounce wiggle, rear up, ready to spring
      return { ...base, dx: 11 * Math.sin(t * 6.1) * amp,
        dy: 10 - Math.abs(Math.sin(t * 6.1)) * 5 * amp,
        rot: -0.18 + 0.12 * s2 * amp, sy: 0.78 };
    case 3: // ear-flop hops, drifting side to side
      return { ...base, dx: 12 * Math.sin(t * 1.3) * amp,
        dy: 8 - Math.abs(Math.sin(t * 2.6)) * 15 * amp,
        sy: 0.82 + Math.abs(Math.cos(t * 2.6)) * -0.14 * amp,
        sx: 1.1 + Math.abs(Math.cos(t * 2.6)) * 0.12 * amp };
    case 4: // drowsy levitating bob, half asleep already
      return { ...base, dy: 4 + Math.sin(t * 1.1) * 7 * amp,
        rot: -0.16 + 0.08 * Math.sin(t * 0.9) * amp, sy: 0.9 };
    case 5: // rolls shoulder to shoulder
      return { ...base, dx: 15 * Math.sin(t * 1.7) * amp,
        rot: 0.52 * Math.sin(t * 1.7) * amp, sy: 0.8 };
    case 6: // shadow darts: quick low zigzags
      return { ...base,
        dx: keys((t * 0.55) % 1, [0, -20, 18, -10, 0]) * amp,
        dy: 9 - Math.abs(Math.sin(t * 5.2)) * 6 * amp,
        rot: 0.2 * s2 * amp, sx: 1.18, sy: 0.76 };
    case 7: // waltz sway, grand even crouched
      return { ...base, dx: 17 * Math.sin(t * 1.9) * amp,
        dy: 8 - Math.abs(Math.cos(t * 1.9)) * 6 * amp,
        rot: 0.22 * Math.cos(t * 1.9) * amp };
    case 8: // belly pats, squash on the beat
      return { ...base, dx: 7 * Math.sin(t * 3.8) * amp,
        sy: 0.82 - Math.abs(Math.cos(t * 3.8)) * 0.16 * amp,
        sx: 1.1 + Math.abs(Math.cos(t * 3.8)) * 0.18 * amp };
    case 9: // spiral bobbing, nose tracing circles
      return { ...base, dx: 13 * Math.sin(t * 3.1) * amp,
        dy: 8 - Math.abs(Math.cos(t * 3.1)) * 11 * amp,
        rot: 0.3 * Math.sin(t * 3.1) * amp };
    case 10: // bowing nods, antlers dipping
      return { ...base,
        dy: 8 + bump((t * 0.42) % 1) * 7 * amp,
        rot: 0.48 * bump((t * 0.42) % 1) * amp, sy: 0.84 };
    case 11: // waddling in a small circle
      return { ...base, dx: 19 * Math.sin(t * 2.4) * amp,
        dy: 9 - Math.abs(Math.sin(t * 4.8)) * 4 * amp,
        rot: 0.34 * Math.sin(t * 4.8) * amp };
    case 12: // pendulum head, owl-wise
      return { ...base, dx: 11 * Math.sin(t * 1.6) * amp,
        rot: 0.44 * Math.sin(t * 1.6) * amp, sy: 0.88 };
    default: // leans back, soft howl posture
      return { ...base, dy: 8 - bump((t * 0.3) % 1) * 9 * amp,
        rot: -0.42 * bump((t * 0.3) % 1) * amp, sy: 0.9 };
  }
}
// where the pet settles at each stage, and how it moves
// there: come over, snuggle, play, sleep
const BOND_ANCHOR: [number, number][] = [
  [-56, -4], [46, 8], [31, 12], [40, 4], [27, 14],
];
function bondPet(petId: string, t: number, stage: number): EmotePetFrame {
  const none: EmotePetFrame = {
    visible: false, dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, facing: 1,
  };
  if (petId === "none") return none;
  // ease between stage anchors over the first second of
  // each stage so the pet visibly comes closer over time
  const at = BOND_STAGE_AT[stage] as number;
  const blend = stage === 0 ? 1 : easeIO(seg(t, at, at + 1.1));
  const a0 = BOND_ANCHOR[Math.max(0, stage - 1)] as [number, number];
  const a1 = BOND_ANCHOR[stage] as [number, number];
  let dx = a0[0] + (a1[0] - a0[0]) * blend;
  let dy = a0[1] + (a1[1] - a0[1]) * blend;
  let rot = 0, sx = 1, sy = 1;
  let facing: 1 | -1 = stage === 0 ? 1 : -1; // turns to the fox
  const play = stage === 3 ? 1 : stage === 2 ? 0.55 : stage === 4 ? 0.12 : 0.3;
  switch (petId) {
    case "hiyoko": // hops a little ring around the fox
      dx += Math.sin(t * 2.8) * 20 * play;
      dy += -Math.abs(Math.sin(t * 5.6)) * 15 * play + 6;
      rot = 0.14 * Math.sin(t * 5.6) * play;
      facing = Math.cos(t * 2.8) >= 0 ? 1 : -1;
      break;
    case "yukiusagi": // seesaw bounds, ears flying
      dx += Math.sin(t * 2.2) * 24 * play;
      dy += -Math.abs(Math.sin(t * 4.4)) * 24 * play + 4;
      rot = 0.2 * Math.cos(t * 4.4) * play;
      sy = 1 - Math.abs(Math.cos(t * 4.4)) * 0.18 * play;
      break;
    case "koneko": // figure-eight around the paws
      dx += Math.sin(t * 3.3) * 24 * play;
      dy += Math.sin(t * 6.6) * 8 * play + 8;
      rot = 0.24 * Math.sin(t * 3.3) * play;
      facing = Math.cos(t * 3.3) >= 0 ? 1 : -1;
      break;
    case "dragon": // slow loop-de-loops overhead, then curls
      dx += Math.cos(t * 1.8) * 22 * play - 8;
      dy += -30 * play + Math.sin(t * 3.6) * 13 * play;
      rot = stage === 3 ? Math.sin(t * 1.8) * 0.9 : 0.2 * Math.sin(t * 1.8);
      break;
    case "kujira": // swims a wide arc above, singing low
      dx += Math.sin(t * 1.1) * 34 * play;
      dy += -26 * play + Math.cos(t * 2.2) * 11 * play;
      rot = 0.34 * Math.cos(t * 1.1) * play;
      facing = Math.cos(t * 1.1) >= 0 ? 1 : -1;
      break;
    case "kintori": // grand circle, lands on the head to sleep
      if (stage >= 2) { dx = 2; dy = -30; rot = 0.1 * Math.sin(t * 1.4); }
      else {
        dx += Math.sin(t * 1.5) * 38;
        dy += -24 + Math.cos(t * 3) * 14;
        rot = 0.4 * Math.cos(t * 1.5);
        facing = Math.cos(t * 1.5) >= 0 ? 1 : -1;
      }
      break;
    case "mimizuku": // face to face, head tilting back
      dx += 6 * Math.sin(t * 1.4) * play;
      dy += -16 * play + Math.sin(t * 2.8) * 6 * play;
      rot = 0.38 * Math.sin(t * 1.4);
      break;
    case "kurage": // drifts down and pulses beside the fox
      dx += Math.sin(t * 0.9) * 14 * play;
      dy += -18 * play + Math.sin(t * 1.8) * 13 * play;
      sx = 1 + Math.sin(t * 3.6) * 0.14 * play;
      sy = 1 - Math.sin(t * 3.6) * 0.14 * play;
      break;
    case "minikart": // laps around the fox, flag flying
      dx += Math.sin(t * 2.6) * 30 * play;
      dy += 12 + Math.cos(t * 5.2) * 2.5 * play;
      rot = 0.1 * Math.cos(t * 2.6) * play;
      facing = Math.cos(t * 2.6) >= 0 ? 1 : -1;
      break;
    case "kame": // one slow lap of the feet, then a pillow
      dx = Math.sin(t * 0.65) * (stage >= 2 ? 30 : 44);
      dy = 13 + Math.cos(t * 1.3) * 3;
      rot = 0.08 * Math.sin(t * 1.3);
      facing = Math.cos(t * 0.65) >= 0 ? 1 : -1;
      break;
    default:
      dy += Math.sin(t * 2) * 6 * play;
  }
  // widen each pet's own path around the shared anchor so
  // no two pets settle in the same shape
  dx = a1[0] + (dx - a1[0]) * 1.5;
  dy = a1[1] + (dy - a1[1]) * 1.5;
  rot *= 1.35;
  if (stage === 4) { // asleep: slow breathing, settled low
    sy *= 1 + Math.sin(t * 1.2) * 0.05;
    rot *= 0.4;
  }
  return { visible: true, dx, dy, rot, sx, sy, facing };
}
export function bondChoreography(
  skinId: string, petId: string, t: number,
): BondFrame {
  const si = Math.max(0, SKINS.findIndex((x) => x.id === skinId));
  const stage = bondStageAt(t);
  const amp = [0.7, 1, 1.2, 1.5, 0.45][stage] as number;
  const player = bondGesture(si, t, amp);
  player.dx *= 1.55;
  player.dy = 8 + (player.dy - 8) * 1.55;
  player.rot *= 1.45;
  const pet = bondPet(petId, t, stage);
  if (pet.visible) {
    // the fox leans toward wherever the pet has settled,
    // more as the stages deepen; the pet answers the
    // fox's gesture a little in return
    const lean = 0.04 + stage * 0.02;
    player.dx += pet.dx * lean;
    player.rot += (pet.dx > 0 ? 1 : -1) * 0.03 * stage;
    pet.dx += player.dx * 0.25;
    pet.dy += (player.dy - 8) * 0.3;
  } else {
    // alone: stretch, dig, look around, lie down, sleep
    if (stage === 1) { player.sx *= 1.16; player.dy -= 3; }
    if (stage === 2) {
      player.dx += Math.sin(t * 9) * 4;
      player.dy += Math.abs(Math.sin(t * 9)) * 3;
    }
    if (stage === 3) player.rot += 0.3 * Math.sin(t * 1.2);
    if (stage === 4) {
      player.sy *= 0.78; player.dy += 5;
      player.rot += 0.16 + Math.sin(t * 1.2) * 0.03;
    }
  }
  return { stage, player, pet };
}
// (no stage labels: bonding is shown by the action and
// gold sparkles alone, never by words over the fox)

// ---------- PvP weapons ----------
// Bought with coins, carried into the 決闘場 (the arena below
// the tower foot) to battle other online foxes. Every weapon
// is a different way to fight — a fast slingshot, a long bow,
// a five-pellet scattergun, splash, slow, a railgun — and
// each can be strengthened level after level (+10% damage a
// level, price climbing, no ceiling). Damage and cooldown are
// refereed by the server from its own copy of this table
// (PVP_WEAPONS in server/src/actions.ts); keep them in step.
// 近距離武器 (kind: "melee") swing an arc instead of firing:
// no projectile, a short reach, heavier damage and knockback
// for the risk of closing in, and a small lunge with every
// swing. For melee, range is exactly the arc's radius in px
// measured from the fox's body centre: the drawn sector,
// the hit test and the shop's metres (40px = 1m) all use
// this one number, and a target is hit when its body — not
// just its centre point — enters the sector. Splash widens
// the arc instead of bursting. Ranged range is the projectile's
// travel in px from the muzzle; splash is the blast radius in
// px (a body whose edge enters the blast is hit).
// Ranged tuning (2026-12-16, "guns should hit more",
// then again the same day: "with the lag they still
// miss too much"): bullets fly faster again (speed
// x1.15, slowest guns x1.25), fire faster (cd x0.85),
// scatter tightens (spread x0.8) and per-hit damage
// eases x0.9 so time-to-kill only improves a little
// while hits land far more often. Range is unchanged,
// so the printed metres, the sight ring and the
// bullet's death point still agree; the 45%-of-max-HP
// single-volley cap is untouched. Melee is unchanged.
// The lag half of the fix lives elsewhere: shots and
// hit reports flush to the server the moment they
// happen (no waiting for the heartbeat), remote foxes
// are drawn extrapolated along their velocity, and a
// remote bullet that arrives old gets a hitbox grace
// scaled by its age (see updateProjectiles).
export interface WeaponDef {
  id: string;
  name: string;
  desc: string;
  kind?: "ranged" | "melee"; // omitted = ranged
  price: number; // coins; 0 = owned from the start
  dmg: number; // per pellet / per swing, before strengthening
  cd: number; // seconds between shots / swings
  pellets: number;
  spread: number; // radians between pellets
  speed: number; // projectile px/s (melee: swing pace for refereeing)
  range: number; // projectile travel px / melee reach px
  splash: number; // blast radius px / melee arc widening, 0 = plain
  knock: number; // knockback px/s on the victim
  slow: number; // seconds of slow on the victim
  color: string;
  glow: string;
}
export const isMelee = (def: WeaponDef) => def.kind === "melee";
// half-angle of a melee swing's arc, radians
export const meleeArc = (def: WeaponDef) => 0.95 + def.splash / 220;
export const WEAPONS: WeaponDef[] = [
  { id: "pachinko", name: "ひのきのパチンコ", desc: "素早く連射できる最初の武器",
    price: 0, dmg: 7, cd: 0.28, pellets: 1, spread: 0, speed: 1080,
    range: 560, splash: 0, knock: 130, slow: 0, color: "#ffb74d", glow: "#ffe0b2" },
  { id: "starbow", name: "星の弓", desc: "遠くまでまっすぐ飛ぶ星の矢",
    price: 800, dmg: 13, cd: 0.43, pellets: 1, spread: 0, speed: 1320,
    range: 760, splash: 0, knock: 170, slow: 0, color: "#ffd93b", glow: "#fff9c4" },
  { id: "windshot", name: "雷鳴の散弾銃", desc: "5発ばらまく近距離の雷鳴",
    price: 4000, dmg: 5, cd: 0.66, pellets: 5, spread: 0.074, speed: 1040,
    range: 430, splash: 0, knock: 90, slow: 0, color: "#a5d6a7", glow: "#e8f5e9" },
  { id: "flamestaff", name: "炎の杖", desc: "当たると爆ぜる火の玉",
    price: 20000, dmg: 21, cd: 0.56, pellets: 1, spread: 0, speed: 1050,
    range: 620, splash: 78, knock: 260, slow: 0, color: "#ff7043", glow: "#ffccbc" },
  { id: "icespear", name: "氷の槍", desc: "当たった相手を凍らせて鈍らせる",
    price: 80000, dmg: 16, cd: 0.33, pellets: 1, spread: 0, speed: 1440,
    range: 820, splash: 0, knock: 150, slow: 1.3, color: "#81d4fa", glow: "#e1f5fe" },
  { id: "thunderrifle", name: "雷のライフル", desc: "一撃が重い超高速の雷弾",
    price: 300000, dmg: 28, cd: 0.83, pellets: 1, spread: 0, speed: 1900,
    range: 1000, splash: 0, knock: 320, slow: 0, color: "#ffee58", glow: "#fffde7" },
  { id: "dragoncannon", name: "竜の砲", desc: "3発の爆炎弾を一度に放つ",
    price: 1500000, dmg: 13, cd: 0.72, pellets: 3, spread: 0.061, speed: 1060,
    range: 640, splash: 56, knock: 220, slow: 0, color: "#ef5350", glow: "#ffcdd2" },
  { id: "starcannon", name: "星屑キャノン", desc: "星屑の大爆発。決闘場の切り札",
    price: 6000000, dmg: 45, cd: 1.09, pellets: 1, spread: 0, speed: 1120,
    range: 700, splash: 118, knock: 420, slow: 0, color: "#ce93d8", glow: "#f3e5f5" },
  { id: "mameppou", name: "豆鉄砲", desc: "小さい豆をぱちぱち連射",
    price: 300, dmg: 4, cd: 0.19, pellets: 1, spread: 0, speed: 1040,
    range: 480, splash: 0, knock: 80, slow: 0, color: "#a1887f", glow: "#efebe9" },
  { id: "hanabi", name: "花火筒", desc: "打ち上げ花火がぱっと爆ぜる",
    price: 1500, dmg: 12, cd: 0.63, pellets: 1, spread: 0, speed: 950,
    range: 540, splash: 64, knock: 200, slow: 0, color: "#ff4081", glow: "#fce4ec" },
  { id: "shuriken", name: "風切り手裏剣", desc: "速くてまっすぐ、連投できる",
    price: 2500, dmg: 9, cd: 0.26, pellets: 1, spread: 0, speed: 1430,
    range: 620, splash: 0, knock: 60, slow: 0, color: "#b0bec5", glow: "#eceff1" },
  { id: "mizudeppou", name: "激流水鉄砲", desc: "2条の水流で押し流す",
    price: 6000, dmg: 6, cd: 0.15, pellets: 2, spread: 0.034, speed: 1120,
    range: 500, splash: 0, knock: 140, slow: 0, color: "#29b6f6", glow: "#e1f5fe" },
  { id: "dokubari", name: "毒吹き矢", desc: "当たると足が鈍る毒針",
    price: 12000, dmg: 11, cd: 0.39, pellets: 1, spread: 0, speed: 1300,
    range: 700, splash: 0, knock: 70, slow: 0.8, color: "#66bb6a", glow: "#e8f5e9" },
  { id: "jishaku", name: "磁石弾", desc: "当たると大きく吹き飛ばす",
    price: 30000, dmg: 14, cd: 0.49, pellets: 1, spread: 0, speed: 1040,
    range: 600, splash: 0, knock: 520, slow: 0, color: "#ef5350", glow: "#ffebee" },
  { id: "hikari", name: "光刃ブーメラン", desc: "光の刃が高速で飛ぶ",
    price: 50000, dmg: 18, cd: 0.32, pellets: 1, spread: 0, speed: 1560,
    range: 680, splash: 0, knock: 120, slow: 0, color: "#fff176", glow: "#fffde7" },
  { id: "ganseki", name: "岩石バズーカ", desc: "重い岩が爆ぜて吹き飛ばす",
    price: 120000, dmg: 31, cd: 0.91, pellets: 1, spread: 0, speed: 910,
    range: 580, splash: 70, knock: 380, slow: 0, color: "#8d6e63", glow: "#efebe9" },
  { id: "fubuki", name: "吹雪の扇", desc: "6枚の氷刃を扇状に放つ",
    price: 200000, dmg: 7, cd: 0.56, pellets: 6, spread: 0.089, speed: 1110,
    range: 460, splash: 0, knock: 70, slow: 0.6, color: "#b3e5fc", glow: "#e1f5fe" },
  { id: "coilgun", name: "電磁コイルガン", desc: "超高速・超長射程の電磁弾",
    price: 500000, dmg: 22, cd: 0.59, pellets: 1, spread: 0, speed: 2170,
    range: 1100, splash: 0, knock: 240, slow: 0, color: "#7e57c2", glow: "#ede7f6" },
  { id: "yougan", name: "溶岩ランチャー", desc: "溶岩弾2発が爆ぜる",
    price: 900000, dmg: 20, cd: 0.8, pellets: 2, spread: 0.048, speed: 1010,
    range: 620, splash: 66, knock: 280, slow: 0, color: "#ff5722", glow: "#fbe9e7" },
  { id: "kagebari", name: "影縫いの針", desc: "影を縫って長く鈍らせる",
    price: 2000000, dmg: 24, cd: 0.42, pellets: 1, spread: 0, speed: 1630,
    range: 800, splash: 0, knock: 100, slow: 1.6, color: "#5e35b1", glow: "#ede7f6" },
  { id: "ryusei", name: "流星ハンマー", desc: "流星の重さで叩き飛ばす",
    price: 3500000, dmg: 52, cd: 1.23, pellets: 1, spread: 0, speed: 880,
    range: 520, splash: 54, knock: 560, slow: 0, color: "#ffa726", glow: "#fff3e0" },
  { id: "arashi", name: "嵐の渦砲", desc: "渦巻く4発が爆ぜて押し流す",
    price: 8000000, dmg: 14, cd: 0.87, pellets: 4, spread: 0.068, speed: 1080,
    range: 660, splash: 48, knock: 300, slow: 0, color: "#26a69a", glow: "#e0f2f1" },
  { id: "tokidokei", name: "時の砂時計砲", desc: "時の砂で動きを止める",
    price: 15000000, dmg: 34, cd: 0.72, pellets: 1, spread: 0, speed: 1210,
    range: 760, splash: 40, knock: 160, slow: 2.2, color: "#d4af37", glow: "#fff8e1" },
  { id: "ginga", name: "銀河キャノン", desc: "銀河の大爆発を放つ",
    price: 40000000, dmg: 58, cd: 1.16, pellets: 1, spread: 0, speed: 1170,
    range: 780, splash: 130, knock: 480, slow: 0, color: "#ab47bc", glow: "#f3e5f5" },
  { id: "shuuen", name: "終焉の星砲", desc: "星の終わりを告げる一撃",
    price: 120000000, dmg: 77, cd: 1.44, pellets: 1, spread: 0, speed: 1060,
    range: 820, splash: 160, knock: 650, slow: 0, color: "#311b4d", glow: "#d1c4e9" },
  // ----- 近距離武器: swing an arc, lunge in, hit hard -----
  { id: "bokken", name: "けやきの木刀", desc: "近距離の基本。素早く振って押し込む",
    kind: "melee", price: 500, dmg: 14, cd: 0.38, pellets: 1, spread: 0, speed: 900,
    range: 108, splash: 0, knock: 190, slow: 0, color: "#a1887f", glow: "#d7ccc8" },
  { id: "tantou", name: "星屑の短剣", desc: "短いリーチで矢継ぎ早に斬る",
    kind: "melee", price: 1800, dmg: 17, cd: 0.27, pellets: 1, spread: 0, speed: 900,
    range: 100, splash: 0, knock: 110, slow: 0, color: "#ffd93b", glow: "#fff9c4" },
  { id: "ootsuchi", name: "鉄の大槌", desc: "重い一振りで大きく吹き飛ばす",
    kind: "melee", price: 9000, dmg: 32, cd: 0.78, pellets: 1, spread: 0, speed: 900,
    range: 114, splash: 30, knock: 460, slow: 0, color: "#90a4ae", glow: "#eceff1" },
  { id: "tsukikage", name: "月影の太刀", desc: "月明かりの弧を描く鋭い斬撃",
    kind: "melee", price: 45000, dmg: 37, cd: 0.44, pellets: 1, spread: 0, speed: 900,
    range: 124, splash: 10, knock: 230, slow: 0, color: "#b3e5fc", glow: "#e1f5fe" },
  { id: "nagayari", name: "蒼氷の長槍", desc: "長いリーチで突き、足を鈍らせる",
    kind: "melee", price: 150000, dmg: 45, cd: 0.55, pellets: 1, spread: 0, speed: 900,
    range: 158, splash: 0, knock: 270, slow: 0.6, color: "#4fc3f7", glow: "#e1f5fe" },
  { id: "ryuurin", name: "竜鱗の大斧", desc: "広い弧で薙ぎ払う竜の斧",
    kind: "melee", price: 700000, dmg: 72, cd: 0.95, pellets: 1, spread: 0, speed: 900,
    range: 122, splash: 70, knock: 540, slow: 0, color: "#ef5350", glow: "#ffcdd2" },
  { id: "sousei", name: "双星の刃", desc: "双刃の連撃。振る速さは随一",
    kind: "melee", price: 3000000, dmg: 54, cd: 0.32, pellets: 1, spread: 0, speed: 900,
    range: 114, splash: 20, knock: 200, slow: 0, color: "#ce93d8", glow: "#f3e5f5" },
  { id: "oougama", name: "星屑の大鎌", desc: "大きな弧で刈り取る星屑の鎌",
    kind: "melee", price: 12000000, dmg: 90, cd: 0.85, pellets: 1, spread: 0, speed: 900,
    range: 148, splash: 90, knock: 400, slow: 0.4, color: "#ab47bc", glow: "#f3e5f5" },
  { id: "shuuenken", name: "終焉の大剣", desc: "星の終わりを斬る大剣。一振りが重い",
    kind: "melee", price: 60000000, dmg: 135, cd: 1.1, pellets: 1, spread: 0, speed: 900,
    range: 140, splash: 60, knock: 720, slow: 0, color: "#311b4d", glow: "#d1c4e9" },
];
WEAPONS.sort((a, b) => a.price - b.price);
export const weaponById = (id: string): WeaponDef =>
  WEAPONS.find((w) => w.id === id) ?? (WEAPONS[0] as WeaponDef);

// ---------- motion tiers: 高級なほど、かっこいい ----------
// Price buys choreography as well as power. Every weapon
// and skin sits in one of six motion tiers by price, and
// the tier drives how it moves: a cheap blade is one honest
// swing, a dear one steps in deeper, cuts back the other
// way, leaves afterimages and holds its finishing pose,
// and the dearest of all (終焉の大剣 / 終焉の星砲 /
// きんぎつね) owns a signature finisher nobody else has.
// The same ladder bends skins: idle, run, jumps, dash,
// glide, wall kick, crouch, bonding and emote all gain
// flair with the tier, in the character's own signature
// shape and colour (see skinFlairOf). Light quality modes
// shed the decoration, never the motion itself; きれいMAX
// sheds nothing.
export type MotionTier = 0 | 1 | 2 | 3 | 4 | 5;
export const MOTION_TIER_LABEL = [
  "入門", "上質", "豪華", "絢爛", "伝説", "神話級",
] as const;
export const weaponTier = (def: WeaponDef): MotionTier =>
  def.price >= 20000000 ? 5
  : def.price >= 2000000 ? 4
  : def.price >= 200000 ? 3
  : def.price >= 20000 ? 2
  : def.price >= 2000 ? 1
  : 0;
export const skinTier = (skin: SkinDef): MotionTier =>
  skin.price >= 6000000 ? 5
  : skin.price >= 1500000 ? 4
  : skin.price >= 200000 ? 3
  : skin.price >= 30000 ? 2
  : skin.price >= 3000 ? 1
  : 0;
export const motionTierText = (tier: MotionTier): string =>
  `演出 ${MOTION_TIER_LABEL[tier]} ${"★".repeat(tier + 1)}`;
const MELEE_MOTION_TEXT = [
  "素直な一振り",
  "踏み込みが深い振り",
  "往復斬りと刃の残像",
  "三連目の回転斬り",
  "決めポーズまで豪華な連撃",
  "固有の回転斬りと決めポーズ",
] as const;
const RANGED_MOTION_TEXT = [
  "素直な発射",
  "力強い反動",
  "装填モーション付き",
  "チャージの光輪をまとう",
  "発射の衝撃波が走る",
  "銀河の渦を巻く固有の発射",
] as const;
export const weaponMotionText = (def: WeaponDef): string =>
  (isMelee(def) ? MELEE_MOTION_TEXT : RANGED_MOTION_TEXT)[weaponTier(def)];
const SKIN_MOTION_TEXT = [
  "素直な動き",
  "歩き方に個性が出る",
  "技に残像と光がつく",
  "待機・滑空・しゃがみも固有",
  "二回転フリップの身のこなし",
  "黄金のオーラと固有の決め",
] as const;
export const skinMotionText = (skin: SkinDef): string =>
  SKIN_MOTION_TEXT[skinTier(skin)];
export const weaponDamage = (def: WeaponDef, lv: number) =>
  Math.max(1, Math.round(def.dmg * Math.pow(1.1, lv)));
// strengthening one level: half the weapon's price to start
// (the free slingshot starts at 400), ×2.1 a level, no ceiling
export const weaponUpgradeCost = (def: WeaponDef, lv: number) => {
  const raw = Math.max(2000, def.price * 0.5) * Math.pow(2.7, lv);
  return Number.isFinite(raw) ? Math.round(raw) : COIN_CAP;
};
// 体力強化: +12 max HP a level in the arena, price doubling
export const hpUpgradeCost = (lv: number) => {
  const raw = 5000 * Math.pow(2.6, lv);
  return Number.isFinite(raw) ? Math.round(raw) : COIN_CAP;
};
// HP compounds at nearly the weapon-damage rate (+9%/level
// plus a flat +12), and the server caps any single hit at
// 45% of the victim's max HP — so no strengthening gap can
// ever one-shot a fox; three clean hits is the fastest KO
// at any level difference, and matched levels fight at the
// same pace from Lv0 to Lv80.
export const maxHpFor = (hpLv: number) =>
  Math.round(100 * Math.pow(1.09, hpLv)) + 12 * hpLv;
// arena-only body abilities, bought like weapons and kept
// through rebirth: 俊足ブーツ (+5% arena run speed a level)
// and 跳躍の羽根 (+1 arena air jump a level). Like every
// other enhancement they never cap out — the price simply
// keeps rising. They never touch the tower's technique gates.
const cappedCost = (raw: number) =>
  Number.isFinite(raw) ? Math.round(raw) : COIN_CAP;
export const bootsCost = (lv: number) => cappedCost(15000 * Math.pow(2.8, lv));
export const featherCost = (lv: number) => cappedCost(100000 * Math.pow(4.5, lv));

// "移動+5% ・ 跳躍+4%" for a skill, or 効果なし when empty
export function statsText(s: GearStats): string {
  const parts: string[] = [];
  if (s.speed) parts.push(`移動+${s.speed}%`);
  if (s.jump) parts.push(`跳躍+${s.jump}%`);
  if (s.coin) parts.push(`コイン+${s.coin}%`);
  return parts.length ? parts.join(" ・ ") : "効果なし";
}

export interface SaveData {
  v: number;
  // account name, saved with the game itself (not only in
  // localStorage) so it survives a cleared browser store
  playerName: string;
  coins: number;
  upgrades: Record<string, number>; // key techniques, learned once (0/1)
  perks: Record<string, number>; // workshop refinements, by level (no ceiling)
  unit: Record<string, number>; // reward-stamp levels BOUGHT this life per stage; 刻印の記憶 adds on top in unitLv() and never inflates the price, so rebirth drops the tag back to base
  ghostSpeed: Record<string, number>; // shadow-fox speed level per stage (no ceiling)
  unlocked: number[];
  cleared: number[];
  // the shop unlock (first floor-2 clear) is permanent:
  // once opened it stays open through rebirth, so a new
  // life back on floor 1 shops without restriction
  shopUnlockedEver: boolean;
  seals: Record<string, number>; // per stage bitmask: 1 emblem, 2 swift, 4 untouched
  crown: boolean;
  hiddenFound: boolean; // the hidden course above the summit has been found
  // areas the fox has actually emerged into: stages 1-6, the hidden
  // course 7, the summit 8. Undiscovered areas stay unnamed in the
  // UI; discovery is by climbing there, never by a lock opening.
  discovered: number[];
  // areas emerged into THIS life, for the workshop price
  // level only. Remembered techniques/clears after rebirth
  // light the map (discovered) but must not re-inflate
  // prices: rebirth resets this to [1] and prices fall
  // back to the foot of the tower until the fox climbs
  // into a richer stage again this life.
  priceSeen: number[];
  best: Record<string, BestRecord>; // fastest run per stage (foxes replay it)
  ghosts: Record<string, number>;
  // rebirth （転生）: what survives from life to life. Shards in
  // hand buy permanent blessings; totalShards never goes down and
  // sets the permanent coin multiplier. lifeEarned is this life's
  // coin income, the main measure of how far the life got.
  rebirths: number;
  shards: number;
  totalShards: number;
  rebirthPerks: Record<string, number>; // permanent blessings, by level (no ceiling)
  lifeEarned: number;
  stats: {
    clears: number;
    lowerClears: number;
    earned: number;
    bonks: number;
    summons: number;
  };
  muted: boolean;
  // glide auto-open switch (V key / HUD button / settings):
  // OFF means an airborne ↑ never opens the wings, so air
  // jumps and held-↑ bouncing stay exactly as they are
  glideAuto: boolean;
  // per-technique OFF switches (double/triple/dash/
  // wallkick; glide uses glideAuto above): an OFF technique
  // never activates, owned or lent in the practice garden
  techOff: string[];
  skin: string; // equipped skin (settings)
  ownedSkins: string[]; // skins bought with coins
  pet: string; // equipped pet id, or "none"
  ownedPets: string[];
  effect: string; // equipped trail effect id, or "none"
  ownedEffects: string[];
  hat: string; // equipped hat id, or "none"
  ownedHats: string[];
  outfit: string; // equipped outfit id, or "none"
  ownedOutfits: string[];
  // 星屑の祭壇: the endgame coin sink. Leftover coins are
  // offered up level by level (price ×7 each time, no
  // ceiling); every level decorates the tower further and
  // adds +2% to all coin income. Survives rebirth, like gear.
  altarLv: number;
  altarDonated: number; // total coins ever offered
  summitClears: number; // times the summit goal was reached
  // PvP: weapons bought with coins for the 決闘場, each
  // strengthenable without a ceiling; hpLv is 体力強化
  // (+12 max HP a level). Like skins, the arsenal survives
  // rebirth. Kills/deaths mirror the server's record.
  weapon: string; // held weapon id (slot 1, in hand)
  weapon2: string; // second held weapon id (slot 2), "" when empty
  ownedWeapons: string[];
  weaponLv: Record<string, number>;
  hpLv: number;
  bootsLv: number;
  featherLv: number;
  pvpKills: number;
  pvpDeaths: number;
  // hidden exploration finds this life: coin caches behind fake
  // walls and 星のかけら on decoy shelves / course edges. Reset
  // by rebirth and save deletion, like discovery itself.
  caches: string[];
  starShards: string[];
  // 星屑グランプリ garage: the equipped kart paint and
  // every kart bought with coins. Like shop purchases,
  // ownership survives rebirth.
  raceKart: string;
  ownedRaceKarts: string[];
  // tires, kites and courses: same garage rules —
  // bought with coins once, kept through rebirth
  raceTire: string;
  ownedRaceTires: string[];
  raceKite: string;
  ownedRaceKites: string[];
  raceTrack: string;
  ownedRaceTracks: string[];
  // 遊び広場 (seven coin-play games): gear bought
  // with coins, best score and rounds played per game.
  // Like the garage, ownership and records survive
  // rebirth — they are the fox's, not the life's.
  playGear: Record<string, string>; // equipped gear id per game
  ownedPlayGear: string[];
  playBest: Record<string, number>; // best score per game
  playPlays: Record<string, number>; // rounds played per game
  playEarned: number; // total prize coins ever won there
  playRating: number; // plaza ladder rating (starts 1500)
  playWins: number; // rival matches won
  playLosses: number; // rival matches lost
  playDraws: number; // rival matches drawn
  playStreak: number; // current rival win streak
  playBestStreak: number; // longest rival win streak
  ownedPlayCollection: string[]; // 超高額コレクション owned
  gambleItems: Record<string, number>; // ギャンブル限定アイテム counts
  quality: QualityMode; // render quality / lag setting
  // internal resolution for きれいMAX: fixed supersampling,
  // never learned down (see PRETTY_SCALE)
  prettyScale: number;
  savedAt: number;
  // shadow-fox income in coins per second at last save, so the
  // server can settle offline earnings on load without the
  // client having to stay awake to count them
  ghostRate: number;
}

// The coin economy has no purchase ceiling, so compounding
// multipliers (stamps x1.5, まるもうけ袋 x1.35, rebirth
// blessings) eventually overflow a double and the purse
// read ∞ — and JSON.stringify(Infinity) is null, so the
// saved purse silently became nothing. Every coin amount
// therefore clamps to a finite ceiling far past any price
// tag (prices cap at the same ceiling): the
// purse can sit at the ceiling and keep buying forever,
// but it can never become Infinity or NaN, in memory, in
// the save document, or on screen.
export const COIN_CAP = 1e308;
export const clampCoin = (n: number): number =>
  Number.isNaN(n) ? 0
  : n === Infinity ? COIN_CAP
  : n === -Infinity ? 0
  : Math.min(COIN_CAP, Math.max(0, n));
// multipliers clamp lower, so a capped multiplier times a
// capped base still lands finite before clampCoin sees it
export const clampMul = (n: number): number =>
  Number.isNaN(n) || n <= 0 ? 1 : Math.min(1e290, n);

export function defaultSave(): SaveData {
  return {
    v: 29,
    playerName: "",
    // no starting purse: the first lap pays about a dozen coins,
    // and the first technique costs thousands of those laps until
    // stamps and foxes have grown the payout
    coins: 0,
    upgrades: {},
    perks: {},
    unit: {},
    ghostSpeed: {},
    unlocked: [1, 2, 3, 4, 5, 6, 7], // nothing is locked away
    cleared: [],
    shopUnlockedEver: false,
    seals: {},
    crown: false,
    hiddenFound: false,
    discovered: [1], // only the foot of the tower is known at first
    priceSeen: [1],
    best: {},
    ghosts: {},
    rebirths: 0,
    shards: 0,
    totalShards: 0,
    rebirthPerks: {},
    lifeEarned: 0,
    stats: { clears: 0, lowerClears: 0, earned: 0, bonks: 0, summons: 0 },
    muted: false,
    glideAuto: true,
    techOff: [],
    skin: "akagitsune",
    ownedSkins: ["akagitsune"],
    pet: "none",
    ownedPets: ["none"],
    effect: "none",
    ownedEffects: ["none"],
    hat: "none",
    ownedHats: ["none"],
    outfit: "none",
    ownedOutfits: ["none"],
    altarLv: 0,
    altarDonated: 0,
    summitClears: 0,
    weapon: "pachinko",
    weapon2: "",
    ownedWeapons: ["pachinko"],
    weaponLv: {},
    hpLv: 0,
    bootsLv: 0,
    featherLv: 0,
    pvpKills: 0,
    pvpDeaths: 0,
    caches: [],
    starShards: [],
    raceKart: "standard",
    ownedRaceKarts: ["standard"],
    raceTire: "standard",
    ownedRaceTires: ["standard"],
    raceKite: "standard",
    ownedRaceKites: ["standard"],
    raceTrack: "stardust",
    ownedRaceTracks: ["stardust"],
    playGear: Object.fromEntries(
      PLAY_KIND_IDS.map((k) => [k, defaultPlayGear(k)]),
    ),
    ownedPlayGear: PLAY_KIND_IDS.map((k) => defaultPlayGear(k)),
    playBest: {},
    playPlays: {},
    playEarned: 0,
    playRating: 1500,
    playWins: 0,
    playLosses: 0,
    playDraws: 0,
    playStreak: 0,
    playBestStreak: 0,
    ownedPlayCollection: [],
    gambleItems: {},
    quality: "auto",
    prettyScale: PRETTY_SCALE,
    savedAt: 0,
    ghostRate: 0,
  };
}

const ABILITY_IDS = ["double", "triple", "dash", "glide", "wallkick"];

// Airborne ↑ priority is 二段 → 三段 → 滑空: the wings open
// only once every air jump is spent. (The fast-fall clause
// used to skip that check, so a fresh press while falling
// fast opened the glide with the triple jump still in
// hand.) Holding ↑ from the ground never opens the wings —
// the air jumps are unspent — and a fox with glide but no
// air jumps (airJumpMax 0, via rebirth) still glides on a
// falling press.
export function shouldOpenGlide(s: {
  gliding: boolean;
  glideAuto: boolean;
  hasGlide: boolean;
  grounded: boolean;
  vy: number;
  airJumps: number;
  airJumpMax: number;
  jumpPressed: boolean;
  jumpPressAirborne: boolean;
  jumpHeld: boolean;
}): boolean {
  if (s.gliding || !s.glideAuto || !s.hasGlide || s.grounded) return false;
  if (s.airJumps < s.airJumpMax) return false;
  return (s.vy > 220 && s.jumpPressed) ||
    (s.vy > 50 &&
      (s.jumpPressed || (s.jumpPressAirborne && s.jumpHeld)));
}

// Refinements that used to bend the controls (run speed, air
// control, jump height, dash length, glide fall, ice grip, wall
// kick power) were retired in v7: techniques are new moves at a
// fixed strength, and the basic speed and jump never change.
// Coins spent on them — and on technique levels past the first —
// come back to the purse. [stage, listed prices] for the refund.
const RETIRED_PERKS: Record<string, [number, number[]]> = {
  speed: [1, [70, 150, 300]],
  air: [1, [60, 130, 260]],
  doubleheart: [2, [180, 380, 760]],
  windread: [2, [160, 340, 680]],
  dashheart: [3, [360, 760, 1500]],
  snowboots: [3, [300, 640, 1280]],
  glidecloth: [4, [380, 800, 1600]],
  wallclaw: [5, [800, 1700, 3400]],
};
const RETIRED_ABILITY_COST: Record<string, number> = {
  jump: 250, double: 700, dash: 1000, glide: 1600, wallkick: 2600,
};

// A stored best time is kept exactly as run — 0.8s stays
// 0.8s — but a corrupt entry (missing, NaN, zero, a
// recording that is not a list of points) is dropped
// instead of poisoning the fox rate or the HUD.
function sanitizeBest(
  raw: Record<string, BestRecord> | undefined,
): Record<string, BestRecord> {
  const out: Record<string, BestRecord> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, rec] of Object.entries(raw)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > 7) continue;
    if (!rec || typeof rec.time !== "number" ||
        !Number.isFinite(rec.time) || rec.time <= 0) continue;
    out[k] = {
      time: rec.time,
      rec: Array.isArray(rec.rec)
        ? rec.rec.filter(
            (pt) => Array.isArray(pt) && pt.every((v) => Number.isFinite(v)),
          )
        : [],
    };
  }
  return out;
}

export function normalizeSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<SaveData> & {
    x?: number;
    bestLower?: Record<string, BestRecord>;
  };
  const version = r.v ?? 1;
  const oldVersion = version < 2;
  // v6 rebuilt the tower as one stage per floor (six stages), so old
  // best times / shadow recordings no longer match a route; coins,
  // techniques, perks, stamps, foxes, emblems and seals carry over.
  // v7 retired every control-bending boost: 高跳び became 二段ジャンプ,
  // the old 二段ジャンプ became 三段ジャンプ, techniques are learned
  // once, and the coins spent on retired boosts come back. Best
  // times reset again, since the body itself moves differently now.
  // v8 slowed the whole body down (run, dash, falls, lifts) and
  // rebuilt the courses with wider landings, and removed every
  // purchase ceiling: levels bought under the old caps carry over
  // and can simply keep growing. Best times reset once more,
  // because the slower body cannot match the old recordings.
  // v9 removed the remaining forced restrictions — no seals, no
  // locked stages, techniques and foxes buyable any time — and
  // added the hidden course above the summit. Routes on the six
  // main stages are unchanged, so best times carry over.
  // v10 makes the next stage itself the hidden area: the faint
  // star platforms over a workshop now climb, inside the tower's
  // rectangle, straight into the stage above (and from the summit
  // into the hidden course), instead of teleporting to a separate
  // corridor from any floor. Undiscovered stages stay unnamed.
  // Everything owned carries over; discovery is inferred below
  // from what the save proves the fox has already reached. The
  // coin denomination also grows a hundredfold — lap payouts,
  // foxes and prices all move to big numbers, techniques most of
  // all — so a pre-v10 purse is converted at ×100 and nothing
  // already bought is ever charged for again.
  // v11 raises prices across the board — techniques roughly
  // double, repeatable purchases start higher and climb much
  // faster — because coin income was inflating faster than the
  // price tags. Coins and everything owned carry over as-is;
  // only future purchases cost the new prices.
  // v12 adds rebirth （転生）. A pre-v12 save has never rebirthed,
  // so its whole lifetime income counts as this life's earnings —
  // the shards it could claim by rebirthing are there from the
  // first load, nothing already earned is discounted.
  // v14 quarters every coin price in the workshop. Deleting the
  // save already reset the purchase-count inflation to ×1.00, but
  // the base tags themselves had been raised so far above a fresh
  // life's lap income that a brand-new tower still started out
  // inflated — the first technique sat some forty laps away. Base
  // prices now sit against fresh income (the first technique is
  // roughly a dozen laps with stamps and foxes helping), while
  // every per-level growth rate and the ×1.02-per-purchase
  // inflation stay exactly as steep, so late prices still explode
  // and rebirth or deletion still brings them all the way back
  // down. Coins and everything owned carry over as-is.
  // v13 makes inflation run on the number of things bought: every
  // workshop purchase this life multiplies every workshop price by
  // ×1.02, counted from what the save already owns, so an old
  // life's purchases inflate its prices from the first load and
  // rebirth is what brings them back down. Holding ↑ also jumps
  // forever now. Nothing owned is taken away either way.
  // v15 shrinks the coin denomination at the foot of the tower:
  // the first lap pays about a dozen coins instead of thousands,
  // every non-technique price drops with it, and the stamp now
  // multiplies its stage's payout by ×1.5 per level so the climb
  // to a technique — whose price is unchanged — runs through
  // growing the payout, not through a few fat laps. An old purse
  // is converted at the ratio its highest stage's lap payout
  // shrank by, so it buys about as many laps' worth of workshop
  // goods as before; techniques, levels, foxes and records all
  // carry over untouched.
  // v16 adds the settings screen: the character's look and the
  // render-quality choice. Old saves simply start as the red fox
  // on automatic quality; nothing about the tower changes.
  // v17 makes skins buyable with coins and adds pets and trail
  // effects, each carrying a small physical skill. A look chosen
  // while they were free stays owned — nobody pays twice for the
  // fox they already wear.
  // v18 makes workshop prices inflate with the tower: the price
  // level rises by each newly discovered stage's payout ratio
  // (see PRICE_LEVELS), so stage-1 tags can no longer be bought
  // with stage-3 income and finish the game in minutes. Coins,
  // levels, foxes and everything owned carry over as-is; only
  // future purchases pay the inflated tags. The descent is also
  // rebuilt (a wide drop-through entry cloud, no plunge gaps)
  // and the backdrop goes flat outside きれい quality.
  // v20 widens every floor with an exploration wing on the right
  // and moves the star climb from over the workshop to the far
  // end of that wing, so the next stage is a hidden find again
  // instead of a given. Course geometry, prices, records,
  // discovery and everything owned carry over untouched; the new
  // caches / star shards simply start unfound.
  // v21 adds the PvP arena below the tower foot and weapons
  // bought with coins. Old saves simply start with the free
  // slingshot; everything owned carries over untouched.
  // v19 shortens every course (the far obstacle moved
  // ~200px closer, par times with it) and adds mid-course
  // checkpoints. Best times carry over; shadow recordings
  // are squeezed horizontally onto the shorter route so
  // the foxes still run the course instead of through
  // where its walls used to be.
  const layoutChanged = version < 6;
  const movesChanged = version < 7;
  const paceChanged = version < 8;
  const rawUpgrades =
    r.upgrades && typeof r.upgrades === "object" ? r.upgrades : {};
  const upgrades: Record<string, number> = {};
  let refund = 0;
  if (movesChanged) {
    if ((rawUpgrades.jump ?? 0) > 0 || (rawUpgrades.double ?? 0) > 0)
      upgrades.double = 1;
    if ((rawUpgrades.double ?? 0) > 0) upgrades.triple = 1;
    for (const id of ["dash", "glide", "wallkick"])
      if ((rawUpgrades[id] ?? 0) > 0) upgrades[id] = 1;
    for (const [id, cost] of Object.entries(RETIRED_ABILITY_COST)) {
      const lv = Math.min(20, Math.floor(rawUpgrades[id] ?? 0));
      for (let i = 1; i < lv; i++)
        refund += Math.round((cost * Math.pow(1.45, i)) / 10) * 10;
    }
  } else {
    for (const id of ABILITY_IDS)
      if ((rawUpgrades[id] ?? 0) > 0) upgrades[id] = 1;
  }
  const legacyCoins = typeof r.coins === "number" ? r.coins : r.x;
  // a purse that overflowed to Infinity was saved as JSON
  // null (or, in a hand-carried code, the literal value):
  // restore it at the finite ceiling instead of wiping the
  // player's wealth to zero
  const overflowed = (v: unknown) =>
    v === null || v === Infinity;
  let coins = overflowed(r.coins)
    ? COIN_CAP
    : typeof legacyCoins === "number" && Number.isFinite(legacyCoins)
      ? Math.min(COIN_CAP, Math.max(0, Math.floor(legacyCoins)))
      : 0;
  coins += refund;
  if (oldVersion) {
    coins +=
      (rawUpgrades.speed ?? 0) * 50 +
      (rawUpgrades.magnet ?? 0) * 50 +
      (rawUpgrades.heart ?? 0) * 100;
  }
  // old saves cleared themed floors (grass/sunset/ice/star); each old
  // emblem maps onto the new stages that theme became
  const clearedSet = new Set<number>();
  const rawCleared = Array.isArray(r.cleared) ? r.cleared : [];
  if (layoutChanged) {
    const themeStages: Record<number, number[]> = {
      1: [1, 2], 2: [3], 3: [4, 5], 4: [6],
    };
    for (const id of rawCleared)
      for (const st of themeStages[id] ?? []) clearedSet.add(st);
    if (r.crown) for (const st of [1, 2, 3, 4, 5, 6]) clearedSet.add(st);
  } else {
    for (const id of rawCleared) if (id >= 1 && id <= 7) clearedSet.add(id);
  }
  const cleared = [...clearedSet].sort((a, b) => a - b);
  // every stage is open from the start; the field only remains so
  // old saves keep their shape
  const unlockedSet = new Set<number>([1, 2, 3, 4, 5, 6, 7]);
  // per-stage records from themed floors land on that theme's first
  // new stage. Levels and fox counts have no ceiling, so nothing is
  // clamped here beyond being a non-negative whole number.
  const themeStage: Record<string, string> = { "1": "1", "2": "2", "3": "3", "4": "5" };
  const remap = (
    src: Record<string, number> | undefined,
  ): Record<string, number> => {
    const out: Record<string, number> = {};
    if (!src || typeof src !== "object") return out;
    for (const [k, v] of Object.entries(src)) {
      const key = layoutChanged ? themeStage[k] : k;
      if (!key) continue;
      const n = Number(key);
      if (n < 1 || n > 7) continue;
      const level = Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
      out[key] = Math.max(out[key] ?? 0, level);
    }
    return out;
  };
  let unit = remap(r.unit);
  if (oldVersion && Object.keys(unit).length === 0) {
    const lv = Math.min(
      5,
      Math.max(
        rawUpgrades.coinvalue ?? 0,
        rawUpgrades.reward ?? 0,
        rawUpgrades.ghostpay ?? 0,
      ),
    );
    if (lv > 0) {
      unit = {};
      for (const id of [1, 2, 3, 4, 5, 6]) unit[String(id)] = lv;
    }
  }
  const ghosts = remap(r.ghosts);
  const ghostSpeed = remap(r.ghostSpeed);
  const perks: Record<string, number> = {};
  if (r.perks && typeof r.perks === "object") {
    for (const [k, v] of Object.entries(r.perks)) {
      const lv = Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
      const retired = RETIRED_PERKS[k];
      if (retired && movesChanged) {
        // refund the retired control boosts at their old prices
        const [stage, costs] = retired;
        const cap = (RETIRED_ABILITY_COST[
          ["jump", "double", "dash", "glide", "wallkick"][stage - 1] as string
        ] ?? 5000) - 10;
        for (let i = 0; i < lv; i++) {
          const listed = costs[i];
          const raw =
            listed !== undefined
              ? listed
              : Math.round(
                  ((costs[costs.length - 1] ?? 100) *
                    Math.pow(1.55, i - costs.length + 1)) / 10,
                ) * 10;
          coins += Math.min(cap, raw);
        }
      } else if (!retired && lv > 0) {
        perks[k] = lv;
      }
    }
  }
  const seals = remap(r.seals);
  for (const k of Object.keys(seals)) seals[k] = (seals[k] ?? 0) & 7;
  for (const id of cleared) seals[String(id)] = (seals[String(id)] ?? 0) | 1;
  // discovery: what the save proves the fox has already emerged
  // into. A cleared stage, a best time, foxes or stamps bought in
  // its workshop, a refinement from its shelves, or the technique
  // sold there all mean that floor was reached; reaching a main
  // stage means passing the ones below it. Anything not proven
  // stays hidden until the star route is climbed again — no coins,
  // techniques, foxes or records are taken away either way.
  // 刻印の記憶 stamps every stage at once after a rebirth,
  // so a stamp level no higher than the blessing itself
  // proves nothing about where this life has climbed —
  // counting it discovered the whole tower, lit the hidden
  // course and put floor-1 prices at the stage-7 level
  // (x2600) the first time the save reloaded after rebirth
  const kokuinLv =
    r.rebirthPerks && typeof r.rebirthPerks === "object"
      ? Math.max(0, Math.floor(Number(r.rebirthPerks["kokuin"]) || 0))
      : 0;
  const provenSet = new Set<number>([1]);
  for (const id of cleared) {
    provenSet.add(id);
    // a cleared floor's forward door stands open into the
    // next stage (rebirth's remembered techniques record
    // it the same way), so the next stage counts as found
    if (id >= 1 && id <= 5) provenSet.add(id + 1);
    if (id === 6) provenSet.add(8);
  }
  for (const [k, v] of Object.entries(unit))
    if (v > kokuinLv) provenSet.add(Number(k));
  for (const rec of [ghosts, ghostSpeed])
    for (const [k, v] of Object.entries(rec)) if (v > 0) provenSet.add(Number(k));
  if (r.best && typeof r.best === "object" && !layoutChanged)
    for (const k of Object.keys(r.best)) {
      const n = Number(k);
      if (n >= 1 && n <= 7) provenSet.add(n);
    }
  for (const [k, v] of Object.entries(perks)) {
    if (v <= 0) continue;
    const def = PERKS.find((p) => p.id === k);
    if (def) provenSet.add(def.stage);
  }
  const soldAt: Record<string, number> = {
    double: 1, triple: 2, dash: 3, glide: 4, wallkick: 5,
  };
  for (const id of ABILITY_IDS)
    if ((upgrades[id] ?? 0) > 0) provenSet.add(soldAt[id] ?? 1);
  if (r.crown) for (const id of [1, 2, 3, 4, 5, 6, 8]) provenSet.add(id);
  const highestMain = Math.max(
    1,
    ...[...provenSet].filter((id) => id >= 1 && id <= 6),
  );
  for (let id = 1; id <= highestMain; id++) provenSet.add(id);
  if (provenSet.has(8))
    for (let id = 1; id <= 6; id++) provenSet.add(id);
  // stored discovery normally stands (emerging into a
  // stage is itself the discovery, purchase or not) — but
  // a pre-v28 save carrying 刻印の記憶 may hold the whole
  // tower as "discovered" purely from the stamp inference
  // above, so for those saves only what this life proves
  // counts, and the phantom discovery (and its x2600
  // prices) is repaired away. Nothing owned is touched.
  const repairDiscovery = version < 28 && kokuinLv > 0;
  // v29: save.unit now holds only levels bought this life
  // (刻印の記憶 is added in unitLv, never priced). Old saves
  // folded the blessing into unit — at rebirth it was set
  // to exactly kokuinLv and each blessing purchase added
  // one — so subtracting it recovers the bought levels and
  // the price tag falls back where rebirth should put it.
  if (version < 29 && kokuinLv > 0)
    for (const k of Object.keys(unit))
      unit[k] = Math.max(0, (unit[k] ?? 0) - kokuinLv);
  const discoveredSet = new Set<number>(provenSet);
  if (!repairDiscovery && Array.isArray(r.discovered))
    for (const id of r.discovered)
      if (id >= 1 && id <= 8) discoveredSet.add(id);
  const hiddenFound = repairDiscovery
    ? provenSet.has(7)
    : !!r.hiddenFound || discoveredSet.has(7);
  if (hiddenFound) discoveredSet.add(7);
  if (version < 10) coins *= 100; // the purse joins the big numbers
  // v15 denomination: old lap payout / new lap payout per stage,
  // taken at the highest stage this save has reached
  const denomination =
    version < 15
      ? ([3500 / 12, 9000 / 450, 18000 / 1800, 32000 / 5500, 55000 / 15000, 110000 / 36000][
          highestMain - 1
        ] ?? 1)
      : 1;
  coins = clampCoin(Math.floor(coins / denomination));
  const nonNegInt = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.max(0, Math.floor(v))
      : 0;
  const rebirthPerks: Record<string, number> = {};
  if (r.rebirthPerks && typeof r.rebirthPerks === "object") {
    for (const [k, v] of Object.entries(r.rebirthPerks)) {
      const lv = nonNegInt(v);
      if (lv > 0 && REBIRTH_PERKS.some((p) => p.id === k))
        rebirthPerks[k] = lv;
    }
  }
  const earnedTotal = overflowed(r.stats?.earned)
    ? COIN_CAP
    : clampCoin(
        ((r.stats?.earned ?? 0) * (version < 10 ? 100 : 1)) / denomination);
  const lifeEarned = overflowed(r.lifeEarned)
    ? COIN_CAP
    : typeof r.lifeEarned === "number" && Number.isFinite(r.lifeEarned)
      ? clampCoin(Math.floor(r.lifeEarned / denomination))
      : clampCoin(Math.floor(earnedTotal));
  const ownedList = (
    rawList: unknown, valid: (id: string) => boolean, always: string[],
  ): string[] => {
    const out = new Set<string>(always);
    if (Array.isArray(rawList))
      for (const id of rawList)
        if (typeof id === "string" && valid(id)) out.add(id);
    return [...out];
  };
  const wornSkin = SKINS.some((sk) => sk.id === r.skin)
    ? (r.skin as string)
    : "akagitsune";
  const ownedSkins = ownedList(
    r.ownedSkins, (id) => SKINS.some((sk) => sk.id === id),
    ["akagitsune", wornSkin],
  );
  const ownedPets = ownedList(
    r.ownedPets, (id) => PETS.some((p) => p.id === id), ["none"],
  );
  const ownedEffects = ownedList(
    r.ownedEffects, (id) => EFFECTS.some((e) => e.id === id), ["none"],
  );
  const ownedHats = ownedList(
    r.ownedHats, (id) => HATS.some((h) => h.id === id), ["none"],
  );
  const ownedOutfits = ownedList(
    r.ownedOutfits, (id) => OUTFITS.some((o) => o.id === id), ["none"],
  );
  const ownedWeapons = ownedList(
    r.ownedWeapons, (id) => WEAPONS.some((w) => w.id === id), ["pachinko"],
  );
  const weaponLv: Record<string, number> = {};
  if (r.weaponLv && typeof r.weaponLv === "object")
    for (const [k, v] of Object.entries(r.weaponLv)) {
      const lv = nonNegInt(v);
      if (lv > 0 && WEAPONS.some((w) => w.id === k)) weaponLv[k] = lv;
    }
  return {
    v: 29,
    coins,
    upgrades,
    perks,
    unit,
    ghostSpeed,
    unlocked: [...unlockedSet].sort((a, b) => a - b),
    cleared,
    seals,
    crown: !!r.crown,
    hiddenFound,
    discovered: [...discoveredSet].sort((a, b) => a - b),
    // priceSeen: stored from v29; older saves infer this
    // life's climb from what this life bought/recorded
    // (stamps, foxes, refinements, best times all reset
    // at rebirth) — remembered techniques and clears do
    // not count, so a fresh life's prices sit at the foot
    priceSeen: (() => {
      if (Array.isArray(r.priceSeen)) {
        const seen = new Set<number>([1]);
        for (const id of r.priceSeen)
          if (id >= 1 && id <= 8) seen.add(id);
        return [...seen].sort((a, b) => a - b);
      }
      const seen = new Set<number>([1]);
      for (const rec of [unit, ghosts, ghostSpeed])
        for (const [k, v] of Object.entries(rec))
          if (v > 0) seen.add(Number(k));
      for (const [k, v] of Object.entries(perks)) {
        if (v <= 0) continue;
        const def = PERKS.find((p) => p.id === k);
        if (def) seen.add(def.stage);
      }
      if (r.best && typeof r.best === "object" && !layoutChanged)
        for (const k of Object.keys(r.best)) {
          const n = Number(k);
          if (n >= 1 && n <= 7) seen.add(n);
        }
      return [...seen].sort((a, b) => a - b);
    })(),
    best: sanitizeBest(layoutChanged || movesChanged || paceChanged
      ? {}
      : r.best && typeof r.best === "object"
        ? version < 27
          ? // v27 rebuilt every course and moved floor 1's
            // hall to its left side: best TIMES carry over
            // (shadow-fox income is untouched), but the old
            // recordings run routes that no longer exist,
            // so they are cleared until a new best is set
            Object.fromEntries(
              Object.entries(r.best).map(([k, rec]) => [
                k,
                { time: rec.time, rec: [] },
              ]),
            )
          : version < 19
          ? Object.fromEntries(
              Object.entries(r.best).map(([k, rec]) => [
                k,
                {
                  time: rec.time,
                  rec: (rec.rec ?? []).map((pt) => [
                    pt[0] !== undefined && pt[0] > 740
                      ? Math.min(1480, 740 + (pt[0] - 740) * 0.84)
                      : (pt[0] ?? 740),
                    pt[1] ?? 0,
                    pt[2] ?? 1,
                  ]),
                },
              ]),
            )
          : version === 22
            ? // v22 briefly flipped the tower to run right-to-left;
              // v23 restores the left-to-right main route, so a
              // recording made in the flipped tower mirrors back
              // (x -> 2600 - x, facing flipped). Older recordings
              // were already left-to-right and stay as they are
              Object.fromEntries(
                Object.entries(r.best).map(([k, rec]) => [
                  k,
                  {
                    time: rec.time,
                    rec: (rec.rec ?? []).map((pt) => [
                      2600 - (pt[0] ?? 0),
                      pt[1] ?? 0,
                      -(pt[2] ?? 1),
                    ]),
                  },
                ]),
              )
            : version < 26
              ? // v26: the tower leans east like a staircase,
                // each floor 460px further right; recordings
                // shift with their floor (and up, for saves
                // older than the taller floors)
                Object.fromEntries(
                  Object.entries(r.best).map(([k, rec]) => {
                    const id = Number(k);
                    const per = version < 24 ? 730 : version < 25 ? 450 : 0;
                    const shiftY = -per * (id === 7 ? 7 : Math.max(0, id - 1));
                    const shiftX = FLOOR_OFF[id] ?? 0;
                    return [
                      k,
                      {
                        time: rec.time,
                        rec: (rec.rec ?? []).map((pt) => [
                          (pt[0] ?? 0) + shiftX,
                          (pt[1] ?? 0) + shiftY,
                          pt[2] ?? 1,
                        ]),
                      },
                    ];
                  }),
                )
              : version < 25
              ? // floors grew taller again (1500 -> 1950px in
                // v25, 1220 -> 1500 in v24) so the roof trial
                // above each hall fits under the next slab;
                // recordings shift up with their floor
                Object.fromEntries(
                  Object.entries(r.best).map(([k, rec]) => {
                    const id = Number(k);
                    const per = version < 24 ? 730 : 450;
                    const shift = -per * (id === 7 ? 7 : Math.max(0, id - 1));
                    return [
                      k,
                      {
                        time: rec.time,
                        rec: (rec.rec ?? []).map((pt) => [
                          pt[0] ?? 0,
                          (pt[1] ?? 0) + shift,
                          pt[2] ?? 1,
                        ]),
                      },
                    ];
                  }),
                )
              : r.best
        : {}),
    ghosts,
    playerName:
      typeof r.playerName === "string"
        ? r.playerName.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16)
        : "",
    rebirths: nonNegInt(r.rebirths),
    shards: nonNegInt(r.shards),
    totalShards: Math.max(nonNegInt(r.totalShards), nonNegInt(r.shards)),
    rebirthPerks,
    lifeEarned,
    stats: {
      clears: r.stats?.clears ?? 0,
      lowerClears: r.stats?.lowerClears ?? 0,
      earned: earnedTotal,
      bonks: r.stats?.bonks ?? 0,
      summons: r.stats?.summons ?? 0,
    },
    muted: !!r.muted,
    glideAuto: r.glideAuto !== false, // old saves start ON
    techOff: Array.isArray(r.techOff)
      ? r.techOff.filter((id: unknown) =>
          ["double", "triple", "dash", "wallkick"].includes(id as string))
      : [],
    skin: wornSkin,
    ownedSkins,
    pet: ownedPets.includes(r.pet as string) ? (r.pet as string) : "none",
    ownedPets,
    effect: ownedEffects.includes(r.effect as string)
      ? (r.effect as string)
      : "none",
    ownedEffects,
    hat: ownedHats.includes(r.hat as string) ? (r.hat as string) : "none",
    ownedHats,
    outfit: ownedOutfits.includes(r.outfit as string)
      ? (r.outfit as string)
      : "none",
    ownedOutfits,
    // saves from before the permanent-unlock flag: anyone
    // who cleared floor 2, reached floor 3, or already owns
    // shop goods had the shop open — keep it open for them,
    // rebirth or not
    shopUnlockedEver:
      r.shopUnlockedEver === true ||
      cleared.includes(2) ||
      [...discoveredSet].some((id) => id >= 3) ||
      ownedSkins.length > 1 || ownedPets.length > 1 ||
      ownedEffects.length > 1 || ownedHats.length > 1 ||
      ownedOutfits.length > 1 || ownedWeapons.length > 1 ||
      nonNegInt(r.hpLv) > 0 || nonNegInt(r.bootsLv) > 0 ||
      nonNegInt(r.featherLv) > 0 ||
      Object.keys(weaponLv).length > 0,
    altarLv: nonNegInt(r.altarLv),
    altarDonated: nonNegInt(r.altarDonated),
    summitClears: nonNegInt(r.summitClears),
    weapon: ownedWeapons.includes(r.weapon as string)
      ? (r.weapon as string)
      : "pachinko",
    weapon2:
      typeof r.weapon2 === "string" &&
      r.weapon2 !== r.weapon &&
      ownedWeapons.includes(r.weapon2)
        ? r.weapon2
        : "",
    ownedWeapons,
    weaponLv,
    hpLv: nonNegInt(r.hpLv),
    bootsLv: nonNegInt(r.bootsLv),
    featherLv: nonNegInt(r.featherLv),
    pvpKills: nonNegInt(r.pvpKills),
    pvpDeaths: nonNegInt(r.pvpDeaths),
    caches: Array.isArray(r.caches)
      ? r.caches.filter((x): x is string => typeof x === "string")
      : [],
    starShards: Array.isArray(r.starShards)
      ? r.starShards.filter((x): x is string => typeof x === "string")
      : [],
    raceKart:
      typeof r.raceKart === "string" &&
      RACE_KARTS.some((k) => k.id === r.raceKart) &&
      (Array.isArray(r.ownedRaceKarts) && r.ownedRaceKarts.includes(r.raceKart) ||
        r.raceKart === "standard")
        ? r.raceKart
        : "standard",
    ownedRaceKarts: ownedList(
      r.ownedRaceKarts, (id) => RACE_KARTS.some((k) => k.id === id),
      ["standard"],
    ),
    raceTire:
      typeof r.raceTire === "string" &&
      RACE_TIRES.some((t) => t.id === r.raceTire) &&
      (Array.isArray(r.ownedRaceTires) && r.ownedRaceTires.includes(r.raceTire) ||
        r.raceTire === "standard")
        ? r.raceTire
        : "standard",
    ownedRaceTires: ownedList(
      r.ownedRaceTires, (id) => RACE_TIRES.some((t) => t.id === id),
      ["standard"],
    ),
    raceKite:
      typeof r.raceKite === "string" &&
      RACE_KITES.some((k) => k.id === r.raceKite) &&
      (Array.isArray(r.ownedRaceKites) && r.ownedRaceKites.includes(r.raceKite) ||
        r.raceKite === "standard")
        ? r.raceKite
        : "standard",
    ownedRaceKites: ownedList(
      r.ownedRaceKites, (id) => RACE_KITES.some((k) => k.id === id),
      ["standard"],
    ),
    raceTrack:
      typeof r.raceTrack === "string" &&
      RACE_TRACKS.some((t) => t.id === r.raceTrack) &&
      (Array.isArray(r.ownedRaceTracks) && r.ownedRaceTracks.includes(r.raceTrack) ||
        r.raceTrack === "stardust")
        ? r.raceTrack
        : "stardust",
    ownedRaceTracks: ownedList(
      r.ownedRaceTracks, (id) => RACE_TRACKS.some((t) => t.id === id),
      ["stardust"],
    ),
    ...(() => {
      const ownedPlayGear = ownedList(
        r.ownedPlayGear, (id) => PLAY_GEAR.some((g) => g.id === id),
        PLAY_KIND_IDS.map((k) => defaultPlayGear(k)),
      );
      const rawGear = (r.playGear && typeof r.playGear === "object")
        ? r.playGear as Record<string, unknown> : {};
      const playGear: Record<string, string> = {};
      for (const kind of PLAY_KIND_IDS) {
        const id = rawGear[kind];
        playGear[kind] = typeof id === "string" &&
          ownedPlayGear.includes(id) && playGearById(id).kind === kind
          ? id : defaultPlayGear(kind);
      }
      const numRec = (raw: unknown): Record<string, number> => {
        const out: Record<string, number> = {};
        if (raw && typeof raw === "object")
          for (const kind of PLAY_KIND_IDS) {
            const v = (raw as Record<string, unknown>)[kind];
            if (typeof v === "number" && Number.isFinite(v) && v > 0)
              out[kind] = Math.floor(v);
          }
        return out;
      };
      return {
        playGear,
        ownedPlayGear,
        playBest: numRec(r.playBest),
        playPlays: numRec(r.playPlays),
        playEarned: typeof r.playEarned === "number" &&
          Number.isFinite(r.playEarned) ? clampCoin(r.playEarned) : 0,
        playRating: typeof r.playRating === "number" &&
          Number.isFinite(r.playRating)
          ? Math.max(100, Math.min(4000, Math.round(r.playRating))) : 1500,
        playWins: nonNegInt(r.playWins),
        playLosses: nonNegInt(r.playLosses),
        playDraws: nonNegInt(r.playDraws),
        playStreak: nonNegInt(r.playStreak),
        playBestStreak: nonNegInt(r.playBestStreak),
        ownedPlayCollection: ownedList(
          r.ownedPlayCollection,
          (id) => PLAY_COLLECTION.some((c) => c.id === id),
          [],
        ),
        gambleItems: (() => {
          const out: Record<string, number> = {};
          if (r.gambleItems && typeof r.gambleItems === "object")
            for (const item of GAMBLE_ITEMS) {
              const v = (r.gambleItems as Record<string, unknown>)[item.id];
              if (typeof v === "number" && Number.isFinite(v) && v > 0)
                out[item.id] = Math.floor(v);
            }
          return out;
        })(),
      };
    })(),
    quality:
      r.quality === "light" || r.quality === "performance" ||
        r.quality === "normal" || r.quality === "pretty"
        ? r.quality
        : (r.quality as string) === "standard"
          ? "normal" // the old 標準 returns as 普通
          : "auto",
    // any scale learned under the old adaptive policy is
    // discarded: きれいMAX always supersamples at full strength
    prettyScale: PRETTY_SCALE,
    savedAt: typeof r.savedAt === "number" ? r.savedAt : 0,
    ghostRate:
      typeof r.ghostRate === "number" && Number.isFinite(r.ghostRate)
        ? clampCoin(r.ghostRate)
        : 0,
  };
}

export interface HudState {
  coins: number;
  abilities: { id: string; name: string; owned: boolean; on: boolean }[];
  worldPos: number; // 0 = foot of the tower, 1 = summit
  floorId: number; // 1..6 stages, 7 hidden, 8 summit, 9 arena
  place: string;
  objective: string;
  emblems: number; // 0..6
  cleared: number[]; // stages cleared — teleport is open to these
  sealsTotal: number; // 0..18
  crown: boolean;
  hiddenFound: boolean;
  discovered: number[]; // areas emerged into; the rest stay unnamed
  starShards: number; // 星のかけら found this life (no total shown)
  inCourse: boolean;
  courseId: number; // active course, 0 outside a lap
  courseName: string;
  timer: number;
  best: number | null;
  par: number | null;
  swift: number | null; // swift-seal threshold in seconds
  deaths: number;
  ghostsTotal: number;
  ghostRate: number; // coins per minute from all shadow foxes
  progress: number; // 0..1 in course
  // rebirth: lives lived, shards in hand, the permanent coin
  // multiplier from every shard ever earned, what rebirthing
  // right now would yield, and the permanent blessings on offer
  rebirths: number;
  shards: number;
  totalShards: number;
  rebirthMul: number;
  rebirthGain: number;
  skin: string;
  pet: string;
  effect: string;
  hat: string;
  outfit: string;
  ownedSkins: string[];
  ownedPets: string[];
  ownedEffects: string[];
  ownedHats: string[];
  ownedOutfits: string[];
  raceKart: string;
  ownedRaceKarts: string[];
  raceTire: string;
  ownedRaceTires: string[];
  raceKite: string;
  ownedRaceKites: string[];
  raceTrack: string;
  ownedRaceTracks: string[];
  playGear: Record<string, string>;
  ownedPlayGear: string[];
  playBest: Record<string, number>;
  playPlays: Record<string, number>;
  playEarned: number;
  playRating: number;
  playWins: number;
  playLosses: number;
  playDraws: number;
  playStreak: number;
  playBestStreak: number;
  ownedPlayCollection: string[];
  gambleItems: Record<string, number>;
  interact: string; // label of the door/stall in reach, "" when none
  emoteName: string; // the current skin+pet greeting, for the button
  // equipped gear totals (jump already capped)
  gearSpeed: number;
  gearJump: number;
  gearCoin: number;
  // 星屑の祭壇 (endgame coin sink): level, total offered,
  // and the price of the next offering
  altarLv: number;
  altarDonated: number;
  altarCost: number;
  // PvP arena: equipped weapon, arsenal, strengthening and
  // 体力強化 levels, and the live fight state (hp is the
  // server's word; respawnIn counts down while knocked out)
  weapon: string;
  weapon2: string; // second held weapon, "" when empty
  ownedWeapons: string[];
  weaponLv: Record<string, number>;
  hpLv: number;
  bootsLv: number;
  featherLv: number;
  inArena: boolean;
  inPractice: boolean;
  duelUnlocked: boolean; // 決闘場 opens once stage 3 is reached
  shopUnlocked: boolean; // ショップ opens once floor 2 is cleared
  secret: {
    unlocked: boolean;
    owned: boolean;
    conditions: { label: string; done: boolean; detail: string }[];
  };
  arenaMode: ArenaMode; // who the arena fight is against
  weaponRule: WeaponRule; // 自由 / 銃だけ / 剣だけ
  teamSize: number; // team battle size, 1..4
  // rated match: my rating record and the live pairing state
  rating: number;
  ratedWins: number;
  ratedLosses: number;
  matchState: string; // "" | "waiting" | "matched" | "finished"
  opponentName: string;
  opponentRating: number;
  onlineLocked: boolean; // online match running: cannot leave
  crouching: boolean;
  glideAuto: boolean; // V-key switch: airborne ↑ opens the wings
  bondStage: number; // 0 crouch .. 4 asleep with the pet
  matchScore: string; // live match score, "" outside a match
  countdown: number; // 3/2/1 before a duel starts, 0 otherwise
  waitIn: number; // seconds until CPU fallback while seeking an opponent, 0 otherwise
  specMode: string; // spectate camera: "all" | "follow" | "free"
  specTarget: string; // followed fighter's name, "" when none
  specZoom: number; // spectate zoom percent
  duelHp: number; // skin duel performance: extra max HP
  duelAtk: number; // skin duel performance: attack +%
  duelDef: number; // skin duel performance: damage taken -%
  cpuDifficulty: number; // 0 弱い .. 3 鬼
  cpuCount: number; // CPU fighters in the arena right now
  lapPayout: number; // estimated payout of one lap on this floor
  lapPerMin: number; // estimated coins/min repeating that lap
  hp: number;
  maxHp: number;
  pvpKills: number;
  pvpDeaths: number;
  pvpScore: number;
  pvpStreak: number;
  respawnIn: number; // seconds until revival, 0 while alive
  arenaCount: number; // fighters in the arena right now
  quality: QualityMode;
  fps: number; // measured frame rate while playing (0 before start)
  // fast-renderer diagnostics for the settings screen: the
  // internal resolution it settled on, measured draw/update
  // cost, and how many static scenery tiles are cached
  renderScale: number;
  drawMs: number;
  updateMs: number;
  cacheTiles: number;
  rebirthPerks: {
    id: string;
    name: string;
    desc: string;
    total: string;
    lv: number;
    cost: number; // in shards
    once: boolean; // one-time blessing, already bought = done
  }[];
  // bulk buying for the repeatable workshop block the fox
  // is standing by: exact sequential totals for x10 / x100 /
  // as-many-as-affordable, quoted before paying
  bulk: BulkInfo | null;
  // the workshop speech bubble is on screen: DOM furniture
  // at the right edge (the tower mini-map) steps aside so
  // it never covers the bubble's words
  bubble: boolean;
}

export interface BulkOption {
  count: number;
  total: number; // exact sum of the sequential prices
  next: number; // price of the one after the batch
  affordable: boolean;
}
export interface BulkInfo {
  kind: string;
  ref: string;
  title: string;
  current: number; // level, or fox count
  unit: string; // "Lv" or "体"
  purse: number;
  options: BulkOption[];
}

// Another player in the tower right now, as the server last
// reported them; the game smooths their fox between heartbeats.
export interface OnlinePlayerView {
  id: string;
  name: string;
  skin: string;
  pet: string;
  hat: string;
  outfit: string;
  x: number;
  y: number;
  facing: number;
  pose: string;
  place: string;
  emote: string;
  emoteAt: number;
  emblems: number;
  crown: boolean;
}

// PvP arena state as the server referees it, delivered with
// every presence heartbeat: my hp/score, the other fighters,
// the shots fired since the last poll, and hit/KO events.
export interface PvpFighterView {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  weapon: string;
  weaponLv: number;
  kills: number;
  deaths: number;
  score: number;
  dead: boolean;
  team?: number;
  mode?: string;
  spawnSlot?: number; // symmetric formation slot from the server
  ageMs?: number; // heartbeat age: a silent fighter is disconnecting
}
export interface PvpShotView {
  id: number;
  shooterId: string;
  weapon: string;
  weaponLv: number;
  x: number;
  y: number;
  angle: number;
  at: number;
}
export interface PvpEventView {
  id: number;
  kind: string; // "hit" | "ko"
  actorId: string;
  targetId: string;
  actorName: string;
  targetName: string;
  dmg: number;
  weapon: string;
  at: number;
}
export interface PvpStateView {
  hp: number;
  maxHp: number;
  kills: number;
  deaths: number;
  score: number;
  streak: number;
  respawnAt: number;
  invulnUntil: number;
  players: PvpFighterView[];
  duelFull?: boolean;
  team?: number;
  mode?: string;
  rating?: number;
  ratedWins?: number;
  ratedLosses?: number;
  matchState?: string;
  opponentName?: string;
  opponentRating?: number;
  opponentId?: string;
  ratingDelta?: number;
  matchResult?: string; // "win" | "loss" | ""
  ratedCpuAck?: boolean; // rated CPU result received, stop resending
  matchKills?: number;
  opponentMatchKills?: number;
  // symmetric spawns, assigned by the server: my formation
  // slot, the mirror pair for a 1v1 start, the pair my next
  // respawn uses, and every fighter currently waiting to
  // respawn (so the killer can re-place opposite them)
  spawnSlot?: number;
  spawnPair?: number;
  respawnPair?: number;
  resolvedAt?: number;
  respawns?: {
    id: string; at: number; pair: number; slot: number; team: number;
  }[];
  shots: PvpShotView[];
  events: PvpEventView[];
  shotLatest: number;
  eventLatest: number;
}

// A rival's recorded run, raced side by side in its course:
// the ghost replays at its own pace from the lap timer.
export interface RivalGhost {
  playerId: string;
  name: string;
  skin: string;
  courseId: number;
  time: number;
  rec: number[][]; // [x, y, facing] every 0.08s
}

interface Callbacks {
  onHud: (h: HudState) => void;
  onToast: (msg: string) => void;
  onSave: (s: SaveData) => void;
  onOffline: (amount: number) => void;
  // a lap just cleared: the app submits the time and ghost
  // recording to the online ranking
  onCourseClear?: (courseId: number, time: number, rec: number[][]) => void;
  // the 転 block in the first workshop was head-butted: open the
  // rebirth panel (the pause screen, scrolled to it)
  onOpenRebirth: () => void;
  // a door / stall in the gathering hall was used
  onOpenPanel?: (kind: "shop" | "trade" | "wardrobe" | "arena" | "race" | "play") => void;
  // the greeting pose was played; the app broadcasts it
  onEmote?: (text: string) => void;
  // a shot was fired or a hit landed on me in an online
  // duel: the app flushes the sync at once instead of
  // waiting for the next heartbeat, so the bullet (and
  // the hitmarker) crosses the wire with only the RTT
  // of lag, not up to a heartbeat interval more
  onPvpOutbox?: () => void;
}

// ---------- definitions ----------

export interface AbilityDef {
  id: string;
  name: string;
  short: string; // HUD chip label
  desc: string; // what changes, in plain words
  how: string; // the exact input
  where: string; // the obstacle in the next stage that needs it
  cost: number;
  soldAt: number; // stage whose workshop sells it
  requiredFor: number; // stage that cannot be cleared without it
}

// One technique is sold in each stage's workshop (floors 1-5).
// Taking it clears that floor and unlocks the west move door to
// the next stage; the same move is then the satisfying way
// through the next stage's own wall, tunnel, glide sea or
// chimney, which is shaped so only this move can pass it.
// Every technique is a new move, learned once at a fixed strength
// — never a percentage on run speed or jump height, which stay
// exactly as they are from the first run to the last. The icon
// is carved into the obstacle that only that move can pass.
// Techniques are priced to make the player hesitate — a lap
// starts out paying about thirty coins against a 90万-coin
// 二段ジャンプ — so the road to each one runs through reward
// stamps multiplying the payout, shadow foxes and refinements
// bought along the way. Those repeatable prices start within
// reach, then inflate violently from the second purchase on
// (the wider the effect, the steeper), never cap, and never
// rise because income grew: a tag climbs only with its own
// levels and the discovered stage's price level.
export const ABILITIES: AbilityDef[] = [
  {
    id: "double", name: "二段ジャンプ", short: "二段",
    cost: 900000, soldAt: 1, requiredFor: 2,
    desc: "空中でもう一度跳べる",
    how: "空中で↑をもう一度",
    where: "覚えると進むドアが開く。次の高い壁は二段で越える",
  },
  {
    id: "triple", name: "三段ジャンプ", short: "三段",
    cost: 1100000, soldAt: 2, requiredFor: 3,
    desc: "空中で合計2回跳べる",
    how: "空中で↑を2回",
    where: "覚えると進むドアが開く。次の結晶の壁は三段で越える",
  },
  {
    id: "dash", name: "ダッシュ", short: "ダッシュ",
    cost: 1300000, soldAt: 3, requiredFor: 4,
    desc: "横へ一気に飛び出す",
    how: "Shift／ダッシュボタン",
    where: "覚えると進むドアが開く。次の長いトゲ床はダッシュで渡る",
  },
  {
    id: "glide", name: "滑空", short: "滑空",
    cost: 1500000, soldAt: 4, requiredFor: 5,
    desc: "翼で滑り、急降下を上昇に変える",
    how: "落下中に↑、↓で急降下、↑で上昇",
    where: "覚えると進むドアが開く。次のトゲの海を滑って渡る",
  },
  {
    id: "wallkick", name: "壁キック", short: "壁キック",
    cost: 1700000, soldAt: 5, requiredFor: 6,
    desc: "壁を蹴って登れる",
    how: "壁で↑（押し続けると蹴り続ける）",
    where: "覚えると進むドアが開く。次の煙突は壁キックで登る",
  },
];

export interface PerkDef {
  id: string;
  name: string;
  desc: string;
  stage: number;
  base: number; // price of the first level
  // price growth per level, scaled to how wide the enhancement
  // is: a +25% refinement inflates far faster than a +6% one,
  // and discounts that bend every price inflate fastest of all
  growth: number;
}

// Workshop refinements, spread over the six stages, each leveled
// many times. Every one of them grows the coin economy (or, for the
// star feather, catches a fall) — none of them touches run speed,
// jump height or any other part of how the body moves. The wider
// a refinement's effect, the more violently its price inflates:
// +6% creeps, +25% leaps, and the discount札 that bend every
// price in the workshop leap highest of all.
export const PERKS: PerkDef[] = [
  // まるもうけ袋 is the body's own engine, so it compounds like
  // the stamp (x1.35 a level, every stage, own laps only) at a
  // price that makes running laps yourself clearly out-pay
  // leaving the work to shadow foxes
  { id: "coinbag", name: "まるもうけ袋", desc: "自分のクリア報酬 1段ごとに×1.35", stage: 1, base: 240, growth: 2.95 },
  { id: "fortune", name: "幸運の小判", desc: "試練の報酬 +8%", stage: 1, base: 1200, growth: 2.35 },
  { id: "shadowbell", name: "影の鈴", desc: "影狐の持ち帰り +10%", stage: 1, base: 1100, growth: 2.50 },
  { id: "timebonus", name: "韋駄天の褒美", desc: "速さの褒美 +15%", stage: 1, base: 300, growth: 2.55 },
  { id: "recordpen", name: "記録の羽ペン", desc: "最速を塗り替えたときの褒美が増える", stage: 2, base: 720, growth: 2.75 },
  { id: "merchant", name: "商いの札", desc: "工房の値段が少しずつ下がる", stage: 2, base: 800, growth: 3.20 },
  { id: "firstbonus", name: "開拓の札", desc: "初めてのクリアの褒美 +25%", stage: 2, base: 640, growth: 2.55 },
  { id: "moonseal", name: "月影の札", desc: "留守のあいだの持ち帰り +25%", stage: 3, base: 540, growth: 2.55 },
  { id: "sealbonus", name: "印の小判", desc: "新しい印を取るたび、コインをもらえる", stage: 3, base: 456, growth: 2.50 },
  { id: "ghostcall", name: "影狐の呼び声", desc: "影狐を呼ぶ値段が少しずつ下がる", stage: 3, base: 420, growth: 2.95 },
  { id: "unitcraft", name: "刻印の匠", desc: "報酬の刻印の値段が少しずつ下がる", stage: 4, base: 340, growth: 3.05 },
  { id: "emblembonus", name: "紋章の加護", desc: "紋章1つにつき、すべてのコイン +2%", stage: 4, base: 360, growth: 2.60 },
  { id: "luck", name: "宝探しの札", desc: "クリアのとき、たまに報酬が増える", stage: 4, base: 350, growth: 2.60 },
  { id: "starfeather", name: "星の羽", desc: "試練で落ちても、回数分だけ受け止める", stage: 5, base: 420, growth: 2.45 },
  { id: "ghostnest", name: "影狐の巣", desc: "影狐の持ち帰り +6%", stage: 5, base: 420, growth: 2.55 },
  { id: "crownstamp", name: "王冠の刻印", desc: "すべてのコイン +10%", stage: 6, base: 400, growth: 3.00 },
  { id: "shadowclone", name: "影分身の札", desc: "影狐の持ち帰り +8%", stage: 6, base: 360, growth: 2.65 },
  { id: "stardust", name: "星屑の小判", desc: "すべてのコイン +12%", stage: 7, base: 300, growth: 3.05 },
  { id: "foxstar", name: "星狐の首輪", desc: "影狐の持ち帰り +12%", stage: 7, base: 270, growth: 2.60 },
  { id: "lapbell", name: "周回の鈴", desc: "速さの褒美 +20%", stage: 7, base: 240, growth: 2.65 },
];

export const perkById = (id: string): PerkDef =>
  PERKS.find((p) => p.id === id) ?? (PERKS[0] as PerkDef);
export const perksForStage = (stage: number): PerkDef[] =>
  PERKS.filter((p) => p.stage === stage);

// まるもうけ袋: each level multiplies the fox's own clear reward
// by another x1.35, compounding — the active-play counterpart to
// the per-stage stamp, which the shadow foxes share
export const coinbagMul = (lv: number) => clampMul(Math.pow(1.35, lv));

// ---------- rebirth （転生） ----------

// Permanent blessings bought with 星の欠片. Like everything else
// in the tower they level forever with no ceiling, only a price
// in shards that climbs with every level — widest effect,
// steepest climb. None of them touches run speed or jump height;
// they grow the coin economy of every life to come.
export interface RebirthPerkDef {
  id: string;
  name: string;
  desc: string;
  baseCost: number; // shards for the first level
  growth: number; // shard-price growth per level
  once?: boolean; // one-time blessing: bought once, kept forever
}

export const REBIRTH_PERKS: RebirthPerkDef[] = [
  { id: "hoshi", name: "星の加護", desc: "すべてのコイン +15%", baseCost: 1, growth: 2.4 },
  { id: "kage", name: "影の記憶", desc: "影狐の持ち帰り +15%", baseCost: 1, growth: 2.3 },
  { id: "shonin", name: "商いの記憶", desc: "工房の値段が少しずつ下がる", baseCost: 2, growth: 2.5 },
  { id: "mochikoshi", name: "持ち越しの袋", desc: "転生のとき持っているコインの5%を持ち越せる（1段ごと・100%を超えた分は上乗せ）", baseCost: 2, growth: 2.2 },
  { id: "kokuin", name: "刻印の記憶", desc: "全階の報酬刻印が1段つく（買った瞬間と転生直後、ステージで買った刻印に上乗せ）", baseCost: 3, growth: 2.6 },
  { id: "hajime", name: "はじまりの財布", desc: "一回限り。転生直後からコイン3万枚を持って始める", baseCost: 2, growth: 1, once: true },
  { id: "waza-double", name: "二段の記憶", desc: "一回限り。転生直後から二段ジャンプを覚えている", baseCost: 3, growth: 1, once: true },
  { id: "waza-triple", name: "三段の記憶", desc: "一回限り。転生直後から三段ジャンプを覚えている", baseCost: 6, growth: 1, once: true },
  { id: "waza-dash", name: "ダッシュの記憶", desc: "一回限り。転生直後からダッシュを覚えている", baseCost: 10, growth: 1, once: true },
  { id: "waza-glide", name: "滑空の記憶", desc: "一回限り。転生直後から滑空を覚えている", baseCost: 14, growth: 1, once: true },
  { id: "waza-wallkick", name: "壁キックの記憶", desc: "一回限り。転生直後から壁キックを覚えている", baseCost: 18, growth: 1, once: true },
];

export const rebirthPerkCost = (def: RebirthPerkDef, lv: number) => {
  const raw = def.baseCost * Math.pow(def.growth, lv);
  return Number.isFinite(raw)
    ? Math.max(1, Math.ceil(raw))
    : COIN_CAP;
};

// every shard ever earned permanently multiplies all coin income
// by another +20% of the base — spending shards never lowers it
export const rebirthMultiplier = (totalShards: number) =>
  clampMul(1 + 0.2 * totalShards);

export function rebirthPerkTotalText(id: string, lv: number): string {
  switch (id) {
    case "hoshi": return `すべてのコイン +${fmtShort(15 * lv)}%`;
    case "kage": return `影狐の持ち帰り +${fmtShort(15 * lv)}%`;
    case "shonin": return `工房の値段 −${pctOff(0.06, lv)}%`;
    case "mochikoshi": {
      const pct = 5 * lv;
      return pct <= 100
        ? `コインの${fmtShort(pct)}%を持ち越し`
        : `コインの${fmtShort(pct)}%を持ち越し（全額＋${fmtShort(pct - 100)}%上乗せ）`;
    }
    case "kokuin": return `全階の報酬刻印に +${fmtShort(lv)}段（ステージの刻印に上乗せ）`;
    case "hajime": return lv > 0 ? "転生直後にコイン3万枚" : "未購入";
    case "waza-double": return lv > 0 ? "二段ジャンプ習得済みで開始" : "未購入";
    case "waza-triple": return lv > 0 ? "三段ジャンプ習得済みで開始" : "未購入";
    case "waza-dash": return lv > 0 ? "ダッシュ習得済みで開始" : "未購入";
    case "waza-glide": return lv > 0 ? "滑空習得済みで開始" : "未購入";
    case "waza-wallkick": return lv > 0 ? "壁キック習得済みで開始" : "未購入";
    default: return `Lv${fmtShort(lv)}`;
  }
}

export interface CourseDef {
  id: number;
  name: string;
  short: string;
  par: number; // seconds; the speed reward is strict against this
  base: number; // clear payout at reward-stamp Lv0
  color: string;
  desc: string; // emblem name
  floorY: number;
}

// One stage per floor, with generous spacing everywhere: a wide
// workshop, long platforms, a high ceiling. Floors are far apart so
// no stage crowds the one above it.
const HUB_Y = 700; // first floor, at the foot of the tower
const FLOOR_H = 1950; // tall enough that the roof trial
// above each hall fits under the next floor's slab
const STAGE_Y: Record<number, number> = {
  1: HUB_Y,
  2: HUB_Y - FLOOR_H,
  3: HUB_Y - FLOOR_H * 2,
  4: HUB_Y - FLOOR_H * 3,
  5: HUB_Y - FLOOR_H * 4,
  6: HUB_Y - FLOOR_H * 5,
};
const TOP_Y = HUB_Y - FLOOR_H * 6;
const HIDDEN_Y = TOP_Y - FLOOR_H; // 星屑の隠し回廊, above the summit
const ARENA_Y = HUB_Y + FLOOR_H; // 決闘場, one floor below the tower foot
const PRAC_H = 4550; // practice garden height: room to dive,
const PRAC_Y = ARENA_Y + PRAC_H; // flare, glide-dash and fall safely
export const ARENA_SPAWNS = [240, 900, 1700, 2360];
// spawn candidates across the whole colosseum — ground,
// tiers and centre clouds, each on a real foothold (never on
// a warp pad, a spring or a spike bed). A spawn is picked at
// random from the candidates far enough from every enemy
// (teammates pull the choice toward them); if every candidate
// is close to an enemy, the farthest one wins.
export interface ArenaSpawnPoint { x: number; yOff: number }
export const ARENA_SPAWN_POINTS: ArenaSpawnPoint[] = [
  { x: 180, yOff: 0 }, { x: 480, yOff: 0 }, { x: 900, yOff: 0 },
  { x: 1700, yOff: 0 }, { x: 2120, yOff: 0 }, { x: 2420, yOff: 0 },
  { x: 200, yOff: -140 }, { x: 2400, yOff: -140 },
  { x: 420, yOff: -290 }, { x: 2180, yOff: -290 },
  { x: 610, yOff: -440 }, { x: 1990, yOff: -440 },
  { x: 255, yOff: -590 }, { x: 2345, yOff: -590 },
  { x: 1065, yOff: -170 }, { x: 1535, yOff: -170 },
  { x: 1040, yOff: -330 }, { x: 1560, yOff: -330 },
];
export function pickArenaSpawn(
  enemies: { x: number; yOff: number }[],
  allies: { x: number; yOff: number }[] = [],
  rand: () => number = Math.random,
): ArenaSpawnPoint {
  const dist = (a: ArenaSpawnPoint, b: { x: number; yOff: number }) =>
    Math.hypot(a.x - b.x, a.yOff - b.yOff);
  const scored = ARENA_SPAWN_POINTS.map((pt) => {
    const nearestEnemy = enemies.length
      ? Math.min(...enemies.map((e) => dist(pt, e)))
      : 1e9;
    const nearestAlly = allies.length
      ? Math.min(...allies.map((a) => dist(pt, a)))
      : 1e9;
    return { pt, nearestEnemy, nearestAlly };
  });
  const safe = scored.filter((c) => c.nearestEnemy >= 640);
  if (safe.length === 0) {
    // everyone is close: take the farthest from any enemy
    scored.sort((a, b) => b.nearestEnemy - a.nearestEnemy);
    return (scored[0] as (typeof scored)[number]).pt;
  }
  // among the safe ones, prefer spawning within reach of a
  // teammate (but not on top of them), then randomise
  const weighted = safe.map((c) => ({
    pt: c.pt,
    w: allies.length
      ? 1 + 2.2 * Math.exp(-Math.pow((c.nearestAlly - 420) / 380, 2))
      : 1,
  }));
  const total = weighted.reduce((a, c) => a + c.w, 0);
  let roll = rand() * total;
  for (const c of weighted) {
    roll -= c.w;
    if (roll <= 0) return c.pt;
  }
  return (weighted[weighted.length - 1] as (typeof weighted)[number]).pt;
}
// Symmetric spawn pairs across the arena centre (x=1300):
// a 1v1 start and every respawn put the two fighters on
// mirror footholds facing each other, never one in the
// other's sights at fighting distance. Every pair is at
// least 800px apart, so the anti-respawnkill distance the
// old random spawn promised (>=640px) still holds.
export const ARENA_PAIRS: [ArenaSpawnPoint, ArenaSpawnPoint][] = [
  [{ x: 480, yOff: 0 }, { x: 2120, yOff: 0 }],
  [{ x: 180, yOff: 0 }, { x: 2420, yOff: 0 }],
  [{ x: 900, yOff: 0 }, { x: 1700, yOff: 0 }],
  [{ x: 200, yOff: -140 }, { x: 2400, yOff: -140 }],
  [{ x: 420, yOff: -290 }, { x: 2180, yOff: -290 }],
  [{ x: 610, yOff: -440 }, { x: 1990, yOff: -440 }],
  [{ x: 255, yOff: -590 }, { x: 2345, yOff: -590 }],
];
export const arenaPairPoint = (pair: number, side: number): ArenaSpawnPoint => {
  const p = ARENA_PAIRS[Math.abs(Math.floor(pair)) % ARENA_PAIRS.length] as
    [ArenaSpawnPoint, ArenaSpawnPoint];
  return p[side === 1 ? 1 : 0] as ArenaSpawnPoint;
};
// team formations: slot i on the left mirrors slot i on
// the right, so a 4v4 start is two facing lines
export const ARENA_TEAM_FORMATION: [ArenaSpawnPoint[], ArenaSpawnPoint[]] = [
  [{ x: 480, yOff: 0 }, { x: 200, yOff: -140 },
   { x: 420, yOff: -290 }, { x: 610, yOff: -440 }],
  [{ x: 2120, yOff: 0 }, { x: 2400, yOff: -140 },
   { x: 2180, yOff: -290 }, { x: 1990, yOff: -440 }],
];
// free-for-all formation: eight footholds in four mirror
// pairs, alternating sides by slot
export const ARENA_FFA_FORMATION: ArenaSpawnPoint[] = [
  { x: 180, yOff: 0 }, { x: 2420, yOff: 0 },
  { x: 200, yOff: -140 }, { x: 2400, yOff: -140 },
  { x: 420, yOff: -290 }, { x: 2180, yOff: -290 },
  { x: 610, yOff: -440 }, { x: 1990, yOff: -440 },
];
// Gentle aim assist for guns: the reticle is the player's
// own (mouse / drag / , . keys), but a shot fired with the
// reticle already near an enemy bends a little toward
// where that enemy will be when the bullet arrives — at
// most AIM_ASSIST_MAX radians, only inside a narrow cone
// around the reticle, never a turn toward someone the
// player is not already aiming at. Pure, so the bend can
// be unit-checked; the caller supplies line-of-sight.
export const AIM_ASSIST_CONE = 0.21; // rad around the reticle
export const AIM_ASSIST_MAX = 0.085; // rad of bend, hard cap
export function aimAssistAngle(
  aim: number,
  fromX: number, fromY: number,
  targetX: number, targetY: number,
  targetVx: number, targetVy: number,
  bulletSpeed: number, range: number,
): number | null {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist < 30 || dist > range) return null;
  // strong lead: meet the target most of the way, so a
  // strafing fox is hittable even through online lag —
  // the cone and the bend cap still keep the reticle the
  // player's own (aim at empty air and nothing bends)
  const lead = Math.min(0.55, dist / Math.max(1, bulletSpeed)) * 0.85;
  const want = Math.atan2(dy + targetVy * lead, dx + targetVx * lead);
  // the cone is judged against where the target IS: a
  // fast jumper's lead point can sit outside the cone
  // while the fox itself is right under the reticle, and
  // that is exactly the shot the assist exists to forgive
  let diffNow = Math.atan2(dy, dx) - aim;
  while (diffNow > Math.PI) diffNow -= Math.PI * 2;
  while (diffNow < -Math.PI) diffNow += Math.PI * 2;
  if (Math.abs(diffNow) > AIM_ASSIST_CONE) return null;
  let diff = want - aim;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const bend = Math.max(-AIM_ASSIST_MAX,
    Math.min(AIM_ASSIST_MAX, diff * 0.8));
  return aim + bend;
}
// Slight homing on gunshots, in flight: a bullet already
// headed roughly at a fighter bends a little toward them
// — at most HOMING_TURN_RATE rad/s and HOMING_MAX_TURN
// radians in total (~10 degrees), only while the target
// sits inside HOMING_CONE of the bullet's current heading.
// Aiming at empty air, at a wall, or past someone never
// curves onto them; dodging sideways still dodges. This
// is in addition to the small aim bend at the trigger
// (aimAssistAngle), and manual aim stays manual. Pure,
// so the caps can be unit-checked.
export const HOMING_CONE = 0.38; // rad around the bullet's heading
export const HOMING_TURN_RATE = 0.7; // rad/s
export const HOMING_MAX_TURN = 0.18; // rad, total per bullet
export function homingTurn(
  angle: number, x: number, y: number,
  targetX: number, targetY: number,
  dt: number, turnedSoFar: number,
): number {
  const dx = targetX - x, dy = targetY - y;
  const dist = Math.hypot(dx, dy);
  if (dist < 56) return 0; // point blank: no last-instant swerve
  let diff = Math.atan2(dy, dx) - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > HOMING_CONE) return 0;
  const budget = HOMING_MAX_TURN - Math.abs(turnedSoFar);
  if (budget <= 0) return 0;
  const step = Math.max(-HOMING_TURN_RATE * dt,
    Math.min(HOMING_TURN_RATE * dt, diff));
  return Math.max(-budget, Math.min(budget, step));
}
// Goal touch, judged against what is drawn: the pole
// (gx-4..gx+4, gy-210..gy), the cloth flying east of it
// (gx+4..gx+92, gy-208..gy-162) and the gold ball on top.
// The fox's whole body rect (34x44), swept from the last
// step to this one, must overlap one of those drawn
// rects — passing through the cloth in the air counts,
// brushing the pole counts, and standing anywhere the
// body overlaps the goal ledge counts, edge included.
// Under the bridge never counts: if the feet stayed more
// than 2px below the ledge top for the whole step, the
// fox is under the bridge however close its head pokes
// to the flag's foot. Pure, so geometry can be checked.
export function goalTouched(
  prevCx: number, cx: number, prevPy: number, py: number,
  grounded: boolean,
  goalX: number, goalY: number, ledgeMinX: number, ledgeMaxX: number,
): boolean {
  const feet = py + 44; // PH, declared below
  const prevFeet = prevPy + 44;
  const onLedge = grounded &&
    Math.abs(feet - goalY) < 24 &&
    cx + 17 >= ledgeMinX && cx - 17 <= ledgeMaxX;
  if (onLedge) return true;
  if (Math.min(feet, prevFeet) > goalY + 2) return false;
  const lo = Math.min(prevCx, cx) - 17;
  const hi = Math.max(prevCx, cx) + 17;
  const top = Math.min(prevPy, py);
  const bottom = Math.max(feet, prevFeet);
  const hit = (x0: number, x1: number, y0: number, y1: number) =>
    hi >= x0 && lo <= x1 && bottom >= y0 && top <= y1;
  return (
    hit(goalX - 4, goalX + 4, goalY - 210, goalY) ||
    hit(goalX + 4, goalX + 92, goalY - 208, goalY - 162) ||
    hit(goalX - 11, goalX + 11, goalY - 231, goalY - 209)
  );
}
// who a fighter is to me, for the arena markers: colour
// AND shape carry it (ally = blue circle, enemy = red
// triangle, self = gold diamond) so it reads at a glance
// in every quality mode and without relying on colour
export type Affiliation = "self" | "ally" | "enemy";
export const AFFIL_COLOR: Record<Affiliation, string> = {
  self: "#ffd93b", ally: "#42a5f5", enemy: "#ef5350",
};
export const AFFIL_SYMBOL: Record<Affiliation, string> = {
  self: "◆", ally: "●", enemy: "▼",
};
// warp pads on the two tower roofs: step on one, appear on
// the other — the flank route across the whole pit
export const ARENA_PADS = [
  { x: 322, y: ARENA_Y - 470 },
  { x: 2278, y: ARENA_Y - 470 }, // WORLD_W - 322
];
// The tower climbs like a staircase: every floor sits
// 460px further east than the one below, so the stages
// lean up to the right instead of stacking in a column.
// Geometry is authored floor-local (0..2600) and shifted
// by FLOOR_OFF when the scene is built; the arena and
// practice yard stay at the west foot, 2600 wide.
export const FLOOR_W = 2600;
export const FLOOR_OFF: Record<number, number> = {
  1: 0, 2: 460, 3: 920, 4: 1380, 5: 1840, 6: 2300,
  7: 3220, 8: 2760,
};
const WORLD_W = FLOOR_W + (FLOOR_OFF[7] as number);
export const floorOff = (id: number) => FLOOR_OFF[id] ?? 0;
const SUMMIT_GOAL_X = (FLOOR_OFF[8] as number) + 1700;
// The scene is authored and played left to right: the move
// doors at the far west (return always open; forward locked
// until the floor is cleared — technique taken, or one lap
// where none is sold), then the workshop's upgrade blocks,
// then the sealed trial hall in the middle (its ceiling is
// solid — the goal never leads upward), and the east room
// beyond it. The workshop widened to fit the door row
// without standing on the blocks.
const UPGRADE_R = 736; // workshop's right edge
const WORKSHOP_EDGE = UPGRADE_R; // workshop is x < 736
// workshop spawn, facing right: east of the door row and the
// riddle signpost, west of the first upgrade block, so the
// fox never materialises inside a door or under a block
const SPAWN_X = 356;
// Floor 1 carries the gathering hall on its LEFT side: the
// whole authored floor (doors, workshop, sealed course, east
// room) shifts east by HALL_W and the hall's facilities —
// 衣装の鏡, ショップ, 取引所, 試し跳びの庭, in that order —
// stand in the freed west wing at a wide 220px pitch, clear
// of the move door, the blocks and the course gate. Every
// other floor keeps the authored layout untouched.
const HALL_W = 1180;
const spawnXFor = (id: number) =>
  SPAWN_X + (FLOOR_OFF[id] ?? 0) + (id === 1 ? HALL_W : 0);
const DOOR_RETURN_X = 72; // far-left move door: back, always open
// floor 3 only: the duel gate, in the door row east of the
// return door. Its drawn gate is 88px wide (152..240) and
// its name plate ends at ~249, west of the lower workshop
// row's first card (260..364) — gate, plate and card never
// touch, and the return door's plate ends at ~116.
const DOOR_DUEL_X = 196;
const BLOCK = 52; // workshop block size
// 試練の結界: the course hall on every floor, sealed in
// crimson glass — real walls, not a drawing. West wall with
// the gate gap at its foot (the only way in), east wall
// solid to the floor (no walking out to the right), and a
// ceiling with no opening at all. No arrows are drawn on
// the glass; the walls themselves say where the route is.
const SEAL_X0 = 736; // west wall
const SEAL_X1 = 1616; // east wall
const SEAL_W = 22; // wall thickness
const SEAL_TOP = 1062; // ceiling top, px above the floor
const EAST_X = SEAL_X1 + SEAL_W; // 1638: stair shaft / gathering hall
// outside きれいMAX the backdrop is a pre-painted tile per
// theme (see backdropTile) — one blit, a real sky

// Par times match the rebuilt courses (measured laps run
// 3.4-5.2s at a steady human pace): a clean lap earns a
// solid speed bonus, a genuinely fast one nears the cap,
// and the swift seal (par x 0.78) asks for a real effort.
// Each
// stage found above the last pays far better per second than the
// one below it, so discovering the next hidden area is always the
// most efficient move in the tower.
export const COURSES: CourseDef[] = [
  { id: 1, name: "翡翠の回廊", short: "翡翠", par: 8, base: 18, color: "#2e7d6b", desc: "翡翠の紋章", floorY: STAGE_Y[1] as number },
  { id: 2, name: "黄昏の礼拝堂", short: "黄昏", par: 8.5, base: 270, color: "#b45a2d", desc: "黄昏の紋章", floorY: STAGE_Y[2] as number },
  { id: 3, name: "蒼氷の聖堂", short: "蒼氷", par: 9, base: 1200, color: "#2d6fa3", desc: "蒼氷の紋章", floorY: STAGE_Y[3] as number },
  { id: 4, name: "深淵の祭壇", short: "深淵", par: 8.5, base: 4000, color: "#274b8f", desc: "深淵の紋章", floorY: STAGE_Y[4] as number },
  { id: 5, name: "紫苑の回廊", short: "紫苑", par: 8.5, base: 11000, color: "#6a4a9e", desc: "紫苑の紋章", floorY: STAGE_Y[5] as number },
  { id: 6, name: "星冠への階段", short: "星冠階段", par: 8, base: 27000, color: "#8a6d1f", desc: "星冠階段の紋章", floorY: STAGE_Y[6] as number },
];

// The hidden course: a short loop above the summit, reached the
// same way as every next stage — by clearing the athletic route
// of faint star platforms over the summit, inside the rectangle.
// Its base payout grows with every emblem won (see stampBase),
// so once found it is the most efficient lap in the tower, and it
// keeps getting richer. base here only seeds its stamp price.
export const HIDDEN_COURSE: CourseDef = {
  id: 7, name: "星屑の秘回廊", short: "秘回廊", par: 6, base: 42000,
  color: "#ab47bc", desc: "星屑の印", floorY: HIDDEN_Y,
};
export const ALL_COURSES: CourseDef[] = [...COURSES, HIDDEN_COURSE];

// the swift seal asks for a genuinely fast run, well under par
export const swiftTime = (c: CourseDef) => Math.round(c.par * 0.78 * 10) / 10;

export const courseById = (id: number): CourseDef =>
  ALL_COURSES.find((c) => c.id === id) ?? (COURSES[0] as CourseDef);
export const abilityById = (id: string): AbilityDef =>
  ABILITIES.find((a) => a.id === id) ?? (ABILITIES[0] as AbilityDef);
// the technique this stage's workshop sells (for the next stage)
export const abilitySoldAt = (stage: number): AbilityDef | null =>
  ABILITIES.find((a) => a.soldAt === stage) ?? null;
// the technique this stage cannot be cleared without
export const abilityRequiredFor = (stage: number): AbilityDef | null =>
  ABILITIES.find((a) => a.requiredFor === stage) ?? null;

// Prices never stop rising and nothing ever sells out: every
// level, stamp, fox and fox-speed step can be bought forever, each
// purchase costing geometrically more than the last. Discount
// refinements bend the price by a factor that approaches — but
// never reaches — free, so they too can level forever.
// Price tags stay readable at every scale: single coins while
// prices are in the tens, tens while they are in the hundreds,
// hundreds once they are in the thousands and beyond.
const growPrice = (base: number, rate: number, lv: number) => {
  const raw = base * Math.pow(rate, lv);
  if (!Number.isFinite(raw) || raw >= COIN_CAP) return COIN_CAP;
  if (raw < 100) return Math.max(1, Math.round(raw));
  if (raw < 1000) return Math.round(raw / 10) * 10;
  return Math.round(raw / 100) * 100;
};

// 星屑の祭壇: the endgame coin sink. The first offering is
// thirty million coins and every level costs seven times the
// last, forever — leftover wealth always has somewhere
// grand to go. Each level decorates the tower (lanterns,
// banners, fireworks, a crown of light) and adds +2% to
// all coin income; it never touches speed or jump, so no
// technique gate is ever bought past.
export const altarCost = (lv: number) => {
  const raw = 30_000_000 * Math.pow(7, lv);
  return Number.isFinite(raw) ? Math.round(raw) : COIN_CAP;
};
export const ALTAR_TITLES = [
  "星屑の祭壇", "灯火の大聖堂", "旗はためく大聖堂", "花火の大聖堂",
  "星冠の大聖堂", "極光の大聖堂", "伝説の大聖堂",
];
export const altarTitle = (lv: number) =>
  ALTAR_TITLES[Math.min(lv, ALTAR_TITLES.length - 1)] as string;

// Per-stage reward stamp: every level multiplies that stage's
// clear & fox payout by another ×1.5 — compounding, and scoped
// to its own stage only. It is the widest enhancement in the
// workshop, so its price inflates the most violently of all
// from the second level on (×3.1 a level, base rising with the
// stage), and a level also raises every shadow fox's payout
// with it.
export const unitMul = (lv: number) => clampMul(Math.pow(1.5, lv));
export const unitCost = (courseId: number, lv: number) =>
  growPrice(120 * Math.pow(2.2, courseId - 1), 3.05 + 0.03 * courseId, lv);

// shadow-fox speed: +20% replay speed per level, forever — a
// wide enhancement, priced to inflate accordingly.
export const ghostSpeedMul = (lv: number) => clampMul(1 + 0.2 * lv);
export const ghostSpeedCost = (courseId: number, lv: number) =>
  growPrice(1000 * Math.pow(2.2, courseId - 1), 2.7 + 0.04 * courseId, lv);

// a refinement's price: its base, inflated by its own growth
// rate (set by the width of its effect) plus a stage premium,
// level after level without end
export const perkCost = (def: PerkDef, lv: number) =>
  growPrice(def.base, def.growth + 0.03 * def.stage, lv);

// discount factor for a refinement level: 1 at Lv0, shrinking
// toward 0 as levels pile up, never reaching it
export const discountFactor = (perLevel: number, lv: number) =>
  1 / (1 + perLevel * lv);

// Prices inflate with the tower itself. Each stage found pays
// far more per lap than the one below, so the whole workshop's
// price level rises steeply when a new stage is discovered —
// otherwise a stage-1 price tag bought with stage-3 income
// ends the game in minutes. Within a stage, earning more or
// buying one thing never raises another price: an item's tag
// climbs only with its own levels (steeper the wider its
// effect), and the price level moves only when the fox first
// emerges into a richer stage. Rebirth resets discovery, so
// prices fall back to the foot of the tower. Item base costs
// are written at price level 1; price() multiplies by the
// current level, so a technique's tag is 90万 at stage 1,
// 2,200万 at stage 2, 1億400万 at stage 3, 3億6,000万 at
// stage 4 and 11億500万 at stage 5 — each one a sum worth
// hesitating over, paced so the last stage clears in roughly
// five hours of a first life.
export const PRICE_LEVELS: Record<number, number> = {
  1: 1, 2: 20, 3: 80, 4: 240, 5: 650, 6: 1500, 7: 2600, 8: 1500,
};

// ---------- scene data ----------

type SolidKind = "ground" | "platform" | "block" | "brick" | "cloud" | "ice" | "barrier" | "seal";

interface BlockEnt {
  x: number;
  y: number;
  floorY: number;
  kind: "upgrade" | "perk" | "ghost" | "unit" | "ghostspeed" | "rebirth";
  ref: string;
  bounce: number;
  shake: number;
}

interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: SolidKind;
  oneWay?: boolean;
  block?: BlockEnt;
  icon?: string; // technique icon carved into an obstacle
  // barrier that vanishes (or rises) when its condition is met
  barrierCourseId?: number;
  barrierType?: "climb" | "seal";
  // No solid ever appears or disappears based on where the
  // fox is. The one rock slab that used to vanish once the
  // fox emerged over it (its top poked 120px into the stage
  // above) made the workshop floor bounce the fox up and
  // down forever: stand in that workshop and the slab was
  // gone, fall to the floor, overlap where it had been, get
  // ejected onto its top, watch it vanish, fall again. Every
  // obstacle now fits inside its own floor, top flush with
  // the floor above at most, and exists unconditionally.
  star?: boolean; // faint star platform of the route to the next stage
  climb?: boolean; // gold shelf of the climb over the enclosure roof
  entry?: boolean; // the wide drop-through cloud at a floor's entrance
  starTo?: number; // area that route leads to (for its glow once found)
  theme?: Theme; // painted colours, resolved once at build time
  idx?: number; // original order, kept when the grid reorders candidates
  stamp?: number; // last candidate/draw sweep that collected this solid
}

interface CourseStart {
  courseId: number;
  floorY: number;
  gateX: number; // gate arch
  startX: number; // crossing this rightward starts the run
  spawnX: number; // workshop spawn
  goalX: number; // goal flag on the ledge above the gate
  goalY: number;
  goalMinX: number; // goal ledge extent: standing anywhere
  goalMaxX: number; // on it counts, not just near the flag
  runX: number; // where a lap (re)starts, clear of any hazard
}

interface Mover {
  x0: number;
  y0: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  px: number;
  py: number;
  // 0 = waiting at the bottom, 1 = arrived at the top. A lift only
  // rises while the fox stands on it and drifts back down empty,
  // so there is never a timetable to wait for.
  p: number;
  // patrol movers glide back and forth on their own clock
  // (ferries across pits, arena platforms) — timing the ride
  // is part of the athletic, and they carry whoever stands on
  // them, player or CPU fighter alike.
  patrol?: boolean;
  phase?: number; // seconds offset into the patrol cycle
  period?: number; // seconds for a full there-and-back
}

// A spring pad: land on it and it launches the fox high,
// resetting air jumps and the air dash. Pure ドパ — and a
// different way up than stairs, so courses stop reading as
// the same staircase on every floor.
interface SpringPad {
  x: number; // centre
  y: number; // feet level it sits on
  power: number; // launch velocity
  squash: number; // animation timer after a bounce
}

interface Gate {
  x: number;
  y: number;
  courseId: number;
}

// A mid-course checkpoint: standing grounded inside the
// trigger moves the respawn here (timer keeps running,
// the death still counts), so one mistake late in a lap
// no longer restarts the whole course.
interface Checkpoint {
  courseId: number;
  x: number; // trigger centre
  y: number; // trigger feet level
  rx: number; // respawn feet centre
  ry: number; // respawn feet level
}

interface Theme {
  skyTop: string;
  skyBot: string;
  flat: string; // the one solid backdrop colour outside きれい
  far: string;
  ground: string;
  groundTop: string;
  plat: string;
  platTop: string;
  accent: string;
  deep: string; // shadowed underside / deep strata colour
  trim: string; // gilded edge line — the tower's jewellery
  motif: "meadow" | "canyon" | "ice" | "deepice" | "stars" | "summit" | "hidden" | "arena";
  night?: boolean;
  cave?: boolean;
}

interface Scene {
  width: number;
  solids: Solid[];
  movers: Mover[];
  spikes: { x: number; y: number; w: number; h: number }[];
  gates: Gate[];
  checkpoints: Checkpoint[];
  blocks: BlockEnt[];
  courseStarts: CourseStart[];
  // floating technique icons where the obstacle itself is a gap or
  // rise; `to` marks a climb-route sign, hidden until that area
  // has been discovered (the route itself is the secret)
  signs: { x: number; y: number; icon: string; to?: number }[];
  // hidden exploration finds: coin caches (behind fake walls)
  // and 星のかけら shards (decoy shelves, course edges)
  caches: { id: string; x: number; y: number; base: number }[];
  shards: { id: string; x: number; y: number; base: number }[];
  // riddle signposts in each wing: read by walking close
  hints: { id: string; x: number; y: number; text: string }[];
  // walls that are not walls: drawn as brick, walked through
  fakeWalls: { x: number; y: number; w: number; h: number }[];
  springs: SpringPad[];
  doors: DoorEnt[];
}

// A door / stall the fox uses with the interact key: move
// doors carry it to another spot (next floor's workshop,
// back down, the gathering hall), panel doors open a sheet
// (weapon shop, exchange, wardrobe mirror, duel gate).
export interface DoorEnt {
  x: number; // centre
  y: number; // feet level it stands on
  label: string; // sign over it
  prompt: string; // interact prompt
  kind: "move" | "shop" | "trade" | "wardrobe" | "arena" | "practice" | "race" | "play";
  toX?: number;
  toFloorY?: number;
  locked?: string; // shown instead of opening (duel gate)
  // forward move doors stand visible from the first visit
  // but stay locked until this floor id is cleared (its
  // technique taken, or one lap where none is sold); the
  // return door beside them is always open
  opensWhenCleared?: number;
  lockedHint?: string; // what opens it, shown at the door
}

const blk = (
  x: number, y: number, floorY: number, kind: BlockEnt["kind"], ref: string,
): BlockEnt => ({ x, y, floorY, kind, ref, bounce: 0, shake: 0 });

// The tower, repainted as one jewel-box: deep lacquered
// colours, a gilded trim line on every ledge, and a distinct
// landscape motif per floor so no two stages read alike —
// emerald meadow, terracotta canyon at dusk, two different
// ice caverns, a royal-purple star gallery, a midnight-gold
// summit, a magenta hidden corridor, and a crimson-and-gold
// colosseum under the tower. All of it is baked into the
// static scenery tiles, so the frame cost never changes.
// 星屑大聖堂: every floor is the same grand nave — deep ink
// stone, ivory marble, antique gold — lit through stained
// glass of a different jewel colour. No sky, no hills, no
// clouds: the architecture is the landscape.
const HUB_THEME: Theme = {
  skyTop: "#0a1f22", skyBot: "#1d4a42", flat: "#12332f", far: "#17453d",
  ground: "#232a33", groundTop: "#e8ddc4", plat: "#2c3644", platTop: "#f0e6cf",
  accent: "#3fae8a", deep: "#10161d", trim: "#c9a227", motif: "meadow",
};
const COURSE_THEMES: Record<number, Theme> = {
  1: HUB_THEME,
  2: {
    skyTop: "#2a1408", skyBot: "#6e3418", flat: "#3d2010", far: "#542a14",
    ground: "#2e2118", groundTop: "#ecd9b8", plat: "#3d2c1e", platTop: "#f2e2c2",
    accent: "#e08a3c", deep: "#1a120a", trim: "#d4af37", motif: "canyon",
  },
  3: {
    skyTop: "#06182a", skyBot: "#17456e", flat: "#0d2c47", far: "#123a5c",
    ground: "#1c2a38", groundTop: "#e6eef2", plat: "#27394c", platTop: "#eef4f8",
    accent: "#5fb4dd", deep: "#0c1620", trim: "#c9a227", motif: "ice", cave: true,
  },
  4: {
    skyTop: "#070d2e", skyBot: "#1e3468", flat: "#101c42", far: "#16264e",
    ground: "#1d2742", groundTop: "#dfe4f2", plat: "#2a3658", platTop: "#e8ecf8",
    accent: "#5fd6a8", deep: "#0b1124", trim: "#c9a227", motif: "deepice", cave: true, night: true,
  },
  5: {
    skyTop: "#1a0b33", skyBot: "#47216e", flat: "#2a1547", far: "#381c5c",
    ground: "#2a2138", groundTop: "#ece2f2", plat: "#3a2d4e", platTop: "#f2eaf8",
    accent: "#b18ae0", deep: "#150e20", trim: "#d4af37", motif: "stars", night: true,
  },
  6: {
    skyTop: "#0b0e24", skyBot: "#2c3468", flat: "#161c3d", far: "#1e2650",
    ground: "#262c42", groundTop: "#f0e6c8", plat: "#343c5c", platTop: "#f6eed2",
    accent: "#e3c565", deep: "#11152a", trim: "#e3c565", motif: "summit", night: true,
  },
  7: {
    skyTop: "#24082e", skyBot: "#5e1a54", flat: "#381040", far: "#4a1650",
    ground: "#33203c", groundTop: "#f2e2ee", plat: "#452c52", platTop: "#f8ecf4",
    accent: "#e58ab8", deep: "#1c0f24", trim: "#d4af37", motif: "hidden", night: true,
  },
};

const ARENA_THEME: Theme = {
  skyTop: "#160a18", skyBot: "#57182c", flat: "#2e1020", far: "#421426",
  ground: "#2c2226", groundTop: "#ecd9b8", plat: "#3d2c30", platTop: "#f2e2c2",
  accent: "#d4af37", deep: "#180e12", trim: "#d4af37", motif: "arena", night: true,
};

// district by feet height: foot of the tower at the bottom, summit on top
export function districtAt(feetY: number): { name: string; stageId: number } {
  if (feetY > ARENA_Y + 320) return { name: "試し跳びの庭", stageId: 10 };
  if (feetY > HUB_Y + 320) return { name: "決闘場", stageId: 9 };
  // a floor owns everything from its ground up past its goal ledge
  // and star route; only the last stretch of the climb belongs to
  // the floor above
  for (const c of COURSES) {
    if (feetY > c.floorY - 1000) return { name: c.name, stageId: c.id };
  }
  if (feetY > TOP_Y - 1000) return { name: "頂上", stageId: 8 };
  return { name: HIDDEN_COURSE.name, stageId: 7 };
}

// The late tower runs blue. Floors 1-3 (and the arena and
// practice garden) keep their colours exactly as they
// were, at every hour; from the fourth floor up a blue
// wash deepens floor by floor, and its strength follows
// the real clock — palest at midday, deepest late at
// night — so the summit at noon and the summit at
// midnight are both blue, differently. The wash is one
// flat fill over the backdrop only (terrain, characters
// and text are painted after it, untouched), and in
// 軽量/パフォーマンス it is folded into the single flat
// background colour, so those modes pay literally nothing
// for it. Returns the wash alpha, 0 on the early floors.
export function lateFloorBlue(stageId: number, hour: number): number {
  const depth: Record<number, number> = {
    4: 0.45, 5: 0.7, 6: 0.9, 7: 0.8, 8: 1,
  };
  const d = depth[stageId] ?? 0;
  if (d === 0) return 0;
  const keys: [number, number][] = [
    [0, 1.15], [5, 1.1], [7, 0.75], [12, 0.6],
    [17, 0.8], [19, 1.0], [22, 1.15], [24, 1.15],
  ];
  const h = ((hour % 24) + 24) % 24;
  let factor = 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [h0, f0] = keys[i] as [number, number];
    const [h1, f1] = keys[i + 1] as [number, number];
    if (h >= h0 && h <= h1) {
      factor = f0 + (f1 - f0) * ((h - h0) / (h1 - h0));
      break;
    }
  }
  return Math.min(0.24, 0.2 * d * factor);
}

function blendHex(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mix = pa.map((v, i) =>
    Math.round(v + ((pb[i] as number) - v) * Math.max(0, Math.min(1, t))),
  );
  return `#${mix.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function themeAt(feetY: number): Theme {
  const d = districtAt(feetY);
  if (d.stageId === 9 || d.stageId === 10) return ARENA_THEME;
  if (d.stageId >= 2 && d.stageId <= 7) return COURSE_THEMES[d.stageId] as Theme;
  if (d.stageId === 8) return COURSE_THEMES[6] as Theme;
  return HUB_THEME;
}


export function buildWorld(): Scene {
  const solids: Solid[] = [];
  const blocks: BlockEnt[] = [];
  const gates: Gate[] = [];
  const checkpoints: Checkpoint[] = [];
  const spikes: Scene["spikes"] = [];
  const movers: Mover[] = [];
  const courseStarts: CourseStart[] = [];
  const signs: Scene["signs"] = [];
  const caches: Scene["caches"] = [];
  const shards: Scene["shards"] = [];
  const hints: Scene["hints"] = [];
  const fakeWalls: Scene["fakeWalls"] = [];
  const springs: SpringPad[] = [];
  const doors: DoorEnt[] = [];
  const spring = (x: number, y: number, power = 1420) =>
    springs.push({ x, y, power, squash: 0 });
  const patrol = (
    x: number, y: number, dx: number, dy: number, w: number,
    period = 3.6, phase = 0,
  ) =>
    movers.push({
      x0: x, y0: y, dx, dy, w, h: 20, cx: x, cy: y, px: x, py: y,
      p: 0, patrol: true, phase, period,
    });

  // the terrace slab is deep (340px) so the camera can sit
  // low enough to keep the workshop's upper block row out
  // of the HUD band without the slab's underside and a
  // strip of void showing under the fox's feet
  const ground = (x: number, y: number, w: number) =>
    solids.push({ x, y, w, h: 340, kind: "ground" });
  const plat = (
    x: number, y: number, w: number, kind: SolidKind = "platform",
    oneWay = kind === "cloud", climb = false,
  ) => solids.push({ x, y, w, h: 22, kind, oneWay, climb });
  const wall = (x: number, floorY: number, h: number, icon?: string) =>
    solids.push({ x, y: floorY - h, w: 44, h, kind: "brick", icon });
  // staircase shift: everything authored for one floor is
  // built floor-local, then moved east by that floor's
  // offset. Door destinations shift by the destination
  // floor's offset, read from the destination height.
  const destOff = (toFloorY: number) =>
    toFloorY <= HIDDEN_Y + 1 ? (FLOOR_OFF[7] as number)
    : toFloorY <= TOP_Y + 1 ? (FLOOR_OFF[8] as number)
    : (FLOOR_OFF[Math.max(1, Math.min(6,
        Math.round((HUB_Y - toFloorY) / FLOOR_H) + 1))] as number);
  const marks = () => ({
    solids: solids.length, blocks: blocks.length,
    gates: gates.length, checkpoints: checkpoints.length,
    spikes: spikes.length, movers: movers.length,
    courseStarts: courseStarts.length, signs: signs.length,
    caches: caches.length, shards: shards.length,
    hints: hints.length, fakeWalls: fakeWalls.length,
    springs: springs.length,
    doors: doors.length,
  });
  const shiftFrom = (m: ReturnType<typeof marks>, off: number) => {
    if (!off) {
      for (let i = m.doors; i < doors.length; i++) {
        const d = doors[i] as DoorEnt;
        if (d.toX !== undefined && d.toFloorY !== undefined) {
          d.toX += destOff(d.toFloorY);
          if (d.toFloorY === HUB_Y && d.toX === DOOR_RETURN_X + 76)
            d.toX += HALL_W;
        }
      }
      return;
    }
    for (let i = m.solids; i < solids.length; i++)
      (solids[i] as Solid).x += off;
    for (let i = m.blocks; i < blocks.length; i++)
      (blocks[i] as BlockEnt).x += off;
    for (let i = m.gates; i < gates.length; i++)
      (gates[i] as Gate).x += off;
    for (let i = m.checkpoints; i < checkpoints.length; i++) {
      const cp = checkpoints[i] as Checkpoint;
      cp.x += off; cp.rx += off;
    }
    for (let i = m.spikes; i < spikes.length; i++)
      (spikes[i] as Scene["spikes"][number]).x += off;
    for (let i = m.movers; i < movers.length; i++) {
      const mv = movers[i] as Mover;
      mv.x0 += off; mv.cx += off; mv.px += off;
    }
    for (let i = m.courseStarts; i < courseStarts.length; i++) {
      const cs = courseStarts[i] as CourseStart;
      cs.gateX += off; cs.startX += off; cs.spawnX += off;
        cs.goalX += off; cs.runX += off;
        cs.goalMinX += off; cs.goalMaxX += off;
    }
    for (const arr of [signs, caches, shards, hints, fakeWalls,
      springs] as { x: number }[][]) {
      const from = arr === signs ? m.signs
        : arr === caches ? m.caches
        : arr === shards ? m.shards
        : arr === hints ? m.hints
        : arr === fakeWalls ? m.fakeWalls
        : m.springs;
      for (let i = from; i < arr.length; i++)
        (arr[i] as { x: number }).x += off;
    }
    for (let i = m.doors; i < doors.length; i++) {
      const d = doors[i] as DoorEnt;
      d.x += off;
      if (d.toX !== undefined && d.toFloorY !== undefined) {
        d.toX += destOff(d.toFloorY);
        // arrivals beside floor 1's forward door land east
        // of the gathering hall that now fills its left side
        if (d.toFloorY === HUB_Y && d.toX === DOOR_RETURN_X + 76)
          d.toX += HALL_W;
      }
    }
  };

  // The course enclosure, drawn as plain stone terrain
  // (never as a boundary line): west wall with the gate
  // gap at its foot, east wall solid to the floor, and a
  // solid roof slab end to end. The lap is inside; the
  // way to the next floor is the climb over this roof,
  // reached from the workshop shelves and gated by the
  // technique this floor teaches, with the forward door
  // standing on the roof.
  const sealHall = (F: number) => {
    solids.push({
      x: SEAL_X0, y: F - SEAL_TOP, w: SEAL_W, h: SEAL_TOP - 220,
      kind: "seal",
    }); // west wall, gate gap below
    solids.push({
      x: SEAL_X1, y: F - SEAL_TOP, w: SEAL_W, h: SEAL_TOP, kind: "seal",
    }); // east wall, solid to the floor
    solids.push({
      x: SEAL_X0, y: F - SEAL_TOP, w: SEAL_X1 + SEAL_W - SEAL_X0,
      h: SEAL_W, kind: "seal",
    }); // roof slab, no opening: the climb walks on this
  };

  // East of the seal, at ground level: on the first floor
  // the gathering hall （集いの広間） — wardrobe mirror,
  // shop and exchange, doors spaced wide so their name
  // plates never crowd each other. On every other floor a
  // way back to the workshop, a riddle signpost, and a
  // fake-wall alcove with a cache. The ground slab is
  // whole again: nothing emerges through it any more, and
  // no catch cloud floats over the shaft.
  const RIDDLES: Record<number, string> = {
    1: "工房で二段ジャンプを覚えた者だけ、囲いの屋根の上の進むドアが開くという",
    2: "三段ジャンプを覚えれば、囲いの屋根の上の進むドアが開く。次の壁はさらに高い",
    3: "ダッシュを覚えれば、囲いの屋根の上の進むドアが開く。平らに速く、が鍵",
    4: "滑空を覚えれば、囲いの屋根の上の進むドアが開く。下はトゲの海",
    5: "壁キックを覚えれば、囲いの屋根の上の進むドアが開く。煙突は星冠への階段に",
    6: "この階に技はない。アスレを一周すれば、左の頂へのドアが開く",
    7: "星屑の回廊の先にも、まだ星明かりがある。見つけた者だけが知る",
    8: "頂の東、星明かりがまだ続いている。段の先の扉へ",
  };
  const eastArea = (F: number, id: number, base: number) => {
    // floor 1's east side ends soon after the seal: the
    // gathering hall moved to the floor's left, so its old
    // wide room is gone — no empty hall-sized space and no
    // duplicate facilities remain east, just a compact
    // alcove with the riddle, cache and shard
    const eastEnd = id === 1 ? 1960 : FLOOR_W;
    ground(EAST_X, F, eastEnd - EAST_X);
    solids.push({
      x: eastEnd - 18, y: F - FLOOR_H, w: 18, h: FLOOR_H, kind: "brick",
    }); // outer wall
    // the riddle signpost stands east of the move doors,
    // clear of their name plates and of the first upgrade
    // block's card. On floor 3 that spot belongs to the
    // duel gate, so the signpost moves to the east hall,
    // west of the fake-wall alcove — never stacked on the
    // gate or the dash block.
    // the riddle signpost stands in the east hall, clear of
    // doors, blocks and the fake-wall alcove — the workshop
    // door row itself stays sparse: doors, then blocks.
    // Floors 1 and 6 have no quiet spot east (the hall's
    // stalls / shop row), so their riddle lives in the
    // objective line and the locked door's hint instead.
    if (id >= 2 && id <= 5 || id === 7)
      hints.push({
        id: `h${id}`, x: 1750, y: F,
        text: RIDDLES[id] ?? (RIDDLES[1] as string),
      });
    if (id === 1) {
      // compact alcove only (see eastEnd above): riddle
      // signpost, fake-wall cache, shard shelf
      hints.push({ id: "h1", x: 1750, y: F, text: RIDDLES[1] as string });
      fakeWalls.push({ x: 1860, y: F - 218, w: 40, h: 218 });
      caches.push({ id: "c1-alcove", x: 1926, y: F - 38, base });
      shards.push({ id: "s1-east", x: 1870, y: F - 320, base });
      plat(1780, F - 260, 180, "cloud");
      return;
    }
    if (id === 6) {
      // the sixth floor is a destination, not a corridor:
      // shop and exchange open here too, a shard over the
      // hall, and the cache alcove at the quiet west end
      doors.push(
        { x: 2040, y: F, label: "一気に降りる",
          prompt: "集いの広間へ一気に降りる", kind: "move",
          toX: 470, toFloorY: HUB_Y },
        { x: 2280, y: F, label: "ショップ", prompt: "ショップを開く", kind: "shop" },
        { x: 2500, y: F, label: "取引所", prompt: "取引所を開く", kind: "trade" },
      );
      shards.push({ id: "s6-hall", x: 2160, y: F - 320, base });
      plat(2030, F - 260, 260, "cloud");
      fakeWalls.push({ x: 1720, y: F - 218, w: 40, h: 218 });
      caches.push({ id: `c${id}-alcove`, x: 1786, y: F - 38, base });
      return;
    }
    // other floors: one drop door, widely clear of the
    // fake-wall alcove. Going down a floor is the far-left
    // return door's job now, beside the upgrades.
    doors.push(
      { x: 2280, y: F, label: "一気に降りる",
        prompt: "集いの広間へ一気に降りる", kind: "move",
        toX: 470, toFloorY: HUB_Y },
    );
    fakeWalls.push({ x: 1880, y: F - 218, w: 40, h: 218 });
    caches.push({ id: `c${id}-alcove`, x: 1946, y: F - 38, base });
  };

  for (const c of ALL_COURSES) {
    const mark = marks();
    const F = c.floorY;
    const T = F - 760; // goal ledge level, far above the gate

    // ----- workshop (left): two roomy shelves of blocks, widely
    // spaced. Only the nearest block shows its speech bubble; every
    // block carries a small name label and price so nothing is a
    // surprise after paying. -----
    const perks = perksForStage(c.id);
    const sold = abilitySoldAt(c.id);
    // The lower shelf is the everyday row, head-butted from
    // the ground lap after lap: the floor's hardest-working
    // refinement (まるもうけ袋 on floor 1, the discount札
    // that feeds the fox/stamp prices on floors 2-4, the
    // fox-income refinement on 5-7), then 影狐の速さ, 影狐
    // and 報酬の刻印 eastward toward the course gate, where
    // a finished lap arrives. The expensive one-time
    // technique stands at the upper shelf's east end,
    // head-butted from the gallery — a deliberate climb for
    // a deliberate purchase, and its block top is the
    // foothold the climb to the forward door starts from.
    // The remaining refinements share the upper shelf, so
    // no floor crowds more than five blocks up there (floor
    // 1, counting 転生 at its west end, clear of every door
    // and of the cloud step up to the gallery).
    const everydayPerk: Record<number, string> = {
      1: "coinbag", 2: "merchant", 3: "ghostcall",
      4: "unitcraft", 5: "ghostnest", 6: "crownstamp",
      7: "stardust",
    };
    const everyday = perks.find((p) => p.id === everydayPerk[c.id])
      ?? (perks[0] as PerkDef);
    const lowerShelf: { kind: BlockEnt["kind"]; ref: string }[] = [
      { kind: "perk" as const, ref: everyday.id },
      { kind: "ghostspeed" as const, ref: String(c.id) },
      { kind: "ghost" as const, ref: String(c.id) },
      { kind: "unit" as const, ref: String(c.id) },
    ];
    const upperShelf: { kind: BlockEnt["kind"]; ref: string }[] = [
      ...(c.id === 1 ? [{ kind: "rebirth" as const, ref: "" }] : []),
      ...perks
        .filter((p) => p.id !== everyday.id)
        .map((p) => ({ kind: "perk" as const, ref: p.id })),
      ...(sold ? [{ kind: "upgrade" as const, ref: sold.id }] : []),
    ];
    // The workshop itself: a divider wall between the shelves
    // and the course (a 220px gap at its foot to walk through
    // the gate), a one-way balcony over the lower blocks that
    // the upper blocks are head-butted from — the two rows of
    // blocks themselves, the gate arch, and the goal ledge the
    // lap ends on, far above the gate. (This whole placement
    // was lost in the v19 course-shortening edit: the shelves
    // were computed and thrown away, so every workshop stood
    // empty, the gate and goal ledge vanished, and dropping
    // through an entrance cloud fell straight onto the climb
    // route of the stage below — spike bed, bounce, climb
    // back, drop again, up and down between floors.)
    // the seal's west wall stands here (see sealHall); the
    // gate gap at its foot is the only way into the hall
    // Clearances are sized for the fox (34x44, ears to
    // ~64px) on every floor. A lower block's bottom sits
    // 96px over the ground and an upper block's 91px over
    // the gallery, so the fox walks in underneath with its
    // face and ears clear of the price pill hanging on the
    // block's lower edge, and a short hop — head rising
    // ~50px — bonks it. Cards (name tag, face, price pill)
    // are capped at 112px wide in every quality mode, so
    // even a 無量大数 price pill can never reach the next
    // block: the lower row's four blocks sit at a 120px
    // pitch (312..672), leaving 8px between cards; the
    // first card starts at x256, clear of the return door's
    // plate and of floor 3's duel gate and its plate, and
    // the last ends at x728, clear of the seal wall (736)
    // and its 入口 plaque. The upper row spreads over the
    // whole gallery at a pitch that widens as the row
    // thins — 128px on floor 1's five blocks, 160-200px on
    // the sparser floors — so name tags and price pills
    // never crowd a neighbour. One long gallery slab spans
    // the whole workshop — over the door row too, high
    // above the door plates — so every upper block can be
    // head-butted from it, and the technique at its east
    // end is reached with whatever the fox already knows:
    // the cloud step on floor 1, the previous technique
    // on every floor after.
    plat(24, F - 285, 700, "cloud"); // atelier gallery
    const lowerXs = [312, 432, 552, 672];
    const upperXs: Record<number, number[]> = {
      1: [528],
      2: [400, 600],
      3: [320, 500, 660],
      4: [200, 360, 520, 664],
      5: [152, 280, 408, 536, 664],
      6: [120, 232, 344, 456, 568, 664],
    };
    const upXs = upperXs[upperShelf.length] ?? upperXs[4] as number[];
    lowerShelf.forEach((b, i) =>
      blocks.push(blk((lowerXs[i] as number) - BLOCK / 2, F - 148, F, b.kind, b.ref)),
    );
    upperShelf.forEach((b, i) =>
      blocks.push(blk(
        (upXs[i] as number) - BLOCK / 2, F - 428,
        F, b.kind, b.ref)),
    );
    gates.push({ x: 820, y: F, courseId: c.id });
    if (c.id !== 6 && c.id !== 5)
      plat(1330, T, 286, "platform", true); // goal bridge (one-way: hop up onto it, never bonk under it)
    if (c.id === 5)
      plat(1460, T, 156, "platform", true); // east of the glide corridor
    // Courses rebuilt 2026-12-16 (play verdict: the first
    // course could not be cleared and the athletics were
    // simply too hard for the farming loop they carry).
    // Every course is now one readable route: a flat
    // runway, wide one-way step shelves
    // (jump up through, land on top — no ceiling bonks, no
    // ferry timing), rises of ~130px against a 187px plain
    // jump, and exactly one technique gate per floor shaped
    // so the move is physically mandatory while everything
    // around it is forgiving. No pits before a gate, no
    // trap landings: a missed jump
    // lands on the floor and tries again.
    const step = (x: number, off: number, w: number, kind: SolidKind = "platform") =>
      plat(x, F - off, w, kind, true);
    if (c.id === 1) {
      // 翡翠の回廊 (no technique): run a long flat nave
      // into a spring, then wide marble steps zigzag up
      // to the goal bridge. No spikes, no ferry, no pit —
      // the first lap teaches spring and steps.
      ground(0, F, EAST_X);
      spring(1150, F, 1340);
      step(1050, 230, 320);
      step(780, 360, 300);
      step(1020, 490, 320);
      step(1120, 620, 320);
      checkpoints.push({ courseId: 1, x: 1180, y: F - 490, rx: 1180, ry: F - 490 });
    } else if (c.id === 2) {
      // 黄昏の礼拝堂: 二段ジャンプ mandatory — a 300px wall
      // (plain jump ~187, ~202 at full jump gear; a double
      // tops ~346). Flat runway to its foot, wide
      // one-way steps home. No pit, spikes or ferry before it.
      ground(0, F, EAST_X);
      wall(1380, F, 300, "double");
      step(1424, 300, 116);
      step(1100, 430, 300);
      step(1180, 560, 300);
      step(1080, 670, 300);
      checkpoints.push({ courseId: 2, x: 1470, y: F - 300, rx: 1470, ry: F - 300 });
    } else if (c.id === 3) {
      // 蒼氷の聖堂: 三段ジャンプ mandatory — a 450px crystal
      // wall (double tops ~346, triple ~505). No spring
      // before it, so nothing but the third jump clears it;
      // the ice steps home are wide and one-way home.
      ground(0, F, EAST_X);
      wall(1380, F, 450, "triple");
      step(1424, 450, 116, "ice");
      step(1100, 570, 300, "ice");
      step(1180, 690, 300, "ice");
      signs.push({ x: 1240, y: F - 90, icon: "triple" });
      checkpoints.push({ courseId: 3, x: 1470, y: F - 450, rx: 1470, ry: F - 450 });
    } else if (c.id === 4) {
      // 深淵の祭壇: ダッシュ mandatory — a 250px spike bed
      // under a 190px ceiling. A hop plus air-dash crosses
      // with room; triple jumps bonk the ceiling and lose
      // their speed, so no jump chain threads it. Flat
      // runway in, flat landing out, a lift to the altar
      // shelf and a flat run east into the goal.
      ground(0, F, EAST_X);
      spikes.push({ x: 920, y: F - 26, w: 250, h: 26 });
      solids.push({
        x: 830, y: F - SEAL_TOP, w: 44, h: SEAL_TOP - 200,
        kind: "brick", icon: "dash",
      }); // entry wall: the gate gap at its foot, no climbing over
      solids.push({
        x: 874, y: F - 240, w: 380, h: 50, kind: "brick", icon: "dash",
      }); // ceiling slab: 190px of headroom over the bed
      signs.push({ x: 980, y: F - 90, icon: "dash" }); // over the bed, clear of the gate arch
      movers.push({
        x0: 1390, y0: F - 120, dx: 0, dy: -640,
        w: 170, h: 20, cx: 1390, cy: F - 120, px: 1390, py: F - 120, p: 0,
      }); // lift, rising flush with the goal bridge
      step(1080, 760, 300, "ice");
      checkpoints.push({ courseId: 4, x: 1400, y: F - 760, rx: 1470, ry: F });
    } else if (c.id === 5) {
      // 紫苑の回廊: 滑空 mandatory — a lift to a wide cloud,
      // a run east along it, then one long glide
      // down a wide descending corridor over the spike
      // shelves to the goal bridge. The band is ~228px tall
      // (a glide's sink fits with room to flare). The
      // shelves are spiked end to end: with safe east ends
      // they were walkable steps and the corridor could be
      // crossed on foot, no wings needed. A jump arc bonks
      // the ceiling steps and drops onto the spikes.
      ground(0, F, EAST_X);
      // the lift rises under the cloud's west half: its
      // top (F-700) is clear of every glide shelf, and a
      // plain jump from it passes up through the one-way
      // cloud (F-820) and lands on top. (East of here the
      // shelves hang over the lift and a jump off it
      // bonked their undersides short of the cloud.)
      movers.push({
        x0: 1010, y0: F - 140, dx: 0, dy: -560,
        w: 150, h: 20, cx: 1010, cy: F - 140, px: 1010, py: F - 140, p: 0,
      });
      plat(900, F - 850, 320, "cloud");
      const c5Ceil: [number, number][] = [
        [1120, -1180], [1280, -1133], [1440, -1086],
      ];
      for (const [x, off] of c5Ceil) {
        solids.push({ x, y: F + off, w: 160, h: 22, kind: "brick", icon: "glide" });
        spikes.push({ x, y: F + off - 26, w: 160, h: 26 });
      }
      const c5Shelf: [number, number, number][] = [
        [1120, -930, 160], [1280, -883, 160],
        // the last shelf stops 56px short of the seal wall:
        // the slot east of it is where wings sink onto the
        // goal bridge. At the old 160 width the slot was
        // 16px — narrower than the fox — so a corridor glide
        // met the shelf's spike tips against the seal wall
        // and died at the goal's doorstep
        [1440, -836, 120],
      ];
      for (const [x, off, w] of c5Shelf) {
        plat(x, F + off, w);
        spikes.push({ x, y: F + off - 26, w, h: 26 });
      }
      // the goal bridge plat(1460, T, 156) above is the
      // band's landing: wings settle onto it at the end.
      // A slab under the bridge and a fin at its west edge
      // close the under-route: dropping under the shelves
      // and air-jumping up through the one-way bridge used
      // to clear the course with no wings at all (found by
      // input search, triple jump alone). The fin hangs
      // 170px below the bridge, past a jump arc from the
      // floor of the underpass, and rises 60px above it
      // into the last shelf's spike band, so its top is
      // neither a stepping stone at bridge height nor a
      // wall an air jump can clear from below. The slab
      // means the bridge can only be landed on from above.
      solids.push({
        x: 1460, y: F - 738, w: 156, h: 22, kind: "brick", icon: "glide",
      });
      solids.push({
        x: 1440, y: F - 820, w: 20, h: 230, kind: "brick", icon: "glide",
      });
      checkpoints.push({ courseId: 5, x: 1300, y: F, rx: 1300, ry: F });
    } else if (c.id === 6) {
      // 星冠への階段: 壁キック mandatory — a chimney whose
      // rest ledge sits 590px up, past any triple jump
      // (~505, ~545 at full jump gear). The west wall stops
      // 200px over the floor so the fox walks in under it
      // and kicks between the two walls, the same shape the
      // practice garden teaches; wide clouds step home.
      ground(0, F, EAST_X);
      wall(1300, F - 200, 460, "wallkick");
      wall(1454, F, 660, "wallkick");
      signs.push({ x: 1218, y: F - 130, icon: "wallkick" });
      plat(1344, F - 590, 110, "cloud");
      plat(1060, F - 680, 260, "cloud");
      plat(1180, F - 770, 220, "cloud");
      plat(1400, F - 860, 216, "platform", true);
      checkpoints.push({ courseId: 6, x: 1399, y: F - 590, rx: 1399, ry: F - 590 });
    } else {
      // 星屑の秘回廊: spring, spring, spring — wide
      // clouds and a short hop home. The richest short lap,
      // and the easiest ride in the tower.
      ground(0, F, EAST_X);
      spring(1150, F, 1340);
      plat(1020, F - 240, 300, "cloud");
      spring(1170, F - 240, 1220);
      plat(900, F - 470, 300, "cloud");
      spring(1050, F - 470, 1220);
      plat(1080, F - 640, 320, "cloud");
      checkpoints.push({ courseId: 7, x: 1050, y: F - 470, rx: 1050, ry: F - 470 });
    }

    sealHall(F);
    eastArea(F, c.id, c.base);
    // the move doors, far west of the upgrades: back is
    // open from the first visit; forward stands locked
    // until this floor is cleared — its technique taken
    // (floors 1-5), or one lap where none is sold (floor
    // 6). Every arrival lands beside the matching door,
    // never on it.
    if (c.id === 1) {
      // no return door on floor 1: the gathering hall fills
      // the left side (added below, after the HALL_W shift)
      // and the forward door stands east of it
    } else if (c.id === 7) {
      doors.push({
        x: DOOR_RETURN_X, y: F, label: "頂上へ",
        prompt: "頂上へ戻る", kind: "move",
        toX: 2400, toFloorY: TOP_Y - 360,
      });
    } else {
      doors.push({
        x: DOOR_RETURN_X, y: F, label: "下の階",
        prompt: "下の階へ戻る", kind: "move",
        toX: 148, toFloorY: F + FLOOR_H,
      });
    }
    if (c.id <= 6) {
      const soldHere = abilitySoldAt(c.id);
      // The way to the next stage is a climb over the
      // course enclosure, not a ground door: gold shelves
      // rise from the workshop, shaped around the technique
      // this floor just taught, cross onto the enclosure's
      // stone roof, hop its west pillar and the two gold
      // shelves over the roof, and end at the forward door
      // standing on the roof. Every rise is well
      // inside the technique's reach and a miss lands on
      // the gallery or the roof below — never a soft-lock,
      // never the old rooftop trial nobody could finish.
      const shelf = (x: number, off: number, w = 200) =>
        plat(x, F - off, w, "cloud", true, true);
      // a solid landing: jumped at from below it bonks,
      // so the only way onto it is across the gate
      const solidShelf = (x: number, off: number, w = 200) =>
        plat(x, F - off, w, "platform", false, true);
      if (c.id === 1) {
        // 二段ジャンプ mandatory: the 640 shelf is 212px
        // over the upper block tops (428) — past a plain
        // jump even at full jump gear (~202) — and 355px
        // over the gallery, so the route is block top,
        // then the second jump. With it, every rise is
        // gentle.
        shelf(520, 640); shelf(240, 790); shelf(24, 940);
        shelf(360, 1010); // east toward the enclosure roof
      } else if (c.id === 2) {
        // 三段ジャンプ mandatory: 820 is 392px over the
        // block tops, past a double jump even at full
        // jump gear (~374); the triple (~505) takes it
        // with room to spare
        shelf(520, 820); shelf(240, 970); shelf(24, 1120);
        shelf(420, 1120); // east toward the enclosure roof
      } else if (c.id === 3) {
        // ダッシュ mandatory: a 296px gap at shelf level
        // under a ceiling 80px over the shelves. Jump
        // arcs bonk the ceiling and drop to the gallery;
        // the east landing is solid and the ceiling runs
        // to the seal wall, so it cannot be entered from
        // the blocks below or around its east edge. A
        // dash (429px of travel) crosses it flat. The
        // door shelf at 980 is 360px over the landing —
        // past a double, easy with the triple already
        // owned — and 360px over the west shelf too, so
        // it cannot be reached by jumping over the ceiling.
        shelf(24, 620);
        solidShelf(520, 620);
        solids.push({
          x: 224, y: F - 700, w: 296, h: 22,
          kind: "brick", icon: "dash",
        });
        // a wall rises from the ceiling's west edge, far
        // past any jump chain: its top (1400) is 780px over
        // the west shelf, while a triple jump at full jump
        // gear tops out near 545 and a glide can never net
        // height over its launch — so even with triple,
        // glide and wall-kick in hand (the wall is not a
        // carved kick wall) there is no way over, and the
        // ceiling top is spiked so it is not a floor. The
        // only way east is the flat dash under the ceiling.
        solids.push({ x: 224, y: F - 1400, w: 22, h: 700, kind: "brick" });
        spikes.push({ x: 246, y: F - 748, w: 274, h: 26 });
        spikes.push({ x: 224, y: F - 1448, w: 22, h: 26 }); // wall top is not a floor
        shelf(520, 980);
      } else if (c.id === 4) {
        // 滑空 mandatory: climb the west shelves to 960,
        // spend the air jumps, glide east, dive under the
        // fin (its underside at 840) and flare up onto the
        // 860 landing. The fin stands at 480, not 400: the
        // wings only open once 二段・三段 are spent, which
        // happens near x330 at shelf height, and from there
        // the dive under a fin at 400 could not be made —
        // the fox met the fin's face and slid onto the
        // spikes. At 480 the dive has room, and the spike
        // shelf sits lower (top 586) so the dive-and-flare
        // band is deep enough to be comfortable. A wall
        // rises from the ceiling's west edge to 1600: a
        // triple jump from the 960 shelf tops out near
        // 1499, so without it the fox simply jumped the
        // chain and glided over the ceiling to the roof,
        // never diving at all. The landing is solid and
        // flush with the seal wall, 432px over the block
        // tops, so it cannot be entered from below or
        // around its east edge; a dash under the fin meets
        // the landing's west face below its top and falls
        // to the gallery.
        shelf(24, 620, 100); shelf(24, 800, 100); shelf(24, 960, 50);
        solidShelf(600, 860, 136);
        // the ceiling ends at the landing's west edge:
        // over the landing itself the sky is open, so the
        // fox can jump from the landing onto the roof
        solids.push({
          x: 124, y: F - 1040, w: 476, h: 22,
          kind: "brick", icon: "glide",
        });
        solids.push({ x: 124, y: F - 1600, w: 22, h: 560, kind: "brick" });
        spikes.push({ x: 124, y: F - 1648, w: 22, h: 26 }); // wall top is not a floor
        // the fin reaches down to 840, not the landing's
        // 860: at 860 a triple jump plus a flat dash under
        // the fin landed on the shelf with no wings. The
        // glide route dives under 840 and flares back up
        // to the 860 landing; a dash stays flat and meets
        // the fin's face or falls short below it.
        solids.push({ x: 480, y: F - 1040, w: 22, h: 200, kind: "brick" });
        plat(124, F - 560, 476, "platform", false);
        spikes.push({ x: 124, y: F - 586, w: 476, h: 26 });
        // the glide ceiling's top is spiked: walking it to
        // the roof would skip the glide entirely
        spikes.push({ x: 124, y: F - 1088, w: 476, h: 26 });
      } else if (c.id === 5) {
        // 壁キック: a short chimney over the workshop; the
        // landing at 1220 is past any triple jump from 620
        // (~545 at full jump gear, to 1165) and past a
        // glide, which cannot net height over its launch
        shelf(24, 620);
        shelf(280, 620, 198);
        wall(280, F - 700, 580, "wallkick"); // entry gap under the west wall
        wall(434, F - 620, 660, "wallkick");
        shelf(24, 1220, 410);
        shelf(520, 1120); // east toward the enclosure roof
      } else {
        // 卒業: dash a 376px gap under a ceiling (jump
        // arcs bonk it), then triple 400px to the summit
        // door shelf — past a double at full jump gear
        // (~374) from either shelf
        shelf(24, 620);
        solidShelf(600, 620, 120);
        solids.push({
          x: 224, y: F - 700, w: 376, h: 22,
          kind: "brick", icon: "dash",
        });
        // the wall top (1400) is 780px over the west shelf:
        // past a triple jump at full gear (~545) and past
        // any glide, which cannot net height over its
        // launch — the graduation still takes the dash
        solids.push({ x: 224, y: F - 1400, w: 22, h: 700, kind: "brick" });
        spikes.push({ x: 246, y: F - 748, w: 354, h: 26 });
        // lips on both walls at 800: wall-kicking up the
        // seal wall or the ceiling wall bonks the lip, so
        // the graduation still takes dash + triple even
        // with glide and wall-kick in hand
        solids.push({ x: 246, y: F - 822, w: 96, h: 22, kind: "brick" });
        solids.push({ x: 640, y: F - 822, w: 96, h: 22, kind: "brick" });
        spikes.push({ x: 246, y: F - 848, w: 96, h: 26 });
        spikes.push({ x: 640, y: F - 848, w: 96, h: 26 });
        spikes.push({ x: 224, y: F - 1448, w: 22, h: 26 }); // wall top is not a floor
        shelf(520, 1080);
      }
      // over the enclosure roof: a stone pillar at its west
      // end (its top is past every earlier technique's reach
      // from the entry shelves, so the roof cannot be taken
      // without this floor's technique), then two gold
      // shelves across the roof to the forward door standing
      // on the roof's east end. A miss anywhere here lands
      // on the roof itself and simply retries.
      // the pillar stands a step east of the roof's west
      // edge, so floor 4's glide landing (under the roof,
      // flush with the west wall) can hop onto the roof
      // first and then over the pillar
      solids.push({
        x: 860, y: F - 1260, w: 48, h: 198, kind: "brick",
        icon: soldHere ? soldHere.id : "dash",
      });
      // one gold shelf over the roof, then the door: east
      // of here floor 5's glide ceiling steps poke through
      // the roof, so the door stands clear of them at 1100
      shelf(960, 1210, 140);
      signs.push({
        x: 700, y: F - 1130,
        icon: soldHere ? soldHere.id : "triple",
      });
      doors.push({
        x: 1150, y: F - SEAL_TOP,
        label: c.id < 6 ? "上の階" : "頂上へ",
        prompt: c.id < 6 ? "上の階へ進む" : "頂上へ進む",
        kind: "move",
        toX: DOOR_RETURN_X + 76,
        toFloorY: c.id < 6 ? F - FLOOR_H : TOP_Y,
        opensWhenCleared: c.id,
        lockedHint: soldHere
          ? `${soldHere.name}を覚えると開く`
          : "この階を一周クリアすると開く",
      });
    }
    if (c.id === 3) {
      // the duel gate, in floor 3's door row only: the
      // arena opens from stage 3, and this is its door
      doors.push({
        x: DOOR_DUEL_X, y: F, label: "決闘の門",
        prompt: "決闘場へ行く", kind: "arena",
      });
    }
    courseStarts.push({
      courseId: c.id, floorY: F,
      gateX: 820, startX: 740, spawnX: SPAWN_X,
      goalX: c.id === 6 ? 1520 : c.id === 5 ? 1540 : 1440,
      goalY: c.id === 6 ? F - 860 : T,
      // the authored goal ledge plat() for this floor
      goalMinX: c.id === 6 ? 1400 : c.id === 5 ? 1460 : 1330,
      goalMaxX: 1616,
      // the dash course's spike bed starts at 860, so its
      // lap starts back at the gate with room to dash-jump;
      // the old shared spawn (810) stood inside the bed
      runX: c.id === 4 ? 690 : 810,
    });
    if (c.id === 1) {
      // 集いの広間 on floor 1's LEFT side: the authored
      // floor shifts east by HALL_W and the facilities
      // stand in the freed west wing, left to right —
      // 衣装の鏡, ショップ, 取引所, 試し跳びの庭 — at a
      // 220px pitch. Bodies and name plates clear each
      // other by 90px+, the practice door's plate ends
      // ~290px west of the forward door's plate, and the
      // workshop gallery starts east of every plate.
      shiftFrom(mark, HALL_W);
      ground(0, F, HALL_W);
      solids.push({
        x: 0, y: F - FLOOR_H, w: 18, h: FLOOR_H, kind: "brick",
      }); // west outer wall of the hall
      doors.push(
        { x: 140, y: F, label: "衣装の鏡", prompt: "ショップで帽子と服装を見る", kind: "wardrobe" },
        { x: 360, y: F, label: "ショップ", prompt: "ショップを開く", kind: "shop" },
        // the display kart between shop and exchange is
        // the grand prix gate: walk up and press E to race
        { x: 474, y: F, label: "星屑グランプリ", prompt: "8人対戦レースに出る", kind: "race" },
        // east of the old 580: at 580 the 取引所 plate
        // (528..632) sat on the 星屑グランプリ plate
        // (378..570); at 624 the plates clear by 2px and
        // the board body still clears the practice door
        { x: 624, y: F, label: "取引所", prompt: "取引所を開く", kind: "trade" },
        { x: 800, y: F, label: "試し跳びの庭", prompt: "練習場へ行く", kind: "practice" },
        // the coin-play corner east of the practice door:
        // its plate (~950..1090) clears the practice plate
        // (~716..884) and the workshop starts past HALL_W
        { x: 1020, y: F, label: "遊び広場", prompt: "遊び広場でコインを使って遊ぶ", kind: "play" },
      );
      // a cloud step up to the workshop galleries: floor 1
      // has no air jump yet, and hopping up via a block top
      // (head-butting it on the way) was the only route to
      // the upper perks. Step -> gallery -> gallery, each
      // rise a plain jump, clear of the door plates.
      plat(1200, F - 150, 120, "cloud");
    } else {
      shiftFrom(mark, FLOOR_OFF[c.id] as number);
    }
  }

  // ----- summit: the star crown waits here, and east of it
  // a last staircase climbs to the upper right, to the door
  // of the hidden corridor above -----
  // the summit floor is whole: the stage-6 forward door
  // arrives here directly, nothing emerges through the slab
  const summitMark = marks();
  ground(0, TOP_Y, FLOOR_W);
  solids.push({
    x: FLOOR_W - 18, y: TOP_Y - FLOOR_H, w: 18, h: FLOOR_H, kind: "brick",
  });
  shards.push({ id: "s8-crown", x: 900, y: TOP_Y - 330, base: 36000 });
  // the staircase tops out at +360: the camera shows
  // ~388px above the feet at desktop and low-window sizes
  // (more on a phone), so the top step stays on screen
  // from the summit floor and the 星屑の扉 plate is in
  // frame from the second step instead of cropping off
  plat(1920, TOP_Y - 120, 200, "cloud");
  plat(2100, TOP_Y - 240, 200, "cloud");
  plat(2260, TOP_Y - 360, 300);
  shards.push({ id: "s8-decoy", x: 2200, y: TOP_Y - 288, base: 36000 });
  shards.push({ id: "s8-edge", x: 2020, y: TOP_Y - 168, base: 36000 });
  fakeWalls.push({ x: 1960, y: TOP_Y - 218, w: 40, h: 218 });
  caches.push({ id: "c8-alcove", x: 2020, y: TOP_Y - 38, base: 36000 });
  hints.push({ id: "h8", x: 1820, y: TOP_Y, text: RIDDLES[8] as string });
  doors.push({
    x: 2490, y: TOP_Y - 360, label: "星屑の扉", prompt: "星屑の扉を開く",
    kind: "move", toX: DOOR_RETURN_X + 76, toFloorY: HIDDEN_Y,
  });
  doors.push({
    x: DOOR_RETURN_X, y: TOP_Y, label: "下の階", prompt: "下の階へ戻る",
    kind: "move", toX: 148,
    toFloorY: STAGE_Y[6] as number,
  });
  shiftFrom(summitMark, FLOOR_OFF[8] as number);

  // ----- 決闘場 (arena), one floor below the tower foot,
  // rebuilt as a colosseum: tiered stone stands rising to
  // both walls, a central tower with a crown platform, two
  // spring pads that launch fighters to the high tiers, and
  // a patrol ferry crossing the middle airspace. Symmetric,
  // so neither side owns the map; every tier is a plain jump
  // (rise <= 160) from the one below, so a brand-new fox —
  // or a CPU fighter — can tour the whole arena.
  ground(0, ARENA_Y, FLOOR_W);
  solids.push({ x: 0, y: ARENA_Y - FLOOR_H, w: 26, h: FLOOR_H, kind: "brick" });
  solids.push({
    x: FLOOR_W - 26, y: ARENA_Y - FLOOR_H, w: 26, h: FLOOR_H, kind: "brick",
  });
  // amphitheatre steps rising to both walls
  plat(90, ARENA_Y - 140, 460);
  plat(FLOOR_W - 550, ARENA_Y - 140, 460);
  plat(270, ARENA_Y - 290, 380);
  plat(FLOOR_W - 650, ARENA_Y - 290, 380);
  plat(460, ARENA_Y - 440, 300, "cloud");
  plat(FLOOR_W - 760, ARENA_Y - 440, 300, "cloud");
  plat(120, ARENA_Y - 590, 270, "cloud");
  plat(FLOOR_W - 390, ARENA_Y - 590, 270, "cloud");
  // central obelisk: cover from flat fire, crown slab on top
  solids.push({
    x: FLOOR_W / 2 - 34, y: ARENA_Y - 360, w: 68, h: 360, kind: "brick",
  });
  plat(FLOOR_W / 2 - 160, ARENA_Y - 480, 320, "cloud");
  plat(FLOOR_W / 2 - 320, ARENA_Y - 170, 170, "cloud");
  plat(FLOOR_W / 2 + 150, ARENA_Y - 170, 170, "cloud");
  plat(FLOOR_W / 2 - 340, ARENA_Y - 330, 160, "cloud");
  plat(FLOOR_W / 2 + 180, ARENA_Y - 330, 160, "cloud");
  spring(740, ARENA_Y, 1460);
  spring(FLOOR_W - 740, ARENA_Y, 1460);
  patrol(FLOOR_W / 2 - 420, ARENA_Y - 820, 700, 0, 170, 7.5);
  // --- arena v2: cover, towers, a crown, lifts, warp pads ---
  // cover pillars on the ground floor with a slab on top:
  // break line of sight, then take the high shot over them
  for (const px of [620, FLOOR_W - 664]) {
    solids.push({ x: px, y: ARENA_Y - 190, w: 44, h: 190, kind: "brick" });
    plat(px - 40, ARENA_Y - 300, 124, "cloud");
  }
  // side towers: an upper wall and a roof slab over the
  // second tier. The old ground-floor wall sealed each
  // spawn corner (the tier above left no jump clearance),
  // trapping fighters — and the CPU — against it forever;
  // the ground lane now runs corner to spring unbroken
  for (const tx of [300, FLOOR_W - 344]) {
    solids.push({ x: tx, y: ARENA_Y - 460, w: 44, h: 160, kind: "brick" });
    plat(tx - 60, ARENA_Y - 470, 190, "cloud");
  }
  // the crown platform high over the obelisk: the best
  // firing perch in the pit, reached by spring, lift or
  // the ferry — and exposed from everywhere
  plat(FLOOR_W / 2 - 140, ARENA_Y - 660, 280, "cloud");
  spring(FLOOR_W / 2 - 150, ARENA_Y, 1700);
  spring(FLOOR_W / 2 + 150, ARENA_Y, 1700);
  // spike beds flanking the obelisk base: the short way
  // across the middle is the dangerous way
  spikes.push({ x: FLOOR_W / 2 - 330, y: ARENA_Y - 26, w: 170, h: 26 });
  spikes.push({ x: FLOOR_W / 2 + 160, y: ARENA_Y - 26, w: 170, h: 26 });
  // vertical lifts at both ends, ground to top tier
  patrol(150, ARENA_Y - 180, 0, -400, 130, 6.5);
  patrol(FLOOR_W - 280, ARENA_Y - 180, 0, -400, 130, 6.5, 0.5);
  // ----- 試し跳びの庭 (practice garden), far below the
  // arena: a vast hall (full world width, 4550 tall) where
  // every technique works whether bought or not. Zones:
  // jump staircase to the sky, long dash beds, two wall-
  // kick towers, a glide sea with safe islands, high
  // springs for dive->flare and glide-dash practice.
  // Falling always lands on the garden floor or an island;
  // return doors west / centre / east, reset in pause.
  ground(0, PRAC_Y, WORLD_W);
  solids.push({ x: 0, y: PRAC_Y - PRAC_H, w: 26, h: PRAC_H, kind: "brick" });
  solids.push({
    x: WORLD_W - 26, y: PRAC_Y - PRAC_H, w: 26, h: PRAC_H, kind: "brick",
  });
  for (const dx of [120, 2900, WORLD_W - 260]) {
    doors.push({
      x: dx, y: PRAC_Y, label: "集いの広間へ",
      prompt: "集いの広間へ戻る",
      kind: "move", toX: 470, toFloorY: HUB_Y,
    });
  }
  hints.push({
    id: "prac", x: 300, y: PRAC_Y,
    text: "広い練習場。買っていない技も武器も全部試せる。Bキー・ショップの武器棚で未所持武器を試し使い、F攻撃、R持ち替え、[ ]で武器切替。的ダミーで間合いを確認。西・中央・東の扉から戻れる",
  });
  hints.push({
    id: "prac-weapon", x: 560, y: PRAC_Y,
    text: "武器練習：的ダミーは東へ並んでいる。銃はマウス／ドラッグ／, .キーで照準、Fかクリックで攻撃。剣はエイム不要で近づいて振る。試し使いでコインも所持も変わらない",
  });
  hints.push({
    id: "prac-dash", x: 1240, y: PRAC_Y,
    text: "ダッシュ練習：跳んでShiftで長いトゲ床を渡ろう。滑空中はダッシュを何度でも使える（短い間隔が空く）",
  });
  hints.push({
    id: "prac-wall", x: 2350, y: PRAC_Y,
    text: "壁キック練習：壁に触れて↑を押し続けると蹴り続ける。高い塔は途中の棚で休める",
  });
  hints.push({
    id: "prac-glide", x: 3300, y: PRAC_Y,
    text: "滑空練習：大きなバネで跳んで落下中に↑で翼を開く。↓急降下で速度をため、↑で大きく上昇。滑空中ダッシュも何度でも",
  });
  hints.push({
    id: "prac-sky", x: 4700, y: PRAC_Y,
    text: "高空練習：東のバネから天井近くまで跳んで、庭の端から端まで滑空してみよう。島に降りれば安全",
  });
  // jump staircase: plain -> double -> triple, all the
  // way to a sky shelf 3600 up, with rest clouds between
  const steps: [number, number, number][] = [
    [340, 170, 200], [580, 430, 200], [820, 760, 220],
    [560, 1120, 220], [820, 1500, 240], [560, 1900, 240],
    [840, 2320, 260], [560, 2760, 260], [860, 3220, 300],
    [620, 3680, 340],
  ];
  for (const [sx, sy, sw] of steps) plat(sx, PRAC_Y - sy, sw, "cloud");
  signs.push({ x: 470, y: PRAC_Y - 260, icon: "double" });
  signs.push({ x: 700, y: PRAC_Y - 620, icon: "triple" });
  signs.push({ x: 700, y: PRAC_Y - 2050, icon: "triple" });
  spring(1080, PRAC_Y, 3200);
  // long dash beds at ground and shelf height
  spikes.push({ x: 1300, y: PRAC_Y - 26, w: 380, h: 26 });
  signs.push({ x: 1360, y: PRAC_Y - 90, icon: "dash" });
  plat(1980, PRAC_Y - 170, 220, "cloud");
  plat(1320, PRAC_Y - 520, 240, "cloud");
  spikes.push({ x: 1580, y: PRAC_Y - 546, w: 520, h: 26 });
  plat(2140, PRAC_Y - 520, 240, "cloud");
  // wall-kick towers: a friendly chimney and a tall one
  wall(2480, PRAC_Y - 260, 900, "wallkick");
  wall(2660, PRAC_Y, 1160, "wallkick");
  plat(2720, PRAC_Y - 1120, 240, "cloud");
  signs.push({ x: 2570, y: PRAC_Y - 130, icon: "wallkick" });
  wall(4380, PRAC_Y - 300, 2100, "wallkick");
  wall(4580, PRAC_Y, 2400, "wallkick");
  plat(4460, PRAC_Y - 1250, 180, "cloud");
  plat(4640, PRAC_Y - 2350, 300, "cloud");
  signs.push({ x: 4480, y: PRAC_Y - 130, icon: "wallkick" });
  // glide sea: spike water with safe islands, high springs
  // at both ends so dive->flare and glide-dash chains can
  // cross the whole garden without touching down
  spring(3300, PRAC_Y, 4400);
  spring(5350, PRAC_Y, 4400);
  spring(2900, PRAC_Y - 1180, 3000);
  plat(2820, PRAC_Y - 1180, 240, "cloud");
  for (const ix of [3450, 4150, 4850]) {
    plat(ix, PRAC_Y - 60, 300, "cloud");
    plat(ix + 40, PRAC_Y - 620, 220, "cloud");
  }
  spikes.push({ x: 3380, y: PRAC_Y - 26, w: 620, h: 26 });
  spikes.push({ x: 4080, y: PRAC_Y - 26, w: 620, h: 26 });
  spikes.push({ x: 4780, y: PRAC_Y - 26, w: 520, h: 26 });
  signs.push({ x: 3300, y: PRAC_Y - 240, icon: "glide" });
  signs.push({ x: 5350, y: PRAC_Y - 240, icon: "glide" });
  // sky shelves across the top for long glides
  for (const [sx, sy, sw] of [
    [1300, 3950, 420], [2200, 4150, 420], [3150, 4000, 460],
    [4100, 4200, 460], [5050, 4000, 520],
  ] as [number, number, number][]) plat(sx, PRAC_Y - sy, sw, "cloud");
  signs.push({ x: 3150, y: PRAC_Y - 3820, icon: "glide" });
  // patrol ferries linking the mid heights
  patrol(1750, PRAC_Y - 980, 520, 0, 180, 7);
  patrol(3550, PRAC_Y - 1650, 640, -420, 200, 8, 0.4);
  patrol(4700, PRAC_Y - 2900, -560, 380, 200, 8, 0.7);

  for (const b of blocks) {
    solids.push({ x: b.x, y: b.y, w: BLOCK, h: BLOCK, kind: "block", block: b });
  }
  return {
    width: WORLD_W, solids, movers, spikes, gates,
    checkpoints, blocks, courseStarts, signs,
    caches, shards, hints, fakeWalls, springs, doors,
  };
}

// cumulative effect of a refinement at a level, for the bubble.
// Nothing here stops growing: percentages keep adding up, and the
// discount / luck figures approach their limit without reaching it.
// combined discount percent for an already-multiplied factor
const pctOffCombined = (factor: number) => {
  const pct = (1 - factor) * 100;
  return pct < 99.95
    ? pct.toFixed(1)
    : pct.toFixed(4).replace(/0+$/, "").replace(/\.$/, ".0");
};
const pctOff = (perLevel: number, lv: number) => {
  const pct = (1 - discountFactor(perLevel, lv)) * 100;
  // never print a flat 100.0%: the discount approaches it
  // without reaching it, so show more digits as it closes in
  return pct < 99.95
    ? pct.toFixed(1)
    : pct.toFixed(4).replace(/0+$/, "").replace(/\.$/, ".0");
};
export function perkTotalText(id: string, lv: number): string {
  switch (id) {
    case "coinbag": {
      const mul = coinbagMul(lv);
      return `自分のクリア報酬 ${fmtMul(mul)}`;
    }
    case "fortune": return `試練の報酬 +${fmtNum(8 * lv)}%`;
    case "shadowbell": return `影狐の持ち帰り +${fmtNum(10 * lv)}%`;
    case "timebonus": return `速さの褒美 +${fmtNum(15 * lv)}%`;
    case "recordpen": return `記録更新の褒美 +${fmtNum(50 * lv)}%`;
    case "merchant": return `工房の値段 −${pctOff(0.05, lv)}%`;
    case "firstbonus": return `初めてのクリアの褒美 +${fmtNum(25 * lv)}%`;
    case "moonseal": return `留守の持ち帰り +${fmtNum(25 * lv)}%`;
    case "sealbonus":
      return `新しい印1つで、報酬の${fmtNum(25 + 5 * Math.max(0, lv - 1))}%ぶん`;
    case "ghostcall": return `影狐を呼ぶ値段 −${pctOff(0.08, lv)}%`;
    case "unitcraft": return `報酬の刻印の値段 −${pctOff(0.08, lv)}%`;
    case "emblembonus": return `紋章1つにつき、すべてのコイン +${fmtNum(2 * lv)}%`;
    case "luck":
      return `クリア時${Math.round(luckChance(lv) * 100)}%で報酬 +${fmtNum(luckBonusRate(lv) * 100)}%`;
    case "starfeather": return `落ちても受け止める ${fmtNum(lv)}回`;
    case "ghostnest": return `影狐の持ち帰り +${fmtNum(6 * lv)}%`;
    case "crownstamp": return `すべてのコイン +${fmtNum(10 * lv)}%`;
    case "shadowclone": return `影狐の持ち帰り +${fmtNum(8 * lv)}%`;
    case "stardust": return `すべてのコイン +${fmtNum(12 * lv)}%`;
    case "foxstar": return `影狐の持ち帰り +${fmtNum(12 * lv)}%`;
    case "lapbell": return `速さの褒美 +${fmtNum(20 * lv)}%`;
    default: return `Lv${lv}`;
  }
}

// 宝探しの札: the chance of a bonus payout on a clear creeps toward
// certainty and the bonus itself keeps growing, level after level
export const luckChance = (lv: number) =>
  lv <= 0 ? 0 : 1 - 0.95 * Math.pow(0.985, lv - 1);
export const luckBonusRate = (lv: number) =>
  lv <= 0 ? 0 : 0.5 + 0.05 * (lv - 1);

// ---------- engine ----------

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string; size: number; grav: number;
  icon?: string; // a bought item popping out of its block, drawn as its icon
  shape?: string; // trail-effect shape (star / petal / snow / flame / ...)
  rot?: number;
}

interface Popup {
  x: number; y: number; text: string; color: string; life: number; size: number;
  key?: string; // same-key popups replace instead of stacking
}

// Shadow foxes are accounted per stage, not per fox: however many
// thousands are running, one accumulator per stage tracks their
// laps, so the count can grow forever without lag. Coins drip in
// continuously at exactly the written 枚/分 rate (whole coins as
// they accrue, the fraction banked), instead of landing in one
// lump per lap — and the clock is real elapsed time, never the
// capped physics dt, so a laggy frame rate cannot quietly slow
// the income below what the HUD and the speech bubbles promise.
interface GhostRt {
  courseId: number;
  credit: number; // fractional laps, for the per-lap popup timing
  bank: number; // fractional coins accrued toward the next whole coin
  popupAcc: number; // coins paid since the last lap popup
}

const PW = 34;
const PH = 44;

// Camera scale: a closer frame — ~540px of height and
// ~580px of width in a low or zoomed window. The old
// 640px height budget, clamped at the floor's underside,
// pushed the workshop's upper block row and its price
// tags up under the HUD bar on every floor; at 540px the
// upper row stays out of frame from the ground and
// enters below the HUD as the fox climbs the gallery,
// and the boxes read at arm's length instead of across
// the room. The summit staircase still fits: the area
// clamp seats the fox low there.
const viewScale = (cssW: number, cssH: number) =>
  Math.min(1.4, Math.max(0.5, Math.min(cssW / 580, cssH / 540)));

// Every action has its own motion now: a tucked jump, a
// backflip on the second jump, a star-spin on the third, a
// horizontal dash lean with afterimages, spread-wing glide, a
// wall-slide scrape, a split-leg wall kick, a landing crouch
// and a skid when turning at speed. MotionKind is the timed
// flourish started by an input; Pose is what the body is doing
// this frame, derived from physics plus that flourish.
export type MotionKind =
  | "none" | "jump" | "double" | "triple" | "dash" | "wallkick" | "land";
export type Pose =
  | "idle" | "run" | "skid" | "jump" | "fall" | "double" | "triple"
  | "dash" | "glide" | "wallslide" | "wallkick" | "land" | "crouch";
const MOTION_DUR: Record<MotionKind, number> = {
  none: 0, jump: 0.28, double: 0.46, triple: 0.55,
  dash: 0.3, wallkick: 0.34, land: 0.22,
};
// Calm, deliberate platforming: the run itself is unhurried, but
// the jump arc is tight — gravity and jump velocity are scaled up
// together so heights stay where the courses expect them (plain
// ~187px, 二段 ~346px, 三段 ~505px) while the time spent floating
// in the air shrinks, so a jump answers and lands when expected.
// Falls are faster than rises, and the apex hangs a brief moment
// while the jump key is held. These are the base body: equipped
// skin / pet / effect skills bend run speed and jump height a
// little (jump capped), techniques never do.
const GRAV_RISE = 2910;
const GRAV_FALL = 3700;
const JUMP_VEL = 1010;
const RUN_SPEED = 330;
const DASH_SPEED = 780;

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData;
  private cb: Callbacks;
  private raf = 0;
  private last = 0;
  private time = 0;
  private destroyed = false;

  private scene: Scene = buildWorld();
  private activeCourseId = 0;
  private courseId = 0;
  private state: "play" = "play";
  private started = true;
  private paused = false;

  private px = spawnXFor(1);
  private py = HUB_Y - PH;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1; // the main route runs right
  private grounded = false;
  private coyote = 0;
  private jumpBuffer = 0;
  private airJumps = 0;
  // glide pitch state: wings open on a fresh airborne ↑
  // press (never from a ground-held ↑, which just keeps
  // jumping), then ↑ flares (slow, hold height, climb on
  // stored speed), ↓ dives (fast fall, speed builds), and
  // neither settles to the cruising sink
  private gliding = false;
  private glideSpeed = 415;
  private glideAt = 0;
  // stored height, in px of climb: diving banks 92% of the
  // height it spends, cruising sink banks 45%, and a flare
  // spends it 1:1 as it climbs — so the climb always answers
  // the dive that paid for it, short or long, and repeated
  // dive/flare cycles can never net height (see step)
  private glideEnergy = 0;
  // body pitch while gliding: nose-down in a dive, nose-up
  // through a flare climb, eased so the turn reads as one
  // smooth pull-up instead of a snap
  private glidePitch = 0.52;
  private glideClimbSfx = false; // rising whoosh already played
  private jumpPressAirborne = false;
  private dashTime = 0;
  private dashGrounded = false; // dash began on the ground: jump stays available
  private glideDash = false; // dash began mid-glide: wings stay open
  private glideDashDir = 0; // -1 up (↑+dash) / 0 flat / 1 down (↓+dash)
  private physDt = 1 / 120; // current physics substep, for jump calibration
  private dashCd = 0;
  private airDashUsed = false;
  private wallDir = 0;
  private wallKickLock = 0; // brief grace after a wall kick
  private bonkLock = 0; // dazed air control after a ceiling bonk
  // wall-kick feel: a carved wall within paw's reach counts
  // even before the body overlaps it, and stays kickable
  // for a breath after leaving it — the old test only knew
  // the exact frame of overlap, so a press a hair early or
  // late fell through
  private wallNearDir = 0;
  private wallCoyote = 0;
  private wallCoyoteDir = 0;
  private runPhase = 0;
  private squash = 0;
  private motionKind: MotionKind = "none";
  private motionT = 0; // seconds since the flourish started
  private afterimages: {
    x: number; y: number; facing: 1 | -1; pose: Pose; life: number; rot: number;
  }[] = [];
  private afterimageAcc = 0;
  private invuln = 0;
  private standingMover: Mover | null = null;
  private standingOneWay = false;
  // set by a ↓ drop-through: while falling, star platforms
  // and climb-route spikes are passed through, so dropping
  // from an entrance cloud lands on the balcony of the stage
  // below instead of on its climb route. Cleared on
  // landing, or by jumping.
  private descending = false;
  // the last safe foothold outside a course: touching climb
  // spikes returns the fox here. The old spike bounce
  // (up and away from the bed's centre) could be chained
  // across a whole bed on invulnerability, crossing dash
  // tunnels without the dash, and under a low ceiling it
  // bounced the fox up and down on the bed itself.
  private lastSafe = { x: spawnXFor(1), y: HUB_Y - PH };

  private camX = 0; // opening frame: workshop left, route stretching right
  private camY = 0;
  // spectate camera: frame everyone, follow one fighter, or
  // roam free (drag / arrow keys / wheel zoom). Purely a
  // camera — it never touches fighter controls or presence.
  private specMode: "all" | "follow" | "free" = "all";
  private specTargetId = "";
  private specZoom = 1;
  private specX = FLOOR_W / 2;
  private specY = ARENA_Y - 320;
  private specDrag: { id: number; x: number; y: number } | null = null;
  private viewW = 900;
  private viewH = 600;
  private shake = 0;
  private district = districtAt(HUB_Y).name;
  private districtId = 1; // sticky: the staircase overlaps the
  // floor above, so east of the seal the district only
  // changes by door / teleport, never by height alone
  private banner = "";
  private bannerUntil = 0;
  // the summit goal pays once per visit; leaving the
  // summit re-arms it, so the crown terrace is a goal to
  // reach again, not a room with nothing in it
  private summitGoalArmed = true;

  private timer = 0;
  private deaths = 0;
  private reviveCharges = 0;
  private progressMax = 0;
  private respawn = { x: spawnXFor(1), y: HUB_Y - PH };
  private checkpointHit = false; // mid-course respawn already claimed this lap
  private recording: number[][] = [];
  private recAcc = 0;

  private particles: Particle[] = [];
  private particlePool: Particle[] = []; // recycled, no per-frame garbage
  private petX = spawnXFor(1) - 52;
  private petY = HUB_Y - PH - 6;
  private petFacing: 1 | -1 = 1;
  private petPhase = 0; // each pet's own gait clock
  private petTilt = 0;
  private petSquash = 0; // + squash / - stretch, per pet gait
  private petSpeed = 0; // smoothed follow speed, drives the gait
  private petReactKind: MotionKind = "none";
  private petReactT = 0;
  private petFxAcc = 0;
  private trailAcc = 0;
  private trailIdx = 0;
  private popups: Popup[] = [];
  private ghostsRt: GhostRt[] = [];
  private input = { left: false, right: false, down: false, jump: false, dash: false, attack: false };
  private jumpPressed = false;
  private dashPressed = false;
  private downPressed = false;
  private dashBuffer = 0;
  private jumpCutDone = true; // variable jump height, once per jump
  private keysDown = new Set<string>(); // physical keys, so releasing
  // one of two jump keys does not cut the jump
  private frameDt = 1 / 60;
  private bubbleKey = ""; // nearest workshop block, for the bubble
  private nearBlock: BlockEnt | null = null;
  private nearDoor: DoorEnt | null = null; // door/stall in reach
  // エモート: a four-figure routine dealt by the exact
  // skin+pet pair (see emoteChoreography) — all 140
  // pairings travel, turn and jump differently, with the
  // pet dancing its own formation around the fox
  private emoteT = 99; // seconds since the routine started
  private crouching = false;
  private crouchT = 0; // continuous crouch seconds (bond stages)
  private bondStage = 0;
  private bondFxAcc = 0;
  private emoteDur = 3.2;
  private emoteFxAcc = 0;
  private emoteSeg = -1; // figure currently playing, for bursts
  private emotePetFrom = { dx: 0, dy: 0 }; // pet offset at start
  private petEmoteScale = { sx: 1, sy: 1 };
  private prettyTrailAcc = 0;
  private lastHudKey = "";
  private bubbleT = 0; // bubble pop-in animation 0..1
  private bubblePlace: { key: string; x: number; y: number; at: number } | null = null;
  private bubbleSuppressUntil = 0; // brief quiet after rebirth, for its banner
  private hudAcc = 0;
  private toastCd = 0;
  private hintCd = new Map<string, number>(); // riddle signpost cooldowns
  private audio: AudioContext | null = null;
  // --- lag budget: everything expensive is painted or computed
  // once and reused. Block faces are offscreen sprites, block
  // descriptions and the speech-bubble layout are cached until the
  // save changes, text widths are remembered, and the physics only
  // ever tests the solids in the grid cells around the fox.
  private blockSprites = new Map<string, HTMLCanvasElement>();
  // bumped whenever a fresh life replaces the save (rebirth or
  // save deletion): block descriptions are keyed by it, so a price
  // computed for the old life — inflation included — can never be
  // served again after a reset, even if a cache clear is missed
  private saveEpoch = 0;
  private infoCache = new Map<
    string,
    { info: ReturnType<Game["blockInfoFresh"]>; coins: number; at: number }
  >();
  private bubbleSprite: { key: string; c: HTMLCanvasElement } | null = null;
  private bubbleCache: {
    key: string; title: string[]; body: string[]; status: string[]; bh: number;
  } | null = null;
  private textWidths = new Map<string, number>();
  private ghostSprites = new Map<string, HTMLCanvasElement[]>();
  private glowSprite: HTMLCanvasElement | null = null;
  private decorGrads = new Map<number, CanvasGradient>();
  private solidGrid = new Map<string, Solid[]>();
  private candBuf: Solid[] = []; // reused physics candidates (no per-step alloc)
  private visibleBuf: Solid[] = []; // reused visible solids for painting
  private charSprites = new Map<string, HTMLCanvasElement>();
  private petSprites = new Map<string, HTMLCanvasElement>();
  private ghostEcon = new Map<number, { lap: number; payout: number }>();
  // bulk-buy quotes can sum thousands of prices; recomputing
  // them on every HUD emit froze weak devices once thousands
  // were affordable, so the panel quote is cached briefly
  // (buyBulk always re-quotes exactly before spending)
  private bulkCache: { key: string; at: number; info: BulkInfo } | null = null;
  private decorFloors: { y: number; theme: Theme }[] | null = null;
  // きれい fast renderer: the still scenery (tower decor and
  // every non-moving solid) is painted once into supersampled
  // tiles and blitted after, so a frame pays a handful of image
  // copies instead of hundreds of paths, gradients and pattern
  // fills. Dynamic things (blocks, lifts, wind, foxes) still
  // draw live on top, so nothing about the picture is dropped.
  private prettyTiles = new Map<string, HTMLCanvasElement>();
  private prettyTileHits = 0;
  private prettyTileMisses = 0;
  private prettyPrefetchCd = 0;
  private adaptWarmup = 45; // cache-painting frames never tune resolution
  private skyGrads = new Map<string, CanvasGradient>();
  private blueWash = 0; // late-floor blue, eased toward its target
  private blueTarget = 0;
  private blueMinute = -1;
  // background colour drift + floor crossfade: the theme
  // in force, the one fading out, and how far the fade
  // has run (0..1 over ~4s), so a floor change melts
  // into the next colour instead of popping
  private bgTheme: Theme | null = null;
  private bgPrevTheme: Theme | null = null;
  private bgFade = 1;
  private vignetteGrad: { key: string; grad: CanvasGradient } | null = null;
  private blockCardSprites = new Map<
    string, { c: HTMLCanvasElement; w: number; h: number }
  >();
  private particleSprites = new Map<string, HTMLCanvasElement>();
  private physics60 = false; // adaptive 60Hz physics under load
  private cssW = 0; // canvas CSS size, kept by ResizeObserver so the
  private cssH = 0; // frame loop never forces a layout read
  private resizeObs: ResizeObserver | null = null;
  private lastCandidates = 0;
  // adaptive render scale: on automatic quality the resolution
  // steps down before the frame rate does, and climbs back when
  // there is headroom again
  private autoScale = 1;
  private frameEma = 1 / 60;
  private drawEma = 0;
  private updateEma = 0;
  private adaptFrames = 0;
  private adaptCooldown = 0; // frames to wait before climbing back up
  private lastDpr = 1;
  private pausedDrawn = false;
  private slowTick = false; // title screen draws at half rate
  // ----- PvP arena runtime -----
  // Projectiles fly locally at 60fps; the server referees
  // damage. My shots queue for the next heartbeat, remote
  // shots spawn advanced by their age so they appear where
  // they truly are, and hits on me queue back for the
  // server to confirm (each pellet once, spawn protection
  // absolute). HP, kills and score are the server's word.
  private inArena = false;
  private inPractice = false; // 試し跳びの庭: every technique works
  // trial loadout, lent only inside the practice garden:
  // every weapon (owned or not) can be held here, and it
  // never writes into the save — coins, ownership and the
  // real equipped pair are untouched by trying a weapon
  private trialWeapon = "pachinko";
  private trialWeapon2 = "bokken";
  // target dummies on the garden floor east of the gate:
  // hp, hit flash and a short knock-down before they stand
  // back up at full hp, so range and damage can be read
  private practiceTargets = [470, 680, 920, 1120, 3050].map((x) => ({
    x, hp: 100, flash: 0, downUntil: 0, hits: 0,
  }));
  private arenaReturn = { x: spawnXFor(1), y: HUB_Y - PH };
  private myPlayerId = "";
  private pvpHp = 100;
  private pvpKills = 0;
  private pvpDeaths = 0;
  private pvpScore = 0;
  private pvpStreak = 0;
  private pvpRespawnAt = 0; // server ms epoch
  private pvpInvulnUntil = 0; // server ms epoch
  private pvpFighters = new Map<string, PvpFighterView>();
  private projectiles: {
    x: number; y: number; vx: number; vy: number;
    weapon: string; mine: boolean; shotId: number; pellet: number;
    travelled: number; range: number; splash: number;
    fromBot?: number; // CPU fighter index that fired it (cpu mode)
    shooterId?: string; // online shooter, for team checks
    homeTurned?: number; // radians of homing bend spent so far
    weaponLv?: number; // strengthening level for local damage
    // online only: how old the shot already was when it
    // reached this client (seconds). The shooter aimed at
    // a position this stale, so the victim-side hitbox
    // grows a grace scaled by it — lag compensation
    spawnAge?: number;
  }[] = [];
  // 近距離武器の振り: a swing arc that lives a fifth of a
  // second, centred on the swinger's body the whole time —
  // the blade emanates from the body at rest and through
  // the swing, so the sector, the blade tip and the hit
  // test all ride the same moving centre at def.range.
  // Every swing stays dangerous while its arc is on
  // screen (mine, CPU and remote alike), hitting each
  // body it touches once, so what the blade visibly
  // reaches is exactly what it can hit.
  private swings: {
    x: number; y: number; angle: number; weapon: string;
    t: number; dur: number;
    shotId: number; // online swing id, 0 = local
    hostile: boolean; // a remote fighter's swing, can hit me
    hitDone: boolean;
    owner: string; // "me" | "bot:<idx>" | remote player id
    dmg: number; // raw damage for local refereeing
    hitSet: Set<string>; // bodies already cut by this swing
    // choreography by motion tier: which cut of the combo
    // this is, which way the blade travels through its
    // sector (dear blades cut back the other way), and
    // whether it is the combo's spinning finisher
    combo: number;
    dir: 1 | -1;
    finisher: boolean;
  }[] = [];
  private swingCombo = new Map<string, { n: number; at: number }>();
  private shotQueue: { x: number; y: number; angle: number; at: number; weapon: string; weaponLv: number }[] = [];
  // bumped on every arena entry so the server can tell a
  // fresh match from a heartbeat that never left, even
  // when re-entry happens between two heartbeats
  // starts random per page load: a counter restarting at 1
  // could collide with the session the server stored from
  // the last visit and hide a fresh entry from it
  private arenaSession = 1 + Math.floor(Math.random() * 1_000_000);
  private hitQueue: { shotId: number; pellet: number }[] = [];
  private seenShots = new Set<number>();
  private seenEvents = new Set<number>();
  private fireCd = 0;
  // when the last gunshot left, and where it pointed:
  // drives the recoil kick, muzzle flash and body lean
  // so firing reads as one motion, not a teleporting gun
  private lastShotAt = -9;
  private lastShotAngle = 0;
  // remote fighters' latest shots, for their recoil and
  // muzzle flash on this screen
  private remoteFlashes = new Map<string,
    { at: number; angle: number; weapon: string }>();
  // The aim is the player's own, always: mouse position,
  // a touch drag on the arena, or , / . (and Q) to swing
  // the reticle. Nothing ever aims for the fox.
  private aimAngle = 0; // world radians, reticle direction
  private aimLock: { x: number; y: number } | null = null;
  private mouseFire = false;
  private aimTouchId: number | null = null;
  private hurtFlash = 0;
  private slowUntil = 0;
  private hitmarkUntil = 0;
  private koFeed: { text: string; until: number }[] = [];
  // ----- CPU arena -----
  // Solo fights against CPU fighters, refereed locally: the
  // same colosseum, the same weapons, no network needed.
  // Bots run, jump the tiers, ride springs, aim with
  // difficulty-scaled error and fight each other too, so the
  // arena is alive even with nobody else online.
  private arenaMode: ArenaMode = "online";
  private weaponRule: WeaponRule = "all";
  private teamSize = 2;
  // rated match state, mirrored from the server heartbeat
  private rating = 1500;
  private ratedWins = 0;
  private ratedLosses = 0;
  private matchState = "";
  private opponentName = "";
  private opponentRating = 0;
  private lastEnemySeenAt = -1; // game time an enemy was last present
  private enemySeenThisMatch = false;
  private myTeam = 0; // online team assignment from the server
  // symmetric spawn assignment (server online, local CPU):
  // formation slot, 1v1 mirror pair, and the pair my next
  // respawn lands on; the killer re-places on its mirror
  private mySpawnSlot = 0;
  private mySpawnPair = 0;
  private myRespawnPair = 0;
  private spawnPlacedFor = ""; // mode+slot+pair already placed at start
  // pending mirror re-placement when my victim respawns
  // (online: game time + pair + my side; CPU adds who moves)
  private relocateAt = 0;
  private relocatePair = 0;
  private relocateSide = 0;
  private lastKoTargetId = "";
  private ratingToastAt = 0; // resolvedAt already announced
  // CPU respawn bookkeeping: who killed me / whom I killed,
  // and the mirror pair each pending respawn will use
  private cpuKillerIdx = -1;
  private cpuRespawnPair = 0;
  private countdownUntil = 0; // 3,2,1 before a duel starts
  // opponent search: entering an online/rated duel starts a
  // wait clock. The fox moves freely while waiting (only
  // attacking is held in rated, where no opponent exists
  // yet); if nobody is found in time the match becomes a
  // CPU fight instead of waiting forever.
  private waitSince = -1; // game time the search began
  private ratedCancelPending = false; // asked server to drop the queue
  private ratedCancelAt = 0;
  // rated CPU fallback result waiting for the server to
  // settle the rating: carried on every heartbeat until the
  // ack, so a dropped beat never loses the win/loss. It is
  // also kept in localStorage, so closing the tab on the
  // result banner still reports it next visit instead of
  // the pending match later reading as an abandonment.
  // Only the fallback match ever sets this — manual CPU,
  // casual, FFA and team results are never reported.
  private ratedCpuResult: "" | "win" | "loss" = (() => {
    try {
      const kept = window.localStorage.getItem("cg-rated-cpu-result");
      return kept === "win" || kept === "loss" ? kept : "";
    } catch {
      return "";
    }
  })();
  private ratedCpuPredicted = 0; // rating shown on the result
  private matchKills = new Map<string, number>(); // online, by player id
  private myMatchKills = 0; // CPU modes
  private cpuMatchDeadline = 0; // CPU decision clock
  private matchOver = false;
  private hallAt = 0; // game time to fly to the gathering hall after a match
  private arenaReturnDistrict = { name: "", stageId: 1 };
  private padCdUntil = 0;
  private cpuDifficulty = 1; // 0 弱い 1 ふつう 2 強い 3 鬼
  // continuous CPU strength 0..3: manual CPU fights use the
  // picked tier, a rated/online fallback scales it from the
  // player's rating (reaction, aim, judgement, weapon level
  // and HP all interpolate; reaction never goes instant)
  private cpuSkill = 1;
  private cpuRatingEq = 0; // rating the fallback CPU is tuned to, 0 = manual
  private cpuRespawnAt = 0; // game-time when the player revives (cpu)
  private cpuInvulnUntil = 0; // game-time spawn protection (cpu)
  private bots: {
    name: string; skin: string; weapon: string; weaponLv: number;
    weapon2: string; weapon2Lv: number;
    x: number; y: number; vx: number; vy: number; facing: 1 | -1;
    hp: number; maxHp: number; grounded: boolean;
    fireCd: number; think: number; moveDir: number; jumpAt: number;
    lastShotAt: number; lastShotAngle: number;
    target: number; // -1 = the player, else bot index
    dead: boolean; respawnAt: number; invulnUntil: number;
    kills: number; deaths: number; slowUntil: number; phase: number;
    team: number; // 0 = player's team, 1 = enemy team, 10+i = FFA
    // AI memory: last seen target position (only updated with
    // a clear line of sight — no aiming through walls), the
    // current plan, and the body moves it can spend
    memX: number; memY: number; memVx: number; memVy: number;
    memAt: number; seen: boolean;
    destX: number; destYOff: number; plan: string;
    airJumps: number; dashCd: number; dashTime: number;
    crouchUntil: number;
    stuckT: number; detourDir: number; detourUntil: number;
    routeUntil: number; lastX: number;
    wallFails: number; wallFailAt: number; airJumpAt: number;
    patrolIdx: number;
    // anti-stall bookkeeping: when a foe was last actually
    // seen, when this bot last dealt damage, when the next
    // attack may leave (reaction delay), and where the bot
    // has been pinned — a duel must always reach a finish
    lastSeenAt: number; lastDmgAt: number; atkAt: number;
    killerIdx: number; // -2 = the player, >=0 = bot index, -1 = none
    respawnPair: number; // mirror pair for the next respawn
    pinX: number; pinY: number; pinSince: number;
    repositions: number;
    ai: { switches: number; dodges: number; dashes: number;
      jumps: number; retreats: number; shots: number; swings: number };
  }[] = [];

  constructor(canvas: HTMLCanvasElement, save: SaveData, cb: Callbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
      willReadFrequently: false,
    });
    if (!ctx) throw new Error("canvas 2d unavailable");
    this.ctx = ctx;
    this.save = save;
    this.cb = cb;
    // 軽量 starts a little below native resolution; the adaptive
    // scale then settles at the sharpest level that still holds
    // the frame rate, instead of plunging and staying there
    this.autoScale =
      save.quality === "light" ? 0.58
      : save.quality === "performance" ? 0.52
      : save.quality === "pretty" ? PRETTY_SCALE
      : save.quality === "auto" || save.quality === "normal" ? 0.92
      : 1;
    this.physics60 =
      save.quality === "light" || save.quality === "performance";
    const parent = canvas.parentElement;
    this.cssW = parent?.clientWidth ?? window.innerWidth;
    this.cssH = parent?.clientHeight ?? window.innerHeight;
    if (parent && typeof ResizeObserver !== "undefined") {
      this.resizeObs = new ResizeObserver(() => {
        this.cssW = parent.clientWidth;
        this.cssH = parent.clientHeight;
      });
      this.resizeObs.observe(parent);
    }
    this.camY = HUB_Y - 560;
    // resolve each solid's colours once, and index every solid into
    // the grid cells it overlaps so a physics step only tests the
    // handful near the fox instead of the whole tower
    this.scene.solids.forEach((sol, i) => {
      sol.idx = i;
      sol.theme = themeAt(sol.y + 10);
      const cell = 160;
      const x0 = Math.floor(sol.x / cell), x1 = Math.floor((sol.x + sol.w) / cell);
      const y0 = Math.floor(sol.y / cell), y1 = Math.floor((sol.y + sol.h) / cell);
      for (let gx = x0; gx <= x1; gx++)
        for (let gy = y0; gy <= y1; gy++) {
          const key = `${gx},${gy}`;
          const bucket = this.solidGrid.get(key);
          if (bucket) bucket.push(sol);
          else this.solidGrid.set(key, [sol]);
        }
    });
    this.rebuildGhosts();
    this.applyOffline();
    // lettering sprites painted before the web fonts land
    // would keep the fallback face forever; repaint every
    // text cache once the real faces are ready
    if (typeof document !== "undefined" && document.fonts) {
      void Promise.all([
        document.fonts.load('900 20px "M PLUS Rounded 1c"'),
        document.fonts.load('800 16px "M PLUS Rounded 1c"'),
        document.fonts.load('700 16px "M PLUS Rounded 1c"'),
        document.fonts.load('900 24px "Zen Old Mincho"'),
      ]).then(() => {
        this.tagSprites.clear();
        this.blockCardSprites.clear();
        this.goalSprites.clear();
        this.gateSprites.clear();
        this.textWidths.clear();
        this.bubbleSprite = null;
        this.bubbleCache = null;
        this.prettyTiles.clear();
      }).catch(() => { /* fallback lettering stays readable */ });
    }
    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    // manual aim for the arena: mouse position, or a touch
    // drag on the arena, swings the reticle; firing is a
    // separate press, so aiming is always the player's act
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("pointerup", this.onPointerUp);
    const w = window as unknown as Record<string, unknown>;
    w.__coinGhost = {
      grant: (n: number) => {
        this.save.coins += n;
        this.save.lifeEarned += n;
        this.save.stats.earned += n;
        this.dirty();
        this.emitHud();
      },
      tp: (x: number, y?: number) => {
        this.px = x;
        this.py = y ?? HUB_Y - PH;
        this.vx = 0;
        this.vy = 0;
        this.camX = Math.max(0, Math.min(WORLD_W - this.viewW, x - this.viewW / 2));
        this.camY = this.py - this.viewH * 0.58;
      },
      enter: (id: number) => this.enterCourse(id),
      hidden: () => this.enterHidden(),
      climb: () => this.climbNext(),
      arena: () => this.enterArena(),
      cpuArena: (d = 1) => this.enterCpuArena(d),
      leaveArena: () => this.leaveArena(),
      fire: () => this.tryFire(),
      buyWeapon: (id: string) => this.buyWeapon(id),
      near: (kind: string) => {
        const b = this.scene.blocks.find((bl) => bl.kind === kind);
        if (b) {
          this.px = b.x + BLOCK / 2 - PW / 2;
          this.py = b.floorY - PH;
          this.vx = 0;
          this.vy = 0;
        }
      },
      give: (id: string) => {
        this.save.upgrades[id] = 1;
        this.dirty();
        this.emitHud();
      },
      take: (id: string) => {
        delete this.save.upgrades[id];
        this.dirty();
        this.emitHud();
      },
      unlock: (id: number) => {
        if (!this.save.unlocked.includes(id)) this.save.unlocked.push(id);
        this.dirty();
        this.emitHud();
      },
      finish: (t?: number) => {
        if (t !== undefined) this.timer = t;
        if (this.activeCourseId) this.clearCourse();
      },
      state: () => JSON.parse(JSON.stringify(this.save)) as SaveData,
      pos: () => ({
        x: this.px, y: this.py, vx: this.vx, vy: this.vy,
        grounded: this.grounded,
        timer: this.timer, coins: this.purse(),
        active: this.activeCourseId,
        ghosts: this.ghostsTotal(),
        discovered: [...this.save.discovered],
        caches: [...this.save.caches],
        starShards: [...this.save.starShards],
        activeCourse: this.activeCourseId,
        place: districtAt(this.py + PH).name,
        objective: this.objectiveText(),
        rebirths: this.save.rebirths,
        shards: this.save.shards,
        totalShards: this.save.totalShards,
        rebirthMul: this.rebirthMul(),
        rebirthGain: this.rebirthGain(),
        lifeEarned: this.save.lifeEarned,
        // the price tags exactly as drawn on the first floor, so a
        // reset can be checked against what the player sees
        blockPrices: this.scene.blocks
          .filter((b) => b.floorY === HUB_Y)
          .map((b) => {
            const info = this.blockInfo(b);
            return { kind: b.kind, ref: b.ref, label: info.label, cost: info.cost };
          }),
        skin: this.save.skin,
        pet: this.save.pet,
        effect: this.save.effect,
        weapon: this.save.weapon,
        ownedWeapons: [...this.save.ownedWeapons],
        weaponLv: { ...this.save.weaponLv },
        hpLv: this.save.hpLv,
        inArena: this.inArena,
        inPractice: this.inPractice,
        hp: this.pvpHp,
        maxHp: this.myMaxHp(),
        pvpKills: this.pvpKills,
        pvpDeaths: this.pvpDeaths,
        projectiles: this.projectiles.length,
        ownedSkins: [...this.save.ownedSkins],
      raceKart: this.save.raceKart,
      ownedRaceKarts: [...this.save.ownedRaceKarts],
      raceTire: this.save.raceTire,
      ownedRaceTires: [...this.save.ownedRaceTires],
      raceKite: this.save.raceKite,
      ownedRaceKites: [...this.save.ownedRaceKites],
      raceTrack: this.save.raceTrack,
      ownedRaceTracks: [...this.save.ownedRaceTracks],
        ownedPets: [...this.save.ownedPets],
        ownedEffects: [...this.save.ownedEffects],
        gear: this.gearStats(),
        speed: this.speed,
        jumpVel: this.jumpVel,
        quality: this.save.quality,
        pose: this.currentPose(),
        motion: this.motionKind,
        petPhase: Math.round(this.petPhase * 100) / 100,
        petTilt: Math.round(this.petTilt * 1000) / 1000,
        priceLevel: this.priceLevel(),
      }),
      perf: () => ({
        frameMs: Math.round(this.frameEma * 10000) / 10,
        drawMs: Math.round(this.drawEma * 10000) / 10,
        updateMs: Math.round(this.updateEma * 10000) / 10,
        dpr: this.lastDpr,
        autoScale: this.autoScale,
        quality: this.save.quality,
        particles: this.particles.length,
        prettyTiles: this.prettyTiles.size,
        prettyTileHits: this.prettyTileHits,
        prettyTileMisses: this.prettyTileMisses,
        physics60: this.physics60,
        candidates: this.lastCandidates,
        solids: this.scene.solids.length,
        blockSprites: this.blockSprites.size,
      }),
    };
  }

  start() {
    this.last = performance.now();
    this.ghostClock = this.last;
    const loop = (now: number) => {
      if (this.destroyed) return;
      // shadow-fox income runs on real elapsed time, every frame,
      // whatever the screen is doing — title, pause, settings, or
      // a frame rate too laggy for the capped physics dt. The
      // written 枚/分 is a promise about real minutes.
      this.tickGhosts(now);
      const rawDt = Math.max(0, (now - this.last) / 1000);
      const dt = Math.min(0.034, rawDt);
      this.last = now;
      this.frameDt = dt;
      // frame-time average drives the adaptive render scale; it is
      // only sampled while actually playing, so the title screen's
      // half rate and the frozen pause sheet never skew it
      if (this.started && !this.paused && rawDt > 0 && rawDt < 0.25)
        this.frameEma = this.frameEma * 0.95 + rawDt * 0.05;
      if (this.started && !this.paused && this.adaptWarmup > 0)
        this.adaptWarmup -= 1;
      if (
        this.started && !this.paused && this.adaptWarmup === 0 &&
        this.save.quality !== "pretty" // MAX never sheds pixels
      ) {
        this.adaptFrames += 1;
        if (this.adaptCooldown > 0) this.adaptCooldown -= 1;
        if (this.adaptFrames >= 4) {
          this.adaptFrames = 0;
          // Governor v2, driven by measured work (draw+update
          // ms inside the frame) rather than frame interval:
          // on a 60Hz display the interval is 16.7ms even when
          // the work is 2ms, so interval alone can neither
          // prove headroom nor measure overload. The step is
          // proportional to the overload — a device at 30fps
          // sheds pixels in two checks instead of ten — and
          // the climb back is just as eager when work is
          // light, so the picture is always as sharp as the
          // device can honestly hold. Floors stay readable:
          // パフォーマンス may fall to 40% (its text is drawn
          // big), 軽量 to 52%, 自動 to 55%. きれいMAX never
          // enters this governor at all.
          const floor = this.perf ? 0.4 : this.light ? 0.52
            : this.save.quality === "normal" ? 0.6 : 0.55;
          const work = this.drawEma + this.updateEma;
          const missing = this.frameEma > 0.0185;
          // frame interval is the truth: GPU compositing time
          // never shows in draw/update ms, so a GPU-bound
          // device at 30fps used to keep full resolution
          // forever because its JS work looked light
          if (missing && this.autoScale > floor) {
            const over = Math.min(2.4, this.frameEma / 0.0167);
            const step = 0.09 + 0.16 * (over - 1);
            this.autoScale = Math.max(floor, this.autoScale - step);
            this.adaptCooldown = 360; // climb back slowly: no oscillation
          } else if (
            !missing &&
            this.frameEma < 0.0172 &&
            work < 0.0075 &&
            this.adaptCooldown === 0 &&
            this.autoScale < 1
          ) {
            this.autoScale = Math.min(1, this.autoScale + 0.03);
          }
        }
      }
      // 自動・普通 on a weak device: drop physics to 60Hz
      // while frames miss (jump height is compensated,
      // gates unchanged), and restore 120Hz once there is
      // headroom again. 軽量/パフォーマンス are always
      // 60Hz; きれいMAX never drops.
      if ((this.save.quality === "auto" || this.normal) &&
          this.started && !this.paused) {
        if (this.frameEma > 0.0195) this.physics60 = true;
        else if (this.frameEma < 0.0175) this.physics60 = false;
      }
      if (this.paused && this.pausedDrawn) {
        // the pause / settings sheet covers the canvas: painting
        // the frozen tower sixty times a second is pure waste
        this.raf = requestAnimationFrame(loop);
        return;
      }
      // behind the title sheet, half rate is plenty
      this.slowTick = !this.slowTick;
      if (!this.started && this.slowTick && !this.paused) {
        this.raf = requestAnimationFrame(loop);
        return;
      }
      const t0 = performance.now();
      this.update(dt * (!this.started ? 2 : 1));
      const t1 = performance.now();
      this.draw();
      const t2 = performance.now();
      // diagnostics / climb headroom: sample real gameplay only,
      // clamped so one cache-painting or autosave hitch cannot
      // poison the average (and block resolution climbing) for
      // seconds afterwards
      if (this.started && !this.paused && this.adaptWarmup === 0) {
        this.updateEma =
          this.updateEma * 0.88 + Math.min(0.034, (t1 - t0) / 1000) * 0.12;
        this.drawEma =
          this.drawEma * 0.88 + Math.min(0.034, (t2 - t1) / 1000) * 0.12;
      }
      if (this.paused) this.pausedDrawn = true;
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    this.emitHud();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObs?.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("pointerup", this.onPointerUp);
  }

  private pointerWorld(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = this.cssW || rect.width;
    const cssH = this.cssH || rect.height;
    const scale = viewScale(cssW, cssH);
    return {
      x: this.camX + (e.clientX - rect.left) / scale,
      y: this.camY + (e.clientY - rect.top) / scale,
    };
  }
  private aimAtPointer(e: PointerEvent) {
    const w = this.pointerWorld(e);
    this.aimAngle = Math.atan2(
      w.y - (this.py + PH / 2 - 6),
      w.x - (this.px + PW / 2),
    );
  }
  private onWheel = (e: WheelEvent) => {
    if (!this.spectating || this.paused) return;
    e.preventDefault();
    this.spectateZoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
  };
  private onPointerMove = (e: PointerEvent) => {
    if (this.spectating && this.specDrag &&
        this.specDrag.id === e.pointerId) {
      const rect = this.canvas.getBoundingClientRect();
      const scale = viewScale(this.cssW || rect.width,
        this.cssH || rect.height) * this.specZoom;
      this.specX = Math.max(0, Math.min(FLOOR_W,
        this.specX - (e.clientX - this.specDrag.x) / scale));
      this.specY = Math.max(ARENA_Y - FLOOR_H, Math.min(ARENA_Y,
        this.specY - (e.clientY - this.specDrag.y) / scale));
      this.specDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if (e.pointerType === "touch") {
      // touch aim: drag anywhere on the arena to swing the
      // reticle; the attack button fires where it points
      if (this.aimTouchId === e.pointerId && (this.inArena || this.inPractice))
        this.aimAtPointer(e);
      return;
    }
    this.aimAtPointer(e);
  };
  private onPointerDown = (e: PointerEvent) => {
    if (this.spectating && !this.paused) {
      // drag pans the free camera; it never fires or aims
      if (this.specMode !== "free") this.spectateSetMode("free");
      this.specDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if ((!this.inArena && !this.inPractice) || this.paused || this.spectating) return;
    this.aimAtPointer(e);
    this.unlockAudio();
    if (e.pointerType === "touch") {
      this.aimTouchId = e.pointerId;
    } else {
      this.mouseFire = true;
      // fire on the click itself, not next frame: at
      // 20-40fps a frame of input lag is 25-50ms of the
      // enemy walking out of the reticle
      this.tryFire();
    }
  };
  private onPointerUp = (e?: PointerEvent) => {
    if (e && this.specDrag && this.specDrag.id === e.pointerId)
      this.specDrag = null;
    if (e && e.pointerType === "touch") {
      if (this.aimTouchId === e.pointerId) this.aimTouchId = null;
      return;
    }
    this.mouseFire = false;
  };

  setStarted(s: boolean) {
    this.started = s;
    if (s) {
      // first frames paint caches; they must not plunge the
      // internal resolution before real gameplay is measured
      this.frameEma = 1 / 60;
      this.drawEma = 0;
      this.updateEma = 0;
      this.adaptFrames = 0;
      this.adaptCooldown = 0;
      this.adaptWarmup = 45;
    }
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.pausedDrawn = false;
    if (paused) this.onBlur(); // no stuck keys when resuming
  }

  // settings: skins, pets and trail effects, bought with coins.
  // Each carries a physical skill (run speed / jump height / coin
  // bonus); the collection survives rebirth like the look always
  // did, and buying equips the new piece straight away.
  private gearCache: { key: string; stats: GearStats } | null = null;
  gearStats(): GearStats {
    const key =
      `${this.save.skin}|${this.save.pet}|${this.save.effect}` +
      `|${this.save.hat}|${this.save.outfit}`;
    if (this.gearCache?.key === key) return this.gearCache.stats;
    const a = skinById(this.save.skin).stats;
    const b = petById(this.save.pet).stats;
    const c = effectById(this.save.effect).stats;
    const d = hatById(this.save.hat).stats;
    const e = outfitById(this.save.outfit).stats;
    const stats = {
      speed: Math.min(
        SPEED_CAP, a.speed + b.speed + c.speed + d.speed + e.speed,
      ),
      jump: Math.min(
        JUMP_CAP, a.jump + b.jump + c.jump + d.jump + e.jump,
      ),
      coin: a.coin + b.coin + c.coin + d.coin + e.coin,
    };
    this.gearCache = { key, stats };
    return stats;
  }
  // the character's own duel performance (see SkinDef.duel)
  duelStats() {
    return skinById(this.save.skin).duel;
  }
  myMaxHp(): number {
    return maxHpFor(this.save.hpLv) + this.duelStats().hp;
  }
  setPlayerName(name: string) {
    const clean = name.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 12);
    if (this.save.playerName === clean) return;
    this.save.playerName = clean;
    this.dirty();
  }
  // the shop opens once floor 2 is cleared — its technique
  // (三段ジャンプ) taken, by the same clear definition as
  // the forward door — and that unlock is permanent: it is
  // recorded the first time it happens and survives
  // rebirth, so a new life back on floor 1 shops with no
  // restriction. Mid-match it stays closed either way;
  // practice-garden trial weapons never pass through here,
  // so trying weapons works before the unlock too.
  shopUnlocked(): boolean {
    if (this.save.cleared.includes(2) && !this.save.shopUnlockedEver) {
      this.save.shopUnlockedEver = true;
      this.dirty(true);
    }
    return this.save.shopUnlockedEver;
  }
  // 秘密のアイテム: hidden in the shop until every stage
  // is cleared, every purchasable thing is bought, and the
  // major achievements are done. Existing saves count as
  // they stand — nothing needs re-doing.
  secretProgress(): { label: string; done: boolean; detail: string }[] {
    const stages = [1, 2, 3, 4, 5, 6, 7].filter(
      (id) => this.save.cleared.includes(id)).length;
    const buyable: [string[], { id: string }[]][] = [
      [this.save.ownedSkins, SKINS],
      [this.save.ownedPets, PETS],
      [this.save.ownedEffects, EFFECTS.filter((e) => !e.secret)],
      [this.save.ownedHats, HATS],
      [this.save.ownedOutfits, OUTFITS],
      [this.save.ownedWeapons, WEAPONS],
    ];
    let ownedCount = 0, totalCount = 0;
    for (const [owned, all] of buyable) {
      totalCount += all.length;
      ownedCount += all.filter((d) => owned.includes(d.id)).length;
    }
    return [
      { label: "全ステージクリア", done: stages === 7 && this.save.crown,
        detail: `${stages}/7階${this.save.crown ? "・星冠あり" : "・星冠まだ"}` },
      { label: "購入できるものを全部買う", done: ownedCount === totalCount,
        detail: `${ownedCount}/${totalCount}` },
      { label: "紋章を6つ集める", done: this.emblems() === 6,
        detail: `${this.emblems()}/6` },
      { label: "印を18集める", done: this.sealsTotal() >= 18,
        detail: `${this.sealsTotal()}/18` },
      { label: "星のかけらを全部集める",
        done: this.save.starShards.length >= this.scene.shards.length,
        detail: `${this.save.starShards.length}/${this.scene.shards.length}` },
      { label: "転生する", done: this.save.rebirths >= 1,
        detail: `${this.save.rebirths}回` },
    ];
  }
  secretUnlocked(): boolean {
    return this.secretProgress().every((c) => c.done);
  }
  private shopLocked(): boolean {
    if (this.inMatch()) {
      this.toast("試合中はショップを使えない");
      return true;
    }
    if (!this.shopUnlocked()) {
      this.toast("ショップは2階をクリアすると開放される（初回だけ。転生後も開放済みのまま）");
      return true;
    }
    return false;
  }
  setSkin(id: string, viaRace = false) {
    if (viaRace ? this.inMatch() : this.shopLocked()) return;
    if (!this.save.ownedSkins.includes(id) || this.save.skin === id) return;
    this.save.skin = id;
    this.dirty();
    this.emitHud();
  }
  buySkin(id: string, viaRace = false): boolean {
    // the race garage sells characters for the same flat
    // tag as the shop, even before the shop itself opens:
    // the price is identical, only the counter differs
    if (viaRace ? this.inMatch() : this.shopLocked()) return false;
    const def = SKINS.find((sk) => sk.id === id);
    if (!def) return false;
    if (this.save.ownedSkins.includes(id)) {
      this.setSkin(id, viaRace);
      return true;
    }
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    this.save.ownedSkins.push(id);
    this.save.skin = id;
    this.toast(`${def.name}を買った。${statsText(def.stats)}`);
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 50);
    this.dirty();
    this.emitHud();
    return true;
  }
  setPet(id: string) {
    if (this.shopLocked()) return;
    if (!this.save.ownedPets.includes(id) || this.save.pet === id) return;
    this.save.pet = id;
    this.snapPet();
    this.dirty();
    this.emitHud();
  }
  buyPet(id: string): boolean {
    if (this.shopLocked()) return false;
    const def = PETS.find((p) => p.id === id);
    if (!def) return false;
    if (this.save.ownedPets.includes(id)) {
      this.setPet(id);
      return true;
    }
    if (this.purse() < def.price) return false;
    this.spend(def.price);
    this.save.ownedPets.push(id);
    this.save.pet = id;
    this.snapPet();
    this.toast(`${def.name}が仲間になった。${statsText(def.stats)}`);
    this.sfx("ghost");
    this.confetti(this.px + PW / 2, this.py, 50);
    this.dirty();
    this.emitHud();
    return true;
  }
  setEffect(id: string) {
    if (this.shopLocked()) return;
    if (!this.save.ownedEffects.includes(id) || this.save.effect === id) return;
    this.save.effect = id;
    this.dirty();
    this.emitHud();
  }
  buyEffect(id: string): boolean {
    if (this.shopLocked()) return false;
    const def = EFFECTS.find((e) => e.id === id);
    if (!def) return false;
    if (def.secret && !this.secretUnlocked() &&
        !this.save.ownedEffects.includes(id)) {
      this.toast("秘密のアイテムは、すべての条件を満たすと現れる");
      return false;
    }
    if (this.save.ownedEffects.includes(id)) {
      this.setEffect(id);
      return true;
    }
    if (this.purse() < def.price) return false;
    this.spend(def.price);
    this.save.ownedEffects.push(id);
    this.save.effect = id;
    this.toast(`${def.name}を買った。${statsText(def.stats)}`);
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 50);
    this.dirty();
    this.emitHud();
    return true;
  }
  // 帽子・服装: bought with coins like the rest of the gear,
  // worn over any skin, tradable on the exchange board.
  setHat(id: string) {
    if (this.shopLocked()) return;
    if (!this.save.ownedHats.includes(id) || this.save.hat === id) return;
    this.save.hat = id;
    this.dirty();
    this.emitHud();
  }
  buyHat(id: string): boolean {
    if (this.shopLocked()) return false;
    const def = HATS.find((h) => h.id === id);
    if (!def) return false;
    if (this.save.ownedHats.includes(id)) { this.setHat(id); return true; }
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    this.save.ownedHats.push(id);
    this.save.hat = id;
    this.toast(`${def.name}を買った。${statsText(def.stats)}`);
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 50);
    this.dirty();
    this.emitHud();
    return true;
  }
  setOutfit(id: string) {
    if (this.shopLocked()) return;
    if (!this.save.ownedOutfits.includes(id) || this.save.outfit === id)
      return;
    this.save.outfit = id;
    this.dirty();
    this.emitHud();
  }
  buyOutfit(id: string): boolean {
    if (this.shopLocked()) return false;
    const def = OUTFITS.find((o) => o.id === id);
    if (!def) return false;
    if (this.save.ownedOutfits.includes(id)) {
      this.setOutfit(id);
      return true;
    }
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    this.save.ownedOutfits.push(id);
    this.save.outfit = id;
    this.toast(`${def.name}を買った。${statsText(def.stats)}`);
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 50);
    this.dirty();
    this.emitHud();
    return true;
  }
  // ----- 取引所 helpers: the purse side of the exchange.
  // The wallet itself lives on the server; these move coins
  // and items in and out of the save exactly once per call,
  // after the server has confirmed its side. -----
  purseCoins(): number {
    return this.purse();
  }
  spendCoins(n: number): boolean {
    if (n <= 0 || this.purse() < n) return false;
    this.spend(n);
    this.dirty();
    this.emitHud();
    return true;
  }
  grantCoins(n: number) {
    if (!(n > 0)) return;
    this.save.coins = clampCoin(this.save.coins + clampCoin(n));
    this.dirty();
    this.emitHud();
  }
  // grand prix prize money: real income, so it counts
  // toward lifetime earnings like a lap payout does
  grantRaceReward(n: number) {
    if (!(n > 0)) return;
    const amount = clampCoin(Math.round(n));
    this.save.coins = clampCoin(this.save.coins + amount);
    this.save.stats.earned = clampCoin(this.save.stats.earned + amount);
    this.save.lifeEarned = clampCoin(this.save.lifeEarned + amount);
    this.dirty();
    this.emitHud();
  }
  // ----- 星屑グランプリ garage: karts, tires, kites
  // and courses share one counter. The price on the tag
  // is the price that leaves the purse (flat tags, no
  // stage price level), ownership is saved at once and
  // survives rebirth like every shop purchase. -----
  private raceGear(kind: "kart" | "tire" | "kite" | "track") {
    switch (kind) {
      case "kart":
        return { defs: RACE_KARTS, owned: this.save.ownedRaceKarts,
          get: () => this.save.raceKart, set: (id: string) => { this.save.raceKart = id; } };
      case "tire":
        return { defs: RACE_TIRES, owned: this.save.ownedRaceTires,
          get: () => this.save.raceTire, set: (id: string) => { this.save.raceTire = id; } };
      case "kite":
        return { defs: RACE_KITES, owned: this.save.ownedRaceKites,
          get: () => this.save.raceKite, set: (id: string) => { this.save.raceKite = id; } };
      case "track":
        return { defs: RACE_TRACKS, owned: this.save.ownedRaceTracks,
          get: () => this.save.raceTrack, set: (id: string) => { this.save.raceTrack = id; } };
    }
  }
  setRaceGear(kind: "kart" | "tire" | "kite" | "track", id: string): boolean {
    const gear = this.raceGear(kind);
    if (!gear.owned.includes(id)) return false;
    gear.set(id);
    this.dirty();
    this.emitHud();
    return true;
  }
  buyRaceGear(kind: "kart" | "tire" | "kite" | "track", id: string): boolean {
    const gear = this.raceGear(kind);
    const def = gear.defs.find((d) => d.id === id);
    if (!def) return false;
    if (gear.owned.includes(id)) return this.setRaceGear(kind, id);
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    gear.owned.push(id);
    gear.set(id);
    this.toast(`${def.name}を買った。星屑グランプリで使える`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  setRaceKart(id: string) { this.setRaceGear("kart", id); }
  buyRaceKart(id: string): boolean { return this.buyRaceGear("kart", id); }
  // ----- 遊び広場: gear, entry fees and prizes share the
  // garage rules — the price on the tag is the price that
  // leaves the purse, ownership is saved at once and
  // survives rebirth. -----
  setPlayGear(id: string): boolean {
    const def = PLAY_GEAR.find((g) => g.id === id);
    if (!def || !this.save.ownedPlayGear.includes(id)) return false;
    this.save.playGear[def.kind] = id;
    this.dirty();
    this.emitHud();
    return true;
  }
  buyPlayGear(id: string): boolean {
    const def = PLAY_GEAR.find((g) => g.id === id);
    if (!def) return false;
    if (this.save.ownedPlayGear.includes(id)) return this.setPlayGear(id);
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    this.save.ownedPlayGear.push(id);
    this.save.playGear[def.kind] = id;
    this.toast(
      `${def.name}を買った。効果：${gearEffectText(def.kind, def.power)}・報酬+${(def.power * 4).toFixed(1)}%`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  // 超高額コレクション: plaza treasures priced past
  // 無量大数 (top shelf a full 無量大数^4 and beyond).
  // The tag is exactly what leaves the purse; ownership
  // survives rebirth and each piece raises plaza prizes.
  buyPlayCollection(id: string): boolean {
    const def = PLAY_COLLECTION.find((c) => c.id === id);
    if (!def || this.save.ownedPlayCollection.includes(id)) return false;
    if (this.purse() < def.price) {
      this.toast(`コインが足りない（あと${fmtNum(def.price - this.purse())}枚）`);
      return false;
    }
    this.spend(def.price);
    this.save.ownedPlayCollection.push(id);
    this.toast(`${def.name}を買った。遊び広場の報酬が増える`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  // ギャンブル限定アイテム drops: only gambling rounds
  // drop these. Winning and a high score roll extra
  // times; rarity weights favour the common shelf, with
  // the ミシック shelf a genuine chase.
  rollGambleDrops(
    outcome: "win" | "lose" | "draw", ratio: number,
  ): string[] {
    const rolls = 1 + (outcome === "win" ? 1 : 0) +
      (ratio >= 0.6 ? 1 : 0) + (ratio >= 1 ? 1 : 0);
    const weights = [52, 26, 13, 6, 2.2, 0.8];
    const names: string[] = [];
    for (let r = 0; r < rolls; r++) {
      let roll = Math.random() * 100;
      let rarity = 0;
      for (let i = 0; i < weights.length; i++) {
        roll -= weights[i] as number;
        if (roll <= 0) { rarity = i; break; }
        rarity = i;
      }
      const shelf = GAMBLE_ITEMS.filter((it) => it.rarity === rarity);
      const item = shelf[Math.floor(Math.random() * shelf.length)];
      if (!item) continue;
      this.save.gambleItems[item.id] =
        (this.save.gambleItems[item.id] ?? 0) + 1;
      names.push(item.name);
    }
    if (names.length > 0) {
      this.dirty();
      this.emitHud();
    }
    return names;
  }
  // the entry fee: only the listed stakes — or the whole
  // purse on an all-in bet, after the plaza's own confirm
  // step — spent exactly as shown, counted as a round.
  // Returns the amount actually spent (0 = refused), so
  // the plaza can settle the prize against the real fee.
  payPlayFee(kind: PlayKind, fee: number, allIn = false): number {
    const stake = allIn ? Math.floor(this.purse()) : fee;
    if (!allIn && !PLAY_FEES.includes(fee)) return 0;
    if (stake <= 0) {
      this.toast("コインが0枚では参加できない");
      return 0;
    }
    if (this.purse() < stake) {
      this.toast(`参加費が足りない（あと${fmtNum(stake - this.purse())}枚）`);
      return 0;
    }
    this.spend(stake);
    this.save.playPlays[kind] = (this.save.playPlays[kind] ?? 0) + 1;
    this.dirty();
    this.emitHud();
    return stake;
  }
  // prize money at the end of a round: real income like a
  // lap payout, and the best score is kept for the board
  grantPlayReward(
    kind: PlayKind, score: number, reward: number,
    match?: { outcome: "win" | "lose" | "draw"; rivalRating: number },
  ): number {
    const s = Math.max(0, Math.floor(score));
    if (s > (this.save.playBest[kind] ?? 0)) this.save.playBest[kind] = s;
    let ratingDelta = 0;
    if (match) {
      ratingDelta = playRatingDelta(
        this.save.playRating, match.rivalRating, match.outcome);
      this.save.playRating = Math.max(
        100, Math.min(4000, this.save.playRating + ratingDelta));
      if (match.outcome === "win") {
        this.save.playWins += 1;
        this.save.playStreak += 1;
        if (this.save.playStreak > this.save.playBestStreak)
          this.save.playBestStreak = this.save.playStreak;
      } else if (match.outcome === "lose") {
        this.save.playLosses += 1;
        this.save.playStreak = 0;
      } else this.save.playDraws += 1;
    }
    if (reward > 0) {
      const amount = clampCoin(Math.round(reward));
      this.save.coins = clampCoin(this.save.coins + amount);
      this.save.stats.earned = clampCoin(this.save.stats.earned + amount);
      this.save.lifeEarned = clampCoin(this.save.lifeEarned + amount);
      this.save.playEarned = clampCoin(this.save.playEarned + amount);
    }
    this.dirty();
    this.emitHud();
    return ratingDelta;
  }
  // an item bought on the board arrives (not auto-equipped:
  // the buyer chooses when to wear / wield it)
  grantItem(kind: string, itemId: string): boolean {
    const owned =
      kind === "hat" ? this.save.ownedHats
      : kind === "outfit" ? this.save.ownedOutfits
      : kind === "weapon" ? this.save.ownedWeapons
      : null;
    if (!owned) return false;
    const known =
      kind === "hat" ? HATS.some((h) => h.id === itemId)
      : kind === "outfit" ? OUTFITS.some((o) => o.id === itemId)
      : WEAPONS.some((w) => w.id === itemId);
    if (!known) return false;
    if (!owned.includes(itemId)) owned.push(itemId);
    this.dirty();
    this.emitHud();
    return true;
  }
  // an item of mine sold on the board leaves the save; if it
  // was worn / wielded, the fox falls back to plain / the
  // first weapon still owned
  removeItem(kind: string, itemId: string) {
    if (kind === "hat") {
      this.save.ownedHats = this.save.ownedHats.filter((x) => x !== itemId);
      if (!this.save.ownedHats.includes("none"))
        this.save.ownedHats.unshift("none");
      if (this.save.hat === itemId) this.save.hat = "none";
    } else if (kind === "outfit") {
      this.save.ownedOutfits =
        this.save.ownedOutfits.filter((x) => x !== itemId);
      if (!this.save.ownedOutfits.includes("none"))
        this.save.ownedOutfits.unshift("none");
      if (this.save.outfit === itemId) this.save.outfit = "none";
    } else if (kind === "weapon") {
      this.save.ownedWeapons =
        this.save.ownedWeapons.filter((x) => x !== itemId);
      if (this.save.ownedWeapons.length === 0)
        this.save.ownedWeapons.push("pachinko");
      if (this.save.weapon2 === itemId) this.save.weapon2 = "";
      if (this.save.weapon === itemId) {
        this.save.weapon = this.save.weapon2 ||
          (this.save.ownedWeapons[0] as string);
        if (this.save.weapon2 === this.save.weapon) this.save.weapon2 = "";
      }
    } else {
      return;
    }
    this.dirty();
    this.emitHud();
  }
  ownsItem(kind: string, itemId: string): boolean {
    return kind === "hat" ? this.save.ownedHats.includes(itemId)
      : kind === "outfit" ? this.save.ownedOutfits.includes(itemId)
      : kind === "weapon" ? this.save.ownedWeapons.includes(itemId)
      : false;
  }
  equippedItem(kind: string): string {
    return kind === "hat" ? this.save.hat
      : kind === "outfit" ? this.save.outfit
      : this.save.weapon;
  }
  // 星の欠片の両替 at the exchange: a deliberately steep
  // rate both ways, so shards stay a rebirth reward first
  // and a coin sink / source only at the margins.
  static SHARD_BUY = 50_000_000; // coins for one shard
  static SHARD_SELL = 8_000_000; // coins back for one shard
  buyShard(): boolean {
    if (this.shopLocked()) return false;
    if (!this.spendCoins(Game.SHARD_BUY)) {
      this.toast("星の欠片を買うコインが足りない");
      return false;
    }
    this.save.shards += 1;
    this.save.totalShards += 1;
    this.toast("星の欠片を1個買った");
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  sellShard(): boolean {
    if (this.shopLocked()) return false;
    if (this.save.shards < 1) {
      this.toast("売れる星の欠片がない");
      return false;
    }
    this.save.shards -= 1;
    this.save.coins += Game.SHARD_SELL;
    this.toast(`星の欠片を売って${fmtNum(Game.SHARD_SELL)}枚になった`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  // PvP arsenal: weapons bought with coins, equipped at
  // once, strengthenable forever (+10% damage a level).
  // The arsenal survives rebirth like the rest of the gear.
  // Two weapons can be held at once: slot 1 in hand, slot 2
  // on the back, swapped with R / Tab / the switch button.
  // Buying or equipping puts the new weapon in hand and
  // moves the old one to the back.
  private heldWeaponId(): string {
    return this.inPractice ? this.trialWeapon : this.save.weapon;
  }
  private heldWeapon2Id(): string {
    return this.inPractice ? this.trialWeapon2 : this.save.weapon2;
  }
  private heldWeaponLv(id: string): number {
    // an unowned trial weapon fights at its base Lv0; an
    // owned one keeps its strengthening, read-only
    return this.save.ownedWeapons.includes(id)
      ? (this.save.weaponLv[id] ?? 0) : 0;
  }
  // 試し使い: hold any weapon in the practice garden,
  // owned or not. Nothing is bought, spent or saved.
  trialEquipWeapon(id: string, back = false): boolean {
    if (!this.inPractice) return false;
    const def = WEAPONS.find((w) => w.id === id);
    if (!def) return false;
    if (back) {
      if (this.trialWeapon === id) return this.switchWeapon();
      this.trialWeapon2 = id;
      this.toast(`${def.name}を背負った（試し使い・Rキーで持ち替え）`);
    } else {
      if (this.trialWeapon !== id) this.trialWeapon2 = this.trialWeapon;
      this.trialWeapon = id;
      const owned = this.save.ownedWeapons.includes(id);
      this.toast(
        `${def.name}を試し使い中${owned ? "" : "（未所持）"}。コインも所持も変わらない`);
    }
    this.fireCd = Math.max(this.fireCd, 0.12);
    this.emitHud();
    return true;
  }
  // [ ] / touch button: step through the whole arsenal in
  // price order without opening the shop
  cycleTrialWeapon(dir: 1 | -1): boolean {
    if (!this.inPractice) return false;
    const i = WEAPONS.findIndex((w) => w.id === this.trialWeapon);
    const next = WEAPONS[(i + dir + WEAPONS.length) % WEAPONS.length] as WeaponDef;
    return this.trialEquipWeapon(next.id);
  }
  equipWeapon(id: string): boolean {
    if (this.inPractice) return this.trialEquipWeapon(id);
    if (this.shopLocked()) return false;
    const def = WEAPONS.find((w) => w.id === id);
    if (!def || !this.save.ownedWeapons.includes(id)) return false;
    if (this.save.weapon === id) return true;
    const old = this.save.weapon;
    this.save.weapon = id;
    if (old && old !== id) this.save.weapon2 = old;
    this.toast(`${def.name}を手に持った`);
    this.dirty();
    this.emitHud();
    return true;
  }
  equipWeapon2(id: string): boolean {
    if (this.inPractice) return this.trialEquipWeapon(id, true);
    if (this.shopLocked()) return false;
    const def = WEAPONS.find((w) => w.id === id);
    if (!def || !this.save.ownedWeapons.includes(id)) return false;
    if (this.save.weapon === id) return this.switchWeapon();
    this.save.weapon2 = id;
    this.toast(`${def.name}を背負った（Rキーで持ち替え）`);
    this.dirty();
    this.emitHud();
    return true;
  }
  switchWeapon(): boolean {
    if (this.inPractice) {
      const second = this.trialWeapon2;
      if (!second) return false;
      this.trialWeapon2 = this.trialWeapon;
      this.trialWeapon = second;
      this.fireCd = Math.max(this.fireCd, 0.18);
      this.sfx("buy");
      this.toast(`${weaponById(second).name}に持ち替えた（試し使い）`);
      this.emitHud();
      return true;
    }
    const second = this.save.weapon2;
    if (
      this.inArena && second &&
      !weaponFitsRule(weaponById(second), this.weaponRule)
    ) {
      this.toast(`${WEAPON_RULE_LABEL[this.weaponRule]}ではその武器は使えない`);
      return false;
    }
    if (!second || !this.save.ownedWeapons.includes(second)) {
      if (this.inArena) this.toast("背負っている武器がない。ショップで2つ目を持とう");
      return false;
    }
    this.save.weapon2 = this.save.weapon;
    this.save.weapon = second;
    this.fireCd = Math.max(this.fireCd, 0.18);
    this.sfx("buy");
    this.toast(`${weaponById(second).name}に持ち替えた`);
    this.dirty();
    this.emitHud();
    return true;
  }
  buyWeapon(id: string): boolean {
    // in the garden "buying" is only ever a trial: no coins
    // move and ownership never changes here
    if (this.inPractice) return this.trialEquipWeapon(id);
    if (this.shopLocked()) return false;
    const def = WEAPONS.find((w) => w.id === id);
    if (!def) return false;
    if (this.save.ownedWeapons.includes(id)) return this.equipWeapon(id);
    if (this.purse() < def.price) return false;
    this.spend(def.price);
    this.save.ownedWeapons.push(id);
    if (this.save.weapon && this.save.weapon !== id)
      this.save.weapon2 = this.save.weapon;
    this.save.weapon = id;
    this.toast(`${def.name}を買って手に持った。Rキーで持ち替えできる`);
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 60);
    this.dirty();
    this.emitHud();
    return true;
  }
  upgradeWeapon(id: string): boolean {
    if (this.inPractice) {
      this.toast("練習場では強化できない。試し使いでコインは減らない");
      return false;
    }
    if (this.shopLocked()) return false;
    const def = WEAPONS.find((w) => w.id === id);
    if (!def || !this.save.ownedWeapons.includes(id)) return false;
    const lv = this.save.weaponLv[id] ?? 0;
    const cost = weaponUpgradeCost(def, lv);
    if (this.purse() < cost) return false;
    this.spend(cost);
    this.save.weaponLv[id] = lv + 1;
    this.toast(
      `${def.name}を強化した（Lv${lv + 1}・威力${weaponDamage(def, lv + 1)}）`,
    );
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  buyHpUpgrade(): boolean {
    if (this.shopLocked()) return false;
    const cost = hpUpgradeCost(this.save.hpLv);
    if (this.purse() < cost) return false;
    this.spend(cost);
    this.save.hpLv += 1;
    this.toast(
      `体力を強化した（決闘場の最大HP ${this.myMaxHp()}）`,
    );
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  buyBoots(): boolean {
    if (this.shopLocked()) return false;
    const lv = this.save.bootsLv;
    const cost = bootsCost(lv);
    if (this.purse() < cost) return false;
    this.spend(cost);
    this.save.bootsLv = lv + 1;
    this.toast(`俊足ブーツ Lv${lv + 1}（決闘場の移動速度 +${(lv + 1) * 5}%）`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  buyFeather(): boolean {
    if (this.shopLocked()) return false;
    const lv = this.save.featherLv;
    const cost = featherCost(lv);
    if (this.purse() < cost) return false;
    this.spend(cost);
    this.save.featherLv = lv + 1;
    this.toast(`跳躍の羽根 Lv${lv + 1}（決闘場で空中ジャンプ +${lv + 1}回）`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  // 星屑の祭壇: offer leftover coins, level the tower's
  // decoration and the permanent +2%/Lv coin blessing.
  // No ceiling — the price simply keeps multiplying.
  donateAltar(): boolean {
    if (this.shopLocked()) return false;
    const cost = altarCost(this.save.altarLv);
    if (this.purse() < cost) return false;
    this.spend(cost);
    this.save.altarLv += 1;
    this.save.altarDonated += cost;
    this.toast(
      `星屑の祭壇に${fmtNum(cost)}枚を奉納した。塔は「${altarTitle(this.save.altarLv)}」になった（すべてのコイン+${this.save.altarLv * 2}%）`,
    );
    this.sfx("buy");
    this.confetti(this.px + PW / 2, this.py, 90);
    this.dirty();
    this.emitHud();
    return true;
  }
  // ----- developer cheats (settings, code-gated) -----
  // The panel that calls these only appears after the dev
  // code is entered in settings; they write straight into
  // the save like any purchase would.
  cheatCoins(n: number) {
    this.save.coins += n;
    this.toast(`[開発] コイン+${fmtNum(n)}枚`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatWeapons() {
    for (const w of WEAPONS) {
      if (!this.save.ownedWeapons.includes(w.id)) this.save.ownedWeapons.push(w.id);
      this.save.weaponLv[w.id] = (this.save.weaponLv[w.id] ?? 0) + 10;
    }
    this.toast(`[開発] 全${WEAPONS.length}種の武器を入手し、全てLv+10`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatHp() {
    this.save.hpLv += 10;
    this.save.bootsLv += 5;
    this.save.featherLv += 2;
    this.pvpHp = this.myMaxHp();
    this.toast(`[開発] 体力Lv${this.save.hpLv}（最大HP ${this.myMaxHp()}）・ブーツLv${this.save.bootsLv}・羽根Lv${this.save.featherLv}`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatAbilities() {
    for (const a of ABILITIES) this.save.upgrades[a.id] = 1;
    this.toast("[開発] 全ての技を習得した");
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatUnlockAll() {
    this.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
    this.save.priceSeen = [1, 2, 3, 4, 5, 6, 7, 8];
    this.save.cleared = [1, 2, 3, 4, 5, 6, 7];
    this.save.unlocked = [1, 2, 3, 4, 5, 6, 7];
    this.save.crown = true;
    this.save.hiddenFound = true;
    this.toast("[開発] 全ステージ解放・クリア済み・星冠取得済み");
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatSeals() {
    for (const id of [1, 2, 3, 4, 5, 6, 7]) {
      this.save.seals[String(id)] = 7;
      this.save.unit[String(id)] =
        (this.save.unit[String(id)] ?? 0) + 10;
    }
    this.toast("[開発] 印を全部ゲット・全階の報酬刻印Lv+10");
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  cheatShards() {
    this.save.shards += 100;
    this.save.totalShards += 100;
    this.save.altarLv += 1;
    this.toast("[開発] 星の欠片+100・星屑の祭壇Lv+1");
    this.sfx("buy");
    this.dirty();
    this.emitHud();
  }
  private snapPet() {
    this.petX = this.px - this.facing * 52;
    this.petY = this.py - 6;
    this.petFacing = this.facing;
  }
  setQuality(q: QualityMode) {
    if (this.save.quality === q) return;
    this.save.quality = q;
    this.autoScale =
      q === "light" ? 0.62
      : q === "performance" ? 1
      : q === "pretty" ? PRETTY_SCALE
      : 1;
    this.physics60 = q === "light" || q === "performance";
    // text sprites are painted per quality (きれいMAX gets
    // larger type at 4x), so a switch repaints them all
    this.tagSprites.clear();
    this.blockCardSprites.clear();
    // character sprites carry quality-dependent motion
    // flair, so they repaint on a quality switch too
    this.charSprites.clear();
    this.petSprites.clear();
    this.goalSprites.clear();
    this.gateSprites.clear();
    this.textWidths.clear();
    this.prettyTiles.clear();
    this.bubbleSprite = null;
    this.bubbleCache = null;
    this.adaptFrames = 0;
    this.adaptCooldown = 0;
    this.adaptWarmup = 35;
    this.frameEma = 1 / 60;
    this.drawEma = 0;
    this.updateEma = 0;
    this.pausedDrawn = false;
    this.dirty();
    this.emitHud();
  }
  // the settings screen's button: drop the cached scenery
  // tiles so they repaint at full supersampling, and reset the
  // lighter modes' adaptive scale to their starting point
  resetRenderTuning() {
    this.autoScale = this.save.quality === "pretty" ? PRETTY_SCALE
      : this.light ? 0.62 : this.perf ? 1 : 1;
    if (this.save.quality === "pretty") this.save.prettyScale = PRETTY_SCALE;
    this.prettyTiles.clear();
    this.frameEma = 1 / 60;
    this.drawEma = 0;
    this.updateEma = 0;
    this.adaptFrames = 0;
    this.adaptCooldown = 0;
    this.adaptWarmup = 35;
    this.pausedDrawn = false;
    this.toast("超高画質で描き直している");
    this.dirty();
    this.emitHud();
  }
  private get light() {
    return this.save.quality === "light";
  }
  private get normal() {
    return this.save.quality === "normal";
  }
  // In 自動, 軽量 and パフォーマンス everything still is
  // pre-painted — backdrop tile, static scenery tiles, block
  // faces, character/pet/ghost sprites — and a frame is a
  // handful of blits, so the full illustration survives on a
  // weak device. パフォーマンス differs only in what moves:
  // fewer particles and drawn ghosts, 60Hz physics, a lower
  // resolution floor, and bigger always-shown text.
  private get flat() {
    return this.save.quality !== "pretty";
  }
  private get perf() {
    return this.save.quality === "performance";
  }
  // きれいMAX only: the extra motion drawing below is
  // gated on this and nothing else, so 軽量・
  // パフォーマンス・普通・自動 keep exactly their
  // current frame cost
  private get pretty() {
    return this.save.quality === "pretty";
  }
  // load shedding for weak devices: when frames still miss at
  // the resolution floor in 軽量/パフォーマンス (or 自動 is
  // struggling), dynamic decoration thins out — fewer wind
  // ribbons and motes, fewer drawn shadow foxes, a lower
  // particle cap — before the frame rate gives up. Gameplay,
  // text and income are never shed.
  private get shed(): boolean {
    return this.flat && this.frameEma > 0.02;
  }
  // 軽量 keeps the look — backdrop tile, themed terrain,
  // sprites, a little sparkle — at a small pixel budget.
  // パフォーマンス is the floor: black, bare shapes,
  // shape actors, almost no particles, the smallest budget
  // of any mode. The two must never feel like the same mode.
  // decoration budget for motion flair: パフォーマンス
  // keeps only the motion itself (plain sector, body tilt,
  // recoil), 軽量 a hint of it, 自動・普通 the full trail,
  // きれいMAX everything plus glow. A struggling flat mode
  // sheds to the light level before the frame rate gives.
  private get fxLevel(): number {
    const base = this.perf ? 0
      : this.light ? 1
      : this.save.quality === "pretty" ? 3
      : 2;
    return this.shed ? Math.min(base, 1) : base;
  }
  private particleMul() {
    return this.perf ? 0.02
      : this.light ? 0.14
      : this.normal ? 0.38
      : this.save.quality === "pretty" ? 1.7 : 0.85;
  }
  private particleCap() {
    if (this.perf) return this.shed ? 1 : 3;
    if (this.light) return this.shed ? 6 : 16;
    if (this.save.quality === "pretty") return 300; // MAX sheds nothing
    if (this.normal) return this.shed ? 24 : 42;
    return 90;
  }

  unlockAudio() {
    if (!this.audio) {
      try {
        this.audio = new AudioContext();
      } catch {
        this.audio = null;
      }
    }
    if (this.audio?.state === "suspended") void this.audio.resume();
  }

  setMuted(m: boolean) {
    this.save.muted = m;
    this.dirty();
  }

  // 滑空の自動発動 ON/OFF (V key, the HUD pill, settings).
  // OFF: an airborne ↑ never opens the wings — air jumps,
  // held-↑ bounce-jumping and fast-fall all behave as if
  // glide were not learned, and wings already open fold
  // at once. ON restores the usual opening (a fresh
  // airborne ↑ once the air jumps are spent; a ↑ held
  // from the ground still just keeps jumping). The choice
  // is saved with the game and survives rebirth.
  toggleGlideAuto(): boolean {
    // no glide, no switch: the toggle only exists once the
    // technique is owned (or lent in the practice garden)
    if (!this.ownedTech("glide")) return this.save.glideAuto;
    this.save.glideAuto = !this.save.glideAuto;
    if (!this.save.glideAuto) this.gliding = false;
    this.popup(
      this.px + PW / 2, this.py - 46,
      this.save.glideAuto ? "滑空 ON" : "滑空 OFF",
      this.save.glideAuto ? "#80deea" : "#b0bec5",
      24, "glideAuto",
    );
    this.sfx(this.save.glideAuto ? "flare" : "dash");
    this.dirty();
    this.emitHud();
    return this.save.glideAuto;
  }

  // restore the account's glide switch without the popup /
  // sound a deliberate toggle makes (account reconciliation
  // on load); still saved with the game like any setting
  setGlideAuto(on: boolean) {
    if (this.save.glideAuto === on) return;
    this.save.glideAuto = on;
    if (!on) this.gliding = false;
    this.dirty();
    this.emitHud();
  }

  // the account's rating record as the server holds it,
  // restored on entry so the HUD shows the real record
  // before any arena heartbeat
  applyAccountRating(rating: number, wins: number, losses: number) {
    this.rating = rating;
    this.ratedWins = wins;
    this.ratedLosses = losses;
    this.emitHud();
  }

  touch(name: "left" | "right" | "down" | "jump" | "dash" | "attack", down: boolean) {
    this.unlockAudio();
    if (name === "attack") {
      this.input.attack = down;
      if (down) this.tryFire(); // no frame of input lag
    } else if (name === "jump") {
      if (down && !this.input.jump) this.jumpPressed = true;
      this.input.jump = down;
    } else if (name === "dash") {
      if (down && !this.input.dash) this.dashPressed = true;
      this.input.dash = down;
    } else if (name === "down") {
      if (down && !this.input.down) this.downPressed = true;
      this.input.down = down;
    } else {
      this.input[name] = down;
    }
  }

  // エモート: G key / the star button. The pair's dance
  // plays on the fox and its pet with no words anywhere —
  // no name, no bubble. A bare marker goes out through
  // presence so other screens replay the same routine
  // from the pair's skin and pet.
  playEmote() {
    if (!this.started || this.paused || this.emoteT < 0.35) return;
    this.crouching = false;
    this.crouchT = 0;
    this.bondStage = 0;
    const def = emoteFor(this.save.skin, this.save.pet);
    this.emoteT = 0;
    this.emoteDur = def.duration;
    this.emoteSeg = -1;
    this.emoteFxAcc = 0;
    // the pet glides from wherever it is into its formation
    // instead of popping there
    this.emotePetFrom = {
      dx: (this.petX - this.px) * this.facing,
      dy: this.petY - this.py,
    };
    this.petReactKind = "jump";
    this.petReactT = 0;
    this.ownEmote = "";
    this.ownEmoteUntil = 0;
    this.cb.onEmote?.("\u0001");
    this.emitHud();
  }
  get emoteActive(): boolean {
    return this.emoteT < this.emoteDur;
  }
  // the なれ合い frame right now, or null when not crouched
  private bondFrame(): BondFrame | null {
    if (!this.crouching) return null;
    return bondChoreography(this.save.skin, this.save.pet, this.crouchT);
  }
  // the routine's frame right now, or null when not emoting
  private emoteFrame(): EmoteFrame | null {
    if (!this.emoteActive) return null;
    return emoteChoreography(
      this.save.skin, this.save.pet, this.emoteT / this.emoteDur,
      this.heldWeaponId(),
    );
  }

  // doors and stalls: E key / the on-screen prompt button
  interact() {
    if (!this.started || this.paused || this.inArena) return;
    const door = this.nearDoor ?? this.findNearDoor();
    if (!door) return;
    this.useDoor(door);
  }
  private doorLocked(d: DoorEnt): boolean {
    return d.opensWhenCleared !== undefined &&
      !this.save.cleared.includes(d.opensWhenCleared);
  }
  private findNearDoor(): DoorEnt | null {
    // doors answer only a fox standing at them: mashing E
    // while flying past a door landing used to skip the
    // last stretch of a trial
    if (this.inArena || !this.grounded) return null;
    const cx = this.px + PW / 2;
    const feet = this.py + PH;
    let best: DoorEnt | null = null;
    let bestD = 56;
    for (const d of this.scene.doors) {
      if (Math.abs(feet - d.y) > 40) continue;
      const dist = Math.abs(cx - d.x);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }
  private useDoor(door: DoorEnt) {
    this.unlockAudio();
    if (this.doorLocked(door)) {
      this.sfx("deny");
      this.toast(door.lockedHint ?? "まだ開かない");
      return;
    }
    if (door.kind === "arena") {
      if (!this.duelUnlocked()) { this.duelLockedToast(); return; }
      this.sfx("ghost");
      this.cb.onOpenPanel?.("arena");
      return;
    }
    if (door.kind === "race") {
      this.sfx("ghost");
      this.cb.onOpenPanel?.("race");
      return;
    }
    if (door.kind === "play") {
      this.sfx("ghost");
      this.cb.onOpenPanel?.("play");
      return;
    }
    if (door.kind === "practice") {
      this.sfx("ghost");
      this.enterPractice();
      return;
    }
    if (door.kind !== "move") {
      this.sfx("buy");
      this.cb.onOpenPanel?.(door.kind);
      return;
    }
    const fromY = this.py + PH;
    this.activeCourseId = 0;
    this.state = "play";
    this.moveTo(door.toX ?? spawnXFor(1), door.toFloorY ?? HUB_Y);
    this.facing = 1;
    this.sfx("ghost");
    if (Math.abs((door.toFloorY ?? HUB_Y) - fromY) > 300) {
      this.banner = this.district;
      this.bannerUntil = this.time + 1.8;
    } else {
      this.toast(door.label);
    }
    this.emitHud();
  }

  exitCourse() {
    if (!this.activeCourseId) return;
    this.returnToWorkshop();
  }

  // Back to this floor's workshop, from anywhere — mid-course,
  // on the star route, wedged in a chimney. The pause screen
  // always offers it, so no spot in the tower can soft-lock
  // the fox; progress, coins and foxes are untouched.
  returnToWorkshop() {
    if (this.inArena) {
      this.leaveArena();
      return;
    }
    if (this.inPractice) {
      this.inPractice = false;
      this.activeCourseId = 0;
      this.courseId = 0;
      this.state = "play";
      this.moveTo(470, HUB_Y);
      this.toast("集いの広間に戻った");
      this.emitHud();
      return;
    }
    // the sticky district, never the feet height: pausing
    // mid-jump over a roof must not teleport the fox into
    // the floor above's workshop
    const floorY =
      this.districtId === 8
        ? TOP_Y
        : this.districtId === 7
          ? HIDDEN_Y
          : courseById(Math.min(6, Math.max(1, this.districtId))).floorY;
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    this.moveTo(spawnXFor(this.districtId), floorY);
    this.toast("工房に戻った。ステージはいつでも挑める");
    this.emitHud();
  }

  // Teleport to any stage already cleared (the summit once
  // the crown is in hand), from anywhere — mid-course, in the
  // arena, on the climb. Uncleared stages stay a climb away:
  // the first trip up is always on foot, left to right.
  teleportToStage(id: number): boolean {
    const ok =
      (id >= 1 && id <= 7 && this.save.cleared.includes(id)) ||
      (id === 8 && this.save.crown);
    if (!ok) {
      this.toast("まだクリアしていないステージへは移動できない");
      return false;
    }
    this.abandonRatedCpu();
    this.inArena = false;
    this.inPractice = false;
    this.bots = [];
    this.pvpFighters.clear();
    this.matchState = "";
    this.projectiles = [];
    this.swings = [];
    this.bots = [];
    this.activeCourseId = 0;
    this.courseId = id <= 7 ? id : 0;
    this.state = "play";
    this.facing = 1;
    const floorY =
      id === 8 ? TOP_Y : id === 7 ? HIDDEN_Y : courseById(id).floorY;
    this.moveTo(spawnXFor(id), floorY);
    const name = id === 8 ? "頂上" : courseById(id).name;
    this.banner = name;
    this.bannerUntil = this.time + 1.6;
    this.toast(`${name}へ移動した`);
    this.sfx("ghost");
    this.emitHud();
    return true;
  }

  // Straight back to stage 1's workshop at the foot of the
  // tower, from the pause screen — the guaranteed way out of
  // any stuck spot, however deep in the tower it happened.
  returnToStage1() {
    this.abandonRatedCpu();
    this.inArena = false;
    this.projectiles = [];
    this.swings = [];
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    this.moveTo(spawnXFor(1), HUB_Y);
    this.toast("1ステージの工房に戻った");
    this.emitHud();
  }

  // Bug/stuck escape: back to the nearest spawn point — the
  // course start or claimed checkpoint mid-lap, the practice
  // gate in the garden, otherwise this area's workshop spawn.
  // Coins, progress, ownership and the lap timer are untouched.
  returnToSpawn() {
    if (this.inArena) {
      this.leaveArena();
      return;
    }
    this.state = "play";
    this.vx = 0;
    this.vy = 0;
    this.gliding = false;
    this.dashTime = 0;
    this.bonkLock = 0;
    this.invuln = Math.max(this.invuln, 0.5);
    this.keysDown.clear();
    this.input = { left: false, right: false, down: false, jump: false, dash: false, attack: false };
    if (this.inPractice) {
      this.moveTo(300, PRAC_Y);
      this.inPractice = true;
      this.toast("庭の入口へ戻った");
    } else if (this.activeCourseId) {
      this.px = this.respawn.x;
      this.py = this.respawn.y;
      this.lastSafe = { x: this.px, y: this.py };
      this.snapPet();
      this.camX = Math.max(0, Math.min(WORLD_W - this.viewW, this.px - this.viewW / 2));
      this.camY = this.py + PH - this.viewH * 0.8;
      this.toast("目覚めの場所へ戻った。コインも進み具合もそのまま");
    } else {
      const floorY =
        this.districtId === 8 ? TOP_Y
        : this.districtId === 7 ? HIDDEN_Y
        : courseById(Math.min(6, Math.max(1, this.districtId))).floorY;
      this.moveTo(spawnXFor(this.districtId), floorY);
      this.toast("目覚めの場所へ戻った。コインも進み具合もそのまま");
    }
    this.sfx("ghost");
    this.emitHud();
  }

  retryCourse() {
    // R restarts the lap being run — in the arena, the
    // atelier or the title it does nothing at all
    if (this.activeCourseId && !this.inArena && this.started)
      this.enterCourse(this.activeCourseId);
  }

  // ----- PvP arena -----
  setPlayerId(id: string) {
    this.myPlayerId = id;
  }
  isInArena() {
    return this.inArena;
  }
  // 決闘は本筋の寄り道: it opens only once the climb has
  // reached stage 3, so the first floors stay about laps
  // and climbing.
  duelUnlocked(): boolean {
    // once the arena has been reached it stays open, like
    // the shop: rebirth resets discovery, and a fox who
    // owns duel weapons and a rating must not find the
    // gate locked again in the next life
    return this.save.discovered.includes(3) ||
      this.save.cleared.length >= 2 ||
      this.save.rebirths > 0 ||
      this.save.ownedWeapons.length > 1 ||
      this.save.pvpKills + this.save.pvpDeaths > 0;
  }
  private duelLockedToast() {
    this.toast("決闘場は3ステージに着いてから。まずは左の工房から右へ登ろう");
    this.sfx("deny");
  }
  // fit the two held weapons to the duel's weapon rule:
  // a violating hand is swapped for an owned fitting weapon,
  // a violating back slot for another fitting one or emptied.
  // Returns false when nothing owned fits (sword-only with no
  // melee weapon) so the lobby can point at the shop instead.
  fitLoadout(rule: WeaponRule): boolean {
    const owned = this.save.ownedWeapons
      .map((id) => weaponById(id))
      .filter((d) => weaponFitsRule(d, rule))
      .sort((a, b) => b.price - a.price);
    if (owned.length === 0) return false;
    const fits = (id: string) =>
      !!id && this.save.ownedWeapons.includes(id) &&
      weaponFitsRule(weaponById(id), rule);
    if (!fits(this.save.weapon))
      this.save.weapon = (owned[0] as WeaponDef).id;
    if (!fits(this.save.weapon2) || this.save.weapon2 === this.save.weapon) {
      const other = owned.find((d) => d.id !== this.save.weapon);
      this.save.weapon2 = other ? other.id : "";
    }
    this.dirty();
    return true;
  }
  ownsFittingWeapon(rule: WeaponRule): boolean {
    return this.save.ownedWeapons.some((id) =>
      weaponFitsRule(weaponById(id), rule));
  }
  // sword-only switches off body-boosting skills entirely
  private bodyBoostOff() {
    return this.inArena && this.weaponRule === "sword";
  }
  enterArena(
    mode: ArenaMode = "online", teamSize = 2, rule: WeaponRule = "all",
  ): boolean {
    if (!this.duelUnlocked()) { this.duelLockedToast(); return false; }
    if (this.onlineLocked()) {
      this.toast("試合中は抜けられない。相手の切断か決着まで戦おう");
      return false;
    }
    if (this.ratedCpuFallback() && !this.matchOver) {
      // switching formats mid-fallback would abandon the
      // rated CPU match as a loss, silently: make the
      // player leave through the door, where the forfeit
      // is spelled out, or finish the match
      this.toast("レートマッチCPU戦の途中だよ。決着まで戦うか、決闘場を出て棄権してね（棄権は負けになる）");
      this.sfx("deny");
      return false;
    }
    if (!this.fitLoadout(rule)) {
      this.toast("剣だけには近距離武器が要る。ショップで木刀から買おう");
      this.sfx("deny");
      return false;
    }
    if (this.inArena) this.leaveArena(true);
    this.arenaMode = mode;
    this.weaponRule = rule;
    this.teamSize = Math.max(1, Math.min(4, Math.round(teamSize)));
    this.bots = [];
    this.beginArena();
    this.placeAtMyStart();
    this.banner = this.modeLabel();
    this.bannerUntil = this.time + 2;
    this.toast(
      mode === "rated"
        ? "レートの近い相手を探し中。待っている間も動けるよ。20秒見つからなければレート相当のCPU戦になって、その勝敗でもレートが動く"
        : "マウスで狙って左クリック、Fキーか攻撃ボタンでも撃てる。Rキーで武器を持ち替え",
    );
    this.sfx("start");
    this.emitHud();
    return true;
  }
  private beginArena() {
    this.arenaSession += 1;
    this.arenaReturn = { x: this.px, y: this.py };
    this.arenaReturnDistrict = { name: this.district, stageId: this.districtId };
    this.inArena = true;
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    this.projectiles = [];
    this.swings = [];
    this.pvpHp = this.myMaxHp();
    this.matchKills.clear();
    this.myMatchKills = 0;
    this.matchOver = false;
    // CPU matches always settle: 150s after the countdown
    // the side with more KOs takes it (a tie goes to the
    // player). A weak CPU hunting a still opponent around
    // the tiers must never stall a duel forever.
    this.cpuMatchDeadline = this.time + 3 + 150;
    this.enemySeenThisMatch = false;
    this.lastEnemySeenAt = -1;
    this.ratedCancelPending = false;
    this.cpuRatingEq = 0;
    this.mySpawnSlot = 0;
    this.mySpawnPair = Math.floor(Math.random() * ARENA_PAIRS.length);
    this.myRespawnPair = this.mySpawnPair;
    this.spawnPlacedFor = "";
    this.relocateAt = 0;
    this.lastKoTargetId = "";
    this.cpuKillerIdx = -1;
    if (this.arenaMode === "rated") {
      // Waiting for a pairing is not a countdown: the fox
      // moves, jumps, dashes and crouches freely in the
      // arena while searching (attacking is held — there is
      // no opponent yet). The 3, 2, 1 count starts when the
      // pairing lands. If nobody is found within the wait
      // limit, the match becomes a CPU fight (see
      // updateDuelWait) instead of freezing here forever.
      this.matchState = "waiting";
      this.opponentName = "";
      this.opponentRating = 0;
      this.countdownUntil = 0;
      this.waitSince = this.time;
    } else {
      this.matchState = "";
      // 3, 2, 1 — nobody moves or fires until the count ends
      this.countdownUntil = this.time + 3;
      // casual online keeps its old search/exit rules: no
      // CPU fallback clock outside rated matches
      this.waitSince = -1;
    }
    this.cpuInvulnUntil = this.time + 3.8;
  }
  private placeInArena(spawn: ArenaSpawnPoint) {
    this.px = spawn.x - PW / 2;
    this.py = ARENA_Y + spawn.yOff - PH;
    this.vx = 0;
    this.vy = 0;
    this.facing = spawn.x < FLOOR_W / 2 ? 1 : -1;
    this.lastSafe = { x: this.px, y: this.py };
    this.snapPet();
    this.camX = Math.max(0, Math.min(WORLD_W - this.viewW, spawn.x - this.viewW / 2));
    this.camY = ARENA_Y - this.viewH * 0.8;
    this.district = "決闘場";
    this.districtId = 9;
    this.aimAngle = this.facing === 1 ? 0 : Math.PI;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.airJumps = 0;
    this.airDashUsed = false;
  }
  // my symmetric start foothold for the current format:
  // 1v1 a mirror pair by slot, team a facing formation by
  // team+slot, FFA the alternating formation by slot. The
  // server assigns slot/pair online; CPU modes assign the
  // same shapes locally, so every format starts facing.
  private myStartPoint(): ArenaSpawnPoint {
    if (this.arenaMode === "team" || this.arenaMode === "teamCpu") {
      const team = this.cpuMode() ? 0 : this.myTeam;
      const row = ARENA_TEAM_FORMATION[team === 1 ? 1 : 0] as
        ArenaSpawnPoint[];
      return row[Math.min(3, Math.max(0, this.mySpawnSlot))] as
        ArenaSpawnPoint;
    }
    if (this.arenaMode === "ffa" || this.arenaMode === "ffaCpu")
      return ARENA_FFA_FORMATION[
        Math.min(7, Math.max(0, this.mySpawnSlot))] as ArenaSpawnPoint;
    return arenaPairPoint(this.mySpawnPair, this.mySpawnSlot % 2);
  }
  private placeAtMyStart() {
    this.placeInArena(this.myStartPoint());
    this.spawnPlacedFor =
      `${this.arenaMode}|${this.myTeam}|${this.mySpawnSlot}|${this.mySpawnPair}`;
  }
  // side of a mirror pair I take on respawn / relocation:
  // 1v1 by slot, team by team, FFA by slot parity — the
  // other fighter of the pair always takes the mirror
  private myPairSide(): number {
    if (this.arenaMode === "team" || this.arenaMode === "teamCpu")
      return (this.cpuMode() ? 0 : this.myTeam) === 1 ? 1 : 0;
    return this.mySpawnSlot % 2;
  }
  // CPU戦: enter the colosseum against CPU fighters. Works
  // offline, pays KO coins like the online arena, and the
  // difficulty sets bot aim, reaction, HP and weapon tier.
  enterCpuArena(
    difficulty: number, mode: ArenaMode = "cpu", teamSize = 2,
    rule: WeaponRule = "all",
  ): boolean {
    if (!this.duelUnlocked()) { this.duelLockedToast(); return false; }
    if (this.onlineLocked()) {
      this.toast("試合中は抜けられない。相手の切断か決着まで戦おう");
      return false;
    }
    if (this.ratedCpuFallback() && !this.matchOver) {
      // switching formats mid-fallback would abandon the
      // rated CPU match as a loss, silently: make the
      // player leave through the door, where the forfeit
      // is spelled out, or finish the match
      this.toast("レートマッチCPU戦の途中だよ。決着まで戦うか、決闘場を出て棄権してね（棄権は負けになる）");
      this.sfx("deny");
      return false;
    }
    if (!this.fitLoadout(rule)) {
      this.toast("剣だけには近距離武器が要る。ショップで木刀から買おう");
      this.sfx("deny");
      return false;
    }
    if (this.inArena) this.leaveArena(true);
    this.cpuDifficulty = Math.max(0, Math.min(3, Math.round(difficulty)));
    this.cpuSkill = this.cpuDifficulty;
    this.arenaMode = mode;
    this.weaponRule = rule;
    this.teamSize = Math.max(1, Math.min(4, Math.round(teamSize)));
    this.beginArena();
    this.pvpStreak = 0;
    this.cpuRespawnAt = 0;
    // symmetric start: my side/slot is drawn, the CPU
    // fighters take the mirror footholds in spawnBots
    this.mySpawnSlot = mode === "ffaCpu"
      ? Math.floor(Math.random() * 8)
      : mode === "teamCpu" ? 0
      : Math.floor(Math.random() * 2);
    this.placeAtMyStart();
    this.spawnBots();
    this.banner = this.modeLabel();
    this.bannerUntil = this.time + 2;
    this.toast(
      "照準を自分で向けて撃とう。マウス／画面ドラッグ／, . キーで狙い、左クリック・F・攻撃ボタンで発射、Rで武器持ち替え",
    );
    this.sfx("start");
    this.emitHud();
    return true;
  }
  // 観戦: sit in the stands and watch the online duel.
  // The spectator never registers as a fighter (presence
  // reports inArena=false), cannot fire or be hit, and the
  // camera follows the two fighters' midpoint.
  enterSpectate() {
    if (!this.duelUnlocked()) { this.duelLockedToast(); return; }
    if (this.inArena && this.arenaMode !== "spectate" &&
        !this.leaveArena()) return; // locked in a match
    this.arenaMode = "spectate";
    this.specMode = "all";
    this.specTargetId = "";
    this.specZoom = 1;
    this.specX = FLOOR_W / 2;
    this.specY = ARENA_Y - 320;
    this.specDrag = null;
    this.bots = [];
    this.countdownUntil = 0;
    this.arenaReturn = { x: this.px, y: this.py };
    this.arenaReturnDistrict = { name: this.district, stageId: this.districtId };
    this.inArena = true;
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    this.projectiles = [];
    this.swings = [];
    // a seat on the left top tier, facing the pit
    this.px = 210;
    this.py = ARENA_Y - 590 - PH;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.lastSafe = { x: this.px, y: this.py };
    this.snapPet();
    this.camX = Math.max(0, FLOOR_W / 2 - this.viewW / 2);
    this.camY = ARENA_Y - this.viewH * 0.8;
    this.district = "決闘場・観戦席";
    this.districtId = 9;
    this.banner = "観戦中";
    this.bannerUntil = this.time + 1.8;
    this.toast("観戦中。ドラッグや矢印キーでカメラ移動、ホイールでズーム、Tabで選手を追える。下のボタンでロビーへ戻れる");
    this.sfx("start");
    this.emitHud();
  }
  get spectating(): boolean {
    return this.inArena && this.arenaMode === "spectate";
  }
  // ----- spectate camera controls (never fighter controls) -----
  private specFighters() {
    return [...this.onlineRt.values()]
      .filter((pl) => this.pvpFighters.has(pl.id))
      .sort((a, b) => a.id < b.id ? -1 : 1);
  }
  spectateSetMode(mode: "all" | "follow" | "free") {
    if (!this.spectating) return;
    if (mode === "follow" && !this.specFighters().some(
      (f) => f.id === this.specTargetId)) {
      const first = this.specFighters()[0];
      if (first) this.specTargetId = first.id;
    }
    if (mode === "free") {
      // start roaming from wherever the camera already looks
      this.specX = this.camX + this.viewW / 2;
      this.specY = this.camY + this.viewH * 0.56;
    }
    this.specMode = mode;
    this.emitHud();
  }
  spectateCycleTarget(dir: 1 | -1 = 1) {
    if (!this.spectating) return;
    const list = this.specFighters();
    if (list.length === 0) {
      this.toast("いま戦っている選手がいないよ");
      return;
    }
    const cur = list.findIndex((f) => f.id === this.specTargetId);
    const next = list[(cur + dir + list.length) % list.length] ??
      list[0];
    if (!next) return;
    this.specTargetId = next.id;
    this.specMode = "follow";
    this.toast(`${next.name}を追う`);
    this.emitHud();
  }
  spectateZoomBy(factor: number) {
    if (!this.spectating) return;
    this.specZoom = Math.max(0.55, Math.min(2.2, this.specZoom * factor));
    this.emitHud();
  }
  spectateReset() {
    if (!this.spectating) return;
    this.specMode = "all";
    this.specZoom = 1;
    this.specX = FLOOR_W / 2;
    this.specY = ARENA_Y - 320;
    this.emitHud();
  }
  private specTargetName(): string {
    if (!this.spectating || this.specMode !== "follow") return "";
    return this.pvpFighters.get(this.specTargetId)?.name ?? "";
  }
  private cpuMode() {
    return this.arenaMode === "cpu" || this.arenaMode === "ffaCpu" ||
      this.arenaMode === "teamCpu";
  }
  private onlineMode() {
    return this.arenaMode === "online" || this.arenaMode === "ffa" ||
      this.arenaMode === "team" || this.arenaMode === "rated";
  }
  // an enemy fighter is present in my format right now
  private enemyPresent(): boolean {
    for (const f of this.pvpFighters.values()) {
      if (f.mode && f.mode !== this.serverArenaMode()) continue;
      if (this.arenaMode === "team" && f.team === this.myTeam) continue;
      if ((f.ageMs ?? 0) > 6000) continue; // silent = disconnecting
      return true;
    }
    return false;
  }
  private serverArenaMode(): string {
    const base = this.arenaMode === "ffa" ? "ffa"
      : this.arenaMode === "team" ? `team${this.teamSize}`
      : this.arenaMode === "rated" ? "rated" : "duel";
    return this.weaponRule === "all" ? base : `${base}-${this.weaponRule}`;
  }
  // an online match is running (opponent present, or a rated
  // pairing made): leaving is locked until it ends or the
  // opponent disconnects. Waiting alone is not a match yet.
  onlineLocked(): boolean {
    if (!this.inArena || !this.onlineMode() || this.matchOver) return false;
    if (this.arenaMode === "rated")
      return this.matchState === "matched";
    return this.enemySeenThisMatch && this.enemyPresent();
  }
  inMatch(): boolean {
    return this.inArena && !this.spectating;
  }
  private countingDown() {
    // a real count is 3 seconds; anything longer is not a
    // countdown and must never freeze the fox or paint a
    // giant number (the old rated wait did both)
    const remain = this.countdownUntil - this.time;
    return this.inArena && !this.spectating && remain > 0 && remain <= 3.5;
  }
  // seconds of opponent search before the CPU takes over
  private duelWaitLimit() {
    return 20;
  }
  private waitingForOpponent(): boolean {
    // rated only: casual online searches and exits exactly
    // as before, with no CPU fallback
    return this.inArena && !this.spectating && !this.matchOver &&
      this.arenaMode === "rated" && this.waitSince >= 0 &&
      this.matchState === "waiting";
  }
  private waitRemaining(): number {
    if (!this.waitingForOpponent()) return 0;
    return Math.max(0,
      Math.ceil(this.duelWaitLimit() - (this.time - this.waitSince)));
  }
  // CPU strength from rating, continuous 0..3: a 1200 fox
  // meets a gentle CPU, 1500 a fair one, 1850+ a hard one.
  // Reaction, aim error, judgement, weapon level and HP all
  // interpolate between the four manual tiers.
  private cpuSkillForRating(rating: number): number {
    return Math.max(0.15, Math.min(3, (rating - 1100) / 350));
  }
  // interpolate a per-tier CPU parameter by continuous skill
  private skillLerp(table: number[]): number {
    const s = Math.max(0, Math.min(3, this.cpuSkill));
    const lo = Math.floor(s);
    const hi = Math.min(3, lo + 1);
    const a = table[lo] as number;
    const b = table[hi] as number;
    return a + (b - a) * (s - lo);
  }
  // No opponent found in time: the same duel, against a CPU
  // tuned to the player's rating, and the result settles the
  // rating on the server just like a rated win/loss (see
  // ratedCpuResult). The queue is cancelled server-side
  // first (see ratedCancelPending) so a late pairing cannot
  // turn the switch into a disconnect loss; that cancelled
  // queue is the pending settlement the result lands on.
  private startCpuFallback() {
    // rated matches only (casual online never falls back)
    this.arenaMode = "cpu";
    this.cpuRatingEq = this.rating;
    this.cpuSkill = this.cpuSkillForRating(this.rating);
    this.cpuDifficulty = Math.max(0, Math.min(3,
      Math.round(this.cpuSkill)));
    this.matchState = "";
    this.opponentName = "";
    this.opponentRating = 0;
    this.waitSince = -1;
    this.ratedCancelPending = false;
    this.projectiles = [];
    this.swings = [];
    this.shotQueue = [];
    this.hitQueue = [];
    this.pvpHp = this.myMaxHp();
    this.pvpStreak = 0;
    this.cpuRespawnAt = 0;
    this.matchKills.clear();
    this.myMatchKills = 0;
    this.matchOver = false;
    this.arenaSession += 1;
    this.mySpawnSlot = Math.floor(Math.random() * 2);
    this.mySpawnPair = Math.floor(Math.random() * ARENA_PAIRS.length);
    this.placeAtMyStart();
    this.spawnBots();
    this.countdownUntil = this.time + 3;
    this.cpuInvulnUntil = this.countdownUntil + 0.8;
    this.cpuMatchDeadline = this.time + 3 + 150;
    this.banner = this.modeLabel();
    this.bannerUntil = this.time + 2.4;
    this.toast(
      `相手が見つからないので、レート${this.rating}相当のCPU戦にする。勝てばレートが上がって、負ければ下がるよ`);
    this.sfx("start");
    this.emitHud();
  }
  // the opponent-search clock, ticked from update()
  private updateDuelWait() {
    if (!this.waitingForOpponent()) return;
    const waited = this.time - this.waitSince;
    if (!this.ratedCancelPending && waited >= this.duelWaitLimit()) {
      // ask the server to drop the queue first; the switch
      // happens on its "cancelled" answer, or if a pairing
      // lands instead, the match simply starts
      this.ratedCancelPending = true;
      this.ratedCancelAt = this.time;
      this.emitHud();
    } else if (this.ratedCancelPending &&
        this.time - this.ratedCancelAt > 10) {
      // no answer for 10s (offline / server unreachable):
      // the queue is unreachable anyway, fight the CPU
      this.startCpuFallback();
    }
  }
  private matchTarget() {
    return this.arenaMode === "online" || this.arenaMode === "cpu" ||
      this.arenaMode === "rated" ? 3 : 5;
  }
  private modeLabel() {
    const rule = this.weaponRule === "all"
      ? "" : `・${WEAPON_RULE_LABEL[this.weaponRule]}`;
    switch (this.arenaMode) {
      case "cpu": return this.cpuRatingEq > 0
        ? `レートマッチCPU戦（レート${this.cpuRatingEq}相当）${rule}`
        : `1対1 CPU戦（${["弱い", "ふつう", "強い", "鬼"][this.cpuDifficulty]}）${rule}`;
      case "ffa": return `フリーフォーオール${rule}`;
      case "ffaCpu": return this.cpuRatingEq > 0
        ? `フリーフォーオール（レート${this.cpuRatingEq}相当CPU）${rule}`
        : `フリーフォーオール（CPUあり）${rule}`;
      case "team": return `チーム戦 ${this.teamSize}対${this.teamSize}${rule}`;
      case "teamCpu": return this.cpuRatingEq > 0
        ? `チーム戦 ${this.teamSize}対${this.teamSize}（レート${this.cpuRatingEq}相当CPU）${rule}`
        : `チーム戦 ${this.teamSize}対${this.teamSize}（CPU）${rule}`;
      case "spectate": return "観戦";
      case "rated": return `レートマッチ（${WEAPON_RULE_LABEL[this.weaponRule]}）`;
      default: return `オンライン決闘 1対1${rule}`;
    }
  }
  private matchScoreText(): string {
    if (!this.inArena || this.spectating) return "";
    const target = this.matchTarget();
    if (this.cpuMode()) {
      if (this.arenaMode === "ffaCpu") {
        const top = Math.max(this.myMatchKills, ...this.bots.map((b) => b.kills), 0);
        return `あなた ${this.myMatchKills}KO ・ 首位 ${top}KO（先に${target}KO）`;
      }
      const ally = this.myMatchKills +
        this.bots.filter((b) => b.team === 0).reduce((a, b) => a + b.kills, 0);
      const enemy = this.bots.filter((b) => b.team === 1)
        .reduce((a, b) => a + b.kills, 0);
      return `${ally} - ${enemy}（先に${target}KO）`;
    }
    if (this.arenaMode === "team") {
      let mine = 0;
      let theirs = 0;
      for (const [id, k] of this.matchKills) {
        const team = id === this.myPlayerId
          ? this.myTeam
          : this.pvpFighters.get(id)?.team;
        if (team === undefined) continue;
        if (team === this.myTeam) mine += k;
        else theirs += k;
      }
      return `${mine} - ${theirs}（先に${target}KO）`;
    }
    const mine = this.matchKills.get(this.myPlayerId) ?? 0;
    if (this.arenaMode === "ffa") {
      const top = Math.max(mine, ...this.matchKills.values(), 0);
      return `あなた ${mine}KO ・ 首位 ${top}KO（先に${target}KO）`;
    }
    const theirs = Math.max(
      0, ...[...this.matchKills.entries()]
        .filter(([id]) => id !== this.myPlayerId).map(([, k]) => k),
    );
    return `${mine} - ${theirs}（先に${target}KO）`;
  }
  // the rated CPU fallback is running: a rated search that
  // timed out into a 1v1 CPU duel (cpuRatingEq is set only
  // there, never for manual CPU / FFA / team)
  private ratedCpuFallback(): boolean {
    return this.inArena && this.arenaMode === "cpu" &&
      this.cpuRatingEq > 0;
  }
  // queue the fallback result for the heartbeat to settle
  // on the server; returns the Elo delta the server will
  // apply (the CPU was tuned to my rating: an even match,
  // K=32), so the result screen can show the new rating
  // before the ack lands
  private queueRatedCpuResult(won: boolean): number {
    this.ratedCpuResult = won ? "win" : "loss";
    try {
      window.localStorage.setItem(
        "cg-rated-cpu-result", this.ratedCpuResult);
    } catch {
      // storage unavailable: the heartbeat resend still applies
    }
    const expected = 1 / (1 + Math.pow(10,
      (this.cpuRatingEq - this.rating) / 400));
    const delta = won
      ? Math.max(1, Math.round(32 * (1 - expected)))
      : -Math.max(1, Math.round(32 * expected));
    this.ratedCpuPredicted = Math.max(0, this.rating + delta);
    return delta;
  }
  // walking out of the fallback match before it ends is
  // abandoning it: a loss, like a rated disconnect
  private abandonRatedCpu(): boolean {
    if (!this.ratedCpuFallback() || this.matchOver ||
        this.ratedCpuResult) return false;
    this.queueRatedCpuResult(false);
    return true;
  }
  // a match ends at the target KO count: back to the duel
  // lobby (the panel), not another silent respawn loop
  private endMatch(won: boolean, detail: string) {
    if (this.matchOver) return;
    this.matchOver = true;
    if (this.ratedCpuFallback() && !this.ratedCpuResult) {
      const delta = this.queueRatedCpuResult(won);
      detail = `${detail}（レート ${this.ratedCpuPredicted}` +
        `（${delta >= 0 ? "+" : ""}${delta}））`;
    }
    // who won, written out, held on screen a few seconds —
    // then the fox flies to the gathering hall (the lobby)
    this.banner = won ? "勝利！" : "敗北…";
    this.bannerUntil = this.time + 3.2;
    this.sfx(won ? "clear" : "die");
    this.toast(`${detail} 集いの広間へ戻るよ`);
    this.hallAt = this.time + 3.0;
    this.emitHud();
  }
  private flyToHall() {
    this.hallAt = 0;
    this.inArena = false;
    this.bots = [];
    this.projectiles = [];
    this.swings = [];
    this.mouseFire = false;
    this.px = 470;
    this.py = HUB_Y - PH;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.district = "集いの広間";
    this.districtId = 1;
    this.countdownUntil = 0;
    this.matchState = "";
    this.waitSince = -1;
    this.ratedCancelPending = false;
    this.cpuRatingEq = 0;
    this.enemySeenThisMatch = false;
    this.snapPet();
    this.camX = Math.max(0, this.px - this.viewW / 2);
    this.camY = this.py - this.viewH * 0.6;
    this.banner = "集いの広間";
    this.bannerUntil = this.time + 1.8;
    this.emitHud();
  }
  private checkCpuMatchEnd() {
    if (!this.cpuMode() || this.matchOver) return;
    const target = this.matchTarget();
    if (this.cpuMatchDeadline > 0 &&
        this.time >= this.cpuMatchDeadline) {
      if (this.arenaMode === "ffaCpu") {
        const champ = [...this.bots].sort((a, b) =>
          b.kills - a.kills)[0];
        if (champ && champ.kills > this.myMatchKills)
          this.endMatch(false, `時間切れ。${champ.name}が${champ.kills}KOで制覇した`);
        else
          this.endMatch(true, `時間切れ。${this.myMatchKills}KOで制覇！`);
        return;
      }
      const ally = this.myMatchKills +
        this.bots.filter((b) => b.team === 0)
          .reduce((a, b) => a + b.kills, 0);
      const enemy = this.bots.filter((b) => b.team === 1)
        .reduce((a, b) => a + b.kills, 0);
      if (enemy > ally)
        this.endMatch(false, `時間切れ。${ally} - ${enemy} で負けた`);
      else
        this.endMatch(true, `時間切れ。${ally} - ${enemy} で勝った！`);
      return;
    }
    if (this.arenaMode === "ffaCpu") {
      if (this.myMatchKills >= target)
        this.endMatch(true, `フリーフォーオール制覇！ ${this.myMatchKills}KO`);
      else {
        const champ = this.bots.find((b) => b.kills >= target);
        if (champ) this.endMatch(false, `${champ.name}が${champ.kills}KOで制覇した`);
      }
      return;
    }
    const ally = this.myMatchKills +
      this.bots.filter((b) => b.team === 0).reduce((a, b) => a + b.kills, 0);
    const enemy = this.bots.filter((b) => b.team === 1)
      .reduce((a, b) => a + b.kills, 0);
    if (ally >= target)
      this.endMatch(true, `${ally} - ${enemy} で勝った！`);
    else if (enemy >= target)
      this.endMatch(false, `${ally} - ${enemy} で負けた`);
  }
  private checkOnlineMatchEnd(actorId: string, actorName: string) {
    if (!this.onlineMode() || this.matchOver) return;
    const target = this.matchTarget();
    if (this.arenaMode === "team") {
      let mine = 0;
      let theirs = 0;
      for (const [id, k] of this.matchKills) {
        const team = id === this.myPlayerId
          ? this.myTeam
          : this.pvpFighters.get(id)?.team;
        if (team === undefined) continue;
        if (team === this.myTeam) mine += k;
        else theirs += k;
      }
      if (mine >= target) this.endMatch(true, `${mine} - ${theirs} で勝った！`);
      else if (theirs >= target)
        this.endMatch(false, `${mine} - ${theirs} で負けた`);
      return;
    }
    const k = this.matchKills.get(actorId) ?? 0;
    if (k < target) return;
    if (actorId === this.myPlayerId)
      this.endMatch(true, `${k}KOで勝った！`);
    else
      this.endMatch(false, `${actorName}が${k}KOで勝った`);
  }
  private spawnBots() {
    const diff = this.cpuDifficulty;
    // roster pairs: a ranged and a melee weapon each, so the
    // AI can switch with distance; the rule filters the pair
    const roster: [string, string, string, string][] = [
      ["CPU・ぽんた", "tanuki", "pachinko", "bokken"],
      ["CPU・ゆき", "yukigistune", "starbow", "tantou"],
      ["CPU・くろ", "kuroneko", "shuriken", "tsukikage"],
      ["CPU・よる", "yorugitsune", "flamestaff", "ootsuchi"],
      ["CPU・おおかみ", "ookami", "fubuki", "nagayari"],
      ["CPU・あか", "akagitsune", "windshot", "bokken"],
      ["CPU・みどり", "tanuki", "mizudeppou", "tantou"],
      ["CPU・しろ", "yukigistune", "icespear", "tsukikage"],
      ["CPU・むらさき", "yorugitsune", "thunderrifle", "ryuurin"],
      ["CPU・きん", "ookami", "hikari", "sousei"],
      ["CPU・そら", "kuroneko", "dokubari", "nagayari"],
      ["CPU・ほし", "akagitsune", "hanabi", "oougama"],
    ];
    // HP and weapon level scale continuously with skill
    // (a rated fallback tunes both to the player's rating)
    const hpMul = this.skillLerp([0.8, 1, 1.35, 1.8]);
    const lvBase = Math.round(this.skillLerp([0, 2, 6, 14]));
    // symmetric formations, mirroring my start foothold:
    // 1v1 the exact mirror point, team the facing line,
    // FFA the remaining alternating footholds
    const plan: {
      team: number; slot: number; spawn: ArenaSpawnPoint;
    }[] = [];
    if (this.arenaMode === "ffaCpu") {
      let n = 0;
      for (let slot = 0; slot < 8; slot++) {
        if (slot === this.mySpawnSlot) continue;
        plan.push({
          team: 10 + n, slot: n + 1,
          spawn: ARENA_FFA_FORMATION[slot] as ArenaSpawnPoint,
        });
        n += 1;
      }
    } else if (this.arenaMode === "teamCpu") {
      for (let i = 1; i < this.teamSize; i++)
        plan.push({
          team: 0, slot: i,
          spawn: (ARENA_TEAM_FORMATION[0] as ArenaSpawnPoint[])[i] as
            ArenaSpawnPoint,
        });
      for (let i = 0; i < this.teamSize; i++)
        plan.push({
          team: 1, slot: this.teamSize + i,
          spawn: (ARENA_TEAM_FORMATION[1] as ArenaSpawnPoint[])[i] as
            ArenaSpawnPoint,
        });
    } else {
      plan.push({
        team: 1, slot: diff,
        spawn: arenaPairPoint(
          this.mySpawnPair, this.mySpawnSlot % 2 === 0 ? 1 : 0),
      });
    }
    this.bots = plan.map(({ team, slot, spawn }, i) => {
      const [name, skin, ranged, melee] = roster[slot % roster.length] as
        [string, string, string, string];
      const pair = [ranged, melee].filter((id) =>
        weaponFitsRule(weaponById(id), this.weaponRule));
      // gun-only / sword-only bots still carry two of the kind:
      // a long and a short option to switch between
      if (pair.length < 2) {
        const extra = this.weaponRule === "sword"
          ? (melee === "bokken" ? "tantou" : "bokken")
          : (ranged === "pachinko" ? "mameppou" : "pachinko");
        if (!pair.includes(extra)) pair.push(extra);
      }
      const maxHp = Math.round(maxHpFor(this.save.hpLv) * hpMul);
      return {
        name: team === 0 ? `${name}（味方）` : name, skin,
        weapon: pair[0] as string, weaponLv: lvBase + (i % 4),
        weapon2: (pair[1] ?? pair[0]) as string,
        weapon2Lv: lvBase + ((i + 1) % 4),
        x: spawn.x - PW / 2, y: ARENA_Y + spawn.yOff - PH,
        vx: 0, vy: 0,
        facing: (spawn.x < FLOOR_W / 2 ? 1 : -1) as 1 | -1,
        hp: maxHp, maxHp, grounded: true,
        fireCd: 0.6 + i * 0.35, think: Math.random() * 0.3,
        lastShotAt: -9, lastShotAngle: 0,
        moveDir: 0, jumpAt: 0, target: -1,
        dead: false, respawnAt: 0, invulnUntil: this.countdownUntil + 0.8,
        kills: 0, deaths: 0, slowUntil: 0, phase: Math.random() * 9,
        team,
        memX: spawn.x, memY: ARENA_Y + spawn.yOff - PH,
        memVx: 0, memVy: 0, memAt: -9, seen: false,
        destX: spawn.x, destYOff: spawn.yOff, plan: "seek",
        airJumps: 0, dashCd: 0, dashTime: 0, crouchUntil: 0,
        stuckT: 0, detourDir: 0, detourUntil: 0, routeUntil: 0,
        lastX: spawn.x, wallFails: 0, wallFailAt: -9, airJumpAt: 0,
        patrolIdx: 0,
        lastSeenAt: this.time, lastDmgAt: this.time, atkAt: 0,
        killerIdx: -1, respawnPair: 0,
        pinX: spawn.x, pinY: ARENA_Y + spawn.yOff, pinSince: this.time,
        repositions: 0,
        ai: { switches: 0, dodges: 0, dashes: 0, jumps: 0,
          retreats: 0, shots: 0, swings: 0 },
      };
    });
  }
  leaveArena(quiet = false): boolean {
    if (!this.inArena) return true;
    if (!quiet && this.onlineLocked()) {
      this.toast("試合中は抜けられない。相手の切断か決着まで戦おう");
      this.sfx("deny");
      return false;
    }
    // leaving the rated CPU fallback mid-match abandons it
    const abandoned = this.abandonRatedCpu();
    this.inArena = false;
    this.bots = [];
    this.projectiles = [];
    this.swings = [];
    this.mouseFire = false;
    this.px = this.arenaReturn.x;
    this.py = this.arenaReturn.y;
    this.vx = 0;
    this.vy = 0;
    this.snapPet();
    this.camX = Math.max(
      0, Math.min(WORLD_W - this.viewW, this.px - this.viewW / 2),
    );
    this.camY = this.py - this.viewH * 0.6;
    // back to exactly where the fox entered from
    this.district = this.arenaReturnDistrict.name || this.district;
    this.districtId = this.arenaReturnDistrict.stageId;
    this.countdownUntil = 0;
    this.matchState = "";
    this.waitSince = -1;
    this.ratedCancelPending = false;
    this.cpuRatingEq = 0;
    this.enemySeenThisMatch = false;
    if (!quiet)
      this.toast(abandoned
        ? `レートマッチCPU戦を棄権した。負けとしてレート ${this.ratedCpuPredicted} になるよ`
        : "決闘場を出た");
    this.emitHud();
    return true;
  }
  // shots/hits queued since the last heartbeat, for the app
  // to forward; ageMs lets the server place the shot at the
  // moment it was actually fired
  drainPvpOutbox(): {
    shots: { x: number; y: number; angle: number; ageMs: number; weapon: string; weaponLv: number }[];
    hits: { shotId: number; pellet: number }[];
  } {
    const now = performance.now();
    // cap at the server schema's limits, newest first
    // kept: a lag spike must never make the whole
    // heartbeat invalid and freeze presence with it
    const shots = this.shotQueue.slice(-12).map((s) => ({
      x: Math.round(s.x),
      y: Math.round(s.y),
      angle: s.angle,
      ageMs: Math.max(0, Math.min(3000, Math.round(now - s.at))),
      weapon: s.weapon,
      weaponLv: Math.max(0, Math.min(80, s.weaponLv)),
    }));
    const hits = this.hitQueue.slice(-24);
    this.shotQueue = [];
    this.hitQueue = [];
    return { shots, hits };
  }
  // the server's word on the fight, every heartbeat
  applyPvpState(state: PvpStateView, serverNow: number) {
    // the settled rating record always lands, even mid-CPU
    // fight: the rated fallback result settles through this
    // same heartbeat, and its ack stops the resend
    if (typeof state.rating === "number") this.rating = state.rating;
    if (typeof state.ratedWins === "number") this.ratedWins = state.ratedWins;
    if (typeof state.ratedLosses === "number")
      this.ratedLosses = state.ratedLosses;
    if (this.ratedCpuResult && state.ratedCpuAck) {
      const predicted = this.ratedCpuPredicted;
      this.ratedCpuResult = "";
      this.ratedCpuPredicted = 0;
      try {
        window.localStorage.removeItem("cg-rated-cpu-result");
      } catch {
        // a stale kept result re-acks harmlessly next visit
      }
      // the result screen already showed the predicted
      // rating; only speak up if the settled one differs
      if (predicted && predicted !== this.rating)
        this.toast(`レート ${this.rating} で精算したよ`);
      this.emitHud();
    }
    // CPU fights are refereed locally; the server's arena
    // state must never overwrite a CPU fight's HP or score
    if (this.inArena && this.cpuMode()) return;
    if (state.duelFull && this.inArena && this.onlineMode()) {
      // this format is full (1v1 has two slots, FFA eight,
      // team twice the team size): wait in the lobby
      this.leaveArena(true);
      this.banner = "満員";
      this.bannerUntil = this.time + 2.2;
      this.toast("その形式はいま満員。終わるまで待つか、CPU戦で腕試ししよう");
      this.cb.onOpenPanel?.("arena");
      return;
    }
    if (typeof state.team === "number") this.myTeam = state.team;
    if (typeof state.spawnSlot === "number")
      this.mySpawnSlot = state.spawnSlot;
    if (typeof state.spawnPair === "number")
      this.mySpawnPair = state.spawnPair;
    if (typeof state.respawnPair === "number")
      this.myRespawnPair = state.respawnPair;
    if (this.inArena && this.arenaMode === "rated" && state.matchState) {
      if (state.matchState === "cancelled" && this.ratedCancelPending) {
        // the queue is dropped server-side and held as the
        // pending settlement; the CPU takes over and its
        // result moves the rating
        this.startCpuFallback();
        return;
      }
      if (state.matchState === "matched" && this.matchState !== "matched") {
        this.matchState = "matched";
        this.ratedCancelPending = false;
        this.waitSince = -1;
        this.opponentName = state.opponentName ?? "";
        this.opponentRating = state.opponentRating ?? 0;
        // both foxes were free to wander while searching;
        // re-place on the mirror pair the server assigned
        // (slot 0 left, slot 1 right, facing each other),
        // then count 3, 2, 1 from a fair start
        this.projectiles = [];
        this.swings = [];
        this.matchKills.clear();
        this.placeAtMyStart();
        this.countdownUntil = this.time + 3;
        this.cpuInvulnUntil = this.countdownUntil + 0.8;
        this.banner = `対戦相手 ${this.opponentName}（レート${this.opponentRating}）`;
        this.bannerUntil = this.time + 2.6;
        this.toast("相手が見つかった。3・2・1で開始！");
        this.sfx("start");
      } else if (state.matchState === "finished") {
        const won = state.matchResult === "win";
        const delta = state.ratingDelta ?? 0;
        this.matchState = "finished";
        if (!this.matchOver) {
          this.endMatch(won,
            `レート ${this.rating}（${delta >= 0 ? "+" : ""}${delta}）`);
          return;
        }
        // the local KO banner already ran; still announce
        // the settled rating once, by its resolution stamp
        if (state.resolvedAt && state.resolvedAt !== this.ratingToastAt) {
          this.ratingToastAt = state.resolvedAt;
          this.toast(
            `レート ${this.rating}（${delta >= 0 ? "+" : ""}${delta}）`);
        }
      } else if (state.matchState === "waiting") {
        this.matchState = "waiting";
      }
    }
    const wasDead = this.pvpHp <= 0;
    this.pvpHp = state.hp;
    this.pvpKills = state.kills;
    this.pvpDeaths = state.deaths;
    this.pvpScore = state.score;
    this.pvpStreak = state.streak;
    this.pvpRespawnAt = state.respawnAt;
    this.pvpInvulnUntil = state.invulnUntil;
    if (
      state.kills !== this.save.pvpKills ||
      state.deaths !== this.save.pvpDeaths
    ) {
      this.save.pvpKills = state.kills;
      this.save.pvpDeaths = state.deaths;
      this.dirty(true);
    }
    this.pvpFighters.clear();
    for (const f of state.players) this.pvpFighters.set(f.id, f);
    // symmetric start for the non-rated online formats:
    // once the server's slot/pair assignment is known and
    // nobody has scored yet, take my formation foothold.
    // In a casual duel the second entrant's arrival also
    // re-places the first (the pair changes under them),
    // and the count restarts so both start facing.
    if (this.inArena && this.onlineMode() &&
        this.arenaMode !== "rated" && !this.matchOver &&
        [...this.matchKills.values()].every((k) => k === 0)) {
      const key =
        `${this.arenaMode}|${this.myTeam}|${this.mySpawnSlot}|${this.mySpawnPair}`;
      const enemyHere = this.enemyPresent();
      if (key !== this.spawnPlacedFor &&
          (this.arenaMode !== "online" || enemyHere)) {
        this.placeAtMyStart();
        if (this.arenaMode === "online" && enemyHere) {
          this.countdownUntil = this.time + 3;
          this.banner = "対戦相手が来た。向かい合って開始！";
          this.bannerUntil = this.time + 2;
        }
      }
    }
    // my victim is waiting to respawn: schedule my own
    // mirror re-placement for that moment, so the respawn
    // point is never camped from where the KO happened
    if (this.inArena && this.onlineMode() && !this.matchOver &&
        this.lastKoTargetId && state.respawns) {
      const pending = state.respawns.find(
        (r) => r.id === this.lastKoTargetId);
      if (pending && pending.at > serverNow) {
        this.relocateAt =
          this.time + (pending.at - serverNow) / 1000;
        this.relocatePair = pending.pair;
        this.relocateSide = this.myPairSide();
      }
    }
    // remote shots spawn where they already are: advanced by
    // their age, so a 200ms-old bullet appears 200ms along
    for (const s of state.shots) {
      if (s.shooterId === this.myPlayerId) continue;
      if (this.seenShots.has(s.id)) continue;
      this.seenShots.add(s.id);
      if (this.seenShots.size > 600) {
        const keep = [...this.seenShots].slice(-300);
        this.seenShots = new Set(keep);
      }
      const def = weaponById(s.weapon);
      const age = Math.max(0, Math.min(1.2, (serverNow - s.at) / 1000));
      if (isMelee(def)) {
        // a remote swing: its arc rides the swinger's body
        // (presence-smoothed, the same body the blade is
        // drawn from) and stays dangerous while on screen —
        // stepping out of the arc you see is dodging it
        if (age < 0.9) {
          this.addSwing(s.x, s.y, s.angle, def, s.id, true, s.shooterId);
          if (this.inArena) this.sfx("shootFar");
        }
        continue;
      }
      this.remoteFlashes.set(s.shooterId,
        { at: this.time - age, angle: s.angle, weapon: s.weapon });
      for (let i = 0; i < def.pellets; i++) {
        const a = s.angle + (i - (def.pellets - 1) / 2) * def.spread;
        const dist = def.speed * age;
        if (dist + 36 >= def.range) continue;
        this.projectiles.push({
          x: s.x + Math.cos(a) * dist,
          y: s.y + Math.sin(a) * dist,
          vx: Math.cos(a) * def.speed,
          vy: Math.sin(a) * def.speed,
          weapon: s.weapon, mine: false, shotId: s.id, pellet: i,
          travelled: dist + 36, range: def.range, splash: def.splash,
          spawnAge: age, shooterId: s.shooterId,
        });
      }
      if (this.inArena) this.sfx("shootFar");
    }
    for (const e of state.events) {
      if (this.seenEvents.has(e.id)) continue;
      this.seenEvents.add(e.id);
      if (this.seenEvents.size > 400) {
        const keep = [...this.seenEvents].slice(-200);
        this.seenEvents = new Set(keep);
      }
      if (e.kind === "hit" && e.actorId === this.myPlayerId) {
        this.hitmarkUntil = this.time + 0.35;
        this.popup(
          this.px + PW / 2, this.py - 54, `${e.dmg}`, "#ffd93b", 22,
        );
        this.sfx("hitmark");
      } else if (e.kind === "ko") {
        const mine = e.actorId === this.myPlayerId;
        // the event feed carries every KO in the arena: in a
        // 1v1 (duel / rated) only KOs involving this fox
        // count toward the match — another pair's third KO
        // must never end my match as a loss and walk me out
        // of a rated game I had not lost
        const countsForMatch = this.spectating ||
          this.arenaMode === "ffa" || this.arenaMode === "team" ||
          mine || e.targetId === this.myPlayerId;
        if (countsForMatch &&
            this.inArena && (this.onlineMode() || this.spectating)) {
          this.matchKills.set(
            e.actorId, (this.matchKills.get(e.actorId) ?? 0) + 1,
          );
          if (this.spectating) {
            // the watched match ended: back to the lobby too
            const k = this.matchKills.get(e.actorId) ?? 0;
            const mode = this.pvpFighters.get(e.actorId)?.mode ?? "duel";
            const target = mode.startsWith("ffa") ||
              mode.startsWith("team") ? 5 : 3;
            if (k >= target) {
              this.banner = `${e.actorName}の勝利！`;
              this.bannerUntil = this.time + 3.2;
              this.toast(`${e.actorName}が${k}KOで勝った。集いの広間へ戻るよ`);
              this.hallAt = this.time + 3.0;
              return;
            }
          } else {
            this.checkOnlineMatchEnd(e.actorId, e.actorName);
          }
        }
        const victimMe = e.targetId === this.myPlayerId;
        this.koFeed.push({
          text: `${e.actorName} が ${e.targetName} を倒した`,
          until: this.time + 4,
        });
        if (this.koFeed.length > 4) this.koFeed.shift();
        if (mine) {
          this.lastKoTargetId = e.targetId;
          // KO reward: coins scaled to the tower's price
          // level, so a win always buys something real
          const reward = Math.round(40 * this.priceLevel() * this.coinMul());
          this.save.coins += reward;
          this.save.stats.earned += reward;
          this.save.lifeEarned += reward;
          this.popup(
            this.px + PW / 2, this.py - 92,
            `KO！ +${fmtNum(reward)}枚`, "#69f0ae", 28,
          );
          this.confetti(this.px + PW / 2, this.py, 60);
          this.sfx("clear");
          this.dirty();
        } else if (victimMe) {
          this.popup(
            this.px + PW / 2, this.py - 92, "やられた…", "#ff8a80", 28,
          );
          this.sfx("die");
        }
      }
    }
    // opponent presence: once an enemy has been seen, their
    // disappearance (disconnect / app closed) ends the match
    // as a win — the lock only ever waits for that or the KO
    if (this.inArena && this.onlineMode() && !this.matchOver) {
      if (this.enemyPresent()) {
        this.enemySeenThisMatch = true;
        this.lastEnemySeenAt = this.time;
      } else if (
        this.enemySeenThisMatch && this.arenaMode !== "rated" &&
        this.time > this.countdownUntil &&
        this.lastEnemySeenAt > 0 && this.time - this.lastEnemySeenAt > 2
      ) {
        this.endMatch(true, "相手が切断したので勝ち！");
        return;
      }
    }
    // revival: my side of the respawn mirror pair the
    // server chose at the KO; the killer re-places on the
    // mirror side at the same moment (see respawns above),
    // so the pair starts >=800px apart and spawn
    // protection covers the first steps
    if (this.inArena && wasDead && state.hp > 0) {
      const spawn = arenaPairPoint(this.myRespawnPair, this.myPairSide());
      this.placeInArena(spawn);
      this.burst(this.px + PW / 2, this.py + PH / 2, "#69f0ae", 22, 240);
      this.toast("復活した。倒した相手も反対側へ移るよ（少しのあいだ守られている）");
    }
    this.emitHud();
  }
  private pvpDead() {
    return this.inArena && !this.spectating && this.pvpHp <= 0;
  }
  // Does a target body enter a melee swing's sector? The
  // sector is drawn from the attacker's body centre at
  // exactly def.range — the reach the shop prints — and
  // the target counts with its whole body radius, so the
  // swing hits precisely when the sector you see touches
  // the body you see (the old centre-point test whiffed
  // while the arc visibly overlapped the target, and its
  // point-blank rule hit behind the back where no arc was
  // drawn). Bodies already overlapping still connect. A
  // solid between attacker and target (the cover pillars)
  // blocks the swing like it blocks a shot.
  private inMeleeArc(
    ox: number, oy: number, angle: number, def: WeaponDef,
    tx: number, ty: number, radius = 21,
  ): boolean {
    const dx = tx - ox;
    const dy = ty - oy;
    const dist = Math.hypot(dx, dy);
    if (dist - radius > def.range) return false;
    if (dist > 30) {
      let diff = Math.atan2(dy, dx) - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const bodyAngle = Math.asin(Math.min(1, radius / dist));
      if (Math.abs(diff) > meleeArc(def) + bodyAngle) return false;
    }
    const steps = Math.max(1, Math.floor(dist / 24));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.pointInSolid(ox + dx * t, oy + dy * t)) return false;
    }
    return true;
  }
  private addSwing(
    x: number, y: number, angle: number, def: WeaponDef,
    shotId: number, hostile: boolean,
    owner = "", dmg = 0,
  ) {
    // combo choreography by motion tier: from 豪華 up the
    // blade cuts back the other way on the second swing,
    // and from 伝説 up every third cut is a spinning
    // finisher. The sector, reach and hit window never
    // change — only how the cut travels through them.
    const tier = weaponTier(def);
    const prev = this.swingCombo.get(owner);
    const combo = prev && this.time - prev.at < 1.15 ? prev.n + 1 : 0;
    this.swingCombo.set(owner, { n: combo, at: this.time });
    const sw = {
      x, y, angle, weapon: def.id, t: 0,
      dur: Math.min(0.26, Math.max(0.16, def.cd * 0.55)),
      shotId, hostile, hitDone: false,
      owner, dmg, hitSet: new Set<string>(),
      combo,
      dir: (tier >= 2 && combo % 2 === 1 ? -1 : 1) as 1 | -1,
      finisher: tier >= 4 && combo % 3 === 2,
    };
    this.swings.push(sw);
    if (this.swings.length > 24) this.swings.shift();
    return sw;
  }
  // how long the blade (and body) take to settle after a
  // cut: dearer weapons hold their finishing pose longer
  private swingRecovery(def: WeaponDef): number {
    return 0.2 + weaponTier(def) * 0.045;
  }
  // where the blade itself points inside its sector: an
  // ease-out sweep, fast off the shoulder and settling at
  // the far edge — the drawn sector edge, the blade and
  // the glide body tilt all read this one angle. Dearer
  // blades leave the shoulder faster (a steeper ease) and
  // travel the sector in the combo's direction; the
  // sector they cross is always exactly the hit sector.
  private swingSweep(
    sw: (typeof this.swings)[number], tOverride?: number,
  ): number {
    const def = weaponById(sw.weapon);
    const tier = weaponTier(def);
    const arc = meleeArc(def);
    const t = tOverride ?? sw.t;
    if (t <= sw.dur) {
      const k = Math.min(1, Math.max(0, t / sw.dur));
      const eased = 1 - Math.pow(1 - k, 2 + tier * 0.55);
      return sw.angle + sw.dir * (-arc + arc * 2 * eased);
    }
    // follow-through recovery: the blade eases back from
    // the far edge to its resting line instead of
    // snapping there the frame the sector dies. The
    // sector itself is already harmless (see the t<=dur
    // guards in updateProjectiles / drawProjectiles).
    // From 絢爛 up the first half of the recovery is a
    // held finishing pose; a finisher spins the blade
    // full turns on its way back — 神話級 twice.
    const end = sw.angle + sw.dir * arc;
    const rest = Math.cos(sw.angle) >= 0 ? 0.12 : Math.PI - 0.12;
    let diff = rest - end;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const k = Math.min(1, (t - sw.dur) / this.swingRecovery(def));
    const hold = tier >= 3 ? 0.45 : 0;
    const kk = Math.max(0, (k - hold) / (1 - hold));
    const eased = 1 - (1 - kk) * (1 - kk);
    let ang = end + diff * eased;
    if (sw.finisher)
      ang += sw.dir * Math.PI * 2 * (tier >= 5 ? 2 : 1) *
        Math.sin(k * Math.PI / 2);
    return ang;
  }
  // the whole body throws the swing: wound back at the
  // start, rolled through the cut in the blade's own
  // direction, settling as it recovers — deeper with the
  // weapon's tier, and a finisher turns the body a full
  // spin (hat, outfit and all, since they ride the same
  // transform). One helper for me, bots and remote foxes.
  private swingBodyTilt(
    sw: (typeof this.swings)[number], facing: 1 | -1,
  ): number {
    const def = weaponById(sw.weapon);
    const tier = weaponTier(def);
    const k = Math.min(1, sw.t / sw.dur);
    const thru = (-0.14 + 0.34 * (1 - Math.pow(1 - k, 2 + tier * 0.4))) *
      (1 + tier * 0.17) * sw.dir;
    const rec = sw.t > sw.dur
      ? 1 - Math.min(1, (sw.t - sw.dur) / this.swingRecovery(def))
      : 1;
    let tilt = facing * thru * rec;
    if (sw.finisher) {
      const total = sw.dur + this.swingRecovery(def);
      const fk = Math.min(1, sw.t / total);
      const e = fk * fk * (3 - 2 * fk);
      tilt += facing * sw.dir * Math.PI * 2 * e;
    }
    return tilt;
  }
  // recoil strength 0..1 for a shot fired at `at`:
  // full kick the instant it leaves, settling over a
  // fifth of a second — body lean, arm push, muzzle
  // rise and flash all read this one curve. Dearer guns
  // kick longer and settle with a springy overshoot.
  private recoilKick(at: number, weaponId = ""): number {
    const tier = weaponId ? weaponTier(weaponById(weaponId)) : 0;
    const dur = 0.18 + tier * 0.045;
    const e = this.time - at;
    if (e < 0 || e > dur) return 0;
    const k = 1 - e / dur;
    let v = k * k;
    if (tier >= 3)
      v += Math.sin(e * 42) * 0.14 * k * (tier - 2) / 3;
    return Math.max(0, Math.min(1.15, v));
  }
  // blade afterimages trailing the sweep, dearer blades
  // leaving more of them; the ghosts ride the exact
  // sweep angles the blade just crossed, tip never past
  // def.range. パフォーマンス draws none, 軽量 one.
  private drawSwingGhosts(
    cx: number, cy: number,
    sw: (typeof this.swings)[number], def: WeaponDef,
  ) {
    const tier = weaponTier(def);
    if (tier < 2 || sw.t > sw.dur || this.fxLevel === 0) return;
    // きれいMAX: a denser, finer-stepped ghost trail with
    // glow, so the cut reads as continuous motion
    const count = this.fxLevel === 1 ? 1
      : this.pretty ? 5 + tier * 2 : tier;
    const step = this.pretty ? 0.016 : 0.032;
    const ctx = this.ctx;
    for (let i = count; i >= 1; i--) {
      const gt = sw.t - i * step;
      if (gt < 0) continue;
      ctx.save();
      ctx.globalAlpha = (this.pretty ? 0.42 : 0.26) *
        (1 - i / (count + 1));
      if (this.pretty) {
        ctx.shadowColor = def.color;
        ctx.shadowBlur = 14;
      }
      this.drawWeapon(cx, cy, this.swingSweep(sw, gt), def, 0, true);
      ctx.restore();
    }
  }
  // the charge / reload show while a dear gun cools
  // down: light gathers into the muzzle in a shrinking
  // ring, orbiting motes from 絢爛 up, a spiral galaxy
  // for 神話級. progress runs 0 (just fired) to 1 (ready).
  private drawCharge(
    x: number, y: number, angle: number,
    def: WeaponDef, progress: number,
  ) {
    const tier = weaponTier(def);
    if (tier < 2 || this.fxLevel === 0) return;
    if (progress <= 0.04 || progress >= 0.995) return;
    const ctx = this.ctx;
    const mx = x + Math.cos(angle) * 36;
    const my = y + Math.sin(angle) * 36;
    const r = 30 - progress * 19;
    ctx.save();
    ctx.globalAlpha = 0.35 + progress * 0.6;
    ctx.strokeStyle = def.glow;
    ctx.lineWidth = this.fxLevel === 1 ? 2 : 2.8;
    ctx.beginPath();
    ctx.arc(mx, my, r, this.time * 6, this.time * 6 + Math.PI * 1.5);
    ctx.stroke();
    if (tier >= 3 && this.fxLevel >= 2) {
      ctx.strokeStyle = def.color;
      ctx.beginPath();
      ctx.arc(mx, my, r * 0.68, -this.time * 9, -this.time * 9 + Math.PI);
      ctx.stroke();
      const motes = tier + 2;
      ctx.fillStyle = def.glow;
      for (let i = 0; i < motes; i++) {
        const a = this.time * 5 + (i / motes) * Math.PI * 2;
        const mr = r * (1.25 - progress * 0.55);
        star4(ctx, mx + Math.cos(a) * mr, my + Math.sin(a) * mr,
          3.4 + progress * 2.6);
      }
    }
    if (this.pretty) {
      // きれいMAX: segmented counter-rotating rings and a
      // second mote orbit, drawn for every dear gun
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2;
      for (let seg = 0; seg < 6; seg++) {
        const a0 = -this.time * 11 + seg * Math.PI / 3;
        ctx.beginPath();
        ctx.arc(mx, my, r * 1.18, a0, a0 + Math.PI / 5);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 8; i++) {
        const a = -this.time * 8 + (i / 8) * Math.PI * 2;
        const mr = r * (1.45 - progress * 0.7);
        star4(ctx, mx + Math.cos(a) * mr,
          my + Math.sin(a) * mr * 0.86, 2.6 + progress * 2);
      }
    }
    if (tier >= 5 && this.fxLevel >= 2) {
      // the galaxy winding itself into the muzzle
      ctx.strokeStyle = def.glow;
      ctx.lineWidth = 2.2;
      for (let arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const k = i / 10;
          const a = arm * (Math.PI * 2 / 3) + this.time * 7 + k * 2.6;
          const rr = 4 + k * r * 1.5;
          const px = mx + Math.cos(a) * rr;
          const py = my + Math.sin(a) * rr * 0.82;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(mx, my, 2.6 + progress * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // the reload flip: from 絢爛 up the gun rolls up and
  // back while it reloads, deeper the dearer it is
  private chargeTilt(def: WeaponDef, progress: number): number {
    const tier = weaponTier(def);
    if (tier < 3 || progress <= 0.04 || progress >= 0.995) return 0;
    return Math.sin(progress * Math.PI) * (0.32 + tier * 0.09);
  }
  // the arm that holds the weapon: shoulder to grip with
  // a soft elbow, paw wrapped on the grip, so body, arm
  // and blade/gun move as one connected figure through
  // rest, swing, recoil and glide alike
  private drawArm(
    sx: number, sy: number, gx: number, gy: number,
    skin: SkinDef, facing: 1 | -1,
  ) {
    const ctx = this.ctx;
    const mx = (sx + gx) / 2;
    const my = (sy + gy) / 2 + 7; // elbow drops below the line
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!this.perf) {
      ctx.strokeStyle = "rgba(29,43,69,0.55)";
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, gx, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = skin.body;
    ctx.lineWidth = this.perf ? 5 : 7;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, gx, gy);
    ctx.stroke();
    // the paw on the grip
    ctx.fillStyle = skin.cream;
    ctx.beginPath();
    ctx.arc(gx, gy, this.perf ? 4.5 : 6, 0, Math.PI * 2);
    ctx.fill();
    if (!this.perf) {
      ctx.strokeStyle = "rgba(29,43,69,0.5)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // two toe lines on the paw, toward the facing side
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx + facing * 1, gy - 3.4);
      ctx.lineTo(gx + facing * 3.6, gy - 1);
      ctx.moveTo(gx + facing * 1, gy + 3.4);
      ctx.lineTo(gx + facing * 3.6, gy + 1);
      ctx.stroke();
    }
    ctx.restore();
  }
  // the flash at a gun's muzzle the instant it fires:
  // a star of flame along the shot line, sized by the
  // recoil curve so it dies as the kick settles. Bows,
  // slings and thrown blades get a small spark instead
  // of a flame.
  private drawMuzzleFlash(
    x: number, y: number, angle: number,
    def: WeaponDef, kick: number,
  ) {
    if (kick <= 0.12) return;
    const ctx = this.ctx;
    const thrown = def.id === "starbow" || def.id === "pachinko" ||
      def.id === "shuriken" || def.id === "hikari" ||
      def.id === "fubuki" || def.id === "dokubari";
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const tier = weaponTier(def);
    if (thrown) {
      ctx.globalAlpha = kick * 0.8;
      ctx.fillStyle = def.glow;
      star4(ctx, 4, 0, (5 + kick * 6) * (1 + tier * 0.18));
      if (tier >= 3 && this.fxLevel >= 2) {
        ctx.globalAlpha = kick * 0.5;
        star4(ctx, -3, 0, 4 + kick * 5 + tier);
      }
      ctx.restore();
      return;
    }
    const len = (14 + kick * 22) * (1 + tier * 0.2);
    const wid = (4 + kick * 7) * (1 + tier * 0.14);
    ctx.globalAlpha = 0.55 + kick * 0.45;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(0, -wid);
    ctx.lineTo(len * 0.55, -wid * 0.32);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.55, wid * 0.32);
    ctx.lineTo(0, wid);
    ctx.lineTo(len * 0.22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fffde7";
    ctx.beginPath();
    ctx.moveTo(0, -wid * 0.45);
    ctx.lineTo(len * 0.62, 0);
    ctx.lineTo(0, wid * 0.45);
    ctx.closePath();
    ctx.fill();
    star4(ctx, 2, 0, (4 + kick * 7) * (1 + tier * 0.16));
    if (this.pretty) {
      // きれいMAX: side petals, a glow halo and sparks for
      // every gun, not only the dear ones
      ctx.globalAlpha = kick * 0.85;
      ctx.fillStyle = def.glow;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, side * wid * 0.5);
        ctx.lineTo(len * 0.42, side * (wid * 1.7 + kick * 6));
        ctx.lineTo(len * 0.58, side * wid * 0.25);
        ctx.closePath();
        ctx.fill();
      }
      const halo = ctx.createRadialGradient(
        len * 0.3, 0, 1, len * 0.3, 0, len * 0.85);
      halo.addColorStop(0, def.glow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = kick * 0.5;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(len * 0.3, 0, len * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = kick * 0.8;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(len * 0.35, 0, 4 + (1 - kick) * 26,
        7 + (1 - kick) * 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = def.glow;
      for (let i = 0; i < 6; i++) {
        const a = this.time * 26 + (i / 6) * Math.PI * 2;
        ctx.globalAlpha = kick * (0.9 - i * 0.1);
        star4(ctx, Math.cos(a) * (12 + tier * 2),
          Math.sin(a) * (12 + tier * 2), 3.2);
      }
    }
    if (tier >= 3 && this.fxLevel >= 2) {
      // a shockwave ring rolls off the muzzle
      ctx.globalAlpha = kick * 0.75;
      ctx.strokeStyle = def.glow;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(len * 0.4, 0, 5 + (1 - kick) * 20 + tier * 2,
        9 + (1 - kick) * 13 + tier * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (tier >= 4 && this.fxLevel >= 2) {
      // sparks orbit the flash, more the dearer the gun
      ctx.fillStyle = def.glow;
      for (let i = 0; i < tier + 2; i++) {
        const a = this.time * 22 + (i / (tier + 2)) * Math.PI * 2;
        ctx.globalAlpha = kick * 0.85;
        star4(ctx, Math.cos(a) * (10 + tier * 2),
          Math.sin(a) * (10 + tier * 2), 3.6);
      }
    }
    if (tier >= 5 && this.fxLevel >= 2) {
      // 神話級: a dark core inside the light
      ctx.globalAlpha = kick * 0.9;
      ctx.fillStyle = "#1a0b2e";
      ctx.beginPath();
      ctx.arc(len * 0.32, 0, 4.6 + kick * 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def.glow;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }
  // clear line between two points (cover pillars block it)
  private losClear(x0: number, y0: number, x1: number, y1: number): boolean {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.floor(dist / 36));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.pointInSolid(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
        return false;
    }
    return true;
  }
  // Melee needs no aim: the swing goes the way the fox
  // faces (↓ tilts it down), with a gentle assist toward
  // the nearest enemy already in front of the fox — never
  // a turn toward someone behind its back, which read as
  // the sword aiming itself. Guns keep the reticle.
  private meleeAimAngle(def: WeaponDef): number {
    const cx = this.px + PW / 2;
    const cy = this.py + PH / 2;
    const tilt = this.input.down ? 0.45 : 0;
    const base = this.facing === 1 ? tilt : Math.PI - tilt;
    let best: { x: number; y: number; d: number } | null = null;
    const consider = (x: number, y: number) => {
      const d = Math.hypot(x - cx, y - cy);
      if (d > def.range + 110) return;
      let diff = Math.atan2(y - cy, x - cx) - base;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1.15) return; // in front only
      if (!this.losClear(cx, cy, x, y)) return;
      if (!best || d < best.d) best = { x, y, d };
    };
    if (this.inPractice) {
      for (const t of this.practiceTargets)
        if (this.time >= t.downUntil) consider(t.x, PRAC_Y - 31);
    } else if (this.cpuMode()) {
      for (const b of this.bots)
        if (!b.dead && b.team !== 0) consider(b.x + PW / 2, b.y + PH / 2);
    } else {
      for (const f of this.pvpFighters.values()) {
        if (f.dead) continue;
        if (this.arenaMode === "team" && f.team === this.myTeam) continue;
        const rt = this.onlineRt.get(f.id);
        if (rt) consider(rt.cx + PW / 2, rt.cy + PH / 2);
      }
    }
    if (best) {
      const b = best as { x: number; y: number; d: number };
      let diff = Math.atan2(b.y - cy, b.x - cx) - base;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return base + Math.max(-1.05, Math.min(1.05, diff));
    }
    return base;
  }
  // The gentle bend on a gunshot: if the player's own
  // reticle is already near an enemy (or a practice dummy),
  // the shot angles a few degrees toward where that enemy
  // will be when the bullet arrives (aimAssistAngle caps
  // the bend and the cone). Outside the cone — aiming at
  // empty air, at a wall, behind the back — the shot goes
  // exactly where the reticle points. Manual aim stays
  // manual; this only forgives a near miss.
  private assistedAim(
    def: WeaponDef,
  ): { angle: number; x: number; y: number } | null {
    if (isMelee(def)) return null;
    const ox = this.px + PW / 2;
    const oy = this.py + PH / 2 + 12 + (this.crouching ? 10 : 0);
    let best: { angle: number; x: number; y: number; d: number } | null =
      null;
    const consider = (x: number, y: number, vx: number, vy: number) => {
      const angle = aimAssistAngle(
        this.aimAngle, ox, oy, x, y, vx, vy, def.speed, def.range);
      if (angle === null) return;
      if (!this.losClear(ox, oy, x, y)) return;
      const d = Math.hypot(x - ox, y - oy);
      if (!best || d < best.d) best = { angle, x, y, d };
    };
    if (this.inPractice) {
      for (const t of this.practiceTargets)
        if (this.time >= t.downUntil) consider(t.x, PRAC_Y - 26, 0, 0);
    } else if (this.cpuMode()) {
      for (const b of this.bots)
        if (!b.dead && b.team !== 0 && this.time >= b.invulnUntil)
          consider(b.x + PW / 2, b.y + PH / 2, b.vx, b.vy);
    } else if (this.onlineMode()) {
      for (const f of this.pvpFighters.values()) {
        if (f.dead) continue;
        if (this.arenaMode === "team" && f.team === this.myTeam)
          continue;
        const rt = this.onlineRt.get(f.id);
        if (rt)
          consider(rt.cx + PW / 2, rt.cy + PH / 2, rt.vx, rt.vy);
      }
    }
    return best;
  }
  // Fire the equipped gun where the reticle points — mouse,
  // touch drag, or , / . keys — with only the small bend
  // above when the reticle is already on a near enemy. A
  // sword swings where the fox faces (or at the nearest
  // enemy in reach) with no aiming at all.
  tryFire() {
    if ((!this.inArena && !this.inPractice) || this.spectating || this.paused || !this.started || this.pvpDead())
      return;
    if (this.inArena && this.countingDown()) return; // 3, 2, 1 first
    if (this.inArena && this.waitingForOpponent()) return; // rated search
    if (this.fireCd > 0) return;
    // attacking ends spawn protection at once: the shield
    // is for getting clear, not for shooting from inside it
    if (this.cpuMode() && this.time < this.cpuInvulnUntil)
      this.cpuInvulnUntil = this.time;
    const def = weaponById(this.heldWeaponId());
    const heldLv = this.heldWeaponLv(def.id);
    this.fireCd = def.cd;
    const angle = isMelee(def)
      ? this.meleeAimAngle(def)
      : (this.assistedAim(def)?.angle ?? this.aimAngle);
    this.facing = Math.cos(angle) >= 0 ? 1 : -1;
    const crouchDip = this.crouching ? 10 : 0;
    // the muzzle itself: paw point (centre + aim*14,
    // +4 down) plus the barrel's 36px — the projectile
    // leaves exactly where the drawn gun ends, and its
    // travelled count starts at 36 so it dies on the
    // reticle ring (paw + range), never past it
    const ox = this.px + PW / 2 + Math.cos(angle) * 50;
    const oy = this.py + PH / 2 + 12 + crouchDip + Math.sin(angle) * 50;
    if (isMelee(def)) {
      // 近距離武器: swing the arc, lunge in with it. The
      // sector's centre is the body centre — the same point
      // the blade emanates from and the reach is measured
      // and drawn from — and it follows the body while the
      // arc lives, cutting each body it touches once (see
      // updateProjectiles). Online, the swing rides the
      // shot stream and the victim's client judges the arc
      // it sees, exactly like a projectile.
      const mx = this.px + PW / 2;
      const my = this.py + PH / 2 + 8 + crouchDip;
      const rawDmg = weaponDamage(def, heldLv);
      const sw = this.addSwing(mx, my, angle, def, 0, false, "me", rawDmg);
      if (this.inArena && this.onlineMode()) {
        this.shotQueue.push({ x: mx, y: my, angle, at: performance.now(), weapon: def.id, weaponLv: heldLv });
        this.cb.onPvpOutbox?.();
      }
      // 踏み込み deepens with the tier; the finisher
      // steps in hardest of all
      const tier = weaponTier(def);
      const lunge = 150 + tier * 30 + (sw.finisher ? 85 : 0);
      this.vx += Math.cos(angle) * lunge;
      if (!this.grounded)
        this.vy += Math.sin(angle) * (45 + tier * 9);
      this.burst(
        mx + Math.cos(angle) * def.range * 0.8,
        my + Math.sin(angle) * def.range * 0.8,
        def.color, 6 + tier * 4 + (sw.finisher ? 10 : 0), 170 + tier * 26,
      );
      if (tier >= 3 && this.fxLevel >= 1)
        this.spawn({
          x: mx, y: my, vx: 0, vy: 0, life: 0.34, max: 0.34,
          color: def.glow, size: 12 + tier * 5, grav: 0,
          shape: "ring",
        });
      this.shake = Math.max(this.shake,
        (def.splash > 0 ? 3 : 1.6) + tier * 0.45 +
          (sw.finisher ? 1.6 : 0));
      this.sfx("swing");
      if (sw.finisher)
        this.tone(tier >= 5 ? 392 : 523, tier >= 5 ? 1568 : 1047,
          0.22, "sine", 0.07);
      this.emitHud();
      return;
    }
    for (let i = 0; i < def.pellets; i++) {
      const a = angle + (i - (def.pellets - 1) / 2) * def.spread;
      this.projectiles.push({
        x: ox, y: oy,
        vx: Math.cos(a) * def.speed,
        vy: Math.sin(a) * def.speed,
        weapon: def.id, mine: true, shotId: 0, pellet: i,
        travelled: 36, range: def.range, splash: def.splash,
        weaponLv: heldLv,
      });
    }
    if (this.inArena && this.onlineMode()) {
      this.shotQueue.push({ x: ox, y: oy, angle, at: performance.now(), weapon: def.id, weaponLv: heldLv });
      this.cb.onPvpOutbox?.();
    }
    this.lastShotAt = this.time;
    this.lastShotAngle = angle;
    const tier = weaponTier(def);
    this.vx -= Math.cos(angle) *
      Math.max(def.id === "starcannon" ? 90 : 26, 22 + tier * 15);
    this.burst(ox, oy, def.color, 5 + tier * 3, 150 + tier * 30);
    if (tier >= 4 && this.fxLevel >= 1)
      this.spawn({
        x: ox, y: oy, vx: 0, vy: 0, life: 0.3, max: 0.3,
        color: def.glow, size: 9 + tier * 3, grav: 0, shape: "ring",
      });
    this.shake = Math.max(this.shake,
      (def.splash > 0 ? 3.5 : 1.2) + tier * 0.5);
    this.sfx("shoot");
    this.emitHud();
  }
  private hitPracticeTarget(
    t: { x: number; hp: number; flash: number; downUntil: number; hits: number },
    dmg: number, def: WeaponDef,
  ) {
    t.hp -= dmg;
    t.hits += 1;
    t.flash = 0.18;
    this.popup(t.x, PRAC_Y - 84, `${dmg}`, "#ffd93b", 22);
    this.burst(t.x, PRAC_Y - 26, def.color, 8, 190);
    this.sfx("hit");
    if (t.hp <= 0) {
      t.hp = 100;
      t.downUntil = this.time + 2;
      this.popup(t.x, PRAC_Y - 118, "的を倒した！", "#69f0ae", 24);
      this.confetti(t.x, PRAC_Y - 40, 26);
      this.sfx("clear");
    }
    this.emitHud();
  }
  private pointInSolid(x: number, y: number): boolean {
    const cell = 160;
    const bucket = this.solidGrid.get(
      `${Math.floor(x / cell)},${Math.floor(y / cell)}`,
    );
    if (!bucket) return false;
    for (const s of bucket) {
      if (s.oneWay || s.kind === "barrier") continue;
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h)
        return true;
    }
    return false;
  }
  // projectile flight and hit detection on me. Remote
  // bullets that touch my fox (or burst close enough) queue
  // a hit report; knockback and slow apply at once, hp is
  // settled by the server.
  private updateProjectiles(dt: number) {
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3);
    if ((this.inArena || this.inPractice) && !this.spectating &&
        (this.input.attack || this.mouseFire))
      this.tryFire();
    for (const t of this.practiceTargets)
      t.flash = Math.max(0, t.flash - dt);
    const invuln =
      Date.now() < this.pvpInvulnUntil || this.pvpDead() || this.spectating;
    // melee swing arcs age out, centred on the swinger's
    // body the whole time: the blade emanates from the
    // body, so the sector and its hit test move with it
    // (gliding included) and cut each body they touch
    // once. A remote swing that catches my fox queues one
    // hit report, with the same knockback/slow a
    // projectile hit would give.
    for (let i = this.swings.length - 1; i >= 0; i--) {
      const sw = this.swings[i] as (typeof this.swings)[number];
      sw.t += dt;
      const def = weaponById(sw.weapon);
      // ride the owner's body centre — the exact point
      // the blade is drawn from and the reach measured to
      if (sw.owner === "me") {
        sw.x = this.px + PW / 2;
        sw.y = this.py + PH / 2 + 8 + (this.crouching ? 10 : 0);
      } else if (sw.owner.startsWith("bot:")) {
        const b = this.bots[Number(sw.owner.slice(4))];
        if (b && !b.dead) {
          sw.x = b.x + PW / 2;
          sw.y = b.y + PH / 2 + 8;
        }
      } else if (sw.owner) {
        const rt = this.onlineRt.get(sw.owner);
        if (rt) {
          sw.x = rt.cx + PW / 2;
          sw.y = rt.cy + PH / 2 + 8;
        }
      }
      const dirSign = Math.sign(Math.cos(sw.angle) || 1);
      // past dur the blade is only recovering to rest:
      // no sector, no hit — what you see is what can cut
      const live = sw.t <= sw.dur;
      if (!live) {
        // fall through to ageing only
      } else if (sw.owner === "me" && this.inPractice) {
        this.practiceTargets.forEach((t, ti) => {
          const key = `dummy:${ti}`;
          if (sw.hitSet.has(key) || this.time < t.downUntil) return;
          if (this.inMeleeArc(sw.x, sw.y, sw.angle, def, t.x, PRAC_Y - 31, 19)) {
            sw.hitSet.add(key);
            this.hitPracticeTarget(t, sw.dmg, def);
          }
        });
      } else if (sw.owner === "me" && this.cpuMode()) {
        for (let bi = 0; bi < this.bots.length; bi++) {
          const b = this.bots[bi] as (typeof this.bots)[number];
          const key = `bot:${bi}`;
          if (sw.hitSet.has(key) || b.dead || b.team === 0 ||
              this.time < b.invulnUntil) continue;
          if (this.inMeleeArc(sw.x, sw.y, sw.angle, def,
              b.x + PW / 2, b.y + PH / 2)) {
            sw.hitSet.add(key);
            this.damageBot(bi, sw.dmg, def, dirSign, true, "あなた");
          }
        }
      } else if (sw.owner.startsWith("bot:")) {
        const ai = Number(sw.owner.slice(4));
        const atk = this.bots[ai];
        if (atk && !atk.dead) {
          if (atk.team !== 0 && !sw.hitSet.has("me") &&
              this.pvpHp > 0 && this.time >= this.cpuInvulnUntil &&
              this.inMeleeArc(sw.x, sw.y, sw.angle, def,
                this.px + PW / 2,
                this.py + PH / 2 + (this.crouching ? 7 : 0))) {
            sw.hitSet.add("me");
            this.damagePlayerCpu(sw.dmg, def, dirSign, atk.name, ai);
          }
          for (let bi = 0; bi < this.bots.length; bi++) {
            if (bi === ai) continue;
            const b = this.bots[bi] as (typeof this.bots)[number];
            const key = `bot:${bi}`;
            if (sw.hitSet.has(key) || b.dead || b.team === atk.team ||
                this.time < b.invulnUntil) continue;
            if (this.inMeleeArc(sw.x, sw.y, sw.angle, def,
                b.x + PW / 2, b.y + PH / 2)) {
              sw.hitSet.add(key);
              const wasAlive = !b.dead;
              this.damageBot(bi, sw.dmg, def, dirSign, false, atk.name, ai);
              if (wasAlive && b.dead) atk.kills += 1;
            }
          }
        }
      }
      if (!this.swings.includes(sw)) break; // match ended mid-swing
      if (
        live && sw.hostile && !sw.hitDone && this.inArena && !invuln &&
        this.inMeleeArc(
          sw.x, sw.y, sw.angle, def,
          this.px + PW / 2, this.py + PH / 2 + (this.crouching ? 7 : 0),
        )
      ) {
        sw.hitDone = true;
        this.hitQueue.push({ shotId: sw.shotId, pellet: 0 });
        this.cb.onPvpOutbox?.();
        this.hurtFlash = 1;
        this.shake = Math.max(this.shake, 4.5);
        this.vx += dirSign * def.knock;
        this.vy -= 90;
        if (def.slow > 0) this.slowUntil = this.time + def.slow;
        this.burst(this.px + PW / 2, this.py + PH / 2, def.color, 16, 280);
        this.sfx("hurt");
      }
      if (sw.t >= sw.dur + this.swingRecovery(def)) {
        this.swings[i] = this.swings[this.swings.length - 1] as typeof sw;
        this.swings.pop();
      }
    }
    if (this.projectiles.length === 0) return;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p) break; // match ended mid-loop and cleared the field
      // substep so a fast pellet can never tunnel through
      // a body between frames on a lagging device: at most
      // ~14px of travel per hit test, whatever the fps
      const speed = Math.hypot(p.vx, p.vy);
      // slight homing: bend toward the nearest valid target
      // already inside the bullet's cone (see homingTurn for
      // the caps). Same rule for my bullets, CPU bullets and
      // remote bullets judged on this client, so a shot
      // curves the same way on both screens.
      {
        let tx: number | null = null, ty = 0, bestD = Infinity;
        const considerHome = (x: number, y: number) => {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d > p.range - p.travelled + 90 || d >= bestD) return;
          if (!this.losClear(p.x, p.y, x, y)) return;
          tx = x; ty = y; bestD = d;
        };
        if (p.mine && this.inPractice) {
          for (const t of this.practiceTargets)
            if (this.time >= t.downUntil) considerHome(t.x, PRAC_Y - 26);
        } else if (p.mine && this.cpuMode()) {
          for (const b of this.bots)
            if (!b.dead && b.team !== 0 && this.time >= b.invulnUntil)
              considerHome(b.x + PW / 2, b.y + PH / 2);
        } else if (p.mine && this.onlineMode()) {
          for (const f of this.pvpFighters.values()) {
            if (f.dead) continue;
            if (this.arenaMode === "team" && f.team === this.myTeam)
              continue;
            const rt = this.onlineRt.get(f.id);
            if (rt) considerHome(rt.cx + PW / 2, rt.cy + PH / 2);
          }
        } else if (p.fromBot !== undefined) {
          const shooter = this.bots[p.fromBot];
          if (shooter && !shooter.dead) {
            if (shooter.team !== 0 && this.pvpHp > 0 &&
                this.time >= this.cpuInvulnUntil)
              considerHome(this.px + PW / 2, this.py + PH / 2);
            for (let bi = 0; bi < this.bots.length; bi++) {
              if (bi === p.fromBot) continue;
              const b = this.bots[bi] as (typeof this.bots)[number];
              if (!b.dead && b.team !== shooter.team &&
                  this.time >= b.invulnUntil)
                considerHome(b.x + PW / 2, b.y + PH / 2);
            }
          }
        } else if (!p.mine && this.inArena && !invuln) {
          const shooter = p.shooterId
            ? this.pvpFighters.get(p.shooterId) : undefined;
          if (!(this.arenaMode === "team" && shooter &&
                shooter.team === this.myTeam))
            considerHome(this.px + PW / 2, this.py + PH / 2);
        }
        if (tx !== null) {
          const ang = Math.atan2(p.vy, p.vx);
          const turn = homingTurn(ang, p.x, p.y, tx, ty, dt,
            p.homeTurned ?? 0);
          if (turn !== 0) {
            p.homeTurned = (p.homeTurned ?? 0) + turn;
            const na = ang + turn;
            p.vx = Math.cos(na) * speed;
            p.vy = Math.sin(na) * speed;
          }
        }
      }
      const subs = Math.max(1, Math.min(8,
        Math.ceil((speed * dt) / 14)));
      const dtSub = dt / subs;
      let dead = false;
      for (let sub = 0; sub < subs && !dead; sub++) {
        const stepLen = Math.hypot(p.vx, p.vy) * dtSub;
          p.x += p.vx * dtSub;
          p.y += p.vy * dtSub;
        p.travelled += stepLen;
          dead = p.travelled >= p.range;
        if (!dead && this.pointInSolid(p.x, p.y)) dead = true;
        // practice dummies: my shots land here, damage is
        // read off the popup, nothing is earned or spent
        if (this.inPractice && p.mine && (!dead || p.splash > 0)) {
          const def = weaponById(p.weapon);
          for (const t of this.practiceTargets) {
            if (this.time < t.downUntil) continue;
            const direct =
              p.x > t.x - 34 && p.x < t.x + 34 &&
              p.y > PRAC_Y - 58 && p.y < PRAC_Y + 8;
            const splashed = p.splash > 0 && dead &&
              Math.hypot(p.x - t.x, p.y - (PRAC_Y - 22)) < p.splash + 25;
            if (direct || splashed) {
              this.hitPracticeTarget(
                t, weaponDamage(def, p.weaponLv ?? 0), def);
              dead = true;
              break;
            }
          }
        }
        // CPU fight hits, refereed locally: my shots damage
        // bots, bot shots damage me and each other. Splash
        // counts when the pellet bursts near a fighter.
        if (
          this.inArena && this.cpuMode() &&
          (!dead || p.splash > 0)
        ) {
          const def = weaponById(p.weapon);
          const rawDmg = weaponDamage(def, p.weaponLv ?? 0);
          // splash is the blast radius: a body (radius ~17)
          // whose edge enters the blast is hit — the number
          // the shop prints, nothing hidden on top
          // generous body box (62x64 around a 34x44 fox) plus
          // the blast edge: a shot that visibly grazes the
          // fox counts, on both sides of the fight
          const hitBox = (x: number, y: number, crouch = false) =>
            (p.x > x - 14 && p.x < x + PW + 14 &&
              p.y > y + (crouch ? 12 : -12) && p.y < y + PH + 8) ||
            (p.splash > 0 && dead &&
              Math.hypot(p.x - (x + PW / 2), p.y - (y + PH / 2)) <
                p.splash + 25);
          if (p.mine) {
            for (let bi = 0; bi < this.bots.length; bi++) {
              const b = this.bots[bi] as (typeof this.bots)[number];
              if (b.dead || b.team === 0 || this.time < b.invulnUntil) continue;
              if (hitBox(b.x, b.y, this.time < b.crouchUntil && b.grounded)) {
                this.damageBot(bi, rawDmg, def, Math.sign(p.vx || 1), true, "あなた");
                dead = true;
                break;
              }
            }
          } else if (p.fromBot !== undefined) {
            const shooter = this.bots[p.fromBot];
            const shooterName = shooter?.name ?? "CPU";
            if (
              shooter && shooter.team !== 0 &&
              this.pvpHp > 0 && this.time >= this.cpuInvulnUntil &&
              hitBox(this.px, this.py, this.crouching)
            ) {
              this.damagePlayerCpu(rawDmg, def, Math.sign(p.vx || 1), shooterName, p.fromBot);
              dead = true;
            } else {
              for (let bi = 0; bi < this.bots.length; bi++) {
                if (bi === p.fromBot) continue;
                const b = this.bots[bi] as (typeof this.bots)[number];
                if (b.dead || (shooter && b.team === shooter.team) ||
                    this.time < b.invulnUntil) continue;
                if (hitBox(b.x, b.y, this.time < b.crouchUntil && b.grounded)) {
                  if (shooter) shooter.kills += 0; // credit below on KO
                  const wasAlive = !b.dead;
                  this.damageBot(bi, rawDmg, def, Math.sign(p.vx || 1), false, shooterName, p.fromBot);
                  if (wasAlive && b.dead && shooter) shooter.kills += 1;
                  dead = true;
                  break;
                }
              }
            }
          }
        }
        if (!p.mine && p.fromBot === undefined && this.inArena && !invuln) {
          const cx = this.px + PW / 2;
          const cy = this.py + PH / 2;
          // lag grace: the shooter aimed at where I was a
          // heartbeat-plus-RTT ago, so a bullet that reaches
          // me already old is judged against a box grown by
          // how far a running fox covers in that staleness
          // (capped, so dodging still dodges)
          const grace = Math.min(18, (p.spawnAge ?? 0) * 75);
          const inBox =
            p.x > this.px - 14 - grace && p.x < this.px + PW + 14 + grace &&
            p.y > this.py + (this.crouching ? 12 : -12) - grace * 0.7 &&
            p.y < this.py + PH + 8 + grace * 0.7;
          const splashHit =
            p.splash > 0 && dead &&
            Math.hypot(p.x - cx, p.y - cy) < p.splash + 25 + grace;
          if (inBox || splashHit) {
            const def = weaponById(p.weapon);
            this.hitQueue.push({ shotId: p.shotId, pellet: p.pellet });
            this.cb.onPvpOutbox?.();
            this.hurtFlash = 1;
            this.shake = Math.max(this.shake, 4);
            this.vx += Math.sign(p.vx || 1) * def.knock;
            if (def.slow > 0) this.slowUntil = this.time + def.slow;
            this.burst(cx, cy, def.color, 14, 260);
            this.sfx("hurt");
            dead = true;
          }
        }
      }
      if (dead) {
        const def = weaponById(p.weapon);
        if (p.splash > 0)
          this.burst(p.x, p.y, def.color, 18, 300);
        this.projectiles[i] =
          this.projectiles[this.projectiles.length - 1] as typeof p;
        this.projectiles.pop();
      }
    }
  }



  // ----- CPU fighters -----
  // One bot tick: pick a target (usually the player,
  // sometimes another bot, so the arena brawls on its own),
  // keep a fighting distance, jump tiers and springs, dodge
  // now and then, and shoot with difficulty-scaled aim error
  // and reaction. Physics is the same gravity and arena
  // solids the player uses, simplified to AABB resolution.
  private updateBots(dt: number) {
    this.checkCpuMatchEnd();
    if (this.matchOver) return;
    if (!this.inArena || !this.cpuMode()) return;
    if (this.countingDown()) return; // bots wait for the count too
    // difficulty is reaction, aim, judgement and mistakes —
    // never instant reactions or wall-piercing aim. Every
    // parameter interpolates by continuous skill, so a
    // rated fallback CPU is exactly as strong as the
    // player's rating says (reaction floor 0.18s even at
    // the top — hard, never frame-perfect).
    // guns got faster and easier to land for everyone;
    // CPU aim error and pace ease back so the player's new
    // hit rate is not handed straight to the bots as well
    const aimErr = this.skillLerp([0.185, 0.132, 0.076, 0.04]);
    const react = this.skillLerp([0.58, 0.4, 0.27, 0.18]);
    const speedMul = this.skillLerp([0.84, 0.96, 1.12, 1.24]);
    const mistake = this.skillLerp([0.34, 0.22, 0.12, 0.05]);
    const leadMul = this.skillLerp([0.15, 0.45, 0.75, 0.95]);
    const dodgeChance = this.skillLerp([0.18, 0.38, 0.62, 0.85]);
    // player revival: I respawn on one side of a mirror
    // pair and the CPU who KO'd me re-places on the other
    // side at the same moment — nobody camps a respawn
    // point, and the pair is >=800px apart with spawn
    // protection on top
    if (this.pvpHp <= 0 && this.cpuRespawnAt > 0 && this.time >= this.cpuRespawnAt) {
      this.cpuRespawnAt = 0;
      this.pvpHp = this.myMaxHp();
      this.cpuInvulnUntil = this.time + 2.2;
      const side = this.myPairSide();
      const spawn = arenaPairPoint(this.cpuRespawnPair, side);
      this.placeInArena(spawn);
      const killer = this.cpuKillerIdx >= 0
        ? this.bots[this.cpuKillerIdx] : undefined;
      if (killer && !killer.dead) {
        const mirror = arenaPairPoint(
          this.cpuRespawnPair, side === 0 ? 1 : 0);
        killer.x = mirror.x - PW / 2;
        killer.y = ARENA_Y + mirror.yOff - PH;
        killer.vx = 0;
        killer.vy = 0;
        killer.facing = mirror.x < FLOOR_W / 2 ? 1 : -1;
        killer.invulnUntil = Math.max(
          killer.invulnUntil, this.time + 1.2);
        killer.seen = false;
        killer.atkAt = 0;
        killer.pinX = killer.x + PW / 2;
        killer.pinY = killer.y + PH / 2;
        killer.pinSince = this.time;
        this.burst(killer.x + PW / 2, killer.y + PH / 2,
          "#b39ddb", 16, 200);
      }
      this.cpuKillerIdx = -1;
      this.burst(this.px + PW / 2, this.py + PH / 2, "#69f0ae", 22, 240);
      this.toast("復活した。相手も反対側へ移ったよ（少しのあいだ無敵）");
      this.emitHud();
    }
    // places worth going: cover pillars, towers, springs,
    // the crown — the AI routes through these
    const COVER = [
      { x: 600, yOff: 0 }, { x: 2000, yOff: 0 },
      { x: 262, yOff: -140 }, { x: 2338, yOff: -140 },
      { x: 1300, yOff: -480 },
    ];
    const SPRINGS = [740, 1860, 1150, 1450];
    // waypoint graph over the arena's tiers: spawn points
    // and platform edges. The naive straight-line walk gets
    // pinned on towers and pillars — and, worse, stands on
    // the tier directly above a foe it cannot see, walking
    // back and forth over their head forever. Routing node
    // to node (jump up one tier, drop any distance) gets a
    // bot anywhere in the colosseum. Spring pads are not
    // nodes: walking to one launches the bot back up the
    // tiers it just came down. Combat itself stays direct
    // once the foe is seen and close.
    const NODES = [
      // spawn points on the second tier sit west/east of
      // the side-tower walls; as route nodes they lure
      // bots into the wall trap above a foe, so the graph
      // routes around via the tier edges instead
      ...ARENA_SPAWN_POINTS.filter((pt) => pt.yOff !== -290),
      { x: 600, yOff: 0 },
      { x: 1000, yOff: 0 },
      { x: 1300, yOff: 0 },
      { x: 1600, yOff: 0 },
      { x: 2000, yOff: 0 },
      // platform edges: the way around pillars and under
      // the tier above is always via an edge, never through
      ...[
        [120, -140], [520, -140], [2080, -140], [2480, -140],
        [360, -290], [620, -290], [1980, -290], [2240, -290],
        [490, -440], [730, -440], [1870, -440], [2110, -440],
        [150, -590], [360, -590], [2240, -590], [2450, -590],
        [1010, -170], [1590, -170], [990, -330], [1610, -330],
        [1190, -480], [1430, -480], [1190, -660], [1410, -660],
      ].map(([x, yOff]) => ({ x: x as number, yOff: yOff as number })),
    ];
    const routeNext = (
      fromX: number, fromYOff: number, toX: number, toYOff: number,
    ): { x: number; yOff: number } => {
      const nearest = (x: number, yOff: number) => {
        let best = 0, bestD = Infinity;
        NODES.forEach((n, i) => {
          let d = Math.hypot(n.x - x, (n.yOff - yOff) * 1.4);
          // a node across a pillar on the same tier is not
          // actually near, however close it measures
          if (Math.abs(n.yOff - yOff) < 60 && !this.losClear(
              x, ARENA_Y + yOff - 22, n.x, ARENA_Y + n.yOff - 22))
            d += 700;
          if (d < bestD) { bestD = d; best = i; }
        });
        return best;
      };
      const start = nearest(fromX, fromYOff);
      const goal = nearest(toX, toYOff);
      // not standing on the start node yet: go there first
      // (it is the platform edge the route drops from)
      const sn = NODES[start] as { x: number; yOff: number };
      const gn = NODES[goal] as { x: number; yOff: number };
      // go to the start node first only when it actually
      // helps: it is the drop edge above/below, or nearer
      // the goal than the bot. Otherwise it sent bots
      // walking away from the fight to "start" the route
      if (Math.hypot(sn.x - fromX, sn.yOff - fromYOff) > 96 &&
          (Math.abs(sn.yOff - fromYOff) > 60 ||
            Math.hypot(sn.x - gn.x, sn.yOff - gn.yOff) <
              Math.hypot(fromX - toX, fromYOff - toYOff)))
        return sn;
      if (start === goal) return NODES[goal] as { x: number; yOff: number };
      // Dijkstra with climb penalty: hop-count BFS routed
      // bots up over the crown cloud to cross the arena
      const prev = new Map<number, number>([[start, -1]]);
      const cost = new Map<number, number>([[start, 0]]);
      const queue = [start];
      while (queue.length) {
        let qi = 0;
        for (let i = 1; i < queue.length; i++)
          if ((cost.get(queue[i] as number) ?? Infinity) <
              (cost.get(queue[qi] as number) ?? Infinity)) qi = i;
        const cur = queue.splice(qi, 1)[0] as number;
        if (cur === goal) break;
        const a = NODES[cur] as { x: number; yOff: number };
        const curCost = cost.get(cur) ?? Infinity;
        NODES.forEach((n, i) => {
          const dx = Math.abs(n.x - a.x);
          const dy = n.yOff - a.yOff; // negative = higher
          // rises and same-tier walks need a clear line at
          // body height (no jumping through a slab, no
          // walking through a pillar); drops do not — the
          // bot walks off its platform edge and falls, and
          // whatever tier catches it, the next waypoint is
          // picked from there. Requiring sight for drops
          // stranded bots on the tier above their foe,
          // because the slab under their feet blocks the
          // line to every node below.
          const edge = dx < 560 && dy > -360 &&
            (dy > 60 ||
              this.losClear(
                a.x, ARENA_Y + a.yOff - 22,
                n.x, ARENA_Y + n.yOff - 22));
          if (!edge) return;
          const next = curCost + Math.hypot(dx, dy * 1.6) +
            (dy < -60 ? 220 : 0);
          if (next < (cost.get(i) ?? Infinity)) {
            cost.set(i, next);
            prev.set(i, cur);
            queue.push(i);
          }
        });
      }
      if (!prev.has(goal)) return NODES[goal] as { x: number; yOff: number };
      let cur = goal;
      while (prev.get(cur) !== start && prev.get(cur) !== -1)
        cur = prev.get(cur) as number;
      return NODES[cur] as { x: number; yOff: number };
    };
    this.bots.forEach((b, idx) => {
      if (b.dead) {
        if (this.time >= b.respawnAt) {
          b.dead = false;
          b.hp = b.maxHp;
          b.invulnUntil = this.time + 2.0;
          // respawn on one side of a mirror pair; whoever
          // KO'd this bot re-places on the mirror side at
          // the same moment, so a respawn point can never
          // be camped and the pair starts >=800px apart
          const side = this.arenaMode === "teamCpu"
            ? (b.team === 1 ? 1 : 0)
            : this.arenaMode === "ffaCpu" ? idx % 2
            : (this.mySpawnSlot % 2 === 0 ? 1 : 0);
          const spawn = arenaPairPoint(b.respawnPair, side);
          const mirror = arenaPairPoint(
            b.respawnPair, side === 0 ? 1 : 0);
          if (b.killerIdx === -2 && this.pvpHp > 0 && !this.matchOver) {
            this.placeInArena(mirror);
            this.cpuInvulnUntil = Math.max(
              this.cpuInvulnUntil, this.time + 1.2);
            this.burst(this.px + PW / 2, this.py + PH / 2,
              "#b39ddb", 16, 200);
            this.toast("相手の復活に合わせて反対側へ移ったよ");
          } else if (b.killerIdx >= 0) {
            const killer = this.bots[b.killerIdx];
            if (killer && !killer.dead && killer !== b) {
              killer.x = mirror.x - PW / 2;
              killer.y = ARENA_Y + mirror.yOff - PH;
              killer.vx = 0;
              killer.vy = 0;
              killer.facing = mirror.x < FLOOR_W / 2 ? 1 : -1;
              killer.invulnUntil = Math.max(
                killer.invulnUntil, this.time + 1.2);
              killer.seen = false;
              killer.atkAt = 0;
              killer.pinX = killer.x + PW / 2;
              killer.pinY = killer.y + PH / 2;
              killer.pinSince = this.time;
              this.burst(killer.x + PW / 2, killer.y + PH / 2,
                "#b39ddb", 14, 180);
            }
          }
          b.killerIdx = -1;
          b.x = spawn.x - PW / 2;
          b.y = ARENA_Y + spawn.yOff - PH;
          b.facing = spawn.x < FLOOR_W / 2 ? 1 : -1;
          b.vx = 0;
          b.vy = 0;
          b.seen = false;
          b.memAt = -9;
          b.lastSeenAt = this.time;
          b.lastDmgAt = this.time;
          b.atkAt = 0;
          b.routeUntil = 0;
          b.pinX = b.x + PW / 2;
          b.pinY = b.y + PH / 2;
          b.pinSince = this.time;
          this.burst(b.x + PW / 2, b.y + PH / 2, "#69f0ae", 16, 200);
        }
        return;
      }
      b.fireCd = Math.max(0, b.fireCd - dt);
      b.dashCd = Math.max(0, b.dashCd - dt);
      b.think -= dt;
      const bcx = b.x + PW / 2;
      const bcy = b.y + PH / 2;
      // ---- perception: memory only refreshes with clear LOS
      const targetNow = () => {
        if (b.target >= 0) {
          const t = this.bots[b.target];
          if (t && !t.dead)
            return { x: t.x, y: t.y, vx: t.vx, vy: t.vy, hp: t.hp, maxHp: t.maxHp };
          b.target = -1;
        }
        return { x: this.px, y: this.py, vx: this.vx, vy: this.vy,
          hp: this.pvpHp, maxHp: this.myMaxHp() };
      };
      {
        const t = targetNow();
        const seen = this.losClear(bcx, bcy, t.x + PW / 2, t.y + PH / 2);
        b.seen = seen;
        if (seen) b.lastSeenAt = this.time;
        // the duel minimap shows every fighter, so the CPU
        // knows which part of the arena to search; attacks
        // still need a clear line of sight — no aiming
        // through walls, and the plan routes by waypoints
        const heard = Math.hypot(t.x + PW / 2 - bcx,
          t.y + PH / 2 - bcy) < 4200;
        if (seen || heard) {
          b.memX = t.x; b.memY = t.y; b.memVx = t.vx; b.memVy = t.vy;
          b.memAt = this.time;
        }
      }
      // ---- incoming projectile dodge (reaction + chance)
      if (b.grounded && this.time >= b.crouchUntil) {
        for (const pr of this.projectiles) {
          if (pr.fromBot === idx) continue;
          const hostile = pr.mine
            ? b.team !== 0
            : pr.fromBot !== undefined &&
              this.bots[pr.fromBot]?.team !== b.team;
          if (!hostile) continue;
          const dx = bcx - pr.x;
          const dy = bcy - pr.y;
          const closing = -(dx * pr.vx + dy * pr.vy);
          if (closing <= 0) continue;
          const dist = Math.hypot(dx, dy);
          const tHit = dist / Math.max(1, Math.hypot(pr.vx, pr.vy));
          if (tHit > react + 0.12 && tHit < react + 0.42 &&
              Math.abs(dy) < 46 && Math.random() < dodgeChance * dt * 14) {
            b.ai.dodges += 1;
            const roll = Math.random();
            if (roll < 0.45) {
              b.vy = -JUMP_VEL * 0.95;
              b.grounded = false;
              b.ai.jumps += 1;
            } else if (roll < 0.75 && b.dashCd <= 0) {
              b.dashTime = 0.4;
              b.dashCd = 1.1;
              b.facing = (pr.vx > 0 ? 1 : -1) as 1 | -1;
              b.ai.dashes += 1;
            } else {
              b.crouchUntil = this.time + 0.45; // duck under it
            }
            break;
          }
        }
      }
      // ---- think: target, plan, weapon, attack
      if (b.think <= 0) {
        b.think = react * (0.75 + Math.random() * 0.5);
        const foes = this.bots
          .map((o, i) => ({ o, i }))
          .filter(({ o, i }) => i !== idx && !o.dead && o.team !== b.team)
          .map(({ o, i }) => ({
            i, x: o.x, y: o.y, hpFrac: o.hp / Math.max(1, o.maxHp),
          }));
        if (b.team !== 0 && this.pvpHp > 0)
          foes.push({ i: -1, x: this.px, y: this.py,
            hpFrac: this.pvpHp / Math.max(1, this.myMaxHp()) });
        if (foes.length > 0) {
          // utility: near, hurt and visible foes first; the
          // weaker the CPU, the more the choice wanders
          const scored = foes.map((f) => {
            const d = Math.hypot(f.x - b.x, f.y - b.y);
            const vis = this.losClear(bcx, bcy, f.x + PW / 2, f.y + PH / 2)
              ? 0 : 420;
            const score = d + vis - (1 - f.hpFrac) * 260 +
              (Math.random() - 0.5) * 900 * mistake * 2;
            return { f, score };
          }).sort((a, c) => a.score - c.score);
          b.target = (scored[0] as (typeof scored)[number]).f.i;
        }
        const t = targetNow();
        const memAge = this.time - b.memAt;
        const tx = b.seen ? t.x : b.memX + b.memVx * Math.min(1, memAge);
        const ty = b.seen ? t.y : b.memY;
        const dx = tx + PW / 2 - bcx;
        const dy = ty + PH / 2 - bcy;
        const dist = Math.hypot(dx, dy);
        const hpFrac = b.hp / Math.max(1, b.maxHp);
        const foeHpFrac = t.hp / Math.max(1, t.maxHp);
        // weapon choice by distance and kind; a bot that
        // has dealt no damage for a long stretch stops
        // plinking from its band and closes in — a duel
        // against a still opponent must still finish
        const escalate = b.seen && this.time - b.lastDmgAt > 16;
        const held = [weaponById(b.weapon), weaponById(b.weapon2)];
        const wantMelee = dist < 190 || escalate;
        let bestW = held[0] as WeaponDef;
        let bestScore = -1e9;
        for (const w of held) {
          let score = 0;
          if (isMelee(w)) {
            score = wantMelee ? 300 - Math.abs(dist - w.range * 0.7)
              : -dist * 0.4 + w.range;
            if (this.weaponRule === "sword")
              score += dist < w.range ? w.dmg / w.cd * 0.4 : w.range * 1.6;
          } else {
            const dps = w.dmg * w.pellets / w.cd;
            score = dist <= w.range ? dps : -((dist - w.range) * 0.8);
            if (dist < 240) score += dps * 0.7; // close: fast guns
            if (dist > 620) score += w.range * 0.35; // far: reach
          }
          if (score > bestScore) { bestScore = score; bestW = w; }
        }
        if (bestW.id !== b.weapon && Math.random() > mistake * 0.6) {
          const old = b.weapon;
          const oldLv = b.weaponLv;
          b.weapon = b.weapon2;
          b.weaponLv = b.weapon2Lv;
          b.weapon2 = old;
          b.weapon2Lv = oldLv;
          b.fireCd = Math.max(b.fireCd, 0.22);
          b.ai.switches += 1;
        }
        const def = weaponById(b.weapon);
        // plan by state: hurt -> cover; foe hurt -> press;
        // melee -> close; gun -> keep the fighting band;
        // unseen -> search the last seen place
        const lowHp = hpFrac < 0.32 && foeHpFrac > hpFrac + 0.1 &&
          !escalate;
        const routeArrived = Math.abs(b.destX - bcx) < 56 &&
          Math.abs(b.destYOff - (b.y + PH - ARENA_Y)) < 76;
        if (!b.seen && this.time < b.routeUntil && !routeArrived) {
          // following a waypoint: keep the destination
          // until it is reached or the route expires. The
          // think tick used to overwrite the detour with
          // the foe's own position every reaction beat, so
          // a bot above an unseen foe walked back over
          // their head before it ever reached an edge.
          b.plan = "search";
        } else if (!b.seen) {
          // unseen: route node to node toward where the foe
          // is (the minimap gives the search area; sight is
          // still required to attack)
          b.plan = "search";
          const node = routeNext(
            bcx, b.y + PH - ARENA_Y, tx + PW / 2, ty + PH - ARENA_Y);
          b.destX = node.x;
          b.destYOff = node.yOff;
          b.routeUntil = this.time + 3.2;
        } else if (lowHp && Math.random() > mistake) {
          b.plan = "retreat";
          b.ai.retreats += 1;
          const cover = [...COVER].sort((a, c) =>
            (Math.abs(a.x - bcx) - Math.abs(a.x - (tx + PW / 2)) * 0.7) -
            (Math.abs(c.x - bcx) - Math.abs(c.x - (tx + PW / 2)) * 0.7))[0] as
            (typeof COVER)[number];
          b.destX = cover.x;
          b.destYOff = cover.yOff;
        } else if (isMelee(def)) {
          b.plan = foeHpFrac < 0.3 ? "press" : "close";
          b.destX = tx + PW / 2;
          b.destYOff = ty + PH - ARENA_Y;
        } else {
          const band = escalate
            ? Math.min(def.range * 0.45, 190)
            : Math.min(def.range * 0.68, 340 + (idx % 3) * 70);
          if (dist < band - 150) {
            b.plan = "kite";
            b.destX = bcx - Math.sign(dx || 1) * 320;
            b.destYOff = b.y + PH - ARENA_Y;
          } else if (dist > band + 90) {
            b.plan = "approach";
            b.destX = tx + PW / 2 - Math.sign(dx || 1) * band * 0.8;
            b.destYOff = ty + PH - ARENA_Y;
          } else {
            b.plan = "strafe";
            b.destX = bcx + (Math.random() < 0.5 ? -1 : 1) *
              (140 + Math.random() * 160);
            b.destYOff = b.y + PH - ARENA_Y;
          }
        }
        // high ground when the foe is above and we are not
        // (only on sight: an unseen foe is routed to, and a
        // spring detour would overwrite the waypoint)
        if (b.seen && dy < -170 && b.plan !== "retreat" &&
            Math.random() > mistake) {
          const spring = [...SPRINGS].sort((a, c) =>
            Math.abs(a - bcx) - Math.abs(c - bcx))[0] as number;
          if (Math.abs(spring - bcx) > 60) {
            b.plan = "spring";
            b.destX = spring;
            b.destYOff = 0;
            b.routeUntil = this.time + 2;
          }
        }
        b.destX = Math.max(70, Math.min(FLOOR_W - 70, b.destX));
        b.facing = dx >= 0 ? 1 : -1;
      }
      // ---- attack, judged every frame: the think tick
      // used to gate firing too, so a weak CPU's shot rate
      // was its reaction time stacked on the weapon's own
      // cooldown, and whole matches crawled. Difficulty is
      // now aim error plus a reaction delay before each
      // shot leaves; the weapon's cooldown sets the pace.
      {
        const t = targetNow();
        const dx = t.x + PW / 2 - bcx;
        const dy = t.y + PH / 2 - bcy;
        const dist = Math.hypot(dx, dy);
        const def = weaponById(b.weapon);
        const targetInvuln = b.target >= 0
          ? this.time < (this.bots[b.target]?.invulnUntil ?? 0)
          : this.pvpHp <= 0 || this.time < this.cpuInvulnUntil;
        const ang = Math.atan2(dy, dx);
        const inRange = isMelee(def)
          ? this.inMeleeArc(
              bcx, bcy + 8, ang, def, t.x + PW / 2,
              t.y + PH / 2 + (b.target < 0 && this.crouching ? 7 : 0))
          : dist <= def.range + 8 && dist > 24;
        if (b.seen && b.fireCd <= 0 && inRange && !targetInvuln &&
            this.time >= b.invulnUntil) {
          if (!b.atkAt) {
            b.atkAt = this.time + react * (0.35 + Math.random() * 0.65) +
              (Math.random() < mistake ? react * 0.9 : 0);
          } else if (this.time >= b.atkAt) {
            b.atkAt = 0;
            b.facing = dx >= 0 ? 1 : -1;
            b.fireCd = def.cd * (isMelee(def)
              ? this.skillLerp([1.45, 1.22, 1.05, 0.92])
              : this.skillLerp([1.95, 1.65, 1.42, 1.24]));
            if (isMelee(def)) {
              b.ai.swings += 1;
              const focus = Math.max(0.3,
                1 - (this.time - b.lastDmgAt) / 45);
              const swingAng = ang +
                (Math.random() - 0.5) * aimErr * focus;
              const sox = bcx;
              const soy = bcy + 8;
              // the arc follows the bot's body and cuts
              // what it touches while it lives, same as
              // the player's swing (updateProjectiles)
              const bsw = this.addSwing(sox, soy, swingAng, def, 0, false,
                `bot:${idx}`, weaponDamage(def, b.weaponLv));
              b.vx += Math.cos(swingAng) *
                (145 + weaponTier(def) * 28 + (bsw.finisher ? 80 : 0));
              if (Math.abs(b.x - this.px) < 900) this.sfx("swing");
            } else {
              b.ai.shots += 1;
              // muzzle point, matching the drawn gun
              const gox = bcx + Math.cos(ang) * 50;
              const goy = bcy + 12 + Math.sin(ang) * 50;
              b.lastShotAt = this.time;
              const lead = Math.min(0.45, dist / Math.max(1, def.speed)) *
                leadMul;
              const baseAngle = Math.atan2(
                t.y + PH / 2 + t.vy * lead * 0.5 - goy,
                t.x + PW / 2 + t.vx * lead - gox,
              );
              for (let i = 0; i < def.pellets; i++) {
                const a = baseAngle +
                  (i - (def.pellets - 1) / 2) * def.spread +
                  (Math.random() - 0.5) * 2 * aimErr *
                  Math.max(0.3,
                    1 - (this.time - b.lastDmgAt) / 45);
                this.projectiles.push({
                  x: gox, y: goy,
                  vx: Math.cos(a) * def.speed,
                  vy: Math.sin(a) * def.speed,
                  weapon: def.id, mine: false, shotId: 0, pellet: i,
                  travelled: 36, range: def.range, splash: def.splash,
                  fromBot: idx, weaponLv: b.weaponLv,
                });
              }
              b.lastShotAngle = baseAngle;
              b.vx -= Math.cos(baseAngle) * (20 + weaponTier(def) * 13);
              this.burst(gox, goy, def.color,
                4 + weaponTier(def) * 2, 130 + weaponTier(def) * 24);
              if (Math.abs(b.x - this.px) < 900) this.sfx("shootFar");
            }
          }
        } else {
          b.atkAt = 0;
        }
      }
      // ---- movement execution toward the plan destination
      const destDx = b.destX - bcx;
      const destDyOff = b.destYOff - (b.y + PH - ARENA_Y);
      const crouching = this.time < b.crouchUntil && b.grounded;
      // stuck detection: destination straight above/below
      // (standing under the tier the foe was seen on, or on
      // the tier above it) or a search that arrived and
      // found nobody — detour sideways to an edge / patrol
      // point instead of standing there forever
      const arrived = Math.abs(destDx) < 52 && b.grounded;
      if (arrived && (Math.abs(destDyOff) > 72 ||
          (b.plan === "search" && !b.seen))) {
        b.stuckT += dt;
        if (b.stuckT > 1.0) {
          b.stuckT = 0;
          const node = routeNext(
            bcx, b.y + PH - ARENA_Y, b.destX, b.destYOff);
          b.destX = node.x;
          b.destYOff = node.yOff;
          b.detourDir = node.x >= bcx ? 1 : -1;
          if (b.plan === "search" && !b.seen &&
              Math.abs(destDyOff) <= 72) {
            // nobody here: patrol the spawn points, where
            // a fighter is most likely to be waiting
            b.patrolIdx = (b.patrolIdx + 1) %
              ARENA_SPAWN_POINTS.length;
            const patrol = ARENA_SPAWN_POINTS[b.patrolIdx] as
              (typeof ARENA_SPAWN_POINTS)[number];
            b.memX = patrol.x - PW / 2;
            b.memY = ARENA_Y + patrol.yOff - PH;
            b.memVx = 0; b.memVy = 0;
            b.detourDir = patrol.x >= bcx ? 1 : -1;
          }
          b.detourUntil = this.time + 0.9;
          b.routeUntil = this.time + 3.2;
        }
      } else if (Math.abs(b.x - b.lastX) >= 2) {
        // decay only while actually moving: decaying while
        // pinned on a wall cancels the wall-stuck counter
        // below before it can ever trigger the hop
        b.stuckT = Math.max(0, b.stuckT - dt * 2);
      }
      b.moveDir = crouching ? 0
        : this.time < b.detourUntil ? b.detourDir
        : Math.abs(destDx) > 26 ? Math.sign(destDx) : 0;
      // destination below and nearly overhead: standing on
      // the tier above the foe is the classic stall, so
      // walk to the nearer edge of whatever the bot stands
      // on and drop. The edge is read from the actual
      // solid underfoot, not guessed from the destination.
      if (!crouching && b.grounded && destDyOff > 72 &&
          Math.abs(destDx) < 430) {
        let stand: Solid | null = null;
        for (const s of this.scene.solids) {
          if (s.kind === "block" || s.kind === "barrier") continue;
          if (Math.abs(b.y + PH - s.y) > 6) continue;
          if (bcx < s.x - 8 || bcx > s.x + s.w + 8) continue;
          if (!stand || s.w < stand.w) stand = s;
        }
        if (stand && stand.w < FLOOR_W - 100) {
          const leftDist = bcx - stand.x;
          const rightDist = stand.x + stand.w - bcx;
          // prefer the edge on the destination's side
          // unless it is much farther to walk
          let goRight = b.destX >= bcx
            ? rightDist < leftDist * 1.7
            : rightDist * 1.7 < leftDist;
          // the preferred edge may sit behind a side-tower
          // wall standing on this tier: if the walk there
          // is blocked, drop off the other edge and come
          // around underneath instead of jumping at the
          // wall forever
          const edgeX = goRight ? stand.x + stand.w - 6
            : stand.x + 6;
          if (!this.losClear(bcx, b.y + PH - 22,
              edgeX, b.y + PH - 22))
            goRight = !goRight;
          b.moveDir = goRight ? 1 : -1;
          b.detourDir = b.moveDir;
          b.detourUntil = this.time + 0.35;
        }
      }
      // pressed against a wall on the way somewhere: hop
      // over it instead of pushing forever
      if (b.grounded && b.moveDir !== 0 &&
          Math.abs(b.x - b.lastX) < 2) {
        b.stuckT += dt;
        if (b.stuckT > 0.8) {
          b.stuckT = 0;
          if (this.time < b.routeUntil) {
            // already routing but pinned (
            // a pillar): hop out of the trap
            b.vy = -JUMP_VEL * 0.98;
            b.grounded = false;
            b.ai.jumps += 1;
            b.detourDir = b.moveDir;
            b.detourUntil = this.time + 0.7;
          } else {
          // a tall pillar: jump at it and double-jump over
          // the top; if that keeps failing, backtrack the
          // other way and drop around it instead
          b.wallFails = this.time - b.wallFailAt < 7
            ? b.wallFails + 1 : 1;
          b.wallFailAt = this.time;
          if (b.wallFails >= 3) {
            b.wallFails = 0;
            b.detourDir = -b.moveDir;
            b.detourUntil = this.time + 1.7;
            b.routeUntil = this.time + 1.7;
          } else if (Math.random() < 0.85) {
            b.vy = -JUMP_VEL * 0.98;
            b.grounded = false;
            b.ai.jumps += 1;
            b.routeUntil = this.time + 1.6;
            b.detourDir = b.moveDir;
            b.detourUntil = this.time + 1.2;
          } else if (true) {
          const spring = [...SPRINGS].sort((a, c) =>
            Math.abs(a - bcx) - Math.abs(c - bcx))[0] as number;
          if (Math.abs(spring - bcx) > 70) {
            b.plan = "spring";
            b.destX = spring;
            b.destYOff = 0;
            b.routeUntil = this.time + 2.6;
            b.detourDir = spring >= bcx ? 1 : -1;
            b.detourUntil = this.time + 1.2;
          } else {
            b.vy = -JUMP_VEL * 0.98;
            b.grounded = false;
            b.ai.jumps += 1;
            b.detourDir = b.moveDir;
            b.detourUntil = this.time + 0.7;
          }
          }
          }
        }
      }
      // jump up tiers toward a higher destination, double-jump
      // if still short, dash across a long flat approach,
      // glide down from a height instead of dropping like a stone
      if (b.grounded) {
        b.airJumps = 0;
        if (destDyOff < -80 && Math.abs(destDx) < 430 &&
            Math.random() > mistake * 0.5) {
          b.vy = -JUMP_VEL * (0.94 + Math.random() * 0.1);
          b.grounded = false;
          b.ai.jumps += 1;
        } else if (
          Math.abs(destDx) > 520 && b.dashCd <= 0 &&
          (b.plan === "close" || b.plan === "press" ||
           b.plan === "retreat" || b.plan === "search" ||
           b.plan === "approach") && Math.random() > mistake
        ) {
          b.dashTime = 0.45;
          b.dashCd = 1.2;
          b.facing = Math.sign(destDx) as 1 | -1;
          b.ai.dashes += 1;
        }
      } else {
        if (b.vy > -80 && b.airJumps < 3 &&
            this.time - b.airJumpAt > 0.38 &&
            !this.pointInSolid(bcx, b.y - 34) &&
            (destDyOff < -40 ||
              (this.time < b.routeUntil && destDyOff < 40)) &&
            Math.random() > mistake * 0.6) {
          b.vy = -JUMP_VEL * 1.0;
          b.airJumpAt = this.time;
          b.airJumps += 1;
          b.ai.jumps += 1;
        }
        if (b.vy > 130 && destDyOff > 160 && Math.abs(destDx) > 240) {
          b.vy = Math.max(125, b.vy - 5400 * dt); // glide
          b.vx += Math.sign(destDx) * Math.min(
            Math.abs(460 - Math.abs(b.vx)), 900 * dt);
        }
      }
      const slowed = this.time < b.slowUntil ? 0.55 : 1;
      if (b.dashTime > 0) {
        b.dashTime -= dt;
        b.vx = b.facing * 780;
        b.vy *= Math.max(0, 1 - dt * 7);
      } else {
        const targetVx = b.moveDir * RUN_SPEED * speedMul * slowed *
          (crouching ? 0.3 : 1);
        const accel = b.grounded ? 3000 : 1900;
        b.vx += Math.sign(targetVx - b.vx) *
          Math.min(Math.abs(targetVx - b.vx), accel * dt);
      }
      if (b.moveDir !== 0 && b.dashTime <= 0)
        b.facing = b.moveDir as 1 | -1;
      if (b.dashTime <= 0)
        b.vy += (b.vy < 0 ? GRAV_RISE : GRAV_FALL) * dt;
      if (b.vy > 1020) b.vy = 1020;
      b.lastX = b.x;
      this.moveBot(b, dt);
      for (const sp of this.scene.springs) {
        if (
          Math.abs(b.x + PW / 2 - sp.x) < 34 &&
          b.y + PH > sp.y - 26 && b.y + PH < sp.y + 14 && b.vy >= -60
        ) {
          b.y = sp.y - PH;
          b.vy = -sp.power;
          b.grounded = false;
          b.airJumps = 0;
          sp.squash = 1;
          this.burst(sp.x, sp.y - 8, "#ffd93b", 10, 200);
        }
      }
      if (b.y > ARENA_Y + 200) {
        const spawn = pickArenaSpawn([]);
        b.x = spawn.x - PW / 2;
        b.y = ARENA_Y + spawn.yOff - PH;
        b.vx = 0;
        b.vy = 0;
      }
      // last-resort anti-stall: a bot pinned in one spot,
      // or one that has not laid eyes on a foe for a long
      // stretch despite routing, re-enters at a spawn away
      // from enemies (the same rule as a respawn). Routing
      // and edge-drops should make this rare; a duel that
      // never ends is worse than a visible reset.
      const nowCx = b.x + PW / 2;
      const nowCy = b.y + PH / 2;
      if (Math.hypot(nowCx - b.pinX, nowCy - b.pinY) > 80) {
        b.pinX = nowCx;
        b.pinY = nowCy;
        b.pinSince = this.time;
      }
      const foesAlive = this.arenaMode === "teamCpu"
        ? this.bots.some((o) => !o.dead && o.team !== b.team) ||
          (b.team === 1 && this.pvpHp > 0)
        : true;
      if (foesAlive &&
          (this.time - b.pinSince > 8 ||
            this.time - b.lastSeenAt > 14 ||
            // glimpses while jumping at a wall reset the
            // unseen clock forever; damage is the honest
            // progress signal — 26s without landing a hit
            // means the route is not working, seen or not
            this.time - b.lastDmgAt > 20)) {
        const enemies: { x: number; yOff: number }[] = [];
        const allies: { x: number; yOff: number }[] = [];
        if (this.arenaMode !== "teamCpu" || b.team === 1)
          enemies.push({ x: this.px + PW / 2, yOff: this.py + PH - ARENA_Y });
        this.bots.forEach((o, oi) => {
          if (oi === idx || o.dead) return;
          const p = { x: o.x + PW / 2, yOff: o.y + PH - ARENA_Y };
          if (this.arenaMode === "teamCpu" && o.team === b.team)
            allies.push(p);
          else enemies.push(p);
        });
        const spawn = pickArenaSpawn(enemies, allies);
        this.burst(nowCx, nowCy, "#b39ddb", 12, 180);
        b.x = spawn.x - PW / 2;
        b.y = ARENA_Y + spawn.yOff - PH;
        b.vx = 0;
        b.vy = 0;
        b.invulnUntil = Math.max(b.invulnUntil, this.time + 1.2);
        b.seen = false;
        b.routeUntil = 0;
        b.atkAt = 0;
        b.lastSeenAt = this.time;
        b.lastDmgAt = this.time;
        b.pinX = b.x + PW / 2;
        b.pinY = b.y + PH / 2;
        b.pinSince = this.time;
        b.repositions += 1;
        this.burst(b.x + PW / 2, b.y + PH / 2, "#b39ddb", 12, 180);
      }
    });
  }
  private moveBot(
    b: { x: number; y: number; vx: number; vy: number; grounded: boolean },
    dt: number,
  ) {
    const solids = this.scene.solids;
    const overlap = (s: Solid) =>
      b.x < s.x + s.w && b.x + PW > s.x && b.y < s.y + s.h && b.y + PH > s.y;
    // horizontal
    b.x += b.vx * dt;
    for (const s of solids) {
      if (s.oneWay || s.kind === "block" || s.kind === "barrier") continue;
      if (s.y > ARENA_Y + 60 || s.y + s.h < ARENA_Y - FLOOR_H) continue;
      if (!overlap(s)) continue;
      // step up low lips instead of sticking
      if (b.grounded && b.y + PH - s.y > 0 && b.y + PH - s.y <= 28) {
        b.y = s.y - PH;
        continue;
      }
      if (b.vx > 0) b.x = s.x - PW;
      else if (b.vx < 0) b.x = s.x + s.w;
      b.vx = 0;
    }
    b.x = Math.max(26, Math.min(FLOOR_W - 26 - PW, b.x));
    // vertical
    const prevBottom = b.y + PH;
    b.y += b.vy * dt;
    b.grounded = false;
    for (const s of solids) {
      if (s.kind === "block" || s.kind === "barrier") continue;
      if (s.y > ARENA_Y + 60 || s.y + s.h < ARENA_Y - FLOOR_H) continue;
      if (!overlap(s)) continue;
      if (s.oneWay) {
        if (b.vy >= 0 && prevBottom <= s.y + 16) {
          b.y = s.y - PH;
          b.vy = 0;
          b.grounded = true;
        }
        continue;
      }
      if (b.vy >= 0 && prevBottom <= s.y + Math.max(16, b.vy * dt + 2)) {
        b.y = s.y - PH;
        b.vy = 0;
        b.grounded = true;
      } else if (b.vy < 0 && b.y + PH - s.y > s.h - 20) {
        b.y = s.y + s.h;
        b.vy = 0;
      } else if (b.vy >= 0) {
        b.y = s.y - PH;
        b.vy = 0;
        b.grounded = true;
      }
    }
    // patrol ferry and lifts carry bots standing on them
    for (const m of this.scene.movers) {
      if (
        b.vy >= 0 &&
        b.x + PW > m.cx && b.x < m.cx + m.w &&
        Math.abs(b.y + PH - m.cy) < 18
      ) {
        b.y = m.cy - PH;
        b.vy = 0;
        b.grounded = true;
        b.x += m.cx - m.px;
        b.y += m.cy - m.py;
      }
    }
  }
  private damageBot(
    idx: number, rawDmg: number, def: WeaponDef, dirSign: number,
    byPlayer: boolean, attackerName: string, attackerIdx = -1,
  ) {
    const b = this.bots[idx];
    if (!b || b.dead || this.time < b.invulnUntil) return;
    // one hit never takes more than 45% of max HP, same rule
    // as the online arena — no one-shot KOs at any gap
    const boosted = byPlayer
      ? Math.round(rawDmg * (1 + this.duelStats().atk / 100))
      : rawDmg;
    const dmg = Math.min(boosted, Math.round(b.maxHp * 0.45));
    b.hp -= dmg;
    const attacker = attackerIdx >= 0 ? this.bots[attackerIdx] : undefined;
    if (attacker) attacker.lastDmgAt = this.time;
    b.vx += dirSign * def.knock;
    if (def.slow > 0) b.slowUntil = this.time + def.slow;
    this.burst(b.x + PW / 2, b.y + PH / 2, def.color, 14, 260);
    this.popup(b.x + PW / 2, b.y - 30, `${dmg}`, "#ffffff", 20);
    if (byPlayer) {
      this.hitmarkUntil = this.time + 0.35;
      this.sfx("hitmark");
    }
    if (b.hp > 0) return;
    b.hp = 0;
    b.dead = true;
    b.deaths += 1;
    b.respawnAt = this.time + 2.2;
    b.killerIdx = byPlayer ? -2 : attackerIdx;
    b.respawnPair = Math.floor(Math.random() * ARENA_PAIRS.length);
    this.confetti(b.x + PW / 2, b.y, 46);
    this.sfx("clear");
    if (byPlayer) {
      this.myMatchKills += 1;
      this.pvpKills += 1;
      this.pvpStreak += 1;
      this.save.pvpKills += 1;
      const diffMul = [0.7, 1, 1.8, 3.2][this.cpuDifficulty] as number;
      const reward = Math.round(
        40 * this.priceLevel() * this.coinMul() * diffMul *
          (1 + Math.min(8, this.pvpStreak - 1) * 0.25),
      );
      this.save.coins += reward;
      this.save.stats.earned += reward;
      this.save.lifeEarned += reward;
      this.pvpScore += 100 * (this.cpuDifficulty + 1) + this.pvpStreak * 25;
      this.popup(
        b.x + PW / 2, b.y - 76,
        `KO！ +${fmtNum(reward)}枚${this.pvpStreak >= 2 ? ` ${this.pvpStreak}連勝` : ""}`,
        "#ffd93b", 28,
      );
      this.koFeed.push({
        text: `あなた ⚔ ${b.name} KO`,
        until: this.time + 4,
      });
      this.dirty();
    } else {
      this.koFeed.push({
        text: `${attackerName} ⚔ ${b.name} KO`,
        until: this.time + 4,
      });
    }
    if (this.koFeed.length > 4) this.koFeed.shift();
    this.emitHud();
    this.checkCpuMatchEnd();
  }
  private damagePlayerCpu(
    rawDmg: number, def: WeaponDef, dirSign: number, attackerName: string,
    attackerIdx?: number,
  ) {
    if (this.pvpHp <= 0 || this.time < this.cpuInvulnUntil) return;
    const maxHp = this.myMaxHp();
    const reduced = Math.max(
      1, Math.round(rawDmg * (1 - this.duelStats().def / 100)),
    );
    const dmg = Math.min(reduced, Math.round(maxHp * 0.45));
    this.pvpHp -= dmg;
    const attacker = attackerIdx !== undefined && attackerIdx >= 0
      ? this.bots[attackerIdx] : undefined;
    if (attacker) attacker.lastDmgAt = this.time;
    this.hurtFlash = 1;
    this.shake = Math.max(this.shake, 4);
    this.vx += dirSign * def.knock;
    if (def.slow > 0) this.slowUntil = this.time + def.slow;
    this.burst(this.px + PW / 2, this.py + PH / 2, def.color, 14, 260);
    this.popup(this.px + PW / 2, this.py - 44, `${dmg}`, "#ff8a80", 20);
    this.sfx("hurt");
    if (this.pvpHp <= 0) {
      this.pvpHp = 0;
      this.pvpDeaths += 1;
      this.save.pvpDeaths += 1;
      this.pvpStreak = 0;
      this.cpuRespawnAt = this.time + 2.2;
      this.cpuKillerIdx = attackerIdx ?? -1;
      this.cpuRespawnPair =
        Math.floor(Math.random() * ARENA_PAIRS.length);
      this.confetti(this.px + PW / 2, this.py, 40);
      this.koFeed.push({
        text: `${attackerName} ⚔ あなた KO`,
        until: this.time + 4,
      });
      if (this.koFeed.length > 4) this.koFeed.shift();
      this.toast("やられた…2.2秒で復活する");
      this.dirty();
      if (attackerIdx !== undefined && this.bots[attackerIdx])
        (this.bots[attackerIdx] as (typeof this.bots)[number]).kills += 1;
      this.checkCpuMatchEnd();
    }
    this.emitHud();
  }

  private isDiscovered(id: number) {
    return this.save.discovered.includes(id);
  }

  // Emerging into an area for the first time is the discovery:
  // its name is revealed and the map fills in. The way back up
  // is always the athletic route over the stage below.
  private discoverArea(id: number): boolean {
    if (id > 8) return false; // the arena is not a discovery
    // emerging this life is what raises the price level,
    // even when a remembered technique already lit the map
    if (!this.save.priceSeen.includes(id)) {
      this.save.priceSeen.push(id);
      this.save.priceSeen.sort((a, b) => a - b);
      this.saveEpoch += 1;
      this.infoCache.clear();
    }
    if (this.isDiscovered(id)) return false;
    this.save.discovered.push(id);
    this.save.discovered.sort((a, b) => a - b);
    // the price level just rose with the richer stage: cached
    // block descriptions must not serve the old stage's tags
    this.saveEpoch += 1;
    this.infoCache.clear();
    if (id === 7) this.save.hiddenFound = true;
    const name = id === 8 ? "頂上" : courseById(id).name;
    this.banner = `隠しエリア発見！ ${name}`;
    this.bannerUntil = this.time + 2.4;
    this.confetti(this.px + PW / 2, this.py, 90);
    this.toast(
      id === 8
        ? "頂上に出た。星冠が待っている"
        : id === 7
          ? "星屑の隠し回廊を見つけた。短い周回で星屑がどっさり集まる"
          : `次のステージ「${name}」を見つけた。実りがいいぶん、工房の値段も跳ね上がる`,
    );
    this.sfx("ghost");
    this.dirty();
    this.emitHud();
    return true;
  }

  // Back to the workshop; the next stage is through the west
  // move door once this floor is cleared.
  climbNext() {
    this.activeCourseId = 0;
    this.state = "play";
    const cs = this.courseStart(this.courseId || 1);
    this.moveTo(cs.spawnX, cs.floorY);
    const missing = this.missingForNext(this.courseId);
    this.toast(
      missing
        ? `${missing.name}を覚えると、囲いの屋根の上の進むドアが開く。まずはコインを貯めよう`
        : this.courseId === 7
          ? "階段の頂の扉から、頂上へ戻れる"
          : "囲いの屋根の上の進むドアから、次の階へ行ける",
    );
    this.emitHud();
  }

  // straight to the hidden course (test hook; in play it is
  // reached by the wall-kick / dash / triple climb hidden at
  // the far end of the summit wing)
  enterHidden() {
    this.activeCourseId = 0;
    this.state = "play";
    this.moveTo(spawnXFor(7), HIDDEN_Y);
    if (this.bannerUntil <= this.time) {
      this.banner = HIDDEN_COURSE.name;
      this.bannerUntil = this.time + 2.2;
    }
    this.emitHud();
  }

  // a deep copy of the current state, for the manual save button;
  // the game autosaves on its own, this is only for peace of mind
  snapshotSave(): SaveData {
    this.save.savedAt = Date.now();
    this.save.coins = clampCoin(this.save.coins);
    this.save.lifeEarned = clampCoin(this.save.lifeEarned);
    this.save.stats.earned = clampCoin(this.save.stats.earned);
    this.save.ghostRate = clampCoin(this.ghostRate() / 60);
    return JSON.parse(JSON.stringify(this.save)) as SaveData;
  }

  // Everything runtime that belonged to the old life, cleared in
  // one place so rebirth and save deletion can never drift apart:
  // the price/bubble caches (whose stale tags made a reset look
  // like the inflation had survived it), the HUD change key, the
  // fox pack's pending payout, banners, particles and run state.
  // Callers swap this.save first; the fox lands at the tower foot.
  private resetRuntimeForFreshLife() {
    this.saveEpoch += 1;
    this.infoCache.clear();
    this.prettyTiles.clear();
    this.bubbleCache = null;
    this.bubbleSprite = null;
    this.ghostEcon.clear();
    this.gearCache = null;
    this.lastHudKey = "";
    this.pausedDrawn = false;
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    this.paused = false;
    this.timer = 0;
    this.deaths = 0;
    this.reviveCharges = 0;
    this.progressMax = 0;
    this.ghostsRt = [];
    this.ghostPending = 0;
    this.ghostSpent = 0;
    this.ghostResetNeeded = true;
    this.ghostHudAcc = 0;
    this.ghostClock = performance.now();
    this.particles = [];
    this.popups = [];
    this.inArena = false;
    this.projectiles = [];
    this.swings = [];
    this.shotQueue = [];
    this.hitQueue = [];
    this.mouseFire = false;
    this.nearBlock = null;
    this.bubbleKey = "";
    this.bubbleT = 0;
    this.bubbleSuppressUntil = 0;
    this.banner = "";
    this.bannerUntil = 0;
    this.hintCd.clear();
    this.shake = 0;
    this.invuln = 0;
    this.squash = 0;
    this.standingMover = null;
    this.standingOneWay = false;
    this.recording = [];
    this.recAcc = 0;
    this.respawn = { x: spawnXFor(1), y: HUB_Y - PH };
    this.vx = 0;
    this.vy = 0;
    this.jumpPressed = false;
    this.dashPressed = false;
    this.dashBuffer = 0;
    this.onBlur();
    this.moveTo(spawnXFor(1), HUB_Y);
    this.emitHud();
  }

  // wipe everything back to a brand-new tower, without autosaving
  // the fresh state over the deletion: the next save happens when
  // the player actually starts playing (or presses save) again.
  // The purchase count is derived from what the life owns, so the
  // empty save already means zero purchases and ×1.00 prices; the
  // shared runtime reset makes the tags on screen say so too.
  // swap the whole save document (save-slot switch): the
  // runtime resets exactly like a fresh life, so nothing
  // from the previous slot leaks into this one
  replaceSave(save: SaveData) {
    this.save = save;
    this.started = false;
    this.resetRuntimeForFreshLife();
  }

  resetSave() {
    // the tower is wiped, gear collection included; only the
    // render-quality setting stays
    const keep = {
      quality: this.save.quality,
      prettyScale: this.save.prettyScale,
    };
    this.save = { ...defaultSave(), ...keep };
    this.started = false;
    this.resetRuntimeForFreshLife();
  }

  // ----- rebirth （転生） -----
  private rebirthPerkLv(id: string) {
    return this.save.rebirthPerks[id] ?? 0;
  }
  private rebirthMul() {
    return rebirthMultiplier(this.save.totalShards);
  }
  // Shards for giving up this life now: the square root of its
  // coin income (so a longer, richer life always pays more, but
  // waiting forever does not), plus a shard per emblem, three
  // for the star crown, one per six seals, one for finding the
  // hidden course. Available from the first emblem on — or
  // whenever the purse has earned enough — and never forced.
  rebirthGain() {
    return (
      Math.floor(Math.sqrt(Math.max(0, this.save.lifeEarned) / 4000000)) +
      this.emblems() +
      (this.save.crown ? 3 : 0) +
      Math.floor(this.sealsTotal() / 6) +
      (this.save.hiddenFound ? 1 : 0)
    );
  }
  // spend shards on a permanent blessing; levels never cap out
  buyRebirthPerk(id: string): boolean {
    // rebirth is its own system, open from the very first
    // life: it never waits on the shop unlock (floor 2
    // clear). Only a live duel match holds it, like every
    // other purchase made from the pause screen.
    if (this.inMatch()) {
      this.toast("試合中は転生の特典を買えない");
      return false;
    }
    const def = REBIRTH_PERKS.find((p) => p.id === id);
    if (!def) return false;
    const lv = this.rebirthPerkLv(id);
    if (def.once && lv > 0) return false;
    const cost = rebirthPerkCost(def, lv);
    if (this.save.shards < cost) return false;
    this.save.shards -= cost;
    this.save.rebirthPerks[id] = lv + 1;
    // 刻印の記憶 applies the moment it is bought, on top of
    // whatever stamps this life bought — unitLv() adds it,
    // so the blessing raises the payout without ever
    // raising the stamp's price tag.
    this.toast(def.once
      ? `${def.name}を手に入れた。${rebirthPerkTotalText(id, 1)}`
      : `${def.name} Lv${lv + 1}。${rebirthPerkTotalText(id, lv + 1)}`);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }
  // Start the next life at the foot of the tower. Coins,
  // techniques, workshop levels, stamps, foxes, emblems, seals,
  // crown, discovery and best times all reset; rebirth count,
  // shards, permanent blessings, lifetime stats and the mute
  // setting carry over. The permanent multiplier grows with
  // every shard, so each life climbs faster than the last.
  rebirth(): boolean {
    const gain = this.rebirthGain();
    if (gain <= 0) return false;
    const keep = {
      playerName: this.save.playerName,
      // the shop unlock is permanent across lives, and so
      // is every shop purchase below (ownership + effects)
      shopUnlockedEver:
        this.save.shopUnlockedEver || this.save.cleared.includes(2),
      rebirths: this.save.rebirths + 1,
      shards: this.save.shards + gain,
      totalShards: this.save.totalShards + gain,
      rebirthPerks: this.save.rebirthPerks,
      muted: this.save.muted,
      glideAuto: this.save.glideAuto,
      techOff: this.save.techOff,
      skin: this.save.skin,
      ownedSkins: this.save.ownedSkins,
      pet: this.save.pet,
      ownedPets: this.save.ownedPets,
      effect: this.save.effect,
      ownedEffects: this.save.ownedEffects,
      // hats and outfits are shop purchases like skins:
      // rebirth never takes their ownership or effects
      hat: this.save.hat,
      ownedHats: this.save.ownedHats,
      outfit: this.save.outfit,
      ownedOutfits: this.save.ownedOutfits,
      altarLv: this.save.altarLv,
      altarDonated: this.save.altarDonated,
      weapon: this.save.weapon,
      weapon2: this.save.weapon2,
      ownedWeapons: this.save.ownedWeapons,
      weaponLv: this.save.weaponLv,
      hpLv: this.save.hpLv,
      bootsLv: this.save.bootsLv,
      featherLv: this.save.featherLv,
      pvpKills: this.save.pvpKills,
      pvpDeaths: this.save.pvpDeaths,
      summitClears: this.save.summitClears,
      raceKart: this.save.raceKart,
      ownedRaceKarts: this.save.ownedRaceKarts,
      raceTire: this.save.raceTire,
      ownedRaceTires: this.save.ownedRaceTires,
      raceKite: this.save.raceKite,
      ownedRaceKites: this.save.ownedRaceKites,
      raceTrack: this.save.raceTrack,
      ownedRaceTracks: this.save.ownedRaceTracks,
      playGear: this.save.playGear,
      ownedPlayGear: this.save.ownedPlayGear,
      playBest: this.save.playBest,
      playPlays: this.save.playPlays,
      playEarned: this.save.playEarned,
      playRating: this.save.playRating,
      playWins: this.save.playWins,
      playLosses: this.save.playLosses,
      playDraws: this.save.playDraws,
      playStreak: this.save.playStreak,
      playBestStreak: this.save.playBestStreak,
      ownedPlayCollection: this.save.ownedPlayCollection,
      gambleItems: this.save.gambleItems,
      quality: this.save.quality,
      prettyScale: this.save.prettyScale,
      stats: this.save.stats,
    };
    const perks = this.save.rebirthPerks;
    // 持ち越しの袋 never caps: Lv20 keeps the whole purse,
    // and every level past that adds its 5% on top as a
    // bonus (Lv37 starts the next life with 185% of it)
    const startCoins = clampCoin(
      (perks["hajime"] ? 30000 : 0) +
      Math.floor(clampCoin(this.save.coins) * 0.05 * (perks["mochikoshi"] ?? 0)));
    const startUpgrades: Record<string, number> = {};
    for (const tech of ["double", "triple", "dash", "glide", "wallkick"])
      if (perks[`waza-${tech}`]) startUpgrades[tech] = 1;
    // bought stamp levels reset to zero; 刻印の記憶 still
    // adds its levels in unitLv(), but the price tag is
    // priced on bought levels only, so it falls to base
    const startUnit: Record<string, number> = {};
    // a remembered technique counts as that floor cleared,
    // the same definition as buying it in the workshop
    const startCleared = [1, 2, 3, 4, 5]
      .filter((id) => startUpgrades[["double", "triple", "dash", "glide", "wallkick"][id - 1] as string]);
    const startSeals: Record<string, number> = {};
    for (const id of startCleared) startSeals[String(id)] = 1;
    this.save = {
      ...defaultSave(), ...keep,
      coins: startCoins,
      upgrades: startUpgrades,
      unit: startUnit,
      cleared: startCleared,
      seals: startSeals,
      discovered: [1, ...startCleared.map((id) => id + 1)]
        .filter((v, i, a) => a.indexOf(v) === i),
      savedAt: Date.now(),
    };
    this.resetRuntimeForFreshLife();
    this.bubbleSuppressUntil = this.time + 3;
    this.banner = `転生！ ${keep.rebirths + 1}周目の大聖堂へ`;
    this.bannerUntil = this.time + 2.8;
    this.confetti(this.px + PW / 2, this.py, 140);
    this.popup(this.px, this.py - 80, `星の欠片 +${fmtNum(gain)}個`, "#ce93d8", 32);
    this.toast(
      `転生した。星の欠片を${fmtNum(gain)}個手に入れて、すべてのコインは${fmtMul(this.rebirthMul())}になった`,
    );
    this.sfx("rebirth");
    this.dirty();
    this.emitHud();
    return true;
  }

  // ----- derived stats -----
  private ownedTech(id: string) {
    // in the practice garden every technique is lent to
    // the fox, bought or not — learning the controls
    // should never wait on the price tag
    return this.inPractice || (this.save.upgrades[id] ?? 0) > 0;
  }
  techOn(id: string): boolean {
    return id === "glide"
      ? this.save.glideAuto
      : !this.save.techOff.includes(id);
  }
  private has(id: string) {
    // owned (or lent) AND switched on: an OFF technique
    // never activates, in the tower, arena or garden
    return this.ownedTech(id) && this.techOn(id);
  }
  toggleTech(id: string): boolean {
    if (id === "glide") return this.toggleGlideAuto();
    const def = ABILITIES.find((a) => a.id === id);
    if (!def || !this.ownedTech(id)) return this.techOn(id);
    const off = this.save.techOff.includes(id);
    this.save.techOff = off
      ? this.save.techOff.filter((x) => x !== id)
      : [...this.save.techOff, id];
    if (!off && id === "dash") this.dashTime = 0;
    this.popup(
      this.px + PW / 2, this.py - 46,
      `${def.name} ${off ? "ON" : "OFF"}`,
      off ? "#80deea" : "#b0bec5", 24, `tech:${id}`,
    );
    this.sfx(off ? "flare" : "dash");
    this.dirty();
    this.emitHud();
    return off;
  }
  enterPractice() {
    this.inPractice = true;
    this.activeCourseId = 0;
    this.courseId = 0;
    this.state = "play";
    // trial pair starts from the real pair; with no second
    // weapon owned, a wooden sword is lent so gun/sword
    // swapping works from the first visit
    this.trialWeapon = this.save.weapon;
    this.trialWeapon2 =
      this.save.weapon2 && this.save.weapon2 !== this.trialWeapon
        ? this.save.weapon2
        : this.trialWeapon === "bokken" ? "pachinko" : "bokken";
    this.projectiles = [];
    this.swings = [];
    for (const t of this.practiceTargets) {
      t.hp = 100; t.flash = 0; t.downUntil = 0; t.hits = 0;
    }
    this.moveTo(300, PRAC_Y);
    this.facing = 1;
    this.aimAngle = 0;
    this.banner = "試し跳びの庭";
    this.bannerUntil = this.time + 2;
    this.toast("技も武器も全部試せる。Bキーで未所持武器も試し使い、東の的で間合い確認。扉は西・中央・東");
    this.sfx("ghost");
    this.emitHud();
  }
  // back to the garden gate from anywhere in the yard —
  // falling or getting turned around never strands the fox
  resetPractice() {
    if (!this.inPractice) { this.enterPractice(); return; }
    this.state = "play";
    this.moveTo(300, PRAC_Y);
    this.facing = 1;
    this.toast("試し跳びの庭の入口に戻った");
    this.sfx("ghost");
    this.emitHud();
  }
  private perk(id: string) {
    return this.save.perks[id] ?? 0;
  }
  // the workshop price level: the payout ratio of the richest
  // stage discovered this life (see PRICE_LEVELS). It moves
  // only on discovery — never because income grew or something
  // else was bought — and rebirth resets it with discovery.
  priceLevel() {
    let level = 1;
    for (const id of this.save.priceSeen)
      level = Math.max(level, PRICE_LEVELS[id] ?? 1);
    return level;
  }
  // Shard blessings and stage refinements of the same kind
  // always stack multiplicatively — never either/or. These
  // three helpers are the single source for both the real
  // payout/price math and the combined totals the bubbles
  // and rebirth panel print, so display and reward agree.
  private priceDiscountMul(merchantLv = this.perk("merchant")) {
    // 商いの札 (stage) x 商いの記憶 (shards)
    return (
      discountFactor(0.05, merchantLv) *
      discountFactor(0.06, this.rebirthPerkLv("shonin"))
    );
  }
  private coinPerkMul() {
    // 王冠の刻印・星屑の小判・紋章の加護 (stage) x 星の加護 (shards)
    return clampMul(
      (1 + 0.1 * this.perk("crownstamp")) *
      (1 + 0.12 * this.perk("stardust")) *
      (1 + 0.02 * this.perk("emblembonus") * this.emblems()) *
      (1 + 0.15 * this.rebirthPerkLv("hoshi"))
    );
  }
  private ghostPerkMul() {
    // 影の鈴・影狐の巣・影分身の札・星狐の首輪 (stage) x 影の記憶 (shards)
    return clampMul(
      (1 + 0.1 * this.perk("shadowbell")) *
      (1 + 0.06 * this.perk("ghostnest")) *
      (1 + 0.08 * this.perk("shadowclone")) *
      (1 + 0.12 * this.perk("foxstar")) *
      (1 + 0.15 * this.rebirthPerkLv("kage"))
    );
  }
  // combined-total note for a stage refinement whose shard
  // counterpart is owned (and vice versa in the rebirth
  // panel), so the stacking is visible where it is bought
  private combinedPerkNote(id: string): string {
    const ghostIds = ["shadowbell", "ghostnest", "shadowclone", "foxstar"];
    const coinIds = ["crownstamp", "stardust", "emblembonus"];
    if (ghostIds.includes(id) && this.rebirthPerkLv("kage") > 0)
      return `影の記憶 Lv${fmtNum(this.rebirthPerkLv("kage"))}と合わせて、影狐の持ち帰りは合計 ${fmtMul(this.ghostPerkMul())}（両方掛かる）`;
    if (coinIds.includes(id) && this.rebirthPerkLv("hoshi") > 0)
      return `星の加護 Lv${fmtNum(this.rebirthPerkLv("hoshi"))}と合わせて、すべてのコインは合計 ${fmtMul(this.coinPerkMul())}（両方掛かる）`;
    if (id === "merchant" && this.rebirthPerkLv("shonin") > 0)
      return `商いの記憶 Lv${fmtNum(this.rebirthPerkLv("shonin"))}と合わせて、工房の値段は合計 −${pctOffCombined(this.priceDiscountMul())}%（両方掛かる）`;
    if (id === "kage" &&
        ghostIds.some((g) => this.perk(g) > 0))
      return `ステージの影狐強化と合わせて合計 ${fmtMul(this.ghostPerkMul())}（両方掛かる）`;
    if (id === "hoshi" &&
        coinIds.some((g) => this.perk(g) > 0))
      return `ステージのコイン強化と合わせて合計 ${fmtMul(this.coinPerkMul())}（両方掛かる）`;
    if (id === "shonin" && this.perk("merchant") > 0)
      return `商いの札 Lv${fmtNum(this.perk("merchant"))}と合わせて合計 −${pctOffCombined(this.priceDiscountMul())}%（両方掛かる）`;
    return "";
  }
  private price(base: number, merchantLv = this.perk("merchant")) {
    // the item's own price at the current stage's price level,
    // bent down only by 商いの札 this life and 商いの記憶 from
    // lives past, approaching free without reaching it.
    // merchantLv is simulated ahead when quoting a bulk buy
    // of 商いの札 itself, whose discount deepens as it levels.
    const raw =
      base *
      this.priceLevel() *
      this.priceDiscountMul(merchantLv);
    return Number.isFinite(raw)
      ? Math.min(COIN_CAP, Math.max(1, Math.round(raw)))
      : COIN_CAP;
  }
  // techniques add new moves at a fixed strength; the body itself
  // is bent only by the equipped skin / pet / effect skills, and
  // the jump bonus is capped so gear never leaps a technique gate
  private get speed() {
    const slowed = this.time < this.slowUntil ? 0.62 : 1;
    const off = this.bodyBoostOff();
    const boots = this.inArena && !off ? 1 + this.save.bootsLv * 0.05 : 1;
    const gear = off ? 0 : this.gearStats().speed;
    const crouch = this.crouching ? 0.35 : 1;
    return RUN_SPEED * (1 + gear / 100) * slowed * boots * crouch;
  }
  private get jumpVel() {
    // Coarser physics substeps (60Hz in 軽量/パフォーマンス)
    // overshoot the apex by a few px under semi-implicit
    // Euler; scale velocity down with the substep so every
    // quality mode jumps to the same height and no gate
    // gets easier on a weaker device. Calibrated by
    // simulation: 187px plain / 346 double / 505 triple at
    // both 60Hz and 120Hz substeps.
    const coarse = Math.max(0, this.physDt - 1 / 120);
    return (
      JUMP_VEL *
      Math.sqrt(1 + (this.bodyBoostOff() ? 0 : this.gearStats().jump) / 100) *
      (1 - 1.04 * coarse)
    );
  }
  private get airJumpMax() {
    // each technique contributes its own air jump, so
    // switching 二段 OFF really removes one jump even
    // with 三段 learned (and vice versa). The one
    // exception: 三段 remembered without 二段 (a rebirth
    // blessing) still grants both jumps it always did —
    // only an owned-but-OFF 二段 subtracts.
    const base =
      (this.has("double") ? 1 : 0) +
      (this.has("triple") ? (this.ownedTech("double") ? 1 : 2) : 0);
    return base +
      (this.inArena && !this.bodyBoostOff() ? this.save.featherLv : 0);
  }
  private unitOwned(courseId: number) {
    return this.save.unit[String(courseId)] ?? 0;
  }
  private unitLv(courseId: number) {
    // effective stamp level: bought this life + 刻印の記憶.
    // Prices use unitOwned alone, so rebirth (bought -> 0)
    // always drops the tag back to its base.
    return this.unitOwned(courseId) + this.rebirthPerkLv("kokuin");
  }
  private unitPrice(courseId: number, lv: number, craftLv = this.perk("unitcraft")) {
    const craft = discountFactor(0.08, craftLv);
    return this.price(unitCost(courseId, lv) * craft);
  }
  private stampBase(courseId: number) {
    // the hidden course pays more for every emblem won, so its lap
    // stays the most efficient in the tower all the way up
    const base =
      courseId === 7 ? 18000 + 13000 * this.emblems() : courseById(courseId).base;
    return clampCoin(base * unitMul(this.unitLv(courseId)));
  }
  private coinMul() {
    return clampMul(
      // stage coin refinements x 星の加護, both always apply
      this.coinPerkMul() *
      // rebirth: every shard ever earned
      this.rebirthMul() *
      // skin / pet / effect coin skill
      (1 + this.gearStats().coin / 100) *
      // 星屑の祭壇 offerings: +2% a level, forever
      (1 + 0.02 * this.save.altarLv) *
      // 星のかけら found exploring: +1% each, this life
      (1 + 0.01 * this.save.starShards.length)
    );
  }
  private clearBase(courseId: number) {
    // the fox's own lap payout: stamp, まるもうけ袋 (x1.35 a
    // level, compounding) and 幸運の小判 all fatten what the
    // player personally brings home — and since the speed, first
    // -clear and record bonuses are all figured from this base,
    // the bag fattens those too. The shadow foxes' payout is
    // computed from stampBase alone, so the bag never inflates
    // their rate: it is purely the body's own strength
    return clampCoin(Math.round(
      this.stampBase(courseId) *
        coinbagMul(this.perk("coinbag")) *
        (1 + 0.08 * this.perk("fortune")) *
        this.coinMul(),
    ));
  }
  // The speed bonus is the efficiency lever of the whole game:
  // beating nine-tenths of par pays, and every second shaved
  // pays steeply (up to +75% of base), so optimising the lap
  // itself — not collecting trinkets along it — is how income
  // grows. Never negative: a slow lap simply earns no bonus.
  private speedBonusRate(t: number, par: number) {
    return Math.min(0.75, Math.max(0, (par * 0.9 - t) / par) * 1.6);
  }
  // What one lap on the floor underfoot is worth right now, and
  // the coins-per-minute of repeating it at your best pace (par
  // until a best exists) — the number the whole loop optimises.
  private lapEstimate(): { payout: number; perMin: number } {
    if (this.inArena) return { payout: 0, perMin: 0 };
    const district = districtAt(this.py + PH);
    const id = this.activeCourseId || district.stageId;
    if (id < 1 || id > 7) return { payout: 0, perMin: 0 };
    const c = courseById(id);
    const lap = this.save.best[String(id)]?.time ?? c.par;
    const base = this.clearBase(id);
    const payout = clampCoin(Math.round(
      base *
        (1 +
          this.speedBonusRate(lap, c.par) *
            (1 + 0.15 * this.perk("timebonus") + 0.2 * this.perk("lapbell"))),
    ));
    return {
      payout,
      perMin: clampCoin((payout * 60) / (Number.isFinite(lap) && lap > 0 ? lap : c.par)),
    };
  }
  // Shadow foxes replay the fastest run of their stage at
  // exactly that pace. A late-game fox with every technique
  // laps the first course in well under a second, so there
  // is no floor under the recorded time here: the old 3s
  // clamp made the bubble claim 最速3.0秒, slowed every fox
  // to a 3s lap and paid the 3s rate while the real best
  // was 0.8s. Only a missing or corrupt record falls back
  // to par.
  private lapTime(courseId: number) {
    const best = this.save.best[String(courseId)];
    return best && Number.isFinite(best.time) && best.time > 0
      ? best.time
      : courseById(courseId).par;
  }
  private ghostSpeedOwned(courseId: number) {
    return this.save.ghostSpeed[String(courseId)] ?? 0;
  }
  private ghostSpeedLv(courseId: number) {
    return this.ghostSpeedOwned(courseId);
  }
  private ghostMul(courseId: number) {
    return ghostSpeedMul(this.ghostSpeedLv(courseId));
  }
  // seconds one fox lap actually takes, speed upgrade included
  private ghostLap(courseId: number) {
    return this.lapTime(courseId) / this.ghostMul(courseId);
  }
  private ghostPayout(courseId: number) {
    return clampCoin(Math.max(
      1,
      Math.round(
        this.stampBase(courseId) *
          // 40% of the stamp base a lap: 25% starved the foxes,
          // 60% made them stronger than running yourself
          0.4 *
          // stage ghost refinements x 影の記憶, both always apply
          this.ghostPerkMul() *
          this.coinMul(),
      ),
    ));
  }
  // the technique the next stage needs that the player does not own
  private missingForNext(stage: number): AbilityDef | null {
    const req = abilityRequiredFor(stage + 1);
    return req && !this.ownedTech(req.id) ? req : null;
  }
  // foxes can be called forever; each one is a whole new income
  // stream, so each costs far more than the last, steepest on
  // the later stages, where
  // strengthening is expensive enough that letting a pack of
  // foxes run while away is a genuine way to pay for it
  private ghostCost(
    courseId: number,
    owned = this.save.ghosts[String(courseId)] ?? 0,
    callLv = this.perk("ghostcall"),
  ) {
    const call = discountFactor(0.08, callLv);
    const raw = growPrice(1500 * Math.pow(2.2, courseId - 1), 2.45 + 0.03 * courseId, owned);
    return this.price(raw * call);
  }
  private emblems() {
    return COURSES.filter((c) => this.save.cleared.includes(c.id)).length;
  }
  private sealsTotal() {
    let n = 0;
    for (const c of COURSES) {
      const bits = this.save.seals[String(c.id)] ?? 0;
      n += (bits & 1 ? 1 : 0) + (bits & 2 ? 1 : 0) + (bits & 4 ? 1 : 0);
    }
    return n;
  }
  // the next step on the floor the player is standing on. It
  // guides the loop (farm, buy the technique) but never gives
  // away where the star route hides — only that starlight
  // flickers somewhere in the back of the floor, until the
  // area above has actually been discovered.
  private objectiveText() {
    if (this.inPractice)
      return `試し跳びの庭 ・ ${weaponById(this.trialWeapon).name}${this.save.ownedWeapons.includes(this.trialWeapon) ? "" : "（未所持・試し使い）"}。F攻撃・R持ち替え・[ ]武器切替・Bショップで全武器。東の的ダミーで間合い確認、戻る扉は西・中央・東`;
    if (this.spectating)
      return "決闘場・観戦中 ・ ドラッグ／矢印でカメラ、Tabで追従、ホイールでズーム";
    if (this.inArena) {
      const def = weaponById(this.save.weapon);
      const lv = this.save.weaponLv[def.id] ?? 0;
      const score = this.matchScoreText();
      return this.pvpDead()
        ? "やられた… まもなく復活する"
        : `決闘場 ${this.modeLabel()}${score ? ` ・ ${score}` : ""} ・ ${def.name}${lv > 0 ? ` Lv${lv}` : ""}（${this.pvpKills}勝 ${this.pvpDeaths}敗）`;
    }
    const district = { name: this.district, stageId: this.districtId };
    const head = `紋章 ${this.emblems()}/6`;
    if (district.stageId === 1 && this.px + PW / 2 < HALL_W)
      return `${head} ・ 集いの広間。左から衣装の鏡・ショップ・星屑グランプリ（8人対戦レース）・取引所・試し跳びの庭・遊び広場（全43種類の対戦・課金ショップ）。東へ進むと工房とアスレ`;
    if (this.px + PW / 2 > EAST_X + floorOff(district.stageId) + (district.stageId === 1 ? HALL_W : 0) && district.stageId <= 7)
      return `${head} ・ 東の間。ポーズから工房へ戻れる`;
    if (district.stageId === 7)
      return `隠し回廊 ・ 短い周回で星屑を集めよう（紋章${this.emblems()}/6で実りが増える）`;
    if (district.stageId === 8)
      return !this.save.crown
        ? `${head} ・ 頂上のゴールで星冠を受け取る`
        : `${head} ・ 頂上クリア ${this.save.summitClears}回。ゴールで報酬、東の星屑の扉から隠し回廊、西の扉で下の階へ`;
    const c = courseById(district.stageId);
    if (this.save.crown && this.emblems() === 6) {
      if (this.sealsTotal() < 18)
        return `星冠を手に入れた ・ 印 ${this.sealsTotal()}/18 を集める`;
      return `星冠と18の印、すべて集めた ・ 余ったコインは設定の星屑の祭壇へ（Lv${this.save.altarLv}）／転生で星の欠片+${fmtNum(this.rebirthGain())}個`;
    }
    if (!this.save.cleared.includes(c.id)) {
      // not cleared yet: floors 1-5 clear by taking the
      // technique, floor 6 by lapping the course once
      const missing = this.missingForNext(c.id);
      if (missing) {
        const cost = this.price(missing.cost);
        const shopNote = c.id === 2 ? "。ショップも開放される" : "";
        if (this.purse() < cost)
          return `${head} ・ アスレを周回してコインを貯め、金棚の上の${missing.name}（${fmtNum(cost)}枚）を覚えよう。囲いの屋根の上の進むドアが開く${shopNote}`;
        return `${head} ・ 工房の金棚へ上がって${missing.name}（${fmtNum(cost)}枚）を覚えよう。囲いの屋根の上の進むドアが開く${shopNote}`;
      }
      return `${head} ・ アスレを一周クリアしよう。囲いの屋根の上の頂へのドアが開く`;
    }
    if (c.id < 6)
      return `${head} ・ 工房の金棚から囲いの屋根を登って進むドアから「${courseById(c.id + 1).name}」へ。周回で稼ぐのも自由`;
    return `${head} ・ 工房の金棚から囲いの屋根を登って頂へのドアから頂上へ。星冠が待っている`;
  }
  private courseStart(courseId: number): CourseStart {
    return (
      this.scene.courseStarts.find((cs) => cs.courseId === courseId) ??
      (this.scene.courseStarts[0] as CourseStart)
    );
  }
  // exact coins per real minute from every fox; display code
  // floors it (fmtRate) so the written rate never overstates
  private ghostRate() {
    let rate = 0;
    for (const c of ALL_COURSES) {
      const n = this.save.ghosts[String(c.id)] ?? 0;
      if (n > 0) {
        const econ = this.ghostEconFor(c.id);
        rate += (n * econ.payout * 60) / econ.lap;
      }
    }
    return clampCoin(rate);
  }
  private ghostsTotal() {
    return ALL_COURSES.reduce((s, c) => s + (this.save.ghosts[String(c.id)] ?? 0), 0);
  }

  // one accumulator per stage, however many foxes it holds; the
  // banked fractions survive buying another fox
  private rebuildGhosts() {
    const prev = new Map(this.ghostsRt.map((g) => [g.courseId, g]));
    this.ghostsRt = ALL_COURSES.filter(
      (c) => (this.save.ghosts[String(c.id)] ?? 0) > 0,
    ).map((c) => {
      const p = prev.get(c.id);
      return {
        courseId: c.id,
        credit: p?.credit ?? 0,
        bank: p?.bank ?? 0,
        popupAcc: p?.popupAcc ?? 0,
      };
    });
  }

  // away from the game entirely, foxes bring home 75% of the
  // written rate (月影の札 raises it); the help text says so
  private applyOffline() {
    if (!this.save.savedAt || this.ghostsTotal() === 0) return;
    const elapsed = Math.max(0, (Date.now() - this.save.savedAt) / 1000);
    if (elapsed < 60) return;
    const amount = Math.floor(
      (this.ghostRate() / 60) * elapsed * 0.75 * (1 + 0.25 * this.perk("moonseal")),
    );
    if (amount > 0) {
      this.save.coins += amount;
      this.save.stats.earned += amount;
      this.save.lifeEarned += amount;
      window.setTimeout(() => this.cb.onOffline(amount), 700);
      this.dirty();
    }
  }

  // soft=true is for shadow-fox income alone: the purse moved but
  // no price, level or rate did, so the cached block descriptions,
  // bubble layout and fox economics stay valid — flushing them
  // twice a second was a steady hitch while standing in the
  // workshop reading a bubble. The bubble's shortfall line is
  // refreshed on its own slower clock in blockInfo().
  private dirty(soft = false) {
    this.save.savedAt = Date.now();
    this.save.coins = clampCoin(this.save.coins);
    this.save.lifeEarned = clampCoin(this.save.lifeEarned);
    this.save.stats.earned = clampCoin(this.save.stats.earned);
    this.save.altarDonated = clampCoin(this.save.altarDonated);
    this.save.ghostRate = clampCoin(this.ghostRate() / 60);
    if (!soft) {
      // prices, levels and the purse may all have moved: cached
      // block descriptions are stale from here
      this.infoCache.clear();
      this.bubbleCache = null;
      this.ghostEcon.clear();
    }
    this.cb.onSave(this.save);
  }

  // one stage's fox lap time and payout, cached until something
  // that could change them is bought (dirty() clears the cache);
  // recomputing the multiplier chain every frame for every stage
  // was pure waste
  // what the player can actually spend: settled coins plus the
  // shadow-fox drip already shown in the purse
  private purse() {
    return clampCoin(this.save.coins + Math.floor(clampCoin(this.ghostPending)));
  }
  private spend(cost: number) {
    const fromPending = Math.min(cost, Math.floor(this.ghostPending));
    this.ghostPending = clampCoin(this.ghostPending - fromPending);
    this.ghostSpent = clampCoin(this.ghostSpent + fromPending);
    this.save.coins = clampCoin(this.save.coins - (cost - fromPending));
  }
  // the app polls this every few seconds and forwards it to the
  // server, which settles the income into the stored save
  ghostSyncRequest(): { ratePerSec: number; spent: number } | null {
    if (this.ghostResetNeeded) {
      this.ghostResetNeeded = false;
      return { ratePerSec: 0, spent: 0 };
    }
    const ratePerSec = this.ghostRate() / 60;
    if (ratePerSec <= 0 && this.ghostSpent <= 0) return null;
    return { ratePerSec, spent: this.ghostSpent };
  }
  // share version (no server to settle with): the drip
  // already shown in the purse settles into the save on
  // this device, at the same written rate
  settleGhostsLocally() {
    const added = Math.floor(this.ghostPending);
    if (added > 0 || this.ghostSpent > 0)
      this.applyGhostAccrual(added, true);
  }
  applyGhostAccrual(added: number, applied: boolean) {
    if (!applied) return;
    const gross = clampCoin(Math.max(0, added + this.ghostSpent));
    this.save.coins = clampCoin(this.save.coins + added);
    this.save.stats.earned = clampCoin(this.save.stats.earned + gross);
    this.save.lifeEarned = clampCoin(this.save.lifeEarned + gross);
    this.ghostPending = clampCoin(Math.max(0, this.ghostPending - added));
    this.ghostSpent = 0;
    this.emitHud();
  }

  private ghostEconFor(courseId: number) {
    let econ = this.ghostEcon.get(courseId);
    if (!econ) {
      econ = { lap: this.ghostLap(courseId), payout: this.ghostPayout(courseId) };
      this.ghostEcon.set(courseId, econ);
    }
    return econ;
  }

  private toast(msg: string) {
    if (this.time < this.toastCd) return;
    this.toastCd = this.time + 0.4;
    this.cb.onToast(msg);
  }

  // ----- input -----
  // Physical keys are tracked in a set and the logical input is
  // derived from it, so holding ↑ and Space together and releasing
  // one still counts as holding jump. Key repeat never re-triggers.
  private syncKeys() {
    const k = this.keysDown;
    this.input.left = k.has("arrowleft") || k.has("a");
    this.input.right = k.has("arrowright") || k.has("d");
    this.input.down = k.has("arrowdown") || k.has("s");
    this.input.jump =
      k.has("arrowup") || k.has("w") || k.has(" ") || k.has("z") || k.has("k");
    this.input.dash = k.has("shift") || k.has("x") || k.has("j");
    this.input.attack = k.has("f") || k.has("c") || k.has("l");
  }

  private onBlur = () => {
    this.keysDown.clear();
    this.input = { left: false, right: false, down: false, jump: false, dash: false, attack: false };
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable))
      return; // typing chat / a name: keys belong to the field
    const k = e.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(k))
      e.preventDefault();
    this.unlockAudio();
    if (e.repeat) return;
    const wasJump = this.input.jump;
    const wasDash = this.input.dash;
    const wasDown = this.input.down;
    const wasAttack = this.input.attack;
    this.keysDown.add(k);
    this.syncKeys();
    // the up key IS the jump key
    if (this.input.jump && !wasJump) this.jumpPressed = true;
    // attack fires on the keypress itself, not next frame
    if (this.input.attack && !wasAttack) this.tryFire();
    if (this.input.dash && !wasDash) this.dashPressed = true;
    if (this.input.down && !wasDown) this.downPressed = true;
    if (this.spectating && this.started && !this.paused) {
      // camera keys only — no weapon swap, no emote conflict
      if (k === "tab" || k === "r") {
        e.preventDefault();
        this.spectateCycleTarget(e.shiftKey ? -1 : 1);
      } else if (k === "q") this.spectateCycleTarget(-1);
      else if (k === "f") this.spectateSetMode(
        this.specMode === "free" ? "all" : "free");
      else if (k === "+" || k === "=") this.spectateZoomBy(1.2);
      else if (k === "-" || k === "_") this.spectateZoomBy(1 / 1.2);
      else if (k === "0") this.spectateReset();
      else if (k === "g") this.playEmote();
    }
    else if (["1", "2", "3", "4", "5"].includes(k) && this.started && !this.paused)
      this.toggleTech(
        ["double", "triple", "dash", "glide", "wallkick"][Number(k) - 1] as string);
    else if ((k === "[" || k === "]") && this.inPractice && this.started && !this.paused)
      this.cycleTrialWeapon(k === "]" ? 1 : -1);
    else if (k === "e" && this.started && !this.paused) this.interact();
    else if (k === "g" && this.started && !this.paused) this.playEmote();
    // V (the wings' shape): glide auto-open ON/OFF. It is
    // no movement key, so it never fights held-↑ bouncing
    // or the ↑/↓ pitch control once the wings are open
    else if (k === "v" && this.started && !this.paused) this.toggleGlideAuto();
    else if (
      (k === "r" || k === "tab") && (this.inArena || this.inPractice) &&
      this.started && !this.paused
    ) {
      // in a duel (and the practice garden) R swaps the
      // two held weapons; on a course it stays retry
      if (k === "tab") e.preventDefault();
      this.switchWeapon();
    } else if (k === "r" && this.activeCourseId && !this.inArena && this.started && !this.paused) this.retryCourse();
    // Escape / P open the pause screen (handled by the shell UI)
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.key.toLowerCase());
    this.syncKeys();
  };

  // ----- scene flow -----
  private moveTo(x: number, floorY: number) {
    if (floorY !== PRAC_Y) this.inPractice = false;
    this.px = x;
    this.py = floorY - PH;
    this.lastSafe = { x: this.px, y: this.py };
    this.descending = false;
    this.snapPet();
    this.vx = 0;
    this.vy = 0;
    this.camX = Math.max(0, Math.min(WORLD_W - this.viewW, x - this.viewW / 2));
    this.camY = floorY - this.viewH * 0.8;
    const district = districtAt(floorY);
    this.district = district.name;
    this.districtId = district.stageId;
    this.discoverArea(district.stageId);
    this.emitHud();
  }

  private enterCourse(id: number, quiet = false) {
    const cs = this.courseStart(id);
    this.moveTo(cs.runX, cs.floorY);
    this.startRun(id, quiet);
  }

  private startRun(id: number, quiet = false) {
    const cs = this.courseStart(id);
    this.activeCourseId = id;
    this.courseId = id;
    this.state = "play";
    this.timer = 0;
    this.deaths = 0;
    this.reviveCharges = this.perk("starfeather");
    this.progressMax = 0;
    this.respawn = { x: cs.runX - PW / 2, y: cs.floorY - PH };
    this.checkpointHit = false;
    this.recording = [];
    this.recAcc = 0;
    if (!quiet) {
      this.banner = courseById(id).name;
      this.bannerUntil = this.time + 1.6;
      this.sfx("start");
    }
    this.emitHud();
  }

  private clearCourse() {
    if (this.state !== "play" || !this.activeCourseId) return;
    const c = courseById(this.courseId);
    const t = this.timer;
    const par = c.par;
    const prevBest = this.save.best[String(c.id)]?.time ?? null;
    // first lap of this life on this course — NOT "stage not
    // cleared yet": on floors 1-5 cleared only lands when the
    // technique is bought, so keying the first-clear bonus
    // (and its toast) off cleared paid +50% on every farming
    // lap until then. A stored best time is the record that
    // a lap has already been finished; rebirth wipes it, so
    // the bonus honestly returns next life.
    const isFirstClear = prevBest === null;
    const isNewBest = prevBest === null || t < prevBest;
    const base = this.clearBase(c.id);
    // the speed reward (see speedBonusRate) is where lap
    // efficiency turns into coins
    const bonusRate = this.speedBonusRate(t, par);
    const timeBonus = Math.round(
      base * bonusRate *
        (1 + 0.15 * this.perk("timebonus") + 0.2 * this.perk("lapbell")),
    );
    const firstBonus = isFirstClear
      ? Math.round(base * 0.5 * (1 + 0.25 * this.perk("firstbonus")))
      : 0;
    const bestBonus =
      isNewBest && prevBest !== null
        ? Math.round(base * 0.15 * (1 + 0.5 * this.perk("recordpen")))
        : 0;

    // three seals per stage: the emblem, a swift run well under par,
    // and an untouched run
    const prevSeals = this.save.seals[String(c.id)] ?? 0;
    const earnedBits =
      1 | (t <= swiftTime(c) ? 2 : 0) | (this.deaths === 0 ? 4 : 0);
    this.save.seals[String(c.id)] = prevSeals | earnedBits;
    const seals = [
      { name: c.id === 7 ? "星屑の印" : c.desc, bit: 1 },
      { name: `韋駄天の印（${swiftTime(c)}秒以内）`, bit: 2 },
      { name: "無傷の印（ミスなし）", bit: 4 },
    ].map((s) => ({
      name: s.name,
      earned: (earnedBits & s.bit) !== 0,
      isNew: (earnedBits & s.bit) !== 0 && (prevSeals & s.bit) === 0,
    }));
    const sealLv = this.perk("sealbonus");
    const sealBonus =
      sealLv > 0
        ? seals.filter((x) => x.isNew).length *
          Math.round(base * (0.25 + 0.05 * (sealLv - 1)))
        : 0;
    const luckLv = this.perk("luck");
    const luckBonus =
      Math.random() < luckChance(luckLv)
        ? Math.round(base * luckBonusRate(luckLv))
        : 0;
    const total = Math.max(
      1,
      base + timeBonus + firstBonus + bestBonus + sealBonus + luckBonus,
    );
    this.save.coins += total;
    this.save.stats.earned += total;
    this.save.lifeEarned += total;
    this.save.stats.clears += 1;
    // a lap alone clears only stages with no technique to
    // take (6 and the hidden corridor); elsewhere the
    // clear is taking the workshop's technique
    if (!abilitySoldAt(c.id) && !this.save.cleared.includes(c.id))
      this.save.cleared.push(c.id);

    let unlockedNext: string | null = null;
    if (isFirstClear) {
      if (c.id < 6) {
        unlockedNext = `${c.desc}を手に入れた`;
      } else if (c.id === 6) {
        unlockedNext = "最後の紋章を手に入れた。左の頂へのドアが開いた。頂上で星冠が待っている";
      } else {
        unlockedNext = "星屑の印を手に入れた。回廊の実りは紋章とともに増える";
      }
    }
    if (isNewBest) {
      this.save.best[String(c.id)] = { time: t, rec: this.recording.slice(0, 4000) };
    }
    const rank =
      t <= par * 0.62 ? "S" : t <= par * 0.8 ? "A" : t <= par * 1.05 ? "B" : "C";
    // no result screen: the lap pays out in a lump sum and the
    // next lap starts at once from the stage's start, so farming
    // never stops for a sheet. The payoff shows as a popup over
    // the fox; first clears, new seals and new bests get a toast.
    this.sfx("clear");
    this.dirty();
    // online: hand the run to the app for the ranking, and
    // call the rival race while the fox is still at the goal
    const recCopy = this.recording.slice(0, 2500);
    const rival =
      this.rivalGhost && this.rivalGhost.courseId === c.id
        ? this.rivalGhost
        : null;
    this.cb.onCourseClear?.(c.id, t, recCopy);
    const newSeals = seals.filter((x) => x.isNew && x.earned);
    if (unlockedNext) this.toast(unlockedNext);
    else if (newSeals.length)
      this.toast(`${newSeals.map((x) => x.name).join("・")}を手に入れた`);
    else if (isNewBest && prevBest !== null)
      this.toast(`最速を塗り替えた。影狐の走りも速くなった`);
    this.enterCourse(c.id, true);
    this.confetti(this.px + PW / 2, this.py, 70);
    this.popup(
      this.px + PW / 2, this.py - 76,
      `${rank}ランク ${t.toFixed(2)}秒 +${fmtNum(total)}枚${timeBonus > 0 ? `（速さ+${fmtNum(timeBonus)}）` : ""}`,
      "#ffd93b", 30,
    );
    if (rival) {
      const diff = rival.time - t;
      this.popup(
        this.px + PW / 2, this.py - 122,
        diff >= 0
          ? `${rival.name}に${diff.toFixed(2)}秒勝った！`
          : `${rival.name}に${(-diff).toFixed(2)}秒負けた…`,
        diff >= 0 ? "#69f0ae" : "#ce93d8",
        24,
      );
      if (diff >= 0) this.confetti(this.px + PW / 2, this.py - 40, 50);
    }
    this.emitHud();
  }

  private die() {
    this.deaths += 1;
    const feathered = this.reviveCharges > 0;
    if (feathered) {
      this.reviveCharges -= 1;
      this.confetti(this.respawn.x + PW / 2, this.respawn.y, 36);
      this.toast(`星の羽が受け止めた（残り${this.reviveCharges}枚）`);
    } else {
      this.burst(this.px + PW / 2, this.py + PH / 2, "#ff5252", 18, 300);
      this.burst(this.px + PW / 2, this.py + PH / 2, "#ffffff", 10, 220);
    }
    this.sfx("die");
    this.px = this.respawn.x;
    this.py = this.respawn.y;
    this.snapPet();
    this.vx = 0;
    this.vy = 0;
    this.invuln = 0.5;
    this.shake = Math.max(this.shake, 5);
    this.emitHud();
  }

  // ----- workshop blocks: every purchase is a head-butt -----
  private bonk(b: BlockEnt) {
    this.save.stats.bonks += 1;
    if (b.kind === "rebirth") {
      // not a purchase: the altar opens the rebirth panel, where
      // the trade is spelled out and confirmed before anything
      // is given up
      this.buyFx(b, "#ce93d8");
      this.itemPop(b, "rebirth");
      this.sfx("ghost");
      this.cb.onOpenRebirth();
      return;
    }
    if (b.kind === "upgrade") {
      const def = abilityById(b.ref);
      if (this.ownedTech(def.id) && !this.inPractice)
        return this.dull(b, `${def.name}は、もう覚えている。${def.how}`);
      const cost = this.price(def.cost);
      if (this.purse() < cost)
        return this.dull(b, `コインがあと${fmtNum(cost - this.purse())}枚足りない（${def.name}）`);
      this.spend(cost);
      this.save.upgrades[def.id] = 1;
      // taking the stage's technique IS the clear: the
      // stage counts as cleared and teleport opens to it
      if (!this.save.cleared.includes(def.soldAt))
        this.save.cleared.push(def.soldAt);
      if (!this.save.discovered.includes(def.soldAt))
        this.save.discovered.push(def.soldAt);
      if (!this.save.priceSeen.includes(def.soldAt))
        this.save.priceSeen.push(def.soldAt);
      this.buyFx(b, "#ffd93b");
      this.itemPop(b, def.id);
      this.confetti(b.x + BLOCK / 2, b.y, 60);
      this.toast(`${def.name}を覚えた。この階はクリア扱いで、囲いの屋根の上の進むドアが開いた。地図からいつでも戻れる`);
      this.sfx("buy");
      this.dirty();
      this.emitHud();
      return;
    }
    if (b.kind === "perk") {
      const def = perkById(b.ref);
      const lv = this.perk(def.id);
      const cost = this.price(perkCost(def, lv));
      if (this.purse() < cost)
        return this.dull(b, `コインがあと${fmtNum(cost - this.purse())}枚足りない（${def.name}）`);
      this.spend(cost);
      this.save.perks[def.id] = lv + 1;
      this.buyFx(b, "#95e06c");
      this.itemPop(b, def.id);
      this.toast(`${def.name} Lv${lv + 1}。${def.desc}`);
      this.sfx("buy");
      this.dirty();
      this.emitHud();
      return;
    }
    if (b.kind === "unit") {
      const c = courseById(Number(b.ref));
      const lv = this.unitOwned(c.id);
      const cost = this.unitPrice(c.id, lv);
      if (this.purse() < cost)
        return this.dull(b, `コインがあと${fmtNum(cost - this.purse())}枚足りない（報酬の刻印）`);
      this.spend(cost);
      this.save.unit[String(c.id)] = lv + 1;
      this.buyFx(b, "#ffd93b");
      this.itemPop(b, "unit");
      this.toast(
        `${c.short}の刻印 Lv${this.unitLv(c.id)}。クリア報酬は${fmtNum(this.clearBase(c.id))}枚、影狐の持ち帰りは1周${fmtNum(this.ghostPayout(c.id))}枚になった`,
      );
      this.sfx("buy");
      this.dirty();
      this.emitHud();
      return;
    }
    if (b.kind === "ghostspeed") {
      const c = courseById(Number(b.ref));
      const lv = this.ghostSpeedOwned(c.id);
      const cost = this.price(ghostSpeedCost(c.id, lv));
      if (this.purse() < cost)
        return this.dull(b, `コインがあと${fmtNum(cost - this.purse())}枚足りない（影狐の速さ）`);
      this.spend(cost);
      this.save.ghostSpeed[String(c.id)] = lv + 1;
      this.buyFx(b, "#6ee7ff");
      this.itemPop(b, "ghostspeed");
      this.confetti(b.x + BLOCK / 2, b.y, 50);
      this.toast(
        `${c.short}の影狐が速くなった（速さ${fmtMul(this.ghostMul(c.id))}）。1周${fmtLapSec(this.ghostLap(c.id))}秒で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`,
      );
      this.sfx("ghost");
      this.dirty();
      this.emitHud();
      return;
    }
    // shadow fox: called one at a time, always for coins
    const c = courseById(Number(b.ref));
    const owned = this.save.ghosts[String(c.id)] ?? 0;
    const cost = this.ghostCost(c.id);
    if (this.purse() < cost)
      return this.dull(b, `コインがあと${fmtNum(cost - this.purse())}枚足りない（影狐）`);
    this.spend(cost);
    this.save.ghosts[String(c.id)] = owned + 1;
    this.save.stats.summons += 1;
    this.rebuildGhosts();
    this.buyFx(b, "#6ee7ff");
    this.confetti(b.x + BLOCK / 2, b.y, 50);
    this.toast(
      this.save.best[String(c.id)]
        ? `${c.short}の影狐が増えた。最速${fmtLapSec(this.lapTime(c.id))}秒の走りをなぞり、1周${fmtLapSec(this.ghostLap(c.id))}秒で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`
        : `${c.short}の影狐が増えた。目安${c.par}秒の走りで周回し、最速を出すとその走りになる。1周で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`,
    );
    this.sfx("ghost");
    this.dirty();
    this.emitHud();
  }

  // ----- bulk buying: x10 / x100 / as many as affordable -----
  // Repeatable blocks (refinements, stamps, shadow foxes,
  // fox speed) can be bought in a batch from the panel by
  // the speech bubble instead of head-butting a hundred
  // times. The quote is exact: prices are summed one by
  // one at the level each purchase would actually pay,
  // including the deepening discount when the batch itself
  // is 商いの札 / 影狐の呼び声 / 刻印の匠. Nothing is spent
  // until the panel's confirm step calls buyBulk, which
  // re-quotes and refuses if the purse no longer covers it.
  private bulkLevel(b: BlockEnt): number {
    if (b.kind === "perk") return this.perk(b.ref);
    if (b.kind === "unit") return this.unitOwned(Number(b.ref));
    if (b.kind === "ghostspeed") return this.ghostSpeedOwned(Number(b.ref));
    return this.save.ghosts[b.ref] ?? 0;
  }
  private bulkPriceAt(b: BlockEnt, level: number): number {
    // the price of the purchase that takes `level` to
    // level+1, with discount refinements simulated at the
    // level they will have reached inside the batch
    if (b.kind === "perk") {
      const def = perkById(b.ref);
      const merchantLv = def.id === "merchant" ? level : this.perk("merchant");
      return this.price(perkCost(def, level), merchantLv);
    }
    if (b.kind === "unit") return this.unitPrice(Number(b.ref), level);
    if (b.kind === "ghostspeed")
      return this.price(ghostSpeedCost(Number(b.ref), level));
    return this.ghostCost(Number(b.ref), level);
  }
  private bulkQuote(
    b: BlockEnt,
    want: number | null, // null = as many as affordable
  ): BulkOption {
    const start = this.bulkLevel(b);
    const purse = this.purse();
    let count = 0;
    let total = 0;
    const cap = want ?? 1_000_000;
    while (count < cap) {
      const cost = this.bulkPriceAt(b, start + count);
      if (want === null && total + cost > purse) break;
      total = clampCoin(total + cost);
      count += 1;
      if (total >= COIN_CAP && want === null) break;
    }
    return {
      count,
      total,
      next: this.bulkPriceAt(b, start + count),
      affordable: count > 0 && total <= purse,
    };
  }
  private bulkInfo(): BulkInfo | null {
    const b = this.nearBlock;
    if (!b || !this.started || this.activeCourseId || this.inArena ||
        this.inPractice || b.kind === "upgrade" || b.kind === "rebirth")
      return null;
    const key = `${b.kind}:${b.ref}:${this.bulkLevel(b)}`;
    const now = performance.now();
    if (this.bulkCache && this.bulkCache.key === key &&
        now - this.bulkCache.at < 300)
      return { ...this.bulkCache.info, purse: this.purse() };
    const info = this.blockInfo(b);
    const max = this.bulkQuote(b, null);
    const options = [this.bulkQuote(b, 10), this.bulkQuote(b, 100)];
    if (max.count !== 10 && max.count !== 100) options.push(max);
    const out: BulkInfo = {
      kind: b.kind,
      ref: b.ref,
      title: info.title,
      current: b.kind === "unit"
        ? this.unitLv(Number(b.ref)) : this.bulkLevel(b),
      unit: b.kind === "ghost" ? "体" : "Lv",
      purse: this.purse(),
      options,
    };
    this.bulkCache = { key, at: now, info: out };
    return out;
  }
  buyBulk(kind: string, ref: string, count: number): boolean {
    const b = this.nearBlock;
    if (!b || b.kind !== kind || b.ref !== ref ||
        !Number.isInteger(count) || count < 1 || count > 1_000_000 ||
        this.activeCourseId || this.inArena || this.inPractice)
      return false;
    if (b.kind === "upgrade" || b.kind === "rebirth") return false;
    const quote = this.bulkQuote(b, count);
    if (!quote.affordable) {
      this.toast(
        `コインがあと${fmtNum(quote.total - this.purse())}枚足りない（${this.blockInfo(b).label}×${fmtNum(count)}）`,
      );
      this.sfx("error");
      this.emitHud();
      return false;
    }
    this.spend(quote.total);
    const start = this.bulkLevel(b);
    const after = start + count;
    let msg: string;
    if (b.kind === "perk") {
      const def = perkById(b.ref);
      this.save.perks[def.id] = after;
      msg = `${def.name} Lv${fmtNum(start)}→Lv${fmtNum(after)}（合計${fmtNum(quote.total)}枚）。${perkTotalText(def.id, after)}`;
      this.buyFx(b, "#95e06c");
    } else if (b.kind === "unit") {
      const c = courseById(Number(b.ref));
      this.save.unit[String(c.id)] = after;
      msg = `${c.short}の刻印 Lv${fmtNum(start + this.rebirthPerkLv("kokuin"))}→Lv${fmtNum(this.unitLv(c.id))}（合計${fmtNum(quote.total)}枚）。クリア報酬は${fmtNum(this.clearBase(c.id))}枚、影狐の持ち帰りは1周${fmtNum(this.ghostPayout(c.id))}枚になった`;
      this.buyFx(b, "#ffd93b");
    } else if (b.kind === "ghostspeed") {
      const c = courseById(Number(b.ref));
      this.save.ghostSpeed[String(c.id)] = after;
      msg = `${c.short}の影狐の速さ Lv${fmtNum(start)}→Lv${fmtNum(after)}（合計${fmtNum(quote.total)}枚・速さ${fmtMul(this.ghostMul(c.id))}）。1周${fmtLapSec(this.ghostLap(c.id))}秒で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`;
      this.buyFx(b, "#6ee7ff");
    } else {
      const c = courseById(Number(b.ref));
      this.save.ghosts[String(c.id)] = after;
      this.save.stats.summons += count;
      this.rebuildGhosts();
      msg = `${c.short}の影狐が${fmtNum(count)}体増えて${fmtNum(after)}体（合計${fmtNum(quote.total)}枚）。` +
        (this.save.best[String(c.id)]
          ? `最速${fmtLapSec(this.lapTime(c.id))}秒の走りをなぞり、1周${fmtLapSec(this.ghostLap(c.id))}秒で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`
          : `目安${c.par}秒の走りで周回し、1周で${fmtNum(this.ghostPayout(c.id))}枚持ち帰る`);
      this.buyFx(b, "#6ee7ff");
    }
    this.confetti(b.x + BLOCK / 2, b.y, Math.min(90, 40 + count));
    this.itemPop(b, this.blockInfo(b).face);
    this.toast(msg);
    this.sfx("buy");
    this.dirty();
    this.emitHud();
    return true;
  }

  private dull(b: BlockEnt, msg: string) {
    b.shake = 0.25;
    // holding ↑ bounces into the block again and again; the
    // refusal sound keeps the toast's pace instead of buzzing
    // on every bounce
    if (this.time >= this.toastCd) this.sfx("error");
    this.toast(msg);
    this.emitHud();
  }

  private buyFx(b: BlockEnt, color: string) {
    b.bounce = 0.32;
    this.burst(b.x + BLOCK / 2, b.y + 4, color, 18, 240);
    this.shake = Math.max(this.shake, 2.5);
  }

  private itemPop(b: BlockEnt, icon: string) {
    this.spawn({
      x: b.x + BLOCK / 2, y: b.y - 8, vx: 0, vy: -150, life: 0.9, max: 0.9,
      color: "#fff3c4", size: 34, grav: -60, icon,
    });
  }

  // ----- fx helpers -----
  // start an action flourish (and the pet's own reaction to it:
  // the chick startles, the cat pounces, the dragon loops...)
  private triggerMotion(kind: MotionKind) {
    this.motionKind = kind;
    this.motionT = 0;
    this.petReactKind = kind;
    this.petReactT = 0;
    const cx = this.px + PW / 2;
    const cy = this.py + PH / 2;
    // the skin's tier and signature: dearer characters
    // kick off more light, in their own shape and colour
    const tier = skinTier(skinById(this.save.skin));
    const [flairShape, flairColor] = skinFlairOf(this.save.skin);
    const rich = this.fxLevel >= 2;
    if (kind === "jump" && tier >= 2 && this.fxLevel >= 1) {
      this.spawn({
        x: cx, y: this.py + PH - 3, vx: 0, vy: 18, life: 0.34, max: 0.34,
        color: flairColor, size: 5 + tier, grav: 0, shape: "ring",
      });
      if (rich)
        for (let i = 0; i < tier; i++)
          this.spawn({
            x: cx + (i - tier / 2) * 9, y: this.py + PH - 2,
            vx: (i - tier / 2) * 26, vy: 30, life: 0.42, max: 0.42,
            color: flairColor, size: 5.5, grav: 60,
            shape: flairShape, rot: i,
          });
    } else if (kind === "double") {
      // a ring kicked off the air, doubled from 絢爛 up
      this.spawn({
        x: cx, y: this.py + PH - 4, vx: 0, vy: 26, life: 0.4, max: 0.4,
        color: tier >= 2 ? flairColor : "#ffe082",
        size: 8 + tier * 1.6, grav: 0, shape: "ring",
      });
      if (tier >= 3 && this.fxLevel >= 1)
        this.spawn({
          x: cx, y: this.py + PH - 10, vx: 0, vy: 34, life: 0.5, max: 0.5,
          color: flairColor, size: 5 + tier, grav: 0, shape: "ring",
        });
      if (rich && tier >= 2)
        for (let i = 0; i < 3 + tier; i++) {
          const a = (i / (3 + tier)) * Math.PI * 2;
          this.spawn({
            x: cx, y: cy, vx: Math.cos(a) * 150,
            vy: Math.sin(a) * 150 - 40, life: 0.46, max: 0.46,
            color: flairColor, size: 5.5, grav: 160,
            shape: flairShape, rot: a,
          });
        }
    } else if (kind === "triple") {
      this.spawn({
        x: cx, y: this.py + PH - 4, vx: 0, vy: 20, life: 0.5, max: 0.5,
        color: tier >= 2 ? flairColor : "#b39ddb",
        size: 10 + tier * 1.8, grav: 0, shape: "ring",
      });
      const stars = 8 + (rich ? tier * 3 : tier);
      for (let i = 0; i < stars; i++) {
        const a = (i / stars) * Math.PI * 2;
        this.spawn({
          x: cx, y: cy, vx: Math.cos(a) * (190 + tier * 22),
          vy: Math.sin(a) * (190 + tier * 22) - 60,
          life: 0.5, max: 0.5,
          color: i % 2 ? "#ffd93b" : flairColor,
          size: 5 + tier * 0.5, grav: 240,
          shape: tier >= 2 ? flairShape : "star", rot: a,
        });
      }
      if (tier >= 5 && rich)
        this.spawn({
          x: cx, y: cy - 8, vx: 0, vy: -26, life: 0.62, max: 0.62,
          color: "#ffd93b", size: 16, grav: 0, shape: "ring",
        });
    } else if (kind === "dash") {
      const lines = 7 + (rich ? tier * 2 : 0);
      for (let i = 0; i < lines; i++)
        this.spawn({
          x: cx - this.facing * (10 + i * 9),
          y: this.py + 8 + Math.random() * (PH - 14),
          vx: -this.facing * (260 + Math.random() * 160 + tier * 30),
          vy: 0, life: 0.28, max: 0.28,
          color: tier >= 2 && i % 3 === 0 ? flairColor : "#bdefff",
          size: 16 + Math.random() * 18 + tier * 3,
          grav: 0, shape: "line",
        });
      if (rich && tier >= 3)
        for (let i = 0; i < tier; i++)
          this.spawn({
            x: cx - this.facing * 14, y: cy + (i - tier / 2) * 9,
            vx: -this.facing * 210, vy: (i - tier / 2) * 22,
            life: 0.4, max: 0.4, color: flairColor, size: 6,
            grav: 0, shape: flairShape, rot: i * 1.3,
          });
    } else if (kind === "wallkick") {
      const sparks = 9 + (rich ? tier * 3 : 0);
      for (let i = 0; i < sparks; i++)
        this.spawn({
          x: cx + this.wallDir * PW * 0.5,
          y: cy + (Math.random() - 0.5) * 26,
          vx: -this.wallDir * (60 + Math.random() * 190 + tier * 24),
          vy: 40 + Math.random() * 190,
          life: 0.4, max: 0.4,
          color: i % 3 === 0 && tier >= 2 ? flairColor
            : i % 2 ? "#ffe082" : "#ffffff",
          size: 3.4 + tier * 0.4, grav: 520, shape: "spark",
        });
      if (tier >= 4 && this.fxLevel >= 1)
        this.spawn({
          x: cx + this.wallDir * PW * 0.5, y: cy,
          vx: -this.wallDir * 60, vy: 0, life: 0.36, max: 0.36,
          color: flairColor, size: 9 + tier, grav: 0, shape: "ring",
        });
    } else if (kind === "land") {
      for (const dir of [-1, 1])
        for (let i = 0; i < 4 + (rich ? tier : 0); i++)
          this.spawn({
            x: cx + dir * 10, y: this.py + PH - 3,
            vx: dir * (90 + i * 55), vy: -18 - i * 9,
            life: 0.42, max: 0.42, color: "#ffffff",
            size: 4.5 + i, grav: -30, shape: "dust",
          });
      if (tier >= 3 && this.fxLevel >= 1) {
        // 着地の決め: a ring and signature sparkles settle
        // around the pose
        this.spawn({
          x: cx, y: this.py + PH - 2, vx: 0, vy: 6,
          life: 0.44, max: 0.44, color: flairColor,
          size: 10 + tier * 2, grav: 0, shape: "ring",
        });
        if (rich)
          for (let i = 0; i < 2 + tier; i++) {
            const a = Math.PI + (i / (1 + tier)) * Math.PI;
            this.spawn({
              x: cx + Math.cos(a) * 22, y: this.py + PH - 8,
              vx: Math.cos(a) * 70, vy: -66 - tier * 8,
              life: 0.52, max: 0.52, color: flairColor, size: 6,
              grav: 190, shape: flairShape, rot: a,
            });
          }
      }
    }
  }

  private currentPose(): Pose {
    if (this.dashTime > 0) return "dash";
    const flourish = this.motionT < MOTION_DUR[this.motionKind];
    if (flourish && (this.motionKind === "double" || this.motionKind === "triple"))
      return this.motionKind;
    if (flourish && this.motionKind === "wallkick" && !this.grounded)
      return "wallkick";
    if (this.gliding && !this.grounded) return "glide";
    if (!this.grounded) {
      if (
        this.has("wallkick") && this.wallDir !== 0 && this.vy > 120 &&
        (this.input.left || this.input.right)
      )
        return "wallslide";
      return this.vy < -60 ? "jump" : "fall";
    }
    if (this.crouching) return "crouch";
    if (flourish && this.motionKind === "land") return "land";
    const move = this.countingDown()
      ? 0
      : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (move !== 0 && Math.sign(this.vx) === -move && Math.abs(this.vx) > 150)
      return "skid";
    return Math.abs(this.vx) > 30 ? "run" : "idle";
  }

  private burst(x: number, y: number, color: string, n: number, power: number) {
    n = Math.max(2, Math.ceil(n * 0.5 * this.particleMul()));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = power * (0.3 + Math.random() * 0.7);
      this.spawn({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80,
        life: 0.45 + Math.random() * 0.4, max: 0.85, color,
        size: 3 + Math.random() * 4, grav: 700,
      });
    }
  }

  private confetti(x: number, y: number, n: number) {
    const colors = ["#ffd93b", "#ff6b9d", "#6ee7ff", "#95e06c", "#ffa94d"];
    n = Math.max(4, Math.ceil(n * 0.5 * this.particleMul()));
    for (let i = 0; i < n; i++) {
      this.spawn({
        x, y, vx: (Math.random() - 0.5) * 560, vy: -Math.random() * 520 - 120,
        life: 0.9 + Math.random() * 0.9, max: 1.8,
        color: colors[i % colors.length] as string,
        size: 4 + Math.random() * 5, grav: 620,
      });
    }
  }

  private popup(
    x: number, y: number, text: string, color: string, size = 20, key?: string,
  ) {
    // hundreds of shadow foxes complete laps constantly;
    // their payout popup replaces itself instead of
    // stacking into an unreadable column of giant numbers
    // clipped at the screen edge
    if (key) {
      const old = this.popups.find((q) => q.key === key);
      if (old) {
        old.x = x; old.y = y; old.text = text; old.life = 1.1;
        return;
      }
    }
    this.popups.push({ x, y, text, color, life: 1.1, size, key });
    if (this.popups.length > 6) this.popups.splice(0, this.popups.length - 6);
  }

  // ----- sound -----
  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol = 0.12, delay = 0) {
    if (!this.audio || this.save.muted) return;
    const t0 = this.audio.currentTime + delay;
    const osc = this.audio.createOscillator();
    const gain = this.audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private sfx(name: string) {
    switch (name) {
      case "jump": this.tone(320, 640, 0.14, "square", 0.06); break;
      case "djump": this.tone(520, 980, 0.14, "square", 0.06); break;
      case "buy":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.14, "triangle", 0.12, i * 0.07));
        break;
      case "error": this.tone(150, 110, 0.16, "sawtooth", 0.07); break;
      case "dash": this.tone(760, 240, 0.16, "sawtooth", 0.05); break;
      case "flare": this.tone(340, 980, 0.3, "sine", 0.055); break;
      case "die": this.tone(520, 140, 0.32, "triangle", 0.1); break;
      case "start":
        [440, 554, 659].forEach((f, i) => this.tone(f, f, 0.12, "triangle", 0.1, i * 0.08));
        break;
      case "clear":
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
          this.tone(f, f, 0.2, "triangle", 0.13, i * 0.11));
        break;
      case "ghost":
        [392, 523, 659, 880].forEach((f, i) => this.tone(f, f * 1.01, 0.3, "sine", 0.11, i * 0.09));
        break;
      case "payout": this.tone(1568, 1568, 0.12, "sine", 0.05); break;
      case "shoot": this.tone(880, 220, 0.09, "square", 0.05); break;
      case "swing": this.tone(1400, 320, 0.13, "sawtooth", 0.035); break;
      case "shootFar": this.tone(660, 240, 0.07, "square", 0.018); break;
      case "hurt": this.tone(220, 90, 0.14, "sawtooth", 0.08); break;
      case "hitmark": this.tone(1760, 1760, 0.05, "sine", 0.06); break;
      case "rebirth":
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) =>
          this.tone(f, f * 1.01, 0.34, "sine", 0.12, i * 0.1));
        break;
    }
  }

  // ----- update -----
  private update(dt: number) {
    if (this.hallAt > 0 && this.time >= this.hallAt) this.flyToHall();
    if (this.paused) return; // time itself freezes in the pause menu
    this.time += dt;
    // my victim respawns now: I re-place on the mirror
    // side of their respawn pair at the same moment
    if (this.relocateAt > 0 && this.time >= this.relocateAt) {
      this.relocateAt = 0;
      if (this.inArena && this.onlineMode() && !this.matchOver &&
          !this.pvpDead()) {
        this.placeInArena(
          arenaPairPoint(this.relocatePair, this.relocateSide));
        this.burst(this.px + PW / 2, this.py + PH / 2,
          "#b39ddb", 16, 200);
        this.toast("相手の復活に合わせて反対側へ移ったよ");
      }
      this.lastKoTargetId = "";
    }
    this.toastCd = Math.max(0, this.toastCd - dt);
    this.emoteT += dt;
    if (this.emoteActive && this.started) {
      // moving, jumping or attacking ends the routine —
      // the fox dances until its player says otherwise
      if (
        this.emoteT > 0.25 &&
        (this.input.left || this.input.right || this.jumpPressed ||
          this.dashPressed || this.input.attack)
      ) {
        this.emoteT = this.emoteDur;
      } else {
        const def = emoteFor(this.save.skin, this.save.pet);
        const frame = this.emoteFrame();
        if (frame) {
          // a burst and a note on each new figure: the four
          // figures land as four beats, pitched by the pair
          if (frame.segment !== this.emoteSeg) {
            this.emoteSeg = frame.segment;
            const base = 523 * Math.pow(2, (def.seed % 12) / 12);
            const steps = [1, 1.25, 1.5, 2];
            const f = base * (steps[frame.segment] as number);
            this.tone(f, f, 0.18, "sine", 0.09);
            const tier = skinTier(skinById(this.save.skin));
            const finale = frame.segment === 3;
            const n = (this.perf ? 3 : this.light ? 5 : 9) +
              (this.fxLevel >= 2 ? tier * 2 + (finale ? tier * 2 : 0) : 0);
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2 + frame.figure;
              const power = 95 + (finale ? 40 + tier * 16 : tier * 7);
              this.spawn({
                x: this.px + PW / 2 + this.facing * frame.player.dx,
                y: this.py + PH / 2 + frame.player.dy,
                vx: Math.cos(a) * power, vy: Math.sin(a) * power - 30,
                life: 0.55, max: 0.55, color: def.fxColor,
                size: this.perf ? 11 : 7.5 + tier * 0.5, grav: -30,
                shape: def.fxShape, rot: a,
              });
            }
            if (finale && tier >= 3 && this.fxLevel >= 1)
              this.spawn({
                x: this.px + PW / 2 + this.facing * frame.player.dx,
                y: this.py + PH - 4, vx: 0, vy: 8,
                life: 0.55, max: 0.55, color: def.fxColor,
                size: 12 + tier * 3, grav: 0, shape: "ring",
              });
          }
          // a trail of the character's sparkles along the
          // path the body actually travels; パフォーマンス
          // keeps a few, large and plain
          this.emoteFxAcc += dt;
          const tier = skinTier(skinById(this.save.skin));
          const interval = this.perf ? 0.3 : this.light ? 0.16
            : (this.save.quality === "pretty" ? 0.04 : 0.07) *
              (1 - tier * 0.09);
          while (this.emoteFxAcc >= interval) {
            this.emoteFxAcc -= interval;
            this.spawn({
              x: this.px + PW / 2 + this.facing * frame.player.dx,
              y: this.py + PH / 2 + frame.player.dy + 14,
              vx: -this.facing * frame.player.dx * 0.6,
              vy: 26, life: 0.8, max: 0.8, color: def.fxColor,
              size: this.perf ? 11 : 7, grav: -42,
              shape: def.fxShape, rot: this.emoteT * 3,
            });
            if (frame.pet.visible && !this.light) {
              this.spawn({
                x: this.petX + PW / 2, y: this.petY + PH / 2 + 10,
                vx: 0, vy: 20, life: 0.7, max: 0.7,
                color: "#ffd93b", size: this.perf ? 10 : 6,
                grav: -36, shape: "sparkle", rot: 0,
              });
            }
          }
        }
      }
    }
    // しゃがみとなれ合い: ↓ held on solid ground crouches
    // (a fresh ↓ press on a one-way shelf still drops
    // through it, handled in step); keeping it held deepens
    // the bond stages. Crawling, jumping, dashing or
    // emoting ends it; attacking only resets the clock, so
    // a crouched shot in the arena stays crouched.
    {
      const moveIn = (this.input.right ? 1 : 0) -
        (this.input.left ? 1 : 0);
      const wantCrouch = this.started && this.state === "play" &&
        this.input.down && this.grounded && !this.countingDown() &&
        !this.pvpDead() && !this.spectating && this.dashTime <= 0 &&
        !this.emoteActive &&
        !(this.downPressed && this.standingOneWay);
      if (wantCrouch) {
        if (!this.crouching) {
          this.crouching = true;
          this.crouchT = 0;
          this.bondStage = 0;
          this.emitHud();
        }
        if (moveIn !== 0 || this.input.attack) {
          this.crouchT = 0;
          if (this.bondStage !== 0) {
            this.bondStage = 0;
            this.emitHud();
          }
        } else {
          const before = this.bondStage;
          this.crouchT += dt;
          this.bondStage = bondStageAt(this.crouchT);
          if (this.bondStage !== before) {
            // no words while crouching or bonding: the
            // stage change speaks in sparkles and a tone —
            // gold, and the character's own colour and
            // shape the dearer the skin
            const tier = skinTier(skinById(this.save.skin));
            const [flairShape, flairColor] = skinFlairOf(this.save.skin);
            const count = 5 + this.bondStage * 2 +
              (this.fxLevel >= 2 ? tier * 2 : 0);
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2;
              this.spawn({
                x: this.px + PW / 2 + Math.cos(a) * 20,
                y: this.py - 8 + Math.sin(a) * 10,
                vx: Math.cos(a) * 34, vy: -46 - Math.abs(Math.sin(a)) * 30,
                life: 0.95, max: 0.95,
                color: tier >= 2 && i % 2 ? flairColor : "#ffd93b",
                size: this.perf ? 11 : 7 + tier * 0.4, grav: -26,
                shape: tier >= 2 && i % 2 ? flairShape : "sparkle",
                rot: a,
              });
            }
            if (this.bondStage >= 4 && tier >= 3 && this.fxLevel >= 1)
              this.spawn({
                x: this.px + PW / 2, y: this.py + PH - 2,
                vx: 0, vy: 6, life: 0.6, max: 0.6,
                color: flairColor, size: 13 + tier * 2.4,
                grav: 0, shape: "ring",
              });
            this.tone(880 + this.bondStage * 110, 880, 0.16,
              "sine", 0.05);
            this.emitHud();
          }
          // a slow drift of sparkles while the pair settles
          this.bondFxAcc += dt;
          if (this.bondStage >= 1 && this.bondFxAcc > 0.5 &&
              !this.light) {
            this.bondFxAcc = 0;
            this.spawn({
              x: this.px + PW / 2 + this.facing * 22,
              y: this.py + 6, vx: this.facing * 12, vy: -34,
              life: 1.1, max: 1.1, color: "#ffe082",
              size: this.perf ? 10 : 6.5, grav: -18,
              shape: "sparkle", rot: 0,
            });
          }
        }
      } else if (this.crouching) {
        this.crouching = false;
        this.crouchT = 0;
        this.bondStage = 0;
        this.emitHud();
      }
    }
    // keyboard aim: , and . (Q too) swing the reticle
    if ((this.inArena || this.inPractice) && !this.spectating) {
      const rot =
        (this.keysDown.has(".") ? 1 : 0) -
        (this.keysDown.has(",") || this.keysDown.has("q") ? 1 : 0);
      if (rot !== 0) this.aimAngle += rot * 2.7 * dt;
    }
    this.updateDuelWait();
    const doorNow = this.started && !this.inArena
      ? this.findNearDoor()
      : null;
    if (doorNow !== this.nearDoor) {
      this.nearDoor = doorNow;
      this.emitHud();
    }
    this.updateFx(dt);
    // bubble pop-in animation follows the nearest workshop block
    const near = this.nearestBlock();
    this.nearBlock = near;
    const key = near ? `${near.kind}:${near.ref}:${near.floorY}` : "";
    if (key !== this.bubbleKey) {
      this.bubbleKey = key;
      this.bubbleT = 0;
      this.emitHud(); // the bulk-buy panel follows the nearest block
    } else {
      this.bubbleT = Math.min(1, this.bubbleT + dt * 7);
    }
    this.updateProjectiles(dt);
    if (this.started && dt > 0) this.updateBots(dt);
    if (this.state === "play" && this.started && dt > 0 && !this.pvpDead() && !this.spectating) {
      // fixed-size physics substeps so movement feels identical at
      // any display refresh rate; 軽量 halves the substep rate (the
      // jump velocity is compensated in the getter, so jump height
      // — and every technique gate — stays exactly where it was)
      // きれいMAX always integrates at 120Hz (gaming-PC mode);
      // only the light modes halve the substep rate
      if (this.save.quality === "pretty") this.physics60 = false;
      const steps = Math.max(
        1,
        Math.ceil(dt / (this.light || this.perf || this.physics60 ? 1 / 60 : 1 / 120)),
      );
      const sub = dt / steps;
      this.physDt = sub;
      for (let i = 0; i < steps && this.state === "play"; i++) {
        this.step(sub);
        this.jumpPressed = false;
        this.dashPressed = false;
        this.downPressed = false;
      }
      if (this.activeCourseId) {
        this.timer += dt;
        this.recAcc += dt;
        if (this.recAcc >= 0.08) {
          this.recAcc = 0;
          this.recording.push([Math.round(this.px), Math.round(this.py), this.facing]);
        }
      }
      // Discovery is arrival, never altitude: only standing
      // on a floor's own ground (or arriving by door / TP,
      // see moveTo) names and discovers the area. Jumping
      // high over a goal bridge or a roof used to "discover"
      // the floor above without the technique that guards
      // it — the district is sticky until the fox actually
      // stands somewhere new.
      if (this.grounded && !this.inArena) {
        const feet = this.py + PH;
        const floors: [number, number, string][] = [
          ...COURSES.map((c): [number, number, string] => [c.id, c.floorY, c.name]),
          [8, TOP_Y, "頂上"],
          [7, HIDDEN_Y, HIDDEN_COURSE.name],
        ];
        for (const [id, floorY, name] of floors) {
          if (Math.abs(feet - floorY) > 70) continue;
          if (id !== this.districtId) {
            this.district = name;
            this.districtId = id;
            if (!this.discoverArea(id)) {
              this.banner = name;
              this.bannerUntil = this.time + 1.8;
            }
            this.emitHud();
          }
          break;
        }
      }
    }
    if (
      this.save.quality === "pretty" && this.started &&
      this.state === "play" && !this.emoteActive
    ) {
      // きれいMAX motion dressing, silhouettes untouched:
      // action-shaped trails — dash streaks, glide feather
      // streams from both wing tips, run dust, wall-slide
      // sparks, a slow idle shimmer, and the pet's own
      // sparkle wake when it hurries to keep up
      const moving = Math.abs(this.vx) > 120 || !this.grounded;
      const def = emoteFor(this.save.skin, this.save.pet);
      if (moving) {
        this.prettyTrailAcc += dt;
        const interval = this.dashTime > 0 ? 0.03
          : this.gliding ? 0.045 : 0.075;
        while (this.prettyTrailAcc >= interval) {
          this.prettyTrailAcc -= interval;
          this.spawn({
            x: this.px + PW / 2 - this.facing * 14,
            y: this.py + PH - 6 + (this.grounded ? 0 : -10),
            vx: -this.vx * 0.22, vy: this.grounded ? -24 : 18,
            life: 0.55, max: 0.55, color: def.fxColor,
            size: this.dashTime > 0 ? 7.5 : 5.5, grav: -26,
            shape: def.fxShape, rot: this.time * 4,
          });
          if (this.gliding) {
            for (const side of [-1, 1])
              this.spawn({
                x: this.px + PW / 2 + side * 30,
                y: this.py + 16,
                vx: -this.vx * 0.4, vy: 42,
                life: 0.7, max: 0.7, color: "#ffffff",
                size: 6, grav: -34, shape: "feather",
                rot: this.time * 3 + side,
              });
          }
          if (this.grounded && Math.abs(this.vx) > 320)
            this.spawn({
              x: this.px + PW / 2 - this.facing * 16,
              y: this.py + PH - 2,
              vx: -this.vx * 0.3, vy: -30,
              life: 0.4, max: 0.4, color: "rgba(232,221,196,0.8)",
              size: 5, grav: -12, shape: "dust", rot: 0,
            });
          if (this.save.pet !== "none" && this.petSpeed > 260)
            this.spawn({
              x: this.petX + PW / 2, y: this.petY + PH / 2 + 12,
              vx: 0, vy: 16, life: 0.6, max: 0.6,
              color: "#ffd93b", size: 5, grav: -30,
              shape: "sparkle", rot: 0,
            });
        }
      } else {
        this.prettyTrailAcc = 0;
        if (Math.random() < dt * 0.7)
          this.spawn({
            x: this.px + PW / 2 + (Math.random() - 0.5) * 56,
            y: this.py - 6 - Math.random() * 26,
            vx: 0, vy: -16, life: 0.9, max: 0.9,
            color: def.fxColor, size: 5, grav: -14,
            shape: def.fxShape, rot: this.time * 2,
          });
      }
    }
    this.updatePetAndTrail(dt);
    this.jumpPressed = false;
    this.dashPressed = false;
    this.downPressed = false;
    this.hudAcc += dt;
    if (this.hudAcc > (this.light ? (this.activeCourseId ? 0.2 : 0.45)
      : this.save.quality === "pretty" && !this.activeCourseId ? 0.22
      : this.activeCourseId ? 0.15 : 0.2)) {
      this.hudAcc = 0;
      this.emitHud();
    }
  }

  // Each pet follows with its own gait: the chick flutter-hops,
  // the rabbit bounds in big arcs, the cat gallops, the dragon
  // hovers in a figure-eight, the whale swims a slow sine and
  // the golden bird soars in banking circles. Spring stiffness,
  // follow distance, bob, tilt and squash all differ per pet,
  // and each reacts to the fox's actions in its own way (see
  // drawPet). The trail effect sheds its shapes alongside.
  private updatePetAndTrail(dt: number) {
    if ((!this.perf || this.emoteActive || this.crouching) &&
        this.save.pet !== "none") {
      const id = this.save.pet;
      const playerSpeed = Math.hypot(this.vx, this.vy);
      this.petSpeed += (playerSpeed - this.petSpeed) * Math.min(1, dt * 6);
      const spd = this.petSpeed;
      const rate =
        id === "hiyoko" ? 9 + spd * 0.022
        : id === "yukiusagi" ? 5.2 + spd * 0.014
        : id === "koneko" ? 7.5 + spd * 0.02
        : id === "dragon" ? 3.4 + spd * 0.008
        : id === "kujira" ? 2.2 + spd * 0.005
        : id === "mimizuku" ? 3.0 + spd * 0.007
        : id === "kurage" ? 2.0 + spd * 0.004
        : id === "kame" ? 2.4 + spd * 0.006
        : 2.8 + spd * 0.007; // kintori
      this.petPhase += dt * rate;
      const ph = this.petPhase;
      let behind = 54;
      let bobY = 0;
      let spring = 7;
      if (id === "hiyoko") {
        behind = 46; spring = 9.5;
        bobY = -Math.abs(Math.sin(ph)) * 13;
        this.petTilt = Math.sin(ph * 2) * 0.07 * this.petFacing;
        this.petSquash = Math.cos(ph * 2) * 0.45;
      } else if (id === "yukiusagi") {
        behind = 58; spring = 6.2;
        bobY = -Math.abs(Math.sin(ph)) * 27;
        this.petTilt = Math.cos(ph) * 0.16 * this.petFacing;
        this.petSquash = -Math.sin(ph * 2) * 0.65;
      } else if (id === "koneko") {
        behind = 52; spring = 8.5;
        bobY = -Math.abs(Math.sin(ph)) * 10;
        this.petTilt = Math.sin(ph * 2) * 0.14 * this.petFacing;
        this.petSquash = -Math.abs(Math.cos(ph)) * 0.55;
      } else if (id === "dragon") {
        behind = 56 + Math.sin(ph * 0.5) * 17; spring = 5;
        bobY = Math.sin(ph) * 11 - 12;
        this.petTilt = Math.cos(ph) * 0.2 * this.petFacing;
        this.petSquash = Math.sin(ph * 2) * 0.18;
      } else if (id === "kujira") {
        behind = 66; spring = 3.4;
        bobY = Math.sin(ph) * 15 - 8;
        this.petTilt = Math.cos(ph) * 0.3 * this.petFacing;
        this.petSquash = Math.sin(ph) * 0.22;
      } else if (id === "mimizuku") {
        behind = 56; spring = 4.8;
        bobY = Math.sin(ph) * 13 - 20;
        this.petTilt = Math.cos(ph) * 0.22 * this.petFacing;
        this.petSquash = Math.sin(ph * 2) * 0.12;
      } else if (id === "kurage") {
        behind = 60; spring = 3.0;
        bobY = Math.sin(ph * 1.6) * 12 - 22;
        this.petTilt = Math.sin(ph) * 0.1 * this.petFacing;
        this.petSquash = Math.sin(ph * 3.2) * 0.3;
      } else if (id === "kame") {
        behind = 62; spring = 3.8;
        bobY = -Math.abs(Math.sin(ph)) * 5;
        this.petTilt = Math.sin(ph * 2) * 0.06 * this.petFacing;
        this.petSquash = Math.cos(ph * 2) * 0.15;
      } else {
        behind = 58 + Math.sin(ph * 0.7) * 23; spring = 4.6;
        bobY = Math.sin(ph) * 17 - 16;
        this.petTilt = Math.cos(ph) * 0.36 * this.petFacing;
        this.petSquash = Math.sin(ph * 2) * 0.15;
      }
      let tx = this.px - this.facing * behind;
      let ty = this.py - 14 + bobY;
      const bframe = this.bondFrame();
      if (bframe && bframe.pet.visible && !this.emoteActive) {
        // the pet settles where the bond choreography puts
        // it, gliding in rather than popping there
        const q = bframe.pet;
        const toX = this.px + this.facing * q.dx;
        const toY = this.py + q.dy;
        const k2 = 1 - Math.exp(-dt * 4.5);
        this.petX += (toX - this.petX) * k2;
        this.petY += (toY - this.petY) * k2;
        this.petFacing = (this.facing * q.facing) as 1 | -1;
        this.petTilt = q.rot * this.facing;
        this.petSquash = Math.max(-1.4,
          Math.min(1.4, (1 - q.sy) / 0.16));
        this.petEmoteScale = { sx: q.sx, sy: q.sy };
      }
      const eframe = this.emoteFrame();
      if (eframe && eframe.pet.visible) {
        // the pet dances its formation around the fox,
        // placed straight from the choreography (a spring
        // would smear the figure-eight, the orbit and the
        // loop-de-loop into the same wobble). It glides in
        // from where it stood over the first beat.
        const q = eframe.pet;
        const blend = Math.min(1, this.emoteT / 0.45);
        const ease = blend * blend * (3 - 2 * blend);
        const fromX = this.px + this.facing * this.emotePetFrom.dx;
        const fromY = this.py + this.emotePetFrom.dy;
        const toX = this.px + this.facing * q.dx;
        const toY = this.py + q.dy;
        this.petX = fromX + (toX - fromX) * ease;
        this.petY = fromY + (toY - fromY) * ease;
        this.petFacing = (this.facing * q.facing) as 1 | -1;
        this.petTilt = q.rot * this.facing;
        this.petSquash = Math.max(-1.4, Math.min(1.4, (1 - q.sy) / 0.16));
        this.petEmoteScale = { sx: q.sx, sy: q.sy };
      } else if (bframe && bframe.pet.visible) {
        // placed by the bond choreography above
      } else {
        this.petEmoteScale = { sx: 1, sy: 1 };
        const dx = tx - this.petX;
        const dy = ty - this.petY;
        if (Math.abs(dx) > 420 || Math.abs(dy) > 420) {
          this.snapPet();
        } else {
          const k = 1 - Math.exp(-dt * spring);
          this.petX += dx * k;
          this.petY += dy * k;
          if (Math.abs(dx) > 6) this.petFacing = dx > 0 ? 1 : -1;
        }
      }
      // signature particles while moving fast or reacting
      this.petFxAcc += dt;
      const reacting = this.petReactT < 0.55;
      if (
        !this.perf && this.petFxAcc > 0.13 &&
        (spd > 170 || reacting) && this.started
      ) {
        this.petFxAcc = 0;
        const px2 = this.petX + PW / 2;
        const py2 = this.petY + PH / 2;
        const sig: Record<string, [string, string]> = {
          hiyoko: ["#fff3c4", "feather"],
          yukiusagi: ["#ffffff", "dust"],
          koneko: ["#ffe0b2", "dust"],
          dragon: ["#ffab40", "spark"],
          kujira: ["#81d4fa", "dust"],
          kintori: ["#ffd93b", "star"],
          mimizuku: ["#d7ccc8", "feather"],
          kurage: ["#b39ddb", "dust"],
          kame: ["#a5d6a7", "dust"],
        };
        const [color, shape] = sig[id] ?? ["#ffffff", "dust"];
        this.spawn({
          x: px2 - this.petFacing * 12, y: py2 + 8,
          vx: -this.petFacing * 50, vy: id === "dragon" ? 30 : -16,
          life: 0.5, max: 0.5, color, size: shape === "star" ? 5 : 4.5,
          grav: shape === "feather" ? -50 : 60, shape,
          rot: Math.random() * 3,
        });
      }
    }
    const fx = EFFECT_SHAPES[this.save.effect];
    if (!fx || !this.started || this.state !== "play") return;
    const moving = Math.abs(this.vx) > 60 || Math.abs(this.vy) > 160;
    if (!moving) return;
    this.trailAcc += dt;
    const interval = this.light || this.perf ? 0.14 : 0.034;
    while (this.trailAcc >= interval) {
      this.trailAcc -= interval;
      this.trailIdx += 1;
      this.spawn({
        x: this.px + PW / 2 - this.facing * 14 + (Math.random() - 0.5) * 10,
        y: this.py + PH - 8 + (Math.random() - 0.5) * 16,
        vx: -this.vx * 0.12 + (Math.random() - 0.5) * 30,
        vy: -this.vy * 0.05 - 24 + (Math.random() - 0.5) * 30,
        life: 0.55, max: 0.55,
        color: fx.colors[this.trailIdx % fx.colors.length] as string,
        size: 4.6, grav: this.save.effect === "sakura" ? 130 : -46,
        shape: fx.shape, rot: Math.random() * Math.PI * 2,
      });
    }
  }

  // Shadow-fox income on a real clock. Every fox on a stage laps
  // in ghostLap seconds, so the stage earns
  // count × payout / ghostLap coins per real second — exactly the
  // 枚/分 the HUD and bubbles write. Coins land whole as they
  // accrue (the fraction banks), so the purse ticks up steadily
  // instead of waiting for a whole lap, and lag, the title
  // screen, pause and settings never slow it: this is called
  // every animation frame with the frame's real timestamp, not
  // the capped physics dt. A long gap (tab hidden, device asleep)
  // is away-time and pays the offline 75% rate past the first
  // two seconds, same as reopening the game.
  private ghostClock = 0; // performance.now() of the last tick
  private ghostHudAcc = 0;
  // Shadow-fox coins are settled by the server (accrueGhosts):
  // it integrates the rate over real elapsed time and writes the
  // result into the stored save, so the device neither counts
  // nor autosaves the drip. Locally the same rate only fills
  // ghostPending, a display interpolation so the purse still
  // ticks up coin by coin at exactly the written 枚/分; each
  // server settlement folds the confirmed amount into the purse
  // and drains the interpolation by the same amount.
  private ghostPending = 0; // displayed, not yet server-settled
  private ghostSpent = 0; // pending coins already spent on purchases
  private ghostResetNeeded = false; // tell the server to restart its clock
  private tickGhosts(now: number) {
    if (!this.ghostClock) {
      this.ghostClock = now;
      return;
    }
    const elapsed = Math.max(0, (now - this.ghostClock) / 1000);
    this.ghostClock = now;
    if (elapsed <= 0) return;
    // only the HUD refresh is batched; the coins themselves are
    // settled by the server, so this loop never triggers a save
    this.ghostHudAcc += elapsed;
    if (this.ghostsRt.length === 0) return;
    const effective =
      elapsed <= 2
        ? elapsed
        : 2 + (elapsed - 2) * 0.75 * (1 + 0.25 * this.perk("moonseal"));
    let paidTotal = 0;
    for (const gh of this.ghostsRt) {
      const count = this.save.ghosts[String(gh.courseId)] ?? 0;
      if (count <= 0) continue;
      const econ = this.ghostEconFor(gh.courseId);
      const laps = (count * effective) / econ.lap;
      gh.credit += laps;
      gh.bank += laps * econ.payout;
      const pay = Math.floor(gh.bank);
      if (pay > 0) {
        gh.bank -= pay;
        gh.popupAcc += pay;
        paidTotal += pay;
        this.ghostPending += pay;
      }
      // one popup per completed lap's worth, as before — the
      // coins themselves have already been dripping in
      if (gh.credit >= 1) {
        gh.credit -= Math.floor(gh.credit);
        const amount = gh.popupAcc;
        gh.popupAcc = 0;
        const cs = this.courseStart(gh.courseId);
        if (
          amount > 0 &&
          this.started &&
          !this.paused &&
          Math.abs(cs.goalX - (this.camX + this.viewW / 2)) < this.viewW * 0.75 &&
          Math.abs(cs.goalY - (this.camY + this.viewH / 2)) < this.viewH * 0.85
        ) {
          this.popup(cs.goalX, cs.goalY - 110, `影狐 +${fmtShort(amount)}枚`, "#6ee7ff", 22, `ghost:${gh.courseId}`);
          this.burst(cs.goalX, cs.goalY - 70, "#6ee7ff", 12, 180);
          this.sfx("payout");
        }
      }
    }
    if (elapsed >= 60 && paidTotal > 0)
      this.toast(`留守のあいだ、影狐が${fmtNum(paidTotal)}枚持ち帰った`);
    if (paidTotal > 0 && this.ghostHudAcc >= (this.light ? 0.75 : 0.25)) {
      this.ghostHudAcc = 0;
      this.emitHud();
    }
  }

  // a representative fox silhouette at a phase around the lap; only
  // a handful are ever drawn, however many are really running
  private ghostPos(
    courseId: number,
    phase: number,
  ): { x: number; y: number; facing: 1 | -1 } {
    const cs = this.courseStart(courseId);
    const best = this.save.best[String(courseId)];
    if (best && best.rec.length > 1) {
      const t = phase * best.time;
      const idx = Math.min(best.rec.length - 1, Math.floor(t / 0.08));
      const sample = best.rec[idx] as number[];
      return {
        x: sample[0] ?? cs.spawnX,
        y: sample[1] ?? cs.floorY - PH,
        facing: sample[2] === -1 ? -1 : 1,
      };
    }
    return {
      x: cs.startX + (cs.goalX - cs.startX) * phase,
      y: cs.floorY - PH,
      facing: 1,
    };
  }

  // pooled particle spawn: dead particles return to the pool
  // instead of the garbage collector, so a confetti burst on
  // a weak device never hitches the next frame
  private spawn(p: Particle) {
    const pooled = this.particlePool.pop();
    if (pooled) {
      pooled.x = p.x; pooled.y = p.y; pooled.vx = p.vx; pooled.vy = p.vy;
      pooled.life = p.life; pooled.max = p.max; pooled.color = p.color;
      pooled.size = p.size; pooled.grav = p.grav;
      pooled.icon = p.icon; pooled.shape = p.shape; pooled.rot = p.rot;
      this.particles.push(pooled);
    } else {
      this.particles.push(p);
    }
  }

  private updateFx(dt: number) {
    // swap-remove in place: no fresh arrays sixty times a second
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i] as Particle;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles[i] = this.particles[this.particles.length - 1] as Particle;
        this.particles.pop();
        if (this.particlePool.length < 320) this.particlePool.push(p);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === "ring") p.size += dt * 150;
    }
    const cap = this.particleCap();
    while (this.particles.length > cap) {
      const p = this.particles.pop() as Particle;
      if (this.particlePool.length < 320) this.particlePool.push(p);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i] as Popup;
      p.life -= dt;
      p.y -= 56 * dt;
      if (p.life <= 0) {
        this.popups[i] = this.popups[this.popups.length - 1] as Popup;
        this.popups.pop();
      }
    }
    for (const b of this.scene.blocks) {
      b.bounce = Math.max(0, b.bounce - dt);
      b.shake = Math.max(0, b.shake - dt);
    }
    this.motionT += dt;
    this.petReactT += dt;
    // afterimages trail the fast flourishes: きれいMAX
    // always, 自動・普通 once the skin is 絢爛 or dearer
    // (its motion has earned the trail), 軽量・
    // パフォーマンス never — their budget is the point
    const poseNow = this.currentPose();
    const skinTierNow = skinTier(skinById(this.save.skin));
    if (
      (this.save.quality === "pretty" ||
        (this.fxLevel >= 2 && skinTierNow >= 3)) &&
      (poseNow === "dash" || poseNow === "double" ||
        poseNow === "triple" || poseNow === "wallkick")
    ) {
      this.afterimageAcc += dt;
      const interval = this.save.quality === "pretty" ? 0.032 : 0.05;
      if (this.afterimageAcc >= interval) {
        this.afterimageAcc = 0;
        this.afterimages.push({
          x: this.px, y: this.py, facing: this.facing,
          pose: poseNow, life: 0.3, rot: this.poseTransform(poseNow).rot,
        });
        const cap = this.save.quality === "pretty" ? 14 : 7;
        if (this.afterimages.length > cap) this.afterimages.shift();
      }
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i] as (typeof this.afterimages)[number];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }
    this.shake = Math.max(0, this.shake - dt * 26);
    this.squash -= Math.sign(this.squash) * Math.min(Math.abs(this.squash), dt * 6);
    this.invuln = Math.max(0, this.invuln - dt);
  }

  private barrierActive(_s: Solid): boolean {
    return false; // no seals: every way up is open, always
  }

  // whether a solid exists for the fox right now: barriers
  // never do, everything else always does, wherever the fox
  // is — a solid that appears or disappears with the fox's
  // position is how the workshop above the dash tunnel
  // ended up bouncing the fox up and down forever
  private solidLive(s: Solid): boolean {
    if (s.kind === "barrier" && !this.barrierActive(s)) return false;
    return true;
  }

  // the workshop block whose speech bubble should show: the nearest
  // one, only while the player is in the workshop half of a floor
  private nearestBlock(): BlockEnt | null {
    if (this.time < this.bubbleSuppressUntil) return null;
    // floor-local x: floor 1's workshop sits east of the
    // gathering hall (HALL_W), so without that shift every
    // floor-1 block read as "past the workshop" and its
    // explanation bubble never showed
    const localX = this.px - floorOff(this.districtId) -
      (this.districtId === 1 ? HALL_W : 0);
    if (localX > WORKSHOP_EDGE + 90) return null; // workshop: left side
    let nearest: BlockEnt | null = null;
    let best = 320 * 320;
    const cx = this.px + PW / 2, cy = this.py + PH / 2;
    for (const b of this.scene.blocks) {
      const dx = cx - (b.x + BLOCK / 2);
      if (dx > 320 || dx < -320) continue;
      const dy = cy - (b.y + BLOCK / 2);
      if (dy > 320 || dy < -320) continue;
      const d = dx * dx + dy * dy;
      if (d < best) {
        best = d;
        nearest = b;
      }
    }
    return nearest;
  }

  // the solids that could possibly touch the fox this substep,
  // from the grid, in their original order so collision resolves
  // exactly as it did when the whole tower was tested
  private candStamp = 0;
  private nearSolids(): Solid[] {
    const cell = 160, pad = 110;
    const x0 = Math.floor((this.px - pad) / cell);
    const x1 = Math.floor((this.px + PW + pad) / cell);
    const y0 = Math.floor((this.py - pad) / cell);
    const y1 = Math.floor((this.py + PH + pad) / cell);
    const stamp = ++this.candStamp;
    const out = this.candBuf;
    out.length = 0;
    for (let gx = x0; gx <= x1; gx++)
      for (let gy = y0; gy <= y1; gy++) {
        const bucket = this.solidGrid.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (const sol of bucket)
          if (sol.stamp !== stamp) { sol.stamp = stamp; out.push(sol); }
      }
    out.sort((a, b) => (a.idx ?? 0) - (b.idx ?? 0));
    this.lastCandidates = out.length;
    return out;
  }

  private step(dt: number) {
    for (const m of this.scene.movers) {
      m.px = m.cx;
      m.py = m.cy;
      if (m.patrol) {
        // patrol ferries glide on their own clock, easing at
        // both ends of the run so boarding never feels abrupt
        const period = m.period ?? 3.6;
        const t = ((this.time + (m.phase ?? 0)) % period) / period;
        const tri = t < 0.5 ? t * 2 : 2 - t * 2;
        const eased = tri * tri * (3 - 2 * tri);
        m.cx = m.x0 + m.dx * eased;
        m.cy = m.y0 + m.dy * eased;
        continue;
      }
      // the lift waits at the bottom, rises at a walking pace while
      // the fox stands on it, and drifts back down once empty
      if (this.standingMover === m) m.p = Math.min(1, m.p + dt / 1.7);
      else m.p = Math.max(0, m.p - dt / 1.4);
      const eased = m.p * m.p * (3 - 2 * m.p);
      m.cx = m.x0 + m.dx * eased;
      m.cy = m.y0 + m.dy * eased;
    }
    if (this.standingMover) {
      this.px += this.standingMover.cx - this.standingMover.px;
      this.py += this.standingMover.cy - this.standingMover.py;
    }

    // 3, 2, 1: nobody moves, jumps or dashes until the count ends
    const frozen = this.countingDown();
    const move = frozen
      ? 0
      : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (move !== 0) this.facing = move as 1 | -1;
    // Ground movement answers at once but builds up over a tenth of
    // a second instead of snapping to full speed, stronger still
    // when turning, with a firm stop. Air control is nearly as
    // strong, so jumps go where they are aimed. Ice shelves look
    // cold but grip like any other floor — sliding is not a move
    // anyone asked to learn.
    const turning = move !== 0 && Math.sign(this.vx) === -move && Math.abs(this.vx) > 40;
    this.wallKickLock = Math.max(0, this.wallKickLock - dt);
    let accel = this.grounded
      ? 4200 * (turning ? 1.9 : 1)
      : 3400 * (turning ? 1.8 : 1);
    // just after a wall kick, holding toward the wall does not
    // instantly cancel the kick — the fox leaves the wall first
    if (this.wallKickLock > 0 && turning) accel *= 0.25;
    this.bonkLock = Math.max(0, this.bonkLock - dt);
    if (this.bonkLock > 0 && !this.grounded) accel *= 0.2;
    const target = move * this.speed;
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.facing * DASH_SPEED;
      if (this.glideDash && this.glideDashDir === 1) {
        // ↓+dash mid-glide: a steep powered dive — fall
        // speed builds through the burst and the height
        // spent banks at the dive rate, exactly like a
        // held ↓ dive, so the flare can return it
        this.vy = Math.min(1180, this.vy + 2600 * dt);
        if (this.vy > 0)
          this.glideEnergy = Math.min(1500,
            this.glideEnergy + this.vy * dt * 0.92);
        this.glideSpeed = Math.min(1320, this.glideSpeed + 900 * dt);
        this.glidePitch = Math.min(1.05, this.glidePitch + 3.2 * dt);
      } else if (this.glideDash && this.glideDashDir === -1) {
        // ↑+dash mid-glide: a steep powered climb, paid
        // from the dive bank as the height is gained
        this.vy = Math.max(-1180, this.vy - 1900 * dt);
        if (this.vy < 0)
          this.glideEnergy = Math.max(0,
            this.glideEnergy + this.vy * dt);
        this.glidePitch = Math.max(-0.5, this.glidePitch - 3.2 * dt);
      } else {
        // a glide dash keeps its steep climb through the
        // burst (slow decay); a plain dash holds its height
        this.vy *= Math.max(0, 1 - dt * (this.glideDash ? 2.2 : 7));
      }
      if (Math.random() < 0.4)
        this.spawn({
          x: this.px + PW / 2, y: this.py + PH / 2, vx: -this.facing * 60, vy: 0,
          life: 0.25, max: 0.25, color: "#bdefff", size: 5, grav: 0,
        });
    } else if (move !== 0) {
      // soft cap: dash momentum above run speed decays instead of
      // being clipped away
      if (Math.abs(this.vx) > this.speed && Math.sign(this.vx) === move) {
        this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx) - this.speed, 620 * dt);
      } else {
        this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), accel * dt);
      }
      if (turning && this.grounded && Math.random() < 0.5)
        this.burst(this.px + PW / 2, this.py + PH, "#ffffff", 2, 90);
    } else {
      const fric = this.grounded ? 4600 : 300;
      this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), fric * dt);
    }

    // dash, with input buffering like the jump
    this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.dashPressed && !frozen) this.dashBuffer = 0.2;
    else this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    if (this.dashBuffer > 0 && this.has("dash") && this.dashCd <= 0) {
      // While gliding the dash is unlimited — wings open,
      // dash again and again — held back only by a short
      // 0.9s cooldown from each dash's start. It does not
      // spend (or refill) the one air dash: grounded and
      // non-gliding airborne dashes keep their old limits.
      // A glide dash answers the direction held with it:
      // ↓+dash dives steeply and banks the height spent,
      // ↑+dash climbs steeply paid from that bank, and a
      // plain glide dash climbs as before. The fuller the
      // bank, the harder the rise, and the height regained
      // stays under what was spent, so dash cycles can
      // never climb forever. With an empty bank an ↑ dash
      // is only a small hop. The burst stores no glide
      // speed except what a dive dash builds.
      const fromGlide = this.gliding && !this.grounded;
      if (this.grounded || !this.airDashUsed || fromGlide) {
        if (move !== 0) this.facing = move as 1 | -1;
        this.dashTime = 0.55;
        this.dashGrounded = this.grounded;
        this.glideDash = fromGlide;
        this.glideDashDir = fromGlide
          ? this.input.down ? 1 : this.input.jump ? -1 : 0
          : 0;
        this.dashCd = fromGlide ? 0.9 : 0.5;
        if (fromGlide && this.glideDashDir === 1) {
          this.vy = Math.max(this.vy, 920);
          this.glideSpeed = Math.min(1320,
            Math.max(this.glideSpeed, 860));
          this.burst(
            this.px + PW / 2, this.py, "#bdefff", 10, 200,
          );
        } else if (fromGlide) {
          this.glideSpeed = 415;
          const spend = Math.min(this.glideEnergy, 260);
          this.glideEnergy -= spend;
          this.vy = Math.min(this.vy,
            -(spend * 1.9) - (this.glideDashDir === -1 ? 240 : 0));
          if (spend > 40)
            this.burst(
              this.px + PW / 2, this.py + PH, "#bdefff", 10, 200,
            );
        }
        else if (!this.grounded) this.airDashUsed = true;
        this.dashBuffer = 0;
        this.triggerMotion("dash");
        this.sfx("dash");
      }
    }

    // variable jump height: releasing jump early cuts the rise once,
    // the same for keyboard and touch
    const cutVel = -575 * (this.jumpVel / JUMP_VEL);
    if (!this.input.jump && !this.jumpCutDone && this.vy < cutVel) {
      this.vy = cutVel;
      this.jumpCutDone = true;
    }
    // ---- glide pitch. Wings open on a fresh airborne ↑
    // press while falling fast (vy > 220), or once the air
    // jumps are spent as the fall begins after an airborne
    // press — a press near a jump's apex is still 二段・三段,
    // so the two never fight over the same tap. A ↑ held
    // from the ground never opens them, it just keeps
    // jumping on landing, and with the V-key auto-open
    // switch OFF they never open at all.
    // Once open:
    //   ↓ held  dive: fall fast (820px/s), speed builds,
    //           and 92% of the height spent is banked
    //   ↑ held  flare: the banked height comes back as a
    //           hard climb — up to ~1060px/s, sustained
    //           until the bank is spent. A short 300px
    //           dive returns ~270px of climb; a long dive
    //           returns nearly all of it, fast. (The old
    //           speed-bleed flare returned 44px for a
    //           320px dive: the pull-up spent the speed
    //           before the nose ever came up.)
    //   neither cruise: 415px/s, 110px/s sink, banking
    //           45% of the sink so porpoising still works
    // The bank is the guarantee: climb is spent 1:1 from
    // height already paid at 92%/45%, the only other deposit
    // is a capped slice of entry speed, and a glide-dash
    // deposits nothing — so no cycle climbs forever, and a
    // triple jump plus flare still tops out below the
    // wall-kick chimney's rest ledge.
    if (this.jumpPressed && !this.grounded)
      this.jumpPressAirborne = true;
    if (this.grounded) {
      this.gliding = false;
      this.jumpPressAirborne = false;
      this.glidePitch = 0.52;
      this.glideClimbSfx = false;
      this.glideEnergy = 0;
    }
    if (shouldOpenGlide({
      gliding: this.gliding,
      glideAuto: this.save.glideAuto,
      hasGlide: this.has("glide"),
      grounded: this.grounded,
      vy: this.vy,
      airJumps: this.airJumps,
      airJumpMax: this.airJumpMax,
      jumpPressed: this.jumpPressed,
      jumpPressAirborne: this.jumpPressAirborne,
      jumpHeld: this.input.jump,
    })) {
      this.gliding = true;
      this.glideAt = this.time;
      this.glideSpeed = Math.max(415, Math.abs(this.vx));
      // entry speed over cruise (a dash)
      // banks a capped slice of climb
      this.glideEnergy = Math.min(180,
        Math.max(0, (this.glideSpeed - 415) * 0.45));
      this.glidePitch = 0.52;
      this.glideClimbSfx = false;
      this.jumpBuffer = 0;
      // the press that opened the wings must not also spend
      // an air jump in the jump logic below
      this.jumpPressed = false;
    }
    // a plain dash folds the wings; a glide-dash keeps
    // them open and glide physics resumes the moment the
    // burst ends (suspended while it lasts, so the dash
    // holds its flat line)
    if (this.dashTime > 0 && !this.glideDash) this.gliding = false;
    if (this.dashTime <= 0) {
      this.glideDash = false;
      this.glideDashDir = 0;
    }
    const glide = this.gliding && !this.grounded && this.dashTime <= 0;
    // a dash holds its height: gravity is suspended while it
    // lasts and vy only decays. Gravity used to be applied on
    // top of the decay, so a dash sank at ~500px/s and the
    // tunnel beds could not be crossed even dashing.
    let grav = this.dashTime > 0 || glide ? 0
      : this.vy < 0 ? GRAV_RISE : GRAV_FALL;
    if (!glide && this.input.jump && Math.abs(this.vy) < 220 && !this.grounded)
      grav *= 0.5; // a breath of hang time at the apex
    if (!glide && this.input.down && !this.grounded) grav *= 1.7;
    this.vy += grav * dt;
    if (glide) {
      const glideDir = move !== 0 ? move : this.facing;
      const diving = this.input.down;
      const flaring = !diving && this.input.jump &&
        this.time - this.glideAt > 0.18;
      let vyTarget = 110;
      if (diving) {
        this.glideSpeed = Math.min(1320, this.glideSpeed + 950 * dt);
        vyTarget = 820;
        this.glideClimbSfx = false;
        if (this.vy > 0)
          this.glideEnergy = Math.min(1500,
            this.glideEnergy + this.vy * dt * 0.92);
      } else if (flaring) {
        if (this.glideEnergy > 1) {
          // spend the bank as climb: the fuller the bank,
          // the harder the rise (380..1060px/s), tapering
          // as it empties so the top of the climb settles
          // into cruise instead of stalling
          vyTarget = -Math.max(380,
            Math.min(1060, 340 + this.glideEnergy * 0.85));
          if (this.glideEnergy < 90)
            vyTarget *= 0.45 + 0.55 * (this.glideEnergy / 90);
          this.glideSpeed = Math.max(330,
            this.glideSpeed + vyTarget * 0.28 * dt);
        } else {
          // bank empty: ↑ still holds height far better
          // than cruise, at the cost of forward speed
          vyTarget = 30 +
            (this.glideSpeed < 300 ? (300 - this.glideSpeed) * 1.6 : 0);
          this.glideSpeed = Math.max(240, this.glideSpeed - 380 * dt);
        }
      } else {
        this.glideSpeed += Math.sign(415 - this.glideSpeed) *
          Math.min(Math.abs(415 - this.glideSpeed), 300 * dt);
        if (this.vy > 0)
          this.glideEnergy = Math.min(1500,
            this.glideEnergy + this.vy * dt * 0.45);
      }
      // the pull-up answers at once: a flare reverses a
      // full dive's fall in about a quarter second, while
      // the bank is still full — that immediacy is what
      // makes the climb feel like it answers the dive
      const vyRate = diving ? 3400 : flaring ? 6800 : 1500;
      this.vy += Math.sign(vyTarget - this.vy) *
        Math.min(Math.abs(vyTarget - this.vy), vyRate * dt);
      if (flaring && this.vy < 0)
        this.glideEnergy = Math.max(0, this.glideEnergy + this.vy * dt);
      const glideTarget = glideDir * this.glideSpeed;
      this.vx += Math.sign(glideTarget - this.vx) *
        Math.min(Math.abs(glideTarget - this.vx), 1400 * dt);
      // nose follows the flight path: buried in a dive,
      // lifted through the climb, level at cruise
      const pitchTarget = Math.max(-0.38,
        Math.min(1.0, 0.42 + this.vy * 0.0011));
      this.glidePitch += (pitchTarget - this.glidePitch) *
        Math.min(1, 7 * dt);
      const climbing = flaring && this.vy < -160;
      if (climbing && this.vy < -320 && !this.glideClimbSfx) {
        this.glideClimbSfx = true;
        this.sfx("flare");
      }
      if (Math.random() < (diving ? 0.7 : climbing ? 0.55 : 0.35))
        this.spawn({
          x: this.px + PW / 2 - this.facing * 18,
          y: this.py + 10 + Math.random() * 18,
          vx: -this.vx * 0.55 - this.facing * 60,
          // in a climb the air rushes down past the wings
          vy: climbing ? 170 : 34,
          life: 0.55, max: 0.55, color: "#ffffff", size: 5,
          grav: -60, shape: "feather", rot: Math.random() * 3,
        });
    } else if (this.vy > 1020) {
      this.vy = 1020;
    }
    // sense a kickable wall: carved chimney walls only,
    // within 12px of the body with real vertical overlap.
    // wallDir (set by collision) is the pressed-against
    // case; this adds the just-about-to-touch case and a
    // short coyote grace after leaving the wall.
    this.wallNearDir = 0;
    if (this.has("wallkick") && !this.grounded) {
      for (const sol of this.nearSolids()) {
        if (sol.icon !== "wallkick" || sol.oneWay) continue;
        if (this.py + PH - 8 <= sol.y || this.py + 8 >= sol.y + sol.h)
          continue;
        const gapR = sol.x - (this.px + PW); // wall on the right
        const gapL = this.px - (sol.x + sol.w); // wall on the left
        if (gapR >= -2 && gapR <= 12) this.wallNearDir = 1;
        else if (gapL >= -2 && gapL <= 12) this.wallNearDir = -1;
        if (this.wallNearDir !== 0) break;
      }
    }
    if (this.wallNearDir !== 0) {
      this.wallCoyote = 0.18;
      this.wallCoyoteDir = this.wallNearDir;
    } else {
      this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    }
    const kickWallDir = this.wallNearDir !== 0
      ? this.wallNearDir
      : this.wallCoyote > 0 ? this.wallCoyoteDir : 0;
    // wall slide: pressing into a carved wall (or simply
    // clinging to it) while falling scrapes down slowly,
    // so the chimney climbs at the player's own rhythm;
    // a light stick keeps contact instead of drifting off
    if (
      this.has("wallkick") && !this.grounded &&
      this.wallNearDir !== 0 &&
      (move === this.wallNearDir || move === 0) &&
      this.vy > 200
    ) {
      this.vy = Math.max(200, this.vy - 6200 * dt);
      if (move === 0) this.vx = this.wallNearDir * 36;
      if (Math.random() < 0.3)
        this.spawn({
          x: this.px + PW / 2 + this.wallNearDir * PW / 2,
          y: this.py + PH / 2,
          vx: -this.wallNearDir * 40, vy: 60, life: 0.3, max: 0.3,
          color: "#ffe082", size: 3, grav: 0,
        });
    }

    this.coyote = this.grounded ? 0.16 : Math.max(0, this.coyote - dt);
    if (this.jumpPressed && !frozen) this.jumpBuffer = 0.2;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    // Holding ↑ jumps forever: a held jump key is a standing order
    // to jump again the moment the fox lands (or keeps kicking off
    // a wall it is held against), so it bounces without end until
    // the key is let go — under a workshop block that buys again
    // and again. A fresh press is still what spends an air jump,
    // and a held fall still glides, so 二段・三段・滑空 keep their
    // timing; ↓ held with ↑ cancels the bounce, so dropping
    // through a one-way shelf and fast-falling stay in charge.
    const heldJump = this.input.jump && !this.input.down && !frozen;
    const freshJump = this.jumpBuffer > 0;

    // a fresh ↓ press drops through a one-way platform — the
    // entry cloud, the workshop balcony, a star platform — so
    // descending a floor is one tap, not a ↓+jump combo. Only
    // the fresh press counts: holding ↓ through the fall does
    // not chain through the next shelf, so one press descends
    // exactly one shelf and the fox can never plunge floors.
    // ↓+jump still works for hands that learned it.
    if (
      (this.downPressed || (this.input.down && this.jumpPressed)) &&
      this.grounded &&
      this.standingOneWay
    ) {
      this.py += 18;
      this.vy = 90;
      this.descending = true;
      this.grounded = false;
      this.standingOneWay = false;
      this.jumpBuffer = 0;
      this.jumpPressed = false;
      this.downPressed = false;
      this.coyote = 0;
    }

    if (freshJump || heldJump) {
      if (
        this.grounded || this.coyote > 0 ||
        (this.dashTime > 0 && this.dashGrounded)
      ) {
        this.descending = false;
        // a jump out of a ground dash keeps the dash running:
        // flat and fast over a spike bed is the whole move
        this.vy = Math.min(this.vy, -this.jumpVel);
        this.grounded = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.jumpCutDone = false;
        this.squash = -0.7; // stretch on take-off
        this.triggerMotion("jump");
        this.sfx("jump");
        this.burst(this.px + PW / 2, this.py + PH, "#ffffff", 6, 120);
      } else if (
        this.has("wallkick") && kickWallDir !== 0 &&
        // only the carved chimney walls can be kicked:
        // kicking up a tunnel rock's face or the divider
        // would skip technique gates. Nearness and the
        // coyote grace count, not just overlap.
        // A fresh press always kicks; a held ↑ keeps
        // kicking once the rise has mostly spent itself,
        // so holding ↑ and leaning into the wall climbs
        // steadily without timing each kick.
        (freshJump || this.vy >= -280)
      ) {
        this.dashTime = 0;
        this.gliding = false;
        // direction reads from the hands: leaning into the
        // wall stays close for the next kick, pressing away
        // leaps out, neutral is in between. Height is a
        // touch over a plain jump so each kick gains.
        const away = move === -kickWallDir ? 385
          : move === kickWallDir ? 235 : 310;
        this.vy = -this.jumpVel * 1.03;
        this.vx = -kickWallDir * away;
        this.descending = false;
        this.wallKickLock = 0.14;
        this.wallCoyote = 0;
        this.facing = -kickWallDir as 1 | -1;
        this.jumpBuffer = 0;
        this.jumpCutDone = false;
        this.airDashUsed = false;
        this.triggerMotion("wallkick");
        this.burst(
          this.px + PW / 2 + kickWallDir * PW / 2,
          this.py + PH - 6, "#ffe082", 7, 150,
        );
        this.sfx("djump");
      } else if (freshJump && this.airJumps < this.airJumpMax) {
        // air jumps answer to a fresh press only, so holding ↑
        // never spends 二段・三段 by itself and the fall can glide
        this.airJumps += 1;
        this.descending = false;
        this.dashTime = 0;
        // never slow a faster rise (a spring launch) down to
        // air-jump speed: pressing ↑ to glide right after a
        // spring must not eat the launch
        this.vy = Math.min(this.vy, -this.jumpVel * 0.92);
        this.jumpBuffer = 0;
        this.jumpCutDone = false;
        // second jump backflips, third jump star-spins
        this.triggerMotion(this.airJumps >= 2 ? "triple" : "double");
        this.sfx("djump");
      }
    }

    const prevPx = this.px;
    const prevPy = this.py;
    const prevBottom = prevPy + PH;
    const wasGrounded = this.grounded;
    const fallSpeed = this.vy;
    // Deep overlap — the fox already inside a solid before
    // this step's move (spawned there, a lift descended onto
    // it, a drop-through landed in the rock under a cloud).
    // Resolve by the smallest penetration, never by velocity
    // direction: the old direction-based ejection teleported
    // the fox across the solid or onto its top, which is
    // half of how the workshop over the dash tunnel bounced
    // it up and down forever.
    const prevOverlap = (s: Solid) =>
      prevPx < s.x + s.w && prevPx + PW > s.x &&
      prevPy < s.y + s.h && prevPy + PH > s.y;
    const resolveDeep = (s: Solid) => {
      if (!this.overlap(s)) return;
      const penLeft = this.px + PW - s.x;
      const penRight = s.x + s.w - this.px;
      const penTop = this.py + PH - s.y;
      const penBottom = s.y + s.h - this.py;
      const min = Math.min(penLeft, penRight, penTop, penBottom);
      if (min === penTop) {
        this.py = s.y - PH;
        this.land(fallSpeed, wasGrounded);
      } else if (min === penBottom) {
        this.py = s.y + s.h;
        if (this.vy < 0) this.vy = 0;
      } else if (min === penLeft) {
        this.px = s.x - PW;
        this.wallDir = 1;
        if (this.vx > 0) this.vx = 0;
      } else {
        this.px = s.x + s.w;
        this.wallDir = -1;
        if (this.vx < 0) this.vx = 0;
      }
    };

    // horizontal move + collide (static solids, then movers)
    this.px += this.vx * dt;
    this.wallDir = 0;
    const collideX = (s: Solid) => {
      if (s.oneWay) return;
      if (!this.solidLive(s)) return;
      if (!this.overlap(s)) return;
      if (prevOverlap(s)) {
        resolveDeep(s);
        return;
      }
      // step-up assist: a low ledge (a platform edge, a shelf lip)
      // is stepped onto instead of stopping the run dead, as long
      // as there is room to stand on it
      if (
        this.grounded && !s.block && s.kind !== "barrier" &&
        this.py + PH - s.y > 0 && this.py + PH - s.y <= 28
      ) {
        const standY = s.y - PH;
        const blocked = candidates.some(
          (o) =>
            o !== s && !o.oneWay && this.solidLive(o) &&
            this.px < o.x + o.w && this.px + PW > o.x &&
            standY < o.y + o.h && standY + PH > o.y,
        );
        if (!blocked) {
          this.py = standY;
          return;
        }
      }
      if (this.vx > 0) {
        this.px = s.x - PW;
        this.wallDir = 1;
      } else if (this.vx < 0) {
        this.px = s.x + s.w;
        this.wallDir = -1;
      }
      this.vx = 0;
    };
    const candidates = this.nearSolids();
    for (const s of candidates) collideX(s);
    for (const m of this.scene.movers)
      collideX({ x: m.cx, y: m.cy, w: m.w, h: m.h, kind: "platform", oneWay: true });
    this.px = Math.max(0, Math.min(this.scene.width - PW, this.px));

    // vertical move + collide, with a little corner forgiveness when
    // the head just clips a ledge edge on the way up
    this.py += this.vy * dt;
    this.grounded = false;
    this.standingMover = null;
    this.standingOneWay = false;
    const collideY = (s: Solid) => {
      if (!this.solidLive(s)) return;
      if (!this.overlap(s)) return;
      if (s.oneWay) {
        if (s.star && this.descending) return;
        if (this.vy >= 0 && prevBottom <= s.y + 16) {
          this.py = s.y - PH;
          this.land(fallSpeed, wasGrounded);
          this.standingOneWay = true;
          const m = this.scene.movers.find(
            (mv) => Math.abs(mv.cx - s.x) < 1 && Math.abs(mv.cy - s.y) < 1,
          );
          if (m) this.standingMover = m;
        }
        return;
      }
      if (prevOverlap(s)) {
        resolveDeep(s);
        return;
      }
      if (this.vy > 0 && prevBottom <= s.y + Math.max(16, this.vy * dt + 2)) {
        this.py = s.y - PH;
        this.land(fallSpeed, wasGrounded);
        const m = this.scene.movers.find(
          (mv) => Math.abs(mv.cx - s.x) < 1 && Math.abs(mv.cy - s.y) < 1,
        );
        if (m) this.standingMover = m;
      } else if (this.vy < 0 && prevPy >= s.y + s.h - 16) {
        // corner correction: nudge sideways past a clipped edge
        const clipLeft = this.px + PW - s.x;
        const clipRight = s.x + s.w - this.px;
        if (!s.block && clipLeft > 0 && clipLeft <= 14) {
          this.px = s.x - PW;
          return;
        }
        if (!s.block && clipRight > 0 && clipRight <= 14) {
          this.px = s.x + s.w;
          return;
        }
        this.py = s.y + s.h;
        this.vy = 0;
        // bonking a ceiling scrubs horizontal momentum: with
        // it kept, bonk-hopping on three jumps under a tunnel
        // ceiling travelled as far as a dash-jump, and no bed
        // that fits a workshop could make the dash mandatory.
        // A dash reasserts its speed every step, so dashing
        // under the same ceiling is untouched.
        if (this.dashTime <= 0) { this.vx *= 0.15; this.bonkLock = 0.28; }
        if (s.block) this.bonk(s.block);
      } else {
        // entered from the side, or already deep inside:
        // smallest-penetration push-out, never a teleport
        // to the top or the far side
        resolveDeep(s);
      }
    };
    for (const s of candidates) collideY(s);
    for (const m of this.scene.movers)
      collideY({ x: m.cx, y: m.cy, w: m.w, h: m.h, kind: "platform", oneWay: true });
    if (this.grounded) {
      this.airJumps = 0;
      this.airDashUsed = false;
      this.jumpCutDone = true;
      this.descending = false;
      // remember the last safe foothold outside a course,
      // clear of any spike bed, for climb-spike returns
      if (!this.activeCourseId) {
        const cx = this.px + PW / 2;
        const overSpikes = this.scene.spikes.some(
          (sp) => cx > sp.x - 12 && cx < sp.x + sp.w + 12 &&
            Math.abs(this.py + PH - (sp.y + sp.h)) < 90,
        );
        if (!overSpikes) this.lastSafe = { x: this.px, y: this.py };
      }
    }
    if (this.grounded && Math.abs(this.vx) > 30)
      this.runPhase += dt * Math.abs(this.vx) * 0.045;

    // mid-course checkpoint: grounded on the marked shelf
    // moves the respawn there for the rest of the lap
    if (this.activeCourseId && this.grounded && !this.checkpointHit) {
      const cp = this.scene.checkpoints.find(
        (c) => c.courseId === this.activeCourseId &&
          Math.abs(this.px + PW / 2 - c.x) < 80 &&
          Math.abs(this.py + PH - c.y) < 42,
      );
      if (cp) {
        this.checkpointHit = true;
        this.respawn = { x: cp.rx - PW / 2, y: cp.ry - PH };
        this.popup(cp.rx, cp.ry - 84, "中間地点", "#ffd93b", 22);
        this.confetti(cp.rx, cp.ry - 40, 26);
        this.sfx("payout");
      }
    }
    // ----- springs -----
    // Springs launch whoever lands on them (the bounce resets
    // air jumps and the air dash, so a spring is also a
    // mid-air refuel).
    for (const sp of this.scene.springs) {
      sp.squash = Math.max(0, sp.squash - dt * 3.2);
      if (
        Math.abs(this.px + PW / 2 - sp.x) < 34 &&
        this.py + PH > sp.y - 26 && this.py + PH < sp.y + 14 &&
        this.vy >= -60
      ) {
        this.py = sp.y - PH;
        this.vy = -sp.power;
        this.grounded = false;
        this.coyote = 0; // a held/fresh jump must not overwrite the launch
        this.airJumps = 0;
        this.airDashUsed = false;
        this.jumpCutDone = true;
        this.descending = false;
        this.squash = -0.9;
        sp.squash = 1;
        this.triggerMotion("jump");
        this.burst(sp.x, sp.y - 8, "#ffd93b", 12, 220);
        this.sfx("djump");
      }
    }
    // warp pads (arena tower roofs): step on, appear on the
    // far roof, facing back into the pit
    if (this.inArena && !this.spectating && this.time >= this.padCdUntil) {
      for (let i = 0; i < ARENA_PADS.length; i++) {
        const pad = ARENA_PADS[i] as (typeof ARENA_PADS)[number];
        if (
          Math.abs(this.px + PW / 2 - pad.x) < 34 &&
          Math.abs(this.py + PH - pad.y) < 26 && this.grounded
        ) {
          const other = ARENA_PADS[1 - i] as (typeof ARENA_PADS)[number];
          this.burst(this.px + PW / 2, this.py + PH / 2, "#ce93d8", 16, 300);
          this.px = other.x - PW / 2;
          this.py = other.y - PH;
          this.vx = 0;
          this.vy = 0;
          this.facing = i === 0 ? -1 : 1;
          this.padCdUntil = this.time + 1.2;
          this.popup(this.px + PW / 2, this.py - 40, "転送！", "#ce93d8", 22);
          this.sfx("dash");
          break;
        }
      }
    }
    // spikes: in a course, back to the gate or checkpoint
    // (no enemy mobs, no HP pickups); on a climb route over
    // the workshop, back to the last safe foothold to try
    // again. The hitbox starts 2px below the tooth tips:
    // the raised dash beds sit on a shelf whose top is
    // 6px below the tips, and the old +8 offset let the
    // fox stand and walk on those beds unharmed — the
    // reported "no damage" bug. Grazing the very tips
    // mid-jump still forgives 2px.
    if (this.invuln <= 0 && !(this.descending && !this.activeCourseId)) {
      for (const sp of this.scene.spikes) {
        if (
          this.px + PW - 8 > sp.x && this.px + 8 < sp.x + sp.w &&
          this.py + PH > sp.y + 2 && this.py < sp.y + sp.h
        ) {
          if (this.activeCourseId) {
            this.toast("トゲに触れた");
            this.shake = Math.max(this.shake, 7);
            this.die();
            return;
          }
          // back to the last safe foothold — never a bounce:
          // bouncing up and away could be chained across a
          // whole bed on invulnerability (crossing dash
          // tunnels without the dash), and under a tunnel
          // ceiling it bounced the fox up and down on the
          // bed itself
          this.toast("トゲに触れた。足場に戻った");
          this.burst(this.px + PW / 2, sp.y, "#ff5252", 12, 240);
          this.shake = Math.max(this.shake, 5);
          this.px = this.lastSafe.x;
          this.py = this.lastSafe.y;
          this.snapPet();
          this.vx = 0;
          this.vy = 0;
          this.descending = false;
          // short grace only: a long one let a held direction
          // walk straight through the bed on invulnerability
          this.invuln = 0.25;
          this.sfx("die");
          break;
        }
      }
    }
    // falling out of the stage / below home
    if (this.activeCourseId) {
      const cs = this.courseStart(this.activeCourseId);
      if (this.py > cs.floorY + 380) {
        this.die();
        return;
      }
    } else if (!this.inArena && !this.inPractice && this.py > HUB_Y + 520) {
      this.moveTo(spawnXFor(1), HUB_Y);
      this.toast("大聖堂の入口に戻った");
      return;
    } else if (this.inPractice && this.py > PRAC_Y + 520) {
      this.resetPractice();
      return;
    }

    // crossing the gate RIGHTWARD starts the run — the main
    // route leaves the left-hand workshop and heads right
    if (this.state === "play" && !this.activeCourseId) {
      for (const cs of this.scene.courseStarts) {
        // the gate arch is 282px tall: jumping or dashing
        // through its upper half still starts the lap (the
        // old 220px band let a high jump sail over the start
        // line, run the whole course, and reach a goal that
        // never counted because no lap was active)
        const gateFeet = this.py + PH;
        if (gateFeet < cs.floorY - 340 || gateFeet > cs.floorY + 60)
          continue;
        const crossed =
          prevPx + PW / 2 < cs.startX && this.px + PW / 2 >= cs.startX;
        if (crossed) {
          this.startRun(cs.courseId);
          break;
        }
      }
    }
    // ending up over the seal ceiling leaves the lap behind
    // (no route runs up there any more; the next floor is
    // through the west move door)
    if (this.activeCourseId) {
      const cs = this.courseStart(this.activeCourseId);
      if (
        this.py + PH < cs.floorY - SEAL_TOP + 22 &&
        this.px + PW / 2 > SEAL_X0 + floorOff(cs.courseId)
      ) {
        this.activeCourseId = 0;
        this.toast("アスレの屋根に出た。工房へ戻って、左のドアから進もう");
        this.emitHud();
      }
    }
    // walking back out through the gate cancels the run
    if (this.activeCourseId) {
      const cs = this.courseStart(this.activeCourseId);
      if (
        cs.gateX - (this.px + PW / 2) > 180 &&
        Math.abs(this.py + PH - cs.floorY) < 220
      ) {
        this.activeCourseId = 0;
        this.toast("工房に戻った");
        this.emitHud();
      }
    }

    if (this.activeCourseId) {
      const cs = this.courseStart(this.activeCourseId);
      // progress: out RIGHT along the floor, up at the far
      // end, then along the top to the goal ledge
      const cx = this.px + PW / 2;
      let prog: number;
      const localCx = cx - floorOff(cs.courseId);
      if (this.py + PH < cs.floorY - 500) {
        prog = 0.7 + 0.3 * Math.min(1, Math.max(0, (localCx - 1100) / (cs.goalX - floorOff(cs.courseId) - 1100)));
      } else if (this.py + PH < cs.floorY - 240) {
        prog = 0.55 + 0.15 * Math.min(1, Math.max(0, (cs.floorY - 240 - (this.py + PH)) / 260));
      } else {
        prog = 0.55 * Math.min(1, Math.max(0, (cx - cs.startX) / (1400 - (cs.startX - floorOff(cs.courseId)))));
      }
      this.progressMax = Math.max(this.progressMax, Math.min(1, prog));
      // the lap ends at the drawn goal: through the flag
      // pole at pole height (airborne counts), or standing
      // anywhere on the goal ledge. Under the bridge never
      // counts (see goalTouched)
      if (goalTouched(
        prevPx + PW / 2, cx, prevPy, this.py, this.grounded,
        cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX,
      )) {
        this.clearCourse();
      }
    }

    this.checkExploration();

    // the summit goal: the star crown on its pedestal is
    // the tower's finish line. First reach takes the crown
    // and its purse; every later visit that reaches it
    // again pays a summit reward and adds to the record,
    // so the crown terrace always has a goal on it.
    // re-arm only once well away from the pedestal, so a
    // district-boundary flicker at the goal cannot pay twice
    if (Math.abs(this.px + PW / 2 - SUMMIT_GOAL_X) > 800 ||
        Math.abs(this.py + PH - TOP_Y) > 600)
      this.summitGoalArmed = true;
    if (
      !this.activeCourseId &&
      this.summitGoalArmed &&
      // the drawn flag pole (SUMMIT_GOAL_X+92) swept at pole
      // height, or standing on the crown pedestal — not a
      // 100x130 proximity box floating around it
      (goalTouched(
        prevPx + PW / 2, this.px + PW / 2, prevPy, this.py, this.grounded,
        SUMMIT_GOAL_X + 92, TOP_Y,
        SUMMIT_GOAL_X - 40, SUMMIT_GOAL_X + 40,
      ) || (this.grounded &&
        Math.abs(this.px + PW / 2 - SUMMIT_GOAL_X) < 64 &&
        Math.abs(this.py + PH - (TOP_Y - 60)) < 28))
    ) {
      this.summitGoalArmed = false;
      this.save.summitClears += 1;
      const first = !this.save.crown;
      const reward = first
        ? 50000000
        : Math.max(1, Math.round(36000 * 90 * this.coinMul()));
      if (first) this.save.crown = true;
      this.save.coins += reward;
      this.save.stats.earned += reward;
      this.save.lifeEarned += reward;
      this.banner = "頂上クリア！";
      this.bannerUntil = this.time + 2.2;
      this.confetti(SUMMIT_GOAL_X, TOP_Y - 180, 140);
      this.popup(
        SUMMIT_GOAL_X, TOP_Y - 240,
        first ? `星冠 +${fmtNum(reward)}枚` : `頂上報酬 +${fmtNum(reward)}枚`,
        "#ffd93b", 34,
      );
      this.toast(
        first
          ? this.emblems() === 6
            ? "星冠を手に入れた。東の段の先に星屑の扉、西の扉で下の階へ戻れる"
            : `星冠を手に入れた。紋章はあと${6 - this.emblems()}つ。西の扉で下の階へ戻れる`
          : `頂上クリア ${this.save.summitClears}回目。東の星屑の扉か、西の扉で下の階へ`,
      );
      this.sfx("clear");
      this.dirty();
      this.emitHud();
    }
  }

  private land(fallSpeed: number, wasGrounded: boolean) {
    if (
      !wasGrounded && fallSpeed > 420 &&
      this.save.quality === "pretty"
    ) {
      this.spawn({
        x: this.px + PW / 2, y: this.py + PH - 2, vx: 0, vy: 8,
        life: 0.42, max: 0.42, color: "#ffe082", size: 10,
        grav: 0, shape: "ring",
      });
    }
    if (!wasGrounded && fallSpeed > 520) {
      this.squash = 1;
      if (!(this.motionKind === "land" && this.motionT < 0.12))
        this.triggerMotion("land");
    } else if (!wasGrounded && fallSpeed > 300) {
      this.squash = Math.max(this.squash, 0.55);
    }
    this.vy = 0;
    this.grounded = true;
  }

  private overlap(s: Solid) {
    return (
      this.px < s.x + s.w && this.px + PW > s.x &&
      this.py < s.y + s.h && this.py + PH > s.y
    );
  }

  // HUD place name: the wing gets its own suffix so exploring
  // the back of a floor reads as being somewhere
  private placeName(): string {
    if (this.inPractice) return "試し跳びの庭";
    if (this.spectating) return "決闘場・観戦中";
    if (this.inArena) return "決闘場";
    const feet = this.py + PH;
    const floorY = this.districtId === 8 ? TOP_Y
      : this.districtId === 7 ? HIDDEN_Y
      : courseById(Math.min(6, Math.max(1, this.districtId))).floorY;
    if (feet < floorY - 900) return `${this.district}・アスレの屋根`;
    if (this.districtId === 1 && this.px + PW / 2 < HALL_W && feet > floorY - 300)
      return "集いの広間";
    if (this.px + PW / 2 > EAST_X + floorOff(this.districtId) + (this.districtId === 1 ? HALL_W : 0))
      return `${this.district}・東の間`;
    return this.district;
  }

  // hidden finds and riddle signposts, checked once per step:
  // caches behind fake walls, star shards on decoy shelves and
  // course edges, and the wing riddle read by walking close
  private checkExploration() {
    if (!this.started) return;
    const cx = this.px + PW / 2;
    const cy = this.py + PH / 2;
    for (const cache of this.scene.caches) {
      if (this.save.caches.includes(cache.id)) continue;
      if (Math.abs(cx - cache.x) > 46 || Math.abs(cy - cache.y) > 56) continue;
      this.save.caches.push(cache.id);
      const amount = Math.max(
        1, Math.round(cache.base * 4 * this.coinMul()),
      );
      this.save.coins += amount;
      this.save.stats.earned += amount;
      this.save.lifeEarned += amount;
      this.popup(cache.x, cache.y - 56, `隠しコイン +${fmtNum(amount)}枚`, "#ffd93b", 24);
      this.toast("壁の向こうに隠しコインの山を見つけた");
      this.confetti(cache.x, cache.y - 20, 46);
      this.sfx("payout");
      this.dirty();
      this.emitHud();
    }
    for (const shard of this.scene.shards) {
      if (this.save.starShards.includes(shard.id)) continue;
      if (Math.abs(cx - shard.x) > 42 || Math.abs(cy - shard.y) > 52) continue;
      this.save.starShards.push(shard.id);
      const amount = Math.max(
        1, Math.round(shard.base * 2 * this.coinMul()),
      );
      this.save.coins += amount;
      this.save.stats.earned += amount;
      this.save.lifeEarned += amount;
      const n = this.save.starShards.length;
      this.popup(shard.x, shard.y - 56, `星のかけら +${fmtNum(amount)}枚`, "#ce93d8", 24);
      this.toast(
        n >= this.scene.shards.length
          ? `星のかけらをすべて集めた。すべてのコイン +${n}%`
          : `星のかけらを見つけた（${n}個目）。すべてのコイン +${n}%`,
      );
      this.confetti(shard.x, shard.y - 16, 40);
      this.sfx("ghost");
      this.dirty();
      this.emitHud();
    }
    for (const hint of this.scene.hints) {
      if (Math.abs(cx - hint.x) > 76) continue;
      if (Math.abs(this.py + PH - hint.y) > 96) continue;
      if ((this.hintCd.get(hint.id) ?? 0) > this.time) continue;
      if (this.time < this.toastCd) continue; // let the current toast finish
      this.hintCd.set(hint.id, this.time + 45);
      this.toast(`立て札「${hint.text}」`);
    }
  }

  private emitHud() {
    const c = this.activeCourseId ? courseById(this.activeCourseId) : null;
    const hud: HudState = {
      coins: this.purse(),
      abilities: ABILITIES.map((a) => ({
        id: a.id, name: a.short, owned: this.ownedTech(a.id),
        on: this.techOn(a.id),
      })),
      worldPos: Math.round(
        Math.min(1, Math.max(0, (HUB_Y - (this.py + PH)) / (HUB_Y - HIDDEN_Y))) * 100,
      ) / 100,
      floorId: this.inArena ? 9 : this.districtId,
      place: this.placeName(),
      objective: this.objectiveText(),
      emblems: this.emblems(),
      cleared: [...this.save.cleared],
      sealsTotal: this.sealsTotal(),
      crown: this.save.crown,
      hiddenFound: this.save.hiddenFound,
      discovered: [...this.save.discovered],
      starShards: this.save.starShards.length,
      inCourse: this.activeCourseId !== 0,
      courseId: this.activeCourseId,
      courseName: c?.name ?? "",
      timer: this.timer,
      best: c ? (this.save.best[String(c.id)]?.time ?? null) : null,
      par: c ? c.par : null,
      swift: c ? swiftTime(c) : null,
      deaths: this.deaths,
      ghostsTotal: this.ghostsTotal(),
      ghostRate: this.ghostRate(),
      progress: this.progressMax,
      rebirths: this.save.rebirths,
      shards: this.save.shards,
      totalShards: this.save.totalShards,
      rebirthMul: this.rebirthMul(),
      rebirthGain: this.rebirthGain(),
      skin: this.save.skin,
      pet: this.save.pet,
      effect: this.save.effect,
      hat: this.save.hat,
      outfit: this.save.outfit,
      ownedSkins: [...this.save.ownedSkins],
      raceKart: this.save.raceKart,
      ownedRaceKarts: [...this.save.ownedRaceKarts],
      raceTire: this.save.raceTire,
      ownedRaceTires: [...this.save.ownedRaceTires],
      raceKite: this.save.raceKite,
      ownedRaceKites: [...this.save.ownedRaceKites],
      raceTrack: this.save.raceTrack,
      ownedRaceTracks: [...this.save.ownedRaceTracks],
      playGear: { ...this.save.playGear },
      ownedPlayGear: [...this.save.ownedPlayGear],
      playBest: { ...this.save.playBest },
      playPlays: { ...this.save.playPlays },
      playEarned: this.save.playEarned,
      playRating: this.save.playRating,
      playWins: this.save.playWins,
      playLosses: this.save.playLosses,
      playDraws: this.save.playDraws,
      playStreak: this.save.playStreak,
      playBestStreak: this.save.playBestStreak,
      ownedPlayCollection: [...this.save.ownedPlayCollection],
      gambleItems: { ...this.save.gambleItems },
      ownedPets: [...this.save.ownedPets],
      ownedEffects: [...this.save.ownedEffects],
      ownedHats: [...this.save.ownedHats],
      ownedOutfits: [...this.save.ownedOutfits],
      interact: this.nearDoor
        ? this.doorLocked(this.nearDoor)
          ? (this.nearDoor.lockedHint ?? this.nearDoor.prompt)
          : this.nearDoor.prompt
        : "",
      emoteName: emoteFor(this.save.skin, this.save.pet).name,
      gearSpeed: this.gearStats().speed,
      gearJump: this.gearStats().jump,
      gearCoin: this.gearStats().coin,
      altarLv: this.save.altarLv,
      altarDonated: this.save.altarDonated,
      altarCost: altarCost(this.save.altarLv),
      weapon: this.heldWeaponId(),
      weapon2: this.heldWeapon2Id(),
      ownedWeapons: [...this.save.ownedWeapons],
      weaponLv: { ...this.save.weaponLv },
      hpLv: this.save.hpLv,
      bootsLv: this.save.bootsLv,
      featherLv: this.save.featherLv,
      inArena: this.inArena,
      inPractice: this.inPractice,
      duelUnlocked: this.duelUnlocked(),
      shopUnlocked: this.shopUnlocked(),
      secret: {
        unlocked: this.secretUnlocked(),
        owned: this.save.ownedEffects.includes("crownlight"),
        conditions: this.secretProgress(),
      },
      arenaMode: this.arenaMode,
      weaponRule: this.weaponRule,
      teamSize: this.teamSize,
      rating: this.rating,
      ratedWins: this.ratedWins,
      ratedLosses: this.ratedLosses,
      matchState: this.inArena ? this.matchState : "",
      opponentName: this.opponentName,
      opponentRating: this.opponentRating,
      onlineLocked: this.onlineLocked(),
      crouching: this.crouching,
      glideAuto: this.save.glideAuto,
      bondStage: this.bondStage,
      matchScore: this.matchScoreText(),
      countdown: this.countingDown()
        ? Math.ceil(this.countdownUntil - this.time)
        : 0,
      waitIn: this.waitRemaining(),
      specMode: this.specMode,
      specTarget: this.specTargetName(),
      specZoom: Math.round(this.specZoom * 100),
      duelHp: this.duelStats().hp,
      duelAtk: this.duelStats().atk,
      duelDef: this.duelStats().def,
      cpuDifficulty: this.cpuDifficulty,
      cpuCount: this.bots.filter((b) => !b.dead).length,
      lapPayout: this.lapEstimate().payout,
      lapPerMin: this.lapEstimate().perMin,
      hp: this.pvpHp,
      maxHp: this.myMaxHp(),
      pvpKills: this.pvpKills,
      pvpDeaths: this.pvpDeaths,
      pvpScore: this.pvpScore,
      pvpStreak: this.pvpStreak,
      respawnIn:
        this.cpuMode() && this.pvpDead() && this.cpuRespawnAt > 0
          ? Math.max(0, this.cpuRespawnAt - this.time)
          : this.pvpDead() && this.pvpRespawnAt > 0
            ? Math.max(0, (this.pvpRespawnAt - Date.now()) / 1000)
            : 0,
      arenaCount: !this.inArena
        ? 0
        : this.cpuMode()
          ? this.bots.filter((b) => !b.dead).length + 1
          : this.pvpFighters.size + 1,
      quality: this.save.quality,
      fps: this.started ? Math.round(1 / Math.max(0.001, this.frameEma)) : 0,
      renderScale: Math.round(this.autoScale * 100) / 100,
      drawMs: Math.round(this.drawEma * 10000) / 10,
      updateMs: Math.round(this.updateEma * 10000) / 10,
      cacheTiles: this.prettyTiles.size,
      bulk: this.bulkInfo(),
      bubble: !!this.nearBlock && this.started &&
        !this.activeCourseId && this.grounded,
      rebirthPerks: REBIRTH_PERKS.map((def) => {
        const lv = this.rebirthPerkLv(def.id);
        const combined = lv > 0 ? this.combinedPerkNote(def.id) : "";
        return {
          id: def.id,
          name: def.name,
          desc: def.desc,
          total: rebirthPerkTotalText(def.id, lv) +
            (combined ? `。${combined}` : ""),
          lv,
          cost: rebirthPerkCost(def, lv),
          once: !!def.once,
        };
      }),
    };
    // a hand-built key instead of stringifying the whole HUD:
    // same change detection, a fraction of the garbage
    const hudKey = [
      hud.coins, hud.place, hud.objective, hud.emblems, hud.cleared.join(","), hud.sealsTotal,
      hud.crown ? 1 : 0, hud.hiddenFound ? 1 : 0, hud.discovered.join(","),
      hud.inCourse ? 1 : 0, hud.best ?? -1, hud.deaths, hud.ghostsTotal,
      hud.starShards,
      hud.ghostRate, hud.worldPos, hud.rebirths, hud.shards,
      hud.totalShards, hud.rebirthGain, hud.skin, hud.pet, hud.effect,
      hud.ownedSkins.join(","), hud.ownedPets.join(","),
      hud.ownedEffects.join(","), hud.hat, hud.outfit,
      hud.ownedHats.join(","), hud.ownedOutfits.join(","),
      // the race garage: without these, buying or
      // selecting a kart changed nothing on screen
      // whenever the purse was so large that subtracting
      // the price did not move the double (1e25 - 5万 is
      // still 1e25), so the kart looked unbuyable even
      // though the coins were there and the sale had
      // already gone through
      hud.raceKart, hud.ownedRaceKarts.join(","),
      hud.raceTire, hud.ownedRaceTires.join(","),
      hud.raceKite, hud.ownedRaceKites.join(","),
      hud.raceTrack, hud.ownedRaceTracks.join(","),
      hud.ownedPlayGear.join(","),
      Object.values(hud.playGear).join(","),
      Object.values(hud.playBest).join(","),
      Object.values(hud.playPlays).join(","), hud.playEarned,
      hud.playRating, hud.playWins, hud.playLosses, hud.playDraws,
      hud.playStreak, hud.playBestStreak,
      hud.ownedPlayCollection.join(","),
      Object.entries(hud.gambleItems).map(([k, v]) => `${k}:${v}`).join(","),
      hud.shopUnlocked ? 1 : 0,
      hud.interact, hud.emoteName, hud.bubble ? 1 : 0,
      hud.altarLv, hud.quality,
      Math.round(hud.fps / (this.flat ? 10 : 5)),
      hud.weapon, hud.ownedWeapons.join(","),
      Object.entries(hud.weaponLv).map(([k, v]) => `${k}:${v}`).join(","),
      hud.hpLv, hud.inArena ? 1 : 0, hud.duelUnlocked ? 1 : 0, hud.hp, hud.pvpKills, hud.pvpDeaths,
      hud.pvpScore, hud.arenaCount, Math.ceil(hud.respawnIn * 2),
      hud.arenaMode, hud.weaponRule, hud.teamSize, hud.rating, hud.ratedWins,
      hud.ratedLosses, hud.matchState, hud.opponentName, hud.opponentRating,
      hud.onlineLocked ? 1 : 0, hud.crouching ? 1 : 0, hud.glideAuto ? 1 : 0, hud.bondStage,
      hud.matchScore, hud.countdown, hud.waitIn, hud.specMode, hud.specTarget,
      hud.specZoom, hud.weapon2, hud.bootsLv, hud.featherLv,
      hud.cpuDifficulty, hud.cpuCount, hud.lapPayout, Math.round(hud.lapPerMin),
      Math.round(hud.renderScale * 50), Math.round(hud.drawMs), hud.cacheTiles,
      // owned AND on/off: without the on bit, toggling
      // 二段/ダッシュ/etc changed nothing on screen until
      // some unrelated HUD field moved — only 滑空 (via
      // glideAuto above) looked switchable
      hud.abilities.map((a) => (a.owned ? (a.on ? 2 : 1) : 0)).join(""),
      hud.bulk
        ? `${hud.bulk.kind}:${hud.bulk.ref}:${hud.bulk.current}:` +
          hud.bulk.options.map((o) => `${o.count}/${o.total}/${o.affordable ? 1 : 0}`).join(",")
        : "", 
      hud.rebirthPerks.map((p) => p.lv).join(","),
      hud.inCourse ? Math.floor(hud.timer * 10) : 0,
      hud.inCourse ? Math.round(hud.progress * 50) : 0,
    ].join("|");
    if (hudKey === this.lastHudKey) return;
    this.lastHudKey = hudKey;
    this.cb.onHud(hud);
  }

  // ----- rendering -----
  private draw() {
    const cssW = this.cssW || window.innerWidth;
    const cssH = this.cssH || window.innerHeight;
    // Resolution follows the quality setting. きれいMAX is
    // the gaming-PC mode: 200% supersampling over the
    // device pixel ratio, up to 4x total — a 4K-class
    // canvas (3840px wide and beyond on a large window,
    // ~18-megapixel budget) so every edge, sign and strand
    // of fur stays razor sharp. It never adapts down —
    // frame rate is the player's hardware to provide,
    // exactly as a PC game's ultra preset works.
    const q = this.save.quality;
    // 自動 may use up to 1.5x device pixels — on a retina
    // screen that is the difference between soft and crisp,
    // and the work-driven governor sheds scale the moment
    // the device cannot hold it. 軽量/パフォーマンス stay
    // at or below native: their promise is frame rate.
    const dprCap =
      q === "light" ? 1 : q === "performance" ? 1
      : q === "normal" ? 1.25 : q === "pretty" ? 4 : 1.5;
    const rawDpr = q === "pretty"
      ? Math.min(dprCap, (window.devicePixelRatio || 1) * PRETTY_SCALE)
      : Math.min(dprCap, window.devicePixelRatio || 1) * this.autoScale;
    let dpr = Math.max(0.3, Math.round(rawDpr * 100) / 100);
    if (q !== "pretty") {
      // hard pixel budgets per mode: パフォーマンス
      // ~0.4MP (flat shapes, big text), 軽量 ~0.6MP with
      // its backdrop and sprites, 普通 ~1.3MP, 自動
      // ~1.6MP. A big Linux window at native resolution
      // was the single largest cost in 普通 — millions of
      // pixels of backdrop blit and translucent wash a
      // frame — and bilinear smoothing keeps the capped
      // picture soft, never mosaic; the governor sheds
      // further if frames actually miss.
      const budget = Math.sqrt(
        (q === "performance" ? 400_000
          : q === "light" ? 600_000
          : q === "normal" ? 1_300_000 : 1_600_000) /
          Math.max(1, cssW * cssH));
      dpr = Math.max(0.3, Math.min(dpr, Math.round(budget * 100) / 100));
    }
    if (q === "pretty") {
      const budget = Math.sqrt(18_000_000 / Math.max(1, cssW * cssH));
      dpr = Math.max(0.5, Math.min(dpr, Math.round(budget * 100) / 100));
    }
    this.lastDpr = dpr;
    const wpx = Math.round(cssW * dpr);
    const hpx = Math.round(cssH * dpr);
    if (this.canvas.width !== wpx || this.canvas.height !== hpx) {
      this.canvas.width = wpx;
      this.canvas.height = hpx;
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // smoothing stays on at every quality: nearest-neighbour
    // upscaling is what made 軽量 look like a mosaic, and the
    // bilinear filter costs far less than the pixels it saves
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = q === "pretty" ? "high" : "low";
    // a closer camera than before: the fox is big enough to read on a
    // phone, and the roomy stages scroll past instead of shrinking
    const scale = viewScale(cssW, cssH) *
      (this.spectating ? this.specZoom : 1);
    const viewW = cssW / scale;
    const viewH = cssH / scale;
    this.viewW = viewW;
    this.viewH = viewH;

    // lookahead follows velocity (not facing, which flips), and the
    // smoothing is time-based so it feels the same at any refresh
    // rate: quick to catch up, never lagging behind a dash
    // facing bias: at spawn the fox faces right and the frame
    // already shows the main route stretching right, workshop
    // behind on the left — the composition itself is the sign
    const lookX = Math.max(-110, Math.min(110,
      this.vx * 0.16 + (this.inArena ? 0 : this.facing * 72)));
    // spectating: frame the fighters, not the seat — their
    // midpoint, or the pit centre while nobody is fighting
    let focusX = this.px + PW / 2;
    let focusY = this.py + PH / 2;
    if (this.spectating) {
      // arrow keys / WASD roam free; they move only the
      // camera, never the seated fox
      const panX = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      const panY = (this.input.down ? 1 : 0) - (this.input.jump ? 1 : 0);
      if (panX || panY) {
        if (this.specMode !== "free") this.spectateSetMode("free");
        const sp = 950 / this.specZoom * this.frameDt;
        this.specX = Math.max(0, Math.min(FLOOR_W, this.specX + panX * sp));
        this.specY = Math.max(ARENA_Y - FLOOR_H,
          Math.min(ARENA_Y, this.specY + panY * sp));
      }
      const fighters = this.specFighters();
      const target = this.specMode === "follow"
        ? fighters.find((f) => f.id === this.specTargetId)
        : undefined;
      if (this.specMode === "free") {
        focusX = this.specX;
        focusY = this.specY;
      } else if (target) {
        focusX = target.cx + PW / 2;
        focusY = target.cy + PH / 2;
      } else if (fighters.length > 0) {
        focusX = fighters.reduce((a, f) => a + f.cx + PW / 2, 0) / fighters.length;
        focusY = fighters.reduce((a, f) => a + f.cy + PH / 2, 0) / fighters.length;
      } else {
        focusX = FLOOR_W / 2;
        focusY = ARENA_Y - 320;
      }
    }
    const targetX = focusX - viewW / 2 + (this.spectating ? 0 : lookX);
    // The camera never leaves the area the fox is in: each
    // floor (and the summit, arena and practice garden) is
    // its own frame, so scrolling never reveals the next
    // floor or a neighbouring area. Bounds are the area's
    // own extent; a view wider/taller than the area centres
    // on it instead of spilling over.
    const area = this.inPractice
      ? { x0: 0, x1: WORLD_W, y0: PRAC_Y - PRAC_H - 40, y1: PRAC_Y + 330 }
      : this.inArena
        ? { x0: 0, x1: FLOOR_W, y0: ARENA_Y - FLOOR_H - 40, y1: ARENA_Y + 330 }
        : (() => {
            const id = this.districtId;
            const F = id === 8 ? TOP_Y
              : id === 7 ? HIDDEN_Y
              : (STAGE_Y[Math.min(6, Math.max(1, id))] as number);
            const off = floorOff(id);
            return {
              // floor 1: hall west wing to the compact east
              // alcove's outer wall; other floors authored width
              x0: off,
              x1: off + (id === 1 ? HALL_W + 1960 : FLOOR_W),
              // seal ceiling is F-1062, glide ceilings F-1180:
              // F-1400 keeps the whole climb in frame while
              // the floor above (ground at F-1950) stays unseen
              y0: F - 1400,
              // the clamp may use the deep terrace slab
              // (340px) but never reach the floor below:
              // with the old F+80 the clamp shoved the
              // camera up until the upper block row sat
              // under the HUD; F+330 lets the framing
              // target seat the fox instead
              y1: F + 330,
            };
          })();
    const clampedX = area.x1 - area.x0 < viewW
      ? (area.x0 + area.x1 - viewW) / 2
      : Math.min(area.x1 - viewW, Math.max(area.x0, targetX));
    const lookY = Math.max(-60, Math.min(80, this.vy * 0.08));
    // Seat the fox so the workshop's upper block row is
    // either fully out of frame (standing on the ground:
    // card bottom 354px over the feet) or fully below the
    // HUD — never sliced by the top bar with its price
    // pill peeking under the buttons. That means the feet
    // sit ~336 world px from the frame top in low windows;
    // taller views keep the deeper framing for the climb.
    // Mid-height views (760..920 world px — a zoomed or
    // half-height window) used to seat the feet ~400px
    // from the top, slicing the workshop's upper block row
    // through its middle under the HUD buttons. Those
    // views seat the feet 522px down instead, so the whole
    // upper row (card top 454px over the feet) sits below
    // the top bar; shorter views keep it fully out of
    // frame, taller ones already show it whole.
    let seat = viewH > 920
      ? 0.66
      : viewH >= 760
        ? 500 / viewH
        : Math.max(0.42, Math.min(0.64, 314 / viewH));
    // On the workshop gallery or the climb itself, seat the
    // fox low so the next gold shelf — and the enclosure
    // roof beyond it — is actually in frame: the climb used
    // to start just past the top edge, so it read as if
    // there were no way up at all. Ground framing (and its
    // HUD clearance for the upper block row) is untouched.
    if (!this.inArena && !this.inPractice && this.districtId <= 6) {
      const F = STAGE_Y[this.districtId] as number;
      const localX = this.px + PW / 2 - floorOff(this.districtId) -
        (this.districtId === 1 ? HALL_W : 0);
      if (this.grounded && this.py + PH < F - 200 && localX < 1700)
        seat = Math.max(seat, 0.8);
    }
    const targetY = this.spectating
      ? focusY - viewH * 0.56
      : this.py + PH / 2 - viewH * seat + lookY;
    const clampedY = area.y1 - area.y0 < viewH
      ? (area.y0 + area.y1 - viewH) / 2
      : Math.min(area.y1 - viewH, Math.max(area.y0, targetY));
    const kx = 1 - Math.exp(-this.frameDt * 10);
    const ky = 1 - Math.exp(-this.frameDt * 9);
    this.camX += (clampedX - this.camX) * kx;
    this.camY += (clampedY - this.camY) * ky;
    if (Math.abs(clampedX - this.camX) > viewW) this.camX = clampedX;
    if (Math.abs(clampedY - this.camY) > viewH) this.camY = clampedY;
    // The fox is never off-screen. The area clamp keeps
    // neighbouring floors out of view, but a glide, a fall
    // between floors or a fast dash can carry the fox past
    // the area's edge — then the frame follows just far
    // enough to keep the fox inside a margin, and no more.
    if (!this.spectating) {
      const fx = this.px + PW / 2, fy = this.py + PH / 2;
      const mx = Math.min(120, viewW * 0.22);
      const my = Math.min(110, viewH * 0.2);
      if (fx < this.camX + mx) this.camX = fx - mx;
      if (fx > this.camX + viewW - mx) this.camX = fx - viewW + mx;
      if (fy < this.camY + my) this.camY = fy - my;
      if (fy > this.camY + viewH - my) this.camY = fy - viewH + my;
    }

    const theme = themeAt(this.py + PH);
    if (!this.bgTheme) this.bgTheme = theme;
    else if (theme !== this.bgTheme) {
      this.bgPrevTheme = this.bgTheme;
      this.bgTheme = theme;
      this.bgFade = 0;
    }
    if (this.bgFade < 1) {
      this.bgFade = Math.min(1, this.bgFade + this.frameDt / 4);
      if (this.bgFade >= 1) this.bgPrevTheme = null;
    }
    // late-floor blue wash (see lateFloorBlue): the target
    // is re-read from the real clock once a minute and the
    // wash eases toward it, so climbing into the blue
    // floors — or dusk arriving — never pops
    {
      const now = new Date();
      const minute = now.getHours() * 60 + now.getMinutes();
      if (minute !== this.blueMinute) {
        this.blueMinute = minute;
        this.blueTarget = lateFloorBlue(
          districtAt(this.py + PH).stageId,
          now.getHours() + now.getMinutes() / 60,
        );
      } else {
        // floor changes answer at once; only the clock waits
        const target = lateFloorBlue(
          districtAt(this.py + PH).stageId,
          now.getHours() + now.getMinutes() / 60,
        );
        if (Math.abs(target - this.blueTarget) > 0.02)
          this.blueTarget = target;
      }
      const k = 1 - Math.exp(-this.frameDt * 1.6);
      this.blueWash += (this.blueTarget - this.blueWash) * k;
      if (Math.abs(this.blueTarget - this.blueWash) < 0.002)
        this.blueWash = this.blueTarget;
    }
    if (this.light) {
      // 軽量 keeps each stage looking like itself: the
      // pre-painted backdrop tile (one blit), themed
      // terrain shapes, cached sprites for fox and pet,
      // a little sparkle. The late-floor blue washes over
      // it like the other illustrated modes.
      this.drawBackdropCrossfade(cssW, cssH, theme);
      if (this.blueWash > 0.004) {
        ctx.fillStyle = `rgba(28,78,190,${this.blueWash.toFixed(3)})`;
        ctx.fillRect(0, 0, cssW, cssH);
      }
    } else if (this.perf) {
      // パフォーマンス: no background whatsoever — one flat
      // white fill, so the dark platforms, characters-as-
      // shapes and text are the only things on screen. On
      // the late floors that fill takes a pale blue tint;
      // same one fill.
      ctx.fillStyle = this.blueWash > 0.004
        ? blendHex("#ffffff", "#d7e6ff", Math.min(0.6, this.blueWash * 2.4))
        : "#ffffff";
      ctx.fillRect(0, 0, cssW, cssH);
    } else if (this.flat) {
      // The light modes used to sit on one flat colour — cheap
      // but plain. Now the whole backdrop (sky gradient, sun
      // or moon glow, two hill silhouettes, clouds / stars /
      // crystals) is painted once per theme into a tile and
      // blitted with parallax: one image copy a frame, the
      // same cost class as the flat fill, but every stage
      // looks like itself again. パフォーマンス gets the same
      // tile painted plainer and darker, so text and shapes
      // stay the loudest thing on screen.
      this.drawBackdropCrossfade(cssW, cssH, theme);
    } else {
      // a real sky gradient (cached per theme and height): the
      // two flat bands it replaced left a hard seam across the
      // middle of the screen, which read as broken quality
      const skyGradOf = (t: Theme) => {
        const key = `${t.skyTop}|${t.far}|${t.skyBot}|${Math.round(cssH)}`;
        let grad = this.skyGrads.get(key);
        if (!grad) {
          if (this.skyGrads.size > 8) this.skyGrads.clear();
          grad = ctx.createLinearGradient(0, 0, 0, cssH);
          grad.addColorStop(0, t.skyTop);
          grad.addColorStop(0.52, t.far);
          grad.addColorStop(1, t.skyBot);
          this.skyGrads.set(key, grad);
        }
        return grad;
      };
      if (this.bgPrevTheme && this.bgFade < 1) {
        // floor change: old sky under, new sky fading in
        // over the same ~4 seconds as the backdrop tile
        ctx.fillStyle = skyGradOf(this.bgPrevTheme);
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.save();
        ctx.globalAlpha = this.bgFade;
        ctx.fillStyle = skyGradOf(theme);
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.restore();
      } else {
        ctx.fillStyle = skyGradOf(theme);
        ctx.fillRect(0, 0, cssW, cssH);
      }
    }
    if (!this.light && !this.perf && this.blueWash > 0.004) {
      ctx.fillStyle = `rgba(28,78,190,${this.blueWash.toFixed(3)})`;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    if (!this.perf && !(this.shed && (this.light || this.normal))) {
      // slow colour drift within the floor's own palette:
      // a translucent wash breathing between the theme's
      // accent and sky over ~90 seconds, so the background
      // is never quite the same colour twice. One fill.
      const drift = 0.5 + 0.5 * Math.sin(this.time * 0.07);
      const wash = blendHex(theme.accent, theme.skyBot, drift);
      const alpha = 0.05 + 0.035 * Math.sin(this.time * 0.045 + 1.3);
      ctx.fillStyle = hexA(wash, Math.max(0.015, alpha));
      ctx.fillRect(0, 0, cssW, cssH);
    }

    ctx.save();
    ctx.scale(scale, scale);
    if (!this.flat) this.drawBackdrop(viewW, viewH);
    const shX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const shY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    ctx.translate(-this.camX + shX, -this.camY + shY);

    // still scenery from the tile cache; only moving things
    // (blocks, lifts) paint live over it. パフォーマンス
    // skips the illustrated scenery entirely and paints
    // bare collision shapes instead.
    if (this.perf || this.light) this.drawPerfSolids(viewW);
    else this.drawPrettyStatic(viewW, viewH);
    this.drawDynamicSolids(viewW);
    this.drawProps(viewW);
    this.drawSealHall(viewW);
    this.drawDoors(viewW);
    this.drawKartDisplay(viewW);
    if (!this.perf && !this.light && this.camY + viewH > ARENA_Y - FLOOR_H) this.drawArenaDecor(viewW);
    if (!this.perf && !this.light && !this.shed) this.drawAltarDecor(viewW);
    this.drawGhosts();
    this.drawRivalGhost();
    this.drawOnlinePlayers();
    this.drawBots();
    if (!this.perf && !this.light && this.py + PH < TOP_Y + 320) this.drawNpc();
    if (!this.perf && this.save.pet !== "none") {
      if (!this.flat) {
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.beginPath();
        ctx.ellipse(this.petX + PW / 2, this.petY + PH + 4, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(this.petX + PW / 2, this.petY + PH / 2);
      ctx.rotate(this.petTilt);
      ctx.scale(
        (1 + this.petSquash * 0.16) * this.petEmoteScale.sx,
        (1 - this.petSquash * 0.16) * this.petEmoteScale.sy,
      );
      ctx.translate(-PW / 2, -PH / 2);
      if (!this.flat) {
        // きれいMAX: live vector art with the pet's own gait
        drawPet(ctx, this.save.pet, PW / 2, PH / 2, 46, this.petFacing,
          this.time, {
            speed: this.petSpeed,
            react: this.petReactKind,
            reactT: this.petReactT,
            phase: this.petPhase,
            pretty: true,
            emote: this.emoteActive,
          });
      } else {
        ctx.drawImage(this.petSprite(), PW / 2 - 40, PH / 2 - 40, 80, 80);
      }
      ctx.restore();
      if (this.pretty && this.petSpeed > 90) {
        // きれいMAX: the pet sheds a sparkle wake at speed
        ctx.fillStyle = "#ffe082";
        for (let i = 0; i < 4; i++) {
          ctx.globalAlpha = 0.65 - i * 0.14;
          star4(ctx,
            this.petX + PW / 2 - this.petFacing * (16 + i * 12),
            this.petY + PH / 2 + Math.sin(this.time * 11 + i * 1.8) * 7,
            4.4 - i * 0.7);
        }
        ctx.globalAlpha = 1;
      }
    }
    if (this.perf && (this.emoteActive || this.crouching) && this.save.pet !== "none") {
      ctx.save();
      ctx.translate(this.petX + PW / 2, this.petY + PH / 2);
      ctx.rotate(this.petTilt);
      ctx.scale(this.petEmoteScale.sx, this.petEmoteScale.sy);
      ctx.fillStyle = "#f48fb1";
      roundRect(ctx, -PW / 2 + 4, -PH / 2 + 14, PW - 8, PH - 14, 10);
      ctx.fill();
      ctx.fillStyle = "#0b0e18";
      ctx.fillRect(this.petFacing === 1 ? PW / 2 - 13 : -PW / 2 + 8, -PH / 2 + 24, 5, 7);
      ctx.restore();
    }
    this.drawPlayer();
    this.drawProjectiles();
    if (this.spectating)
      this.drawNameplate(this.px + PW / 2, this.py - 34, "観戦中", "#ce93d8", this.time < this.ownEmoteUntil && !this.emoteActive && !this.crouching ? this.ownEmote : "");
    else if (this.ownEmote && this.time < this.ownEmoteUntil &&
        !this.emoteActive && !this.crouching) {
      const ef = this.emoteFrame();
      this.drawNameplate(
        this.px + PW / 2 + (ef ? this.facing * ef.player.dx : 0),
        this.py - 34 + (ef ? ef.player.dy : 0),
        "", "#ffd93b", this.ownEmote,
      );
    }
    this.drawFx();
    ctx.restore();

    if (!this.flat) {
      // a soft vignette and warm grade: the last coat of paint
      const vKey = `${Math.round(cssW)}x${Math.round(cssH)}`;
      if (!this.vignetteGrad || this.vignetteGrad.key !== vKey) {
        const g = ctx.createRadialGradient(
          cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.42,
          cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.78,
        );
        g.addColorStop(0, "rgba(20,16,48,0)");
        g.addColorStop(1, "rgba(20,16,48,0.30)");
        this.vignetteGrad = { key: vKey, grad: g };
      }
      ctx.fillStyle = this.vignetteGrad.grad;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    this.drawBubble(cssW, cssH, scale);
    if (this.inArena) {
      // hurt vignette flash, hitmarker, KO feed (right side,
      // centre stays clear for the fight)
      if (this.hurtFlash > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.4, this.hurtFlash * 0.4);
        ctx.fillStyle = "#e53935";
        ctx.fillRect(0, 0, cssW, 14);
        ctx.fillRect(0, cssH - 14, cssW, 14);
        ctx.fillRect(0, 0, 14, cssH);
        ctx.fillRect(cssW - 14, 0, 14, cssH);
        ctx.restore();
      }
      if (this.time < this.hitmarkUntil) {
        const mx = cssW / 2;
        const my = cssH / 2;
        ctx.save();
        ctx.strokeStyle = "#ffd93b";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
          ctx.beginPath();
          ctx.moveTo(mx + dx * 7, my + dy * 7);
          ctx.lineTo(mx + dx * 14, my + dy * 14);
          ctx.stroke();
        }
        ctx.restore();
      }
      // arena minimap: the whole pit at a glance, top right
      // under the buttons — gold is you, blue allies, red
      // enemies, orange everyone in a free-for-all
      {
        const mw = 202;
        const mh = 76;
        const mx = cssW - mw - 12;
        const my = 134;
        const sx = mw / FLOOR_W;
        const sy = mh / 1000;
        const topY = ARENA_Y - 1000;
        ctx.save();
        ctx.fillStyle = "rgba(13,18,38,0.78)";
        roundRect(ctx, mx - 6, my - 22, mw + 12, mh + 44, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(227,197,101,0.8)";
        ctx.lineWidth = 1.6;
        roundRect(ctx, mx - 6, my - 22, mw + 12, mh + 44, 12);
        ctx.stroke();
        ctx.font = `900 14.5px ${FONT}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e3c565";
        ctx.fillText(`決闘場マップ ${this.matchScoreText()}`, mx, my - 11);
        ctx.fillStyle = "rgba(232,221,196,0.55)";
        for (const sol of this.scene.solids) {
          if (sol.y < topY || sol.y > ARENA_Y + 40) continue;
          if (sol.kind === "block" || sol.kind === "barrier") continue;
          ctx.fillRect(
            mx + sol.x * sx, my + (sol.y - topY) * sy,
            Math.max(1.5, sol.w * sx), Math.max(1.5, Math.min(sol.h, 60) * sy),
          );
        }
        // same colour+shape language as the field markers:
        // ally blue circle, enemy red triangle, me a gold
        // diamond — the map reads without colour alone
        const dot = (x: number, y: number, affil: Affiliation) => {
          this.drawAffilShape(
            mx + x * sx, my + (y - topY) * sy,
            affil === "self" ? 6 : 5.2, affil);
        };
        for (const b of this.bots) {
          if (b.dead) continue;
          dot(b.x + PW / 2, b.y + PH / 2, this.botAffiliation(b));
        }
        for (const f of this.pvpFighters.values()) {
          if (f.dead) continue;
          const pl = this.onlineRt.get(f.id);
          if (!pl) continue;
          dot(pl.cx + PW / 2, pl.cy + PH / 2,
            this.affiliationOf(f.team, f.spawnSlot ?? 0));
        }
        if (!this.spectating)
          dot(this.px + PW / 2, this.py + PH / 2, "self");
        // legend under the map, in the same shapes
        ctx.font = `900 13px ${FONT}`;
        ctx.textAlign = "left";
        const legend: [Affiliation, string][] =
          this.arenaMode === "team" || this.arenaMode === "teamCpu"
            ? [["ally", "味方"], ["enemy", "敵"], ["self", "自分"]]
            : [["enemy", "敵"], ["self", "自分"]];
        let lx = mx;
        for (const [affil, label] of legend) {
          this.drawAffilShape(lx + 6, my + mh + 10, 5.2, affil);
          ctx.fillStyle = "#f4ecd8";
          ctx.fillText(label, lx + 15, my + mh + 10.5);
          lx += 15 + ctx.measureText(label).width + 14;
        }
        ctx.restore();
      }
      // rated search: a quiet pill under the HUD, never a
      // giant number — the fox is free to move meanwhile
      if (this.waitingForOpponent()) {
        const text = this.ratedCancelPending
          ? "相手が見つからないのでCPU戦に切り替え中…"
          : `レートマッチ相手を探し中… あと${this.waitRemaining()}秒でCPU戦（動けるよ）`;
        ctx.save();
        // below the DOM top bar (two rows on phones) and
        // never wider than the screen
        let fs = 17.5;
        ctx.font = `900 ${fs}px ${FONT}`;
        if (ctx.measureText(text).width + 36 > cssW - 16) {
          fs = 14.5;
          ctx.font = `900 ${fs}px ${FONT}`;
        }
        const tw = Math.min(cssW - 16,
          ctx.measureText(text).width + 36);
        ctx.fillStyle = "rgba(49,27,77,0.85)";
        const pillY = cssW < 560 ? 198 : 148;
        roundRect(ctx, cssW / 2 - tw / 2, pillY, tw, 42, 21);
        ctx.fill();
        ctx.strokeStyle = "#c9a227";
        ctx.lineWidth = 2;
        roundRect(ctx, cssW / 2 - tw / 2, pillY, tw, 42, 21);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, cssW / 2, pillY + 22);
        ctx.restore();
      }
      // 3, 2, 1 — big and centre, only for the count
      if (this.countingDown()) {
        const n = Math.max(1, Math.min(3,
          Math.ceil(this.countdownUntil - this.time)));
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `900 92px ${FONT_DISPLAY}`;
        ctx.lineWidth = 10;
        ctx.strokeStyle = "rgba(29,43,69,0.9)";
        ctx.strokeText(String(n), cssW / 2, cssH / 2 - 40);
        ctx.fillStyle = "#ffd93b";
        ctx.fillText(String(n), cssW / 2, cssH / 2 - 40);
        ctx.font = `900 23px ${FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.strokeText(this.modeLabel(), cssW / 2, cssH / 2 + 24);
        ctx.fillText(this.modeLabel(), cssW / 2, cssH / 2 + 24);
        ctx.restore();
      }
      this.koFeed = this.koFeed.filter((f) => this.time < f.until);
      ctx.save();
      ctx.font = `800 15.5px ${FONT}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      this.koFeed.forEach((f, i) => {
        const w = ctx.measureText(f.text).width + 22;
        const y = 238 + i * 34;
        ctx.fillStyle = "rgba(49,27,77,0.78)";
        roundRect(ctx, cssW - 12 - w, y, w, 30, 15);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(f.text, cssW - 23, y + 16);
      });
      ctx.restore();
    }

    if (this.time < this.bannerUntil && this.banner) {
      const remain = this.bannerUntil - this.time;
      ctx.save();
      ctx.globalAlpha = Math.min(1, remain / 0.4);
      const bannerPx = this.flat ? 34 : 40;
      ctx.font = `900 ${bannerPx}px ${FONT_DISPLAY}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      // discovery banners are long; shrink to fit a phone width
      const rawW = ctx.measureText(this.banner).width;
      if (rawW + 56 > cssW - 24)
        ctx.font = `900 ${Math.max(20, Math.floor((bannerPx * (cssW - 80)) / rawW))}px ${FONT_DISPLAY}`;
      const tw = ctx.measureText(this.banner).width + 56;
      // anchored to the left edge under the top-left HUD column
      // (taller in a course, with its timer), so written things
      // stay out of the centre of the screen
      const bannerY = Math.min(cssH - 190,
        cssW < 560
          ? (this.activeCourseId ? 256 : 214)
          : (this.activeCourseId ? 194 : 156));
      ctx.fillStyle = "rgba(29,43,69,0.72)";
      roundRect(ctx, 12, bannerY, tw, this.flat ? 58 : 66, 29);
      ctx.fill();
      if (!this.flat) {
        ctx.strokeStyle = "rgba(255,217,59,0.85)";
        ctx.lineWidth = 2.5;
        roundRect(ctx, 13.5, bannerY + 1.5, tw - 3, 63, 28);
        ctx.stroke();
        const bg = ctx.createLinearGradient(40, 0, 40 + tw - 56, 0);
        bg.addColorStop(0, "#ffffff");
        bg.addColorStop(0.6, "#ffe082");
        bg.addColorStop(1, "#ffb74d");
        ctx.fillStyle = bg;
      } else {
        ctx.fillStyle = "#ffffff";
      }
      ctx.fillText(this.banner, 40, bannerY + (this.flat ? 30 : 34));
      ctx.restore();
    }
  }

  // Pre-painted backdrop tiles for the light modes: sky,
  // celestial glow, layered hills and theme dressing in one
  // 1024x512 image per theme (and a plainer, darker variant
  // for パフォーマンス). Painting happens once; a frame pays
  // one or two blits and gets a real sky for it.
  private backdropTiles = new Map<string, HTMLCanvasElement>();
  private backdropTile(theme: Theme): HTMLCanvasElement {
    const key = `${theme.motif}|${theme.skyTop}|${this.perf ? "perf" : "lite"}`;
    let tile = this.backdropTiles.get(key);
    if (tile) return tile;
    const [c, g] = makeCanvas(640, 320);
    g.scale(640 / 1024, 320 / 512);
    // 星屑大聖堂の身廊: ink stone walls, three pointed-arch
    // stained-glass windows in this floor's jewel colour, a
    // rose window, columns with gold capitals, and a marble
    // floor sheen at the foot. Painted once per theme; a
    // frame pays one blit.
    const wall = g.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, theme.skyTop);
    wall.addColorStop(0.62, theme.flat);
    wall.addColorStop(1, theme.deep);
    g.fillStyle = wall;
    g.fillRect(0, 0, 1024, 512);
    // ashlar stone courses, faint
    g.fillStyle = "rgba(255,255,255,0.045)";
    for (let y = 36; y < 512; y += 44) g.fillRect(0, y, 1024, 2);
    for (let x = 0; x < 1024; x += 128) g.fillRect(x, 0, 2, 512);
    const archWindow = (cx: number, top: number, w: number, h: number) => {
      const x0 = cx - w / 2, x1 = cx + w / 2, y1 = top + h;
      const path = () => {
        g.beginPath();
        g.moveTo(x0, y1);
        g.lineTo(x0, top + w * 0.72);
        g.quadraticCurveTo(x0, top + w * 0.16, cx, top);
        g.quadraticCurveTo(x1, top + w * 0.16, x1, top + w * 0.72);
        g.lineTo(x1, y1);
        g.closePath();
      };
      // halo of coloured light spilling from the glass
      const halo = g.createRadialGradient(cx, top + h * 0.45, 10, cx, top + h * 0.45, w * 1.5);
      halo.addColorStop(0, hexA(theme.accent, 0.34));
      halo.addColorStop(1, hexA(theme.accent, 0));
      g.fillStyle = halo;
      g.fillRect(cx - w * 1.5, top - 40, w * 3, h + 120);
      // glass: jewel gradient with diamond lattice panes
      path();
      const glass = g.createLinearGradient(0, top, 0, y1);
      glass.addColorStop(0, hexA(theme.accent, 0.95));
      glass.addColorStop(0.55, hexA(theme.skyBot, 0.92));
      glass.addColorStop(1, hexA(theme.far, 0.95));
      g.fillStyle = glass;
      g.fill();
      g.save();
      path();
      g.clip();
      g.strokeStyle = "rgba(10,12,24,0.55)";
      g.lineWidth = 3;
      for (let d = -h; d < w + h; d += 34) {
        g.beginPath();
        g.moveTo(x0 + d, y1);
        g.lineTo(x0 + d + h * 0.5, top);
        g.stroke();
        g.beginPath();
        g.moveTo(x0 + d, top);
        g.lineTo(x0 + d + h * 0.5, y1);
        g.stroke();
      }
      // bright panes scattered in the lattice
      for (let i = 0; i < 26; i++) {
        const px = x0 + rand(cx + i * 13) * w;
        const py = top + rand(cx * 2 + i * 7) * h;
        g.fillStyle = i % 4 === 0
          ? "rgba(255,236,170,0.75)" : "rgba(255,255,255,0.4)";
        g.beginPath();
        g.moveTo(px, py - 11);
        g.lineTo(px + 8, py);
        g.lineTo(px, py + 11);
        g.lineTo(px - 8, py);
        g.closePath();
        g.fill();
      }
      // central mullion and transom
      g.fillStyle = "rgba(10,12,24,0.8)";
      g.fillRect(cx - 3, top + 8, 6, h - 8);
      g.fillRect(x0, top + h * 0.52, w, 5);
      g.restore();
      // stone frame with a gold inner line
      path();
      g.strokeStyle = "rgba(232,221,196,0.85)";
      g.lineWidth = 7;
      g.stroke();
      path();
      g.strokeStyle = hexA(theme.trim, 0.9);
      g.lineWidth = 2.4;
      g.stroke();
    };
    archWindow(170, 58, 168, 392);
    archWindow(512, 30, 196, 430);
    archWindow(854, 58, 168, 392);
    // rose window high between the arches
    for (const cx of [341, 683]) {
      const cy = 96, r = 44;
      const halo = g.createRadialGradient(cx, cy, 4, cx, cy, r * 2.1);
      halo.addColorStop(0, hexA(theme.trim, 0.4));
      halo.addColorStop(1, hexA(theme.trim, 0));
      g.fillStyle = halo;
      g.fillRect(cx - r * 2.1, cy - r * 2.1, r * 4.2, r * 4.2);
      g.fillStyle = hexA(theme.accent, 0.9);
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(10,12,24,0.75)";
      g.lineWidth = 3.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        g.stroke();
        g.fillStyle = i % 2 ? "rgba(255,236,170,0.85)" : "rgba(255,255,255,0.55)";
        g.beginPath();
        g.arc(cx + Math.cos(a + 0.39) * r * 0.62, cy + Math.sin(a + 0.39) * r * 0.62, 8.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#fff3c4";
      star4(g, cx, cy, 13);
      g.strokeStyle = "rgba(232,221,196,0.9)";
      g.lineWidth = 6;
      g.beginPath(); g.arc(cx, cy, r + 3, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = hexA(theme.trim, 0.95);
      g.lineWidth = 2.2;
      g.beginPath(); g.arc(cx, cy, r + 8, 0, Math.PI * 2); g.stroke();
    }
    // columns between the windows, gold capitals
    for (const cx of [0, 341, 683, 1024]) {
      const grad = g.createLinearGradient(cx - 26, 0, cx + 26, 0);
      grad.addColorStop(0, "rgba(0,0,0,0.5)");
      grad.addColorStop(0.42, "rgba(232,221,196,0.28)");
      grad.addColorStop(0.58, "rgba(232,221,196,0.12)");
      grad.addColorStop(1, "rgba(0,0,0,0.55)");
      g.fillStyle = grad;
      g.fillRect(cx - 24, 150, 48, 362);
      g.fillStyle = hexA(theme.trim, 0.85);
      g.fillRect(cx - 30, 138, 60, 10);
      g.fillRect(cx - 30, 486, 60, 9);
      g.fillStyle = "rgba(232,221,196,0.5)";
      g.fillRect(cx - 30, 128, 60, 8);
    }
    // vault ribs sweeping over the top
    g.strokeStyle = "rgba(232,221,196,0.34)";
    g.lineWidth = 9;
    for (const cx of [170, 512, 854]) {
      g.beginPath();
      g.moveTo(cx - 190, 128);
      g.quadraticCurveTo(cx, -66, cx + 190, 128);
      g.stroke();
    }
    g.strokeStyle = hexA(theme.trim, 0.5);
    g.lineWidth = 2.4;
    for (const cx of [170, 512, 854]) {
      g.beginPath();
      g.moveTo(cx - 190, 136);
      g.quadraticCurveTo(cx, -58, cx + 190, 136);
      g.stroke();
    }
    // marble floor sheen along the foot
    const sheen = g.createLinearGradient(0, 452, 0, 512);
    sheen.addColorStop(0, "rgba(232,221,196,0)");
    sheen.addColorStop(1, "rgba(232,221,196,0.2)");
    g.fillStyle = sheen;
    g.fillRect(0, 452, 1024, 60);
    if (this.perf) {
      g.fillStyle = "rgba(6,8,20,0.2)";
      g.fillRect(0, 0, 1024, 512);
    }
    tile = c;
    this.backdropTiles.set(key, tile);
    return tile;
  }
  // floor-change crossfade: the old floor's tile under
  // the new one fading in over ~4 seconds (one extra
  // blit, only while the fade runs)
  private drawBackdropCrossfade(cssW: number, cssH: number, theme: Theme) {
    if (this.bgPrevTheme && this.bgFade < 1) {
      this.drawBackdropTile(cssW, cssH, this.bgPrevTheme);
      this.ctx.save();
      this.ctx.globalAlpha = this.bgFade;
      this.drawBackdropTile(cssW, cssH, theme);
      this.ctx.restore();
    } else {
      this.drawBackdropTile(cssW, cssH, theme);
    }
  }
  private drawBackdropTile(cssW: number, cssH: number, theme: Theme) {
    const ctx = this.ctx;
    const tile = this.backdropTile(theme);
    // one cropped blit covering exactly the screen: the
    // nave drifts at a tenth of camera speed behind the
    // action, and no pixel outside the screen is painted
    const th = cssH + 48;
    const tw = th * 2;
    const ox = -mod(this.camX * 0.1, tw);
    const oy = -24 - mod(this.camY * 0.04, 24);
    for (let x = ox; x < cssW; x += tw) {
      const dx = Math.max(0, x);
      const dw = Math.min(cssW, x + tw) - dx;
      if (dw <= 0) continue;
      ctx.drawImage(
        tile,
        ((dx - x) / tw) * tile.width, ((-oy) / th) * tile.height,
        (dw / tw) * tile.width, (cssH / th) * tile.height,
        dx, 0, dw, cssH,
      );
    }
  }
  private drawBackdrop(viewW: number, viewH: number) {
    // きれいMAX paints the same nave as the light modes,
    // then the living layer breathes over it
    const theme = themeAt(this.py + PH);
    this.drawBackdropCrossfade(viewW, viewH, theme);
    this.drawLivingBackdrop(viewW, viewH, theme);
  }

  // The living layer of the きれいMAX backdrop: everything
  // here moves on its own clock, so the world breathes
  // even when the fox stands still — drifting mist bands,
  // falling petals / snow / stardust per theme, shooting
  // stars over the night floors, aurora curtains with
  // shimmering rays, god rays from the sun, and a near
  // hill silhouette with trees sliding past in parallax.
  // Deterministic per particle (seeded rand + time), so
  // nothing swims or pops; counts are bounded for 4K.
  // one-off painted effects (mist, god-ray wedge) cached as
  // sprites: gradients are painted once, never per frame
  private fxSprites = new Map<string, HTMLCanvasElement>();
  private fxSprite(
    key: string,
    paint: (g: CanvasRenderingContext2D) => void,
    w: number,
    h: number,
  ): HTMLCanvasElement {
    let sprite = this.fxSprites.get(key);
    if (!sprite) {
      const [c, g] = makeCanvas(w, h);
      paint(g);
      sprite = c;
      this.fxSprites.set(key, sprite);
    }
    return sprite;
  }

  private drawLivingBackdrop(viewW: number, viewH: number, theme: Theme) {
    const ctx = this.ctx;
    const t = this.time;
    // shafts of stained light slanting from the windows,
    // slowly breathing — one painted wedge, blitted
    const wedge = this.fxSprite("cathedral-shaft", (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "rgba(255,240,200,0.16)");
      grad.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(74, 0);
      g.lineTo(128, 512);
      g.lineTo(0, 512);
      g.closePath();
      g.fill();
    }, 128, 512);
    for (let i = 0; i < 4; i++) {
      const x = mod(i * 430 - this.camX * 0.12, viewW + 520) - 260;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 0.4 + i * 1.7);
      ctx.drawImage(wedge, x, -30, 190, viewH + 90);
    }
    ctx.globalAlpha = 1;
    // dust motes drifting in the light
    for (let i = 0; i < 40; i++) {
      const fy = mod(rand(i * 41) * (viewH + 60) + t * (9 + rand(i * 7) * 12), viewH + 60) - 30;
      const fx = mod(
        rand(i * 53) * (viewW + 90) - this.camX * 0.18 +
          Math.sin(t * (0.5 + rand(i * 3) * 0.6) + i * 1.7) * 18,
        viewW + 90,
      ) - 45;
      ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 2.1));
      ctx.fillStyle = i % 4 === 0 ? "#ffe9a8" : "#f4ecd8";
      if (i % 6 === 0) star4(ctx, fx, fy, 3.6);
      else {
        ctx.beginPath();
        ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    void theme;
  }

  // ----- きれい static scenery tile cache -----
  // Static scenery tile cache, now for every quality — it used
  // to be きれいMAX-only, so the light modes repainted every
  // visible solid (ground lips, brick strata, cloud puffs, carved
  // icons) on every frame, which on a weak GPU was the frame
  // rate. A frame now pays a handful of image copies instead.
  // きれいMAX keeps small 320px tiles painted at 3x (at the
  // camera's closest zoom a 1x tile was upscaled 1.4x and every
  // edge went soft, which is exactly the blur MAX must not
  // have); 自動 paints 512px tiles at 1.5x, 軽量/パフォーマンス
  // at 1x — their adaptive resolution already sits below native,
  // so the tile is never the blurriest thing on screen, and text
  // (tags, bubbles, signs) still draws live and crisp on top.
  // Visible tiles are blitted with a source rectangle, so the
  // area painted is exactly the screen — no overdraw.
  private tileSize(): number {
    return this.flat ? 512 : 320;
  }
  private tileSS(): number {
    return this.save.quality === "pretty" ? 3
      : this.save.quality === "auto" ? 1.5 : 0.75;
  }
  private prettyTileKey(tx: number, ty: number): string {
    // scenery never appears or disappears with the fox's
    // position, so a tile depends only on the quality, what has
    // been discovered (star routes glow once found) and the crown
    return `${this.save.quality}|${tx},${ty}|${this.save.discovered.join(",")}|${this.save.crown ? 1 : 0}`;
  }
  private prettyTile(tx: number, ty: number): HTMLCanvasElement {
    const key = this.prettyTileKey(tx, ty);
    const hit = this.prettyTiles.get(key);
    if (hit) {
      this.prettyTileHits += 1;
      // LRU touch
      this.prettyTiles.delete(key);
      this.prettyTiles.set(key, hit);
      return hit;
    }
    this.prettyTileMisses += 1;
    const T = this.tileSize();
    const ss = this.tileSS();
    const [c, g] = makeCanvas(T * ss, T * ss);
    g.scale(ss, ss);
    g.translate(-tx * T, -ty * T);
    const realCtx = this.ctx;
    const realCamX = this.camX, realCamY = this.camY;
    const realViewW = this.viewW, realViewH = this.viewH;
    this.ctx = g;
    this.camX = tx * T;
    this.camY = ty * T;
    this.viewW = T;
    this.viewH = T;
    try {
      this.drawTowerDecor();
      this.drawSolids(T, true);
    } finally {
      this.ctx = realCtx;
      this.camX = realCamX;
      this.camY = realCamY;
      this.viewW = realViewW;
      this.viewH = realViewH;
    }
    this.prettyTiles.set(key, c);
    const cap = this.flat ? 22 : 36;
    while (this.prettyTiles.size > cap) {
      const oldest = this.prettyTiles.keys().next().value as string;
      this.prettyTiles.delete(oldest);
    }
    return c;
  }
  // パフォーマンス actor: one plain rounded shape with a
  // facing notch. No illustration, no sprite — position,
  // direction and identity colour are all that play needs.
  private drawPerfActor(x: number, y: number, facing: 1 | -1, color: string) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 8, PW - 4, PH - 8, 10);
    ctx.fill();
    // dark outline so pale identity colours read on white
    ctx.strokeStyle = "rgba(20,26,40,0.85)";
    ctx.lineWidth = 2.4;
    roundRect(ctx, x + 2, y + 8, PW - 4, PH - 8, 10);
    ctx.stroke();
    ctx.fillStyle = "#141a28";
    ctx.fillRect(facing === 1 ? x + PW - 12 : x + 8, y + 20, 5, 7);
  }

  // Floor language, the same on every floor and in every
  // quality mode: a floor ↓ drops through is always a THIN
  // sky-blue glass shelf with downward chevrons under it
  // and nothing holding it up; a floor ↓ cannot drop
  // through is always THICK opaque stone/marble with a
  // warm ivory top, a dark underside and corbels. Gold
  // only ever marks the way up (chevrons/stars on glass,
  // or the top band of a thick stone landing) — it never
  // turns a drop-through shelf into a gold slab that
  // looks like stone. One fresh ↓ press still drops
  // exactly one shelf, so the fox never plunges a stage.
  private drawDropMarks(
    x: number, y: number, w: number, color: string, step = 46,
  ) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    const n = Math.max(1, Math.floor((w - 16) / step));
    for (let i = 0; i < n; i++) {
      const cx = x + ((i + 0.5) / n) * w;
      ctx.moveTo(cx - 9, y);
      ctx.lineTo(cx + 9, y);
      ctx.lineTo(cx, y + 10);
      ctx.closePath();
    }
    ctx.fill();
  }

  // パフォーマンス terrain: bare collision shapes on the
  // void. Solid ground is a dark slab with a bright top
  // edge, one-way shelves are a single bright bar, star
  // shelves keep their hidden-until-near rule, barriers
  // spell out what opens them. Nothing decorative.
  private drawPerfSolids(viewW: number) {
    const ctx = this.ctx;
    const left = this.camX - 80;
    const right = this.camX + viewW + 80;
    const top = this.camY - 120;
    const bottom = this.camY + this.viewH + 120;
    const cell = 160;
    const stamp = ++this.candStamp;
    const visible = this.visibleBuf;
    visible.length = 0;
    for (let gx = Math.floor(left / cell); gx <= Math.floor(right / cell); gx++)
      for (let gy = Math.floor(top / cell); gy <= Math.floor(bottom / cell); gy++) {
        const bucket = this.solidGrid.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (const sol of bucket)
          if (sol.stamp !== stamp) { sol.stamp = stamp; visible.push(sol); }
      }
    visible.sort((a, b) => (a.idx ?? 0) - (b.idx ?? 0));
    for (const s of visible) {
      if (s.x + s.w < left || s.x > right || s.y > bottom || s.y + s.h < top) continue;
      if (!this.solidLive(s)) continue;
      if (s.kind === "block") continue; // blocks draw live with their tags
      if (s.kind === "barrier") {
        if (!this.barrierActive(s)) continue;
        // no boundary wall or outline is drawn — only the
        // sign naming what opens the way stays
        this.drawTextSign(
          s.icon ? this.iconLabel(s.icon) : "紋章",
          s.x + s.w / 2, Math.min(s.y + 40, s.y + s.h / 2),
        );
        continue;
      }
      if (s.star) {
        const known = s.starTo !== undefined && this.isDiscovered(s.starTo);
        const dx = Math.max(s.x - (this.px + PW / 2), this.px + PW / 2 - (s.x + s.w), 0);
        const dy = Math.abs(s.y - (this.py + PH / 2));
        const near = Math.hypot(dx, dy);
        ctx.save();
        ctx.globalAlpha = known ? 1 : 0.14 + 0.5 * Math.max(0, 1 - near / 420);
        ctx.fillStyle = this.perf ? "#b8860b" : "#e3c565";
        ctx.fillRect(s.x, s.y, s.w, 6);
        ctx.restore();
        continue;
      }
      if (s.kind === "seal") {
        // the enclosure as plain terrain: a dark stone slab
        // with a bright walking top on the roof. No outline,
        // no leading, no boundary line of any kind
        ctx.fillStyle = "#2b3448";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        if (s.w > s.h) {
          ctx.fillStyle = "#e8ddc4";
          ctx.fillRect(s.x, s.y, s.w, 4);
        }
        continue;
      }
      if (s.kind === "cloud") {
        // drop-through shelf: a THIN sky-blue glass bar with
        // downward chevrons under it — the same read in
        // every mode. The climb's shelves keep the glass
        // (they drop through too) and wear gold chevrons
        // for the way up; they are never a gold slab.
        ctx.fillStyle = this.perf
          ? "rgba(2,119,189,0.75)" : "rgba(53,182,232,0.55)";
        ctx.fillRect(s.x, s.y, s.w, 8);
        ctx.fillStyle = this.perf ? "#0277bd" : "#bdf0ff";
        ctx.fillRect(s.x, s.y, s.w, 3);
        this.drawDropMarks(
          s.x, s.y + 10, s.w,
          s.climb ? (this.perf ? "#b8860b" : "#e3c565")
            : (this.perf ? "#0277bd" : "#35b6e8"),
        );
        if (s.entry) this.drawTextSign("↓おりる", s.x + s.w / 2, s.y + 34);
        continue;
      }
      // ground / brick / platform / ice: THICK opaque stone
      // with a warm top and a dark underside — ↓ never
      // drops through it. 軽量 tints it with the stage
      // theme so floors still read as themselves; a climb
      // landing's gold is only its top band, the body
      // stays stone so it cannot be mistaken for glass.
      const th = this.light ? (s.theme ?? themeAt(s.y + 10)) : null;
      ctx.fillStyle = s.kind === "ice" ? "#1d3448"
        : th ? th.ground : "#232c44";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = s.climb ? "#e3c565" : th ? th.groundTop : "#e8ddc4";
      ctx.fillRect(s.x, s.y, s.w, s.climb ? 7 : 5);
      if (s.h <= 40) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(s.x, s.y + s.h - 6, s.w, 6);
      }
      if (s.icon) {
        const gx = s.x + s.w / 2;
        const gy = s.h > 200 ? s.y + s.h - 72
          : s.h > 120 ? s.y + 58 : s.y + s.h / 2;
        this.drawTextSign(this.iconLabel(s.icon), gx, gy);
      }
    }
    // warp pads, spelled out
    for (const pad of ARENA_PADS) {
      if (pad.x < left || pad.x > right || pad.y < top || pad.y > bottom) continue;
      ctx.fillStyle = "#ce93d8";
      ctx.fillRect(pad.x - 34, pad.y - 6, 68, 6);
      this.drawTextSign("転送", pad.x, pad.y - 30);
    }
    // the star crown, spelled out
    if (TOP_Y > top - 300 && TOP_Y < bottom + 300) {
      ctx.fillStyle = this.save.crown ? "#8a6d1c" : "#e3c565";
      ctx.fillRect(SUMMIT_GOAL_X + -40, TOP_Y - 60, 80, 26);
      this.drawTextSign("ゴール・星冠", SUMMIT_GOAL_X, TOP_Y - 84);
    }
  }

  private drawPrettyStatic(viewW: number, viewH: number) {
    const ctx = this.ctx;
    const T = this.tileSize();
    const ss = this.tileSS();
    const x0 = this.camX, y0 = this.camY;
    const x1 = x0 + viewW, y1 = y0 + viewH;
    const tx0 = Math.floor(x0 / T), tx1 = Math.floor((x1 - 1) / T);
    const ty0 = Math.floor(y0 / T), ty1 = Math.floor((y1 - 1) / T);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const tile = this.prettyTile(tx, ty);
        const dx = Math.max(x0, tx * T);
        const dy = Math.max(y0, ty * T);
        const dw = Math.min(x1, tx * T + T) - dx;
        const dh = Math.min(y1, ty * T + T) - dy;
        if (dw <= 0 || dh <= 0) continue;
        ctx.drawImage(
          tile,
          (dx - tx * T) * ss, (dy - ty * T) * ss, dw * ss, dh * ss,
          dx, dy, dw, dh,
        );
      }
    // prefetch neighbouring tiles ahead of the camera, so
    // crossing a tile boundary never paints on the frame that
    // first needs it. MAX does not wait for headroom; the light
    // modes only prefetch when the measured work leaves room,
    // so prefetching itself never causes the hitch it prevents.
    if (this.prettyPrefetchCd > 0) this.prettyPrefetchCd -= 1;
    else if (!this.flat || this.drawEma + this.updateEma < 0.008) {
      this.prettyPrefetchCd = this.flat ? 8 : 5;
      const dirX = this.vx > 40 ? 1 : this.vx < -40 ? -1 : 0;
      const dirY = this.vy > 120 ? 1 : this.vy < -120 ? -1 : 0;
      const cand: [number, number][] = [];
      if (dirX) for (let ty = ty0; ty <= ty1; ty++) cand.push([dirX > 0 ? tx1 + 1 : tx0 - 1, ty]);
      if (dirY) for (let tx = tx0; tx <= tx1; tx++) cand.push([tx, dirY > 0 ? ty1 + 1 : ty0 - 1]);
      for (let ty = ty0 - 1; ty <= ty1 + 1; ty++)
        for (let tx = tx0 - 1; tx <= tx1 + 1; tx++) cand.push([tx, ty]);
      for (const [tx, ty] of cand) {
        if (!this.prettyTiles.has(this.prettyTileKey(tx, ty))) {
          this.prettyTile(tx, ty);
          break;
        }
      }
    }
  }
  // blocks and lifts: the only solids that move, drawn live
  // over the cached scenery in きれい
  private drawDynamicSolids(viewW: number) {
    const ctx = this.ctx;
    const left = this.camX - 160;
    const right = this.camX + viewW + 160;
    const top = this.camY - 220;
    const bottom = this.camY + this.viewH + 160;
    for (const b of this.scene.blocks) {
      if (b.x + BLOCK < left || b.x > right || b.y + BLOCK < top || b.y > bottom)
        continue;
      this.drawBlock(b);
    }
    for (const m of this.scene.movers) {
      if (m.cx + m.w < left || m.cx > right || m.cy > bottom || m.cy < top) continue;
      ctx.strokeStyle = "rgba(60,40,20,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(m.cx + 12, m.cy);
      ctx.lineTo(m.cx + 12, m.cy - 130);
      ctx.moveTo(m.cx + m.w - 12, m.cy);
      ctx.lineTo(m.cx + m.w - 12, m.cy - 130);
      ctx.stroke();
      // a lift is a drop-through floor too: the same thin
      // sky-blue glass with downward chevrons, never stone
      ctx.fillStyle = "rgba(53,182,232,0.5)";
      roundRect(ctx, m.cx, m.cy, m.w, 12, 5);
      ctx.fill();
      ctx.fillStyle = "#bdf0ff";
      ctx.fillRect(m.cx, m.cy, m.w, 4);
      this.drawDropMarks(m.cx, m.cy + 14, m.w, "#35b6e8");
    }
  }

  private drawTowerDecor() {
    const ctx = this.ctx;
    const top = this.camY - 100;
    const bottom = this.camY + this.viewH + 100;
    // a soft jewel wash per floor over the nave backdrop
    if (!this.decorFloors) {
      this.decorFloors = [
        ...ALL_COURSES.map((c) => ({
          y: c.floorY,
          theme: COURSE_THEMES[c.id] as Theme,
        })),
        { y: TOP_Y, theme: COURSE_THEMES[6] as Theme },
      ];
    }
    for (const f of this.decorFloors) {
      if (f.y < top || f.y - FLOOR_H > bottom) continue;
      let grad = this.decorGrads.get(f.y);
      if (!grad) {
        grad = ctx.createLinearGradient(0, f.y - FLOOR_H, 0, f.y);
        grad.addColorStop(0, hexA(f.theme.accent, 0.05));
        grad.addColorStop(1, hexA(f.theme.accent, 0.16));
        this.decorGrads.set(f.y, grad);
      }
      const vx0 = Math.max(0, this.camX - 60);
      const vx1 = Math.min(WORLD_W, this.camX + this.viewW + 60);
      ctx.fillStyle = grad;
      ctx.fillRect(vx0, f.y - FLOOR_H, vx1 - vx0, FLOOR_H);
    }
    // crypt stone between the entrance floor and the arena roof
    if (bottom > HUB_Y + 148 && top < ARENA_Y - FLOOR_H + 60) {
      ctx.fillStyle = "#141a24";
      const cryptBottom = Math.min(bottom, ARENA_Y - FLOOR_H + 60);
      ctx.fillRect(0, HUB_Y + 148, WORLD_W, cryptBottom - (HUB_Y + 148));
    }
    // no side walls or string-course lines at the world's
    // edges: area boundaries are never drawn as lines
    // the star crown on its pedestal
    if (TOP_Y > top - 300 && TOP_Y < bottom + 300) {
      ctx.fillStyle = "#e8ddc4";
      ctx.fillRect(SUMMIT_GOAL_X + -34, TOP_Y - 34, 68, 34);
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(SUMMIT_GOAL_X + -40, TOP_Y - 42, 80, 9);
      ctx.fillStyle = this.save.crown ? "#a8841c" : "#e3c565";
      ctx.beginPath();
      ctx.moveTo(SUMMIT_GOAL_X + -38, TOP_Y - 96);
      ctx.lineTo(SUMMIT_GOAL_X + -28, TOP_Y - 142);
      ctx.lineTo(SUMMIT_GOAL_X + -12, TOP_Y - 108);
      ctx.lineTo(SUMMIT_GOAL_X, TOP_Y - 152);
      ctx.lineTo(SUMMIT_GOAL_X + 12, TOP_Y - 108);
      ctx.lineTo(SUMMIT_GOAL_X + 28, TOP_Y - 142);
      ctx.lineTo(SUMMIT_GOAL_X + 38, TOP_Y - 96);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(SUMMIT_GOAL_X + -40, TOP_Y - 98, 80, 14);
      ctx.fillStyle = "#fff3c4";
      star4(ctx, SUMMIT_GOAL_X, TOP_Y - 116, 11);
      // the goal flag beside the pedestal, same red as
      // every course goal so the finish reads at a glance
      this.drawGoalFlag(SUMMIT_GOAL_X + 92, TOP_Y, "#e53935", "ゴール");
      if (this.perf) {
        ctx.font = `900 23px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("星冠", SUMMIT_GOAL_X, TOP_Y - 168);
      }
    }
  }

  // The course boundary itself is never drawn: no crimson
  // walls, no corner pillars, no leading, no trim line, in
  // any quality mode. The solids still block movement
  // exactly as before; the only guidance that stays is the
  // small 入口 plaque at the west foot, where the way in is.
  private drawSealHall(viewW: number) {
    if (this.inArena) return;
    const ctx = this.ctx;
    const left = this.camX - 80;
    const right = this.camX + viewW + 80;
    ctx.save();
    for (const c of ALL_COURSES) {
      const F = c.floorY;
      // floor 1's authored scene sits east of the gathering
      // hall, so its entrance does too
      const OX = floorOff(c.id) + (c.id === 1 ? HALL_W : 0);
      const SX0 = SEAL_X0 + OX;
      const top = F - SEAL_TOP;
      if (F < this.camY - 120 || top > this.camY + this.viewH + 160)
        continue;
      if (SX0 > left - 120 && SX0 < right + 120) {
        ctx.font = `900 ${this.perf ? 23 : 21}px ${FONT}`;
        const gLabel = "入口";
        const gw = this.textW(gLabel, ctx.font) + 34;
        // plaque at F-262..F-224: the old F-210 seat sat on
        // the eastmost lower block's name tag (tag top
        // F-183, reaching to the seal wall), covering its
        // right end on every floor. Up here it clears the
        // tag by 40px, the atelier gallery slab above
        // (bottom F-267) and the gate pier east of it.
        ctx.fillStyle = "rgba(29,43,69,0.82)";
        roundRect(ctx, SX0 - gw - 14, F - 262, gw, 38, 19);
        ctx.fill();
        ctx.fillStyle = "#e3c565";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(gLabel, SX0 - gw / 2 - 14, F - 242);
      }
    }
    ctx.restore();
  }

  // Doors and stalls: an arched doorway with its name over
  // it, the gathering hall's shop / exchange / mirror /
  // duel gate dressed as their own furniture, and a prompt
  // chip over whichever one is in reach. Plain shapes and
  // large labels in パフォーマンス.
  private drawDoors(viewW: number) {
    if (this.inArena) return;
    const ctx = this.ctx;
    const left = this.camX - 140;
    const right = this.camX + viewW + 140;
    const top = this.camY - 200;
    const bottom = this.camY + this.viewH + 120;
    for (const d of this.scene.doors) {
      if (d.x < left || d.x > right || d.y < top || d.y > bottom)
        continue;
      const near = this.nearDoor === d;
      ctx.save();
      if (this.perf) {
        ctx.fillStyle = near ? "#e3c565" : "#37474f";
        ctx.fillRect(d.x - 26, d.y - 96, 52, 96);
        ctx.fillStyle = "#0b0e18";
        ctx.fillRect(d.x - 18, d.y - 84, 36, 84);
      } else if (d.kind === "race") {
        // no door body: the display kart and its banner
        // (drawKartDisplay) are the gate furniture; only
        // the name plate and the near frame mark it
      } else if (d.kind === "shop") {
        // striped awning stall with a counter
        ctx.fillStyle = "#5d4037";
        ctx.fillRect(d.x - 52, d.y - 44, 104, 44);
        ctx.fillStyle = "#8d6e63";
        ctx.fillRect(d.x - 58, d.y - 52, 116, 10);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? "#f4ecd8" : "#8e4a7a";
          ctx.beginPath();
          ctx.moveTo(d.x - 62 + i * 21, d.y - 92);
          ctx.lineTo(d.x - 52 + i * 21, d.y - 112);
          ctx.lineTo(d.x - 31 + i * 21, d.y - 112);
          ctx.lineTo(d.x - 41 + i * 21, d.y - 92);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#4e342e";
        ctx.fillRect(d.x - 56, d.y - 92, 6, 48);
        ctx.fillRect(d.x + 50, d.y - 92, 6, 48);
        drawIcon(ctx, "starbow", d.x - 26, d.y - 70, 34, "#5d4037", "#f57c00");
        drawIcon(ctx, "bokken", d.x + 24, d.y - 70, 34, "#5d4037", "#f57c00");
      } else if (d.kind === "play") {
        // the play corner: a striped tent over a counter
        // with a rod, a target and a ball on it
        ctx.fillStyle = "#5d4037";
        ctx.fillRect(d.x - 52, d.y - 40, 104, 40);
        ctx.fillStyle = "#8d6e63";
        ctx.fillRect(d.x - 58, d.y - 48, 116, 10);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? "#f4ecd8" : "#2e7d32";
          ctx.beginPath();
          ctx.moveTo(d.x - 62 + i * 21, d.y - 88);
          ctx.lineTo(d.x - 52 + i * 21, d.y - 108);
          ctx.lineTo(d.x - 31 + i * 21, d.y - 108);
          ctx.lineTo(d.x - 41 + i * 21, d.y - 88);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#4e342e";
        ctx.fillRect(d.x - 56, d.y - 88, 6, 44);
        ctx.fillRect(d.x + 50, d.y - 88, 6, 44);
        // target rings on the counter
        for (const [r, col] of [[16, "#e53935"], [11, "#ffffff"], [6, "#e53935"]] as const) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(d.x - 26, d.y - 66, r, 0, Math.PI * 2);
          ctx.fill();
        }
        drawIcon(ctx, "coin", d.x + 24, d.y - 66, 32, "#8d5a00", "#ffb300");
      } else if (d.kind === "trade") {
        // exchange board: pinned notices and a coin scale
        ctx.fillStyle = "#4e342e";
        ctx.fillRect(d.x - 6, d.y - 108, 12, 108);
        ctx.fillStyle = "#6d4c41";
        roundRect(ctx, d.x - 54, d.y - 150, 108, 76, 8);
        ctx.fill();
        ctx.strokeStyle = "#c9a227";
        ctx.lineWidth = 3;
        roundRect(ctx, d.x - 54, d.y - 150, 108, 76, 8);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? "#fff8e1" : "#ffe0b2";
          const nx = d.x - 44 + (i % 3) * 32;
          const ny = d.y - 140 + Math.floor(i / 3) * 34;
          ctx.fillRect(nx, ny, 24, 28);
          ctx.fillStyle = "#e53935";
          ctx.beginPath();
          ctx.arc(nx + 12, ny + 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        drawIcon(ctx, "coin", d.x, d.y - 58, 30, "#8d5a00", "#ffb300");
      } else if (d.kind === "wardrobe") {
        // a tall mirror in a gold frame, hat stand beside it
        ctx.fillStyle = "#c9a227";
        roundRect(ctx, d.x - 34, d.y - 142, 68, 142, 30);
        ctx.fill();
        const grad = ctx.createLinearGradient(
          d.x - 26, d.y - 134, d.x + 26, d.y - 10,
        );
        grad.addColorStop(0, "#e1f5fe");
        grad.addColorStop(0.5, "#b3e5fc");
        grad.addColorStop(1, "#81d4fa");
        ctx.fillStyle = grad;
        roundRect(ctx, d.x - 26, d.y - 134, 52, 126, 24);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(d.x - 14, d.y - 118);
        ctx.lineTo(d.x + 8, d.y - 44);
        ctx.stroke();
        drawIcon(ctx, "cap", d.x, d.y - 158, 36, "#5d4037", "#f57c00");
      } else if (d.kind === "arena") {
        // the duel gate: twin pillars, crossed swords, banner.
        // 88px wide in total — the old 128px gate stood on
        // top of the dash block beside it.
        const locked = !this.duelUnlocked();
        ctx.fillStyle = locked ? "#455a64" : "#6a1b9a";
        ctx.fillRect(d.x - 38, d.y - 150, 14, 150);
        ctx.fillRect(d.x + 24, d.y - 150, 14, 150);
        ctx.fillStyle = "#c9a227";
        ctx.fillRect(d.x - 44, d.y - 162, 88, 14);
        ctx.fillStyle = locked ? "rgba(20,24,40,0.92)" : "rgba(49,27,77,0.88)";
        ctx.fillRect(d.x - 24, d.y - 148, 48, 148);
        ctx.font = `900 26px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(locked ? "🔒" : "⚔", d.x, d.y - 92);
        if (locked)
          this.drawTextSign("3階から", d.x, d.y - 52);
      } else {
        // an arched doorway, warm light inside; a forward
        // door still locked by its floor clear is cold grey
        const lockedFwd = this.doorLocked(d);
        ctx.fillStyle = "#3e2723";
        ctx.beginPath();
        ctx.moveTo(d.x - 34, d.y);
        ctx.lineTo(d.x - 34, d.y - 84);
        ctx.quadraticCurveTo(d.x - 34, d.y - 124, d.x, d.y - 132);
        ctx.quadraticCurveTo(d.x + 34, d.y - 124, d.x + 34, d.y - 84);
        ctx.lineTo(d.x + 34, d.y);
        ctx.closePath();
        ctx.fill();
        const grad = ctx.createLinearGradient(0, d.y - 132, 0, d.y);
        grad.addColorStop(0, lockedFwd ? "#78909c" : near ? "#ffe082" : "#ffca28");
        grad.addColorStop(1, lockedFwd ? "#37474f" : "#ef6c00");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(d.x - 26, d.y);
        ctx.lineTo(d.x - 26, d.y - 82);
        ctx.quadraticCurveTo(d.x - 26, d.y - 114, d.x, d.y - 122);
        ctx.quadraticCurveTo(d.x + 26, d.y - 114, d.x + 26, d.y - 82);
        ctx.lineTo(d.x + 26, d.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#c9a227";
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(d.x - 34, d.y);
        ctx.lineTo(d.x - 34, d.y - 84);
        ctx.quadraticCurveTo(d.x - 34, d.y - 124, d.x, d.y - 132);
        ctx.quadraticCurveTo(d.x + 34, d.y - 124, d.x + 34, d.y - 84);
        ctx.lineTo(d.x + 34, d.y);
        ctx.stroke();
        if (lockedFwd) {
          ctx.font = `900 24px ${FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🔒", d.x, d.y - 72);
        } else {
          ctx.fillStyle = "#fff8e1";
          star4(ctx, d.x, d.y - 96, 9);
        }
      }
      ctx.restore();
      // name plate over every door / stall
      // the hall plates are staggered so none overlaps its
      // neighbour: ショップ rides high (its old -152 sat on
      // the wide 星屑グランプリ plate at -140), 取引所 sits
      // between, and the banner's bottom edge (-230) stays
      // clear of every plate top
      const plateY = d.kind === "trade" ? d.y - 172
        : d.kind === "arena" ? d.y - 176
        : d.kind === "wardrobe" ? d.y - 196
        : d.kind === "shop" ? d.y - 190
        : d.kind === "play" ? d.y - 140
        : d.kind === "race" ? d.y - 140
        : d.y - 152;
      // the duel gate already wears its lock on the gate
      // itself; a 🔒 in its plate widened it into the dash
      // block's card beside it
      this.drawTextSign(
        this.doorLocked(d) && d.kind !== "arena"
          ? `🔒 ${d.label}` : d.label, d.x, plateY);
      if (near) {
        // the prompt itself lives on the DOM button (bottom
        // right, always clear of the touch controls); in the
        // world a gold frame marks the door in reach, so no
        // chip ever covers a neighbouring plate or block
        ctx.save();
        ctx.strokeStyle = "#ffd93b";
        ctx.lineWidth = 3.4;
        const half = d.kind === "arena" ? 46
          : d.kind === "shop" ? 64
          : d.kind === "trade" ? 56
          : d.kind === "play" ? 64
          : d.kind === "race" ? 58
          : 36;
        const top = d.kind === "arena" ? d.y - 164
          : d.kind === "shop" ? d.y - 114
          : d.kind === "trade" ? d.y - 152
          : d.kind === "wardrobe" ? d.y - 144
          : d.kind === "play" ? d.y - 110
          : d.kind === "race" ? d.y - 118
          : d.y - 134;
        roundRect(ctx, d.x - half, top, half * 2, d.y - top, 10);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // ----- 星屑カートグランプリ: the kart race that shares
  // this world keeps a display kart in the gathering hall,
  // between the shop and the exchange, under its checkered
  // banner. Pure scenery — the tower's loop is untouched —
  // but the racer skin and mini kart pet in the shop are
  // its souvenirs. Drawn in every quality, flat shapes and
  // big lettering, so it reads even in パフォーマンス.
  private drawKartDisplay(viewW: number) {
    if (this.inArena) return;
    const ctx = this.ctx;
    const cx = 474;
    const fy = HUB_Y;
    if (cx + 380 < this.camX || cx - 380 > this.camX + viewW) return;
    if (fy < this.camY - 40 || fy - 300 > this.camY + this.viewH) return;
    ctx.save();
    // banner strung over the hall, clear of every door plate
    const bx0 = 170, bx1 = 778, by = fy - 258;
    ctx.strokeStyle = "rgba(38,50,56,0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx0, by - 26);
    ctx.quadraticCurveTo((bx0 + bx1) / 2, by - 8, bx1, by - 26);
    ctx.stroke();
    ctx.fillStyle = "#1d2b45";
    roundRect(ctx, bx0, by - 24, bx1 - bx0, 52, 10);
    ctx.fill();
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 3;
    roundRect(ctx, bx0, by - 24, bx1 - bx0, 52, 10);
    ctx.stroke();
    // checkered edges, top and bottom
    for (let i = 0; i < 38; i++)
      for (const ey of [by - 24, by + 20]) {
        ctx.fillStyle = i % 2 ? "#263238" : "#ffffff";
        ctx.fillRect(bx0 + 6 + i * 15.8, ey + 2, 15.8, 6);
      }
    ctx.font = `900 27px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f4ecd8";
    ctx.fillText("星屑カートグランプリ", (bx0 + bx1) / 2, by + 3);
    // pedestal with a checkered front
    ctx.fillStyle = "#37474f";
    roundRect(ctx, cx - 48, fy - 16, 96, 16, 4);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? "#263238" : "#ffffff";
      ctx.fillRect(cx - 44 + i * 7.4, fy - 12, 7.4, 8);
    }
    // the kart itself, parked facing east
    const ky = fy - 16; // pedestal top
    const wave = Math.sin(this.time * 6) * 2;
    ctx.strokeStyle = "#546e7a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 34, ky - 14);
    ctx.lineTo(cx - 36, ky - 66);
    ctx.stroke();
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#263238" : "#ffffff";
        ctx.fillRect(cx - 36 - (i + 1) * 5.5,
          ky - 66 + j * 6 + Math.sin(i * 1.1 + this.time * 7) * wave * 0.4,
          5.5, 6);
      }
    // rear wing on struts
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 30, ky - 26);
    ctx.lineTo(cx - 36, ky - 44);
    ctx.stroke();
    ctx.fillStyle = "#263238";
    roundRect(ctx, cx - 48, ky - 52, 34, 9, 3);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++)
      if (i % 2 === 0) ctx.fillRect(cx - 48 + i * 8.5, ky - 52, 8.5, 9);
    // seat and body
    ctx.fillStyle = "#37474f";
    roundRect(ctx, cx - 34, ky - 46, 13, 34, 5);
    ctx.fill();
    ctx.fillStyle = "#e53935";
    ctx.beginPath();
    ctx.moveTo(cx - 38, ky - 8);
    ctx.quadraticCurveTo(cx - 38, ky - 26, cx - 18, ky - 28);
    ctx.lineTo(cx + 14, ky - 25);
    ctx.quadraticCurveTo(cx + 38, ky - 22, cx + 42, ky - 12);
    ctx.quadraticCurveTo(cx + 42, ky - 4, cx + 30, ky - 3);
    ctx.lineTo(cx - 26, ky - 3);
    ctx.quadraticCurveTo(cx - 38, ky - 3, cx - 38, ky - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 4, ky - 27, 10, 24); // racing stripe
    ctx.fillStyle = "#ffd93b";
    star4(ctx, cx + 24, ky - 14, 7);
    // steering wheel
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(cx + 6, ky - 38, 8, 6, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 1, ky - 27);
    ctx.lineTo(cx + 6, ky - 38);
    ctx.stroke();
    // wheels on the pedestal
    for (const [wx, wr] of [[cx - 24, 14], [cx + 27, 12]] as const) {
      ctx.fillStyle = "#263238";
      ctx.beginPath();
      ctx.arc(wx, ky - wr, wr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eceff1";
      ctx.beginPath();
      ctx.arc(wx, ky - wr, wr * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      ctx.arc(wx, ky - wr, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // the 星屑グランプリ name plate is drawn by drawDoors
    // (this kart is the race gate), so no extra sign here
  }

  // ----- online play: other foxes, rival ghost, own stamp -----
  // Presence arrives a few times a second; each remote fox
  // keeps a smoothed position that chases the reported one, so
  // movement reads continuous between heartbeats. A fox that
  // teleports (course restart, floor change) snaps instead of
  // streaking across the tower.
  private onlineRt = new Map<
    string,
    OnlinePlayerView & {
      cx: number; cy: number; seenAt: number;
      vx: number; vy: number; // heartbeat-estimated velocity
      emoteStart: number; // local clock when their routine was first seen
    }
  >();
  private rivalGhost: RivalGhost | null = null;
  private ownEmote = "";
  private ownEmoteUntil = 0;

  setOnlinePlayers(players: OnlinePlayerView[]) {
    const now = performance.now();
    const alive = new Set<string>();
    for (const p of players) {
      alive.add(p.id);
      const cur = this.onlineRt.get(p.id);
      if (!cur) {
        this.onlineRt.set(p.id, {
          ...p, cx: p.x, cy: p.y, seenAt: now, vx: 0, vy: 0,
          emoteStart: p.emote ? now : 0,
        });
      } else {
        const jump = Math.hypot(p.x - cur.cx, p.y - cur.cy);
        const dtSeen = Math.max(0.05, (now - cur.seenAt) / 1000);
        if (jump <= 420) {
          // smoothed: heartbeat receipt jitter would
          // otherwise make the extrapolated fox judder
          const rvx = Math.max(-900, Math.min(900,
            (p.x - cur.x) / dtSeen));
          const rvy = Math.max(-1100, Math.min(1100,
            (p.y - cur.y) / dtSeen));
          cur.vx = cur.vx * 0.4 + rvx * 0.6;
          cur.vy = cur.vy * 0.4 + rvy * 0.6;
        } else { cur.vx = 0; cur.vy = 0; }
        const emoteStart = p.emote && p.emoteAt !== cur.emoteAt
          ? now
          : cur.emoteStart;
        Object.assign(cur, p, { seenAt: now, emoteStart });
        if (jump > 420) {
          cur.cx = p.x;
          cur.cy = p.y;
        }
      }
    }
    for (const id of [...this.onlineRt.keys()])
      if (!alive.has(id)) this.onlineRt.delete(id);
  }

  clearOnlinePlayers() {
    this.onlineRt.clear();
  }

  setRivalGhost(ghost: RivalGhost | null) {
    this.rivalGhost = ghost;
    if (ghost)
      this.toast(
        `ライバルゴースト「${ghost.name}」${ghost.time.toFixed(2)}秒と競争開始`,
      );
    this.emitHud();
  }

  rivalGhostInfo(): RivalGhost | null {
    return this.rivalGhost;
  }

  // the stamp bubble over the player's own fox; the app also
  // publishes it through the presence heartbeat
  showOwnEmote(text: string) {
    this.ownEmote = text;
    this.ownEmoteUntil = this.time +
      emoteFor(this.save.skin, this.save.pet).duration + 0.5;
    if (text) this.sfx("payout");
  }

  // everything the presence heartbeat publishes about this fox
  onlineSnapshot() {
    return {
      x: Math.round(this.px),
      y: Math.round(this.py),
      facing: this.facing,
      pose: this.crouching
        ? `crouch${this.bondStage}`
        : this.currentPose() as string,
      place: this.placeName(),
      skin: this.save.skin,
      pet: this.save.pet,
      hat: this.save.hat,
      outfit: this.save.outfit,
      // clamped to the server schema: uncapped upgrades must
      // never make the heartbeat itself invalid
      emblems: Math.min(100, this.emblems()),
      seals: Math.min(1000, this.sealsTotal()),
      rebirths: Math.min(1e6, this.save.rebirths),
      altarLv: Math.min(1e6, this.save.altarLv),
      crown: this.save.crown,
      discovered: Math.min(100, this.save.discovered.length),
      weapon: this.save.weapon,
      weaponLv: Math.min(80, this.save.weaponLv[this.save.weapon] ?? 0),
      maxHp: Math.min(100000, this.myMaxHp()),
      // a CPU fight is not the online arena: presence shows
      // the fox in the colosseum, but the server referee
      // never sees it as an online fighter
      inArena: this.inArena && this.onlineMode(),
      duelAtk: this.duelStats().atk,
      duelDef: this.duelStats().def,
      arenaMode: this.serverArenaMode(),
      arenaSession: this.arenaSession,
      // rated search timed out: ask the server to drop the
      // queue (only honoured while still waiting — a pairing
      // that lands first simply starts the match)
      ratedCancel: this.ratedCancelPending,
      // rated CPU fallback result, resent until the server
      // acks the settlement (undefined in every other mode)
      ratedCpuResult: this.ratedCpuResult || undefined,
      // economic power for the ranking: log10 of the purse
      // (plus lifetime earnings) and its short label
      ecoLog: Math.log10(Math.max(1, this.save.coins) +
        Math.max(0, this.save.lifeEarned) * 0.1),
      ecoLabel: fmtShort(this.save.coins),
    };
  }

  // who is who in the arena, from my seat: team modes split
  // by team, FFA makes everyone an enemy, 1v1 the other
  // fighter is the enemy. Spectating has no seat, so the
  // two sides take ally/enemy colours by team (or slot in
  // a 1v1) purely so the sides can be told apart.
  private affiliationOf(team: number | undefined, slot = 0): Affiliation {
    if (this.spectating) {
      if (this.arenaMode === "team" || this.arenaMode === "teamCpu")
        return team === 0 ? "ally" : "enemy";
      if (this.arenaMode === "ffa" || this.arenaMode === "ffaCpu")
        return "enemy";
      return slot % 2 === 0 ? "ally" : "enemy";
    }
    if (this.arenaMode === "team" || this.arenaMode === "teamCpu")
      return team === (this.cpuMode() ? 0 : this.myTeam)
        ? "ally" : "enemy";
    return "enemy";
  }
  private botAffiliation(b: (typeof this.bots)[number]): Affiliation {
    if (this.arenaMode === "teamCpu")
      return b.team === 0 ? "ally" : "enemy";
    return "enemy";
  }
  // the shape half of the marker: ally a filled circle,
  // enemy a downward triangle, self a diamond — drawn big
  // enough to read in パフォーマンス on a black field
  private drawAffilShape(
    cx: number, cy: number, r: number, affil: Affiliation,
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = AFFIL_COLOR[affil];
    ctx.strokeStyle = "rgba(10,14,28,0.9)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (affil === "ally") {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else if (affil === "enemy") {
      ctx.moveTo(cx - r, cy - r * 0.8);
      ctx.lineTo(cx + r, cy - r * 0.8);
      ctx.lineTo(cx, cy + r);
      ctx.closePath();
    } else {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    if (affil === "ally") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // underfoot ring in the affiliation colour, with the
  // shape repeated as ticks so the ring itself differs:
  // smooth for an ally, spiked triangles for an enemy,
  // diamond ticks for me
  private drawAffilRing(cx: number, feetY: number, affil: Affiliation) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = AFFIL_COLOR[affil];
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx, feetY + 6, 21, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (affil === "enemy") {
      ctx.fillStyle = AFFIL_COLOR.enemy;
      for (const dx of [-21, 0, 21]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx - 5, feetY + 2);
        ctx.lineTo(cx + dx + 5, feetY + 2);
        ctx.lineTo(cx + dx, feetY + 11);
        ctx.closePath();
        ctx.fill();
      }
    } else if (affil === "self") {
      for (const dx of [-21, 21])
        this.drawAffilShape(cx + dx, feetY + 6, 4.6, "self");
    }
    ctx.restore();
  }

  private drawNameplate(
    cx: number,
    topY: number,
    text: string,
    accent: string,
    emote: string,
    affil?: Affiliation,
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const key = `plate|${text}`;
    let w = this.textWidths.get(key);
    if (w === undefined) {
      if (this.textWidths.size > 240) this.textWidths.clear();
      w = ctx.measureText(text).width;
      this.textWidths.set(key, w);
    }
    const label = text;
    const pw = (affil ? w + 40 : w + 24);
    if (text) {
    ctx.fillStyle = affil === "enemy"
      ? "rgba(74,20,20,0.78)"
      : affil === "ally" ? "rgba(13,42,84,0.78)"
      : "rgba(29,43,69,0.62)";
    roundRect(ctx, cx - pw / 2, topY - 27, pw, 25, 12);
    ctx.fill();
    if (affil) {
      ctx.strokeStyle = AFFIL_COLOR[affil];
      ctx.lineWidth = 2.4;
      roundRect(ctx, cx - pw / 2, topY - 27, pw, 25, 12);
      ctx.stroke();
      this.drawAffilShape(cx - pw / 2 + 13, topY - 14.5, 6, affil);
    } else {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx - pw / 2 + 11, topY - 14.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, cx + (affil ? 10 : 5), topY - 14);
    }
    if (emote) {
      ctx.font = `900 17px ${FONT}`;
      const ekey = `emote|${emote}`;
      let ew = this.textWidths.get(ekey);
      if (ew === undefined) {
        ew = ctx.measureText(emote).width;
        this.textWidths.set(ekey, ew);
      }
      const bw = ew + 28;
      const by = topY - 72;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      roundRect(ctx, cx - bw / 2, by, bw, 33, 16);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 7, by + 32);
      ctx.lineTo(cx + 7, by + 32);
      ctx.lineTo(cx, by + 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1d2b45";
      ctx.fillText(emote, cx, by + 17.5);
    }
    ctx.restore();
  }

  private drawOnlinePlayers() {
    if (this.onlineRt.size === 0) return;
    const ctx = this.ctx;
    const now = performance.now();
    const k = 1 - Math.exp(-this.frameDt * 9);
    const maxDrawn = this.perf ? 6 : this.light ? 12 : 24;
    let drawn = 0;
    for (const p of this.onlineRt.values()) {
      // chase where the fox is heading, not where it was:
      // the reported position is already a heartbeat plus
      // half an RTT old on arrival, so extrapolate along
      // its velocity by that staleness (capped — a fox
      // that turned is chased back within a few frames).
      // Aiming at the drawn fox is then aiming at the
      // real one, which is the whole point in a duel.
      const ageSec = Math.max(0, (now - p.seenAt) / 1000);
      const leadX = Math.min(0.34, 0.13 + ageSec);
      const leadY = Math.min(0.22, 0.09 + ageSec * 0.7);
      const tx = p.x + Math.max(-120, Math.min(120, p.vx * leadX));
      const ty = p.y + Math.max(-95, Math.min(95, p.vy * leadY));
      p.cx += (tx - p.cx) * k;
      p.cy += (ty - p.cy) * k;
      if (drawn >= maxDrawn) continue;
      if (
        p.cx < this.camX - 110 || p.cx > this.camX + this.viewW + 110 ||
        p.cy < this.camY - 140 || p.cy > this.camY + this.viewH + 110
      ) continue;
      drawn += 1;
      const age = now - p.seenAt;
      const alpha = age > 3500 ? Math.max(0.15, 1 - (age - 3500) / 3500) : 1;
      const facing: 1 | -1 = p.facing < 0 ? -1 : 1;
      const skin = skinById(p.skin);
      // a remote fox mid-emote replays the same routine its
      // own screen is playing, pet and all — the pair's
      // skin+pet is all the choreography needs
      const eDur = emoteFor(p.skin, p.pet).duration;
      const eT = p.emote && p.emoteStart > 0
        ? (now - p.emoteStart) / 1000
        : 99;
      const eframe = eT < eDur
        ? emoteChoreography(p.skin, p.pet, eT / eDur)
        : null;
      // a remote fox crouched with its pet replays the same
      // なれ合い from the stage in its pose string; the
      // clock is local, the routine is the pair's own
      const bondMatch = /^crouch([0-4])$/.exec(p.pose);
      const bframe = !eframe && bondMatch
        ? bondChoreography(
            p.skin, p.pet,
            (BOND_STAGE_AT[Number(bondMatch[1])] as number) +
              (this.time % 2.4),
          )
        : null;
      const faceEff: 1 | -1 = eframe && eframe.player.flip
        ? (facing === 1 ? -1 : 1)
        : facing;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (!this.flat) {
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(p.cx + PW / 2, p.cy + PH + 5, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const petFrame = eframe?.pet.visible ? eframe.pet
        : bframe?.pet.visible ? bframe.pet : null;
      if (petFrame) {
        const q = petFrame;
        const petCx = p.cx + PW / 2 + facing * q.dx;
        const petCy = p.cy + PH / 2 + q.dy;
        ctx.save();
        ctx.translate(petCx, petCy);
        ctx.rotate(facing * q.rot);
        ctx.scale(q.sx, q.sy);
        if (this.perf) {
          ctx.fillStyle = "#f48fb1";
          roundRect(ctx, -PW / 2 + 4, -PH / 2 + 14, PW - 8, PH - 14, 10);
          ctx.fill();
        } else {
          drawPet(ctx, p.pet, 0, 0, 46,
            (facing * q.facing) as 1 | -1, this.time, {
              speed: 0, react: "jump", reactT: eT % 0.58,
              phase: this.time * 4,
              pretty: !this.flat, emote: true,
            });
        }
        ctx.restore();
      }
      ctx.save();
      const bodyFrame = eframe?.player ?? bframe?.player ?? null;
      if (!bodyFrame && this.inArena) {
        // attack motion on a remote body too: rolled
        // through its swing, leaned back from its kick
        const rswing = this.swings.find((w) => w.owner === p.id);
        const rflash = this.remoteFlashes.get(p.id);
        let rTilt = 0;
        if (rswing) {
          rTilt = this.swingBodyTilt(rswing, facing);
        } else if (rflash) {
          rTilt = -Math.sign(Math.cos(rflash.angle) || 1) *
            0.13 * this.recoilKick(rflash.at, rflash.weapon) *
            (1 + weaponTier(weaponById(rflash.weapon)) * 0.12);
        }
        if (rTilt !== 0) {
          ctx.translate(p.cx + PW / 2, p.cy + PH / 2);
          ctx.rotate(rTilt);
          ctx.translate(-(p.cx + PW / 2), -(p.cy + PH / 2));
        }
      }
      if (bodyFrame) {
        ctx.translate(p.cx + PW / 2, p.cy + PH / 2);
        ctx.translate(facing * bodyFrame.dx, bodyFrame.dy);
        ctx.rotate(facing * bodyFrame.rot);
        ctx.scale(bodyFrame.sx, bodyFrame.sy);
        ctx.translate(-(p.cx + PW / 2), -(p.cy + PH / 2));
      }
      if (this.perf) {
        const pf = this.inArena ? this.pvpFighters.get(p.id) : undefined;
        this.drawPerfActor(p.cx, p.cy, faceEff, pf
          ? AFFIL_COLOR[this.affiliationOf(pf.team, pf.spawnSlot ?? 0)]
          : "#69f0ae");
      } else if (this.light && !eframe && !bframe) {
        let sprites = this.ghostSprites.get(p.skin);
        if (!sprites) {
          sprites = makeGhostSprites(skin);
          this.ghostSprites.set(p.skin, sprites);
        }
        ctx.drawImage(
          sprites[facing === 1 ? 0 : 1] as HTMLCanvasElement,
          p.cx + PW / 2 - 36, p.cy + PH / 2 - 42, 72, 80,
        );
      } else {
        const pose = (eframe
          ? eframe.player.pose
          : bframe
            ? "crouch"
            : ["idle", "run", "skid", "jump", "fall", "double", "triple",
              "dash", "glide", "wallslide", "wallkick", "land",
              "crouch"].includes(p.pose)
              ? p.pose
              : "idle"
        ) as Pose;
        ctx.drawImage(
          this.charSprite(
            pose, pose === "glide", skin, faceEff, p.hat, p.outfit,
          ),
          p.cx + PW / 2 - 80, p.cy + PH / 2 - 80, 160, 160,
        );
      }
      ctx.restore();
      // a small ring underfoot marks a real player, never a
      // shadow fox; in the arena it carries the affiliation
      // (blue circle ally / red spiked enemy) instead
      const fighter = this.inArena ? this.pvpFighters.get(p.id) : undefined;
      const affil = fighter
        ? this.affiliationOf(fighter.team, fighter.spawnSlot ?? 0)
        : undefined;
      if (affil) this.drawAffilRing(p.cx + PW / 2, p.cy + PH, affil);
      else {
        ctx.strokeStyle = "rgba(67,160,71,0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(p.cx + PW / 2, p.cy + PH + 6, 19, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (fighter) {
        if (fighter.dead) ctx.globalAlpha = alpha * 0.35;
        else {
          const fdef = weaponById(fighter.weapon);
          const fswing = this.swings.find((w) => w.owner === p.id);
          const flash = this.remoteFlashes.get(p.id);
          const fkick = isMelee(fdef) || !flash
            ? 0
            : this.recoilKick(flash.at, fdef.id);
          // a melee blade emanates from the body at all
          // times, riding its swing sweep while it cuts;
          // a gun points where its last shot went while
          // the kick settles, then rests forward
          const baseAng = isMelee(fdef) && fswing
            ? this.swingSweep(fswing)
            : !isMelee(fdef) && flash && fkick > 0
              ? flash.angle
              : facing === 1 ? 0.12 : Math.PI - 0.12;
          const fCharge = !isMelee(fdef) && flash
            ? Math.min(1, (this.time - flash.at) / fdef.cd)
            : 1;
          const ang = isMelee(fdef)
            ? baseAng
            : baseAng -
              Math.sign(Math.cos(baseAng) || 1) *
                (fkick * (0.16 + weaponTier(fdef) * 0.03) +
                  this.chargeTilt(fdef, fCharge));
          const fRecoil = fkick * (6 + weaponTier(fdef) * 1.6);
          const fwx = isMelee(fdef)
            ? p.cx + PW / 2
            : p.cx + PW / 2 + Math.cos(ang) * 14;
          const fwy = isMelee(fdef)
            ? p.cy + PH / 2 + 8
            : p.cy + PH / 2 + 12 + Math.sin(ang) * 14;
          this.drawArm(
            p.cx + PW / 2 + facing * 7, p.cy + PH / 2 + 9,
            isMelee(fdef)
              ? fwx + Math.cos(ang) * 13
              : fwx - Math.cos(ang) * fRecoil,
            isMelee(fdef)
              ? fwy + Math.sin(ang) * 13
              : fwy - Math.sin(ang) * fRecoil,
            skin, facing,
          );
          if (isMelee(fdef) && fswing)
            this.drawSwingGhosts(fwx, fwy, fswing, fdef);
          this.drawWeapon(fwx, fwy, ang, fdef, fRecoil, isMelee(fdef));
          if (!isMelee(fdef))
            this.drawCharge(fwx, fwy, ang, fdef, fCharge);
          if (!isMelee(fdef) && fkick > 0 && flash)
            this.drawMuzzleFlash(
              fwx + Math.cos(ang) * (36 - fRecoil),
              fwy + Math.sin(ang) * (36 - fRecoil),
              flash.angle, fdef, fkick,
            );
        }
      }
      // no name and no bubble while a fox is emoting or
      // bonding — the action is the whole message
      if (!eframe && !bframe)
        this.drawNameplate(
          p.cx + PW / 2,
          p.cy - 34,
          p.crown ? `${p.name} ★` : p.name,
          affil ? AFFIL_COLOR[affil] : "#69f0ae",
          p.emote === "\u0001" ? "" : p.emote,
          affil,
        );
      if (affil && fighter && !fighter.dead) {
        const bob = this.perf ? 0 : Math.sin(this.time * 4 + p.cx * 0.01) * 2;
        this.drawAffilShape(p.cx + PW / 2, p.cy - 52 + bob, 7.5, affil);
      }
      if (fighter && !fighter.dead)
        this.drawHpBar(
          p.cx + PW / 2, p.cy - 14, fighter.hp, fighter.maxHp,
          false, affil);
      ctx.restore();
    }
  }

  private drawBots() {
    if (this.bots.length === 0) return;
    const ctx = this.ctx;
    for (const [bi, b] of this.bots.entries()) {
      if (
        b.x < this.camX - 120 || b.x > this.camX + this.viewW + 120 ||
        b.y < this.camY - 160 || b.y > this.camY + this.viewH + 160
      ) continue;
      const skin = skinById(b.skin);
      ctx.save();
      if (b.dead) ctx.globalAlpha = 0.3;
      else if (this.time < b.invulnUntil)
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(this.time * 16);
      // shadow + affiliation ring: an ally CPU is a blue
      // circle, an enemy a red spiked ring — never the same
      // red for both, which read as all-enemies in team play
      const affil = this.botAffiliation(b);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(b.x + PW / 2, b.y + PH + 5, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawAffilRing(b.x + PW / 2, b.y + PH, affil);
      const pose: Pose = !b.grounded
        ? b.vy < -60 ? "jump" : "fall"
        : this.time < b.crouchUntil ? "crouch"
        : Math.abs(b.vx) > 40 ? "run" : "idle";
      // body throws the swing / leans from the kick,
      // same motion language as the player's fox
      const bswing0 = this.swings.find(
        (w) => w.owner === `bot:${bi}`);
      let bTilt = 0;
      if (bswing0) {
        bTilt = this.swingBodyTilt(bswing0, b.facing);
      } else {
        bTilt = -Math.sign(Math.cos(b.lastShotAngle) || 1) *
          0.13 * this.recoilKick(b.lastShotAt, b.weapon) *
          (1 + weaponTier(weaponById(b.weapon)) * 0.12);
      }
      ctx.save();
      ctx.translate(b.x + PW / 2, b.y + PH / 2);
      ctx.rotate(bTilt);
      ctx.translate(-(b.x + PW / 2), -(b.y + PH / 2));
      if (this.perf)
        this.drawPerfActor(b.x, b.y, b.facing, AFFIL_COLOR[affil]);
      else ctx.drawImage(
        this.charSprite(pose, false, skin, b.facing),
        b.x + PW / 2 - 80, b.y + PH / 2 - 80, 160, 160,
      );
      ctx.restore();
      if (!b.dead) {
        const t = b.target >= 0 ? this.bots[b.target] : null;
        const tx = t && !t.dead ? t.x : this.px;
        const ty = t && !t.dead ? t.y : this.py;
        const bdef = weaponById(b.weapon);
        const bswing = this.swings.find(
          (w) => w.owner === `bot:${bi}`);
        // melee emanates from the body at all times,
        // pointed at its quarry and riding the sweep
        // while it cuts; a gun sits in the paw
        const bkick = isMelee(bdef)
          ? 0
          : this.recoilKick(b.lastShotAt, bdef.id);
        const baseAng = isMelee(bdef) && bswing
          ? this.swingSweep(bswing)
          : Math.atan2(ty - b.y, tx - b.x);
        const bCharge = isMelee(bdef)
          ? 1
          : Math.min(1, (this.time - b.lastShotAt) / bdef.cd);
        const ang = isMelee(bdef)
          ? baseAng
          : baseAng -
            Math.sign(Math.cos(baseAng) || 1) *
              (bkick * (0.16 + weaponTier(bdef) * 0.03) +
                this.chargeTilt(bdef, bCharge));
        const bRecoil = bkick * (6 + weaponTier(bdef) * 1.6);
        const bwx = isMelee(bdef)
          ? b.x + PW / 2
          : b.x + PW / 2 + Math.cos(ang) * 14;
        const bwy = isMelee(bdef)
          ? b.y + PH / 2 + 8
          : b.y + PH / 2 + 12 + Math.sin(ang) * 14;
        this.drawArm(
          b.x + PW / 2 + b.facing * 7, b.y + PH / 2 + 9,
          isMelee(bdef)
            ? bwx + Math.cos(ang) * 13
            : bwx - Math.cos(ang) * bRecoil,
          isMelee(bdef)
            ? bwy + Math.sin(ang) * 13
            : bwy - Math.sin(ang) * bRecoil,
          skin, b.facing,
        );
        if (isMelee(bdef) && bswing)
          this.drawSwingGhosts(bwx, bwy, bswing, bdef);
        this.drawWeapon(bwx, bwy, ang, bdef, bRecoil, isMelee(bdef));
        if (!isMelee(bdef))
          this.drawCharge(bwx, bwy, ang, bdef, bCharge);
        if (!isMelee(bdef) && bkick > 0)
          this.drawMuzzleFlash(
            bwx + Math.cos(ang) * (36 - bRecoil),
            bwy + Math.sin(ang) * (36 - bRecoil),
            b.lastShotAngle, bdef, bkick,
          );
      }
      this.drawNameplate(
        b.x + PW / 2, b.y - 34, b.name, AFFIL_COLOR[affil], "", affil);
      if (!b.dead) {
        const bob = this.perf ? 0 : Math.sin(this.time * 4 + b.x * 0.01) * 2;
        this.drawAffilShape(b.x + PW / 2, b.y - 52 + bob, 7.5, affil);
        this.drawHpBar(b.x + PW / 2, b.y - 14, b.hp, b.maxHp, false, affil);
      }
      ctx.restore();
    }
  }

  private drawRivalGhost() {
    const g = this.rivalGhost;
    if (!g || this.activeCourseId !== g.courseId || g.rec.length < 2) return;
    const ctx = this.ctx;
    // replay at the recording's own pace from the lap timer,
    // interpolating between the 0.08s samples
    const t = Math.min(this.timer, g.time);
    const fIdx = t / 0.08;
    const i0 = Math.min(g.rec.length - 1, Math.floor(fIdx));
    const i1 = Math.min(g.rec.length - 1, i0 + 1);
    const frac = Math.min(1, Math.max(0, fIdx - i0));
    const a = g.rec[i0] as number[];
    const b = g.rec[i1] as number[];
    const x = (a[0] ?? 0) + ((b[0] ?? 0) - (a[0] ?? 0)) * frac;
    const y = (a[1] ?? 0) + ((b[1] ?? 0) - (a[1] ?? 0)) * frac;
    const facing: 1 | -1 = (b[2] ?? a[2] ?? 1) < 0 ? -1 : 1;
    if (
      x < this.camX - 120 || x > this.camX + this.viewW + 120 ||
      y < this.camY - 150 || y > this.camY + this.viewH + 120
    ) {
      // off-screen rival: an edge arrow with the gap, so the
      // race is readable even when the ghost is out of frame
      const ahead = x > this.px;
      const ex = ahead ? this.camX + this.viewW - 54 : this.camX + 54;
      const ey = Math.max(
        this.camY + 90,
        Math.min(this.camY + this.viewH - 90, y + PH / 2),
      );
      ctx.save();
      ctx.fillStyle = "rgba(171,71,188,0.85)";
      ctx.beginPath();
      if (ahead) {
        ctx.moveTo(ex + 16, ey);
        ctx.lineTo(ex - 10, ey - 13);
        ctx.lineTo(ex - 10, ey + 13);
      } else {
        ctx.moveTo(ex - 16, ey);
        ctx.lineTo(ex + 10, ey - 13);
        ctx.lineTo(ex + 10, ey + 13);
      }
      ctx.closePath();
      ctx.fill();
      ctx.font = `900 15px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(g.name, ex, ey - 26);
      ctx.restore();
      return;
    }
    let sprites = this.ghostSprites.get(g.skin);
    if (!sprites) {
      sprites = makeGhostSprites(skinById(g.skin));
      this.ghostSprites.set(g.skin, sprites);
    }
    ctx.save();
    ctx.globalAlpha = this.timer > g.time ? 0.35 : 0.8;
    // violet halo: the rival is never confused with the pale
    // cyan shadow foxes who work for the player
    if (!this.perf) {
      ctx.strokeStyle = "rgba(206,147,216,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + PW / 2, y + PH + 6, 22, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.perf) this.drawPerfActor(x, y, facing, "#ce93d8");
    else ctx.drawImage(
      sprites[facing === 1 ? 0 : 1] as HTMLCanvasElement,
      x + PW / 2 - 36, y + PH / 2 - 42, 72, 80,
    );
    this.drawNameplate(
      x + PW / 2,
      y - 34,
      `${g.name} ${g.time.toFixed(2)}秒`,
      "#ce93d8",
      "",
    );
    ctx.restore();
  }

  private drawGhosts() {
    const ctx = this.ctx;
    // however many foxes are running, only a handful of painted
    // silhouettes per stage are drawn, spread around the lap, and
    // only the ones on screen (fewer still on 軽量）
    let sprites = this.ghostSprites.get(this.save.skin);
    if (!sprites) {
      sprites = makeGhostSprites(skinById(this.save.skin));
      this.ghostSprites.set(this.save.skin, sprites);
    }
    const maxDrawn = this.shed ? 1
      : this.perf ? 1 : this.light ? 2 : this.flat ? 4 : 22;
    let drawn = 0;
    ctx.globalAlpha = 0.55;
    // the silhouettes lap on the same real clock the coins do, so
    // they never look slower than the written lap time under lag
    const nowS = performance.now() / 1000;
    for (const gh of this.ghostsRt) {
      if (drawn >= maxDrawn) break;
      const count = this.save.ghosts[String(gh.courseId)] ?? 0;
      const shown = Math.min(count, 8);
      for (let i = 0; i < shown && drawn < maxDrawn; i++) {
        const phase = (nowS / this.ghostEconFor(gh.courseId).lap + i / shown) % 1;
        const pos = this.ghostPos(gh.courseId, phase);
        if (
          pos.x < this.camX - 80 || pos.x > this.camX + this.viewW + 80 ||
          pos.y < this.camY - 80 || pos.y > this.camY + this.viewH + 80
        ) continue;
        drawn += 1;
        const bob = this.perf ? 0 : Math.sin(nowS * 5 + i * 1.7) * 2;
        if (this.perf) this.drawPerfActor(pos.x, pos.y, pos.facing, "#7fd4ff");
        else {
          ctx.drawImage(
            sprites[pos.facing === 1 ? 0 : 1] as HTMLCanvasElement,
            pos.x + PW / 2 - 36, pos.y + PH / 2 - 42 + bob, 72, 80,
          );
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawSolids(viewW: number, staticOnly = false) {
    const ctx = this.ctx;
    const left = this.camX - 80;
    const right = this.camX + viewW + 80;
    const top = this.camY - 120;
    const bottom = this.camY + this.viewH + 120;
    // only the solids in the visible grid cells, in paint order —
    // the rest of the tower costs nothing per frame
    const cell = 160;
    const stamp = ++this.candStamp;
    const visible = this.visibleBuf;
    visible.length = 0;
    for (let gx = Math.floor(left / cell); gx <= Math.floor(right / cell); gx++)
      for (let gy = Math.floor(top / cell); gy <= Math.floor(bottom / cell); gy++) {
        const bucket = this.solidGrid.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (const sol of bucket)
          if (sol.stamp !== stamp) { sol.stamp = stamp; visible.push(sol); }
      }
    visible.sort((a, b) => (a.idx ?? 0) - (b.idx ?? 0));
    for (const s of visible) {
      if (s.x + s.w < left || s.x > right || s.y > bottom || s.y + s.h < top) continue;
      if (!this.solidLive(s)) continue;
      const theme = s.theme ?? themeAt(s.y + 10);
      if (s.kind === "block" && s.block) {
        if (!staticOnly) this.drawBlock(s.block);
        continue;
      }
      if (s.kind === "barrier") {
        if (!this.barrierActive(s)) continue;
        // no boundary wall or outline is drawn — only the
        // icon naming what opens the way stays
        if (s.icon) {
          if (this.perf) this.drawTextSign(this.iconLabel(s.icon), s.x + s.w / 2, s.y + 36);
          else drawIcon(ctx, s.icon, s.x + s.w / 2, s.y + 36, 30, "#0d3b4c", "#039be5");
        } else if (this.perf && s.h >= 40) {
          this.drawTextSign("紋章", s.x + s.w / 2, s.y + s.h / 2);
        } else if (s.h >= 40) {
          // emblem seal: shut until this stage is cleared and the next technique is owned
          for (const gy of [s.y + s.h / 2, s.y + s.h - 70]) {
            if (gy < s.y + 30) continue;
            ctx.fillStyle = "#ffd93b";
            ctx.beginPath();
            ctx.arc(s.x + s.w / 2, gy, 13, 0, Math.PI * 2);
            ctx.fill();
            drawIcon(ctx, "emblem", s.x + s.w / 2, gy, 21, "#5d4037", "#f57c00");
          }
        }
        continue;
      }
      if (s.kind === "seal") {
        // the enclosure as terrain, the same stone language
        // as every other slab: a marble-topped roof you can
        // stand and climb on, stone walls at its sides. No
        // crimson glass, no gold leading, no outline and no
        // boundary line is drawn, in any quality mode
        const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
        grad.addColorStop(0, theme.plat);
        grad.addColorStop(1, theme.deep);
        ctx.fillStyle = grad;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        if (s.w > s.h) {
          // the roof's walking surface
          ctx.fillStyle = theme.platTop;
          ctx.fillRect(s.x, s.y, s.w, 7);
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(s.x, s.y, s.w, 2.4);
        } else {
          // soft light down the wall's inner face
          ctx.fillStyle = "rgba(255,255,255,0.14)";
          ctx.fillRect(s.x + 3, s.y, 5, s.h);
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.fillRect(s.x + s.w - 6, s.y, 6, s.h);
        }
        continue;
      }
      if (s.kind === "ground") {
        // marble terrace: ivory checker inlay on the walking
        // surface, dark stone plinth with arch niches below,
        // a gold string course between them
        const gx0 = staticOnly ? s.x : Math.max(s.x, left);
        const gx1 = staticOnly ? s.x + s.w : Math.min(s.x + s.w, right);
        ctx.fillStyle = theme.ground;
        ctx.fillRect(gx0, s.y, gx1 - gx0, s.h);
        // arch niches in the plinth
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.beginPath();
        for (let ax = Math.floor(gx0 / 110) * 110 + 18; ax < gx1 - 40; ax += 110) {
          ctx.moveTo(ax, s.y + s.h - 12);
          ctx.lineTo(ax, s.y + 74);
          ctx.quadraticCurveTo(ax + 34, s.y + 34, ax + 68, s.y + 74);
          ctx.lineTo(ax + 68, s.y + s.h - 12);
          ctx.closePath();
        }
        ctx.fill();
        ctx.strokeStyle = hexA(theme.trim, 0.4);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let ax = Math.floor(gx0 / 110) * 110 + 18; ax < gx1 - 40; ax += 110) {
          ctx.moveTo(ax, s.y + s.h - 12);
          ctx.lineTo(ax, s.y + 74);
          ctx.quadraticCurveTo(ax + 34, s.y + 34, ax + 68, s.y + 74);
          ctx.lineTo(ax + 68, s.y + s.h - 12);
        }
        ctx.stroke();
        // checker inlay band
        const cellW = 46;
        for (let cx2 = Math.floor(gx0 / cellW) * cellW; cx2 < gx1; cx2 += cellW) {
          const dark = Math.round(cx2 / cellW) % 2 === 0;
          ctx.fillStyle = dark ? theme.plat : theme.groundTop;
          ctx.fillRect(Math.max(cx2, gx0), s.y - 8, Math.min(cellW, gx1 - cx2), 20);
        }
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(gx0, s.y - 8, gx1 - gx0, 3);
        ctx.fillStyle = theme.trim;
        ctx.fillRect(gx0, s.y + 12, gx1 - gx0, 3.4);
        ctx.fillStyle = hexA(theme.accent, 0.55);
        ctx.fillRect(gx0, s.y + 19, gx1 - gx0, 2);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(gx0, s.y + s.h - 12, gx1 - gx0, 12);
      } else if (s.star) {
        // barely there while the area above is still hidden —
        // a rumour of a shelf that only resolves as the fox
        // gets close — and glowing once that climb has been
        // cleared and the way is known. Baked tiles (staticOnly)
        // paint the far alpha; the proximity sparkle in
        // drawProps is what gives the route away up close.
        ctx.save();
        const known =
          s.starTo !== undefined && this.isDiscovered(s.starTo);
        const dx = Math.max(s.x - (this.px + PW / 2), this.px + PW / 2 - (s.x + s.w), 0);
        const dy = Math.abs(s.y - (this.py + PH / 2));
        const near = Math.hypot(dx, dy);
        ctx.globalAlpha = known
          ? 0.95
          : staticOnly
            ? 0.16
            : 0.14 + 0.5 * Math.max(0, 1 - near / 420);
        ctx.fillStyle = "#2a2138";
        roundRect(ctx, s.x, s.y, s.w, 15, 4);
        ctx.fill();
        ctx.fillStyle = "#e8ddc4";
        ctx.fillRect(s.x, s.y, s.w, 4);
        ctx.fillStyle = "#c9a227";
        ctx.fillRect(s.x + 4, s.y + 10, Math.max(0, s.w - 8), 2.6);
        if (known || near < 420) {
          ctx.fillStyle = "#e3c565";
          ctx.beginPath();
          for (let sx = s.x + 26; sx < s.x + s.w - 10; sx += 48)
            star4Path(ctx, sx, s.y + 26, 7);
          ctx.fill();
        }
        ctx.restore();
      } else if (s.kind === "cloud") {
        // Drop-through shelf, one read on every floor: THIN
        // sky-blue glass you can see through, a bright cyan
        // top edge, downward chevrons hanging under it, and
        // nothing holding it up. The climb's shelves are the
        // same glass (↓ drops through them too) with gold
        // chevrons and star marks for the way up — never a
        // gold slab, which read as solid stone.
        ctx.fillStyle = "rgba(53,182,232,0.38)";
        roundRect(ctx, s.x, s.y, s.w, 13, 4);
        ctx.fill();
        ctx.fillStyle = "#bdf0ff";
        ctx.fillRect(s.x, s.y, s.w, 4);
        ctx.strokeStyle = "rgba(14,116,164,0.95)";
        ctx.lineWidth = 2.2;
        roundRect(ctx, s.x + 1, s.y + 1, s.w - 2, 11, 4);
        ctx.stroke();
        ctx.fillStyle = "rgba(189,240,255,0.75)";
        ctx.beginPath();
        for (let mx = s.x + 34; mx < s.x + s.w - 12; mx += 46)
          ctx.rect(mx, s.y + 3, 2.4, 8);
        ctx.fill();
        this.drawDropMarks(
          s.x, s.y + 15, s.w, s.climb ? "#e3c565" : "#35b6e8",
        );
        if (s.climb) {
          ctx.fillStyle = "#8a6d1c";
          for (let sx = s.x + 30; sx < s.x + s.w - 12; sx += 52)
            star4(ctx, sx, s.y + 7, 4.5);
        }
      } else if (s.kind === "brick") {
        const stoneGrad = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h);
        stoneGrad.addColorStop(0, theme.platTop);
        stoneGrad.addColorStop(0.5, theme.plat);
        stoneGrad.addColorStop(1, theme.deep);
        ctx.fillStyle = stoneGrad;
        roundRect(ctx, s.x, s.y, s.w, s.h, 6);
        ctx.fill();
        {
          ctx.fillStyle = "rgba(0,0,0,0.18)";
          ctx.beginPath(); // mortar lines batched into one fill
          for (let y = s.y + 40; y < s.y + s.h - 8; y += 68)
            ctx.rect(s.x + 3, y, s.w - 6, 4);
          if (s.w > 120)
            for (let x = s.x + 60; x < s.x + s.w - 20; x += 72)
              ctx.rect(x, s.y + 4, 4, s.h - 8);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.28)"; // bevel light
          ctx.fillRect(s.x + 2, s.y + 2, 4, s.h - 4);
          ctx.fillStyle = "rgba(0,0,0,0.22)"; // bevel shade
          ctx.fillRect(s.x + s.w - 6, s.y + 2, 4, s.h - 4);
          ctx.fillStyle = "rgba(201,162,39,0.7)"; // gold studs
          ctx.beginPath();
          for (let y = s.y + 22; y < s.y + s.h - 10; y += 68) {
            ctx.arc(s.x + 10, y, 2.6, 0, Math.PI * 2);
            ctx.arc(s.x + s.w - 10, y, 2.6, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        if (s.w <= 20 && s.h > 400) {
          // the atelier screen: stained-glass diamonds
          for (let gy = s.y + 60; gy < s.y + s.h - 40; gy += 92) {
            ctx.fillStyle = hexA(theme.accent, 0.85);
            ctx.beginPath();
            ctx.moveTo(s.x + s.w / 2, gy - 26);
            ctx.lineTo(s.x + s.w - 2, gy);
            ctx.lineTo(s.x + s.w / 2, gy + 26);
            ctx.lineTo(s.x + 2, gy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "rgba(255,243,196,0.9)";
            star4(ctx, s.x + s.w / 2, gy, 6);
          }
        }
        const capGrad = ctx.createLinearGradient(0, s.y - 9, 0, s.y + 9);
        capGrad.addColorStop(0, theme.trim);
        capGrad.addColorStop(0.55, theme.accent);
        capGrad.addColorStop(1, theme.deep);
        ctx.fillStyle = capGrad;
        roundRect(ctx, s.x - 3, s.y - 9, s.w + 6, 17, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(s.x, s.y - 9, s.w, 3);
        if (s.icon) {
          // the technique that passes here, carved into the stone
          // (spelled out in パフォーマンス)
          const gx = s.x + s.w / 2;
          // tall rock (tunnel slabs, chimneys): the carving
          // sits near its foot, where the technique is used,
          // not up past the floor overhead
          const gy = s.h > 200 ? s.y + s.h - 72
            : s.h > 120 ? s.y + 58 : s.y + s.h / 2;
          if (this.perf) this.drawTextSign(this.iconLabel(s.icon), gx, gy);
          else ctx.drawImage(this.iconSprite(s.icon), gx - 22, gy - 22, 44, 44);
          if (s.icon === "wallkick") {
            // upward chevrons carved up the face: this wall
            // is for kicking up, all the way
            ctx.fillStyle = "rgba(227,197,101,0.85)";
            ctx.beginPath();
            for (let cy = s.y + 46; cy < s.y + s.h - 24; cy += 92) {
              ctx.moveTo(gx - 10, cy + 8);
              ctx.lineTo(gx + 10, cy + 8);
              ctx.lineTo(gx, cy - 8);
              ctx.closePath();
            }
            ctx.fill();
          }
        }
      } else {
        // Solid floor ↓ cannot drop through: a THICK opaque
        // marble slab — warm ivory top, dark stone body and
        // underside, pointed-arch corbels beneath. Nothing
        // about it is thin, blue or see-through, so it can
        // never be mistaken for the drop-through glass. The
        // climb's solid landings wear a gold top band only;
        // the body stays stone.
        ctx.fillStyle = theme.plat;
        roundRect(ctx, s.x, s.y, s.w, s.h, 4);
        ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fillRect(s.x + 2, s.y + s.h - 7, Math.max(0, s.w - 4), 7);
        ctx.fillStyle = s.climb ? "#e3c565" : theme.platTop;
        ctx.fillRect(s.x, s.y, s.w, s.climb ? 10 : 8);
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(s.x, s.y, s.w, 2.6);
        ctx.fillStyle = theme.trim;
        ctx.fillRect(s.x + 2, s.y + 8, Math.max(0, s.w - 4), 2.6);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        for (let px2 = s.x + 46; px2 < s.x + s.w - 14; px2 += 62)
          ctx.rect(px2, s.y + 11, 2.6, s.h - 12);
        ctx.fill();
        if (s.kind === "ice") {
          ctx.fillStyle = hexA(theme.accent, 0.5);
          ctx.beginPath();
          for (let px2 = s.x + 22; px2 < s.x + s.w - 10; px2 += 52) {
            ctx.moveTo(px2 - 6, s.y);
            ctx.lineTo(px2, s.y - 13);
            ctx.lineTo(px2 + 6, s.y);
            ctx.closePath();
          }
          ctx.fill();
        }
        ctx.fillStyle = theme.deep;
        ctx.beginPath();
        for (const bx of [s.x + 18, s.x + s.w - 18]) {
          ctx.moveTo(bx - 10, s.y + s.h);
          ctx.lineTo(bx + 10, s.y + s.h);
          ctx.quadraticCurveTo(bx + 4, s.y + s.h + 12, bx, s.y + s.h + 18);
          ctx.quadraticCurveTo(bx - 4, s.y + s.h + 12, bx - 10, s.y + s.h);
          ctx.closePath();
        }
        ctx.fill();
      }
    }
    if (staticOnly) return; // lifts move: never baked into a tile
    for (const m of this.scene.movers) {
      if (m.cx + m.w < left || m.cx > right || m.cy > bottom || m.cy < top) continue;
      ctx.strokeStyle = "rgba(60,40,20,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(m.cx + 12, m.cy);
      ctx.lineTo(m.cx + 12, m.cy - 130);
      ctx.moveTo(m.cx + m.w - 12, m.cy);
      ctx.lineTo(m.cx + m.w - 12, m.cy - 130);
      ctx.stroke();
      // drop-through glass, same language as every shelf
      ctx.fillStyle = "rgba(53,182,232,0.5)";
      if (this.flat) ctx.fillRect(m.cx, m.cy, m.w, 12);
      else {
        roundRect(ctx, m.cx, m.cy, m.w, 12, 5);
        ctx.fill();
      }
      ctx.fillStyle = "#bdf0ff";
      ctx.fillRect(m.cx, m.cy, m.w, 4);
      this.drawDropMarks(m.cx, m.cy + 14, m.w, "#35b6e8");
    }
  }

  // Everything a block sells, spelled out before paying: what it
  // does, how to use it, where it is needed, the price, and how far
  // the purse is from affording it.
  private blockInfo(b: BlockEnt): {
    title: string; label: string; lines: string[]; face: string;
    done: boolean; cost: number | null; status: string;
  } {
    const key = `${this.saveEpoch}:${b.kind}:${b.ref}:${b.floorY}`;
    const hit = this.infoCache.get(key);
    if (hit) {
      const coins = this.purse();
      const affordSame =
        hit.info.cost === null ||
        coins >= hit.info.cost === hit.coins >= hit.info.cost;
      // the shortfall line may lag ghost income briefly (repainting
      // the bubble for every drip was a hitch), but crossing the
      // price itself always shows at once
      const freshEnough =
        coins === hit.coins ||
        performance.now() - hit.at < (this.light ? 2000 : 1000);
      if (affordSame && freshEnough) return hit.info;
    }
    const info = this.blockInfoFresh(b);
    this.infoCache.set(key, { info, coins: this.purse(), at: performance.now() });
    return info;
  }

  private blockInfoFresh(b: BlockEnt): {
    title: string;
    label: string; // small name tag under the block
    lines: string[];
    face: string;
    done: boolean;
    cost: number | null;
    status: string;
  } {
    const afford = (cost: number, verb: string) =>
      this.purse() >= cost
        ? `${fmtNum(cost)}枚・頭で叩くと${verb}`
        : `${fmtNum(cost)}枚・あと${fmtNum(cost - this.purse())}枚足りない`;
    if (b.kind === "upgrade") {
      const def = abilityById(b.ref);
      const owned = this.ownedTech(def.id);
      const cost = owned ? null : this.price(def.cost);
      const stage = courseById(def.soldAt);
      const runs =
        cost !== null && this.purse() < cost
          ? `・約${Math.ceil((cost - this.purse()) / Math.max(1, this.clearBase(stage.id)))}周分`
          : "";
      return {
        title: `${def.name}の技`,
        label: def.name,
        lines: [`${def.desc}。${def.how}`],
        face: def.id,
        done: owned,
        cost,
        status: owned
          ? "覚えている"
          : `${afford(cost as number, "覚える")}${runs}`,
      };
    }
    if (b.kind === "perk") {
      const def = perkById(b.ref);
      const lv = this.perk(def.id);
      const cost = this.price(perkCost(def, lv));
      const combined = this.combinedPerkNote(def.id);
      return {
        title: `${def.name} Lv${lv}`,
        label: def.name,
        lines: [
          `${def.desc}。Lv${lv + 1}で合計 ${perkTotalText(def.id, lv + 1)}`,
          ...(combined ? [combined] : []),
        ],
        face: def.id,
        done: false,
        cost,
        status: afford(cost, `Lv${lv + 1}になる`),
      };
    }
    if (b.kind === "unit") {
      const c = courseById(Number(b.ref));
      const lv = this.unitLv(c.id);
      const cost = this.unitPrice(c.id, this.unitOwned(c.id));
      const nextBase = Math.round(
        (this.clearBase(c.id) * unitMul(lv + 1)) / unitMul(lv),
      );
      return {
        title: `報酬の刻印 Lv${lv}`,
        label: "報酬の刻印",
        lines: [
          `「${c.name}」の報酬 約${fmtNum(this.clearBase(c.id))}枚→Lv${lv + 1}で約${fmtNum(nextBase)}枚`,
          ...(this.rebirthPerkLv("kokuin") > 0
            ? [`刻印の記憶 Lv${fmtNum(this.rebirthPerkLv("kokuin"))}ぶんも上乗せ済み（両方掛かる）`]
            : []),
        ],
        face: "unit",
        done: false,
        cost,
        status: afford(cost, `Lv${lv + 1}になる`),
      };
    }
    if (b.kind === "ghostspeed") {
      const c = courseById(Number(b.ref));
      const lv = this.ghostSpeedOwned(c.id);
      const cost = this.price(ghostSpeedCost(c.id, lv));
      const perMin = (mul: number) =>
        (this.ghostPayout(c.id) * 60) / (this.lapTime(c.id) / mul);
      return {
        title: `影狐の速さ Lv${lv}`,
        label: "影狐の速さ",
        lines: [
          `影狐の速さ ${fmtMul(this.ghostMul(c.id))}→Lv${lv + 1}で${fmtMul(ghostSpeedMul(lv + 1))}・1体約${fmtRate(perMin(ghostSpeedMul(lv + 1)))}枚/分`,
        ],
        face: "ghostspeed",
        done: false,
        cost,
        status: afford(cost, `Lv${lv + 1}になる`),
      };
    }
    if (b.kind === "rebirth") {
      const gain = this.rebirthGain();
      return {
        title: this.save.rebirths > 0 ? `転生の祭壇（転生${this.save.rebirths}回）` : "転生の祭壇",
        label: "転生",
        lines: [
          `人生をリセット。星の欠片1個で全コイン+20%（いま${fmtMul(this.rebirthMul())}）`,
        ],
        face: "rebirth",
        done: false,
        cost: null,
        status:
          gain > 0
            ? `いま転生できる（星の欠片+${fmtNum(gain)}個）・頭で叩くと転生画面へ`
            : "条件：星の欠片1個以上（紋章1つ、または生涯400万枚で1個）。2階クリアは不要",
      };
    }
    const c = courseById(Number(b.ref));
    const hasBest = !!this.save.best[String(c.id)];
    const owned = this.save.ghosts[String(c.id)] ?? 0;
    const cost = this.ghostCost(c.id);
    const perMin = (this.ghostPayout(c.id) * 60) / this.ghostLap(c.id);
    return {
      title: `影狐 ${fmtNum(owned)}体`,
      label: "影狐",
      lines: [
        hasBest
          ? `最速${fmtLapSec(this.lapTime(c.id))}秒をなぞって自動周回・1周${fmtNum(this.ghostPayout(c.id))}枚・1体約${fmtRate(perMin)}枚/分`
          : `目安${c.par}秒で自動周回・1周${fmtNum(this.ghostPayout(c.id))}枚・1体約${fmtRate(perMin)}枚/分`,
      ],
      face: "ghost",
      done: false,
      cost,
      status: afford(cost, "1体呼ぶ"),
    };
  }

  private textW(text: string, font: string): number {
    const key = `${font}|${text}`;
    let w = this.textWidths.get(key);
    if (w === undefined) {
      if (this.textWidths.size > 240) this.textWidths.clear();
      this.ctx.font = font;
      w = this.ctx.measureText(text).width;
      this.textWidths.set(key, w);
    }
    return w;
  }

  // name tags and price pills are painted once per text and
  // blitted after — fillText every frame for every visible block
  // was a steady tax on weak GPUs
  private tagSprites = new Map<string, { c: HTMLCanvasElement; w: number; h: number; s: number }>();
  // technique medallions (carved into walls, floating as route
  // signs) are painted once per icon and blitted — their paths
  // were redrawn every frame for every visible wall and sign
  private iconSprites = new Map<string, HTMLCanvasElement>();
  private iconSprite(icon: string): HTMLCanvasElement {
    let sprite = this.iconSprites.get(icon);
    if (!sprite) {
      const [c, g] = makeCanvas(192, 192);
      g.scale(4, 4);
      g.fillStyle = "rgba(255,243,196,0.95)";
      g.beginPath();
      g.arc(24, 24, 21, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(93,64,55,0.65)";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(24, 24, 21, 0, Math.PI * 2);
      g.stroke();
      drawIcon(g, icon, 24, 24, 32, "#5d4037", "#f57c00");
      sprite = c;
      this.iconSprites.set(icon, sprite);
    }
    return sprite;
  }
  private tagSprite(key: string, paint: (ctx: CanvasRenderingContext2D) => [number, number]) {
    const qkey = `${this.save.quality}|${key}`;
    let hit = this.tagSprites.get(qkey);
    if (!hit) {
      if (this.tagSprites.size > 90) this.tagSprites.clear();
      // きれいMAX paints its lettering at 4x so tags stay
      // razor sharp under 200% supersampling
      const s = this.flat ? 3 : 4;
      const [c, ctx] = makeCanvas(270 * s, 46 * s);
      ctx.scale(s, s);
      const [w, h] = paint(ctx);
      hit = { c, w, h, s };
      this.tagSprites.set(qkey, hit);
    }
    return hit;
  }

  private drawBlock(b: BlockEnt) {
    const ctx = this.ctx;
    const info = this.blockInfo(b);
    const bounceY = b.bounce > 0 ? -Math.sin((b.bounce / 0.32) * Math.PI) * 14 : 0;
    const shakeX = b.shake > 0 ? Math.sin(this.time * 70) * 3.5 * (b.shake / 0.25) : 0;
    const x = b.x + shakeX;
    const y = b.y + bounceY;
    const near = this.nearBlock === b;
    // a soft halo behind the technique block (and whichever block
    // the bubble is describing): one pre-painted glow, blitted
    if (!this.flat && (near || (b.kind === "upgrade" && !info.done))) {
      if (!this.glowSprite) this.glowSprite = makeGlowSprite();
      const pulse = near ? 0.75 + Math.sin(this.time * 6) * 0.25 : 0.4;
      ctx.globalAlpha = pulse;
      ctx.drawImage(this.glowSprite, x - 26, y - 26, BLOCK + 52, BLOCK + 52);
      ctx.globalAlpha = 1;
    }
    if (near) {
      const pulse = 3 + Math.sin(this.time * 6) * 2;
      ctx.strokeStyle = "rgba(255,217,59,0.95)";
      ctx.lineWidth = 4;
      roundRect(ctx, x - pulse, y - pulse, BLOCK + pulse * 2, BLOCK + pulse * 2, 14);
      ctx.stroke();
      ctx.fillStyle = "#ffd93b";
      const bob = Math.sin(this.time * 6) * 3;
      // the arrow sits over the name tag (which spans
      // y-24..y-1 on the card), never underneath it
      ctx.beginPath();
      ctx.moveTo(x + BLOCK / 2 - 10, y - 64 + bob);
      ctx.lineTo(x + BLOCK / 2 + 10, y - 64 + bob);
      ctx.lineTo(x + BLOCK / 2, y - 48 + bob);
      ctx.closePath();
      ctx.fill();
    }
    if (!this.started) {
      // title backdrop: the block face only — name tags and
      // price pills belong to play, and on the title screen
      // the upper row would sit under the HUD buttons
      const spriteKey = `${b.kind}:${info.face}:${info.done ? 1 : 0}`;
      let sprite = this.blockSprites.get(spriteKey);
      if (!sprite) {
        sprite = makeBlockSprite(b.kind, info.face, info.done);
        this.blockSprites.set(spriteKey, sprite);
      }
      ctx.drawImage(sprite, x - 7, y - 9, BLOCK + 14, BLOCK + 14);
      return;
    }
    if (!this.flat) {
      // きれい: face + name tag + price pill are one cached
      // card, blitted once instead of three or four alpha
      // images per block per frame
      const card = this.blockCard(b, info);
      ctx.drawImage(
        card.c,
        x + BLOCK / 2 - card.w / 2, y - 34, card.w, card.h,
      );
      return;
    }
    if (this.perf) {
      // パフォーマンス: a plain box — the name tag and price
      // pill around it carry all the information.
      ctx.fillStyle = info.done ? "#37474f" : "#c9a227";
      ctx.fillRect(x, y, BLOCK, BLOCK);
      ctx.strokeStyle = "#f0e6cf";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, y + 1.5, BLOCK - 3, BLOCK - 3);
    } else {
      // the illustrated face itself: painted once per kind of goods
      // (frame, bevel, motif, medallion, icon) and blitted after —
      // one cached blit at every quality, performance included
      const spriteKey = `${b.kind}:${info.face}:${info.done ? 1 : 0}`;
      let sprite = this.blockSprites.get(spriteKey);
      if (!sprite) {
        sprite = makeBlockSprite(b.kind, info.face, info.done);
        this.blockSprites.set(spriteKey, sprite);
      }
      ctx.drawImage(sprite, x - 7, y - 9, BLOCK + 14, BLOCK + 14);
    }
    // on 軽量/自動 the name/price tags are painted only around the
    // fox: a workshop full of small blits is a real cost on a weak
    // GPU, and the speech bubble already spells out the nearest
    // block. パフォーマンス always shows them, a third larger —
    // text is the one thing that mode keeps rich.
    if (this.flat && !this.perf && !near && Math.abs(b.x - this.px) > 560) return;
    // tags are capped at 112px wide in every quality, so a
    // long name or price can never reach the next block
    const tagScale = this.perf ? 1.3 : 1;
    // name tag above the block, price pill below it: what it is and
    // what it costs are readable before walking up to it
    const nameTag = this.tagSprite(`name:${info.label}`, (c2) => {
      const font = `800 17px ${FONT}`;
      c2.font = font;
      const w = Math.ceil(c2.measureText(info.label).width) + 20;
      c2.fillStyle = "rgba(13,18,36,0.92)";
      roundRect(c2, 0, 0, w, 27, 13);
      c2.fill();
      c2.font = font;
      c2.textAlign = "center";
      c2.textBaseline = "middle";
      c2.fillStyle = "#f0e6cf";
      c2.fillText(info.label, w / 2, 14.5);
      return [w, 27];
    });
    const nameScale = Math.min(tagScale, 112 / nameTag.w);
    ctx.drawImage(nameTag.c, 0, 0, nameTag.w * nameTag.s, nameTag.h * nameTag.s,
      x + BLOCK / 2 - (nameTag.w * nameScale) / 2,
      y - 8 - nameTag.h * nameScale,
      nameTag.w * nameScale, nameTag.h * nameScale);
    if (info.cost !== null) {
      const label = fmtShort(info.cost);
      const afford = this.purse() >= info.cost;
      const pill = this.tagSprite(`price:${label}:${afford ? 1 : 0}:${this.perf ? 1 : 0}`, (c2) => {
        const font = `800 19px ${FONT}`;
        c2.font = font;
        const w = Math.ceil(c2.measureText(label).width) + 40;
        c2.fillStyle = afford ? "rgba(240,230,207,0.96)" : "rgba(246,220,220,0.96)";
        roundRect(c2, 0, 0, w, 30, 15);
        c2.fill();
        if (!this.perf) drawIcon(c2, "coin", 15, 15, 18, "#8d5a00", "#ffb300");
        c2.font = font;
        c2.textAlign = "center";
        c2.textBaseline = "middle";
        c2.fillStyle = afford ? "#5d4037" : "#c62828";
        c2.fillText(label, w / 2 + (this.perf ? 0 : 8), 16);
        return [w, 30];
      });
      const pillScale = Math.min(tagScale, 112 / pill.w);
      // the price pill hangs on the block's lower edge,
      // not below it: the block now sits 38px over the
      // fox's head, and a pill floating under it would
      // cover the fox's face
      ctx.drawImage(pill.c, 0, 0, pill.w * pill.s, pill.h * pill.s,
        x + BLOCK / 2 - (pill.w * pillScale) / 2,
        y + BLOCK - (this.perf ? 14 : 8),
        pill.w * pillScale, pill.h * pillScale);
    }
  }

  // one workshop block as a single cached card (illustrated
  // face, name tag, price pill) for the きれい fast renderer;
  // keyed by everything written on it, so a price change or a
  // purse crossing the price paints a fresh card exactly once
  private blockCard(
    b: BlockEnt,
    info: ReturnType<Game["blockInfoFresh"]>,
  ): { c: HTMLCanvasElement; w: number; h: number } {
    const afford = info.cost === null || this.purse() >= info.cost;
    const key =
      `${b.kind}:${info.face}:${info.done ? 1 : 0}:${info.label}:` +
      `${info.cost ?? "-"}:${afford ? 1 : 0}`;
    let card = this.blockCardSprites.get(key);
    if (card) return card;
    if (this.blockCardSprites.size > 128) this.blockCardSprites.clear();
    // きれいMAX lettering: heavier, larger, outlined tags
    const nameTag = this.tagSprite(`name:${info.label}`, (c2) => {
      const font = `900 17px ${FONT}`;
      c2.font = font;
      const w = Math.ceil(c2.measureText(info.label).width) + 22;
      c2.fillStyle = "rgba(13,18,36,0.94)";
      roundRect(c2, 0, 0, w, 31, 15);
      c2.fill();
      c2.strokeStyle = "rgba(201,162,39,0.85)";
      c2.lineWidth = 1.6;
      roundRect(c2, 0.8, 0.8, w - 1.6, 29.4, 14);
      c2.stroke();
      c2.font = font;
      c2.textAlign = "center";
      c2.textBaseline = "middle";
      c2.fillStyle = "#f0e6cf";
      c2.fillText(info.label, w / 2, 16.5);
      return [w, 31];
    });
    let pill: { c: HTMLCanvasElement; w: number; h: number; s: number } | null = null;
    if (info.cost !== null) {
      const label = fmtShort(info.cost);
      pill = this.tagSprite(`price:${label}:${afford ? 1 : 0}:0`, (c2) => {
        const font = `900 21px ${FONT}`;
        c2.font = font;
        const w = Math.ceil(c2.measureText(label).width) + 44;
        c2.fillStyle = afford ? "rgba(240,230,207,0.97)" : "rgba(246,220,220,0.97)";
        roundRect(c2, 0, 0, w, 34, 17);
        c2.fill();
        c2.strokeStyle = afford ? "rgba(201,162,39,0.9)" : "rgba(198,40,40,0.6)";
        c2.lineWidth = 1.6;
        roundRect(c2, 0.8, 0.8, w - 1.6, 32.4, 16);
        c2.stroke();
        drawIcon(c2, "coin", 16, 17, 20, "#8d5a00", "#ffb300");
        c2.font = font;
        c2.textAlign = "center";
        c2.textBaseline = "middle";
        c2.fillStyle = afford ? "#5d4037" : "#c62828";
        c2.fillText(label, w / 2 + 9, 18);
        return [w, 34];
      });
    }
    const spriteKey = `${b.kind}:${info.face}:${info.done ? 1 : 0}`;
    let face = this.blockSprites.get(spriteKey);
    if (!face) {
      face = makeBlockSprite(b.kind, info.face, info.done);
      this.blockSprites.set(spriteKey, face);
    }
    // The card is capped at 112px wide in every quality
    // mode: an uncapped 無量大数 price pill used to stretch
    // past 112px and eat the neighbouring block's card.
    // Long tags scale down to fit instead of reaching.
    const w = Math.min(112, Math.max(80, nameTag.w + 8, (pill?.w ?? 0) + 8));
    // name tag tight over the face, price pill hung on the
    // face's lower edge: the card ends 22px under the block
    // bottom, clear of the fox standing under the block,
    // and starts only 26px over it, so the upper row's
    // tags stay out from under the HUD
    const h = 114;
    const [c, g] = makeCanvas(w * 4, h * 4);
    g.scale(4, 4);
    const nameScale = Math.min(1, (w - 8) / nameTag.w);
    g.drawImage(nameTag.c, 0, 0, nameTag.w * nameTag.s, nameTag.h * nameTag.s,
      w / 2 - (nameTag.w * nameScale) / 2, 2,
      nameTag.w * nameScale, nameTag.h * nameScale);
    g.drawImage(face, w / 2 - (BLOCK + 14) / 2, 34, BLOCK + 14, BLOCK + 14);
    if (pill) {
      const pillScale = Math.min(1, (w - 8) / pill.w);
      const pillH = pill.h * pillScale;
      g.drawImage(pill.c, 0, 0, pill.w * pill.s, pill.h * pill.s,
        w / 2 - (pill.w * pillScale) / 2, h - pillH,
        pill.w * pillScale, pillH);
    }
    card = { c, w, h };
    this.blockCardSprites.set(key, card);
    return card;
  }

  // Speech bubble for the nearest workshop block, drawn in screen
  // space at a fixed readable size (never shrunk to fit). Text wraps
  // instead of scaling down. It only shows while standing in the
  // workshop — never mid-jump, never during a run — and its spot is
  // chosen so it never covers the fox.
  private drawBubble(cssW: number, cssH: number, scale: number) {
    const b = this.nearBlock;
    if (!b || !this.started || this.activeCourseId || !this.grounded) return;
    const ctx = this.ctx;
    const info = this.blockInfo(b);
    const bw = cssW < 560 ? cssW - 24 : 384;
    const pad = 13;
    const wrap = (text: string, font: string, maxW = bw - pad * 2): string[] => {
      ctx.font = font;
      const out: string[] = [];
      let line = "";
      for (const ch of text) {
        if (ctx.measureText(line + ch).width > maxW && line) {
          out.push(line);
          line = ch;
        } else {
          line += ch;
        }
      }
      if (line) out.push(line);
      return out;
    };
    // wrapping measures every character; do it once per block /
    // price / width, not sixty times a second
    // きれいMAX: larger type in a wider bubble, painted
    // at 3x below; パフォーマンス keeps its own big type
    const titlePx = this.perf ? 23 : this.flat ? 20 : 22;
    const bodyPx = this.perf ? 19 : this.flat ? 17 : 18;
    const statusPx = this.perf ? 20.5 : this.flat ? 18 : 19.5;
    const lh = this.perf ? 26 : this.flat ? 23 : 24;
    const titleLh = this.perf ? 29 : this.flat ? 26 : 27;
    const statusLh = this.perf ? 27 : this.flat ? 24 : 25;
    const cacheKey = `${b.kind}:${b.ref}:${bw}:${this.save.quality}|${info.title}|${info.status}|${info.lines.join("~")}`;
    let layout = this.bubbleCache;
    if (!layout || layout.key !== cacheKey) {
      const title = wrap(
        info.title, `900 ${titlePx}px ${FONT}`,
        bw - pad * 2 - (this.perf ? 0 : 46),
      );
      const body = info.lines.flatMap((l) => wrap(l, `700 ${bodyPx}px ${FONT}`));
      const status = wrap(info.status, `900 ${statusPx}px ${FONT}`);
      layout = {
        key: cacheKey, title, body, status,
        bh: pad * 2 + title.length * titleLh + 6 + body.length * lh + 8 +
          status.length * statusLh,
      };
      this.bubbleCache = layout;
    }
    const titleLines = layout.title;
    const bodyLines = layout.body;
    const statusLines = layout.status;
    const bh = layout.bh;
    const blockSx = (b.x + BLOCK / 2 - this.camX) * scale;
    const blockSy = (b.y - this.camY) * scale;
    const pop = 0.92 + 0.08 * this.bubbleT;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.bubbleT * 1.6);
    // pick a spot that keeps the fox visible: above the block first,
    // then below it, then under the HUD stack, then just above the
    // touch buttons — whichever does not overlap the player
    const fox = {
      x: (this.px - this.camX) * scale - 16,
      y: (this.py - this.camY) * scale - 16,
      w: PW * scale + 32,
      h: PH * scale + 32,
    };
    // Placement is a small grid search, cached while the
    // camera is still: the bubble must not cover the fox,
    // the HUD (top bar + compact panel), the touch pads /
    // emote / interact buttons, any visible block card
    // (name tag, face, price pill) or door plate. Among
    // equally clear spots the one nearest the block wins.
    const placeKey =
      `${b.kind}:${b.ref}:${b.floorY}:${cssW}x${cssH}:${bh}:` +
      `${Math.round(this.camX / 24)}:${Math.round(this.camY / 24)}:` +
      `${Math.round(this.px / 24)}:${Math.round(this.py / 24)}`;
    type Rect = { x: number; y: number; w: number; h: number; weight: number };
    const phone = cssW < 560;
    const avoid: Rect[] = [
      { ...fox, weight: 40 },
      // HUD: top bar across, compact panel at the left
      { x: 0, y: 0, w: cssW, h: phone ? 96 : 52, weight: 40 },
      { x: 0, y: 0, w: 356, h: phone ? 236 : 164, weight: 40 },
      // bottom controls: touch pads, emote, interact
      { x: 0, y: cssH - 96, w: 164, h: 96, weight: 40 },
      { x: cssW - 238, y: cssH - 96, w: 238, h: 96, weight: 40 },
      { x: 8, y: cssH - 156, w: 148, h: 56, weight: 40 },
      { x: cssW - 230, y: cssH - 156, w: 222, h: 56, weight: 40 },
      // the bulk-buy panel, bottom centre over the pads
      ...(b.kind !== "upgrade" && b.kind !== "rebirth"
        ? [{ x: cssW / 2 - 256, y: cssH - 276, w: 512, h: 132, weight: 40 }]
        : []),
    ];
    for (const ob of this.scene.blocks) {
      const cx = (ob.x + BLOCK / 2 - this.camX) * scale;
      const cy = (ob.y - this.camY) * scale;
      if (cx < -90 || cx > cssW + 90 || cy < -110 || cy > cssH + 110) continue;
      // the card itself: name tag top (y-26) to price
      // pill bottom (y+80), 112px wide
      avoid.push({
        x: cx - 58 * scale, y: cy - 36 * scale,
        w: 116 * scale, h: 118 * scale, weight: 20,
      });
    }
    for (const d of this.scene.doors) {
      const cx = (d.x - this.camX) * scale;
      const plateY = d.kind === "trade" ? d.y - 172
        : d.kind === "arena" ? d.y - 176
        : d.kind === "wardrobe" ? d.y - 196
        : d.y - 152;
      const cy = (plateY - this.camY) * scale;
      if (cx < -110 || cx > cssW + 110 || cy < -60 || cy > cssH + 60) continue;
      const pw = ([...d.label].length * 23 + 66) * scale;
      avoid.push({
        x: cx - pw / 2, y: cy - 26 * scale,
        w: pw, h: 52 * scale, weight: 8,
      });
    }
    // a few px of clearance around the bubble, so its
    // border and pop-in never kiss a name tag or price pill
    const overlap = (x: number, y: number, r: Rect) => {
      const ox = Math.min(x + bw + 4, r.x + r.w) - Math.max(x - 4, r.x);
      const oy = Math.min(y + bh + 4, r.y + r.h) - Math.max(y - 4, r.y);
      return ox > 0 && oy > 0 ? ox * oy * r.weight : 0;
    };
    const clearOf = (x: number, y: number) =>
      avoid.every((r) => overlap(x, y, r) === 0);
    let bx: number;
    let by: number;
    // the cached spot is only reused while it is still
    // clear: it may have been chosen mid-camera-move, and
    // a settled frame must not keep a bubble parked over
    // the name tags it was meant to avoid
    if (this.bubblePlace?.key === placeKey &&
        (clearOf(this.bubblePlace.x, this.bubblePlace.y) ||
          // no clear spot existed a moment ago: retry at
          // most four times a second, not every frame
          performance.now() - this.bubblePlace.at < 250)) {
      bx = this.bubblePlace.x;
      by = this.bubblePlace.y;
    } else {
      bx = 8;
      by = phone ? 200 : 140;
      let bestScore = Infinity;
      const maxX = Math.max(8, cssW - bw - 8);
      const maxY = Math.max(8, cssH - bh - 8);
      for (let x = 8; x <= maxX; x += 8) {
        for (let y = 8; y <= maxY; y += 8) {
          let score = 0;
          for (const r of avoid) score += overlap(x, y, r);
          score += Math.hypot(x + bw / 2 - blockSx, y + bh / 2 - blockSy) * 1;
          if (score < bestScore) {
            bestScore = score;
            bx = x;
            by = y;
          }
        }
      }
      // the grid may miss the exact right/bottom edge
      for (const [x, y] of [[maxX, by], [bx, maxY], [maxX, maxY]] as const) {
        let score = 0;
        for (const r of avoid) score += overlap(x, y, r);
        score += Math.hypot(x + bw / 2 - blockSx, y + bh / 2 - blockSy) * 1;
        if (score < bestScore) {
          bestScore = score;
          bx = x;
          by = y;
        }
      }
      this.bubblePlace = { key: placeKey, x: bx, y: by, at: performance.now() };
    }
    ctx.translate(bx + bw / 2, by + bh / 2);
    ctx.scale(pop, pop);
    ctx.translate(-(bx + bw / 2), -(by + bh / 2));
    // tail pointing at the block, when the bubble sits near it
    const tailX = Math.max(bx + 26, Math.min(bx + bw - 26, blockSx));
    const gapAbove = blockSy - (by + bh);
    const gapBelow = by - (blockSy + BLOCK * scale);
    if ((gapAbove >= 0 && gapAbove < 200) || (gapBelow >= 0 && gapBelow < 200)) {
      ctx.fillStyle = "rgba(255,255,255,0.98)";
      ctx.strokeStyle = "rgba(29,43,69,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (gapBelow >= 0 && gapBelow < 200) {
        ctx.moveTo(tailX - 12, by + 2);
        ctx.lineTo(tailX + 12, by + 2);
        ctx.lineTo(blockSx, blockSy + BLOCK * scale + 16);
      } else {
        ctx.moveTo(tailX - 12, by + bh - 2);
        ctx.lineTo(tailX + 12, by + bh - 2);
        ctx.lineTo(blockSx, blockSy - 14);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // the bubble body (box, badge, text) is painted once per
    // layout and blitted; only the tail follows the block live
    const badgeColor =
      b.kind === "ghost" || b.kind === "ghostspeed"
        ? "#0097a7"
        : b.kind === "perk"
          ? "#388e3c"
          : "#f57c00";
    const afford = info.cost === null || this.purse() >= info.cost;
    const spriteKey = `${layout.key}|${info.face}|${info.done ? 1 : 0}|${afford ? 1 : 0}`;
    if (!this.bubbleSprite || this.bubbleSprite.key !== spriteKey) {
      const bs = this.flat ? 3 : 3;
      const [sc, g] = makeCanvas(Math.ceil(bw * bs), Math.ceil(bh * bs));
      g.scale(bs, bs);
      g.fillStyle = "rgba(255,255,255,0.98)";
      roundRect(g, 0, 0, bw, bh, 18);
      g.fill();
      g.strokeStyle =
        b.kind === "upgrade" && !info.done ? "#f9a825" : "rgba(29,43,69,0.35)";
      g.lineWidth = b.kind === "upgrade" && !info.done ? 3 : 2;
      roundRect(g, 1, 1, bw - 2, bh - 2, 17);
      g.stroke();
      if (!this.perf) {
        g.fillStyle = "#fff8e1";
        g.beginPath();
        g.arc(pad + 17, pad + 15, 18, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = info.done ? "#8d6e63" : badgeColor;
        g.lineWidth = 2.6;
        g.stroke();
        drawIcon(
          g, info.face, pad + 17, pad + 15, 30,
          "#5d4037", info.done ? "#8d6e63" : badgeColor,
        );
      }
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      let ty = pad + (this.perf ? 26 : 24);
      if (!this.flat) {
        const tg = g.createLinearGradient(pad, 0, bw - pad, 0);
        tg.addColorStop(0, "#01579b");
        tg.addColorStop(0.55, "#0277bd");
        tg.addColorStop(1, "#e65100");
        g.fillStyle = tg;
      } else {
        g.fillStyle = "#1d2b45";
      }
      g.font = `900 ${titlePx}px ${this.flat ? FONT : FONT_DISPLAY}`;
      for (const line of titleLines) {
        g.fillText(line, pad + (this.perf ? 0 : 46), ty);
        ty += titleLh;
      }
      ty += 4;
      g.fillStyle = "#37474f";
      g.font = `700 ${bodyPx}px ${FONT}`;
      for (const line of bodyLines) {
        g.fillText(line, pad, ty);
        ty += lh;
      }
      ty += 6;
      g.fillStyle = afford ? "#2e7d32" : "#c62828";
      g.font = `900 ${statusPx}px ${FONT}`;
      for (const line of statusLines) {
        g.fillText(line, pad, ty);
        ty += statusLh;
      }
      this.bubbleSprite = { key: spriteKey, c: sc };
    }
    if (!this.flat) {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      roundRect(ctx, bx + 3, by + 5, bw, bh, 18);
      ctx.fill();
    }
    ctx.drawImage(this.bubbleSprite.c, bx, by, bw, bh);
    ctx.restore();
  }

  private iconLabel(icon: string): string {
    return icon === "triple" ? "三段ジャンプ"
      : icon === "double" ? "二段ジャンプ"
      : icon === "dash" ? "ダッシュ"
      : icon === "glide" ? "滑空"
      : icon === "wall" ? "壁キック"
      : icon === "emblem" ? "紋章"
      : icon;
  }

  // パフォーマンス route sign: words on a plain pill, no icon
  private drawTextSign(text: string, cx: number, cy: number) {
    const ctx = this.ctx;
    const px = this.perf ? 22 : this.flat ? 20 : 22;
    const w = this.textW(text, `900 ${px}px ${FONT}`) + 38;
    const h = this.flat ? 42 : 46;
    if (!this.flat) {
      ctx.shadowColor = "rgba(2,119,189,0.45)";
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = this.perf ? "rgba(20,26,40,0.9)"
      : this.flat ? "rgba(29,43,69,0.55)" : "rgba(2,119,189,0.75)";
    ctx.lineWidth = this.perf ? 3.2 : 2.5;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.stroke();
    ctx.fillStyle = "#1d2b45";
    ctx.font = `900 ${px}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 1);
  }

  // One gust, painted once: three streamlines with a
  // spiral curl at the tail, an arrowhead at the nose,
  // and leaves/petals caught in the flow. The old single
  // arrow read as a UI glyph, not weather — the wind
  // around a glide zone should look like moving air.
  private drawAltarDecor(viewW: number) {
    const lv = this.save.altarLv;
    if (lv <= 0 || this.perf) return;
    const ctx = this.ctx;
    const t = this.time;
    const floors = [
      ...ALL_COURSES.map((c) => ({
        y: c.floorY,
        off: floorOff(c.id) + (c.id === 1 ? HALL_W : 0),
      })),
      { y: TOP_Y, off: floorOff(8) },
    ];
    const lanternColors = ["#ff8a65", "#ffd93b", "#81d4fa", "#f48fb1", "#a5d6a7"];
    for (const fl of floors) {
      const F = fl.y;
      if (F < this.camY - 420 || F > this.camY + this.viewH + 420) continue;
      // lantern string across the course, sagging in the middle
      const x0 = 600 + fl.off, x1 = 1460 + fl.off, yTop = F - 330;
      ctx.strokeStyle = "rgba(60,40,20,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 40) {
        const k = (x - x0) / (x1 - x0);
        const y = yTop + Math.sin(k * Math.PI) * 46;
        if (x === x0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const count = Math.min(11, 4 + lv);
      for (let i = 0; i < count; i++) {
        const k = count === 1 ? 0.5 : i / (count - 1);
        const x = x0 + k * (x1 - x0);
        const sway = Math.sin(t * 1.4 + i * 1.1 + F * 0.01) * 4;
        const y = yTop + Math.sin(k * Math.PI) * 46 + 16;
        const col = lanternColors[i % lanternColors.length] as string;
        if (!this.flat) {
          ctx.fillStyle = "rgba(255,213,79,0.20)";
          ctx.beginPath();
          ctx.arc(x + sway, y, 24, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x + sway, y, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.beginPath();
        ctx.ellipse(x + sway - 3, y - 4, 4, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#5d4037";
        ctx.fillRect(x + sway - 5, y - 17, 10, 4);
        ctx.fillRect(x + sway - 5, y + 13, 10, 4);
      }
      if (lv >= 2) {
        // pennant banners down the tower wall
        for (let i = 0; i < 3; i++) {
          const by = F - 260 - i * 170;
          const wave = Math.sin(t * 2.2 + i * 1.4) * 5;
          ctx.fillStyle = lanternColors[(i + 1) % lanternColors.length] as string;
          ctx.beginPath();
          ctx.moveTo(fl.off + WORKSHOP_EDGE + 20, by);
          ctx.lineTo(fl.off + WORKSHOP_EDGE + 20, by + 74);
          ctx.lineTo(fl.off + WORKSHOP_EDGE + 74 + wave, by + 37);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          star4(ctx, fl.off + WORKSHOP_EDGE + 38, by + 37, 8);
        }
      }
      if (lv >= 3 && !this.flat) {
        // fireworks over the course, one burst every few seconds
        const cycle = Math.floor(t / 4.5 + F * 0.001);
        const phase = t / 4.5 + F * 0.001 - cycle;
        if (phase < 0.55) {
          const bx = fl.off + 640 + rand(cycle * 37 + F) * 760;
          const by = F - 560 - rand(cycle * 53 + F) * 160;
          const r = 16 + phase * 190;
          const alpha = 1 - phase / 0.55;
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2 + cycle;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = lanternColors[i % lanternColors.length] as string;
            ctx.beginPath();
            ctx.arc(bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.82 + phase * phase * 60,
              3.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }
    }
    if (lv >= 4 && !this.flat) {
      // gilded sparkles rising around the fox
      for (let i = 0; i < 10; i++) {
        const k = mod(t * 0.35 + i / 10, 1);
        const x = this.px + PW / 2 + Math.sin(i * 2.4 + t * 1.8) * 30;
        const y = this.py + PH - k * 84;
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.fillStyle = "#ffd93b";
        star4(ctx, x, y, 4.6);
      }
      ctx.globalAlpha = 1;
    }
    void viewW;
  }

  private starSolidsCache: Solid[] | null = null;
  // the exploration layer: wing scenery, fake walls, hidden
  // caches and shards, riddle signposts, and the proximity
  // sparkle that betrays a hidden star shelf up close. All of
  // it is visible-range only and sheds detail in the light
  // modes like everything else.
  private drawExploration(viewW: number) {
    const ctx = this.ctx;
    const left = this.camX - 140;
    const right = this.camX + viewW + 140;
    const top = this.camY - 160;
    const bottom = this.camY + this.viewH + 160;
    const visible = (x: number, y: number) =>
      x > left && x < right && y > top && y < bottom;
    const t = this.time;
    // stair-shaft dressing: stone fox statues on plinths
    // along the east ground (not in the gathering hall,
    // where the stalls stand), deterministic per floor
    if (!this.perf) {
      const floors = [
        ...ALL_COURSES.slice(1).map((c) => c.floorY), TOP_Y,
      ];
      for (const F of floors) {
        if (F < top - 40 || F > bottom + 240) continue;
        const theme = themeAt(F - 10);
        for (let i = 0; i < 3; i++) {
          const x = 1840 + i * 260 + rand(F * 0.01 + i * 7) * 40;
          if (!visible(x, F - 60)) continue;
          ctx.fillStyle = "rgba(16,20,30,0.85)";
          ctx.fillRect(x - 22, F - 34, 44, 34);
          ctx.fillStyle = hexA(theme.trim, 0.8);
          ctx.fillRect(x - 26, F - 40, 52, 6);
          ctx.fillStyle = "rgba(232,221,196,0.88)";
          ctx.beginPath(); // seated fox silhouette
          ctx.ellipse(x, F - 62, 17, 23, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x + 4, F - 92, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x - 6, F - 100); ctx.lineTo(x - 2, F - 122); ctx.lineTo(x + 6, F - 104);
          ctx.moveTo(x + 8, F - 104); ctx.lineTo(x + 16, F - 122); ctx.lineTo(x + 18, F - 100);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(x - 20, F - 46, 14, 7, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // fake walls: brick to look at, air to walk through. A
    // hairline crack runs down the panel and a sparkle blinks
    // at its foot now and then; while the fox is inside the
    // panel it goes translucent so the alcove reads clearly.
    for (const fw of this.scene.fakeWalls) {
      if (!visible(fw.x + fw.w / 2, fw.y + fw.h / 2)) continue;
      const inside =
        this.px + PW > fw.x && this.px < fw.x + fw.w &&
        this.py + PH > fw.y && this.py < fw.y + fw.h;
      ctx.save();
      ctx.globalAlpha = inside ? 0.32 : 1;
      ctx.fillStyle = this.perf ? "#232c44" : "#39434f";
      ctx.fillRect(fw.x, fw.y, fw.w, fw.h);
      if (this.perf) { ctx.restore(); continue; }
      ctx.fillStyle = "rgba(201,162,39,0.4)";
      ctx.beginPath();
      for (let y = fw.y + 34; y < fw.y + fw.h - 6; y += 52)
        ctx.rect(fw.x + 3, y, fw.w - 6, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(232,221,196,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fw.x + fw.w * 0.62, fw.y + 8);
      ctx.lineTo(fw.x + fw.w * 0.44, fw.y + fw.h * 0.38);
      ctx.lineTo(fw.x + fw.w * 0.66, fw.y + fw.h * 0.66);
      ctx.lineTo(fw.x + fw.w * 0.5, fw.y + fw.h - 6);
      ctx.stroke();
      ctx.restore();
      if (!inside && Math.sin(t * 1.7 + fw.y) > 0.86) {
        ctx.fillStyle = "rgba(255,217,59,0.95)";
        star4(ctx, fw.x + 6, fw.y + fw.h - 14, 5.5);
      }
    }
    // hidden coin caches: a little pile with a sparkle
    for (const cache of this.scene.caches) {
      if (this.save.caches.includes(cache.id)) continue;
      if (!visible(cache.x, cache.y)) continue;
      const bob = this.flat ? 0 : Math.sin(t * 2.6 + cache.x) * 2;
      if (this.perf) {
        ctx.fillStyle = "#ffd93b";
        ctx.fillRect(cache.x - 22, cache.y - 6, 44, 20);
        this.drawTextSign("隠しコイン", cache.x, cache.y - 30);
        continue;
      }
      ctx.fillStyle = "#ffb300";
      ctx.beginPath();
      ctx.ellipse(cache.x, cache.y + 14, 30, 13, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#ffd93b";
      for (const [ox, oy, r] of [[-16, 4, 9], [0, -4, 11], [16, 4, 9], [-7, -13, 8], [8, -14, 8]] as const) {
        ctx.beginPath();
        ctx.arc(cache.x + ox, cache.y + oy + bob, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fff3c4";
      star4(ctx, cache.x, cache.y - 26 + bob, 6);
      if (this.perf) this.drawTextSign("隠しコイン", cache.x, cache.y - 52);
    }
    // star shards: a slowly turning purple crystal
    for (const shard of this.scene.shards) {
      if (this.save.starShards.includes(shard.id)) continue;
      if (!visible(shard.x, shard.y)) continue;
      const bob = this.perf ? 0 : Math.sin(t * 2.2 + shard.x * 0.05) * 5;
      if (this.perf) {
        ctx.fillStyle = "#ce93d8";
        ctx.beginPath();
        ctx.moveTo(shard.x, shard.y - 18);
        ctx.lineTo(shard.x + 12, shard.y);
        ctx.lineTo(shard.x, shard.y + 18);
        ctx.lineTo(shard.x - 12, shard.y);
        ctx.closePath();
        ctx.fill();
        this.drawTextSign("星のかけら", shard.x, shard.y - 40);
        continue;
      }
      ctx.save();
      ctx.translate(shard.x, shard.y + bob);
      ctx.rotate(Math.sin(t * 1.6 + shard.x) * 0.35);
      ctx.fillStyle = "#ab47bc";
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 20);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e1bee7";
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 20);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,243,196,0.95)";
      star4(ctx, shard.x + 16, shard.y - 18 + bob, 5);
      if (this.perf) this.drawTextSign("星のかけら", shard.x, shard.y - 48);
    }
    // riddle signposts at each wing's mouth
    for (const hint of this.scene.hints) {
      if (!visible(hint.x, hint.y - 40)) continue;
      if (this.perf) {
        continue;
      }
      ctx.fillStyle = "#232a33";
      ctx.fillRect(hint.x - 5, hint.y - 52, 10, 52);
      ctx.fillStyle = "#e8ddc4";
      roundRect(ctx, hint.x - 34, hint.y - 92, 68, 46, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(201,162,39,0.85)";
      ctx.lineWidth = 2.5;
      roundRect(ctx, hint.x - 34, hint.y - 92, 68, 46, 7);
      ctx.stroke();
      ctx.fillStyle = "#ffd93b";
      star4(ctx, hint.x, hint.y - 69, 11);
    }
    // proximity sparkle over undiscovered star shelves: the
    // route is invisible from across the wing, but up close
    // the starlight gives it away
    if (!this.starSolidsCache)
      this.starSolidsCache = this.scene.solids.filter((s) => s.star);
    const cx = this.px + PW / 2;
    const cy = this.py + PH / 2;
    for (const s of this.starSolidsCache) {
      if (s.starTo !== undefined && this.isDiscovered(s.starTo)) continue;
      const dx = Math.max(s.x - cx, cx - (s.x + s.w), 0);
      const dy = Math.abs(s.y - cy);
      if (Math.hypot(dx, dy) > 420) continue;
      if (!visible(s.x + s.w / 2, s.y)) continue;
      ctx.fillStyle = "rgba(255,217,59,0.9)";
      const n = this.perf || this.light ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const sx = s.x + ((i + 0.5) / n) * s.w;
        const tw = Math.sin(t * 3.4 + i * 1.9 + s.x * 0.01);
        if (tw > 0.1) star4(ctx, sx, s.y - 12 - tw * 6, 4 + tw * 2.5);
      }
    }
  }

  private drawProps(viewW: number) {
    const ctx = this.ctx;
    const left = this.camX - 140;
    const right = this.camX + viewW + 140;
    const top = this.camY - 160;
    const bottom = this.camY + this.viewH + 160;
    const visible = (x: number, y: number) => x > left && x < right && y > top && y < bottom;
    this.drawExploration(viewW);
    // practice target dummies: straw fox-shaped targets with
    // a hp bar; down for 2s after a KO, then back at full
    if (this.inPractice) {
      for (const t of this.practiceTargets) {
        if (!visible(t.x, PRAC_Y - 24)) continue;
        const down = this.time < t.downUntil;
        ctx.save();
        ctx.translate(t.x, PRAC_Y);
        if (down) ctx.rotate(1.25);
        ctx.fillStyle = "#5d4037";
        ctx.fillRect(-3, -18, 6, 18);
        ctx.fillStyle = t.flash > 0 ? "#ffffff" : "#d7a94f";
        roundRect(ctx, -17, -48, 34, 34, 9);
        ctx.fill();
        ctx.strokeStyle = "#8d6e00";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -31, 11, 0, Math.PI * 2);
        ctx.strokeStyle = "#e53935";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -31, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#e53935";
        ctx.fill();
        ctx.restore();
        if (!down) {
          this.drawHpBar(t.x, PRAC_Y - 66, t.hp, 100);
        } else {
          this.drawTextSign("復活待ち", t.x, PRAC_Y - 66);
        }
      }
    }
    // ----- springs -----
    // Gilded and unmistakable: a spring is a gold-rimmed red
    // cushion on a coil.
    for (const sp of this.scene.springs) {
      if (!visible(sp.x, sp.y)) continue;
      if (this.perf) {
        ctx.fillStyle = "#e53935";
        ctx.fillRect(sp.x - 28, sp.y - 14, 56, 14);
        continue;
      }
      const sq = sp.squash;
      const hgt = 26 - sq * 13;
      ctx.save();
      // coil
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      const coils = 3;
      for (let i = 0; i <= coils * 2; i++) {
        const yy = sp.y - 4 - (hgt - 8) * (i / (coils * 2));
        const xx = sp.x + (i % 2 === 0 ? -13 : 13);
        if (i === 0) ctx.moveTo(sp.x, sp.y - 3);
        ctx.lineTo(xx, yy);
      }
      ctx.lineTo(sp.x, sp.y - hgt);
      ctx.stroke();
      // base plate
      ctx.fillStyle = "#37474f";
      roundRect(ctx, sp.x - 24, sp.y - 6, 48, 7, 3);
      ctx.fill();
      ctx.fillStyle = "#ffd93b";
      ctx.fillRect(sp.x - 24, sp.y - 6, 48, 2.4);
      // cushion
      const cw = 56 + sq * 14;
      const grad = ctx.createLinearGradient(0, sp.y - hgt - 14, 0, sp.y - hgt + 4);
      grad.addColorStop(0, "#ff8a80");
      grad.addColorStop(0.45, "#e53935");
      grad.addColorStop(1, "#b71c1c");
      ctx.fillStyle = grad;
      roundRect(ctx, sp.x - cw / 2, sp.y - hgt - 13, cw, 16, 8);
      ctx.fill();
      ctx.strokeStyle = "#ffd93b";
      ctx.lineWidth = 2.6;
      roundRect(ctx, sp.x - cw / 2, sp.y - hgt - 13, cw, 16, 8);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      star4(ctx, sp.x, sp.y - hgt - 5, 6);
      ctx.restore();
    }
    for (const sign of this.scene.signs) {
      // climb-route signs are part of the secret: they only
      // appear once the area they lead to has been found
      if (sign.to !== undefined && !this.isDiscovered(sign.to)) continue;
      if (!visible(sign.x, sign.y)) continue;
      if (this.perf) {
        this.drawTextSign(this.iconLabel(sign.icon), sign.x, sign.y);
      } else if (!this.flat) {
        ctx.drawImage(this.iconSprite(sign.icon), sign.x - 27, sign.y - 27, 54, 54);
        this.drawTextSign(this.iconLabel(sign.icon), sign.x, sign.y + 48);
      } else {
        ctx.drawImage(this.iconSprite(sign.icon), sign.x - 24, sign.y - 24, 48, 48);
        this.drawTextSign(this.iconLabel(sign.icon), sign.x, sign.y + 50);
      }
    }
    for (const gt of this.scene.gates) {
      if (!visible(gt.x, gt.y)) continue;
      this.drawGate(gt);
    }
    // checkpoint flags: pale until claimed this lap, then
    // gold with a wave — the respawn point, readable at a
    // glance from across the course
    for (const cp of this.scene.checkpoints) {
      if (!visible(cp.x, cp.y)) continue;
      const claimed = this.activeCourseId === cp.courseId && this.checkpointHit;
      const wave = this.flat ? 0 : Math.sin(this.time * 6 + cp.x) * 3;
      ctx.fillStyle = "#37474f";
      ctx.fillRect(cp.x - 2, cp.y - 74, 4, 74);
      ctx.fillStyle = claimed ? "#ffd93b" : "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.moveTo(cp.x - 2, cp.y - 74);
      ctx.lineTo(cp.x - 34, cp.y - 64 + wave);
      ctx.lineTo(cp.x - 2, cp.y - 52);
      ctx.closePath();
      ctx.fill();
      if (!this.perf) {
        ctx.fillStyle = claimed ? "#f57c00" : "rgba(55,71,79,0.6)";
        star4(ctx, cp.x - 13, cp.y - 63 + wave * 0.5, 5);
      }
    }
    for (const cs of this.scene.courseStarts) {
      if (visible(cs.goalX, cs.goalY))
        this.drawGoalFlag(cs.goalX, cs.goalY, "#e53935", "ゴール");
    }
    if (!this.flat) {
      // steel teeth on a dark base bar, with a lit edge per tooth
      for (const sp of this.scene.spikes) {
        if (!visible(sp.x + sp.w / 2, sp.y)) continue;
        ctx.fillStyle = "#455a64";
        roundRect(ctx, sp.x - 3, sp.y + sp.h - 5, sp.w + 6, 9, 4);
        ctx.fill();
        const grad = ctx.createLinearGradient(0, sp.y, 0, sp.y + sp.h);
        grad.addColorStop(0, "#eceff1");
        grad.addColorStop(0.45, "#90a4ae");
        grad.addColorStop(1, "#546e7a");
        ctx.fillStyle = grad;
        ctx.beginPath();
        const n = Math.floor(sp.w / 22);
        for (let i = 0; i < n; i++) {
          ctx.moveTo(sp.x + i * 22, sp.y + sp.h);
          ctx.lineTo(sp.x + i * 22 + 11, sp.y);
          ctx.lineTo(sp.x + i * 22 + 22, sp.y + sp.h);
          ctx.closePath();
        }
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          ctx.moveTo(sp.x + i * 22 + 3, sp.y + sp.h - 3);
          ctx.lineTo(sp.x + i * 22 + 11, sp.y + 2);
        }
        ctx.stroke();
        // crimson tips: danger reads before the fox arrives
        ctx.fillStyle = "#e53935";
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          ctx.moveTo(sp.x + i * 22 + 7, sp.y + 9);
          ctx.lineTo(sp.x + i * 22 + 11, sp.y);
          ctx.lineTo(sp.x + i * 22 + 15, sp.y + 9);
          ctx.closePath();
        }
        ctx.fill();
      }
    } else {
      // flat modes: dark teeth on a base bar with crimson
      // tips — three batched fills, danger unmistakable
      ctx.fillStyle = "#455a64";
      for (const sp of this.scene.spikes) {
        if (!visible(sp.x + sp.w / 2, sp.y)) continue;
        ctx.fillRect(sp.x - 3, sp.y + sp.h - 5, sp.w + 6, 9);
      }
      ctx.fillStyle = "#90a4ae";
      ctx.beginPath(); // every spike tooth in one path, one fill
      for (const sp of this.scene.spikes) {
        if (!visible(sp.x + sp.w / 2, sp.y)) continue;
        const n = Math.floor(sp.w / 22);
        for (let i = 0; i < n; i++) {
          ctx.moveTo(sp.x + i * 22, sp.y + sp.h);
          ctx.lineTo(sp.x + i * 22 + 11, sp.y);
          ctx.lineTo(sp.x + i * 22 + 22, sp.y + sp.h);
          ctx.closePath();
        }
      }
      ctx.fill();
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      for (const sp of this.scene.spikes) {
        if (!visible(sp.x + sp.w / 2, sp.y)) continue;
        const n = Math.floor(sp.w / 22);
        for (let i = 0; i < n; i++) {
          ctx.moveTo(sp.x + i * 22 + 7, sp.y + 9);
          ctx.lineTo(sp.x + i * 22 + 11, sp.y);
          ctx.lineTo(sp.x + i * 22 + 15, sp.y + 9);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
  }

  private goalSprites = new Map<string, HTMLCanvasElement>();
  private drawGoalFlag(gx: number, gy: number, color: string, label: string) {
    const ctx = this.ctx;
    if (this.perf) {
      ctx.fillStyle = "#37474f";
      ctx.fillRect(gx - 4, gy - 210, 8, 210);
      ctx.fillStyle = color;
      ctx.fillRect(gx + 4, gy - 208, 88, 46);
      ctx.font = `900 22px ${FONT}`;
      const tw = this.textW(label, `900 22px ${FONT}`) + 36;
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      roundRect(ctx, gx - tw / 2, gy - 156, tw, 38, 19);
      ctx.fill();
      ctx.fillStyle = "#1d2b45";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, gx, gy - 136);
      return;
    }
    // flag, checker strip and label painted once per wave
    // frame and blitted; きれい still waves, at 12fps buckets
    const waveBucket = this.flat ? 0 : Math.floor(this.time * 24) % 24;
    const wave = this.flat ? 0 : Math.sin((waveBucket / 24) * Math.PI * 2) * 6;
    const key = `${this.save.quality}|${color}|${label}|${waveBucket}`;
    let sprite = this.goalSprites.get(key);
    if (!sprite) {
      if (this.goalSprites.size > 64) this.goalSprites.clear();
      const gs = this.flat ? 2 : 4;
      const [c, g] = makeCanvas(160 * gs, 240 * gs);
      g.scale(gs, gs);
      g.translate(80, 232); // origin: (0,0) = (gx, gy)
      g.fillStyle = "#37474f";
      g.fillRect(-4, -210, 8, 210);
      g.fillStyle = "#ffd93b";
      g.beginPath();
      g.arc(0, -220, 11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(4, -208);
      g.quadraticCurveTo(52, -198 + wave, 92, -206 + wave);
      g.lineTo(92, -162 + wave);
      g.quadraticCurveTo(52, -170 + wave, 4, -162);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      star4(g, 48, -185 + wave * 0.6, 13);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? "#263238" : "#ffffff";
        g.fillRect(-66 + i * 22, -12, 22, 12);
      }
      g.font = this.flat ? `800 18px ${FONT}` : `900 20px ${FONT}`;
      const tw = g.measureText(label).width + 34;
      g.fillStyle = "rgba(255,255,255,0.96)";
      roundRect(g, -tw / 2, -158, tw, 36, 18);
      g.fill();
      g.strokeStyle = "rgba(198,40,40,0.5)";
      g.lineWidth = 1.6;
      roundRect(g, -tw / 2 + 0.8, -157.2, tw - 1.6, 34.4, 17);
      g.stroke();
      g.fillStyle = "#1d2b45";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(label, 0, -139);
      sprite = c;
      this.goalSprites.set(key, sprite);
    }
    ctx.drawImage(sprite, gx - 80, gy - 232, 160, 240);
  }

  private gateSprites = new Map<string, HTMLCanvasElement>();
  private drawGate(gt: Gate) {
    const ctx = this.ctx;
    const c = courseById(gt.courseId);
    if (this.perf) {
      ctx.fillStyle = c.color;
      ctx.fillRect(gt.x - 74, gt.y - 230, 30, 230);
      ctx.fillRect(gt.x + 44, gt.y - 230, 30, 230);
      ctx.fillRect(gt.x - 100, gt.y - 282, 200, 56);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const cleared = this.save.cleared.includes(c.id);
      const seals = this.save.seals[String(c.id)] ?? 0;
      ctx.font = `900 20px ${FONT}`;
      ctx.fillStyle = "#1d2b45";
      ctx.fillText(
        `${cleared ? "紋章あり" : "紋章なし"} ・ 印${[0, 1, 2].filter((i) => seals & (1 << i)).length}/3`,
        gt.x, gt.y - 300,
      );
      return;
    }
    const cleared = this.save.cleared.includes(c.id);
    const seals = this.save.seals[String(c.id)] ?? 0;
    // the arch, its name and its seals are painted once per state
    // and blitted; only the shimmer arcs animate live
    const key = `${this.save.quality}:${c.id}:${cleared ? 1 : 0}:${seals}`;
    let sprite = this.gateSprites.get(key);
    if (!sprite) {
      const gs = this.flat ? 2 : 4;
      const [sc, g] = makeCanvas(240 * gs, 380 * gs);
      g.scale(gs, gs);
      g.translate(120, 356); // gate origin: (0,0) = (gt.x, gt.y)
      const theme = COURSE_THEMES[c.id] as Theme;
      // pointed-arch portal: two stone piers, a tall arch
      // band in this floor's jewel colour, gold trim, and
      // the course name on an ink plaque across the arch
      const pierGrad = g.createLinearGradient(0, -260, 0, 0);
      pierGrad.addColorStop(0, theme.plat);
      pierGrad.addColorStop(1, theme.deep);
      g.fillStyle = pierGrad;
      g.fillRect(-86, -238, 34, 238);
      g.fillRect(52, -238, 34, 238);
      g.fillStyle = "#c9a227";
      for (const px of [-86, 52]) {
        g.fillRect(px - 3, -244, 40, 8);
        g.fillRect(px - 3, -128, 40, 5);
        g.fillRect(px - 3, -18, 40, 8);
      }
      const archBand = (inset: number) => {
        g.beginPath();
        g.moveTo(-86 + inset, -226);
        g.lineTo(-86 + inset, -252);
        g.quadraticCurveTo(-86 + inset, -318, 0, -344 + inset);
        g.quadraticCurveTo(86 - inset, -318, 86 - inset, -252);
        g.lineTo(86 - inset, -226);
        g.lineTo(52 - inset * 0.4, -226);
        g.lineTo(52 - inset * 0.4, -248);
        g.quadraticCurveTo(52 - inset * 0.4, -296, 0, -316 + inset);
        g.quadraticCurveTo(-52 + inset * 0.4, -296, -52 + inset * 0.4, -248);
        g.lineTo(-52 + inset * 0.4, -226);
        g.closePath();
      };
      const archGrad = g.createLinearGradient(0, -344, 0, -226);
      archGrad.addColorStop(0, theme.accent);
      archGrad.addColorStop(0.6, c.color);
      archGrad.addColorStop(1, theme.deep);
      g.fillStyle = archGrad;
      archBand(0);
      g.fill();
      g.fillStyle = "#e3c565";
      star4(g, 0, -352, 12);
      // shimmer inside the arch, never a shut wall
      g.globalAlpha = 0.16;
      g.fillStyle = theme.accent;
      g.beginPath();
      g.moveTo(-52, 0);
      g.lineTo(-52, -248);
      g.quadraticCurveTo(-52, -296, 0, -316);
      g.quadraticCurveTo(52, -296, 52, -248);
      g.lineTo(52, 0);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
      // no name plaque across the arch: the floor's name
      // already sits in the HUD, and text over the route
      // entrance only blocks the view
      // emblem and the three seals, as quiet dots over the arch
      if (cleared) {
        g.fillStyle = "#ffd93b";
        g.beginPath();
        g.arc(0, -216, 15, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#5d4037";
        star4(g, 0, -216, 8.5);
      }
      for (let i = 0; i < 3; i++) {
        g.fillStyle = seals & (1 << i) ? "#ffd93b" : "rgba(255,255,255,0.45)";
        g.beginPath();
        g.arc((i - 1) * 28, -196, 7.5, 0, Math.PI * 2);
        g.fill();
      }
      sprite = sc;
      this.gateSprites.set(key, sprite);
    }
    ctx.drawImage(sprite, gt.x - 120, gt.y - 356, 240, 380);
  }

  private drawNpc() {
    if (this.perf) {
      const ctx = this.ctx;
      ctx.fillStyle = "#90a4ae";
      roundRect(ctx, floorOff(8) + 1366 + 2, TOP_Y - PH + 8, PW - 4, PH - 8, 9);
      ctx.fill();
      ctx.fillStyle = "#37474f";
      ctx.fillRect(floorOff(8) + 1366 + 7, TOP_Y - PH + 20, 5, 5);
      return;
    }
    // the elder at the summit: a grey fox, whatever the player
    // wears — sprite-blitted like the player
    const ctx = this.ctx;
    ctx.drawImage(
      this.charSprite("idle", false, ELDER_SKIN, 1),
      floorOff(8) + 1366 + PW / 2 - 80, TOP_Y - PH + PH / 2 - 80, 160, 160,
    );
  }

  // In the flat modes the character and pet are painted once
  // per animation bucket into a sprite and blitted after —
  // their outlined paths were dozens of fills and strokes
  // every frame. In きれいMAX they are drawn as live vector
  // art every frame instead, so every action motion (the
  // backflip, the dash lean, each pet's gait) is smooth at
  // the display's full refresh rate with no bucket steps.
  private charSprite(
    pose: Pose, gliding: boolean,
    skinOverride?: SkinDef, facingOverride?: 1 | -1,
    hatOverride?: string, outfitOverride?: string,
  ): HTMLCanvasElement {
    const skin = skinOverride ?? skinById(this.save.skin);
    const facing = facingOverride ?? this.facing;
    // the player's own sprite wears the wardrobe; an
    // override skin (elder, CPU) stays plain unless the
    // caller passes that fox's hat / outfit explicitly
    const hat = hatOverride ?? (skinOverride ? "none" : this.save.hat);
    const outfit =
      outfitOverride ?? (skinOverride ? "none" : this.save.outfit);
    const fps = 12;
    const runSteps = 12;
    const runBucket =
      pose === "run" && !skinOverride
        ? Math.floor(this.runPhase / ((Math.PI * 2) / runSteps)) % runSteps
        : 0;
    const timeBucket = Math.floor(this.time * fps) % (fps * 4);
    const motionBucket = skinOverride
      ? 0
      : Math.min(20, Math.floor(this.motionT * 24));
    const key =
      `2|${skin.id}|${pose}|${facing}|${gliding ? 1 : 0}|` +
      `${runBucket}|${timeBucket}|${motionBucket}|${hat}|${outfit}`;
    let sprite = this.charSprites.get(key);
    if (!sprite) {
      if (this.charSprites.size > 420) this.charSprites.clear();
      // painted at 2x and blitted down: the fox stays crisp
      // at 自動's 1.5x device pixels instead of softening
      const [c, g] = makeCanvas(320, 320);
      g.scale(2, 2);
      const realCtx = this.ctx;
      const realTime = this.time;
      const realMotionT = this.motionT;
      this.ctx = g;
      this.time = timeBucket / fps;
      this.motionT = skinOverride ? 0 : motionBucket / 24;
      this.drawCharacter(
        63, 58, facing,
        runBucket * ((Math.PI * 2) / runSteps),
        skin, pose, gliding, hat, outfit,
      );
      this.ctx = realCtx;
      this.time = realTime;
      this.motionT = realMotionT;
      sprite = c;
      this.charSprites.set(key, sprite);
    }
    return sprite;
  }

  private petSprite(): HTMLCanvasElement {
    const fps = 10;
    const timeBucket = Math.floor(this.time * fps) % (fps * 4);
    const reactBucket = Math.min(20, Math.floor(this.petReactT * 24));
    const key =
      `1|${this.save.pet}|${this.petFacing}|${timeBucket}|` +
      `${this.petReactKind}|${reactBucket}`;
    let sprite = this.petSprites.get(key);
    if (!sprite) {
      if (this.petSprites.size > 256) this.petSprites.clear();
      const [c, g] = makeCanvas(160, 160);
      g.scale(2, 2);
      drawPet(g, this.save.pet, 40, 40, 46, this.petFacing, timeBucket / fps, {
        speed: this.petSpeed,
        react: this.petReactKind,
        reactT: reactBucket / 24,
        phase: this.petPhase,
      });
      sprite = c;
      this.petSprites.set(key, sprite);
    }
    return sprite;
  }

  // whole-body motion per pose: flips, leans and stretches.
  // Applied outside the illustration so even パフォーマンス's
  // plain shape backflips, dashes and glides readably.
  // The skin's motion tier bends every pose: dearer
  // characters flip twice, stretch further in the dash,
  // bank deeper in the glide, spin off the wall and
  // hover at rest — hat, outfit and face ride the same
  // transform, so nothing ever detaches or covers the face.
  private poseTransform(
    pose: Pose,
  ): { rot: number; sx: number; sy: number; dy: number } {
    const f = this.facing;
    const t = this.motionT;
    const tier = skinTier(skinById(this.save.skin));
    switch (pose) {
      case "double": {
        const k = Math.min(1, t / MOTION_DUR.double);
        const e = 1 - Math.pow(1 - k, 2);
        const flips = tier >= 4 ? 2 : 1;
        const pulse = tier >= 3 ? Math.sin(k * Math.PI) * 0.07 : 0;
        return {
          rot: -f * Math.PI * 2 * flips * e,
          sx: 1 + pulse, sy: 1 - pulse * 0.7, dy: 0,
        };
      }
      case "triple": {
        const k = Math.min(1, t / MOTION_DUR.triple);
        const e = k * k * (3 - 2 * k);
        const flips = tier >= 5 ? 2 : 1;
        const pulse = Math.sin(k * Math.PI) * (0.04 + tier * 0.016);
        return {
          rot: f * Math.PI * 2 * flips * e,
          sx: 1.06 + pulse, sy: 0.96 - pulse * 0.6, dy: 0,
        };
      }
      case "dash":
        return {
          rot: f * (0.38 + tier * 0.035),
          sx: 1.22 + tier * 0.04, sy: 0.82 - tier * 0.018, dy: 0,
        };
      case "glide":
        // pitch tracks the flight path (see glidePitch):
        // nose-down diving, nose-up through the flare climb;
        // dearer wings bank and breathe deeper
        return {
          rot: f * (this.glidePitch +
            Math.sin(this.time * 7) * (0.05 + tier * 0.014)),
          sx: 1.1 + tier * 0.022, sy: 0.92 - tier * 0.01, dy: 0,
        };
      case "wallslide":
        return {
          rot: this.wallDir * (0.3 + tier * 0.03),
          sx: 0.92, sy: 1.08 + tier * 0.012, dy: 0,
        };
      case "wallkick": {
        const k = Math.min(1, t / MOTION_DUR.wallkick);
        // 絢爛 twists off the wall, 伝説 up spins full
        const spin = tier >= 4
          ? -f * Math.PI * 2 * (k * k * (3 - 2 * k))
          : tier >= 3
            ? -f * Math.sin(k * Math.PI) * 1.5
            : 0;
        return {
          rot: -f * (0.45 + tier * 0.05) * (1 - k) + spin,
          sx: 1.08 + tier * 0.02, sy: 1.05, dy: 0,
        };
      }
      case "jump":
        return {
          rot: f * (0.1 + tier * 0.035),
          sx: 0.94 - tier * 0.008, sy: 1.1 + tier * 0.02, dy: 0,
        };
      case "fall":
        return {
          rot: Math.max(-0.22, Math.min(0.22, this.vx * 0.00045)) +
            f * tier * 0.016,
          sx: 0.97 + tier * 0.014, sy: 1.04, dy: 0,
        };
      case "skid":
        return {
          rot: -f * (0.3 + tier * 0.04),
          sx: 1.08 + tier * 0.02, sy: 0.9 - tier * 0.012, dy: 0,
        };
      case "land": {
        // the landing pose deepens with the tier, then
        // springs back — a dear character lands like it
        // meant it
        const k = Math.min(1, t / MOTION_DUR.land);
        const spring = Math.sin(k * Math.PI);
        return {
          rot: 0,
          sx: 1.16 + tier * 0.03 * spring,
          sy: 0.8 - tier * 0.022 * spring,
          dy: tier >= 3 ? -spring * 2.2 : 0,
        };
      }
      case "crouch": {
        const breathe = tier >= 3
          ? Math.sin(this.time * 3.2) * 0.02 * (tier - 2)
          : 0;
        return {
          rot: f * (0.08 + tier * 0.018),
          sx: 1.12 + breathe, sy: 0.8 - breathe, dy: 0,
        };
      }
      case "run":
        return {
          rot: f * (0.13 + tier * 0.02),
          sx: 1.03 + tier * 0.01, sy: 0.99, dy: 0,
        };
      default: {
        // 待機: 伝説 hovers a breath off the ground,
        // 神話級 floats in a slow golden bob
        const hover = tier >= 5
          ? -4.5 + Math.sin(this.time * 2.1) * 2.4
          : tier >= 4
            ? -2 + Math.sin(this.time * 2.4) * 1.2
            : 0;
        return { rot: 0, sx: 1, sy: 1, dy: hover };
      }
    }
  }

  // きれいMAX only: every weapon fully drawn — material
  // gradients, grain/facets/scales, gems, runes and a soft
  // aura, each silhouette distinct. A melee weapon is
  // drawn from the body centre with its tip exactly at
  // def.range, so the blade you see is the reach that
  // hits; a gun's muzzle stays ~x36 from the paw.
  // Light/performance never enter here and keep their
  // flat shapes untouched.
  private drawWeaponPrettyBody(def: WeaponDef) {
    const ctx = this.ctx;
    const t = this.time;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + def.id.length);
    const grad = (y0: number, y1: number, stops: [number, string][]) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      for (const [o, c] of stops) g.addColorStop(o, c);
      return g;
    };
    const metal = grad(-10, 10, [
      [0, "#eceff1"], [0.35, "#b0bec5"], [0.62, "#78909c"], [1, "#455a64"],
    ]);
    const gold = grad(-10, 10, [
      [0, "#fff8e1"], [0.4, "#ffd93b"], [0.75, "#c9a227"], [1, "#8d6e00"],
    ]);
    const woodG = grad(-8, 8, [
      [0, "#b07a3f"], [0.5, "#8d5a2b"], [1, "#5d3a17"],
    ]);
    const darkG = grad(-10, 10, [
      [0, "#546e7a"], [0.5, "#37474f"], [1, "#102027"],
    ]);
    const bodyG = grad(-12, 12, [
      [0, def.glow], [0.38, def.color], [1, "#263238"],
    ]);
    const outline = (w = 1.6) => {
      ctx.strokeStyle = "rgba(16,24,40,0.85)";
      ctx.lineWidth = w;
      ctx.stroke();
    };
    const rr = (x: number, y: number, w: number, h: number, r: number,
      fill: string | CanvasGradient) => {
      ctx.fillStyle = fill;
      roundRect(ctx, x, y, w, h, r);
      ctx.fill();
      outline();
    };
    const circ = (x: number, y: number, r: number,
      fill: string | CanvasGradient) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      outline(1.2);
    };
    const gem = (x: number, y: number, r: number, color: string) => {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 9 + pulse * 7;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.75, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.75, y);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.62);
      ctx.lineTo(x + r * 0.34, y - r * 0.1);
      ctx.lineTo(x - r * 0.34, y - r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const grain = (x0: number, x1: number, y: number, n: number) => {
      ctx.strokeStyle = "rgba(62,39,20,0.55)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < n; i++) {
        const yy = y + (i - (n - 1) / 2) * 2.6;
        ctx.beginPath();
        ctx.moveTo(x0, yy);
        ctx.quadraticCurveTo((x0 + x1) / 2, yy + Math.sin(i * 2.1) * 1.6, x1, yy);
        ctx.stroke();
      }
    };
    const rivets = (xs: number[], y: number) => {
      for (const x of xs) {
        ctx.fillStyle = "#eceff1";
        ctx.beginPath();
        ctx.arc(x, y, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(38,50,56,0.8)";
        ctx.beginPath();
        ctx.arc(x + 0.6, y + 0.6, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const runes = (x0: number, y: number, n: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * 7;
        ctx.beginPath();
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x, y + 3);
        ctx.stroke();
      }
      ctx.restore();
    };
    const sparkles = (cx: number, cy: number, rad: number, color: string) => {
      ctx.fillStyle = color;
      for (let i = 0; i < 4; i++) {
        const a = t * (1.4 + i * 0.23) + i * 1.7 + def.id.length;
        const r = rad * (0.75 + 0.25 * Math.sin(t * 2.4 + i * 2.2));
        ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 2 + i));
        star4(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62,
          2.6 + (i % 2));
      }
      ctx.globalAlpha = 1;
    };
    const aura = (cx: number, cy: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = 0.32 + pulse * 0.2;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const barrel = (x: number, y: number, w: number, h: number,
      fill: string | CanvasGradient) => {
      rr(x, y - h / 2, w, h, h / 2.4, fill);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      roundRect(ctx, x + 2, y - h / 2 + 1.4, w - 5, 2, 1);
      ctx.fill();
      circ(x + w, y, h / 2.1, darkG);
      circ(x + w, y, h / 3.4, "#05080f");
    };
    const grip = (x: number, y: number, len = 15) => {
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 2 + i * (len / 4), y - 3);
        ctx.lineTo(x + 4 + i * (len / 4), y + 3);
        ctx.stroke();
      }
      circ(x - 1, y, 3.4, gold);
    };
    const blade = (len: number, wid: number,
      fill: string | CanvasGradient, edge: string, x0 = 23) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x0, -wid / 2);
      ctx.quadraticCurveTo(x0 + len * 0.72, -wid / 2 - 2.4, x0 + len, 0);
      ctx.quadraticCurveTo(x0 + len * 0.72, wid / 2, x0, wid / 2);
      ctx.closePath();
      ctx.fill();
      outline();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.8;
      ctx.save();
      ctx.shadowColor = edge;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(x0 + 2, -wid / 2 + 1);
      ctx.quadraticCurveTo(x0 + len * 0.72, -wid / 2 - 1, x0 + len - 1, 0);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x0 + 4, 0);
      ctx.lineTo(x0 + len * 0.82, 0);
      ctx.stroke();
    };
    const guard = (color: string | CanvasGradient = gold) => {
      rr(17, -7.5, 5, 15, 2.4, color);
      gem(19.5, 0, 3.6, def.color);
    };

    switch (def.id) {
      case "pachinko": {
        aura(8, 0, 24, "rgba(255,183,77,0.8)");
        ctx.strokeStyle = woodG;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-7, 11);
        ctx.lineTo(3, 0);
        ctx.lineTo(12, -12);
        ctx.moveTo(3, 0);
        ctx.lineTo(14, 9);
        ctx.stroke();
        grain(-4, 11, 5, 3);
        ctx.strokeStyle = "#c62828";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(12, -12);
        ctx.lineTo(1, -1);
        ctx.lineTo(14, 9);
        ctx.stroke();
        circ(3, -1, 4.6, grad(-5, 4, [[0, "#ffe0b2"], [1, "#8d6e63"]]));
        circ(12, -12, 2.6, gold);
        circ(14, 9, 2.6, gold);
        break;
      }
      case "mameppou": {
        rr(-15, 0, 14, 8, 3, woodG);
        grain(-13, -3, 4, 2);
        barrel(0, -1, 27, 8, grad(-6, 4, [[0, "#ffe082"], [0.5, "#c9a227"], [1, "#6d4c00"]]));
        circ(6, -9, 7, "rgba(215,204,200,0.92)");
        for (const [bx, by] of [[3, -11], [8, -8], [5, -6]] as const)
          circ(bx, by, 2.5, "#8d6e63");
        runes(8, 3.4, 3, "#fff8e1");
        break;
      }
      case "starbow": {
        aura(16, 0, 34, "rgba(255,217,59,0.75)");
        ctx.strokeStyle = gold;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(5, 0, 22, -1.28, 1.28);
        ctx.stroke();
        ctx.strokeStyle = "#8d6e00";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(5, 0, 24.5, -1.2, 1.2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(5 + Math.cos(-1.28) * 22, Math.sin(-1.28) * 22);
        ctx.lineTo(-6, 0);
        ctx.lineTo(5 + Math.cos(1.28) * 22, Math.sin(1.28) * 22);
        ctx.stroke();
        ctx.strokeStyle = "#fff59d";
        ctx.lineWidth = 3.4;
        ctx.save();
        ctx.shadowColor = "#ffd93b";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(27, 0);
        ctx.stroke();
        ctx.restore();
        gem(30, 0, 6.5, "#ffd93b");
        gem(11, -19, 3.4, "#81d4fa");
        gem(11, 19, 3.4, "#81d4fa");
        sparkles(18, 0, 22, "#fff9c4");
        break;
      }
      case "hanabi": {
        rr(-14, -3, 15, 11, 4, grad(-4, 8, [[0, "#ff8a80"], [1, "#880e4f"]]));
        barrel(0, -1, 29, 13, grad(-8, 6, [[0, "#fce4ec"], [0.45, "#ff4081"], [1, "#6a0030"]]));
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? "#ffd93b" : "#4fc3f7";
          ctx.fillRect(4 + i * 7, -7.5, 3.4, 13);
        }
        ctx.strokeStyle = "#fff59d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(24, -8);
        ctx.quadraticCurveTo(30, -15, 34, -13);
        ctx.stroke();
        sparkles(34, -13, 7, "#ffd93b");
        gem(8, -1, 3.8, "#ff4081");
        break;
      }
      case "shuriken": {
        aura(12, 0, 27, "rgba(176,190,197,0.8)");
        ctx.save();
        ctx.translate(13, 0);
        ctx.rotate(t * 2.6);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = metal;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(15, -8, 21, 0);
          ctx.quadraticCurveTo(12, 3, 0, 4);
          ctx.closePath();
          ctx.fill();
          outline();
        }
        circ(0, 0, 4.4, darkG);
        gem(0, 0, 3, "#80deea");
        ctx.restore();
        ctx.strokeStyle = "rgba(128,222,234,0.75)";
        ctx.lineWidth = 2.4;
        for (const dy of [-11, 0, 11]) {
          ctx.beginPath();
          ctx.moveTo(-16, dy);
          ctx.quadraticCurveTo(-4, dy - 4, 4, dy);
          ctx.stroke();
        }
        break;
      }
      case "windshot": {
        rr(-16, 0, 17, 9, 4, woodG);
        grain(-14, -2, 4.5, 3);
        barrel(-1, -3, 31, 10, metal);
        barrel(1, 4, 27, 7, darkG);
        for (let i = 0; i < 5; i++)
          circ(5 + i * 5.4, -3, 1.8, "#a5d6a7");
        rr(22, -9, 9, 17, 3, grad(-9, 8, [[0, "#c8e6c9"], [1, "#1b5e20"]]));
        rivets([24.5, 28.5], 0);
        gem(10, 4, 3.2, "#66bb6a");
        break;
      }
      case "mizudeppou": {
        rr(-15, -2, 14, 11, 5, grad(-3, 9, [[0, "#b3e5fc"], [1, "#01579b"]]));
        circ(-4, -11, 9, "rgba(179,229,252,0.78)");
        for (const [bx, by, br] of [[-8, -13, 2.4], [-2, -9, 1.8], [-5, -6, 1.4]] as const) {
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        barrel(0, -5, 29, 7, grad(-9, -1, [[0, "#e1f5fe"], [1, "#0277bd"]]));
        barrel(0, 4, 29, 7, grad(0, 8, [[0, "#81d4fa"], [1, "#01579b"]]));
        sparkles(31, 0, 9, "#b3e5fc");
        break;
      }
      case "dokubari": {
        ctx.strokeStyle = grad(-5, 5, [[0, "#d7b98a"], [1, "#7a5a2e"]]);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-18, 3);
        ctx.lineTo(24, -2);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = "#5d4037";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          const x = -12 + i * 8;
          ctx.moveTo(x, 1.6 - i * 0.8);
          ctx.lineTo(x + 2, -3.4 - i * 0.8);
          ctx.stroke();
        }
        ctx.strokeStyle = "#a5d6a7";
        ctx.lineWidth = 2.6;
        ctx.save();
        ctx.shadowColor = "#66bb6a";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(24, -2);
        ctx.lineTo(37, -3);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#2e7d32";
        ctx.beginPath();
        ctx.ellipse(-8, -8, 8, 3.6, -0.5, 0, Math.PI * 2);
        ctx.fill();
        outline(1.1);
        gem(8, -1, 3.4, "#66bb6a");
        break;
      }
      case "flamestaff": {
        aura(25, -5, 30, "rgba(255,112,67,0.9)");
        ctx.strokeStyle = woodG;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-17, 9);
        ctx.quadraticCurveTo(2, 1, 20, -4);
        ctx.stroke();
        ctx.strokeStyle = "#ffd93b";
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(-10 + i * 8, 7 - i * 2.6);
          ctx.lineTo(-5 + i * 8, 1 - i * 2.6);
          ctx.stroke();
        }
        const fl = Math.sin(t * 10) * 1.8;
        for (const [r, c] of [[11 + fl, "#e64a19"], [8 + fl * 0.6, "#ff7043"], [5, "#ffd93b"], [2.6, "#fffde7"]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.ellipse(25, -6 - r * 0.25, r * 0.78, r, 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        sparkles(25, -8, 17, "#ffcc80");
        break;
      }
      case "jishaku": {
        rr(-15, -2, 14, 10, 4, darkG);
        barrel(0, 0, 27, 11, metal);
        for (let i = 0; i < 4; i++)
          rr(4 + i * 6, -8, 3.6, 16, 1.8, i % 2 ? "#ef5350" : "#eceff1");
        ctx.strokeStyle = "#c62828";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(10, -13, 9, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = "#eceff1";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(1, -13);
        ctx.lineTo(1, -6);
        ctx.moveTo(19, -13);
        ctx.lineTo(19, -6);
        ctx.stroke();
        sparkles(31, 0, 10, "#ffcdd2");
        break;
      }
      case "hikari": {
        aura(14, 0, 32, "rgba(255,241,118,0.9)");
        ctx.save();
        ctx.translate(13, 0);
        ctx.rotate(Math.sin(t * 3) * 0.35);
        ctx.fillStyle = grad(-18, 18, [[0, "#fffde7"], [0.5, "#fff176"], [1, "#f9a825"]]);
        ctx.save();
        ctx.shadowColor = "#ffee58";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(-8, -18);
        ctx.quadraticCurveTo(24, -12, 22, 8);
        ctx.quadraticCurveTo(8, -2, -2, 16);
        ctx.quadraticCurveTo(8, 0, -8, -18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        gem(6, -2, 4.4, "#ffee58");
        ctx.restore();
        sparkles(14, 0, 24, "#fff9c4");
        break;
      }
      case "icespear": {
        aura(24, -2, 28, "rgba(129,212,250,0.85)");
        ctx.strokeStyle = grad(-5, 5, [[0, "#e1f5fe"], [1, "#4fc3f7"]]);
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(-19, 5);
        ctx.lineTo(20, -2);
        ctx.stroke();
        ctx.fillStyle = grad(-10, 6, [[0, "#ffffff"], [0.45, "#b3e5fc"], [1, "#0288d1"]]);
        ctx.save();
        ctx.shadowColor = "#81d4fa";
        ctx.shadowBlur = 13;
        ctx.beginPath();
        ctx.moveTo(18, -10);
        ctx.lineTo(38, -2);
        ctx.lineTo(18, 5);
        ctx.lineTo(23, -2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3 + t * 0.4;
          ctx.beginPath();
          ctx.moveTo(8, -8);
          ctx.lineTo(8 + Math.cos(a) * 6, -8 + Math.sin(a) * 6);
          ctx.stroke();
        }
        sparkles(24, -2, 18, "#e1f5fe");
        break;
      }
      case "ganseki": {
        rr(-16, -3, 15, 12, 4, grad(-4, 9, [[0, "#a1887f"], [1, "#3e2723"]]));
        barrel(-1, -1, 31, 17, grad(-10, 8, [[0, "#bcaaa4"], [0.5, "#8d6e63"], [1, "#4e342e"]]));
        ctx.strokeStyle = "rgba(38,26,20,0.75)";
        ctx.lineWidth = 1.6;
        for (const [x, y] of [[4, -7], [13, 4], [21, -5]] as const) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 5, y + 4);
          ctx.lineTo(x + 2, y + 8);
          ctx.stroke();
        }
        for (const x of [3, 12, 21]) rr(x, -10, 4, 18, 2, darkG);
        circ(31, -1, 5.6, grad(-7, 5, [[0, "#d7ccc8"], [1, "#5d4037"]]));
        break;
      }
      case "fubuki": {
        aura(18, 0, 32, "rgba(179,229,252,0.85)");
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.24;
          ctx.strokeStyle = i % 2 ? "#81d4fa" : "#e1f5fe";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-8, 6);
          ctx.lineTo(-8 + Math.cos(a) * 38, 6 + Math.sin(a) * 38 - 6);
          ctx.stroke();
          ctx.fillStyle = "#e1f5fe";
          ctx.save();
          ctx.translate(-8 + Math.cos(a) * 38, Math.sin(a) * 38);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(9, 0);
          ctx.lineTo(0, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        circ(-8, 6, 5, gold);
        gem(-8, 6, 3.4, "#4fc3f7");
        sparkles(20, 0, 22, "#e1f5fe");
        break;
      }
      case "thunderrifle": {
        rr(-17, -1, 17, 9, 4, grad(-2, 8, [[0, "#607d8b"], [1, "#102027"]]));
        barrel(0, -2, 36, 8, darkG);
        for (let i = 0; i < 5; i++)
          rr(5 + i * 6, -8, 3.4, 12, 1.6, grad(-8, 4, [[0, "#ffcc80"], [1, "#bf360c"]]));
        ctx.fillStyle = "#ffee58";
        ctx.save();
        ctx.shadowColor = "#ffee58";
        ctx.shadowBlur = 14 + pulse * 8;
        ctx.beginPath();
        ctx.moveTo(16, -15);
        ctx.lineTo(9, -2);
        ctx.lineTo(15, -2);
        ctx.lineTo(11, 9);
        ctx.lineTo(21, -5);
        ctx.lineTo(15, -5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline(1.1);
        sparkles(30, -2, 13, "#fff9c4");
        break;
      }
      case "coilgun": {
        rr(-16, -3, 15, 11, 4, grad(-4, 8, [[0, "#9575cd"], [1, "#311b4d"]]));
        barrel(0, 0, 34, 7, metal);
        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = i % 2 ? "#b39ddb" : "#7e57c2";
          ctx.lineWidth = 3.4;
          ctx.save();
          ctx.shadowColor = "#9575cd";
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.ellipse(6 + i * 6.4, 0, 3.2, 9.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        gem(2, 0, 4.6, "#b39ddb");
        sparkles(34, 0, 11, "#d1c4e9");
        break;
      }
      case "yougan": {
        aura(22, 0, 30, "rgba(255,87,34,0.9)");
        rr(-16, -4, 15, 13, 5, grad(-5, 9, [[0, "#5d4037"], [1, "#120806"]]));
        barrel(0, 0, 30, 16, grad(-9, 8, [[0, "#6d4c41"], [0.55, "#2b1a12"], [1, "#000000"]]));
        ctx.strokeStyle = "#ff7043";
        ctx.lineWidth = 2.6;
        ctx.save();
        ctx.shadowColor = "#ff5722";
        ctx.shadowBlur = 11;
        for (const y of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(2, y);
          ctx.quadraticCurveTo(14, y + Math.sin(y * 2 + t * 3) * 3, 27, y * 0.6);
          ctx.stroke();
        }
        ctx.restore();
        circ(31, 0, 5.4, grad(-6, 6, [[0, "#ffd93b"], [0.55, "#ff5722"], [1, "#bf360c"]]));
        sparkles(24, -4, 16, "#ffab91");
        break;
      }
      case "dragoncannon": {
        aura(24, 0, 32, "rgba(239,83,80,0.85)");
        rr(-16, -4, 16, 13, 5, grad(-5, 9, [[0, "#8d6e63"], [1, "#3e2723"]]));
        rr(-1, -10, 31, 20, 8, grad(-11, 10, [[0, "#ff8a80"], [0.5, "#e53935"], [1, "#6a0000"]]));
        ctx.fillStyle = "rgba(255,205,210,0.55)";
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            ctx.beginPath();
            ctx.arc(5 + i * 7, -5 + j * 10, 3.4, 0, Math.PI);
            ctx.fill();
          }
        ctx.fillStyle = "#fff8e1";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(8, s * 9);
          ctx.quadraticCurveTo(-2, s * 17, -9, s * 14);
          ctx.quadraticCurveTo(0, s * 10, 4, s * 6);
          ctx.closePath();
          ctx.fill();
          outline(1.1);
        }
        for (const dy of [-5, 0, 5]) {
          circ(30, dy, 4.2, darkG);
          circ(30, dy, 2.2, "#ffcc80");
        }
        gem(13, 0, 5, "#ffd93b");
        ctx.fillStyle = "#ffffff";
        for (const dy of [-8, 8]) {
          ctx.beginPath();
          ctx.moveTo(27, dy);
          ctx.lineTo(33, dy + (dy < 0 ? 3 : -3));
          ctx.lineTo(26, dy + (dy < 0 ? 4 : -4));
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case "kagebari": {
        aura(16, 0, 30, "rgba(94,53,177,0.95)");
        ctx.strokeStyle = grad(-5, 5, [[0, "#4527a0"], [1, "#0a0618"]]);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-17, 4);
        ctx.lineTo(20, -2);
        ctx.stroke();
        ctx.fillStyle = grad(-8, 5, [[0, "#d1c4e9"], [0.5, "#7e57c2"], [1, "#1a0b2e"]]);
        ctx.save();
        ctx.shadowColor = "#7e57c2";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.moveTo(18, -7);
        ctx.lineTo(39, -2);
        ctx.lineTo(18, 4);
        ctx.lineTo(24, -2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        ctx.strokeStyle = "rgba(126,87,194,0.8)";
        ctx.lineWidth = 3;
        for (const dy of [-9, 8]) {
          ctx.beginPath();
          ctx.moveTo(-14, dy);
          ctx.quadraticCurveTo(2, dy + Math.sin(t * 4 + dy) * 5, 16, dy * 0.5);
          ctx.stroke();
        }
        gem(4, 0, 4.2, "#9575cd");
        break;
      }
      case "ryusei": {
        aura(24, 0, 34, "rgba(255,167,38,0.9)");
        rr(-16, -3, 15, 11, 4, grad(-4, 8, [[0, "#8d6e63"], [1, "#3e2723"]]));
        barrel(0, 0, 24, 12, grad(-7, 6, [[0, "#ffcc80"], [1, "#6d3b00"]]));
        circ(29, 0, 9.5, grad(-10, 9, [[0, "#fff3e0"], [0.45, "#ffa726"], [1, "#bf360c"]]));
        ctx.fillStyle = "rgba(109,59,0,0.65)";
        for (const [x, y, r] of [[26, -3, 2.4], [32, 3, 1.8], [28, 5, 1.4]] as const) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "#ffd93b";
        ctx.lineWidth = 3;
        ctx.save();
        ctx.shadowColor = "#ffa726";
        ctx.shadowBlur = 12;
        for (const dy of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.moveTo(21, dy * 0.5);
          ctx.quadraticCurveTo(8, dy, -4, dy * 1.25);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "starcannon": {
        aura(20, 0, 38, "rgba(206,147,216,0.9)");
        rr(-17, -4, 17, 13, 5, grad(-5, 9, [[0, "#7b1fa2"], [1, "#1a0033"]]));
        barrel(0, 0, 32, 19, grad(-11, 10, [[0, "#f3e5f5"], [0.42, "#ba68c8"], [1, "#4a148c"]]));
        ctx.strokeStyle = gold;
        ctx.lineWidth = 3;
        for (const x of [7, 17, 27]) {
          ctx.beginPath();
          ctx.ellipse(x, 0, 3, 10.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        gem(15, 0, 7, "#ffd93b");
        sparkles(20, 0, 24, "#f3e5f5");
        break;
      }
      case "arashi": {
        aura(20, 0, 36, "rgba(38,166,154,0.9)");
        rr(-16, -4, 15, 12, 5, grad(-5, 8, [[0, "#4db6ac"], [1, "#00332e"]]));
        barrel(0, 0, 31, 16, grad(-9, 8, [[0, "#e0f2f1"], [0.45, "#26a69a"], [1, "#004d40"]]));
        ctx.strokeStyle = "#e0f2f1";
        ctx.lineWidth = 3;
        ctx.save();
        ctx.shadowColor = "#4db6ac";
        ctx.shadowBlur = 10;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(8 + i * 8, 0, 6.5 - i, t * 3 + i, t * 3 + i + 4.4);
          ctx.stroke();
        }
        ctx.restore();
        gem(4, 0, 4.4, "#80cbc4");
        sparkles(28, 0, 16, "#b2dfdb");
        break;
      }
      case "tokidokei": {
        aura(16, 0, 34, "rgba(212,175,55,0.9)");
        rr(-16, -3, 14, 11, 4, grad(-4, 8, [[0, "#8d6e00"], [1, "#2b1d00"]]));
        barrel(12, 0, 21, 10, gold);
        rr(-3, -15, 17, 5, 2.4, gold);
        rr(-3, 10, 17, 5, 2.4, gold);
        ctx.fillStyle = "rgba(255,248,225,0.72)";
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(11, -10);
        ctx.lineTo(6.5, 0);
        ctx.lineTo(11, 10);
        ctx.lineTo(0, 10);
        ctx.lineTo(4.5, 0);
        ctx.closePath();
        ctx.fill();
        outline();
        ctx.fillStyle = "#d4af37";
        ctx.beginPath();
        ctx.moveTo(2, -8);
        ctx.lineTo(9, -8);
        ctx.lineTo(5.5, -1);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(1.5, 9);
        ctx.quadraticCurveTo(5.5, 3.5, 9.5, 9);
        ctx.closePath();
        ctx.fill();
        sparkles(18, 0, 20, "#fff8e1");
        break;
      }
      case "ginga": {
        aura(18, 0, 42, "rgba(171,71,188,0.95)");
        rr(-17, -4, 16, 13, 5, grad(-5, 9, [[0, "#8e24aa"], [1, "#16002b"]]));
        barrel(0, 0, 32, 18, grad(-10, 9, [[0, "#f3e5f5"], [0.4, "#ab47bc"], [1, "#311b4d"]]));
        ctx.save();
        ctx.translate(15, 0);
        ctx.rotate(t * 1.8);
        ctx.strokeStyle = "#f3e5f5";
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "#ce93d8";
        ctx.shadowBlur = 11;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, 4 + i * 3.6, i * 2.1, i * 2.1 + 3.8);
          ctx.stroke();
        }
        ctx.restore();
        gem(15, 0, 5.4, "#ffffff");
        sparkles(18, 0, 27, "#f3e5f5");
        break;
      }
      case "shuuen": {
        aura(18, 0, 44, "rgba(94,53,177,1)");
        rr(-17, -5, 16, 14, 5, grad(-6, 9, [[0, "#4527a0"], [1, "#05030f"]]));
        barrel(0, 0, 32, 20, grad(-11, 10, [[0, "#7e57c2"], [0.42, "#311b4d"], [1, "#000000"]]));
        ctx.strokeStyle = "#b39ddb";
        ctx.lineWidth = 2.2;
        ctx.save();
        ctx.shadowColor = "#9575cd";
        ctx.shadowBlur = 13;
        for (const [x, y] of [[5, -7], [15, 5], [24, -4]] as const) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 6, y + 4);
          ctx.lineTo(x + 3, y + 9);
          ctx.stroke();
        }
        ctx.restore();
        gem(16, 0, 7.5, "#d1c4e9");
        sparkles(18, 0, 29, "#d1c4e9");
        break;
      }
      case "bokken": {
        grip(2, 0, 15);
        guard(woodG);
        blade(def.range - 23, 7, woodG, "#d7a05a");
        grain(28, def.range - 12, 0, 3);
        break;
      }
      case "tantou": {
        aura(def.range * 0.6, 0, 27, "rgba(255,217,59,0.8)");
        grip(3, 0, 14);
        guard(gold);
        blade(def.range - 23, 5.5,
          grad(-4, 4, [[0, "#fffde7"], [0.5, "#ffd93b"], [1, "#c17900"]]),
          "#fff59d");
        runes(30, 0, 4, "#fff8e1");
        sparkles(def.range * 0.7, 0, 16, "#fff9c4");
        break;
      }
      case "ootsuchi": {
        ctx.strokeStyle = woodG;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(-6, 7);
        ctx.lineTo(def.range - 16, -4);
        ctx.stroke();
        grain(0, def.range - 30, 3, 2);
        rr(def.range - 26, -17, 26, 27, 5, grad(-19, 9, [[0, "#eceff1"], [0.45, "#90a4ae"], [1, "#37474f"]]));
        rr(def.range - 26, -6, 26, 5, 2, gold);
        rr(def.range - 26, 4, 26, 4, 2, darkG);
        rivets([def.range - 21, def.range - 13, def.range - 5], -12);
        rivets([def.range - 21, def.range - 13, def.range - 5], 6.5);
        gem(def.range - 13, -3.5, 4.4, "#81d4fa");
        break;
      }
      case "tsukikage": {
        aura(def.range * 0.62, 0, 34, "rgba(179,229,252,0.85)");
        grip(2, 0, 15);
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(19, 0, 9, -1.9, 1.9);
        ctx.arc(23, 0, 7, 1.9, -1.9, true);
        ctx.closePath();
        ctx.fill();
        outline(1.2);
        blade(def.range - 23, 6,
          grad(-5, 5, [[0, "#ffffff"], [0.5, "#b3e5fc"], [1, "#4f83a8"]]),
          "#e1f5fe");
        sparkles(def.range * 0.72, 0, 22, "#e1f5fe");
        break;
      }
      case "nagayari": {
        aura(def.range * 0.7, -2, 30, "rgba(79,195,247,0.85)");
        ctx.strokeStyle = woodG;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(-14, 7);
        ctx.lineTo(def.range - 34, -3);
        ctx.stroke();
        for (let i = 0; i < 4; i++)
          rr(-4 + i * 16, 2.6 - i * 1.7, 4, 7, 1.8, gold);
        ctx.fillStyle = grad(-11, 5, [[0, "#ffffff"], [0.45, "#81d4fa"], [1, "#01579b"]]);
        ctx.save();
        ctx.shadowColor = "#4fc3f7";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(def.range - 34, -11);
        ctx.lineTo(def.range, -3);
        ctx.lineTo(def.range - 34, 5);
        ctx.lineTo(def.range - 26, -3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        gem(def.range - 34, -3, 4, "#b3e5fc");
        sparkles(def.range * 0.78, -3, 18, "#e1f5fe");
        break;
      }
      case "ryuurin": {
        aura(def.range * 0.68, -6, 34, "rgba(239,83,80,0.85)");
        ctx.strokeStyle = woodG;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(-8, 9);
        ctx.lineTo(def.range - 24, -7);
        ctx.stroke();
        ctx.fillStyle = grad(-22, 6, [[0, "#ffcdd2"], [0.45, "#e53935"], [1, "#6a0000"]]);
        ctx.save();
        ctx.shadowColor = "#ef5350";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(def.range - 34, -24);
        ctx.quadraticCurveTo(def.range + 2, -17, def.range - 2, 5);
        ctx.quadraticCurveTo(def.range - 20, -3, def.range - 32, 7);
        ctx.quadraticCurveTo(def.range - 26, -9, def.range - 34, -24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        ctx.fillStyle = "rgba(255,205,210,0.6)";
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++) {
            ctx.beginPath();
            ctx.arc(def.range - 26 + i * 8, -14 + j * 9, 3.6, 0, Math.PI);
            ctx.fill();
          }
        gem(def.range - 20, -8, 5, "#ffd93b");
        break;
      }
      case "sousei": {
        aura(def.range * 0.62, 2, 34, "rgba(206,147,216,0.9)");
        grip(2, -2, 15);
        guard(gold);
        blade(def.range - 23, 6,
          grad(-5, 5, [[0, "#f3e5f5"], [0.5, "#ce93d8"], [1, "#6a1b9a"]]),
          "#f3e5f5");
        ctx.save();
        ctx.translate(6, 11);
        ctx.rotate(0.48);
        grip(-8, 0, 12);
        blade(Math.round(def.range * 0.62), 5,
          grad(-4, 4, [[0, "#e1f5fe"], [0.5, "#81d4fa"], [1, "#01579b"]]),
          "#e1f5fe");
        ctx.restore();
        sparkles(def.range * 0.72, 2, 24, "#f3e5f5");
        break;
      }
      case "oougama": {
        aura(def.range * 0.68, -6, 38, "rgba(171,71,188,0.9)");
        ctx.strokeStyle = grad(-6, 6, [[0, "#607d8b"], [1, "#12001f"]]);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-10, 13);
        ctx.lineTo(def.range - 34, -13);
        ctx.stroke();
        for (let i = 0; i < 3; i++)
          circ(2 + i * 14, 6 - i * 7, 3, gold);
        ctx.fillStyle = grad(-18, 8, [[0, "#f3e5f5"], [0.45, "#ab47bc"], [1, "#311b4d"]]);
        ctx.save();
        ctx.shadowColor = "#ce93d8";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.moveTo(def.range - 36, -17);
        ctx.quadraticCurveTo(def.range + 2, -20, def.range, 6);
        ctx.quadraticCurveTo(def.range - 18, -7, def.range - 34, -6);
        ctx.quadraticCurveTo(def.range - 26, -12, def.range - 36, -17);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        outline();
        gem(def.range - 28, -11, 5, "#ffd93b");
        sparkles(def.range * 0.74, -6, 24, "#f3e5f5");
        break;
      }
      case "shuuenken": {
        aura(def.range * 0.62, 0, 44, "rgba(94,53,177,1)");
        grip(1, 0, 16);
        guard(grad(-8, 8, [[0, "#9575cd"], [1, "#12001f"]]));
        blade(def.range - 23, 11,
          grad(-7, 7, [[0, "#b39ddb"], [0.42, "#311b4d"], [1, "#000000"]]),
          "#d1c4e9");
        ctx.strokeStyle = "#b39ddb";
        ctx.lineWidth = 2;
        ctx.save();
        ctx.shadowColor = "#9575cd";
        ctx.shadowBlur = 12;
        for (const [x, y] of [[34, -3], [def.range * 0.55, 2], [def.range - 26, -2]] as const) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 7, y + 3);
          ctx.lineTo(x + 4, y + 6);
          ctx.stroke();
        }
        ctx.restore();
        gem(36, 0, 5.4, "#d1c4e9");
        sparkles(def.range * 0.72, 0, 30, "#d1c4e9");
        break;
      }
      default: {
        // any future weapon still gets material, trim and aura
        aura(16, 0, 30, def.glow);
        rr(-15, -3, 15, 11, 4, woodG);
        barrel(0, 0, 31, 13, bodyG);
        runes(7, 0, 3, def.glow);
        gem(8, 0, 4.4, def.color);
        sparkles(24, 0, 18, def.glow);
      }
    }
  }

  // the equipped weapon, aimed where it will strike.
  // Melee weapons are drawn from the body centre
  // (fromBody) with the tip exactly def.range away —
  // emanating from the body at rest and through the
  // swing alike. Guns sit in the paw. Each weapon has
  // its own silhouette so an opponent's loadout reads
  // at a glance across the arena.
  // tier ornament in the weapon's own local frame: a
  // glinting gem from 豪華 up, motes orbiting the weapon
  // from 絢爛 up, a turning ring for 伝説 and a gold-and-
  // dark double ring for 神話級. Decoration only — the
  // silhouette and tip stay exactly where they were.
  private drawWeaponOrnament(def: WeaponDef, fromBody: boolean) {
    const tier = weaponTier(def);
    if (tier < 2 || this.fxLevel === 0) return;
    const ctx = this.ctx;
    const cx = fromBody ? def.range * 0.42 : 15;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = def.glow;
    star4(ctx, fromBody ? 20 : 8, -7,
      3.4 + tier * 0.7 + Math.sin(this.time * 5) * 0.8);
    if (tier >= 3 && this.fxLevel >= 2) {
      const motes = tier + 1;
      for (let i = 0; i < motes; i++) {
        const a = this.time * 3.4 + (i / motes) * Math.PI * 2;
        ctx.globalAlpha = 0.55 + 0.4 * Math.sin(this.time * 6 + i * 1.9);
        star4(ctx,
          cx + Math.cos(a) * (15 + tier * 2.4),
          Math.sin(a) * (11 + tier * 1.8),
          3 + tier * 0.55);
      }
    }
    if (tier >= 4 && this.fxLevel >= 2) {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = tier >= 5 ? "#ffd93b" : def.glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, 0, 19 + tier * 2.6, 8 + tier * 1.5,
        Math.sin(this.time * 2.2) * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      if (tier >= 5) {
        ctx.strokeStyle = "#311b4d";
        ctx.beginPath();
        ctx.ellipse(cx, 0, 24 + tier * 2.6, 11 + tier * 1.5,
          -Math.sin(this.time * 1.7) * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  private drawWeapon(
    x: number, y: number, angle: number, def: WeaponDef, recoil = 0,
    fromBody = false,
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-recoil, 0);
    if (Math.cos(angle) < 0) ctx.scale(1, -1);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (this.save.quality === "pretty") {
      this.drawWeaponPrettyBody(def);
      this.drawWeaponOrnament(def, fromBody);
      ctx.restore();
      return;
    }
    const wood = "#8d5a2b";
    const steel = "#90a4ae";
    switch (def.id) {
      case "starbow": {
        ctx.strokeStyle = wood;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(6, 0, 21, -1.25, 1.25);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(6 + Math.cos(-1.25) * 21, Math.sin(-1.25) * 21);
        ctx.lineTo(-4, 0);
        ctx.lineTo(6 + Math.cos(1.25) * 21, Math.sin(1.25) * 21);
        ctx.stroke();
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(26, 0);
        ctx.stroke();
        ctx.fillStyle = def.color;
        star4(ctx, 28, 0, 6);
        break;
      }
      case "windshot": {
        ctx.fillStyle = wood;
        roundRect(ctx, -14, 1, 16, 7, 3);
        ctx.fill();
        ctx.fillStyle = steel;
        roundRect(ctx, 0, -4.5, 30, 9, 4);
        ctx.fill();
        ctx.fillStyle = "#546e7a";
        roundRect(ctx, 24, -5.5, 8, 11, 3);
        ctx.fill();
        ctx.fillStyle = def.color;
        ctx.fillRect(4, -2, 16, 4);
        break;
      }
      case "flamestaff": {
        ctx.strokeStyle = wood;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-16, 8);
        ctx.lineTo(20, -4);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(24, -5, 8 + Math.sin(this.time * 9) * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd93b";
        ctx.beginPath();
        ctx.arc(24, -5, 4.4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "icespear": {
        ctx.strokeStyle = "#b3e5fc";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-18, 4);
        ctx.lineTo(20, -2);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(20, -7);
        ctx.lineTo(36, -2);
        ctx.lineTo(20, 3);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "thunderrifle": {
        ctx.fillStyle = "#37474f";
        roundRect(ctx, -16, 0, 18, 8, 3);
        ctx.fill();
        roundRect(ctx, 0, -3.5, 38, 7, 3);
        ctx.fill();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(14, -10);
        ctx.lineTo(9, -1);
        ctx.lineTo(14, -1);
        ctx.lineTo(10, 7);
        ctx.lineTo(19, -3);
        ctx.lineTo(14, -3);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "dragoncannon": {
        ctx.fillStyle = "#6d4c41";
        roundRect(ctx, -14, -2, 16, 10, 4);
        ctx.fill();
        ctx.fillStyle = def.color;
        roundRect(ctx, 0, -8, 30, 16, 7);
        ctx.fill();
        ctx.fillStyle = "#b71c1c";
        for (const dy of [-4.5, 4.5]) {
          ctx.beginPath();
          ctx.arc(30, dy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ffd93b";
        star4(ctx, 12, 0, 6);
        break;
      }
      case "starcannon": {
        ctx.fillStyle = "#4a148c";
        roundRect(ctx, -16, -3, 18, 11, 4);
        ctx.fill();
        ctx.fillStyle = def.color;
        roundRect(ctx, 0, -10, 34, 20, 9);
        ctx.fill();
        ctx.fillStyle = "#311b4d";
        ctx.beginPath();
        ctx.arc(34, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd93b";
        star4(ctx, 14, 0, 8);
        star4(ctx, 26, -7, 4.5);
        break;
      }
      case "bokken":
      case "tantou":
      case "tsukikage":
      case "sousei":
      case "shuuenken": {
        // blades from the body: grip, guard, then the edge
        // out to the exact reach — length and heft tell
        // the weapon apart at a glance
        const big = def.id === "shuuenken";
        const len = def.range - 23;
        const wid = big ? 8 : def.id === "bokken" ? 6 : 4.4;
        ctx.strokeStyle = "#37474f";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(18, 0);
        ctx.stroke();
        ctx.fillStyle = "#c9a227";
        ctx.fillRect(17, -6, 3.4, 12);
        ctx.fillStyle = def.id === "bokken" ? wood : def.color;
        ctx.beginPath();
        ctx.moveTo(23, -wid / 2);
        ctx.quadraticCurveTo(23 + len * 0.7, -wid / 2 - 2, def.range, 0);
        ctx.quadraticCurveTo(23 + len * 0.7, wid / 2, 23, wid / 2);
        ctx.closePath();
        ctx.fill();
        if (def.id === "sousei") {
          ctx.save();
          ctx.translate(6, 10);
          ctx.rotate(0.5);
          ctx.fillStyle = def.glow;
          ctx.beginPath();
          ctx.moveTo(10, -2);
          ctx.quadraticCurveTo(def.range * 0.45, -4, def.range * 0.68, 0);
          ctx.quadraticCurveTo(def.range * 0.45, 2, 10, 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (big) {
          ctx.fillStyle = "#ffd93b";
          star4(ctx, 34, 0, 5.5);
        }
        break;
      }
      case "ootsuchi": {
        ctx.strokeStyle = wood;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-6, 6);
        ctx.lineTo(def.range - 16, -4);
        ctx.stroke();
        ctx.fillStyle = def.color;
        roundRect(ctx, def.range - 26, -16, 26, 24, 4);
        ctx.fill();
        ctx.fillStyle = "#546e7a";
        ctx.fillRect(def.range - 26, -4, 26, 4);
        break;
      }
      case "nagayari": {
        ctx.strokeStyle = "#8d5a2b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-14, 6);
        ctx.lineTo(def.range - 34, -3);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(def.range - 34, -9);
        ctx.lineTo(def.range, -3);
        ctx.lineTo(def.range - 34, 3);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "ryuurin": {
        ctx.strokeStyle = wood;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-8, 8);
        ctx.lineTo(def.range - 24, -6);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(def.range - 34, -22);
        ctx.quadraticCurveTo(def.range + 1, -15, def.range - 2, 4);
        ctx.quadraticCurveTo(def.range - 20, -2, def.range - 32, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd93b";
        star4(ctx, def.range - 20, -8, 5);
        break;
      }
      case "oougama": {
        ctx.strokeStyle = "#37474f";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-10, 12);
        ctx.lineTo(def.range - 34, -12);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(def.range - 36, -16);
        ctx.quadraticCurveTo(def.range + 2, -18, def.range, 5);
        ctx.quadraticCurveTo(def.range - 18, -6, def.range - 34, -6);
        ctx.closePath();
        ctx.fill();
        break;
      }
      default: {
        // ひのきのパチンコ: a forked twig and a band
        ctx.strokeStyle = wood;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-6, 10);
        ctx.lineTo(4, 0);
        ctx.lineTo(12, -11);
        ctx.moveTo(4, 0);
        ctx.lineTo(14, 8);
        ctx.stroke();
        ctx.strokeStyle = "#e53935";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(12, -11);
        ctx.lineTo(2, -1);
        ctx.lineTo(14, 8);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(4, -1, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    this.drawWeaponOrnament(def, fromBody);
    ctx.restore();
  }

  // arena dressing: crossed banners, torches, a trophy over
  // the centre pillar. Plain shapes in performance mode,
  // flickering flames and cloth sway elsewhere.
  private drawArenaDecor(viewW: number) {
    const ctx = this.ctx;
    const t = this.time;
    // warp pads on the tower roofs, labelled so the flank
    // route reads at a glance
    for (const pad of ARENA_PADS) {
      if (pad.x < this.camX - 90 || pad.x > this.camX + viewW + 90) continue;
      ctx.save();
      ctx.fillStyle = "rgba(171,71,188,0.35)";
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y - 3, 34, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ce93d8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y - 3, 34, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      this.drawTextSign("転送", pad.x, pad.y - 34);
    }
    ctx.save();
    // the colosseum's name over the central tower, in gold —
    // nobody wonders where the battle area is once inside
    {
      const cx = FLOOR_W / 2;
      if (cx > this.camX - 320 && cx < this.camX + viewW + 320) {
        const grad = ctx.createLinearGradient(0, ARENA_Y - 880, 0, ARENA_Y - 790);
        grad.addColorStop(0, "#3d1030");
        grad.addColorStop(1, "#6e1430");
        ctx.fillStyle = grad;
        roundRect(ctx, cx - 190, ARENA_Y - 884, 380, 96, 20);
        ctx.fill();
        ctx.strokeStyle = "#ffd93b";
        ctx.lineWidth = 4;
        roundRect(ctx, cx - 190, ARENA_Y - 884, 380, 96, 20);
        ctx.stroke();
        ctx.font = `900 54px ${FONT_DISPLAY}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffd93b";
        ctx.fillText("⚔ 決闘場 ⚔", cx, ARENA_Y - 834);
      }
    }
    // hanging banners along the back wall
    for (let i = 0; i < 7; i++) {
      const bx = 260 + i * 360;
      if (bx < this.camX - 120 || bx > this.camX + viewW + 120) continue;
      const sway = this.perf ? 0 : Math.sin(t * 1.6 + i * 1.3) * 3;
      ctx.fillStyle = i % 2 === 0 ? "#6a1b9a" : "#ad1457";
      ctx.beginPath();
      ctx.moveTo(bx - 34, ARENA_Y - 800);
      ctx.lineTo(bx + 34, ARENA_Y - 800);
      ctx.lineTo(bx + 34 + sway, ARENA_Y - 660);
      ctx.lineTo(bx + sway, ARENA_Y - 628);
      ctx.lineTo(bx - 34 + sway, ARENA_Y - 660);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd93b";
      star4(ctx, bx + sway * 0.5, ARENA_Y - 730, 17);
      ctx.fillStyle = "#4e342e";
      ctx.fillRect(bx - 42, ARENA_Y - 808, 84, 8);
    }
    // torches on the shelves and watchtowers
    const torches: [number, number][] = [
      [180, ARENA_Y - 150], [FLOOR_W - 180, ARENA_Y - 150],
      [420, ARENA_Y - 460], [FLOOR_W - 420, ARENA_Y - 460],
      [FLOOR_W / 2 - 90, ARENA_Y - 280], [FLOOR_W / 2 + 90, ARENA_Y - 280],
    ];
    for (const [tx, ty] of torches) {
      if (tx < this.camX - 80 || tx > this.camX + viewW + 80) continue;
      ctx.fillStyle = "#4e342e";
      ctx.fillRect(tx - 3, ty - 34, 6, 34);
      ctx.fillStyle = "#6d4c41";
      roundRect(ctx, tx - 9, ty - 44, 18, 12, 4);
      ctx.fill();
      const fl = this.perf ? 0 : Math.sin(t * 11 + tx) * 2.2;
      ctx.fillStyle = "#ff7043";
      ctx.beginPath();
      ctx.ellipse(tx + fl * 0.4, ty - 56, 8, 13 + fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd93b";
      ctx.beginPath();
      ctx.ellipse(tx + fl * 0.4, ty - 52, 4.2, 7.5 + fl * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!this.flat) {
        ctx.globalAlpha = 0.16 + 0.04 * Math.sin(t * 9 + tx);
        ctx.fillStyle = "#ffb74d";
        ctx.beginPath();
        ctx.arc(tx, ty - 54, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // the champion's trophy above the centre pillar
    const cx = FLOOR_W / 2;
    if (cx > this.camX - 120 && cx < this.camX + viewW + 120) {
      const bob = this.perf ? 0 : Math.sin(t * 1.8) * 4;
      const ty = ARENA_Y - 540 + bob;
      ctx.fillStyle = "#ffb300";
      ctx.beginPath();
      ctx.moveTo(cx - 24, ty - 26);
      ctx.lineTo(cx + 24, ty - 26);
      ctx.quadraticCurveTo(cx + 22, ty + 4, cx + 7, ty + 10);
      ctx.lineTo(cx + 7, ty + 20);
      ctx.lineTo(cx + 15, ty + 20);
      ctx.lineTo(cx + 15, ty + 28);
      ctx.lineTo(cx - 15, ty + 28);
      ctx.lineTo(cx - 15, ty + 20);
      ctx.lineTo(cx - 7, ty + 20);
      ctx.lineTo(cx - 7, ty + 10);
      ctx.quadraticCurveTo(cx - 22, ty + 4, cx - 24, ty - 26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffb300";
      ctx.lineWidth = 5;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + dir * 27, ty - 14, 9, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5, dir < 0);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff8e1";
      star4(ctx, cx, ty - 12, 9);
    }
    ctx.restore();
  }

  private drawProjectiles() {
    if (this.projectiles.length === 0 && this.swings.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = "round";
    // melee swing arcs: a bright sector sweeping across its
    // arc, so the reach and direction of a 近距離武器 read
    // instantly — in パフォーマンス too, as a plain sector
    for (const sw of this.swings) {
      if (sw.t > sw.dur) continue; // recovery: blade only
      const def = weaponById(sw.weapon);
      const tier = weaponTier(def);
      const k = Math.min(1, sw.t / sw.dur);
      const arc = meleeArc(def);
      const sweep = this.swingSweep(sw);
      const fade = 1 - k * 0.55;
      ctx.globalAlpha = (this.perf ? 0.34 : 0.3) * fade;
      if (this.save.quality === "pretty") {
        const g = ctx.createRadialGradient(sw.x, sw.y, 4, sw.x, sw.y, def.range);
        g.addColorStop(0, def.glow);
        g.addColorStop(0.65, def.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
      } else ctx.fillStyle = def.color;
      // the whole hit sector first, faint: the hit lands
      // the moment the swing starts, so the full reach
      // must be visible at once, not only where the sweep
      // has reached
      ctx.globalAlpha = (this.perf ? 0.2 : 0.16) * fade;
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.arc(sw.x, sw.y, def.range, sw.angle - arc, sw.angle + arc);
      ctx.closePath();
      ctx.fill();
      // the swept part of the sector, in the direction
      // the blade actually travelled
      const sweptFrom = sw.dir === 1 ? sw.angle - arc : sweep;
      const sweptTo = sw.dir === 1 ? sweep : sw.angle + arc;
      ctx.globalAlpha = (this.perf ? 0.34 : 0.3 + tier * 0.035) * fade;
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.arc(sw.x, sw.y, def.range, sweptFrom, sweptTo);
      ctx.closePath();
      ctx.fill();
      // 軌跡の残像: layered trailing bands behind the
      // blade, more and brighter the dearer the weapon —
      // every band inside the same hit sector, radius
      // never past def.range
      if (tier >= 1 && this.fxLevel >= 1) {
        const bands = this.fxLevel === 1 ? 1
          : this.fxLevel === 3 ? tier + 2 : tier + 1;
        for (let i = 1; i <= bands; i++) {
          const back = sweep - sw.dir * i * 0.17;
          const front = sweep - sw.dir * (i - 1) * 0.17;
          ctx.globalAlpha = fade * 0.34 * (1 - i / (bands + 1)) *
            (0.6 + tier * 0.14);
          ctx.fillStyle = i % 2 ? def.glow : def.color;
          ctx.beginPath();
          ctx.moveTo(sw.x, sw.y);
          ctx.arc(sw.x, sw.y, def.range,
            Math.min(back, front), Math.max(back, front));
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = def.color;
      }
      ctx.globalAlpha = 0.95 * fade;
      ctx.strokeStyle = this.perf ? "#ffffff" : def.glow;
      ctx.lineWidth = this.perf ? 4 : 5 + tier * 0.9;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, def.range,
        Math.min(sweep, sweep - sw.dir * (0.5 + tier * 0.09)),
        Math.max(sweep, sweep - sw.dir * (0.5 + tier * 0.09)));
      ctx.stroke();
      if (sw.finisher && this.fxLevel >= 1) {
        // the finisher's ring at the exact reach edge
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = tier >= 5 ? "#ffd93b" : def.glow;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, def.range, sw.angle - arc, sw.angle + arc);
        ctx.stroke();
      }
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.lineTo(
        sw.x + Math.cos(sweep) * (def.range),
        sw.y + Math.sin(sweep) * (def.range),
      );
      ctx.stroke();
      if (this.pretty) {
        // きれいMAX: concentric inner arcs and a bright
        // core line inside the same hit sector
        ctx.strokeStyle = def.glow;
        for (let i = 1; i <= 3; i++) {
          ctx.globalAlpha = fade * (0.5 - i * 0.11);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, def.range * (1 - i * 0.18),
            Math.min(sweep, sweep - sw.dir * 0.7),
            Math.max(sweep, sweep - sw.dir * 0.7));
          ctx.stroke();
        }
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x + Math.cos(sweep) * def.range,
          sw.y + Math.sin(sweep) * def.range);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (this.fxLevel >= 2 && tier >= 1) {
        // sparkles ride the exact reach edge — decoration
        // only, the sector radius is still def.range;
        // dearer blades throw more of them, きれいMAX most
        ctx.fillStyle = def.glow;
        const sparks = this.fxLevel === 3 ? 4 + tier * 2 : 2 + tier;
        for (let i = 0; i < sparks; i++) {
          const a = sweep - sw.dir * i * 0.09;
          ctx.globalAlpha = fade * Math.max(0.15, 0.9 - i * 0.11);
          star4(ctx,
            sw.x + Math.cos(a) * def.range,
            sw.y + Math.sin(a) * def.range,
            4 + tier * 0.7 - i * 0.4);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalAlpha = 1;
    for (const p of this.projectiles) {
      const def = weaponById(p.weapon);
      const tier = weaponTier(def);
      const sp = Math.hypot(p.vx, p.vy) || 1;
      // the trail lengthens with the tier; the head —
      // the part that hits — never moves
      const trailLen = (def.splash > 0 ? 22 : 30) *
        (this.perf ? 1 : 1 + tier * 0.34);
      const tx = p.x - (p.vx / sp) * trailLen;
      const ty = p.y - (p.vy / sp) * trailLen;
      if (!this.perf) {
        ctx.strokeStyle = def.glow;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = def.splash > 0 ? 9 : 6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      if (this.fxLevel >= 2 && tier >= 1) {
        // layered glow trail + trailing sparkles; the head
        // stays at p.x/p.y so what you see is what hits.
        // きれいMAX glows, 自動・普通 keep the sparkles.
        if (this.save.quality === "pretty") {
          ctx.save();
          ctx.shadowColor = def.color;
          ctx.shadowBlur = 12 + tier * 4;
          ctx.strokeStyle = def.color;
          ctx.globalAlpha = 0.75;
          ctx.lineWidth = (def.splash > 0 ? 7 : 4.6) + tier * 0.7;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = def.glow;
        const sparks = this.fxLevel === 3 ? 2 + tier : tier;
        for (let i = 1; i <= sparks; i++) {
          const k = i / (sparks + 1);
          ctx.globalAlpha = Math.max(0.18, 0.9 - i * 0.13);
          star4(ctx,
            p.x + (tx - p.x) * k,
            p.y + (ty - p.y) * k +
              Math.sin(this.time * 18 + i * 2.1) * (2 + tier * 0.7),
            3.8 + tier * 0.8 - i * 0.5);
        }
        if (tier >= 5) {
          // 神話級: a dark heart inside the glow
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = "#1a0b2e";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (this.pretty) {
        // きれいMAX: a waving ribbon trail and a halo on
        // the head — decoration only, the head that hits
        // stays exactly at p.x/p.y
        const nx = -(p.vy / sp);
        const ny = p.vx / sp;
        ctx.strokeStyle = def.glow;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) {
          const k = i / 8;
          const wave = Math.sin(this.time * 26 - k * 7) *
            5.5 * k * (1 + tier * 0.22);
          const px2 = p.x + (tx - p.x) * k + nx * wave;
          const py2 = p.y + (ty - p.y) * k + ny * wave;
          if (i === 0) ctx.moveTo(px2, py2);
          else ctx.lineTo(px2, py2);
        }
        ctx.stroke();
        const halo = ctx.createRadialGradient(
          p.x, p.y, 1, p.x, p.y, 15 + tier * 2.4);
        halo.addColorStop(0, def.glow);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15 + tier * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = def.color;
      ctx.lineWidth = def.splash > 0 ? 5 : 3.4;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, def.splash > 0 ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      if (!this.perf) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawPlayer() {
    if (this.invuln > 0 && Math.floor(this.time * 14) % 2 === 0) return;
    const ctx = this.ctx;
    const arenaDead = this.inArena && this.pvpDead();
    if (arenaDead) ctx.globalAlpha = 0.35;
    const eframe = this.emoteFrame();
    const bframe = eframe ? null : this.bondFrame();
    const pose: Pose = eframe ? eframe.player.pose : this.currentPose();
    const faceEff: 1 | -1 = eframe && eframe.player.flip
      ? (this.facing === 1 ? -1 : 1)
      : this.facing;
    // afterimages of the fast flourishes, fading behind
    // (きれいMAXはいつも、自動・普通は絢爛以上のスキンで)
    for (const a of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.4, a.life * 1.3);
      ctx.translate(a.x + PW / 2, a.y + PH / 2);
      ctx.rotate(a.rot);
      ctx.scale(a.facing, 1);
      if (this.flat) {
        // flat modes blit the cached sprite, tinted by the
        // skin's signature colour underneath
        const [, flairColor] = skinFlairOf(this.save.skin);
        ctx.globalAlpha *= 0.55;
        ctx.fillStyle = flairColor;
        roundRect(ctx, -PW / 2, -PH / 2 + 6, PW, PH - 6, 11);
        ctx.fill();
        ctx.globalAlpha = Math.min(0.34, a.life * 1.1);
        ctx.drawImage(
          this.charSprite(a.pose, a.pose === "glide"),
          -80, -80, 160, 160,
        );
      } else {
        // きれいMAX: signature-colour aura under the ghost
        // plus trailing sparkles, so fast flourishes smear
        // in the skin's own colour
        const [, flairColor] = skinFlairOf(this.save.skin);
        ctx.globalAlpha = Math.min(0.3, a.life);
        ctx.fillStyle = flairColor;
        ctx.beginPath();
        ctx.ellipse(0, 2, 26, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.min(0.46, a.life * 1.45);
        ctx.drawImage(
          this.charSprite(a.pose, a.pose === "glide"),
          -80, -80, 160, 160,
        );
        ctx.fillStyle = flairColor;
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = Math.min(0.7, a.life * 1.6) *
            (1 - i * 0.28);
          star4(ctx, -a.facing * (14 + i * 11),
            -12 + i * 13 + Math.sin(this.time * 9 + i * 2) * 3,
            4.6 - i * 0.9);
        }
      }
      ctx.restore();
    }
    if (this.pretty && !this.grounded &&
        Math.hypot(this.vx, this.vy) > 520) {
      // きれいMAX speed lines on a fast dive / dash / glide
      const sp = Math.hypot(this.vx, this.vy);
      const ux = this.vx / sp;
      const uy = this.vy / sp;
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * 13;
        const len = 34 + (i % 3) * 16;
        const bx = this.px + PW / 2 - ux * 26 - uy * off;
        const by = this.py + PH / 2 - uy * 26 + ux * off;
        ctx.globalAlpha = 0.24 + (i % 3) * 0.12;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - ux * len, by - uy * len);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    if (this.flat) {
      ctx.fillRect(this.px + PW / 2 - 15, this.py + PH + 2, 30, 5);
    } else {
      ctx.beginPath();
      ctx.ellipse(this.px + PW / 2, this.py + PH + 5, 17, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // my own gold diamond ring in the arena: self is never
    // confused with a blue ally or a red enemy
    if (this.inArena && !this.spectating)
      this.drawAffilRing(this.px + PW / 2, this.py + PH, "self");
    // a fox who has lived before carries starlight: small stars
    // orbit it, one more for every few lives (drawn, never simulated)
    if (!this.flat && this.save.rebirths > 0) {
      const stars = Math.min(6, 2 + this.save.rebirths);
      ctx.fillStyle = "#ce93d8";
      for (let i = 0; i < stars; i++) {
        const a = this.time * 1.8 + (i / stars) * Math.PI * 2;
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(this.time * 3 + i * 1.7);
        star4(
          ctx,
          this.px + PW / 2 + Math.cos(a) * 30,
          this.py + PH / 2 + Math.sin(a) * 22,
          6,
        );
      }
      ctx.globalAlpha = 1;
    }
    const rawStretch = this.grounded
      ? 1 - this.squash * 0.18
      : 1 + Math.min(0.14, Math.abs(this.vy) * 0.00012);
    const stretch = Math.min(1.2, Math.max(0.72, rawStretch));
    const pt = this.poseTransform(pose);
    ctx.save();
    ctx.translate(this.px + PW / 2, this.py + PH / 2);
    if (bframe) {
      // なれ合い: the low, close routine straight from the
      // pair's choreography; physics never moves
      const p = bframe.player;
      ctx.translate(this.facing * p.dx, p.dy);
      ctx.rotate(this.facing * p.rot);
      ctx.scale(p.sx, p.sy);
    } else if (eframe) {
      // the routine itself: where the body travels, how it
      // turns and stretches, straight from the pair's
      // choreography — the physics body never moves, so a
      // dance on a ledge cannot dance off it
      const p = eframe.player;
      ctx.translate(this.facing * p.dx, p.dy);
      ctx.rotate(this.facing * p.rot);
      ctx.scale(p.sx, p.sy);
    } else {
      const sw = this.swings.find((w) => w.owner === "me");
      // the whole body throws the swing: wound back at
      // the start, rolled through the cut, settling as
      // the blade recovers — stronger mid-glide, where
      // the wing and blade sweep together
      let attackTilt = 0;
      if (sw) {
        attackTilt = this.swingBodyTilt(sw, this.facing) *
          (this.gliding && !this.grounded && !sw.finisher ? 1.35 : 1);
      } else {
        // firing leans the body back against the kick,
        // deeper the dearer the gun
        const held = weaponById(this.heldWeaponId());
        attackTilt = -Math.sign(Math.cos(this.lastShotAngle) || 1) *
          0.13 * this.recoilKick(this.lastShotAt, held.id) *
          (1 + weaponTier(held) * 0.12);
      }
      ctx.translate(0, pt.dy);
      ctx.rotate(pt.rot + attackTilt);
      ctx.scale(
        (2 - stretch > 1.18 ? 1.18 : 1 / Math.sqrt(stretch)) * pt.sx,
        stretch * pt.sy,
      );
    }
    ctx.translate(-PW / 2, -PH / 2);
    const gliding = pose === "glide" || (this.gliding && !this.grounded);
    if (this.perf) {
      // パフォーマンス: the fox is one plain shape with a
      // facing notch — position and direction only.
      ctx.fillStyle = "#ffb74d";
      roundRect(ctx, 2, 8, PW - 4, PH - 8, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,26,40,0.85)";
      ctx.lineWidth = 2.4;
      roundRect(ctx, 2, 8, PW - 4, PH - 8, 10);
      ctx.stroke();
      ctx.fillStyle = "#141a28";
      const eyeX = faceEff === 1 ? PW - 12 : 8;
      ctx.fillRect(eyeX, 20, 5, 7);
      ctx.fillStyle = "#e3c565";
      ctx.fillRect(faceEff === 1 ? PW - 4 : 0, 30, 4, 10);
    } else if (this.flat) {
      // cached character sprite: one blit, full illustration,
      // at auto/light/performance alike
      ctx.drawImage(
        this.charSprite(pose, gliding, undefined, faceEff),
        PW / 2 - 80, PH / 2 - 80, 160, 160,
      );
    } else if (!this.flat) {
      // きれいMAX: live vector art, smooth at any refresh rate
      this.drawCharacter(
        0, 0, faceEff, this.runPhase, skinById(this.save.skin),
        pose, gliding, this.save.hat, this.save.outfit,
      );
    }
    ctx.restore();
    const heldDef = weaponById(this.heldWeaponId());
    // a melee weapon emanates from the body at all times —
    // tower, arena, practice, mid-glide — never only for
    // the instant of the swing; a gun shows where it can
    // fire, and either dances during an emote
    if (((this.inArena || this.inPractice) || eframe ||
        (isMelee(heldDef) && this.started)) &&
        !this.spectating && !this.pvpDead()) {
      const def = heldDef;
      const recoil = Math.max(0, this.fireCd - def.cd + 0.12) * 40 *
        (1 + weaponTier(def) * 0.35);
      // While it swings the blade rides the exact sweep of
      // the hit sector, grip on the sector's centre line,
      // so wing, body and blade read as one motion and the
      // tip you see is the reach that hits. At rest it
      // points the way the fox faces, pitched with the
      // body: nose-down through a glide dive, rising
      // through the flare, bobbing on the run. During an
      // emote the weapon dances with its own class of
      // motion. A gun follows the reticle.
      const ownSwing = this.swings.find((w) => w.owner === "me");
      const kick = isMelee(def) || eframe
        ? 0
        : this.recoilKick(this.lastShotAt, def.id);
      const charge = isMelee(def) || this.fireCd <= 0
        ? 1
        : 1 - this.fireCd / def.cd;
      let aim: number;
      if (eframe) {
        const rel = weaponEmoteAngle(
          def, this.emoteT / this.emoteDur);
        aim = faceEff === 1 ? rel : Math.PI - rel;
      } else if (isMelee(def) && ownSwing) {
        aim = this.swingSweep(ownSwing);
      } else if (isMelee(def)) {
        const rest = gliding
          ? this.glidePitch + Math.sin(this.time * 7) * 0.05 + 0.1
          : pose === "run"
            ? 0.14 + Math.sin(this.runPhase) * 0.09
            : pose === "crouch"
              ? 0.38
              : !this.grounded
                ? Math.max(-0.3, Math.min(0.55, this.vy * 0.00045)) + 0.08
                : 0.12 + Math.sin(this.time * 2) *
                    (0.04 + weaponTier(def) * 0.022) +
                  // a dear blade idly flourishes in the paw
                  (weaponTier(def) >= 4
                    ? Math.sin(this.time * 1.3) * 0.16
                    : 0);
        aim = this.facing === 1 ? rest : Math.PI - rest;
      } else {
        // muzzle rise: the gun climbs against the kick
        // and settles back onto the reticle line; while
        // it reloads a dear gun rolls through its charge.
        // The barrel follows the same small assist bend
        // the bullet will take, so gun, sight line and
        // shot all agree.
        const assist = eframe ? null : this.assistedAim(def);
        const baseAim = assist?.angle ?? this.aimAngle;
        aim = baseAim -
          Math.sign(Math.cos(baseAim) || 1) *
            (kick * (0.16 + weaponTier(def) * 0.03) +
              this.chargeTilt(def, charge));
        this.aimLock = assist
          ? { x: assist.x, y: assist.y } : null;
      }
      // melee geometry is drawn from the body centre, so
      // the tip lands exactly def.range away; a gun sits
      // in the paw as before
      const wx = isMelee(def)
        ? this.px + PW / 2 + (eframe ? faceEff * eframe.player.dx : 0)
        : this.px + PW / 2 +
          (eframe ? faceEff * eframe.player.dx : 0) +
          Math.cos(aim) * 14;
      const wy = isMelee(def)
        ? this.py + PH / 2 + 8 + (this.crouching ? 10 : 0) +
          (eframe ? eframe.player.dy : 0)
        : this.py + PH / 2 + 12 + (this.crouching ? 10 : 0) +
          (eframe ? eframe.player.dy : 0) +
          Math.sin(aim) * 14;
      if (!isMelee(def) && !eframe) {
        // the reticle is always on for a gun: a sight line
        // to the weapon's true reach (the projectile dies
        // exactly there) and a ring at that distance. The
        // line is dark-outlined so it reads on bright sky
        // and black performance fields alike; when the
        // gentle assist is bending toward an enemy the
        // whole sight turns green and brackets that enemy,
        // so the player can see the shot will be helped.
        const reach = def.range;
        const rx = wx + Math.cos(aim) * reach;
        const ry = wy + Math.sin(aim) * reach;
        const locked = this.aimLock !== null;
        ctx.save();
        ctx.lineCap = "round";
        for (const [style, width] of [
          ["rgba(10,14,28,0.55)", this.perf ? 5 : 4.4],
          [locked ? (this.perf ? "rgba(0,150,80,0.95)"
              : "rgba(105,240,174,0.95)")
            : this.perf ? "rgba(20,26,40,0.92)"
            : "rgba(255,255,255,0.62)", this.perf ? 2.8 : 2.4],
        ] as const) {
          ctx.strokeStyle = style;
          ctx.lineWidth = width;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(wx + Math.cos(aim) * 34, wy + Math.sin(aim) * 34);
          ctx.lineTo(rx, ry);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        const ringColor = locked
          ? (this.perf ? "#009650" : "#69f0ae")
          : (this.perf ? "#e65100" : "#ffd93b");
        ctx.strokeStyle = "rgba(10,14,28,0.65)";
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.arc(rx, ry, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(rx, ry, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
          ctx.moveTo(rx + dx * 17, ry + dy * 17);
          ctx.lineTo(rx + dx * 25, ry + dy * 25);
        }
        ctx.stroke();
        ctx.fillStyle = ringColor;
        ctx.beginPath();
        ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
        ctx.fill();
        if (this.aimLock) {
          // corner brackets on the enemy the bend favours
          const bx = this.aimLock.x;
          const by = this.aimLock.y;
          const hw = 30;
          const hh = 36;
          const arm = 13;
          ctx.strokeStyle = "rgba(10,14,28,0.6)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
            ctx.moveTo(bx + sx * hw, by + sy * hh - sy * arm);
            ctx.lineTo(bx + sx * hw, by + sy * hh);
            ctx.lineTo(bx + sx * hw - sx * arm, by + sy * hh);
          }
          ctx.stroke();
          ctx.strokeStyle = this.perf ? "#009650" : "#69f0ae";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      }
      // arm from shoulder to grip, under the weapon, so
      // the paw visibly holds what swings or fires
      const gripX = isMelee(def)
        ? wx + Math.cos(aim) * 13
        : wx - Math.cos(aim) * recoil;
      const gripY = isMelee(def)
        ? wy + Math.sin(aim) * 13
        : wy - Math.sin(aim) * recoil;
      // the shoulder rides the body's pitch (glide dive
      // and flare included) so the arm never detaches
      const shRot = gliding && !eframe
        ? faceEff * (this.glidePitch + Math.sin(this.time * 7) * 0.05)
        : 0;
      const shOx = faceEff * 7;
      const shOy = 9 + (this.crouching ? 10 : 0);
      this.drawArm(
        this.px + PW / 2 +
          shOx * Math.cos(shRot) - shOy * Math.sin(shRot) +
          (eframe ? faceEff * eframe.player.dx : 0),
        this.py + PH / 2 +
          shOx * Math.sin(shRot) + shOy * Math.cos(shRot) +
          (eframe ? eframe.player.dy : 0),
        gripX, gripY, skinById(this.save.skin), faceEff,
      );
      if (isMelee(def) && ownSwing && !eframe)
        this.drawSwingGhosts(wx, wy, ownSwing, def);
      this.drawWeapon(wx, wy, aim, def, recoil, isMelee(def));
      if (!isMelee(def) && !eframe)
        this.drawCharge(wx, wy, aim, def, charge);
      if (!isMelee(def) && kick > 0)
        this.drawMuzzleFlash(
          wx + Math.cos(aim) * (36 - recoil),
          wy + Math.sin(aim) * (36 - recoil),
          this.lastShotAngle, def, kick,
        );
      if (this.inArena)
        this.drawHpBar(this.px + PW / 2, this.py - 16, this.pvpHp, this.myMaxHp(), true);
    }
    if (arenaDead) ctx.globalAlpha = 1;
  }

  private drawHpBar(
    cx: number, topY: number, hp: number, maxHp: number,
    mine = false, affil?: Affiliation,
  ) {
    const ctx = this.ctx;
    const w = 62;
    const frac = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const side: Affiliation | undefined =
      affil ?? (mine ? "self" : undefined);
    ctx.save();
    ctx.fillStyle = "rgba(29,43,69,0.82)";
    roundRect(ctx, cx - w / 2 - 2, topY - 2, w + 4, 15, 7);
    ctx.fill();
    if (side) {
      ctx.strokeStyle = AFFIL_COLOR[side];
      ctx.lineWidth = 2.2;
      roundRect(ctx, cx - w / 2 - 2, topY - 2, w + 4, 15, 7);
      ctx.stroke();
      this.drawAffilShape(cx - w / 2 - 11, topY + 5.5, 6, side);
    }
    ctx.fillStyle = frac > 0.5 ? "#66bb6a" : frac > 0.25 ? "#ffa726" : "#ef5350";
    if (mine && Date.now() < this.pvpInvulnUntil) ctx.fillStyle = "#4dd0e1";
    if (frac > 0) {
      roundRect(ctx, cx - w / 2, topY, w * frac, 11, 5.5);
      ctx.fill();
    }
    ctx.font = `900 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`${Math.max(0, Math.ceil(hp))}`, cx, topY + 6);
    ctx.restore();
  }

  // The character as a little illustration: outlined shapes, fur
  // tufts, cheek, a scarf that streams behind, and species ears /
  // tail from the chosen look. One character per frame, so the
  // paths can afford to be generous; the shadow foxes blit a
  // painted silhouette instead.
  private drawCharacter(
    x: number, y: number, facing: 1 | -1, runPhase: number,
    skin: SkinDef, pose: Pose, gliding = false,
    hatId = "none", outfitId = "none",
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x + PW / 2, y + PH / 2);
    // the giant turtle king and friends are drawn bigger;
    // anchored at the feet so they still stand on the floor
    const bodyScale = skin.scale ?? 1;
    if (bodyScale !== 1) {
      ctx.translate(0, PH / 2);
      ctx.scale(bodyScale, bodyScale);
      ctx.translate(0, -PH / 2);
    }
    ctx.scale(facing, 1);
    const running = pose === "run";
    const airborne = pose !== "idle" && pose !== "run" &&
      pose !== "skid" && pose !== "land" && pose !== "crouch";
    const mo = motionOf(skin.id);
    const bob = running ? Math.abs(Math.sin(runPhase)) * -2.4 * mo.bob
      : pose === "idle" ? Math.sin(this.time * mo.idle) * 0.8 * mo.squash
      : pose === "land" ? 2.6 * mo.squash
      : pose === "crouch"
        ? 5.5 + Math.sin(this.time * mo.idle * 0.8) * 0.9 * mo.squash
      : pose === "skid" ? 1.4 : 0;
    ctx.translate(0, bob);
    // each character's gait: lean and waddle while running,
    // a breathing sway at rest
    if (running)
      ctx.rotate(mo.lean + Math.sin(runPhase) * mo.sway);
    else if (pose === "idle")
      ctx.rotate(Math.sin(this.time * mo.idle * 0.7) * mo.sway * 0.7);
    const line = skin.outline;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const outline = (w = 2.2) => {
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    // tail, by species
    ctx.save();
    if (skin.ear === "squirrel") {
      // a huge plume curled up over the back
      ctx.translate(-12, 10);
      ctx.rotate(-0.25 + (running ? Math.sin(runPhase) * 0.14
        : Math.sin(this.time * 2.6) * 0.08));
      ctx.fillStyle = skin.body;
      ctx.beginPath();
      ctx.ellipse(-9, -13, 10, 19, 0.35, 0, Math.PI * 2);
      ctx.fill(); outline();
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(-13, -24, 6, 9, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.ear === "tanuki") {
      // striped plume
      ctx.translate(-13, 8);
      ctx.rotate(0.6 + Math.sin(this.time * 2.2) * 0.08);
      ctx.fillStyle = skin.body;
      ctx.beginPath();
      ctx.ellipse(-10, 0, 15, 8.5, 0, 0, Math.PI * 2);
      ctx.fill(); outline();
      ctx.fillStyle = skin.dark;
      for (const tx of [-19, -11, -3]) {
        ctx.beginPath();
        ctx.ellipse(tx, 0, 3.2, 7.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skin.ear === "deer" || skin.ear === "penguin" || skin.ear === "owl") {
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.arc(-13, 11, 6, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "rabbit") {
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.arc(-14, 10, 7.5, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "panda") {
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.arc(-13, 12, 6, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "cat") {
      ctx.translate(-12, 10);
      ctx.rotate(-0.5 + (running ? Math.sin(runPhase) * 0.18
        : pose === "dash" || pose === "glide" ? 0.85
        : pose === "fall" ? -0.45
        : Math.sin(this.time * 2.2) * 0.1));
      ctx.strokeStyle = skin.body;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-14, -2, -17, -16);
      ctx.stroke();
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.quadraticCurveTo(-17, -16, -17, -18);
      ctx.stroke();
    } else if (skin.ear === "turtle") {
      // stubby tail under the shell rim
      ctx.fillStyle = skin.body;
      ctx.beginPath();
      ctx.ellipse(-16, 13, 7, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "elephant") {
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.quadraticCurveTo(-20, 14, -18, 21);
      ctx.stroke();
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.arc(-18, 22, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.ear === "shark") {
      // crescent tail fin, swaying like swimming
      ctx.translate(-13, 8);
      ctx.rotate(Math.sin(this.time * 5) * 0.16);
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-14, -12, -17, -16);
      ctx.quadraticCurveTo(-10, -2, -16, 8);
      ctx.quadraticCurveTo(-7, 6, 0, 4);
      ctx.closePath();
      ctx.fill(); outline();
    } else if (skin.ear === "horse") {
      ctx.translate(-13, 6);
      ctx.rotate(0.5 + Math.sin(this.time * 4) * 0.12);
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(-8, 4, 6, 13, 0.35, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "giraffe") {
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.quadraticCurveTo(-19, 15, -17, 20);
      ctx.stroke();
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(-17, 22, 3.6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.ear === "bear") {
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.arc(-14, 11, 6.5, 0, Math.PI * 2);
      ctx.fill(); outline();
    } else if (skin.ear === "falcon") {
      // folded wing feathers streaming behind
      ctx.translate(-11, 2);
      ctx.rotate(0.35 + (running ? Math.sin(runPhase) * 0.1 : Math.sin(this.time * 3) * 0.06));
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(-18, 0, -20, 12);
      ctx.quadraticCurveTo(-10, 10, -12, 16);
      ctx.quadraticCurveTo(-4, 10, 2, 8);
      ctx.closePath();
      ctx.fill(); outline();
      if (!this.flat) {
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-2 - i * 2, -2 + i * 3);
          ctx.quadraticCurveTo(-12 - i * 2, 2 + i * 3, -16, 10 + i * 2);
          ctx.stroke();
        }
      }
    } else {
      // fox: a big plume with a pale tip
      ctx.translate(-13, 8);
      ctx.rotate(0.65 + (running ? Math.sin(runPhase) * 0.16
        : pose === "dash" ? -0.55 // streamed flat behind the dash
        : pose === "glide" ? -0.3
        : pose === "fall" ? 0.55 // blown upward in a fall
        : pose === "double" || pose === "triple" ? 0.35
        : Math.sin(this.time * 2.4) * 0.09));
      ctx.fillStyle = skin.body;
      ctx.beginPath();
      ctx.ellipse(-10, 0, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill(); outline();
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(-20, 0, 7.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // glide wings: a darker far wing and a bright near wing,
    // both beating slowly against the wind
    if (gliding || pose === "glide") {
      const flap = Math.sin(this.time * 8) * 0.1;
      for (const far of [true, false]) {
        ctx.save();
        ctx.translate(far ? -2 : -6, far ? -8 : -4);
        ctx.rotate((far ? -0.55 : -0.25) + flap * (far ? 0.7 : 1));
        ctx.fillStyle = far
          ? "rgba(176,205,230,0.9)" : "rgba(255,255,255,0.95)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-22, -16, -34, -12);
        ctx.quadraticCurveTo(-26, -4, -30, 2);
        ctx.quadraticCurveTo(-18, 0, -20, 7);
        ctx.quadraticCurveTo(-8, 6, 0, 8);
        ctx.closePath();
        ctx.fill(); outline(1.8);
        if (!far && !this.flat) {
          ctx.strokeStyle = "rgba(120,160,200,0.55)";
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-4 - i * 3, 2 + i * 2);
            ctx.quadraticCurveTo(-16 - i * 4, -4 - i * 2, -27 - i * 2, -7 + i * 4);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    this.drawOutfitBack(outfitId, pose, outline);

    // legs with paws, posed per action: swinging on the run,
    // trailing in a dash, tucked in flips, split on a wall
    // kick, braced in a skid, crouched on landing
    const swing = running ? Math.sin(runPhase) * 9 * mo.leg : 0;
    ctx.fillStyle = skin.dark;
    const legOutfit = outfitById(outfitId);
    const leg = (lx: number, lift: number, rot = 0) => {
      ctx.save();
      ctx.translate(lx + 4.25, 11 - lift);
      ctx.rotate(rot);
      roundRect(ctx, -4.25, 0, 8.5, 12, 4);
      ctx.fill(); outline(1.8);
      // clothing rides the leg itself: trouser cuffs, robe
      // hems, greaves and wraps turn with every stride,
      // tuck and kick instead of staying on the torso
      if (legOutfit.id !== "none" && legOutfit.id !== "vest" &&
          legOutfit.id !== "cape") {
        const lg = ctx.createLinearGradient(-4, 0, 4, 10);
        lg.addColorStop(0, this.shade(legOutfit.main, 0.18));
        lg.addColorStop(1, this.shade(legOutfit.main, -0.32));
        ctx.fillStyle = lg;
        const cover = legOutfit.id === "armor" ? 10.5
          : legOutfit.id === "dress" ? 4.5 : 7.5;
        roundRect(ctx, -4.6, -0.5, 9.2, cover, 3.6);
        ctx.fill(); outline(1.4);
        ctx.fillStyle = legOutfit.accent;
        ctx.fillRect(-4.6, cover - 2.2, 9.2, 2);
        if (!this.flat && legOutfit.id === "armor") {
          ctx.strokeStyle = "rgba(255,255,255,0.65)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-2.4, 1);
          ctx.lineTo(-2.4, 8.6);
          ctx.stroke();
          ctx.fillStyle = "#eceff1";
          ctx.beginPath();
          ctx.arc(2.4, 3.4, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!this.flat && legOutfit.id === "ninja") {
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = 1.2;
          for (const wy of [1.6, 4.2]) {
            ctx.beginPath();
            ctx.moveTo(-4.4, wy);
            ctx.lineTo(4.4, wy + 1.6);
            ctx.stroke();
          }
        }
      }
      ctx.fillStyle = skin.cream;
      roundRect(ctx, -4.25, 8, 8.5, 4.5, 2.2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = skin.dark;
    };
    if (pose === "dash") { leg(-13, 6, 1.15); leg(-4, 2, 0.85); }
    else if (pose === "glide") { leg(-12, 4, 0.95); leg(-3, 6, 0.7); }
    else if (pose === "double" || pose === "triple") {
      leg(-11, 7, 0.55); leg(2, 8, -0.4); // tucked for the flip
    } else if (pose === "wallkick") { leg(-13, 2, 0.9); leg(5, 9, -0.75); }
    else if (pose === "wallslide") { leg(4, 8, -0.5); leg(-11, 1, 0.25); }
    else if (pose === "jump") { leg(-11, 2, 0.35); leg(4, 8, -0.55); }
    else if (pose === "fall") {
      const kick = Math.sin(this.time * 13) * 0.3;
      leg(-11, 1, kick); leg(3, 2, -kick); // paddling in the fall
    } else if (pose === "skid") { leg(6, 0, -0.65); leg(-12, 0, 0.4); }
    else if (pose === "land") { leg(-14, 0, 0.45); leg(7, 0, -0.45); }
    else if (airborne) { leg(-11, 3); leg(3, 5); }
    else {
      leg(-11 + swing * 0.7, Math.max(0, swing) * 0.35, swing * 0.045);
      leg(3 - swing * 0.7, Math.max(0, -swing) * 0.35, -swing * 0.045);
    }

    // the turtle king's shell: a mossy stone dome with
    // amber crystals, worn behind the body in every pose
    if (skin.ear === "turtle") {
      const shellGrad = this.flat ? null : ctx.createRadialGradient(-12, -6, 4, -6, 4, 26);
      if (shellGrad) {
        shellGrad.addColorStop(0, "#4d9a7d");
        shellGrad.addColorStop(0.55, skin.dark);
        shellGrad.addColorStop(1, "#1d4a3c");
        ctx.fillStyle = shellGrad;
      } else ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(-7, 3, 19, 17.5, 0, 0, Math.PI * 2);
      ctx.fill(); outline(2.6);
      // shell plates
      ctx.strokeStyle = "rgba(20,50,40,0.55)";
      ctx.lineWidth = 1.8;
      for (const [px, py, pr] of [[-14, -4, 7], [-4, -8, 6], [-15, 7, 6.5], [-3, 6, 7.5]] as const) {
        ctx.beginPath();
        ctx.ellipse(px, py, pr, pr * 0.82, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      // amber crystals growing from the shell
      for (const [px, py, ph] of [[-18, -9, 11], [-9, -14, 14], [0, -11, 9]] as const) {
        ctx.fillStyle = "#ffb300";
        ctx.beginPath();
        ctx.moveTo(px - 3.4, py + 4);
        ctx.lineTo(px, py - ph);
        ctx.lineTo(px + 3.4, py + 4);
        ctx.closePath();
        ctx.fill(); outline(1.4);
        if (!this.flat) {
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.beginPath();
          ctx.moveTo(px - 1.4, py + 2);
          ctx.lineTo(px, py - ph + 2.5);
          ctx.lineTo(px + 0.6, py + 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      // gold rim along the shell edge
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-7, 3, 18.4, 16.9, 0, Math.PI * 0.55, Math.PI * 1.5);
      ctx.stroke();
    }

    // body and belly (gradient-shaded in きれいMAX)
    if (!this.flat) {
      const bg = ctx.createRadialGradient(-5, -4, 4, 0, 4, 22);
      bg.addColorStop(0, skin.cream);
      bg.addColorStop(0.35, skin.body);
      bg.addColorStop(1, skin.dark);
      ctx.fillStyle = bg;
    } else ctx.fillStyle = skin.body;
    ctx.beginPath();
    ctx.ellipse(0, 4, 15.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill(); outline();
    ctx.fillStyle = skin.cream;
    ctx.beginPath();
    ctx.ellipse(4.5, 8.5, 8.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (skin.ear === "panda") {
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(-6, 2, 6, 10, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "giraffe") {
      ctx.fillStyle = skin.dark;
      for (const [px, py, pr] of [[-9, -2, 4.4], [-2, 6, 3.6], [-11, 9, 3.2], [3, -4, 3]] as const) {
        ctx.beginPath();
        ctx.ellipse(px, py, pr, pr * 0.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (skin.ear === "shark") {
      // dorsal fin rising from the back
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.quadraticCurveTo(-8, -17, -1, -19);
      ctx.quadraticCurveTo(-4, -9, 1, -5);
      ctx.closePath();
      ctx.fill(); outline(1.8);
    }

    // scarf: streaming tail, band, stripes (a bell collar for the cat)
    ctx.fillStyle = skin.accent;
    ctx.save();
    ctx.translate(-8, -7);
    ctx.rotate(
      (pose === "dash" ? 0.05 : pose === "glide" ? 0.25
        : pose === "fall" ? 1.25 : 0.55) +
      Math.sin(this.time * (running || pose === "dash" ? 13 : 4)) * 0.14,
    );
    roundRect(ctx, -15, -3.2, 16, 6.4, 3.2);
    ctx.fill(); outline(1.6);
    if (skin.id === "racerfox") {
      // checkered flag scarf, tail and band alike
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 2; j++)
          if ((i + j) % 2 === 0)
            ctx.fillRect(-15 + i * 3.2, -3.2 + j * 3.2, 3.2, 3.2);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(-14, -3.2, 3, 6.4);
      ctx.fillRect(-8.5, -3.2, 3, 6.4);
    }
    ctx.restore();
    ctx.fillStyle = skin.accent;
    roundRect(ctx, -10.5, -2.5, 21, 7.5, 3.8);
    ctx.fill(); outline(1.8);
    if (skin.id === "racerfox") {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 2; j++)
          if ((i + j) % 2 === 0)
            ctx.fillRect(-10.5 + i * 3.5, -2.5 + j * 3.75, 3.5, 3.75);
    }
    if (skin.ear === "cat") {
      ctx.fillStyle = "#ffd93b";
      ctx.beginPath();
      ctx.arc(8, -3, 4.2, 0, Math.PI * 2);
      ctx.fill(); outline(1.5);
      ctx.fillStyle = "#8d6e00";
      ctx.beginPath();
      ctx.arc(8, -1.6, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // ears, by species, behind the head
    ctx.fillStyle = skin.body;
    if (skin.ear === "rabbit") {
      for (const ex of [-6, 5]) {
        ctx.save();
        ctx.translate(ex, -18);
        ctx.rotate((ex < 0 ? -0.22 : 0.12) +
          (pose === "fall" ? -0.5 : pose === "dash" ? 0.55
            : pose === "jump" ? 0.3 : Math.sin(this.time * 3 + ex) * 0.05));
        ctx.beginPath();
        ctx.ellipse(0, -11, 5, 14, 0, 0, Math.PI * 2);
        ctx.fill(); outline();
        ctx.fillStyle = skin.cheek;
        ctx.beginPath();
        ctx.ellipse(0, -11, 2.4, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = skin.body;
      }
    } else if (skin.ear === "panda" || skin.ear === "tanuki") {
      ctx.fillStyle = skin.ear === "panda" ? skin.dark : skin.body;
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(ex, -19, 7, 0, Math.PI * 2);
        ctx.fill(); outline();
        ctx.fillStyle = skin.cheek;
        ctx.beginPath();
        ctx.arc(ex, -19, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skin.ear === "panda" ? skin.dark : skin.body;
      }
      if (skin.ear === "tanuki") {
        // the lucky leaf on top
        ctx.fillStyle = "#43a047";
        ctx.beginPath();
        ctx.ellipse(2, -26, 7, 3.6, -0.5, 0, Math.PI * 2);
        ctx.fill(); outline(1.4);
      }
    } else if (skin.ear === "deer") {
      // branching antlers with a star charm
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 3.4;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 7, -20);
        ctx.quadraticCurveTo(dir * 13, -28, dir * 14, -36);
        ctx.moveTo(dir * 10.5, -26);
        ctx.lineTo(dir * 16, -30);
        ctx.moveTo(dir * 13, -32);
        ctx.lineTo(dir * 18, -34);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffd93b";
      star4(ctx, 14, -36, 4.5);
    } else if (skin.ear === "owl") {
      // feather tufts
      for (const ex of [-9, 9]) {
        ctx.beginPath();
        ctx.moveTo(ex - 5, -18);
        ctx.lineTo(ex + (ex < 0 ? -3 : 3), -29);
        ctx.lineTo(ex + 5, -17);
        ctx.closePath();
        ctx.fill(); outline();
      }
    } else if (skin.ear === "elephant") {
      // one huge flapping ear behind the head
      ctx.save();
      ctx.translate(-7, -13);
      ctx.rotate(Math.sin(this.time * 2.6) * 0.1 - 0.15);
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(-4, 2, 10.5, 13, 0.25, 0, Math.PI * 2);
      ctx.fill(); outline();
      ctx.fillStyle = skin.cheek;
      ctx.beginPath();
      ctx.ellipse(-4, 3, 6.4, 9, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (skin.ear === "bear") {
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(ex, -19, 6.6, 0, Math.PI * 2);
        ctx.fill(); outline();
        ctx.fillStyle = skin.cheek;
        ctx.beginPath();
        ctx.arc(ex, -19, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skin.body;
      }
    } else if (skin.ear === "giraffe") {
      // ossicones with knobs, plus side ears
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 3.6;
      for (const ex of [-6, 7]) {
        ctx.beginPath();
        ctx.moveTo(ex, -20);
        ctx.lineTo(ex + (ex < 0 ? -2 : 2), -30);
        ctx.stroke();
        ctx.fillStyle = skin.dark;
        ctx.beginPath();
        ctx.arc(ex + (ex < 0 ? -2 : 2), -31, 3.8, 0, Math.PI * 2);
        ctx.fill(); outline(1.4);
      }
      ctx.fillStyle = skin.body;
      for (const ex of [-13, 14]) {
        ctx.beginPath();
        ctx.ellipse(ex, -15, 5.5, 3.4, ex < 0 ? -0.5 : 0.5, 0, Math.PI * 2);
        ctx.fill(); outline(1.6);
      }
    } else if (skin.ear === "horse") {
      // ears plus a flowing mane down the back of the head
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.moveTo(-4, -24);
      ctx.quadraticCurveTo(-16, -18, -15, -2);
      ctx.quadraticCurveTo(-11, -8, -12, 4);
      ctx.quadraticCurveTo(-7, -4, -6, 6);
      ctx.quadraticCurveTo(-3, -6, -2, -14);
      ctx.closePath();
      ctx.fill(); outline(1.6);
      ctx.fillStyle = skin.body;
      for (const ex of [-6, 6]) {
        ctx.beginPath();
        ctx.moveTo(ex - 4, -19);
        ctx.lineTo(ex, -30);
        ctx.lineTo(ex + 4.5, -18);
        ctx.closePath();
        ctx.fill(); outline(1.6);
      }
    } else if (skin.ear === "falcon") {
      // swept crest feathers
      ctx.fillStyle = skin.dark;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-2 - i * 3, -21);
        ctx.quadraticCurveTo(-12 - i * 3, -27 + i * 3, -17 - i * 2, -20 + i * 5);
        ctx.quadraticCurveTo(-9, -19 + i * 3, -4, -17);
        ctx.closePath();
        ctx.fill(); outline(1.4);
      }
    } else if (skin.ear === "turtle" || skin.ear === "shark") {
      // no ears: the turtle wears a small amber crystal
      // crown, the shark a head fin
      if (skin.ear === "turtle") {
        for (const [px, ph] of [[-6, 8], [0, 12], [6, 8]] as const) {
          ctx.fillStyle = "#ffb300";
          ctx.beginPath();
          ctx.moveTo(px - 3, -21);
          ctx.lineTo(px, -21 - ph);
          ctx.lineTo(px + 3, -21);
          ctx.closePath();
          ctx.fill(); outline(1.3);
        }
      } else {
        ctx.fillStyle = skin.dark;
        ctx.beginPath();
        ctx.moveTo(-6, -21);
        ctx.quadraticCurveTo(-2, -32, 5, -33);
        ctx.quadraticCurveTo(2, -25, 7, -20);
        ctx.closePath();
        ctx.fill(); outline(1.6);
      }
    } else if (skin.ear === "penguin") {
      // a little gold crown tuft instead of ears
      ctx.fillStyle = "#ffd93b";
      star4(ctx, 1, -25, 5);
    } else {
      // fox / cat: pointed ears with pale insides
      const earFlop = pose === "fall" ? 5 : pose === "dash" ? -6
        : pose === "glide" ? -4 : pose === "jump" ? -3 : 0;
      for (const ex of [-8, 7]) {
        ctx.beginPath();
        ctx.moveTo(ex - 6.5, -15);
        ctx.lineTo(ex + (skin.ear === "cat" ? 0 : -1) + earFlop, -30);
        ctx.lineTo(ex + 7.5, -14);
        ctx.closePath();
        ctx.fill(); outline();
        ctx.fillStyle = skin.ear === "cat" ? skin.cheek : skin.dark;
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, -18);
        ctx.lineTo(ex - 0.6 + earFlop * 0.8, -26.5);
        ctx.lineTo(ex + 3.6, -17.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skin.body;
      }
    }

    // head, cheek tufts, muzzle
    if (!this.flat) {
      const hg = ctx.createRadialGradient(-4, -16, 3, 1, -9, 20);
      hg.addColorStop(0, skin.cream);
      hg.addColorStop(0.4, skin.body);
      hg.addColorStop(1, skin.dark);
      ctx.fillStyle = hg;
    } else ctx.fillStyle = skin.body;
    ctx.beginPath();
    ctx.arc(1, -9, 14.8, 0, Math.PI * 2);
    ctx.fill(); outline();
    ctx.beginPath(); // cheek fur points
    ctx.moveTo(-12, -4); ctx.lineTo(-17, 0); ctx.lineTo(-11.5, 2);
    ctx.moveTo(13, -2); ctx.lineTo(17.5, 2); ctx.lineTo(12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // head tuft
    ctx.moveTo(-3, -23); ctx.lineTo(0, -29); ctx.lineTo(3, -23.5);
    ctx.lineTo(6, -28); ctx.lineTo(7, -22.5);
    ctx.closePath();
    ctx.fill();
    if (skin.ear === "panda") {
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(7, -12, 5, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "tanuki") {
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(6, -11.5, 8.5, 5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "owl" || skin.ear === "penguin") {
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(6, skin.ear === "owl" ? -11.5 : -9, skin.ear === "owl" ? 8 : 10.5, skin.ear === "owl" ? 7.5 : 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "tanuki") {
      // the dark eye mask
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(6, -11.5, 8.5, 5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "owl") {
      // pale facial disc around the eye
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(6, -11.5, 8, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.ear === "penguin") {
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(6, -9, 10.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = skin.cream;
    ctx.beginPath();
    ctx.ellipse(9.5, -3.5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // cheek blush
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = skin.cheek;
    ctx.beginPath();
    ctx.ellipse(2, -4.5, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // nose and mouth
    ctx.fillStyle = skin.ear === "rabbit" ? "#e5638c" : skin.ear === "penguin" || skin.ear === "owl" ? "#fb8c00" : "#263238";
    ctx.beginPath();
    ctx.ellipse(16.2, -6, 2.7, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (pose === "fall" || pose === "triple") {
      // open mouth: falling fast / mid star-spin
      ctx.fillStyle = "#8e3a5b";
      ctx.beginPath();
      ctx.ellipse(12.5, -1.6, 2.6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(12.5, -2.8, 3, 0.15 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (skin.ear === "elephant") {
      // the trunk, curling from the muzzle
      ctx.strokeStyle = skin.body;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(13, -5);
      ctx.quadraticCurveTo(21, 1, 19, 10 + Math.sin(this.time * 2.6) * 1.6);
      ctx.stroke();
      ctx.strokeStyle = skin.dark;
      ctx.lineWidth = 1.6;
      for (const ty of [0, 4.5, 9]) {
        ctx.beginPath();
        ctx.moveTo(17.5, ty);
        ctx.lineTo(21.5, ty + 1.5);
        ctx.stroke();
      }
      // a small white tusk
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(16, 3, 15, 7);
      ctx.quadraticCurveTo(11, 5, 9, 3);
      ctx.closePath();
      ctx.fill(); outline(1.2);
    }
    if (skin.ear === "falcon") {
      // hooked beak over the muzzle
      ctx.fillStyle = "#ffb300";
      ctx.beginPath();
      ctx.moveTo(11, -8);
      ctx.quadraticCurveTo(20, -7, 19, -2);
      ctx.quadraticCurveTo(15, -4.5, 11.5, -3.5);
      ctx.closePath();
      ctx.fill(); outline(1.4);
    }
    if (skin.ear === "shark") {
      // a grin of triangular teeth
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) {
        const tx = 8.5 + i * 3.4;
        ctx.beginPath();
        ctx.moveTo(tx, -1.8);
        ctx.lineTo(tx + 1.7, 1.6);
        ctx.lineTo(tx + 3.4, -1.8);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (skin.ear === "turtle") {
      // broad jaw line, kingly and calm
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 0.5);
      ctx.quadraticCurveTo(12, 2.6, 17, 0.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // eye, with a blink
    const blink = this.time % 3.4 < 0.12 && !airborne;
    if (blink) {
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(3.5, -12);
      ctx.quadraticCurveTo(6.5, -10.4, 9.5, -12);
      ctx.stroke();
    } else if (pose === "glide" || pose === "double") {
      // blissful closed eye on the wind / in the backflip
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(3.5, -11);
      ctx.quadraticCurveTo(6.5, -14, 9.5, -11);
      ctx.stroke();
    } else {
      ctx.fillStyle = skin.ear === "panda" ? "#ffffff" : "#263238";
      ctx.beginPath();
      ctx.ellipse(6.5, -12, 2.7, pose === "dash" ? 2.2 : 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pose === "dash" || pose === "wallkick") {
        // determined brow
        ctx.strokeStyle = "#263238";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(3, -17.5);
        ctx.lineTo(10, -15.5);
        ctx.stroke();
      }
      if (skin.ear === "panda") {
        ctx.fillStyle = "#263238";
        ctx.beginPath();
        ctx.arc(7.2, -12, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(7.4, -13.4, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!this.flat) {
      // きれいMAX finish: a second eye sparkle, fur strokes
      // on the cheek tuft, and a soft rim of light down the
      // back — the same face, lit properly
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(5.4, -10.6, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.2;
      for (const [fx, fy] of [[-13, -6], [-14.5, -1], [-13, 4]] as const) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx - 3.4, fy + 1.6, fx - 1.2, fy + 4.4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,243,196,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1, -9, 14.2, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();
    }
    if (skin.id === "racerfox") {
      // goggles pushed up on the forehead, strap around
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -17);
      ctx.quadraticCurveTo(1, -21.5, 13, -18.5);
      ctx.stroke();
      ctx.fillStyle = "#263238";
      ctx.beginPath();
      ctx.ellipse(7.5, -19, 6.4, 4.6, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#81d4fa";
      ctx.beginPath();
      ctx.ellipse(7.5, -19, 4.9, 3.3, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(5.6, -20.2, 1.7, 1, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // species extras: whiskers, ribbon, star / snow pins
    if (skin.ear === "cat") {
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.3;
      for (const wy of [-7, -4.5]) {
        ctx.beginPath();
        ctx.moveTo(13, wy);
        ctx.lineTo(21, wy - 1.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (skin.id === "sakurausagi") {
      ctx.fillStyle = skin.accent;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(11 + dir * 5, -21, 5.5, 3.4, dir * 0.5, 0, Math.PI * 2);
        ctx.fill(); outline(1.4);
      }
      ctx.beginPath();
      ctx.arc(11, -21, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (skin.id === "yorugitsune" || skin.id === "hoshipanda" || skin.id === "kingitsune") {
      ctx.fillStyle = "#ffd93b";
      star4(ctx, -8, -19, 4.6);
    }
    if (skin.id === "yukigistune") {
      ctx.strokeStyle = "#7fc4e8";
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(-8 - Math.cos(a) * 4, -19 - Math.sin(a) * 4);
        ctx.lineTo(-8 + Math.cos(a) * 4, -19 + Math.sin(a) * 4);
        ctx.stroke();
      }
    }
    if (skin.id === "elder") {
      ctx.strokeStyle = "#546e7a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(6.5, -12, 6.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // arms, posed per action (a second arm joins for the
    // spread poses: glide, fall, triple star-spin)
    const armOutfit = outfitById(outfitId);
    const arm = (ax: number, ay: number, rot: number) => {
      ctx.fillStyle = skin.dark;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(rot);
      roundRect(ctx, -3.2, 0, 7, 13, 3.5);
      ctx.fill(); outline(1.7);
      // sleeve + cuff wrapped on the arm, so a raised paw,
      // a glide spread and a duel swing all carry the cloth
      if (armOutfit.id !== "none") {
        const sg = ctx.createLinearGradient(-3.4, 0, 3.8, 9);
        sg.addColorStop(0, this.shade(armOutfit.main, 0.2));
        sg.addColorStop(1, this.shade(armOutfit.main, -0.34));
        ctx.fillStyle = sg;
        const sleeve = armOutfit.id === "dress" ? 5
          : armOutfit.id === "vest" ? 4 : 8.6;
        roundRect(ctx, -3.9, -1.6, 8.4, sleeve + 1.6, 3.8);
        ctx.fill(); outline(1.4);
        ctx.fillStyle = armOutfit.accent;
        ctx.fillRect(-3.9, sleeve - 1.4, 8.4, 2.1);
        if (!this.flat) {
          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.lineWidth = 1.1;
          ctx.setLineDash([2, 1.8]);
          ctx.beginPath();
          ctx.moveTo(-3.2, sleeve - 3.4);
          ctx.lineTo(3.8, sleeve - 3.4);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // shoulder cap where sleeve meets torso
        ctx.fillStyle = this.shade(armOutfit.main, -0.08);
        ctx.beginPath();
        ctx.ellipse(0.3, -1.4, 5.2, 4.2, 0, 0, Math.PI * 2);
        ctx.fill(); outline(1.3);
      }
      ctx.fillStyle = skin.cream;
      roundRect(ctx, -3.2, 9.5, 7, 4, 2);
      ctx.fill();
      ctx.restore();
    };
    // outfit torso first: the arms (with sleeves) draw over
    // it, so paws and sleeves stay visible instead of the
    // garment swallowing the limbs
    this.drawWardrobe(hatId, outfitId, outline, pose, runPhase, skin, "outfit");
    const wave = Math.sin(this.time * 11) * 0.25;
    switch (pose) {
      case "dash": arm(9.5, 1.5, 1.5); break; // swept straight back
      case "glide": arm(9.5, 1.5, -1.9 + wave * 0.4); arm(-6, 2, 1.9); break;
      case "fall": arm(9.5, 1.5, -2.7 + wave); arm(-7, 1.5, 2.7 - wave); break;
      case "triple": arm(9.5, 1.5, -2.4); arm(-7, 1.5, 2.4); break; // star pose
      case "double": arm(9.5, 1.5, 0.9); arm(-7, 1.5, -0.9); break; // tucked
      case "jump": arm(9.5, 1.5, -2.9); break; // fist to the sky
      case "wallslide": arm(11, 0, -1.5); break; // palm on the wall
      case "wallkick": arm(9.5, 1.5, -2.2); arm(-7, 1.5, 1.2); break;
      case "skid": arm(9.5, 1.5, -1.1); arm(-7, 1.5, 0.9); break;
      case "land": arm(11, 3, -0.5); arm(-9, 3, 0.5); break; // hands down
      case "run": arm(9.5, 1.5, Math.sin(runPhase) * 0.85 * mo.arm); break;
      default: {
        // きれいMAX idle life: every few seconds the fox
        // lifts a paw and waves it (the penguin flippers,
        // the owl tilts into it) — same character, awake
        const cycle = this.flat ? 99 : (this.time + skin.id.length) % 7;
        if (cycle < 1.4 && pose === "idle") {
          const env = Math.sin((cycle / 1.4) * Math.PI);
          arm(9.5, 1.5, -2.5 * env + Math.sin(this.time * 9) * 0.35 * env);
          arm(-7, 1.5, 0.4 * env);
        } else {
          arm(9.5, 1.5, 0.3 + Math.sin(this.time * mo.idle) * 0.08 * mo.arm);
        }
      }
    }
    this.drawWardrobe(hatId, outfitId, outline, pose, runPhase, skin, "hat");

    // ---- motion-tier flair, in the character's own
    // signature colour. Drawn around the body, never
    // over the face: orbiting sparkles at rest, paw-light
    // on the run, wing-light in the glide, speed lines in
    // the dash, a turning ring in the flips, wall sparks,
    // a settling ring in the crouch. 軽量 keeps a hint
    // for the dearest skins; パフォーマンス never gets
    // here (plain shape), きれいMAX glows.
    {
      const tier = skinTier(skin);
      const [, flairColor] = skinFlairOf(skin.id);
      const show = tier >= 2 &&
        (this.fxLevel >= 2 || (this.fxLevel === 1 && tier >= 4));
      if (show) {
        const n = this.fxLevel === 1 ? 2
          : this.fxLevel === 3 ? 2 + tier : 1 + tier;
        ctx.save();
        if (!this.flat) {
          ctx.shadowColor = flairColor;
          ctx.shadowBlur = 7 + tier * 2;
        }
        ctx.fillStyle = flairColor;
        if (pose === "idle" && tier >= 3) {
          for (let i = 0; i < n + 1; i++) {
            const a = this.time * (1.6 + tier * 0.22) +
              (i / (n + 1)) * Math.PI * 2;
            ctx.globalAlpha = 0.45 + 0.4 * Math.sin(this.time * 4 + i * 1.8);
            star4(ctx, Math.cos(a) * 27, -2 + Math.sin(a) * 21,
              3.6 + tier * 0.7);
          }
          if (tier >= 4) {
            ctx.globalAlpha = 0.75;
            ctx.strokeStyle = tier >= 5 ? "#ffd93b" : flairColor;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, 23, 21 + Math.sin(this.time * 3) * 2.4,
              5.4, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (pose === "run") {
          for (let i = 0; i < n; i++) {
            const ph = (runPhase * 0.5 + i / n) % 1;
            ctx.globalAlpha = (1 - ph) * 0.8;
            star4(ctx, -12 - ph * 22, 17 - ph * 9, 3 + tier * 0.6);
          }
        } else if (pose === "glide" || gliding) {
          for (let i = 0; i < n + 1; i++) {
            const ph = (this.time * 1.7 + i / (n + 1)) % 1;
            ctx.globalAlpha = (1 - ph) * 0.85;
            star4(ctx, -24 - ph * 26, -8 + ph * 17, 3.4 + tier * 0.7);
          }
          if (tier >= 4) {
            ctx.globalAlpha = 0.65;
            ctx.strokeStyle = flairColor;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-8, -12);
            ctx.quadraticCurveTo(-30, -20 - tier, -46 - tier * 3, -10);
            ctx.stroke();
          }
        } else if (pose === "dash") {
          ctx.strokeStyle = flairColor;
          ctx.lineWidth = 2.6;
          for (let i = 0; i < n; i++) {
            const y = -13 + i * (26 / Math.max(1, n - 1 || 1));
            const len = 15 + tier * 4 +
              Math.sin(this.time * 26 + i * 2.4) * 5;
            ctx.globalAlpha = 0.5 + 0.35 * Math.sin(this.time * 20 + i);
            ctx.beginPath();
            ctx.moveTo(-19, y);
            ctx.lineTo(-19 - len, y);
            ctx.stroke();
          }
        } else if (pose === "double" || pose === "triple") {
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = flairColor;
          ctx.lineWidth = 2.6;
          const rr = 25 + tier * 1.6;
          for (let i = 0; i < 3; i++) {
            const a0 = this.time * 9 + i * (Math.PI * 2 / 3);
            ctx.beginPath();
            ctx.arc(0, 0, rr, a0, a0 + 1.15);
            ctx.stroke();
          }
          for (let i = 0; i < n; i++) {
            const a = this.time * 7 + (i / n) * Math.PI * 2;
            ctx.globalAlpha = 0.8;
            star4(ctx, Math.cos(a) * rr, Math.sin(a) * rr,
              3.4 + tier * 0.6);
          }
        } else if (pose === "wallslide" || pose === "wallkick") {
          for (let i = 0; i < n; i++) {
            const ph = (this.time * 2.6 + i / n) % 1;
            ctx.globalAlpha = (1 - ph) * 0.9;
            star4(ctx, 19 + ph * 7, -8 + ph * 24, 3.2 + tier * 0.6);
          }
        } else if (pose === "crouch" && tier >= 3) {
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = flairColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(2, 22, 23 + Math.sin(this.time * 3.4) * 2,
            5.6, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < n; i++) {
            const ph = (this.time * 0.8 + i / n) % 1;
            ctx.globalAlpha = (1 - ph) * 0.75;
            star4(ctx, -16 + i * (34 / Math.max(1, n - 1 || 1)),
              16 - ph * 26, 3.2 + tier * 0.55);
          }
        } else if (pose === "land" && tier >= 3) {
          ctx.globalAlpha = 0.8;
          ctx.strokeStyle = flairColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 23, 24 + tier * 1.6, 5.8, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pose === "jump" || pose === "fall") {
          for (let i = 0; i < n; i++) {
            const ph = (this.time * 2.2 + i / n) % 1;
            ctx.globalAlpha = (1 - ph) * 0.7;
            star4(ctx, -14 + i * (26 / Math.max(1, n - 1 || 1)),
              20 - ph * (pose === "jump" ? 8 : -14), 3 + tier * 0.55);
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // hex colour mixed toward black/white for cloth shading
  private shade(hex: string, f: number): string {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const mix = (v: number) =>
      Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
    return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
  }

  // The back layer of an outfit — cape, robe skirt, dress
  // hem, coat tails — painted behind the body and legs so
  // the cloth wraps the fox instead of pasting over it.
  // It streams and sways with the pose.
  private drawOutfitBack(
    outfitId: string, pose: Pose,
    outline: (w?: number) => void,
  ) {
    const outfit = outfitById(outfitId);
    if (outfit.id === "none" || outfit.id === "vest" ||
        outfit.id === "armor" || outfit.id === "ninja") return;
    const ctx = this.ctx;
    // cloth answers the motion: streamed flat in a dash,
    // billowing up in a fall, flaring on landing and in
    // flips, pooling low in a crouch, rippling on the run
    const flow = pose === "dash" ? -17 : pose === "glide" ? -12
      : pose === "fall" ? 7 : pose === "jump" ? 3
      : pose === "double" || pose === "triple" ? -6
      : pose === "wallkick" ? -9 : pose === "skid" ? 6 : 0;
    const lift = pose === "fall" ? -9 : pose === "dash" ? -4
      : pose === "glide" ? -6 : pose === "land" ? 3
      : pose === "crouch" ? 4 : pose === "double" || pose === "triple" ? -7 : 0;
    const sway = Math.sin(this.time * (pose === "run" ? 11 : 5.2)) *
      (pose === "run" ? 3.4 : 2.4) +
      (this.flat ? 0 : Math.sin(this.time * 8.7) * 1.1);
    ctx.save();
    const grad = ctx.createLinearGradient(-24, -6, 8, 24);
    grad.addColorStop(0, this.shade(outfit.main, 0.12));
    grad.addColorStop(1, this.shade(outfit.main, -0.38));
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (outfit.id === "cape" || outfit.id === "royal") {
      ctx.moveTo(-4, -8);
      ctx.quadraticCurveTo(-24 + flow, -2 + sway + lift * 0.4, -27 + flow, 20 + sway + lift);
      ctx.quadraticCurveTo(-18 + flow * 0.6, 14 + lift * 0.7, -14, 22 + lift * 0.5);
      ctx.quadraticCurveTo(-10, 8, -6, 4);
      ctx.closePath();
    } else if (outfit.id === "dress") {
      ctx.moveTo(-8, 2);
      ctx.quadraticCurveTo(-22 + flow * 0.5, 12 + sway + lift * 0.5, -20, 24 + lift);
      ctx.quadraticCurveTo(-8, 19 + lift * 0.6, 0, 25 + lift);
      ctx.quadraticCurveTo(10, 19 + lift * 0.6, 18, 23 + lift);
      ctx.quadraticCurveTo(16, 10, 8, 2);
      ctx.closePath();
    } else {
      // robe / suit tails
      ctx.moveTo(-8, -2);
      ctx.quadraticCurveTo(-20 + flow * 0.6, 8 + sway + lift * 0.5, -17, 24 + lift);
      ctx.quadraticCurveTo(-8, 18, -4, 23);
      ctx.quadraticCurveTo(-6, 8, -4, 2);
      ctx.closePath();
    }
    ctx.fill(); outline(1.8);
    // hem trim
    ctx.strokeStyle = outfit.accent;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20 + flow * 0.5, 21 + sway * 0.6);
    ctx.quadraticCurveTo(-6, 17, 6, 22);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (!this.flat) {
      // きれいMAX cloth: fold shadows that travel with the
      // sway, a lit edge, and a split where the tail pushes
      // through the cape so cloth and tail interleave
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-6 - i * 4, -4 + i * 2);
        ctx.quadraticCurveTo(
          -16 + flow * 0.7 + sway * (0.4 + i * 0.25),
          8 + lift * 0.6,
          -18 + flow * 0.55 + i * 5, 21 + lift + sway * 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.quadraticCurveTo(-22 + flow, 2 + sway, -25 + flow, 18 + lift);
      ctx.stroke();
      if (outfit.id === "cape" || outfit.id === "royal") {
        ctx.strokeStyle = "rgba(0,0,0,0.3)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-13, 9);
        ctx.quadraticCurveTo(-18 + flow * 0.5, 15 + lift * 0.7,
          -16 + flow * 0.4, 22 + lift);
        ctx.stroke();
      }
      if (outfit.id === "dress" || outfit.id === "robe") {
        ctx.fillStyle = outfit.accent;
        for (let i = 0; i < 4; i++)
          star4(ctx, -14 + i * 9 + sway * 0.3,
            19 + lift + Math.sin(this.time * 6 + i * 1.8) * 1.6, 2.6);
      }
    }
    ctx.restore();
  }

  // Hat and outfit worn over the body, in the character's
  // local space (head centre ~(1,-9) r~15, body centre
  // ~(0,4)): the outfit wraps the torso, the hat sits on
  // the head between the ears. Same painter for the live
  // fox, its cached sprites and other players.
  private drawWardrobe(
    hatId: string, outfitId: string,
    outline: (w?: number) => void,
    pose: Pose = "idle", runPhase = 0,
    skin?: SkinDef,
    part: "outfit" | "hat" = "hat",
  ) {
    const ctx = this.ctx;
    const outfit = outfitById(outfitId);
    // the garment deforms with the body: squashed wide in
    // a crouch/landing, stretched in a dash, arched in a
    // glide, lifted in a fall, swaying against the stride
    const sway = pose === "run" ? Math.sin(runPhase) * 1.6
      : Math.sin(this.time * 4.6) * 0.7;
    const torso = pose === "crouch"
      ? { x: 0.5, y: 9.4, rx: 15, ry: 9.6 }
      : pose === "land" ? { x: 0, y: 9, rx: 14.8, ry: 10 }
      : pose === "dash" ? { x: -1.5, y: 7, rx: 15.2, ry: 10.6 }
      : pose === "glide" ? { x: -0.5, y: 6.8, rx: 14.6, ry: 11 }
      : pose === "fall" ? { x: 0, y: 7, rx: 13.8, ry: 11.8 }
      : pose === "double" || pose === "triple"
        ? { x: 0, y: 7.4, rx: 14.4, ry: 11 }
      : { x: sway * 0.35, y: 7.6, rx: 14, ry: 11.2 };
    const hemWave = this.flat ? 0.8 : 1.7;
    const backFlow = pose === "dash" ? -5 : pose === "glide" ? -3.4
      : pose === "fall" ? 2.6 : pose === "skid" ? 3 : sway * 0.8;
    const torsoPath = () => {
      ctx.beginPath();
      // the back edge is pulled by the motion, the chest
      // edge stays on the body: cloth, not a pasted ellipse
      ctx.moveTo(torso.x - torso.rx + backFlow, torso.y + 1);
      ctx.quadraticCurveTo(
        torso.x - torso.rx * 0.72 + backFlow * 0.6,
        torso.y - torso.ry * 1.02,
        torso.x, torso.y - torso.ry);
      ctx.quadraticCurveTo(
        torso.x + torso.rx * 0.78, torso.y - torso.ry * 0.96,
        torso.x + torso.rx, torso.y + 1);
      // wavy hem instead of a pasted ellipse edge
      for (let i = 0; i <= 6; i++) {
        const k = i / 6;
        const hx = torso.x + torso.rx - k * torso.rx * 2;
        const hy = torso.y + torso.ry * 0.92 +
          Math.sin(this.time * 7 + k * 9 + sway) * hemWave *
          (pose === "run" || pose === "dash" || pose === "glide" ? 1.5 : 1);
        if (i === 0) ctx.lineTo(hx, hy);
        else ctx.quadraticCurveTo(
          hx + torso.rx / 6, hy - hemWave * 1.6, hx, hy);
      }
      ctx.closePath();
    };
    if (part === "outfit" && outfit.id !== "none") {
      ctx.save();
      torsoPath();
      ctx.clip();
      const cloth = ctx.createLinearGradient(-14, -8, 14, 20);
      cloth.addColorStop(0, this.shade(outfit.main, 0.22));
      cloth.addColorStop(0.45, outfit.main);
      cloth.addColorStop(1, this.shade(outfit.main, -0.34));
      ctx.fillStyle = cloth;
      ctx.fillRect(-16, -9, 32, 31);
      // fold shading: two soft creases down the cloth
      ctx.fillStyle = "rgba(0,0,0,0.13)";
      ctx.beginPath();
      ctx.ellipse(-8, 8, 3.4, 12, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.ellipse(8, 4, 3, 10, -0.15, 0, Math.PI * 2);
      ctx.fill();
      if (!this.flat) {
        // travelling fold shadows + a sheen band, phase-
        // locked to the stride so cloth moves with the fox
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        for (let i = 0; i < 3; i++) {
          const fx = -9 + i * 8 + sway * (1 + i * 0.4);
          ctx.beginPath();
          ctx.ellipse(fx, 9, 2.2, 11, 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        const sheen = ctx.createLinearGradient(-16, -10, 16, 18);
        sheen.addColorStop(0, "rgba(255,255,255,0)");
        sheen.addColorStop(0.48, "rgba(255,255,255,0.20)");
        sheen.addColorStop(0.62, "rgba(255,255,255,0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(-17, -10, 34, 32);
        // contact shadow under collar and belt
        ctx.fillStyle = "rgba(0,0,0,0.20)";
        ctx.fillRect(-15, -1.8, 30, 2.2);
        ctx.fillRect(-15, 17.6, 30, 2.2);
      }
      ctx.restore();
      ctx.save();
      torsoPath();
      outline(2);
      // collar opening: the scarf and cream chest show
      // through a V at the neck, with a stitched edge
      const collarDip = pose === "crouch" || pose === "land" ? 2.2
        : pose === "fall" ? -1.6 : pose === "dash" ? 1 : 0;
      const collarShift = sway * 0.7 + (pose === "dash" ? -1.6 : 0);
      ctx.fillStyle = "rgba(255,243,224,0.95)";
      ctx.beginPath();
      ctx.moveTo(-6 + collarShift, -2.6 + collarDip);
      ctx.quadraticCurveTo(0.5 + collarShift, -0.4 + collarDip,
        7 + collarShift, -2.6 + collarDip);
      ctx.quadraticCurveTo(4 + collarShift, 3 + collarDip,
        1 + collarShift, 7 + collarDip);
      ctx.quadraticCurveTo(-2 + collarShift, 3 + collarDip,
        -6 + collarShift, -2.6 + collarDip);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = this.shade(outfit.main, -0.3);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2.4, 2]);
      ctx.beginPath();
      ctx.moveTo(-6 + collarShift, -2.6 + collarDip);
      ctx.quadraticCurveTo(-2 + collarShift, 3 + collarDip,
        1 + collarShift, 7 + collarDip);
      ctx.quadraticCurveTo(4 + collarShift, 3 + collarDip,
        7 + collarShift, -2.6 + collarDip);
      ctx.stroke();
      ctx.setLineDash([]);
      // shoulder pads / sleeve roots where the arms emerge
      ctx.fillStyle = this.shade(outfit.main, -0.12);
      const padRot = pose === "dash" ? 1.2 : pose === "glide" ? -1.6
        : pose === "fall" || pose === "triple" ? -2.2
        : pose === "jump" ? -2.5 : pose === "run"
          ? Math.sin(runPhase) * 0.7 : 0.25;
      for (const [sx, dir] of [[10.5, 1], [-8, -1]] as const) {
        ctx.save();
        ctx.translate(sx, 0.5);
        ctx.rotate(dir * padRot * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill(); outline(1.5);
        if (!this.flat) {
          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, -0.6, 4.2, 3, 0, Math.PI * 1.05, Math.PI * 1.75);
          ctx.stroke();
        }
        ctx.restore();
      }
      // belt with a buckle on every outfit but the dress
      if (outfit.id !== "dress") {
        const beltY = 13.5 + (pose === "crouch" || pose === "land" ? 1.6
          : pose === "fall" ? -1.2 : 0);
        const beltSag = Math.sin(this.time * 7 + sway) * hemWave * 0.7;
        ctx.fillStyle = this.shade(outfit.main, -0.42);
        ctx.beginPath();
        ctx.moveTo(-14.5 + backFlow * 0.5, beltY);
        ctx.quadraticCurveTo(0, beltY + 2.6 + beltSag, 14.5, beltY - 0.6);
        ctx.lineTo(14.5, beltY + 3.8);
        ctx.quadraticCurveTo(0, beltY + 7 + beltSag,
          -14.5 + backFlow * 0.5, beltY + 4.4);
        ctx.closePath();
        ctx.fill(); outline(1.1);
        ctx.fillStyle = outfit.accent;
        ctx.save();
        ctx.translate(sway * 0.5, beltY + 2.2 + beltSag * 0.6);
        ctx.rotate(sway * 0.05);
        roundRect(ctx, -3.4, -2.5, 7, 5, 1.6);
        ctx.fill(); outline(1.2);
        ctx.restore();
      }
      ctx.fillStyle = outfit.accent;
      if (outfit.id === "armor") {
        ctx.fillRect(-13, 2, 26, 3.4);
        ctx.fillRect(-13, 10, 26, 3.4);
        star4(ctx, 2, 7, 5);
      } else if (outfit.id === "dress") {
        ctx.beginPath();
        ctx.moveTo(-14, 12);
        ctx.quadraticCurveTo(0, 24, 15, 12);
        ctx.quadraticCurveTo(0, 17, -14, 12);
        ctx.closePath();
        ctx.fill();
        star4(ctx, 4, 4, 4);
      } else if (outfit.id === "suit" || outfit.id === "royal") {
        ctx.beginPath();
        ctx.moveTo(-5, -4);
        ctx.lineTo(5, -4);
        ctx.lineTo(1, 12);
        ctx.closePath();
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.fillStyle = outfit.accent;
        ctx.beginPath();
        ctx.arc(1, 1, 3, 0, Math.PI * 2);
        ctx.fill();
        if (outfit.id === "royal") star4(ctx, -8, 8, 4.4);
      } else if (outfit.id === "robe") {
        star4(ctx, -6, 6, 4);
        star4(ctx, 7, 12, 3.4);
        star4(ctx, 3, -1, 3);
      } else if (outfit.id === "ninja") {
        ctx.fillRect(-14, 8, 28, 4);
        ctx.fillStyle = "#ffffff";
        star4(ctx, 6, 2, 3.6);
      } else {
        // vest / cape: front placket, clasp and pockets
        ctx.fillRect(-2.4, -5, 4.8, 24);
        ctx.beginPath();
        ctx.arc(0, -3, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = this.shade(outfit.main, -0.25);
        for (const px of [-10.5, 6.5]) {
          roundRect(ctx, px, 7, 7.5, 6, 1.6);
          ctx.fill(); outline(1.2);
          ctx.fillStyle = outfit.accent;
          ctx.fillRect(px, 7, 7.5, 1.8);
          ctx.fillStyle = this.shade(outfit.main, -0.25);
        }
        ctx.fillStyle = "#ffffff";
        star4(ctx, -7, 10.2, 2.4);
      }
      ctx.restore();
    }
    if (part === "outfit") {
      // scarf band over the collar: neckwear sits on top of
      // the garment, tying head and torso together
      if (outfit.id !== "none" && skin) {
        ctx.fillStyle = skin.accent;
        ctx.beginPath();
        ctx.ellipse(0.5, 1.8, 11, 3.6, 0, 0, Math.PI * 2);
        ctx.fill(); outline(1.6);
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(-7.5, -1.4, 3, 6.2);
        ctx.fillRect(-2, -1.8, 3, 7);
      }
      return;
    }
    const hat = hatById(hatId);
    if (hat.id === "none") return;
    // contact shadow on the head so the hat sits, and a
    // slight sway so it rides the motion instead of being
    // pinned to the skull
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(1, -19.5, 13.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    // the hat rides the motion: tipped back in a dash,
    // lifted in a fall, bounced on landing, nodding with
    // the stride, fluttering in a glide
    const hatTilt = pose === "dash" ? -0.3 : pose === "glide" ? -0.18
      : pose === "fall" ? 0.22 : pose === "jump" ? -0.12
      : pose === "crouch" ? 0.16 : pose === "land" ? 0.1
      : pose === "run" ? Math.sin(runPhase) * 0.09 : 0;
    const hatLift = pose === "fall" ? -3.2 : pose === "land" ? 1.8
      : pose === "crouch" ? 1.2 : pose === "jump" ? -1.4
      : pose === "run" ? Math.abs(Math.sin(runPhase)) * -1.2 : 0;
    ctx.translate(1, -21 + hatLift);
    ctx.rotate(-0.06 + hatTilt +
      Math.sin(this.time * (pose === "glide" ? 11 : 5.2)) *
      (this.flat ? 0.025 : 0.045));
    if (pose === "land" || pose === "crouch")
      ctx.scale(1.06, 0.92);
    const hatGrad = ctx.createLinearGradient(-14, -16, 14, 8);
    hatGrad.addColorStop(0, this.shade(hat.main, 0.28));
    hatGrad.addColorStop(0.55, hat.main);
    hatGrad.addColorStop(1, this.shade(hat.main, -0.3));
    ctx.fillStyle = this.flat ? hat.main : hatGrad;
    if (hat.id === "cap") {
      ctx.beginPath();
      ctx.arc(0, 2, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.fillStyle = hat.accent;
      ctx.beginPath();
      ctx.ellipse(14, 0.4, 10, 3.2, 0.12, 0, Math.PI * 2);
      ctx.fill(); outline(1.5);
      star4(ctx, 0, -6, 5);
    } else if (hat.id === "straw") {
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 4.4, 0, 0, Math.PI * 2);
      ctx.fill(); outline(1.8);
      ctx.beginPath();
      ctx.arc(0, 0, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.fillStyle = hat.accent;
      ctx.fillRect(-11, -4.6, 22, 4.2);
    } else if (hat.id === "ribbon") {
      ctx.fillStyle = hat.main;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 12, -6, 9.5, 5.4, dir * 0.55, 0, Math.PI * 2);
        ctx.fill(); outline(1.8);
      }
      ctx.fillStyle = hat.accent;
      ctx.beginPath();
      ctx.arc(0, -6, 4.4, 0, Math.PI * 2);
      ctx.fill(); outline(1.5);
    } else if (hat.id === "hood") {
      // cloth ring framing the face, so eyes, muzzle
      // and cheeks stay visible inside the opening
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 6.4;
      ctx.beginPath();
      ctx.arc(0.5, 9.5, 14.6, Math.PI * 0.92, Math.PI * 2.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0.5, 9.5, 17.6, Math.PI * 0.95, Math.PI * 2.05);
      outline(1.6);
      // side drapes falling beside the cheeks to the shoulders
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 13.5, 6);
        ctx.quadraticCurveTo(dir * 17, 16, dir * 14.5, 25);
        ctx.quadraticCurveTo(dir * 10.5, 20, dir * 10.8, 12);
        ctx.closePath();
        ctx.fill(); outline(1.5);
      }
      ctx.fillStyle = hat.accent;
      star4(ctx, -10, -8, 4.4);
    } else if (hat.id === "wizard") {
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(-4, -8, 6, -30);
      ctx.quadraticCurveTo(10, -34, 12, -28);
      ctx.quadraticCurveTo(12, -12, 14, 0);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill(); outline(1.8);
      ctx.fillStyle = hat.accent;
      star4(ctx, 2, -14, 5);
      star4(ctx, -7, -4, 3.6);
    } else if (hat.id === "helmet") {
      ctx.beginPath();
      ctx.arc(0, 1, 14.5, Math.PI, 0);
      ctx.lineTo(14.5, 3.4);
      ctx.lineTo(-14.5, 3.4);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.fillStyle = hat.accent;
      ctx.beginPath();
      ctx.moveTo(-2, -12);
      ctx.quadraticCurveTo(6, -24, 16, -22);
      ctx.quadraticCurveTo(8, -14, 4, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#546e7a";
      ctx.fillRect(-14.5, 0.4, 29, 3);
    } else if (hat.id === "pirate") {
      ctx.beginPath();
      ctx.moveTo(-19, 4);
      ctx.quadraticCurveTo(-16, -13, 0, -14);
      ctx.quadraticCurveTo(17, -13, 20, 3);
      ctx.quadraticCurveTo(8, -3, 0, -2);
      ctx.quadraticCurveTo(-10, -3, -19, 4);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.fillStyle = hat.accent;
      star4(ctx, 0, -8, 5.4);
    } else if (hat.id === "flower") {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        const fx = Math.cos(a) * 12.5;
        const fy = -1 + Math.sin(a) * 8;
        ctx.fillStyle = i % 2 ? hat.main : "#ffffff";
        for (let k = 0; k < 5; k++) {
          const pa = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(pa) * 3.4, fy + Math.sin(pa) * 3.4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = hat.accent;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (hat.id === "crownmini") {
      // band curved to the skull, points of uneven height
      // leaning with the head, gems along the band
      ctx.beginPath();
      ctx.moveTo(-11.5, 3.4);
      ctx.quadraticCurveTo(-12, -4, -10.5, -9);
      ctx.lineTo(-5.5, -3.4);
      ctx.quadraticCurveTo(-2.5, -10, 0.5, -14);
      ctx.quadraticCurveTo(3.5, -9.4, 5.5, -3.8);
      ctx.lineTo(10.5, -8.4);
      ctx.quadraticCurveTo(12, -3, 11.5, 3);
      ctx.quadraticCurveTo(0, 6.4, -11.5, 3.4);
      ctx.closePath();
      ctx.fill(); outline(1.8);
      ctx.strokeStyle = this.shade(hat.main, -0.32);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11.5, 0.6);
      ctx.quadraticCurveTo(0, 3.8, 11.5, 0.2);
      ctx.stroke();
      ctx.fillStyle = hat.accent;
      for (const [gx, gy, gr] of [[-7, 1.6, 2.1], [0, 2.6, 3], [7, 1.4, 2.1]] as const) {
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill(); outline(1.1);
      }
      if (!this.flat) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        for (const [gx, gy] of [[-10.5, -9], [0.5, -14], [10.5, -8.4]] as const)
          star4(ctx, gx, gy - 2.4, 2.8);
      }
    } else if (hat.id === "halo") {
      ctx.strokeStyle = hat.main;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 5, -0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hat.accent;
      star4(ctx, 13, -13, 4.6);
      star4(ctx, -14, -7, 3.6);
    }
    if (!this.flat) {
      // きれいMAX hat life: streamers and strings trail the
      // motion, stitching and gems catch the light
      const trail = pose === "dash" ? -13 : pose === "glide" ? -9
        : pose === "fall" ? 7 : pose === "run" ? -5 : -2;
      const flutter = Math.sin(this.time * 9.5) * 2.2;
      if (hat.id === "ribbon") {
        ctx.strokeStyle = hat.main;
        ctx.lineWidth = 4.6;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * 4, 1);
          ctx.quadraticCurveTo(
            dir * 9 + trail * 0.5, 8 + flutter * dir,
            dir * 6 + trail, 16 + flutter);
          ctx.stroke();
        }
      } else if (hat.id === "hood") {
        ctx.strokeStyle = hat.accent;
        ctx.lineWidth = 2.2;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * 7, 10);
          ctx.quadraticCurveTo(
            dir * 9 + trail * 0.4, 17 + flutter * dir,
            dir * 7 + trail * 0.7, 23 + flutter);
          ctx.stroke();
          ctx.fillStyle = hat.accent;
          ctx.beginPath();
          ctx.arc(dir * 7 + trail * 0.7, 23 + flutter, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hat.id === "wizard") {
        ctx.strokeStyle = hat.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(11, -27);
        ctx.quadraticCurveTo(16 + trail * 0.5, -20 + flutter,
          13 + trail, -12 + flutter);
        ctx.stroke();
        ctx.fillStyle = hat.accent;
        star4(ctx, 13 + trail, -11 + flutter, 3.6);
      } else if (hat.id === "helmet") {
        ctx.strokeStyle = hat.accent;
        ctx.lineWidth = 3.4;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(8 - i * 4, -13 - i);
          ctx.quadraticCurveTo(
            2 + trail * 0.6, -19 + flutter + i * 2,
            -6 + trail, -15 + flutter + i * 3);
          ctx.stroke();
        }
      } else if (hat.id === "straw" || hat.id === "cap" ||
          hat.id === "pirate") {
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1.3;
        ctx.setLineDash([2.4, 2]);
        ctx.beginPath();
        ctx.ellipse(0, 1, hat.id === "straw" ? 18 : 12,
          hat.id === "straw" ? 4.2 : 7, 0, Math.PI * 0.08, Math.PI * 0.92);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (hat.id === "crownmini" || hat.id === "halo") {
        ctx.fillStyle = "#fff8e1";
        for (let i = 0; i < 3; i++) {
          const a = this.time * 2.4 + i * 2.1;
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.time * 4 + i * 2);
          star4(ctx, Math.cos(a) * 15, -8 + Math.sin(a) * 5, 2.8);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    // ear tips poke through the hat's ear slots and a chin
    // strap ties it on: the hat is worn, not pasted over
    if (skin && hat.id !== "ribbon" && hat.id !== "flower" &&
        hat.id !== "halo" && hat.id !== "crownmini") {
      const earFlop = pose === "fall" ? 5 : pose === "dash" ? -6
        : pose === "glide" ? -4 : pose === "jump" ? -3 : 0;
      if (skin.ear === "fox" || skin.ear === "cat" || skin.ear === "wolf") {
        for (const ex of [-8, 7]) {
          ctx.fillStyle = skin.body;
          ctx.beginPath();
          ctx.moveTo(ex - 4.6, -20.5 + hatLift * 0.5);
          ctx.lineTo(ex - 0.6 + earFlop, -30.5 + hatLift * 0.5);
          ctx.lineTo(ex + 4.8, -20 + hatLift * 0.5);
          ctx.quadraticCurveTo(ex, -17.6 + hatLift * 0.5,
            ex - 4.6, -20.5 + hatLift * 0.5);
          ctx.closePath();
          ctx.fill(); outline(1.5);
          ctx.fillStyle = skin.ear === "cat" ? skin.cheek : skin.dark;
          ctx.beginPath();
          ctx.moveTo(ex - 2, -21.5 + hatLift * 0.5);
          ctx.lineTo(ex - 0.4 + earFlop * 0.8, -27.5 + hatLift * 0.5);
          ctx.lineTo(ex + 2.4, -21 + hatLift * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      } else if (skin.ear === "rabbit") {
        for (const ex of [-6, 5]) {
          ctx.save();
          ctx.translate(ex, -21 + hatLift * 0.5);
          ctx.rotate((ex < 0 ? -0.22 : 0.12) +
            (pose === "fall" ? -0.5 : pose === "dash" ? 0.55 : 0));
          ctx.fillStyle = skin.body;
          ctx.beginPath();
          ctx.ellipse(0, -8, 4.6, 11, 0, 0, Math.PI * 2);
          ctx.fill(); outline(1.5);
          ctx.fillStyle = skin.cheek;
          ctx.beginPath();
          ctx.ellipse(0, -8, 2.1, 7.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (hat.id === "cap" || hat.id === "straw" ||
          hat.id === "pirate" || hat.id === "helmet") {
        ctx.strokeStyle = this.shade(hat.main, -0.35);
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-11.5, -19 + hatLift);
        ctx.quadraticCurveTo(-9, -6, 2, -2.6);
        ctx.quadraticCurveTo(11, -5, 13, -18 + hatLift);
        ctx.stroke();
        ctx.fillStyle = hat.accent;
        ctx.beginPath();
        ctx.arc(2, -2.6, 2.1, 0, Math.PI * 2);
        ctx.fill(); outline(1.1);
      }
    }
  }

  private particleSprite(
    key: string,
    paint: (g: CanvasRenderingContext2D) => void,
  ): HTMLCanvasElement {
    let sprite = this.particleSprites.get(key);
    if (!sprite) {
      if (this.particleSprites.size > 96) this.particleSprites.clear();
      const [c, g] = makeCanvas(160, 160);
      g.scale(2, 2);
      paint(g);
      sprite = c;
      this.particleSprites.set(key, sprite);
    }
    return sprite;
  }

  private drawFx() {
    const ctx = this.ctx;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // パフォーマンス draws almost no particles; the gold
    // sparkles that mark emote/bonding stages and the text
    // popups below are the payoff and always stay.
    for (const p of this.perf
      ? this.particles.filter((q) => q.shape === "sparkle")
      : this.particles) {
      ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.6));
      if (p.shape === "sparkle") {
        ctx.fillStyle = p.color;
        star4(ctx, p.x, p.y, p.size * 1.5);
      } else if (p.shape === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === "line") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.sign(p.vx || 1) * p.size, p.y);
        ctx.stroke();
      } else if (p.shape === "spark") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
      } else if (p.shape === "dust" || p.shape === "feather") {
        ctx.fillStyle = p.color;
        ctx.globalAlpha *= p.shape === "dust" ? 0.55 : 0.9;
        ctx.beginPath();
        ctx.ellipse(
          p.x, p.y, p.size, p.size * 0.55, p.rot ?? 0, 0, Math.PI * 2,
        );
        ctx.fill();
      } else if (p.icon && !this.perf) {
        // the bought item itself, popping out of the block —
        // one cached medallion sprite instead of live paths
        const sprite = this.particleSprite(`icon:${p.icon}:${Math.round(p.size)}`, (g) => {
          g.fillStyle = "rgba(255,248,225,0.95)";
          g.beginPath();
          g.arc(40, 40, p.size * 0.62, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#f9a825";
          g.lineWidth = 2.4;
          g.stroke();
          drawIcon(g, p.icon as string, 40, 40, p.size, "#5d4037", "#f57c00");
        });
        ctx.drawImage(sprite, p.x - 40, p.y - 40, 80, 80);
      } else if (p.shape && !this.flat) {
        const sizeBucket = Math.round(p.size * 2) / 2;
        const sprite = this.particleSprite(
          `shape:${p.shape}:${p.color}:${sizeBucket}`,
          (g) => drawTrailShape(g, p.shape as string, 40, 40, sizeBucket, p.color, 0),
        );
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.shape === "petal" || p.shape === "snow" || p.shape === "aurora")
          ctx.rotate(p.rot ?? 0);
        ctx.drawImage(sprite, -40, -40, 80, 80);
        ctx.restore();
      } else if (this.flat) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const p of this.popups) {
      ctx.globalAlpha = Math.min(1, p.life / 0.5);
      const px = this.perf ? Math.round(p.size * 1.45)
        : this.flat ? Math.round(p.size * 1.25) : Math.round(p.size * 1.35);
      ctx.font = `900 ${px}px ${FONT_DISPLAY}`;
      ctx.lineWidth = this.flat ? 6 : 8;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(90,45,0,0.85)";
      if (!this.flat) {
        ctx.shadowColor = "rgba(255,183,77,0.8)";
        ctx.shadowBlur = 12;
      }
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
}

// Canvas lettering matches the DOM: M PLUS Rounded 1c for
// signs, tags and bubbles, Zen Maru Gothic for display
// moments (banners, popups). Both load via theme.css with
// system round-gothic fallbacks, so text is never blank
// while the web font is on its way.
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP","Yu Gothic UI",system-ui,sans-serif';
const FONT_DISPLAY = '"Zen Old Mincho","Shippori Mincho B1","Hiragino Mincho ProN",serif';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

// exact digits with thousands separators — only ever for
// amounts under a 万, where they stay short
const fmtExact = (n: number) => Math.round(n).toLocaleString("ja-JP");

// every coin amount the player reads — price pills, the
// speech bubble beside a block, toasts, popups, objectives —
// abbreviates to 万 / 億 / 兆 / 京… once it reaches a 万.
// Spelling a late-game price or reward out in full wrapped
// into a wall of digits that covered half the screen and
// buried the price tags and HUD under it.
export const fmtShort = (n: number): string => {
  if (Number.isNaN(n)) return "0";
  if (!Number.isFinite(n)) return fmtShort(n > 0 ? COIN_CAP : -COIN_CAP);
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a < 10000) return sign + fmtExact(a);
  const trim = (v: number, digits: number) =>
    v.toFixed(digits).replace(/\.?0+$/, "");
  // 万億兆京垓… all the way up: late-game purses pass 兆
  // by orders of magnitude, and a tag reading
  // 167,813,338,571,753,750,000 helps nobody
  const units = ["万", "億", "兆", "京", "垓", "𥝱", "穣", "溝", "澗", "正", "載", "極", "恒河沙", "阿僧祇", "那由他", "不可思議", "無量大数"];
  let v = a / 1e4;
  let u = 0;
  while (v >= 10000 && u < units.length - 1) {
    v /= 1e4;
    u += 1;
  }
  // rounding can push 9999.6万 up to a five-digit body;
  // carry it into the next unit instead of printing it
  if (v >= 9999.5 && u < units.length - 1) {
    v /= 1e4;
    u += 1;
  }
  // past 無量大数 (10^68) the top unit stacks twice, then
  // switches to a power suffix so the tag stays short:
  // 10^136 reads 1無量大数無量大数, 10^308 (near the coin
  // cap) reads 1溝無量大数^4 instead of repeated units
  if (u === units.length - 1 && v >= 1e68) {
    const power = Math.floor(Math.log10(a) / 68);
    const coeff = a / Math.pow(10, 68 * power);
    const head = `${sign}${fmtShort(Math.round(coeff))}`;
    return power <= 2
      ? `${head}${"無量大数".repeat(power)}`
      : `${head}無量大数^${power}`;
  }
  const body = v >= 10000 ? fmtShort(v)
    : v >= 100 ? fmtExact(v) : trim(v, v >= 10 ? 1 : 2);
  return `${sign}${body}${units[u]}`;
};
const fmtNum = fmtShort;

// a multiplier (×1.35 while small, ×12.3万 once it is not)
export const fmtMul = (n: number): string =>
  `×${n < 100 ? n.toFixed(2).replace(/\.?0+$/, "") : fmtShort(n)}`;

// a coins-per-minute rate, floored so the written number never
// promises more than the foxes actually bring in; one decimal
// while the rate is still small enough for it to matter
export const fmtRate = (n: number) =>
  !Number.isFinite(n) ? fmtShort(n)
  : n >= 10000
    ? fmtShort(Math.floor(n))
    : n >= 100
      ? Math.floor(n).toLocaleString("ja-JP")
      : (Math.floor(n * 10) / 10).toLocaleString("ja-JP", {
          maximumFractionDigits: 1,
        });

// lap seconds at the precision the record deserves: a
// sub-second best reads 0.80秒, never rounded up to a
// whole-looking 3.0秒 or down to 0.0秒
export const fmtLapSec = (t: number): string =>
  !Number.isFinite(t) || t <= 0 ? "—" : t < 10 ? t.toFixed(2) : t.toFixed(1);

function rand(n: number) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function mod(a: number, b: number) {
  return ((a % b) + b) % b;
}

// ---------- painted sprites ----------
// Everything in this section is painted once into an offscreen
// canvas and blitted per frame. That is what lets the blocks and
// the backdrop look illustrated without paying path-and-gradient
// prices sixty times a second.

const ELDER_SKIN: SkinDef = {
  id: "elder", name: "長老", desc: "", ear: "fox",
  body: "#b0a49a", dark: "#6d6259", cream: "#f5efe8", accent: "#8e6cc8",
  outline: "#4e463f", cheek: "#cbb8a8", price: 0,
  stats: { speed: 0, jump: 0, coin: 0 },
  duel: { hp: 0, atk: 0, def: 0 },
};

// #rrggbb + alpha -> rgba() string, for cached gradients
function hexA(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// a four-point sparkle star, filled with the current fillStyle
function star4Path(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
) {
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
}
function star4(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
) {
  ctx.beginPath();
  star4Path(ctx, x, y, r);
  ctx.fill();
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  return [c, ctx];
}

interface BlockPalette {
  light: string; base: string; dark: string; deep: string; accent: string;
}
const BLOCK_PALETTES: Record<BlockEnt["kind"], BlockPalette> = {
  upgrade: { light: "#e3c565", base: "#a8841c", dark: "#6e5510", deep: "#3d2f08", accent: "#fff3c4" },
  perk: { light: "#5fae8a", base: "#2e6b52", dark: "#1c4636", deep: "#0e2a20", accent: "#d8f0e2" },
  ghost: { light: "#6fb4c9", base: "#2d6a80", dark: "#1c4654", deep: "#0e2a34", accent: "#dceef4" },
  ghostspeed: { light: "#7d9fd4", base: "#3a5a94", dark: "#263c66", deep: "#14223c", accent: "#e2eaf8" },
  unit: { light: "#c96a6a", base: "#8e2f38", dark: "#5e1c24", deep: "#381016", accent: "#f6e2c8" },
  rebirth: { light: "#a87fc4", base: "#5e3a80", dark: "#3e2656", deep: "#221336", accent: "#ecdef6" },
};
const DONE_PALETTE: BlockPalette = {
  light: "#9a958c", base: "#5c574e", dark: "#3d3933", deep: "#23201c", accent: "#d8d2c4",
};

// ---------- item icons ----------
// Every item is drawn as a little illustration instead of a kanji:
// two upward chevrons for 二段ジャンプ, a ghost fox for 影狐, a
// coin for the stamp, and so on. One painter serves the block
// medallions, the route signs, the carved obstacles, the speech
// bubble badge, the purchase pop and (through iconDataUrl) the
// DOM HUD and settings. Coordinates live in a -16..16 box.
export function drawIcon(
  ctx: CanvasRenderingContext2D, id: string,
  cx: number, cy: number, size: number,
  main: string, accent: string,
) {
  const gold = "#ffb300", goldL = "#ffd93b", white = "#ffffff";
  const pink = "#ff8fab", red = "#e53935", teal = "#00acc1";
  const green = "#43a047", purple = "#8e24aa", blue = "#039be5";
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 32, size / 32);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const circle = (x: number, y: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const ell = (x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (pts: [number, number][], w: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  const chevronUp = (y: number, w: number, color: string) =>
    line([[-w, y + 4], [0, y - 4], [w, y + 4]], 4.6, color);
  const coin = (x: number, y: number, r: number) => {
    circle(x, y, r, goldL);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, r - 1.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = gold;
    star4(ctx, x, y, r * 0.45);
  };
  const ghost = (x: number, y: number, s: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y - 2 * s, 9 * s, Math.PI, 0);
    ctx.lineTo(x + 9 * s, y + 9 * s);
    ctx.lineTo(x + 4.5 * s, y + 5.5 * s);
    ctx.lineTo(x, y + 9 * s);
    ctx.lineTo(x - 4.5 * s, y + 5.5 * s);
    ctx.lineTo(x - 9 * s, y + 9 * s);
    ctx.closePath();
    ctx.fill();
    // fox ears
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + dir * 8 * s, y - 7 * s);
      ctx.lineTo(x + dir * 6.5 * s, y - 14 * s);
      ctx.lineTo(x + dir * 2.5 * s, y - 10 * s);
      ctx.closePath();
      ctx.fill();
    }
    circle(x - 3.4 * s, y - 3 * s, 1.7 * s, "#0d3b4c");
    circle(x + 3.4 * s, y - 3 * s, 1.7 * s, "#0d3b4c");
    ell(x, y + 1.6 * s, 2.6 * s, 1.7 * s, 0, pink);
  };
  const bell = (x: number, y: number, s: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, Math.PI, 0);
    ctx.lineTo(x + 10 * s, y + 7 * s);
    ctx.lineTo(x - 10 * s, y + 7 * s);
    ctx.closePath();
    ctx.fill();
    circle(x, y - 9 * s, 2.4 * s, fill);
    circle(x, y + 10.5 * s, 3 * s, gold);
    ell(x - 3.5 * s, y - 2 * s, 2 * s, 4 * s, 0.4, "rgba(255,255,255,0.55)");
  };
  const tag = (fill: string) => {
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillStyle = fill;
    roundRect(ctx, -11, -8, 22, 16, 4);
    ctx.fill();
    circle(-6.5, 0, 2.6, white);
    ctx.restore();
    coin(4, 3, 6.5);
  };
  const feather = (x: number, y: number, rot: number, fill: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-9, 2, -5, -10);
    ctx.quadraticCurveTo(-2, -14, 3, -13);
    ctx.quadraticCurveTo(8, -4, 4, 6);
    ctx.quadraticCurveTo(2, 10, 0, 12);
    ctx.fill();
    line([[0, 12], [0, -11]], 1.8, "rgba(255,255,255,0.8)");
    ctx.restore();
  };
  const moon = (x: number, y: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(x + r * 0.9, y, x + r * Math.cos(Math.PI * 0.35), y + r * Math.sin(Math.PI * 0.35));
    ctx.closePath();
    ctx.fill();
  };
  const crown = (x: number, y: number, s: number) => {
    ctx.fillStyle = goldL;
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y + 7 * s);
    ctx.lineTo(x - 13 * s, y - 6 * s);
    ctx.lineTo(x - 5 * s, y + 1 * s);
    ctx.lineTo(x, y - 9 * s);
    ctx.lineTo(x + 5 * s, y + 1 * s);
    ctx.lineTo(x + 13 * s, y - 6 * s);
    ctx.lineTo(x + 12 * s, y + 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = gold;
    roundRect(ctx, x - 12 * s, y + 7 * s, 24 * s, 4 * s, 2 * s);
    ctx.fill();
    circle(x, y + 2 * s, 2.6 * s, red);
    circle(x - 7 * s, y + 3.5 * s, 2 * s, blue);
    circle(x + 7 * s, y + 3.5 * s, 2 * s, green);
  };
  const wind = (color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.6;
    for (const [y, len] of [[-7, 22], [1, 26], [9, 18]] as [number, number][]) {
      ctx.beginPath();
      ctx.moveTo(-len / 2 - 2, y);
      ctx.quadraticCurveTo(2, y - 5, len / 2, y);
      ctx.quadraticCurveTo(len / 2 + 4, y + 1, len / 2 - 1, y + 4);
      ctx.stroke();
    }
  };
  const sparkles = (color: string) => {
    ctx.fillStyle = color;
    star4(ctx, -6, -6, 7);
    star4(ctx, 7, 2, 5.5);
    star4(ctx, -4, 8, 4.5);
    circle(9, -9, 2, color);
    circle(-11, 3, 1.8, color);
  };

  switch (id) {
    case "double":
      chevronUp(6, 11, accent);
      chevronUp(-6, 11, main);
      break;
    case "triple":
      chevronUp(9, 10, accent);
      chevronUp(0, 10, accent);
      chevronUp(-9, 10, main);
      break;
    case "dash":
      line([[-13, -8], [-3, -8]], 4, accent);
      line([[-14, 0], [-2, 0]], 4, accent);
      line([[-13, 8], [-3, 8]], 4, accent);
      line([[0, -10], [12, 0], [0, 10]], 5.5, main);
      break;
    case "glide": {
      // a spread wing
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-13, 9);
      ctx.quadraticCurveTo(-4, -12, 13, -11);
      ctx.quadraticCurveTo(6, -3, 9, 1);
      ctx.quadraticCurveTo(2, -1, 3, 5);
      ctx.quadraticCurveTo(-4, 3, -5, 9);
      ctx.closePath();
      ctx.fill();
      line([[-11, 7], [10, -9]], 2.4, white);
      break;
    }
    case "wallkick": {
      // brick wall with a bouncing arrow
      ctx.fillStyle = main;
      roundRect(ctx, -14, -13, 10, 26, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      for (const y of [-6, 1, 8]) ctx.fillRect(-14, y, 10, 2);
      ctx.fillRect(-10, -13, 2, 7);
      ctx.fillRect(-10, 3, 2, 7);
      line([[12, 10], [0, 0], [11, -10]], 4.6, accent);
      line([[5, -11], [11, -10], [10, -4]], 4.6, accent);
      break;
    }
    case "coinbag": {
      // a bulging money bag with a coin peeking out
      ctx.fillStyle = "#a9713a";
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.quadraticCurveTo(-13, 2, -11, 8);
      ctx.quadraticCurveTo(-9, 14, 0, 14);
      ctx.quadraticCurveTo(9, 14, 11, 8);
      ctx.quadraticCurveTo(13, 2, 4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#8d5a2b";
      roundRect(ctx, -6, -9, 12, 5, 2.4);
      ctx.fill();
      coin(0, 4, 6.5);
      break;
    }
    case "fortune":
      ell(0, 0, 10, 13, 0, goldL);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = gold;
      star4(ctx, 0, 0, 5);
      break;
    case "shadowbell":
      ghost(-7, -4, 0.62, teal);
      bell(6, 3, 0.85, goldL);
      break;
    case "timebonus":
      wind(accent);
      ctx.fillStyle = main;
      star4(ctx, 9, -10, 5);
      break;
    case "recordpen":
      feather(-2, -2, 0.6, accent);
      line([[-10, 11], [10, 11]], 3, main);
      line([[-10, 6], [2, 6]], 2.4, main);
      break;
    case "merchant":
    case "shonin":
      tag(accent);
      break;
    case "firstbonus":
      line([[-6, 13], [-6, -12]], 3.6, main);
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(4, -14, 13, -10);
      ctx.quadraticCurveTo(4, -6, -6, -4);
      ctx.closePath();
      ctx.fill();
      ell(0, 13, 11, 3.4, 0, green);
      break;
    case "moonseal":
      moon(-3, 0, 12, goldL);
      ctx.fillStyle = accent;
      star4(ctx, 8, -7, 5.5);
      star4(ctx, 10, 5, 4);
      break;
    case "sealbonus":
    case "emblem":
      // a medal: ribbons and a star disc
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(-8, -13); ctx.lineTo(-2, -13); ctx.lineTo(-4, -2); ctx.lineTo(-10, -2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = blue;
      ctx.beginPath();
      ctx.moveTo(2, -13); ctx.lineTo(8, -13); ctx.lineTo(10, -2); ctx.lineTo(4, -2);
      ctx.closePath(); ctx.fill();
      circle(0, 4, 10, goldL);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 4, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = gold;
      star4(ctx, 0, 4, 5);
      break;
    case "ghostcall":
      ghost(-4, 0, 0.95, teal);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      for (const r of [6, 10]) {
        ctx.beginPath();
        ctx.arc(6, -2, r, -0.9, 0.9);
        ctx.stroke();
      }
      break;
    case "unitcraft": {
      // hammer over a coin
      coin(-5, 7, 8);
      ctx.save();
      ctx.translate(4, -4);
      ctx.rotate(0.7);
      ctx.fillStyle = main;
      roundRect(ctx, -11, -5, 14, 9, 3);
      ctx.fill();
      ctx.fillStyle = "#39434f";
      roundRect(ctx, 1, -2.4, 13, 4.8, 2.4);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "emblembonus":
      circle(0, 0, 12, accent);
      circle(0, 0, 9.5, goldL);
      ctx.fillStyle = gold;
      star4(ctx, 0, 0, 6.5);
      break;
    case "luck": {
      // treasure chest
      ctx.fillStyle = "#8d5a2b";
      roundRect(ctx, -13, -2, 26, 13, 3);
      ctx.fill();
      ctx.fillStyle = "#a9713a";
      ctx.beginPath();
      ctx.arc(0, -2, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = gold;
      ctx.fillRect(-13, -4, 26, 3.6);
      roundRect(ctx, -3.4, -6, 6.8, 9, 2);
      ctx.fill();
      circle(0, -1.5, 1.8, "#8d5a2b");
      break;
    }
    case "starfeather":
      feather(0, 1, -0.35, accent);
      ctx.fillStyle = goldL;
      star4(ctx, 8, -9, 5.5);
      break;
    case "ghostnest":
      ghost(0, -5, 0.8, teal);
      ctx.fillStyle = "#a9713a";
      ctx.beginPath();
      ctx.arc(0, 4, 13, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.quadraticCurveTo(0, 12, -12.4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8d5a2b";
      ctx.lineWidth = 2.2;
      for (const y of [8, 11]) {
        ctx.beginPath();
        ctx.moveTo(-11, y - 2);
        ctx.quadraticCurveTo(0, y + 3, 11, y - 2);
        ctx.stroke();
      }
      break;
    case "crownstamp":
    case "crown":
      crown(0, 0, 1);
      break;
    case "shadowclone":
      ghost(-7, 2, 0.85, teal);
      ctx.globalAlpha = 0.55;
      ghost(8, -3, 0.85, teal);
      ctx.globalAlpha = 1;
      break;
    case "stardust":
      sparkles(goldL);
      break;
    case "foxstar":
      ctx.strokeStyle = red;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -3, 10, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      circle(0, 8, 6, goldL);
      ctx.fillStyle = gold;
      star4(ctx, 0, 8, 3.6);
      break;
    case "lapbell":
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, Math.PI * 0.4, Math.PI * 1.9);
      ctx.stroke();
      line([[8, -12], [11.5, -7], [6, -6.5]], 3.6, accent);
      bell(0, 1, 0.72, goldL);
      break;
    case "ghost":
    case "kage":
      ghost(0, 1, 1.05, teal);
      break;
    case "ghostspeed":
      wind(accent);
      ghost(7, 4, 0.62, teal);
      break;
    case "unit":
      coin(-4, 3, 10);
      coin(8, -6, 7);
      break;
    case "rebirth":
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 1, 11, Math.PI * 0.55, Math.PI * 1.75);
      ctx.stroke();
      line([[-12, -3], [-10.5, -11], [-4, -8.5]], 4, accent);
      moon(3, 2, 8, goldL);
      ctx.fillStyle = purple;
      star4(ctx, 9, -8, 5);
      break;
    case "hoshi":
      ctx.fillStyle = goldL;
      star4(ctx, 0, 0, 13);
      ctx.fillStyle = gold;
      star4(ctx, 0, 0, 7.5);
      circle(0, 0, 2.4, white);
      break;
    case "coin":
      coin(0, 0, 12);
      break;
    // ---- arena weapons (shop icons share the silhouettes) ----
    case "pachinko":
      line([[-4, 13], [1, 1], [9, -12]], 5, "#8d5a2b");
      line([[1, 1], [12, 9]], 5, "#8d5a2b");
      line([[9, -12], [0, -1], [12, 9]], 2.6, red);
      circle(2, -1, 4.6, gold);
      break;
    case "starbow":
      ctx.strokeStyle = "#8d5a2b";
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(-2, 0, 14, -1.25, 1.25);
      ctx.stroke();
      line([[2.4, -13.3], [-8, 0], [2.4, 13.3]], 1.8, white);
      line([[-8, 0], [12, 0]], 3.2, gold);
      ctx.fillStyle = goldL;
      star4(ctx, 14, 0, 6);
      break;
    case "windshot":
      ctx.fillStyle = "#8d5a2b";
      roundRect(ctx, -15, 2, 15, 7, 3);
      ctx.fill();
      ctx.fillStyle = "#90a4ae";
      roundRect(ctx, -2, -5, 17, 10, 4);
      ctx.fill();
      ctx.fillStyle = "#546e7a";
      roundRect(ctx, 12, -6, 5, 12, 2.5);
      ctx.fill();
      ctx.fillStyle = teal;
      ctx.fillRect(1, -2, 9, 4);
      break;
    case "flamestaff":
      line([[-12, 12], [8, -6]], 5, "#8d5a2b");
      circle(11, -8, 8, "#ff7043");
      circle(11, -8, 4.6, goldL);
      break;
    case "icespear":
      line([[-14, 10], [6, -4]], 4.6, "#b3e5fc");
      ctx.fillStyle = "#29b6f6";
      ctx.beginPath();
      ctx.moveTo(5, -10);
      ctx.lineTo(16, -7);
      ctx.lineTo(8, 1);
      ctx.closePath();
      ctx.fill();
      break;
    case "thunderrifle":
      ctx.fillStyle = "#37474f";
      roundRect(ctx, -15, 1, 15, 8, 3);
      ctx.fill();
      roundRect(ctx, -2, -4, 19, 7, 3);
      ctx.fill();
      ctx.fillStyle = goldL;
      ctx.beginPath();
      ctx.moveTo(6, -13);
      ctx.lineTo(0, -2);
      ctx.lineTo(5, -2);
      ctx.lineTo(1, 8);
      ctx.lineTo(11, -4);
      ctx.lineTo(6, -4);
      ctx.closePath();
      ctx.fill();
      break;
    case "dragoncannon":
      ctx.fillStyle = "#6d4c41";
      roundRect(ctx, -15, -2, 13, 11, 4);
      ctx.fill();
      ctx.fillStyle = "#e64a19";
      roundRect(ctx, -4, -9, 19, 18, 8);
      ctx.fill();
      circle(15, -4.5, 4, "#b71c1c");
      circle(15, 4.5, 4, "#b71c1c");
      ctx.fillStyle = goldL;
      star4(ctx, 4, 0, 6);
      break;
    case "starcannon":
      ctx.fillStyle = "#4a148c";
      roundRect(ctx, -16, -3, 14, 12, 4);
      ctx.fill();
      ctx.fillStyle = purple;
      roundRect(ctx, -4, -11, 20, 22, 9);
      ctx.fill();
      circle(16, 0, 7, "#311b4d");
      ctx.fillStyle = goldL;
      star4(ctx, 4, 0, 8);
      break;
    case "bokken":
    case "tantou":
    case "tsukikage":
    case "sousei":
    case "shuuenken": {
      // a blade on the diagonal, grip at lower left
      const w = WEAPONS.find((x) => x.id === id);
      line([[-13, 13], [-4, 4]], 5, "#37474f");
      line([[-7, 2], [-2, 7]], 3.4, gold);
      ctx.fillStyle = id === "bokken" ? "#8d5a2b" : (w?.color ?? "#90a4ae");
      ctx.beginPath();
      ctx.moveTo(-3, 6);
      ctx.lineTo(11, -12);
      ctx.lineTo(15, -15);
      ctx.lineTo(6, 2);
      ctx.closePath();
      ctx.fill();
      if (id === "sousei") line([[2, 13], [14, 2]], 3.4, w?.glow ?? white);
      if (id === "shuuenken") {
        ctx.fillStyle = goldL;
        star4(ctx, 3, -3, 5);
      }
      break;
    }
    case "ootsuchi":
      line([[-12, 13], [6, -5]], 5, "#8d5a2b");
      ctx.fillStyle = "#90a4ae";
      roundRect(ctx, 0, -15, 16, 15, 3);
      ctx.fill();
      ctx.fillStyle = "#546e7a";
      ctx.fillRect(0, -9, 16, 3.4);
      break;
    case "nagayari":
      line([[-14, 14], [7, -7]], 4.4, "#8d5a2b");
      ctx.fillStyle = "#4fc3f7";
      ctx.beginPath();
      ctx.moveTo(5, -13);
      ctx.lineTo(16, -16);
      ctx.lineTo(11, -4);
      ctx.closePath();
      ctx.fill();
      break;
    case "ryuurin":
      line([[-12, 14], [8, -8]], 5, "#8d5a2b");
      ctx.fillStyle = "#ef5350";
      ctx.beginPath();
      ctx.moveTo(2, -15);
      ctx.quadraticCurveTo(17, -12, 15, 2);
      ctx.quadraticCurveTo(8, -4, 4, -2);
      ctx.closePath();
      ctx.fill();
      break;
    case "oougama":
      line([[-12, 14], [8, -10]], 4.6, "#37474f");
      ctx.fillStyle = "#ab47bc";
      ctx.beginPath();
      ctx.moveTo(8, -13);
      ctx.quadraticCurveTo(18, -8, 16, 5);
      ctx.quadraticCurveTo(12, -5, 6, -6);
      ctx.closePath();
      ctx.fill();
      break;
    case "shield": {
      // 体力強化: a steel shield with a gold cross
      ctx.fillStyle = "#546e7a";
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(-13, 6, -12, -6);
      ctx.lineTo(-12, -11);
      ctx.quadraticCurveTo(0, -7, 12, -11);
      ctx.lineTo(12, -6);
      ctx.quadraticCurveTo(13, 6, 0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = goldL;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = goldL;
      ctx.fillRect(-2, -7, 4, 14);
      ctx.fillRect(-6, -2, 12, 4);
      break;
    }
    case "cap":
    case "straw":
    case "ribbon":
    case "hood":
    case "wizard":
    case "helmet":
    case "pirate":
    case "flower":
    case "crownmini":
    case "halo": {
      const h = hatById(id);
      ctx.fillStyle = h.main;
      if (id === "ribbon") {
        ell(-8, -2, 9, 5.4, -0.55, h.main);
        ell(8, -2, 9, 5.4, 0.55, h.main);
        circle(0, -2, 4.4, h.accent);
      } else if (id === "halo") {
        ctx.strokeStyle = h.main;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -4, 13, 5, -0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = h.accent;
        star4(ctx, 11, -8, 4.6);
      } else if (id === "flower") {
        for (let i = 0; i < 5; i++) {
          const a = Math.PI + (i / 4) * Math.PI;
          circle(Math.cos(a) * 10, 4 + Math.sin(a) * 8, 5, i % 2 ? h.main : white);
          circle(Math.cos(a) * 10, 4 + Math.sin(a) * 8, 2.2, h.accent);
        }
      } else if (id === "crownmini") {
        ctx.beginPath();
        ctx.moveTo(-12, 8); ctx.lineTo(-12, -8); ctx.lineTo(-5, -1);
        ctx.lineTo(0, -13); ctx.lineTo(5, -1); ctx.lineTo(12, -8);
        ctx.lineTo(12, 8); ctx.closePath(); ctx.fill();
        circle(0, 2, 3.2, h.accent);
      } else if (id === "wizard") {
        ctx.beginPath();
        ctx.moveTo(-13, 8);
        ctx.quadraticCurveTo(-3, -4, 7, -15);
        ctx.quadraticCurveTo(11, -6, 13, 8);
        ctx.closePath(); ctx.fill();
        ell(0, 9, 16, 4, 0, h.main);
        ctx.fillStyle = h.accent;
        star4(ctx, 1, -6, 4.6);
      } else if (id === "straw") {
        ell(0, 6, 16, 5, 0, h.main);
        ctx.beginPath(); ctx.arc(0, 6, 10, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = h.accent; ctx.fillRect(-10, 1, 20, 4);
      } else if (id === "pirate") {
        ctx.beginPath();
        ctx.moveTo(-16, 6);
        ctx.quadraticCurveTo(-13, -11, 0, -12);
        ctx.quadraticCurveTo(14, -11, 17, 5);
        ctx.quadraticCurveTo(7, -2, 0, -1);
        ctx.quadraticCurveTo(-8, -2, -16, 6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = h.accent;
        star4(ctx, 0, -6, 5);
      } else {
        ctx.beginPath(); ctx.arc(0, 5, 12, Math.PI, 0); ctx.closePath(); ctx.fill();
        if (id === "cap") ell(12, 5, 9, 3.4, 0.12, h.accent);
        if (id === "helmet") {
          ctx.fillStyle = h.accent;
          ctx.beginPath();
          ctx.moveTo(-2, -7);
          ctx.quadraticCurveTo(5, -16, 14, -14);
          ctx.quadraticCurveTo(7, -8, 3, -5);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = h.accent;
        star4(ctx, 0, -3, 4.4);
      }
      break;
    }
    case "vest":
    case "cape":
    case "robe":
    case "dress":
    case "armor":
    case "ninja":
    case "suit":
    case "royal": {
      const o = outfitById(id);
      ctx.fillStyle = o.main;
      ctx.beginPath();
      ctx.moveTo(-9, -13);
      ctx.lineTo(9, -13);
      ctx.quadraticCurveTo(15, 2, 12, 14);
      ctx.quadraticCurveTo(0, 18, -12, 14);
      ctx.quadraticCurveTo(-15, 2, -9, -13);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = o.accent;
      if (id === "armor") {
        ctx.fillRect(-11, -3, 22, 3.4);
        ctx.fillRect(-11, 5, 22, 3.4);
        star4(ctx, 0, 1, 4.6);
      } else if (id === "suit" || id === "royal") {
        ctx.beginPath();
        ctx.moveTo(-5, -13); ctx.lineTo(5, -13); ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fillStyle = white; ctx.fill();
        circle(0, -7, 3, o.accent);
        if (id === "royal") { ctx.fillStyle = o.accent; star4(ctx, -7, 8, 4); }
      } else if (id === "dress") {
        ctx.beginPath();
        ctx.moveTo(-12, 9);
        ctx.quadraticCurveTo(0, 18, 12, 9);
        ctx.quadraticCurveTo(0, 13, -12, 9);
        ctx.closePath(); ctx.fill();
        star4(ctx, 3, -4, 4);
      } else {
        star4(ctx, 0, 0, 5.4);
        ctx.fillRect(-12, 9, 24, 3.4);
      }
      break;
    }
    default: {
      const w = WEAPONS.find((x) => x.id === id);
      if (w) {
        ctx.fillStyle = "#37474f";
        roundRect(ctx, -16, -2, 13, 10, 4);
        ctx.fill();
        ctx.fillStyle = w.color;
        roundRect(ctx, -5, -8, 19, 16, 7);
        ctx.fill();
        circle(14, 0, 5.5, "#263238");
        ctx.fillStyle = w.glow;
        star4(ctx, 3, 0, 6);
      } else {
        sparkles(accent);
      }
      break;
    }
  }
  ctx.restore();
}

// DOM-side icon: the same painter rendered once to a data URL
const iconUrlCache = new Map<string, string>();
export function iconDataUrl(id: string, main = "#5d4037", accent = "#f57c00"): string {
  const key = `${id}|${main}|${accent}`;
  let url = iconUrlCache.get(key);
  if (!url) {
    const [c, ctx] = makeCanvas(96, 96);
    drawIcon(ctx, id, 48, 48, 88, main, accent);
    url = c.toDataURL();
    iconUrlCache.set(key, url);
  }
  return url;
}

// ---------- pets & trail effects (painted) ----------
// A pet is a small companion drawn beside the fox each frame and
// in the settings preview; a trail effect is a family of particle
// shapes shed while running. Both painters are shared between the
// world and the DOM previews. Every pet has its own motion: the
// chick flutter-hops and pecks, the rabbit bounds with flopping
// ears, the cat gallops and pounces, the dragon hovers and
// loop-de-loops, the whale swims and spouts, the golden bird
// soars and dives — and each reacts to the fox's jump / dash /
// flip in character.
export interface PetMotion {
  speed?: number; // follow speed, drives gait intensity
  react?: MotionKind; // the fox action being reacted to
  reactT?: number; // seconds since that action
  phase?: number; // the pet's gait clock
  // きれいMAX only: finer markings, a signature sparkle
  // aura, periodic idle tricks and happier emote faces —
  // the same pet, drawn with more love. The light modes
  // never set this, so their sprites stay exactly as light
  // (and exactly as drawn) as before.
  pretty?: boolean;
  emote?: boolean; // mid-emote routine: happy face
}
export function drawPet(
  ctx: CanvasRenderingContext2D, id: string,
  cx: number, cy: number, size: number, facing: 1 | -1, time: number,
  motion: PetMotion = {},
) {
  if (id === "none") return;
  const speed = motion.speed ?? 0;
  const phase = motion.phase ?? time * 4;
  const react = motion.react ?? "none";
  const reactT = motion.reactT ?? 99;
  const reactDur = react === "dash" ? 0.42 : 0.58;
  const rk = Math.min(1, reactT / reactDur); // reaction progress
  const reacting = react !== "none" && rk < 1;
  const hop = reacting ? Math.sin(rk * Math.PI) : 0;
  const pretty = motion.pretty === true;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale((size / 32) * facing, size / 32);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // whole-body reaction, in character per pet
  if (reacting) {
    if (id === "hiyoko") {
      ctx.translate(0, -hop * 13); // startled flutter-hop
      ctx.rotate(Math.sin(rk * 22) * 0.1 * (1 - rk));
    } else if (id === "yukiusagi") {
      ctx.translate(0, -hop * 24); // one huge bound
      ctx.scale(1 - hop * 0.14, 1 + hop * 0.2);
    } else if (id === "koneko") {
      if (react === "double" || react === "triple")
        ctx.rotate(rk * Math.PI * 2); // pounce roll
      else ctx.scale(1 + hop * 0.22, 1 - hop * 0.14); // dash stretch
    } else if (id === "dragon") {
      if (react !== "land") ctx.rotate(-rk * Math.PI * 2); // loop-de-loop
      ctx.translate(0, -hop * 8);
    } else if (id === "kujira") {
      ctx.rotate(rk * Math.PI * 2 * 0.5); // slow half-roll
      ctx.translate(0, -hop * 10);
    } else if (id === "kintori") {
      ctx.rotate(rk * Math.PI * 2); // diving loop
      ctx.translate(0, -hop * 6);
    } else if (id === "mimizuku") {
      // startled wing-flare hop, head swivelling
      ctx.translate(0, -hop * 11);
      ctx.rotate(Math.sin(rk * Math.PI * 2) * 0.22 * (1 - rk));
      ctx.scale(1 + hop * 0.12, 1 - hop * 0.06);
    } else if (id === "kurage") {
      // the dome blooms wide, then settles
      ctx.translate(0, -hop * 7);
      ctx.scale(1 + hop * 0.3, 1 - hop * 0.22);
    } else if (id === "minikart") {
      // a wheelie, nose up
      ctx.rotate(-hop * 0.42);
      ctx.translate(0, -hop * 5);
    } else if (id === "kame") {
      // ducks into the shell, pops back out
      ctx.translate(0, hop * 3.5);
      ctx.scale(1 + hop * 0.1, 1 - hop * 0.16);
    }
    if (pretty && react === "land") {
      ctx.scale(1 + hop * 0.16, 1 - hop * 0.2);
      ctx.translate(0, hop * 2.5);
    }
  }
  // きれいMAX idle tricks: every few seconds each pet does
  // its own small thing — a spin-hop, an ear shake, a head
  // swivel, a shell duck — on its own clock, so a standing
  // pair never sits frozen. Same silhouette, more life.
  if (pretty && speed < 45 && !reacting) {
    const offsets: Record<string, number> = {
      hiyoko: 0, yukiusagi: 1.3, koneko: 2.1, dragon: 0.7,
      kujira: 2.8, kintori: 1.7, mimizuku: 3.4, kurage: 0.4,
      kame: 4.1, minikart: 2.6,
    };
    const cycle = (time + (offsets[id] ?? 0)) % 6;
    if (cycle < 1.1) {
      const v = cycle / 1.1;
      const env = Math.sin(v * Math.PI);
      if (id === "hiyoko") {
        ctx.translate(0, -env * 9);
        ctx.rotate(Math.sin(v * Math.PI * 2) * 0.3);
      } else if (id === "yukiusagi") {
        ctx.rotate(Math.sin(v * Math.PI * 6) * 0.09 * env);
        ctx.translate(0, -env * 4);
      } else if (id === "koneko") {
        ctx.rotate(-env * 0.16);
        ctx.translate(env * 2.5, -env * 3);
      } else if (id === "dragon") {
        ctx.scale(1 + env * 0.08, 1 - env * 0.05);
        ctx.translate(0, -env * 5);
      } else if (id === "kujira") {
        ctx.rotate(Math.sin(v * Math.PI * 2) * 0.18);
        ctx.translate(0, -env * 6);
      } else if (id === "kintori") {
        ctx.rotate(env * 0.34); // a little bow
        ctx.translate(0, env * 2);
      } else if (id === "mimizuku") {
        ctx.scale(1 - env * 0.35, 1); // head-swivel illusion
        ctx.rotate(Math.sin(v * Math.PI * 2) * 0.12);
      } else if (id === "kurage") {
        ctx.scale(1 + env * 0.22, 1 - env * 0.14);
        ctx.translate(0, -env * 8);
      } else if (id === "minikart") {
        // engine rev: a shiver, then a short hop forward
        ctx.translate(env * 3 + Math.sin(v * Math.PI * 10) * 0.7 * env,
          -env * 2.5);
        ctx.rotate(-env * 0.14);
      } else if (id === "kame") {
        ctx.translate(0, env * 3);
        ctx.scale(1 + env * 0.07, 1 - env * 0.12);
      }
    }
  }
  const idle = speed < 45;
  const flap =
    id === "hiyoko" ? Math.sin(time * (reacting ? 30 : 17)) * 0.55
    : id === "dragon" ? Math.sin(time * 7) * 0.6
    : id === "kintori"
      ? (Math.sin(time * 1.7) > 0.45 || reacting
          ? Math.sin(time * 13) * 0.5 : 0.12) // soars, flaps in bursts
    : id === "kujira" ? Math.sin(phase) * 0.3
    : Math.sin(time * 10) * 0.35;
  const circle = (x: number, y: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const ell = (x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  };
  const eye = (x: number, y: number) => {
    if (pretty && motion.emote) {
      // blissful closed eye for the routine
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(x, y + 0.6, 2.3, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }
    circle(x, y, pretty ? 2.15 : 1.9, "#263238");
    circle(x + 0.7, y - 0.7, pretty ? 0.95 : 0.7, "#ffffff");
    if (pretty) circle(x - 0.8, y + 0.9, 0.45, "rgba(255,255,255,0.85)");
  };
  const cheek = (x: number, y: number) =>
    ell(x, y, pretty ? 3.7 : 3, pretty ? 2.3 : 1.9, 0,
      pretty && motion.emote ? "rgba(255,120,160,0.9)" : "rgba(255,143,171,0.75)");
  const wing = (x: number, y: number, fill: string, s = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5 + flap);
    ell(-5 * s, 0, 7 * s, 3.6 * s, -0.4, fill);
    ctx.restore();
  };

  if (id === "hiyoko") {
    if (idle && !reacting)
      ctx.rotate(Math.max(0, Math.sin(time * 2.3)) ** 3 * 0.5); // pecking
    ell(0, 3, 10.5, 9.5, 0, "#ffd93b");
    ell(3, 6, 6, 5.5, 0, "#fff3c4");
    wing(-3, 2, "#f9a825");
    // star feather on the head
    ctx.fillStyle = "#ffb300";
    star4(ctx, -1, -9 + Math.sin(phase * 2) * 1.6, 5);
    eye(5.5, -1);
    ctx.fillStyle = "#f57c00";
    ctx.beginPath();
    ctx.moveTo(9, 1); ctx.lineTo(14.5, 3); ctx.lineTo(9, 5.4);
    ctx.closePath(); ctx.fill();
    cheek(2, 3.5);
  } else if (id === "yukiusagi") {
    const earFlop = Math.sin(phase - 0.7) * (0.16 + Math.min(0.3, speed * 0.0006));
    for (const ex of [-4, 3]) {
      const tilt = (ex < 0 ? -0.18 : 0.1) - earFlop;
      ell(ex, -11, 3.4, 8.5, tilt, "#f4f8fb");
      ell(ex, -11, 1.7, 6, tilt, "#ffc4d6");
    }
    ell(0, 4, 10, 9, 0, "#f4f8fb");
    circle(-10, 8, 4.4, "#ffffff");
    eye(5, 0);
    circle(9.6, 3.4 + (idle ? Math.sin(time * 16) * 0.5 : 0), 1.7, "#e5638c");
    cheek(2.5, 4.5);
  } else if (id === "koneko") {
    ctx.strokeStyle = "#ffb74d";
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.quadraticCurveTo(
      -16, 6, -15,
      -4 + Math.sin(time * (6 + Math.min(8, speed * 0.02))) *
        (2 + Math.min(3, speed * 0.008)),
    );
    ctx.stroke();
    for (const ex of [-6, 5]) {
      ctx.fillStyle = "#ffb74d";
      ctx.beginPath();
      ctx.moveTo(ex - 4, -4); ctx.lineTo(ex, -12); ctx.lineTo(ex + 4.6, -4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffc4d6";
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, -5.4); ctx.lineTo(ex, -9.6); ctx.lineTo(ex + 2.2, -5.4);
      ctx.closePath(); ctx.fill();
    }
    ell(0, 3, 10.5, 9.5, 0, "#ffb74d");
    ell(3.5, 6.5, 5.5, 5, 0, "#fff3e0");
    ctx.strokeStyle = "#f57c00";
    ctx.lineWidth = 2;
    for (const x of [-4, 0]) {
      ctx.beginPath();
      ctx.moveTo(x, -6.5); ctx.lineTo(x, -3.5);
      ctx.stroke();
    }
    eye(5.5, 0);
    circle(9.8, 3.6, 1.6, "#e5638c");
    cheek(2, 4.5);
    if (idle && !reacting) {
      // batting at nothing, as cats do
      const swipe = Math.max(0, Math.sin(time * 2.8)) ** 2;
      ctx.strokeStyle = "#ffb74d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, 9);
      ctx.quadraticCurveTo(12, 8 - swipe * 7, 14, 3 - swipe * 8);
      ctx.stroke();
      circle(14, 3 - swipe * 8, 3, "#fff3e0");
    }
  } else if (id === "dragon") {
    ctx.strokeStyle = "#26a69a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-16, 10 + Math.sin(phase * 2) * 2.4,
      -15, 2 + Math.sin(time * 7) * 2.6);
    ctx.stroke();
    ctx.fillStyle = "#ffd93b";
    ctx.beginPath();
    ctx.moveTo(-15, -1); ctx.lineTo(-11, 3); ctx.lineTo(-16.5, 5);
    ctx.closePath(); ctx.fill();
    wing(-4, -3, "#80cbc4", 1.25);
    for (const ex of [-5, 4]) {
      ctx.fillStyle = "#fff3c4";
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, -6); ctx.lineTo(ex + 1, -13); ctx.lineTo(ex + 3.6, -6);
      ctx.closePath(); ctx.fill();
    }
    ell(0, 3, 10.5, 9.5, 0, "#26a69a");
    ell(3.5, 6.5, 5.5, 5.4, 0, "#e0f2f1");
    ell(8.5, 3, 4.6, 3.6, 0, "#4db6ac");
    circle(11.5, 2.2, 1.1, "#00695c");
    eye(5, -1.5);
    cheek(1.5, 3);
    if (reacting || (idle && Math.sin(time * 1.4) > 0.86)) {
      // a little breath puff
      const puff = reacting ? hop : 0.6;
      ctx.globalAlpha = 0.5 * puff + 0.15;
      circle(15 + puff * 5, 2, 2.6 + puff * 2.4, "#ffcc80");
      circle(18 + puff * 7, 0.5, 1.8 + puff * 1.6, "#ffe0b2");
      ctx.globalAlpha = 1;
    }
  } else if (id === "kujira") {
    // water spout
    const spout = 0.55 + 0.45 * Math.sin(phase * 0.5) + (reacting ? hop * 0.9 : 0);
    ctx.strokeStyle = "#81d4fa";
    ctx.lineWidth = 2.6;
    for (const dir of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.quadraticCurveTo(
        2 + dir * 6 * spout, -9 - 7 * spout,
        2 + dir * 9 * spout, -9 - 2 * spout + Math.abs(dir) * 2,
      );
      ctx.stroke();
      circle(2 + dir * 9 * spout, -9 - 2 * spout + Math.abs(dir) * 2, 1.5, "#b3e5fc");
    }
    ctx.fillStyle = "#42a5f5";
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.lineTo(-16, -5 + Math.sin(phase * 2) * 3.4);
    ctx.lineTo(-14.5, 4);
    ctx.lineTo(-16.5, 9 + Math.sin(phase * 2 + 0.8) * 2.4);
    ctx.closePath(); ctx.fill();
    ell(0, 3, 12.5, 9, 0, "#42a5f5");
    ell(2, 7.5, 9, 5, 0, "#e3f2fd");
    wing(-1, 8, "#1e88e5", 0.9);
    eye(7, 0.5);
    cheek(3.5, 4.5);
    ctx.fillStyle = "#ffd93b";
    star4(ctx, -6, -3, 3.6);
  } else if (id === "kintori") {
    ctx.fillStyle = "#f09a1d";
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-9, 6);
      ctx.rotate(0.5 + i * 0.35 + Math.sin(phase * 2 + i) * 0.13);
      ell(-6, 0, 7.5, 2.8, 0, i === 1 ? "#ffb300" : "#f09a1d");
      ctx.restore();
    }
    ell(0, 3, 10.5, 9.5, 0, "#ffc93c");
    ell(3, 6, 6, 5.5, 0, "#fff8e1");
    wing(-3, 1, "#f09a1d", 1.15);
    ctx.fillStyle = "#e53935";
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(0, -6 + Math.sin(phase * 2 + i * 0.8) * 1.1);
      ctx.rotate(-0.5 + i * 0.45 + Math.sin(time * 5 + i) * 0.07);
      ell(0, -5, 2.4, 5.5, 0, "#e53935");
      ctx.restore();
    }
    eye(5.5, -1);
    ctx.fillStyle = "#f57c00";
    ctx.beginPath();
    ctx.moveTo(9, 1); ctx.lineTo(15, 3.2); ctx.lineTo(9, 5.6);
    ctx.closePath(); ctx.fill();
    cheek(2, 3.5);
  } else if (id === "mimizuku") {
    // horned owl: slow deep wingbeats, head swivels when idle
    wing(-3, 0, "#6d4c41", 1.3);
    ell(0, 3, 10, 10, 0, "#8d6e63");
    ell(3, 6.5, 5.5, 5.5, 0, "#efebe9");
    for (const ex of [-6, 7]) {
      ctx.fillStyle = "#8d6e63";
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, -5);
      ctx.lineTo(ex + (ex < 0 ? -2 : 3), -13);
      ctx.lineTo(ex + 4, -4.5);
      ctx.closePath(); ctx.fill();
    }
    ell(4, -2, 7, 6.5, 0, "#efebe9");
    eye(6, -3);
    ctx.fillStyle = "#fb8c00";
    ctx.beginPath();
    ctx.moveTo(9.5, 0.5); ctx.lineTo(13.5, 2.5); ctx.lineTo(9.5, 4.5);
    ctx.closePath(); ctx.fill();
    cheek(1, 1.5);
  } else if (id === "kurage") {
    // star jelly: dome pulses, tentacles trail in waves
    const pulse = 1 + Math.sin(time * 3.2) * 0.08;
    ctx.strokeStyle = "rgba(179,157,219,0.85)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const tx = -8 + i * 4;
      ctx.beginPath();
      ctx.moveTo(tx, 6);
      ctx.quadraticCurveTo(
        tx + Math.sin(time * 3 + i * 1.3) * 3.4, 12,
        tx + Math.sin(time * 3 + i * 1.3 + 1) * 4.5, 17,
      );
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(pulse, 2 - pulse > 1.08 ? 0.94 : 1 / pulse);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = "#b39ddb";
    ctx.beginPath();
    ctx.arc(0, 3, 11.5, Math.PI, 0);
    ctx.quadraticCurveTo(6, 8, 0, 6.5);
    ctx.quadraticCurveTo(-6, 8, -11.5, 3);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffd93b";
    star4(ctx, -4, -3, 3.4);
    star4(ctx, 4.5, -5, 2.6);
    ctx.restore();
    eye(5, 1);
    cheek(1, 4);
  } else if (id === "minikart") {
    // the grand prix's smallest kart, flag and all; the
    // wheels turn with the run and the exhaust puffs
    const roll = phase * 2.2;
    if (speed > 60) {
      ctx.fillStyle = "rgba(176,190,197,0.55)";
      for (let i = 0; i < 3; i++) {
        const px = -16 - i * 5 - ((time * 26 + i * 4) % 5);
        circle(px, 7 - i * 1.6, 2 + i * 0.9, "rgba(176,190,197,0.45)");
      }
    }
    // flag pole and checkered flag, waving
    ctx.strokeStyle = "#546e7a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-13.5, -17);
    ctx.stroke();
    const wave = Math.sin(time * (speed > 60 ? 14 : 6)) * 1.6;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#263238" : "#ffffff";
        ctx.fillRect(-13.5 - (i + 1) * 3.1,
          -17 + j * 3.1 + Math.sin(i * 1.2 + time * 8) * wave * 0.35,
          3.1, 3.1);
      }
    // seat back and body
    ctx.fillStyle = "#37474f";
    roundRect(ctx, -13, -11, 6, 13, 2.5);
    ctx.fill();
    ctx.fillStyle = "#e53935";
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.quadraticCurveTo(-14, -3, -6, -3.5);
    ctx.lineTo(6, -2.5);
    ctx.quadraticCurveTo(15, -1.5, 16.5, 3);
    ctx.quadraticCurveTo(16.5, 7, 11, 7.5);
    ctx.lineTo(-9, 7.5);
    ctx.quadraticCurveTo(-14, 7.5, -14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -3.2, 4.5, 10.4); // racing stripe
    ctx.fillStyle = "#ffd93b";
    star4(ctx, 9.5, 2.5, 3.4);
    // steering wheel
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(3.5, -6.5, 3.6, 2.6, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1.5, -3);
    ctx.lineTo(3.5, -6.5);
    ctx.stroke();
    // wheels, spokes turning with the run
    for (const [wx, wr] of [[-9, 5.6], [10.5, 4.8]] as const) {
      circle(wx, 9, wr, "#263238");
      circle(wx, 9, wr * 0.55, "#eceff1");
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        const a = roll + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(wx, 9);
        ctx.lineTo(wx + Math.cos(a) * wr * 0.55,
          9 + Math.sin(a) * wr * 0.55);
        ctx.stroke();
      }
      circle(wx, 9, 1.5, "#e53935");
    }
    eye(13.5, 0.5); // headlight eye on the nose
  } else if (id === "kame") {
    // star turtle: paddles slowly, shell carries a star
    ell(-6, 10, 4.5, 2.6, 0.5 + Math.sin(phase * 2) * 0.3, "#66bb6a");
    ell(7, 10.5, 4.5, 2.6, -0.4 + Math.sin(phase * 2 + 1.5) * 0.3, "#66bb6a");
    ell(0, 3, 12, 9, 0, "#2e7d32");
    ell(-1, 1.5, 9.5, 7, 0, "#43a047");
    ctx.fillStyle = "#ffd93b";
    star4(ctx, -2, 0, 5);
    circle(12.5, 1, 5, "#81c784");
    eye(13.5, -0.5);
    cheek(10.5, 3);
  }
  if (pretty) {
    // finer markings per pet, over the unchanged body:
    // feather layers, belly scales, shell pattern, glow —
    // the same companion, finished properly
    if (id === "hiyoko") {
      ctx.strokeStyle = "rgba(249,168,37,0.8)";
      ctx.lineWidth = 1.4;
      for (const [x, y] of [[-6, 0], [-3, 4], [1, 8]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, 3.2, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    } else if (id === "yukiusagi") {
      ctx.fillStyle = "#ffffff";
      circle(-4, -18.5, 2.2, "#ffffff");
      circle(3, -18.5, 2.2, "#ffffff");
      ctx.strokeStyle = "rgba(127,196,232,0.9)";
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI + time * 0.7;
        ctx.beginPath();
        ctx.moveTo(-7 - Math.cos(a) * 3, -4 - Math.sin(a) * 3);
        ctx.lineTo(-7 + Math.cos(a) * 3, -4 + Math.sin(a) * 3);
        ctx.stroke();
      }
    } else if (id === "koneko") {
      // a bell collar to match the green cat's
      ctx.strokeStyle = "#e53935";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(3, 6.5, 6.4, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      circle(8.6, 11, 2.3, "#ffd93b");
      circle(8.6, 11.8, 0.8, "#8d6e00");
    } else if (id === "dragon") {
      ctx.strokeStyle = "rgba(0,105,92,0.55)";
      ctx.lineWidth = 1.3;
      for (const y of [4, 7.5, 11]) {
        ctx.beginPath();
        ctx.arc(3.5, y - 3, 5.4, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      star4(ctx, -4, -11, 2.4);
    } else if (id === "kujira") {
      ctx.strokeStyle = "rgba(30,136,229,0.5)";
      ctx.lineWidth = 1.3;
      for (const y of [6.5, 9.5]) {
        ctx.beginPath();
        ctx.arc(2, y - 4, 8.6, Math.PI * 0.25, Math.PI * 0.75);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff9c4";
      star4(ctx, 3, -4.5, 2.6);
      star4(ctx, -10, 5, 2);
    } else if (id === "kintori") {
      ctx.strokeStyle = "rgba(240,154,29,0.85)";
      ctx.lineWidth = 1.4;
      for (const [x, y] of [[-6, -1], [-3, 3], [0, 7]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, 3.6, Math.PI * 0.1, Math.PI * 0.8);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff9c4";
      star4(ctx, 7, -7.5, 2.6);
    } else if (id === "mimizuku") {
      ctx.strokeStyle = "rgba(109,76,65,0.65)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(4, -2, 5.6, 5.1, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const [x, y] of [[-5, 5], [-1, 9], [4, 11]] as const) {
        ctx.beginPath();
        ctx.arc(x, y - 2, 2.8, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    } else if (id === "kurage") {
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(time * 3.2);
      circle(0, 0, 6.5, "rgba(225,190,231,0.55)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff9c4";
      star4(ctx, 0, -7, 2.8);
      star4(ctx, -8, 2, 2);
      star4(ctx, 8.5, 2.5, 2.2);
    } else if (id === "minikart") {
      // polished nose shine and a gold star on the seat
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, -1.6);
      ctx.quadraticCurveTo(13, -0.6, 15.2, 2.4);
      ctx.stroke();
      ctx.fillStyle = "#ffd93b";
      star4(ctx, -10, -7.5, 2.6);
    } else if (id === "kame") {
      ctx.strokeStyle = "rgba(27,94,32,0.6)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-1, 1.5, 6.4, 4.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const [x, y] of [[-7, -1], [5, -2], [-4, 6], [4, 6]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // a slow signature sparkle orbit — stars for most,
    // bubbles for the whale and jelly, snow for the rabbit
    const aura: Record<string, [string, string]> = {
      hiyoko: ["star", "#ffd93b"], yukiusagi: ["snow", "#b3e5fc"],
      koneko: ["star", "#ffb74d"], dragon: ["star", "#80cbc4"],
      kujira: ["bubble", "#81d4fa"], kintori: ["star", "#ffe082"],
      mimizuku: ["feather", "#d7ccc8"], kurage: ["bubble", "#ce93d8"],
      kame: ["star", "#a5d6a7"], minikart: ["star", "#ef9a9a"],
    };
    const [shape, color] = aura[id] ?? ["star", "#ffd93b"];
    for (let i = 0; i < 3; i++) {
      const a = time * 1.5 + (i / 3) * Math.PI * 2;
      const sx = Math.cos(a) * 15;
      const sy = Math.sin(a) * 9 - 2 + Math.sin(time * 2.4 + i * 2) * 1.6;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 3 + i * 2.1);
      drawTrailShape(ctx, shape, sx, sy, 2.6, color, a);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

const petUrlCache = new Map<string, string>();
export function petDataUrl(id: string): string {
  let url = petUrlCache.get(id);
  if (!url) {
    const [c, ctx] = makeCanvas(96, 96);
    drawPet(ctx, id, 48, 52, 76, 1, 0.4, { pretty: true });
    url = c.toDataURL();
    petUrlCache.set(id, url);
  }
  return url;
}

// the shapes a trail effect sheds, and their colours
export const EFFECT_SHAPES: Record<string, { shape: string; colors: string[] }> = {
  kirakira: { shape: "star", colors: ["#ffd93b", "#fff3c4", "#ffb300"] },
  sakura: { shape: "petal", colors: ["#f8bbd0", "#ff8fab", "#fce4ec"] },
  yuki: { shape: "snow", colors: ["#b3e5fc", "#ffffff", "#81d4fa"] },
  niji: { shape: "circle", colors: ["#ef5350", "#ffa726", "#ffee58", "#66bb6a", "#42a5f5", "#ab47bc"] },
  honoo: { shape: "flame", colors: ["#ff7043", "#ffa726", "#ffee58"] },
  aurora: { shape: "aurora", colors: ["#69f0ae", "#40c4ff", "#b388ff", "#84ffff"] },
  onpu: { shape: "note", colors: ["#ba68c8", "#f48fb1", "#64b5f6"] },
  crownlight: { shape: "star", colors: ["#ffd93b", "#ce93d8", "#fff3c4", "#e3c565"] },
  awa: { shape: "bubble", colors: ["#b3e5fc", "#e1f5fe", "#81d4fa"] },
  kaminari: { shape: "bolt", colors: ["#ffd93b", "#ffee58", "#ffb300"] },
};

const effectUrlCache = new Map<string, string>();
export function effectDataUrl(id: string): string {
  let url = effectUrlCache.get(id);
  if (!url) {
    const [c, ctx] = makeCanvas(96, 96);
    const def = EFFECT_SHAPES[id];
    if (def) {
      for (let i = 0; i < 9; i++) {
        const x = 14 + i * 8.5;
        const y = 62 - Math.sin(i * 0.85) * 20 - i * 1.5;
        drawTrailShape(ctx, def.shape, x, y, 5.5 - i * 0.32, def.colors[i % def.colors.length] as string, i * 0.7);
      }
    }
    url = c.toDataURL();
    effectUrlCache.set(id, url);
  }
  return url;
}

// one trail particle shape, centred on (x, y)
export function drawTrailShape(
  ctx: CanvasRenderingContext2D, shape: string,
  x: number, y: number, size: number, color: string, rot: number,
) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (shape === "star") {
    star4(ctx, x, y, size * 1.5);
  } else if (shape === "petal") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.25, size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (shape === "snow") {
    ctx.lineWidth = Math.max(1.2, size * 0.34);
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const a = rot + (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * size * 1.3, y - Math.sin(a) * size * 1.3);
      ctx.lineTo(x + Math.cos(a) * size * 1.3, y + Math.sin(a) * size * 1.3);
      ctx.stroke();
    }
  } else if (shape === "flame") {
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.9);
    ctx.quadraticCurveTo(x + size * 1.15, y - size * 0.2, x + size * 0.8, y + size * 0.9);
    ctx.quadraticCurveTo(x, y + size * 1.5, x - size * 0.8, y + size * 0.9);
    ctx.quadraticCurveTo(x - size * 1.15, y - size * 0.2, x, y - size * 1.9);
    ctx.fill();
  } else if (shape === "note") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.3);
    ctx.beginPath();
    ctx.ellipse(-size * 0.4, size * 0.8, size * 0.85, size * 0.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(size * 0.25, -size * 1.5, size * 0.42, size * 2.3);
    ctx.beginPath();
    ctx.moveTo(size * 0.25, -size * 1.5);
    ctx.quadraticCurveTo(size * 1.5, -size * 1.2, size * 1.25, -size * 0.2);
    ctx.quadraticCurveTo(size * 0.9, -size * 0.8, size * 0.25, -size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (shape === "bubble") {
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.arc(x, y, size * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= 0.5;
    ctx.lineWidth = Math.max(1, size * 0.22);
    ctx.beginPath();
    ctx.arc(x, y, size * 1.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(x - size * 0.45, y - size * 0.45, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === "bolt") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.2);
    ctx.beginPath();
    ctx.moveTo(size * 0.5, -size * 1.8);
    ctx.lineTo(-size * 0.9, size * 0.25);
    ctx.lineTo(-size * 0.05, size * 0.25);
    ctx.lineTo(-size * 0.5, size * 1.8);
    ctx.lineTo(size * 0.95, -size * 0.3);
    ctx.lineTo(size * 0.1, -size * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (shape === "aurora") {
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 1.9, size * 0.75, rot * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= 0.55;
  } else {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// One illustrated workshop block: a bevelled, riveted frame with a
// motif for its kind of goods behind a cream medallion carrying
// a drawn icon of the item itself. Logical size 66x66 (the 52px block plus its depth and
// shadow), painted at 3x so it stays crisp on a phone.
function makeBlockSprite(
  kind: BlockEnt["kind"], face: string, done: boolean,
): HTMLCanvasElement {
  const SS = 3, W = 66;
  const [c, ctx] = makeCanvas(W * SS, W * SS);
  ctx.scale(SS, SS);
  ctx.translate(7, 7); // block face at (0,0)..(52,52), depth to the lower right
  const pal = done ? DONE_PALETTE : BLOCK_PALETTES[kind];
  ctx.lineJoin = "round";

  // soft shadow under the floating block
  ctx.fillStyle = "rgba(20,30,50,0.28)";
  ctx.beginPath();
  ctx.ellipse(27, 56, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // extruded side and bottom faces
  ctx.fillStyle = pal.deep;
  ctx.beginPath();
  ctx.moveTo(46, 2); ctx.lineTo(54, 8); ctx.lineTo(54, 50); ctx.lineTo(46, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.moveTo(4, 50); ctx.lineTo(54, 50); ctx.lineTo(48, 56); ctx.lineTo(8, 56);
  ctx.closePath(); ctx.fill();

  // main face: a pointed-arch reliquary — enamel body,
  // gold frame, finial star on the peak
  const archPath = (inset: number) => {
    ctx.beginPath();
    ctx.moveTo(inset, 52 - inset * 0.4);
    ctx.lineTo(inset, 20);
    ctx.quadraticCurveTo(inset, 6, 26, inset - 2);
    ctx.quadraticCurveTo(52 - inset, 6, 52 - inset, 20);
    ctx.lineTo(52 - inset, 52 - inset * 0.4);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, 0, 0, 52);
  grad.addColorStop(0, pal.light);
  grad.addColorStop(0.45, pal.base);
  grad.addColorStop(1, pal.dark);
  ctx.fillStyle = grad;
  archPath(1);
  ctx.fill();
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 2.6;
  archPath(1);
  ctx.stroke();
  ctx.fillStyle = "#e3c565";
  star4(ctx, 26, 1, 5);
  const inner = ctx.createLinearGradient(0, 5, 0, 47);
  inner.addColorStop(0, "rgba(255,255,255,0.3)");
  inner.addColorStop(0.5, "rgba(255,255,255,0.08)");
  inner.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = inner;
  archPath(6);
  ctx.fill();
  ctx.strokeStyle = "rgba(227,197,101,0.75)";
  ctx.lineWidth = 1.4;
  archPath(6);
  ctx.stroke();

  // motif behind the medallion, per kind of goods
  ctx.save();
  archPath(6);
  ctx.clip();
  ctx.fillStyle = pal.accent;
  ctx.strokeStyle = pal.accent;
  if (kind === "upgrade") {
    // little wings either side of the medallion
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(26 + dir * 13, 24);
      ctx.scale(dir, 1);
      ctx.globalAlpha = 0.92;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(7 + i * 1.5, -4 + i * 6, 9 - i * 1.6, 3.4, -0.5 + i * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (kind === "perk") {
    // sprouting leaves in the top corners
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(26 + dir * 15, 13);
      ctx.rotate(dir * 0.7);
      ctx.beginPath();
      ctx.ellipse(0, -5, 4.6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(11, 42, 6, 3.4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(41, 42, 6, 3.4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (kind === "ghost") {
    // a small ghost peeking over the medallion
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(26, 15, 8.5, Math.PI, 0);
    ctx.lineTo(34.5, 24);
    ctx.lineTo(30.5, 20.5); ctx.lineTo(26, 24); ctx.lineTo(21.5, 20.5);
    ctx.lineTo(17.5, 24);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.deep;
    ctx.beginPath();
    ctx.arc(22.8, 14.5, 1.5, 0, Math.PI * 2);
    ctx.arc(29.2, 14.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.accent;
  } else if (kind === "ghostspeed") {
    // speed chevrons sweeping east
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = 0.9;
    for (const ox of [-13, 0, 13]) {
      ctx.beginPath();
      ctx.moveTo(26 + ox - 5, 12);
      ctx.lineTo(26 + ox + 4, 20);
      ctx.lineTo(26 + ox - 5, 28);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (kind === "unit") {
    // coins in the corners
    for (const [cx, cy] of [[12, 12], [40, 12], [12, 41], [40, 41]] as [number, number][]) {
      ctx.fillStyle = "#ffd93b";
      ctx.beginPath();
      ctx.arc(cx, cy, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f9a825";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#f9a825";
      star4(ctx, cx, cy, 2.8);
    }
    ctx.fillStyle = pal.accent;
  } else {
    // rebirth: stars and a crescent
    ctx.fillStyle = "#ffd93b";
    star4(ctx, 12, 12, 5);
    star4(ctx, 41, 14, 4);
    star4(ctx, 13, 41, 4);
    star4(ctx, 40, 40, 5.4);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(26, 11, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.base;
    ctx.beginPath();
    ctx.arc(28.6, 9.4, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // medallion with the item's icon
  const med = ctx.createRadialGradient(21, 20, 3, 26, 27, 19);
  med.addColorStop(0, "#ffffff");
  med.addColorStop(0.7, "#fff8e1");
  med.addColorStop(1, "#ffe0b2");
  ctx.fillStyle = med;
  ctx.beginPath();
  ctx.arc(26, 27, 16.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(26, 27, 13.8, 0, Math.PI * 2);
  ctx.stroke();
  drawIcon(ctx, face, 26, 27.5, 27, pal.deep, pal.base);

  // corner rivets
  for (const [rx, ry] of [[8, 8], [44, 8], [8, 44], [44, 44]] as [number, number][]) {
    ctx.fillStyle = pal.deep;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.arc(rx - 0.8, ry - 0.8, 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  // gloss sweep and sparkles
  ctx.fillStyle = "rgba(255,255,255,0.30)";
  ctx.beginPath();
  ctx.ellipse(19, 9, 15, 5.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  if (!done) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    star4(ctx, 45, 6, 4.2);
    ctx.globalAlpha = 0.7;
    star4(ctx, 7, 20, 3);
    ctx.globalAlpha = 1;
  } else {
    // learned: a small check badge
    ctx.fillStyle = "#43a047";
    ctx.beginPath();
    ctx.arc(45, 45, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(41.4, 45.2);
    ctx.lineTo(44, 47.8);
    ctx.lineTo(49, 42.2);
    ctx.stroke();
  }
  return c;
}

// the shadow fox wears the player's skin: same species ears and
// tail, same colours and scarf, washed in ghostly cyan. Both
// facings, painted once per skin and cached.
function makeGhostSprites(skin: SkinDef): HTMLCanvasElement[] {
  return [1, -1].map((facing) => {
    const SS = 3;
    const [c, ctx] = makeCanvas(72 * SS, 80 * SS);
    ctx.scale(SS, SS);
    ctx.translate(36, 42);
    ctx.scale(facing, 1);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = hexA(skin.outline, 0.65);
    ctx.lineWidth = 2;
    const fillStroke = (fill: string) => {
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    // tail, by species
    if (skin.ear === "rabbit") {
      ctx.beginPath();
      ctx.arc(-14, 10, 7.5, 0, Math.PI * 2);
      fillStroke(skin.cream);
    } else if (skin.ear === "panda") {
      ctx.beginPath();
      ctx.arc(-13, 12, 6, 0, Math.PI * 2);
      fillStroke(skin.dark);
    } else if (skin.ear === "cat") {
      ctx.strokeStyle = skin.body;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.quadraticCurveTo(-24, 8, -26, -6);
      ctx.stroke();
      ctx.strokeStyle = hexA(skin.outline, 0.65);
      ctx.lineWidth = 2;
    } else {
      ctx.save();
      ctx.translate(-13, 9);
      ctx.rotate(0.65);
      ctx.beginPath();
      ctx.ellipse(-10, 0, 16, 8, 0, 0, Math.PI * 2);
      fillStroke(skin.body);
      ctx.fillStyle = skin.cream;
      ctx.beginPath();
      ctx.ellipse(-20, 0, 7.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // ears, by species
    if (skin.ear === "rabbit") {
      for (const ex of [-6, 5]) {
        ctx.save();
        ctx.translate(ex, -18);
        ctx.rotate(ex < 0 ? -0.22 : 0.12);
        ctx.beginPath();
        ctx.ellipse(0, -11, 5, 14, 0, 0, Math.PI * 2);
        fillStroke(skin.body);
        ctx.fillStyle = skin.cheek;
        ctx.beginPath();
        ctx.ellipse(0, -11, 2.4, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (skin.ear === "panda" || skin.ear === "tanuki") {
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.arc(ex, -19, 7, 0, Math.PI * 2);
        fillStroke(skin.ear === "panda" ? skin.dark : skin.body);
      }
    } else if (skin.ear === "deer") {
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 3.4;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 7, -20);
        ctx.quadraticCurveTo(dir * 13, -28, dir * 14, -36);
        ctx.moveTo(dir * 10.5, -26);
        ctx.lineTo(dir * 16, -30);
        ctx.stroke();
      }
      ctx.strokeStyle = hexA(skin.outline, 0.65);
      ctx.lineWidth = 2;
    } else if (skin.ear === "penguin") {
      ctx.fillStyle = "#ffd93b";
      star4(ctx, 1, -25, 5);
    } else {
      for (const ex of [-8, 7]) {
        ctx.beginPath();
        ctx.moveTo(ex - 6.5, -15);
        ctx.lineTo(ex - 1, -30);
        ctx.lineTo(ex + 7.5, -14);
        ctx.closePath();
        fillStroke(skin.body);
        ctx.fillStyle = skin.ear === "cat" ? skin.cheek : skin.dark;
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, -18);
        ctx.lineTo(ex - 0.6, -26.5);
        ctx.lineTo(ex + 3.6, -17.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    // body and head
    ctx.beginPath();
    ctx.ellipse(0, 5, 15.5, 14.5, 0, 0, Math.PI * 2);
    fillStroke(skin.body);
    ctx.fillStyle = skin.cream;
    ctx.beginPath();
    ctx.ellipse(4.5, 8.5, 8.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -9, 14.8, 0, Math.PI * 2);
    fillStroke(skin.body);
    if (skin.ear === "panda") {
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.ellipse(7, -12, 5, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = skin.cream;
    ctx.beginPath();
    ctx.ellipse(9.5, -3.5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // scarf in the skin's accent colour
    ctx.fillStyle = skin.accent;
    roundRect(ctx, -10, -13, 22, 8.5, 4.2);
    ctx.fill();
    ctx.stroke();
    // wavy ghost hem
    ctx.beginPath();
    ctx.moveTo(-13, 16);
    for (let i = 0; i < 4; i++)
      ctx.quadraticCurveTo(-9 + i * 7, 23, -5 + i * 7, 16);
    ctx.lineTo(13, 8);
    ctx.lineTo(-13, 8);
    ctx.closePath();
    ctx.fillStyle = skin.body;
    ctx.fill();
    // face
    ctx.fillStyle = skin.ear === "panda" ? "#ffffff" : "#263238";
    ctx.beginPath();
    ctx.ellipse(6.5, -12, 2.7, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (skin.ear === "panda") {
      ctx.fillStyle = "#263238";
      ctx.beginPath();
      ctx.arc(7.2, -12, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(7.4, -13.4, 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.ear === "rabbit" ? "#e5638c" : skin.ear === "penguin" || skin.ear === "owl" ? "#fb8c00" : "#263238";
    ctx.beginPath();
    ctx.ellipse(16.2, -6, 2.7, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = skin.cheek;
    ctx.beginPath();
    ctx.ellipse(2, -4.5, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (skin.id === "yorugitsune" || skin.id === "hoshipanda" || skin.id === "kingitsune") {
      ctx.fillStyle = "#ffd93b";
      star4(ctx, -8, -19, 4.6);
    }
    // ghostly cyan wash over the whole silhouette
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(110,220,255,0.38)";
    ctx.fillRect(-36, -42, 72, 80);
    ctx.globalCompositeOperation = "source-over";
    return c;
  });
}



function makeGlowSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(160, 160);
  const g = ctx.createRadialGradient(80, 80, 8, 80, 80, 80);
  g.addColorStop(0, "rgba(255,224,130,0.55)");
  g.addColorStop(0.55, "rgba(255,213,79,0.25)");
  g.addColorStop(1, "rgba(255,213,79,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 160, 160);
  return c;
}

