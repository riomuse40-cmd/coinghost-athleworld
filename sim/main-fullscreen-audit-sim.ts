// 全画面実入力検査 (2026-12-23): 実画面で見つけたバグの回帰sim。
// 重複パネル / ロッカー表示中のEscape / エモート購入不可 /
// 小数コイン / 未開放の転生・決闘の漏れ / HUD被り / 機能照合。
import { readFileSync } from "node:fs";
import { check, finish, makeGame } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const play = readFileSync("client/src/play-ui.tsx", "utf8");
const race = readFileSync("client/src/race-ui.tsx", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const count = (s: string, sub: string) => s.split(sub).length - 1;

// 設定・地図パネルは1つだけ（重複描画で二重に重なっていた）
check("設定パネルは1つだけ", count(app, "{settings && (") === 1,
  `count=${count(app, "{settings && (")}`);
check("地図パネルは1つだけ", count(app, "{mapPanel && (") === 1,
  `count=${count(app, "{mapPanel && (")}`);
check("ポーズの目覚めボタンは重複しない",
  count(app, "目覚めの場所へ戻る（コインと進み具合は変わらない）") <= 2,
  `count=${count(app, "目覚めの場所へ戻る（コインと進み具合は変わらない）")}`);

// ロッカー・案内広場表示中にEscapeでポーズが背面に開かない
check("Escape処理がロッカー・案内広場を避ける",
  /lockerPanel \|\| guidePanel/.test(app), "");

// エモートはショップ未開放でもロッカーで買える（表示価格=支払い）
{
  const g: any = makeGame([]);
  g.save.coins = 200000;
  const before = g.save.coins;
  const ok = g.buyEmote("beckon") ?? g.buyEmote(
    (g.save.ownedEmotes as string[]).length ? "" : "beckon");
  check("ショップ未開放でもエモートを買える", ok === true &&
    g.save.ownedEmotes.includes("beckon"), `ok=${ok}`);
  check("エモート表示価格=支払い", before - g.save.coins === 120000,
    `paid=${before - g.save.coins}`);
}

// 賭け金は整数コイン（1%ベットで1.5枚にならない）
check("賭け場の割合ベットは整数へ切り捨てる",
  hall.includes("wholeBetLog"), "");
{
  const g: any = makeGame([]);
  g.save.coins = 150;
  const ok = g.gambleBetLog10(Math.log10(1.5));
  check("小数ベットは整数化されて精算される",
    ok === true && Number.isInteger(g.save.coins),
    `coins=${g.save.coins}`);
}

// 未開放の転生・決闘を他画面で名指ししない
check("遊び広場は転生開放フラグを受け取る",
  play.includes("rebirthUnlocked"), "");
check("レースは転生開放フラグを受け取る",
  race.includes("rebirthUnlocked"), "");
check("賭け場は決闘発見フラグを受け取る",
  hall.includes("duelUnlocked"), "");
check("遊び方の集いの広間説明は決闘発見前は名指ししない",
  !app.includes("左から決闘の門、ショップ"), "");
check("ランキングは決闘発見前はPVP行を出さない",
  app.includes("hud?.duelUnlocked") &&
  /duelUnlocked \? `PVP/.test(app), "");

// HUD情報と装備ロッカーボタンが重ならない位置
check("装備ロッカーボタンはHUD情報の下",
  app.includes("top-[13.75rem]"), "");

// 機能照合: 入口が消えていない
for (const name of ["塔へ入る", "装備ロッカーを開く", "マップを開く",
  "チャットを開く", "ポーズ", "設定", "遊び方",
  "星屑グランプリ", "遊び広場", "ギャンブルホール",
  "案内広場", "ゲームを遊ぶ", "武器の目玉", "開いている棚をまとめ買い",
  "星屑ロープ", "エモート枠", "試し跳びの庭"]) {
  check(`入口「${name}」が残っている`,
    app.includes(name) || game.includes(name), "");
}
finish("main-fullscreen-audit");
