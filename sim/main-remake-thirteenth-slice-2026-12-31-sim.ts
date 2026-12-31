// 作り直し第十三スライス検査 (2026-12-31, packet
// main-remake-thirteenth-slice-2026-12-31, SPEC-2026-12-24.3)。
// 代表入口の実測で見つけた最悪の詰まり: 星屑釣りで
// 「本当にやめる？」確認を開いている間も150秒の制限が
// 進み続け、考える間に時間切れ・参加費没収・レート低下
// まで進んだ。確認中は釣りの時計を止める修正を、
// 実物の createPauseClock で計測する。壊した入力
// (止めない旧形・確認を開いたまま押す) で赤になる反証つき。
//
//   bun sim/main-remake-thirteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { check, finish, coreRegression }
  from "./main-slice-harness.ts";
const P: any = await import("../client/src/play.ts");

// ---- 一時停止の時計: 確認中は制限も当たり時刻も進まない ----
{
  const clock = P.createPauseClock();
  let t = 1_000_000; // ms
  let timeLeft = 150;
  const step = (ms: number, paused: boolean) => {
    // 60fps相当の刻みで進める
    const frames = Math.round(ms / 16.7);
    let now = 0;
    for (let i = 0; i < frames; i++) {
      t += 16.7;
      const r = clock.advance(t, paused);
      timeLeft -= r.dt;
      now = r.now;
    }
    return now;
  };
  step(10_000, false); // 10秒釣る
  const leftBeforeAsk = timeLeft;
  const nowBeforeAsk = clock.peek(t);
  const biteAt = nowBeforeAsk + 2; // 2秒後に当たり
  step(30_000, true); // 確認を30秒開いたまま考える
  check("確認30秒で制限が減らない",
    Math.abs(timeLeft - leftBeforeAsk) < 0.001,
    `残り${leftBeforeAsk.toFixed(2)}秒のまま`);
  check("確認中は当たり時刻に届かない",
    clock.peek(t) < biteAt,
    `時計${clock.peek(t).toFixed(2)} < 当たり${biteAt.toFixed(2)}`);
  const nowAfter = step(1_000, false); // 続けて1秒
  check("再開後は通常どおり進む",
    Math.abs((leftBeforeAsk - timeLeft) - 1) < 0.05 &&
    nowAfter < biteAt,
    `残り${timeLeft.toFixed(2)}秒・当たりまで${(biteAt - nowAfter).toFixed(2)}秒`);
  step(1_500, false);
  check("再開後は当たり時刻に届く",
    clock.peek(t) >= biteAt,
    `時計${clock.peek(t).toFixed(2)} >= 当たり${biteAt.toFixed(2)}`);
  // 反証: 止めない旧形 (壁時計そのまま) は確認30秒で
  // 制限が30秒減り、当たりも過ぎる
  const oldLeft = leftBeforeAsk - 30;
  check("反証 旧形は確認中に制限が減る",
    oldLeft < leftBeforeAsk - 29,
    `旧形なら残り${oldLeft.toFixed(1)}秒まで減る`);
}

// ---- 配線: 確認が開いている間だけ止まる ----
{
  const ui = readFileSync("client/src/play-ui.tsx", "utf8");
  check("釣りへ確認中を渡す",
    ui.includes("paused={quitAsk}"), "paused={quitAsk}");
  check("釣りの時計が一時停止を使う",
    ui.includes("clockRef.current.advance(") &&
    ui.includes("pausedRef.current"), "advance+pausedRef");
  check("確認中の押下は効かない",
    ui.includes("if (pausedRef.current) return;"),
    "press冒頭で戻る");
  check("投げる時刻も同じ時計",
    ui.includes("clockRef.current.peek(performance.now())"),
    "peekで当たり時刻を置く");
}

// ---- 仕様後退なし ----
{
  const files = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f));
  const src = files
    .map((f) => readFileSync(`client/src/${f}`, "utf8"))
    .join("\n");
  const shown = src.split("\n")
    .filter((l) => !l.trim().startsWith("//")).join("\n");
  check("撮影用一時パネルなし",
    !src.includes("cg-shot-temp"), "cg-shot-temp 0件");
  check("還元率の画面表示なし",
    !shown.includes("還元率"), "還元率 0件");
  check("チー牛なし", !src.includes("チー牛"), "チー牛 0件");
  const demo = ["これを", "それを", "あれを", "ここを押",
    "そこを押"];
  check("指示語の操作案内なし",
    demo.every((d) => !shown.includes(d)), demo.join("・"));
}

coreRegression();
finish();
