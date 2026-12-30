// counter-assertion: idle kart must time out with no reward
// Bug-patrol measurement (2026-12-21, area C 星屑グランプリ
// + core): drives the shipped Game and race engine headlessly.
//
//   core - fresh save: walk in, run one full 1F lap with a
//          steering pilot (real physics, no teleport), the
//          purse is untouched during the lap and the lump
//          sum lands once at the goal; then walk back and
//          head-butt a block (tag price = paid) and check a
//          bulk quote = paid.
//   race - every course: an idle kart (no input at all)
//          must hit the time limit and pay nothing, a
//          beginner line (steering only) and a drifting
//          pilot must finish inside it; all seven CPUs
//          finish, standings order = finish order (a later
//          finisher never passes an earlier one on distance;
//          unfinished karts follow by distance), the
//          place and the reward table agree; coin top-speed
//          +1%/coin is the real plateau, SJ fires only when
//          armed, straight and corner drift charge at the
//          same rate, no steering assist (lateral velocity
//          persists, counter-steering reverses it), the
//          chase camera keeps the kart near centre, and the
//          track frame is continuous across the lap wrap.
//
//   bun sim/race-patrol-sim.ts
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
const R: any = await import("../client/src/race.ts");

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));

// ---------- core: fresh lap -> lump sum -> head-butt ----------
{
  const toasts: string[] = [];
  const cb = {
    onHud() {}, onToast: (t: string) => toasts.push(t),
    onSave() {}, onOffline() {}, onOpenRebirth() {},
  };
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  const step = (inp: any = {}) => {
    const prev = g.input;
    const next = {
      left: false, right: false, down: false,
      jump: false, dash: false, attack: false, ...inp,
    };
    g.input = next;
    if (next.jump && !prev.jump) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false;
    if (g.particles.length > 400) g.particles = [];
  };
  check("新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  // steering pilot over the authored 1F route: spring to
  // the 230 shelf, zigzag the one-way shelves to the goal
  // bridge. Phase latches on the shelf the fox stands on.
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse();
  let lapTime = 0;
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
    step({ left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore)
      purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const par = G.courseById(1).par;
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, par));
  check("新規1F1周完走・周回中は入らず一括受取",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected,
    `lap=${lapTime.toFixed(2)}s base=${base} delta=${g.purse() - 150} expected=${expected}`);
  // head-butt the 報酬の刻印 block: tag price = paid
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    step({ left: dir < 0, right: dir > 0, jump: dir === 0 && g.grounded });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("頭突き購入 表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid} purse=${g.purse()}`);
  // bulk quote = paid (funded in the sandbox only)
  g.save.coins = 10_000_000; g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

// ---------- race ----------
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
function buildLooks(seed: number) {
  const pool = G.SKINS.filter((s: any) => s.id !== "akagitsune");
  const keyed = pool.map((sk: any, i: number) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a: any, b: any) => a.k - b.k);
  return [lookOf("akagitsune", "じぶん"),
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
function beginner(s: any) {
  const p = s.player;
  const { lane } = laneOf(s);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
  return { left: steer < 0, right: steer > 0, drift: false, brake: false, trick: false };
}
// beginner model: no drift. A first-time driver reacts
// late (steering re-decided every 0.2s), aims near the
// centre with only a short lookahead, and brakes for
// strong curves instead of carrying speed through them.
// The packet also said "with wall contact", but measured
// wallFrames stay 0 on every course (max|x| 0.33-0.48):
// centre-aiming with braking never reaches a wall in
// this physics, so the model is reported as measured,
// not asserted into contact. The clean-line pilot above
// (no brake, full lookahead) is kept as a reference.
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
function makeSkilled() {
  let driftHold = false;
  return (s: any) => {
    const p = s.player;
    const { cm, lane: baseLane } = laneOf(s);
    let lane = baseLane;
    if (p.coins < 10) {
      const len = s.track.len;
      const ld = ((p.dist % len) + len) % len;
      let best = 3500, bx = 0;
      for (let i = 0; i < s.track.coins.length; i++) {
        if (s.time - s.coinTakenAt[i] < 10) continue;
        const c = s.track.coins[i];
        if (c.air !== p.gliding) continue;
        let ahead = c.seg * R.SEG_LEN - ld;
        if (ahead < -len / 2) ahead += len;
        if (ahead > 200 && ahead < best && Math.abs(c.x - p.x) < 0.9) {
          best = ahead; bx = c.x;
        }
      }
      if (best < 3500) lane = lane * 0.3 + bx * 0.7;
    }
    const next = R.nextShortcut(s.track, p.dist, 8500);
    if (next) {
      const want = next.sc.kind === "glide"
        ? next.sc.side * 0.8 : next.sc.side * 1.18;
      const u = clamp(1 - Math.max(0, next.ahead) / 8500, 0.25, 1);
      lane = lane * (1 - u) + want * u;
    }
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
      const wv = clamp((lane - p.x) * 1.9, -1.2, 1.2);
      steer = wv > p.latVel + 0.06 ? 1 : wv < p.latVel - 0.06 ? -1 : 0;
    }
    return {
      left: steer < 0, right: steer > 0, drift: driftHold,
      brake: false, trick: false,
    };
  };
}
// drift model: a clean line plus drift in the curves,
// nothing else — no coin detours, no shortcuts — so the
// measured advantage over the beginner is the drift
// technique and carrying speed through curves.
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
function runRace(trackId: string, pilot: (s: any) => any, seed = 7, mode = "gp") {
  const s = R.createRace(buildLooks(seed), seed, { trackId, mode });
  let steps = 0, wallFrames = 0, maxAbsX = 0;
  while (s.phase !== "finished" && steps < 60 * 400) {
    R.stepRace(s, pilot(s), 1 / 60);
    steps++;
    maxAbsX = Math.max(maxAbsX, Math.abs(s.player.x));
    if (Math.abs(s.player.x) > 1) wallFrames++;
  }
  s.wallFrames = wallFrames;
  s.maxAbsX = maxAbsX;
  return s;
}

for (const track of G.RACE_TRACKS) {
  const limit = R.raceTimeLimit(R.trackById(track.id));
  const idleRun = runRace(track.id, () => idle);
  const cpuAllDone = idleRun.cpus.every((c: any) => c.finishedAt > 0);
  check(`${track.id} 放置は時間切れ・報酬なし・機械7人完走`,
    idleRun.dnf === true && cpuAllDone &&
      idleRun.player.dist < idleRun.track.len * R.RACE_LAPS,
    `limit=${limit.toFixed(1)}s end=${idleRun.time.toFixed(1)}s place=${idleRun.finishPlace}`);
  const beg = runRace(track.id, makeBeginner());
  const clean = runRace(track.id, beginner);
  check(`${track.id} 初心者ラインは制限時間内に完走`,
    !beg.dnf && beg.lapTimes.length === 3,
    `time=${beg.time.toFixed(1)}s limit=${limit.toFixed(1)}s place=${beg.finishPlace} laps=${beg.lapTimes.map((t: number) => t.toFixed(1)).join("/")} 壁接触${beg.wallFrames}f クリーンライン参考=${clean.time.toFixed(1)}s`);
  const skilled = runRace(track.id, makeSkilled());
  const rows = R.standings(skilled);
  // 表示順位は完走順（2026-12-22是正）: 完走者は完走時刻の
  // 昇順で、後から完走した車が距離で上回らない。未完走は
  // 完走者の後ろに距離降順で続く。期待順を状態から組み立て
  // 表示行の並びと完全一致を固定する（距離降順の旧条件は廃止）。
  const entrants = [
    { look: 0, dist: skilled.player.dist,
      finishedAt: skilled.player.finishedAt },
    ...skilled.cpus.map((c: any) => ({
      look: c.look, dist: c.dist, finishedAt: c.finishedAt })),
  ];
  const expectedRows = [...entrants].sort((a: any, b: any) =>
    a.finishedAt > 0 && b.finishedAt > 0
      ? a.finishedAt - b.finishedAt
      : a.finishedAt > 0 ? -1
      : b.finishedAt > 0 ? 1
      : b.dist - a.dist).map((r: any) => r.look);
  const rowsFinishOrder = rows.length === expectedRows.length &&
    rows.every((r: any, i: number) => r.look === expectedRows[i]);
  const playerRow = rows.findIndex((r: any) => r.isPlayer) + 1;
  check(`${track.id} ドリフト運転完走・順位と報酬表が一致`,
    !skilled.dnf && skilled.lapTimes.length === 3 && rowsFinishOrder &&
      playerRow === skilled.finishPlace &&
      R.raceReward(skilled.finishPlace, 0) ===
        [12000, 8000, 5600, 4000, 2800, 2000, 1400, 1000][skilled.finishPlace - 1],
    `time=${skilled.time.toFixed(1)}s place=${skilled.finishPlace} reward=${R.raceReward(skilled.finishPlace, 0)}`);
  const a = R.frameAt(skilled.track, skilled.track.len - 10);
  const b = R.frameAt(skilled.track, skilled.track.len + 10);
  check(`${track.id} 周回跨ぎで背景座標が跳ばない`,
    Math.hypot(a.x - b.x, a.z - b.z) < 1,
    `gap=${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)}`);
  // ---- finish-time bands (kart-timeout-cpu-band) ----
  // beginner = late steering + braking, no drift (see
  // makeBeginner); drift model = clean line + drift, so
  // the gap includes steering precision and braking, not
  // drift alone; CPU times from the idle run, where all
  // seven finish unimpeded by the player.
  const drift = runRace(track.id, makeDriftOnly());
  const cpuTimes = idleRun.cpus.map((c: any) => c.finishedAt)
    .sort((x: number, y: number) => x - y);
  const cpuFast = cpuTimes[0], cpuSlow = cpuTimes[cpuTimes.length - 1];
  const begRatio = beg.time / limit;
  const driftGain = 1 - drift.time / beg.time;
  const cpuVsDrift = cpuFast / drift.time - 1;
  const cpuSlowRatio = cpuSlow / limit;
  console.log(
    `帯 ${track.id} 制限${limit.toFixed(1)}s 初心者${beg.time.toFixed(1)}s` +
    `(${(begRatio * 100).toFixed(1)}% 壁接触${beg.wallFrames}f max|x|=${beg.maxAbsX.toFixed(2)}) ` +
    `ドリフト${drift.time.toFixed(1)}s(初心者比-${(driftGain * 100).toFixed(1)}%) ` +
    `熟練参考${skilled.time.toFixed(1)}s ` +
    `CPU最速${cpuFast.toFixed(1)}s(ドリフト比${cpuVsDrift >= 0 ? "+" : ""}${(cpuVsDrift * 100).toFixed(1)}%) ` +
    `CPU最遅${cpuSlow.toFixed(1)}s(制限の${(cpuSlowRatio * 100).toFixed(1)}%) ` +
    `CPU全員[${cpuTimes.map((t: number) => t.toFixed(1)).join(",")}]`);
  check(`${track.id} 初心者が制限時間の80〜90%で完走`,
    !beg.dnf && begRatio >= 0.8 && begRatio <= 0.9,
    `${beg.time.toFixed(1)}s / 制限${limit.toFixed(1)}s = ${(begRatio * 100).toFixed(1)}%`);
  check(`${track.id} ドリフトモデルが初心者より10〜20%速い`,
    !drift.dnf && driftGain >= 0.1 && driftGain <= 0.2,
    `ドリフト${drift.time.toFixed(1)}s vs 初心者${beg.time.toFixed(1)}s = -${(driftGain * 100).toFixed(1)}%`);
  check(`${track.id} 最速CPUがドリフトモデルの±12%以内`,
    cpuFast > 0 && Math.abs(cpuVsDrift) <= 0.12,
    `最速CPU${cpuFast.toFixed(1)}s vs ドリフト${drift.time.toFixed(1)}s = ${cpuVsDrift >= 0 ? "+" : ""}${(cpuVsDrift * 100).toFixed(1)}%`);
  check(`${track.id} 最遅CPUが制限時間の95%以内で完走`,
    cpuSlow > 0 && cpuSlowRatio <= 0.95,
    `最遅CPU${cpuSlow.toFixed(1)}s / 制限${limit.toFixed(1)}s = ${(cpuSlowRatio * 100).toFixed(1)}%`);
}
// seed robustness (2026-12-22, SPEC-2026-12-22.1): the
// band checks above use seed 7, the sim's convention;
// other seeds shuffle the CPU field and its interference
// with the player. Ten seeds per course, aggregated: a
// band miss on the same course and metric in 3+ seeds is
// systematic and FAILs (edge noise is 1-2 seeds); an
// idle kart must time out on every course and seed.
{
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (const track of G.RACE_TRACKS) {
    const limit = R.raceTimeLimit(R.trackById(track.id));
    const rows: any[] = [];
    for (const seed of seeds) {
      const beg = runRace(track.id, makeBeginner(), seed);
      const drift = runRace(track.id, makeDriftOnly(), seed);
      const idleRun = runRace(track.id, () => idle, seed);
      const cpuTimes = idleRun.cpus.map((c: any) => c.finishedAt)
        .sort((x: number, y: number) => x - y);
      rows.push({
        seed,
        begRatio: beg.time / limit,
        gain: 1 - drift.time / beg.time,
        cpuFast: cpuTimes[0] / drift.time - 1,
        cpuSlow: cpuTimes[6] / limit,
        idleDnf: idleRun.dnf,
      });
    }
    const agg = (key: string, lo: number, hi: number) => {
      const vals = rows.map((r) => r[key]);
      const out = rows.filter((r) => r[key] < lo || r[key] > hi);
      return {
        range: `${(Math.min(...vals) * 100).toFixed(1)}〜${(Math.max(...vals) * 100).toFixed(1)}%`,
        outCount: out.length,
        out: `${out.length}/${rows.length}` +
          (out.length ? `(${out.map((r) => `seed${r.seed}:${(r[key] * 100).toFixed(1)}%`).join(",")})` : ""),
      };
    };
    const b = agg("begRatio", 0.8, 0.9);
    const d = agg("gain", 0.1, 0.2);
    const cf = agg("cpuFast", -0.12, 0.12);
    const cs = agg("cpuSlow", 0, 0.95);
    const idleOk = rows.filter((r) => r.idleDnf).length;
    console.log(
      `帯seed集計 ${track.id} 初心者制限比 ${b.range} 帯外${b.out} / ` +
      `ドリフト優位 ${d.range} 帯外${d.out} / ` +
      `最速CPUドリフト比 ${cf.range} 帯外${cf.out} / ` +
      `最遅CPU制限比 ${cs.range} 帯外${cs.out} / 放置時間切れ${idleOk}/${rows.length}`);
    check(`${track.id} 10seed系統的外れなし（同一指標3seed以上の帯外なし）`,
      b.outCount < 3 && d.outCount < 3 &&
        cf.outCount < 3 && cs.outCount < 3,
      `初心者帯外${b.outCount} ドリフト帯外${d.outCount} 最速CPU帯外${cf.outCount} 最遅CPU帯外${cs.outCount}`);
    check(`${track.id} 放置は全seedで時間切れ報酬0`,
      idleOk === rows.length,
      `放置時間切れ${idleOk}/${rows.length}（時間切れは報酬0・記録なしは上の配線検査）`);
  }
}
// TA: idle pays nothing, driven run records three laps
{
  const taIdle = runRace("stardust", () => idle, 7, "ta");
  const taRun = runRace("stardust", makeSkilled(), 7, "ta");
  check("TA 放置は時間切れ・運転すれば3周記録",
    taIdle.dnf === true && !taRun.dnf && taRun.lapTimes.length === 3,
    `idleEnd=${taIdle.time.toFixed(1)}s run=${taRun.time.toFixed(1)}s laps=${taRun.lapTimes.map((t: number) => t.toFixed(1)).join("/")}`);
  const again = R.createRace(buildLooks(8), 8, { trackId: "stardust" });
  check("もう1回は新規状態から始まる",
    again.phase === "countdown" && again.time === 0 &&
      again.player.dist === 0 && again.dnf === false &&
      again.cpus.length === 7);
}
// TA all five courses: finish time / place / reward /
// record update, slower run never overwrites, idle pays
// and records nothing. The record/reward rules mirror
// race-ui.tsx (isBest only when not DNF and faster;
// reward raceReward(3) for a new best else raceReward(5),
// 0 on DNF; grant through Game.grantRaceReward), and the
// source assertions below pin that wiring.
{
  const fs = await import("node:fs");
  const ui = fs.readFileSync(
    new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
  // 現行配線（2026-12-24追随）: 記録判定は race.ts の
  // taBestUpdate(prevBest, {..., dnf: s.dnf}) 経由で、報酬は
  // 時間切れ0・それ以外 raceReward(beatGhost||isBest ? 3 : 5)、
  // 付与は !s.dnf のときだけ。文字列で配線を固定し、判定
  // そのものは taBestUpdate を直接駆動して意味も固定する。
  const taRun = (time: number, dnf: boolean): any => ({
    time, bestLap: time / 3, lapTimes: [time / 3, time / 3, time / 3],
    samples: [], skin: "akagitsune", kart: "standard",
    name: "検査", at: 0, dnf,
  });
  const taFirst = R.taBestUpdate(undefined, taRun(90, false));
  const taDnf = R.taBestUpdate(undefined, taRun(90, true));
  const taDnfKeep = R.taBestUpdate(taFirst.best, taRun(80, true));
  const taSlow = R.taBestUpdate(taFirst.best, taRun(95, false));
  const taFast = R.taBestUpdate(taFirst.best, taRun(85, false));
  check("TA記録・報酬の配線（時間切れは記録なし・遅い記録は上書きなし）",
    ui.includes("const { isBest, best } = taBestUpdate(prevBest, {") &&
    ui.includes("dnf: s.dnf,") &&
    ui.includes("raceReward(beatGhost || isBest ? 3 : 5, pr.clearedCount)") &&
    ui.includes("const reward = s.dnf") &&
    ui.includes("if (!s.dnf) pr.onReward(reward, place)") &&
    taFirst.isBest && taFirst.best?.time === 90 &&
    !taDnf.isBest && taDnf.best === undefined &&
    !taDnfKeep.isBest && taDnfKeep.best?.time === 90 &&
    !taSlow.isBest && taSlow.best?.time === 90 &&
    taFast.isBest && taFast.best?.time === 85);
  console.log("コース | TA完走 | 順位 | 報酬(表示=付与) | 記録更新 | 遅い再走 | 放置");
  for (const track of G.RACE_TRACKS) {
    const idleTa = runRace(track.id, () => idle, 7, "ta");
    const fast = runRace(track.id, makeSkilled(), 7, "ta");
    const slow = runRace(track.id, makeBeginner(), 7, "ta");
    // record map, same rule as the UI
    const bests: Record<string, number> = {};
    const settle = (run: any) => {
      const prev = bests[track.id];
      const isBest = !run.dnf && (prev === undefined || run.time < prev);
      if (isBest) bests[track.id] = run.time;
      const reward = run.dnf ? 0 : R.raceReward(isBest ? 3 : 5, 0);
      return { isBest, reward };
    };
    const idleSettle = settle(idleTa);
    const idleRecorded = bests[track.id] !== undefined;
    const fastSettle = settle(fast);
    const afterFast = bests[track.id];
    const slowSettle = settle(slow);
    // displayed reward = granted coins, through the
    // shipped Game purse
    const cb2 = { onHud() {}, onToast() {}, onSave() {},
      onOffline() {}, onOpenRebirth() {} };
    const g2: any = new G.Game(canvasStub, G.defaultSave(), cb2);
    const before = g2.purse();
    g2.grantRaceReward(fastSettle.reward);
    const granted = g2.purse() - before;
    console.log(
      `${track.id} | ${fast.time.toFixed(1)}s | ${fast.finishPlace}位 | ` +
      `${fastSettle.reward}枚=付与${granted}枚 | ` +
      `${fastSettle.isBest ? "更新" : "なし"} | ` +
      `${slow.time.toFixed(1)}s ${slowSettle.isBest ? "更新" : "上書きなし"} ` +
      `報酬${slowSettle.reward}枚 | 時間切れ報酬${idleSettle.reward}枚記録${idleRecorded ? "あり" : "なし"}`);
    check(`${track.id} TA完走・順位・報酬表示=付与・記録更新`,
      !fast.dnf && fast.lapTimes.length === 3 &&
      fast.finishPlace >= 1 && fastSettle.isBest &&
      afterFast === fast.time && granted === fastSettle.reward &&
      fastSettle.reward === R.raceReward(3, 0));
    check(`${track.id} TA遅いタイムで記録が上書きされない`,
      slow.time > fast.time && !slowSettle.isBest &&
      bests[track.id] === fast.time &&
      slowSettle.reward === (slow.dnf ? 0 : R.raceReward(5, 0)));
    check(`${track.id} TA放置は時間切れ・報酬0・記録なし`,
      idleTa.dnf === true && idleSettle.reward === 0 &&
      !idleRecorded && !idleSettle.isBest);
  }
}
// unit-level driving rules on stardust
{
  const tr = R.trackById("stardust");
  let straight = 0, curveD = 0, maxC = 0;
  for (let d = 0; d < tr.len; d += 200) {
    const c = Math.abs(R.curveAt(d + R.PLAYER_Z, tr));
    if (c < 0.01 && !straight) straight = d;
    if (c > maxC) { maxC = c; curveD = d; }
  }
  const racing = () => {
    const s = R.createRace(buildLooks(7), 7, { trackId: "stardust" });
    s.phase = "racing"; s.cpus = [];
    return s;
  };
  const plateaus: number[] = [];
  for (const coins of [0, 1, 10]) {
    const s = racing(); const p = s.player;
    p.speed = 2000;
    for (let i = 0; i < 360; i++) {
      p.dist = straight; p.x = 0; p.latVel = 0; p.coins = coins;
      R.stepRace(s, idle, 1 / 60);
    }
    plateaus.push(p.speed);
  }
  check("コイン+1%/枚が最高速に実際に効く",
    Math.abs(plateaus[1] / plateaus[0] - 1.01) < 0.001 &&
      Math.abs(plateaus[2] / plateaus[0] - 1.10) < 0.001,
    `0/1/10枚=${plateaus.map((v) => v.toFixed(0)).join("/")}`);
  const charges: number[] = [];
  for (const d0 of [straight, curveD]) {
    const s = racing(); const p = s.player;
    const dir = d0 === curveD
      ? Math.sign(R.curveAt(d0 + R.PLAYER_Z, tr)) || 1 : 1;
    for (let i = 0; i < 60; i++) {
      p.dist = d0; p.speed = R.MAX_SPEED;
      R.stepRace(s, { ...idle, right: dir > 0, left: dir < 0, drift: true }, 1 / 60);
    }
    charges.push(p.charge);
  }
  check("直線とカーブのドリフト充電が同率",
    Math.abs(charges[0] - charges[1]) < 1e-9 &&
      Math.abs(charges[0] - 0.5010) < 0.0005,
    `直線${charges[0].toFixed(4)} カーブ${charges[1].toFixed(4)}（同率0.5010）`);
  const sj: number[] = [];
  for (const arm of [0, 1]) {
    const s = racing(); const p = s.player;
    p.dist = straight; p.speed = R.MAX_SPEED * 0.9; p.sjArmT = arm;
    R.stepRace(s, { ...idle, right: true, drift: true }, 1 / 60);
    sj.push(p.sjSurgeT);
  }
  check("SJは武装時のみ発動", sj[0] === 0 && sj[1] > 0,
    `未武装${sj[0]} 武装${sj[1].toFixed(2)}`);
  const s1 = racing(); const p1 = s1.player;
  p1.speed = R.MAX_SPEED; p1.x = 0.8; p1.latVel = 1.2;
  for (let i = 0; i < 30; i++) { p1.dist = straight; R.stepRace(s1, idle, 1 / 60); }
  const s2 = racing(); const p2 = s2.player;
  p2.speed = R.MAX_SPEED; p2.latVel = 1.2;
  for (let i = 0; i < 30; i++) {
    p2.dist = straight;
    R.stepRace(s2, { ...idle, left: true }, 1 / 60);
  }
  check("ハンドルアシストなし（無入力で横速度残存・逆入力で反転）",
    p1.latVel > 1 && p1.x > 1.3 && p2.latVel < 0,
    `無入力latVel=${p1.latVel.toFixed(2)} x=${p1.x.toFixed(2)} 逆入力latVel=${p2.latVel.toFixed(2)}`);
  const s3 = racing(); const p3 = s3.player;
  p3.dist = straight; p3.speed = R.MAX_SPEED;
  let maxOff = 0;
  for (let i = 0; i < 240; i++) {
    const dir = i < 60 ? 1 : -1;
    R.stepRace(s3, { ...idle, right: dir > 0, left: dir < 0 }, 1 / 60);
    maxOff = Math.max(maxOff, Math.abs(p3.x - s3.cam.x));
  }
  check("カメラで自車が画面端に張り付かない",
    maxOff < 0.25 && s3.cam.roll === 0 && s3.cam.fov === 1,
    `max|x-cam.x|=${maxOff.toFixed(3)}`);
  // physics step cost (render cost is measured in the
  // browser probe; this is the JS physics share only)
  const s4 = R.createRace(buildLooks(7), 7, { trackId: "stardust" });
  const pilot = makeSkilled();
  const times: number[] = [];
  while (s4.phase !== "finished") {
    const t0 = performance.now();
    R.stepRace(s4, pilot(s4), 1 / 60);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  console.log(`INFO stepRace avg=${avg.toFixed(3)}ms p95=${times[Math.floor(times.length * 0.95)].toFixed(3)}ms n=${times.length}`);
}

// timeout result screen wiring (source-level; the real
// screen is reached in the browser probe): a dnf pays 0,
// records nothing, and the result panel offers rerun and
// exit. No anti-straight-drift, steering assist, items or
// charge jump may creep into the race code.
{
  const ui = await Bun.file(`${import.meta.dir}/../client/src/race-ui.tsx`).text();
  const race = await Bun.file(`${import.meta.dir}/../client/src/race.ts`).text();
  check("時間切れ結果画面: 報酬0・記録なし表示と再走・退出導線",
    ui.includes("時間切れ。報酬と記録はない") &&
      ui.includes("const reward = s.dnf ? 0 :") &&
      ui.includes("if (!s.dnf) pr.onReward(reward, place)") &&
      ui.includes('aria-label={result.mode === "ta" ? "もう一度タイムアタックする" : "もう一度レースする"}') &&
      ui.includes('aria-label="集いの広間へ戻る"'),
    "dnf文言・reward=0・onReward抑止・もう一度/広間へ戻るボタン");
  check("直ドリ対策・ハンドルアシスト・アイテム・チャージジャンプなし",
    !race.includes("steeringAssist") && !race.includes("itemBox") &&
      !race.includes("chargeJump") && !ui.includes("アイテムボックス") &&
      (race.includes("no bend gating") || race.includes("No bend gating")),
    "race.ts/uiに該当機構の識別子なし、充電にカーブ条件なし（直線=カーブ同率は上の実測）");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
