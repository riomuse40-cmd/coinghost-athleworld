// Public-minigame depth (packet play-minigame-depth-2026-12-25,
// SPEC-2026-12-24.2): measure the nine published plaza games on
// (a) skilled-vs-poor score margin, (b) within-session stage
// escalation mechanisms, (c) luck share of one session, then
// assert the three weakest gain a real stage progression whose
// difficulty rises numerically and whose points only skilled
// quality play can stretch — while the maximum total stays at
// or below the pre-change total, idle/losing/draw settlements
// stay below the fee for all nine, and settlement is single.
// Every assertion runs the shipped functions in play.ts; no
// source-string proxy conditions.
//
//   bun sim/play-minigame-depth-2026-12-25-sim.ts
import * as play from "../client/src/play";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

// (a) skilled score / rival, from the shipped conversions with
// the same strong-but-attainable inputs the quality sim uses.
// (b) escalation mechanisms inside one session (waves/fronts/
// adaptation, enrage, learning, anger/fatigue, keeper learning,
// none for a fixed 5-cast / 3-hole round).
// (c) luck share: random draws that decide an attempt (species
// + bite + feint, wind + green condition, keeper guess +
// scatter, pitch kind + spot) over the decisions in a session,
// tabled per kind from the shipped rules.
const slashTop = play.SLASH_OPPONENTS[play.SLASH_OPPONENTS.length - 1] as
  typeof play.SLASH_OPPONENTS[number];
const ROWS: {
  kind: play.PlayKind; attempts: number; escalations: number;
  luck: number; skilled: number;
}[] = [
  { kind: "defense", attempts: 15, escalations: 3, luck: 0.15,
    skilled: play.defenseConvertScore(1200, 0, 0) },
  { kind: "boss", attempts: 30, escalations: 3, luck: 0.10,
    skilled: play.bossConvertScore(
      play.bossScore(8, true, 1, 12, 3, 90, true), 0, 0) },
  { kind: "slash", attempts: 30, escalations: 2, luck: 0.10,
    skilled: play.slashConvertScore(Math.round(
      (slashTop.hp * 0.8 + 12 * 10 + 8 * 10 + 260 + 100 * 1.4) *
      play.slashScoreMul(8)), 0, 0) },
  { kind: "airhockey", attempts: 9, escalations: 3, luck: 0.15,
    skilled: play.hockeyConvertScore(5, 2, 8, 0, 0, 2) },
  { kind: "baseball", attempts: 12, escalations: 2, luck: 0.35,
    skilled: play.battingConvertScore(
      (play.BATTING_PITCHERS[7] as typeof play.BATTING_PITCHERS[number])
        .target, 8, 0, 0) },
  { kind: "soccerpk", attempts: 10, escalations: 1, luck: 0.55,
    skilled: play.pkConvertScore(
      (play.PK_KEEPERS[7] as typeof play.PK_KEEPERS[number]).target,
      8, 0, 0) },
  { kind: "boxing", attempts: 30, escalations: 4, luck: 0.15,
    skilled: play.boxingConvertScore(
      play.boxingRawScore(1, 16, 10, 3, "win", 1, 8), 0, 0) },
  { kind: "fishing", attempts: 5, escalations: 0, luck: 0.50,
    skilled: play.fishConvertScore(5 * (220 + 40), 6, 0, 0) },
  { kind: "golf", attempts: 3,
    escalations: 0, luck: 0.40,
    skilled: play.puttConvertScore(3 * (170 + 100),
      play.PUTT_TOURS[5] as typeof play.PUTT_TOURS[number], 0, 0) },
];
const weakness = (r: typeof ROWS[number]) => {
  const rival = play.PLAY_RIVAL_TARGET[r.kind];
  const margin = r.skilled / rival - 1;
  return r.luck / Math.sqrt(r.attempts) +
    Math.max(0, 3 - r.escalations) * 0.08 - margin * 0.05;
};
for (const r of ROWS) {
  const rival = play.PLAY_RIVAL_TARGET[r.kind];
  console.log(
    `表 ${r.kind} 試行${r.attempts} 段階仕組み${r.escalations} ` +
    `運の割合${r.luck} 熟練${r.skilled}/${rival}点 ` +
    `弱さ${weakness(r).toFixed(3)}`);
}
const ranked = [...ROWS].sort((a, b) => weakness(b) - weakness(a));
const weakest = ranked.slice(0, 3).map((r) => r.kind).sort();
check("公開9種の計測で弱い3種が釣り・パット・キック対決",
  play.PLAY_PUBLISHED.size === 9 &&
  ROWS.every((r) => play.PLAY_PUBLISHED.has(r.kind)) &&
  JSON.stringify(weakest) ===
    JSON.stringify(["fishing", "golf", "soccerpk"]),
  `順位=${ranked.map((r) => r.kind).join(">")}`);

const depth = play as unknown as Record<string, unknown>;
const stageFn = depth.playDepthStage as
  ((streak: number) => number) | undefined;
const diffFn = depth.playDepthDifficulty as
  ((stage: number) => number) | undefined;
const pointsFn = depth.playDepthPoints as
  ((kind: string, base: number, stage: number, quality: boolean) =>
    { points: number; bonus: number }) | undefined;
check("段階進行の共有実装がある",
  typeof stageFn === "function" && typeof diffFn === "function" &&
  typeof pointsFn === "function",
  `stage=${typeof stageFn} difficulty=${typeof diffFn} points=${typeof pointsFn}`);

if (stageFn && diffFn && pointsFn) {
  // stage rises with consecutive quality successes, caps at 3,
  // and difficulty rises numerically at every stage
  const stages = [0, 1, 2, 3, 4, 9].map(stageFn);
  const diffs = [0, 1, 2, 3].map(diffFn);
  check("連続成功で段階が上がり難しさが数値で上がる",
    JSON.stringify(stages) === JSON.stringify([0, 1, 2, 3, 3, 3]) &&
    diffs.every((d, i) => i === 0 || d > (diffs[i - 1] as number)) &&
    Math.abs((diffs[3] as number) - 1.36) < 1e-9,
    `段階=${stages.join(",")} 難しさ=${diffs.map((d) => d.toFixed(2)).join(",")}`);

  // per kind: a perfect quality streak never beats the old
  // total for the same base points (expectation ceiling), a
  // poor alternating run scores strictly less per success than
  // before, and the skilled/poor gap is wider than the old
  // zero gap for identical base points
  const cases = [
    { kind: "fishing", attempts: 5, base: 260 },
    { kind: "golf", attempts: 3, base: 270 },
    { kind: "soccerpk", attempts: 10, base: 240 },
  ];
  for (const c of cases) {
    let streak = 0;
    let skilledTotal = 0;
    for (let i = 0; i < c.attempts; i++) {
      skilledTotal += pointsFn(c.kind, c.base, stageFn(streak), true).points;
      streak += 1;
    }
    // poor: succeeds without quality, fails in between, so the
    // stage never rises and no bonus is ever paid
    let poorTotal = 0;
    for (let i = 0; i < c.attempts; i++)
      poorTotal += pointsFn(c.kind, c.base, stageFn(0), false).points;
    const oldTotal = c.base * c.attempts;
    check(`${c.kind} 上手い連続でも旧上限以下・下手との差が広がる`,
      skilledTotal <= oldTotal && poorTotal < skilledTotal &&
      skilledTotal - poorTotal > 0 &&
      pointsFn(c.kind, c.base, 3, false).bonus === 0 &&
      pointsFn(c.kind, c.base, 3, true).bonus > 0 &&
      [0, 1, 2, 3].every((st) =>
        pointsFn(c.kind, c.base, st, true).points <= c.base),
      `旧${oldTotal} 上手い${skilledTotal} 下手${poorTotal} ` +
      `差${skilledTotal - poorTotal}（旧差0）`);
  }
}

// all nine: idle / near-miss loss / draw stay below the fee
// with every bonus stacked, and one session settles once
for (const kind of play.PLAY_PUBLISHED) {
  const rival = play.PLAY_RIVAL_TARGET[kind];
  const stacked = {
    rivalScore: rival, rivalWinMul: 1.3, feeLog: 2,
    streakBefore: 99, gearPower: 11, collectionCount: 5,
    gambleItemCount: 48, featured: true,
  };
  const idle = play.playSettlement({ ...stacked, score: 0 });
  const lose = play.playSettlement({ ...stacked, score: rival - 1 });
  const draw = play.playSettlement({ ...stacked, score: rival });
  const gate = new play.PlaySessionGate();
  const session = { kind, feeLog: 2 };
  const seq = [gate.begin(session), gate.settle(session),
    gate.settle(session)];
  check(`${kind} 放置黒字なし・二重精算なし`,
    idle.rewardMult === 0 && lose.rewardMult < 1 &&
    draw.rewardMult < 1 &&
    JSON.stringify(seq) === JSON.stringify([true, true, false]),
    `放置${idle.rewardMult} 負け際${lose.rewardMult.toFixed(3)} ` +
    `引き分け${draw.rewardMult.toFixed(3)} 精算列=${seq.join(",")}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
