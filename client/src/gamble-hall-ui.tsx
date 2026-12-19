// ギャンブルホール: a building in the gathering hall,
// separate from 遊び広場. Inside is an arcade floor: rows
// of cabinets with marquee lights, and the fox picks a
// machine, sits down, puts coins in and plays — selecting
// a cabinet never charges; the bet is taken at the seat.
// The slot is the main machine and
// it pays in real coins — the bet is a share of the purse
// (or a fixed tier, or everything), the payout lands in
// the purse as a number that visibly jumps. The main slot
// has no upgrades: 777 pays 600x, ★★★ 50x, ◆◆◆ 10x
// and ●▲■✦ 4x, exactly as the paytable says. This is
// the user's latest explicit spec (2026-12-20:
// 「ほか3連4倍じゃないようにして 一番低くて4倍
// 次に10倍 次に50倍にして」, 777 may be lowered);
// never revert to the old 777/100/all-4x table.
// The other gambling games live here too, settled the
// same way: fee in, chips out as coins.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmtLog10 } from "./game";
import { ReelColumn } from "./reel";
import { BlackjackGame } from "./cards-ui";
import { HighLowGame, PokerGame, SlotGame } from "./more-games-ui";
import { DiceGame } from "./extra-games-ui";
import { CrashGame } from "./new-games-ui";
import {
BingoGame, HorseRaceGame, PachinkoGame, PusherGame,
RouletteGame, ScratchGame, WheelGame,
} from "./gamble-ui";

export interface GambleHallProps {
  perf: boolean;
  pretty?: boolean;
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
  onClose: () => void;
}

// Paytable (user's latest explicit spec 2026-12-20;
// no upgrades / no incremental element):
// 777 = 600x, ★★★ = 50x, ◆◆◆ = 10x, ●▲■✦ = 4x
// (lowest 4x, next 10x, next 50x). Appearance rates:
// 7 = 4%, every other symbol 16% each — rarity never
// changes the rate among non-7 symbols. Per line EV
// = .04^3*600 + .16^3*(50+10+4+4+4+4) = 0.3497, so
// the five lines return about 174.8% of the bet
// (about 176.8% counting the 2% jackpot pool);
// 400k-spin simulation: RTP 174.2%, some line triples
// on about 11.7% of spins. Pairs pay 0.
const SYMBOLS = [
  { mark: "7", color: "#e53935", pay: 600, weight: 4 },
  { mark: "★", color: "#f9a825", pay: 50, weight: 16 },
  { mark: "◆", color: "#8e24aa", pay: 10, weight: 16 },
  { mark: "●", color: "#1e88e5", pay: 4, weight: 16 },
  { mark: "▲", color: "#43a047", pay: 4, weight: 16 },
  { mark: "■", color: "#fb8c00", pay: 4, weight: 16 },
  { mark: "✦", color: "#00acc1", pay: 4, weight: 16 },
] as const;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]] as const;

const logAdd = (a: number, b: number): number => {
  if (a <= 0) return b;
  if (b <= 0) return a;
  const hi = Math.max(a, b);
  return hi + Math.log10(1 + Math.pow(10, Math.min(a, b) - hi));
};

// one machine's payout multiplier for a 3x3 grid
function gridMultiplier(grid: number[]): { mul: number; label: string; jackpot: boolean; cells: number[] } {
  let mul = 0;
  let label = "";
  let bestPay = -1;
  const cells: number[] = [];
  for (const line of LINES) {
    const [a, b, c] = line.map((i) => grid[i] as number) as [number, number, number];
    if (a === b && b === c) {
      const sym = SYMBOLS[a] as typeof SYMBOLS[number];
      mul += sym.pay;
      cells.push(...line);
      if (sym.pay > bestPay) { bestPay = sym.pay; label = `${sym.mark}${sym.mark}${sym.mark} ${sym.pay}倍`; }
    }
  }
  // any 777 line takes the jackpot pool too — the seat
  // text promises it for 777, and the old middle-line-only
  // rule made four of the five 777s quietly skip the pool
  const jackpot = LINES.some((line) =>
    line.every((i) => grid[i] === 0));
  // ONLY a real three-in-a-line pays. The old pair/scatter
  // consolation paid on grids where nothing was aligned,
  // so wins appeared from nowhere (user report:
  // 揃ってなくても揃ったことになってる) and it pushed
  // the return rate past 160%, making every other way
  // to earn coins pointless.
  return { mul, label, jackpot, cells: [...new Set(cells)] };
}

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

const SIDE_GAMES = [
  { id: "pachinko", name: "パチンコ", symbol: "●", color: "#42a5f5",
    desc: "オート発射で大当たり抽選", pay: "大当たりで跳ねる" },
  { id: "roulette", name: "ルーレット", symbol: "◎", color: "#e53935",
    desc: "赤黒・数字に賭ける", pay: "数字的中42倍・赤黒2.3倍" },
  { id: "horserace", name: "競馬", symbol: "馬", color: "#66bb6a",
    desc: "6頭の狐レースに賭ける", pay: "人気薄ほど高配当" },
  { id: "wheel", name: "ホイール", symbol: "✿", color: "#ab47bc",
    desc: "大きな円盤を回す", pay: "12倍マスあり・当たり約7割5分" },
  { id: "pusher", name: "コイン落とし", symbol: "◉", color: "#ffb300",
    desc: "山を押して落とす", pay: "金のコイン220点" },
  { id: "scratch", name: "スクラッチ", symbol: "？", color: "#ec407a",
    desc: "9マス削ってそろえる", pay: "7がそろえば15倍・当たり約8割" },
  { id: "bingo", name: "ビンゴ", symbol: "▦", color: "#26a69a",
    desc: "数字をそろえて配当", pay: "全部そろえば大当たり" },
  { id: "blackjack", name: "ブラックジャック", symbol: "21", color: "#5c6bc0",
    desc: "21を目指すカード勝負", pay: "持ち点が配当" },
  { id: "poker", name: "ポーカー", symbol: "♠", color: "#8e24aa",
    desc: "CPUと役勝負", pay: "強い役ほど高配当" },
  { id: "highlow", name: "ハイ＆ロー", symbol: "⇅", color: "#fb8c00",
    desc: "次のカードを当てる", pay: "連続で跳ね上がる" },
  { id: "dice", name: "ダイス", symbol: "⚄", color: "#26c6da",
    desc: "サイコロで役を作る", pay: "同じ目ほど強い" },
  { id: "minislot", name: "ミニスロット", symbol: "★", color: "#fdd835",
    desc: "リールを止める腕試し", pay: "星がそろえば大当たり" },
  { id: "crash", name: "星屑クラッシュ", symbol: "墜", color: "#26c6da",
    desc: "倍率が跳ね上がる。墜落前に降りろ", pay: "100倍まで・還元率約112%" },
] as const;
type SideId = (typeof SIDE_GAMES)[number]["id"];

// Settlement divisor per cabinet (see finishSide): the
// score that returns exactly the bet. Shown at the seat
// so the break-even point is never a mystery.
const SIDE_DIVISORS: Record<string, number> = {
  pachinko: 1400, roulette: 900, horserace: 900,
  wheel: 900, pusher: 700, scratch: 900, bingo: 900,
  blackjack: 900, poker: 700, highlow: 900,
  dice: 950, minislot: 400, crash: 900,
};

export function GambleHall(props: GambleHallProps) {
  const { perf } = props;
  const pretty = !!props.pretty && !perf;
  const payoutMul = 1; // 強化なし: 配当表どおり
  const machines = 1;
  // no floor: every speed level really does spin faster
  // (the old 0.22s floor made Lv12+ a paid no-op)
  // Auto pacing (user, again: オートが早すぎてドパが
  // 出ない): the main slot is the slow, heavy machine.
  // One spin takes 1.6s (reach stretches it further)
  // and auto then sits on the result — 1.2s on a miss,
  // up to 4s on a huge win — so the count-up, the
  // fanfare and the purse jump all land before the
  // next bet leaves. Every other cabinet's auto runs
  // fast instead (see gamble-ui.tsx); only this one
  // is deliberately slow.
  const spinSec = 1.6;
  // the floor first: pick a cabinet, then sit at it
  const [view, setView] = useState<"floor" | "slot" | SideId>("floor");
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [betIdx, setBetIdx] = useState(4);
  const [confirmAll, setConfirmAll] = useState(false);
  const [grid, setGrid] = useState<number[]>([0, 1, 2, 3, 4, 5, 0, 1, 2]);
  const [spinKey, setSpinKey] = useState(0);
  const [reachSpin, setReachSpin] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState("");
  const [winTier, setWinTier] = useState(0); // 0 none 1 small 2 big 3 huge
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
  const audioRef = useRef<AudioContext | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const bet = BETS[betIdx] as BetChoice;
  const betLog = bet.kind === "fixed"
    ? bet.log
    : props.purseLog + Math.log10(bet.share);
  const isAll = bet.kind === "share" && bet.share === 1;
  const canBet = Number.isFinite(props.purseLog) && betLog <= props.purseLog + 1e-9 && betLog > 0;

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
    const notes = tier >= 3
      ? [523, 659, 784, 1047, 784, 1047, 1319]
      : tier === 2 ? [523, 659, 784, 1047] : [659, 880];
    notes.forEach((n, i) => beep(n, i * 0.09, 0.16));
  };

  // weighted draw, weights in percent (see SYMBOLS):
  // 7 = 4%, ★◆●▲■✦ = 16% each
  const pickSymbol = (): number => {
    let roll = Math.random() * 100;
    for (let i = 0; i < SYMBOLS.length; i++) {
      roll -= (SYMBOLS[i] as typeof SYMBOLS[number]).weight;
      if (roll < 0) return i;
    }
    return SYMBOLS.length - 1;
  };

  const spin = () => {
    const s = stateRef.current;
    const p = propsRef.current;
    if (s.spinning) return;
    const curBet = BETS[betIdxRef.current] as BetChoice;
    const curBetLog = curBet.kind === "fixed"
      ? curBet.log : p.purseLog + Math.log10(curBet.share);
    if (!Number.isFinite(curBetLog) || curBetLog <= 0 || curBetLog > p.purseLog + 1e-9) {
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
    setWinTier(0);
    setWinCells([]);
    setDrops([]);
    beep(440, 0, 0.05);
    // jackpot pool grows from every bet
    const poolRate = 0.02; // ジャックポット積立は固定率（強化なし）
    let poolLog = logAdd(p.jackpotLog, curBetLog + Math.log10(poolRate));
    p.onJackpot(poolLog);

    const grids = Array.from({ length: machines }, () =>
      Array.from({ length: 9 }, pickSymbol));
    const main = grids[0] as number[];
    const reach = main[3] === 0 && main[4] === 0;
    // the reels themselves carry the result: each column
    // strip travels downward and settles on its final
    // three symbols (left 0.64s, middle 1.12s, right 1.6s,
    // reach stretches the right column to 2.4s)
    setGrid(main);
    setReachSpin(reach);
    setSpinKey((k) => k + 1);
    let ticks = 0;
    const tickMs = (spinSec * 1000) / 10;
    const iv = window.setInterval(() => {
      ticks += 1;
      if (ticks === 4 || ticks === 7 || ticks === 10) beep(660, 0, 0.05);
      if (reach && ticks === 7) {
        setFlash("リーチ！ 7があと1つ…");
        beep(880, 0, 0.12); beep(880, 0.22, 0.12); beep(880, 0.44, 0.12);
      }
      const doneAt = reach ? 15 : 10;
      if (ticks < doneAt) return;
      window.clearInterval(iv);
      setGrid(main);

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
      const inFever = false;
      const effMul = totalMul; // 配当表どおり、強化・フィーバー倍率なし
      let winLog = effMul > 0 ? curBetLog + Math.log10(effMul) : -1;
      if (jackpotHit && poolLog > 0) {
        winLog = logAdd(winLog, poolLog);
        poolLog = curBetLog; // reseed
        p.onJackpot(poolLog);
      }
      // honest tiers: a payout at or below the bet is not a
      // win, however big the gross number looks (the other-AI
      // audit flagged "+16.5万枚" at 1.00x as the top ドパ killer)
      const profit = winLog > curBetLog;
      const tier = effMul >= 50 || jackpotHit ? 3
        : effMul >= 8 ? 2 : profit ? 1 : 0;
      void inFever;
      setWinCells(gridMultiplier(main).cells);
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
        const count = () => {
          const t = Math.min(1, (performance.now() - t0) / (tier >= 3 ? 1300 : tier === 2 ? 900 : 600));
          setShownWinLog(from + (netLog - from) * (1 - Math.pow(1 - t, 3)));
          if (t < 1) window.requestAnimationFrame(count);
        };
        window.requestAnimationFrame(count);
        fanfare(tier);
      } else if (winLog > 0 && winLog < curBetLog) {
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
      if (tier >= 2) setBigWin({ mul: effMul, key: Date.now() });
      setFlash(
        jackpotHit ? "ジャックポット！！ 積立を全部もらった！"
        : tier === 3 ? `超大当たり！ ${bestLabel}`
        : tier === 2 ? `大当たり！ ${bestLabel}`
        : tier === 1 ? `${bestLabel || "配当"} ${effMul.toFixed(2)}倍`
        : effMul > 0 ? `${bestLabel || "配当"} ${effMul.toFixed(2)}倍`
        : "はずれ… 次こそ！");
      // session net in log space with a sign
      setSessionNetLog((prev) => {
        const deltaLog = effMul > 1
          ? curBetLog + Math.log10(effMul - 1)
          : effMul < 1 ? curBetLog + Math.log10(1 - effMul) : -1;
        const deltaSign = effMul > 1 ? 1 : effMul < 1 ? -1 : 0;
        if (deltaSign === 0) return prev;
        if (sessionSignRef.current === 0 || prev <= 0) {
          sessionSignRef.current = deltaSign;
          setSessionSign(deltaSign);
          return deltaLog;
        }
        if (sessionSignRef.current === deltaSign) return logAdd(prev, deltaLog);
        if (deltaLog > prev) {
          const rest = deltaLog + Math.log10(1 - Math.pow(10, prev - deltaLog));
          sessionSignRef.current = deltaSign;
          setSessionSign(deltaSign);
          return rest;
        }
        return prev + Math.log10(1 - Math.pow(10, deltaLog - prev));
      });
      // limited-item drops, boosted by the drop upgrade
      const dropRolls = 1;
      if (tier >= 1 && Math.random() < 0.5) {
        const names: string[] = [];
        for (let i = 0; i < dropRolls; i++)
          names.push(...p.onDrop("win", Math.min(1, effMul / 20)));
        if (names.length) setDrops(names.slice(0, 4));
      }
      s.spinning = false;
      setSpinning(false);
      if (s.auto) {
        // auto is faster between spins, but the win
        //演出 itself is never cut: big/huge pauses stay
        // full length so count-up and fanfare land
        const pause = tier >= 3 ? 4000 : tier === 2 ? 3200
          : tier === 1 ? 1700 : 750;
        window.setTimeout(() => spinRef.current(), pause);
      }
    }, tickMs);
  };
  const spinRef = useRef(spin);
  spinRef.current = spin;
  const betIdxRef = useRef(betIdx);
  betIdxRef.current = betIdx;
  const sessionSignRef = useRef(0);

  const toggleAuto = () => {
    const next = !auto;
    setAuto(next);
    stateRef.current.auto = next;
    if (next) spinRef.current();
  };
  useEffect(() => () => { stateRef.current.auto = false; }, []);
  useEffect(() => {
    if (!bigWin) return;
    const t = window.setTimeout(() => setBigWin(null), 3900);
    return () => window.clearTimeout(t);
  }, [bigWin]);

  // sitting at a cabinet is free; coins go in here
  const startSide = () => {
    if (!canBet) { setFlash("コインが足りない。ベットを下げよう"); return; }
    if (isAll && !confirmAll) { setConfirmAll(true); return; }
    setConfirmAll(false);
    if (!props.onBet(betLog)) { setFlash("コインが足りない"); return; }
    setSideFeeLog(betLog);
    setSideKey((k) => k + 1);
    setFlash("");
    setDrops([]);
  };
  const leaveSeat = () => {
    if (sideFeeLog > 0 && !leaveAsk) { setLeaveAsk(true); return; }
    setLeaveAsk(false);
    setSideFeeLog(-1);
    stateRef.current.auto = false;
    setAuto(false);
    setView("floor");
    setFlash("");
  };
  const finishSide = (score: number, ratio: number, note: string) => {
    // Settlement divisor per cabinet, calibrated to what
    // each game actually scores (2026-12-19 odds raise):
    // chip games start at 1000 chips and settle 1000 =
    // the bet exactly, amplifying only gains above it;
    // score games
    // (poker, high-low, mini slot...) never reach 1000 in
    // a normal session, and the old flat /760 made them
    // near-unwinnable (poker averaged ~0.3x). Each divisor
    // sits below that game's typical score, so a normal
    // session profits and a good one jumps.
    // chip games start at 1000 chips: settling at or
    // below 1000 returns exactly that share of the bet
    // (no free profit for cashing out untouched), and
    // only the part above 1000 is amplified by /900
    const CHIP_GAMES = new Set([
      "roulette", "horserace", "wheel", "scratch",
      "bingo", "crash", "blackjack",
    ]);
    const chipsMul = CHIP_GAMES.has(view as string)
      ? score <= 1000
        ? Math.max(0, score) / 1000
        : 1 + (score - 1000) / 900
      : Math.max(0, score) / (SIDE_DIVISORS[view as string] ?? 900);
    // 連勝ボーナス: consecutive profitable finishes at the
    // side cabinets pay +10% each, up to +50% — the other
    // machines get a hot streak like the main slot's 連チャン
    // streak bonus only on a genuinely profitable finish,
    // so cashing out untouched chips cannot farm it
    const streakBonus = chipsMul > 1.05
      ? 1 + Math.min(0.8, sideStreak * 0.1) : 1;
    const effMul = chipsMul * payoutMul * streakBonus;
    if (effMul > 0 && sideFeeLog > 0) {
      const winLog = sideFeeLog + Math.log10(effMul);
      props.onWin(winLog);
      const profit = effMul > 1;
      setShownNetSign(profit ? 1 : effMul < 1 ? -1 : 0);
      setShownWinLog(profit
        ? winLog + Math.log10(1 - Math.pow(10, sideFeeLog - winLog))
        : effMul < 1
          ? sideFeeLog + Math.log10(1 - Math.pow(10, winLog - sideFeeLog))
          : -1);
      setWinTier(effMul >= 30 ? 3 : effMul >= 8 ? 2 : profit ? 1 : 0);
      if (profit) fanfare(effMul >= 30 ? 3 : effMul >= 8 ? 2 : 1);
      if (effMul >= 8) setBigWin({ mul: effMul, key: Date.now() });
      setSideStreak(profit ? sideStreak + 1 : 0);
      setFlash(`${effMul >= 30 ? "超大当たり！" : effMul >= 8 ? "大当たり！" : ""}${note} ${effMul.toFixed(2)}倍${sideStreak >= 1 && profit ? `・${sideStreak + 1}連勝ボーナス+${Math.min(80, sideStreak * 10)}%` : ""}`);
    } else {
      setSideStreak(0);
      setFlash(`${note} 配当なし…`);
      setWinTier(0);
      setShownNetSign(sideFeeLog > 0 ? -1 : 0);
      setShownWinLog(sideFeeLog > 0 ? sideFeeLog : -1);
    }
    // session net counts every cabinet, not just the slot
    if (sideFeeLog > 0) {
      const feeLog = sideFeeLog;
      setSessionNetLog((prev) => {
        const deltaLog = effMul > 1
          ? feeLog + Math.log10(effMul - 1)
          : effMul < 1 ? feeLog + Math.log10(1 - effMul) : -1;
        const deltaSign = effMul > 1 ? 1 : effMul < 1 ? -1 : 0;
        if (deltaSign === 0) return prev;
        if (sessionSignRef.current === 0 || prev <= 0) {
          sessionSignRef.current = deltaSign;
          setSessionSign(deltaSign);
          return deltaLog;
        }
        if (sessionSignRef.current === deltaSign) return logAdd(prev, deltaLog);
        if (deltaLog > prev) {
          const rest = deltaLog + Math.log10(1 - Math.pow(10, prev - deltaLog));
          sessionSignRef.current = deltaSign;
          setSessionSign(deltaSign);
          return rest;
        }
        return prev + Math.log10(1 - Math.pow(10, deltaLog - prev));
      });
    }
    const names = props.onDrop(
      effMul >= 1 ? "win" : "lose", Math.min(1, ratio));
    if (names.length) setDrops(names.slice(0, 4));
    setSideFeeLog(-1);
  };

  const sideFee = sideFeeLog > 0
    ? Math.min(1e308, Math.pow(10, Math.min(308, sideFeeLog))) : 0;
  const sideProps = {
    light: perf, perf, power: 0,
    fee: sideFee, onFinish: finishSide,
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
      ? "bg-[linear-gradient(168deg,#2c1a56_0%,#1a1033_46%,#0d0620_100%)] text-white ring-1 ring-[#ffd54f]/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-22px_34px_rgba(0,0,0,0.55),0_16px_38px_rgba(0,0,0,0.5)]"
      : "bg-[#1a1033]/92 text-white ring-1 ring-[#ffd54f]/40";
  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 font-black tabular-nums active:scale-[0.97] sm:px-3.5 sm:py-2 ${
      active ? "bg-[#c62828] text-white"
      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
    } ${perf ? "text-[17px] sm:text-[19px]" : "text-[14.5px] sm:text-[16.5px]"}`;

  const cabinet = (
    name: string, symbol: string, color: string, desc: string,
    pay: string, onClick: () => void, hot = false,
  ) => (
    <button
      key={name}
      type="button"
      aria-label={`${name}の台に座る（${desc}・${pay}）`}
      className={`cg-cabinet group relative overflow-hidden rounded-t-[2rem] rounded-b-2xl text-left active:scale-[0.985] ${
        perf
          ? "border-4 border-[#102027] bg-white text-[#102027]"
          : `text-white ring-2 ${pretty ? "bg-[linear-gradient(165deg,#4a2a7a_0%,#2a1650_38%,#150a2e_72%,#0d0620_100%)] ring-[#ffd54f]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-18px_28px_rgba(0,0,0,0.55),0_18px_36px_rgba(0,0,0,0.5)]" : "bg-gradient-to-b from-[#2a1650] via-[#1a1033] to-[#0d0620] ring-white/15"} ${hot && pretty ? "cabinet-hot" : ""}`
      }`}
      onClick={onClick}
    >
      {/* marquee with chasing lights */}
      <span className={`flex items-center justify-between px-3 pt-2.5 ${perf ? "" : ""}`}>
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
      <span className={`block px-3 pt-1 text-center font-black leading-tight ${perf ? "text-[22px]" : "text-[20px]"}`}
        style={perf ? undefined : { color: "#ffd54f", textShadow: `0 0 12px ${color}` }}>
        {name}
      </span>
      {/* screen */}
      <span className={`relative mx-3 mt-2 flex h-24 items-center justify-center overflow-hidden rounded-2xl ${
        perf ? "border-[3px] border-[#102027] bg-[#eceff1]"
          : "bg-[radial-gradient(circle_at_50%_35%,#263238,#050a14_75%)] ring-2 ring-black/60"
      }`}>
        {pretty && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0.06)_32%,transparent_55%),radial-gradient(circle_at_50%_110%,rgba(255,213,79,0.35),transparent_60%)] shadow-[inset_0_0_0_2px_rgba(255,213,79,0.25),inset_0_-14px_22px_rgba(0,0,0,0.65),inset_0_10px_16px_rgba(255,255,255,0.10)]" />}
        {pretty && <span aria-hidden className="pointer-events-none absolute inset-0 opacity-25 bg-[repeating-linear-gradient(180deg,rgba(255,255,255,0.10)_0_1px,transparent_1px_4px)]" />}
        <span
          aria-hidden
          className={`relative font-black ${perf ? "text-[54px]" : "text-[58px]"}`}
          style={perf ? { color: "#102027" } : { color, textShadow: `0 0 22px ${color}` }}
        >
          {symbol}
        </span>
      </span>
      <span className={`block px-3 pt-2 text-center font-bold leading-snug ${perf ? "text-[16px]" : "text-[14.5px] text-white/85"}`}>
        {desc}
      </span>
      <span className={`block px-3 pb-1 text-center font-black ${perf ? "text-[16px]" : "text-[14.5px] text-[#ffd54f]"}`}>
        {pay}
      </span>
      {/* coin slot, lever and stool */}
      <span className="flex items-center justify-center gap-3 pb-2.5 pt-1" aria-hidden>
        <span className={`inline-block h-7 w-2 rounded-full ${perf ? "bg-[#102027]" : "bg-[#ffd54f] shadow-[0_0_8px_#ffd54f]"}`} />
        <span className={`inline-block h-3.5 w-3.5 rounded-full ${perf ? "bg-[#102027]" : ""}`}
          style={perf ? undefined : { background: color, boxShadow: `0 0 10px ${color}` }} />
        <span className={`inline-block h-2 w-16 rounded-full ${perf ? "bg-[#b0bec5]" : "bg-white/25"}`} />
      </span>
      {pretty && <span aria-hidden className="block h-3 bg-[linear-gradient(180deg,rgba(255,213,79,0.35),transparent)]" style={{ boxShadow: `0 -6px 18px ${color}55` }} />}
    </button>
  );

  const betPanel = (
    <div className={`mt-2 flex flex-wrap items-center gap-1 rounded-3xl px-3 py-2 ${panel}`}
      role="group" aria-label="ベット額（コイン投入額）">
      <span className={`font-black ${perf ? "text-[17px] sm:text-[19px]" : "text-[14.5px] sm:text-[16.5px]"}`}>コイン投入</span>
      {BETS.map((b, i) => (
        <button
          key={b.label} type="button"
          aria-label={`ベット ${b.label}`}
          aria-pressed={betIdx === i}
          className={chip(betIdx === i)}
          onClick={() => { setBetIdx(i); setConfirmAll(false); }}
        >
          {b.label}
        </button>
      ))}
      <span className={`font-black tabular-nums text-[#f9a825] ${perf ? "text-[17px] sm:text-[19px]" : "text-[14.5px] sm:text-[16.5px]"}`}>
        = {canBet ? `${fmtLog10(betLog)}枚` : "足りない"}
      </span>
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
        <span aria-hidden className={`font-black leading-none ${perf ? "text-[28px] sm:text-[34px]" : "text-[28px] sm:text-[36px]"}`}
          style={perf ? { color: "#102027" } : { color, textShadow: `0 0 18px ${color}` }}>
          {symbol}
        </span>
        <span className={`font-black ${perf ? "text-[20px] sm:text-[24px]" : "text-[19px] text-[#ffd54f] sm:text-[22px]"}`}>
          {name}の台
        </span>
        <span className="flex-1" />
        {leaveAsk ? (
          <>
            <span className={`font-black ${perf ? "text-[17px]" : "text-[15.5px]"}`}>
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
          <button type="button" aria-label="台を離れてフロアへ戻る"
            className={chip(false)} onClick={leaveSeat}>
            台を離れる
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className={`cg-short-panel absolute inset-0 z-40 overflow-y-auto pb-safe ${perf ? "bg-white" : "panel-in hall-carpet"}`}>
      {!perf && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_50%_0%,rgba(198,40,40,0.35),transparent_65%)]" />
      )}
      <div className="cg-short-inner relative mx-auto max-w-3xl px-3 pb-4 pt-2 sm:pb-10 sm:pt-3">
        {/* the header rides the top edge so 店を出る is
            reachable at any scroll depth / screen height */}
        <div className={`sticky top-0 z-20 -mx-3 flex flex-nowrap items-center gap-1.5 px-3 py-1.5 sm:flex-wrap sm:gap-2 sm:py-2 ${perf ? "bg-white" : "bg-[#120826]"}`}>
          <h2 className={`shrink-0 whitespace-nowrap font-black ${perf ? "text-[19px] text-[#102027]" : "neon-sign text-[19px] text-[#ffd54f]"} sm:text-[26px]`}>
            ギャンブルホール
          </h2>
          <span className={`hidden font-bold sm:block ${perf ? "text-[16px]" : "text-[14px] text-white/70"}`}>
            台を選んで座って遊ぶ、賭け専用の館
          </span>
          {(props.fps ?? 0) > 0 && (
            <span
              className={`whitespace-nowrap font-bold tabular-nums ${perf ? "text-[14px]" : "text-[11px] text-white/45"}`}
              aria-label={`フレームレート ${props.fps} FPS、入力遅延 平均${props.inputMs ?? 0}ミリ秒 最大${props.inputMaxMs ?? 0}ミリ秒`}
            >
              {props.fps} FPS{(props.inputMs ?? 0) > 0 ? ` ・ 入力${props.inputMs}ms（最大${props.inputMaxMs ?? 0}）` : ""}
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
            {muted ? "音OFF" : "音ON"}
          </button>
          <button
            type="button"
            aria-label="ギャンブルホールを出て集いの広間へ戻る"
            className={`shrink-0 whitespace-nowrap rounded-full bg-[#37474f] px-3 py-1.5 font-black text-white active:scale-[0.97] sm:px-4 sm:py-2 ${perf ? "text-[16px] sm:text-[19px]" : "text-[14.5px] sm:text-[16.5px]"}`}
            onClick={() => { stateRef.current.auto = false; props.onClose(); }}
          >
            店を出る
          </button>
        </div>

        {/* at the main slot the seat panel repeats the purse,
            so this summary folds away and the reels + lever
            fit one phone screen without scrolling */}
        {view !== "slot" && (
        <div className={`mt-2 rounded-3xl px-4 py-3 ${panel}`} role="status">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
            <span className={`font-black ${perf ? "text-[24px]" : "text-[22px]"}`}>
              所持金 {props.purseText}枚
            </span>
            <span className={`font-black text-[#f9a825] ${perf ? "text-[20px]" : "text-[18px]"}`}>
              ジャックポット積立 {props.jackpotLog > 0 ? `${fmtLog10(props.jackpotLog)}枚` : "—"}
            </span>
          </div>
          <div className={`mt-0.5 flex flex-wrap gap-x-4 font-bold tabular-nums ${perf ? "text-[16px]" : "text-[14.5px] opacity-85"}`}>
            <span>通算{props.spins.toLocaleString("ja-JP")}回転</span>
            <span>最高配当 {props.wonLog > 0 ? `${fmtLog10(props.wonLog)}枚` : "—"}</span>
            <span>限定アイテム {props.itemKinds}種所持</span>
            {sessionSign !== 0 && sessionNetLog > 0 && (
              <span className={sessionSign > 0 ? "text-[#66bb6a]" : "text-[#ef5350]"}>
                今回 {sessionSign > 0 ? "+" : "-"}{fmtLog10(sessionNetLog)}枚
              </span>
            )}
          </div>
        </div>
        )}

        {view === "floor" && (
          <>
            <p className={`mt-3 text-center font-black ${perf ? "text-[21px] text-[#102027]" : "text-[19px] text-white"}`} role="status">
              {flash || "どの台に座る？ 台を選ぶだけではコインは減らないよ"}
            </p>
            {drops.length > 0 && (
              <p className="text-center font-black text-[#ba68c8]" role="status">
                限定アイテム入手：{drops.join("、")}
              </p>
            )}
            <div className="mt-2">
              {cabinet(
                "★メインスロット", "777", "#e53935",
                "オート回転・配当表どおり（強化なし）",
                "777で600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍。3連は約12%で出る",
                () => { setView("slot"); setFlash(""); setShownWinLog(-1); setShownNetSign(0); setDrops([]); },
                true,
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SIDE_GAMES.map((g) => cabinet(
                g.name, g.symbol, g.color, g.desc, g.pay,
                () => { setView(g.id); setFlash(""); setLeaveAsk(false); setShownWinLog(-1); setShownNetSign(0); setDrops([]); },
              ))}
            </div>
            {!perf && (
              <div aria-hidden className="mt-4 h-10 rounded-[50%] bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,213,79,0.22),transparent_70%)]" />
            )}
          </>
        )}

        {bigWin && !perf && (
          <div key={bigWin.key} aria-hidden
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {Array.from({ length: bigWin.mul >= 30 ? 44 : 28 }, (_, i) => (
              <span key={i} className="dopa-star"
                style={{
                  left: `${(i * 37) % 100}%`,
                  animationDelay: `${(i % 7) * 0.11}s`,
                  fontSize: 18 + (i % 4) * 10,
                  color: i % 3 ? "#ffd54f" : "#ff7043",
                }}>★</span>
            ))}
            <div className="dopa-pop absolute inset-x-0 top-[18%] text-center font-black text-[#ffd54f]"
              style={{ fontSize: 54, textShadow: "0 4px 0 #b71c1c, 0 0 34px rgba(255,213,79,0.9)" }}>
              {bigWin.mul >= 30 ? "超大当たり！" : "大当たり！"}
              <span className="block text-[34px] text-white">
                {bigWin.mul.toFixed(1)}倍
              </span>
            </div>
          </div>
        )}
        {view === "slot" && (
          <>
            {seatHeader("メインスロット", "777", "#e53935")}
            {betPanel}
          <div className={`relative mt-2 overflow-hidden rounded-3xl px-3 py-2 sm:py-3 ${panel}`}>
            {!perf && winTier >= 1 && Array.from({ length: winTier >= 3 ? 40 : winTier === 2 ? 26 : 12 }, (_, i) => (
              <span key={i} aria-hidden className="dopa-star"
                style={{
                  left: `${(i * 37) % 100}%`,
                  animationDelay: `${(i % 7) * 0.11}s`,
                  fontSize: 16 + (i % 4) * 9,
                  color: "#ffd54f",
                }}>●</span>
            ))}
            <div className="flex flex-wrap items-baseline justify-center gap-x-4 tabular-nums" role="status">
              <span key={props.purseText} className={`font-black ${perf ? "text-[20px] sm:text-[23px]" : "coin-pop text-[19px] sm:text-[22px]"}`}>
                所持金 {props.purseText}枚
              </span>
              {sessionSign !== 0 && sessionNetLog > 0 && (
                <span className={`font-black ${sessionSign > 0 ? "text-[#66bb6a]" : "text-[#ef5350]"}`}>
                  今回 {sessionSign > 0 ? "+" : "-"}{fmtLog10(sessionNetLog)}枚
                </span>
              )}
              <span className={`font-black ${perf ? "text-[17px] sm:text-[20px]" : "text-[14.5px] sm:text-[17px]"}`}>
                777=600倍・★★★50倍・◆◆◆10倍・●▲■✦4倍
              </span>
              {streak >= 2 && (
                <span className="font-black text-[#ff7043]">{streak}連チャン中！</span>
              )}
            </div>
            <div className="mt-0.5 min-h-[24px] text-center sm:mt-1 sm:min-h-[30px]" role="status">
              {shownWinLog > 0 && shownNetSign > 0 ? (
                <div className={`dopa-pop font-black tabular-nums leading-tight ${
                  winTier >= 2 ? "text-[#f9a825]" : "text-[#66bb6a]"
                } ${perf ? "text-[40px]" : winTier >= 2 ? "text-[44px]" : "text-[36px]"}`}>
                  +{fmtLog10(shownWinLog)}枚
                </div>
              ) : shownWinLog > 0 && shownNetSign < 0 ? (
                <div className={`font-black tabular-nums leading-tight text-[#90a4ae] ${perf ? "text-[22px]" : "text-[20px]"}`}>
                  -{fmtLog10(shownWinLog)}枚
                </div>
              ) : null}
              <p className={`font-black tabular-nums ${perf ? "text-[17px] sm:text-[19px]" : "text-[15px] sm:text-[16.5px]"}`}>
                {flash || "そろった列だけ配当・777は積立全部も"}
              </p>
              {drops.length > 0 && (
                <p className={`font-black text-[#ba68c8] ${perf ? "text-[18px]" : "text-[16px]"}`}>
                  限定アイテム入手：{drops.join("、")}
                </p>
              )}
            </div>
            <div
              className={`mx-auto mt-1.5 grid max-w-[238px] grid-cols-3 gap-2 rounded-3xl p-2 sm:mt-2 sm:max-w-[302px] sm:p-2.5 ${
                winTier >= 2 ? "bg-[#f9a825]" : perf ? "bg-[#eceff1]" : "bg-black/45"
              } ${!perf && winTier >= 2 ? "cabinet-shake" : ""}`}
              role="img" aria-label="スロットの絵柄"
            >
              {[0, 1, 2].map((col) => (
                <ReelColumn
                  key={col}
                  symbols={SYMBOLS}
                  final={[grid[col] as number, grid[col + 3] as number, grid[col + 6] as number]}
                  spinKey={spinKey}
                  durationMs={col === 0 ? 640 : col === 1 ? 1120 : reachSpin ? 2400 : 1600}
                  perf={perf}
                  winRows={winCells.filter((i) => i % 3 === col).map((i) => Math.floor(i / 3))}
                  textClass={perf ? "text-[40px] sm:text-[48px]" : "text-[36px] sm:text-[44px]"}
                />
              ))}
            </div>
          </div>
          {/* spin controls ride the bottom edge: at phone
              height the seat header + bet panel + reels push
              回す！ below the fold, and a slot whose lever
              needs a scroll first has no pull to it */}
          <div className={`sticky bottom-2 z-10 mt-2 rounded-3xl px-3 py-1.5 sm:py-2 ${panel}`}>
            {confirmAll && isAll ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button"
                  aria-label="全ベットを確定して回す"
                  className="rounded-2xl bg-[#c62828] px-6 py-3 text-[20px] font-black text-white active:scale-[0.98]"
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
                  disabled={spinning || auto || !canBet}
                  className={`shrink-0 rounded-2xl bg-[#c62828] px-6 py-2 font-black text-white active:scale-[0.98] disabled:opacity-40 sm:px-7 sm:py-2.5 ${perf ? "text-[23px] sm:text-[26px]" : "text-[22px] sm:text-[24px]"}`}
                  onClick={() => {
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
                  } ${perf ? "text-[21px]" : "text-[18px]"}`}
                  onClick={() => {
                    if (!auto && isAll && !confirmAll) {
                      setConfirmAll(true);
                      return;
                    }
                    setConfirmAll(false);
                    toggleAuto();
                  }}>
                  {auto ? "オート停止" : "オート開始"}
                </button>
              </div>
            )}
          </div>
            <p className={`mt-2 text-center font-bold ${perf ? "text-[14px] sm:text-[16px]" : "text-[12.5px] text-white/80 sm:text-[14.5px]"}`}>
              配当表（そろった1ライン）：777=600倍 ★★★=50倍 ◆◆◆=10倍 ●▲■✦=4倍。図柄は7が4%・他は各16%。5ライン合計で、3連は約12%で出る。777は積立全部ももらえる
            </p>
          </>
        )}

        {seatedGame && (
          <>
            {seatHeader(seatedGame.name, seatedGame.symbol, seatedGame.color)}
            {betPanel}
            <div className={`mt-2 rounded-3xl px-3 py-3 ${panel}`}>
              {flash && (
                <p className={`text-center font-black tabular-nums ${perf ? "text-[21px]" : "text-[19px]"}`} role="status">
                  {flash}
                </p>
              )}
              {shownWinLog > 0 && shownNetSign !== 0 && (
                <p className={`text-center font-black tabular-nums ${shownNetSign > 0 ? "text-[#66bb6a]" : "text-[#90a4ae]"} ${perf ? "text-[26px]" : "text-[24px]"}`} role="status">
                  {shownNetSign > 0 ? "+" : "-"}{fmtLog10(shownWinLog)}枚
                  <span className="ml-3 text-white">所持金 {props.purseText}枚</span>
                </p>
              )}
              {drops.length > 0 && (
                <p className="text-center font-black text-[#ba68c8]" role="status">
                  限定アイテム入手：{drops.join("、")}
                </p>
              )}
              {sideFeeLog > 0 ? sideGame : (
                <div className="py-4 text-center">
                  <p className={`font-black ${perf ? "text-[20px]" : "text-[18px]"}`}>
                    {seatedGame.desc}。{seatedGame.pay}
                  </p>
                  <p className={`mt-1 font-bold ${perf ? "text-[17px]" : "text-[15.5px] opacity-85"}`}>
                    {["roulette","horserace","wheel","scratch","bingo","crash","blackjack"].includes(seatedGame.id)
                      ? "1000点でベットとトントン。超えた分は上乗せして精算されるよ"
                      : `${(SIDE_DIVISORS[seatedGame.id] ?? 900).toLocaleString("ja-JP")}点でベットとトントン。それを超えた分が利益になるよ`}
                  </p>
                  {confirmAll && isAll ? (
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button type="button"
                        aria-label="全ベットを確定してコインを入れる"
                        className="rounded-2xl bg-[#c62828] px-6 py-3 text-[20px] font-black text-white active:scale-[0.98]"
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
                      disabled={!canBet}
                      className={`mt-3 rounded-2xl bg-[#c62828] px-8 py-3.5 font-black text-white active:scale-[0.98] disabled:opacity-40 ${perf ? "text-[24px]" : "text-[22px]"}`}
                      onClick={startSide}>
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
