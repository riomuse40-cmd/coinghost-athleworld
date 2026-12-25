// キック対決の定数と読みの文生成の分割（2026-12-26）:
// PkMode型・PK_MODES・PK_KICKS・PK_GOAL・PK_ZONES・
// pkGauss・pkSideName・pkHabitText を versus-games-ui.tsx
// （330440バイト）から新規 versus-pk.ts へ中身そのまま
// 移した。移行前に現行定義を画面ファイルから切り出して
// 実測した定数全件（モード3件・本数・ゴール・狙い6件）、
// pkSideName 7件、pkHabitText 16件（bias左寄り/真ん中
// 残り/右寄り×read境界1.3・1.29・1.0・0.99の12件と
// bias同値4件）を移行後の出荷値・出荷関数と直接assert
// して全件一致を測る（文字列存在確認だけにしない）。
// pkGauss は乱数のため10000回生成の分布性質（全て有限値・
// 平均の絶対値0.05未満・標準偏差0.95〜1.05）で測る。
// SoccerPkGameの画面・入力・精算・描画は画面ファイルに
// 残り、挙動・表示文言・参加料・賞金・レート・セーブ・
// キーパーの選び方・学習・強さ（play.ts の PK_KEEPERS等）
// は一切変えていない。計算ファイルは画面ファイルを
// importせず、PkKeeperDef型は ./play から取る（循環なし）。
//
//   bun sim/play-versus-pk-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  PK_GOAL, PK_KICKS, PK_MODES, PK_ZONES,
  pkGauss, pkHabitText, pkSideName,
} from "../client/src/versus-pk";
import type { PkKeeperDef } from "../client/src/play";

let failures = 0;
let checks = 0;
const check = (name: string, ok: boolean, detail: string) => {
  checks++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const eq = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

// 移行前実測（現行定義を切り出して実行した値・戻り値）
check("modes", eq(PK_MODES, [
  { id: "single", name: "一騎打ち",
    desc: "選んだキーパーと10本勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回でキーパーを連続対戦。勝つたび切り上げか続行かを選べる。連勝で蹴の星屑が増え、倒したキーパーは全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みのキーパー限定。再戦学習が一段進んだ条件で戦い、蹴の星屑は1.5倍。得点は正規化される" },
]), `PK_MODES 3件 id/name/desc全一致`);
check("kicks", PK_KICKS === 10, `PK_KICKS=${PK_KICKS}`);
check("goal", eq(PK_GOAL, { x: 110, y: 56, w: 500, h: 210 }),
  `PK_GOAL=${JSON.stringify(PK_GOAL)}`);
check("zones", eq(PK_ZONES, [
  { label: "左上を狙う", x: 168, y: 99 },
  { label: "中上を狙う", x: 360, y: 92 },
  { label: "右上を狙う", x: 552, y: 99 },
  { label: "左下を狙う", x: 168, y: 223 },
  { label: "中下を狙う", x: 360, y: 230 },
  { label: "右下を狙う", x: 552, y: 223 },
]), "PK_ZONES 6件 label/x/y全一致");

const SIDES: [number, string][] = [
  [-2, "左"], [-1, "左"], [-0.5, "左"], [0, "真ん中"],
  [0.5, "右"], [1, "右"], [2, "右"],
];
for (const [side, want] of SIDES)
  check(`side-${side}`, pkSideName(side) === want,
    `pkSideName(${side})=${pkSideName(side)}`);

const keeper = (
  bias: [number, number, number], read: number,
): PkKeeperDef => ({ bias, read } as PkKeeperDef);
const HABITS: {
  bias: [number, number, number]; read: number; want: string;
}[] = [
  { bias: [1.5, 0.5, 0.8], read: 1.3, want: "読みの癖: 左寄り・直前の方向を強く覚える" },
  { bias: [1.5, 0.5, 0.8], read: 1.29, want: "読みの癖: 左寄り・直前の方向をよく覚える" },
  { bias: [1.5, 0.5, 0.8], read: 1.0, want: "読みの癖: 左寄り・直前の方向をよく覚える" },
  { bias: [1.5, 0.5, 0.8], read: 0.99, want: "読みの癖: 左寄り・直前の方向の覚えは浅い" },
  { bias: [0.7, 1.6, 0.7], read: 1.3, want: "読みの癖: 真ん中残り・直前の方向を強く覚える" },
  { bias: [0.7, 1.6, 0.7], read: 1.29, want: "読みの癖: 真ん中残り・直前の方向をよく覚える" },
  { bias: [0.7, 1.6, 0.7], read: 1.0, want: "読みの癖: 真ん中残り・直前の方向をよく覚える" },
  { bias: [0.7, 1.6, 0.7], read: 0.99, want: "読みの癖: 真ん中残り・直前の方向の覚えは浅い" },
  { bias: [0.8, 0.5, 1.5], read: 1.3, want: "読みの癖: 右寄り・直前の方向を強く覚える" },
  { bias: [0.8, 0.5, 1.5], read: 1.29, want: "読みの癖: 右寄り・直前の方向をよく覚える" },
  { bias: [0.8, 0.5, 1.5], read: 1.0, want: "読みの癖: 右寄り・直前の方向をよく覚える" },
  { bias: [0.8, 0.5, 1.5], read: 0.99, want: "読みの癖: 右寄り・直前の方向の覚えは浅い" },
  { bias: [1, 1, 1], read: 0.5, want: "読みの癖: 左寄り・直前の方向の覚えは浅い" },
  { bias: [0.5, 1, 1], read: 0.5, want: "読みの癖: 右寄り・直前の方向の覚えは浅い" },
  { bias: [1, 1, 0.5], read: 0.5, want: "読みの癖: 左寄り・直前の方向の覚えは浅い" },
  { bias: [0.5, 0.5, 1], read: 0.5, want: "読みの癖: 右寄り・直前の方向の覚えは浅い" },
];
for (const h of HABITS) {
  const got = pkHabitText(keeper(h.bias, h.read));
  check(`habit-${h.bias.join("/")}-r${h.read}`, got === h.want, got);
}

// pkGauss 分布: 10000回、全て有限値・平均≈0・標準偏差≈1
const N = 10000;
let sum = 0;
let sumSq = 0;
let allFinite = true;
for (let i = 0; i < N; i++) {
  const v = pkGauss();
  if (!Number.isFinite(v)) allFinite = false;
  sum += v;
  sumSq += v * v;
}
const mean = sum / N;
const sd = Math.sqrt(sumSq / N - mean * mean);
check("gauss-finite", allFinite, `${N}回すべて有限値`);
check("gauss-mean", Math.abs(mean) < 0.05,
  `平均=${mean.toFixed(4)}（絶対値0.05未満）`);
check("gauss-sd", sd >= 0.95 && sd <= 1.05,
  `標準偏差=${sd.toFixed(4)}（0.95〜1.05）`);

// 分割の形: 計算ファイルは画面をimportせず型は ./play から、
// 画面は計算をimportして使い、定義は画面に残っていない
const core = readFileSync("client/src/versus-pk.ts", "utf8");
const ui = readFileSync("client/src/versus-games-ui.tsx", "utf8");
check("core-no-ui-import",
  core.split("\n").every((l) =>
    !l.startsWith("import") || !l.includes("versus-games-ui")),
  "versus-pk.tsは画面ファイルをimportしない（循環なし）");
check("core-type-from-play",
  core.includes('import type { PkKeeperDef } from "./play";'),
  "PkKeeperDef型は ./play から");
check("ui-imports-core",
  ui.includes('from "./versus-pk";') &&
  ui.includes("pkHabitText(p)") &&
  ui.includes("PK_ZONES.map") &&
  ui.includes("export function SoccerPkGame"),
  "画面はimportして従来どおり使い、SoccerPkGameは画面に残る");
check("ui-no-defs",
  !ui.includes("type PkMode =") &&
  !ui.includes("const PK_MODES") &&
  !ui.includes("const PK_KICKS") &&
  !ui.includes("const PK_GOAL") &&
  !ui.includes("const PK_ZONES") &&
  !ui.includes("const pkGauss") &&
  !ui.includes("const pkSideName") &&
  !ui.includes("const pkHabitText"),
  "定数と3関数の定義は画面に残っていない");
check("core-defs",
  core.includes("export type PkMode") &&
  core.includes("export const PK_MODES") &&
  core.includes("export const PK_KICKS") &&
  core.includes("export const PK_GOAL") &&
  core.includes("export const PK_ZONES") &&
  core.includes("export const pkGauss") &&
  core.includes("export const pkSideName") &&
  core.includes("export const pkHabitText"),
  "型・定数・3関数が計算ファイルにある");

console.log(failures === 0
  ? `ALL PASS (${checks} checks)`
  : `${failures} FAILURES / ${checks} checks`);
process.exit(failures === 0 ? 0 : 1);
