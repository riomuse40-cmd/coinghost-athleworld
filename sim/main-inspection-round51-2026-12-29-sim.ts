// 検査51巡目（決闘再入場・繰り返し深掘り）
//   bun sim/main-inspection-round51-2026-12-29-sim.ts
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
// ロビー入場・機械戦開始・離脱・再入場の繰り返し: 設定・精算・戻り先が混ざらない
{
  const g = mk(1000); const hx = g.px, hy = g.py;
  const settings: any[] = [
    [0, "all", 0, false], [1, "random", 1, true], [2, "gun", 2, false],
    [3, "all", 0, true], [0, "random", 2, false],
  ];
  let okAll = true; let prev = purse(g);
  for (const [diff, rule, map, eq] of settings) {
    if (!g.enterCpuArena(diff, "cpu", 2, rule, map, eq)) okAll = false;
    if (g.weaponRule !== rule || g.equalStats !== eq ||
        g.arenaMapId !== map || g.matchOver || g.myMatchKills !== 0 ||
        g.bots.length !== 1 || g.arenaReturn.x !== hx ||
        g.arenaReturn.y !== hy ||
        g.pvpHp !== g.myMaxHp()) okAll = false;
    g.myMatchKills = 3; g.pvpHp = 5;
    g.endMatch(true, "勝ち"); g.endMatch(true, "勝ち");
    if (purse(g) <= prev) okAll = false;
    prev = purse(g);
    g.leaveArena(true);
    if (g.inArena || g.px !== hx || g.py !== hy || g.bots.length ||
        g.weaponRule !== "all" || g.equalStats || g.hallAt !== 0)
      okAll = false;
  }
  check("cpu-cycle-repeat-clean", okAll, `purse=${purse(g)}`);
  // 離脱せず次戦開始を繰り返しても戻り先は最初の場所
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  g.enterCpuArena(3, "teamCpu", 4, "gun", 2, false);
  const dbl = g.arenaMode === "teamCpu" && g.teamSize === 4 &&
    g.bots.length === 7 && g.arenaReturn.x === hx;
  g.leaveArena(true);
  check("cpu-double-start-return", dbl && g.px === hx && g.py === hy);
  // 観戦→機械戦・機械戦→観戦の直接切替でも戻り先が壊れない
  let direct = g.enterSpectate(1) === true;
  g.enterCpuArena(1, "cpu", 2, "all", 0, false);
  direct = direct && g.arenaReturn.x === hx;
  g.enterSpectate(2);
  direct = direct && g.spectating && g.arenaReturn.x === hx;
  g.leaveArena(true);
  check("spectate-cpu-direct-switch", direct && !g.inArena && g.px === hx);
}
// 観戦入退場の繰り返し: 戻り先・ズーム・カメラが壊れない
{
  const g = mk(150); const hx = g.px, hy = g.py;
  let okAll = true;
  for (let i = 0; i < 6; i++) {
    if (g.enterSpectate(i % 3) !== true) okAll = false;
    if (g.enterSpectate((i + 1) % 3) !== true) okAll = false; // 観戦席から再入場
    g.spectateZoomBy(1.25); g.spectateCycleTarget(1);
    if (!Number.isFinite(g.specZoom) || g.arenaMapId !== (i + 1) % 3)
      okAll = false;
    g.leaveArena(true);
    if (g.inArena || g.px !== hx || g.py !== hy) okAll = false;
  }
  check("spectate-repeat-roundtrip", okAll && purse(g) === 150);
  // 結果表示中に観戦へ入っても集いの広間タイマーが観戦を終わらせない
  g.enterCpuArena(0, "cpu", 2, "random", 1, true);
  g.endMatch(true, "勝ち");
  g.enterSpectate(0);
  const hallCleared = g.hallAt === 0 && g.spectating;
  g.time += 10;
  if (g.hallAt && g.time >= g.hallAt) g.flyToHall();
  check("result-to-spectate-no-hall-flight", hallCleared && g.spectating);
  g.leaveArena(true);
  check("spectate-after-result-leave", !g.inArena && g.px === hx);
}
// 武器ルール・場所・人数切替の繰り返し: 人数とスコア表示が毎回初期化される
{
  const g = mk(1000);
  let okAll = true;
  const modes: any[] = [["teamCpu", 2, 3], ["teamCpu", 3, 5],
    ["teamCpu", 4, 7], ["ffaCpu", 2, 7], ["cpu", 2, 1]];
  for (let r = 0; r < 2; r++)
    for (const [mode, ts, bots] of modes) {
      g.enterCpuArena(1, mode, ts, r ? "gun" : "all", r, false);
      if (g.bots.length !== bots || g.myMatchKills !== 0 ||
          !g.matchScoreText().includes("0")) okAll = false;
      g.myMatchKills = 2;
      g.leaveArena(true);
    }
  check("mode-size-switch-repeat", okAll);
}
// オンライン失敗後の復帰と再試行: 満員・募集離脱・レート待機を繰り返しても固まらない
{
  const g = mk(1000); const hx = g.px;
  const st = (over: any) => ({ hp: 100, maxHp: 100, kills: 0, deaths: 0,
    score: 0, streak: 0, respawnAt: 0, invulnUntil: 0, players: [],
    shots: [], events: [], ...over });
  let okAll = true;
  for (let i = 0; i < 3; i++) {
    if (!g.enterArena("online", 2, "all", i % 3, false)) okAll = false;
    g.applyPvpState(st({ duelFull: true }), Date.now());
    if (g.inArena || g.px !== hx) okAll = false;
    if (!g.enterArena("online", 2, "all", i % 3, false)) okAll = false;
    g.leaveArena(true);
    if (g.inArena || g.px !== hx) okAll = false;
  }
  check("online-full-retry-repeat", okAll);
  // レート待機→取消→機械戦→勝利→通常機械戦: レート精算が混ざらない
  g.enterArena("rated", 2, "all", 0, false);
  g.time += 21; g.updateDuelWait();
  const pending = g.ratedCancelPending === true;
  g.applyPvpState(st({ matchState: "cancelled" }), Date.now());
  const fallback = g.arenaMode === "cpu" && g.cpuRatingEq > 0 &&
    g.bots.length === 1 && !g.matchOver;
  g.endMatch(true, "勝ち");
  const queued = g.ratedCpuResult === "win" && g.ratedCpuPredicted > 0;
  const pred = g.ratedCpuPredicted;
  g.leaveArena(true);
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  g.endMatch(true, "勝ち");
  const notOverwritten = g.ratedCpuResult === "win" &&
    g.ratedCpuPredicted === pred;
  g.applyPvpState(st({ rating: pred, ratedCpuAck: true }), Date.now());
  check("rated-fallback-settle-once", pending && fallback && queued &&
    notOverwritten && g.ratedCpuResult === "" && g.rating === pred,
    `pred=${pred} rating=${g.rating}`);
  g.leaveArena(true);
  // 接続失敗の再試行間隔は上限つきで伸び、固まらない
  check("online-retry-delay-bounded",
    G.onlineRetryDelay(0) === 1000 && G.onlineRetryDelay(3) === 8000 &&
    G.onlineRetryDelay(99) === 30000 && G.onlineRetryDelay(NaN) === 1000);
}
// 前試合の発射・命中キューが次試合・ロビーへ混ざらない（51巡目の失点）
{
  const g = mk(1000);
  g.enterArena("online", 2, "all", 0, false);
  g.shotQueue.push({ x: 1, y: 2, angle: 0, at: performance.now(),
    weapon: "pachinko", weaponLv: 0 });
  g.hitQueue.push({ shotId: 99, pellet: 0 });
  g.leaveArena(true);
  const clearedOnLeave = g.shotQueue.length === 0 &&
    g.hitQueue.length === 0;
  g.enterArena("online", 2, "all", 0, false);
  const out = g.drainPvpOutbox();
  check("queue-not-carried-over", clearedOnLeave &&
    out.shots.length === 0 && out.hits.length === 0);
  // 離脱せず次戦へ移っても前試合のキューは送られない
  g.shotQueue.push({ x: 1, y: 2, angle: 0, at: performance.now(),
    weapon: "pachinko", weaponLv: 0 });
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  check("queue-cleared-on-next-match", g.shotQueue.length === 0 &&
    g.hitQueue.length === 0);
  g.leaveArena(true);
  // 観戦入場でもキューは残らない
  g.enterArena("online", 2, "all", 0, false);
  g.hitQueue.push({ shotId: 7, pellet: 0 });
  g.enterSpectate(0);
  check("queue-cleared-on-spectate", g.shotQueue.length === 0 &&
    g.hitQueue.length === 0 && g.spectating);
  g.leaveArena(true);
}
// 壊した入力では赤になる（静的固定）
{
  const game = fs.readFileSync("client/src/game.ts", "utf8");
  const app = fs.readFileSync("client/src/App.tsx", "utf8");
  const seg = (src: string, from: string, len: number) => {
    const i = src.indexOf(from); return i < 0 ? "" : src.slice(i, i + len);
  };
  check("guard-queue-leave", seg(game, "leaveArena(quiet = false)", 1600)
    .includes("this.shotQueue = [];"));
  check("guard-spectate-bool", game.includes(
    "enterSpectate(mapSel = 0): boolean") &&
    app.includes("const ok = gameRef.current?.enterSpectate(arenaMapSel);"));
  check("broken-queue-red", !seg(
    game.replace("this.shotQueue = [];\n    this.hitQueue = [];\n    this.mouseFire = false;\n    this.px = this.arenaReturn.x;",
      "this.mouseFire = false;\n    this.px = this.arenaReturn.x;"),
    "leaveArena(quiet = false)", 1600).includes("this.shotQueue = [];"));
  check("broken-spectate-bool-red", !app.replace(
    "const ok = gameRef.current?.enterSpectate(arenaMapSel);",
    "gameRef.current?.enterSpectate(arenaMapSel);")
    .includes("const ok = gameRef.current?.enterSpectate(arenaMapSel);"));
  check("broken-reward-red", !seg(
    game.replace("if (this.matchOver) return;\n    this.matchOver = true;",
      "this.matchOver = true;"), "private endMatch(", 200)
    .includes("if (this.matchOver) return;"));
}
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
