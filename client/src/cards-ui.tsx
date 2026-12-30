// 遊び広場 card & board games: スピード, 神経衰弱, 大富豪,
// ブラックジャック and リバーシ, all against the 機械.
// Same rules as the rest of the plaza — entry fee in,
// prize by score out, gear bought with coins makes the
// game a little kinder. Big cards, big text, flat shapes
// in light qualities.
import { useCallback, useEffect, useRef, useState } from "react";
import { fmtShort } from "./game";
import { speedPick } from "./ai";

export interface CardGameProps {
  light: boolean;
  perf: boolean;
  power: number;
  fee: number;
  onFinish: (score: number, ratio: number, note: string) => void;
}

const SUITS = ["♠", "♥", "♦", "♣"] as const;
const rankLabel = (r: number) =>
  r === 1 ? "A" : r === 11 ? "J" : r === 12 ? "Q" : r === 13 ? "K" : String(r);

interface Card { rank: number; suit: number; id: number }

function shuffledDeck(): Card[] {
  const deck: Card[] = [];
  let id = 0;
  for (let suit = 0; suit < 4; suit++)
    for (let rank = 1; rank <= 13; rank++) deck.push({ rank, suit, id: id++ });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = deck[i] as Card;
    deck[i] = deck[j] as Card;
    deck[j] = t;
  }
  return deck;
}

function PlayingCard(props: {
  card?: Card;
  faceDown?: boolean;
  selected?: boolean;
  glow?: boolean;
  small?: boolean;
  perf: boolean;
  label: string;
  onClick?: () => void;
}) {
  const { card, faceDown, selected, glow, small, perf } = props;
  const red = card && (card.suit === 1 || card.suit === 2);
  const inner = faceDown || !card ? (
    <span className={small ? "text-[1.25rem]" : "text-[1.625rem]"}>★</span>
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

// ---------- スピード ----------

const adjacent = (a: number, b: number) =>
  Math.abs(a - b) === 1 || (a === 1 && b === 13) || (a === 13 && b === 1);

export function SpeedGame({ perf, power, fee, onFinish }: CardGameProps) {
  const st = useRef((() => {
    const deck = shuffledDeck();
    return {
      myHand: deck.slice(0, 4),
      myDeck: deck.slice(5, 26),
      cpuHand: deck.slice(26, 30),
      cpuDeck: deck.slice(31, 52),
      piles: [deck[4] as Card, deck[30] as Card],
      played: 0,
      time: 0,
      cpuT: 0,
      stuckT: 0,
      done: false,
      msg: "場と1つ違いの数字をタップして出そう",
    };
  })());
  // the two pile starters came out of the decks
  const [, setTick] = useState(0);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  const end = useCallback((win: boolean) => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    const score = win
      ? 800 + Math.max(0, Math.round(300 - s.time * 3))
      : Math.min(500, s.played * 18);
    finishRef.current(score, score / 1050,
      win ? `勝った！${Math.round(s.time)}秒で出し切った` : "機械に出し切られた…");
  }, []);

  const playCard = useCallback((idx: number) => {
    const s = st.current;
    if (s.done) return;
    const card = s.myHand[idx];
    if (!card) return;
    const pileIdx = adjacent(card.rank, (s.piles[0] as Card).rank) ? 0
      : adjacent(card.rank, (s.piles[1] as Card).rank) ? 1 : -1;
    if (pileIdx < 0) {
      s.msg = `${rankLabel(card.rank)}は出せない。場と1つ違いの数字を出そう`;
      setTick((v) => v + 1);
      return;
    }
    s.piles[pileIdx] = card;
    s.myHand.splice(idx, 1);
    s.played += 1;
    const draw = s.myDeck.shift();
    if (draw) s.myHand.push(draw);
    s.stuckT = 0;
    s.msg = "出した！続けよう";
    if (s.myHand.length === 0 && s.myDeck.length === 0) end(true);
    setTick((v) => v + 1);
  }, [end]);

  useEffect(() => {
    const iv = window.setInterval(() => {
      const s = st.current;
      if (s.done) return;
      s.time += 0.1;
      s.cpuT += 0.1;
      const behind = s.cpuHand.length + s.cpuDeck.length >
        s.myHand.length + s.myDeck.length;
      const cpuInterval = (behind ? 1.18 : 1.5) / (1 + power * 0.32);
      let changed = false;
      if (s.cpuT >= cpuInterval) {
        s.cpuT = 0;
        const pick = speedPick({
          hand: s.cpuHand.map((c) => c.rank),
          piles: [(s.piles[0] as Card).rank, (s.piles[1] as Card).rank],
          myRemaining: s.myHand.length + s.myDeck.length,
          cpuRemaining: s.cpuHand.length + s.cpuDeck.length,
          power, rand: Math.random,
        });
        if (pick) {
          const idx = pick.handIdx;
          const card = s.cpuHand[idx] as Card;
          const pileIdx = pick.pileIdx;
          s.piles[pileIdx] = card;
          s.cpuHand.splice(idx, 1);
          const draw = s.cpuDeck.shift();
          if (draw) s.cpuHand.push(draw);
          s.stuckT = 0;
          changed = true;
          if (s.cpuHand.length === 0 && s.cpuDeck.length === 0) end(false);
        }
      }
      const iCan = s.myHand.some((c) =>
        adjacent(c.rank, (s.piles[0] as Card).rank) ||
        adjacent(c.rank, (s.piles[1] as Card).rank));
      const cpuCan = s.cpuHand.some((c) =>
        adjacent(c.rank, (s.piles[0] as Card).rank) ||
        adjacent(c.rank, (s.piles[1] as Card).rank));
      if (!iCan && !cpuCan && !s.done) {
        s.stuckT += 0.1;
        if (s.stuckT > 1.1) {
          // both stuck: flip fresh pile cards from the decks
          const a = s.myDeck.shift();
          const b = s.cpuDeck.shift();
          if (a) s.piles[0] = a;
          if (b) s.piles[1] = b;
          if (!a && !b) {
            end(s.myHand.length <= s.cpuHand.length);
          } else if (!a && s.myHand.length === 0) end(true);
          else if (!b && s.cpuHand.length === 0) end(false);
          s.msg = "両方出せないので場を流した";
          s.stuckT = 0;
          changed = true;
        }
      }
      if (s.time > 180 && !s.done)
        end(s.myHand.length + s.myDeck.length <
          s.cpuHand.length + s.cpuDeck.length);
      if (changed || Math.round(s.time * 10) % 10 === 0)
        setTick((v) => v + 1);
    }, 100);
    return () => window.clearInterval(iv);
  }, [power, end]);

  const s = st.current;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>スピード</span>
        <span>残り あなた{s.myHand.length + s.myDeck.length}枚</span>
        <span>機械{s.cpuHand.length + s.cpuDeck.length}枚</span>
        <span>{Math.floor(s.time)}秒</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
        <div className={`font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          機械の手札（山札{s.cpuDeck.length}枚）
        </div>
        <div className="mt-1.5 flex gap-1.5">
          {s.cpuHand.map((c) => (
            <PlayingCard key={c.id} faceDown small perf={perf} label="機械の手札" />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-4">
          {s.piles.map((c, i) => (
            <PlayingCard key={i} card={c} perf={perf} label={`場のカード${rankLabel(c.rank)}`} />
          ))}
        </div>
        <div className={`mt-3 font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          あなたの手札（山札{s.myDeck.length}枚）
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {s.myHand.map((c, i) => (
            <PlayingCard
              key={c.id} card={c} perf={perf}
              glow={power >= 2 && (adjacent(c.rank, (s.piles[0] as Card).rank) ||
                adjacent(c.rank, (s.piles[1] as Card).rank))}
              label={`${rankLabel(c.rank)}を出す`}
              onClick={() => playCard(i)}
            />
          ))}
        </div>
      </div>
      <Msg perf={perf}>{s.msg}</Msg>
    </div>
  );
}

// ---------- 神経衰弱 ----------

export function MemoryGame({ perf, power, fee, onFinish }: CardGameProps) {
  const st = useRef((() => {
    const ranks = [1, 3, 5, 7, 9, 11, 12, 13];
    const cards: Card[] = [];
    let id = 0;
    for (const r of ranks) {
      cards.push({ rank: r, suit: 0, id: id++ });
      cards.push({ rank: r, suit: 1, id: id++ });
    }
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = cards[i] as Card;
      cards[i] = cards[j] as Card;
      cards[j] = t;
    }
    return {
      cards,
      open: [] as number[],
      taken: cards.map(() => false),
      myPairs: 0,
      cpuPairs: 0,
      turn: "me" as "me" | "cpu",
      lock: false,
      seen: new Map<number, number>(), // card index -> rank
      done: false,
      msg: "カードを2枚めくろう",
    };
  })());
  const [, setTick] = useState(0);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const checkEnd = useCallback(() => {
    const s = st.current;
    if (s.myPairs + s.cpuPairs < 8 || s.done) return false;
    s.done = true;
    const win = s.myPairs > s.cpuPairs;
    const draw = s.myPairs === s.cpuPairs;
    const score = s.myPairs * 100 + (win ? 300 : draw ? 120 : 0);
    finishRef.current(score, score / 950,
      win ? `${s.myPairs}ペア取って勝った！`
        : draw ? `${s.myPairs}ペアで引き分け`
        : `${s.myPairs}ペア。機械の勝ち…`);
    return true;
  }, []);

  const cpuTurn = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    const closed = s.cards
      .map((_c, i) => i)
      .filter((i) => !s.taken[i] && !s.open.includes(i));
    if (closed.length < 2) return;
    // 機械 remembers seen cards, worse with better gear
    const trailing = s.cpuPairs < s.myPairs;
    const rememberP = Math.max(0.08,
      (trailing ? 0.86 : 0.68) / (1 + power * 0.5));
    let first = -1;
    let second = -1;
    const known = closed.filter((i) => s.seen.has(i));
    outer: for (const i of known) {
      for (const j of known) {
        if (j > i && s.seen.get(i) === s.seen.get(j) &&
            Math.random() < rememberP) {
          first = i; second = j;
          break outer;
        }
      }
    }
    if (first < 0) {
      first = closed[Math.floor(Math.random() * closed.length)] as number;
      const rank = (s.cards[first] as Card).rank;
      const mate = closed.find((i) =>
        i !== first && s.seen.get(i) === rank);
      second = mate !== undefined && Math.random() < rememberP
        ? mate
        : (closed.filter((i) => i !== first)[
            Math.floor(Math.random() * (closed.length - 1))] as number);
    }
    s.open = [first];
    s.seen.set(first, (s.cards[first] as Card).rank);
    setTick((v) => v + 1);
    later(() => {
      s.open = [first, second];
      s.seen.set(second, (s.cards[second] as Card).rank);
      setTick((v) => v + 1);
      later(() => {
        const a = s.cards[first] as Card;
        const b = s.cards[second] as Card;
        s.open = [];
        if (a.rank === b.rank) {
          s.taken[first] = true;
          s.taken[second] = true;
          s.cpuPairs += 1;
          s.msg = `機械が${rankLabel(a.rank)}のペアを取った`;
          setTick((v) => v + 1);
          if (!checkEnd()) later(cpuTurn, 650);
        } else {
          s.turn = "me";
          s.lock = false;
          s.msg = "機械は外した。あなたの番";
          setTick((v) => v + 1);
        }
      }, 950);
    }, 650);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [power, checkEnd]);

  const flip = (idx: number) => {
    const s = st.current;
    if (s.done || s.lock || s.turn !== "me" || s.taken[idx] ||
        s.open.includes(idx)) return;
    s.open.push(idx);
    s.seen.set(idx, (s.cards[idx] as Card).rank);
    if (s.open.length < 2) {
      setTick((v) => v + 1);
      return;
    }
    s.lock = true;
    const [i, j] = s.open as [number, number];
    const a = s.cards[i] as Card;
    const b = s.cards[j] as Card;
    setTick((v) => v + 1);
    later(() => {
      s.open = [];
      if (a.rank === b.rank) {
        s.taken[i] = true;
        s.taken[j] = true;
        s.myPairs += 1;
        s.lock = false;
        s.msg = `${rankLabel(a.rank)}のペアを取った！もう一度めくれる`;
        setTick((v) => v + 1);
        checkEnd();
      } else {
        s.turn = "cpu";
        s.msg = "外れた。機械の番";
        setTick((v) => v + 1);
        later(cpuTurn, 600);
      }
    }, power >= 3 ? 1250 : 950);
  };

  const s = st.current;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>神経衰弱</span>
        <span>あなた{s.myPairs}ペア</span>
        <span>機械{s.cpuPairs}ペア</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mt-3 grid grid-cols-4 justify-items-center gap-2 rounded-2xl p-3 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
        {s.cards.map((c, i) =>
          s.taken[i] ? (
            <div key={c.id} className="h-20 w-14 rounded-xl border-2 border-dashed border-[#90a4ae]/50" aria-hidden />
          ) : (
            <PlayingCard
              key={c.id} card={c} perf={perf}
              faceDown={!s.open.includes(i)}
              glow={power >= 4 && s.open.length === 1 &&
                !s.open.includes(i) &&
                (s.cards[s.open[0] as number] as Card).rank === c.rank}
              label={s.open.includes(i) ? `${rankLabel(c.rank)}` : `${i + 1}番のカードをめくる`}
              onClick={() => flip(i)}
            />
          ),
        )}
      </div>
      <Msg perf={perf}>{s.msg}</Msg>
    </div>
  );
}

// ---------- 大富豪 ----------

const daifugoStrength = (rank: number, revolution: boolean) => {
  const base = rank === 1 ? 14 : rank === 2 ? 15 : rank;
  return revolution ? 18 - base : base;
};

export function DaifugoGame({ perf, power, fee, onFinish }: CardGameProps) {
  const st = useRef((() => {
    let deck = shuffledDeck();
    // better gear: re-deal until the player's hand is kind
    for (let tries = 0; tries < power * 4; tries++) {
      const mine = deck.filter((_, i) => i % 3 === 0);
      const strong = mine.filter((c) => c.rank === 2 || c.rank === 1).length;
      if (strong >= 2) break;
      deck = shuffledDeck();
    }
    const hands: Card[][] = [[], [], []];
    deck.forEach((c, i) => (hands[i % 3] as Card[]).push(c));
    const sortHand = (h: Card[]) =>
      h.sort((a, b) => daifugoStrength(a.rank, false) - daifugoStrength(b.rank, false));
    hands.forEach(sortHand);
    return {
      hands,
      field: [] as Card[],
      fieldBy: -1,
      turn: 0,
      passes: 0,
      revolution: false,
      selected: new Set<number>(),
      finished: [] as number[],
      lock: false,
      done: false,
      msg: "あなたの番。好きなカードを出そう（3が一番弱く、2が一番強い）",
    };
  })());
  const [, setTick] = useState(0);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const activePlayers = () => {
    const s = st.current;
    return [0, 1, 2].filter((p) => !s.finished.includes(p));
  };

  const endGame = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    const place = s.finished.indexOf(0) + 1;
    const score = place === 1 ? 900 : place === 2 ? 550 : 200;
    finishRef.current(score, score / 950,
      place === 1 ? "大富豪になった！"
        : place === 2 ? "2位で上がった" : "大貧民…次こそ");
  }, []);

  const advance = useCallback((from: number) => {
    const s = st.current;
    if (s.done) return;
    const active = activePlayers();
    if (active.length <= 1) {
      if (active[0] !== undefined) s.finished.push(active[0]);
      endGame();
      return;
    }
    let next = from;
    do { next = (next + 1) % 3; } while (s.finished.includes(next));
    s.turn = next;
    setTick((v) => v + 1);
    if (next !== 0) later(() => cpuPlay(next), 800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endGame]);

  const applyPlay = useCallback((player: number, cards: Card[]) => {
    const s = st.current;
    s.hands[player] = (s.hands[player] as Card[])
      .filter((c) => !cards.some((x) => x.id === c.id));
    const who = player === 0 ? "あなた" : `機械${player}`;
    if (cards.length >= 4) {
      s.revolution = !s.revolution;
      s.msg = `${who}が${cards.length}枚出しで革命！強さが逆転した`;
    }
    if ((s.hands[player] as Card[]).length === 0) {
      s.finished.push(player);
      s.msg = `${who}が上がった！（${s.finished.length}位）`;
      s.field = [];
      s.fieldBy = -1;
      s.passes = 0;
      setTick((v) => v + 1);
      if (activePlayers().length <= 1) {
        const last = activePlayers()[0];
        if (last !== undefined) s.finished.push(last);
        later(endGame, 700);
        return;
      }
      later(() => advance(player), 700);
      return;
    }
    if (cards[0]?.rank === 8) {
      s.field = [];
      s.fieldBy = -1;
      s.passes = 0;
      s.msg = `${who}の8切り！場が流れて、もう一度${who}の番`;
      setTick((v) => v + 1);
      if (player !== 0) later(() => cpuPlay(player), 800);
      else { s.turn = 0; }
      return;
    }
    s.field = cards;
    s.fieldBy = player;
    s.passes = 0;
    if (cards.length < 4)
      s.msg = `${who}が${rankLabel((cards[0] as Card).rank)}を${cards.length}枚出した`;
    setTick((v) => v + 1);
    later(() => advance(player), 450);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [advance, endGame]);

  const applyPass = useCallback((player: number) => {
    const s = st.current;
    const who = player === 0 ? "あなた" : `機械${player}`;
    s.passes += 1;
    const others = activePlayers().filter((p) => p !== s.fieldBy).length;
    if (s.field.length > 0 && s.passes >= others) {
      const leader = s.fieldBy;
      s.field = [];
      s.fieldBy = -1;
      s.passes = 0;
      s.msg = "場が流れた";
      setTick((v) => v + 1);
      if (!s.finished.includes(leader)) {
        s.turn = leader;
        setTick((v) => v + 1);
        if (leader !== 0) later(() => cpuPlay(leader), 800);
      } else {
        later(() => advance(leader), 500);
      }
      return;
    }
    s.msg = `${who}はパス`;
    setTick((v) => v + 1);
    later(() => advance(player), 450);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [advance]);

  const cpuPlay = useCallback((player: number) => {
    const s = st.current;
    if (s.done || s.finished.includes(player)) return;
    const hand = s.hands[player] as Card[];
    const byRank = new Map<number, Card[]>();
    for (const c of hand) {
      const arr = byRank.get(c.rank) ?? [];
      arr.push(c);
      byRank.set(c.rank, arr);
    }
    const need = s.field.length;
    const fieldStr = need
      ? daifugoStrength((s.field[0] as Card).rank, s.revolution) : -1;
    const options: Card[][] = [];
    for (const [rank, cards] of byRank) {
      const str = daifugoStrength(rank, s.revolution);
      if (need === 0) {
        // lead with the weakest group, whole group if small
        options.push(cards.slice(0, Math.min(cards.length, 3)));
      } else if (cards.length >= need && str > fieldStr) {
        options.push(cards.slice(0, need));
      }
    }
    // score every legal play: finishing first, then
    // blocking a player about to go out, 8-cut to keep
    // the lead, revolution only from a weak long hand,
    // and saving 2s/8s while the hand is still long
    const foeMin = Math.min(...[0, 1, 2]
      .filter((p) => p !== player && !s.finished.includes(p))
      .map((p) => (s.hands[p] as Card[]).length));
    const weakHand = hand.filter((c) =>
      daifugoStrength(c.rank, s.revolution) <= 7).length;
    const scored = options.map((cards) => {
      const rank = (cards[0] as Card).rank;
      const str = daifugoStrength(rank, s.revolution);
      let score = -str * 2 - cards.length;
      if (cards.length === hand.length) score += 1000;
      if (foeMin <= 2 && need > 0) score += str * 6;
      if (rank === 8 && hand.length > 3) score -= 14;
      if (rank === 8 && hand.length <= 3) score += 18;
      if (cards.length >= 4)
        score += weakHand >= hand.length * 0.6 ? 26 : -30;
      if (rank === 2 && hand.length > need + 2) score -= 22;
      if (need === 0 && cards.length >= 2) score += cards.length * 3;
      score += Math.random() * 3;
      return { cards, score };
    }).sort((a, b) => b.score - a.score);
    const choice = scored[0]?.cards;
    const passValue = foeMin <= 2 ? -60 : need > 0 ? -18 : -999;
    if (!choice || (scored[0] as { score: number }).score < passValue) {
      applyPass(player);
      return;
    }
    applyPlay(player, choice);
  }, [applyPass, applyPlay]);

  const myPlay = () => {
    const s = st.current;
    if (s.done || s.turn !== 0) return;
    const cards = (s.hands[0] as Card[]).filter((c) => s.selected.has(c.id));
    if (cards.length === 0) {
      s.msg = "出すカードを選んでね";
      setTick((v) => v + 1);
      return;
    }
    if (!cards.every((c) => c.rank === (cards[0] as Card).rank)) {
      s.msg = "同じ数字のカードだけ一緒に出せる";
      setTick((v) => v + 1);
      return;
    }
    if (s.field.length > 0) {
      if (cards.length !== s.field.length) {
        s.msg = `場は${s.field.length}枚。同じ枚数で出そう`;
        setTick((v) => v + 1);
        return;
      }
      if (daifugoStrength((cards[0] as Card).rank, s.revolution) <=
          daifugoStrength((s.field[0] as Card).rank, s.revolution)) {
        s.msg = "場より強いカードを出そう";
        setTick((v) => v + 1);
        return;
      }
    }
    s.selected.clear();
    applyPlay(0, cards);
  };

  const s = st.current;
  const myTurn = s.turn === 0 && !s.done;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>大富豪{s.revolution ? "（革命中）" : ""}</span>
        <span>機械1 {s.hands[1]?.length}枚</span>
        <span>機械2 {s.hands[2]?.length}枚</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
        <div className={`font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          場{s.fieldBy >= 0 ? `（${s.fieldBy === 0 ? "あなた" : `機械${s.fieldBy}`}が出した）` : ""}
        </div>
        <div className="mt-1.5 flex min-h-20 flex-wrap items-center gap-1.5">
          {s.field.length === 0 ? (
            <span className={`font-black ${perf ? "text-[1.125rem] text-[#102027]" : "text-[1rem]"}`}>
              場は空。好きなカードを出せる
            </span>
          ) : s.field.map((c) => (
            <PlayingCard key={c.id} card={c} perf={perf} label={`場の${rankLabel(c.rank)}`} />
          ))}
        </div>
        <div className={`mt-2 font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          あなたの手札（{s.hands[0]?.length}枚）タップで選ぶ
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5 pt-3">
          {(s.hands[0] as Card[]).map((c) => (
            <PlayingCard
              key={c.id} card={c} small perf={perf}
              selected={s.selected.has(c.id)}
              label={`${rankLabel(c.rank)}${s.selected.has(c.id) ? "（選択中）" : "を選ぶ"}`}
              onClick={() => {
                if (!myTurn) return;
                if (s.selected.has(c.id)) s.selected.delete(c.id);
                else s.selected.add(c.id);
                setTick((v) => v + 1);
              }}
            />
          ))}
        </div>
      </div>
      <Msg perf={perf}>{s.msg}</Msg>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="選んだカードを出す"
          disabled={!myTurn}
          className={`flex-1 rounded-2xl py-4 font-black text-white ${
            myTurn ? "bg-[#2e7d32]" : "bg-[#90a4ae]"
          } ${perf ? "text-[1.5rem]" : "text-[1.3125rem]"}`}
          onClick={myPlay}
        >
          出す
        </button>
        <button
          type="button"
          aria-label="パスする"
          disabled={!myTurn || s.field.length === 0}
          className={`flex-1 rounded-2xl py-4 font-black ${
            myTurn && s.field.length > 0
              ? perf ? "bg-[#37474f] text-white" : "bg-white/15 text-white"
              : "bg-[#90a4ae] text-white"
          } ${perf ? "text-[1.5rem]" : "text-[1.3125rem]"}`}
          onClick={() => { s.selected.clear(); applyPass(0); }}
        >
          パス
        </button>
      </div>
    </div>
  );
}

// ---------- ブラックジャック ----------

const bjValue = (cards: Card[]) => {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += Math.min(10, c.rank);
    if (c.rank === 1) aces += 1;
  }
  while (aces > 0 && total + 10 <= 21) {
    total += 10;
    aces -= 1;
  }
  return total;
};

export function BlackjackGame({ perf, power, fee, onFinish }: CardGameProps) {
  const st = useRef({
    points: 1000,
    round: 1,
    deck: shuffledDeck(),
    mine: [] as Card[],
    dealer: [] as Card[],
    phase: "bet" as "bet" | "play" | "wait" | "dealer" | "result" | "done",
    bet: 100,
    msg: "1回戦。賭け点を選んでカードを配ろう",
  });
  const [, setTick] = useState(0);
  const [betText, setBetText] = useState("");
  const [betError, setBetError] = useState("");
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const deal = (bet: number) => {
    const s = st.current;
    if (s.phase !== "bet") return;
    s.bet = Math.min(bet, s.points);
    s.points -= s.bet;
    if (s.deck.length < 15) s.deck = shuffledDeck();
    s.mine = [s.deck.shift() as Card, s.deck.shift() as Card];
    s.dealer = [s.deck.shift() as Card, s.deck.shift() as Card];
    s.phase = "play";
    s.msg = bjValue(s.mine) === 21
      ? "ブラックジャック！スタンドで確定しよう"
      : "引くか、止めるか決めよう";
    setTick((v) => v + 1);
  };

  const settle = useCallback(() => {
    const s = st.current;
    // round 58: settle exactly once per round. Rapid
    // hit/stand/double presses used to queue several
    // settle timers while the phase still read "play",
    // and each one added the gain again.
    if (s.phase === "result" || s.phase === "done") return;
    const mine = bjValue(s.mine);
    const dealer = bjValue(s.dealer);
    const bonus = 1 + power * 0.07;
    // a plain win pays 1.9x gross (2026-12-22
    // measurement: at 2.3x a basic-strategy round
    // returned ~1.11x the stake; 1.9x lands near
    // 0.95x, and the 3.2x blackjack stays)
    let gain = 0;
    let note = "";
    if (mine > 21) {
      note = `バースト！${mine}で負け`;
    } else if (dealer > 21) {
      gain = Math.round(s.bet * 1.9 * bonus);
      note = `ディーラーがバースト（${dealer}）！勝ち`;
    } else if (mine === 21 && s.mine.length === 2 && dealer !== 21) {
      gain = Math.round(s.bet * 3.2 * bonus);
      note = "ブラックジャックで勝ち！";
    } else if (mine > dealer) {
      gain = Math.round(s.bet * 1.9 * bonus);
      note = `${mine}対${dealer}で勝ち！`;
    } else if (mine === dealer) {
      gain = s.bet;
      note = `${mine}対${dealer}で引き分け`;
    } else {
      note = `${mine}対${dealer}で負け`;
    }
    s.points += gain;
    s.phase = "result";
    s.msg = `${note}（持ち点${s.points}）`;
    setTick((v) => v + 1);
    later(() => {
      if (s.round >= 5 || s.points <= 0) {
        s.phase = "done";
        const score = Math.max(0, s.points);
        finishRef.current(score, score / 1100,
          score >= 1600 ? `持ち点${score}で大勝ち！`
            : score >= 1000 ? `持ち点${score}で勝ち越し`
            : `持ち点${score}で終わった`);
      } else {
        s.round += 1;
        s.phase = "bet";
        s.mine = [];
        s.dealer = [];
        s.msg = `${s.round}回戦。賭け点を選ぼう`;
        setTick((v) => v + 1);
      }
    }, 1600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [power]);

  const dealerPlay = useCallback(() => {
    const s = st.current;
    if (s.phase !== "play" && s.phase !== "wait") return;
    s.phase = "dealer";
    s.msg = "ディーラーの番";
    setTick((v) => v + 1);
    const step = () => {
      if (bjValue(s.dealer) < 17) {
        s.dealer.push(s.deck.shift() as Card);
        setTick((v) => v + 1);
        later(step, 650);
      } else {
        settle();
      }
    };
    later(step, 650);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settle]);

  const hit = () => {
    const s = st.current;
    if (s.phase !== "play") return;
    s.mine.push(s.deck.shift() as Card);
    if (bjValue(s.mine) > 21) {
      s.phase = "wait";
      s.msg = "バーストした…";
      setTick((v) => v + 1);
      later(settle, 800);
    } else if (bjValue(s.mine) === 21) {
      s.phase = "wait";
      setTick((v) => v + 1);
      later(dealerPlay, 500);
    } else {
      setTick((v) => v + 1);
    }
  };

  const doubleDown = () => {
    const s = st.current;
    if (s.phase !== "play" || s.mine.length !== 2 || s.points < s.bet) return;
    s.points -= s.bet;
    s.bet *= 2;
    s.mine.push(s.deck.shift() as Card);
    s.phase = "wait";
    setTick((v) => v + 1);
    later(() => {
      if (bjValue(s.mine) > 21) settle();
      else dealerPlay();
    }, 700);
  };

  const s = st.current;
  const myVal = bjValue(s.mine);
  const bustP = s.phase === "play"
    ? Math.round(100 * [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10]
        .filter((v) => myVal + v > 21).length / 13)
    : 0;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ブラックジャック {s.round}回戦 / 5回戦</span>
        <span>持ち点 {s.points}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1]" : "bg-white/10"}`}>
        <div className={`font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          ディーラー{s.phase === "dealer" || s.phase === "result"
            ? `（${bjValue(s.dealer)}）` : ""}
        </div>
        <div className={`mt-1.5 flex flex-wrap gap-1.5 ${s.dealer.length ? "min-h-20" : ""}`}>
          {s.dealer.map((c, i) => (
            <PlayingCard
              key={c.id} card={c} perf={perf}
              faceDown={i === 1 && s.phase === "play"}
              label={i === 1 && s.phase === "play" ? "伏せられたカード" : `ディーラーの${rankLabel(c.rank)}`}
            />
          ))}
        </div>
        <div className={`mt-2 font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem]"}`}>
          あなた{s.mine.length ? `（${myVal}）` : ""}
          {s.phase === "play" && power >= 1 ? ` ・ 引くとバースト${bustP}%` : ""}
          {s.phase === "play" && power >= 2
            ? myVal >= 17 ? " ・ おすすめはスタンド" : " ・ おすすめはヒット"
            : ""}
        </div>
        <div className={`mt-1.5 flex flex-wrap gap-1.5 ${s.mine.length ? "min-h-20" : ""}`}>
          {s.mine.map((c) => (
            <PlayingCard key={c.id} card={c} perf={perf} label={`あなたの${rankLabel(c.rank)}`} />
          ))}
        </div>
      </div>
      <Msg perf={perf}>{s.msg}</Msg>
      <p className={`mb-2 font-bold ${perf ? "text-[1rem]" : "text-[0.9062rem]"} opacity-85`}>
        勝ちは賭け点の1.9倍、ブラックジャックは3.2倍、引き分けは賭け点が戻る
      </p>
      {s.phase === "bet" && (
        <div className="flex flex-wrap gap-2">
          <span className="flex w-full flex-wrap items-center gap-1.5">
            <input
              type="text" inputMode="numeric"
              aria-label="賭け点を直接入力（1点以上、持ち点まで）"
              placeholder="賭け点 例 37"
              value={betText}
              onChange={(e) => { setBetText(e.target.value); setBetError(""); }}
              className={`h-11 min-w-0 flex-1 rounded-full px-3.5 font-black tabular-nums outline-none ${
                perf
                  ? "bg-[#eceff1] text-[1.0625rem] text-[#102027] ring-2 ring-[#102027]/30"
                  : "bg-black/40 text-[1rem] text-white ring-1 ring-white/35 placeholder:text-white/45"
              }`}
            />
            <button
              type="button"
              aria-label="入力した賭け点で配る"
              className={`rounded-2xl bg-[#6a1b9a] px-5 py-3 font-black text-white ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}
              onClick={() => {
                const t = betText.replace(/[,，\s]/g, "");
                const v = Number(t);
                if (!/^\d+$/.test(t) || !(v >= 1))
                  setBetError("賭け点は1点以上の数字で入れてね");
                else if (v > s.points)
                  setBetError(`持ち点を超えている（持ち点 ${s.points}点）`);
                else { setBetError(""); deal(v); }
              }}
            >
              賭けて配る
            </button>
            {betError && (
              <span className="w-full font-black text-[#ef9a9a]" role="alert">
                {betError}
              </span>
            )}
          </span>
          {[50, 100, 200].map((b) => (
            <button
              key={b}
              type="button"
              aria-label={`${b}点賭けて配る`}
              disabled={s.points < b}
              className={`flex-1 rounded-2xl py-4 font-black text-white ${
                s.points < b ? "bg-[#90a4ae]" : "bg-[#6a1b9a]"
              } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
              onClick={() => deal(b)}
            >
              {b}点賭ける
            </button>
          ))}
        </div>
      )}
      {s.phase === "play" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button" aria-label="カードを1枚引く（ヒット）"
            className={`flex-1 rounded-2xl bg-[#0277bd] py-4 font-black text-white ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
            onClick={hit}
          >
            ヒット
          </button>
          <button
            type="button" aria-label="引かずに止める（スタンド）"
            className={`flex-1 rounded-2xl bg-[#2e7d32] py-4 font-black text-white ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
            onClick={dealerPlay}
          >
            スタンド
          </button>
          <button
            type="button" aria-label="賭け点を倍にして1枚だけ引く（ダブルダウン）"
            disabled={s.mine.length !== 2 || s.points < s.bet}
            className={`flex-1 rounded-2xl py-4 font-black text-white ${
              s.mine.length === 2 && s.points >= s.bet ? "bg-[#c62828]" : "bg-[#90a4ae]"
            } ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}
            onClick={doubleDown}
          >
            ダブル
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- リバーシ ----------

const REV_N = 6;
type Disc = 0 | 1 | 2; // 0 empty, 1 player, 2 cpu

function reversiFlips(board: Disc[], idx: number, who: Disc): number[] {
  if (board[idx] !== 0) return [];
  const x = idx % REV_N;
  const y = Math.floor(idx / REV_N);
  const foe = who === 1 ? 2 : 1;
  const flips: number[] = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const line: number[] = [];
    let cx = x + dx;
    let cy = y + dy;
    while (cx >= 0 && cx < REV_N && cy >= 0 && cy < REV_N &&
           board[cy * REV_N + cx] === foe) {
      line.push(cy * REV_N + cx);
      cx += dx;
      cy += dy;
    }
    if (line.length > 0 && cx >= 0 && cx < REV_N && cy >= 0 && cy < REV_N &&
        board[cy * REV_N + cx] === who)
      flips.push(...line);
  }
  return flips;
}

export function ReversiGame({ perf, power, fee, onFinish }: CardGameProps) {
  const st = useRef((() => {
    const board = Array.from({ length: REV_N * REV_N }, () => 0 as Disc);
    board[2 * REV_N + 2] = 2;
    board[2 * REV_N + 3] = 1;
    board[3 * REV_N + 2] = 1;
    board[3 * REV_N + 3] = 2;
    return {
      board,
      turn: 1 as Disc,
      lock: false,
      done: false,
      msg: "光っている場所に置ける。角を取ると強い",
    };
  })());
  const [, setTick] = useState(0);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const legal = (who: Disc) =>
    st.current.board
      .map((_, i) => i)
      .filter((i) => reversiFlips(st.current.board, i, who).length > 0);

  const endGame = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    const mine = s.board.filter((d) => d === 1).length;
    const cpu = s.board.filter((d) => d === 2).length;
    const score = mine * 20 + (mine > cpu ? 300 : mine === cpu ? 120 : 0);
    finishRef.current(score, score / 950,
      mine > cpu ? `${mine}対${cpu}で勝った！`
        : mine === cpu ? `${mine}対${cpu}で引き分け`
        : `${mine}対${cpu}で負けた…`);
  }, []);

  const place = useCallback((idx: number, who: Disc) => {
    const s = st.current;
    const flips = reversiFlips(s.board, idx, who);
    if (flips.length === 0) return;
    s.board[idx] = who;
    for (const f of flips) s.board[f] = who;
    const next = (who === 1 ? 2 : 1) as Disc;
    const nextLegal = s.board
      .map((_, i) => i)
      .filter((i) => reversiFlips(s.board, i, next).length > 0);
    const myLegal = s.board
      .map((_, i) => i)
      .filter((i) => reversiFlips(s.board, i, who).length > 0);
    if (nextLegal.length === 0 && myLegal.length === 0) {
      setTick((v) => v + 1);
      later(endGame, 700);
      return;
    }
    if (nextLegal.length === 0) {
      s.msg = next === 1 ? "置ける場所がないのでパス。機械が続ける"
        : "機械は置けないのでパス。もう一度あなたの番";
      s.turn = who;
      setTick((v) => v + 1);
      if (who === 2) later(cpuMove, 750);
      return;
    }
    s.turn = next;
    s.msg = next === 1 ? "あなたの番" : "機械の番";
    setTick((v) => v + 1);
    if (next === 2) later(cpuMove, 750);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endGame]);

  const cpuMove = useCallback(() => {
    const s = st.current;
    if (s.done) return;
    const moves = s.board
      .map((_, i) => i)
      .filter((i) => reversiFlips(s.board, i, 2).length > 0);
    if (moves.length === 0) return;
    const corner = (i: number) =>
      i === 0 || i === REV_N - 1 ||
      i === REV_N * (REV_N - 1) || i === REV_N * REV_N - 1;
    const nearCorner = (i: number) => {
      const x = i % REV_N; const y = Math.floor(i / REV_N);
      return (x <= 1 || x >= REV_N - 2) && (y <= 1 || y >= REV_N - 2) &&
        !corner(i);
    };
    const empties = s.board.filter((d) => d === 0).length;
    const ranked = moves.map((m) => {
      const flips = reversiFlips(s.board, m, 2);
      const after = [...s.board];
      after[m] = 2;
      for (const f of flips) after[f] = 2;
      const foeMoves = after.filter((_, i) =>
        reversiFlips(after, i, 1).length > 0).length;
      const myNext = after.filter((_, i) =>
        reversiFlips(after, i, 2).length > 0).length;
      const endgame = empties <= 10;
      let score = (endgame ? flips.length * 3 : flips.length * 0.7) +
        (corner(m) ? 26 : 0) -
        (nearCorner(m) && !corner(m) ? 9 : 0) -
        foeMoves * 1.6 + myNext * 0.5 +
        Math.random() * (1 + power * 0.8);
      if (foeMoves === 0) score += 14; // opponent passes
      return { m, score };
    }).sort((a, b) => b.score - a.score);
    const mistake = Math.random() < Math.min(0.4, power * 0.05);
    const choice = (mistake && ranked.length > 1
      ? ranked[1] : ranked[0])?.m ?? (moves[0] as number);
    place(choice, 2);
  }, [place, power]);

  const s = st.current;
  const myLegal = s.turn === 1 && !s.done ? legal(1) : [];
  const bestMove = power >= 1 && myLegal.length > 0
    ? myLegal.reduce((best, i) =>
        reversiFlips(s.board, i, 1).length >
        reversiFlips(s.board, best, 1).length ? i : best, myLegal[0] as number)
    : -1;
  const mine = s.board.filter((d) => d === 1).length;
  const cpu = s.board.filter((d) => d === 2).length;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>リバーシ</span>
        <span>あなた ●{mine}</span>
        <span>機械 ○{cpu}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-3 grid w-full max-w-[420px] grid-cols-6 gap-1 rounded-2xl p-2 ${
          perf ? "bg-[#2e7d32]" : "bg-[#1b5e20]"
        }`}
        role="grid"
        aria-label="リバーシの盤。光っている場所をタップして石を置く"
      >
        {s.board.map((d, i) => {
          const can = myLegal.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={!can}
              aria-label={
                d === 1 ? "あなたの石" : d === 2 ? "機械の石"
                : can ? `${Math.floor(i / REV_N) + 1}行${(i % REV_N) + 1}列に置く`
                : "空きマス"
              }
              className={`flex aspect-square items-center justify-center rounded-lg ${
                perf ? "bg-[#43a047]" : "bg-[#2e7d32]"
              } ${can ? "ring-4 ring-[#ffd54f]" : ""} ${
                i === bestMove ? "ring-[#66bb6a]" : ""
              }`}
              onClick={() => place(i, 1)}
            >
              {d !== 0 && (
                <span
                  className={`block h-[78%] w-[78%] rounded-full ${
                    d === 1 ? "bg-[#212121]" : "bg-white"
                  } ${perf ? "ring-2 ring-black/30" : ""}`}
                />
              )}
              {d === 0 && can && (
                <span className="block h-[30%] w-[30%] rounded-full bg-[#ffd54f]/80" />
              )}
            </button>
          );
        })}
      </div>
      <Msg perf={perf}>{s.msg}</Msg>
    </div>
  );
}
