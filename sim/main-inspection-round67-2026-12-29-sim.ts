// 検査67巡目（遊び・ギャンブル再読込・中断復帰深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round67-2026-12-29-sim.ts
// 失点: (1)メインスロット回転中の再読込で賭け金・積立だけ
// 保存され確定配当が消えた→確定配当を端末へ保留し入場時に
// 一度だけ払う。(2)クラッシュはタブ非表示中も実時間で倍率
// が進み復帰即墜落（自動で降りる設定でも）→非表示時間ぶん
// 飛行時計を止める。(3)遊び記録送信の失敗待ちがメモリ内
// だけにあり再読込で再送できなかった→端末へ保存し復元・
// 通信復帰で再送。(4)オートスロットが非表示タブでも賭け
// 続けた→非表示でオート停止。
const store = new Map<string, string>();
const ls = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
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
  localStorage: ls };
(globalThis as any).document = { createElement: () => ({ ...canvasStub, style: {} }), fonts: undefined, hidden: false,
  addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
  getElementById: () => null, activeElement: null,
  documentElement: { hasAttribute: () => false, getAttribute: () => null, setAttribute() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} } },
  body: { style: {}, classList: { add() {}, remove() {} } } };
Object.defineProperty(globalThis, "navigator", { value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true });
(globalThis as any).localStorage = ls;
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver = class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };

const G: any = await import("../client/src/game.ts");
const H: any = await import("../client/src/gamble-hall-ui.tsx");
const N: any = await import("../client/src/new-games-ui.tsx");
const PU: any = await import("../client/src/play-ui.tsx");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const hall = fs.readFileSync(new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");
const playUi = fs.readFileSync(new URL("../client/src/play-ui.tsx", import.meta.url), "utf8");
const crashUi = fs.readFileSync(new URL("../client/src/new-games-ui.tsx", import.meta.url), "utf8");
const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// ---------- メインスロット保留配当（回転中再読込） ----------
{
  const pending = {
    id: 12345, slot: 1, betLog: 2, winLog: 2 + Math.log10(4),
    poolAfterLog: null, effMul: 4, tier: 1, jackpot: false, label: "●▲■✦",
  };
  check("slot-pending-save", H.savePendingSlotSpin(pending) === true);
  const loaded = H.loadPendingSlotSpin();
  check("slot-pending-roundtrip",
    loaded?.id === 12345 && loaded?.slot === 1 &&
    Math.abs(loaded.winLog - pending.winLog) < 1e-12 &&
    loaded.effMul === 4);
  // 入場時精算の再現: 賭け金100枚を引いた後に再読込し、
  // 保留配当400枚を一度だけ受け取る。所持は開始前+300枚
  const g = mk(1000);
  check("slot-bet-charged", g.gambleBetLog10(2) === true && g.save.coins === 900,
    `coins=${g.save.coins}`);
  const reloaded = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("slot-bet-survives-reload", reloaded.coins === 900 && reloaded.gambleSpins === 1);
  g.gambleWinLog10(loaded.winLog);
  H.savePendingSlotSpin(null);
  check("slot-pending-paid-once",
    g.save.coins === 1300 && H.loadPendingSlotSpin() === null,
    `coins=${g.save.coins}`);
  // ジャックポット保留: 積立リセット先も一緒に残る
  H.savePendingSlotSpin({ ...pending, id: 999, jackpot: true,
    poolAfterLog: 2, winLog: 5, effMul: 777, tier: 4 });
  const jp = H.loadPendingSlotSpin();
  check("slot-pending-jackpot-pool",
    jp?.jackpot === true && jp?.poolAfterLog === 2 && jp?.winLog === 5);
  H.savePendingSlotSpin(null);
  // はずれ保留: 配当なしでも記録として残り、賭け金は戻らない
  H.savePendingSlotSpin({ ...pending, id: 555, winLog: null, effMul: 0, tier: 0, label: "" });
  const lose = H.loadPendingSlotSpin();
  check("slot-pending-lose-kept", lose?.winLog === null && lose?.effMul === 0);
  H.savePendingSlotSpin(null);
}
// 壊した入力: 保留記録は落とす（払わない）
{
  const bad: any[] = [
    { id: 1, slot: 9, betLog: 2, winLog: 3, poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
    { id: 1, slot: 1, betLog: -1, winLog: 3, poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
    { id: 1, slot: 1, betLog: 2, winLog: "999", poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
    { id: 1, slot: 1, betLog: 2, winLog: null, poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
    { id: 1, slot: 1, betLog: 2, winLog: 3, poolAfterLog: null, effMul: 0, tier: 1, jackpot: false, label: "" },
    { id: 0, slot: 1, betLog: 2, winLog: 3, poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
    { id: 1, slot: 1, betLog: 2, winLog: 100001, poolAfterLog: null, effMul: 10, tier: 1, jackpot: false, label: "" },
  ];
  let dropped = 0;
  for (const b of bad) {
    store.set("coinghost-slot-pending-v1", JSON.stringify(b));
    if (H.loadPendingSlotSpin() === null) dropped++;
  }
  store.set("coinghost-slot-pending-v1", "{not json");
  check("slot-pending-broken-dropped",
    dropped === bad.length && H.loadPendingSlotSpin() === null,
    `dropped=${dropped}/${bad.length}`);
  store.delete("coinghost-slot-pending-v1");
}
// 配線: 開始で保留・精算で消去・入場で一度だけ・スロット照合
check("slot-pending-wiring",
  hall.includes("const pendingSaved = savePendingSlotSpin({") &&
  hall.includes("loadPendingSlotSpin()?.id !== spinId") &&
  hall.includes("pending.slot !== (propsRef.current.saveSlot ?? 1)") &&
  hall.includes("前回の回転の配当") &&
  app.includes("saveSlot={saveSlot}"));
// 新規セーブ（サーバー保存なし）でも鏡像を採用する配線:
// 実画面で回転直後再読込したら賭け金が巻き戻っていた
check("fresh-save-mirror-adopted",
  (app.match(/cg-round67: サーバーにまだ保存がない新規セーブでも/g) ?? []).length === 1 &&
  (app.match(/cg-round67: 切替先も同じ/g) ?? []).length === 1 &&
  (app.match(/mirror\.savedAt > 0/g) ?? []).length === 2);
// オートは非表示で止まる
check("auto-stops-when-hidden",
  hall.includes('document.addEventListener("visibilitychange", onVisibility)') &&
  hall.includes("タブを離れたのでオートを止めた"));

// ---------- クラッシュ非表示→復帰 ----------
{
  // 打ち上げ t0=1000、2秒後に非表示、60秒後に復帰:
  // 飛行時間は2秒のまま（倍率 exp(0.4)=1.49倍）で、
  // 墜落点2倍にも自動で降りる1.5倍にも届いていない
  const t0 = N.shiftCrashClock(1000, 3000, 63000);
  const elapsed = (63000 - t0) / 1000;
  check("crash-hidden-clock-paused",
    t0 === 61000 && Math.abs(elapsed - 2) < 1e-9 &&
    Math.exp(elapsed * 0.2) < 1.5,
    `t0=${t0} elapsed=${elapsed}`);
  // 壊した入力では時計を動かさない
  check("crash-clock-broken-input",
    N.shiftCrashClock(1000, 0, 5000) === 1000 &&
    N.shiftCrashClock(1000, 5000, 3000) === 1000 &&
    N.shiftCrashClock(1000, NaN, 5000) === 1000 &&
    N.shiftCrashClock(1000, 3000, Infinity) === 1000);
  check("crash-hidden-wiring",
    crashUi.includes("s.t0 = shiftCrashClock(s.t0, s.hiddenAt, performance.now())") &&
    crashUi.includes('document.addEventListener("visibilitychange", onVisibility)'));
}

// ---------- 遊び記録送信待ち（通信断→再読込） ----------
{
  const list = [
    { kind: "fishing", score: 1234, seq: 3 },
    { kind: "archery", score: 0, seq: 4 },
  ];
  PU.savePendingPlaySubmits(list);
  const raw = store.get("coinghost-play-pending-submit-v1") ?? "";
  check("play-pending-no-secret", !raw.includes("secret"));
  const loaded = PU.loadPendingPlaySubmits();
  check("play-pending-roundtrip",
    loaded.length === 2 && loaded[0].kind === "fishing" &&
    loaded[0].score === 1234 && loaded[1].score === 0);
  PU.savePendingPlaySubmits([]);
  check("play-pending-empty-clears",
    !store.has("coinghost-play-pending-submit-v1") &&
    PU.loadPendingPlaySubmits().length === 0);
  const bad = [
    { kind: "nowhere", score: 10, seq: 1 },
    { kind: "fishing", score: -5, seq: 2 },
    { kind: "fishing", score: NaN, seq: 3 },
    { kind: "fishing", score: 10, seq: 0 },
    { kind: "fishing", score: 10.9, seq: 5 },
    { kind: "fishing", score: 20, seq: 5 }, // 重複seqは1件だけ
    "junk", null,
  ];
  store.set("coinghost-play-pending-submit-v1", JSON.stringify(bad));
  const cleaned = PU.loadPendingPlaySubmits();
  check("play-pending-broken-dropped",
    cleaned.length === 1 && cleaned[0].seq === 5 && cleaned[0].score === 10,
    `cleaned=${JSON.stringify(cleaned)}`);
  store.set("coinghost-play-pending-submit-v1", "{not json");
  check("play-pending-broken-json", PU.loadPendingPlaySubmits().length === 0);
  store.delete("coinghost-play-pending-submit-v1");
  check("play-pending-wiring",
    playUi.includes("const restored = loadPendingPlaySubmits();") &&
    playUi.includes('window.addEventListener("online", onOnline)') &&
    playUi.includes("rememberPending(kind, score, seq);") &&
    playUi.includes("forgetPending(seq);"));
}

// ---------- 購入直後・結果表示中の再読込一致 ----------
// ギャンブル強化購入→保存文書の正規化後も段階と残高が一致
{
  const g = mk(100000);
  const bought = g.buyGambleUpgrade("payout", 1);
  const reloaded = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("gamble-buy-reload-consistent",
    bought >= 0 && reloaded.coins === g.save.coins &&
    JSON.stringify(reloaded.gambleLv) === JSON.stringify(g.save.gambleLv),
    `bought=${bought} coins=${reloaded.coins}`);
}
// ジャックポット積立は再読込で保持され、二重に増えない
{
  const g = mk(1000);
  g.setGambleJackpotLog(3); // 1000枚
  const reloaded = G.normalizeSave(JSON.parse(JSON.stringify(g.save)));
  check("jackpot-pool-reload-kept", reloaded.gambleJackpotLog === 3,
    `pool=${reloaded.gambleJackpotLog}`);
}

console.log(`\nround67: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
