// 案内広場の案内一覧と、案内から始めた遊びを閉じたときの
// 戻り先判定。App.tsx の案内パネルと sim の両方がこの
// 実装をそのまま実行する（cg-tutorial-guide-direct-1225）。
// 開放されていない施設の案内は show=false で並ばない:
// 決闘場は発見後、ショップは2階クリア後、試し跳びの庭は
// 頂上到達後だけ。転生の案内は置かない。

export type GuideAction =
  | "race" | "play" | "gamble" | "arena" | "shop" | "practice";

export interface GuideFlags {
  duelFound: boolean;
  shopUnlocked: boolean;
  practiceUnlocked: boolean;
}

export interface GuideEntry {
  name: string;
  color: string;
  guideDesc: string;
  action: GuideAction;
  show: boolean;
}

export function guideEntries(flags: GuideFlags): GuideEntry[] {
  return [
    { name: "星屑グランプリ", color: "#c62828", action: "race",
      show: true,
      guideDesc: "8人で走るドリフトレース。コインで車体とキャラをそろえ、記録と順位を競う。" },
    { name: "遊び広場", color: "#2e7d32", action: "play",
      show: true,
      guideDesc: "コインで遊ぶ厳選9種類。ライバルを超えれば参加費より多く戻る。" },
    { name: "ギャンブルホール", color: "#6a1b9a", action: "gamble",
      show: true,
      guideDesc: "台を選んで座る賭け場。メインスロットは777で777倍、ほかの台はオートで速く回せる。" },
    { name: "決闘場", color: "#283593", action: "arena",
      show: flags.duelFound,
      guideDesc: "武器で戦う対戦場。機械相手でもオンラインでも、レート戦は勝敗でレートが動く。" },
    { name: "ショップ", color: "#f57c00", action: "shop",
      show: flags.shopUnlocked,
      guideDesc: "武器・キャラ・ペット・帽子・服装・エモートの棚。買った品は装備ロッカーで付け替える。" },
    { name: "試し跳びの庭", color: "#047857", action: "practice",
      show: flags.practiceUnlocked,
      guideDesc: "全武器を無料で試せる庭。的ダミーで間合いと動きを確かめる。" },
  ];
}

export function shownGuideEntries(flags: GuideFlags): GuideEntry[] {
  return guideEntries(flags).filter((g) => g.show);
}

// 案内から始めた遊び（from）を閉じた・退出した（closing）
// ときの戻り先。"reopen" は案内広場を開き直す、"defer" は
// 試合・観戦へ入るために閉じたので戻りを保留する（試合が
// 終わってロビーを閉じたときに開く）、"none" は案内へ
// 戻らない。案内から始めていない閉じ方では何も起きない。
export type GuideCloseDecision = "reopen" | "defer" | "none";

export function guideCloseDecision(
  from: GuideAction | null,
  closing: GuideAction,
  ctx: { inMatch: boolean; spectating: boolean },
): GuideCloseDecision {
  if (!from || from !== closing) return "none";
  if (closing === "arena" && (ctx.inMatch || ctx.spectating))
    return "defer";
  return "reopen";
}
