// ギャンブルホール: gambling as its own independent wing,
// separate from 遊び広場. The slot is the main machine and
// it pays in real coins — the bet is a share of the purse
// (or a fixed tier, or everything), the payout lands in
// the purse as a number that visibly jumps, and eight
// incremental upgrades (payout, luck, auto speed, machine
// count, combo, jackpot pool, fever, drop luck) stack
// without a cap. The other gambling games live here too,
// settled the same way: fee in, chips out as coins.
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  GAMBLE_UPGRADES, fmtLog10, fmtShort, gamblePayoutMul,
  gambleUpgradeCost,
} from "./game";
import { BlackjackGame } from "./cards-ui";
import { HighLowGame, PokerGame, SlotGame } from "./more-games-ui";
import { DiceGame } from "./extra-games-ui";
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
function gridMultiplier(grid: number[]): { mul: number; label: string; jackpot: boolean } {
  let mul = 0;
  let label = "";
  for (const line of LINES) {
    const [a, b, c] = line.map((i) => grid[i] as number) as [number, number, number];
    if (a === b && b === c) {
      const sym = SYMBOLS[a] as typeof SYMBOLS[number];
      mul += sym.pay;
      if (!label || sym.pay >= 12) label = `${sym.mark}${sym.mark}${sym.mark} ${sym.pay}倍`;
    }
  }
  const mid = [grid[3], grid[4], grid[5]] as number[];
  const jackpot = mid.every((v) => v === 0);
  if (mul === 0) {
    // frequent small hits so the numbers keep moving:
    // a pair on the middle line, 7s and stars anywhere
    if (mid[0] === mid[1] || mid[1] === mid[2] || mid[0] === mid[2]) {
      mul += 0.5;
      label = "中段ペア 0.5倍";
    }
    const sevens = grid.filter((v) => v === 0).length;
    const stars = grid.filter((v) => v === 1).length;
    if (sevens > 0) { mul += sevens * 0.3; if (!label) label = `7×${sevens}`; }
    if (stars >= 2) { mul += 0.3; if (!label) label = `★×${stars}`; }
  }
  return { mul, label, jackpot };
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
  { id: "pachinko", name: "パチンコ" },
  { id: "roulette", name: "ルーレット" },
  { id: "horserace", name: "競馬" },
  { id: "wheel", name: "ホイール" },
  { id: "pusher", name: "コイン落とし" },
  { id: "scratch", name: "スクラッチ" },
  { id: "bingo", name: "ビンゴ" },
  { id: "blackjack", name: "ブラックジャック" },
  { id: "poker", name: "ポーカー" },
  { id: "highlow", name: "ハイ＆ロー" },
  { id: "dice", name: "ダイス" },
  { id: "minislot", name: "ミニスロット" },
] as const;
type SideId = (typeof SIDE_GAMES)[number]["id"];

export function GambleHall(props: GambleHallProps) {
  const { perf } = props;
  const lv = props.gambleLv;
  const payoutMul = gamblePayoutMul(lv);
  const machines = 1 + (lv["machines"] ?? 0);
  const spinSec = Math.max(0.22, 0.95 * Math.pow(0.88, lv["speed"] ?? 0));
  const [tab, setTab] = useState<"slot" | SideId>("slot");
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
    setShownWinLog(-1);
    setDrops([]);
    beep(440, 0, 0.05);
    // jackpot pool grows from every bet
    const poolRate = 0.02 + (lv["jackpot"] ?? 0) * 0.015;
    let poolLog = logAdd(p.jackpotLog, curBetLog + Math.log10(poolRate));
    p.onJackpot(poolLog);

    const grids = Array.from({ length: machines }, () =>
      Array.from({ length: 9 }, pickSymbol));
    const main = grids[0] as number[];
    const reach = main[3] === 0 && main[4] === 0;
    let ticks = 0;
    const tickMs = Math.max(28, (spinSec * 1000) / 9);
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
      let bestLabel = "";
      let jackpotHit = false;
      for (const g of grids) {
        const r = gridMultiplier(g);
        totalMul += r.mul / machines;
        if (r.jackpot) jackpotHit = true;
        if (r.mul >= 12 && !bestLabel) bestLabel = r.label;
        else if (r.label && !bestLabel) bestLabel = r.label;
      }
      const inFever = s.fever > 0;
      const feverMul = inFever ? 2 + (lv["fever"] ?? 0) * 0.25 : 1;
      const comboMul = totalMul > 0
        ? 1 + Math.min(s.streak, 20) * (0.08 + (lv["combo"] ?? 0) * 0.04)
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
      const tier = effMul >= 50 || jackpotHit ? 3
        : effMul >= 8 ? 2 : effMul > 0 ? 1 : 0;
      if (effMul >= 8 && !inFever) {
        s.fever = 5 + (lv["fever"] ?? 0) * 2;
        setFeverLeft(s.fever);
      }
      if (effMul > 0) {
        s.streak += 1;
        setStreak(s.streak);
        p.onWin(winLog);
        // count the payout number up so it visibly jumps
        const from = winLog - 1.2;
        const t0 = performance.now();
        const count = () => {
          const t = Math.min(1, (performance.now() - t0) / (tier >= 2 ? 900 : 450));
          setShownWinLog(from + (winLog - from) * (1 - Math.pow(1 - t, 3)));
          if (t < 1) window.requestAnimationFrame(count);
        };
        window.requestAnimationFrame(count);
        fanfare(tier);
      } else {
        s.streak = 0;
        setStreak(0);
        beep(196, 0, 0.14);
      }
      setWinTier(tier);
      setFlash(
        jackpotHit ? "ジャックポット！！ 積立を全部もらった！"
        : tier === 3 ? `超大当たり！ ${bestLabel}`
        : tier === 2 ? `大当たり！ ${bestLabel}${s.fever > 0 ? " フィーバー突入！" : ""}`
        : tier === 1 ? `${bestLabel || "配当"} ${effMul.toFixed(2)}倍`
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
        window.setTimeout(() => spinRef.current(),
          Math.max(60, spinSec * 350));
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

  const startSide = (id: SideId) => {
    if (!canBet) { setFlash("コインが足りない。ベットを下げよう"); return; }
    if (isAll && !confirmAll) { setConfirmAll(true); return; }
    setConfirmAll(false);
    if (!props.onBet(betLog)) { setFlash("コインが足りない"); return; }
    setSideFeeLog(betLog);
    setTab(id);
    setSideKey((k) => k + 1);
    setFlash("");
  };
  const finishSide = (score: number, ratio: number, note: string) => {
    const chipsMul = Math.max(0, score) / 1000;
    const effMul = chipsMul * payoutMul;
    if (effMul > 0 && sideFeeLog > 0) {
      const winLog = sideFeeLog + Math.log10(effMul);
      props.onWin(winLog);
      setShownWinLog(winLog);
      setWinTier(effMul >= 8 ? 2 : 1);
      fanfare(effMul >= 8 ? 2 : 1);
      setFlash(`${note} 配当 +${fmtLog10(winLog)}枚（${effMul.toFixed(2)}倍）`);
    } else {
      setFlash(`${note} 配当なし…`);
      setWinTier(0);
      setShownWinLog(-1);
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
  const sideGame: ReactNode = tab === "slot" ? null
    : tab === "pachinko" ? <PachinkoGame key={sideKey} {...sideProps} />
    : tab === "roulette" ? <RouletteGame key={sideKey} {...sideProps} />
    : tab === "horserace" ? <HorseRaceGame key={sideKey} {...sideProps} />
    : tab === "wheel" ? <WheelGame key={sideKey} {...sideProps} />
    : tab === "pusher" ? <PusherGame key={sideKey} {...sideProps} />
    : tab === "scratch" ? <ScratchGame key={sideKey} {...sideProps} />
    : tab === "bingo" ? <BingoGame key={sideKey} {...sideProps} />
    : tab === "blackjack" ? <BlackjackGame key={sideKey} {...sideProps} />
    : tab === "poker" ? <PokerGame key={sideKey} {...sideProps} />
    : tab === "highlow" ? <HighLowGame key={sideKey} {...sideProps} />
    : tab === "dice" ? <DiceGame key={sideKey} {...sideProps} />
    : <SlotGame key={sideKey} {...sideProps} />;

  const panel = perf
    ? "bg-white text-[#102027]"
    : "bg-[#1a1033]/92 text-white ring-1 ring-[#ffd54f]/40";
  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 font-black tabular-nums active:scale-[0.97] ${
      active ? "bg-[#c62828] text-white"
      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
    } ${perf ? "text-[19px]" : "text-[16.5px]"}`;

  return (
    <div className={`absolute inset-0 z-40 overflow-y-auto ${perf ? "bg-white" : "bg-[#120826]"}`}>
      <div className="mx-auto max-w-3xl px-3 pb-10 pt-3">
        <div className="flex items-center gap-2">
          <h2 className={`shrink-0 whitespace-nowrap font-black ${perf ? "text-[24px] text-[#102027]" : "text-[22px] text-[#ffd54f]"}`}>
            ギャンブルホール
          </h2>
          <span className={`hidden font-bold sm:block ${perf ? "text-[16px]" : "text-[14px] text-white/70"}`}>
            遊び広場とは別の、賭け専用の館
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
            aria-label="ギャンブルホールを出る"
            className={`shrink-0 whitespace-nowrap rounded-full bg-[#37474f] px-4 py-2 font-black text-white active:scale-[0.97] ${perf ? "text-[19px]" : "text-[16.5px]"}`}
            onClick={() => { stateRef.current.auto = false; props.onClose(); }}
          >
            出る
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

        <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="ギャンブルの種類">
          <button
            type="button" role="tab" aria-selected={tab === "slot"}
            aria-label="メインスロット（オート・強化対応）"
            className={chip(tab === "slot")}
            onClick={() => setTab("slot")}
          >
            ★メインスロット
          </button>
          {SIDE_GAMES.map((g) => (
            <button
              key={g.id} type="button" role="tab" aria-selected={tab === g.id}
              aria-label={`${g.name}で賭ける（ベット額が参加費になる）`}
              className={chip(tab === g.id)}
              onClick={() => startSide(g.id)}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className={`mt-2 flex flex-wrap items-center gap-1.5 rounded-3xl px-3 py-2.5 ${panel}`}
          role="group" aria-label="ベット額">
          <span className={`font-black ${perf ? "text-[19px]" : "text-[16.5px]"}`}>ベット</span>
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

        {tab === "slot" ? (
          <div className={`relative mt-2 overflow-hidden rounded-3xl px-3 py-3 ${panel}`}>
            {!perf && winTier >= 2 && Array.from({ length: 26 }, (_, i) => (
              <span key={i} aria-hidden className="dopa-star"
                style={{
                  left: `${(i * 37) % 100}%`,
                  animationDelay: `${(i % 7) * 0.11}s`,
                  fontSize: 16 + (i % 4) * 9,
                  color: "#ffd54f",
                }}>●</span>
            ))}
            <div className="flex flex-wrap items-baseline justify-center gap-x-4 tabular-nums" role="status">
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
                  <div key={i}
                    className={`flex aspect-square items-center justify-center rounded-2xl bg-white font-black ${perf ? "text-[56px]" : "text-[52px]"}`}
                    style={{ color: sym.color }}>
                    {sym.mark}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 min-h-[64px] text-center" role="status">
              {shownWinLog > 0 ? (
                <div className={`dopa-pop font-black tabular-nums leading-tight ${
                  winTier >= 2 ? "text-[#f9a825]" : "text-[#66bb6a]"
                } ${perf ? "text-[40px]" : winTier >= 2 ? "text-[44px]" : "text-[36px]"}`}>
                  +{fmtLog10(shownWinLog)}枚
                </div>
              ) : null}
              <p className={`font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
                {flash || "777は50倍＋ジャックポット。ペアや7でも配当が出る"}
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
              配当表（1ライン）：777=50倍 ★★★=25倍 ◆=12倍 ♥=6倍 ●=4倍 ▲=3倍 ■=2倍／中段ペア0.5倍・7は1つ0.3倍
            </p>
          </div>
        ) : (
          <div className={`mt-2 rounded-3xl px-3 py-3 ${panel}`}>
            {flash && (
              <p className={`text-center font-black tabular-nums ${perf ? "text-[21px]" : "text-[19px]"}`} role="status">
                {flash}
              </p>
            )}
            {drops.length > 0 && (
              <p className="text-center font-black text-[#ba68c8]" role="status">
                限定アイテム入手：{drops.join("、")}
              </p>
            )}
            {sideFeeLog > 0 ? sideGame : (
              <p className={`py-6 text-center font-black ${perf ? "text-[20px]" : "text-[18px]"}`}>
                上のタブを押すとベット額で参加できる。精算した持ち点がそのまま配当になる
              </p>
            )}
          </div>
        )}

        <h3 className={`mt-4 font-black ${perf ? "text-[23px] text-[#102027]" : "text-[21px] text-[#ffd54f]"}`}>
          ホール強化（転生しても残る・上限なし）
        </h3>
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
                <div className="mt-1.5 flex gap-2">
                  <button type="button"
                    aria-label={`${def.name}を1レベル買う（${fmtShort(cost)}枚）`}
                    disabled={!afford}
                    className="rounded-2xl bg-[#6a1b9a] px-4 py-2.5 font-black tabular-nums text-white active:scale-[0.98] disabled:opacity-40"
                    onClick={() => props.onBuyUpgrade(def.id, 1)}>
                    買う {fmtShort(cost)}枚
                  </button>
                  <button type="button"
                    aria-label={`${def.name}を10レベルまとめて買う`}
                    disabled={!afford}
                    className={`rounded-2xl px-4 py-2.5 font-black active:scale-[0.98] disabled:opacity-40 ${
                      perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/15 text-white"}`}
                    onClick={() => props.onBuyUpgrade(def.id, 10)}>
                    ×10
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
