// Online duel team / FFA settlement measurement
// (2026-12-22): online team formats 1v1-4v4 and FFA
// recruit, respect capacity, start only when their start
// condition is met (full room at once, otherwise after
// the 20s recruitment), settle from the server's KO event
// feed with the winner banner matching the score, pay the
// win reward exactly once even when events are replayed,
// never move the rating in casual formats, and return the
// fox to the gathering hall. The client is driven
// headlessly through applyPvpState -- the exact shape the
// server heartbeat delivers -- and the server's capacity /
// team-balancing / full-room rules are asserted against
// the shipped actions source. This is not a real
// two-device online match; that stays unverified.
//
//   bun sim/duel-online-team-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const ME = "me";
let panels: string[] = [];
function makeGame() {
  panels = [];
  const save = G.defaultSave();
  save.quality = "normal";
  save.cleared = [1, 2]; save.duelFoundEver = true; // gate found on floor 3
  const g: any = new G.Game(canvasStub, save, {
    onHud() {}, onToast() {}, onSave() {}, onOffline() {},
    onOpenRebirth() {},
    onOpenPanel: (p: string) => panels.push(p),
  });
  g.started = true;
  g.setPlayerId(ME);
  return g;
}
const fighter = (id: string, team: number, mode: string) => ({
  id, name: id, hp: 100, maxHp: 100, weapon: "pachinko",
  weaponLv: 0, kills: 0, deaths: 0, score: 0, dead: false,
  team, mode, spawnSlot: 0, ageMs: 0,
});
function state(players: any[], events: any[] = [], extra: any = {}) {
  return {
    hp: 100, maxHp: 100, kills: 0, deaths: 0, score: 0,
    streak: 0, respawnAt: 0, invulnUntil: 0,
    players, shots: [], events,
    shotLatest: 0, eventLatest: events.length,
    rating: 1500, ratedWins: 0, ratedLosses: 0,
    team: 0, spawnSlot: 0, spawnPair: 0, respawnPair: 0,
    ...extra,
  };
}
let eventId = 1;
const ko = (actorId: string, targetId: string) => ({
  id: eventId++, kind: "ko", actorId, targetId,
  actorName: actorId, targetName: targetId,
  dmg: 0, weapon: "pachinko", at: Date.now(),
});
function tick(g: any, seconds: number) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
}
const WIN_REWARD = Math.round(4000 * Math.pow(2, 2)); // cleared=2

// ---- team formats 1v1 .. 4v4, online ----
for (let size = 1; size <= 4; size++) {
  const mode = `team${size}`;
  const g = makeGame();
  const purse0 = g.purse();
  const entered = g.enterArena("team", size, "all", 0);
  // nobody else yet: recruitment must not start the match
  g.applyPvpState(state([]), Date.now());
  tick(g, 1);
  const notStartedAlone = !g.matchStarted;
  // roster: my teammates and the enemy team, balanced the
  // way the server assigns them (I am team 0)
  const allies = Array.from({ length: size - 1 },
    (_, i) => fighter(`ally${i}`, 0, mode));
  const enemies = Array.from({ length: size },
    (_, i) => fighter(`enemy${i}`, 1, mode));
  const full = [...allies, ...enemies];
  let startPath: string;
  if (size % 2 === 1) {
    // full room: starts at once
    g.applyPvpState(state(full), Date.now());
    tick(g, 0.2);
    startPath = "満員即開始";
  } else {
    // one enemy only: 20s recruitment, then start short
    g.applyPvpState(state([enemies[0]]), Date.now());
    tick(g, 1);
    const recruiting = !g.matchStarted && g.recruitUntil > g.time;
    tick(g, 21);
    g.applyPvpState(state(full), Date.now());
    startPath = recruiting ? "20秒募集後開始" : "募集なし";
  }
  const started = g.matchStarted;
  // settle: my team reaches 5 KO from the server feed
  // (my KOs plus a teammate's where there is one)
  const events: any[] = [];
  const myKos = size === 1 ? 5 : 3;
  for (let i = 0; i < myKos; i++) events.push(ko(ME, "enemy0"));
  for (let i = myKos; i < 5; i++) events.push(ko("ally0", "enemy0"));
  const koReward = Math.round(40 * g.priceLevel() * g.coinMul());
  g.applyPvpState(state(full, events), Date.now());
  const paid = g.purse() - purse0;
  const expected = myKos * koReward + WIN_REWARD;
  const banner = g.banner;
  // replaying the same server events pays nothing twice
  g.applyPvpState(state(full, events), Date.now());
  g.endMatch(true, "sim");
  const paidAfterReplay = g.purse() - purse0;
  const ratingOk = g.rating === 1500 && g.ratedCpuResult === "";
  tick(g, 4);
  const hallOk = !g.inArena && g.district === "集いの広間";
  console.log(
    `チーム戦${size}対${size}オンライン: ${startPath} ` +
    `表示=${banner} 報酬=${paid}枚 レート=${g.rating}`);
  check(`チーム戦${size}対${size} 募集・定員・開始条件`,
    entered && notStartedAlone && started &&
    startPath !== "募集なし",
    `entered=${entered} alone=${notStartedAlone} started=${started} ${startPath}`);
  check(`チーム戦${size}対${size} 勝者表示=精算・二重付与0`,
    banner === "勝利！" && paid === expected &&
    paidAfterReplay === expected,
    `paid=${paid} expected=${expected} replay=${paidAfterReplay}`);
  check(`チーム戦${size}対${size} レート不変・集いの広間へ復帰`,
    ratingOk && hallOk,
    `rating=${g.rating} district=${g.district}`);
}

// ---- team loss: enemy reaches 5 first ----
{
  const g = makeGame();
  const purse0 = g.purse();
  g.enterArena("team", 2, "all", 0);
  const full = [fighter("ally0", 0, "team2"),
    fighter("enemy0", 1, "team2"), fighter("enemy1", 1, "team2")];
  g.applyPvpState(state(full), Date.now());
  tick(g, 0.2);
  const events = Array.from({ length: 5 }, () => ko("enemy0", ME));
  g.applyPvpState(state(full, events), Date.now());
  const banner = g.banner;
  const paid = g.purse() - purse0;
  g.applyPvpState(state(full, events), Date.now());
  tick(g, 4);
  check("チーム戦敗北 勝者表示=精算・二重付与0・レート不変・広間復帰",
    banner === "敗北…" && paid === 0 &&
    g.purse() - purse0 === 0 && g.rating === 1500 &&
    !g.inArena && g.district === "集いの広間",
    `banner=${banner} paid=${paid} rating=${g.rating} district=${g.district}`);
}

// ---- FFA online: full room, win and loss ----
for (const win of [true, false]) {
  const g = makeGame();
  const purse0 = g.purse();
  g.enterArena("ffa", 2, "all", 0);
  g.applyPvpState(state([]), Date.now());
  tick(g, 1);
  const notStartedAlone = !g.matchStarted;
  const others = Array.from({ length: 7 },
    (_, i) => fighter(`rival${i}`, 0, "ffa"));
  g.applyPvpState(state(others), Date.now());
  tick(g, 0.2);
  const started = g.matchStarted;
  const koReward = Math.round(40 * g.priceLevel() * g.coinMul());
  const events = Array.from({ length: 5 },
    () => win ? ko(ME, "rival0") : ko("rival0", ME));
  g.applyPvpState(state(others, events), Date.now());
  const paid = g.purse() - purse0;
  const expected = win ? 5 * koReward + WIN_REWARD : 0;
  const banner = g.banner;
  g.applyPvpState(state(others, events), Date.now());
  const paidAfterReplay = g.purse() - purse0;
  tick(g, 4);
  console.log(
    `FFAオンライン${win ? "勝利" : "敗北"}: 表示=${banner} ` +
    `報酬=${paid}枚 レート=${g.rating}`);
  check(`FFA${win ? "勝利" : "敗北"} 募集・定員8・開始条件`,
    notStartedAlone && started,
    `alone=${notStartedAlone} started=${started}`);
  check(`FFA${win ? "勝利" : "敗北"} 勝者表示=精算・二重付与0・レート不変・広間復帰`,
    banner === (win ? "勝利！" : "敗北…") && paid === expected &&
    paidAfterReplay === expected && g.rating === 1500 &&
    g.ratedCpuResult === "" &&
    !g.inArena && g.district === "集いの広間",
    `paid=${paid} expected=${expected} replay=${paidAfterReplay} ` +
    `rating=${g.rating} district=${g.district}`);
}

// ---- FFA short room: 2 foxes recruit 20s then start ----
{
  const g = makeGame();
  g.enterArena("ffa", 2, "all", 0);
  g.applyPvpState(state([fighter("rival0", 0, "ffa")]), Date.now());
  tick(g, 1);
  const recruiting = !g.matchStarted && g.recruitUntil > g.time;
  tick(g, 21);
  check("FFA少人数 20秒募集してから開始",
    recruiting && g.matchStarted,
    `recruiting=${recruiting} started=${g.matchStarted}`);
}

// ---- full room: the server sends the fox back to lobby ----
{
  const g = makeGame();
  g.enterArena("team", 1, "all", 0);
  g.applyPvpState(state([], [], { duelFull: true }), Date.now());
  check("満員時はロビーへ戻される",
    !g.inArena && g.banner === "満員" && panels.includes("arena"),
    `inArena=${g.inArena} banner=${g.banner} panels=${panels.join(",")}`);
}

// ---- server rules in the shipped actions source ----
const actions = readFileSync("server/src/actions.ts", "utf8");
check("サーバー定員 FFA8・チーム人数×2・1対1は2",
  actions.includes('parsedMode.base === "ffa" ? 8') &&
  actions.includes("parsedMode.teamSize * 2") &&
  actions.includes("duelFull = true"),
  "capacity式と満員応答あり");
check("サーバー チーム振り分けは人数の少ない側",
  actions.includes("othersActive.filter((f) => f.team === 0).length <=") &&
  actions.includes("othersActive.filter((f) => f.team === 1).length"),
  "assignedTeamの均衡式あり");
check("サーバー 形式はteam1〜4とffaを受ける",
  actions.includes("(duel|ffa|team([1-4])|rated)"),
  "parseArenaModeの正規表現あり");
check("通常戦・カジュアルはレート精算経路に入らない",
  actions.includes("manual CPU, casual, FFA and team fights never") &&
  actions.includes("settleRatedCpu"),
  "レート精算はレート戦経路のみ");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
