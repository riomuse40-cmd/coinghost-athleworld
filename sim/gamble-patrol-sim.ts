// Domain-D patrol measurement (2026-12-22): gamble hall
// main slot, crash cabinet, and the plaza reward curve,
// measured with the shipped pure functions only.
//
//   bun sim/gamble-patrol-sim.ts
//
// Checks:
//   slot  - paytable 777/50/10/4, weights 3.6/14.7333x6/8,
//           analytic + Monte Carlo return, triple rate,
//           blank/pair lines pay 0, near-miss arrangement
//           keeps the multiset and the payout exactly
//   crash - instant-crash mass 8-12% (no guaranteed
//           immediate cash-out); analytic return at every
//           cash-out 1.05/1.1/1.2/1.5/2/3/5x inside the
//           92-97% band (FAIL outside), display = settle
//   plaza - exactly 9 published kinds, idle score pays 0,
//           a loss/draw never returns the fee even with
//           every bonus stacked, a win caps at 2.6x
//   side  - every side cabinet (all but the main slot):
//           name, expected return under its normal/auto
//           strategy at hall power 0 (streak bonus carried
//           across sessions), payout rate, printed pay =
//           settled pay, auto expected profit negative.
//           Every cabinet must return at most the fee.
//           Chip cabinets: auto 30 rounds at the default
//           50-chip bet from 1000 chips, then cash out
//           (blackjack: its fixed 5 rounds at 200, basic
//           strategy; crash: 30 launches at 250, auto
//           cash-out 2x). Score cabinets: one full session
//           under hint/optimal play (pachinko at the
//           strongest launch setting, pusher on its
//           default auto-drop, mini slot stopped at
//           random). Constants are parsed from the shipped
//           sources where a table exists, so a pay change
//           moves the measurement with it.
//

// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  SLOT_DIAG_PAY, SLOT_LINES, SLOT_PAIR7_PAY, SLOT_POOL_RATE,
  SLOT_SYMBOLS, arrangeNearMiss, gridMultiplier,
  pickSlotSymbol, slotPayRate, slotReturnRate,
} from "../client/src/slot-logic";
import {
  PLAY_GEAR, PLAY_MAX_MULT, PLAY_PUBLISHED, PLAY_RIVAL_TARGET,
  crashPointFor, gambleItemBonus, playCollectionBonus,
  playGearRewardBonus, playMatchRewardMult,
} from "../client/src/play";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
// deterministic RNG so the numbers below are reproducible
const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- main slot ----
const pays = SLOT_SYMBOLS.map((s) => s.pay);
const weights = SLOT_SYMBOLS.map((s) => s.weight);
check("slot paytable", JSON.stringify(pays) === "[777,50,10,4,4,4,4,0]",
  `pays=${pays.join("/")}`);
check("slot weights",
  Math.abs(weights.reduce((a, b) => a + b, 0) - 100) < 1e-9 &&
  weights[0] === 3.6 && weights.slice(1, 7).every((w) => Math.abs(w - 14.733333333333333) < 1e-9) &&
  weights[7] === 8,
  `weights=${weights.join("/")}`);
const lineEv = SLOT_SYMBOLS.reduce(
  (a, s) => a + Math.pow(s.weight / 100, 3) * s.pay, 0);
const rtp = slotReturnRate();
check("slot analytic return in 92-97% band", rtp >= 0.92 && rtp <= 0.97,
  `rtp=${(rtp * 100).toFixed(2)}% rows=${SLOT_LINES.length} pair7=${SLOT_PAIR7_PAY} diag=${SLOT_DIAG_PAY} pool=${SLOT_POOL_RATE}`);
const payRate = slotPayRate();
check("slot analytic pay rate >= 8%", payRate >= 0.08,
  `payRate=${(payRate * 100).toFixed(2)}% (rows-only was about 6.4%)`);
// 10,000 held, 10% bet, auto 21.4 spins/min: expected
// profit must be negative and never beat lap+shadow-fox
const expProfitPerMin = (rtp - 1) * 1000 * 21.4;
check("slot expected profit negative", expProfitPerMin < 0 && expProfitPerMin < 834,
  `expected=${expProfitPerMin.toFixed(0)} coins/min vs lap+fox 834`);
// display = settlement: the paytable text in the hall
// names the same numbers gridMultiplier pays
{
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const shown = ["777=777倍", "★★★=50倍", "◆◆◆=10倍", "●▲■✦=4倍",
    `斜めにそろった3連は図柄によらず${SLOT_DIAG_PAY}倍`];
  const settled = [
    gridMultiplier([0, 0, 0, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([1, 1, 1, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([2, 2, 2, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([3, 3, 3, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([0, 0, 1, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([3, 7, 7, 7, 3, 7, 7, 7, 3]).mul,
  ];
  check("slot display = settlement",
    shown.every((t) => hall.includes(t)) &&
    JSON.stringify(settled) ===
      JSON.stringify([777, 50, 10, 4, SLOT_PAIR7_PAY, SLOT_DIAG_PAY]),
    `settled=${settled.join("/")}`);
}
check("slot blank triple pays 0",
  gridMultiplier([7, 7, 7, 1, 2, 3, 4, 5, 6]).mul === 0, "");
check("slot non-7 pair pays 0",
  gridMultiplier([1, 1, 2, 3, 4, 5, 6, 2, 3]).mul === 0, "");
check("slot 77 pair pays table",
  gridMultiplier([0, 0, 1, 2, 3, 4, 5, 6, 1]).mul === SLOT_PAIR7_PAY, "");
check("slot diagonal triple pays flat small item",
  gridMultiplier([0, 1, 2, 3, 0, 4, 5, 6, 0]).mul === SLOT_DIAG_PAY &&
  gridMultiplier([7, 1, 2, 3, 7, 4, 5, 6, 7]).mul === 0,
  `diag=${SLOT_DIAG_PAY} blank diag=0`);
check("slot 777 line pays 777 + jackpot",
  (() => { const r = gridMultiplier([0, 0, 0, 1, 2, 3, 4, 5, 6]);
    return r.mul === 777 && r.jackpot && r.bestPay === 777; })(), "");

{
  const rng = mulberry32(20261222);
  const N = 200_000;
  let totalMul = 0, triples = 0, blanks = 0, cells = 0;
  let arrangeBad = 0;
  for (let i = 0; i < N; i++) {
    const grid = Array.from({ length: 9 }, () => pickSlotSymbol(rng));
    blanks += grid.filter((v) => v === 7).length;
    cells += 9;
    const shown = arrangeNearMiss(grid, rng);
    const before = gridMultiplier(grid);
    const after = gridMultiplier(shown);
    const sorted = (g: number[]) => [...g].sort((a, b) => a - b).join(",");
    if (before.mul !== after.mul || before.jackpot !== after.jackpot ||
        sorted(grid) !== sorted(shown)) arrangeBad++;
    totalMul += after.mul;
    if (after.mul > 0) triples++;
  }
  check("slot MC return", Math.abs(totalMul / N - (rtp - SLOT_POOL_RATE)) < 0.06 /* 600x tail: sd of mean ~0.02 */,
    `mean=${(totalMul / N).toFixed(4)} analytic=${(rtp - SLOT_POOL_RATE).toFixed(4)} n=${N}`);
  check("slot MC pay rate >= 8% and matches analytic",
    triples / N >= 0.08 && Math.abs(triples / N - payRate) < 0.004,
    `rate=${(triples / N * 100).toFixed(2)}% analytic=${(payRate * 100).toFixed(2)}%`);
  check("slot MC blank rate", Math.abs(blanks / cells - 0.08) < 0.005,
    `rate=${(blanks / cells * 100).toFixed(2)}%`);
  check("slot near-miss keeps payout+multiset", arrangeBad === 0,
    `violations=${arrangeBad}/${N}`);
}

// ---- crash cabinet ----
{
  // analytic return from the shipped distribution itself:
  // P(crash point > m) by midpoint integration over the
  // uniform input u (no sampling noise), return = m * P.
  // Every cash-out multiplier must sit in the 92-97% band.
  const M = 400_000;
  const grid = Array.from({ length: M },
    (_, i) => crashPointFor((i + 0.5) / M, 0));
  const instantA = grid.filter((p) => p <= 1).length / M;
  check("crash instant-crash 8-12% (analytic)",
    instantA >= 0.08 && instantA <= 0.12,
    `rate=${(instantA * 100).toFixed(2)}%`);
  for (const m of [1.05, 1.1, 1.2, 1.5, 2, 3, 5]) {
    const win = grid.filter((p) => p > m).length / M;
    const ev = win * m;
    check(`crash analytic return ${m}x in 92-97% band`,
      ev >= 0.92 && ev <= 0.97,
      `win=${(win * 100).toFixed(2)}% return=${(ev * 100).toFixed(2)}%`);
  }
  check("crash cap 100x", grid.every((p) => p <= 100),
    `max=${Math.max(...grid).toFixed(1)}`);
  // display = settlement: every surface that names the
  // return rate says about 95% (the analytic plateau is
  // 95.4%, 94.5% at a 1.05x cash-out), none still says
  // 108%, and the settlement pays floor(bet * cashedAt)
  // for the multiplier shown at cash-out.
  const surfaces = ["client/src/play.ts",
    "client/src/gamble-hall-ui.tsx",
    "client/src/new-games-ui.tsx"]
    .map((f) => readFileSync(f, "utf8"));
  const ui = surfaces[2] as string;
  check("crash display = settlement",
    surfaces.every((t) => !t.includes("還元率約108%") &&
      !t.includes("還元率 約108%")) &&
    (surfaces[0] as string).includes("還元率は約95%") &&
    (surfaces[1] as string).includes("還元率約95%") &&
    ui.includes("還元率 約95%") &&
    ui.includes("Math.floor(s.bet * cashedAt)") &&
    ui.includes("Math.floor(st.current.bet * mult)"),
    "shown 約95% / settled floor(bet x shown multiplier)");
  // Monte Carlo cross-check with a seeded RNG
  const rng = mulberry32(1222);
  const N = 200_000;
  const points = Array.from({ length: N }, () => crashPointFor(rng(), 0));
  const instant = points.filter((p) => p <= 1).length / N;
  check("crash instant-crash mass (MC)",
    instant > 0.09 && instant < 0.11,
    `rate=${(instant * 100).toFixed(2)}%`);
  for (const m of [1.05, 2, 5]) {
    const ev = points.filter((p) => p > m).length / N * m;
    check(`crash MC return ${m}x`, ev >= 0.92 && ev <= 0.97,
      `return=${(ev * 100).toFixed(1)}%`);
  }
}

// ---- plaza reward curve ----
check("plaza published kinds", PLAY_PUBLISHED.size === 9,
  [...PLAY_PUBLISHED].join(","));
check("plaza rival targets positive",
  [...PLAY_PUBLISHED].every((k) => PLAY_RIVAL_TARGET[k] > 0), "");
check("plaza idle pays 0", playMatchRewardMult(0, 900) === 0, "");
{
  // replicate play-ui finish(): every bonus stacked at once
  const maxPower = Math.max(...PLAY_GEAR.map((g) => g.power));
  const bonusRaw = 1.3 /* master winMul */ * 1.16 /* streak cap */ *
    playCollectionBonus(5) * gambleItemBonus(48) *
    playGearRewardBonus(maxPower) * 1.25 /* featured */;
  let worstLose = 0, worstDraw = 0, worstWin = 0;
  for (let x = 0; x <= 3.0001; x += 0.001) {
    const outcome = x > 1 ? "win" : x === 1 ? "draw" : "lose";
    const winMul = outcome === "win" ? 1.3 : outcome === "draw" ? 1.05 : 1;
    const cap = outcome === "win" ? PLAY_MAX_MULT
      : outcome === "draw" ? 0.98 : 0.92;
    const mult = Math.min(cap,
      playMatchRewardMult(x * 1000, 1000) *
        Math.min(Math.max(1.18, winMul), bonusRaw));
    if (outcome === "lose") worstLose = Math.max(worstLose, mult);
    if (outcome === "draw") worstDraw = Math.max(worstDraw, mult);
    if (outcome === "win") worstWin = Math.max(worstWin, mult);
  }
  check("plaza loss never returns fee (max bonuses)", worstLose < 1,
    `worst=${worstLose.toFixed(3)}x bonusRaw=${bonusRaw.toFixed(3)}`);
  const drawMult = Math.min(0.98,
    playMatchRewardMult(1000, 1000) * Math.min(1.18, bonusRaw));
  check("plaza draw never returns fee (max bonuses)", drawMult < 1,
    `draw=${drawMult.toFixed(3)}x`);
  check("plaza win caps at 2.6x", worstWin <= PLAY_MAX_MULT + 1e-9,
    `worst=${worstWin.toFixed(3)}x`);
}

// ---- every side cabinet: return, payout rate, display ----
// Settlement in the hall is score / SIDE_DIVISORS[id]
// (finishSide), with a streak bonus of +1% per straight
// profitable finish (cap +5%) when the raw multiple
// tops 1.05. Session multiples below carry that streak
// across consecutive sessions, as a player repeating
// the same cabinet would.
{
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const gamble = readFileSync("client/src/gamble-ui.tsx", "utf8");
  const cards = readFileSync("client/src/cards-ui.tsx", "utf8");
  const more = readFileSync("client/src/more-games-ui.tsx", "utf8");
  const extra = readFileSync("client/src/extra-games-ui.tsx", "utf8");
  const play = readFileSync("client/src/play.ts", "utf8");

  const sideGames = [...hall.matchAll(
    /\{ id: "(\w+)", name: "([^"]+)", symbol: "[^"]*", color: "[^"]*",\s*\n\s*desc: "([^"]*)", pay: "([^"]*)" \}/g,
  )].map((m) => ({ id: m[1] as string, name: m[2] as string,
    desc: m[3] as string, pay: m[4] as string }));
  const divisorBlock = /const SIDE_DIVISORS[^=]*= \{([\s\S]*?)\n\};/
    .exec(hall)?.[1] ?? "";
  const divisors: Record<string, number> = {};
  for (const m of divisorBlock.matchAll(/(\w+): (\d+)/g))
    divisors[m[1] as string] = Number(m[2]);
  check("side cabinets enumerated",
    sideGames.length === 13 &&
    sideGames.every((g) => (divisors[g.id] ?? 0) > 0),
    sideGames.map((g) => `${g.name}(${g.id}/${divisors[g.id]})`).join(" "));
  check("seat break-even display = settlement divisor",
    hall.includes("SIDE_DIVISORS[seatedGame.id]") &&
    hall.includes("点でベットとトントン") &&
    hall.includes("(SIDE_DIVISORS[view as string] ?? 1000)"),
    "seat text and finishSide read the same table");

  const streakMean = (muls: number[]): number => {
    let streak = 0, total = 0;
    for (const mul of muls) {
      const bonus = mul > 1.05
        ? 1 + Math.min(0.05, streak * 0.01) : 1;
      const eff = mul * bonus;
      total += eff;
      streak = eff > 1 ? streak + 1 : 0;
    }
    return total / muls.length;
  };
  interface SideRow {
    id: string; name: string; rtp: number; payRate: number;
    payKind: string; displayOk: boolean; note: string;
  }
  const rows: SideRow[] = [];
  // optional dump of the raw session multiples, so the
  // late-session distribution sim reuses these exact
  // generators instead of copying them
  const mulsDump: Record<string, { name: string; muls: number[] }> = {};
  const row = (id: string, muls: number[], payRate: number,
    payKind: string, displayOk: boolean, note: string) => {
    const g = sideGames.find((s) => s.id === id);
    rows.push({ id, name: g?.name ?? id, rtp: streakMean(muls),
      payRate, payKind, displayOk, note });
    mulsDump[id] = { name: g?.name ?? id, muls };
  };
  // chip-cabinet session: 1000 chips, auto rounds at the
  // default 50-chip bet, cash out at the end
  const chipSessions = (
    seed: number, sessions: number, rounds: number,
    roundPayout: (rng: () => number, stake: number) => number,
  ): { muls: number[]; payRate: number } => {
    const rng = mulberry32(seed);
    const muls: number[] = [];
    let paid = 0, played = 0;
    for (let s = 0; s < sessions; s++) {
      let chips = 1000;
      for (let r = 0; r < rounds && chips > 0; r++) {
        const stake = Math.min(50, chips);
        chips -= stake;
        const payout = roundPayout(rng, stake);
        chips += payout;
        played++;
        if (payout > 0) paid++;
      }
      muls.push(chips / 1000);
    }
    return { muls, payRate: paid / played };
  };

  // roulette: red (a half) at the printed pay; the number
  // bet is checked analytically alongside
  {
    const pays = [...gamble.matchAll(
      /\{ id: "(red|number)", name: "[^"]*", pay: ([\d.]+) \}/g,
    )].map((m) => Number(m[2]));
    const redPay = pays[0] ?? 0, numPay = pays[1] ?? 0;
    const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19,
      21, 23, 25, 27, 30, 32, 34, 36]);
    const { muls, payRate } = chipSessions(101, 6000, 30,
      (rng, stake) => {
        const result = 1 + Math.floor(rng() * 36);
        return reds.has(result) ? Math.round(stake * redPay) : 0;
      });
    row("roulette", muls, payRate, "回転", 
      hall.includes("数字的中34倍・赤黒1.9倍") &&
      gamble.includes("数字指定は34倍、赤黒は1.9倍") &&
      play.includes("赤黒などは1.9倍、数字が当たれば34倍") &&
      redPay === 1.9 && numPay === 34,
      `赤1回=${(redPay / 2 * 100).toFixed(1)}% 数字1回=${(numPay / 36 * 100).toFixed(1)}%`);
  }
  // horse race: the favourite; every pick's analytic
  // return is reported in the note's worst case
  {
    const weights = [...gamble.matchAll(
      /\{ name: "[^"]*ギツネ", color: "[^"]*", weight: (\d+) \}/g,
    )].map((m) => Number(m[1]));
    const total = weights.reduce((a, b) => a + b, 0);
    const odds = weights.map((w) =>
      Math.round((0.95 / (w / total)) * 10) / 10);
    const worst = Math.max(...weights.map(
      (w, i) => (w / total) * (odds[i] as number)));
    const { muls, payRate } = chipSessions(102, 6000, 30,
      (rng, stake) => {
        let roll = rng() * total, winner = 0;
        for (let i = 0; i < weights.length; i++) {
          roll -= weights[i] as number;
          if (roll <= 0) { winner = i; break; }
        }
        return winner === 0
          ? Math.round(stake * (odds[0] as number)) : 0;
      });
    row("horserace", muls, payRate, "レース",
      gamble.includes("配当${raceOdds(i)}倍") &&
      gamble.includes("stake * raceOdds(pick)") &&
      gamble.includes("0.95 / ((RACERS[i]"),
      `配当=${odds.join("/")}倍 全頭の還元率上限=${(worst * 100).toFixed(1)}%`);
  }
  // wheel: segments parsed from the shipped table
  {
    const segText = /const WHEEL_SEGMENTS = \[([^\]]+)\]/
      .exec(gamble)?.[1] ?? "";
    const segments = segText.split(",").map((v) => Number(v.trim()));
    const { muls, payRate } = chipSessions(103, 6000, 30,
      (rng, stake) => Math.round(stake *
        (segments[Math.floor(rng() * segments.length)] as number)));
    row("wheel", muls, payRate, "回転",
      segments.length === 12 && segments.includes(7) &&
      gamble.includes("{v}倍") &&
      gamble.includes("Math.round(stake * mul"),
      `マス=${segments.join("/")} 1回=${(segments.reduce((a, b) => a + b, 0) / 12 * 100).toFixed(1)}%`);
  }
  // scratch: pay/weight table parsed; best mark only,
  // extra copies add half each
  {
    const table = [...gamble.matchAll(
      /\{ mark: "([^"])", color: "[^"]*", pay: ([\d.]+), weight: (\d+) \}/g,
    )].map((m) => ({ mark: m[1] as string,
      pay: Number(m[2]), weight: Number(m[3]) }));
    const totalW = table.reduce((a, s) => a + s.weight, 0);
    const { muls, payRate } = chipSessions(104, 6000, 30,
      (rng, stake) => {
        const counts = table.map(() => 0);
        for (let k = 0; k < 9; k++) {
          let roll = rng() * totalW, idx = table.length - 1;
          for (let j = 0; j < table.length; j++) {
            roll -= (table[j] as typeof table[number]).weight;
            if (roll <= 0) { idx = j; break; }
          }
          counts[idx] = (counts[idx] as number) + 1;
        }
        let best = 0;
        counts.forEach((c, j) => {
          if (c >= 3) best = Math.max(best,
            stake * (table[j] as typeof table[number]).pay *
              (1 + 0.5 * (c - 3)));
        });
        return Math.round(best);
      });
    row("scratch", muls, payRate, "くじ",
      hall.includes("7がそろえば6.8倍") &&
      gamble.includes("7は6.8倍、4つ以上で上乗せ") &&
      table[0]?.pay === 6.8,
      `配当=${table.map((s) => s.pay).join("/")}`);
  }
  // bingo: 38 balls a card, 2x a line, 30x for the card
  {
    const LINES = [[0,1,2,3,4],[5,6,7,8,9],[10,11,12,13,14],
      [15,16,17,18,19],[20,21,22,23,24],[0,5,10,15,20],
      [1,6,11,16,21],[2,7,12,17,22],[3,8,13,18,23],
      [4,9,14,19,24],[0,6,12,18,24],[4,8,12,16,20]];
    const { muls, payRate } = chipSessions(105, 3000, 30,
      (rng, stake) => {
        const nums = new Set<number>();
        while (nums.size < 24) nums.add(1 + Math.floor(rng() * 75));
        const list = [...nums];
        const card = Array.from({ length: 25 }, (_, k) =>
          k === 12 ? 0 : (list[k < 12 ? k : k - 1] as number));
        const pool = Array.from({ length: 75 }, (_, k) => k + 1);
        for (let k = pool.length - 1; k > 0; k--) {
          const j = Math.floor(rng() * (k + 1));
          const t = pool[k] as number;
          pool[k] = pool[j] as number; pool[j] = t;
        }
        const drawn = new Set([0, ...pool.slice(0, 38)]);
        let lines = 0;
        for (const line of LINES)
          if (line.every((k) => drawn.has(card[k] as number))) lines++;
        const all = card.every((n) => drawn.has(n));
        return Math.round(stake * (lines * 2 + (all ? 30 : 0)));
      });
    row("bingo", muls, payRate, "カード",
      gamble.includes("1列そろうごとに賭け点の2倍、全部で30倍") &&
      gamble.includes("payout += s.stake * 2.0") &&
      gamble.includes("payout += s.stake * 30") &&
      gamble.includes("ballIdx >= 38"),
      "38球/カード・1列2倍・全部30倍");
  }
  // blackjack: fixed 5 rounds, 200-chip bets, basic
  // strategy (stand on 17+, hit 12-16 against 7+)
  {
    const rng = mulberry32(106);
    const bjVal = (hand: number[]) => {
      let total = 0, aces = 0;
      for (const r of hand) {
        total += Math.min(10, r);
        if (r === 1) aces++;
      }
      let soft = false;
      while (aces > 0 && total + 10 <= 21) {
        total += 10; aces--; soft = true;
      }
      return { total, soft };
    };
    const muls: number[] = [];
    let paid = 0, played = 0;
    for (let s = 0; s < 8000; s++) {
      let points = 1000;
      let deck: number[] = [];
      const reshuffle = () => {
        deck = [];
        for (let suit = 0; suit < 4; suit++)
          for (let r = 1; r <= 13; r++) deck.push(r);
        for (let k = deck.length - 1; k > 0; k--) {
          const j = Math.floor(rng() * (k + 1));
          const t = deck[k] as number;
          deck[k] = deck[j] as number; deck[j] = t;
        }
      };
      reshuffle();
      for (let round = 0; round < 5 && points > 0; round++) {
        const bet = Math.min(200, points);
        points -= bet;
        if (deck.length < 15) reshuffle();
        const mine = [deck.shift() as number, deck.shift() as number];
        const dealer = [deck.shift() as number, deck.shift() as number];
        const up = dealer[0] === 1 ? 11
          : Math.min(10, dealer[0] as number);
        for (;;) {
          const { total, soft } = bjVal(mine);
          if (total >= 21) break;
          const hit = soft ? total < 18
            : total < 12 || (total <= 16 && up >= 7);
          if (!hit) break;
          mine.push(deck.shift() as number);
        }
        const m = bjVal(mine).total;
        let gain = 0;
        if (m <= 21) {
          while (bjVal(dealer).total < 17)
            dealer.push(deck.shift() as number);
          const d = bjVal(dealer).total;
          if (d > 21) gain = Math.round(bet * 1.9);
          else if (m === 21 && mine.length === 2 && d !== 21)
            gain = Math.round(bet * 3.2);
          else if (m > d) gain = Math.round(bet * 1.9);
          else if (m === d) gain = bet;
        }
        points += gain;
        played++;
        if (gain > 0) paid++;
      }
      muls.push(points / 1000);
    }
    row("blackjack", muls, paid / played, "回戦",
      cards.includes("勝ちは賭け点の1.9倍、ブラックジャックは3.2倍") &&
      cards.includes("s.bet * 1.9 * bonus") &&
      cards.includes("s.bet * 3.2 * bonus"),
      "5回戦・200点・基本戦略");
  }
  // crash: 30 launches at 250, auto cash-out at 2x
  {
    const rng = mulberry32(107);
    const muls: number[] = [];
    let paid = 0, played = 0;
    for (let s = 0; s < 6000; s++) {
      let chips = 1000;
      for (let r = 0; r < 30 && chips > 0; r++) {
        const bet = Math.min(250, chips);
        chips -= bet;
        const point = crashPointFor(rng(), 0);
        if (point > 2) { chips += Math.floor(bet * 2); paid++; }
        played++;
      }
      muls.push(chips / 1000);
    }
    row("crash", muls, paid / played, "打ち上げ",
      hall.includes("100倍まで・還元率約95%"),
      "250点・2倍で自動精算を30回");
  }

  // ---- score cabinets: one session, divisor settlement ----
  type Card = { rank: number; suit: number; id: number };
  const deck52 = (rng: () => number): Card[] => {
    const deck: Card[] = [];
    let id = 0;
    for (let suit = 0; suit < 4; suit++)
      for (let rank = 1; rank <= 13; rank++)
        deck.push({ rank, suit, id: id++ });
    for (let k = deck.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      const t = deck[k] as Card;
      deck[k] = deck[j] as Card; deck[j] = t;
    }
    return deck;
  };
  const scoreRow = (id: string, scores: number[],
    displayOk: boolean, note: string) => {
    const divisor = divisors[id] as number;
    row(id, scores.map((s) => s / divisor),
      scores.filter((s) => s > divisor).length / scores.length,
      "精算", displayOk,
      `${note} 平均得点=${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(0)}点 基準=${divisor}点`);
  };

  // poker: hold hint on both sides, 3 rounds
  {
    const rng = mulberry32(108);
    const evaluate = (hand: Card[]) => {
      const ranks = hand.map((c) => c.rank === 1 ? 14 : c.rank)
        .sort((a, b) => b - a);
      const flush = hand.every(
        (c) => c.suit === (hand[0] as Card).suit);
      const uniq = [...new Set(ranks)];
      const straightHigh = uniq.length === 5 &&
        (ranks[0] as number) - (ranks[4] as number) === 4
        ? (ranks[0] as number)
        : uniq.join(",") === "14,5,4,3,2" ? 5 : 0;
      const counts = new Map<number, number>();
      for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
      const groups = [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || b[0] - a[0]);
      const shape = groups.map((g) => g[1]).join(",");
      const tie = groups.map((g) => g[0]);
      if (flush && straightHigh === 14) return { cat: 9, tie };
      if (flush && straightHigh) return { cat: 8, tie: [straightHigh] };
      if (shape === "4,1") return { cat: 7, tie };
      if (shape === "3,2") return { cat: 6, tie };
      if (flush) return { cat: 5, tie: ranks };
      if (straightHigh) return { cat: 4, tie: [straightHigh] };
      if (shape === "3,1,1") return { cat: 3, tie };
      if (shape === "2,2,1") return { cat: 2, tie };
      if (shape === "2,1,1,1") return { cat: 1, tie };
      return { cat: 0, tie: ranks };
    };
    const compare = (a: Card[], b: Card[]) => {
      const ea = evaluate(a), eb = evaluate(b);
      if (ea.cat !== eb.cat) return ea.cat - eb.cat;
      for (let i = 0; i < Math.max(ea.tie.length, eb.tie.length); i++) {
        const d = (ea.tie[i] ?? 0) - (eb.tie[i] ?? 0);
        if (d) return d;
      }
      return 0;
    };
    const hint = (hand: Card[]) => {
      const counts = new Map<number, number>();
      for (const c of hand)
        counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
      const paired = hand.filter(
        (c) => (counts.get(c.rank) ?? 0) >= 2);
      if (paired.length >= 2) return new Set(paired.map((c) => c.id));
      const suitCounts = [0, 0, 0, 0];
      for (const c of hand)
        suitCounts[c.suit] = (suitCounts[c.suit] ?? 0) + 1;
      const flushSuit = suitCounts.findIndex((n) => n >= 4);
      if (flushSuit >= 0)
        return new Set(hand.filter(
          (c) => c.suit === flushSuit).map((c) => c.id));
      return new Set(hand.filter(
        (c) => c.rank === 1 || c.rank >= 11).map((c) => c.id));
    };
    const scores: number[] = [];
    for (let s = 0; s < 30000; s++) {
      let score = 0;
      for (let round = 0; round < 3; round++) {
        const deck = deck52(rng);
        const hand = deck.slice(0, 5), cpu = deck.slice(5, 10);
        const rest = deck.slice(10);
        const draw = () => rest.shift() as Card;
        const hold = hint(hand);
        const myNew = hand.map((c) => hold.has(c.id) ? c : draw());
        const cpuHold = hint(cpu);
        const cpuNew = cpu.map((c) => cpuHold.has(c.id) ? c : draw());
        const cmp = compare(myNew, cpuNew);
        const cat = evaluate(myNew).cat;
        score += cmp > 0 ? 430 + cat * 120
          : cmp === 0 ? 300 : 160 + cat * 45;
      }
      scores.push(score);
    }
    scoreRow("poker", scores,
      more.includes("430 + myCat * 120") &&
      more.includes("+${gained}点"),
      "3回戦・残す目安どおり");
  }
  // high & low: always call the likelier side, ties count
  {
    const rng = mulberry32(109);
    const scores: number[] = [];
    for (let s = 0; s < 60000; s++) {
      const deck = deck52(rng);
      const val = (r: number) => r === 1 ? 14 : r;
      let streak = 0, score = 0;
      for (let round = 0; round < 10; round++) {
        const cur = val((deck[round] as Card).rank);
        const next = val((deck[round + 1] as Card).rank);
        const higher = cur <= 8;
        const diff = next - cur;
        const correct = diff === 0 || (higher ? diff > 0 : diff < 0);
        if (correct) { score += 105 + streak * 35; streak++; }
        else streak = 0;
      }
      scores.push(score);
    }
    scoreRow("highlow", scores,
      more.includes("105 + streak * 35") &&
      more.includes("+${gained}点"),
      "10回・多い方を当てる");
  }
  // dice: hold the largest group, two rerolls, 5 rounds
  {
    const rng = mulberry32(110);
    const handPts = (dice: number[]) => {
      const counts = new Map<number, number>();
      for (const d of dice) counts.set(d, (counts.get(d) ?? 0) + 1);
      const groups = [...counts.values()].sort((a, b) => b - a);
      const uniq = [...counts.keys()].sort((a, b) => a - b);
      const sum = dice.reduce((a, b) => a + b, 0);
      if (groups[0] === 5) return 750;
      if (groups[0] === 4) return 525;
      if (uniq.length === 5 &&
        (uniq[4] as number) - (uniq[0] as number) === 4) return 480;
      if (groups[0] === 3 && groups[1] === 2) return 450;
      if (groups[0] === 3) return 270;
      if (groups[0] === 2 && groups[1] === 2) return 180;
      if (groups[0] === 2) return 90;
      return sum;
    };
    const scores: number[] = [];
    for (let s = 0; s < 60000; s++) {
      let score = 0;
      for (let round = 0; round < 5; round++) {
        let dice = Array.from({ length: 5 },
          () => 1 + Math.floor(rng() * 6));
        for (let rr = 0; rr < 2; rr++) {
          const counts = new Map<number, number>();
          for (const d of dice)
            counts.set(d, (counts.get(d) ?? 0) + 1);
          const best = Math.max(...counts.values());
          if (best >= 4) break;
          dice = dice.map((d) =>
            best >= 2 && counts.get(d) === best
              ? d : 1 + Math.floor(rng() * 6));
        }
        score += handPts(dice);
      }
      scores.push(score);
    }
    scoreRow("dice", scores,
      extra.includes("pts: 750") && extra.includes("pts: 525") &&
      extra.includes("いまの役：${hand.name}（${hand.pts}点）"),
      "5回戦・そろった目を残す");
  }
  // mini slot: exact per-spin distribution, stopped at
  // random (timing skill is not simulated)
  {
    const tripleText = /const SLOT_TRIPLE[^=]*= \{([^}]+)\}/
      .exec(more)?.[1] ?? "";
    const triple = [...tripleText.matchAll(/: (\d+)/g)]
      .map((m) => Number(m[1]));
    const perSpin: number[] = [];
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 6; b++)
        for (let c = 0; c < 6; c++) {
          let gained = 0;
          if (a === b && b === c) gained = triple[a] as number;
          else if (a === b || b === c || a === c) gained = 200;
          else if ([a, b, c].includes(0)) gained = 90;
          perSpin.push(gained);
        }
    const rng = mulberry32(111);
    const scores: number[] = [];
    for (let s = 0; s < 40000; s++) {
      let score = 0;
      for (let spin = 0; spin < 5; spin++)
        score += perSpin[Math.floor(rng() * 216)] as number;
      scores.push(score);
    }
    scoreRow("minislot", scores,
      more.includes("★1000点・7は900点・◆600点・♥520点・●460点・♣400点。2つで200点、星1つで90点") &&
      JSON.stringify(triple) ===
        JSON.stringify([1000, 900, 600, 520, 460, 400]),
      "5回・止める位置は無作為");
  }
  // pachinko: the shipped physics at a fixed step, auto
  // launch on, strongest setting (the best a player can
  // pick); mid setting reported in the note
  {
    const runPachinko = (strength: number, sessions: number,
      seed: number): number[] => {
      const rng = mulberry32(seed);
      const W = 720, H = 460;
      const scores: number[] = [];
      for (let s = 0; s < sessions; s++) {
        const pins: { x: number; y: number }[] = [];
        for (let rowI = 0; rowI < 9; rowI++)
          for (let col = 0; col < 13; col++)
            pins.push({ x: 70 + col * 49 + (rowI % 2 ? 24 : 0),
              y: 92 + rowI * 36 });
        let balls = 150, score = 0, feverUntil = -1;
        let flight: { x: number; y: number;
          vx: number; vy: number }[] = [];
        let lastLaunch = -1;
        for (let step = 0; step < 60 * 180; step++) {
          const now = step / 60, dt = 1 / 60;
          const fever = now < feverUntil;
          if (balls > 0 && now - lastLaunch > 0.065) {
            lastLaunch = now;
            balls--;
            const baseVx = [250, 305, 360][strength] as number;
            flight.push({ x: 60, y: 40,
              vx: baseVx + (rng() * 2 - 1) * 55, vy: -40 });
          }
          for (const b of flight) {
            b.vy += 780 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            if (b.x < 18) { b.x = 18; b.vx = Math.abs(b.vx) * 0.7; }
            if (b.x > W - 18) {
              b.x = W - 18; b.vx = -Math.abs(b.vx) * 0.7;
            }
            if (b.y < 18) { b.y = 18; b.vy = Math.abs(b.vy) * 0.6; }
            for (const pin of pins) {
              const dx = b.x - pin.x, dy = b.y - pin.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < 225 && d2 > 0.01) {
                const d = Math.sqrt(d2);
                b.x = pin.x + (dx / d) * 15;
                b.y = pin.y + (dy / d) * 15;
                const dot = (b.vx * dx + b.vy * dy) / d;
                b.vx = (b.vx - 2 * dot * (dx / d)) * 0.72 +
                  (rng() * 2 - 1) * 30;
                b.vy = (b.vy - 2 * dot * (dy / d)) * 0.55;
                break;
              }
            }
          }
          const survivors: typeof flight = [];
          for (const b of flight) {
            if (b.y < H - 26) { survivors.push(b); continue; }
            const centerHalf = fever ? 74 : 46;
            if (Math.abs(b.x - W / 2) < centerHalf) {
              score += fever ? 100 : 40;
              if (fever) balls += 1;
              if (!fever && rng() < 0.20) {
                feverUntil = now + 15;
                score += 250;
              }
            } else if (Math.abs(b.x - 130) < 42 ||
              Math.abs(b.x - (W - 130)) < 42) {
              score += fever ? 60 : 20;
            }
          }
          flight = survivors;
          if (balls <= 0 && flight.length === 0) break;
        }
        scores.push(score);
      }
      return scores;
    };
    const strong = runPachinko(2, 140, 112);
    const mid = runPachinko(1, 60, 113);
    const mean = (xs: number[]) =>
      xs.reduce((a, b) => a + b, 0) / xs.length;
    scoreRow("pachinko", strong,
      gamble.includes("精算目安 ×{(hud.score / 4950).toFixed(2)}") &&
      divisors["pachinko"] === 4950,
      `強さ強・オート発射（中は平均${mean(mid).toFixed(0)}点）`);
  }
  // pusher: the shipped physics, default auto-drop,
  // cashed out once the tray is spent and settled
  {
    const rng = mulberry32(114);
    const W = 720, H = 420;
    const scores: number[] = [];
    for (let s = 0; s < 70; s++) {
      let coinsLeft = 100, score = 0;
      const pile: { x: number; y: number; vx: number;
        vy: number; gold: boolean }[] = [];
      for (let i = 0; i < 46; i++)
        pile.push({ x: 120 + rng() * 430,
          y: H - 60 - Math.floor(i / 12) * 26 - rng() * 8,
          vx: 0, vy: 0, gold: rng() < 0.04 });
      let lastDrop = -1;
      const floorY = H - 44, edgeX = W - 66;
      for (let step = 0; step < 60 * 180; step++) {
        const now = step / 60, dt = 1 / 60;
        const dropX = W / 2 + Math.sin(now * 1.15) * 230;
        const pusherX = 92 + (Math.sin(now * 1.5) * 0.5 + 0.5) * 64;
        if (coinsLeft > 0 && now - lastDrop > 0.17) {
          lastDrop = now;
          coinsLeft--;
          pile.push({ x: dropX, y: 36, vx: 0, vy: 40,
            gold: rng() < 0.035 });
        }
        for (const c of pile) {
          c.vy += 900 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vx *= 0.92;
          if (c.y > floorY - 15) { c.y = floorY - 15; c.vy = 0; }
          if (c.x < pusherX + 16 && c.y > floorY - 120) {
            c.x = pusherX + 16;
            c.vx = Math.max(c.vx, 60);
          }
          if (c.x < 30) { c.x = 30; c.vx = Math.abs(c.vx); }
        }
        for (let pass = 0; pass < 2; pass++)
          for (let i = 0; i < pile.length; i++)
            for (let j = i + 1; j < pile.length; j++) {
              const a = pile[i] as typeof pile[number];
              const b = pile[j] as typeof pile[number];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0.01 && d2 < 900) {
                const d = Math.sqrt(d2);
                const push = ((30 - d) / 2) * 0.8;
                const ux = dx / d, uy = dy / d;
                a.x -= ux * push; a.y -= uy * push;
                b.x += ux * push; b.y += uy * push;
                if (a.y > floorY - 15) a.y = floorY - 15;
                if (b.y > floorY - 15) b.y = floorY - 15;
              }
            }
        const fallen = pile.filter(
          (c) => c.x > edgeX && c.y > floorY - 40);
        if (fallen.length > 0) {
          for (const c of fallen) score += c.gold ? 450 : 45;
          for (const c of fallen) pile.splice(pile.indexOf(c), 1);
        }
        if (coinsLeft <= 0 && pile.length === 0) break;
        if (coinsLeft <= 0 && step > 60 * 120) break;
      }
      scores.push(score);
    }
    scoreRow("pusher", scores,
      hall.includes("金のコイン450点") &&
      gamble.includes("金のコインは450点") &&
      gamble.includes("c.gold ? 450 : 45"),
      "オート投入・持ちコイン100枚");
  }

  // one line per cabinet, in hall order, then the verdicts
  for (const g of sideGames) {
    const r = rows.find((x) => x.id === g.id);
    if (!r) {
      check(`side ${g.name} measured`, false, "no row produced");
      continue;
    }
    const autoProfit = (r.rtp - 1) * 1000;
    console.log(
      `side ${r.name} 還元率=${(r.rtp * 100).toFixed(1)}% ` +
      `配当発生率=${(r.payRate * 100).toFixed(1)}%/${r.payKind} ` +
      `表示配当=${r.displayOk ? "精算と一致" : "不一致"} ` +
      `オート期待利益=${autoProfit >= 0 ? "+" : ""}${autoProfit.toFixed(0)}枚/参加費1000枚 ` +
      `(${r.note})`);
    check(`side ${r.name} return at most the fee`,
      r.rtp <= 1, `rtp=${(r.rtp * 100).toFixed(2)}%`);
    check(`side ${r.name} auto expected profit negative`,
      autoProfit < 0, `${autoProfit.toFixed(0)} coins per 1000 fee`);
    check(`side ${r.name} printed pay = settled pay`,
      r.displayOk, g.pay);
  }
  check("side cabinets all measured", rows.length === 13,
    `${rows.length}/13`);
  if (process.env.GAMBLE_MULS_OUT) {
    const { writeFileSync } = await import("node:fs");
    writeFileSync(process.env.GAMBLE_MULS_OUT,
      JSON.stringify(mulsDump));
  }
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
