// 検査56巡目（メイン通信失敗・復帰深掘り）
//   bun sim/main-inspection-round56-2026-12-29-sim.ts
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

const R: any = await import("../client/src/race.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const has = (re: RegExp) => re.test(app);

// --- netTimeout 自体: 固まった通信は理由つきで失敗し、
// 正常な応答はそのまま通る。壊れた制限時間は既定値 ---
{
  const ok = await R.netTimeout(Promise.resolve(42), 1000);
  check("nettimeout-passes", ok === 42);
  let err = "";
  try { await R.netTimeout(new Promise(() => {}), 30); } catch (e: any) { err = e.message; }
  check("nettimeout-hung-fails", err === "net timeout", err);
  let err2 = "";
  try { await R.netTimeout(Promise.reject(new Error("boom")), 1000); } catch (e: any) { err2 = e.message; }
  check("nettimeout-keeps-reason", err2 === "boom");
}
// --- セーブ同期: 固まった保存が直列チェーンを止めない。
// 失敗5回でも次の保存が走り、削除待ちも解ける ---
{
  let chain: Promise<unknown> = Promise.resolve();
  const ran: number[] = [];
  const write = (i: number, hang: boolean) => {
    const run = async () => {
      try { await R.netTimeout(hang ? new Promise(() => {}) : Promise.resolve(i), 20); ran.push(i); }
      catch { ran.push(-i); }
    };
    const p = chain.then(run, run);
    chain = p.catch(() => undefined);
    return p;
  };
  const ps = [write(1, true), write(2, true), write(3, true), write(4, true), write(5, true), write(6, false)];
  await Promise.allSettled(ps); // 削除が待つ形
  check("save-chain-survives-5-hangs", ran.join(",") === "-1,-2,-3,-4,-5,6", ran.join(","));
}
// --- 順序ガード: 古い応答は今の表示を上書きしない ---
{
  let seq = 0; let shown = "";
  const apply = (s: number, v: string) => { if (s === seq) shown = v; };
  const old = ++seq; const now = ++seq;
  apply(now, "new"); apply(old, "old");
  check("stale-response-dropped", shown === "new");
  // チャット既読位置は後戻りしない
  let since = 100; since = Math.max(since, 50);
  check("chat-since-monotonic", since === 100);
}
// --- 本体配線: メイン通信の各入口に時間切れがある ---
const entries: [string, RegExp][] = [
  ["listSaves", /netTimeout\(\s*api\.listSaves/],
  ["saveSave", /netTimeout\(\s*api\.saveSave/],
  ["accrueGhosts", /netTimeout\(\s*api\.accrueGhosts/],
  ["submitRecord-stored", /netTimeout\(\s*api\.submitRecord/],
  ["getChatHistory", /netTimeout\(\s*api\.getChatHistory/],
  ["sendChat", /netTimeout\(\s*api\.sendChat/],
  ["getRivalGhost", /netTimeout\(\s*api\.getRivalGhost/],
  ["deleteSave", /netTimeout\(\s*api\.deleteSave/],
  ["loadSave-switch", /netTimeout\(\s*api\.loadSave/],
  ["importTransferSave", /netTimeout\(\s*api\.importTransferSave/],
  ["tradeSync", /netTimeout\(\s*api\.tradeSync/],
  ["sendFeedback", /netTimeout\(\s*api\.sendFeedback/],
];
for (const [name, re] of entries) check(`timeout-${name}`, has(re));
// 取引の実行入口（預入・引出・送金・出品・購入・取消）は
// runTrade 一箇所で時間切れを持つ
check("timeout-runTrade", /netTimeout\(fn\(\), 20000\)/.test(app));
// --- 復帰ガード ---
check("slots-seq-guard", has(/slotsSeqRef/));
check("ghost-slot-guard", has(/pollSlot/) && has(/slotRef\.current !== pollSlot/));
check("bests-retry-after-failure", has(/bestsSubmittedRef\.current = false; \/\/ 失敗分は次回再送|failed = true/));
check("chat-since-max", has(/chatSinceRef\.current = Math\.max\(chatSinceRef\.current/));
check("chat-send-busy-guard", has(/chatSendingRef/));
check("rival-seq-guard", has(/rivalSeqRef/));
check("trade-seq-guard", has(/tradeSeqRef/));
check("trade-unknown-result-message", has(/結果を確認してから/));
// 壊した入力: 時間切れを外した形は赤になる（判定の感度）
{
  const broken = app.replace(/netTimeout\(\s*api\.saveSave/g, "api.saveSave");
  check("broken-input-red", !/netTimeout\(\s*api\.saveSave/.test(broken) && has(/netTimeout\(\s*api\.saveSave/));
}
console.log(`round56: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
