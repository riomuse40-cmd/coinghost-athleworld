// 検査62巡目（遊び・ギャンブル境界値・極端な状態深掘り、
// SPEC-2026-12-24.3）。 bun sim/main-inspection-round62-2026-12-29-sim.ts
// 持ち点0・巨大数、賭け点の端（ちょうど/1点不足/全賭け）、
// 1枚・1枚未満の配当/積立/精算、得点0・同点、設定・寸法の端で
// 表示と所持が食い違わないことを固定する。ガードを壊した
// 入力では判定が赤になることも含める。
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
const P: any = await import("../client/src/play.ts");
const B: any = await import("../client/src/gamble-bet.ts");
const fs = await import("node:fs");
const hall = fs.readFileSync(new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// --- 1枚・1枚未満の金額は「なし」ではない（62巡目是正） ---
check("logadd-one-coin", near(B.logAdd(0, 0), Math.log10(2)),
  `got=${B.logAdd(0, 0)}`);
check("logadd-sub-coin", near(B.logAdd(-1, -1), Math.log10(0.2)));
check("logadd-none-sentinel",
  B.logAdd(-Infinity, 3) === 3 && B.logAdd(3, -Infinity) === 3);
check("logadd-nan-safe", B.logAdd(NaN, 3) === 3 && B.logAdd(3, NaN) === 3);
check("fmtnetlog-extremes",
  B.fmtNetLog(NaN) === "0" && B.fmtNetLog(-Infinity) === "0" &&
  B.fmtNetLog(0) === "1" && B.fmtNetLog(Math.log10(0.35)) === "0.35");
// 壊した入力: 旧来の a<=0 ゲートに戻すと判定は赤
{
  const broken = (a: number, b: number) => (a <= 0 ? b : b <= 0 ? a : B.logAdd(a, b));
  check("broken-logadd-detected", !near(broken(0, 0), Math.log10(2)));
}

// --- 積立: 小さい賭けでも積み上がり、1枚以下でも払える ---
{
  const g = mk(150);
  check("jackpot-starts-empty",
    g.save.gambleJackpotLog === G.JACKPOT_EMPTY_LOG);
  // 50枚ベットの積立はちょうど1枚、25枚は0.5枚
  g.setGambleJackpotLog(B.logAdd(-Infinity, Math.log10(50 * 0.02)));
  check("jackpot-one-coin-kept", Math.abs(10 ** g.save.gambleJackpotLog - 1) < 0.001,
    `pool=${g.save.gambleJackpotLog}`);
  const pool2 = B.logAdd(g.save.gambleJackpotLog, Math.log10(25 * 0.02));
  g.setGambleJackpotLog(pool2);
  check("jackpot-sub-coin-adds", near(g.save.gambleJackpotLog, Math.log10(1.5)),
    `pool=${g.save.gambleJackpotLog}`);
  // 保存→読み直しでも1枚以下の積立が残る
  const n = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("jackpot-survives-reload", near(n.gambleJackpotLog, Math.log10(1.5)));
  // 旧セーブの0は空、壊れた値は空
  const old = G.normalizeSave({ ...G.defaultSave(), gambleJackpotLog: 0 });
  const bad = G.normalizeSave({ ...G.defaultSave(), gambleJackpotLog: "x" });
  check("jackpot-old-zero-empty",
    old.gambleJackpotLog === G.JACKPOT_EMPTY_LOG &&
    bad.gambleJackpotLog === G.JACKPOT_EMPTY_LOG);
  check("hall-pool-pays-any-size",
    hall.includes("if (jackpotHit && Number.isFinite(poolLog))") &&
    hall.includes("props.jackpotLog > JACKPOT_EMPTY_LOG"));
  // 最高配当1枚も記録・表示できる
  const g2 = mk(150);
  g2.gambleWinLog10(0);
  check("biggest-win-one-coin", g2.save.gambleWonLog > 0 &&
    g2.save.gambleWonLog < 0.001);
  // ちょうど1枚の積立・最高配当が再読込後も残る
  const g4 = mk(150);
  g4.setGambleJackpotLog(0);
  g4.gambleWinLog10(0);
  const n4 = G.normalizeSave(JSON.parse(JSON.stringify(g4.save)));
  check("one-coin-pool-survives-reload",
    n4.gambleJackpotLog > G.JACKPOT_EMPTY_LOG &&
    Math.abs(10 ** n4.gambleJackpotLog - 1) < 0.001 &&
    n4.gambleWonLog > G.JACKPOT_EMPTY_LOG,
    `pool=${n4.gambleJackpotLog} won=${n4.gambleWonLog}`);
}

// --- セッション収支: 1枚以下・ちょうど相殺の端 ---
{
  let st = B.sessionNetStep(0, 0, Math.log10(0.35), 1);
  check("session-sub-coin-first", st.sign === 1 && near(st.log, Math.log10(0.35)));
  st = B.sessionNetStep(st.log, st.sign, Math.log10(0.65), 1);
  check("session-sub-coin-adds", st.sign === 1 && near(st.log, 0),
    `log=${st.log}`);
  st = B.sessionNetStep(st.log, st.sign, 0, -1);
  check("session-exact-cancel-hides", st.sign === 0);
  st = B.sessionNetStep(0, 1, Math.log10(0.5), -1);
  check("session-opposite-partial", st.sign === 1 && near(st.log, Math.log10(0.5)));
  check("hall-uses-session-step",
    (hall.match(/sessionNetStep\(/g) ?? []).length === 2 &&
    !hall.includes("prev <= 0"));
}

// --- 賭け点の端: ちょうど・1点不足・全賭け・持ち点0/巨大数 ---
{
  const purse150 = Math.log10(150);
  check("bet-exact-purse", B.parseBetInput("150", purse150).ok === true);
  check("bet-one-over", B.parseBetInput("151", purse150).ok === false);
  check("bet-all-percent", B.parseBetInput("100%", purse150).ok === true);
  check("bet-zero-purse", B.parseBetInput("1", -Infinity).ok === false);
  check("bet-huge-purse",
    B.parseBetInput("50%", 100000).ok === true &&
    B.parseBetInput("2無量大数^2000", 100000).ok === false);
  // 所持1枚未満で100%は、切り上げた1枚を払えないので入口で拒否
  const frac = B.parseBetInput("100%", Math.log10(0.5));
  check("bet-fractional-purse-rejected", frac.ok === false, JSON.stringify(frac));
  check("bet-fractional-purse-half",
    B.parseBetInput("50%", Math.log10(3)).ok === true);
  // 所持が負にならない・二重に引かれない（本体の請求側）
  const g = mk(150);
  check("bet-charge-once",
    g.gambleBetLog10(purse150) === true && g.save.coins === 0 &&
    g.gambleBetLog10(0) === false && g.save.coins === 0);
  const g0 = mk(0);
  check("bet-zero-coins-refused", g0.gambleBetLog10(0) === false);
}

// --- 遊び: 得点0・同点・相手0点の端（62巡目是正） ---
{
  check("play-zero-vs-zero-draw", P.playMatchRewardMult(0, 0) === 0.95);
  check("play-beat-zero-rival", P.playMatchRewardMult(5, 0) === 2);
  check("play-zero-score-no-reward", P.playMatchRewardMult(0, 900) === 0);
  check("play-tie-mult", P.playMatchRewardMult(1000, 1000) === 0.95);
  const draw = P.playSettlement({
    score: 0, rivalScore: 0, rivalWinMul: 1.12, feeLog: 2,
    streakBefore: 0, gearPower: 0, collectionCount: 0,
    gambleItemCount: 0, featured: false,
  });
  check("play-draw-settles-under-fee",
    draw.outcome === "draw" && draw.rewardLog < 2 && draw.rewardLog > 1.9,
    `rewardLog=${draw.rewardLog}`);
  const win = P.playSettlement({
    score: 5, rivalScore: 0, rivalWinMul: 1.12, feeLog: 2,
    streakBefore: 0, gearPower: 0, collectionCount: 0,
    gambleItemCount: 0, featured: false,
  });
  check("play-win-vs-zero-pays", win.outcome === "win" && win.rewardLog > 2,
    `rewardLog=${win.rewardLog}`);
  // 参加費ちょうど・1枚不足
  const g = mk(100);
  check("play-fee-exact", g.payPlayFeeLog10("fishing", 2) === 2 &&
    g.save.coins === 0);
  const g2 = mk(99);
  check("play-fee-one-short", g2.payPlayFeeLog10("fishing", 2) === -1 &&
    g2.save.coins === 99);
  // 得点0の精算で所持が増えない・ベストが毒されない
  const g3 = mk(150);
  g3.grantPlayRewardLog10("fishing", 0, -1);
  check("play-score-zero-settle", g3.save.coins === 150 &&
    (g3.save.playBest.fishing ?? 0) === 0);
}

console.log(`\nround62: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
