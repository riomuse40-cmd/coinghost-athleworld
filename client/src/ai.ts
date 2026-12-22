// Shared opponent judgement for the plaza games. Pure
// functions only: every decision reads the visible state
// (ball flight, score, clock, the player's habits so far)
// and returns a target or a choice. Gear ("power") is the
// difficulty dial the player bought: higher power widens
// the machine's reaction error and mistake rate a little,
// never enough to make winning near-certain.

export const clampAi = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

// Where a ball travelling in a straight line crosses the
// vertical line x = targetX, reflecting off the top and
// bottom walls (lo..hi) as many times as needed.
export function predictCrossY(
  x: number, y: number, vx: number, vy: number,
  targetX: number, lo: number, hi: number,
): number {
  if (Math.abs(vx) < 1) return y;
  const t = (targetX - x) / vx;
  if (t < 0) return y;
  const span = hi - lo;
  if (span <= 0) return y;
  let rel = (y + vy * t - lo) % (2 * span);
  if (rel < 0) rel += 2 * span;
  return lo + (rel > span ? 2 * span - rel : rel);
}

// Same reflection for a horizontal crossing (air hockey:
// where the puck reaches the machine's guard line).
export function predictCrossX(
  x: number, y: number, vx: number, vy: number,
  targetY: number, lo: number, hi: number,
): number {
  if (Math.abs(vy) < 1) return x;
  const t = (targetY - y) / vy;
  if (t < 0) return x;
  const span = hi - lo;
  if (span <= 0) return x;
  let rel = (x + vx * t - lo) % (2 * span);
  if (rel < 0) rel += 2 * span;
  return lo + (rel > span ? 2 * span - rel : rel);
}

// Weighted pick with a caller-supplied random source so
// simulations can seed it. Weights <= 0 are never picked
// unless every weight is <= 0 (then uniform).
export function weightedPick<T>(
  items: readonly T[], weights: readonly number[],
  rand: () => number,
): T {
  const total = weights.reduce((a, w) => a + Math.max(0, w), 0);
  if (total <= 0)
    return items[Math.floor(rand() * items.length)] as T;
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= Math.max(0, weights[i] as number);
    if (r <= 0) return items[i] as T;
  }
  return items[items.length - 1] as T;
}

// ---- エアホッケー ----
// Guard position from the puck's predicted crossing of
// the guard line, shaded toward the side the player
// shoots to most (habitSide -1..1, read = how strongly
// the opponent trusts the habit) and offset by a
// per-attack prediction error (errSeed -1..1 times the
// opponent's err amplitude): a beginner keeper stands
// well off the true crossing, a legend barely misses.
// Leading late: sit deeper and clear safely. Trailing
// late: press higher and strike harder.
export function airHockeyPlan(args: {
  puckX: number; puckY: number; vx: number; vy: number;
  meX: number; me: number; cpu: number; leftSec: number;
  width: number; height: number;
  guardBaseY?: number; // opponent's home guard depth
  pressBase?: number; // opponent's attack speed habit
  errSeed?: number; // -1..1, refreshed per incoming puck
  err?: number; // prediction error amplitude, px
  habitSide?: number; // -1..1, player's favourite shot side
  read?: number; // habit-reading strength
}): { guardX: number; guardY: number; press: number } {
  const { width: W } = args;
  const late = args.leftSec < 20;
  const leading = args.cpu > args.me;
  const trailing = args.cpu < args.me;
  const baseY = args.guardBaseY ?? 72;
  const guardY = late && leading
    ? Math.max(52, baseY - 16)
    : late && trailing ? baseY + 24 : baseY;
  const crossX = args.vy < 0
    ? predictCrossX(args.puckX, args.puckY, args.vx, args.vy,
        guardY + 30, 15, W - 15)
    : W / 2 + (args.puckX - W / 2) * 0.45;
  // shade toward the player's favourite side, and stand
  // off the true crossing by the prediction error; the
  // error bites harder against a fast puck
  const speed = Math.hypot(args.vx, args.vy);
  const errPx = (args.errSeed ?? 0) * (args.err ?? 0) *
    (0.55 + Math.min(0.75, Math.max(0, speed - 320) / 700));
  const habitPx = (args.habitSide ?? 0) *
    Math.min(1.3, args.read ?? 0) * 34;
  const shade = (args.meX <= W / 2 ? 1 : -1) * 10;
  return {
    guardX: clampAi(
      crossX * 0.74 + (W / 2 + shade + habitPx) * 0.26 + errPx,
      60, W - 60),
    guardY,
    press: (args.pressBase ?? 1) *
      (late && trailing ? 1.18 : late && leading ? 0.85 : 1),
  };
}

// One attack decision for the hockey opponent: a direct
// shot at the goal edge away from the player's mallet, a
// bank off the side wall, a soft tap that changes the
// timing, or a feint that first lines up on one edge and
// strikes at the other. Aim error is added by the caller
// through aimErr so simulations can seed it.
export type HockeyAimKind = "direct" | "wall" | "slow" | "feint";
export function hockeyAim(args: {
  puckX: number; puckY: number; meX: number;
  goalHalf: number; width: number; height: number;
  feint: number; wall: number; slow: number;
  aimErr: number; rand: () => number;
  // shoot to this side because the player habitually
  // guards the other (-1/0/1, 0 = read the mallet now)
  biasSide?: number;
}): {
  kind: HockeyAimKind; aimX: number; aimY: number;
  fakeX: number; fakeY: number; speedMul: number;
} {
  const { width: W, height: H } = args;
  const away = args.biasSide
    ? (args.biasSide > 0 ? 1 : -1)
    : args.meX <= W / 2 ? 1 : -1;
  const edge = W / 2 + away * (args.goalHalf - 14);
  const errPx = (args.rand() * 2 - 1) * args.aimErr;
  const roll = args.rand();
  if (roll < args.feint) {
    return {
      kind: "feint",
      aimX: edge + errPx, aimY: H,
      fakeX: W / 2 - away * (args.goalHalf - 14), fakeY: H,
      speedMul: 1.08,
    };
  }
  if (roll < args.feint + args.wall) {
    const wallX = away > 0 ? W - 15 : 15;
    return {
      kind: "wall",
      aimX: wallX, aimY: args.puckY + (H - args.puckY) * 0.42 + errPx * 0.5,
      fakeX: wallX, fakeY: args.puckY + (H - args.puckY) * 0.42,
      speedMul: 1.05,
    };
  }
  if (roll < args.feint + args.wall + args.slow) {
    return {
      kind: "slow",
      aimX: edge + errPx, aimY: H, fakeX: edge, fakeY: H,
      speedMul: 0.55,
    };
  }
  return {
    kind: "direct",
    aimX: edge + errPx, aimY: H, fakeX: edge, fakeY: H,
    speedMul: 0.92 + args.rand() * 0.3,
  };
}

// ---- バッティング (pitcher) ----
// The pitcher reads the batter: lanes the batter sits in
// get avoided, a batter who swings early sees slow balls,
// a late swinger sees fast ones, and the same pitch is
// rarely repeated three times. Gear dulls the reading.
export type PitchKindAi = "straight" | "fast" | "curve" | "slow" | "fork";
export function pitcherChoice(args: {
  laneHistory: readonly number[]; // batter's lane per pitch
  timingHistory: readonly number[]; // swing err sec, - early + late, 9 = no swing
  lastKinds: readonly PitchKindAi[];
  pitchNo: number; score: number; power: number;
  // the pitcher's own repertoire and learning strength
  // (ladder tier + rematch wins); ballRate is the share of
  // pitches outside the zone that must be taken
  mix?: Partial<Record<PitchKindAi, number>>;
  ballRate?: number;
  readMul?: number;
  swungAtBalls?: number; // batter chased balls this match
  rand: () => number;
}): { kind: PitchKindAi; lane: number; isBall: boolean } {
  const read = clampAi((1 - args.power * 0.09) * (args.readMul ?? 1), 0.3, 1.6);
  const laneW = [1, 1, 1];
  for (const l of args.laneHistory) {
    // throw away from where the batter waits
    for (let i = 0; i < 3; i++)
      laneW[i] = (laneW[i] as number) +
        (i === l ? -0.95 * read : 0.5 * read);
  }
  const lane = weightedPick([0, 1, 2],
    laneW.map((w) => Math.max(0.12, w)), args.rand);
  const swings = args.timingHistory.filter((t) => Math.abs(t) < 2);
  const avgErr = swings.length
    ? swings.reduce((a, b) => a + b, 0) / swings.length : 0;
  const noSwing = args.timingHistory.filter((t) => Math.abs(t) >= 2).length;
  const mix = args.mix ?? { straight: 2, curve: 2, slow: 1 };
  const kindW: Record<PitchKindAi, number> = {
    straight: mix.straight ?? 0, fast: mix.fast ?? 0,
    curve: mix.curve ?? 0, slow: mix.slow ?? 0, fork: mix.fork ?? 0,
  };
  // early swinger: slow it down; late swinger: speed up;
  // a batter who never swings gets hittable-looking slow
  // balls in the lane they guard least (already chosen)
  if (avgErr < -0.03) { kindW.slow += 2.2 * read; kindW.straight -= 0.8; kindW.fast -= 0.8; }
  if (avgErr > 0.03) { kindW.fast += 2.2 * read; kindW.straight += 1.2 * read; kindW.slow -= 0.5; }
  if (noSwing >= 2) { kindW.curve += 1.2 * read; kindW.fork += 0.8 * read; }
  // late in the at-bat, mix more
  if (args.pitchNo >= 8) { kindW.curve += 0.8; kindW.fork += 0.6; kindW.slow += 0.5; }
  const last = args.lastKinds[args.lastKinds.length - 1];
  const prev = args.lastKinds[args.lastKinds.length - 2];
  if (last && last === prev) kindW[last] *= 0.25;
  const kinds = (Object.keys(kindW) as PitchKindAi[])
    .filter((k) => (mix[k] ?? 0) > 0);
  const kind = weightedPick(kinds,
    kinds.map((k) => Math.max(0.1, kindW[k])), args.rand);
  // a batter who chases balls gets shown more of them
  const ballRate = Math.min(0.45,
    (args.ballRate ?? 0) + (args.swungAtBalls ?? 0) * 0.03 * read);
  const isBall = args.rand() < ballRate;
  return { kind, lane, isBall };
}

// ---- PK (keeper) ----
// Dives at the kicker's habits: side and height both
// learned with recency weight, weak-power kicks read
// earlier, and late kicks with the score on the line get
// a fuller commitment to the favourite side. The most
// recent kick direction is learned hardest (2026-12-21):
// repeating the same side piles the read onto that side
// (a streak multiplies it), while scattering kicks across
// all three sides dilutes the read, so varying placement
// genuinely opens the goal and repeating genuinely closes
// it. Measured in DATA-PLAN: repeat-side save rate rises,
// scattered placement scores more, and the maxed skilled
// settlement stays under the equal-skill rate.
export function keeperChoice(args: {
  history: readonly { side: number; high: boolean }[];
  kickNo: number; goals: number; power: number;
  // the keeper's own tendency and habit-reading strength
  // (ladder tier + rematch wins)
  bias?: readonly [number, number, number];
  readMul?: number;
  rand: () => number;
}): { side: number; high: boolean; commit: number } {
  const hist = args.history;
  // scattering dilutes the read: when the last three kicks
  // cover all three sides the keeper cannot lean anywhere
  const last3 = hist.slice(-3).map((h) => h.side);
  const scattered = last3.length === 3 &&
    new Set(last3).size === 3;
  const read = clampAi(1 - args.power * 0.12, 0.35, 1) *
    (args.readMul ?? 1) * (scattered ? 0.55 : 1);
  const bias = args.bias ?? [0.55, 0.35, 0.55];
  const sideW = [bias[0], bias[1], bias[2]]; // left, centre, right
  let highW = 0.6;
  let lowW = 0.6;
  hist.forEach((h, i) => {
    const w = (1.4 + i * 0.8) * read * 0.55;
    sideW[h.side + 1] = (sideW[h.side + 1] as number) + w;
    if (h.high) highW += w; else lowW += w;
  });
  // the previous kick direction, learned hardest: one
  // repeat already leans the dive, a streak leans it far
  if (hist.length > 0) {
    const lastSide = (hist[hist.length - 1] as { side: number }).side;
    let streak = 0;
    for (let i = hist.length - 1; i >= 0; i--) {
      if ((hist[i] as { side: number }).side === lastSide) streak += 1;
      else break;
    }
    sideW[lastSide + 1] = (sideW[lastSide + 1] as number) +
      read * (1.6 + 1.5 * Math.min(3, streak - 1) +
        (streak >= 2 ? 1.2 : 0));
    const lastHigh = (hist[hist.length - 1] as { high: boolean }).high;
    if (lastHigh) highW += read * 1.1; else lowW += read * 1.1;
  }
  const side = weightedPick([-1, 0, 1], sideW, args.rand);
  const high = args.rand() < highW / (highW + lowW);
  const late = args.kickNo >= 5;
  const commit = clampAi(
    0.92 + (late ? 0.12 : 0) + (args.goals >= 4 ? 0.06 : 0), 0.8, 1.08);
  return { side, high, commit };
}

// ---- ボクシング ----
// Chooses the punching side against the player's dodge
// habit (attack the side they dodge toward less cleanly
// is wrong; attack so their favourite dodge walks into
// the other fist next), quickens when behind on health
// or late, and guards longer after eating counters.
export function boxerPlan(args: {
  dodgeHistory: readonly number[]; // side dodged to: -1 left +1 right
  countersEaten: number;
  meHp: number; cpuHp: number; leftSec: number; power: number;
  rand: () => number;
  // share of punches the player guarded instead of
  // dodging, and the opponent's reading strength 0..1
  guardRate?: number;
  readSkill?: number;
}): { side: number; idleSec: number; telegraphMul: number; openSec: number; heavy: boolean } {
  const leftDodges = args.dodgeHistory.filter((d) => d < 0).length;
  const rightDodges = args.dodgeHistory.length - leftDodges;
  // punch from the side opposite their favourite dodge:
  // they must dodge the way they dislike
  const favDodge = leftDodges === rightDodges ? 0
    : leftDodges > rightDodges ? -1 : 1;
  const skill = args.readSkill ?? 0.4;
  // recent dodges weigh hardest: dodging the same way
  // again and again is read at once, scattering the
  // dodge side keeps the read near a coin flip
  const recent = args.dodgeHistory.slice(-6);
  let streak = 0;
  for (let i = recent.length - 1; i >= 0; i--) {
    if (recent[i] === recent[recent.length - 1]) streak += 1;
    else break;
  }
  const read = clampAi(0.42 + args.dodgeHistory.length * 0.05 +
    Math.max(0, streak - 1) * 0.16 * (0.5 + skill) -
    args.power * 0.04, 0.3, 0.92);
  const side = favDodge !== 0 && args.rand() < read
    ? -favDodge
    : args.rand() < 0.5 ? -1 : 1;
  // a player who guards instead of dodging stops being
  // feared: the opponent throws a guard-breaking heavy
  // punch (longer telegraph, far more guard damage)
  const heavy = (args.guardRate ?? 0) > 0.45 &&
    args.rand() < 0.35 + skill * 0.4;
  const behind = args.cpuHp < args.meHp - 15;
  const late = args.leftSec < 15;
  const idleSec = clampAi(
    0.54 - (behind ? 0.16 : 0) - (late ? 0.12 : 0) +
      args.power * 0.015 + args.rand() * 0.35 -
      args.countersEaten * 0.02,
    0.25, 1.2);
  // the boxer learns: every counter eaten shortens the
  // next wind-up, and stronger gloves draw a faster,
  // warier opponent — max gear alone never reaches a
  // near-certain win (simulated rival win ~73% at max
  // power under a 0.35s reaction model, 2026-12-20)
  const telegraphMul = clampAi(
    1 - (behind ? 0.14 : 0) - (late ? 0.08 : 0) -
      args.countersEaten * 0.045 - args.power * 0.024,
    0.46, 1.05);
  // after eating counters the guard comes back sooner
  const openSec = clampAi(
    0.78 - Math.min(0.3, args.countersEaten * 0.05) +
      args.power * 0.015,
    0.5, 0.95);
  return {
    side, idleSec,
    telegraphMul: heavy ? Math.min(1.25, telegraphMul * 1.3) : telegraphMul,
    openSec, heavy,
  };
}

// ---- 数当て (hit & blow solver) ----
// Picks the candidate whose feedback splits the remaining
// set most evenly (lowest expected remainder), sampling
// when the set is large so a turn stays instant. Gear
// sometimes demotes the pick to a merely consistent one.
export function hitBlowPick(
  candidates: readonly number[][],
  feedback: (secret: number[], guess: number[]) =>
    { hit: number; blow: number },
  power: number,
  rand: () => number,
): number[] {
  if (candidates.length <= 2)
    return candidates[0] as number[];
  if (rand() < Math.min(0.5, power * 0.09))
    return candidates[Math.floor(rand() * candidates.length)] as number[];
  const sample = candidates.length > 90
    ? Array.from({ length: 90 }, () =>
        candidates[Math.floor(rand() * candidates.length)] as number[])
    : [...candidates];
  let best = sample[0] as number[];
  let bestScore = Infinity;
  for (const guess of sample) {
    const buckets = new Map<string, number>();
    for (const secret of candidates) {
      const f = feedback(secret, guess);
      const key = `${f.hit}-${f.blow}`;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    // expected remainder + worst bucket: split evenly and
    // never leave a huge worst case
    let expected = 0;
    let worst = 0;
    for (const n of buckets.values()) {
      expected += (n * n) / candidates.length;
      worst = Math.max(worst, n);
    }
    const score = expected + worst * 0.35;
    if (score < bestScore) { bestScore = score; best = guess; }
  }
  return best;
}

// ---- スピード ----
// Chooses the play that keeps a chain alive: prefer a
// card whose new pile top matches another card in hand,
// avoid handing the player a pile they can immediately
// use when their hand is nearly out, and shed duplicates.
export function speedPick(args: {
  hand: readonly number[]; // ranks
  piles: readonly [number, number];
  myRemaining: number; cpuRemaining: number;
  power: number; rand: () => number;
}): { handIdx: number; pileIdx: number } | null {
  const adj = (a: number, b: number) =>
    Math.abs(a - b) === 1 || (a === 1 && b === 13) ||
    (a === 13 && b === 1);
  let best: { handIdx: number; pileIdx: number } | null = null;
  let bestScore = -Infinity;
  args.hand.forEach((rank, handIdx) => {
    args.piles.forEach((pile, pileIdx) => {
      if (!adj(rank, pile)) return;
      const rest = args.hand.filter((_, i) => i !== handIdx);
      const chain = rest.filter((r) => adj(r, rank)).length;
      const dup = rest.filter((r) => r === rank).length;
      let score = chain * 3 + dup * 0.6;
      // endgame: when the player is nearly out, do not
      // open a fresh rank for them if a chain play exists
      if (args.myRemaining <= 4 && chain === 0) score -= 1.5;
      if (args.cpuRemaining <= 3) score += chain * 1.5;
      score += args.rand() * (0.4 + args.power * 0.35);
      if (score > bestScore) {
        bestScore = score;
        best = { handIdx, pileIdx };
      }
    });
  });
  return best;
}

// ---- ライバル目標 ----
// A machine rival's target varies a little match to match
// around its level, so the same score does not always
// win or always lose. The displayed target is the rolled
// one, so display and settlement always agree.
export function rivalScore(
  target: number, mul: number, rand: () => number,
): number {
  // a rival's day form swings wide: with the level
  // multipliers in play.ts every difficulty stays in a
  // 15-85% win band for an average score, instead of the
  // old near-certain win/lose at the two ends
  const spread = 0.38;
  const u = rand() * 0.72 +
    ((rand() + rand() + rand()) / 3) * 0.28;
  return Math.max(1, Math.round(
    target * mul * (1 + (u - 0.5) * 2 * spread)));
}
