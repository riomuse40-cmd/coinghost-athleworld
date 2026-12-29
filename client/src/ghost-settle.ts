// Shadow-fox income settlement as a pure calculation,
// split out of game.ts for the Web Worker trial (packet
// main-worker-split-trial-2026-12-23, SPEC-2026-12-23.2).
//
// The settlement itself is tiny (one accumulator row per
// course), so the per-frame drip stays on the main
// thread through settleGhostIncome — the exact same
// arithmetic tickGhosts always ran. The away-from-game
// settlement is the one-shot path that goes through a
// worker when one can start, and falls back to the same
// pure function where it cannot (embedded webviews,
// file://, worker construction refused). Either way the
// numbers are identical; sim/main-worker-split-sim.ts
// proves worker-path and fallback-path equality by
// running the shipped worker source itself.
//
// Quality note: nothing here touches rendering, so
// きれい / きれいMAX resolution is unaffected.

export interface GhostSettleRow {
  courseId: number;
  count: number; // foxes running this course
  lap: number; // seconds per lap (best time premise)
  payout: number; // whole coins one lap banks, per fox
  credit: number; // fractional laps toward the next popup
  bank: number; // fractional coins toward the next whole coin
  popupAcc: number; // whole coins since the last lap popup
}

export interface GhostSettleInput {
  rows: GhostSettleRow[];
  effectiveSec: number; // seconds to settle (away time already discounted)
  rateLogPerMin: number; // log10 coins/min from every fox, -1 = none
  pendingLog: number; // log10 drip banked past the cap, -1 = none
}

export interface GhostSettleResult {
  rows: GhostSettleRow[];
  paidTotal: number; // whole coins paid this step (ordinary magnitudes)
  lapDone: { courseId: number; amount: number }[];
  pendingLog: number; // updated log drip (past-the-cap path)
}

// log10 amounts with -1 as "none" (mirrors logAddAmount
// in game.ts; kept local so this module has no imports
// and its worker source stays self-contained)
const logAdd = (a: number, b: number): number => {
  if (a < 0) return b;
  if (b < 0) return a;
  const hi = Math.max(a, b);
  return hi + Math.log10(1 + Math.pow(10, Math.min(a, b) - hi));
};

// One settlement step. Past the double ceiling
// (rateLogPerMin > 290) the drip moves in log space at
// exactly the written rate; below it each course banks
// fractional coins and pays whole ones, with the
// epsilon that makes the written rate pay in full at
// the minute mark. Input rows are not mutated.
export function settleGhostIncome(
  input: GhostSettleInput,
): GhostSettleResult {
  const rows = input.rows.map((r) => ({ ...r }));
  // a broken elapsed time settles nothing: negative or
  // non-finite seconds used to drive the bank negative
  // (or NaN), eating later income (round52)
  if (!Number.isFinite(input.effectiveSec) || input.effectiveSec <= 0)
    return { rows, paidTotal: 0, lapDone: [], pendingLog: input.pendingLog };
  // cg-round69: one step never pays for more than a week —
  // the same cap the server accrual applies — so a tab
  // asleep for a month cannot inflate the display drip
  // past what settlement will confirm
  input = { ...input,
    effectiveSec: Math.min(input.effectiveSec, 7 * 24 * 3600) };
  if (input.rateLogPerMin > 290) {
    const amountLog = input.rateLogPerMin - Math.log10(60) +
      Math.log10(input.effectiveSec);
    return {
      rows,
      paidTotal: 0,
      lapDone: [],
      pendingLog: logAdd(input.pendingLog, amountLog),
    };
  }
  let paidTotal = 0;
  const lapDone: { courseId: number; amount: number }[] = [];
  for (const row of rows) {
    if (row.count <= 0) continue;
    const laps = (row.count * input.effectiveSec) / row.lap;
    row.credit += laps;
    row.bank += laps * row.payout;
    const pay = Math.floor(row.bank + 1e-9);
    if (pay > 0) {
      row.bank -= pay;
      row.popupAcc += pay;
      paidTotal += pay;
    }
    if (row.credit >= 1) {
      row.credit -= Math.floor(row.credit);
      lapDone.push({ courseId: row.courseId, amount: row.popupAcc });
      row.popupAcc = 0;
    }
  }
  return { rows, paidTotal, lapDone, pendingLog: input.pendingLog };
}

export interface OfflineGhostResult {
  amountLog: number; // log10 coins brought home, -1 = none
  amount: number; // whole coins (saturates at 1e308 past the cap)
}

// Away from the game entirely, foxes bring home 75% of
// the written rate (月影の札 raises it by 25% per level).
export function settleOfflineGhostIncome(
  rateLogPerMin: number,
  elapsedSec: number,
  moonsealLv: number,
): OfflineGhostResult {
  // cg-round69: broken or clock-shifted elapsed settles
  // nothing or one bounded week, never NaN or an explosion
  if (!Number.isFinite(rateLogPerMin) || rateLogPerMin < 0 ||
      !Number.isFinite(elapsedSec) || elapsedSec <= 0)
    return { amountLog: -1, amount: 0 };
  elapsedSec = Math.min(elapsedSec, 7 * 24 * 3600);
  if (!Number.isFinite(moonsealLv) || moonsealLv < 0)
    moonsealLv = 0;
  const amountLog = rateLogPerMin - Math.log10(60) +
    Math.log10(elapsedSec * 0.75 * (1 + 0.25 * moonsealLv));
  return {
    amountLog,
    // epsilon: an exactly-whole amount (120/min x 1h x
    // 75% = 5,400) lands a hair under the integer in
    // log space and floored to 5,399 without it
    amount: amountLog > 290 ? 1e308
      : Math.floor(Math.pow(10, amountLog) + 1e-6),
  };
}

// The worker program: the same two calculations, no
// imports, answering {kind, ...} messages. Kept as a
// string so it starts from a Blob in any bundling (the
// same pattern the device benchmark already uses), and
// so the sim can run the exact shipped source.
export const GHOST_SETTLE_WORKER_SRC = `
"use strict";
const logAdd = (a, b) => {
  if (a < 0) return b;
  if (b < 0) return a;
  const hi = Math.max(a, b);
  return hi + Math.log10(1 + Math.pow(10, Math.min(a, b) - hi));
};
const settleGhostIncome = (input) => {
  const rows = input.rows.map((r) => ({ ...r }));
  if (!Number.isFinite(input.effectiveSec) || input.effectiveSec <= 0)
    return { rows, paidTotal: 0, lapDone: [], pendingLog: input.pendingLog };
  // cg-round69: one step never pays for more than a week —
  // the same cap the server accrual applies — so a tab
  // asleep for a month cannot inflate the display drip
  // past what settlement will confirm
  input = { ...input,
    effectiveSec: Math.min(input.effectiveSec, 7 * 24 * 3600) };
  if (input.rateLogPerMin > 290) {
    const amountLog = input.rateLogPerMin - Math.log10(60) +
      Math.log10(input.effectiveSec);
    return { rows, paidTotal: 0, lapDone: [],
      pendingLog: logAdd(input.pendingLog, amountLog) };
  }
  let paidTotal = 0;
  const lapDone = [];
  for (const row of rows) {
    if (row.count <= 0) continue;
    const laps = (row.count * input.effectiveSec) / row.lap;
    row.credit += laps;
    row.bank += laps * row.payout;
    const pay = Math.floor(row.bank + 1e-9);
    if (pay > 0) {
      row.bank -= pay;
      row.popupAcc += pay;
      paidTotal += pay;
    }
    if (row.credit >= 1) {
      row.credit -= Math.floor(row.credit);
      lapDone.push({ courseId: row.courseId, amount: row.popupAcc });
      row.popupAcc = 0;
    }
  }
  return { rows, paidTotal, lapDone, pendingLog: input.pendingLog };
};
const settleOfflineGhostIncome = (rateLogPerMin, elapsedSec, moonsealLv) => {
  if (!Number.isFinite(rateLogPerMin) || rateLogPerMin < 0 ||
      !Number.isFinite(elapsedSec) || elapsedSec <= 0)
    return { amountLog: -1, amount: 0 };
  elapsedSec = Math.min(elapsedSec, 7 * 24 * 3600);
  if (!Number.isFinite(moonsealLv) || moonsealLv < 0) moonsealLv = 0;
  const amountLog = rateLogPerMin - Math.log10(60) +
    Math.log10(elapsedSec * 0.75 * (1 + 0.25 * moonsealLv));
  return { amountLog,
    amount: amountLog > 290 ? 1e308 : Math.floor(Math.pow(10, amountLog) + 1e-6) };
};
self.onmessage = (e) => {
  const d = e.data;
  if (d.kind === "settle")
    self.postMessage({ id: d.id, result: settleGhostIncome(d.input) });
  else if (d.kind === "offline")
    self.postMessage({ id: d.id, result:
      settleOfflineGhostIncome(d.rateLogPerMin, d.elapsedSec, d.moonsealLv) });
};
`;

export interface GhostWorkerLike {
  postMessage: (data: unknown) => void;
  terminate?: () => void;
  onmessage: ((e: { data: unknown }) => void) | null;
  onerror: ((e: unknown) => void) | null;
}

export interface GhostSettleAsyncOptions {
  // injectable for the sim; the default starts a Blob
  // worker and returns null where that is refused
  workerFactory?: () => GhostWorkerLike | null;
  timeoutMs?: number;
}

function defaultWorkerFactory(): GhostWorkerLike | null {
  try {
    if (typeof Worker === "undefined" ||
        typeof Blob === "undefined" ||
        typeof URL === "undefined" ||
        typeof URL.createObjectURL !== "function")
      return null;
    const url = URL.createObjectURL(
      new Blob([GHOST_SETTLE_WORKER_SRC], { type: "text/javascript" }));
    const worker = new Worker(url);
    return worker as unknown as GhostWorkerLike;
  } catch {
    return null;
  }
}

let nextWorkerId = 1;

// Run one settlement on a worker thread; any failure to
// start, error, or timeout falls back to the identical
// main-thread calculation, so the screen never waits on
// a worker that cannot answer.
async function runOnWorker<T>(
  message: Record<string, unknown>,
  fallback: () => T,
  opts: GhostSettleAsyncOptions,
): Promise<{ result: T; via: "worker" | "fallback" }> {
  const factory = opts.workerFactory ?? defaultWorkerFactory;
  let worker: GhostWorkerLike | null = null;
  try {
    worker = factory();
  } catch {
    worker = null;
  }
  if (!worker) return { result: fallback(), via: "fallback" };
  const id = nextWorkerId++;
  const timeoutMs = opts.timeoutMs ?? 800;
  const answer = await new Promise<T | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    worker.onmessage = (e) => {
      const data = e.data as { id?: number; result?: T } | null;
      if (!data || data.id !== id) return;
      clearTimeout(timer);
      resolve(data.result ?? null);
    };
    worker.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    try {
      worker.postMessage({ ...message, id });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
  try {
    worker.terminate?.();
  } catch {
    // a worker that will not terminate is left to the GC
  }
  if (answer === null) return { result: fallback(), via: "fallback" };
  return { result: answer, via: "worker" };
}

export function settleGhostIncomeAsync(
  input: GhostSettleInput,
  opts: GhostSettleAsyncOptions = {},
): Promise<{ result: GhostSettleResult; via: "worker" | "fallback" }> {
  return runOnWorker(
    { kind: "settle", input },
    () => settleGhostIncome(input),
    opts,
  );
}

export function settleOfflineGhostIncomeAsync(
  rateLogPerMin: number,
  elapsedSec: number,
  moonsealLv: number,
  opts: GhostSettleAsyncOptions = {},
): Promise<{ result: OfflineGhostResult; via: "worker" | "fallback" }> {
  return runOnWorker(
    { kind: "offline", rateLogPerMin, elapsedSec, moonsealLv },
    () => settleOfflineGhostIncome(rateLogPerMin, elapsedSec, moonsealLv),
    opts,
  );
}
