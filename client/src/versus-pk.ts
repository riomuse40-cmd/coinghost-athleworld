// キック対決の定数と読みの文生成（2026-12-26分割）:
// モード・本数・ゴール位置・狙い6か所と、乱数・方向名・
// キーパーの読みの癖の文という純粋な計算だけを置く。
// 画面・入力・精算・描画は versus-games-ui.tsx の
// SoccerPkGame が持ち、キーパーの選び方・学習・強さは
// play.ts の PK_KEEPERS 等が持つ。このファイルは画面
// ファイルを import しない（循環禁止）。中身は移行前と
// 同一で、参加料・賞金・レート・セーブ・表示文言は
// この分割では変えない。
import type { PkKeeperDef } from "./play";

export type PkMode = "single" | "streak" | "shin";
export const PK_MODES: { id: PkMode; name: string; desc: string }[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだキーパーと10本勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回でキーパーを連続対戦。勝つたび切り上げか続行かを選べる。連勝で蹴の星屑が増え、倒したキーパーは全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みのキーパー限定。再戦学習が一段進んだ条件で戦い、蹴の星屑は1.5倍。得点は正規化される" },
];

export const PK_KICKS = 10;
export const PK_GOAL = { x: 110, y: 56, w: 500, h: 210 };
export const PK_ZONES: { label: string; x: number; y: number }[] = [
  { label: "左上を狙う", x: 168, y: 99 },
  { label: "中上を狙う", x: 360, y: 92 },
  { label: "右上を狙う", x: 552, y: 99 },
  { label: "左下を狙う", x: 168, y: 223 },
  { label: "中下を狙う", x: 360, y: 230 },
  { label: "右下を狙う", x: 552, y: 223 },
];
export const pkGauss = (): number => {
  let u = 0;
  let v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
export const pkSideName = (side: number): string =>
  side < 0 ? "左" : side > 0 ? "右" : "真ん中";
// the keeper's reading habit in words: which side the dive
// leans to before any learning, and how hard the previous
// kick direction is memorised
export const pkHabitText = (k: PkKeeperDef): string => {
  const lean = k.bias[0] >= k.bias[1] && k.bias[0] >= k.bias[2] ? "左寄り"
    : k.bias[2] >= k.bias[1] ? "右寄り" : "真ん中残り";
  const memory = k.read >= 1.3 ? "直前の方向を強く覚える"
    : k.read >= 1.0 ? "直前の方向をよく覚える"
    : "直前の方向の覚えは浅い";
  return `読みの癖: ${lean}・${memory}`;
};
