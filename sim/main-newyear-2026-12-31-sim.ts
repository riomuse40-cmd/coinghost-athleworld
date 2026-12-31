// 新年の期間限定品の準備 (2026-12-31 user: 新年の
// スキンなどをもうすぐ準備、名前は飾らず普通に「新年」、
// 目玉商品として目立たせて買いやすく、グラフィックと
// モーション重視、SPEC-2026-12-24.3)。
// 品ぞろえ: スキン「新年のうさぎ」・帽子「新年の鏡餅の
// 帽子」を新しく加え、既存の晴れ着・弓・ペットは名前を
// 「新年」へそろえた。販売窓は12月31日から1月7日まで
// (大晦日から並ぶ)。価格は固定で所持金では上がらず、
// 性能は既存の期間限定帯の中。期間外は未所持品が並ばず
// 買えず、所持品は一年中使える。
// 壊した入力 (期間外購入・1枚不足) が赤になる判定を含む。
//
//   bun sim/main-newyear-2026-12-31-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression }
  from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");

// ---- 名前と販売窓 ----
check("季節名は飾らず「新年」と書く",
  G.SEASON_LABEL.newyear === "新年の期間限定" &&
  G.SEASON_BADGE.newyear === "新年限定" &&
  !game.includes("新春") && !app.includes("新春"), "");
check("販売窓は12月31日から1月7日まで",
  G.seasonOf(new Date(2026, 11, 30)) === null &&
  G.seasonOf(new Date(2026, 11, 31)) === "newyear" &&
  G.seasonOf(new Date(2027, 0, 1)) === "newyear" &&
  G.seasonOf(new Date(2027, 0, 7)) === "newyear" &&
  G.seasonOf(new Date(2027, 0, 8)) === null, "");
{
  const w = G.seasonWindow(new Date(2026, 11, 31));
  check("12月31日の残り期間は1月7日まであと8日",
    w?.endMonth === 1 && w?.endDay === 7 && w?.daysLeft === 8,
    JSON.stringify(w));
}

// ---- 品ぞろえ ----
const skin = G.SKINS.find((d: any) => d.id === "akashirousagi");
const hat = G.HATS.find((d: any) => d.id === "shinnen-mochi");
const outfit = G.OUTFITS.find((d: any) => d.id === "hatsuhinode-haregi");
const pet = G.PETS.find((d: any) => d.id === "kagamimochi-usagi");
const weapon = G.WEAPONS.find((d: any) => d.id === "hamaya-yumi");
check("新年品5種がそろう (スキン・帽子・服装・ペット・武器)",
  [skin, hat, outfit, pet, weapon].every(
    (d: any) => d && d.season === "newyear"),
  [skin, hat, outfit, pet, weapon]
    .map((d: any) => `${d?.name}:${d?.price}`).join(" "));
check("品名に「新年」が入る (キャラ名は動物名)",
  hat.name.includes("新年") && outfit.name.includes("新年") &&
  weapon.name.includes("新年") && skin.desc.includes("新年") &&
  pet.desc.includes("新年"), `${skin.name} ${hat.name} ${outfit.name}`);
check("価格は期間限定帯の固定価格",
  skin.price === 9800000 && hat.price === 6600000 &&
  outfit.price === 8800000 && pet.price === 7700000 &&
  weapon.price === 25000000, "");
check("性能は既存帯の中 (跳躍上限8%を超えない単品)",
  [skin, hat, outfit, pet].every((d: any) => d.stats.jump <= 5) &&
  skin.stats.speed <= 7 && skin.stats.coin <= 18,
  JSON.stringify(skin.stats));

// ---- 店頭の目玉表示 ----
check("ショップに「新年限定の目玉」バナーと棚への入口がある",
  app.includes("新年限定の目玉") &&
  app.includes('["skin", "キャラ"]') &&
  app.includes("の目玉を見る"), "");
check("スキンの棚は期間限定を先頭に並べ、期間外は隠す",
  app.includes("seasonalVisible(skin, new Date()") &&
  app.includes("Number(!!b.season) - Number(!!a.season)"), "");

// ---- 購入: 時計固定、既存セーブは触らない ----
const RealDate = Date;
let fakeNow: number | null = null;
class FakeDate extends RealDate {
  constructor(...a: any[]) {
    super(...(a.length ? a : [fakeNow ?? RealDate.now()]));
  }
  static now() { return fakeNow ?? RealDate.now(); }
}
(globalThis as any).Date = FakeDate;
function freshGame(coins: number) {
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = coins;
  g.save.coinExp = 0;
  return g;
}
fakeNow = new RealDate(2026, 11, 31, 12).getTime();
{
  const g = freshGame(skin.price - 1);
  const poor = g.buySkin(skin.id);
  check("期間内・1枚不足ではスキンを買えず支払0",
    !poor && g.purse() === skin.price - 1 &&
    !g.save.ownedSkins.includes(skin.id),
    `価格${skin.price} 所持金${g.purse()}`);
  g.save.coins = 100000000;
  const before = g.purse();
  const okSkin = g.buySkin(skin.id);
  const okHat = g.buyHat(hat.id);
  check("期間内は表示価格ちょうどで買えて装備される",
    okSkin && okHat && g.save.skin === skin.id &&
    g.save.hat === hat.id &&
    before - g.purse() === skin.price + hat.price,
    `支払${before - g.purse()} 期待${skin.price + hat.price}`);
}
fakeNow = new RealDate(2027, 0, 8, 12).getTime();
{
  const g = freshGame(100000000);
  const before = g.purse();
  const okSkin = g.buySkin(skin.id);
  const okHat = g.buyHat(hat.id);
  check("壊した入力: 期間外は未所持の新年品を買えず支払0",
    !okSkin && !okHat && g.purse() === before &&
    !g.save.ownedSkins.includes(skin.id),
    `skin=${okSkin} hat=${okHat} purse=${g.purse()}`);
  g.save.ownedSkins.push(skin.id);
  g.save.ownedHats.push(hat.id);
  const useSkin = g.buySkin(skin.id);
  check("所持品は期間外でも使える",
    useSkin && g.save.skin === skin.id, `skin=${g.save.skin}`);
}
fakeNow = null;
(globalThis as any).Date = RealDate;

coreRegression();
finish();
