// 検査46巡目（遊び・ギャンブル記録・設定深掘り）
//   bun sim/main-inspection-round46-2026-12-29-sim.ts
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
const P: any = await import("../client/src/play.ts");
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

// 壊れた統計値・記録値の正規化と、その後の記録更新継続
{
  const raw: any = { ...G.defaultSave(), coins: 150,
    playBest: { fishing: "999", archery: -5, golf: 123.9, bowling: null },
    playPlays: { fishing: "3", golf: 2.7 },
    playRating: "abc", playWins: -2, playStreak: "x",
    gambleSpins: "12", gambleWonLog: "big", gambleJackpotLog: -4,
    gambleItems: {}, gambleLv: { payout: "2", luck: -1, speed: 1.5 } };
  const item0 = P.GAMBLE_ITEMS[0].id;
  raw.gambleItems[item0] = 3.8;
  const n = G.normalizeSave(JSON.parse(JSON.stringify(raw)));
  check("broken-playbest-clean", n.playBest.fishing === undefined &&
    n.playBest.archery === undefined && n.playBest.golf === 123,
    JSON.stringify(n.playBest));
  check("broken-playplays-clean", n.playPlays.fishing === undefined &&
    n.playPlays.golf === 2, JSON.stringify(n.playPlays));
  check("broken-rating-default", n.playRating === 1500 && n.playWins === 0,
    `rating=${n.playRating} wins=${n.playWins}`);
  // round62: empty is JACKPOT_EMPTY_LOG, and a negative
  // jackpot log is a real sub-coin pool, kept as-is
  check("broken-gamble-stats-clean", n.gambleSpins === 0 &&
    n.gambleWonLog === G.JACKPOT_EMPTY_LOG && n.gambleJackpotLog === -4,
    `spins=${n.gambleSpins} won=${n.gambleWonLog}`);
  check("broken-gamble-lv-clean", n.gambleLv.payout === undefined &&
    n.gambleLv.luck === undefined && n.gambleLv.speed === 1,
    JSON.stringify(n.gambleLv));
  check("broken-gamble-items-floor", n.gambleItems[item0] === 3,
    `count=${n.gambleItems[item0]}`);
  // 正規化の後も記録が更新され続ける
  const g: any = new G.Game(canvasStub, n, cb); g.started = true;
  g.grantPlayRewardLog10("fishing", 500, -1);
  check("record-updates-after-clean", g.save.playBest.fishing === 500,
    `best=${g.save.playBest.fishing}`);
  g.gambleWinLog10(3);
  check("gamble-record-updates", g.save.gambleWonLog === 3);
}

// 壊れた得点・報酬で記録が毒されない
{
  const g = mk(150);
  g.grantPlayRewardLog10("golf", 100, -1);
  g.grantPlayRewardLog10("golf", Infinity, -1);
  check("inf-score-not-poison", Number.isFinite(g.save.playBest.golf),
    `best=${g.save.playBest.golf}`);
  g.grantPlayRewardLog10("golf", 200, -1);
  check("best-still-updates", g.save.playBest.golf === 200,
    `best=${g.save.playBest.golf}`);
  g.grantPlayRewardLog10("golf", NaN, NaN);
  check("nan-score-reward-safe", g.save.playBest.golf === 200 &&
    g.purse() === 150, `purse=${g.purse()}`);
  g.grantPlayRewardLog10("golf", -50, Infinity);
  check("neg-score-inf-reward-safe", g.save.playBest.golf === 200 &&
    g.purse() === 150, `purse=${g.purse()}`);
  g.gambleWinLog10(NaN); g.gambleWinLog10(Infinity);
  check("gamble-win-broken-safe", g.save.gambleWonLog === G.JACKPOT_EMPTY_LOG &&
    g.purse() === 150, `won=${g.save.gambleWonLog} purse=${g.purse()}`);
}

// ギャンブル強化購入の連打・不足・壊れた個数
{
  const poor = mk(150);
  check("upgrade-insufficient-refused",
    poor.buyGambleUpgrade("speed", 1) === 0 && poor.purse() === 150 &&
    (poor.save.gambleLv.speed ?? 0) === 0, `purse=${poor.purse()}`);
  const g = mk(100000);
  let bought = 0;
  for (let i = 0; i < 20; i++) bought += g.buyGambleUpgrade("speed", 1);
  check("upgrade-spam-consistent",
    g.save.gambleLv.speed === bought && g.purse() >= 0 &&
    Number.isFinite(g.purse()),
    `lv=${g.save.gambleLv.speed} bought=${bought} purse=${g.purse()}`);
  const before = g.purse(); const lvBefore = g.save.gambleLv.speed;
  const r = g.buyGambleUpgrade("speed", NaN);
  check("upgrade-nan-count-safe",
    Number.isFinite(g.purse()) && g.purse() <= before &&
    Number.isInteger(g.save.gambleLv.speed) &&
    g.save.gambleLv.speed - lvBefore === r,
    `r=${r} lv=${g.save.gambleLv.speed} purse=${g.purse()}`);
  check("upgrade-unknown-refused", g.buyGambleUpgrade("nope", 1) === 0);
}

// 限定アイテム交換の連打で二重支払いなし
{
  const item0 = P.GAMBLE_ITEMS[0].id;
  const g = mk(150, { gambleItems: { [item0]: 5 } });
  const first = g.exchangeGambleDuplicates();
  const purseAfterFirst = g.purse();
  let extra = 0;
  for (let i = 0; i < 10; i++)
    if (g.exchangeGambleDuplicates() >= 0) extra++;
  check("exchange-once", first >= 0 && extra === 0 &&
    g.purse() === purseAfterFirst && g.save.gambleItems[item0] === 1,
    `first=${first} purse=${g.purse()} left=${g.save.gambleItems[item0]}`);
  const none = mk(150);
  check("exchange-none-refused", none.exchangeGambleDuplicates() === -1 &&
    none.purse() === 150);
}

// 参加費不足の拒否（理由付き）と正常系
{
  const g = mk(150);
  check("fee-insufficient-refused", g.payPlayFeeLog10("fishing", 4) === -1 &&
    g.purse() === 150, `purse=${g.purse()}`);
  check("fee-not-listed-refused", g.payPlayFeeLog10("fishing", 3) === -1 &&
    g.purse() === 150);
  check("fee-nan-refused", g.payPlayFeeLog10("fishing", NaN) === -1 &&
    g.purse() === 150);
  check("fee-exact-ok", g.payPlayFeeLog10("fishing", 2) === 2 &&
    Math.floor(g.purse()) === 50 && g.save.playPlays.fishing === 1,
    `purse=${g.purse()}`);
  const broke = mk(0);
  check("fee-zero-purse-refused",
    broke.payPlayFeeLog10("fishing", 2, true) === -1 && broke.purse() === 0);
  const allin = mk(150);
  const stake = allin.payPlayFeeLog10("fishing", 99, true);
  check("fee-allin-capped-at-purse", stake >= 0 && allin.purse() === 0,
    `stake=${stake} purse=${allin.purse()}`);
}

// オート開始・停止のガード（ソース固定）: 停止はstateRef経由、
// 離脱で自動停止、残高不足で自動停止、メインスロット強化なし・777=777倍
{
  const hall = fs.readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const side = fs.readFileSync("client/src/gamble-ui.tsx", "utf8");
  check("auto-unmount-stops",
    hall.includes("useEffect(() => () => { stateRef.current.auto = false; }, [])"));
  check("auto-toggle-syncs-ref",
    hall.includes("stateRef.current.auto = next") &&
    side.includes("stateRef.current.auto = next"));
  check("auto-stops-when-broke",
    (hall.match(/s\.auto = false/g) ?? []).length >= 2);
  check("main-slot-no-upgrade-777",
    hall.includes("const payoutMul = 1") && hall.includes("777"));
  check("no-return-rate-display",
    !hall.includes("還元率") && !side.includes("還元率"));
  check("no-vertical-column-pay",
    !/\[0, 3, 6\]|\[1, 4, 7\]|\[2, 5, 8\]/.test(side));
}

// 壊した入力で赤になる判定そのものの確認
{
  const g = mk(150);
  const poisoned = { ...g.save, playBest: { golf: Infinity } };
  const n = G.normalizeSave(JSON.parse(JSON.stringify(poisoned)));
  check("red-check-inf-best-dropped", n.playBest.golf === undefined,
    `best=${n.playBest.golf}`);
}

// 打ち込んだ額がそのまま賭け金になる（1234→1233の浮動小数点ずれ）
{
  const B: any = await import("../client/src/gamble-bet.ts");
  const r = B.parseBetInput("1234", 10);
  check("typed-bet-exact", r.ok && Math.round(Math.pow(10, r.log)) === 1234,
    JSON.stringify(r));
  const r2 = B.parseBetInput("42", 10);
  check("typed-bet-exact-42", r2.ok && Math.round(Math.pow(10, r2.log)) === 42);
}

console.log(`\nround46 sim: ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
