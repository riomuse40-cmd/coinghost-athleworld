// 打撃勝負のモードと球種表（2026-12-26分割）:
// 戦い方3件・球種5種（名前・到達時間・曲がり・落ち・
// 当たり幅倍率・色）・1試合の球数という純粋な表だけを
// 置く。画面・入力・精算・描画は versus-games-ui.tsx の
// BaseballGame が持ち、投手の選び方・学習・強さは
// play.ts の BATTING_PITCHERS 等が持つ。このファイルは
// 画面ファイルを import しない（循環禁止）。中身は移行前と
// 同一で、参加料・賞金・レート・セーブ・表示文言は
// この分割では変えない。
import type { BattingPitchKind } from "./play";

export type BattingMode = "single" | "streak" | "shin";
export const BATTING_MODES: {
  id: BattingMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだ投手と12球勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で投手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で打撃の星屑が増え、倒した投手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの投手限定。再戦学習が一段進んだ条件で戦い、打撃の星屑は1.5倍。得点は正規化される" },
];

export const PITCH_INFO: Record<BattingPitchKind, {
  name: string; dur: number; bend: number; drop: number;
  winMul: number; color: string;
}> = {
  straight: { name: "直球", dur: 0.92, bend: 0, drop: 0, winMul: 1, color: "#ef5350" },
  fast: { name: "速球", dur: 0.74, bend: 0, drop: 0, winMul: 0.9, color: "#ff7043" },
  curve: { name: "変化球", dur: 1.12, bend: 150, drop: 0, winMul: 1, color: "#42a5f5" },
  slow: { name: "緩い球", dur: 1.38, bend: -40, drop: 0, winMul: 1.05, color: "#ab47bc" },
  fork: { name: "落ちる球", dur: 1.02, bend: 0, drop: 90, winMul: 0.8, color: "#26a69a" },
};
export const BAT_PITCHES = 12;
