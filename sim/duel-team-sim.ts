// Duel team / FFA settlement measurement (2026-12-22):
// team formats 1v1-4v4 and FFA (CPU field) finish with
// zero player input, the winner banner matches the final
// score, the win reward lands exactly once (endMatch is
// idempotent), casual formats never move the rating, and
// the fox returns to the gathering hall afterwards.
// Driven headlessly through the shipped Game (stub
// canvas/DOM, the duel-patrol-sim pattern).
//
//   bun sim/duel-team-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};


let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  save.cleared = [1, 2]; save.duelFoundEver = true; // gate found on floor 3
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

function idleToEnd(g: any, capSec = 300) {
  for (let i = 0; i < capSec * 60; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.matchOver) break;
  }
  return g.matchOver;
}

const formats: [string, string, number][] = [
  ["チーム戦1対1", "teamCpu", 1],
  ["チーム戦2対2", "teamCpu", 2],
  ["チーム戦3対3", "teamCpu", 3],
  ["チーム戦4対4", "teamCpu", 4],
  ["フリーフォーオール", "ffaCpu", 2],
];

for (const [label, mode, teamSize] of formats) {
  const g = makeGame();
  const rating0 = g.rating;
  const purse0 = g.purse();
  const entered = g.enterCpuArena(1, mode, teamSize, "all", 0);
  const botCount = g.bots.length;
  const allyBots = g.bots.filter((b: any) => b.team === 0).length;
  const enemyBots = g.bots.filter((b: any) => b.team === 1).length;
  const over = idleToEnd(g);
  const ally = g.myMatchKills +
    g.bots.filter((b: any) => b.team === 0)
      .reduce((a: number, b: any) => a + b.kills, 0);
  const enemy = g.bots.filter((b: any) => b.team === 1)
    .reduce((a: number, b: any) => a + b.kills, 0);
  const topBot = Math.max(0, ...g.bots.map((b: any) => b.kills));
  const won = g.banner === "勝利！";
  const bannerOk = won || g.banner === "敗北…";
  // banner must agree with the final score
  const scoreOk = mode === "ffaCpu"
    ? won === (g.myMatchKills >= topBot)
    : won === (ally > enemy) || (ally === enemy && won);
  // settlement: win pays 4000 * 2^min(5, cleared) once
  const expected = won
    ? Math.round(4000 * Math.pow(2, Math.min(5, g.save.cleared.length)))
    : 0;
  const paid = g.purse() - purse0;
  // idempotent: ending again pays nothing more
  g.endMatch(true, "sim");
  g.endMatch(false, "sim");
  const paidAfterRepeat = g.purse() - purse0;
  const ratingOk = g.rating === rating0 && g.ratedCpuResult === "";
  // banner holds, then back to the gathering hall
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  const hallOk = !g.inArena && g.district === "集いの広間";
  const bannerAtEnd = won ? "勝利！" : "敗北…";
  console.log(
    `${label}: 機械=${botCount}人(味方${allyBots}/敵${enemyBots}) ` +
    (mode === "ffaCpu"
      ? `自分${g.myMatchKills}KO 首位機械${topBot}KO`
      : `${ally} - ${enemy}`) +
    ` 表示=${bannerAtEnd} 報酬=${paid}枚 レート=${g.rating}`);
  check(`${label} 無入力で決着・勝者表示=精算・二重付与0`,
    entered && over && bannerOk && scoreOk &&
    paid === expected && paidAfterRepeat === expected,
    `over=${over} banner=${g.banner} paid=${paid} expected=${expected} ` +
    `repeat=${paidAfterRepeat}`);
  check(`${label} レート不変・集いの広間へ復帰`,
    ratingOk && hallOk,
    `rating=${rating0}->${g.rating} district=${g.district}`);
}

// roster shape per format, before any fighting
{
  let bad = "";
  for (const [label, mode, teamSize] of formats) {
    const g = makeGame();
    g.enterCpuArena(1, mode, teamSize, "all", 0);
    const want = mode === "ffaCpu" ? 7 : teamSize * 2 - 1;
    const ally = g.bots.filter((b: any) => b.team === 0).length;
    const enemy = g.bots.filter((b: any) => b.team === 1).length;
    if (g.bots.length !== want) bad += ` ${label}:bots=${g.bots.length}`;
    if (mode === "teamCpu" &&
        (ally !== teamSize - 1 || enemy !== teamSize))
      bad += ` ${label}:ally=${ally} enemy=${enemy}`;
    if (mode === "ffaCpu" &&
        new Set(g.bots.map((b: any) => b.team)).size !== 7)
      bad += ` ${label}:teams not distinct`;
  }
  check("各形式の人数構成", bad === "",
    `1v1〜4v4・FFA8人${bad}`);
}

// win-side settlement through the same endMatch path:
// reward lands once at the banner, repeats pay nothing,
// rating untouched, hall return follows
for (const [label, mode, teamSize] of formats) {
  const g = makeGame();
  const rating0 = g.rating;
  const purse0 = g.purse();
  g.enterCpuArena(1, mode, teamSize, "all", 0);
  g.endMatch(true, "sim");
  const expected = Math.round(
    4000 * Math.pow(2, Math.min(5, g.save.cleared.length)));
  const paid = g.purse() - purse0;
  g.endMatch(true, "sim");
  const paidAfterRepeat = g.purse() - purse0;
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  check(`${label} 勝利精算は一括1回・レート不変・広間復帰`,
    paid === expected && paidAfterRepeat === expected &&
    g.rating === rating0 && g.ratedCpuResult === "" &&
    !g.inArena && g.district === "集いの広間",
    `paid=${paid} expected=${expected} repeat=${paidAfterRepeat} ` +
    `rating=${g.rating} district=${g.district}`);
}

console.log(failures === 0 ? "全項目PASS" : `${failures}件FAIL`);
process.exit(failures === 0 ? 0 : 1);
