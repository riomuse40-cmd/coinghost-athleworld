// 検査71巡目（遊び・ギャンブル長時間放置・タイマー深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round71-2026-12-29-sim.ts
// 失点: 非表示イベントの来ない長い空白（スリープ復帰）で、
// 壁時計期限型の台が復帰コマに一気に終わっていた。
// クラッシュは自動で降りる設定を飛び越えて墜落し、期限型
// ミニゲーム（星たたき・ブロック崩し・宝石そろえ・
// シューティング・計算バトル・リズム・エアホッケー）は
// 参加費を払ったまま即終了した。dt上限型の台は空白中
// 止まるので、期限型も空白ぶん時計をずらして揃える。
// 10秒以下の空白は従来どおり実時間が進む（70巡目と同じ）。
import { longGapShiftMs } from "../client/src/mini-stage";
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const H = 3600_000;

// ---------- 空白判定の境界 ----------
check("gap-frame", longGapShiftMs(1000, 1016) === 0);
check("gap-jank-4s", longGapShiftMs(1000, 5000) === 0);
check("gap-10s-exact", longGapShiftMs(1000, 11000) === 0);
check("gap-10s-over", longGapShiftMs(1000, 11001) === 10001);
check("gap-1h", longGapShiftMs(1000, 1000 + H) === H);
check("gap-8h", longGapShiftMs(1000, 1000 + 8 * H) === 8 * H);
check("gap-negative", longGapShiftMs(5000, 1000) === 0);
check("gap-nan-now", longGapShiftMs(1000, NaN) === 0);
check("gap-nan-last", longGapShiftMs(NaN, 1000 + H) === 0);
check("gap-inf", longGapShiftMs(1000, Infinity) === 0);
check("gap-unset", longGapShiftMs(0, 1000 + H) === 0);

// ---------- クラッシュ: 空白で自動降りを飛び越えない ----------
// 飛行2秒（1.49倍）で1時間空白。修正前は復帰コマの倍率が
// exp(3602*0.2) で墜落判定が先に走り、1.5倍の自動降りは
// 無効だった。修正後は空白ぶん t0 がずれ、飛行は2秒のまま。
{
  const t0 = 100_000, lastTick = t0 + 2000, wake = lastTick + H;
  const crashAt = 2.41, autoAt = 1.5;
  const mBefore = Math.exp(((wake - t0) / 1000) * 0.2);
  check("crash-old-jumps-past-auto",
    mBefore >= crashAt && crashAt > autoAt, `m=${mBefore.toExponential(1)}`);
  const t0s = t0 + longGapShiftMs(lastTick, wake);
  const mAfter = Math.exp(((wake - t0s) / 1000) * 0.2);
  check("crash-gap-keeps-flight",
    Math.abs(mAfter - Math.exp(0.4)) < 1e-9 && mAfter < autoAt,
    `m=${mAfter.toFixed(3)}`);
  // 復帰後に通常どおり進めば自動降りが墜落より先に効く
  const tAuto = Math.log(autoAt) / 0.2;
  check("crash-auto-still-first", tAuto < Math.log(crashAt) / 0.2);
  // 短い空白（5秒）は実時間が進み、その間に墜落し得る
  const wake5 = lastTick + 5000;
  const m5 = Math.exp(((wake5 - (t0 + longGapShiftMs(lastTick, wake5))) / 1000) * 0.2);
  check("crash-short-gap-real-time", m5 >= crashAt, `m=${m5.toFixed(2)}`);
}

// ---------- 期限型ミニゲーム: 空白で即終了しない ----------
for (const [name, durSec, playedSec] of [
  ["whack", 25, 10], ["breakout", 60, 30], ["match3", 45, 20],
  ["shooting", 45, 44], ["hockey", 76.4, 70],
] as const) {
  const start = 500_000;
  const end = start + durSec * 1000;
  const lastTick = start + playedSec * 1000;
  const wake = lastTick + H;
  const leftOld = Math.max(0, (end - wake) / 1000);
  const leftNew = Math.max(0,
    (end + longGapShiftMs(lastTick, wake) - wake) / 1000);
  check(`${name}-old-finishes-on-wake`, leftOld === 0);
  check(`${name}-gap-keeps-left`,
    Math.abs(leftNew - (durSec - playedSec)) < 1e-9,
    `left=${leftNew}`);
  // 復帰後も残り時間で一度だけ終わる（期限は有限・単調）
  const endNew = end + longGapShiftMs(lastTick, wake);
  check(`${name}-deadline-finite`, Number.isFinite(endNew) && endNew > wake);
}
// 計算バトル: 出題直後の空白で時間切れにならない
{
  const perQ = 12, qStart = 700_000, lastTick = qStart + 3000;
  const wake = lastTick + H;
  const left = perQ - (wake - (qStart + longGapShiftMs(lastTick, wake))) / 1000;
  check("math-gap-keeps-question", Math.abs(left - 9) < 1e-9, `left=${left}`);
}
// リズム: 空白で残りノーツ全ミスにならない
{
  const start = 900_000, lastTick = start + 5000, wake = lastTick + H;
  const t = (wake - (start + longGapShiftMs(lastTick, wake))) / 1000;
  check("rhythm-gap-keeps-chart", Math.abs(t - 5) < 1e-9, `t=${t}`);
}

// ---------- 既存機構の固定（配線） ----------
const read = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const crash = read("new-games-ui.tsx");
const more = read("more-games-ui.tsx");
const extra = read("extra-games-ui.tsx");
const versus = read("versus-games-ui.tsx");
const hall = read("gamble-hall-ui.tsx");
const gamble = read("gamble-ui.tsx");
check("wire-crash-tick", crash.includes("s.t0 += longGapShiftMs(s.lastTick, nowMs)"));
check("wire-crash-cashout",
  (crash.match(/longGapShiftMs\(s\.lastTick, nowMs\)/g) ?? []).length >= 2);
check("wire-whack", more.includes("for (const tg of s.targets) tg.until += shift"));
check("wire-rhythm", more.includes("startRef.current += longGapShiftMs(lastTick, nowMs)"));
check("wire-extra-deadlines",
  (extra.match(/s\.end \+= longGapShiftMs/g) ?? []).length === 3);
check("wire-math", extra.includes("s.qStart += longGapShiftMs(lastTick, nowMs)"));
check("wire-hockey", versus.includes("s.end += shift") &&
  versus.includes("s.startAt += shift"));
check("wire-hockey-wake-frame",
  versus.includes("dtRaw = Math.min(dtRaw, 1 / 60)"));
// メインスロット: 回転タイマーは空白後に一度だけ精算し、
// 保留記録のID照合で二重払いしない（67巡目の機構）
check("slot-settle-once",
  hall.includes("loadPendingSlotSpin()?.id !== spinId") &&
  hall.includes("savePendingSlotSpin(null)"));
// オートは非表示で止まり、空白明けに連射しない
// （次の回転は精算後の単発タイマーだけ）
check("slot-auto-single-timer",
  hall.includes("window.setTimeout(() => { if (s.auto) spinRef.current(); }, pause)"));
// 脇台の回転系はティック数で進み、空白後に一度だけ精算
check("side-tick-settle",
  gamble.includes("if (ticks < 14) return;") &&
  gamble.includes("if (ticks < 11) return;"));
// パチンコ等dt上限型は空白で1コマ分しか進まない
check("dt-clamped-tables",
  (gamble.match(/Math\.min\(0\.033/g) ?? []).length >= 2);
// 端末時計の変更は performance.now 型の期限に影響しない。
// Date.now は回転IDだけ（保留照合用）で期限判定に使わない
check("wall-clock-not-deadline",
  !/Date\.now\(\)[^)]*[<>]/.test(hall) &&
  hall.includes("const spinId = Date.now()"));

console.log(`\nround71: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
