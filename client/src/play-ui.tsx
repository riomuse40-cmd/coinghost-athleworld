// 遊び広場 screen: nine published coin games beside the kart
// race — fishing, archery, putting, bowling, crane,
// stacking and the maze, all behind the one stall door.
// Coins buy the gear, pay the entry fee and come back as
// prizes scaled by the score. Flat shapes and big text
// in every quality; 軽量/パフォーマンス drops gradients
// and decoration so the games stay light on weak devices.
import { useCallback, useEffect, useRef, useState } from "react";
import { WEAPONS, fmtLog10, fmtShort, weaponById, type QualityMode } from "./game";
import { api } from "./api";
import { netTimeout } from "./race";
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
import { guardHeldEnter } from "./rapid-input";
import { stageFinish } from "./mini-stage";
import { playGuideOf } from "./play-guide";
import { GuideSections } from "./play-guide-ui";
import {
puttCondChips, puttCondForHole, puttCondText, puttStanceMods, PUTT_COND_CALM,
PUTT_STANCE_NAME, type PuttCond, type PuttStance,
} from "./adapt-core";
import { rivalScore } from "./ai";
import {
PLAY_CATEGORIES, PLAY_CATEGORY, PLAY_COLLECTION, PLAY_FEES_LOG,
PLAY_GEAR, PLAY_KINDS, PLAY_PUBLISHED, PLAY_MAX_MULT, PLAY_RIVAL_LEVELS,
GAMBLE_ITEMS, GAMBLE_RARITIES, PLAY_GAMBLE_KINDS,
PLAY_RIVAL_TARGET, PlaySessionGate, gambleItemValueLog, gearEffectText,
playSettlement, playAgainBlocked, playFeaturedKind, playDepthStage,
playDepthDifficulty, playDepthPoints,
playRivalRatingFactor,
playGearById,
playLeague, PUTT_TOURS, PUTT_UPGRADES, puttCalmMul, puttChargeMul,
FISH_DEFS, FISH_SPOTS, FISH_UPGRADES, FISH_PATTERN_NAME, FISH_RARITY_NAME,
fishCatchPts, fishConvertScore, fishFightStart, fishFightStep,
createPauseClock, fishHarvestMul, fishOfTier, fishParams, fishPatternAt, fishPick,
fishShardGain, fishSpotTarget, fishStreakScore, fishStreakShardBonus,
fishUpgradeCost, FISH_SHIN_SCORE_DIVISOR, FISH_SHIN_SHARD_MUL,
fishUpgradeText, type FishDef, type FishFight, type FishSpotDef,
puttCondMul, puttCupBonus, puttCupMul, puttGuideSec, puttHarvestMul,
puttHeatEnvValues,
puttParTotal, puttShardGain, puttSpinMul, puttTargetStrokes,
puttUpgradeCost, puttUpgradeText, puttConvertScore,
puttStreakScore, puttStreakShardBonus,
PUTT_SHIN_SCORE_DIVISOR, PUTT_SHIN_SHARD_MUL,
type PlayCategoryId, type PlayKind,
type PlayRivalLevelId,
} from "./play";

// cg-round67: 記録送信の失敗・待ち行列はメモリ内だけに
// あり、通信失敗直後に再読込すると再送できずオンライン
// 記録だけ登録されなかった（コイン精算は終わっている）。
// 送信待ちを端末へ残し、再読込後・通信復帰で再送する。
// 合言葉は保存せず、再送時に今のものを付ける
export interface PendingPlaySubmit {
  kind: PlayKind;
  score: number;
  seq: number;
}
const PLAY_PENDING_KEY = "coinghost-play-pending-submit-v1";
export function savePendingPlaySubmits(list: PendingPlaySubmit[]) {
  try {
    if (!list.length) window.localStorage.removeItem(PLAY_PENDING_KEY);
    else window.localStorage.setItem(
      PLAY_PENDING_KEY, JSON.stringify(list.slice(-8)));
  } catch { /* 端末保存が使えない環境では従来どおり */ }
}
export function loadPendingPlaySubmits(): PendingPlaySubmit[] {
  try {
    const raw = window.localStorage.getItem(PLAY_PENDING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    const out: PendingPlaySubmit[] = [];
    for (const r of parsed as Record<string, unknown>[]) {
      if (!r || typeof r !== "object") continue;
      const kind = r.kind as PlayKind;
      const score = r.score;
      const seq = r.seq;
      if (!PLAY_KINDS.some((k) => k.kind === kind)) continue;
      if (typeof score !== "number" || !Number.isFinite(score) ||
          score < 0 || score > 1e12) continue;
      if (typeof seq !== "number" || !Number.isFinite(seq) ||
          seq <= 0 || seen.has(seq)) continue;
      seen.add(seq);
      out.push({ kind, score: Math.floor(score), seq });
    }
    return out.slice(-8);
  } catch { return []; }
}

export interface PlayScreenProps {
  // 転生を開放するまでは転生に触れる文を出さない
  rebirthUnlocked?: boolean;
  // open straight on the 勝負アリーナ shelf (HUD/title button)
  initialVersus?: boolean;
  // 案内の個別解説から直接開く遊び
  initialKind?: PlayKind;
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
  equippedWeapon: string;
  equippedWeapon2: string;
  muted: boolean;
  defenseShards: number;
  defenseUpgrades: Record<string, number>;
  defenseBestWave: number;
  onBuyDefenseUpgrade: (id: string) => boolean;
  onDefenseRun: (shards: number, wavesCleared: number) => void;
  boxingShards: number;
  boxingUpgrades: Record<string, number>;
  boxingBestTier: number;
  boxingChampWins: number;
  boxingBestKoSec: number;
  boxingTierWins: Record<string, number>;
  boxingStreakBest: number;
  boxingShinBestTier: number;
  onBuyBoxingUpgrade: (id: string) => boolean;
  onBoxingRun: (
    shards: number, tierBeaten: number, champWin: boolean, koSec: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
  battingShards: number;
  battingUpgrades: Record<string, number>;
  battingBestTier: number;
  battingBestDist: number;
  battingTierWins: Record<string, number>;
  battingStreakBest: number;
  battingShinBestTier: number;
  onBuyBattingUpgrade: (id: string) => boolean;
  onBattingRun: (
    shards: number, tierBeaten: number, bestDist: number,
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
  pkShards: number;
  pkUpgrades: Record<string, number>;
  pkBestTier: number;
  pkBestGoals: number;
  pkTierWins: Record<string, number>;
  pkStreakBest: number;
  pkShinBestTier: number;
  onBuyPkUpgrade: (id: string) => boolean;
  onPkRun: (
    shards: number, tierBeaten: number, goals: number,
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
  hockeyShards: number;
  hockeyUpgrades: Record<string, number>;
  hockeyBestTier: number;
  hockeyBestWinSec: number;
  hockeyTierWins: Record<string, number>;
  hockeyStreakBest: number;
  hockeyShinBestTier: number;
  onBuyHockeyUpgrade: (id: string) => boolean;
  onHockeyRun: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
  pongShards: number;
  pongUpgrades: Record<string, number>;
  pongBestTier: number;
  pongBestWinSec: number;
  pongTierWins: Record<string, number>;
  pongStreakBest: number;
  pongShinBestTier: number;
  onBuyPongUpgrade: (id: string) => boolean;
  onPongRun: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
  ropeShards: number;
  ropeUpgrades: Record<string, number>;
  ropeBestTier: number;
  ropeBestClearSec: number;
  ropeTierWins: Record<string, number>;
  ropeStreakBest: number;
  ropeShinBestTier: number;
  onBuyRopeUpgrade: (id: string) => boolean;
  onRopeRun: (shards: number, tierCleared: number, clearSec: number,
    extra?: { clearedTiers?: number[]; streakWins?: number;
      shinTier?: number }) => void;
  slashShards: number;
  slashUpgrades: Record<string, number>;
  slashBestTier: number;
  slashBestWinSec: number;
  slashTierWins: Record<string, number>;
  slashStreakBest: number;
  slashShinBestTier: number;
  onBuySlashUpgrade: (id: string) => boolean;
  onSlashRun: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
  bossShards: number;
  bossUpgrades: Record<string, number>;
  bossBestTier: number;
  bossBestWinSec: number;
  bossTierWins: Record<string, number>;
  bossStreakBest: number;
  bossShinBestTier: number;
  onBuyBossUpgrade: (id: string) => boolean;
  onBossRun: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
  puttShards: number;
  puttUpgrades: Record<string, number>;
  puttBestTier: number;
  puttBestStrokes: number;
  puttTierWins: Record<string, number>;
  puttStreakBest: number;
  puttShinBestTier: number;
  onBuyPuttUpgrade: (id: string) => boolean;
  onPuttRun: (
    shards: number, tierBeaten: number, totalStrokes: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
  fishShards: number;
  fishUpgrades: Record<string, number>;
  fishBestTier: number;
  fishTierWins: Record<string, number>;
  fishDex: Record<string, number>;
  fishStreakBest: number;
  fishShinBestTier: number;
  onBuyFishUpgrade: (id: string) => boolean;
  onFishRun: (
    shards: number, tierBeaten: number, caughtIds: string[],
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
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
  seq: number;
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
    props.initialKind ?? (props.initialVersus ? "airhockey" : "fishing"),
  );
  const [category, setCategory] = useState<PlayCategoryId>(
    props.initialKind
      ? (PLAY_CATEGORY[props.initialKind] as PlayCategoryId)
      : props.initialVersus ? "versus" : "all",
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
  void sessionNet; // cg-no-earn-display: tracked, not shown
  const [quitAsk, setQuitAsk] = useState(false);
  // cg-round87: keyboard-only operation. Esc leaves the
  // plaza when no session is running; mid-session it only
  // raises the same quit confirmation the やめる button
  // uses (the fee is never forfeited by Esc alone), and a
  // held Esc does not cascade. Starting a session unmounts
  // the pressed start button and drops focus to the page
  // body: under keyboard use it lands back inside the
  // plaza instead of vanishing.
  const kbModeRef = useRef(false);
  useEffect(() => {
    const onKey = () => { kbModeRef.current = true; };
    const onPointer = () => { kbModeRef.current = false; };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat) return;
      e.preventDefault();
      if (session) { if (!quitAsk) setQuitAsk(true); }
      else props.onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  });
  useEffect(() => {
    if (!kbModeRef.current) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const panel = document.querySelector('[data-cg-panel="play"]');
    panel?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
  }, [session, result]);
  const [ranking, setRanking] = useState<{
    kind: PlayKind;
    entries: { rank: number; name: string; score: number; isMe: boolean; online: boolean }[];
    myRank: number;
    total: number;
  } | null>(null);
  const [rankOpen, setRankOpen] = useState(false);
  // round 50: switching tabs fast must not let an older
  // kind's late ranking response overwrite (and blank) the
  // current tab's ranking — only the last fetch lands
  const rankingSeqRef = useRef(0);
  // round 54: a hung ranking fetch left the panel claiming
  // 「まだ記録がない」 forever, and a failed fetch blanked
  // the list with no reason and no retry. Track the fetch
  // state per kind: loading is not "no records", failure
  // keeps any list already shown and offers 更新 again.
  const [rankFetch, setRankFetch] = useState<
    { kind: PlayKind; state: "loading" | "error" | "ok" } | null>(null);
  const fetchRanking = useCallback(async (kind: PlayKind) => {
    const seq = ++rankingSeqRef.current;
    setRankFetch({ kind, state: "loading" });
    try {
      const res = await netTimeout(api.getPlayRanking({
        playerId: props.playerId, kind,
      }), 8000);
      if (rankingSeqRef.current !== seq) return;
      setRanking({
        kind,
        entries: res.entries.map((e) => ({
          rank: e.rank, name: e.name, score: e.score,
          isMe: e.isMe, online: e.online,
        })),
        myRank: res.myRank,
        total: res.total,
      });
      setRankFetch({ kind, state: "ok" });
    } catch {
      if (rankingSeqRef.current === seq)
        setRankFetch({ kind, state: "error" });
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

  // one live session, settled exactly once (play.ts gate):
  // a double-tapped start must not charge the fee twice and
  // a game reporting its end twice must not be paid twice
  const gateRef = useRef(new PlaySessionGate());
  const start = (feeOverrideLog?: number) => {
    // quality gate: unpublished games cannot start, even
    // if some stale tab state points at one
    if (!PLAY_PUBLISHED.has(tab)) return;
    if (!gateRef.current.canBegin()) return;
    if (feeOverrideLog === undefined && fee === "all" && !allInAsk) {
      setAllInAsk(true);
      return;
    }
    // もう1回 stakes exactly the fee the result panel
    // showed, even when that fee was an all-in amount
    // outside the listed stakes
    const paidLog = feeOverrideLog !== undefined
      ? props.onPayFee(tab, feeOverrideLog, true)
      : props.onPayFee(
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
          winMul: 1.12,
        }
      : {
          name: `機械ライバル（${level.name}）`,
          score: rivalScore(
            target,
            level.targetMul *
              playRivalRatingFactor(props.playRating),
            Math.random),
          rating: level.rating,
          online: false,
          winMul: level.winMul,
        };
    playBeep(660, 0, 0.07); playBeep(880, 0.07, 0.09);
    setResult(null);
    setQuitAsk(false);
    setAllInAsk(false);
    const nextSession = { kind: tab, feeLog: paidLog, rival };
    if (!gateRef.current.begin(nextSession)) return;
    setSession(nextSession);
  };
  const startRef = useRef(start);
  startRef.current = start;
  const propsRef = useRef(props);
  propsRef.current = props;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  // round 54: record submission had no timeout and no
  // retry, and its late answer matched by kind alone, so
  // it could overwrite the NEXT result of the same game.
  // Settlement already happened exactly once in finish;
  // submitting (or re-submitting after a failure) never
  // pays again — it only registers the same score.
  const resultSeqRef = useRef(0);
  const sendingRef = useRef(false);
  const submitQueueRef = useRef<
    { kind: PlayKind; score: number; seq: number }[]>([]);
  const [sending, setSending] = useState(false);
  const [failedSubmit, setFailedSubmit] = useState<
    { kind: PlayKind; score: number; seq: number } | null>(null);
  // 送信待ち（待ち行列＋失敗＋送信中）の端末保存。成功で
  // 消え、失敗・再読込では残って再送できる
  const pendingSubmitsRef = useRef<PendingPlaySubmit[]>([]);
  const inFlightSeqRef = useRef(0);
  const rememberPending = (kind: PlayKind, score: number, seq: number) => {
    if (!pendingSubmitsRef.current.some((q) => q.seq === seq))
      pendingSubmitsRef.current.push({ kind, score, seq });
    savePendingPlaySubmits(pendingSubmitsRef.current);
  };
  const forgetPending = (seq: number) => {
    pendingSubmitsRef.current =
      pendingSubmitsRef.current.filter((q) => q.seq !== seq);
    savePendingPlaySubmits(pendingSubmitsRef.current);
  };
  const submitScore = useCallback(
    async (kind: PlayKind, score: number, seq: number) => {
      rememberPending(kind, score, seq);
      if (sendingRef.current) {
        // never drop a finished game's record just because
        // the previous submission is still in flight
        if (!submitQueueRef.current.some((q) => q.seq === seq))
          submitQueueRef.current.push({ kind, score, seq });
        return;
      }
      sendingRef.current = true;
      inFlightSeqRef.current = seq;
      setSending(true);
      try {
        const res = await netTimeout(api.submitPlayScore({
          playerId: propsRef.current.playerId,
          secret: propsRef.current.secret,
          name: propsRef.current.playerName,
          skin: propsRef.current.skin,
          kind,
          score: Math.max(0, Math.floor(score)),
        }), 10000);
        setResult((r) => r && r.seq === seq ? {
          ...r,
          rankText: res.accepted
            ? `オンライン ${res.total}人中 ${res.rank}位${res.isBest && score > 0 ? "（自己ベスト）" : ""}`
            : `オンライン登録できなかった（${res.reason}）`,
        } : r);
        setFailedSubmit((f) => f && f.seq === seq ? null : f);
        forgetPending(seq);
      } catch {
        setResult((r) => r && r.seq === seq
          ? { ...r, rankText: "オンライン登録できなかった（通信エラー）。コインの精算は終わっている" }
          : r);
        setFailedSubmit({ kind, score, seq });
      } finally {
        sendingRef.current = false;
        inFlightSeqRef.current = 0;
        setSending(false);
      }
      void fetchRanking(kind);
      const next = submitQueueRef.current.shift();
      if (next) void submitScore(next.kind, next.score, next.seq);
    },
    [fetchRanking],
  );
  // cg-round67: 再読込で残った送信待ちを復元して送り直し、
  // 通信復帰でも失敗分を自動再送する（再送は記録登録
  // だけでコインは増減しない）
  useEffect(() => {
    const restored = loadPendingPlaySubmits();
    if (restored.length) {
      pendingSubmitsRef.current = restored;
      resultSeqRef.current = Math.max(
        resultSeqRef.current, ...restored.map((q) => q.seq));
      if (propsRef.current.onlineEnabled)
        for (const q of restored)
          void submitScore(q.kind, q.score, q.seq);
    }
    const onOnline = () => {
      if (!propsRef.current.onlineEnabled) return;
      for (const q of [...pendingSubmitsRef.current]) {
        if (q.seq === inFlightSeqRef.current) continue;
        if (submitQueueRef.current.some((x) => x.seq === q.seq)) continue;
        void submitScore(q.kind, q.score, q.seq);
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const finish = useCallback(
    (sess: { kind: PlayKind; feeLog: number; rival: Rival } | null,
     score: number, ratio: number, note: string) => {
      // settle exactly once, by session identity (round 50):
      // the end report must come from the live session object
      // itself. Matching by kind alone let a timer left over
      // from a quit game settle the NEXT session of the same
      // kind after re-entry, closing it with the old score.
      const live = sessionRef.current;
      if (!sess || live !== sess) return;
      const kind = sess.kind;
      const sessionFeeLog = sess.feeLog;
      if (!gateRef.current.settle(live)) return;
      const rival = live.rival;
      const gearPower = playGearById(
        propsRef.current.playGear[kind] ?? "").power;
      void ratio; // per-game ratio no longer settles pay
      const featured = kind === playFeaturedKind();
      const settled = playSettlement({
        score, rivalScore: rival.score, rivalWinMul: rival.winMul,
        feeLog: sessionFeeLog,
        streakBefore: propsRef.current.playStreak, gearPower,
        collectionCount: propsRef.current.ownedPlayCollection.length,
        gambleItemCount: Object.keys(propsRef.current.gambleItems).length,
        featured,
      });
      const { outcome, streakAfter, streakBonus,
        collectionBonus, bonusRaw, bonusCap, rewardLog } = settled;
      const drops = PLAY_GAMBLE_KINDS.includes(kind)
        ? propsRef.current.onGambleDrop(outcome, ratio) : [];
      const best = score > (propsRef.current.playBest[kind] ?? 0) && score > 0;
      const delta = propsRef.current.onReward(kind, score, rewardLog, {
        outcome, rivalRating: rival?.rating ?? 1500,
      });
      const bonusText = [
        gearPower > 0 ? `道具ボーナス+${(gearPower * 1).toFixed(0)}%` : "",
        streakBonus > 0 ? `連勝ボーナス+${Math.round(streakBonus * 100)}%` : "",
        collectionBonus > 1
          ? `コレクション+${Math.round((collectionBonus - 1) * 100)}%` : "",
        featured ? "今日のおすすめ報酬1.25倍" : "",
        bonusRaw > bonusCap ? "ボーナス合計は上限まで" : "",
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
      const seq = ++resultSeqRef.current;
      setFailedSubmit(null);
      setResult({
        seq, kind, feeLog: sessionFeeLog, score, rewardLog, note, best,
        rankText: propsRef.current.onlineEnabled ? "オンライン登録中…" : "",
        matchText,
      });
      setRankOpen(true);
      if (propsRef.current.onlineEnabled)
        void submitScore(kind, score, seq);
    },
    [fetchRanking, submitScore],
  );

  return (
    <div
      className={`cg-short-panel absolute inset-0 z-40 overflow-y-auto pb-safe pt-safe ${perf ? "bg-white text-[#102027]" : "mini-canvas-frame bg-[#0d2b26] text-white"}`}
      data-cg-panel="play"
      role="dialog"
      aria-label="遊び広場（厳選9種類のコイン遊び。ライバルと対戦してレートを上げ、コイン道具屋でコインの道具を買い、参加費を払って遊び、得点で報酬）"
      onKeyDownCapture={guardHeldEnter}
    >
      <div className="cg-short-inner mx-auto w-full max-w-3xl px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`${perf ? "text-[1.875rem]" : "text-[1.625rem]"} font-black leading-tight`}>
            遊び広場
          </h2>
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#102027] text-[1.25rem] text-white" : "bg-white/15 text-[1.125rem]"}`}>
            コイン {props.purseText}枚
          </span>
          {/* cg-no-earn-display: plaza header shows the
              purse total only, no session earned amount */}
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#f9a825] text-[1.125rem] text-[#263238]" : "bg-[#f9a825] text-[1rem] text-[#263238]"}`}>
            レート {props.playRating}（{playLeague(props.playRating)}）
            ・{props.playWins}勝{props.playLosses}敗{props.playDraws}分
            {props.playStreak >= 2 ? `・${props.playStreak}連勝中` : ""}
          </span>
          <span className="flex-1" />
          {!session && (
            <button
              type="button"
              aria-label="集いの広間へ戻る"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[1.1875rem] text-white" : "bg-white/15 text-[1.0625rem] text-white"}`}
              onClick={props.onClose}
            >
              広間へ戻る
            </button>
          )}
          {session && !quitAsk && (
            <button
              type="button"
              aria-label="途中でやめる（参加費は戻らず、報酬もなし）"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[1.1875rem] text-white" : "bg-white/15 text-[1.0625rem] text-white"}`}
              onClick={() => setQuitAsk(true)}
            >
              やめる
            </button>
          )}
          {session && quitAsk && (
            <>
              <span className="text-[1rem] font-black">参加費は戻らないよ。本当にやめる？</span>
              <button
                type="button"
                aria-label="本当にやめて遊び広場へ戻る"
                className="rounded-full bg-[#c62828] px-4 py-2 text-[1.0625rem] font-black text-white"
                onClick={() => {
                  gateRef.current.cancel(sessionRef.current);
                  setSession(null); setQuitAsk(false);
                }}
              >
                やめる
              </button>
              <button
                type="button"
                aria-label="やめずに続ける"
                className={`rounded-full px-4 py-2 text-[1.0625rem] font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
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
                className={`mt-3 rounded-2xl p-4 text-center ${perf ? "bg-[#fff8e1] text-[#102027] ring-2 ring-[#f9a825]" : `mini-result text-[#263238] ${result.rewardLog > result.feeLog ? "mini-result-win" : ""}`}`}
                role="status"
              >
                <div className="text-[1.25rem] font-black">
                  {result.note}{result.best ? " ベスト更新！" : ""}
                </div>
                <div className="mt-1 text-[1.125rem] font-bold tabular-nums">
                  得点 {result.score.toLocaleString("ja-JP")} ・ 参加費 {fmtLog10(result.feeLog)}枚
                </div>
                <div className={`relative text-[1.875rem] font-black leading-tight ${
                  result.rewardLog > result.feeLog
                    ? "dopa-pop text-[#e65100]" : "text-[#607d8b]"
                }`}>
                  {!perf && result.rewardLog > result.feeLog &&
                    Array.from({ length: 14 }, (_, i) => (
                      <span key={i} aria-hidden className="dopa-star"
                        style={{
                          left: `${(i * 61) % 100}%`,
                          animationDelay: `${(i % 5) * 0.13}s`,
                          fontSize: `${(15 + (i % 3) * 7) / 16}rem`,
                          color: "#f9a825",
                        }}>★</span>
                    ))}
                  {result.rewardLog > result.feeLog
                    ? "参加費より多く戻った"
                    : result.rewardLog < 0
                      ? "戻ったコインはなかった"
                      : result.rewardLog === result.feeLog
                        ? "参加費が全額戻った"
                        : "参加費の一部が戻った"}
                </div>
                <div className="text-[1.375rem] font-black tabular-nums">
                  戻ったコイン {result.rewardLog < 0
                    ? "0" : fmtLog10(result.rewardLog)}枚
                </div>
                <div className="text-[1rem] font-bold tabular-nums opacity-75">
                  コイン合計 {props.purseText}枚
                </div>
                {result.matchText && (
                  <div className="text-[1.1875rem] font-black text-[#2e7d32]">{result.matchText}</div>
                )}
                {result.rankText && (
                  <div className="text-[1.0625rem] font-black">{result.rankText}</div>
                )}
                {failedSubmit && failedSubmit.seq === result.seq && (
                  <button
                    type="button"
                    aria-label="オンライン登録をもう一度送る（コインは増減しない）"
                    disabled={sending}
                    className="mt-2 rounded-2xl bg-[#37474f] px-6 py-2.5 text-[1.125rem] font-black text-white active:scale-[0.98] disabled:opacity-40"
                    onClick={() => void submitScore(
                      failedSubmit.kind, failedSubmit.score, failedSubmit.seq)}
                  >
                    {sending ? "登録中…" : "もう一度登録する"}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={playAgainBlocked(props.purseLog, result.feeLog)
                    ? `コインが足りないので、もう1回${def.name}は始められない（参加費${fmtLog10(result.feeLog)}枚・いま${props.purseText}枚）`
                    : `同じ参加費${fmtLog10(result.feeLog)}枚でもう1回${def.name}を始める`}
                  disabled={playAgainBlocked(props.purseLog, result.feeLog)}
                  className={`mt-2 rounded-2xl bg-[#f57c00] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${perf ? "text-[1.4375rem]" : "text-[1.3125rem]"}`}
                  onClick={() => {
                    if ((PLAY_FEES_LOG as number[]).includes(result.feeLog))
                      setFee(result.feeLog);
                    setResult(null);
                    window.setTimeout(() => startRef.current(result.feeLog), 30);
                  }}
                >
                  もう1回！（{fmtLog10(result.feeLog)}枚）
                </button>
                {playAgainBlocked(props.purseLog, result.feeLog) && (
                  <p className="mt-1 text-[1rem] font-black text-[#c62828]" role="status">
                    コインが足りないので、もう1回はできない
                    （参加費{fmtLog10(result.feeLog)}枚・いま{props.purseText}枚）。
                    まずアスレを周回して貯めよう
                  </p>
                )}
              </div>
            )}

            <div className="cg-play-entries mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-label="ギャンブルホールへ行く（遊び広場とは別の独立した賭け場）"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "border-4 border-[#102027] bg-[#c62828] text-[1.4375rem] text-white" : "bg-[linear-gradient(120deg,#5d0000_0%,#8e0000_38%,#c62828_68%,#ef6c00_100%)] text-[1.375rem] text-white ring-2 ring-[#c9a227]/80"
                }`}
                onClick={() => props.onOpenGamble?.()}
              >
                ギャンブルホールへ
                <span className={`block font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"}`}>
                  遊び広場とは別に独立。メインスロットは777で777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍・斜め3連で2倍。他の台も連勝ボーナスで跳ねる
                </span>
              </button>
              <button
                type="button"
                aria-label="討伐戦（武器で戦う防衛戦・ボス討伐・剣戟アリーナ）を見る"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "border-4 border-[#102027] bg-[#4a148c] text-[1.3125rem] text-white" : "bg-[linear-gradient(120deg,#2a0a4a_0%,#4a148c_55%,#6a1b9a_100%)] text-[1.25rem] text-white ring-2 ring-[#c9a227]/70"
                }`}
                onClick={() => { setCategory("pve"); setTab("defense"); setResult(null); }}
              >
                討伐戦（武器で戦う）
                <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}>
                  防衛戦・ボス討伐・剣戟アリーナ（持っている武器が使える）
                </span>
              </button>
              <button
                type="button"
                aria-label="勝負アリーナ（機械と直接対決するエアホッケー・バッティング・キック対決・ボクシング）を見る"
                className={`col-span-2 rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "border-4 border-[#102027] bg-[#ad1457] text-[1.3125rem] text-white" : "bg-[linear-gradient(120deg,#2a0a4a_0%,#6a1b9a_34%,#ad1457_68%,#ef6c00_100%)] text-[1.25rem] text-white ring-2 ring-[#c9a227]/80"
                }`}
                onClick={() => { setCategory("versus"); setTab("airhockey"); setResult(null); }}
              >
                勝負アリーナ
                <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}>
                  エアホッケー・バッティング・キック対決・ボクシング（機械が本気で相手）
                </span>
              </button>
              <button
                type="button"
                aria-label="コイン道具屋へ（コインで買える道具を見る）"
                className={`rounded-2xl px-3 py-3 text-left font-black leading-tight ${
                  perf ? "border-4 border-[#102027] bg-[#f9a825] text-[1.25rem] text-[#263238]" : "bg-[linear-gradient(140deg,#ffe082_0%,#f9a825_60%,#ef6c00_100%)] text-[1.1875rem] text-[#263238] ring-2 ring-[#c9a227]/80"
                }`}
                onClick={() => document.getElementById("play-shop")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                コイン道具屋
                <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}>
                  コインで買える道具 公開中{PLAY_PUBLISHED.size}種×12段階
                </span>
              </button>
              <button
                type="button"
                aria-label="超高額コレクションへ（無量大数級のコインで買える宝物を見る）"
                className={`rounded-2xl px-2 py-3 text-left font-black leading-tight ${
                  perf ? "border-4 border-[#102027] bg-[#4a148c] text-[1.125rem] text-white" : "bg-[linear-gradient(140deg,#2a0a4a_0%,#4a148c_60%,#7b1fa2_100%)] text-[1.0312rem] text-white ring-2 ring-[#c9a227]/70"
                }`}
                onClick={() => document.getElementById("play-collection")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                <span className="whitespace-nowrap">超高額コレクション</span>
                <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}>
                  無量大数〜無量大数^4級の宝物（{props.ownedPlayCollection.length}/{PLAY_COLLECTION.length}所持）
                </span>
              </button>
            </div>
            <div className="cg-play-cats mt-3 flex flex-wrap gap-2" role="group" aria-label="遊びのカテゴリ">
              {PLAY_CATEGORIES.filter((c) => c.id === "all" ||
                PLAY_KINDS.some((k) => PLAY_PUBLISHED.has(k.kind) &&
                  PLAY_CATEGORY[k.kind] === c.id)).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`カテゴリ ${c.name}`}
                  aria-pressed={category === c.id}
                  className={`rounded-full px-4 py-2 font-black ${
                    category === c.id
                      ? "bg-[#2e7d32] text-white"
                      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                  } ${perf ? "text-[1.1875rem]" : "text-[1.0312rem]"}`}
                  onClick={() => setCategory(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="cg-play-kinds mt-2 grid grid-cols-3 gap-2 min-[560px]:grid-cols-4" role="tablist" aria-label="遊びの種類">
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
                  aria-label={`${k.name}（${k.tagline}${k.kind === playFeaturedKind() ? "・今日のおすすめ報酬1.25倍" : ""}）`}
                  className={`rounded-2xl px-2 py-3 text-center font-black leading-tight ${
                    tab === k.kind
                      ? perf ? "bg-[#f9a825] text-[#263238] ring-4 ring-[#102027]"
                        : "bg-[linear-gradient(150deg,#ffe082_0%,#f9a825_65%,#ef6c00_100%)] text-[#263238] ring-2 ring-[#c9a227]"
                      : perf ? "bg-[#eceff1] text-[#102027] ring-2 ring-[#102027]/40"
                        : "bg-[linear-gradient(165deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.07)_100%)] text-white ring-1 ring-[#c9a227]/40"
                  } ${perf ? "text-[1.1875rem]" : "text-[0.9688rem] sm:text-[1.0625rem]"}`}
                  onClick={() => {
                  setTab(k.kind); setResult(null);
                  window.setTimeout(() => document
                    .getElementById("play-detail")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
                }}
                >
                  <span aria-hidden className={`block ${perf ? "text-[1.375rem]" : "text-[1.25rem] leading-none"}`}>
                    {KIND_SYMBOL[k.kind] ?? "★"}
                  </span>
                  <span className="block [word-break:keep-all]">
                  {k.kind === "blackjack" ? "21"
                    : k.kind === "mines" ? "地雷探し"
                    : k.kind === "highlow" ? "ハイロー"
                    : k.kind === "shooting" ? "シューティング"
                    : k.kind === "dice" ? "ダイス"
                    : k.name.replace("星屑", "").replace("星", "")}
                  </span>
                  <span className={`hidden font-bold sm:block ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"} opacity-80`}>
                    {k.tagline}
                  </span>
                  {k.kind === playFeaturedKind() && (
                    <span className="mt-0.5 block rounded-full bg-[#c62828] px-1 py-px text-[0.75rem] font-black text-white">
                      今日のおすすめ 報酬1.25倍
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div id="play-detail" className="mt-4 scroll-mt-3">
              <GuideSections entry={playGuideOf(tab)} perf={perf} />
            </div>
            {["defense", "boss", "danmaku", "sniper", "slash"].includes(tab) && (
              <div
                className={`mt-2 rounded-2xl p-3 font-black leading-snug ${perf ? "bg-[#fff8e1] text-[1.125rem] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/20 text-[1.0312rem]"}`}
                role="status"
              >
                武器は2つまで持てる。手に持つ {weaponById(props.equippedWeapon).name}
                {props.equippedWeapon2
                  ? ` ・ 背負う ${weaponById(props.equippedWeapon2).name}`
                  : " ・ 背負う武器なし"}
                （所持 {props.ownedWeapons.length}/{WEAPONS.length}種）。
                開始前に2つまで選べて、戦いの途中で持ち替えられる。
                未所持の武器は討伐戦では使えない
              </div>
            )}
            <p className={`mt-1 font-bold tabular-nums ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-85`}>
              ベスト {((props.playBest[tab] ?? 0)).toLocaleString("ja-JP")}点 ・
              遊んだ回数 {props.playPlays[tab] ?? 0}回 ・
              報酬は得点次第で最大 参加費×{PLAY_MAX_MULT}
            </p>
            <p className={`mt-1 font-bold tabular-nums ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-85`}>
              広場の記録：合計 {totalPlays}回 ・ 称号「{playTitle}」
            </p>
            <div className={`mt-2 rounded-2xl p-3 font-black leading-snug ${perf ? "bg-[#fff8e1] text-[1.125rem] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/20 text-[1.0312rem]"}`}>
              対戦：ライバルより高得点で勝ち。勝てば報酬アップ＆レート上昇、
              連勝でさらにボーナス（最大+16%）、負ければレート下降。
              いまのレート {props.playRating}（{playLeague(props.playRating)}）
              {props.playStreak >= 1 ? `・${props.playStreak}連勝中` : ""}
              {props.playBestStreak >= 2 ? `（最高${props.playBestStreak}連勝）` : ""}
              <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="機械ライバルの強さ">
                <span>ライバルの強さ：</span>
                {PLAY_RIVAL_LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-label={`ライバル ${l.name}（目標約${Math.round(PLAY_RIVAL_TARGET[tab] * l.targetMul * playRivalRatingFactor(props.playRating)).toLocaleString("ja-JP")}点・勝てば報酬${l.winMul}倍）`}
                    aria-pressed={rivalLevel === l.id}
                    className={`rounded-full px-4 py-2 font-black tabular-nums ${
                      rivalLevel === l.id
                        ? "bg-[#c62828] text-white"
                        : perf ? "bg-white text-[#102027] ring-2 ring-[#90a4ae]" : "bg-white/15 text-white"
                    } ${perf ? "text-[1.1875rem]" : "text-[1.0312rem]"}`}
                    onClick={() => setRivalLevel(l.id)}
                  >
                    {l.name} 約{Math.round(PLAY_RIVAL_TARGET[tab] * l.targetMul * playRivalRatingFactor(props.playRating)).toLocaleString("ja-JP")}点
                  </button>
                ))}
              </div>
              <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
                普通はオンラインの狐のベスト記録が相手（いなければ機械・普通）。
                強い・最強の機械に勝つと報酬1.2倍・1.3倍とレートも大きく上がる。機械の調子で目標は毎回少しぶれる
              </p>
            </div>
            <div className="mt-3">
              <div className={`font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>参加費</div>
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
                    } ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}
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
                  } ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}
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
                  <p className={`font-black leading-snug ${perf ? "text-[1.3125rem]" : "text-[1.1875rem]"}`}>
                    所持コイン全部 {props.purseText}枚を
                    {def.name}の参加費にするよ。
                    得点が低ければ、コインはほぼ0枚になる。
                    報酬は最大で参加費×{PLAY_MAX_MULT}。
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      aria-label={`本当に全ベットで${def.name}を始める`}
                      className={`flex-1 rounded-2xl bg-[#c62828] py-4 font-black text-white ${perf ? "text-[1.5rem]" : "text-[1.3125rem]"}`}
                      onClick={() => start()}
                    >
                      本当に全ベットする
                    </button>
                    <button
                      type="button"
                      aria-label="全ベットをやめる"
                      className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[1.3125rem] text-white" : "bg-white/15 text-[1.1875rem] text-white"}`}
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
                  } ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
                  onClick={() => start()}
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
              <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
                途中でやめると参加費は戻らない。{props.rebirthUnlocked ? "道具は転生しても残る" : "道具は消えない"}
              </p>
            </div>
            <div className={`mt-2 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10"}`}>
              <button
                type="button"
                aria-expanded={rankOpen}
                aria-label={`${def.name}のオンラインランキングを${rankOpen ? "閉じる" : "開く"}`}
                className={`w-full text-left font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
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
                        } ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}
                      >
                        <span className="w-10 shrink-0 font-black">{e.rank}位</span>
                        <span className="min-w-0 flex-1 truncate">
                          {e.name}{e.isMe ? "（あなた）" : ""}{e.online ? " ●" : ""}
                        </span>
                        <span className="font-black">{e.score.toLocaleString("ja-JP")}点</span>
                      </li>
                    ))}
                    {ranking.myRank > 10 && (
                      <li className={`px-3 py-1 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"}`}>
                        あなたは{ranking.myRank}位。上の人を抜かそう
                      </li>
                    )}
                  </ol>
                ) : (
                  <p className={`mt-2 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"}`}>
                    {!props.onlineEnabled
                      ? "オンラインがオフのためランキングは表示できない"
                      : rankFetch && rankFetch.kind === tab
                          && rankFetch.state === "loading"
                        ? "ランキングを読み込み中…"
                        : rankFetch && rankFetch.kind === tab
                            && rankFetch.state === "error"
                          ? "ランキングを読み込めなかった（通信エラー）。遊び自体は遊べる"
                          : "まだ記録がない。遊んで最初の記録を作ろう"}
                  </p>
                )
              )}
              {rankOpen && props.onlineEnabled && (
                <button
                  type="button"
                  aria-label={`${def.name}のランキングを更新する`}
                  className={`mt-2 rounded-full px-4 py-1.5 font-black ${perf ? "bg-[#37474f] text-[1rem] text-white" : "bg-white/15 text-[0.9375rem] text-white"}`}
                  onClick={() => void fetchRanking(tab)}
                >
                  ランキングを更新
                </button>
              )}
            </div>

            <div className="mt-4" id="play-shop">
              <div className={`font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
                コイン道具屋（コインで買う道具・いま：{gear.name} 強さ{gear.power}）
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
                    className={`mt-2 w-full rounded-2xl bg-[#f9a825] py-3 font-black tabular-nums text-[#263238] active:scale-[0.99] disabled:opacity-40 ${perf ? "text-[1.3125rem]" : "text-[1.1875rem]"}`}
                    onClick={() => props.onBuyGearAll(tab)}
                  >
                    買えるだけ一気に買う（残り{unowned.length}個）
                  </button>
                );
              })()}
              <p className={`mt-1 font-bold leading-snug ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-90`}>
                いまの効果：{gearEffectText(tab, gear.power)}
                ・報酬+{(gear.power * 1).toFixed(0)}%
                （道具の強さ1ごとに報酬+1%、ボーナス合計は上限1.3倍）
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
                      <span className={`block font-black leading-tight ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
                        {g.name}
                        {equipped ? "（装備中）" : ""}
                      </span>
                      <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
                        {g.desc}
                      </span>
                      <span className={`mt-1 block font-black leading-snug ${perf ? "text-[1.0312rem]" : "text-[0.9375rem]"}`}>
                        強さ{g.power}・効果：{gearEffectText(g.kind, g.power)}
                        ・報酬+{(g.power * 1).toFixed(0)}%
                        {equipped
                          ? "（いまの効果）"
                          : g.power > gear.power
                            ? `（いまより報酬+${((g.power - gear.power) * 1).toFixed(0)}%）`
                            : g.power < gear.power
                              ? `（いまより報酬-${((gear.power - g.power) * 1).toFixed(0)}%）`
                              : ""}
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-3 py-1 font-black tabular-nums ${
                        owned ? "bg-black/15"
                        : afford ? "bg-[#f9a825] text-[#263238]"
                        : "bg-black/20"
                      } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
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
              <div className={`font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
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
                      <span className={`block font-black leading-tight ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
                        {c.name}{owned ? "（所持）" : ""}
                      </span>
                      <span className={`block font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
                        {c.desc}{props.rebirthUnlocked ? "・転生しても残る" : ""}
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-3 py-1 font-black tabular-nums ${
                        owned ? "bg-white/20"
                        : afford ? "bg-[#f9a825] text-[#263238]"
                        : "bg-black/20"
                      } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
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
                className={`cursor-pointer font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
                aria-label="ギャンブル限定アイテム一覧を開く"
              >
                ギャンブル限定アイテム（{Object.keys(props.gambleItems).length}/{GAMBLE_ITEMS.length}種・
                報酬+{(Object.keys(props.gambleItems).length * 0.3).toFixed(1)}%）
              </summary>
              <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
                ギャンブルで勝ったり高得点を出すと落ちる。売っていない。
                1種ごとに広場の報酬+0.3%{props.rebirthUnlocked ? "、転生しても残る" : ""}。
                余った分（2個目から）はコインに交換できる。各1個は残るのでボーナスは減らない
              </p>
              <button
                type="button"
                aria-label="限定アイテムの余りを全部コインに交換する"
                className={`mt-2 rounded-full px-4 py-2 font-black ${perf ? "bg-[#f9a825] text-[1.125rem] text-[#263238]" : "bg-[#f9a825] text-[1.0312rem] text-[#263238]"}`}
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
                      } ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
                    >
                      <span className="font-black">
                        [{GAMBLE_RARITIES[item.rarity]}]
                      </span>{" "}
                      {count > 0 ? `${item.name} ×${count}` : "？？？"}
                      {count > 1 && (
                        <button
                          type="button"
                          aria-label={`${item.name}の余り${count - 1}個をコインに交換する`}
                          className="ml-2 rounded-full bg-[#2e7d32] px-3 py-1 text-[0.8438rem] font-black text-white"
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
          <p className={`mt-3 rounded-2xl p-3 text-center font-black tabular-nums ${perf ? "bg-[#fff8e1] text-[1.25rem] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#f9a825]/25 text-[1.125rem]"}`} role="status">
            対戦相手：{session.rival.name}{session.rival.online ? "（オンライン）" : ""}
            ・目標 {session.rival.score.toLocaleString("ja-JP")}点を超えれば勝ち
            （報酬{session.rival.winMul}倍・レート上昇）
          </p>
        )}
        {session?.kind === "fishing" && (
          <FishingGame
            paused={quitAsk}
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            fishShards={props.fishShards}
            fishUpgrades={props.fishUpgrades}
            fishBestTier={props.fishBestTier}
            fishTierWins={props.fishTierWins}
            fishDex={props.fishDex}
            fishStreakBest={props.fishStreakBest}
            fishShinBestTier={props.fishShinBestTier}
            onBuyFishUpgrade={props.onBuyFishUpgrade}
            onFishRun={props.onFishRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "archery" && (
          <ArcheryGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "golf" && (
          <GolfGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            puttShards={props.puttShards}
            puttUpgrades={props.puttUpgrades}
            puttBestTier={props.puttBestTier}
            puttBestStrokes={props.puttBestStrokes}
            puttTierWins={props.puttTierWins}
            puttStreakBest={props.puttStreakBest}
            puttShinBestTier={props.puttShinBestTier}
            onBuyPuttUpgrade={props.onBuyPuttUpgrade}
            onPuttRun={props.onPuttRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "bowling" && (
          <BowlingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "crane" && (
          <CraneGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "stack" && (
          <StackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "speed" && (
          <SpeedGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "memory" && (
          <MemoryGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "daifugo" && (
          <DaifugoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "blackjack" && (
          <BlackjackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "reversi" && (
          <ReversiGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "maze" && (
          <MazeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "poker" && (
          <PokerGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "oldmaid" && (
          <OldMaidGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "highlow" && (
          <HighLowGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "gomoku" && (
          <GomokuGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "slot" && (
          <SlotGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "whack" && (
          <WhackGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "rhythm" && (
          <RhythmGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "merge" && (
          <MergeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "mines" && (
          <MinesGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "breakout" && (
          <BreakoutGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "snake" && (
          <SnakeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "blocks" && (
          <BlocksGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "match3" && (
          <Match3Game
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "darts" && (
          <DartsGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "pong" && (
          <PongGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            pongShards={props.pongShards}
            pongUpgrades={props.pongUpgrades}
            pongBestTier={props.pongBestTier}
            pongBestWinSec={props.pongBestWinSec}
            pongTierWins={props.pongTierWins}
            pongStreakBest={props.pongStreakBest}
            pongShinBestTier={props.pongShinBestTier}
            onBuyPongUpgrade={props.onBuyPongUpgrade}
            onPongRun={props.onPongRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "shooting" && (
          <ShootingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "math" && (
          <MathGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "dice" && (
          <DiceGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "autoslot" && (
          <AutoSlotGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "pachinko" && (
          <PachinkoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "roulette" && (
          <RouletteGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "horserace" && (
          <HorseRaceGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "wheel" && (
          <WheelGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "pusher" && (
          <PusherGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "scratch" && (
          <ScratchGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "bingo" && (
          <BingoGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "defense" && (
          <DefenseGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            equippedWeapon={props.equippedWeapon} equippedWeapon2={props.equippedWeapon2}
            muted={props.muted}
            defenseShards={props.defenseShards}
            defenseUpgrades={props.defenseUpgrades}
            defenseBestWave={props.defenseBestWave}
            onBuyDefenseUpgrade={props.onBuyDefenseUpgrade}
            onDefenseRun={props.onDefenseRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "boss" && (
          <BossGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            equippedWeapon={props.equippedWeapon} equippedWeapon2={props.equippedWeapon2}
            muted={props.muted}
            bossShards={props.bossShards}
            bossUpgrades={props.bossUpgrades}
            bossBestTier={props.bossBestTier}
            bossBestWinSec={props.bossBestWinSec}
            bossTierWins={props.bossTierWins}
            bossStreakBest={props.bossStreakBest}
            bossShinBestTier={props.bossShinBestTier}
            onBuyBossUpgrade={props.onBuyBossUpgrade}
            onBossRun={props.onBossRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "danmaku" && (
          <DanmakuGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            equippedWeapon={props.equippedWeapon} equippedWeapon2={props.equippedWeapon2}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "sniper" && (
          <SniperGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            equippedWeapon={props.equippedWeapon} equippedWeapon2={props.equippedWeapon2}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "slash" && (
          <SlashGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            ownedWeapons={props.ownedWeapons} weaponLv={props.weaponLv}
            equippedWeapon={props.equippedWeapon} equippedWeapon2={props.equippedWeapon2}
            muted={props.muted}
            slashShards={props.slashShards}
            slashUpgrades={props.slashUpgrades}
            slashBestTier={props.slashBestTier}
            slashBestWinSec={props.slashBestWinSec}
            slashTierWins={props.slashTierWins}
            slashStreakBest={props.slashStreakBest}
            slashShinBestTier={props.slashShinBestTier}
            onBuySlashUpgrade={props.onBuySlashUpgrade}
            onSlashRun={props.onSlashRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "connect4" && (
          <Connect4Game
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "airhockey" && (
          <AirHockeyGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            hockeyShards={props.hockeyShards}
            hockeyUpgrades={props.hockeyUpgrades}
            hockeyBestTier={props.hockeyBestTier}
            hockeyBestWinSec={props.hockeyBestWinSec}
            hockeyTierWins={props.hockeyTierWins}
            hockeyStreakBest={props.hockeyStreakBest}
            hockeyShinBestTier={props.hockeyShinBestTier}
            onBuyHockeyUpgrade={props.onBuyHockeyUpgrade}
            onHockeyRun={props.onHockeyRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "baseball" && (
          <BaseballGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            battingShards={props.battingShards}
            battingUpgrades={props.battingUpgrades}
            battingBestTier={props.battingBestTier}
            battingBestDist={props.battingBestDist}
            battingTierWins={props.battingTierWins}
            battingStreakBest={props.battingStreakBest}
            battingShinBestTier={props.battingShinBestTier}
            onBuyBattingUpgrade={props.onBuyBattingUpgrade}
            onBattingRun={props.onBattingRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "soccerpk" && (
          <SoccerPkGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            pkShards={props.pkShards}
            pkUpgrades={props.pkUpgrades}
            pkBestTier={props.pkBestTier}
            pkBestGoals={props.pkBestGoals}
            pkTierWins={props.pkTierWins}
            pkStreakBest={props.pkStreakBest}
            pkShinBestTier={props.pkShinBestTier}
            onBuyPkUpgrade={props.onBuyPkUpgrade}
            onPkRun={props.onPkRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "boxing" && (
          <BoxingGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            boxingShards={props.boxingShards}
            boxingUpgrades={props.boxingUpgrades}
            boxingBestTier={props.boxingBestTier}
            boxingChampWins={props.boxingChampWins}
            boxingBestKoSec={props.boxingBestKoSec}
            boxingTierWins={props.boxingTierWins}
            boxingStreakBest={props.boxingStreakBest}
            boxingShinBestTier={props.boxingShinBestTier}
            onBuyBoxingUpgrade={props.onBuyBoxingUpgrade}
            onBoxingRun={props.onBoxingRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "billiards" && (
          <BilliardsGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "ski" && (
          <SkiGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "hitblow" && (
          <HitBlowGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "crash" && (
          <CrashGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
          />
        )}
        {session?.kind === "tightrope" && (
          <TightropeGame
            light={light} perf={perf} power={gear.power} fee={session.feeLog >= 308 ? 1e308 : Math.pow(10, session.feeLog)}
            muted={props.muted}
            ropeShards={props.ropeShards}
            ropeUpgrades={props.ropeUpgrades}
            ropeBestTier={props.ropeBestTier}
            ropeBestClearSec={props.ropeBestClearSec}
            ropeTierWins={props.ropeTierWins}
            ropeStreakBest={props.ropeStreakBest}
            ropeShinBestTier={props.ropeShinBestTier}
            onBuyRopeUpgrade={props.onBuyRopeUpgrade}
            onRopeRun={props.onRopeRun}
            onFinish={(score, ratio, note) => finish(session, score, ratio, note)}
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
      <span className={`w-24 shrink-0 font-black ${props.perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        {props.label}
      </span>
      <div className={`h-6 flex-1 overflow-hidden rounded-full ${props.perf ? "bg-[#cfd8dc]" : "bg-white/20"}`}>
        <div className="h-full rounded-full" style={{ width: `${v}%`, background: props.color }} />
      </div>
      <span className={`w-14 shrink-0 text-right font-black tabular-nums ${props.perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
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
  // cg-remake13: true while the quit confirmation is open;
  // timed games freeze their clock instead of burning it
  paused?: boolean;
  onFinish: (score: number, ratio: number, note: string) => void;
}

// ---------- 星屑釣り ----------
// Six spots in a ladder, thirty species. Cast, wait out
// the nibble feints, strike when the bobber sinks, then
// hold/release against the fish's own habit (surge and
// jump are telegraphed: release in time). The fight step
// itself lives in play.ts so the win-rate sim drives the
// exact code the screen runs.

type FishPhase =
  | "select" | "ready" | "waiting" | "bite" | "reel"
  | "caught" | "escaped" | "choice";

type FishMode = "single" | "streak" | "shin";
const FISH_MODES: {
  id: FishMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一釣り",
    desc: "選んだ釣り場で5匹。目標点で次の釣り場が開く" },
  { id: "streak", name: "連釣挑戦",
    desc: "参加費1回で釣り場を連続挑戦。達成のたび切り上げか続行かを選べる。連勝で潮の星屑が増え、達成した釣り場は全て学習する" },
  { id: "shin", name: "真剣釣り",
    desc: "達成済みの釣り場限定。再戦学習が一段進んだ条件で釣り、潮の星屑は1.5倍。得点は正規化される" },
];

interface FishingProps extends GameProps {
  muted: boolean;
  fishShards: number;
  fishUpgrades: Record<string, number>;
  fishBestTier: number;
  fishTierWins: Record<string, number>;
  fishDex: Record<string, number>;
  fishStreakBest: number;
  fishShinBestTier: number;
  onBuyFishUpgrade: (id: string) => boolean;
  onFishRun: (
    shards: number, tierBeaten: number, caughtIds: string[],
    extra?: {
      beatenTiers?: number[]; streakWins?: number; shinTier?: number;
    },
  ) => void;
}

function FishingGame(props: FishingProps) {
  const { light, perf, power, fee, onFinish } = props;
  const up = props.fishUpgrades;
  const [spotTier, setSpotTier] = useState(
    Math.min(6, Math.max(1, props.fishBestTier + 1)));
  const [mode, setMode] = useState<FishMode>("single");
  const spot = FISH_SPOTS[spotTier - 1] ?? (FISH_SPOTS[0] as FishSpotDef);
  const selBeaten = spotTier <= props.fishBestTier;
  const effMode: FishMode =
    mode === "shin" && !selBeaten ? "single" : mode;
  const rematchLv = (props.fishTierWins[String(spotTier)] ?? 0) +
    (effMode === "shin" ? 1 : 0);
  const par = fishParams(power, up, spot, rematchLv);
  const effTarget = fishSpotTarget(spot, rematchLv);
  const runState = useRef({
    mode: "single" as FishMode, wins: 0,
    beaten: [] as number[], scores: [] as number[],
    shards: 0, caughtIds: [] as string[],
  });
  const st = useRef({
    phase: "select" as FishPhase,
    castIndex: 0,
    score: 0,
    caughtIds: [] as string[],
    caughtNames: [] as string[],
    rareCaught: 0,
    heat: 0,
    fish: null as FishDef | null,
    fight: fishFightStart(0),
    biteAt: 0,
    nibbles: [] as number[],
    biteStart: 0,
    reaction: 0,
    holding: false,
    phaseT: 0,
    timeLeft: 150,
    done: false,
    musicOn: true,
    warn: "" as "" | "surge" | "jump",
    warnActive: false,
    parts: [] as { x: number; y: number; vx: number; vy: number; t: number }[],
    msg: "釣り場を選んで始める",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const pausedRef = useRef(false);
  pausedRef.current = props.paused === true;
  const clockRef = useRef(createPauseClock());
  const runRef = useRef(props.onFishRun);
  runRef.current = props.onFishRun;
  const parRef = useRef(par);
  parRef.current = par;
  const spotRef = useRef(spot);
  spotRef.current = spot;
  const hudKey = useRef("");
  const audio = useRef<{ ctx: AudioContext; gain: GainNode; timer: number } | null>(null);

  const tone = useCallback((freq: number, dur: number, vol: number,
    type: OscillatorType = "sine", slide = 0, delay = 0) => {
    const a = audio.current;
    if (!a) return;
    const t0 = a.ctx.currentTime + delay;
    const osc = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.gain);
    osc.start(t0);
    osc.stop(t0 + dur);
  }, []);
  const noise = useCallback((dur: number, vol: number, freq: number) => {
    const a = audio.current;
    if (!a) return;
    const t0 = a.ctx.currentTime;
    const len = Math.max(1, Math.floor(a.ctx.sampleRate * dur));
    const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.ctx.createBufferSource();
    src.buffer = buf;
    const filter = a.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(a.gain);
    src.start(t0);
  }, []);
  const ensureAudio = useCallback(() => {
    if (perf || props.muted || audio.current) return;
    try {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      gain.connect(ctx.destination);
      const scale = [392, 440, 523.25, 587.33, 659.25, 783.99];
      let step = 0;
      const timer = window.setInterval(() => {
        if (!st.current.musicOn || st.current.phase === "select") return;
        const note = scale[(step * 3 + Math.floor(step / 3)) % scale.length] ?? 392;
        step += 1;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = note;
        g.gain.setValueAtTime(light ? 0.03 : 0.05, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
        osc.connect(g).connect(gain);
        osc.start(t0);
        osc.stop(t0 + 1.15);
        if (!light && step % 4 === 0) {
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          bass.type = "sine";
          bass.frequency.value = 98;
          bg.gain.setValueAtTime(0.045, t0);
          bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
          bass.connect(bg).connect(gain);
          bass.start(t0);
          bass.stop(t0 + 1.85);
        }
      }, light ? 1300 : 900);
      audio.current = { ctx, gain, timer };
    } catch { /* audio is decoration */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perf, props.muted, light]);
  useEffect(() => () => {
    if (audio.current) {
      window.clearInterval(audio.current.timer);
      void audio.current.ctx.close().catch(() => undefined);
      audio.current = null;
    }
  }, []);

  const splash = useCallback((x: number, y: number, n: number) => {
    if (light) return;
    const s = st.current;
    for (let i = 0; i < n; i++)
      s.parts.push({
        x, y, vx: (Math.random() - 0.5) * 190,
        vy: -60 - Math.random() * 150, t: 0,
      });
  }, [light]);

  const finishRound = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    const sp = spotRef.current;
    const run = runState.current;
    const lv = (props.fishTierWins[String(sp.tier)] ?? 0) +
      (run.mode === "shin" ? 1 : 0);
    const target = fishSpotTarget(sp, lv);
    const win = s.score >= target;
    const upTotal = FISH_UPGRADES.reduce(
      (a, def) => a + (up[def.id] ?? 0), 0);
    let plazaScore = fishConvertScore(s.score, sp.tier, upTotal, power);
    if (run.mode === "shin")
      plazaScore = Math.round(plazaScore / FISH_SHIN_SCORE_DIVISOR);
    const shards = Math.round(fishShardGain(
      sp.tier, win, s.caughtIds.length, s.rareCaught) *
      fishHarvestMul(up.harvest ?? 0) *
      (run.mode === "shin" ? FISH_SHIN_SHARD_MUL : 1));
    if (win) { tone(659.25, 0.3, 0.12, "triangle"); tone(987.77, 0.45, 0.12, "triangle", 0, 0.12); }
    if (run.mode === "streak") {
      run.scores.push(plazaScore);
      run.shards += shards;
      run.caughtIds.push(...s.caughtIds);
      if (win) {
        run.wins += 1;
        run.beaten.push(sp.tier);
        if (sp.tier < 6) {
          s.phase = "choice";
          s.msg = `${sp.name}達成！ ${run.wins}連勝`;
          setTick((v) => v + 1);
          return;
        }
      }
      s.done = true;
      const totalShards = run.shards + fishStreakShardBonus(run.wins);
      const won = run.scores.slice(0, run.wins);
      const lost = run.scores.slice(run.wins);
      const score = fishStreakScore(
        won, lost.length ? (lost[0] as number) : null);
      const top = run.beaten.length ? Math.max(...run.beaten) : 0;
      const note = `連釣挑戦 ${run.wins}連勝（潮の星屑+${totalShards}個） ${score}点`;
      s.msg = note;
      runRef.current(totalShards, top, [...run.caughtIds], {
        beatenTiers: run.beaten, streakWins: run.wins,
      });
      window.setTimeout(() => finishRef.current(score, score / 900, note), 1100);
      return;
    }
    s.done = true;
    const note = s.caughtIds.length === 0
      ? `${sp.name} 一匹も釣れなかった（潮の星屑+0個）`
      : `${sp.name} ${run.mode === "shin" ? "真剣釣り " : ""}${s.caughtNames.join("・")} ${s.score}点（目標${target}点）で${win ? "釣り場達成" : "目標に届かず"}・潮の星屑+${shards}個・広場の得点${plazaScore}点`;
    s.msg = note;
    runRef.current(shards, win ? sp.tier : 0, [...s.caughtIds],
      run.mode === "shin" && win ? { shinTier: sp.tier } : undefined);
    window.setTimeout(
      () => finishRef.current(plazaScore, plazaScore / 900, note), 1100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, up, power, props.fishTierWins]);

  const nextCast = useCallback(() => {
    const s = st.current;
    s.castIndex += 1;
    s.fish = null;
    s.holding = false;
    s.warn = "";
    if (s.castIndex >= 5) { finishRound(); return; }
    s.phase = "ready";
    s.msg = `${s.castIndex + 1}匹目。投げよう`;
  }, [finishRound]);

  const escape = useCallback((msg: string, now: number) => {
    const s = st.current;
    s.phase = "escaped";
    s.phaseT = now;
    s.holding = false;
    s.warn = "";
    s.heat = 0;
    s.msg = `${msg}。潮の熱は冷めた。次の魚は引きが戻るので、合わせと張りの適正を狙い直そう`;
    tone(240, 0.3, 0.09, "triangle", -110);
  }, [tone]);

  const press = useCallback(() => {
    if (pausedRef.current) return;
    const s = st.current;
    const now = clockRef.current.peek(performance.now());
    ensureAudio();
    if (s.phase === "ready") {
      const fish = fishPick(spotRef.current, parRef.current.tilt, Math.random);
      s.fish = fish;
      s.phase = "waiting";
      s.biteAt = now + 1.2 + Math.random() * 2.2;
      const count = fish.feint > 0
        ? Math.floor(Math.random() * (fish.feint + 1)) : 0;
      s.nibbles = [];
      for (let i = 0; i < count; i++)
        s.nibbles.push(now + 0.5 + Math.random() *
          Math.max(0.3, s.biteAt - now - 0.9));
      s.msg = "浮きを見て…小さく沈む前アタリに惑わされず、大きく沈んだら合わせる";
      noise(0.22, 0.1, 900);
      splash(470, 205, 8);
    } else if (s.phase === "waiting") {
      const nibbling = s.nibbles.some((t) => now >= t && now <= t + 0.3);
      escape(nibbling
        ? "前アタリに合わせた！逃げられた"
        : "早合わせ！逃げられた", now);
    } else if (s.phase === "bite" && s.fish) {
      s.reaction = now - s.biteStart;
      s.phase = "reel";
      s.fight = fishFightStart(Math.random() * 3);
      s.msg = `かかった！${FISH_PATTERN_NAME[s.fish.pattern]}の魚だ。長押しで巻いて、張りすぎたら離す`;
      noise(0.16, 0.12, 1600);
      splash(470, 215, 12);
    }
  }, [ensureAudio, escape, noise, splash]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const { dt, now } = clockRef.current.advance(
        performance.now(), pausedRef.current);
      const s = st.current;
      if (s.phase !== "select" && s.phase !== "choice" && !s.done) {
        s.timeLeft -= dt;
        if (s.timeLeft <= 0) {
          s.timeLeft = 0;
          s.msg = "時間切れ";
          finishRound();
        }
      }
      if (s.phase === "waiting") {
        for (const t of s.nibbles)
          if (now >= t && now - dt < t) { tone(720, 0.07, 0.05); splash(470, 208, 3); }
        if (now >= s.biteAt) {
          s.phase = "bite";
          s.biteStart = now;
          s.msg = "いまだ！合わせろ！";
          tone(1180, 0.1, 0.11, "square");
          tone(1180, 0.1, 0.11, "square", 0, 0.13);
          splash(470, 218, 10);
        }
      } else if (s.phase === "bite" && now - s.biteStart > parRef.current.windowSec / playDepthDifficulty(playDepthStage(s.heat))) {
        escape("合わせが遅れた…逃げられた", now);
      } else if (s.phase === "reel" && s.fish) {
        const pat = fishPatternAt(s.fish, s.fight.reelT, s.fight.seed);
        s.warn = pat.warn;
        s.warnActive = pat.active;
        const ev = fishFightStep(s.fight, s.fish, {
            ...parRef.current,
            tensionMul: parRef.current.tensionMul *
              playDepthDifficulty(playDepthStage(s.heat)),
          }, s.holding, dt);
        if (ev === "caught") {
          const fish = s.fish;
          const basePts = fishCatchPts(fish, s.reaction,
            parRef.current.windowSec, s.fight.goodT, s.fight.reelT);
          const quality = s.reaction <= parRef.current.windowSec * 0.5 &&
            s.fight.goodT >= s.fight.reelT * 0.5;
          const depth = playDepthPoints("fishing", basePts,
            playDepthStage(s.heat), quality);
          const pts = depth.points;
          s.score += pts;
          if (quality) s.heat += 1; else s.heat = 0;
          s.caughtIds.push(fish.id);
          s.caughtNames.push(fish.name);
          if (fish.rarity >= 2) s.rareCaught += 1;
          s.phase = "caught";
          s.phaseT = now;
          s.holding = false;
          s.warn = "";
          const isNew = !(props.fishDex[fish.id] ?? 0) &&
            s.caughtIds.filter((id) => id === fish.id).length === 1;
          s.msg = `${fish.name}（${FISH_RARITY_NAME[fish.rarity]}）を釣り上げた！ +${pts}点${depth.bonus > 0 ? `（潮の熱の伸び+${depth.bonus}点）` : ""}${quality ? `。潮の熱は段階${playDepthStage(s.heat)}、次の魚は引きが${Math.round((playDepthDifficulty(playDepthStage(s.heat)) - 1) * 100)}%強い` : "。合わせか張りが荒く、潮の熱は冷めた"}${isNew ? " 図鑑に新しい魚！" : ""}`;
          const base = 523.25 * Math.pow(1.12, fish.rarity);
          tone(base, 0.22, 0.12, "triangle");
          tone(base * 1.25, 0.22, 0.12, "triangle", 0, 0.1);
          tone(base * 1.5, 0.34, 0.12, "triangle", 0, 0.2);
          splash(320, 240, 16 + fish.rarity * 5);
        } else if (ev === "snap") {
          noise(0.2, 0.16, 2600);
          escape("糸が切れた！張りすぎだ", now);
        } else if (ev === "slip") {
          escape("針が外れた…緩めすぎだ", now);
        } else if (ev === "timeout") {
          escape("粘り負け…逃げられた", now);
        }
      } else if ((s.phase === "caught" || s.phase === "escaped") &&
        now - s.phaseT > 1.5 && !s.done) {
        nextCast();
      }
      for (const pt of s.parts) {
        pt.t += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 520 * dt;
      }
      s.parts = s.parts.filter((pt) => pt.t < 0.7);
      drawFishing(canvasRef.current, s, light, perf, now, spotRef.current);
      const key = `${s.phase}|${s.msg}|${s.score}|${s.castIndex}|${Math.round(s.fight.progress)}|${Math.round(s.fight.tension)}|${s.warn}${s.warnActive ? 1 : 0}|${Math.ceil(s.timeLeft)}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escape, finishRound, light, nextCast, noise, perf, splash, tone]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!e.repeat) press();
      st.current.holding = true;
    };
    const upKey = (e: KeyboardEvent) => {
      if (e.code === "Space") st.current.holding = false;
    };
    // cg-round79: フォーカス喪失でkeyupを取り逃がすと
    // 長押し状態が残るため、離れた時点で解く
    const onBlur = () => { st.current.holding = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [press]);

  const s = st.current;
  const startRound = (tier: number) => {
    ensureAudio();
    setSpotTier(tier);
    const sp = FISH_SPOTS[tier - 1] as FishSpotDef;
    s.phase = "ready";
    s.castIndex = 0;
    s.score = 0;
    s.caughtIds = [];
    s.caughtNames = [];
    s.rareCaught = 0;
    s.heat = 0;
    s.timeLeft = 150;
    s.done = false;
    s.fish = null;
    s.holding = false;
    s.warn = "";
    s.msg = `${sp.name}。投げて、浮きが沈むのを待とう`;
    setTick((v) => v + 1);
  };
  const dexKinds = FISH_DEFS.filter((f) => (props.fishDex[f.id] ?? 0) > 0).length;
  const dexTotal = Object.values(props.fishDex).reduce((a, b) => a + b, 0);

  if (s.phase === "select") {
    return (
      <div className="mt-3">
        <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
          <span>星屑釣り</span>
          <span>潮の星屑 {props.fishShards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
          <span>魚図鑑 {dexKinds}/{FISH_DEFS.length}種・合計{dexTotal}匹</span>
          {props.fishStreakBest > 0 &&
            <span>連釣最高{props.fishStreakBest}連勝</span>}
          {props.fishShinBestTier > 0 &&
            <span>真剣釣り最高 {FISH_SPOTS[props.fishShinBestTier - 1]?.name}達成</span>}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {FISH_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-label={`戦い方 ${m.name}`}
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-2xl px-2 py-2.5 font-black ${
                perf
                  ? mode === m.id
                    ? "bg-[#102027] text-white"
                    : "bg-[#eceff1] text-[#102027]"
                  : mode === m.id
                    ? "bg-[#f9a825] text-[#263238]"
                    : "bg-white/12 text-white"
              }`}
            >
              <span className="block text-[1.0312rem]">{m.name}</span>
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-[0.875rem] font-bold ${perf ? "text-[#37474f]" : "text-white/85"}`}>
          {(FISH_MODES.find((m) => m.id === mode) as
            typeof FISH_MODES[number]).desc}
          {mode === "shin" && !selBeaten &&
            "。選んだ釣り場はまだ達成していないので一釣りになる"}
          {mode === "streak" &&
            `。${spot.name}から始めて最後の釣り場まで進める`}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {FISH_SPOTS.map((sp) => {
            const locked = sp.tier > props.fishBestTier + 1;
            const lv = props.fishTierWins[String(sp.tier)] ?? 0;
            return (
              <button
                key={sp.tier}
                type="button"
                disabled={locked}
                aria-label={locked ? `${sp.name}はまだ開いていない` : `${sp.name}を選ぶ`}
                onClick={() => setSpotTier(sp.tier)}
                className={`rounded-2xl px-3 py-3 text-left font-black ${
                  locked ? "bg-[#455a64] text-white/50"
                    : sp.tier === spotTier ? "bg-[#0277bd] text-white"
                    : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/15 text-white"
                } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
              >
                {locked ? "？？？" : sp.name}
                <span className="block text-[0.875rem] font-bold opacity-85">
                  {locked ? "前の釣り場で目標を達成すると開く"
                    : `目標${fishSpotTarget(sp, lv)}点・5匹${lv > 0 ? `・再戦学習${lv}段` : ""}`}
                </span>
              </button>
            );
          })}
        </div>
        <p className={`mt-2 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-90`}>
          {spot.desc}。魚は{fishOfTier(spot.tier).map((f) => f.name).join("・")}。
          5匹の合計{effTarget}点で釣り場達成、潮の星屑を持ち帰る
          {rematchLv > 0 ? `。再戦学習${rematchLv}段で合わせの猶予が狭く、魚の引きが強く、目標も上がる` : ""}
          。永続強化と道具が強いほど広場の得点は割り引かれる。強化は達成しやすさと潮の星屑に効く
        </p>
        <div className="mt-2 grid gap-1.5">
          {FISH_UPGRADES.map((def) => {
            const lv = up[def.id] ?? 0;
            const cost = fishUpgradeCost(def, lv);
            return (
              <div key={def.id} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-black text-white"
                  style={{ background: def.color }}
                >{def.mark}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-black">{def.name} {lv}段</span>
                  <span className="block text-[0.8438rem] font-bold opacity-85">
                    {fishUpgradeText(def.id, lv)} → {fishUpgradeText(def.id, lv + 1)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${def.name}を潮の星屑${cost}個で買う`}
                  disabled={props.fishShards < cost}
                  onClick={() => props.onBuyFishUpgrade(def.id)}
                  className={`shrink-0 rounded-xl px-3 py-2 font-black text-white ${
                    props.fishShards < cost ? "bg-[#78909c]" : "bg-[#f57c00]"
                  }`}
                >{cost}個</button>
              </div>
            );
          })}
        </div>
        <details className={`mt-2 rounded-2xl px-3 py-2 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
          <summary className="cursor-pointer font-black" aria-label="魚図鑑を開く">
            魚図鑑 {dexKinds}/{FISH_DEFS.length}種（合計{dexTotal}匹）
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {FISH_DEFS.map((f) => {
              const count = props.fishDex[f.id] ?? 0;
              return (
                <div key={f.id} className={`rounded-xl px-2 py-1.5 text-[0.8438rem] font-bold ${count > 0 ? (perf ? "bg-white" : "bg-white/15") : "opacity-45"}`}>
                  <span className="font-black" style={{ color: count > 0 ? f.color : undefined }}>
                    {count > 0 ? f.name : "？？？"}
                  </span>
                  <span className="block opacity-85">
                    {count > 0
                      ? `${FISH_RARITY_NAME[f.rarity]}・${FISH_PATTERN_NAME[f.pattern]}・${count}匹`
                      : `${FISH_SPOTS[f.tier - 1]?.name ?? ""}にいる`}
                  </span>
                  {count > 0 && <span className="block opacity-75">{f.desc}</span>}
                </div>
              );
            })}
          </div>
        </details>
        <button
          type="button"
          aria-label={`${spot.name}で釣りを始める`}
          onClick={() => {
            runState.current = {
              mode: effMode, wins: 0, beaten: [], scores: [],
              shards: 0, caughtIds: [],
            };
            startRound(spotTier);
          }}
          className={`mt-3 w-full rounded-2xl bg-[#0277bd] py-5 font-black text-white ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
        >{effMode === "streak"
          ? `${spot.name}から連釣挑戦を始める`
          : effMode === "shin"
            ? `${spot.name}で真剣釣り`
            : `${spot.name}で釣る`}</button>
        <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
          投げて待ち、大きく沈んだら合わせ、長押しと離しで糸の張りを保つ。突進と跳躍の予告が出たら緩める。制限150秒
        </p>
      </div>
    );
  }

  if (s.phase === "choice") {
    const nextTier = Math.min(6, spotTier + 1);
    const next = FISH_SPOTS[nextTier - 1] as FishSpotDef;
    const nextLv = props.fishTierWins[String(nextTier)] ?? 0;
    const run = runState.current;
    const carry = run.shards + fishStreakShardBonus(run.wins);
    return (
      <div className="mt-3">
        <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
          <span>連釣挑戦</span>
          <span>{run.wins}連勝</span>
          <span>潮の星屑 {carry}個</span>
        </div>
        <p className={`mt-3 text-[1.1875rem] font-black ${perf ? "text-[#102027]" : "text-white"}`}>
          {run.wins}連勝！ 次は{next.name}
          （目標{fishSpotTarget(next, nextLv)}点・{next.desc}）。
          目標に届かないと連勝は終わり、得点も下がる
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            aria-label="次の釣り場へ進む"
            onClick={() => startRound(nextTier)}
            className="w-full rounded-2xl bg-[#0277bd] px-4 py-3.5 text-[1.25rem] font-black text-white active:scale-[0.98]"
          >
            次の釣り場へ進む（{next.name}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            onClick={() => {
              const totalShards = carry;
              const score = fishStreakScore(run.scores, null);
              const top = run.beaten.length ? Math.max(...run.beaten) : 0;
              const note = `連釣挑戦 ${run.wins}連勝で切り上げ（潮の星屑+${totalShards}個） ${score}点`;
              s.done = true;
              s.msg = note;
              runRef.current(totalShards, top, [...run.caughtIds], {
                beatenTiers: run.beaten, streakWins: run.wins,
              });
              finishRef.current(score, score / 900, note);
            }}
            className={`w-full rounded-2xl px-4 py-3 text-[1.125rem] font-black active:scale-[0.98] ${
              perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
            }`}
          >
            持ち点を精算して切り上げる（潮の星屑{carry}個を持ち帰る）
          </button>
        </div>
      </div>
    );
  }

  const btnLabel =
    s.phase === "ready" ? "投げる"
    : s.phase === "waiting" ? "待つ…（押すと早合わせ）"
    : s.phase === "bite" ? "合わせる！"
    : s.phase === "reel" ? "長押しで巻く（離すと緩む）"
    : "…";
  const warnText = s.phase === "reel" && s.warn
    ? s.warn === "surge"
      ? (s.warnActive ? "突進中！緩めろ！" : "突進が来る…緩める準備")
      : (s.warnActive ? "跳ねている！緩めろ！" : "跳ねる…緩める準備")
    : "";
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap items-center gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
        {runState.current.mode === "streak" &&
          <span>連釣 {runState.current.wins}連勝中</span>}
        {runState.current.mode === "shin" && <span>真剣釣り</span>}
        <span>{spot.name} {Math.min(5, s.castIndex + 1)}匹目 / 5匹</span>
        <span>得点 {s.score} / 目標{effTarget}</span>
        <span>潮の熱 段階{playDepthStage(s.heat)}（引き+{Math.round((playDepthDifficulty(playDepthStage(s.heat)) - 1) * 100)}%）</span>
        <span>残り{Math.ceil(s.timeLeft)}秒</span>
        <span>参加費 {fmtShort(fee)}枚</span>
        {!perf && !props.muted && (
          <button
            type="button"
            aria-label={s.musicOn ? "音楽を消す" : "音楽を出す"}
            onClick={() => { s.musicOn = !s.musicOn; setTick((v) => v + 1); }}
            className="rounded-xl bg-white/15 px-3 py-1 font-black text-white"
          >音楽{s.musicOn ? "出" : "消"}</button>
        )}
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full rounded-2xl"
        aria-label="釣り場の絵。浮きが大きく沈んだら合わせ、長押しと離しで糸の張りを保ちながら巻き取る"
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"} ${warnText ? "text-[#ff5252]" : ""}`} role="status">
        {warnText || s.msg}
      </p>
      {s.phase === "reel" && (
        <div className="grid gap-1.5">
          <Bar label="巻き取り" value={s.fight.progress} color="#66bb6a" perf={perf} />
          <Bar
            label="糸の張り" value={s.fight.tension} perf={perf}
            color={s.fight.tension > 88 ? "#e53935"
              : s.fight.tension >= par.sweetLo && s.fight.tension <= par.sweetHi
                ? "#ffb300" : "#90caf9"}
          />
          <p className={`font-bold ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"} opacity-80`}>
            張りは{Math.round(par.sweetLo)}〜{Math.round(par.sweetHi)}が適正。満タンが続くと糸が切れ、緩み続けると針が外れる
          </p>
        </div>
      )}
      <button
        type="button"
        aria-label={btnLabel}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.phase === "bite" ? "bg-[#e53935]" : "bg-[#0277bd]"
        } ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
        onPointerDown={(e) => { e.preventDefault(); press(); st.current.holding = true; }}
        onPointerUp={() => { st.current.holding = false; }}
        onPointerLeave={() => { st.current.holding = false; }}
        onPointerCancel={() => { st.current.holding = false; }}
      >
        {btnLabel}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
        スペースキーでも同じ操作
      </p>
    </div>
  );
}

function drawFishing(
  cv: HTMLCanvasElement | null,
  s: {
    phase: FishPhase; fish: FishDef | null; fight: FishFight;
    nibbles: number[]; holding: boolean;
    parts: { x: number; y: number; t: number }[];
  },
  light: boolean, perf: boolean, t: number,
  spot: FishSpotDef,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  const now = performance.now() / 1000;
  // sky
  if (perf) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); }
  else if (light) { ctx.fillStyle = "#e3f2fd"; ctx.fillRect(0, 0, W, H); }
  else {
    const g = ctx.createLinearGradient(0, 0, 0, 210);
    g.addColorStop(0, spot.sky[0]);
    g.addColorStop(1, spot.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // stars, denser in deeper spots
    ctx.fillStyle = "#fff8e1";
    const stars = 24 + spot.tier * 14;
    for (let i = 0; i < stars; i++) {
      const x = (i * 173 + 41) % W;
      const y = (i * 97 + 23) % 175;
      const r = 1 + (i % 3) * 0.7;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + i * 1.7) ** 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // moon
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath(); ctx.arc(628, 58, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spot.sky[0];
    ctx.beginPath(); ctx.arc(640, 50, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff8e1";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(spot.name, 18, 40);
  }
  // backdrop per scene
  if (!perf) {
    ctx.fillStyle = light ? "#a5d6a7" : "rgba(6,20,32,0.55)";
    if (spot.scene === "pond" || spot.scene === "lake") {
      for (let i = 0; i < 5; i++) {
        const x = 250 + i * 105;
        ctx.beginPath();
        ctx.moveTo(x, 196); ctx.lineTo(x + 34, 118 - (i % 2) * 22);
        ctx.lineTo(x + 68, 196); ctx.closePath(); ctx.fill();
      }
    } else if (spot.scene === "river") {
      ctx.beginPath();
      ctx.moveTo(190, 196); ctx.lineTo(330, 92); ctx.lineTo(450, 196);
      ctx.lineTo(560, 116); ctx.lineTo(720, 196); ctx.closePath(); ctx.fill();
    } else if (spot.scene === "cove" || spot.scene === "sea") {
      ctx.beginPath();
      ctx.moveTo(560, 196); ctx.lineTo(640, 128); ctx.lineTo(720, 196);
      ctx.closePath(); ctx.fill();
      if (!light) { // lighthouse beam post
        ctx.fillStyle = "#eceff1";
        ctx.fillRect(626, 84, 16, 52);
        ctx.fillStyle = "#e53935";
        ctx.fillRect(626, 96, 16, 10);
        ctx.fillStyle = "#fff59d";
        ctx.beginPath(); ctx.arc(634, 80, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else { // abyss crystals
      ctx.fillStyle = light ? "#b39ddb" : "rgba(126,87,194,0.5)";
      for (let i = 0; i < 4; i++) {
        const x = 300 + i * 115;
        ctx.beginPath();
        ctx.moveTo(x, 196); ctx.lineTo(x + 16, 118 - (i % 2) * 26);
        ctx.lineTo(x + 34, 196); ctx.closePath(); ctx.fill();
      }
    }
    if (spot.scene === "lake" && !light) { // fireflies
      ctx.fillStyle = "#fff59d";
      for (let i = 0; i < 16; i++) {
        const x = 220 + ((i * 131 + Math.sin(t + i) * 18) % 470);
        const y = 120 + ((i * 53) % 70) + Math.cos(t * 1.3 + i) * 6;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1) ** 2;
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // water
  if (perf) { ctx.fillStyle = "#bbdefb"; ctx.fillRect(0, 196, W, H - 196); }
  else if (light) { ctx.fillStyle = "#90caf9"; ctx.fillRect(0, 196, W, H - 196); }
  else {
    const g = ctx.createLinearGradient(0, 196, 0, H);
    g.addColorStop(0, spot.water);
    g.addColorStop(1, spot.deep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 196, W, H - 196);
    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      const y = 232 + i * 38;
      for (let x = 0; x <= W; x += 24)
        ctx.lineTo(x, y + Math.sin(x / 46 + t * 2 + i) * 4);
      ctx.stroke();
    }
  }
  // dock + fox
  ctx.fillStyle = perf ? "#8d6e63" : "#6d4c41";
  ctx.fillRect(0, 176, 200, 20);
  ctx.fillRect(26, 196, 16, 72);
  ctx.fillRect(148, 196, 16, 72);
  if (!perf) {
    // sitting fox silhouette with ears and tail
    ctx.fillStyle = light ? "#ef6c00" : "#e65100";
    ctx.beginPath(); ctx.ellipse(96, 150, 30, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(112, 116, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(98, 104); ctx.lineTo(94, 84); ctx.lineTo(110, 98); ctx.closePath();
    ctx.moveTo(118, 100); ctx.lineTo(124, 82); ctx.lineTo(130, 102); ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(62, 164, 26, 12, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3e0";
    ctx.beginPath(); ctx.ellipse(120, 122, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // rod, bending with tension
  const bend = s.phase === "reel" ? s.fight.tension / 100 : 0;
  const tipX = 438 - bend * 34;
  const tipY = 96 + bend * 30;
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(118, 142);
  ctx.quadraticCurveTo(270, 52 + bend * 16, tipX, tipY);
  ctx.stroke();
  const nibbling = s.phase === "waiting" &&
    s.nibbles.some((nt) => now >= nt && now <= nt + 0.3);
  const bobX = 478;
  const bobY = s.phase === "bite" ? 234
    : nibbling ? 216 : 207 + Math.sin(t * 3) * 3;
  if (s.phase === "waiting" || s.phase === "bite") {
    ctx.strokeStyle = light || perf ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    ctx.fillStyle = "#e53935";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, 0, Math.PI); ctx.fill();
    if (s.phase === "bite") {
      ctx.fillStyle = "#e53935";
      ctx.font = "900 64px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("！", bobX, bobY - 44);
    } else if (nibbling && !perf) {
      // 前アタリ: small ripples and a quiet label, so the
      // feint reads differently from the real bite
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = 0.75 - i * 0.3;
        ctx.beginPath();
        ctx.ellipse(bobX, bobY + 8, 18 + i * 14 +
          Math.sin(t * 9) * 3, 5 + i * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!light) {
        ctx.fillStyle = "rgba(255,248,225,0.9)";
        ctx.font = "900 19px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("前アタリ…", bobX, bobY - 30);
      }
    }
  }
  // fish
  if ((s.phase === "reel" || s.phase === "caught") && s.fish) {
    const fish = s.fish;
    const pat = fishPatternAt(fish, s.fight.reelT, s.fight.seed);
    let fx = 592 - s.fight.progress * 2.75;
    let fy = 336 - s.fight.progress * 0.95 + Math.sin(t * 9) * 6;
    if (fish.pattern === "runner") fx += Math.sin(t * 4.6) * 34;
    if (fish.pattern === "diver") fy += Math.max(0, pat.mul - 0.95) * 44;
    if (fish.pattern === "surge" && pat.active) fx += 42;
    if (fish.pattern === "jumper" && pat.active) fy -= 74;
    if (s.phase === "caught") { fx = 330; fy = 232; }
    drawFishShape(ctx, fish, fx, fy, t, light || perf);
    ctx.strokeStyle = light || perf ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(fx - fish.size * 0.8, fy);
    ctx.stroke();
    if (!perf && (pat.warn && s.phase === "reel")) {
      // telegraph ring closes in before the surge/jump
      if (!light) {
        ctx.strokeStyle = pat.active ? "#ff5252" : "#ffd54f";
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(fx, fy,
          fish.size * (pat.active ? 1.5 : 1.9 - (t % 0.5)),
          fish.size * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = pat.active ? "#ff5252" : "#ffd54f";
      ctx.font = "900 30px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pat.warn === "surge" ? "突進！" : "跳躍！", fx, fy - fish.size - 16);
    }
    if (!perf && !light && s.phase === "caught") {
      ctx.fillStyle = "#ffd54f";
      ctx.font = "900 26px sans-serif";
      ctx.textAlign = "center";
      for (let i = 0; i < 5; i++) {
        const a = t * 2.4 + i * (Math.PI * 2 / 5);
        ctx.fillText("★", fx + Math.cos(a) * (fish.size + 26),
          fy + Math.sin(a) * (fish.size * 0.6 + 14));
      }
    }
  }
  if (!perf && s.phase === "escaped" && s.fish) {
    // the fish that got away, swimming off to the right
    ctx.globalAlpha = 0.55;
    drawFishShape(ctx, s.fish, 620 + Math.sin(t * 3) * 8,
      330 + Math.sin(t * 6) * 5, t, light);
    ctx.globalAlpha = 1;
    if (!light) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(560, 322, 34 + Math.sin(t * 7) * 5, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // splash particles
  if (!light && !perf) {
    ctx.fillStyle = "#e1f5fe";
    for (const pt of s.parts) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / 0.7);
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  stageFinish(ctx, W, H, perf, light, "#29b6f6", performance.now());
}

// One drawn body per species shape: round, long, flat,
// eel, angler (with lure light), tuna (forked tail and
// fin), whale. Colour and accent come from the species.
function drawFishShape(
  ctx: CanvasRenderingContext2D, fish: FishDef,
  fx: number, fy: number, t: number, flat: boolean,
) {
  const size = fish.size;
  const wag = Math.sin(t * 10) * 0.14;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(-0.18 + wag * 0.4);
  ctx.fillStyle = fish.color;
  const bodyH = fish.shape === "flat" ? 0.3
    : fish.shape === "eel" ? 0.26
    : fish.shape === "whale" ? 0.52
    : fish.shape === "round" ? 0.5 : 0.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * bodyH, 0, 0, Math.PI * 2);
  ctx.fill();
  // tail
  ctx.beginPath();
  if (fish.shape === "tuna" || fish.shape === "whale") {
    ctx.moveTo(size * 0.85, 0);
    ctx.lineTo(size * 1.5, -size * 0.55);
    ctx.lineTo(size * 1.28, 0);
    ctx.lineTo(size * 1.5, size * 0.55);
  } else if (fish.shape === "eel") {
    ctx.moveTo(size * 0.8, -size * 0.16);
    ctx.lineTo(size * 1.55, Math.sin(t * 8) * 8);
    ctx.lineTo(size * 0.8, size * 0.16);
  } else {
    ctx.moveTo(size * 0.85, 0);
    ctx.lineTo(size * 1.45, -size * 0.5);
    ctx.lineTo(size * 1.45, size * 0.5);
  }
  ctx.closePath();
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = fish.accent;
  ctx.beginPath();
  ctx.moveTo(-size * 0.15, -size * bodyH * 0.85);
  ctx.lineTo(size * 0.18, -size * (bodyH + 0.34));
  ctx.lineTo(size * 0.42, -size * bodyH * 0.8);
  ctx.closePath();
  ctx.fill();
  if (!flat) {
    // stripes / spots by rarity
    ctx.fillStyle = fish.accent;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i <= fish.rarity; i++) {
      ctx.beginPath();
      ctx.ellipse(-size * 0.35 + i * size * 0.26, 0,
        size * 0.07, size * bodyH * 0.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (fish.shape === "angler") {
      ctx.strokeStyle = fish.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-size * 0.4, -size * bodyH * 0.8);
      ctx.quadraticCurveTo(-size * 0.75, -size * 0.95, -size * 0.95, -size * 0.55);
      ctx.stroke();
      ctx.fillStyle = "#fff59d";
      ctx.beginPath(); ctx.arc(-size * 0.95, -size * 0.5, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (fish.rarity >= 4) { // legendary star mark
      ctx.fillStyle = "#fff8e1";
      ctx.font = `900 ${Math.round(size * 0.55)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("★", 0, size * 0.2);
    }
  }
  if (!flat) {
    // pale belly and gill curve, so species read as
    // bodies rather than flat ellipses
    ctx.fillStyle = fish.accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(-size * 0.08, size * bodyH * 0.42,
      size * 0.72, size * bodyH * 0.52, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = fish.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-size * 0.34, 0, size * bodyH * 0.78,
      -1.1, 1.1);
    ctx.stroke();
    // pectoral fin, flapping
    ctx.fillStyle = fish.accent;
    ctx.beginPath();
    ctx.ellipse(-size * 0.18, size * bodyH * 0.55,
      size * 0.24, size * 0.11, 0.7 + wag, 0, Math.PI * 2);
    ctx.fill();
  }
  // eye
  ctx.fillStyle = "#102027";
  ctx.beginPath();
  ctx.arc(-size * 0.58, -size * 0.1, Math.max(3.5, size * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
    const onBlur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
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
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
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
      <p className={`mt-2 font-bold ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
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
// 18 courses in 6 tours of 3 holes. The roll is one
// consistent physics: charge sets launch speed, spin
// bends the friction curve, slope and grain accelerate
// the ball sideways, rough/sand multiply friction, a
// pond costs a penalty stroke, and the cup only takes
// the ball at a readable entry speed (fast off-centre
// entries lip out). Preview dots simulate the same
// physics, so a good read is rewarded exactly.

export const GOLF_COURSES = [
  {
    name: "星空グリーン",
    ball: [86, 332], hole: [624, 92],
    walls: [[300, 60, 26, 190], [470, 220, 26, 150]] as [number, number, number, number][],
    circles: [[392, 322, 34]] as [number, number, number][],
  },
  {
    name: "月明かりグリーン",
    ball: [86, 92], hole: [628, 330],
    walls: [[250, 170, 190, 26], [520, 40, 26, 170]] as [number, number, number, number][],
    circles: [[356, 316, 36]] as [number, number, number][],
  },
  {
    name: "大きなグリーン",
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

// slope (downhill direction deg, accel), grain （芝の目）
// direction/accel, and surface zones per course.
type PuttZone = { kind: "rough" | "sand" | "pond"; x: number; y: number; rx: number; ry: number };
export const GOLF_EXTRAS: {
  slopeDeg: number; slopeAcc: number; grainDeg: number; grainAcc: number;
  zones: PuttZone[];
}[] = [
  { slopeDeg: 200, slopeAcc: 26, grainDeg: 90, grainAcc: 8, zones: [{ kind: "rough", x: 430, y: 210, rx: 90, ry: 55 }] },
  { slopeDeg: 20, slopeAcc: 30, grainDeg: 160, grainAcc: 12, zones: [{ kind: "sand", x: 430, y: 180, rx: 70, ry: 45 }] },
  { slopeDeg: 90, slopeAcc: 34, grainDeg: 0, grainAcc: 8, zones: [{ kind: "rough", x: 180, y: 210, rx: 80, ry: 50 }, { kind: "rough", x: 540, y: 210, rx: 80, ry: 50 }] },
  { slopeDeg: 90, slopeAcc: 30, grainDeg: 200, grainAcc: 10, zones: [{ kind: "sand", x: 430, y: 210, rx: 65, ry: 42 }] },
  { slopeDeg: 270, slopeAcc: 28, grainDeg: 90, grainAcc: 10, zones: [{ kind: "pond", x: 360, y: 210, rx: 52, ry: 34 }] },
  { slopeDeg: 0, slopeAcc: 26, grainDeg: 90, grainAcc: 12, zones: [{ kind: "rough", x: 360, y: 180, rx: 110, ry: 36 }] },
  { slopeDeg: 180, slopeAcc: 24, grainDeg: 270, grainAcc: 8, zones: [{ kind: "pond", x: 360, y: 210, rx: 58, ry: 40 }] },
  { slopeDeg: 45, slopeAcc: 34, grainDeg: 180, grainAcc: 12, zones: [{ kind: "sand", x: 300, y: 300, rx: 70, ry: 44 }] },
  { slopeDeg: 90, slopeAcc: 30, grainDeg: 0, grainAcc: 10, zones: [{ kind: "rough", x: 360, y: 210, rx: 86, ry: 52 }] },
  { slopeDeg: 270, slopeAcc: 36, grainDeg: 90, grainAcc: 14, zones: [{ kind: "pond", x: 200, y: 210, rx: 54, ry: 36 }, { kind: "sand", x: 520, y: 210, rx: 60, ry: 40 }] },
  { slopeDeg: 90, slopeAcc: 38, grainDeg: 180, grainAcc: 12, zones: [{ kind: "rough", x: 360, y: 260, rx: 100, ry: 40 }] },
  { slopeDeg: 200, slopeAcc: 30, grainDeg: 45, grainAcc: 10, zones: [{ kind: "sand", x: 360, y: 300, rx: 66, ry: 42 }] },
  { slopeDeg: 0, slopeAcc: 30, grainDeg: 270, grainAcc: 14, zones: [{ kind: "pond", x: 410, y: 260, rx: 56, ry: 38 }] },
  { slopeDeg: 270, slopeAcc: 34, grainDeg: 90, grainAcc: 10, zones: [{ kind: "rough", x: 360, y: 210, rx: 70, ry: 60 }] },
  { slopeDeg: 135, slopeAcc: 32, grainDeg: 0, grainAcc: 12, zones: [{ kind: "sand", x: 360, y: 210, rx: 64, ry: 44 }] },
  { slopeDeg: 90, slopeAcc: 40, grainDeg: 200, grainAcc: 14, zones: [{ kind: "pond", x: 280, y: 210, rx: 54, ry: 36 }, { kind: "rough", x: 520, y: 140, rx: 80, ry: 44 }] },
  { slopeDeg: 180, slopeAcc: 30, grainDeg: 90, grainAcc: 12, zones: [{ kind: "sand", x: 360, y: 240, rx: 70, ry: 46 }] },
  { slopeDeg: 270, slopeAcc: 44, grainDeg: 180, grainAcc: 16, zones: [{ kind: "pond", x: 360, y: 110, rx: 58, ry: 36 }, { kind: "sand", x: 360, y: 320, rx: 64, ry: 42 }] },
];

export interface PuttBall {
  x: number; y: number; vx: number; vy: number;
  spin: number; spinT: number; lipWarned: boolean;
}
export interface PuttEnv {
  courseIdx?: number;
  course: (typeof GOLF_COURSES)[number];
  extras: (typeof GOLF_EXTRAS)[number];
  condMul: number; calmMul: number; spinMul: number;
  baseFriction: number; cupR: number; captureSpeed: number;
  // hole conditions (adapt-core): wind push while rolling
  windAccX?: number; windAccY?: number;
}
const PUTT_BALL_R = 11;
function puttSurfaceMul(env: PuttEnv, x: number, y: number): number {
  let mul = 1;
  for (const z of env.extras.zones) {
    const d = ((x - z.x) / z.rx) ** 2 + ((y - z.y) / z.ry) ** 2;
    if (d < 1) mul = Math.max(mul, z.kind === "sand" ? 3.2 : z.kind === "rough" ? 1.9 : 1);
  }
  return mul;
}
function puttInPond(env: PuttEnv, x: number, y: number): boolean {
  return env.extras.zones.some((z) => z.kind === "pond" &&
    ((x - z.x) / (z.rx - 6)) ** 2 + ((y - z.y) / (z.ry - 6)) ** 2 < 1);
}
// one physics step; returns "sunk" | "pond" | "lip" | ""
export function puttStep(env: PuttEnv, b: PuttBall, dt: number): string {
  const slopeA = (env.extras.slopeDeg * Math.PI) / 180;
  const grainA = (env.extras.grainDeg * Math.PI) / 180;
  const accX = Math.cos(slopeA) * env.extras.slopeAcc * env.condMul +
    Math.cos(grainA) * env.extras.grainAcc * env.condMul * env.calmMul;
  const accY = Math.sin(slopeA) * env.extras.slopeAcc * env.condMul +
    Math.sin(grainA) * env.extras.grainAcc * env.condMul * env.calmMul;
  const windX = env.windAccX ?? 0;
  const windY = env.windAccY ?? 0;
  // static friction: a dying ball settles on the slope
  // instead of creeping forever, unless the slope is
  // steep enough to beat the green's grip outright
  const grip = env.baseFriction * puttSurfaceMul(env, b.x, b.y) * 0.85;
  if (Math.hypot(b.vx, b.vy) >= 14 || Math.hypot(accX, accY) >= grip) {
    b.vx += (accX + windX) * dt;
    b.vy += (accY + windY) * dt;
  }
  // cup pull at dying speed, so a ball that reaches the
  // edge slowly drops instead of hanging on the lip
  const hx = env.course.hole[0];
  const hy = env.course.hole[1];
  const hd = Math.hypot(b.x - hx, b.y - hy);
  const sp0 = Math.hypot(b.vx, b.vy);
  if (hd < env.cupR * 1.9 && hd > 0.01 && sp0 < 210) {
    b.vx += ((hx - b.x) / hd) * 300 * dt;
    b.vy += ((hy - b.y) / hd) * 300 * dt;
  }
  b.spinT += dt;
  const spinFade = Math.max(0, 1 - b.spinT / 1.3);
  // topspin (+1) lowers friction so the ball runs out,
  // backspin (-1) raises it so the ball checks and stops
  const spinFriction = 1 - b.spin * 0.34 * env.spinMul * spinFade;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > 0) {
    const decel = env.baseFriction * puttSurfaceMul(env, b.x, b.y) *
      Math.max(0.45, spinFriction) + 0.00035 * sp * sp;
    const ns = Math.max(0, sp - decel * dt);
    b.vx *= ns / sp;
    b.vy *= ns / sp;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const R = PUTT_BALL_R;
  const bounce = (nx: number, ny: number) => {
    const dot = b.vx * nx + b.vy * ny;
    if (dot < 0) {
      b.vx -= 1.68 * dot * nx;
      b.vy -= 1.68 * dot * ny;
      b.vx *= 0.94;
      b.vy *= 0.94;
    }
  };
  if (b.x < R) { b.x = R; bounce(1, 0); }
  if (b.x > W - R) { b.x = W - R; bounce(-1, 0); }
  if (b.y < R) { b.y = R; bounce(0, 1); }
  if (b.y > H - R) { b.y = H - R; bounce(0, -1); }
  for (const [wx, wy, ww, wh] of env.course.walls) {
    const cx = Math.max(wx, Math.min(wx + ww, b.x));
    const cy = Math.max(wy, Math.min(wy + wh, b.y));
    const d = Math.hypot(b.x - cx, b.y - cy);
    if (d < R && d > 0.01) {
      const nx = (b.x - cx) / d;
      const ny = (b.y - cy) / d;
      b.x = cx + nx * R;
      b.y = cy + ny * R;
      bounce(nx, ny);
    }
  }
  for (const [cx, cy, cr] of env.course.circles) {
    const d = Math.hypot(b.x - cx, b.y - cy);
    if (d < cr + R && d > 0.01) {
      const nx = (b.x - cx) / d;
      const ny = (b.y - cy) / d;
      b.x = cx + nx * (cr + R);
      b.y = cy + ny * (cr + R);
      bounce(nx, ny);
    }
  }
  if (puttInPond(env, b.x, b.y)) return "pond";
  const hd2 = Math.hypot(b.x - hx, b.y - hy);
  const speedNow = Math.hypot(b.vx, b.vy);
  const backspinCheck = b.spin < 0 ? 55 * env.spinMul * spinFade : 0;
  if (hd2 < env.cupR &&
      (speedNow < env.captureSpeed + backspinCheck ||
        (hd2 < env.cupR * 0.45 && speedNow < env.captureSpeed + 150))) {
    b.x = hx;
    b.y = hy;
    b.vx = 0;
    b.vy = 0;
    return "sunk";
  }
  if (hd2 < env.cupR && !b.lipWarned) {
    b.lipWarned = true;
    return "lip";
  }
  return "";
}

interface GolfProps extends GameProps {
  muted: boolean;
  puttShards: number;
  puttUpgrades: Record<string, number>;
  puttBestTier: number;
  puttBestStrokes: number;
  puttTierWins: Record<string, number>;
  puttStreakBest: number;
  puttShinBestTier: number;
  onBuyPuttUpgrade: (id: string) => boolean;
  onPuttRun: (
    shards: number, tierBeaten: number, totalStrokes: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
}

type PuttMode = "single" | "streak" | "shin";
const PUTT_MODES: { id: PuttMode; name: string; desc: string }[] = [
  { id: "single", name: "一巡り",
    desc: "選んだ巡りと3ホール。目標打数以内で巡り達成" },
  { id: "streak", name: "連巡り挑戦",
    desc: "参加費1回で巡りを連続。勝つたび次の巡りへ進むか、芝の星屑を持ち帰って切り上げるか選べる。連勝ボーナス付き、倒した巡りは全て再戦学習する" },
  { id: "shin", name: "真剣巡り",
    desc: "達成済みの巡り限定。再戦学習を一段締めた条件で、芝の星屑1.5倍、得点は割り引かれる" },
];

function GolfGame(props: GolfProps) {
  const { light, perf, power, fee, onFinish } = props;
  const up = props.puttUpgrades;
  const [tourTier, setTourTier] = useState(
    Math.min(6, Math.max(1, props.puttBestTier + 1)));
  const [mode, setMode] = useState<PuttMode>("single");
  const tour = PUTT_TOURS[tourTier - 1] ?? PUTT_TOURS[0]!;
  const rematchLv = props.puttTierWins[String(tourTier)] ?? 0;
  // 真剣巡り is only for tours already cleared; picking
  // an uncleared tour falls back to 一巡り, said on screen
  const effMode: PuttMode =
    mode === "shin" && tourTier > props.puttBestTier ? "single" : mode;
  const rematchEff = rematchLv + (effMode === "shin" ? 1 : 0);
  const target = puttTargetStrokes(tour, rematchEff);
  const upTotal = PUTT_UPGRADES.reduce(
    (a, d) => a + (up[d.id] ?? 0), 0);
  const [showCondDetail, setShowCondDetail] = useState(false);
  const streakRun = useRef({
    wins: 0, beaten: [] as number[], wonScores: [] as number[],
    lostScore: null as number | null, shards: 0,
    bestStrokes: 0, strokesAll: 0,
  });
  const st = useRef({
    phase: "select" as "select" | "play" | "choice",
    holeIdx: 0, strokes: 0, total: 0, sunkHoles: 0, score: 0, heat: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0, spin: 0, spinT: 0, lipWarned: false } as PuttBall,
    shotStart: { x: 0, y: 0 },
    angle: 0, spinSel: 0, charging: false, charge: 0, chargeDir: 1,
    rolling: false, holeDone: false, done: false, timeLeft: 150,
    msg: "巡りを選んで始める", trail: [] as [number, number][],
    cond: PUTT_COND_CALM as PuttCond,
    stance: "normal" as PuttStance,
    lastStance: "normal" as PuttStance,
    parts: [] as { x: number; y: number; vx: number; vy: number; t: number; c: string }[],
    roll: 0, musicOn: true, nextHoleAt: 0,
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const runRef = useRef(props.onPuttRun);
  runRef.current = props.onPuttRun;
  const hudKey = useRef("");
  const audio = useRef<{ ctx: AudioContext; gain: GainNode; timer: number } | null>(null);
  const tourRef = useRef(tour);
  tourRef.current = tour;
  const rematchRef = useRef(rematchEff);
  rematchRef.current = rematchEff;
  const modeRef = useRef(effMode);
  modeRef.current = effMode;

  // Heat is an explicit argument, read by every caller at
  // call time (hole start, each rolling frame, each draw),
  // so the memoised callback can never serve a stale stage:
  // slope, grain, wind and cup size always match the heat
  // shown on screen.
  const envFor = useCallback((holeIdx: number, heat: number): PuttEnv => {
    const t = tourRef.current;
    const ci = t.courses[holeIdx] ?? 0;
    const lv = rematchRef.current;
    const cond = st.current.cond;
    const base = GOLF_EXTRAS[ci] ?? GOLF_EXTRAS[0]!;
    const heatEnv = puttHeatEnvValues({
      heat,
      baseSlopeAcc: base.slopeAcc, baseGrainAcc: base.grainAcc,
      condSlopeMul: cond.slopeMul, condGrainMul: cond.grainMul,
      windAcc: cond.windAcc, windDeg: cond.windDeg,
      cupBaseR: (13 + power * 2.2 + puttCupBonus(up.cup ?? 0)) *
        puttCupMul(lv),
    });
    return {
      courseIdx: ci,
      course: GOLF_COURSES[ci] ?? GOLF_COURSES[0],
      extras: {
        ...base,
        slopeDeg: base.slopeDeg + cond.slopeTurn,
        slopeAcc: heatEnv.slopeAcc,
        grainDeg: base.grainDeg + cond.grainTurn,
        grainAcc: heatEnv.grainAcc,
      },
      condMul: puttCondMul(lv),
      calmMul: puttCalmMul(up.calm ?? 0),
      spinMul: puttSpinMul(up.spin ?? 0),
      baseFriction: Math.max(96, 150 - power * 6) * cond.greenMul,
      cupR: heatEnv.cupR,
      captureSpeed: 245 + power * 9 +
        puttStanceMods(st.current.stance).captureAdd,
      windAccX: heatEnv.windAccX,
      windAccY: heatEnv.windAccY,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [power, up.calm, up.spin, up.cup]);

  const tone = useCallback((freq: number, dur: number, vol: number,
    type: OscillatorType = "sine", slide = 0) => {
    const a = audio.current;
    if (!a) return;
    const t0 = a.ctx.currentTime;
    const osc = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.gain);
    osc.start(t0);
    osc.stop(t0 + dur);
  }, []);
  const noise = useCallback((dur: number, vol: number, freq: number) => {
    const a = audio.current;
    if (!a) return;
    const t0 = a.ctx.currentTime;
    const len = Math.max(1, Math.floor(a.ctx.sampleRate * dur));
    const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.ctx.createBufferSource();
    src.buffer = buf;
    const filter = a.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(a.gain);
    src.start(t0);
  }, []);
  const ensureAudio = useCallback(() => {
    if (perf || props.muted || audio.current) return;
    try {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      gain.connect(ctx.destination);
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      let step = 0;
      const timer = window.setInterval(() => {
        if (!st.current.musicOn || st.current.phase !== "play") return;
        const note = scale[(step * 2 + Math.floor(step / 4)) % scale.length] ?? 523.25;
        step += 1;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = note;
        g.gain.setValueAtTime(light ? 0.035 : 0.06, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
        osc.connect(g).connect(gain);
        osc.start(t0);
        osc.stop(t0 + 0.95);
        if (!light && step % 4 === 0) {
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          bass.type = "sine";
          bass.frequency.value = 130.81;
          bg.gain.setValueAtTime(0.05, t0);
          bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
          bass.connect(bg).connect(gain);
          bass.start(t0);
          bass.stop(t0 + 1.65);
        }
      }, light ? 1100 : 720);
      audio.current = { ctx, gain, timer };
    } catch { /* audio is decoration */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perf, props.muted, light]);
  useEffect(() => () => {
    if (audio.current) {
      window.clearInterval(audio.current.timer);
      void audio.current.ctx.close().catch(() => undefined);
      audio.current = null;
    }
  }, []);

  const setupHole = useCallback((holeIdx: number) => {
    const s = st.current;
    s.cond = puttCondForHole(Math.random);
    s.stance = "normal";
    s.lastStance = "normal";
    const env = envFor(holeIdx, s.heat);
    s.holeIdx = holeIdx;
    s.strokes = 0;
    s.ball = {
      x: env.course.ball[0], y: env.course.ball[1], vx: 0, vy: 0,
      spin: 0, spinT: 0, lipWarned: false,
    };
    s.angle = Math.atan2(env.course.hole[1] - s.ball.y,
      env.course.hole[0] - s.ball.x);
    s.rolling = false;
    s.holeDone = false;
    s.trail = [];
    const cupDist = Math.round(Math.hypot(
      env.course.hole[0] - s.ball.x, env.course.hole[1] - s.ball.y));
    s.msg = `${env.course.name}。カップまで${cupDist}`;
  }, [envFor]);

  const settleStreak = useCallback(() => {
    const run = streakRun.current;
    const bonus = puttStreakShardBonus(run.wins);
    const shards = run.shards + bonus;
    const score = puttStreakScore(run.wonScores, run.lostScore);
    const top = run.beaten.length
      ? Math.max(...run.beaten) : 0;
    const note =
      `連巡り挑戦 ${run.wins}連勝（合計${run.strokesAll}打・` +
      `芝の星屑+${shards}個${bonus > 0 ? `、連勝ボーナス${bonus}個込み` : ""}）`;
    runRef.current(shards, top, run.bestStrokes, {
      beatenTiers: run.beaten, streakWins: run.wins,
    });
    window.setTimeout(
      () => finishRef.current(score, score / 600, note), 900);
  }, []);

  const finishTour = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    const t = tourRef.current;
    const tgt = puttTargetStrokes(t, rematchRef.current);
    const win = s.total > 0 && s.total <= tgt;
    const margin = tgt - s.total;
    const shin = modeRef.current === "shin";
    const shards = Math.round(puttShardGain(
      t.tier, win, margin, s.sunkHoles, s.total) *
      puttHarvestMul(up.harvest ?? 0) *
      (shin ? PUTT_SHIN_SHARD_MUL : 1));
    const converted = s.total <= 0 ? 0 : puttConvertScore(
      s.score, t, upTotal, power);
    const score = shin
      ? Math.round(converted / PUTT_SHIN_SCORE_DIVISOR) : converted;
    if (win) { tone(784, 0.35, 0.12, "triangle"); tone(1046.5, 0.5, 0.12, "triangle"); }
    if (modeRef.current === "streak") {
      const run = streakRun.current;
      run.shards += shards;
      run.strokesAll += s.total;
      if (s.total > 0 && (run.bestStrokes <= 0 ||
          s.total < run.bestStrokes))
        run.bestStrokes = s.total;
      if (win) {
        run.wins += 1;
        run.beaten.push(t.tier);
        run.wonScores.push(score);
        s.msg = `${t.name} ${s.total}打で巡り達成。${run.wins}連勝`;
        if (t.tier >= 6) {
          s.msg = `${t.name} ${s.total}打で巡り達成。全巡り制覇`;
          settleStreak();
        } else {
          window.setTimeout(() => {
            s.phase = "choice";
            s.done = false;
            setTick((v) => v + 1);
          }, 1100);
        }
      } else {
        run.lostScore = score;
        s.msg = s.total <= 0
          ? `${t.name} 打たずに時間切れ`
          : `${t.name} ${s.total}打（目標${tgt}打）で目標に届かず`;
        settleStreak();
      }
      return;
    }
    const label = shin ? "真剣巡り " : "";
    const note = s.total <= 0
      ? `${label}${t.name} 打たずに時間切れ（芝の星屑+0個）`
      : `${label}${t.name} ${s.total}打（目標${tgt}打）で${win ? "巡り達成" : "目標に届かず"}・芝の星屑+${shards}個`;
    s.msg = note;
    runRef.current(shards, win ? t.tier : 0, s.total,
      shin && win ? { shinTier: t.tier } : undefined);
    window.setTimeout(() => finishRef.current(score, score / 600, note), 1100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, up.harvest, upTotal, power, settleStreak]);

  const endHole = useCallback((sunk: boolean) => {
    const s = st.current;
    const t = tourRef.current;
    const par = t.pars[s.holeIdx] ?? 3;
    const env = envFor(s.holeIdx, s.heat);
    if (sunk) {
      s.sunkHoles += 1;
      const bold = s.strokes <= par
        ? puttStanceMods(s.lastStance).boldBonus : 0;
      const quality = s.strokes <= par;
      const depth = playDepthPoints("golf",
        Math.max(45, 170 - (s.strokes - par) * 50 +
          (s.strokes === 1 ? 40 : 0)) + bold,
        playDepthStage(s.heat), quality);
      s.score += depth.points;
      if (quality) s.heat += 1; else s.heat = 0;
      s.msg = `${s.strokes === 1 ? "ホールインワン！" : `${s.strokes}打でカップイン`}${bold > 0 ? `。一気に狙って決めたので得点+${bold}` : ""}${depth.bonus > 0 ? `。芝の熱の伸び+${depth.bonus}点` : ""}${quality ? `。芝の熱は段階${playDepthStage(s.heat)}、次のホールは傾斜と風が${Math.round((playDepthDifficulty(playDepthStage(s.heat)) - 1) * 100)}%強くカップも小さい` : "。基準打数を超えたので芝の熱は冷めた。次は安全に寄せて基準打数を狙おう"}`;
      noise(0.16, 0.16, 2600);
      tone(659.25, 0.22, 0.11, "triangle");
      tone(987.77, 0.34, 0.11, "triangle");
      if (!perf && !light) {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          s.parts.push({
            x: env.course.hole[0], y: env.course.hole[1],
            vx: Math.cos(a) * (60 + (i % 5) * 26),
            vy: Math.sin(a) * (60 + (i % 5) * 26) - 40,
            t: 0, c: ["#ffd54f", "#fff8e1", "#81c784"][i % 3]!,
          });
        }
      }
    } else {
      const dist = Math.hypot(s.ball.x - env.course.hole[0],
        s.ball.y - env.course.hole[1]);
      s.score += playDepthPoints("golf",
        Math.max(0, Math.round(110 - dist * 0.32)),
        playDepthStage(s.heat), false).points;
      s.heat = 0;
      s.msg = "カップインならず。芝の熱は冷めた。次は安全に寄せる打ち方で距離を合わせよう";
    }
    s.holeDone = true;
    s.rolling = false;
    s.nextHoleAt = performance.now() + 1150;
  }, [envFor, light, noise, perf, tone]);

  const releaseShot = useCallback(() => {
    const s = st.current;
    if (!s.charging || s.rolling || s.done || s.holeDone ||
        s.phase !== "play") return;
    s.charging = false;
    s.lastStance = s.stance;
    const speed = (120 + s.charge * 5.6) * (s.spinSel > 0 ? 1.04 : 1) *
      puttStanceMods(s.stance).speedMul;
    s.shotStart = { x: s.ball.x, y: s.ball.y };
    s.ball.vx = Math.cos(s.angle) * speed;
    s.ball.vy = Math.sin(s.angle) * speed;
    s.ball.spin = s.spinSel;
    s.ball.spinT = 0;
    s.ball.lipWarned = false;
    s.strokes += 1;
    s.total += 1;
    s.rolling = true;
    s.trail = [];
    s.msg = `${s.strokes}打目…`;
    noise(0.07, 0.10 + s.charge * 0.0012, 1800);
    tone(210 + s.charge * 2.2, 0.09, 0.10, "sine", -90);
    s.charge = 0;
  }, [noise, tone]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      if (s.phase === "play" && !s.done) {
        s.timeLeft -= dt;
        if (s.timeLeft <= 0) {
          s.timeLeft = 0;
          if (!s.holeDone) {
            const env = envFor(s.holeIdx, s.heat);
            const dist = Math.hypot(s.ball.x - env.course.hole[0],
              s.ball.y - env.course.hole[1]);
            if (s.total > 0) s.score += Math.max(0, Math.round(110 - dist * 0.32));
          }
          finishTour();
        }
      }
      if (s.phase === "play" && !s.rolling && !s.done && !s.holeDone) {
        if (keys.current.has("ArrowLeft")) s.angle -= 1.35 * dt;
        if (keys.current.has("ArrowRight")) s.angle += 1.35 * dt;
        if (s.charging) {
          const mods = puttStanceMods(s.stance);
          s.charge += s.chargeDir * 88 * puttChargeMul(up.putter ?? 0) *
            mods.chargeMul * dt;
          if (s.charge >= mods.chargeCap) {
            s.charge = mods.chargeCap; s.chargeDir = -1;
          }
          if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
        }
      }
      if (s.rolling) {
        const env = envFor(s.holeIdx, s.heat);
        const steps = 8;
        const sdt = dt / steps;
        let event = "";
        for (let i = 0; i < steps; i++) {
          event = puttStep(env, s.ball, sdt);
          if (event === "sunk" || event === "pond") break;
          if (event === "lip") s.msg = "カップの縁をかすめた。速すぎた";
        }
        s.roll += Math.hypot(s.ball.vx, s.ball.vy) * dt / PUTT_BALL_R;
        if (!perf) {
          s.trail.push([s.ball.x, s.ball.y]);
          if (s.trail.length > (light ? 14 : 34)) s.trail.shift();
        }
        if (event === "sunk") {
          endHole(true);
        } else if (event === "pond") {
          s.strokes += 1;
          s.total += 1;
          s.ball.x = s.shotStart.x;
          s.ball.y = s.shotStart.y;
          s.ball.vx = 0;
          s.ball.vy = 0;
          s.rolling = false;
          s.msg = "池に入った。罰打で打ち直し";
          noise(0.3, 0.14, 700);
          tone(320, 0.3, 0.08, "sine", -180);
          if (s.strokes >= 6) endHole(false);
        } else if (Math.hypot(s.ball.vx, s.ball.vy) < 8) {
          s.ball.vx = 0;
          s.ball.vy = 0;
          s.rolling = false;
          const env2 = envFor(s.holeIdx, s.heat);
          s.angle = Math.atan2(env2.course.hole[1] - s.ball.y,
            env2.course.hole[0] - s.ball.x);
          if (s.strokes >= 6) endHole(false);
          else {
            const d = Math.round(Math.hypot(s.ball.x - env2.course.hole[0],
              s.ball.y - env2.course.hole[1]));
            s.msg = `止まった。カップまで${d}。あと${6 - s.strokes}打`;
          }
        }
      }
      if (s.holeDone && !s.done && nowMs >= s.nextHoleAt) {
        if (s.holeIdx >= 2) finishTour();
        else setupHole(s.holeIdx + 1);
      }
      for (const p of s.parts) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
      }
      s.parts = s.parts.filter((p) => p.t < 0.9);
      if (s.phase === "play") {
        const gMods = puttStanceMods(s.stance);
        drawPutt(canvasRef.current, envFor(s.holeIdx, s.heat), s, light, perf,
          Math.max(0.18, puttGuideSec(up.read ?? 0) * gMods.guideMul +
            gMods.guideAdd), nowMs / 1000);
      }
      const key = `${s.phase}|${s.holeIdx}|${s.heat}|${s.strokes}|${s.total}|${Math.round(s.charge)}|${s.msg}|${s.rolling}|${s.done}|${Math.ceil(s.timeLeft)}|${s.spinSel}|${s.musicOn}|${s.stance}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [envFor, endHole, finishTour, light, noise, perf, setupHole, tone, up.putter, up.read]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        keys.current.add(e.code);
      }
      if (e.code === "Digit1") st.current.stance = "layup";
      if (e.code === "Digit2") st.current.stance = "normal";
      if (e.code === "Digit3") st.current.stance = "attack";
      if (e.code === "ArrowUp") { e.preventDefault(); st.current.spinSel = 1; }
      if (e.code === "ArrowDown") { e.preventDefault(); st.current.spinSel = -1; }
      if (e.code === "Space") {
        e.preventDefault();
        ensureAudio();
        const s = st.current;
        if (s.phase === "play" && !s.rolling && !s.done && !s.holeDone && !s.charging) {
          s.charging = true;
          s.charge = 0;
          s.chargeDir = 1;
        }
      }
    };
    const upKey = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      if (e.code === "Space") releaseShot();
    };
    const onBlur = () => {
      keys.current.clear();
      st.current.charging = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [ensureAudio, releaseShot]);

  const s = st.current;
  const startTour = (tier: number) => {
    ensureAudio();
    const t = PUTT_TOURS[tier - 1] ?? PUTT_TOURS[0]!;
    tourRef.current = t;
    rematchRef.current =
      (props.puttTierWins[String(tier)] ?? 0) +
      (effMode === "shin" ? 1 : 0);
    setTourTier(tier);
    s.phase = "play";
    s.total = 0;
    s.sunkHoles = 0;
    s.score = 0;
    s.heat = 0;
    s.timeLeft = 150;
    s.done = false;
    s.charging = false;
    s.charge = 0;
    setupHole(0);
    setTick((v) => v + 1);
  };
  if (s.phase === "choice") {
    const run = streakRun.current;
    const nextTier = Math.min(6, tourTier + 1);
    const next = PUTT_TOURS[nextTier - 1] ?? PUTT_TOURS[0]!;
    const nextLv = props.puttTierWins[String(nextTier)] ?? 0;
    const carry = run.shards + puttStreakShardBonus(run.wins);
    return (
      <div className="mt-3">
        <div className={`font-black tabular-nums ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}>
          連巡り挑戦 {run.wins}連勝中
        </div>
        <p className={`mt-2 font-bold ${perf ? "text-[1.125rem]" : "text-[1rem]"} opacity-90`}>
          {s.msg}。持ち点を精算して切り上げると芝の星屑{carry}個を持ち帰る。
          次は{next.name}（目標{puttTargetStrokes(next, nextLv)}打・
          {next.courses.map((ci) => GOLF_COURSES[ci]?.name).join("、")}）。
          負けると連勝ボーナスは増えず、得点は負けた巡りの分だけ下がる
        </p>
        <button
          type="button"
          aria-label={`次の巡り${next.name}へ進む`}
          onClick={() => startTour(nextTier)}
          className={`mt-3 w-full rounded-2xl bg-[#2e7d32] py-5 font-black text-white ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
        >次の巡りへ進む（{next.name}）</button>
        <button
          type="button"
          aria-label={`いま切り上げて芝の星屑${carry}個を持ち帰る`}
          onClick={() => { s.done = true; settleStreak(); }}
          className={`mt-2 w-full rounded-2xl bg-[#f57c00] py-5 font-black text-white ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
        >持ち点を精算して切り上げる（芝の星屑{carry}個）</button>
      </div>
    );
  }
  if (s.phase === "select") {
    return (
      <div className="mt-3">
        <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
          <span>星屑パット</span>
          <span>芝の星屑 {props.puttShards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
          {props.puttBestStrokes > 0 && <span>最少 {props.puttBestStrokes}打</span>}
          {props.puttStreakBest > 0 &&
            <span>連巡り最高 {props.puttStreakBest}連勝</span>}
          {props.puttShinBestTier > 0 &&
            <span>真剣巡り最高 {props.puttShinBestTier}巡り目</span>}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方">
          {PUTT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-label={`戦い方 ${m.name}`}
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-2xl px-2 py-3 font-black ${
                mode === m.id ? "bg-[#f57c00] text-white"
                  : "bg-white/15 text-white"
              } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
            >{m.name}</button>
          ))}
        </div>
        <p className={`mt-2 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-90`}>
          {PUTT_MODES.find((m) => m.id === mode)?.desc}
          {mode === "shin" && tourTier > props.puttBestTier
            ? "。選んだ巡りはまだ達成していないので一巡りになる" : ""}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PUTT_TOURS.map((t) => {
            const locked = t.tier > props.puttBestTier + 1;
            const lv = props.puttTierWins[String(t.tier)] ?? 0;
            return (
              <button
                key={t.tier}
                type="button"
                disabled={locked}
                aria-label={locked ? `${t.name}はまだ開いていない` : `${t.name}を選ぶ`}
                onClick={() => setTourTier(t.tier)}
                className={`rounded-2xl px-3 py-3 text-left font-black ${
                  locked ? "bg-[#455a64] text-white/50"
                    : t.tier === tourTier ? "bg-[#2e7d32] text-white"
                    : "bg-white/15 text-white"
                } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
              >
                {locked ? "？？？" : t.name}
                <span className="block text-[0.875rem] font-bold opacity-85">
                  {locked ? "前の巡りを達成すると開く"
                    : `目標${puttTargetStrokes(t, lv + (effMode === "shin" ? 1 : 0))}打・基準${puttParTotal(t)}打${lv > 0 ? `・再戦学習${lv}段` : ""}`}
                </span>
                <span className="block text-[0.8125rem] font-bold opacity-75">
                  {locked ? "？？？"
                    : t.courses.map((ci) => GOLF_COURSES[ci]?.name).join("・")}
                </span>
              </button>
            );
          })}
        </div>
        <p className={`mt-2 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"} opacity-90`}>
          {tour.desc}。3ホール合計{target}打以内で巡り達成、芝の星屑を持ち帰る
          {rematchEff > 0 ? `。再戦学習${rematchEff}段で傾斜と芝の目が強く、カップが小さい` : ""}
          {effMode === "streak" ? "。勝てば次の巡りへ進むか切り上げるか選べる" : ""}
          {effMode === "shin" ? "。真剣巡りは芝の星屑1.5倍、得点は割り引かれる" : ""}
        </p>
        <p className={`mt-1 font-bold ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"} opacity-80`}>
          永続強化と道具が強いほど広場の得点は割り引かれる。強化は巡りの達成と芝の星屑に効く
        </p>
        <div className="mt-2 grid gap-1.5">
          {PUTT_UPGRADES.map((def) => {
            const lv = up[def.id] ?? 0;
            const cost = puttUpgradeCost(def, lv);
            return (
              <div key={def.id} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-black text-white"
                  style={{ background: def.color }}
                >{def.mark}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-black">{def.name} 段階{lv}</span>
                  <span className="block text-[0.8438rem] font-bold opacity-85">
                    {puttUpgradeText(def.id, lv)} → {puttUpgradeText(def.id, lv + 1)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${def.name}を芝の星屑${cost}個で買う`}
                  disabled={props.puttShards < cost}
                  onClick={() => props.onBuyPuttUpgrade(def.id)}
                  className={`shrink-0 rounded-xl px-3 py-2 font-black text-white ${
                    props.puttShards < cost ? "bg-[#78909c]" : "bg-[#f57c00]"
                  }`}
                >{cost}個</button>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          aria-label={`${tour.name}を始める`}
          onClick={() => {
            streakRun.current = {
              wins: 0, beaten: [], wonScores: [], lostScore: null,
              shards: 0, bestStrokes: 0, strokesAll: 0,
            };
            startTour(tourTier);
          }}
          className={`mt-3 w-full rounded-2xl bg-[#2e7d32] py-5 font-black text-white ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
        >{effMode === "streak" ? `${tour.name}から連巡り挑戦`
          : effMode === "shin" ? `${tour.name}で真剣巡り`
          : `${tour.name}を始める`}</button>
        <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
          方向を決めて長押しで溜め、離して打つ。風・芝・傾斜・芝の目はホールごとに変わる。制限150秒
        </p>
      </div>
    );
  }
  const env = envFor(s.holeIdx, s.heat);
  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (s.rolling || s.charging || s.holeDone) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    if (Math.hypot(px - s.ball.x, py - s.ball.y) < 28) return;
    s.angle = Math.atan2(py - s.ball.y, px - s.ball.x);
  };
  const baseExtras = GOLF_EXTRAS[env.courseIdx ?? 0] ?? GOLF_EXTRAS[0]!;
  const condChips = puttCondChips(s.cond, baseExtras.slopeDeg, baseExtras.grainDeg);
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-black tabular-nums ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        {effMode === "streak" &&
          <span>連巡り{streakRun.current.wins}連勝中</span>}
        {effMode === "shin" && <span>真剣巡り</span>}
        <span>{s.holeIdx + 1}/3ホール {env.course.name} 基準{tour.pars[s.holeIdx]}打</span>
        <span>合計{s.total}打/目標{target}打</span>
        <span>芝の熱 段階{playDepthStage(s.heat)}（傾斜と風+{Math.round((playDepthDifficulty(playDepthStage(s.heat)) - 1) * 100)}%）</span>
        <span>残り{Math.ceil(s.timeLeft)}秒</span>
        {!perf && !props.muted && (
          <button
            type="button"
            aria-label={s.musicOn ? "音楽を消す" : "音楽を出す"}
            onClick={() => { s.musicOn = !s.musicOn; setTick((v) => v + 1); }}
            className="rounded-xl bg-white/15 px-3 py-1 font-black text-white"
          >音楽{s.musicOn ? "出" : "消"}</button>
        )}
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="パットのコース。なぞった方向に矢印が向き、長押しで強さを溜めて離すと打つ。傾斜の矢印と芝の目で曲がる"
        onPointerDown={aimFromPointer}
        onPointerMove={(e) => { if (e.buttons > 0) aimFromPointer(e); }}
      />
      <p className={`mt-1.5 min-h-[1.4em] font-black ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`} role="status">
        {s.msg}
      </p>
      {/* pre-putt conditions at a glance: four chips, the
          full reading only opens on demand */}
      <div className="mt-1 flex items-stretch gap-1.5" role="group" aria-label="ホールの条件">
        {condChips.map((chip) => (
          <div
            key={chip.label}
            className={`min-w-0 flex-1 rounded-xl px-1 py-1 text-center leading-tight ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"}`}
          >
            <span className="block text-[0.6875rem] font-bold opacity-75">{chip.label}</span>
            <span className="block whitespace-nowrap text-[0.9375rem] font-black">{chip.value}</span>
          </div>
        ))}
        <button
          type="button"
          aria-expanded={showCondDetail}
          aria-label={showCondDetail ? "条件の詳しい説明を閉じる" : "条件の詳しい説明を開く"}
          onClick={() => setShowCondDetail((v) => !v)}
          className={`shrink-0 rounded-xl px-2.5 font-black ${perf ? "bg-[#37474f] text-[0.9375rem] text-white" : "bg-white/15 text-[0.875rem] text-white"}`}
        >{showCondDetail ? "閉じる" : "詳しく"}</button>
      </div>
      {showCondDetail && (
        <p className={`mt-1.5 font-bold leading-snug ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"} opacity-90`}>
          条件は{puttCondText(s.cond, baseExtras.slopeDeg, baseExtras.grainDeg)}。
          {GOLF_SCENES[env.courseIdx ?? 0]?.hint ?? "傾斜と芝の目を読んで打つ"}。
          刻むは予測が長く安全、一気に狙うは予測が短いが基準打数以内で入れば得点+20。
          順回転は伸び、逆回転は止まり際で噛む。速すぎるとカップの縁をかすめて跳び越える。
          方向はコースをなぞるか左右の矢印、打ち方は数字キーでも替えられる
        </p>
      )}
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label="方向を左へ"
          className={`rounded-2xl px-5 py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowLeft"); }}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
          onPointerCancel={() => keys.current.delete("ArrowLeft")}
        >←</button>
        <button
          type="button"
          aria-label="方向を右へ"
          className={`rounded-2xl px-5 py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowRight"); }}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
          onPointerCancel={() => keys.current.delete("ArrowRight")}
        >→</button>
        <div className="flex-1">
          <Bar label="強さ" value={s.charge} color="#f57c00" perf={perf} />
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="打ち方">
        {([["layup", "安全に寄せる"], ["normal", "標準"], ["attack", "入れば得点+20"]] as const).map(([v, sub]) => (
          <button
            key={v}
            type="button"
            aria-label={`打ち方を${PUTT_STANCE_NAME[v]}にする`}
            aria-pressed={s.stance === v}
            disabled={s.rolling || s.charging}
            onClick={() => { s.stance = v; setTick((n) => n + 1); }}
            className={`rounded-2xl py-2 font-black leading-tight text-white ${
              s.stance === v ? "bg-[#ef6c00]" : "bg-white/15"
            } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
          >
            {PUTT_STANCE_NAME[v]}
            <span className="block text-[0.7188rem] font-bold opacity-85">{sub}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="回転">
        {([[-1, "逆回転", "止まり際で噛む"], [0, "無回転", "回転なし"], [1, "順回転", "伸びる"]] as const).map(([v, label, sub]) => (
          <button
            key={label}
            type="button"
            aria-label={`回転を${label}にする`}
            aria-pressed={s.spinSel === v}
            onClick={() => { s.spinSel = v; setTick((n) => n + 1); }}
            className={`rounded-2xl py-2 font-black leading-tight text-white ${
              s.spinSel === v ? "bg-[#6a1b9a]" : "bg-white/15"
            } ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}
          >
            {label}
            <span className="block text-[0.7188rem] font-bold opacity-85">{sub}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="長押しで強さを溜めて、離して打つ"
        disabled={s.rolling || s.done || s.holeDone}
        className={`mt-2.5 w-full touch-none select-none rounded-2xl py-4 font-black tabular-nums text-white ${
          s.rolling || s.done || s.holeDone ? "bg-[#90a4ae]" : "bg-[#2e7d32]"
        } ${perf ? "text-[1.625rem]" : "text-[1.375rem]"}`}
        onPointerDown={(e) => {
          e.preventDefault();
          ensureAudio();
          if (!s.rolling && !s.done && !s.holeDone) {
            s.charging = true;
            s.charge = 0;
            s.chargeDir = 1;
          }
        }}
        onPointerUp={releaseShot}
        onPointerLeave={releaseShot}
        onPointerCancel={releaseShot}
      >
        {s.rolling ? "転がっている…"
          : s.charging ? `離して打つ（強さ${Math.round(s.charge)}）`
          : "長押しで溜めて、離して打つ"}
      </button>
    </div>
  );
}

// Per-course scenery for 星屑パット: every one of the 18
// greens has its own turf palette, mowing pattern, flag
// colour, edge dressing and a one-line reading hint, so a
// course is recognisable before the first stroke. Pure
// canvas shapes, no images. 軽量 keeps palette + pattern
// only; パフォーマンス keeps flat silhouettes + labels.
interface PuttScene {
  base: string; alt: string; fringe: string; flag: string;
  pattern: "stripes" | "bands" | "diag" | "checker" | "rings" |
    "waves" | "stars" | "cross";
  decor: "stars" | "moon" | "crown" | "spiral" | "stones" |
    "reeds" | "lanterns" | "flowers" | "pines" | "shells" |
    "galaxy" | "hedge" | "bridge";
  hint: string;
}
const GOLF_SCENES: PuttScene[] = [
  { base: "#2e7d32", alt: "#35853a", fringe: "#1b5e20", flag: "#ffd54f",
    pattern: "stripes", decor: "stars",
    hint: "柵の隙間を抜けて右上のカップへ。深芝は転がりが鈍る" },
  { base: "#1f6f5b", alt: "#27806a", fringe: "#144d3f", flag: "#eceff1",
    pattern: "diag", decor: "moon",
    hint: "芝の目が強く曲がる。バンカーの手前で止めない" },
  { base: "#2f8f4e", alt: "#37a057", fringe: "#1e6335", flag: "#ffd54f",
    pattern: "checker", decor: "crown",
    hint: "真ん中の岩を避けてまっすぐ。傾斜は手前へ戻す向き" },
  { base: "#33691e", alt: "#3d7a24", fringe: "#22450f", flag: "#ff8a65",
    pattern: "rings", decor: "spiral",
    hint: "渦の壁に沿って回り込む。バンカーは近道の罠" },
  { base: "#4a7c59", alt: "#558a66", fringe: "#33573f", flag: "#fff8e1",
    pattern: "bands", decor: "stones",
    hint: "双子岩の間が通り道。真ん中の池に落とさない" },
  { base: "#2e7d32", alt: "#43a047", fringe: "#1b5e20", flag: "#ef5350",
    pattern: "diag", decor: "pines",
    hint: "ジグザグの壁を折り返す。深芝の帯で勢いが死ぬ" },
  { base: "#1b7a6e", alt: "#228a7c", fringe: "#11544c", flag: "#4fc3f7",
    pattern: "waves", decor: "reeds",
    hint: "真ん中の池を避けて柵の隙間へ。池は罰打で打ち直し" },
  { base: "#558b2f", alt: "#639c38", fringe: "#3a621e", flag: "#ffee58",
    pattern: "cross", decor: "lanterns",
    hint: "十字の壁は四つの部屋。バンカーのある部屋は遠回り" },
  { base: "#2c6e49", alt: "#357d55", fringe: "#1d4d32", flag: "#ffd54f",
    pattern: "checker", decor: "crown",
    hint: "王冠の真ん中がカップ。深芝に乗せると届かない" },
  { base: "#14586e", alt: "#1b6a82", fringe: "#0d3d4d", flag: "#fff9c4",
    pattern: "waves", decor: "moon",
    hint: "池とバンカーに挟まれた細い道。傾斜が強い" },
  { base: "#43a047", alt: "#4caf50", fringe: "#2e7d32", flag: "#ff7043",
    pattern: "bands", decor: "pines",
    hint: "階段の壁を一段ずつ。深芝の段で止まりやすい" },
  { base: "#2e7d5b", alt: "#37906b", fringe: "#1f5a41", flag: "#ffd54f",
    pattern: "stars", decor: "stars",
    hint: "星型に岩が並ぶ。バンカーを越える強さが要る" },
  { base: "#1b5e20", alt: "#256b29", fringe: "#123f16", flag: "#a5d6a7",
    pattern: "stripes", decor: "hedge",
    hint: "迷路の壁は跳ね返りで抜ける。池の位置を覚える" },
  { base: "#3d8b5f", alt: "#469c6c", fringe: "#2a6443", flag: "#8d6e63",
    pattern: "bands", decor: "bridge",
    hint: "橋の隙間だけが通り道。深芝の上で止めない" },
  { base: "#66bb6a", alt: "#74c478", fringe: "#43a047", flag: "#ec407a",
    pattern: "checker", decor: "flowers",
    hint: "四隅の岩と真ん中のバンカー。斜めの読みが決め手" },
  { base: "#1e88a8", alt: "#2798b8", fringe: "#14637a", flag: "#e1f5fe",
    pattern: "waves", decor: "reeds",
    hint: "波の傾斜が強い。池と深芝を避けて波に乗せる" },
  { base: "#7cb342", alt: "#8bc34a", fringe: "#558b2f", flag: "#ffb300",
    pattern: "diag", decor: "shells",
    hint: "宝島の囲いの中がカップ。バンカーが門番" },
  { base: "#1a3c5e", alt: "#224a73", fringe: "#10283f", flag: "#ffd54f",
    pattern: "stars", decor: "galaxy",
    hint: "銀河の傾斜と芝の目が最強。池とバンカーの間を抜く" },
];

function puttStar(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  r: number, color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// edge dressing: trees, lanterns, flowers and the like
// along the fringe, seeded by course so it never moves
function drawPuttDecor(
  ctx: CanvasRenderingContext2D, scene: PuttScene,
  seedIdx: number, nowSec: number,
) {
  let seed = 1234 + seedIdx * 777;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const spots: [number, number][] = [];
  for (let x = 34; x < W; x += 86) spots.push([x + rnd() * 30, 16]);
  for (let x = 34; x < W; x += 86) spots.push([x + rnd() * 30, H - 16]);
  for (let y = 70; y < H - 40; y += 92) {
    spots.push([16, y + rnd() * 26]);
    spots.push([W - 16, y + rnd() * 26]);
  }
  for (const [x, y] of spots) {
    const k = rnd();
    if (scene.decor === "pines" || scene.decor === "hedge") {
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(x - 2, y + 4, 4, 8);
      ctx.fillStyle = scene.decor === "hedge" ? "#1b5e20" : "#2e7d32";
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x + 11, y + 6);
      ctx.lineTo(x - 11, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x + 5, y - 2);
      ctx.lineTo(x - 5, y - 2);
      ctx.closePath();
      ctx.fill();
    } else if (scene.decor === "lanterns") {
      ctx.fillStyle = "#78909c";
      ctx.fillRect(x - 3, y - 4, 6, 14);
      ctx.fillStyle = "#37474f";
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 4);
      ctx.lineTo(x, y - 13);
      ctx.lineTo(x + 8, y - 4);
      ctx.closePath();
      ctx.fill();
      const glow = 0.55 + Math.sin(nowSec * 3 + x) * 0.2;
      ctx.fillStyle = `rgba(255,213,79,${glow})`;
      ctx.beginPath();
      ctx.arc(x, y + 1, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene.decor === "flowers") {
      for (let i = 0; i < 5; i++) {
        const fx = x + (rnd() - 0.5) * 26;
        const fy = y + (rnd() - 0.5) * 14;
        ctx.fillStyle = ["#ec407a", "#ffee58", "#ab47bc", "#ffffff"][i % 4]!;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 3.4, fy + Math.sin(a) * 3.4,
            2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#f9a825";
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (scene.decor === "stones" || scene.decor === "shells") {
      ctx.fillStyle = scene.decor === "shells" ? "#ffe0b2" : "#90a4ae";
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + k * 6, 7 + k * 4, k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(x - 3, y - 3, 5, 3, k, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene.decor === "reeds") {
      ctx.strokeStyle = "#2e7d32";
      ctx.lineWidth = 2.4;
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(nowSec * 2 + x + i) * 2;
        ctx.beginPath();
        ctx.moveTo(x + i * 4, y + 8);
        ctx.quadraticCurveTo(x + i * 4 + sway, y - 4,
          x + i * 5 + sway * 1.6, y - 13 - Math.abs(i) * -2);
        ctx.stroke();
      }
    } else if (scene.decor === "moon" || scene.decor === "galaxy" ||
        scene.decor === "stars" || scene.decor === "crown") {
      const tw = 0.5 + Math.sin(nowSec * 2.4 + x * 1.7 + y) * 0.35;
      puttStar(ctx, x, y, 5 + k * 4,
        `rgba(255,236,179,${Math.max(0.15, tw)})`);
    } else {
      ctx.fillStyle = "rgba(255,248,225,0.5)";
      ctx.beginPath();
      ctx.arc(x, y, 3 + k * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (scene.decor === "moon") {
    ctx.fillStyle = "#fff9c4";
    ctx.beginPath();
    ctx.arc(W - 52, 44, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scene.base;
    ctx.beginPath();
    ctx.arc(W - 40, 36, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  if (scene.decor === "crown") {
    ctx.fillStyle = "rgba(255,213,79,0.85)";
    const cx = W / 2, cy = 20;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 8);
    ctx.lineTo(cx - 22, cy - 8);
    ctx.lineTo(cx - 11, cy + 1);
    ctx.lineTo(cx, cy - 13);
    ctx.lineTo(cx + 11, cy + 1);
    ctx.lineTo(cx + 22, cy - 8);
    ctx.lineTo(cx + 22, cy + 8);
    ctx.closePath();
    ctx.fill();
  }
  if (scene.decor === "galaxy") {
    for (let i = 0; i < 26; i++) {
      const a = i * 0.55 + nowSec * 0.05;
      const r = 6 + i * 2.6;
      puttStar(ctx, 64 + Math.cos(a) * r, 52 + Math.sin(a) * r * 0.55,
        2.6, "rgba(179,157,219,0.8)");
    }
  }
  if (scene.decor === "bridge") {
    // planks across the middle gap of the bridge green
    ctx.fillStyle = "#8d6e63";
    for (let i = 0; i < 5; i++)
      ctx.fillRect(304 + i * 23, 196, 19, 28);
    ctx.fillStyle = "rgba(62,39,35,0.55)";
    for (let i = 0; i < 5; i++)
      ctx.fillRect(304 + i * 23, 196, 19, 4);
  }
}

function drawPutt(
  cv: HTMLCanvasElement | null,
  env: PuttEnv,
  s: {
    ball: PuttBall; angle: number; spinSel: number; charge: number;
    charging: boolean; rolling: boolean; holeDone: boolean;
    trail: [number, number][];
    parts: { x: number; y: number; t: number; c: string }[];
    roll: number; stance?: PuttStance; cond?: PuttCond;
  },
  light: boolean, perf: boolean, guideSec: number, nowSec: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  const { course, extras } = env;
  const scene = GOLF_SCENES[env.courseIdx ?? 0] ?? GOLF_SCENES[0]!;
  ctx.fillStyle = perf ? "#ffffff" : scene.base;
  ctx.fillRect(0, 0, W, H);
  if (!perf) {
    // mowing pattern, different on every green
    ctx.fillStyle = scene.alt;
    if (scene.pattern === "stripes") {
      for (let i = 0; i < 6; i++) ctx.fillRect(i * 120, 0, 60, H);
    } else if (scene.pattern === "bands") {
      for (let i = 0; i < 4; i++) ctx.fillRect(0, i * 105, W, 52);
    } else if (scene.pattern === "diag") {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      for (let i = -4; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 120, H);
        ctx.lineTo(i * 120 + 60, H);
        ctx.lineTo(i * 120 + 60 + H * 0.5, 0);
        ctx.lineTo(i * 120 + H * 0.5, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (scene.pattern === "checker") {
      for (let ix = 0; ix < 8; ix++)
        for (let iy = 0; iy < 5; iy++)
          if ((ix + iy) % 2 === 0)
            ctx.fillRect(ix * 90, iy * 84, 90, 84);
    } else if (scene.pattern === "rings") {
      for (let r = 420; r > 40; r -= 76) {
        ctx.beginPath();
        ctx.ellipse(360, 210, r, r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = scene.base;
        ctx.beginPath();
        ctx.ellipse(360, 210, r - 38, (r - 38) * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = scene.alt;
      }
    } else if (scene.pattern === "waves") {
      ctx.strokeStyle = scene.alt;
      ctx.lineWidth = 26;
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = 42 + row * 84 + Math.sin(x / 90 + row) * 16;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (scene.pattern === "stars") {
      for (let ix = 0; ix < 7; ix++)
        for (let iy = 0; iy < 4; iy++)
          puttStar(ctx, 60 + ix * 104 + (iy % 2) * 40, 56 + iy * 104,
            13, "rgba(255,248,225,0.10)");
    } else if (scene.pattern === "cross") {
      ctx.fillRect(330, 0, 60, H);
      ctx.fillRect(0, 180, W, 60);
    }
    if (!light) {
      const grad = ctx.createRadialGradient(360, 210, 120, 360, 210, 520);
      grad.addColorStop(0, "rgba(255,248,225,0.10)");
      grad.addColorStop(1, "rgba(0,0,0,0.18)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      drawPuttDecor(ctx, scene, env.courseIdx ?? 0, nowSec);
    }
    // fringe frame so the green reads as a kept course
    ctx.strokeStyle = scene.fringe;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.strokeStyle = "rgba(255,248,225,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, W - 24, H - 24);
  }
  // zones: deep rough, raked sand, pond — each with its
  // own lip and texture so the surface reads at a glance
  for (const z of extras.zones) {
    if (!perf && !light) {
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 5, z.rx + 3, z.ry + 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(z.x, z.y, z.rx, z.ry, 0, 0, Math.PI * 2);
    if (!perf && z.kind === "pond" && !light) {
      const pg = ctx.createRadialGradient(
        z.x - z.rx * 0.3, z.y - z.ry * 0.3, 6, z.x, z.y, z.rx);
      pg.addColorStop(0, "#42a5f5");
      pg.addColorStop(0.6, "#1565c0");
      pg.addColorStop(1, "#0d47a1");
      ctx.fillStyle = pg;
    } else {
      ctx.fillStyle = perf
        ? z.kind === "pond" ? "#90caf9" : z.kind === "sand" ? "#ffe082" : "#c8e6c9"
        : z.kind === "pond" ? "#1565c0" : z.kind === "sand" ? "#e6cf9a" : "#1b5e20";
    }
    ctx.fill();
    if (!perf && !light && z.kind === "pond") {
      // lily pads and reeds on the rim
      ctx.fillStyle = "#2e7d32";
      for (let i = 0; i < 3; i++) {
        const lx = z.x + Math.cos(i * 2.2 + 0.6) * z.rx * 0.55;
        const ly = z.y + Math.sin(i * 2.2 + 0.6) * z.ry * 0.5;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 11, 7, i, 0.4, Math.PI * 2 - 0.4);
        ctx.fill();
      }
      ctx.fillStyle = "#f8bbd0";
      ctx.beginPath();
      ctx.arc(z.x + z.rx * 0.4, z.y - z.ry * 0.35, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1b5e20";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        const rx0 = z.x + Math.cos(a) * z.rx * 0.97;
        const ry0 = z.y + Math.sin(a) * z.ry * 0.97;
        const sway = Math.sin(nowSec * 2 + i * 1.3) * 2;
        ctx.beginPath();
        ctx.moveTo(rx0, ry0 + 4);
        ctx.quadraticCurveTo(rx0 + sway, ry0 - 8, rx0 + sway * 1.7, ry0 - 16);
        ctx.stroke();
      }
    }
    if (!perf && !light && z.kind === "sand") {
      // rake arcs in the bunker
      ctx.strokeStyle = "rgba(141,110,99,0.45)";
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.rx * (0.35 + i * 0.2),
          z.ry * (0.35 + i * 0.2), 0, 0.3, Math.PI * 1.7);
        ctx.stroke();
      }
    }
    if (!perf && !light && z.kind === "rough") {
      // grass tufts standing in the deep rough
      ctx.strokeStyle = "rgba(165,214,167,0.75)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996;
        const r = Math.sqrt((i + 0.5) / 26);
        const tx = z.x + Math.cos(a) * z.rx * r * 0.9;
        const ty = z.y + Math.sin(a) * z.ry * r * 0.9;
        ctx.beginPath();
        ctx.moveTo(tx, ty + 3);
        ctx.lineTo(tx - 3, ty - 5);
        ctx.moveTo(tx, ty + 3);
        ctx.lineTo(tx + 1, ty - 7);
        ctx.moveTo(tx, ty + 3);
        ctx.lineTo(tx + 4, ty - 4);
        ctx.stroke();
      }
    }
    if (!perf && z.kind === "pond" && !light) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const rr = 0.35 + i * 0.22 + Math.sin(nowSec * 2 + i) * 0.03;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.rx * rr, z.ry * rr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (!perf && z.kind !== "pond") {
      ctx.fillStyle = z.kind === "sand" ? "rgba(141,110,99,0.5)" : "rgba(129,199,132,0.55)";
      const n = light ? 14 : 34;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996;
        const r = Math.sqrt((i + 0.5) / n);
        ctx.fillRect(z.x + Math.cos(a) * z.rx * r * 0.92,
          z.y + Math.sin(a) * z.ry * r * 0.92, 3, 3);
      }
    }
    if (perf) {
      ctx.fillStyle = "#263238";
      ctx.font = "900 17px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(z.kind === "pond" ? "池" : z.kind === "sand" ? "砂" : "深芝",
        z.x, z.y + 6);
    }
  }
  // slope chevrons: downhill direction, bigger and
  // brighter where the slope (with rematch learning) is
  // steep; grain shows as small flowing dots instead, so
  // the two bends never read as the same thing
  if (!perf) {
    const a = (extras.slopeDeg * Math.PI) / 180;
    const steep = Math.min(1.6,
      (extras.slopeAcc * env.condMul) / 34);
    ctx.strokeStyle = light ? "rgba(38,50,56,0.35)"
      : `rgba(255,248,225,${0.2 + steep * 0.16})`;
    ctx.lineWidth = 2.4 + steep * 1.4;
    ctx.lineCap = "round";
    for (let gx = 60; gx < W; gx += 120) {
      for (let gy = 52; gy < H; gy += 104) {
        const ox = Math.cos(a) * (9 + steep * 6);
        const oy = Math.sin(a) * (9 + steep * 6);
        const px = -Math.sin(a) * (6 + steep * 4);
        const py = Math.cos(a) * (6 + steep * 4);
        ctx.beginPath();
        ctx.moveTo(gx - ox + px, gy - oy + py);
        ctx.lineTo(gx + ox, gy + oy);
        ctx.lineTo(gx - ox - px, gy - oy - py);
        ctx.stroke();
      }
    }
    if (!light) {
      const ga = (extras.grainDeg * Math.PI) / 180;
      ctx.fillStyle = "rgba(255,236,179,0.55)";
      for (let gx = 36; gx < W; gx += 72) {
        for (let gy = 30; gy < H; gy += 64) {
          const flow = ((nowSec * 14 + gx + gy) % 18) - 9;
          ctx.beginPath();
          ctx.arc(gx + Math.cos(ga) * flow, gy + Math.sin(ga) * flow,
            2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  // walls as wooden rails, circles as mossy rocks
  for (const [x, y, w, h] of course.walls) {
    if (!perf && !light) {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(x + 4, y + 6, w, h);
    }
    ctx.fillStyle = perf ? "#37474f" : "#5d4037";
    ctx.fillRect(x, y, w, h);
    if (!perf) {
      ctx.fillStyle = "#8d6e63";
      if (w >= h) ctx.fillRect(x, y, w, Math.min(7, h));
      else ctx.fillRect(x, y, Math.min(7, w), h);
      ctx.fillStyle = "#3e2723";
      const posts = Math.max(2, Math.floor(Math.max(w, h) / 64));
      for (let i = 0; i <= posts; i++) {
        const px = w >= h ? x + (w / posts) * i - 4 : x + w / 2 - 4;
        const py = w >= h ? y + h / 2 - 4 : y + (h / posts) * i - 4;
        ctx.fillRect(px, py, 8, 8);
      }
    }
  }
  for (const [x, y, r] of course.circles) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = perf ? "#78909c" : "#607d8b";
    ctx.fill();
    if (!perf) {
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.20)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56,142,60,0.45)";
      ctx.fill();
      if (!light) {
        // cracks and a moss cap on the rock
        ctx.strokeStyle = "rgba(38,50,56,0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - r * 0.5, y - r * 0.1);
        ctx.lineTo(x - r * 0.1, y + r * 0.2);
        ctx.lineTo(x + r * 0.3, y + r * 0.05);
        ctx.stroke();
        ctx.fillStyle = "rgba(102,187,106,0.8)";
        ctx.beginPath();
        ctx.ellipse(x - r * 0.15, y - r * 0.72, r * 0.42, r * 0.18,
          -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // cup + flag: mown collar, dark cup with an inner
  // , and the course's own flag colour and emblem
  const [hx, hy] = course.hole;
  ctx.beginPath();
  ctx.arc(hx, hy, env.cupR + 9, 0, Math.PI * 2);
  ctx.fillStyle = perf ? "#eceff1" : "rgba(255,248,225,0.30)";
  ctx.fill();
  if (!perf && !light) {
    ctx.beginPath();
    ctx.arc(hx, hy, env.cupR + 9, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,248,225,0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(hx, hy, env.cupR, 0, Math.PI * 2);
  if (!perf && !light) {
    const cg = ctx.createRadialGradient(
      hx - env.cupR * 0.3, hy - env.cupR * 0.3, 2, hx, hy, env.cupR);
    cg.addColorStop(0, "#37474f");
    cg.addColorStop(1, "#050d12");
    ctx.fillStyle = cg;
  } else {
    ctx.fillStyle = "#102027";
  }
  ctx.fill();
  ctx.strokeStyle = perf ? "#263238" : "#eceff1";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hx, hy, env.cupR, 0, Math.PI * 2);
  ctx.stroke();
  if (!perf && !light) {
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx + 3, hy + 2);
    ctx.lineTo(hx + 26, hy + 16);
    ctx.stroke();
  }
  ctx.strokeStyle = perf ? "#263238" : "#eceff1";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx, hy - 62);
  ctx.stroke();
  const wave = perf || light ? 0 : Math.sin(nowSec * 5) * 4;
  ctx.fillStyle = perf ? "#e53935" : scene.flag;
  ctx.beginPath();
  ctx.moveTo(hx, hy - 62);
  ctx.quadraticCurveTo(hx + 18, hy - 58 + wave, hx + 36, hy - 50 + wave);
  ctx.quadraticCurveTo(hx + 18, hy - 44 + wave, hx, hy - 38);
  ctx.closePath();
  ctx.fill();
  if (!perf && !light)
    puttStar(ctx, hx + 13, hy - 50 + wave * 0.6, 5.5,
      "rgba(38,50,56,0.55)");
  // wind arrow: direction and strength readable at a
  // glance, in every quality (flat arrow + label)
  if (s.cond && s.cond.windLv > 0) {
    const wa = (s.cond.windDeg * Math.PI) / 180;
    const wx = 52, wy = 44, wl = 16 + s.cond.windLv * 9;
    ctx.strokeStyle = perf ? "#263238" : "#fff8e1";
    ctx.fillStyle = perf ? "#263238" : "#fff8e1";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(wa) * wl, wy - Math.sin(wa) * wl);
    ctx.lineTo(wx + Math.cos(wa) * wl, wy + Math.sin(wa) * wl);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(wa) * (wl + 10), wy + Math.sin(wa) * (wl + 10));
    ctx.lineTo(wx + Math.cos(wa + 2.6) * 13, wy + Math.sin(wa + 2.6) * 13);
    ctx.lineTo(wx + Math.cos(wa - 2.6) * 13, wy + Math.sin(wa - 2.6) * 13);
    ctx.closePath();
    ctx.fill();
    ctx.font = "900 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("風", wx, wy + 34);
  }
  // preview dots from the same physics, with a bold aim
  // arrow at the ball so direction reads before charging
  if (!s.rolling && !s.holeDone) {
    const ax = s.ball.x + Math.cos(s.angle) * 52;
    const ay = s.ball.y + Math.sin(s.angle) * 52;
    ctx.strokeStyle = perf ? "#102027" : "#ffd54f";
    ctx.fillStyle = perf ? "#102027" : "#ffd54f";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(s.ball.x + Math.cos(s.angle) * 16,
      s.ball.y + Math.sin(s.angle) * 16);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax + Math.cos(s.angle) * 16, ay + Math.sin(s.angle) * 16);
    ctx.lineTo(ax + Math.cos(s.angle + 2.65) * 15,
      ay + Math.sin(s.angle + 2.65) * 15);
    ctx.lineTo(ax + Math.cos(s.angle - 2.65) * 15,
      ay + Math.sin(s.angle - 2.65) * 15);
    ctx.closePath();
    ctx.fill();
    const charge = s.charging ? s.charge : 42;
    const speed = (120 + charge * 5.6) * (s.spinSel > 0 ? 1.04 : 1) *
      puttStanceMods(s.stance ?? "normal").speedMul;
    const ghost: PuttBall = {
      x: s.ball.x, y: s.ball.y,
      vx: Math.cos(s.angle) * speed, vy: Math.sin(s.angle) * speed,
      spin: s.spinSel, spinT: 0, lipWarned: true,
    };
    const steps = Math.floor(guideSec / 0.045);
    for (let i = 0; i < steps; i++) {
      puttStep(env, ghost, 0.045);
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, Math.max(2.5, 5 - i * 0.12), 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#263238"
          : `rgba(255,224,130,${Math.max(0.25, 0.95 - i * 0.045)})`;
        ctx.fill();
      }
      if (Math.hypot(ghost.vx, ghost.vy) < 8) break;
    }
    if (s.charging) {
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 20, -Math.PI / 2,
        -Math.PI / 2 + (s.charge / 100) * Math.PI * 2);
      ctx.strokeStyle = s.charge > 82 ? "#e53935" : "#f9a825";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }
  // trail
  if (!perf && s.trail.length > 1) {
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.trail[0]![0], s.trail[0]![1]);
    for (const [tx, ty] of s.trail) ctx.lineTo(tx, ty);
    ctx.stroke();
  }
  // ball with and rolling stripe
  if (!s.holeDone || Math.hypot(s.ball.x - hx, s.ball.y - hy) > 1) {
    if (!perf) {
      ctx.beginPath();
      ctx.ellipse(s.ball.x + 4, s.ball.y + 7, 10, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(s.ball.x, s.ball.y, PUTT_BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = perf ? "#263238" : "#90a4ae";
    ctx.lineWidth = 2;
    ctx.stroke();
    const sa = s.roll;
    ctx.strokeStyle = "#f9a825";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.ball.x + Math.cos(sa) * 8, s.ball.y + Math.sin(sa) * 8);
    ctx.lineTo(s.ball.x - Math.cos(sa) * 8, s.ball.y - Math.sin(sa) * 8);
    ctx.stroke();
    if (!perf) {
      ctx.fillStyle = "rgba(144,164,174,0.7)";
      for (let i = 0; i < 4; i++) {
        const a = sa + (i * Math.PI) / 2 + 0.7;
        ctx.beginPath();
        ctx.arc(s.ball.x + Math.cos(a) * 5.5, s.ball.y + Math.sin(a) * 5.5,
          1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const p of s.parts) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / 0.9);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  stageFinish(ctx, W, H, perf, light, "#ffd54f", nowSec * 1000);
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
    const onBlur = () => {
      keys.current.clear();
      st.current.charging = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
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
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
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
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button" aria-label="左へ曲げる（投げる前は狙いを左へ）"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowLeft"); }}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
          onPointerCancel={() => keys.current.delete("ArrowLeft")}
        >←</button>
        <button
          type="button" aria-label="右へ曲げる（投げる前は狙いを右へ）"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowRight"); }}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
          onPointerCancel={() => keys.current.delete("ArrowRight")}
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
        } ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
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
      <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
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
  { name: "星柄キャンディ", pts: 80, weight: 0.4, color: "#f48fb1", r: 20 },
  { name: "星のぬいぐるみ", pts: 150, weight: 0.8, color: "#90caf9", r: 26 },
  { name: "金の星", pts: 260, weight: 1.3, color: "#ffd54f", r: 24 },
  { name: "王冠", pts: 450, weight: 1.9, color: "#ba68c8", r: 28 },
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
    const onBlur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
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
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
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
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex gap-2">
        <button
          type="button" aria-label="アームを左へ"
          className={`flex-1 rounded-2xl py-4 font-black ${perf ? "bg-[#37474f] text-[1.625rem] text-white" : "bg-white/15 text-[1.5rem] text-white"}`}
          onPointerDown={() => keys.current.add("ArrowLeft")}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
          onPointerCancel={() => keys.current.delete("ArrowLeft")}
        >←</button>
        <button
          type="button" aria-label="アームを右へ"
          className={`flex-1 rounded-2xl py-4 font-black ${perf ? "bg-[#37474f] text-[1.625rem] text-white" : "bg-white/15 text-[1.5rem] text-white"}`}
          onPointerDown={() => keys.current.add("ArrowRight")}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
          onPointerCancel={() => keys.current.delete("ArrowRight")}
        >→</button>
      </div>
      <button
        type="button"
        aria-label="アームを落として掴む"
        disabled={s.phase !== "move"}
        className={`mt-3 w-full rounded-2xl py-5 font-black text-white ${
          s.phase !== "move" ? "bg-[#90a4ae]" : "bg-[#00838f]"
        } ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
        onClick={drop}
      >
        {s.phase === "move" ? "落として掴む" : "アームが動いている…"}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
        金の星と王冠は重い。中心を掴まないと持ち上げ途中で落ちる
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
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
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
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`} role="status">
        {s.msg}
      </p>
      <button
        type="button"
        aria-label="ブロックを落とす"
        disabled={s.done || !!s.falling}
        className={`mt-1 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.done || s.falling ? "bg-[#90a4ae]" : "bg-[#ef6c00]"
        } ${perf ? "text-[1.75rem]" : "text-[1.5rem]"}`}
        onPointerDown={(e) => { e.preventDefault(); drop(); }}
      >
        落とす！
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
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
    const onBlur = () => {
      keys.current.clear();
      st.current.drag = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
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
      className={`rounded-2xl px-6 py-4 font-black ${perf ? "bg-[#37474f] text-[1.625rem] text-white" : "bg-white/15 text-[1.5rem] text-white"}`}
      onPointerDown={() => keys.current.add(key)}
      onPointerUp={() => keys.current.delete(key)}
      onPointerLeave={() => keys.current.delete(key)}
      onPointerCancel={() => keys.current.delete(key)}
    >{glyph}</button>
  );
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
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
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`} role="status">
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
      <p className={`mt-1 text-center font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-80`}>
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
