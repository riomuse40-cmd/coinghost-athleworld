// 案内広場の案内一覧と、案内から始めた遊びの開始・閉じる・
// 退出の状態遷移。App.tsx の案内パネルと sim の両方がこの
// 実装をそのまま実行する（cg-tutorial-guide-direct-1225、
// 開始画面状態の直接固定は cg-tutorial-guide-start-1225）。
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

// 案内まわりの画面状態そのもの。guidePanel は案内広場が
// 開いているか、open は案内から始めて開いている対応画面
// （決闘はロビー、試し跳びの庭は庭に入っている状態）、
// returnTo は閉じたときに案内広場へ戻る約束。App.tsx は
// この遷移の結果をそのまま画面へ反映し、sim は遷移後の
// 状態そのものをassertする。
export interface GuideFlowState {
  guidePanel: boolean;
  open: GuideAction | null;
  returnTo: GuideAction | null;
}

export function initialGuideFlow(): GuideFlowState {
  return { guidePanel: false, open: null, returnTo: null };
}

export function openGuidePanel(s: GuideFlowState): GuideFlowState {
  return s.guidePanel ? s : { ...s, guidePanel: true };
}

export function closeGuidePanel(s: GuideFlowState): GuideFlowState {
  return s.guidePanel ? { ...s, guidePanel: false } : s;
}

// 案内の「ゲームを遊ぶ」開始操作。未開放の案内は開始を
// 拒否して状態を変えない（案内広場は開いたまま）。開放済み
// なら案内広場を閉じ、対応画面が開いた状態になる。
export function startGuideEntry(
  s: GuideFlowState,
  action: GuideAction,
  flags: GuideFlags,
): GuideFlowState {
  const entry = guideEntries(flags).find((g) => g.action === action);
  if (!entry || !entry.show) return s;
  return { guidePanel: false, open: action, returnTo: action };
}

// 決闘の試合・観戦を出てロビーへ戻ったときなど、戻り約束が
// 残っている画面が開き直した状態。約束のない画面の通常の
// 開き方では状態を変えない。
export function resumeGuideScreen(
  s: GuideFlowState,
  action: GuideAction,
): GuideFlowState {
  if (s.open !== null || s.returnTo !== action) return s;
  return { ...s, guidePanel: false, open: action };
}

// 対応画面の閉じる・退出操作。案内から始めた画面なら
// 案内広場へ戻った状態になり、決闘の試合・観戦へ入るための
// ロビー閉じでは戻り約束を残して保留する。案内から始めて
// いない画面・別の画面の閉じ方では状態を変えない（通常
// 入口からの復帰先を変えない）。
export function closeGuideScreen(
  s: GuideFlowState,
  closing: GuideAction,
  ctx: { inMatch: boolean; spectating: boolean },
): GuideFlowState {
  const isOpen = s.open === closing;
  // 試合・観戦経由でロビーを開き直さずに閉じた場合も、
  // 戻り約束のある画面の最終退出として扱う
  const isDeferredExit = s.open === null && s.returnTo === closing;
  if (!isOpen && !isDeferredExit) return s;
  const decision = guideCloseDecision(s.returnTo, closing, ctx);
  if (decision === "defer")
    return { guidePanel: false, open: null, returnTo: s.returnTo };
  if (decision === "reopen")
    return { guidePanel: true, open: null, returnTo: null };
  return {
    guidePanel: s.guidePanel,
    open: null,
    returnTo: s.returnTo === closing ? null : s.returnTo,
  };
}
