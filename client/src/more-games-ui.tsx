// 遊び広場 second shelf: poker, old maid, high & low,
// gomoku, slot, whack-a-star, rhythm, merge tiles and
// minesweeper — same plaza rules as the rest (entry fee
// in, prize by score out, coin-bought gear helps a
// little and survives rebirth). All inside the one stall,
// so the hall itself never gets denser.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { fmtShort } from "./game";
import type { CardGameProps } from "./cards-ui";
import { longGapShiftMs } from "./mini-stage";

const SUITS = ["♠", "♥", "♦", "♣"] as const;
const rankLabel = (r: number) =>
  r === 1 ? "A" : r === 11 ? "J" : r === 12 ? "Q" : r === 13 ? "K" : String(r);

interface Card { rank: number; suit: number; id: number }

function shuffledDeck(joker = false): Card[] {
  const deck: Card[] = [];
  let id = 0;
  for (let suit = 0; suit < 4; suit++)
    for (let rank = 1; rank <= 13; rank++) deck.push({ rank, suit, id: id++ });
  if (joker) deck.push({ rank: 0, suit: 0, id: id++ });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = deck[i] as Card;
    deck[i] = deck[j] as Card;
    deck[j] = t;
  }
  return deck;
}

function CardView(props: {
  card?: Card; faceDown?: boolean; selected?: boolean; glow?: boolean;
  small?: boolean; perf: boolean; label: string; onClick?: () => void;
}) {
  const { card, faceDown, selected, glow, small, perf } = props;
  const red = card && (card.suit === 1 || card.suit === 2);
  const inner = faceDown || !card ? (
    <span className={small ? "text-[1.25rem]" : "text-[1.625rem]"}>★</span>
  ) : card.rank === 0 ? (
    <span className={`font-black ${small ? "text-[0.9375rem]" : "text-[1.125rem]"}`}>ジョーカー</span>
  ) : (
    <>
      <span className={`font-black leading-none ${small ? "text-[1.0625rem]" : "text-[1.3125rem]"}`}>
        {rankLabel(card.rank)}
      </span>
      <span className={`leading-none ${small ? "text-[1rem]" : "text-[1.25rem]"}`}>
        {SUITS[card.suit]}
      </span>
    </>
  );
  const cls = `flex shrink-0 flex-col items-center justify-center rounded-xl font-black ${
    small ? "h-16 w-11" : "h-20 w-14"
  } ${selected ? "-translate-y-2.5 ring-4 ring-[#f9a825]" : ""} ${
    glow ? "ring-4 ring-[#66bb6a]" : ""
  } ${
    faceDown || !card
      ? perf ? "bg-[#37474f] text-white" : "bg-[#283593] text-[#ffd54f]"
      : `bg-white ${red ? "text-[#c62828]" : "text-[#263238]"} ${
          perf ? "ring-2 ring-[#90a4ae]" : ""
        }`
  }`;
  if (props.onClick)
    return (
      <button type="button" aria-label={props.label} className={cls} onClick={props.onClick}>
        {inner}
      </button>
    );
  return <div aria-label={props.label} className={cls}>{inner}</div>;
}

function Hud(props: { perf: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${props.perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
      {props.children}
    </div>
  );
}

function Msg(props: { perf: boolean; children: React.ReactNode }) {
  return (
    <p className={`mt-2 min-h-[1.6em] font-black ${props.perf ? "text-[1.375rem]" : "text-[1.25rem]"}`} role="status">
      {props.children}
    </p>
  );
}

function BigButton(props: {
  perf: boolean; label: string; onClick: () => void; disabled?: boolean; danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      className={`mt-3 w-full rounded-2xl py-4 font-black text-white ${
        props.disabled ? "bg-[#90a4ae]"
        : props.danger ? "bg-[#c62828]"
        : "bg-[#f57c00] active:scale-[0.99]"
      } ${props.perf ? "text-[1.5rem]" : "text-[1.3125rem]"}`}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

// ---------- ポーカー ----------

const POKER_NAMES = [
  "ノーペア", "ワンペア", "ツーペア", "スリーカード", "ストレート",
  "フラッシュ", "フルハウス", "フォーカード", "ストレートフラッシュ",
  "ロイヤルストレートフラッシュ",
];

function pokerEval(hand: Card[]): { cat: number; tie: number[] } {
  const ranks = hand.map((c) => (c.rank === 1 ? 14 : c.rank)).sort((a, b) => b - a);
  const flush = hand.every((c) => c.suit === (hand[0] as Card).suit);
  const uniq = [...new Set(ranks)];
  const straightHigh =
    uniq.length === 5 && (ranks[0] as number) - (ranks[4] as number) === 4
      ? (ranks[0] as number)
      : uniq.join(",") === "14,5,4,3,2" ? 5 : 0;
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const shape = groups.map((g) => g[1]).join(",");
  const tie = groups.map((g) => g[0]);
  if (flush && straightHigh === 14) return { cat: 9, tie };
  if (flush && straightHigh) return { cat: 8, tie: [straightHigh] };
  if (shape === "4,1") return { cat: 7, tie };
  if (shape === "3,2") return { cat: 6, tie };
  if (flush) return { cat: 5, tie: ranks };
  if (straightHigh) return { cat: 4, tie: [straightHigh] };
  if (shape === "3,1,1") return { cat: 3, tie };
  if (shape === "2,2,1") return { cat: 2, tie };
  if (shape === "2,1,1,1") return { cat: 1, tie };
  return { cat: 0, tie: ranks };
}

function pokerCompare(a: Card[], b: Card[]): number {
  const ea = pokerEval(a);
  const eb = pokerEval(b);
  if (ea.cat !== eb.cat) return ea.cat - eb.cat;
  for (let i = 0; i < Math.max(ea.tie.length, eb.tie.length); i++) {
    const d = (ea.tie[i] ?? 0) - (eb.tie[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

// cards worth holding: pairs/trips, four to a flush or straight
function pokerHoldHint(hand: Card[]): Set<number> {
  const counts = new Map<number, number>();
  for (const c of hand) counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
  const paired = hand.filter((c) => (counts.get(c.rank) ?? 0) >= 2);
  if (paired.length >= 2) return new Set(paired.map((c) => c.id));
  const suitCounts = [0, 0, 0, 0];
  for (const c of hand) suitCounts[c.suit] = (suitCounts[c.suit] ?? 0) + 1;
  const flushSuit = suitCounts.findIndex((n) => n >= 4);
  if (flushSuit >= 0)
    return new Set(hand.filter((c) => c.suit === flushSuit).map((c) => c.id));
  return new Set(
    hand.filter((c) => c.rank === 1 || c.rank >= 11).map((c) => c.id),
  );
}

export function PokerGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [deck, setDeck] = useState<Card[]>(() => shuffledDeck());
  const [hand, setHand] = useState<Card[]>(() => deck.slice(0, 5));
  const [cpu, setCpu] = useState<Card[]>(() => deck.slice(5, 10));
  const [hold, setHold] = useState<Set<number>>(new Set());
  const [phase, setPhase] = useState<"pick" | "shown">("pick");
  const [msg, setMsg] = useState("残すカードをタップして、交換しよう");
  const doneRef = useRef(false);
  // round 58: the exchange button only swaps away after
  // the re-render, so a same-tick double press (or rapid
  // presses queued on a slow device) ran exchange twice
  // and added the gained score twice. Keyed by round.
  const exchangedRoundRef = useRef(0);
  const hint = power >= 2 && phase === "pick" ? pokerHoldHint(hand) : new Set<number>();

  const exchange = () => {
    if (exchangedRoundRef.current === round) return;
    exchangedRoundRef.current = round;
    let rest = deck.slice(10);
    const draw = () => {
      const c = rest[0] as Card;
      rest = rest.slice(1);
      return c;
    };
    const myNew = hand.map((c) => (hold.has(c.id) ? c : draw()));
    const cpuHold = pokerHoldHint(cpu);
    const cpuNew = cpu.map((c) => (cpuHold.has(c.id) ? c : draw()));
    const cmp = pokerCompare(myNew, cpuNew);
    const myCat = pokerEval(myNew).cat;
    const gained =
      cmp > 0 ? 430 + myCat * 120 + power * 35
      : cmp === 0 ? 300
      : 160 + myCat * 45;
    setHand(myNew);
    setCpu(cpuNew);
    setDeck(rest);
    setScore((s) => s + gained);
    setPhase("shown");
    setMsg(
      cmp > 0
        ? `${POKER_NAMES[myCat]}で勝ち！ +${gained}点`
        : cmp === 0
          ? `引き分け（${POKER_NAMES[myCat]}） +${gained}点`
          : `機械の${POKER_NAMES[pokerEval(cpuNew).cat]}に負け… +${gained}点`,
    );
  };

  const next = () => {
    if (round >= 3) {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(score, Math.min(1, score / 1400), `ポーカー ${score}点`);
      return;
    }
    const fresh = shuffledDeck();
    setDeck(fresh);
    setHand(fresh.slice(0, 5));
    setCpu(fresh.slice(5, 10));
    setHold(new Set());
    setPhase("pick");
    setRound((r) => r + 1);
    setMsg("残すカードをタップして、交換しよう");
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ポーカー {round}回戦 / 3</span>
        <span>得点 {score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <p className={`mt-3 font-black ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>機械の手札</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {cpu.map((c) => (
          <CardView
            key={c.id} card={c} faceDown={phase === "pick"} perf={perf}
            label={phase === "pick" ? "機械の伏せカード" : `機械の${SUITS[c.suit]}${rankLabel(c.rank)}`}
          />
        ))}
      </div>
      <p className={`mt-3 font-black ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        あなたの手札{phase === "pick" ? "（タップで残す）" : `（${POKER_NAMES[pokerEval(hand).cat]}）`}
      </p>
      <div className="mt-1 flex flex-wrap gap-2 pt-3">
        {hand.map((c) => (
          <CardView
            key={c.id} card={c} perf={perf}
            selected={hold.has(c.id)} glow={hint.has(c.id) && !hold.has(c.id)}
            label={`${SUITS[c.suit]}${rankLabel(c.rank)}${hold.has(c.id) ? "（残す）" : ""}`}
            onClick={phase === "pick" ? () => {
              setHold((h) => {
                const n = new Set(h);
                if (n.has(c.id)) n.delete(c.id); else n.add(c.id);
                return n;
              });
            } : undefined}
          />
        ))}
      </div>
      <Msg perf={perf}>{msg}</Msg>
      {phase === "pick" ? (
        <BigButton
          perf={perf}
          label={hold.size === 5 ? "交換なしで勝負" : `${5 - hold.size}枚交換して勝負`}
          onClick={exchange}
        />
      ) : (
        <BigButton perf={perf} label={round >= 3 ? "結果を見る" : "次の回戦へ"} onClick={next} />
      )}
    </div>
  );
}

// ---------- ババ抜き ----------

function discardPairs(hand: Card[]): { hand: Card[]; pairs: number } {
  const byRank = new Map<number, Card[]>();
  for (const c of hand) {
    const list = byRank.get(c.rank) ?? [];
    list.push(c);
    byRank.set(c.rank, list);
  }
  const kept: Card[] = [];
  let pairs = 0;
  for (const [rank, list] of byRank) {
    if (rank === 0) { kept.push(...list); continue; }
    pairs += Math.floor(list.length / 2);
    if (list.length % 2 === 1) kept.push(list[0] as Card);
  }
  return { hand: kept, pairs };
}

export function OldMaidGame({ perf, power, fee, onFinish }: CardGameProps) {
  const init = useRef((() => {
    const deck = shuffledDeck(true);
    const mine: Card[] = [];
    const cpu: Card[] = [];
    deck.forEach((c, i) => (i % 2 === 0 ? mine : cpu).push(c));
    const a = discardPairs(mine);
    const b = discardPairs(cpu);
    return { mine: a.hand, cpu: b.hand, pairs: a.pairs };
  })());
  const [mine, setMine] = useState<Card[]>(init.current.mine);
  const [cpu, setCpu] = useState<Card[]>(init.current.cpu);
  const [pairs, setPairs] = useState(init.current.pairs);
  const [turn, setTurn] = useState<"me" | "cpu" | "done">("me");
  const [msg, setMsg] = useState("機械の手札から1枚引こう");
  const doneRef = useRef(false);

  const finish = useCallback((won: boolean, myPairs: number, cpuLeft: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const score = won
      ? 800 + cpuLeft * 20 + power * 45
      : 150 + myPairs * 15;
    window.setTimeout(() => {
      onFinish(score, Math.min(1, score / 950),
        won ? "ババ抜き勝利！" : "ジョーカーが残ってしまった…");
    }, 1100);
  }, [onFinish, power]);

  const drawFromCpu = (idx: number) => {
    if (turn !== "me") return;
    const taken = cpu[idx];
    if (!taken) return;
    const cpuNext = cpu.filter((_, i) => i !== idx);
    const res = discardPairs([...mine, taken]);
    setCpu(cpuNext);
    setMine(res.hand);
    setPairs((p) => p + res.pairs);
    if (res.hand.length === 0) {
      setTurn("done");
      setMsg("手札がなくなった！ 勝ち！");
      finish(true, pairs + res.pairs, cpuNext.length);
      return;
    }
    if (cpuNext.length === 0) {
      setTurn("done");
      setMsg("機械の手札がなくなった… 負け");
      finish(false, pairs + res.pairs, 0);
      return;
    }
    setMsg(
      taken.rank === 0 ? "ジョーカーを引いてしまった…"
      : res.pairs > 0 ? "ペアがそろって捨てた！"
      : "ペアにならなかった",
    );
    setTurn("cpu");
  };

  useEffect(() => {
    if (turn !== "cpu") return;
    const t = window.setTimeout(() => {
      const idx = Math.floor(Math.random() * mine.length);
      const taken = mine[idx];
      if (!taken) return;
      const mineNext = mine.filter((_, i) => i !== idx);
      const res = discardPairs([...cpu, taken]);
      setMine(mineNext);
      setCpu(res.hand);
      if (res.hand.length === 0) {
        setTurn("done");
        setMsg("機械の手札がなくなった… 負け");
        finish(false, pairs, 0);
        return;
      }
      if (mineNext.length === 0) {
        setTurn("done");
        setMsg("手札がなくなった！ 勝ち！");
        finish(true, pairs, res.hand.length);
        return;
      }
      setMsg(taken.rank === 0
        ? "機械がジョーカーを引いた！"
        : "機械が1枚引いた。あなたの番");
      setTurn("me");
    }, 750);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const jokerIdx = cpu.findIndex((c) => c.rank === 0);
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ババ抜き</span>
        <span>捨てたペア {pairs}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/25" role="img" aria-label={`残り手札 あなた${mine.length}枚 機械${cpu.length}枚`}>
        <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.max(0, 100 - (mine.length + cpu.length) * 2)}%` }} />
      </div>
      <p className={`mt-3 font-black ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        機械の手札 {cpu.length}枚（タップして引く）{mine.length <= 3 || cpu.length <= 3 ? "・終盤戦！" : ""}
      </p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {cpu.map((c, i) => (
          <CardView
            key={c.id} faceDown small perf={perf}
            glow={power >= 3 && i === jokerIdx}
            label={`機械の手札 ${i + 1}枚目を引く`}
            onClick={turn === "me" ? () => drawFromCpu(i) : undefined}
          />
        ))}
      </div>
      <p className={`mt-3 font-black ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        あなたの手札 {mine.length}枚
      </p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {mine.map((c) => (
          <CardView
            key={c.id} card={c} small perf={perf}
            label={c.rank === 0 ? "ジョーカー" : `${SUITS[c.suit]}${rankLabel(c.rank)}`}
          />
        ))}
      </div>
      <Msg perf={perf}>{turn === "cpu" ? "機械が引いている…" : msg}</Msg>
    </div>
  );
}

// ---------- ハイ＆ロー ----------

export function HighLowGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [deck] = useState<Card[]>(() => shuffledDeck());
  const [pos, setPos] = useState(0);
  const [round, setRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState<Card | null>(null);
  const [msg, setMsg] = useState("次のカードは大きい？ 小さい？");
  const doneRef = useRef(false);
  // round 58: revealed is state, so a same-tick double
  // guess passed the guard twice and queued two advance
  // timers, skipping a round. Keyed by round.
  const guessedRoundRef = useRef(0);
  const current = deck[pos] as Card;
  const val = (r: number) => (r === 1 ? 14 : r);
  const higherPct = Math.round(((14 - val(current.rank)) / 13) * 100);

  const guess = (higher: boolean) => {
    if (revealed || guessedRoundRef.current === round) return;
    guessedRoundRef.current = round;
    const nextCard = deck[pos + 1] as Card;
    const diff = val(nextCard.rank) - val(current.rank);
    const correct = diff === 0 || (higher ? diff > 0 : diff < 0);
    const gained = correct ? 105 + streak * 35 + power * 18 : 0;
    const newScore = score + gained;
    setRevealed(nextCard);
    setScore(newScore);
    setStreak(correct ? streak + 1 : 0);
    setMsg(
      diff === 0 ? `同じ数字！ +${gained}点`
      : correct ? `当たり！ ${streak + 1}連続 +${gained}点`
      : "はずれ… 連続記録リセット",
    );
    window.setTimeout(() => {
      if (round >= 10) {
        if (doneRef.current) return;
        doneRef.current = true;
        onFinish(newScore, Math.min(1, newScore / 1100),
          `ハイ＆ロー ${newScore}点`);
        return;
      }
      setPos((p) => p + 1);
      setRound((r) => r + 1);
      setRevealed(null);
      setMsg("次のカードは大きい？ 小さい？");
    }, 950);
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ハイ＆ロー {round}回目 / 10</span>
        <span>連続 {streak}</span>
        <span>得点 {score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-4 flex items-center justify-center gap-4">
        <CardView card={current} perf={perf} label={`今のカード ${SUITS[current.suit]}${rankLabel(current.rank)}`} />
        <span className={`font-black ${perf ? "text-[1.875rem]" : "text-[1.625rem]"}`}>→</span>
        <CardView
          card={revealed ?? undefined} faceDown={!revealed} perf={perf}
          label={revealed ? `次のカード ${SUITS[revealed.suit]}${rankLabel(revealed.rank)}` : "次のカード（伏せ）"}
        />
      </div>
      {power >= 2 && !revealed && (
        <p className={`mt-2 text-center font-bold tabular-nums ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
          大きい確率 約{higherPct}% ・ 小さい確率 約{100 - higherPct}%
        </p>
      )}
      <Msg perf={perf}>{msg}</Msg>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button" aria-label="次は大きい（ハイ）" disabled={!!revealed}
          className={`rounded-2xl py-5 font-black text-white ${revealed ? "bg-[#90a4ae]" : "bg-[#c62828] active:scale-[0.99]"} ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
          onClick={() => guess(true)}
        >
          大きい ↑
        </button>
        <button
          type="button" aria-label="次は小さい（ロー）" disabled={!!revealed}
          className={`rounded-2xl py-5 font-black text-white ${revealed ? "bg-[#90a4ae]" : "bg-[#1565c0] active:scale-[0.99]"} ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
          onClick={() => guess(false)}
        >
          小さい ↓
        </button>
      </div>
    </div>
  );
}

// ---------- 五目並べ ----------

const GOMOKU_N = 9;
type Stone = 0 | 1 | 2; // 0 empty, 1 player, 2 cpu

function gomokuWin(board: Stone[], idx: number, who: Stone): boolean {
  const x = idx % GOMOKU_N;
  const y = Math.floor(idx / GOMOKU_N);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
    let count = 1;
    for (const sgn of [1, -1]) {
      let cx = x + dx * sgn;
      let cy = y + dy * sgn;
      while (
        cx >= 0 && cx < GOMOKU_N && cy >= 0 && cy < GOMOKU_N &&
        board[cy * GOMOKU_N + cx] === who
      ) {
        count += 1;
        cx += dx * sgn;
        cy += dy * sgn;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

// how good a move is: longest line it makes, open ends count double
function gomokuMoveScore(board: Stone[], idx: number, who: Stone): number {
  const x = idx % GOMOKU_N;
  const y = Math.floor(idx / GOMOKU_N);
  let best = 0;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
    let count = 1;
    let open = 0;
    for (const sgn of [1, -1]) {
      let cx = x + dx * sgn;
      let cy = y + dy * sgn;
      while (
        cx >= 0 && cx < GOMOKU_N && cy >= 0 && cy < GOMOKU_N &&
        board[cy * GOMOKU_N + cx] === who
      ) {
        count += 1;
        cx += dx * sgn;
        cy += dy * sgn;
      }
      if (
        cx >= 0 && cx < GOMOKU_N && cy >= 0 && cy < GOMOKU_N &&
        board[cy * GOMOKU_N + cx] === 0
      ) open += 1;
    }
    const value = count >= 5 ? 100000
      : count === 4 ? (open === 2 ? 20000 : 8000)
      : count === 3 ? (open === 2 ? 3000 : 700)
      : count === 2 ? (open === 2 ? 300 : 60)
      : 10 + open * 5;
    if (value > best) best = value;
  }
  // centre is worth a little
  return best + (4 - Math.abs(x - 4) - Math.abs(y - 4)) * 2;
}

export function GomokuGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [board, setBoard] = useState<Stone[]>(() => Array(GOMOKU_N * GOMOKU_N).fill(0));
  const [turn, setTurn] = useState<"me" | "cpu" | "done">("me");
  const [msg, setMsg] = useState("先に5つ並べよう。あなたは黒");
  const [last, setLast] = useState(-1);
  const doneRef = useRef(false);

  const finish = useCallback((result: "win" | "lose" | "draw", b: Stone[]) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const empties = b.filter((s) => s === 0).length;
    const mine = b.filter((s) => s === 1).length;
    const score = result === "win" ? 800 + empties * 4 + power * 60
      : result === "draw" ? 400
      : 120 + mine * 3;
    window.setTimeout(() => {
      onFinish(score, Math.min(1, score / 1000),
        result === "win" ? "五目並べ勝利！"
        : result === "draw" ? "五目並べ引き分け"
        : "機械に5つ並べられた…");
    }, 1100);
  }, [onFinish, power]);

  const place = (idx: number) => {
    if (turn !== "me" || board[idx] !== 0) return;
    const b = [...board];
    b[idx] = 1;
    setBoard(b);
    setLast(idx);
    if (gomokuWin(b, idx, 1)) {
      setTurn("done");
      setMsg("5つ並んだ！ 勝ち！");
      finish("win", b);
      return;
    }
    if (b.every((s) => s !== 0)) {
      setTurn("done");
      setMsg("盤が埋まって引き分け");
      finish("draw", b);
      return;
    }
    setMsg("機械が考えている…");
    setTurn("cpu");
  };

  useEffect(() => {
    if (turn !== "cpu") return;
    const t = window.setTimeout(() => {
      const b = [...board];
      const empties = b.map((s, i) => (s === 0 ? i : -1)).filter((i) => i >= 0);
      const ranked = empties.map((i) => ({
        i,
        value: gomokuMoveScore(b, i, 2) * 1.05 +
          gomokuMoveScore(b, i, 1) +
          Math.random() * (6 + power * 14),
      })).sort((a, z) => z.value - a.value);
      // a gear-bought mistake is the second-best move;
      // an immediate win or block (value in the tens of
      // thousands) is never thrown away at random
      const mistake = Math.random() < Math.min(0.45, 0.08 + power * 0.06) &&
        (ranked[0]?.value ?? 0) < 8000;
      const choice = (mistake && ranked.length > 1
        ? ranked[1] : ranked[0])?.i ?? empties[0] ?? 40;
      b[choice] = 2;
      setBoard(b);
      setLast(choice);
      if (gomokuWin(b, choice, 2)) {
        setTurn("done");
        setMsg("機械が5つ並べた… 負け");
        finish("lose", b);
        return;
      }
      if (b.every((s) => s !== 0)) {
        setTurn("done");
        setMsg("盤が埋まって引き分け");
        finish("draw", b);
        return;
      }
      setMsg("あなたの番");
      setTurn("me");
    }, 550);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const hintIdx = power >= 2 && turn === "me"
    ? board.reduce((best, s, i) =>
        s === 0 && gomokuMoveScore(board, i, 1) + gomokuMoveScore(board, i, 2) >
          (best >= 0 ? gomokuMoveScore(board, best, 1) + gomokuMoveScore(board, best, 2) : -1)
          ? i : best, -1)
    : -1;

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>五目並べ（あなた黒・機械白）</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-3 grid max-w-[430px] grid-cols-9 gap-1 rounded-2xl p-2 ${perf ? "bg-[#d7ccc8]" : "bg-[#8d6e63]"}`}
        role="grid" aria-label="五目並べの盤"
      >
        {board.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-label={`盤の${Math.floor(i / GOMOKU_N) + 1}行${(i % GOMOKU_N) + 1}列${s === 1 ? "（黒）" : s === 2 ? "（白）" : "に置く"}`}
            disabled={s !== 0 || turn !== "me"}
            className={`flex aspect-square items-center justify-center rounded-full text-[1.25rem] font-black leading-none ${
              s === 1 ? "bg-[#263238] text-[#263238]"
              : s === 2 ? "bg-white text-white ring-2 ring-[#90a4ae]"
              : perf ? "bg-[#efebe9]" : "bg-[#a1887f]"
            } ${i === last ? "ring-4 ring-[#f9a825]" : ""} ${
              i === hintIdx ? "ring-4 ring-[#66bb6a]" : ""
            }`}
            onClick={() => place(i)}
          >
            ●
          </button>
        ))}
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// ---------- 星屑スロット ----------

const SLOT_SYMBOLS = ["★", "7", "◆", "♥", "●", "♣"] as const;
const SLOT_TRIPLE: Record<string, number> = {
  "★": 1000, "7": 900, "◆": 600, "♥": 520, "●": 460, "♣": 400,
};

export function SlotGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [reels, setReels] = useState<number[]>([0, 1, 2]);
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false]);
  const [spinsLeft, setSpinsLeft] = useState(5);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState("回して、タイミングよく止めよう");
  const doneRef = useRef(false);
  // round 58: spinning is state; a same-tick double start
  // spent two spins, and stopping two reels in one tick
  // overwrote the first stop. The ref moves synchronously.
  const spinningRef = useRef<boolean[]>([false, false, false]);
  const anySpinning = spinning.some(Boolean);

  useEffect(() => {
    if (!anySpinning) return;
    const iv = window.setInterval(() => {
      setReels((r) => r.map((v, i) =>
        spinning[i] ? (v + 1) % SLOT_SYMBOLS.length : v));
    }, 110 + power * 34);
    return () => window.clearInterval(iv);
  }, [anySpinning, spinning, power]);

  const startSpin = () => {
    if (spinningRef.current.some(Boolean) || spinsLeft <= 0) return;
    spinningRef.current = [true, true, true];
    setSpinsLeft((n) => n - 1);
    setSpinning([true, true, true]);
    setMsg("止めたいリールをタップ！");
  };

  const stopReel = (i: number) => {
    if (!spinningRef.current[i]) return;
    const next = spinningRef.current.map((v, j) => (j === i ? false : v));
    spinningRef.current = next;
    setSpinning(next);
    if (next.some(Boolean)) return;
    const syms = reels.map((r) => SLOT_SYMBOLS[r] as string);
    let gained = 0;
    let note = "はずれ…";
    if (syms[0] === syms[1] && syms[1] === syms[2]) {
      gained = SLOT_TRIPLE[syms[0] as string] ?? 400;
      note = `${syms[0]}が3つそろった！ +${gained}点`;
    } else if (syms[0] === syms[1] || syms[1] === syms[2] || syms[0] === syms[2]) {
      gained = 200;
      note = `2つそろった +${gained}点`;
    } else if (syms.includes("★")) {
      gained = 90;
      note = `星が1つ +${gained}点`;
    }
    const total = score + gained;
    setScore(total);
    setMsg(note);
    if (spinsLeft <= 0) {
      if (doneRef.current) return;
      doneRef.current = true;
      window.setTimeout(() => {
        onFinish(total, Math.min(1, total / 1500), `スロット ${total}点`);
      }, 1100);
    }
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>星屑スロット 残り{spinsLeft}回</span>
        <span>得点 {score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-4 flex justify-center gap-3">
        {reels.map((r, i) => (
          <button
            key={i}
            type="button"
            aria-label={spinning[i] ? `${i + 1}番目のリールを止める` : `${i + 1}番目のリール（${SLOT_SYMBOLS[r]}）`}
            disabled={!spinning[i]}
            className={`relative h-28 w-24 overflow-hidden rounded-2xl text-[3.375rem] font-black ${
              spinning[i]
                ? "bg-[#fff8e1] text-[#e65100] ring-4 ring-[#f9a825] active:scale-95"
                : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white text-[#263238]"
            }`}
            onClick={() => stopReel(i)}
          >
            {spinning[i] ? (
              // symbols stream in from the top and out the
              // bottom, one step per symbol change
              <span
                aria-hidden
                className="reel-loop absolute inset-x-0 top-0 flex flex-col"
                style={{ "--reel-ms": `${(110 + power * 34) * SLOT_SYMBOLS.length * 2}ms` } as CSSProperties}
              >
                {Array.from({ length: SLOT_SYMBOLS.length * 2 }, (_, k) => (
                  <span key={k} className="flex h-28 shrink-0 items-center justify-center">
                    {SLOT_SYMBOLS[(SLOT_SYMBOLS.length - 1 - (k % SLOT_SYMBOLS.length))]}
                  </span>
                ))}
              </span>
            ) : (
              <span key={r} className="reel-settle flex h-28 items-center justify-center">
                {SLOT_SYMBOLS[r]}
              </span>
            )}
          </button>
        ))}
      </div>
      <Msg perf={perf}>{msg}</Msg>
      <BigButton
        perf={perf}
        label={anySpinning ? "回転中… リールをタップして止める" : spinsLeft > 0 ? "回す" : "終了"}
        disabled={anySpinning || spinsLeft <= 0}
        onClick={startSpin}
      />
      <p className={`mt-2 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
        3つそろうと ★1000点・7は900点・◆600点・♥520点・●460点・♣400点。2つで200点、星1つで90点
      </p>
    </div>
  );
}

// ---------- 星たたき ----------

type WhackKind = "star" | "gold" | "bomb";
interface WhackTarget { idx: number; kind: WhackKind; until: number }

export function WhackGame({ perf, power, fee, onFinish }: CardGameProps) {
  const duration = 25 + power * 4;
  const [timeLeft, setTimeLeft] = useState(duration);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [targets, setTargets] = useState<WhackTarget[]>([]);
  const [flash, setFlash] = useState("");
  const stateRef = useRef({
    score: 0, hits: 0, combo: 0, bestCombo: 0,
    targets: [] as WhackTarget[], end: 0,
  });
  const doneRef = useRef(false);

  useEffect(() => {
    stateRef.current.end = performance.now() + duration * 1000;
    let nextSpawn = 0;
    let lastTick = performance.now();
    const iv = window.setInterval(() => {
      const now = performance.now();
      const s = stateRef.current;
      // cg-round71: a long blank (sleep) shifts the
      // deadline and live targets instead of ending the
      // game on the first tick back
      const shift = longGapShiftMs(lastTick, now);
      lastTick = now;
      if (shift > 0) {
        s.end += shift;
        nextSpawn += shift;
        for (const tg of s.targets) tg.until += shift;
      }
      const left = Math.max(0, (s.end - now) / 1000);
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(iv);
        if (!doneRef.current) {
          doneRef.current = true;
          onFinish(s.score, Math.min(1, s.score / 1600),
            `星たたき ${s.hits}回・最大${s.bestCombo}コンボで${s.score}点`);
        }
        return;
      }
      const before = s.targets.length;
      s.targets = s.targets.filter((t) => now <= t.until);
      if (s.targets.length < before && s.combo > 0) {
        // a star escaped: combo breaks, so chasing every
        // star matters more than waiting for gold
        s.combo = 0;
        setCombo(0);
        setFlash("逃げられた！コンボ終了");
      }
      // up to three at once, faster as time runs down
      const elapsed = duration - left;
      const maxAlive = elapsed < 6 ? 2 : 3;
      if (s.targets.length < maxAlive && now >= nextSpawn) {
        const used = new Set(s.targets.map((t) => t.idx));
        const free = [0,1,2,3,4,5,6,7,8].filter((i) => !used.has(i));
        if (free.length) {
          const roll = Math.random();
          const kind: WhackKind =
            roll < 0.14 + power * 0.03 ? "gold"
            : roll < 0.30 ? "bomb"
            : "star";
          const life = Math.max(560, 1050 - elapsed * 18);
          s.targets.push({
            idx: free[Math.floor(Math.random() * free.length)] as number,
            kind,
            until: now + life,
          });
        }
        nextSpawn = now + Math.max(240, 520 - elapsed * 10);
      }
      setTargets([...s.targets]);
    }, 50);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const whack = (idx: number) => {
    const s = stateRef.current;
    const t = s.targets.find((x) => x.idx === idx);
    if (!t) return;
    s.targets = s.targets.filter((x) => x !== t);
    setTargets([...s.targets]);
    if (t.kind === "bomb") {
      s.score = Math.max(0, s.score - 80);
      s.combo = 0;
      setFlash("-80 爆弾！コンボ終了");
    } else {
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const base = t.kind === "gold" ? 120 : 40;
      const gained = base + Math.min(60, s.combo * 5);
      s.score += gained;
      s.hits += 1;
      setFlash(`+${gained}${s.combo >= 5 ? ` ${s.combo}コンボ！` : ""}`);
    }
    setScore(s.score);
    setCombo(s.combo);
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>星たたき 残り{Math.ceil(timeLeft)}秒</span>
        <span>得点 {score}</span>
        <span>{combo >= 2 ? `${combo}コンボ` : "コンボを繋げよう"}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mx-auto mt-2 h-2.5 max-w-[420px] overflow-hidden rounded-full bg-white/15" aria-hidden="true">
        <div className="h-full rounded-full bg-[#ffd54f]" style={{ width: `${Math.max(0, Math.min(100, (timeLeft / duration) * 100))}%` }} />
      </div>
      <div className="mx-auto mt-3 grid max-w-[420px] grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => {
          const t = targets.find((x) => x.idx === i);
          const kind = t?.kind ?? null;
          return (
            <button
              key={i}
              type="button"
              aria-label={t
                ? kind === "bomb" ? "爆弾（たたくと減点）"
                  : kind === "gold" ? "金の星をたたく" : "星をたたく"
                : `穴${i + 1}`}
              className={`flex aspect-square items-center justify-center rounded-2xl text-[3.25rem] font-black active:scale-95 ${
                kind === "gold" ? "bg-[#ffd54f] text-[#e65100] ring-4 ring-[#f9a825]"
                : kind === "bomb" ? "bg-[#263238] text-white"
                : kind === "star" ? "bg-[#fff8e1] text-[#f9a825]"
                : perf ? "bg-[#eceff1] text-[#b0bec5]" : "bg-white/10 text-white/25"
              }`}
              onPointerDown={() => whack(i)}
            >
              {kind === "bomb" ? "●" : kind ? "★" : "○"}
            </button>
          );
        })}
      </div>
      <Msg perf={perf}>{flash || "星を逃がすとコンボ終了。黒い爆弾は減点"}</Msg>
    </div>
  );
}

// ---------- 星屑リズム ----------

interface RhythmNote { lane: number; at: number; judged: "" | "perfect" | "good" | "miss" }
const RHYTHM_KEYS = ["d", "f", "j", "k"];

export function RhythmGame({ perf, power, fee, onFinish }: CardGameProps) {
  const notesRef = useRef<RhythmNote[]>(
    Array.from({ length: 24 }, (_, i) => ({
      lane: Math.floor(Math.random() * 4),
      at: 1.2 + i * 0.68,
      judged: "" as const,
    })),
  );
  const [now, setNow] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState("星がラインに重なったらタップ");
  const startRef = useRef(performance.now());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const doneRef = useRef(false);
  const windowSec = 0.22 + power * 0.045;

  useEffect(() => {
    let raf = 0;
    let lastTick = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // cg-round71: a long blank shifts the chart clock
      // instead of missing every remaining note at once
      const nowMs = performance.now();
      startRef.current += longGapShiftMs(lastTick, nowMs);
      lastTick = nowMs;
      const t = (nowMs - startRef.current) / 1000;
      setNow(t);
      let changed = false;
      for (const n of notesRef.current) {
        if (!n.judged && t > n.at + windowSec) {
          n.judged = "miss";
          comboRef.current = 0;
          changed = true;
        }
      }
      if (changed) { setCombo(0); setJudge("ミス…"); }
      const last = notesRef.current[notesRef.current.length - 1];
      if (last && t > last.at + 0.7 && !doneRef.current) {
        doneRef.current = true;
        cancelAnimationFrame(raf);
        onFinish(scoreRef.current, Math.min(1, scoreRef.current / 2000),
          `リズム ${scoreRef.current}点`);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tapLane = useCallback((lane: number) => {
    const t = (performance.now() - startRef.current) / 1000;
    let best: RhythmNote | null = null;
    let bestDiff = Infinity;
    for (const n of notesRef.current) {
      if (n.lane !== lane || n.judged) continue;
      const diff = Math.abs(t - n.at);
      if (diff < bestDiff) { bestDiff = diff; best = n; }
    }
    if (!best || bestDiff > windowSec) return;
    const perfect = bestDiff <= 0.09 + power * 0.02;
    best.judged = perfect ? "perfect" : "good";
    comboRef.current += 1;
    const gained = (perfect ? 100 : 60) + Math.min(40, comboRef.current * 2) + power * 7;
    scoreRef.current += gained;
    setScore(scoreRef.current);
    setCombo(comboRef.current);
    setJudge(perfect ? `パーフェクト！ +${gained}` : `グッド +${gained}`);
  }, [power, windowSec]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const lane = RHYTHM_KEYS.indexOf(e.key.toLowerCase());
      if (lane >= 0) tapLane(lane);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [tapLane]);

  const fallSec = 1.6;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>星屑リズム</span>
        <span>得点 {score}</span>
        <span>コンボ {combo}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`relative mx-auto mt-3 grid h-[380px] max-w-[440px] grid-cols-4 overflow-hidden rounded-2xl ${perf ? "bg-[#eceff1]" : "bg-[#1a2340]"}`}>
        {[0, 1, 2, 3].map((lane) => (
          <button
            key={lane}
            type="button"
            aria-label={`レーン${lane + 1}をたたく（${(RHYTHM_KEYS[lane] as string).toUpperCase()}キー）`}
            className={`relative border-x ${perf ? "border-[#cfd8dc]" : "border-white/15"} active:bg-white/20`}
            onPointerDown={() => tapLane(lane)}
          >
            <span className={`absolute bottom-2 left-0 right-0 text-center font-black ${perf ? "text-[1.125rem] text-[#607d8b]" : "text-[1rem] text-white/60"}`}>
              {(RHYTHM_KEYS[lane] as string).toUpperCase()}
            </span>
          </button>
        ))}
        <div className="pointer-events-none absolute left-0 right-0 border-t-4 border-[#f9a825]" style={{ bottom: 52 }} />
        {notesRef.current.map((n, i) => {
          const remain = n.at - now;
          if (remain > fallSec || remain < -0.3 || n.judged === "perfect" || n.judged === "good")
            return null;
          const bottom = 52 + (remain / fallSec) * 300;
          return (
            <span
              key={i}
              aria-hidden
              className={`pointer-events-none absolute flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full text-[1.875rem] font-black ${
                n.judged === "miss" ? "bg-[#90a4ae] text-white opacity-50"
                : "bg-[#ffd54f] text-[#e65100]"
              }`}
              style={{ left: `${n.lane * 25 + 12.5}%`, bottom }}
            >
              ★
            </span>
          );
        })}
      </div>
      <Msg perf={perf}>{judge}</Msg>
    </div>
  );
}

// ---------- 星屑合体 ----------

function mergeSpawn(board: number[], power: number): number[] {
  const empties = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empties.length === 0) return board;
  const idx = empties[Math.floor(Math.random() * empties.length)] as number;
  const b = [...board];
  b[idx] = Math.random() < 0.12 + power * 0.055 ? 4 : 2;
  return b;
}

function mergeMove(
  board: number[], dir: "left" | "right" | "up" | "down",
): { board: number[]; gained: number; moved: boolean } {
  const b = [...board];
  let gained = 0;
  let moved = false;
  for (let line = 0; line < 4; line++) {
    const idxs: number[] = [];
    for (let k = 0; k < 4; k++) {
      const x = dir === "left" ? k : dir === "right" ? 3 - k : line;
      const y = dir === "up" ? k : dir === "down" ? 3 - k : line;
      idxs.push(y * 4 + x);
    }
    const vals = idxs.map((i) => board[i] as number).filter((v) => v > 0);
    const merged: number[] = [];
    for (let k = 0; k < vals.length; k++) {
      if (vals[k] === vals[k + 1]) {
        const v = (vals[k] as number) * 2;
        merged.push(v);
        gained += v;
        k += 1;
      } else {
        merged.push(vals[k] as number);
      }
    }
    while (merged.length < 4) merged.push(0);
    idxs.forEach((idx, k) => {
      if (b[idx] !== merged[k]) moved = true;
      b[idx] = merged[k] as number;
    });
  }
  return { board: b, gained, moved };
}

const mergeCanMove = (board: number[]) =>
  (["left", "right", "up", "down"] as const).some(
    (d) => mergeMove(board, d).moved,
  );

export function MergeGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [board, setBoard] = useState<number[]>(() => {
    let b = Array(16).fill(0) as number[];
    b = mergeSpawn(b, power);
    b = mergeSpawn(b, power);
    return b;
  });
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState("矢印キーかボタンで滑らせて合体させよう");
  const doneRef = useRef(false);

  const finish = useCallback((total: number, note: string) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const capped = Math.min(3000, total);
    onFinish(capped, Math.min(1, total / 1800), note);
  }, [onFinish]);

  const move = useCallback((dir: "left" | "right" | "up" | "down") => {
    if (doneRef.current) return;
    setBoard((prev) => {
      const res = mergeMove(prev, dir);
      if (!res.moved) return prev;
      const gained = Math.round(res.gained * (1 + power * 0.13));
      const total = score + gained;
      setScore(total);
      const next = mergeSpawn(res.board, power);
      const best = Math.max(...next);
      if (!mergeCanMove(next)) {
        setMsg(`動けなくなった。最大タイル ${best}`);
        window.setTimeout(() => finish(total, `合体 最大${best}・${Math.min(3000, total)}点`), 900);
      } else {
        setMsg(gained > 0 ? `合体！ +${gained}点（最大 ${best}）` : `最大タイル ${best}`);
      }
      return next;
    });
  }, [finish, power, score]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const dir = e.key === "ArrowLeft" ? "left"
        : e.key === "ArrowRight" ? "right"
        : e.key === "ArrowUp" ? "up"
        : e.key === "ArrowDown" ? "down" : null;
      if (dir) {
        e.preventDefault();
        move(dir);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [move]);

  const tileColor = (v: number) =>
    v === 0 ? (perf ? "bg-[#eceff1]" : "bg-white/10")
    : v <= 4 ? "bg-[#fff8e1] text-[#5d4037]"
    : v <= 16 ? "bg-[#ffe082] text-[#5d4037]"
    : v <= 64 ? "bg-[#ffb74d] text-white"
    : v <= 256 ? "bg-[#f57c00] text-white"
    : v <= 1024 ? "bg-[#c62828] text-white"
    : "bg-[#6a1b9a] text-[#ffd54f]";

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>星屑合体</span>
        <span>得点 {score}</span>
        <span>最大 {Math.max(...board)}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mx-auto mt-3 grid max-w-[400px] grid-cols-4 gap-2 rounded-2xl p-2 ${perf ? "bg-[#d7ccc8]" : "bg-[#37474f]"}`}>
        {board.map((v, i) => (
          <div
            key={i}
            aria-label={v ? `タイル ${v}` : "空き"}
            className={`flex aspect-square items-center justify-center rounded-xl font-black tabular-nums ${tileColor(v)} ${
              v >= 1024 ? "text-[1.375rem]" : v >= 128 ? "text-[1.625rem]" : "text-[1.875rem]"
            }`}
          >
            {v || ""}
          </div>
        ))}
      </div>
      <Msg perf={perf}>{msg}</Msg>
      <div className="mx-auto grid max-w-[400px] grid-cols-3 gap-2">
        <span />
        <button type="button" aria-label="上へ滑らせる" className={`rounded-2xl py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`} onClick={() => move("up")}>↑</button>
        <span />
        <button type="button" aria-label="左へ滑らせる" className={`rounded-2xl py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`} onClick={() => move("left")}>←</button>
        <button type="button" aria-label="下へ滑らせる" className={`rounded-2xl py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`} onClick={() => move("down")}>↓</button>
        <button type="button" aria-label="右へ滑らせる" className={`rounded-2xl py-3 font-black ${perf ? "bg-[#37474f] text-[1.5rem] text-white" : "bg-white/15 text-[1.375rem] text-white"}`} onClick={() => move("right")}>→</button>
      </div>
      <BigButton
        perf={perf}
        label={`現在の得点で終了して報酬をもらう（${Math.min(3000, score)}点）`}
        onClick={() => finish(score, `合体 最大${Math.max(...board)}・${Math.min(3000, score)}点`)}
      />
    </div>
  );
}

// ---------- 星屑マインスイーパー ----------

const MINES_N = 8;
const mineNeighbors = (idx: number): number[] => {
  const x = idx % MINES_N;
  const y = Math.floor(idx / MINES_N);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const cx = x + dx;
      const cy = y + dy;
      if (cx >= 0 && cx < MINES_N && cy >= 0 && cy < MINES_N)
        out.push(cy * MINES_N + cx);
    }
  return out;
};

export function MinesGame({ perf, power, fee, onFinish }: CardGameProps) {
  const mineCount = Math.max(2, 10 - Math.floor(power * 0.9));
  const [mines, setMines] = useState<Set<number> | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [flagMode, setFlagMode] = useState(false);
  const [msg, setMsg] = useState("マスを開けよう。最初の1手は安全");
  const [over, setOver] = useState(false);
  const startRef = useRef(performance.now());
  const doneRef = useRef(false);

  const finish = useCallback((won: boolean, opened: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const elapsed = (performance.now() - startRef.current) / 1000;
    const score = opened * 12 + (won ? 500 + Math.max(0, Math.round(300 - elapsed * 2)) : 0);
    window.setTimeout(() => {
      onFinish(score, Math.min(1, score / 1300),
        won ? "マインスイーパークリア！" : "地雷を踏んでしまった…");
    }, 1200);
  }, [onFinish]);

  const tap = (idx: number) => {
    if (over || open.has(idx)) return;
    if (flagMode) {
      setFlags((f) => {
        const n = new Set(f);
        if (n.has(idx)) n.delete(idx); else n.add(idx);
        return n;
      });
      return;
    }
    if (flags.has(idx)) return;
    let mineSet = mines;
    if (!mineSet) {
      const safe = new Set([idx, ...mineNeighbors(idx)]);
      const spots = Array.from({ length: MINES_N * MINES_N }, (_, i) => i)
        .filter((i) => !safe.has(i));
      mineSet = new Set();
      while (mineSet.size < mineCount) {
        mineSet.add(spots[Math.floor(Math.random() * spots.length)] as number);
      }
      setMines(mineSet);
      startRef.current = performance.now();
    }
    if (mineSet.has(idx)) {
      setOver(true);
      setOpen((o) => new Set([...o, idx]));
      setMsg("地雷だ！ 爆発してしまった");
      finish(false, open.size);
      return;
    }
    const nextOpen = new Set(open);
    const stack = [idx];
    while (stack.length) {
      const cur = stack.pop() as number;
      if (nextOpen.has(cur) || mineSet.has(cur)) continue;
      nextOpen.add(cur);
      const near = mineNeighbors(cur).filter((n) => mineSet?.has(n)).length;
      if (near === 0) stack.push(...mineNeighbors(cur));
    }
    setOpen(nextOpen);
    const safeTotal = MINES_N * MINES_N - mineCount;
    if (nextOpen.size >= safeTotal) {
      setOver(true);
      setMsg("全部開けた！ クリア！");
      finish(true, nextOpen.size);
    } else {
      setMsg(`開けた ${nextOpen.size} / ${safeTotal}マス`);
    }
  };

  const hintIdx = power >= 2 && mines && !over
    ? Array.from({ length: MINES_N * MINES_N }, (_, i) => i)
        .find((i) => !open.has(i) && !mines.has(i) && !flags.has(i)) ?? -1
    : -1;
  const numColor = ["", "text-[#1565c0]", "text-[#2e7d32]", "text-[#c62828]",
    "text-[#6a1b9a]", "text-[#e65100]", "text-[#00838f]", "text-[#263238]", "text-[#616161]"];

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>マインスイーパー 地雷{mineCount}個</span>
        <span>旗 {flags.size}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mx-auto mt-3 grid max-w-[430px] grid-cols-8 gap-1 rounded-2xl p-2 ${perf ? "bg-[#cfd8dc]" : "bg-[#37474f]"}`}>
        {Array.from({ length: MINES_N * MINES_N }, (_, i) => {
          const isOpen = open.has(i);
          const isMine = mines?.has(i) ?? false;
          const near = mines ? mineNeighbors(i).filter((n) => mines.has(n)).length : 0;
          const showMine = over && isMine;
          return (
            <button
              key={i}
              type="button"
              aria-label={
                showMine ? "地雷"
                : isOpen ? near ? `開いたマス、周りに地雷${near}個` : "開いたマス、安全"
                : flags.has(i) ? "旗を立てたマス"
                : "閉じたマスを開ける"
              }
              disabled={over || isOpen}
              className={`flex aspect-square items-center justify-center rounded-lg font-black tabular-nums ${
                showMine ? "bg-[#c62828] text-white"
                : isOpen ? `${perf ? "bg-white" : "bg-[#eceff1]"} ${numColor[near] ?? ""}`
                : perf ? "bg-[#90a4ae] text-white" : "bg-[#607d8b] text-white"
              } ${i === hintIdx ? "ring-4 ring-[#66bb6a]" : ""} text-[1.1875rem]`}
              onClick={() => tap(i)}
            >
              {showMine ? "●" : isOpen ? (near || "") : flags.has(i) ? "⚑" : ""}
            </button>
          );
        })}
      </div>
      <Msg perf={perf}>{msg}</Msg>
      <button
        type="button"
        aria-pressed={flagMode}
        aria-label={flagMode ? "旗モードをやめて開けるモードにする" : "旗モードにする（タップで旗を立てる）"}
        className={`w-full rounded-2xl py-4 font-black ${
          flagMode ? "bg-[#c62828] text-white"
          : perf ? "bg-[#37474f] text-white" : "bg-white/15 text-white"
        } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
        onClick={() => setFlagMode((v) => !v)}
      >
        {flagMode ? "旗モード中（タップで旗）" : "旗モードにする"}
      </button>
    </div>
  );
}
