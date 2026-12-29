// 検査45巡目（カート購入・設定・記録深掘り）
//   bun sim/main-inspection-round45-2026-12-29-sim.ts
//   bun sim/main-inspection-round44-2026-12-29-sim.ts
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
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true, cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// 購入連打・所持金不足・装備切替
{
  const g = mk(60000);
  const before = g.purse();
  let ok = 0;
  for (let i = 0; i < 20; i++) if (g.buyRaceGear("kart", "emerald")) ok++;
  check("buy-spam-once", g.purse() === before - 50000 && g.save.ownedRaceKarts.filter((x: string) => x === "emerald").length === 1,
    `purse=${g.purse()} ok=${ok}`);
  check("buy-equips", g.save.raceKart === "emerald");
  g.setRaceGear("kart", "standard");
  check("equip-switch-back", g.save.raceKart === "standard");
  g.setRaceGear("kart", "emerald");
  check("equip-switch-again", g.save.raceKart === "emerald");
  check("equip-unowned-refused", g.setRaceGear("kart", "gold") === false && g.save.raceKart === "emerald");
  const poor = mk(100);
  check("insufficient-refused", poor.buyRaceGear("kart", "emerald") === false && poor.purse() === 100 && !poor.save.ownedRaceKarts.includes("emerald"));
  check("unknown-gear-refused", poor.buyRaceGear("kart", "bogus") === false && poor.purse() === 100);
  const exact = mk(50000);
  check("exact-price-buys", exact.buyRaceGear("kart", "emerald") === true && exact.purse() === 0);
  check("no-negative-after", exact.buyRaceGear("tire", "bogus") === false && exact.purse() >= 0);
}

// 画質・音量を繰り返し変えて保持
{
  const g = mk(1000);
  for (const q of ["light", "max4k", "normal", "high", "follow", "max4k", "light"]) g.setKartQuality(q);
  check("kart-quality-repeat", g.save.kartQuality === "light", g.save.kartQuality);
  for (const v of [0, 1, 0.5, 2, -1, Number.NaN]) g.setVolume(v);
  check("volume-clamped", g.save.volume >= 0 && g.save.volume <= 1 && Number.isFinite(g.save.volume), `v=${g.save.volume}`);
  const n = G.normalizeSave(JSON.parse(JSON.stringify({ ...G.defaultSave(), kartQuality: "bogus", volume: "loud" })));
  check("broken-settings-normalized", n.kartQuality === "follow" && n.volume === 1);
}

// 壊れた記録値で画面・更新が壊れない（45巡目失点）
{
  check("sanitize-string-time", R.sanitizeTaBest({ time: "abc", samples: [] }) === undefined);
  check("sanitize-negative-time", R.sanitizeTaBest({ time: -5, samples: [] }) === undefined);
  check("sanitize-nan-time", R.sanitizeTaBest({ time: Number.NaN }) === undefined);
  check("sanitize-null", R.sanitizeTaBest(null) === undefined && R.sanitizeTaBest("x") === undefined);
  const clean = R.sanitizeTaBest({ time: 100, bestLap: "x", lapTimes: [30, "y", -1, 32],
    samples: [[0, 0, 0, 0], ["a", 0, 0, 0], [10, 0.5, 0, 0], null], skin: 42, kart: null, name: 7, at: "z" });
  check("sanitize-keeps-good-parts", clean.time === 100 && clean.lapTimes.length === 2 && clean.samples.length === 2
    && clean.skin === "akagitsune" && clean.kart === "standard" && clean.bestLap === 30, JSON.stringify(clean));
  const run = { time: 120, bestLap: 38, lapTimes: [40, 40, 40], samples: [[0,0,0,0]], skin: "akagitsune", kart: "standard", name: "me", at: 1, dnf: false };
  check("broken-prev-does-not-block-best", R.taBestUpdate({ time: -5 } as any, run).isBest === true);
  check("nan-prev-does-not-block-best", R.taBestUpdate({ time: Number.NaN } as any, run).isBest === true);
  check("slower-run-keeps-best", R.taBestUpdate({ ...run, time: 90 }, run).isBest === false);
  check("dnf-never-best", R.taBestUpdate(undefined, { ...run, dnf: true }).isBest === false);
  const src = fs.readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
  const raceSrc = fs.readFileSync(new URL("../client/src/race.ts", import.meta.url), "utf8");
  check("ui-loaders-sanitize", src.includes("sanitizeTaBest(v)") && src.includes("const fmtTime = raceTimeText;") && raceSrc.includes("const clean = Number.isFinite(sec) && sec > 0 ? sec : 0;"));
  check("online-failure-state", src.includes('setRankingState("error")') && src.includes("ランキングを取得できなかった"));
  check("reward-claimed-once-guard", src.includes('s.phase === "finished" && !claimedRef.current') && src.includes("claimedRef.current = true;"));
  check("ghost-fetch-timeout", /netTimeout\(api\.getRaceGhost\(/.test(src) && src.includes("}), 4000)"));
}

// 精算は報酬額どおり1回ぶん（壊れた額は無効）
{
  const g = mk(1000);
  g.grantRaceReward(R.raceReward(1, 0));
  check("reward-amount", g.purse() === 1000 + R.raceReward(1, 0), `purse=${g.purse()}`);
  g.grantRaceReward(Number.NaN); g.grantRaceReward(-500); g.grantRaceReward(0);
  check("broken-reward-ignored", g.purse() === 1000 + R.raceReward(1, 0));
}
console.log(`round45: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
console.log("ALL PASS");
