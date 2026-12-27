// Clothes follow + face-visibility proof (2026-12-22,
// SPEC-2026-12-22.1 slice 1): every hat and outfit,
// measured by driving the shipped Game headlessly (stub
// canvas/DOM, the shop-patrol-sim pattern) plus geometry
// asserts on the shipped draw coordinates in game.ts.
//
//   bun sim/clothes-patrol-sim.ts
//
// Checks:
//   buy     - every hat/outfit: one coin short refuses
//             and spends 0, exact tag price buys, equips
//             and lands in ownership; re-buying an owned
//             piece charges nothing. Seasonal pieces
//             (2026-12-28 reds): outside their window an
//             unowned piece refuses at full price and
//             spends 0, inside the window the exact tag
//             buys and equips, and an owned piece stays
//             wearable for free outside the window. The
//             clock is pinned per case, so the verdict
//             never depends on the day the sim runs.
//   jump    - gear jump total (skin+pet+effect+hat+
//             outfit) never exceeds the +8% cap, for
//             every hat x outfit pairing at max others
//   follow  - run / jump / dash / glide / wallkick: the
//             wardrobe is painted inside the body's own
//             transform, hat tilt/lift stay bounded, the
//             torso stays centred on the body, legs and
//             arms carry the cloth through each pose
//   face    - in all five poses no hat shape reaches the
//             eye or nose, and the outfit top stays
//             below the eye line
//   rebirth - ownership, equipped pieces and gear effect
//             survive rebirth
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
  save.cleared = [1, 2];
  save.shopUnlockedEver = true;
  if (mutate) mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
const fund = (g: any, coins: number) => {
  g.save.coins = coins;
  g.save.coinExp = 0;
};
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// Pinned clock: seasonNow() reads the global Date at call
// time, so swapping it moves the shop in and out of each
// season window without touching the shipped windows.
const RealDate = Date;
let fakeNow: number | null = null;
class FakeDate extends RealDate {
  constructor(...a: any[]) {
    super(...(a.length ? a : [fakeNow ?? RealDate.now()]));
  }
  static now() { return fakeNow ?? RealDate.now(); }
}
(globalThis as any).Date = FakeDate;
const setDate = (y: number, m: number, d: number) => {
  fakeNow = new RealDate(y, m - 1, d, 12).getTime();
};
const clearDate = () => { fakeNow = null; };
// One date inside each window, and 2026-12-28, which is
// outside all four (クリスマス 12/20-26 has closed, 新春
// opens 1/1). Window edges are asserted directly below.
const SEASON_IN: Record<string, [number, number, number]> = {
  christmas: [2026, 12, 25], halloween: [2026, 10, 28],
  newyear: [2027, 1, 3], sakura: [2027, 4, 1],
};
const SEASON_OUT: [number, number, number] = [2026, 12, 28];

// ---- buy: every hat and outfit, tag price = paid ----
{
  const g = makeGame();
  let rows = 0;
  for (const [kind, defs, buy, ownedKey, equipKey] of [
    ["hat", G.HATS, (id: string) => g.buyHat(id),
     "ownedHats", "hat"],
    ["outfit", G.OUTFITS, (id: string) => g.buyOutfit(id),
     "ownedOutfits", "outfit"],
  ] as const) {
    for (const def of defs) {
      rows++;
      g.save[ownedKey] = g.save[ownedKey]
        .filter((id: string) => id !== def.id);
      if (def.season) {
        // Outside the window the full tag still refuses:
        // no sale, no spend, no ownership, no equip change.
        setDate(...SEASON_OUT);
        const equipBefore = g.save[equipKey];
        fund(g, def.price);
        const closed = buy(def.id);
        check(`${kind} ${def.name} 期間外は買えない・支払0`,
          closed === false && g.purse() === def.price &&
            !g.save[ownedKey].includes(def.id) &&
            g.save[equipKey] === equipBefore,
          `season=${def.season} price=${def.price} purse=${g.purse()} equip=${g.save[equipKey]}`);
        check(`${kind} ${def.name} 期間外は一覧に出ない・所持すれば出る`,
          G.seasonalVisible(def, new RealDate(2026, 11, 28), false) === false &&
            G.seasonalVisible(def, new RealDate(2026, 11, 28), true) === true,
          `season=${def.season}`);
        setDate(...(SEASON_IN[def.season] as [number, number, number]));
      }
      if (def.price > 0) {
        fund(g, def.price - 1);
        const refused = buy(def.id);
        check(`${kind} ${def.name} 不足時拒否・支払0`,
          refused === false && g.purse() === def.price - 1 &&
            !g.save[ownedKey].includes(def.id),
          `price=${def.price} purse=${g.purse()}`);
      }
      fund(g, def.price);
      const bought = buy(def.id);
      check(`${kind} ${def.name} 表示価格=支払い・所持と装備に反映`,
        bought === true && g.purse() === 0 &&
          g.save[ownedKey].includes(def.id) &&
          g.save[equipKey] === def.id,
        `price=${def.price} purse=${g.purse()} equip=${g.save[equipKey]}`);
      if (def.season) {
        // Owned in season, worn out of season: picking it
        // again equips it and charges nothing.
        setDate(...SEASON_OUT);
        g.save[equipKey] = "none";
      }
      fund(g, 12345);
      const again = buy(def.id);
      check(`${kind} ${def.name} 所持済み再購入は無課金${def.season ? "・期間外でも着用できる" : ""}`,
        again === true && g.purse() === 12345 &&
          g.save[equipKey] === def.id,
        `purse=${g.purse()} equip=${g.save[equipKey]}`);
      clearDate();
    }
  }
  console.log(`row 帽子${G.HATS.length}種+衣装${G.OUTFITS.length}種=${rows}品を購入実証`);
  check("購入入口の表示価格配線",
    appSrc.includes("帽子") && appSrc.includes("服装") &&
      appSrc.includes("seasonalVisible(hat, new Date()") &&
      appSrc.includes("seasonalVisible(outfit, new Date()"),
    "ショップの帽子・服装棚は期間外の未所持品を出さない");
  // Window edges, straight from the shipped seasonOf:
  // the day before and after each window is closed.
  const edge = (y: number, m: number, d: number) =>
    G.seasonOf(new RealDate(y, m - 1, d, 12));
  check("季節の窓の境界",
    edge(2026, 12, 19) === null && edge(2026, 12, 20) === "christmas" &&
      edge(2026, 12, 26) === "christmas" && edge(2026, 12, 27) === null &&
      edge(2026, 10, 24) === null && edge(2026, 10, 25) === "halloween" &&
      edge(2026, 10, 31) === "halloween" && edge(2026, 11, 1) === null &&
      edge(2026, 12, 31) === null && edge(2027, 1, 1) === "newyear" &&
      edge(2027, 1, 7) === "newyear" && edge(2027, 1, 8) === null &&
      edge(2027, 3, 24) === null && edge(2027, 3, 25) === "sakura" &&
      edge(2027, 4, 10) === "sakura" && edge(2027, 4, 11) === null,
    "クリスマス12/20-26・南瓜夜10/25-31・新春1/1-7・桜3/25-4/10");
  // Broken inputs must stay red: an unknown id never
  // sells, and a window shifted by one day disagrees
  // with the shipped boundary.
  fund(g, 999999999);
  check("壊した入力: 知らない品は買えず支払0",
    g.buyHat("no-such-hat") === false &&
      g.buyOutfit("no-such-outfit") === false &&
      g.purse() === 999999999,
    `purse=${g.purse()}`);
  const shifted = (d: Date) =>
    d.getMonth() === 11 && d.getDate() >= 21 && d.getDate() <= 27
      ? "christmas" : null;
  check("壊した入力: 1日ずれた窓は境界判定で落ちる",
    shifted(new RealDate(2026, 11, 20, 12)) !== edge(2026, 12, 20) &&
      shifted(new RealDate(2026, 11, 27, 12)) !== edge(2026, 12, 27),
    "窓をずらす変更は上の境界assertが赤にする");
  // Other purchase paths obey the same window: shelf
  // bulk-buy outside the season skips the seasonal hat
  // and outfit, inside クリスマス it includes both at
  // tag price; the locker equip path (setHat/setOutfit)
  // wears an owned seasonal piece outside its window.
  {
    const b = makeGame();
    setDate(...SEASON_OUT);
    fund(b, 2_000_000_000);
    const bulkOut = b.buyShelfBulk("hat");
    const bulkOutfit = b.buyShelfBulk("outfit");
    check("まとめ買いでも期間外の季節品は買えない",
      !b.save.ownedHats.includes("seiya-boshi") &&
        G.OUTFITS.filter((o: any) => o.season)
          .every((o: any) => !b.save.ownedOutfits.includes(o.id)),
      `hatBulk=${bulkOut.count}点 outfitBulk=${bulkOutfit.count}点 purse=${b.purse()}`);
    const c = makeGame();
    setDate(2026, 12, 25);
    fund(c, 2_000_000_000);
    c.buyShelfBulk("hat");
    c.buyShelfBulk("outfit");
    check("まとめ買いでも期間内のクリスマス品は買える",
      c.save.ownedHats.includes("seiya-boshi") &&
        c.save.ownedOutfits.includes("seiya-seifuku") &&
        !c.save.ownedOutfits.includes("kabocha-yakaifuku"),
      `hats=${c.save.ownedHats.length} outfits=${c.save.ownedOutfits.length} purse=${c.purse()}`);
    setDate(...SEASON_OUT);
    c.save.hat = "none";
    c.save.outfit = "none";
    c.setHat("seiya-boshi");
    c.setOutfit("seiya-seifuku");
    check("ロッカー着用は期間外でも所持した季節品を着られる",
      c.save.hat === "seiya-boshi" &&
        c.save.outfit === "seiya-seifuku",
      `equip=${c.save.hat}/${c.save.outfit}`);
    clearDate();
  }
}

// ---- jump cap: +8% for every hat x outfit at max others ----
{
  const g = makeGame();
  const maxJump = (defs: any[]) =>
    defs.reduce((a, d) => (d.stats.jump > a.stats.jump ? d : a), defs[0]);
  g.save.skin = maxJump(G.SKINS).id;
  g.save.pet = maxJump(G.PETS).id;
  g.save.effect = maxJump(G.EFFECTS).id;
  let worst = 0;
  let worstPair = "";
  for (const hat of G.HATS) {
    for (const outfit of G.OUTFITS) {
      g.save.hat = hat.id;
      g.save.outfit = outfit.id;
      const jump = g.gearStats().jump;
      if (jump > worst) {
        worst = jump;
        worstPair = `${hat.name}+${outfit.name}`;
      }
    }
  }
  const rawMax = maxJump(G.SKINS).stats.jump +
    maxJump(G.PETS).stats.jump + maxJump(G.EFFECTS).stats.jump +
    maxJump(G.HATS).stats.jump + maxJump(G.OUTFITS).stats.jump;
  console.log(
    `row 跳躍生合計最大=${rawMax}% 上限適用後=${worst}% (${worstPair})`);
  check("跳躍能力合計は+8%を超えない",
    G.JUMP_CAP === 8 && worst <= 8,
    `JUMP_CAP=${G.JUMP_CAP} worst=${worst}`);
  check("跳躍上限の配線",
    gameSrc.includes("JUMP_CAP, a.jump + b.jump + c.jump + d.jump + e.jump,"),
    "gearStatsが5部位合計へ上限をかける");
}

// ---- follow + face geometry, five poses ----
// Body-local coordinates from drawCharacter/drawWardrobe:
// head centre ~(1,-9), eye centre (6.5,-12) rx2.7 ry3.4,
// nose tip (16.2,-6). Hats paint around origin
// (1,-21+hatLift) rotated by -0.06+hatTilt; the table
// below is each hat shape's lowest local y at the eye
// column (local x=5.5), read from the shipped path
// coordinates (brim ellipses, band curves and petal
// rings evaluated at that column, not their global
// lowest point at the sides or centre).
// seiya-boshi: fur brim ellipse centre (0,0.2) rx15.5
// ry4.6 at x=5.5 gives 0.2+4.6*sqrt(1-(5.5/15.5)^2)=4.5.
// ginga-kanmuri: lower rim curve (-12,3)-(0,6)-(12,3)
// at x=5.5 gives y=4.2. Both were missing from this
// table (default 0 hid them); completeness is asserted
// below so a new hat can never slip in unmeasured.
const HAT_BOTTOM: Record<string, number> = {
  none: -Infinity, cap: 2.1, straw: 4.3, ribbon: 0.4,
  hood: 25, wizard: 4.9, helmet: 3.4, pirate: -2,
  flower: -1.5, crownmini: 4.4, halo: -3.4,
  "seiya-boshi": 4.5, "ginga-kanmuri": 4.2,
};
// hood drapes fall beside the cheeks at |x|>=10.5, so
// over the eye column its ring bottom is the arc itself:
// centre (0.5,9.5) r14.6 lineWidth6.4, top arc only
const HOOD_EYE_BOTTOM = 9.5 - (14.6 - 3.2);
// Glide tilt/lift come from the shipped glidePoseForBlend
// extremes (rising b=-1, descending b=+1) through the
// drawWardrobe formula tilt=-0.18+gp.hatTilt, lift=
// gp.hatLift, instead of the old fixed mid-glide values.
const glideUp = G.glidePoseForBlend(-1);
const glideDown = G.glidePoseForBlend(1);
const POSES = [
  { pose: "run", tilt: 0.09, lift: 0, torsoY: 7.6, torsoRy: 11.2 },
  { pose: "jump", tilt: -0.12, lift: -1.4, torsoY: 7.6, torsoRy: 11.2 },
  { pose: "dash", tilt: -0.3, lift: 0, torsoY: 7, torsoRy: 10.6 },
  { pose: "glide-rising", tilt: -0.18 + glideUp.hatTilt,
    lift: glideUp.hatLift, torsoY: 6.8, torsoRy: 11 },
  { pose: "glide-descending", tilt: -0.18 + glideDown.hatTilt,
    lift: glideDown.hatLift, torsoY: 6.8, torsoRy: 11 },
  { pose: "wallkick", tilt: 0, lift: 0, torsoY: 7.6, torsoRy: 11.2 },
] as const;
const EYE = { x: 6.5, y: -12, top: -15.4 };
{
  // Wardrobe paints inside the body's transform. The
  // calls gained a glide-pose argument and line breaks
  // since this sim was written (the old single-line
  // strings are the stale reds), so match the shipped
  // call shape directly. Each detector is also run on
  // a broken copy of the source and must go red there.
  const wardrobeWiring = (src: string) => {
    const charStart = src.indexOf("private drawCharacter(");
    const outfitCall = src.search(
      /this\.drawWardrobe\(hatId, outfitId, outline, pose, runPhase, skin,\s*"outfit", glidePose \? gp : undefined\);/);
    const hatCall = src.search(
      /this\.drawWardrobe\(hatId, outfitId, outline, pose, runPhase, skin,\s*"hat", glidePose \? gp : undefined\);/);
    return charStart >= 0 && outfitCall > charStart &&
      hatCall > outfitCall &&
      src.includes("ctx.translate(x + PW / 2, y + PH / 2);") &&
      src.includes("ctx.translate(0, bob);");
  };
  check("衣装・帽子は体の変換の中で描かれる",
    wardrobeWiring(gameSrc),
    "体の移動・向き・上下動へそのまま追従");
  check("壊した入力: 滑空引数を落とした衣装呼び出しは落ちる",
    !wardrobeWiring(gameSrc.replace(
      '"outfit", glidePose ? gp : undefined', '"outfit"')),
    "配線判定は呼び出し形の後退を赤にする");
  const hatMotionWiring = (src: string) =>
    /const hatTilt = gp \? -0\.18 \+ gp\.hatTilt\s*: pose === "dash" \? -0\.3/.test(src) &&
    /const hatLift = gp \? gp\.hatLift\s*: pose === "fall" \? -3\.2/.test(src) &&
    src.includes("ctx.translate(1, -21 + hatLift);");
  check("帽子の傾き・浮きの配線",
    hatMotionWiring(gameSrc),
    "滑空はgp追従、それ以外は動作ごとの傾きと浮きが頭基準の小さな範囲");
  check("壊した入力: 帽子の頭基準をずらすと落ちる",
    !hatMotionWiring(gameSrc.replace(
      "ctx.translate(1, -21 + hatLift);",
      "ctx.translate(1, -14 + hatLift);")),
    "帽子が顔へ下がる変更は赤になる");
  const legWiring = (src: string) =>
    src.includes('else if (pose === "wallkick") { leg(-13, 2, 0.9); leg(5, 9, -0.75); }') &&
    src.includes('else if (pose === "dash") { leg(-13, 6, 1.15); leg(-4, 2, 0.85); }') &&
    src.includes("leg(-12, gp.legFrontLift, gp.legFrontRot);") &&
    src.includes("leg(-3, gp.legBackLift, gp.legBackRot);") &&
    src.includes("clothing rides the leg itself");
  check("脚・腕の衣装が動作に追従する配線",
    legWiring(gameSrc),
    "裾・袖は脚と腕の回転に乗り、滑空の脚は上昇・下降で角度が変わる");
  check("壊した入力: 滑空の脚を固定値へ戻すと落ちる",
    !legWiring(gameSrc.replace(
      "leg(-12, gp.legFrontLift, gp.legFrontRot);",
      "leg(-12, 4, 0.95);")),
    "滑空の脚追従を落とす変更は赤になる");
  check("帽子の幾何表は全帽子を覆う",
    G.HATS.every((h: any) => h.id in HAT_BOTTOM),
    `hats=${G.HATS.length} table=${Object.keys(HAT_BOTTOM).length}`);

  for (const p of POSES) {
    let worstHatY = -Infinity;
    let worstHat = "";
    for (const hat of G.HATS) {
      const bottom = hat.id === "hood"
        ? HOOD_EYE_BOTTOM : (HAT_BOTTOM[hat.id] ?? 0);
      if (!Number.isFinite(bottom)) continue;
      // rotate the lowest point at the eye column around
      // the hat origin (1,-21+lift) by the pose tilt
      const ang = -0.06 + p.tilt;
      const dx = EYE.x - 1;
      const y = -21 + p.lift +
        dx * Math.sin(ang) + bottom * Math.cos(ang);
      if (y > worstHatY) { worstHatY = y; worstHat = hat.name; }
    }
    const outfitTop = p.torsoY - p.torsoRy;
    console.log(
      `row ${p.pose} 帽子最下端=${worstHatY.toFixed(1)} (${worstHat}) ` +
      `目の上端=${EYE.top} 衣装上端=${outfitTop.toFixed(1)}`);
    check(`${p.pose} 帽子が目を覆わない`,
      worstHatY < EYE.top,
      `hatBottom=${worstHatY.toFixed(1)} eyeTop=${EYE.top}`);
    check(`${p.pose} 衣装が目を覆わない`,
      outfitTop > EYE.y,
      `outfitTop=${outfitTop.toFixed(1)} eyeY=${EYE.y}（衣装は目の下から）`);
    check(`${p.pose} 追従ずれが許容内`,
      (p.pose.startsWith("glide")
        ? p.tilt >= -0.34 - 1e-9 && p.tilt <= -0.02 + 1e-9 &&
          p.lift >= -2.3 - 1e-9 && p.lift <= 1.5 + 1e-9
        : Math.abs(p.tilt) <= 0.3 && Math.abs(p.lift) <= 3.2),
      `tilt=${p.tilt.toFixed(2)} lift=${p.lift.toFixed(2)}`);
  }
}

// ---- rebirth: ownership, equipped, effect survive ----
{
  const g = makeGame((s) => {
    s.cleared = [1, 2, 3, 4, 5, 6, 7];
    s.crown = true;
    s.rebirthUnlockedEver = true;
    s.lifeEarned = 400_000_000;
  });
  fund(g, 1_000_000_000);
  // Seasonal pieces are bought inside their own window;
  // buying them on an arbitrary day is exactly the red
  // this section used to report.
  for (const hat of G.HATS) {
    if (hat.season) setDate(...(SEASON_IN[hat.season] as [number, number, number]));
    g.buyHat(hat.id);
    clearDate();
  }
  for (const outfit of G.OUTFITS) {
    if (outfit.season) setDate(...(SEASON_IN[outfit.season] as [number, number, number]));
    g.buyOutfit(outfit.id);
    clearDate();
  }
  // Wear the クリスマス pair outside its window, so the
  // rebirth check covers a worn seasonal piece too.
  setDate(...SEASON_OUT);
  g.buyHat("seiya-boshi");
  g.buyOutfit("seiya-seifuku");
  clearDate();
  const hatBefore = g.save.hat;
  const outfitBefore = g.save.outfit;
  const gearBefore = g.gearStats();
  const rebirthed = g.rebirth();
  const gearAfter = g.gearStats();
  check("転生後も全帽子・全衣装の所持と装備が残る",
    rebirthed &&
      G.HATS.every((h: any) => g.save.ownedHats.includes(h.id)) &&
      G.OUTFITS.every((o: any) => g.save.ownedOutfits.includes(o.id)) &&
      g.save.hat === hatBefore && g.save.outfit === outfitBefore,
    `hats=${g.save.ownedHats.length}/${G.HATS.length} ` +
    `outfits=${g.save.ownedOutfits.length}/${G.OUTFITS.length} ` +
    `equip=${g.save.hat}/${g.save.outfit}`);
  check("転生後も装備能力が残る",
    gearAfter.jump === gearBefore.jump &&
      gearAfter.speed === gearBefore.speed &&
      gearAfter.coin === gearBefore.coin,
    `jump ${gearBefore.jump}->${gearAfter.jump} ` +
    `speed ${gearBefore.speed}->${gearAfter.speed} ` +
    `coin ${gearBefore.coin}->${gearAfter.coin}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
