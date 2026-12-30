// Shop patrol measurement (2026-12-22, SPEC-2026-12-22.1):
// the shop unlock gate and the secret item, measured by
// driving the shipped Game headlessly (stub canvas/DOM,
// the duel-patrol-sim pattern) plus source asserts on the
// App entrance wiring.
//
//   bun sim/shop-patrol-sim.ts
//
// Checks:
//   locked   - a fresh save has no shop: the entrance
//              shows only the locked placeholder (the
//              shop name stays hidden), every buy path
//              refuses and spends nothing; clearing
//              floor 1 alone does not open it
//   unlock   - the first floor-2 clear opens it and the
//              unlock is recorded permanently; legacy
//              saves (cleared floor 2 / reached floor 3 /
//              already owning shop goods, no flag) load
//              with the shop open, never dropped
//   rebirth  - after rebirth the shop stays open and
//              shop purchases keep ownership + effects
//   duel     - mid-duel every buy path refuses; outside
//              a duel (hall / course / spectate seat)
//              the same buys go through
//   secret   - 星冠の残光 stays hidden and unbuyable
//              until every condition is met (all floors
//              + crown, everything buyable bought, 6
//              emblems, 18 seals, all star shards, one
//              rebirth); then it shows in the shop and
//              the shown price is exactly what is paid
//   core     - fresh 150 coins, one 1F lap paid as a
//              lump sum (shown = granted), head-butt tag
//              price = paid, bulk quote = paid
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

function makeGame(mutate?: (save: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
const fund = (g: any, coins: number) => {
  g.save.coins = coins;
  g.save.coinExp = 0;
};

// ---- locked: fresh save, floor 1 only ----
{
  const g = makeGame();
  fund(g, 100_000_000);
  const skin = G.SKINS.find((s: any) => s.price > 0);
  const weapon = G.WEAPONS.find(
    (w: any) => w.price > 0 && !w.gambleOnly && !w.exploreOnly);
  const before = g.purse();
  const tries = [
    g.buySkin(skin.id), g.buyWeapon(weapon.id),
    g.buyHat(G.HATS[1].id), g.buyEffect(G.EFFECTS[1].id),
    g.buyPet(G.PETS[1].id), g.buyOutfit(G.OUTFITS[1].id),
  ];
  check("未開放は店が開かず全購入経路が拒否・無支出",
    g.shopUnlocked() === false && tries.every((t: boolean) => !t) &&
      g.purse() === before,
    `shopUnlocked=${g.shopUnlocked()} tries=${tries.join(",")} purse=${g.purse()}`);
  g.save.cleared = [1];
  check("1Fクリアだけでは開かない",
    g.shopUnlocked() === false && g.save.shopUnlockedEver === false,
    `cleared=[1] shopUnlocked=${g.shopUnlocked()}`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("未開放時の入口は名前を伏せた施錠表示のみ・開く経路は拒否",
    app.includes('{shopUnlocked ? "ショップ B" : "🔒 ？？？"}') &&
      app.includes('{hud?.shopUnlocked ? "ショップ" : "🔒 ？？？"}') &&
      app.includes('showToast("ショップは2階をクリアすると開放される（初回だけ）")'),
    "HUD/タイトルとも未開放は🔒？？？、openShop/openLobbyが拒否");
}

// ---- unlock: first floor-2 clear, recorded permanently ----
{
  const g = makeGame((s) => { s.cleared = [1]; });
  fund(g, 100_000_000);
  g.save.cleared = [1, 2]; // the first 2F clear lands
  const opened = g.shopUnlocked();
  check("2F初回クリアで開き開放が記録される",
    opened === true && g.save.shopUnlockedEver === true,
    `shopUnlocked=${opened} shopUnlockedEver=${g.save.shopUnlockedEver}`);
  const hat = G.HATS[1];
  const before = g.purse();
  const ok = g.buyHat(hat.id);
  check("開放後は表示価格ちょうどで買える",
    ok && before - g.purse() === hat.price &&
      g.save.ownedHats.includes(hat.id),
    `${hat.name} 表示${hat.price} 支払${before - g.purse()}`);
  // the record alone keeps it open even if cleared resets
  g.save.cleared = [];
  check("開放記録だけで開いたまま（クリア記録が消えても）",
    g.shopUnlocked() === true, `cleared=[] shopUnlocked=${g.shopUnlocked()}`);
}

// ---- legacy saves: the unlock is never dropped on load ----
{
  const cases: [string, any, boolean][] = [
    ["新規", {}, false],
    ["2Fクリア済み・フラグなし", { cleared: [1, 2] }, true],
    ["3F到達・フラグなし", { cleared: [1], discovered: [1, 2, 3] }, true],
    ["店の品を所持・フラグなし",
      { ownedWeapons: ["pachinko", G.WEAPONS[1].id] }, true],
    ["開放フラグあり・クリアなし", { shopUnlockedEver: true }, true],
  ];
  for (const [label, raw, want] of cases) {
    const save = G.normalizeSave(raw);
    const g: any = new G.Game(canvasStub, save, cb);
    check(`既存セーブ読込: ${label}`,
      g.shopUnlocked() === want,
      `shopUnlocked=${g.shopUnlocked()} want=${want}`);
  }
}

// ---- rebirth: shop stays open, purchases keep ownership+effects ----
{
  const g = makeGame((s) => {
    s.cleared = [1, 2, 3, 4, 5, 6, 7];
    s.crown = true;
    s.rebirthUnlockedEver = true;
    s.lifeEarned = 400_000_000;
  });
  fund(g, 1_000_000_000);
  const skin = G.SKINS.find((s: any) => s.price > 0 && s.stats.coin > 0) ??
    G.SKINS.find((s: any) => s.price > 0);
  const hat = G.HATS[1];
  const weapon = G.WEAPONS.find(
    (w: any) => w.price > 0 && !w.gambleOnly && !w.exploreOnly);
  g.buySkin(skin.id);
  g.buyHat(hat.id);
  g.buyWeapon(weapon.id);
  const gearBefore = g.gearStats();
  const ownedBefore = {
    skins: [...g.save.ownedSkins], hats: [...g.save.ownedHats],
    weapons: [...g.save.ownedWeapons],
  };
  const rebirthed = g.rebirth();
  const gearAfter = g.gearStats();
  check("転生後も店は開放済み",
    rebirthed && g.save.cleared.length === 0 &&
      g.shopUnlocked() === true,
    `rebirth=${rebirthed} cleared=${g.save.cleared.length} shopUnlocked=${g.shopUnlocked()}`);
  check("転生後も店購入の所有と効果が残る",
    ownedBefore.skins.every((id: string) =>
      g.save.ownedSkins.includes(id)) &&
      ownedBefore.hats.every((id: string) =>
        g.save.ownedHats.includes(id)) &&
      ownedBefore.weapons.every((id: string) =>
        g.save.ownedWeapons.includes(id)) &&
      gearAfter.coin === gearBefore.coin &&
      gearAfter.speed === gearBefore.speed &&
      gearAfter.jump === gearBefore.jump,
    `所有 skins=${g.save.ownedSkins.length} hats=${g.save.ownedHats.length} weapons=${g.save.ownedWeapons.length} gear coin ${gearBefore.coin}->${gearAfter.coin} speed ${gearBefore.speed}->${gearAfter.speed} jump ${gearBefore.jump}->${gearAfter.jump}`);
  fund(g, 100_000_000);
  const outfit = G.OUTFITS[1];
  const before = g.purse();
  check("転生直後（1F）でも店で買える",
    g.buyOutfit(outfit.id) && before - g.purse() === outfit.price,
    `${outfit.name} 表示${outfit.price} 支払${before - g.purse()}`);
}

// ---- duel: closed mid-match, open everywhere else ----
{
  const g = makeGame((s) => { s.cleared = [1, 2, 3]; });
  fund(g, 100_000_000);
  const hat = G.HATS[1];
  const beforeHall = g.purse();
  check("決闘外（広間）では買える",
    g.buyHat(hat.id) && beforeHall - g.purse() === hat.price,
    `支払${beforeHall - g.purse()}`);
  g.enterCpuArena(1, "cpu", 2, "all", 0);
  const beforeDuel = g.purse();
  const outfit = G.OUTFITS[1];
  const tries = [
    g.buyOutfit(outfit.id), g.buySkin(G.SKINS[1].id),
    g.buyWeapon(G.WEAPONS[1].id), g.buyEffect(G.EFFECTS[1].id),
  ];
  check("決闘中は店が開かず全購入経路が拒否・無支出",
    g.inMatch() && tries.every((t: boolean) => !t) &&
      g.purse() === beforeDuel,
    `inMatch=${g.inMatch()} tries=${tries.join(",")} purse=${g.purse()}`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("入口も決闘中は拒否する配線",
    app.includes('showToast("試合中はショップを使えない。決着がついてからね")') &&
      app.includes('inMatch ? "ショップは試合中使えない"'),
    "openShopがinMatchで拒否、HUDボタンも試合中表示");
  g.leaveArena(true);
  const beforeAfter = g.purse();
  check("決闘を出れば再び買える",
    !g.inMatch() && g.buyOutfit(outfit.id) &&
      beforeAfter - g.purse() === outfit.price,
    `支払${beforeAfter - g.purse()}`);
}

// ---- secret item: 星冠の残光 ----
{
  const secret = G.EFFECTS.find((e: any) => e.id === "crownlight");
  const g = makeGame((s) => { s.cleared = [1, 2]; });
  fund(g, secret.price + 1_000_000);
  const before = g.purse();
  check("条件未達では秘密商品は現れず買えない",
    secret.secret === true && g.secretUnlocked() === false &&
      g.buyEffect("crownlight") === false && g.purse() === before &&
      !g.save.ownedEffects.includes("crownlight"),
    `secretUnlocked=${g.secretUnlocked()} 条件=${g.secretProgress().map((r: any) => `${r.label}:${r.done ? "済" : r.detail}`).join(" / ")}`);
  // meet every condition the shipped progress rows count
  g.save.cleared = [1, 2, 3, 4, 5, 6, 7];
  g.save.crown = true;
  g.save.ownedSkins = G.SKINS.map((d: any) => d.id);
  g.save.ownedPets = G.PETS.map((d: any) => d.id);
  g.save.ownedEffects = G.EFFECTS.filter((e: any) => !e.secret)
    .map((d: any) => d.id);
  g.save.ownedHats = G.HATS.map((d: any) => d.id);
  g.save.ownedOutfits = G.OUTFITS.map((d: any) => d.id);
  g.save.ownedWeapons = G.WEAPONS.map((d: any) => d.id);
  g.save.ownedEmotes = G.EMOTE_SHOP.map((d: any) => d.id);
  g.save.seals = { "1": 7, "2": 7, "3": 7, "4": 7, "5": 7, "6": 7 };
  g.save.starShards = g.scene.shards.map((sh: any) => sh.id);
  g.save.rebirths = 1;
  g.save.rebirthUnlockedEver = true;
  const rows = g.secretProgress();
  check("全購入・全クリアで秘密商品の条件が全部そろう",
    rows.every((r: any) => r.done) && g.secretUnlocked() === true,
    rows.map((r: any) => `${r.label}:${r.detail}`).join(" / "));
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("秘密商品は条件達成後に店へ表示される配線",
    app.includes("星冠の残光") && app.includes("secret"),
    "Appの店画面がsecret条件で星冠の残光を表示");
  const beforeBuy = g.purse();
  const ok = g.buyEffect("crownlight");
  check("秘密商品の表示価格=支払い・所有が付く",
    ok && beforeBuy - g.purse() === secret.price &&
      g.save.ownedEffects.includes("crownlight") &&
      g.save.effect === "crownlight",
    `表示${secret.price} 支払${beforeBuy - g.purse()}`);
  // one condition short again (a fresh life without the
  // crown) hides it for anyone who does not own it yet
  const g2 = makeGame((s) => { s.cleared = [1, 2, 3, 4, 5, 6, 7]; });
  fund(g2, secret.price + 1_000_000);
  check("条件が1つでも欠けると再び現れない",
    g2.secretUnlocked() === false &&
      g2.buyEffect("crownlight") === false,
    `secretUnlocked=${g2.secretUnlocked()}`);
}

// ---- core regression: fresh lap, head-butt, bulk ----
{
  const g = makeGame();
  const step = (inp: any = {}) => {
    const prev = g.input;
    const next = {
      left: false, right: false, down: false,
      jump: false, dash: false, attack: false, ...inp,
    };
    g.input = next;
    if (next.jump && !prev.jump) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false;
    if (g.particles.length > 400) g.particles = [];
  };
  check("新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse();
  let lapTime = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const clearsBefore = g.save.stats.clears;
    step({ left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore)
      purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const par = G.courseById(1).par;
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, par));
  check("新規1F1周完走・周回中は入らず一括受取（表示=付与）",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected && base === 27,
    `lap=${lapTime.toFixed(2)}s base=${base} delta=${g.purse() - 150} expected=${expected}`);
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    step({ left: dir < 0, right: dir > 0, jump: dir === 0 && g.grounded });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("頭突き購入 表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid} purse=${g.purse()}`);
  fund(g, 10_000_000);
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
