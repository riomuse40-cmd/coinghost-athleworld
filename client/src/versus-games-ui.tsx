// 遊び広場 勝負アリーナ: eight head-to-head games against
// a 機械 that actually plays — connect-four reads ahead,
// the air-hockey keeper tracks the puck, the pitcher mixes
// pitch types, the PK keeper learns your favourite side,
// the boxer telegraphs and guards, billiards is real ball
// physics, slalom is steering against rising speed, and
// hit-and-blow is a deduction race against a solver. Same
// plaza rules as the rest: entry fee in (log space, so any
// purse can stake), prize by score out, coin-bought gear
// helps a little and survives rebirth, rival + rating on
// top. Graphics are rich by default (gradients, glow,
// particles, impact popups); 軽量 drops particles and
// shadows, パフォーマンス is flat shapes and big text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmtShort } from "./game";
import { stageFinish, stageHitRing, stageShadow } from "./mini-stage";
import type { CardGameProps } from "./cards-ui";
import {
boxAnswerCost, boxAnswerMul, boxBreakdown, boxFeintChance,
boxGuardChance,
boxMood, boxMoodMods, boxReadFresh, boxRepeatStreak,
BOX_MOOD_NAME, type BoxAnswer, type BoxMood,
hockeyFeintChance, hockeyMood, hockeyMoodMods, hockeyReadFresh,
hockeyReadMods, HOCKEY_MOOD_NAME, HOCKEY_SHOT_NAME,
HOCKEY_WALL_BOOST,
type HockeyMood, type HockeyRead, type HockeyShotKind,
} from "./adapt-core";
import {
airHockeyPlan, boxerPlan, hitBlowPick, hockeyAim, keeperChoice,
pitcherChoice, type HockeyAimKind,
} from "./ai";
import {
BATTING_PITCHERS, BATTING_UPGRADES, battingArmMul, battingCoreSec,
battingConvertScore, battingEyeTell, battingFocusMul, battingHarvestMul,
battingShardGain, battingStepSec, battingUpgradeCost, battingUpgradeText,
battingTarget, battingBallRate, battingDurMul, battingReadMul,
battingWindowMul,
PK_KEEPERS, PK_UPGRADES, pkTarget, pkReach, pkReadMul, pkReact,
pkFeintWeak, pkConvertScore, pkStreakScore, pkStreakShardBonus,
PK_SHIN_SCORE_DIVISOR, PK_SHIN_SHARD_MUL,
pkShardGain, pkUpgradeCost, pkUpgradeText,
pkAccuracyMul, pkPowerReachMul, pkReadHint, pkFeintMul, pkFocusMul,
pkHarvestMul, playDepthStage, playDepthDifficulty,
playDepthPoints, type PkKeeperDef,
type BattingPitchKind, type BattingPitcherDef,
HOCKEY_OPPONENTS, HOCKEY_UPGRADES, hockeyAimErr, hockeyCalmMul,
hockeyErr, hockeyFeint, hockeyGuardNarrow, hockeyHarvestMul,
hockeyRead, hockeyReadSec, hockeyReactSec, hockeyConvertScore,
hockeyStreakScore, hockeyStreakShardBonus,
HOCKEY_SHIN_SCORE_DIVISOR, HOCKEY_SHIN_SHARD_MUL,
hockeyShardGain, hockeyShotMul, hockeySizeBonus, hockeySpeed,
hockeyUpgradeCost, hockeyUpgradeText, hockeyWall,
type HockeyOpponentDef,
BOXING_OPPONENTS, BOXING_UPGRADES, boxingChinBonus, boxingFistMul,
boxingFootSec, boxingHarvestMul, boxingLungBonus, boxingRecoverHeal,
boxingRawScore, boxingConvertScore, boxingShardGain, boxingStreakScore,
boxingStreakShardBonus, BOXING_STREAK_HEAL, BOXING_SHIN_SCORE_DIVISOR,
BOXING_SHIN_SHARD_MUL, boxingUpgradeCost, boxingUpgradeText,
type BoxingOpponentDef,
} from "./play";

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[20px] text-[#102027]"
          : "mini-hud bg-white/12 text-[18px] text-white"
      }`}
      role="status"
    >
      {props.children}
    </div>
  );
}

function Msg(props: { perf: boolean; children: ReactNode }) {
  return (
    <p
      key={String(props.children)}
      className={`mt-2 text-center font-black ${
        props.perf ? "text-[20px] text-[#102027]" : "mini-msg text-[18px] text-white"
      }`}
      role="status"
    >
      {props.children}
    </p>
  );
}

const btnCls = (perf: boolean, active = false) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    active
      ? "bg-[#f9a825] text-[#263238]"
      : perf
        ? "bg-[#102027] text-[21px] text-white"
        : "bg-white/15 text-[19px] text-white"
  } ${perf ? "text-[21px]" : "text-[19px]"}`;

const W = 720;
const H = 420;

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string; size: number;
}
interface Popup {
  x: number; y: number; text: string; color: string;
  life: number; size: number;
}
function burst(
  parts: Particle[], x: number, y: number, color: string,
  n: number, speed = 260,
) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    parts.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0, max: 0.5 + Math.random() * 0.6,
      color, size: 3 + Math.random() * 5,
    });
  }
}
function drawFx(
  ctx: CanvasRenderingContext2D, parts: Particle[],
  popups: Popup[], dt: number, perf = true,
) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i] as Particle;
    p.life += dt;
    if (p.life >= p.max) { parts.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    ctx.globalAlpha = 1 - p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i] as Popup;
    p.life += dt;
    if (p.life >= 1.1) { popups.splice(i, 1); continue; }
    const t = p.life / 1.1;
    const scale = p.life < 0.16 ? 0.6 + (p.life / 0.16) * 0.55 : 1.15 - t * 0.15;
    stageHitRing(ctx, p.x, p.y, p.life / 0.45, p.color, perf);
    ctx.globalAlpha = 1 - t * t;
    ctx.font = `900 ${Math.round(p.size * scale)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(16,24,40,0.85)";
    ctx.strokeText(p.text, p.x, p.y - t * 46);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - t * 46);
  }
  ctx.globalAlpha = 1;
}

// ---------- 星屑四目並べ ----------

type C4Cell = 0 | 1 | 2; // 0 empty, 1 player, 2 cpu
const C4_COLS = 7;
const C4_ROWS = 6;

function c4DropRow(board: C4Cell[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--)
    if (board[r * C4_COLS + col] === 0) return r;
  return -1;
}
function c4Winner(board: C4Cell[]): C4Cell {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++) {
      const v = board[r * C4_COLS + c] as C4Cell;
      if (v === 0) continue;
      for (const [dc, dr] of dirs) {
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS ||
            board[rr * C4_COLS + cc] !== v) { ok = false; break; }
        }
        if (ok) return v;
      }
    }
  return 0;
}
function c4WinCells(board: C4Cell[]): number[] {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++) {
      const v = board[r * C4_COLS + c] as C4Cell;
      if (v === 0) continue;
      for (const [dc, dr] of dirs) {
        const cells = [r * C4_COLS + c];
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS ||
            board[rr * C4_COLS + cc] !== v) { ok = false; break; }
          cells.push(rr * C4_COLS + cc);
        }
        if (ok) return cells;
      }
    }
  return [];
}
function c4ScoreWindow(win: C4Cell[], me: C4Cell): number {
  const foe: C4Cell = me === 2 ? 1 : 2;
  const mine = win.filter((v) => v === me).length;
  const theirs = win.filter((v) => v === foe).length;
  const empty = win.filter((v) => v === 0).length;
  if (mine === 4) return 100000;
  if (theirs === 4) return -100000;
  if (mine === 3 && empty === 1) return 120;
  if (theirs === 3 && empty === 1) return -140;
  if (mine === 2 && empty === 2) return 14;
  if (theirs === 2 && empty === 2) return -12;
  return 0;
}
function c4Eval(board: C4Cell[], me: C4Cell): number {
  let score = 0;
  for (let r = 0; r < C4_ROWS; r++)
    if (board[r * C4_COLS + 3] === me) score += 6;
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++)
      for (const [dc, dr] of dirs) {
        const win: C4Cell[] = [];
        let ok = true;
        for (let k = 0; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS) {
            ok = false; break;
          }
          win.push(board[rr * C4_COLS + cc] as C4Cell);
        }
        if (ok) score += c4ScoreWindow(win, me);
      }
  return score;
}
function c4Minimax(
  board: C4Cell[], depth: number, alpha: number, beta: number,
  maximizing: boolean,
): number {
  const win = c4Winner(board);
  if (win === 2) return 1000000 + depth * 1000;
  if (win === 1) return -1000000 - depth * 1000;
  const valid = [3, 2, 4, 1, 5, 0, 6].filter(
    (c) => c4DropRow(board, c) >= 0);
  if (depth === 0 || valid.length === 0) return c4Eval(board, 2);
  if (maximizing) {
    let best = -Infinity;
    for (const c of valid) {
      const r = c4DropRow(board, c);
      board[r * C4_COLS + c] = 2;
      best = Math.max(best, c4Minimax(board, depth - 1, alpha, beta, false));
      board[r * C4_COLS + c] = 0;
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const c of valid) {
    const r = c4DropRow(board, c);
    board[r * C4_COLS + c] = 1;
    best = Math.min(best, c4Minimax(board, depth - 1, alpha, beta, true));
    board[r * C4_COLS + c] = 0;
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}
function c4BestCol(board: C4Cell[], forPlayer: boolean): number {
  const valid = [3, 2, 4, 1, 5, 0, 6].filter(
    (c) => c4DropRow(board, c) >= 0);
  let bestCol = valid[0] ?? 3;
  let bestVal = forPlayer ? Infinity : -Infinity;
  for (const c of valid) {
    const r = c4DropRow(board, c);
    board[r * C4_COLS + c] = forPlayer ? 1 : 2;
    const v = c4Minimax(board, 5, -Infinity, Infinity, forPlayer);
    board[r * C4_COLS + c] = 0;
    if (forPlayer ? v < bestVal : v > bestVal) {
      bestVal = v;
      bestCol = c;
    }
  }
  return bestCol;
}

// Columns ranked best-first for the machine, so a gear-
// bought mistake is the second-best move, never a random
// throw that misses a win or a block outright.
function c4RankedCols(board: C4Cell[]): number[] {
  const scored: { c: number; v: number }[] = [];
  for (let c = 0; c < C4_COLS; c++) {
    const r = c4DropRow(board, c);
    if (r < 0) continue;
    board[r * C4_COLS + c] = 2;
    const v = c4Winner(board) === 2 ? 1e9
      : c4Minimax(board, 5, -Infinity, Infinity, true);
    board[r * C4_COLS + c] = 0;
    scored.push({ c, v });
  }
  return scored.sort((a, b) => b.v - a.v).map((s) => s.c);
}

export function Connect4Game({ perf, power, fee, onFinish }: CardGameProps) {
  const [board, setBoard] = useState<C4Cell[]>(
    () => Array.from({ length: C4_COLS * C4_ROWS }, () => 0 as C4Cell));
  const [turn, setTurn] = useState<"me" | "cpu" | "done">("me");
  const [msg, setMsg] = useState("列をタップして石を落とそう。先に4つ並べたら勝ち");
  const [lastIdx, setLastIdx] = useState(-1);
  const doneRef = useRef(false);
  const movesRef = useRef(0);

  const finish = (result: "win" | "lose" | "draw", b: C4Cell[]) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setTurn("done");
    const stones = b.filter((v) => v === 1).length;
    // losing used to score ~440, which the old reward
    // curve turned into 2.83x the fee. A loss now scores
    // ~220 (well under break-even); winning still jumps.
    const score = result === "win"
      ? 900 + Math.max(0, 21 - movesRef.current) * 18 + power * 30
      : result === "draw" ? 500
      : 120 + stones * 10;
    setMsg(result === "win" ? "4つ並んだ！勝ち！"
      : result === "draw" ? "引き分け！" : "機械が4つ並べた…");
    window.setTimeout(() => {
      onFinish(score, Math.min(1, score / 1400),
        `四目並べ ${result === "win" ? "勝ち" : result === "draw" ? "引き分け" : "負け"} ${score}点`);
    }, 1100);
  };

  const drop = (col: number) => {
    if (turn !== "me" || doneRef.current) return;
    const row = c4DropRow(board, col);
    if (row < 0) { setMsg("選んだ列はもういっぱい"); return; }
    const b = [...board];
    b[row * C4_COLS + col] = 1;
    movesRef.current += 1;
    setBoard(b);
    setLastIdx(row * C4_COLS + col);
    if (c4Winner(b) === 1) { finish("win", b); return; }
    if (b.every((v) => v !== 0)) { finish("draw", b); return; }
    setTurn("cpu");
    setMsg("機械が考えている…");
    window.setTimeout(() => {
      if (doneRef.current) return;
      const valid = [0, 1, 2, 3, 4, 5, 6].filter(
        (c) => c4DropRow(b, c) >= 0);
      const ranked = c4RankedCols([...b]);
      const blunder = Math.random() < Math.min(0.55, power * 0.045);
      const cpuCol = (blunder && ranked.length > 1
        ? ranked[1] : ranked[0]) ?? valid[0] ?? 3;
      const cr = c4DropRow(b, cpuCol);
      const b2 = [...b];
      if (cr >= 0) b2[cr * C4_COLS + cpuCol] = 2;
      setBoard(b2);
      setLastIdx(cr * C4_COLS + cpuCol);
      if (c4Winner(b2) === 2) { finish("lose", b2); return; }
      if (b2.every((v) => v !== 0)) { finish("draw", b2); return; }
      setTurn("me");
      setMsg("あなたの番。4つ並べよう");
    }, 420);
  };

  const hintCol = power >= 2 && turn === "me" && !doneRef.current
    ? c4BestCol([...board], true) : -1;
  const winCells = c4WinCells(board);
  // threat warning: a column where 機械 wins next move
  const threatCol = turn === "me" && winCells.length === 0
    ? [0, 1, 2, 3, 4, 5, 6].find((c) => {
        const r = c4DropRow(board, c);
        if (r < 0) return false;
        const b = [...board];
        b[r * C4_COLS + c] = 2;
        return c4Winner(b) === 2;
      }) ?? -1
    : -1;

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>四目並べ</span>
        <span>あなた ●金</span>
        <span>機械 ●赤</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-2 max-w-[560px] rounded-3xl p-3 ${
          perf ? "bg-[#eceff1]" : "bg-gradient-to-b from-[#1565c0] to-[#0d2b5c]"
        }`}
      >
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: C4_COLS }, (_, c) => (
            <button
              key={c}
              type="button"
              aria-label={`${c + 1}列目に石を落とす${c === hintCol ? "（おすすめ）" : ""}`}
              disabled={turn !== "me"}
              className={`rounded-xl py-1.5 font-black active:scale-95 disabled:opacity-60 ${
                c === hintCol
                  ? "bg-[#69f0ae] text-[#102027]"
                  : perf ? "bg-white text-[#102027]" : "bg-white/18 text-white"
              } ${perf ? "text-[20px]" : "text-[18px]"}`}
              onClick={() => drop(c)}
            >
              ▼
            </button>
          ))}
          {board.map((v, i) => {
            return (
              <div
                key={`${i}-${v}`}
                className={`flex aspect-square items-center justify-center rounded-full font-black ${
                  perf ? "text-[26px]" : "text-[24px]"
                } ${
                  v === 1
                    ? perf ? "bg-[#f9a825] text-white"
                      : "bg-[radial-gradient(circle_at_35%_30%,#fff59d,#f9a825_55%,#e65100)] text-white"
                    : v === 2
                      ? perf ? "bg-[#e53935] text-white"
                        : "bg-[radial-gradient(circle_at_35%_30%,#ffcdd2,#e53935_55%,#8e0000)] text-white"
                      : perf ? "bg-white"
                        : "bg-[#0a1f42]"
                } ${i === lastIdx && v !== 0 && !perf ? "stone-drop ring-4 ring-white" : ""} ${winCells.includes(i) ? "ring-4 ring-[#ffd54f] scale-110" : ""}`}
              >
                {v === 0 ? "" : "★"}
              </div>
            );
          })}
        </div>
      </div>
      <Msg perf={perf}>{msg}
        {threatCol >= 0 ? `（警告：${threatCol + 1}列目を止めないと機械が勝つ）` : ""}
        {hintCol >= 0 ? `（緑の▼がおすすめ）` : ""}
      </Msg>
    </div>
  );
}

// ---------- 星屑エアホッケー ----------
// First to five goals against a ladder of eight named
// opponents, each on a named table. The old single keeper
// was judged too strong for a first match: the ladder now
// starts with a slow, honest keeper whose guard stands
// well off the puck's true crossing, and climbs to
// opponents who feint, bank shots off the wall, change
// shot speed, shade the guard toward the player's
// favourite side, and sit deep or press by habit. The
// plan refresh interval is the reaction time: a beginner
// opponent re-plans a third of a second late, a legend
// almost at once. Beating an opponent opens the next
// table; every win teaches the beaten opponent (faster
// mallet, smaller errors, quicker reaction, more feints
// and bank shots). Matches carry home 氷の星屑 for
// permanent hockey upgrades that survive rebirth.

interface HockeyProps extends CardGameProps {
  muted: boolean;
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
}

type HockeyMode = "single" | "streak" | "shin";
const HOCKEY_MODES: {
  id: HockeyMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだ相手と先に5点勝負。勝てば次の相手と台が開く" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で相手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で氷の星屑が増え、倒した相手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの相手限定。再戦学習が一段進んだ条件で戦い、氷の星屑は1.5倍。得点は正規化される" },
];

export function AirHockeyGame(props: HockeyProps) {
  const { light, perf, power, fee, muted } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<
    "select" | "match" | "choice">("select");
  const [mode, setMode] = useState<HockeyMode>("single");
  const [curTier, setCurTier] = useState(1);
  const [matchKey, setMatchKey] = useState(0);
  const [choice, setChoice] = useState<{
    wins: number; shards: number; nextName: string;
  } | null>(null);
  const runRef = useRef({
    mode: "single" as HockeyMode, wins: 0,
    beaten: [] as number[], scores: [] as number[],
    shards: 0, bankGoals: 0, bestWinSec: 0,
  });
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.hockeyBestTier + 1)));
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [msg, setMsg] = useState("相手を選んで試合を始めよう");
  const [hud, setHud] = useState({
    me: 0, cpu: 0, time: 75, shards: 0, mood: "calm" as HockeyMood,
  });
  const doneRef = useRef(false);
  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;
  // local mirror so a purchase shows at once even while
  // the plaza session keeps the props it opened with;
  // the min/max merge stays correct if props do refresh
  const [spent, setSpent] = useState(0);
  const [bought, setBought] = useState<Record<string, number>>({});
  const baseShardsRef = useRef(props.hockeyShards);
  const shards = Math.max(0, Math.min(
    props.hockeyShards, baseShardsRef.current - spent));
  const levels: Record<string, number> = {};
  for (const def of HOCKEY_UPGRADES)
    levels[def.id] = Math.max(
      props.hockeyUpgrades[def.id] ?? 0, bought[def.id] ?? 0);
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  const unlockedTier = Math.min(8, props.hockeyBestTier + 1);
  const selOpp = HOCKEY_OPPONENTS[tier - 1] as HockeyOpponentDef;
  const selWins = props.hockeyTierWins[String(tier)] ?? 0;
  const selBeaten = tier <= props.hockeyBestTier;
  const effMode: HockeyMode =
    mode === "shin" && !selBeaten ? "single" : mode;
  const sRef = useRef({
    puckX: W / 2, puckY: H / 2, vx: 180, vy: 260,
    meX: W / 2, meY: H - 70, mePX: W / 2, mePY: H - 70,
    cpuX: W / 2, cpuY: 70, cpuPX: W / 2, cpuPY: 70,
    me: 0, cpu: 0,
    end: 0, freezeUntil: 0, shake: 0, startAt: 0,
    lastTouchAt: 0, serveSide: 1, stallResets: 0,
    cornerEscapes: 0, wasCorner: false,
    cpuAnchorX: W / 2, cpuAnchorY: 70, cpuAnchorAt: 0,
    escapeUntil: 0, finishAt: 0,
    opponent: HOCKEY_OPPONENTS[0] as HockeyOpponentDef,
    errSeed: 0, planX: W / 2, planY: 72, planPress: 1,
    planSpeedMul: 1, planAt: 0, habit: 0,
    aimKind: "direct" as HockeyAimKind,
    aimX: W / 2, aimY: H, fakeX: W / 2, fakeY: H,
    aimSpeedMul: 1, aimChosen: false, feintUntil: 0,
    lastTouch: "" as "" | "me" | "cpu",
    wallAfterTouch: false, bankGoals: 0, malletTravel: 0,
    meFlashAt: -9999, cpuFlashAt: -9999,
    saveAt: -9999, saveX: 0, saveY: 0, saveMine: false,
    goalAt: -9999, goalMine: false, hitAt: -9999,
    hitX: 0, hitY: 0, hitHard: 0,
    trail: [] as { x: number; y: number }[],
    // reading / feint / charge / mood (adapt-core)
    read: hockeyReadFresh() as HockeyRead,
    mood: "calm" as HockeyMood,
    cpuTouches: 0, concededStreak: 0,
    feintReadyAt: 0, feintCommitUntil: 0, feintCommitX: W / 2,
    chargeUntil: 0, chargeReadyAt: 0, recoverUntil: 0,
    readBoostUntil: 0, lastShotAt: -9999,
    doFeint: undefined as (() => void) | undefined,
    doCharge: undefined as (() => void) | undefined,
    lastHitSoundAt: 0, lastWallSoundAt: 0,
    parts: [] as Particle[], popups: [] as Popup[],
    keys: new Set<string>(),
  });

  const startBout = (boutTier: number) => {
    const s = sRef.current;
    const opp = HOCKEY_OPPONENTS[boutTier - 1] as HockeyOpponentDef;
    s.opponent = opp;
    s.me = 0;
    s.cpu = 0;
    s.bankGoals = 0;
    s.malletTravel = 0;
    s.habit = 0;
    s.read = hockeyReadFresh();
    s.mood = "calm";
    s.cpuTouches = 0;
    s.concededStreak = 0;
    s.feintReadyAt = 0;
    s.feintCommitUntil = 0;
    s.chargeUntil = 0;
    s.chargeReadyAt = 0;
    s.recoverUntil = 0;
    s.readBoostUntil = 0;
    s.lastShotAt = -9999;
    s.aimChosen = false;
    s.lastTouch = "";
    s.wallAfterTouch = false;
    s.finishAt = 0;
    s.puckX = W / 2;
    s.puckY = H / 2;
    s.vx = 122;
    s.vy = 260;
    s.meX = W / 2;
    s.meY = H - 70;
    s.mePX = s.meX;
    s.mePY = s.meY;
    s.cpuX = W / 2;
    s.cpuY = opp.guardY;
    s.cpuPX = s.cpuX;
    s.cpuPY = s.cpuY;
    s.parts = [];
    s.popups = [];
    s.trail = [];
    doneRef.current = false;
    setCurTier(boutTier);
    setMatchKey((k) => k + 1);
    setHud({ me: 0, cpu: 0, time: 75, shards: 0, mood: "calm" });
    setMsg(`${opp.title} ${opp.name} との試合。先に5点取ろう`);
    setScreen("match");
  };

  const startMatch = () => {
    runRef.current = {
      mode: effMode, wins: 0, beaten: [], scores: [],
      shards: 0, bankGoals: 0, bestWinSec: 0,
    };
    setChoice(null);
    startBout(tier);
  };

  // 勝ち抜き挑戦の精算: 勝った試合の平均得点に連勝ボーナスを
  // 足す。負けた試合は半分の重みで混ざるので、切り上げずに
  // 負けると得点も下がる
  const settleStreak = () => {
    const run = runRef.current;
    const shards = run.shards + hockeyStreakShardBonus(run.wins);
    const won = run.scores.slice(0, run.wins);
    const lost = run.scores.slice(run.wins);
    const score = hockeyStreakScore(
      won, lost.length ? (lost[0] as number) : null);
    const top = run.beaten.length ? Math.max(...run.beaten) : 0;
    props.onHockeyRun(shards, top, run.bestWinSec, {
      beatenTiers: run.beaten, streakWins: run.wins,
    });
    onFinishRef.current(score, Math.min(1, score / 1400),
      `エアホッケー勝ち抜き挑戦 ${run.wins}連勝` +
      `（壁反射ゴール${run.bankGoals}回・氷の星屑+${shards}個） ${score}点`);
  };

  useEffect(() => {
    if (screen !== "match") return;
    const s = sRef.current;
    const opp = s.opponent;
    const up = levelsRef.current;
    const runMode = runRef.current.mode;
    const rematchLv = (props.hockeyTierWins[String(opp.tier)] ?? 0) +
      (runMode === "shin" ? 1 : 0);
    const upTotalNow = HOCKEY_UPGRADES.reduce(
      (a, def) => a + (up[def.id] ?? 0), 0);
    const meR = 30 + Math.min(11, power) +
      hockeySizeBonus(up["size"] ?? 0);
    const cpuR = opp.malletR;
    const goalHalfTop = opp.goalHalf;
    const goalHalfBottom = Math.max(56,
      opp.goalHalf - hockeyGuardNarrow(up["guard"] ?? 0));
    const cpuSpeed = hockeySpeed(opp.speed, rematchLv) *
      (1 - Math.min(0.18, power * 0.016)) *
      hockeyCalmMul(up["calm"] ?? 0);
    const errAmp = hockeyErr(opp.err, rematchLv);
    const aimErrAmp = hockeyAimErr(opp.aimErr, rematchLv);
    const reactSec = hockeyReactSec(opp.reactSec, rematchLv);
    const feintP = hockeyFeint(opp.feint, rematchLv);
    const wallP = hockeyWall(opp.wall, rematchLv);
    const readStrength = hockeyRead(opp.read, rematchLv);
    const readSkillEff = Math.min(1.15,
      opp.readSkill + rematchLv * 0.05);
    const effMeR = (nowMs: number) => Math.max(18, meR
      - (nowMs < s.chargeUntil ? 7 : 0)
      - (nowMs < s.recoverUntil ? 6 : 0));
    s.doFeint = () => {
      const nowMs = performance.now();
      if (doneRef.current || nowMs < s.feintReadyAt) return;
      s.feintReadyAt = nowMs + 4000;
      s.read.feints += 1;
      const chance = hockeyFeintChance(s.read, readSkillEff);
      if (Math.random() < chance) {
        s.read.feintStreak = 0;
        // guard commits to the habitual shot side
        const last = s.read.shots[s.read.shots.length - 1];
        const side = last === "left" ? -1 : last === "right" ? 1
          : s.meX <= W / 2 ? -1 : 1;
        s.feintCommitX = W / 2 + side * (opp.goalHalf - 24);
        s.feintCommitUntil = nowMs + 650;
        s.popups.push({
          x: s.cpuX, y: s.cpuY + 54, size: 32, text: "釣れた！",
          color: "#ffd54f", life: 0,
        });
        setMsg("フェイントが決まった。守りが寄っているうちに反対へ打とう");
      } else {
        s.read.feintStreak += 1;
        s.readBoostUntil = nowMs + 3000;
        s.popups.push({
          x: s.cpuX, y: s.cpuY + 54, size: 30, text: "読まれた",
          color: "#ef9a9a", life: 0,
        });
        setMsg("フェイントを読まれた。守りの読みが鋭くなっている");
      }
    };
    s.doCharge = () => {
      const nowMs = performance.now();
      if (doneRef.current || nowMs < s.chargeReadyAt ||
          nowMs < s.chargeUntil) return;
      s.chargeUntil = nowMs + 2500;
      s.popups.push({
        x: s.meX, y: s.meY - 52, size: 30, text: "溜め打ち構え",
        color: "#ffd54f", life: 0,
      });
      setMsg("溜め打ちの構え。マレットは小さいが次の一打が速い");
    };
    const shotMulUp = hockeyShotMul(up["shot"] ?? 0);
    const harvestMul = hockeyHarvestMul(up["harvest"] ?? 0);
    const readSec = hockeyReadSec(up["read"] ?? 0);
    const gauss = () =>
      (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
    s.errSeed = gauss();
    s.planAt = 0;
    s.startAt = performance.now();
    s.end = s.startAt + 75000 + 1400;
    s.freezeUntil = s.startAt + 1400;
    s.lastTouchAt = s.freezeUntil;
    s.cpuAnchorAt = s.startAt;
    // live-verification hook, same precedent as the main
    // game's window hook: lets a probe park the puck in
    // the corner and watch the opponent free it
    (window as unknown as Record<string, unknown>).__airHockey = s;
    s.popups.push({
      x: W / 2, y: H / 2, size: 46, text: "いくよ！",
      color: "#ffd54f", life: 0,
    });

    let audio: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (
      freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0,
    ) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(
            slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const noise = (dur: number, gain: number, freq: number) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start(); src.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    // generated BGM: a bright rink groove that quickens
    // with the opponent's tier and when trailing. 軽量
    // keeps bass + kick only; パフォーマンス and the
    // overall mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [110, 0, 110, 0, 130.8, 0, 110, 0,
        98, 0, 98, 0, 146.8, 0, 130.8, 0];
      const arp = [440, 554.4, 659.3, 880, 659.3, 554.4, 440, 554.4];
      const note = (
        freq: number, at: number, dur: number, gain: number,
        type: OscillatorType,
      ) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const bpm = 104 + opp.tier * 4 + (s.me < s.cpu ? 6 : 0);
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current) {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.92, 0.085, "triangle");
            if (!light && i % 2 === 0)
              note(arp[(stepIdx >> 1) % 8] as number,
                nextAt, stepDur * 0.8, 0.02, "square");
            if (i % 4 === 0) note(65, nextAt, 0.12, 0.085, "sine");
            if (i % 2 === 1 && !light)
              note(7000, nextAt, 0.03, 0.006, "square");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();

    const shardsNow = (win: boolean) => Math.floor(
      hockeyShardGain(opp.tier, win, s.me, s.bankGoals) *
      harvestMul * (runMode === "shin" ? HOCKEY_SHIN_SHARD_MUL : 1));
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.me > s.cpu;
      // how much the mallet actually travelled: a still
      // mallet's fluked goals settle at a quarter value
      // in a loss, a played match at full value
      const activity = Math.min(1, s.malletTravel / 2400);
      let score = hockeyConvertScore(
        s.me, s.cpu, opp.tier, upTotalNow, power, s.bankGoals,
        activity);
      if (runMode === "shin")
        score = Math.round(score / HOCKEY_SHIN_SCORE_DIVISOR);
      const shards = shardsNow(win);
      const elapsed = Math.max(0,
        (performance.now() - s.startAt) / 1000);
      if (runMode === "streak") {
        const run = runRef.current;
        run.scores.push(score);
        run.shards += shards;
        run.bankGoals += s.bankGoals;
        if (win && (run.bestWinSec <= 0 || elapsed < run.bestWinSec))
          run.bestWinSec = elapsed;
        if (win) {
          run.wins += 1;
          run.beaten.push(opp.tier);
          if (opp.tier < 8) {
            const next = HOCKEY_OPPONENTS[opp.tier] as
              HockeyOpponentDef;
            setChoice({
              wins: run.wins,
              shards: run.shards + hockeyStreakShardBonus(run.wins),
              nextName: `${next.title} ${next.name}`,
            });
            setScreen("choice");
            return;
          }
        }
        settleStreak();
        return;
      }
      props.onHockeyRun(shards, win ? opp.tier : 0,
        win ? elapsed : 0,
        runMode === "shin" && win
          ? { shinTier: opp.tier } : undefined);
      onFinishRef.current(score, Math.min(1, score / 1400),
        `${note}${runMode === "shin" ? "真剣勝負 " : " "}` +
        `${opp.title} ${opp.name} に${win ? "勝ち" : s.me === s.cpu ? "引き分け" : "負け"}` +
        `（${s.me}-${s.cpu}・壁反射ゴール${s.bankGoals}回・氷の星屑+${shards}個） ${score}点`);
    };
    // One serve shape for goals, a stopped or lost puck,
    // and the no-touch仕切り直し: centre ice, angled at a
    // goal edge (alternating sides) so a motionless mallet
    // at centre cannot dead-block every restart, with a
    // short freeze and a fresh no-touch clock.
    const serve = (now: number, vy: number, note?: string) => {
      s.puckX = W / 2;
      s.puckY = H / 2;
      s.vx = s.serveSide * 122;
      s.vy = vy;
      s.serveSide = -s.serveSide;
      s.freezeUntil = now + 700;
      s.lastTouchAt = s.freezeUntil;
      s.wasCorner = false;
      s.trail = [];
      s.aimChosen = false;
      s.lastTouch = "";
      s.wallAfterTouch = false;
      s.errSeed = gauss();
      if (note) s.popups.push({
        x: W / 2, y: H / 2 - 64, size: 34, text: note,
        color: "#b3e5fc", life: 0,
      });
    };
    const goal = (mine: boolean, now: number) => {
      if (s.finishAt) return; // decided: no goals past 5
      if (mine) { s.me += 1; s.concededStreak = 0; }
      else { s.cpu += 1; s.concededStreak += 1; }
      s.shake = 9;
      s.goalAt = now;
      s.goalMine = mine;
      const bank = mine && s.lastTouch === "me" && s.wallAfterTouch;
      if (bank) s.bankGoals += 1;
      if (!light) burst(s.parts, W / 2, mine ? 26 : H - 26,
        mine ? "#ffd54f" : "#ef5350", 42, 340);
      s.popups.push({
        x: W / 2, y: H / 2, size: 54,
        text: bank ? "壁反射ゴール！" : mine ? "ゴール！" : "入れられた…",
        color: mine ? "#ffd54f" : "#ef9a9a", life: 0,
      });
      setMsg(mine
        ? `${s.me}-${s.cpu}。あと${Math.max(0, 5 - s.me)}点で勝ち`
        : `${s.me}-${s.cpu}。守り直そう`);
      if (mine) {
        tone(784, 0.16, 0.09, "square");
        tone(1047, 0.24, 0.09, "square");
        noise(0.9, 0.07, 900);
      } else {
        tone(330, 0.2, 0.08, "square", 196);
      }
      serve(now, mine ? 270 : -270);
      s.freezeUntil = now + 800;
      s.lastTouchAt = s.freezeUntil;
      // finish is decided in the match loop, not a wall
      // timer: a slow or backgrounded frame can no longer
      // let the score run past 5 before the match ends
      if ((s.me >= 5 || s.cpu >= 5) && !s.finishAt)
        s.finishAt = now + 900;
    };
    // 壁反射ショット: the portrait rink's long side walls
    // are the player's own lane — an attacking puck that
    // banks off one keeps its angle and gains speed
    // instead of losing it. Only the player's shot boosts;
    // the opponent's wall play stays plain physics, and
    // repeating the bank is still read by the guard.
    let lastWallBoostAt = -9999;
    const wallBoost = (nowMs: number) => {
      if (s.lastTouch !== "me" || s.vy >= -60) return;
      const sp = Math.hypot(s.vx, s.vy);
      const boosted = Math.min(1080, sp * HOCKEY_WALL_BOOST);
      if (sp > 0 && boosted > sp) {
        s.vx *= boosted / sp;
        s.vy *= boosted / sp;
      }
      if (nowMs - lastWallBoostAt > 900) {
        lastWallBoostAt = nowMs;
        s.popups.push({
          x: s.puckX < W / 2 ? 84 : W - 84, y: s.puckY,
          size: 30, text: "壁で加速！", color: "#80deea", life: 0,
        });
        if (!light) burst(s.parts, s.puckX, s.puckY, "#80deea", 16, 260);
        tone(980, 0.1, 0.06, "square", 1470);
      }
    };
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const step = () => {
      const now = performance.now();
      // physics substeps: a slow frame (weak device, a
      // backgrounded tab returning) advances the match by
      // the real elapsed time in <=1/60 slices instead of
      // the old 33ms cap, under which the wall-clock timer
      // ran out while the puck moved in slow motion and
      // even an idle opponent never got scored on
      const dtRaw = Math.max(0, Math.min(4, (now - last) / 1000));
      last = now;
      const subSteps = Math.max(1, Math.ceil(dtRaw / (1 / 60)));
      const dt = dtRaw / subSteps;
      const left = Math.max(0, (s.end - now) / 1000);
      if (s.finishAt && now >= s.finishAt && !doneRef.current) {
        finish("エアホッケー");
        return;
      }
      if (left <= 0 && !doneRef.current) { finish("エアホッケー時間切れ"); return; }
      for (let si = 0; si < subSteps; si++) {
        const nowS = now - (subSteps - 1 - si) * dt * 1000;
        if (s.finishAt && nowS >= s.finishAt) break;
        // sanitize before anything reads the puck: a lost
        // (non-finite / out-of-rink) puck used to poison
        // the opponent target with NaN and wedge the
        // mallet for the rest of the match
        if (!Number.isFinite(s.puckX + s.puckY + s.vx + s.vy) ||
            s.puckX < -80 || s.puckX > W + 80 ||
            s.puckY < -80 || s.puckY > H + 80) {
          s.stallResets += 1;
          serve(nowS, 320, "仕切り直し");
        }
        if (!Number.isFinite(s.cpuX + s.cpuY)) {
          s.cpuX = W / 2;
          s.cpuY = opp.guardY;
          s.cpuPX = s.cpuX;
          s.cpuPY = s.cpuY;
        }
        // keyboard paddle
        const kSpeed = 620 * dt;
        if (s.keys.has("left")) s.meX -= kSpeed;
        if (s.keys.has("right")) s.meX += kSpeed;
        if (s.keys.has("up")) s.meY -= kSpeed;
        if (s.keys.has("down")) s.meY += kSpeed;
        s.meX = Math.max(meR, Math.min(W - meR, s.meX));
        s.meY = Math.max(H / 2 + meR * 0.4, Math.min(H - meR, s.meY));
        // pointer drags teleport the mallet; the velocity
        // fed into a hit is capped at a fast real swing, so
        // a one-frame jump across the rink cannot impart a
        // phantom 10000px/s shove (the puck cap hid the
        // size, not the direction distortion)
        // mallet travel for the settlement activity
        // factor, capped per frame so one pointer jump
        // cannot fake a played match
        s.malletTravel += Math.min(40,
          Math.hypot(s.meX - s.mePX, s.meY - s.mePY));
        let meVX = dt > 0 ? (s.meX - s.mePX) / dt : 0;
        let meVY = dt > 0 ? (s.meY - s.mePY) / dt : 0;
        const meSp = Math.hypot(meVX, meVY);
        if (meSp > 1200) { meVX *= 1200 / meSp; meVY *= 1200 / meSp; }
        s.mePX = s.meX;
        s.mePY = s.meY;
        // opponent: guard the goal, chase when the puck is
        // on the opponent side, strike through it toward
        // the player's goal. The target is re-planned only
        // every reactSec (the reaction time) and always
        // clamped inside the opponent half with a margin,
        // so the mallet can never be ordered into a corner
        // it cannot leave. When the puck is pinned in the
        // wall band on the opponent side, chasing it only
        // wedges it harder between mallet and wall (the
        // reported corner stall): the opponent instead
        // backs off toward centre ice and lets the puck's
        // own bounce — plus the wall-cushion nudge below —
        // bring it back into play, then intercepts.
        const pr = 15;
        const puckThreat = s.vy < 0 && s.puckY < H * 0.62;
        const inWallBand = s.puckY < H / 2 &&
          (s.puckY < cpuR + pr + 26 || s.puckX < cpuR + pr + 10 ||
            s.puckX > W - cpuR - pr - 10);
        if (inWallBand && !s.wasCorner) s.cornerEscapes += 1;
        s.wasCorner = inWallBand;
        if (nowS >= s.planAt) {
          // reading + mood: guard habit is smoothed, the
          // shot history shades the guard and shrinks its
          // error on repeats, anger/fatigue/caution move
          // speed, error and depth (adapt-core)
          s.read.guardSide = s.read.guardSide * 0.92 +
            ((s.meX - W / 2) / (W / 2)) * 0.08;
          s.read.guardDepth = s.read.guardDepth * 0.92 +
            Math.max(0, Math.min(1,
              (H - 46 - s.meY) / (H / 2 - 46))) * 0.08;
          const moodNow = hockeyMood({
            me: s.me, cpu: s.cpu, leftSec: left,
            cpuTouches: s.cpuTouches,
            concededStreak: s.concededStreak,
          });
          if (moodNow !== s.mood) {
            s.mood = moodNow;
            if (moodNow !== "calm") s.popups.push({
              x: W / 2, y: 86, size: 34,
              text: `${opp.name}は${HOCKEY_MOOD_NAME[moodNow]}`,
              color: moodNow === "anger" ? "#ef9a9a" : "#b3e5fc",
              life: 0,
            });
          }
          const moodMods = hockeyMoodMods(s.mood);
          const readMods = hockeyReadMods(s.read, readSkillEff);
          s.planAt = nowS + reactSec * moodMods.reactMul * 1000;
          const plan = airHockeyPlan({
            puckX: s.puckX, puckY: s.puckY, vx: s.vx, vy: s.vy,
            meX: s.meX, me: s.me, cpu: s.cpu,
            leftSec: left, width: W, height: H,
            guardBaseY: Math.max(46, opp.guardY +
              readMods.guardYAdd + moodMods.guardYAdd),
            pressBase: opp.press * readMods.pressMul *
              moodMods.pressMul,
            errSeed: s.errSeed,
            err: errAmp * readMods.errMul * moodMods.errMul *
              (nowS < s.readBoostUntil ? 0.8 : 1),
            habitSide: s.habit, read: readStrength,
          });
          let tx = plan.guardX + readMods.guardShiftX;
          let ty = plan.guardY;
          let speedMul = moodMods.speedMul;
          if (inWallBand) {
            tx = W / 2 + (s.puckX - W / 2) * 0.42;
            ty = 122;
          } else if (s.puckY < H / 2) {
            if (puckThreat) {
              tx = plan.guardX + readMods.guardShiftX;
              ty = Math.max(cpuR + 8,
                Math.min(plan.guardY + 26, s.puckY - 20));
            } else {
              // attack: one aim decision per possession —
              // direct at the far edge, a bank off the
              // wall, a soft tap, or a feint that lines up
              // on one edge and strikes at the other
              if (!s.aimChosen) {
                const aim = hockeyAim({
                  puckX: s.puckX, puckY: s.puckY, meX: s.meX,
                  goalHalf: goalHalfBottom, width: W, height: H,
                  feint: Math.min(0.65, feintP *
                    (s.mood === "anger" ? 1.3 : 1)),
                  wall: Math.min(0.7, wallP *
                    (s.mood === "anger" ? 1.2 : 1)),
                  slow: Math.min(0.6, opp.slow *
                    (s.mood === "caution" ? 1.5 : 1) +
                    (s.read.guardDepth > 0.68 ? 0.08 : 0)),
                  aimErr: aimErrAmp * moodMods.errMul,
                  rand: Math.random,
                  biasSide: readMods.aimBiasSide,
                });
                s.aimKind = aim.kind;
                s.aimX = aim.aimX;
                s.aimY = aim.aimY;
                s.fakeX = aim.fakeX;
                s.fakeY = aim.fakeY;
                s.aimSpeedMul = aim.speedMul;
                s.aimChosen = true;
                s.feintUntil = aim.kind === "feint"
                  ? nowS + 300 : 0;
              }
              const feinting = s.aimKind === "feint" &&
                nowS < s.feintUntil;
              const aimX = feinting ? s.fakeX : s.aimX;
              const aimY = feinting ? s.fakeY : s.aimY;
              const adx = aimX - s.puckX;
              const ady = aimY - s.puckY;
              const alen = Math.hypot(adx, ady) || 1;
              const behindX = s.puckX - (adx / alen) * 30;
              const behindY = s.puckY - (ady / alen) * 30;
              const cpuDist = Math.hypot(
                s.cpuX - s.puckX, s.cpuY - s.puckY);
              const behindDist = Math.hypot(
                s.cpuX - behindX, s.cpuY - behindY);
              if (cpuDist < cpuR + pr + 30 && behindDist < 46) {
                // lined up: strike through the puck
                tx = s.puckX + (adx / alen) * 80;
                ty = s.puckY + (ady / alen) * 80;
              } else {
                tx = behindX;
                ty = behindY;
              }
              speedMul = moodMods.speedMul * s.aimSpeedMul *
                (s.aimKind === "feint" && !feinting ? 1.15 : 1);
            }
          } else {
            s.aimChosen = false;
          }
          if (nowS < s.feintCommitUntil && s.puckY >= H / 2) {
            tx = s.feintCommitX;
            ty = Math.max(46, opp.guardY);
          }
          if (nowS < s.escapeUntil) { tx = W / 2; ty = 92; }
          s.planX = Math.max(cpuR + 6, Math.min(W - cpuR - 6, tx));
          s.planY = Math.max(cpuR + 6,
            Math.min(H / 2 - cpuR * 0.4, ty));
          s.planPress = plan.press;
          s.planSpeedMul = speedMul;
        }
        const dx = s.planX - s.cpuX;
        const dy = s.planY - s.cpuY;
        const dist = Math.hypot(dx, dy) || 1;
        const move = Math.min(dist,
          cpuSpeed * s.planPress * s.planSpeedMul * dt);
        s.cpuX += (dx / dist) * move;
        s.cpuY += (dy / dist) * move;
        s.cpuX = Math.max(cpuR, Math.min(W - cpuR, s.cpuX));
        s.cpuY = Math.max(cpuR, Math.min(H / 2 - cpuR * 0.4, s.cpuY));
        // anti-stuck watchdog: ordered far away but barely
        // moved for 0.8s means something is wedging the
        // mallet — break toward centre ice for half a second
        if (nowS - s.cpuAnchorAt > 800) {
          const moved = Math.hypot(
            s.cpuX - s.cpuAnchorX, s.cpuY - s.cpuAnchorY);
          if (dist > 28 && moved < 3 && nowS >= s.escapeUntil)
            s.escapeUntil = nowS + 550;
          s.cpuAnchorX = s.cpuX;
          s.cpuAnchorY = s.cpuY;
          s.cpuAnchorAt = nowS;
        }
        const cpuVX = dt > 0 ? (s.cpuX - s.cpuPX) / dt : 0;
        const cpuVY = dt > 0 ? (s.cpuY - s.cpuPY) / dt : 0;
        s.cpuPX = s.cpuX;
        s.cpuPY = s.cpuY;

        if (nowS >= s.freezeUntil && !doneRef.current) {
          // a lost, stopped, or untouched puck never holds
          // the match hostage: non-finite / out-of-rink and
          // six seconds without a mallet touch or a goal
          // both re-serve from centre toward the player
          const lost = !Number.isFinite(s.puckX + s.puckY + s.vx + s.vy) ||
            s.puckX < -80 || s.puckX > W + 80 ||
            s.puckY < -80 || s.puckY > H + 80;
          if (lost || nowS - s.lastTouchAt > 6000) {
            s.stallResets += 1;
            serve(nowS, 320, "仕切り直し");
          } else {
            const sp0 = Math.hypot(s.vx, s.vy);
            if (sp0 < 1) {
              s.vx = s.serveSide * 122;
              s.vy = s.puckY < H / 2 ? 260 : -260;
            } else if (sp0 < 205) {
              s.vx *= 205 / sp0;
              s.vy *= 205 / sp0;
            }
            // wall cushion: a puck sliding slowly along a
            // wall gets pushed back into the rink, so the
            // corner can never keep it
            if (s.puckX < pr + 5 && s.vx < 130) s.vx = 150;
            if (s.puckX > W - pr - 5 && s.vx > -130) s.vx = -150;
            if (s.puckY < pr + 5 && s.vy < 110 &&
                Math.abs(s.puckX - W / 2) >= goalHalfTop) s.vy = 170;
            if (s.puckY > H - pr - 5 && s.vy > -110 &&
                Math.abs(s.puckX - W / 2) >= goalHalfBottom) s.vy = -170;
          }
          s.puckX += s.vx * dt;
          s.puckY += s.vy * dt;
          if (s.puckX < pr) {
            s.puckX = pr;
            s.vx = Math.abs(s.vx) * 0.96;
            wallBoost(nowS);
            if (s.lastTouch) s.wallAfterTouch = true;
            if (s.lastTouch === "me" && s.read.shots.length > 0 &&
                nowS - s.lastShotAt < 1600)
              s.read.shots[s.read.shots.length - 1] = "wall";
            if (nowS - s.lastWallSoundAt > 90) {
              s.lastWallSoundAt = nowS;
              tone(520, 0.05, 0.03, "sine");
            }
          }
          if (s.puckX > W - pr) {
            s.puckX = W - pr;
            s.vx = -Math.abs(s.vx) * 0.96;
            wallBoost(nowS);
            if (s.lastTouch) s.wallAfterTouch = true;
            if (s.lastTouch === "me" && s.read.shots.length > 0 &&
                nowS - s.lastShotAt < 1600)
              s.read.shots[s.read.shots.length - 1] = "wall";
            if (nowS - s.lastWallSoundAt > 90) {
              s.lastWallSoundAt = nowS;
              tone(520, 0.05, 0.03, "sine");
            }
          }
          if (s.puckY < pr) {
            if (Math.abs(s.puckX - W / 2) < goalHalfTop) goal(true, nowS);
            else { s.puckY = pr; s.vy = Math.abs(s.vy) * 0.96; }
          }
          if (s.puckY > H - pr) {
            if (Math.abs(s.puckX - W / 2) < goalHalfBottom) goal(false, nowS);
            else { s.puckY = H - pr; s.vy = -Math.abs(s.vy) * 0.96; }
          }
          const hit = (mx: number, my: number, mr: number, mvx: number, mvy: number, isCpu: boolean) => {
            const ddx = s.puckX - mx;
            const ddy = s.puckY - my;
            const d = Math.hypot(ddx, ddy);
            const minD = mr + pr;
            if (d >= minD) return;
            // dead-centre overlap picks the way out toward
            // the other half instead of freezing in place
            const nx = d < 0.001 ? 0 : ddx / d;
            const ny = d < 0.001 ? (isCpu ? 1 : -1) : ddy / d;
            s.puckX = mx + nx * minD;
            s.puckY = my + ny * minD;
            // the shove never leaves the puck inside a wall
            s.puckX = Math.max(pr, Math.min(W - pr, s.puckX));
            if (Math.abs(s.puckX - W / 2) >=
                (s.puckY < H / 2 ? goalHalfTop : goalHalfBottom))
              s.puckY = Math.max(pr, Math.min(H - pr, s.puckY));
            s.lastTouchAt = nowS;
            const rel = (s.vx - mvx) * nx + (s.vy - mvy) * ny;
            if (rel < 0) {
              s.vx -= 1.92 * rel * nx;
              s.vy -= 1.92 * rel * ny;
            }
            s.vx += mvx * 0.35;
            s.vy += mvy * 0.35;
            // a opponent touch always sends the puck back
            // toward the player's half, and any touch near
            // a side wall sends it inward — no dribble
            // stays wedged behind a mallet in the corner
            if (isCpu && s.vy < 150) s.vy = 150;
            if (!isCpu && s.puckY > H - 70 && s.vy > -120) s.vy = -120;
            if (s.puckX < 72 && s.vx < 120) s.vx = 140;
            if (s.puckX > W - 72 && s.vx > -120) s.vx = -140;
            // outgoing speed: the player's 速射 upgrade and
            // the opponent's own shot weight scale the same
            // physics, never the direction
            const chargedHit = !isCpu && nowS < s.chargeUntil;
            if (chargedHit) {
              s.chargeUntil = 0;
              s.chargeReadyAt = nowS + 3000;
            }
            const outMul = isCpu ? opp.shotMul
              : shotMulUp * (chargedHit ? 1.32 : 1);
            s.vx *= outMul;
            s.vy *= outMul;
            const sp = Math.hypot(s.vx, s.vy);
            const cap = 1020;
            if (sp > cap) { s.vx *= cap / sp; s.vy *= cap / sp; }
            else if (sp < 320 && sp > 0) { s.vx *= 320 / sp; s.vy *= 320 / sp; }
            else if (sp === 0) { s.vx = nx * 260; s.vy = ny * 260; }
            s.lastTouch = isCpu ? "cpu" : "me";
            s.wallAfterTouch = false;
            s.hitAt = nowS;
            s.hitX = s.puckX;
            s.hitY = s.puckY;
            s.hitHard = Math.min(1, sp / 900);
            // セーブ: ゴール前で速いパックを止めた瞬間
            const nearGoal = isCpu
              ? s.puckY < 118 : s.puckY > H - 118;
            if (nearGoal && sp > 430) {
              s.saveAt = nowS;
              s.saveX = s.puckX;
              s.saveY = s.puckY;
              s.saveMine = !isCpu;
              if (!light) burst(s.parts, s.puckX, s.puckY,
                isCpu ? "#ef9a9a" : "#80deea", 14, 240);
            }
            if (isCpu) {
              s.cpuFlashAt = nowS;
              s.aimChosen = false;
              s.cpuTouches += 1;
            } else {
              s.meFlashAt = nowS;
              // the opponent reads the player's favourite
              // side and re-rolls its guard error per shot
              if (s.vy < 0) {
                const side = s.puckX <= W / 2 ? -1 : 1;
                s.habit = s.habit * 0.82 + side * 0.18;
                s.errSeed = gauss();
                // classify the attacking shot for the
                // reading memory; scattering opens a gap
                // (smaller mallet for a beat)
                if ((s.puckY < H * 0.74 || sp > 520) &&
                    nowS - s.lastShotAt > 500) {
                  const crossX = s.vy < -1
                    ? s.puckX + s.vx * ((60 - s.puckY) / s.vy)
                    : s.puckX;
                  const kind: HockeyShotKind = chargedHit
                    ? "charged"
                    : sp < 440 ? "slow"
                    : crossX < W / 2 - 70 ? "left"
                    : crossX > W / 2 + 70 ? "right" : "center";
                  const prevKind =
                    s.read.shots[s.read.shots.length - 1];
                  s.read.shots.push(kind);
                  if (s.read.shots.length > 24)
                    s.read.shots.shift();
                  s.lastShotAt = nowS;
                  if (prevKind && prevKind !== kind) {
                    s.recoverUntil = nowS + 700;
                    s.popups.push({
                      x: s.meX, y: s.meY - 52, size: 26,
                      text: `${HOCKEY_SHOT_NAME[kind]}へ散らした。隙が開く`,
                      color: "#b3e5fc", life: 0,
                    });
                  } else if (prevKind === kind) {
                    const streak = s.read.shots.filter(
                      (k, i, arr) => i >= arr.length - 3 &&
                        k === kind).length;
                    if (streak >= 3) s.popups.push({
                      x: s.cpuX, y: s.cpuY + 54, size: 26,
                      text: `${HOCKEY_SHOT_NAME[kind]}を読んでいる`,
                      color: "#ef9a9a", life: 0,
                    });
                  }
                }
              }
            }
            if (nowS - s.lastHitSoundAt > 45) {
              s.lastHitSoundAt = nowS;
              const impact = Math.min(1, sp / 800);
              tone(300 + impact * 700, 0.07, 0.04 + impact * 0.05,
                "square");
              noise(0.05, 0.02 + impact * 0.03, 2400);
            }
            if (!light) burst(s.parts, s.puckX, s.puckY,
              isCpu ? "#ef9a9a" : "#b3e5fc", 6, 150);
          };
          hit(s.meX, s.meY, effMeR(nowS), meVX, meVY, false);
          // the opponent's real displacement, not the
          // intended direction: a wedged mallet imparts no
          // phantom velocity into a puck being pinned
          hit(s.cpuX, s.cpuY, cpuR, cpuVX * 0.85, cpuVY * 0.85, true);
          // gentle friction, never stalls
          s.vx *= 1 - 0.06 * dt;
          s.vy *= 1 - 0.06 * dt;
        }
      }
      if (!perf && !light) {
        s.trail.push({ x: s.puckX, y: s.puckY });
        if (s.trail.length > 10) s.trail.shift();
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawHockey(ctx, s, now, dt, perf, light, {
        meR: effMeR(now), cpuR, goalHalfTop, goalHalfBottom, readSec,
      });
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          me: s.me, cpu: s.cpu, time: Math.ceil(left),
          shards: shardsNow(s.me > s.cpu), mood: s.mood,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.add("left");
      if (e.key === "ArrowRight") s.keys.add("right");
      if (e.key === "ArrowUp") s.keys.add("up");
      if (e.key === "ArrowDown") s.keys.add("down");
      if (e.code === "KeyF") s.doFeint?.();
      if (e.code === "KeyG") s.doCharge?.();
    };
    const upKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.delete("left");
      if (e.key === "ArrowRight") s.keys.delete("right");
      if (e.key === "ArrowUp") s.keys.delete("up");
      if (e.key === "ArrowDown") s.keys.delete("down");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
      const w = window as unknown as Record<string, unknown>;
      if (w.__airHockey === s) delete w.__airHockey;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, matchKey]);

  const moveTo = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    sRef.current.meX = ((clientX - rect.left) / rect.width) * W;
    sRef.current.meY = ((clientY - rect.top) / rect.height) * H;
  };

  if (screen === "select") {
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>星屑エアホッケー</span>
          <span>氷の星屑 {shards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
        </Hud>
        <p className={`mt-2 font-black ${perf ? "text-[17px] text-[#102027]" : "text-[15.5px] text-white"}`}>
          相手を選ぼう。先に5点取れば勝ちで、次の相手と台が開く。
          相手は打ち方と守り方の癖を覚える。同じ狙いを続けると守りが寄って止められ、散らすと通るが一瞬マレットが小さくなる。
          フェイントで守りを釣り、溜め打ちで速く打てる。同じ相手は勝つたび速くなり、守りと狙いのずれが減って、反応も速くなり、フェイントと壁反射も増える
          {props.hockeyBestTier > 0 &&
            `（最高到達: ${HOCKEY_OPPONENTS[props.hockeyBestTier - 1]?.name}撃破）`}
          {props.hockeyBestWinSec > 0 &&
            ` 最速勝利${Math.round(props.hockeyBestWinSec)}秒`}
          {props.hockeyStreakBest > 0 &&
            ` 勝ち抜き最高${props.hockeyStreakBest}連勝`}
          {props.hockeyShinBestTier > 0 &&
            ` 真剣勝負最高 ${HOCKEY_OPPONENTS[props.hockeyShinBestTier - 1]?.name}撃破`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {HOCKEY_MODES.map((m) => (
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
              <span className="block text-[16.5px]">{m.name}</span>
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-[14px] font-bold ${perf ? "text-[#37474f]" : "text-white/85"}`}>
          {(HOCKEY_MODES.find((m) => m.id === mode) as
            typeof HOCKEY_MODES[number]).desc}
          {mode === "shin" && !selBeaten &&
            "。選んだ相手はまだ撃破していないので一騎打ちになる"}
          {mode === "streak" &&
            `。${selOpp.name}から始めて最後の相手まで進める`}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {HOCKEY_OPPONENTS.map((o) => {
            const locked = o.tier > unlockedTier;
            const beaten = o.tier <= props.hockeyBestTier;
            const wins = props.hockeyTierWins[String(o.tier)] ?? 0;
            return (
              <button
                key={o.tier}
                type="button"
                disabled={locked}
                aria-label={locked
                  ? `${o.title} ${o.name}（前の相手に勝つと開く）`
                  : `${o.title} ${o.name} を選ぶ（${o.table}・速さ${Math.round(hockeySpeed(o.speed, wins))}・ゴールの幅${o.goalHalf * 2}）`}
                aria-pressed={tier === o.tier}
                onClick={() => setTier(o.tier)}
                className={`rounded-2xl px-3 py-2.5 text-left font-black ${
                  perf
                    ? tier === o.tier
                      ? "bg-[#102027] text-white"
                      : "bg-[#eceff1] text-[#102027]"
                    : tier === o.tier
                      ? "bg-[#f9a825] text-[#263238]"
                      : "bg-white/12 text-white"
                } ${locked ? "opacity-45" : ""}`}
              >
                <span className="block text-[16px]">
                  {o.tier}. {o.title} {o.name}{beaten ? " ★" : ""}
                </span>
                <span className="block text-[13px] font-bold opacity-85">
                  {locked ? "前の相手に勝つと開く"
                    : `${o.table}・速さ${Math.round(hockeySpeed(o.speed, wins))}・ゴールの幅${o.goalHalf * 2}`}
                  {wins > 0 && `（再戦学習${wins}段）`}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  {o.trait}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  得意な読み: {o.signature}・{o.stance}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  読みの癖: {locked ? "？？？" : o.readStyle}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/8 text-white"}`}>
          <p className="font-black">
            氷の星屑で永続強化（消えない） 残り{shards}個
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {HOCKEY_UPGRADES.map((def) => {
              const lv = levels[def.id] ?? 0;
              const cost = hockeyUpgradeCost(def, lv);
              const afford = shards >= cost;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!afford}
                  aria-label={`${def.name}を氷の星屑${cost}個で強化する`}
                  onClick={() => {
                    if (props.onBuyHockeyUpgrade(def.id)) {
                      setSpent(spent + cost);
                      setBought({ ...bought, [def.id]: lv + 1 });
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left font-black ${
                    perf ? "bg-white text-[#102027]" : "bg-white/10 text-white"
                  } ${afford ? "" : "opacity-55"}`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px] text-white"
                    style={{ background: def.color }}
                  >{def.mark}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px]">{def.name} {lv}段</span>
                    <span className="block text-[13px] font-bold opacity-80">
                      {hockeyUpgradeText(def.id, lv)} → {hockeyUpgradeText(def.id, lv + 1)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f9a825] px-2 py-1 text-[14px] text-[#263238]">
                    {cost}個
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13.5px] font-bold opacity-80">
            氷の星屑は試合で持ち帰る。勝つと{5 + 3 * tier}個以上、壁反射ゴールごとに+2個。放置では1個も入らない。
            永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと氷の星屑に効く
          </p>
        </div>
        <button
          type="button"
          aria-label="星屑エアホッケーを始める"
          onClick={startMatch}
          className="mt-3 w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[22px] font-black text-white active:scale-[0.98]"
        >
          {effMode === "streak"
            ? `${selOpp.name}から勝ち抜き挑戦を始める（先に5点・${selOpp.table}から）`
            : effMode === "shin"
              ? `${selOpp.title} ${selOpp.name} と真剣勝負（先に5点・${selOpp.table}）`
              : `${selOpp.title} ${selOpp.name} と戦う（先に5点・${selOpp.table}）`}
          {selWins > 0 && ` 再戦学習${selWins}段`}
        </button>
        <Msg perf={perf}>
          マレットを速く振るほどパックが鋭く飛ぶ。縦長の台では左右の壁が長く、自分の攻め球が壁に当たると角度を変えて加速する。壁反射ゴールは得点と氷の星屑が増える。怒ると速く重いが守りのずれが広がり、息が上がると守りが鈍る
        </Msg>
      </div>
    );
  }

  if (screen === "choice" && choice) {
    const nextTier = Math.min(8, curTier + 1);
    const next = HOCKEY_OPPONENTS[nextTier - 1] as HockeyOpponentDef;
    const nextWins = props.hockeyTierWins[String(nextTier)] ?? 0;
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>勝ち抜き挑戦</span>
          <span>{choice.wins}連勝</span>
          <span>氷の星屑 {choice.shards}個</span>
        </Hud>
        <p className={`mt-3 text-[19px] font-black ${perf ? "text-[#102027]" : "text-white"}`}>
          {choice.wins}連勝！ 次は{choice.nextName}
          （{next.table}・速さ{Math.round(hockeySpeed(next.speed, nextWins))}・
          得意な読み: {next.signature}）。
          負けると連勝はそこで終わり、得点も下がる
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            aria-label="次の相手へ進む"
            onClick={() => { setChoice(null); startBout(nextTier); }}
            className="w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[20px] font-black text-white active:scale-[0.98]"
          >
            次の相手へ進む（{choice.nextName}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            onClick={() => settleStreak()}
            className={`w-full rounded-2xl px-4 py-3 text-[18px] font-black active:scale-[0.98] ${
              perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
            }`}
          >
            持ち点を精算して切り上げる（氷の星屑{choice.shards}個を持ち帰る）
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        {runRef.current.mode === "streak" &&
          <span>勝ち抜き {runRef.current.wins}連勝中</span>}
        {runRef.current.mode === "shin" && <span>真剣勝負</span>}
        <span>{(HOCKEY_OPPONENTS[curTier - 1] as HockeyOpponentDef).title} {(HOCKEY_OPPONENTS[curTier - 1] as HockeyOpponentDef).name}</span>
        <span>あなた {hud.me} - {hud.cpu} 相手</span>
        <span>残り{hud.time}秒</span>
        <span>持ち帰り予定 氷の星屑{hud.shards}個</span>
        <span>相手は{HOCKEY_MOOD_NAME[hud.mood]}</span>
        <button
          type="button"
          aria-label={musicOff ? "音楽を出す" : "音楽を消す"}
          className={`rounded-full px-3 py-1 font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
          onClick={() => {
            setMusicOff(!musicOff);
            musicOffRef.current = !musicOff;
          }}
        >音楽 {musicOff ? "消" : "出"}</button>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="エアホッケーの画面。下半分をドラッグしてマレットを動かし、上のゴールにパックを入れる"
        onPointerDown={(e) => moveTo(e.clientX, e.clientY)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX, e.clientY); }}
      />
      <Msg perf={perf}>{msg}</Msg>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label="フェイントで相手の守りを釣る"
          onClick={() => sRef.current.doFeint?.()}
          className={`rounded-2xl py-3.5 font-black text-white active:scale-[0.98] ${
            perf ? "bg-[#37474f] text-[20px]" : "bg-[#6a1b9a] text-[19px]"
          }`}
        >フェイント</button>
        <button
          type="button"
          aria-label="溜め打ちの構えに入る"
          onClick={() => sRef.current.doCharge?.()}
          className={`rounded-2xl py-3.5 font-black text-white active:scale-[0.98] ${
            perf ? "bg-[#37474f] text-[20px]" : "bg-[#c62828] text-[19px]"
          }`}
        >溜め打ち</button>
      </div>
      <p className={`mt-1 font-bold ${perf ? "text-[15px] text-[#37474f]" : "text-[14px] text-white/85"}`}>
        フェイントは守りを釣るが繰り返すと読まれる。溜め打ちはマレットが小さい代わりに次の一打が速い。散らすと通るが隙も開く
      </p>
    </div>
  );
}


// 台ごとの景色: 星屑=星空、月見=月と提灯、岩山=岩峰、
// 滝=滝の筋、夕凪=夕日と波、疾風=風の筋、星冠=星の輪、
// 氷王=氷の結晶。氷面の奥に薄く描き、勝負の邪魔はしない。
// 軽量は輪郭だけ、パフォーマンスは描かない。
function drawHockeyScenery(
  ctx: CanvasRenderingContext2D, opp: HockeyOpponentDef,
  now: number, light: boolean,
) {
  const look = opp.look;
  ctx.save();
  ctx.globalAlpha = light ? 0.16 : 0.3;
  ctx.fillStyle = opp.accent;
  ctx.strokeStyle = opp.accent;
  const star = (x: number, y: number, r: number) => {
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
  };
  if (look === 0) {
    for (let i = 0; i < (light ? 8 : 22); i++)
      star((i * 167 + 40) % W, (i * 89 + 26) % H, 5 + (i % 3) * 3);
    star(W / 2, H / 2, 34);
  } else if (look === 1) {
    ctx.beginPath(); ctx.arc(W - 92, 66, 38, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(W - 112, 54, 32, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 6; i++) {
      const lx = 60 + i * 118;
      const sway = light ? 0 : Math.sin(now / 700 + i) * 4;
      ctx.beginPath();
      ctx.ellipse(lx + sway, 40, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(lx + sway - 1, 8, 2, 16);
    }
  } else if (look === 2) {
    for (let i = 0; i < 5; i++) {
      const bx = i * 168 - 30;
      const bh = 92 + (i % 3) * 42;
      ctx.beginPath();
      ctx.moveTo(bx, H);
      ctx.lineTo(bx + 84, H - bh);
      ctx.lineTo(bx + 168, H);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 64, H - bh + 30);
      ctx.lineTo(bx + 84, H - bh);
      ctx.lineTo(bx + 104, H - bh + 30);
      ctx.lineTo(bx + 92, H - bh + 22);
      ctx.lineTo(bx + 84, H - bh + 32);
      ctx.lineTo(bx + 74, H - bh + 22);
      ctx.closePath();
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.fillStyle = opp.accent;
    }
  } else if (look === 3) {
    ctx.lineWidth = light ? 5 : 8;
    ctx.lineCap = "round";
    for (let i = 0; i < (light ? 5 : 11); i++) {
      const fx = 44 + i * 64;
      const off = light ? 0 : ((now / 9 + i * 47) % 90);
      ctx.beginPath();
      ctx.moveTo(fx, -10 + off - 90);
      ctx.quadraticCurveTo(fx + 12, H * 0.4, fx - 6, H + 10);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 16, 210, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (look === 4) {
    ctx.beginPath(); ctx.arc(W / 2, H * 0.3, 52, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = H * 0.62 + r * 34 +
          (light ? 0 : Math.sin(x / 46 + now / 600 + r) * 5);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (look === 5) {
    ctx.lineWidth = 6; ctx.lineCap = "round";
    for (let i = 0; i < (light ? 4 : 9); i++) {
      const y = 36 + i * 44;
      const off = light ? 0 : ((now / 3.2 + i * 131) % (W + 260)) - 260;
      ctx.beginPath();
      ctx.moveTo(off, y);
      ctx.quadraticCurveTo(off + 90, y - 18, off + 190, y);
      ctx.stroke();
    }
  } else if (look === 6) {
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 128, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + (light ? 0 : now / 9000);
      star(W / 2 + Math.cos(a) * 128, H / 2 + Math.sin(a) * 128, 13);
    }
    star(W / 2, H / 2, 26);
  } else {
    for (let i = 0; i < (light ? 5 : 10); i++) {
      const bx = 36 + i * 74;
      const bh = 66 + ((i * 37) % 70);
      const top = i % 2 === 0;
      ctx.beginPath();
      if (top) {
        ctx.moveTo(bx, 0); ctx.lineTo(bx + 20, bh);
        ctx.lineTo(bx + 40, 0);
      } else {
        ctx.moveTo(bx, H); ctx.lineTo(bx + 20, H - bh);
        ctx.lineTo(bx + 40, H);
      }
      ctx.closePath(); ctx.fill();
    }
    star(W / 2, H / 2, 30);
  }
  ctx.restore();
  // 氷面の傷: 滑った跡の弧を薄く重ねる
  if (!light) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const cx = (i * 211 + 60) % W;
      const cy = (i * 127 + 40) % H;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 + (i % 4) * 22,
        i * 0.9, i * 0.9 + 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }
  // 両脇の板: 台の色の帯と留め具
  ctx.save();
  ctx.fillStyle = opp.body;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, 0, 10, H);
  ctx.fillRect(W - 10, 0, 10, H);
  ctx.fillStyle = opp.accent;
  for (let y = 26; y < H; y += 52) {
    ctx.beginPath(); ctx.arc(5, y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 5, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// 相手の姿: マレットの後ろに耳・髪・肩・尻尾を描き、
// 構えと表情（勝っている/負けている）で描き分ける。
// パフォーマンスは輪郭の耳と装飾だけ残す。
function drawHockeyFigure(
  ctx: CanvasRenderingContext2D, opp: HockeyOpponentDef,
  x: number, y: number, r: number, now: number,
  perf: boolean, light: boolean, mood: number, leanX: number,
) {
  const look = opp.look;
  ctx.save();
  if (!perf) {
    // 肩と外套
    ctx.fillStyle = opp.body;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.62, r * 1.12, r * 0.62, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = opp.accent;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.66, r * 0.72, r * 0.4, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
    // 尻尾（揺れる）
    if (!light) {
      const wag = Math.sin(now / 260 + look) * r * 0.22;
      ctx.strokeStyle = opp.body;
      ctx.lineWidth = r * 0.34;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + r * 0.85, y + r * 0.55);
      ctx.quadraticCurveTo(
        x + r * 1.5, y + r * 0.5 + wag,
        x + r * 1.62, y - r * 0.12 + wag);
      ctx.stroke();
      ctx.strokeStyle = opp.accent;
      ctx.lineWidth = r * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + r * 1.56, y + r * 0.08 + wag);
      ctx.lineTo(x + r * 1.62, y - r * 0.12 + wag);
      ctx.stroke();
    }
  }
  // 耳・髪の輪郭（姿の描き分け）
  ctx.fillStyle = perf ? "#102027" : opp.body;
  const ear = (sgn: number, h: number, wdt: number, flop: number) => {
    ctx.beginPath();
    ctx.moveTo(x + sgn * r * 0.42, y - r * 0.72);
    ctx.quadraticCurveTo(
      x + sgn * (r * 0.42 + wdt) + flop, y - r * (0.72 + h),
      x + sgn * r * 0.86 + flop, y - r * 0.52);
    ctx.closePath(); ctx.fill();
  };
  if (look === 0) { ear(-1, 0.42, 8, 0); ear(1, 0.42, 8, 0); }
  else if (look === 1) { ear(-1, 0.62, 5, -7); ear(1, 0.62, 5, 7); }
  else if (look === 2) { ear(-1, 0.26, 13, 0); ear(1, 0.26, 13, 0); }
  else if (look === 3) { ear(-1, 0.5, 7, -3); ear(1, 0.5, 7, 3); }
  else if (look === 4) { ear(-1, 0.55, 6, 9); ear(1, 0.55, 6, -9); }
  else if (look === 5) { ear(-1, 0.48, 9, -11); ear(1, 0.48, 9, -11); }
  else if (look === 6) { ear(-1, 0.44, 8, 0); ear(1, 0.44, 8, 0); }
  else { ear(-1, 0.7, 10, -5); ear(1, 0.7, 10, 5); }
  if (!perf && !light) {
    // 頬と眉と口: 勝ち気/悔しさ
    ctx.fillStyle = "rgba(244,143,177,0.55)";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + leanX + sgn * r * 0.34, y + r * 0.16,
        r * 0.13, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const sgn of [-1, 1]) {
      const browY = y - r * 0.24 - mood * 2;
      ctx.beginPath();
      ctx.moveTo(x + leanX + sgn * r * 0.08, browY + (mood < 0 ? 3 : 0));
      ctx.lineTo(x + leanX + sgn * r * 0.27, browY - (mood < 0 ? 2 : 3));
      ctx.stroke();
    }
    ctx.beginPath();
    if (mood > 0)
      ctx.arc(x + leanX, y + r * 0.14, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood < 0)
      ctx.arc(x + leanX, y + r * 0.34, r * 0.13, 1.15 * Math.PI, 1.85 * Math.PI);
    else {
      ctx.moveTo(x + leanX - r * 0.1, y + r * 0.22);
      ctx.lineTo(x + leanX + r * 0.1, y + r * 0.22);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Canvas drawing for the hockey match: the opponent's
// table colours and name, faceoff circles and goal
// creases, a mallet dressed per opponent (headband,
// ribbon, belt, shield, mask, scarf, crown), hit flash
// rings, the feint lean, and the 読み upgrade's puck
// path dots. パフォーマンス is flat shapes on white
// with only the necessary marks.
function drawHockey(
  ctx: CanvasRenderingContext2D,
  s: {
    puckX: number; puckY: number; vx: number; vy: number;
    meX: number; meY: number; cpuX: number; cpuY: number;
    me: number; cpu: number; shake: number;
    opponent: HockeyOpponentDef;
    aimKind: HockeyAimKind; feintUntil: number;
    fakeX: number; fakeY: number;
    meFlashAt: number; cpuFlashAt: number;
    chargeUntil?: number; recoverUntil?: number;
    saveAt: number; saveX: number; saveY: number; saveMine: boolean;
    goalAt: number; goalMine: boolean;
    hitAt: number; hitX: number; hitY: number; hitHard: number;
    trail: { x: number; y: number }[];
    parts: Particle[]; popups: Popup[];
  },
  now: number, dt: number, perf: boolean, light: boolean,
  opt: {
    meR: number; cpuR: number;
    goalHalfTop: number; goalHalfBottom: number;
    readSec: number;
  },
) {
  const opp = s.opponent;
  ctx.save();
  if (s.shake > 0 && !perf) {
    ctx.translate((Math.random() - 0.5) * s.shake,
      (Math.random() - 0.5) * s.shake);
    s.shake *= 0.82;
    if (s.shake < 0.4) s.shake = 0;
  }
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, opp.tableColors[0]);
    g.addColorStop(0.5, opp.tableColors[1]);
    g.addColorStop(1, opp.tableColors[0]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 7; i++)
      ctx.fillRect(0, i * 64 + ((now / 40) % 64), W, 22);
    if (!light) {
      // star sparkles frozen into the ice
      ctx.fillStyle = "rgba(255,248,225,0.5)";
      for (let i = 0; i < 46; i++) {
        const sx = (i * 173) % W;
        const sy = (i * 97) % H;
        const tw = 1.6 + Math.sin(now / 300 + i) * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.6, tw), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (!perf) drawHockeyScenery(ctx, opp, now, light);
  // rink lines
  ctx.strokeStyle = perf ? "#102027" : "rgba(179,229,252,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, H / 2);
  ctx.lineTo(W, H / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  if (!perf) {
    ctx.strokeStyle = "rgba(179,229,252,0.4)";
    ctx.lineWidth = 3;
    for (const [fx, fy] of [
      [W * 0.22, H * 0.25], [W * 0.78, H * 0.25],
      [W * 0.22, H * 0.75], [W * 0.78, H * 0.75],
    ] as const) {
      ctx.beginPath();
      ctx.arc(fx, fy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(179,229,252,0.55)";
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,213,79,0.65)";
    ctx.beginPath();
    ctx.arc(W / 2, 0, opt.goalHalfTop + 26, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H, opt.goalHalfBottom + 26, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.font = "900 92px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${s.cpu}`, W / 2, H * 0.34);
    ctx.fillText(`${s.me}`, W / 2, H * 0.82);
    // table name on the centre line
    ctx.fillStyle = opp.accent;
    ctx.font = "900 19px sans-serif";
    ctx.fillText(opp.table, W / 2, H / 2 - 72);
    ctx.strokeStyle = opp.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.globalAlpha = 1;
  }
  // goals (the player's mouth narrows with 守りの星屑)
  const drawGoal = (gy: number, half: number) => {
    ctx.save();
    ctx.globalAlpha = perf ? 1 : 0.88;
    ctx.fillStyle = perf ? "#102027" : "#ffd54f";
    ctx.fillRect(W / 2 - half, gy, half * 2, 14);
    ctx.restore();
    if (!perf && !light) {
      // ネットの菱形模様
      ctx.save();
      ctx.beginPath();
      ctx.rect(W / 2 - half, gy, half * 2, 14);
      ctx.clip();
      ctx.strokeStyle = "rgba(38,50,56,0.55)";
      ctx.lineWidth = 1.6;
      for (let x = W / 2 - half - 14; x < W / 2 + half + 14; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + 14, gy + 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 14, gy);
        ctx.lineTo(x, gy + 14);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (!perf) {
      // 両柱
      ctx.fillStyle = "#c62828";
      ctx.beginPath();
      ctx.arc(W / 2 - half, gy + 7, 7, 0, Math.PI * 2);
      ctx.arc(W / 2 + half, gy + 7, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(W / 2 - half - 2, gy + 4, 2.4, 0, Math.PI * 2);
      ctx.arc(W / 2 + half - 2, gy + 4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = perf ? "#ffffff" : "#263238";
    ctx.font = "900 15px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ゴール", W / 2, gy + 12);
  };
  drawGoal(0, opt.goalHalfTop);
  drawGoal(H - 14, opt.goalHalfBottom);
  // 読みの星屑: the puck's path ahead, wall bounces in
  if (opt.readSec > 0) {
    let px = s.puckX;
    let py = s.puckY;
    let pvx = s.vx;
    let pvy = s.vy;
    const steps = Math.floor(opt.readSec / 0.06);
    ctx.fillStyle = perf ? "#e65100" : "rgba(255,213,79,0.85)";
    for (let i = 0; i < steps; i++) {
      px += pvx * 0.06;
      py += pvy * 0.06;
      if (px < 15) { px = 15; pvx = Math.abs(pvx); }
      if (px > W - 15) { px = W - 15; pvx = -Math.abs(pvx); }
      if (py < 15) { py = 15; pvy = Math.abs(pvy); }
      if (py > H - 15) { py = H - 15; pvy = -Math.abs(pvy); }
      ctx.globalAlpha = 0.9 - (i / Math.max(1, steps)) * 0.6;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const drawMallet = (
    x: number, y: number, r: number, main: string, dark: string,
    flashAt: number, leanX: number, leanY: number,
  ) => {
    if (!perf) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.55, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // hit flash ring
    const flashAge = (now - flashAt) / 1000;
    if (flashAge >= 0 && flashAge < 0.28) {
      ctx.strokeStyle = perf ? "#e65100" : "rgba(255,248,225,0.9)";
      ctx.lineWidth = 4;
      ctx.globalAlpha = 1 - flashAge / 0.28;
      ctx.beginPath();
      ctx.arc(x, y, r + 6 + flashAge * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (perf) ctx.fillStyle = main;
    else {
      const rg = ctx.createRadialGradient(
        x - r * 0.35, y - r * 0.4, r * 0.2, x, y, r);
      rg.addColorStop(0, "#ffffff");
      rg.addColorStop(0.35, main);
      rg.addColorStop(1, dark);
      ctx.fillStyle = rg;
    }
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + leanX, y + leanY, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = perf ? "#ffffff" : dark;
    ctx.fill();
  };
  // feint lean: the knob tips toward the fake aim while
  // the feint is being sold, so the player can read it
  const feinting = s.aimKind === "feint" && now < s.feintUntil &&
    s.puckY < H / 2;
  let leanX = 0;
  let leanY = 0;
  if (feinting) {
    const lx = s.fakeX - s.cpuX;
    const ly = s.fakeY - s.cpuY;
    const ll = Math.hypot(lx, ly) || 1;
    leanX = (lx / ll) * opt.cpuR * 0.3;
    leanY = (ly / ll) * opt.cpuR * 0.3;
    if (!perf) {
      ctx.strokeStyle = opp.accent;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.65 + Math.sin(now / 60) * 0.3;
      ctx.beginPath();
      ctx.arc(s.cpuX, s.cpuY, opt.cpuR + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  drawHockeyFigure(ctx, opp, s.cpuX, s.cpuY, opt.cpuR, now,
    perf, light, s.cpu > s.me ? 1 : s.cpu < s.me ? -1 : 0, leanX);
  drawMallet(s.cpuX, s.cpuY, opt.cpuR, opp.mallet, opp.body,
    s.cpuFlashAt, leanX, leanY);
  if (!perf) {
    // opponent dressing on the mallet
    const x = s.cpuX;
    const y = s.cpuY;
    const r = opt.cpuR;
    ctx.fillStyle = opp.accent;
    ctx.strokeStyle = opp.accent;
    if (opp.accessory === "headband") {
      ctx.fillRect(x - r * 0.85, y - r * 0.62, r * 1.7, 8);
    } else if (opp.accessory === "ribbon") {
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y - r * 0.78);
        ctx.lineTo(x + sgn * r * 0.62, y - r * 1.12);
        ctx.lineTo(x + sgn * r * 0.62, y - r * 0.44);
        ctx.closePath();
        ctx.fill();
      }
    } else if (opp.accessory === "belt") {
      ctx.fillRect(x - r * 0.92, y + r * 0.34, r * 1.84, 10);
    } else if (opp.accessory === "shield") {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else if (opp.accessory === "mask") {
      ctx.fillRect(x - r * 0.8, y - r * 0.3, r * 1.6, 12);
    } else if (opp.accessory === "scarf") {
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y + r * 0.55);
      ctx.quadraticCurveTo(
        x - r * 1.25, y + r * 0.2 + Math.sin(now / 130) * 6,
        x - r * 1.55, y + r * 0.75);
      ctx.stroke();
    } else {
      // crown / star crown: three points on top
      for (const off of [-0.55, 0, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(x + off * r - 9, y - r * 0.72);
        ctx.lineTo(x + off * r, y - r * (off === 0 ? 1.3 : 1.12));
        ctx.lineTo(x + off * r + 9, y - r * 0.72);
        ctx.closePath();
        ctx.fill();
      }
      if (opp.accessory === "starcrown") {
        ctx.beginPath();
        ctx.arc(x, y - r * 1.42, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#fff8e1";
        ctx.fill();
      }
    }
    // eyes on the knob, watching the puck
    const ex = Math.max(-5, Math.min(5, (s.puckX - x) * 0.02));
    const ey = Math.max(-4, Math.min(6, (s.puckY - y) * 0.02));
    ctx.fillStyle = "#263238";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + leanX + sgn * r * 0.17 + ex,
        y + leanY - r * 0.05 + ey, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!perf) {
    // 自分の狐の耳と尻尾
    ctx.fillStyle = "#e65100";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s.meX + sgn * opt.meR * 0.4, s.meY - opt.meR * 0.7);
      ctx.lineTo(s.meX + sgn * opt.meR * 0.62, s.meY - opt.meR * 1.28);
      ctx.lineTo(s.meX + sgn * opt.meR * 0.88, s.meY - opt.meR * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff3e0";
      ctx.beginPath();
      ctx.moveTo(s.meX + sgn * opt.meR * 0.52, s.meY - opt.meR * 0.78);
      ctx.lineTo(s.meX + sgn * opt.meR * 0.62, s.meY - opt.meR * 1.1);
      ctx.lineTo(s.meX + sgn * opt.meR * 0.74, s.meY - opt.meR * 0.66);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e65100";
    }
    if (!light) {
      const wag = Math.sin(now / 240) * opt.meR * 0.2;
      ctx.strokeStyle = "#e65100";
      ctx.lineWidth = opt.meR * 0.36;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.meX - opt.meR * 0.85, s.meY + opt.meR * 0.5);
      ctx.quadraticCurveTo(
        s.meX - opt.meR * 1.55, s.meY + opt.meR * 0.45 + wag,
        s.meX - opt.meR * 1.66, s.meY - opt.meR * 0.18 + wag);
      ctx.stroke();
      ctx.strokeStyle = "#fff3e0";
      ctx.lineWidth = opt.meR * 0.2;
      ctx.beginPath();
      ctx.moveTo(s.meX - opt.meR * 1.6, s.meY + opt.meR * 0.02 + wag);
      ctx.lineTo(s.meX - opt.meR * 1.66, s.meY - opt.meR * 0.18 + wag);
      ctx.stroke();
    }
  }
  drawMallet(s.meX, s.meY, opt.meR, "#ffb300", "#e65100",
    s.meFlashAt, 0, 0);
  // charged stance ring / scattered-shot gap ring
  if ((s.chargeUntil ?? 0) > now || (s.recoverUntil ?? 0) > now) {
    ctx.strokeStyle = (s.chargeUntil ?? 0) > now
      ? "#ffd54f" : "rgba(179,229,252,0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.meX, s.meY, opt.meR + 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!perf && !light) {
    // 自分の目: パックを追う
    const ex = Math.max(-5, Math.min(5, (s.puckX - s.meX) * 0.02));
    const ey = Math.max(-5, Math.min(4, (s.puckY - s.meY) * 0.02));
    ctx.fillStyle = "#263238";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s.meX + sgn * opt.meR * 0.17 + ex,
        s.meY - opt.meR * 0.05 + ey, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // puck trail: 滑った軌跡が氷に残って消える
  if (!light && !perf && s.trail.length > 1) {
    ctx.lineCap = "round";
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1] as { x: number; y: number };
      const b = s.trail[i] as { x: number; y: number };
      const k = i / s.trail.length;
      ctx.strokeStyle = `rgba(255,213,79,${0.04 + k * 0.22})`;
      ctx.lineWidth = 3 + k * 11;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  stageShadow(ctx, s.meX, s.meY + opt.meR * 0.82, opt.meR * 0.9, perf);
  stageShadow(ctx, s.cpuX, s.cpuY + opt.cpuR * 0.82, opt.cpuR * 0.9, perf);
  stageShadow(ctx, s.puckX, s.puckY + 13, 14, perf);
  ctx.beginPath();
  ctx.arc(s.puckX, s.puckY, 15, 0, Math.PI * 2);
  ctx.fillStyle = perf ? "#102027" : "#fff8e1";
  ctx.fill();
  ctx.strokeStyle = perf ? "#102027" : "#f9a825";
  ctx.lineWidth = 4;
  ctx.stroke();
  if (!perf) {
    ctx.fillStyle = "#f9a825";
    ctx.beginPath();
    ctx.arc(s.puckX, s.puckY, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 打撃の衝撃輪: 強い一打ほど大きく速く広がる
  const hitAge = (now - s.hitAt) / 1000;
  if (!perf && hitAge >= 0 && hitAge < 0.3) {
    ctx.save();
    ctx.strokeStyle = "#fff8e1";
    ctx.globalAlpha = (1 - hitAge / 0.3) * (0.35 + s.hitHard * 0.6);
    ctx.lineWidth = 2 + s.hitHard * 4;
    ctx.beginPath();
    ctx.arc(s.hitX, s.hitY, 12 + hitAge * (150 + s.hitHard * 260),
      0, Math.PI * 2);
    ctx.stroke();
    if (!light && s.hitHard > 0.55) {
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + hitAge * 4;
        const r0 = 18 + hitAge * 220;
        ctx.beginPath();
        ctx.moveTo(s.hitX + Math.cos(a) * r0, s.hitY + Math.sin(a) * r0);
        ctx.lineTo(s.hitX + Math.cos(a) * (r0 + 22),
          s.hitY + Math.sin(a) * (r0 + 22));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // セーブの盾の弧と文字
  const saveAge = (now - s.saveAt) / 1000;
  if (saveAge >= 0 && saveAge < 0.55) {
    ctx.save();
    ctx.globalAlpha = 1 - saveAge / 0.55;
    ctx.strokeStyle = perf ? "#102027"
      : s.saveMine ? "#80deea" : "#ef9a9a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    const base = s.saveMine ? Math.PI : 0;
    ctx.beginPath();
    ctx.arc(s.saveX, s.saveY, 34 + saveAge * 46,
      base + Math.PI * 0.18, base + Math.PI * 0.82);
    ctx.stroke();
    if (!perf) {
      ctx.fillStyle = s.saveMine ? "#80deea" : "#ef9a9a";
      ctx.font = "900 21px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("セーブ！", s.saveX,
        s.saveY + (s.saveMine ? -44 - saveAge * 26 : 58 + saveAge * 26));
    }
    ctx.restore();
  }
  // ゴールの光: 入った側のゴール口から放射する
  const goalAge = (now - s.goalAt) / 1000;
  if (!perf && goalAge >= 0 && goalAge < 0.8) {
    ctx.save();
    const gy = s.goalMine ? 0 : H;
    const grad = ctx.createRadialGradient(
      W / 2, gy, 8, W / 2, gy, 300);
    grad.addColorStop(0, s.goalMine
      ? "rgba(255,213,79,0.55)" : "rgba(239,83,80,0.5)");
    grad.addColorStop(1, "rgba(255,213,79,0)");
    ctx.globalAlpha = 1 - goalAge / 0.8;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    if (!light) {
      ctx.strokeStyle = s.goalMine ? "#ffd54f" : "#ef9a9a";
      ctx.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const a = (s.goalMine ? 0.12 : Math.PI + 0.12) +
          (i / 8) * Math.PI * 0.76;
        const r0 = 30 + goalAge * 240;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r0, gy + Math.sin(a) * r0);
        ctx.lineTo(W / 2 + Math.cos(a) * (r0 + 34),
          gy + Math.sin(a) * (r0 + 34));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  drawFx(ctx, s.parts, s.popups, dt, perf);
  stageFinish(ctx, W, H, perf, light, "#4fc3f7", now);
  ctx.restore();
}

// ---------- 星屑バッティング ----------
// Twelve pitches against a ladder of eight pitchers. Each
// pitcher mixes pitch kinds (straight, fast, curve, slow,
// fork) and ball pitches outside the zone that must be
// taken; the pitcher reads the batter's lane habits and
// timing bias, and learns more every rematch win. Timing
// grades (芯/強打/ヒット/ファウル/空振り) with early/late
// milliseconds make every swing readable. Matches carry
// home 打撃の星屑 for permanent batting upgrades that
// survive rebirth.

interface BattingProps extends CardGameProps {
  muted: boolean;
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
}

type BattingMode = "single" | "streak" | "shin";
const BATTING_MODES: {
  id: BattingMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだ投手と12球勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で投手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で打撃の星屑が増え、倒した投手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの投手限定。再戦学習が一段進んだ条件で戦い、打撃の星屑は1.5倍。得点は正規化される" },
];

const PITCH_INFO: Record<BattingPitchKind, {
  name: string; dur: number; bend: number; drop: number;
  winMul: number; color: string;
}> = {
  straight: { name: "直球", dur: 0.92, bend: 0, drop: 0, winMul: 1, color: "#ef5350" },
  fast: { name: "速球", dur: 0.74, bend: 0, drop: 0, winMul: 0.9, color: "#ff7043" },
  curve: { name: "変化球", dur: 1.12, bend: 150, drop: 0, winMul: 1, color: "#42a5f5" },
  slow: { name: "緩い球", dur: 1.38, bend: -40, drop: 0, winMul: 1.05, color: "#ab47bc" },
  fork: { name: "落ちる球", dur: 1.02, bend: 0, drop: 90, winMul: 0.8, color: "#26a69a" },
};
const BAT_PITCHES = 12;

export function BaseballGame(props: BattingProps) {
  const { light, perf, power, fee, muted } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<
    "select" | "match" | "choice">("select");
  const [mode, setMode] = useState<BattingMode>("single");
  const [curTier, setCurTier] = useState(1);
  const [matchKey, setMatchKey] = useState(0);
  const [choice, setChoice] = useState<{
    wins: number; shards: number; nextName: string;
  } | null>(null);
  const runRef = useRef({
    mode: "single" as BattingMode, wins: 0,
    beaten: [] as number[], scores: [] as number[],
    shards: 0, hr: 0, bestDist: 0,
  });
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.battingBestTier + 1)));
  const [lane, setLane] = useState(1);
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [msg, setMsg] = useState("投手を選んで試合を始めよう");
  const [hud, setHud] = useState({
    pitch: 1, raw: 0, target: 1000, hr: 0, combo: 0, shards: 0,
  });
  const doneRef = useRef(false);
  const laneRef = useRef(1);
  laneRef.current = lane;
  const sRef = useRef({
    phase: "windup" as "windup" | "flight" | "result",
    phaseAt: 0, clockMs: 0,
    kind: "straight" as BattingPitchKind,
    lane: 1, isBall: false, pitchNo: 0,
    raw: 0, hr: 0, perfects: 0, combo: 0, bestDist: 0,
    swingAt: -1, resultText: "", flyDist: 0, flyLane: 1,
    laneHist: [] as number[], timingHist: [] as number[],
    kindHist: [] as BattingPitchKind[], swungAtBalls: 0,
    parts: [] as Particle[], popups: [] as Popup[],
    shake: 0, excite: 0, swingAnimAt: -9999,
    pitcher: BATTING_PITCHERS[0] as BattingPitcherDef,
    swing: (): void => undefined,
  });

  const up = props.battingUpgrades;
  const upTotal = BATTING_UPGRADES.reduce(
    (a, d) => a + (up[d.id] ?? 0), 0);
  const unlockedTier = Math.min(8, props.battingBestTier + 1);
  const selPitcher = BATTING_PITCHERS[tier - 1] as BattingPitcherDef;
  const selBeaten = tier <= props.battingBestTier;
  // 真剣勝負は撃破済み限定。未撃破を選んだら一騎打ちになる
  const effMode: BattingMode =
    mode === "shin" && !selBeaten ? "single" : mode;
  const rematchLv = (props.battingTierWins[String(tier)] ?? 0) +
    (effMode === "shin" ? 1 : 0);
  const selTarget = battingTarget(selPitcher.target, rematchLv);

  const startBout = (boutTier: number) => {
    const s = sRef.current;
    const pitcher = BATTING_PITCHERS[boutTier - 1] as BattingPitcherDef;
    s.pitcher = pitcher;
    s.pitchNo = 0;
    s.raw = 0; s.hr = 0; s.perfects = 0; s.combo = 0; s.bestDist = 0;
    s.laneHist = []; s.timingHist = []; s.kindHist = [];
    s.swungAtBalls = 0;
    s.parts = []; s.popups = []; s.shake = 0; s.excite = 0;
    s.phase = "windup";
    s.clockMs = 0;
    s.phaseAt = 0;
    s.swingAt = -1;
    doneRef.current = false;
    setCurTier(boutTier);
    setMatchKey((k) => k + 1);
    setScreen("match");
    const lv = (props.battingTierWins[String(boutTier)] ?? 0) +
      (runRef.current.mode === "shin" ? 1 : 0);
    setMsg(`第1球！ ${pitcher.title} ${pitcher.name} が相手。` +
      `目標${battingTarget(pitcher.target, lv)}点`);
  };

  const startMatch = () => {
    runRef.current = {
      mode: effMode, wins: 0, beaten: [], scores: [],
      shards: 0, hr: 0, bestDist: 0,
    };
    setChoice(null);
    startBout(tier);
  };

  // 勝ち抜き挑戦の精算: 勝った試合の平均得点に連勝ボーナスを
  // 足す。負けた試合は半分の重みで混ざるので、切り上げずに
  // 負けると得点も下がる
  const streakScore = (scores: number[], wins: number): number => {
    if (scores.length === 0) return 0;
    const won = scores.slice(0, wins);
    const lost = scores.slice(wins);
    const wSum = won.reduce((a, b) => a + b, 0) +
      lost.reduce((a, b) => a + b, 0) * 0.5;
    const wN = wins + lost.length * 0.5;
    const mean = wN > 0 ? wSum / wN : 0;
    return Math.round(mean + Math.min(54, 18 * Math.max(0, wins - 1)));
  };

  const settleStreak = () => {
    const run = runRef.current;
    const bonus = run.wins * Math.max(0, run.wins - 1);
    const shards = run.shards + bonus;
    const score = streakScore(run.scores, run.wins);
    const top = run.beaten.length
      ? Math.max(...run.beaten) : 0;
    props.onBattingRun(shards, top, run.bestDist, {
      beatenTiers: run.beaten, streakWins: run.wins,
    });
    onFinishRef.current(score, Math.min(1, score / 1500),
      `バッティング勝ち抜き挑戦 ${run.wins}連勝` +
      `（本塁打${run.hr}本・最長${run.bestDist}メートル` +
      `・打撃の星屑+${shards}個） ${score}点`);
  };

  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;

  useEffect(() => {
    if (screen !== "match") return;
    const s = sRef.current;
    s.phaseAt = s.clockMs;
    const pitcher = s.pitcher;
    const runMode = runRef.current.mode;
    const rematchLv = (props.battingTierWins[String(pitcher.tier)] ?? 0) +
      (runMode === "shin" ? 1 : 0);
    const target = battingTarget(pitcher.target, rematchLv);
    const windowSec = (0.09 + power * 0.012 +
      battingCoreSec(up["core"] ?? 0)) * battingWindowMul(rematchLv);
    const stepSec = battingStepSec(up["step"] ?? 0);
    const armMul = battingArmMul(up["arm"] ?? 0);
    const focusMul = battingFocusMul(up["focus"] ?? 0);
    const harvestMul = battingHarvestMul(up["harvest"] ?? 0);
    const eyeTell = battingEyeTell(up["eye"] ?? 0);
    const durMul = battingDurMul(pitcher.durMul, rematchLv) *
      (1 + power * 0.02);
    let raf = 0;
    let last = performance.now();
    let audio: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (
      freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0,
    ) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(
            slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const noise = (dur: number, gain: number, freq: number) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start(); src.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const crack = (grade: number) => {
      // bat crack: brighter and louder the better the contact
      noise(0.12 + grade * 0.05, 0.1 + grade * 0.06, 1400 + grade * 900);
      tone(180 + grade * 120, 0.16, 0.1, "sine", 60);
      if (grade >= 3) noise(1.2, 0.1, 900); // crowd roar
    };
    // generated BGM: a bright stadium groove. 軽量 keeps
    // bass + hat only; パフォーマンス and mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [98, 0, 98, 0, 110, 0, 98, 0,
        87.3, 0, 87.3, 0, 98, 0, 130.8, 0];
      const chord = [392, 493.9, 587.3];
      const note = (
        freq: number, at: number, dur: number, gain: number,
        type: OscillatorType,
      ) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const bpm = 112 + pitcher.tier * 3 + (s.combo >= 3 ? 8 : 0);
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current && s.phase !== "result") {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.92, 0.09, "triangle");
            if (!light && i % 8 === 4)
              for (const f of chord)
                note(f, nextAt, stepDur * 0.8, 0.018, "square");
            if (i % 4 === 0) note(65, nextAt, 0.12, 0.09, "sine");
            if (i % 2 === 1 && !light)
              note(7000, nextAt, 0.03, 0.007, "square");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();

    const shardsNow = (win: boolean) => Math.floor(
      battingShardGain(pitcher.tier, win, s.hr, s.perfects) *
      harvestMul * (runMode === "shin" ? 1.5 : 1));
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.raw >= target;
      let score = battingConvertScore(
        s.raw, pitcher.tier, upTotal, power);
      if (runMode === "shin") score = Math.round(score / 1.15);
      const shards = shardsNow(win);
      if (runMode === "streak") {
        const run = runRef.current;
        run.scores.push(score);
        run.shards += shards;
        run.hr += s.hr;
        if (s.bestDist > run.bestDist) run.bestDist = s.bestDist;
        if (win) {
          run.wins += 1;
          run.beaten.push(pitcher.tier);
          if (pitcher.tier < 8) {
            const next = BATTING_PITCHERS[pitcher.tier] as
              BattingPitcherDef;
            setChoice({
              wins: run.wins,
              shards: run.shards +
                run.wins * Math.max(0, run.wins - 1),
              nextName: `${next.title} ${next.name}`,
            });
            setScreen("choice");
            return;
          }
        }
        settleStreak();
        return;
      }
      props.onBattingRun(shards, win ? pitcher.tier : 0, s.bestDist,
        runMode === "shin" && win ? { shinTier: pitcher.tier } : undefined);
      onFinishRef.current(score, Math.min(1, score / 1500),
        `バッティング${runMode === "shin" ? "真剣勝負" : ""} ` +
        `${pitcher.title} ${pitcher.name} に${win ? "勝ち" : "負け"}` +
        `（${Math.round(s.raw)}/${target}点・本塁打${s.hr}本・最長${s.bestDist}メートル` +
        `・打撃の星屑+${shards}個） ${score}点`);
    };
    const newPitch = (now: number) => {
      const pick = pitcherChoice({
        laneHistory: s.laneHist, timingHistory: s.timingHist,
        lastKinds: s.kindHist, pitchNo: s.pitchNo,
        score: s.raw, power, rand: Math.random,
        mix: pitcher.mix,
        ballRate: battingBallRate(pitcher.ballRate, rematchLv),
        readMul: battingReadMul(pitcher.tier, rematchLv),
        swungAtBalls: s.swungAtBalls,
      });
      s.kind = pick.kind;
      s.lane = pick.lane;
      s.isBall = pick.isBall;
      s.kindHist.push(pick.kind);
      s.phase = "windup";
      s.phaseAt = now;
      s.swingAt = -1;
      s.resultText = "";
      setMsg(power >= 2
        ? `${s.pitchNo + 1}球目、投手の構え… ${PITCH_INFO[s.kind].name}が来る！`
        : `${s.pitchNo + 1}球目、投手が構えた… 狙いを決めよう`);
    };
    const resolve = (now: number, swung: boolean) => {
      const info = PITCH_INFO[s.kind];
      const dur = info.dur * durMul;
      const ideal = s.phaseAt + dur * 1000;
      const err = swung ? (now - ideal) / 1000 : 9;
      const laneErr = Math.abs(laneRef.current - s.lane);
      const win = windowSec * info.winMul;
      const ae = err > 0 ? Math.max(0, err - stepSec) : Math.abs(err);
      let pts = 0;
      let grade = 0; // 0 miss, 1 foul, 2 hit, 3 strong, 4 core
      let text = "";
      let dist = 0;
      if (s.isBall) {
        if (!swung) {
          pts = 50; grade = 2; text = "見極めた！";
          s.combo += 1;
          tone(880, 0.1, 0.05, "sine");
        } else {
          text = "空振り（ボール球に手を出した）";
          s.combo = 0;
          s.swungAtBalls += 1;
          noise(0.18, 0.05, 1200);
        }
      } else if (!swung) {
        text = "見逃し…";
        s.combo = 0;
        tone(220, 0.14, 0.05, "square");
      } else if (laneErr === 0 && ae <= win * 0.5) {
        pts = 180; grade = 4; text = "芯を捉えた！ホームラン！！";
        dist = Math.round(118 + (1 - ae / (win * 0.5)) * 24 +
          (armMul - 1) * 40);
        s.hr += 1;
        s.perfects += 1;
        s.shake = 10;
        s.excite = 1;
        if (!light) burst(s.parts, W / 2, 170, "#ffd54f", 70, 460);
        crack(3);
      } else if (laneErr === 0 && ae <= win) {
        pts = 120; grade = 3; text = "強打！フェンス直撃";
        dist = Math.round(88 + (1 - ae / win) * 24);
        s.excite = Math.max(s.excite, 0.6);
        if (!light) burst(s.parts, W / 2, 210, "#ffe082", 36, 340);
        crack(2);
      } else if (laneErr <= 1 && ae <= win * 1.9) {
        pts = laneErr === 0 ? 80 : 55; grade = 2;
        text = laneErr === 0 ? "ヒット！" : "詰まりながらもヒット！";
        dist = Math.round(52 + Math.random() * 26);
        if (!light) burst(s.parts, W / 2, 250, "#69f0ae", 22, 280);
        crack(1);
      } else if (ae <= win * 3.2 && laneErr <= 1) {
        pts = 20; grade = 1; text = "ファウル";
        noise(0.1, 0.04, 2000);
      } else {
        text = laneErr >= 2 ? "空振り（狙いが外れた）" : "空振り！";
        s.combo = 0;
        noise(0.18, 0.05, 1200);
      }
      if (pts >= 55) {
        s.combo += 1;
        if (s.combo >= 2)
          pts += Math.min(50, (s.combo - 1) * 10 * focusMul);
        pts = Math.round(pts * armMul);
      }
      if (dist > s.bestDist) s.bestDist = dist;
      s.raw += pts;
      s.laneHist.push(laneRef.current);
      s.timingHist.push(swung && !s.isBall ? err : 9);
      s.resultText = pts > 0 ? `${text} +${pts}点` : text;
      s.popups.push({
        x: W / 2, y: 140, size: grade >= 4 ? 52 : grade >= 3 ? 44 : 38,
        text: dist > 0 ? `${text} ${dist}メートル` : s.resultText,
        color: grade >= 4 ? "#ffd54f" : grade >= 2 ? "#69f0ae" : "#ef9a9a",
        life: 0,
      });
      const timing = !swung || s.isBall ? ""
        : Math.abs(err) < 0.025 ? "・タイミングぴったり"
        : err < 0 ? `・${Math.round(-err * 1000)}ミリ秒早い`
        : `・${Math.round(err * 1000)}ミリ秒遅い`;
      setMsg(`${s.pitchNo + 1}球目 ${info.name}${s.isBall ? "（ボール球）" : ""}：${s.resultText}${timing}`);
      s.phase = "result";
      s.phaseAt = now;
      s.flyDist = dist;
      s.flyLane = laneRef.current;
      setHud({
        pitch: Math.min(BAT_PITCHES, s.pitchNo + 1),
        raw: Math.round(s.raw), target, hr: s.hr, combo: s.combo,
        shards: shardsNow(s.raw >= target),
      });
    };
    s.swing = () => {
      const now = s.clockMs;
      if (doneRef.current) return;
      if (s.phase === "flight" && s.swingAt < 0) {
        s.swingAt = now;
        s.swingAnimAt = now;
        resolve(now, true);
      } else if (s.phase === "windup") {
        s.swingAnimAt = now;
        setMsg("まだ投げていない。ボールが来てから振ろう");
      }
    };
    newPitch(s.clockMs);
    setHud({
      pitch: 1, raw: 0, target, hr: 0, combo: 0, shards: 0,
    });

    const step = () => {
      const wall = performance.now();
      const dt = Math.max(0, Math.min(0.033, (wall - last) / 1000));
      last = wall;
      s.clockMs += dt * 1000;
      const now = s.clockMs;
      const info = PITCH_INFO[s.kind];
      const dur = info.dur * durMul;
      s.excite = Math.max(0, s.excite - dt * 0.45);
      if (!doneRef.current) {
        if (s.phase === "windup" && now - s.phaseAt > 850) {
          s.phase = "flight";
          s.phaseAt = now;
        } else if (s.phase === "flight" &&
          now - s.phaseAt > dur * 1000 + windowSec * 3400) {
          resolve(now, false);
        } else if (s.phase === "result" && now - s.phaseAt > 1250) {
          s.pitchNo += 1;
          if (s.pitchNo >= BAT_PITCHES) {
            finish();
          } else {
            newPitch(now);
            setHud({
              pitch: s.pitchNo + 1, raw: Math.round(s.raw), target,
              hr: s.hr, combo: s.combo,
              shards: shardsNow(s.raw >= target),
            });
          }
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawBatting(ctx, s, now, dt, perf, light, laneRef.current, eyeTell);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setLane((v) => Math.max(0, v - 1));
      if (e.key === "ArrowRight") setLane((v) => Math.min(2, v + 1));
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        s.swing();
      }
    };
    window.addEventListener("keydown", down);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, matchKey]);

  if (screen === "select") {
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>星屑バッティング</span>
          <span>打撃の星屑 {props.battingShards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
        </Hud>
        <p className={`mt-2 font-black ${perf ? "text-[17px] text-[#102027]" : "text-[15.5px] text-white"}`}>
          投手を選ぼう。12球で目標点を超えれば勝ちで、次の投手と球場が開く。
          同じ投手は勝つたび球が速くなり、構えも読みにくくなって、ボール球と目標点も増え、狙いの読みも鋭くなる
          {props.battingBestTier > 0 &&
            `（最高到達: ${BATTING_PITCHERS[props.battingBestTier - 1]?.name}撃破）`}
          {props.battingBestDist > 0 && ` 最長${props.battingBestDist}メートル`}
          {props.battingStreakBest > 0 &&
            ` 勝ち抜き最高${props.battingStreakBest}連勝`}
          {props.battingShinBestTier > 0 &&
            ` 真剣勝負最高 ${BATTING_PITCHERS[props.battingShinBestTier - 1]?.name}撃破`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {BATTING_MODES.map((m) => (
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
              <span className="block text-[16.5px]">{m.name}</span>
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-[14px] font-bold ${perf ? "text-[#37474f]" : "text-white/85"}`}>
          {(BATTING_MODES.find((m) => m.id === mode) as
            typeof BATTING_MODES[number]).desc}
          {mode === "shin" && !selBeaten &&
            "。選んだ投手はまだ撃破していないので一騎打ちになる"}
          {mode === "streak" &&
            `。${selPitcher.name}から始めて最後の投手まで進める`}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {BATTING_PITCHERS.map((p) => {
            const locked = p.tier > unlockedTier;
            const beaten = p.tier <= props.battingBestTier;
            const wins = props.battingTierWins[String(p.tier)] ?? 0;
            return (
              <button
                key={p.tier}
                type="button"
                disabled={locked}
                aria-label={locked
                  ? `${p.title} ${p.name}（前の投手に勝つと開く）`
                  : `${p.title} ${p.name} を選ぶ（${p.stadium}・目標${battingTarget(p.target, wins)}点）`}
                aria-pressed={tier === p.tier}
                onClick={() => setTier(p.tier)}
                className={`rounded-2xl px-3 py-2.5 text-left font-black ${
                  perf
                    ? tier === p.tier
                      ? "bg-[#102027] text-white"
                      : "bg-[#eceff1] text-[#102027]"
                    : tier === p.tier
                      ? "bg-[#f9a825] text-[#263238]"
                      : "bg-white/12 text-white"
                } ${locked ? "opacity-45" : ""}`}
              >
                <span className="block text-[16px]">
                  {p.tier}. {p.title} {p.name}{beaten ? " ★" : ""}
                </span>
                <span className="block text-[13px] font-bold opacity-85">
                  {locked ? "前の投手に勝つと開く"
                    : `${p.stadium}・目標${battingTarget(p.target, wins)}点`}
                  {wins > 0 && `（再戦の段階${wins}・学習中）`}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  {p.trait}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  得意球: {p.signature}・{p.habit}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/8 text-white"}`}>
          <p className="font-black">
            打撃の星屑で永続強化（消えない） 残り{props.battingShards}個
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {BATTING_UPGRADES.map((def) => {
              const lv = up[def.id] ?? 0;
              const cost = battingUpgradeCost(def, lv);
              const afford = props.battingShards >= cost;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!afford}
                  aria-label={`${def.name}を打撃の星屑${cost}個で強化する`}
                  onClick={() => props.onBuyBattingUpgrade(def.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left font-black ${
                    perf ? "bg-white text-[#102027]" : "bg-white/10 text-white"
                  } ${afford ? "" : "opacity-55"}`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px] text-white"
                    style={{ background: def.color }}
                  >{def.mark}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px]">{def.name} 段階{lv}</span>
                    <span className="block text-[13px] font-bold opacity-80">
                      {battingUpgradeText(def.id, lv)} → {battingUpgradeText(def.id, lv + 1)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f9a825] px-2 py-1 text-[14px] text-[#263238]">
                    {cost}個
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13.5px] font-bold opacity-80">
            打撃の星屑は試合で持ち帰る。勝つと{5 + 3 * tier}個以上、本塁打ごとに+2個。放置では1個も入らない。
            永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと打撃の星屑に効く
          </p>
        </div>
        <button
          type="button"
          aria-label="星屑バッティングを始める"
          onClick={startMatch}
          className="mt-3 w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[22px] font-black text-white active:scale-[0.98]"
        >
          {effMode === "streak"
            ? `${selPitcher.name}から勝ち抜き挑戦を始める（目標${selTarget}点から）`
            : effMode === "shin"
              ? `${selPitcher.title} ${selPitcher.name} と真剣勝負（12球・目標${selTarget}点）`
              : `${selPitcher.title} ${selPitcher.name} と戦う（12球・目標${selTarget}点）`}
        </button>
        <Msg perf={perf}>
          狙いを決めて、ボールが手元に来た瞬間にスイング。ボール球は見送ると得点
        </Msg>
      </div>
    );
  }

  if (screen === "choice" && choice) {
    const nextTier = Math.min(8, curTier + 1);
    const next = BATTING_PITCHERS[nextTier - 1] as BattingPitcherDef;
    const nextLv = props.battingTierWins[String(nextTier)] ?? 0;
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>勝ち抜き挑戦</span>
          <span>{choice.wins}連勝</span>
          <span>打撃の星屑 {choice.shards}個</span>
        </Hud>
        <p className={`mt-3 text-[19px] font-black ${perf ? "text-[#102027]" : "text-white"}`}>
          {choice.wins}連勝！ 次は{choice.nextName}
          （{next.stadium}・目標{battingTarget(next.target, nextLv)}点）。
          負けると連勝はそこで終わり、得点も下がる
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            aria-label="次の投手へ進む"
            onClick={() => { setChoice(null); startBout(nextTier); }}
            className="w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[20px] font-black text-white active:scale-[0.98]"
          >
            次の投手へ進む（{choice.nextName}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            onClick={() => settleStreak()}
            className={`w-full rounded-2xl px-4 py-3 text-[18px] font-black active:scale-[0.98] ${
              perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
            }`}
          >
            持ち点を精算して切り上げる（打撃の星屑{choice.shards}個を持ち帰る）
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        {runRef.current.mode === "streak" &&
          <span>勝ち抜き {runRef.current.wins}連勝中</span>}
        {runRef.current.mode === "shin" && <span>真剣勝負</span>}
        <span>{hud.pitch}/{BAT_PITCHES}球</span>
        <span>得点 {hud.raw}/{hud.target}</span>
        <span>本塁打 {hud.hr}</span>
        {hud.combo >= 2 && <span>{hud.combo}連続</span>}
        <span>持ち帰り予定 打撃の星屑{hud.shards}個</span>
        <button
          type="button"
          aria-label={musicOff ? "音楽を出す" : "音楽を消す"}
          className={`rounded-full px-3 py-1 font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
          onClick={() => {
            setMusicOff(!musicOff);
            musicOffRef.current = !musicOff;
          }}
        >音楽 {musicOff ? "消" : "出"}</button>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="バッティングの画面。狙いを選んで、ボールが手元に来た瞬間にスイングボタンを押す。ボール球は見送る"
        onPointerDown={() => sRef.current.swing()}
      />
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {(["左を狙う", "中を狙う", "右を狙う"] as const).map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-pressed={lane === i}
            className={btnCls(perf, lane === i)}
            onClick={() => setLane(i)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          aria-label="スイングする"
          className={`rounded-2xl bg-[#c62828] px-8 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[24px]" : "text-[22px]"}`}
          onPointerDown={() => sRef.current.swing()}
        >
          スイング！
        </button>
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// Canvas drawing for the batting match: stadium per pitcher,
// crowd that bounces on home runs, a distinct pitcher, the
// batter's swing, pitch bend/drop/ball drift, timing ring,
// and the batted ball's flight. パフォーマンス is flat
// shapes on white with only the necessary marks.
function drawBatting(
  ctx: CanvasRenderingContext2D,
  s: {
    phase: "windup" | "flight" | "result"; phaseAt: number; clockMs: number;
    kind: BattingPitchKind; lane: number; isBall: boolean;
    pitcher: BattingPitcherDef; parts: Particle[]; popups: Popup[];
    shake: number; excite: number; swingAnimAt: number;
    flyDist: number; flyLane: number;
  },
  now: number, dt: number, perf: boolean, light: boolean,
  aimLane: number, eyeTell: number,
) {
  const pitcher = s.pitcher;
  const info = PITCH_INFO[s.kind];
  ctx.save();
  if (s.shake > 0 && !perf) {
    ctx.translate((Math.random() - 0.5) * s.shake,
      (Math.random() - 0.5) * s.shake);
    s.shake *= 0.85;
    if (s.shake < 0.4) s.shake = 0;
  }
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, pitcher.sky[0]);
    sky.addColorStop(0.52, pitcher.sky[1]);
    sky.addColorStop(0.53, "#2e7d32");
    sky.addColorStop(1, "#1b5e20");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // stands + crowd (bounces when excited)
    ctx.fillStyle = "rgba(10,16,32,0.55)";
    ctx.fillRect(0, 52, W, 62);
    if (!light) {
      const bounce = s.excite > 0.05
        ? Math.abs(Math.sin(now / 90)) * 7 * s.excite : 0;
      for (let i = 0; i < 130; i++) {
        const cx = (i * 61) % W;
        const cy = 62 + ((i * 37) % 44) - bounce * ((i % 3) / 2);
        ctx.fillStyle = ["#f4ecd8", "#90caf9", "#f48fb1", "#ffe082"][i % 4] as string;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // floodlights + scoreboard
    for (const lx of [64, W - 64]) {
      ctx.fillStyle = "rgba(255,248,225,0.95)";
      ctx.beginPath();
      ctx.arc(lx, 36, 16, 0, Math.PI * 2);
      ctx.fill();
      if (!light) {
        const glow = ctx.createRadialGradient(lx, 36, 4, lx, 36, 90);
        glow.addColorStop(0, "rgba(255,248,225,0.35)");
        glow.addColorStop(1, "rgba(255,248,225,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, 36, 90, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(8,14,28,0.85)";
    ctx.fillRect(W / 2 - 150, 8, 300, 40);
    ctx.strokeStyle = pitcher.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 150, 8, 300, 40);
    ctx.fillStyle = pitcher.accent;
    ctx.font = "900 21px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(pitcher.stadium, W / 2, 36);
    // field stripes + mound + home dirt
    if (!light) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 6; i += 2)
        ctx.fillRect((W / 6) * i, H * 0.53, W / 6, H * 0.47);
    }
    ctx.fillStyle = "#8d6e63";
    ctx.beginPath();
    ctx.ellipse(W / 2, 196, 74, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 30, 230, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    // foul lines
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, H - 44);
    ctx.lineTo(30, 196);
    ctx.moveTo(W / 2, H - 44);
    ctx.lineTo(W - 30, 196);
    ctx.stroke();
    // stadium scenery per pitcher (cg-bat-venue-1221):
    // dome ribs, spiral wall, wind flags, waterfall,
    // sunset band, lantern row, crown pillars, magic ring
    if (!light) {
      const t = pitcher.tier;
      ctx.save();
      if (t === 1) {
        ctx.strokeStyle = "rgba(255,213,79,0.35)";
        ctx.lineWidth = 4;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(W / 2, 210, 300 + i * 46, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
      } else if (t === 2) {
        ctx.strokeStyle = "rgba(244,143,177,0.5)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) {
          const r = 12 + a * 13;
          const x = 120 + Math.cos(a) * r;
          const y = 120 + Math.sin(a) * r * 0.55;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) {
          const r = 12 + a * 13;
          const x = W - 120 - Math.cos(a) * r;
          const y = 120 + Math.sin(a) * r * 0.55;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (t === 3) {
        for (const fx of [90, 190, W - 190, W - 90]) {
          ctx.strokeStyle = "rgba(255,255,255,0.7)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(fx, 150); ctx.lineTo(fx, 92);
          ctx.stroke();
          const flap = Math.sin(now / 130 + fx) * 6;
          ctx.fillStyle = "#ff8a65";
          ctx.beginPath();
          ctx.moveTo(fx, 92);
          ctx.lineTo(fx + 44, 100 + flap);
          ctx.lineTo(fx, 112);
          ctx.closePath(); ctx.fill();
        }
      } else if (t === 4) {
        for (const fx of [70, W - 110]) {
          const grad = ctx.createLinearGradient(0, 60, 0, 210);
          grad.addColorStop(0, "rgba(128,222,234,0.75)");
          grad.addColorStop(1, "rgba(128,222,234,0.08)");
          ctx.fillStyle = grad;
          ctx.fillRect(fx, 60, 40, 150);
          ctx.fillStyle = "rgba(255,255,255,0.8)";
          for (let i = 0; i < 5; i++) {
            const fy = 70 + ((now / 6 + i * 34) % 135);
            ctx.fillRect(fx + 6 + i * 7, fy, 3, 16);
          }
        }
      } else if (t === 5) {
        ctx.fillStyle = "rgba(255,138,101,0.85)";
        ctx.beginPath();
        ctx.arc(W / 2, 128, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,213,79,0.35)";
        ctx.beginPath();
        ctx.arc(W / 2, 128, 52, 0, Math.PI * 2);
        ctx.fill();
      } else if (t === 6) {
        for (let i = 0; i < 9; i++) {
          const lx = 70 + i * ((W - 140) / 8);
          const ly = 66 + Math.sin(i * 1.2) * 8;
          ctx.strokeStyle = "rgba(255,236,179,0.6)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lx, 40); ctx.lineTo(lx, ly); ctx.stroke();
          ctx.fillStyle = i % 2 ? "#f9a825" : "#ef5350";
          ctx.beginPath();
          ctx.ellipse(lx, ly + 12, 11, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t === 7) {
        for (const fx of [60, 150, W - 150, W - 60]) {
          ctx.fillStyle = "rgba(255,213,79,0.75)";
          ctx.fillRect(fx - 9, 58, 18, 130);
          ctx.fillRect(fx - 14, 48, 28, 12);
          ctx.fillRect(fx - 14, 186, 28, 12);
        }
        ctx.fillStyle = "#ffd54f";
        ctx.font = "900 30px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", W / 2, 78);
      } else {
        ctx.strokeStyle = "rgba(227,197,101,0.8)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(W / 2, 118, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(179,157,219,0.6)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(W / 2, 118, 96, 26, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const a = now / 900 + i * (Math.PI * 2 / 7);
          ctx.fillStyle = "#fff8e1";
          ctx.beginPath();
          ctx.arc(W / 2 + Math.cos(a) * 58, 118 + Math.sin(a) * 58,
            3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    // crowd wave on big contact: a bright band sweeps the
    // stands while excitement lasts
    if (!light && s.excite > 0.25) {
      const wx = ((now / 2.2) % (W + 240)) - 120;
      ctx.fillStyle = "rgba(255,248,225,0.28)";
      ctx.fillRect(wx - 60, 52, 120, 62);
    }
  }
  // strike zone lanes
  const laneX = [W / 2 - 120, W / 2, W / 2 + 120];
  for (let i = 0; i < 3; i++) {
    const x = laneX[i] as number;
    const active = aimLane === i;
    ctx.strokeStyle = active
      ? (perf ? "#e65100" : "#ffd54f")
      : perf ? "#b0bec5" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = active ? 6 : 3;
    ctx.strokeRect(x - 52, H - 190, 104, 130);
    ctx.fillStyle = active
      ? (perf ? "#e65100" : "#ffd54f")
      : perf ? "#607d8b" : "rgba(255,255,255,0.7)";
    ctx.font = "900 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(["左", "中", "右"][i] as string, x, H - 42);
  }
  // pitcher: body, head, ears, cap, windup arm, glove
  const px = W / 2;
  const py = 168;
  const sz = pitcher.size;
  const wind = s.phase === "windup"
    ? Math.min(1, (now - s.phaseAt) / 850) : 1;
  ctx.fillStyle = perf ? "#102027" : pitcher.body;
  ctx.beginPath();
  ctx.ellipse(px, py + 34 * sz, 30 * sz, 40 * sz, 0, 0, Math.PI * 2);
  ctx.fill();
  // uniform stripe + belt
  if (!perf) {
    ctx.fillStyle = pitcher.accent;
    ctx.fillRect(px - 30 * sz, py + 52 * sz, 60 * sz, 7);
    ctx.fillRect(px - 3, py + 2, 6, 52 * sz);
  }
  ctx.beginPath();
  ctx.arc(px, py - 16 * sz, 24 * sz, 0, Math.PI * 2);
  ctx.fillStyle = perf ? "#102027" : "#f4a259";
  ctx.fill();
  ctx.fillStyle = perf ? "#102027" : "#e65100";
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(px + sgn * 20 * sz, py - 32 * sz);
    ctx.lineTo(px + sgn * 30 * sz, py - 58 * sz);
    ctx.lineTo(px + sgn * 6 * sz, py - 40 * sz);
    ctx.closePath();
    ctx.fill();
  }
  // muzzle + eyes
  if (!perf) {
    ctx.fillStyle = "#fff3e0";
    ctx.beginPath();
    ctx.ellipse(px, py - 6 * sz, 12 * sz, 8 * sz, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#263238";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(px + sgn * 9 * sz, py - 20 * sz, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = perf ? "#102027" : pitcher.cap;
  ctx.beginPath();
  ctx.arc(px, py - 26 * sz, 25 * sz, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(px - 25 * sz, py - 28 * sz, 50 * sz, 7);
  // stance and accessory per pitcher: leg-kick height,
  // brows, ribbon / headband / scarf / glasses / crown /
  // mask, and a swaying tail. パフォーマンス keeps only
  // the size and the leg-kick silhouette.
  const kickH = [26, 34, 58, 18, 30, 38, 44, 48][pitcher.tier - 1] as number;
  ctx.strokeStyle = perf ? "#102027" : pitcher.body;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px - 12 * sz, py + 62 * sz);
  ctx.lineTo(px - 12 * sz - wind * 16, py + 62 * sz - wind * kickH * sz);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + 12 * sz, py + 62 * sz);
  ctx.lineTo(px + 16 * sz, py + 92 * sz);
  ctx.stroke();
  if (!perf) {
    const sway = Math.sin(now / 420 + pitcher.tier) * 7;
    ctx.strokeStyle = pitcher.body;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(px - 28 * sz, py + 58 * sz);
    ctx.quadraticCurveTo(px - 58 * sz, py + 44 * sz + sway,
      px - 66 * sz, py + 16 * sz + sway);
    ctx.stroke();
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 3.5;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px + sgn * 4 * sz, py - 27 * sz);
      ctx.lineTo(px + sgn * 14 * sz, py - 30 * sz);
      ctx.stroke();
    }
    if (pitcher.tier === 2) {
      ctx.fillStyle = "#f48fb1";
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(px + 24 * sz + sgn * 10, py - 44 * sz,
          11, 7, sgn * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pitcher.tier === 3) {
      ctx.fillStyle = "#ff8a65";
      ctx.fillRect(px - 25 * sz, py - 34 * sz, 50 * sz, 8);
      const flutter = Math.sin(now / 110) * 5;
      ctx.beginPath();
      ctx.moveTo(px - 25 * sz, py - 30 * sz);
      ctx.lineTo(px - 48 * sz, py - 22 * sz + flutter);
      ctx.lineTo(px - 25 * sz, py - 20 * sz);
      ctx.closePath(); ctx.fill();
    } else if (pitcher.tier === 5) {
      ctx.strokeStyle = "#80deea";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px - 16 * sz, py + 6 * sz);
      ctx.quadraticCurveTo(px - 44 * sz, py + 20 * sz + sway,
        px - 52 * sz, py + 48 * sz + sway);
      ctx.stroke();
    } else if (pitcher.tier === 6) {
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 3;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(px + sgn * 10 * sz, py - 19 * sz, 8 * sz, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(px - 2 * sz, py - 19 * sz);
      ctx.lineTo(px + 2 * sz, py - 19 * sz);
      ctx.stroke();
    } else if (pitcher.tier === 7) {
      ctx.fillStyle = "#ffd54f";
      ctx.font = `900 ${Math.round(24 * sz)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("★", px, py - 44 * sz);
    } else if (pitcher.tier === 8) {
      ctx.fillStyle = "#311b92";
      ctx.beginPath();
      ctx.ellipse(px, py - 16 * sz, 17 * sz, 13 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8e1";
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(px + sgn * 8 * sz, py - 19 * sz, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = `900 ${Math.round(15 * sz)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("魔", px, py - 4 * sz);
    }
  }
  // glove hand
  ctx.fillStyle = perf ? "#102027" : "#6d4c41";
  ctx.beginPath();
  ctx.arc(px - 36 * sz, py + 26 * sz, 14 * sz, 0, Math.PI * 2);
  ctx.fill();
  // throwing arm winds up
  const armA = -0.6 - wind * 2.1;
  ctx.strokeStyle = perf ? "#102027" : pitcher.body;
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px + 24 * sz, py + 8);
  ctx.lineTo(px + 24 * sz + Math.cos(armA) * 46 * sz,
    py + 8 + Math.sin(armA) * 46 * sz);
  ctx.stroke();
  if (s.phase === "windup") {
    ctx.beginPath();
    ctx.arc(px + 24 * sz + Math.cos(armA) * 52 * sz,
      py + 8 + Math.sin(armA) * 52 * sz, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#e53935";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // batter silhouette with swing animation (bottom left of zone)
  const bx0 = W / 2 - 205;
  const by0 = H - 62;
  const swingT = Math.min(1, Math.max(0, (now - s.swingAnimAt) / 260));
  const batA = swingT < 1 && s.swingAnimAt > 0
    ? -2.2 + swingT * 3.4 : -2.2;
  ctx.strokeStyle = perf ? "#102027" : "#1d2b45";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(bx0, by0);
  ctx.lineTo(bx0 + 8, by0 - 62);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx0 + 12, by0 - 82, 19, 0, Math.PI * 2);
  ctx.fillStyle = perf ? "#102027" : "#f4a259";
  ctx.fill();
  ctx.fillStyle = perf ? "#102027" : "#1565c0";
  ctx.beginPath();
  ctx.arc(bx0 + 12, by0 - 90, 20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx0 + 12, by0 - 92, 30, 6);
  // bat
  const handX = bx0 + 30;
  const handY = by0 - 58;
  ctx.strokeStyle = perf ? "#102027" : "#d7a86e";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(handX + Math.cos(batA) * 92, handY + Math.sin(batA) * 92);
  ctx.stroke();
  // the pitch
  if (s.phase === "flight") {
    const t = Math.min(1.25, (now - s.phaseAt) / (info.dur * 1000 *
      pitcher.durMul));
    const targetX = laneX[s.lane] as number;
    const bend = info.bend * Math.pow(Math.max(0, t - 0.45) / 0.55, 2);
    // ball pitches drift out of the zone late; the eye
    // upgrade makes the drift start earlier
    const driftStart = 0.62 - eyeTell;
    const drift = s.isBall
      ? (s.lane === 0 ? -1 : 1) * 130 *
        Math.pow(Math.max(0, t - driftStart) / (1 - driftStart), 2)
      : 0;
    const drop = info.drop * Math.pow(Math.max(0, t - 0.55) / 0.45, 2);
    const ballX = px + (targetX - px) * t + bend * (t < 1 ? 1 : 0.4) + drift;
    const ballY = py + 10 + (H - 125 - py) * Math.pow(t, 1.35) + drop * t;
    const br = 6 + 17 * Math.min(1, t);
    if (!light && !perf) {
      ctx.strokeStyle = info.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = br * 0.9;
      ctx.beginPath();
      ctx.moveTo(ballX - (targetX - px) * 0.08, ballY - 26);
      ctx.lineTo(ballX, ballY);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // trail shape per pitch kind: fast speed lines,
      // curve spiral dots, fork drop streaks, slow rings
      if (s.kind === "fast" || s.kind === "straight") {
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 3;
        for (const off of [-14, 0, 14]) {
          ctx.beginPath();
          ctx.moveTo(ballX + off, ballY - 34);
          ctx.lineTo(ballX + off, ballY - br - 4);
          ctx.stroke();
        }
      } else if (s.kind === "curve") {
        ctx.fillStyle = info.color;
        for (let i = 1; i <= 4; i++) {
          ctx.globalAlpha = 0.55 - i * 0.1;
          ctx.beginPath();
          ctx.arc(ballX - bend * 0.12 * i + Math.sin(i * 1.7) * 12,
            ballY - i * 20, 5 - i * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (s.kind === "fork") {
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3.5;
        for (const off of [-10, 10]) {
          ctx.beginPath();
          ctx.moveTo(ballX + off, ballY - 40);
          ctx.quadraticCurveTo(ballX + off, ballY - 16,
            ballX + off * 0.4, ballY - br);
          ctx.stroke();
        }
      } else if (s.kind === "slow") {
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3;
        for (let i = 1; i <= 3; i++) {
          ctx.globalAlpha = 0.5 - i * 0.12;
          ctx.beginPath();
          ctx.arc(ballX, ballY - i * 18, br * (0.7 + i * 0.35),
            0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.beginPath();
    ctx.arc(ballX, ballY, br, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#e53935";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ballX - br * 0.4, ballY, br * 0.62, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ballX + br * 0.4, ballY, br * 0.62, Math.PI - 1.1, Math.PI + 1.1);
    ctx.stroke();
    // timing ring closes on the ideal moment
    const ring = Math.max(0, 1 - t);
    ctx.strokeStyle = ring < 0.1
      ? "#69f0ae" : perf ? "#e65100" : "rgba(255,213,79,0.8)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(targetX, H - 125, 26 + ring * 90, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (s.phase === "result" && s.flyDist > 0 && !perf) {
    const t = Math.min(1, (now - s.phaseAt) / 1000);
    const fx = W / 2 + (s.flyLane - 1) * 300 * t;
    const fy = H - 140 - Math.sin(t * Math.PI) * (90 + s.flyDist);
    if (!light) {
      ctx.strokeStyle = "rgba(255,213,79,0.5)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(W / 2, H - 140);
      ctx.quadraticCurveTo(W / 2 + (s.flyLane - 1) * 150,
        H - 140 - (90 + s.flyDist), fx, fy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.arc(fx, fy, 13 - t * 7, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#e53935";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!light && s.flyDist >= 88) {
      ctx.fillStyle = "rgba(8,14,28,0.85)";
      ctx.fillRect(W / 2 - 92, 118, 184, 44);
      ctx.strokeStyle = "#ffd54f";
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 92, 118, 184, 44);
      ctx.fillStyle = "#ffd54f";
      ctx.font = "900 26px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`飛距離 ${s.flyDist}メートル`, W / 2, 149);
    }
  }
  drawFx(ctx, s.parts, s.popups, dt, perf);
  stageFinish(ctx, W, H, perf, light, "#ffb74d", now);
  ctx.restore();
}

// ---------- 星屑キック対決 ----------
//
// Ten kicks against a ladder of eight keepers. Each keeper
// has a dive tendency and reads the kicker's side/height
// habits; a feint shows the keeper's lean before the kick
// (sometimes it is a trap) at the cost of a faster power
// meter, and power trades placement scatter against the
// keeper's reach and late reaction, so the corner is
// never free. Beating a keeper opens the next; every win
// against the same keeper teaches them (higher target,
// longer reach, sharper read and reaction, feint
// resistance). Three ways to play: 一騎打ち (plain
// match), 勝ち抜き挑戦 (one fee, consecutive keepers with
// a cash-out choice and a streak bonus), 真剣勝負
// (beaten keepers only, one extra rematch stage, shards
// x1.5, score normalized). Matches carry home 蹴の星屑
// for permanent PK upgrades that survive rebirth.

interface PkProps extends CardGameProps {
  muted: boolean;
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
}

type PkMode = "single" | "streak" | "shin";
const PK_MODES: { id: PkMode; name: string; desc: string }[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだキーパーと10本勝負。目標点を超えれば勝ち" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回でキーパーを連続対戦。勝つたび切り上げか続行かを選べる。連勝で蹴の星屑が増え、倒したキーパーは全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みのキーパー限定。再戦学習が一段進んだ条件で戦い、蹴の星屑は1.5倍。得点は正規化される" },
];

const PK_KICKS = 10;
const PK_GOAL = { x: 110, y: 56, w: 500, h: 210 };
const PK_ZONES: { label: string; x: number; y: number }[] = [
  { label: "左上を狙う", x: 168, y: 99 },
  { label: "中上を狙う", x: 360, y: 92 },
  { label: "右上を狙う", x: 552, y: 99 },
  { label: "左下を狙う", x: 168, y: 223 },
  { label: "中下を狙う", x: 360, y: 230 },
  { label: "右下を狙う", x: 552, y: 223 },
];
const pkGauss = (): number => {
  let u = 0;
  let v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const pkSideName = (side: number): string =>
  side < 0 ? "左" : side > 0 ? "右" : "真ん中";
// the keeper's reading habit in words: which side the dive
// leans to before any learning, and how hard the previous
// kick direction is memorised
const pkHabitText = (k: PkKeeperDef): string => {
  const lean = k.bias[0] >= k.bias[1] && k.bias[0] >= k.bias[2] ? "左寄り"
    : k.bias[2] >= k.bias[1] ? "右寄り" : "真ん中残り";
  const memory = k.read >= 1.3 ? "直前の方向を強く覚える"
    : k.read >= 1.0 ? "直前の方向をよく覚える"
    : "直前の方向の覚えは浅い";
  return `読みの癖: ${lean}・${memory}`;
};

export function SoccerPkGame(props: PkProps) {
  const { light, perf, power, fee, muted } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<
    "select" | "match" | "choice">("select");
  const [mode, setMode] = useState<PkMode>("single");
  const [curTier, setCurTier] = useState(1);
  const [matchKey, setMatchKey] = useState(0);
  const [choice, setChoice] = useState<{
    wins: number; shards: number; nextName: string;
  } | null>(null);
  const runRef = useRef({
    mode: "single" as PkMode, wins: 0,
    beaten: [] as number[], wonScores: [] as number[],
    lostScore: null as number | null, shards: 0, goals: 0, bestGoals: 0,
  });
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.pkBestTier + 1)));
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [msg, setMsg] = useState("キーパーを選んで試合を始めよう");
  const [hud, setHud] = useState({
    kick: 1, raw: 0, target: 1200, goals: 0, shards: 0, heat: 0,
  });
  const doneRef = useRef(false);
  const sRef = useRef({
    phase: "aim" as "aim" | "power" | "flight",
    phaseAt: 0, clockMs: 0,
    aimX: W / 2 + 192, aimY: 99, hasAim: false,
    powerVal: 0, kickNo: 0, goals: 0, corners: 0, raw: 0, combo: 0, heat: 0,
    history: [] as { side: number; high: boolean }[],
    diveHist: [] as number[],
    feinted: false, leanSide: 0, bite: false,
    powerStartSide: 0, powerStartHigh: false,
    switchAt: -1, switched: false,
    keeperX: W / 2, keeperY: 210, keeperTx: W / 2, keeperTy: 210,
    ballX: W / 2, ballY: 230, ballT: 0, resultText: "",
    resultKind: "" as "" | "goal" | "corner" | "save" | "outside" | "timeout",
    deflectX: 0, deflectY: 0, kickPower: 0,
    parts: [] as Particle[], popups: [] as Popup[],
    shake: 0, excite: 0,
    keeper: PK_KEEPERS[0] as PkKeeperDef,
    act: (): void => undefined,
    feint: (): void => undefined,
  });

  const up = props.pkUpgrades;
  const upTotal = PK_UPGRADES.reduce(
    (a, d) => a + (up[d.id] ?? 0), 0);
  const unlockedTier = Math.min(8, props.pkBestTier + 1);
  const selKeeper = PK_KEEPERS[tier - 1] as PkKeeperDef;
  const selBeaten = tier <= props.pkBestTier;
  // 真剣勝負は撃破済み限定。未撃破を選んだら一騎打ちになる
  const effMode: PkMode =
    mode === "shin" && !selBeaten ? "single" : mode;
  const rematchLv = (props.pkTierWins[String(tier)] ?? 0) +
    (effMode === "shin" ? 1 : 0);
  const selTarget = pkTarget(selKeeper.target, rematchLv);

  const startBout = (boutTier: number) => {
    const s = sRef.current;
    const keeper = PK_KEEPERS[boutTier - 1] as PkKeeperDef;
    s.keeper = keeper;
    s.kickNo = 0;
    s.goals = 0; s.corners = 0; s.raw = 0; s.combo = 0; s.heat = 0;
    s.history = []; s.diveHist = [];
    s.parts = []; s.popups = []; s.shake = 0; s.excite = 0;
    s.phase = "aim";
    s.clockMs = 0;
    s.phaseAt = 0;
    s.hasAim = false;
    s.feinted = false; s.bite = false; s.leanSide = 0;
    s.switched = false; s.switchAt = -1;
    s.resultKind = ""; s.resultText = "";
    s.keeperX = W / 2; s.keeperY = 210;
    doneRef.current = false;
    setCurTier(boutTier);
    setMatchKey((k) => k + 1);
    setScreen("match");
    const lv = (props.pkTierWins[String(boutTier)] ?? 0) +
      (runRef.current.mode === "shin" ? 1 : 0);
    setMsg(`1本目！ ${keeper.title} ${keeper.name} が相手。` +
      `目標${pkTarget(keeper.target, lv)}点`);
  };

  const startMatch = () => {
    runRef.current = {
      mode: effMode, wins: 0, beaten: [], wonScores: [],
      lostScore: null, shards: 0, goals: 0, bestGoals: 0,
    };
    setChoice(null);
    startBout(tier);
  };

  // 勝ち抜き挑戦の精算: 勝った試合の平均得点に連勝の上乗せを
  // 足す。負けた試合は半分の重みで混ざるので、切り上げずに
  // 負けると得点も下がる
  const settleStreak = () => {
    const run = runRef.current;
    const shards = run.shards + pkStreakShardBonus(run.wins);
    const score = pkStreakScore(run.wonScores, run.lostScore);
    const top = run.beaten.length ? Math.max(...run.beaten) : 0;
    props.onPkRun(shards, top, run.bestGoals, {
      beatenTiers: run.beaten, streakWins: run.wins,
    });
    onFinishRef.current(score, Math.min(1, score / 1500),
      `キック勝ち抜き挑戦 ${run.wins}連勝` +
      `（ゴール${run.goals}本・蹴の星屑+${shards}個） ${score}点`);
  };

  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;

  useEffect(() => {
    if (screen !== "match") return;
    const s = sRef.current;
    s.phaseAt = s.clockMs;
    const keeper = s.keeper;
    const runMode = runRef.current.mode;
    const lv = (props.pkTierWins[String(keeper.tier)] ?? 0) +
      (runMode === "shin" ? 1 : 0);
    const target = pkTarget(keeper.target, lv);
    const reachBase = pkReach(keeper.reach, lv);
    const readMul = pkReadMul(keeper.read, lv);
    const reactBase = pkReact(keeper.react, lv);
    const feintWeak = pkFeintWeak(keeper.feintWeak, lv);
    const accMul = pkAccuracyMul(up["accuracy"] ?? 0);
    const reachUpMul = pkPowerReachMul(up["power"] ?? 0);
    const readHint = pkReadHint(up["read"] ?? 0);
    const feintMul = pkFeintMul(up["feint"] ?? 0);
    const focusMul = pkFocusMul(up["focus"] ?? 0);
    const harvestMul = pkHarvestMul(up["harvest"] ?? 0);
    let raf = 0;
    let last = performance.now();
    let audio: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (
      freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0,
    ) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(
            slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const noise = (dur: number, gain: number, freq: number) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start(); src.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    // generated BGM: a bright stadium groove. 軽量 keeps
    // bass + hat only; パフォーマンス and mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [98, 0, 98, 0, 110, 0, 98, 0,
        87.3, 0, 87.3, 0, 98, 0, 130.8, 0];
      const chord = [392, 493.9, 587.3];
      const note = (
        freq: number, at: number, dur: number, gain: number,
        type: OscillatorType,
      ) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const bpm = 112 + keeper.tier * 3 + (s.combo >= 3 ? 8 : 0);
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current && s.phase !== "flight") {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.92, 0.09, "triangle");
            if (!light && i % 8 === 4)
              for (const f of chord)
                note(f, nextAt, stepDur * 0.8, 0.018, "square");
            if (i % 4 === 0) note(65, nextAt, 0.12, 0.09, "sine");
            if (i % 2 === 1 && !light)
              note(7000, nextAt, 0.03, 0.007, "square");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();

    const shardsNow = (win: boolean) => Math.floor(
      pkShardGain(keeper.tier, win, s.goals, s.corners) *
      harvestMul * (runMode === "shin" ? PK_SHIN_SHARD_MUL : 1));
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.raw >= target;
      let score = pkConvertScore(s.raw, keeper.tier, upTotal, power);
      if (runMode === "shin")
        score = Math.round(score / PK_SHIN_SCORE_DIVISOR);
      const shards = shardsNow(win);
      tone(1568, 0.5, 0.07, "square");
      if (runMode === "streak") {
        const run = runRef.current;
        run.shards += shards;
        run.goals += s.goals;
        if (s.goals > run.bestGoals) run.bestGoals = s.goals;
        if (win) {
          run.wins += 1;
          run.beaten.push(keeper.tier);
          run.wonScores.push(score);
          if (keeper.tier < 8) {
            const next = PK_KEEPERS[keeper.tier] as PkKeeperDef;
            setChoice({
              wins: run.wins,
              shards: run.shards + pkStreakShardBonus(run.wins),
              nextName: `${next.title} ${next.name}`,
            });
            setScreen("choice");
            return;
          }
        } else {
          run.lostScore = score;
        }
        settleStreak();
        return;
      }
      props.onPkRun(shards, win ? keeper.tier : 0, s.goals,
        runMode === "shin" && win ? { shinTier: keeper.tier } : undefined);
      onFinishRef.current(score, Math.min(1, score / 1500),
        `キック対決${runMode === "shin" ? "真剣勝負" : ""} ` +
        `${keeper.title} ${keeper.name} に${win ? "勝ち" : "負け"}` +
        `（${Math.round(s.raw)}/${target}点・${s.goals}/${PK_KICKS}ゴール` +
        `・蹴の星屑+${shards}個） ${score}点`);
    };
    const nextKick = (now: number) => {
      s.kickNo += 1;
      if (s.kickNo >= PK_KICKS) {
        finish();
        return;
      }
      s.phase = "aim";
      s.phaseAt = now;
      s.hasAim = false;
      s.feinted = false; s.bite = false; s.leanSide = 0;
      s.switched = false; s.switchAt = -1;
      s.resultKind = "";
      s.powerVal = 0;
      s.keeperX = W / 2; s.keeperY = 210;
      setHud({
        kick: s.kickNo + 1, raw: Math.round(s.raw), target,
        goals: s.goals, shards: shardsNow(s.raw >= target),
        heat: s.heat,
      });
      const counts = [-1, 0, 1].map(
        (v) => s.diveHist.filter((d) => d === v).length);
      const prev = s.history[s.history.length - 1];
      setMsg(
        `${s.kickNo + 1}本目。キーパーの跳んだ回数 左${counts[0]}・中${counts[1]}・右${counts[2]}。` +
        (prev
          ? `直前は${pkSideName(prev.side)}へ蹴った。同じ方向は読まれやすい。散らすか、直前で方向を変えよう`
          : "狙いを決めよう"));
    };
    const resolve = (now: number, timedOut: boolean) => {
      const p = s.powerVal;
      const side = s.aimX < W / 2 - 70 ? -1 : s.aimX > W / 2 + 70 ? 1 : 0;
      const high = s.aimY < 161;
      // late direction change: switching the aim side in
      // the last moment before the kick can throw the
      // keeper to the shown side, but the rushed swing
      // scatters hard (and far harder when the keeper
      // does not bite), so the frame is at risk
      const lateSwitch = !timedOut && s.switched &&
        side !== s.powerStartSide && now - s.switchAt <= 650;
      const earlySwitch = !timedOut && s.switched &&
        side !== s.powerStartSide && !lateSwitch;
      const lateBite = lateSwitch &&
        Math.random() < Math.min(0.8, feintWeak * feintMul * 0.85);
      const scatter = (10 + Math.max(0, p - 72) * 1.3) * accMul *
        (lateBite ? 1.55 : lateSwitch ? 2.6 : earlySwitch ? 1.3 : 1);
      const bx = timedOut ? W / 2 : s.aimX + pkGauss() * scatter;
      const by = timedOut ? 120 : s.aimY + pkGauss() * scatter;
      s.ballX = bx;
      s.ballY = by;
      let diveSide = 0;
      let diveHigh = false;
      let commit = 1;
      if (lateBite) {
        // thrown to the side shown before the switch
        diveSide = s.powerStartSide;
        diveHigh = s.powerStartHigh;
      } else if (s.bite) {
        diveSide = s.leanSide;
        diveHigh = Math.random() < 0.5;
      } else {
        const dive = keeperChoice({
          history: s.history, kickNo: s.kickNo, goals: s.goals,
          power, bias: keeper.bias, readMul, rand: Math.random,
        });
        diveSide = dive.side;
        diveHigh = dive.high;
        commit = dive.commit;
      }
      s.history.push({ side, high });
      s.diveHist.push(diveSide);
      let kx = W / 2 + diveSide * 182 * commit +
        (Math.random() - 0.5) * 44;
      let ky = (diveHigh ? 98 : 212) + (Math.random() - 0.5) * 36;
      const heatMul = playDepthDifficulty(playDepthStage(s.heat));
      const react = reactBase * heatMul *
        (p > 88 ? 0.6 : p < 40 ? 1.5 : 1);
      kx += (bx - kx) * react;
      ky += (by - ky) * react;
      s.keeperTx = kx;
      s.keeperTy = ky;
      const reach = reachBase * reachUpMul * heatMul *
        (p < 40 ? 1.3 : p > 88 ? 0.85 : 1) -
        Math.min(40, power * 3);
      const dist = Math.hypot(bx - kx, by - ky);
      const outside = bx < PK_GOAL.x || bx > PK_GOAL.x + PK_GOAL.w ||
        by < PK_GOAL.y || by > PK_GOAL.y + PK_GOAL.h || p > 97;
      let pts = 0;
      let text = "";
      s.kickPower = p;
      // the boot strikes: dust kicks up off the spot
      if (!light && !timedOut)
        burst(s.parts, W / 2, H - 40, "#d7ccc8", 10, 130);
      if (timedOut) {
        s.resultKind = "timeout";
        text = "時間切れ…蹴れなかった";
        s.combo = 0; s.heat = 0;
        tone(220, 0.2, 0.06, "square");
      } else if (outside) {
        s.resultKind = "outside";
        text = lateSwitch && !lateBite
          ? "方向変更で狙いが散って枠の外…"
          : p > 94 ? "強く蹴りすぎて枠の外！" : "狙いが散って枠の外…";
        s.combo = 0; s.heat = 0;
        noise(0.18, 0.05, 1200);
      } else if (dist < reach) {
        s.resultKind = "save";
        // the ball deflects off the gloves, away from goal
        const away = bx >= kx ? 1 : -1;
        s.deflectX = bx + away * (70 + Math.random() * 60);
        s.deflectY = by + 46 + Math.random() * 40;
        const readHit = diveSide === side && diveHigh === high;
        text = lateSwitch && !lateBite
          ? "方向変更を読まれて止められた！"
          : readHit
          ? "読みが当たって止められた！"
          : p < 40
            ? "弱い球は届いて止められた！"
            : "伸びて止められた！";
        s.combo = 0; s.heat = 0;
        noise(0.22, 0.07, 700);
        tone(196, 0.18, 0.07, "sine", 98);
      } else {
        const corner = Math.min(
          Math.hypot(bx - PK_GOAL.x, by - PK_GOAL.y),
          Math.hypot(bx - (PK_GOAL.x + PK_GOAL.w), by - PK_GOAL.y),
          Math.hypot(bx - PK_GOAL.x, by - (PK_GOAL.y + PK_GOAL.h)),
          Math.hypot(bx - (PK_GOAL.x + PK_GOAL.w), by - (PK_GOAL.y + PK_GOAL.h)),
        );
        pts = Math.round(120 + Math.max(0, 190 - corner) * 0.55) +
          power * 8;
        if (p >= 70 && p <= 92) pts += 30;
        s.goals += 1;
        s.combo += 1;
        if (s.combo >= 2)
          pts += Math.min(50, (s.combo - 1) * 10 * focusMul);
        const isCorner = corner < 80;
        const quality = isCorner || (p >= 70 && p <= 92);
        const depth = playDepthPoints("soccerpk", pts,
          playDepthStage(s.heat), quality);
        pts = depth.points;
        if (quality) s.heat += 1; else s.heat = 0;
        s.resultKind = isCorner ? "corner" : "goal";
        if (isCorner) s.corners += 1;
        text = `${lateBite ? "直前の方向変更が決まった！！" : isCorner ? "隅に決まった！！" : "ゴール！"}${depth.bonus > 0 ? ` 蹴りの熱の伸び+${depth.bonus}点` : ""}${quality ? ` 蹴りの熱は段階${playDepthStage(s.heat)}、キーパーは${Math.round((playDepthDifficulty(playDepthStage(s.heat)) - 1) * 100)}%鋭い` : " 蹴りの熱は冷めた。次は隅か強さの真ん中を狙おう"}`;
        s.shake = isCorner ? 9 : 5;
        s.excite = 1;
        if (!light) burst(s.parts, bx, by, "#ffd54f", isCorner ? 60 : 36, 380);
        noise(0.14, 0.12, 900);
        tone(160, 0.16, 0.11, "sine", 60);
        noise(1.1, 0.09, 1000); // crowd roar
      }
      s.raw += pts;
      s.resultText = pts > 0 ? `${text} +${pts}点` : text;
      s.popups.push({
        x: W / 2, y: 330, size: pts > 0 ? 50 : 40,
        text: s.resultText,
        color: pts > 0 ? "#ffd54f" : "#ef9a9a", life: 0,
      });
      setMsg(
        `${s.kickNo + 1}本目：${s.resultText}` +
        (timedOut ? "" : `（強さ${Math.round(p)}・キーパーは${pkSideName(diveSide)}へ）`));
      setHud({
        kick: s.kickNo + 1, raw: Math.round(s.raw), target,
        goals: s.goals, shards: shardsNow(s.raw >= target),
        heat: s.heat,
      });
      s.phase = "flight";
      s.phaseAt = now;
      s.ballT = 0;
    };
    s.feint = () => {
      if (doneRef.current || s.phase !== "aim" || s.feinted) return;
      s.feinted = true;
      const w = [keeper.bias[0], keeper.bias[1], keeper.bias[2]];
      s.history.forEach((h, i) => {
        const idx = h.side + 1;
        w[idx] = (w[idx] as number) + (0.5 + i * 0.25) * readMul * 0.6;
      });
      let total = w[0]! + w[1]! + w[2]!;
      let r = Math.random() * total;
      let lean = 0;
      for (let i = 0; i < 3; i++) {
        r -= w[i] as number;
        if (r <= 0) { lean = i - 1; break; }
        lean = i - 1;
      }
      void total;
      s.leanSide = lean;
      s.bite = Math.random() < Math.min(0.85, feintWeak * feintMul);
      const hint = Math.random() < readHint
        ? s.bite
          ? "。重心は本物らしい"
          : "。重心は誘いらしい"
        : "";
      tone(660, 0.09, 0.04, "sine");
      setMsg(
        `フェイント！ キーパーの重心は${pkSideName(lean)}へ寄った${hint}。狙いを決めて蹴ろう（メーターは速くなる）`);
    };
    s.act = () => {
      const now = s.clockMs;
      if (doneRef.current) return;
      if (s.phase === "aim") {
        if (!s.hasAim) {
          setMsg("まず狙う場所を決めよう（画面をタップか狙いボタン）");
          return;
        }
        s.phase = "power";
        s.phaseAt = now;
        s.powerStartSide = s.aimX < W / 2 - 70 ? -1
          : s.aimX > W / 2 + 70 ? 1 : 0;
        s.powerStartHigh = s.aimY < 161;
        s.switched = false; s.switchAt = -1;
        setMsg("パワーメーターを止めて蹴ろう。蹴る直前で狙い方向を変えるとキーパーを振れるが、散って枠外の危険が増える");
      } else if (s.phase === "power") {
        noise(0.1, 0.1, 500);
        resolve(now, false);
      }
    };
    setHud({
      kick: 1, raw: 0, target, goals: 0, shards: 0, heat: 0,
    });

    const step = () => {
      const wall = performance.now();
      const dt = Math.max(0, Math.min(0.033, (wall - last) / 1000));
      last = wall;
      s.clockMs += dt * 1000;
      const now = s.clockMs;
      s.excite = Math.max(0, s.excite - dt * 0.45);
      if (!doneRef.current) {
        if (s.phase === "aim" && now - s.phaseAt > 8000) {
          resolve(now, true);
        } else if (s.phase === "power") {
          const period = (s.feinted ? 620 : 780) /
          playDepthDifficulty(playDepthStage(s.heat));
          const t = ((now - s.phaseAt) / period) % 2;
          s.powerVal = (t < 1 ? t : 2 - t) * 100;
          if (now - s.phaseAt > 6000) resolve(now, true);
        } else if (s.phase === "flight") {
          s.ballT = Math.min(1, (now - s.phaseAt) / 480);
          const k = Math.min(1, (now - s.phaseAt) / 420);
          s.keeperX = W / 2 + (s.keeperTx - W / 2) * k;
          s.keeperY = 210 + (s.keeperTy - 210) * k;
          if (now - s.phaseAt > 1250) nextKick(now);
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawPk(ctx, s, now, dt, perf, light);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        s.act();
      }
      if (e.key === "f" || e.key === "F") s.feint();
      const zi = ["1", "2", "3", "4", "5", "6"].indexOf(e.key);
      if (zi >= 0 && s.phase === "aim") {
        const z = PK_ZONES[zi] as { x: number; y: number };
        s.aimX = z.x;
        s.aimY = z.y;
        s.hasAim = true;
      }
    };
    window.addEventListener("keydown", down);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, matchKey]);

  if (screen === "select") {
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>星屑キック対決</span>
          <span>蹴の星屑 {props.pkShards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
        </Hud>
        <p className={`mt-2 font-black ${perf ? "text-[17px] text-[#102027]" : "text-[15.5px] text-white"}`}>
          キーパーを選ぼう。10本で目標点を超えれば勝ちで、次のキーパーと球場が開く。
          キーパーは直前の蹴り方向を覚える。同じ方向を繰り返すと止められやすく、散らすと通りやすい。
          パワーの最中に蹴る直前で方向を変えると逆へ振れるが、狙いが散る。
          同じキーパーは勝つたび届く範囲と読みと反応が鋭くなり、目標点も増える
          {props.pkBestTier > 0 &&
            `（最高到達: ${PK_KEEPERS[props.pkBestTier - 1]?.name}撃破）`}
          {props.pkBestGoals > 0 && ` 最多${props.pkBestGoals}ゴール`}
          {props.pkStreakBest > 0 &&
            ` 勝ち抜き最高${props.pkStreakBest}連勝`}
          {props.pkShinBestTier > 0 &&
            ` 真剣勝負最高 ${PK_KEEPERS[props.pkShinBestTier - 1]?.name}撃破`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {PK_MODES.map((m) => (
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
              <span className="block text-[16.5px]">{m.name}</span>
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-[14px] font-bold ${perf ? "text-[#37474f]" : "text-white/85"}`}>
          {(PK_MODES.find((m) => m.id === mode) as
            typeof PK_MODES[number]).desc}
          {mode === "shin" && !selBeaten &&
            "。選んだキーパーはまだ撃破していないので一騎打ちになる"}
          {mode === "streak" &&
            `。${selKeeper.name}から始めて最後のキーパーまで進める`}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PK_KEEPERS.map((p) => {
            const locked = p.tier > unlockedTier;
            const beaten = p.tier <= props.pkBestTier;
            const wins = props.pkTierWins[String(p.tier)] ?? 0;
            return (
              <button
                key={p.tier}
                type="button"
                disabled={locked}
                aria-label={locked
                  ? `${p.title} ${p.name}（前のキーパーに勝つと開く）`
                  : `${p.title} ${p.name} を選ぶ（${p.stadium}・目標${pkTarget(p.target, wins)}点）`}
                aria-pressed={tier === p.tier}
                onClick={() => setTier(p.tier)}
                className={`rounded-2xl px-3 py-2.5 text-left font-black ${
                  perf
                    ? tier === p.tier
                      ? "bg-[#102027] text-white"
                      : "bg-[#eceff1] text-[#102027]"
                    : tier === p.tier
                      ? "bg-[#f9a825] text-[#263238]"
                      : "bg-white/12 text-white"
                } ${locked ? "opacity-45" : ""}`}
              >
                <span className="block text-[16px]">
                  {p.tier}. {p.title} {p.name}{beaten ? " ★" : ""}
                </span>
                <span className="block text-[13px] font-bold opacity-85">
                  {locked ? "前のキーパーに勝つと開く"
                    : `${p.stadium}・目標${pkTarget(p.target, wins)}点`}
                  {wins > 0 && `（再戦の段階${wins}・学習中）`}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  {p.trait}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  得意な読み: {p.signature}・{p.habit}
                </span>
                <span className="block text-[13px] font-bold opacity-75">
                  {pkHabitText(p)}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/8 text-white"}`}>
          <p className="font-black">
            蹴の星屑で永続強化（消えない） 残り{props.pkShards}個
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {PK_UPGRADES.map((def) => {
              const lv = up[def.id] ?? 0;
              const cost = pkUpgradeCost(def, lv);
              const afford = props.pkShards >= cost;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!afford}
                  aria-label={`${def.name}を蹴の星屑${cost}個で強化する`}
                  onClick={() => props.onBuyPkUpgrade(def.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left font-black ${
                    perf ? "bg-white text-[#102027]" : "bg-white/10 text-white"
                  } ${afford ? "" : "opacity-55"}`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px] text-white"
                    style={{ background: def.color }}
                  >{def.mark}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px]">{def.name} 段階{lv}</span>
                    <span className="block text-[13px] font-bold opacity-80">
                      {pkUpgradeText(def.id, lv)} → {pkUpgradeText(def.id, lv + 1)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f9a825] px-2 py-1 text-[14px] text-[#263238]">
                    {cost}個
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13.5px] font-bold opacity-80">
            蹴の星屑は試合で持ち帰る。勝つと{5 + 3 * tier}個以上、隅のゴールごとに+2個。放置では1個も入らない。
            永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと蹴の星屑に効く
          </p>
        </div>
        <button
          type="button"
          aria-label="星屑キック対決を始める"
          onClick={startMatch}
          className="mt-3 w-full rounded-2xl bg-[#2e7d32] px-4 py-3.5 text-[22px] font-black text-white active:scale-[0.98]"
        >
          {effMode === "streak"
            ? `${selKeeper.name}から勝ち抜き挑戦を始める（目標${selTarget}点から）`
            : effMode === "shin"
              ? `${selKeeper.title} ${selKeeper.name} と真剣勝負（10本・目標${selTarget}点）`
              : `${selKeeper.title} ${selKeeper.name} と戦う（10本・目標${selTarget}点）`}
        </button>
        <Msg perf={perf}>
          狙いを決めて、フェイントで重心を見て、パワーを止めて蹴ろう
        </Msg>
      </div>
    );
  }

  if (screen === "choice" && choice) {
    const nextTier = Math.min(8, curTier + 1);
    const next = PK_KEEPERS[nextTier - 1] as PkKeeperDef;
    const nextLv = props.pkTierWins[String(nextTier)] ?? 0;
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>勝ち抜き挑戦</span>
          <span>{choice.wins}連勝</span>
          <span>蹴の星屑 {choice.shards}個</span>
        </Hud>
        <p className={`mt-3 text-[19px] font-black ${perf ? "text-[#102027]" : "text-white"}`}>
          {choice.wins}連勝！ 次は{choice.nextName}
          （{next.stadium}・目標{pkTarget(next.target, nextLv)}点）。
          負けると連勝はそこで終わり、得点も下がる
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            aria-label="次のキーパーへ進む"
            onClick={() => { setChoice(null); startBout(nextTier); }}
            className="w-full rounded-2xl bg-[#2e7d32] px-4 py-3.5 text-[20px] font-black text-white active:scale-[0.98]"
          >
            次のキーパーへ進む（{choice.nextName}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            onClick={() => settleStreak()}
            className={`w-full rounded-2xl px-4 py-3 text-[18px] font-black active:scale-[0.98] ${
              perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
            }`}
          >
            持ち点を精算して切り上げる（蹴の星屑{choice.shards}個を持ち帰る）
          </button>
        </div>
      </div>
    );
  }

  const aimAt = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = sRef.current;
    if (s.phase !== "aim" && s.phase !== "power") return;
    const prevSide = s.aimX < W / 2 - 70 ? -1
      : s.aimX > W / 2 + 70 ? 1 : 0;
    s.aimX = ((clientX - rect.left) / rect.width) * W;
    s.aimY = ((clientY - rect.top) / rect.height) * H;
    s.hasAim = true;
    if (s.phase === "power") {
      const side = s.aimX < W / 2 - 70 ? -1
        : s.aimX > W / 2 + 70 ? 1 : 0;
      if (side !== prevSide) {
        s.switched = true;
        s.switchAt = s.clockMs;
        setMsg("狙い方向を変えた。すぐ蹴ればキーパーを振れる。狙いは散る");
      }
      return;
    }
    setMsg("狙いを決めた。フェイントで重心を見るか、パワーを始めて蹴ろう");
  };
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        {runRef.current.mode === "streak" &&
          <span>勝ち抜き {runRef.current.wins}連勝中</span>}
        {runRef.current.mode === "shin" && <span>真剣勝負</span>}
        <span>{hud.kick}/{PK_KICKS}本</span>
        <span>得点 {hud.raw}/{hud.target}</span>
        <span>ゴール {hud.goals}</span>
        <span>蹴りの熱 段階{playDepthStage(hud.heat)}（キーパー+{Math.round((playDepthDifficulty(playDepthStage(hud.heat)) - 1) * 100)}%）</span>
        <span>持ち帰り予定 蹴の星屑{hud.shards}個</span>
        <button
          type="button"
          aria-label={musicOff ? "音楽を出す" : "音楽を消す"}
          className="rounded-full bg-white/15 px-2.5 py-0.5 text-[14px] font-black"
          onClick={() => {
            const next = !musicOff;
            setMusicOff(next);
            musicOffRef.current = next;
          }}
        >
          音楽 {musicOff ? "消" : "出"}
        </button>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="キック対決の画面。ゴールの狙う場所をタップして、フェイントとパワーで蹴る"
        onPointerDown={(e) => aimAt(e.clientX, e.clientY)}
      />
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {PK_ZONES.map((z) => (
          <button
            key={z.label}
            type="button"
            aria-label={z.label}
            className={`rounded-xl px-2 py-2 font-black active:scale-[0.97] ${perf ? "bg-[#eceff1] text-[17px] text-[#102027]" : "bg-white/12 text-[16px] text-white"}`}
            onClick={() => {
              const s = sRef.current;
              if (s.phase !== "aim" && s.phase !== "power") return;
              const prevSide = s.aimX < W / 2 - 70 ? -1
                : s.aimX > W / 2 + 70 ? 1 : 0;
              s.aimX = z.x;
              s.aimY = z.y;
              s.hasAim = true;
              if (s.phase === "power") {
                const side = s.aimX < W / 2 - 70 ? -1
                  : s.aimX > W / 2 + 70 ? 1 : 0;
                if (side !== prevSide) {
                  s.switched = true;
                  s.switchAt = s.clockMs;
                  setMsg("狙い方向を変えた。すぐ蹴ればキーパーを振れる。狙いは散る");
                }
                return;
              }
              setMsg(`${z.label.replace("を狙う", "")}を狙った。フェイントかパワーへ`);
            }}
          >
            {z.label.replace("を狙う", "")}
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-center gap-2">
        <button
          type="button"
          aria-label="フェイントでキーパーの重心を見る"
          className={`rounded-2xl bg-[#7e57c2] px-6 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[22px]" : "text-[20px]"}`}
          onClick={() => sRef.current.feint()}
        >
          フェイント
        </button>
        <button
          type="button"
          aria-label="パワーメーターを始める、または止めて蹴る"
          className={`rounded-2xl bg-[#2e7d32] px-8 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[24px]" : "text-[22px]"}`}
          onPointerDown={() => sRef.current.act()}
        >
          パワー／蹴る！
        </button>
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// Each keeper is drawn as their own character, not one
// recoloured shape: ears and headgear, face, jersey
// pattern, glove pose and stance all follow keeper.look,
// and every stadium has its own backdrop. 軽量 keeps the
// characters and the backdrop silhouettes but drops the
// crowd, speckles and glow; パフォーマンス is flat
// silhouettes with the same outlines and big text.
const PK_FUR = [
  "#f4a259", "#f7e8d0", "#a1887f", "#b0bec5",
  "#9fa8da", "#b3e5fc", "#ffe082", "#757575",
];

function pkStar(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, r: number, color: string,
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

function drawPkStadium(
  ctx: CanvasRenderingContext2D, keeper: PkKeeperDef,
  now: number, excite: number, light: boolean,
) {
  const goal = PK_GOAL;
  // backdrop scenery per stadium, behind the goal
  ctx.save();
  if (keeper.look === 0) {
    // 星屑スタジアム: bunting and hanging stars
    for (const x0 of [24, W - 24]) {
      ctx.strokeStyle = "rgba(255,248,225,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, 44);
      ctx.quadraticCurveTo(W / 2, 86, W - x0, 44);
      ctx.stroke();
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const bx = x0 + (W - 2 * x0) * t;
        const by = 44 + Math.sin(t * Math.PI) * 30;
        ctx.fillStyle = ["#e53935", "#ffd54f", "#42a5f5"][i % 3] as string;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by);
        ctx.lineTo(bx + 9, by);
        ctx.lineTo(bx, by + 16);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    if (!light)
      for (let i = 0; i < 7; i++)
        pkStar(ctx, 70 + i * 96, 108 + (i % 2) * 22, 7,
          "rgba(255,213,79,0.75)");
  } else if (keeper.look === 1) {
    // 月見スタジアム: a big moon and lantern strings
    const mg = ctx.createRadialGradient(W - 96, 74, 8, W - 96, 74, 74);
    mg.addColorStop(0, "rgba(255,248,225,0.95)");
    mg.addColorStop(0.45, "rgba(255,236,179,0.55)");
    mg.addColorStop(1, "rgba(255,236,179,0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(W - 96, 74, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath();
    ctx.arc(W - 96, 74, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(215,204,200,0.7)";
    for (const [dx, dy, r] of [[-10, -6, 6], [8, 8, 4], [12, -12, 3]] as const) {
      ctx.beginPath();
      ctx.arc(W - 96 + dx, 74 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!light)
      for (let i = 0; i < 9; i++) {
        const lx = 52 + i * 78;
        const ly = 118 + Math.sin(i * 1.3) * 10;
        ctx.fillStyle = i % 2 ? "#f48fb1" : "#ffd54f";
        ctx.beginPath();
        ctx.ellipse(lx, ly, 8, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
  } else if (keeper.look === 2) {
    // 岩山ドーム: rock shoulders and dome ribs
    ctx.fillStyle = "rgba(38,50,56,0.85)";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      const bx = sgn < 0 ? 0 : W;
      ctx.moveTo(bx, 266);
      ctx.lineTo(bx + sgn * -70, 150);
      ctx.lineTo(bx + sgn * -118, 196);
      ctx.lineTo(bx + sgn * -150, 120);
      ctx.lineTo(bx + sgn * -196, 266);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(176,190,197,0.4)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(W / 2, 300, 330 - i * 46, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  } else if (keeper.look === 3) {
    // 疾風スタジアム: wind streaks and leaning flags
    ctx.strokeStyle = "rgba(178,223,219,0.55)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < (light ? 4 : 8); i++) {
      const y = 70 + i * 24;
      const off = ((now * 0.14 * (1 + (i % 3) * 0.4) + i * 190) % (W + 220)) - 110;
      ctx.beginPath();
      ctx.moveTo(off, y);
      ctx.quadraticCurveTo(off + 60, y - 8, off + 130, y);
      ctx.stroke();
    }
    for (const fx of [44, W - 44]) {
      ctx.strokeStyle = "#eceff1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx, 266);
      ctx.lineTo(fx, 150);
      ctx.stroke();
      ctx.fillStyle = "#00838f";
      ctx.beginPath();
      ctx.moveTo(fx, 150);
      ctx.quadraticCurveTo(fx + 42, 142, fx + 58, 158);
      ctx.quadraticCurveTo(fx + 30, 166, fx, 172);
      ctx.closePath();
      ctx.fill();
    }
  } else if (keeper.look === 4) {
    // 夕凪スタジアム: a low sun and calm sea sparkle
    const sg = ctx.createRadialGradient(W / 2, 240, 10, W / 2, 240, 210);
    sg.addColorStop(0, "rgba(255,183,77,0.85)");
    sg.addColorStop(0.4, "rgba(240,98,146,0.4)");
    sg.addColorStop(1, "rgba(240,98,146,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 30, W, 240);
    ctx.fillStyle = "#ffcc80";
    ctx.beginPath();
    ctx.arc(W / 2, 248, 34, Math.PI, Math.PI * 2);
    ctx.fill();
    if (!light) {
      ctx.fillStyle = "rgba(255,248,225,0.65)";
      for (let i = 0; i < 26; i++) {
        const sx = (i * 131) % W;
        const sy = 226 + ((i * 37) % 34);
        ctx.fillRect(sx, sy, 12 + (i % 3) * 7, 2);
      }
    }
  } else if (keeper.look === 5) {
    // 霧のスタジアム: drifting fog bands
    for (let i = 0; i < (light ? 3 : 6); i++) {
      const fy = 84 + i * 34;
      const drift = Math.sin(now / 2600 + i * 1.7) * 46;
      ctx.fillStyle = `rgba(236,239,241,${0.1 + (i % 3) * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(W / 2 + drift, fy, 330, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (keeper.look === 6) {
    // 星冠スタジアム: a star ring arch over the goal
    ctx.strokeStyle = "rgba(255,213,79,0.65)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, 292, 322, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1.06 + (0.88 * i) / 10);
      pkStar(ctx, W / 2 + Math.cos(a) * 322, 292 + Math.sin(a) * 322,
        i % 2 ? 8 : 12, "#ffd54f");
    }
    if (!light)
      for (let i = 0; i < 20; i++)
        pkStar(ctx, (i * 173 + 30) % W, 56 + ((i * 61) % 130), 4,
          "rgba(255,248,225,0.7)");
  } else {
    // 守護神ドーム: dome ribs and gold pillars
    ctx.strokeStyle = "rgba(227,197,101,0.5)";
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 26, 18);
      ctx.quadraticCurveTo(W / 2 + i * 150, 96, W / 2 + i * 168, 266);
      ctx.stroke();
    }
    for (const px of [30, W - 30]) {
      const pg = ctx.createLinearGradient(px - 13, 0, px + 13, 0);
      pg.addColorStop(0, "#8d6e00");
      pg.addColorStop(0.5, "#ffe082");
      pg.addColorStop(1, "#8d6e00");
      ctx.fillStyle = pg;
      ctx.fillRect(px - 12, 96, 24, 170);
      ctx.fillRect(px - 17, 84, 34, 14);
      ctx.fillRect(px - 17, 258, 34, 12);
    }
    pkStar(ctx, W / 2, 30, 13, "#e3c565");
  }
  ctx.restore();
  void goal;
  void excite;
}

function drawPkKeeper(
  ctx: CanvasRenderingContext2D, keeper: PkKeeperDef,
  s: {
    phase: "aim" | "power" | "flight"; feinted: boolean;
    leanSide: number; keeperX: number; keeperY: number;
    resultKind: string; ballT: number;
  },
  now: number, perf: boolean, light: boolean,
) {
  const look = keeper.look;
  const ink = "#102027";
  const body = perf ? ink : keeper.body;
  const cap = perf ? ink : keeper.cap;
  const accent = perf ? ink : keeper.accent;
  const fur = perf ? ink : (PK_FUR[look] as string);
  const lean = s.phase === "aim" && s.feinted ? s.leanSide * 26 : 0;
  const dive = s.phase === "flight"
    ? Math.max(-1, Math.min(1, (s.keeperX - W / 2) / 165)) : 0;
  const bobAmp = [2.6, 1.2, 0.8, 4.2, 1.6, 0.7, 1.4, 0.5][look] as number;
  const bob = s.phase === "flight" ? 0
    : Math.sin(now / (look === 3 ? 170 : 300)) * bobAmp;
  const crouch = [0, 5, 2, -3, 1, 3, 0, 2][look] as number;
  stageShadow(ctx, s.keeperX + lean, 272, 54 * keeper.size, perf);
  ctx.save();
  ctx.translate(s.keeperX + lean, s.keeperY + bob + crouch);
  ctx.rotate(dive * 0.85 +
    (s.feinted && s.phase === "aim" ? s.leanSide * 0.14 : 0));
  ctx.scale(keeper.size, keeper.size);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // tail, swaying behind the body
  const sway = perf ? 0 : Math.sin(now / 420 + look) * 5;
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(16, 34);
  ctx.quadraticCurveTo(58 + sway, 30, 62 + sway, -2);
  ctx.quadraticCurveTo(44 + sway, 16, 26, 12);
  ctx.closePath();
  ctx.fill();
  if (!perf) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(58 + sway, 2, 9, 13, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // the legend's cape
  if (look === 7) {
    ctx.fillStyle = perf ? ink : "#311b92";
    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.quadraticCurveTo(-52, 30, -40, 62);
    ctx.lineTo(40, 62);
    ctx.quadraticCurveTo(52, 30, 24, -12);
    ctx.closePath();
    ctx.fill();
  }

  // legs: stance width and socks follow the keeper
  const stance = [30, 24, 37, 22, 26, 24, 32, 34][look] as number;
  for (const sgn of [-1, 1]) {
    ctx.strokeStyle = fur;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(sgn * 12, 34);
    ctx.lineTo(sgn * stance, 50);
    ctx.stroke();
    // sock with a stripe
    ctx.strokeStyle = perf ? ink : "#ffffff";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(sgn * (stance - 3), 47);
    ctx.lineTo(sgn * stance, 56);
    ctx.stroke();
    if (!perf) {
      ctx.strokeStyle = cap;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sgn * (stance - 4), 48);
      ctx.lineTo(sgn * (stance - 1), 52);
      ctx.stroke();
    }
    // boot
    ctx.fillStyle = perf ? ink : "#263238";
    ctx.beginPath();
    ctx.ellipse(sgn * (stance + 4), 59, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = accent;
      ctx.fillRect(sgn * (stance + 4) - 11, 61, 22, 3);
    }
  }
  // shorts
  ctx.fillStyle = perf ? ink : cap;
  ctx.beginPath();
  ctx.moveTo(-24, 20);
  ctx.lineTo(24, 20);
  ctx.lineTo(27, 42);
  ctx.lineTo(8, 42);
  ctx.lineTo(0, 30);
  ctx.lineTo(-8, 42);
  ctx.lineTo(-27, 42);
  ctx.closePath();
  ctx.fill();
  if (!perf) {
    ctx.fillStyle = accent;
    ctx.fillRect(-24, 20, 48, 5);
  }

  // torso with the keeper's jersey pattern
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-27, -16);
    ctx.quadraticCurveTo(0, -23, 27, -16);
    ctx.lineTo(24, 24);
    ctx.quadraticCurveTo(0, 30, -24, 24);
    ctx.closePath();
  };
  torso();
  ctx.fillStyle = body;
  ctx.fill();
  if (!perf) {
    ctx.save();
    torso();
    ctx.clip();
    if (look === 0) {
      ctx.fillStyle = accent;
      for (const y of [-6, 6, 18]) ctx.fillRect(-28, y, 56, 6);
    } else if (look === 1) {
      ctx.fillStyle = cap;
      for (const [x, y, r] of [[-14, -4, 7], [12, 4, 8], [-4, 16, 6],
        [18, -12, 5], [-20, 14, 5]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (look === 2) {
      ctx.fillStyle = cap;
      ctx.fillRect(0, -24, 28, 56);
      ctx.fillStyle = accent;
      ctx.fillRect(-28, 2, 56, 9);
    } else if (look === 3) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-28, 16);
      ctx.lineTo(28, -14);
      ctx.lineTo(28, 0);
      ctx.lineTo(-28, 30);
      ctx.closePath();
      ctx.fill();
    } else if (look === 4) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 4, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (look === 5) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      for (const y of [-6, 6, 18]) {
        ctx.beginPath();
        for (let x = -28; x <= 28; x += 7)
          ctx.lineTo(x, y + Math.sin(x / 7) * 3);
        ctx.stroke();
      }
    } else if (look === 6) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-16, -20);
      ctx.lineTo(0, -2);
      ctx.lineTo(16, -20);
      ctx.stroke();
      pkStar(ctx, 0, 12, 10, accent);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(-3, -24, 6, 56);
      ctx.fillRect(-28, 16, 56, 5);
    }
    // side shading so the torso reads round, not flat
    const sh = ctx.createLinearGradient(-28, 0, 28, 0);
    sh.addColorStop(0, "rgba(0,0,0,0.22)");
    sh.addColorStop(0.35, "rgba(0,0,0,0)");
    sh.addColorStop(0.72, "rgba(255,255,255,0.14)");
    sh.addColorStop(1, "rgba(0,0,0,0.26)");
    ctx.fillStyle = sh;
    ctx.fillRect(-28, -24, 56, 56);
    ctx.restore();
  }
  // jersey number (the ladder tier) on most kits
  if (!perf && look !== 4 && look !== 6) {
    ctx.fillStyle = look === 1 ? "#ffffff" : accent;
    ctx.font = "900 17px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(keeper.tier), 0, 6);
  }

  // arms and gloves: the stance each keeper is known for
  const poses: [number, number, number, number][] = [
    [-58, -34, 58, -34], [-34, 18, 34, 18], [-62, -2, 62, -2],
    [-46, -20, 46, -20], [-30, 4, 52, -26], [-28, 8, 28, 8],
    [-60, -42, 60, -42], [-58, 14, 58, 14],
  ];
  let [lx, ly, rx, ry] = poses[look] as [number, number, number, number];
  if (look === 3 && s.phase !== "flight") {
    ly += bob * 1.6;
    ry -= bob * 1.6;
  }
  if (s.phase === "flight") {
    if (Math.abs(dive) < 0.25) {
      lx = -42; ly = -54; rx = 42; ry = -54;
    } else if (dive < 0) {
      lx = -80; ly = -30; rx = 26; ry = 16;
    } else {
      rx = 80; ry = -30; lx = -26; ly = 16;
    }
  }
  const glove = (gx: number, gy: number, sgn: number) => {
    ctx.strokeStyle = body;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(sgn * 22, -8);
    ctx.quadraticCurveTo(sgn * 34, (gy - 8) / 2, gx, gy);
    ctx.stroke();
    // wrist strap
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(gx - sgn * 8, gy + 4, 8, 0, Math.PI * 2);
    ctx.fill();
    // the glove itself, fingers up
    ctx.fillStyle = perf ? ink : "#ffd54f";
    ctx.beginPath();
    ctx.ellipse(gx, gy, 15, 17, sgn * 0.25, 0, Math.PI * 2);
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#f9a825";
      for (let f = -1; f <= 1; f++) {
        ctx.beginPath();
        ctx.ellipse(gx + f * 8, gy - 15, 4.6, 8, f * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(gx - 5, gy - 6, 5, 8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // save flash on the glove that stopped the ball
      if (s.resultKind === "save" && s.ballT > 0.72 &&
        Math.sign(dive || sgn) === sgn) {
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(gx, gy, 21 + (s.ballT - 0.72) * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  };
  glove(lx, ly, -1);
  glove(rx, ry, 1);

  // head: ears and headgear per keeper
  const ear = (sgn: number, kind: number) => {
    ctx.fillStyle = fur;
    ctx.beginPath();
    if (kind === 0) { // round
      ctx.arc(sgn * 17, -52, 10, 0, Math.PI * 2);
    } else if (kind === 3) { // swept back
      ctx.moveTo(sgn * 8, -50);
      ctx.lineTo(sgn * 34, -58);
      ctx.lineTo(sgn * 16, -36);
      ctx.closePath();
    } else if (kind === 5) { // long
      ctx.moveTo(sgn * 10, -48);
      ctx.lineTo(sgn * 20, -78);
      ctx.lineTo(sgn * 26, -44);
      ctx.closePath();
    } else { // pointed
      ctx.moveTo(sgn * 6, -50);
      ctx.lineTo(sgn * 24, -72);
      ctx.lineTo(sgn * 26, -40);
      ctx.closePath();
    }
    ctx.fill();
    if (!perf && kind !== 0) {
      ctx.fillStyle = look === 1 ? "#f8bbd0" : accent;
      ctx.beginPath();
      ctx.moveTo(sgn * 13, -48);
      ctx.lineTo(sgn * 21, -62);
      ctx.lineTo(sgn * 22, -44);
      ctx.closePath();
      ctx.fill();
    }
  };
  if (look === 4) {
    ear(-1, 4);
    // one folded ear: the reader's tell
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(8, -50);
    ctx.lineTo(30, -44);
    ctx.lineTo(24, -32);
    ctx.closePath();
    ctx.fill();
  } else {
    ear(-1, look);
    ear(1, look);
  }
  // face
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -34, 24, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!perf) {
    // muzzle
    ctx.fillStyle = "rgba(255,248,225,0.92)";
    ctx.beginPath();
    ctx.ellipse(0, -24, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#37474f";
    ctx.beginPath();
    ctx.ellipse(0, -29, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // mouth: open when beaten or diving
    const open = s.phase === "flight" &&
      (s.resultKind === "goal" || s.resultKind === "corner" ||
        s.resultKind === "save");
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 2.4;
    if (open) {
      ctx.fillStyle = "#6d2c2c";
      ctx.beginPath();
      ctx.ellipse(0, -19, 5, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -23, 6, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    // eyes and brows per keeper
    ctx.fillStyle = "#263238";
    ctx.strokeStyle = "#263238";
    for (const sgn of [-1, 1]) {
      const ex = sgn * 9;
      if (look === 7) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(ex, -38, 3.4, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#263238";
      } else if (look === 4 && sgn > 0) {
        ctx.lineWidth = 2.6; // the wink
        ctx.beginPath();
        ctx.moveTo(ex - 4, -38);
        ctx.lineTo(ex + 4, -38);
        ctx.stroke();
      } else if (look === 1 || look === 5) {
        ctx.lineWidth = 2.6; // calm half-lids
        ctx.beginPath();
        ctx.arc(ex, -40, 4.4, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, -37, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(ex, -38, 3.2, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex + 1, -40, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#263238";
      }
      if (look === 2 || look === 6 || look === 3) {
        ctx.lineWidth = 3.4; // fierce / focused brows
        ctx.beginPath();
        ctx.moveTo(ex - sgn * 5, -47);
        ctx.lineTo(ex + sgn * 4, -44);
        ctx.stroke();
      }
    }
    if (look === 1) { // whiskers
      ctx.strokeStyle = "rgba(55,71,79,0.7)";
      ctx.lineWidth = 1.6;
      for (const sgn of [-1, 1])
        for (const dy of [-2, 2]) {
          ctx.beginPath();
          ctx.moveTo(sgn * 12, -26 + dy);
          ctx.lineTo(sgn * 26, -28 + dy * 2);
          ctx.stroke();
        }
    }
    if (look === 0 || look === 1) { // cheeks
      ctx.fillStyle = "rgba(244,143,177,0.55)";
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sgn * 16, -28, 5, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (look === 2) { // chin tuft
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.lineTo(0, -4);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
    }
  }
  // headgear
  if (look === 0) { // cap worn backwards
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(0, -44, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-34, -48, 16, 6);
    if (!perf) pkStar(ctx, 0, -52, 6, accent);
  } else if (look === 1) { // ribbon
    ctx.fillStyle = cap;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(14 + sgn * 9, -56, 9, 6, sgn * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(14, -56, 4.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (look === 2) { // headband with a knot
    ctx.fillStyle = cap;
    ctx.fillRect(-23, -50, 46, 9);
    ctx.beginPath();
    ctx.moveTo(22, -48);
    ctx.lineTo(36, -40);
    ctx.lineTo(24, -36);
    ctx.closePath();
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -45, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look === 3) { // visor
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(0, -46, 22, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -46, 27, 6, 0, 0, Math.PI);
    ctx.fill();
  } else if (look === 4) { // tilted cap
    ctx.save();
    ctx.translate(2, -46);
    ctx.rotate(-0.22);
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(0, 0, 21, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-21, -3, 42, 6);
    ctx.restore();
  } else if (look === 5) { // droplet pin
    ctx.fillStyle = perf ? ink : "#29b6f6";
    ctx.beginPath();
    ctx.moveTo(16, -62);
    ctx.quadraticCurveTo(26, -48, 16, -44);
    ctx.quadraticCurveTo(6, -48, 16, -62);
    ctx.fill();
  } else if (look === 6) { // the star crown
    ctx.fillStyle = perf ? ink : "#ffd54f";
    ctx.beginPath();
    ctx.moveTo(-19, -50);
    ctx.lineTo(-19, -66);
    ctx.lineTo(-9, -56);
    ctx.lineTo(0, -72);
    ctx.lineTo(9, -56);
    ctx.lineTo(19, -66);
    ctx.lineTo(19, -50);
    ctx.closePath();
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      ctx.arc(0, -54, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else { // hood and gold circlet
    ctx.strokeStyle = perf ? ink : "#311b92";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, -34, 26, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
    ctx.strokeStyle = perf ? ink : "#e3c565";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -38, 23, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    if (!perf) pkStar(ctx, 0, -60, 6, "#e3c565");
  }
  void light;
  ctx.restore();
}

function drawPk(
  ctx: CanvasRenderingContext2D,
  s: {
    phase: "aim" | "power" | "flight"; phaseAt: number; clockMs: number;
    aimX: number; aimY: number; hasAim: boolean; powerVal: number;
    feinted: boolean; leanSide: number;
    keeperX: number; keeperY: number; ballX: number; ballY: number;
    ballT: number; parts: Particle[]; popups: Popup[];
    shake: number; excite: number; keeper: PkKeeperDef;
    resultKind: string; deflectX: number; deflectY: number;
    kickPower: number;
  },
  now: number, dt: number, perf: boolean, light: boolean,
) {
  const keeper = s.keeper;
  const goal = PK_GOAL;
  ctx.save();
  if (s.shake > 0 && !perf) {
    ctx.translate((Math.random() - 0.5) * s.shake,
      (Math.random() - 0.5) * s.shake);
    s.shake *= 0.85;
    if (s.shake < 0.4) s.shake = 0;
  }
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, keeper.sky[0]);
    g.addColorStop(0.6, keeper.sky[1]);
    g.addColorStop(0.63, "#2e7d32");
    g.addColorStop(1, "#14532d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawPkStadium(ctx, keeper, now, s.excite, light);
    if (!light) {
      // stands: crowd rows that bounce when excited
      for (let i = 0; i < 130; i++) {
        const cx = (i * 53) % W;
        const cy = 8 + ((i * 29) % 40) -
          (s.excite > 0 ? Math.abs(Math.sin(now / 90 + i)) * 5 * s.excite : 0);
        ctx.fillStyle = ["#f4ecd8", "#90caf9", "#ffe082", "#ef9a9a"][i % 4] as string;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // floodlights
      for (const fx of [60, W - 60]) {
        ctx.fillStyle = "#eceff1";
        ctx.fillRect(fx - 3, 30, 6, 60);
        const lg = ctx.createRadialGradient(fx, 26, 2, fx, 26, 60);
        lg.addColorStop(0, "rgba(255,248,225,0.85)");
        lg.addColorStop(1, "rgba(255,248,225,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(fx, 26, 60, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff8e1";
        for (let r = 0; r < 2; r++)
          for (let c = 0; c < 3; c++) {
            ctx.beginPath();
            ctx.arc(fx - 12 + c * 12, 18 + r * 12, 4, 0, Math.PI * 2);
            ctx.fill();
          }
      }
    }
    // stadium sign with a lit frame
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 154, 4, 308, 38, 10);
    ctx.fill();
    ctx.strokeStyle = keeper.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!light)
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 ? "#ffd54f" : "#fff8e1";
        ctx.beginPath();
        ctx.arc(W / 2 - 143 + i * 26, 8, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.fillStyle = keeper.accent;
    ctx.font = "900 21px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(keeper.stadium, W / 2, 31);
    // pitch: mowing stripes, box lines, spot, speckle
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 6; i++) ctx.fillRect(i * 120, 266, 60, H - 266);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(70, 266);
    ctx.lineTo(30, H - 58);
    ctx.lineTo(W - 30, H - 58);
    ctx.lineTo(W - 70, 266);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H - 46, 90, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 46, 7, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!light) {
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      for (let i = 0; i < 90; i++) {
        const gx = (i * 83) % W;
        const gy = 272 + ((i * 47) % (H - 282));
        ctx.fillRect(gx, gy, 5, 2);
      }
    }
  }
  // goal depth: back frame and side netting
  const back = {
    x: goal.x + 30, y: goal.y + 16,
    w: goal.w - 60, h: goal.h - 16,
  };
  if (!perf) {
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(back.x, back.y, back.w, back.h);
    for (const [fx, fy, bx2, by2] of [
      [goal.x, goal.y, back.x, back.y],
      [goal.x + goal.w, goal.y, back.x + back.w, back.y],
      [goal.x, goal.y + goal.h, back.x, back.y + back.h],
      [goal.x + goal.w, goal.y + goal.h, back.x + back.w, back.y + back.h],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(bx2, by2);
      ctx.stroke();
    }
    // diamond net; a goal bulges it around the ball
    const bulge = (s.resultKind === "goal" ||
      s.resultKind === "corner") && s.ballT > 0.8
      ? Math.min(1, (s.ballT - 0.8) / 0.2) : 0;
    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = 1.6;
    for (let x = goal.x; x <= goal.x + goal.w; x += 25) {
      ctx.beginPath();
      for (let y = goal.y; y <= goal.y + goal.h; y += 21) {
        const d = Math.hypot(x - s.ballX, y - s.ballY);
        const push = bulge * 16 * Math.exp(-(d * d) / 5200);
        const px = x + (x < W / 2 ? -push * 0.4 : push * 0.4);
        if (y === goal.y) ctx.moveTo(px, y + push * 0.3);
        else ctx.lineTo(px, y + push * 0.3);
      }
      ctx.stroke();
    }
    for (let y = goal.y; y <= goal.y + goal.h; y += 25) {
      ctx.beginPath();
      ctx.moveTo(goal.x, y);
      ctx.lineTo(goal.x + goal.w, y);
      ctx.stroke();
    }
    // corner bonus zones with a star in each
    ctx.fillStyle = "rgba(255,213,79,0.15)";
    for (const [cx, cy] of [
      [goal.x, goal.y], [goal.x + goal.w - 90, goal.y],
      [goal.x, goal.y + goal.h - 70],
      [goal.x + goal.w - 90, goal.y + goal.h - 70],
    ] as const) {
      ctx.fillRect(cx, cy, 90, cy === goal.y ? 80 : 70);
      pkStar(ctx, cx + 45, cy + (cy === goal.y ? 40 : 35), 11,
        "rgba(255,213,79,0.5)");
    }
  }
  // posts with shading
  if (perf) {
    ctx.strokeStyle = "#102027";
    ctx.lineWidth = 9;
    ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
  } else {
    ctx.strokeStyle = "#eceff1";
    ctx.lineWidth = 10;
    ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
    ctx.strokeStyle = "rgba(120,144,156,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(goal.x + 4, goal.y + goal.h);
    ctx.lineTo(goal.x + 4, goal.y);
    ctx.lineTo(goal.x + goal.w - 4, goal.y);
    ctx.lineTo(goal.x + goal.w - 4, goal.y + goal.h);
    ctx.stroke();
  }
  drawPkKeeper(ctx, keeper, s, now, perf, light);
  // aim marker
  if ((s.phase === "aim" || s.phase === "power") && s.hasAim) {
    const pulse = perf ? 0 : Math.sin(now / 130) * 4;
    ctx.strokeStyle = perf ? "#e65100" : "#ffd54f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(s.aimX, s.aimY, 24 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.aimX - 34, s.aimY);
    ctx.lineTo(s.aimX + 34, s.aimY);
    ctx.moveTo(s.aimX, s.aimY - 34);
    ctx.lineTo(s.aimX, s.aimY + 34);
    ctx.stroke();
    if (!perf) pkStar(ctx, s.aimX, s.aimY, 7, "#ffd54f");
  }
  // ball: at the spot, then struck along a lifted arc;
  // a save deflects it off the gloves, a goal ripples
  // the net behind it
  const spotX = W / 2;
  const spotY = H - 46;
  const ballAt = (t: number): [number, number] => {
    const cx = (spotX + s.ballX) / 2;
    const cy = Math.min(spotY, s.ballY) - 46;
    const u = 1 - t;
    return [
      u * u * spotX + 2 * u * t * cx + t * t * s.ballX,
      u * u * spotY + 2 * u * t * cy + t * t * s.ballY,
    ];
  };
  let bx = spotX;
  let by = spotY;
  let br = 21;
  if (s.phase === "flight") {
    const t = s.ballT;
    [bx, by] = ballAt(Math.min(1, t * 1.12));
    br = 21 - Math.min(1, t * 1.12) * 8;
    if (s.resultKind === "save" && t > 0.8) {
      const k = (t - 0.8) / 0.2;
      bx = s.ballX + (s.deflectX - s.ballX) * k;
      by = s.ballY + (s.deflectY - s.ballY) * k + k * k * 26;
      br = 13 + k * 3;
    } else if ((s.resultKind === "goal" ||
      s.resultKind === "corner") && t > 0.85) {
      br = 13 - (t - 0.85) * 10;
    }
    // trail ghosts on a hard kick
    if (!perf && !light && s.kickPower > 62 && t < 0.85) {
      for (let i = 1; i <= 4; i++) {
        const tt = Math.max(0, Math.min(1, t * 1.12) - i * 0.07);
        const [tx, ty] = ballAt(tt);
        ctx.globalAlpha = 0.16 - i * 0.03;
        ctx.fillStyle = "#fff8e1";
        ctx.beginPath();
        ctx.arc(tx, ty, br * (1 - i * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // the boot that struck it, swinging through
    if (!perf && t < 0.4 && s.resultKind !== "timeout") {
      const swing = Math.sin((t / 0.4) * Math.PI);
      ctx.save();
      ctx.translate(spotX - 34, H - 6);
      ctx.rotate(-0.5 + swing * 0.85);
      ctx.strokeStyle = "#5d4037";
      ctx.lineWidth = 15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -38);
      ctx.stroke();
      ctx.fillStyle = "#263238";
      ctx.beginPath();
      ctx.ellipse(20, -42, 17, 8, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e53935";
      ctx.fillRect(6, -48, 26, 5);
      ctx.restore();
    }
  }
  stageShadow(ctx, bx, Math.min(H - 30, by + br + 16), br * 0.95, perf);
  // ball body with pentagon patches and spin
  ctx.save();
  ctx.translate(bx, by);
  const spin = s.phase === "flight" ? s.ballT * 5.2 : 0;
  ctx.rotate(spin);
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#102027";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#102027";
    ctx.beginPath();
    ctx.arc(0, 0, br * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const bg2 = ctx.createRadialGradient(
      -br * 0.35, -br * 0.4, br * 0.15, 0, 0, br);
    bg2.addColorStop(0, "#ffffff");
    bg2.addColorStop(0.75, "#eceff1");
    bg2.addColorStop(1, "#b0bec5");
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#263238";
    const pent = (px: number, py: number, r: number, rot: number) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = rot + (i * Math.PI * 2) / 5;
        const vx = px + Math.cos(a) * r;
        const vy = py + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
    };
    pent(0, 0, br * 0.4, -Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + 0.63;
      pent(Math.cos(a) * br * 0.92, Math.sin(a) * br * 0.92,
        br * 0.34, a);
    }
    ctx.strokeStyle = "rgba(55,71,79,0.55)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * br * 0.4, Math.sin(a) * br * 0.4);
      ctx.lineTo(Math.cos(a) * br, Math.sin(a) * br);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // impact rings: glove save, goal ripple
  if (s.phase === "flight" && s.ballT > 0.8) {
    const age = (s.ballT - 0.8) / 0.2;
    if (s.resultKind === "save")
      stageHitRing(ctx, s.ballX, s.ballY, age, "#b3e5fc", perf);
    else if (s.resultKind === "goal" || s.resultKind === "corner")
      stageHitRing(ctx, s.ballX, s.ballY, age, "#ffd54f", perf);
  }
  // aim timer bar
  if (s.phase === "aim") {
    const left = Math.max(0, 1 - (now - s.phaseAt) / 8000);
    ctx.fillStyle = perf ? "#eceff1" : "rgba(0,0,0,0.5)";
    ctx.fillRect(130, H - 24, W - 260, 12);
    ctx.fillStyle = left < 0.3 ? "#e53935" : "#90caf9";
    ctx.fillRect(130, H - 24, (W - 260) * left, 12);
  }
  // power meter with the sweet zone marked
  if (s.phase === "power" || s.phase === "flight") {
    const mx = 130;
    const mw = W - 260;
    ctx.fillStyle = perf ? "#eceff1" : "rgba(0,0,0,0.5)";
    ctx.fillRect(mx, H - 24, mw, 16);
    ctx.fillStyle = "rgba(255,213,79,0.5)";
    ctx.fillRect(mx + mw * 0.7, H - 24, mw * 0.22, 16);
    ctx.fillStyle = s.powerVal > 94 ? "#e53935" : perf ? "#e65100" : "#69f0ae";
    ctx.fillRect(mx, H - 24, (mw * s.powerVal) / 100, 16);
    ctx.fillStyle = perf ? "#102027" : "#ffd54f";
    ctx.fillRect(mx + mw * 0.7, H - 28, 3, 24);
    ctx.fillRect(mx + mw * 0.92, H - 28, 3, 24);
  }
  drawFx(ctx, s.parts, s.popups, dt, perf);
  stageFinish(ctx, W, H, perf, light, "#81c784", now);
  ctx.restore();
}

// ---------- 星屑ボクシング ----------
//
// Three 35-second rounds against a ladder of eight named
// opponents. Both fighters have stamina: punches, dodges
// and guarding all spend it, so mashing opens gaps on
// either side. Knockdowns (three = KO), a guard gauge
// that breaks, feints, double punches, corner advice
// between rounds, and a habit-learning opponent (ai.ts
// boxerPlan) make it a reading game, not a reflex tap.
// Beating an opponent unlocks the next; the champion
// grows 9% tougher per win. Matches carry home 拳の星屑
// for permanent boxing upgrades that survive rebirth.

interface BoxingProps extends CardGameProps {
  muted: boolean;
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
}

const BOX_ROUND_SEC = 35;
const BOX_ROUNDS = 3;

export function BoxingGame(props: BoxingProps) {
  const { light, perf, power, fee, muted } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<"select" | "fight">("select");
  // 戦い方: 一騎打ち (plain bout), 勝ち抜き挑戦 (one fee,
  // consecutive opponents with a cash-out choice), 真剣勝負
  // (beaten opponents only, one extra rematch stage)
  const [mode, setMode] = useState<"single" | "streak" | "shin">("single");
  const [fightKey, setFightKey] = useState(0);
  const [streakChoice, setStreakChoice] = useState<null | {
    wins: number; shards: number; nextName: string; hp: number; hpMax: number;
  }>(null);
  const runRef = useRef({
    mode: "single" as "single" | "streak" | "shin",
    wins: 0, scores: [] as number[], shards: 0,
    beaten: [] as number[], fastestKo: 0, champWin: false,
    carryHp: -1,
  });
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.boxingBestTier + 1)));
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [corner, setCorner] = useState(false);
  const [msg, setMsg] = useState("相手を選んで試合を始めよう");
  const [hud, setHud] = useState({
    round: 1, time: BOX_ROUND_SEC, meHp: 100, meMax: 100,
    cpuHp: 120, cpuMax: 120, meStam: 100, stamMax: 100,
    cpuStam: 100, guard: 100, downsMe: 0, downsCpu: 0,
    oppName: "", shards: 0, mood: "落ち着いている",
  });
  const doneRef = useRef(false);
  const sRef = useRef({
    phase: "intro" as
      "intro" | "idle" | "telegraph" | "punch" | "open" |
      "downCpu" | "downMe" | "break" | "done",
    phaseAt: 0, round: 1, roundLeft: BOX_ROUND_SEC,
    meHp: 100, meMax: 100, cpuHp: 120, cpuMax: 120,
    meStam: 100, stamMax: 100, cpuStam: 100, guardGauge: 100,
    guarding: false, stunnedUntil: 0,
    side: -1, dodgedSide: 0, dodgeAt: 0, perfect: false,
    feint: false, feinted: false, secondPunch: false,
    openHits: 0, chipTimes: [] as number[],
    dealt: 0, counters: 0, perfects: 0, breaks: 0,
    breakSecondMul: 1,
    downsMe: 0, downsCpu: 0, combo: 0,
    dodgeHist: [] as number[], countersEaten: 0,
    read: boxReadFresh(), mood: "calm" as BoxMood,
    heavy: false, doubleMul: 1, chargeUntil: -9999,
    feintReadyAt: -9999, flinchBonus: 0,
    idleSec: 0.8, teleMul: 1, openSec: 0.85, tired: false,
    myPunchAt: -9999, lastSpendAt: -9999, punchAnimAt: -9999,
    dodgeAnimAt: -9999, dodgeAnimSide: 0,
    shake: 0, flashRed: 0, excite: 0, downCount: 0,
    matchStartAt: 0, breakTotal: 0, breakStartAt: 0,
    // match clock in ms, advanced by capped frame dt in
    // step() — never by performance.now() directly, so a
    // fast-refresh or virtual-time environment cannot make
    // the fight run at many times real speed
    clockMs: 0,
    cornerBoost: 1, opp: BOXING_OPPONENTS[0] as BoxingOpponentDef,
    effRematch: 0, hitAt: -9999, guardAt: -9999, downAt: -9999,
    feintAt: -9999,
    parts: [] as Particle[], popups: [] as Popup[],
    act: (_a: "left" | "right" | "punch" | "guardOn" | "guardOff" | "feint" | "charge"): void => undefined,
    cornerPick: (_c: "heal" | "fist" | "lung"): void => undefined,
  });

  const up = props.boxingUpgrades;
  const unlockedTier = Math.min(8, props.boxingBestTier + 1);
  const selOpp = BOXING_OPPONENTS[tier - 1] as BoxingOpponentDef;
  const upgradeLvTotal = BOXING_UPGRADES.reduce(
    (a, d) => a + (up[d.id] ?? 0), 0);
  const effRematchFor = (t: number, m: "single" | "streak" | "shin") =>
    (props.boxingTierWins[String(t)] ?? 0) +
    (m === "shin" && t <= props.boxingBestTier ? 1 : 0);
  const startFight = (fightTier: number, carryHp: number) => {
    const s = sRef.current;
    const opp = BOXING_OPPONENTS[fightTier - 1] as BoxingOpponentDef;
    const run = runRef.current;
    s.opp = opp;
    s.effRematch = effRematchFor(fightTier, run.mode);
    s.meMax = 100 + boxingChinBonus(up["chin"] ?? 0);
    s.meHp = carryHp >= 0
      ? Math.min(s.meMax, carryHp + s.meMax * BOXING_STREAK_HEAL)
      : s.meMax;
    s.stamMax = 100 + boxingLungBonus(up["lung"] ?? 0);
    s.meStam = s.stamMax;
    s.cpuMax = Math.round(opp.hp * Math.pow(1.09, s.effRematch));
    s.cpuHp = s.cpuMax;
    s.cpuStam = 100;
    s.guardGauge = 100;
    s.guarding = false;
    s.round = 1;
    s.roundLeft = BOX_ROUND_SEC;
    s.dealt = 0; s.counters = 0; s.perfects = 0; s.breaks = 0;
    s.breakSecondMul = 1;
    s.downsMe = 0; s.downsCpu = 0; s.combo = 0;
    s.dodgeHist = []; s.countersEaten = 0;
    s.read = boxReadFresh(); s.mood = "calm";
    s.heavy = false; s.doubleMul = 1; s.chargeUntil = -9999;
    s.feintReadyAt = -9999; s.flinchBonus = 0;
    s.cornerBoost = 1;
    s.breakTotal = 0;
    s.phase = "intro";
    s.clockMs = 0;
    s.phaseAt = 0;
    s.matchStartAt = 0;
    s.myPunchAt = -9999;
    s.lastSpendAt = -9999;
    s.punchAnimAt = -9999;
    s.dodgeAnimAt = -9999;
    s.hitAt = -9999; s.guardAt = -9999; s.downAt = -9999;
    s.feintAt = -9999;
    s.stunnedUntil = 0;
    s.parts = []; s.popups = [];
    s.shake = 0; s.flashRed = 0; s.excite = 0;
    doneRef.current = false;
    setCorner(false);
    setStreakChoice(null);
    setScreen("fight");
    setFightKey((k) => k + 1);
    setMsg(run.mode === "streak" && run.wins > 0
      ? `${run.wins}連勝中！ 第1ラウンド、${opp.title} ${opp.name} が相手`
      : `第1ラウンド！ ${opp.title} ${opp.name} が相手（${opp.venue}）`);
  };
  const startRun = () => {
    // 真剣勝負 is for opponents already beaten; picking an
    // unbeaten one falls back to a plain bout, said out loud
    const effective = mode === "shin" && tier > props.boxingBestTier
      ? "single" : mode;
    runRef.current = {
      mode: effective, wins: 0, scores: [], shards: 0,
      beaten: [], fastestKo: 0, champWin: false, carryHp: -1,
    };
    startFight(tier, -1);
  };

  useEffect(() => {
    if (screen !== "fight") return;
    const s = sRef.current;
    // the phase clock starts when the fight screen mounts,
    // whatever happened on the select screen before it
    s.phaseAt = s.clockMs;
    const opp = s.opp;
    const punchBase = (7 + power * 0.35) * boxingFistMul(up["fist"] ?? 0);
    const footSec = boxingFootSec(up["foot"] ?? 0);
    const recoverHeal = 10 + boxingRecoverHeal(up["recover"] ?? 0);
    const harvestMul = boxingHarvestMul(up["harvest"] ?? 0);
    const rematchLv = s.effRematch;
    // the punch grows faster than the body (1.13 vs 1.09 a
    // stage), so farming one opponent stops being safe
    const oppDmg = opp.dmg * Math.pow(1.13, rematchLv);
    const oppTele = opp.telegraphSec * Math.pow(0.94, rematchLv);
    // rematch reading growth (cg-box-rematch-0054): every win
    // against the same opponent sharpens their reading, not
    // just their body — more feints and second punches, a
    // guard that catches counters, faster pressure, a guard
    // that absorbs less and drains faster, and stamina that
    // lasts longer. Measured at max build + max gear +
    // skilled play, every opponent drops below an 85% win
    // rate by rematch 段階5-9 (DATA-PLAN 2026-12-21).
    const feintP = Math.min(0.8, opp.feint + rematchLv * 0.055);
    const doubleP = Math.min(0.85, opp.double + rematchLv * 0.055);
    const counterGuardP = Math.min(0.85, opp.counterGuard + rematchLv * 0.06);
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    let audio: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (
      freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0,
    ) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(
            slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const noise = (dur: number, gain: number, freq: number) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + dur * 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start(); src.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const bell = () => { tone(1568, 0.7, 0.09, "triangle"); tone(2093, 0.5, 0.04); };
    const cheer = () => noise(1.4, 0.12, 900);
    // generated BGM: a funky minor bass line with hat ticks
    // and chord stabs. Tempo rises each round and when
    // either fighter is hurt. 軽量 keeps bass + hat only;
    // パフォーマンス and the global mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [110, 0, 110, 130.8, 0, 110, 0, 98,
        110, 0, 110, 146.8, 130.8, 0, 98, 82.4];
      const stab = [440, 523.3, 659.3];
      const note = (
        freq: number, at: number, dur: number, gain: number,
        type: OscillatorType,
      ) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const hurt = s.meHp < s.meMax * 0.3 || s.cpuHp < s.cpuMax * 0.3;
        const bpm = 104 + (s.round - 1) * 7 + (hurt ? 10 : 0);
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current &&
            (s.phase === "idle" || s.phase === "telegraph" ||
              s.phase === "open" || s.phase === "punch")) {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.92, 0.1, "triangle");
            if (!light && i % 4 === 2)
              for (const f of stab)
                note(f, nextAt, stepDur * 0.8, 0.02, "square");
            if (i % 8 === 0) note(72, nextAt, 0.12, 0.1, "sine");
            if (i % 2 === 1 && !light)
              note(6200, nextAt, 0.03, 0.008, "square");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();

    const run = runRef.current;
    const shardsNow = (win: boolean) => Math.floor(
      boxingShardGain(opp.tier, win, s.downsCpu, s.counters) * harvestMul *
      (run.mode === "shin" ? BOXING_SHIN_SHARD_MUL : 1));
    const finish = (result: "win" | "lose" | "draw", how: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      s.phase = "done";
      const win = result === "win";
      const raw = boxingRawScore(
        s.dealt / s.cpuMax, s.counters + s.breaks, s.perfects, s.downsCpu,
        result, s.meHp / s.meMax, opp.tier);
      let score = boxingConvertScore(raw, upgradeLvTotal, power);
      if (run.mode === "shin")
        score = Math.round(score / BOXING_SHIN_SCORE_DIVISOR);
      const shards = shardsNow(win);
      const koSec = how === "倒し切り" && win
        ? Math.max(1, (s.clockMs - s.matchStartAt) / 1000 - s.breakTotal)
        : 0;
      const label = win ? "勝ち" : result === "draw" ? "引き分け" : "負け";
      if (run.mode === "streak") {
        if (win) {
          run.wins += 1;
          run.scores.push(score);
          run.shards += shards;
          run.beaten.push(opp.tier);
          if (opp.tier === 8) run.champWin = true;
          if (koSec > 0 && (run.fastestKo <= 0 || koSec < run.fastestKo))
            run.fastestKo = koSec;
          if (opp.tier < 8) {
            // continue / cash-out choice; the clock stops
            // here because the phase is done
            const next = BOXING_OPPONENTS[opp.tier] as BoxingOpponentDef;
            setMsg(`${opp.name} に${how}勝ち！ ${run.wins}連勝。次の相手へ進むか、持ち点を精算して切り上げるか選ぼう`);
            setStreakChoice({
              wins: run.wins,
              shards: run.shards + boxingStreakShardBonus(run.wins),
              nextName: `${next.title} ${next.name}`,
              hp: Math.max(0, Math.round(s.meHp)),
              hpMax: s.meMax,
            });
            run.carryHp = Math.max(0, s.meHp);
            return;
          }
        }
        const totalShards = run.shards + (win ? 0 : shards) +
          boxingStreakShardBonus(run.wins);
        const totalScore = boxingStreakScore(
          run.scores, win ? null : score);
        const highest = run.beaten.length > 0
          ? Math.max(...run.beaten) : 0;
        props.onBoxingRun(totalShards, highest, run.champWin,
          run.fastestKo,
          { beatenTiers: run.beaten, streakWins: run.wins });
        onFinishRef.current(totalScore, Math.min(1, totalScore / 1500),
          `ボクシング 勝ち抜き挑戦 ${run.wins}連勝` +
          `（最後は ${opp.title} ${opp.name} に${how}${label}` +
          `・拳の星屑+${totalShards}個） ${totalScore}点`);
        return;
      }
      props.onBoxingRun(shards, win ? opp.tier : 0,
        win && opp.tier === 8, koSec,
        run.mode === "shin" && win ? { shinTier: opp.tier } : undefined);
      onFinishRef.current(score, Math.min(1, score / 1500),
        `ボクシング ${run.mode === "shin" ? "真剣勝負 " : ""}` +
        `${opp.title} ${opp.name} に${how}${label}` +
        `（第${s.round}ラウンド・ダウン${s.downsCpu}回奪い${s.downsMe}回奪われ` +
        `・カウンター${s.counters}発・決壊${s.breaks}回・拳の星屑+${shards}個） ${score}点`);
    };
    const downCpu = (now: number) => {
      s.downsCpu += 1;
      s.downAt = now;
      s.excite = 1;
      cheer();
      s.popups.push({
        x: W / 2, y: 110, size: 54, text: "ダウン！",
        color: "#ffd54f", life: 0,
      });
      if (s.downsCpu >= 3) {
        setMsg("3回目のダウン！ 倒し切り勝ち！");
        window.setTimeout(() => finish("win", "倒し切り"), 1100);
        s.phase = "downCpu"; s.phaseAt = now; s.downCount = 3;
      } else {
        setMsg(`${opp.name} が倒れた！ ${s.downsCpu}回目のダウン`);
        s.phase = "downCpu"; s.phaseAt = now; s.downCount = 0;
      }
    };
    const downMe = (now: number) => {
      s.downsMe += 1;
      s.downAt = now;
      s.excite = 1;
      cheer();
      s.popups.push({
        x: W / 2, y: 300, size: 54, text: "ダウン…",
        color: "#ef9a9a", life: 0,
      });
      if (s.downsMe >= 3) {
        setMsg("3回目のダウン… 倒し切り負け");
        window.setTimeout(() => finish("lose", "倒し切り"), 1100);
        s.phase = "downMe"; s.phaseAt = now; s.downCount = 3;
      } else {
        setMsg(`倒れた！ ${s.downsMe}回目のダウン。立ち上がれ`);
        s.phase = "downMe"; s.phaseAt = now; s.downCount = 0;
      }
    };
    const hurtCpu = (dmg: number, now: number, counter: boolean,
      breakLabel = "") => {
      s.cpuHp -= dmg;
      s.hitAt = now;
      s.dealt += dmg;
      const breaking = breakLabel !== "";
      s.shake = breaking ? 15 : counter ? 8 : 5;
      if (breaking) {
        s.excite = 1;
        tone(90, 0.3, 0.16, "sine", 40);
        tone(660, 0.22, 0.08, "square", 1320);
        noise(0.5, 0.1, 700);
      } else {
        tone(counter ? 150 : 110, 0.14, 0.12, "sine", 55);
      }
      if (!light) burst(s.parts, W / 2, 150,
        breaking ? "#ff7043" : "#ffd54f",
        breaking ? 64 : counter ? 30 : 16, breaking ? 460 : 320);
      if (breaking && !light)
        burst(s.parts, W / 2, 150, "#fff8e1", 36, 260);
      s.popups.push({
        x: W / 2, y: 118, size: breaking ? 58 : counter ? 46 : 36,
        text: breaking
          ? `${breakLabel} ${Math.round(dmg)}`
          : counter ? `カウンター！ ${Math.round(dmg)}` : `${Math.round(dmg)}`,
        color: breaking ? "#ff7043" : counter ? "#ffd54f" : "#fff8e1",
        life: 0,
      });
      if (s.cpuHp <= 0) downCpu(now);
    };
    const act = (action: "left" | "right" | "punch" | "guardOn" | "guardOff" | "feint" | "charge") => {
      const now = s.clockMs;
      if (doneRef.current) return;
      if (action === "guardOn") { s.guarding = true; return; }
      if (action === "guardOff") { s.guarding = false; return; }
      if (now < s.stunnedUntil) { setMsg("ガードが崩れて動けない！"); return; }
      if (s.phase === "intro" || s.phase === "break" ||
        s.phase === "downCpu" || s.phase === "downMe") return;
      if (action === "charge") {
        // 溜め: the next punch inside the window is the
        // heavy one, but a hit taken while charging
        // hurts more and the charge is lost
        if (now < s.chargeUntil) return;
        if (s.meStam < 14) { setMsg("スタミナが足りず溜められない"); return; }
        s.meStam -= 6;
        s.lastSpendAt = now;
        s.chargeUntil = now + 950;
        setMsg("拳を溜めている。今のパンチは重いが、もらうと痛い");
        return;
      }
      if (action === "feint") {
        if (now < s.feintReadyAt) return;
        if (s.phase !== "idle" && s.phase !== "telegraph" &&
          s.phase !== "open") return;
        const cost = boxAnswerCost(s.read, "feint");
        if (s.meStam < cost.stamina) { setMsg("スタミナ切れでフェイントできない"); return; }
        s.feintReadyAt = now + 950;
        s.meStam = Math.max(0, s.meStam - cost.stamina);
        s.lastSpendAt = now;
        const readStreak = boxRepeatStreak(s.read, "feint");
        const ok = Math.random() <
          boxFeintChance(s.read, opp.readSkill);
        s.read.answers = [...s.read.answers.slice(-39), "feint"];
        if (ok) {
          // flinch: a real opening, wider if it was earned
          // during the opponent's own telegraph
          s.flinchBonus = 0.18;
          if (s.phase === "telegraph" || s.phase === "idle") {
            s.phase = "open"; s.phaseAt = now; s.openHits = 0;
            s.openSec = Math.max(s.openSec, 0.62);
          } else {
            s.openSec += 0.25;
          }
          s.popups.push({
            x: W / 2, y: 118, size: 38, text: "フェイントが決まった！",
            color: "#69f0ae", life: 0,
          });
          setMsg("相手が肩の動きに釣られた。今が隙だ");
        } else {
          // read: the opponent steps in at once
          s.phase = "telegraph"; s.phaseAt = now;
          s.side = Math.random() < 0.5 ? -1 : 1;
          s.feint = false; s.feinted = false;
          s.secondPunch = false; s.dodgedSide = 0;
          s.teleMul = Math.min(s.teleMul, 0.78);
          setMsg(readStreak >= 1
            ? "フェイントを読まれている！反撃が来る"
            : "フェイントを見切られた。反撃が来る");
        }
        return;
      }
      if (action === "punch") {
        const charging = now < s.chargeUntil;
        const answer: BoxAnswer = charging ? "charged"
          : s.phase === "open"
            ? s.openHits === 0 ? "counter" : "second"
            : "chip";
        const cost = boxAnswerCost(s.read, answer);
        const exhausted = s.meStam < cost.stamina;
        if (now - s.myPunchAt <
          cost.recoverMs * (exhausted ? 1.6 : 1)) return;
        const readStreak = boxRepeatStreak(s.read, answer);
        const lastAnswer =
          s.read.answers[s.read.answers.length - 1];
        const varied = lastAnswer !== undefined &&
          lastAnswer !== answer;
        const answerMul = boxAnswerMul(s.read, answer);
        const breakdown = s.phase === "open" && s.openHits === 0
          ? boxBreakdown({
              mood: s.mood, perfect: s.perfect, charged: charging,
            })
          : null;
        const guardP = (boxGuardChance({
          base: counterGuardP, read: s.read, next: answer,
          readSkill: opp.readSkill,
          countersEaten: s.countersEaten,
        }) + boxMoodMods(s.mood).guardAdd + s.flinchBonus * -0.4) *
          (breakdown?.guardMul ?? 1);
        s.flinchBonus = 0;
        s.read.answers = [...s.read.answers.slice(-39), answer];
        s.chargeUntil = -9999;
        s.myPunchAt = now;
        s.punchAnimAt = now;
        s.meStam = Math.max(0, s.meStam - cost.stamina);
        s.lastSpendAt = now;
        const dmgMul = (exhausted ? 0.5 : 1) * s.cornerBoost *
          answerMul;
        if (s.phase === "open") {
          s.openHits += 1;
          if (s.openHits === 1) {
            if (Math.random() < guardP) {
              s.cpuHp -= opp.guardChip;
              s.dealt += opp.guardChip;
              tone(220, 0.08, 0.06, "square");
              s.popups.push({
                x: W / 2, y: 118, size: 34,
                text: `受け止められた ${opp.guardChip}`,
                color: "#b0bec5", life: 0,
              });
              setMsg(readStreak >= 2
                ? "同じ反撃を読まれている。散らそう"
                : "カウンターを受け止められた。もう一発！");
              if (s.cpuHp <= 0) downCpu(now);
            } else {
              s.counters += 1;
              s.countersEaten += 1;
              s.combo += 1;
              if (breakdown?.active) {
                s.breaks += 1;
                s.cpuStam = Math.max(0, s.cpuStam - breakdown.stamDrain);
                s.openSec += breakdown.openAdd;
                s.breakSecondMul = breakdown.secondMul;
              }
              hurtCpu(punchBase * 1.7 * dmgMul *
                (breakdown?.dmgMul ?? 1), now, true,
                breakdown?.active ? breakdown.label : "");
              if (s.cpuHp > 0) setMsg(breakdown?.active
                ? `${breakdown.label} 隙が広がった、もう一発！`
                : varied
                  ? "散らした拳が通る！もう一発いける"
                  : "当たった！もう一発いける");
            }
          } else if (s.openHits === 2) {
            if (Math.random() < guardP * 0.55) {
              s.cpuHp -= opp.guardChip;
              s.dealt += opp.guardChip;
              tone(220, 0.08, 0.06, "square");
              s.popups.push({
                x: W / 2, y: 118, size: 34,
                text: `二発目を受け止められた ${opp.guardChip}`,
                color: "#b0bec5", life: 0,
              });
              s.phase = "idle"; s.phaseAt = now;
              setMsg(readStreak >= 1
                ? "二発目の癖を読まれている"
                : "二発目を受け止められた");
              if (s.cpuHp <= 0) downCpu(now);
              return;
            }
            s.combo += 1;
            hurtCpu(punchBase * dmgMul * s.breakSecondMul, now, false);
            s.breakSecondMul = 1;
            if (s.cpuHp > 0) {
              s.phase = "idle"; s.phaseAt = now;
              setMsg("相手が距離を取った");
            }
          }
        } else if (s.phase === "idle" || s.phase === "telegraph") {
          // punching into the guard: chip damage, and the
          // opponent answers spam with a quick counter.
          // A charged punch chips harder but is still chip.
          const chip = Math.round(opp.guardChip *
            (answer === "charged" ? 2.2 : 1) * answerMul);
          s.cpuHp -= chip;
          s.dealt += chip;
          s.combo = 0;
          tone(220, 0.08, 0.06, "square");
          s.popups.push({
            x: W / 2, y: 118, size: 32,
            text: `ガードの上から ${chip}`,
            color: "#b0bec5", life: 0,
          });
          s.chipTimes = s.chipTimes.filter((t) => now - t < 1200);
          s.chipTimes.push(now);
          if (s.cpuHp <= 0) { downCpu(now); return; }
          if (s.chipTimes.length >= 2 && s.phase === "idle") {
            s.chipTimes = [];
            s.phase = "telegraph";
            s.phaseAt = now;
            s.side = Math.random() < 0.5 ? -1 : 1;
            s.feint = false; s.feinted = false;
            s.secondPunch = false;
            s.dodgedSide = 0;
            s.teleMul = Math.min(s.teleMul, 0.8);
            setMsg("攻めすぎ！ 相手の反撃が来る");
          } else {
            setMsg("ガードされた。よけてから殴ろう");
          }
        } else {
          setMsg("まだ届かない。相手の攻撃をよけよう");
        }
        return;
      }
      // dodge
      const dir = action === "left" ? -1 : 1;
      if (s.meStam < 11) { setMsg("スタミナ切れでよけられない！"); return; }
      s.meStam -= 11;
      s.lastSpendAt = now;
      s.dodgeAnimAt = now;
      s.dodgeAnimSide = dir;
      noise(0.16, 0.04, 1600);
      if (s.phase === "telegraph") {
        s.dodgedSide = dir;
        s.dodgeAt = now;
        s.dodgeHist.push(dir);
        if (dir === s.side) setMsg("拳が来る側！");
      }
    };
    s.act = act;
    const cornerPick = (c: "heal" | "fist" | "lung") => {
      if (s.phase !== "break" || doneRef.current) return;
      if (c === "heal") {
        s.meHp = Math.min(s.meMax, s.meHp + 18);
        setMsg("セコンドの手当てで体力+18");
      } else if (c === "fist") {
        s.cornerBoost = 1.15;
        setMsg("次のラウンド、拳の威力+15%");
      } else {
        s.meStam = s.stamMax + 20;
        setMsg("深呼吸でスタミナ全回復+20");
      }
      s.breakTotal += (s.clockMs - s.breakStartAt) / 1000;
      s.round += 1;
      s.roundLeft = BOX_ROUND_SEC;
      s.phase = "intro";
      s.phaseAt = s.clockMs;
      setCorner(false);
      bell();
    };
    s.cornerPick = cornerPick;

    const startTelegraph = (now: number, second: boolean) => {
      const mood = boxMood({
        cpuHpFrac: s.cpuHp / s.cpuMax, meHpFrac: s.meHp / s.meMax,
        cpuStam: s.cpuStam, downsCpu: s.downsCpu,
        round: s.round, roundLeft: s.roundLeft,
      });
      if (mood !== s.mood && mood !== "calm") {
        s.popups.push({
          x: W / 2, y: 84, size: 36,
          text: mood === "tired"
            ? `${opp.name}は息が上がっている。カウンターで決壊！`
            : mood === "anger"
              ? `${opp.name}は怒っている。完璧な回避か溜め拳で決壊！`
              : mood === "caution"
                ? `${opp.name}は慎重に構えている。溜め拳か完璧な回避で崩せ`
                : `${opp.name}は${BOX_MOOD_NAME[mood]}`,
          color: mood === "anger" ? "#ff8a80" : "#ffe082", life: 0,
        });
      }
      s.mood = mood;
      const mods = boxMoodMods(mood);
      s.doubleMul = mods.doubleMul;
      const plan = boxerPlan({
        dodgeHistory: s.dodgeHist, countersEaten: s.countersEaten,
        meHp: s.meHp, cpuHp: s.cpuHp,
        leftSec: s.roundLeft + (BOX_ROUNDS - s.round) * BOX_ROUND_SEC,
        power, rand: Math.random,
        guardRate: s.read.faced > 0
          ? s.read.guards / s.read.faced : 0,
        readSkill: opp.readSkill,
      });
      s.heavy = plan.heavy;
      s.idleSec = Math.max(0.18, plan.idleSec * (opp.idleSec / 0.8) *
        Math.pow(0.90, rematchLv));
      s.teleMul = plan.telegraphMul * mods.teleMul;
      s.openSec = Math.max(0.38, plan.openSec + footSec +
        (s.tired ? 0.25 : 0) + mods.openAdd - rematchLv * 0.035);
      s.phase = "telegraph";
      s.phaseAt = now;
      s.side = plan.side;
      s.secondPunch = second;
      s.feint = !second && Math.random() < feintP;
      s.feinted = false;
      s.dodgedSide = 0;
      s.perfect = false;
      s.cpuStam = Math.max(0, s.cpuStam -
        (second ? 16 : 22) * Math.pow(0.94, rematchLv));
      setMsg(s.heavy
        ? "重い一撃が来る。ガードでは受け切れない、よけろ"
        : s.side === -1 ? "左の拳が光った！右へよけろ" : "右の拳が光った！左へよけろ");
    };
    const resolvePunch = (now: number) => {
      const teleSec = Math.max(s.secondPunch ? 0.34 : 0.42,
        (oppTele + power * 0.03) * s.teleMul *
        (s.secondPunch ? 0.78 : 1));
      const evaded = s.dodgedSide === -s.side && s.dodgedSide !== 0;
      s.phase = "punch";
      s.phaseAt = now;
      if (evaded) {
        const lateBy = (s.phaseAt - s.dodgeAt) / 1000;
        s.perfect = lateBy <= 0.2;
        if (s.perfect) {
          s.perfects += 1;
          s.meStam = Math.min(s.stamMax, s.meStam + 8);
          s.popups.push({
            x: W / 2, y: 300, size: 42, text: "ぎりぎり回避！",
            color: "#69f0ae", life: 0,
          });
        }
        s.openSec += s.perfect ? 0.3 : 0;
        s.openHits = 0;
        s.phase = "open";
        setMsg(s.perfect ? "ぎりぎり！大きな隙だ、殴れ！" : "よけた！パンチで反撃！");
        return;
      }
      void teleSec;
      s.read.faced += 1;
      if (s.guarding) s.read.guards += 1;
      let dmg = oppDmg * (0.9 + Math.random() * 0.25) *
        (s.cpuHp < s.cpuMax * 0.3 ? 1.12 : 1) *
        boxMoodMods(s.mood).dmgMul *
        (s.heavy ? 1.25 : 1) *
        (now < s.chargeUntil ? 1.3 : 1);
      if (now < s.chargeUntil) s.chargeUntil = -9999;
      if (s.guarding && now >= s.stunnedUntil) {
        const absorbed = dmg * Math.max(0.32, 0.65 - rematchLv * 0.02);
        dmg -= absorbed;
        s.guardGauge -= absorbed * 4.2 * (1 + rematchLv * 0.1) *
          (s.heavy ? 2.3 : 1);
        s.meStam = Math.max(0, s.meStam - 10 * (1 + rematchLv * 0.12));
        s.lastSpendAt = now;
        tone(180, 0.1, 0.08, "square");
        s.guardAt = now;
        s.popups.push({
          x: W / 2, y: 330, size: 36,
          text: `ガード！ -${Math.round(dmg)}`,
          color: "#90caf9", life: 0,
        });
        if (s.guardGauge <= 0) {
          s.guardGauge = 45;
          s.stunnedUntil = now + 1500;
          s.guarding = false;
          s.excite = Math.max(s.excite, 0.6);
          s.popups.push({
            x: W / 2, y: 270, size: 44, text: "ガードが崩れた！",
            color: "#ff8a80", life: 0,
          });
          setMsg("ガードが崩れた！ 1.5秒動けない");
        } else {
          setMsg("ガードで受けた。反撃の隙は小さい");
        }
        s.meHp -= dmg;
        s.combo = 0;
        s.shake = 6;
        if (s.meHp <= 0) downMe(now);
        return;
      }
      s.meHp -= dmg;
      s.combo = 0;
      s.shake = 11;
      s.flashRed = 1;
      tone(120, 0.16, 0.13, "sine", 50);
      if (!light) burst(s.parts, W / 2, 320, "#ef5350", 30, 320);
      s.popups.push({
        x: W / 2, y: 330, size: 46,
        text: `もらった！ -${Math.round(dmg)}`,
        color: "#ef9a9a", life: 0,
      });
      setMsg("パンチをもらった…");
      if (s.meHp <= 0) downMe(now);
    };

    const step = () => {
      const wall = performance.now();
      const dt = Math.max(0, Math.min(0.033, (wall - last) / 1000));
      last = wall;
      s.clockMs += dt * 1000;
      const now = s.clockMs;
      const phaseT = (now - s.phaseAt) / 1000;
      if (!doneRef.current) {
        // stamina recovery
        if (now - s.lastSpendAt > 450 && !s.guarding)
          s.meStam = Math.min(s.stamMax, s.meStam + 15 * dt);
        if (s.phase === "idle")
          s.cpuStam = Math.min(100, s.cpuStam + (9 + rematchLv * 1.2) * dt);
        else if (s.phase !== "downCpu")
          s.cpuStam = Math.min(100, s.cpuStam + 4 * dt);
        if (!s.guarding)
          s.guardGauge = Math.min(100, s.guardGauge + 12 * dt);
        s.excite = Math.max(0, s.excite - dt * 0.5);

        const fighting = s.phase === "idle" || s.phase === "telegraph" ||
          s.phase === "punch" || s.phase === "open";
        if (fighting) {
          s.roundLeft -= dt;
          if (s.roundLeft <= 0) {
            bell();
            if (s.round >= BOX_ROUNDS) {
              const pts = (s.downsCpu - s.downsMe) * 25 +
                (s.meHp / s.meMax - s.cpuHp / s.cpuMax) * 100;
              finish(pts > 4 ? "win" : pts < -4 ? "lose" : "draw", "判定");
            } else {
              s.phase = "break";
              s.phaseAt = now;
              s.breakStartAt = now;
              s.cornerBoost = 1;
              s.meHp = Math.min(s.meMax, s.meHp + recoverHeal);
              s.cpuHp = Math.min(s.cpuMax, s.cpuHp + s.cpuMax * 0.06);
              s.meStam = s.stamMax;
              s.cpuStam = 100;
              setCorner(true);
              setMsg(`第${s.round}ラウンド終了。セコンドの指示を選ぼう`);
            }
          }
        }
        if (s.phase === "intro" && phaseT > 1.3) {
          bell();
          s.phase = "idle";
          s.phaseAt = now;
          s.idleSec = 0.55;
          setMsg(`第${s.round}ラウンド開始！`);
        } else if (s.phase === "idle" && phaseT > s.idleSec) {
          if (s.cpuStam < 22) {
            // winded: must rest, and the next opening is wide
            s.tired = true;
            s.idleSec = 0.75;
            s.phaseAt = now;
            s.cpuStam = Math.min(100, s.cpuStam + 26);
            setMsg(`${opp.name} は息が上がっている。今のうちに構え直そう`);
          } else {
            startTelegraph(now, false);
          }
        } else if (s.phase === "telegraph") {
          const teleSec = Math.max(s.secondPunch ? 0.34 : 0.42,
            (oppTele + power * 0.03) * s.teleMul *
            (s.secondPunch ? 0.78 : 1));
          if (s.feint && !s.feinted && phaseT > teleSec * 0.55) {
            s.feinted = true;
            s.feintAt = now;
            s.side = -s.side;
            tone(880, 0.07, 0.05, "square");
            setMsg(s.side === -1
              ? "フェイント！左の拳だ、右へ！"
              : "フェイント！右の拳だ、左へ！");
          } else if (phaseT > teleSec) {
            resolvePunch(now);
          }
        } else if (s.phase === "punch" && phaseT > 0.36) {
          if (!s.secondPunch && Math.random() < doubleP * s.doubleMul &&
            s.cpuStam >= 16 && s.meHp > 0) {
            startTelegraph(now, true);
            setMsg("二発目が来る！");
          } else {
            s.tired = false;
            s.phase = "idle";
            s.phaseAt = now;
          }
        } else if (s.phase === "open" && phaseT > s.openSec) {
          if (!s.secondPunch && Math.random() < doubleP * 0.6 * s.doubleMul &&
            s.cpuStam >= 16) {
            startTelegraph(now, true);
            setMsg("隙を逃した。二発目が来る！");
          } else {
            s.tired = false;
            s.phase = "idle";
            s.phaseAt = now;
            s.combo = 0;
            setMsg("チャンスを逃した…");
          }
        } else if (s.phase === "downCpu" && s.downsCpu < 3 && phaseT > 3) {
          s.cpuHp = s.cpuMax * 0.45;
          s.cpuStam = 60;
          s.phase = "idle";
          s.phaseAt = now;
          s.idleSec = 0.7;
          setMsg(`${opp.name} が立ち上がった。あと${3 - s.downsCpu}回倒せば倒し切り`);
        } else if (s.phase === "downMe" && s.downsMe < 3 && phaseT > 3) {
          s.meHp = s.meMax * 0.45;
          s.meStam = s.stamMax * 0.6;
          s.guardGauge = 70;
          s.phase = "idle";
          s.phaseAt = now;
          s.idleSec = 0.7;
          setMsg(`立ち上がった。あと${3 - s.downsMe}回倒れたら倒し切り負け`);
        } else if (s.phase === "break" && phaseT > 10) {
          cornerPick("heal");
        }
        // down count calls
        if ((s.phase === "downCpu" || s.phase === "downMe") &&
          s.downCount < 3) {
          const c = Math.floor(phaseT) + 1;
          if (c > s.downCount && c <= 3) {
            s.downCount = c;
            tone(660, 0.12, 0.07, "square");
            s.popups.push({
              x: W / 2, y: 200, size: 60, text: `${c}`,
              color: "#fff8e1", life: 0,
            });
          }
        }
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawBoxing(ctx, s, now, dt, perf, light);
      if (now - lastHud > 150) {
        lastHud = now;
        setHud({
          round: s.round,
          time: Math.max(0, Math.ceil(s.roundLeft)),
          meHp: Math.max(0, Math.round(s.meHp)), meMax: s.meMax,
          cpuHp: Math.max(0, Math.round(s.cpuHp)), cpuMax: s.cpuMax,
          meStam: Math.round(s.meStam), stamMax: s.stamMax,
          cpuStam: Math.round(s.cpuStam),
          guard: Math.round(s.guardGauge),
          downsMe: s.downsMe, downsCpu: s.downsCpu,
          oppName: opp.name,
          shards: shardsNow(s.downsCpu >= 3),
          mood: BOX_MOOD_NAME[s.mood],
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") act("left");
      else if (e.key === "ArrowRight") act("right");
      else if (e.key === "ArrowDown") { e.preventDefault(); act("guardOn"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); act("charge"); }
      else if (e.key === "f" || e.key === "F") act("feint");
      else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        act("punch");
      }
    };
    const upKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") act("guardOff");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, fightKey]);

  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;
  const act = (a: "left" | "right" | "punch" | "guardOn" | "guardOff" | "feint" | "charge") =>
    sRef.current.act(a);
  const streakContinue = () => {
    const run = runRef.current;
    const nextTier = Math.min(8, (run.beaten[run.beaten.length - 1] ?? tier) + 1);
    startFight(nextTier, run.carryHp);
  };
  const streakCashOut = () => {
    const run = runRef.current;
    const totalShards = run.shards + boxingStreakShardBonus(run.wins);
    const totalScore = boxingStreakScore(run.scores, null);
    const highest = run.beaten.length > 0 ? Math.max(...run.beaten) : 0;
    setStreakChoice(null);
    props.onBoxingRun(totalShards, highest, run.champWin, run.fastestKo,
      { beatenTiers: run.beaten, streakWins: run.wins });
    props.onFinish(totalScore, Math.min(1, totalScore / 1500),
      `ボクシング 勝ち抜き挑戦 ${run.wins}連勝で切り上げ` +
      `（拳の星屑+${totalShards}個） ${totalScore}点`);
  };
  const bar = (v: number, max: number, color: string, w = "w-24") => (
    <span className={`inline-block h-3.5 ${w} overflow-hidden rounded-full align-middle ${perf ? "bg-[#cfd8dc]" : "bg-white/20"}`}>
      <span className="block h-full rounded-full transition-[width] duration-150"
        style={{ width: `${Math.max(0, Math.min(100, (v / max) * 100))}%`, background: color }} />
    </span>
  );

  if (screen === "select") {
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>星屑ボクシング</span>
          <span>拳の星屑 {props.boxingShards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
        </Hud>
        <p className={`mt-2 text-center font-black ${perf ? "text-[19px] text-[#102027]" : "text-[17px] text-white"}`}>
          相手を選ぼう。勝つと次の相手が開く。同じ相手は勝つたび体力9%・拳13%強くなり、フェイントや連打、反撃の読みも鋭くなる
          {props.boxingBestTier > 0 &&
            `（最高到達: ${BOXING_OPPONENTS[props.boxingBestTier - 1]?.name}撃破）`}
          {props.boxingBestKoSec > 0 &&
            ` 最速で倒し切った時間 ${props.boxingBestKoSec.toFixed(1)}秒`}
          {props.boxingStreakBest > 0 &&
            ` 勝ち抜き最高${props.boxingStreakBest}連勝`}
          {props.boxingShinBestTier > 0 &&
            ` 真剣勝負の最高撃破: ${BOXING_OPPONENTS[props.boxingShinBestTier - 1]?.name}`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {([
            ["single", "一騎打ち", "選んだ相手と1試合"],
            ["streak", "勝ち抜き挑戦", "参加費1回で連続対戦。勝つたび進むか切り上げるか選べる"],
            ["shin", "真剣勝負", "一度勝った相手限定。再戦学習を1段階多く積んで挑んでくる。拳の星屑1.5倍"],
          ] as const).map(([m, name, desc]) => (
            <button
              key={m}
              type="button"
              aria-label={`戦い方 ${name} を選ぶ`}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-2xl px-3 py-2 text-left font-black active:scale-[0.98] ${
                mode === m
                  ? "bg-[#c62828] text-white"
                  : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
              }`}
            >
              <span className="block text-[17px]">{name}</span>
              <span className="block text-[13px] font-bold opacity-85">{desc}</span>
            </button>
          ))}
        </div>
        <p className={`mt-2 text-center text-[14px] font-bold ${perf ? "text-[#102027]" : "text-white/85"}`}>
          {mode === "streak"
            ? "勝ち抜き挑戦は体力を引き継いで勝つたび3割回復し、連勝ボーナスの拳の星屑が付く。倒した相手は全員、再戦学習が1段階進む"
            : mode === "shin"
              ? tier > props.boxingBestTier
                ? "真剣勝負は一度勝った相手だけ。選んだ相手にはまだ勝っていないため、一騎打ちで始まる"
                : "真剣勝負は得点を割り引いて換算する代わりに、持ち帰る拳の星屑が1.5倍になる"
              : "得点は永続強化と道具の分だけ割り引いて換算する。強化は勝ちやすさと拳の星屑に効く"}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {BOXING_OPPONENTS.map((o) => {
            const locked = o.tier > unlockedTier;
            const beaten = o.tier <= props.boxingBestTier;
            return (
              <button
                key={o.tier}
                type="button"
                disabled={locked}
                aria-label={locked
                  ? `対戦相手 ${o.name} はまだ開いていない`
                  : `対戦相手 ${o.title} ${o.name} を選ぶ`}
                onClick={() => setTier(o.tier)}
                className={`rounded-2xl px-3 py-2 text-left font-black active:scale-[0.98] disabled:opacity-45 ${
                  tier === o.tier
                    ? "bg-[#f9a825] text-[#263238]"
                    : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                }`}
              >
                <span className="block text-[17px]">
                  {o.tier}. {o.title} {o.name}{beaten ? " ✓" : ""}
                  {(props.boxingTierWins[String(o.tier)] ?? 0) > 0 &&
                    `（再戦の段階${props.boxingTierWins[String(o.tier)]}・体力と拳9%ずつ＋読みも強化中）`}
                </span>
                <span className="block text-[13.5px] font-bold opacity-80">
                  {locked ? "前の相手に勝つと開く"
                    : `${o.trait}／得意技 ${o.move}／読みの癖: ${o.readStyle}／${o.venue}`}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10 text-white"}`}>
          <p className="font-black text-[17px]">
            拳の星屑で永続強化（消えない） 残り{props.boxingShards}個
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {BOXING_UPGRADES.map((def) => {
              const lv = up[def.id] ?? 0;
              const cost = boxingUpgradeCost(def, lv);
              const afford = props.boxingShards >= cost;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!afford}
                  aria-label={`${def.name}を拳の星屑${cost}個で強化する`}
                  onClick={() => props.onBuyBoxingUpgrade(def.id)}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left font-black active:scale-[0.98] disabled:opacity-45 ${
                    perf ? "bg-white text-[#102027]" : "bg-black/25 text-white"
                  }`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px] text-white"
                    style={{ background: def.color }}
                  >{def.mark}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px]">{def.name} 段階{lv}</span>
                    <span className="block text-[13px] font-bold opacity-80">
                      {boxingUpgradeText(def.id, lv)} → {boxingUpgradeText(def.id, lv + 1)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f9a825] px-2 py-1 text-[14px] text-[#263238]">
                    {cost}個
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13.5px] font-bold opacity-80">
            拳の星屑は試合で持ち帰る。勝つと{5 + 3 * tier}個以上、ダウンを奪うたび+2個。放置では1個も入らない
          </p>
        </div>
        <button
          type="button"
          aria-label="星屑ボクシングを始める"
          onClick={startRun}
          className="mt-3 w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[22px] font-black text-white active:scale-[0.98]"
        >
          {mode === "streak"
            ? `${selOpp.title} ${selOpp.name} から勝ち抜き挑戦（8人目まで）`
            : mode === "shin" && tier <= props.boxingBestTier
              ? `${selOpp.title} ${selOpp.name} と真剣勝負（3ラウンド）`
              : `${selOpp.title} ${selOpp.name} と戦う（3ラウンド）`}
        </button>
        <Msg perf={perf}>
          光った拳の反対側へよけて反撃。相手は攻撃と防御の癖を覚えるので、同じ反撃を続けると受け止められ、反撃・二発目・溜め拳・フェイントへ散らすと通るが隙も増える。ガードばかりだと重い一撃で崩される。息が上がった隙にカウンターを決めるか、怒りの突進を完璧な回避か溜め拳で受け止めると大きく崩れる決壊が起き、慎重な構えは溜め拳か完璧な回避からの反撃で崩せる
        </Msg>
      </div>
    );
  }

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>第{hud.round}ラウンド 残り{hud.time}秒</span>
        <span>あなた {bar(hud.meHp, hud.meMax, "#69f0ae")} {hud.meHp}
          {hud.downsMe > 0 && ` ダウン${hud.downsMe}`}</span>
        <span>{hud.oppName} {bar(hud.cpuHp, hud.cpuMax, "#ef5350")} {hud.cpuHp}
          {hud.downsCpu > 0 && ` ダウン${hud.downsCpu}`}</span>
        <span>持ち帰り予定 拳の星屑{hud.shards}個</span>
        <span>相手は{hud.mood}</span>
        {runRef.current.mode === "streak" && (
          <span>勝ち抜き挑戦 {runRef.current.wins}連勝中</span>)}
        {runRef.current.mode === "shin" && <span>真剣勝負</span>}
        <button
          type="button"
          aria-label={musicOff ? "音楽を出す" : "音楽を消す"}
          className={`rounded-full px-3 py-1 font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
          onClick={() => {
            setMusicOff(!musicOff);
            musicOffRef.current = !musicOff;
          }}
        >音楽 {musicOff ? "消" : "出"}</button>
      </Hud>
      <div className={`mt-1 flex flex-wrap gap-x-4 gap-y-0.5 rounded-2xl px-4 py-1.5 font-black tabular-nums ${
        perf ? "bg-[#eceff1] text-[16px] text-[#102027]" : "bg-white/8 text-[15px] text-white"
      }`} role="status">
        <span>スタミナ {bar(hud.meStam, hud.stamMax, "#ffd54f", "w-20")} {hud.meStam}</span>
        <span>ガード {bar(hud.guard, 100, "#64b5f6", "w-16")} {hud.guard}</span>
        <span>相手の息 {bar(hud.cpuStam, 100, "#ba68c8", "w-16")} {hud.cpuStam}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ボクシングの画面。光った拳の反対側へよけて反撃する。相手は癖を覚えるので、反撃・二発目・溜め拳・フェイントを散らす"
      />
      {streakChoice ? (
        <div className="mt-2">
          <p className={`text-center font-black ${perf ? "text-[19px] text-[#102027]" : "text-[17px] text-white"}`}>
            {streakChoice.wins}連勝中。切り上げると拳の星屑{streakChoice.shards}個を持ち帰る。
            進むと体力{streakChoice.hp}/{streakChoice.hpMax}から3割回復して
            {streakChoice.nextName} と戦う。負けると連勝ボーナスは残るが精算は下がる
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" aria-label="次の相手へ進む"
              className="rounded-2xl bg-[#c62828] px-4 py-3.5 text-[20px] font-black text-white active:scale-[0.98]"
              onClick={streakContinue}>
              次の相手へ進む
            </button>
            <button type="button" aria-label="持ち点を精算して切り上げる"
              className={btnCls(perf)}
              onClick={streakCashOut}>
              持ち点を精算して切り上げる
            </button>
          </div>
        </div>
      ) : corner ? (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button type="button" aria-label="セコンドの指示 体力を回復する"
            className={btnCls(perf)}
            onClick={() => sRef.current.cornerPick("heal")}>手当て 体力+18</button>
          <button type="button" aria-label="セコンドの指示 拳を重くする"
            className={btnCls(perf)}
            onClick={() => sRef.current.cornerPick("fist")}>拳+15%</button>
          <button type="button" aria-label="セコンドの指示 スタミナを回復する"
            className={btnCls(perf)}
            onClick={() => sRef.current.cornerPick("lung")}>深呼吸 スタミナ全回復</button>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button type="button" aria-label="左へよける" className={btnCls(perf)}
            onPointerDown={() => act("left")}>◀ 左へ</button>
          <button type="button" aria-label="ガードする（長押し）" className={btnCls(perf)}
            onPointerDown={() => act("guardOn")}
            onPointerUp={() => act("guardOff")}
            onPointerLeave={() => act("guardOff")}
            onPointerCancel={() => act("guardOff")}>ガード</button>
          <button type="button" aria-label="右へよける" className={btnCls(perf)}
            onPointerDown={() => act("right")}>右へ ▶</button>
          <button type="button" aria-label="フェイントで相手を釣る。繰り返すと読まれる" className={btnCls(perf)}
            onPointerDown={() => act("feint")}>フェイント</button>
          <button type="button" aria-label="パンチする"
            className={`rounded-2xl bg-[#c62828] px-3 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[24px]" : "text-[22px]"}`}
            onPointerDown={() => act("punch")}>パンチ！</button>
          <button type="button" aria-label="拳を溜める。次のパンチが重くなるが、もらうと痛い" className={btnCls(perf)}
            onPointerDown={() => act("charge")}>溜め拳</button>
        </div>
      )}
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// Canvas drawing for the boxing match: each opponent has
// a home ring (venue backdrop), a stance, a body pattern
// and a signature telegraph, so the eight read apart
// before their name cards do. Hits land with an impact
// ring, guarding raises a visible arc, dodging leaves
// glove afterimages, and a downed fighter gets circling
// stars. 軽量 thins the backdrop and patterns;
// パフォーマンス is flat shapes and big text on white,
// keeping only size and accessory silhouettes.
function drawBoxing(
  ctx: CanvasRenderingContext2D,
  s: {
    phase: string; side: number; cpuHp: number; cpuMax: number;
    guarding: boolean; shake: number; flashRed: number; excite: number;
    punchAnimAt: number; dodgeAnimAt: number; dodgeAnimSide: number;
    hitAt: number; guardAt: number; downAt: number; feintAt: number;
    opp: BoxingOpponentDef; parts: Particle[]; popups: Popup[];
    round: number;
  },
  now: number, dt: number, perf: boolean, light: boolean,
) {
  const opp = s.opp;
  const tier = opp.tier;
  ctx.save();
  if (s.shake > 0 && !perf) {
    ctx.translate((Math.random() - 0.5) * s.shake,
      (Math.random() - 0.5) * s.shake);
    s.shake *= 0.85;
    if (s.shake < 0.4) s.shake = 0;
  }
  const lean = now - s.dodgeAnimAt < 260
    ? s.dodgeAnimSide * 26 * (1 - (now - s.dodgeAnimAt) / 260) : 0;
  ctx.translate(lean, 0);
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-40, 0, W + 80, H);
  } else {
    const g = ctx.createRadialGradient(W / 2, 150, 60, W / 2, 210, 540);
    g.addColorStop(0, "#37474f");
    g.addColorStop(0.6, "#14213d");
    g.addColorStop(1, "#060d1a");
    ctx.fillStyle = g;
    ctx.fillRect(-40, 0, W + 80, H);
    ctx.fillStyle = "rgba(255,248,225,0.10)";
    ctx.beginPath();
    ctx.moveTo(W / 2 - 60, 0);
    ctx.lineTo(W / 2 + 60, 0);
    ctx.lineTo(W / 2 + 270, H);
    ctx.lineTo(W / 2 - 270, H);
    ctx.closePath();
    ctx.fill();
    // venue backdrop: one home ring per opponent
    ctx.save();
    ctx.globalAlpha = light ? 0.5 : 0.85;
    if (tier === 1) {
      // 星屑横丁: paper lanterns over a board fence
      ctx.fillStyle = "rgba(93,64,55,0.55)";
      for (let i = 0; i < 12; i++) ctx.fillRect(20 + i * 58, 96, 46, 120);
      for (let i = 0; i < 7; i++) {
        const x = 70 + i * 96;
        ctx.strokeStyle = "rgba(255,248,225,0.5)";
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 34); ctx.stroke();
        ctx.fillStyle = i % 2 ? "#ef9a9a" : "#ffe082";
        ctx.beginPath(); ctx.ellipse(x, 52, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(38,50,56,0.8)";
        ctx.font = "900 15px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("★", x, 58);
      }
    } else if (tier === 2) {
      // 夕焼け埠頭: low sun, sea lines, a boat silhouette
      ctx.fillStyle = "rgba(255,138,101,0.75)";
      ctx.beginPath(); ctx.arc(600, 92, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(128,222,234,0.55)"; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(30, 150 + i * 16);
        ctx.lineTo(210, 150 + i * 16);
        ctx.moveTo(510, 150 + i * 16);
        ctx.lineTo(690, 150 + i * 16);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(38,50,56,0.8)";
      ctx.beginPath();
      ctx.moveTo(84, 138); ctx.lineTo(176, 138); ctx.lineTo(158, 156);
      ctx.lineTo(100, 156); ctx.closePath(); ctx.fill();
      ctx.fillRect(126, 84, 5, 54);
      ctx.beginPath();
      ctx.moveTo(131, 88); ctx.lineTo(164, 132); ctx.lineTo(131, 132);
      ctx.closePath(); ctx.fillStyle = "rgba(255,248,225,0.8)"; ctx.fill();
    } else if (tier === 3) {
      // 石切り場: cut stone blocks and a crane arm
      ctx.fillStyle = "rgba(120,144,156,0.5)";
      for (const [x, y, w, h] of [
        [36, 150, 110, 66], [60, 96, 84, 54], [574, 150, 110, 66],
        [590, 96, 84, 54], [150, 176, 70, 40], [500, 176, 70, 40],
      ] as const) ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(255,213,79,0.65)"; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(640, 216); ctx.lineTo(640, 40); ctx.lineTo(470, 40);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(500, 40); ctx.lineTo(500, 92); ctx.stroke();
      ctx.fillStyle = "rgba(144,164,174,0.8)";
      ctx.fillRect(472, 92, 56, 36);
    } else if (tier === 4) {
      // 城門前: gate towers and banners
      ctx.fillStyle = "rgba(84,110,122,0.6)";
      ctx.fillRect(52, 70, 84, 146); ctx.fillRect(584, 70, 84, 146);
      ctx.beginPath();
      ctx.moveTo(40, 72); ctx.lineTo(94, 34); ctx.lineTo(148, 72);
      ctx.moveTo(572, 72); ctx.lineTo(626, 34); ctx.lineTo(680, 72);
      ctx.closePath(); ctx.fill();
      for (const x of [94, 626]) {
        ctx.fillStyle = "rgba(198,40,40,0.85)";
        ctx.fillRect(x - 13, 92, 26, 84);
        ctx.fillStyle = "#fff8e1";
        ctx.font = "900 17px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("盾", x, 124);
      }
    } else if (tier === 5) {
      // 霧の橋: railing posts and drifting fog bands
      ctx.strokeStyle = "rgba(176,190,197,0.6)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(20, 168); ctx.lineTo(700, 168); ctx.stroke();
      ctx.lineWidth = 4;
      for (let i = 0; i < 11; i++) {
        ctx.beginPath();
        ctx.moveTo(36 + i * 66, 168); ctx.lineTo(36 + i * 66, 216);
        ctx.stroke();
      }
      if (!light) {
        ctx.fillStyle = "rgba(224,242,241,0.16)";
        for (let i = 0; i < 4; i++) {
          const fx = ((now * 0.012 * (i + 1) + i * 220) % 860) - 70;
          ctx.beginPath();
          ctx.ellipse(fx, 70 + i * 42, 150, 17, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (tier === 6) {
      // 祭り広場: bunting and festival lanterns
      const cols = ["#ef5350", "#ffd54f", "#42a5f5", "#66bb6a", "#ab47bc"];
      for (let i = 0; i < 16; i++) {
        const x = 24 + i * 44;
        const y = 26 + Math.sin(i / 15 * Math.PI) * 26;
        ctx.fillStyle = cols[i % 5] as string;
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x + 34, y + 4); ctx.lineTo(x + 17, y + 36);
        ctx.closePath(); ctx.fill();
      }
      for (const x of [86, 634]) {
        ctx.fillStyle = "#ef9a9a";
        ctx.beginPath(); ctx.ellipse(x, 128, 24, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(38,50,56,0.85)";
        ctx.font = "900 19px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("祭", x, 136);
      }
    } else if (tier === 7) {
      // 星冠城の大広間: pillars and a chandelier
      ctx.fillStyle = "rgba(69,39,160,0.55)";
      for (const x of [66, 150, 570, 654]) {
        ctx.fillRect(x - 17, 60, 34, 156);
        ctx.fillRect(x - 24, 48, 48, 14);
        ctx.fillRect(x - 24, 212, 48, 12);
      }
      ctx.strokeStyle = "rgba(255,213,79,0.8)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, 34); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, 58, 46, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.fillStyle = "#ffe082";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(W / 2 + i * 24, 62 - Math.abs(i) * -4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 星の終わりの天空: ringed star over a sea of cloud
      ctx.fillStyle = "rgba(255,248,225,0.9)";
      for (let i = 0; i < (light ? 14 : 34); i++) {
        const x = (i * 197 + 53) % W;
        const y = (i * 61 + 17) % 150;
        ctx.globalAlpha = 0.35 + (i % 4) * 0.16;
        ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 2.6 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = light ? 0.5 : 0.9;
      ctx.fillStyle = "#e3c565";
      ctx.beginPath(); ctx.arc(606, 74, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(227,197,101,0.85)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(606, 78, 58, 15, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(224,242,241,0.20)";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(90 + i * 140, 206 + (i % 2) * 12, 96, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // crowd: rows of heads that bounce when excited
    if (!light) {
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 36; i++) {
          const x = 14 + i * 20 + (row % 2) * 9;
          const bounce = Math.abs(Math.sin(
            now / (s.excite > 0.25 ? 90 : 420) + i * 1.7 + row)) *
            (3 + s.excite * 9);
          ctx.fillStyle = ["#f4ecd8", "#90caf9", "#ffe082", "#ef9a9a"][
            (i + row * 7) % 4] as string;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(x, 16 + row * 17 - bounce, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  // ring floor + ropes + posts; the apron names the venue
  ctx.fillStyle = perf ? "#eceff1" : "#455a64";
  ctx.fillRect(40, H - 92, W - 80, 62);
  if (!perf) {
    ctx.fillStyle = "rgba(255,213,79,0.16)";
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 61, 150, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.5;
    ctx.fillText("★", W / 2, H - 50);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = opp.accent;
    ctx.font = "900 17px sans-serif";
    ctx.fillText(opp.venue, W / 2, H - 38);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = perf ? "#102027" : "#eceff1";
  ctx.lineWidth = 3;
  ctx.strokeRect(40, H - 92, W - 80, 62);
  for (const [ry, col] of [
    [H - 210, "rgba(239,83,80,0.8)"],
    [H - 168, "rgba(255,248,225,0.8)"],
    [H - 126, "rgba(66,165,245,0.8)"],
  ] as const) {
    ctx.strokeStyle = perf ? "#b0bec5" : col;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(34, ry);
    // ropes sag a little between the posts
    ctx.quadraticCurveTo(W / 2, ry + 7, W - 34, ry);
    ctx.stroke();
  }
  for (const rx of [34, W - 34]) {
    ctx.fillStyle = perf ? "#102027" : opp.body;
    ctx.fillRect(rx - 9, H - 232, 18, 202);
    if (!perf) {
      ctx.fillStyle = opp.accent;
      ctx.beginPath();
      ctx.arc(rx, H - 238, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // opponent fox, centre stage. Stance per opponent:
  // bounce tempo and height, lean, guard height.
  const cx = W / 2;
  const stance = [
    { tempo: 180, amp: 5, lean: 0, guardY: 30, spread: 86 },
    { tempo: 110, amp: 8, lean: 0.05, guardY: 12, spread: 78 },
    { tempo: 300, amp: 2, lean: -0.04, guardY: 52, spread: 98 },
    { tempo: 260, amp: 2, lean: 0, guardY: 34, spread: 62 },
    { tempo: 150, amp: 5, lean: 0.09, guardY: 22, spread: 84 },
    { tempo: 95, amp: 7, lean: 0.06, guardY: 26, spread: 90 },
    { tempo: 200, amp: 4, lean: 0, guardY: 20, spread: 82 },
    { tempo: 420, amp: 1.5, lean: 0, guardY: 24, spread: 80 },
  ][tier - 1] as { tempo: number; amp: number; lean: number; guardY: number; spread: number };
  const bounce = perf ? 0 : Math.sin(now / stance.tempo) * stance.amp;
  const stagger = s.phase === "open" ? Math.sin(now / 60) * 4 : 0;
  const sway = tier === 5 && !perf ? Math.sin(now / 340) * 13 : 0;
  const downed = s.phase === "downCpu";
  const cy = 196 + bounce + (downed ? 74 : 0);
  if (!perf) stageShadow(ctx, cx + stagger + sway, H - 58, 92 * opp.size, perf);
  ctx.save();
  ctx.translate(cx + stagger + sway, cy);
  ctx.scale(opp.size, opp.size);
  if (s.cpuHp <= 0 || downed) ctx.rotate(0.55);
  else if (!perf) ctx.rotate(stance.lean + Math.sin(now / stance.tempo) * 0.02);
  // tail, wagging with the bounce
  if (!perf) {
    const wag = Math.sin(now / stance.tempo) * 10;
    ctx.fillStyle = "#e65100";
    ctx.beginPath();
    ctx.ellipse(64 + wag, 118, 20, 44, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3e0";
    ctx.beginPath();
    ctx.ellipse(84 + wag, 140, 13, 24, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // body with a pattern per opponent
  ctx.fillStyle = perf ? "#102027" : opp.body;
  ctx.beginPath();
  ctx.ellipse(0, 78, 58, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!perf && !light) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 78, 58, 74, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = opp.accent;
    ctx.globalAlpha = 0.4;
    if (tier === 2 || tier === 6) {
      for (let i = 0; i < 5; i++) ctx.fillRect(-60, 26 + i * 26, 120, 9);
    } else if (tier === 3 || tier === 7) {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.arc(-36 + j * 36, 40 + i * 30, 7, 0, Math.PI * 2);
          ctx.fill();
        }
    } else if (tier === 5 || tier === 8) {
      ctx.strokeStyle = opp.accent; ctx.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        for (let x = -60; x <= 60; x += 10)
          ctx.lineTo(x, 40 + i * 28 + Math.sin(x / 14) * 6);
        ctx.stroke();
      }
    } else if (tier === 4) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-56, 52 + i * 28);
        ctx.lineTo(0, 32 + i * 28);
        ctx.lineTo(56, 52 + i * 28);
        ctx.lineWidth = 8; ctx.strokeStyle = opp.accent; ctx.stroke();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = perf ? "#102027" : "#f4a259";
  ctx.beginPath();
  ctx.ellipse(0, 96, 34, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  // head + ears
  ctx.beginPath();
  ctx.arc(0, -26, 46, 0, Math.PI * 2);
  ctx.fillStyle = perf ? "#102027" : "#f4a259";
  ctx.fill();
  ctx.fillStyle = perf ? "#102027" : "#e65100";
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 36, -52);
    ctx.lineTo(sgn * 52, -96);
    ctx.lineTo(sgn * 12, -66);
    ctx.closePath();
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#ffccbc";
      ctx.beginPath();
      ctx.moveTo(sgn * 34, -58);
      ctx.lineTo(sgn * 44, -84);
      ctx.lineTo(sgn * 20, -66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e65100";
    }
  }
  // accessory: each opponent reads at a glance. Perf keeps
  // the silhouette in flat ink.
  {
    ctx.fillStyle = perf ? "#37474f" : opp.accent;
    const flutter = perf || light ? 0 : Math.sin(now / 130) * 5;
    if (opp.accessory === "headband" || opp.accessory === "mask") {
      ctx.fillRect(-46, -58, 92, 15);
      ctx.beginPath();
      ctx.moveTo(42, -52);
      ctx.lineTo(56 + flutter, -14);
      ctx.lineTo(42, -18);
      ctx.closePath(); ctx.fill();
      if (opp.accessory === "mask" && !perf) {
        ctx.fillRect(-40, -16, 80, 20);
        ctx.fillStyle = opp.accent;
        ctx.font = "900 15px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("霧", 0, 0);
      }
    } else if (opp.accessory === "ribbon") {
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sgn * 22, -78, 20, 11, sgn * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, -78, 8, 0, Math.PI * 2); ctx.fill();
    } else if (opp.accessory === "belt") {
      ctx.fillRect(-52, 108, 104, 20);
      ctx.fillStyle = perf ? "#eceff1" : "#ffd54f";
      ctx.fillRect(-18, 104, 36, 28);
      if (!perf) {
        ctx.fillStyle = "#8d6e00";
        ctx.font = "900 19px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("★", 0, 126);
      }
    } else if (opp.accessory === "shield") {
      ctx.strokeStyle = perf ? "#37474f" : opp.accent;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 60, 82, 0.25, Math.PI - 0.25);
      ctx.stroke();
      if (!perf) {
        ctx.fillStyle = opp.accent;
        ctx.font = "900 22px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("盾", 0, 148);
      }
    } else if (opp.accessory === "scarf") {
      ctx.fillRect(-40, 8, 80, 16);
      ctx.beginPath();
      ctx.moveTo(26, 22);
      ctx.lineTo(46 + flutter, 74);
      ctx.lineTo(28, 76);
      ctx.closePath(); ctx.fill();
    } else if (opp.accessory === "crown" || opp.accessory === "starcrown") {
      ctx.beginPath();
      ctx.moveTo(-34, -64);
      ctx.lineTo(-34, -96);
      ctx.lineTo(-14, -76);
      ctx.lineTo(0, -104);
      ctx.lineTo(14, -76);
      ctx.lineTo(34, -96);
      ctx.lineTo(34, -64);
      ctx.closePath();
      ctx.fill();
      if (!perf) {
        ctx.fillStyle = opp.accessory === "starcrown" ? "#fff8e1" : "#ef5350";
        ctx.font = "900 24px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", 0, -72);
      }
    }
  }
  // muzzle, eyes, brows, mouth; dizzy when open or down,
  // sweating when hurt
  ctx.fillStyle = perf ? "#ffffff" : "#fff3e0";
  ctx.beginPath();
  ctx.ellipse(0, -8, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const dizzy = s.phase === "open" || downed;
  ctx.fillStyle = perf ? "#ffffff" : "#263238";
  ctx.font = "900 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(dizzy ? "× ×" : tier >= 7 ? "◆ ◆" : "• •", 0, -30);
  if (!perf && !dizzy) {
    ctx.strokeStyle = "#263238"; ctx.lineWidth = 4;
    const browY = tier === 3 || tier >= 7 ? -44 : -46;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 24, browY - (tier === 2 || tier === 6 ? 4 : 0));
      ctx.lineTo(sgn * 6, browY + (tier === 1 ? -2 : 5));
      ctx.stroke();
    }
    ctx.beginPath();
    if (tier === 3 || tier === 6) ctx.arc(0, 2, 8, 0.15, Math.PI - 0.15);
    else if (tier >= 7) { ctx.moveTo(-9, 4); ctx.lineTo(9, 4); }
    else ctx.arc(0, -4, 9, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  if (!perf && s.cpuHp > 0 && s.cpuHp < s.cpuMax * 0.4 && !light) {
    ctx.fillStyle = "rgba(128,222,234,0.9)";
    for (let i = 0; i < 3; i++) {
      const dy = ((now / 6 + i * 37) % 46);
      ctx.beginPath();
      ctx.ellipse(-52 + i * 52, -52 + dy, 4, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // circling stars while dizzy or down
  if (!perf && dizzy) {
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 24px sans-serif";
    for (let i = 0; i < 3; i++) {
      const a = now / 300 + i * (Math.PI * 2 / 3);
      ctx.fillText("★", Math.cos(a) * 52, -84 + Math.sin(a) * 13);
    }
  }
  // gloves, with a signature telegraph per opponent
  for (const sgn of [-1, 1]) {
    let gx = sgn * stance.spread;
    let gy = stance.guardY + (perf ? 0 : Math.sin(now / stance.tempo + sgn) * 4);
    let gr = tier === 3 ? 40 : 34;
    if (s.phase === "telegraph" && s.side === sgn) {
      gx = sgn * (stance.spread + 26); gy = stance.guardY - 24; gr += 4;
    }
    if (s.phase === "punch" && s.side === sgn) {
      gx = sgn * 40; gy = 118; gr = 62;
    }
    if (s.phase === "open" || downed) {
      gx = sgn * 96; gy = 84;
    }
    const glow = s.phase === "telegraph" && s.side === sgn;
    if (glow && !perf) {
      ctx.fillStyle = `rgba(255,213,79,${0.45 + Math.sin(now / 60) * 0.25})`;
      ctx.beginPath();
      ctx.arc(gx, gy, gr + 18, 0, Math.PI * 2);
      ctx.fill();
      if (!light) {
        if (tier === 2 || tier === 6) {
          // speed lines behind the fast glove
          ctx.strokeStyle = "rgba(255,248,225,0.75)"; ctx.lineWidth = 4;
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(gx + sgn * (gr + 8), gy + i * 17);
            ctx.lineTo(gx + sgn * (gr + 52), gy + i * 17);
            ctx.stroke();
          }
        } else if (tier === 3) {
          // heavy windup: a ring closing on the glove
          ctx.strokeStyle = "rgba(255,138,101,0.9)"; ctx.lineWidth = 6;
          const rr = gr + 26 - (Math.sin(now / 90) * 0.5 + 0.5) * 14;
          ctx.beginPath(); ctx.arc(gx, gy, rr, 0, Math.PI * 2); ctx.stroke();
        } else if (tier === 4) {
          ctx.strokeStyle = "rgba(128,222,234,0.9)"; ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 60, 92, 0.25, Math.PI - 0.25);
          ctx.stroke();
        } else if (tier >= 7) {
          ctx.fillStyle = "#ffe082";
          ctx.font = "900 22px sans-serif";
          for (let i = 0; i < 4; i++) {
            const a = now / 220 + i * (Math.PI / 2);
            ctx.fillText("★", gx + Math.cos(a) * (gr + 16),
              gy + Math.sin(a) * (gr + 16) + 7);
          }
        }
      }
    }
    // feint afterimage: the glove that was lit a moment ago
    if (!perf && !light && tier === 5 && now - s.feintAt < 320 &&
      s.phase === "telegraph" && s.side !== sgn) {
      ctx.globalAlpha = 0.35 * (1 - (now - s.feintAt) / 320);
      ctx.fillStyle = opp.glove;
      ctx.beginPath();
      ctx.arc(sgn * (stance.spread + 26), stance.guardY - 24, gr + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    if (perf) ctx.fillStyle = glow ? "#e65100" : "#102027";
    else {
      const rg = ctx.createRadialGradient(
        gx - gr * 0.35, gy - gr * 0.4, gr * 0.2, gx, gy, gr);
      rg.addColorStop(0, "#ffffff");
      rg.addColorStop(0.35, opp.glove);
      rg.addColorStop(1, "#263238");
      ctx.fillStyle = rg;
    }
    ctx.fill();
    if (!perf) {
      ctx.strokeStyle = "rgba(38,50,56,0.55)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy + gr * 0.55, gr * 0.62, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = perf ? "#ffffff" : "#fff8e1";
    ctx.font = `900 ${Math.round(gr * 0.8)}px sans-serif`;
    ctx.fillText("★", gx, gy + gr * 0.3);
  }
  ctx.restore();
  // impact ring where the last counter landed
  if (!perf && now - s.hitAt < 300)
    stageHitRing(ctx, W / 2, 150, (now - s.hitAt) / 300, "#ffd54f", perf);
  // player's gloves at the bottom of the frame
  const punchT = now - s.punchAnimAt;
  const dodgeT = now - s.dodgeAnimAt;
  if (!perf && !light && dodgeT < 260) {
    ctx.globalAlpha = 0.3 * (1 - dodgeT / 260);
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      ctx.arc(W / 2 + sgn * 190 - lean * 1.6, H - 26, 44, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (s.guarding && !perf) {
    // guard arc in front of the gloves, flashing on absorb
    const flash = now - s.guardAt < 220 ? 0.95 : 0.55;
    ctx.strokeStyle = `rgba(100,181,246,${flash})`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(W / 2, H - 40, 118, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.strokeStyle = `rgba(187,222,251,${flash * 0.7})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, H - 40, 104, Math.PI * 1.14, Math.PI * 1.86);
    ctx.stroke();
  }
  for (const sgn of [-1, 1]) {
    let gx = W / 2 + sgn * 190;
    let gy = H - 26;
    let gr = 44;
    if (s.guarding) {
      gx = W / 2 + sgn * 52;
      gy = H - 92;
      gr = 50;
    } else if (punchT < 240 && sgn === 1) {
      const k = Math.sin((punchT / 240) * Math.PI);
      gx = W / 2 + 40 - k * 30;
      gy = H - 60 - k * 150;
      gr = 44 + k * 34;
      if (!perf && !light) {
        ctx.strokeStyle = "rgba(255,248,225,0.7)"; ctx.lineWidth = 5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(gx + i * 26, gy + gr + 6);
          ctx.lineTo(gx + i * 26, gy + gr + 46);
          ctx.stroke();
        }
      }
    }
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    if (perf) ctx.fillStyle = "#102027";
    else {
      const rg = ctx.createRadialGradient(
        gx - gr * 0.35, gy - gr * 0.4, gr * 0.2, gx, gy, gr);
      rg.addColorStop(0, "#ffcdd2");
      rg.addColorStop(0.4, "#e53935");
      rg.addColorStop(1, "#8e0000");
      ctx.fillStyle = rg;
    }
    ctx.fill();
    ctx.fillStyle = "#fff8e1";
    ctx.font = `900 ${Math.round(gr * 0.75)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("★", gx, gy + gr * 0.28);
  }
  if (s.flashRed > 0 && !perf) {
    ctx.fillStyle = `rgba(198,40,40,${s.flashRed * 0.28})`;
    ctx.fillRect(-40, 0, W + 80, H);
    s.flashRed = Math.max(0, s.flashRed - dt * 2.4);
  }
  drawFx(ctx, s.parts, s.popups, dt, perf);
  stageFinish(ctx, W, H, perf, light, "#ef5350", now);
  ctx.restore();
}

// ---------- 星屑ビリヤード ----------

interface Ball {
  x: number; y: number; vx: number; vy: number;
  color: string; num: number; alive: boolean;
}

export function BilliardsGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ shots: 10, pocketed: 0, score: 0 });
  const [msg, setMsg] = useState("台をドラッグして狙いと強さを決め、離して撞こう");
  const doneRef = useRef(false);
  const sRef = useRef({
    balls: [] as Ball[], shots: 10, pocketed: 0, score: 0,
    aiming: false, aimX: 0, aimY: 0, moving: false,
    parts: [] as Particle[], popups: [] as Popup[],
  });
  const table = { x: 46, y: 40, w: W - 92, h: H - 80 };
  const pocketR = 22 + Math.min(14, power * 1.5);

  useEffect(() => {
    const s = sRef.current;
    const colors = ["#fdd835", "#1e88e5", "#e53935", "#8e24aa", "#fb8c00", "#43a047"];
    s.balls = [{
      x: table.x + 150, y: H / 2, vx: 0, vy: 0,
      color: "#ffffff", num: 0, alive: true,
    }];
    const rackX = table.x + table.w - 190;
    let idx = 0;
    for (let col = 0; col < 3; col++)
      for (let rowI = 0; rowI <= col; rowI++) {
        s.balls.push({
          x: rackX + col * 34,
          y: H / 2 + (rowI - col / 2) * 36,
          vx: 0, vy: 0,
          color: colors[idx] as string, num: idx + 1, alive: true,
        });
        idx += 1;
      }
    const pockets = [
      [table.x, table.y], [W / 2, table.y - 4], [table.x + table.w, table.y],
      [table.x, table.y + table.h], [W / 2, table.y + table.h + 4],
      [table.x + table.w, table.y + table.h],
    ] as const;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const score = Math.max(0, s.score);
      onFinish(score, Math.min(1, score / 1500),
        `${note} ${s.pocketed}個落とした ${score}点`);
    };
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const sub = 3;
      const sdt = dt / sub;
      let anyMoving = false;
      for (let k = 0; k < sub; k++) {
        for (const b of s.balls) {
          if (!b.alive) continue;
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;
          b.vx *= 1 - 0.55 * sdt;
          b.vy *= 1 - 0.55 * sdt;
          if (Math.hypot(b.vx, b.vy) < 7) { b.vx = 0; b.vy = 0; }
          else anyMoving = true;
          const r = 16;
          if (b.x < table.x + r) { b.x = table.x + r; b.vx = Math.abs(b.vx) * 0.92; }
          if (b.x > table.x + table.w - r) { b.x = table.x + table.w - r; b.vx = -Math.abs(b.vx) * 0.92; }
          if (b.y < table.y + r) { b.y = table.y + r; b.vy = Math.abs(b.vy) * 0.92; }
          if (b.y > table.y + table.h - r) { b.y = table.y + table.h - r; b.vy = -Math.abs(b.vy) * 0.92; }
          for (const [px2, py2] of pockets) {
            if (Math.hypot(b.x - px2, b.y - py2) < pocketR) {
              if (b.num === 0) {
                s.score = Math.max(0, s.score - 80);
                s.popups.push({
                  x: W / 2, y: 90, size: 40,
                  text: "白玉が落ちた… -80点", color: "#ef9a9a", life: 0,
                });
                b.x = table.x + 150;
                b.y = H / 2;
                b.vx = 0;
                b.vy = 0;
                setMsg("白玉を落としてしまった。-80点");
              } else {
                b.alive = false;
                s.pocketed += 1;
                s.score += 160;
                if (!light) burst(s.parts, px2, py2, b.color, 30, 280);
                s.popups.push({
                  x: px2, y: py2 + 44, size: 38,
                  text: "+160", color: "#ffd54f", life: 0,
                });
                setMsg(`${b.num}番を落とした！ +160点`);
              }
              break;
            }
          }
        }
        // ball-ball collisions, equal mass elastic
        for (let i = 0; i < s.balls.length; i++)
          for (let j = i + 1; j < s.balls.length; j++) {
            const a = s.balls[i] as Ball;
            const b = s.balls[j] as Ball;
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            if (d >= 32 || d === 0) continue;
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (32 - d) / 2;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (rel > 0) {
              a.vx -= rel * nx;
              a.vy -= rel * ny;
              b.vx += rel * nx;
              b.vy += rel * ny;
              if (!light && rel > 180)
                burst(s.parts, (a.x + b.x) / 2, (a.y + b.y) / 2, "#fff8e1", 5, 130);
            }
          }
      }
      if (s.moving && !anyMoving) {
        s.moving = false;
        if (s.pocketed >= 6) {
          s.score += 400 + s.shots * 30;
          setMsg(`全部落とした！ボーナス込み ${s.score}点`);
          window.setTimeout(() => finish("ビリヤード全落とし"), 900);
        } else if (s.shots <= 0) {
          window.setTimeout(() => finish("ビリヤード"), 600);
        } else {
          setMsg(`残り${s.shots}ショット。ドラッグで狙おう`);
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        if (perf) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#eceff1";
          ctx.fillRect(table.x - 18, table.y - 18, table.w + 36, table.h + 36);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(table.x, table.y, table.w, table.h);
          ctx.strokeStyle = "#102027";
          ctx.lineWidth = 4;
          ctx.strokeRect(table.x, table.y, table.w, table.h);
        } else {
          const wood = ctx.createLinearGradient(0, 0, W, H);
          wood.addColorStop(0, "#6d4c41");
          wood.addColorStop(0.5, "#4e342e");
          wood.addColorStop(1, "#6d4c41");
          ctx.fillStyle = wood;
          ctx.fillRect(0, 0, W, H);
          const felt = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 480);
          felt.addColorStop(0, "#2e9e5b");
          felt.addColorStop(1, "#14532d");
          ctx.fillStyle = felt;
          ctx.fillRect(table.x, table.y, table.w, table.h);
          ctx.strokeStyle = "#c9a227";
          ctx.lineWidth = 3;
          ctx.strokeRect(table.x - 12, table.y - 12, table.w + 24, table.h + 24);
          // diamond sights
          ctx.fillStyle = "#f4ecd8";
          for (let i = 1; i < 8; i++) {
            for (const yy of [table.y - 24, table.y + table.h + 24]) {
              ctx.save();
              ctx.translate(table.x + (table.w / 8) * i, yy);
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-5, -5, 10, 10);
              ctx.restore();
            }
          }
        }
        for (const [px2, py2] of pockets) {
          ctx.beginPath();
          ctx.arc(px2, py2, pocketR, 0, Math.PI * 2);
          ctx.fillStyle = perf ? "#102027" : "#0a0f14";
          ctx.fill();
          if (!perf) {
            ctx.strokeStyle = "#c9a227";
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }
        const cue = s.balls[0] as Ball;
        if (s.aiming && !s.moving && cue.alive) {
          const dx = cue.x - s.aimX;
          const dy = cue.y - s.aimY;
          const d = Math.hypot(dx, dy) || 1;
          const guide = Math.min(150 + power * 30, 420);
          ctx.strokeStyle = perf ? "#e65100" : "rgba(255,213,79,0.9)";
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.moveTo(cue.x, cue.y);
          ctx.lineTo(cue.x + (dx / d) * guide, cue.y + (dy / d) * guide);
          ctx.stroke();
          ctx.setLineDash([]);
          // cue stick behind
          ctx.strokeStyle = perf ? "#102027" : "#d7a86e";
          ctx.lineWidth = 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cue.x - (dx / d) * (26 + Math.min(90, d * 0.35)),
            cue.y - (dy / d) * (26 + Math.min(90, d * 0.35)));
          ctx.lineTo(cue.x - (dx / d) * (150 + Math.min(90, d * 0.35)),
            cue.y - (dy / d) * (150 + Math.min(90, d * 0.35)));
          ctx.stroke();
          // power gauge
          const pw = Math.min(1, d / 300);
          ctx.fillStyle = perf ? "#eceff1" : "rgba(0,0,0,0.5)";
          ctx.fillRect(130, H - 26, W - 260, 15);
          ctx.fillStyle = pw > 0.85 ? "#e53935" : "#69f0ae";
          ctx.fillRect(130, H - 26, (W - 260) * pw, 15);
        }
        for (const b of s.balls) {
          if (!b.alive) continue;
          if (!perf) {
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.beginPath();
            ctx.ellipse(b.x + 3, b.y + 9, 15, 7, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(b.x, b.y, 16, 0, Math.PI * 2);
          if (perf) ctx.fillStyle = b.color;
          else {
            const rg = ctx.createRadialGradient(
              b.x - 6, b.y - 7, 3, b.x, b.y, 17);
            rg.addColorStop(0, "#ffffff");
            rg.addColorStop(0.35, b.color);
            rg.addColorStop(1, b.color);
            ctx.fillStyle = rg;
          }
          ctx.fill();
          ctx.strokeStyle = perf ? "#102027" : "rgba(0,0,0,0.4)";
          ctx.lineWidth = 2;
          ctx.stroke();
          if (b.num > 0) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.fillStyle = "#263238";
            ctx.font = "900 13px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(String(b.num), b.x, b.y + 4.5);
          }
        }
        drawFx(ctx, s.parts, s.popups, dt);
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ shots: s.shots, pocketed: s.pocketed, score: s.score });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toLocal = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  };
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>ビリヤード 残り{hud.shots}ショット</span>
        <span>落とした {hud.pocketed}/6</span>
        <span>得点 {hud.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ビリヤードの画面。ドラッグで狙いと強さを決め、離して撞く"
        onPointerDown={(e) => {
          const p = toLocal(e.clientX, e.clientY);
          const s = sRef.current;
          if (!p || s.moving || doneRef.current) return;
          s.aiming = true;
          s.aimX = p.x;
          s.aimY = p.y;
        }}
        onPointerMove={(e) => {
          const p = toLocal(e.clientX, e.clientY);
          const s = sRef.current;
          if (!p || !s.aiming) return;
          s.aimX = p.x;
          s.aimY = p.y;
        }}
        onPointerUp={() => {
          const s = sRef.current;
          if (!s.aiming || s.moving || doneRef.current) return;
          s.aiming = false;
          const cue = s.balls[0] as Ball;
          const dx = cue.x - s.aimX;
          const dy = cue.y - s.aimY;
          const d = Math.hypot(dx, dy);
          if (d < 18) { setMsg("もっと引いてから離そう"); return; }
          const speed = Math.min(980, 180 + d * 2.9);
          cue.vx = (dx / d) * speed;
          cue.vy = (dy / d) * speed;
          s.shots -= 1;
          s.moving = true;
          setHud({ shots: s.shots, pocketed: s.pocketed, score: s.score });
        }}
      />
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// ---------- 星屑スラローム ----------

interface Gate { y: number; cx: number; passed: boolean; hit: boolean }

export function SkiGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ gates: 0, score: 0, speed: 0 });
  const doneRef = useRef(false);
  const sRef = useRef({
    x: W / 2, vx: 0, dist: 0, score: 0, cleared: 0, missed: 0,
    gates: [] as Gate[], keys: new Set<string>(), targetX: -1,
    parts: [] as Particle[], popups: [] as Popup[], shake: 0,
    // the finish bonus is for a fox that actually steered:
    // widest gear gates alone clear enough centre gates
    // that an idle run plus the bonus beat the rival
    steered: false,
  });

  useEffect(() => {
    const s = sRef.current;
    const gateHalf = 86 + Math.min(44, power * 4);
    const steer = 560 * (1 + power * 0.04);
    const totalGates = 30;
    for (let i = 0; i < totalGates; i++) {
      s.gates.push({
        y: 520 + i * 330,
        cx: 170 + ((i * 197) % 380),
        passed: false, hit: false,
      });
    }
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const score = Math.max(0, s.score);
      onFinish(score, Math.min(1, score / 1600),
        `スラローム ${s.cleared}門クリア ${score}点`);
    };
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const progress = s.dist / (520 + totalGates * 330);
      const speed = 330 + progress * 430;
      if (!doneRef.current) {
        if (s.keys.has("left")) { s.steered = true; s.vx -= steer * 2.4 * dt; }
        if (s.keys.has("right")) { s.steered = true; s.vx += steer * 2.4 * dt; }
        if (s.targetX >= 0) {
          s.steered = true;
          const dx = s.targetX - s.x;
          s.vx += Math.max(-steer * 2.6, Math.min(steer * 2.6, dx * 9)) * dt;
        }
        s.vx *= 1 - 3.2 * dt;
        s.vx = Math.max(-steer, Math.min(steer, s.vx));
        s.x += s.vx * dt;
        s.x = Math.max(36, Math.min(W - 36, s.x));
        s.dist += speed * dt;
        const playerY = H - 96;
        for (const g of s.gates) {
          const gy = playerY - (g.y - s.dist);
          if (!g.passed && gy >= playerY) {
            g.passed = true;
            if (Math.abs(s.x - g.cx) <= gateHalf) {
              s.cleared += 1;
              s.score += 60;
              if (!light) burst(s.parts, s.x, playerY - 30, "#69f0ae", 14, 220);
              s.popups.push({
                x: s.x, y: playerY - 70, size: 34,
                text: "+60", color: "#69f0ae", life: 0,
              });
            } else {
              s.missed += 1;
              s.score = Math.max(0, s.score - 40);
              g.hit = true;
              s.shake = 7;
              if (!light) burst(s.parts, s.x, playerY - 20, "#ffffff", 22, 280);
              s.popups.push({
                x: s.x, y: playerY - 70, size: 36,
                text: "外した… -40", color: "#ef9a9a", life: 0,
              });
            }
          }
        }
        if (s.dist >= 520 + totalGates * 330 + 160) {
          if (s.steered) {
            s.score += 300;
            s.popups.push({
              x: W / 2, y: 160, size: 52,
              text: "完走！ +300", color: "#ffd54f", life: 0,
            });
          }
          window.setTimeout(finish, 800);
          s.dist = -999999; // stop re-triggering
        }
        if (!light && Math.abs(s.vx) > 160 && Math.random() < 0.5) {
          s.parts.push({
            x: s.x - Math.sign(s.vx) * 14, y: H - 70,
            vx: -s.vx * 0.5, vy: 60 + Math.random() * 80,
            life: 0, max: 0.45, color: "#ffffff", size: 3.5,
          });
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.save();
        if (s.shake > 0 && !perf) {
          ctx.translate((Math.random() - 0.5) * s.shake,
            (Math.random() - 0.5) * s.shake);
          s.shake *= 0.85;
          if (s.shake < 0.4) s.shake = 0;
        }
        if (perf) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, W, H);
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, "#b3e5fc");
          g.addColorStop(0.35, "#e1f5fe");
          g.addColorStop(1, "#ffffff");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          // scrolling snow sparkle + edge trees
          if (!light) {
            ctx.fillStyle = "rgba(144,202,249,0.8)";
            for (let i = 0; i < 46; i++) {
              const sx = (i * 151) % W;
              const sy = ((i * 89 + s.dist * 1.0) % (H + 30)) - 15;
              ctx.beginPath();
              ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          for (let i = 0; i < 8; i++) {
            const ty = ((i * 190 + s.dist) % (H + 220)) - 110;
            for (const tx of [26, W - 26]) {
              ctx.fillStyle = "#2e7d32";
              ctx.beginPath();
              ctx.moveTo(tx, ty - 52);
              ctx.lineTo(tx - 24, ty + 18);
              ctx.lineTo(tx + 24, ty + 18);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = "#ffffff";
              ctx.beginPath();
              ctx.moveTo(tx, ty - 52);
              ctx.lineTo(tx - 11, ty - 22);
              ctx.lineTo(tx + 11, ty - 22);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = "#5d4037";
              ctx.fillRect(tx - 4, ty + 18, 8, 16);
            }
          }
        }
        const playerY = H - 96;
        // gates
        for (const g of s.gates) {
          const gy = playerY - (g.y - s.dist);
          if (gy < -70 || gy > H + 70) continue;
          for (const sgn of [-1, 1]) {
            const gx = g.cx + sgn * gateHalf;
            ctx.strokeStyle = perf ? "#102027"
              : sgn < 0 ? "#e53935" : "#1e88e5";
            ctx.lineWidth = 7;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(gx, gy - 46);
            ctx.lineTo(gx, gy + 8);
            ctx.stroke();
            ctx.fillStyle = perf ? "#102027"
              : sgn < 0 ? "#e53935" : "#1e88e5";
            ctx.beginPath();
            ctx.moveTo(gx, gy - 46);
            ctx.lineTo(gx + sgn * -30, gy - 36);
            ctx.lineTo(gx, gy - 26);
            ctx.closePath();
            ctx.fill();
          }
          if (!g.passed && !perf) {
            ctx.fillStyle = "rgba(105,240,174,0.13)";
            ctx.fillRect(g.cx - gateHalf, gy - 46, gateHalf * 2, 54);
          }
        }
        // finish banner
        const finY = playerY - (520 + totalGates * 330 - s.dist);
        if (finY > -80 && finY < H + 80) {
          for (let i = 0; i < 18; i++) {
            ctx.fillStyle = i % 2 ? "#263238" : "#ffffff";
            ctx.fillRect(60 + i * 34, finY - 26, 34, 26);
          }
          ctx.fillStyle = perf ? "#102027" : "#c62828";
          ctx.font = "900 30px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("ゴール", W / 2, finY - 38);
        }
        // skier fox, leaning into the turn
        const lean = Math.max(-0.55, Math.min(0.55, s.vx / 700));
        ctx.save();
        ctx.translate(s.x, playerY);
        ctx.rotate(lean);
        ctx.strokeStyle = perf ? "#102027" : "#c62828";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sgn * 13, 22);
          ctx.lineTo(sgn * 17, 46);
          ctx.stroke();
        }
        ctx.fillStyle = perf ? "#102027" : "#1565c0";
        ctx.beginPath();
        ctx.ellipse(0, -6, 24, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -52, 21, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#102027" : "#f4a259";
        ctx.fill();
        ctx.fillStyle = perf ? "#102027" : "#e65100";
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sgn * 16, -64);
          ctx.lineTo(sgn * 24, -88);
          ctx.lineTo(sgn * 5, -72);
          ctx.closePath();
          ctx.fill();
        }
        // scarf streaming behind
        if (!perf) {
          ctx.strokeStyle = "#ffd54f";
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(0, -38);
          ctx.quadraticCurveTo(-lean * 90, -24, -lean * 130, 2 + Math.sin(now / 90) * 6);
          ctx.stroke();
        }
        ctx.restore();
        drawFx(ctx, s.parts, s.popups, dt);
        ctx.restore();
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          gates: s.cleared + s.missed, score: s.score,
          speed: Math.round(speed / 6),
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.add("left");
      if (e.key === "ArrowRight") s.keys.add("right");
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.delete("left");
      if (e.key === "ArrowRight") s.keys.delete("right");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    sRef.current.targetX = ((clientX - rect.left) / rect.width) * W;
  };
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>スラローム {hud.gates}/30門</span>
        <span>得点 {hud.score}</span>
        <span>時速{hud.speed}km</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="スラロームの画面。ドラッグか矢印キーで滑って、門の間をくぐる"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX); }}
        onPointerUp={() => { sRef.current.targetX = -1; }}
      />
      <div className="mt-2 flex justify-center gap-3">
        <button type="button" aria-label="左へ曲がる" className={btnCls(perf)}
          onPointerDown={() => sRef.current.keys.add("left")}
          onPointerUp={() => sRef.current.keys.delete("left")}
          onPointerLeave={() => sRef.current.keys.delete("left")}>◀ 左</button>
        <button type="button" aria-label="右へ曲がる" className={btnCls(perf)}
          onPointerDown={() => sRef.current.keys.add("right")}
          onPointerUp={() => sRef.current.keys.delete("right")}
          onPointerLeave={() => sRef.current.keys.delete("right")}>右 ▶</button>
      </div>
      <Msg perf={perf}>門の間をくぐると+60点、外すと-40点。だんだん速くなる</Msg>
    </div>
  );
}

// ---------- 星屑数当て対決 ----------

function hbFeedback(secret: number[], guess: number[]): { hit: number; blow: number } {
  let hit = 0;
  let blow = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) hit += 1;
    else if (secret.includes(guess[i] as number)) blow += 1;
  }
  return { hit, blow };
}
function hbSecret(): number[] {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const out: number[] = [];
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * digits.length);
    out.push(digits.splice(idx, 1)[0] as number);
  }
  return out;
}
function hbAllCandidates(): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < 10; a++)
    for (let b = 0; b < 10; b++)
      if (b !== a)
        for (let c = 0; c < 10; c++)
          if (c !== a && c !== b)
            for (let d = 0; d < 10; d++)
              if (d !== a && d !== b && d !== c) out.push([a, b, c, d]);
  return out;
}

export function HitBlowGame({ perf, power, fee, onFinish }: CardGameProps) {
  const [guess, setGuess] = useState<number[]>([]);
  const [history, setHistory] = useState<
    { digits: number[]; hit: number; blow: number }[]>([]);
  const [cpuState, setCpuState] = useState({ guesses: 0, bestHit: 0, thinking: false });
  const [msg, setMsg] = useState("重ならない4桁を入れて当てよう。機械も同時に当てに来る");
  const doneRef = useRef(false);
  const sRef = useRef({
    secret: hbSecret(), cpuSecret: hbSecret(),
    candidates: hbAllCandidates(), cpuGuesses: 0, cpuBestHit: 0,
  });

  const finish = (result: "win" | "lose", guessesUsed: number, bestHit: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const score = result === "win"
      ? Math.max(420, 1080 - guessesUsed * 70)
      : 260 + bestHit * 130;
    setMsg(result === "win"
      ? `当てた！ ${guessesUsed}回でクリア`
      : `機械が先に当てた… 答えは${sRef.current.secret.join("")}`);
    window.setTimeout(() => {
      onFinish(score, Math.min(1, score / 1100),
        `数当て対決 ${result === "win" ? "勝ち" : "負け"} ${score}点`);
    }, 1200);
  };

  const submit = () => {
    if (doneRef.current || guess.length !== 4) return;
    const s = sRef.current;
    const fb = hbFeedback(s.secret, guess);
    const nextHistory = [...history, { digits: guess, ...fb }];
    setHistory(nextHistory);
    setGuess([]);
    const bestHit = Math.max(...nextHistory.map((h) => h.hit));
    if (fb.hit === 4) {
      finish("win", nextHistory.length, 4);
      return;
    }
    if (nextHistory.length >= 10) {
      finish("lose", nextHistory.length, bestHit);
      return;
    }
    if (power >= 3 && nextHistory.length === 3) {
      setMsg(`ヒント：${s.secret[0]}が1桁目にある。機械が考えている…`);
    } else {
      setMsg(`${fb.hit}ヒット ${fb.blow}ブロー。機械が考えている…`);
    }
    setCpuState((v) => ({ ...v, thinking: true }));
    window.setTimeout(() => {
      if (doneRef.current) return;
      // 機械 solver: picks a candidate consistent with all
      // feedback so far; gear makes it hesitate sometimes
      const hesitate = Math.random() < 0.1 + Math.min(0.3, power * 0.045);
      if (!hesitate && s.candidates.length > 0) {
        const pick = hitBlowPick(
          s.candidates, hbFeedback, power, Math.random);
        const cfb = hbFeedback(s.cpuSecret, pick);
        s.cpuGuesses += 1;
        s.cpuBestHit = Math.max(s.cpuBestHit, cfb.hit);
        s.candidates = s.candidates.filter((cand) => {
          const f = hbFeedback(cand, pick);
          return f.hit === cfb.hit && f.blow === cfb.blow;
        });
        if (cfb.hit === 4) {
          setCpuState({ guesses: s.cpuGuesses, bestHit: 4, thinking: false });
          finish("lose", nextHistory.length, bestHit);
          return;
        }
        setMsg(`機械は${s.cpuGuesses}回目で最大${s.cpuBestHit}ヒットまで来た。あなたの番`);
      } else {
        setMsg("機械が迷っている。今のうちに当てよう");
      }
      setCpuState({
        guesses: s.cpuGuesses, bestHit: s.cpuBestHit, thinking: false,
      });
    }, 650);
  };

  const digitBtn = (d: number) => {
    const used = guess.includes(d);
    return (
      <button
        key={d}
        type="button"
        aria-label={`数字${d}を入れる`}
        disabled={used || guess.length >= 4 || doneRef.current}
        className={`rounded-2xl py-3 font-black active:scale-95 disabled:opacity-35 ${
          perf ? "bg-[#102027] text-[24px] text-white"
            : "bg-white/15 text-[22px] text-white"
        }`}
        onClick={() => setGuess([...guess, d])}
      >
        {d}
      </button>
    );
  };

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>数当て対決 {history.length}/10回</span>
        <span>機械 {cpuState.guesses}回・最大{cpuState.bestHit}ヒット{cpuState.thinking ? "・考え中" : ""}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-2 max-w-[560px] rounded-3xl p-4 ${
          perf ? "bg-[#eceff1]" : "bg-gradient-to-b from-[#263238] to-[#102027]"
        }`}
      >
        <div className="flex justify-center gap-2" role="status" aria-label="入力中の数字">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`flex h-16 w-14 items-center justify-center rounded-2xl font-black tabular-nums ${
                perf ? "bg-white text-[34px] text-[#102027]"
                  : "bg-black/50 text-[32px] text-[#ffd54f] ring-2 ring-[#ffd54f]/50"
              }`}
            >
              {guess[i] ?? "?"}
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(digitBtn)}
        </div>
        <div className="mt-3 flex justify-center gap-2">
          <button
            type="button"
            aria-label="1文字消す"
            className={btnCls(perf)}
            onClick={() => setGuess(guess.slice(0, -1))}
          >
            消す
          </button>
          <button
            type="button"
            aria-label="入力した4桁で当てる"
            disabled={guess.length !== 4}
            className={`rounded-2xl bg-[#2e7d32] px-8 py-3 font-black text-white active:scale-[0.97] disabled:opacity-40 ${perf ? "text-[24px]" : "text-[22px]"}`}
            onClick={submit}
          >
            当てる！
          </button>
        </div>
        {history.length > 0 && (
          <ol className="mt-3 grid gap-1.5" aria-label="入力済みの予想">
            {history.map((h, i) => (
              <li
                key={i}
                className={`flex items-center justify-between rounded-xl px-3 py-1.5 font-black tabular-nums ${
                  perf ? "bg-white text-[19px] text-[#102027]"
                    : "bg-white/10 text-[18px] text-white"
                }`}
              >
                <span>{i + 1}回目 {h.digits.join(" ")}</span>
                <span>
                  <span className="text-[#69f0ae]">●</span> {h.hit}ヒット
                  {" "}<span className="text-[#ffd54f]">●</span> {h.blow}ブロー
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}
