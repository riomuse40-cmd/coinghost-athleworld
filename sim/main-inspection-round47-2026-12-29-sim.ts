// 検査47巡目（決闘購入・記録・設定深掘り）
//   bun sim/main-inspection-round47-2026-12-29-sim.ts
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

// 武器購入: 連打で二重請求なし、不足で負残高なし
{
  const w = G.WEAPONS.find((x: any) => !x.gambleOnly && !x.exploreOnly && !x.season && x.price > 0);
  const g = mk(w.price);
  let okCount = 0;
  for (let i = 0; i < 20; i++) if (g.buyWeapon(w.id)) okCount++;
  check("buy-repeat-once", purse(g) === 0 &&
    g.save.ownedWeapons.filter((id: string) => id === w.id).length === 1,
    `purse=${purse(g)} owned=${g.save.ownedWeapons.length}`);
  const poor = mk(w.price - 1);
  let bought = false;
  for (let i = 0; i < 20; i++) bought = g0(poor, w.id) || bought;
  function g0(gg: any, id: string) { return gg.buyWeapon(id); }
  check("buy-insufficient-refused", !bought && purse(poor) === w.price - 1 &&
    !poor.save.ownedWeapons.includes(w.id), `purse=${purse(poor)}`);
  check("buy-unknown-refused", mk(1e9).buyWeapon("no-such-weapon") === false);
}
// 強化: 連打は段階ぶんだけ請求、不足・NaN個数・小数個数で壊れない
{
  const w = G.WEAPONS.find((x: any) => x.id === "pachinko") ?? G.WEAPONS[0];
  const cost0 = G.weaponUpgradeCost(w, 0);
  const g = mk(cost0);
  for (let i = 0; i < 20; i++) g.upgradeWeapon(w.id);
  check("upgrade-repeat-once", (g.save.weaponLv[w.id] ?? 0) === 1 && purse(g) === 0,
    `lv=${g.save.weaponLv[w.id]} purse=${purse(g)}`);
  const poor = mk(cost0 - 1);
  for (let i = 0; i < 20; i++) poor.upgradeWeapon(w.id);
  check("upgrade-insufficient-refused", !(poor.save.weaponLv[w.id] > 0) &&
    purse(poor) === cost0 - 1, `purse=${purse(poor)}`);
  const rich = mk(1e12);
  rich.upgradeWeapon(w.id, NaN);
  check("upgrade-nan-count-noop", !(rich.save.weaponLv[w.id] > 0) && purse(rich) === 1e12);
  rich.upgradeWeapon(w.id, 2.9);
  check("upgrade-fractional-count-whole", rich.save.weaponLv[w.id] === 2 &&
    purse(rich) < 1e12 && Number.isInteger(purse(rich)),
    `lv=${rich.save.weaponLv[w.id]} purse=${purse(rich)}`);
  const hp = mk(4999);
  for (let i = 0; i < 20; i++) hp.buyHpUpgrade();
  check("hp-upgrade-insufficient", hp.save.hpLv === 0 && purse(hp) === 4999);
}
// 壊れたレート・連勝・戦績値: 表示が壊れず記録が更新され続ける
{
  check("sanitize-rating", G.sanitizeRating(NaN) === 1500 &&
    G.sanitizeRating(Infinity) === 1500 && G.sanitizeRating(-50) === 0 &&
    G.sanitizeRating(1500.6) === 1501 && G.sanitizeRating("1600") === 1500 &&
    G.sanitizeRating(1620) === 1620);
  check("sanitize-record", G.sanitizeRecordCount(NaN) === 0 &&
    G.sanitizeRecordCount(-3) === 0 && G.sanitizeRecordCount(7.9) === 7 &&
    G.sanitizeRecordCount("9") === 0 && G.sanitizeRecordCount(Infinity) === 0);
  const g = mk(150);
  g.applyAccountRating(Infinity, -2, 3.7);
  check("account-rating-shaped", g.rating === 1500 && g.ratedWins === 0 &&
    g.ratedLosses === 3, `${g.rating}/${g.ratedWins}/${g.ratedLosses}`);
  g.applyAccountRating(1616, 5, 3);
  check("account-rating-keeps-updating", g.rating === 1616 && g.ratedWins === 5);
  const st = (over: any) => ({ hp: 100, maxHp: 100, kills: 0, deaths: 0,
    score: 0, streak: 0, respawnAt: 0, invulnUntil: 0, players: [],
    shots: [], events: [], ...over });
  g.applyPvpState(st({ rating: NaN, ratedWins: Infinity, ratedLosses: -1,
    hp: NaN, kills: NaN, deaths: -4, score: 12.9, streak: "x" }), Date.now());
  check("heartbeat-broken-shaped", g.rating === 1616 && g.ratedWins === 0 &&
    g.ratedLosses === 0 && Number.isFinite(g.pvpHp) && g.pvpKills === 0 &&
    g.pvpDeaths === 0 && g.pvpScore === 12 && g.pvpStreak === 0 &&
    g.save.pvpKills === 0 && g.save.pvpDeaths === 0,
    `${g.rating} hp=${g.pvpHp} k=${g.pvpKills} d=${g.pvpDeaths}`);
  g.applyPvpState(st({ rating: 1632, ratedWins: 6, ratedLosses: 3,
    kills: 9, deaths: 4, streak: 3 }), Date.now());
  check("heartbeat-record-updates", g.rating === 1632 && g.ratedWins === 6 &&
    g.save.pvpKills === 9 && g.save.pvpDeaths === 4 && g.pvpStreak === 3);
  // 壊れたセーブの戦績も正規化され、その後加算できる
  const raw: any = { ...G.defaultSave(), pvpKills: "12", pvpDeaths: -3,
    weaponLv: { pachinko: "5" }, ownedWeapons: ["pachinko", "pachinko", "bogus"] };
  const n = G.normalizeSave(JSON.parse(JSON.stringify(raw)));
  check("save-record-shaped", n.pvpKills === 0 && n.pvpDeaths === 0 &&
    n.weaponLv.pachinko === undefined &&
    n.ownedWeapons.filter((id: string) => id === "pachinko").length === 1);
}
// ランダム武器・体力均一の設定保持と切替、壊れたルール値
{
  const g = mk(150);
  check("cpu-random-equal-enter", g.enterCpuArena(1, "cpu", 2, "random", 0, true) === true &&
    g.weaponRule === "random" && g.equalStats === true && !!g.randomWeapon &&
    g.myMaxHp() === G.EQUAL_DUEL_HP, `${g.weaponRule} ${g.randomWeapon} hp=${g.myMaxHp()}`);
  g.leaveArena(true);
  check("cpu-random-equal-reenter", g.enterCpuArena(1, "cpu", 2, "random", 0, true) === true &&
    g.equalStats === true && g.myMaxHp() === G.EQUAL_DUEL_HP);
  g.leaveArena(true);
  check("cpu-toggle-off", g.enterCpuArena(1, "cpu", 2, "all", 0, false) === true &&
    g.weaponRule === "all" && g.equalStats === false && g.randomWeapon === "");
  g.leaveArena(true);
  check("cpu-broken-rule-falls-back", g.enterCpuArena(NaN, "cpu", NaN, "bogus", 0, "yes") === true &&
    g.weaponRule === "all" && g.equalStats === false &&
    Number.isInteger(g.cpuDifficulty) && Number.isInteger(g.teamSize) &&
    !g.modeLabel().includes("undefined"), g.modeLabel());
  g.leaveArena(true);
}
// 観戦の入退場繰り返し: 再入場で戻り先が上書きされず、ズームNaNで壊れない
{
  const g = mk(150);
  const homeX = g.px, homeY = g.py;
  let stuck = false;
  for (let i = 0; i < 5; i++) {
    g.enterSpectate(0);
    g.enterSpectate(0); // 観戦席からの再入場
    if (!g.spectating) stuck = true;
    g.spectateZoomBy(NaN);
    g.spectateZoomBy(Infinity);
    g.spectateCycleTarget(NaN);
    if (!Number.isFinite(g.specZoom)) stuck = true;
    g.leaveArena(true);
    if (g.inArena || g.px !== homeX || g.py !== homeY) stuck = true;
  }
  check("spectate-repeat-roundtrip", !stuck && purse(g) === 150,
    `px=${g.px} home=${homeX} zoom=${g.specZoom}`);
}
// 機械戦の報酬精算は1回だけ
{
  const g = mk(150);
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  const before = purse(g);
  g.endMatch(true, "勝ち");
  const afterOnce = purse(g);
  g.endMatch(true, "勝ち");
  g.endMatch(true, "勝ち");
  check("cpu-reward-once", afterOnce > before && purse(g) === afterOnce,
    `${before}->${afterOnce}->${purse(g)}`);
  g.leaveArena(true);
}
// 壊した入力では赤になる（静的固定）
{
  const game = fs.readFileSync("client/src/game.ts", "utf8");
  const app = fs.readFileSync("client/src/App.tsx", "utf8");
  const seg = (src: string, from: string, len: number) => {
    const i = src.indexOf(from); return i < 0 ? "" : src.slice(i, i + len);
  };
  check("guard-spectate-reseat", seg(game, "enterSpectate(mapSel = 0)", 1600)
    .includes("if (!reseat)"));
  check("guard-zoom-nan", seg(game, "spectateZoomBy(factor: number)", 500)
    .includes("Number.isFinite(factor)"));
  check("guard-rating-entry", game.includes("sanitizeRating(state.rating, this.rating)") &&
    app.includes("sanitizeRating(blob.rating)"));
  check("broken-reseat-red", !seg(
    game.replace("if (!reseat) {", "if (true) {"), "enterSpectate(mapSel = 0)", 1600)
    .includes("if (!reseat)"));
  check("broken-zoom-red", !seg(
    game.replace("if (!Number.isFinite(factor) || factor <= 0) return;", ""),
    "spectateZoomBy(factor: number)", 500).includes("Number.isFinite(factor)"));
  check("broken-rating-red", !game.replace(
    "sanitizeRating(state.rating, this.rating)", "state.rating")
    .includes("sanitizeRating(state.rating, this.rating)"));
  check("broken-reward-red", !seg(
    game.replace("if (this.matchOver) return;\n    this.matchOver = true;",
      "this.matchOver = true;"), "private endMatch(", 200)
    .includes("if (this.matchOver) return;"));
}
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
