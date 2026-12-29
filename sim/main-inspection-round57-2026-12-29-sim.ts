// 検査57巡目（カート連打・同時操作深掘り、SPEC-2026-12-24.3）
//   bun sim/main-inspection-round57-2026-12-29-sim.ts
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
const R: any = await import("../client/src/race.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};

const ui = fs.readFileSync(new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true, cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// ガレージ購入の連打: 同じ品を何度押しても請求は1回、
// 所持は1件、装備はその品。2品同時押し相当（連続呼び出し）
// でも所持金が足りる分だけ買え、残高は負にならない
{
  const g = mk(60000);
  let ok = 0;
  for (let i = 0; i < 30; i++) if (g.buyRaceGear("kart", "emerald")) ok++;
  check("buy-kart-spam-once", g.purse() === 10000 &&
    g.save.ownedRaceKarts.filter((x: string) => x === "emerald").length === 1 &&
    g.save.raceKart === "emerald", `purse=${g.purse()} ok=${ok}`);
  // 残り1万枚で2品を連打: 先に買えた分だけ、もう一方は不足で拒否
  const tirePrice = G.RACE_TIRES.find((t: any) => t.id !== "standard")?.price ?? 0;
  const kitePrice = G.RACE_KITES.find((t: any) => t.id !== "standard")?.price ?? 0;
  const tireId = G.RACE_TIRES.find((t: any) => t.id !== "standard")?.id;
  const kiteId = G.RACE_KITES.find((t: any) => t.id !== "standard")?.id;
  for (let i = 0; i < 10; i++) { g.buyRaceGear("tire", tireId); g.buyRaceGear("kite", kiteId); }
  const spent = 10000 - g.purse();
  check("buy-two-items-spam-no-negative", g.purse() >= 0 &&
    (spent === 0 || spent === tirePrice || spent === kitePrice ||
     spent === tirePrice + kitePrice),
    `purse=${g.purse()} tire=${tirePrice} kite=${kitePrice}`);
  check("buy-owned-once-each",
    g.save.ownedRaceTires.filter((x: string) => x === tireId).length <= 1 &&
    g.save.ownedRaceKites.filter((x: string) => x === kiteId).length <= 1);
  // 壊れた入力: 存在しない品・NaN所持金では買えない
  check("buy-unknown-refused", g.buyRaceGear("kart", "no-such-kart") === false);
  const nan = mk(100000);
  nan.save.coins = NaN;
  check("buy-nan-purse-refused", nan.buyRaceGear("kart", "emerald") === false &&
    !nan.save.ownedRaceKarts.includes("emerald"));
  const nanSkin = mk(100000);
  nanSkin.save.coins = NaN;
  const skinId = G.SKINS.find((s: any) => s.price > 0 && !nanSkin.save.ownedSkins.includes(s.id))?.id;
  check("buy-skin-nan-purse-refused", !skinId ||
    (nanSkin.buySkin(skinId, true) === false && !nanSkin.save.ownedSkins.includes(skinId)));
}

// コース選択の高速切替: 未所持コースは選べず、最後に
// 選んだ所持コースが表示と実状態の両方に残る
{
  const g = mk(0);
  const tracks = G.RACE_TRACKS.map((t: any) => t.id);
  for (let i = 0; i < 50; i++) g.setRaceGear("track", tracks[i % tracks.length]);
  check("course-spam-unowned-refused", g.save.raceTrack === "stardust",
    `track=${g.save.raceTrack}`);
  g.save.ownedRaceTracks = [...tracks];
  for (let i = 0; i < 50; i++) g.setRaceGear("track", tracks[i % tracks.length]);
  check("course-spam-last-wins", g.save.raceTrack === tracks[49 % tracks.length],
    `track=${g.save.raceTrack}`);
}

// レース開始・やり直しの連打: やり直しを何度重ねても
// 同じコース・同じシードでカウントダウンから始まり、
// 完走済みの状態が残らない
{
  const lookOf = (skinId: string, name?: string): any => {
    const sk = G.skinById(skinId);
    return { skin: skinId, name: name ?? sk.name, body: sk.body, dark: sk.dark,
      belly: sk.belly, accent: sk.accent, ear: sk.ear, tail: sk.tail,
      kart: "#c62828", kartDark: "#8e0000", kartStyle: "standard" };
  };
  const looks = [lookOf("akagitsune", "じぶん"),
    ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
      .map((s: any) => lookOf(s.id))];
  let s = R.createRace(looks, 12345, { trackId: "stardust", mode: "gp" });
  for (let i = 0; i < 20; i++) s = R.restartRace(s);
  check("restart-spam-stable", s.trackId === "stardust" && s.phase !== "finished" &&
    s.time === 0, `phase=${s.phase} time=${s.time}`);
}

// TA記録の同時確定: 同じタイムを2回確定してもベストは
// 1件で、2回目は更新扱いにならない（精算1回の土台）
{
  const entry = { time: 100, bestLap: 32, lapTimes: [33, 33, 34],
    samples: [[0, 0, 0, 0]], skin: "akagitsune", kart: "standard",
    name: "じぶん", at: 1, dnf: false };
  const first = R.taBestUpdate(null, entry);
  const second = R.taBestUpdate(first.best, { ...entry, at: 2 });
  check("ta-double-finish-once", first.isBest === true && second.isBest === false &&
    second.best.time === 100);
  const dnf = R.taBestUpdate(first.best, { ...entry, time: 90, dnf: true });
  check("ta-dnf-no-record", dnf.isBest === false && dnf.best.time === 100);
}

// 開始・送信・精算のUIガード（ソース固定）。連打・同時
// 操作で二重開始・二重送信・二重精算にならないこと
check("start-double-guard", ui.includes("if (startingRef.current) return;"));
check("start-cancel-on-context-change",
  ui.includes("gen !== startGenRef.current"));
check("start-cancel-on-rival-change",
  /startGenRef\.current\+\+[\s\S]{0,200}rivalTarget/.test(ui));
check("start-cancel-on-unmount",
  /useEffect\(\(\) => \(\) => \{ startGenRef\.current\+\+; \}, \[\]\)/.test(ui));
check("result-retry-disabled-while-starting",
  /disabled=\{starting\}[\s\S]{0,200}startRace\(result\.mode\)/.test(ui));
check("ranking-seq-guard", ui.includes("seq !== rankingSeqRef.current"));
check("reward-claimed-once", ui.includes("claimedRef.current = true"));
check("reward-call-sites-two",
  (ui.match(/pr\.onReward\(/g) ?? []).length === 2,
  `sites=${(ui.match(/pr\.onReward\(/g) ?? []).length}`);
// 記録送信: 同じ送信の連打で二重送信にならず、失敗した
// 送信は次の完走の送信に上書きされず再送できる
check("submit-concurrent-guard", ui.includes("submittingRef"));
check("submit-queue-kept", ui.includes("pendingSubmits"));
check("submit-retry-button", ui.includes("オンライン登録をもう一度試す"));
check("submit-stale-guard-by-id", ui.includes("r.submitId === entry.id"));

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
