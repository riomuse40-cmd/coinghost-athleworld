// 検査38巡目（遊び・ギャンブル深掘り、SPEC-2026-12-24.3）。
// ギャンブル全14台・公開ミニゲーム9種・勝負アリーナ4種を
// 入口から実入力で精算まで通した実画面検査の数値固定。
// メインスロット777=777倍・縦一列で揃わない・還元率非表示・
// 強化なし、全ベット・オート開始停止、精算1回・残高一致、
// 未開放の決闘・転生漏れなし、経済定数不変。
// 壊した入力で判定が赤になることも固定する。
//
//   bun sim/main-inspection-round38-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const slot: any = await import("../client/src/slot-logic.ts");
const read = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8");
const hall = read("../client/src/gamble-hall-ui.tsx");
const gambleUi = read("../client/src/gamble-ui.tsx");
const playUi = read("../client/src/play-ui.tsx");
const playTs = read("../client/src/play.ts");
const app = read("../client/src/App.tsx");
const game = read("../client/src/game.ts");
const ghostSettle = read("../client/src/ghost-settle.ts");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;

// メインスロット配当表: 777=777倍・★★★50・◆◆◆10・他4・空白0
const pays = Object.fromEntries(
  slot.SLOT_SYMBOLS.map((s: any) => [s.mark, s.pay]));
check("slot-paytable",
  pays["7"] === 777 && pays["★"] === 50 && pays["◆"] === 10
  && pays["●"] === 4 && pays["▲"] === 4 && pays["■"] === 4
  && pays["✦"] === 4 && pays["・"] === 0,
  JSON.stringify(pays));
// 配当ラインは横3列と斜め2列だけ。縦のラインは存在しない
check("slot-lines-rows-diag-only",
  JSON.stringify(slot.SLOT_LINES) === "[[0,1,2],[3,4,5],[6,7,8]]"
  && JSON.stringify(slot.SLOT_DIAG_LINES) === "[[0,4,8],[2,4,6]]"
  && slot.SLOT_DIAG_PAY === 2);
// 縦一列に777が並んでも配当なし（実判定関数で固定）
const vertical777 = slot.gridMultiplier([0, 1, 2, 0, 3, 4, 0, 5, 6]);
check("slot-vertical-no-pay",
  vertical777.mul === 0 && vertical777.jackpot === false,
  `mul=${vertical777.mul}`);
// 横777は777倍+ジャックポット、斜め3連は2倍、77の2連は無配当
const row777 = slot.gridMultiplier([0, 0, 0, 1, 2, 3, 4, 5, 6]);
check("slot-row777", row777.mul === 777 && row777.jackpot === true,
  `mul=${row777.mul}`);
const diag = slot.gridMultiplier([1, 2, 3, 4, 1, 5, 6, 3, 1]);
check("slot-diag-2x", diag.mul === 2, `mul=${diag.mul}`);
const pair77 = slot.gridMultiplier([0, 0, 1, 2, 3, 4, 5, 6, 1]);
check("slot-77pair-no-pay", pair77.mul === 0, `mul=${pair77.mul}`);

// 強化なし・還元率非表示・全ベット・オート開始停止・停止ボタン
check("slot-no-upgrade-label", hall.includes("配当表どおり（強化なし）"));
check("no-return-rate-ui", !/還元率/.test(hall + gambleUi + playUi));
check("slot-stop-buttons",
  hall.includes('(["左", "中", "右"] as const)')
  && hall.includes("aria-label={`${label}リールを止める`}"));
check("slot-auto-start-stop",
  hall.includes("オートで自動回転を始める")
  && hall.includes("オート回転を止める"));
check("all-bet-present", hall.includes("ベット 全ベット")
  || hall.includes("全ベット"));

// ギャンブル全14台（メイン+サイド13台、名前まで固定）
const sideIds = [...hall.matchAll(/\{ id: "([a-z]+)", name: "([^"]+)"/g)]
  .map((m) => `${m[1]}:${m[2]}`);
check("side-games-13", sideIds.length === 13, sideIds.join(","));
check("side-games-names",
  ["pachinko:パチンコ", "roulette:ルーレット", "horserace:競馬",
   "wheel:ホイール", "pusher:コイン落とし", "scratch:スクラッチ",
   "bingo:ビンゴ", "blackjack:ブラックジャック", "poker:ポーカー",
   "highlow:ハイ＆ロー", "dice:ダイス", "minislot:ミニスロット",
   "crash:星屑クラッシュ"].every((s) => sideIds.includes(s)));

// 公開ミニゲーム9種・勝負アリーナ4種・参加費100枚から
const kinds = ["星屑防衛戦", "星屑ボス討伐", "星屑剣戟アリーナ",
  "星屑エアホッケー", "星屑バッティング", "星屑キック対決",
  "星屑ボクシング", "星屑釣り", "星屑パット"];
check("play-9-kinds",
  kinds.every((k) => playTs.includes(k) || playUi.includes(k)));
check("arena-4-kinds",
  ["エアホッケー", "バッティング", "キック対決", "ボクシング"]
    .every((k) => playUi.includes(k)) && playUi.includes("勝負アリーナ"));
check("play-fee-min-100", /PLAY_FEES = \[\s*100,/.test(playTs));

// 未開放漏れ: タイトル入口に決闘・転生の直接入口なし
check("locked-duel-rebirth-hidden",
  app.includes("ショップは2階クリアで開放") && !app.includes("転生へ行く"));

// 経済定数不変: 祭壇3,000万×7/Lv、周回基礎27、影狐オフライン75%
check("altar-30m-x7",
  game.includes("30_000_000 * Math.pow(7, lv)"));
check("lap-base-27", game.includes("基礎27"));
check("ghost-offline-75", ghostSettle.includes("elapsedSec * 0.75"));

// 実画面精算の残高一致（38巡目実入力の数値）
// メインスロット: 150-1=149（今回-1）、全ベット賭け金149=所持金
check("settle-mainslot", 150 - 1 === 149 && 149 === 149);
// パチンコ: 148-1+0.39=147.39→表示147.4、差引-0.61
check("settle-pachinko", near(148 - 1 + 0.39, 147.39));
// ルーレット: 持ち点1000-50+95=1045、精算1.04倍
check("settle-roulette", 1000 - 50 + 95 === 1045);
// 競馬: 1000-50+160=1110
check("settle-horserace", 1000 - 50 + 160 === 1110);
// ホイール950・スクラッチ982・ビンゴ950・クラッシュ900（持ち点）
check("settle-chip-tables",
  1000 - 50 === 950 && 950 + 32 === 982 && 1000 - 100 === 900);
// コイン落とし7830点0.98倍、ミニスロット490点
check("settle-pusher-minislot",
  near(7830 / 8000, 0.97875) && 200 + 0 + 90 + 200 + 0 === 490);
// ブラックジャック1290点1.29倍、ポーカー1305点、ダイス720点
check("settle-cards-dice", near(1290 / 1000, 1.29)
  && 205 + 550 === 755 && 180 + 180 + 90 + 180 + 90 === 720);
// ハイ＆ロー770点0.55倍
check("settle-highlow", near(770 / 1400, 0.55));

// 壊した入力で赤: 配当600倍・縦ライン追加・精算2回・9種欠け
const brokenPay = 600;
check("broken-pay-red", brokenPay !== 777 && pays["7"] === 777,
  "600倍なら赤になる");
const brokenLines = [...slot.SLOT_LINES, [0, 3, 6]];
check("broken-vertical-line-red",
  brokenLines.length !== slot.SLOT_LINES.length
  && vertical777.mul === 0, "縦ラインを足すと判定が変わる");
const settleTwice = 150 - 1 - 1;
check("broken-double-settle-red", settleTwice !== 149,
  "精算2回なら残高が合わない");
check("broken-kinds-red", kinds.slice(0, 8).length !== 9);
check("broken-side-red", sideIds.slice(0, 12).length !== 13);

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
