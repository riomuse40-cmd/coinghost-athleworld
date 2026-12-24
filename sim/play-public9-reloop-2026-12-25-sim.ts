// Public-nine reloop (packet play-public9-reloop-2026-12-25,
// SPEC-2026-12-24.2): for every published plaza game, the
// entrance data, one paid start, one settlement whose
// displayed reward equals the purse delta, a refused second
// settlement of the same session, and a replay start that
// pays and settles again — all asserted on the shipped
// values and the shipped settlement/gate logic in play.ts,
// never on source strings. Idle/losing/draw settlements stay
// below the fee with every bonus stacked. Real-device
// feel/dopa/FPS stay unverified_manual.
//
//   bun sim/play-public9-reloop-2026-12-25-sim.ts
import {
  BATTING_PITCHERS, PK_KEEPERS, PLAY_CATEGORY, PLAY_FEES_LOG,
  PLAY_GEAR, PLAY_KINDS, PLAY_PUBLISHED, PLAY_RIVAL_TARGET,
  PUTT_TOURS, SLASH_OPPONENTS, PlaySessionGate,
  battingConvertScore, bossConvertScore, bossScore,
  boxingConvertScore, boxingRawScore, defaultPlayGear,
  defenseConvertScore, fishConvertScore, hockeyConvertScore,
  pkConvertScore, playGearById, playSettlement,
  puttConvertScore, slashConvertScore, slashScoreMul,
  type PlayKind,
} from "../client/src/play";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const near = (a: number, b: number) =>
  Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-9);

const slashTop = SLASH_OPPONENTS[SLASH_OPPONENTS.length - 1] as
  typeof SLASH_OPPONENTS[number];
// idle ceiling / skilled score per kind, from the shipped
// conversion functions (same inputs the 2026-12-22 quality
// sim measured; values are recomputed, not copied)
const SCORES: Record<string, { idle: number; skilled: number }> = {
  defense: {
    idle: defenseConvertScore(10 * 8 + 18, 0, 0),
    skilled: defenseConvertScore(1200, 0, 0),
  },
  boss: {
    idle: bossScore(8, false, 0, 0, 0, 0, false),
    skilled: bossConvertScore(bossScore(8, true, 1, 12, 3, 90, true), 0, 0),
  },
  slash: {
    idle: slashConvertScore(Math.round(110 * slashScoreMul(8)), 0, 0),
    skilled: slashConvertScore(Math.round(
      (slashTop.hp * 0.8 + 12 * 10 + 8 * 10 + 260 + 100 * 1.4) *
      slashScoreMul(8)), 0, 0),
  },
  airhockey: {
    idle: hockeyConvertScore(4, 5, 8, 0, 0, 3),
    skilled: hockeyConvertScore(5, 2, 8, 0, 0, 2),
  },
  baseball: {
    idle: battingConvertScore(12 * 50, 8, 0, 0),
    skilled: battingConvertScore(
      (BATTING_PITCHERS[7] as typeof BATTING_PITCHERS[number]).target, 8, 0, 0),
  },
  soccerpk: {
    idle: pkConvertScore(0, 8, 0, 0),
    skilled: pkConvertScore(
      (PK_KEEPERS[7] as typeof PK_KEEPERS[number]).target, 8, 0, 0),
  },
  boxing: {
    idle: boxingConvertScore(boxingRawScore(0, 0, 0, 0, "draw", 0, 8), 0, 0),
    skilled: boxingConvertScore(
      boxingRawScore(1, 16, 10, 3, "win", 1, 8), 0, 0),
  },
  fishing: {
    idle: 0,
    skilled: fishConvertScore(5 * (220 + 40), 6, 0, 0),
  },
  golf: {
    idle: 0,
    skilled: puttConvertScore(3 * (170 + 100),
      PUTT_TOURS[5] as typeof PUTT_TOURS[number], 0, 0),
  },
};

const published = [...PLAY_PUBLISHED];
check("公開は9種ちょうどで得点表と一致",
  published.length === 9 &&
  published.every((k) => k in SCORES) &&
  Object.keys(SCORES).every((k) => PLAY_PUBLISHED.has(k as PlayKind)),
  published.join(","));

const maxGearPower = Math.max(...PLAY_GEAR.map((g) => g.power));
const FEE_LOG = PLAY_FEES_LOG[0] as number; // 100枚
const FEE = Math.pow(10, FEE_LOG);

for (const kind of published) {
  const def = PLAY_KINDS.find((k) => k.kind === kind);
  const rival = PLAY_RIVAL_TARGET[kind];
  const scores = SCORES[kind] as { idle: number; skilled: number };
  // entrance: a named, explained, non-gamble entry with a
  // loaner gear and a rival target to beat
  check(`${kind} 入口データ`,
    !!def && def.name.length > 0 && def.how.length > 0 &&
    PLAY_CATEGORY[kind] !== "gamble" && rival > 0 &&
    playGearById(defaultPlayGear(kind)).kind === kind,
    `${def?.name ?? "?"} ライバル${rival}点 貸出道具=${defaultPlayGear(kind)}`);

  // one full loop on a purse, mirroring play-ui: the gate
  // admits one start, the fee leaves, the gate admits one
  // settlement, the displayed reward is what lands, a second
  // settlement of the same session is refused, and replay
  // pays and settles a second time.
  const gate = new PlaySessionGate();
  let purse = 100000;
  let feesPaid = 0;
  let settlements = 0;
  const playOnce = (score: number) => {
    const session = { kind, feeLog: FEE_LOG };
    if (!gate.canBegin()) return null;
    purse -= FEE; feesPaid++;
    if (!gate.begin(session)) return null;
    const s = playSettlement({
      score, rivalScore: rival, rivalWinMul: 1.3, feeLog: FEE_LOG,
      streakBefore: 9, gearPower: maxGearPower,
      collectionCount: 5, gambleItemCount: 48, featured: true,
    });
    const before = purse;
    if (gate.settle(session)) {
      settlements++;
      if (s.rewardLog >= 0) purse += Math.pow(10, s.rewardLog);
    }
    const landed = purse - before;
    // a duplicate finish of the same session must not pay again
    const dupBefore = purse;
    const dupAccepted = gate.settle(session);
    if (dupAccepted && s.rewardLog >= 0) purse += Math.pow(10, s.rewardLog);
    return { s, landed, dupAccepted, dupDelta: purse - dupBefore };
  };

  const win = playOnce(scores.skilled);
  check(`${kind} 開始→精算1回（表示=増減・二重精算なし）`,
    !!win && win.s.outcome === "win" &&
    near(win.landed, Math.pow(10, win.s.rewardLog)) &&
    win.landed > FEE && !win.dupAccepted && win.dupDelta === 0 &&
    feesPaid === 1 && settlements === 1,
    win ? `得点${scores.skilled} 戻り${win.landed.toFixed(2)}枚` +
      `（${win.s.rewardMult.toFixed(3)}倍） 二重=${win.dupAccepted}` : "開始不可");

  const replay = playOnce(scores.skilled);
  check(`${kind} 精算後にもう1回開始→精算`,
    !!replay && replay.s.outcome === "win" &&
    near(replay.landed, Math.pow(10, replay.s.rewardLog)) &&
    feesPaid === 2 && settlements === 2 && gate.canBegin(),
    `参加費支払${feesPaid}回 精算${settlements}回 財布${purse.toFixed(2)}枚`);

  // idle / near-miss loss / draw never return the fee, with
  // streak, gear, collection, gamble items and the featured
  // bonus all stacked at their maxima
  const stacked = {
    rivalScore: rival, rivalWinMul: 1.3, feeLog: FEE_LOG,
    streakBefore: 99, gearPower: maxGearPower,
    collectionCount: 5, gambleItemCount: 48, featured: true,
  };
  const idle = playSettlement({ ...stacked, score: scores.idle });
  const lose = playSettlement({ ...stacked, score: rival - 1 });
  const draw = playSettlement({ ...stacked, score: rival });
  check(`${kind} 放置・負け・引き分けは黒字にならない`,
    scores.idle < rival && idle.rewardMult < 1 &&
    lose.rewardMult <= 0.92 && draw.rewardMult <= 0.98 &&
    idle.outcome === "lose" && draw.outcome === "draw",
    `放置${scores.idle}点=${idle.rewardMult.toFixed(3)}倍 ` +
    `負け際=${lose.rewardMult.toFixed(3)}倍 引き分け=${draw.rewardMult.toFixed(3)}倍`);

  // a huge all-in fee settles at the same multiplier in log
  // space (no double-ceiling collapse)
  const huge = playSettlement({
    ...stacked, score: scores.skilled, feeLog: 400,
  });
  check(`${kind} 巨大参加費でも倍率不変`,
    Number.isFinite(huge.rewardLog) &&
    near(huge.rewardMult, (win as NonNullable<typeof win>).s.rewardMult) &&
    near(huge.rewardLog - 400, Math.log10(huge.rewardMult)),
    `feeLog400 rewardLog=${huge.rewardLog.toFixed(4)} ${huge.rewardMult.toFixed(3)}倍`);
}

// the gate itself: a second start while one session is live
// is refused, cancelling frees it, settling a foreign or
// already-settled session is refused
{
  const gate = new PlaySessionGate();
  const a = { kind: "fishing" as PlayKind, feeLog: FEE_LOG };
  const b = { kind: "golf" as PlayKind, feeLog: FEE_LOG };
  const seq = [
    gate.canBegin(), gate.begin(a), gate.canBegin(), gate.begin(b),
    gate.settle(b), gate.settle(a), gate.settle(a), gate.canBegin(),
    gate.begin(b), gate.cancel(b), gate.canBegin(),
  ];
  check("セッション門（同時開始・二重精算・他セッション精算を拒否）",
    JSON.stringify(seq) ===
    JSON.stringify([true, true, false, false, false, true, false, true, true, true, true]),
    seq.join(","));
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
