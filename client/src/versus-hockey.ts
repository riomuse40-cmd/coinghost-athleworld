// エアホッケーのモード表（2026-12-26分割）:
// 戦い方3件という純粋な表だけを置く。画面・入力・
// 精算・描画は versus-games-ui.tsx の AirHockeyGame が
// 持ち、相手の選び方・学習・強さは play.ts の
// HOCKEY_OPPONENTS 等が持つ。このファイルは画面
// ファイルを import しない（循環禁止）。中身は移行前と
// 同一で、参加料・賞金・レート・セーブ・表示文言は
// この分割では変えない。

export type HockeyMode = "single" | "streak" | "shin";
export const HOCKEY_MODES: {
  id: HockeyMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだ相手と先に5点勝負。勝てば次の相手と台が開く" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で相手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で氷の星屑が増え、倒した相手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの相手限定。再戦学習が一段進んだ条件で戦い、氷の星屑は1.5倍。得点は正規化される" },
];
