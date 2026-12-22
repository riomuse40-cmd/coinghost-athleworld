// 狐の綱渡り match core: pure simulation, no rendering.
// The UI and the clear-rate harness drive this same
// code. The fox crosses a rope between towers only
// while the player holds 進む; balance is an inverted
// pendulum the player leans against, wandering wind and
// telegraphed gusts push the tilt, swooping birds knock
// a standing fox, shake zones amplify the sway, and
// crouching trades progress for stability. Idling from
// the start never moves and falls to the wind, scoring
// exactly zero. Clearing the same course again tightens
// the conditions (see play.ts), so no build farms a
// certain clear forever.

import {
ROPE_COURSES, ropeCrouchMul, ropeGripMul, ropeGust, ropePaceMul,
ropePoleMul, ropeReadSec, ropeScoreMul, ropeSway, ropeTimeLimit,
ropeWind, type RopeCourseDef,
} from "./play";

export interface RopeOpts {
  clearLv: number; // clears of this course so far
  power: number; // gear power
  upgrades: Record<string, number>;
  rng?: () => number;
}

export interface RopeInput {
  lean: number; // -1 left, 0 none, 1 right
  advance: boolean;
  crouch: boolean;
}

export type RopeEvent =
  | { type: "gustWarn"; dir: number; strength: number }
  | { type: "gust"; dir: number; strength: number }
  | { type: "birdWarn" }
  | { type: "birdHit" }
  | { type: "birdDodge" }
  | { type: "star"; stars: number }
  | { type: "shake" }
  | { type: "fall" }
  | { type: "clear"; timeLeft: number }
  | { type: "timeout" };

export interface RopeState {
  def: RopeCourseDef;
  clearLv: number;
  timeLimit: number;
  t: number;
  dist: number; // metres from the start tower
  speed: number; // m/s
  tilt: number; // radians, + tips right
  tiltVel: number;
  wind: number; // wandering wind torque
  gustDir: number;
  gustStrength: number; // torque while the gust blows
  gustPhase: "calm" | "warn" | "blow";
  gustT: number; // seconds until the phase changes
  birdAt: number[]; // distances where a bird swoops
  birdIdx: number;
  birdPhase: "none" | "warn" | "swoop";
  birdT: number;
  shakeAt: [number, number][]; // shake zones [from, to]
  inShake: boolean;
  starAt: number[];
  gotStars: Set<number>;
  stars: number;
  crouching: boolean;
  leanActual: number; // pole inertia: lean torque ramps
  moving: boolean;
  over: boolean;
  clear: boolean;
  fell: boolean;
  score: number;
  rng: () => number;
  poleMul: number;
  gripMul: number;
  readSec: number;
  paceMul: number;
  crouchMul: number;
  gearSwayMul: number;
  swayBase: number;
  windAmp: number;
  gustAmp: number;
  gustEvery: number;
  rain: number;
}

const FALL_TILT = 0.85;

export function createRopeRun(tier: number, opts: RopeOpts): RopeState {
  const def = (ROPE_COURSES.find(
    (c) => c.tier === Math.max(1, Math.min(8, tier))) ??
    ROPE_COURSES[0]) as RopeCourseDef;
  const rng = opts.rng ?? Math.random;
  const up = (id: string) => Math.max(0, opts.upgrades[id] ?? 0);
  // deterministic layout per course: stars spread along
  // the rope, birds and shake zones in the middle spans
  const starAt: number[] = [];
  for (let i = 0; i < def.stars; i++) {
    starAt.push(Math.round((def.length * (i + 1)) / (def.stars + 1) +
      ((i * 37 + tier * 13) % 7) - 3));
  }
  const birdAt: number[] = [];
  for (let i = 0; i < def.birds; i++) {
    birdAt.push(Math.round(def.length * (0.22 + (0.6 * (i + 1)) / (def.birds + 1))));
  }
  const shakeAt: [number, number][] = [];
  for (let i = 0; i < def.shakeZones; i++) {
    const from = Math.round(def.length * (0.18 + (0.64 * i) / Math.max(1, def.shakeZones)));
    shakeAt.push([from, from + 12]);
  }
  return {
    def, clearLv: opts.clearLv,
    timeLimit: ropeTimeLimit(def.timeLimit, opts.clearLv),
    t: 0, dist: 0, speed: 0, tilt: 0, tiltVel: 0,
    wind: 0, gustDir: 1, gustStrength: 0, gustPhase: "calm",
    gustT: 3 + rng() * def.gustEvery,
    birdAt, birdIdx: 0, birdPhase: "none", birdT: 0,
    shakeAt, inShake: false,
    starAt, gotStars: new Set(), stars: 0,
    crouching: false, moving: false, leanActual: 0,
    over: false, clear: false, fell: false, score: 0, rng,
    poleMul: ropePoleMul(up("pole")),
    gripMul: ropeGripMul(up("grip")),
    readSec: ropeReadSec(up("read")),
    paceMul: ropePaceMul(up("pace")),
    crouchMul: ropeCrouchMul(up("crouch")),
    gearSwayMul: 1 - Math.min(4, opts.power) * 0.06,
    swayBase: ropeSway(def.sway, opts.clearLv),
    windAmp: ropeWind(def.wind, opts.clearLv),
    gustAmp: ropeGust(def.gust, opts.clearLv),
    gustEvery: Math.max(2.6, def.gustEvery * Math.pow(0.95, opts.clearLv)),
    rain: def.rain,
  };
}

// Score (2026-12-21 settlement fix): progress counts
// on a square-root curve so early metres matter and a
// fall near the start still scores a little, stars and
// the clear itself carry the rest, and the whole is
// scaled by course tier. A clear with every star lands
// near 700-1,000 raw on every course; the conversion in
// play.ts (ropeConvertScore) then divides out the
// permanent upgrades and gear before settlement, so a
// maxed build settles at or below the equal-skill rate.
// Idling never moves, so the score stays exactly zero.
function finishScore(s: RopeState): number {
  const timeLeft = s.clear ? Math.max(0, s.timeLimit - s.t) : 0;
  const frac = Math.max(0, Math.min(1, s.dist / s.def.length));
  const raw = 430 * Math.sqrt(frac) + s.stars * 20 +
    (s.clear ? 150 + Math.floor(timeLeft) * 0.8 : 0);
  return Math.max(0, Math.round(raw * ropeScoreMul(s.def.tier)));
}

export function stepRope(
  s: RopeState, dt: number, input: RopeInput,
): RopeEvent[] {
  const events: RopeEvent[] = [];
  if (s.over || dt <= 0) return events;
  s.t += dt;
  s.crouching = input.crouch;

  // --- gusts: calm -> telegraphed warning -> blow ---
  s.gustT -= dt;
  if (s.gustPhase === "calm" && s.gustT <= 0) {
    s.gustPhase = "warn";
    s.gustT = s.readSec;
    s.gustDir = s.rng() < 0.5 ? -1 : 1;
    s.gustStrength = s.gustAmp * (0.75 + s.rng() * 0.6);
    events.push({ type: "gustWarn", dir: s.gustDir, strength: s.gustStrength });
  } else if (s.gustPhase === "warn" && s.gustT <= 0) {
    s.gustPhase = "blow";
    s.gustT = 1.1 + s.rng() * 0.9;
    events.push({ type: "gust", dir: s.gustDir, strength: s.gustStrength });
  } else if (s.gustPhase === "blow" && s.gustT <= 0) {
    s.gustPhase = "calm";
    s.gustT = s.gustEvery * (0.55 + s.rng() * 0.9);
    s.gustStrength = 0;
  }
  const gustTorque = s.gustPhase === "blow"
    ? s.gustDir * s.gustStrength * 1.55 : 0;

  // --- wandering wind (mean-reverting) ---
  s.wind += (-s.wind * 0.55 + (s.rng() * 2 - 1) * s.windAmp * 1.9) * dt;
  s.wind = Math.max(-1.6, Math.min(1.6, s.wind));

  // --- birds: warn as the fox nears, then swoop ---
  if (s.birdPhase === "none" && s.birdIdx < s.birdAt.length &&
    s.dist >= (s.birdAt[s.birdIdx] ?? Infinity) - 7) {
    s.birdPhase = "warn";
    s.birdT = 0.9;
    events.push({ type: "birdWarn" });
  } else if (s.birdPhase === "warn") {
    s.birdT -= dt;
    if (s.birdT <= 0) {
      s.birdPhase = "swoop";
      s.birdT = 0.55;
      if (s.crouching) {
        events.push({ type: "birdDodge" });
      } else {
        // a standing fox gets clipped: a hard shove
        const dir = s.rng() < 0.5 ? -1 : 1;
        s.tiltVel += dir * (0.85 + s.def.tier * 0.04);
        events.push({ type: "birdHit" });
      }
    }
  } else if (s.birdPhase === "swoop") {
    s.birdT -= dt;
    if (s.birdT <= 0) {
      s.birdPhase = "none";
      s.birdIdx += 1;
    }
  }

  // --- movement: only while holding advance, never
  // while crouching; stopping is a real decision ---
  const pace = 2.5 * s.paceMul;
  const targetSpeed = input.advance && !input.crouch ? pace : 0;
  const accel = targetSpeed > s.speed ? 3.2 : 5.5;
  s.speed += Math.max(-accel * dt,
    Math.min(accel * dt, targetSpeed - s.speed));
  s.moving = s.speed > 0.25;
  s.dist = Math.min(s.def.length, s.dist + s.speed * dt);

  // --- shake zones ---
  const wasShake = s.inShake;
  s.inShake = s.shakeAt.some(([a, b]) => s.dist >= a && s.dist <= b);
  if (s.inShake && !wasShake) events.push({ type: "shake" });

  // --- balance: inverted pendulum + wind + lean ---
  const swayMul = s.gripMul * s.gearSwayMul *
    (1 + s.speed * 0.22) * (s.inShake ? 1.55 : 1) *
    (s.crouching ? 0.5 * s.crouchMul : 1);
  // pole inertia: the lean torque takes a beat to build
  // and to release, so corrections must be anticipated
  s.leanActual += (input.lean - s.leanActual) * Math.min(1, dt * 7);
  const leanTorque = s.leanActual * 3.1 * s.poleMul *
    (1 - s.rain * 0.35) * (s.crouching ? 1.25 : 1);
  const shakeTorque = s.inShake
    ? Math.sin(s.t * 9.5) * 1.15 + (s.rng() * 2 - 1) * 0.7 : 0;
  const crouchWind = s.crouching ? 0.62 : 1;
  const accelTilt = s.swayBase * swayMul * Math.sin(s.tilt) * 2.05 +
    (s.wind * 1.05 + gustTorque) * crouchWind +
    shakeTorque * (s.crouching ? 0.5 : 1) + leanTorque;
  s.tiltVel += accelTilt * dt;
  s.tiltVel *= Math.pow(0.5, dt); // air / pole damping
  s.tilt += s.tiltVel * dt;
  if (!Number.isFinite(s.tilt) || !Number.isFinite(s.tiltVel)) {
    s.tilt = 0; s.tiltVel = 0;
  }

  // --- stars: collected passing with balance kept ---
  for (const at of s.starAt) {
    if (!s.gotStars.has(at) && Math.abs(at - s.dist) < 1.1 &&
      Math.abs(s.tilt) < 0.5 && !s.crouching) {
      s.gotStars.add(at);
      s.stars += 1;
      events.push({ type: "star", stars: s.stars });
    }
  }

  // --- endings ---
  if (Math.abs(s.tilt) > FALL_TILT) {
    s.over = true;
    s.fell = true;
    s.score = finishScore(s);
    events.push({ type: "fall" });
  } else if (s.dist >= s.def.length) {
    s.over = true;
    s.clear = true;
    s.score = finishScore(s);
    events.push({ type: "clear", timeLeft: Math.max(0, s.timeLimit - s.t) });
  } else if (s.t >= s.timeLimit) {
    s.over = true;
    s.score = finishScore(s);
    events.push({ type: "timeout" });
  }
  return events;
}
