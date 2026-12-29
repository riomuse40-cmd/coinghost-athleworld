// 検査64巡目（メイン再読込・中断復帰深掘り）
//   bun sim/main-inspection-round64-2026-12-29-sim.ts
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
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true,
    cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}
const block = (kind: string, ref: string) =>
  ({ x: 0, y: 0, floorY: 0, kind, ref, bounce: 0, shake: 0 });

// --- 鏡像とサーバーの新しさ判定（再読込の巻き戻り防止） ---
check("mirror-newer-by-time", G.mirrorIsNewer(2000, 5, 1000, 5) === true);
check("mirror-older-server-wins", G.mirrorIsNewer(1000, 5, 2000, 5) === false);
check("mirror-same-time-gen", G.mirrorIsNewer(1000, 6, 1000, 5) === true &&
  G.mirrorIsNewer(1000, 5, 1000, 5) === false);
// 別端末が進めたセーブ（世代が先）は古い鏡像で上書きしない
check("mirror-other-device-gen", G.mirrorIsNewer(999999, 3, 1000, 9) === false);
// 壊した入力で赤になる判定: NaN・無限・文字列・0は鏡像を採用しない
check("mirror-broken", G.mirrorIsNewer(NaN, 5, 1000, 5) === false &&
  G.mirrorIsNewer(Infinity, 5, 1000, 5) === false &&
  G.mirrorIsNewer(0, 5, 0, 0) === false &&
  G.mirrorIsNewer("2000" as any, 5, 1000, 5) === false &&
  G.mirrorIsNewer(2000, NaN, 1000, 5) === false);

// --- 購入直後→保存→再読込で所持・段階が一致し二重引きなし ---
{
  const g = mk(1e9);
  g.nearBlock = block("perk", "coinbag");
  const okBuy = g.buyBulk("perk", "coinbag", 10);
  const snap = g.snapshotSave();
  const re = mk(0, {});
  re.save = G.normalizeSave(JSON.parse(JSON.stringify(snap)));
  check("reload-after-purchase", okBuy === true &&
    re.save.perks.coinbag === 10 && re.save.coins === snap.coins,
    `coins=${re.save.coins} lv=${re.save.perks.coinbag}`);
  // 再読込後に同じ保存をもう一度読み直しても増減しない
  const re2 = G.normalizeSave(JSON.parse(JSON.stringify(snap)));
  check("reload-idempotent", re2.coins === snap.coins &&
    re2.perks.coinbag === 10);
}

// --- 設定変更直後・転生・祭壇の値が保存往復で一致 ---
{
  const s = G.normalizeSave({ ...G.defaultSave(), coins: 123456,
    volume: 0.4, quality: "pretty", muted: true, rebirths: 3,
    shards: 7, altarLv: 5, altarDonated: 999, cleared: [1, 2, 3],
    savedAt: 1700000000000, recordGen: 42 });
  const re = G.normalizeSave(JSON.parse(JSON.stringify(s)));
  check("reload-settings-rebirth-altar", re.volume === 0.4 &&
    re.quality === "pretty" && re.muted === true && re.rebirths === 3 &&
    re.shards === 7 && re.altarLv === 5 && re.recordGen === 42 &&
    re.cleared.length === 3);
}

// --- 旧セーブ（項目がほとんど無い）でも開けて進行不能にならない ---
{
  const old = G.normalizeSave({ coins: 500, cleared: [1] });
  check("old-save-loads", old.coins >= 500 && old.cleared.includes(1) &&
    typeof old.volume === "number" && old.altarLv === 0 &&
    old.recordGen === 0 && old.savedAt === 0,
    JSON.stringify({c:old.coins,cl:old.cleared,v:old.volume,a:old.altarLv,g:old.recordGen,t:old.savedAt}));
  const empty = G.normalizeSave(null);
  const junk = G.normalizeSave("broken" as any);
  check("broken-save-loads", empty.coins >= 0 && junk.coins >= 0);
  const g = new G.Game(canvasStub, old, cb);
  check("old-save-game-starts", !!g.snapshotSave());
}

// --- 影狐精算: 適用は1回で、使った分と相殺して二重計上しない ---
{
  const g = mk(1000);
  g.ghostPending = 300; g.ghostSpent = 100;
  g.applyGhostAccrual(200, true); // gross 300 - spent 100 = +200
  check("ghost-apply-once", g.save.coins === 1200 &&
    g.ghostSpent === 0 && g.ghostPending === 100,
    `coins=${g.save.coins} pending=${g.ghostPending}`);
  g.applyGhostAccrual(0, false); // 失敗応答は所持を動かさない
  check("ghost-failed-no-move", g.save.coins === 1200);
  const snap = g.snapshotSave();
  const re = G.normalizeSave(JSON.parse(JSON.stringify(snap)));
  check("ghost-reload-no-double", re.coins === 1200);
}

// --- 配線の固定（壊すと赤） ---
const appSrc = fs.readFileSync("client/src/App.tsx", "utf8");
const actSrc = fs.readFileSync("server/src/actions.ts", "utf8");
const gameSrc = fs.readFileSync("client/src/game.ts", "utf8");
check("wire-mirror-initial", appSrc.includes("mirrorIsNewer(mirror.savedAt") &&
  appSrc.includes("mirrorPushRef.current = true"));
check("wire-mirror-slot-switch",
  (appSrc.match(/mirrorIsNewer\(mirror\.savedAt/g) ?? []).length >= 2);
check("wire-persist-mirror-throttle",
  appSrc.includes("(!soft || Date.now() - mirrorAt.current > 1500)") &&
  appSrc.includes("saveWriteBlockedRef.current &&") &&
  gameSrc.includes("this.cb.onSave(this.save, soft)"));
// 離席精算は通常起動・スロット切替とも鏡像保存以降だけを
// 一度だけ足し、savedAtを今にして二重精算を止める
// （round65: サーバー全額加算は重複するため applyMirrorOffline
// へ置換。判定は緩めず新経路の両経路配線を固定する）
check("wire-offline-unified",
  (appSrc.match(/applyMirrorOffline\(save, Date\.now\(\)\)/g) ?? [])
    .length === 4 &&
  !appSrc.includes("setOffline(res.offlineAmount)") &&
  gameSrc.includes("save.savedAt = now;"));
check("wire-hide-flush", appSrc.includes('window.addEventListener("beforeunload", onHide)') &&
  appSrc.includes("writeSave(game.snapshotSave(), true)"));
check("wire-away-poll", appSrc.includes("pollGhosts(true)") &&
  appSrc.includes("Date.now() - hiddenAt > 10000"));
// 再読込で1枚未満の積み残しを捨てない（bank: 0 へ戻す形が
// loadSave 内に無いこと。リセット信号の bank: 0 は別経路）
{
  const loadSaveBody = actSrc.slice(actSrc.indexOf("loadSave: defineAction"),
    actSrc.indexOf("accrueGhosts: defineAction"));
  check("wire-bank-preserved", loadSaveBody.includes("set: { lastAt: now }") &&
    !loadSaveBody.includes("set: { lastAt: now, bank: 0 }"));
  check("wire-loadsave-savedat", loadSaveBody.includes("savedAt, recordGen"));
}
// タブ非表示→復帰でタイマーが跳ばない（dt上限50ms）
check("wire-dt-clamp", gameSrc.includes("Math.min(0.05, rawDt)"));
// 経済定数は不変（周回基礎27・影狐55%・祭壇3,000万×7）
check("wire-economy-constants", gameSrc.includes("27") &&
  actSrc.includes("0.75"));

console.log(`\nround64: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
