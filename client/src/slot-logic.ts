// Main slot pure logic: symbols, paytable, line judging,
// reach detection, reel stop timing and the near-miss
// arrangement. Kept free of React/DOM so the rates can be
// measured headlessly with the exact shipped functions.
//
// Paytable (user's latest explicit spec 2026-12-20;
// no upgrades / no incremental element):
// 777 = 600x, ★★★ = 50x, ◆◆◆ = 10x, ●▲■✦ = 4x
// (lowest 4x, next 10x, next 50x). Appearance rates:
// every symbol weight scaled uniformly by 0.9 and the
// freed 10% is a blank, so 7 = 3.6%, every other symbol
// 14.4% each, blank 10% — rarity never changes the rate
// among non-7 symbols.
//
// Return-rate correction 2026-12-22: per line triple EV
// = .036^3*600 + .144^3*(50+10+4+4+4+4) = 0.2549, and
// the old five paid lines (3 rows + 2 diagonals) summed
// to 127.46% of the bet, 129.46% with the 2% jackpot
// pool — auto play printed money faster than laps and
// shadow foxes earn. Headline pays, rates and the blank
// stay exactly as specified; the correction is in the
// small items. Rows pay the table, a 77 pair on a row
// pays 9x, and a diagonal triple (any non-blank symbol,
// 777 included) pays a flat 2x. Analytic return
// = 3 * (0.2549 + 3*.036^2*.964*9)
//   + 2 * (.036^3 + 6*.144^3) * 2 + 0.02 = 95.8%,
// inside the 92-97% band: a real chance to win, a
// negative expectation over time. The diagonal item
// lifts the payout rate from about 6.4% of spins (rows
// only) back to about 9.7%, and every paying spin pays
// at least 2x, so the payout rate is a profit rate.
export const SLOT_SYMBOLS = [
  { mark: "7", color: "#e53935", pay: 600, weight: 3.6 },
  { mark: "★", color: "#f9a825", pay: 50, weight: 14.4 },
  { mark: "◆", color: "#8e24aa", pay: 10, weight: 14.4 },
  { mark: "●", color: "#1e88e5", pay: 4, weight: 14.4 },
  { mark: "▲", color: "#43a047", pay: 4, weight: 14.4 },
  { mark: "■", color: "#fb8c00", pay: 4, weight: 14.4 },
  { mark: "✦", color: "#00acc1", pay: 4, weight: 14.4 },
  { mark: "・", color: "#78909c", pay: 0, weight: 10 },
] as const;
// the three horizontal rows pay the table (see the
// return-rate note above); diagonals pay only the flat
// small item below and are never staged as a reach
export const SLOT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8]] as const;
export const SLOT_DIAG_LINES = [[0, 4, 8], [2, 4, 6]] as const;
// a diagonal triple of any non-blank symbol, flat
export const SLOT_DIAG_PAY = 2;
// a 77 pair on a paid row (exactly two 7s, third not 7)
export const SLOT_PAIR7_PAY = 9;
// jackpot pool: this share of every bet accumulates and
// the whole pool pays on any 777 row
export const SLOT_POOL_RATE = 0.02;

// Analytic return rate of one spin, from the same table
// the settlement uses: per paid row, triple EV plus the
// 77-pair EV, times the paid rows; per diagonal, the
// non-blank triple probability times the flat diagonal
// pay; plus the pool rate (the pool is paid out in full
// eventually, so its long-run return is exactly the
// accumulation rate).
export function slotReturnRate(): number {
  const perRowTriple = SLOT_SYMBOLS.reduce(
    (sum, s) => sum + Math.pow(s.weight / 100, 3) * s.pay, 0);
  const p7 = (SLOT_SYMBOLS[0] as typeof SLOT_SYMBOLS[number]).weight / 100;
  const perRowPair = 3 * p7 * p7 * (1 - p7) * SLOT_PAIR7_PAY;
  const diagTripleP = SLOT_SYMBOLS.reduce(
    (sum, s) => sum + (s.pay > 0 ? Math.pow(s.weight / 100, 3) : 0), 0);
  return SLOT_LINES.length * (perRowTriple + perRowPair) +
    SLOT_DIAG_LINES.length * diagTripleP * SLOT_DIAG_PAY +
    SLOT_POOL_RATE;
}

// Analytic payout rate: the share of spins paying
// anything. Rows are disjoint (independent); diagonals
// share the centre cell with each other and cross every
// row, so the union is enumerated exactly over the
// centre symbol and the two diagonal arms instead of
// approximated. Every paying spin pays at least the
// diagonal 2x, so this is also the profit rate.
export function slotPayRate(): number {
  const w = SLOT_SYMBOLS.map((s) => s.weight / 100);
  const rowPays = (a: number, b: number, c: number): boolean =>
    (a === b && b === c &&
      (SLOT_SYMBOLS[a] as typeof SLOT_SYMBOLS[number]).pay > 0) ||
    [a, b, c].filter((v) => v === 0).length === 2;
  let total = 0;
  // enumerate the full grid by rows: 8^3 row patterns,
  // three rows, with the diagonal test on the assembled
  // grid — 512^3 is too many, so sum over the centre
  // cell and treat the four corner/edge groups directly:
  // corners (0,2,6,8) decide diagonals with the centre,
  // edges (1,3,5,7) only complete rows.
  for (let centre = 0; centre < 8; centre++) {
    const pc = w[centre] as number;
    for (let tl = 0; tl < 8; tl++) for (let tr = 0; tr < 8; tr++)
    for (let bl = 0; bl < 8; bl++) for (let br = 0; br < 8; br++) {
      const pCorners = pc * (w[tl] as number) * (w[tr] as number) *
        (w[bl] as number) * (w[br] as number);
      const diagPays =
        (tl === centre && br === centre) ||
        (tr === centre && bl === centre);
      if (diagPays &&
          (SLOT_SYMBOLS[centre] as typeof SLOT_SYMBOLS[number]).pay > 0) {
        total += pCorners; // edges arbitrary: probability 1
        continue;
      }
      // no diagonal pay: need a paying row. Top row
      // (tl, e1, tr), middle (e3, centre, e5), bottom
      // (bl, e7, br); edges independent given corners.
      const rowPayP = (x: number, z: number): number => {
        let p = 0;
        for (let e = 0; e < 8; e++)
          if (rowPays(x, e, z)) p += w[e] as number;
        return p;
      };
      let midPayP = 0;
      for (let e3 = 0; e3 < 8; e3++) for (let e5 = 0; e5 < 8; e5++)
        if (rowPays(e3, centre, e5))
          midPayP += (w[e3] as number) * (w[e5] as number);
      const noneP = (1 - rowPayP(tl, tr)) * (1 - midPayP) *
        (1 - rowPayP(bl, br));
      total += pCorners * (1 - noneP);
    }
  }
  return total;
}

export function pickSlotSymbol(rng: () => number = Math.random): number {
  let roll = rng() * 100;
  for (let i = 0; i < SLOT_SYMBOLS.length; i++) {
    roll -= (SLOT_SYMBOLS[i] as typeof SLOT_SYMBOLS[number]).weight;
    if (roll < 0) return i;
  }
  return SLOT_SYMBOLS.length - 1;
}

// one machine's payout multiplier for a 3x3 grid.
// A real three-in-a-row pays the table; a 77 pair on a
// row pays SLOT_PAIR7_PAY; a diagonal triple of any
// non-blank symbol pays the flat SLOT_DIAG_PAY; any
// other pair or near miss never pays and never shows
// as a win.
export function gridMultiplier(grid: number[]): {
  mul: number; label: string; jackpot: boolean; cells: number[]; bestPay: number;
} {
  let mul = 0;
  let label = "";
  let bestPay = 0;
  const cells: number[] = [];
  for (const line of SLOT_LINES) {
    const [a, b, c] = line.map((i) => grid[i] as number) as [number, number, number];
    if (a === b && b === c) {
      const sym = SLOT_SYMBOLS[a] as typeof SLOT_SYMBOLS[number];
      if (sym.pay <= 0) continue; // blank line pays nothing
      mul += sym.pay;
      cells.push(...line);
      if (sym.pay > bestPay) {
        bestPay = sym.pay;
        label = `${sym.mark}${sym.mark}${sym.mark} ${sym.pay}倍`;
      }
    } else if ([a, b, c].filter((v) => v === 0).length === 2) {
      mul += SLOT_PAIR7_PAY;
      cells.push(...line.filter((i) => grid[i] === 0));
      if (SLOT_PAIR7_PAY > bestPay) {
        bestPay = SLOT_PAIR7_PAY;
        label = `77 ${SLOT_PAIR7_PAY}倍`;
      }
    }
  }
  for (const line of SLOT_DIAG_LINES) {
    const [a, b, c] = line.map((i) => grid[i] as number) as [number, number, number];
    if (a === b && b === c) {
      const sym = SLOT_SYMBOLS[a] as typeof SLOT_SYMBOLS[number];
      if (sym.pay <= 0) continue; // blank diagonal pays nothing
      mul += SLOT_DIAG_PAY;
      cells.push(...line);
      if (SLOT_DIAG_PAY > bestPay) {
        bestPay = SLOT_DIAG_PAY;
        label = `斜め3連 ${SLOT_DIAG_PAY}倍`;
      }
    }
  }
  // any 777 row takes the jackpot pool too
  const jackpot = SLOT_LINES.some((line) =>
    line.every((i) => grid[i] === 0));
  return { mul, label, jackpot, cells: [...new Set(cells)], bestPay };
}

// Reach = the left and middle reels stop on a pair on
// some line, so the right reel decides it. Returns the
// highest pay among those pairs (0 = no reach). The
// staging (right-reel slowdown, light, sound) keys off
// this pay, and it is only revealed once the middle
// reel has actually stopped.
export function reachInfo(grid: number[]): { pay: number; mark: string } {
  let pay = 0;
  let mark = "";
  for (const line of SLOT_LINES) {
    const a = grid[line[0]] as number;
    const b = grid[line[1]] as number;
    if (a === b) {
      const sym = SLOT_SYMBOLS[a] as typeof SLOT_SYMBOLS[number];
      if (sym.pay > pay) { pay = sym.pay; mark = sym.mark; }
    }
  }
  return { pay, mark };
}

const pairWeight = (pay: number): number =>
  pay >= 600 ? 100 : pay >= 50 ? 64 : pay >= 10 ? 38 : pay > 0 ? 16 : 0;

// How "惜しい" a losing grid looks: a pair on a line,
// best when it is the left+middle pair the right reel
// can still complete (reach), and best of all when the
// missing symbol sits one row above or below the line
// in the missing column — it visibly just missed.
export function nearMissScore(grid: number[]): number {
  let score = 0;
  for (const line of SLOT_LINES) {
    // pairs: [posA, posB, missingPos, isReachPair]
    const pairs: [number, number, number, boolean][] = [
      [line[0], line[1], line[2], true],
      [line[0], line[2], line[1], false],
      [line[1], line[2], line[0], false],
    ];
    for (const [pa, pb, miss, isReach] of pairs) {
      const va = grid[pa] as number;
      if (va !== grid[pb] || va === grid[miss]) continue;
      const w = pairWeight((SLOT_SYMBOLS[va] as typeof SLOT_SYMBOLS[number]).pay);
      if (w === 0) continue;
      score += isReach ? w : w * 0.45;
      // needed symbol one row off in the missing column
      const above = miss - 3;
      const below = miss + 3;
      if ((above >= 0 && grid[above] === va) ||
          (below <= 8 && grid[below] === va)) {
        score += isReach ? w * 1.6 : w * 0.8;
      }
    }
  }
  return score;
}

// Near-miss arrangement for a losing spin: the nine
// drawn symbols are rearranged (same multiset, so the
// draw rates are untouched) into the arrangement that
// looks closest to a win, under the hard constraint
// that the payout stays exactly what was drawn — a
// candidate is accepted only when its multiplier and
// jackpot flag equal the original's, so the paytable,
// the triple rate and the return rate cannot move at
// all, spin by spin, not just on average. Winning
// grids are shown exactly as drawn so the winning
// line stays unambiguous. The mechanism is not shown
// in the game.
export function arrangeNearMiss(
  grid: number[],
  rng: () => number = Math.random,
  // only a genuinely close arrangement replaces the
  // drawn grid: a plain low pair is not staged, so a
  // reach stays an event instead of every spin
  minScore = 70,
  // applied to about half of losing spins: staging a
  // near miss on every spin would make the reach flash
  // and the right-reel slowdown meaningless noise
  applyRate = 0.5,
): number[] {
  const orig = gridMultiplier(grid);
  if (orig.mul > 0 || orig.jackpot) return grid;
  if (rng() >= applyRate) return grid;
  let best = grid;
  let bestScore = nearMissScore(grid);
  const counts = new Array(SLOT_SYMBOLS.length).fill(0) as number[];
  for (const v of grid) counts[v] = (counts[v] as number) + 1;
  const consider = (cand: number[]) => {
    const r = gridMultiplier(cand);
    if (r.mul !== orig.mul || r.jackpot !== orig.jackpot) return;
    const s = nearMissScore(cand);
    if (s > bestScore) { bestScore = s; best = [...cand]; }
  };
  const shuffle = (arr: number[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i] as number;
      arr[i] = arr[j] as number;
      arr[j] = tmp;
    }
    return arr;
  };
  // Targeted placements: a pair on the left+middle of a
  // line (reach), with a third copy one row off in the
  // right column when one was drawn. The remaining
  // symbols fill the rest at random; a few fills per
  // placement keep secondary pairs without letting an
  // accidental triple through (consider() rejects it).
  const pairSymbols = SLOT_SYMBOLS
    .map((sym, i) => ({ i, w: pairWeight(sym.pay), n: counts[i] as number }))
    .filter((s) => s.w > 0 && s.n >= 2)
    .sort((x, y) => y.w - x.w);
  for (const { i: sym, n } of pairSymbols) {
    for (const line of SLOT_LINES) {
      const miss = line[2];
      const adjacent = [miss - 3, miss + 3]
        .filter((p) => p >= 0 && p <= 8 && p % 3 === 2);
      const thirds: (number | null)[] = n >= 3 ? [...adjacent, null] : [null];
      for (const third of thirds) {
        const placed = new Map<number, number>([
          [line[0], sym], [line[1], sym],
        ]);
        if (third !== null) placed.set(third, sym);
        const rest: number[] = [];
        counts.forEach((c, v) => {
          const used = v === sym ? placed.size : 0;
          for (let k = used; k < c; k++) rest.push(v);
        });
        const fills = third !== null ? 10 : 6;
        for (let f = 0; f < fills; f++) {
          const cand = new Array(9).fill(-1) as number[];
          placed.forEach((v, p) => { cand[p] = v; });
          const shuffled = shuffle([...rest]);
          let k = 0;
          for (let p = 0; p < 9; p++)
            if (cand[p] === -1) cand[p] = shuffled[k++] as number;
          consider(cand);
        }
      }
    }
  }
  // A few plain shuffles catch multi-pair grids the
  // targeted placements do not aim at.
  for (let t = 0; t < 120; t++) consider(shuffle([...grid]));
  return bestScore >= minScore ? best : grid;
}

// Reel stop times (ms from spin start): left, middle,
// right in that order, symbols travelling top to
// bottom and decelerating. A reach stretches only the
// right reel, more for a bigger prize, so the deciding
// reel visibly slows while the pair is on screen.
export function reelDurations(reachPay: number): [number, number, number] {
  const right = reachPay >= 600 ? 3400
    : reachPay >= 50 ? 2850
    : reachPay >= 10 ? 2400
    : reachPay > 0 ? 2050
    : 1600;
  return [640, 1120, right];
}

// Win staging tiers, keyed to the best single line so
// 600x / 50x / 10x each get their own stage:
// 4 = 600x (or jackpot), 3 = 50x, 2 = 10x,
// 1 = any other profitable spin, 0 = not profitable.
export function winTierFor(
  bestPay: number, jackpot: boolean, profit: boolean,
): number {
  if (jackpot || bestPay >= 600) return 4;
  if (bestPay >= 50) return 3;
  if (bestPay >= 10) return 2;
  return profit ? 1 : 0;
}
