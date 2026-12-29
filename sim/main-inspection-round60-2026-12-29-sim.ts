// 検査60巡目（メイン境界値・極端な状態深掘り）
//   bun sim/main-inspection-round60-2026-12-29-sim.ts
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
const block = (kind: string, ref: string) =>
  ({ x: 0, y: 0, floorY: 0, kind, ref, bounce: 0, shake: 0 });

// --- 表示の端: 0・小数・繰り上がり・巨大数・壊れた値 ---
check("fmt-zero", G.fmtShort(0) === "0" && G.fmtLog10(-Infinity) === "0");
check("fmt-neg-dust", G.fmtShort(-0.04) === "0", G.fmtShort(-0.04));
check("fmt-frac", G.fmtShort(0.5) === "0.5" && G.fmtShort(1.5) === "1.5");
check("fmt-carry", G.fmtShort(9999) === "9,999" && G.fmtShort(10000) === "1万" &&
  !G.fmtShort(99995000).startsWith("10000"), G.fmtShort(99995000));
check("fmt-huge", G.fmtLog10(100000).length <= 14 && G.fmtCoinsExp(1e295, 100000).length <= 14,
  `${G.fmtLog10(100000)} / ${G.fmtCoinsExp(1e295, 100000)}`);
check("fmt-broken", G.fmtShort(NaN) === "0" && G.fmtLog10(NaN) === "0" &&
  G.fmtShort(Infinity).length <= 14, G.fmtShort(Infinity));

// --- 所持0: 買えるだけ0・理由表示・買っても負にならない ---
{
  const g = mk(0);
  g.nearBlock = block("perk", "coinbag");
  const info = g.bulkInfo();
  check("zero-bulk", !!info && info.options.every((o: any) => !o.affordable) &&
    info.options[2].count === 0, JSON.stringify(info?.options.map((o: any) => o.count)));
  check("zero-buy-refused", g.buyBulk("perk", "coinbag", 10) === false &&
    g.save.coins === 0 && (g.save.perks.coinbag ?? 0) === 0);
}

// --- まとめ買い境界: ちょうど足りる/1枚足りない/二重引きなし ---
{
  const probe = mk(0);
  const q = probe.bulkQuote(block("perk", "coinbag"), 10);
  const total = Math.round(Math.pow(10, q.totalLog));
  const exact = mk(total);
  exact.nearBlock = block("perk", "coinbag");
  check("bulk-exact", exact.buyBulk("perk", "coinbag", 10) === true &&
    exact.save.perks.coinbag === 10 && exact.save.coins >= 0 &&
    exact.save.coins <= 1, `total=${total} left=${exact.save.coins}`);
  check("bulk-double-no-second-charge",
    exact.buyBulk("perk", "coinbag", 10) === false &&
    exact.save.perks.coinbag === 10 && exact.save.coins >= 0);
  const short = mk(total - 1);
  short.nearBlock = block("perk", "coinbag");
  check("bulk-one-short", short.buyBulk("perk", "coinbag", 10) === false &&
    short.save.coins === total - 1 && (short.save.perks.coinbag ?? 0) === 0);
}

// --- 巨大な所持: 買えるだけ見積もりが固まらない ---
{
  const g = mk(1e295, { coinExp: 100000 });
  const t0 = performance.now();
  const q = g.bulkQuote(block("perk", "coinbag"), null);
  const ms = performance.now() - t0;
  check("bulk-huge-fast", ms < 50 && q.count > 100000 && q.affordable,
    `count=${q.count} ms=${ms.toFixed(1)}`);
  // 商いの札（割引が深まる）でも同じ
  const t1 = performance.now();
  const q2 = g.bulkQuote(block("perk", "merchant"), null);
  const ms2 = performance.now() - t1;
  check("bulk-huge-merchant-fast", ms2 < 50 && q2.count > 100000 && q2.affordable,
    `count=${q2.count} ms=${ms2.toFixed(1)}`);
  // 見積もり合計は1回ずつの合計と一致する（表示と支払い）
  let sum = -1;
  const b = block("perk", "coinbag");
  for (let i = 0; i < 200; i++)
    sum = G.logAddAmount(sum, g.bulkPriceLogAt(b, i));
  const q200 = g.bulkQuote(b, 200);
  check("bulk-total-matches-singles", Math.abs(sum - q200.totalLog) < 1e-9,
    `sum=${sum} quote=${q200.totalLog}`);
}

// --- 見積もり鮮度: 所持が変わったら札の可否・買えるだけが追随する ---
{
  const g = mk(0);
  g.nearBlock = block("perk", "coinbag");
  const before = g.bulkInfo();
  g.save.coins = 1e12; // 影狐の持ち帰り等で所持が増えた直後
  const after = g.bulkInfo();
  check("bulk-cache-fresh", before.options[2].count === 0 &&
    after.options[2].count > 0 && after.options[0].affordable === true,
    `before=${before.options[2].count} after=${after.options[2].count}`);
  g.save.coins = 0; // 逆向き（減った直後）も古い可否を出さない
  const drained = g.bulkInfo();
  check("bulk-cache-fresh-drain", drained.options.every((o: any) => !o.affordable) &&
    drained.options[2].count === 0);
}

// --- 設定値の端: 壊れたセーブでも端へ寄せて開ける ---
{
  const s = G.normalizeSave({ ...G.defaultSave(), volume: 999, quality: "bogus",
    kartQuality: "bogus", coins: -50, coinExp: -3 });
  check("settings-extremes", s.volume === 1 && s.quality === "auto" &&
    s.kartQuality === "follow" && s.coins === 0 && s.coinExp === 0,
    JSON.stringify({ v: s.volume, q: s.quality, c: s.coins }));
  const s2 = G.normalizeSave({ ...G.defaultSave(), volume: -5 });
  check("settings-volume-low", s2.volume === 0);
  const s3 = G.normalizeSave({ ...G.defaultSave(), coins: 1e295, coinExp: 100000 });
  check("settings-huge-purse-kept", s3.coinExp === 100000 && s3.coins === 1e295);
}

// --- スロット満杯/空の表示配線（ソース固定） ---
{
  const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("slot-empty-label", app.includes("空きスロット（まだ何もない）"));
  check("slot-full-overwrite-confirm",
    app.includes("上書きして新規開始") && app.includes("本当に消す"));
  // 新規状態で未開放の決闘・転生が漏れない配線
  check("hidden-duel-rebirth-wiring",
    app.includes("hud?.duelFound") && app.includes("hud.rebirthUnlocked"));
}

console.log(`\nround60: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
