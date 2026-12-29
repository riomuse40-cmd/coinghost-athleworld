// 検査54巡目（遊び・ギャンブル通信失敗・復帰深掘り、SPEC-2026-12-24.3）。
//   bun sim/main-inspection-round54-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const R: any = await import("../client/src/race.ts");
const P: any = await import("../client/src/play.ts");
const ui = readFileSync(
  new URL("../client/src/play-ui.tsx", import.meta.url), "utf8");
const gamble = readFileSync(
  new URL("../client/src/gamble-ui.tsx", import.meta.url), "utf8")
  + readFileSync(
    new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// 時間切れの土台: 固まった応答は理由つき失敗、速い応答は
// そのまま、壊れた制限時間でも即死しない。失敗を繰り返し
// ても固まらず次で成功できる
{
  const t = R.netTimeout;
  check("net-timeout-exists", typeof t === "function");
  if (typeof t === "function") {
    check("net-timeout-fast", (await t(Promise.resolve(7), 1000)) === 7);
    let hung = "";
    try { await t(new Promise(() => {}), 50); }
    catch (e: any) { hung = String(e?.message ?? e); }
    check("net-timeout-hung-rejects", hung.includes("timeout"), hung);
    check("net-timeout-nan-ms",
      (await t(Promise.resolve("ok"), NaN)) === "ok");
    let attempts = 0;
    const flaky = () => ++attempts <= 5
      ? t(Promise.reject(new Error("down")), 1000)
      : t(Promise.resolve("registered"), 1000);
    let last = "";
    for (let i = 0; i < 6; i++) {
      try { last = await flaky(); } catch { last = "failed"; }
    }
    check("net-retry-after-5-failures",
      last === "registered" && attempts === 6,
      `attempts=${attempts} last=${last}`);
  }
}

// ランキング取得: 時間切れつき、読み込み中と記録なしを
// 区別し、失敗は理由と更新ボタン、古い応答は順序ガードで
// 今のタブを上書きしない。失敗で表示を消さない
check("ranking-fetch-timeout",
  /netTimeout\(\s*api\.getPlayRanking/.test(ui));
check("ranking-loading-distinguished",
  ui.includes("ランキングを読み込み中…"));
check("ranking-failure-reason",
  ui.includes("ランキングを読み込めなかった（通信エラー）"));
check("ranking-retry-button", ui.includes("ランキングを更新"));
check("ranking-seq-guard",
  ui.includes("rankingSeqRef.current !== seq"));
check("ranking-failure-keeps-list",
  !/catch \{[^}]*setRanking\(null\)/s.test(ui));
check("ranking-kind-guard",
  ui.includes("ranking.kind === tab"));

// 記録送信: 時間切れつき、失敗は保持して再送でき、応答は
// 結果の通し番号で照合（同じ遊びの次の結果を上書きしない）。
// 再送は登録だけでもう一度精算しない
check("submit-timeout",
  /netTimeout\(\s*api\.submitPlayScore/.test(ui));
check("submit-seq-match", ui.includes("r.seq === seq"));
check("submit-no-kind-only-match",
  !ui.includes("r && r.kind === kind"));
check("submit-failure-kept", ui.includes("setFailedSubmit({ kind, score, seq })"));
check("submit-retry-button", ui.includes("もう一度登録する"));
check("submit-retry-no-settle",
  ui.includes("コインは増減しない")
  && (ui.match(/onReward\(/g) ?? []).length === 1);
check("submit-sending-guard", ui.includes("sendingRef.current"));
check("submit-queued-not-dropped",
  ui.includes("submitQueueRef.current.push({ kind, score, seq })")
  && ui.includes("submitQueueRef.current.shift()"));
check("submit-registering-shown", ui.includes("オンライン登録中…"));

// 精算は1回だけ: 同じセッションの終了報告を繰り返しても
// 2回目は通らない（通信失敗・再送でも所持が壊れない土台）
{
  const gate = new P.PlaySessionGate();
  const sess = { kind: "fishing" };
  check("gate-begin", gate.begin(sess) === true);
  check("gate-settle-once", gate.settle(sess) === true);
  check("gate-settle-twice-refused", gate.settle(sess) === false);
  check("gate-foreign-refused",
    gate.begin({ kind: "fishing" }) === true
    && gate.settle(sess) === false);
}

// ギャンブルは通信に依存しない（台の精算は端末内）:
// 通信失敗でも賭け開始・精算が止まらない
check("gamble-no-net-dependency", !gamble.includes("api."));

console.log(`\nround54: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
console.log("ALL PASS");
