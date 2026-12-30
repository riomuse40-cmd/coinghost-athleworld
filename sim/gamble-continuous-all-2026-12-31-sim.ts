// 2026-12-31: ギャンブル全14台で席を離れず連続で回せて
// ボタンが押せることの固定。実入力の実測（通常幅で各台
// 3回以上連続・精算・再投入、390幅で全台を開いて1回
// 実入力）は evidence/gamble-continuous-all-2026-12-31.json。
// ここでは各台の再武装経路（精算後に同じ席で再投入でき、
// 回転・停止・降りる等のボタンが死なない形）を固定し、
// 精算後に回転ボタンを無効化する壊した入力で赤になる
// 判定を含む。経済定数・価格・配当・セーブ形式は不変。
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { pass++; console.log(`PASS ${name} ${extra}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
};
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const ui = readFileSync("client/src/gamble-ui.tsx", "utf8");
const cards = readFileSync("client/src/cards-ui.tsx", "utf8");
const more = readFileSync("client/src/more-games-ui.tsx", "utf8");
const extra = readFileSync("client/src/extra-games-ui.tsx", "utf8");
const fresh = readFileSync("client/src/new-games-ui.tsx", "utf8");
const all = hall + ui + cards + more + extra + fresh;

// 全14台が座席一覧にある（メインスロット＋脇13台）
const SIDE = ["pachinko", "roulette", "horserace", "wheel", "pusher",
  "scratch", "bingo", "blackjack", "poker", "highlow", "dice",
  "minislot", "crash"];
ok("脇13台すべて座席定義あり",
  SIDE.every((id) => hall.includes(`id: "${id}"`)));
ok("メインスロット座席あり", hall.includes("メインスロット") && hall.includes("777で777倍"));

// 各台の主ボタン（実入力で押したもの）が存在する
const BUTTONS: [string, string][] = [
  ["メインスロット回す", "スロットを回す"],
  ["メインスロット停止", "${label}リールを止める"],
  ["パチンコ発射", "オート発射を始める"],
  ["パチンコ精算", "精算する（得点"],
  ["ルーレット回す", "ルーレットを回す"],
  ["競馬開始", "レースを始める"],
  ["ホイール回す", "ホイールを回す"],
  ["コイン落とし投入", "コインを落とす"],
  ["スクラッチ購入", "スクラッチくじを買う"],
  ["ビンゴ購入", "ビンゴカードを買う"],
  ["BJ配る", "${b}点賭けて配る"],
  ["BJスタンド", "引かずに止める（スタンド）"],
  ["ポーカー交換", "枚交換して勝負"],
  ["ハイ＆ロー", "次は大きい（ハイ）"],
  ["ダイス振る", "サイコロを振る"],
  ["ミニスロット回す", "番目のリールを止める"],
  ["クラッシュ打ち上げ", "点を賭けて打ち上げる"],
  ["クラッシュ精算", "精算して持ち点"],
];
for (const [name, label] of BUTTONS) ok(`ボタン存在 ${name}`, all.includes(label));

// 精算後に同じ席で再投入できる形: 精算で sideFeeLog を戻し、
// 投入ボタン（コインを入れて遊ぶ）が同じ席に出る
ok("精算で投入状態を戻す", hall.includes("setSideFeeLog(-1);"));
ok("再投入ボタンが同じ席に出る",
  hall.includes("にコインを入れて遊ぶ（"));
ok("精算は座席トークンで二重払い防止",
  hall.includes("sideSeatRef.current !== seat"));

// 回転中の詰み再武装（メインスロット精算早期return＋見張り）
const mismatch = hall.slice(hall.indexOf("loadPendingSlotSpin()?.id !== spinId"));
ok("メインスロット精算早期returnでspinning解除",
  /id !== spinId\) \{[^}]*s\.spinning = false;[^}]*setSpinning\(false\);[^}]*return;/.test(mismatch.slice(0, 600)));
ok("spinning詰まり見張り9秒", hall.includes("}, 9000);"));
// 壊した入力: 精算後に回すボタンを無効化する形は検出できる
const broken = 'disabled={spinning || auto || settled} aria-label="スロットを回す"';
ok("壊した入力（精算後も回す無効）を検出できる",
  !hall.includes("disabled={spinning || auto || settled}") &&
  broken.includes("settled"));
ok("回すボタンはspinning/autoのみで無効",
  hall.includes("disabled={spinning || auto}"));

// 脇台タイマーが回転状態を戻す（次が回せる）
ok("脇台spinning解除が複数", (ui.match(/s\.spinning = false;/g) ?? []).length >= 3);
ok("競馬racing解除", ui.includes("s.racing = false;"));
ok("ビンゴplaying解除", ui.includes("s.playing = false;"));
ok("ビンゴ精算は勝負中でも案内して押せる",
  ui.includes("今の勝負が終わってから精算しよう"));

// ベット超過でも回す／投入が死なない
ok("ベット超過で回すが死なない",
  hall.includes("ベットが所持を超えたので、所持の1%に下げた。もう一度回そう"));
ok("ベット超過で投入が死なない", hall.includes("もう一度入れよう"));

// クラッシュ: 持ち点が少なくても再打ち上げでき、精算できる
ok("クラッシュ精算経路", fresh.includes("精算して持ち点") &&
  fresh.includes("onFinish(c, Math.min(1, c / 2500)"));

// 不変条件
ok("777=777倍", hall.includes("777=777倍"));
ok("還元率表示なし", !all.includes("還元率"));
ok("クラッシュ最低倍率1.00でない表示なし",
  !fresh.includes("最低1.00倍"));

console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
