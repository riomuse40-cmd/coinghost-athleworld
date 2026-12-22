// 星屑卓球 match core: pure simulation, no rendering.
// The table is x in [-1,1] (width), y in [-1,1] (depth,
// player end -1, opponent end +1), z height above the
// table. The ball arcs under gravity, bounces on each
// side, and carries topspin / backspin (Magnus lift or
// dip plus a bounce kick or check) and side spin (curve
// in flight, kick off the bounce). A shot must bounce on
// the receiver's side before it can be played; a ball
// flying long without bouncing is the receiver's point,
// so letting an out ball go is part of the reading game.
// Serves bounce on the server's side first, then the
// receiver's; a serve clipping the net and landing is a
// let. First to 7, win by 2, cap 9, serve changes every
// two points (every point at deuce). The opponent reads
// the player's favourite course and shades their guard,
// aims away from the player's racket or into the side
// the player keeps missing, and punishes high balls by
// habit. Every constant comes from play.ts opponent and
// upgrade definitions; the UI and the win-rate harness
// drive this same code.
import {
pongDriveMul, pongErr, pongFootMul, pongPace, pongReachBonus,
pongAim, pongReact, pongRead, pongShotErr, pongSpeed, pongSpinMul, pongWeak,
type PongOpponentDef,
} from "./play";

export type PongShot = "drive" | "cut" | "smash" | "block";
export type PongWho = "me" | "cpu";

export interface PongInput {
  racketTargetX: number;
  swing?: { shot: PongShot; course: -1 | 0 | 1 };
}
export interface PongEvent {
  kind: "hit" | "bounce" | "net" | "point" | "whiff" | "serve" | "let";
  who?: PongWho;
  text?: string;
  shot?: PongShot;
}

const G = 4.6;
const NET_H = 0.17;
const FLOOR_Z = -0.55;

export interface PongBall {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  spinTop: number; // + topspin, - backspin
  spinSide: number; // world-x curve sign
  lastHitter: PongWho;
  bouncesMe: number;
  bouncesCpu: number;
  serveStage: number; // 0 rally, 1 serve before own bounce, 2 after
  shot: PongShot;
}

export interface PongState {
  opp: PongOpponentDef;
  rng: () => number;
  phase: "serveMe" | "serveCpu" | "rally" | "point" | "done";
  phaseT: number;
  time: number;
  me: number;
  cpu: number;
  server: PongWho;
  servesLeft: number;
  lets: number;
  ball: PongBall;
  racketX: number;
  oppX: number;
  oppTargetX: number;
  oppReactAt: number;
  errSeed: number;
  habit: number; // player's favourite course, -1..1
  missSide: number; // side the player keeps missing, -1..1
  topStreak: number; // consecutive player topspin shots
  rally: number;
  bestRally: number;
  smashWinners: number;
  swingCooldown: number;
  oppSwingAt: number;
  winner: PongWho | "";
  pointText: string;
  pointWho: PongWho | "";
  spinLabel: string;
  spinLabelAt: number;
  landing: { x: number; y: number; t: number } | null;
  // derived match parameters
  reach: number;
  racketSpeed: number;
  driveMul: number;
  spinMul: number;
  readSec: number;
  oppSpeed: number;
  oppErr: number;
  oppShotErr: number;
  oppReact: number;
  oppRead: number;
  oppWeak: number;
  oppPace: number;
  oppAim: number;
}

export function pongRng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

export function createPongMatch(
  opp: PongOpponentDef,
  opts: {
    power: number;
    upgrades: Record<string, number>;
    rematchLv: number;
    readSec: number;
    seed?: number;
  },
): PongState {
  const up = opts.upgrades;
  const s: PongState = {
    opp,
    rng: pongRng(opts.seed ?? ((Math.random() * 1e9) | 0)),
    phase: "serveMe",
    phaseT: 0,
    time: 0,
    me: 0,
    cpu: 0,
    server: "me",
    servesLeft: 2,
    lets: 0,
    ball: freshBall("me"),
    racketX: 0,
    oppX: 0,
    oppTargetX: 0,
    oppReactAt: 0,
    errSeed: 0,
    habit: 0,
    missSide: 0,
    topStreak: 0,
    rally: 0,
    bestRally: 0,
    smashWinners: 0,
    swingCooldown: 0,
    oppSwingAt: -9,
    winner: "",
    pointText: "",
    pointWho: "",
    spinLabel: "",
    spinLabelAt: -9,
    landing: null,
    reach: 0.34 + Math.min(11, opts.power) * 0.004 +
      pongReachBonus(up["reach"] ?? 0) / 100,
    racketSpeed: 2.35 * pongFootMul(up["foot"] ?? 0),
    driveMul: pongDriveMul(up["drive"] ?? 0),
    spinMul: pongSpinMul(up["spin"] ?? 0),
    readSec: opts.readSec,
    oppSpeed: pongSpeed(opp.speed, opts.rematchLv) *
      (1 - Math.min(11, opts.power) * 0.007),
    oppErr: pongErr(opp.err, opts.rematchLv),
    oppShotErr: pongShotErr(opp.shotErr, opts.rematchLv),
    oppReact: pongReact(opp.react, opts.rematchLv),
    oppRead: pongRead(opp.read, opts.rematchLv),
    oppWeak: pongWeak(opp.weakAmt, opts.rematchLv),
    oppPace: pongPace(opp.pace, opts.rematchLv),
    oppAim: pongAim(opp.aim, opts.rematchLv),
  };
  return s;
}

function freshBall(server: PongWho): PongBall {
  const dir = server === "me" ? -1 : 1;
  return {
    x: 0, y: dir * 1.12, z: 0.34,
    vx: 0, vy: 0, vz: 0,
    spinTop: 0, spinSide: 0,
    lastHitter: server,
    bouncesMe: 0, bouncesCpu: 0,
    serveStage: 1,
    shot: "block",
  };
}

function gauss(rng: () => number): number {
  return (rng() + rng() + rng()) / 1.5 - 1;
}

// Launch the ball from its current spot so it lands on
// (tx, ty) after T seconds under gravity plus Magnus.
// If the arc would clip the net, the launch is raised
// just enough to clear, which lands the ball long: the
// physical price of hitting low and flat.
function launch(
  s: PongState, tx: number, ty: number, T: number,
  spinTop: number, spinSide: number,
): void {
  const b = s.ball;
  // A hard flat shot from low and far cannot clear the
  // net and still land: the flight stretches into an arc
  // instead (slower, higher, punishable), which is the
  // physical price of hitting from a bad spot.
  let flightT = T;
  for (let i = 0; i < 7; i++) {
    b.vx = (tx - b.x) / flightT;
    b.vy = (ty - b.y) / flightT;
    const gEff = G + spinTop * 1.05 * (Math.abs(b.vy) / 2.5);
    b.vz = (0 - b.z + 0.5 * gEff * flightT * flightT) / flightT;
    if (!((b.y < 0 && ty > 0) || (b.y > 0 && ty < 0))) break;
    const tNet = Math.abs(b.y) / Math.max(0.01, Math.abs(b.vy));
    const zNet = b.z + b.vz * tNet - 0.5 * gEff * tNet * tNet;
    if (zNet >= NET_H + 0.02) break;
    flightT *= 1.1;
  }
  b.spinTop = spinTop;
  b.spinSide = spinSide;
}

// Serve launch: bounce on the server's side, then land
// on the receiver's side. vy is solved by iteration so
// the post-bounce flight reaches the landing spot.
function launchServe(
  s: PongState, tx: number, landY: number,
  spinTop: number, spinSide: number, pace: number,
): void {
  const b = s.ball;
  const dir = b.y < 0 ? 1 : -1;
  const bounceY = -dir * 0.52;
  const T1 = 0.34 * pace;
  let vy = dir * 2.0;
  for (let i = 0; i < 4; i++) {
    const gEff = G + spinTop * 1.05 * (Math.abs(vy) / 2.5);
    const vz = (0 - b.z + 0.5 * gEff * T1 * T1) / T1;
    const vzLand = vz - gEff * T1;
    const vzUp = -vzLand * (0.82 + 0.06 * Math.max(0, spinTop));
    const t2 = (2 * vzUp) / Math.max(1, gEff);
    const vyAfter = vy * (1 + 0.16 * spinTop);
    const reachY = bounceY + vyAfter * t2;
    const actual = reachY - bounceY;
    if (Math.abs(actual) > 0.05)
      vy *= clamp((landY - bounceY) / actual, 0.7, 1.4);
    if (i === 3) {
      b.vy = vy;
      b.vx = (tx - b.x) / (T1 + t2);
      b.vz = vz;
    }
  }
  b.spinTop = spinTop;
  b.spinSide = spinSide;
  b.serveStage = 1;
}

// Clone-integrate the ball to predict where it crosses a
// depth line or bounces; used for opponent feet and the
// 読み landing marker.
function predict(
  b: PongBall, untilY: number,
): { x: number; y: number; t: number; bounce: boolean } {
  let { x, y, z, vx, vy, vz } = b;
  let spinTop = b.spinTop;
  const dt = 1 / 120;
  for (let i = 0; i < 240; i++) {
    const az = -G - spinTop * 1.05 * (Math.abs(vy) / 2.5);
    const ax = b.spinSide * 0.85 * (Math.abs(vy) / 2.5);
    vx += ax * dt; vz += az * dt;
    x += vx * dt; y += vy * dt; z += vz * dt;
    if (z <= 0 && vz < 0) {
      if (Math.abs(x) <= 1 && Math.abs(y) <= 1) {
        return { x, y, t: (i + 1) * dt, bounce: true };
      }
      return { x, y, t: (i + 1) * dt, bounce: false };
    }
    if ((vy > 0 && y >= untilY) || (vy < 0 && y <= untilY))
      return { x, y, t: (i + 1) * dt, bounce: false };
  }
  return { x, y, t: 2, bounce: false };
}

function spinName(spinTop: number, spinSide: number): string {
  if (Math.abs(spinSide) > 0.45) return "横回転！";
  if (spinTop < -0.65) return "下回転！";
  if (spinTop > 0.85) return "上回転！";
  return "";
}

function endPoint(
  s: PongState, who: PongWho, text: string, events: PongEvent[],
): void {
  if (s.phase === "point" || s.phase === "done") return;
  if (who === "me") s.me += 1; else s.cpu += 1;
  s.pointWho = who;
  s.pointText = text;
  s.phase = "point";
  s.phaseT = 0;
  s.bestRally = Math.max(s.bestRally, s.rally);
  if (who === "me" && s.ball.lastHitter === "me" &&
    s.ball.shot === "smash")
    s.smashWinners += 1;
  if (who === "cpu" && s.ball.lastHitter === "cpu")
    s.missSide = s.missSide * 0.7 + Math.sign(s.ball.x || 1) * 0.3;
  events.push({ kind: "point", who, text });
}

function matchWinner(s: PongState): PongWho | "" {
  const { me, cpu } = s;
  if ((me >= 7 && me - cpu >= 2) || me >= 9) return "me";
  if ((cpu >= 7 && cpu - me >= 2) || cpu >= 9) return "cpu";
  if (s.time >= 150 && me !== cpu) return me > cpu ? "me" : "cpu";
  return "";
}

function nextServe(s: PongState): void {
  s.servesLeft -= 1;
  if (s.servesLeft <= 0) {
    s.server = s.server === "me" ? "cpu" : "me";
    s.servesLeft = s.me >= 6 && s.cpu >= 6 ? 1 : 2;
  }
  s.lets = 0;
  s.rally = 0;
  s.ball = freshBall(s.server);
  s.phase = s.server === "me" ? "serveMe" : "serveCpu";
  s.phaseT = 0;
  s.spinLabel = "";
}

function playerServe(
  s: PongState, shot: PongShot, course: -1 | 0 | 1,
  events: PongEvent[],
): void {
  const b = s.ball;
  // toss quality: peak of the toss is the sweet spot
  const q = clamp(1 - Math.abs(s.phaseT - 0.45) / 0.45, 0, 1);
  const spinTop = (shot === "cut" ? -1.15 : shot === "drive" ? 1.0 :
    shot === "smash" ? 0.8 : 0.15) * s.spinMul;
  const tx = course * 0.62 + gauss(s.rng) * (0.34 - q * 0.26);
  const landY = 0.58 + gauss(s.rng) * (0.3 - q * 0.22);
  b.x = s.racketX * 0.7;
  b.y = -1.12;
  b.z = 0.3 + 0.32 * Math.sin(Math.PI * clamp(s.phaseT / 0.9, 0, 1));
  b.lastHitter = "me";
  b.shot = shot;
  b.bouncesMe = 0; b.bouncesCpu = 0;
  launchServe(s, tx, landY, spinTop, course * 0.22,
    shot === "smash" ? 0.82 : shot === "cut" ? 1.12 : 1);
  s.phase = "rally";
  s.phaseT = 0;
  s.errSeed = gauss(s.rng);
  s.oppReactAt = s.time + s.oppReact;
  s.habit = s.habit * 0.78 + course * 0.22;
  events.push({ kind: "serve", who: "me", shot });
}

function cpuServe(s: PongState, events: PongEvent[]): void {
  const b = s.ball;
  const opp = s.opp;
  const course = s.rng() < 0.55
    ? (s.racketX <= 0 ? 1 : -1) : (s.rng() < 0.5 ? -1 : 1);
  const back = opp.chop > 0.4 || s.rng() < 0.45;
  const spinTop = (back ? -1 : 0.85) * opp.serveSpin;
  const spinSide = opp.sideSpin > 0.4
    ? (s.rng() < 0.5 ? -1 : 1) * opp.sideSpin : course * 0.15;
  b.x = s.oppX * 0.7;
  b.y = 1.12;
  b.z = 0.55;
  b.lastHitter = "cpu";
  b.shot = back ? "cut" : "drive";
  b.bouncesMe = 0; b.bouncesCpu = 0;
  launchServe(s, course * (0.45 + s.rng() * 0.3) +
    gauss(s.rng) * s.oppShotErr * 0.6,
    -(0.5 + s.rng() * 0.3), spinTop, spinSide,
    1.06 - opp.tier * 0.02);
  s.phase = "rally";
  s.phaseT = 0;
  s.spinLabel = spinName(spinTop, spinSide);
  s.spinLabelAt = s.time;
  events.push({ kind: "serve", who: "cpu", shot: b.shot, text: s.spinLabel });
}

function playerHit(
  s: PongState, shot: PongShot, course: -1 | 0 | 1,
  events: PongEvent[],
): void {
  const b = s.ball;
  const dx = Math.abs(b.x - s.racketX);
  const q = clamp(
    1 - Math.abs(b.y + 1.02) / 0.5 * 0.75 -
      Math.max(0, b.z - 0.4) * 0.8 - dx / s.reach * 0.45,
    0.05, 1,
  );
  const inSpeed = Math.hypot(b.vx, b.vy);
  const inSpin = b.spinTop;
  const diff = clamp((inSpeed - 2.2) / 2.2, 0, 1) +
    Math.abs(inSpin) * 0.16;
  const base = shot === "drive" ? 0.145 : shot === "cut" ? 0.12 :
    shot === "smash" ? 0.20 : 0.09;
  // rally pressure: long exchanges force errors both ways
  let sigma = base + (1 - q) * 0.55 + diff * 0.16 +
    s.rally * 0.034;
  if (shot === "smash" && b.z < 0.34) sigma += (0.34 - b.z) * 0.9;
  const tx = (course === 0
    ? Math.sign(-s.oppX || 1) * 0.35 : course * 0.66) +
    gauss(s.rng) * sigma;
  let ty = (shot === "drive" ? 0.78 : shot === "cut" ? 0.52 :
    shot === "smash" ? 0.82 : 0.62) + gauss(s.rng) * sigma * 0.8;
  if (shot === "block" && inSpin > 0.7)
    ty += (inSpin - 0.7) * 0.25 * (1.3 - q);
  const dist = Math.hypot(tx - b.x, ty - b.y);
  let T = (shot === "drive" ? 0.58 * s.driveMul :
    shot === "cut" ? 0.80 :
    shot === "smash" ? 0.38 * s.driveMul :
    Math.max(0.5, 0.68 - inSpeed * 0.05)) *
    (0.85 + 0.15 * dist / 2);
  const spinTop = (shot === "drive" ? 1.05 : shot === "cut" ? -1.15 :
    shot === "smash" ? 0.45 : 0.15) * s.spinMul;
  const spinSide = shot === "drive" ? course * 0.25 : 0;
  b.lastHitter = "me";
  b.shot = shot;
  b.bouncesMe = 0; b.bouncesCpu = 0;
  b.serveStage = 0;
  launch(s, tx, ty, T, spinTop, spinSide);
  // driving into heavy backspin with poor timing dumps
  // the ball into the net
  if (shot === "drive" && inSpin < -0.6 && q < 0.75)
    b.vz *= 1 - (0.75 - q) * 0.38 * Math.abs(inSpin);
  s.rally += 1;
  s.bestRally = Math.max(s.bestRally, s.rally);
  s.topStreak = spinTop > 0.6 ? s.topStreak + 1 : 0;
  s.habit = s.habit * 0.78 + course * 0.22;
  s.errSeed = gauss(s.rng);
  s.oppReactAt = s.time + s.oppReact;
  s.spinLabel = "";
  events.push({ kind: "hit", who: "me", shot });
}

function cpuHit(s: PongState, events: PongEvent[]): void {
  const b = s.ball;
  const opp = s.opp;
  const dx = Math.abs(b.x - s.oppX);
  const q = clamp(1 - dx / opp.reach * 0.55 -
    Math.max(0, b.z - 0.45) * 0.5 -
    Math.max(0, Math.abs(b.y - opp.depth) - 0.25) * 0.4, 0.05, 1);
  const inSpeed = Math.hypot(b.vx, b.vy);
  const diff = clamp((inSpeed - 2.4) / 2.4, 0, 1) +
    Math.abs(b.spinTop) * 0.14;
  // weakness reading: the player's spin and course choice
  let weakBonus = 0;
  if (opp.weak === "back" && b.spinTop < -0.6)
    weakBonus = s.oppWeak * Math.abs(b.spinTop);
  if (opp.weak === "top" && b.spinTop > 0.6)
    weakBonus = s.oppWeak * (0.6 + 0.25 * Math.min(3, s.topStreak));
  if (opp.weak === "wide" && Math.abs(b.x) > 0.55)
    weakBonus = s.oppWeak * (Math.abs(b.x) - 0.4);
  let shot: PongShot = "block";
  const roll = s.rng();
  if (b.z > 0.36 && roll < opp.smash) shot = "smash";
  else if (roll < opp.chop) shot = "cut";
  else if (roll < opp.chop + opp.drive) shot = "drive";
  const sigma = s.oppShotErr * (1 + weakBonus) +
    diff * 0.16 + (1 - q) * 0.26 + s.rally * 0.034;
  // aim away from the player's racket, or into the side
  // the player keeps missing
  const aimRoll = s.rng();
  const txBase = aimRoll < 0.6
    ? Math.sign(-s.racketX || 1) * (s.oppAim + s.rng() * 0.2)
    : aimRoll < 0.85
      ? Math.sign(s.missSide || (s.rng() < 0.5 ? -1 : 1)) * 0.65
      : gauss(s.rng) * 0.3;
  // the wide aim never targets past the table edge:
  // at high rematch stages the aim growth used to push
  // returns off the table and hand points back
  const tx = clamp(txBase, -0.8, 0.8) + gauss(s.rng) * sigma;
  const ty = -(shot === "drive" ? 0.76 : shot === "cut" ? 0.55 :
    shot === "smash" ? 0.8 : 0.62) + gauss(s.rng) * sigma * 0.8;
  const dist = Math.hypot(tx - b.x, ty - b.y);
  const T = (shot === "drive" ? 0.55 : shot === "cut" ? 0.82 :
    shot === "smash" ? 0.36 : 0.60) * s.oppPace *
    Math.max(0.84, 1 - s.rally * 0.008) *
    (0.85 + 0.15 * dist / 2);
  const spinTop = (shot === "drive" ? 1.0 : shot === "cut" ? -1.15 :
    shot === "smash" ? 0.45 : 0.15) * opp.spin;
  const spinSide = opp.sideSpin > 0.3 && shot !== "block"
    ? Math.sign(tx - b.x || 1) * opp.sideSpin : 0;
  b.lastHitter = "cpu";
  b.shot = shot;
  b.bouncesMe = 0; b.bouncesCpu = 0;
  b.serveStage = 0;
  launch(s, tx, ty, T, spinTop, spinSide);
  if (shot === "drive" && q < 0.7 && weakBonus > 0.25)
    b.vz *= 1 - (0.7 - q) * 0.35;
  s.rally += 1;
  s.bestRally = Math.max(s.bestRally, s.rally);
  s.oppSwingAt = s.time;
  s.spinLabel = shot === "smash" ? "スマッシュ！" :
    spinName(spinTop, spinSide);
  s.spinLabelAt = s.time;
  events.push({ kind: "hit", who: "cpu", shot, text: s.spinLabel });
}

export function stepPong(
  s: PongState, dt: number, input: PongInput,
): PongEvent[] {
  const events: PongEvent[] = [];
  if (s.phase === "done") return events;
  s.time += dt;
  s.phaseT += dt;
  s.swingCooldown = Math.max(0, s.swingCooldown - dt);
  const b = s.ball;

  // player racket chases the pointer target at foot speed
  const target = clamp(input.racketTargetX, -1.25, 1.25);
  const move = clamp(target - s.racketX,
    -s.racketSpeed * dt, s.racketSpeed * dt);
  s.racketX += move;

  if (s.phase === "point") {
    // ball keeps falling for the eye
    b.vz -= G * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z < FLOOR_Z) { b.z = FLOOR_Z; b.vz = 0; }
    if (s.phaseT >= 1.05) {
      const w = matchWinner(s);
      if (w) {
        s.winner = w;
        s.phase = "done";
        s.phaseT = 0;
      } else nextServe(s);
    }
    return events;
  }

  if (s.phase === "serveMe") {
    b.x = s.racketX * 0.7;
    b.y = -1.12;
    b.z = 0.3 + 0.32 * Math.sin(
      Math.PI * clamp(s.phaseT / 0.9, 0, 1));
    if (input.swing && s.swingCooldown <= 0)
      playerServe(s, input.swing.shot, input.swing.course, events);
    else if (s.phaseT > 4.5) {
      endPoint(s, "cpu", "サーブの時間切れ", events);
    }
    return events;
  }
  if (s.phase === "serveCpu") {
    b.x = s.oppX * 0.7;
    b.y = 1.12;
    b.z = 0.42 + 0.13 * Math.sin(Math.PI * clamp(s.phaseT / 0.8, 0, 1));
    if (s.phaseT >= 0.85) cpuServe(s, events);
    return events;
  }

  // rally: player swing
  if (input.swing && s.swingCooldown <= 0) {
    const hittable = b.vy < 0.4 && b.bouncesMe >= 1 &&
      b.y >= -1.75 && b.y <= -0.3 && b.z <= 0.72 &&
      Math.abs(b.x - s.racketX) <= s.reach;
    if (hittable) {
      playerHit(s, input.swing.shot, input.swing.course, events);
    } else {
      s.swingCooldown = 0.3;
      events.push({ kind: "whiff", who: "me" });
    }
  }

  // opponent feet: read the landing, shade to the habit
  const incoming = b.vy > 0 && b.lastHitter === "me";
  if (incoming && s.time >= s.oppReactAt) {
    const pred = predict(b, 0.98);
    const shade = s.habit * s.oppRead * 0.22;
    s.oppTargetX = clamp(pred.x + s.errSeed * s.oppErr + shade,
      -1.25, 1.25);
  } else if (!incoming) {
    s.oppTargetX = clamp(s.habit * s.oppRead * 0.12, -0.6, 0.6);
  }
  if (s.time >= s.oppReactAt || !incoming) {
    const om = clamp(s.oppTargetX - s.oppX,
      -s.oppSpeed * dt, s.oppSpeed * dt);
    s.oppX += om;
  }

  // opponent swing: only after the bounce on their side,
  // inside their reach; a ball predicted long is left
  if (b.vy > -0.4 && b.lastHitter === "me" && b.bouncesCpu >= 1 &&
    b.y >= 0.3 && b.y <= 1.75 && b.z <= 0.72 &&
    Math.abs(b.x - s.oppX) <= s.opp.reach &&
    s.time - s.oppSwingAt > 0.25) {
    cpuHit(s, events);
  }

  // ball flight, substepped so the net and bounce tests
  // stay honest at low frame rates
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let i = 0; i < steps && s.phase === "rally"; i++) {
    const prevY = b.y;
    const az = -G - b.spinTop * 1.05 * (Math.abs(b.vy) / 2.5);
    const ax = b.spinSide * 0.85 * (Math.abs(b.vy) / 2.5);
    b.vx += ax * h;
    b.vz += az * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.z += b.vz * h;

    // net
    if ((prevY < 0 && b.y >= 0) || (prevY > 0 && b.y <= 0)) {
      if (b.z < NET_H && Math.abs(b.x) < 1.18) {
        const hitter = b.lastHitter;
        events.push({ kind: "net", who: hitter });
        if (b.serveStage > 0 && s.lets < 2) {
          s.lets += 1;
          events.push({ kind: "let", text: "ネットイン。打ち直し" });
          s.ball = freshBall(s.server);
          s.phase = s.server === "me" ? "serveMe" : "serveCpu";
          s.phaseT = 0;
          s.rally = 0;
        } else {
          b.vy *= -0.12;
          b.vz = Math.min(b.vz, 0);
          endPoint(s, hitter === "me" ? "cpu" : "me",
            hitter === "me" ? "ネットにかかった" : "相手がネット！", events);
        }
        break;
      }
    }

    // bounce on the table
    if (b.z <= 0 && b.vz < 0 && Math.abs(b.x) <= 1 &&
      Math.abs(b.y) <= 1) {
      b.z = 0;
      const side: PongWho = b.y < 0 ? "me" : "cpu";
      if (side === "me") b.bouncesMe += 1; else b.bouncesCpu += 1;
      b.vz = -b.vz * (0.82 + 0.06 * Math.max(0, b.spinTop));
      b.vy *= 1 + 0.16 * b.spinTop;
      b.vx += b.spinSide * 0.3;
      b.spinTop *= 0.72;
      b.spinSide *= 0.6;
      events.push({ kind: "bounce", who: side });
      if (b.serveStage === 1) {
        if (side === b.lastHitter) b.serveStage = 2;
        else {
          endPoint(s, side, "サーブが入らなかった", events);
          break;
        }
      } else if (b.serveStage === 2) {
        if (side === b.lastHitter) {
          endPoint(s, side === "me" ? "cpu" : "me",
            "サーブが入らなかった", events);
          break;
        }
        b.serveStage = 0;
      } else if (side === b.lastHitter) {
        endPoint(s, side === "me" ? "cpu" : "me",
          side === "me" ? "自分の台に落ちた" : "相手のミス！", events);
        break;
      }
      if ((side === "me" && b.bouncesMe >= 2) ||
        (side === "cpu" && b.bouncesCpu >= 2)) {
        endPoint(s, side === "me" ? "cpu" : "me",
          side === "me" ? "届かなかった" : "決まった！", events);
        break;
      }
      continue;
    }

    // floor: the point is decided by whether the ball
    // bounced on the receiver's side
    if (b.z <= FLOOR_Z) {
      const hitter = b.lastHitter;
      const receiverBounced = hitter === "me"
        ? b.bouncesCpu >= 1 : b.bouncesMe >= 1;
      if (b.serveStage > 0) {
        endPoint(s, hitter === "me" ? "cpu" : "me",
          hitter === "me" ? "サーブが入らなかった" : "相手のサーブミス！",
          events);
      } else if (receiverBounced) {
        endPoint(s, hitter,
          hitter === "me" ? "決まった！" : "届かなかった", events);
      } else {
        endPoint(s, hitter === "me" ? "cpu" : "me",
          hitter === "me" ? "オーバーした" : "相手がオーバー！", events);
      }
      break;
    }
    // runaway guard
    if (Math.abs(b.y) > 2.6 || Math.abs(b.x) > 2.6) {
      const hitter = b.lastHitter;
      const receiverBounced = hitter === "me"
        ? b.bouncesCpu >= 1 : b.bouncesMe >= 1;
      endPoint(s, receiverBounced ? hitter
        : hitter === "me" ? "cpu" : "me",
        receiverBounced
          ? hitter === "me" ? "決まった！" : "届かなかった"
          : hitter === "me" ? "オーバーした" : "相手がオーバー！",
        events);
      break;
    }
  }

  // landing marker data for the 読み upgrade
  if (b.vy < 0 && b.lastHitter === "cpu" && b.bouncesMe === 0) {
    const pred = predict(b, -1.6);
    s.landing = pred.bounce
      ? { x: pred.x, y: pred.y, t: pred.t } : null;
  } else s.landing = null;

  return events;
}
