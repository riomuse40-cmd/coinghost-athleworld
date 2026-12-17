// 星屑グランプリ — the gathering hall's drift race.
// Eight racers (you + seven CPU animals), three laps, no
// items and no charge jump: steering, braking and a plain
// drift are the whole game. Hold drift while steering and
// the kart slips sideways, sparks flying, while the charge
// builds blue -> orange -> purple; let go and the stored
// charge fires as a boost. The engine below is pure (no
// DOM), so it can be simulated headlessly; drawRace paints
// it as a pseudo-3D road under a dusk cathedral sky.

export interface RacerLook {
  id: string;
  name: string;
  ear: string;
  body: string;
  dark: string;
  cream: string;
  accent: string;
  outline: string;
  cheek: string;
  kart: string;
  kartDark: string;
}

export interface RaceInput {
  left: boolean;
  right: boolean;
  drift: boolean;
  brake: boolean;
}

export interface CpuRacer {
  look: number; // index into looks[1..]
  dist: number;
  x: number;
  speed: number;
  skill: number;
  phase: number;
  angle: number;
  drifting: boolean;
  boostT: number;
  finishedAt: number; // race time when finished, 0 while running
}

export interface RaceState {
  looks: RacerLook[]; // [player, ...cpu]
  phase: "countdown" | "racing" | "finished";
  countT: number; // seconds left in the countdown
  time: number;
  lap: number; // current lap, 1-based
  lapStart: number;
  lapTimes: number[];
  finalLapAt: number; // time the 最終周 banner showed
  bgOffset: number;
  player: {
    dist: number;
    x: number;
    speed: number;
    angle: number; // visual slip angle
    steerVis: number;
    drifting: boolean;
    driftDir: number;
    charge: number; // 0..3
    boostT: number;
    boostTier: number; // 0 none, 1 blue, 2 orange, 3 purple
    offroad: boolean;
    bumpCd: number;
    finishedAt: number;
  };
  cpus: CpuRacer[];
  finishPlace: number; // 0 until the player finishes
  seed: number;
}

export const RACE_LAPS = 3;
export const SEG_LEN = 200;
export const MAX_SPEED = 6000;
const ROAD_WIDTH = 2200;
const CAMERA_HEIGHT = 1100;
const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

// ---------- track ----------

interface Segment {
  index: number;
  curve: number;
  p1: { y: number; z: number };
  p2: { y: number; z: number };
  sprite: { kind: string; offset: number } | null;
  chevron: number; // -1/1 direction board before a hard curve
}

const easeIn = (a: number, b: number, p: number) =>
  a + (b - a) * p * p;
const easeInOut = (a: number, b: number, p: number) =>
  a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
// deterministic hash so the scenery is the same every race
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function buildTrack(): Segment[] {
  const segs: Segment[] = [];
  let lastY = 0;
  const addSeg = (curve: number, y: number) => {
    const n = segs.length;
    segs.push({
      index: n,
      curve,
      p1: { y: lastY, z: n * SEG_LEN },
      p2: { y, z: (n + 1) * SEG_LEN },
      sprite: null,
      chevron: 0,
    });
    lastY = y;
  };
  const addRoad = (
    enter: number, hold: number, exit: number,
    curve: number, yDelta: number,
  ) => {
    const startY = lastY;
    const endY = startY + yDelta * SEG_LEN * 0.06;
    const total = enter + hold + exit;
    for (let n = 0; n < enter; n++)
      addSeg(easeIn(0, curve, n / enter),
        easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++)
      addSeg(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < exit; n++)
      addSeg(easeInOut(curve, 0, n / exit),
        easeInOut(startY, endY, (enter + hold + n) / total));
  };
  const straight = (n: number, yDelta = 0) => addRoad(n, n, n, 0, yDelta);

  straight(14); // start/finish straight (42 segments)
  addRoad(30, 30, 30, 2, 20); // 翡翠の右カーブ, climbing
  straight(9, -10);
  addRoad(35, 35, 35, -3, 15); // 礼拝堂の左回り
  straight(7);
  addRoad(25, 25, 25, 4, -25); // ヘアピン, dropping
  straight(10, 10);
  addRoad(40, 40, 40, -2, 20); // 長い左の登り
  straight(9, -15);
  addRoad(30, 30, 30, 3, 5); // 星冠の右カーブ
  addRoad(20, 20, 20, -4, -10); // 最後の左ヘアピン
  straight(12, -10); // home straight, back to start height

  // scenery, placed by hash so it never moves between races
  const kinds = ["tree", "tree", "lamp", "banner", "crystal", "pillar", "tree", "lamp"];
  for (const s of segs) {
    const r = hash(s.index * 3 + 1);
    if (s.index > 6 && r < 0.42) {
      const side = hash(s.index * 7 + 2) < 0.5 ? -1 : 1;
      s.sprite = {
        kind: kinds[Math.floor(hash(s.index * 13 + 5) * kinds.length)] ?? "tree",
        offset: side * (1.7 + hash(s.index * 17 + 3) * 1.5),
      };
    }
  }
  // chevron boards warn of the hard curves ahead
  for (let i = 0; i < segs.length; i++) {
    const ahead = segs[(i + 14) % segs.length];
    const here = segs[i];
    if (ahead && here && Math.abs(ahead.curve) >= 3.4 && Math.abs(here.curve) < 1)
      here.chevron = Math.sign(ahead.curve);
  }
  return segs;
}

export const TRACK = buildTrack();
export const TRACK_LEN = TRACK.length * SEG_LEN;
const segAt = (dist: number): Segment => {
  const i = Math.floor(dist / SEG_LEN) % TRACK.length;
  return TRACK[(i + TRACK.length) % TRACK.length] as Segment;
};
export const curveAt = (dist: number) => segAt(dist).curve;

// ---------- race setup / physics ----------

export function createRace(looks: RacerLook[], seed = 1): RaceState {
  const skills = [1.02, 1.01, 1.0, 0.99, 0.98, 0.97, 0.958];
  // shuffle skills by seed so the strong CPU is not always
  // the same animal
  for (let i = skills.length - 1; i > 0; i--) {
    const j = Math.floor(hash(seed * 31 + i * 7) * (i + 1));
    const t = skills[i] as number;
    skills[i] = skills[j] as number;
    skills[j] = t;
  }
  const cpus: CpuRacer[] = skills.map((skill, i) => ({
    look: i + 1,
    // staggered grid ahead of the player: overtaking is
    // the race, so you start eighth and hunt
    dist: 500 + i * 420,
    x: i % 2 === 0 ? -0.45 : 0.45,
    speed: 0,
    skill,
    phase: hash(seed * 17 + i * 41) * Math.PI * 2,
    angle: 0,
    drifting: false,
    boostT: 0,
    finishedAt: 0,
  }));
  return {
    looks,
    phase: "countdown",
    countT: 3.6,
    time: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    finalLapAt: -99,
    bgOffset: 0,
    player: {
      dist: 0, x: 0, speed: 0, angle: 0, steerVis: 0,
      drifting: false, driftDir: 0, charge: 0,
      boostT: 0, boostTier: 0, offroad: false,
      bumpCd: 0, finishedAt: 0,
    },
    cpus,
    finishPlace: 0,
    seed,
  };
}

export const chargeTier = (charge: number) =>
  charge >= 2.2 ? 3 : charge >= 1.4 ? 2 : charge >= 0.65 ? 1 : 0;

export function standings(s: RaceState): { look: number; dist: number; isPlayer: boolean }[] {
  const rows = [
    { look: 0, dist: s.player.dist, isPlayer: true },
    ...s.cpus.map((c) => ({ look: c.look, dist: c.dist, isPlayer: false })),
  ];
  rows.sort((a, b) => b.dist - a.dist);
  return rows;
}
export const playerPlace = (s: RaceState) =>
  1 + s.cpus.filter((c) => c.dist > s.player.dist).length;

// coin reward by finishing place, scaled by how deep into
// the tower the player has cleared so it stays a pleasant
// side income and never rivals the athletic loop
export function raceReward(place: number, clearedCount: number): number {
  const base = [3000, 2000, 1400, 1000, 700, 500, 350, 250][place - 1] ?? 250;
  return Math.round(base * Math.pow(2, clamp(clearedCount, 0, 5)));
}

export function stepRace(s: RaceState, input: RaceInput, dtRaw: number) {
  const dt = clamp(dtRaw, 0, 1 / 20);
  const p = s.player;

  if (s.phase === "countdown") {
    s.countT -= dt;
    // revving on the grid: steering wiggles the kart, the
    // drift button does nothing yet — no false start, no
    // charge jump, the launch is simply strong
    p.steerVis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.angle += (p.steerVis * 0.12 - p.angle) * Math.min(1, dt * 8);
    if (s.countT <= 0) {
      s.phase = "racing";
      s.countT = 0;
    }
    return;
  }
  if (s.phase === "finished") {
    // coast to a stop under the confetti
    p.speed = Math.max(0, p.speed - 2600 * dt);
    p.dist += p.speed * dt;
    p.angle += (0 - p.angle) * Math.min(1, dt * 4);
    for (const c of s.cpus) {
      c.speed = Math.max(0, c.speed - 2200 * dt);
      c.dist += c.speed * dt;
    }
    return;
  }

  s.time += dt;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const speedPct = p.speed / MAX_SPEED;
  const curve = curveAt(p.dist + PLAYER_Z);

  // ----- drift: the heart of the race -----
  // Press drift while steering at speed and the kart
  // breaks loose at once — big slip angle, smoke, charge
  // climbing. Keep holding to charge deeper; release to
  // fire the boost. Counter-steering softens the slide
  // but keeps the drift (and charges slower), so S-curves
  // can be threaded without dropping the charge.
  if (!p.drifting && input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.42) {
    p.drifting = true;
    p.driftDir = steer;
    p.charge = Math.max(p.charge, 0.08);
  }
  if (p.drifting) {
    if (!input.drift || p.speed < MAX_SPEED * 0.28) {
      const tier = chargeTier(p.charge);
      if (tier > 0) {
        p.boostTier = tier;
        p.boostT = 0.55 + p.charge * 0.38;
        p.speed = Math.min(
          MAX_SPEED * (1.2 + 0.08 * tier),
          p.speed + 620 + p.charge * 380,
        );
      }
      p.drifting = false;
      p.driftDir = 0;
      p.charge = 0;
    } else {
      const withDir = steer === p.driftDir ? 1 : steer === 0 ? 0.55 : 0.2;
      p.charge = Math.min(
        3,
        p.charge + dt * (0.64 + Math.abs(curve) * 0.06) * (0.45 + 0.55 * withDir),
      );
    }
  }

  // ----- speed -----
  p.offroad = Math.abs(p.x) > 1.06;
  let target = MAX_SPEED;
  let accel = 4300; // a strong launch, never a weak one
  if (p.boostT > 0) {
    p.boostT -= dt;
    target = MAX_SPEED * (1.2 + 0.08 * p.boostTier);
    accel = 6800;
    if (p.boostT <= 0) p.boostTier = 0;
  } else if (p.drifting) {
    target = MAX_SPEED; // drifting holds its speed through the curve
    accel = 3600;
  }
  if (p.offroad && p.boostT <= 0) {
    target = Math.min(target, MAX_SPEED * 0.4);
    accel = 5200; // grass drag bites hard
  }
  if (input.brake) {
    target = 0;
    accel = 9500;
  }
  p.speed += clamp(target - p.speed, -accel * dt, accel * dt);
  p.speed = Math.max(0, p.speed);

  // ----- lateral movement -----
  const dx = dt * 2.05 * Math.max(0.25, speedPct);
  if (p.drifting) {
    p.x += (p.driftDir * 0.74 + steer * 0.42) * dt * Math.max(0.4, speedPct);
  } else {
    p.x += steer * dx;
  }
  // the curve throws the kart outward; drifting is how
  // you answer it
  p.x -= curve * speedPct * speedPct * dt * (p.drifting ? 0.035 : 0.3);
  if (Math.abs(p.x) > 2.25) {
    p.x = Math.sign(p.x) * 2.25;
    p.speed *= 1 - 0.5 * dt;
  }
  p.steerVis += (steer - p.steerVis) * Math.min(1, dt * 10);
  const angleTarget = p.drifting
    ? p.driftDir * 0.62
    : steer * 0.16 * speedPct;
  p.angle += (angleTarget - p.angle) * Math.min(1, dt * (p.drifting ? 9 : 7));

  p.dist += p.speed * dt;
  s.bgOffset += curve * speedPct * dt * 0.0016;

  // ----- CPU racers -----
  for (const c of s.cpus) {
    const cCurve = curveAt(c.dist + PLAYER_Z + 900);
    let cTarget = MAX_SPEED * c.skill *
      (1 - Math.min(0.1, Math.abs(cCurve) * 0.013));
    // gentle rubber-banding keeps the pack in sight
    // without ever deciding the race by itself
    const gap = c.dist - p.dist;
    if (gap > 9000) cTarget *= 0.965;
    else if (gap < -9000) cTarget *= 1.035;
    c.speed += clamp(cTarget - c.speed, -5200 * dt, 3800 * dt);
    c.dist += c.speed * dt;
    const lane = clamp(
      Math.sin(c.dist * 0.00007 + c.phase) * 0.55 - cCurve * 0.07,
      -0.78, 0.78,
    );
    c.x += clamp(lane - c.x, -dt * 0.9, dt * 0.9);
    const wasDrifting = c.drifting;
    c.drifting = Math.abs(cCurve) > 1.8 && c.speed > MAX_SPEED * 0.55;
    if (wasDrifting && !c.drifting) c.boostT = 0.55; // their mini-boost
    if (c.boostT > 0) c.boostT -= dt;
    const cAngle = c.drifting ? Math.sign(cCurve) * 0.42 : 0;
    c.angle += (cAngle - c.angle) * Math.min(1, dt * 6);
    if (!c.finishedAt && c.dist >= TRACK_LEN * RACE_LAPS)
      c.finishedAt = s.time;
  }

  // ----- bumping -----
  p.bumpCd = Math.max(0, p.bumpCd - dt);
  if (p.bumpCd <= 0) {
    for (const c of s.cpus) {
      if (Math.abs(c.dist - p.dist) < 340 && Math.abs(c.x - p.x) < 0.34) {
        p.speed *= 0.84;
        p.x += (p.x < c.x ? -1 : 1) * 0.16;
        c.speed *= 0.94;
        p.bumpCd = 0.7;
        break;
      }
    }
  }

  // ----- laps -----
  const lapNow = Math.floor(p.dist / TRACK_LEN) + 1;
  if (lapNow > s.lap && s.lap <= RACE_LAPS) {
    s.lapTimes.push(s.time - s.lapStart);
    s.lapStart = s.time;
    s.lap = lapNow;
    if (s.lap === RACE_LAPS) s.finalLapAt = s.time;
  }
  if (p.dist >= TRACK_LEN * RACE_LAPS) {
    p.finishedAt = s.time;
    s.finishPlace = playerPlace(s);
    s.phase = "finished";
  }
}

// ---------- rendering ----------

export type RaceQuality = "performance" | "light" | "normal" | "auto" | "pretty";

interface Fx {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number;
  color: string; kind: "smoke" | "spark" | "flame" | "confetti" | "dust";
  rot: number;
}
const fxPool: Fx[] = [];

const TIER_COLORS = ["", "#42a5f5", "#ffa726", "#ba68c8"];
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function poly(ctx: CanvasRenderingContext2D, pts: [number, number][], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

// One animal in its kart, seen from behind. Ears, tail,
// scarf and kart colours carry the character; the body
// leans with steering and the whole kart yaws by `angle`
// (the drift slip). w is the kart's screen width.
function drawKart(
  ctx: CanvasRenderingContext2D,
  look: RacerLook,
  cx: number, groundY: number, w: number,
  angle: number, steer: number, t: number,
  opts: { flat: boolean; boost: number; wheelSpin: number; name?: string },
) {
  const h = w * 0.78;
  const lean = steer * w * 0.03 + angle * w * 0.06;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(angle * 0.55);
  // shadow
  if (!opts.flat) ellipse(ctx, 0, -h * 0.02, w * 0.52, h * 0.09, "rgba(10,14,30,0.35)");
  // rear wheels (big) and front wheels peeking out
  const wheel = (x: number, y: number, r: number) => {
    ellipse(ctx, x, y, r * 0.82, r, "#1c2430");
    ellipse(ctx, x, y, r * 0.46, r * 0.56, "#eceff1");
    ellipse(ctx, x, y, r * 0.2, r * 0.24, look.kart);
    if (!opts.flat) {
      ctx.strokeStyle = "rgba(38,50,56,0.7)";
      ctx.lineWidth = Math.max(1, r * 0.09);
      for (let i = 0; i < 3; i++) {
        const a = opts.wheelSpin + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * r * 0.44, y + Math.sin(a) * r * 0.54);
        ctx.stroke();
      }
    }
  };
  wheel(-w * 0.44, -h * 0.16, w * 0.17);
  wheel(w * 0.44, -h * 0.16, w * 0.17);
  wheel(-w * 0.4, -h * 0.3, w * 0.11);
  wheel(w * 0.4, -h * 0.3, w * 0.11);
  // tail, wagging out behind the seat
  const wag = Math.sin(t * 7 + cx * 0.01) * w * 0.03;
  if (look.ear === "fox" || look.ear === "wolf" || look.ear === "squirrel") {
    ctx.save();
    ctx.translate(-angle * w * 0.2, -h * 0.34);
    ctx.rotate(0.7 + wag / Math.max(1, w) * 4 - angle * 0.5);
    ellipse(ctx, -w * 0.13, 0, w * (look.ear === "squirrel" ? 0.2 : 0.16), w * 0.09, look.body);
    ellipse(ctx, -w * 0.26, 0, w * 0.08, w * 0.06, look.cream);
    ctx.restore();
  } else if (look.ear === "cat") {
    ctx.strokeStyle = look.body;
    ctx.lineWidth = w * 0.045;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.36);
    ctx.quadraticCurveTo(-w * 0.2, -h * 0.3 + wag, -w * 0.24, -h * 0.52 + wag);
    ctx.stroke();
  } else if (look.ear === "rabbit" || look.ear === "panda") {
    ellipse(ctx, 0, -h * 0.36, w * 0.07, w * 0.06, look.cream);
  }
  // kart body: rear deck, side pods, nose hint
  poly(ctx, [
    [-w * 0.42, -h * 0.1], [-w * 0.46, -h * 0.34], [-w * 0.3, -h * 0.42],
    [w * 0.3, -h * 0.42], [w * 0.46, -h * 0.34], [w * 0.42, -h * 0.1],
  ], look.kart);
  poly(ctx, [
    [-w * 0.42, -h * 0.1], [-w * 0.46, -h * 0.34], [-w * 0.34, -h * 0.3],
    [-w * 0.32, -h * 0.1],
  ], look.kartDark);
  poly(ctx, [
    [w * 0.42, -h * 0.1], [w * 0.46, -h * 0.34], [w * 0.34, -h * 0.3],
    [w * 0.32, -h * 0.1],
  ], look.kartDark);
  // racing stripe + star
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-w * 0.055, -h * 0.42, w * 0.11, h * 0.3);
  ctx.fillStyle = "#ffd93b";
  ctx.beginPath();
  const sx = 0, sy = -h * 0.24, sr = w * 0.055;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? sr : sr * 0.42;
    const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // exhausts + boost flames
  for (const ex of [-w * 0.24, w * 0.24]) {
    ellipse(ctx, ex, -h * 0.13, w * 0.045, w * 0.035, "#37474f");
    if (opts.boost > 0) {
      const fl = h * (0.3 + 0.16 * opts.boost) * (0.85 + Math.random() * 0.35);
      const col = TIER_COLORS[opts.boost] ?? "#ffa726";
      poly(ctx, [[ex - w * 0.05, -h * 0.13], [ex + w * 0.05, -h * 0.13], [ex, -h * 0.13 + fl]], col);
      poly(ctx, [[ex - w * 0.026, -h * 0.13], [ex + w * 0.026, -h * 0.13], [ex, -h * 0.13 + fl * 0.62]], "#fff8e1");
    }
  }
  // spoiler on struts
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.4);
  ctx.lineTo(-w * 0.26, -h * 0.58);
  ctx.moveTo(w * 0.2, -h * 0.4);
  ctx.lineTo(w * 0.26, -h * 0.58);
  ctx.stroke();
  ctx.fillStyle = look.kartDark;
  rr(ctx, -w * 0.42, -h * 0.66, w * 0.84, h * 0.1, w * 0.03);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 6; i++)
    if (i % 2 === 0) ctx.fillRect(-w * 0.42 + i * w * 0.14, -h * 0.66, w * 0.14, h * 0.045);
  // seat back
  ctx.fillStyle = "#37474f";
  rr(ctx, -w * 0.21 + lean * 0.4, -h * 0.62, w * 0.42, h * 0.3, w * 0.06);
  ctx.fill();
  // driver body leaning into the turn
  const bx = lean;
  ellipse(ctx, bx, -h * 0.52, w * 0.17, h * 0.17, look.body);
  ellipse(ctx, bx, -h * 0.47, w * 0.11, h * 0.1, look.cream);
  // arms to the wheel
  ctx.strokeStyle = look.body;
  ctx.lineWidth = w * 0.055;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bx - w * 0.14, -h * 0.56);
  ctx.quadraticCurveTo(bx - w * 0.24, -h * 0.5, bx - w * 0.17 + steer * w * 0.03, -h * 0.44);
  ctx.moveTo(bx + w * 0.14, -h * 0.56);
  ctx.quadraticCurveTo(bx + w * 0.24, -h * 0.5, bx + w * 0.17 + steer * w * 0.03, -h * 0.44);
  ctx.stroke();
  // scarf fluttering in the slipstream
  const flut = Math.sin(t * 11 + cx * 0.02) * w * 0.035;
  poly(ctx, [
    [bx - w * 0.1, -h * 0.68], [bx + w * 0.1, -h * 0.68],
    [bx + w * 0.16 - angle * w * 0.22, -h * 0.5 + flut],
    [bx + w * 0.02 - angle * w * 0.22, -h * 0.46 + flut],
  ], look.accent);
  // head + ears, the character read
  const hx = bx * 1.15, hy = -h * 0.82;
  const hr = w * 0.185;
  const earCol = look.ear === "panda" ? look.dark : look.body;
  const ear = (side: number) => {
    const ex = hx + side * hr * 0.68;
    if (look.ear === "rabbit") {
      ctx.save();
      ctx.translate(ex, hy - hr * 0.7);
      ctx.rotate(side * 0.24 + Math.sin(t * 9) * 0.06 - angle * 0.4);
      ellipse(ctx, 0, -hr * 0.85, hr * 0.3, hr * 0.95, earCol);
      ellipse(ctx, 0, -hr * 0.85, hr * 0.15, hr * 0.66, look.cheek);
      ctx.restore();
    } else if (look.ear === "panda" || look.ear === "tanuki" || look.ear === "deer") {
      ellipse(ctx, ex, hy - hr * 0.78, hr * 0.42, hr * 0.42, earCol);
      ellipse(ctx, ex, hy - hr * 0.78, hr * 0.2, hr * 0.2, look.cream);
      if (look.ear === "deer") {
        ctx.strokeStyle = "#8d6e63";
        ctx.lineWidth = Math.max(1.5, w * 0.016);
        ctx.beginPath();
        ctx.moveTo(ex, hy - hr * 1.05);
        ctx.lineTo(ex + side * hr * 0.3, hy - hr * 1.6);
        ctx.moveTo(ex + side * hr * 0.16, hy - hr * 1.34);
        ctx.lineTo(ex + side * hr * 0.52, hy - hr * 1.52);
        ctx.stroke();
      }
    } else if (look.ear === "owl" || look.ear === "penguin") {
      if (look.ear === "owl")
        poly(ctx, [[ex - hr * 0.3, hy - hr * 0.7], [ex + hr * 0.34, hy - hr * 0.7], [ex + side * hr * 0.1, hy - hr * 1.35]], earCol);
    } else {
      // fox / cat / wolf / squirrel: pointed ears
      poly(ctx, [
        [ex - hr * 0.42, hy - hr * 0.55],
        [ex + hr * 0.42, hy - hr * 0.55],
        [ex + side * hr * 0.16, hy - hr * (look.ear === "cat" ? 1.25 : 1.45)],
      ], earCol);
      poly(ctx, [
        [ex - hr * 0.2, hy - hr * 0.62],
        [ex + hr * 0.2, hy - hr * 0.62],
        [ex + side * hr * 0.1, hy - hr * 1.08],
      ], look.cheek);
    }
  };
  ear(-1);
  ear(1);
  ellipse(ctx, hx, hy, hr, hr * 0.94, look.body);
  // back-of-head markings per species
  if (look.ear === "panda") {
    ellipse(ctx, hx - hr * 0.42, hy - hr * 0.1, hr * 0.3, hr * 0.42, look.dark);
    ellipse(ctx, hx + hr * 0.42, hy - hr * 0.1, hr * 0.3, hr * 0.42, look.dark);
  } else if (look.ear === "tanuki") {
    ellipse(ctx, hx, hy + hr * 0.34, hr * 0.78, hr * 0.42, look.cream);
  } else if (look.ear === "penguin") {
    ellipse(ctx, hx, hy + hr * 0.4, hr * 0.66, hr * 0.5, look.cream);
  } else if (look.ear === "owl") {
    ellipse(ctx, hx - hr * 0.4, hy - hr * 0.05, hr * 0.34, hr * 0.4, look.cream);
    ellipse(ctx, hx + hr * 0.4, hy - hr * 0.05, hr * 0.34, hr * 0.4, look.cream);
  } else {
    ellipse(ctx, hx, hy + hr * 0.55, hr * 0.44, hr * 0.3, look.cream);
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = Math.max(1.5, w * 0.018);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.3, hy - hr * 0.55);
    ctx.quadraticCurveTo(hx, hy - hr * 0.78, hx + hr * 0.3, hy - hr * 0.55);
    ctx.stroke();
  }
  // goggles strap across the back of the head
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(hx - hr * 0.98, hy - hr * 0.18);
  ctx.quadraticCurveTo(hx, hy - hr * 0.34, hx + hr * 0.98, hy - hr * 0.18);
  ctx.stroke();
  ctx.restore();
  if (opts.name && w > 46) {
    ctx.save();
    ctx.font = `900 ${Math.max(13, Math.min(21, w * 0.16))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const tw = ctx.measureText(opts.name).width + 16;
    const ny = groundY - h * 1.22;
    ctx.fillStyle = "rgba(13,18,38,0.72)";
    rr(ctx, cx - tw / 2, ny - Math.max(20, w * 0.2), tw, Math.max(20, w * 0.2), 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(opts.name, cx, ny - 2);
    ctx.restore();
  }
}

// roadside scenery, drawn at a projected ground point.
// w is the object's screen width.
function drawSprite(
  ctx: CanvasRenderingContext2D, kind: string,
  x: number, groundY: number, w: number, flat: boolean, t: number, seed: number,
) {
  if (w < 3) return;
  ctx.save();
  ctx.translate(x, groundY);
  if (!flat) ellipse(ctx, 0, 0, w * 0.42, w * 0.07, "rgba(10,20,16,0.3)");
  if (kind === "tree") {
    const trunkH = w * 0.55;
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(-w * 0.05, -trunkH, w * 0.1, trunkH);
    const greens = flat ? ["#2e7d32"] : ["#1b5e20", "#2e7d32", "#43a047", "#66bb6a"];
    const blobs: [number, number, number][] = [
      [0, -trunkH - w * 0.42, 0.46], [-w * 0.3, -trunkH - w * 0.2, 0.32],
      [w * 0.3, -trunkH - w * 0.22, 0.34], [0, -trunkH - w * 0.68, 0.34],
    ];
    blobs.forEach(([bx, by, br], i) =>
      ellipse(ctx, bx, by, w * br, w * br * 0.88, greens[i % greens.length] as string));
    if (!flat) {
      // blossom / fruit dots catching the dusk light
      for (let i = 0; i < 7; i++) {
        const a = hash(seed + i * 3) * Math.PI * 2;
        const rad = w * (0.16 + hash(seed + i * 7) * 0.3);
        ellipse(ctx, Math.cos(a) * rad, -trunkH - w * 0.42 + Math.sin(a) * rad * 0.8,
          Math.max(1, w * 0.035), Math.max(1, w * 0.035),
          i % 2 ? "#f8bbd0" : "#ffe082");
      }
    }
  } else if (kind === "lamp") {
    const lh = w * 1.5;
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = Math.max(1.5, w * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -lh);
    ctx.stroke();
    if (!flat) {
      const glow = ctx.createRadialGradient(0, -lh, 0, 0, -lh, w * 0.55);
      glow.addColorStop(0, "rgba(255,213,79,0.55)");
      glow.addColorStop(1, "rgba(255,213,79,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -lh, w * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ellipse(ctx, 0, -lh, w * 0.13, w * 0.16, "#ffd54f");
    poly(ctx, [[-w * 0.2, -lh - w * 0.12], [w * 0.2, -lh - w * 0.12], [0, -lh - w * 0.34]], "#37474f");
  } else if (kind === "banner") {
    const bh = w * 1.35;
    ctx.strokeStyle = "#4e342e";
    ctx.lineWidth = Math.max(1.5, w * 0.045);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -bh);
    ctx.stroke();
    const wave = Math.sin(t * 5 + seed) * w * 0.05;
    const cols = ["#e53935", "#ffffff", "#1d2b45", "#ffffff"];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i] as string;
      ctx.beginPath();
      ctx.moveTo(0, -bh + i * w * 0.13);
      ctx.quadraticCurveTo(w * 0.3, -bh + i * w * 0.13 + wave, w * 0.58, -bh + i * w * 0.13 + wave * 1.6);
      ctx.lineTo(w * 0.58, -bh + (i + 1) * w * 0.13 + wave * 1.6);
      ctx.quadraticCurveTo(w * 0.3, -bh + (i + 1) * w * 0.13 + wave, 0, -bh + (i + 1) * w * 0.13);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === "crystal") {
    const cols = flat ? ["#7e57c2"] : ["#5e35b1", "#7e57c2", "#b39ddb"];
    poly(ctx, [[-w * 0.3, 0], [-w * 0.12, -w * 0.95], [w * 0.08, 0]], cols[0] as string);
    poly(ctx, [[-w * 0.05, 0], [w * 0.18, -w * 1.25], [w * 0.34, 0]], cols[1] as string);
    poly(ctx, [[w * 0.1, 0], [w * 0.34, -w * 0.7], [w * 0.46, 0]], cols[2] as string);
    if (!flat) ellipse(ctx, w * 0.16, -w * 1.05, w * 0.05, w * 0.09, "rgba(255,255,255,0.85)");
  } else {
    // cathedral pillar with a gold capital
    const ph = w * 1.7;
    ctx.fillStyle = flat ? "#78909c" : "#455a64";
    ctx.fillRect(-w * 0.16, -ph, w * 0.32, ph);
    ctx.fillStyle = flat ? "#90a4ae" : "#607d8b";
    ctx.fillRect(-w * 0.16, -ph, w * 0.12, ph);
    ctx.fillStyle = "#c9a227";
    ctx.fillRect(-w * 0.24, -ph - w * 0.12, w * 0.48, w * 0.12);
    ctx.fillRect(-w * 0.24, -w * 0.1, w * 0.48, w * 0.1);
    if (!flat) {
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.arc(0, -ph - w * 0.3, w * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

interface Proj { x: number; y: number; w: number; scale: number; clip: number }

export function drawRace(
  ctx: CanvasRenderingContext2D,
  viewW: number, viewH: number,
  s: RaceState, quality: RaceQuality, dt: number,
) {
  const perf = quality === "performance";
  const light = quality === "light";
  const pretty = quality === "pretty";
  const drawDist = perf ? 55 : light ? 78 : pretty ? 135 : 108;
  const p = s.player;
  const t = s.time + (s.phase === "countdown" ? 3.6 - s.countT : 0);
  const horizon = viewH * 0.44;

  // ----- sky -----
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, viewW, viewH);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
    sky.addColorStop(0, "#141b3d");
    sky.addColorStop(0.45, "#3a2a63");
    sky.addColorStop(0.78, "#b5526b");
    sky.addColorStop(1, "#f2a65a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);
    // stars fading in overhead
    if (!light) {
      for (let i = 0; i < 70; i++) {
        const sx = ((hash(i * 3 + 1) + s.bgOffset * 0.12) % 1) * viewW;
        const sy = hash(i * 7 + 2) * horizon * 0.62;
        ctx.globalAlpha = 0.25 + hash(i * 11) * 0.6 * (1 - sy / horizon);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // setting sun with a halo
    const sunX = viewW * (0.72 - (s.bgOffset % 1) * 0.18);
    const sunY = horizon * 0.82;
    if (!light) {
      const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, viewH * 0.34);
      halo.addColorStop(0, "rgba(255,183,77,0.5)");
      halo.addColorStop(1, "rgba(255,183,77,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(sunX - viewH * 0.34, sunY - viewH * 0.34, viewH * 0.68, viewH * 0.68);
    }
    ellipse(ctx, sunX, sunY, viewH * 0.055, viewH * 0.055, "#ffcc80");
    ellipse(ctx, sunX, sunY, viewH * 0.042, viewH * 0.042, "#ffe0b2");
    // clouds drifting past
    ctx.fillStyle = "rgba(255,205,210,0.5)";
    for (let i = 0; i < (light ? 3 : 6); i++) {
      const cx = (((hash(i * 13 + 4) + t * 0.004 * (1 + i * 0.3) - s.bgOffset * 0.3) % 1.2) - 0.1) * viewW;
      const cy = horizon * (0.16 + hash(i * 17) * 0.4);
      const cw = viewW * (0.1 + hash(i * 19) * 0.12);
      ellipse(ctx, cx, cy, cw * 0.5, cw * 0.1, "rgba(255,205,210,0.45)");
      ellipse(ctx, cx + cw * 0.22, cy - cw * 0.05, cw * 0.32, cw * 0.09, "rgba(255,224,226,0.5)");
    }
    // far mountains, two parallax layers
    const ridge = (amp: number, col: string, off: number, seed: number) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, horizon + 2);
      for (let x = 0; x <= viewW; x += viewW / 24) {
        const u = x / viewW + off;
        const y = horizon - amp * (0.35 + 0.65 * Math.abs(Math.sin(u * 9 + seed) * Math.cos(u * 5.3 + seed * 2)));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(viewW, horizon + 2);
      ctx.closePath();
      ctx.fill();
    };
    ridge(viewH * 0.2, "#2c2a55", s.bgOffset * 0.55, 1.7);
    ridge(viewH * 0.13, "#1e2b45", s.bgOffset * 1.1, 4.2);
    // the cathedral silhouette on its hill
    const catX = viewW * (0.2 - ((s.bgOffset * 0.8) % 0.9));
    const catY = horizon + 2;
    const cs = viewH * 0.00115;
    ctx.fillStyle = "#141c33";
    ctx.fillRect(catX - 60 * cs, catY - 90 * cs, 120 * cs, 90 * cs);
    poly(ctx, [[catX - 66 * cs, catY - 90 * cs], [catX, catY - 150 * cs], [catX + 66 * cs, catY - 90 * cs]], "#141c33");
    for (const tx of [-88, 88]) {
      ctx.fillRect(catX + tx * cs - 13 * cs, catY - 150 * cs, 26 * cs, 150 * cs);
      poly(ctx, [[catX + tx * cs - 17 * cs, catY - 150 * cs], [catX + tx * cs, catY - 205 * cs], [catX + tx * cs + 17 * cs, catY - 150 * cs]], "#141c33");
      ellipse(ctx, catX + tx * cs, catY - 212 * cs, 4 * cs, 4 * cs, "#ffd54f");
    }
    // stained glass glowing against the dusk
    const glassCols = ["#4fc3f7", "#ba68c8", "#ffd54f", "#81c784", "#f48fb1"];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = glassCols[i] as string;
      const gx = catX + (i - 2) * 24 * cs;
      ctx.beginPath();
      ctx.moveTo(gx - 7 * cs, catY - 18 * cs);
      ctx.lineTo(gx - 7 * cs, catY - 58 * cs);
      ctx.quadraticCurveTo(gx, catY - 76 * cs, gx + 7 * cs, catY - 58 * cs);
      ctx.lineTo(gx + 7 * cs, catY - 18 * cs);
      ctx.closePath();
      ctx.fill();
    }
    ellipse(ctx, catX, catY - 108 * cs, 13 * cs, 13 * cs, "#ffd54f");
    ellipse(ctx, catX, catY - 108 * cs, 9 * cs, 9 * cs, "#ba68c8");
  }

  // ----- road -----
  const position = p.dist;
  const baseSeg = segAt(position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = segAt(position + PLAYER_Z);
  const playerPct = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSeg.p1.y, playerSeg.p2.y, playerPct);
  const maxYStart = viewH;
  let maxY = maxYStart;
  let x = 0;
  let dx = -(baseSeg.curve * basePct);
  const proj = new Map<number, Proj>();
  const fogDensity = perf ? 0 : 4.2;

  const project = (
    worldX: number, worldY: number, worldZ: number,
    camX: number, camY: number, camZ: number,
  ) => {
    const dz = Math.max(1, worldZ - camZ);
    const scale = CAMERA_DEPTH / dz;
    return {
      scale,
      x: viewW / 2 + (scale * (worldX - camX) * viewW) / 2,
      y: horizon + (scale * (camY - worldY) * viewH) / 2,
      w: (scale * ROAD_WIDTH * viewW) / 2,
    };
  };

  const camY = CAMERA_HEIGHT + playerY;
  const camX = p.x * ROAD_WIDTH;
  const camZReal = position - PLAYER_Z; // camera behind the kart
  const lapBase = Math.floor(position / TRACK_LEN) * TRACK_LEN;

  interface Row {
    seg: Segment;
    p1: ReturnType<typeof project>;
    p2: ReturnType<typeof project>;
    fog: number;
    looped: boolean;
    clip: number;
  }
  const rows: Row[] = [];
  for (let n = 0; n < drawDist; n++) {
    const seg = TRACK[(baseSeg.index + n) % TRACK.length] as Segment;
    const looped = seg.index < baseSeg.index;
    const fog = perf ? 0 : Math.pow(n / drawDist, 2) * fogDensity / 5;
    const z1 = seg.p1.z + (looped ? TRACK_LEN : 0);
    const z2 = seg.p2.z + (looped ? TRACK_LEN : 0);
    const q1 = project(x, seg.p1.y, z1 + lapBase, camX, camY, camZReal);
    const q2 = project(x + dx, seg.p2.y, z2 + lapBase, camX, camY, camZReal);
    x += dx;
    dx += seg.curve;
    if (q1.y >= maxY || q2.y >= q1.y) {
      rows.push({ seg, p1: q1, p2: q2, fog, looped, clip: maxY });
      continue;
    }
    rows.push({ seg, p1: q1, p2: q2, fog, looped, clip: maxY });
    maxY = q1.y;
  }

  const quad = (
    x1: number, y1: number, x2: number, y2: number,
    x3: number, y3: number, x4: number, y4: number, col: string,
  ) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  };

  for (const row of rows) {
    const { seg, p1, p2 } = row;
    if (p1.y >= row.clip && seg.index !== baseSeg.index) {
      // still record projection for sprites/karts
      proj.set(seg.index, { x: p1.x, y: p1.y, w: p1.w, scale: p1.scale, clip: row.clip });
      continue;
    }
    const alt = Math.floor(seg.index / 3) % 2 === 0;
    const isStart = seg.index === 2;
    // ground
    ctx.fillStyle = perf ? "#e8f5e9" : alt ? "#2f7d4f" : "#2a7348";
    ctx.fillRect(0, p2.y, viewW, p1.y - p2.y + 1);
    if (!perf && !light && alt) {
      // flower speckles on the grass verge
      ctx.fillStyle = "rgba(255,241,168,0.5)";
      for (let i = 0; i < 3; i++) {
        const fx = hash(seg.index * 23 + i * 5) * viewW;
        if (Math.abs(fx - p1.x) > p1.w * 1.25)
          ctx.fillRect(fx, (p1.y + p2.y) / 2, 3, 3);
      }
    }
    const r1 = p1.w / 7, r2 = p2.w / 7;
    // rumble strips
    const rumble = isStart
      ? (seg.index % 2 ? "#263238" : "#ffffff")
      : alt ? "#e53935" : "#f5f5f5";
    quad(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, perf ? "#b0bec5" : rumble);
    quad(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, perf ? "#b0bec5" : rumble);
    // asphalt with a dusk sheen
    quad(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      perf ? (alt ? "#90a4ae" : "#78909c") : alt ? "#3d4457" : "#363e50");
    if (isStart && !perf) {
      // checkered start line across the road
      const cols = 8;
      for (let i = 0; i < cols; i++) {
        const fx1 = p1.x - p1.w + (2 * p1.w * i) / cols;
        const fx2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / cols;
        const gx1 = p2.x - p2.w + (2 * p2.w * i) / cols;
        const gx2 = p2.x - p2.w + (2 * p2.w * (i + 1)) / cols;
        quad(fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y,
          (i + seg.index) % 2 ? "#263238" : "#ffffff");
      }
    }
    // gold edge lines
    if (!perf) {
      const e1 = Math.max(1, p1.w * 0.012), e2 = Math.max(1, p2.w * 0.012);
      quad(p1.x - p1.w, p1.y, p1.x - p1.w + e1 * 2, p1.y, p2.x - p2.w + e2 * 2, p2.y, p2.x - p2.w, p2.y, "#c9a227");
      quad(p1.x + p1.w - e1 * 2, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2 * 2, p2.y, "#c9a227");
    }
    // lane dashes
    if (alt && !isStart) {
      const l1 = p1.w * 0.014, l2 = p2.w * 0.014;
      for (const laneX of [-1 / 3, 1 / 3]) {
        quad(
          p1.x + p1.w * laneX - l1, p1.y, p1.x + p1.w * laneX + l1, p1.y,
          p2.x + p2.w * laneX + l2, p2.y, p2.x + p2.w * laneX - l2, p2.y,
          perf ? "#ffffff" : "rgba(255,248,225,0.85)",
        );
      }
    }
    // dusk fog swallowing the far road
    if (row.fog > 0.02) {
      ctx.globalAlpha = Math.min(0.85, row.fog);
      ctx.fillStyle = "#8e5a72";
      ctx.fillRect(0, p2.y, viewW, p1.y - p2.y + 1);
      ctx.globalAlpha = 1;
    }
    proj.set(seg.index, { x: p1.x, y: p1.y, w: p1.w, scale: p1.scale, clip: row.clip });
  }

  // ----- scenery + CPU karts, far to near -----
  const cpuBySeg = new Map<number, CpuRacer[]>();
  for (const c of s.cpus) {
    const idx = segAt(c.dist).index;
    const arr = cpuBySeg.get(idx) ?? [];
    arr.push(c);
    cpuBySeg.set(idx, arr);
  }
  for (let n = drawDist - 1; n >= 0; n--) {
    const seg = TRACK[(baseSeg.index + n) % TRACK.length] as Segment;
    const pr = proj.get(seg.index);
    if (!pr) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, viewW, pr.clip);
    ctx.clip();
    if (seg.sprite && !(light && n % 2 === 1) && !(perf && seg.sprite.kind !== "lamp")) {
      const scale = pr.scale;
      const destW = (scale * (seg.sprite.kind === "pillar" ? 620 : 1500) * viewW) / 2;
      const destX = pr.x + (scale * seg.sprite.offset * ROAD_WIDTH * viewW) / 2;
      drawSprite(ctx, seg.sprite.kind, destX, pr.y, destW, perf, t, seg.index);
    }
    if (seg.chevron !== 0) {
      const scale = pr.scale;
      const bw = (scale * 900 * viewW) / 2;
      const bx = pr.x + (scale * -seg.chevron * 1.45 * ROAD_WIDTH * viewW) / 2;
      if (bw > 8) {
        ctx.fillStyle = "#263238";
        ctx.fillRect(bx - bw * 0.04, pr.y - bw * 0.62, bw * 0.08, bw * 0.62);
        ctx.fillStyle = "#ffb300";
        rr(ctx, bx - bw * 0.42, pr.y - bw * 1.06, bw * 0.84, bw * 0.5, bw * 0.06);
        ctx.fill();
        ctx.strokeStyle = "#263238";
        ctx.lineWidth = Math.max(2, bw * 0.07);
        ctx.lineCap = "round";
        for (let i = 0; i < 2; i++) {
          const cx0 = bx + seg.chevron * bw * (i * 0.24 - 0.2);
          ctx.beginPath();
          ctx.moveTo(cx0 - seg.chevron * bw * 0.12, pr.y - bw * 0.98);
          ctx.lineTo(cx0 + seg.chevron * bw * 0.12, pr.y - bw * 0.81);
          ctx.lineTo(cx0 - seg.chevron * bw * 0.12, pr.y - bw * 0.64);
          ctx.stroke();
        }
      }
    }
    // start gantry
    if (seg.index === 16) {
      const scale = pr.scale;
      const gw = pr.w * 1.28;
      const gh = Math.min(viewH * 0.34, (scale * 2600 * viewH) / 2);
      ctx.fillStyle = "#263238";
      ctx.fillRect(pr.x - gw, pr.y - gh, Math.max(3, gw * 0.05), gh);
      ctx.fillRect(pr.x + gw - Math.max(3, gw * 0.05), pr.y - gh, Math.max(3, gw * 0.05), gh);
      ctx.fillStyle = "#1d2b45";
      rr(ctx, pr.x - gw, pr.y - gh, gw * 2, gh * 0.3, 6);
      ctx.fill();
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = Math.max(1.5, gh * 0.02);
      rr(ctx, pr.x - gw, pr.y - gh, gw * 2, gh * 0.3, 6);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 ? "#263238" : "#ffffff";
        ctx.fillRect(pr.x - gw + (gw * 2 * i) / 16, pr.y - gh, (gw * 2) / 16, gh * 0.07);
        ctx.fillStyle = i % 2 ? "#ffffff" : "#263238";
        ctx.fillRect(pr.x - gw + (gw * 2 * i) / 16, pr.y - gh + gh * 0.23, (gw * 2) / 16, gh * 0.07);
      }
      if (gh > 40) {
        ctx.font = `900 ${Math.min(44, gh * 0.19)}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#f4ecd8";
        ctx.fillText("星屑グランプリ", pr.x, pr.y - gh + gh * 0.15);
      }
    }
    const cpusHere = cpuBySeg.get(seg.index);
    if (cpusHere) {
      for (const c of cpusHere) {
        // only draw CPUs ahead of the camera segment
        const ahead = ((c.dist - position) % TRACK_LEN + TRACK_LEN) % TRACK_LEN;
        if (ahead > drawDist * SEG_LEN) continue;
        const pct = (c.dist % SEG_LEN) / SEG_LEN;
        const next = proj.get((seg.index + 1) % TRACK.length);
        const scale = lerp(pr.scale, next?.scale ?? pr.scale, pct);
        const destX = lerp(pr.x, next?.x ?? pr.x, pct) +
          (scale * c.x * ROAD_WIDTH * viewW) / 2;
        const destY = lerp(pr.y, next?.y ?? pr.y, pct);
        const destW = (scale * 760 * viewW) / 2;
        if (destW < 6) continue;
        drawKart(ctx, s.looks[c.look] as RacerLook, destX, destY, destW,
          c.angle, Math.sign(c.angle), t + c.phase,
          {
            flat: perf,
            boost: c.boostT > 0 ? 1 : 0,
            wheelSpin: c.dist * 0.02,
            name: (s.looks[c.look] as RacerLook).name,
          });
        if (c.drifting && !perf && !light && Math.random() < 0.6)
          fxPool.push({
            x: destX + (Math.random() - 0.5) * destW * 0.7,
            y: destY - destW * 0.06,
            vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40,
            life: 0, maxLife: 0.55, size: destW * 0.16,
            color: "rgba(236,239,241,0.5)", kind: "smoke", rot: 0,
          });
      }
    }
    ctx.restore();
  }

  // ----- player kart -----
  const speedPct = p.speed / MAX_SPEED;
  const kartW = Math.min(viewW * 0.42, viewH * 0.52);
  const bounce = p.offroad && p.speed > 400
    ? Math.abs(Math.sin(t * 34)) * viewH * 0.012
    : Math.sin(t * 17) * viewH * 0.0022 * speedPct;
  const kartX = viewW / 2 + p.steerVis * viewW * 0.012 - p.angle * viewW * 0.02;
  const kartY = viewH * 0.985 - bounce;

  // drift smoke + tier sparks from the rear tyres
  if (!perf && s.phase !== "countdown") {
    if (p.drifting) {
      const tier = chargeTier(p.charge);
      for (const side of [-1, 1]) {
        fxPool.push({
          x: kartX + side * kartW * 0.42 - p.angle * kartW * 0.3,
          y: kartY - kartW * 0.05,
          vx: -p.driftDir * (60 + Math.random() * 90),
          vy: -40 - Math.random() * 70,
          life: 0, maxLife: 0.6, size: kartW * (0.1 + Math.random() * 0.09),
          color: "rgba(236,239,241,0.55)", kind: "smoke", rot: 0,
        });
        if (tier > 0 && Math.random() < 0.85)
          fxPool.push({
            x: kartX + side * kartW * 0.44 - p.angle * kartW * 0.3,
            y: kartY - kartW * 0.04,
            vx: -p.driftDir * (140 + Math.random() * 220),
            vy: -60 - Math.random() * 160,
            life: 0, maxLife: 0.38, size: 3 + Math.random() * 4,
            color: TIER_COLORS[tier] as string, kind: "spark", rot: 0,
          });
      }
    }
    if (p.offroad && p.speed > 900 && Math.random() < 0.8)
      fxPool.push({
        x: kartX + (Math.random() - 0.5) * kartW * 0.8,
        y: kartY - 4,
        vx: (Math.random() - 0.5) * 120, vy: -70 - Math.random() * 90,
        life: 0, maxLife: 0.5, size: kartW * 0.07,
        color: "rgba(165,214,167,0.6)", kind: "dust", rot: 0,
      });
    if (s.phase === "finished" && Math.random() < 0.5)
      fxPool.push({
        x: Math.random() * viewW, y: -10,
        vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 120,
        life: 0, maxLife: 2.4, size: 5 + Math.random() * 6,
        color: ["#ffd54f", "#f48fb1", "#81d4fa", "#a5d6a7", "#ba68c8"][Math.floor(Math.random() * 5)] as string,
        kind: "confetti", rot: Math.random() * Math.PI,
      });
  }
  // update + draw particles under the player kart
  for (let i = fxPool.length - 1; i >= 0; i--) {
    const f = fxPool[i] as Fx;
    f.life += dt;
    if (f.life >= f.maxLife) {
      fxPool.splice(i, 1);
      continue;
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.kind === "spark") f.vy += 520 * dt;
    if (f.kind === "confetti") f.rot += dt * 6;
    const a = 1 - f.life / f.maxLife;
    ctx.save();
    ctx.globalAlpha = a;
    if (f.kind === "confetti") {
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = f.color;
      ctx.fillRect(-f.size / 2, -f.size / 4, f.size, f.size / 2);
    } else if (f.kind === "spark") {
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const grow = f.size * (0.7 + (f.life / f.maxLife) * 1.1);
      ellipse(ctx, f.x, f.y, grow, grow * 0.72, f.color);
    }
    ctx.restore();
  }
  if (fxPool.length > 420) fxPool.splice(0, fxPool.length - 420);

  drawKart(ctx, s.looks[0] as RacerLook, kartX, kartY, kartW,
    p.angle, p.steerVis, t,
    {
      flat: perf,
      boost: p.boostT > 0 ? p.boostTier : 0,
      wheelSpin: p.dist * 0.02,
    });

  // boost speed lines + vignette (pretty / normal)
  if (!perf && !light && p.boostT > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) {
      const a = hash(i * 31 + Math.floor(t * 9)) * Math.PI * 2;
      const r0 = viewH * (0.34 + hash(i * 7) * 0.2);
      const cx0 = viewW / 2 + Math.cos(a) * r0 * 1.5;
      const cy0 = viewH * 0.52 + Math.sin(a) * r0;
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(cx0 + Math.cos(a) * viewH * 0.09, cy0 + Math.sin(a) * viewH * 0.09);
      ctx.stroke();
    }
  }
  if (pretty) {
    const vg = ctx.createRadialGradient(
      viewW / 2, viewH / 2, viewH * 0.42,
      viewW / 2, viewH / 2, viewH * 0.95,
    );
    vg.addColorStop(0, "rgba(10,10,30,0)");
    vg.addColorStop(1, "rgba(10,10,30,0.34)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  drawHud(ctx, viewW, viewH, s, perf, t);
}

const fmtRaceTime = (sec: number) => {
  const m = Math.floor(sec / 60);
  const ss = sec - m * 60;
  return `${m}:${ss.toFixed(2).padStart(5, "0")}`;
};

function drawHud(
  ctx: CanvasRenderingContext2D,
  viewW: number, viewH: number,
  s: RaceState, perf: boolean, t: number,
) {
  const p = s.player;
  const ink = perf ? "#10222e" : "#ffffff";
  const panel = perf ? "rgba(255,255,255,0.88)" : "rgba(13,18,38,0.62)";
  ctx.save();
  ctx.textBaseline = "middle";

  // place, big at the top left
  const place = s.phase === "finished" ? s.finishPlace : playerPlace(s);
  ctx.fillStyle = panel;
  rr(ctx, 14, 12, 148, 74, 14);
  ctx.fill();
  if (!perf) {
    ctx.strokeStyle = "rgba(201,162,39,0.8)";
    ctx.lineWidth = 2;
    rr(ctx, 14, 12, 148, 74, 14);
    ctx.stroke();
  }
  ctx.textAlign = "left";
  ctx.fillStyle = place === 1 ? "#ffd54f" : ink;
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText(`${place}位`, 28, 50);
  ctx.font = `900 17px ${FONT}`;
  ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.75)";
  ctx.fillText("/ 8人", 108, 58);

  // lap + time under it
  ctx.fillStyle = panel;
  rr(ctx, 14, 94, 196, 58, 12);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = `900 24px ${FONT}`;
  const lapShown = Math.min(s.lap, RACE_LAPS);
  ctx.fillText(`${lapShown} / ${RACE_LAPS} 周`, 28, 116);
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.88)";
  ctx.fillText(fmtRaceTime(s.time), 28, 140);
  const bestLap = s.lapTimes.length ? Math.min(...s.lapTimes) : null;
  if (bestLap !== null) {
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText(`ベスト ${fmtRaceTime(bestLap)}`, 112, 140);
  }

  // progress bar with every racer as a dot
  const barW = Math.min(viewW * 0.44, 460, viewW - 196);
  const barX = Math.max(176, (viewW - barW) / 2);
  ctx.fillStyle = panel;
  rr(ctx, barX - 10, 12, barW + 20, 40, 12);
  ctx.fill();
  ctx.fillStyle = perf ? "#cfd8dc" : "rgba(255,255,255,0.28)";
  rr(ctx, barX, 28, barW, 8, 4);
  ctx.fill();
  for (let lapMark = 1; lapMark < RACE_LAPS; lapMark++) {
    ctx.fillStyle = perf ? "#78909c" : "#ffd54f";
    ctx.fillRect(barX + (barW * lapMark) / RACE_LAPS - 1, 24, 2, 16);
  }
  const total = TRACK_LEN * RACE_LAPS;
  const dot = (dist: number, col: string, big: boolean) => {
    const dx = barX + clamp(dist / total, 0, 1) * barW;
    ellipse(ctx, dx, 32, big ? 8 : 5.5, big ? 8 : 5.5, col);
    if (big) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(dx, 32, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  };
  for (const c of s.cpus) dot(c.dist, (s.looks[c.look] as RacerLook).kart, false);
  dot(p.dist, (s.looks[0] as RacerLook).kart, true);

  // standings list at the right (roomy screens only)
  if (viewW > 640) {
    const rows = standings(s);
    ctx.fillStyle = panel;
    rr(ctx, viewW - 224, 12, 210, 30 + rows.length * 27, 12);
    ctx.fill();
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.7)";
    ctx.fillText("順位", viewW - 210, 30);
    rows.forEach((r, i) => {
      const look = s.looks[r.look] as RacerLook;
      const y = 56 + i * 27;
      ellipse(ctx, viewW - 200, y, 7, 7, look.kart);
      ctx.font = `${r.isPlayer ? "900" : "800"} 18px ${FONT}`;
      ctx.fillStyle = r.isPlayer ? "#ffd54f" : ink;
      ctx.fillText(`${i + 1}. ${look.name.slice(0, 8)}${r.isPlayer ? "（あなた）" : ""}`, viewW - 186, y);
    });
  }

  // speed, bottom right above the touch buttons
  ctx.textAlign = "right";
  ctx.fillStyle = panel;
  rr(ctx, viewW - 168, viewH - 206, 154, 62, 14);
  ctx.fill();
  ctx.fillStyle = p.boostT > 0 ? "#ffa726" : ink;
  ctx.font = `900 38px ${FONT}`;
  ctx.fillText(`${Math.round((p.speed / MAX_SPEED) * 180)}`, viewW - 66, viewH - 174);
  ctx.font = `900 16px ${FONT}`;
  ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.75)";
  ctx.fillText("km/h", viewW - 24, viewH - 164);

  // drift charge bar, bottom centre — the gauge the
  // whole race is played around
  if (s.phase === "racing") {
    const bw = Math.min(viewW * 0.4, 380);
    const bx = (viewW - bw) / 2;
    const by = viewH - 64;
    const tier = chargeTier(p.charge);
    ctx.fillStyle = panel;
    rr(ctx, bx - 12, by - 30, bw + 24, 58, 14);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = `900 17px ${FONT}`;
    ctx.fillStyle = p.boostT > 0 ? "#ffa726"
      : p.drifting ? (tier > 0 ? (TIER_COLORS[tier] as string) : ink)
      : perf ? "#455a64" : "rgba(255,255,255,0.8)";
    ctx.fillText(
      p.boostT > 0 ? "ブースト！"
        : p.drifting ? (tier >= 3 ? "紫まで溜まった！離してブースト"
          : tier === 2 ? "橙！もっと溜めるか離すか"
          : tier === 1 ? "青！離せばブースト"
          : "ドリフト中…溜めてる")
        : "カーブでドリフト（Shift／ボタン）→ 離してブースト",
      viewW / 2, by - 13,
    );
    ctx.fillStyle = perf ? "#cfd8dc" : "rgba(255,255,255,0.25)";
    rr(ctx, bx, by + 2, bw, 14, 7);
    ctx.fill();
    if (p.charge > 0) {
      ctx.fillStyle = tier > 0 ? (TIER_COLORS[tier] as string) : "#90caf9";
      rr(ctx, bx, by + 2, (bw * p.charge) / 3, 14, 7);
      ctx.fill();
    }
    for (const th of [0.65, 1.4, 2.2]) {
      ctx.fillStyle = perf ? "#37474f" : "#ffffff";
      ctx.fillRect(bx + (bw * th) / 3 - 1, by, 2, 18);
    }
  }

  // countdown / banners
  ctx.textAlign = "center";
  if (s.phase === "countdown") {
    const n = Math.ceil(s.countT - 0.6);
    ctx.font = `900 ${Math.min(120, viewH * 0.2)}px ${FONT}`;
    ctx.fillStyle = perf ? "#10222e" : "#ffd54f";
    if (!perf) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 5;
    }
    ctx.fillText(n > 0 ? String(n) : "GO!", viewW / 2, viewH * 0.3);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = "rgba(13,18,38,0.62)";
    rr(ctx, viewW / 2 - Math.min(330, viewW * 0.46), viewH * 0.3 + Math.min(120, viewH * 0.2) * 0.52,
      Math.min(660, viewW * 0.92), 74, 16);
    ctx.fill();
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = ink;
    ctx.fillText("星屑グランプリ ・ 8人対戦 ・ 3周", viewW / 2, viewH * 0.3 + Math.min(120, viewH * 0.2) * 0.75);
    ctx.font = `800 ${viewW < 560 ? 15 : 18}px ${FONT}`;
    ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.9)";
    ctx.fillText(viewW < 560
      ? "◀▶ ハンドル ・ ドリフトを溜めて離すとブースト"
      : "←→ ハンドル ・ Shift ドリフト（溜めて離すとブースト）・ ↓ ブレーキ",
      viewW / 2, viewH * 0.3 + Math.min(120, viewH * 0.2) * 0.75 + 34);
  } else if (s.time < 1.1 && s.phase === "racing") {
    ctx.font = `900 ${Math.min(110, viewH * 0.18)}px ${FONT}`;
    ctx.fillStyle = perf ? "#10222e" : "#a5d6a7";
    if (!perf) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 5;
    }
    ctx.fillText("GO!", viewW / 2, viewH * 0.36);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  } else if (s.phase === "racing" && s.time - s.finalLapAt < 2.2 && s.lap === RACE_LAPS) {
    ctx.font = `900 ${Math.min(64, viewH * 0.1)}px ${FONT}`;
    ctx.fillStyle = perf ? "#10222e" : "#ffd54f";
    if (!perf) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
    }
    ctx.fillText("最終周！", viewW / 2, viewH * 0.3);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }
  void t;
  ctx.restore();
}
