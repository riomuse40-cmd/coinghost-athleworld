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
const read = (p: string) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

// 再入場の同一性: やめて同じ遊びへ入り直しても、前の
// セッションの精算報告が今のセッションを閉じられない
{
  const gate = new P.PlaySessionGate();
  const a = { kind: "fishing" };
  const b = { kind: "fishing" };
  check("gate-begin-a", gate.begin(a) === true && gate.canBegin() === false);
  check("gate-double-begin-refused", gate.begin(b) === false);
  check("gate-quit-cancel-a", gate.cancel(a) === true && gate.canBegin() === true);
  check("gate-reenter-begin-b", gate.begin(b) === true);
  // 壊した入力: 前のセッション・他人・null の精算は全部拒否
  check("gate-stale-settle-refused", gate.settle(a) === false);
  check("gate-foreign-settle-refused", gate.settle({ kind: "fishing" }) === false);
  check("gate-null-settle-refused", gate.settle(null) === false);
  check("gate-live-settle-once", gate.settle(b) === true && gate.settle(b) === false);
  // 繰り返し5回: 参加→やめる→再参加で状態が混ざらない
  let ok = true;
  for (let i = 0; i < 5; i++) {
    const s1 = { kind: "golf", i };
    if (!gate.begin(s1)) ok = false;
    if (i % 2 === 0) { if (!gate.cancel(s1)) ok = false; }
    else if (!gate.settle(s1)) ok = false;
    if (!gate.canBegin()) ok = false;
  }
  check("gate-repeat-5-clean", ok);
}

// 参加費精算は再参加のたび1回だけ、記録は保持・更新継続
{
  const g = mk(100000);
  const feeLog = 2; // 100枚
  let paid = 0;
  for (let i = 0; i < 3; i++) {
    const before = g.save.coins;
    const r = g.payPlayFeeLog10("fishing", feeLog, false);
    if (r === feeLog && before - g.save.coins === 100) paid++;
    g.grantPlayRewardLog10("fishing", 100 + i * 50, -1);
  }
  check("play-fee-once-per-reentry", paid === 3 && g.save.coins === 99700,
    `coins=${g.save.coins}`);
  check("play-plays-counted", g.save.playPlays.fishing === 3,
    `plays=${g.save.playPlays.fishing}`);
  check("play-best-kept-updated", g.save.playBest.fishing === 200,
    `best=${g.save.playBest.fishing}`);
  // 壊した入力: 未掲載額・NaN・不足は請求なしで拒否
  const before = g.save.coins;
  check("play-fee-unlisted-refused", g.payPlayFeeLog10("fishing", 2.5, false) === -1);
  check("play-fee-nan-refused", g.payPlayFeeLog10("fishing", NaN, false) === -1);
  check("play-fee-no-charge-on-refuse", g.save.coins === before &&
    g.save.playPlays.fishing === 3);
  const poor = mk(50);
  check("play-fee-insufficient-refused",
    poor.payPlayFeeLog10("fishing", 2, false) === -1 && poor.save.coins === 50);
}

// ガイド開閉の繰り返しと未開放漏れ
{
  const PG: any = await import("../client/src/play-guide.ts");
  const GE: any = await import("../client/src/guide-entries.ts");
  let s = PG.initialGuideDetail();
  let ok = true;
  for (let i = 0; i < 5; i++) {
    s = PG.openGuideDetail(s, PG.GAMBLE_GUIDES[0].id);
    if (!PG.guideDetailOf(s)) ok = false;
    s = PG.closeGuideDetail(s);
    if (s.detailId !== null || PG.guideDetailOf(s) !== null) ok = false;
    s = PG.closeGuideDetail(s); // 二重に閉じても壊れない
  }
  check("guide-open-close-repeat", ok);
  const before = PG.openGuideDetail(PG.initialGuideDetail(), "no-such-guide");
  check("guide-unknown-not-opened", before.detailId === null);
  const locked = GE.shownGuideEntries({
    duelFound: false, shopUnlocked: false, practiceUnlocked: false,
  });
  check("guide-locked-no-duel-leak",
    !locked.some((e: any) => e.action === "arena" || e.action === "shop" ||
      e.action === "practice"),
    locked.map((e: any) => e.action).join(","));
  check("guide-no-rebirth-entry",
    !GE.guideEntries({ duelFound: true, shopUnlocked: true, practiceUnlocked: true })
      .some((e: any) => /転生|rebirth/i.test(e.name + e.action)));
  let flow = GE.initialGuideFlow();
  for (let i = 0; i < 5; i++) {
    flow = GE.openGuidePanel(flow);
    flow = GE.closeGuidePanel(flow);
  }
  check("guide-panel-repeat-clean", flow.guidePanel === false);
}

// ソースガード: 今巡の是正が入っていること（壊すと赤）
{
  const playUi = read("../client/src/play-ui.tsx");
  check("src-finish-identity",
    playUi.includes("if (!sess || live !== sess) return;"));
  const identityCalls = (playUi.match(/finish\(session, score, ratio, note\)/g) ?? []).length;
  const kindCalls = (playUi.match(/finish\("[a-z0-9]+", session\.feeLog/g) ?? []).length;
  check("src-finish-calls-identity", identityCalls >= 50 && kindCalls === 0,
    `identity=${identityCalls} kind=${kindCalls}`);
  check("src-ranking-seq-guard",
    playUi.includes("rankingSeqRef") &&
    playUi.includes("if (rankingSeqRef.current !== seq) return;"));
  const gambleUi = read("../client/src/gamble-ui.tsx");
  const cleanups = (gambleUi.match(/useSeatCleanup\(doneRef, stateRef\)/g) ?? []).length;
  check("src-seat-cleanup-all-cabinets", cleanups === 8, `calls=${cleanups}`);
  check("src-seat-cleanup-stops-auto",
    gambleUi.includes("doneRef.current = true;") &&
    gambleUi.includes("stateRef.current.auto = false;"));
  const hall = read("../client/src/gamble-hall-ui.tsx");
  check("src-hall-seat-token-kept",
    hall.includes("sideSeatRef") && hall.includes("sideSeatRef.current !== seat"));
  check("src-hall-auto-off-on-leave",
    hall.includes("stateRef.current.auto = false;"));
  check("src-hall-no-return-rate",
    !hall.includes("還元率") && !gambleUi.includes("還元率"));
  check("src-slot-777-kept", hall.includes("777"));
}

// 経済定数の不変（周回基礎27・影狐55%・祭壇3,000万×7/Lv）
{
  const src = read("../client/src/game.ts");
  check("econ-constants-kept", src.includes("0.55 *") &&
    /30_000_000|30000000/.test(src));
}

console.log(`\nround50 sim: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
console.log("ALL PASS");
