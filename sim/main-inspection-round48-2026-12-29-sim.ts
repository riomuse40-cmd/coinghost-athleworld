// 検査48巡目（メイン購入・記録・設定深掘り）
//   bun sim/main-inspection-round48-2026-12-29-sim.ts
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern") return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  }, set() { return true; },
});
const canvasStub: any = { width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {} };
(globalThis as any).window = { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: "http://sim/", origin: "http://sim" }, history: { pushState() {}, replaceState() {} },
  getComputedStyle: () => ({ getPropertyValue: () => "" }), scrollTo() {}, scrollX: 0, scrollY: 0,
  setTimeout: (f: any, ms: number) => setTimeout(f, ms) };
(globalThis as any).document = { createElement: () => ({ ...canvasStub, style: {} }), fonts: undefined, hidden: false,
  addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, activeElement: null,
  documentElement: { hasAttribute: () => false, getAttribute: () => null, setAttribute() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} } },
  body: { style: {}, classList: { add() {}, remove() {} } } };
Object.defineProperty(globalThis, "navigator", { value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true });
(globalThis as any).localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver = class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };

const G: any = await import("../client/src/game.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true,
    cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// ショップ購入連打: 各棚で請求1回・不足で負残高なし・不明ID拒否
{
  const shelves: [string, any[], string, string][] = [
    ["skin", G.SKINS, "buySkin", "ownedSkins"],
    ["pet", G.PETS, "buyPet", "ownedPets"],
    ["effect", G.EFFECTS, "buyEffect", "ownedEffects"],
    ["hat", G.HATS, "buyHat", "ownedHats"],
    ["outfit", G.OUTFITS, "buyOutfit", "ownedOutfits"],
    ["emote", G.EMOTE_SHOP, "buyEmote", "ownedEmotes"],
  ];
  for (const [kind, defs, buy, owned] of shelves) {
    const def = defs.find((d: any) => d.price > 0 && !d.season && !d.secret);
    const g = mk(def.price);
    for (let i = 0; i < 20; i++) g[buy](def.id);
    check(`buy-${kind}-repeat-once`, g.save.coins === 0 &&
      g.save[owned].filter((id: string) => id === def.id).length === 1,
      `purse=${g.save.coins}`);
    const poor = mk(def.price - 1);
    let bought = false;
    for (let i = 0; i < 20; i++) bought = poor[buy](def.id) || bought;
    check(`buy-${kind}-insufficient`, !bought && poor.save.coins === def.price - 1 &&
      !poor.save[owned].includes(def.id), `purse=${poor.save.coins}`);
    check(`buy-${kind}-unknown`, mk(1e9)[buy]("no-such-item") === false);
  }
  // 棚まとめ買い連打: 2回目は請求0
  const g = mk(1e12);
  const first = g.buyShelfBulk("hat");
  const purseAfter = g.save.coins;
  const second = g.buyShelfBulk("hat");
  check("buy-shelf-bulk-repeat", first.count > 0 && second.count === 0 &&
    second.total === 0 && g.save.coins === purseAfter && g.save.coins >= 0,
    `first=${first.count}/${first.total} purse=${g.save.coins}`);
}

// 技購入（頭突き）連打: 請求1回、不足では覚えない
{
  const def = G.ABILITIES[0];
  const probe = mk(0);
  const cost = probe.price(def.cost, def.soldAt);
  const g = mk(cost);
  const block = { kind: "upgrade", ref: def.id, x: 0, y: 0 };
  for (let i = 0; i < 20; i++) g.bonk(block);
  check("buy-tech-repeat-once", g.save.upgrades[def.id] === 1 && g.save.coins === 0,
    `cost=${cost} purse=${g.save.coins}`);
  const poor = mk(cost - 1);
  for (let i = 0; i < 20; i++) poor.bonk(block);
  check("buy-tech-insufficient", !poor.save.upgrades[def.id] &&
    poor.save.coins === cost - 1, `purse=${poor.save.coins}`);
}

// 装備切替: 往復・none・未所持は装備できない・壊れた装備値は正規化
{
  const pet = G.PETS.find((d: any) => d.price > 0 && !d.season);
  const outfit = G.OUTFITS.find((d: any) => d.price > 0 && !d.season);
  const effect = G.EFFECTS.find((d: any) => d.price > 0 && !d.season && !d.secret);
  const g = mk(1e12, { ownedPets: ["none", pet.id], ownedOutfits: ["none", outfit.id],
    ownedEffects: ["none", effect.id] });
  for (let i = 0; i < 5; i++) {
    g.setPet(pet.id); g.setOutfit(outfit.id); g.setEffect(effect.id);
    g.setPet("none"); g.setOutfit("none"); g.setEffect("none");
  }
  g.setPet(pet.id); g.setOutfit(outfit.id); g.setEffect(effect.id);
  check("equip-switch-roundtrip", g.save.pet === pet.id &&
    g.save.outfit === outfit.id && g.save.effect === effect.id);
  const unownedPet = G.PETS.find((d: any) => d.id !== pet.id && d.price > 0);
  g.setPet(unownedPet.id); g.setOutfit("no-such"); g.setEffect("no-such");
  check("equip-unowned-refused", g.save.pet === pet.id &&
    g.save.outfit === outfit.id && g.save.effect === effect.id);
  const corrupt = G.normalizeSave({ ...G.defaultSave(), pet: "ghost-pet",
    outfit: 42, effect: null, hat: {}, skin: "no-such-skin",
    ownedPets: ["none", "ghost-pet", 7, "ghost-pet"] });
  check("equip-corrupt-normalized", corrupt.pet === "none" &&
    corrupt.outfit === "none" && corrupt.effect === "none" &&
    corrupt.hat === "none" && corrupt.ownedSkins.includes(corrupt.skin),
    `pet=${corrupt.pet} skin=${corrupt.skin}`);
}

// 壊れた最速タイム・影狐表示値: 画面が壊れず記録が更新され続ける
{
  const corrupt = G.normalizeSave({ ...G.defaultSave(), v: 32, best: {
    "1": { time: NaN, rec: [] }, "2": { time: -5, rec: [] },
    "3": { time: "12", rec: [] }, "4": { time: 0, rec: [] },
    "5": { time: Infinity, rec: [] }, "6": { time: 20, rec: "junk" },
    "7": { time: 15, rec: [[1, 2, 1], ["x", null], [NaN, 0, 1]] },
    "9": { time: 10, rec: [] },
  } });
  check("best-corrupt-dropped", !corrupt.best["1"] && !corrupt.best["2"] &&
    !corrupt.best["3"] && !corrupt.best["4"] && !corrupt.best["5"] &&
    !corrupt.best["9"] && corrupt.best["6"].time === 20 &&
    corrupt.best["6"].rec.length === 0 && corrupt.best["7"].rec.length === 1,
    JSON.stringify(Object.keys(corrupt.best)));
  // 物理的にあり得ない最速（1e-9秒）が残ると記録は二度と更新されず
  // 影狐収入も跳ね上がる。壊れた値として落とすこと
  const tiny = G.normalizeSave({ ...G.defaultSave(), v: 32,
    best: { "1": { time: 1e-9, rec: [] } } });
  check("best-impossible-tiny-dropped", !tiny.best["1"],
    `best=${JSON.stringify(tiny.best["1"])}`);
  const legit = G.normalizeSave({ ...G.defaultSave(), v: 32,
    best: { "1": { time: 0.8, rec: [] } } });
  check("best-subsecond-kept", legit.best["1"]?.time === 0.8);
  // 壊れた記録のあとでも周回で記録が入る
  const g = mk(0, { best: { "1": { time: 1e-9, rec: [] } }, ghosts: { "1": 3 } });
  g.enterCourse(1, true);
  g.timer = 25;
  g.clearCourse();
  check("best-updates-after-corrupt", g.save.best["1"]?.time === 25,
    `best=${g.save.best["1"]?.time}`);
  check("ghost-rate-finite", Number.isFinite(g.save.ghostRate) &&
    Number.isFinite(g.save.ghostRateLog10),
    `rate=${g.save.ghostRate} log=${g.save.ghostRateLog10}`);
  check("fmt-lapsec-corrupt", G.fmtLapSec(NaN) === "—" &&
    G.fmtLapSec(-1) === "—" && G.fmtLapSec(Infinity) === "—" &&
    G.fmtLapSec(0.8) === "0.80");
}

// 設定: 画質・音量・技入切の保持と壊れた値の正規化、開閉相当の往復
{
  const g = mk(0, { upgrades: { double: 1, dash: 1, glide: 1, rope: 1 } });
  for (let i = 0; i < 5; i++) {
    g.setQuality("light"); g.setQuality("pretty"); g.setQuality("normal");
    g.setVolume(0.4); g.setVolume(2); g.setVolume(-1); g.setVolume(NaN);
    g.toggleTech("dash"); g.toggleTech("dash");
    g.toggleTech("glide"); g.toggleTech("glide");
  }
  g.setQuality("light"); g.setVolume(0.4);
  g.toggleTech("dash"); // OFF
  const round = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("settings-kept-roundtrip", round.quality === "light" &&
    round.volume === 0.4 && round.techOff.includes("dash") &&
    round.glideAuto === true,
    `q=${round.quality} v=${round.volume} off=${round.techOff}`);
  const corrupt = G.normalizeSave({ ...G.defaultSave(), quality: "ultra",
    kartQuality: 42, volume: "loud", muted: "yes", glideAuto: "no",
    techOff: ["dash", "dash", "fly", 9, "wallkick"] });
  check("settings-corrupt-normalized", corrupt.quality === "auto" &&
    corrupt.kartQuality === "follow" && corrupt.volume === 1 &&
    corrupt.techOff.length === 2 && corrupt.techOff.includes("rope"),
    `q=${corrupt.quality} off=${corrupt.techOff}`);
  check("settings-volume-clamped", (() => {
    const h = mk(0); h.setVolume(2);
    const hi = h.save.volume; h.setVolume(-3);
    return hi === 1 && h.save.volume === 0;
  })());
}

// セーブスロット切替: 連打・同時切替で進行が混ざらない（入口ガード）
{
  const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  const start = app.indexOf("const switchSlot = async");
  const body = app.slice(start, start + 700);
  const guardAt = body.indexOf("slotSwitchingRef.current = true");
  const awaitAt = body.indexOf("await manualSave()");
  check("slot-switch-guard-before-await", guardAt >= 0 && awaitAt > guardAt,
    `guard=${guardAt} await=${awaitAt}`);
  check("slot-switch-guard-checked", body.includes("slotSwitchingRef.current") &&
    body.slice(0, body.indexOf("await manualSave()")).includes("return"));
  // スロットごとに独立したセーブが往復しても混ざらない（正規化経由）
  const slotA = G.normalizeSave({ ...G.defaultSave(), coins: 111,
    cleared: [1], pet: "none" });
  const slotB = G.normalizeSave({ ...G.defaultSave(), coins: 222,
    cleared: [1, 2], ownedPets: ["none"] });
  const backA = G.normalizeSave(JSON.parse(JSON.stringify(slotA)));
  check("slot-saves-independent", backA.coins === 111 &&
    slotB.coins === 222 && backA.cleared.length === 1);
}

// 経済定数の不変（周回基礎27・影狐55%・祭壇3,000万×7/Lv）
{
  const src = fs.readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("econ-constants-kept", src.includes("0.55 *") &&
    /30_000_000|30000000/.test(src));
}

console.log(`\nround48 sim: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
