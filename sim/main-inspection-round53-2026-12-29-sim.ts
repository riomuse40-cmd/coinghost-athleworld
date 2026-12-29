// 検査53巡目（カート通信失敗・復帰深掘り、SPEC-2026-12-24.3）。
//   bun sim/main-inspection-round53-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const R: any = await import("../client/src/race.ts");
const ui = readFileSync(
  new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// 通信の時間切れ: 速い応答はそのまま、固まった応答は
// 理由つきで失敗になり、画面が「読み込み中…」で止まらない
{
  const t = R.netTimeout;
  check("net-timeout-exists", typeof t === "function");
  if (typeof t === "function") {
    check("net-timeout-fast", (await t(Promise.resolve(42), 1000)) === 42);
    let hung = "";
    try { await t(new Promise(() => {}), 60); } catch (e: any) { hung = String(e?.message ?? e); }
    check("net-timeout-hung-rejects", hung.includes("timeout"), hung);
    let broke = "";
    try { await t(Promise.reject(new Error("net down")), 1000); } catch (e: any) { broke = String(e?.message ?? e); }
    check("net-timeout-error-passes", broke === "net down", broke);
    // 壊れた制限時間でも速い応答は通る（NaNで即死しない）
    check("net-timeout-nan-ms", (await t(Promise.resolve("ok"), NaN)) === "ok");
    check("net-timeout-negative-ms", (await t(Promise.resolve("ok"), -5)) === "ok");
    // 失敗を繰り返しても固まらず、次で成功できる（再試行の土台）
    let attempts = 0;
    const flaky = () => ++attempts <= 5
      ? t(new Promise(() => {}), 30)
      : t(Promise.resolve("registered"), 1000);
    let last = "";
    for (let i = 0; i < 6; i++) {
      try { last = await flaky(); } catch { last = "failed"; }
    }
    check("net-retry-after-5-failures", last === "registered" && attempts === 6,
      `attempts=${attempts} last=${last}`);
  }
}

// ランキング: 取得結果はコース名つきで保持し、表示は
// 今のコースと一致するときだけ（古いコースの順位を
// 新しいコース名の下に出さない）
check("ranking-tagged-track",
  /setRanking\(\{[^}]*trackId: pr\.raceTrack/s.test(ui));
check("ranking-display-track-guard",
  ui.includes("ranking.trackId === props.raceTrack"));
check("ranking-fetch-timeout",
  /netTimeout\(\s*api\.getRaceRanking/.test(ui));

// ゴースト取得失敗と「まだいない」を区別し、理由を出す
check("ghost-failure-distinguished", ui.includes("failed: true"));
check("ghost-failure-notice", ui.includes("ゴーストを取得できなかった（通信）"));

// 記録送信: 時間切れ・失敗でも再送でき、再送で報酬を
// 二重に払わない。古い送信応答は今の結果を上書きしない
check("submit-timeout", /netTimeout\(\s*api\.submitRaceTime/.test(ui));
check("submit-pending-kept", ui.includes("pendingSubmit"));
check("submit-retry-button", ui.includes("オンライン登録をもう一度試す"));
check("submit-stale-guard-by-id", ui.includes("r.submitId === entry.id"));
check("submit-no-time-equality-guard", !ui.includes("r.time === finishTime"));
check("reward-paid-once-claimed", ui.includes("claimedRef.current = true"));
check("reward-call-sites-two",
  (ui.match(/pr\.onReward\(/g) ?? []).length === 2,
  `sites=${(ui.match(/pr\.onReward\(/g) ?? []).length}`);

// 送信に失敗しても端末の記録は壊れない: ベスト更新は
// 速い完走だけ、遅い完走・DNFでは前の記録が残る
{
  const prev = { time: 100, bestLap: 32, lapTimes: [33, 33, 34],
    samples: [[0, 0, 0, 0]], skin: "akagitsune", kart: "standard",
    name: "じぶん", at: 1 };
  const slower = R.taBestUpdate(prev, { time: 110, bestLap: 35,
    lapTimes: [36, 36, 38], samples: [[0, 0, 0, 0]],
    skin: "akagitsune", kart: "standard", name: "じぶん", at: 2, dnf: false });
  check("record-kept-on-slower", slower.isBest === false && slower.best.time === 100);
  const dnf = R.taBestUpdate(prev, { time: 90, bestLap: 29,
    lapTimes: [30, 30, 30], samples: [[0, 0, 0, 0]],
    skin: "akagitsune", kart: "standard", name: "じぶん", at: 3, dnf: true });
  check("record-kept-on-dnf", dnf.isBest === false && dnf.best.time === 100);
  const faster = R.taBestUpdate(prev, { time: 95, bestLap: 31,
    lapTimes: [32, 31, 32], samples: [[0, 0, 0, 0]],
    skin: "akagitsune", kart: "standard", name: "じぶん", at: 4, dnf: false });
  check("record-updated-on-faster", faster.isBest === true && faster.best.time === 95);
}

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
if (fail > 0) process.exit(1);
