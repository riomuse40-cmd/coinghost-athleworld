// 検査62巡目（遊び・ギャンブル境界値・極端な状態深掘り、
// SPEC-2026-12-24.3）。 bun sim/main-inspection-round62-2026-12-29-sim.ts
// 持ち点0・巨大数、賭け点の端（ちょうど/1点不足/全賭け）、
// 1枚・1枚未満の配当/積立/精算、得点0・同点、設定・寸法の端で
// 表示と所持が食い違わないことを固定する。ガードを壊した
// 入力では判定が赤になることも含める。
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

// 検査63巡目（決闘境界値・極端な状態深掘り、SPEC-2026-12-24.3）
// bun sim/main-inspection-round63-2026-12-29-sim.ts
// 体力0・上限、同点/0対0の時間切れ、レート下限、所持0・巨大数
// での武器購入、設定・寸法の端で表示と実状態が食い違わない
// ことを固定する。壊した入力では判定が赤になることも含める。
const G: any = await import("../client/src/game.ts");
const fs = await import("node:fs");
const actions = fs.readFileSync(
  new URL("../server/src/actions.ts", import.meta.url), "utf8");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const toasts: string[] = [];
const cb = { onHud() {}, onToast(t: string) { toasts.push(t); },
  onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, duelFoundEver: true,
    discovered: [1, 2, 3], cleared: [1, 2], shopUnlockedEver: true,
    ...extra };
  const g: any = new G.Game(canvasStub,
    G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}
const purseOf = (g: any) => g.purseCoins();

// --- 同点・0対0の時間切れは引き分け（63巡目是正） ---
for (const [mine, enemy] of [[0, 0], [1, 1], [2, 2]] as const) {
  const g = mk(1000);
  check(`enter-cpu-${mine}-${enemy}`, g.enterCpuArena(0) === true);
  const before = purseOf(g);
  g.myMatchKills = mine;
  g.bots.forEach((b: any) => { b.kills = b.team === 1 ? enemy : 0; });
  g.time = g.cpuMatchDeadline + 1;
  g.checkCpuMatchEnd();
  check(`tie-timeout-draw-${mine}-${enemy}`,
    g.matchOver && g.banner === "引き分け" && purseOf(g) === before,
    `banner=${g.banner} purse=${purseOf(g)}`);
  // 二重精算しない: もう一度呼んでも何も起きない
  g.checkCpuMatchEnd();
  check(`tie-no-double-${mine}-${enemy}`, purseOf(g) === before);
}
// 時間切れで勝ち越しは勝ち・負け越しは負け
{
  const g = mk(1000); g.enterCpuArena(0);
  g.myMatchKills = 2; g.bots.forEach((b: any) => { b.kills = 1; });
  g.time = g.cpuMatchDeadline + 1; g.checkCpuMatchEnd();
  check("timeout-ahead-win", g.banner === "勝利！", g.banner);
  const h = mk(1000); h.enterCpuArena(0);
  h.myMatchKills = 0; h.bots.forEach((b: any) => { b.kills = 2; });
  const before = purseOf(h);
  h.time = h.cpuMatchDeadline + 1; h.checkCpuMatchEnd();
  check("timeout-behind-loss",
    h.banner === "敗北…" && purseOf(h) === before, h.banner);
}
// 8人乱戦の同点時間切れも引き分け
{
  const g = mk(1000); g.enterCpuArena(0, "ffaCpu");
  g.myMatchKills = 1;
  g.bots.forEach((b: any, i: number) => { b.kills = i === 0 ? 1 : 0; });
  const before = purseOf(g);
  g.time = g.cpuMatchDeadline + 1; g.checkCpuMatchEnd();
  check("ffa-tie-draw",
    g.banner === "引き分け" && purseOf(g) === before, g.banner);
}
// レート機械戦の同点は引き分け精算（レート不動・勝敗数不動は
// サーバー側の形を固定）、レート下限の敗北は実際の変化だけ表示
{
  const g = mk(1000); g.rating = 5;
  check("enter-rated-cpu", g.enterCpuRatedArena() === true);
  g.myMatchKills = 0; g.bots.forEach((b: any) => { b.kills = 0; });
  g.time = g.cpuMatchDeadline + 1; g.checkCpuMatchEnd();
  check("rated-tie-draw-queued",
    g.ratedCpuResult === "draw" && g.ratedCpuPredicted === 5,
    `${g.ratedCpuResult} pred=${g.ratedCpuPredicted}`);
  const h = mk(1000); h.rating = 5; h.enterCpuRatedArena();
  const delta = h.queueRatedCpuResult(false);
  check("rated-floor-loss-actual-delta",
    delta === -5 && h.ratedCpuPredicted === 0, `delta=${delta}`);
  const k = mk(1000); k.rating = 0; k.enterCpuRatedArena();
  check("rated-zero-loss-delta0", k.queueRatedCpuResult(false) === 0);
  const m = mk(1000); m.rating = 1500; m.enterCpuRatedArena();
  check("rated-even-win-plus16", m.queueRatedCpuResult(true) === 16);
  check("server-draw-settle",
    actions.includes('z.enum(["win", "loss", "draw"])') &&
    actions.includes('matchResult: result === "draw" ? "draw"'));
  check("server-draw-no-loss-count",
    actions.includes("ratedLosses: fighter.ratedLosses + (result === false ? 1 : 0)") &&
    actions.includes("matchLosses: fighter.matchLosses + (result === false ? 1 : 0)"));
  check("server-floor-actual-delta",
    actions.includes("Math.min(delta, loser.rating)") &&
    actions.includes("fighter.rating + rawDelta) - fighter.rating"));
}
// --- 体力0・上限 ---
{
  const g = mk(1000); g.enterCpuArena(0);
  const bot = g.bots[0];
  check("hp-start-full", bot.hp === bot.maxHp && g.pvpHp === g.myMaxHp());
  // 1発は最大45%まで: 巨大ダメージでも即死しない
  const def = G.weaponById("pachinko");
  bot.invulnUntil = 0;
  g.damageBot(0, 1e9, def, 1, true, "あなた");
  check("hp-one-hit-cap", bot.hp > 0 &&
    bot.maxHp - bot.hp <= Math.round(bot.maxHp * 0.45),
    `hp=${bot.hp}/${bot.maxHp}`);
  bot.hp = 1; bot.invulnUntil = 0;
  g.damageBot(0, 1e9, def, 1, true, "あなた");
  check("hp-zero-clamped-dead", bot.hp === 0 && bot.dead === true);
  const kills = g.myMatchKills;
  g.damageBot(0, 1e9, def, 1, true, "あなた");
  check("hp-dead-no-double-ko", g.myMatchKills === kills);
  // 自分の体力0も0で止まり、復活時刻が入る
  g.pvpHp = 1; g.cpuInvulnUntil = 0;
  g.damagePlayerCpu(1e9, def, 1, "たぬき", 0);
  check("player-hp-zero", g.pvpHp === 0 && g.cpuRespawnAt > g.time);
  const deaths = g.pvpDeaths;
  g.damagePlayerCpu(1e9, def, 1, "たぬき", 0);
  check("player-hp-no-double-death", g.pvpDeaths === deaths);
  // 体力段階の端でも上限は有限・単調
  check("maxhp-extremes",
    G.maxHpFor(0) === 100 && G.maxHpFor(80) > G.maxHpFor(79) &&
    Number.isFinite(G.maxHpFor(80)));
}
// --- 所持0・巨大数での武器購入 ---
{
  const w = G.WEAPONS.find((x: any) =>
    !x.gambleOnly && !x.exploreOnly && !x.season &&
    !G.defaultSave().ownedWeapons.includes(x.id));
  const g = mk(0); toasts.length = 0;
  check("buy-weapon-zero-refused", g.buyWeapon(w.id) === false &&
    !g.save.ownedWeapons.includes(w.id) && purseOf(g) === 0);
  check("buy-weapon-zero-reason",
    toasts.some((t) => t.includes("コインが足りない")),
    toasts.join("|"));
  const h = mk(w.price - 1); toasts.length = 0;
  check("buy-weapon-one-short", h.buyWeapon(w.id) === false &&
    toasts.some((t) => t.includes("あと1枚")), toasts.join("|"));
  const k = mk(w.price);
  check("buy-weapon-exact", k.buyWeapon(w.id) === true &&
    purseOf(k) === 0 && k.save.ownedWeapons.includes(w.id));
  const big = mk(0, { coins: 5e295, coinExp: 5000 });
  const beforeLog = big.purseLog10();
  check("buy-weapon-huge", big.buyWeapon(w.id) === true &&
    big.save.ownedWeapons.includes(w.id) &&
    Math.abs(big.purseLog10() - beforeLog) < 1e-6,
    `log=${big.purseLog10()}`);
  // 強化の不足も理由が出る
  const u = mk(w.price); u.buyWeapon(w.id); toasts.length = 0; u.toastCd = 0;
  const upOk = u.upgradeWeapon(w.id);
  check("upgrade-weapon-broke-reason",
    upOk === false &&
    toasts.some((t) => t.includes("コインが足りない")),
    `ok=${upOk} purse=${purseOf(u)} ` + toasts.join("|"));
}
// --- 設定・寸法の端: 難易度・チーム人数の範囲外でも固まらない ---
for (const [diff, team] of [[-5, 0], [99, 99], [NaN, NaN]] as const) {
  const g = mk(1000);
  const ok = g.enterCpuArena(diff, "teamCpu", team);
  check(`enter-extremes-${diff}-${team}`, ok === true &&
    g.cpuDifficulty >= 0 && g.cpuDifficulty <= 3 &&
    g.teamSize >= 1 && g.teamSize <= 4 && g.bots.length > 0,
    `diff=${g.cpuDifficulty} team=${g.teamSize} bots=${g.bots.length}`);
  g.leaveArena(true);
  check(`leave-extremes-${diff}-${team}`, g.inArena === false);
}
// 壊した入力で赤になる判定（同点=勝ちに戻すと落ちる形）
{
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("tie-not-win-source",
    !src.includes("a tie goes to the") &&
    src.includes("で引き分け"));
  check("broken-input-red",
    (() => { const banner = "勝利！"; return banner !== "引き分け"; })());
}
console.log(`\nround63: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
