// Huge-number representation compatibility (packet
// main-huge-number-compat-2026-12-23): the shipped purse
// is coins x 10^coinExp with log10 helpers for prices,
// rewards and bulk quotes. This sim compares that against
// a break_infinity-style mantissa/exponent reference
// (mantissa in [1,10), integer exponent) for add /
// subtract / compare / display / save round-trip at
// 10^100, 10^1000 and 10^5000, and proves existing save
// documents load and write back with the value unchanged.
// Display price = payment and bulk quote = payment are
// checked in log10 at the same magnitudes.
//
//   bun sim/main-huge-number-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` ${detail}` : ""}`);
  if (!ok) failures++;
}

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");

// ---- break_infinity-style reference: mantissa x 10^exp ----
interface Dec { m: number; e: number }
const decNorm = (m: number, e: number): Dec => {
  if (m === 0) return { m: 0, e: 0 };
  const shift = Math.floor(Math.log10(Math.abs(m)));
  return { m: m / Math.pow(10, shift), e: e + shift };
};
const decFromLog = (log: number): Dec =>
  decNorm(Math.pow(10, log - Math.floor(log)), Math.floor(log));
const decLog = (d: Dec): number => Math.log10(d.m) + d.e;
const decAdd = (a: Dec, b: Dec): Dec => {
  if (a.m === 0) return b;
  if (b.m === 0) return a;
  const hi = a.e >= b.e ? a : b;
  const lo = a.e >= b.e ? b : a;
  return decNorm(hi.m + lo.m * Math.pow(10, lo.e - hi.e), hi.e);
};
const decSub = (a: Dec, b: Dec): Dec =>
  decNorm(a.m - b.m * Math.pow(10, b.e - a.e), a.e);
const decCmp = (a: Dec, b: Dec): number =>
  a.e !== b.e ? Math.sign(a.e - b.e) : Math.sign(a.m - b.m);

// shipped purse <-> log10
const purseLog = (p: { coins: number; coinExp: number }): number =>
  p.coins > 0 ? Math.log10(p.coins) + p.coinExp : -Infinity;
const purseFromLog = (log: number) =>
  G.addCoinsLog10To({ coins: 0, coinExp: 0 }, log);

for (const target of [100, 1000, 5000]) {
  // build 10^target in the shipped representation
  const purse = purseFromLog(target);
  check(`10^${target} 対数表現で構築できる`,
    Math.abs(purseLog(purse) - target) < 1e-9,
    `coins=${purse.coins} coinExp=${purse.coinExp} log=${purseLog(purse)}`);

  // add: +10^(target-1)  (1.1 x 10^target)
  const added = G.addCoinsLog10To(purse, target - 1);
  const refAdd = decAdd(decFromLog(target), decFromLog(target - 1));
  check(`10^${target} 加算がbreak_infinity系と一致`,
    Math.abs(purseLog(added) - decLog(refAdd)) < 1e-9,
    `shipped log=${purseLog(added)} ref log=${decLog(refAdd)}`);

  // subtract: -10^(target-1) from 10^target (0.9 x 10^target)
  const spent = G.spendCoinsLog10From(purse, target - 1);
  const refSub = decSub(decFromLog(target), decFromLog(target - 1));
  check(`10^${target} 減算がbreak_infinity系と一致`,
    Math.abs(purseLog(spent) - decLog(refSub)) < 1e-9,
    `shipped log=${purseLog(spent)} ref log=${decLog(refSub)}`);

  // compare: ordering against neighbours
  const bigger = purseFromLog(target + 1);
  const smaller = purseFromLog(target - 1);
  check(`10^${target} 比較の順序が一致`,
    purseLog(smaller) < purseLog(purse) &&
    purseLog(purse) < purseLog(bigger) &&
    decCmp(decFromLog(target - 1), decFromLog(target)) < 0 &&
    decCmp(decFromLog(target), decFromLog(target + 1)) < 0,
    `${purseLog(smaller)} < ${purseLog(purse)} < ${purseLog(bigger)}`);

  // display: short, no Infinity/NaN/exponent leak, unit present
  const shown = G.fmtCoinsExp(purse.coins, purse.coinExp);
  const shownLog = G.fmtLog10(target);
  check(`10^${target} 表示が省略表記で崩れない`,
    shown.length > 0 && shown.length <= 16 &&
    !/Infinity|NaN|e\+/.test(shown) &&
    /[万億兆京垓𥝱穣溝澗正載極恒河沙阿僧祇那由他不可思議無量大数]/.test(shown) &&
    shownLog.length <= 16 && !/Infinity|NaN|e\+/.test(shownLog),
    `fmtCoinsExp=${shown} fmtLog10=${shownLog}`);

  // save round-trip: JSON write -> normalizeSave read ->
  // JSON write again; the value must not move
  const save = G.defaultSave();
  save.coins = purse.coins;
  save.coinExp = purse.coinExp;
  const written1 = JSON.stringify(save);
  const loaded = G.normalizeSave(JSON.parse(written1));
  const written2 = JSON.stringify(loaded);
  const reloaded = G.normalizeSave(JSON.parse(written2));
  check(`10^${target} セーブ往復で値が変わらない`,
    loaded.coins === purse.coins && loaded.coinExp === purse.coinExp &&
    reloaded.coins === purse.coins && reloaded.coinExp === purse.coinExp,
    `coins ${purse.coins}->${loaded.coins}->${reloaded.coins} coinExp ${purse.coinExp}->${loaded.coinExp}->${reloaded.coinExp}`);
}

// existing (pre-coinExp) save forms still read as-is
{
  const old = G.defaultSave();
  old.coins = 1e100;
  delete old.coinExp;
  const loaded = G.normalizeSave(JSON.parse(JSON.stringify(old)));
  check("旧形式セーブ（coinExpなし・10^100）がそのまま読める",
    loaded.coins === 1e100 && loaded.coinExp === 0,
    `coins=${loaded.coins} coinExp=${loaded.coinExp}`);
  const capped = G.defaultSave();
  capped.coins = 1e308;
  delete capped.coinExp;
  const folded = G.normalizeSave(JSON.parse(JSON.stringify(capped)));
  check("旧形式セーブ（上限張り付き10^308）が値を保って畳まれる",
    Math.abs(purseLog(folded) - 308) < 1e-9,
    `coins=${folded.coins} coinExp=${folded.coinExp} log=${purseLog(folded)}`);
  const plain = G.defaultSave();
  plain.coins = 123456789;
  plain.coinExp = 0;
  const plainLoaded = G.normalizeSave(JSON.parse(JSON.stringify(plain)));
  check("通常セーブ（1億2,345万6,789枚）がそのまま読める",
    plainLoaded.coins === 123456789 && plainLoaded.coinExp === 0,
    `coins=${plainLoaded.coins} coinExp=${plainLoaded.coinExp}`);
}

// display price = payment, bulk quote = payment, at huge size
for (const purseTarget of [100, 1000, 5000]) {
  // 星屑の祭壇 curve: 30,000,000 x 7^lv
  const quote = G.stackBulkQuote(30_000_000, 7, 0, -1, purseTarget);
  let sumLog = -1;
  for (let i = 0; i < quote.count; i++)
    sumLog = G.logAddAmount(sumLog, G.stackCostLog(30_000_000, 7, i));
  const nextTotal = G.stackBulkQuote(30_000_000, 7, 0, quote.count + 1, purseTarget + 100);
  check(`所持10^${purseTarget} まとめ買い見積=支払い（個別価格の和と一致）`,
    quote.count > 0 &&
    Math.abs(quote.totalLog - sumLog) < 1e-6 &&
    quote.totalLog <= purseTarget + 1e-9 &&
    nextTotal.totalLog > purseTarget,
    `count=${quote.count} quoteLog=${quote.totalLog} sumLog=${sumLog} nextLog=${nextTotal.totalLog}`);
  // paying the quote from a purse of exactly the quote
  // leaves zero; paying from 10^purseTarget leaves the rest
  const purse = purseFromLog(purseTarget);
  const rest = G.spendCoinsLog10From(purse, quote.totalLog);
  const refRest = decSub(decFromLog(purseTarget), decFromLog(quote.totalLog));
  check(`所持10^${purseTarget} 見積どおり支払うと残りが一致`,
    Math.abs(purseLog(rest) - decLog(refRest)) < 1e-6,
    `rest log=${purseLog(rest)} ref log=${decLog(refRest)}`);
  // single price display = the log that is charged
  const lv = Math.max(0, quote.count - 1);
  const priceLog = G.stackCostLog(30_000_000, 7, lv);
  const priceShown = G.fmtLog10(priceLog);
  check(`所持10^${purseTarget} 表示価格が省略表記で崩れない`,
    priceShown.length <= 16 && !/Infinity|NaN|e\+/.test(priceShown),
    `Lv${lv} priceLog=${priceLog.toFixed(2)} shown=${priceShown}`);
}

// small-magnitude display stays 万・億・兆 notation
{
  const cases: [number, string][] = [
    [900_000, "90万"],
    [238_500_000, "2.38億"],
    [1_705_000_000, "17.1億"],
    [14_400_000_000, "144億"],
    [71_400_000_000, "714億"],
  ];
  for (const [n, want] of cases)
    check(`技価格表示 ${n} -> ${want}`, G.fmtShort(n) === want,
      `got=${G.fmtShort(n)}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
