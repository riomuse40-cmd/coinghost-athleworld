// 設定を壊れた・巨大な・古いセーブ値でも開ける形に
// 閉じる判定 (2026-12-31)。
//
//   bun sim/main-settings-malformed-save-2026-12-31-sim.ts
//
// 設定画面が読む値は normalizeSave を通ったセーブと
// スロット要約だけなので、ここでは出荷コードの
// normalizeSave / 表示整形へ、巨大数値・負数・
// NaN/Infinity相当・文字列化した数値・欠けた項目・
// 古い形式・想定外の型を幅広く入れ、(1) 例外が出ない
// (2) 非有限数がどこにも残らない (3) 階リストが整数
// だけ (4) 設定欄（画質・音量・技OFF・祭壇・保存時刻）
// が使える値になる (5) 文字列化した数値は値を失わない
// ことを固定する。区画ガードの名前付き受け皿は出荷
// ソースで直接assertする。実画面の開閉は evidence の
// 撮影で判定する。ユーザーの実セーブは触らない。
import { readFileSync } from "node:fs";
import {
  normalizeSave, fmtShort, fmtCoinsExp, fmtLog10, altarCostLog,
} from "../client/src/game.ts";

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  if (cond) { pass++; console.log("PASS", name, detail); }
  else { fail++; console.log("FAIL", name, detail); }
};

const bads: unknown[] = [
  undefined, null, NaN, Infinity, -Infinity, -1, -1e308, 1e308,
  1e9, 0.5, "123", "abc", "", true, false, {}, [], [1, 2],
  { x: 1 }, "1e999", 9007199254740993,
];
const keys = [
  "v", "coins", "coinExp", "x", "upgrades", "perks", "unit",
  "ghosts", "ghostSpeed", "cleared", "seals", "crown",
  "hiddenFound", "discovered", "priceSeen", "best",
  "playerName", "rebirths", "shards", "totalShards",
  "rebirthPerks", "lifeEarned", "stats", "muted", "volume",
  "glideAuto", "techOff", "skin", "ownedSkins", "pet",
  "ownedPets", "effect", "ownedEffects", "hat", "ownedHats",
  "outfit", "ownedOutfits", "ownedEmotes", "equippedEmote",
  "emoteSlots", "shopUnlockedEver", "rebirthUnlockedEver",
  "duelFoundEver", "altarLv", "altarDonated", "summitClears",
  "weapon", "weapon2", "ownedWeapons", "weaponLv", "hpLv",
  "bootsLv", "featherLv", "pvpKills", "pvpDeaths", "caches",
  "starShards", "exploreRewards", "raceKart", "ownedRaceKarts",
  "quality", "kartQuality", "savedAt", "recordGen",
  "ghostRate", "ghostRateLog10", "gambleItems", "gambleLv",
  "gambleJackpotLog", "gambleSpins", "gambleWonLog",
  "gambleDuelPity", "playGear", "ownedPlayGear", "playBest",
  "playEarned", "playRating", "defenseUpgrades",
];

const nonFinitePaths = (obj: unknown, path = "", depth = 0): string[] => {
  if (depth > 5 || obj === null || obj === undefined) return [];
  if (typeof obj === "number")
    return Number.isFinite(obj) ? [] : [path];
  if (Array.isArray(obj))
    return obj.flatMap((v, i) => nonFinitePaths(v, `${path}[${i}]`, depth + 1));
  if (typeof obj === "object")
    return Object.entries(obj).flatMap(([k, v]) =>
      nonFinitePaths(v, path ? `${path}.${k}` : k, depth + 1));
  return [];
};
const stageListOk = (list: unknown, max: number) =>
  Array.isArray(list) && list.every((id) =>
    Number.isInteger(id) && (id as number) >= 1 && (id as number) <= max);
const settingsFieldsOk = (s: ReturnType<typeof normalizeSave>) =>
  ["auto", "light", "performance", "normal", "pretty"].includes(s.quality) &&
  ["follow", "light", "normal", "high", "max4k"].includes(s.kartQuality) &&
  Number.isFinite(s.volume) && s.volume >= 0 && s.volume <= 1 &&
  typeof s.muted === "boolean" && typeof s.glideAuto === "boolean" &&
  s.techOff.every((id) =>
    ["double", "triple", "dash", "rope"].includes(id)) &&
  Number.isFinite(s.altarLv) && s.altarLv >= 0 &&
  Number.isFinite(s.savedAt) && s.savedAt >= 0 &&
  Number.isFinite(s.coins) && s.coins >= 0 &&
  Number.isFinite(s.coinExp) && s.coinExp >= 0 && s.coinExp <= 1_000_010 &&
  stageListOk(s.discovered, 8) && stageListOk(s.priceSeen, 8) &&
  stageListOk(s.cleared, 7);

// ---- 全キー × 壊れた値 × 形式 ----
let cases = 0, throws = 0, leaks = 0, fieldBad = 0;
const versions: unknown[] = [32, 1, 6, 10, 15, 22, 27, 31, "32", null, NaN, -3, 999];
for (const v of versions)
  for (const k of keys)
    for (const b of bads) {
      cases++;
      try {
        const s = normalizeSave({ v, [k]: b });
        if (nonFinitePaths(s).length) leaks++;
        if (!settingsFieldsOk(s)) fieldBad++;
      } catch { throws++; }
    }
ok("全キー×壊れた値×形式で例外なし", throws === 0,
  `cases=${cases} throws=${throws}`);
ok("非有限数がセーブのどこにも残らない", leaks === 0, `leaks=${leaks}`);
ok("設定欄が常に使える値になる", fieldBad === 0, `bad=${fieldBad}`);

// ---- 入れ子の壊れた値 ----
let nestedThrows = 0, nestedLeaks = 0;
for (const b of bads) {
  for (const raw of [
    { v: 32, upgrades: { double: b, dash: b }, perks: { moonseal: b, wallclaw: b },
      unit: { "1": b, x: b, "1.5": b }, ghosts: { "1": b },
      weaponLv: { pachinko: b }, stats: { earned: b, clears: b },
      best: { "1": { time: b, rec: b }, x: { time: 10, rec: [[1, 2]] } },
      rebirthPerks: { kokuin: b }, gambleLv: { payout: b } },
    { v: 1, upgrades: { jump: b, double: b, dash: b }, perks: { speed: b } },
    { v: 32, discovered: ["3", {}, null, "abc", 3.5, -1, 99],
      priceSeen: ["2", {}], cleared: ["1", {}, 1.5] },
  ]) {
    try {
      const s = normalizeSave(raw);
      if (nonFinitePaths(s).length || !settingsFieldsOk(s)) nestedLeaks++;
    } catch { nestedThrows++; }
  }
}
ok("入れ子の壊れた値でも例外・漏れなし",
  nestedThrows === 0 && nestedLeaks === 0,
  `throws=${nestedThrows} leaks=${nestedLeaks}`);

// ---- 文字列化した数値は値を失わない ----
const strSave = normalizeSave({
  v: "32", coins: "123456789", coinExp: "0", volume: "0.5",
  altarLv: "999", rebirths: "12", quality: "normal",
  upgrades: { double: "1", dash: "1" }, unit: { "1": "7" },
  best: { "1": { time: "42.5", rec: [["1", "2", "1"]] } },
  techOff: ["double"], savedAt: "1767225600000",
});
ok("文字列化したコイン・音量・祭壇・転生が残る",
  strSave.coins === 123456789 && strSave.volume === 0.5 &&
  strSave.altarLv === 999 && strSave.rebirths === 12,
  `coins=${strSave.coins} volume=${strSave.volume} altar=${strSave.altarLv}`);
ok("文字列化した技・刻印・記録・保存時刻が残る",
  strSave.upgrades.double === 1 && strSave.unit["1"] === 7 &&
  strSave.best["1"]?.time === 42.5 && strSave.savedAt === 1767225600000 &&
  strSave.techOff.includes("double"));

// ---- 巨大数値の表示が画面を埋めない ----
const huge = normalizeSave({
  v: 32, coins: 9.876e299, coinExp: 114240, altarLv: 123456,
  altarDonated: 1e308, rebirths: 98765, shards: 1e250,
  rebirthUnlockedEver: true, cleared: [1, 2, 3, 4, 5, 6],
});
ok("巨大数値セーブが正規化できる",
  huge.coinExp > 100000 && huge.altarLv === 123456,
  `coinExp=${huge.coinExp} purse=${fmtCoinsExp(huge.coins, huge.coinExp)}`);
ok("壊れたスロット要約の表示が短い",
  fmtCoinsExp(1, 1e308).length <= 24 &&
  fmtCoinsExp(Infinity, Infinity).length <= 24 &&
  fmtLog10(1e308).length <= 24 && fmtShort(1e308).length <= 24,
  `${fmtCoinsExp(1, 1e308)} / ${fmtLog10(1e308)}`);
ok("祭壇の値段logが有限",
  Number.isFinite(altarCostLog(Infinity)) &&
  Number.isFinite(altarCostLog(NaN)) &&
  Number.isFinite(altarCostLog(1e308)));

// ---- 設定操作の往復（画質・音量・技OFF・消音） ----
const roundTrip = normalizeSave(JSON.parse(JSON.stringify({
  ...huge, quality: "performance", kartQuality: "max4k",
  volume: 0.35, muted: true, techOff: ["double", "rope"],
  glideAuto: false,
})));
ok("画質・カート画質・音量・消音・技OFFが往復で保持",
  roundTrip.quality === "performance" &&
  roundTrip.kartQuality === "max4k" && roundTrip.volume === 0.35 &&
  roundTrip.muted && !roundTrip.glideAuto &&
  roundTrip.techOff.join(",") === "double,rope");

// ---- 区画ガードの受け皿（出荷ソース） ----
const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const actions = readFileSync(
  new URL("../server/src/actions.ts", import.meta.url), "utf8");
const sectionNames = [
  "チートコード", "操作する端末", "セーブスロット", "引き継ぎコード",
  "アカウント", "能力ON/OFF", "星屑の祭壇", "画質",
  "効果音と自動保存", "フィードバック",
];
const checkSource = (src: string) => ({
  namedFallbacks: sectionNames.every((n) =>
    src.includes(`settingsSectionFallback("${n}")`)),
  noSilentSection: !src.includes("</>), () => null)}"),
  altarBounded: src.includes("fmtShort(hud?.altarLv ?? 0)"),
  slotRebirthsBounded: src.includes("fmtShort(info.rebirths)"),
});
const r = checkSource(app);
ok("設定全区画に名前付き受け皿", r.namedFallbacks);
ok("静かに消える区画がない", r.noSilentSection);
ok("祭壇段階・スロット転生回数が省略表示",
  r.altarBounded && r.slotRebirthsBounded);
ok("スロット要約の指数・負数がサーバーで丸められる",
  actions.includes("Math.min(1_000_000, Math.max(0, num(save, \"coinExp\")))"));

// ---- 壊した入力で赤になる ----
ok("壊した入力: 受け皿を消すと赤",
  !checkSource(app.replace(
    'settingsSectionFallback("画質")', "null")).namedFallbacks);
ok("壊した入力: 静かな区画に戻すと赤",
  !checkSource(`${app}\n</>), () => null)}`).noSilentSection);
const brokenSave = { discovered: [1, "11", NaN], priceSeen: [1, "2"],
  cleared: ["1"] } as unknown as ReturnType<typeof normalizeSave>;
ok("壊した入力: 旧来の階リスト漏れは赤",
  !stageListOk(brokenSave.discovered, 8) &&
  !stageListOk(brokenSave.cleared, 7));
ok("壊した入力: 非有限数の残留は赤",
  nonFinitePaths({ savedAt: NaN }).length === 1);

console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);
