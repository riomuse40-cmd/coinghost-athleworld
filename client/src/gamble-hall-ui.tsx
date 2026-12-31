// ギャンブルホール: a building in the gathering hall,
// separate from 遊び広場. Inside is an arcade floor: rows
// of cabinets with marquee lights, and the fox picks a
// machine, sits down, puts coins in and plays — selecting
// a cabinet never charges; the bet is taken at the seat.
// The slot is the main machine and
// it pays in real coins — the bet is a share of the purse
// (or a fixed tier, or everything), the payout lands in
// the purse as a number that visibly jumps. The main slot
// has no upgrades: 777 pays 777x, ★★★ 50x, ◆◆◆ 10x
// and ●▲■✦ 4x, exactly as the paytable says. This is
// the user's latest explicit spec (2026-12-20:
// 「ほか3連4倍じゃないようにして 一番低くて4倍
// 次に10倍 次に50倍にして」, 777 may be lowered);
// never revert to the old 777/100/all-4x table.
// The other gambling games live here too, settled the
// same way: fee in, chips out as coins.
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  fmtLog10, GAMBLE_DUEL_DROPS, isFourKDisplay, JACKPOT_EMPTY_LOG,
  rewardSpectacle,
  weaponById, type GambleDuelSource, type QualityMode,
} from "./game";
import { ReelColumn } from "./reel";
import {
SLOT_POOL_RATE, SLOT_SYMBOLS, arrangeNearMiss, gridMultiplier,
pickSlotSymbol, reachInfo, reelDurations, winTierFor,
} from "./slot-logic";
import { BlackjackGame } from "./cards-ui";
import { HighLowGame, PokerGame, SlotGame } from "./more-games-ui";
import { DiceGame } from "./extra-games-ui";
import { CrashGame } from "./new-games-ui";
import {
  closeGuideDetail, gambleGuideOf, guideDetailOf,
  initialGuideDetail, openGuideDetail, type GuideDetailState,
} from "./play-guide";
import { GuideSections } from "./play-guide-ui";
import { guardHeldEnter, nextAutoState } from "./rapid-input";
import {
BingoGame, HorseRaceGame, PachinkoGame, PusherGame,
RouletteGame, ScratchGame, WheelGame,
} from "./gamble-ui";

// Bet parsing / log10 coin math lives in gamble-bet.ts
// (split 2026-12-26, bodies verbatim); the names this
// file used to export are re-exported so callers and
// sims keep importing them from here.
import {
  BET_UNITS, fmtNetLog, logAdd, parseBetInput, sessionNetStep,
  wholeBetLog,
  type BetParse,
} from "./gamble-bet";
export { BET_UNITS, parseBetInput, wholeBetLog, type BetParse };

export interface GambleHallProps {
  perf: boolean;
  pretty?: boolean;
  quality?: QualityMode;
  // measured frame rate / press latency, shown small in
  // the hall header: the tower HUD is behind this panel,
  // so without it the hall's own cost is invisible
  fps?: number;
  inputMs?: number;
  inputMaxMs?: number;
  purseText: string;
  purseLog: number;
  gambleLv: Record<string, number>;
  jackpotLog: number;
  spins: number;
  wonLog: number;
  itemKinds: number;
  onBet: (betLog: number) => boolean;
  onWin: (winLog: number) => void;
  onJackpot: (log: number) => void;
  onBuyUpgrade: (id: string, count: number) => number;
  onDrop: (outcome: "win" | "lose" | "draw", ratio: number) => string[];
  // ギャンブル限定武器: pity counters + ownership for the
  // rate/ceiling line, and the per-spin / per-session roll
  duelPity: { slot: number; pachinko: number };
  // 決闘を発見するまでは決闘武器の名前も出さない
  duelUnlocked?: boolean;
  // セーブスロット（1〜3）: 回転中の再読込で保留した配当を
  // 別のスロットへ払わないための照合用
  saveSlot?: number;
  // 案内の個別解説から直接座る台（"slot" か脇台の id）
  initialCabinet?: string;
  ownedWeapons: string[];
  onDuelDrop: (source: GambleDuelSource) => string | null;
  onClose: () => void;
}

// Paytable, draw rates, line judging, reach and the
// near-miss arrangement live in slot-logic.ts (pure, so
// the rates are measured headlessly with the shipped
// functions): 777=777x, ★★★50x, ◆◆◆10x, ●▲■✦4x,
// 7 at 3.6%, other symbols about 14.7% each, blank 8%,
// no upgrades. Pairs pay 0 and never show as a win.
const SYMBOLS = SLOT_SYMBOLS;

type BetChoice =
  | { kind: "fixed"; log: number; label: string }
  | { kind: "share"; share: number; label: string };

const BETS: BetChoice[] = [
  { kind: "fixed", log: 2, label: "100枚" },
  { kind: "fixed", log: 4, label: "1万枚" },
  { kind: "fixed", log: 6, label: "100万枚" },
  { kind: "fixed", log: 8, label: "1億枚" },
  { kind: "share", share: 0.01, label: "所持の1%" },
  { kind: "share", share: 0.1, label: "所持の10%" },
  { kind: "share", share: 0.5, label: "所持の50%" },
  { kind: "share", share: 1, label: "全ベット" },
];

export const SIDE_GAMES = [
  { id: "pachinko", name: "パチンコ", symbol: "●", color: "#42a5f5",
    desc: "オート発射で大当たり抽選", pay: "大当たりで跳ねる" },
  { id: "roulette", name: "ルーレット", symbol: "◎", color: "#e53935",
    desc: "赤黒・数字に賭ける", pay: "数字的中34倍・赤黒1.9倍" },
  { id: "horserace", name: "競馬", symbol: "馬", color: "#66bb6a",
    desc: "6頭の動物レースに賭ける", pay: "人気薄ほど高配当" },
  { id: "wheel", name: "ホイール", symbol: "✿", color: "#ab47bc",
    desc: "大きな円盤を回す", pay: "7倍マスあり・当たりは半分" },
  { id: "pusher", name: "コイン落とし", symbol: "◉", color: "#ffb300",
    desc: "山を押して落とす", pay: "金のコイン450点" },
  { id: "scratch", name: "スクラッチ", symbol: "？", color: "#ec407a",
    desc: "9マス削ってそろえる", pay: "7がそろえば6.8倍" },
  { id: "bingo", name: "ビンゴ", symbol: "▦", color: "#26a69a",
    desc: "数字をそろえて配当", pay: "全部そろえば大当たり" },
  { id: "blackjack", name: "ブラックジャック", symbol: "21", color: "#5c6bc0",
    desc: "21を目指すカード勝負", pay: "持ち点が配当" },
  { id: "poker", name: "ポーカー", symbol: "♠", color: "#8e24aa",
    desc: "機械と役勝負", pay: "強い役ほど高配当" },
  { id: "highlow", name: "ハイ＆ロー", symbol: "⇅", color: "#fb8c00",
    desc: "次のカードを当てる", pay: "連続で跳ね上がる" },
  { id: "dice", name: "ダイス", symbol: "⚄", color: "#26c6da",
    desc: "サイコロで役を作る", pay: "同じ目ほど強い" },
  { id: "minislot", name: "ミニスロット", symbol: "★", color: "#fdd835",
    desc: "リールを止める腕試し", pay: "星がそろえば大当たり" },
  { id: "crash", name: "星屑クラッシュ", symbol: "墜", color: "#26c6da",
    desc: "倍率が跳ね上がる。星屑ロケットが墜落する前に降りる", pay: "100倍まで" },
] as const;
type SideId = (typeof SIDE_GAMES)[number]["id"];

// Settlement divisor per cabinet (see finishSide): the
// score that returns exactly the bet. Shown at the seat
// so the break-even point is never a mystery.
// 2026-12-22 side-cabinet measurement (sim/gamble-
// patrol-sim.ts, hall power 0): every cabinet's expected
// return under its normal/auto strategy sits under the
// fee, around the main slot's level. Chip cabinets
// settle at 1000 chips = the bet; their per-round pays
// carry the margin. Score cabinets' divisors sit above
// a normal session's
// mean score (pachinko at its strongest launch setting,
// the others under their hint/optimal play), so a good
// session still profits and an average one does not.
// Pusher's divisor rose 7900 -> 8000 on 2026-12-27
// (play/gamble triple check): its measured return was
// 97.7%, above the 92-97% band every other cabinet
// sits in; 8000 returns about 96.3% at the same mean.
// Pachinko's divisor came down 5100 -> 4950 on
// 2026-12-22 (sim/gamble-thin-win-share-sim.ts): a seat
// already aggregates 150 balls, so its multiplier
// barely swings and 100 seats at 1% profited only 0.2%
// of the time at a 93.1% return; 4950 returns ~95.9%,
// inside the 92-97% band and under the coin pusher,
// and the 100-seat profit share is no longer thin.
export const SIDE_DIVISORS: Record<string, number> = {
  roulette: 1000, horserace: 1000,
  wheel: 1000, scratch: 1000, bingo: 1000,
  blackjack: 1000, crash: 1000,
  pachinko: 4950, pusher: 8000, poker: 1290,
  highlow: 1410, dice: 1770, minislot: 665,
};

// cg-round67: メインスロットは回転開始で賭け金を引き、
// 結果も開始時点で決まっているのに、配当はリール停止後の
// 精算でしか払われなかった。回転中に再読込・強制終了すると
// 賭け金と積立だけが保存され、当たっていた回転の配当が
// 消えた（負け回転の払い戻しにすると結果を見てからの
// 再読込で賭け直せるため、保留するのは確定した配当）。
// 開始時に確定配当を端末へ残し、精算で消す。残っていたら
// 次にホールへ入ったときに同じスロットへ一度だけ払う。
export interface PendingSlotSpin {
  id: number;
  slot: number;
  betLog: number;
  winLog: number | null; // null = 配当なし
  poolAfterLog: number | null; // ジャックポット時の積立リセット先
  effMul: number;
  tier: number;
  jackpot: boolean;
  label: string;
}
const SLOT_PENDING_KEY = "coinghost-slot-pending-v1";
export function savePendingSlotSpin(p: PendingSlotSpin | null): boolean {
  try {
    if (!p) window.localStorage.removeItem(SLOT_PENDING_KEY);
    else window.localStorage.setItem(SLOT_PENDING_KEY, JSON.stringify(p));
    return true;
  } catch { return false; /* 端末保存が使えない環境では従来どおり */ }
}
export function loadPendingSlotSpin(): PendingSlotSpin | null {
  try {
    const raw = window.localStorage.getItem(SLOT_PENDING_KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as Record<string, unknown>;
    const num = (v: unknown): number | null =>
      typeof v === "number" && Number.isFinite(v) ? v : null;
    const id = num(r.id);
    const slot = num(r.slot);
    const betLog = num(r.betLog);
    const effMul = num(r.effMul);
    const tier = num(r.tier);
    if (id === null || id <= 0 ||
        slot === null || !Number.isInteger(slot) || slot < 1 || slot > 3 ||
        betLog === null || betLog < 0 || betLog > 100000 ||
        effMul === null || effMul < 0 || effMul > 100000 ||
        tier === null || !Number.isInteger(tier) || tier < 0 || tier > 4)
      return null;
    const winLog = r.winLog === null ? null : num(r.winLog);
    const poolAfterLog = r.poolAfterLog === null ? null : num(r.poolAfterLog);
    if ((r.winLog !== null && (winLog === null || winLog < 0 || winLog > 100000)) ||
        (r.poolAfterLog !== null &&
          (poolAfterLog === null || poolAfterLog < 0 || poolAfterLog > 100000)))
      return null;
    // 配当なしなのに倍率だけある／その逆は壊れた記録
    if ((effMul > 0) !== (winLog !== null)) return null;
    return {
      id, slot, betLog, winLog, poolAfterLog, effMul, tier,
      jackpot: r.jackpot === true,
      label: typeof r.label === "string" ? r.label.slice(0, 60) : "",
    };
  } catch { return null; }
}

export function GambleHall(props: GambleHallProps) {
  const { perf } = props;
  const pretty = !!props.pretty && !perf;
  // win spectacle grows on the high-quality side only
  // (普通・自動・きれいMAX・4K表示); 軽量・
  // パフォーマンス keep the stars they already had
  const winSpec = rewardSpectacle(
    props.quality ?? (pretty ? "pretty" : perf ? "performance" : "light"),
    { fourK: typeof window !== "undefined" && isFourKDisplay(
      window.innerWidth, window.innerHeight,
      window.devicePixelRatio || 1) });
  const payoutMul = 1; // 強化なし: 配当表どおり
  const machines = 1;
  // no floor: every speed level really does spin faster
  // (the old 0.22s floor made 段階12+ a paid no-op)
  // Auto pacing (user, again: オートが早すぎてドパが
  // 出ない): the main slot is the slow, heavy machine.
  // One spin takes 1.6s (reach stretches it further)
  // and auto then sits on the result — 1.2s on a miss,
  // up to 4s on a huge win — so the count-up, the
  // fanfare and the purse jump all land before the
  // next bet leaves. Every other cabinet's auto runs
  // fast instead (see gamble-ui.tsx); only this one
  // is deliberately slow.
  // reel stop times come from reelDurations() in
  // slot-logic.ts: left 0.64s, middle 1.12s, right 1.6s,
  // stretched by a reach (up to 3.4s for a 7 reach)
  // the floor first: pick a cabinet, then sit at it
  const [view, setView] = useState<"floor" | "slot" | SideId>(() =>
    props.initialCabinet === "slot"
      || SIDE_GAMES.some((g) => g.id === props.initialCabinet)
      ? (props.initialCabinet as "slot" | SideId) : "floor");
  // 台ごとの個別解説（フロアの一覧と座席の両方から開ける）
  const [guideDetail, setGuideDetail] =
    useState<GuideDetailState>(initialGuideDetail);
  const [seatGuideOpen, setSeatGuideOpen] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [betIdx, setBetIdx] = useState(4);
  const [customLog, setCustomLog] = useState<number | null>(null);
  const [betText, setBetText] = useState("");
  const [betError, setBetError] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);
  // idle window: a natural-looking mix, not the old
  // symmetric 7・★・◆ / ●・▲・■ / 7・★・◆ columns
  const [grid, setGrid] = useState<number[]>([1, 3, 6, 4, 0, 2, 5, 6, 3]);
  const [spinKey, setSpinKey] = useState(0);
  const [durations, setDurations] = useState<[number, number, number]>([640, 1120, 1600]);
  // reach staging level (the pair's pay), revealed only
  // when the middle reel stops; 0 = no reach on show
  const [reachGlow, setReachGlow] = useState(0);
  // lever pull amount 0..1; drag, click, key and auto
  // all drive the same knob
  const [leverPull, setLeverPull] = useState(0);
  const [leverDrag, setLeverDrag] = useState(false);
  const [spinning, setSpinning] = useState(false);
  // 目押し: each reel stops by its own button below the
  // reels (or its timer); settlement runs once all three
  // have stopped, then the next spin can start at once
  const [stopped, setStopped] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const stoppedRef = useRef<[boolean, boolean, boolean]>([true, true, true]);
  const reelTimersRef = useRef<number[]>([]);
  const settleRef = useRef<(() => void) | null>(null);
  const reachRef = useRef<{ pay: number; mark: string }>({ pay: 0, mark: "" });
  const stopReel = (col: number) => {
    if (stoppedRef.current[col]) return;
    stoppedRef.current[col] = true;
    setStopped([...stoppedRef.current] as [boolean, boolean, boolean]);
    beep(587 + col * 72, 0, 0.05);
    if (col === 1 && reachRef.current.pay > 0) {
      setReachGlow(reachRef.current.pay);
      setFlash(reachRef.current.pay >= 777
        ? "リーチ！ 7があと1つ…！"
        : `リーチ！ ${reachRef.current.mark}があと1つ…`);
      const beeps = reachRef.current.pay >= 777 ? 5
        : reachRef.current.pay >= 50 ? 4 : reachRef.current.pay >= 10 ? 3 : 2;
      for (let i = 0; i < beeps; i++)
        beep(880 + i * 110, i * 0.24, 0.12);
    }
    if (stoppedRef.current.every(Boolean)) {
      reelTimersRef.current.forEach((t) => window.clearTimeout(t));
      const settle = settleRef.current;
      settleRef.current = null;
      settle?.();
    }
  };
  const stopReelRef = useRef(stopReel);
  stopReelRef.current = stopReel;
  const [auto, setAuto] = useState(false);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState("");
  const [winTier, setWinTier] = useState(0); // 0 none 1 small 2=10x 3=50x 4=777x
  // -1 = nothing to show; a 1-coin net is log10(1) = 0
  // and must still render, so every guard below is >= 0
  const [shownWinLog, setShownWinLog] = useState(-1);
  const [shownNetSign, setShownNetSign] = useState(0);
  const [winCells, setWinCells] = useState<number[]>([]);
  const [sessionNetLog, setSessionNetLog] = useState(0);
  const [sessionSign, setSessionSign] = useState(0);
  const [drops, setDrops] = useState<string[]>([]);
  const [sideFeeLog, setSideFeeLog] = useState(-1);
  const [sideStreak, setSideStreak] = useState(0);
  const [bigWin, setBigWin] = useState<{ mul: number; key: number } | null>(null);
  const [sideKey, setSideKey] = useState(0);
  const [muted, setMuted] = useState(false);
  const stateRef = useRef({ spinning: false, auto: false, streak: 0, fever: 0 });
  const sessionSignRef = useRef(0);
  // セッション収支へ1回ぶんを足す（メインスロット精算と
  // 再読込で保留された配当の受け取りで共通）
  const applySessionNet = (betLog: number, winLog: number, effMul: number) => {
    setSessionNetLog((prev) => {
      const deltaLog = winLog > betLog
        ? winLog + Math.log10(1 - Math.pow(10, betLog - winLog))
        : effMul > 0 && winLog < betLog
          ? betLog + Math.log10(1 - Math.pow(10, winLog - betLog))
          : effMul === 0 ? betLog : -1;
      const deltaSign = winLog > betLog ? 1
        : winLog < betLog ? -1 : 0;
      const next = sessionNetStep(
        prev, sessionSignRef.current, deltaLog, deltaSign);
      sessionSignRef.current = next.sign;
      setSessionSign(next.sign);
      return next.log;
    });
  };
  const audioRef = useRef<AudioContext | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const bet = BETS[betIdx] as BetChoice;
  const presetLog = bet.kind === "fixed"
    ? bet.log
    : wholeBetLog(props.purseLog + Math.log10(bet.share));
  const betLog = customLog ?? presetLog;
  const canBet = Number.isFinite(props.purseLog) &&
    Number.isFinite(betLog) && betLog >= 0 &&
    betLog <= props.purseLog + 1e-9;
  // a custom amount equal to the whole purse is an
  // all-bet too, with the same confirmation. The share
  // preset counts even when whole-coin flooring leaves
  // a fraction behind (cg-slot-spin-1224: purse 145.7
  // bet 145 and spun with no confirmation at all)
  const isAll = canBet && (betLog >= props.purseLog - 1e-9 ||
    (customLog === null && bet.kind === "share" && bet.share >= 1));
  // 検査75巡目: オート中に賭け金を変えると、次の自動回転が
  // 新しい額でそのまま賭けた。全ベットへ変えた場合は確認を
  // 経ずに全額が賭かるため、賭け金の変更でオートを止める
  const stopAutoOnBetChange = () => {
    if (!stateRef.current.auto) return;
    stateRef.current.auto = false;
    setAuto(false);
    setFlash("ベットを変えたのでオートを止めた");
  };
  const applyBetText = () => {
    const parsed = parseBetInput(betText, props.purseLog);
    if (!parsed.ok) { setBetError(parsed.error); return; }
    stopAutoOnBetChange();
    setCustomLog(parsed.log);
    setBetText(fmtLog10(parsed.log));
    setBetError("");
    setConfirmAll(false);
  };
  const scaleBet = (deltaLog: number) => {
    // whole coins only, same flooring as direct entry:
    // ÷10 from 15枚 must land on 1枚, not a 1.5枚 bet
    // that displays/settles above what was charged
    const raw = betLog + deltaLog;
    const next = wholeBetLog(raw);
    if (!Number.isFinite(raw) || raw < 0) {
      setBetError("賭け金は1枚以上にしてね");
      return;
    }
    if (next > props.purseLog + 1e-9) {
      setBetError(`所持金を超えている（所持 ${fmtLog10(props.purseLog)}枚）`);
      return;
    }
    stopAutoOnBetChange();
    setCustomLog(next);
    setBetText(fmtLog10(next));
    setBetError("");
    setConfirmAll(false);
  };

  const beep = (freq: number, at: number, dur = 0.09) => {
    if (muted || perf) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "triangle";
      gain.gain.setValueAtTime(0.08, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + dur);
    } catch { /* sound is decoration */ }
  };
  const fanfare = (tier: number) => {
    // one stage per prize: 777x longest, then 50x, 10x
    const notes = tier >= 4
      ? [523, 659, 784, 1047, 784, 1047, 1319, 1568, 1319, 1568]
      : tier === 3 ? [523, 659, 784, 1047, 784, 1047, 1319]
      : tier === 2 ? [523, 659, 784, 1047] : [659, 880];
    notes.forEach((n, i) => beep(n, i * 0.09, 0.16));
  };

  // Lever: pulling it (drag past the threshold, a plain
  // click, Enter/Space/↓ on the focused lever, or the
  // auto cycle) starts the spin; the knob springs back
  // with a small overshoot. spin() itself animates the
  // lever, so the 回す button and auto move it too.
  const leverHeldRef = useRef(false);
  const leverStartRef = useRef({ y: 0, fired: false });
  const leverTimerRef = useRef(0);
  const animateLever = () => {
    if (leverHeldRef.current) return; // hand is on it
    window.clearTimeout(leverTimerRef.current);
    setLeverPull(1);
    // heavy pull, brief hold at the bottom, then a
    // springy return past rest (knob scale/tilt below)
    leverTimerRef.current = window.setTimeout(() => setLeverPull(0), 340);
  };
  const pullLever = () => {
    if (spinning || auto) return;
    if (!canBet) { setFlash("コインが足りない。ベットを下げよう"); return; }
    if (isAll) { setConfirmAll(true); animateLever(); return; }
    spinRef.current();
  };

  const spin = () => {
    const s = stateRef.current;
    const p = propsRef.current;
    if (s.spinning) return;
    const curBet = BETS[betIdxRef.current] as BetChoice;
    const curBetLog = customLogRef.current ??
      (curBet.kind === "fixed"
        ? curBet.log : wholeBetLog(p.purseLog + Math.log10(curBet.share)));
    if (!Number.isFinite(curBetLog) || curBetLog < 0 || curBetLog > p.purseLog + 1e-9) {
      setFlash("コインが足りない。ベットを下げよう");
      setAuto(false);
      s.auto = false;
      return;
    }
    if (!p.onBet(curBetLog)) {
      setFlash("コインが足りない。ベットを下げよう");
      setAuto(false);
      s.auto = false;
      return;
    }
    s.spinning = true;
    setSpinning(true);
    stoppedRef.current = [false, false, false];
    setStopped([false, false, false]);
    setWinTier(0);
    setWinCells([]);
    setDrops([]);
    setReachGlow(0);
    setFlash("");
    // the previous spin's net must not sit over this
    // spin's reels as if it were this spin's result
    setShownWinLog(-1);
    setShownNetSign(0);
    animateLever();
    beep(440, 0, 0.05); beep(330, 0.07, 0.06);
    // jackpot pool grows from every bet
    const poolRate = SLOT_POOL_RATE; // ジャックポット積立は固定率（強化なし）
    let poolLog = logAdd(
      p.jackpotLog > JACKPOT_EMPTY_LOG ? p.jackpotLog : -Infinity,
      curBetLog + Math.log10(poolRate));
    p.onJackpot(poolLog);

    const grids = Array.from({ length: machines }, () =>
      Array.from({ length: 9 }, () => pickSlotSymbol()));
    // losing grids may be rearranged into a near miss
    // (same nine symbols, payout provably unchanged —
    // see arrangeNearMiss); the displayed grid is the
    // settled grid, so display and settlement agree
    const main = arrangeNearMiss(grids[0] as number[]);
    grids[0] = main;
    const reach = reachInfo(main);
    const durs = reelDurations(reach.pay);
    // the reels themselves carry the result: each column
    // strip travels downward and decelerates onto its
    // final three symbols, left -> middle -> right; a
    // reach stretches only the right column
    setGrid(main);
    setDurations(durs);
    setSpinKey((k) => k + 1);
    // stop sounds land with each reel; the reach stage
    // (light, flash text, sound) starts the moment the
    // middle reel shows the pair, never before
    reachRef.current = reach;
    // 結果は開始時点で確定している。精算前に再読込・
    // 強制終了されても配当が消えないよう、確定配当を
    // 端末へ残してからリールを回す（cg-round67）
    let totalMul = 0;
    let jackpotHit = false;
    for (const g of grids) {
      const r = gridMultiplier(g);
      totalMul += r.mul / machines;
      if (r.jackpot) jackpotHit = true;
    }
    // the label must describe the grid on screen, never
    // a hidden machine the player cannot see
    const mainResult = gridMultiplier(main);
    const bestLabel = mainResult.label ||
      (totalMul > 0 && machines > 1 ? `他の台で当たり（${machines}台ぶん平均）` : "");
    const effMul = totalMul; // 配当表どおり、強化・フィーバー倍率なし
    let winLog = effMul > 0 ? curBetLog + Math.log10(effMul) : -Infinity;
    let poolAfterLog: number | null = null;
    if (jackpotHit && Number.isFinite(poolLog)) {
      winLog = logAdd(winLog, poolLog);
      poolAfterLog = curBetLog; // reseed
    }
    // honest tiers: a payout at or below the bet is not a
    // win, however big the gross number looks (the other-AI
    // audit flagged "+16.5万枚" at 1.00x as the top ドパ killer)
    const profit = winLog > curBetLog;
    // staged by the best single line: 777x / 50x / 10x
    // each get their own演出, count-up and pause
    const tier = winTierFor(mainResult.bestPay, jackpotHit, profit);
    const spinId = Date.now() * 1000 + Math.floor(Math.random() * 1000);
    const pendingSaved = savePendingSlotSpin({
      id: spinId,
      slot: p.saveSlot ?? 1,
      betLog: curBetLog,
      winLog: effMul > 0 && Number.isFinite(winLog) ? winLog : null,
      poolAfterLog, effMul, tier, jackpot: jackpotHit,
      label: bestLabel,
    });
    // manual spin: reels loop until their stop button is
    // pressed one by one; the timers below are only a
    // safety net so a spin always settles (left 6s, mid
    // 7.5s, right 9s + reach stretch). Auto keeps the
    // timed stops so the cycle keeps its pace.
    const stopAt = s.auto ? durs
      : [6000, 7500, 9000 + Math.max(0, (durs[2] as number) - 1600)];
    reelTimersRef.current = stopAt.map((d, col) =>
      window.setTimeout(() => stopReelRef.current(col), d));
    settleRef.current = () => {
      // ホールを閉じて開き直した場合は入場時の精算が
      // 先に払っている。保留記録が自分の回転のもので
      // なければ二重払いを避けて何もしない
      if (pendingSaved && loadPendingSlotSpin()?.id !== spinId) {
        // 2026-12-30 user report: after one spin the buttons
        // stayed dead until leaving the hall. This early
        // return (pending record already settled by a
        // re-entry) never cleared spinning, so 回す/lever
        // stayed disabled forever. Always re-arm.
        s.spinning = false;
        setSpinning(false);
        return;
      }
      // 保留記録を消してから払う（同じ同期処理の中で
      // 終わるので、再読込が割り込んで二重払いにはならない）
      savePendingSlotSpin(null);
      setReachGlow(0);
      setGrid(main);
      if (poolAfterLog !== null) p.onJackpot(poolAfterLog);
      setWinCells(mainResult.cells);
      if (effMul > 0) p.onWin(winLog);
      // 連チャン counts profitable spins only; a below-bet
      // return used to grow the combo while losing money
      if (profit) {
        s.streak += 1;
        setStreak(s.streak);
      } else {
        s.streak = 0;
        setStreak(0);
      }
      // show the NET change, never the gross payout: profit
      // counts up big and stays until the next result, a
      // below-bet return shows small and quiet with no fanfare
      if (profit) {
        const netLog = winLog + Math.log10(1 - Math.pow(10, curBetLog - winLog));
        setShownNetSign(1);
        const from = netLog - 1.2;
        const t0 = performance.now();
        // cg-frame-1221: the count-up used to setState on
        // every animation frame, re-rendering the whole
        // hall (~580 nodes) at display rate for up to
        // 1.7s — the hall's dominant per-frame JS cost.
        // The displayed number only needs ~30 steps a
        // second to read as a smooth count; the演出
        // duration, easing and final value are unchanged.
        let lastShownAt = 0;
        const count = () => {
          const nowMs = performance.now();
          const t = Math.min(1, (nowMs - t0) / (tier >= 4 ? 1700 : tier === 3 ? 1350 : tier === 2 ? 1000 : 600));
          if (t >= 1 || nowMs - lastShownAt >= 33) {
            lastShownAt = nowMs;
            setShownWinLog(from + (netLog - from) * (1 - Math.pow(1 - t, 3)));
          }
          if (t < 1) window.requestAnimationFrame(count);
        };
        window.requestAnimationFrame(count);
        fanfare(tier);
      } else if (effMul > 0 && winLog < curBetLog) {
        setShownNetSign(-1);
        setShownWinLog(curBetLog + Math.log10(1 - Math.pow(10, winLog - curBetLog)));
        beep(196, 0, 0.08);
      } else if (winLog === curBetLog) {
        setShownNetSign(0);
        setShownWinLog(-1);
      } else {
        setShownNetSign(-1);
        setShownWinLog(curBetLog);
        beep(196, 0, 0.14);
      }
      setWinTier(tier);
      // no full-screen overlay on the main slot: the
      // count-up, stars and flash stay inside the cabinet
      // so the centre of the screen is never blocked
      setFlash(
        jackpotHit ? "ジャックポット！！ 積立を全部もらった！"
        : tier >= 4 ? `超大当たり！ ${bestLabel}`
        : tier === 3 ? `大当たり！ ${bestLabel}`
        : tier === 2 ? `大当たり！ ${bestLabel}`
        : tier === 1 ? `${bestLabel || "配当"} ${effMul.toFixed(2)}倍`
        : effMul > 0 ? `${bestLabel || "配当"} ${effMul.toFixed(2)}倍`
        : "はずれ… 次こそ！");
      // session net in log space with a sign, from the
      // amount actually paid (winLog, jackpot pool
      // included) — effMul alone undercounted a jackpot
      applySessionNet(curBetLog, winLog, effMul);
      // limited-item drops, boosted by the drop upgrade
      const dropRolls = 1;
      const names: string[] = [];
      if (tier >= 1 && Math.random() < 0.5) {
        for (let i = 0; i < dropRolls; i++)
          names.push(...p.onDrop("win", Math.min(1, effMul / 20)));
      }
      // ギャンブル限定武器: one roll every spin, win or
      // lose; the pity ceiling is printed at the seat
      const duelWeapon = p.onDuelDrop("slot");
      if (duelWeapon) names.unshift(`${p.duelUnlocked ? "決闘" : ""}武器「${duelWeapon}」`);
      if (names.length) setDrops(names.slice(0, 4));
      s.spinning = false;
      setSpinning(false);
      if (s.auto) {
        // auto is faster between spins, but the win
        //演出 itself is never cut: big/huge pauses stay
        // full length so count-up and fanfare land
        const pause = tier >= 4 ? 4500 : tier === 3 ? 3800
          : tier === 2 ? 3000 : tier === 1 ? 1700 : 750;
        window.setTimeout(() => { if (s.auto) spinRef.current(); }, pause);
      }
    };
  };
  const spinRef = useRef(spin);
  spinRef.current = spin;
  const betIdxRef = useRef(betIdx);
  betIdxRef.current = betIdx;
  const customLogRef = useRef(customLog);
  customLogRef.current = customLog;

  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) spinRef.current();
  };
  useEffect(() => () => { stateRef.current.auto = false; }, []);
  // cg-round67: 回転中の再読込で保留された確定配当を、
  // 同じスロットでホールへ入ったときに一度だけ払う。
  // 別のスロットの保留はそのスロットへ戻るまで残す
  useEffect(() => {
    const pending = loadPendingSlotSpin();
    if (!pending || pending.slot !== (propsRef.current.saveSlot ?? 1)) return;
    savePendingSlotSpin(null);
    const p = propsRef.current;
    if (pending.poolAfterLog !== null) p.onJackpot(pending.poolAfterLog);
    if (pending.winLog !== null) p.onWin(pending.winLog);
    applySessionNet(pending.betLog,
      pending.winLog ?? -Infinity, pending.effMul);
    const names: string[] = [];
    if (pending.tier >= 1 && Math.random() < 0.5)
      names.push(...p.onDrop("win", Math.min(1, pending.effMul / 20)));
    const duelWeapon = p.onDuelDrop("slot");
    if (duelWeapon)
      names.unshift(`${p.duelUnlocked ? "決闘" : ""}武器「${duelWeapon}」`);
    if (names.length) setDrops(names.slice(0, 4));
    setFlash(pending.winLog !== null
      ? `${pending.jackpot ? "ジャックポット！！ " : ""}前回の回転の配当 ${fmtLog10(pending.winLog)}枚を受け取った${pending.label ? `（${pending.label}）` : ""}`
      : "前回の回転ははずれだった（賭け金は精算済み）");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 2026-12-31 user: オートが自動で回らない. The old
  // blur/visibility handlers silently killed auto whenever
  // the window lost focus (chat, another app, iframe focus
  // moves) — mid-spin it stopped with no message at all.
  // Auto now keeps spinning until the player stops it,
  // leaves the seat, or cannot bet. Hidden-tab timers are
  // throttled by the browser itself, so it cannot run away
  // unseen at full pace.
  // 2026-12-30 user report: one spin, then no button
  // worked until leaving the hall. Whatever path leaves
  // spinning stuck (a throttled reel timer on a weak
  // device, an exception mid-settle), force the reels
  // stopped and settle within 9s so 回す always re-arms
  // in the same seat. Normal spins settle in <=3.4s.
  useEffect(() => {
    if (!spinning) return;
    const t = window.setTimeout(() => {
      if (!stateRef.current.spinning) return;
      stopReelRef.current(0);
      stopReelRef.current(1);
      stopReelRef.current(2);
      if (stateRef.current.spinning) {
        stateRef.current.spinning = false;
        setSpinning(false);
      }
    }, 15000); // past the manual safety-net stops (<=10.8s)
    return () => window.clearTimeout(t);
  }, [spinning]);
  useEffect(() => {
    if (!bigWin) return;
    const t = window.setTimeout(() => setBigWin(null), 3900);
    return () => window.clearTimeout(t);
  }, [bigWin]);

  // One live side seat, settled exactly once (round 42,
  // same identity gate as the play plaza): the token is
  // minted when coins go in and captured by that seat's
  // onFinish closure. A cabinet timer that fires after
  // the player left the seat — or after sitting at the
  // next cabinet — carries the old token and can neither
  // pay out a forfeited seat nor clear the new seat's fee.
  // The ref also stops a double-tapped start charging twice
  // before the seated render lands.
  const sideSeatRef = useRef<{ feeLog: number } | null>(null);
  // however the hall closes, a seat left behind forfeits:
  // no cabinet timer may settle it after unmount
  useEffect(() => () => { sideSeatRef.current = null; }, []);
  // sitting at a cabinet is free; coins go in here
  const startSide = () => {
    if (sideSeatRef.current) return;
    if (!canBet) { setFlash("コインが足りない。ベットを下げよう"); return; }
    if (isAll && !confirmAll) { setConfirmAll(true); return; }
    setConfirmAll(false);
    if (!props.onBet(betLog)) { setFlash("コインが足りない"); return; }
    sideSeatRef.current = { feeLog: betLog };
    setSideFeeLog(betLog);
    setSideKey((k) => k + 1);
    setFlash("");
    setDrops([]);
  };
  const leaveSeat = () => {
    if (sideFeeLog >= 0 && !leaveAsk) { setLeaveAsk(true); return; }
    setLeaveAsk(false);
    setConfirmAll(false);
    sideSeatRef.current = null;
    setSideFeeLog(-1);
    stateRef.current.auto = false;
    setAuto(false);
    setSeatGuideOpen(false);
    setView("floor");
    setFlash("");
  };
  // cg-round87: keyboard-only operation. Esc closes in
  // stages (seat -> floor -> out of the hall) through the
  // same forfeit confirmation the buttons use, never
  // bypassing it; a held Esc does not cascade. Moving
  // floor<->seat unmounts the pressed cabinet button and
  // the spin button disables itself mid-spin, both of
  // which drop focus to the page body: when that happens
  // under keyboard use, focus lands back inside the hall
  // (the spin button at the main slot) instead of vanishing.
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
      if (view !== "floor") leaveSeat();
      else props.onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  });
  useEffect(() => {
    if (!kbModeRef.current) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    if (spinning) return;
    const panel = document.querySelector('[data-cg-panel="gamble"]');
    if (!panel) return;
    const target = (confirmAll
      ? panel.querySelector<HTMLElement>(
          'button[aria-label="全ベットを確定して回す"]')
      : null)
      ?? (view === "slot"
        ? panel.querySelector<HTMLElement>(
            'button[aria-label="スロットを回す"]:not([disabled])')
        : null)
      ?? panel.querySelector<HTMLElement>("button:not([disabled])");
    target?.focus();
  }, [view, spinning, confirmAll]);

  const finishSide = (
    seat: { feeLog: number } | null,
    score: number, ratio: number, note: string,
  ) => {
    // only the live seat may settle, and the gate closes
    // behind it: a duplicate finish, or a stale cabinet
    // timer from a seat already left, pays nothing
    if (!seat || sideSeatRef.current !== seat) return;
    sideSeatRef.current = null;
    const feeLog = seat.feeLog;
    // One settlement rule for every side cabinet: the
    // score divided by that cabinet's divisor (the
    // break-even printed at the seat) is the share of
    // the bet paid back. Chip cabinets start at 1000
    // chips, so cashing out untouched returns the bet
    // exactly.
    const chipsMul = Math.max(0, score) /
      (SIDE_DIVISORS[view as string] ?? 1000);
    // 連勝ボーナス: consecutive profitable finishes at the
    // side cabinets pay +1% each, up to +5% — the other
    // machines get a hot streak like the main slot's 連チャン
    // streak bonus only on a genuinely profitable finish,
    // so cashing out untouched chips cannot farm it. (Was
    // +5% to +30%; measured 2026-12-20, the score cabinets
    // profit on most sessions, so +30% was effectively
    // permanent and pushed repeated sessions to ~1.5x.)
    const streakBonus = chipsMul > 1.05
      ? 1 + Math.min(0.05, sideStreak * 0.01) : 1;
    const effMul = chipsMul * payoutMul * streakBonus;
    if (effMul > 0 && feeLog >= 0) {
      const winLog = feeLog + Math.log10(effMul);
      props.onWin(winLog);
      const profit = effMul > 1;
      setShownNetSign(profit ? 1 : effMul < 1 ? -1 : 0);
      setShownWinLog(profit
        ? winLog + Math.log10(1 - Math.pow(10, feeLog - winLog))
        : effMul < 1
          ? feeLog + Math.log10(1 - Math.pow(10, winLog - feeLog))
          : -1);
      setWinTier(effMul >= 30 ? 3 : effMul >= 8 ? 2 : profit ? 1 : 0);
      if (profit) fanfare(effMul >= 30 ? 3 : effMul >= 8 ? 2 : 1);
      if (effMul >= 8) setBigWin({ mul: effMul, key: Date.now() });
      setSideStreak(profit ? sideStreak + 1 : 0);
      setFlash(`${effMul >= 30 ? "超大当たり！" : effMul >= 8 ? "大当たり！" : ""}${note} ${effMul.toFixed(2)}倍${sideStreak >= 1 && chipsMul > 1.05 ? `・${sideStreak + 1}連勝ボーナス+${Math.min(5, sideStreak)}%` : ""}`);
    } else {
      setSideStreak(0);
      setFlash(`${note} 配当なし…`);
      setWinTier(0);
      setShownNetSign(feeLog >= 0 ? -1 : 0);
      setShownWinLog(feeLog >= 0 ? feeLog : -1);
    }
    // session net counts every cabinet, not just the slot
    if (feeLog >= 0) {
      setSessionNetLog((prev) => {
        const deltaLog = effMul > 1
          ? feeLog + Math.log10(effMul - 1)
          : effMul < 1 ? feeLog + Math.log10(1 - effMul) : -1;
        const deltaSign = effMul > 1 ? 1 : effMul < 1 ? -1 : 0;
        const next = sessionNetStep(
          prev, sessionSignRef.current, deltaLog, deltaSign);
        sessionSignRef.current = next.sign;
        setSessionSign(next.sign);
        return next.log;
      });
    }
    const names = props.onDrop(
      effMul >= 1 ? "win" : "lose", Math.min(1, ratio));
    // ギャンブル限定武器: pachinko rolls once per finished
    // session; no other side cabinet drops a duel weapon
    if (view === "pachinko") {
      const duelWeapon = props.onDuelDrop("pachinko");
      if (duelWeapon) names.unshift(`${props.duelUnlocked ? "決闘" : ""}武器「${duelWeapon}」`);
    }
    if (names.length) setDrops(names.slice(0, 4));
    setSideFeeLog(-1);
  };

  const sideFee = sideFeeLog >= 0
    ? Math.min(1e308, Math.pow(10, Math.min(308, sideFeeLog))) : 0;
  // capture this seat's token in the closure the cabinet
  // receives, so a timer from a seat already left still
  // presents the old token and is refused by finishSide
  const seatAtRender = sideSeatRef.current;
  const sideProps = {
    light: perf, perf, power: 0,
    fee: sideFee,
    onFinish: (score: number, ratio: number, note: string) =>
      finishSide(seatAtRender, score, ratio, note),
  };
  const sideGame: ReactNode = view === "pachinko" ? <PachinkoGame key={sideKey} {...sideProps} />
    : view === "roulette" ? <RouletteGame key={sideKey} {...sideProps} />
    : view === "horserace" ? <HorseRaceGame key={sideKey} {...sideProps} />
    : view === "wheel" ? <WheelGame key={sideKey} {...sideProps} />
    : view === "pusher" ? <PusherGame key={sideKey} {...sideProps} />
    : view === "scratch" ? <ScratchGame key={sideKey} {...sideProps} />
    : view === "bingo" ? <BingoGame key={sideKey} {...sideProps} />
    : view === "blackjack" ? <BlackjackGame key={sideKey} {...sideProps} />
    : view === "poker" ? <PokerGame key={sideKey} {...sideProps} />
    : view === "highlow" ? <HighLowGame key={sideKey} {...sideProps} />
    : view === "dice" ? <DiceGame key={sideKey} {...sideProps} />
    : view === "minislot" ? <SlotGame key={sideKey} {...sideProps} />
    : view === "crash" ? <CrashGame key={sideKey} {...sideProps} />
    : null;
  const seatedGame = SIDE_GAMES.find((g) => g.id === view);

  const panel = perf
    ? "bg-white text-[#102027]"
    : pretty
      // cg-max-hall-2355: lacquered cabinet panels at
      // きれいMAX only — deep gradient, gold edge light,
      // inner top sheen; other qualities keep the flat panel
      ? "bg-[linear-gradient(168deg,#2c1a56_0%,#1a1033_46%,#0d0620_100%)] text-white ring-1 ring-[#ffd54f]/60"
      : "bg-[#1a1033]/92 text-white ring-1 ring-[#ffd54f]/40";
  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 font-black tabular-nums active:scale-[0.97] sm:px-3.5 sm:py-2 ${
      active ? "bg-[#c62828] text-white"
      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
    } ${perf ? "text-[1.0625rem] sm:text-[1.1875rem]" : "text-[0.9062rem] sm:text-[1.0312rem]"}`;

  const cabinet = (
    id: string, name: string, symbol: string, color: string,
    desc: string, pay: string, onClick: () => void, hot = false,
  ) => (
    <div
      key={name}
      className={`cg-cabinet group relative overflow-hidden rounded-t-[2rem] rounded-b-2xl ${
        perf
          ? "border-4 border-[#102027] bg-white text-[#102027]"
          : `text-white ring-2 ${pretty ? "bg-[linear-gradient(165deg,#4a2a7a_0%,#2a1650_38%,#150a2e_72%,#0d0620_100%)] ring-[#c9a227]/80" : "bg-[linear-gradient(165deg,#3a2568_0%,#211245_45%,#0d0620_100%)] ring-[#c9a227]/55"} ${hot && pretty ? "cabinet-hot" : ""}`
      }`}
      style={perf ? undefined : {
        boxShadow: "0 14px 30px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,248,225,0.25)",
      }}
    >
      <button
        type="button"
        aria-label={`${name}の台に座る（${desc}・${pay}）`}
        className="block w-full text-left active:scale-[0.985]"
        onClick={onClick}
      >
        {/* marquee with chasing lights */}
        <span className="flex items-center justify-between px-3 pt-2.5">
          {Array.from({ length: 7 }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={`inline-block h-2.5 w-2.5 rounded-full ${pretty ? "cabinet-light" : ""}`}
              style={{
                background: perf ? "#102027" : i % 2 ? "#ffd54f" : color,
                animationDelay: `${i * 0.13}s`,
              }}
            />
          ))}
        </span>
        <span className={`font-display block px-3 pt-1.5 text-center font-black leading-tight ${perf ? "text-[1.4375rem]" : "text-[1.3125rem]"}`}
          style={perf ? undefined : { color: "#f4ecd8" }}>
          {name}
        </span>
        {/* screen */}
        <span className={`cg-cabinet-screen relative mx-3 mt-2 flex h-24 items-center justify-center overflow-hidden rounded-2xl ${
          perf ? "border-[3px] border-[#102027] bg-[#eceff1]"
            : "bg-[radial-gradient(circle_at_50%_35%,#37474f,#050a14_75%)] ring-2 ring-[#c9a227]/40"
        }`}>
          <span
            aria-hidden
            className={`relative font-black ${perf ? "text-[3.375rem]" : "text-[3.625rem]"}`}
            style={perf ? { color: "#102027" } : { color }}
          >
            {symbol}
          </span>
        </span>
        <span className={`block px-3 pt-2.5 text-center font-bold leading-snug ${perf ? "text-[1.0312rem]" : "text-[0.9375rem] text-white/88"}`}>
          {desc}
        </span>
        <span className={`block px-3 pb-1 text-center font-black leading-snug ${perf ? "text-[1.0312rem]" : "text-[0.9375rem] text-[#ffd54f]"}`}>
          {pay}
        </span>
        {/* coin slot, lever and stool */}
        <span className="flex items-center justify-center gap-3 pb-2 pt-1" aria-hidden>
          <span className={`inline-block h-7 w-2 rounded-full ${perf ? "bg-[#102027]" : "bg-[#ffd54f]"}`} />
          <span className={`inline-block h-3.5 w-3.5 rounded-full ${perf ? "bg-[#102027]" : ""}`}
            style={perf ? undefined : { background: color }} />
          <span className={`inline-block h-2 w-16 rounded-full ${perf ? "bg-[#b0bec5]" : "bg-white/25"}`} />
        </span>
      </button>
      <div className="px-3 pb-3 pt-1">
        <button
          type="button"
          aria-label={`${name}の解説を見る（進め方・勝ち方・賭け方・報酬）`}
          className={`w-full rounded-full py-2 font-black active:scale-[0.98] ${
            perf
              ? "border-[3px] border-[#102027] bg-[#fff8e1] text-[1.0625rem] text-[#102027]"
              : "bg-[linear-gradient(120deg,#8d6e00_0%,#c9a227_55%,#e3c565_100%)] text-[0.9688rem] text-[#241a00]"
          }`}
          onClick={() => setGuideDetail((st) => openGuideDetail(st, id))}
        >
          解説を見る
        </button>
      </div>
    </div>
  );

  const betPanel = (
    <div className={`mt-2 flex flex-wrap items-center gap-1 rounded-3xl px-3 py-2 ${panel}`}
      role="group" aria-label="ベット額（コイン投入額）">
      <span className={`font-black ${perf ? "text-[1.0625rem] sm:text-[1.1875rem]" : "text-[0.9062rem] sm:text-[1.0312rem]"}`}>コイン投入</span>
      {BETS.map((b, i) => (
        <button
          key={b.label} type="button"
          aria-label={`ベット ${b.label}`}
          aria-pressed={customLog === null && betIdx === i}
          className={chip(customLog === null && betIdx === i)}
          onClick={() => {
            stopAutoOnBetChange();
            setBetIdx(i);
            setCustomLog(null);
            setBetError("");
            setConfirmAll(false);
          }}
        >
          {b.label}
        </button>
      ))}
      <span className={`font-black tabular-nums text-[#f9a825] ${perf ? "text-[1.0625rem] sm:text-[1.1875rem]" : "text-[0.9062rem] sm:text-[1.0312rem]"}`}
        role="status" aria-label={`いまの賭け金 ${canBet ? fmtLog10(betLog) : "0"}枚`}>
        いまの賭け金 {canBet ? `${fmtLog10(betLog)}枚` : "足りない"}
      </span>
      <span className="flex w-full flex-wrap items-center gap-1.5 pt-1">
        <input
          type="text"
          inputMode="decimal"
          aria-label="賭け金を直接入力（数字・単位・割合。例 12345、3.5億、12無量大数、25%）"
          placeholder="賭け金 例 3.5億・25%"
          value={betText}
          onChange={(e) => { setBetText(e.target.value); setBetError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) applyBetText(); }}
          className={`h-10 min-w-0 flex-1 rounded-full px-3.5 font-black tabular-nums outline-none ${
            perf
              ? "bg-[#eceff1] text-[1.0625rem] text-[#102027] ring-2 ring-[#102027]/30"
              : "bg-black/45 text-[1rem] text-white ring-1 ring-[#ffd54f]/50 placeholder:text-white/45"
          }`}
        />
        <button type="button" aria-label="入力した賭け金を設定する"
          aria-pressed={customLog !== null}
          className={chip(customLog !== null)} onClick={applyBetText}>
          設定
        </button>
        <button type="button" aria-label="賭け金を10倍にする"
          className={chip(false)} onClick={() => scaleBet(1)}>
          ×10
        </button>
        <button type="button" aria-label="賭け金を10分の1にする"
          className={chip(false)} onClick={() => scaleBet(-1)}>
          ÷10
        </button>
      </span>
      {betError ? (
        <span className={`w-full font-black text-[#ef9a9a] ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
          role="alert">
          {betError}
        </span>
      ) : (
        <span className={`w-full font-bold ${perf ? "text-[0.9375rem]" : "text-[0.8125rem] text-white/65"}`}>
          数字・単位（万・億・兆…無量大数）・割合（25%）で入力できる
        </span>
      )}
    </div>
  );

  const seatHeader = (name: string, symbol: string, color: string) => (
    <div className={`mt-2 overflow-hidden rounded-t-[2rem] rounded-b-3xl px-4 pb-2 pt-2 ${panel}`}>
      <div className="hidden items-center justify-between sm:flex" aria-hidden>
        {Array.from({ length: 11 }, (_, i) => (
          <span key={i}
            className={`inline-block h-2.5 w-2.5 rounded-full ${pretty ? "cabinet-light" : ""}`}
            style={{
              background: perf ? "#102027" : i % 2 ? "#ffd54f" : color,
              animationDelay: `${i * 0.11}s`,
            }} />
        ))}
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
        <span aria-hidden className={`font-black leading-none ${perf ? "text-[1.75rem] sm:text-[2.125rem]" : "text-[1.75rem] sm:text-[2.25rem]"}`}
          style={perf ? { color: "#102027" } : { color }}>
          {symbol}
        </span>
        <span className={`font-black ${perf ? "text-[1.25rem] sm:text-[1.5rem]" : "text-[1.1875rem] text-[#ffd54f] sm:text-[1.375rem]"}`}>
          {name}の台
        </span>
        <span className="flex-1" />
        {leaveAsk ? (
          <>
            <span className={`font-black ${perf ? "text-[1.0625rem]" : "text-[0.9688rem]"}`}>
              遊んでいる途中だよ。ベットは戻らない。本当に離れる？
            </span>
            <button type="button" aria-label="本当に台を離れる"
              className="rounded-full bg-[#c62828] px-4 py-2 font-black text-white active:scale-[0.97]"
              onClick={leaveSeat}>
              離れる
            </button>
            <button type="button" aria-label="台に残る"
              className={chip(false)} onClick={() => setLeaveAsk(false)}>
              残る
            </button>
          </>
        ) : (
          <>
            <button type="button"
              aria-label={`${name}の解説を${seatGuideOpen ? "閉じる" : "見る"}（進め方・勝ち方・賭け方・報酬）`}
              aria-expanded={seatGuideOpen}
              className={chip(seatGuideOpen)}
              onClick={() => setSeatGuideOpen((v) => !v)}>
              解説
            </button>
            <button type="button" aria-label="台を離れてフロアへ戻る"
              className={chip(false)} onClick={leaveSeat}>
              台を離れる
            </button>
          </>
        )}
      </div>
    </div>
  );

  // ギャンブル限定武器の排出表示: the printed rate and
  // ceiling are the same constants the roll reads
  // (GAMBLE_DUEL_DROPS), with the live pity countdown.
  const duelDropLine = (source: GambleDuelSource) => {
    if (!props.duelUnlocked) return null;
    const def = GAMBLE_DUEL_DROPS.find((d) => d.source === source);
    if (!def) return null;
    const name = weaponById(def.weaponId).name;
    const owned = props.ownedWeapons.includes(def.weaponId);
    const unit = source === "slot" ? "回転" : "回";
    return (
      <p key={source} className={`font-bold tabular-nums ${perf ? "text-[0.9688rem]" : "text-[0.8438rem] text-white/85"}`} role="status">
        {owned
          ? `決闘武器「${name}」所持済み（${def.sourceLabel}限定・決闘で使える）`
          : `決闘武器「${name}」は${def.sourceLabel}限定：1${unit}ごとに${(def.rate * 100).toFixed(def.rate < 0.01 ? 1 : 0)}%・${def.pity}${unit}で確定（あと${def.pity - props.duelPity[source]}${unit}）`}
      </p>
    );
  };

  return (
    <div data-cg-panel="gamble" role="dialog" aria-label="ギャンブルホール"
      className={`cg-short-panel absolute inset-0 z-40 overflow-y-auto pb-safe ${perf ? "bg-white" : "panel-in hall-carpet"}`}
      onKeyDownCapture={guardHeldEnter}>
      {!perf && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_50%_0%,rgba(198,40,40,0.35),transparent_65%)]" />
      )}
      <div className="cg-short-inner relative mx-auto max-w-3xl px-3 pb-4 pt-2 sm:pb-10 sm:pt-3">
        {/* the header rides the top edge so 店を出る is
            reachable at any scroll depth / screen height */}
        <div className={`sticky top-0 z-20 -mx-3 flex flex-nowrap items-center gap-1.5 px-3 py-1.5 sm:flex-wrap sm:gap-2 sm:py-2 ${perf ? "bg-white" : "bg-[#120826]"}`}>
          <h2 className={`shrink-0 whitespace-nowrap font-black ${perf ? "text-[1.1875rem] text-[#102027]" : "neon-sign text-[1.1875rem] text-[#ffd54f]"} sm:text-[1.625rem]`}>
            ギャンブルホール
          </h2>
          <span className={`hidden font-bold sm:block ${perf ? "text-[1rem]" : "text-[0.875rem] text-white/70"}`}>
            台を選んで座って遊ぶ、賭け専用の館
          </span>
          {(props.fps ?? 0) > 0 && (
            <span
              className={`hidden whitespace-nowrap font-bold tabular-nums min-[560px]:inline ${perf ? "text-[0.875rem]" : "text-[0.6875rem] text-white/45"}`}
              aria-label={`1秒のコマ数 ${props.fps}、入力遅延 平均${props.inputMs ?? 0}ミリ秒 最大${props.inputMaxMs ?? 0}ミリ秒`}
            >
              {props.fps}コマ/秒{(props.inputMs ?? 0) > 0 ? <span className="hidden sm:inline"> ・ 入力{props.inputMs}ミリ秒（最大{props.inputMaxMs ?? 0}ミリ秒）</span> : ""}
            </span>
          )}
          <span className="flex-1" />
          <button
            type="button"
            aria-label={muted ? "音を出す" : "音を消す"}
            aria-pressed={muted}
            className={chip(muted)}
            onClick={() => setMuted(!muted)}
          >
            {muted ? "音なし" : "音あり"}
          </button>
          <button
            type="button"
            aria-label="ギャンブルホールを出て集いの広間へ戻る"
            className={`shrink-0 whitespace-nowrap rounded-full bg-[#37474f] px-3 py-1.5 font-black text-white active:scale-[0.97] sm:px-4 sm:py-2 ${perf ? "text-[1rem] sm:text-[1.1875rem]" : "text-[0.9062rem] sm:text-[1.0312rem]"}`}
            onClick={() => {
              // leaving the hall mid-seat forfeits the bet,
              // same as leaving the seat: confirm first, and
              // clear the seat token so a cabinet timer that
              // fires after the hall closes cannot pay out
              if (sideSeatRef.current && !leaveAsk) {
                setLeaveAsk(true);
                return;
              }
              sideSeatRef.current = null;
              stateRef.current.auto = false;
              props.onClose();
            }}
          >
            {leaveAsk && sideFeeLog >= 0
              ? "没収で出る？" : "店を出る"}
          </button>
        </div>

        {/* at the main slot the seat panel repeats the purse,
            so this summary folds away and the reels + lever
            fit one phone screen without scrolling */}
        {view !== "slot" && (
        <div className={`cg-gamble-summary mt-2 rounded-3xl px-4 py-3 ${panel}`} role="status">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
            <span className={`font-black ${perf ? "text-[1.5rem]" : "text-[1.375rem]"}`}>
              所持金 {props.purseText}枚
            </span>
            <span className={`font-black text-[#f9a825] ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
              ジャックポット積立 {props.jackpotLog > JACKPOT_EMPTY_LOG ? `${fmtNetLog(props.jackpotLog)}枚` : "—"}
            </span>
          </div>
          <div className={`mt-0.5 flex flex-wrap gap-x-4 font-bold tabular-nums ${perf ? "text-[1rem]" : "text-[0.9062rem] opacity-85"}`}>
            <span>通算{props.spins.toLocaleString("ja-JP")}回転</span>
            <span>最高配当 {props.wonLog > JACKPOT_EMPTY_LOG ? `${fmtNetLog(props.wonLog)}枚` : "—"}</span>
            <span>限定アイテム {props.itemKinds}種所持</span>
          </div>
          <div className="mt-0.5">
            {duelDropLine("slot")}
            {duelDropLine("pachinko")}
            {/* cg-no-earn-display: session net stays inside
                the cabinet seat panel, not on the hall floor */}
          </div>
        </div>
        )}

        {view === "floor" && guideDetailOf(guideDetail) && (
          <div className="mt-4">
            <GuideSections entry={guideDetailOf(guideDetail)!} perf={perf} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                aria-label={`${guideDetailOf(guideDetail)!.name}の台に座る`}
                className={`flex-1 rounded-2xl bg-[#c62828] px-6 py-3.5 font-black text-white active:scale-[0.98] ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
                onClick={() => {
                  const id = guideDetail.detailId!;
                  setGuideDetail((st) => closeGuideDetail(st));
                  setView(id as "slot" | SideId);
                  setFlash(""); setLeaveAsk(false);
                  setShownWinLog(-1); setShownNetSign(0); setDrops([]);
                }}
              >
                {guideDetailOf(guideDetail)!.name}の台に座る
              </button>
              <button
                type="button"
                aria-label="台の一覧へ戻る"
                className={chip(false)}
                onClick={() => setGuideDetail((st) => closeGuideDetail(st))}
              >
                台の一覧へ戻る
              </button>
            </div>
          </div>
        )}

        {view === "floor" && !guideDetailOf(guideDetail) && (
          <>
            <p className={`cg-gamble-prompt mt-3 text-center font-black ${perf ? "text-[1.3125rem] text-[#102027]" : "text-[1.1875rem] text-white"}`} role="status">
              {flash || "どの台に座る？ 台を選ぶだけではコインは減らないよ"}
            </p>
            {drops.length > 0 && (
              <p className="text-center font-black text-[#ba68c8]" role="status">
                限定アイテム入手：{drops.join("、")}
              </p>
            )}
            <div className="mt-2">
              {cabinet(
                "slot", "★メインスロット", "777", "#e53935",
                "オート回転・配当表どおり（強化なし）",
                "777で777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍・斜め3連で2倍。横3列と斜め2列に配当",
                () => { setView("slot"); setFlash(""); setShownWinLog(-1); setShownNetSign(0); setDrops([]); },
                true,
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SIDE_GAMES.map((g) => cabinet(
                g.id, g.name, g.symbol, g.color, g.desc, g.pay,
                () => { setView(g.id); setFlash(""); setLeaveAsk(false); setShownWinLog(-1); setShownNetSign(0); setDrops([]); },
              ))}
            </div>
            {!perf && (
              <div aria-hidden className="mt-4 h-10 rounded-[50%] bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,213,79,0.22),transparent_70%)]" />
            )}
          </>
        )}

        {bigWin && !perf && view !== "slot" && (
          <div key={bigWin.key} aria-hidden
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {Array.from({ length: (bigWin.mul >= 30 ? 44 : 28) + winSpec.stars }, (_, i) => (
              <span key={i} className="dopa-star"
                style={{
                  left: `${(i * 37) % 100}%`,
                  animationDelay: `${(i % 7) * 0.11}s`,
                  fontSize: `${(18 + (i % 4) * 10) / 16}rem`,
                  color: i % 3 ? "#ffd54f" : "#ff7043",
                }}>★</span>
            ))}
            <div className="dopa-pop absolute inset-x-0 top-[18%] text-center font-black text-[#ffd54f]"
              style={{ fontSize: "3.375rem" }}>
              {bigWin.mul >= 30 ? "超大当たり！" : "大当たり！"}
              <span className="block text-[2.125rem] text-white">
                {bigWin.mul.toFixed(1)}倍
              </span>
            </div>
          </div>
        )}
        {view === "slot" && (
          <>
            {seatHeader("メインスロット", "777", "#e53935")}
            {seatGuideOpen && (
              <div className="mt-2">
                <GuideSections entry={gambleGuideOf("slot")} perf={perf} />
              </div>
            )}
            {betPanel}
          <div className={`relative mt-2 overflow-hidden rounded-3xl px-3 py-2 sm:py-3 ${panel}`}>
            {!perf && winTier >= 1 && Array.from({ length: (winTier >= 4 ? 48 : winTier === 3 ? 36 : winTier === 2 ? 24 : 12) + (winTier >= 2 ? winSpec.stars : 0) }, (_, i) => (
              <span key={i} aria-hidden className="dopa-star"
                style={{
                  left: `${(i * 37) % 100}%`,
                  animationDelay: `${(i % 7) * 0.11}s`,
                  fontSize: `${(16 + (i % 4) * 9) / 16}rem`,
                  color: "#ffd54f",
                }}>●</span>
            ))}
            <div className="flex flex-wrap items-baseline justify-center gap-x-4 tabular-nums" role="status">
              <span key={props.purseText} className={`font-black ${perf ? "text-[1.25rem] sm:text-[1.4375rem]" : "coin-pop text-[1.1875rem] sm:text-[1.375rem]"}`}>
                所持金 {props.purseText}枚
              </span>
              {sessionSign !== 0 && (
                <span className={`font-black ${sessionSign > 0 ? "text-[#66bb6a]" : "text-[#ef5350]"}`}>
                  今回 {sessionSign > 0 ? "+" : "-"}{fmtNetLog(sessionNetLog)}枚
                </span>
              )}
              <span className={`font-black ${perf ? "text-[1.0625rem] sm:text-[1.25rem]" : "text-[0.9062rem] sm:text-[1.0625rem]"}`}>
                777=777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍
              </span>
              {streak >= 2 && (
                <span className="font-black text-[#ff7043]">{streak}連チャン中！</span>
              )}
            </div>
            <div className="mt-0.5 min-h-[24px] text-center sm:mt-1 sm:min-h-[30px]" role="status">
              {shownNetSign > 0 ? (
                <div className={`dopa-pop font-black tabular-nums leading-tight ${
                  winTier >= 2 ? "text-[#f9a825]" : "text-[#66bb6a]"
                } ${perf ? "text-[2.5rem]" : winTier >= 2 ? "text-[2.75rem]" : "text-[2.25rem]"}`}>
                  +{fmtNetLog(shownWinLog)}枚
                </div>
              ) : shownNetSign < 0 ? (
                <div className={`font-black tabular-nums leading-tight text-[#90a4ae] ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}>
                  -{fmtNetLog(shownWinLog)}枚
                </div>
              ) : null}
              <p className={`font-black tabular-nums ${perf ? "text-[1.0625rem] sm:text-[1.1875rem]" : "text-[0.9375rem] sm:text-[1.0312rem]"}`}>
                {flash || "横3列は配当表どおり・斜め3連は2倍・777は積立全部も"}
              </p>
              {drops.length > 0 && (
                <p className={`font-black text-[#ba68c8] ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
                  限定アイテム入手：{drops.join("、")}
                </p>
              )}
            </div>
            <div className="mx-auto mt-1.5 flex max-w-[318px] items-stretch justify-center gap-2 sm:mt-2 sm:max-w-[386px]">
            <div
              className={`grid w-[238px] shrink grid-cols-3 gap-2 rounded-3xl p-2 sm:w-[302px] sm:p-2.5 ${
                winTier >= 2 ? "bg-[#f9a825]"
                : reachGlow >= 777 ? "bg-[#c62828]"
                : reachGlow >= 50 ? "bg-[#f9a825]"
                : reachGlow >= 10 ? "bg-[#6a1b9a]"
                : perf ? "bg-[#eceff1]" : "bg-black/45"
              } ${!perf && winTier >= 2 ? "cabinet-shake" : ""} ${!perf && reachGlow > 0 ? "reach-glow" : ""}`}
              role="img" aria-label="スロットの絵柄"
              data-durations={durations.join(",")}
              data-reach-glow={reachGlow}
            >
              {[0, 1, 2].map((col) => (
                <ReelColumn
                  key={col}
                  symbols={SYMBOLS}
                  final={[grid[col] as number, grid[col + 3] as number, grid[col + 6] as number]}
                  spinKey={spinKey}
                  durationMs={durations[col] as number}
                  perf={perf}
                  pretty={pretty}
                  stopped={stopped[col]}
                  looping={spinning && !auto}
                  winRows={winCells.filter((i) => i % 3 === col).map((i) => Math.floor(i / 3))}
                  textClass={perf ? "text-[2.5rem] sm:text-[3rem]" : "text-[2.25rem] sm:text-[2.75rem]"}
                />
              ))}
            </div>
            {/* the lever: drag it down, click it, or focus
                it and press Enter/Space/↓. Auto pulls it
                on every spin. It sits beside the reels so
                the seat keeps one phone screen of height */}
            <div
              role="button"
              tabIndex={0}
              aria-label="レバーを引いて回す（下へドラッグ・クリック・エンターキー）"
              aria-disabled={spinning || auto || !canBet}
              data-lever-pull={leverPull.toFixed(2)}
              className={`relative w-12 shrink-0 touch-none select-none rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-[#ffd54f] sm:w-14 ${
                perf ? "bg-[#eceff1]" : "bg-black/45"
              } ${spinning || auto || !canBet ? "opacity-50" : "cursor-grab active:cursor-grabbing"}`}
              onPointerDown={(e) => {
                if (spinning || auto) return;
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                leverHeldRef.current = true;
                leverStartRef.current = { y: e.clientY, fired: false };
                setLeverDrag(true);
              }}
              onPointerMove={(e) => {
                if (!leverHeldRef.current) return;
                const dy = e.clientY - leverStartRef.current.y;
                const pull = Math.max(0, Math.min(1, dy / 90));
                setLeverPull(pull);
                if (pull >= 0.85 && !leverStartRef.current.fired) {
                  leverStartRef.current.fired = true;
                  pullLever();
                }
              }}
              onPointerUp={(e) => {
                if (!leverHeldRef.current) return;
                leverHeldRef.current = false;
                setLeverDrag(false);
                const dy = Math.abs(e.clientY - leverStartRef.current.y);
                if (!leverStartRef.current.fired && dy < 8) pullLever();
                else setLeverPull(0);
              }}
              onPointerCancel={() => {
                leverHeldRef.current = false;
                setLeverDrag(false);
                setLeverPull(0);
              }}
              onKeyDown={(e) => {
                // 押しっぱなしの自動リピートで精算のたびに
                // 次の回転が始まらないよう、最初の1回だけ引く
                if (e.repeat) return;
                if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                  e.preventDefault();
                  pullLever();
                }
              }}
            >
              <span aria-hidden className={`absolute left-1/2 top-3 bottom-3 w-2 -translate-x-1/2 rounded-full ${perf ? "bg-[#b0bec5]" : "bg-white/25"}`} />
              <span
                aria-hidden
                className="cg-lever-anim absolute left-1/2 w-2 -translate-x-1/2 rounded-full"
                style={{
                  bottom: 10,
                  height: `calc(${(1 - leverPull * 0.72) * 100}% - 34px)`,
                  background: perf ? "#102027" : "#ffd54f",
                  transition: leverDrag ? "none" : "height 0.34s cubic-bezier(0.2,1.4,0.4,1)",
                }}
              />
              <span
                aria-hidden
                className="cg-lever-anim absolute left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full font-black text-white"
                style={{
                  top: `calc(${leverPull * 72}% + 6px)`,
                  background: perf ? "#c62828" : "radial-gradient(circle at 35% 30%, #ff8a80, #c62828 65%)",
                  transition: leverDrag ? "none"
                    : leverPull > 0 ? "top 0.16s cubic-bezier(0.55,0,0.85,0.36), transform 0.16s ease-in"
                    : "top 0.46s cubic-bezier(0.18,1.9,0.36,1), transform 0.46s cubic-bezier(0.18,1.9,0.36,1)",
                  transform: `translateX(-50%) scale(${1 + leverPull * 0.22}) rotate(${leverPull * 14}deg)`,
                  fontSize: "1.25rem",
                }}
              >
                ★
              </span>
              <span aria-hidden className={`absolute bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full ${perf ? "bg-[#102027]" : "bg-[#ffd54f]"}`} />
            </div>
            </div>
          </div>
          {/* stop + spin controls ride the bottom edge together: at phone
              height the seat header + bet panel + reels push
              回す！ below the fold, and a slot whose lever
              needs a scroll first has no pull to it */}
          <div className={`sticky bottom-2 z-10 mt-2 rounded-3xl px-3 py-1.5 sm:py-2 ${panel}`}>
          <div className="mx-auto mb-2 grid max-w-[318px] grid-cols-3 gap-2 sm:max-w-[386px]"
            role="group" aria-label="リール停止ボタン">
            {(["左", "中", "右"] as const).map((label, col) => (
              <button key={label} type="button"
                aria-label={`${label}リールを止める`}
                disabled={!spinning || stopped[col]}
                className={`rounded-2xl py-2 sm:py-3 font-black text-white active:scale-[0.97] disabled:opacity-35 ${perf ? "bg-[#102027] text-[1.1875rem]" : "bg-[#283593] text-[1.125rem] "}`}
                onClick={() => stopReel(col)}>
                {/* 2027-01-01: 座席直後・精算後・オートの合間も
                    「左を止める」が薄く出て、押せない理由が
                    読めなかった。止まっているリールは常に
                    「停止」と出し、回っているリールだけが
                    押せるボタンとして読めるようにする */}
                {stopped[col] ? "停止" : `${label}を止める`}
              </button>
            ))}
          </div>
            {confirmAll && isAll ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button"
                  aria-label="全ベットを確定して回す"
                  className="rounded-2xl bg-[#c62828] px-6 py-3 text-[1.25rem] font-black text-white active:scale-[0.98]"
                  onClick={() => { setConfirmAll(false); spinRef.current(); }}>
                  本当に全部賭ける！
                </button>
                <button type="button"
                  aria-label="全ベットをやめる"
                  className={chip(false)}
                  onClick={() => setConfirmAll(false)}>
                  やめる
                </button>
              </div>
            ) : (
              <div className="flex flex-nowrap items-stretch justify-center gap-2">
                <button type="button"
                  aria-label="スロットを回す"
                  disabled={spinning || auto}
                  className={`shrink-0 rounded-2xl bg-[#c62828] px-6 py-2 font-black text-white active:scale-[0.98] disabled:opacity-40 sm:px-7 sm:py-2.5 ${perf ? "text-[1.4375rem] sm:text-[1.625rem]" : "text-[1.375rem] sm:text-[1.5rem]"}`}
                  onClick={() => {
                    // a fixed/custom bet left above the purse
                    // after a loss must not leave a dead
                    // button: drop to 所持の1% and say so
                    if (!canBet) {
                      setCustomLog(null);
                      setBetIdx(4);
                      setFlash("ベットが所持を超えたので、所持の1%に下げた。もう一度回そう");
                      return;
                    }
                    if (isAll) { setConfirmAll(true); return; }
                    spinRef.current();
                  }}>
                  回す！
                </button>
                <button type="button"
                  aria-label={auto ? "オート回転を止める" : "オートで自動回転を始める"}
                  aria-pressed={auto}
                  disabled={!canBet && !auto}
                  className={`min-w-0 flex-1 rounded-2xl px-4 py-2 font-black active:scale-[0.98] disabled:opacity-40 sm:py-2.5 ${
                    auto ? "bg-[#f9a825] text-[#263238]"
                    : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
                  } ${perf ? "text-[1.3125rem]" : "text-[1.125rem]"}`}
                  onClick={() => {
                    if (!auto && isAll && !confirmAll) {
                      setConfirmAll(true);
                      return;
                    }
                    setConfirmAll(false);
                    toggleAuto();
                  }}>
                  {/* オートの合間（精算後の待ち）でも連続回転中
                      だと読める文言にする。押すと止まる */}
                  {auto ? "オート回転中・止める" : "オート開始"}
                </button>
              </div>
            )}
          </div>
            <p className={`mt-2 text-center font-bold ${perf ? "text-[0.875rem] sm:text-[1rem]" : "text-[0.7812rem] text-white/80 sm:text-[0.9062rem]"}`}>
              配当表（横にそろった1列）：777=777倍 ★★★=50倍 ◆◆◆=10倍 ●▲■✦=4倍。斜めにそろった3連は図柄によらず2倍（空白は除く）。図柄は7が3.6%・他は各約14.7%・空白8%。777は積立全部ももらえる
            </p>
            <div className="mt-0.5 text-center">{duelDropLine("slot")}</div>
          </>
        )}

        {seatedGame && (
          <>
            {seatHeader(seatedGame.name, seatedGame.symbol, seatedGame.color)}
            {seatGuideOpen && (
              <div className="mt-2">
                <GuideSections entry={gambleGuideOf(seatedGame.id)} perf={perf} />
              </div>
            )}
            {betPanel}
            <div className={`mt-2 rounded-3xl px-3 py-3 ${panel}`}>
              {flash && (
                <p className={`text-center font-black tabular-nums ${perf ? "text-[1.3125rem]" : "text-[1.1875rem]"}`} role="status">
                  {flash}
                </p>
              )}
              {shownNetSign !== 0 && (
                <p className={`text-center font-black tabular-nums ${shownNetSign > 0 ? "text-[#66bb6a]" : "text-[#90a4ae]"} ${perf ? "text-[1.625rem]" : "text-[1.5rem]"}`} role="status">
                  {shownNetSign > 0 ? "+" : "-"}{fmtNetLog(shownWinLog)}枚
                  <span className="ml-3 text-white">所持金 {props.purseText}枚</span>
                </p>
              )}
              {drops.length > 0 && (
                <p className="text-center font-black text-[#ba68c8]" role="status">
                  限定アイテム入手：{drops.join("、")}
                </p>
              )}
              {view === "pachinko" && (
                <div className="text-center">{duelDropLine("pachinko")}</div>
              )}
              {sideFeeLog >= 0 ? sideGame : (
                <div className="py-4 text-center">
                  <p className={`font-black ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
                    {seatedGame.desc}。{seatedGame.pay}
                  </p>
                  <p className={`mt-1 font-bold ${perf ? "text-[1.0625rem]" : "text-[0.9688rem] opacity-85"}`}>
                    {`${(SIDE_DIVISORS[seatedGame.id] ?? 1000).toLocaleString("ja-JP")}点でベットとトントン。基準点を超えた分が利益になるよ`}
                  </p>
                  {confirmAll && isAll ? (
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button type="button"
                        aria-label="全ベットを確定してコインを入れる"
                        className="rounded-2xl bg-[#c62828] px-6 py-3 text-[1.25rem] font-black text-white active:scale-[0.98]"
                        onClick={() => { setConfirmAll(false); startSide(); }}>
                        本当に全部入れる！
                      </button>
                      <button type="button" aria-label="全ベットをやめる"
                        className={chip(false)}
                        onClick={() => setConfirmAll(false)}>
                        やめる
                      </button>
                    </div>
                  ) : (
                    <button type="button"
                      aria-label={`${seatedGame.name}にコインを入れて遊ぶ（${canBet ? fmtLog10(betLog) : "0"}枚）`}
                      className={`mt-3 rounded-2xl bg-[#c62828] px-8 py-3.5 font-black text-white active:scale-[0.98] ${perf ? "text-[1.5rem]" : "text-[1.375rem]"}`}
                      onClick={() => {
                        if (!canBet) {
                          setCustomLog(null);
                          setBetIdx(4);
                          setFlash("ベットが所持を超えたので、所持の1%に下げた。もう一度入れよう");
                          return;
                        }
                        startSide();
                      }}>
                      コインを入れて遊ぶ（{canBet ? fmtLog10(betLog) : "足りない"}枚）
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}


      </div>
    </div>
  );
}
