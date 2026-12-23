// Duel gun hit / light-homing measurement (2026-12-22,
// SPEC-2026-12-22.1): hit rate by distance and target
// speed, homing on vs off, no hits through walls (direct
// or splash), no friendly-fire misjudgement, and a band
// where hits are never guaranteed (<=95%) once the
// target actually moves fast — the aim bend and the
// in-flight homing stay a light assist with hard caps,
// never an auto-aim. The flight model uses the shipped
// aimAssistAngle / homingTurn and the shipped hit box
// (62x64 around the 34x44 fox, substepped); the wall,
// splash and ally cases and a moving-target sample are
// driven through the real Game (tryFire +
// updateProjectiles in a team-CPU arena). This is not a
// real two-device online match; that stays unverified.
//
//   bun sim/duel-gun-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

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
let seed = 987654321;
const rng = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// ---- flight model: shipped assist + homing, shipped box ----
// Reticle error uniform within +-0.12 rad of the target
// centre (aiming near the enemy, not pixel-perfect).
function hitRate(dist: number, vy: number, homing: boolean,
  errAmp = 0.12, trials = 400): number {
  const def = G.weaponById("pachinko"); // speed 1080, range 560
  let hits = 0;
  for (let t = 0; t < trials; t++) {
    const err = (rng() * 2 - 1) * errAmp;
    const tx = dist;
    let ty = -vy * (dist / def.speed) / 2;
    const aim = Math.atan2(ty - 12, tx) + err;
    const assisted = G.aimAssistAngle(
      aim, 0, 12, tx, ty, 0, vy, def.speed, def.range);
    let ang = assisted ?? aim;
    let x = Math.cos(ang) * 50;
    let y = 12 + Math.sin(ang) * 50;
    let travelled = 36;
    let turned = 0;
    let hit = false;
    for (let step = 0; step < 120 && !hit; step++) {
      const dt = 1 / 60;
      if (homing) {
        const turn = G.homingTurn(ang, x, y, tx, ty, dt, turned, 0, vy, def.speed);
        turned += turn;
        ang += turn;
      }
      const subs = Math.max(1, Math.min(8, Math.ceil(def.speed * dt / 14)));
      for (let s2 = 0; s2 < subs; s2++) {
        x += Math.cos(ang) * def.speed * dt / subs;
        y += Math.sin(ang) * def.speed * dt / subs;
        travelled += def.speed * dt / subs;
        ty += vy * dt / subs;
        if (x > tx - 31 && x < tx + 31 && y > ty - 34 && y < ty + 30) {
          hit = true;
          break;
        }
        if (travelled >= def.range) break;
      }
      if (travelled >= def.range) break;
    }
    if (hit) hits++;
  }
  return hits / trials;
}

const table: Record<string, { homing: number; bare: number }> = {};
for (const dist of [200, 350, 500]) {
  for (const vy of [0, 250, 450]) {
    const homing = hitRate(dist, vy, true);
    const bare = hitRate(dist, vy, false);
    table[`${dist}/${vy}`] = { homing, bare };
    console.log(
      `INFO dist=${dist} vy=${vy} homing=${(homing * 100).toFixed(1)}% bare=${(bare * 100).toFixed(1)}%`);
  }
}
check("fast-target-never-guaranteed",
  [200, 350, 500].every((d) => (table[`${d}/450`]?.homing ?? 1) <= 0.95),
  `vy450 homing 200=${((table["200/450"]?.homing ?? 0) * 100).toFixed(1)}% ` +
  `350=${((table["350/450"]?.homing ?? 0) * 100).toFixed(1)}% ` +
  `500=${((table["500/450"]?.homing ?? 0) * 100).toFixed(1)}% (all <=95%)`);
check("homing-helps-but-light",
  (table["350/250"]?.homing ?? 0) > (table["350/250"]?.bare ?? 1) + 0.1 &&
  (table["350/250"]?.homing ?? 1) <= 0.95 &&
  G.HOMING_MAX_TURN <= 0.18 && G.HOMING_TURN_RATE <= 0.7 &&
  G.AIM_ASSIST_MAX <= 0.085 && G.AIM_ASSIST_CONE <= 0.21,
  `350/250 homing=${((table["350/250"]?.homing ?? 0) * 100).toFixed(1)}% ` +
  `bare=${((table["350/250"]?.bare ?? 0) * 100).toFixed(1)}% ` +
  `caps turn=${G.HOMING_MAX_TURN}rad rate=${G.HOMING_TURN_RATE}rad/s bend=${G.AIM_ASSIST_MAX}rad`);
{
  const wide = hitRate(350, 0, true, 0.5, 200);
  check("aim-at-empty-air-no-assist",
    G.aimAssistAngle(0.6, 0, 12, 350, 0, 0, 0, 1080, 560) === null &&
    G.homingTurn(0.6, 0, 12, 350, 0, 1 / 60, 0, 0, 0, 1080) === 0 &&
    wide < 0.6,
    `reticle 0.6rad off: no bend, no homing; +-0.5rad aim hits ${(wide * 100).toFixed(0)}%`);
}
check("stationary-close-easy-to-hit",
  (table["200/0"]?.homing ?? 0) >= 0.9,
  `200/0 homing=${((table["200/0"]?.homing ?? 0) * 100).toFixed(1)}% (guns are easy to hit by design)`);

// ---- real Game: wall, splash, ally, moving target ----
function makeArena(): any {
  const save = G.defaultSave();
  save.quality = "normal";
  save.cleared = [1, 2]; save.duelFoundEver = true;
  save.ownedWeapons = ["pachinko", "flamestaff"];
  const g: any = new G.Game(canvasStub, save, {
    onHud() {}, onToast() {}, onSave() {}, onOffline() {},
    onOpenRebirth() {}, onOpenPanel() {},
  });
  g.started = true;
  g.enterCpuArena(1, "teamCpu", 2, "all", 0);
  g.countdownUntil = 0;
  g.time = 10;
  return g;
}
function fireAndSettle(g: any, aim: number, move?: () => void) {
  g.fireCd = 0;
  g.projectiles = [];
  g.aimAngle = aim;
  g.tryFire();
  for (let i = 0; i < 90 && g.projectiles.length > 0; i++) {
    move?.();
    g.updateProjectiles(1 / 60);
  }
  g.particles = [];
}

{
  const g = makeArena();
  const ally = g.bots.find((b: any) => b.team === 0);
  const enemies = g.bots.filter((b: any) => b.team !== 0);
  const enemy = enemies[0];
  const other = enemies[1];
  other.dead = true;
  // ground lane: player x=463, cover pillar x=620..664
  // (y 2460..2650), enemy hugging its far side
  g.px = 463; g.py = 2606; g.vx = 0; g.vy = 0;
  ally.dead = true;
  enemy.x = 700; enemy.y = 2606; enemy.vx = 0; enemy.vy = 0;
  enemy.hp = 100; enemy.dead = false; enemy.invulnUntil = 0;
  g.save.weapon = "pachinko"; // equip is shop-locked mid-arena
  fireAndSettle(g, Math.atan2((enemy.y + 22) - (g.py + 34), (enemy.x + 17) - (g.px + 17)));
  check("wall-direct-no-hit", enemy.hp === 100,
    `enemyHp=${enemy.hp} behind pillar x620..664`);
  // splash weapon bursting on the pillar face must not
  // reach the fox hugging the far side either
  enemy.x = 670; enemy.hp = 100; enemy.invulnUntil = 0;
  g.save.weapon = "flamestaff"; // splash 78
  fireAndSettle(g, Math.atan2((enemy.y + 22) - (g.py + 34), (enemy.x + 17) - (g.px + 17)));
  check("wall-splash-no-hit", enemy.hp === 100,
    `enemyHp=${enemy.hp} splash78 burst on pillar, fox at x670`);
  // same splash in the open does hit (the guard is the
  // wall, not a splash nerf)
  g.py = 2400; enemy.x = 763; enemy.y = 2400; enemy.hp = 100;
  enemy.invulnUntil = 0;
  fireAndSettle(g, Math.atan2((enemy.y + 22) - (g.py + 34), (enemy.x + 17) - (g.px + 17)));
  check("open-splash-still-hits", enemy.hp < 100,
    `enemyHp=${enemy.hp} in the open lane`);
}

{
  const g = makeArena();
  const ally = g.bots.find((b: any) => b.team === 0);
  const enemies = g.bots.filter((b: any) => b.team !== 0);
  const enemy = enemies[0];
  enemies[1].dead = true;
  g.px = 463; g.py = 2400; g.vx = 0; g.vy = 0;
  ally.x = 613; ally.y = 2400; ally.vx = 0; ally.vy = 0;
  ally.hp = 100; ally.dead = false; ally.invulnUntil = 0;
  enemy.x = 813; enemy.y = 2400; enemy.vx = 0; enemy.vy = 0;
  enemy.hp = 100; enemy.dead = false; enemy.invulnUntil = 0;
  g.save.weapon = "pachinko"; // equip is shop-locked mid-arena
  fireAndSettle(g, Math.atan2((enemy.y + 22) - (g.py + 34), (enemy.x + 17) - (g.px + 17)));
  check("ally-no-friendly-fire",
    ally.hp === 100 && enemy.hp < 100 &&
    gameSrc.includes("if (b.dead || b.team === 0 || this.time < b.invulnUntil) continue;") &&
    gameSrc.includes("if (this.arenaMode === \"team\" && f.team === this.myTeam)"),
    `allyHp=${ally.hp} enemyHp=${enemy.hp} (shot passes the ally, hits the enemy)`);
}

{
  // moving-target sample through the real Game
  const g = makeArena();
  const ally = g.bots.find((b: any) => b.team === 0);
  const enemies = g.bots.filter((b: any) => b.team !== 0);
  const enemy = enemies[0];
  enemies[1].dead = true;
  ally.dead = true;
  g.save.weapon = "pachinko"; // equip is shop-locked mid-arena
  let hits = 0;
  const trials = 40;
  for (let t = 0; t < trials; t++) {
    const vy = 250;
    g.px = 463; g.py = 2400; g.vx = 0; g.vy = 0;
    enemy.x = 463 + 350;
    enemy.y = 2400 - vy * (350 / 1080) / 2;
    enemy.vx = 0; enemy.vy = vy;
    enemy.hp = 100; enemy.dead = false; enemy.invulnUntil = 0;
    const err = (rng() * 2 - 1) * 0.12;
    const aim = Math.atan2((enemy.y + 22) - (g.py + 34),
      (enemy.x + 17) - (g.px + 17)) + err;
    fireAndSettle(g, aim, () => { enemy.y += vy / 60; });
    if (enemy.hp < 100) hits++;
  }
  check("real-game-moving-target",
    hits / trials >= 0.4 && hits / trials <= 0.95,
    `dist350 vy250 hits=${hits}/${trials} (${(hits / trials * 100).toFixed(0)}%)`);
}

// online victim-side judgement: a remote bullet that
// died on a wall must not be judged against the body box
// it happens to overlap, and splash needs line of sight
check("online-wall-judgement-guarded",
  gameSrc.includes("deadByWall") &&
  /const inBox = !deadByWall &&/.test(gameSrc),
  "remote direct hit requires the bullet not to have died on a wall");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
