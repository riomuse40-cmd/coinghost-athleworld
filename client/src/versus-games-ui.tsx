// 遊び広場 対戦アリーナ: eight head-to-head games against
// a CPU that actually plays — connect-four reads ahead,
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
import type { CardGameProps } from "./cards-ui";

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[20px] text-[#102027]"
          : "bg-white/12 text-[18px] text-white"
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
      className={`mt-2 text-center font-black ${
        props.perf ? "text-[20px] text-[#102027]" : "text-[18px] text-white"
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
  popups: Popup[], dt: number,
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
      : result === "draw" ? "引き分け！" : "CPUが4つ並べた…");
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
    setMsg("CPUが考えている…");
    window.setTimeout(() => {
      if (doneRef.current) return;
      const valid = [0, 1, 2, 3, 4, 5, 6].filter(
        (c) => c4DropRow(b, c) >= 0);
      const blunder = Math.random() < Math.min(0.6, power * 0.045);
      const cpuCol = blunder
        ? (valid[Math.floor(Math.random() * valid.length)] ?? 3)
        : c4BestCol([...b], false);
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
  // threat warning: a column where CPU wins next move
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
        <span>CPU ●赤</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-2 max-w-[560px] rounded-3xl p-3 ${
          perf ? "bg-[#eceff1]" : "bg-gradient-to-b from-[#1565c0] to-[#0d2b5c] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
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
                      : "bg-[radial-gradient(circle_at_35%_30%,#fff59d,#f9a825_55%,#e65100)] text-white shadow-[inset_0_-4px_8px_rgba(0,0,0,0.35)]"
                    : v === 2
                      ? perf ? "bg-[#e53935] text-white"
                        : "bg-[radial-gradient(circle_at_35%_30%,#ffcdd2,#e53935_55%,#8e0000)] text-white shadow-[inset_0_-4px_8px_rgba(0,0,0,0.35)]"
                      : perf ? "bg-white"
                        : "bg-[#0a1f42] shadow-[inset_0_4px_10px_rgba(0,0,0,0.8)]"
                } ${i === lastIdx && v !== 0 && !perf ? "stone-drop ring-4 ring-white" : ""} ${winCells.includes(i) ? "ring-4 ring-[#ffd54f] scale-110" : ""}`}
              >
                {v === 0 ? "" : "★"}
              </div>
            );
          })}
        </div>
      </div>
      <Msg perf={perf}>{msg}
        {threatCol >= 0 ? `（警告：${threatCol + 1}列目を止めないとCPUが勝つ）` : ""}
        {hintCol >= 0 ? `（緑の▼がおすすめ）` : ""}
      </Msg>
    </div>
  );
}

// ---------- 星屑エアホッケー ----------

export function AirHockeyGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ me: 0, cpu: 0, time: 75 });
  const doneRef = useRef(false);
  const sRef = useRef({
    puckX: W / 2, puckY: H / 2, vx: 180, vy: 260,
    meX: W / 2, meY: H - 70, mePX: W / 2, mePY: H - 70,
    cpuX: W / 2, cpuY: 70, me: 0, cpu: 0,
    end: 0, freezeUntil: 0, shake: 0,
    parts: [] as Particle[], popups: [] as Popup[],
    keys: new Set<string>(),
  });

  useEffect(() => {
    const s = sRef.current;
    const meR = 34 + Math.min(16, power * 2);
    const cpuR = 34;
    const cpuSpeed = Math.max(300, 430 - power * 14);
    const goalHalf = 92;
    s.end = performance.now() + 75000 + 1400;
    s.freezeUntil = performance.now() + 1400;
    s.popups.push({
      x: W / 2, y: H / 2, size: 46, text: "いくよ！",
      color: "#ffd54f", life: 0,
    });
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.me > s.cpu;
      const score = s.me * 170 + (win ? 450 : 0) +
        Math.max(0, 5 - s.cpu) * 40 + (s.me === s.cpu ? 150 : 0);
      onFinish(score, Math.min(1, score / 1400),
        `${note} ${s.me}-${s.cpu} ${score}点`);
    };
    const goal = (mine: boolean, now: number) => {
      if (mine) s.me += 1; else s.cpu += 1;
      s.shake = 9;
      if (!light) burst(s.parts, W / 2, mine ? 26 : H - 26,
        mine ? "#ffd54f" : "#ef5350", 42, 340);
      s.popups.push({
        x: W / 2, y: H / 2, size: 54,
        text: mine ? "ゴール！" : "入れられた…",
        color: mine ? "#ffd54f" : "#ef9a9a", life: 0,
      });
      s.puckX = W / 2;
      s.puckY = H / 2;
      s.vx = (Math.random() - 0.5) * 220;
      s.vy = mine ? 250 : -250;
      s.freezeUntil = now + 800;
      if (s.me >= 5 || s.cpu >= 5)
        window.setTimeout(() => finish("エアホッケー"), 900);
    };
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const left = Math.max(0, (s.end - now) / 1000);
      if (left <= 0 && !doneRef.current) { finish("エアホッケー時間切れ"); return; }
      // keyboard paddle
      const kSpeed = 620 * dt;
      if (s.keys.has("left")) s.meX -= kSpeed;
      if (s.keys.has("right")) s.meX += kSpeed;
      if (s.keys.has("up")) s.meY -= kSpeed;
      if (s.keys.has("down")) s.meY += kSpeed;
      s.meX = Math.max(meR, Math.min(W - meR, s.meX));
      s.meY = Math.max(H / 2 + meR * 0.4, Math.min(H - meR, s.meY));
      const meVX = dt > 0 ? (s.meX - s.mePX) / dt : 0;
      const meVY = dt > 0 ? (s.meY - s.mePY) / dt : 0;
      s.mePX = s.meX;
      s.mePY = s.meY;
      // CPU: guard the goal, chase when the puck is on its
      // side, strike through it toward the player's goal
      const puckThreat = s.vy < 0 && s.puckY < H * 0.62;
      let tx = W / 2 + (s.puckX - W / 2) * 0.55;
      let ty = 66;
      if (s.puckY < H / 2) {
        tx = s.puckX + s.vx * 0.12;
        ty = Math.max(cpuR, s.puckY - 26);
        if (!puckThreat && s.puckY > 120) ty = s.puckY - 44;
      }
      const dx = tx - s.cpuX;
      const dy = ty - s.cpuY;
      const dist = Math.hypot(dx, dy) || 1;
      const move = Math.min(dist, cpuSpeed * dt);
      s.cpuX += (dx / dist) * move;
      s.cpuY += (dy / dist) * move;
      s.cpuX = Math.max(cpuR, Math.min(W - cpuR, s.cpuX));
      s.cpuY = Math.max(cpuR, Math.min(H / 2 - cpuR * 0.4, s.cpuY));

      if (now >= s.freezeUntil && !doneRef.current) {
        s.puckX += s.vx * dt;
        s.puckY += s.vy * dt;
        const pr = 15;
        if (s.puckX < pr) { s.puckX = pr; s.vx = Math.abs(s.vx) * 0.96; }
        if (s.puckX > W - pr) { s.puckX = W - pr; s.vx = -Math.abs(s.vx) * 0.96; }
        const inGoalX = Math.abs(s.puckX - W / 2) < goalHalf;
        if (s.puckY < pr) {
          if (inGoalX) goal(true, now);
          else { s.puckY = pr; s.vy = Math.abs(s.vy) * 0.96; }
        }
        if (s.puckY > H - pr) {
          if (inGoalX) goal(false, now);
          else { s.puckY = H - pr; s.vy = -Math.abs(s.vy) * 0.96; }
        }
        const hit = (mx: number, my: number, mr: number, mvx: number, mvy: number) => {
          const ddx = s.puckX - mx;
          const ddy = s.puckY - my;
          const d = Math.hypot(ddx, ddy);
          const minD = mr + pr;
          if (d >= minD || d === 0) return;
          const nx = ddx / d;
          const ny = ddy / d;
          s.puckX = mx + nx * minD;
          s.puckY = my + ny * minD;
          const rel = (s.vx - mvx) * nx + (s.vy - mvy) * ny;
          if (rel < 0) {
            s.vx -= 1.92 * rel * nx;
            s.vy -= 1.92 * rel * ny;
          }
          s.vx += mvx * 0.35;
          s.vy += mvy * 0.35;
          const sp = Math.hypot(s.vx, s.vy);
          const cap = 880;
          if (sp > cap) { s.vx *= cap / sp; s.vy *= cap / sp; }
          if (sp < 240 && sp > 0) { s.vx *= 240 / sp; s.vy *= 240 / sp; }
          if (!light) burst(s.parts, s.puckX, s.puckY, "#b3e5fc", 6, 150);
        };
        hit(s.meX, s.meY, meR, meVX, meVY);
        hit(s.cpuX, s.cpuY, cpuR, (dx / dist) * cpuSpeed * 0.7,
          (dy / dist) * cpuSpeed * 0.7);
        // gentle friction, never stalls
        s.vx *= 1 - 0.06 * dt;
        s.vy *= 1 - 0.06 * dt;
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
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
          g.addColorStop(0, "#0d2b4c");
          g.addColorStop(0.5, "#14508c");
          g.addColorStop(1, "#0d2b4c");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "rgba(255,255,255,0.05)";
          for (let i = 0; i < 7; i++)
            ctx.fillRect(0, i * 64 + ((now / 40) % 64), W, 22);
        }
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
          // faceoff circles, goal creases, score watermark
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
          ctx.arc(W / 2, 0, goalHalf + 26, 0, Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(W / 2, H, goalHalf + 26, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.10)";
          ctx.font = "900 92px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${s.cpu}`, W / 2, H * 0.34);
          ctx.fillText(`${s.me}`, W / 2, H * 0.82);
          ctx.strokeStyle = "rgba(255,213,79,0.5)";
          ctx.lineWidth = 5;
          ctx.strokeRect(3, 3, W - 6, H - 6);
        }
        // goals
        for (const gy of [0, H - 14]) {
          ctx.fillStyle = perf ? "#102027" : "#ffd54f";
          ctx.fillRect(W / 2 - goalHalf, gy, goalHalf * 2, 14);
          ctx.fillStyle = perf ? "#ffffff" : "#263238";
          ctx.font = "900 15px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("GOAL", W / 2, gy + 12);
        }
        const drawMallet = (x: number, y: number, r: number, main: string, dark: string) => {
          if (!perf) {
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.beginPath();
            ctx.ellipse(x, y + r * 0.55, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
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
          ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = perf ? "#ffffff" : dark;
          ctx.fill();
        };
        drawMallet(s.cpuX, s.cpuY, cpuR, "#ef5350", "#8e0000");
        drawMallet(s.meX, s.meY, meR, "#ffb300", "#e65100");
        // puck with glow trail
        if (!light) {
          ctx.fillStyle = "rgba(255,213,79,0.35)";
          ctx.beginPath();
          ctx.arc(s.puckX - s.vx * 0.03, s.puckY - s.vy * 0.03, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(s.puckX, s.puckY, 15, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#102027" : "#fff8e1";
        ctx.fill();
        ctx.strokeStyle = perf ? "#102027" : "#f9a825";
        ctx.lineWidth = 4;
        ctx.stroke();
        drawFx(ctx, s.parts, s.popups, dt);
        ctx.restore();
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ me: s.me, cpu: s.cpu, time: Math.ceil(left) });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.add("left");
      if (e.key === "ArrowRight") s.keys.add("right");
      if (e.key === "ArrowUp") s.keys.add("up");
      if (e.key === "ArrowDown") s.keys.add("down");
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.delete("left");
      if (e.key === "ArrowRight") s.keys.delete("right");
      if (e.key === "ArrowUp") s.keys.delete("up");
      if (e.key === "ArrowDown") s.keys.delete("down");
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

  const moveTo = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    sRef.current.meX = ((clientX - rect.left) / rect.width) * W;
    sRef.current.meY = ((clientY - rect.top) / rect.height) * H;
  };
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>エアホッケー 先に5点</span>
        <span>あなた {hud.me} - {hud.cpu} CPU</span>
        <span>残り{hud.time}秒</span>
        <span>参加費 {fmtShort(fee)}枚</span>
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
      <Msg perf={perf}>マレットを速く振るほどパックが鋭く飛ぶ。矢印キーでも動かせる</Msg>
    </div>
  );
}

// ---------- 星屑バッティング ----------

type PitchKind = "straight" | "curve" | "slow";
const PITCH_INFO: Record<PitchKind, { name: string; dur: number; bend: number; color: string }> = {
  straight: { name: "直球", dur: 0.92, bend: 0, color: "#ef5350" },
  curve: { name: "変化球", dur: 1.12, bend: 150, color: "#42a5f5" },
  slow: { name: "緩い球", dur: 1.38, bend: -40, color: "#ab47bc" },
};

export function BaseballGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ pitch: 1, score: 0, hr: 0 });
  const [lane, setLane] = useState(1); // 0 left 1 center 2 right
  const [msg, setMsg] = useState("狙いを決めて、ボールが手元に来た瞬間にスイング！");
  const doneRef = useRef(false);
  const sRef = useRef({
    phase: "windup" as "windup" | "flight" | "result",
    phaseAt: 0, kind: "straight" as PitchKind,
    lane: 1, pitchNo: 0, score: 0, hr: 0, combo: 0,
    swingAt: -1, resultText: "", ballFly: 0,
    parts: [] as Particle[], popups: [] as Popup[], shake: 0,
  });
  const laneRef = useRef(1);
  laneRef.current = lane;

  useEffect(() => {
    const s = sRef.current;
    s.phaseAt = performance.now();
    const windowSec = 0.09 + power * 0.012;
    const slowMul = 1 + power * 0.02;
    let raf = 0;
    const newPitch = (now: number) => {
      const kinds: PitchKind[] = ["straight", "straight", "curve", "curve", "slow"];
      s.kind = kinds[Math.floor(Math.random() * kinds.length)] as PitchKind;
      s.lane = Math.floor(Math.random() * 3);
      s.phase = "windup";
      s.phaseAt = now;
      s.swingAt = -1;
      s.resultText = "";
      setMsg(power >= 2
        ? `投手の構え… ${PITCH_INFO[s.kind].name}が来る！`
        : "投手が構えた… 狙いを決めよう");
    };
    newPitch(performance.now());
    const resolve = (now: number, swung: boolean) => {
      const info = PITCH_INFO[s.kind];
      const dur = info.dur * slowMul;
      const ideal = s.phaseAt + dur * 1000;
      const err = swung ? Math.abs(now - ideal) / 1000 : 9;
      const laneErr = Math.abs(laneRef.current - s.lane);
      let pts = 0;
      let text = "";
      if (!swung) {
        text = "見逃し…";
        s.combo = 0;
      } else if (laneErr >= 2 || err > windowSec * 3.4) {
        text = "空振り！";
        s.combo = 0;
      } else if (laneErr === 0 && err <= windowSec) {
        pts = 220;
        s.hr += 1;
        s.combo += 1;
        text = "ホームラン！！";
        s.shake = 10;
        if (!light) burst(s.parts, W / 2, 180, "#ffd54f", 60, 420);
      } else if (err <= windowSec * 1.9 && laneErr <= 1) {
        pts = laneErr === 0 ? 140 : 100;
        s.combo += 1;
        text = "ヒット！";
        if (!light) burst(s.parts, W / 2, 240, "#69f0ae", 26, 300);
      } else if (err <= windowSec * 3.4) {
        pts = 40;
        text = "ファウル";
      } else {
        text = "空振り！";
        s.combo = 0;
      }
      if (pts > 0 && s.combo >= 2) pts += (s.combo - 1) * 20;
      s.score += pts;
      s.resultText = pts > 0 ? `${text} +${pts}点` : text;
      s.popups.push({
        x: W / 2, y: 150, size: pts >= 220 ? 58 : 42,
        text: s.resultText,
        color: pts >= 220 ? "#ffd54f" : pts > 0 ? "#69f0ae" : "#ef9a9a",
        life: 0,
      });
      const timing = !swung ? ""
        : Math.abs(now - ideal) < 25 ? "・タイミングぴったり"
        : now < ideal ? `・${Math.round(ideal - now)}ms早い`
        : `・${Math.round(now - ideal)}ms遅い`;
      setMsg(`${s.pitchNo + 1}球目 ${info.name}：${s.resultText}${timing}`);
      s.phase = "result";
      s.phaseAt = now;
      s.ballFly = pts >= 100 ? 1 : 0;
      setHud({ pitch: s.pitchNo + 1, score: s.score, hr: s.hr });
    };
    sRef.current = s;
    (s as unknown as { swing: () => void }).swing = () => {
      const now = performance.now();
      if (s.phase === "flight" && s.swingAt < 0) {
        s.swingAt = now;
        resolve(now, true);
      }
    };
    let last = performance.now();
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const info = PITCH_INFO[s.kind];
      const dur = info.dur * slowMul;
      if (s.phase === "windup" && now - s.phaseAt > 850) {
        s.phase = "flight";
        s.phaseAt = now;
      } else if (s.phase === "flight" &&
        now - s.phaseAt > dur * 1000 + windowSec * 3400) {
        resolve(now, false);
      } else if (s.phase === "result" && now - s.phaseAt > 1150) {
        s.pitchNo += 1;
        if (s.pitchNo >= 10) {
          if (!doneRef.current) {
            doneRef.current = true;
            const score = s.score;
            onFinish(score, Math.min(1, score / 1500),
              `バッティング ${s.hr}本塁打 ${score}点`);
          }
          return;
        }
        setHud({ pitch: s.pitchNo + 1, score: s.score, hr: s.hr });
        newPitch(now);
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
          const sky = ctx.createLinearGradient(0, 0, 0, H);
          sky.addColorStop(0, "#0d2137");
          sky.addColorStop(0.55, "#1b4f72");
          sky.addColorStop(0.56, "#2e7d32");
          sky.addColorStop(1, "#1b5e20");
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, H);
          // stadium lights + crowd
          ctx.fillStyle = "rgba(255,248,225,0.9)";
          for (const lx of [70, W - 70]) {
            ctx.beginPath();
            ctx.arc(lx, 44, 17, 0, Math.PI * 2);
            ctx.fill();
          }
          if (!light) {
            for (let i = 0; i < 90; i++) {
              const cx = (i * 83) % W;
              const cy = 66 + ((i * 37) % 44);
              ctx.fillStyle = ["#f4ecd8", "#90caf9", "#f48fb1", "#ffe082"][i % 4] as string;
              ctx.globalAlpha = 0.5;
              ctx.beginPath();
              ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          // dirt around home
          ctx.fillStyle = "#8d6e63";
          ctx.beginPath();
          ctx.ellipse(W / 2, H - 34, 210, 44, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // strike zone lanes
        const laneX = [W / 2 - 120, W / 2, W / 2 + 120];
        for (let i = 0; i < 3; i++) {
          const x = laneX[i] as number;
          const active = laneRef.current === i;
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
        // pitcher (fox silhouette with cap)
        const px = W / 2;
        const py = 168;
        const wind = s.phase === "windup"
          ? Math.min(1, (now - s.phaseAt) / 850) : 1;
        ctx.fillStyle = perf ? "#102027" : "#263238";
        ctx.beginPath();
        ctx.ellipse(px, py + 34, 30, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py - 16, 24, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#102027" : "#f4a259";
        ctx.fill();
        // ears + cap
        ctx.fillStyle = perf ? "#102027" : "#e65100";
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(px + sgn * 20, py - 32);
          ctx.lineTo(px + sgn * 30, py - 58);
          ctx.lineTo(px + sgn * 6, py - 40);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = perf ? "#102027" : info.color;
        ctx.beginPath();
        ctx.arc(px, py - 26, 25, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(px - 25, py - 28, 50, 7);
        // throwing arm winds up
        const armA = -0.6 - wind * 2.1;
        ctx.strokeStyle = perf ? "#102027" : "#263238";
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + 24, py + 8);
        ctx.lineTo(px + 24 + Math.cos(armA) * 46, py + 8 + Math.sin(armA) * 46);
        ctx.stroke();
        if (s.phase === "windup") {
          ctx.beginPath();
          ctx.arc(px + 24 + Math.cos(armA) * 52,
            py + 8 + Math.sin(armA) * 52, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "#e53935";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        // the pitch: grows as it comes, bends late for curve
        if (s.phase === "flight") {
          const t = Math.min(1.25, (now - s.phaseAt) / (dur * 1000));
          const targetX = laneX[s.lane] as number;
          const bend = info.bend * Math.pow(Math.max(0, t - 0.45) / 0.55, 2);
          const bx = px + (targetX - px) * t + bend * (t < 1 ? 1 : 0.4);
          const by = py + 10 + (H - 125 - py) * Math.pow(t, 1.35);
          const br = 6 + 17 * t;
          if (!light) {
            ctx.fillStyle = "rgba(255,255,255,0.3)";
            ctx.beginPath();
            ctx.arc(bx - (targetX - px) * 0.05, by - 16, br * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "#e53935";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(bx - br * 0.4, by, br * 0.62, -1.1, 1.1);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx + br * 0.4, by, br * 0.62, Math.PI - 1.1, Math.PI + 1.1);
          ctx.stroke();
          // timing ring closes on the ideal moment
          const ring = Math.max(0, 1 - t);
          ctx.strokeStyle = ring < windowSec / dur
            ? "#69f0ae" : "rgba(255,213,79,0.8)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(targetX, H - 125, 26 + ring * 90, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (s.phase === "result" && s.ballFly > 0 && !perf) {
          const t = Math.min(1, (now - s.phaseAt) / 900);
          const bx = W / 2 + (laneRef.current - 1) * 260 * t;
          const by = H - 140 - Math.sin(t * Math.PI) * 230;
          ctx.beginPath();
          ctx.arc(bx, by, 13 - t * 7, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
        }
        drawFx(ctx, s.parts, s.popups, dt);
        ctx.restore();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setLane((v) => Math.max(0, v - 1));
      if (e.key === "ArrowRight") setLane((v) => Math.min(2, v + 1));
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        (s as unknown as { swing: () => void }).swing();
      }
    };
    window.addEventListener("keydown", down);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>バッティング {hud.pitch}/10球</span>
        <span>得点 {hud.score}</span>
        <span>本塁打 {hud.hr}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="バッティングの画面。狙いを選んで、ボールが手元に来た瞬間にスイングボタンを押す"
        onPointerDown={() =>
          (sRef.current as unknown as { swing?: () => void }).swing?.()}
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
          onPointerDown={() =>
            (sRef.current as unknown as { swing?: () => void }).swing?.()}
        >
          スイング！
        </button>
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// ---------- 星屑PK対決 ----------

export function SoccerPkGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ kick: 1, goals: 0, score: 0 });
  const [msg, setMsg] = useState("ゴールの狙う場所をタップしてから、パワーを止めて蹴ろう");
  const doneRef = useRef(false);
  const sRef = useRef({
    aimX: W / 2 + 150, aimY: 120, hasAim: false,
    phase: "aim" as "aim" | "power" | "flight" | "result",
    phaseAt: 0, powerVal: 0, kickNo: 0, goals: 0, score: 0,
    history: [] as number[], // -1 left 0 center 1 right
    keeperX: W / 2, keeperY: 210, keeperTx: W / 2, keeperTy: 210,
    ballT: 0, resultText: "",
    parts: [] as Particle[], popups: [] as Popup[], shake: 0,
  });
  const goal = { x: 110, y: 56, w: 500, h: 210 };

  useEffect(() => {
    const s = sRef.current;
    s.phaseAt = performance.now();
    let raf = 0;
    let last = performance.now();
    const shoot = (now: number) => {
      const p = s.powerVal;
      const side = s.aimX < W / 2 - 70 ? -1 : s.aimX > W / 2 + 70 ? 1 : 0;
      // keeper learns: dives toward your most-used side
      const counts = [-1, 0, 1].map(
        (v) => s.history.filter((h) => h === v).length);
      const favourite = [-1, 0, 1][
        counts.indexOf(Math.max(...counts))] as number;
      const learnChance = s.history.length >= 2 ? 0.62 : 0.3;
      const diveSide = Math.random() < learnChance
        ? favourite
        : [-1, 0, 1][Math.floor(Math.random() * 3)] as number;
      s.history.push(side);
      s.keeperTx = W / 2 + diveSide * 165 + (Math.random() - 0.5) * 60;
      s.keeperTy = 110 + Math.random() * 110;
      const outside = s.aimX < goal.x || s.aimX > goal.x + goal.w ||
        s.aimY < goal.y || s.aimY > goal.y + goal.h;
      const overPower = p > 94;
      const keeperReach = Math.max(46, 86 - power * 3) * (p < 38 ? 1.35 : 1);
      const keeperDist = Math.hypot(s.aimX - s.keeperTx, s.aimY - s.keeperTy);
      let pts = 0;
      let text = "";
      if (outside || overPower) {
        text = overPower ? "蹴りすぎて枠の外！" : "枠の外…";
      } else if (keeperDist < keeperReach) {
        text = "キーパーに止められた！";
      } else {
        const corner = Math.min(
          Math.hypot(s.aimX - goal.x, s.aimY - goal.y),
          Math.hypot(s.aimX - (goal.x + goal.w), s.aimY - goal.y),
          Math.hypot(s.aimX - goal.x, s.aimY - (goal.y + goal.h)),
          Math.hypot(s.aimX - (goal.x + goal.w), s.aimY - (goal.y + goal.h)),
        );
        pts = Math.round(120 + Math.max(0, 190 - corner) * 0.55) + power * 8;
        if (p >= 70 && p <= 92) pts += 30;
        s.goals += 1;
        text = corner < 80 ? "隅に決まった！！" : "ゴール！";
        s.shake = 8;
        if (!light) burst(s.parts, s.aimX, s.aimY, "#ffd54f", 46, 360);
      }
      s.score += pts;
      s.resultText = pts > 0 ? `${text} +${pts}点` : text;
      s.popups.push({
        x: W / 2, y: 320, size: pts > 0 ? 50 : 40,
        text: s.resultText,
        color: pts > 0 ? "#ffd54f" : "#ef9a9a", life: 0,
      });
      setMsg(`${s.kickNo + 1}本目：${s.resultText}`);
      setHud({ kick: s.kickNo + 1, goals: s.goals, score: s.score });
      s.phase = "flight";
      s.phaseAt = now;
      s.ballT = 0;
    };
    (s as unknown as { shoot: () => void }).shoot = () => {
      const now = performance.now();
      if (s.phase === "aim" && s.hasAim) {
        s.phase = "power";
        s.phaseAt = now;
        setMsg("パワーメーターが真ん中〜強めで止めよう。強すぎると枠外");
      } else if (s.phase === "power") {
        shoot(now);
      }
    };
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      if (s.phase === "power") {
        const t = ((now - s.phaseAt) / 780) % 2;
        s.powerVal = (t < 1 ? t : 2 - t) * 100;
      }
      if (s.phase === "flight") {
        s.ballT = Math.min(1, (now - s.phaseAt) / 480);
        const k = Math.min(1, (now - s.phaseAt) / 420);
        s.keeperX = W / 2 + (s.keeperTx - W / 2) * k;
        s.keeperY = 210 + (s.keeperTy - 210) * k;
        if (now - s.phaseAt > 1250) {
          s.kickNo += 1;
          if (s.kickNo >= 8) {
            if (!doneRef.current) {
              doneRef.current = true;
              onFinish(s.score, Math.min(1, s.score / 1500),
                `PK対決 ${s.goals}/8ゴール ${s.score}点`);
            }
            return;
          }
          s.phase = "aim";
          s.hasAim = false;
          s.keeperX = W / 2;
          s.keeperY = 210;
          setHud({ kick: s.kickNo + 1, goals: s.goals, score: s.score });
          const counts = [-1, 0, 1].map(
            (v) => s.history.filter((h) => h === v).length);
          const fav = [-1, 0, 1][counts.indexOf(Math.max(...counts))] as number;
          setMsg(s.history.length >= 2
            ? `次のキック。キーパーは${fav < 0 ? "左" : fav > 0 ? "右" : "真ん中"}を警戒している`
            : "次のキック。キーパーは癖を覚えていくよ");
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
          g.addColorStop(0, "#10243e");
          g.addColorStop(0.62, "#1b4f72");
          g.addColorStop(0.63, "#2e7d32");
          g.addColorStop(1, "#14532d");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          if (!light) {
            for (let i = 0; i < 70; i++) {
              ctx.fillStyle = ["#f4ecd8", "#90caf9", "#ffe082"][i % 3] as string;
              ctx.globalAlpha = 0.45;
              ctx.beginPath();
              ctx.arc((i * 97) % W, 14 + ((i * 29) % 30), 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          // pitch stripes
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          for (let i = 0; i < 6; i++) ctx.fillRect(i * 120, 266, 60, H - 266);
        }
        // goal frame + net
        ctx.strokeStyle = perf ? "#102027" : "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        if (!perf) {
          for (let x = goal.x; x <= goal.x + goal.w; x += 25) {
            ctx.beginPath();
            ctx.moveTo(x, goal.y);
            ctx.lineTo(x, goal.y + goal.h);
            ctx.stroke();
          }
          for (let y = goal.y; y <= goal.y + goal.h; y += 25) {
            ctx.beginPath();
            ctx.moveTo(goal.x, y);
            ctx.lineTo(goal.x + goal.w, y);
            ctx.stroke();
          }
        }
        ctx.strokeStyle = perf ? "#102027" : "#ffffff";
        ctx.lineWidth = 9;
        ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
        // corner bonus zones
        if (!perf) {
          ctx.fillStyle = "rgba(255,213,79,0.16)";
          for (const [cx, cy] of [
            [goal.x, goal.y], [goal.x + goal.w - 90, goal.y],
            [goal.x, goal.y + goal.h - 70],
            [goal.x + goal.w - 90, goal.y + goal.h - 70],
          ] as const) ctx.fillRect(cx, cy, 90, cy === goal.y ? 80 : 70);
        }
        // keeper (fox with gloves, dives sideways)
        const dive = s.phase === "flight"
          ? Math.max(-1, Math.min(1, (s.keeperX - W / 2) / 165)) : 0;
        ctx.save();
        ctx.translate(s.keeperX, s.keeperY);
        ctx.rotate(dive * 0.85);
        ctx.fillStyle = perf ? "#102027" : "#1565c0";
        ctx.beginPath();
        ctx.ellipse(0, 26, 27, 42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -26, 23, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#102027" : "#f4a259";
        ctx.fill();
        ctx.fillStyle = perf ? "#102027" : "#e65100";
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sgn * 18, -40);
          ctx.lineTo(sgn * 28, -64);
          ctx.lineTo(sgn * 5, -48);
          ctx.closePath();
          ctx.fill();
        }
        // arms + gloves reach toward the dive
        ctx.strokeStyle = perf ? "#102027" : "#1565c0";
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        for (const sgn of [-1, 1]) {
          const reach = s.phase === "flight" && Math.sign(dive) === sgn ? 74 : 48;
          ctx.beginPath();
          ctx.moveTo(sgn * 20, 6);
          ctx.lineTo(sgn * reach, -22);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sgn * (reach + 8), -26, 14, 0, Math.PI * 2);
          ctx.fillStyle = perf ? "#102027" : "#ffd54f";
          ctx.fill();
        }
        ctx.restore();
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
        }
        // ball: at the spot, then flying to the aim
        const spotX = W / 2;
        const spotY = H - 46;
        let bx = spotX;
        let by = spotY;
        let br = 21;
        if (s.phase === "flight") {
          const t = s.ballT;
          bx = spotX + (s.aimX - spotX) * t;
          by = spotY + (s.aimY - spotY) * Math.pow(t, 1.2);
          br = 21 - t * 8;
        }
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = perf ? "#102027" : "#37474f";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = perf ? "#102027" : "#263238";
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.36, 0, Math.PI * 2);
        ctx.fill();
        // power meter
        if (s.phase === "power" || s.phase === "flight") {
          const mx = 130;
          const mw = W - 260;
          ctx.fillStyle = perf ? "#eceff1" : "rgba(0,0,0,0.5)";
          ctx.fillRect(mx, H - 24, mw, 16);
          const grad = perf ? "#e65100" : "#69f0ae";
          ctx.fillStyle = s.powerVal > 94 ? "#e53935" : grad;
          ctx.fillRect(mx, H - 24, (mw * s.powerVal) / 100, 16);
          ctx.fillStyle = perf ? "#102027" : "#ffd54f";
          ctx.fillRect(mx + mw * 0.7, H - 28, 3, 24);
          ctx.fillRect(mx + mw * 0.92, H - 28, 3, 24);
        }
        drawFx(ctx, s.parts, s.popups, dt);
        ctx.restore();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aimAt = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = sRef.current;
    if (s.phase !== "aim") return;
    s.aimX = ((clientX - rect.left) / rect.width) * W;
    s.aimY = ((clientY - rect.top) / rect.height) * H;
    s.hasAim = true;
    setMsg("狙いを決めた。パワーボタンでメーターを始めて、もう一度押して蹴ろう");
  };
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>PK対決 {hud.kick}/8本</span>
        <span>ゴール {hud.goals}</span>
        <span>得点 {hud.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="PK対決の画面。ゴールの狙う場所をタップして、パワーボタンで蹴る"
        onPointerDown={(e) => aimAt(e.clientX, e.clientY)}
      />
      <div className="mt-2 flex justify-center">
        <button
          type="button"
          aria-label="パワーメーターを始める、または止めて蹴る"
          className={`rounded-2xl bg-[#2e7d32] px-8 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[24px]" : "text-[22px]"}`}
          onPointerDown={() =>
            (sRef.current as unknown as { shoot?: () => void }).shoot?.()}
        >
          パワー／蹴る！
        </button>
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// ---------- 星屑ボクシング ----------

export function BoxingGame({ light, perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ me: 100, cpu: 100, time: 60 });
  const [msg, setMsg] = useState("相手の拳が光ったら反対側へよけよう");
  const doneRef = useRef(false);
  const sRef = useRef({
    meHp: 100, cpuHp: 100, dealt: 0, combo: 0,
    phase: "idle" as "idle" | "telegraph" | "punch" | "open" | "stagger",
    phaseAt: 0, side: -1, dodged: false, myPunchAt: -9999,
    end: 0, shake: 0, flashRed: 0,
    parts: [] as Particle[], popups: [] as Popup[],
  });

  useEffect(() => {
    const s = sRef.current;
    s.phaseAt = performance.now();
    s.end = performance.now() + 60000;
    const telegraphSec = 0.55 + power * 0.04;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.cpuHp <= 0 || (s.meHp > 0 && s.dealt >= 100 - s.meHp);
      const score = Math.round(s.dealt * 8) +
        (s.cpuHp <= 0 ? 500 : win ? 250 : 0) +
        Math.max(0, Math.round(s.meHp)) * 3;
      onFinish(score, Math.min(1, score / 1500),
        `${note} 与ダメージ${Math.round(s.dealt)} ${score}点`);
    };
    const act = (action: "left" | "right" | "punch") => {
      const now = performance.now();
      if (doneRef.current) return;
      if (action === "punch") {
        if (now - s.myPunchAt < 320) return;
        s.myPunchAt = now;
        if (s.phase === "open" || s.phase === "stagger") {
          const dmg = 9 + power + Math.min(6, s.combo);
          s.cpuHp -= dmg;
          s.dealt += dmg;
          s.combo += 1;
          s.shake = 7;
          if (!light) burst(s.parts, W / 2, 150, "#ffd54f", 30, 340);
          s.popups.push({
            x: W / 2, y: 120, size: 44,
            text: `カウンター！ ${dmg}`, color: "#ffd54f", life: 0,
          });
          setMsg(s.cpuHp <= 0 ? "KO！！" : "当たった！もう一発いける");
          if (s.cpuHp <= 0) {
            s.phase = "stagger";
            s.phaseAt = now;
            window.setTimeout(() => finish("ボクシングKO勝ち"), 900);
          } else if (s.phase === "open") {
            s.phase = "stagger";
            s.phaseAt = now;
          }
        } else if (s.phase === "telegraph") {
          // punching into the wind-up: small chip, resets combo
          const dmg = 3 + Math.floor(power / 2);
          s.cpuHp -= dmg;
          s.dealt += dmg;
          s.combo = 0;
          s.popups.push({
            x: W / 2, y: 120, size: 34,
            text: `ガードの上から ${dmg}`, color: "#b0bec5", life: 0,
          });
          setMsg("ガードされた。よけてから殴ろう");
          if (s.cpuHp <= 0) window.setTimeout(() => finish("ボクシングKO勝ち"), 700);
        } else {
          setMsg("まだ届かない。相手の攻撃をよけよう");
        }
        return;
      }
      // dodge: punch comes from s.side, dodge to the other side
      if (s.phase === "telegraph" || s.phase === "punch") {
        const need = s.side === -1 ? "right" : "left";
        if (action === need) {
          s.dodged = true;
          s.phase = "open";
          s.phaseAt = now;
          s.popups.push({
            x: W / 2, y: 300, size: 40,
            text: "よけた！今だ！", color: "#69f0ae", life: 0,
          });
          setMsg("よけた！パンチで反撃！");
        } else {
          setMsg("そっちは拳が来る側！");
        }
      }
    };
    (s as unknown as { act: typeof act }).act = act;
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const left = Math.max(0, (s.end - now) / 1000);
      if (left <= 0 && !doneRef.current) { finish("ボクシング判定"); return; }
      const phaseT = (now - s.phaseAt) / 1000;
      if (!doneRef.current) {
        if (s.phase === "idle" && phaseT > 0.55 + Math.random() * 0.4) {
          s.phase = "telegraph";
          s.phaseAt = now;
          s.side = Math.random() < 0.5 ? -1 : 1;
          s.dodged = false;
          setMsg(s.side === -1 ? "左の拳が光った！右へよけろ" : "右の拳が光った！左へよけろ");
        } else if (s.phase === "telegraph" && phaseT > telegraphSec) {
          s.phase = "punch";
          s.phaseAt = now;
          if (!s.dodged) {
            const dmg = 11 + Math.floor(Math.random() * 5);
            s.meHp -= dmg;
            s.combo = 0;
            s.shake = 11;
            s.flashRed = 1;
            if (!light) burst(s.parts, W / 2, 320, "#ef5350", 30, 320);
            s.popups.push({
              x: W / 2, y: 330, size: 46,
              text: `もらった！ -${dmg}`, color: "#ef9a9a", life: 0,
            });
            setMsg("パンチをもらった…");
            if (s.meHp <= 0) {
              window.setTimeout(() => finish("ボクシングKO負け"), 800);
            }
          }
        } else if (s.phase === "punch" && phaseT > 0.42) {
          s.phase = "idle";
          s.phaseAt = now;
        } else if (s.phase === "open" && phaseT > 0.95) {
          s.phase = "idle";
          s.phaseAt = now;
          s.combo = 0;
          setMsg("チャンスを逃した…");
        } else if (s.phase === "stagger" && phaseT > 0.8 && s.cpuHp > 0) {
          s.phase = "idle";
          s.phaseAt = now;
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
          const g = ctx.createRadialGradient(W / 2, 150, 60, W / 2, 210, 520);
          g.addColorStop(0, "#37474f");
          g.addColorStop(0.6, "#10243e");
          g.addColorStop(1, "#060d1a");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          // spotlight cone
          ctx.fillStyle = "rgba(255,248,225,0.10)";
          ctx.beginPath();
          ctx.moveTo(W / 2 - 60, 0);
          ctx.lineTo(W / 2 + 60, 0);
          ctx.lineTo(W / 2 + 260, H);
          ctx.lineTo(W / 2 - 260, H);
          ctx.closePath();
          ctx.fill();
          if (!light) {
            for (let i = 0; i < 60; i++) {
              ctx.fillStyle = ["#f4ecd8", "#90caf9", "#ffe082"][i % 3] as string;
              ctx.globalAlpha = 0.4;
              ctx.beginPath();
              ctx.arc((i * 113) % W, 12 + ((i * 23) % 40), 3, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
        }
        // ring floor + ropes
        ctx.fillStyle = perf ? "#eceff1" : "#455a64";
        ctx.fillRect(40, H - 92, W - 80, 62);
        ctx.strokeStyle = perf ? "#102027" : "#eceff1";
        ctx.lineWidth = 3;
        ctx.strokeRect(40, H - 92, W - 80, 62);
        for (const ry of [H - 210, H - 168, H - 126]) {
          ctx.strokeStyle = perf ? "#b0bec5" : "rgba(239,83,80,0.75)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(34, ry);
          ctx.lineTo(W - 34, ry);
          ctx.stroke();
        }
        for (const rx of [34, W - 34]) {
          ctx.fillStyle = perf ? "#102027" : "#c62828";
          ctx.fillRect(rx - 9, H - 232, 18, 202);
        }
        // opponent fox, centre stage
        const cx = W / 2;
        const bounce = perf ? 0 : Math.sin(now / 180) * 5;
        const stagger = s.phase === "stagger" || s.phase === "open"
          ? Math.sin(now / 60) * 4 : 0;
        const cy = 196 + bounce;
        ctx.save();
        ctx.translate(cx + stagger, cy);
        if (s.cpuHp <= 0) ctx.rotate(0.5);
        // body
        ctx.fillStyle = perf ? "#102027" : "#6a1b9a";
        ctx.beginPath();
        ctx.ellipse(0, 78, 58, 74, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = perf ? "#102027" : "#f4a259";
        ctx.beginPath();
        ctx.ellipse(0, 96, 34, 48, 0, 0, Math.PI * 2);
        ctx.fill();
        // head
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
        }
        // muzzle + eyes (dizzy when open)
        ctx.fillStyle = perf ? "#ffffff" : "#fff3e0";
        ctx.beginPath();
        ctx.ellipse(0, -8, 24, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = perf ? "#ffffff" : "#263238";
        ctx.font = "900 26px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.phase === "open" || s.phase === "stagger" ? "× ×" : "• •", 0, -30);
        // gloves: telegraph side glows and pulls back,
        // punch side lunges at the camera
        for (const sgn of [-1, 1]) {
          let gx = sgn * 86;
          let gy = 30;
          let gr = 34;
          if (s.phase === "telegraph" && s.side === sgn) {
            gx = sgn * 112;
            gy = 6;
            gr = 38;
          }
          if (s.phase === "punch" && s.side === sgn) {
            gx = sgn * 40;
            gy = 118;
            gr = 62;
          }
          if (s.phase === "open" || s.phase === "stagger") {
            gx = sgn * 96;
            gy = 84;
          }
          const glow = s.phase === "telegraph" && s.side === sgn;
          if (glow && !perf) {
            ctx.fillStyle = `rgba(255,213,79,${0.45 + Math.sin(now / 60) * 0.25})`;
            ctx.beginPath();
            ctx.arc(gx, gy, gr + 18, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          if (perf) ctx.fillStyle = glow ? "#e65100" : "#102027";
          else {
            const rg = ctx.createRadialGradient(
              gx - gr * 0.35, gy - gr * 0.4, gr * 0.2, gx, gy, gr);
            rg.addColorStop(0, "#ffcdd2");
            rg.addColorStop(0.4, "#e53935");
            rg.addColorStop(1, "#8e0000");
            ctx.fillStyle = rg;
          }
          ctx.fill();
          ctx.fillStyle = perf ? "#ffffff" : "#fff8e1";
          ctx.font = `900 ${Math.round(gr * 0.8)}px sans-serif`;
          ctx.fillText("★", gx, gy + gr * 0.3);
        }
        ctx.restore();
        if (s.flashRed > 0 && !perf) {
          ctx.fillStyle = `rgba(198,40,40,${s.flashRed * 0.28})`;
          ctx.fillRect(0, 0, W, H);
          s.flashRed = Math.max(0, s.flashRed - dt * 2.4);
        }
        drawFx(ctx, s.parts, s.popups, dt);
        ctx.restore();
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          me: Math.max(0, Math.round(s.meHp)),
          cpu: Math.max(0, Math.round(s.cpuHp)),
          time: Math.ceil(left),
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") act("left");
      if (e.key === "ArrowRight") act("right");
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        act("punch");
      }
    };
    window.addEventListener("keydown", down);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = (a: "left" | "right" | "punch") =>
    (sRef.current as unknown as { act?: (x: typeof a) => void }).act?.(a);
  const hpBar = (v: number, color: string) => (
    <span className={`inline-block h-4 w-28 overflow-hidden rounded-full align-middle ${perf ? "bg-[#cfd8dc]" : "bg-white/20"}`}>
      <span className="block h-full rounded-full" style={{ width: `${v}%`, background: color }} />
    </span>
  );
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        <span>ボクシング 残り{hud.time}秒</span>
        <span>あなた {hpBar(hud.me, "#69f0ae")} {hud.me}</span>
        <span>相手 {hpBar(hud.cpu, "#ef5350")} {hud.cpu}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ボクシングの画面。光った拳の反対側へよけて、パンチで反撃する"
      />
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button type="button" aria-label="左へよける" className={btnCls(perf)}
          onPointerDown={() => act("left")}>◀ 左へ</button>
        <button type="button" aria-label="パンチする"
          className={`rounded-2xl bg-[#c62828] px-4 py-3 font-black text-white active:scale-[0.97] ${perf ? "text-[24px]" : "text-[22px]"}`}
          onPointerDown={() => act("punch")}>パンチ！</button>
        <button type="button" aria-label="右へよける" className={btnCls(perf)}
          onPointerDown={() => act("right")}>右へ ▶</button>
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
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
        if (s.keys.has("left")) s.vx -= steer * 2.4 * dt;
        if (s.keys.has("right")) s.vx += steer * 2.4 * dt;
        if (s.targetX >= 0) {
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
          s.score += 300;
          s.popups.push({
            x: W / 2, y: 160, size: 52,
            text: "完走！ +300", color: "#ffd54f", life: 0,
          });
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
  const [msg, setMsg] = useState("重ならない4桁を入れて当てよう。CPUも同時に当てに来る");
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
      : `CPUが先に当てた… 答えは${sRef.current.secret.join("")}`);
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
      setMsg(`ヒント：${s.secret[0]}が1桁目にある。CPUが考えている…`);
    } else {
      setMsg(`${fb.hit}ヒット ${fb.blow}ブロー。CPUが考えている…`);
    }
    setCpuState((v) => ({ ...v, thinking: true }));
    window.setTimeout(() => {
      if (doneRef.current) return;
      // CPU solver: picks a candidate consistent with all
      // feedback so far; gear makes it hesitate sometimes
      const hesitate = Math.random() < 0.22 + Math.min(0.42, power * 0.06);
      if (!hesitate && s.candidates.length > 0) {
        const pick = s.candidates[
          Math.floor(Math.random() * s.candidates.length)] as number[];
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
        setMsg(`CPUは${s.cpuGuesses}回目で最大${s.cpuBestHit}ヒットまで来た。あなたの番`);
      } else {
        setMsg("CPUが迷っている。今のうちに当てよう");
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
        <span>CPU {cpuState.guesses}回・最大{cpuState.bestHit}ヒット{cpuState.thinking ? "・考え中" : ""}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-2 max-w-[560px] rounded-3xl p-4 ${
          perf ? "bg-[#eceff1]" : "bg-gradient-to-b from-[#263238] to-[#102027] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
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
