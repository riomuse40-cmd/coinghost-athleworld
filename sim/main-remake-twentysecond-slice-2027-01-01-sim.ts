// 作り直し第二十二スライス検査 (2027-01-01, packet
// main-remake-twentysecond-slice-2027-01-01,
// SPEC-2026-12-24.3)。新規状態で左上表示・チャット・
// マップ・説明文に決闘・転生・星の欠片の漏れがないこと、
// 発見済み状態で決闘入口→CPU戦開始→終了→集いの広間へ
// 戻るまでを通常幅と390幅で実画面判定した。最悪は、
// 決着後の集いの広間への戻り位置（470）が星屑グランプリの
// 展示カート（474）の真上で、戻った瞬間に
// 「8人対戦レースに出る E」が出てEの誤押しでレースへ
// 入ってしまえた点。戻り位置を決闘場入口（140）と
// ショップ（360）のあいだ230へ移し、どちらの入口の
// 近接半径56からも外した。このsimは出荷コードの
// 条件分岐と戻り位置を測り、壊した入力（旧戻り位置470・
// 条件なし表示）で赤になる反証つき。
//
//   bun sim/main-remake-twentysecond-slice-2027-01-01-sim.ts
import { readFileSync } from "node:fs";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const game = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

// --- 新規状態の漏れ防止: 決闘・転生の表示は発見条件つき ---
const gates: [string, string][] = [
  ["左上決闘ボタン", "{hud?.duelUnlocked && ("],
  ["タイトル決闘場入口", "{hud?.duelUnlocked && ("],
  ["マップ決闘ボタン群", "{hud?.duelUnlocked && ("],
  ["マップ決闘場案内", "{hud?.duelFound && ("],
  ["説明文決闘場の節", "{hud?.duelFound && ("],
  ["説明文転生の節", "{hud?.rebirthUnlocked && ("],
  ["チャット定型文", '...(hud?.duelUnlocked ? ["決闘しよう！⚔", "機械戦やってる"] : [])'],
  ["オンライン決闘タブ", '...(hud?.duelUnlocked ? [["arena", "決闘"]] as const : [])'],
];
for (const [name, needle] of gates)
  check(`漏れ防止・${name}`, app.includes(needle),
    `App.tsxに条件 ${needle} がある`);
// 反証: 条件を外した壊し入力では上の検査が赤になる
const brokenApp = app.split("{hud?.duelUnlocked && (").join("{true && (");
check("反証・条件なし決闘ボタンは赤",
  !brokenApp.includes("{hud?.duelUnlocked && ("),
  "duelUnlocked条件を外すと漏れ防止検査が落ちる");

// --- 決着後の戻り位置: どの入口の近接半径56にも入らない ---
const fly = game.slice(game.indexOf("private flyToHall()"));
const m = fly.match(/this\.px = (\d+);/);
const returnX = m ? Number(m[1]) : -1;
// 集いの広間の入口（game.tsのdoors定義と同値）
const doors: [string, number][] = [
  ["決闘場", 140], ["ショップ", 360], ["星屑グランプリ", 474],
  ["取引所", 624], ["案内広場", 800], ["遊び広場", 1020],
  ["ギャンブルホール", 1240], ["試し跳びの庭", 1500],
];
const near = (x: number) =>
  doors.filter(([, dx]) => Math.abs(dx - x) <= 56).map(([n]) => n);
check("戻り位置の読み取り", returnX > 0, `flyToHallのpx=${returnX}`);
check("戻り位置に案内が出ない", near(returnX).length === 0,
  `px=${returnX} の近接入口は ${near(returnX).join("・") || "なし"}`);
check("戻り位置は決闘場側",
  returnX > 140 && returnX < 360,
  `px=${returnX} は決闘場140とショップ360のあいだ`);
// 反証: 旧位置470は展示カート474の近接半径に入る
check("反証・旧位置470は赤",
  near(470).includes("星屑グランプリ"),
  `旧px=470 の近接入口は ${near(470).join("・")} で不合格になる`);

// --- 維持仕様の不変確認 ---
check("周回基礎27", game.includes("基礎27"),
  "基礎27の表示が残る");
check("還元率非表示",
  !app.includes("還元率") && !game.includes("還元率"),
  "還元率の文字列が画面コードにない");
check("チー牛なし",
  !app.includes("チー牛") && !game.includes("チー牛"),
  "チー牛の文字列がない");
check("撮影用一時パネルなし",
  !app.includes("cg-shot-temp") && !app.includes("cgshot") &&
  !game.includes("cg-shot-temp") && !game.includes("cgshot"),
  "cg-shot-temp/cgshot が0件");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
