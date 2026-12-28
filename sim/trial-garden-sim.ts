// Trial-garden measurement (2026-12-22, 武器数は
// 2026-12-28 検査8巡目に更新): every one of
// the 56 duel weapons can be held and fired in the
// (52種に季節武器4種=クリスマスの鈴の大砲・南瓜の種の
// 大砲・魔除けの弓・花の扇の大砲が増えた。素のFで撃てる
// 形は同巡で本体を直した: 庭では素のFは武器、方向+Fは
// 星屑ロープ)
// practice garden for free -- no coins move, ownership
// never changes -- and leaving the garden restores the
// real loadout, so a trial weapon cannot be carried out.
// Driven headlessly through the shipped Game (stub
// canvas/DOM, the duel-patrol-sim pattern).
//
//   bun sim/trial-garden-sim.ts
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
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

// ---- all 56 weapons: free trial, payment 0, no ownership
// change, and the weapon actually fires / swings ----
{
  let fired = 0, bad = "";
  for (const w of G.WEAPONS) {
    const g = makeGame();
    const coins0 = g.save.coins;
    const owned0 = [...g.save.ownedWeapons];
    const hand0 = g.save.weapon, back0 = g.save.weapon2;
    g.save.crown = true; g.enterPractice();
    // the shop paths inside the garden are trial-only
    const viaBuy = g.buyWeapon(w.id);
    const held = g.heldWeaponId();
    const paid = coins0 - g.save.coins;
    const ownedSame =
      JSON.stringify(owned0) === JSON.stringify(g.save.ownedWeapons);
    // fire it: cooldown from equipping must clear first
    g.fireCd = 0;
    const proj0 = g.projectiles.length, swing0 = g.swings.length;
    g.tryFire();
    const shot = g.projectiles.length > proj0 ||
      g.swings.length > swing0;
    if (shot) fired++;
    // back slot + switch also stay inside the trial pair
    const other = G.WEAPONS.find((x: any) => x.id !== w.id);
    g.equipWeapon2(other.id);
    const switched = g.switchWeapon();
    const heldAfterSwitch = g.heldWeaponId();
    // upgrade inside the garden is refused, free of charge
    const upgraded = g.upgradeWeapon(w.id);
    const paidTotal = coins0 - g.save.coins;
    const saveSame = g.save.weapon === hand0 &&
      g.save.weapon2 === back0 &&
      JSON.stringify(owned0) === JSON.stringify(g.save.ownedWeapons);
    console.log(
      `weapon ${w.name} 試用=${viaBuy ? "成立" : "不成立"} ` +
      `手持ち=${held} 発射=${shot ? "あり" : "なし"} ` +
      `支払=${paidTotal}枚 所持変化=${saveSame ? "なし" : "あり"}`);
    if (!viaBuy || held !== w.id || paid !== 0 || !ownedSame ||
        !shot || !switched || heldAfterSwitch !== other.id ||
        upgraded || paidTotal !== 0 || !saveSame)
      bad += ` ${w.id}`;
  }
  check("all 56 weapons free trial, payment 0, ownership unchanged",
    bad === "" && fired === G.WEAPONS.length,
    `weapons=${G.WEAPONS.length} fired=${fired}${bad}`);
}

// ---- leaving the garden restores the real loadout ----
// every exit path: workshop return, stage-1 return,
// teleport, and entering a course
{
  const exits: [string, (g: any) => void][] = [
    ["returnToWorkshop", (g) => g.returnToWorkshop()],
    ["returnToStage1", (g) => g.returnToStage1()],
    ["teleportToStage", (g) => {
      g.save.cleared = [1]; g.teleportToStage(1);
    }],
    ["enterCourse", (g) => g.enterCourse(1, true)],
  ];
  let bad = "";
  for (const [name, exit] of exits) {
    const g = makeGame();
    const hand0 = g.save.weapon, back0 = g.save.weapon2;
    const coins0 = g.save.coins;
    g.save.crown = true; g.enterPractice();
    const pricey = [...G.WEAPONS].sort(
      (a: any, b: any) => b.price - a.price)[0];
    g.trialEquipWeapon(pricey.id);
    exit(g);
    const restored = !g.inPractice &&
      g.heldWeaponId() === hand0 &&
      g.save.weapon === hand0 && g.save.weapon2 === back0 &&
      g.save.coins === coins0 &&
      !g.save.ownedWeapons.includes(pricey.id);
    // and the trial weapon cannot be re-equipped outside
    const reequip = g.trialEquipWeapon(pricey.id);
    console.log(
      `exit ${name}: 庭外=${!g.inPractice} 手持ち=${g.heldWeaponId()} ` +
      `元の装備=${hand0} 庭外試用=${reequip ? "可" : "不可"}`);
    if (!restored || reequip) bad += ` ${name}`;
  }
  check("leaving the garden restores the real loadout",
    bad === "", `exits=${exits.map(([n]) => n).join(",")}${bad}`);
}

// ---- cycling reaches every weapon without the shop ----
{
  const g = makeGame();
  g.save.crown = true; g.enterPractice();
  const seen = new Set<string>([g.heldWeaponId()]);
  for (let i = 0; i < G.WEAPONS.length; i++) {
    g.cycleTrialWeapon(1);
    seen.add(g.heldWeaponId());
  }
  check("trial cycling covers the whole arsenal",
    seen.size === G.WEAPONS.length,
    `seen=${seen.size}/${G.WEAPONS.length}`);
}

console.log(failures === 0 ? "全項目PASS" : `${failures}件FAIL`);
process.exit(failures === 0 ? 0 : 1);
