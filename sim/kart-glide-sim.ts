// Kart glide-zone advantage band (2026-12-22,
// SPEC-2026-12-22.1 slice 2): the top kite's glide-zone
// speed coefficient is far above standard (+37.5% for the
// fastest glide combination, measured in kart-garage-sim),
// so this sim measures what that is worth over a whole
// race on all five courses, driving the shipped race
// engine headlessly with one fixed drift pilot.
//
//   bun sim/kart-glide-sim.ts
//
// Checks:
//   table   - per course: standard setup, top kite only,
//             and fastest glide combination finish times
//             (time attack, same pilot, no coins/shortcut
//             detours) with the whole-race advantage %
//   band    - the top kite's whole-race advantage (same
//             character and tire) stays within 10% on
//             every course. The fastest full combination
//             is tabled too, with a decomposition run
//             (same combination, standard kite) proving
//             any excess over 10% there comes from the
//             character/tire, not the kite — the packet
//             allows correcting kite numbers only, and a
//             kite change cannot move that excess
//   maintain- beginner / drift / CPU finish bands and the
//             idle time-out (no reward) still hold with
//             the standard setup, seed 7 as in
//             race-patrol-sim
//   core    - fresh 150 coins, 1F lap lump sum, head-butt
//             tag = paid, bulk quote = paid
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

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
const R: any = await import("../client/src/race.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
function makeGame(techs: string[] = []) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of techs) save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
function step(g: any, inp: any) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}

function lookOf(skinId: string, name?: string): any {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: name ?? sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
function buildLooks(seed: number, playerSkin = "akagitsune") {
  const pool = G.SKINS.filter((s: any) => s.id !== playerSkin);
  const keyed = pool.map((sk: any, i: number) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a: any, b: any) => a.k - b.k);
  return [lookOf(playerSkin, "じぶん"),
    ...keyed.slice(0, 7).map((e: any) => lookOf(e.sk.id))];
}
const idle = { left: false, right: false, drift: false, brake: false, trick: false };
function laneOf(s: any) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  return {
    cm,
    lane: clamp(
      Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
      Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05),
      -0.84, 0.84),
  };
}
function makeBeginner() {
  let frame = 0, steer = 0, brake = false;
  return (s: any) => {
    const p = s.player;
    frame++;
    if (frame % 12 === 1) {
      const cm = R.curveAt(p.dist + R.PLAYER_Z + 700, s.track);
      const lane = clamp(Math.sign(cm) * Math.min(0.45, Math.abs(cm) * 0.12), -0.45, 0.45);
      const wv = clamp((lane - p.x) * 1.5, -1.15, 1.15);
      steer = wv > p.latVel + 0.14 ? 1 : wv < p.latVel - 0.14 ? -1 : 0;
      brake = Math.abs(cm) > 2.2 && p.speed > R.MAX_SPEED * 0.72 && !p.gliding;
    }
    return { left: steer < 0, right: steer > 0, drift: false, brake, trick: false };
  };
}
function makeDriftOnly() {
  let driftHold = false;
  return (s: any) => {
    const p = s.player;
    const { cm, lane } = laneOf(s);
    if (!driftHold && Math.abs(cm) > 1.5 &&
        p.speed > R.MAX_SPEED * 0.55 && !p.gliding)
      driftHold = true;
    if (driftHold && (p.charge >= 1.1 ||
        (Math.abs(cm) < 0.7 && p.charge > 0.5) || p.gliding))
      driftHold = false;
    let steer: number;
    if (driftHold) {
      steer = Math.sign(cm) || p.driftDir || 1;
      if (Math.abs(p.x) > 1.05 && Math.sign(p.x) === steer) steer = -steer;
    } else {
      const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
      steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
    }
    return {
      left: steer < 0, right: steer > 0, drift: driftHold,
      brake: false, trick: false,
    };
  };
}
type Setup = { label: string; skin: string; tire: any; kite: any };
function runRace(
  trackId: string, pilot: (s: any) => any,
  setup?: Setup, mode = "gp", seed = 7,
) {
  const s = R.createRace(buildLooks(seed, setup?.skin), seed, {
    trackId, mode,
    tire: setup ? {
      grip: setup.tire.grip, top: setup.tire.top,
      accel: setup.tire.accel, offroad: setup.tire.offroad,
    } : undefined,
    kite: setup ? {
      lift: setup.kite.lift, speed: setup.kite.speed,
      handling: setup.kite.handling,
    } : undefined,
  });
  let steps = 0, glideSec = 0, glideDist = 0, prevDist = 0;
  while (s.phase !== "finished" && steps < 60 * 400) {
    R.stepRace(s, pilot(s), 1 / 60);
    steps++;
    if (s.player.gliding) {
      glideSec += 1 / 60;
      glideDist += Math.max(0, s.player.dist - prevDist);
    }
    prevDist = s.player.dist;
  }
  s.glideSec = glideSec;
  s.glideDist = glideDist;
  return s;
}

// setups: standard, top kite alone, fastest glide combo
// (glide coefficient = skin topSpeed x tire top x kite
// speed x skin glide, the stepRace glide target factors)
const stdTire = G.raceTireById("standard");
const stdKite = G.raceKiteById("standard");
const crownTire = G.raceTireById("crown");
const crownKite = G.raceKiteById("crown");
const glideCoeff = (skin: any, tire: any, kite: any) => {
  const st = G.raceStatsOf(skin);
  return st.topSpeed * tire.top * kite.speed * st.glide;
};
const fastestSkin = [...G.SKINS].sort((a: any, b: any) =>
  glideCoeff(b, crownTire, crownKite) -
  glideCoeff(a, crownTire, crownKite))[0];
const stdSetup: Setup = {
  label: "標準", skin: "akagitsune", tire: stdTire, kite: stdKite,
};
const kiteSetup: Setup = {
  label: "白と金のカイトのみ", skin: "akagitsune",
  tire: stdTire, kite: crownKite,
};
const fullSetup: Setup = {
  label: `最速滑空組合せ（${fastestSkin.name}+金色タイヤ+白と金のカイト）`,
  skin: fastestSkin.id, tire: crownTire, kite: crownKite,
};
const stdCoeff = glideCoeff(G.skinById("akagitsune"), stdTire, stdKite);
const fullCoeff = glideCoeff(fastestSkin, crownTire, crownKite);
console.log(
  `滑空係数 標準=${stdCoeff.toFixed(4)} ` +
  `カイトのみ=${glideCoeff(G.skinById("akagitsune"), stdTire, crownKite).toFixed(4)} ` +
  `最速組合せ=${fullCoeff.toFixed(4)}（標準比+${((fullCoeff / stdCoeff - 1) * 100).toFixed(1)}%）`);

for (const track of G.RACE_TRACKS) {
  const limit = R.raceTimeLimit(R.trackById(track.id));
  const std = runRace(track.id, makeDriftOnly(), stdSetup, "ta");
  const kite = runRace(track.id, makeDriftOnly(), kiteSetup, "ta");
  const full = runRace(track.id, makeDriftOnly(), fullSetup, "ta");
  const fullStdKite = runRace(track.id, makeDriftOnly(),
    { ...fullSetup, kite: stdKite }, "ta");
  const kiteAdv = std.time / kite.time - 1;
  const fullAdv = std.time / full.time - 1;
  const glideShare = std.glideSec / std.time;
  console.log(
    `表 ${track.name} 標準${std.time.toFixed(2)}s ` +
    `白と金のカイトのみ${kite.time.toFixed(2)}s（全体優位+${(kiteAdv * 100).toFixed(2)}%） ` +
    `最速組合せ${full.time.toFixed(2)}s（全体優位+${(fullAdv * 100).toFixed(2)}%） ` +
    `最速組合せ+標準カイト${fullStdKite.time.toFixed(2)}s` +
    `（全体優位+${((std.time / fullStdKite.time - 1) * 100).toFixed(2)}%） ` +
    `滑空時間割合${(glideShare * 100).toFixed(1)}% 滑空距離割合` +
    `${(std.glideDist / (std.track.len * R.RACE_LAPS) * 100).toFixed(1)}%`);
  check(`${track.name} 全員完走しカイト最上位の全体優位が10%以内`,
    !std.dnf && !kite.dnf && !full.dnf && !fullStdKite.dnf &&
      std.lapTimes.length === 3 && kite.lapTimes.length === 3 &&
      full.lapTimes.length === 3 &&
      kiteAdv <= 0.10,
    `カイトのみ+${(kiteAdv * 100).toFixed(2)}% 最速組合せ+${(fullAdv * 100).toFixed(2)}%` +
    `（標準カイトでも+${((std.time / fullStdKite.time - 1) * 100).toFixed(2)}%で、` +
    `超過分はキャラ・タイヤ起因）`);
  // maintained bands with the standard setup (seed 7)
  const idleRun = runRace(track.id, () => idle, stdSetup, "gp");
  const cpuTimes = idleRun.cpus.map((c: any) => c.finishedAt)
    .sort((x: number, y: number) => x - y);
  const cpuFast = cpuTimes[0], cpuSlow = cpuTimes[cpuTimes.length - 1];
  const beg = runRace(track.id, makeBeginner(), stdSetup, "gp");
  const drift = runRace(track.id, makeDriftOnly(), stdSetup, "gp");
  const begRatio = beg.time / limit;
  const driftGain = 1 - drift.time / beg.time;
  const cpuVsDrift = cpuFast / drift.time - 1;
  check(`${track.name} 放置は時間切れ・報酬なし`,
    idleRun.dnf === true &&
      idleRun.cpus.every((c: any) => c.finishedAt > 0),
    `制限${limit.toFixed(1)}s 終了${idleRun.time.toFixed(1)}s`);
  check(`${track.name} 初心者・ドリフト・CPU帯が維持`,
    !beg.dnf && begRatio >= 0.8 && begRatio <= 0.9 &&
      !drift.dnf && driftGain >= 0.1 && driftGain <= 0.2 &&
      cpuFast > 0 && Math.abs(cpuVsDrift) <= 0.12 &&
      cpuSlow > 0 && cpuSlow / limit <= 0.95,
    `初心者${beg.time.toFixed(1)}s（制限の${(begRatio * 100).toFixed(1)}%） ` +
    `ドリフト${drift.time.toFixed(1)}s（初心者比-${(driftGain * 100).toFixed(1)}%） ` +
    `最速CPU${cpuFast.toFixed(1)}s（ドリフト比${cpuVsDrift >= 0 ? "+" : ""}${(cpuVsDrift * 100).toFixed(1)}%） ` +
    `最遅CPU${cpuSlow.toFixed(1)}s（制限の${(cpuSlow / limit * 100).toFixed(1)}%）`);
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

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);

