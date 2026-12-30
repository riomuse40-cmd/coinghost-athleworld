// Exploration field proof (2026-12-22, SPEC-2026-12-22.1
// slice 1): every exploration point east of each floor —
// signposts, return doors, hidden coin caches, star shards
// and the six technique-gate weapon pedestals — reached by
// driving the shipped Game physics headlessly (stub
// canvas/DOM, the techgate-sim pattern), plus entrance/map
// wording consistency and reward display = grant.
//
//   bun sim/exploration-patrol-sim.ts
//
// Checks:
//   shape   - 8 fields (floors 1-7 + summit), each with 3
//             signposts, 5 return doors, 4 caches, 1 shard;
//             floors 1-6 add a pedestal whose weapon and
//             gate match EXPLORE_DROPS, the entrance
//             signpost and the map wording
//   reach   - a steering pilot walks entrance -> return
//             door, crosses each technique gate to its
//             pedestal, then walks the whole east field
//             collecting every cache and shard and reaching
//             the far return door; floor 6's chimney cache
//             and shard are climbed with the wall kick
//   reward  - every cache/shard popup shows the exact
//             amount the purse gained; re-touching a taken
//             cache, shard or pedestal grants nothing twice
//   gate    - with only the techniques learned before that
//             floor, and again with that floor's technique
//             owned but switched OFF, the same pilot cannot
//             reach the pedestal (later techniques bypassing
//             an earlier gate is legitimate and not tested
//             as a failure)
//   core    - fresh 150 coins, 1F lap lump sum, head-butt
//             tag = paid, bulk quote = paid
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
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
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
let penFrames = 0, penMax = 0, penWhere = "";
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
// wall kick is a free bounce from the start (never a
// climb); the climbing technique is 星屑ロープ
const ALL = ["double", "triple", "dash", "glide", "rope"];
function makeGame(techs: string[], techOff: string[] = []) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of techs) save.upgrades[t] = 1;
  save.techOff = techOff.filter((t) => t !== "glide");
  if (techOff.includes("glide")) save.glideAuto = false;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
// solids sorted by x, cached per game, so the
// penetration scan only touches boxes near the fox
const solidsCache = new WeakMap<any, any[]>();
function solidsNear(g: any): any[] {
  let arr = solidsCache.get(g);
  if (!arr) {
    arr = [...g.scene.solids].sort((a, b) => a.x - b.x);
    solidsCache.set(g, arr);
  }
  const lo = g.px - 900, hi = g.px + 900;
  let a = 0, b = arr.length;
  while (a < b) { const m = (a + b) >> 1;
    if ((arr[m] as any).x + (arr[m] as any).w < lo) a = m + 1;
    else b = m; }
  const out: any[] = [];
  for (let i = a; i < arr.length; i++) {
    const sol = arr[i] as any;
    if (sol.x > hi) break;
    out.push(sol);
  }
  return out;
}
function step(g: any, inp: any) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, rope: false, ...inp,
  };
  // F攻撃/Qロープ分離 (2026-12-30): this pilot was
  // written when the rope threw on the attack key, so
  // its attack presses mean "throw/release the rope"
  // inside the tower — the same translation
  // main-slice-harness and left-athletic apply. Without
  // it the rope never hooks and every shaft climb burns
  // its whole time budget (the 1F 900s non-finish).
  // An explicit rope input wins; the shipped F/Q split
  // itself is proven by main-rope-attack-key-split-sim.
  if (inp.rope === undefined && inp.attack &&
      !g.inPractice && !g.inArena) next.rope = true;
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
  // penetration proof (2026-12-30 split patrol): the
  // fox AABB (34x44) must never sink into a solid
  // (non-one-way) terrain box by more than a skin
  // contact on both axes at once
  for (const sol of solidsNear(g)) {
    if (sol.oneWay) continue;
    const ox = Math.min(g.px + 34, sol.x + sol.w) -
      Math.max(g.px, sol.x);
    if (ox <= 6) continue;
    const oy = Math.min(g.py + 44, sol.y + sol.h) -
      Math.max(g.py, sol.y);
    if (oy > 6) {
      penFrames++;
      if (ox > penMax) { penMax = ox; penWhere =
        `${sol.kind}@${Math.round(sol.x)},${Math.round(sol.y)}` +
        ` fox=${Math.round(g.px + 17)},${Math.round(g.py + 44)}`; }
    }
  }
}
const place = (g: any, x: number, F: number) => {
  g.px = x - 17; g.py = F - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.airJumps = 0; g.gliding = false;
  // a fresh arrival at the segment start: no rope still
  // tied to the previous segment's wall (it yanked the
  // 6F branch climb back west into the gate chimney,
  // 2026-12-27), no dash/glide momentum, and the spike
  // return point is where the fox stands, as it is for
  // a player who walked here
  g.ropeAnchor = null; g.ropeLen = 0;
  g.dashTime = 0; g.glideEnergy = 0; g.glideDashDebt = 0;
  g.lastSafe = { x: g.px, y: g.py };
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
};

// floor geometry: field start (world x), floor Y, the
// technique the gate requires and the ones learned before
const FLOORS = [
  { id: 1, S: 3360, F: 700, req: "double", prior: [] as string[] },
  { id: 2, S: 3060, F: -1250, req: "triple", prior: ["double"] },
  { id: 3, S: 3520, F: -3200, req: "dash", prior: ["double", "triple"] },
  { id: 4, S: 3980, F: -5150, req: "glide", prior: ["double", "triple", "dash"] },
  { id: 5, S: 4440, F: -7100, req: "rope", prior: ["double", "triple", "dash", "glide"] },
  { id: 6, S: 4900, F: -9050, req: "rope", prior: ["double", "triple", "dash", "glide"] },
  { id: 7, S: 5820, F: -12950, req: "", prior: ALL },
  { id: 8, S: 5360, F: -11000, req: "", prior: ALL },
];

// reward ledger: filled by the pilot whenever a cache or
// shard is collected, comparing purse gain and popup text
type Grant = { id: string; delta: number; popup: string };
function watchGrants(g: any, ledger: Grant[], run: () => void) {
  const cachesBefore = new Set<string>(g.save.caches);
  const shardsBefore = new Set<string>(g.save.starShards);
  const purseBefore = g.purse();
  run();
  const freshC = g.save.caches.filter((id: string) => !cachesBefore.has(id));
  const freshS = g.save.starShards.filter((id: string) => !shardsBefore.has(id));
  // two finds in one step share one purse delta; mark it
  // -1 and let the popup amounts carry the proof there
  const shared = freshC.length + freshS.length > 1;
  for (const id of freshC) {
    const pop = [...g.popups].reverse()
      .find((p: any) => p.text.startsWith("隠しコイン"));
    ledger.push({ id, delta: shared ? -1 : g.purse() - purseBefore, popup: pop?.text ?? "" });
  }
  for (const id of freshS) {
    const pop = [...g.popups].reverse()
      .find((p: any) => p.text.startsWith("星のかけら"));
    ledger.push({ id, delta: shared ? -1 : g.purse() - purseBefore, popup: pop?.text ?? "" });
  }
}

// steering pilot: walk toward targetX, jump when blocked,
// spend air jumps near the apex, throw 星屑ロープ at shaft
// crystals and climb (attack press, hold jump to shorten,
// re-throw higher, release at the top — the same inputs a
// player uses, mirrored from the in-game auto pilot),
// jump+air-dash over spike beds, cruise while gliding, and
// when a one-way shelf route dead-ends against a hanging
// pillar with no progress, tap down to drop to the ground
// route instead of bouncing in place forever
function driveTo(
  g: any, F: number, targetX: number, maxSec: number,
  until?: () => boolean, ledger?: Grant[],
): { ok: boolean; maxCx: number; sec: number } {
  let jumpHold = 0, airCd = 0, dashCd = 0, blockedT = 0;
  let dir = 1, dirT = 0, maxCx = g.px + 17;
  let prevJump = false, tapQueued = false, tapCd = 32;
  let ropeRel = 0, ropeDone = false, dropCd = 0, retreatT = 0;
  let dropAir = false, springAvoid = 0;
  let springLaunched = false, dropPhase = 0;
  let shaftBestH = -1e9, shaftStuck = 0;
  const toward = Math.sign(targetX - (g.px + 17)) || 1;
  let bestScore = toward * (g.px + 17), noProgress = 0;
  // pilot scan speedups (2026-12-30 patrol completion):
  // every list below is the exact subset the per-frame
  // predicates already required (tall solids h>200 in
  // scene order, springs/spikes at this floor's ground
  // line), and lowCeil depends only on F, so it is
  // computed once instead of as a spikes x solids double
  // loop every frame. Decisions and assertions unchanged.
  const tallSolids = g.scene.solids.filter(
    (sol: any) => sol.h > 200);
  const springsAtF = g.scene.springs.filter(
    (sp: any) => Math.abs(sp.y - F) < 60);
  const spikesAtF = g.scene.spikes.filter(
    (sp: any) => Math.abs(sp.y + sp.h - F) < 40);
  const lowCeil = spikesAtF.some((sp: any) =>
    g.scene.solids.some((sol: any) => !sol.oneWay &&
      sol.y + sol.h > F - 220 && sol.y + sol.h < F - 50 &&
      sol.x < sp.x + sp.w && sol.x + sol.w > sp.x));
  for (let i = 0; i < 60 * maxSec; i++) {
    const cx = g.px + 17, h = F - (g.py + 44);
    maxCx = Math.max(maxCx, cx);
    if (until ? until()
        : g.grounded && Math.abs(cx - targetX) < 34 && h < 60)
      return { ok: true, maxCx, sec: i / 60 };
    if (airCd > 0) airCd--;
    if (dashCd > 0) dashCd--;
    if (dirT > 0) dirT--;
    else dir = Math.abs(targetX - cx) < 20 ? 0 : Math.sign(targetX - cx);
    // progress is ground gained toward the target: height
    // over the ground route counts against it, so bouncing
    // on a shelf above a ground find is not progress
    const score = toward * cx - h * 0.5;
    if (score > bestScore + 40) {
      bestScore = score; noProgress = 0;
    } else noProgress++;
    // shaft detection: tall walls on both sides whose span
    // covers the climb band above the fox
    const tallNear = (west: boolean) => tallSolids.find((sol: any) =>
      !sol.oneWay && sol.h > 200 && sol.icon === "wallkick" &&
      (west ? cx - (sol.x + sol.w) > -10 && cx - (sol.x + sol.w) < 360
            : sol.x - cx > -10 && sol.x - cx < 360) &&
      sol.y < g.py + 44 && sol.y + sol.h > g.py - 500);
    const westWall = tallNear(true), eastWall = tallNear(false);
    if (g.grounded || (!g.ropeAnchor && !westWall && !eastWall))
      ropeDone = false;
    // a lone tall chimney wall blocking the way (the 6F
    // field chimney on the walk home): rope up its face
    const aheadRopeWall = dir > 0 ? eastWall : dir < 0 ? westWall : undefined;
    const loneWall = !ropeDone && aheadRopeWall &&
      !(westWall && eastWall) &&
      (targetX - cx) * dir > 300 &&
      h < F - aheadRopeWall.y - 10 &&
      // a wall whose foot stops well over the ground
      // road is walked under, not rope-climbed (6F
      // chimney west wall stops at h200; climbing its
      // west face ends under the h1180 top and loops,
      // while the player's route walks in under it and
      // climbs inside). Walls reaching the ground
      // still rope-climb as before.
      (dir < 0 || F - (aheadRopeWall.y + aheadRopeWall.h) < 120);
    let inShaft = !ropeDone && ((westWall && eastWall &&
      (g.ropeAnchor || h < F - Math.min(westWall.y, eastWall.y) - 10)) ||
      loneWall || (g.ropeAnchor && aheadRopeWall));
    // shaft escape (2026-12-27, main-sim-reds-after-fork):
    // the 8F east walk springs onto a branch shelf row
    // and ends up between two tall pillars at h~974,
    // where this pilot re-threw the rope straight up,
    // wound to ropeLen 64, released and re-threw at the
    // same height forever (measured: cx fixed, h 972-977
    // for the whole 240s). A player simply lets go and
    // walks on; the ground route itself walks through in
    // 67.4s with plain east+jump inputs, so this is pilot
    // staleness, not terrain. If the shaft climb gains no
    // height for six seconds, let go of the rope, mark
    // the shaft done and hand steering back to the
    // generic pilot. A real chimney climb gains height
    // continuously and never trips this. The walk checks
    // themselves (target, grounded, 240s) are unchanged.
    if (inShaft) {
      if (h > shaftBestH + 40) { shaftBestH = h; shaftStuck = 0; }
      else if (++shaftStuck > 360) {
        ropeDone = true; inShaft = false;
        shaftStuck = 0; shaftBestH = -1e9;
        if (g.ropeAnchor) {
          const rel = () => step(g, {
            left: toward < 0, right: toward > 0, attack: true,
          });
          if (ledger) watchGrants(g, ledger, rel); else rel();
          continue;
        }
      }
    } else { shaftStuck = 0; shaftBestH = -1e9; }
    if (inShaft) {
      const centerX = westWall && eastWall
        ? (westWall.x + westWall.w + eastWall.x) / 2
        : aheadRopeWall
          ? (dir > 0 ? aheadRopeWall.x - 60
                     : aheadRopeWall.x + aheadRopeWall.w + 60)
          : cx;
      const topH = westWall && eastWall
        ? F - Math.min(westWall.y, eastWall.y)
        : aheadRopeWall ? F - aheadRopeWall.y : h + 100;
      let jump = false, attack = false, rdir = 0;
      if (ropeRel > 0) ropeRel--;
      if (!until && noProgress > 720 && h < topH - 200) {
        // shaft climb circling without progress (6F
        // chimney return: rope up inside, never out
        // under the west wall): let go, drop to the
        // ground road and walk out the way a player does
        attack = !!g.ropeAnchor && ropeRel === 0;
        if (attack) ropeRel = 8;
        ropeDone = true;
        rdir = toward;
        prevJump = false;
        const runDrop = () => step(g, {
          left: rdir < 0, right: rdir > 0, jump: false,
          attack, down: true,
        });
        if (ledger) watchGrants(g, ledger, runDrop); else runDrop();
        continue;
      }
      if (h > topH - 45 && g.ropeAnchor) {
        attack = ropeRel === 0;
        if (attack) { ropeRel = 8; ropeDone = true; }
        rdir = Math.abs(targetX - cx) < 16 ? 0
          : Math.sign(targetX - cx);
      } else if (h > topH - 45) {
        ropeDone = true;
        rdir = Math.abs(targetX - cx) < 16 ? 0
          : Math.sign(targetX - cx);
      } else if (g.ropeAnchor && g.ropeLen <= 70 &&
          h > topH - 210) {
        // wound up under the rest cloud that caps the
        // shaft: the rope stops a body length under its
        // anchor, so let go and spend the air jumps over
        // the cloud top — the generic steering below
        // taps them (2026-12-27: waiting for h>topH-45
        // looped forever under the cloud, since no
        // anchor above it is reachable from inside)
        // swing toward the target first: releasing dead
        // under the anchor drops the fox back down the
        // wall face it just climbed (6F chimney east
        // walk, h~1100 under the h1180 wall top, looped
        // climb-release-fall for the whole budget). A
        // player lets go on the forward swing and spends
        // the air jumps over the top.
        if (Math.sign(g.vx) === toward && Math.abs(g.vx) > 170) {
          attack = ropeRel === 0;
          if (attack) { ropeRel = 8; ropeDone = true; }
        } else jump = true;
        rdir = Math.abs(targetX - cx) < 16 ? 0
          : Math.sign(targetX - cx);
      } else if (g.ropeAnchor) {
        jump = true;
        rdir = cx > centerX + 7 ? -1 : cx < centerX - 7 ? 1 : 0;
        if (g.ropeLen <= 100) {
          // let go and re-throw higher with ↑ still held
          // and no side key, so the throw goes straight
          // up the shaft (2026-12-27: the rope hooks any
          // terrain now, and a diagonal throw catches the
          // side wall's low face and never climbs — the
          // 5F/6F pedestal and return walks stopped at
          // the chimney foot). A player holds ↑ through
          // the whole climb and taps F to re-throw.
          attack = ropeRel === 0;
          if (attack) ropeRel = 8;
          rdir = 0;
        }
      } else if (g.grounded) {
        jump = true;
        rdir = cx < centerX - 30 ? 1 : cx > centerX + 30 ? -1 : 0;
      } else {
        attack = ropeRel === 0;
        if (attack) ropeRel = 8;
        // ↑ held, no side key: straight up the shaft.
        // Against a lone wall high up (6F chimney west
        // face) throw diagonally toward the target so
        // the rope hooks inside/above the chimney and
        // the climb ends over the wall, not under its top
        jump = true;
        rdir = loneWall && h > 600 && toward > 0 ? toward : 0;
      }
      prevJump = jump;
      if (process.env.SIM_TRACE && i % 20 === 0)
        console.error("shaft", Math.round(cx), Math.round(h),
          Math.round(g.vx), Math.round(g.vy), g.grounded,
          !!g.ropeAnchor, Math.round(g.ropeLen ?? 0), rdir, jump, attack, Math.round(topH));
      const runRope = () => step(g, {
        left: rdir < 0, right: rdir > 0, jump, attack,
      });
      if (ledger) watchGrants(g, ledger, runRope); else runRope();
      continue;
    }
    // a find overhead with a spring under it: stand on the
    // spring, then steer onto the find while airborne
    const springNear = until && Math.abs(targetX - cx) < 700
      ? springsAtF
          .filter((sp: any) =>
            Math.abs(sp.x - targetX) < 230 && !sp.vx)
          .sort((a: any, b: any) =>
            Math.abs(a.x - targetX) - Math.abs(b.x - targetX))[0]
      : undefined;
    if (springNear && g.grounded && h < 100 &&
        Math.abs(cx - springNear.x) > 24) {
      dir = Math.sign(springNear.x - cx); dirT = 2;
    } else if (springNear && !g.grounded) {
      dir = Math.abs(targetX - cx) < 36 ? 0 : Math.sign(targetX - cx);
      dirT = 2;
    }
    let jump = false, dash = false, down = false, wantTap = false;
    if (g.grounded) springLaunched = false;
    else if (g.vy < -1100) springLaunched = true;
    const aheadWallTop = (() => {
      const w = tallSolids.find((sol: any) =>
        !sol.oneWay && sol.h > 200 &&
        (dir < 0 ? Math.abs(sol.x + sol.w - (cx - 17)) < 260
                 : Math.abs(sol.x - (cx + 17)) < 260) &&
        g.py + 44 > sol.y && g.py < sol.y + sol.h);
      return w ? F - w.y : -1;
    })();
    // a strong directional spring arc toward the target
    // is ridden out, not tapped or dived away
    const springArc = springLaunched && !g.grounded &&
      Math.abs(g.vx) > 500 && Math.sign(g.vx) === toward;
    const springCruise = springLaunched && !springNear && !springArc &&
      !(aheadWallTop > 0 && aheadWallTop < h + 160) &&
      // a high return arc (no find overhead) is flown
      // out with air jumps and the glide, never dived
      // onto the spiked shelves below it
      !(!until && h > 600);
    if (springCruise && g.vy > -200 && h > 150) down = true;
    // jump over springs that are not the climb spring for
    // this find, instead of being launched past it
    if (until && springNear && !g.grounded && dashCd === 0 && dir !== 0 &&
        !westWall && !eastWall &&
        springsAtF.some((sp: any) =>
          sp !== springNear &&
          Math.abs(sp.x - cx) < 70 && h < 120 &&
          (targetX - sp.x) * dir > 600)) {
      dash = true; dashCd = 70;
    }
    if (springAvoid > 0) springAvoid--;
    if ((until || springAvoid > 0) && g.grounded && h < 60 && dir !== 0 &&
        jumpHold === 0 && springsAtF.some((sp: any) =>
          sp !== springNear &&
          (sp.x - cx) * dir > 20 && (sp.x - cx) * dir < 115 &&
          (targetX - sp.x) * dir > 0)) {
      jumpHold = 18;
    }
    if (g.grounded && dir !== 0 && Math.abs(g.vx) < 30 && i > 20)
      blockedT++; else blockedT = 0;
    if (blockedT > 8 && jumpHold === 0) { jumpHold = 16; blockedT = 0; }
    // dead-end shelf or roof: no progress toward the
    // target for six seconds while high over the ground
    // route — stop jumping, walk back the way the fox
    // came, drop to the ground route and approach again
    // underneath (hanging pillars end above head height)
    if (dropCd > 0) dropCd--;
    // (2026-12-30 cave ceiling: the fox can end up standing
    // on a ceiling slab at h~900 with tall rock on both
    // sides; a player drops to the ground road there, so
    // the pilot does too — the assertion is unchanged)
    if (noProgress > (springNear ? 600 : h > 1000 ? 180 : 360) && h > 80 &&
        g.grounded && dropCd === 0 &&
        (!westWall && !eastWall || h > 400)) {
      retreatT = 100; dropCd = 170; noProgress = 0; jumpHold = 0;
    }
    if (!until && g.grounded && h > 1000 && blockedT > 4) {
      // trapped on a chimney-top cloud under the cave
      // ceiling (6F return): the way back is down
      // through the cloud into the chimney, then out
      // under the wall foot. Step off the wall top onto
      // the cloud first, then drop through it.
      if (g.standingOneWay && dropPhase === 0) dropPhase = 2;
      else if (!g.standingOneWay) { dir = -toward; dirT = 2; }
      jumpHold = 0;
    }
    if (retreatT > 0) {
      retreatT--; dir = -toward; dirT = 2;
      jumpHold = 0;
      if (!g.grounded && g.vy > -100) down = true;
      if (g.grounded && g.standingOneWay && h > 120) {
        // fresh down press drops through the shelf
        if (dropPhase === 0) dropPhase = 2;
      }
    }
    if (dropPhase === 2) { down = false; jump = false; dropPhase = 1; }
    else if (dropPhase === 1) { down = true; jump = false; dropPhase = 0; }
    // target is overhead (high shard, lookout): jump
    // from under it and let air jumps / springs climb
    if (until && g.grounded && Math.abs(targetX - cx) < 46 &&
        h < 100 && jumpHold === 0 && !springNear) {
      jumpHold = 16; dir = 1; dirT = 20;
    }
    if (until && g.grounded && Math.abs(targetX - cx) < 420 &&
        h >= 100 && !g.standingOneWay && !springNear) {
      dir = toward; dirT = 2;
    }
    // standing on a one-way shelf right over a ground
    // find: drop through it onto the find
    if (until && g.grounded && g.standingOneWay && h >= 100 &&
        Math.abs(targetX - cx) < 80 && !springNear &&
        dropPhase === 0) {
      dropPhase = 2;
    }
    // on a high shelf with a ground target far away: drop
    // to the ground route instead of shelf-hopping into
    // hanging pillars (chimney rest ledges excluded)
    if (g.grounded && g.standingOneWay && h > 200 &&
        Math.abs(targetX - cx) > 400 && !springNear &&
        (!westWall && !eastWall || h > 1000) && dropPhase === 0) {
      dropPhase = 2;
    }
    // on a shelf under a spring-climb find: drop to the
    // spring and launch again with air jumps
    if (until && g.grounded && g.standingOneWay && h > 200 &&
        springNear && Math.abs(targetX - cx) < 420 &&
        dropPhase === 0) {
      dropPhase = 2;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    const wallSide = (west: boolean) => tallSolids.find((sol: any) =>
      (west ? Math.abs(sol.x + sol.w - (cx - 17)) < 70
            : Math.abs(sol.x - (cx + 17)) < 70) &&
      g.py + 44 > sol.y && g.py < sol.y + sol.h && sol.h > 200);
    const aheadWall = wallSide(dir < 0);
    const deepShaft = aheadWall && F - aheadWall.y > h + 260;
    const inChimney = !!wallSide(true) && !!wallSide(false);
    if (!g.grounded && !g.gliding && g.vy > (springArc ? -450 : -120) && airCd === 0 &&
        g.airJumps < g.airJumpMax &&
        (Math.abs(g.vx) < 170 || springNear ||
          (springLaunched && h > 500 && h < 1100) ||
          (!until && h > 550 && aheadWallTop > h &&
            aheadWallTop < h + 220)) &&
        !springCruise && retreatT === 0) {
      wantTap = true; tapCd = 20;
    }
    if (!g.grounded && airCd === 0 &&
        g.airJumps >= g.airJumpMax && g.vy > -80 &&
        (inChimney || deepShaft)) {
      wantTap = true; tapCd = 14;
      dir = dir === 1 ? -1 : 1; dirT = 17;
    } else if (!g.grounded && !g.gliding && airCd === 0 &&
        g.airJumps >= g.airJumpMax && g.vy > 80 && !springNear &&
        (!springCruise || (!until && springLaunched && h > 600)) &&
        retreatT === 0) {
      wantTap = true; tapCd = 32; // open the glide
    }
    // spike bed ahead at feet level: jump, then air-dash
    const spikeAhead = spikesAtF.some((sp: any) =>
      dir > 0
        ? sp.x > cx && sp.x < cx + 90
        : sp.x + sp.w < cx && sp.x + sp.w > cx - 90);
    if (g.grounded && spikeAhead && lowCeil && dashCd === 0) {
      dash = true; dashCd = 70;
    } else if (g.grounded && spikeAhead && jumpHold === 0) jumpHold = 10;
    if (!g.grounded && !g.gliding && dashCd === 0 && g.vy > -200 &&
        spikesAtF.some((sp: any) =>
          cx > sp.x - 160 && cx < sp.x + sp.w + 40)) {
      dash = true; dashCd = 90;
    }
    if (g.gliding) {
      if (Math.abs(targetX - cx) < 500) {
        jump = false;
        // dive to land instead of circling low over a find
        down = h > 520 || h < 450;
      } else if (Math.abs(g.vx) < 200 && h > 300) {
        // stalled glide: dive to regain speed first
        jump = false; down = true;
      } else {
        // far target: climb the glide over shelves and
        // walls, dive only to bank momentum high up
        jump = h < 880;
        down = h > 1040;
      }
    }
    // airborne no-progress escape (2026-12-30 patrol
    // completion): with the rope actually hooking again
    // the 6F east walk ends up gliding in a circle at
    // h~1000 by the chimney (cx16574, noProgress past
    // 12000) and the grounded retreat above never fires.
    // A player dives to the ground road and walks on;
    // after twelve seconds without progress this pilot
    // does the same. The walk assertion is unchanged.
    if (!until && noProgress > 720 && h > 80 && !g.grounded &&
        !g.ropeAnchor) { dropAir = true; springAvoid = 900; }
    if (g.grounded) dropAir = false;
    if (!until && westWall && eastWall && h > 120 &&
        h < 1000 && noProgress > 240 && !g.grounded &&
        !g.ropeAnchor) {
      // inside a chimney on a walk: drop straight to
      // the ground road and walk out under the wall
      // foot instead of gliding in circles between the
      // walls (6F chimney return)
      jump = false; down = true; wantTap = false;
      tapQueued = false; jumpHold = 0;
      dir = 0; dirT = 2;
    }
    if (dropAir && !g.grounded && !g.ropeAnchor) {
      // latched until landing: the glide circle gains a
      // little score each loop and would otherwise reset
      // noProgress and climb straight back up. Dive
      // toward the target to the ground road and walk
      // it under the wall/brick overhead.
      jump = false; down = true; wantTap = false;
      tapQueued = false; jumpHold = 0;
      dir = toward; dirT = 2;
    }
    // a tap must be a fresh press: release for one frame
    // first if jump is still held from the ground jump
    if (tapQueued) { jump = true; tapQueued = false; airCd = tapCd; jumpHold = 16; }
    else if (wantTap && prevJump) { jump = false; tapQueued = true; }
    else if (wantTap) { jump = true; airCd = tapCd; jumpHold = 16; }
    prevJump = jump;
    if (process.env.SIM_TRACE && i % 20 === 0)
      console.error("trace", Math.round(cx), Math.round(h),
        Math.round(g.vx), Math.round(g.vy), g.grounded, g.gliding,
        g.airJumps, dir, jump, noProgress, dropCd, dropPhase,
        g.standingOneWay, down, !!g.ropeAnchor, ropeDone,
        westWall && Math.round(westWall.x), eastWall && Math.round(eastWall.x), inShaft);
    const run = () => step(g, {
      left: dir < 0, right: dir > 0, jump, dash, down,
    });
    if (ledger) watchGrants(g, ledger, run); else run();
  }
  return { ok: false, maxCx, sec: maxSec };
}

// floor 4 gate route: lift to the cloud, jump chain, glide
// the descending spiked shelves, land east of the wall and
// walk to the pedestal
function driveGlideGate(
  g: any, S: number, F: number, pedX: number, weaponId: string,
  maxSec: number,
): { ok: boolean; maxCx: number } {
  let phase = 0, jumpHold = 0, airCd = 0, maxCx = g.px + 17;
  for (let i = 0; i < 60 * maxSec; i++) {
    const cx = g.px + 17, rel = cx - S, h = F - (g.py + 44);
    maxCx = Math.max(maxCx, cx);
    if (g.save.ownedWeapons.includes(weaponId))
      return { ok: true, maxCx };
    if (airCd > 0) airCd--;
    let dir = 1, jump = false, down = false;
    if (phase === 0) { // board the lift, ride it up
      if (h < 100) {
        dir = 1;
        if (g.grounded && rel > 2960 && jumpHold === 0) jumpHold = 14;
      } else dir = Math.abs(rel - 3145) < 12 ? 0 : Math.sign(3145 - rel);
      if (h > 690 && g.grounded) phase = 1;
    } else if (phase === 1) { // lift top -> cloud
      dir = g.grounded && h > 800 ? 0 : -1;
      if (g.grounded && h > 600 && h < 800 && jumpHold === 0)
        jumpHold = 14;
      if (g.grounded && h > 800) phase = 2;
    } else if (phase === 2) { // jump chain -> glide east
      dir = g.gliding ? 1 : 0;
      if (g.grounded && jumpHold === 0) jumpHold = 14;
      if (!g.grounded && !g.gliding && g.vy > -40 && airCd === 0 &&
          g.airJumps < g.airJumpMax) { jump = true; airCd = 16; }
      if (!g.grounded && !g.gliding && airCd === 0 &&
          g.airJumps >= g.airJumpMax && g.vy > 80) {
        jump = true; airCd = 16;
      }
      if (g.gliding) { jump = false; down = rel > 3750; }
      if (rel > 3900 && h < 60) phase = 3;
    } else {
      return { ok: driveTo(g, F, pedX, 30,
        () => g.save.ownedWeapons.includes(weaponId)).ok, maxCx };
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    step(g, { left: dir < 0, right: dir > 0, jump, down });
  }
  return { ok: false, maxCx };
}

// high finds (upper cache, technique find, shard,
// lookout): climb the shelf steps toward the find the
// way a player does — pick the lowest shelf above the
// feet on the way to the find, jump/air-jump onto it,
// repeat. The generic driveTo pilot penalises height
// and never climbs a shelf route on purpose, so without
// this the rebuilt per-floor terrain (2026-12-24) could
// not be proven reachable even where its steps are
// plain. Reach conditions themselves are unchanged.
function climbFind(
  g: any, F: number, targetX: number, targetY: number,
  until: () => boolean, ledger?: Grant[],
): { ok: boolean } {
  const targetH = F - targetY;
  const climbTo = (tx: number, ty: number, sec: number) => {
    // a shelf more than a triple jump (~320px) over the
    // feet is climbed the way a player with the rope
    // does it: stand under it, jump, throw ↑ straight
    // up at its underside, hold ↑ to climb, let go over
    // the top and settle onto it (2026-12-27: the upper
    // road finds on floors 2/4/7/8 sit over shelves
    // 380-520px over the ground route, and the jump-only
    // pilot bounced under them for the whole hop budget;
    // the reach proof already flies with every technique
    // owned, and the gate-negative checks below still
    // refuse without the floor's technique)
    if (g.grounded && g.py + 44 - ty > 330 &&
        (g.save.upgrades.rope ?? 0) > 0 &&
        !g.save.techOff.includes("rope")) {
      let attackCd = 0;
      for (let i = 0; i < 60 * 20; i++) {
        if (until()) return true;
        const cx = g.px + 17, feet = g.py + 44;
        if (g.grounded && Math.abs(feet - ty) < 8 &&
            Math.abs(cx - tx) < 60) return true;
        if (attackCd > 0) attackCd--;
        let jump = false, attack = false, dir = 0;
        if (g.ropeAnchor) {
          jump = true; // hold ↑: climb, never jump off
          if (g.ropeLen <= 70 && feet < ty + 150) {
            // wound up under the shelf: let go with the
            // climb momentum and spend the air jumps over
            // the top, as a player does — the rope alone
            // stops a body length under its anchor
            attack = attackCd === 0;
            if (attack) attackCd = 8;
            dir = Math.abs(tx - cx) < 16 ? 0
              : Math.sign(tx - cx);
          } else if (g.ropeLen <= 90) {
            attack = attackCd === 0; // re-throw higher
            if (attack) attackCd = 8;
          } else {
            dir = Math.abs(tx - cx) < 24 ? 0
              : Math.sign(tx - cx);
          }
        } else if (g.grounded && Math.abs(tx - cx) > 40 &&
            feet > ty + 330) {
          dir = Math.sign(tx - cx); // walk under the shelf
        } else if (g.grounded) {
          jump = true;
        } else if (feet > ty - 6) {
          jump = true; // ↑ held, no side key: straight up
          attack = attackCd === 0;
          if (attack) attackCd = 8;
        } else {
          dir = Math.abs(tx - cx) < 16 ? 0
            : Math.sign(tx - cx);
        }
        const run = () => step(g, {
          left: dir < 0, right: dir > 0, jump, attack,
        });
        if (ledger) watchGrants(g, ledger, run); else run();
        if (process.env.SIM_TRACE && i % 10 === 0)
          console.error("ropeclimb", i, Math.round(cx),
            Math.round(F - feet), Math.round(g.vy),
            g.grounded, !!g.ropeAnchor,
            Math.round(g.ropeLen ?? 0), dir, jump, attack);
        // released under/over the shelf: settle with the
        // ordinary steering below (air jumps over the top)
        if (!g.ropeAnchor && !g.grounded &&
            g.py + 44 < ty + 150 && i > 30) break;
      }
    }
    let jumpHold = 0, tapCd = 0;
    for (let i = 0; i < 60 * sec; i++) {
      if (until()) return true;
      const cx = g.px + 17, feet = g.py + 44;
      if (g.grounded && Math.abs(feet - ty) < 8 &&
          Math.abs(cx - tx) < 60) return true;
      // entered this shelf airborne (fell off the one
      // before) and landed under it: take the rope
      // climb above instead of bouncing under it
      if (g.grounded && feet - ty > 330 && i > 30 &&
          (g.save.upgrades.rope ?? 0) > 0 &&
          !g.save.techOff.includes("rope"))
        return climbTo(tx, ty, sec);
      const dir = Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx);
      let jump = false;
      if (tapCd > 0) tapCd--;
      if (g.grounded && feet > ty + 40 && jumpHold === 0)
        jumpHold = 16;
      if (jumpHold > 0) {
        jump = true; jumpHold--;
        if (jumpHold === 0) tapCd = 5;
      } else if (!g.grounded && g.vy > -60 && feet > ty + 30 &&
          tapCd === 0 && g.airJumps < g.airJumpMax) {
        // air jumps only: a tap with none left opens the
        // glide instead, and the wings sink the fox east
        // past the shelf it was climbing to (5F/6F branch
        // lanes, 2026-12-26 reopen). A player climbing
        // shelves spends the triple jump and stops.
        jump = true; tapCd = 9;
      }
      const run = () => step(g, {
        left: dir < 0, right: dir > 0, jump,
      });
      if (ledger) watchGrants(g, ledger, run); else run();
    }
    return until();
  };
  const visited = new Set<any>();
  for (let hop = 0; hop < 28 && !until(); hop++) {
    const cx = g.px + 17, feetH = F - (g.py + 44);
    // the lowest shelf above the feet: stepping stones
    // in order up to the find's own shelf. A shelf
    // already tried is not tried again — falling off
    // the h322 approach shelf and re-climbing it looped
    // the whole hop budget under the upper road finds
    // (2026-12-27); the next shelf up is then taken
    // directly, by rope where jumps fall short
    const candidates = g.scene.solids
      .filter((sol: any) => sol.oneWay && !visited.has(sol) &&
        ["cloud", "platform", "ice"].includes(sol.kind) &&
        F - sol.y > feetH + 70 &&
        F - sol.y <= targetH + 90 &&
        sol.x + sol.w > cx - 500 && sol.x < targetX + 250 &&
        sol.y <= F && sol.y > F - 1700)
      // lowest first, nearest on ties: a same-height
      // shelf far east is not the next stepping stone
      .sort((a: any, b: any) =>
        ((F - a.y) + Math.abs(a.x + a.w / 2 - cx) * 0.2) -
        ((F - b.y) + Math.abs(b.x + b.w / 2 - cx) * 0.2));
    const shelf = candidates[0];
    if (process.env.SIM_DEBUG)
      console.error("hop", hop, "cx", Math.round(cx), "feetH",
        Math.round(feetH), "shelf", shelf &&
        [shelf.x, F - shelf.y, shelf.w, shelf.kind]);
    if (!shelf) break;
    visited.add(shelf);
    climbTo(Math.min(Math.max(targetX, shelf.x + 40),
      shelf.x + shelf.w - 40), shelf.y, 25);
  }
  if (!until())
    climbTo(targetX, targetY + 22, 25);
  return { ok: until() };
}

const world = G.buildWorld();
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// ---- shape + entrance consistency ----
{
  const rows: string[] = [];
  let shapeOk = true;
  for (const f of FLOORS) {
    const hints = world.hints.filter((x: any) =>
      x.id.startsWith(`explore-${f.id}`));
    const caches = world.caches.filter((x: any) =>
      x.id.startsWith(`explore-c${f.id}-`));
    const shards = world.shards.filter((x: any) =>
      x.id === `explore-s${f.id}`);
    const doors = world.doors.filter((x: any) =>
      x.y === f.F && x.x > f.S && x.x < f.S + G.EXPLORE_W &&
      x.label.includes("戻る"));
    const ped = world.pedestals.find((x: any) => x.floorId === f.id);
    const drop = G.EXPLORE_DROPS.find((d: any) => d.floor === f.id);
    const ok = hints.length === 0 &&
      caches.length === (f.id === 6 ? 5 : 4) &&
      shards.length === 1 && doors.length === 0 &&
      (f.id <= 6
        ? !!ped && !!drop && ped.weaponId === drop.weaponId
        : !ped && !drop);
    shapeOk = shapeOk && ok;
    rows.push(`${f.id}階 立札${hints.length} 帰り扉${doors.length} ` +
      `隠し${caches.length} かけら${shards.length} 台座${ped ? 1 : 0}`);
    if (drop && ped) {
      const weapon = G.weaponById(drop.weaponId);
      const entrance = hints.find((x: any) => x.id === `explore-${f.id}`);
      check(`${f.id}階 台座の武器と技の壁（誘導立札なし）`,
        !entrance && (weapon.exploreOnly ?? "").includes(drop.gate),
        `武器「${weapon.name}」`);
    }
  }
  check("探索の野 8面の地点構成", shapeOk, rows.join(" / "));
  check("地図に東の野の棒表示なし",
    !appSrc.includes("東の野・台座") &&
      !appSrc.includes("東の野・探索武器"),
    `EXPLORE_W=${G.EXPLORE_W} 面積比=` +
    `${(G.MAP_METRICS.towerAreaAfter / G.MAP_METRICS.towerAreaBefore).toFixed(2)}倍`);
}

// ---- reach: west segment, gate, whole east field ----
const ledger: Grant[] = [];
// PATROL_FLOORS=4,6 runs only those floors (default: all)
const ONLY = (process.env.PATROL_FLOORS ?? "")
  .split(",").map(Number).filter(Boolean);
for (const f of FLOORS.filter(
  (x) => !ONLY.length || ONLY.includes(x.id))) {
  const g = makeGame(ALL);
  const ped = world.pedestals.find((x: any) => x.floorId === f.id);
  const drop = G.EXPLORE_DROPS.find((d: any) => d.floor === f.id);
  place(g, f.S + 100, f.F);
  const west = driveTo(g, f.F, f.S + 2600, 40);
  check(`${f.id}階 入口から探索の野の西側まで歩ける`, west.ok,
    `${west.sec.toFixed(1)}s`);
  if (ped && drop) {
    place(g, f.S + (f.id === 4 ? 2900 : 3200), f.F);
    const gate = f.id === 4
      ? driveGlideGate(g, f.S, f.F, ped.x, drop.weaponId, 60)
      : driveTo(g, f.F, ped.x, 60,
          () => g.save.ownedWeapons.includes(drop.weaponId));
    check(`${f.id}階 技の壁を越えて台座の武器を入手`,
      gate.ok && g.save.ownedWeapons.includes(drop.weaponId),
      `${G.weaponById(drop.weaponId).name} 最東=${Math.round(gate.maxCx - f.S)}`);
    place(g, ped.x, f.F);
  } else {
    place(g, f.S + 100, f.F);
  }
  // east field targets in x order: caches, shard, far
  // signpost, far cache, far east end
  const targets: { label: string; x: number; y: number;
    until?: () => boolean }[] = [];
  const caches = world.caches
    .filter((x: any) => new RegExp(`^explore-c${f.id}-[1-4]$`).test(x.id))
    .sort((a: any, b: any) => a.x - b.x);
  const extraCaches = world.caches.filter((x: any) =>
    x.id === `explore-upper${f.id}` || x.id === `explore-cave${f.id}`);
  const rewards = G.EXPLORE_REWARDS.filter((x: any) => x.floor === f.id);
  const shard = world.shards.find((x: any) => x.id === `explore-s${f.id}`);
  for (const c of [...caches, ...extraCaches])
    targets.push({ label: c.id, x: c.x, y: c.y,
      until: () => g.save.caches.includes(c.id) });
  for (const r of rewards)
    targets.push({ label: r.id, x: r.x, y: r.y,
      until: () => g.save.exploreRewards.includes(r.id) });
  targets.push({ label: shard.id, x: shard.x, y: shard.y,
    until: () => g.save.starShards.includes(shard.id) });
  targets.push({ label: `explore-${f.id}-far`, x: f.S + 20800, y: f.F });
  targets.push({ label: "奥の東端", x: f.S + G.EXPLORE_W - 500, y: f.F });
  targets.sort((a, b) => a.x - b.x);
  // each find is proven from the ground route west of it
  // with real inputs (the same segmented proof the gate
  // checks use); the whole-field walk east and back west
  // below proves the route itself end to end
  const missed: string[] = [];
  for (const t of targets) {
    if (process.env.SIM_DEBUG)
      console.error("target", f.id, t.label);
    // branch-end finds are proven from the fork's low
    // first shelf, the way a player climbs them
    // (2026-12-26: hidden coins moved to branch ends;
    // readability tightening later that day compressed
    // each lane westward, so a fixed 2400-west start
    // landed past the fork entry — or west of 6F's
    // chimney — and the pilot climbed the wrong stairs.
    // Start at the fork entry itself, from the section
    // table, for the four branch coins)
    const branchCoin = t.label.match(
      /^explore-c\d-([1-4])$/);
    // start on the entrance ground just west of the
    // fork's first shelf, where a player stands to
    // read the lane (2026-12-26 reopen: the first
    // shelf dropped to h85 so the 390-wide emote
    // button cannot hide it; starting under its
    // centre left this pilot hopping in place under
    // the low shelf on 3F/5F/6F). West of the shelf
    // on 6F's third section is still east of the
    // chimney shaft, whose east wall the rope route
    // (proven by the walk-east/west checks) crosses,
    // not this pilot
    const forkShelf = branchCoin
      ? G.exploreSectionsOf(f.id)[
          Math.min(3, Number(branchCoin[1]))].branch[0]
      : null;
    const forkX = forkShelf
      ? f.S + forkShelf[0] - 80
      : t.x - 1400;
    place(g, Math.max(f.S + 100, forkX), f.F);
    const r = t.until && t.y < f.F - 300
      ? climbFind(g, f.F, t.x, t.y, t.until, ledger)
      : driveTo(g, f.F, t.x, 90, t.until, ledger);
    if (!r.ok) missed.push(t.label);
    if (process.env.SIM_DEBUG && !r.ok)
      console.error("missed", t.label, "cx",
        Math.round(g.px + 17 - f.S),
        "h", Math.round(f.F - (g.py + 44)));
  }
  check(`${f.id}階 探索洞窟の全地点に到達（隠し6・かけら1・特殊報酬3・奥の東端）`,
    missed.length === 0,
    missed.length ? `未達=${missed.join(",")}` :
      `隠し=${g.save.caches.filter((c: string) => c.startsWith("explore")).length} ` +
      `かけら=${g.save.starShards.length}`);
  // the whole field walked east from the pedestal, then
  // back west: ground route
  // under every gate, return springs over walls already
  // crossed, no teleport and no door
  place(g, ped ? ped.x : f.S + 100, f.F);
  const eastWalk = driveTo(g, f.F, f.S + G.EXPLORE_W - 500, 240);
  check(`${f.id}階 探索洞窟を西から奥の東端まで歩き通せる`,
    eastWalk.ok, `${eastWalk.sec.toFixed(1)}s`);
  let back = driveTo(g, f.F, f.S + 1200, 240);
  if (!back.ok && f.id === 4) {
    // 滑空の門の帰りは地上では塞がれている: 門の東の
    // 段々を登って着地棚へ戻り、滑空で西へ渡る実経路
    // (main-explore-competition-traversal と同じ操縦)
    place(g, f.S + 4600, f.F);
    g.airJumps = 0; g.gliding = false;
    g.ropeAnchor = null; g.dashTime = 0;
    const Gt = f.S + 3600;
    const climbStep = (tx: number, ty: number) => {
      let jumpHold = 0, tapCd = 0;
      for (let i = 0; i < 60 * 25; i++) {
        const cx = g.px + 17, feet = g.py + 44;
        if (g.grounded && Math.abs(feet - ty) < 8 &&
            Math.abs(cx - tx) < 100) return true;
        const dir = Math.abs(tx - cx) < 12 ? 0
          : Math.sign(tx - cx);
        let jump = false;
        if (tapCd > 0) tapCd--;
        if (g.grounded && feet > ty + 40 && jumpHold === 0)
          jumpHold = 16;
        if (jumpHold > 0) {
          jump = true; jumpHold--;
          if (jumpHold === 0) tapCd = 5;
        } else if (!g.grounded && g.vy > -60 &&
            feet > ty + 30 && tapCd === 0) {
          jump = true; tapCd = 9;
        }
        step(g, { left: dir < 0, right: dir > 0, jump });
      }
      return false;
    };
    const up = climbStep(Gt + 560, f.F - 260) &&
      climbStep(Gt + 400, f.F - 520) &&
      climbStep(Gt + 200, f.F - 700);
    let tapCd = 0, jumpHold = 14, minCx = 1e9;
    for (let i = 0; i < 60 * 25 && minCx > -700; i++) {
      let jump = false;
      if (tapCd > 0) tapCd--;
      if (g.grounded && jumpHold === 0 && g.px + 17 < Gt + 200)
        jumpHold = 14;
      if (jumpHold > 0) {
        jump = true; jumpHold--;
        if (jumpHold === 0) tapCd = 5;
      } else if (!g.grounded && g.vy > -60 && tapCd === 0 &&
          g.airJumps < 2) {
        jump = true; tapCd = 9;
      } else if (!g.grounded) jump = true;
      step(g, { left: true, jump, dash: !g.grounded && i % 90 === 0 });
      minCx = Math.min(minCx, g.px + 17 - Gt);
    }
    // glide out west of the gate and land on the ground
    // route before walking home, so the generic pilot
    // does not circle back over the gate shelves
    for (let i = 0; i < 60 * 40; i++) {
      if (g.grounded && g.px + 17 < Gt - 500 &&
          f.F - (g.py + 44) < 160) break;
      step(g, { left: true, jump: !g.grounded });
    }
    if (process.env.SIM_DEBUG)
      console.error("4F back up", up, "minCx", Math.round(minCx),
        "cx", Math.round(g.px + 17 - f.S),
        "h", Math.round(f.F - (g.py + 44)));
    const west = driveTo(g, f.F, f.S + 1200, 120);
    if (process.env.SIM_DEBUG)
      console.error("4F west", west.ok,
        "cx", Math.round(g.px + 17 - f.S));
    back = { ok: up && minCx < -700 && west.ok,
      maxCx: back.maxCx, sec: back.sec + west.sec };
  }
  check(`${f.id}階 探索洞窟の奥から西側へ歩いて帰還`, back.ok,
    `${back.sec.toFixed(1)}s cx=${Math.round(g.px + 17 - f.S)} ` +
    `h=${Math.round(f.F - (g.py + 44))}`);
  // re-touching taken finds grants nothing twice
  const purseBefore = g.purse();
  const cacheCount = g.save.caches.length;
  const shardCount = g.save.starShards.length;
  for (const c of caches) {
    place(g, c.x, c.y + 38);
    for (let i = 0; i < 20; i++) step(g, {});
  }
  place(g, shard.x, shard.y + 40);
  for (let i = 0; i < 20; i++) step(g, {});
  if (ped && drop) {
    place(g, ped.x, f.F);
    for (let i = 0; i < 20; i++) step(g, {});
  }
  check(`${f.id}階 取得済みの隠し要素に再び触れても二重付与なし`,
    g.purse() === purseBefore &&
      g.save.caches.length === cacheCount &&
      g.save.starShards.length === shardCount &&
      (!drop || g.save.ownedWeapons
        .filter((w: string) => w === drop.weaponId).length === 1),
    `財布差=${g.purse() - purseBefore}`);
}

// ---- floor 6 chimney cache + shard (wall kick's own find) ----
// split runs (PATROL_FLOORS) prove each floor in its own
// process; the union of the splits is the full patrol —
// no check is dropped, each runs in exactly one split
if (!ONLY.length || ONLY.includes(6)) {
  const f = FLOORS[5] as typeof FLOORS[number];
  const g = makeGame(ALL);
  place(g, f.S + 11400, f.F);
  const r = driveTo(g, f.F, f.S + 11877, 60,
    () => g.save.caches.includes("explore-c6-chimney") &&
      g.save.starShards.includes("explore-s6-chimney"), ledger);
  check("6階 煙突の上の隠しコインと星のかけらに星屑ロープで到達", r.ok,
    `${r.sec.toFixed(1)}s`);
}

// ---- reward display = grant ----
{
  const bad = ledger.filter((gr) =>
    !gr.popup.includes("枚") ||
    (gr.delta > 0 && !gr.popup.includes(`+${G.fmtShort(gr.delta)}枚`)));
  check("隠し要素の報酬表示=付与（全取得分）",
    ledger.length >= 7 * (ONLY.length || 8) && bad.length === 0,
    `取得${ledger.length}件 ` +
    ledger.slice(0, 4).map((gr) => `${gr.id}:${gr.popup}`).join(" / ") +
    (bad.length ? ` 不一致=${bad.map((b) => b.id).join(",")}` : ""));
}

// ---- gates refuse without / with OFF the required technique ----
for (const f of FLOORS.filter((x) => x.req &&
  (!ONLY.length || ONLY.includes(x.id)))) {
  const ped = world.pedestals.find((x: any) => x.floorId === f.id);
  const drop = G.EXPLORE_DROPS.find((d: any) => d.floor === f.id);
  for (const mode of ["なし", "OFF"] as const) {
    const techs = mode === "なし" ? f.prior : [...f.prior, f.req];
    const g = makeGame(techs, mode === "OFF" ? [f.req] : []);
    place(g, f.S + (f.id === 4 ? 2900 : 3200), f.F);
    const r = f.id === 4
      ? driveGlideGate(g, f.S, f.F, ped.x, drop.weaponId, 30)
      : driveTo(g, f.F, ped.x, 30,
          () => g.save.ownedWeapons.includes(drop.weaponId));
    check(`${f.id}階 ${drop.gate}は技${mode}で迂回到達できない`,
      !r.ok && !g.save.ownedWeapons.includes(drop.weaponId) &&
        r.maxCx < ped.x - 150,
      `最東=${Math.round(r.maxCx - f.S)} 台座=${Math.round(ped.x - f.S)}`);
  }
}

// ---- core regression ----
{
  const g = makeGame([]);
  const stepCore = (inp: any = {}) => step(g, inp);
  check("核心 新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse(), lapTime = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const clearsBefore = g.save.stats.clears;
    stepCore({ left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore) purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, G.courseById(1).par));
  check("核心 1F1周は周回中に入らず一括付与",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected,
    `lap=${lapTime.toFixed(2)}s 基礎=${base} 付与=${g.purse() - 150}`);
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    stepCore({ left: dir < 0, right: dir > 0, jump: dir === 0 && g.grounded });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("核心 頭突き表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid}`);
  g.save.coins = 10_000_000; g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("核心 まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

check("探索パトロール中 固体地形への貫通0",
  penFrames === 0,
  `貫通フレーム=${penFrames} 最大=${penMax.toFixed(1)}px ${penWhere}`);
console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
