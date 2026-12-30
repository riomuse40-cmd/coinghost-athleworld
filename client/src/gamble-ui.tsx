// 遊び広場 gambling shelf — the plaza's main attraction:
// オートスロット (auto-spinning 5-line slot), 星屑パチンコ
// (auto-launched balls through the pins, 大当たり fever),
// 星屑ルーレット and 星屑競馬. The entry fee becomes 1000
// 持ち点 (chips); the fox stakes chips, can let it run on
// auto, and 精算 (cashes out) whenever — the chips left
// are the score, so 1000 breaks even against the fee and
// a jackpot run pays the plaza's max prize. All-bet is
// the fee side (whole purse) plus 全ベット of chips here.
// Coin-bought gear raises payouts a little and survives
// rebirth, like every other plaza game.
// Auto pacing (user 2026-12-19): every cabinet here runs
// its auto FAST — short spins, almost no gap between
// rounds. Only the hall's main slot is slow and heavy,
// so its wins land; these are the quick machines.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmtShort } from "./game";
import { ReelColumn } from "./reel";
import type { CardGameProps } from "./cards-ui";
import { nextAutoState } from "./rapid-input";

// Round 50 (re-entry): leaving a seat unmounts the cabinet,
// but its auto chain (interval/timeout) used to keep spinning
// in the background — up to 30 more auto rounds per abandoned
// seat, stacking with every re-entry on a weak device, and a
// chips-zero cashOut could still fire onFinish for a seat
// already forfeited. On unmount the seat is done and auto is
// off, so every pending timer settles nothing and stops.
// The setup half re-arms doneRef so a remount (StrictMode
// double-mount in dev) never starts dead.
function useSeatCleanup(
  doneRef: { current: boolean },
  stateRef: { current: { auto: boolean } },
  setAuto: (v: boolean) => void,
) {
  useEffect(() => {
    doneRef.current = false;
    // 検査75巡目: ウィンドウのフォーカスを失っても
    // （タブは見えたまま別ウィンドウへ移る等）オートが
    // 持ち点を消費し続けないよう止める。表示もそろえる
    const onBlur = () => {
      if (!stateRef.current.auto) return;
      stateRef.current.auto = false;
      setAuto(false);
    };
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("blur", onBlur);
      doneRef.current = true;
      stateRef.current.auto = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[1.25rem] text-[#102027]"
          : "bg-white/12 text-[1.125rem] text-white"
      }`}
      role="status"
    >
      {props.children}
    </div>
  );
}

function Msg(props: { perf: boolean; big?: boolean; children: ReactNode }) {
  return (
    <p
      className={`mt-2 text-center font-black tabular-nums ${
        props.big
          ? "text-[2.125rem] text-[#f9a825]"
          : props.perf ? "text-[1.25rem] text-[#102027]" : "text-[1.125rem] text-white"
      }`}
      role="status"
    >
      {props.children}
    </p>
  );
}

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] disabled:opacity-40 ${
    perf ? "bg-[#102027] text-[1.3125rem] text-white" : "bg-white/15 text-[1.1875rem] text-white"
  }`;

const chipBtn = (perf: boolean, active: boolean) =>
  `rounded-full px-4 py-2 font-black tabular-nums ${
    active
      ? "bg-[#c62828] text-white"
      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
  } ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`;

const BETS = [10, 50, 100, 250, 500] as const;

function BetPicker(props: {
  perf: boolean; bet: number | "all"; chips: number;
  onBet: (bet: number | "all") => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const apply = () => {
    const v = Number(text.replace(/[,，\s]/g, ""));
    if (!/^\d+$/.test(text.replace(/[,，\s]/g, "")) || !(v >= 1)) {
      setError("賭け点は1点以上の数字で入れてね");
      return;
    }
    if (v > props.chips) {
      setError(`持ち点を超えている（持ち点 ${props.chips}点）`);
      return;
    }
    setError("");
    props.onBet(v);
  };
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="賭け点">
      <span className={`font-black ${props.perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>賭け点</span>
      {BETS.map((b) => (
        <button
          key={b}
          type="button"
          aria-label={`${b}点賭ける`}
          aria-pressed={props.bet === b}
          className={chipBtn(props.perf, props.bet === b)}
          onClick={() => props.onBet(b)}
        >
          {b}点
        </button>
      ))}
      <button
        type="button"
        aria-label={`持ち点全部 ${props.chips}点を賭ける（全ベット）`}
        aria-pressed={props.bet === "all"}
        className={chipBtn(props.perf, props.bet === "all")}
        onClick={() => props.onBet("all")}
      >
        全ベット
      </button>
      <span className="flex w-full flex-wrap items-center justify-center gap-1.5">
        <input
          type="text" inputMode="numeric"
          aria-label="賭け点を直接入力（1点以上、持ち点まで）"
          placeholder="賭け点 例 37"
          value={text}
          onChange={(e) => { setText(e.target.value); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
          className={`h-10 w-36 rounded-full px-3.5 font-black tabular-nums outline-none ${
            props.perf
              ? "bg-[#eceff1] text-[1.0625rem] text-[#102027] ring-2 ring-[#102027]/30"
              : "bg-black/40 text-[1rem] text-white ring-1 ring-white/35 placeholder:text-white/45"
          }`}
        />
        <button type="button" aria-label="入力した賭け点を設定する"
          className={chipBtn(props.perf, false)} onClick={apply}>
          設定
        </button>
        <span className={`font-black tabular-nums ${props.perf ? "text-[1.0625rem]" : "text-[0.9375rem] text-[#ffd54f]"}`}
          role="status">
          いま {props.bet === "all" ? props.chips : Math.min(props.bet, props.chips)}点
        </span>
      </span>
      {error && (
        <span className="w-full text-center font-black text-[#ef9a9a]" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function CashOut(props: {
  perf: boolean; chips: number; onCashOut: () => void;
  // round 58: while a stake is in flight (reels turning,
  // race running, card drawing) the chips on screen are
  // already minus the stake and the payout has not
  // landed, so settling then would forfeit the pending
  // payout and the settled score would not match the
  // chips shown a moment later. The button waits.
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      aria-label={props.disabled
        ? "精算は今の勝負が終わってから"
        : `精算する（持ち点${props.chips}点が得点になる）`}
      className={`rounded-2xl bg-[#2e7d32] px-6 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
        props.perf ? "text-[1.375rem]" : "text-[1.25rem]"
      }`}
      onClick={props.onCashOut}
    >
      精算する（{props.chips.toLocaleString("ja-JP")}点）
    </button>
  );
}

// 大当たり演出: falling stars + a huge payout number.
// パフォーマンス keeps it to the big number only.
export function BigWin(props: { perf: boolean; text: string }) {
  if (props.perf)
    return <Msg perf big>{props.text}</Msg>;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#f9a825] px-3 py-4 text-center" role="status">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="dopa-star"
          style={{
            left: `${(i * 53) % 100}%`,
            animationDelay: `${(i % 6) * 0.14}s`,
            fontSize: `${(18 + (i % 4) * 8) / 16}rem`,
          }}
        >
          ★
        </span>
      ))}
      <div className="dopa-pop relative text-[2.25rem] font-black leading-tight text-[#b71c1c] tabular-nums">
        {props.text}
      </div>
    </div>
  );
}

// ---------- オートスロット ----------

const SLOT_SYMBOLS = [
  { mark: "7", color: "#e53935", pay: 50 },
  { mark: "★", color: "#f9a825", pay: 25 },
  { mark: "◆", color: "#8e24aa", pay: 12 },
  { mark: "♥", color: "#ec407a", pay: 6 },
  { mark: "●", color: "#1e88e5", pay: 4 },
  { mark: "▲", color: "#43a047", pay: 3 },
  { mark: "■", color: "#fb8c00", pay: 2 },
] as const;
const SLOT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2],
] as const;

export function AutoSlotGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [grid, setGrid] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 0, 1]);
  const [spinKey, setSpinKey] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const [spins, setSpins] = useState(0);
  const [streak, setStreak] = useState(0);
  const doneRef = useRef(false);
  const stateRef = useRef({ chips: 1000, spinning: false, auto: false });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.spinning) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `オートスロット 精算${c.toLocaleString("ja-JP")}点`);
  };

  const spin = () => {
    const s = stateRef.current;
    if (doneRef.current || s.spinning) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.spinning = true;
    setSpinning(true);
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    setSpins((n) => n + 1);
    // symbols equally likely whatever they pay, except
    // 7 slightly rarer (weight 8 against 10)
    const pick = () => {
      let roll = Math.random() * (8 + 10 * (SLOT_SYMBOLS.length - 1));
      for (let i = 0; i < SLOT_SYMBOLS.length; i++) {
        roll -= i === 0 ? 8 : 10;
        if (roll <= 0) return i;
      }
      return SLOT_SYMBOLS.length - 1;
    };
    const final = Array.from({ length: 9 }, pick);
    // reels travel downward and settle left to right
    setGrid(final);
    setSpinKey((k) => k + 1);
    let ticks = 0;
    const iv = window.setInterval(() => {
      ticks += 1;
      if (ticks < 14) return;
      window.clearInterval(iv);
      setGrid(final);
      let payout = 0;
      let bestLine = "";
      for (const line of SLOT_LINES) {
        const [a, b, c] = line.map((i) => final[i] as number) as [number, number, number];
        if (a === b && b === c) {
          const sym = SLOT_SYMBOLS[a] as typeof SLOT_SYMBOLS[number];
          payout += stake * sym.pay;
          bestLine = `${sym.mark}${sym.mark}${sym.mark}`;
        }
      }
      // middle line consolation: any 7 or ★ pays a little
      const mid = [final[3], final[4], final[5]] as number[];
      if (payout === 0 && mid.includes(0)) { payout = stake * 3; bestLine = "7が中段に"; }
      else if (payout === 0 && mid.includes(1)) { payout = stake; bestLine = "★が中段に"; }
      payout = Math.round(payout * (1 + power * 0.09));
      s.chips += payout;
      s.spinning = false;
      setChips(s.chips);
      setSpinning(false);
      if (payout >= stake * 10) {
        setBig(true);
        setStreak((n) => n + 1);
        setFlash(`大当たり！ ${bestLine} +${payout.toLocaleString("ja-JP")}点`);
      } else if (payout > 0) {
        setStreak((n) => n + 1);
        setFlash(`${bestLine} +${payout.toLocaleString("ja-JP")}点`);
      } else {
        setStreak(0);
        const sevens = final.filter((v) => v === 0).length;
        const stars = final.filter((v) => v === 1).length;
        setFlash(sevens >= 2 ? "リーチ！ 7があと1つだった…"
          : stars >= 3 ? "リーチ！ ★があと少し…"
          : "はずれ…");
      }
      if (s.chips <= 0) {
        window.setTimeout(cashOut, 900);
      } else if (s.auto && !doneRef.current) {
        window.setTimeout(() => { if (s.auto && !doneRef.current) spinRef.current(); }, 70);
      }
    }, 32);
  };
  const spinRef = useRef(spin);
  spinRef.current = spin;

  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) spinRef.current();
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>オートスロット</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span>{spins}回転</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-3 grid max-w-[380px] grid-cols-3 gap-2 rounded-3xl p-3 ${
          big ? "bg-[#f9a825]" : perf ? "bg-[#eceff1]" : "bg-black/35"
        }`}
        role="img"
        aria-label="スロットの絵柄"
      >
        {[0, 1, 2].map((col) => (
          <ReelColumn
            key={col}
            symbols={SLOT_SYMBOLS}
            final={[grid[col] as number, grid[col + 3] as number, grid[col + 6] as number]}
            spinKey={spinKey}
            durationMs={280 + col * 80}
            perf={perf}
            textClass={perf ? "text-[3.25rem]" : "text-[3rem]"}
          />
        ))}
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>
          {flash || "5ラインでそろうと配当。777は50倍、★は25倍。絵柄はほぼ同じ確率（7だけ少し出にくい）"}
          {streak >= 2 ? `（${streak}連チャン中！）` : ""}
        </Msg>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="スロットを回す"
          disabled={spinning || auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={spin}
        >
          回す！
        </button>
        <button
          type="button"
          aria-label={auto ? "オート回転を止める" : "オートで自動回転を始める"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} disabled={spinning} />
      </div>
      <Msg perf={perf}>持ち点1000点で参加費とトントン。増やして精算しよう</Msg>
    </div>
  );
}

// ---------- 星屑パチンコ ----------

interface PBall { x: number; y: number; vx: number; vy: number }
interface PPop { x: number; y: number; text: string; until: number }

export function PachinkoGame({ perf, power, fee, onFinish }: CardGameProps) {
  const W = 720;
  const H = 460;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ balls: 150 + power * 14, score: 0, fever: false });
  const [auto, setAuto] = useState(true);
  const [strength, setStrength] = useState(1); // 0弱 1中 2強
  const doneRef = useRef(false);
  const stateRef = useRef({
    balls: 150 + power * 14, score: 0, inFlight: [] as PBall[],
    pops: [] as PPop[], feverUntil: 0, auto: true, strength: 1,
    launched: 0, jackpots: 0,
  });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = stateRef.current;
    onFinish(s.score, Math.min(1, s.score / 6000),
      `パチンコ ${s.score.toLocaleString("ja-JP")}点（大当たり${s.jackpots}回）`);
  };
  const cashOutRef = useRef(cashOut);
  cashOutRef.current = cashOut;

  useEffect(() => {
    const s = stateRef.current;
    const pins: { x: number; y: number }[] = [];
    for (let row = 0; row < 9; row++)
      for (let col = 0; col < 13; col++)
        pins.push({
          x: 70 + col * 49 + (row % 2 ? 24 : 0),
          y: 92 + row * 36,
        });
    let raf = 0;
    let last = performance.now();
    let lastLaunch = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const fever = now < s.feverUntil;
      if (s.auto && s.balls > 0 && now - lastLaunch > 65) {
        lastLaunch = now;
        s.balls -= 1;
        s.launched += 1;
        const baseVx = [250, 305, 360][s.strength] as number;
        s.inFlight.push({
          x: 60, y: 40,
          vx: baseVx + (Math.random() * 2 - 1) * 55,
          vy: -40,
        });
      }
      for (const b of s.inFlight) {
        b.vy += 780 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < 18) { b.x = 18; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > W - 18) { b.x = W - 18; b.vx = -Math.abs(b.vx) * 0.7; }
        if (b.y < 18) { b.y = 18; b.vy = Math.abs(b.vy) * 0.6; }
        for (const pin of pins) {
          const dx = b.x - pin.x;
          const dy = b.y - pin.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 15 * 15 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            b.x = pin.x + (dx / d) * 15;
            b.y = pin.y + (dy / d) * 15;
            const dot = (b.vx * dx + b.vy * dy) / d;
            b.vx = (b.vx - 2 * dot * (dx / d)) * 0.72 + (Math.random() * 2 - 1) * 30;
            b.vy = (b.vy - 2 * dot * (dy / d)) * 0.55;
            break;
          }
        }
      }
      const survivors: PBall[] = [];
      for (const b of s.inFlight) {
        if (b.y < H - 26) { survivors.push(b); continue; }
        // pockets along the bottom: center is the 入賞口
        // Balls never come back (except one per center
        // pocket during fever): the old +5/+3 return made
        // the tray grow forever, so an idle auto-launch
        // never ended and scored 100k+ (114x in the hall).
        // A session is the tray you brought: ~21 seconds,
        // average score ~4400 at mid strength (simulated
        // 2026-12-20; weak ~3900, strong ~4800 — the old
        // 175/435 strengths spread 3400-5800, so strong
        // was simply always correct). Fever is the jump.
        const centerHalf = fever ? 74 : 46;
        if (Math.abs(b.x - W / 2) < centerHalf) {
          const gain = fever ? 100 : 40;
          s.score += gain;
          if (fever) s.balls += 1;
          s.pops.push({ x: b.x, y: H - 70, text: `+${gain}`, until: now + 900 });
          if (!fever && Math.random() < 0.20 + power * 0.015) {
            s.feverUntil = now + 15000;
            s.jackpots += 1;
            s.score += 250;
            s.pops.push({ x: W / 2, y: 150, text: "大当たり！ +250", until: now + 1600 });
          }
        } else if (
          Math.abs(b.x - 130) < 42 || Math.abs(b.x - (W - 130)) < 42
        ) {
          const gain = fever ? 60 : 20;
          s.score += gain;
          s.pops.push({ x: b.x, y: H - 70, text: `+${gain}`, until: now + 900 });
        }
      }
      s.inFlight = survivors;
      s.pops = s.pops.filter((p) => p.until > now);
      if (s.balls <= 0 && s.inFlight.length === 0 && !doneRef.current) {
        cashOutRef.current();
        return;
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = fever ? "#4a148c" : perf ? "#ffffff" : "#1a237e";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = perf && !fever ? "#90a4ae" : "#ffd54f";
        for (const pin of pins) {
          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        // pockets
        const pocket = (cx: number, half: number, label: string, color: string) => {
          ctx.fillStyle = color;
          ctx.fillRect(cx - half, H - 30, half * 2, 30);
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 19px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(label, cx, H - 9);
        };
        pocket(130, 42, "入賞", "#2e7d32");
        pocket(W - 130, 42, "入賞", "#2e7d32");
        pocket(W / 2, fever ? 74 : 46, fever ? "大当たり中！" : "真ん中", "#c62828");
        ctx.fillStyle = perf && !fever ? "#e65100" : "#ffffff";
        for (const b of s.inFlight) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = "900 30px sans-serif";
        ctx.textAlign = "center";
        for (const p of s.pops) {
          ctx.fillStyle = "#ffd54f";
          ctx.fillText(p.text, p.x, p.y);
        }
        if (fever) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 34px sans-serif";
          ctx.fillText(
            `大当たり！ 残り${Math.ceil((s.feverUntil - now) / 1000)}秒`,
            W / 2, 52);
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ balls: s.balls, score: s.score, fever });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
  };
  const setPower = (v: number) => {
    setStrength(v);
    stateRef.current.strength = v;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>パチンコ{hud.fever ? " 大当たり中！" : ""}</span>
        <span>持ち玉 {hud.balls}発</span>
        <span>得点 {hud.score.toLocaleString("ja-JP")}</span>
        <span>精算目安 ×{(hud.score / 4950).toFixed(2)}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full rounded-2xl"
        role="img"
        aria-label="パチンコ台。玉が釘の間を落ちて入賞口を目指す"
      />
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-label={auto ? "オート発射を止める" : "オート発射を始める"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート発射中（止める）" : "オート発射"}
        </button>
        {["弱", "中", "強"].map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={`発射の強さ ${label}`}
            aria-pressed={strength === i}
            className={chipBtn(perf, strength === i)}
            onClick={() => setPower(i)}
          >
            強さ{label}
          </button>
        ))}
        <button
          type="button"
          aria-label={`精算する（得点${hud.score}点で終了）`}
          className={`rounded-2xl bg-[#2e7d32] px-6 py-3 font-black text-white active:scale-[0.98] ${
            perf ? "text-[1.375rem]" : "text-[1.25rem]"
          }`}
          onClick={cashOut}
        >
          精算する
        </button>
      </div>
      <Msg perf={perf}>真ん中の入賞口で大当たり抽選。当たると15秒間ぜんぶ高配当</Msg>
    </div>
  );
}

// ---------- 星屑ルーレット ----------

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);
type RouletteBet = "red" | "black" | "even" | "odd" | "low" | "high" | "number";
// pays return a little under the stake in expectation:
// a half pays 1.9x (95%), a number 34x (34/36 = 94%).
// The old 2.2x/40x returned 110%/111% a spin, so a long
// or all-in session grew without bound (2026-12-22
// measurement, sim/gamble-patrol-sim.ts).
const ROULETTE_BETS: { id: RouletteBet; name: string; pay: number }[] = [
  { id: "red", name: "赤", pay: 1.9 },
  { id: "black", name: "黒", pay: 1.9 },
  { id: "even", name: "偶数", pay: 1.9 },
  { id: "odd", name: "奇数", pay: 1.9 },
  { id: "low", name: "1〜18", pay: 1.9 },
  { id: "high", name: "19〜36", pay: 1.9 },
  { id: "number", name: "数字指定", pay: 34 },
];

export function RouletteGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [kind, setKind] = useState<RouletteBet>("red");
  const [number, setNumber] = useState(7);
  const [shown, setShown] = useState(-1);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const doneRef = useRef(false);
  const stateRef = useRef({ chips: 1000, spinning: false, auto: false, autoLeft: 0 });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.spinning) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `ルーレット 精算${c.toLocaleString("ja-JP")}点`);
  };

  const spin = () => {
    const s = stateRef.current;
    if (doneRef.current || s.spinning) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.spinning = true;
    setSpinning(true);
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    // 1..36 only — there is NO zero pocket on this wheel
    // (user report: bet 1-18 and a 0 came up). Every
    // even-money bet is exactly half the wheel, and the
    // number picker below is clamped to the same 1..36.
    const result = 1 + Math.floor(Math.random() * 36);
    let ticks = 0;
    const iv = window.setInterval(() => {
      ticks += 1;
      setShown(ticks < 11 ? 1 + Math.floor(Math.random() * 36) : result);
      if (ticks < 11) return;
      window.clearInterval(iv);
      const def = ROULETTE_BETS.find((b) => b.id === kind) as typeof ROULETTE_BETS[number];
      const won =
        kind === "red" ? RED_NUMBERS.has(result)
        : kind === "black" ? !RED_NUMBERS.has(result)
        : kind === "even" ? result % 2 === 0
        : kind === "odd" ? result % 2 === 1
        : kind === "low" ? result >= 1 && result <= 18
        : kind === "high" ? result >= 19
        : result === number;
      const payout = won
        ? Math.round(stake * def.pay * (1 + power * 0.07)) : 0;
      s.chips += payout;
      s.spinning = false;
      setChips(s.chips);
      setSpinning(false);
      if (payout >= stake * 10) {
        setBig(true);
        setFlash(`大当たり！ ${result}番 +${payout.toLocaleString("ja-JP")}点`);
      } else if (won) {
        setFlash(`${result}番 当たり！ +${payout.toLocaleString("ja-JP")}点`);
      } else {
        setFlash(`${result}番 はずれ…`);
      }
      if (s.chips <= 0) window.setTimeout(cashOut, 900);
      else if (s.auto && !doneRef.current && s.autoLeft > 1) {
        s.autoLeft -= 1;
        window.setTimeout(() => { if (s.auto && !doneRef.current) spinRef.current(); }, 450);
      } else if (s.auto) {
        // auto runs in bursts of 30: at a 0.5s cycle the
        // old endless auto compounded chips ~2x a minute
        // unattended (measured 2026-12-20), dwarfing the
        // main slot. The result still sits a beat (450ms)
        // before the next spin — presentation is not cut.
        s.auto = false;
        setAuto(false);
        setFlash((f) => `${f}（オート30回終わり。精算するか、もう一度オートを押そう）`);
      }
    }, 38);
  };
  const spinRef = useRef(spin);
  spinRef.current = spin;

  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) { stateRef.current.autoLeft = 30; spinRef.current(); }
  };
  const shownColor = RED_NUMBERS.has(shown) ? "#c62828" : "#263238";
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ルーレット</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-3 flex justify-center">
        <div
          className="flex h-44 w-44 items-center justify-center rounded-full font-black text-white tabular-nums"
          style={{
            background: shown < 0 ? (perf ? "#90a4ae" : "#37474f") : shownColor,
            fontSize: "4.75rem",
            border: "10px solid #f9a825",
          }}
          role="img"
          aria-label={shown < 0 ? "ルーレット盤" : `出た数字は${shown}`}
        >
          {shown < 0 ? "?" : shown}
        </div>
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>{flash || "賭け方を選んで回そう。数字指定は34倍、赤黒は1.9倍"}</Msg>
      )}
      <div className="mt-2 flex flex-wrap justify-center gap-2" role="group" aria-label="賭け方">
        {ROULETTE_BETS.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-label={`${b.name}に賭ける（${b.pay}倍）`}
            aria-pressed={kind === b.id}
            className={chipBtn(perf, kind === b.id)}
            onClick={() => setKind(b.id)}
          >
            {b.name} {b.pay}倍
          </button>
        ))}
      </div>
      {kind === "number" && (
        <div className="mt-2 flex items-center justify-center gap-3">
          <button type="button" aria-label="数字を1減らす" className={btnCls(perf)}
            onClick={() => setNumber((n) => ((n + 34) % 36) + 1)}>−</button>
          <span className={`font-black tabular-nums ${perf ? "text-[2.125rem]" : "text-[1.875rem]"}`}>
            {number}番
          </span>
          <button type="button" aria-label="数字を1増やす" className={btnCls(perf)}
            onClick={() => setNumber((n) => (n % 36) + 1)}>＋</button>
        </div>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="ルーレットを回す"
          disabled={spinning || auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={spin}
        >
          回す！
        </button>
        <button
          type="button"
          aria-label={auto ? "オート回転を止める" : "オートで自動回転を始める"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} disabled={spinning} />
      </div>
      <Msg perf={perf}>数字は1〜36だけ。0はないから、赤黒・大小・偶数奇数は全部ちょうど半分</Msg>
    </div>
  );
}

// ---------- 星屑競馬 ----------

const RACERS = [
  { name: "きつね", color: "#e65100", weight: 30 },
  { name: "うさぎ", color: "#90a4ae", weight: 24 },
  { name: "たぬき", color: "#f9a825", weight: 19 },
  { name: "りす", color: "#5e35b1", weight: 13 },
  { name: "しか", color: "#00897b", weight: 9 },
  { name: "うま", color: "#263238", weight: 5 },
] as const;
const RACE_TOTAL = RACERS.reduce((a, r) => a + r.weight, 0);
// odds carry a small house margin: every fox returns
// about 95% of the stake in expectation (2026-12-22
// measurement; the old 1.08 factor paid out more than
// was staked on every pick)
const raceOdds = (i: number) =>
  Math.round((0.95 / ((RACERS[i] as typeof RACERS[number]).weight / RACE_TOTAL)) * 10) / 10;

export function HorseRaceGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [pick, setPick] = useState(0);
  const [progress, setProgress] = useState<number[]>(RACERS.map(() => 0));
  const [racing, setRacing] = useState(false);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const doneRef = useRef(false);
  const stateRef = useRef({ chips: 1000, racing: false, auto: false, autoLeft: 0 });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.racing) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `競馬 精算${c.toLocaleString("ja-JP")}点`);
  };

  const race = () => {
    const s = stateRef.current;
    if (doneRef.current || s.racing) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.racing = true;
    setRacing(true);
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    // winner by strength weights; finish times follow it
    let roll = Math.random() * RACE_TOTAL;
    let winner = 0;
    for (let i = 0; i < RACERS.length; i++) {
      roll -= (RACERS[i] as typeof RACERS[number]).weight;
      if (roll <= 0) { winner = i; break; }
    }
    const finishAt = RACERS.map((_, i) =>
      i === winner ? 3.1 + Math.random() * 0.35
        : 3.45 + Math.random() * 1.0);
    const start = performance.now();
    const iv = window.setInterval(() => {
      const t = (performance.now() - start) / 1000;
      setProgress(finishAt.map((f, i) => {
        const base = Math.min(1, t / f);
        const wobble = base < 1
          ? Math.sin(t * 3 + i * 1.7) * 0.012 * (1 - base) : 0;
        return Math.max(0, Math.min(1, base + wobble));
      }));
      if (t < Math.max(...finishAt)) return;
      window.clearInterval(iv);
      const won = winner === pick;
      const payout = won
        ? Math.round(stake * raceOdds(pick) * (1 + power * 0.07)) : 0;
      s.chips += payout;
      s.racing = false;
      setChips(s.chips);
      setRacing(false);
      const winnerName = (RACERS[winner] as typeof RACERS[number]).name;
      if (won && payout >= stake * 8) {
        setBig(true);
        setFlash(`大穴的中！ ${winnerName} +${payout.toLocaleString("ja-JP")}点`);
      } else if (won) {
        setFlash(`的中！ ${winnerName} +${payout.toLocaleString("ja-JP")}点`);
      } else {
        setFlash(`勝ったのは${winnerName}。はずれ…`);
      }
      if (s.chips <= 0) window.setTimeout(cashOut, 900);
      else if (s.auto && !doneRef.current && s.autoLeft > 1) {
        s.autoLeft -= 1;
        window.setTimeout(() => { if (s.auto && !doneRef.current) raceRef.current(); }, 120);
      } else if (s.auto) {
        s.auto = false;
        setAuto(false);
        setFlash((f) => `${f}（オート30回終わり。精算するか、もう一度オートを押そう）`);
      }
    }, 60);
  };
  const raceRef = useRef(race);
  raceRef.current = race;

  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) { stateRef.current.autoLeft = 30; raceRef.current(); }
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>星屑競馬</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-3 grid gap-2" role="group" aria-label="出走する動物と配当">
        {RACERS.map((r, i) => (
          <button
            key={r.name}
            type="button"
            aria-label={`${r.name}に賭ける（配当${raceOdds(i)}倍）`}
            aria-pressed={pick === i}
            className={`rounded-2xl p-2 text-left ${
              pick === i
                ? "bg-[#f9a825] text-[#263238]"
                : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10 text-white"
            }`}
            onClick={() => setPick(i)}
          >
            <span className={`flex items-baseline justify-between font-black ${perf ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
              <span>{i + 1}. {r.name}{pick === i ? "（賭け中）" : ""}</span>
              <span className="tabular-nums">{raceOdds(i)}倍</span>
            </span>
            <span className={`relative mt-1 block h-6 overflow-hidden rounded-full ${perf ? "bg-white" : "bg-black/30"}`}>
              <span
                className="absolute top-0 flex h-6 w-16 items-center justify-center rounded-full text-[0.9375rem] font-black text-white"
                style={{
                  left: `calc(${(progress[i] as number) * 100}% - ${(progress[i] as number) * 64}px)`,
                  background: r.color,
                }}
              >
                {r.name}
              </span>
            </span>
          </button>
        ))}
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>{flash || `勝つ動物を選んで賭けよう。大穴は${raceOdds(5)}倍`}</Msg>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="レースを始める"
          disabled={racing || auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={race}
        >
          レース開始！
        </button>
        <button
          type="button"
          aria-label={auto ? "オートレースを止める" : "オートでレースを繰り返す"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} disabled={racing} />
      </div>
    </div>
  );
}

// ---------- 星屑ラッキーホイール ----------

// EV 11.5/12 = ~0.96x a spin (2026-12-22 measurement:
// the 2x segment became 0.5x so the wheel returns a
// little under the stake, like the main slot; the 7x
// headline segment and the paying half are unchanged).
const WHEEL_SEGMENTS = [0, 0, 1, 0, 1, 0, 0.5, 0, 1, 0, 1, 7] as const;
const WHEEL_COLORS = [
  "#37474f", "#43a047", "#1e88e5", "#37474f", "#8e24aa", "#43a047",
  "#fb8c00", "#37474f", "#1e88e5", "#e53935", "#43a047", "#f9a825",
] as const;

export function WheelGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const doneRef = useRef(false);
  const stateRef = useRef({ chips: 1000, spinning: false, auto: false, autoLeft: 0, angle: 0 });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.spinning) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `ラッキーホイール 精算${c.toLocaleString("ja-JP")}点`);
  };
  const spin = () => {
    const s = stateRef.current;
    if (doneRef.current || s.spinning) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.spinning = true;
    setSpinning(true);
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    // gear turns some 0 segments into paying ones
    const segments = WHEEL_SEGMENTS.map((v, i) =>
      v === 0 && power >= 3 && i === 3 ? 2
      : v === 0 && power >= 7 && i === 7 ? 5
      : v === 0 && power >= 10 && i === 0 ? 10
      : v);
    const idx = Math.floor(Math.random() * segments.length);
    const segAngle = 360 / segments.length;
    const target = s.angle + 360 * 5 +
      ((360 - idx * segAngle - segAngle / 2 - (s.angle % 360)) + 360) % 360;
    s.angle = target;
    setAngle(target);
    window.setTimeout(() => {
      const mul = segments[idx] as number;
      const payout = Math.round(stake * mul * (1 + power * 0.07));
      s.chips += payout;
      s.spinning = false;
      setChips(s.chips);
      setSpinning(false);
      if (mul >= 7) {
        setBig(true);
        setFlash(`大当たり！ ${mul}倍 +${payout.toLocaleString("ja-JP")}点`);
      } else if (payout > 0) {
        setFlash(`${mul}倍 +${payout.toLocaleString("ja-JP")}点`);
      } else {
        setFlash("0倍… はずれ");
      }
      if (s.chips <= 0) window.setTimeout(cashOut, 900);
      else if (s.auto && !doneRef.current && s.autoLeft > 1) {
        s.autoLeft -= 1;
        window.setTimeout(() => { if (s.auto && !doneRef.current) spinRef.current(); }, 80);
      } else if (s.auto) {
        s.auto = false;
        setAuto(false);
        setFlash((f) => `${f}（オート30回終わり。精算するか、もう一度オートを押そう）`);
      }
    }, perf ? 450 : 1150);
  };
  const spinRef = useRef(spin);
  spinRef.current = spin;
  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) { stateRef.current.autoLeft = 30; spinRef.current(); }
  };
  const segAngle = 360 / WHEEL_SEGMENTS.length;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ラッキーホイール</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="relative mx-auto mt-3 h-72 w-72">
        <div
          aria-hidden
          className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2 text-[2.125rem] font-black text-[#c62828]"
        >
          ▼
        </div>
        <div
          className="h-full w-full rounded-full border-8 border-[#f9a825]"
          role="img"
          aria-label="ラッキーホイールの円盤"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: spinning
              ? `transform ${perf ? 0.45 : 1.15}s cubic-bezier(0.12, 0.8, 0.08, 1)`
              : "none",
            background: `conic-gradient(${WHEEL_SEGMENTS.map((_, i) =>
              `${WHEEL_COLORS[i]} ${i * segAngle}deg ${(i + 1) * segAngle}deg`).join(", ")})`,
          }}
        >
          {WHEEL_SEGMENTS.map((v, i) => (
            <span
              key={i}
              aria-hidden
              className="absolute left-1/2 top-1/2 font-black text-white tabular-nums"
              style={{
                fontSize: v >= 10 ? "1.625rem" : "1.3125rem",
                transform: `translate(-50%, -50%) rotate(${i * segAngle + segAngle / 2}deg) translateY(-104px)`,
              }}
            >
              {v}倍
            </span>
          ))}
        </div>
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>{flash || "上の▼に止まったマスが配当。7倍を狙え"}</Msg>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="ホイールを回す"
          disabled={spinning || auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={spin}
        >
          回す！
        </button>
        <button
          type="button"
          aria-label={auto ? "オート回転を止める" : "オートで自動回転を始める"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} disabled={spinning} />
      </div>
    </div>
  );
}

// ---------- 星屑コイン落とし ----------
// Gold coins are rare and heavy (450 points at about
// 3.5%): at the old 220 points / 7% a session's return
// barely varied (sd 0.07 of the bet), so a hundred
// sessions at a sustainable bet essentially never ended
// in profit. The heavier gold coin keeps the same mean
// score with real swing (measured 2026-12-22,
// sim/gamble-late-session-sim: return 97.7%, 100-session
// profit share 3.0% at a 1% bet).

interface PCoin { x: number; y: number; vx: number; vy: number; gold: boolean }

export function PusherGame({ perf, power, fee, onFinish }: CardGameProps) {
  const W = 720;
  const H = 420;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ coins: 100 + power * 12, score: 0 });
  const [auto, setAuto] = useState(true);
  const [flash, setFlash] = useState("");
  const doneRef = useRef(false);
  const stateRef = useRef({
    coinsLeft: 100 + power * 12, score: 0, pile: [] as PCoin[],
    dropX: W / 2, auto: true, start: performance.now(),
  });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = stateRef.current;
    onFinish(s.score, Math.min(1, s.score / 9000),
      `コイン落とし ${s.score.toLocaleString("ja-JP")}点`);
  };
  const cashOutRef = useRef(cashOut);
  cashOutRef.current = cashOut;

  useEffect(() => {
    const s = stateRef.current;
    // starting pile on the platform
    for (let i = 0; i < 46; i++)
      s.pile.push({
        x: 120 + Math.random() * 430,
        y: H - 60 - Math.floor(i / 12) * 26 - Math.random() * 8,
        vx: 0, vy: 0, gold: Math.random() < 0.04,
      });
    let raf = 0;
    let last = performance.now();
    let lastDrop = 0;
    let lastHud = 0;
    const floorY = H - 44;
    const edgeX = W - 66; // coins past here fall off = payout
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const t = (now - s.start) / 1000;
      s.dropX = W / 2 + Math.sin(t * 1.15) * 230;
      const pusherX = 92 + (Math.sin(t * (1.5 + power * 0.05)) * 0.5 + 0.5) *
        (64 + power * 5);
      if (s.auto && s.coinsLeft > 0 && now - lastDrop > 170) {
        lastDrop = now;
        s.coinsLeft -= 1;
        s.pile.push({
          x: s.dropX, y: 36, vx: 0, vy: 40,
          gold: Math.random() < 0.035 + power * 0.003,
        });
      }
      for (const c of s.pile) {
        c.vy += 900 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.92;
        if (c.y > floorY - 15) { c.y = floorY - 15; c.vy = 0; }
        if (c.x < pusherX + 16 && c.y > floorY - 120) {
          c.x = pusherX + 16;
          c.vx = Math.max(c.vx, 60 + power * 7);
        }
        if (c.x < 30) { c.x = 30; c.vx = Math.abs(c.vx); }
      }
      // simple circle separation, two passes
      for (let pass = 0; pass < 2; pass++)
        for (let i = 0; i < s.pile.length; i++)
          for (let j = i + 1; j < s.pile.length; j++) {
            const a = s.pile[i] as PCoin;
            const b = s.pile[j] as PCoin;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < 30 * 30) {
              const d = Math.sqrt(d2);
              const push = ((30 - d) / 2) * 0.8;
              const ux = dx / d;
              const uy = dy / d;
              a.x -= ux * push; a.y -= uy * push;
              b.x += ux * push; b.y += uy * push;
              if (a.y > floorY - 15) a.y = floorY - 15;
              if (b.y > floorY - 15) b.y = floorY - 15;
            }
          }
      const fallen = s.pile.filter((c) => c.x > edgeX && c.y > floorY - 40);
      if (fallen.length > 0) {
        for (const c of fallen) {
          const gain = c.gold ? 450 : 45;
          s.score += gain;
          if (c.gold) setFlash("金のコインが落ちた！ +450点");
          else if (fallen.length >= 4)
            setFlash(`まとめて${fallen.length}枚落ちた！`);
        }
        s.pile = s.pile.filter((c) => !fallen.includes(c));
      }
      if (s.coinsLeft <= 0 && s.pile.length === 0 && !doneRef.current) {
        cashOutRef.current();
        return;
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#263238";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = perf ? "#90a4ae" : "#546e7a";
        ctx.fillRect(0, floorY, edgeX, 14);
        ctx.fillStyle = "#c62828";
        ctx.fillRect(edgeX, floorY, W - edgeX, 14);
        ctx.fillStyle = perf ? "#102027" : "#ffd54f";
        ctx.font = "900 19px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("落ちると得点", W - 8, floorY + 36);
        // pusher wall
        ctx.fillStyle = "#8e24aa";
        ctx.fillRect(pusherX - 14, floorY - 120, 16, 120);
        // drop chute
        ctx.fillStyle = perf ? "#102027" : "#ffffff";
        ctx.beginPath();
        ctx.moveTo(s.dropX - 16, 8);
        ctx.lineTo(s.dropX + 16, 8);
        ctx.lineTo(s.dropX, 34);
        ctx.closePath();
        ctx.fill();
        for (const c of s.pile) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, 15, 0, Math.PI * 2);
          ctx.fillStyle = c.gold ? "#f9a825" : "#ffe082";
          ctx.fill();
          ctx.strokeStyle = "#b28704";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#8d6e00";
          ctx.font = "900 15px sans-serif";
          ctx.fillText("★", c.x, c.y + 5);
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ coins: s.coinsLeft, score: s.score });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drop = () => {
    const s = stateRef.current;
    if (doneRef.current || s.coinsLeft <= 0) return;
    s.coinsLeft -= 1;
    s.pile.push({
      x: s.dropX, y: 36, vx: 0, vy: 40,
      gold: Math.random() < 0.035 + power * 0.003,
    });
    setHud({ coins: s.coinsLeft, score: s.score });
  };
  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>コイン落とし</span>
        <span>持ちコイン {hud.coins}枚</span>
        <span>得点 {hud.score.toLocaleString("ja-JP")}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="コイン落としの台。コインを落として山を押す"
        onPointerDown={drop}
      />
      <Msg perf={perf}>{flash || "タップでも落とせる。金のコインは450点"}</Msg>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" aria-label="コインを落とす" className={btnCls(perf)} onClick={drop}>
          コインを落とす
        </button>
        <button
          type="button"
          aria-label={auto ? "オート投入を止める" : "オート投入を始める"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート投入中（止める）" : "オート投入"}
        </button>
        <button
          type="button"
          aria-label={`精算する（得点${hud.score}点で終了）`}
          className={`rounded-2xl bg-[#2e7d32] px-6 py-3 font-black text-white active:scale-[0.98] ${
            perf ? "text-[1.375rem]" : "text-[1.25rem]"
          }`}
          onClick={cashOut}
        >
          精算する
        </button>
      </div>
    </div>
  );
}

// ---------- 星屑スクラッチ ----------

// Rebalanced 2026-12-19 (other-AI audit): the old table
// summed every symbol's payout at pay*(count-2), which
// simulated at 8.1x expected return — one cabinet made
// every other way to earn pointless. Now only the best
// symbol pays, extra copies add half each, and the
// table simulates at ~2.0x with a profit on ~84% of
// cards: still generous, in line with the other seats.
// EV ~0.96x a ticket (2026-12-22 measurement: the
// non-7 pays came down a step so a card returns a
// little under its price; the 7's 6.8x headline and
// the weights are unchanged, rarer marks still pay
// more, and a fourth or fifth of a mark still adds
// half again each).
const SCRATCH_SYMBOLS = [
  { mark: "7", color: "#e53935", pay: 6.8, weight: 1 },
  { mark: "★", color: "#f9a825", pay: 2.7, weight: 2 },
  { mark: "◆", color: "#8e24aa", pay: 1.4, weight: 3 },
  { mark: "♥", color: "#ec407a", pay: 0.78, weight: 4 },
  { mark: "●", color: "#1e88e5", pay: 0.55, weight: 5 },
  { mark: "■", color: "#fb8c00", pay: 0.42, weight: 6 },
] as const;

export function ScratchGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [card, setCard] = useState<number[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const doneRef = useRef(false);
  const stateRef = useRef({ chips: 1000, auto: false, autoLeft: 0, busy: false });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.busy) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `スクラッチ 精算${c.toLocaleString("ja-JP")}点`);
  };
  const buy = () => {
    const s = stateRef.current;
    if (doneRef.current || s.busy) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.busy = true;
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    const pick = () => {
      const total = SCRATCH_SYMBOLS.reduce(
        (a, sym, i) => a + sym.weight + (i === 0 ? power * 0.2 : 0), 0);
      let roll = Math.random() * total;
      for (let i = 0; i < SCRATCH_SYMBOLS.length; i++) {
        roll -= (SCRATCH_SYMBOLS[i] as typeof SCRATCH_SYMBOLS[number]).weight +
          (i === 0 ? power * 0.2 : 0);
        if (roll <= 0) return i;
      }
      return SCRATCH_SYMBOLS.length - 1;
    };
    const next = Array.from({ length: 9 }, pick);
    setCard(next);
    setRevealed(Array(9).fill(false));
    setFlash("削ろう！");
    // reveal one by one, then settle
    next.forEach((_, i) => {
      window.setTimeout(() => {
        setRevealed((prev) => prev.map((r, j) => (j === i ? true : r)));
        if (i < 8) return;
        const counts = new Map<number, number>();
        for (const v of next) counts.set(v, (counts.get(v) ?? 0) + 1);
        let payout = 0;
        let bestMark = "";
        for (const [symIdx, count] of counts) {
          if (count >= 3) {
            const sym = SCRATCH_SYMBOLS[symIdx] as typeof SCRATCH_SYMBOLS[number];
            const gain = stake * sym.pay * (1 + 0.5 * (count - 3));
            if (gain > payout) { payout = gain; bestMark = sym.mark; }
          }
        }
        payout = Math.round(payout * (1 + power * 0.07));
        s.chips += payout;
        s.busy = false;
        setChips(s.chips);
        if (payout >= stake * 10) {
          setBig(true);
          setFlash(`大当たり！ ${bestMark}がそろった +${payout.toLocaleString("ja-JP")}点`);
        } else if (payout > 0) {
          setFlash(`${bestMark}がそろった +${payout.toLocaleString("ja-JP")}点`);
        } else {
          setFlash("はずれ… 次のくじへ");
        }
        if (s.chips <= 0) window.setTimeout(cashOut, 900);
        else if (s.auto && !doneRef.current && s.autoLeft > 1) {
          s.autoLeft -= 1;
          window.setTimeout(() => { if (s.auto && !doneRef.current) buyRef.current(); }, 450);
        } else if (s.auto) {
          s.auto = false;
          setAuto(false);
          setFlash((f) => `${f}（オート30回終わり。精算するか、もう一度オートを押そう）`);
        }
      }, 55 * (i + 1));
    });
  };
  const buyRef = useRef(buy);
  buyRef.current = buy;
  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) { stateRef.current.autoLeft = 30; buyRef.current(); }
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>スクラッチ</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className="mx-auto mt-3 grid max-w-[360px] grid-cols-3 gap-2"
        role="img"
        aria-label="スクラッチくじの9マス"
      >
        {(card.length ? card : Array(9).fill(-1)).map((v, i) => {
          const sym = v >= 0
            ? SCRATCH_SYMBOLS[v] as typeof SCRATCH_SYMBOLS[number] : null;
          const open = revealed[i];
          return (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-2xl font-black ${
                open && sym ? "bg-white text-[3.25rem]"
                : perf ? "bg-[#90a4ae] text-[1.875rem] text-white"
                : "bg-[#546e7a] text-[1.75rem] text-white"
              }`}
              style={open && sym ? { color: sym.color } : undefined}
            >
              {open && sym ? sym.mark : "?"}
            </div>
          );
        })}
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>{flash || "同じ絵柄3つで配当（いちばん高い絵柄だけ）。7は6.8倍、4つ以上で上乗せ"}</Msg>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="スクラッチくじを買う"
          disabled={auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={buy}
        >
          くじを買う！
        </button>
        <button
          type="button"
          aria-label={auto ? "オート購入を止める" : "オートでくじを買い続ける"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} />
      </div>
    </div>
  );
}

// ---------- 星屑ビンゴ ----------

export function BingoGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState<number | "all">(50);
  const [card, setCard] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<Set<number>>(new Set());
  const [lastBall, setLastBall] = useState(0);
  const [auto, setAuto] = useState(false);
  const [flash, setFlash] = useState("");
  const [big, setBig] = useState(false);
  const doneRef = useRef(false);
  const stateRef = useRef({
    chips: 1000, auto: false, autoLeft: 0, playing: false,
    card: [] as number[], drawn: new Set<number>(),
    linesPaid: new Set<string>(), stake: 0,
  });
  useSeatCleanup(doneRef, stateRef, setAuto);

  const cashOut = () => {
    if (doneRef.current) return;
    if (stateRef.current.playing) { setFlash("今の勝負が終わってから精算しよう"); return; }
    doneRef.current = true;
    const c = stateRef.current.chips;
    onFinish(c, Math.min(1, c / 2500),
      `ビンゴ 精算${c.toLocaleString("ja-JP")}点`);
  };
  const LINES: number[][] = [
    [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
    [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22],
    [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
    [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
  ];
  const startCard = () => {
    const s = stateRef.current;
    if (doneRef.current || s.playing) return;
    const stake = bet === "all" ? s.chips : Math.min(bet, s.chips);
    if (stake <= 0) { cashOut(); return; }
    s.playing = true;
    s.stake = stake;
    setBig(false);
    s.chips -= stake;
    setChips(s.chips);
    const nums = new Set<number>();
    while (nums.size < 24) nums.add(1 + Math.floor(Math.random() * 75));
    const list = [...nums];
    s.card = Array.from({ length: 25 }, (_, i) =>
      i === 12 ? 0 : (list[i < 12 ? i : i - 1] as number));
    s.drawn = new Set([0]);
    s.linesPaid = new Set();
    setCard([...s.card]);
    setDrawn(new Set(s.drawn));
    setLastBall(0);
    setFlash("抽選開始！");
    const pool = Array.from({ length: 75 }, (_, i) => i + 1)
      .sort(() => Math.random() - 0.5);
    let ballIdx = 0;
    const iv = window.setInterval(() => {
      if (doneRef.current) { window.clearInterval(iv); return; }
      const ball = pool[ballIdx] as number;
      ballIdx += 1;
      s.drawn.add(ball);
      setDrawn(new Set(s.drawn));
      setLastBall(ball);
      let payout = 0;
      LINES.forEach((line, li) => {
        const key = String(li);
        if (s.linesPaid.has(key)) return;
        if (line.every((i) => s.drawn.has(s.card[i] as number))) {
          s.linesPaid.add(key);
          payout += s.stake * 2.0;
        }
      });
      const allMarked = s.card.every((n) => s.drawn.has(n));
      if (allMarked) payout += s.stake * 30;
      if (payout > 0) {
        payout = Math.round(payout * (1 + power * 0.07));
        s.chips += payout;
        setChips(s.chips);
        if (allMarked) {
          setBig(true);
          setFlash(`全部そろった！ 大当たり +${payout.toLocaleString("ja-JP")}点`);
        } else {
          setFlash(`ビンゴ！ +${payout.toLocaleString("ja-JP")}点`);
        }
      }
      // 38 balls a card (2026-12-22 measurement: at 40
      // balls the 2x lines returned ~1.21x the stake;
      // 38 brings a card to ~0.95x with the printed
      // 2x/30x pays untouched)
      if (allMarked || ballIdx >= 38) {
        window.clearInterval(iv);
        s.playing = false;
        if (!allMarked && s.linesPaid.size === 0)
          setFlash("そろわなかった… 次のカードへ");
        if (s.chips <= 0) window.setTimeout(cashOut, 900);
        else if (s.auto && !doneRef.current && s.autoLeft > 1) {
          s.autoLeft -= 1;
          window.setTimeout(() => { if (s.auto && !doneRef.current) startRef.current(); }, 100);
        } else if (s.auto) {
          s.auto = false;
          setAuto(false);
          setFlash((f) => `${f}（オート30回終わり。精算するか、もう一度オートを押そう）`);
        }
      }
    }, Math.max(45, 130 - power * 10));
  };
  const startRef = useRef(startCard);
  startRef.current = startCard;
  const toggleAuto = () => {
    const next = nextAutoState(stateRef.current.auto);
    setAuto(next);
    stateRef.current.auto = next;
    if (next) { stateRef.current.autoLeft = 30; startRef.current(); }
  };
  const markedLines = new Set<number>();
  LINES.forEach((line) => {
    if (line.every((i) => drawn.has(card[i] as number)))
      line.forEach((i) => markedLines.add(i));
  });
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ビンゴ</span>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        {lastBall > 0 && <span>出た数字 {lastBall}</span>}
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className="mx-auto mt-3 grid max-w-[380px] grid-cols-5 gap-1.5"
        role="img"
        aria-label="ビンゴカード"
      >
        {(card.length ? card : Array(25).fill(-1)).map((n, i) => {
          const hit = n >= 0 && drawn.has(n);
          const inLine = markedLines.has(i);
          return (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-xl font-black tabular-nums ${
                inLine ? "bg-[#f9a825] text-[#263238] text-[1.5rem]"
                : hit ? "bg-[#2e7d32] text-white text-[1.5rem]"
                : perf ? "bg-[#eceff1] text-[#102027] text-[1.5rem]"
                : "bg-white/12 text-white text-[1.375rem]"
              }`}
            >
              {n === 0 ? "★" : n > 0 ? n : "?"}
            </div>
          );
        })}
      </div>
      {big ? (
        <div className="mt-2"><BigWin perf={perf} text={flash} /></div>
      ) : (
        <Msg perf={perf}>{flash || "1列そろうごとに賭け点の2倍、全部で30倍"}</Msg>
      )}
      <BetPicker perf={perf} bet={bet} chips={chips} onBet={setBet} />
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label="ビンゴカードを買う"
          disabled={auto}
          className={`rounded-2xl bg-[#c62828] px-7 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.5rem]" : "text-[1.375rem]"
          }`}
          onClick={startCard}
        >
          カードを買う！
        </button>
        <button
          type="button"
          aria-label={auto ? "オート購入を止める" : "オートでカードを買い続ける"}
          aria-pressed={auto}
          className={`rounded-2xl px-6 py-3 font-black active:scale-[0.98] ${
            auto ? "bg-[#f9a825] text-[#263238]" : perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"
          } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
          onClick={toggleAuto}
        >
          {auto ? "オート停止" : "オート開始（速い）"}
        </button>
        <CashOut perf={perf} chips={chips} onCashOut={cashOut} />
      </div>
    </div>
  );
}
