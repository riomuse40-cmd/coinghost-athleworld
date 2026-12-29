// 星屑グランプリ — the gathering hall's drift race.
// Eight racers (you + seven CPU animals), three laps, no
// items and no charge jump: steering, braking and a plain
// drift are the whole game. Hold drift while steering and
// the kart slips sideways, sparks flying, while the charge
// builds blue -> orange -> purple; let go and the stored
// charge fires as a boost. The engine below is pure (no
// DOM), so it can be simulated headlessly. Each course is
// a real closed 3D circuit (a Catmull-Rom loop through
// hand-shaped control points, arc-length parameterised);
// the physics curve of every segment is derived from that
// circuit's actual curvature, so the bend you see is the
// bend that throws the kart. race3d.ts renders it with
// WebGL; drawRace below remains only as a 2D fallback for
// devices without WebGL.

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
  kartStyle: string; // standard | wing | royal | heavy
  // performance carried by the character itself
  topSpeed: number;
  accel: number;
  handling: number;
  weight: number;
  size: number;
  dirt: number; // dirt-shoulder speed multiplier
  glide: number; // kite glide speed multiplier
  // tires and kite as drawn (stats live on RaceState
  // for the player; CPU looks carry their own colours)
  tireStripe: string;
  tireHub: string;
  tireWidth: number;
  tireTread: number;
  kiteColor: string;
  kiteColor2: string;
  kiteShape: string;
}

export interface TireStats {
  grip: number; top: number; accel: number; offroad: number;
}
export interface KiteStats {
  lift: number; speed: number; handling: number;
}

export interface RaceInput {
  left: boolean;
  right: boolean;
  drift: boolean;
  brake: boolean;
  trick: boolean; // press in the air off a ramp: landing boost
}

// 入力源のOR統合（検査74巡目）。同じ操作に複数の
// 入力源がある（左=←/A、トリック=↑/W/Space/Z/X、
// タッチボタン、同じボタンの2本指）ため、単一の
// booleanへ直接書くと、同時に押した一方を離した
// 瞬間に、もう一方が押しっぱなしでも入力が落ちた。
// カウントダウンで↑+Spaceを押してSpaceを離すと
// 回転が切れてスタートダッシュが消え、タッチ
// ドリフト+Shiftでも同じことが起きた。源ごとに
// 保持し、操作は源のORで決める。clearは全源を
// 消す（ポーズ・開始・フォーカス喪失）。消した後に
// 押しっぱなしのキーが自動リピートで復活しない
// よう、呼び出し側はリピートを源に加えない
export class KartInputSources {
  private held = new Map<string, keyof RaceInput>();
  press(source: string, action: keyof RaceInput) {
    this.held.set(source, action);
  }
  release(source: string) {
    this.held.delete(source);
  }
  clear() {
    this.held.clear();
  }
  snapshot(): RaceInput {
    const input: RaceInput = {
      left: false, right: false, drift: false,
      brake: false, trick: false,
    };
    for (const action of this.held.values()) input[action] = true;
    return input;
  }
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
  driftDir: number;
  charge: number; // drift charge 0..3, same rules as the player
  boostT: number;
  boostTier: number;
  coins: number; // held coins 0..COIN_MAX (top-speed bonus)
  coinDropCd: number;
  offroadT: number; // seconds spent on grass (coin drop timer)
  shortcut: boolean; // currently cutting through a shortcut
  shortcutPref: number; // 0..1: how eagerly this CPU takes shortcuts
  airT: number; // seconds of ramp airtime left
  airDur: number;
  airH: number; // jump height 0..~1.15
  trickDone: boolean;
  trickQuality: number; // 0..1 timing of the trick press
  trickSpinT: number; // flip animation timer
  hopT: number; // drift-start hop timer (visual)
  stallT: number; // start-line stall seconds left
  height: number; // kite glide height 0..~1.4
  gliding: boolean;
  finishedAt: number; // race time when finished, 0 while running
}

// TA ghost: one sample every GHOST_INTERVAL seconds of
// the recorded run — [dist, x, height, angle]. The same
// shape is stored locally, sent to the server ranking,
// and fetched back as a rival, so a ghost races exactly
// the run that set the time.
export type GhostSample = [number, number, number, number];
export const GHOST_INTERVAL = 0.1;
export interface GhostData {
  name: string;
  skin: string;
  kart: string;
  time: number;
  bestLap: number;
  lapTimes: number[];
  samples: GhostSample[];
  source: "self" | "rival";
}

export interface RaceState {
  mode: "gp" | "ta";
  ghost: GhostData | null;
  // this run's own ghost recording (TA only)
  recSamples: GhostSample[];
  recNextAt: number;
  looks: RacerLook[]; // [player, ...cpu]
  trackId: string;
  track: TrackData;
  tire: TireStats;
  kite: KiteStats;
  // chase camera: lateral lag, roll into curves, FOV
  // widening with speed, pitch over hills
  cam: { x: number; roll: number; fov: number; pitch: number };
  phase: "countdown" | "racing" | "finished";
  // escape-key pause: while true stepRace advances
  // nothing -- race time, the player kart, every CPU
  // and the standings all hold still, and resuming
  // continues from the held state with no jump
  paused: boolean;
  countT: number; // seconds left in the countdown
  time: number;
  lap: number; // current lap, 1-based
  lapStart: number;
  lapTimes: number[];
  finalLapAt: number; // time the 最終周 banner showed
  lapBannerAt: number; // time the current lap banner showed
  bgOffset: number;
  player: {
    dist: number;
    x: number;
    speed: number;
    angle: number; // visual slip angle
    steerVis: number;
    latVel: number; // lateral velocity: steering builds it, counter-steering stops it
    drifting: boolean;
    driftDir: number;
    charge: number; // 0..3
    boostT: number;
    boostTier: number; // 0 none, 1 blue, 2 orange, 3 purple
    offroad: boolean;
    surface: number; // 0 road, 1 dirt shoulder, 2 grass
    bumpCd: number;
    coins: number; // held coins 0..COIN_MAX (top-speed bonus)
    coinDropCd: number;
    offroadT: number;
    shortcut: boolean; // currently cutting through a shortcut
    grand: boolean; // ...and it is the grand cut (HUD callout)
    coinFlashT: number; // seconds left of the coin sparkle / HUD pop
    coinDelta: number; // last coin change (+1, -3, ...) for the HUD
    coinDeltaAt: number; // race time of that change
    airT: number; // seconds of ramp airtime left
    airDur: number;
    airH: number; // jump height 0..~1.15
    trickDone: boolean;
    trickQuality: number; // 0..1 timing of the trick press
    trickSpinT: number; // flip animation timer
    trickBufferT: number; // trick pressed just before a ramp
    slideJump: boolean; // left the ramp mid-drift
    slideJumpT: number; // (kept, unused for display)
    sjArmT: number; // window after a boost where a drift triggers the surge
    sjSurgeT: number; // hidden surge: brief extra acceleration
    sjSlowT: number; // the slight slowdown that follows it
    landT: number; // landing dust / HUD pop timer
    prevTrick: boolean;
    prevDrift: boolean;
    hopT: number; // drift-start hop timer (visual)
    // start dash: revving on the grid (hold trick or
    // drift), when the hold began (countT then), and
    // the verdict at GO — tier 2 perfect, 1 good,
    // -1 stalled from revving too early, 0 plain launch
    revving: boolean;
    revAt: number;
    startDashTier: number;
    startDashT: number; // banner timer after GO
    stallT: number; // stalled seconds left after GO
    glidePitch: number; // -1 dive .. 1 climb, smoothed
    height: number;
    gliding: boolean;
    prevGliding: boolean; // glide-exit edge (hidden sequence arm)
    finishedAt: number;
  };
  cpus: CpuRacer[];
  // when each track coin was last taken (race time);
  // a coin reappears COIN_RESPAWN seconds later
  coinTakenAt: number[];
  // coins knocked loose by bumps and course-outs,
  // lying on the road for anyone to pick back up
  droppedCoins: {
    dist: number; x: number; air: boolean;
    at: number; expires: number;
  }[];
  finishPlace: number; // 0 until the player finishes
  // time limit ran out before the finish: no reward,
  // no record (an idle kart auto-runs into the rail and
  // used to crawl home eighth for the place reward)
  dnf: boolean;
  seed: number;
}

export const RACE_LAPS = 3;
export const SEG_LEN = 200;
// top speed lowered again, 6000 -> 4600 -> 3400 -> 3050:
// still judged "a little too fast" at 3400, so another
// ~10% off the top and gentler acceleration. Drift
// charge tiers are unchanged, so the payoff still kicks.
export const MAX_SPEED = 3050;
const ROAD_WIDTH = 6800; // wide road (2D fallback scale)
// held coins raise top speed: +1% per coin, capped
// at 10 coins = +10% (user spec 2026-12-19)
export const COIN_MAX = 10;
export const COIN_RESPAWN = 10;
// each held coin is worth +1% top speed, so a full
// purse of ten is a felt +10% on a straight — worth
// detouring for, worth defending in a bump, and the
// HUD percentage is the real applied rate
export const COIN_SPEED_PCT = 1;
export const coinBoost = (coins: number) =>
  1 + (COIN_SPEED_PCT / 100) * clamp(coins, 0, COIN_MAX);
// race time limit, as a minimum average speed over the
// three laps: an idle kart (no steering at all) rides
// the rail and grass home at 1680-2140 units/s and used
// to collect the eighth-place reward on every course,
// while a beginner holding a plain racing line averages
// 3040-3160 and a drifting driver 3400+. 2350 sits
// between the two with margin on both sides on all five
// courses, so only a kart nobody is driving runs out of
// time. Band measurement 2026-12-22 (sim/race-patrol-sim,
// ten seeds per course): a beginner model (late steering,
// brakes for strong curves, no drift) finishes at
// 80-90% of the limit on the reference seed and never
// past 90% on any seed at 2350 — at 2380 the ice course
// sat at 90.1-90.9% on six of ten seeds, systematically
// over the cap — while the idle kart (<=2140) still
// times out on every course and seed. Ten-seed band
// check 2026-12-22: stardust/emerald beginners sat under
// 80% on 6/10 and 4/10 seeds, so those two limits trim
// by limitMul (0.985 / 0.99) instead of moving the
// shared speed and pushing ice over 90%.
export const RACE_MIN_AVG_SPEED = 2350;
export const raceTimeLimit = (track: TrackData) =>
  ((track.len * RACE_LAPS) / RACE_MIN_AVG_SPEED) * track.limitMul;
// コマ間隔がこれを超えたら走行を進めずポーズする
// （検査70巡目）。重い描画1コマは数秒まであり得る
// （上限4秒ぶん実時間を進めるのはそのため）だが、
// 10秒超はスリープ復帰・長時間の停止で、非表示
// イベントが来ない経路（スリープ、窓の最小化なしの
// 停止）では復帰コマで最大4秒ぶん無操作運転になって
// いた。壊れた間隔（NaN・負）は進めない側へ倒す。
export const KART_GAP_PAUSE_SEC = 10;
export function kartGapNeedsPause(rawDtSec: number): boolean {
  return !Number.isFinite(rawDtSec) || rawDtSec > KART_GAP_PAUSE_SEC;
}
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

export interface TrackTheme {
  sky: [string, string, string, string];
  sun: string;
  mountainFar: string;
  mountainNear: string;
  ground: [string, string];
  road: [string, string];
  fog: string;
  water: string;
  kinds: string[];
  building: string;
  roof: string;
}

// one centreline sample per segment, in world units:
// position, unit tangent, and road height. The 3D
// renderer and the minimap both read this.
export interface PathPoint {
  x: number; z: number; tx: number; tz: number; y: number;
}
// world units per segment (dist scale: SEG_LEN dist =
// SEG_WORLD world units) and road half-width in world
// units (player x = 1 is the road edge)
export const SEG_WORLD = 5;
// road half-width in world units; widened 10 -> 13.5
// -> 20 -> 30: a full 60 units across, about eighteen
// kart widths. Widening the picture alone was not
// enough (still judged narrow), so the lateral physics
// widened with it: the curve's outward throw and the
// drift's sideways slide are gentler in x units
// (x = 1 is the edge), which is what actually gives
// room to place the kart and run eight abreast.
export const ROAD_HALF = 30;

// a shortcut: a packed-dirt cut across the inside of a
// hairpin (kind "dirt", ride the dirt at |x| > 0.96 on
// the inside, drifting or boosting so the dirt drag
// lets go), the inside edge of the glide zone
// (kind "glide", hold the inside line in the air), or
// the grand cut (kind "grand"): a longer, far deeper
// line across the course's hardest hairpin, a narrow
// band hard against the rail that only counts while
// drifting or boosting — a huge saving for whoever can
// hold it, grass and rail-scrape for whoever cannot.
// While on one, progress along the course runs faster
// than the road — that is the time it saves. None of
// them is signposted anywhere: no arrows, no gold
// paint, no minimap mark, no coin line. The dirt apron
// on the hairpin's inside is the only hint, and it is
// coloured exactly like the ordinary shoulder.
export interface Shortcut {
  from: number; // segment indices [from, to)
  to: number;
  side: number; // -1 left inside, +1 right inside
  kind: "dirt" | "glide" | "grand";
}
// a coin lying on the course: segment, lateral x, and
// whether it floats in the glide zone (air) or sits on
// the road. Picking one up raises top speed a little.
export interface TrackCoin {
  seg: number;
  x: number;
  air: boolean;
}

// a jump ramp on the road: hit it at speed and the
// kart flies; press trick in the air with good timing
// and the landing fires a boost
export interface TrackRamp {
  seg: number;
  x: number; // lateral centre, road half-widths
}

export interface TrackData {
  id: string;
  segs: Segment[];
  len: number;
  path: PathPoint[];
  // kite glide zone in segment indices [from, to)
  glideFrom: number;
  glideTo: number;
  shortcuts: Shortcut[];
  coins: TrackCoin[];
  ramps: TrackRamp[];
  grip: number; // ice is slippery, valley is planted
  // per-course time-limit trim (1 = the shared limit):
  // the two gentlest circuits run a touch shorter so a
  // beginner still finishes inside the 80-90% band
  limitMul: number;
  theme: TrackTheme;
  // minimap outline, normalised 0..1, one point per segment
  map: { x: number; y: number }[];
}

interface TrackLayout {
  // [enter, hold, exit, curve, yDelta] sections; these
  // now only set the lap length and the hill profile
  // (yDelta sums back to ~0) — the circuit's shape and
  // its physics curves come from `shape` below.
  sections: [number, number, number, number, number][];
  // circuit silhouette: 24 radius multipliers around an
  // ellipse (rx, rz), starting at the start straight.
  // A dip in the radius is a hairpin, a swell is a fast
  // sweeper; every course has its own outline.
  shape: { radii: number[]; rx: number; rz: number };
  glide: [number, number]; // fractions of the lap
  grip: number;
  limitMul?: number;
  theme: TrackTheme;
}

const TRACK_LAYOUTS: Record<string, TrackLayout> = {
  stardust: {
    sections: [
      [14, 14, 14, 0, 0], [30, 30, 30, 2, 20], [9, 9, 9, 0, -10],
      [35, 35, 35, -3, 15], [7, 7, 7, 0, 0], [25, 25, 25, 4, -25],
      [10, 10, 10, 0, 10], [40, 40, 40, -2, 20], [9, 9, 9, 0, -15],
      [30, 30, 30, 3, 5], [20, 20, 20, -4, -10], [12, 12, 12, 0, -10],
    ],
    glide: [0.52, 0.6],
    shape: { radii: [1, 1, 0.96, 0.78, 0.93, 1.14, 1.18, 0.92, 0.72, 0.88, 1.12, 1.16, 0.94, 0.77, 0.96, 1.14, 1.06, 0.85, 0.74, 0.93, 1.12, 1.02, 0.92, 1], rx: 300, rz: 220 },
    grip: 1,
    limitMul: 0.968,
    theme: {
      // cg-kart-color-1226: 夕方の空は青から琥珀へ。
      // 紫と桃と蛍光緑がぶつかる色票をやめ、霧は地平の
      // 色に寄せて遠い山が桃色に染まらないようにした
      sky: ["#2e4470", "#5f7fae", "#d9a06b", "#f0c184"], sun: "#ffd9a0",
      mountainFar: "#7186ad", mountainNear: "#4a5f82",
      ground: ["#478254", "#3d7349"], road: ["#4a4d52", "#42454b"],
      fog: "#b3a894", water: "#3a7ca5",
      kinds: ["tree", "tree", "lamp", "banner", "crystal", "pillar", "house", "lamp"],
      building: "#8a7f72", roof: "#a85a4a",
    },
  },
  emerald: {
    sections: [
      [12, 12, 12, 0, 6], [26, 26, 26, -2.4, 14], [8, 8, 8, 0, -6],
      [30, 30, 30, 3.2, -18], [14, 14, 14, 0, -8], [22, 22, 22, -4, 10],
      [10, 10, 10, 0, 12], [34, 34, 34, 2, 16], [8, 8, 8, 0, -14],
      [26, 26, 26, -3, -8], [16, 16, 16, 0, -4],
    ],
    glide: [0.4, 0.52],
    shape: { radii: [1, 0.92, 0.8, 0.96, 1.14, 1.02, 0.84, 0.96, 1.16, 1.06, 0.9, 0.76, 0.96, 1.12, 1.04, 0.9, 0.8, 0.98, 1.14, 1.0, 0.86, 0.94, 1.06, 0.98], rx: 290, rz: 230 },
    grip: 1.04,
    limitMul: 0.973,
    theme: {
      sky: ["#2f6fb4", "#6fa8d8", "#bcd9ea", "#eaf3ee"], sun: "#fff3c4",
      mountainFar: "#7ba3ba", mountainNear: "#4a7055",
      ground: ["#4f9757", "#45854d"], road: ["#4c4f52", "#44474a"],
      fog: "#c3d9e4", water: "#2f86b8",
      kinds: ["tree", "pine", "tree", "lamp", "rock", "banner", "pine", "crystal"],
      building: "#a08b74", roof: "#9c5a3c",
    },
  },
  ice: {
    sections: [
      [12, 12, 12, 0, 10], [28, 28, 28, 3, 22], [8, 8, 8, 0, 4],
      [24, 24, 24, -4.2, -12], [12, 12, 12, 0, -16], [32, 32, 32, 2.4, 8],
      [20, 20, 20, -3.4, 18], [10, 10, 10, 0, -20], [26, 26, 26, 3.6, -6],
      [14, 14, 14, 0, -8],
    ],
    glide: [0.62, 0.72],
    // silhouette softened toward the ellipse 2026-12-22
    // (radii pulled 15% toward 1): the ten-seed band
    // check had the drift advantage over 20% on 4/10
    // seeds here — a braking beginner lost too much on
    // the tightest bends while a drifting driver did not
    shape: { radii: [1, 1, 0.881, 1.008, 0.873, 1.042, 0.915, 0.983, 1.06, 0.923, 1.008, 0.889, 1.026, 0.958, 1.051, 0.983, 0.906, 1.017, 0.932, 1.042, 0.966, 0.898, 1.008, 1], rx: 280, rz: 240 },
    grip: 0.86,
    theme: {
      sky: ["#6f9cc4", "#a3c2da", "#d7e7f2", "#eef5f9"], sun: "#ffffff",
      mountainFar: "#90aec6", mountainNear: "#5d7f9c",
      ground: ["#e8f1f6", "#d9e8f1"], road: ["#5d6670", "#525a63"],
      fog: "#d3e4ef", water: "#8fc3dd",
      kinds: ["pine", "ice", "pine", "lamp", "crystal", "rock", "ice", "banner"],
      building: "#7d94a6", roof: "#a9c3d4",
    },
  },
  port: {
    sections: [
      [16, 16, 16, 0, 0], [22, 22, 22, 3.4, 14], [8, 8, 8, 0, 6],
      [22, 22, 22, -3.4, -16], [10, 10, 10, 0, -8], [18, 18, 18, 4.2, 18],
      [12, 12, 12, 0, 8], [26, 26, 26, -2.6, -20], [8, 8, 8, 0, -10],
      [20, 20, 20, 3, 12], [14, 14, 14, 0, -8],
    ],
    glide: [0.3, 0.4],
    shape: { radii: [1, 1.03, 0.98, 0.85, 0.96, 1.07, 1.01, 0.88, 0.97, 1.08, 1.0, 0.89, 0.98, 1.06, 1.01, 0.86, 0.96, 1.06, 1.0, 0.9, 0.98, 1.04, 1.01, 0.97], rx: 298, rz: 218 },
    grip: 1,
    limitMul: 0.963,
    theme: {
      sky: ["#46588c", "#8a7fa8", "#e0a06a", "#f4c48a"], sun: "#ffd9a0",
      mountainFar: "#8a81a3", mountainNear: "#4f5875",
      ground: ["#7d8f66", "#6f8059"], road: ["#4f4c4c", "#464343"],
      fog: "#b8a894", water: "#3d7a96",
      kinds: ["house", "lamp", "house", "stand", "banner", "house", "lamp", "tower"],
      building: "#b09a86", roof: "#a85f4c",
    },
  },
  summit: {
    sections: [
      [12, 12, 12, 0, 16], [30, 30, 30, -2.6, 30], [8, 8, 8, 0, 10],
      [26, 26, 26, 4, -14], [14, 14, 14, 0, -22], [34, 34, 34, -3, 24],
      [10, 10, 10, 0, 6], [24, 24, 24, 3.8, -26], [16, 16, 16, 0, -14],
      [28, 28, 28, -2.2, -10],
    ],
    glide: [0.44, 0.6],
    shape: { radii: [1, 1, 0.84, 0.98, 0.85, 1.03, 0.87, 0.98, 1.06, 0.9, 0.98, 0.85, 1.01, 0.93, 1.05, 0.97, 0.86, 0.99, 0.91, 1.04, 0.95, 0.88, 1, 1], rx: 260, rz: 250 },
    grip: 0.97,
    theme: {
      sky: ["#141f3a", "#2c3d63", "#54688c", "#8fa3bd"], sun: "#ffe0b2",
      mountainFar: "#485e85", mountainNear: "#2e4060",
      ground: ["#40624f", "#385644"], road: ["#40454e", "#383d45"],
      fog: "#5d6f8a", water: "#33597a",
      kinds: ["pine", "rock", "crystal", "lamp", "pillar", "pine", "banner", "tower"],
      building: "#5d6a7d", roof: "#8c6a4a",
    },
  },
};

function buildTrack(id: string): TrackData {
  const layout = TRACK_LAYOUTS[id] ?? (TRACK_LAYOUTS.stardust as TrackLayout);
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
  for (const [enter, hold, exit, curve, yDelta] of layout.sections) {
    const startY = lastY;
    // real hills: the climb and drop read in the camera
    // pitch and the road falling away ahead
    const endY = startY + yDelta * SEG_LEN * 0.1;
    const total = enter + hold + exit;
    for (let n = 0; n < enter; n++)
      addSeg(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++)
      addSeg(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < exit; n++)
      addSeg(easeInOut(curve, 0, n / exit),
        easeInOut(startY, endY, (enter + hold + n) / total));
  }
  // close the loop's height so the lap seam is smooth
  const drift = lastY;
  segs.forEach((sg, i) => {
    const f = i / segs.length;
    sg.p1.y -= drift * f;
    sg.p2.y -= drift * ((i + 1) / segs.length);
  });

  const kinds = layout.theme.kinds;
  const glideFrom = Math.floor(segs.length * layout.glide[0]);
  const glideTo = Math.floor(segs.length * layout.glide[1]);
  for (const sg of segs) {
    const r = hash(sg.index * 3 + 1 + id.length * 17);
    if (sg.index > 6 && r < 0.5 && !(sg.index >= glideFrom && sg.index < glideTo)) {
      const side = hash(sg.index * 7 + 2) < 0.5 ? -1 : 1;
      sg.sprite = {
        kind: kinds[Math.floor(hash(sg.index * 13 + 5) * kinds.length)] ?? "tree",
        offset: side * (1.65 + hash(sg.index * 17 + 3) * 1.4),
      };
    }
  }
  // ----- the real 3D circuit -----
  // A closed Catmull-Rom loop through the layout's
  // silhouette points, scaled so its arc length is
  // exactly one lap, then resampled by arc length so
  // segment i sits at fraction i/N of the lap. The
  // physics curve of each segment is the circuit's own
  // curvature there (heading change per segment), so
  // the bend on screen and the force on the kart agree.
  const N = segs.length;
  const radii = layout.shape.radii;
  const M = radii.length;
  let ctrl = radii.map((r, i) => {
    const a = Math.PI / 2 + (i / M) * Math.PI * 2;
    return {
      x: Math.cos(a) * layout.shape.rx * r,
      z: Math.sin(a) * layout.shape.rz * r,
    };
  });
  const sampleSpline = (pts: { x: number; z: number }[]) => {
    const out: { x: number; z: number }[] = [];
    for (let i = 0; i < M; i++) {
      const p0 = pts[(i - 1 + M) % M] as { x: number; z: number };
      const p1 = pts[i] as { x: number; z: number };
      const p2 = pts[(i + 1) % M] as { x: number; z: number };
      const p3 = pts[(i + 2) % M] as { x: number; z: number };
      for (let j = 0; j < 40; j++) {
        const t = j / 40, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t +
            (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
            (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
        });
      }
    }
    return out;
  };
  const splineLen = (pts: { x: number; z: number }[]) =>
    pts.reduce((acc, pt, i) => {
      const q = pts[(i + 1) % pts.length] as { x: number; z: number };
      return acc + Math.hypot(q.x - pt.x, q.z - pt.z);
    }, 0);
  const scale = (N * SEG_WORLD) / splineLen(sampleSpline(ctrl));
  ctrl = ctrl.map((pt) => ({ x: pt.x * scale, z: pt.z * scale }));
  const dense = sampleSpline(ctrl);
  const cum: number[] = [0];
  for (let i = 0; i < dense.length; i++) {
    const a = dense[i] as { x: number; z: number };
    const b = dense[(i + 1) % dense.length] as { x: number; z: number };
    cum.push((cum[i] as number) + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const totalLen = cum[dense.length] as number;
  const rawPath: { x: number; z: number }[] = [];
  let di = 0;
  for (let i = 0; i < N; i++) {
    const d = (i / N) * totalLen;
    while (di < dense.length - 1 && (cum[di + 1] as number) < d) di++;
    const a = dense[di % dense.length] as { x: number; z: number };
    const b = dense[(di + 1) % dense.length] as { x: number; z: number };
    const segLen = (cum[di + 1] as number) - (cum[di] as number);
    const u = segLen > 0 ? (d - (cum[di] as number)) / segLen : 0;
    rawPath.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u });
  }
  const path: PathPoint[] = rawPath.map((pt, i) => {
    const prev = rawPath[(i - 1 + N) % N] as { x: number; z: number };
    const next = rawPath[(i + 1) % N] as { x: number; z: number };
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    return {
      x: pt.x, z: pt.z, tx, tz,
      y: (segs[i] as Segment).p1.y * (SEG_WORLD / SEG_LEN),
    };
  });
  // curvature -> physics curve (positive = right turn),
  // smoothed over five segments so the force is steady
  const dHead = path.map((pt, i) => {
    const q = path[(i + 1) % N] as PathPoint;
    let d = Math.atan2(q.tx, q.tz) - Math.atan2(pt.tx, pt.tz);
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  });
  segs.forEach((sg, i) => {
    let sum = 0;
    for (let k = -2; k <= 2; k++) sum += dHead[(i + k + N) % N] as number;
    sg.curve = clamp(-(sum / 5) / 0.03, -4.6, 4.6);
  });
  let lastChevron = -99;
  for (let i = 0; i < segs.length; i++) {
    const ahead = segs[(i + 14) % segs.length];
    const here = segs[i];
    if (ahead && here && Math.abs(ahead.curve) >= 3.2 && Math.abs(here.curve) < 1 &&
        i - lastChevron > 26) {
      here.chevron = Math.sign(ahead.curve);
      lastChevron = i;
    }
  }
  // ----- shortcuts -----
  // Two dirt cuts across the insides of the course's
  // hardest hairpins (found from the real curvature, so
  // every course gets them where they make sense), the
  // inside edge of the glide zone as an air cut, and
  // one grand cut: a longer, deeper line layered over
  // the hardest hairpin of all. Nothing marks any of
  // them — they are found by driving, not by signage.
  const shortcuts: Shortcut[] = [];
  {
    const smoothAbs = segs.map((_sg, i) => {
      let sum = 0;
      for (let k = -6; k <= 6; k++)
        sum += Math.abs((segs[(i + k + N) % N] as Segment).curve);
      return sum / 13;
    });
    const peaks: number[] = [];
    for (let tries = 0; tries < 2; tries++) {
      let best = -1, bestV = 0;
      for (let i = 34; i < N - 34; i++) {
        if (i > glideFrom - 16 && i < glideTo + 16) continue;
        if (peaks.some((pk) => Math.abs(pk - i) < N * 0.22)) continue;
        const v = smoothAbs[i] as number;
        if (v > bestV) { bestV = v; best = i; }
      }
      if (best < 0) break;
      peaks.push(best);
      const side = Math.sign((segs[best] as Segment).curve) || 1;
      shortcuts.push({
        from: Math.max(20, best - Math.floor(N * 0.035)),
        to: Math.min(N - 12, best + Math.floor(N * 0.045)),
        side, kind: "dirt",
      });
    }
    // glide cut: hold the inside of the bend in the air
    let glideCurve = 0;
    for (let i = glideFrom; i < glideTo; i++)
      glideCurve += (segs[i] as Segment).curve;
    shortcuts.push({
      from: glideFrom + 2, to: glideTo - 2,
      side: Math.sign(glideCurve) || 1, kind: "glide",
    });
    // grand cut: the course's hardest sustained bend —
    // scored by signed curvature summed over the whole
    // span, so an S-curve whose inside flips halfway
    // (ice is full of them) never wins. The line it
    // demands is the narrow band against the rail (see
    // shortcutAt), held sideways the whole way.
    {
      const W = Math.floor(N * 0.045);
      let best = -1, bestScore = 0, bestSide = 1;
      for (let i = 40 + W; i < N - 40 - W; i++) {
        if (i - W < glideTo + 6 && i + W > glideFrom - 6) continue;
        let sum = 0;
        for (let k = -W; k <= W; k++)
          sum += (segs[i + k] as Segment).curve;
        if (Math.abs(sum) > bestScore) {
          bestScore = Math.abs(sum);
          best = i;
          bestSide = Math.sign(sum) || 1;
        }
      }
      if (best >= 0)
        shortcuts.push({
          from: best - W,
          to: best + W + Math.floor(N * 0.01),
          side: bestSide, kind: "grand",
        });
    }
    shortcuts.sort((a, b) => a.from - b.from);
  }
  // ----- coins -----
  // Lines of five along the racing line's neighbourhood
  // (alternating lanes, so collecting means choosing a
  // line). No line runs down a shortcut: a trail of
  // coins would signpost exactly what is meant to stay
  // hidden, so the cuts pay in time alone.
  const coins: TrackCoin[] = [];
  {
    const lanes = [-0.55, 0.45, -0.25, 0.6, 0, -0.45, 0.3, -0.6, 0.5, -0.35];
    for (let k = 0; k < 10; k++) {
      const start = Math.floor(N * (0.04 + k * 0.095) +
        hash(k * 19 + id.length * 7) * N * 0.02);
      const lane = lanes[k] as number;
      for (let j = 0; j < 5; j++) {
        const seg = (start + j * 3) % N;
        const inGlide = seg >= glideFrom && seg < glideTo;
        const inCut = shortcuts.some((sc) =>
          sc.kind !== "glide" && seg >= sc.from - 4 && seg < sc.to + 4);
        if (inCut) continue;
        coins.push({ seg, x: lane, air: inGlide });
      }
    }
    coins.sort((a, b) => a.seg - b.seg);
  }
  // ----- jump ramps -----
  // Three ramps a lap on the straighter stretches (never
  // in the glide zone or a shortcut), lanes alternating
  // so lining one up is a choice, plus one at the exit
  // of the first dirt cut so the shortcut ends in a jump.
  // A ramp also keeps a long run before the glide zone
  // (user 2026-12-25: ジャンプ台の後グライダーがスグある
  // とかやめて): measured before this rule, emerald / ice /
  // summit had a ramp 12-24 segments before the glide,
  // so the flight landed on the glider pad itself. Now
  // the forward gap to the glide zone is at least 56
  // segments — flight (~19), a real stretch of driving
  // after touchdown, then the pad — and no ramp sits in
  // the 24 segments after the glide exit either.
  const ramps: TrackRamp[] = [];
  {
    const lanes = [-0.38, 0.38, 0];
    const fracs = [0.16, 0.4, 0.66, 0.86];
    let placed = 0;
    for (const frac of fracs) {
      if (placed >= 3) break;
      // search outward from the fraction for a calm spot
      for (let off = 0; off < N * 0.13; off += 3) {
        const seg = Math.floor(N * frac) + (off % 8 === 0 ? off : -off);
        if (seg < 30 || seg > N - 30) continue;
        const gapToGlide = ((glideFrom - seg) % N + N) % N;
        if (gapToGlide < 56) continue;
        if (seg >= glideFrom && seg < glideTo + 24) continue;
        if (shortcuts.some((sc) => sc.kind === "dirt" &&
            seg > sc.from - 12 && seg < sc.to + 12)) continue;
        if (ramps.some((r) => Math.abs(r.seg - seg) < N * 0.14)) continue;
        let bend = 0;
        for (let k = -4; k <= 10; k++)
          bend = Math.max(bend,
            Math.abs((segs[(seg + k + N) % N] as Segment).curve));
        if (bend > 2.3) continue;
        ramps.push({ seg, x: lanes[placed] as number });
        placed++;
        break;
      }
    }
    const dirtCut = shortcuts.find((sc) => sc.kind === "dirt");
    if (dirtCut && dirtCut.to + 6 < N - 20 &&
        ((glideFrom - (dirtCut.to + 4)) % N + N) % N >= 56 &&
        !(dirtCut.to + 4 >= glideFrom && dirtCut.to + 4 < glideTo + 24) &&
        ramps.every((r) => Math.abs(r.seg - (dirtCut.to + 4)) > N * 0.07))
      ramps.push({ seg: dirtCut.to + 4, x: dirtCut.side * 0.85 });
    ramps.sort((a, b) => a.seg - b.seg);
  }
  // minimap outline: the circuit itself, normalised
  const xs = path.map((pt) => pt.x), zs = path.map((pt) => pt.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const span = Math.max(maxX - minX, maxZ - minZ) || 1;
  const map = path.map((pt) => ({
    x: 0.5 + (pt.x - (minX + maxX) / 2) / span * 0.92,
    y: 0.5 + (pt.z - (minZ + maxZ) / 2) / span * 0.92,
  }));
  return {
    id, segs, len: segs.length * SEG_LEN, path,
    glideFrom, glideTo, shortcuts, coins, ramps,
    grip: layout.grip, limitMul: layout.limitMul ?? 1,
    theme: layout.theme, map,
  };
}

const trackCache = new Map<string, TrackData>();
export function trackById(id: string): TrackData {
  let track = trackCache.get(id);
  if (!track) {
    track = buildTrack(id);
    trackCache.set(id, track);
  }
  return track;
}
export const TRACK = trackById("stardust").segs;
export const TRACK_LEN = trackById("stardust").len;

// ----- course-select picture -----
// The garage stage cards draw each course as a small
// scene, not a bare outline (user 2026-12-25: コースを
// 表示するときはマップとコースアイコンみたいなので
// かいて／コースアイコンは4kで最新ゲームに負けない
// ようにして): the circuit ribbon over its own sky,
// mountains and water, the glide stretch in blue, the
// jump ramps as orange wedges, the goal checker, and
// the course's own landmark kinds (towers, houses,
// pines, crystals...) standing along the road. This
// builder is pure data in a 100x78 viewBox so the sim
// can assert every course's picture directly; race-ui
// paints it as SVG. `rich` is the top quality tiers
// (more landmarks, centre dashes, stars, a second
// water); light draws the same shape with fewer pieces.
// Shortcuts are never in the picture — hidden stays
// hidden, on the card exactly as on the minimap.
export interface CourseCardArt {
  outline: { x: number; y: number }[];
  glide: { x: number; y: number }[];
  ramps: { x: number; y: number }[];
  goal: { x: number; y: number };
  landmarks: { kind: string; x: number; y: number; s: number }[];
  mountains: { x: number; y: number; w: number; h: number }[];
  waters: { x: number; y: number; rx: number; ry: number }[];
  dashes: { x: number; y: number }[];
  stars: { x: number; y: number; r: number }[];
  sun: { x: number; y: number; r: number };
}
export function courseCardArt(
  track: TrackData, rich: boolean,
): CourseCardArt {
  const N = track.map.length;
  const pt = (i: number) => {
    const m = track.map[((i % N) + N) % N] as { x: number; y: number };
    return { x: m.x * 100, y: m.y * 78 };
  };
  const outline = track.map.map((m) => ({ x: m.x * 100, y: m.y * 78 }));
  const glide: { x: number; y: number }[] = [];
  for (let i = track.glideFrom; i <= track.glideTo; i++) glide.push(pt(i));
  const seed = track.id.length * 31 +
    track.id.charCodeAt(0) * 7 + track.id.charCodeAt(1);
  // landmarks stand just outside the ribbon, pushed away
  // from the picture centre so they never cover the road
  const kinds = track.theme.kinds;
  const count = rich ? 24 : 9;
  const landmarks: CourseCardArt["landmarks"] = [];
  for (let k = 0; k < count; k++) {
    const seg = Math.floor((k + 0.5) * N / count +
      hash(seed + k * 13) * N * 0.012);
    const base = pt(seg);
    const dx = base.x - 50, dy = base.y - 39;
    const dl = Math.hypot(dx, dy) || 1;
    const push = 5.5 + hash(seed + k * 29) * 3.5;
    landmarks.push({
      kind: kinds[Math.floor(hash(seed + k * 7) * kinds.length)] ?? "tree",
      x: clamp(base.x + dx / dl * push, 4, 96),
      y: clamp(base.y + dy / dl * push * 0.8, 6, 74),
      s: 0.75 + hash(seed + k * 41) * 0.7,
    });
  }
  const mountains: CourseCardArt["mountains"] = [];
  const mCount = rich ? 5 : 3;
  for (let k = 0; k < mCount; k++) {
    mountains.push({
      x: 6 + k * (88 / Math.max(1, mCount - 1)) +
        (hash(seed + k * 17) - 0.5) * 8,
      y: 30 + hash(seed + k * 23) * 8,
      w: 26 + hash(seed + k * 37) * 16,
      h: 17 + hash(seed + k * 43) * 11,
    });
  }
  const waters: CourseCardArt["waters"] = [{
    x: 34 + hash(seed + 3) * 32, y: 52 + hash(seed + 5) * 14,
    rx: 15 + hash(seed + 11) * 8, ry: 4.5 + hash(seed + 19) * 2,
  }];
  if (rich) waters.push({
    x: 18 + hash(seed + 53) * 64, y: 16 + hash(seed + 59) * 10,
    rx: 10 + hash(seed + 61) * 6, ry: 3 + hash(seed + 67) * 1.6,
  });
  const dashes: { x: number; y: number }[] = [];
  const dashStep = rich ? 7 : 21;
  for (let i = 0; i < N; i += dashStep) dashes.push(pt(i));
  const stars: { x: number; y: number; r: number }[] = [];
  if (rich) for (let k = 0; k < 26; k++) stars.push({
    x: 3 + hash(seed + k * 71) * 94,
    y: 2 + hash(seed + k * 73) * 26,
    r: 0.35 + hash(seed + k * 79) * 0.55,
  });
  return {
    outline, glide,
    ramps: track.ramps.map((r) => pt(r.seg)),
    goal: pt(0),
    landmarks, mountains, waters, dashes, stars,
    sun: { x: 78 + hash(seed + 83) * 12, y: 11 + hash(seed + 89) * 6, r: 4.6 },
  };
}
const segAt = (track: TrackData, dist: number): Segment => {
  const i = Math.floor(dist / SEG_LEN) % track.segs.length;
  return track.segs[(i + track.segs.length) % track.segs.length] as Segment;
};
export const curveAt = (dist: number, track: TrackData = trackById("stardust")) =>
  segAt(track, dist).curve;
// is this distance inside the course's kite glide zone?
export function inGlideZone(track: TrackData, dist: number): boolean {
  const seg = Math.floor(dist / SEG_LEN) % track.segs.length;
  const idx = (seg + track.segs.length) % track.segs.length;
  return idx >= track.glideFrom && idx < track.glideTo;
}

const segIndexAt = (track: TrackData, dist: number): number => {
  const n = track.segs.length;
  return ((Math.floor(dist / SEG_LEN) % n) + n) % n;
};
// the shortcut this kart is actually cutting right now,
// or null: on the inside dirt of a hairpin cut, holding
// the inside line through the glide zone, or threading
// the grand cut's narrow band against the rail — that
// one only counts while drifting or boosting (`active`),
// so it can never be cruised; slip wide of the band and
// the grass and the rail collect their toll instead.
// The grand cut is checked first: it overlaps the dirt
// cut on the same hairpin, and the deeper line wins.
export function shortcutAt(
  track: TrackData, dist: number, x: number, gliding: boolean,
  active = false,
): Shortcut | null {
  const idx = segIndexAt(track, dist);
  for (const sc of track.shortcuts) {
    if (sc.kind !== "grand") continue;
    if (idx < sc.from || idx >= sc.to) continue;
    const lat = x * sc.side;
    if (!gliding && active && lat > 1.18 && lat < 1.46) return sc;
  }
  for (const sc of track.shortcuts) {
    if (idx < sc.from || idx >= sc.to) continue;
    if (sc.kind === "dirt" && !gliding && x * sc.side > 0.96) return sc;
    if (sc.kind === "glide" && gliding && x * sc.side > 0.66) return sc;
  }
  return null;
}
// how much faster course progress runs on a shortcut:
// the dirt cut is the shorter way round the hairpin,
// the glide cut trims the bend in the air, and the
// grand cut — longer, deeper, sideways the whole way —
// is worth seconds a lap to whoever holds it
export const shortcutRate = (sc: Shortcut | null): number =>
  sc === null ? 1
  : sc.kind === "grand" ? 1.8
  : sc.kind === "dirt" ? 1.32 : 1.18;

// ----- the glider pad （グライダー台） -----
// Where the kite opens there is a launch pad: a blue
// deck across the whole road that rises to a lip, and
// the kart rides up it into the glide. The lip sits
// where the glide zone begins for the kart itself
// (physics reads the zone PLAYER_Z ahead), the deck
// runs GLIDE_PAD_LEN of course before it, and the
// height it gives the kart follows the same smoothstep
// the renderer draws, so wheels stay on the deck.
export const GLIDE_PAD_LEN = 1400; // course units of deck
export const GLIDE_PAD_LIFT = 0.52; // height at the lip
export const glidePadEnd = (track: TrackData): number =>
  track.glideFrom * SEG_LEN - PLAYER_Z;
export function glidePadLift(track: TrackData, dist: number): number {
  const lapDist = ((dist % track.len) + track.len) % track.len;
  let ahead = glidePadEnd(track) - lapDist;
  if (ahead > track.len / 2) ahead -= track.len;
  if (ahead < -track.len / 2) ahead += track.len;
  if (ahead <= 0 || ahead >= GLIDE_PAD_LEN) return 0;
  const u = 1 - ahead / GLIDE_PAD_LEN;
  return GLIDE_PAD_LIFT * u * u * (3 - 2 * u);
}
// the next shortcut entrance ahead within `within` dist
// units (for HUD hints and CPU line choice), or null
export function nextShortcut(
  track: TrackData, dist: number, within: number,
): { sc: Shortcut; ahead: number } | null {
  const lapDist = ((dist % track.len) + track.len) % track.len;
  let best: { sc: Shortcut; ahead: number } | null = null;
  for (const sc of track.shortcuts) {
    const entry = sc.from * SEG_LEN;
    let ahead = entry - lapDist;
    if (ahead < -SEG_LEN * 4) ahead += track.len;
    if (ahead >= -SEG_LEN * 4 && ahead < within &&
        (!best || ahead < best.ahead))
      best = { sc, ahead };
  }
  return best;
}

// centreline frame at a race distance: world position,
// unit tangent and right vector, road height and slope.
// The 3D renderer places karts and the chase camera
// with this; lateral x (road half-widths) maps along
// the right vector.
export interface TrackFrame {
  x: number; z: number; y: number;
  tx: number; tz: number; rx: number; rz: number;
  slope: number;
}
export function frameAt(track: TrackData, dist: number): TrackFrame {
  return frameAtInto(track, dist, {
    x: 0, z: 0, y: 0, tx: 0, tz: 1, rx: -1, rz: 0, slope: 0,
  });
}
// allocation-free frameAt for the render loop, which
// asks for nine frames a frame (player, camera, CPUs)
export function frameAtInto(
  track: TrackData, dist: number, out: TrackFrame,
): TrackFrame {
  const N = track.path.length;
  const f = (((dist / SEG_LEN) % N) + N) % N;
  const i0 = Math.floor(f) % N;
  const i1 = (i0 + 1) % N;
  const u = f - Math.floor(f);
  const a = track.path[i0] as PathPoint;
  const b = track.path[i1] as PathPoint;
  let tx = a.tx + (b.tx - a.tx) * u;
  let tz = a.tz + (b.tz - a.tz) * u;
  const tl = Math.hypot(tx, tz) || 1;
  tx /= tl; tz /= tl;
  out.x = a.x + (b.x - a.x) * u;
  out.z = a.z + (b.z - a.z) * u;
  out.y = a.y + (b.y - a.y) * u;
  out.tx = tx; out.tz = tz;
  out.rx = -tz; out.rz = tx;
  out.slope = (b.y - a.y) / SEG_WORLD;
  return out;
}

// ---------- race setup / physics ----------

export function createRace(
  looks: RacerLook[], seed = 1,
  opts: {
    trackId?: string; tire?: TireStats; kite?: KiteStats;
    mode?: "gp" | "ta"; ghost?: GhostData | null;
  } = {},
): RaceState {
  const track = trackById(opts.trackId ?? "stardust");
  // CPU pace, judged too weak before: the leaders now
  // run a touch over the free fox's top speed on a
  // straight (a bought character matches them), and the
  // whole pack is close enough to fight over places.
  // Their real strength is the driving below — racing
  // line, drift charge and boost, coins, shortcuts —
  // not raw speed, and nothing warps or reacts instantly.
  const skills = [1.028, 1.022, 1.016, 1.01, 1.004, 0.998, 0.992];
  // shuffle skills by seed so the strong CPU is not always
  // the same animal
  for (let i = skills.length - 1; i > 0; i--) {
    const j = Math.floor(hash(seed * 31 + i * 7) * (i + 1));
    const t = skills[i] as number;
    skills[i] = skills[j] as number;
    skills[j] = t;
  }
  const mode = opts.mode ?? "gp";
  const cpus: CpuRacer[] = mode === "ta" ? [] : skills.map((skill, i) => ({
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
    driftDir: 0,
    charge: 0,
    boostT: 0,
    boostTier: 0,
    coins: 0,
    coinDropCd: 0,
    offroadT: 0,
    shortcut: false,
    // the stronger CPUs hunt the shortcuts; the back
    // markers mostly stay on the road
    shortcutPref: clamp((skill - 0.984) * 17 +
      hash(seed * 23 + i * 13) * 0.3, 0.1, 1),
    airT: 0, airDur: 0, airH: 0,
    trickDone: false, trickQuality: 0, trickSpinT: 0,
    hopT: 0, stallT: 0,
    height: 0,
    gliding: false,
    finishedAt: 0,
  }));
  return {
    mode,
    ghost: mode === "ta" ? (opts.ghost ?? null) : null,
    recSamples: [],
    recNextAt: 0,
    looks,
    trackId: track.id,
    track,
    tire: opts.tire ?? { grip: 1, top: 1, accel: 1, offroad: 1 },
    kite: opts.kite ?? { lift: 1, speed: 1.04, handling: 1 },
    cam: { x: 0, roll: 0, fov: 1, pitch: 0 },
    phase: "countdown",
    paused: false,
    // 3-2-1 at 1.15s each (user: 始まりのカウントも
    // 早すぎる — the old 0.8s each rushed the start
    // dash timing): long enough to read each number
    // and time the rev on "2"
    countT: 3.45,
    time: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    finalLapAt: -99,
    lapBannerAt: -99,
    bgOffset: 0,
    player: {
      dist: 0, x: 0, speed: 0, angle: 0, steerVis: 0, latVel: 0,
      drifting: false, driftDir: 0, charge: 0,
      boostT: 0, boostTier: 0, offroad: false, surface: 0,
      bumpCd: 0, coins: 0, coinDropCd: 0, offroadT: 0,
      shortcut: false, grand: false,
      coinFlashT: 0, coinDelta: 0, coinDeltaAt: -99,
      airT: 0, airDur: 0, airH: 0, trickDone: false, trickQuality: 0,
      trickSpinT: 0, trickBufferT: 0, slideJump: false, slideJumpT: 0,
      sjArmT: 0, sjSurgeT: 0, sjSlowT: 0, landT: 0,
      prevTrick: false, prevDrift: false,
      hopT: 0, revving: false, revAt: -1,
      startDashTier: 0, startDashT: 0, stallT: 0,
      glidePitch: 0,
      height: 0, gliding: false, prevGliding: false, finishedAt: 0,
    },
    cpus,
    coinTakenAt: track.coins.map(() => -999),
    droppedCoins: [],
    finishPlace: 0,
    dnf: false,
    seed,
  };
}

// Escape-key pause on/off. Pausing holds the whole
// race state; stepRace returns at once while paused,
// so no time, position or standing can move, and the
// first step after resuming is an ordinary step.
export function setRacePaused(s: RaceState, paused: boolean) {
  s.paused = paused;
}

// 最初からやり直す: a fresh race on the same course
// with the same field, gear stats, ghost and seed.
// The old state is dropped unclaimed (its finish never
// happened), so no record or reward can be paid twice.
export function restartRace(s: RaceState): RaceState {
  return createRace(s.looks, s.seed, {
    trackId: s.trackId,
    tire: s.tire,
    kite: s.kite,
    mode: s.mode,
    ghost: s.ghost,
  });
}

export const chargeTier = (charge: number) =>
  charge >= 1.9 ? 3 : charge >= 1.05 ? 2 : charge >= 0.45 ? 1 : 0;

// How much of a real corner a drift is using. Kept for
// reference only: since 2026-12-19 the anti-直ドリ
// measures are gone at the user's request （直ドリ環境で
// いい） — charge and speed holding no longer scale
// with the bend, so drifting down a straight charges
// and carries speed exactly like drifting a corner.
export const driftBendAlign = (curve: number, driftDir: number) =>
  clamp((curve * driftDir - 0.15) / 1.55, 0, 1);

// where the ghost kart is at race time t (interpolated
// between its 0.1s samples; null before GO / no ghost)
export function ghostAt(
  s: RaceState, t: number = s.time,
): { dist: number; x: number; height: number; angle: number } | null {
  const g = s.ghost;
  if (!g || g.samples.length === 0) return null;
  const f = Math.max(0, t / GHOST_INTERVAL);
  const i = Math.min(g.samples.length - 1, Math.floor(f));
  const a = g.samples[i] as GhostSample;
  const b = g.samples[Math.min(g.samples.length - 1, i + 1)] as GhostSample;
  const u = Math.min(1, f - i);
  return {
    dist: a[0] + (b[0] - a[0]) * u,
    x: a[1] + (b[1] - a[1]) * u,
    height: a[2] + (b[2] - a[2]) * u,
    angle: a[3] + (b[3] - a[3]) * u,
  };
}

// seconds ahead of the ghost at the player's current
// distance (positive = winning): the ghost's clock when
// it was where you are now, minus your clock
export function ghostDelta(s: RaceState): number | null {
  const g = s.ghost;
  if (!g || g.samples.length < 2 || s.phase === "countdown") return null;
  const d = s.player.dist;
  const samples = g.samples;
  if (d <= (samples[0] as GhostSample)[0]) return null;
  let lo = 0, hi = samples.length - 1;
  if (d >= (samples[hi] as GhostSample)[0])
    return g.time - s.time;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((samples[mid] as GhostSample)[0] <= d) lo = mid; else hi = mid;
  }
  const a = samples[lo] as GhostSample;
  const b = samples[hi] as GhostSample;
  const span = Math.max(1, b[0] - a[0]);
  const ghostT = (lo + (d - a[0]) / span) * GHOST_INTERVAL;
  return ghostT - s.time;
}

// Standings follow the finish order first: a kart that
// finished earlier never ranks below a later finisher
// just because the later one kept driving and piled up
// distance past the line (measured 2026-12-22,
// sim/kart-finish-order-sim.ts — the ice course result
// showed a 101.1s finisher above a 100.7s one). Karts
// still running rank below every finisher, by distance.
export function standings(s: RaceState): { look: number; dist: number; isPlayer: boolean }[] {
  const rows = [
    { look: 0, dist: s.player.dist, isPlayer: true, finishedAt: s.player.finishedAt },
    ...s.cpus.map((c) => ({
      look: c.look, dist: c.dist, isPlayer: false, finishedAt: c.finishedAt,
    })),
  ];
  const gp = s.mode === "ta" ? ghostAt(s) : null;
  if (gp && s.looks.length > 1)
    rows.push({ look: 1, dist: gp.dist, isPlayer: false, finishedAt: 0 });
  rows.sort((a, b) => {
    if (a.finishedAt > 0 && b.finishedAt > 0)
      return a.finishedAt - b.finishedAt;
    if (a.finishedAt > 0) return -1;
    if (b.finishedAt > 0) return 1;
    return b.dist - a.dist;
  });
  return rows.map(({ look, dist, isPlayer }) => ({ look, dist, isPlayer }));
}
export const playerPlace = (s: RaceState) => {
  if (s.mode === "ta") {
    const gp = ghostAt(s);
    return gp && gp.dist > s.player.dist ? 2 : 1;
  }
  const p = s.player;
  return 1 + s.cpus.filter((c) => p.finishedAt > 0
    ? c.finishedAt > 0 && c.finishedAt < p.finishedAt
    : c.finishedAt > 0 || c.dist > p.dist).length;
};

// One course's stored TA best: the time and the whole
// ghost recording of the run that set it. A finished run
// replaces it only when it is strictly faster; a slower
// run and a time-limit DNF never overwrite the ghost, and
// a first-ever DNF creates no record at all (the limit
// time is not a best time). The server ranking applies
// the same rule to its copy (submitRaceTime).
export interface TaBestRecord {
  time: number;
  bestLap: number;
  lapTimes: number[];
  samples: GhostSample[];
  skin: string;
  kart: string;
  name: string;
  at: number;
}
// 通信の時間切れ（検査53巡目）。ランキング取得と記録
// 送信には上限がなく、回線が固まると「読み込み中…」
// 「登録中…」のまま再試行の入口もなかった。制限時間を
// 過ぎたら理由つきで失敗にし、画面側は理由を表示して
// 再試行できる。壊れた制限時間は既定値に整える。
export function netTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  const limit = Number.isFinite(ms) && ms > 0 ? ms : 8000;
  return Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("net timeout")), limit)),
  ]);
}
// 壊れた記録値（文字列・負数・NaN・壊れたサンプル）が
// 端末保存に混ざると、表示がNaNになり、run.time < prev.time
// が永遠に偽になってベストが二度と更新されなかった
// （検査45巡目）。読む側で形を整え、整わない記録は
// 「記録なし」として扱う。正常な記録はそのまま通る。
export function sanitizeTaBest(raw: unknown): TaBestRecord | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const time = r.time;
  if (typeof time !== "number" || !Number.isFinite(time) || time <= 0) return undefined;
  const num = (v: unknown, fb: number) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? v : fb;
  const lapTimes = Array.isArray(r.lapTimes)
    ? r.lapTimes.filter((v): v is number =>
        typeof v === "number" && Number.isFinite(v) && v > 0)
    : [];
  const samples: GhostSample[] = Array.isArray(r.samples)
    ? r.samples.filter((v): v is GhostSample =>
        Array.isArray(v) && v.length >= 4 &&
        v.slice(0, 4).every((n) => typeof n === "number" && Number.isFinite(n)))
        .map((v) => [v[0], v[1], v[2], v[3]] as GhostSample)
    : [];
  return {
    time,
    bestLap: num(r.bestLap, lapTimes.length ? Math.min(...lapTimes) : time / RACE_LAPS),
    lapTimes,
    samples,
    skin: typeof r.skin === "string" ? r.skin : "akagitsune",
    kart: typeof r.kart === "string" ? r.kart : "standard",
    name: typeof r.name === "string" ? r.name : "",
    at: typeof r.at === "number" && Number.isFinite(r.at) ? r.at : 0,
  };
}
export function taBestUpdate(
  prev: TaBestRecord | undefined,
  run: TaBestRecord & { dnf: boolean },
): { isBest: boolean; best: TaBestRecord | undefined } {
  const cleanPrev = sanitizeTaBest(prev);
  // 記録0・負数・NaNの完走は記録として残さない（検査61巡目）:
  // 0秒がベストになると以後どの記録も更新できなくなる
  const cleanRun = run.dnf ? undefined : sanitizeTaBest(run);
  const isBest = !!cleanRun && (!cleanPrev || cleanRun.time < cleanPrev.time);
  if (!isBest || !cleanRun) return { isBest: false, best: cleanPrev };
  return { isBest, best: cleanRun };
}

// タイム表示（検査61巡目）。59.999秒をそのまま丸めると
// 「0:60.00」になり、表示と実タイムが食い違った。
// 1/100秒へ丸めてから分へ繰り上げる。壊れた値は0表示。
export function raceTimeText(sec: number): string {
  const clean = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const centi = Math.round(clean * 100);
  const m = Math.floor(centi / 6000);
  const ss = Math.floor((centi - m * 6000) / 100);
  const cc = centi - m * 6000 - ss * 100;
  return `${m}:${String(ss).padStart(2, "0")}.${String(cc).padStart(2, "0")}`;
}

// coin reward by finishing place, scaled by how deep into
// the tower the player has cleared so it stays a pleasant
// side income and never rivals the athletic loop
export function raceReward(place: number, clearedCount: number): number {
  // 順位・クリア数の端と壊れた値でも報酬は有限に保つ
  // （検査61巡目: NaNが報酬へ混ざると所持が壊れる）
  const p = Number.isFinite(place) && place >= 1
    ? Math.min(8, Math.floor(place)) : 8;
  const cleared = Number.isFinite(clearedCount)
    ? clamp(Math.floor(clearedCount), 0, 5) : 0;
  const base = [12000, 8000, 5600, 4000, 2800, 2000, 1400, 1000][p - 1] ?? 1000;
  return Math.round(base * Math.pow(2, cleared));
}

// ----- coins -----
// One pickup rule for everyone: drive through a coin
// (close in course distance and lateral x, at its
// height) and it is yours, up to COIN_MAX. Track coins
// reappear after COIN_RESPAWN seconds. A hard bump or
// a spell on the grass knocks coins loose onto the
// road behind you, where anyone can scoop them up.
interface CoinHolder {
  dist: number; x: number; height: number; gliding: boolean;
  coins: number; coinDropCd: number;
}
function collectCoins(s: RaceState, h: CoinHolder): number {
  if (h.coins >= COIN_MAX) return 0;
  const len = s.track.len;
  const lapDist = ((h.dist % len) + len) % len;
  let gained = 0;
  for (let i = 0; i < s.track.coins.length; i++) {
    if (h.coins >= COIN_MAX) break;
    if (s.time - (s.coinTakenAt[i] as number) < COIN_RESPAWN) continue;
    const coin = s.track.coins[i] as TrackCoin;
    let diff = coin.seg * SEG_LEN - lapDist;
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
    if (Math.abs(diff) > 250 || Math.abs(h.x - coin.x) > 0.22) continue;
    if (coin.air ? h.height < 0.4 : h.height > 0.55) continue;
    s.coinTakenAt[i] = s.time;
    h.coins++;
    gained++;
  }
  for (let i = s.droppedCoins.length - 1; i >= 0; i--) {
    if (h.coins >= COIN_MAX) break;
    const d = s.droppedCoins[i] as RaceState["droppedCoins"][number];
    if (s.time < d.at + 0.9 || s.time > d.expires) continue;
    if (Math.abs(d.dist - h.dist) > 250 || Math.abs(h.x - d.x) > 0.22)
      continue;
    if (d.air ? h.height < 0.4 : h.height > 0.55) continue;
    s.droppedCoins.splice(i, 1);
    h.coins++;
    gained++;
  }
  return gained;
}
function dropCoins(s: RaceState, h: CoinHolder, count: number): number {
  if (h.coins <= 0 || h.coinDropCd > 0) return 0;
  const lost = Math.min(count, h.coins);
  h.coins -= lost;
  h.coinDropCd = 2.5;
  for (let i = 0; i < lost; i++) {
    s.droppedCoins.push({
      dist: h.dist - 260 - i * 190,
      x: clamp(h.x + (i - (lost - 1) / 2) * 0.24, -1.3, 1.3),
      air: h.gliding,
      at: s.time,
      expires: s.time + 14,
    });
  }
  return lost;
}

export function stepRace(s: RaceState, input: RaceInput, dtRaw: number) {
  if (s.paused) return;
  // NaNはclampをすり抜けて距離・時刻を全部NaNにし、
  // 次のコマで落ちる（検査70巡目）。壊れた間隔は
  // 進めない1コマとして扱う
  const dt = Number.isFinite(dtRaw) ? clamp(dtRaw, 0, 1 / 20) : 0;
  const p = s.player;

  if (s.phase === "countdown") {
    s.countT -= dt;
    // the start dash, the kart-race way: hold trick (↑)
    // or drift to rev on the grid. Start holding as "2"
    // shows (countT 2.3..1.15) and keep holding to GO
    // for a rocket launch; start at "3" (countT over
    // 2.3) and the engine floods — a stall.
    // Letting go resets the rev, so an early hold can
    // still be saved by releasing and re-pressing on 2.
    // No false start and no charge jump: the kart does
    // not move until GO either way.
    const rev = input.trick || input.drift;
    if (rev && !p.revving) p.revAt = Math.max(0, s.countT);
    if (!rev) p.revAt = -1;
    p.revving = rev;
    p.prevTrick = input.trick;
    p.prevDrift = input.drift;
    // smoothed like racing: a raw +-1 snap here rolled the
    // body in one step on every tap before GO
    p.steerVis += (((input.right ? 1 : 0) - (input.left ? 1 : 0)) - p.steerVis) *
      (1 - Math.exp(-dt * 20));
    p.angle += (p.steerVis * 0.12 - p.angle) * Math.min(1, dt * 8);
    if (s.countT <= 0) {
      s.phase = "racing";
      s.countT = 0;
      p.startDashT = 1.6;
      if (p.revving && p.revAt > 2.3) {
        // revved from "3": flooded engine, coughing smoke
        p.startDashTier = -1;
        p.stallT = 0.95;
      } else if (p.revving && p.revAt > 1.15) {
        // held from "2": the perfect rocket start
        p.startDashTier = 2;
        p.boostTier = 2;
        p.boostT = 1.15;
        p.speed = MAX_SPEED * 0.5;
        p.sjArmT = p.boostT + 0.3; // launch boost -> drift window
      } else if (p.revving) {
        // grabbed it late, on "1": a smaller launch
        p.startDashTier = 1;
        p.boostTier = 1;
        p.boostT = 0.8;
        p.speed = MAX_SPEED * 0.38;
        p.sjArmT = p.boostT + 0.3; // launch boost -> drift window
      }
      // the CPUs play the same game: most launch with a
      // small dash, a few nail it, one in eight stalls
      for (const c of s.cpus) {
        const roll = hash(s.seed * 7 + c.phase * 13);
        if (roll < 0.12) c.stallT = 0.85;
        else if (roll < 0.27) {
          c.boostTier = 2;
          c.boostT = 1.05;
          c.speed = MAX_SPEED * 0.46;
        } else if (roll < 0.72) {
          c.boostTier = 1;
          c.boostT = 0.75;
          c.speed = MAX_SPEED * 0.35;
        }
      }
    }
    return;
  }
  if (s.phase === "finished") {
    // coast to a stop under the confetti
    p.speed = Math.max(0, p.speed - 2000 * dt);
    p.dist += p.speed * dt;
    p.angle += (0 - p.angle) * Math.min(1, dt * 4);
    for (const c of s.cpus) {
      c.speed = Math.max(0, c.speed - 1800 * dt);
      c.dist += c.speed * dt;
    }
    return;
  }

  s.time += dt;
  // TA ghost recording: one sample every 0.1s of race
  // time, aligned to the clock the ghost replays on
  if (s.mode === "ta") {
    while (s.time >= s.recNextAt) {
      s.recSamples.push([
        Math.round(p.dist),
        Math.round(p.x * 1000) / 1000,
        Math.round(p.height * 1000) / 1000,
        Math.round(p.angle * 1000) / 1000,
      ]);
      s.recNextAt += GHOST_INTERVAL;
    }
  }
  p.startDashT = Math.max(0, p.startDashT - dt);
  p.hopT = Math.max(0, p.hopT - dt);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const me = s.looks[0] as RacerLook;
  const topSpeed = MAX_SPEED * me.topSpeed * s.tire.top *
    coinBoost(p.coins);
  const speedPct = p.speed / MAX_SPEED;
  const curve = curveAt(p.dist + PLAYER_Z, s.track);
  const grip = s.track.grip * s.tire.grip;

  // ----- kite glide zone -----
  // Over the gorge / river stretch the kite opens by
  // itself: the kart lifts, the kite's speed takes
  // over, steering answers in the air, and drifting
  // pauses (the charge is kept, not spent). No items,
  // no charge jump — just the wing and the wind.
  const zone = inGlideZone(s.track, p.dist + PLAYER_Z);
  p.gliding = zone && p.speed > MAX_SPEED * 0.4;
  // leaving the kite zone at speed is an acceleration
  // like any other: it opens the same hidden window
  if (p.prevGliding && !p.gliding && p.speed > MAX_SPEED * 0.55)
    p.sjArmT = Math.max(p.sjArmT, 1.1);
  p.prevGliding = p.gliding;
  if (p.gliding && p.drifting) {
    p.drifting = false;
    p.driftDir = 0;
  }
  if (p.gliding) p.airT = 0; // the kite takes over from a jump

  // ----- jump ramps + JA (jump action) -----
  // Hit a ramp at speed and the kart flies for about a
  // second. JA timing is the moment of leaving the
  // ramp lip: press trick (↑ / トリック button, or a
  // fresh drift press) right as the kart leaves — or a
  // breath before the lip — for the strongest landing
  // boost; the later in the flight, the weaker it gets.
  // Land without a JA and the landing scrubs a little
  // speed instead. Hidden technique, in sequence:
  // a boost (ramp landing, mini-turbo) -> start a
  // drift (no charge needed) -> the kart surges
  // briefly -> then slows a little to pay for it.
  // Nothing in the UI names or hints at it.
  p.trickSpinT = Math.max(0, p.trickSpinT - dt);
  p.slideJumpT = Math.max(0, p.slideJumpT - dt);
  p.sjArmT = Math.max(0, p.sjArmT - dt);
  p.landT = Math.max(0, p.landT - dt);
  if (p.airT <= 0 && !p.gliding && p.speed > MAX_SPEED * 0.45) {
    const travel = p.speed * dt;
    const len = s.track.len;
    const lapDist = ((p.dist % len) + len) % len;
    for (const ramp of s.track.ramps) {
      let ahead = ramp.seg * SEG_LEN - lapDist;
      if (ahead < -len / 2) ahead += len;
      if (ahead >= 0 && ahead <= travel + 60 &&
          Math.abs(p.x - ramp.x) < 0.36) {
        p.airDur = 0.82 + speedPct * 0.38;
        p.airT = p.airDur;
        p.trickDone = false;
        p.trickQuality = 0;
        // JA pressed a breath before the lip is the
        // perfect timing: full quality
        if (p.trickBufferT > 0) {
          p.trickDone = true;
          p.trickQuality = 1;
          p.trickSpinT = 0.5;
          p.trickBufferT = 0;
        }
        // leaving the ramp mid-drift arms the hidden
        // landing surge (charge carries through the air)
        p.slideJump = p.drifting;
        if (p.drifting) {
          p.drifting = false;
          p.driftDir = 0;
        }
        break;
      }
    }
  }
  const trickPressed =
    (input.trick && !p.prevTrick) || (input.drift && !p.prevDrift);
  p.prevTrick = input.trick;
  p.prevDrift = input.drift;
  p.trickBufferT = Math.max(0, p.trickBufferT - dt);
  if (trickPressed && p.airT <= 0 && !p.gliding)
    p.trickBufferT = 0.2;
  if (p.airT > 0) {
    const phase = 1 - p.airT / Math.max(0.01, p.airDur);
    if (trickPressed && !p.trickDone && phase < 0.98) {
      p.trickDone = true;
      // JA quality is highest at the lip (phase 0) and
      // fades through the flight; a late press still
      // earns a small landing boost
      p.trickQuality = clamp(1 - phase * 1.35, 0.25, 1);
      p.trickSpinT = 0.5;
    }
    p.airT -= dt;
    const phaseNow = clamp(1 - p.airT / Math.max(0.01, p.airDur), 0, 1);
    p.airH = Math.sin(phaseNow * Math.PI) * 1.15;
    if (p.airT <= 0) {
      p.airH = 0;
      p.landT = 0.55;
      if (p.trickDone) {
        p.boostTier = p.trickQuality >= 0.72 ? 2 : 1;
        p.boostT = Math.max(p.boostT, 0.55 + p.trickQuality * 0.55);
        p.speed = Math.min(
          MAX_SPEED * (1.24 + 0.09 * p.boostTier),
          p.speed + 260 + p.trickQuality * 300,
        );
        p.sjArmT = 1.1; // boost -> drift window opens
      } else {
        p.speed *= 0.975;
        // the ramp itself is the acceleration: landing
        // and drifting straight away still counts, trick
        // or not — no charge needed on that drift
        p.sjArmT = 1.1;
      }
      // drift+steer held through touchdown drops
      // straight back into the drift, charge kept. That
      // drift right after the landing boost is exactly
      // the hidden sequence, so the surge fires here.
      if (input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.3) {
        p.drifting = true;
        p.driftDir = steer;
        p.charge = Math.min(3, Math.max(p.charge, 0.1) +
          (p.slideJump ? 0.12 : 0));
        p.hopT = 0.22;
        if (p.sjArmT > 0) {
          p.sjArmT = 0;
          p.sjSurgeT = 0.5;
          p.sjSlowT = 0;
          p.speed = Math.min(MAX_SPEED * 1.42, p.speed * 1.06 + 120);
        }
      }
      p.slideJump = false;
      p.trickDone = false;
    }
  } else {
    p.airH = 0;
  }
  // glider pitch, the classic way: hold ↓ to dive
  // (lower and faster), hold ↑ to climb (higher and
  // slower), let go to cruise. Trading height for
  // speed on the exit is the whole skill of the zone.
  const glidePitchTarget = !p.gliding ? 0
    : input.brake ? -1 : input.trick ? 1 : 0;
  p.glidePitch += clamp(glidePitchTarget - p.glidePitch, -dt * 3.2, dt * 3.2);
  const heightTarget = p.gliding
    ? s.kite.lift * (1 + p.glidePitch * 0.38)
    : 0;
  if (p.airT > 0) p.height = p.airH;
  else {
    p.height += clamp(heightTarget - p.height, -dt * 1.5, dt * 1.1);
    // riding up the glider pad: the deck is solid, so
    // the kart follows it exactly until the lip, where
    // the kite (or the drop to the bridge) takes over
    const pad = glidePadLift(s.track, p.dist);
    if (pad > p.height) p.height = pad;
  }

  // ----- drift: the heart of the race -----
  // Press drift while steering at speed and the kart
  // breaks loose at once — big slip angle, smoke, charge
  // climbing. Keep holding to charge deeper; release to
  // fire the boost. Counter-steering softens the slide
  // but keeps the drift (and charges slower), so S-curves
  // can be threaded without dropping the charge.
  if (!p.drifting && !p.gliding && p.airT <= 0 && p.stallT <= 0 && input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.3) {
    p.drifting = true;
    p.driftDir = steer;
    p.charge = Math.max(p.charge, 0.02);
    p.hopT = 0.22; // the little hop as the kart breaks loose
    // hidden sequence: boost -> drift (no charge
    // needed) -> surge -> slight slowdown
    if (p.sjArmT > 0) {
      p.sjArmT = 0;
      p.sjSurgeT = 0.5;
      p.sjSlowT = 0;
      p.speed = Math.min(MAX_SPEED * 1.42, p.speed * 1.06 + 120);
    }
  }
  if (p.drifting) {
    if (!input.drift || p.speed < MAX_SPEED * 0.24) {
      const tier = chargeTier(p.charge);
      if (tier > 0) {
        p.boostTier = tier;
        // blue is a snap, orange a real shove, purple a
        // long burn: the tier you release is the reward.
        // Durations/kick raised 2026-12-22 and again
        // 2026-12-26: the steering/accel response pass
        // sped the no-drift beginner up more than the
        // drifting driver, squeezing the drift advantage
        // under the 10% band on stardust/emerald — the
        // release payoff, not the charge rate, carries
        // the difference back
        // the release bites by grip: on ice the same
        // charge buys a shorter, softer shove, which is
        // what keeps the slippery course's drift
        // advantage inside the same band as the planted
        // ones instead of running away past 20%
        const gripBite = clamp(0.55 + 0.45 * grip, 0.9, 1.05);
        p.boostT = ([0, 1.02, 1.68, 2.35][tier] as number) * gripBite;
        p.speed = Math.min(
          MAX_SPEED * (1.24 + 0.09 * tier),
          p.speed + (460 + p.charge * 285) * gripBite,
        );
        p.sjArmT = p.boostT + 0.3; // boost -> drift window
      }
      p.drifting = false;
      p.driftDir = 0;
      p.charge = 0;
    } else {
      // steering into the drift charges fastest (and
      // tightens the line below); counter-steering
      // widens the arc and charges slower, so S-curves
      // can be threaded without dropping the charge.
      // No bend gating: a straight charges at the same
      // rate as a corner （直ドリ環境, user 2026-12-19).
      const withDir = steer === p.driftDir ? 1.3 : steer === 0 ? 0.9 : 0.55;
      // charge builds slower (user: ドリフトの貯まるのが
      // 早すぎる): steering into it, blue at ~0.95s,
      // orange ~2.2s, purple ~4.0s of held drift — a
      // tier is a corner committed to, not a tap. The
      // straight charges at the same rate as a corner
      // （直ドリ環境, unchanged).
      // cg-latency-0436: charge rate has no curve term at
      // all — a straight charges at exactly the corner
      // rate （直線ドリフト同充電； anti-直ドリ stays abolished)
      p.charge = Math.min(
        3,
        p.charge + dt * 0.37 *
          withDir * (0.85 + 0.15 * Math.max(grip, 0.9)),
      );
    }
  }

  // ----- speed -----
  // surfaces: asphalt, then the brown dirt shoulder
  // (|x| 1.02..1.38, drawn as its own band), then grass
  // out to the rail. Dirt drags you to ~62% (times tire
  // and character dirt speed), grass to ~38%; a boost
  // mostly punches through dirt and softens grass, so
  // firing the boost to escape the shoulder is a real
  // play. The packed dirt of a shortcut is firmer, and
  // cutting it runs course progress faster (below).
  const cut = shortcutAt(s.track, p.dist + PLAYER_Z, p.x, p.gliding,
    p.drifting || p.boostT > 0);
  p.shortcut = cut !== null;
  p.grand = cut?.kind === "grand";
  const ax = Math.abs(p.x);
  p.surface = p.gliding || p.airT > 0 || ax <= 1.02 ? 0 : ax <= 1.38 ? 1 : 2;
  p.offroad = p.surface > 0;
  let target = topSpeed;
  // inertia (user: 慣性などの概念もつけてリアリティーを
  // 上げて): mass resists every speed change. A heavy
  // kart accelerates and brakes slower and carries its
  // speed through a lift; a light one answers at once
  // and sheds speed just as fast. Engine force also
  // fades as speed climbs toward the top, so the last
  // stretch to top speed takes real time.
  const mass = Math.max(0.72, Math.min(1.55, me.weight));
  let accel = 1750 * me.accel * s.tire.accel / Math.sqrt(mass);
  // drifting carries full speed everywhere, straight
  // included （直ドリ環境）
  if (p.gliding) {
    // diving trades height for speed, climbing the
    // reverse; a boost earned before the zone still
    // ticks down while the kite carries it
    target = topSpeed * s.kite.speed * me.glide *
      (1 - p.glidePitch * 0.11);
    accel = 2150 * me.accel / Math.sqrt(mass);
    if (p.boostT > 0) {
      p.boostT -= dt;
      target *= 1.1;
      if (p.boostT <= 0) p.boostTier = 0;
    }
  } else if (p.boostT > 0) {
    p.boostT -= dt;
    target = topSpeed * (1.24 + 0.09 * p.boostTier);
    accel = 2600 * me.accel / Math.sqrt(mass);
    if (p.boostT <= 0) p.boostTier = 0;
  } else if (p.drifting) {
    // drifting holds full top speed, straight included
    target = topSpeed;
    accel = 1950 * me.accel / Math.sqrt(mass);
  }
  if (p.grand) {
    // the grand cut's deep line is packed hard: while
    // you hold the band sideways the drag barely bites,
    // even where the band crosses the grass verge.
    // Slip out of the band and the full toll returns
    target = Math.min(target, MAX_SPEED *
      (p.boostT > 0 ? 1.12 : 0.98) * s.tire.offroad * me.dirt);
  } else if (p.surface === 1) {
    // drifting across the dirt is proper rally driving:
    // the drag mostly lets go while the kart is sideways
    const cap = MAX_SPEED *
      (p.boostT > 0 ? 0.98 : p.drifting ? 0.92
        : p.shortcut ? 0.7 : 0.62) *
      s.tire.offroad * me.dirt;
    target = Math.min(target, cap);
    if (p.boostT <= 0 && !p.drifting)
      accel = Math.max(accel, 2600 / s.tire.offroad);
  } else if (p.surface === 2) {
    const cap = MAX_SPEED *
      (p.boostT > 0 ? 0.62 : p.drifting ? 0.58 : 0.38) *
      s.tire.offroad * me.dirt;
    target = Math.min(target, cap);
    if (p.boostT <= 0 && !p.drifting)
      accel = Math.max(accel, 3200 / s.tire.offroad);
  }
  // hidden surge after a drifted ramp landing: half a
  // second of extra acceleration on top of whatever
  // boost is running, then ~0.8s slightly slower than
  // normal before it settles. Net gain is small and
  // only for drivers who find it.
  if (p.sjSurgeT > 0) {
    p.sjSurgeT -= dt;
    target *= 1.13;
    accel = Math.max(accel, 4200 * me.accel);
    if (p.sjSurgeT <= 0) p.sjSlowT = 0.8;
  } else if (p.sjSlowT > 0) {
    p.sjSlowT -= dt;
    target *= 0.93;
    accel = Math.max(accel, 2400 * me.accel);
  }
  if (input.brake && !p.gliding) {
    // brakes bite progressively and mass carries the
    // kart: a full stop from top speed takes about a
    // second, longer for a heavy kart, never instant
    target = 0;
    accel = 4300 / mass;
  }
  if (p.stallT > 0) {
    // flooded engine at the start: the kart coughs and
    // shakes in place until it catches
    p.stallT -= dt;
    target = 0;
    accel = 9000;
  }
  // engine fade near the target + drag: approaching
  // top speed eases in, and overspeed from a boost
  // bleeds off under air drag instead of snapping back
  const speedGap = target - p.speed;
  const effAccel = speedGap > 0
    ? accel * (0.6 + 0.4 * Math.min(1, speedGap / (MAX_SPEED * 0.55)))
    : accel * (input.brake || p.stallT > 0 ? 1
        : 0.55 + 0.45 * Math.min(1, -speedGap / (MAX_SPEED * 0.4)));
  p.speed += clamp(speedGap, -effAccel * dt, effAccel * dt);
  p.speed = Math.max(0, p.speed);

  // ----- lateral movement -----
  // No steering help of any kind (user 2026-12-20):
  // nothing pulls the kart toward the road centre,
  // nothing straightens it when the stick is released,
  // and no state (drift, kite, air) quietly cancels
  // the curve's outward throw. Lateral velocity is
  // plain inertia — the stick accelerates it sideways,
  // only counter-steering (or the wall, or slowing
  // down) takes it away, and a heavier kart answers
  // slower and carries its slide longer. Releasing
  // the stick mid-swerve keeps the full sideways
  // motion; the driver stops it, nobody else does.
  const handling = me.handling * (p.gliding ? s.kite.handling : grip);
  // cg-kart-controls-1226: the response the driver feels
  // first is how fast the nose and the sideways velocity
  // answer the stick. Measured before: nose 0.10rad at
  // 0.133s, wheel visual 80% at 0.150s — the kart read as
  // thinking about it (user 2026-12-25: 操作感が悪すぎる).
  // The stick now bites harder at every speed and the
  // nose follows at rate 11-13/s instead of 6.5-7.5/s.
  // Still no assist: nothing centres the kart, releasing
  // the stick keeps the slide, counter-steering by hand
  // is what stops it — the hand is just stronger now.
  const speedLat = 0.45 + 0.55 * Math.min(1, speedPct);
  // sideways acceleration from the stick alone. While
  // drifting the yawed kart also pulls toward the
  // drift side for as long as the drift button is
  // held, and counter-steering outweighs that pull,
  // so the arc can be widened or reversed by hand.
  // ジャンプ台の空中では操舵できない（検査33巡目:
  // 半分効いていたのを0にした）。滑空（カイト）は
  // 空中でも操舵できる別物。ドリフトの横滑り自体は
  // 慣性として残るが、スティック入力は空中で無効。
  const airSteer = p.airT > 0 && !p.gliding ? 0 : steer;
  const latAccel = p.drifting
    ? (p.driftDir * 3.6 + airSteer * 4.8) * speedLat *
      (0.85 + 0.15 * grip) / Math.sqrt(me.weight)
    : airSteer * 8.8 * speedLat * handling /
      Math.sqrt(me.weight);
  // the stick cannot push sideways speed past what
  // the tires / kite can carry; inertia already past
  // the cap (a boost fading, a bump) is left alone
  const latCap = (p.drifting ? 1.35 : 1.7 * handling) *
    Math.max(0.3, Math.min(1.15, speedPct));
  const latNext = p.latVel + latAccel * dt;
  p.latVel = latAccel > 0
    ? Math.min(latNext, Math.max(p.latVel, latCap))
    : latAccel < 0
      ? Math.max(latNext, Math.min(p.latVel, -latCap))
      : latNext;
  // the curve throws the kart outward into the same
  // lateral velocity, at the same strength drifting,
  // gliding or airborne — answering it is the
  // driver's job, with the stick or the drift
  p.latVel -= curve * speedPct * speedPct * dt *
    0.96 / Math.sqrt(me.weight) / grip;
  // sideways motion is part of the kart's velocity:
  // as forward speed falls (braking, grass, a stall)
  // the sideways part falls with it, so a stopped
  // kart does not keep sliding across the road
  const velCap = 1.65 * Math.min(1.2, speedPct);
  p.latVel = clamp(p.latVel, -velCap, velCap);
  p.x += p.latVel * dt;
  if (Math.abs(p.x) > 1.5) {
    // the guardrail is a wall, not a guide: it stops
    // the kart at the rail, kills the sideways motion
    // into it and scrubs speed by the impact. It gives
    // back no inward velocity — leaving the rail is
    // the driver's own steering
    const impact = Math.abs(p.latVel);
    p.x = Math.sign(p.x) * 1.5;
    if (Math.sign(p.latVel) === Math.sign(p.x)) {
      p.latVel = 0;
      p.speed *= 1 - Math.min(0.18, impact * 0.09);
    }
  }
  // the wheel and the kart's nose follow the input with a
  // fast exponential (rate 20/s wheel, 11-13/s nose): raw
  // +-1 made the body roll jump in one step on every tap,
  // which read as the kart shaking (2026-12-23 video),
  // but the old 12/s + 6.5/s pairing left the nose a
  // visible beat behind the stick (2026-12-25 verdict)
  p.steerVis += (steer - p.steerVis) * (1 - Math.exp(-dt * 20));
  const angleTarget = p.drifting
    ? p.driftDir * 0.62
    : clamp(p.latVel * 0.34 + steer * 0.16, -0.55, 0.55);
  p.angle += (angleTarget - p.angle) *
    (1 - Math.exp(-dt * (p.drifting ? 13 : 11) / Math.sqrt(me.weight)));

  // on a shortcut the same speed covers more course:
  // the cut is shorter than the road it replaces
  p.dist += p.speed * dt * shortcutRate(cut);
  s.bgOffset += curve * speedPct * dt * 0.0016;

  // ----- coins: pick up, and drop on a course-out -----
  p.coinDropCd = Math.max(0, p.coinDropCd - dt);
  p.coinFlashT = Math.max(0, p.coinFlashT - dt);
  const gained = collectCoins(s, p);
  if (gained > 0) {
    p.coinFlashT = 0.7;
    p.coinDelta = gained;
    p.coinDeltaAt = s.time;
  }
  if (p.surface === 2 && p.speed > MAX_SPEED * 0.3) {
    p.offroadT += dt;
    if (p.offroadT > 0.55) {
      const lost = dropCoins(s, p, 2);
      if (lost > 0) {
        p.coinDelta = -lost;
        p.coinDeltaAt = s.time;
        p.coinFlashT = 0.7;
      }
      p.offroadT = 0;
    }
  } else {
    p.offroadT = 0;
  }
  // dropped coins nobody scooped up fade away
  for (let i = s.droppedCoins.length - 1; i >= 0; i--) {
    if (s.time > (s.droppedCoins[i] as { expires: number }).expires)
      s.droppedCoins.splice(i, 1);
  }

  // ----- chase camera -----
  // Comfort first （カメラの動きが気持ち悪い）: no roll
  // at all, no FOV breathing with speed/boost, almost
  // no pitch over hills, and the lateral follow is
  // tight so the kart stays near the frame centre
  // instead of swinging across it while the camera
  // lags behind. The road moves; the kart and the
  // horizon stay put.
  const cam = s.cam;
  // exact exponential follow (rate 10/s, 90% in ~230ms):
  // the old dt*7 lerp took ~320ms to catch a lane change
  // and its effective rate drifted with the step size
  cam.x += (p.x * 0.98 - cam.x) * (1 - Math.exp(-dt * 10));
  cam.roll = 0;
  cam.fov = 1;
  const segHere = segAt(s.track, p.dist + PLAYER_Z);
  const slope = (segHere.p2.y - segHere.p1.y) / SEG_LEN;
  cam.pitch += (clamp(slope * 0.12, -0.015, 0.015) - cam.pitch) *
    Math.min(1, dt * 1.2);

  // ----- CPU racers -----
  // Real driving, not a speed multiplier on rails: they
  // read the curve ahead, take the inside line, drift
  // through hard bends charging the same tiers the
  // player does, fire the boost on exit, hunt coins,
  // cut the shortcuts, and steer around karts in front.
  // Every decision goes through a velocity-limited lane
  // change, so nothing reacts instantly or warps; the
  // only help is mild rubber-banding far from the pack.
  for (const c of s.cpus) {
    const cLook = s.looks[c.look] as RacerLook;
    const curveNow = curveAt(c.dist + PLAYER_Z, s.track);
    const curveMid = curveAt(c.dist + PLAYER_Z + 1500, s.track);
    const curveFar = curveAt(c.dist + PLAYER_Z + 3200, s.track);
    c.gliding = inGlideZone(s.track, c.dist + PLAYER_Z) &&
      c.speed > MAX_SPEED * 0.4;
    if (c.gliding) c.airT = 0;
    // jump ramps: launch, trick mid-flight (better CPUs
    // time it better), landing boost — same rules as you
    c.trickSpinT = Math.max(0, c.trickSpinT - dt);
    if (c.airT <= 0 && !c.gliding && c.speed > MAX_SPEED * 0.45) {
      const travel = c.speed * dt;
      const len = s.track.len;
      const lapDist = ((c.dist % len) + len) % len;
      for (const ramp of s.track.ramps) {
        let ahead = ramp.seg * SEG_LEN - lapDist;
        if (ahead < -len / 2) ahead += len;
        if (ahead >= 0 && ahead <= travel + 60 &&
            Math.abs(c.x - ramp.x) < 0.36) {
          c.airDur = 0.82 + (c.speed / MAX_SPEED) * 0.38;
          c.airT = c.airDur;
          c.trickDone = false;
          c.trickQuality = 0;
          if (c.drifting) {
            // SJ for CPUs too: charge carries through
            c.drifting = false;
            c.driftDir = 0;
          }
          break;
        }
      }
    }
    if (c.airT > 0) {
      const phase = 1 - c.airT / Math.max(0.01, c.airDur);
      if (!c.trickDone && phase > 0.05 &&
          hash(c.phase * 57 + Math.floor(c.dist / 9000)) <
            0.35 + (c.skill - 0.99) * 9) {
        c.trickDone = true;
        c.trickQuality = clamp(
          0.45 + (c.skill - 0.99) * 7 +
            hash(c.phase * 31 + c.dist * 0.001) * 0.25, 0.2, 1);
        c.trickSpinT = 0.5;
      }
      c.airT -= dt;
      const phaseNow = clamp(1 - c.airT / Math.max(0.01, c.airDur), 0, 1);
      c.airH = Math.sin(phaseNow * Math.PI) * 1.15;
      if (c.airT <= 0) {
        c.airH = 0;
        if (c.trickDone) {
          c.boostTier = c.trickQuality >= 0.72 ? 2 : 1;
          c.boostT = Math.max(c.boostT, 0.55 + c.trickQuality * 0.55);
          c.speed = Math.min(
            MAX_SPEED * (1.22 + 0.07 * c.boostTier),
            c.speed + 240 + c.trickQuality * 280,
          );
        } else {
          c.speed *= 0.975;
        }
        c.trickDone = false;
      }
    } else {
      c.airH = 0;
    }
    if (c.airT > 0) c.height = c.airH;
    else {
      c.height += clamp((c.gliding ? 1 : 0) - c.height,
        -dt * 1.5, dt * 1.1);
      const pad = glidePadLift(s.track, c.dist);
      if (pad > c.height) c.height = pad;
    }
    const cCut = shortcutAt(s.track, c.dist + PLAYER_Z, c.x, c.gliding,
      c.drifting || c.boostT > 0);
    c.shortcut = cCut !== null;
    c.coinDropCd = Math.max(0, c.coinDropCd - dt);

    // ----- drift charge, same rules as the player -----
    c.hopT = Math.max(0, c.hopT - dt);
    if (!c.drifting && !c.gliding && c.airT <= 0 && c.stallT <= 0 && Math.abs(curveMid) > 1.65 &&
        c.speed > MAX_SPEED * 0.5) {
      c.drifting = true;
      c.driftDir = Math.sign(curveMid) || 1;
      c.charge = Math.max(c.charge, 0.02);
      c.hopT = 0.22;
    }
    if (c.drifting) {
      if (c.gliding || c.speed < MAX_SPEED * 0.3 ||
          (Math.abs(curveMid) < 0.85 && c.charge > 0.4) ||
          c.charge >= 2.7) {
        const tier = chargeTier(c.charge);
        if (tier > 0 && !c.gliding) {
          c.boostTier = tier;
          c.boostT = [0, 0.75, 1.2, 1.75][tier] as number;
          c.speed = Math.min(
            MAX_SPEED * (1.22 + 0.07 * tier),
            c.speed + 300 + c.charge * 200,
          );
        }
        c.drifting = false;
        c.driftDir = 0;
        c.charge = 0;
      } else {
        // same charge as the player: no bend gating,
        // same slower build (blue ~1s, purple ~4s)
        c.charge = Math.min(3,
          c.charge + dt * (0.36 + Math.abs(curveNow) * 0.033));
      }
    }
    if (c.boostT > 0) {
      c.boostT -= dt;
      if (c.boostT <= 0) c.boostTier = 0;
    }

    // ----- target speed -----
    const bend = Math.max(Math.abs(curveMid), Math.abs(curveFar) * 0.7);
    let cTarget = MAX_SPEED * c.skill * cLook.topSpeed *
      coinBoost(c.coins) *
      // a bend costs a little unless drifting through it,
      // exactly like the player holding speed in a drift
      (c.drifting ? 1 : 1 - Math.min(0.055, bend * 0.011)) *
      (c.gliding ? 1.04 * cLook.glide : 1) *
      (c.boostT > 0 ? 1.2 + 0.07 * c.boostTier : 1);
    // mild rubber-banding keeps the pack in sight
    // without ever deciding the race by itself
    const gap = c.dist - p.dist;
    if (gap > 8000) cTarget *= 0.978;
    else if (gap < -8000) cTarget *= 1.028;
    if (gap < -16000) cTarget *= 1.02;
    // dirt and grass drag them too, unless the drift or
    // boost is carrying them across (shortcut included)
    const cAx = Math.abs(c.x);
    if (!c.gliding && c.airT <= 0 && cAx > 1.02) {
      const cap = cCut?.kind === "grand"
        ? MAX_SPEED * (c.boostT > 0 ? 1.12 : 0.98) * cLook.dirt
        : cAx <= 1.38
          ? MAX_SPEED * (c.boostT > 0 ? 0.98 : c.drifting ? 0.92
              : c.shortcut ? 0.7 : 0.62) * cLook.dirt
          : MAX_SPEED * (c.boostT > 0 ? 0.62 : c.drifting ? 0.58 : 0.38) *
              cLook.dirt;
      cTarget = Math.min(cTarget, cap);
    }
    if (c.stallT > 0) {
      c.stallT -= dt;
      cTarget = 0;
    }
    if (s.time > 6 && c.speed < MAX_SPEED * 0.08 && !c.finishedAt) {
      c.x += clamp(0 - c.x, -dt * 0.8, dt * 0.8);
      cTarget = Math.max(cTarget, MAX_SPEED * 0.55);
    }
    if (c.dist > s.track.len * (RACE_LAPS - 1)) {
      if (gap < -2500) cTarget *= 1.018;
      else if (gap > 2500) cTarget *= 0.992;
    }
    // CPU mass and engine fade, same physics as the player
    const cMass = Math.max(0.72, Math.min(1.55, cLook.weight));
    const cGap = cTarget - c.speed;
    const cAccel = (cGap > 0 ? 1400 : 2300) * cLook.accel /
      Math.sqrt(cMass) *
      (0.42 + 0.58 * Math.min(1, Math.abs(cGap) / (MAX_SPEED * 0.55)));
    c.speed += clamp(cGap, -cAccel * dt, cAccel * dt);
    c.speed = Math.max(0, c.speed);
    c.dist += c.speed * dt * shortcutRate(cCut);

    // ----- racing line -----
    // inside of the bend ahead, with a personal offset
    // so the pack does not stack on one line
    let lane = clamp(
      Math.sign(curveMid) * Math.min(0.66, Math.abs(curveMid) * 0.17) +
        Math.sign(curveFar) * Math.min(0.2, Math.abs(curveFar) * 0.05) +
        Math.sin(c.phase) * 0.15,
      -0.84, 0.84,
    );
    // hunt the next coin line when it is not far off-line
    if (c.coins < COIN_MAX && c.skill > 1.008) {
      const len = s.track.len;
      const lapDist = ((c.dist % len) + len) % len;
      let bestAhead = 3000, bestX = 0;
      for (let i = 0; i < s.track.coins.length; i++) {
        if (s.time - (s.coinTakenAt[i] as number) < COIN_RESPAWN) continue;
        const coin = s.track.coins[i] as TrackCoin;
        if (coin.air !== c.gliding && Math.abs(coin.x) <= 1) {
          // ground coins only count on the ground, air
          // coins only in the air; shortcut coins are
          // reached by the shortcut line below
          if (coin.air || c.gliding) continue;
        }
        let ahead = coin.seg * SEG_LEN - lapDist;
        if (ahead < -len / 2) ahead += len;
        if (ahead > 200 && ahead < bestAhead &&
            Math.abs(coin.x - c.x) < 0.85) {
          bestAhead = ahead;
          bestX = coin.x;
        }
      }
      if (bestAhead < 3000)
        lane = lane * 0.35 + bestX * 0.65;
    }
    // line up a jump ramp when one is coming and this
    // CPU is keen enough to bother
    if (c.skill > 1.0 && c.airT <= 0) {
      const len = s.track.len;
      const lapDist = ((c.dist % len) + len) % len;
      for (const ramp of s.track.ramps) {
        let ahead = ramp.seg * SEG_LEN - lapDist;
        if (ahead < -len / 2) ahead += len;
        if (ahead > 300 && ahead < 6500 &&
            Math.abs(ramp.x - c.x) < 0.95) {
          const u = clamp(1 - ahead / 6500, 0.3, 0.85);
          lane = lane * (1 - u) + ramp.x * u;
          break;
        }
      }
    }
    // take the shortcut when this CPU is the type to:
    // line up on its side well before the entrance.
    // The grand cut is only for the very best, and only
    // on some laps — the rest take the dirt line under
    // it, so the deep band stays a sometimes thing
    const next = nextShortcut(s.track, c.dist, 8500);
    if (next && c.shortcutPref > 0.45 &&
        hash(c.phase * 91 + Math.floor(c.dist / s.track.len) * 7 +
          next.sc.from) < c.shortcutPref) {
      const goGrand = next.sc.kind === "grand" &&
        c.shortcutPref > 0.82 &&
        hash(c.phase * 57 + Math.floor(c.dist / s.track.len) * 13) < 0.55;
      const want = next.sc.kind === "glide" ? next.sc.side * 0.8
        : goGrand ? next.sc.side * 1.3 : next.sc.side * 1.18;
      const urgency = clamp(1 - Math.max(0, next.ahead) / 8500, 0.25, 1);
      lane = lane * (1 - urgency) + want * urgency;
    }
    if (c.shortcut && cCut)
      lane = cCut.kind === "glide" ? cCut.side * 0.8
        : cCut.kind === "grand" ? cCut.side * 1.3
        : cCut.side * 1.18;
    // steer around whoever is right in front (player
    // included): shift to the side with more room
    const avoid = (oDist: number, oX: number) => {
      const ahead = oDist - c.dist;
      if (ahead < 120 || ahead > 950) return;
      if (Math.abs(oX - c.x) > 0.36) return;
      const side = c.x <= oX ? -1 : 1;
      lane = clamp(lane + side * 0.55 * (1 - ahead / 950), -1.25, 1.25);
    };
    avoid(p.dist, p.x);
    for (const o of s.cpus) if (o !== c) avoid(o.dist, o.x);

    // move to the line at a human lateral speed, while
    // the curve throws the kart outward like the player
    const maxLat = (0.46 + (c.skill - 0.99) * 4.5) * cLook.handling;
    const wantVel = clamp((lane - c.x) * 1.7, -maxLat, maxLat);
    c.x += wantVel * dt;
    const cSpeedPct = c.speed / MAX_SPEED;
    c.x -= curveNow * cSpeedPct * cSpeedPct * dt *
      (c.drifting ? 0.03 : c.gliding ? 0.07 : 0.16 / cLook.handling);
    c.x = clamp(c.x, -1.5, 1.5);
    const cAngle = c.drifting ? c.driftDir * 0.5
      : clamp(wantVel * 0.22, -0.18, 0.18);
    c.angle += (cAngle - c.angle) * Math.min(1, dt * 6);

    // coins: pick up, and drop after a spell on grass
    collectCoins(s, c);
    if (!c.gliding && cAx > 1.38 && c.speed > MAX_SPEED * 0.3) {
      c.offroadT += dt;
      if (c.offroadT > 0.55) {
        dropCoins(s, c, 2);
        c.offroadT = 0;
      }
    } else {
      c.offroadT = 0;
    }
    if (!c.finishedAt && c.dist >= s.track.len * RACE_LAPS)
      c.finishedAt = s.time;
  }

  // ----- bumping -----
  p.bumpCd = Math.max(0, p.bumpCd - dt);
  if (p.bumpCd <= 0) {
    for (const c of s.cpus) {
      if (Math.abs(c.dist - p.dist) < 330 && Math.abs(c.x - p.x) < 0.17 &&
          Math.abs(c.height - p.height) < 0.4) {
        const cLook = s.looks[c.look] as RacerLook;
        // mass tells: the giant turtle king barely
        // notices, and shoves the other kart aside.
        // A solid hit also knocks coins loose from both
        // karts — they scatter on the road behind.
        p.speed *= 1 - 0.16 / me.weight;
        // the shove lands as sideways velocity the
        // driver then has to catch, not as a teleport
        p.latVel += (p.x < c.x ? -1 : 1) * 0.55 / me.weight;
        c.speed *= 1 - 0.06 * (me.weight / cLook.weight);
        c.x += (c.x < p.x ? -1 : 1) * 0.05 * (me.weight / cLook.weight);
        const lost = dropCoins(s, p, 3);
        if (lost > 0) {
          p.coinDelta = -lost;
          p.coinDeltaAt = s.time;
          p.coinFlashT = 0.7;
        }
        dropCoins(s, c, 3);
        p.bumpCd = 0.7;
        break;
      }
    }
  }

  // ----- laps -----
  const lapNow = Math.floor(p.dist / s.track.len) + 1;
  if (lapNow > s.lap && s.lap <= RACE_LAPS) {
    s.lapTimes.push(s.time - s.lapStart);
    s.lapStart = s.time;
    s.lap = lapNow;
    s.lapBannerAt = s.time;
    if (s.lap === RACE_LAPS) s.finalLapAt = s.time;
  }
  if (p.dist >= s.track.len * RACE_LAPS) {
    p.finishedAt = s.time;
    if (s.mode === "ta") {
      s.recSamples.push([
        Math.round(p.dist),
        Math.round(p.x * 1000) / 1000,
        Math.round(p.height * 1000) / 1000,
        Math.round(p.angle * 1000) / 1000,
      ]);
    }
    s.finishPlace = s.mode === "ta" && s.ghost
      ? (s.time < s.ghost.time ? 1 : 2)
      : playerPlace(s);
    s.phase = "finished";
  } else if (s.time > raceTimeLimit(s.track)) {
    // time limit: the race ends where the kart stands.
    // Crossing the line in the same step counts (the
    // finish branch above runs first); anything slower
    // than the limit is a kart nobody drove, and pays
    // nothing and records nothing.
    s.dnf = true;
    s.finishPlace = playerPlace(s);
    s.phase = "finished";
  }
}

// ---------- rendering ----------

export type RaceQuality = "performance" | "light" | "normal" | "auto" | "pretty";

// カートだけの画質設定（2026-12-24）: 設定画面から選ぶ。
// "follow" は全体の画質設定どおり。"high" は
// 2560x1440相当、"max4k" は3840x2160相当の画素数で
// 描き、どちらも解像度を落として妥協しない（自動調整
// なし）。軽量側は全体がきれいMAXでも軽いまま。
export type KartQuality = "follow" | "light" | "normal" | "high" | "max4k";
export const KART_QUALITY_OPTIONS: {
  id: KartQuality; name: string; desc: string;
}[] = [
  { id: "follow", name: "全体設定に従う",
    desc: "塔全体の画質設定と同じにする" },
  { id: "light", name: "軽量",
    desc: "カートだけ軽く描く。弱い端末向け" },
  { id: "normal", name: "普通",
    desc: "重いときだけ解像度を少し落としてなめらかさを守る" },
  { id: "high", name: "高画質",
    desc: "2560×1440相当の画素数で固定して描く。解像度は落とさない" },
  { id: "max4k", name: "最高（4K）",
    desc: "3840×2160相当の画素数で固定して描く。解像度は落とさない。強いパソコン向け" },
];
export interface KartRenderPlan {
  quality: RaceQuality; // geometry/effects detail to render with
  scale: number; // canvas pixels per CSS pixel
  width: number; height: number; // canvas size in pixels
  pixelBudget: number; // hard cap the adaptive step may use
  prCap: number; prFloor: number; // adaptive scale range
  adaptive: boolean; // false = never drop resolution
}
// 描画器名がソフトウェア描画（画素をCPUで描く端末）を
// 明示しているかどうか（2026-12-26）。名前が空・取得
// 不可の端末はソフトウェア描画とは判定しない: 名前が
// 取れないことを理由に最高（4K）の画素数を抑えると、
// 「最高では自動で解像度・描き込みを落とさない」約束に
// 反する。既知のソフトウェア描画名だけを拾う。
export function rendererNameIsSoftware(
  name: string | null | undefined,
): boolean {
  if (!name || !name.trim()) return false;
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

// 描き込み段階。最高（4K）では描画器名によらず最上段を
// 維持する（keepMax）。最高以外は従来どおり、ソフト
// ウェア描画では詳細を一段抑える守りを残す。
export function kartDetailFor(
  quality: RaceQuality, software: boolean, keepMax: boolean,
): number {
  const base = quality === "performance" ? 0
    : quality === "light" || quality === "auto" ? 1
    : quality === "pretty" ? 3 : 2;
  if (keepMax) return base;
  return Math.min(base, software ? 2 : 3);
}

export function kartRenderPlan(
  setting: KartQuality, global: RaceQuality,
  cssW: number, cssH: number, deviceDpr: number, weakCpu: boolean,
  limits?: { maxDim?: number; software?: boolean },
): KartRenderPlan {
  // 寸法の端と壊れた値（NaN・無限）でも計画は有限に保つ
  // （検査61巡目: NaN寸法で描画先がNaNになり固まった）
  const dim = (v: number, fb: number) =>
    Number.isFinite(v) && v > 0 ? Math.min(v, 16384) : fb;
  const w = Math.max(2, dim(cssW, 390)), h = Math.max(2, dim(cssH, 590));
  const dpr = Math.min(4, Math.max(1,
    Number.isFinite(deviceDpr) && deviceDpr > 0 ? deviceDpr : 1));
  const fixed = (
    targetPixels: number, keepOnSoftware: boolean,
  ): KartRenderPlan => {
    // 目標画素数ちょうどまで上げる。窓がそれより大きければ
    // 等倍（端末の画素数）を下回らない。描画先の一辺上限
    // （縦長390幅では最高で4237になり、一辺4096までの
    // 端末では走行画面を作れない）だけは守る。最高（4K）は
    // 描画器名が不明でも明示ソフトウェア描画でも計画
    // 解像度を落とさない（2026-12-26: 名前不明をソフト
    // ウェア描画とみなして960x540相当まで抑えていた）。
    // 固まる端末向けの救済は軽量側設定の役割で、高画質
    // だけはソフトウェア描画の守りを従来どおり残す。
    let scale = Math.max(dpr, Math.sqrt(targetPixels / (w * h)));
    if (limits?.software && !keepOnSoftware)
      scale = Math.min(scale,
        Math.sqrt(Math.min(targetPixels, 960 * 540) / (w * h)));
    if (limits?.maxDim && limits.maxDim > 0)
      scale = Math.min(scale, limits.maxDim / Math.max(w, h));
    return {
      quality: "pretty", scale,
      width: Math.max(2, Math.floor(w * scale)),
      height: Math.max(2, Math.floor(h * scale)),
      pixelBudget: Infinity, prCap: scale, prFloor: scale,
      adaptive: false,
    };
  };
  if (setting === "max4k") return fixed(3840 * 2160, true);
  if (setting === "high") return fixed(2560 * 1440, false);
  const q: RaceQuality =
    setting === "light" ? "light"
    : setting === "normal" ? "normal"
    : global === "auto" ? "normal" : global;
  const pixelBudget =
    q === "performance" ? 560_000
    : q === "light" ? (weakCpu ? 800_000 : 1_700_000)
    : q === "pretty" ? Infinity
    : (weakCpu ? 1_300_000 : 2_800_000);
  const prCap =
    q === "performance" ? 1.0
    : q === "light" ? Math.min(dpr * 1.1, 1.35)
    : q === "pretty" ? Math.min(dpr * 1.5, 3.0)
    : Math.min(dpr * 1.25, 1.75);
  const prFloor =
    q === "pretty" ? prCap
    : q === "performance" ? 0.45
    : q === "light" ? (weakCpu ? 0.55 : 0.85)
    : (weakCpu ? 0.65 : 0.8);
  const budgetScale = Math.sqrt(pixelBudget / (w * h));
  const scale = Math.min(prCap, budgetScale);
  return {
    quality: q, scale,
    width: Math.max(2, Math.round(w * scale)),
    height: Math.max(2, Math.round(h * scale)),
    pixelBudget, prCap, prFloor,
    adaptive: q !== "pretty",
  };
}

// 固定画質（高画質・最高）の倍率の時間変化
// （2026-12-26）: 最高（4K）は開始直後から計画どおりの
// 画素数で描き、どれだけ重いフレームが続いても解像度も
// 描き込み段階も落とさない。以前は開始抑制（1920x1080
// 相当）から上がる条件が厳しく、重い区間では段階的に
// 下げて戻らなかったため、一定時間でモザイク状に粗く
// なった。高画質だけは従来の守り（開始抑制・上昇・
// 段階下げ）を残す。
export interface KartScaleState {
  renderScale: number;
  emergencyFactor: number;
  slowFrames: number;
  fastT: number;
  detailDropped: boolean; // 描き込み段階を落としたか
}
export function kartInitialScale(
  setting: KartQuality, plan: KartRenderPlan,
  cssW: number, cssH: number,
): number {
  if (setting === "max4k") return plan.scale;
  const area = Number.isFinite(cssW) && Number.isFinite(cssH) &&
    cssW > 0 && cssH > 0 ? cssW * cssH : 390 * 590;
  const start = Math.sqrt(1920 * 1080 / Math.max(1, area));
  return Math.min(plan.scale, Number.isFinite(start) && start > 0
    ? start : plan.scale);
}
export function kartScaleStep(
  setting: KartQuality, planScale: number,
  st: KartScaleState, rawDt: number,
): KartScaleState {
  if (setting === "max4k")
    return {
      renderScale: planScale, emergencyFactor: 1,
      slowFrames: 0, fastT: 0, detailDropped: false,
    };
  let { renderScale, emergencyFactor, slowFrames, fastT } = st;
  let detailDropped = st.detailDropped;
  if (rawDt > 0.12 && rawDt < 5) slowFrames++;
  else if (rawDt > 0 && rawDt <= 0.05)
    slowFrames = Math.max(0, slowFrames - 1);
  if (rawDt > 0 && rawDt < 0.021) fastT += rawDt;
  else fastT = 0;
  if (slowFrames >= 3) {
    slowFrames = 0;
    emergencyFactor *= 0.55;
    renderScale = Math.max(0.3, renderScale * 0.55);
    if (emergencyFactor < 0.35) detailDropped = true;
  } else if (emergencyFactor === 1 &&
      renderScale < planScale && fastT > 0.8) {
    fastT = 0;
    renderScale = Math.min(planScale, renderScale * 1.6);
  }
  return { renderScale, emergencyFactor, slowFrames, fastT, detailDropped };
}

// 重いフレームの後の間合い（2026-12-26）: 最高（4K）を
// ソフトウェア描画の端末で選ぶと1コマに約5秒かかり
// （3643x2277・段階3で実測4790〜5220ミリ秒）、描き終わる
// そばから次のコマを描き始めるため主スレッドが空かず、
// ポーズのボタンも画面の撮影も30秒以上返らなかった。
// 解像度も描き込み段階も落とさず、重いコマの後だけ
// 間合いを空けて入力と表示の合成に譲る。間合いは
// コマの重さに比例させる（上限1500ミリ秒）: 120ミリ秒
// 固定では走行中の撮影がまだ30秒返らなかった
// （2026-12-26実測）。判定には描画命令の発行時間だけ
// でなく表示間隔も使う。描画側が非同期に溜まると
// 発行は速くても表示が数秒止まるため。通常の端末
// （1コマ250ミリ秒以下）では間合いは0で、描画の
// 速さも見た目も変わらない。
export function kartRenderPaceWaitMs(lastFrameCostMs: number): number {
  if (lastFrameCostMs <= 250) return 0;
  return Math.min(1500, Math.round(lastFrameCostMs * 0.35));
}

// 描画先の実寸（検査78巡目: 画面サイズ変更・リサイズ）。
// 倍率は画素数上限と描画器の一辺上限の両方で抑えるが、
// 一辺上限は幅・高さへ別々に掛けず倍率そのものを下げる。
// 別々に丸めると、大きな窓×高い倍率で幅だけ上限に当たって
// 縦横比が崩れ、視点と相手の形が横に伸びて見えた
// （全体設定きれいMAX・横長窓で再現する形）。
// 壊れた寸法・倍率でも有限な実寸を返す。
export interface KartCanvasSize {
  width: number; height: number; effScale: number;
}
export function kartCanvasSize(
  cssW: number, cssH: number, renderScale: number,
  pixelBudget: number, maxDim?: number,
): KartCanvasSize {
  const dim = (v: number, fb: number) =>
    Number.isFinite(v) && v > 0 ? Math.min(v, 16384) : fb;
  const w = Math.max(2, dim(cssW, 390));
  const h = Math.max(2, dim(cssH, 590));
  let scale = Number.isFinite(renderScale) && renderScale > 0
    ? renderScale : 1;
  if (Number.isFinite(pixelBudget) && pixelBudget > 0)
    scale = Math.min(scale, Math.sqrt(pixelBudget / (w * h)));
  if (maxDim && Number.isFinite(maxDim) && maxDim > 0)
    scale = Math.min(scale, maxDim / Math.max(w, h));
  scale = Math.max(scale, 2 / Math.max(w, h));
  return {
    width: Math.max(2, Math.round(w * scale)),
    height: Math.max(2, Math.round(h * scale)),
    effScale: scale,
  };
}

// ガレージの3Dモデルの実寸（検査78巡目）。表示は親の幅
// いっぱい×高さ230で固定なので、実寸の縦横比は表示と
// 同じでなければならない。以前は実寸の幅だけ620で頭打ちに
// していたため、親が620より広い窓ではモデルが横に伸び、
// さらに窓幅を変えても実寸が追従しなかった。画素数の
// 頭打ちは倍率を下げて守り、縦横比は崩さない。
export function kartPreviewSize(
  parentW: number, scale: number,
): KartCanvasSize {
  const w = Number.isFinite(parentW) && parentW > 0
    ? Math.min(parentW, 16384) : 560;
  const base = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const eff = base * Math.min(1, 620 / w);
  return {
    width: Math.max(2, Math.round(w * eff)),
    height: Math.max(2, Math.round(230 * eff)),
    effScale: eff,
  };
}

// ドリフトの火花（2026-12-24）: 溜まり具合の段階ごとに
// 色・大きさ・量を変えて、段階が一目で分かる形にする。
// 1段目=青く小さく少なく、2段目=橙で大きく多く、
// 3段目=紫でいちばん大きく多い。軽量側でも出す
// （段階は走りの情報なので、飾りとして消さない）。
export interface DriftSparkStyle {
  color: string; size: number; count: number; life: number;
}
export function driftSparkStyle(tier: number): DriftSparkStyle {
  if (tier >= 3) return { color: "#ba68c8", size: 1.9, count: 4, life: 0.5 };
  if (tier === 2) return { color: "#ffa726", size: 1.35, count: 3, life: 0.44 };
  return { color: "#42a5f5", size: 0.9, count: 2, life: 0.38 };
}

// 火花の描画計画（2026-12-26）: 最高（4K）で火花が画面
// いっぱいに広がって前が見えない、という判定への是正。
// 原因は三つ重なっていた。発生がフレーム単位で高fpsほど
// 増えたこと、点の大きさが描画先の画素数と無関係な上限
// （90画素）だったこと、後ろへ流れた火花がカメラへ近づく
// ほど巨大な円盤になったこと。計画は実数値で持つ:
// 発生は秒単位、直径は画面短辺の3%まで、カメラへ近づいた
// 粒は消え、速度は後方±30度以内だけ。占有率の上限は
// 全粒が最大直径で重ならずに並んだ最悪値で5%以下。
export const DRIFT_SPARK_SPAWN_P = 0.32; // 60fps換算の発生確率
export const DRIFT_SPARK_MAX_DIAM_FRAC = 0.03; // 短辺に対する直径上限
export const DRIFT_SPARK_NEAR_FADE = 7; // カメラ距離がこれ未満で薄れる
export interface DriftSparkPlan {
  ratePerSec: number; // 両側合計の発生数/秒
  maxAlive: number; // 同時に生きる上限（率×寿命）
  maxDiamFrac: number; // 短辺に対する直径上限
  coverageFrac: number; // 最悪占有率（縦長390x844・横長1920x1080の大きい方）
  rearHalfAngleDeg: number; // 後方からの最大ずれ角
}
export function driftSparkPlan(tier: number): DriftSparkPlan {
  const s = driftSparkStyle(tier);
  const ratePerSec = 2 * s.count * DRIFT_SPARK_SPAWN_P * 60;
  const maxAlive = ratePerSec * s.life;
  const disc = Math.PI * (DRIFT_SPARK_MAX_DIAM_FRAC / 2) ** 2;
  // 短辺基準の円盤面積を画面面積で割る。縦長は短辺=幅、
  // 横長は短辺=高さなので、比は短辺/長辺になる
  const coverageFrac = maxAlive * disc *
    Math.max(390 / 844, 1080 / 1920);
  return {
    ratePerSec, maxAlive,
    maxDiamFrac: DRIFT_SPARK_MAX_DIAM_FRAC,
    coverageFrac,
    rearHalfAngleDeg: Math.atan(0.5) * 180 / Math.PI,
  };
}
// 火花の速度: 後輪から横と後ろだけへ飛ぶ。前方成分は
// 常に負（後ろ向き）で、横成分は後方成分の半分まで
// （後方±30度以内）。上向きは小さく抑えて、タイヤの
// 高さから視界の真ん中へ上がらない。r1..r3は0..1の乱数。
export function driftSparkVelocity(
  tx: number, tz: number, rx: number, rz: number,
  side: number, tier: number,
  r1: number, r2: number, r3: number,
): [number, number, number] {
  const back = 7 * (0.8 + tier * 0.3) * (0.75 + 0.5 * r1);
  const lat = side * back * 0.5 * r2;
  return [
    -tx * back + rx * lat,
    0.8 + 1.6 * r3,
    -tz * back + rz * lat,
  ];
}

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

// shade a hex colour toward white (amt>0) or black
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  if (Number.isNaN(n)) return hex;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v: number) =>
    Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// The kite canopy above a gliding kart, lines running
// down to the seat. Shape and colours are the bought
// kite's own, so the wing reads as yours from behind.
function drawKite(
  ctx: CanvasRenderingContext2D, look: RacerLook,
  cx: number, seatY: number, w: number, t: number, detail: number,
) {
  const kw = w * 1.65;
  const ky = seatY - w * 1.02 + Math.sin(t * 3.2 + cx * 0.01) * w * 0.03;
  const sway = Math.sin(t * 2.4 + cx * 0.02) * w * 0.05;
  ctx.save();
  ctx.translate(cx + sway, ky);
  // lines first, under the canopy
  ctx.strokeStyle = "rgba(38,50,56,0.75)";
  ctx.lineWidth = Math.max(1, w * 0.008);
  for (const fx of [-0.46, -0.2, 0.2, 0.46]) {
    ctx.beginPath();
    ctx.moveTo(fx * kw, w * 0.06);
    ctx.lineTo(-sway + (fx < 0 ? -w * 0.14 : w * 0.14), seatY - ky);
    ctx.stroke();
  }
  const canopy = (col: string, inset: number, drop: number) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    const x0 = -kw / 2 + inset, x1 = kw / 2 - inset;
    if (look.kiteShape === "swallow") {
      ctx.moveTo(x0, w * 0.1);
      ctx.quadraticCurveTo(-kw * 0.18, -w * 0.3, 0, -w * 0.16);
      ctx.quadraticCurveTo(kw * 0.18, -w * 0.3, x1, w * 0.1);
      ctx.quadraticCurveTo(kw * 0.2, w * 0.02, 0, w * (0.1 + drop));
      ctx.quadraticCurveTo(-kw * 0.2, w * 0.02, x0, w * 0.1);
    } else if (look.kiteShape === "shell") {
      ctx.moveTo(x0, w * 0.12);
      ctx.quadraticCurveTo(0, -w * 0.62, x1, w * 0.12);
      ctx.quadraticCurveTo(0, w * (0.3 + drop), x0, w * 0.12);
    } else if (look.kiteShape === "crown") {
      ctx.moveTo(x0, w * 0.1);
      for (let i = 0; i <= 4; i++) {
        const px = x0 + ((x1 - x0) * i) / 4;
        ctx.lineTo(px, i % 2 === 0 ? -w * 0.3 : -w * 0.12);
      }
      ctx.lineTo(x1, w * 0.1);
      ctx.quadraticCurveTo(0, w * (0.26 + drop), x0, w * 0.1);
    } else {
      // wing / dragon / phoenix: a broad swept arc,
      // dragon and phoenix get pointed wingtips
      const tip = look.kiteShape === "wing" ? 0.02 : -0.14;
      ctx.moveTo(x0, w * tip);
      ctx.quadraticCurveTo(-kw * 0.22, -w * 0.42, 0, -w * 0.34);
      ctx.quadraticCurveTo(kw * 0.22, -w * 0.42, x1, w * tip);
      ctx.quadraticCurveTo(kw * 0.24, w * 0.06, 0, w * (0.14 + drop));
      ctx.quadraticCurveTo(-kw * 0.24, w * 0.06, x0, w * tip);
    }
    ctx.closePath();
    ctx.fill();
  };
  if (detail >= 1) {
    const grad = ctx.createLinearGradient(0, -w * 0.45, 0, w * 0.25);
    grad.addColorStop(0, shade(look.kiteColor, 0.35));
    grad.addColorStop(0.55, look.kiteColor);
    grad.addColorStop(1, shade(look.kiteColor, -0.3));
    canopy(grad as unknown as string, 0, 0);
  } else canopy(look.kiteColor, 0, 0);
  canopy(look.kiteColor2, kw * 0.16, -0.05);
  if (detail >= 2) {
    // ribs and a star at the centre
    ctx.strokeStyle = "rgba(38,50,56,0.35)";
    ctx.lineWidth = Math.max(1, w * 0.01);
    for (const fx of [-0.34, -0.17, 0, 0.17, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(fx * kw, -w * 0.3);
      ctx.quadraticCurveTo(fx * kw * 1.05, -w * 0.05, fx * kw * 0.9, w * 0.12);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffd93b";
    ctx.beginPath();
    const sr = w * 0.07;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? sr : sr * 0.42;
      const px = Math.cos(a) * rad, py = -w * 0.12 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// One animal in its kart, seen from behind and slightly
// above, built in layers so it reads as a solid object:
// contact shadow, treaded wheels with hubs, chassis and
// diffuser, gradient bodywork with side pods and intake,
// engine and exhausts, a spoiler whose shape is the
// kart's own, seat, suited driver with arms on a real
// steering wheel, and a head whose species — ears,
// shell, fin, mane, trunk — is unmistakable. The whole
// kart yaws by `angle` (the drift slip) and the driver
// leans against it; at a big slip the face's side
// (eye, muzzle, beak) comes into view. detail 0 is the
// flat performance silhouette, 1 light, 2 normal,
// 3 pretty (rim light, tread, spokes, sparkle).
function drawKart(
  ctx: CanvasRenderingContext2D,
  look: RacerLook,
  cx: number, groundY: number, wIn: number,
  angle: number, steer: number, t: number,
  opts: { detail: number; boost: number; wheelSpin: number; name?: string; lift?: number; kite?: boolean },
) {
  const detail = wIn < 64 ? Math.min(opts.detail, 1) : opts.detail;
  const w = wIn * look.size;
  const h = w * 0.78;
  const lift = opts.lift ?? 0;
  const lean = steer * w * 0.03 + angle * w * 0.06;
  // contact shadow stays on the road, shrinking and
  // fading as the kite lifts the kart away from it
  const shadowScale = clamp(1 - lift / (w * 2.2), 0.45, 1);
  ellipse(ctx, cx + angle * w * 0.1, groundY - h * 0.015,
    w * 0.54 * shadowScale, h * 0.09 * shadowScale,
    `rgba(10,14,30,${0.38 * shadowScale})`);
  if (lift > w * 0.12 && opts.kite !== false) drawKite(ctx, look, cx, groundY - lift - h * 0.55, w, t, detail);
  ctx.save();
  ctx.translate(cx, groundY - lift);
  ctx.rotate(angle * 0.55);
  const bodyGrad = (top: string, mid: string, bot: string, y0: number, y1: number) => {
    if (detail === 0) return mid;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, top);
    g.addColorStop(0.5, mid);
    g.addColorStop(1, bot);
    return g as unknown as string;
  };
  // ----- wheels -----
  const wheel = (x: number, y: number, r: number, front: boolean) => {
    const tw = r * 0.44 * look.tireWidth;
    // tyre carcass with a lit shoulder
    ellipse(ctx, x, y, tw, r, "#141a22");
    if (detail >= 1) ellipse(ctx, x - tw * 0.18, y - r * 0.16, tw * 0.78, r * 0.82, "#232d38");
    // coloured sidewall stripe: the bought tire's mark
    ctx.strokeStyle = look.tireStripe;
    ctx.lineWidth = Math.max(1.2, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(x, y, tw * 0.72, r * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
    // tread blocks rolling over the top
    if (detail >= 2) {
      ctx.fillStyle = "#0d1117";
      const blocks = 5 + look.tireTread * 2;
      for (let i = 0; i < blocks; i++) {
        const a = opts.wheelSpin + (i * Math.PI * 2) / blocks;
        const bx = x + Math.cos(a) * tw * 0.92;
        const by = y + Math.sin(a) * r * 0.94;
        if (by > y + r * 0.55) continue;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillRect(-r * 0.09, -r * 0.05, r * 0.18, r * 0.1);
        ctx.restore();
      }
    }
    // hub and spokes
    ellipse(ctx, x, y, tw * 0.5, r * 0.54, look.tireHub);
    ellipse(ctx, x, y, tw * 0.34, r * 0.38, shade(look.tireHub.startsWith("#") ? look.tireHub : "#eceff1", -0.25));
    if (detail >= 1) {
      ctx.strokeStyle = "rgba(38,50,56,0.8)";
      ctx.lineWidth = Math.max(1, r * 0.09);
      for (let i = 0; i < 5; i++) {
        const a = opts.wheelSpin * (front ? 1 : 1) + (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * tw * 0.46, y + Math.sin(a) * r * 0.5);
        ctx.stroke();
      }
    }
    ellipse(ctx, x, y, tw * 0.16, r * 0.18, look.kartDark);
  };
  const steerShift = steer * w * 0.02 + angle * w * 0.05;
  wheel(-w * 0.4 + steerShift, -h * 0.3, w * 0.115, true);
  wheel(w * 0.4 + steerShift, -h * 0.3, w * 0.115, true);
  wheel(-w * 0.45, -h * 0.17, w * 0.175, false);
  wheel(w * 0.45, -h * 0.17, w * 0.175, false);
  // ----- chassis floor + diffuser -----
  poly(ctx, [
    [-w * 0.44, -h * 0.06], [-w * 0.4, -h * 0.2],
    [w * 0.4, -h * 0.2], [w * 0.44, -h * 0.06],
  ], "#1c2430");
  if (detail >= 1) {
    ctx.fillStyle = "#2c3644";
    for (let i = -2; i <= 2; i++)
      ctx.fillRect(i * w * 0.09 - w * 0.012, -h * 0.17, w * 0.024, h * 0.1);
  }
  // ----- tail / back features behind the seat -----
  const wag = Math.sin(t * 7 + cx * 0.01) * w * 0.03;
  if (look.ear === "fox" || look.ear === "wolf" || look.ear === "squirrel" || look.ear === "horse") {
    ctx.save();
    ctx.translate(-angle * w * 0.2, -h * 0.36);
    ctx.rotate(0.7 + wag / Math.max(1, w) * 4 - angle * 0.5);
    ellipse(ctx, -w * 0.13, 0, w * (look.ear === "squirrel" ? 0.2 : 0.16), w * 0.09,
      look.ear === "horse" ? look.dark : look.body);
    if (look.ear !== "horse") ellipse(ctx, -w * 0.26, 0, w * 0.08, w * 0.06, look.cream);
    ctx.restore();
  } else if (look.ear === "cat" || look.ear === "elephant" || look.ear === "giraffe") {
    ctx.strokeStyle = look.ear === "cat" ? look.body : look.dark;
    ctx.lineWidth = w * 0.04;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.36);
    ctx.quadraticCurveTo(-w * 0.2, -h * 0.3 + wag, -w * 0.24, -h * 0.52 + wag);
    ctx.stroke();
    if (look.ear !== "cat") ellipse(ctx, -w * 0.24, -h * 0.52 + wag, w * 0.035, w * 0.05, look.dark);
  } else if (look.ear === "rabbit" || look.ear === "panda" || look.ear === "bear") {
    ellipse(ctx, 0, -h * 0.37, w * 0.07, w * 0.06, look.cream);
  } else if (look.ear === "shark") {
    // crescent tail fin sweeping behind
    ctx.save();
    ctx.translate(0, -h * 0.34);
    ctx.rotate(Math.sin(t * 5 + cx * 0.01) * 0.18 - angle * 0.4);
    poly(ctx, [
      [0, 0], [-w * 0.2, -h * 0.16], [-w * 0.13, -h * 0.02],
      [-w * 0.2, h * 0.1], [0, h * 0.06],
    ], look.dark);
    ctx.restore();
  } else if (look.ear === "falcon") {
    // tail feathers fanned behind the seat
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(0, -h * 0.34);
      ctx.rotate(i * 0.22 + Math.sin(t * 6) * 0.04);
      ellipse(ctx, 0, h * 0.1, w * 0.035, h * 0.13, i % 2 ? look.dark : look.body);
      ctx.restore();
    }
  }
  // ----- bodywork -----
  const heavy = look.kartStyle === "heavy";
  const bodyTop = heavy ? -h * 0.38 : -h * 0.44;
  poly(ctx, [
    [-w * 0.43, -h * 0.08], [-w * 0.47, -h * 0.32], [-w * 0.31, bodyTop],
    [w * 0.31, bodyTop], [w * 0.47, -h * 0.32], [w * 0.43, -h * 0.08],
  ], bodyGrad(shade(look.kart, 0.38), look.kart, shade(look.kart, -0.32), bodyTop, -h * 0.08));
  // side pods with dark intakes and a light catching edge
  for (const side of [-1, 1]) {
    poly(ctx, [
      [side * w * 0.43, -h * 0.08], [side * w * 0.47, -h * 0.32],
      [side * w * 0.34, -h * 0.3], [side * w * 0.32, -h * 0.08],
    ], bodyGrad(shade(look.kartDark, 0.25), look.kartDark, shade(look.kartDark, -0.3), -h * 0.32, -h * 0.08));
    if (detail >= 1) {
      poly(ctx, [
        [side * w * 0.45, -h * 0.16], [side * w * 0.455, -h * 0.27],
        [side * w * 0.38, -h * 0.25], [side * w * 0.375, -h * 0.16],
      ], "#141a22");
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = Math.max(1, w * 0.012);
      ctx.beginPath();
      ctx.moveTo(side * w * 0.47, -h * 0.32);
      ctx.lineTo(side * w * 0.31, bodyTop);
      ctx.stroke();
    }
    // fender over the rear wheel
    ctx.strokeStyle = look.kartDark;
    ctx.lineWidth = w * 0.045;
    ctx.beginPath();
    ctx.ellipse(side * w * 0.45, -h * 0.17, w * 0.105, w * 0.195, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
  }
  // nose hint peeking ahead when the kart yaws
  if (Math.abs(angle) > 0.12) {
    const nx = -angle * w * 0.34;
    poly(ctx, [
      [nx - w * 0.09, -h * 0.3], [nx, -h * 0.52], [nx + w * 0.09, -h * 0.3],
    ], shade(look.kart, 0.15));
  }
  // racing stripe, star, rear lights
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-w * 0.055, bodyTop, w * 0.11, -h * 0.12 - bodyTop);
  ctx.fillStyle = "#ffd93b";
  ctx.beginPath();
  const sx = 0, sy = -h * 0.25, sr = w * 0.055;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? sr : sr * 0.42;
    const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  for (const side of [-1, 1]) {
    if (detail >= 2) ellipse(ctx, side * w * 0.3, -h * 0.15, w * 0.075, h * 0.045, "rgba(255,60,60,0.35)");
    ctx.fillStyle = "#e53935";
    rr(ctx, side * w * 0.3 - w * 0.045, -h * 0.185, w * 0.09, h * 0.055, w * 0.02);
    ctx.fill();
    if (detail >= 1) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(side * w * 0.3 - w * 0.045, -h * 0.185, w * 0.09, h * 0.016);
    }
  }
  // engine block and exhausts
  if (detail >= 1) {
    ctx.fillStyle = "#37474f";
    rr(ctx, -w * 0.13, -h * 0.34, w * 0.26, h * 0.12, w * 0.02);
    ctx.fill();
    ctx.fillStyle = "#546e7a";
    for (let i = 0; i < 3; i++) ctx.fillRect(-w * 0.11, -h * 0.32 + i * h * 0.035, w * 0.22, h * 0.014);
  }
  for (const ex of [-w * 0.24, w * 0.24]) {
    // metallic pipe, dark mouth
    ellipse(ctx, ex, -h * 0.13, w * 0.052, w * 0.04, detail >= 1 ? "#90a4ae" : "#37474f");
    ellipse(ctx, ex, -h * 0.13, w * 0.036, w * 0.027, "#141a22");
    if (opts.boost > 0) {
      const fl = h * (0.34 + 0.18 * opts.boost) * (0.85 + Math.random() * 0.35);
      const col = TIER_COLORS[opts.boost] ?? "#ffa726";
      poly(ctx, [[ex - w * 0.055, -h * 0.13], [ex + w * 0.055, -h * 0.13], [ex, -h * 0.13 + fl]], col);
      poly(ctx, [[ex - w * 0.03, -h * 0.13], [ex + w * 0.03, -h * 0.13], [ex, -h * 0.13 + fl * 0.62]], "#fff8e1");
      if (detail >= 2) ellipse(ctx, ex, -h * 0.13 + fl * 0.3, w * 0.09, fl * 0.32, "rgba(255,167,38,0.25)");
    }
  }
  // ----- spoiler, by kart style -----
  const wingW = look.kartStyle === "wing" ? 0.52 : heavy ? 0.5 : 0.42;
  const wingY = look.kartStyle === "wing" ? -h * 0.74 : heavy ? -h * 0.56 : -h * 0.66;
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = Math.max(1.5, w * 0.022);
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, bodyTop + h * 0.02);
  ctx.lineTo(-w * (wingW - 0.14), wingY + h * 0.08);
  ctx.moveTo(w * 0.2, bodyTop + h * 0.02);
  ctx.lineTo(w * (wingW - 0.14), wingY + h * 0.08);
  ctx.stroke();
  if (look.kartStyle === "royal") {
    // crown spoiler: three points and a gold band
    poly(ctx, [
      [-w * wingW, wingY + h * 0.1], [-w * wingW, wingY - h * 0.04],
      [-w * wingW * 0.5, wingY + h * 0.03], [0, wingY - h * 0.1],
      [w * wingW * 0.5, wingY + h * 0.03], [w * wingW, wingY - h * 0.04],
      [w * wingW, wingY + h * 0.1],
    ], bodyGrad(shade(look.kart, 0.3), look.kart, look.kartDark, wingY - h * 0.1, wingY + h * 0.1));
    ctx.fillStyle = "#ffd93b";
    ctx.fillRect(-w * wingW, wingY + h * 0.06, w * wingW * 2, h * 0.04);
    for (const px of [-0.5, 0, 0.5]) ellipse(ctx, px * w * wingW, wingY - h * 0.02, w * 0.03, w * 0.03, "#e53935");
  } else {
    ctx.fillStyle = bodyGrad(shade(look.kartDark, 0.35), look.kartDark, shade(look.kartDark, -0.3), wingY, wingY + h * 0.1);
    rr(ctx, -w * wingW, wingY, w * wingW * 2, h * 0.1, w * 0.03);
    ctx.fill();
    // endplates
    for (const side of [-1, 1]) {
      ctx.fillStyle = look.kart;
      rr(ctx, side * w * wingW - (side < 0 ? 0 : w * 0.035), wingY - h * 0.05, w * 0.035, h * 0.2, w * 0.012);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    const checks = look.kartStyle === "wing" ? 8 : 6;
    for (let i = 0; i < checks; i++)
      if (i % 2 === 0)
        ctx.fillRect(-w * wingW + (i * w * wingW * 2) / checks, wingY, (w * wingW * 2) / checks, h * 0.045);
  }
  // ----- seat and driver -----
  ctx.fillStyle = bodyGrad("#546e7a", "#37474f", "#263238", -h * 0.64, -h * 0.32);
  rr(ctx, -w * 0.22 + lean * 0.4, -h * 0.64, w * 0.44, h * 0.32, w * 0.07);
  ctx.fill();
  if (detail >= 1) {
    ctx.strokeStyle = look.accent;
    ctx.lineWidth = Math.max(1.2, w * 0.014);
    rr(ctx, -w * 0.18 + lean * 0.4, -h * 0.6, w * 0.36, h * 0.24, w * 0.05);
    ctx.stroke();
  }
  const bx = lean;
  const turtle = look.ear === "turtle";
  if (turtle) {
    // the shell IS the torso: a mossy dome with plates
    // and amber crystals, wider than the seat
    const sg = detail === 0 ? look.dark
      : bodyGrad("#4d9a7d", look.dark, "#1d4a3c", -h * 0.78, -h * 0.3);
    ellipse(ctx, bx, -h * 0.54, w * 0.27, h * 0.27, sg);
    ctx.strokeStyle = "rgba(20,50,40,0.6)";
    ctx.lineWidth = Math.max(1.2, w * 0.014);
    for (const [px, py, pr] of [[-0.13, -0.62, 0.1], [0.02, -0.68, 0.09], [-0.14, -0.42, 0.09], [0.1, -0.46, 0.1], [0.13, -0.64, 0.07]] as const) {
      ctx.beginPath();
      ctx.ellipse(bx + px * w, py * h, pr * w, pr * h * 0.85, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const [px, ph] of [[-0.16, 0.16], [-0.02, 0.22], [0.12, 0.14]] as const) {
      poly(ctx, [
        [bx + px * w - w * 0.035, -h * 0.72],
        [bx + px * w, -h * (0.72 + ph)],
        [bx + px * w + w * 0.035, -h * 0.72],
      ], "#ffb300");
      if (detail >= 2)
        poly(ctx, [
          [bx + px * w - w * 0.014, -h * 0.72],
          [bx + px * w, -h * (0.7 + ph)],
          [bx + px * w + w * 0.008, -h * 0.72],
        ], "rgba(255,255,255,0.8)");
    }
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = Math.max(1.5, w * 0.02);
    ctx.beginPath();
    ctx.ellipse(bx, -h * 0.54, w * 0.265, h * 0.265, 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    // suited torso with a chest stripe
    ellipse(ctx, bx, -h * 0.52, w * 0.175, h * 0.18,
      bodyGrad(shade(look.body, 0.3), look.body, shade(look.body, -0.28), -h * 0.7, -h * 0.34));
    ellipse(ctx, bx, -h * 0.47, w * 0.11, h * 0.1, look.cream);
    if (detail >= 1) {
      ctx.fillStyle = look.accent;
      ctx.fillRect(bx - w * 0.16, -h * 0.56, w * 0.32, h * 0.045);
    }
    if (look.ear === "giraffe") {
      ctx.fillStyle = look.dark;
      for (const [px, py] of [[-0.1, -0.58], [0.08, -0.5], [-0.04, -0.42]] as const)
        ellipse(ctx, bx + px * w, py * h, w * 0.04, w * 0.033, look.dark);
    }
    if (look.ear === "falcon") {
      // folded wings over the shoulders
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(bx + side * w * 0.13, -h * 0.62);
        ctx.rotate(side * (0.5 + Math.sin(t * 8) * 0.06));
        ellipse(ctx, side * w * 0.05, h * 0.08, w * 0.055, h * 0.16, look.dark);
        ctx.restore();
      }
    }
    if (look.ear === "shark") {
      poly(ctx, [
        [bx - w * 0.06, -h * 0.62], [bx + w * 0.02, -h * 0.82], [bx + w * 0.08, -h * 0.6],
      ], look.dark);
    }
  }
  // steering wheel, turning with the steering
  const wheelX = bx + steer * w * 0.035, wheelY = -h * 0.46;
  if (detail >= 1) {
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(steer * 0.7);
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = Math.max(2, w * 0.028);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.115, h * 0.085, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, w * 0.016);
    ctx.beginPath();
    ctx.moveTo(-w * 0.115, 0);
    ctx.lineTo(w * 0.115, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, h * 0.085);
    ctx.stroke();
    ellipse(ctx, 0, 0, w * 0.03, w * 0.03, look.accent);
    ctx.restore();
  }
  // arms to the wheel, gloves at the rim
  const armW = turtle || look.ear === "elephant" || look.ear === "bear" ? 0.075 : 0.055;
  ctx.strokeStyle = look.body;
  ctx.lineWidth = w * armW;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(bx + side * w * (turtle ? 0.2 : 0.14), -h * 0.58);
    ctx.quadraticCurveTo(
      bx + side * w * 0.26, -h * 0.52,
      wheelX + side * w * 0.11, wheelY + h * 0.01);
    ctx.stroke();
    ellipse(ctx, wheelX + side * w * 0.11, wheelY + h * 0.01, w * 0.04, w * 0.04, look.accent);
  }
  // scarf fluttering in the slipstream
  const flut = Math.sin(t * 11 + cx * 0.02) * w * 0.035;
  poly(ctx, [
    [bx - w * 0.1, -h * 0.68], [bx + w * 0.1, -h * 0.68],
    [bx + w * 0.16 - angle * w * 0.22, -h * 0.5 + flut],
    [bx + w * 0.02 - angle * w * 0.22, -h * 0.46 + flut],
  ], look.accent);
  if (detail >= 2) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(bx - w * 0.1, -h * 0.68, w * 0.2, h * 0.03);
  }
  // ----- head -----
  const hx = bx * 1.15, hy = -h * 0.84;
  const hr = w * (turtle ? 0.17 : 0.185);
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
    } else if (look.ear === "elephant") {
      // huge ears flapping either side of the head
      ctx.save();
      ctx.translate(hx + side * hr * 0.75, hy - hr * 0.1);
      ctx.rotate(side * (0.25 + Math.sin(t * 3.4) * 0.1));
      ellipse(ctx, side * hr * 0.3, 0, hr * 0.62, hr * 0.85, look.dark);
      ellipse(ctx, side * hr * 0.3, hr * 0.08, hr * 0.4, hr * 0.6, look.cheek);
      ctx.restore();
    } else if (look.ear === "panda" || look.ear === "tanuki" || look.ear === "deer" || look.ear === "bear") {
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
    } else if (look.ear === "giraffe") {
      // ossicone with a knob, ear to the side
      ctx.strokeStyle = look.dark;
      ctx.lineWidth = Math.max(2, w * 0.02);
      ctx.beginPath();
      ctx.moveTo(ex, hy - hr * 0.8);
      ctx.lineTo(ex + side * hr * 0.14, hy - hr * 1.42);
      ctx.stroke();
      ellipse(ctx, ex + side * hr * 0.14, hy - hr * 1.46, hr * 0.2, hr * 0.2, look.dark);
      ellipse(ctx, hx + side * hr * 1.02, hy - hr * 0.42, hr * 0.34, hr * 0.2, earCol);
    } else if (look.ear === "owl" || look.ear === "penguin" || look.ear === "turtle" || look.ear === "shark" || look.ear === "falcon") {
      if (look.ear === "owl")
        poly(ctx, [[ex - hr * 0.3, hy - hr * 0.7], [ex + hr * 0.34, hy - hr * 0.7], [ex + side * hr * 0.1, hy - hr * 1.35]], earCol);
    } else {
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
  if (look.ear === "horse") {
    // mane streaming down the back of the head
    poly(ctx, [
      [hx - hr * 0.5, hy - hr * 1.05], [hx + hr * 0.1, hy - hr * 1.2],
      [hx - hr * 0.1, hy - hr * 0.3], [hx - hr * 0.55, hy + hr * 0.5],
      [hx - hr * 0.28, hy + hr * 0.1], [hx - hr * 0.7, hy + hr * 0.75],
      [hx - hr * 0.85, hy - hr * 0.2],
    ], look.dark);
  }
  if (look.ear === "falcon") {
    for (let i = 0; i < 3; i++)
      poly(ctx, [
        [hx - hr * (0.2 + i * 0.22), hy - hr * 0.85],
        [hx - hr * (0.75 + i * 0.22), hy - hr * (1.15 - i * 0.18)],
        [hx - hr * (0.05 + i * 0.22), hy - hr * 0.62],
      ], look.dark);
  }
  if (look.ear === "shark") {
    poly(ctx, [
      [hx - hr * 0.35, hy - hr * 0.85], [hx + hr * 0.05, hy - hr * 1.5],
      [hx + hr * 0.4, hy - hr * 0.8],
    ], look.dark);
  }
  if (turtle) {
    // amber crystal crown
    for (const [px, ph] of [[-0.42, 0.5], [0, 0.72], [0.42, 0.5]] as const)
      poly(ctx, [
        [hx + px * hr - hr * 0.17, hy - hr * 0.82],
        [hx + px * hr, hy - hr * (0.82 + ph)],
        [hx + px * hr + hr * 0.17, hy - hr * 0.82],
      ], "#ffb300");
  }
  ellipse(ctx, hx, hy, hr, hr * 0.94,
    bodyGrad(shade(look.body, 0.32), look.body, shade(look.body, -0.26), hy - hr, hy + hr));
  // back-of-head markings per species
  if (look.ear === "panda") {
    ellipse(ctx, hx - hr * 0.42, hy - hr * 0.1, hr * 0.3, hr * 0.42, look.dark);
    ellipse(ctx, hx + hr * 0.42, hy - hr * 0.1, hr * 0.3, hr * 0.42, look.dark);
  } else if (look.ear === "tanuki" || look.ear === "penguin") {
    ellipse(ctx, hx, hy + hr * 0.78, hr * 0.42, hr * 0.22, look.cream);
  } else if (look.ear === "owl") {
    ellipse(ctx, hx - hr * 0.4, hy - hr * 0.05, hr * 0.34, hr * 0.4, look.cream);
    ellipse(ctx, hx + hr * 0.4, hy - hr * 0.05, hr * 0.34, hr * 0.4, look.cream);
  } else if (look.ear === "giraffe") {
    ctx.fillStyle = look.dark;
    for (const [px, py, pr] of [[-0.4, -0.3, 0.26], [0.3, -0.05, 0.22], [-0.1, 0.35, 0.28]] as const)
      ellipse(ctx, hx + px * hr, hy + py * hr, pr * hr, pr * hr * 0.8, look.dark);
  } else if (!turtle) {
    ellipse(ctx, hx, hy + hr * 0.74, hr * 0.36, hr * 0.2, look.cream);
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = Math.max(1.5, w * 0.018);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.3, hy - hr * 0.55);
    ctx.quadraticCurveTo(hx, hy - hr * 0.78, hx + hr * 0.3, hy - hr * 0.55);
    ctx.stroke();
  }
  // face side coming into view at a big drift slip
  if (Math.abs(angle) > 0.22 && detail >= 1) {
    const side = Math.sign(angle);
    const fx = hx + side * hr * 0.78;
    ellipse(ctx, fx, hy + hr * 0.18, hr * 0.42, hr * 0.34, look.cream);
    ellipse(ctx, fx + side * hr * 0.1, hy - hr * 0.18, hr * 0.13, hr * 0.17, "#263238");
    ellipse(ctx, fx + side * hr * 0.14, hy - hr * 0.24, hr * 0.05, hr * 0.06, "#ffffff");
    if (look.ear === "falcon" || look.ear === "owl" || look.ear === "penguin") {
      poly(ctx, [
        [fx + side * hr * 0.2, hy + hr * 0.02],
        [fx + side * hr * 0.62, hy + hr * 0.22],
        [fx + side * hr * 0.18, hy + hr * 0.34],
      ], "#ffb300");
    } else if (look.ear === "elephant") {
      ctx.strokeStyle = look.body;
      ctx.lineWidth = hr * 0.34;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(fx + side * hr * 0.25, hy + hr * 0.25);
      ctx.quadraticCurveTo(fx + side * hr * 0.75, hy + hr * 0.7, fx + side * hr * 0.55, hy + hr * 1.15);
      ctx.stroke();
    } else if (look.ear === "shark") {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 3; i++)
        poly(ctx, [
          [fx + side * hr * (0.05 + i * 0.2), hy + hr * 0.32],
          [fx + side * hr * (0.15 + i * 0.2), hy + hr * 0.52],
          [fx + side * hr * (0.25 + i * 0.2), hy + hr * 0.32],
        ], "#ffffff");
    } else {
      ellipse(ctx, fx + side * hr * 0.36, hy + hr * 0.12, hr * 0.11, hr * 0.09, "#263238");
    }
    ellipse(ctx, fx - side * hr * 0.18, hy + hr * 0.3, hr * 0.2, hr * 0.13, look.cheek);
  }
  // goggles strap across the back of the head
  ctx.strokeStyle = "#263238";
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(hx - hr * 0.98, hy - hr * 0.18);
  ctx.quadraticCurveTo(hx, hy - hr * 0.34, hx + hr * 0.98, hy - hr * 0.18);
  ctx.stroke();
  if (detail >= 3) {
    // pretty rim light down one side of head and body
    ctx.strokeStyle = "rgba(255,224,178,0.65)";
    ctx.lineWidth = Math.max(1.5, w * 0.016);
    ctx.beginPath();
    ctx.ellipse(hx, hy, hr * 0.97, hr * 0.91, 0, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.32);
    ctx.lineTo(-w * 0.31, bodyTop);
    ctx.stroke();
  }
  ctx.restore();
  if (opts.name && wIn > 46) {
    ctx.save();
    ctx.font = `900 ${Math.max(13, Math.min(21, wIn * 0.16))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const tw = ctx.measureText(opts.name).width + 16;
    const ny = groundY - lift - h * 1.24;
    ctx.fillStyle = "rgba(13,18,38,0.72)";
    rr(ctx, cx - tw / 2, ny - Math.max(20, wIn * 0.2), tw, Math.max(20, wIn * 0.2), 8);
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
  theme?: TrackTheme,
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
    const cols = flat ? ["#5e4b8b"] : ["#453a75", "#5e4b8b", "#8a76b8"];
    poly(ctx, [[-w * 0.3, 0], [-w * 0.12, -w * 0.95], [w * 0.08, 0]], cols[0] as string);
    poly(ctx, [[-w * 0.05, 0], [w * 0.18, -w * 0.92], [w * 0.34, 0]], cols[1] as string);
    poly(ctx, [[w * 0.1, 0], [w * 0.34, -w * 0.7], [w * 0.46, 0]], cols[2] as string);
    if (!flat) ellipse(ctx, w * 0.16, -w * 0.78, w * 0.04, w * 0.07, "rgba(255,255,255,0.7)");
  } else if (kind === "house" || kind === "stand" || kind === "tower") {
    // buildings with a lit front face and a darker side
    // face, so the roadside reads as solid blocks the
    // kart passes, not flat cut-outs
    const bw = kind === "tower" ? w * 0.62 : w * 0.95;
    const bh = kind === "tower" ? w * 2.1 : kind === "stand" ? w * 0.85 : w * 1.05;
    const wall = theme?.building ?? "#4a4468";
    const roof = theme?.roof ?? "#8e3a5b";
    // side face (in shade)
    poly(ctx, [
      [bw * 0.5, 0], [bw * 0.82, -bh * 0.14],
      [bw * 0.82, -bh - bh * 0.14], [bw * 0.5, -bh],
    ], shade(wall, -0.38));
    // front face catching the dusk
    ctx.fillStyle = flat ? wall : shade(wall, 0.12);
    ctx.fillRect(-bw * 0.5, -bh, bw, bh);
    if (!flat) {
      const wg = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      wg.addColorStop(0, "rgba(255,214,150,0.28)");
      wg.addColorStop(0.5, "rgba(255,214,150,0)");
      wg.addColorStop(1, "rgba(10,14,30,0.3)");
      ctx.fillStyle = wg;
      ctx.fillRect(-bw * 0.5, -bh, bw, bh);
    }
    // roof prism
    poly(ctx, [
      [-bw * 0.62, -bh], [0, -bh - w * 0.34], [bw * 0.62, -bh],
    ], roof);
    poly(ctx, [
      [0, -bh - w * 0.34], [bw * 0.62, -bh], [bw * 0.9, -bh - bh * 0.14],
      [bw * 0.3, -bh - w * 0.34 - bh * 0.14],
    ], shade(roof, -0.35));
    if (kind === "stand") {
      // grandstand tiers with a crowd of dots and a banner
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = shade(wall, -0.15 - row * 0.12);
        ctx.fillRect(-bw * 0.5, -bh + row * bh * 0.3, bw, bh * 0.3);
        if (!flat)
          for (let i = 0; i < 9; i++) {
            const cx0 = -bw * 0.44 + i * bw * 0.11 + hash(seed + row * 9 + i) * bw * 0.04;
            ellipse(ctx, cx0, -bh + row * bh * 0.3 + bh * 0.16,
              Math.max(1, w * 0.028), Math.max(1, w * 0.028),
              ["#ffd54f", "#f48fb1", "#81d4fa", "#ffffff"][Math.floor(hash(seed * 3 + i + row) * 4)] as string);
          }
      }
      ctx.fillStyle = "#c62828";
      ctx.fillRect(-bw * 0.5, -bh - w * 0.1, bw, w * 0.1);
    } else if (!flat) {
      // lit windows
      const cols = kind === "tower" ? 3 : 4;
      const rows = kind === "tower" ? 6 : 3;
      for (let cx0 = 0; cx0 < cols; cx0++)
        for (let cy0 = 0; cy0 < rows; cy0++) {
          if (hash(seed * 7 + cx0 * 13 + cy0 * 29) < 0.35) continue;
          ctx.fillStyle = hash(seed + cx0 + cy0) < 0.7 ? "#ffd54f" : "#b3e5fc";
          const wx = -bw * 0.38 + cx0 * (bw * 0.76 / Math.max(1, cols - 1)) - w * 0.045;
          const wy = -bh + bh * 0.14 + cy0 * (bh * 0.72 / Math.max(1, rows - 1));
          ctx.fillRect(wx, wy, w * 0.09, w * 0.12);
        }
      if (kind === "tower") {
        ellipse(ctx, 0, -bh - w * 0.42, w * 0.07, w * 0.07, "#ffd54f");
        ctx.strokeStyle = "#37474f";
        ctx.lineWidth = Math.max(1.5, w * 0.03);
        ctx.beginPath();
        ctx.moveTo(0, -bh - w * 0.34);
        ctx.lineTo(0, -bh - w * 0.42);
        ctx.stroke();
      }
    }
  } else if (kind === "pine") {
    const trunkH = w * 0.4;
    ctx.fillStyle = "#4e342e";
    ctx.fillRect(-w * 0.045, -trunkH, w * 0.09, trunkH);
    const greens = flat ? ["#1b5e20"] : ["#14402f", "#1b5e20", "#2e7d32"];
    for (let i = 0; i < 3; i++) {
      const tw = w * (0.85 - i * 0.2);
      const ty = -trunkH - i * w * 0.42;
      poly(ctx, [[-tw / 2, ty], [tw / 2, ty], [0, ty - w * 0.62]],
        greens[i % greens.length] as string);
      if (!flat)
        poly(ctx, [[0, ty - w * 0.62], [tw / 2, ty], [0, ty]],
          shade(greens[i % greens.length] as string, -0.3));
    }
  } else if (kind === "rock" || kind === "ice") {
    const base = kind === "ice" ? "#b3e5fc" : "#607d8b";
    poly(ctx, [
      [-w * 0.45, 0], [-w * 0.3, -w * 0.62], [0, -w * 0.95],
      [w * 0.34, -w * 0.55], [w * 0.48, 0],
    ], flat ? base : shade(base, 0.08));
    poly(ctx, [
      [0, -w * 0.95], [w * 0.34, -w * 0.55], [w * 0.48, 0], [w * 0.05, 0],
    ], shade(base, -0.32));
    if (!flat) {
      poly(ctx, [[-w * 0.3, -w * 0.62], [0, -w * 0.95], [-w * 0.05, -w * 0.4]],
        "rgba(255,255,255,0.55)");
      if (kind === "ice")
        ellipse(ctx, w * 0.12, -w * 0.72, w * 0.05, w * 0.09, "rgba(255,255,255,0.9)");
    }
  } else {
    // stone pillar with a gold capital and a star lamp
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
  const detail = perf ? 0 : light ? 1 : pretty ? 3 : 2;
  // パフォーマンス: shorter view distance plus a bare
  // road (below) — the kart screen issued ~5,300 canvas
  // commands a frame, several times any tower screen
  const drawDist = perf ? 44 : light ? 78 : pretty ? 135 : 108;
  const p = s.player;
  const theme = s.track.theme;
  const t = s.time + (s.phase === "countdown" ? 3.45 - s.countT : 0);
  // horizon pitches over hills and lifts while gliding
  const horizon = viewH * (0.40 + s.cam.pitch) - p.height * viewH * 0.03;
  // camera roll: the whole scene leans into the curve
  ctx.save();
  if (!perf && Math.abs(s.cam.roll) > 0.0005) {
    ctx.translate(viewW / 2, viewH * 0.62);
    ctx.rotate(s.cam.roll);
    ctx.translate(-viewW / 2, -viewH * 0.62);
  }

  // ----- sky -----
  if (perf) {
    // パフォーマンスでも空と山はコースの色で平らに描く。
    // 真っ白な背景は「背景がバグってる」判定（2026-12-29）。
    // 塗りは数回だけなので軽さは変わらない
    ctx.fillStyle = theme.sky[1];
    ctx.fillRect(0, 0, viewW, horizon);
    ctx.fillStyle = theme.sky[3];
    ctx.fillRect(0, horizon * 0.82, viewW, horizon * 0.18 + 2);
    ctx.fillStyle = theme.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 2);
    for (let i = 0; i <= 8; i++) {
      const mx = (i / 8) * viewW;
      const my = horizon - viewH * (0.10 + 0.09 *
        Math.abs(Math.sin(i * 2.3 + s.bgOffset * 6)));
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(viewW, horizon + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = theme.ground[1];
    ctx.fillRect(0, horizon, viewW, viewH - horizon);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(0.45, theme.sky[1]);
    sky.addColorStop(0.78, theme.sky[2]);
    sky.addColorStop(1, theme.sky[3]);
    ctx.fillStyle = sky;
    ctx.fillRect(-viewW * 0.08, -viewH * 0.08, viewW * 1.16, viewH * 1.16);
    // bgOffset runs negative through left-hand bends;
    // a raw % then parks stars/clouds off-screen and
    // snaps the sun and tower across the sky at every
    // wrap (the reported background bug on this painter)
    const wrap01 = (v: number) => ((v % 1) + 1) % 1;
    // stars fading in overhead
    if (!light) {
      for (let i = 0; i < 70; i++) {
        const sx = wrap01(hash(i * 3 + 1) + s.bgOffset * 0.12) * viewW;
        const sy = hash(i * 7 + 2) * horizon * 0.62;
        ctx.globalAlpha = 0.25 + hash(i * 11) * 0.6 * (1 - sy / horizon);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // setting sun with a halo: drifts smoothly with the
    // heading and never jumps at a wrap
    const sunX = viewW * (0.63 - 0.09 * Math.sin(s.bgOffset * Math.PI * 2));
    const sunY = horizon * 0.82;
    if (!light) {
      const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, viewH * 0.34);
      halo.addColorStop(0, "rgba(255,183,77,0.5)");
      halo.addColorStop(1, "rgba(255,183,77,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(sunX - viewH * 0.34, sunY - viewH * 0.34, viewH * 0.68, viewH * 0.68);
    }
    ellipse(ctx, sunX, sunY, viewH * 0.055, viewH * 0.055, theme.sun);
    ellipse(ctx, sunX, sunY, viewH * 0.042, viewH * 0.042, "#fff8e1");
    // clouds drifting past
    ctx.fillStyle = "rgba(255,205,210,0.5)";
    for (let i = 0; i < (light ? 3 : 6); i++) {
      const cx = (wrap01((hash(i * 13 + 4) + t * 0.004 * (1 + i * 0.3) - s.bgOffset * 0.3) / 1.2) * 1.2 - 0.1) * viewW;
      const cy = horizon * (0.16 + hash(i * 17) * 0.4);
      const cw = viewW * (0.1 + hash(i * 19) * 0.12);
      ellipse(ctx, cx, cy, cw * 0.42, cw * 0.07, "rgba(255,205,210,0.22)");
      ellipse(ctx, cx + cw * 0.2, cy - cw * 0.04, cw * 0.26, cw * 0.06, "rgba(255,224,226,0.26)");
    }
    // far mountains, three parallax layers
    // (cg-kart-mountain-1226): 稜線は複数のうねりの
    // 重なりで山ごとに形を変え、斜面は上り・下りで
    // 明暗を分け、高い峰には雪を描く
    const ridge = (amp: number, col: string, shade: string,
      off: number, seed: number, snow: boolean) => {
      const step = viewW / 48;
      const pts: [number, number][] = [];
      for (let x = 0; x <= viewW + step; x += step) {
        const u = x / viewW + off;
        const y = horizon - amp * (0.3 + 0.7 * Math.abs(
          Math.sin(u * 7.3 + seed) * 0.62 +
          Math.sin(u * 13.7 + seed * 2.1) * 0.26 +
          Math.sin(u * 29.1 + seed * 3.7) * 0.12));
        pts.push([x, y]);
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, horizon + 2);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(viewW, horizon + 2);
      ctx.closePath();
      ctx.fill();
      // 影の斜面: 下り側の面を暗く重ねる
      ctx.fillStyle = shade;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1] as [number, number];
        const [x1, y1] = pts[i] as [number, number];
        if (y1 <= y0) continue;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, horizon + 2);
        ctx.lineTo(x0, horizon + 2);
        ctx.closePath();
        ctx.fill();
      }
      if (snow) {
        ctx.fillStyle = "rgba(238,243,247,0.92)";
        for (let i = 1; i < pts.length - 1; i++) {
          const [x, y] = pts[i] as [number, number];
          const [, yp] = pts[i - 1] as [number, number];
          const [, yn] = pts[i + 1] as [number, number];
          if (y >= yp || y >= yn || y > horizon - amp * 0.72)
            continue;
          const w = step * 1.5, d = amp * 0.13;
          ctx.beginPath();
          ctx.moveTo(x - w, y + d);
          ctx.lineTo(x, y);
          ctx.lineTo(x + w, y + d * 0.8);
          ctx.lineTo(x + w * 0.35, y + d * 0.55);
          ctx.lineTo(x, y + d * 0.95);
          ctx.lineTo(x - w * 0.4, y + d * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }
    };
    ridge(viewH * 0.24, theme.mountainFar, "rgba(20,28,48,0.18)",
      s.bgOffset * 0.4, 1.7, true);
    ridge(viewH * 0.16, theme.mountainNear, "rgba(12,20,36,0.28)",
      s.bgOffset * 0.85, 4.2, true);
    ridge(viewH * 0.09, theme.ground[1], "rgba(10,24,16,0.25)",
      s.bgOffset * 1.5, 7.9, false);
    // the star tower silhouette on its hill: a round
    // observatory tower with a dome and lit round windows
    // the tower crosses the whole sky and wraps only
    // while fully off-screen on both sides
    const catX = viewW * (1.2 - wrap01((s.bgOffset * 0.8) / 1.4) * 1.4);
    const catY = horizon + 2;
    const cs = viewH * 0.00115;
    ctx.fillStyle = "#141c33";
    // tapered round tower
    poly(ctx, [
      [catX - 34 * cs, catY], [catX - 24 * cs, catY - 168 * cs],
      [catX + 24 * cs, catY - 168 * cs], [catX + 34 * cs, catY],
    ], "#141c33");
    // side turrets with cone roofs
    for (const tx of [-62, 62]) {
      ctx.fillRect(catX + tx * cs - 13 * cs, catY - 118 * cs, 26 * cs, 118 * cs);
      poly(ctx, [[catX + tx * cs - 18 * cs, catY - 118 * cs], [catX + tx * cs, catY - 168 * cs], [catX + tx * cs + 18 * cs, catY - 118 * cs]], "#141c33");
      ellipse(ctx, catX + tx * cs, catY - 174 * cs, 4 * cs, 4 * cs, "#ffd54f");
    }
    // observatory dome + star finial
    ctx.beginPath();
    ctx.arc(catX, catY - 168 * cs, 30 * cs, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(catX - 2 * cs, catY - 216 * cs, 4 * cs, 20 * cs);
    ellipse(ctx, catX, catY - 222 * cs, 6 * cs, 6 * cs, "#ffd54f");
    // lit round windows spiralling up the tower
    const glassCols = ["#4fc3f7", "#ba68c8", "#ffd54f", "#81c784", "#f48fb1"];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = glassCols[i % glassCols.length] as string;
      const wy = catY - (26 + i * 20) * cs;
      const wx = catX + Math.sin(i * 1.4) * 13 * cs;
      ctx.beginPath();
      ctx.arc(wx, wy, 5.5 * cs, 0, Math.PI * 2);
      ctx.fill();
    }
    ellipse(ctx, catX, catY - 182 * cs, 8 * cs, 8 * cs, "#fff3c4");
  }

  // ----- road -----
  const position = p.dist;
  const baseSeg = segAt(s.track, position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = segAt(s.track, position + PLAYER_Z);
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
    // FOV widening: at speed the world spreads outward
    // from the centre, which is most of the speed feel
    const fov = s.cam.fov;
    return {
      scale,
      x: viewW / 2 + (scale * (worldX - camX) * viewW * fov) / 2,
      y: horizon + (scale * (camY - worldY) * viewH * (0.92 + 0.08 * fov)) / 2,
      w: (scale * ROAD_WIDTH * viewW * fov) / 2,
    };
  };

  const camY = CAMERA_HEIGHT + playerY + p.height * 620;
  const camX = s.cam.x * ROAD_WIDTH;
  const camZReal = position - PLAYER_Z; // camera behind the kart
  const lapBase = Math.floor(position / s.track.len) * s.track.len;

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
    const seg = s.track.segs[(baseSeg.index + n) % s.track.segs.length] as Segment;
    const looped = seg.index < baseSeg.index;
    const fog = perf ? 0 : Math.pow(n / drawDist, 2) * fogDensity / 5;
    const z1 = seg.p1.z + (looped ? s.track.len : 0);
    const z2 = seg.p2.z + (looped ? s.track.len : 0);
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
    const inGlide = seg.index >= s.track.glideFrom && seg.index < s.track.glideTo;
    // banking: the road surface tilts into the curve
    const b1 = perf ? 0 : seg.curve * p1.w * 0.013;
    const b2 = perf ? 0 : seg.curve * p2.w * 0.013;
    // ground (water / gorge under the glide zone)
    ctx.fillStyle = perf ? theme.ground[0]
      : inGlide ? theme.water
      : alt ? theme.ground[0] : theme.ground[1];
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
    // dirt shoulder outside the rumble strip (not on
    // the glide bridge), the same brown band as 3D.
    // パフォーマンス skips shoulder, rumble and lane
    // dashes: ground + asphalt alone keep the road edge
    // unmistakable, at four fewer quads per row. The
    // shortcut spill and glide pad below still draw —
    // those are gameplay cues, not decoration.
    if (!inGlide && !perf) {
      const dCol = perf ? "#c9b096" : alt ? "#8d6e63" : "#7a5c4d";
      const dw1 = p1.w * 0.3, dw2 = p2.w * 0.3;
      quad(p1.x - p1.w - r1 - dw1, p1.y + b1, p1.x - p1.w - r1, p1.y + b1,
        p2.x - p2.w - r2, p2.y + b2, p2.x - p2.w - r2 - dw2, p2.y + b2, dCol);
      quad(p1.x + p1.w + r1, p1.y - b1, p1.x + p1.w + r1 + dw1, p1.y - b1,
        p2.x + p2.w + r2 + dw2, p2.y - b2, p2.x + p2.w + r2, p2.y - b2, dCol);
    }
    // rumble strips
    const rumble = isStart
      ? (seg.index % 2 ? "#263238" : "#ffffff")
      : alt ? "#e53935" : "#f5f5f5";
    if (!perf) {
      quad(p1.x - p1.w - r1, p1.y + b1, p1.x - p1.w, p1.y + b1, p2.x - p2.w, p2.y + b2, p2.x - p2.w - r2, p2.y + b2, inGlide ? "#42a5f5" : rumble);
      quad(p1.x + p1.w + r1, p1.y - b1, p1.x + p1.w, p1.y - b1, p2.x + p2.w, p2.y - b2, p2.x + p2.w + r2, p2.y - b2, inGlide ? "#42a5f5" : rumble);
    }
    // asphalt with a dusk sheen (a bridge deck over the
    // glide zone, planks catching the light)
    quad(p1.x - p1.w, p1.y + b1, p1.x + p1.w, p1.y - b1, p2.x + p2.w, p2.y - b2, p2.x - p2.w, p2.y + b2,
      perf ? (alt ? "#90a4ae" : "#78909c")
        : inGlide ? (alt ? "#7a5c42" : "#6d5138")
        : alt ? theme.road[0] : theme.road[1]);
    if (inGlide && !perf && seg.index % 2 === 0) {
      ctx.strokeStyle = "rgba(255,224,178,0.35)";
      ctx.lineWidth = Math.max(1, p1.w * 0.008);
      ctx.beginPath();
      ctx.moveTo(p1.x - p1.w, p1.y + b1);
      ctx.lineTo(p1.x + p1.w, p1.y - b1);
      ctx.stroke();
    }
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
      quad(p1.x - p1.w, p1.y + b1, p1.x - p1.w + e1 * 2, p1.y + b1, p2.x - p2.w + e2 * 2, p2.y + b2, p2.x - p2.w, p2.y + b2, inGlide ? "#81d4fa" : "#c9a227");
      quad(p1.x + p1.w - e1 * 2, p1.y - b1, p1.x + p1.w, p1.y - b1, p2.x + p2.w, p2.y - b2, p2.x + p2.w - e2 * 2, p2.y - b2, inGlide ? "#81d4fa" : "#c9a227");
    }
    // the hairpin cuts are not drawn as shortcuts at
    // all: just the dirt shoulder spilling a little
    // further onto the inside edge, in the shoulder's
    // own colours. No gold line, no arrows — hidden.
    for (const sc of s.track.shortcuts) {
      if (sc.kind === "glide") continue;
      if (seg.index < sc.from || seg.index >= sc.to) continue;
      const inner = 0.96, outer = sc.kind === "grand" ? 1.44 : 1.38;
      const a1 = p1.x + sc.side * inner * p1.w;
      const a2 = p1.x + sc.side * outer * p1.w;
      const b1x = p2.x + sc.side * inner * p2.w;
      const b2x = p2.x + sc.side * outer * p2.w;
      quad(a1, p1.y, a2, p1.y, b2x, p2.y, b1x, p2.y,
        perf ? "#c9b096" : alt ? "#8d6e63" : "#7a5c4d");
    }
    // the glider pad: a blue deck across the whole road
    // rising to the lip where the kite opens, white
    // chevrons pointing up it. Drawn in every mode —
    // this is where gliding starts, and it should read
    // from far down the road.
    {
      const padSegs = GLIDE_PAD_LEN / SEG_LEN;
      const padEndSeg = glidePadEnd(s.track) / SEG_LEN;
      const u = (seg.index - (padEndSeg - padSegs)) / padSegs;
      if (u >= 0 && u < 1) {
        quad(p1.x - p1.w * 1.08, p1.y, p1.x + p1.w * 1.08, p1.y,
          p2.x + p2.w * 1.08, p2.y, p2.x - p2.w * 1.08, p2.y,
          perf ? "#64b5f6" : alt ? "#1e88e5" : "#1976d2");
        // white edge lines up both sides of the deck
        for (const side of [-1, 1]) {
          const e = 0.045;
          quad(p1.x + side * p1.w * (1.08 - e), p1.y,
            p1.x + side * p1.w * 1.08, p1.y,
            p2.x + side * p2.w * 1.08, p2.y,
            p2.x + side * p2.w * (1.08 - e), p2.y, "#ffffff");
        }
        // chevron stripes across the deck
        if (Math.floor(u * 7) % 2 === 0) {
          const cw1 = p1.w * 0.52, cw2 = p2.w * 0.52;
          quad(p1.x - cw1, p1.y, p1.x, p1.y - (p1.y - p2.y) * 0.9,
            p2.x, p2.y - (p1.y - p2.y) * 0.9, p2.x - cw2, p2.y,
            "rgba(255,255,255,0.9)");
          quad(p1.x, p1.y - (p1.y - p2.y) * 0.9, p1.x + cw1, p1.y,
            p2.x + cw2, p2.y, p2.x, p2.y - (p1.y - p2.y) * 0.9,
            "rgba(255,255,255,0.9)");
        }
      }
    }
    // lane dashes (not in パフォーマンス: bare road)
    if (alt && !isStart && !perf) {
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
      ctx.fillStyle = theme.fog;
      ctx.fillRect(0, p2.y, viewW, p1.y - p2.y + 1);
      ctx.globalAlpha = 1;
    }
    proj.set(seg.index, { x: p1.x, y: p1.y, w: p1.w, scale: p1.scale, clip: row.clip });
  }

  // ----- scenery + CPU karts, far to near -----
  const cpuBySeg = new Map<number, CpuRacer[]>();
  for (const c of s.cpus) {
    const idx = segAt(s.track, c.dist).index;
    const arr = cpuBySeg.get(idx) ?? [];
    arr.push(c);
    cpuBySeg.set(idx, arr);
  }
  // the TA ghost rides the same painter, translucent
  const ghostPos2d = s.mode === "ta" ? ghostAt(s) : null;
  if (ghostPos2d && s.looks.length > 1) {
    const gc = {
      look: 1, dist: ghostPos2d.dist, x: ghostPos2d.x,
      angle: ghostPos2d.angle, height: ghostPos2d.height,
      gliding: ghostPos2d.height > 0.35, drifting: false,
      boostT: 0, phase: 0,
    } as CpuRacer;
    const idx = segAt(s.track, gc.dist).index;
    const arr = cpuBySeg.get(idx) ?? [];
    arr.push(gc);
    cpuBySeg.set(idx, arr);
  }
  for (let n = drawDist - 1; n >= 0; n--) {
    const seg = s.track.segs[(baseSeg.index + n) % s.track.segs.length] as Segment;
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
      drawSprite(ctx, seg.sprite.kind, destX, pr.y, destW, perf, t, seg.index, theme);
    }
    // guardrails: posts and a rail line running along
    // both edges, so the road's boundary and the curve
    // ahead read as solid structure
    if (!perf && !(light && n % 2 === 1)) {
      const nextPr = proj.get((seg.index + 1) % s.track.segs.length);
      if (nextPr && pr.w > 14) {
        for (const side of [-1, 1]) {
          const ex1 = pr.x + side * pr.w * 1.46;
          const ex2 = nextPr.x + side * nextPr.w * 1.46;
          const railH1 = pr.w * 0.055, railH2 = nextPr.w * 0.055;
          ctx.strokeStyle = seg.index % 6 < 3 ? "rgba(236,239,241,0.9)" : "rgba(229,57,53,0.9)";
          ctx.lineWidth = Math.max(1.2, pr.w * 0.014);
          ctx.beginPath();
          ctx.moveTo(ex1, pr.y - railH1);
          ctx.lineTo(ex2, nextPr.y - railH2);
          ctx.stroke();
          if (seg.index % 3 === 0) {
            ctx.strokeStyle = "#455a64";
            ctx.lineWidth = Math.max(1.2, pr.w * 0.016);
            ctx.beginPath();
            ctx.moveTo(ex1, pr.y);
            ctx.lineTo(ex1, pr.y - railH1);
            ctx.stroke();
          }
        }
      }
    }
    // glide zone gate: banners where the kite opens
    if (seg.index === s.track.glideFrom || seg.index === s.track.glideTo) {
      const gw = pr.w * 1.2;
      const gh = Math.min(viewH * 0.3, pr.w * 0.85);
      if (gw > 20) {
        ctx.fillStyle = "#263238";
        ctx.fillRect(pr.x - gw, pr.y - gh, Math.max(3, gw * 0.045), gh);
        ctx.fillRect(pr.x + gw - Math.max(3, gw * 0.045), pr.y - gh, Math.max(3, gw * 0.045), gh);
        ctx.fillStyle = seg.index === s.track.glideFrom ? "#0277bd" : "#2e7d32";
        rr(ctx, pr.x - gw, pr.y - gh, gw * 2, gh * 0.26, 6);
        ctx.fill();
        if (gh > 46) {
          ctx.font = `900 ${Math.min(34, gh * 0.17)}px ${FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(seg.index === s.track.glideFrom ? "カイト滑空！" : "着地", pr.x, pr.y - gh + gh * 0.13);
        }
      }
    }
    if (seg.chevron !== 0) {
      const scale = pr.scale;
      const bw = (scale * 900 * viewW) / 2;
      const bx = pr.x + (scale * -seg.chevron * 1.62 * ROAD_WIDTH * viewW) / 2;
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
    // jump ramp on this segment: orange wedge, gold lip
    for (const ramp of s.track.ramps) {
      if (ramp.seg !== seg.index) continue;
      const rw = pr.w * 0.37;
      const rx0 = pr.x + ramp.x * pr.w;
      const rh = Math.min(viewH * 0.16, pr.w * 0.34);
      poly(ctx, [
        [rx0 - rw, pr.y], [rx0 + rw, pr.y],
        [rx0 + rw * 0.82, pr.y - rh], [rx0 - rw * 0.82, pr.y - rh],
      ], perf ? "#ef9a9a" : "#f57c00");
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(rx0 - rw * 0.45, pr.y - rh * 0.3);
      ctx.lineTo(rx0, pr.y - rh * 0.62);
      ctx.lineTo(rx0 + rw * 0.45, pr.y - rh * 0.3);
      ctx.lineTo(rx0 + rw * 0.45, pr.y - rh * 0.12);
      ctx.lineTo(rx0, pr.y - rh * 0.44);
      ctx.lineTo(rx0 - rw * 0.45, pr.y - rh * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd54f";
      ctx.fillRect(rx0 - rw * 0.82, pr.y - rh - Math.max(2, rh * 0.08),
        rw * 1.64, Math.max(2, rh * 0.08));
    }
    // coins on this segment: spinning gold discs
    for (let ci = 0; ci < s.track.coins.length; ci++) {
      const coin = s.track.coins[ci] as TrackCoin;
      if (coin.seg !== seg.index) continue;
      if (s.time - (s.coinTakenAt[ci] as number) < COIN_RESPAWN) continue;
      const cw = Math.max(4, pr.w * 0.085);
      const cxp = pr.x + coin.x * pr.w;
      const cyp = pr.y - cw * (coin.air ? 2.6 : 1.15) +
        Math.sin(t * 3 + seg.index) * cw * 0.12;
      const squash = Math.abs(Math.cos(t * 3.4 + seg.index * 0.7));
      ellipse(ctx, cxp, cyp, cw * (0.25 + 0.75 * squash), cw, "#c9a227");
      ellipse(ctx, cxp, cyp, cw * 0.78 * (0.25 + 0.75 * squash),
        cw * 0.78, "#ffd54f");
      if (cw > 9 && squash > 0.45) {
        ctx.fillStyle = "#fff8e1";
        ctx.font = `900 ${Math.round(cw * 0.95)}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", cxp, cyp + 1);
      }
    }
    const cpusHere = cpuBySeg.get(seg.index);
    if (cpusHere) {
      for (const c of cpusHere) {
        // only draw CPUs ahead of the camera segment
        const ahead = ((c.dist - position) % s.track.len + s.track.len) % s.track.len;
        if (ahead > drawDist * SEG_LEN) continue;
        const pct = (c.dist % SEG_LEN) / SEG_LEN;
        const next = proj.get((seg.index + 1) % s.track.segs.length);
        const scale = lerp(pr.scale, next?.scale ?? pr.scale, pct);
        const destX = lerp(pr.x, next?.x ?? pr.x, pct) +
          (scale * c.x * ROAD_WIDTH * viewW) / 2;
        const destY = lerp(pr.y, next?.y ?? pr.y, pct);
        const destW = Math.min(viewW * 0.30, (scale * 300 * viewW) / 2);
        if (destW < 6) continue;
        const isGhost = s.mode === "ta" && c.look === 1;
        if (isGhost) ctx.globalAlpha = 0.45;
        drawKart(ctx, s.looks[c.look] as RacerLook, destX, destY, destW,
          c.angle, Math.sign(c.angle), t + c.phase,
          {
            detail,
            boost: c.boostT > 0 ? 1 : 0,
            wheelSpin: c.dist * 0.02,
            name: isGhost
              ? `ゴースト ${(s.looks[c.look] as RacerLook).name}`
              : (s.looks[c.look] as RacerLook).name,
            lift: c.height * destW * 0.62,
            kite: c.gliding,
          });
        if (isGhost) ctx.globalAlpha = 1;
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
  const kartW = Math.min(Math.max(viewW * 0.13, 110), viewH * 0.30, 230) *
    (1 - speedPct * 0.045 - (p.boostT > 0 ? 0.03 : 0));
  const bounce = p.offroad && p.speed > 400
    ? Math.abs(Math.sin(t * 34)) * viewH * 0.012
    : Math.sin(t * 17) * viewH * 0.0022 * speedPct;
  // the kart sits off-centre by however much the lagging
  // camera has not caught up with its line
  const kartX = viewW / 2 + (p.x - s.cam.x) * viewW * 0.3 +
    p.steerVis * viewW * 0.012 - p.angle * viewW * 0.02;
  const kartY = viewH * 0.975 - bounce;
  const kartLift = p.height * viewH * 0.16 +
    (p.hopT > 0 ? Math.sin((1 - p.hopT / 0.22) * Math.PI) * viewH * 0.018 : 0);

  // drift smoke + tier sparks from the rear tyres. The
  // sparks carry the charge stage, so they show in every
  // quality (パフォーマンス included); only the smoke and
  // the other dressing stay off on the light side.
  if (s.phase !== "countdown") {
    if (p.drifting) {
      const tier = chargeTier(p.charge);
      const spark = driftSparkStyle(tier);
      for (const side of [-1, 1]) {
        if (!perf)
          fxPool.push({
            x: kartX + side * kartW * 0.42 - p.angle * kartW * 0.3,
            y: kartY - kartW * 0.05,
            vx: -p.driftDir * (60 + Math.random() * 90),
            vy: -40 - Math.random() * 70,
            life: 0, maxLife: 0.6, size: kartW * (0.1 + Math.random() * 0.09),
            color: "rgba(236,239,241,0.55)", kind: "smoke", rot: 0,
          });
        if (tier > 0)
          for (let i = 0; i < spark.count; i++)
            // 発生は秒単位の計画どおり（高fpsで増えない）。
            // 横と後ろだけへ小さく飛ばし、前方を塞がない
            if (Math.random() <
                Math.min(1, DRIFT_SPARK_SPAWN_P * dt * 60))
              fxPool.push({
                x: kartX + side * kartW * 0.44 - p.angle * kartW * 0.3,
                y: kartY - kartW * 0.04,
                vx: -p.driftDir * (90 + Math.random() * 130) *
                  (0.8 + tier * 0.25),
                vy: -30 - Math.random() * 70 * (0.8 + tier * 0.3),
                life: 0, maxLife: spark.life,
                size: (2 + Math.random() * 2.5) * spark.size,
                color: spark.color, kind: "spark", rot: 0,
              });
      }
    }
    if (!perf && p.offroad && p.speed > 900 && Math.random() < 0.8)
      fxPool.push({
        x: kartX + (Math.random() - 0.5) * kartW * 0.8,
        y: kartY - 4,
        vx: (Math.random() - 0.5) * 120, vy: -70 - Math.random() * 90,
        life: 0, maxLife: 0.5, size: kartW * 0.07,
        color: "rgba(165,214,167,0.6)", kind: "dust", rot: 0,
      });
    if (!perf && s.phase === "finished" && Math.random() < 0.5)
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
      detail,
      boost: p.boostT > 0 ? p.boostTier : 0,
      wheelSpin: p.dist * 0.02,
      lift: kartLift,
      kite: p.gliding,
    });

  // boost speed lines (pretty / normal)
  if (!perf && !light && (p.boostT > 0 || p.gliding || speedPct > 1.02)) {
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
  ctx.restore(); // camera roll ends; HUD stays level
  drawRaceHud(ctx, viewW, viewH, s, perf, t);
}

const fmtRaceTime = (sec: number) => {
  const m = Math.floor(sec / 60);
  const ss = sec - m * 60;
  return `${m}:${ss.toFixed(2).padStart(5, "0")}`;
};

// the minimap's static half (panel, course outline,
// glide zone, goal, labels) is painted once into an
// offscreen canvas and blitted each HUD redraw; only
// the racer dots move. Tracing ~180 outline points
// three times per redraw was pure waste on weak CPUs.
let minimapCache: { key: string; c: HTMLCanvasElement } | null = null;
function minimapBase(
  track: TrackData, mw: number, mh: number, perf: boolean, panel: string,
): HTMLCanvasElement | null {
  const key = `${track.id}|${mw}x${mh}|${perf ? 1 : 0}`;
  if (minimapCache?.key === key) return minimapCache.c;
  if (typeof document === "undefined") return null;
  const SS = 2; // supersample so the blit stays crisp
  const c = document.createElement("canvas");
  c.width = mw * SS;
  c.height = mh * SS;
  const g = c.getContext("2d");
  if (!g) return null;
  g.scale(SS, SS);
  g.textBaseline = "middle";
  g.fillStyle = panel;
  rr(g, 0, 0, mw, mh, 14);
  g.fill();
  if (!perf) {
    g.strokeStyle = "rgba(201,162,39,0.8)";
    g.lineWidth = 2;
    rr(g, 0, 0, mw, mh, 14);
    g.stroke();
  }
  const pad = 16;
  const iw = mw - pad * 2, ih = mh - pad * 2 - 14;
  const trace = (from: number, to: number) => {
    g.beginPath();
    for (let i = from; i <= to; i += 3) {
      const m = track.map[i % track.map.length] as { x: number; y: number };
      const x = pad + m.x * iw;
      const y = pad + 12 + m.y * ih;
      if (i === from) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  };
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = perf ? "#90a4ae" : "rgba(255,255,255,0.85)";
  g.lineWidth = mw > 160 ? 7 : 5.5;
  trace(0, track.map.length);
  g.strokeStyle = perf ? "#546e7a" : "#3d4457";
  g.lineWidth = mw > 160 ? 4.4 : 3.4;
  trace(0, track.map.length);
  g.strokeStyle = "#42a5f5";
  trace(track.glideFrom, track.glideTo);
  // shortcuts are not marked on the map either
  // goal: a small checker square at the start line
  const gm = track.map[0] as { x: number; y: number };
  const gx0 = pad + gm.x * iw, gy0 = pad + 12 + gm.y * ih;
  const gs = mw > 160 ? 11 : 9;
  for (let gy = 0; gy < 2; gy++)
    for (let gx = 0; gx < 2; gx++) {
      g.fillStyle = (gx + gy) % 2 ? "#263238" : "#ffffff";
      g.fillRect(gx0 - gs / 2 + gx * gs / 2, gy0 - gs / 2 + gy * gs / 2, gs / 2, gs / 2);
    }
  g.strokeStyle = "#ffd54f";
  g.lineWidth = 1.6;
  g.strokeRect(gx0 - gs / 2, gy0 - gs / 2, gs, gs);
  g.font = `900 ${mw > 160 ? 14 : 12}px ${FONT}`;
  g.textAlign = "left";
  g.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.85)";
  g.fillText("コース", 12, 15);
  g.textAlign = "right";
  g.fillStyle = "#42a5f5";
  g.fillText("青=滑空", mw - 12, 15);
  minimapCache = { key, c };
  return c;
}

export function drawRaceHud(
  ctx: CanvasRenderingContext2D,
  viewW: number, viewH: number,
  s: RaceState, perf: boolean, t: number, fps = 0,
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
  const taDelta = s.mode === "ta" ? ghostDelta(s) : null;
  if (s.mode === "ta" && !s.ghost) {
    ctx.fillStyle = perf ? "#bf360c" : "#ffd54f";
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText("記録", 28, 42);
    ctx.font = `900 13px ${FONT}`;
    ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.8)";
    ctx.fillText("タイムアタック", 28, 66);
  } else {
    ctx.fillStyle = place === 1 ? "#ffd54f" : ink;
    ctx.font = `900 46px ${FONT}`;
    ctx.fillText(`${place}位`, 28, 50);
    ctx.font = `900 17px ${FONT}`;
    ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.75)";
    ctx.fillText(s.mode === "ta" ? "/ ゴースト" : "/ 8人", 108, 58);
  }

  // lap + time under it (TA adds the ghost delta row)
  ctx.fillStyle = panel;
  rr(ctx, 14, 94, 228, s.mode === "ta" ? 86 : 58, 12);
  ctx.fill();
  if (s.mode === "ta") {
    ctx.font = `900 19px ${FONT}`;
    ctx.fillStyle = taDelta === null
      ? (perf ? "#455a64" : "rgba(255,255,255,0.8)")
      : taDelta >= 0 ? "#a5d6a7" : "#ef9a9a";
    ctx.fillText(
      s.ghost
        ? taDelta === null
          ? `ゴースト ${fmtRaceTime(s.ghost.time)}`
          : `ゴースト ${taDelta >= 0 ? "-" : "+"}${Math.abs(taDelta).toFixed(2)}秒`
        : "自己ベストを目指せ",
      28, 168);
  }
  ctx.fillStyle = ink;
  ctx.font = `900 24px ${FONT}`;
  const lapShown = Math.min(s.lap, RACE_LAPS);
  ctx.fillText(`${lapShown} / ${RACE_LAPS} 周`, 28, 116);
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.88)";
  ctx.fillText(fmtRaceTime(s.time), 28, 140);
  const bestLap = s.lapTimes.length ? Math.min(...s.lapTimes) : null;
  if (bestLap !== null) {
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`ベスト ${fmtRaceTime(bestLap)}`, 124, 140);
  }

  // held coins under the lap panel: count, cap, and
  // the top-speed bonus they are giving right now.
  // A fresh pickup or loss pops beside it.
  {
    const pop = s.time - p.coinDeltaAt < 1.1 && p.coinDelta !== 0;
    ctx.fillStyle = panel;
    const coinY = s.mode === "ta" ? 188 : 158;
    rr(ctx, 14, coinY, 196, 52, 12);
    ctx.fill();
    if (!perf) {
      ctx.strokeStyle = "rgba(255,213,79,0.85)";
      ctx.lineWidth = 2;
      rr(ctx, 14, coinY, 196, 52, 12);
      ctx.stroke();
    }
    const cx0 = 42, cy0 = coinY + 26;
    const coinR = 15 + (p.coinFlashT > 0 ? Math.sin(p.coinFlashT * 9) * 2.2 : 0);
    ellipse(ctx, cx0, cy0, coinR, coinR, "#c9a227");
    ellipse(ctx, cx0, cy0, coinR * 0.8, coinR * 0.8, "#ffd54f");
    ellipse(ctx, cx0, cy0, coinR * 0.52, coinR * 0.52, "#ffb300");
    ctx.fillStyle = "#fff8e1";
    ctx.font = `900 ${Math.round(coinR * 0.95)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("★", cx0, cy0 + 1);
    ctx.textAlign = "left";
    ctx.fillStyle = p.coins >= COIN_MAX ? "#ffd54f" : ink;
    ctx.font = `900 27px ${FONT}`;
    ctx.fillText(`${p.coins}`, 66, coinY + 27);
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.75)";
    ctx.fillText(`/ ${COIN_MAX}`, 66 + (p.coins >= 10 ? 34 : 19), coinY + 31);
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = perf ? "#37474f" : "rgba(255,224,130,0.95)";
    ctx.fillText(
      p.coins > 0
        ? `速さ +${(p.coins * COIN_SPEED_PCT).toFixed(1)}%`
        : "最高速↑",
      122, coinY + 27,
    );
    if (pop) {
      ctx.font = `900 24px ${FONT}`;
      ctx.fillStyle = p.coinDelta > 0 ? "#ffd54f" : "#ef5350";
      ctx.fillText(
        p.coinDelta > 0 ? `+${p.coinDelta}` : `${p.coinDelta}`,
        218, coinY + 20 - (s.time - p.coinDeltaAt) * 14,
      );
    }
  }

  if (fps > 0) {
    const fpsY = (s.mode === "ta" ? 188 : 158) + 60;
    ctx.fillStyle = panel;
    rr(ctx, 14, fpsY, 96, 26, 9);
    ctx.fill();
    ctx.font = `800 14px ${FONT}`;
    ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.85)";
    ctx.fillText(`${Math.round(fps)}コマ/秒`, 24, fpsY + 13);
  }

  // progress bar with every racer as a dot (kept clear
  // of the minimap at the top right)
  const mapW = viewW > 640 ? 196 : 132;
  const barW = Math.min(viewW * 0.4, 420, viewW - 210 - mapW);
  const barX = Math.max(176, (viewW - barW) / 2 - mapW * 0.18);
  if (barW > 80) {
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
  const total = s.track.len * RACE_LAPS;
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
  const gpBar = s.mode === "ta" ? ghostAt(s) : null;
  if (gpBar) dot(gpBar.dist, "#ffffff", false);
  dot(p.dist, (s.looks[0] as RacerLook).kart, true);
  }

  // ----- minimap: the course shape, the glide zone,
  // the goal, and every racer; you are the gold diamond.
  // The static half is a cached blit (minimapBase);
  // only the dots are drawn per redraw.
  {
    const mw = mapW, mh = viewW > 640 ? 168 : 118;
    const mx = viewW - mw - 12, my = 12;
    const base = minimapBase(s.track, mw, mh, perf, panel);
    if (base) ctx.drawImage(base, mx, my, mw, mh);
    const pad = 16;
    const iw = mw - pad * 2, ih = mh - pad * 2 - 14;
    const pt = (dist: number) => {
      const frac = ((dist % s.track.len) + s.track.len) % s.track.len / s.track.len;
      const f = frac * s.track.map.length;
      const i0 = Math.floor(f) % s.track.map.length;
      const i1 = (i0 + 1) % s.track.map.length;
      const a = s.track.map[i0] as { x: number; y: number };
      const b = s.track.map[i1] as { x: number; y: number };
      const u = f - Math.floor(f);
      return {
        x: mx + pad + (a.x + (b.x - a.x) * u) * iw,
        y: my + pad + 12 + (a.y + (b.y - a.y) * u) * ih,
      };
    };
    // character icons on the minimap: ears and face in
    // each racer's own colours, so who is where reads
    // at a glance instead of anonymous dots
    const headIcon = (
      x: number, y: number, look: RacerLook, r: number, ring: string,
    ) => {
      // ears
      poly(ctx, [
        [x - r * 0.85, y - r * 0.35], [x - r * 0.95, y - r * 1.25],
        [x - r * 0.2, y - r * 0.8],
      ], look.ear);
      poly(ctx, [
        [x + r * 0.85, y - r * 0.35], [x + r * 0.95, y - r * 1.25],
        [x + r * 0.2, y - r * 0.8],
      ], look.ear);
      ellipse(ctx, x, y, r, r * 0.92, look.body);
      ellipse(ctx, x, y + r * 0.32, r * 0.58, r * 0.42, look.cream);
      ellipse(ctx, x - r * 0.34, y - r * 0.08, r * 0.13, r * 0.17, "#263238");
      ellipse(ctx, x + r * 0.34, y - r * 0.08, r * 0.13, r * 0.17, "#263238");
      ctx.strokeStyle = ring;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r + 0.8, 0, Math.PI * 2);
      ctx.stroke();
    };
    for (const c of s.cpus) {
      const cp = pt(c.dist);
      const look = s.looks[c.look] as RacerLook;
      const r = (look.size > 1.15 ? 7.5 : 6.2) * (viewW > 640 ? 1 : 0.85);
      headIcon(cp.x, cp.y, look, r, "rgba(255,255,255,0.95)");
    }
    const gpMap = s.mode === "ta" ? ghostAt(s) : null;
    if (gpMap) {
      const gp = pt(gpMap.dist);
      ellipse(ctx, gp.x, gp.y, 5.5, 5.5, "rgba(255,255,255,0.55)");
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // you: your own character icon, bigger, gold ring
    // and a soft pulse so it cannot be missed
    const me = pt(p.dist);
    const pulse = 1 + Math.sin(t * 6) * 0.1;
    const dr = (viewW > 640 ? 9.5 : 8.5) * pulse;
    ctx.fillStyle = "rgba(255,213,79,0.35)";
    ctx.beginPath();
    ctx.arc(me.x, me.y, dr * 1.7, 0, Math.PI * 2);
    ctx.fill();
    headIcon(me.x, me.y, s.looks[0] as RacerLook, dr, "#ffd54f");
    ctx.textAlign = "left";
  }

  // standings list at the right (roomy screens only).
  // Row height shrinks to fit between the minimap and
  // the speed panel, so the two never overlap on short
  // screens (they used to collide over 7th/8th place).
  if (viewW > 640) {
    const rows = standings(s);
    const top = 188;
    const speedTop = viewH - 222;
    const rowH = Math.max(19, Math.min(27,
      (speedTop - 10 - top - 34) / Math.max(1, rows.length)));
    ctx.fillStyle = panel;
    rr(ctx, viewW - 224, top, 210, 34 + rows.length * rowH, 12);
    ctx.fill();
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.7)";
    ctx.fillText(s.mode === "ta" ? "記録・ゴースト" : "順位", viewW - 210, top + 17);
    rows.forEach((r, i) => {
      const look = s.looks[r.look] as RacerLook;
      const y = top + 34 + rowH * (i + 0.5);
      ellipse(ctx, viewW - 200, y - 6, 3.4, 4.6, look.ear);
      ellipse(ctx, viewW - 200, y, 7.5, 7, look.body);
      ellipse(ctx, viewW - 200, y + 2.4, 4.2, 3, look.cream);
      ellipse(ctx, viewW - 202.6, y - 0.6, 1, 1.3, "#263238");
      ellipse(ctx, viewW - 197.4, y - 0.6, 1, 1.3, "#263238");
      const label = `${i + 1}. ${look.name.slice(0, 8)}${r.isPlayer ? "（あなた）" : ""}`;
      let size = rowH < 24 ? 16 : 18;
      ctx.font = `${r.isPlayer ? "900" : "800"} ${size}px ${FONT}`;
      while (size > 12 && ctx.measureText(label).width > 164) {
        size -= 1;
        ctx.font = `${r.isPlayer ? "900" : "800"} ${size}px ${FONT}`;
      }
      ctx.fillStyle = r.isPlayer ? (perf ? "#bf360c" : "#ffd54f") : ink;
      ctx.fillText(label, viewW - 186, y);
    });
  }

  // speed, bottom right above the touch buttons; on a
  // phone it sits one row higher so the drift gauge
  // below it never slides underneath either panel
  const speedTop = viewH - (viewW < 640 ? 252 : 222);
  ctx.textAlign = "right";
  ctx.fillStyle = panel;
  rr(ctx, viewW - 168, speedTop, 154, 62, 14);
  ctx.fill();
  ctx.fillStyle = p.boostT > 0 ? "#ffa726" : ink;
  // 単位の幅を測って数字の右端を決める。固定位置だと
  // 数字の末尾が「キロ/時」の「キ」に重なった
  // （390幅・通常幅の実画面で確認、2026-12-26）
  ctx.font = `900 16px ${FONT}`;
  const unitW = ctx.measureText("キロ/時").width;
  ctx.font = `900 38px ${FONT}`;
  ctx.fillText(`${Math.round((p.speed / MAX_SPEED) * 100)}`,
    viewW - 24 - unitW - 6, speedTop + 32);
  ctx.font = `900 16px ${FONT}`;
  ctx.fillStyle = perf ? "#455a64" : "rgba(255,255,255,0.75)";
  ctx.fillText("キロ/時", viewW - 24, speedTop + 42);

  // drift charge bar, bottom centre — the gauge the
  // whole race is played around. On a phone the whole
  // panel clears the big touch keys underneath it.
  if (s.phase === "racing") {
    const bw = Math.min(viewW * (viewW < 640 ? 0.5 : 0.4), 380);
    const bx = (viewW - bw) / 2;
    const by = viewH - (viewW < 640 ? 158 : 64);
    const tier = chargeTier(p.charge);
    ctx.fillStyle = panel;
    rr(ctx, bx - 12, by - 30, bw + 24, 58, 14);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = `900 ${viewW < 640 ? 15 : 17}px ${FONT}`;
    ctx.fillStyle = p.boostT > 0 ? (perf ? "#bf360c" : "#ffa726")
      : p.drifting ? (tier > 0
          ? (perf && tier === 2 ? "#bf360c" : (TIER_COLORS[tier] as string))
          : ink)
      : perf ? "#455a64" : "rgba(255,255,255,0.8)";
    // cg-kart-hidden-1222: the air techniques are hidden
    // — no name, no timing callout, no gauge. Only the
    // payoff shows, after it has already happened.
    const airHint = p.airT > 0 && p.trickDone
      ? (p.trickQuality >= 0.72
        ? "空中回転！着地で大ブースト"
        : "空中回転！着地でブースト")
      : p.landT > 0.25 && p.boostT > 0 ? "着地ブースト！"
      : null;
    // no advance hint for shortcuts — they are hidden.
    // The callout only fires once you are actually on
    // one, as the reward for finding it
    const cutHint = airHint ?? (p.grand
      ? "大近道！！深いラインをキープしろ"
      : p.shortcut
        ? (p.gliding ? "近道！内側のラインで風を切れ"
          : "近道！ダートをドリフトで抜けろ")
        : null);
    let rampHint: string | null = null;
    if (!cutHint && p.airT <= 0 && !p.gliding) {
      const len = s.track.len;
      const lapDist = ((p.dist % len) + len) % len;
      for (const ramp of s.track.ramps) {
        let ahead = ramp.seg * SEG_LEN - lapDist;
        if (ahead < -len / 2) ahead += len;
        if (ahead > 0 && ahead < 7500) {
          rampHint = "オレンジのジャンプ台が近い！";
          break;
        }
      }
    }
    if (cutHint || rampHint) ctx.fillStyle = perf ? "#bf360c" : "#ffd54f";
    const gaugeLabel =
      cutHint ?? rampHint
        ?? (p.gliding ? (p.glidePitch < -0.4
            ? "急降下！速いけど低くなる"
            : p.glidePitch > 0.4
              ? "上昇中…出口で↓に倒して加速"
              : "カイト滑空中！↓急降下 ↑上昇")
        : p.stallT > 0 ? "エンスト…！2が出てから押しっぱなしだよ"
        : p.surface === 1 && p.boostT <= 0 ? "ダート！減速中（茶色い土の上）"
        : p.surface === 2 && p.boostT <= 0 ? "草地！大きく減速中"
        : p.boostT > 0 ? "ブースト！"
        : p.drifting ? (tier >= 3 ? "紫まで溜まった！離してブースト"
          : tier === 2 ? "橙！もっと溜めるか離すか"
          : tier === 1 ? "青！離せばブースト"
          : "ドリフト中…溜めてる")
        : viewW < 640
          ? "ドリフト→離してブースト"
          : "ドリフトで溜めて離してブースト（直線でも溜まる）");
    {
      let size = viewW < 640 ? 15 : 17;
      ctx.font = `900 ${size}px ${FONT}`;
      while (size > 11 && ctx.measureText(gaugeLabel).width > bw + 14) {
        size -= 1;
        ctx.font = `900 ${size}px ${FONT}`;
      }
    }
    ctx.fillText(gaugeLabel, viewW / 2, by - 13);
    ctx.fillStyle = perf ? "#cfd8dc" : "rgba(255,255,255,0.25)";
    rr(ctx, bx, by + 2, bw, 14, 7);
    ctx.fill();
    if (p.charge > 0) {
      ctx.fillStyle = tier > 0 ? driftSparkStyle(tier).color : "#90caf9";
      rr(ctx, bx, by + 2, (bw * p.charge) / 3, 14, 7);
      ctx.fill();
    }
    // 段階の目盛り: 青・橙・紫に届く位置へ印を付け、
    // 届いた段階は火花と同じ色で光らせる
    for (const [th, tt] of [[0.45, 1], [1.05, 2], [1.9, 3]] as const) {
      const tx = bx + (bw * th) / 3;
      ctx.fillStyle = tier >= tt
        ? driftSparkStyle(tt).color
        : perf ? "#78909c" : "rgba(255,255,255,0.85)";
      ctx.fillRect(tx - 1.5, by - 1, 3, 20);
      ctx.beginPath();
      ctx.arc(tx, by + 9, tier >= tt ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const th of [0.45, 1.05, 1.9]) {
      ctx.fillStyle = perf ? "#37474f" : "#ffffff";
      ctx.fillRect(bx + (bw * th) / 3 - 1, by, 2, 18);
    }
  }

  // countdown / banners
  ctx.textAlign = "center";
  if (s.phase === "countdown") {
    // 3, 2, 1 at 1.15s each, then GO the moment
    // the race actually starts
    const n = Math.max(1, Math.ceil(s.countT / 1.15));
    const digitSize = Math.min(120, viewH * 0.2);
    ctx.font = `900 ${digitSize}px ${FONT}`;
    ctx.fillStyle = "#ffd54f";
    ctx.strokeStyle = "rgba(16,34,46,0.85)";
    ctx.lineWidth = 8;
    const bannerTop = viewH * 0.45 + digitSize * 0.18;
    ctx.strokeText(String(n), viewW / 2, bannerTop - digitSize * 0.54);
    ctx.fillText(String(n), viewW / 2, bannerTop - digitSize * 0.54);
    ctx.fillStyle = panel;
    rr(ctx, viewW / 2 - Math.min(330, viewW * 0.46), viewH * 0.45 + Math.min(120, viewH * 0.2) * 0.18,
      Math.min(660, viewW * 0.92), 104, 16);
    ctx.fill();
    ctx.font = `900 ${viewW < 560 ? 18 : 22}px ${FONT}`;
    ctx.fillStyle = ink;
    ctx.fillText(s.mode === "ta" ? `タイムアタック ・ 3周${s.ghost ? ` ・ ゴースト ${s.ghost.name} ${fmtRaceTime(s.ghost.time)}` : ""}` : "星屑グランプリ ・ 8人対戦 ・ 3周", viewW / 2, viewH * 0.45 + Math.min(120, viewH * 0.2) * 0.18 + 30);
    // the start-dash lesson, with live feedback on the
    // rev: green in the zone, red if it started at "3"
    const revState = !p.revving ? null
      : p.revAt > 2.3 ? "early" : p.revAt > 1.15 ? "perfect" : "late";
    ctx.font = `900 ${viewW < 560 ? 15 : 19}px ${FONT}`;
    ctx.fillStyle = revState === "early" ? "#ef5350"
      : revState === "perfect" ? "#a5d6a7"
      : revState === "late" ? "#ffd54f"
      : perf ? "#37474f" : "#ffe082";
    ctx.fillText(
      revState === "early" ? "早すぎ！一度離して、2で押し直して"
      : revState === "perfect" ? "離さず押しっぱなし！スタートダッシュ"
      : revState === "late" ? "押しっぱなしで小さくダッシュ"
      : viewW < 560
        ? "2でドリフト押しっぱなし！"
        : "2が出たら Shift押しっぱなしでスタートダッシュ（早すぎるとエンスト）",
      viewW / 2, viewH * 0.45 + Math.min(120, viewH * 0.2) * 0.18 + 60);
    ctx.font = `800 ${viewW < 560 ? 14 : 18}px ${FONT}`;
    ctx.fillStyle = perf ? "#10222e" : "rgba(255,255,255,0.9)";
    ctx.fillText(viewW < 560
      ? "◀▶ ハンドル ・ ドリフトボタンで溜める"
      : "←→ ハンドル ・ Shift ドリフト ・ ↓ ブレーキ",
      viewW / 2, viewH * 0.45 + Math.min(120, viewH * 0.2) * 0.18 + 90);
  } else if (s.time < 0.8 && s.phase === "racing") {
    ctx.font = `900 ${Math.min(110, viewH * 0.18)}px ${FONT}`;
    ctx.fillStyle = "#a5d6a7";
    ctx.strokeStyle = "rgba(16,34,46,0.85)";
    ctx.lineWidth = 8;
    ctx.strokeText("出発！", viewW / 2, viewH * 0.45);
    ctx.fillText("出発！", viewW / 2, viewH * 0.45);
    if (p.startDashTier !== 0) {
      ctx.font = `900 ${Math.min(44, viewH * 0.07)}px ${FONT}`;
      ctx.fillStyle = p.startDashTier < 0 ? "#ef5350"
        : p.startDashTier === 2 ? "#ffd54f" : "#a5d6a7";
      ctx.fillText(
        p.startDashTier < 0 ? "エンスト…"
        : p.startDashTier === 2 ? "スタートダッシュ大成功！"
        : "スタートダッシュ！",
        viewW / 2, viewH * 0.45 + Math.min(110, viewH * 0.18) * 0.62);
    }
  } else if (s.phase === "racing" && s.lap > 1 && s.lap < RACE_LAPS &&
      s.time - s.lapBannerAt < 2.2) {
    ctx.font = `900 ${Math.min(64, viewH * 0.1)}px ${FONT}`;
    ctx.fillStyle = "#ffd54f";
    ctx.strokeStyle = "rgba(16,34,46,0.85)";
    ctx.lineWidth = 6;
    ctx.strokeText(`${s.lap}周目！`, viewW / 2, viewH * 0.3);
    ctx.fillText(`${s.lap}周目！`, viewW / 2, viewH * 0.3);
  } else if (s.phase === "racing" && s.time - s.finalLapAt < 2.2 && s.lap === RACE_LAPS) {
    ctx.font = `900 ${Math.min(64, viewH * 0.1)}px ${FONT}`;
    ctx.fillStyle = "#ffd54f";
    ctx.strokeStyle = "rgba(16,34,46,0.85)";
    ctx.lineWidth = 6;
    ctx.strokeText("最終周！", viewW / 2, viewH * 0.3);
    ctx.fillText("最終周！", viewW / 2, viewH * 0.3);
  }
  void t;
  ctx.restore();
}
