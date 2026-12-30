// Kart hidden techniques SJ / JA (2026-12-22,
// SPEC-2026-12-22.1 slice 2): both fire only when their
// condition holds, neither fires otherwise, a single
// use is worth at most 10% of the distance covered,
// and no in-game text names or hints at either one.
//
//   bun sim/kart-techniques-sim.ts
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

// ---- hidden techniques SJ / JA ----
// SJ: boost window (sjArmT) + drift start with steering
//     -> surge; expired window / no steering / gliding
//     -> no surge.
// JA: press at the ramp lip (or a breath before) ->
//     full quality; late press weaker; no press ->
//     no landing boost; a far-away press expires.
// Advantage of one SJ / one JA over 3s stays within 10%
// of the distance covered. No in-game hint text may
// name either technique or its timing.
function makeRace() {
  const s = R.createRace(buildLooks(7), 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing";
  const p = s.player;
  p.speed = R.MAX_SPEED * 0.8;
  p.x = 0; p.dist = 20000;
  return s;
}
const inp = (o: any = {}) => ({
  left: false, right: false, drift: false, brake: false,
  trick: false, ...o,
});
function run(s: any, seconds: number, input: any) {
  const d0 = s.player.dist;
  for (let i = 0; i < Math.round(seconds * 60); i++)
    R.stepRace(s, typeof input === "function" ? input(s, i) : input, 1 / 60);
  return s.player.dist - d0;
}
// SJ fires inside the window
{
  const s = makeRace();
  s.player.sjArmT = 1.1;
  const sp0 = s.player.speed;
  R.stepRace(s, inp({ right: true, drift: true }), 1 / 60);
  check("SJ 窓の中でドリフト開始で発動",
    s.player.sjSurgeT > 0 && s.player.speed > sp0,
    `surge=${s.player.sjSurgeT.toFixed(2)} speed ${Math.round(sp0)}->${Math.round(s.player.speed)}`);
}
// SJ does not fire after the window
{
  const s = makeRace();
  s.player.sjArmT = 0;
  R.stepRace(s, inp({ right: true, drift: true }), 1 / 60);
  check("SJ 窓切れでは不発", s.player.sjSurgeT <= 0,
    `surge=${s.player.sjSurgeT.toFixed(2)}`);
}
// SJ does not fire without steering
{
  const s = makeRace();
  s.player.sjArmT = 1.1;
  R.stepRace(s, inp({ drift: true }), 1 / 60);
  check("SJ ハンドルなしでは不発",
    s.player.sjSurgeT <= 0 && !s.player.drifting,
    `surge=${s.player.sjSurgeT.toFixed(2)} drifting=${s.player.drifting}`);
}
// SJ does not fire while gliding
{
  const s = makeRace();
  const tr = s.track;
  s.player.dist = ((tr.glideFrom + tr.glideTo) / 2) * R.SEG_LEN - R.PLAYER_Z;
  s.player.sjArmT = 1.1;
  R.stepRace(s, inp({ right: true, drift: true }), 1 / 60);
  check("SJ 滑空中は不発",
    s.player.gliding && s.player.sjSurgeT <= 0,
    `gliding=${s.player.gliding} surge=${s.player.sjSurgeT.toFixed(2)}`);
}
// SJ single-event advantage within 10% over 3s
{
  const a = makeRace(); a.player.sjArmT = 1.1;
  const b = makeRace(); b.player.sjArmT = 0;
  const da = run(a, 3, (s: any, i: number) =>
    inp({ right: true, drift: i < 90 }));
  const db = run(b, 3, (s: any, i: number) =>
    inp({ right: true, drift: i < 90 }));
  check("SJ 単体優位は全体10%以内",
    db > 0 && (da - db) / db <= 0.10,
    `SJ=${Math.round(da)} なし=${Math.round(db)} 差=${((da-db)/db*100).toFixed(2)}%`);
}
// JA helpers: place the kart just before a ramp
function beforeRamp(s: any, back: number) {
  const ramp = s.track.ramps[0];
  s.player.dist = ramp.seg * R.SEG_LEN - back;
  s.player.x = ramp.x;
  s.player.speed = R.MAX_SPEED * 0.8;
  return ramp;
}
function untilAir(s: any, input: any) {
  for (let i = 0; i < 60 * 3 && s.player.airT <= 0; i++)
    R.stepRace(s, typeof input === "function" ? input(s, i) : input, 1 / 60);
  return s.player.airT > 0;
}
function untilLand(s: any, input: any) {
  for (let i = 0; i < 60 * 3 && s.player.airT > 0; i++)
    R.stepRace(s, typeof input === "function" ? input(s, i) : input, 1 / 60);
}
// JA pressed a breath before the lip: full quality
{
  const s = makeRace(); beforeRamp(s, 300);
  let pressed = false;
  const air = untilAir(s, (st: any) => {
    const ramp = st.track.ramps[0];
    const ahead = ramp.seg * R.SEG_LEN - st.player.dist;
    const press = !pressed && ahead < 500;
    if (press) pressed = true;
    return inp({ trick: press });
  });
  check("JA 離れる直前で最大",
    air && s.player.trickDone && s.player.trickQuality >= 0.99,
    `quality=${s.player.trickQuality.toFixed(2)}`);
  const sp0 = s.player.speed;
  untilLand(s, inp());
  check("JA 着地でブースト",
    s.player.boostT > 0 && s.player.speed > sp0,
    `boostT=${s.player.boostT.toFixed(2)} speed ${Math.round(sp0)}->${Math.round(s.player.speed)}`);
}
// JA late press is weaker
{
  const s = makeRace(); beforeRamp(s, 300);
  untilAir(s, inp());
  const dur = s.player.airDur;
  let pressed = false;
  for (let i = 0; i < 60 * 3 && s.player.airT > 0; i++) {
    const phase = 1 - s.player.airT / dur;
    const press = !pressed && phase > 0.55;
    if (press) pressed = true;
    R.stepRace(s, inp({ trick: press }), 1 / 60);
    if (pressed && s.player.trickDone) break;
  }
  check("JA 遅い押下は弱い",
    s.player.trickDone && s.player.trickQuality < 0.6,
    `quality=${s.player.trickQuality.toFixed(2)}`);
}
// No JA: landing scrub, no boost
{
  const s = makeRace(); beforeRamp(s, 300);
  untilAir(s, inp());
  const sp0 = s.player.speed;
  untilLand(s, inp());
  check("JA なし着地はブーストなし",
    s.player.boostT <= 0,
    `boostT=${s.player.boostT.toFixed(2)} speed ${Math.round(sp0)}->${Math.round(s.player.speed)}`);
}
// Far-away press expires before the lip
{
  const s = makeRace(); beforeRamp(s, 4000);
  let pressed = false;
  const air = untilAir(s, () => {
    const press = !pressed;
    pressed = true;
    return inp({ trick: press });
  });
  check("JA 遠方押下の先行入力は失効",
    air && !s.player.trickDone,
    `trickDone=${s.player.trickDone}`);
}
// JA whole-race advantage within 10%: same drift pilot,
// trick presses at ramps on vs off, full 3 laps
{
  const raceTime = (ja: boolean) => {
    const s = R.createRace(buildLooks(7), 7,
      { trackId: "stardust", mode: "ta" });
    const pilot = makeDriftOnly();
    let steps = 0, prevTrick = false, jaCount = 0, wasDone = false;
    while (s.phase !== "finished" && steps < 60 * 400) {
      const base = pilot(s);
      let trick = false;
      // both variants steer onto the ramp line; only the
      // trick press differs
      if (s.player.airT <= 0 && !s.player.gliding) {
        const len = s.track.len;
        const lapDist = ((s.player.dist % len) + len) % len;
        for (const ramp of s.track.ramps) {
          let ahead = ramp.seg * R.SEG_LEN - lapDist;
          if (ahead < -len / 2) ahead += len;
          if (ahead > 0 && ahead < 4000) {
            base.left = s.player.x > ramp.x + 0.05;
            base.right = s.player.x < ramp.x - 0.05;
            base.drift = false;
          }
          if (ja && ahead > 0 && ahead < 500 &&
              Math.abs(s.player.x - ramp.x) < 0.36)
            trick = true;
        }
      }
      R.stepRace(s, { ...base, trick: trick && !prevTrick }, 1 / 60);
      prevTrick = trick;
      if (s.player.trickDone && !wasDone) jaCount++;
      wasDone = s.player.trickDone;
      steps++;
    }
    return { t: s.player.finishTime ?? s.time, steps, jaCount };
  };
  const a = raceTime(true), b = raceTime(false);
  check("JA 全体優位は10%以内",
    a.t > 0 && b.t > 0 && a.jaCount > 0 && (b.t - a.t) / b.t <= 0.10,
    `JA=${a.t.toFixed(2)}s(${a.jaCount}回) なし=${b.t.toFixed(2)}s 差=${((b.t-a.t)/b.t*100).toFixed(2)}%`);
}
// No in-game hint text names the techniques or timing
{
  const fs = await import("node:fs");
  const hits: string[] = [];
  for (const f of ["client/src/race.ts", "client/src/race-ui.tsx"]) {
    const text = fs.readFileSync(f, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .filter((l: string) => !l.trim().startsWith("//"))
      .join("\n");
    for (const m of text.matchAll(/JA|SJ|ジャンプアクション|離れる瞬間/g))
      hits.push(`${f}:${m[0]}`);
  }
  check("手がかり表示0件", hits.length === 0,
    hits.length ? hits.join(" ") : "0件");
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

