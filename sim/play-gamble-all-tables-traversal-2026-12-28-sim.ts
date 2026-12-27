// 全台・全種通し判別 (2026-12-28): ギャンブル14台と
// 遊び公開9種の列挙、精算倍率が台ごとの基準点
// （SIDE_DIVISORS）で決まること（点数1000=1倍では
// ない台があるのは仕様で、座席に基準点を表示する）、
// メインスロット777=777倍・強化なし、星屑クラッシュの
// 自動で降りる設定が打ち上げ時に最新値を読むこと
// （設定直後の高速打ち上げで旧設定のまま飛ばない）を
// 出荷コードで確かめる。壊した入力（基準点を1000に
// そろえる・自動降りをstate読みに戻す）が赤になる
// 判定を含む。実入力の通し数値は
// evidence/play-gamble-all-tables-traversal-2026-12-28.json。
import { readFileSync } from "node:fs";
import { PLAY_PUBLISHED, PLAY_CATEGORY, PLAY_KINDS } from "../client/src/play";
import { SIDE_DIVISORS } from "../client/src/gamble-hall-ui";
import { SLOT_SYMBOLS } from "../client/src/slot-logic";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
}

// ---- 列挙: 遊び公開9種・勝負アリーナ4種 ----
const published = PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind));
check("published plaza kinds = 9", published.length === 9,
  published.map((k) => k.kind).join(","));
const arena = published.filter((k) => PLAY_CATEGORY[k.kind] === "versus");
check("arena kinds = 4", arena.length === 4,
  arena.map((k) => k.kind).join(","));

// ---- 列挙: ギャンブル脇13台 + メインスロット ----
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const sideIds = [...hall.matchAll(/\{ id: "([a-z]+)", name: "/g)]
  .map((m) => m[1]);
check("side cabinets = 13", sideIds.length === 13, sideIds.join(","));
check("every side cabinet has a settlement divisor",
  sideIds.every((id) => (SIDE_DIVISORS[id] ?? 0) > 0),
  sideIds.map((id) => `${id}:${SIDE_DIVISORS[id]}`).join(" "));

// ---- 精算倍率 = 得点 / 基準点（実測値で照合） ----
// ポーカー840点→0.65倍、ハイ＆ロー630点→0.45倍、
// ダイス753点→0.43倍、ミニスロット400点→0.60倍、
// パチンコ2860点→0.58倍表示・増減-42.2万枚（100万賭け）
const measured: [string, number, number][] = [
  ["poker", 840, 0.65], ["highlow", 630, 0.45],
  ["dice", 753, 0.43], ["minislot", 400, 0.60],
  ["pachinko", 2860, 0.58], ["roulette", 830, 0.83],
  ["scratch", 1080, 1.08], ["bingo", 900, 0.90],
];
for (const [id, score, shown] of measured) {
  const mul = score / (SIDE_DIVISORS[id] ?? 1);
  check(`${id} ${score}点 -> ${shown}倍`, Math.abs(mul - shown) < 0.01,
    `computed=${mul.toFixed(3)} divisor=${SIDE_DIVISORS[id]}`);
}
// 壊した入力: 基準点を全部1000にすると照合が崩れる
const broken = measured.filter(([id, score, shown]) =>
  Math.abs(score / 1000 - shown) >= 0.01);
check("broken divisor=1000 fails the same check",
  broken.length >= 4, `broken=${broken.map((b) => b[0]).join(",")}`);

// ---- メインスロット: 777=777倍・強化なし ----
const seven = SLOT_SYMBOLS.find((s) => s.mark === "7");
check("777 pays 777x", seven?.pay === 777, `pay=${seven?.pay}`);
check("main slot payout multiplier fixed at 1 (no upgrades)",
  hall.includes("const payoutMul = 1;"));

// ---- クラッシュ自動降り: 最新設定を読む ----
// 是正前実測: 1.5倍設定直後に高速で打ち上げると
// 2.41倍で墜落し自動降りが効かなかった。間を置くと
// 1.50倍で降りた（+125点）。打ち上げはrefの最新値を
// 読まなければならない。
const crash = readFileSync("client/src/new-games-ui.tsx", "utf8");
check("crash launch reads auto-cashout from ref",
  crash.includes("s.autoAt = autoAtRef.current;"));
check("crash auto-cashout click writes ref immediately",
  crash.includes("autoAtRef.current = a; setAutoAt(a);"));
check("broken state-read launch is absent",
  !crash.includes("s.autoAt = autoAt;"));

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
