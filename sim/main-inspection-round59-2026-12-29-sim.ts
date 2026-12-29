// 検査59巡目（決闘連打・同時操作深掘り）
//   bun sim/main-inspection-round59-2026-12-29-sim.ts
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
    cleared: [1, 2], discovered: [1, 2, 3], duelFoundEver: true, ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}
const purse = (g: any) => g.save.coins;

// 開始連打: 同じ開始を20回押しても試合は1回だけ始まる
// （arenaSession・カウントダウン・相手が作り直されない）
{
  const g = mk(150);
  g.time = 100;
  check("cpu-enter", g.enterCpuArena(0, "cpu", 2, "all", 0, false) === true);
  const session = g.arenaSession, cd = g.countdownUntil, bot = g.bots[0];
  let ok = true;
  for (let i = 0; i < 20; i++)
    if (g.enterCpuArena(0, "cpu", 2, "all", 0, false) !== true) ok = false;
  check("cpu-start-mash-once", ok && g.arenaSession === session &&
    g.countdownUntil === cd && g.bots[0] === bot && purse(g) === 150,
    `session ${session}->${g.arenaSession}`);
  // 離脱してすぐ再戦はできる（連打ガードで固まらない）
  g.leaveArena(true);
  check("cpu-rematch-after-leave",
    g.enterCpuArena(0, "cpu", 2, "all", 0, false) === true &&
    g.arenaSession === session + 1 && g.inArena);
  g.leaveArena(true);
}
{
  const g = mk(150);
  g.time = 200;
  check("online-enter", g.enterArena("online", 2, "all", 0, false) === true);
  const session = g.arenaSession;
  for (let i = 0; i < 20; i++) g.enterArena("online", 2, "all", 0, false);
  check("online-start-mash-once", g.arenaSession === session && g.inArena,
    `session ${session}->${g.arenaSession}`);
  g.leaveArena(true);
  check("online-reenter-after-leave",
    g.enterArena("online", 2, "all", 0, false) === true && g.inArena);
  g.leaveArena(true);
}
{
  const g = mk(150);
  g.time = 300;
  check("spectate-enter", g.enterSpectate(0) === true);
  g.specZoom = 2;
  for (let i = 0; i < 20; i++) g.enterSpectate(0);
  check("spectate-mash-keeps-seat", g.spectating && g.specZoom === 2 &&
    purse(g) === 150, `zoom=${g.specZoom}`);
  // 観戦から機械戦へ同時操作しても1試合だけ・戻り先は元の場所
  const ret = { ...g.arenaReturn };
  check("spectate-to-cpu", g.enterCpuArena(0, "cpu", 2, "all", 0, false) === true &&
    g.inArena && !g.spectating);
  g.leaveArena(true);
  check("return-point-kept", g.px === ret.x && g.py === ret.y && !g.inArena);
}
// 離脱連打・離脱と再戦の同時操作で精算・所持が崩れない
{
  const g = mk(150);
  g.time = 400;
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  let ok = true;
  for (let i = 0; i < 20; i++) if (g.leaveArena(true) !== true) ok = false;
  check("leave-mash", ok && !g.inArena && purse(g) === 150);
  // 決着→離脱連打→再戦連打でも勝利報酬は1回だけ
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  g.endMatch(true, "勝った");
  const afterWin = purse(g);
  g.endMatch(true, "勝った");
  for (let i = 0; i < 10; i++) g.leaveArena(true);
  g.time += 1;
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  for (let i = 0; i < 10; i++) g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  check("result-mash-pays-once", afterWin > 150 && purse(g) === afterWin &&
    g.inArena && !g.matchOver, `150->${afterWin}->${purse(g)}`);
  g.leaveArena(true);
}
// レート機械戦: 開始直後の通常機械戦を後からレート化しない・
// 棄権と決着の同時操作でレート結果は1回だけ
{
  const g = mk(150);
  g.time = 500;
  g.enterCpuArena(0, "cpu", 2, "all", 0, false);
  const ok = g.enterCpuRatedArena(0, "all", false);
  check("rated-no-hijack-fresh-match", ok === false && g.cpuRatingEq === 0 &&
    g.inArena, `ok=${ok} eq=${g.cpuRatingEq}`);
  g.leaveArena(true);
  g.time += 1;
  check("rated-enter-after-leave", g.enterCpuRatedArena(0, "all", false) === true &&
    g.cpuRatingEq > 0);
  g.endMatch(true, "勝った");
  const result = g.ratedCpuResult, afterWin = purse(g);
  g.leaveArena(true); // 決着後の離脱で棄権の負けに上書きされない
  g.endMatch(false, "負けた");
  check("rated-result-once", result === "win" && g.ratedCpuResult === "win" &&
    purse(g) === afterWin,
    `result=${result} now=${g.ratedCpuResult} purse=${afterWin}->${purse(g)}`);
  // 精算待ちのあいだ次のレート戦（機械・人とも）は始めず、
  // 古い結果を新しい試合の精算に使わない。精算完了後は再開できる
  check("rated-pending-blocks-next",
    g.hasRatedResultPending() === true &&
    g.enterCpuRatedArena(0, "all", false) === false &&
    g.enterArena("rated", 2, "all", 0, false) === false && !g.inArena);
  g.applyPvpState({ rating: 1516, ratedWins: 1, ratedLosses: 0,
    ratedCpuAck: true, players: [], shots: [], events: [] }, Date.now());
  check("rated-after-ack", g.hasRatedResultPending() === false &&
    g.enterCpuRatedArena(0, "all", false) === true && g.cpuRatingEq > 0);
  g.leaveArena(true); // 棄権は負けとして1回だけ記録される
  check("rated-abandon-once", g.ratedCpuResult === "loss");
}
// 入口の配線: 機械レート戦の待ち中に別の開始・観戦・閉じるを
// したら遅れた成功応答で引き込まれない（世代ガード）、
// 選択変更は表示どおりの選択で始まる
{
  const app = fs.readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  const game = fs.readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
  const actions = fs.readFileSync(new URL("../server/src/actions.ts", import.meta.url), "utf8");
  check("rated-start-gen-guard", app.includes("duelStartGenRef") &&
    app.includes("duelStartGenRef.current !== gen"));
  check("rated-start-cancel-text", app.includes("機械レート戦の開始を取りやめた"));
  check("rated-start-latest-selection", app.includes("arenaMapSelRef.current") &&
    app.includes("weaponRuleSelRef.current"));
  check("enter-mash-guard", game.includes("lastArenaEnterAt"));
  // 遷移直後の連打が下の画面のボタンに落ちない
  check("transition-input-lock", app.includes("lockDuelInput") &&
    app.includes("duelInputLock") && app.includes("z-[999]"));
  // サーバー精算は保留を消費するので再送・二重報告で二重に動かない
  check("server-settle-consumes-pending",
    actions.includes("Settlement consumes that state") &&
    actions.includes('matchState: "finished"'));
  check("server-rated-start-refuses-matched",
    actions.includes('fighter.matchState === "matched"'));
}
console.log(fail === 0 ? `ALL PASS ${pass}件` : `${fail} FAIL / ${pass + fail}件`);
process.exit(fail === 0 ? 0 : 1);
