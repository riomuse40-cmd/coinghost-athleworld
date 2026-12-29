// 検査66巡目（カート再読込・中断復帰深掘り、SPEC-2026-12-24.3）
//   bun sim/main-inspection-round66-2026-12-29-sim.ts
// 失点: (1)タブ非表示→復帰で最大4秒ぶん無操作運転が一気に
// 進んだ→非表示で自動ポーズ。(2)TA記録送信の失敗待ち行列が
// メモリ内だけにあり、通信失敗直後の再読込で再送できなく
// なった→端末へ保存して復元し、通信復帰で自動再送。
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
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver = class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };

const G: any = await import("../client/src/game.ts");
const R: any = await import("../client/src/race.ts");
const UI: any = await import("../client/src/race-ui.tsx");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const ui = fs.readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");

// ---------- TA送信待ち行列の保存・復元（再読込） ----------
const payload = {
  playerId: "p1", secret: "device-secret-value", name: "きつね",
  skin: "akagitsune", kart: "standard", trackId: "stardust",
  time: 95.25, lapTimes: [32, 31.5, 31.75],
  rec: [[0, 0, 0, 0], [100, 0.1, 0, 0]],
};
{
  UI.savePendingSubmits([{ id: 7, payload }]);
  const raw = store.get("coinghost-race-pending-submit-v1") ?? "";
  check("pending-secret-not-stored", !raw.includes("device-secret-value"));
  const loaded = UI.loadPendingSubmits();
  check("pending-reload-roundtrip",
    loaded.length === 1 && loaded[0].id === 7 &&
    loaded[0].payload.time === 95.25 &&
    loaded[0].payload.trackId === "stardust" &&
    loaded[0].payload.rec.length === 2 &&
    loaded[0].payload.secret === "",
    JSON.stringify(loaded[0]?.payload?.time));
  UI.savePendingSubmits([]);
  check("pending-empty-clears",
    !store.has("coinghost-race-pending-submit-v1") &&
    UI.loadPendingSubmits().length === 0);
}
// 壊した入力: 復元で落とす／整える
{
  const bad = [
    { id: 1, payload: { ...payload, time: NaN } },
    { id: 2, payload: { ...payload, time: -5 } },
    { id: 3, payload: { ...payload, trackId: "nowhere" } },
    { id: 4, payload: { ...payload, playerId: "" } },
    { id: 0, payload },
    "junk", null, 42,
    { id: 5, payload: { ...payload, lapTimes: [30, NaN, -1, "x"],
        rec: [[1, 2, 3, 4], [NaN, 2, 3, 4], [1, 2], "junk"] } },
    { id: 5, payload }, // 重複idは1件だけ
  ];
  store.set("coinghost-race-pending-submit-v1", JSON.stringify(bad));
  const loaded = UI.loadPendingSubmits();
  check("pending-broken-dropped",
    loaded.length === 1 && loaded[0].id === 5 &&
    loaded[0].payload.lapTimes.length === 1 &&
    loaded[0].payload.rec.length === 1,
    `loaded=${loaded.length}`);
  store.set("coinghost-race-pending-submit-v1", "{not json");
  check("pending-broken-json", UI.loadPendingSubmits().length === 0);
  store.set("coinghost-race-pending-submit-v1", JSON.stringify({ a: 1 }));
  check("pending-not-array", UI.loadPendingSubmits().length === 0);
  const many = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, payload: { ...payload, time: 90 + i },
  }));
  UI.savePendingSubmits(many);
  const capped = UI.loadPendingSubmits();
  check("pending-capped-8",
    capped.length === 8 && capped[0].id === 5 && capped[7].id === 12);
  UI.savePendingSubmits([]);
}
// 配線: 復元・保存・通信復帰の自動再送・合言葉の付け直し
check("pending-wiring",
  ui.includes("loadPendingSubmits().map") &&
  ui.includes("savePendingSubmits(pendingSubmits)") &&
  ui.includes('window.addEventListener("online", onOnline)') &&
  ui.includes("secret: propsRef.current.secret") &&
  ui.includes('e.state === "failed") void doSubmit(e)'));

// ---------- タブ非表示→復帰 ----------
check("hidden-autopause-wiring",
  ui.includes('document.addEventListener("visibilitychange", onVisibility)') &&
  ui.includes("if (document.hidden) openPause()"));
{
  // 非表示のまま進むと最大4秒ぶん一気に進む（失点の再現）。
  // ポーズ状態では同じ4秒でも1歩も進まない
  const sk = G.skinById("akagitsune");
  const st = G.raceStatsOf(sk);
  const look = {
    id: sk.id, name: "あなた", ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
  const idle = { left: false, right: false, drift: false, brake: false, trick: false };
  const s1 = R.createRace([look], 42, { trackId: "stardust", mode: "ta" });
  for (let i = 0; i < 240; i++) R.stepRace(s1, idle, 1 / 60); // 4秒ぶん
  check("hidden-4s-advances-without-pause", s1.time > 0.5,
    `time=${s1.time.toFixed(2)} phase=${s1.phase}`);
  const s2 = R.createRace([look], 42, { trackId: "stardust", mode: "ta" });
  R.setRacePaused(s2, true);
  for (let i = 0; i < 240; i++) R.stepRace(s2, idle, 1 / 60);
  check("paused-4s-frozen", s2.time === 0 && s2.phase === s1.phase ||
    s2.time === 0, `time=${s2.time} phase=${s2.phase}`);
  R.setRacePaused(s2, false);
  for (let i = 0; i < 600; i++) R.stepRace(s2, idle, 1 / 60);
  check("resume-after-pause-moves", s2.time > 0.5,
    `time=${s2.time.toFixed(2)} phase=${s2.phase}`);
}

// ---------- 精算1回・購入直後の再読込 ----------
check("reward-claimed-once-wiring",
  ui.includes('s.phase === "finished" && !claimedRef.current') &&
  ui.includes("claimedRef.current = true"));
check("mirror-immediate-for-real-changes",
  app.includes("(!soft || Date.now() - mirrorAt.current > 1500)") &&
  app.includes("cg-save-local-"));
{
  // ガレージ購入→保存文書に所持と残高が入り、再読込相当の
  // 正規化後も一致する（二重引きなし）
  const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
  const s = { ...G.defaultSave(), coins: 60000, shopUnlockedEver: true,
    cleared: [1, 2], discovered: [1, 2, 3] };
  const g: any = new G.Game(canvasStub,
    G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true;
  const ok = g.buyRaceGear("kart", "emerald");
  const saved = JSON.parse(JSON.stringify(g.save));
  const reloaded = G.normalizeSave(saved);
  check("garage-buy-reload-consistent",
    ok === true && reloaded.ownedRaceKarts.includes("emerald") &&
    reloaded.raceKart === "emerald" && reloaded.coins === 10000,
    `coins=${reloaded.coins}`);
  // 報酬は1回だけ: 同じ完走で2回払われない形はclaimedRefが
  // 固定し、金額自体は順位で決まる
  check("reward-amount-stable",
    R.raceReward(1, 8) > R.raceReward(8, 8) &&
    R.raceReward(1, 8) === R.raceReward(1, 8));
}

console.log(`\nround66: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
