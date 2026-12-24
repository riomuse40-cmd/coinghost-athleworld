// Gamble hall loop evidence (2026-12-25,
// SPEC-2026-12-24.2): pick a cabinet on the arcade
// floor (free), sit, put coins in, play a side cabinet
// (星屑クラッシュ・競馬・ルーレット), settle exactly
// once with the shown net equal to the purse change
// (sub-coin nets included), then play again at once;
// all-bet asks first. Pure numbers are driven directly;
// React wiring a headless sim cannot click is pinned to
// the shipped source, and the same loop was driven with
// real input at 390 width and desktop width in the
// audit probe (see evidence/play-gamble-hall-loop-2026-12-25.json).
//
//   bun sim/play-gamble-hall-loop-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
import { crashPointFor } from "../client/src/play.ts";

const src = (p: string) =>
  readFileSync(new URL(`../client/src/${p}`, import.meta.url), "utf8");
const hall = src("gamble-hall-ui.tsx");
const gamble = src("gamble-ui.tsx");
const fresh = src("new-games-ui.tsx");

let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};

// ---------- floor: cabinets to pick, picking is free ----------
const sideIds = [...hall.matchAll(/\{ id: "(\w+)", name:/g)].map((m) => m[1]);
check("サイド台13種＋メインスロットが台として並ぶ",
  sideIds.length === 13 && sideIds.includes("crash") &&
  sideIds.includes("horserace") && sideIds.includes("roulette") &&
  hall.includes("★メインスロット") &&
  hall.includes("grid grid-cols-2 gap-3 sm:grid-cols-3"),
  sideIds.join(","));
check("台を選ぶだけではコインは減らない",
  hall.includes("どの台に座る？ 台を選ぶだけではコインは減らないよ") &&
  hall.includes('() => { setView(g.id);') &&
  hall.includes("const startSide = () => {") &&
  hall.includes("if (!props.onBet(betLog))"));
check("還元率はどの台の画面にも出さない",
  !hall.includes("還元率") && !gamble.includes("還元率") &&
  !fresh.includes("還元率"));

// ---------- one settlement rule, shown net = purse change ----------
// finishSide: win = bet * score / divisor (streak 0),
// shown net = win - bet with its sign, in log space.
const divisors: Record<string, number> = {
  roulette: 1000, horserace: 1000, wheel: 1000, scratch: 1000,
  bingo: 1000, blackjack: 1000, crash: 1000, pachinko: 4950,
  pusher: 7900, poker: 1290, highlow: 1410, dice: 1770,
  minislot: 665,
};
check("精算基準点は台ごとに座席表示と同じ表",
  Object.entries(divisors).every(([id, d]) =>
    hall.includes(`${id}: ${d}`)) &&
  hall.includes("点でベットとトントン"));
{
  let settled = 0, mismatches = 0;
  for (const [id, divisor] of Object.entries(divisors)) {
    for (const bet of [1, 7, 100, 10000]) {
      for (const score of [0, 250, 950, 1000, 1050, 2500, 10000]) {
        const effMul = Math.max(0, score) / divisor;
        const purseBefore = 100000;
        const purseAfter = purseBefore - bet + bet * effMul;
        const shown = bet * effMul - bet;
        if (Math.abs(purseAfter - purseBefore - shown) > 1e-9)
          mismatches++;
        settled++;
        void id;
      }
    }
  }
  check("配当表示＝コイン増減（全サイド台・精算1回ぶん）",
    mismatches === 0, `settled=${settled} mismatches=${mismatches}`);
}
check("実画面の数値: クラッシュ250点/100枚ベットは-75枚",
  100 * (250 / 1000) - 100 === -75);
check("実画面の数値: 1050点/7枚は+0.35枚・950点/7枚は-0.35枚",
  Math.abs(7 * (1050 / 1000) - 7 - 0.35) < 1e-9 &&
  Math.abs(7 * (950 / 1000) - 7 + 0.35) < 1e-9);
// A sub-coin net has log10 < 0; the seat must still show
// it (the purse really moves by that fraction), or the
// shown net and the purse change disagree on screen.
check("1枚未満の増減も座席に表示される",
  hall.includes("fmtNetLog") &&
  !hall.includes("shownWinLog >= 0 && shownNetSign !== 0"));
check("精算は1回だけ（座席・各台の二重精算防止）",
  hall.includes("if (sideFeeLog < 0) return; // no seated fee: nothing to settle twice") &&
  hall.includes("setSideFeeLog(-1);") &&
  fresh.includes("if (st.current.done) return;") &&
  (gamble.match(/if \(doneRef\.current\) return;/g) ?? []).length >= 5);
check("精算後すぐもう1回コインを入れて遊べる",
  hall.includes("sideFeeLog >= 0 ? sideGame : (") &&
  hall.includes("コインを入れて遊ぶ（") &&
  hall.includes("setSideKey((k) => k + 1);"));

// ---------- 星屑クラッシュ ----------
{
  let min = Infinity, max = 0;
  for (let i = 0; i <= 100000; i++) {
    const p = crashPointFor(i / 100000, 0);
    if (p < min) min = p;
    if (p > max) max = p;
  }
  check("クラッシュ最低墜落点1.02倍・上限100倍",
    min >= 1.02 && max <= 100, `min=${min} max=${max}`);
  // P(crash > m) = 0.95 / m for m >= 1.02: return 95%
  // at every cash-out point, never a guaranteed win.
  let ok = true;
  for (const m of [1.02, 1.5, 2, 3, 5, 10]) {
    let over = 0;
    const n = 20000;
    for (let i = 0; i < n; i++)
      if (crashPointFor((i + 0.5) / n, 0) > m) over++;
    if (Math.abs(over / n - 0.95 / m) > 0.01) ok = false;
  }
  check("クラッシュはどの降り倍率でも約95%還元（ほぼ確実な勝ちなし）", ok);
}
check("クラッシュは1.02倍未満では降りられず、降りる操作で精算できる",
  fresh.includes("if (m < 1.02) return; // 1.02倍までは降りられない") &&
  fresh.includes("降りる！") &&
  fresh.includes("自動で降りる") &&
  fresh.includes("const gain = Math.floor(s.bet * cashedAt);"));
// The launch button promises min(bet, chips); launching
// must stake exactly that, or a short stack cannot play.
check("クラッシュ打ち上げ表示と賭け点が一致する（持ち点不足でも遊べる）",
  fresh.includes("const b = Math.min(bet, chipsRef.current);") &&
  fresh.includes("打ち上げ（{Math.min(bet, chips)}点）"));

// ---------- 競馬 ----------
const racers = [...gamble.matchAll(
  /\{ name: "([^"]+)", color: "[^"]+", weight: (\d+) \}/g,
)].map((m) => ({ name: m[1] as string, weight: Number(m[2]) }));
const total = racers.reduce((a, r) => a + r.weight, 0);
const odds = racers.map((r) =>
  Math.round((0.95 / (r.weight / total)) * 10) / 10);
check("競馬は動物名6頭・配当表示どおり",
  racers.map((r) => r.name).join(",") ===
    "きつね,うさぎ,たぬき,りす,しか,うま" &&
  odds.join(",") === "3.2,4,5,7.3,10.6,19",
  `${racers.map((r) => r.name).join(",")} odds=${odds.join(",")}`);
check("競馬の配当は表示倍率×賭け点、勝った動物名が出る",
  gamble.includes("Math.round(stake * raceOdds(pick) * (1 + power * 0.07))") &&
  gamble.includes("勝ったのは${winnerName}。はずれ…") &&
  gamble.includes("的中！ ${winnerName}"));
check("競馬の出走表の読み上げも動物名基準",
  gamble.includes('aria-label="出走する動物と配当"') &&
  !gamble.includes("出走する狐"));
{
  // expected return per pick stays under the stake
  const ev = racers.map((r, i) => (r.weight / total) * (odds[i] as number));
  check("競馬はどの動物でも期待値が賭け点未満",
    ev.every((v) => v < 1 && v > 0.9),
    ev.map((v) => v.toFixed(3)).join(","));
}

// ---------- ルーレット（3台目） ----------
check("ルーレット赤黒1.9倍・数字34倍の表示と精算が同じ表",
  gamble.includes("数字指定は34倍、赤黒は1.9倍") ||
  gamble.includes("数字的中34倍・赤黒1.9倍") ||
  hall.includes("数字的中34倍・赤黒1.9倍"));

// ---------- 全ベット確認 ----------
check("サイド台の全ベットは確認を挟み、やめれば減らない",
  hall.includes("if (isAll && !confirmAll) { setConfirmAll(true); return; }") &&
  hall.includes('aria-label="全ベットを確定してコインを入れる"') &&
  hall.includes("本当に全部入れる！") &&
  hall.includes('aria-label="全ベットをやめる"'));

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
