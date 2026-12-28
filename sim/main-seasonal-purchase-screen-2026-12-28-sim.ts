// 期間限定品の店頭表示と購入 (packet
// main-seasonal-purchase-screen-2026-12-28,
// SPEC-2026-12-24.3)。実行日12/28はクリスマス期間
// (12/20-26)の外なので、時計を12/25に固定した一時状態で
// 出荷Gameの購入経路を実入力相当に駆動し、購入前後の
// 所持金・価格・所持・装備を数値で固定する。店頭の札は
// 出荷クラスから矩形を組み立て、通常幅と390幅で
// 重なり組数・面積・横はみ出しを数える (390x590 simと
// 同じ測り方)。是正2件: 残り期間表示 (seasonWindow) と
// 390幅で札からはみ出していた期間限定バッジの短縮。
// 壊した入力が赤になる判定を含む。
//
//   bun sim/main-seasonal-purchase-screen-2026-12-28-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");

// ---- 残り期間: 窓の境界と残り日数 ----
{
  const w = (y: number, m: number, d: number) =>
    G.seasonWindow(new Date(y, m - 1, d));
  check("クリスマス初日はあと7日・12月26日まで",
    w(2026, 12, 20)?.daysLeft === 7 && w(2026, 12, 20)?.endMonth === 12 &&
    w(2026, 12, 20)?.endDay === 26, JSON.stringify(w(2026, 12, 20)));
  check("クリスマス12/25はあと2日", w(2026, 12, 25)?.daysLeft === 2,
    JSON.stringify(w(2026, 12, 25)));
  check("クリスマス最終日はあと1日", w(2026, 12, 26)?.daysLeft === 1,
    JSON.stringify(w(2026, 12, 26)));
  check("期間外12/28は残り期間なし", w(2026, 12, 28) === null,
    JSON.stringify(w(2026, 12, 28)));
  check("新春1/7はあと1日・桜4/10はあと1日・南瓜夜10/31はあと1日",
    w(2027, 1, 7)?.daysLeft === 1 && w(2026, 4, 10)?.daysLeft === 1 &&
    w(2026, 10, 31)?.daysLeft === 1,
    `${JSON.stringify(w(2027, 1, 7))} ${JSON.stringify(w(2026, 4, 10))} ${JSON.stringify(w(2026, 10, 31))}`);
  check("店頭バナーが残り期間を出す",
    app.includes("seasonWindow(new Date())") &&
    app.includes("販売は{sw.endMonth}月{sw.endDay}日まで・あと{sw.daysLeft}日"), "");
  check("クリスマス表記で聖夜と書かない",
    app.includes("クリスマス限定の目玉") && !app.includes("聖夜"), "");
}

// ---- 購入: 時計固定の一時状態、既存セーブは触らない ----
const RealDate = Date;
let fakeNow: number | null = null;
class FakeDate extends RealDate {
  constructor(...a: any[]) {
    super(...(a.length ? a : [fakeNow ?? RealDate.now()]));
  }
  static now() { return fakeNow ?? RealDate.now(); }
}
(globalThis as any).Date = FakeDate;

const hat = G.HATS.find((d: any) => d.id === "seiya-boshi");
const outfit = G.OUTFITS.find((d: any) => d.id === "seiya-seifuku");
const pet = G.PETS.find((d: any) => d.id === "seiyakoji");
const weapon = G.WEAPONS.find((d: any) => d.id === "seiya-suzu");
check("クリスマス品4種がそろう",
  !!(hat && outfit && pet && weapon),
  [hat, outfit, pet, weapon].map((d: any) => `${d?.name}:${d?.price}`).join(" "));

function freshGame(coins: number) {
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = coins;
  g.save.coinExp = 0;
  return g;
}

// 期間内12/25: 残高不足では買えず支払0、価格ちょうどで買えて装備
fakeNow = new RealDate(2026, 11, 25, 12).getTime();
{
  const g = freshGame(hat.price - 1);
  const poor = g.buyHat(hat.id);
  check("期間内・1枚不足では買えず支払0",
    !poor && g.purse() === hat.price - 1 &&
    !g.save.ownedHats.includes(hat.id),
    `価格${hat.price} 所持金${g.purse()} 所持${g.save.ownedHats.includes(hat.id)}`);
  g.save.coins = 10000000;
  const before = g.purse();
  const ok = g.buyHat(hat.id);
  check("期間内・実購入で価格分だけ減り所持と装備に反映",
    ok && before - g.purse() === hat.price &&
    g.save.ownedHats.includes(hat.id) && g.save.hat === hat.id,
    `購入前${before} 価格${hat.price} 購入後${g.purse()} 差${before - g.purse()} 装備${g.save.hat}`);
  const again = g.buyHat(hat.id);
  check("所持済みの再購入は無課金",
    g.purse() === before - hat.price,
    `再購入後${g.purse()} 戻り${again}`);
}
// 服装・ペット・武器も期間内に価格どおり
{
  const g = freshGame(100000000);
  const b0 = g.purse();
  const okO = g.buyOutfit(outfit.id);
  const okP = g.buyPet(pet.id);
  const okW = g.buyWeapon(weapon.id);
  check("期間内・服装とペットと武器が価格どおり買える",
    okO && okP && okW &&
    b0 - g.purse() === outfit.price + pet.price + weapon.price &&
    g.save.ownedOutfits.includes(outfit.id) &&
    g.save.ownedPets.includes(pet.id) &&
    g.save.ownedWeapons.includes(weapon.id),
    `支払${b0 - g.purse()} 合計価格${outfit.price + pet.price + weapon.price}`);
}
// 期間外12/28: 全額あっても買えず、棚にも出ない (未所持)
fakeNow = new RealDate(2026, 11, 28, 12).getTime();
{
  const g = freshGame(100000000);
  const closed = g.buyHat(hat.id);
  check("期間外は全額でも買えず支払0",
    !closed && g.purse() === 100000000 &&
    !g.save.ownedHats.includes(hat.id),
    `所持金${g.purse()}`);
  check("期間外は未所持の季節品が棚に出ない",
    [hat, outfit, pet, weapon].every((d: any) =>
      !G.seasonalVisible(d, new Date(), false)), "");
  check("期間内は季節品が棚の先頭に並ぶ配線",
    app.includes("Number(!!b.season) - Number(!!a.season)"), "");
}
fakeNow = null;

// ---- 店頭の札の矩形: 通常幅と390幅 ----
// 出荷クラス: overlay p-4、panel max-w-xl p-5、
// grid-cols-3 gap-2、バッジ text-[11px] px-1.5。
interface Rect { name: string; x: number; y: number; w: number; h: number }
function measure(rects: Rect[], vw: number) {
  const pairs: string[] = [];
  let area = 0, spill = 0;
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i] as Rect;
    if (a.x < -0.5 || a.x + a.w > vw + 0.5) spill++;
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j] as Rect;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.5 && oy > 0.5) {
        pairs.push(`${a.name}×${b.name}`);
        area += Math.round(ox * oy);
      }
    }
  }
  return { pairs, area, spill };
}
// バッジ幅の見積もり: 全角11px・★11px・px-1.5(12px)・ring
const badgeW = (text: string) =>
  [...text].reduce((n, c) => n + (c === "★" ? 11 : 11), 0) + 12 + 2;
function shelf(vw: number, badgeText: string) {
  const panelW = Math.min(576, vw - 32);
  const innerX = (vw - panelW) / 2 + 20;
  const innerW = panelW - 40;
  const cw = (innerW - 16) / 3;
  const rects: Rect[] = [];
  for (let i = 0; i < 3; i++)
    rects.push({ name: `札${i + 1}`, x: innerX + i * (cw + 8), y: 0, w: cw, h: 190 });
  const bw = Math.min(badgeW(`★ ${badgeText}`), cw - 8);
  rects.push({ name: "期間限定バッジ", x: innerX + 4, y: 4, w: bw, h: 20 });
  return { rects, cw, bw, badgeRaw: badgeW(`★ ${badgeText}`) };
}
for (const vw of [1280, 390]) {
  const { rects, cw, bw, badgeRaw } = shelf(vw, "期間限定");
  const cards = rects.filter((r) => r.name.startsWith("札"));
  const m = measure(cards, vw);
  check(`${vw}幅 札の重なり0・横はみ出し0`,
    m.pairs.length === 0 && m.spill === 0,
    `札幅${cw.toFixed(1)} 重なり${m.pairs.length}組 面積${m.area} はみ出し${m.spill}`);
  check(`${vw}幅 バッジが札の中に収まる`,
    badgeRaw <= cw - 8 && bw === badgeRaw,
    `バッジ「★ 期間限定」幅${badgeRaw} 札幅${cw.toFixed(1)}`);
}
// 壊した入力: 旧バッジ文言は390幅で札からはみ出し、
// 重なった矩形は判定が赤になる
{
  const old = shelf(390, G.SEASON_LABEL.christmas);
  check("壊した入力: 旧バッジ文言は390幅で札幅を超える",
    old.badgeRaw > old.cw - 8,
    `旧バッジ幅${old.badgeRaw} 札幅${old.cw.toFixed(1)} 超過${Math.round(old.badgeRaw - (old.cw - 8))}px`);
  const broken = measure([
    { name: "札1", x: 0, y: 0, w: 100, h: 190 },
    { name: "札2", x: 60, y: 0, w: 100, h: 190 },
    { name: "札3", x: 380, y: 0, w: 100, h: 190 },
  ], 390);
  check("壊した入力: 重なりとはみ出しを判定が拾う",
    broken.pairs.length === 1 && broken.area > 0 && broken.spill === 1,
    `重なり${broken.pairs.length}組 面積${broken.area} はみ出し${broken.spill}`);
  check("壊した入力: 期間外の日付は残り期間を出さない",
    G.seasonWindow(new Date(2026, 5, 15)) === null, "");
}
// 未開放の漏れなし: バナーとバッジに決闘・転生の語なし
check("期間限定表示に未開放要素の語なし",
  !`${G.SEASON_BADGE.christmas}${G.SEASON_LABEL.christmas}`.includes("決闘") &&
  !`${G.SEASON_BADGE.christmas}${G.SEASON_LABEL.christmas}`.includes("転生") &&
  app.includes('badge={hat.season ? "期間限定" : undefined}'), "");

coreRegression();
finish();
