// 検査55巡目（決闘通信失敗・復帰深掘り）
//   bun sim/main-inspection-round55-2026-12-29-sim.ts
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
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true,
    cleared: [1, 2], discovered: [1, 2, 3], duelFoundEver: true, ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}
const purse = (g: any) => g.save.coins;
// 通信失敗で発射・命中が消えない: オンライン入場→発射/命中を
// 積む→drain→失敗としてrestore→再drainで同じ分が戻る。
// 5回失敗しても固まらず、離脱後のrestoreは次試合へ漏れない
{
  const g = mk(1000);
  check("online-enter", g.enterArena("online", 2, "all", 0, false) === true);
  g.shotQueue.push({ x: 100, y: 200, angle: 0, at: performance.now(), weapon: "pachinko", weaponLv: 0 });
  g.hitQueue.push({ shotId: 42, pellet: 0 });
  let restored = true;
  for (let i = 0; i < 5; i++) {
    const out = g.drainPvpOutbox();
    if (out.shots.length !== 1 || out.hits.length !== 1) restored = false;
    g.restorePvpOutbox(out); // 送信失敗
  }
  const out = g.drainPvpOutbox();
  check("outbox-survives-5-failures", restored && out.shots.length === 1 &&
    out.hits.length === 1 && out.hits[0].shotId === 42);
  // 重複命中は増えない・古すぎる発射は落ちる
  g.hitQueue.push({ shotId: 42, pellet: 0 });
  g.restorePvpOutbox({ ...out, at: performance.now() - 4000 });
  check("outbox-dedupe-and-expire", g.hitQueue.length === 1 &&
    g.shotQueue.length === 0, `hits=${g.hitQueue.length} shots=${g.shotQueue.length}`);
  // 離脱後の失敗応答は戻さない（次試合へ漏れない）
  const out2 = g.drainPvpOutbox();
  g.leaveArena(true);
  g.restorePvpOutbox(out2);
  check("outbox-no-leak-after-leave", g.shotQueue.length === 0 && g.hitQueue.length === 0);
  // 失敗の後でも機械戦へ戻れる・所持不変
  const okCpu = g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  g.leaveArena(true);
  check("cpu-after-failures", okCpu === true && purse(g) === 1000);
}
// 観戦入場→退出→再入場が通信なしでも固まらない・所持不変
{
  const g = mk(150);
  let ok = true;
  for (let i = 0; i < 5; i++) {
    if (g.enterSpectate(i % 3) !== true) ok = false;
    g.leaveArena(true);
    if (g.inArena) ok = false;
  }
  check("spectate-retry-cycle", ok && purse(g) === 150);
}
// 結果送信: レート結果はackまで保持され失敗で消えない（精算1回）
{
  const g = mk(1000);
  g.ratedCpuResult = "win";
  const snap1 = g.onlineSnapshot();
  const snap2 = g.onlineSnapshot();
  check("rated-result-held-until-ack",
    snap1.ratedCpuResult === "win" && snap2.ratedCpuResult === "win");
  g.applyPvpState({ rating: 1516, ratedWins: 1, ratedLosses: 0, ratedCpuAck: true, players: [], shots: [], events: [] }, Date.now());
  check("rated-result-ack-once", g.ratedCpuResult === "" && g.rating === 1516 &&
    purse(g) === 1000);
}
// 入口の配線: 時間切れ・順序ガード・二重押し・復帰表示
{
  const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  const game = fs.readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("heartbeat-restore-wired", app.includes("game.restorePvpOutbox(outbox)"));
  check("restore-session-guard", game.includes("outbox.session !== this.arenaSession"));
  check("account-sync-timeout", /netTimeout\(api\.accountSync/.test(app));
  check("rankings-timeout", /netTimeout\(api\.getRankings/.test(app));
  check("rankings-seq-guard", app.includes("rankingsSeqRef.current !== seq"));
  check("rankings-failure-retry-text", app.includes("更新で再試行してね"));
  check("cpu-rated-timeout", /netTimeout\(api\.startRatedCpuMatch/.test(app));
  check("cpu-rated-busy-guard", app.includes("cpuRatedBusyRef.current) return") &&
    app.includes("|| cpuRatedBusy}"));
  check("cpu-rated-failure-reason", app.includes("通常の機械戦は遊べる"));
  check("heartbeat-timeout-retry", app.includes("onlineRetryDelay(onlineFailRef.current)"));
}
console.log(fail === 0 ? `ALL PASS ${pass}件` : `${fail} FAIL / ${pass + fail}件`);
process.exit(fail === 0 ? 0 : 1);
