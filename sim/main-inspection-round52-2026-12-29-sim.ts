// 検査52巡目（メイン再入場・繰り返し深掘り）
//   bun sim/main-inspection-round52-2026-12-29-sim.ts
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
  getComputedStyle: () => ({ getPropertyValue: () => "" }), scrollTo() {}, scrollX: 0, scrollY: 0,
  setTimeout: (f: any, ms: number) => setTimeout(f, ms) };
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
const GS: any = await import("../client/src/ghost-settle.ts");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins = 0, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true,
    cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// 周回精算の繰り返し: 正規の周回は払い、直後の再精算は払わない
{
  const g = mk(0); g.enterCourse(1); g.timer = 10; g.clearCourse();
  const paid = g.save.coins;
  check("clear-pays-once", paid > 0 && g.save.stats.clears === 1, `paid=${paid}`);
  check("clear-rearm-fresh", g.timer === 0 && g.deaths === 0 && g.recording.length === 0 && g.activeCourseId === 1);
  g.clearCourse(); g.clearCourse();
  check("clear-immediate-repeat-no-pay", g.save.coins === paid && g.save.stats.clears === 1,
    `coins=${g.save.coins}`);
  g.timer = 9; g.clearCourse();
  check("clear-second-lap-pays", g.save.coins > paid && g.save.stats.clears === 2,
    `coins=${g.save.coins}`);
}
// 壊れたタイマーでは精算しない（0・負・NaN・無限）
for (const t of [0, 0.05, -5, NaN, Infinity]) {
  const g = mk(0); g.enterCourse(1); g.timer = t; g.clearCourse();
  check(`clear-broken-timer-${String(t)}`, g.save.coins === 0 && g.save.stats.clears === 0,
    `coins=${g.save.coins} clears=${g.save.stats.clears}`);
}
// 離脱・再入場の繰り返し: 前回のタイマー・死亡・記録が混ざらない
{
  const g = mk(100);
  for (let i = 0; i < 5; i++) {
    g.enterCourse(1); g.timer = 5 + i; g.deaths = 2; g.recording = [[1, 2, 1]];
    g.exitCourse(); g.exitCourse();
    if (g.activeCourseId !== 0 || g.save.coins !== 100) break;
  }
  check("exit-repeat-clean", g.activeCourseId === 0 && g.courseId === 0 && g.save.coins === 100);
  g.enterCourse(1);
  check("reenter-fresh", g.timer === 0 && g.deaths === 0 && g.recording.length === 0 && g.facing === 1);
  for (let i = 0; i < 10; i++) { g.timer = 7; g.retryCourse(); }
  check("retry-spam-fresh", g.timer === 0 && g.activeCourseId === 1 && g.save.coins === 100);
}
// 階移動の繰り返し: 位置・カメラが安定し、未クリア階へは行けない
{
  const g = mk(0); g.enterCourse(1); g.timer = 9;
  let ok = true; const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const id = i % 2 === 0 ? 2 : 1;
    if (!g.teleportToStage(id) || g.activeCourseId !== 0) ok = false;
    seen.add(`${id}:${g.px},${g.py},${Math.round(g.camX)},${Math.round(g.camY)}`);
  }
  check("teleport-repeat-stable", ok && seen.size === 2, [...seen].join(" / "));
  let refused = true;
  for (let i = 0; i < 5; i++) refused = g.teleportToStage(6) === false && refused;
  check("teleport-uncleared-refused-repeat", refused);
}
// 探索の出入り繰り返し: 拾い物は一度だけ
{
  const g = mk(0);
  const c = g.scene.caches[0]; g.px = c.x - 20; g.py = c.y - 30;
  for (let i = 0; i < 10; i++) g.checkExploration();
  const afterCache = g.save.coins;
  const s = g.scene.shards[0]; g.px = s.x - 20; g.py = s.y - 30;
  for (let i = 0; i < 10; i++) g.checkExploration();
  check("explore-pickup-once", afterCache > 0 && g.save.caches.length === 1 &&
    g.save.starShards.length === 1 && g.save.coins > afterCache,
    `cache=${afterCache} total=${g.save.coins}`);
  g.px = c.x - 20; g.py = c.y - 30;
  const before = g.save.coins;
  for (let i = 0; i < 10; i++) g.checkExploration();
  check("explore-return-no-repay", g.save.coins === before);
}
// 影狐精算の繰り返し: 分割と一括で同額、壊れた秒数で銀行を壊さない
{
  const row = () => [{ courseId: 1, count: 2, lap: 10, payout: 27, credit: 0, bank: 0, popupAcc: 0 }];
  let rows = row(); let paid = 0;
  for (let i = 0; i < 600; i++) {
    const r = GS.settleGhostIncome({ rows, effectiveSec: 0.1, rateLogPerMin: 2, pendingLog: -1 });
    rows = r.rows; paid += r.paidTotal;
  }
  const one = GS.settleGhostIncome({ rows: row(), effectiveSec: 60, rateLogPerMin: 2, pendingLog: -1 });
  check("ghost-split-equals-whole", paid === one.paidTotal && paid === 324, `split=${paid} whole=${one.paidTotal}`);
  for (const sec of [0, -5, NaN, Infinity]) {
    const r = GS.settleGhostIncome({ rows: row(), effectiveSec: sec, rateLogPerMin: 2, pendingLog: -1 });
    check(`ghost-broken-sec-${String(sec)}`, r.paidTotal === 0 && r.rows[0].bank === 0 && r.pendingLog === -1,
      `paid=${r.paidTotal} bank=${r.rows[0].bank}`);
  }
}
// 再読み込み（正規化往復）の繰り返し: 所持・記録・設定が保持され冪等
{
  const s = { ...G.defaultSave(), coins: 123456, cleared: [1, 2], discovered: [1, 2, 3],
    best: { "1": { time: 9.5, rec: [[1, 2, 1]] } }, ghosts: { "1": 3 },
    quality: "normal", volume: 0.4, glideAuto: false, techOff: { glide: true } };
  let cur: any = s; let stable = true;
  for (let i = 0; i < 5; i++) {
    const next = G.normalizeSave(JSON.parse(JSON.stringify(cur)));
    if (i > 0 && JSON.stringify(next) !== JSON.stringify(cur)) stable = false;
    cur = next;
  }
  check("reload-normalize-idempotent", stable);
  check("reload-preserves", cur.coins === 123456 && cur.best["1"].time === 9.5 &&
    cur.quality === "normal" && cur.volume === 0.4 && cur.glideAuto === false,
    `coins=${cur.coins} quality=${cur.quality} volume=${cur.volume}`);
}
// 死亡の繰り返し: タイマーは保ち、復活位置へ戻る
{
  const g = mk(0); g.enterCourse(1); g.timer = 4;
  const rx = g.respawn.x, ry = g.respawn.y;
  for (let i = 0; i < 3; i++) g.die();
  check("die-repeat", g.deaths === 3 && g.timer === 4 && g.px === rx && g.py === ry && g.timerHold === true);
}
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
if (fail > 0) process.exit(1);
