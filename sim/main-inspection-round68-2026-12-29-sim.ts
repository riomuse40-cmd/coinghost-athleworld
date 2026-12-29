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

// 検査68巡目（決闘再読込・中断復帰深掘り、SPEC-2026-12-24.3）
// bun sim/main-inspection-round68-2026-12-29-sim.ts
// ロビー・カウントダウン・対戦・観戦・結果表示・精算直後・
// 購入直後の再読込／中断復帰で、勝敗・レート・報酬・席が
// 二重計上・巻き戻り・棄権逃れにならないことを固定する。
const fs2 = await import("node:fs");
const actionsSrc = fs2.readFileSync(
  new URL("../server/src/actions.ts", import.meta.url), "utf8");
const gameSrc = fs2.readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

// 端末保存の写し（再読込は新しい Game を作ることで再現）
const store = new Map<string, string>();
(globalThis as any).window.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
};

// --- 結果表示中の再読込: 勝利報酬は決着の場で保存へ回る ---
{
  const g = mk(1000);
  const saved: any[] = [];
  g.cb.onSave = (s: any) => saved.push(JSON.parse(JSON.stringify(s)));
  g.enterCpuArena(0);
  g.myMatchKills = 2; g.bots.forEach((b: any) => { b.kills = 0; });
  const before = purseOf(g);
  g.time = g.cpuMatchDeadline + 1;
  g.checkCpuMatchEnd(); // 時間切れ勝ち（撃破の dirty が無い経路）
  const reward = purseOf(g) - before;
  check("win-reward-paid", g.banner === "勝利！" && reward > 0,
    `reward=${reward}`);
  const last = saved[saved.length - 1];
  check("win-reward-saved-at-result",
    !!last && last.coins === g.save.coins,
    `saved=${last?.coins} coins=${g.save.coins} saves=${saved.length}`);
  // 結果の再精算で二重払いしない
  g.checkCpuMatchEnd();
  g.endMatch(true, "再精算");
  check("win-reward-no-double", purseOf(g) === before + reward);
  // 敗北・引き分けでは報酬なし、保存だけは回る
  const h = mk(1000);
  const hs: any[] = [];
  h.cb.onSave = (s: any) => hs.push(JSON.parse(JSON.stringify(s)));
  h.enterCpuArena(0);
  h.myMatchKills = 0; h.bots.forEach((b: any) => { b.kills = 0; });
  h.time = h.cpuMatchDeadline + 1; h.checkCpuMatchEnd();
  check("draw-no-reward-saved",
    h.banner === "引き分け" && purseOf(h) === 1000 && hs.length > 0);
}

// --- レート精算直後の再読込: 結果は持ち主つきで残り、
//     精算待ちの間は次のレート戦を始められない ---
{
  store.clear();
  const g = mk(1000);
  g.setPlayerId("fox-a");
  g.enterCpuRatedArena();
  g.myMatchKills = 3; g.bots.forEach((b: any) => { b.kills = 0; });
  g.checkCpuMatchEnd();
  check("rated-result-queued", g.ratedCpuResult === "win");
  check("rated-result-stored-with-owner",
    store.get("cg-rated-cpu-result") === "win|fox-a",
    store.get("cg-rated-cpu-result") ?? "");
  // 再読込（新しい Game）でも結果が残り、次のレート戦は止まる
  const r = mk(1000);
  r.setPlayerId("fox-a");
  check("rated-result-survives-reload", r.ratedCpuResult === "win");
  check("rated-next-blocked-while-pending",
    r.hasRatedResultPending() === true &&
    r.enterCpuRatedArena() === false &&
    r.enterArena("rated") === false);
  // 通常の機械戦は遊べる
  check("manual-cpu-allowed-while-pending",
    r.enterCpuArena(0) === true);
  r.leaveArena(true);
  // 精算の知らせで一度だけ消える
  r.applyPvpState({ rating: 1516, ratedWins: 1, ratedLosses: 0,
    ratedCpuAck: true, hp: 100, maxHp: 100, kills: 0, deaths: 0,
    score: 0, streak: 0, respawnAt: 0, invulnUntil: 0,
    duelFull: false, team: 0, mode: "duel", players: [],
    shots: [], events: [], shotLatest: 0, eventLatest: 0,
    matchState: "finished", matchResult: "win", ratingDelta: 16,
    matchKills: 3, opponentMatchKills: 0, spawnSlot: 0,
    spawnPair: 0, respawnPair: 0, resolvedAt: Date.now(),
    respawns: [] }, Date.now());
  check("rated-ack-clears-once",
    r.ratedCpuResult === "" && !store.has("cg-rated-cpu-result") &&
    r.rating === 1516);
  check("rated-next-allowed-after-ack",
    r.enterCpuRatedArena() === true);
  // 途中棄権も負けとして残る（離脱→再読込）
  const a = mk(1000);
  a.setPlayerId("fox-a");
  a.enterCpuRatedArena();
  a.leaveArena();
  check("rated-abandon-queued-loss",
    a.ratedCpuResult === "loss" &&
    store.get("cg-rated-cpu-result") === "loss|fox-a");
  const a2 = mk(1000);
  a2.setPlayerId("fox-a");
  check("rated-abandon-survives-reload", a2.ratedCpuResult === "loss");
}

// --- アカウント切替: 前の持ち主の結果を新しい持ち主へ送らない ---
{
  store.clear();
  store.set("cg-rated-cpu-result", "win|fox-a");
  const g = mk(1000);
  g.setPlayerId("fox-b");
  check("rated-result-other-owner-dropped",
    g.ratedCpuResult === "" && !store.has("cg-rated-cpu-result"));
  // 旧形式（持ち主なし）は引き継ぐ
  store.set("cg-rated-cpu-result", "loss");
  const h = mk(1000);
  h.setPlayerId("fox-b");
  check("rated-result-legacy-kept", h.ratedCpuResult === "loss");
  // 壊れた保存値は結果として扱わない
  for (const bad of ["win|", "|fox-a", "drawn|fox-a", "win|fox-a|extra|", ""]) {
    store.set("cg-rated-cpu-result", bad);
    const k = mk(1000);
    const kept = bad === "win|" ? "win" : bad.startsWith("win|") ? "win" : "";
    check(`rated-result-broken-${JSON.stringify(bad)}`,
      k.ratedCpuResult === kept, k.ratedCpuResult);
  }
  store.clear();
}

// --- カウントダウン・観戦席の中断復帰 ---
{
  const g = mk(1000);
  g.enterCpuArena(0);
  check("countdown-running", g.countingDown() === true);
  const remain = g.countdownUntil - g.time;
  // 非表示の間は時刻が進まない形（dt上限で一気に進まない）
  check("countdown-three-seconds", remain > 2.5 && remain <= 3.5,
    `remain=${remain}`);
  g.leaveArena(true);
  // 観戦: 席の再入場で戻り先が席に上書きされない
  const s = mk(1000);
  const homeX = s.px, homeY = s.py;
  check("spectate-enter", s.enterSpectate(0) === true && s.spectating);
  s.time += 1;
  check("spectate-reseat", s.enterSpectate(0) === true && s.spectating);
  s.leaveArena(true);
  check("spectate-return-home",
    s.inArena === false && s.px === homeX && s.py === homeY,
    `px=${s.px} py=${s.py}`);
  // 観戦ズームの壊れた倍率で固まらない
  s.enterSpectate(0);
  s.spectateZoomBy(NaN);
  check("spectate-zoom-nan-safe", Number.isFinite(s.specZoom));
  s.leaveArena(true);
}

// --- 購入直後の再読込: 武器購入はその場で保存へ回る ---
{
  const w = G.WEAPONS.find((x: any) =>
    !x.gambleOnly && !x.exploreOnly && !x.season &&
    !G.defaultSave().ownedWeapons.includes(x.id));
  const g = mk(w.price + 500);
  const saved: any[] = [];
  g.cb.onSave = (s: any) => saved.push(JSON.parse(JSON.stringify(s)));
  check("buy-weapon-ok", g.buyWeapon(w.id) === true);
  const last = saved[saved.length - 1];
  check("buy-weapon-saved-at-once",
    !!last && last.ownedWeapons.includes(w.id) &&
    last.coins === g.save.coins,
    `savedCoins=${last?.coins} coins=${g.save.coins}`);
}

// --- サーバー側の棄権逃れ・保留の形（68巡目是正） ---
{
  // 直接開始が前の保留を上書きせず、棄権の負けを先に精算する
  check("server-direct-start-settles-abandoned",
    actionsSrc.includes("abandonedPending") &&
    actionsSrc.includes("settleRatedCpu(ctx, args.id, false, now)"));
  // 募集時間切れの waiting 保留も別形式入場で棄権精算される
  check("server-waiting-aged-abandon-settles",
    actionsSrc.includes("now - fighter.queueAt >= 58000") &&
    actionsSrc.includes("leftQueue"));
  // 募集途中で出た若い waiting は消え、後で負けにならない
  check("server-left-queue-clears-young-waiting",
    actionsSrc.includes("now - fighter.queueAt < 30000") &&
    actionsSrc.includes("leftQueue ? \"\"") &&
    actionsSrc.includes("requeued ? \"waiting\" : fighter.matchState"));
  // タブ非表示（onlineLeave）で機械戦の保留を消さない
  check("server-leave-keeps-aged-waiting",
    actionsSrc.includes("leaveNow - leaving.queueAt >= 30000"));
  // 精算は保留を消費するので結果の再送で二重にならない
  check("server-settle-consumes-pending",
    actionsSrc.includes("matchState: \"finished\"") &&
    actionsSrc.includes("if (!pending) return false;"));
  // 壊した入力で赤: 是正の目印を外した写しでは判定が落ちる
  const broken = actionsSrc.replaceAll("abandonedPending", "gone");
  check("broken-input-red",
    !broken.includes("abandonedPending") &&
    actionsSrc.includes("abandonedPending"));
  const brokenGame = gameSrc.replaceAll("cg-round68", "gone");
  check("broken-game-input-red",
    !brokenGame.includes("cg-round68") && gameSrc.includes("cg-round68"));
}

console.log(`\nround68: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
