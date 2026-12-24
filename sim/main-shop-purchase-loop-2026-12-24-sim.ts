// 店・工房の購入通し (2026-12-24): クリスマス目玉品が名前付きで
// 目立つ位置に並び買えて所持反映、エモートが買えてロッカー装備・
// 発動でき名前と動きが一致、全棚まとめ買いで表示価格=支払額・
// 所持数不減・秘密アイテム条件の即時再判定、工房の技・影狐・
// 祭壇で表示価格=支払額と購入直後の効果反映を固定する。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression, step, place } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");
check("聖夜と書かない", !app.includes("聖夜") && !gameSrc.includes("聖夜"), "");
check("クリスマス目玉の表示", app.includes("クリスマス限定の目玉") && app.includes("クリスマス限定・武器の目玉"), "");
// 季節品は棚の先頭でも名前・説明が見える（？？？に隠れない）
check("季節品の名前表示配線", app.includes("showName") &&
  (app.match(/showName=\{!!(pet|hat|outfit)\.season\}/g) ?? []).length >= 3,
  `配線${(app.match(/showName=/g) ?? []).length}件`);

function richGame() {
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = 900_000_000_000;
  g.save.coinExp = 0;
  return g;
}

// ---- 1. クリスマス目玉品: 表示・購入・所持反映 ----
{
  const g = richGame();
  const now = new Date(2026, 11, 24);
  const shelves: [string, any[], (id: string) => boolean, () => string[]][] = [
    ["服装", G.OUTFITS, (id) => g.buyOutfit(id), () => g.save.ownedOutfits],
    ["武器", G.WEAPONS, (id) => g.buyWeapon(id), () => g.save.ownedWeapons],
    ["ペット", G.PETS, (id) => g.buyPet(id), () => g.save.ownedPets],
    ["帽子", G.HATS, (id) => g.buyHat(id), () => g.save.ownedHats],
  ];
  for (const [label, arr, buy, owned] of shelves) {
    const item = arr.find((d: any) => d.season === "christmas");
    check(`クリスマス${label}が存在`, !!item, item?.name ?? "なし");
    if (!item) continue;
    check(`クリスマス${label}は期間内に見える`,
      G.seasonalVisible(item, now, false) &&
      (item.name.includes("クリスマス") || label === "ペット"),
      item.name);
    const before = g.purse();
    const ok = buy(item.id);
    check(`クリスマス${label}を買えて所持反映・表示価格=支払い`,
      ok && owned().includes(item.id) && before - g.purse() === item.price,
      `${item.name} 表示${item.price} 支払${before - g.purse()}`);
    const before2 = g.purse();
    buy(item.id);
    check(`クリスマス${label}の再押しで二重払いなし`,
      g.purse() === before2 && owned().filter((x: string) => x === item.id).length === 1, "");
  }
  check("買った服装・ペット・帽子・武器が身につく",
    g.save.outfit === G.OUTFITS.find((d: any) => d.season === "christmas").id &&
    g.save.pet === G.PETS.find((d: any) => d.season === "christmas").id &&
    g.save.hat === G.HATS.find((d: any) => d.season === "christmas").id &&
    g.save.weapon === G.WEAPONS.find((d: any) => d.season === "christmas").id,
    `${g.save.outfit}/${g.save.pet}/${g.save.hat}/${g.save.weapon}`);
}

// ---- 2. エモート: 購入→ロッカー→装備→発動、名前と動き ----
{
  const g = richGame();
  const def = G.EMOTE_SHOP[0];
  const before = g.purse();
  check("エモートを買える・表示価格=支払い",
    g.buyEmote(def.id) && before - g.purse() === def.price &&
    g.save.ownedEmotes.includes(def.id),
    `${def.name} 表示${def.price} 支払${before - g.purse()}`);
  check("買ったエモートがロッカー枠に入る",
    g.save.emoteSlots.includes(def.id) && g.save.equippedEmote === def.id,
    JSON.stringify(g.save.emoteSlots));
  const other = G.EMOTE_SHOP[5]; // 深いおじぎ
  g.buyEmote(other.id);
  check("ロッカーで枠へ装備できる",
    g.setEmoteSlot(2, other.id) && g.save.emoteSlots[2] === other.id &&
    g.save.equippedEmote === other.id, JSON.stringify(g.save.emoteSlots));
  g.emoteT = 99;
  check("装備したエモートを発動できる",
    g.playEmoteById(other.id) && g.emoteActive, other.name);
  // 名前と動き: 標本から動きの特徴を測る
  const sample = (id: string) => {
    let minDy = 0, maxRot = 0, maxDx = 0, maxSx = 0;
    for (let i = 0; i <= 40; i++) {
      const f = G.emoteChoreography("akagitsune", "none", i / 40, "", id).player;
      minDy = Math.min(minDy, f.dy); maxRot = Math.max(maxRot, Math.abs(f.rot));
      maxDx = Math.max(maxDx, Math.abs(f.dx)); maxSx = Math.max(maxSx, f.sx);
    }
    return { minDy, maxRot, maxDx, maxSx };
  };
  const bow = sample("ojigi"), hop = sample("doya-hop"),
    spin = sample("kurukuru"), beckon = sample("beckon"),
    spread = sample("hanabi-dance"), circle = sample("tsuki-waltz");
  check("深いおじぎは深く頭を下げ跳ばない",
    bow.maxRot > 0.9 && bow.minDy > -20, JSON.stringify(bow));
  check("高く跳ぶは高く跳び回らない",
    hop.minDy < -90 && hop.maxRot < 0.6, JSON.stringify(hop));
  check("その場で回るは回り続けて移動しない",
    spin.maxRot > 6 && spin.maxDx < 10, JSON.stringify(spin));
  check("手招きは前へ出る", beckon.maxDx > 40 && beckon.minDy > -30,
    JSON.stringify(beckon));
  check("両手を広げて跳ぶは広がって跳ぶ",
    spread.maxSx > 1.3 && spread.minDy < -70, JSON.stringify(spread));
  check("円を描いて回るは大きく横へ動く", circle.maxDx > 50,
    JSON.stringify(circle));
  const frames = G.EMOTE_SHOP.map((d: any) =>
    JSON.stringify([0.2, 0.4, 0.6, 0.8].map((u) =>
      G.emoteChoreography("akagitsune", "none", u, "", d.id).player)));
  check("エモート全種の動きが互いに違う",
    new Set(frames).size === frames.length, `${new Set(frames).size}/${frames.length}`);
}

// ---- 3. 全棚まとめ買い: 表示価格=支払額・所持数不減 ----
{
  const kinds = ["skin", "pet", "hat", "outfit", "effect", "emote", "weapon"] as const;
  const ownedOf = (g: any, kind: string): string[] =>
    kind === "skin" ? g.save.ownedSkins
    : kind === "pet" ? g.save.ownedPets
    : kind === "hat" ? g.save.ownedHats
    : kind === "outfit" ? g.save.ownedOutfits
    : kind === "effect" ? g.save.ownedEffects
    : kind === "emote" ? g.save.ownedEmotes
    : g.save.ownedWeapons;
  const defsOf = (kind: string): any[] =>
    kind === "skin" ? G.SKINS
    : kind === "pet" ? G.PETS
    : kind === "hat" ? G.HATS
    : kind === "outfit" ? G.OUTFITS
    : kind === "effect" ? G.EFFECTS
    : kind === "emote" ? G.EMOTE_SHOP
    : G.WEAPONS.filter((d: any) => !d.exploreOnly && !d.gambleOnly);
  for (const kind of kinds) {
    const g = richGame();
    const beforeOwned = [...ownedOf(g, kind)];
    const before = g.purse();
    const r = g.buyShelfBulk(kind);
    const afterOwned = ownedOf(g, kind);
    // 支払額 = 新規に増えた品の表示価格の合計（季節外・秘密品は除く）
    const gained = defsOf(kind).filter((d: any) =>
      afterOwned.includes(d.id) && !beforeOwned.includes(d.id));
    const tagSum = gained.reduce((s: number, d: any) => s + d.price, 0);
    check(`${kind}棚まとめ買い 表示価格合計=支払額`,
      r.count === gained.length && r.total === tagSum &&
      before - g.purse() === tagSum,
      `${r.count}点 表示合計${tagSum} 支払${before - g.purse()}`);
    check(`${kind}棚まとめ買い後に所持数が減らない`,
      beforeOwned.every((id) => afterOwned.includes(id)) &&
      afterOwned.length >= beforeOwned.length,
      `${beforeOwned.length}→${afterOwned.length}`);
    // もう1回: 買える品が残っていれば増えるだけ、減らない・二重払いなし
    const midOwned = [...afterOwned]; const mid = g.purse();
    const r2 = g.buyShelfBulk(kind);
    check(`${kind}棚まとめ買い2回目で所持が減らず二重払いなし`,
      midOwned.every((id) => ownedOf(g, kind).includes(id)) &&
      mid - g.purse() === r2.total,
      `2回目${r2.count}点 支払${mid - g.purse()}`);
  }
  // 秘密アイテム条件: 最後の1品を買った直後に再判定される
  const g = richGame();
  for (const kind of kinds) g.buyShelfBulk(kind);
  const prog = g.secretProgress();
  check("全棚まとめ買い後に秘密アイテム条件が即時再判定",
    prog.length === 1 && prog[0].label === "アイテムをすべて入手する" &&
    prog[0].done === true && g.secretUnlocked() === true,
    JSON.stringify(prog));
  const secret = G.EFFECTS.find((d: any) => d.secret);
  const before = g.purse();
  check("秘密アイテム「星冠の残光」が買えて所持反映・表示価格=支払い",
    !!secret && secret.name === "星冠の残光" && g.buyEffect(secret.id) &&
    g.save.ownedEffects.includes(secret.id) &&
    before - g.purse() === secret.price,
    secret ? `${secret.name} 表示${secret.price} 支払${before - g.purse()}` : "なし");
}

// ---- 4. 工房: 技・影狐・祭壇 ----
{
  // 技: 二段ジャンプの札価格=支払い、買った直後に空中でもう一度跳べる
  const g = makeGame([]);
  g.save.coins = 5_000_000; g.save.coinExp = 0;
  const blk = g.scene.blocks.find((b: any) => b.kind === "upgrade");
  check("工房に技の札がある", !!blk, blk ? `${blk.kind}:${blk.ref}` : "なし");
  if (blk) {
    const shown = g.blockInfo(blk).cost;
    const before = g.purse();
    g.bonk(blk);
    check("技 表示価格=支払い・習得反映",
      before - g.purse() === shown && g.ownedTech(blk.ref),
      `${blk.ref} 表示${shown} 支払${before - g.purse()}`);
    // 空中で跳び直せる（技が使える）
    place(g, 400, 700, 260);
    g.vy = 240; g.grounded = false; g.airJumps = 0;
    const vyBefore = g.vy;
    step(g, { jump: true });
    check("買った技が直後に使える（空中ジャンプ）",
      g.vy < vyBefore - 200, `vy ${vyBefore}→${Math.round(g.vy)}`);
  }
  // 影狐: 札価格=支払い、買った直後に周回する影狐が増える
  const g2 = makeGame([]);
  g2.save.coins = 5_000_000; g2.save.coinExp = 0;
  const ghostBlk = g2.scene.blocks.find((b: any) => b.kind === "ghost");
  check("工房に影狐の札がある", !!ghostBlk, ghostBlk?.ref ?? "なし");
  if (ghostBlk) {
    const shown = g2.blockInfo(ghostBlk).cost;
    const before = g2.purse();
    const ghostsBefore = g2.save.ghosts[ghostBlk.ref] ?? 0;
    g2.bonk(ghostBlk);
    check("影狐 表示価格=支払い・数が増える",
      before - g2.purse() === shown &&
      (g2.save.ghosts[ghostBlk.ref] ?? 0) === ghostsBefore + 1,
      `表示${shown} 支払${before - g2.purse()} 体数${ghostsBefore}→${g2.save.ghosts[ghostBlk.ref]}`);
    check("影狐が周回に現れる",
      Array.isArray(g2.ghostsRt) && g2.ghostsRt.length >= 1 &&
      g2.ghostsTotal() === 1,
      `周回中${g2.ghostsRt?.length ?? 0}階・合計${g2.ghostsTotal()}体`);
    check("影狐の持ち帰り率55%（刻印基準）・周回基礎27枚",
      g2.clearBase(1) === 27 &&
      Math.abs(g2.ghostPayout(1) / g2.stampBase(1) - 0.55) < 0.04,
      `基礎${g2.clearBase(1)} 刻印基準${g2.stampBase(1)} 持ち帰り${g2.ghostPayout(1)}`);
  }
  // 祭壇: 表示価格=支払い、買った直後に倍率が上がる
  const g3 = richGame();
  g3.save.rebirthUnlockedEver = true; g3.save.crown = true;
  const multBefore = g3.permanentFindMul();
  const shown = G.altarCost(0);
  const before = g3.purse();
  const ok = g3.donateAltar(1);
  check("祭壇 表示価格=支払い（3,000万）・段階が上がる",
    ok && shown === 30_000_000 && before - g3.purse() === shown &&
    g3.save.altarLv === 1,
    `表示${shown} 支払${before - g3.purse()} 段階${g3.save.altarLv}`);
  const multAfter = g3.permanentFindMul();
  check("祭壇の倍率が購入直後に上がる（+2%）",
    Math.abs(multAfter - multBefore - 0.02) < 1e-9,
    `${multBefore}→${multAfter}`);
  check("祭壇の次の価格は×7", G.altarCost(1) === 210_000_000,
    `${G.altarCost(1)}`);
}

coreRegression();
finish();
