// 検査69巡目（メイン長時間放置・タイマー・時刻変更）
//   bun sim/main-inspection-round69-2026-12-29-sim.ts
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
const canvasStub: any = { width: 390, height: 844, style: {},
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {} };
(globalThis as any).window = { innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: "http://sim/", origin: "http://sim" },
  history: { pushState() {}, replaceState() {} },
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  scrollTo() {}, scrollX: 0, scrollY: 0 };
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }), fonts: undefined,
  hidden: false, addEventListener() {}, querySelectorAll: () => [],
  querySelector: () => null, getElementById: () => null, activeElement: null,
  documentElement: { hasAttribute: () => false, getAttribute: () => null,
    setAttribute() {}, style: {},
    classList: { add() {}, remove() {}, toggle() {} } },
  body: { style: {}, classList: { add() {}, remove() {} } } };
Object.defineProperty(globalThis, "navigator",
  { value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true });
(globalThis as any).localStorage =
  { getItem: () => null, setItem() {}, removeItem() {} };

const G: any = await import("../client/src/game.ts");
const GS: any = await import("../client/src/ghost-settle.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`);
  ok ? pass++ : fail++;
};
const WEEK = 7 * 24 * 3600;
const mkSave = (extra: any = {}) =>
  G.normalizeSave({ ...G.defaultSave(), coins: 1000, ...extra });

// 鏡像離席精算: 10年放置でも1週間分だけ。率2枚/秒、
// 2*604800*0.75=907200。旧来の無上限なら約4.7億で赤になる
{
  const T = 1_700_000_000_000;
  const mirror = mkSave({ savedAt: T, ghostRate: 2,
    ghostRateLog10: Math.log10(2) });
  const settled = G.applyMirrorOffline(mirror, T + 10 * 365 * 86400_000);
  check("mirror-week-cap", settled.amount === 907200 &&
    mirror.coins === 908200,
    `amount=${settled.amount} coins=${mirror.coins}`);
  check("mirror-not-unbounded",
    settled.amount !== Math.floor(2 * 10 * 365 * 86400 * 0.75));
  // 巻き戻し（savedAtが未来）では負にならず0
  const future = mkSave({ savedAt: T + 86400_000, ghostRate: 2,
    ghostRateLog10: Math.log10(2) });
  const back = G.applyMirrorOffline(future, T);
  check("mirror-clock-rollback-zero",
    back.amount === 0 && future.coins === 1000);
}

// 離席精算の純計算: 上限・NaN・負・壊れた月影
{
  const week = GS.settleOfflineGhostIncome(Math.log10(120), WEEK, 0);
  const decade = GS.settleOfflineGhostIncome(
    Math.log10(120), 10 * 365 * 86400, 0);
  check("offline-week-cap", decade.amount === week.amount &&
    week.amount === 120 / 60 * WEEK * 0.75,
    `week=${week.amount} decade=${decade.amount}`);
  check("offline-nan-zero",
    GS.settleOfflineGhostIncome(Math.log10(120), NaN, 0).amount === 0 &&
    GS.settleOfflineGhostIncome(NaN, 3600, 0).amount === 0 &&
    GS.settleOfflineGhostIncome(Math.log10(120), -3600, 0).amount === 0);
  check("offline-broken-moonseal",
    GS.settleOfflineGhostIncome(Math.log10(120), 3600, NaN).amount ===
    GS.settleOfflineGhostIncome(Math.log10(120), 3600, 0).amount);
  // 表示ドリップの1ステップも1週間まで
  const row = { courseId: 1, count: 1, lap: 60, payout: 27,
    credit: 0, bank: 0, popupAcc: 0 };
  const stepWeek = GS.settleGhostIncome({ rows: [row],
    effectiveSec: WEEK, rateLogPerMin: 0, pendingLog: -1 });
  const stepYear = GS.settleGhostIncome({ rows: [row],
    effectiveSec: 365 * 86400, rateLogPerMin: 0, pendingLog: -1 });
  check("drip-week-cap", stepYear.paidTotal === stepWeek.paidTotal,
    `week=${stepWeek.paidTotal} year=${stepYear.paidTotal}`);
}

// 期間限定の境界: 開始・終了・翌日、うるう日でも固まらない
{
  const at = (y: number, m: number, d: number) =>
    G.seasonOf(new Date(y, m - 1, d, 12));
  check("season-christmas-window",
    at(2026, 12, 19) === null && at(2026, 12, 20) === "christmas" &&
    at(2026, 12, 26) === "christmas" && at(2026, 12, 27) === null);
  check("season-halloween-window",
    at(2026, 10, 24) === null && at(2026, 10, 25) === "halloween" &&
    at(2026, 10, 31) === "halloween" && at(2026, 11, 1) === null);
  check("season-newyear-window",
    at(2027, 1, 1) === "newyear" && at(2027, 1, 7) === "newyear" &&
    at(2027, 1, 8) === null);
  check("season-sakura-window",
    at(2026, 3, 24) === null && at(2026, 3, 25) === "sakura" &&
    at(2026, 4, 10) === "sakura" && at(2026, 4, 11) === null);
  check("season-leap-day", at(2028, 2, 29) === null);
  const win = G.seasonWindow(new Date(2026, 11, 26, 12));
  check("season-days-left",
    win?.season === "christmas" && win.daysLeft === 1);
  // 所持品は季節外でも見える、未所持は見えない
  check("seasonal-owned-visible",
    G.seasonalVisible({ season: "christmas" },
      new Date(2026, 5, 1), true) === true &&
    G.seasonalVisible({ season: "christmas" },
      new Date(2026, 5, 1), false) === false);
}

// サーバー側の形（actionsはsimから直接呼べないため形で固定）:
// 巨大額で支出>稼ぎのとき上限額を返さない・負債繰越・
// 離席上限・未来savedAtの丸め・チャットはサーバー時刻
{
  const actions = fs.readFileSync(
    new URL("../server/src/actions.ts", import.meta.url), "utf8");
  check("server-no-cap-on-negative-net",
    actions.includes("added: netLog >= 0 ? COIN_CAP : 0") &&
    !actions.includes(
      "return { added: COIN_CAP, applied: true, addedLog10: netLog }"));
  check("server-log-debt-carried",
    actions.includes("nextBankLog = -(excessLog + 2)") &&
    actions.includes("const logDebt = accrual.bankLog < -1"));
  check("server-elapsed-week-cap",
    actions.includes("const GHOST_ELAPSED_CAP_SEC = 7 * 24 * 3600") &&
    actions.includes("Math.min(GHOST_ELAPSED_CAP_SEC, (now - savedAt) / 1000)"));
  check("server-future-savedat-clamped",
    actions.includes("if (savedAt > now + 5 * 60 * 1000)"));
  check("server-chat-server-now",
    actions.includes("serverNow: now,") &&
    actions.includes("gt(schema.onlineChat.at, now - 15 * 60 * 1000)"));
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("client-chat-prune-server-clock",
    app.includes("res.serverNow - m.at < 15 * 60 * 1000") &&
    !app.includes("Date.now() - m.at < 15 * 60 * 1000"));
  const game = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("client-spent-log-cleared",
    game.includes("cg-round69: the log-space spent report"));
  // 自動保存: 変更時デバウンス上限3秒＋定期15秒＋非表示時
  check("autosave-cadence",
    app.includes("Math.min(800, pendingSince.current + 3000 - Date.now())") &&
    app.includes("if (!paused && !settings) snapshotAutosave();\n    }, 15000)") &&
    app.includes('document.addEventListener("visibilitychange", onHide)'));
}

console.log(`\nround69 sim: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
