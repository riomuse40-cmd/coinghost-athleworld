// 検査61巡目（カート境界値・極端な状態深掘り、SPEC-2026-12-24.3）
//   bun sim/main-inspection-round61-2026-12-29-sim.ts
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
  getComputedStyle: () => ({ getPropertyValue: () => "" }), scrollTo() {}, scrollX: 0, scrollY: 0 };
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
const R: any = await import("../client/src/race.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};

const ui = fs.readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true, cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}
const server = fs.readFileSync(new URL("../server/src/actions.ts", import.meta.url), "utf8");

// 購入境界: 所持0・ちょうど足りる・1枚足りない・巨大数。
// 買えないときは理由表示の配線があり、所持は負にならず
// 二重に引かれない（緑のカート 50,000枚）
{
  const g0 = mk(0);
  check("buy-zero-coins", g0.buyRaceGear("kart", "emerald") === false &&
    g0.purse() === 0 && !g0.save.ownedRaceKarts.includes("emerald"),
    `purse=${g0.purse()}`);
  const gExact = mk(50000);
  const okExact = gExact.buyRaceGear("kart", "emerald");
  const again = gExact.buyRaceGear("kart", "emerald");
  check("buy-exact-price", okExact === true && again === true &&
    gExact.purse() === 0 &&
    gExact.save.ownedRaceKarts.filter((x: string) => x === "emerald").length === 1,
    `purse=${gExact.purse()}`);
  const gShort = mk(49999);
  check("buy-one-short", gShort.buyRaceGear("kart", "emerald") === false &&
    gShort.purse() === 49999 &&
    !gShort.save.ownedRaceKarts.includes("emerald"),
    `purse=${gShort.purse()}`);
  const gHuge = mk(0, { coins: 1e295, coinExp: 100000 });
  const before = gHuge.save.coinExp;
  const okHuge = gHuge.buyRaceGear("kart", "rainbow");
  gHuge.buyRaceGear("kart", "rainbow");
  check("buy-huge-purse", okHuge === true &&
    gHuge.save.ownedRaceKarts.filter((x: string) => x === "rainbow").length === 1 &&
    gHuge.save.coins > 0 && gHuge.save.coinExp === before &&
    Number.isFinite(gHuge.purse()) && gHuge.purse() > 0,
    `coins=${gHuge.save.coins} exp=${gHuge.save.coinExp}`);
  check("buy-shortfall-reason-wired",
    ui.includes("枚足りない") && ui.includes("（不足）"));
}

// 記録の端: 0・同タイム・壊れた値で表示と実状態が一致。
// 秒の繰り上がりで「0:60.00」にならない
{
  const t = R.raceTimeText;
  check("time-text-edges", typeof t === "function" &&
    t(0) === "0:00.00" && t(59.999) === "1:00.00" &&
    t(119.999) === "2:00.00" && t(61.5) === "1:01.50" &&
    t(-3) === "0:00.00" && t(NaN) === "0:00.00" &&
    t(Infinity) === "0:00.00",
    typeof t === "function" ? `${t(59.999)} ${t(119.999)}` : "no raceTimeText");
  const rec = (time: number) => ({ time, bestLap: time / 3,
    lapTimes: [time / 3, time / 3, time / 3], samples: [],
    skin: "akagitsune", kart: "standard", name: "x", at: 1, dnf: false });
  const prev = rec(90);
  const tie = R.taBestUpdate(prev, rec(90));
  const zero = R.taBestUpdate(undefined, rec(0));
  const neg = R.taBestUpdate(prev, rec(-5));
  const nan = R.taBestUpdate(prev, rec(NaN));
  check("ta-tie-and-zero", tie.isBest === false && tie.best.time === 90 &&
    zero.isBest === false && zero.best === undefined &&
    neg.isBest === false && neg.best.time === 90 &&
    nan.isBest === false && nan.best.time === 90,
    `tie=${tie.isBest} zero=${zero.isBest}`);
  const raceRank = server.slice(server.indexOf("getRaceRanking:"),
    server.indexOf("getRaceGhost:"));
  check("ranking-tie-rank-server",
    raceRank.includes("const rankOf = (time: number) =>") &&
    raceRank.includes("rank: rankOf(r.time),") &&
    !raceRank.includes("rank: i + 1,") &&
    !raceRank.includes("myIdx + 1"));
}

// 順位の端: 同距離・同ゴール時刻では順位が跳ねず、
// 報酬は順位0・9位・壊れた値でも有限で表示と一致する
{
  const s = R.createRace("stardust", "gp", 7);
  for (const c of s.cpus) { c.dist = s.player.dist; c.finishedAt = 0; }
  const tiePlace = R.playerPlace(s);
  s.player.finishedAt = 100;
  for (const c of s.cpus) c.finishedAt = 100;
  const tieFinish = R.playerPlace(s);
  check("place-ties", tiePlace === 1 && tieFinish === 1,
    `tie=${tiePlace} finish=${tieFinish}`);
  check("reward-edges",
    R.raceReward(1, 0) === 12000 && R.raceReward(8, 0) === 1000 &&
    R.raceReward(0, 0) === 1000 && R.raceReward(9, 0) === 1000 &&
    R.raceReward(NaN, 0) === 1000 && R.raceReward(1.9, 0) === 12000 &&
    R.raceReward(1, NaN) === 12000 && R.raceReward(1, -3) === 12000 &&
    R.raceReward(1, 99) === 12000 * 32 &&
    Number.isFinite(R.raceReward(Infinity, Infinity)),
    `p0=${R.raceReward(0, 0)} nan=${R.raceReward(1, NaN)}`);
}

// 設定値・画面寸法の端: 音量0/100の配線、画質の両端、
// 寸法0・巨大・壊れた値でも描画計画が有限で入口へ戻れる
{
  check("volume-ends-wired",
    ui.includes("Math.max(0, Math.round(props.volume * 100 - 10) / 100)") &&
    ui.includes("Math.min(1, Math.round(props.volume * 100 + 10) / 100)") &&
    ui.includes("コース選択へ戻る"));
  const plans = [
    R.kartRenderPlan("light", "light", 390, 590, 1, true),
    R.kartRenderPlan("max4k", "pretty", 390, 844, 2, false),
    R.kartRenderPlan("max4k", "pretty", 7680, 4320, 2, false),
    R.kartRenderPlan("normal", "normal", 0, 0, 0, false),
    R.kartRenderPlan("normal", "normal", NaN, Infinity, NaN, false),
    R.kartRenderPlan("high", "pretty", 1, 1, 100, false),
    R.kartRenderPlan("follow", "performance", 320, 480, 1, true),
  ];
  check("render-plan-edges", plans.every((p: any) =>
    Number.isFinite(p.scale) && p.scale > 0 &&
    Number.isFinite(p.width) && p.width >= 2 &&
    Number.isFinite(p.height) && p.height >= 2),
    plans.map((p: any) => `${p.width}x${p.height}`).join(" "));
  const init = R.kartInitialScale("high", plans[5], NaN, Infinity);
  check("initial-scale-broken-size",
    Number.isFinite(init) && init > 0, `init=${init}`);
  check("quality-ends", R.KART_QUALITY_OPTIONS[0].id === "follow" &&
    R.KART_QUALITY_OPTIONS[R.KART_QUALITY_OPTIONS.length - 1].id === "max4k");
}

console.log(`\nround61: ${pass} pass / ${fail} fail`);
if (fail) process.exit(1);
