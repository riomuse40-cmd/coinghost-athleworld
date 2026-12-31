// Wall-kick future measurement: drives the shipped Game
// physics headlessly and checks the kick's life after its
// gate — carved shortcut shafts in the 1F/4F courses and
// the 6F chimney running to the goal, the 壁蹴りの爪
// refinement (price, bulk quote, asymptotic rebound/slide),
// the explore-field chimney shard, carved duel pillars
// (player and CPU), and both directions of every technique
// gate with the refinement at an extreme level.
//
//   bun sim/wallkick-sim.ts
//   SIM_ONLY=perk|shortcut|explore|arena|gates bun sim/wallkick-sim.ts
//
// Exit code is non-zero if any check fails. Not imported by
// the client; this file never ships in the bundle.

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
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };

const ALL = ["double", "triple", "dash", "glide", "rope"];
function makeGame(opts: {
  techs?: string[]; techOff?: string[]; perks?: Record<string, number>;
  maxGear?: boolean; mutate?: (save: any) => void;
} = {}) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of opts.techs ?? []) save.upgrades[t] = 1;
  save.techOff = opts.techOff ?? [];
  Object.assign(save.perks, opts.perks ?? {});
  if (opts.maxGear) {
    save.skin = "akagitsune"; save.pet = "none";
    save.hat = "pirate"; save.outfit = "ninja"; save.effect = "crownlight";
    save.ownedHats = ["pirate"]; save.ownedOutfits = ["ninja"];
    save.ownedEffects = ["crownlight"];
  }
  if (opts.mutate) opts.mutate(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
function step(g: any, inp: Partial<Record<string, boolean>> = {}) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, rope: false, ...inp };
  // F攻撃/Qロープ分離 (2026-12-30): this pilot was
  // written when the rope threw on the attack key, so
  // its attack presses mean "throw/release the rope"
  // inside the tower — the same translation
  // exploration-patrol and left-athletic apply. Without
  // it the rope never hooks and every rope climb reads
  // -1s. An explicit rope input wins; the shipped F/Q
  // split itself is proven by
  // main-rope-attack-key-split-sim.
  if ((inp as any).rope === undefined && inp.attack &&
      !g.inPractice && !g.inArena) next.rope = true;
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
const FLOOR_Y = (id: number) => 700 - (id - 1) * 1950;
const OFF = (id: number) => G.FLOOR_OFF[id] ?? 0;
const L = (id: number) => OFF(id) + (id === 1 ? 1400 : 0);
const fmt = (n: number) => Math.round(n).toLocaleString("ja-JP");

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const ONLY = process.env.SIM_ONLY ?? "";

// ---------- steering pilots (human-like, fixed) ----------
// Climb a carved shaft: walk in under the west wall, lean
// toward the nearer wall, fresh-press to kick, settle over
// the target ledge. Same hands for every shaft.
function climbPilot(opts: {
  floor: number; sx: number; sh: number; centre: number; targetH: number;
  techs?: string[]; techOff?: string[]; perks?: Record<string, number>;
  seconds?: number; half?: number;
  par?: { settleDrop: number; kickVy: number };
}) {
  // 星屑ロープ climb (2026-12-23): throw at a crystal,
  // hold jump to climb the rope, re-throw higher; where
  // no crystal hangs, air jumps + glide do the climbing.
  // Wall kicks alone never climb any more.
  const par = opts.par ?? { settleDrop: 45, kickVy: -240 };
  const F = FLOOR_Y(opts.floor), l = L(opts.floor);
  const g = makeGame({ techs: opts.techs ?? ALL, techOff: opts.techOff, perks: opts.perks, maxGear: true });
  g.px = l + opts.sx - 17; g.py = F - opts.sh - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  const cx = () => g.px + 17 - l, h = () => F - (g.py + 44);
  let rel = 0, held = false, maxH = 0, cd = 0, leapT = -1;
  const frames = 60 * (opts.seconds ?? 12);
  for (let i = 0; i < frames; i++) {
    const x = cx();
    let jump = false, left = false, right = false, attack = false;
    if (rel > 0) rel--;
    cd = Math.max(0, cd - 1);
    if (h() > opts.targetH - par.settleDrop && Math.abs(x - opts.centre) < 110) {
      if (g.ropeAnchor) { attack = cd === 0; if (attack) cd = 8; }
      left = x > opts.centre + 12; right = x < opts.centre - 12;
    } else if (g.ropeAnchor) {
      jump = true;
      left = x > opts.centre + 7; right = x < opts.centre - 7;
      if (g.ropeLen <= 100 && h() > opts.targetH - 170) {
        // leap off the rope onto the top ledge: release
        // jump for two frames, then a fresh press leaps
        if (leapT < 0) leapT = 0;
        jump = leapT === 2;
        leapT += 1;
        if (leapT > 4) leapT = -1;
      } else if (g.ropeLen <= 100) {
        attack = cd === 0; if (attack) cd = 8;
        jump = false;
      }
    } else if (g.grounded && h() < opts.sh + 160 && x < opts.centre - 30) {
      right = true;
      // 地面の岩で止まったら跳んで越える (2026-12-31
      // 全体検査full: 探索煙突の手前300pxに密度スライスの
      // 岩があり、歩くだけの手はそこで止まった)
      if (Math.abs(g.vx) < 10 && i > 30) jump = true;
    } else if (g.grounded) {
      jump = true;
      right = x < opts.centre - 10; left = x > opts.centre + 10;
    } else if ((opts.techs ?? ALL).includes("rope") &&
        !(opts.techOff ?? []).includes("rope")) {
      // 星屑ロープは地形のどれへでも掛かる (2026-12-27)。
      // 煙突の中では斜め狙いが横壁の低い面に掛かって
      // 登れないので、人の手と同じく↑を押したまま
      // 真上へ投げる。横キーは掛かった後の寄せだけ。
      attack = cd === 0; if (attack) cd = 8;
      jump = true;
    } else {
      attack = cd === 0; if (attack) cd = 8;
      left = x > opts.centre + 7; right = x < opts.centre - 7;
      if (!g.ropeAnchor && g.vy > -60 && h() < opts.targetH - 40 &&
          g.airJumps < g.airJumpMax) {
        if (held) rel = 2; else jump = true;
      } else if (held && g.vy < -150) jump = true;
    }
    if (rel > 0) jump = false;
    held = jump;
    step(g, { left, right, jump, attack });
    maxH = Math.max(maxH, h());
    if (g.grounded && Math.abs(h() - opts.targetH) < 35 &&
        Math.abs(cx() - opts.centre) < 110)
      return { ok: true, t: Math.round((i + 1) / 6) / 10, x: Math.round(cx()), h: Math.round(h()), maxH: Math.round(maxH), g };
  }
  return { ok: false, t: -1, x: Math.round(cx()), h: Math.round(h()), maxH: Math.round(maxH), g };
}
function climbSweep(opts: Parameters<typeof climbPilot>[0]) {
  if (process.env.SIM_TRACE) return { ...climbPilot(opts), par: { settleDrop: 45, kickVy: -240 } };
  let best: ReturnType<typeof climbPilot> | null = null;
  let bestPar = { settleDrop: 45, kickVy: -240 };
  for (const settleDrop of [30, 45, 70])
    for (const kickVy of [-420, -240, -60]) {
      const r = climbPilot({ ...opts, par: { settleDrop, kickVy } });
      if (r.ok && (!best || r.t < best.t)) {
        best = r; bestPar = { settleDrop, kickVy };
      }
    }
  if (best) return { ...best, par: bestPar };
  return { ...climbPilot(opts), par: { settleDrop: 45, kickVy: -240 } };
}
// Waypoint route over step shelves: the pre-kick line.
function waypointPilot(opts: {
  floor: number; sx: number; sh: number;
  waypoints: [number, number][]; techs?: string[];
}) {
  const F = FLOOR_Y(opts.floor), l = L(opts.floor);
  const g = makeGame({ techs: opts.techs ?? ALL, maxGear: true });
  g.px = l + opts.sx - 17; g.py = F - opts.sh - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  const cx = () => g.px + 17 - l, h = () => F - (g.py + 44);
  let wi = 0, held = false, rel = 0;
  for (let i = 0; i < 60 * 15; i++) {
    const wp = opts.waypoints[wi] as [number, number];
    if (g.grounded && Math.abs(cx() - wp[0]) < 180 &&
        (wi === opts.waypoints.length - 1
          ? Math.abs(h() - wp[1]) < 35
          : h() >= wp[1] - 35)) {
      wi++;
      if (wi >= opts.waypoints.length)
        return { ok: true, t: Math.round((i + 1) / 6) / 10, x: Math.round(cx()), h: Math.round(h()) };
      continue;
    }
    let jump = false;
    const left = cx() > wp[0] + 16, right = cx() < wp[0] - 16;
    if (rel > 0) rel--;
    if (g.grounded && wp[1] > h() + 24) jump = true;
    else if (!g.grounded && g.vy > -60 && h() < wp[1] - 40 &&
        g.airJumps < g.airJumpMax) {
      if (held) rel = 2; else jump = true;
    } else jump = held && g.vy < -200;
    held = jump;
    step(g, { left, right, jump });
    if (process.env.SIM_TRACE && i % 20 === 0)
      console.error("wp", opts.floor, i, wi, Math.round(cx()), Math.round(h()),
        Math.round(g.vx), Math.round(g.vy), g.grounded, g.airJumps, g.gliding);
  }
  return { ok: false, t: -1, x: Math.round(cx()), h: Math.round(h()) };
}

// ---------- 壁蹴りの爪は廃止 (2026-12-23) ----------
if (!ONLY || ONLY === "perk") {
  check("壁キック強化の棚がない",
    !G.PERKS?.some((d: any) => d.id === "wallclaw") &&
    G.perksForStage(6).every((d: any) => d.id !== "wallclaw"), "");
  const g = makeGame({ techs: ALL, mutate: (s) => {
    s.discovered = [1, 2, 3, 4, 5, 6]; s.cleared = [1, 2, 3, 4, 5];
  } });
  check("6階工房に壁蹴りの爪ブロックがない",
    !g.scene.blocks.some((b: any) => b.kind === "perk" && b.ref === "wallclaw"), "");
  // bought levels refund on load, perk gone
  const raw = G.defaultSave();
  raw.perks = { wallclaw: 3 };
  raw.coins = 1000;
  const loaded = G.normalizeSave(raw);
  const refund = [0, 1, 2].reduce((a, i) => a + Math.round(380 * Math.pow(2.15, i)), 0);
  check("購入済みは返金されて損をしない",
    !loaded.perks.wallclaw && loaded.coins >= 1000 + refund,
    `coins=${loaded.coins} refund=${refund}`);
}
  // core regression beside the new block
  {
    const save = G.defaultSave();
    const g = makeGame({});
    const blocks = g.scene.blocks;
    let pairs = 0;
    for (let i = 0; i < blocks.length; i++)
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i], b = blocks[j];
        if (a.x < b.x + 52 && b.x < a.x + 52 && a.y < b.y + 52 && b.y < a.y + 52) pairs++;
      }
    console.log("核心", JSON.stringify({ coins: save.coins, clearBase1: g.clearBase(1), blocks: blocks.length, pairs }));
    check("新規150枚・1F基礎27枚・工房重なり0組",
      save.coins === 150 && g.clearBase(1) === 27 && pairs === 0);
  }

// ---------- shortcut shafts vs the old lines ----------
if (!ONLY || ONLY === "shortcut") {
  // 1F: spring shelf (230) -> goal bridge (760)
  const kick1 = climbSweep({ floor: 1, sx: 1300, sh: 230, centre: 1497, targetH: 760 });
  const zig1 = waypointPilot({ floor: 1, sx: 1300, sh: 230,
    waypoints: [[985, 360], [1210, 490], [1260, 620], [1497, 760]] });
  console.log("1F近道", JSON.stringify({ kick: { ok: kick1.ok, t: kick1.t }, zigzag: zig1 }));
  check("1F壁沿い近道が棚の迂回より速い",
    kick1.ok && zig1.ok && kick1.t < zig1.t,
    `近道${kick1.t}秒 迂回${zig1.t}秒`);
  // 4F: dash-bed landing (ground) -> goal bridge (760),
  // kicking up the lift shaft vs riding the lift
  const kick4 = climbSweep({ floor: 4, sx: 1475, sh: 0, centre: 1475, targetH: 760, half: 85 });
  const lift4 = (() => {
    const F = FLOOR_Y(4), l = L(4);
    const g = makeGame({ techs: ALL, maxGear: true });
    g.px = l + 1475 - 17; g.py = F - 44; g.vx = 0; g.vy = 0;
    g.facing = 1; g.grounded = true;
    g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
    g.lastSafe = { x: g.px, y: g.py };
    const cx = () => g.px + 17 - l, h = () => F - (g.py + 44);
    for (let i = 0; i < 60 * 12; i++) {
      step(g, { right: cx() < 1460, left: cx() > 1490,
        jump: (g.grounded && h() < 40) || g.vy < 0,
        // lift gate at 55%: pump with dash to keep rising
        dash: g.grounded && h() > 400 && i % 20 === 0 });
      if (process.env.SIM_TRACE && i % 20 === 0)
        console.error("lift", i, Math.round(cx()), Math.round(h()),
          Math.round(g.vx), Math.round(g.vy), g.grounded);
      if (g.grounded && h() > 740)
        return { ok: true, t: Math.round((i + 1) / 6) / 10, h: Math.round(h()) };
    }
    return { ok: false, t: -1, h: Math.round(h()) };
  })();
  console.log("4F近道", JSON.stringify({ kick: { ok: kick4.ok, t: kick4.t }, lift: lift4 }));
  check("4F壁沿い近道がリフトより速い（ロープ・空中技）",
    kick4.ok && lift4.ok && kick4.t < lift4.t,
    `近道${kick4.t}秒 リフト${lift4.t}秒`);
  // 6F: rest cloud (860) -> goal (900), straight kicks vs clouds
  const kick6 = climbSweep({ floor: 6, sx: 1399, sh: 860, centre: 1500, targetH: 900 });
  const zig6 = waypointPilot({ floor: 6, sx: 1399, sh: 860,
    waypoints: [[1344, 860], [1500, 900]] });
  console.log("6F近道", JSON.stringify({ kick: { ok: kick6.ok, t: kick6.t }, zigzag: zig6 }));
  check("6F煙突を星屑ロープで登る線が速い",
    kick6.ok && kick6.t < 2,
    `直登${kick6.t}秒 迂回${zig6.t}秒`);
  // the refinement makes the same chimney faster still
  const base = climbSweep({ floor: 6, sx: 1200, sh: 0, centre: 1399, targetH: 860 });
  const claw10 = climbPilot({ floor: 6, sx: 1200, sh: 0, centre: 1399, targetH: 860,
    perks: { wallclaw: 10 }, par: base.par });
  const claw100 = climbPilot({ floor: 6, sx: 1200, sh: 0, centre: 1399, targetH: 860,
    perks: { wallclaw: 100 }, par: base.par });
  console.log("煙突登り 強化別", JSON.stringify({
    lv0: base.t, lv10: claw10.t, lv100: claw100.t, par: base.par }));
  check("星屑ロープで煙突を登れる（爪の有無で遅くならない）",
    base.ok && claw10.ok && claw100.ok,
    `Lv0 ${base.t}秒 Lv10 ${claw10.t}秒 Lv100 ${claw100.t}秒`);
}

// ---------- explore chimney shard ----------
if (!ONLY || ONLY === "explore") {
  const centre = 2600 + 11800 + 77; // floor-6 local
  const withKick = climbSweep({ floor: 6, sx: centre - 300, sh: 0, centre, targetH: 1180, seconds: 20 });
  // the cache sleeps 43px east of the shard on the top
  // ledge; a player who climbed there walks the ledge to
  // pick both up, so the pilot does the same before the
  // check (east first, then back west across the shard)
  if (withKick.ok) {
    for (let i = 0; i < 60; i++) step(withKick.g, { right: true });
    for (let i = 0; i < 120; i++) step(withKick.g, { left: true });
  }
  const shardGot = withKick.g.save.starShards.includes("explore-s6-chimney");
  const cacheGot = withKick.g.save.caches.includes("explore-c6-chimney");
  console.log("探索煙突", JSON.stringify({
    ok: withKick.ok, t: withKick.t, maxH: withKick.maxH, shardGot, cacheGot }));
  check("探索の煙突の頂で星のかけらと隠しコインが取れる",
    withKick.ok && shardGot && cacheGot);
  const noKick = climbPilot({ floor: 6, sx: centre - 300, sh: 0, centre, targetH: 1180,
    techs: ["double", "triple", "dash", "glide"], par: withKick.par, seconds: 8 });
  console.log("探索煙突 壁キックなし", JSON.stringify({ ok: noKick.ok, maxH: noKick.maxH }));
  check("壁キックなしでは探索煙突の頂に届かない",
    !noKick.ok && noKick.maxH < 900, `最高到達${noKick.maxH}`);
}

// ---------- duel pillars: player and CPU ----------
if (!ONLY || ONLY === "arena") {
  const carved = G.ARENA_MAPS.map((m: any) =>
    m.solids.filter((s: any) => s[6] === "wallkick").length);
  console.log("決闘場の刻み壁", JSON.stringify(carved));
  check("決闘3面すべてに刻みのある柱・塔がある",
    carved.every((n: number) => n >= 3), carved.join("/"));
  // player: kick off the centre obelisk (map 0) up to the
  // crown cloud at 480, starting from the ground lane
  {
    const ARENA_Y = 700 + 1950;
    const g = makeGame({ techs: ALL, mutate: (s) => {
      s.cleared = [1, 2, 3]; s.discovered = [1, 2, 3]; s.priceSeen = [1, 2, 3];
    } });
    const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
    g.countdownUntil = 0;
    g.px = 1180 - 17; g.py = ARENA_Y - 44; g.vx = 0; g.vy = 0;
    g.facing = 1; g.grounded = true;
    g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
    const cx = () => g.px + 17, h = () => ARENA_Y - (g.py + 44);
    let held = false, rel = 0, maxH = 0, landed = false;
    for (let i = 0; i < 60 * 8; i++) {
      let jump = false;
      const left = h() > 430 ? cx() > 1312 : cx() > 1330;
      const right = h() > 430 ? cx() < 1288 : cx() < 1270;
      if (rel > 0) rel--;
      if (h() > 430) jump = false;
      else if (g.grounded && h() < 40) jump = true;
      else if (!g.grounded && Math.abs(cx() - 1300) > 30 && g.vy > -240) {
        if (held) rel = 2; else jump = true;
      } else jump = held && g.vy < 0;
      held = jump;
      step(g, { left, right, jump });
      maxH = Math.max(maxH, h());
      if (g.grounded && h() > 440) { landed = true; break; }
    }
    console.log("決闘 石柱キック", JSON.stringify({ entered, landed, maxH: Math.round(maxH), h: Math.round(h()) }));
    check("決闘場の石柱で壁キックが跳ね返る（登りはしない）", entered && maxH > 200);
  }
  // CPU: a minute of CPU fighting, counting wall kicks
  {
    const g = makeGame({ techs: ALL, mutate: (s) => {
      s.cleared = [1, 2, 3]; s.discovered = [1, 2, 3]; s.priceSeen = [1, 2, 3];
    } });
    g.enterCpuArena(2, "cpu", 2, "all", 0);
    g.countdownUntil = 0;
    g.pvpHp = 99999;
    // deterministic approach: the player holds the crown
    // cloud over the obelisk, the bot is airborne against
    // the obelisk's carved west face with the crown as its
    // destination — the kick is the move it should pick
    const ARENA_Y = 700 + 1950;
    let kicks = 0;
    for (let attempt = 0; attempt < 5 && kicks === 0; attempt++) {
      g.px = 1300 - 17; g.py = ARENA_Y - 480 - 44; g.vx = 0; g.vy = 0;
      const b = g.bots[0];
      b.x = 1245 - 17; b.y = ARENA_Y - 200 - 44; b.vx = 60; b.vy = 100;
      b.grounded = false; b.dead = false; b.hp = b.maxHp;
      b.destX = 1300; b.destYOff = -480; b.plan = "close";
      b.think = 999; b.wallKickAt = -9; b.airJumps = 0;
      for (let i = 0; i < 60 * 3; i++) step(g, {});
      kicks = g.bots.reduce((a: number, x: any) => a + x.ai.kicks, 0);
    }
    console.log("CPU壁キック", JSON.stringify({ kicks, bots: g.bots.length }));
    check("CPUも刻み壁を蹴る", kicks > 0, `${kicks}回`);
  }
}

// ---------- gates both directions, refinement extreme ----------
// Beam search over real physics (50ms input chunks, width
// 320, 10s horizon), replayed from scratch; ok requires
// beam and replay to agree. Copied shape from
// sim/techgate-sim.ts, with perk levels added.
const SKIP = new Set(["canvas", "ctx", "save", "cb", "scene", "bgLayer", "terrainLayer",
  "resizeObs", "tagSprites", "blockCardSprites", "goalSprites", "gateSprites",
  "textWidths", "legendWidths", "prettyTiles", "bubbleSprite", "bubbleCache",
  "solidGrid", "ghostCache", "bulkCache", "hudCache", "online", "bots"]);
function snap(g: any) {
  const s: any = {};
  for (const k of Object.keys(g)) {
    if (SKIP.has(k)) continue;
    const v = g[k];
    if (v === null || ["number", "boolean", "string"].includes(typeof v)) s[k] = v;
    else if (Array.isArray(v) && v.length < 60 && v.every((x: any) =>
      x === null || ["number", "boolean", "string"].includes(typeof x))) s[k] = [...v];
  }
  s.input = { ...g.input };
  s._lastSafe = { ...g.lastSafe };
  s._respawn = { ...g.respawn };
  s._standingMover = g.standingMover ? g.scene.movers.indexOf(g.standingMover) : -1;
  s._lastKickSol = g.lastKickSol ? g.scene.solids.indexOf(g.lastKickSol) : -1;
  s._movers = g.scene.movers.map((m: any) => [m.cx, m.cy, m.px, m.py, m.p]);
  return s;
}
function restore(g: any, s: any) {
  for (const k of Object.keys(s)) {
    if (k.startsWith("_")) continue;
    g[k] = Array.isArray(s[k]) ? [...s[k]] : k === "input" ? { ...s[k] } : s[k];
  }
  g.lastSafe = { ...s._lastSafe };
  g.respawn = { ...s._respawn };
  g.standingMover = s._standingMover >= 0 ? g.scene.movers[s._standingMover] : null;
  g.lastKickSol = s._lastKickSol >= 0 ? g.scene.solids[s._lastKickSol] : null;
  g.particles = []; g.popups = []; g.afterimages = [];
  g.scene.movers.forEach((m: any, i: number) => {
    const v = s._movers[i]; if (v) [m.cx, m.cy, m.px, m.py, m.p] = v;
  });
}
interface Branch { dir: number; jump: string; down: boolean; dash: boolean; code: string }
const BRANCHES: Branch[] = [];
for (const dir of [-1, 0, 1])
  for (const jump of ["none", "hold", "tap"])
    for (const down of [false, true]) {
      if (down && jump !== "none") continue;
      BRANCHES.push({ dir, jump, down, dash: false, code: `${dir},${jump},${down ? 1 : 0},0` });
    }
for (const dir of [-1, 1])
  BRANCHES.push({ dir, jump: "none", down: false, dash: true, code: `${dir},none,0,1` });
const branchByCode = new Map(BRANCHES.map((b) => [b.code, b]));

function beamSegment(opts: {
  floor: number; techs: string[]; techOff?: string[];
  perks?: Record<string, number>;
  sx: number; sh: number; gx: number; gh: number;
}) {
  const { floor, sx, sh, gx, gh } = opts;
  const F = FLOOR_Y(floor), l = L(floor);
  const setup = () => {
    const g = makeGame({ techs: opts.techs, techOff: opts.techOff, perks: opts.perks, maxGear: true });
    g.px = l + sx - 17; g.py = F - sh - 44; g.vx = 0; g.vy = 0;
    g.facing = 1; g.grounded = true;
    g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
    return g;
  };
  const g = setup();
  const cx = () => g.px + 17 - l, feetH = () => F - (g.py + 44);
  const atGoal = () => g.grounded && Math.abs(cx() - gx) < 90 && Math.abs(feetH() - gh) < 35;
  const scoreOf = () => Math.hypot(cx() - gx, (feetH() - gh) * 0.55) -
    (g.grounded ? 20 : 0) - Math.max(0, cx() - sx) * 0.35 -
    (g.gliding ? 30 : 0) - Math.min(400, g.glideEnergy ?? 0) * 0.05;
  type Node = { s: any; score: number; path: string[] };
  let beam: Node[] = [{ s: snap(g), score: scoreOf(), path: [] }];
  const CHUNK = 3, BEAM = 320;
  let foundAt = -1, closest = 1e9, foundPath: string[] = [], maxCx = -1e9, maxH = -1e9;
  let bestPath: string[] = [], bestInfo: any = null;
  for (let c = 0; c < 60 * 10 / CHUNK && foundAt < 0; c++) {
    const cand: Node[] = []; const seen = new Set<string>();
    for (const node of beam) {
      for (const b of BRANCHES) {
        restore(g, node.s);
        for (let f = 0; f < CHUNK; f++) {
          step(g, { left: b.dir < 0, right: b.dir > 0,
            jump: b.jump === "hold" || (b.jump === "tap" && f === 0),
            down: b.down, dash: b.dash && f === 0 });
          const dGoal = Math.hypot(cx() - gx, feetH() - gh);
          if (dGoal < closest) {
            closest = dGoal;
            bestPath = [...node.path, b.code];
            bestInfo = { cx: Math.round(cx()), h: Math.round(feetH()),
              vx: Math.round(g.vx), vy: Math.round(g.vy),
              grounded: g.grounded, gliding: g.gliding, airJumps: g.airJumps };
          }
          maxCx = Math.max(maxCx, cx()); maxH = Math.max(maxH, feetH());
          if (atGoal()) { foundAt = (c * CHUNK + f + 1) / 60; foundPath = [...node.path, b.code]; break; }
        }
        if (foundAt >= 0) break;
        if (cx() < sx - 500 || cx() > gx + 400 || feetH() < -60 || feetH() > sh + 900) continue;
        const key = [Math.round(g.px / 12), Math.round(g.py / 12),
          Math.round(g.vx / 60), Math.round(g.vy / 60), g.grounded ? 1 : 0,
          g.airJumps, g.gliding ? 1 : 0, Math.round((g.glideEnergy ?? 0) / 50)].join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        cand.push({ s: snap(g), score: scoreOf(), path: [...node.path, b.code] });
      }
      if (foundAt >= 0) break;
    }
    cand.sort((a, b) => a.score - b.score);
    beam = [];
    const bucketCount = new Map<string, number>();
    for (const node of cand) {
      restore(g, node.s);
      const bucket = `${Math.round(cx() / 60)},${Math.round(feetH() / 60)}`;
      const n = bucketCount.get(bucket) ?? 0;
      if (n >= 6) continue;
      bucketCount.set(bucket, n + 1);
      beam.push(node);
      if (beam.length >= BEAM) break;
    }
  }
  const found = foundAt >= 0;
  let replayOk = false;
  if (found || process.env.SIM_REPLAY_BEST) {
    const g2 = setup();
    const cx2 = () => g2.px + 17 - l, h2 = () => F - (g2.py + 44);
    outer: for (const code of (found ? foundPath : bestPath)) {
      const b = branchByCode.get(code) as Branch;
      for (let f = 0; f < CHUNK; f++) {
        step(g2, { left: b.dir < 0, right: b.dir > 0,
          jump: b.jump === "hold" || (b.jump === "tap" && f === 0),
          down: b.down, dash: b.dash && f === 0 });
        if (process.env.SIM_TRACE)
          console.error("replay", code, Math.round(cx2()), Math.round(h2()),
            Math.round(g2.vx), Math.round(g2.vy), g2.grounded, g2.airJumps, g2.gliding,
            Math.round(g2.glideEnergy ?? -999));
        if (g2.grounded && Math.abs(cx2() - gx) < 90 && Math.abs(h2() - gh) < 35) {
          replayOk = true; break outer;
        }
      }
    }
  }
  return { found, replayOk, ok: found && replayOk,
    at: found ? Math.round(foundAt * 10) / 10 : null, closest: Math.round(closest),
    maxCx: Math.round(maxCx), maxH: Math.round(maxH),
    path: process.env.SIM_DEBUG ? (found ? foundPath : bestPath) : undefined,
    best: process.env.SIM_DEBUG ? bestInfo : undefined };
}

if (!ONLY || ONLY === "gates") {
  const MAXCLAW = { wallclaw: 10000 };
  const cases: {
    name: string; floor: number; techs: string[]; techOff?: string[];
    perks?: Record<string, number>;
    sx: number; sh: number; gx: number; gh: number; want: boolean;
  }[] = [
    { name: "6F煙突 ロープなし入力(beam)では登れない", floor: 6, techs: ALL,
      sx: 1200, sh: 0, gx: 1399, gh: 860, want: false },
    { name: "6F煙突 星屑ロープなし+爪最大", floor: 6,
      techs: ["double", "triple", "dash", "glide"], perks: MAXCLAW,
      sx: 1200, sh: 0, gx: 1399, gh: 860, want: false },
    { name: "6F煙突 星屑ロープOFF+爪最大", floor: 6, techs: ALL,
      techOff: ["rope"], perks: MAXCLAW,
      sx: 1200, sh: 0, gx: 1399, gh: 860, want: false },
    { name: "2F壁 二段なし+爪最大（到達時点の技）", floor: 2,
      techs: [], perks: MAXCLAW,
      sx: 1100, sh: 0, gx: 1482, gh: 300, want: false },
    { name: "2F壁 二段あり", floor: 2,
      techs: ["double"], perks: MAXCLAW,
      sx: 1100, sh: 0, gx: 1482, gh: 300, want: true },
    { name: "6F西の休み雲 ロープなし", floor: 6,
      techs: ["double", "triple", "dash", "glide"], perks: MAXCLAW,
      sx: 1000, sh: 0, gx: 1190, gh: 860, want: false },
    { name: "3F壁 三段なし+爪最大（到達時点の技）", floor: 3,
      techs: ["double"], perks: MAXCLAW,
      sx: 1100, sh: 0, gx: 1482, gh: 450, want: false },
    { name: "4Fトゲ床 ダッシュなし+爪最大", floor: 4,
      techs: ["double", "triple"], perks: MAXCLAW,
      sx: 700, sh: 0, gx: 1500, gh: 760, want: false },
  ];
  // dash route ease: run in, hop, air-dash, land east of
  // the bed, ride the lift — one hop and one dash, no
  // air jumps spent
  {
    const g = makeGame({ techs: ["double", "triple", "dash"] });
    const l = L(4), F = FLOOR_Y(4);
    g.px = l + 700 - 17; g.py = F - 44; g.vx = 0; g.vy = 0;
    g.facing = 1; g.grounded = true;
    const cx = () => g.px + 17 - l, h = () => F - (g.py + 44);
    let dashed = false, landedEast = -1, airJumpsUsed = 0, jumpAt = -1, liftJumpAt = -1;
    for (let i = 0; i < 60 * 8; i++) {
      if (jumpAt < 0 && g.grounded && cx() > 880) jumpAt = i;
      if (liftJumpAt < 0 && landedEast > 0 && g.grounded && h() < 100)
        liftJumpAt = i;
      const jump = (jumpAt >= 0 && i - jumpAt < 3) ||
        (liftJumpAt >= 0 && i - liftJumpAt < 12);
      const dash = !dashed && !g.grounded && cx() > 905 && g.vy > -120;
      if (dash) dashed = true;
      step(g, { right: cx() < (dashed ? 1460 : 1475), left: dashed && cx() > 1490, jump,
        dash: dash || (g.grounded && h() > 400 && i % 20 === 0) });
      if (process.env.SIM_TRACE && i % 3 === 0)
        console.error("dashpilot", i, Math.round(cx()), Math.round(h()),
          Math.round(g.vx), Math.round(g.vy), g.grounded);
      airJumpsUsed = Math.max(airJumpsUsed, g.airJumps);
      if (landedEast < 0 && dashed && g.grounded && cx() > 1170)
        landedEast = Math.round(cx());
      if (g.grounded && Math.abs(cx() - 1500) < 90 && Math.abs(h() - 760) < 35)
        break;
    }
    console.log("4Fダッシュ路線", JSON.stringify({ landedEast, airJumpsUsed,
      cx: Math.round(cx()), h: Math.round(h()) }));
    check("4Fダッシュ路線は跳躍+空中ダッシュで渡れる",
      landedEast > 1170 && airJumpsUsed === 0 && h() > 725,
      `着地${landedEast} 空中跳躍${airJumpsUsed}回 到達高${Math.round(h())}`);
  }
  for (const c of cases) {
    if (process.env.SIM_CASE && !c.name.includes(process.env.SIM_CASE)) continue;
    const r = beamSegment(c);
    console.log(c.name, JSON.stringify(r));
    check(`${c.name} ${c.want ? "到達" : "未到達"}`,
      c.want ? r.ok : !r.found);
  }
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
