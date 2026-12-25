// 同じ名前のキャラクターの区別
// (packet main-fox-names-2026-12-25, SPEC-2026-12-24.2):
// every selectable / owned / racing / duelling character
// (SKINS + PETS except the empty slot, plus the duel CPU
// roster, whose names are the skin names) carries a
// distinct display name built as plain descriptor +
// animal name in hiragana only — no alphabet, no coined
// words, no demonstratives. Character ids, prices, stats
// and the save shape are pinned to the pre-rename values,
// and an old save's ownership and equipment survive a
// round-trip untouched.
//
//   bun sim/main-fox-names-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish } from "./main-slice-harness.ts";

const gameSrc = readFileSync("client/src/game.ts", "utf8");

// ---------- catalogue: skins + pets ----------
const chars = [
  ...G.SKINS.map((s: any) => ({ kind: "skin", ...s })),
  ...G.PETS.filter((p: any) => p.id !== "none")
    .map((p: any) => ({ kind: "pet", ...p })),
];
const counts = new Map<string, number>();
for (const c of chars) counts.set(c.name, (counts.get(c.name) ?? 0) + 1);
const dupNames = [...counts.entries()].filter(([, n]) => n > 1);
const dupEntries = dupNames.reduce((a, [, n]) => a + n, 0);
check("キャラクター表示名の重複は0件",
  dupNames.length === 0,
  `対象${chars.length}体（スキン${G.SKINS.length}・ペット${chars.length - G.SKINS.length}）` +
  ` 重複名${dupNames.length}件・重複している体数${dupEntries}体` +
  (dupNames.length
    ? ` [${dupNames.map(([n, c]) => `${n}x${c}`).join(" ")}]` : ""));

// ---------- name shape: plain descriptor + animal ----------
const ANIMALS = ["れっさーぱんだ", "しまうま", "ふらみんご", "ぺんぎん",
  "ふくろう", "おおかみ", "はやぶさ", "きつね", "うさぎ", "ぱんだ",
  "たぬき", "きりん", "こねこ", "こじか", "こうもり", "みみずく",
  "ぎつね", // あかぎつね・しろぎつねの連濁形
  "ひよこ", "くじら", "くらげ", "ほたる", "こあら", "いるか",
  "ねこ", "りす", "しか", "くま", "ぞう", "さめ", "うま", "かめ",
  "かば", "りゅう", "とり", "かーと"];
// plain colour / pattern / kind words only
const PREFIXES = new Set(["", "あか", "しろ", "みどり", "さくら",
  "よるの", "ほしの", "くろ", "きんいろ", "はやい", "きいろ",
  "ゆうやけ", "おおきな", "みけ", "しま", "そらいろ", "ちゃいろ",
  "ぎんいろ", "ほのお", "ほしもよう", "ゆき", "ちいさい",
  "ほしぞら", "かげの", "かがみもち"]);
const shapeOf = (name: string) => {
  const animal = ANIMALS.find((a) => name.endsWith(a));
  return animal
    ? { animal, prefix: name.slice(0, name.length - animal.length) }
    : null;
};
const badShape = chars.filter((c: any) => {
  const s = shapeOf(c.name);
  return !s || !PREFIXES.has(s.prefix) ||
    !/^[ぁ-んー]+$/.test(c.name);
});
check("表示名は普通の言葉＋動物の名前（英字・造語・指示語なし）",
  badShape.length === 0,
  badShape.map((c: any) => `${c.id}:${c.name}`).join("、") ||
  chars.map((c: any) => c.name).join("・"));

// ---------- duel CPU roster: distinct, name = skin name ----------
const roster = [...gameSrc.matchAll(
  /\["([^"]+)",\s*"([a-z]+)",\s*"([a-z-]+)",\s*"([a-z-]+)"\]/g)]
  .filter((m) => G.WEAPONS.some((w: any) => w.id === m[3]))
  .map((m) => ({ name: m[1] as string, skin: m[2] as string }));
const rosterDup = roster.length -
  new Set(roster.map((r) => r.name)).size;
const rosterSkinDup = roster.length -
  new Set(roster.map((r) => r.skin)).size;
const rosterMismatch = roster.filter(
  (r) => G.skinById(r.skin).name !== r.name);
check("決闘の機械相手12体の名前は重ならず姿の名前と一致",
  roster.length === 12 && rosterDup === 0 &&
  rosterSkinDup === 0 && rosterMismatch.length === 0,
  `相手${roster.length}体 名前の重複${rosterDup}件 姿の重複${rosterSkinDup}件 ` +
  `不一致${rosterMismatch.map((r) => `${r.name}:${r.skin}`).join("、") || "なし"} ` +
  `[${roster.map((r) => r.name).join("・")}]`);

// ---------- ids, prices, stats pinned to pre-rename ----------
const EXPECTED_ID_PRICE = [
  "akagitsune:0", "yukigistune:1500", "midorineko:1800",
  "sakurausagi:7500", "yorugitsune:36000", "hoshipanda:180000",
  "kuroneko:3000000", "kingitsune:15000000", "tanuki:12000",
  "risu:60000", "shika:90000", "pengin:450000", "fukurou:900000",
  "ookami:2000000", "racerfox:48000", "kuma:120000",
  "hayabusa:250000", "kirin:600000", "zou:900000", "same:1800000",
  "uma:4000000", "gigagame:50000000", "mikeneko:25000",
  "yukiusagi:40000", "shimarisu:55000", "akapannda:80000",
  "koara:110000", "aozorapengin:150000", "sakurashika:220000",
  "furamingo:340000", "iruka:520000", "shimauma:780000",
  "kaba:1200000", "yukifukurou:1800000", "kuroookami:2600000",
  "honoogitsune:3800000", "tsukigitsune:5500000",
  "yuuyakekirin:8000000", "midorigame:65000", "hoshiusagi:950000",
  "hiyoko:2500", "yukiusagi:9000", "koneko:40000",
  "dragon:240000", "kujira:4000000", "kintori:12000000",
  "mimizuku:60000", "kurage:800000", "kame:1500000",
  "minikart:75000", "hotaru:180000", "kageko:2800000",
  "seiyakoji:7700000", "kabocha-koumori:7700000",
  "kagamimochi-usagi:7700000", "sakura-koneko:7700000",
  "seiza-ryu:240000000",
];
const actualIdPrice = chars.map((c: any) => `${c.id}:${c.price}`);
check("キャラクターIDと価格は名前変更前と一致",
  JSON.stringify(actualIdPrice) === JSON.stringify(EXPECTED_ID_PRICE),
  `${actualIdPrice.length}体分を照合`);
const skinStats = G.SKINS.reduce((a: number[], s: any) =>
  [a[0]! + s.stats.speed, a[1]! + s.stats.jump, a[2]! + s.stats.coin,
   a[3]! + s.duel.hp, a[4]! + s.duel.atk, a[5]! + s.duel.def],
  [0, 0, 0, 0, 0, 0]);
const petStats = G.PETS.reduce((a: number[], p: any) =>
  [a[0]! + p.stats.speed, a[1]! + p.stats.jump, a[2]! + p.stats.coin],
  [0, 0, 0]);
const raceSum = G.SKINS.reduce((a: number, s: any) => {
  const r = G.raceStatsOf(s);
  return a + r.topSpeed + r.accel + r.handling + r.weight +
    r.dirt + r.glide;
}, 0);
check("性能（通常・決闘・カート・ペット）は名前変更前と一致",
  JSON.stringify(skinStats) === "[222,141,158,787,335,204]" &&
  JSON.stringify(petStats) === "[65,41,106]" &&
  Math.abs(raceSum - 251.9729) < 0.0001,
  `スキン合計${skinStats.join("/")} ペット合計${petStats.join("/")} ` +
  `カート合計${raceSum.toFixed(4)}`);

// ---------- old save: ownership + equipment survive ----------
{
  const save = G.defaultSave();
  save.ownedSkins = G.SKINS.map((s: any) => s.id);
  save.ownedPets = G.PETS.map((p: any) => p.id);
  save.skin = "tsukigitsune";
  save.pet = "kageko";
  save.best = { "1": { time: 42.5 } };
  const restored = G.normalizeSave(
    JSON.parse(JSON.stringify(save)));
  check("既存セーブの所持と装備と記録がそのまま引き継がれる",
    restored.ownedSkins.length === G.SKINS.length &&
    restored.ownedPets.length === G.PETS.length &&
    G.SKINS.every((s: any) => restored.ownedSkins.includes(s.id)) &&
    G.PETS.every((p: any) => restored.ownedPets.includes(p.id)) &&
    restored.skin === "tsukigitsune" &&
    restored.pet === "kageko" &&
    restored.best["1"].time === 42.5,
    `所持スキン${restored.ownedSkins.length}/${G.SKINS.length} ` +
    `所持ペット${restored.ownedPets.length}/${G.PETS.length} ` +
    `装備${restored.skin}/${restored.pet} 記録${restored.best["1"].time}秒`);
  check("装備中の名前は新しい区別名で出る",
    G.skinById(restored.skin).name === "ぎんいろきつね" &&
    G.petById(restored.pet).name === "かげのきつね",
    `${G.skinById(restored.skin).name} / ${G.petById(restored.pet).name}`);
}
finish();
