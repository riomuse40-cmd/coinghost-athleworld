// Cheat code 1021021 (2026-12-22, SPEC-2026-12-22.1
// slice 3): one grant press grants once, re-entering
// the code grants nothing more, a wrong code leaves
// possessions and the save untouched, and normal
// progression fields are not disturbed.
//
//   bun sim/main-cheat-sim.ts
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


// ---- cheat code 1021021 (server devCheat) ----
// The code is verified on the server by hash. Entering
// it (kind "check") grants nothing, however often it is
// re-entered; a grant button press grants exactly once;
// a wrong code writes nothing and leaves the save
// byte-identical; grants touch only their own fields.
const A: any = await import("../server/src/actions.ts");
const cheat = A.Actions.devCheat.handler;
function makeCtx(saveObj: any) {
  const state = {
    row: { owner: "viewer:sim", id: 1, data: JSON.stringify(saveObj), updatedAt: 0 },
    writes: [] as any[],
  };
  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => [state.row],
        }),
      }),
    }),
    update: () => ({
      set: (v: any) => ({
        where: async () => {
          state.writes.push(v);
          state.row = { ...state.row, data: v.data, updatedAt: v.updatedAt };
        },
      }),
    }),
  };
  const ctx = {
    viewer: { userId: "sim", isOwner: false },
    db: () => db,
  };
  return { ctx, state };
}
const baseSave = () => ({
  coins: 150, coinExp: 0, discovered: [1], cleared: [],
  upgrades: {}, best: {}, seals: { "1": 2 }, unit: { "1": 3 },
  shards: 0, savedAt: 0,
});
const CODE = "1021021";
// wrong code: check and grant both refused, save untouched
{
  const { ctx, state } = makeCtx(baseSave());
  const before = state.row.data;
  const r1 = await cheat(ctx, { code: "0000000", kind: "check", slot: 1 });
  const r2 = await cheat(ctx, { code: "1021022", kind: "seals", slot: 1 });
  const r3 = await cheat(ctx, { code: "", kind: "coins1m", slot: 1 });
  check("誤入力は拒否・所持とセーブ不変",
    !r1.ok && !r2.ok && !r3.ok &&
    state.writes.length === 0 && state.row.data === before,
    `ok=${r1.ok}/${r2.ok}/${r3.ok} writes=${state.writes.length}`);
}
// correct code entered repeatedly grants nothing by itself
{
  const { ctx, state } = makeCtx(baseSave());
  const before = state.row.data;
  const rs = [];
  for (let i = 0; i < 3; i++)
    rs.push(await cheat(ctx, { code: CODE, kind: "check", slot: 1 }));
  check("コード再入力だけでは付与なし",
    rs.every((r: any) => r.ok) &&
    state.writes.length === 0 && state.row.data === before,
    `writes=${state.writes.length}`);
}
// one grant press = one grant; re-entering the code after
// does not grant again
{
  const { ctx, state } = makeCtx(baseSave());
  const r = await cheat(ctx, { code: CODE, kind: "seals", slot: 1 });
  const after1 = JSON.parse(state.row.data);
  const sealsOk = [1,2,3,4,5,6,7].every(
    (id) => after1.seals[String(id)] === 7);
  const unitOk = after1.unit["1"] === 13 &&
    [2,3,4,5,6,7].every((id) => after1.unit[String(id)] === 10);
  await cheat(ctx, { code: CODE, kind: "check", slot: 1 });
  await cheat(ctx, { code: CODE, kind: "check", slot: 1 });
  const after2 = JSON.parse(state.row.data);
  check("印付与は1回分・再入力で二重付与なし",
    r.ok && sealsOk && unitOk &&
    state.writes.length === 1 &&
    JSON.stringify(after2.seals) === JSON.stringify(after1.seals) &&
    JSON.stringify(after2.unit) === JSON.stringify(after1.unit),
    `seals=${JSON.stringify(after1.seals)} unit1=${after1.unit["1"]} writes=${state.writes.length}`);
  check("印付与は通常進行を変えない",
    after1.coins === 150 &&
    JSON.stringify(after1.discovered) === "[1]" &&
    JSON.stringify(after1.upgrades) === "{}" &&
    after1.shards === 0,
    `coins=${after1.coins} discovered=${JSON.stringify(after1.discovered)}`);
}
// coin grant is exact and touches nothing else
{
  const { ctx, state } = makeCtx(baseSave());
  const r = await cheat(ctx, { code: CODE, kind: "coins1m", slot: 1 });
  const after = JSON.parse(state.row.data);
  await cheat(ctx, { code: CODE, kind: "check", slot: 1 });
  await cheat(ctx, { code: CODE, kind: "check", slot: 1 });
  const after2 = JSON.parse(state.row.data);
  check("コイン付与は正確に1億枚",
    r.ok && after.coins === 100_000_150 &&
    after2.coins === 100_000_150 &&
    state.writes.length === 1 &&
    JSON.stringify(after.seals) === '{"1":2}' &&
    JSON.stringify(after.discovered) === "[1]",
    `coins=${after.coins} writes=${state.writes.length}`);
}
// normal play path unaffected: a save that never saw the
// code loads and laps exactly as the core regression says
// (covered below), and the code is not in the client text
{
  const fs = await import("node:fs");
  const hits: string[] = [];
  for (const f of ["client/src/App.tsx", "client/src/game.ts"]) {
    if (fs.readFileSync(f, "utf8").includes(CODE)) hits.push(f);
  }
  check("コード平文はクライアントにない", hits.length === 0,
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

