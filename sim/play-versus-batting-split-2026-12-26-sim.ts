// 打撃勝負のモードと球種表の分割（2026-12-26）:
// BattingMode型・BATTING_MODES・PITCH_INFO・BAT_PITCHES を
// versus-games-ui.tsx（328624バイト）から新規
// versus-batting.ts へ中身そのまま移した。移行前に現行
// 定義を画面ファイルから切り出して実測したモード3件の
// id/name/desc全フィールド、球種5種の
// name/dur/bend/drop/winMul/color全フィールド、
// BAT_PITCHES=12を、移行後の出荷値と直接assertして
// 全件一致を測る（文字列存在確認だけにしない）。
// BaseballGameの画面・入力・精算・描画は画面ファイルに
// 残り、挙動・表示文言・参加料・賞金・レート・セーブ・
// 投手の選び方・学習・強さ（play.ts の
// BATTING_PITCHERS等）は一切変えていない。計算ファイルは
// 画面ファイルをimportせず、BattingPitchKind型は ./play
// から取る（循環なし）。
//
//   bun sim/play-versus-batting-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  BAT_PITCHES, BATTING_MODES, PITCH_INFO,
} from "../client/src/versus-batting";

let failures = 0;
let checks = 0;
const check = (name: string, ok: boolean, detail: string) => {
  checks++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const eq = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

// 移行前実測（現行定義を切り出して実行した値）
check("modes", eq(BATTING_MODES, [
  { id: "single", name: "一騎打ち",
    desc: "選んだ投手と12球勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で投手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で打撃の星屑が増え、倒した投手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの投手限定。再戦学習が一段進んだ条件で戦い、打撃の星屑は1.5倍。得点は正規化される" },
]), "BATTING_MODES 3件 id/name/desc全一致");
check("pitches", BAT_PITCHES === 12, `BAT_PITCHES=${BAT_PITCHES}`);

const PITCHES = {
  straight: { name: "直球", dur: 0.92, bend: 0, drop: 0, winMul: 1, color: "#ef5350" },
  fast: { name: "速球", dur: 0.74, bend: 0, drop: 0, winMul: 0.9, color: "#ff7043" },
  curve: { name: "変化球", dur: 1.12, bend: 150, drop: 0, winMul: 1, color: "#42a5f5" },
  slow: { name: "緩い球", dur: 1.38, bend: -40, drop: 0, winMul: 1.05, color: "#ab47bc" },
  fork: { name: "落ちる球", dur: 1.02, bend: 0, drop: 90, winMul: 0.8, color: "#26a69a" },
} as const;
check("pitch-kinds",
  eq(Object.keys(PITCH_INFO), Object.keys(PITCHES)),
  `球種5種 ${Object.keys(PITCH_INFO).join("/")}`);
for (const kind of Object.keys(PITCHES) as (keyof typeof PITCHES)[]) {
  check(`pitch-${kind}`, eq(PITCH_INFO[kind], PITCHES[kind]),
    `${kind} ${JSON.stringify(PITCH_INFO[kind])}`);
}

// 分割の形: 計算ファイルは画面をimportせず型は ./play から、
// 画面は計算をimportして使い、定義は画面に残っていない
const core = readFileSync("client/src/versus-batting.ts", "utf8");
const ui = readFileSync("client/src/versus-games-ui.tsx", "utf8");
check("core-no-ui-import",
  core.split("\n").every((l) =>
    !l.startsWith("import") || !l.includes("versus-games-ui")),
  "versus-batting.tsは画面ファイルをimportしない（循環なし）");
check("core-type-from-play",
  core.includes('import type { BattingPitchKind } from "./play";'),
  "BattingPitchKind型は ./play から");
check("ui-imports-core",
  ui.includes('from "./versus-batting";') &&
  ui.includes("BATTING_MODES.map") &&
  ui.includes("PITCH_INFO[s.kind]") &&
  ui.includes("s.pitchNo >= BAT_PITCHES") &&
  ui.includes("export function BaseballGame"),
  "画面はimportして従来どおり使い、BaseballGameは画面に残る");
check("ui-no-defs",
  !ui.includes("type BattingMode =") &&
  !ui.includes("const BATTING_MODES") &&
  !ui.includes("const PITCH_INFO") &&
  !ui.includes("const BAT_PITCHES"),
  "型と表と球数の定義は画面に残っていない");
check("core-defs",
  core.includes("export type BattingMode") &&
  core.includes("export const BATTING_MODES") &&
  core.includes("export const PITCH_INFO") &&
  core.includes("export const BAT_PITCHES"),
  "型・モード表・球種表・球数が計算ファイルにある");

console.log(failures === 0
  ? `ALL PASS (${checks} checks)`
  : `${failures} FAILURES / ${checks} checks`);
process.exit(failures === 0 ? 0 : 1);
