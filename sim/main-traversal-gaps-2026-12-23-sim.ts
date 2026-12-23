// 未通し経路の実入力証拠化 (2026-12-23, SPEC-2026-12-23.5):
// 工房の技購入（表示価格＝支払い・使用・ON/OFF）、
// ショップ各棚＋期間限定の購入（表示価格＝支払い・所持・
// 装備・まとめ買い）、試し跳びの庭（最終階クリア後のみ・
// 結晶コース・集いの広間へ復帰）、決闘CPU戦（発見済みで
// 1階入口から決着・復帰）、未発見・未開放で決闘・転生・
// 試し跳びの庭の入口と文言が出ないことを、出荷Gameを
// 直接駆動して確認する。実画面の実入力は探査で別に確認。
//
//   bun sim/main-traversal-gaps-2026-12-23-sim.ts
import { readFileSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const gameSrc = read("client/src/game.ts");
const playUi = read("client/src/play-ui.tsx");
const pveUi = read("client/src/pve-ui.tsx");
const playTs = read("client/src/play.ts");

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
let lastHud: any = null;
const cb = {
  onHud(h: any) { lastHud = h; }, onToast() {}, onSave() {},
  onOffline() {}, onOpenRebirth() {}, onOpenPanel() {},
};
let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
function makeGame(mut?: (s: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal";
  save.muted = true;
  if (mut) mut(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

// ---- 1. 工房の技購入: 表示価格＝支払い・使用・ON/OFF ----
{
  const g = makeGame((s) => { s.coins = 2_000_000; });
  const block = g.scene.blocks.find(
    (b: any) => b.kind === "upgrade" && b.ref === "double");
  const shown = g.blockInfo(block).cost;
  const before = g.purse();
  g.bonk(block);
  const paid = before - g.purse();
  check("工房の技は表示価格どおり支払う",
    shown === 900_000 && paid === shown &&
      g.save.upgrades.double === 1 && g.save.cleared.includes(1),
    `表示=${shown} 支払=${paid}`);
  check("取得した技が使える", g.has("double") === true &&
    g.techOn("double") === true, "");
  g.toggleTech("double");
  const offOk = g.techOn("double") === false &&
    g.has("double") === false;
  g.toggleTech("double");
  check("技のON/OFFが効く", offOk && g.techOn("double") === true &&
    g.has("double") === true, "");
  const before2 = g.purse();
  g.bonk(block);
  check("覚えた技の再購入で支払わない", g.purse() === before2, "");
}

// ---- 2. ショップ各棚＋期間限定: 表示価格＝支払い・装備 ----
{
  const g = makeGame((s) => {
    s.coins = 900_000_000;
    s.cleared = [1, 2]; s.discovered = [1, 2];
    s.shopUnlockedEver = true;
  });
  const season = G.seasonNow();
  const shelves: [string, any[], string, string, (id: string) => boolean][] = [
    ["武器", G.WEAPONS.filter((w: any) =>
      !w.exploreOnly && !w.gambleOnly && !w.season),
      "ownedWeapons", "weapon", (id) => g.buyWeapon(id)],
    ["キャラ", G.SKINS, "ownedSkins", "skin",
      (id) => g.buySkin(id)],
    ["ペット", G.PETS.filter((p: any) => !p.season),
      "ownedPets", "pet", (id) => g.buyPet(id)],
    ["帽子", G.HATS.filter((h: any) => !h.season),
      "ownedHats", "hat", (id) => g.buyHat(id)],
    ["服装", G.OUTFITS.filter((o: any) => !o.season),
      "ownedOutfits", "outfit", (id) => g.buyOutfit(id)],
    ["エフェクト", G.EFFECTS.filter((e: any) => !e.secret),
      "ownedEffects", "effect", (id) => g.buyEffect(id)],
    ["エモート", G.EMOTE_SHOP, "ownedEmotes", "equippedEmote",
      (id) => g.buyEmote(id)],
  ];
  for (const [label, defs, ownedKey, equipKey, buy] of shelves) {
    const def = defs.find((d: any) => d.price > 0 &&
      !g.save[ownedKey].includes(d.id));
    const before = g.purse();
    const ok = buy(def.id);
    const paid = before - g.purse();
    check(`ショップ${label}棚は表示価格どおり支払い装備される`,
      ok && paid === def.price &&
        g.save[ownedKey].includes(def.id) &&
        g.save[equipKey] === def.id,
      `${def.name} 表示=${def.price} 支払=${paid}`);
  }
  // 期間限定: 季節中は買えて装備、季節外は支払いなしで拒否
  const seasonalPet = G.PETS.find((p: any) => p.season);
  const inSeason = season === seasonalPet.season;
  const beforeS = g.purse();
  const okS = g.buyPet(seasonalPet.id);
  check("期間限定の品は季節中だけ表示価格で買える",
    inSeason
      ? okS && beforeS - g.purse() === seasonalPet.price &&
          g.save.pet === seasonalPet.id
      : !okS && g.purse() === beforeS &&
          !g.save.ownedPets.includes(seasonalPet.id),
    `季節=${season ?? "なし"} 品=${seasonalPet.name}`);
  if (season) {
    const w = G.WEAPONS.find((x: any) => x.season === season);
    const beforeW = g.purse();
    const okW = g.buyWeapon(w.id);
    check("期間限定武器は表示価格どおり支払い装備される",
      okW && beforeW - g.purse() === w.price &&
        g.save.ownedWeapons.includes(w.id) &&
        g.save.weapon === w.id,
      `${w.name} 表示=${w.price} 支払=${beforeW - g.purse()}`);
  }
  // まとめ買い: 合計＝表示価格の合計、所持は減らず装備維持
  const g2 = makeGame((s) => {
    s.coins = 900_000_000;
    s.cleared = [1, 2]; s.shopUnlockedEver = true;
  });
  const wornBefore = g2.save.skin;
  const ownedBefore = g2.save.ownedSkins.length;
  const purseBefore = g2.purse();
  const bulk = g2.buyShelfBulk("skin");
  const paidBulk = purseBefore - g2.purse();
  check("棚のまとめ買いは表示価格の合計どおりで所持が減らない",
    bulk.count > 0 && paidBulk === bulk.total &&
      g2.save.ownedSkins.length === ownedBefore + bulk.count &&
      g2.save.skin === wornBefore,
    `点数=${bulk.count} 合計=${bulk.total} 支払=${paidBulk}`);
}

// ---- 3. 試し跳びの庭: 最終階クリア後のみ・結晶・復帰 ----
{
  const fresh = makeGame();
  fresh.enterPractice();
  const door = fresh.scene.doors.find(
    (d: any) => d.kind === "practice");
  fresh.px = door.x - 17; fresh.py = door.y - 44;
  fresh.grounded = true;
  check("未クリアでは試し跳びの庭へ入れず入口も反応しない",
    fresh.inPractice === false &&
      fresh.practiceUnlocked() === false &&
      fresh.findNearDoor() !== door, "");
  const g = makeGame((s) => {
    s.crown = true; s.summitClears = 1;
    s.cleared = [1, 2, 3, 4, 5, 6];
  });
  const gDoor = g.scene.doors.find(
    (d: any) => d.kind === "practice");
  g.px = gDoor.x - 17; g.py = gDoor.y - 44; g.grounded = true;
  const near = g.findNearDoor();
  g.enterPractice();
  const anchors = g.ropeAnchors().filter(
    (a: any) => [1500, 2300, 3100, 3900, 4700, 5500]
      .includes(a.x));
  // 結晶コース: 結晶の近くで攻撃ボタン＝ロープが掛かる
  const a0 = anchors[0];
  g.px = a0.x - 17; g.py = a0.y + 300; g.vx = 0; g.vy = 0;
  g.grounded = false; g.fireCd = 0; g.ropeCdUntil = 0;
  g.tryFire();
  const roped = !!g.ropeAnchor;
  // 東へ進んでから集いの広間へ戻る
  g.ropeAnchor = null;
  g.px = 5600; g.py = g.py;
  g.returnToWorkshop();
  check("最終階クリア後は庭へ入り結晶に掛けて戻れる",
    near === gDoor && anchors.length === 6 && roped &&
      g.inPractice === false && g.px === 470,
    `入口=${near?.label ?? "なし"} 結晶=${anchors.length} ロープ=${roped} 復帰x=${g.px}`);
  // 転生後（星冠は戻るが頂上クリア記録は残る）も入口が出る
  const g3 = makeGame((s) => {
    s.crown = false; s.summitClears = 1; s.rebirths = 1;
    s.rebirthUnlockedEver = true;
  });
  g3.emitHud();
  check("転生後も試し跳びの庭の開放が画面側へ伝わる",
    g3.practiceUnlocked() === true &&
      lastHud?.practiceUnlocked === true &&
      app.includes("hud?.practiceUnlocked"),
    `hud.practiceUnlocked=${lastHud?.practiceUnlocked}`);
}

// ---- 4. 決闘CPU戦: 発見済みで1階入口から決着・復帰 ----
{
  const fresh = makeGame((s) => {
    s.cleared = [1, 2]; s.discovered = [1, 2];
  });
  check("2階クリア直後（未発見）は決闘が開かない",
    fresh.duelFound() === false &&
      fresh.duelUnlocked() === false &&
      fresh.enterCpuArena(0) === false &&
      fresh.inArena === false, "");
  const weaponRich = makeGame((s) => {
    s.cleared = [1, 2]; s.shopUnlockedEver = true;
    s.ownedWeapons = ["pachinko", "bokken", "yumi"];
  });
  check("武器所持だけでは決闘が開かない",
    weaponRich.duelFound() === false &&
      weaponRich.duelUnlocked() === false, "");
  const g = makeGame((s) => {
    s.cleared = [1, 2, 3]; s.discovered = [1, 2, 3];
    s.duelFoundEver = true; s.coins = 100_000;
  });
  const hallDoor = g.scene.doors.find((d: any) => d.hallDuel);
  g.px = hallDoor.x - 17; g.py = hallDoor.y - 44;
  g.grounded = true;
  const near = g.findNearDoor();
  const started = g.enterCpuArena(0);
  // 決着まで: 自分のKOを目標へ進め、決着判定と復帰を通す
  g.myMatchKills = g.matchTarget();
  g.checkCpuMatchEnd();
  const banner = g.banner;
  const over = g.matchOver;
  g.flyToHall();
  check("発見済みは1階入口からCPU戦が決着し集いの広間へ戻る",
    near === hallDoor && started && over &&
      banner === "勝利！" && g.inArena === false &&
      g.district === "集いの広間" && g.px === 470,
    `banner=${banner} district=${g.district}`);
}

// ---- 5. 未開放の文言漏れ（説明文・棚・案内・手引き） ----
{
  check("案内広場のキー説明に未開放の名前を出さない",
    !app.includes(
      "<li>武器の攻撃：Fキー／Cキー（決闘と試し跳びの庭だけ）</li>") &&
      app.includes("hud?.duelFound") &&
      app.includes("hud?.practiceUnlocked"),
    "");
  check("手引きに未開放の決闘・転生を出さない",
    app.includes('{hud?.rebirthUnlocked ? "転生すれば値段も元に戻る。" : ""}') &&
      app.includes('{hud?.duelFound ? "ただし決闘の試合中だけは使えない。" : ""}') &&
      app.includes('{hud?.duelFound ? "スタンプは決闘のあいさつ用も増えた。" : ""}') &&
      !app.includes("オンライン決闘・チャット・") &&
      app.includes('{hud?.duelFound ? "決闘中はF／左クリックで攻撃、Rで武器持ち替え、決闘以外のRはコースのやり直し、" : "Rはコースのやり直し、"}'),
    "");
  check("共有版の案内に未発見の決闘を出さない",
    !app.includes("・ショップ・機械決闘は") &&
      !app.includes("塔と機械決闘は全部遊べる") &&
      !app.includes("ショップ・機械決闘が全部遊べる"),
    "");
  check("ショップ棚の説明に未発見の決闘を出さない",
    !app.includes("決闘中はRキー（スマホは持ち替えボタン）で持ち替える") &&
      app.includes('{hud?.duelFound ? "キャラには決闘の性能（HP・攻撃・被ダメージ）もついている。" : ""}') &&
      !gameSrc.includes('desc: "決闘場でも映える"') &&
      app.includes("hud?.duelFound ? ` ${duelStatsText(skin)}`"),
    "");
  check("遊び広場・討伐戦の説明に未開放の名前を出さない",
    !playUi.includes("武器は決闘と共通") &&
      !playUi.includes("試し跳びの庭では全武器を試し使いできる") &&
      !pveUi.includes("決闘と共通の武器を2つまで持てる") &&
      !pveUi.includes("試し跳びの庭では全武器を試し使いできる") &&
      !playTs.includes("決闘と共通の武器") &&
      !playTs.includes("転生しても残る永続強化"),
    "");
  check("ギャンブル限定武器の排出文に未開放の名前を出さない",
    !gameSrc.includes("決闘で使えて、転生しても残る") &&
      gameSrc.includes("this.duelFound()"),
    "");
  const fresh = makeGame();
  fresh.emitHud();
  check("新規状態のHUDに未開放フラグが立たない",
    lastHud?.duelFound === false &&
      lastHud?.duelUnlocked === false &&
      lastHud?.rebirthUnlocked === false &&
      lastHud?.practiceUnlocked === false,
    `duelFound=${lastHud?.duelFound} rebirth=${lastHud?.rebirthUnlocked} practice=${lastHud?.practiceUnlocked}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
