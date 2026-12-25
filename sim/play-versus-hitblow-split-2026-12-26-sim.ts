// 星屑数当て対決の判定・答え生成・候補列挙の分割（2026-12-26）:
// hbFeedback・hbSecret・hbAllCandidates を
// versus-games-ui.tsx から新規 versus-hitblow.ts へ中身
// そのまま移した。移行前に現行定義を画面ファイルから
// 切り出して実測した代表24件（全一致4ヒット・全外れ・
// 位置違いのみ4ブロー・混在・0を含む答え・部分一致各種）
// の hit/blow と、候補5040件・重複なし・先頭[0,1,2,3]・
// 2件目[0,1,2,4]・2521件目[5,0,1,2]・末尾[9,8,7,6]、
// 答え生成1000回の長さ4・重複なし・0〜9範囲を、移行後の
// 出荷関数と直接assertして全件一致を測る（文字列存在
// 確認だけにしない）。HitBlowGameの画面・入力・精算は
// 画面ファイルに残り、挙動・表示・参加料・賞金・レート・
// セーブ・機械の強さ（ai.ts の hitBlowPick）は一切
// 変えていない。計算ファイルは画面ファイルをimportしない。
//
//   bun sim/play-versus-hitblow-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  hbAllCandidates, hbFeedback, hbSecret,
} from "../client/src/versus-hitblow";

let failures = 0;
let checks = 0;
const check = (name: string, ok: boolean, detail: string) => {
  checks++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const eq = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

// 移行前実測（現行定義を切り出して実行した戻り値）
const FEEDBACK: { secret: number[]; guess: number[]; hit: number; blow: number }[] = [
  { secret: [1, 2, 3, 4], guess: [1, 2, 3, 4], hit: 4, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [5, 6, 7, 8], hit: 0, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [4, 3, 2, 1], hit: 0, blow: 4 },
  { secret: [1, 2, 3, 4], guess: [2, 1, 4, 3], hit: 0, blow: 4 },
  { secret: [0, 1, 2, 3], guess: [0, 1, 2, 3], hit: 4, blow: 0 },
  { secret: [0, 9, 8, 7], guess: [9, 0, 7, 8], hit: 0, blow: 4 },
  { secret: [1, 2, 3, 4], guess: [1, 5, 6, 7], hit: 1, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [5, 2, 6, 7], hit: 1, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [5, 6, 3, 7], hit: 1, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [5, 6, 7, 4], hit: 1, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [2, 5, 6, 7], hit: 0, blow: 1 },
  { secret: [1, 2, 3, 4], guess: [5, 1, 6, 7], hit: 0, blow: 1 },
  { secret: [1, 2, 3, 4], guess: [1, 2, 5, 6], hit: 2, blow: 0 },
  { secret: [1, 2, 3, 4], guess: [1, 3, 2, 4], hit: 2, blow: 2 },
  { secret: [1, 2, 3, 4], guess: [1, 2, 4, 3], hit: 2, blow: 2 },
  { secret: [0, 2, 4, 6], guess: [0, 4, 2, 8], hit: 1, blow: 2 },
  { secret: [9, 8, 7, 6], guess: [6, 7, 8, 9], hit: 0, blow: 4 },
  { secret: [5, 0, 1, 9], guess: [5, 1, 0, 9], hit: 2, blow: 2 },
  { secret: [3, 1, 4, 0], guess: [3, 4, 1, 0], hit: 2, blow: 2 },
  { secret: [2, 7, 1, 8], guess: [8, 1, 7, 2], hit: 0, blow: 4 },
  { secret: [6, 0, 5, 3], guess: [6, 5, 0, 3], hit: 2, blow: 2 },
  { secret: [4, 0, 9, 2], guess: [4, 9, 0, 2], hit: 2, blow: 2 },
  { secret: [7, 3, 0, 5], guess: [0, 7, 5, 3], hit: 0, blow: 4 },
  { secret: [8, 6, 4, 2], guess: [8, 6, 4, 3], hit: 3, blow: 0 },
];
for (const [i, c] of FEEDBACK.entries()) {
  const got = hbFeedback(c.secret, c.guess);
  check(`feedback-${i + 1}`, got.hit === c.hit && got.blow === c.blow,
    `答え${c.secret.join("")} 予想${c.guess.join("")} -> ${got.hit}ヒット${got.blow}ブロー (移行前 ${c.hit}/${c.blow})`);
}
check("feedback-count", FEEDBACK.length >= 20, `${FEEDBACK.length}件`);

const cands = hbAllCandidates();
check("candidates-count", cands.length === 5040, `${cands.length}件 (10x9x8x7)`);
check("candidates-unique",
  new Set(cands.map((c) => c.join(""))).size === 5040, "重複なし");
check("candidates-first", eq(cands[0], [0, 1, 2, 3]), JSON.stringify(cands[0]));
check("candidates-second", eq(cands[1], [0, 1, 2, 4]), JSON.stringify(cands[1]));
check("candidates-mid", eq(cands[2520], [5, 0, 1, 2]), JSON.stringify(cands[2520]));
check("candidates-last", eq(cands[cands.length - 1], [9, 8, 7, 6]),
  JSON.stringify(cands[cands.length - 1]));
check("candidates-shape", cands.every((c) =>
  c.length === 4 && new Set(c).size === 4 &&
  c.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)),
  "全候補が重ならない0〜9の4桁");

let secretBad = 0;
const firstKinds = new Set<number>();
for (let i = 0; i < 1000; i++) {
  const s = hbSecret();
  if (s.length !== 4 || new Set(s).size !== 4 ||
    s.some((d) => !Number.isInteger(d) || d < 0 || d > 9)) secretBad++;
  firstKinds.add(s[0] as number);
}
check("secret-1000", secretBad === 0, `1000回生成で不正${secretBad}件`);
check("secret-first-digit-spread", firstKinds.size === 10,
  `1桁目に${firstKinds.size}種出現（0も出る）`);

// 分割の形: 計算ファイルは画面をimportせず、画面は計算を
// importして使い、判定の定義は画面に残っていない
const core = readFileSync("client/src/versus-hitblow.ts", "utf8");
const ui = readFileSync("client/src/versus-games-ui.tsx", "utf8");
check("core-no-ui-import", !core.includes("versus-games-ui") ||
  core.split("\n").every((l) => !l.startsWith("import")),
  "versus-hitblow.tsにimportなし（循環なし）");
check("ui-imports-core",
  ui.includes('from "./versus-hitblow"') &&
  ui.includes("hbFeedback(s.secret, guess)") &&
  ui.includes("hitBlowPick("),
  "画面はimportして従来どおり呼ぶ");
check("ui-no-defs",
  !ui.includes("function hbFeedback(") &&
  !ui.includes("function hbSecret(") &&
  !ui.includes("function hbAllCandidates("),
  "判定3関数の定義は画面に残っていない");
check("core-defs",
  core.includes("export function hbFeedback(") &&
  core.includes("export function hbSecret(") &&
  core.includes("export function hbAllCandidates("),
  "3関数が計算ファイルにある");

console.log(failures === 0
  ? `ALL PASS (${checks} checks)`
  : `${failures} FAILURES / ${checks} checks`);
process.exit(failures === 0 ? 0 : 1);
