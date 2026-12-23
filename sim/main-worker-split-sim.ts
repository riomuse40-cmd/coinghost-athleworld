// Web Worker split trial (packet
// main-worker-split-trial-2026-12-23): shadow-fox income
// settlement is a pure calculation (client/src/
// ghost-settle.ts) that can run on a worker thread, with
// the same calculation on the main thread as the
// fallback where a worker cannot start. This sim proves
// worker-path and fallback-path results are identical
// for the per-frame drip, the past-the-cap log drip and
// the away-from-game settlement, and records the cost of
// one settlement call.
//
//   bun sim/main-worker-split-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` ${detail}` : ""}`);
  if (!ok) failures++;
}

const S: any = await import("../client/src/ghost-settle.ts");

// a fake worker that really runs the shipped worker
// source, so the string the browser receives is the
// string under test
function fakeWorkerFactory() {
  const scope: any = {
    onmessage: null,
    postMessage: (data: unknown) => {
      queueMicrotask(() => worker.onmessage?.({ data }));
    },
  };
  const worker: any = {
    onmessage: null,
    onerror: null,
    postMessage: (data: unknown) => {
      queueMicrotask(() => scope.onmessage?.({ data }));
    },
    terminate() {},
  };
  new Function("self", S.GHOST_SETTLE_WORKER_SRC)(scope);
  // the worker source assigns onmessage on the global
  // scope it was given; bridge it if it used bare names
  if (!scope.onmessage && typeof (globalThis as any).onmessage === "function") {
    scope.onmessage = (globalThis as any).onmessage;
    delete (globalThis as any).onmessage;
  }
  return worker;
}

const rows = () => ([
  { courseId: 1, count: 5, lap: 5.03, payout: 27, credit: 0.4, bank: 13.5, popupAcc: 40 },
  { courseId: 3, count: 120, lap: 6.5, payout: 4200, credit: 0.9, bank: 999.25, popupAcc: 0 },
  { courseId: 5, count: 0, lap: 9.0, payout: 90000, credit: 0, bank: 0, popupAcc: 0 },
]);

// per-frame drip, ordinary magnitudes
{
  const input = {
    rows: rows(), effectiveSec: 1 / 60,
    rateLogPerMin: 5.2, pendingLog: -1,
  };
  const sync = S.settleGhostIncome(structuredClone(input));
  const viaWorker = await S.settleGhostIncomeAsync(structuredClone(input), {
    workerFactory: fakeWorkerFactory,
  });
  const viaFallback = await S.settleGhostIncomeAsync(structuredClone(input), {
    workerFactory: () => null,
  });
  check("影狐精算 Worker経由と従来経由で結果一致",
    JSON.stringify(viaWorker.result) === JSON.stringify(sync) &&
    viaWorker.via === "worker",
    `via=${viaWorker.via} paid=${sync.paidTotal}`);
  check("影狐精算 Worker不可環境で従来計算へ戻る",
    JSON.stringify(viaFallback.result) === JSON.stringify(sync) &&
    viaFallback.via === "fallback",
    `via=${viaFallback.via} paid=${viaFallback.result.paidTotal}`);
  check("影狐精算 体数0の階は支払いなし・銀行残高が進む",
    sync.rows[2].bank === 0 && sync.rows[0].bank !== 13.5,
    `bank1=${sync.rows[0].bank} bank3=${sync.rows[1].bank}`);
}

// a full minute at the written rate pays in full
{
  const input = {
    rows: [{ courseId: 1, count: 1, lap: 30, payout: 60, credit: 0, bank: 0, popupAcc: 0 }],
    effectiveSec: 60, rateLogPerMin: Math.log10(120), pendingLog: -1,
  };
  const sync = S.settleGhostIncome(structuredClone(input));
  check("影狐精算 60秒で書かれた率どおり120枚",
    sync.paidTotal === 120 && sync.lapDone.length === 1,
    `paid=${sync.paidTotal} lapDone=${JSON.stringify(sync.lapDone)}`);
}

// past-the-cap log drip
{
  const input = {
    rows: rows(), effectiveSec: 2.5,
    rateLogPerMin: 5000, pendingLog: 4999,
  };
  const sync = S.settleGhostIncome(structuredClone(input));
  const viaWorker = await S.settleGhostIncomeAsync(structuredClone(input), {
    workerFactory: fakeWorkerFactory,
  });
  const expectedLog = (() => {
    const amountLog = 5000 - Math.log10(60) + Math.log10(2.5);
    const hi = Math.max(4999, amountLog);
    return hi + Math.log10(1 + Math.pow(10, Math.min(4999, amountLog) - hi));
  })();
  check("影狐精算 巨大数帯でもWorker経由と一致",
    JSON.stringify(viaWorker.result) === JSON.stringify(sync) &&
    Math.abs(sync.pendingLog - expectedLog) < 1e-12 &&
    sync.paidTotal === 0,
    `pendingLog=${sync.pendingLog} expected=${expectedLog}`);
}

// away-from-game settlement (the production worker path)
{
  const cases: [number, number, number][] = [
    [Math.log10(120), 3600, 0],
    [Math.log10(120), 3600, 4],
    [5000, 86400, 2],
    [-1, 3600, 0],
  ];
  for (const [rateLog, elapsed, moon] of cases) {
    const sync = S.settleOfflineGhostIncome(rateLog, elapsed, moon);
    const viaWorker = await S.settleOfflineGhostIncomeAsync(rateLog, elapsed, moon, {
      workerFactory: fakeWorkerFactory,
    });
    const viaFallback = await S.settleOfflineGhostIncomeAsync(rateLog, elapsed, moon, {
      workerFactory: () => null,
    });
    check(`留守精算 rateLog=${rateLog.toFixed(2)} ${elapsed}秒 月影${moon} Worker/従来一致`,
      JSON.stringify(viaWorker.result) === JSON.stringify(sync) &&
      JSON.stringify(viaFallback.result) === JSON.stringify(sync) &&
      viaWorker.via === "worker" && viaFallback.via === "fallback",
      `amount=${sync.amount} amountLog=${sync.amountLog}`);
  }
  const hour = S.settleOfflineGhostIncome(Math.log10(120), 3600, 0);
  check("留守精算 120枚/分・1時間・75%で5,400枚",
    hour.amount === 5400, `amount=${hour.amount}`);
}

// one settlement call's cost, recorded not asserted tight
{
  const input = {
    rows: rows(), effectiveSec: 1 / 60,
    rateLogPerMin: 5.2, pendingLog: -1,
  };
  const n = 20000;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) S.settleGhostIncome(structuredClone(input));
  const perUs = ((performance.now() - t0) / n) * 1000;
  console.log(`影狐精算 1回あたり ${perUs.toFixed(2)}us (n=${n}, 3階分)`);
  check("影狐精算 1回あたり1ms未満", perUs < 1000, `${perUs.toFixed(2)}us`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
