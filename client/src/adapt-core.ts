// Shared adaptation logic for 星屑防衛戦 and 星屑ボクシング
// (2026-12-21 monotony slice). Both games were judged
// "worth remaking, monotony is the biggest gap": the same
// placement / same punch stayed optimal forever. The fix
// is one idea in two shapes — the other side remembers
// what the player just did and answers it, a preview
// tells the player what is coming, and switching the
// answer is rewarded while repeating it is read. Every
// number here is the number the games themselves use;
// the measurement script imports this file directly, so
// the tables in DATA-PLAN.md describe shipped code, not
// a parallel model of it. Nothing here touches fees,
// settlement, item prices, plaza rating or save shape.

// ---------- 星屑防衛戦: wave tactics + learning ----------
//
// Each wave now fights in one named tactic: the enemy
// mix, the lanes they pour down, and the weakness that
// answers it all change wave to wave. The tactic is
// previewed on the build-choice screen before the wave
// starts, so the player picks a build (and then a lane
// to cover) against a readable threat instead of
// repeating last wave's answer. On top of that the
// enemy side learns: the lane the player covered most
// last wave is the lane the next wave avoids, the build
// picked last is answered by counter kinds, and tapping
// one lane over and over inside a wave makes fresh
// spawns slip to the other lanes. Tactic enemies are a
// little tougher (hpMul) so hitting the weakness is a
// switch reward, not a free raise of the score ceiling:
// kill score, wave bonus and settlement are untouched.

export type DefLane = 0 | 1 | 2; // 上 / 中 / 下
export const DEF_LANE_NAME = ["上", "中", "下"] as const;
export const DEF_LANE_Y = [84, 210, 336] as const;

export type DefAttack =
  | "tap" // aimed tap shot (focus fire)
  | "support" // automatic support fire
  | "melee" // melee swing at the gate
  | "splash" // splash spill from a hit
  | "slow"; // a hit carrying a slow

export interface DefTactic {
  id: string;
  name: string;
  // how the wave pours in, in one readable line
  pour: string;
  // the answer that bites, shown in the preview
  weakText: string;
  weak: DefAttack;
  // damage multiplier when the weakness is hit
  weakMul: number;
  // spawn lane weights [上, 中, 下]
  lanes: [number, number, number];
  // enemy toughness while fighting in this tactic;
  // offsets weakMul so the ceiling does not rise
  hpMul: number;
  // kinds this tactic favours when the queue is built
  favour: string[];
}

export const DEF_TACTICS: DefTactic[] = [
  { id: "wings", name: "上下の両翼", pour: "上と下から同時に迫る",
    weakText: "弱点は上下への狙い分け。真ん中だけ見ていると両翼に抜けられる",
    weak: "tap", weakMul: 1.3, lanes: [5, 1, 5], hpMul: 1.08,
    favour: ["fast", "normal", "split"] },
  { id: "shield", name: "盾壁の進軍", pour: "硬い敵が前、癒し役と射手が後ろ",
    weakText: "弱点は範囲攻撃と近距離の薙ぎ。正面の弾は硬い敵に半減される",
    weak: "splash", weakMul: 1.45, lanes: [2, 4, 2], hpMul: 1.1,
    favour: ["tank", "healer", "ranged"] },
  { id: "rush", name: "疾風の速攻", pour: "速い敵が蛇行して一気に来る",
    weakText: "弱点は凍結で鈍らせること。速さに任せると城門へ届く",
    weak: "slow", weakMul: 1.35, lanes: [3, 3, 3], hpMul: 1.06,
    favour: ["fast", "child", "split"] },
  { id: "battery", name: "砲列の斉射", pour: "射手が止まって城を撃ち、癒し役が支える",
    weakText: "弱点は射手と癒し役への集中狙撃。放置すると城が削れる",
    weak: "tap", weakMul: 1.4, lanes: [3, 2, 3], hpMul: 1.08,
    favour: ["ranged", "healer", "normal"] },
  { id: "swarm", name: "分裂の大群", pour: "分裂する敵が群れて押し寄せる",
    weakText: "弱点は範囲攻撃。単発の火力では子が増えて追いつかない",
    weak: "splash", weakMul: 1.45, lanes: [3, 4, 3], hpMul: 1.08,
    favour: ["split", "normal", "child"] },
  { id: "gate", name: "城門への集中", pour: "真ん中へ固まって城門を狙う",
    weakText: "弱点は城門前の薙ぎ払いと範囲攻撃。固まった群れをまとめて打てる",
    weak: "melee", weakMul: 1.4, lanes: [1, 6, 1], hpMul: 1.1,
    favour: ["normal", "tank", "split"] },
];

// The tactic for a wave rotates with a stride so two
// neighbouring waves never ask for the same answer, and
// boss waves keep their own readable shape.
export function defTacticForWave(wave: number): DefTactic {
  // boss waves (5, 10, 15...) fight as 盾壁の進軍 around
  // the boss; the rotation is built so no two neighbouring
  // waves ever share a tactic, boss waves included
  const order = [0, 2, 4, 3, 1, 5, 0, 4, 2, 1];
  const idx = order[(wave - 1) % order.length] as number;
  return DEF_TACTICS[idx] as DefTactic;
}

// What the enemy side remembers about the player.
export interface DefLearn {
  // taps per lane during the wave just fought
  waveTaps: [number, number, number];
  // build id picked most recently ("" before the first)
  lastBuild: string;
  // builds picked in a row of the same id
  buildStreak: number;
}

export const defLearnFresh = (): DefLearn => ({
  waveTaps: [0, 0, 0], lastBuild: "", buildStreak: 0,
});

// Lane weights for the next wave: the tactic's own pour,
// shifted away from the lane the player covered most
// last wave. Covering one lane hard last wave means the
// next wave comes down the other two; spreading taps
// evenly leaves the tactic's shape readable and honest.
export function defLaneWeights(
  tactic: DefTactic, learn: DefLearn,
): { lanes: [number, number, number]; note: string } {
  const lanes: [number, number, number] = [...tactic.lanes];
  const total = learn.waveTaps[0] + learn.waveTaps[1] + learn.waveTaps[2];
  if (total < 6) return { lanes, note: "" };
  const shares = learn.waveTaps.map((n) => n / total);
  const top = shares.indexOf(Math.max(...shares));
  const topShare = shares[top] as number;
  if (topShare < 0.5) return { lanes, note: "" };
  // the covered lane thins out, the others thicken,
  // harder the more one-sided the coverage was
  const cut = Math.min(0.75, (topShare - 0.4) * 1.6);
  const moved = (lanes[top] as number) * cut;
  lanes[top] = (lanes[top] as number) - moved;
  for (let i = 0; i < 3; i++)
    if (i !== top) lanes[i] = (lanes[i] as number) + moved / 2;
  return {
    lanes,
    note: `前の波で${DEF_LANE_NAME[top]}を守りすぎたため、敵は${DEF_LANE_NAME[top]}を避けて寄せてくる`,
  };
}

// Kinds that answer a build the player keeps picking.
// Repeating one build invites its counter; switching
// builds keeps the queue in the tactic's own shape.
export const DEF_BUILD_COUNTER: Record<string, string[]> = {
  power: ["fast", "split"], // raw power wasted on many small bodies
  rate: ["tank", "healer"], // rapid fire shrugged off / mended
  splash: ["ranged", "fast"], // spread out, nothing to splash
  slow: ["ranged", "healer"], // stops and shoots, never needs speed
  pierce: ["healer", "tank"], // mended and armoured behind the line
  support: ["healer", "tank"], // support fire cannot finish them
  repair: ["ranged", "ranged"], // shell the castle faster than repair
  reach: ["ranged", "fast"], // never come within reach
};

export function defCounterKinds(learn: DefLearn): string[] {
  if (!learn.lastBuild || learn.buildStreak < 1) return [];
  const kinds = DEF_BUILD_COUNTER[learn.lastBuild] ?? [];
  // one repeated pick already invites a taste; a streak
  // of the same build invites the full answer
  return learn.buildStreak >= 2 ? kinds : kinds.slice(0, 1);
}

// Inside a wave: tapping the same lane again and again
// teaches fresh spawns to slip elsewhere. Returns the
// lane a spawn should avoid (or -1 when taps are spread).
export function defAvoidLane(recentTaps: readonly number[]): number {
  if (recentTaps.length < 5) return -1;
  const last = recentTaps.slice(-6);
  const counts = [0, 0, 0];
  for (const lane of last) counts[lane] = (counts[lane] as number) + 1;
  const top = counts.indexOf(Math.max(...counts));
  return (counts[top] as number) >= 5 ? top : -1;
}

export function defPickLane(
  lanes: readonly [number, number, number],
  avoid: number,
  rand: () => number,
): DefLane {
  const w: [number, number, number] = [...lanes];
  if (avoid >= 0) w[avoid] = (w[avoid] as number) * 0.18;
  const total = w[0] + w[1] + w[2];
  let roll = rand() * total;
  for (let i = 0; i < 3; i++) {
    roll -= w[i] as number;
    if (roll <= 0) return i as DefLane;
  }
  return 1;
}

// Damage multiplier for one hit under the wave tactic:
// hitting the named weakness bites; anything else is
// plain. Slow-carrying hits count as the slow answer
// only when they actually slow the target.
export function defWeakMul(
  tactic: DefTactic, attack: DefAttack, slowed: boolean,
): number {
  if (tactic.weak === "slow")
    return slowed ? tactic.weakMul : 1;
  return attack === tactic.weak ? tactic.weakMul : 1;
}

// One-line preview shown before the wave (build choice
// screen and wave banner): tactic, pour, weakness, and
// what the enemy learned from the last wave.
export function defPreviewText(
  wave: number, tactic: DefTactic, learn: DefLearn,
): string {
  const { note } = defLaneWeights(tactic, learn);
  const counters = defCounterKinds(learn);
  const counterNote = counters.length > 0
    ? learn.buildStreak >= 2
      ? `同じ強化を続けたため、敵は対策の編成を用意している。`
      : `前回の強化への対策編成も混ざる。`
    : "";
  return `第${wave}波の予告「${tactic.name}」${tactic.pour}。${tactic.weakText}。${note}${counterNote}`;
}

// ---------- 星屑ボクシング: reading + feint/charge ----------
//
// The opponent remembers the player's habits inside the
// match: which side they dodge to (already in ai.ts
// boxerPlan, sharpened there), whether they guard
// instead of dodging, and which punch they keep
// answering with. Repeating the same answer is read —
// the guard comes up against it — while scattering
// answers lands more often but costs extra stamina and
// recovery, so variety is a trade, not a free win.
// Two new answers join the old counter: a feint that
// can make the opponent flinch (and is itself read if
// repeated) and a charged punch that hits hard but
// leaves the player open while charging. Round state
// (anger / fatigue / caution) shifts the reading as
// the match turns, and every opponent's reading habit
// is written on the select card.

export type BoxAnswer =
  | "counter" // first counter after a dodge
  | "second" // second punch in the opening
  | "chip" // punching into the guard
  | "charged" // charged punch
  | "feint"; // feint instead of punching

export const BOX_ANSWER_NAME: Record<BoxAnswer, string> = {
  counter: "反撃", second: "二発目", chip: "ガード越し",
  charged: "溜め拳", feint: "フェイント",
};

export interface BoxRead {
  // answers given so far, oldest first
  answers: BoxAnswer[];
  // times the player guarded a punch instead of dodging
  guards: number;
  // punches faced, for the guard rate
  faced: number;
}

export const boxReadFresh = (): BoxRead => ({
  answers: [], guards: 0, faced: 0,
});

// How many times in a row the same answer just repeated.
export function boxRepeatStreak(read: BoxRead, next: BoxAnswer): number {
  let streak = 0;
  for (let i = read.answers.length - 1; i >= 0; i--) {
    if (read.answers[i] === next) streak += 1;
    else break;
  }
  return streak;
}

// Guard chance against the player's next punch: the
// opponent's own counterGuard, raised when the same
// answer repeats (read), lowered when the answer
// changes (scattered), and raised again when the
// player keeps guarding (the opponent stops fearing
// the counter). `readSkill` is the opponent's reading
// strength 0..1 from the select card.
export function boxGuardChance(args: {
  base: number;
  read: BoxRead;
  next: BoxAnswer;
  readSkill: number;
  countersEaten: number;
}): number {
  const streak = boxRepeatStreak(args.read, args.next);
  const last = args.read.answers[args.read.answers.length - 1];
  const varied = last !== undefined && last !== args.next;
  const guardRate = args.read.faced > 0
    ? args.read.guards / args.read.faced : 0;
  const p = args.base
    + Math.min(0.36, streak * 0.13) * (0.5 + args.readSkill)
    - (varied ? 0.09 * (0.5 + args.readSkill) : 0)
    + Math.max(0, guardRate - 0.4) * 0.25
    + Math.min(0.25, args.countersEaten * 0.02);
  return Math.max(0.02, Math.min(0.88, p));
}

// Damage multiplier for a landed answer: scattered
// answers slip through a little harder, read repeats
// glance off, a charged punch is the heavy one.
export function boxAnswerMul(read: BoxRead, next: BoxAnswer): number {
  const streak = boxRepeatStreak(read, next);
  const last = read.answers[read.answers.length - 1];
  const varied = last !== undefined && last !== next;
  let mul = next === "charged" ? 1.55 : 1;
  if (varied) mul *= 1.1;
  if (streak >= 2) mul *= Math.max(0.62, 1 - streak * 0.11);
  return mul;
}

// The cost side of scattering: a changed answer takes
// a beat longer to recover from and burns more
// stamina, so variety opens a gap the opponent can
// answer. Repeats are cheap and fast — and read.
export function boxAnswerCost(
  read: BoxRead, next: BoxAnswer,
): { stamina: number; recoverMs: number } {
  const last = read.answers[read.answers.length - 1];
  const varied = last !== undefined && last !== next;
  const base = next === "charged" ? 30 : next === "feint" ? 9 : 20;
  return {
    stamina: base + (varied ? 6 : 0),
    recoverMs: (next === "charged" ? 520 : 340) + (varied ? 130 : 0),
  };
}

// Feint success: the opponent flinches and the next
// opening widens — unless feints repeat, when the
// opponent reads the shoulder and punishes instead.
export function boxFeintChance(read: BoxRead, readSkill: number): number {
  const streak = boxRepeatStreak(read, "feint");
  const recent = read.answers.slice(-6)
    .filter((a) => a === "feint").length;
  const p = 0.62 - readSkill * 0.28 - streak * 0.22 - recent * 0.07;
  return Math.max(0.05, Math.min(0.75, p));
}

// Round situation: anger when hurt or downed (faster,
// heavier, but the opening after a dodge widens),
// fatigue when the breath runs low or the last round
// drags (slower telegraph, wider opening, fewer
// doubles), caution when the player is ahead on health
// (guard reads sharper). Shown to the player by name.
export type BoxMood = "calm" | "anger" | "tired" | "caution";
export const BOX_MOOD_NAME: Record<BoxMood, string> = {
  calm: "落ち着いている", anger: "怒っている",
  tired: "息が上がっている", caution: "慎重に構えている",
};
export function boxMood(args: {
  cpuHpFrac: number; meHpFrac: number; cpuStam: number;
  downsCpu: number; round: number; roundLeft: number;
}): BoxMood {
  if (args.cpuStam < 26 || (args.round >= 3 && args.roundLeft < 12))
    return "tired";
  if (args.cpuHpFrac < 0.35 || args.downsCpu >= 1) return "anger";
  if (args.meHpFrac - args.cpuHpFrac > 0.3) return "caution";
  return "calm";
}
export function boxMoodMods(mood: BoxMood): {
  teleMul: number; dmgMul: number; openAdd: number;
  guardAdd: number; doubleMul: number;
} {
  switch (mood) {
    case "anger":
      return { teleMul: 0.9, dmgMul: 1.14, openAdd: 0.14, guardAdd: -0.05, doubleMul: 1.25 };
    case "tired":
      return { teleMul: 1.14, dmgMul: 0.92, openAdd: 0.2, guardAdd: -0.08, doubleMul: 0.5 };
    case "caution":
      return { teleMul: 1.05, dmgMul: 1, openAdd: -0.05, guardAdd: 0.1, doubleMul: 0.8 };
    default:
      return { teleMul: 1, dmgMul: 1, openAdd: 0, guardAdd: 0, doubleMul: 1 };
  }
}

// ---------- 星屑パット: hole conditions + stance ----------
//
// Every hole instance now rolls its own readable
// conditions on top of the course's own slope and
// grain: a wind (direction and strength), the green's
// speed, and the slope / grain turned and strengthened
// or eased a little. The conditions are written out
// before the first stroke and the preview dots run the
// same physics, so reading them is the skill — while
// last time's memorised angle and charge bend away.
// Three stances make the safe / bold choice explicit:
// 刻む charges slowly with a longer preview and a
// capped charge, 一気に狙う charges fast with a short
// preview, a faster ball and a cup that lips out more
// easily, paid back with raw points for a bold sink
// at or under par. Settlement, fees and conversion are
// untouched.

export interface PuttCond {
  windDeg: number; // direction the wind pushes, canvas deg
  windLv: number; // 0 calm .. 3 strong
  windAcc: number; // px/s^2 while rolling
  greenMul: number; // friction multiplier
  greenName: string; // 芝の速さ
  slopeTurn: number; // deg added to the course slope
  slopeMul: number;
  grainTurn: number;
  grainMul: number;
}

export const PUTT_WIND_NAME = ["風なし", "そよ風", "風", "強い風"] as const;
const PUTT_DIR_NAME = [
  "右", "右下", "下", "左下", "左", "左上", "上", "右上",
] as const;
export function puttDirName(deg: number): string {
  const i = ((Math.round(deg / 45) % 8) + 8) % 8;
  return PUTT_DIR_NAME[i] as string;
}

export function puttCondForHole(rand: () => number): PuttCond {
  const roll = rand();
  const windLv = roll < 0.22 ? 0 : roll < 0.57 ? 1
    : roll < 0.84 ? 2 : 3;
  const greenRoll = rand();
  const green = greenRoll < 0.25
    ? { mul: 1.2, name: "芝は重い" }
    : greenRoll < 0.75
      ? { mul: 1, name: "芝は普通" }
      : { mul: 0.82, name: "芝は速い" };
  return {
    windDeg: Math.floor(rand() * 8) * 45,
    windLv,
    windAcc: windLv * 13,
    greenMul: green.mul,
    greenName: green.name,
    slopeTurn: (rand() * 2 - 1) * 60,
    slopeMul: 0.68 + rand() * 0.64,
    grainTurn: (rand() * 2 - 1) * 75,
    grainMul: 0.7 + rand() * 0.6,
  };
}

// The calm memorised conditions a repeat player assumes.
export const PUTT_COND_CALM: PuttCond = {
  windDeg: 0, windLv: 0, windAcc: 0, greenMul: 1,
  greenName: "芝は普通", slopeTurn: 0, slopeMul: 1,
  grainTurn: 0, grainMul: 1,
};

// One readable line shown before putting: wind, green
// speed, and where slope and grain will bend the ball.
export function puttCondText(
  cond: PuttCond, slopeDeg: number, grainDeg: number,
): string {
  const wind = cond.windLv === 0
    ? "風なし"
    : `${PUTT_WIND_NAME[cond.windLv]}が${puttDirName(cond.windDeg)}へ`;
  const slope = `傾斜は${puttDirName(slopeDeg + cond.slopeTurn)}へ${
    cond.slopeMul > 1.12 ? "強く" : cond.slopeMul < 0.88 ? "弱く" : ""}`;
  const grain = `芝の目は${puttDirName(grainDeg + cond.grainTurn)}へ`;
  return `${wind}・${cond.greenName}・${slope}・${grain}`;
}

// Glanceable condition chips for the pre-putt row: one
// short value per condition (arrow + strength), so the
// full sentence only opens on demand (puttCondText).
const PUTT_DIR_ARROW = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"] as const;
export function puttDirArrow(deg: number): string {
  const i = ((Math.round(deg / 45) % 8) + 8) % 8;
  return PUTT_DIR_ARROW[i] as string;
}
export function puttCondChips(
  cond: PuttCond, slopeDeg: number, grainDeg: number,
): { label: string; value: string }[] {
  return [
    { label: "風", value: cond.windLv === 0 ? "なし"
      : `${puttDirArrow(cond.windDeg)} ${PUTT_WIND_NAME[cond.windLv]}` },
    { label: "芝の速さ", value: cond.greenName.replace("芝は", "") },
    { label: "傾斜", value: `${puttDirArrow(slopeDeg + cond.slopeTurn)}${
      cond.slopeMul > 1.12 ? " 強" : cond.slopeMul < 0.88 ? " 弱" : ""}` },
    { label: "芝の目", value: puttDirArrow(grainDeg + cond.grainTurn) },
  ];
}

export type PuttStance = "layup" | "normal" | "attack";
export const PUTT_STANCE_NAME: Record<PuttStance, string> = {
  layup: "刻む", normal: "まっすぐ", attack: "一気に狙う",
};
export function puttStanceMods(stance: PuttStance): {
  chargeMul: number; // charge speed
  chargeCap: number; // strongest charge allowed
  guideAdd: number; // preview seconds added
  guideMul: number;
  speedMul: number; // launch speed
  captureAdd: number; // cup capture speed added
  boldBonus: number; // raw points for a sink at/under par
} {
  switch (stance) {
    case "layup":
      return {
        chargeMul: 0.7, chargeCap: 68, guideAdd: 0.4,
        guideMul: 1, speedMul: 1, captureAdd: 25, boldBonus: 0,
      };
    case "attack":
      return {
        chargeMul: 1.3, chargeCap: 100, guideAdd: 0,
        guideMul: 0.55, speedMul: 1.06, captureAdd: -35,
        boldBonus: 20,
      };
    default:
      return {
        chargeMul: 1, chargeCap: 100, guideAdd: 0,
        guideMul: 1, speedMul: 1, captureAdd: 0, boldBonus: 0,
      };
  }
}

// ---------- 星屑エアホッケー: reading + feint/charge ----------
//
// The opponent remembers how the player shoots (left /
// centre / right, banked off the wall, soft, charged)
// and where the player guards. Repeating one shot is
// read — the guard error shrinks and the guard shades
// to the expected crossing — while scattering shots
// keeps the error wide but leaves the player's mallet
// small for a beat after a changed shot, so variety
// opens a gap. A feint can commit the guard to the
// habitual side and is itself read when repeated; a
// charged shot flies faster from a smaller mallet.
// Anger, fatigue and caution shift the plan as the
// match turns, and every opponent's reading habit is
// written on the select card.

export type HockeyShotKind =
  | "left" | "center" | "right" | "wall" | "slow" | "charged";
export const HOCKEY_SHOT_NAME: Record<HockeyShotKind, string> = {
  left: "左狙い", center: "真ん中狙い", right: "右狙い",
  wall: "壁反射", slow: "緩い球", charged: "溜め打ち",
};

export interface HockeyRead {
  shots: HockeyShotKind[]; // oldest first
  guardSide: number; // -1 left .. 1 right, smoothed
  guardDepth: number; // 0 deep .. 1 pressing, smoothed
  feints: number;
  feintStreak: number;
}
export const hockeyReadFresh = (): HockeyRead => ({
  shots: [], guardSide: 0, guardDepth: 0.5,
  feints: 0, feintStreak: 0,
});

export function hockeyShotStreak(
  read: HockeyRead, kind: HockeyShotKind,
): number {
  let streak = 0;
  for (let i = read.shots.length - 1; i >= 0; i--) {
    if (read.shots[i] === kind) streak += 1;
    else break;
  }
  return streak;
}

// Guard adjustments from what the opponent has read.
// `readSkill` is the opponent's reading strength 0..1
// from the select card (rematch learning raises it).
export function hockeyReadMods(
  read: HockeyRead, readSkill: number,
): {
  errMul: number; // guard prediction error multiplier
  guardShiftX: number; // px toward the expected side
  guardYAdd: number; // + presses higher, - sits deeper
  pressMul: number; // attack speed multiplier
  aimBiasSide: number; // -1/0/1 shoot away from the guard habit
} {
  const skill = Math.max(0, Math.min(1.3, readSkill));
  const last = read.shots[read.shots.length - 1];
  const prev = read.shots[read.shots.length - 2];
  const streak = last ? hockeyShotStreak(read, last) : 0;
  const varied = last !== undefined && prev !== undefined &&
    last !== prev;
  let errMul = 1
    - Math.min(0.45, Math.max(0, streak - 1) * 0.14) * (0.5 + skill)
    + (varied ? 0.13 * (0.5 + skill) : 0);
  let guardShiftX = 0;
  let guardYAdd = 0;
  if (last === "left" || last === "right") {
    const side = last === "left" ? -1 : 1;
    guardShiftX = side * Math.min(52,
      (10 + streak * 13) * (0.5 + skill));
  } else if (last === "wall" && streak >= 2) {
    // banked shots cross late: sit deeper and wait
    guardYAdd = -14 * (0.5 + skill);
    errMul *= 0.92;
  } else if (last === "slow" && streak >= 2) {
    // soft taps invite the opponent to step up and cut
    guardYAdd = 20 * (0.5 + skill);
  } else if (last === "charged" && streak >= 2) {
    guardYAdd = -12 * (0.5 + skill);
    errMul *= 0.9;
  } else if (last === "center" && streak >= 2) {
    errMul *= 0.88;
  }
  // shoot away from where the player habitually guards;
  // a pressing guard also invites the soft tap behind
  const aimBiasSide = read.guardSide > 0.28 ? -1
    : read.guardSide < -0.28 ? 1 : 0;
  return {
    errMul: Math.max(0.42, Math.min(1.3, errMul)),
    guardShiftX,
    guardYAdd,
    pressMul: 1 + (read.guardDepth > 0.68 ? 0.07 : 0),
    aimBiasSide,
  };
}

// Feint success: the guard commits to the habitual
// side. Repeated feints are read off the shoulder.
export function hockeyFeintChance(
  read: HockeyRead, readSkill: number,
): number {
  const p = 0.66 - readSkill * 0.3
    - read.feintStreak * 0.2 - Math.min(0.18, read.feints * 0.03);
  return Math.max(0.05, Math.min(0.78, p));
}

export type HockeyMood = "calm" | "anger" | "tired" | "caution";
export const HOCKEY_MOOD_NAME: Record<HockeyMood, string> = {
  calm: "落ち着いている", anger: "怒っている",
  tired: "息が上がっている", caution: "慎重に守っている",
};
export function hockeyMood(args: {
  me: number; cpu: number; leftSec: number;
  cpuTouches: number; concededStreak: number;
}): HockeyMood {
  if (args.cpuTouches >= 55 ||
      (args.leftSec < 15 && args.cpuTouches >= 40))
    return "tired";
  if (args.me - args.cpu >= 2 || args.concededStreak >= 2)
    return "anger";
  if (args.cpu - args.me >= 2 && args.leftSec < 30)
    return "caution";
  return "calm";
}
export function hockeyMoodMods(mood: HockeyMood): {
  speedMul: number; errMul: number; pressMul: number;
  guardYAdd: number; reactMul: number;
} {
  switch (mood) {
    case "anger":
      // faster and heavier, but the guard error widens
      return {
        speedMul: 1.12, errMul: 1.28, pressMul: 1.18,
        guardYAdd: 14, reactMul: 0.92,
      };
    case "tired":
      return {
        speedMul: 0.9, errMul: 1.22, pressMul: 0.9,
        guardYAdd: -6, reactMul: 1.3,
      };
    case "caution":
      return {
        speedMul: 1.02, errMul: 0.88, pressMul: 0.88,
        guardYAdd: -16, reactMul: 1,
      };
    default:
      return {
        speedMul: 1, errMul: 1, pressMul: 1,
        guardYAdd: 0, reactMul: 1,
      };
  }
}

// ---------- 星屑防衛戦: build synergy ----------
//
// The enemy learns a repeated build, so polishing one
// build alone is answered. Synergy is the other half:
// each build has one partner, and holding both makes
// the pair bite harder than the sum — splash that
// spreads further, rapid fire that punishes slowed
// enemies, support fire that pierces, a gate swing
// that mends the castle. Level is the smaller count
// of the pair, capped at 2, so the choice screen can
// show exactly what picking a card completes. The
// wave scaling still outruns every combination, so
// the castle always falls eventually.

export interface DefSynergy {
  id: string;
  name: string;
  pair: [string, string];
  text: string;
}

export const DEF_SYNERGIES: DefSynergy[] = [
  { id: "blaze", name: "爆炎の相乗", pair: ["power", "splash"],
    text: "威力と範囲が噛み合い、範囲の威力と広さが伸びる" },
  { id: "frostfire", name: "凍結連射の相乗", pair: ["slow", "rate"],
    text: "鈍った敵へ連射が刺さり、威力が伸びる" },
  { id: "piercesupport", name: "貫援の相乗", pair: ["pierce", "support"],
    text: "援護射撃も貫通し、援護の威力が伸びる" },
  { id: "gate", name: "城門の相乗", pair: ["repair", "reach"],
    text: "薙ぎで倒すと城が直り、城壁の回復も伸びる" },
];

export function defSynergyForBuild(
  buildId: string,
): DefSynergy | null {
  return DEF_SYNERGIES.find((s) => s.pair.includes(buildId)) ?? null;
}

export interface DefSynergyMods {
  splashDmg: number; // splash damage share (base 0.6)
  splashRangeMul: number;
  slowedDmgMul: number; // damage into slowed enemies
  supportDmgMul: number;
  supportPierce: number; // extra pierce for support fire
  meleeHeal: number; // castle healed per melee kill
  repairMul: number; // castle-wall build heal multiplier
  active: { synergy: DefSynergy; level: number }[];
}

export function defSynergyMods(
  counts: Record<string, number>,
): DefSynergyMods {
  const level = (s: DefSynergy) => Math.min(2,
    counts[s.pair[0]] ?? 0, counts[s.pair[1]] ?? 0);
  const byId = (id: string) => {
    const s = DEF_SYNERGIES.find((x) => x.id === id) as DefSynergy;
    return level(s);
  };
  const blaze = byId("blaze");
  const frost = byId("frostfire");
  const pierce = byId("piercesupport");
  const gate = byId("gate");
  return {
    splashDmg: 0.6 + 0.22 * blaze,
    splashRangeMul: 1 + 0.3 * blaze,
    slowedDmgMul: 1 + 0.2 * frost,
    supportDmgMul: 1 + 0.2 * pierce,
    supportPierce: pierce,
    meleeHeal: 2 * gate,
    repairMul: 1 + 0.5 * gate,
    active: DEF_SYNERGIES
      .map((synergy) => ({ synergy, level: level(synergy) }))
      .filter((a) => a.level > 0),
  };
}

// Aggregate damage factor of the synergy mods, for the
// measurement model: splash carries about 35% of the
// damage in dense waves, slowed targets about 55%,
// support fire about 40%, and the gate pair mostly
// buys time rather than damage.
export function defSynergyDpsMul(
  counts: Record<string, number>,
): number {
  const m = defSynergyMods(counts);
  return (1 + 0.35 * (m.splashDmg / 0.6 - 1) * m.splashRangeMul)
    * (1 + 0.55 * (m.slowedDmgMul - 1))
    * (1 + 0.4 * (m.supportDmgMul - 1) + 0.05 * m.supportPierce)
    * (1 + 0.03 * m.meleeHeal);
}

// ---------- 星屑ボクシング: breakdown counters ----------
//
// A counter that lands while the opponent is in a
// readable state breaks them open instead of just
// scoring: tired legs fold to any counter, an angry
// rush only breaks to a perfect or charged counter
// (anger lasts the rest of the bout after a knockdown,
// so plain counters must not break every time), and a
// cautious guard only breaks to a
// charged or perfect counter. The break drains their
// stamina, widens the opening for the second punch,
// and is staged far bigger than a plain hit. Chip
// punches into the guard never break anything, and a
// repeated counter is still read by boxGuardChance,
// so the break rewards timing, not spam.

export interface BoxBreakdown {
  active: boolean;
  label: string;
  dmgMul: number;
  stamDrain: number;
  openAdd: number; // opening seconds added
  guardMul: number; // guard chance multiplier
  secondMul: number; // second punch damage multiplier
}

export function boxBreakdown(args: {
  mood: BoxMood;
  perfect: boolean;
  charged: boolean;
}): BoxBreakdown {
  const none: BoxBreakdown = {
    active: false, label: "", dmgMul: 1, stamDrain: 0,
    openAdd: 0, guardMul: 1, secondMul: 1,
  };
  if (args.mood === "tired")
    return {
      active: true, label: "決壊！息が上がった相手が崩れた",
      dmgMul: 1.5, stamDrain: 18, openAdd: 0.35,
      guardMul: 0.55, secondMul: 1.3,
    };
  if (args.mood === "anger" && (args.perfect || args.charged))
    return {
      active: true, label: "決壊！怒りの突進を受け止めた",
      dmgMul: 1.4, stamDrain: 12, openAdd: 0.25,
      guardMul: 0.6, secondMul: 1.25,
    };
  if (args.mood === "caution" && (args.charged || args.perfect))
    return {
      active: true, label: "決壊！慎重な構えを崩した",
      dmgMul: 1.35, stamDrain: 10, openAdd: 0.2,
      guardMul: 0.65, secondMul: 1.2,
    };
  if (args.perfect)
    return {
      active: true, label: "完璧なカウンター！",
      dmgMul: 1.25, stamDrain: 6, openAdd: 0.15,
      guardMul: 0.75, secondMul: 1.15,
    };
  return none;
}

// ---------- 星屑エアホッケー: wall-boost shot ----------
//
// The rink is portrait: the side walls are the long
// edges, so banking off them is the vertical game's
// own shot. A player's attacking puck that touches a
// side wall keeps its angle and gains speed instead
// of losing it, and a goal that comes off the wall
// pays raw score on top of the shard bonus it already
// had. Repeating the bank is still read (the guard
// sits deeper), so the boost rewards mixing the bank
// with direct shots, not living on the wall.

export const HOCKEY_WALL_BOOST = 1.12;
