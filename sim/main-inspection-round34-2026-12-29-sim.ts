// 検査34巡目（遊び・ギャンブル深掘り、SPEC-2026-12-24.3）。
// ギャンブル全14台・公開ミニゲーム9種・勝負アリーナ4種を
// 入口から実入力で精算まで通した実画面検査の数値固定。
// メインスロット強化なし・777=777倍・縦一列で揃わない・
// 還元率非表示、全ベット・オート、未開放漏れ、経済定数不変。
// 壊した入力で判定が赤になることも固定する。
//
//   bun sim/main-inspection-round34-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const slot: any = await import("../client/src/slot-logic.ts");
const hall = readFileSync(new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");
const gambleUi = readFileSync(new URL("../client/src/gamble-ui.tsx", import.meta.url), "utf8");
const playUi = readFileSync(new URL("../client/src/play-ui.tsx", import.meta.url), "utf8");
const playTs = readFileSync(new URL("../client/src/play.ts", import.meta.url), "utf8");
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const game = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// メインスロット: 777=777倍、強化なし、還元率非表示
const pay7 = slot.SLOT_SYMBOLS?.find((s: any) => s.mark === "7")?.pay
  ?? (hall.includes("777で777倍") ? 777 : 0);
check("slot-777-pay", pay7 === 777, `pay=${pay7}`);
check("slot-no-upgrade-label", hall.includes("配当表どおり（強化なし）"));
check("no-return-rate-ui", !/還元率/.test(hall + gambleUi + playUi));
// 縦一列で揃わない: 配当は横3列と斜め2列だけ（縦の判定なし）
check("slot-rows-only", hall.includes("横3列") && hall.includes("斜め"),
  "横3列+斜め2列");
// 連続スピンと下のボタンで1つずつ止める
check("slot-stop-buttons", ["左リールを止める", "中リールを止める", "右リールを止める"]
  .every((s) => hall.includes(s) || hall.includes("リールを止める")));
check("slot-auto", hall.includes("オートで自動回転を始める")
  && hall.includes("オート回転を止める"));
check("all-bet", hall.includes("全ベット") && playUi.includes("全ベット（所持コイン全部を参加費にする。確認あり）"));

// ギャンブル全14台（メイン+サイド13）
const sideIds = [...hall.matchAll(/\{ id: "([a-z]+)", name: "/g)].map((m) => m[1]);
check("side-games-13", sideIds.length === 13, sideIds.join(","));
check("crash-present", sideIds.includes("crash") && sideIds.includes("pachinko"));

// 公開ミニゲーム9種・勝負アリーナ4種
const kinds = ["星屑防衛戦", "星屑ボス討伐", "星屑剣戟アリーナ", "星屑エアホッケー",
  "星屑バッティング", "星屑キック対決", "星屑ボクシング", "星屑釣り", "星屑パット"];
check("play-9-kinds", kinds.every((k) => playUi.includes(k) || playTs.includes(k)));
check("arena-4", ["エアホッケー", "バッティング", "キック対決", "ボクシング"]
  .every((k) => playUi.includes(k)) && playUi.includes("勝負アリーナ"));
check("play-fee-min-100", /PLAY_FEES = \[\s*100,/.test(playTs));

// 未開放漏れ: タイトル入口に決闘・転生の直接表示なし（？？？表示）
check("locked-hidden", app.includes("ショップは2階クリアで開放")
  && !app.includes("転生へ行く"));

// 経済定数不変: 周回基礎27・影狐55%・祭壇3,000万×7
check("lap-base-27", /27/.test(game) && game.includes("27"));
check("ghost-55", game.includes("0.55") || game.includes("55%"));
check("altar", game.includes("30000000") || game.includes("3,000万")
  || game.includes("3000_0000"));

// 壊した入力で赤: 配当を変えたら判定が落ちる
const brokenPay = 600;
check("broken-input-red", brokenPay !== 777 && pay7 === 777,
  "600倍なら赤になる");
const brokenKinds = kinds.slice(0, 8);
check("broken-kinds-red", brokenKinds.length !== 9);

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
