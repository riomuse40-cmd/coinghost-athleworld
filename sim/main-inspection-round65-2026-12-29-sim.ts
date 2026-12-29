// 検査65巡目（鏡像採用時の影狐離席稼ぎ二重計上是正）
//   bun sim/main-inspection-round65-2026-12-29-sim.ts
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

const G: any = await import("../client/src/game.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const purseLog = (s: any) =>
  s.coins > 0 ? Math.log10(s.coins) + (s.coinExp ?? 0) : -1;
const mkSave = (extra: any = {}) => G.normalizeSave({
  ...G.defaultSave(), coins: 1000, ...extra,
});

// 時刻列: サーバー保存 T → 鏡像保存 T+1時間（その間の
// オンライン稼ぎは鏡像の所持へ既に入っている）→ 再読込
// T+2時間。率2枚/秒。サーバー全額は 2*7200*0.75=10800 だが、
// 鏡像へ足してよいのは鏡像以降の 2*3600*0.75=5400 だけ。
{
  const T = 1_700_000_000_000;
  const mirror = mkSave({ savedAt: T + 3600_000, ghostRate: 2,
    ghostRateLog10: Math.log10(2), recordGen: 5 });
  check("mirror-adopted", G.mirrorIsNewer(mirror.savedAt, 5, T, 5));
  const settled = G.applyMirrorOffline(mirror, T + 7200_000);
  check("ordinary-no-double", settled.amount === 5400 &&
    mirror.coins === 6400 && mirror.savedAt === T + 7200_000,
    `amount=${settled.amount} coins=${mirror.coins}`);
  // 同じ時刻でもう一度精算しても増えない（savedAt 前進）
  const again = G.applyMirrorOffline(mirror, T + 7200_000);
  check("ordinary-idempotent", again.amount === 0 &&
    mirror.coins === 6400);
  // 壊した入力で赤: 旧来の全額加算なら 11800 になるはずで、
  // 6400 と一致しないことを明示する
  check("ordinary-not-full-server-amount", mirror.coins !== 1000 + 10800);
}

// 月影の札 Lv2（+50%）でも鏡像以降だけ: 2*3600*0.75*1.5=8100
{
  const T = 1_700_000_000_000;
  const mirror = mkSave({ savedAt: T + 3600_000, ghostRate: 2,
    ghostRateLog10: Math.log10(2), perks: { moonseal: 2 } });
  const settled = G.applyMirrorOffline(mirror, T + 7200_000);
  check("moonseal-mirror-period-only", settled.amount === 8100 &&
    mirror.coins === 9100, `amount=${settled.amount}`);
}

// 巨大額（log10）: 率 10^295 枚/秒、鏡像以降1時間。
// amountLog = 295 + log10(3600*0.75)。全額なら +log10(2) 大きい。
{
  const T = 1_700_000_000_000;
  const mirror = mkSave({ coins: 1e295, coinExp: 0,
    savedAt: T + 3600_000, ghostRate: 1e295, ghostRateLog10: 295 });
  const before = purseLog(mirror);
  const settled = G.applyMirrorOffline(mirror, T + 7200_000);
  const expectLog = 295 + Math.log10(3600 * 0.75);
  const expectPurse = Math.log10(Math.pow(10, before - expectLog) + 1) +
    expectLog;
  check("huge-no-double", Math.abs(settled.amountLog - expectLog) < 1e-9 &&
    settled.amount === 1e308 &&
    Math.abs(purseLog(mirror) - expectPurse) < 1e-6,
    `amountLog=${settled.amountLog} expect=${expectLog} purseLog=${purseLog(mirror)}`);
  check("huge-not-full-server-amount",
    Math.abs(settled.amountLog - (expectLog + Math.log10(2))) > 0.1);
  const again = G.applyMirrorOffline(mirror, T + 7200_000);
  check("huge-idempotent", again.amount === 0 && again.amountLog === -1);
}

// 率は通常でも離席が長く金額が log 域へ入る場合
{
  const T = 1_700_000_000_000;
  const mirror = mkSave({ savedAt: T, ghostRate: 1e289,
    ghostRateLog10: 289 });
  const settled = G.mirrorOfflineSettlement(mirror, T + 3600_000);
  check("long-away-log-regime",
    Math.abs(settled.amountLog - (289 + Math.log10(2700))) < 1e-9 &&
    settled.amountLog > 290);
}

// 60秒未満は払わない（サーバー・Game と同じ境界）、60秒で払う
{
  const T = 1_700_000_000_000;
  const s = mkSave({ savedAt: T, ghostRate: 10,
    ghostRateLog10: 1 });
  check("under-60s-none",
    G.mirrorOfflineSettlement(s, T + 59_999).amount === 0);
  check("at-60s-pays",
    G.mirrorOfflineSettlement(s, T + 60_000).amount === 450);
}

// 壊した入力: NaN・未来・率なし・壊れた月影は精算しない／落ちない
{
  const T = 1_700_000_000_000;
  const base = { savedAt: T, ghostRate: 2, ghostRateLog10: Math.log10(2),
    perks: {} };
  check("broken-inputs",
    G.mirrorOfflineSettlement({ ...base, savedAt: NaN }, T + 7200_000).amount === 0 &&
    G.mirrorOfflineSettlement(base, NaN).amount === 0 &&
    G.mirrorOfflineSettlement({ ...base, savedAt: T + 7200_000 }, T).amount === 0 &&
    G.mirrorOfflineSettlement({ ...base, ghostRate: 0, ghostRateLog10: -1 },
      T + 7200_000).amount === 0 &&
    G.mirrorOfflineSettlement({ ...base, ghostRate: NaN, ghostRateLog10: NaN },
      T + 7200_000).amount === 0 &&
    G.mirrorOfflineSettlement({ ...base, perks: { moonseal: NaN } },
      T + 3600_000).amount === 5400);
}

// 鏡像を採用しない通常経路は不変: 鏡像が古ければ採用せず、
// サーバー精算（actions.ts の 75%・60秒境界）が一度だけ払う
{
  const T = 1_700_000_000_000;
  check("server-path-unchanged-judge",
    G.mirrorIsNewer(T, 5, T + 3600_000, 5) === false);
  const actSrc = fs.readFileSync("server/src/actions.ts", "utf8");
  const loadSaveBody = actSrc.slice(actSrc.indexOf("loadSave: defineAction"),
    actSrc.indexOf("accrueGhosts: defineAction"));
  check("server-path-unchanged-formula",
    loadSaveBody.includes("elapsed >= 60") &&
    loadSaveBody.includes("rate * elapsed * 0.75") &&
    loadSaveBody.includes("Math.log10(elapsed * 0.75"));
}

// 配線の固定（壊すと赤）: 起動・切替とも applyMirrorOffline を
// 使い、サーバー全額を鏡像へ足す旧経路が App に残っていない。
// 表示は実際に足した分（shownOffline）。
{
  const appSrc = fs.readFileSync("client/src/App.tsx", "utf8");
  check("wire-both-paths",
    (appSrc.match(/applyMirrorOffline\(save, Date\.now\(\)\)/g) ?? [])
      .length === 2);
  check("wire-no-server-full-amount-to-mirror",
    !appSrc.includes("addCoinsTo(") &&
    !appSrc.includes("addCoinsLog10To(") &&
    !appSrc.includes("setOffline(res.offlineAmount)"));
  check("wire-display-matches-credited",
    (appSrc.match(/setOffline\(shownOffline\)/g) ?? []).length === 2 &&
    (appSrc.match(/shownOffline = settled\.amount;/g) ?? []).length === 2);
  const gameSrc = fs.readFileSync("client/src/game.ts", "utf8");
  check("wire-economy-constants",
    gameSrc.includes("elapsed < 60") &&
    gameSrc.includes("elapsed * 0.75 * factor"));
}

console.log(`\nround65: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
