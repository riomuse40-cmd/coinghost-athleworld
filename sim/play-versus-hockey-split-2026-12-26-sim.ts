// エアホッケーのモード表の分割（2026-12-26）:
// HockeyMode型・HOCKEY_MODES 3件を
// versus-games-ui.tsx（327429バイト）から新規
// versus-hockey.ts へ中身そのまま移した。移行前に現行
// 定義を画面ファイルから切り出して実測したモード3件の
// id/name/desc全フィールドを、移行後の出荷値と直接
// assertして全件一致を測る（文字列存在確認だけに
// しない）。AirHockeyGameの画面・入力・精算・描画は
// 画面ファイルに残り、挙動・表示文言・参加料・賞金・
// レート・セーブ・相手の選び方・学習・強さ（play.ts の
// HOCKEY_OPPONENTS等）は一切変えていない。計算ファイルは
// 画面ファイルをimportしない（循環なし）。
//
//   bun sim/play-versus-hockey-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import { HOCKEY_MODES } from "../client/src/versus-hockey";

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
check("modes-count", HOCKEY_MODES.length === 3,
  `HOCKEY_MODES ${HOCKEY_MODES.length}件`);
check("modes", eq(HOCKEY_MODES, [
  { id: "single", name: "一騎打ち",
    desc: "選んだ相手と先に5点勝負。勝てば次の相手と台が開く" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で相手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で氷の星屑が増え、倒した相手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの相手限定。再戦学習が一段進んだ条件で戦い、氷の星屑は1.5倍。得点は正規化される" },
]), "HOCKEY_MODES 3件 id/name/desc全一致");
for (const m of HOCKEY_MODES) {
  check(`mode-${m.id}-keys`,
    eq(Object.keys(m), ["id", "name", "desc"]),
    `${m.id} フィールド ${Object.keys(m).join("/")}`);
}

// 分割の形: 計算ファイルは画面をimportせず、画面は計算を
// importして使い、定義は画面に残っていない
const core = readFileSync("client/src/versus-hockey.ts", "utf8");
const ui = readFileSync("client/src/versus-games-ui.tsx", "utf8");
check("core-no-ui-import",
  core.split("\n").every((l) =>
    !l.startsWith("import") || !l.includes("versus-games-ui")),
  "versus-hockey.tsは画面ファイルをimportしない（循環なし）");
check("core-no-imports",
  !core.split("\n").some((l) => l.startsWith("import")),
  "versus-hockey.tsはimportを持たない純粋な表");
check("ui-imports-core",
  ui.includes('from "./versus-hockey";') &&
  ui.includes("HOCKEY_MODES.map") &&
  ui.includes("HOCKEY_MODES.find") &&
  ui.includes("useState<HockeyMode>") &&
  ui.includes("export function AirHockeyGame"),
  "画面はimportして従来どおり使い、AirHockeyGameは画面に残る");
check("ui-no-defs",
  !ui.includes("type HockeyMode =") &&
  !ui.includes("const HOCKEY_MODES"),
  "型とモード表の定義は画面に残っていない");
check("core-defs",
  core.includes("export type HockeyMode") &&
  core.includes("export const HOCKEY_MODES"),
  "型・モード表が計算ファイルにある");

console.log(failures === 0
  ? `ALL PASS (${checks} checks)`
  : `${failures} FAILURES / ${checks} checks`);
process.exit(failures === 0 ? 0 : 1);
