// ギャンブルホール: a building in the gathering hall,
// separate from 遊び広場. Inside is an arcade floor: rows
// of cabinets with marquee lights, and the fox picks a
// machine, sits down, puts coins in and plays — selecting
// a cabinet never charges; the bet is taken at the seat.
// The slot is the main machine and
// it pays in real coins — the bet is a share of the purse
// (or a fixed tier, or everything), the payout lands in
// the purse as a number that visibly jumps, and eight
// incremental upgrades (payout, luck, auto speed, machine
// count, combo, jackpot pool, fever, drop luck) stack
// without a cap. The other gambling games live here too,
// settled the same way: fee in, chips out as coins.
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  GAMBLE_UPGRADES, fmtLog10, fmtShort, gambleJackpotRate, gamblePayoutMul,
  gambleUpgradeCost,
  gambleUpgradeBulk,
  gambleUpgradeMaxAffordable,
} from "./game";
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

const SYMBOLS = [
  { mark: "7", color: "#e53935", weight: 1, pay: 50 },
  { mark: "★", color: "#f9a825", weight: 2, pay: 25 },
  { mark: "◆", color: "#8e24aa", weight: 3, pay: 12 },
  { mark: "♥", color: "#ec407a", weight: 4, pay: 6 },
  { mark: "●", color: "#1e88e5", weight: 5, pay: 4 },
  { mark: "▲", color: "#43a047", weight: 6, pay: 3 },
  { mark: "■", color: "#fb8c00", weight: 7, pay: 2 },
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
  const cells: number[] = [];
  for (const line of LINES) {
    const [a, b, c] = line.map((i) => grid[i] as number) as [number, number, number];
    if (a === b && b === c) {
      const sym = SYMBOLS[a] as typeof SYMBOLS[number];
      mul += sym.pay;
      cells.push(...line);
      if (!label || sym.pay >= 12) label = `${sym.mark}${sym.mark}${sym.mark} ${sym.pay}倍`;
    }
  }
  const mid = [grid[3], grid[4], grid[5]] as number[];
  const jackpot = mid.every((v) => v === 0);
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
    desc: "赤黒・数字に賭ける", pay: "数字的中36倍" },
  { id: "horserace", name: "競馬", symbol: "馬", color: "#66bb6a",
    desc: "6頭の狐レースに賭ける", pay: "人気薄ほど高配当" },
  { id: "wheel", name: "ホイール", symbol: "✿", color: "#ab47bc",
    desc: "大きな円盤を回す", pay: "50倍マスあり" },
  { id: "pusher", name: "コイン落とし", symbol: "◉", color: "#ffb300",
    desc: "山を押して落とす", pay: "金のコイン150点" },
  { id: "scratch", name: "スクラッチ", symbol: "？", color: "#ec407a",
    desc: "9マス削ってそろえる", pay: "7がそろえば50倍" },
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
    desc: "倍率が跳ね上がる。墜落前に降りろ", pay: "100倍まで・還元率約97%" },
] as const;
type SideId = (typeof SIDE_GAMES)[number]["id"];

export function GambleHall(props: GambleHallProps) {
  const { perf } = props;
  const lv = props.gambleLv;
  const payoutMul = gamblePayoutMul(lv);
  const machines = 1 + (lv["machines"] ?? 0);
  // no floor: every speed level really does spin faster
  // (the old 0.22s floor made Lv12+ a paid no-op)
  const spinSec = 0.7 * Math.pow(0.88, lv["speed"] ?? 0);
  // the floor first: pick a cabinet, then sit at it
  const [view, setView] = useState<"floor" | "slot" | "counter" | SideId>("floor");
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [betIdx, setBetIdx] = useState(4);
  const [confirmAll, setConfirmAll] = useState(false);
  const [grid, setGrid] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 0, 1]);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [streak, setStreak] = useState(0);
  const [feverLeft, setFeverLeft] = useState(0);
  const [flash, setFlash] = useState("");
  const [winTier, setWinTier] = useState(0); // 0 none 1 small 2 big 3 huge
  const [shownWinLog, setShownWinLog] = useState(-1);
  const [shownNetSign, setShownNetSign] = useState(0);
  const [winCells, setWinCells] = useState<number[]>([]);
  const [sessionNetLog, setSessionNetLog] = useState(0);
  const [sessionSign, setSessionSign] = useState(0);
  const [drops, setDrops] = useState<string[]>([]);
  const [sideFeeLog, setSideFeeLog] = useState(-1);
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

  const pickSymbol = (): number => {
    const luck = lv["luck"] ?? 0;
    const weights = SYMBOLS.map((s, i) =>
      s.weight * (i === 0 ? 1 + luck * 0.18 : i === 1 ? 1 + luck * 0.09 : 1));
    const total = weights.reduce((a, w) => a + w, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i] as number;
      if (roll <= 0) return i;
    }
    return weights.length - 1;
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
    const poolRate = gambleJackpotRate(lv["jackpot"] ?? 0);
    let poolLog = logAdd(p.jackpotLog, curBetLog + Math.log10(poolRate));
    p.onJackpot(poolLog);

    const grids = Array.from({ length: machines }, () =>
      Array.from({ length: 9 }, pickSymbol));
    const main = grids[0] as number[];
    const reach = main[3] === 0 && main[4] === 0;
    let ticks = 0;
    const tickMs = (spinSec * 1000) / 10;
    const iv = window.setInterval(() => {
      ticks += 1;
      setGrid(main.map((v, i) => {
        const col = i % 3;
        const stopAt = reach && col === 2 ? 14 : 3 + col * 3;
        return ticks > stopAt ? v : Math.floor(Math.random() * SYMBOLS.length);
      }));
      if (reach && ticks === 7) setFlash("リーチ！ 7があと1つ…");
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
      const inFever = s.fever > 0;
      const feverMul = inFever ? 2 + (lv["fever"] ?? 0) * 0.25 : 1;
      // uncapped, as the counter promises (+8% a streak):
      // the old min(streak, 20) silently stopped paying
      const comboMul = totalMul > 0
        ? 1 + s.streak * (0.08 + (lv["combo"] ?? 0) * 0.04)
        : 1;
      const effMul = totalMul * payoutMul * feverMul * comboMul;
      let winLog = effMul > 0 ? curBetLog + Math.log10(effMul) : -1;
      if (jackpotHit && poolLog > 0) {
        winLog = logAdd(winLog, poolLog);
        poolLog = curBetLog; // reseed
        p.onJackpot(poolLog);
      }
      if (inFever) {
        s.fever -= 1;
        setFeverLeft(s.fever);
      }
      // honest tiers: a payout at or below the bet is not a
      // win, however big the gross number looks (the other-AI
      // audit flagged "+16.5万枚" at 1.00x as the top ドパ killer)
      const profit = winLog > curBetLog;
      const tier = effMul >= 50 || jackpotHit ? 3
        : effMul >= 8 ? 2 : profit ? 1 : 0;
      if (effMul >= 8 && !inFever) {
        s.fever = 5 + (lv["fever"] ?? 0) * 2;
        setFeverLeft(s.fever);
      }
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
          const t = Math.min(1, (performance.now() - t0) / (tier >= 2 ? 1100 : 650));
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
      setFlash(
        jackpotHit ? "ジャックポット！！ 積立を全部もらった！"
        : tier === 3 ? `超大当たり！ ${bestLabel}`
        : tier === 2 ? `大当たり！ ${bestLabel}${s.fever > 0 ? " フィーバー突入！" : ""}`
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
      const dropRolls = 1 + (lv["drop"] ?? 0);
      if (tier >= 1 && Math.random() < 0.5) {
        const names: string[] = [];
        for (let i = 0; i < dropRolls; i++)
          names.push(...p.onDrop("win", Math.min(1, effMul / 20)));
        if (names.length) setDrops(names.slice(0, 4));
      }
      s.spinning = false;
      setSpinning(false);
      if (s.auto) {
        window.setTimeout(() => spinRef.current(), spinSec * 60);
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
    const chipsMul = Math.max(0, score) / 1000;
    const effMul = chipsMul * payoutMul;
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
      setWinTier(effMul >= 8 ? 2 : profit ? 1 : 0);
      if (profit) fanfare(effMul >= 8 ? 2 : 1);
      setFlash(`${note} ${effMul.toFixed(2)}倍`);
    } else {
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
    light: perf, perf, power: Math.min(10, lv["payout"] ?? 0),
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
    : "bg-[#1a1033]/92 text-white ring-1 ring-[#ffd54f]/40";
  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 font-black tabular-nums active:scale-[0.97] ${
      active ? "bg-[#c62828] text-white"
      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
    } ${perf ? "text-[19px]" : "text-[16.5px]"}`;

  const cabinet = (
    name: string, symbol: string, color: string, desc: string,
    pay: string, onClick: () => void, hot = false,
  ) => (
    <button
      key={name}
      type="button"
      aria-label={`${name}の台に座る（${desc}・${pay}）`}
      className={`group relative overflow-hidden rounded-t-[2rem] rounded-b-2xl text-left active:scale-[0.985] ${
        perf
          ? "border-4 border-[#102027] bg-white text-[#102027]"
          : `bg-gradient-to-b from-[#2a1650] via-[#1a1033] to-[#0d0620] text-white ring-2 ring-white/15 ${hot ? "cabinet-hot" : ""}`
      }`}
      onClick={onClick}
    >
      {/* marquee with chasing lights */}
      <span className={`flex items-center justify-between px-3 pt-2.5 ${perf ? "" : ""}`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`inline-block h-2.5 w-2.5 rounded-full ${perf ? "" : "cabinet-light"}`}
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
      <span className={`mx-3 mt-2 flex h-24 items-center justify-center rounded-2xl ${
        perf ? "border-[3px] border-[#102027] bg-[#eceff1]"
          : "bg-[radial-gradient(circle_at_50%_35%,#263238,#050a14_75%)] ring-2 ring-black/60"
      }`}>
        <span
          aria-hidden
          className={`font-black ${perf ? "text-[54px]" : "text-[58px]"}`}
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
    </button>
  );

  const betPanel = (
    <div className={`mt-2 flex flex-wrap items-center gap-1.5 rounded-3xl px-3 py-2.5 ${panel}`}
      role="group" aria-label="ベット額（コイン投入額）">
      <span className={`font-black ${perf ? "text-[19px]" : "text-[16.5px]"}`}>コイン投入</span>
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
      <span className={`font-black tabular-nums text-[#f9a825] ${perf ? "text-[19px]" : "text-[16.5px]"}`}>
        = {canBet ? `${fmtLog10(betLog)}枚` : "足りない"}
      </span>
    </div>
  );

  const seatHeader = (name: string, symbol: string, color: string) => (
    <div className={`mt-3 overflow-hidden rounded-t-[2rem] rounded-b-3xl px-4 pb-3 pt-2.5 ${panel}`}>
      <div className="flex items-center justify-between" aria-hidden>
        {Array.from({ length: 11 }, (_, i) => (
          <span key={i}
            className={`inline-block h-2.5 w-2.5 rounded-full ${perf ? "" : "cabinet-light"}`}
            style={{
              background: perf ? "#102027" : i % 2 ? "#ffd54f" : color,
              animationDelay: `${i * 0.11}s`,
            }} />
        ))}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <span aria-hidden className={`font-black ${perf ? "text-[40px]" : "text-[44px]"}`}
          style={perf ? { color: "#102027" } : { color, textShadow: `0 0 18px ${color}` }}>
          {symbol}
        </span>
        <span className={`font-black ${perf ? "text-[26px]" : "text-[24px] text-[#ffd54f]"}`}>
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
    <div className={`absolute inset-0 z-40 overflow-y-auto pb-safe ${perf ? "bg-white" : "panel-in hall-carpet"}`}>
      {!perf && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_50%_0%,rgba(198,40,40,0.35),transparent_65%)]" />
      )}
      <div className="relative mx-auto max-w-3xl px-3 pb-10 pt-3">
        <div className="flex items-center gap-2">
          <h2 className={`shrink-0 whitespace-nowrap font-black ${perf ? "text-[26px] text-[#102027]" : "neon-sign text-[26px] text-[#ffd54f]"}`}>
            ギャンブルホール
          </h2>
          <span className={`hidden font-bold sm:block ${perf ? "text-[16px]" : "text-[14px] text-white/70"}`}>
            台を選んで座って遊ぶ、賭け専用の館
          </span>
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
            className={`shrink-0 whitespace-nowrap rounded-full bg-[#37474f] px-4 py-2 font-black text-white active:scale-[0.97] ${perf ? "text-[19px]" : "text-[16.5px]"}`}
            onClick={() => { stateRef.current.auto = false; props.onClose(); }}
          >
            店を出る
          </button>
        </div>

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
                `オート回転・${machines}台同時・配当×${payoutMul.toFixed(2)}${feverLeft > 0 ? `・フィーバー残り${feverLeft}回転` : ""}`,
                "777で50倍＋ジャックポット積立全部",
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
            <button
              type="button"
              aria-label="強化カウンターへ行く（ホール強化を買う）"
              className={`mt-3 w-full rounded-3xl px-4 py-4 text-left font-black leading-tight active:scale-[0.99] ${
                perf ? "border-4 border-[#102027] bg-[#f9a825] text-[22px] text-[#102027]"
                  : "bg-gradient-to-r from-[#6a1b9a] to-[#ad1457] text-[20px] text-white ring-2 ring-[#ffd54f]/50"
              }`}
              onClick={() => setView("counter")}
            >
              強化カウンター
              <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px] text-white/90"}`}>
                配当・大当たり率・オート速度・同時台数などを上限なしに強化（転生しても残る）
              </span>
            </button>
            {!perf && (
              <div aria-hidden className="mt-4 h-10 rounded-[50%] bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,213,79,0.22),transparent_70%)]" />
            )}
          </>
        )}

        {view === "slot" && (
          <>
            {seatHeader("メインスロット", "777", "#e53935")}
            {betPanel}
          <div className={`relative mt-2 overflow-hidden rounded-3xl px-3 py-3 ${panel}`}>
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
              <span key={props.purseText} className={`font-black ${perf ? "text-[23px]" : "coin-pop text-[22px]"}`}>
                所持金 {props.purseText}枚
              </span>
              {sessionSign !== 0 && sessionNetLog > 0 && (
                <span className={`font-black ${sessionSign > 0 ? "text-[#66bb6a]" : "text-[#ef5350]"}`}>
                  今回 {sessionSign > 0 ? "+" : "-"}{fmtLog10(sessionNetLog)}枚
                </span>
              )}
              <span className={`font-black ${perf ? "text-[20px]" : "text-[18px]"}`}>
                {machines}台同時・配当×{payoutMul.toFixed(2)}
              </span>
              {streak >= 2 && (
                <span className="font-black text-[#ff7043]">{streak}連チャン中！</span>
              )}
              {feverLeft > 0 && (
                <span className="font-black text-[#e53935]">
                  フィーバー残り{feverLeft}回転・配当×{(2 + (lv["fever"] ?? 0) * 0.25).toFixed(2)}
                </span>
              )}
            </div>
            <div
              className={`mx-auto mt-2 grid max-w-[400px] grid-cols-3 gap-2 rounded-3xl p-3 ${
                winTier >= 2 ? "bg-[#f9a825]" : perf ? "bg-[#eceff1]" : "bg-black/45"
              } ${!perf && winTier === 3 ? "dopa-pop" : ""}`}
              role="img" aria-label="スロットの絵柄"
            >
              {grid.map((v, i) => {
                const sym = SYMBOLS[v] as typeof SYMBOLS[number];
                return (
                  <div key={`${i}-${v}-${spinning ? "s" : "d"}`}
                    className={`flex aspect-square items-center justify-center rounded-2xl bg-white font-black ${perf ? "text-[56px]" : "reel-pop text-[52px] shadow-[inset_0_-6px_12px_rgba(0,0,0,0.18)]"}`}
                    style={{
                      color: sym.color,
                      ...(winCells.includes(i)
                        ? { background: "#fff8e1", boxShadow: "0 0 0 4px #f9a825, 0 0 22px rgba(249,168,37,0.9)", transform: "scale(1.07)" }
                        : {}),
                    }}>
                    {sym.mark}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 min-h-[64px] text-center" role="status">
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
              <p className={`font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
                {flash || "3つそろった列だけ配当。777は50倍＋ジャックポット積立全部"}
              </p>
              {drops.length > 0 && (
                <p className={`font-black text-[#ba68c8] ${perf ? "text-[18px]" : "text-[16px]"}`}>
                  限定アイテム入手：{drops.join("、")}
                </p>
              )}
            </div>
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
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button"
                  aria-label="スロットを回す"
                  disabled={spinning || auto || !canBet}
                  className={`rounded-2xl bg-[#c62828] px-8 py-3.5 font-black text-white active:scale-[0.98] disabled:opacity-40 ${perf ? "text-[26px]" : "text-[24px]"}`}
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
                  className={`rounded-2xl px-6 py-3.5 font-black active:scale-[0.98] disabled:opacity-40 ${
                    auto ? "bg-[#f9a825] text-[#263238]"
                    : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
                  } ${perf ? "text-[22px]" : "text-[20px]"}`}
                  onClick={() => {
                    if (!auto && isAll && !confirmAll) {
                      setConfirmAll(true);
                      return;
                    }
                    setConfirmAll(false);
                    toggleAuto();
                  }}>
                  {auto ? "オート停止" : `オート開始（${spinSec.toFixed(2)}秒/回）`}
                </button>
              </div>
            )}
            <p className={`mt-2 text-center font-bold ${perf ? "text-[16px]" : "text-[14.5px] opacity-80"}`}>
              配当表（そろった1ライン）：777=50倍 ★★★=25倍 ◆=12倍 ♥=6倍 ●=4倍 ▲=3倍 ■=2倍
            </p>
          </div>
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
                    持ち点{Math.round(1000 / payoutMul).toLocaleString("ja-JP")}点でトントン（配当×{payoutMul.toFixed(2)}込み）。増やして精算しよう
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

        {view === "counter" && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h3 className={`font-black ${perf ? "text-[24px] text-[#102027]" : "text-[22px] text-[#ffd54f]"}`}>
                強化カウンター
              </h3>
              <span className={`font-bold ${perf ? "text-[16px]" : "text-[14.5px] text-white/80"}`}>
                転生しても残る・上限なし
              </span>
              <span className="flex-1" />
              <button type="button" aria-label="フロアへ戻る"
                className={chip(false)} onClick={() => setView("floor")}>
                フロアへ戻る
              </button>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {GAMBLE_UPGRADES.map((def) => {
                const cur = lv[def.id] ?? 0;
                const cost = gambleUpgradeCost(def, cur);
                const afford = props.purseLog >= Math.log10(cost);
                return (
                  <div key={def.id} className={`rounded-3xl px-4 py-3 ${panel}`}>
                    <div className="flex items-baseline gap-2">
                      <span className={`font-black ${perf ? "text-[21px]" : "text-[19px]"}`}>{def.name}</span>
                      <span className="font-black tabular-nums text-[#f9a825]">Lv{cur}</span>
                    </div>
                    <p className={`font-bold ${perf ? "text-[16px]" : "text-[14.5px] opacity-85"}`}>{def.desc}</p>
                    <p className={`font-black tabular-nums ${perf ? "text-[18px]" : "text-[16.5px]"}`}>
                      {def.effect(cur)} → <span className="text-[#66bb6a]">{def.effect(cur + 1)}</span>
                    </p>
                    {(() => {
                      const maxBuy = gambleUpgradeMaxAffordable(
                        def, cur, props.purseLog);
                      const bulkBtn = `rounded-2xl px-3.5 py-2.5 font-black tabular-nums active:scale-[0.98] disabled:opacity-40 ${
                        perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/15 text-white"}`;
                      return (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <button type="button"
                        aria-label={`${def.name}を1レベル買う（${fmtShort(cost)}枚）`}
                        disabled={!afford}
                        className="rounded-2xl bg-[#6a1b9a] px-4 py-2.5 font-black tabular-nums text-white active:scale-[0.98] disabled:opacity-40"
                        onClick={() => props.onBuyUpgrade(def.id, 1)}>
                        買う {fmtShort(cost)}枚
                      </button>
                      {[10, 100].filter((n) => n <= maxBuy.count).map((n) => {
                        const bulk = gambleUpgradeBulk(def, cur, n);
                        const can = props.purseLog >= bulk.totalLog;
                        return (
                          <button key={n} type="button"
                            aria-label={`${def.name}を${n}レベルまとめて買う（合計${fmtLog10(bulk.totalLog)}枚）`}
                            disabled={!can}
                            className={bulkBtn}
                            onClick={() => props.onBuyUpgrade(def.id, n)}>
                            ×{n}
                          </button>
                        );
                      })}
                      <button type="button"
                        aria-label={maxBuy.count > 0
                          ? `${def.name}を買えるだけ一気に買う（+${maxBuy.count}レベル・合計${fmtLog10(maxBuy.totalLog)}枚）`
                          : `${def.name}はまだ買えない`}
                        disabled={maxBuy.count <= 0}
                        className="rounded-2xl bg-[#f9a825] px-4 py-2.5 font-black tabular-nums text-[#263238] active:scale-[0.98] disabled:opacity-40"
                        onClick={() => props.onBuyUpgrade(def.id, -1)}>
                        買えるだけ{maxBuy.count > 0
                          ? ` +${maxBuy.count}Lv（${fmtLog10(maxBuy.totalLog)}枚）`
                          : ""}
                      </button>
                    </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
