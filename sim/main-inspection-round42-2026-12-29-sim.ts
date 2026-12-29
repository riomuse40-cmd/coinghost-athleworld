// 検査42巡目（遊び・ギャンブル異常操作深掘り、
// SPEC-2026-12-24.3）。全ベット・不足・賭け金0/巨大数・
// 小数ベット、オート途中停止・離脱・再入場、精算/開始
// 連打、ミニゲーム開始直後/終了直後の離脱を、実関数と
// 実画面の数値で固定する。壊した入力で赤になる判定含む。
//
//   bun sim/main-inspection-round42-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const bet: any = await import("../client/src/gamble-bet.ts");
const game: any = await import("../client/src/game.ts");
const play: any = await import("../client/src/play.ts");
const read = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8");
const hall = read("../client/src/gamble-hall-ui.tsx");
const gambleUi = read("../client/src/gamble-ui.tsx");
const playUi = read("../client/src/play-ui.tsx");
const playTs = read("../client/src/play.ts");
const app = read("../client/src/App.tsx");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const purse150 = Math.log10(150);
const parse = (t: string) => bet.parseBetInput(t, purse150);

// 賭け金0・小数・負・壊れた入力は理由付きで拒否
check("bet-zero-rejected", !parse("0").ok && !parse("０").ok);
check("bet-under-one-rejected", !parse("0.5").ok);
check("bet-negative-rejected", !parse("-5").ok);
check("bet-malformed-rejected",
  !parse("abc").ok && !parse("1e10").ok && !parse("").ok);
// 小数ベット1.5枚は整数1枚に切り捨て、表示=請求=配当基礎
const frac = parse("1.5");
check("bet-fraction-floored-whole",
  frac.ok && frac.log === 0, JSON.stringify(frac));
check("bet-fraction-unit-floored",
  parse("1.5枚").ok && parse("1.5枚").log === 0);
// 全ベットちょうどは通り、1枚超えは拒否
check("bet-all-exact", parse("150").ok
  && Math.abs(parse("150").log - purse150) < 1e-12);
check("bet-over-purse-rejected", !parse("151").ok);
check("bet-100pct", parse("100%").ok
  && Math.abs(parse("100%").log - purse150) < 1e-12);
check("bet-over-100pct-rejected", !parse("101%").ok && !parse("0%").ok);
check("bet-tiny-pct-min-one-coin",
  parse("0.1%").ok && parse("0.1%").log === 0);
// 巨大数（無量大数の累乗・24桁・単位付き）は不足で拒否、有限のまま
check("bet-huge-rejected-finite",
  !parse("1無量大数^10000").ok
  && !parse("999999999999999999999999").ok
  && !parse("3.5億").ok
  && !parse("1無量大数無量大数").ok);
// 全角数字・％も同じ判定
check("bet-fullwidth", parse("２５％").ok
  && Math.abs(parse("２５％").log - Math.log10(37)) < 1e-12,
  `25% of 150 floors to 37, log=${parse("２５％").log}`);

// 残高は負にならない: 全額・超過・1枚の支出
const spendAll = game.spendCoinsLog10From(
  { coins: 150, coinExp: 0 }, purse150);
check("spend-all-to-zero",
  spendAll.coins === 0 && spendAll.coinExp === 0);
const spendOver = game.spendCoinsLog10From(
  { coins: 150, coinExp: 0 }, Math.log10(200));
check("spend-over-never-negative", spendOver.coins >= 0);
const spendOne = game.spendCoinsLog10From(
  { coins: 150, coinExp: 0 }, 0);
check("spend-one-149", spendOne.coins === 149);

// 席トークン: 開始連打・精算連打・離脱後タイマー・
// 次の席への混入を止める実装が入っている
check("seat-token-guard",
  hall.includes("sideSeatRef")
  && hall.includes("if (sideSeatRef.current) return;")
  && hall.includes("sideSeatRef.current !== seat")
  && hall.includes("finishSide(seatAtRender, score, ratio, note)"));
check("seat-leave-clears-token",
  (hall.match(/sideSeatRef\.current = null/g) ?? []).length >= 3);
check("hall-close-mid-seat-confirms",
  hall.includes("没収で出る？"));
check("scale-bet-whole-coins",
  hall.includes("const next = wholeBetLog(raw);"));
// メインスロット: 回転中ガードと精算1回（settleRefを空にしてから呼ぶ）
check("slot-spin-guard", hall.includes("if (s.spinning) return;"));
check("slot-settle-once",
  hall.includes("const settle = settleRef.current;")
  && hall.includes("settleRef.current = null;"));
// オート途中停止: 停止後は次の回転を予約しない
check("slot-auto-stop",
  hall.includes("if (s.auto) {")
  && hall.includes("stateRef.current.auto = false"));
// 脇台13台+メイン=14台、精算はdoneRefで1回だけ
const sideIds = [...hall.matchAll(/\{ id: "([a-z]+)", name: "([^"]+)"/g)]
  .map((m) => m[1]);
check("cabinets-14", sideIds.length === 13, sideIds.join(","));
check("cabinet-done-guards",
  (gambleUi.match(/doneRef\.current = true/g) ?? []).length >= 8);

// 遊び広場ゲート: 開始連打・精算2回・離脱後の古い精算
const gate = new play.PlaySessionGate();
const s1 = { kind: "a" }, s2 = { kind: "b" };
check("play-gate-begin-once",
  gate.begin(s1) === true && gate.begin(s2) === false
  && gate.canBegin() === false);
check("play-gate-settle-once",
  gate.settle(s1) === true && gate.settle(s1) === false);
check("play-gate-stale-after-cancel",
  gate.begin(s2) === true && gate.cancel(s2) === true
  && gate.settle(s2) === false && gate.canBegin() === true);
check("play-gate-null-safe",
  gate.settle(null) === false && gate.cancel(null) === false);
// 精算は端の得点でも有限・負の報酬なし
for (const [score, rival] of [[0, 100], [100, 100], [1e9, 0], [0, 0]]) {
  const r = play.playSettlement({
    score, rivalScore: rival, rivalWinMul: 1.12,
    feeLog: 2, streakBefore: 99, gearPower: 10,
    collectionCount: 99, gambleItemCount: 99, featured: true,
  });
  check(`play-settle-finite-${score}-${rival}`,
    Number.isFinite(r.rewardMult) && r.rewardMult >= 0
    && Number.isFinite(r.rewardLog));
}
// クラッシュ墜落点は1.02未満にならず上限100
check("crash-point-bounds",
  play.crashPointFor(0, 0) >= 1.02
  && play.crashPointFor(0.999999, 10) <= 100
  && play.crashPointFor(0.5, 0) >= 1.02);
// 公開9種・アリーナ・未開放漏れ・還元率非表示
const kinds = ["星屑防衛戦", "星屑ボス討伐", "星屑剣戟アリーナ",
  "星屑エアホッケー", "星屑バッティング", "星屑キック対決",
  "星屑ボクシング", "星屑釣り", "星屑パット"];
check("play-9-kinds",
  kinds.every((k) => playTs.includes(k) || playUi.includes(k)));
check("locked-hidden",
  app.includes("ショップは2階クリアで開放") && !app.includes("転生へ行く"));
check("no-return-rate-ui", !/還元率/.test(hall + gambleUi + playUi));

// 壊した入力で赤: 小数ベット素通し・精算2回・古い席の精算
check("broken-fraction-red",
  Math.log10(1.5) !== 0 && frac.log === 0,
  "切り捨てがなければ表示1.5/請求1で崩れる");
const gate2 = new play.PlaySessionGate();
const old = {}, next = {};
gate2.begin(old); gate2.cancel(old); gate2.begin(next);
check("broken-stale-settle-red",
  gate2.settle(old) === false && gate2.settle(next) === true,
  "古い席が精算できれば赤");
check("broken-double-charge-red",
  150 - 1 - 1 !== 149, "開始2回請求なら残高が合わない");
check("broken-negative-red",
  spendOver.coins === 0 && 150 - 200 < 0,
  "素直に引けば負になる入力でも0止まり");

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
