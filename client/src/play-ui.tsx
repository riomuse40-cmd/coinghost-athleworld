// 遊び広場 screen: thirty-eight coin games beside the kart
// race — fishing, archery, putting, bowling, crane,
// stacking and the maze, all behind the one stall door.
// Coins buy the gear, pay the entry fee and come back as
// prizes scaled by the score. Flat shapes and big text
// in every quality; 軽量/パフォーマンス drops gradients
// and decoration so the games stay light on weak devices.
import { useCallback, useEffect, useRef, useState } from "react";
import { fmtLog10, fmtShort, type QualityMode } from "./game";
import { api } from "./api";
import {
BlackjackGame, DaifugoGame, MemoryGame, ReversiGame, SpeedGame,
} from "./cards-ui";
import {
GomokuGame, HighLowGame, MergeGame, MinesGame, OldMaidGame,
PokerGame, RhythmGame, SlotGame, WhackGame,
} from "./more-games-ui";
import {
BlocksGame, BreakoutGame, DartsGame, DiceGame, Match3Game,
MathGame, PongGame, ShootingGame, SnakeGame,
} from "./extra-games-ui";
import {
AutoSlotGame, BingoGame, HorseRaceGame, PachinkoGame,
PusherGame, RouletteGame, ScratchGame, WheelGame,
} from "./gamble-ui";
import {
BossGame, DanmakuGame, DefenseGame, SlashGame, SniperGame,
} from "./pve-ui";
import {
AirHockeyGame, BaseballGame, BilliardsGame, BoxingGame,
Connect4Game, HitBlowGame, SkiGame, SoccerPkGame,
} from "./versus-games-ui";
import { CrashGame, TightropeGame } from "./new-games-ui";
import {
PLAY_CATEGORIES, PLAY_CATEGORY, PLAY_COLLECTION, PLAY_FEES_LOG,
PLAY_GEAR, PLAY_KINDS, PLAY_PUBLISHED, PLAY_MAX_MULT, PLAY_RIVAL_LEVELS,
GAMBLE_ITEMS, GAMBLE_RARITIES, PLAY_GAMBLE_KINDS,
PLAY_RIVAL_TARGET, gambleItemBonus, gambleItemValueLog, gearEffectText,
playCollectionBonus, playRewardMult, playFeaturedKind,
PLAY_FEATURED_BONUS,
playGearById, playGearRewardBonus,
playLeague, type PlayCategoryId, type PlayKind,
type PlayRivalLevelId,
} from "./play";

export interface PlayScreenProps {
  // open straight on the 対戦アリーナ shelf (HUD/title button)
  initialVersus?: boolean;
  coins: number;
  purseLog: number; // log10 of the whole purse, past any cap
  purseText: string;
  playerId: string;
  secret: string;
  playerName: string;
  skin: string;
  onlineEnabled: boolean;
  quality: QualityMode;
  playGear: Record<string, string>;
  ownedPlayGear: string[];
  playBest: Record<string, number>;
  playPlays: Record<string, number>;
  playEarned: number;
  playRating: number;
  playWins: number;
  playLosses: number;
  playDraws: number;
  playStreak: number;
  playBestStreak: number;
  ownedPlayCollection: string[];
  gambleItems: Record<string, number>;
  ownedWeapons: string[];
  weaponLv: Record<string, number>;
  onBuyGear: (id: string) => boolean;
  onBuyGearAll: (kind: PlayKind) => number;
  onGambleDrop: (
    outcome: "win" | "lose" | "draw", ratio: number,
  ) => string[];
  onBuyCollection: (id: string) => boolean;
  onExchangeGambleItems: (onlyId?: string) => number;
  clearedCount: number;
  onSelectGear: (id: string) => void;
  // fees and prizes move as log10 end to end, so a purse
  // past the double ceiling stakes and wins at full size
  onPayFee: (kind: PlayKind, feeLog: number, allIn: boolean) => number;
  onReward: (
    kind: PlayKind, score: number, rewardLog: number,
    match: { outcome: "win" | "lose" | "draw"; rivalRating: number },
  ) => number;
  onClose: () => void;
  onOpenGamble?: () => void;
}

interface Result {
  kind: PlayKind;
  feeLog: number;
  score: number;
  rewardLog: number;
  note: string;
  best: boolean;
  rankText: string;
  matchText: string;
}

interface Rival {
  name: string;
  score: number;
  rating: number;
  online: boolean;
  winMul: number; // prize multiplier for beating this rival
}

const W = 720;
const H = 420;

// a mark per game so the shelf reads at a glance
const KIND_SYMBOL: Record<string, string> = {
  defense: "盾", boss: "鬼", danmaku: "弾", sniper: "的", slash: "剣",
  connect4: "●", airhockey: "◎", baseball: "球", soccerpk: "蹴",
  boxing: "拳", billiards: "玉", ski: "旗", hitblow: "数",
  crash: "墜", tightrope: "綱",
  fishing: "釣", archery: "弓", golf: "穴", bowling: "瓶", crane: "掴",
  stack: "積", speed: "札", memory: "憶", daifugo: "富", blackjack: "21",
  reversi: "白", maze: "迷", poker: "♠", oldmaid: "婆", highlow: "⇅",
  gomoku: "五", slot: "★", whack: "叩", rhythm: "♪", merge: "合",
  mines: "雷", breakout: "崩", snake: "蛇", blocks: "落", darts: "矢",
  pong: "跳", shooting: "撃", math: "算", dice: "⚄",
};

// reward count-up: the prize number visibly jumps instead
// of appearing finished (log-space so huge fees count too)
function CountUpCoins(props: { valueLog: number; perf: boolean }) {
  const [shownLog, setShownLog] = useState(-1);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - t0) / 800);
      const eased = 1 - Math.pow(1 - t, 3);
      setShownLog(props.valueLog < 0 ? -1 : props.valueLog * eased);
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [props.valueLog]);
  return <>{shownLog < 0 ? "0" : fmtLog10(shownLog)}</>;
}

let playAudio: AudioContext | null = null;
function playBeep(freq: number, at: number, dur = 0.1) {
  try {
    playAudio ??= new AudioContext();
    const ctx = playAudio;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "triangle";
    gain.gain.setValueAtTime(0.07, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur);
  } catch { /* sound is decoration */ }
}
function playFanfare(win: boolean) {
  if (win) [523, 659, 784, 1047].forEach((n, i) => playBeep(n, i * 0.08, 0.15));
  else playBeep(220, 0, 0.16);
}

export function PlayScreen(props: PlayScreenProps) {
  const [tab, setTab] = useState<PlayKind>(
    props.initialVersus ? "airhockey" : "fishing",
  );
  const [category, setCategory] = useState<PlayCategoryId>(
    props.initialVersus ? "versus" : "all",
  );
  const [rivalLevel, setRivalLevel] = useState<PlayRivalLevelId>("normal");
  const [fee, setFee] = useState<number | "all">(PLAY_FEES_LOG[0] as number); // log10 stake
  const [allInAsk, setAllInAsk] = useState(false);
  const [session, setSession] = useState<
    { kind: PlayKind; feeLog: number; rival: Rival } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  // net coins won/lost since this plaza visit opened,
  // shown next to the purse so the session is always
  // readable at a glance (sign + log10 magnitude)
  const [sessionNet, setSessionNet] = useState<
    { sign: number; log: number } | null>(null);
  const [quitAsk, setQuitAsk] = useState(false);
  const [ranking, setRanking] = useState<{
    kind: PlayKind;
    entries: { rank: number; name: string; score: number; isMe: boolean; online: boolean }[];
    myRank: number;
    total: number;
  } | null>(null);
  const [rankOpen, setRankOpen] = useState(false);
  const fetchRanking = useCallback(async (kind: PlayKind) => {
    try {
      const res = await api.getPlayRanking({
        playerId: props.playerId, kind,
      });
      setRanking({
        kind,
        entries: res.entries.map((e) => ({
          rank: e.rank, name: e.name, score: e.score,
          isMe: e.isMe, online: e.online,
        })),
        myRank: res.myRank,
        total: res.total,
      });
    } catch {
      setRanking(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.playerId]);
  useEffect(() => {
    if (!session) void fetchRanking(tab);
  }, [tab, session, fetchRanking]);
  const light = props.quality === "light" || props.quality === "performance";
  const perf = props.quality === "performance";
  const def = PLAY_KINDS.find((k) => k.kind === tab) ?? (PLAY_KINDS[0] as typeof PLAY_KINDS[number]);
  const totalPlays = Object.values(props.playPlays).reduce((a, b) => a + b, 0);
  const playTitle =
    totalPlays >= 100 ? "広場の主" : totalPlays >= 30 ? "広場の名人"
    : totalPlays >= 10 ? "広場の常連" : totalPlays >= 1 ? "広場の客" : "はじめての客";
  const gearId = props.playGear[tab] ?? "";
  const gear = playGearById(gearId);

  const start = () => {
    // quality gate: unpublished games cannot start, even
    // if some stale tab state points at one
    if (!PLAY_PUBLISHED.has(tab)) return;
    if (fee === "all" && !allInAsk) {
      setAllInAsk(true);
      return;
    }
    const paidLog = props.onPayFee(
      tab, fee === "all" ? props.purseLog : fee, fee === "all");
    if (paidLog < 0) return;
    // the rival: the online fox whose best is closest to
    // yours (a fair match), else a CPU rival holding the
    // game's target score. Beating the rival pays 1.2x
    // and moves the plaza rating.
    const target = PLAY_RIVAL_TARGET[tab];
    const level = PLAY_RIVAL_LEVELS.find((l) => l.id === rivalLevel)
      ?? (PLAY_RIVAL_LEVELS[1] as typeof PLAY_RIVAL_LEVELS[number]);
    const others = ranking && ranking.kind === tab
      ? ranking.entries.filter((e) => !e.isMe && e.score > 0)
      : [];
    const myBest = props.playBest[tab] ?? 0;
    // 普通 keeps the online rival when one exists; a chosen
    // CPU strength (弱い/強い/最強) is a deliberate stake of
    // skill, so it always fields that CPU rival.
    const foe = rivalLevel === "normal" && others.length
      ? [...others].sort(
          (a, b) =>
            Math.abs(a.score - Math.max(myBest, target)) -
            Math.abs(b.score - Math.max(myBest, target)))[0]
      : undefined;
    const rival: Rival = foe
      ? {
          name: foe.name,
          score: foe.score,
          rating: Math.max(1200, Math.min(2300,
            Math.round(1300 + 400 * (foe.score / target)))),
          online: true,
          winMul: 1.2,
        }
      : {
          name: `CPUライバル（${level.name}）`,
          score: Math.round(target * level.targetMul),
          rating: level.rating,
          online: false,
          winMul: level.winMul,
        };
    playBeep(660, 0, 0.07); playBeep(880, 0.07, 0.09);
    setResult(null);
    setQuitAsk(false);
    setAllInAsk(false);
    setSession({ kind: tab, feeLog: paidLog, rival });
  };
  const startRef = useRef(start);
  startRef.current = start;
  const propsRef = useRef(props);
  propsRef.current = props;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const finish = useCallback(
    (kind: PlayKind, sessionFeeLog: number, score: number, ratio: number, note: string) => {
      const rival = sessionRef.current?.rival;
      const outcome: "win" | "lose" | "draw" = !rival ? "draw"
        : score > rival.score ? "win"
        : score < rival.score ? "lose" : "draw";
      const gearPower = playGearById(
        propsRef.current.playGear[kind] ?? "").power;
      const baseMult = playRewardMult(
        Math.min(1, ratio * playGearRewardBonus(gearPower)));
      const streakAfter = outcome === "win"
        ? propsRef.current.playStreak + 1 : 0;
      const streakBonus = outcome === "win"
        ? Math.min(0.4, Math.max(0, streakAfter - 1) * 0.08) : 0;
      const collectionBonus = playCollectionBonus(
        propsRef.current.ownedPlayCollection.length) *
        gambleItemBonus(
          Object.keys(propsRef.current.gambleItems).length);
      const drops = PLAY_GAMBLE_KINDS.includes(kind)
        ? propsRef.current.onGambleDrop(outcome, ratio) : [];
      const featured = kind === playFeaturedKind();
      const rewardMult = baseMult *
        (outcome === "win" ? (rival?.winMul ?? 1.2)
          : outcome === "draw" ? 1.05 : 1) *
        (1 + streakBonus) * collectionBonus *
        (featured ? PLAY_FEATURED_BONUS : 1);
      const rewardLog = rewardMult > 0
        ? sessionFeeLog + Math.log10(rewardMult) : -1;
      const best = score > (propsRef.current.playBest[kind] ?? 0) && score > 0;
      const delta = propsRef.current.onReward(kind, score, rewardLog, {
        outcome, rivalRating: rival?.rating ?? 1500,
      });
      const bonusText = [
        gearPower > 0 ? `道具ボーナス+${(gearPower * 4).toFixed(1)}%` : "",
        streakBonus > 0 ? `連勝ボーナス+${Math.round(streakBonus * 100)}%` : "",
        collectionBonus > 1
          ? `コレクション+${Math.round((collectionBonus - 1) * 100)}%` : "",
        featured ? "今日のおすすめ報酬1.5倍" : "",
      ].filter(Boolean).join("・");
      const dropText = drops.length > 0
        ? ` ギャンブル限定アイテム入手：${drops.join("・")}` : "";
      const matchText = (rival
        ? outcome === "win"
          ? `対戦勝利！ ${rival.name}の${rival.score.toLocaleString("ja-JP")}点を上回った（報酬${rival.winMul}倍${streakAfter >= 2 ? `・${streakAfter}連勝` : ""}${bonusText ? `・${bonusText}` : ""}） レート ${delta >= 0 ? "+" : ""}${delta}`
          : outcome === "draw"
            ? `対戦引き分け（${rival.name}と同点） レート ${delta >= 0 ? "+" : ""}${delta}`
            : `対戦敗北… ${rival.name}の${rival.score.toLocaleString("ja-JP")}点に届かなかった レート ${delta}`
        : "") + dropText;
      if (!propsRef.current.quality || propsRef.current.quality !== "performance")
        playFanfare(rewardLog >= sessionFeeLog);
      setSession(null);
      setSessionNet((prev) => {
        const dSign = rewardLog > sessionFeeLog ? 1
          : rewardLog < sessionFeeLog ? -1 : 0;
        if (dSign === 0) return prev;
        const dLog = dSign > 0
          ? rewardLog + Math.log10(1 - Math.pow(10, sessionFeeLog - rewardLog))
          : rewardLog < 0 ? sessionFeeLog
          : sessionFeeLog + Math.log10(1 - Math.pow(10, rewardLog - sessionFeeLog));
        if (!prev || prev.sign === 0) return { sign: dSign, log: dLog };
        if (prev.sign === dSign)
          return { sign: dSign, log: Math.max(prev.log, dLog) +
            Math.log10(1 + Math.pow(10, -Math.abs(prev.log - dLog))) };
        if (dLog > prev.log)
          return { sign: dSign, log: dLog +
            Math.log10(1 - Math.pow(10, prev.log - dLog)) };
        if (dLog < prev.log)
          return { sign: prev.sign, log: prev.log +
            Math.log10(1 - Math.pow(10, dLog - prev.log)) };
        return null;
      });
      setResult({ kind, feeLog: sessionFeeLog, score, rewardLog, note, best, rankText: "", matchText });
      setRankOpen(true);
      if (propsRef.current.onlineEnabled) {
        void (async () => {
          try {
            const res = await api.submitPlayScore({
              playerId: propsRef.current.playerId,
              secret: propsRef.current.secret,
              name: propsRef.current.playerName,
              skin: propsRef.current.skin,
              kind,
              score: Math.max(0, Math.floor(score)),
            });
            setResult((r) => r && r.kind === kind ? {
              ...r,
              rankText: res.accepted
                ? `オンライン ${res.total}人中 ${res.rank}位${res.isBest ? "（自己ベスト）" : ""}`
                : `オンライン登録できなかった（${res.reason}）`,
            } : r);
          } catch {
            setResult((r) => r && r.kind === kind
              ? { ...r, rankText: "オンライン登録できなかった（通信エラー）" }
              : r);
          }
          void fetchRanking(kind);
        })();
      }
    },
    [fetchRanking],
  );

  return (
    <div
      className={`cg-short-panel absolute inset-0 z-40 overflow-y-auto pb-safe pt-safe ${perf ? "bg-white text-[#102027]" : "bg-[#0d2b26] text-white"}`}
      role="dialog"
      aria-label="遊び広場（厳選40種類のコイン遊び。ライバルと対戦してレートを上げ、課金ショップでコインの道具を買い、参加費を払って遊び、得点で報酬）"
    >
      <div className="cg-short-inner mx-auto w-full max-w-3xl px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`${perf ? "text-[30px]" : "text-[26px]"} font-black leading-tight`}>
            遊び広場
          </h2>
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#102027] text-[20px] text-white" : "bg-white/15 text-[18px]"}`}>
            コイン {props.purseText}枚
          </span>
          {sessionNet && (
            <span className={`rounded-full px-3 py-1 font-black tabular-nums ${
              sessionNet.sign > 0
                ? "bg-[#2e7d32] text-white" : "bg-[#c62828] text-white"
            } ${perf ? "text-[18px]" : "text-[16px]"}`}>
              今回 {sessionNet.sign > 0 ? "+" : "-"}{fmtLog10(sessionNet.log)}枚
            </span>
          )}
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#f9a825] text-[18px] text-[#263238]" : "bg-[#f9a825] text-[16px] text-[#263238]"}`}>
            レート {props.playRating}（{playLeague(props.playRating)}）
            ・{props.playWins}勝{props.playLosses}敗{props.playDraws}分
            {props.playStreak >= 2 ? `・${props.playStreak}連勝中` : ""}
          </span>
          <span className="flex-1" />
          {!session && (
            <button
              type="button"
              aria-label="集いの広間へ戻る"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[19px] text-white" : "bg-white/15 text-[17px] text-white"}`}
              onClick={props.onClose}
            >
              広間へ戻る
            </button>
          )}
          {session && !quitAsk && (
            <button
              type="button"
              aria-label="途中でやめる（参加費は戻らず、報酬もなし）"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[19px] text-white" : "bg-white/15 text-[17px] text-white"}`}
              onClick={() => setQuitAsk(true)}
            >
              やめる
            </button>
          )}
          {session && quitAsk && (
            <>
              <span className="text-[16px] font-black">参加費は戻らないよ。本当にやめる？</span>
              <button
                type="button"
                aria-label="本当にやめて遊び広場へ戻る"
                className="rounded-full bg-[#c62828] px-4 py-2 text-[17px] font-black text-white"
                onClick={() => { setSession(null); setQuitAsk(false); }}
              >
                やめる
              </button>
              <button
                type="button"
                aria-label="やめずに続ける"
                className={`rounded-full px-4 py-2 text-[17px] font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
                onClick={() => setQuitAsk(false)}
              >
                続ける
              </button>
            </>
          )}
        </div>

        {!session && (
          <>
            {result && result.kind === tab && (
              <div
                className={`mt-3 rounded-2xl p-4 text-center ${perf ? "bg-[#fff8e1] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#fff8e1] text-[#263238]"}`}
                role="status"
              >
                <div className="text-[20px] font-black">
                  {result.note}{result.best ? " ベスト更新！" : ""}
                </div>
                <div className="mt-1 text-[18px] font-bold tabular-nums">
                  得点 {result.score.toLocaleString("ja-JP")} ・ 参加費 {fmtLog10(result.feeLog)}枚
                </div>
                <div className={`relative text-[42px] font-black tabular-nums leading-tight ${
                  result.rewardLog > result.feeLog
                    ? "dopa-pop text-[#e65100]" : "text-[#607d8b]"
                }`}>
                  {!perf && result.rewardLog > result.feeLog &&
                    Array.from({ length: 14 }, (_, i) => (
                      <span key={i} aria-hidden className="dopa-star"
                        style={{
                          left: `${(i * 61) % 100}%`,
                          animationDelay: `${(i % 5) * 0.13}s`,
                          fontSize: 15 + (i % 3) * 7,
                          color: "#f9a825",
                        }}>★</span>
                    ))}
                  {result.rewardLog > result.feeLog
                    ? <>差し引き +<CountUpCoins valueLog={result.rewardLog + Math.log10(1 - Math.pow(10, result.feeLog - result.rewardLog))} perf={perf} />枚</>
                    : result.rewardLog === result.feeLog
                      ? "差し引き ±0枚"
                      : `差し引き -${result.rewardLog < 0 ? fmtLog10(result.feeLog) : fmtLog10(result.feeLog + Math.log10(1 - Math.pow(10, result.rewardLog - result.feeLog)))}枚`}
                </div>
                <div className="text-[16px] font-bold tabular-nums opacity-75">
                  報酬 {result.rewardLog < 0 ? "0" : fmtLog10(result.rewardLog)}枚
                  {result.rewardLog > result.feeLog && (
                    <span className={`ml-2 inline-block rounded-full bg-[#c62828] px-3 py-0.5 font-black text-white ${perf ? "text-[20px]" : "dopa-pop text-[19px]"}`}>
                      参加費の{Math.pow(10, result.rewardLog - result.feeLog).toFixed(1)}倍！
                    </span>
                  )}
                  ・参加費 {fmtLog10(result.feeLog)}枚
                  ・いま {props.purseText}枚
                </div>
                {result.matchText && (
                  <div className="text-[19px] font-black text-[#2e7d32]">{result.matchText}</div>
                )}
                {result.rankText && (
                  <div className="text-[17px] font-black">{result.rankText}</div>
                )}
                <button
                  type="button"
                  aria-label={`同じ参加費${fmtLog10(result.feeLog)}枚でもう1回${def.name}を始める`}
                  disabled={props.purseLog < result.feeLog}
                  className={`mt-2 rounded-2xl bg-[#f57c00] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${perf ? "text-[23px]" : "text-[21px]"}`}
                  onClick={() => {
                    if ((PLAY_FEES_LOG as number[]).includes(result.feeLog))
                      setFee(result.feeLog);
                    setResult(null);
                    window.setTimeout(() => startRef.current(), 30);
                  }}
                >
                  もう1回！（{fmtLog10(result.feeLog)}枚）
                </button>
              </div>
            )}

            <div className="cg-play-entries mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-label="ギャンブルホールへ行く（遊び広場とは別の独立した賭け場）"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "bg-[#c62828] text-[23px] text-white" : "bg-gradient-to-r from-[#8e0000] via-[#c62828] to-[#ef6c00] text-[21px] text-white shadow-[0_10px_28px_rgba(198,40,40,0.45)]"
                }`}
                onClick={() => props.onOpenGamble?.()}
              >
                ギャンブルホールへ
                <span className={`block font-bold ${perf ? "text-[17px]" : "text-[15.5px]"}`}>
                  遊び広場とは別に独立。メインスロットは777で600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍（3連は約12%）。他の台も連勝ボーナスで跳ねる
                </span>
              </button>
              <button
                type="button"
                aria-label="PVE（武器で戦う防衛戦・ボス討伐・弾幕）を見る"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "bg-[#4a148c] text-[21px] text-white" : "bg-[#6a1b9a] text-[19px] text-white"
                }`}
                onClick={() => { setCategory("pve"); setTab("defense"); setResult(null); }}
              >
                PVE（武器で戦う）
                <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"}`}>
                  防衛戦・ボス討伐・弾幕サバイバル（持っている武器が使える）
                </span>
              </button>
              <button
                type="button"
                aria-label="対戦アリーナ（CPUと直接対決するエアホッケー・ビリヤード・バッティング・PK・卓球）を見る"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "bg-[#ad1457] text-[21px] text-white" : "bg-gradient-to-r from-[#6a1b9a] via-[#ad1457] to-[#ef6c00] text-[19px] text-white shadow-[0_10px_28px_rgba(173,20,87,0.45)]"
                }`}
                onClick={() => { setCategory("versus"); setTab("airhockey"); setResult(null); }}
              >
                対戦アリーナ
                <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"}`}>
                  エアホッケー・ビリヤード・バッティング・PK・卓球（CPUが本気で相手）
                </span>
              </button>
              <button
                type="button"
                aria-label="課金ショップへ（コインで買える道具を見る）"
                className={`rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "bg-[#f9a825] text-[20px] text-[#263238]" : "bg-[#f9a825] text-[18px] text-[#263238]"
                }`}
                onClick={() => document.getElementById("play-shop")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                課金ショップ
                <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"}`}>
                  コインで買える道具 公開中{PLAY_PUBLISHED.size}種×12段階
                </span>
              </button>
              <button
                type="button"
                aria-label="超高額コレクションへ（無量大数級のコインで買える宝物を見る）"
                className={`rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "bg-[#4a148c] text-[20px] text-white" : "bg-[#6a1b9a] text-[18px] text-white"
                }`}
                onClick={() => document.getElementById("play-collection")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                超高額コレクション
                <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"}`}>
                  無量大数〜無量大数^4級の宝物（{props.ownedPlayCollection.length}/{PLAY_COLLECTION.length}所持）
                </span>
              </button>
            </div>
            <div className="cg-play-cats mt-3 flex flex-wrap gap-2" role="group" aria-label="遊びのカテゴリ">
              {PLAY_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`カテゴリ ${c.name}`}
                  aria-pressed={category === c.id}
                  className={`rounded-full px-4 py-2 font-black ${
                    category === c.id
                      ? "bg-[#2e7d32] text-white"
                      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                  } ${perf ? "text-[19px]" : "text-[16.5px]"}`}
                  onClick={() => setCategory(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="cg-play-kinds mt-2 grid grid-cols-4 gap-2" role="tablist" aria-label="遊びの種類">
              {PLAY_KINDS.filter(
                (k) => PLAY_PUBLISHED.has(k.kind) &&
                  PLAY_CATEGORY[k.kind] !== "gamble" &&
                  (category === "all" || PLAY_CATEGORY[k.kind] === category),
              ).map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  role="tab"
                  aria-selected={tab === k.kind}
                  aria-label={`${k.name}（${k.tagline}${k.kind === playFeaturedKind() ? "・今日のおすすめ報酬1.5倍" : ""}）`}
                  className={`rounded-2xl px-2 py-3 text-center font-black leading-tight ${
                    tab === k.kind
                      ? "bg-[#f9a825] text-[#263238]"
                      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                  } ${perf ? "text-[19px]" : "text-[15.5px] sm:text-[17px]"}`}
                  onClick={() => {
                  setTab(k.kind); setResult(null);
                  window.setTimeout(() => document
                    .getElementById("play-detail")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
                }}
                >
                  <span aria-hidden className={`block ${perf ? "text-[22px]" : "text-[20px] leading-none"}`}>
                    {KIND_SYMBOL[k.kind] ?? "★"}
                  </span>
                  {k.kind === "blackjack" ? "21"
                    : k.kind === "mines" ? "地雷探し"
                    : k.kind === "highlow" ? "ハイロー"
                    : k.kind === "shooting" ? "シューティング"
                    : k.kind === "dice" ? "ダイス"
                    : k.name.replace("星屑", "").replace("星", "")}
                  <span className={`hidden font-bold sm:block ${perf ? "text-[15px]" : "text-[13.5px]"} opacity-80`}>
                    {k.tagline}
                  </span>
                  {k.kind === playFeaturedKind() && (
                    <span className="mt-0.5 block rounded-full bg-[#c62828] px-1 py-px text-[12px] font-black text-white">
                      今日のおすすめ 報酬1.5倍
                    </span>
                  )}
                </button>
              ))}
            </div>

            <p id="play-detail" className={`mt-3 scroll-mt-3 font-bold leading-snug ${perf ? "text-[19px]" : "text-[17px]"}`}>
              {def.how}
            </p>
            <p className={`mt-1 font-bold tabular-nums ${perf ? "text-[17px]" : "text-[15.5px]"} opacity-85`}>
              ベスト {((props.playBest[tab] ?? 0)).toLocaleString("ja-JP")}点 ・
              遊んだ回数 {props.playPlays[tab] ?? 0}回 ・
              報酬は得点次第で最大 参加費×{PLAY_MAX_MULT}
            </p>
            <p className={`mt-1 font-bold tabular-nums ${perf ? "text-[17px]" : "text-[15.5px]"} opacity-85`}>
              広場の記録：合計 {totalPlays}回 ・ 報酬合計 {fmtShort(props.playEarned)}枚 ・
              称号「{playTitle}」
            </p>
            <div className={`mt-2 rounded-2xl p-3 font-black leading-snug ${perf ? "bg-[#fff8e1] text-[18px] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/20 text-[16.5px]"}`}>
              対戦：ライバルより高得点で勝ち。勝てば報酬アップ＆レート上昇、
              連勝でさらにボーナス（最大+40%）、負ければレート下降。
              いまのレート {props.playRating}（{playLeague(props.playRating)}）
              {props.playStreak >= 1 ? `・${props.playStreak}連勝中` : ""}
              {props.playBestStreak >= 2 ? `（最高${props.playBestStreak}連勝）` : ""}
              <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="CPUライバルの強さ">
                <span>ライバルの強さ：</span>
                {PLAY_RIVAL_LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-label={`ライバル ${l.name}（目標${Math.round(PLAY_RIVAL_TARGET[tab] * l.targetMul).toLocaleString("ja-JP")}点・勝てば報酬${l.winMul}倍）`}
                    aria-pressed={rivalLevel === l.id}
                    className={`rounded-full px-4 py-2 font-black tabular-nums ${
                      rivalLevel === l.id
                        ? "bg-[#c62828] text-white"
                        : perf ? "bg-white text-[#102027] ring-2 ring-[#90a4ae]" : "bg-white/15 text-white"
                    } ${perf ? "text-[19px]" : "text-[16.5px]"}`}
                    onClick={() => setRivalLevel(l.id)}
                  >
                    {l.name} {Math.round(PLAY_RIVAL_TARGET[tab] * l.targetMul).toLocaleString("ja-JP")}点
                  </button>
                ))}
              </div>
              <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-85`}>
                普通はオンラインの狐のベスト記録が相手（いなければCPU普通）。
                強い・最強のCPUに勝つと報酬1.7倍・2.2倍とレートも大きく上がる
              </p>
            </div>
            <div className="mt-3">
              <div className={`font-black ${perf ? "text-[19px]" : "text-[17px]"}`}>参加費</div>
              <div className="mt-1 flex flex-wrap gap-2">
                {PLAY_FEES_LOG.filter((f, i) =>
                  f <= props.purseLog || fee === f ||
                  i === PLAY_FEES_LOG.findIndex((x) => x > props.purseLog),
                ).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-label={`参加費${fmtLog10(f)}枚`}
                    aria-pressed={fee === f}
                    className={`rounded-full px-4 py-2 font-black tabular-nums ${
                      fee === f
                        ? "bg-[#2e7d32] text-white"
                        : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                    } ${perf ? "text-[20px]" : "text-[18px]"}`}
                    onClick={() => { setFee(f); setAllInAsk(false); }}
                  >
                    {fmtLog10(f)}枚
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={`全ベット（所持コイン全部を参加費にする。確認あり）`}
                  aria-pressed={fee === "all"}
                  className={`rounded-full px-4 py-2 font-black tabular-nums ${
                    fee === "all"
                      ? "bg-[#c62828] text-white"
                      : perf ? "bg-[#ffcdd2] text-[#b71c1c]" : "bg-[#c62828]/35 text-[#ffcdd2]"
                  } ${perf ? "text-[20px]" : "text-[18px]"}`}
                  onClick={() => { setFee("all"); setAllInAsk(false); }}
                >
                  全ベット
                </button>
              </div>
              {fee === "all" && allInAsk ? (
                <div
                  className={`mt-3 rounded-2xl p-4 ${perf ? "bg-[#ffebee] text-[#102027] ring-2 ring-[#c62828]" : "bg-[#c62828]/25"}`}
                  role="alertdialog"
                  aria-label="全ベットの確認"
                >
                  <p className={`font-black leading-snug ${perf ? "text-[21px]" : "text-[19px]"}`}>
                    所持コイン全部 {props.purseText}枚を
                    {def.name}の参加費にするよ。
                    得点が低ければ、コインはほぼ0枚になる。
                    報酬は最大で参加費×{PLAY_MAX_MULT}。
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      aria-label={`本当に全ベットで${def.name}を始める`}
                      className={`flex-1 rounded-2xl bg-[#c62828] py-4 font-black text-white ${perf ? "text-[24px]" : "text-[21px]"}`}
                      onClick={start}
                    >
                      本当に全ベットする
                    </button>
                    <button
                      type="button"
                      aria-label="全ベットをやめる"
                      className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[21px] text-white" : "bg-white/15 text-[19px] text-white"}`}
                      onClick={() => setAllInAsk(false)}
                    >
                      やめる
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={fee === "all"
                    ? `${def.name}の全ベット（${props.purseText}枚）を確認する`
                    : `${def.name}を参加費${fmtLog10(fee)}枚で始める`}
                  disabled={fee === "all" ? props.purseLog < 0 : props.purseLog < fee}
                  className={`mt-3 w-full rounded-2xl py-4 font-black ${
                    (fee === "all" ? props.purseLog < 0 : props.purseLog < fee)
                      ? "bg-[#90a4ae] text-white"
                      : fee === "all"
                        ? "bg-[#c62828] text-white active:scale-[0.99]"
                        : "bg-[#f57c00] text-white active:scale-[0.99]"
                  } ${perf ? "text-[26px]" : "text-[23px]"}`}
                  onClick={start}
                >
                  {fee === "all"
                    ? props.purseLog < 0
                      ? "コインが0枚では全ベットできない"
                      : `全ベット ${props.purseText}枚で${def.name}（確認へ）`
                    : props.purseLog < fee
                      ? `コインが足りない（参加費 ${fmtLog10(fee)}枚）・まずアスレを周回して貯めよう`
                      : `参加費 ${fmtLog10(fee)}枚で${def.name}を始める`}
                </button>
              )}
              <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
                途中でやめると参加費は戻らない。道具は転生しても残る
              </p>
            </div>
            <div className={`mt-2 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10"}`}>
              <button
                type="button"
                aria-expanded={rankOpen}
                aria-label={`${def.name}のオンラインランキングを${rankOpen ? "閉じる" : "開く"}`}
                className={`w-full text-left font-black ${perf ? "text-[19px]" : "text-[17px]"}`}
                onClick={() => setRankOpen((v) => !v)}
              >
                オンライン対戦ランキング（{def.name}）
                {ranking && ranking.kind === tab
                  ? ranking.myRank > 0
                    ? ` ・ あなたは${ranking.total}人中${ranking.myRank}位`
                    : ` ・ ${ranking.total}人が参加中`
                  : ""}
                {rankOpen ? " ▲" : " ▼"}
              </button>
              {rankOpen && (
                ranking && ranking.kind === tab && ranking.entries.length > 0 ? (
                  <ol className="mt-2 grid gap-1">
                    {ranking.entries.slice(0, 10).map((e) => (
                      <li
                        key={e.rank}
                        className={`flex items-baseline gap-2 rounded-xl px-3 py-1.5 font-bold tabular-nums ${
                          e.isMe ? "bg-[#f9a825] text-[#263238]" : ""
                        } ${perf ? "text-[18px]" : "text-[16px]"}`}
                      >
                        <span className="w-10 shrink-0 font-black">{e.rank}位</span>
                        <span className="min-w-0 flex-1 truncate">
                          {e.name}{e.isMe ? "（あなた）" : ""}{e.online ? " ●" : ""}
                        </span>
                        <span className="font-black">{e.score.toLocaleString("ja-JP")}点</span>
                      </li>
                    ))}
                    {ranking.myRank > 10 && (
                      <li className={`px-3 py-1 font-bold ${perf ? "text-[17px]" : "text-[15.5px]"}`}>
                        あなたは{ranking.myRank}位。上の人を抜かそう
                      </li>
                    )}
                  </ol>
                ) : (
                  <p className={`mt-2 font-bold ${perf ? "text-[17px]" : "text-[15.5px]"}`}>
                    {props.onlineEnabled
                      ? "まだ記録がない。遊んで最初の記録を作ろう"
                      : "オンラインがオフのためランキングは表示できない"}
                  </p>
                )
              )}
            </div>

            <div className="mt-4" id="play-shop">
              <div className={`font-black ${perf ? "text-[19px]" : "text-[17px]"}`}>
                課金ショップ（コインで買う道具・いま：{gear.name} 強さ{gear.power}）
              </div>
              {(() => {
                const unowned = PLAY_GEAR.filter(
                  (g) => g.kind === tab &&
                    !props.ownedPlayGear.includes(g.id));
                const affordable = unowned.filter(
                  (g) => g.price <= 0 ||
                    props.purseLog >= Math.log10(g.price));
                if (unowned.length === 0) return null;
                return (
                  <button
                    type="button"
                    aria-label={affordable.length > 0
                      ? `${def.name}の道具を買えるだけ一気に買う（${affordable.length}個まで）`
                      : `${def.name}の道具はまだ買えない`}
                    disabled={affordable.length === 0}
                    className={`mt-2 w-full rounded-2xl bg-[#f9a825] py-3 font-black tabular-nums text-[#263238] active:scale-[0.99] disabled:opacity-40 ${perf ? "text-[21px]" : "text-[19px]"}`}
                    onClick={() => props.onBuyGearAll(tab)}
                  >
                    買えるだけ一気に買う（残り{unowned.length}個）
                  </button>
                );
              })()}
              <p className={`mt-1 font-bold leading-snug ${perf ? "text-[17px]" : "text-[15.5px]"} opacity-90`}>
                いまの効果：{gearEffectText(tab, gear.power)}
                ・報酬+{(gear.power * 4).toFixed(1)}%
                （道具の強さ1ごとに報酬+4%）
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PLAY_GEAR.filter((g) => g.kind === tab).map((g) => {
                  const owned = props.ownedPlayGear.includes(g.id);
                  const equipped = gearId === g.id;
                  const afford = g.price <= 0 || props.purseLog >= Math.log10(g.price);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={equipped || (!owned && !afford)}
                      aria-label={
                        equipped ? `${g.name}（装備中）`
                        : owned ? `${g.name}に持ち替える`
                        : `${g.name}を${fmtShort(g.price)}枚で買う（${g.desc}）`
                      }
                      className={`rounded-2xl p-3 text-left ${
                        equipped
                          ? "bg-[#2e7d32] text-white"
                          : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                      } ${!owned && !afford ? "opacity-55" : ""}`}
                      onClick={() => {
                        if (owned) props.onSelectGear(g.id);
                        else props.onBuyGear(g.id);
                      }}
                    >
                      <span className={`block font-black leading-tight ${perf ? "text-[20px]" : "text-[18px]"}`}>
                        {g.name}
                        {equipped ? "（装備中）" : ""}
                      </span>
                      <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-85`}>
                        {g.desc}
                      </span>
                      <span className={`mt-1 block font-black leading-snug ${perf ? "text-[16.5px]" : "text-[15px]"}`}>
                        強さ{g.power}・効果：{gearEffectText(g.kind, g.power)}
                        ・報酬+{(g.power * 4).toFixed(1)}%
                        {equipped
                          ? "（いまの効果）"
                          : g.power > gear.power
                            ? `（いまより報酬+${((g.power - gear.power) * 4).toFixed(1)}%）`
                            : g.power < gear.power
                              ? `（いまより報酬-${((gear.power - g.power) * 4).toFixed(1)}%）`
                              : ""}
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-3 py-1 font-black tabular-nums ${
                        owned ? "bg-black/15"
                        : afford ? "bg-[#f9a825] text-[#263238]"
                        : "bg-black/20"
                      } ${perf ? "text-[19px]" : "text-[17px]"}`}>
                        {owned ? (equipped ? "使っている" : "持ち替える")
                          : afford ? `買う ${fmtShort(g.price)}枚`
                          : `${fmtShort(g.price)}枚（あと${fmtShort(g.price - props.coins)}枚）`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4" id="play-collection">
              <div className={`font-black ${perf ? "text-[19px]" : "text-[17px]"}`}>
                超高額コレクション（無量大数級のコインで買う宝物・
                {props.ownedPlayCollection.length}/{PLAY_COLLECTION.length}所持・
                報酬+{props.ownedPlayCollection.length * 3}%）
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PLAY_COLLECTION.map((c) => {
                  const owned = props.ownedPlayCollection.includes(c.id);
                  const afford = props.purseLog >= Math.log10(c.price);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={owned || !afford}
                      aria-label={
                        owned ? `${c.name}（所持している）`
                        : `${c.name}を${fmtShort(c.price)}枚で買う（${c.desc}）`
                      }
                      className={`rounded-2xl p-3 text-left ${
                        owned
                          ? "bg-[#4a148c] text-white"
                          : perf ? "bg-[#f3e5f5] text-[#102027]" : "bg-[#6a1b9a]/35 text-white"
                      } ${!owned && !afford ? "opacity-60" : ""}`}
                      onClick={() => props.onBuyCollection(c.id)}
                    >
                      <span className={`block font-black leading-tight ${perf ? "text-[20px]" : "text-[18px]"}`}>
                        {c.name}{owned ? "（所持）" : ""}
                      </span>
                      <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-85`}>
                        {c.desc}・転生しても残る
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-3 py-1 font-black tabular-nums ${
                        owned ? "bg-white/20"
                        : afford ? "bg-[#f9a825] text-[#263238]"
                        : "bg-black/20"
                      } ${perf ? "text-[19px]" : "text-[17px]"}`}>
                        {owned ? "手に入れた"
                          : afford ? `買う ${fmtShort(c.price)}枚`
                          : `${fmtShort(c.price)}枚（あと${fmtShort(c.price - props.coins)}枚）`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <details className={`mt-4 rounded-2xl p-3 ${perf ? "bg-[#fff8e1] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/15"}`}>
              <summary
                className={`cursor-pointer font-black ${perf ? "text-[19px]" : "text-[17px]"}`}
                aria-label="ギャンブル限定アイテム一覧を開く"
              >
                ギャンブル限定アイテム（{Object.keys(props.gambleItems).length}/{GAMBLE_ITEMS.length}種・
                報酬+{(Object.keys(props.gambleItems).length * 0.3).toFixed(1)}%）
              </summary>
              <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-85`}>
                ギャンブルで勝ったり高得点を出すと落ちる。売っていない。
                1種ごとに広場の報酬+0.3%、転生しても残る。
                余った分（2個目から）はコインに交換できる。各1個は残るのでボーナスは減らない
              </p>
              <button
                type="button"
                aria-label="限定アイテムの余りを全部コインに交換する"
                className={`mt-2 rounded-full px-4 py-2 font-black ${perf ? "bg-[#f9a825] text-[18px] text-[#263238]" : "bg-[#f9a825] text-[16.5px] text-[#263238]"}`}
                onClick={() => props.onExchangeGambleItems()}
              >
                余りを全部コインに交換
              </button>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {GAMBLE_ITEMS.map((item) => {
                  const count = props.gambleItems[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl px-3 py-2 font-bold ${
                        count > 0
                          ? perf ? "bg-white" : "bg-white/15"
                          : "opacity-45"
                      } ${perf ? "text-[16px]" : "text-[14.5px]"}`}
                    >
                      <span className="font-black">
                        [{GAMBLE_RARITIES[item.rarity]}]
                      </span>{" "}
                      {count > 0 ? `${item.name} ×${count}` : "？？？"}
                      {count > 1 && (
                        <button
                          type="button"
                          aria-label={`${item.name}の余り${count - 1}個をコインに交換する`}
                          className="ml-2 rounded-full bg-[#2e7d32] px-3 py-1 text-[13.5px] font-black text-white"
                          onClick={() => props.onExchangeGambleItems(item.id)}
                        >
                          余り{count - 1}個を{fmtLog10(gambleItemValueLog(item.rarity, props.clearedCount) + Math.log10(count - 1))}枚に交換
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>

          </>
        )}

        {session && (
          <p className={`mt-3 rounded-2xl p-3 text-center font-black tabular-nums ${perf ? "bg-[#fff8e1] text-[20px] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/25 text-[18px]"}`} role="status">
            対戦相手：{session.rival.name}{session.rival.online ? "（オンライン）" : ""}
            ・目標 {session.rival.score.toLocaleString("ja-JP")}点を超えれば勝ち
            （報酬{session.rival.winMul}倍・レート上昇）
          </p>
        )}
        {session?.kind === "fishing" && (
          <FishingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("fishing", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "archery" && (
          <ArcheryGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("archery", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "golf" && (
          <GolfGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("golf", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "bowling" && (
          <BowlingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("bowling", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "crane" && (
          <CraneGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("crane", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "stack" && (
          <StackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("stack", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "speed" && (
          <SpeedGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("speed", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "memory" && (
          <MemoryGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("memory", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "daifugo" && (
          <DaifugoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("daifugo", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "blackjack" && (
          <BlackjackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("blackjack", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "reversi" && (
          <ReversiGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("reversi", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "maze" && (
          <MazeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("maze", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "poker" && (
          <PokerGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("poker", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "oldmaid" && (
          <OldMaidGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("oldmaid", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "highlow" && (
          <HighLowGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("highlow", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "gomoku" && (
          <GomokuGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("gomoku", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "slot" && (
          <SlotGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("slot", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "whack" && (
          <WhackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("whack", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "rhythm" && (
          <RhythmGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("rhythm", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "merge" && (
          <MergeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("merge", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "mines" && (
          <MinesGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("mines", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "breakout" && (
          <BreakoutGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("breakout", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "snake" && (
          <SnakeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("snake", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "blocks" && (
          <BlocksGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("blocks", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "match3" && (
          <Match3Game
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("match3", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "darts" && (
          <DartsGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("darts", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "pong" && (
          <PongGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("pong", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "shooting" && (
          <ShootingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("shooting", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "math" && (
          <MathGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("math", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "dice" && (
          <DiceGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("dice", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "autoslot" && (
          <AutoSlotGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("autoslot", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "pachinko" && (
          <PachinkoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("pachinko", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "roulette" && (
          <RouletteGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("roulette", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "horserace" && (
          <HorseRaceGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("horserace", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "wheel" && (
          <WheelGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("wheel", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "pusher" && (
          <PusherGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("pusher", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "scratch" && (
          <ScratchGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("scratch", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "bingo" && (
          <BingoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("bingo", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "defense" && (
          <DefenseGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            onFinish={(score, ratio, note) => finish("defense", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "boss" && (
          <BossGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            onFinish={(score, ratio, note) => finish("boss", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "danmaku" && (
          <DanmakuGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            onFinish={(score, ratio, note) => finish("danmaku", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "sniper" && (
          <SniperGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            onFinish={(score, ratio, note) => finish("sniper", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "slash" && (
          <SlashGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            onFinish={(score, ratio, note) => finish("slash", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "connect4" && (
          <Connect4Game
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("connect4", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "airhockey" && (
          <AirHockeyGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("airhockey", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "baseball" && (
          <BaseballGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("baseball", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "soccerpk" && (
          <SoccerPkGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("soccerpk", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "boxing" && (
          <BoxingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("boxing", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "billiards" && (
          <BilliardsGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("billiards", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "ski" && (
          <SkiGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("ski", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "hitblow" && (
          <HitBlowGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("hitblow", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "crash" && (
          <CrashGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("crash", session.feeLog, score, ratio, note)}
          />
        )}
        {session?.kind === "tightrope" && (
          <TightropeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish("tightrope", session.feeLog, score, ratio, note)}
          />
        )}
      </div>
    </div>
  );
}

// ---------- shared bits ----------

function Bar(props: { label: string; value: number; color: string; perf: boolean }) {
  const v = Math.max(0, Math.min(100, props.value));
  return (
    <div className="flex items-center gap-2">
      <span className={`w-24 shrink-0 font-black ${props.perf ? "text-[18px]" : "text-[16px]"}`}>
        {props.label}
      </span>
      <div className={`h-6 flex-1 overflow-hidden rounded-full ${props.perf ? "bg-[#cfd8dc]" : "bg-white/20"}`}>
        <div className="h-full rounded-full" style={{ width: `${v}%`, background: props.color }} />
      </div>
      <span className={`w-14 shrink-0 text-right font-black tabular-nums ${props.perf ? "text-[18px]" : "text-[16px]"}`}>
        {Math.round(v)}
      </span>
    </div>
  );
}

interface GameProps {
  light: boolean;
  perf: boolean;
  power: number;
  fee: number;
  onFinish: (score: number, ratio: number, note: string) => void;
}

// ---------- 星屑釣り ----------

type FishPhase = "ready" | "waiting" | "bite" | "reel" | "caught" | "escaped";

const FISH_KINDS = [
  { name: "星屑フナ", pts: 100, color: "#90caf9", size: 34 },
  { name: "銀鱗アユ", pts: 180, color: "#eceff1", size: 42 },
  { name: "虹鱗ニジマス", pts: 240, color: "#f48fb1", size: 46 },
  { name: "金鱗コイ", pts: 300, color: "#ffd54f", size: 52 },
  { name: "深海アンコウ", pts: 420, color: "#4db6ac", size: 58 },
  { name: "星冠マグロ", pts: 500, color: "#ba68c8", size: 64 },
] as const;

// three fishing spots, picked per round: the pond is
// gentle, the river bites fast, the sea hides the big
// ones but the strike window is tight
const FISH_SPOTS = [
  { name: "星屑の池", sky: "#0b3550", water: "#1565c0", windowMul: 1.15,
    table: [52, 30, 10, 6, 0, 2] },
  { name: "月影の川", sky: "#123524", water: "#1b7a6b", windowMul: 0.85,
    table: [34, 30, 20, 10, 2, 4] },
  { name: "星冠の海", sky: "#1a2340", water: "#0d47a1", windowMul: 0.72,
    table: [22, 24, 18, 18, 12, 6] },
] as const;

function FishingGame({ light, perf, power, fee, onFinish }: GameProps) {
  const spotRef = useRef(
    FISH_SPOTS[Math.floor(Math.random() * FISH_SPOTS.length)] ?? FISH_SPOTS[0],
  );
  const spot = spotRef.current;
  const st = useRef({
    phase: "ready" as FishPhase,
    fishIndex: 0,
    score: 0,
    caught: [] as string[],
    biteAt: 0,
    biteStart: 0,
    window: 0.6,
    reaction: 0,
    fish: 0,
    progress: 0,
    tension: 30,
    overT: 0,
    reelT: 0,
    goodT: 0,
    holding: false,
    phaseT: 0,
    done: false,
    msg: `${spot.name}。投げて、浮きが沈むのを待とう`,
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // the finish callback arrives as a fresh inline arrow on
  // every HUD render; keeping it in a ref stops the frame
  // loop effect from restarting (and starving) each render
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const nextFish = useCallback(() => {
    const s = st.current;
    s.fishIndex += 1;
    if (s.fishIndex >= 3) {
      if (!s.done) {
        s.done = true;
        const note = s.caught.length
          ? `${s.caught.join("・")}を釣り上げた！`
          : "一匹も釣れなかった…";
        finishRef.current(s.score, s.score / 1050, note);
      }
      return;
    }
    s.phase = "ready";
    s.msg = `${s.fishIndex + 1}匹目。投げよう`;
  }, []);

  const press = useCallback(() => {
    const s = st.current;
    const now = performance.now() / 1000;
    if (s.phase === "ready") {
      s.phase = "waiting";
      s.biteAt = now + 0.9 + Math.random() * 1.8;
      s.msg = "浮きを見て…沈んだらすぐ合わせる";
    } else if (s.phase === "waiting") {
      s.phase = "escaped";
      s.phaseT = now;
      s.msg = "早合わせ！逃げられた";
    } else if (s.phase === "bite") {
      s.reaction = now - s.biteStart;
      // the spot's table, tilted toward the big fish by
      // better gear
      const weights = spot.table.map((w, i) =>
        w > 0 ? w * (1 + power * 0.3 * i) : 0);
      const total = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * total;
      s.fish = 0;
      for (let i = 0; i < weights.length; i++) {
        roll -= weights[i] as number;
        if (roll <= 0) { s.fish = i; break; }
      }
      s.phase = "reel";
      s.progress = 0;
      s.tension = 35;
      s.overT = 0;
      s.reelT = 0;
      s.goodT = 0;
      s.msg = "かかった！長押しで巻いて、張りすぎたら離す";
    }
  }, [power, spot]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // one clock for press and frame alike: mixing the rAF
      // timestamp with performance.now() froze the bite
      // timer in environments where their origins differ
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.05, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      const now = nowMs / 1000;
      if (s.phase === "waiting" && now >= s.biteAt) {
        s.phase = "bite";
        s.biteStart = now;
        s.window = (0.55 + power * 0.16) * spot.windowMul;
        s.msg = "いまだ！合わせろ！";
      } else if (s.phase === "bite" && now - s.biteStart > s.window) {
        s.phase = "escaped";
        s.phaseT = now;
        s.msg = "合わせが遅れた…逃げられた";
      } else if (s.phase === "reel") {
        s.reelT += dt;
        const pull = 0.55 + 0.45 * Math.sin(s.reelT * 2.6 + s.fishIndex * 2);
        const surge = Math.sin(s.reelT * 0.9 + 1.3) > 0.82 ? 0.7 : 0;
        if (s.holding) {
          s.progress += (22 + power * 4.5) * dt * (s.tension > 88 ? 0.35 : 1);
          s.tension += (24 + (pull + surge) * 20 - power * 5) * dt;
        } else {
          s.tension -= 52 * dt;
          s.progress = Math.max(0, s.progress - 2.6 * dt);
        }
        s.tension = Math.max(0, Math.min(100, s.tension));
        if (s.tension >= 35 && s.tension <= 82) s.goodT += dt;
        if (s.tension >= 100) {
          s.overT += dt;
          if (s.overT > 0.4) {
            s.phase = "escaped";
            s.phaseT = now;
            s.msg = "糸が切れた！張りすぎだ";
          }
        } else s.overT = Math.max(0, s.overT - dt * 2);
        if (s.phase === "reel" && s.progress >= 100) {
          const kind = FISH_KINDS[s.fish] ?? FISH_KINDS[0];
          const reactionBonus = Math.round(50 * Math.max(0, 1 - s.reaction / s.window));
          const controlBonus = Math.round(50 * Math.min(1, s.goodT / Math.max(1, s.reelT)));
          const pts = kind.pts + reactionBonus + controlBonus;
          s.score += pts;
          s.caught.push(kind.name);
          s.phase = "caught";
          s.phaseT = now;
          s.msg = `${kind.name}を釣り上げた！ +${pts}点`;
        } else if (s.phase === "reel" && s.reelT > 16) {
          s.phase = "escaped";
          s.phaseT = now;
          s.msg = "粘り負け…逃げられた";
        }
      } else if ((s.phase === "caught" || s.phase === "escaped") && now - s.phaseT > 1.6) {
        nextFish();
      }
      drawFishing(canvasRef.current, s, light, now, spot);
      const key = `${s.phase}|${s.msg}|${s.score}|${s.fishIndex}|${Math.round(s.progress)}|${Math.round(s.tension)}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power, nextFish, spot]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!e.repeat) press();
      st.current.holding = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") st.current.holding = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [press]);

  const s = st.current;
  const btnLabel =
    s.phase === "ready" ? "投げる"
    : s.phase === "waiting" ? "待つ…（押すと早合わせ）"
    : s.phase === "bite" ? "合わせる！"
    : s.phase === "reel" ? "長押しで巻く（離すと緩む）"
    : "…";
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑釣り（{spot.name}）{Math.min(3, s.fishIndex + 1)}匹目 / 3匹</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full rounded-2xl"
        aria-label="釣り場の絵。浮きが沈んだら合わせ、長押しと離しで糸の張りを保ちながら巻き取る"
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      {s.phase === "reel" && (
        <div className="grid gap-1.5">
          <Bar label="巻き取り" value={s.progress} color="#66bb6a" perf={perf} />
          <Bar
            label="糸の張り" value={s.tension} perf={perf}
            color={s.tension > 88 ? "#e53935" : s.tension >= 35 ? "#ffb300" : "#90caf9"}
          />
        </div>
      )}
      <button
        type="button"
        aria-label={btnLabel}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.phase === "bite" ? "bg-[#e53935]" : "bg-[#0277bd]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => { e.preventDefault(); press(); st.current.holding = true; }}
        onPointerUp={() => { st.current.holding = false; }}
        onPointerLeave={() => { st.current.holding = false; }}
        onPointerCancel={() => { st.current.holding = false; }}
      >
        {btnLabel}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        スペースキーでも同じ操作。張りが赤いまま続けると糸が切れる
      </p>
    </div>
  );
}

function drawFishing(
  cv: HTMLCanvasElement | null,
  s: { phase: FishPhase; fish: number; progress: number; tension: number },
  light: boolean, t: number,
  spot: (typeof FISH_SPOTS)[number],
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#e3f2fd" : spot.sky;
  ctx.fillRect(0, 0, W, H);
  if (!light) {
    ctx.fillStyle = "#fff8e1";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(spot.name, W - 18, 40);
  }
  // water
  ctx.fillStyle = light ? "#90caf9" : spot.water;
  ctx.fillRect(0, 190, W, H - 190);
  if (!light) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      const y = 230 + i * 38;
      for (let x = 0; x <= W; x += 24)
        ctx.lineTo(x, y + Math.sin(x / 46 + t * 2 + i) * 4);
      ctx.stroke();
    }
  }
  // dock + fox silhouette spot
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(0, 168, 190, 22);
  ctx.fillRect(24, 190, 16, 70);
  ctx.fillRect(140, 190, 16, 70);
  // rod
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(120, 150);
  ctx.quadraticCurveTo(260, 60, 430, 92);
  ctx.stroke();
  const bobX = 470;
  const bobY = s.phase === "bite" ? 232 : 206 + Math.sin(t * 3) * 3;
  if (s.phase !== "ready") {
    ctx.strokeStyle = light ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(430, 92);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    // bobber
    ctx.fillStyle = "#e53935";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, 0, Math.PI); ctx.fill();
    if (s.phase === "bite") {
      ctx.fillStyle = "#e53935";
      ctx.font = "900 64px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("！", bobX, bobY - 42);
    }
  }
  // fish
  if (s.phase === "reel" || s.phase === "caught") {
    const kind = FISH_KINDS[s.fish] ?? FISH_KINDS[0];
    const fx = 560 - s.progress * 2.6;
    const fy = 320 - s.progress * 0.9 + Math.sin(t * 9) * 7;
    ctx.fillStyle = kind.color;
    ctx.beginPath();
    ctx.ellipse(fx, fy, kind.size, kind.size * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + kind.size * 0.85, fy);
    ctx.lineTo(fx + kind.size * 1.45, fy - kind.size * 0.5);
    ctx.lineTo(fx + kind.size * 1.45, fy + kind.size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#102027";
    ctx.beginPath();
    ctx.arc(fx - kind.size * 0.55, fy - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(430, 92);
    ctx.lineTo(fx - kind.size * 0.8, fy);
    ctx.stroke();
  }
}

// ---------- 星的当て ----------

type TargetKind = "normal" | "gold" | "balloon" | "bomb" | "star";
interface Target { x: number; y: number; vx: number; r: number; kind: TargetKind; id: number }

function ArcheryGame({ light, perf, power, fee, onFinish }: GameProps) {
  const st = useRef({
    targets: [] as Target[],
    nextId: 1,
    spawnT: 0,
    arrows: 10,
    score: 0,
    hits: 0,
    aimX: W / 2,
    aimY: H / 2,
    cool: 0,
    time: 0,
    flash: null as { x: number; y: number; text: string; until: number } | null,
    done: false,
    endAt: 0,
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const shoot = useCallback(() => {
    const s = st.current;
    const now = performance.now() / 1000;
    if (s.arrows <= 0 || now < s.cool || s.done) return;
    s.cool = now + 0.25;
    s.arrows -= 1;
    let best: Target | null = null;
    let bestD = Infinity;
    for (const tg of s.targets) {
      const d = Math.hypot(tg.x - s.aimX, tg.y - s.aimY);
      if (d <= tg.r + power * 6 && d < bestD) { best = tg; bestD = d; }
    }
    if (best && best.kind === "bomb") {
      s.score = Math.max(0, s.score - 60);
      s.flash = { x: best.x, y: best.y - best.r - 8, text: "爆弾！-60", until: now + 0.9 };
      s.targets = s.targets.filter((tg) => tg.id !== (best as Target).id);
    } else if (best) {
      const ratio = bestD / best.r;
      const base = ratio < 0.25 ? 100 : ratio < 0.55 ? 60 : ratio < 0.85 ? 30 : 15;
      const mul = best.kind === "gold" ? 3 : best.kind === "balloon" ? 2
        : best.kind === "star" ? 1.5 : 1;
      const pts = Math.round(base * mul * (1 + power * 0.09));
      s.score += pts;
      s.hits += 1;
      if (best.kind === "star") s.arrows = Math.min(12, s.arrows + 1);
      s.flash = {
        x: best.x, y: best.y - best.r - 8,
        text: best.kind === "star" ? `+${pts} 矢+1` : `+${pts}`,
        until: now + 0.8,
      };
      s.targets = s.targets.filter((tg) => tg.id !== (best as Target).id);
    } else {
      s.flash = { x: s.aimX, y: s.aimY - 24, text: "はずれ", until: now + 0.6 };
    }
    if (s.arrows <= 0) s.endAt = now + 1.1;
  }, [power]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // one clock for press and frame alike: mixing the rAF
      // timestamp with performance.now() froze the bite
      // timer in environments where their origins differ
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.05, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      const now = nowMs / 1000;
      s.time += dt;
      // keyboard aim
      const sp = 460 * dt;
      if (keys.current.has("ArrowLeft")) s.aimX -= sp;
      if (keys.current.has("ArrowRight")) s.aimX += sp;
      if (keys.current.has("ArrowUp")) s.aimY -= sp;
      if (keys.current.has("ArrowDown")) s.aimY += sp;
      s.aimX = Math.max(10, Math.min(W - 10, s.aimX));
      s.aimY = Math.max(10, Math.min(H - 10, s.aimY));
      // spawn + move targets
      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.targets.length < 4 && s.arrows > 0) {
        s.spawnT = 0.75;
        const lane = Math.floor(Math.random() * 3);
        const roll = Math.random();
        const kind: TargetKind =
          roll < 0.1 ? "gold" : roll < 0.22 ? "balloon"
          : roll < 0.32 ? "bomb" : roll < 0.4 ? "star" : "normal";
        const dir = Math.random() < 0.5 ? 1 : -1;
        const r = kind === "gold" ? 20 : kind === "balloon" ? 17
          : kind === "bomb" ? 26 : kind === "star" ? 24
          : [36, 30, 24][lane] ?? 30;
        const speed = kind === "gold" ? 215 : kind === "balloon" ? 255
          : kind === "bomb" ? 105 : kind === "star" ? 135
          : [72, 118, 168][lane] ?? 110;
        s.targets.push({
          id: s.nextId++,
          x: dir > 0 ? -50 : W + 50,
          y: [92, 202, 312][lane] ?? 202,
          vx: dir * speed * (0.85 + Math.random() * 0.4),
          r, kind,
        });
      }
      for (const tg of s.targets) tg.x += tg.vx * dt;
      s.targets = s.targets.filter((tg) => tg.x > -80 && tg.x < W + 80);
      if (!s.done && ((s.arrows <= 0 && now >= s.endAt) || s.time > 50)) {
        s.done = true;
        finishRef.current(
          s.score, s.score / 700,
          s.hits >= 8 ? `${s.hits}本命中！名手だ` : `${s.hits}本命中した`,
        );
      }
      drawArchery(canvasRef.current, s, light, now);
      const key = `${s.arrows}|${s.score}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code.startsWith("Arrow")) { e.preventDefault(); keys.current.add(e.code); }
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) shoot(); }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [shoot]);

  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    st.current.aimX = ((e.clientX - rect.left) / rect.width) * W;
    st.current.aimY = ((e.clientY - rect.top) / rect.height) * H;
  };
  const s = st.current;
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星的当て</span>
        <span>矢 {s.arrows}本</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="的当ての場。動く的を狙ってタップかクリック、または矢印キーで照準を動かしてスペースで撃つ"
        onPointerMove={aimFromPointer}
        onPointerDown={(e) => { aimFromPointer(e); shoot(); }}
      />
      <p className={`mt-2 font-bold ${perf ? "text-[18px]" : "text-[16px]"}`}>
        的をタップ／クリックで撃つ。金色3倍・風船2倍・星は矢+1、黒い爆弾は-60点。矢印キー＋スペースでも撃てる
      </p>
    </div>
  );
}

function drawArchery(
  cv: HTMLCanvasElement | null,
  s: { targets: Target[]; aimX: number; aimY: number; flash: { x: number; y: number; text: string; until: number } | null },
  light: boolean, now: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#f1f8e9" : "#17301f";
  ctx.fillRect(0, 0, W, H);
  // lanes
  ctx.strokeStyle = light ? "#c5e1a5" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  for (const y of [92, 202, 312]) {
    ctx.beginPath(); ctx.moveTo(0, y + 46); ctx.lineTo(W, y + 46); ctx.stroke();
  }
  for (const tg of s.targets) {
    if (tg.kind === "balloon") {
      ctx.fillStyle = "#ec407a";
      ctx.beginPath(); ctx.ellipse(tg.x, tg.y, tg.r * 0.85, tg.r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = light ? "#37474f" : "#eceff1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y + tg.r * 1.1);
      ctx.lineTo(tg.x + 5, tg.y + tg.r * 1.9);
      ctx.stroke();
      continue;
    }
    if (tg.kind === "bomb") {
      ctx.fillStyle = "#263238";
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffb300";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y - tg.r);
      ctx.quadraticCurveTo(tg.x + 12, tg.y - tg.r - 14, tg.x + 20, tg.y - tg.r - 8);
      ctx.stroke();
      ctx.fillStyle = "#ff7043";
      ctx.beginPath(); ctx.arc(tg.x + 21, tg.y - tg.r - 8, 5, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    if (tg.kind === "star") {
      ctx.fillStyle = "#fdd835";
      ctx.font = `900 ${tg.r * 2.2}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("★", tg.x, tg.y + tg.r * 0.78);
      continue;
    }
    const rings: [number, string][] = tg.kind === "gold"
      ? [[1, "#ffb300"], [0.66, "#ffe082"], [0.36, "#ff8f00"]]
      : [[1, "#e53935"], [0.66, "#ffffff"], [0.36, "#e53935"]];
    for (const [f, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r * f, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = tg.kind === "gold" ? "#fff8e1" : "#263238";
    ctx.beginPath(); ctx.arc(tg.x, tg.y, Math.max(4, tg.r * 0.13), 0, Math.PI * 2); ctx.fill();
  }
  if (s.flash && now < s.flash.until) {
    ctx.fillStyle = light ? "#263238" : "#ffe082";
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.flash.text, s.flash.x, s.flash.y);
  }
  // crosshair
  ctx.strokeStyle = light ? "#c62828" : "#ffd54f";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(s.aimX, s.aimY, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.aimX - 26, s.aimY); ctx.lineTo(s.aimX - 8, s.aimY);
  ctx.moveTo(s.aimX + 8, s.aimY); ctx.lineTo(s.aimX + 26, s.aimY);
  ctx.moveTo(s.aimX, s.aimY - 26); ctx.lineTo(s.aimX, s.aimY - 8);
  ctx.moveTo(s.aimX, s.aimY + 8); ctx.lineTo(s.aimX, s.aimY + 26);
  ctx.stroke();
}

// ---------- 星屑パット ----------

const GOLF_COURSES = [
  {
    name: "星屑グリーン",
    ball: [86, 332], hole: [624, 92],
    walls: [[300, 60, 26, 190], [470, 220, 26, 150]] as [number, number, number, number][],
    circles: [[392, 322, 34]] as [number, number, number][],
  },
  {
    name: "月影グリーン",
    ball: [86, 92], hole: [628, 330],
    walls: [[250, 170, 190, 26], [520, 40, 26, 170]] as [number, number, number, number][],
    circles: [[356, 316, 36]] as [number, number, number][],
  },
  {
    name: "星冠グリーン",
    ball: [360, 356], hole: [360, 66],
    walls: [[120, 190, 180, 26], [420, 190, 180, 26]] as [number, number, number, number][],
    circles: [[360, 210, 30]] as [number, number, number][],
  },
  {
    name: "渦巻きグリーン",
    ball: [70, 360], hole: [360, 210],
    walls: [[150, 90, 26, 230], [150, 90, 420, 26], [544, 90, 26, 230],
      [300, 320, 270, 26]] as [number, number, number, number][],
    circles: [[250, 230, 28]] as [number, number, number][],
  },
  {
    name: "双子岩グリーン",
    ball: [360, 368], hole: [360, 56],
    walls: [[90, 150, 150, 24], [480, 150, 150, 24],
      [90, 270, 150, 24], [480, 270, 150, 24]] as [number, number, number, number][],
    circles: [[268, 210, 34], [452, 210, 34]] as [number, number, number][],
  },
  {
    name: "ジグザググリーン",
    ball: [66, 66], hole: [654, 354],
    walls: [[0, 130, 470, 24], [250, 226, 470, 24],
      [0, 322, 380, 24]] as [number, number, number, number][],
    circles: [] as [number, number, number][],
  },
  {
    name: "池ポチャ注意グリーン",
    ball: [80, 210], hole: [640, 210],
    walls: [[330, 30, 26, 120], [330, 270, 26, 120]] as [number, number, number, number][],
    circles: [[210, 110, 30], [210, 310, 30], [500, 110, 30],
      [500, 310, 30]] as [number, number, number][],
  },
  {
    name: "十字路グリーン",
    ball: [70, 356], hole: [650, 64],
    walls: [[347, 60, 26, 300], [110, 197, 500, 26]] as [number, number, number, number][],
    circles: [[180, 300, 30], [540, 120, 30]] as [number, number, number][],
  },
  {
    name: "王冠グリーン",
    ball: [360, 372], hole: [360, 210],
    walls: [[140, 110, 180, 24], [400, 110, 180, 24],
      [140, 286, 180, 24], [400, 286, 180, 24],
      [347, 40, 26, 70]] as [number, number, number, number][],
    circles: [] as [number, number, number][],
  },
  {
    name: "三日月グリーン",
    ball: [90, 210], hole: [640, 210],
    walls: [[347, 0, 26, 150], [347, 270, 26, 150]] as [number, number, number, number][],
    circles: [[360, 210, 30], [200, 90, 26], [520, 330, 26]] as [number, number, number][],
  },
  {
    name: "階段グリーン",
    ball: [70, 370], hole: [650, 60],
    walls: [[140, 300, 220, 24], [360, 210, 220, 24],
      [140, 120, 220, 24]] as [number, number, number, number][],
    circles: [] as [number, number, number][],
  },
  {
    name: "星型グリーン",
    ball: [360, 380], hole: [360, 60],
    circles: [[360, 210, 42], [190, 140, 28], [530, 140, 28],
      [190, 290, 28], [530, 290, 28]] as [number, number, number][],
    walls: [] as [number, number, number, number][],
  },
  {
    name: "迷路グリーン",
    ball: [70, 70], hole: [650, 350],
    walls: [[170, 0, 24, 260], [330, 160, 24, 260],
      [490, 0, 24, 260]] as [number, number, number, number][],
    circles: [[250, 350, 24], [570, 80, 24]] as [number, number, number][],
  },
  {
    name: "橋グリーン",
    ball: [360, 380], hole: [360, 50],
    walls: [[0, 197, 300, 26], [420, 197, 300, 26]] as [number, number, number, number][],
    circles: [[180, 100, 30], [540, 100, 30],
      [180, 320, 30], [540, 320, 30]] as [number, number, number][],
  },
  {
    name: "四隅グリーン",
    ball: [80, 80], hole: [640, 340],
    walls: [[300, 170, 120, 24], [348, 110, 24, 140]] as [number, number, number, number][],
    circles: [[150, 320, 34], [570, 90, 34]] as [number, number, number][],
  },
  {
    name: "波グリーン",
    ball: [70, 340], hole: [650, 80],
    walls: [[200, 240, 24, 180], [360, 0, 24, 180],
      [520, 240, 24, 180]] as [number, number, number, number][],
    circles: [[280, 120, 26], [440, 310, 26]] as [number, number, number][],
  },
  {
    name: "宝島グリーン",
    ball: [100, 360], hole: [600, 90],
    walls: [[250, 150, 220, 24], [250, 150, 24, 150],
      [446, 150, 24, 150]] as [number, number, number, number][],
    circles: [[360, 330, 30]] as [number, number, number][],
  },
  {
    name: "銀河グリーン",
    ball: [70, 210], hole: [650, 210],
    walls: [[230, 60, 24, 200], [466, 160, 24, 200]] as [number, number, number, number][],
    circles: [[360, 210, 36], [130, 80, 24], [590, 340, 24]] as [number, number, number][],
  },
] as const;

function GolfGame({ light, perf, power, fee, onFinish }: GameProps) {
  const courseRef = useRef(
    GOLF_COURSES[Math.floor(Math.random() * GOLF_COURSES.length)] ?? GOLF_COURSES[0],
  );
  const course = courseRef.current;
  const st = useRef({
    x: course.ball[0] as number, y: course.ball[1] as number, vx: 0, vy: 0,
    angle: Math.atan2(course.hole[1] - course.ball[1], course.hole[0] - course.ball[0]),
    charging: false, charge: 0, chargeDir: 1,
    strokes: 0, rolling: false, sunk: false, done: false,
    msg: "角度を決めて、長押しで強さを溜めて離す",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const releaseShot = useCallback(() => {
    const s = st.current;
    if (!s.charging || s.rolling || s.done) return;
    s.charging = false;
    const speed = 130 + s.charge * 5.4;
    s.vx = Math.cos(s.angle) * speed;
    s.vy = Math.sin(s.angle) * speed;
    s.strokes += 1;
    s.rolling = true;
    s.msg = `${s.strokes}打目…`;
    s.charge = 0;
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      if (!s.rolling && !s.done) {
        if (keys.current.has("ArrowLeft")) s.angle -= 1.5 * dt;
        if (keys.current.has("ArrowRight")) s.angle += 1.5 * dt;
        if (s.charging) {
          s.charge += s.chargeDir * 95 * dt;
          if (s.charge >= 100) { s.charge = 100; s.chargeDir = -1; }
          if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
        }
      }
      if (s.rolling) {
        const steps = 4;
        const sdt = dt / steps;
        const friction = Math.max(60, 148 - power * 7);
        for (let i = 0; i < steps; i++) {
          s.x += s.vx * sdt;
          s.y += s.vy * sdt;
          const sp = Math.hypot(s.vx, s.vy);
          if (sp > 0) {
            const ns = Math.max(0, sp - friction * sdt);
            s.vx *= ns / sp;
            s.vy *= ns / sp;
          }
          const R = 11;
          if (s.x < R) { s.x = R; s.vx = Math.abs(s.vx) * 0.72; }
          if (s.x > W - R) { s.x = W - R; s.vx = -Math.abs(s.vx) * 0.72; }
          if (s.y < R) { s.y = R; s.vy = Math.abs(s.vy) * 0.72; }
          if (s.y > H - R) { s.y = H - R; s.vy = -Math.abs(s.vy) * 0.72; }
          for (const [wx, wy, ww, wh] of course.walls) {
            const cx = Math.max(wx, Math.min(wx + ww, s.x));
            const cy = Math.max(wy, Math.min(wy + wh, s.y));
            const d = Math.hypot(s.x - cx, s.y - cy);
            if (d < R && d > 0.01) {
              const nx = (s.x - cx) / d;
              const ny = (s.y - cy) / d;
              s.x = cx + nx * R;
              s.y = cy + ny * R;
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx -= 1.72 * dot * nx;
                s.vy -= 1.72 * dot * ny;
              }
            }
          }
          for (const [cx, cy, cr] of course.circles) {
            const d = Math.hypot(s.x - cx, s.y - cy);
            if (d < cr + R && d > 0.01) {
              const nx = (s.x - cx) / d;
              const ny = (s.y - cy) / d;
              s.x = cx + nx * (cr + R);
              s.y = cy + ny * (cr + R);
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx -= 1.72 * dot * nx;
                s.vy -= 1.72 * dot * ny;
              }
            }
          }
          const hd = Math.hypot(s.x - course.hole[0], s.y - course.hole[1]);
          const speedNow = Math.hypot(s.vx, s.vy);
          if (hd < 13 + power * 5 && (speedNow < 270 || hd < 6)) {
            s.sunk = true;
            s.rolling = false;
            s.x = course.hole[0];
            s.y = course.hole[1];
            break;
          }
        }
        if (s.rolling && Math.hypot(s.vx, s.vy) < 9) {
          s.rolling = false;
          s.vx = 0; s.vy = 0;
          s.angle = Math.atan2(course.hole[1] - s.y, course.hole[0] - s.x);
          if (s.strokes < 5) s.msg = `止まった。あと${5 - s.strokes}打`;
        }
        if (!s.rolling && !s.done && (s.sunk || s.strokes >= 5)) {
          s.done = true;
          const dist = Math.hypot(s.x - course.hole[0], s.y - course.hole[1]);
          const score = s.sunk
            ? [0, 1000, 800, 600, 450, 320][s.strokes] ?? 320
            : Math.max(0, Math.round((320 - dist) * 0.6));
          const note = s.sunk
            ? s.strokes === 1 ? "ホールインワン！" : `${s.strokes}打でカップイン！`
            : "カップインならず…";
          window.setTimeout(() => finishRef.current(score, score / 850, note), 900);
          s.msg = note;
        }
      }
      drawGolf(canvasRef.current, course, s, light, power);
      const key = `${s.strokes}|${Math.round(s.charge)}|${s.msg}|${s.rolling}|${s.done}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [course, light, power]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        keys.current.add(e.code);
      }
      if (e.code === "Space") {
        e.preventDefault();
        const s = st.current;
        if (!s.rolling && !s.done && !s.charging) {
          s.charging = true;
          s.charge = 0;
          s.chargeDir = 1;
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      if (e.code === "Space") releaseShot();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [releaseShot]);

  const s = st.current;
  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (s.rolling || s.charging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    s.angle = Math.atan2(py - s.y, px - s.x);
  };
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑パット（{course.name}）</span>
        <span>{s.strokes}打 / 5打</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="パットのコース。タップした方向に角度が向き、長押しで強さを溜めて離すと打つ。矢印キーでも角度を変えられる"
        onPointerDown={aimFromPointer}
        onPointerMove={(e) => { if (e.buttons > 0) aimFromPointer(e); }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="角度を左へ"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowLeft"); }}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="角度を右へ"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowRight"); }}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
        >
          →
        </button>
        <div className="flex-1">
          <Bar label="強さ" value={s.charge} color="#f57c00" perf={perf} />
        </div>
      </div>
      <button
        type="button"
        aria-label="長押しで強さを溜めて、離して打つ"
        disabled={s.rolling || s.done}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.rolling || s.done ? "bg-[#90a4ae]" : "bg-[#2e7d32]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => {
          e.preventDefault();
          if (!s.rolling && !s.done) {
            s.charging = true;
            s.charge = 0;
            s.chargeDir = 1;
          }
        }}
        onPointerUp={releaseShot}
        onPointerLeave={releaseShot}
        onPointerCancel={releaseShot}
      >
        {s.rolling ? "転がっている…" : "長押しで溜めて、離して打つ"}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        コースをタップするとその方向を向く。速すぎるとカップを跳び越える
      </p>
    </div>
  );
}

function drawGolf(
  cv: HTMLCanvasElement | null,
  course: (typeof GOLF_COURSES)[number],
  s: { x: number; y: number; angle: number; rolling: boolean; sunk: boolean; charge: number },
  light: boolean, power: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#c8e6c9" : "#2e7d32";
  ctx.fillRect(0, 0, W, H);
  if (!light) {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let i = 0; i < 6; i++) ctx.fillRect(i * 120, 0, 60, H);
  }
  ctx.fillStyle = light ? "#8d6e63" : "#5d4037";
  for (const [x, y, w, h] of course.walls) ctx.fillRect(x, y, w, h);
  for (const [x, y, r] of course.circles) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // hole + flag
  const [hx, hy] = course.hole;
  ctx.fillStyle = "#102027";
  ctx.beginPath(); ctx.arc(hx, hy, 13 + power * 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#eceff1";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 62); ctx.stroke();
  ctx.fillStyle = "#e53935";
  ctx.beginPath();
  ctx.moveTo(hx, hy - 62);
  ctx.lineTo(hx + 34, hy - 50);
  ctx.lineTo(hx, hy - 38);
  ctx.closePath();
  ctx.fill();
  // aim guide
  if (!s.rolling && !s.sunk) {
    ctx.strokeStyle = light ? "#263238" : "#ffe082";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.angle) * (90 + s.charge * 1.6),
      s.y + Math.sin(s.angle) * (90 + s.charge * 1.6));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // ball
  if (!s.sunk) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#90a4ae";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f9a825";
    ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- 星屑ボウリング ----------

const PIN_POS: [number, number][] = [
  [360, 152],
  [332, 120], [388, 120],
  [304, 88], [360, 88], [416, 88],
  [276, 56], [332, 56], [388, 56], [444, 56],
];

function BowlingGame({ light, perf, power, fee, onFinish }: GameProps) {
  const st = useRef({
    throwIdx: 0,
    score: 0,
    pins: PIN_POS.map(() => true),
    fallAt: PIN_POS.map(() => 0),
    aimX: 360,
    charging: false, charge: 0, chargeDir: 1,
    rolling: false,
    bx: 360, by: 382, vx: 0, vy: 0,
    curve: 0,
    gutter: false,
    settleAt: 0,
    done: false,
    msg: "レーンをタップして狙い、長押しで溜めて離す",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const release = useCallback(() => {
    const s = st.current;
    if (!s.charging || s.rolling || s.done) return;
    s.charging = false;
    const speed = 250 + s.charge * 4.6;
    const ang = Math.atan2(120 - 382, s.aimX - 360);
    s.vx = Math.cos(ang) * speed;
    s.vy = Math.sin(ang) * speed;
    s.bx = 360; s.by = 382;
    s.rolling = true;
    s.gutter = false;
    s.msg = "転がっている間に ← → で曲げられる";
    s.charge = 0;
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const now = nowMs / 1000;
      const s = st.current;
      if (!s.rolling && !s.done) {
        if (keys.current.has("ArrowLeft")) s.aimX = Math.max(190, s.aimX - 320 * dt);
        if (keys.current.has("ArrowRight")) s.aimX = Math.min(530, s.aimX + 320 * dt);
        if (s.charging) {
          s.charge += s.chargeDir * 85 * dt;
          if (s.charge >= 100) { s.charge = 100; s.chargeDir = -1; }
          if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
        }
      }
      if (s.rolling) {
        const curveIn =
          (keys.current.has("ArrowLeft") ? -1 : 0) +
          (keys.current.has("ArrowRight") ? 1 : 0) + s.curve;
        s.vx += curveIn * 210 * dt;
        const sp = Math.hypot(s.vx, s.vy);
        const ns = Math.max(0, sp - 118 * dt);
        if (sp > 0) { s.vx *= ns / sp; s.vy *= ns / sp; }
        s.bx += s.vx * dt;
        s.by += s.vy * dt;
        if (s.bx < 196 || s.bx > 524) s.gutter = true;
        if (!s.gutter) {
          PIN_POS.forEach(([px, py], i) => {
            if (!s.pins[i]) return;
            if (Math.hypot(s.bx - px, s.by - py) < 27 + power * 4) {
              s.pins[i] = false;
              s.fallAt[i] = now;
              s.vx += (s.bx < px ? -1 : 1) * 26;
              // the falling pin knocks the ones behind it
              PIN_POS.forEach(([qx, qy], j) => {
                if (s.pins[j] && qy < py &&
                    Math.hypot(px - qx, py - qy) < 66 + power * 10) {
                  s.pins[j] = false;
                  s.fallAt[j] = now + 0.12 + Math.abs(px - qx) / 900;
                  // and those knock theirs, one ring further
                  PIN_POS.forEach(([rx, ry], k) => {
                    if (s.pins[k] && ry < qy &&
                        Math.hypot(qx - rx, qy - ry) < 62 + power * 10 &&
                        Math.random() < 0.55 + power * 0.1) {
                      s.pins[k] = false;
                      s.fallAt[k] = now + 0.26;
                    }
                  });
                }
              });
            }
          });
        }
        if ((s.by < 16 || ns < 26) && s.settleAt === 0) s.settleAt = now + 0.9;
        if (s.settleAt > 0 && now >= s.settleAt) {
          const down = s.pins.filter((p) => !p).length;
          const pts = down * 30 + (down === 10 ? 100 : 0);
          s.score += pts;
          s.throwIdx += 1;
          s.rolling = false;
          s.settleAt = 0;
          if (s.throwIdx >= 3) {
            s.done = true;
            const note = s.score >= 900 ? "ストライク連発！広場の王者だ"
              : `${s.score}点ぶん倒した`;
            finishRef.current(s.score, s.score / 1050, note);
          } else {
            s.pins = PIN_POS.map(() => true);
            s.bx = 360; s.by = 382; s.vx = 0; s.vy = 0;
            s.msg = down === 10 ? `ストライク！ +${pts}点。次の投球`
              : s.gutter ? `ガター… +${pts}点。次の投球`
              : `${down}本倒した！ +${pts}点。次の投球`;
          }
        }
      }
      drawBowling(canvasRef.current, s, light, now);
      const key = `${s.throwIdx}|${s.score}|${Math.round(s.charge)}|${s.msg}|${s.rolling}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault(); keys.current.add(e.code);
      }
      if (e.code === "Space") {
        e.preventDefault();
        const s = st.current;
        if (!s.rolling && !s.done && !s.charging) {
          s.charging = true; s.charge = 0; s.chargeDir = 1;
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      if (e.code === "Space") release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [release]);

  const s = st.current;
  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (s.rolling || s.charging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    s.aimX = Math.max(190, Math.min(530,
      ((e.clientX - rect.left) / rect.width) * W));
  };
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑ボウリング {Math.min(3, s.throwIdx + 1)}投目 / 3投</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="ボウリングのレーン。タップで狙いを決め、長押しで強さを溜めて離して投げる。転がっている間は左右ボタンで曲げられる"
        onPointerDown={aimFromPointer}
        onPointerMove={(e) => { if (e.buttons > 0) aimFromPointer(e); }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button" aria-label="左へ曲げる（投げる前は狙いを左へ）"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowLeft"); }}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
        >←</button>
        <button
          type="button" aria-label="右へ曲げる（投げる前は狙いを右へ）"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowRight"); }}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
        >→</button>
        <div className="flex-1">
          <Bar label="強さ" value={s.charge} color="#f57c00" perf={perf} />
        </div>
      </div>
      <button
        type="button"
        aria-label="長押しで強さを溜めて、離して投げる"
        disabled={s.rolling || s.done}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.rolling || s.done ? "bg-[#90a4ae]" : "bg-[#6a1b9a]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => {
          e.preventDefault();
          if (!s.rolling && !s.done) {
            s.charging = true; s.charge = 0; s.chargeDir = 1;
          }
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        {s.rolling ? "転がっている…" : "長押しで溜めて、離して投げる"}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        弱すぎるとピンまで届かない。端に寄りすぎるとガターになる
      </p>
    </div>
  );
}

function drawBowling(
  cv: HTMLCanvasElement | null,
  s: {
    pins: boolean[]; fallAt: number[]; aimX: number; charge: number;
    rolling: boolean; bx: number; by: number; gutter: boolean;
  },
  light: boolean, now: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#eceff1" : "#263238";
  ctx.fillRect(0, 0, W, H);
  // lane + gutters
  ctx.fillStyle = light ? "#ffe0b2" : "#a1887f";
  ctx.fillRect(180, 0, 360, H);
  ctx.fillStyle = light ? "#90a4ae" : "#37474f";
  ctx.fillRect(150, 0, 30, H);
  ctx.fillRect(540, 0, 30, H);
  if (!light) {
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    for (let x = 225; x < 540; x += 45) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
  }
  // aim guide
  if (!s.rolling) {
    ctx.strokeStyle = light ? "#6a1b9a" : "#ce93d8";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(360, 382);
    ctx.lineTo(s.aimX, 382 - (382 - 120) * (0.35 + s.charge / 130));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // pins
  PIN_POS.forEach(([px, py], i) => {
    const standing = s.pins[i];
    const fall = standing ? 0 : Math.min(1, Math.max(0, (now - (s.fallAt[i] ?? 0)) / 0.35));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(fall * (px < 360 ? -1.2 : 1.2));
    ctx.globalAlpha = 1 - fall * 0.45;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e53935";
    ctx.fillRect(-10, -9, 20, 5);
    ctx.restore();
  });
  // ball
  ctx.fillStyle = s.gutter ? "#78909c" : "#4a148c";
  ctx.beginPath(); ctx.arc(s.bx, s.by, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.arc(s.bx - 6, s.by - 6, 5, 0, Math.PI * 2); ctx.fill();
}

// ---------- 星屑クレーン ----------

const PRIZE_KINDS = [
  { name: "星屑キャンディ", pts: 80, weight: 0.4, color: "#f48fb1", r: 20 },
  { name: "星のぬいぐるみ", pts: 150, weight: 0.8, color: "#90caf9", r: 26 },
  { name: "金の星", pts: 260, weight: 1.3, color: "#ffd54f", r: 24 },
  { name: "星冠", pts: 450, weight: 1.9, color: "#ba68c8", r: 28 },
] as const;

interface Prize { x: number; y: number; hx: number; hy: number; kind: number; taken: boolean }

function CraneGame({ light, perf, power, fee, onFinish }: GameProps) {
  const st = useRef({
    tries: 0,
    score: 0,
    got: [] as string[],
    clawX: 360,
    clawY: 64,
    phase: "move" as "move" | "drop" | "grab" | "lift" | "carry" | "release" | "done",
    phaseT: 0,
    target: -1,
    slipY: -1,
    prizes: Array.from({ length: 9 }, (_, i): Prize => {
      const roll = Math.random();
      const hx = 150 + (i % 5) * 118 + (Math.random() * 36 - 18);
      const hy = i < 5 ? 348 : 292;
      return {
        x: hx, y: hy, hx, hy,
        kind: roll < 0.08 ? 3 : roll < 0.3 ? 2 : roll < 0.65 ? 1 : 0,
        taken: false,
      };
    }),
    msg: "アームを動かして、景品の真上で落とす",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const drop = useCallback(() => {
    const s = st.current;
    if (s.phase !== "move") return;
    s.phase = "drop";
    s.msg = "落下中…";
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const now = nowMs / 1000;
      const s = st.current;
      if (s.phase === "move") {
        if (keys.current.has("ArrowLeft")) s.clawX -= 300 * dt;
        if (keys.current.has("ArrowRight")) s.clawX += 300 * dt;
        s.clawX = Math.max(80, Math.min(660, s.clawX));
      } else if (s.phase === "drop") {
        s.clawY += 300 * dt;
        // nearest prize under the claw decides the depth
        let best = -1;
        let bestD = 40 + power * 11;
        s.prizes.forEach((p, i) => {
          if (p.taken) return;
          const d = Math.abs(p.x - s.clawX);
          if (d < bestD) { bestD = d; best = i; }
        });
        const floorY = best >= 0 ? (s.prizes[best] as Prize).y - 8 : 372;
        if (s.clawY >= floorY) {
          s.clawY = floorY;
          s.target = best;
          s.phase = "grab";
          s.phaseT = now;
          s.msg = best >= 0 ? "掴んだ…？" : "空振り…";
          if (best >= 0) {
            const p = s.prizes[best] as Prize;
            const kind = PRIZE_KINDS[p.kind] ?? PRIZE_KINDS[0];
            const grip = 1 - bestD / (40 + power * 11);
            const slip = Math.max(0.02, Math.min(0.92,
              kind.weight * 0.34 - power * 0.16 - grip * 0.42));
            s.slipY = Math.random() < slip
              ? floorY - (0.3 + Math.random() * 0.55) * (floorY - 64) : -1;
          }
        }
      } else if (s.phase === "grab") {
        if (now - s.phaseT > 0.55) { s.phase = "lift"; s.phaseT = now; }
      } else if (s.phase === "lift") {
        s.clawY -= 215 * dt;
        const p = s.target >= 0 ? s.prizes[s.target] : undefined;
        if (p && !p.taken) {
          if (s.slipY > 0 && s.clawY <= s.slipY) {
            p.x = p.hx;
            p.y = p.hy;
            s.target = -1;
            s.slipY = -1;
            s.msg = "あっ、落とした！";
          } else {
            p.x = s.clawX;
            p.y = s.clawY + 30;
          }
        }
        if (s.clawY <= 64) {
          s.clawY = 64;
          s.phase = s.target >= 0 ? "carry" : "release";
          s.phaseT = now;
        }
      } else if (s.phase === "carry") {
        s.clawX -= 320 * dt;
        const p = s.target >= 0 ? s.prizes[s.target] : undefined;
        if (p) { p.x = s.clawX; p.y = s.clawY + 30; }
        if (s.clawX <= 84) {
          s.clawX = 84;
          if (p) {
            const kind = PRIZE_KINDS[p.kind] ?? PRIZE_KINDS[0];
            p.taken = true;
            s.score += kind.pts;
            s.got.push(kind.name);
            s.msg = `${kind.name}をゲット！ +${kind.pts}点`;
          }
          s.target = -1;
          s.phase = "release";
          s.phaseT = now;
        }
      } else if (s.phase === "release") {
        if (now - s.phaseT > 0.8) {
          s.tries += 1;
          if (s.tries >= 3) {
            s.phase = "done";
            const note = s.got.length
              ? `${s.got.join("・")}を取った！`
              : "景品は取れなかった…";
            finishRef.current(s.score, s.score / 750, note);
          } else {
            s.phase = "move";
            s.clawX = 360;
            s.msg = `${s.tries + 1}回目。真上を狙おう`;
          }
        }
      }
      drawCrane(canvasRef.current, s, light);
      const key = `${s.tries}|${s.score}|${s.phase}|${s.msg}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault(); keys.current.add(e.code);
      }
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) drop(); }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [drop]);

  const s = st.current;
  const dragClaw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (s.phase !== "move") return;
    const rect = e.currentTarget.getBoundingClientRect();
    s.clawX = Math.max(80, Math.min(660,
      ((e.clientX - rect.left) / rect.width) * W));
  };
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑クレーン {Math.min(3, s.tries + 1)}回目 / 3回</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="クレーンゲーム。ドラッグか左右ボタンでアームを動かし、景品の真上で落とすボタンで掴む"
        onPointerDown={dragClaw}
        onPointerMove={(e) => { if (e.buttons > 0) dragClaw(e); }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex gap-2">
        <button
          type="button" aria-label="アームを左へ"
          className={`flex-1 rounded-2xl py-4 font-black ${perf ? "bg-[#37474f] text-[26px] text-white" : "bg-white/15 text-[24px] text-white"}`}
          onPointerDown={() => keys.current.add("ArrowLeft")}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
        >←</button>
        <button
          type="button" aria-label="アームを右へ"
          className={`flex-1 rounded-2xl py-4 font-black ${perf ? "bg-[#37474f] text-[26px] text-white" : "bg-white/15 text-[24px] text-white"}`}
          onPointerDown={() => keys.current.add("ArrowRight")}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
        >→</button>
      </div>
      <button
        type="button"
        aria-label="アームを落として掴む"
        disabled={s.phase !== "move"}
        className={`mt-3 w-full rounded-2xl py-5 font-black text-white ${
          s.phase !== "move" ? "bg-[#90a4ae]" : "bg-[#00838f]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onClick={drop}
      >
        {s.phase === "move" ? "落として掴む" : "アームが動いている…"}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        金の星と星冠は重い。中心を掴まないと持ち上げ途中で落ちる
      </p>
    </div>
  );
}

function drawCrane(
  cv: HTMLCanvasElement | null,
  s: { clawX: number; clawY: number; phase: string; prizes: Prize[]; target: number },
  light: boolean,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#e0f2f1" : "#0b2e35";
  ctx.fillRect(0, 0, W, H);
  // machine frame + chute
  ctx.strokeStyle = light ? "#00838f" : "#4dd0e1";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = light ? "#b2dfdb" : "#134e57";
  ctx.fillRect(24, 300, 92, 96);
  ctx.fillStyle = light ? "#006064" : "#b2ebf2";
  ctx.font = "900 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("出口", 70, 356);
  // prize floor
  ctx.fillStyle = light ? "#fff3e0" : "#3e2723";
  ctx.fillRect(120, 378, W - 140, 28);
  // prizes
  for (const p of s.prizes) {
    if (p.taken) continue;
    const kind = PRIZE_KINDS[p.kind] ?? PRIZE_KINDS[0];
    ctx.fillStyle = kind.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, kind.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = `900 ${kind.r}px sans-serif`;
    ctx.fillText("★", p.x, p.y + kind.r * 0.36);
    ctx.fillStyle = light ? "#263238" : "#eceff1";
    ctx.font = "900 15px sans-serif";
    ctx.fillText(`${kind.pts}`, p.x, p.y + kind.r + 17);
  }
  // aim guide: where the claw will land, and which prize
  // it would grab — judging the drop is the game, so the
  // judgement must be visible before committing
  if (s.phase === "move") {
    ctx.strokeStyle = light ? "rgba(0,105,92,0.55)" : "rgba(128,222,234,0.65)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(s.clawX, s.clawY + 46);
    ctx.lineTo(s.clawX, 386);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = light ? "rgba(0,105,92,0.25)" : "rgba(128,222,234,0.3)";
    ctx.beginPath();
    ctx.ellipse(s.clawX, 388, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    let best = -1;
    let bestD = 1e9;
    s.prizes.forEach((pr, i) => {
      if (pr.taken) return;
      const d = Math.abs(pr.x - s.clawX);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) {
      const pr = s.prizes[best] as Prize;
      const kind = PRIZE_KINDS[pr.kind] ?? PRIZE_KINDS[0];
      ctx.strokeStyle = bestD <= 14 ? "#ffd54f" : "rgba(255,255,255,0.55)";
      ctx.lineWidth = bestD <= 14 ? 5 : 3;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, kind.r + 9, 0, Math.PI * 2);
      ctx.stroke();
      if (bestD <= 14) {
        ctx.fillStyle = "#ffd54f";
        ctx.font = "900 19px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("真上！", pr.x, pr.y - kind.r - 16);
      }
    }
  }
  // rail + claw
  ctx.strokeStyle = light ? "#546e7a" : "#90a4ae";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(30, 44); ctx.lineTo(W - 30, 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.clawX, 44); ctx.lineTo(s.clawX, s.clawY); ctx.stroke();
  ctx.fillStyle = light ? "#37474f" : "#eceff1";
  ctx.fillRect(s.clawX - 20, s.clawY - 12, 40, 16);
  const open = s.phase === "move" || s.phase === "drop" ? 20 : 11;
  ctx.strokeStyle = light ? "#37474f" : "#eceff1";
  ctx.lineWidth = 6;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s.clawX + dir * 8, s.clawY + 4);
    ctx.lineTo(s.clawX + dir * open, s.clawY + 30);
    ctx.lineTo(s.clawX + dir * (open - 9), s.clawY + 44);
    ctx.stroke();
  }
}

// ---------- 星屑つみあげ ----------

const STACK_COLORS = ["#ef5350", "#ffa726", "#ffee58", "#66bb6a", "#42a5f5", "#ab47bc"];

function StackGame({ light, perf, power, fee, onFinish }: GameProps) {
  const startW = 230 + power * 26;
  const st = useRef({
    level: 0,
    score: 0,
    perfects: 0,
    combo: 0,
    topX: 360 - startW / 2,
    topW: startW,
    baseX: 360 - startW / 2,
    baseW: startW,
    moveX: 60,
    dir: 1,
    falling: null as { x: number; w: number; y: number; vy: number } | null,
    placed: [] as { x: number; w: number }[],
    done: false,
    msg: "動くブロックを、真下のブロックに重ねて落とす",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");
  const BH = 30;
  const baseY = 392;

  const drop = useCallback(() => {
    const s = st.current;
    if (s.done || s.falling) return;
    const overlapL = Math.max(s.moveX, s.topX);
    const overlapR = Math.min(s.moveX + s.topW, s.topX + s.topW);
    const overlap = overlapR - overlapL;
    if (overlap <= 4) {
      s.falling = { x: s.moveX, w: s.topW, y: baseY - (s.level + 2) * BH, vy: 0 };
      s.msg = "崩れた！";
      return;
    }
    const offset = Math.abs(s.moveX - s.topX);
    const perfect = offset <= 9 + power * 5;
    s.level += 1;
    s.combo = perfect ? s.combo + 1 : 0;
    const comboBonus = perfect && s.combo >= 2 ? (s.combo - 1) * 30 : 0;
    s.score += 100 + (perfect ? 50 : 0) + comboBonus;
    if (perfect) {
      s.perfects += 1;
      s.topW = Math.min(startW, s.topW + 14);
      s.topX = Math.max(30, Math.min(W - 30 - s.topW, s.topX - 7));
      s.msg = `ぴったり！ +${150 + comboBonus}点${s.combo >= 2 ? ` ${s.combo}連続` : ""}（${s.level}段目）`;
    } else {
      s.topX = overlapL;
      s.topW = overlap;
      s.msg = `重なった +100点（${s.level}段目）`;
    }
    s.placed.push({ x: s.topX, w: s.topW });
    s.moveX = s.dir > 0 ? 30 : W - 30 - s.topW;
    if (s.level >= 10) {
      s.done = true;
      finishRef.current(s.score, s.score / 1150,
        `10段つみあげた！ぴったり${s.perfects}回`);
    }
  }, [power, startW]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      if (!s.done && !s.falling) {
        const speed = Math.max(70, 185 + s.level * 30 - power * 20);
        s.moveX += s.dir * speed * dt;
        if (s.moveX < 30) { s.moveX = 30; s.dir = 1; }
        if (s.moveX > W - 30 - s.topW) { s.moveX = W - 30 - s.topW; s.dir = -1; }
      }
      if (s.falling) {
        s.falling.vy += 900 * dt;
        s.falling.y += s.falling.vy * dt;
        if (s.falling.y > H + 40 && !s.done) {
          s.done = true;
          finishRef.current(s.score, s.score / 1150,
            s.level > 0 ? `${s.level}段で崩れた` : "1段目で崩れた…");
        }
      }
      drawStack(canvasRef.current, s, light, BH, baseY);
      const key = `${s.level}|${s.score}|${s.msg}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) drop(); }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [drop]);

  const s = st.current;
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑つみあげ {s.level}段 / 10段</span>
        <span>得点 {s.score}</span>
        {s.combo >= 2 && <span>{s.combo}連続ぴったり</span>}
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="ブロックつみあげ。左右に動くブロックをタイミングよく落として重ねる。キャンバスをタップしても落とせる"
        onPointerDown={(e) => { e.preventDefault(); drop(); }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <button
        type="button"
        aria-label="ブロックを落とす"
        disabled={s.done || !!s.falling}
        className={`mt-1 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.done || s.falling ? "bg-[#90a4ae]" : "bg-[#ef6c00]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => { e.preventDefault(); drop(); }}
      >
        落とす！
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        段が上がるほど速くなる。ぴったり重なると幅が少し戻る
      </p>
    </div>
  );
}

function drawStack(
  cv: HTMLCanvasElement | null,
  s: {
    level: number; topX: number; topW: number; moveX: number;
    baseX: number; baseW: number;
    placed: { x: number; w: number }[];
    falling: { x: number; w: number; y: number } | null; done: boolean;
  },
  light: boolean, bh: number, baseY: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#fff8e1" : "#1a2340";
  ctx.fillRect(0, 0, W, H);
  // ground
  ctx.fillStyle = light ? "#bcaaa4" : "#4e342e";
  ctx.fillRect(0, baseY, W, H - baseY);
  const block = (x: number, y: number, w: number, i: number) => {
    ctx.fillStyle = STACK_COLORS[i % STACK_COLORS.length] as string;
    ctx.fillRect(x, y, w, bh - 3);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(x, y, w, 6);
  };
  // base block, then each placed level above it
  block(s.baseX, baseY - bh, s.baseW, 0);
  s.placed.forEach((b, i) => {
    block(b.x, baseY - (i + 2) * bh, b.w, i + 1);
  });
  if (!s.done && !s.falling) {
    const y = baseY - (s.level + 2) * bh;
    // guide line down to the tower top
    ctx.strokeStyle = light ? "rgba(38,50,56,0.4)" : "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.moveTo(s.moveX + s.topW / 2, y + bh);
    ctx.lineTo(s.moveX + s.topW / 2, baseY - (s.level + 1) * bh);
    ctx.stroke();
    ctx.setLineDash([]);
    block(s.moveX, y, s.topW, s.level + 1);
  }
  if (s.falling) block(s.falling.x, s.falling.y, s.falling.w, s.level);
}

// ---------- 星屑迷路 ----------

const MAZE_WALLS: [number, number, number, number][] = [
  [0, 292, 500, 18],
  [220, 204, 500, 18],
  [0, 116, 500, 18],
  [150, 310, 18, 64],
  [430, 222, 18, 40],
  [300, 134, 18, 38],
  [560, 134, 18, 40],
];
const MAZE_STARS: [number, number][] = [
  [620, 352], [92, 256], [620, 164], [92, 66], [360, 256],
];
// three solvable layouts so the maze is not memorised in
// one run: the base zigzag and its two mirrors. Start,
// goal and stars mirror with the walls.
const MAZE_LAYOUTS = [0, 1, 2] as const;
function mazeLayout(id: number) {
  const mx = (x: number, w: number) => (id === 1 ? W - x - w : x);
  const my = (y: number, h: number) => (id === 2 ? H - y - h : y);
  return {
    walls: MAZE_WALLS.map(([x, y, w, h]) =>
      [mx(x, w), my(y, h), w, h] as [number, number, number, number]),
    stars: MAZE_STARS.map(([x, y]) =>
      [mx(x, 0), my(y, 0)] as [number, number]),
    start: [mx(55, 0), my(362, 0)] as [number, number],
    goal: [mx(662, 0), my(58, 0)] as [number, number],
  };
}

function MazeGame({ light, perf, power, fee, onFinish }: GameProps) {
  const timeLimit = 40 + power * 6;
  const layoutRef = useRef(
    mazeLayout(MAZE_LAYOUTS[Math.floor(Math.random() * 3)] as number));
  const st = useRef({
    x: layoutRef.current.start[0], y: layoutRef.current.start[1], vx: 0, vy: 0,
    stars: MAZE_STARS.map(() => false),
    starCount: 0,
    time: 0,
    done: false,
    drag: null as { x: number; y: number } | null,
    msg: "星を集めながらゴールの輪へ。配置は毎回変わる",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      if (!s.done) {
        s.time += dt;
        let ax = 0;
        let ay = 0;
        if (keys.current.has("ArrowLeft")) ax -= 1;
        if (keys.current.has("ArrowRight")) ax += 1;
        if (keys.current.has("ArrowUp")) ay -= 1;
        if (keys.current.has("ArrowDown")) ay += 1;
        if (s.drag) {
          const dx = s.drag.x - s.x;
          const dy = s.drag.y - s.y;
          const d = Math.hypot(dx, dy);
          if (d > 18) { ax = dx / d; ay = dy / d; }
        }
        const accel = 1500 + power * 260;
        s.vx += ax * accel * dt;
        s.vy += ay * accel * dt;
        const damp = Math.pow(0.12, dt);
        s.vx *= damp;
        s.vy *= damp;
        const maxV = 265 + power * 30;
        const sp = Math.hypot(s.vx, s.vy);
        if (sp > maxV) { s.vx *= maxV / sp; s.vy *= maxV / sp; }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const R = 13;
        s.x = Math.max(R, Math.min(W - R, s.x));
        s.y = Math.max(R, Math.min(H - R, s.y));
        for (const [wx, wy, ww, wh] of layoutRef.current.walls) {
          const cx = Math.max(wx, Math.min(wx + ww, s.x));
          const cy = Math.max(wy, Math.min(wy + wh, s.y));
          const d = Math.hypot(s.x - cx, s.y - cy);
          if (d < R && d > 0.01) {
            const nx = (s.x - cx) / d;
            const ny = (s.y - cy) / d;
            s.x = cx + nx * R;
            s.y = cy + ny * R;
            const dot = s.vx * nx + s.vy * ny;
            if (dot < 0) { s.vx -= dot * nx; s.vy -= dot * ny; }
          } else if (d <= 0.01) {
            s.y = wy - R;
            s.vy = Math.min(s.vy, 0);
          }
        }
        layoutRef.current.stars.forEach(([sx, sy], i) => {
          if (!s.stars[i] && Math.hypot(s.x - sx, s.y - sy) < 30 + power * 6) {
            s.stars[i] = true;
            s.starCount += 1;
            s.msg = `星を取った！ ${s.starCount} / 5`;
          }
        });
        if (Math.hypot(s.x - layoutRef.current.goal[0], s.y - layoutRef.current.goal[1]) < 34) {
          s.done = true;
          const left = Math.max(0, timeLimit - s.time);
          const score = Math.round(300 + s.starCount * 100 + left * 12);
          finishRef.current(score, score / 1100,
            `ゴール！星${s.starCount}個・残り${Math.ceil(left)}秒`);
        } else if (s.time >= timeLimit) {
          s.done = true;
          const score = s.starCount * 60;
          finishRef.current(score, score / 1100,
            `時間切れ…星${s.starCount}個ぶんの得点`);
        }
      }
      drawMaze(canvasRef.current, s, light, layoutRef.current);
      const key = `${s.starCount}|${Math.ceil(timeLimit - s.time)}|${s.msg}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power, timeLimit]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const map: Record<string, string> = {
        ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight",
        ArrowUp: "ArrowUp", ArrowDown: "ArrowDown",
        KeyA: "ArrowLeft", KeyD: "ArrowRight",
        KeyW: "ArrowUp", KeyS: "ArrowDown",
      };
      const k = map[e.code];
      if (k) { e.preventDefault(); keys.current.add(k); }
    };
    const up = (e: KeyboardEvent) => {
      const map: Record<string, string> = {
        ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight",
        ArrowUp: "ArrowUp", ArrowDown: "ArrowDown",
        KeyA: "ArrowLeft", KeyD: "ArrowRight",
        KeyW: "ArrowUp", KeyS: "ArrowDown",
      };
      const k = map[e.code];
      if (k) keys.current.delete(k);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const s = st.current;
  const left = Math.max(0, Math.ceil(timeLimit - s.time));
  const dragTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    s.drag = {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };
  const padBtn = (label: string, key: string, glyph: string) => (
    <button
      type="button" aria-label={label}
      className={`rounded-2xl px-6 py-4 font-black ${perf ? "bg-[#37474f] text-[26px] text-white" : "bg-white/15 text-[24px] text-white"}`}
      onPointerDown={() => keys.current.add(key)}
      onPointerUp={() => keys.current.delete(key)}
      onPointerLeave={() => keys.current.delete(key)}
      onPointerCancel={() => keys.current.delete(key)}
    >{glyph}</button>
  );
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑迷路</span>
        <span>星 {s.starCount} / 5</span>
        <span>残り {left}秒</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
        <div className={`h-full rounded-full ${left <= 8 ? "bg-[#ef5350]" : "bg-[#ffd54f]"}`}
          style={{ width: `${Math.max(0, Math.min(100, ((timeLimit - s.time) / timeLimit) * 100))}%` }} />
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="迷路。ドラッグした方向へボールが転がる。矢印キーや画面のボタンでも動かせる。星を集めて右上のゴールへ"
        onPointerDown={(e) => { e.preventDefault(); dragTo(e); }}
        onPointerMove={(e) => { if (e.buttons > 0) dragTo(e); }}
        onPointerUp={() => { s.drag = null; }}
        onPointerCancel={() => { s.drag = null; }}
        onPointerLeave={() => { s.drag = null; }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex items-center justify-center gap-2">
        {padBtn("左へ転がす", "ArrowLeft", "←")}
        <div className="grid gap-2">
          {padBtn("上へ転がす", "ArrowUp", "↑")}
          {padBtn("下へ転がす", "ArrowDown", "↓")}
        </div>
        {padBtn("右へ転がす", "ArrowRight", "→")}
      </div>
      <p className={`mt-1 text-center font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        迷路をドラッグしても転がせる。星は1個100点、速いほど残り時間ボーナス
      </p>
    </div>
  );
}

function drawMaze(
  cv: HTMLCanvasElement | null,
  s: { x: number; y: number; stars: boolean[] },
  light: boolean,
  layout: ReturnType<typeof mazeLayout>,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#e8eaf6" : "#141b33";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = light ? "#5c6bc0" : "#3949ab";
  for (const [x, y, w, h] of layout.walls) ctx.fillRect(x, y, w, h);
  // goal gate
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath(); ctx.arc(layout.goal[0], layout.goal[1], 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d4037";
  ctx.font = "900 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ゴール", layout.goal[0], layout.goal[1] + 7);
  // stars
  layout.stars.forEach(([sx, sy], i) => {
    if (s.stars[i]) return;
    ctx.fillStyle = "#ffb300";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("★", sx, sy + 14);
  });
  // ball
  ctx.fillStyle = "#e53935";
  ctx.beginPath(); ctx.arc(s.x, s.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath(); ctx.arc(s.x - 4, s.y - 4, 4.5, 0, Math.PI * 2); ctx.fill();
}
