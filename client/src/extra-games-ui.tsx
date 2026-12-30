// 遊び広場 third shelf: ブロック崩し, スネーク,
// ブロック落とし, 宝石そろえ, ダーツ, 卓球,
// シューティング, 計算バトル and ダイスポーカー —
// same plaza rules as the rest (entry fee in, prize by
// score out, coin-bought gear helps a little and
// survives rebirth, rival match + rating on top). All
// inside the one stall, so the hall never gets denser.
// Canvas games draw flat shapes; 軽量/パフォーマンス
// keeps a plain background and big text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmtShort } from "./game";
import { longGapShiftMs, stageFinish } from "./mini-stage";
import type { CardGameProps } from "./cards-ui";
import {
PONG_OPPONENTS, PONG_SHIN_SCORE_DIVISOR, PONG_SHIN_SHARD_MUL,
PONG_UPGRADES, pongConvertScore, pongHarvestMul, pongReadSec,
pongShardGain, pongSpeed, pongStreakScore, pongStreakShardBonus,
pongUpgradeCost,
pongUpgradeText, type PongOpponentDef,
} from "./play";
import {
createPongMatch, stepPong, type PongShot, type PongState,
} from "./pong-core";

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[1.25rem] text-[#102027]"
          : "mini-hud bg-white/12 text-[1.125rem] text-white"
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
        props.perf ? "text-[1.25rem] text-[#102027]" : "mini-msg text-[1.125rem] text-white"
      }`}
      role="status"
    >
      {props.children}
    </p>
  );
}

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf
      ? "bg-[#102027] text-[1.3125rem] text-white"
      : "bg-white/15 text-[1.1875rem] text-white"
  }`;

const W = 720;
const H = 420;

// ---------- 星屑ブロック崩し ----------

interface Brick { x: number; y: number; w: number; h: number; hp: number; pts: number; color: string }

export function BreakoutGame({ perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: 60, lives: 3, level: 1 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    paddleX: W / 2, ballX: W / 2, ballY: H - 60, vx: 210, vy: -300,
    bricks: [] as Brick[], score: 0, lives: 3, level: 1,
    end: 0, keys: new Set<string>(),
  });

  useEffect(() => {
    const s = stateRef.current;
    const paddleW = Math.min(300, 104 + power * 18);
    const speedMul = Math.max(0.5, 1 - power * 0.05);
    const makeBricks = () => {
      const colors = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5"];
      s.bricks = [];
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < 8; col++)
          s.bricks.push({
            x: 36 + col * 82, y: 44 + row * 34, w: 74, h: 26,
            hp: row === 0 ? 2 : 1, pts: 50 - row * 10,
            color: colors[row] as string,
          });
    };
    makeBricks();
    s.end = performance.now() + 60000;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1500), note);
    };
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      // cg-round71: a long blank shifts the deadline
      s.end += longGapShiftMs(last, now);
      last = now;
      const left = Math.max(0, (s.end - now) / 1000);
      if (left <= 0) { finish(`ブロック崩し ${s.score}点（${s.level}面まで）`); return; }
      if (s.keys.has("left")) s.paddleX -= 560 * dt;
      if (s.keys.has("right")) s.paddleX += 560 * dt;
      s.paddleX = Math.max(paddleW / 2, Math.min(W - paddleW / 2, s.paddleX));
      s.ballX += s.vx * dt * speedMul;
      s.ballY += s.vy * dt * speedMul;
      if (s.ballX < 12) { s.ballX = 12; s.vx = Math.abs(s.vx); }
      if (s.ballX > W - 12) { s.ballX = W - 12; s.vx = -Math.abs(s.vx); }
      if (s.ballY < 12) { s.ballY = 12; s.vy = Math.abs(s.vy); }
      const paddleY = H - 34;
      if (
        s.vy > 0 && s.ballY > paddleY - 12 && s.ballY < paddleY + 16 &&
        Math.abs(s.ballX - s.paddleX) < paddleW / 2 + 10
      ) {
        const off = (s.ballX - s.paddleX) / (paddleW / 2);
        const sp = Math.min(560, Math.hypot(s.vx, s.vy) * 1.015);
        s.vx = off * sp * 0.85;
        s.vy = -Math.sqrt(Math.max(120 * 120, sp * sp - s.vx * s.vx));
        s.ballY = paddleY - 13;
      }
      for (const b of s.bricks) {
        if (b.hp <= 0) continue;
        if (
          s.ballX > b.x - 10 && s.ballX < b.x + b.w + 10 &&
          s.ballY > b.y - 10 && s.ballY < b.y + b.h + 10
        ) {
          b.hp -= 1;
          if (b.hp <= 0) s.score += b.pts;
          const fromSide =
            s.ballX < b.x || s.ballX > b.x + b.w;
          if (fromSide) s.vx = -s.vx; else s.vy = -s.vy;
          break;
        }
      }
      if (s.bricks.every((b) => b.hp <= 0)) {
        s.level += 1;
        s.score += 200;
        makeBricks();
        s.ballX = W / 2; s.ballY = H - 80;
        s.vx = 210 + s.level * 25; s.vy = -320 - s.level * 25;
      }
      if (s.ballY > H + 16) {
        s.lives -= 1;
        if (s.lives <= 0) { finish(`ブロック崩し ${s.score}点（ボール切れ）`); return; }
        s.ballX = s.paddleX; s.ballY = H - 70;
        s.vx = 200; s.vy = -300;
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#10243e";
        ctx.fillRect(0, 0, W, H);
        for (const b of s.bricks) {
          if (b.hp <= 0) continue;
          ctx.fillStyle = b.color;
          ctx.globalAlpha = b.hp === 2 ? 1 : 0.82;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.globalAlpha = 1;
          if (b.hp === 2) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "900 17px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("★", b.x + b.w / 2, b.y + 19);
          }
        }
        ctx.fillStyle = perf ? "#102027" : "#ffd54f";
        ctx.fillRect(s.paddleX - paddleW / 2, paddleY, paddleW, 16);
        ctx.beginPath();
        ctx.arc(s.ballX, s.ballY, 11, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#e65100" : "#ffffff";
        ctx.fill();
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ score: s.score, time: Math.ceil(left), lives: s.lives, level: s.level });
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
    const onBlur = () => s.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.paddleX = ((clientX - rect.left) / rect.width) * W;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ブロック崩し 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>{hud.level}面</span>
        <span>ボール残り {hud.lives}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ブロック崩しの画面。指やマウスでバーを左右に動かす"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX); }}
      />
      <div className="mt-2 flex justify-center gap-3">
        <button type="button" aria-label="バーを左へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("left")}
          onPointerUp={() => stateRef.current.keys.delete("left")}
          onPointerLeave={() => stateRef.current.keys.delete("left")}
          onPointerCancel={() => stateRef.current.keys.delete("left")}>◀ 左</button>
        <button type="button" aria-label="バーを右へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("right")}
          onPointerUp={() => stateRef.current.keys.delete("right")}
          onPointerLeave={() => stateRef.current.keys.delete("right")}
          onPointerCancel={() => stateRef.current.keys.delete("right")}>右 ▶</button>
      </div>
      <Msg perf={perf}>バーの端で返すと角度が変わる。★ブロックは2回当てる</Msg>
    </div>
  );
}

// ---------- 星屑スネーク ----------

export function SnakeGame({ perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, len: 4, time: 90 });
  const doneRef = useRef(false);
  const COLS = 24;
  const ROWS = 15;
  const stateRef = useRef({
    body: [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }],
    dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 },
    foods: [] as { x: number; y: number; gold: boolean }[],
    score: 0, eaten: 0, start: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now();
    const foodCount = power >= 3 ? 2 : 1;
    const spawnFood = () => {
      for (let tries = 0; tries < 80; tries++) {
        const x = Math.floor(Math.random() * COLS);
        const y = Math.floor(Math.random() * ROWS);
        if (s.body.some((b) => b.x === x && b.y === y)) continue;
        if (s.foods.some((f) => f.x === x && f.y === y)) continue;
        s.foods.push({ x, y, gold: Math.random() < 0.16 + power * 0.025 });
        return;
      }
    };
    while (s.foods.length < foodCount) spawnFood();
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1200), note);
    };
    let tickMs = 165;
    let timer = 0;
    const draw = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      const cw = W / COLS;
      const ch = H / ROWS;
      ctx.fillStyle = perf ? "#ffffff" : "#0d2b1d";
      ctx.fillRect(0, 0, W, H);
      if (perf) {
        ctx.strokeStyle = "#cfd8dc";
        ctx.strokeRect(1, 1, W - 2, H - 2);
      }
      for (const f of s.foods) {
        ctx.fillStyle = f.gold ? "#f9a825" : "#ffd54f";
        ctx.font = `900 ${Math.round(ch * 0.95)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("★", f.x * cw + cw / 2, f.y * ch + ch * 0.85);
      }
      s.body.forEach((b, i) => {
        ctx.fillStyle = i === 0 ? "#2e7d32" : "#66bb6a";
        const pad = i === 0 ? 1 : 3;
        ctx.fillRect(b.x * cw + pad, b.y * ch + pad, cw - pad * 2, ch - pad * 2);
        if (i === 0) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(b.x * cw + cw / 2, b.y * ch + ch / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };
    draw();
    const step = () => {
      const elapsed = (performance.now() - s.start) / 1000;
      if (elapsed >= 90) { finish(`スネーク ${s.score}点（90秒生き残った）`); return; }
      s.dir = s.nextDir;
      const head = s.body[0] as { x: number; y: number };
      const nx = head.x + s.dir.x;
      const ny = head.y + s.dir.y;
      if (
        nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS ||
        s.body.some((b) => b.x === nx && b.y === ny)
      ) {
        finish(`スネーク ${s.score}点（星${s.eaten}個・長さ${s.body.length}）`);
        return;
      }
      s.body.unshift({ x: nx, y: ny });
      const fi = s.foods.findIndex((f) => f.x === nx && f.y === ny);
      if (fi >= 0) {
        const food = s.foods[fi] as { gold: boolean };
        s.score += (food.gold ? 150 : 50) + power * 8;
        s.eaten += 1;
        s.foods.splice(fi, 1);
        spawnFood();
        tickMs = Math.max(82, tickMs - 3);
      } else {
        s.body.pop();
        s.score += 1; // surviving pays a little
      }
      setHud({ score: s.score, len: s.body.length, time: Math.max(0, 90 - Math.floor(elapsed)) });
      draw();
      timer = window.setTimeout(step, tickMs);
    };
    timer = window.setTimeout(step, tickMs);
    const key = (e: KeyboardEvent) => {
      const map: Record<string, { x: number; y: number }> = {
        ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
      };
      const d = map[e.key];
      if (d) turn(d.x, d.y);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const turn = (x: number, y: number) => {
    const s = stateRef.current;
    if (s.dir.x === -x && s.dir.y === -y) return; // no U-turn
    s.nextDir = { x, y };
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>スネーク 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>長さ {hud.len}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full rounded-2xl"
        role="img"
        aria-label="スネークの画面。星を食べて伸びるヘビ"
      />
      <div className="mx-auto mt-2 grid max-w-[300px] grid-cols-3 gap-2">
        <span />
        <button type="button" aria-label="上へ" className={btnCls(perf)} onClick={() => turn(0, -1)}>▲</button>
        <span />
        <button type="button" aria-label="左へ" className={btnCls(perf)} onClick={() => turn(-1, 0)}>◀</button>
        <button type="button" aria-label="下へ" className={btnCls(perf)} onClick={() => turn(0, 1)}>▼</button>
        <button type="button" aria-label="右へ" className={btnCls(perf)} onClick={() => turn(1, 0)}>▶</button>
      </div>
      <Msg perf={perf}>金の星は150点。壁と自分の体に当たったら終わり</Msg>
    </div>
  );
}

// ---------- 星屑ブロック落とし ----------

const BLOCK_SHAPES: number[][][] = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
];
const BLOCK_COLORS = ["#29b6f6", "#fdd835", "#ab47bc", "#66bb6a", "#ef5350", "#42a5f5", "#ffa726"];

export function BlocksGame({ perf, power, fee, onFinish }: CardGameProps) {
  const COLS = 10;
  const ROWS = 16;
  const [, setVersion] = useState(0);
  const [hud, setHud] = useState({ score: 0, lines: 0, time: 120 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(-1) as number[]),
    shape: 0, cells: [] as { x: number; y: number }[],
    next: Math.floor(Math.random() * 7),
    score: 0, lines: 0, start: 0, over: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now();
    const bump = () => setVersion((v) => v + 1);
    const cellsOf = (shape: number[][], ox: number, oy: number) => {
      const out: { x: number; y: number }[] = [];
      shape.forEach((row, dy) =>
        row.forEach((v, dx) => { if (v) out.push({ x: ox + dx, y: oy + dy }); }));
      return out;
    };
    let curShape: number[][] = [];
    let ox = 3;
    let oy = 0;
    const collides = (cells: { x: number; y: number }[]) =>
      cells.some((c) =>
        c.x < 0 || c.x >= COLS || c.y >= ROWS ||
        (c.y >= 0 && (s.grid[c.y] as number[])[c.x] !== -1));
    const spawn = (): boolean => {
      s.shape = s.next;
      s.next = Math.floor(Math.random() * 7);
      curShape = BLOCK_SHAPES[s.shape] as number[][];
      ox = 3; oy = 0;
      s.cells = cellsOf(curShape, ox, oy);
      return !collides(s.cells);
    };
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      s.over = true;
      onFinish(s.score, Math.min(1, s.score / 1500), note);
    };
    const lock = () => {
      for (const c of s.cells)
        if (c.y >= 0) (s.grid[c.y] as number[])[c.x] = s.shape;
      const kept = s.grid.filter((row) => row.some((v) => v === -1));
      const cleared = ROWS - kept.length;
      while (kept.length < ROWS) kept.unshift(Array(COLS).fill(-1) as number[]);
      s.grid = kept;
      if (cleared > 0) {
        const base = [0, 100, 300, 600, 1000][cleared] ?? 1000;
        s.score += base + cleared * power * 20;
        s.lines += cleared;
      }
      if (!spawn()) finish(`ブロック落とし ${s.score}点（${s.lines}列消した）`);
    };
    const move = (dx: number, dy: number): boolean => {
      const next = cellsOf(curShape, ox + dx, oy + dy);
      if (collides(next)) return false;
      ox += dx; oy += dy; s.cells = next;
      bump();
      return true;
    };
    const rotate = () => {
      const rotated = (curShape[0] as number[]).map((_, i) =>
        curShape.map((row) => row[i] as number).reverse());
      for (const kick of [0, -1, 1, -2, 2]) {
        const next = cellsOf(rotated, ox + kick, oy);
        if (!collides(next)) {
          curShape = rotated; ox += kick; s.cells = next; bump();
          return;
        }
      }
    };
    const drop = () => {
      let dist = 0;
      while (move(0, 1)) dist += 1;
      s.score += dist;
      lock();
      bump();
    };
    actionsRef.current = {
      left: () => move(-1, 0), right: () => move(1, 0),
      down: () => { if (!move(0, 1)) { lock(); bump(); } },
      rotate, drop,
    };
    spawn();
    bump();
    let gravity = 620 + power * 22;
    let timer = 0;
    const step = () => {
      const elapsed = (performance.now() - s.start) / 1000;
      setHud({ score: s.score, lines: s.lines, time: Math.max(0, 120 - Math.floor(elapsed)) });
      if (elapsed >= 120) { finish(`ブロック落とし ${s.score}点（${s.lines}列消した）`); return; }
      if (!move(0, 1)) { lock(); bump(); }
      if (s.over) return;
      gravity = Math.max(260, 620 + power * 22 - elapsed * 3.2);
      timer = window.setTimeout(step, gravity);
    };
    timer = window.setTimeout(step, gravity);
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") actionsRef.current.left();
      else if (e.key === "ArrowRight") actionsRef.current.right();
      else if (e.key === "ArrowDown") actionsRef.current.down();
      else if (e.key === "ArrowUp" || e.key === "x") actionsRef.current.rotate();
      else if (e.key === " ") { e.preventDefault(); actionsRef.current.drop(); }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const actionsRef = useRef({
    left: () => {}, right: () => {}, down: () => {}, rotate: () => {}, drop: () => {},
  });

  const s = stateRef.current;
  const active = new Set(s.cells.map((c) => `${c.x},${c.y}`));
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ブロック落とし 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>消した {hud.lines}列</span>
        <span>次 <span style={{ color: BLOCK_COLORS[s.next] }}>■</span></span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className={`mx-auto mt-2 grid w-fit gap-[2px] rounded-2xl p-2 ${perf ? "bg-[#eceff1]" : "bg-black/30"}`}
        style={{ gridTemplateColumns: `repeat(10, minmax(0, 1fr))` }}
        role="img"
        aria-label="ブロック落としの盤面"
      >
        {s.grid.map((row, y) =>
          row.map((v, x) => {
            const isActive = active.has(`${x},${y}`);
            const color = isActive
              ? BLOCK_COLORS[s.shape]
              : v >= 0 ? BLOCK_COLORS[v] : undefined;
            return (
              <div
                key={`${x}-${y}`}
                className="h-[21px] w-[21px] rounded-[4px] sm:h-[25px] sm:w-[25px]"
                style={{
                  background: color ?? (perf ? "#ffffff" : "rgba(255,255,255,0.07)"),
                }}
              />
            );
          }),
        )}
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" aria-label="左へ動かす" className={btnCls(perf)} onClick={() => actionsRef.current.left()}>◀</button>
        <button type="button" aria-label="右へ動かす" className={btnCls(perf)} onClick={() => actionsRef.current.right()}>▶</button>
        <button type="button" aria-label="回転させる" className={btnCls(perf)} onClick={() => actionsRef.current.rotate()}>回転</button>
        <button type="button" aria-label="1段落とす" className={btnCls(perf)} onClick={() => actionsRef.current.down()}>▼</button>
        <button type="button" aria-label="一気に落とす" className={btnCls(perf)} onClick={() => actionsRef.current.drop()}>落とす</button>
      </div>
      <Msg perf={perf}>横一列をそろえて消そう。まとめて消すほど高得点</Msg>
    </div>
  );
}

// ---------- 星屑宝石そろえ ----------

const GEM_SHAPES = ["★", "●", "▲", "■", "◆"];
const GEM_COLORS = ["#f9a825", "#e53935", "#43a047", "#1e88e5", "#8e24aa"];

export function Match3Game({ perf, power, fee, onFinish }: CardGameProps) {
  const N = 7;
  const duration = 60 + power * 7;
  const [board, setBoard] = useState<number[]>([]);
  const [selected, setSelected] = useState(-1);
  const [hud, setHud] = useState({ score: 0, time: duration, chain: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({ board: [] as number[], score: 0, busy: false, end: 0, bestChain: 0 });

  useEffect(() => {
    const s = stateRef.current;
    const rand = () => Math.floor(Math.random() * 5);
    const findMatches = (b: number[]): Set<number> => {
      const hit = new Set<number>();
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N - 2; x++) {
          const v = b[y * N + x] as number;
          if (v === b[y * N + x + 1] && v === b[y * N + x + 2]) {
            let k = x;
            while (k < N && b[y * N + k] === v) { hit.add(y * N + k); k += 1; }
          }
        }
      for (let x = 0; x < N; x++)
        for (let y = 0; y < N - 2; y++) {
          const v = b[y * N + x] as number;
          if (v === b[(y + 1) * N + x] && v === b[(y + 2) * N + x]) {
            let k = y;
            while (k < N && b[k * N + x] === v) { hit.add(k * N + x); k += 1; }
          }
        }
      return hit;
    };
    const hasMove = (b: number[]): boolean => {
      for (let i = 0; i < N * N; i++) {
        for (const d of [1, N]) {
          const j = i + d;
          if (j >= N * N) continue;
          if (d === 1 && i % N === N - 1) continue;
          const copy = [...b];
          const t = copy[i] as number;
          copy[i] = copy[j] as number;
          copy[j] = t;
          if (findMatches(copy).size > 0) return true;
        }
      }
      return false;
    };
    const freshBoard = (): number[] => {
      for (let attempt = 0; attempt < 60; attempt++) {
        const b = Array.from({ length: N * N }, rand);
        if (findMatches(b).size === 0 && hasMove(b)) return b;
      }
      return Array.from({ length: N * N }, rand);
    };
    s.board = freshBoard();
    setBoard([...s.board]);
    s.end = performance.now() + duration * 1000;
    let lastTick = performance.now();
    const iv = window.setInterval(() => {
      // cg-round71: a long blank shifts the deadline
      const nowMs = performance.now();
      s.end += longGapShiftMs(lastTick, nowMs);
      lastTick = nowMs;
      const left = Math.max(0, (s.end - nowMs) / 1000);
      setHud((h) => ({ ...h, time: Math.ceil(left) }));
      if (left <= 0 && !doneRef.current) {
        doneRef.current = true;
        window.clearInterval(iv);
        onFinish(s.score, Math.min(1, s.score / 1500),
          `宝石そろえ ${s.score}点（最大${s.bestChain}連鎖）`);
      }
    }, 200);
    resolveRef.current = (b: number[]) => {
      let chain = 0;
      const work = [...b];
      const stepResolve = () => {
        const hit = findMatches(work);
        if (hit.size === 0) {
          s.board = hasMove(work) ? work : freshBoard();
          s.busy = false;
          setBoard([...s.board]);
          setHud((h) => ({ ...h, score: s.score, chain: 0 }));
          return;
        }
        chain += 1;
        s.bestChain = Math.max(s.bestChain, chain);
        s.score += hit.size * 20 * chain + power * 9;
        for (let x = 0; x < N; x++) {
          const column: number[] = [];
          for (let y = N - 1; y >= 0; y--)
            if (!hit.has(y * N + x)) column.push(work[y * N + x] as number);
          while (column.length < N) column.push(rand());
          for (let y = N - 1; y >= 0; y--)
            work[y * N + x] = column[N - 1 - y] as number;
        }
        s.board = [...work];
        setBoard([...work]);
        setHud((h) => ({ ...h, score: s.score, chain }));
        window.setTimeout(stepResolve, 260);
      };
      stepResolve();
    };
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const resolveRef = useRef<(b: number[]) => void>(() => {});

  const tap = (i: number) => {
    const s = stateRef.current;
    if (s.busy || doneRef.current) return;
    if (selected < 0) { setSelected(i); return; }
    if (selected === i) { setSelected(-1); return; }
    const adjacent =
      Math.abs((selected % N) - (i % N)) + Math.abs(Math.floor(selected / N) - Math.floor(i / N)) === 1;
    if (!adjacent) { setSelected(i); return; }
    const work = [...s.board];
    const t = work[selected] as number;
    work[selected] = work[i] as number;
    work[i] = t;
    setSelected(-1);
    // a swap that makes no match bounces back
    const probe = [...work];
    let matched = false;
    outer: for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = probe[y * N + x] as number;
        if (x < N - 2 && v === probe[y * N + x + 1] && v === probe[y * N + x + 2]) { matched = true; break outer; }
        if (y < N - 2 && v === probe[(y + 1) * N + x] && v === probe[(y + 2) * N + x]) { matched = true; break outer; }
      }
    if (!matched) {
      s.busy = true;
      setBoard(work);
      window.setTimeout(() => {
        setBoard([...s.board]);
        s.busy = false;
      }, 220);
      return;
    }
    s.busy = true;
    s.board = work;
    setBoard(work);
    window.setTimeout(() => resolveRef.current(work), 160);
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>宝石そろえ 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        {hud.chain > 1 && <span>{hud.chain}連鎖！</span>}
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div
        className="mx-auto mt-2 grid max-w-[420px] grid-cols-7 gap-1.5"
        role="group"
        aria-label="宝石そろえの盤面。宝石をタップして隣と入れ替える"
      >
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label={`宝石${i + 1}（${GEM_SHAPES[v]}）${selected === i ? "・選択中" : ""}`}
            aria-pressed={selected === i}
            className={`flex aspect-square items-center justify-center rounded-xl text-[1.875rem] font-black ${
              perf ? "bg-[#eceff1]" : "bg-white/10"
            } ${selected === i ? "ring-4 ring-[#f9a825]" : ""}`}
            style={{ color: GEM_COLORS[v] }}
            onClick={() => tap(i)}
          >
            {GEM_SHAPES[v]}
          </button>
        ))}
      </div>
      <Msg perf={perf}>宝石をタップして隣と入れ替え、同じ形を3つそろえよう</Msg>
    </div>
  );
}

// ---------- 星屑ダーツ ----------

export function DartsGame({ perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, left: 10, last: -1, streak: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    marks: [] as { x: number; y: number; at: number }[],
    score: 0, start: performance.now(), streak: 0,
  });
  const CX = W / 2;
  const CY = H / 2;

  useEffect(() => {
    const s = stateRef.current;
    const baseSpeed = Math.max(0.3, 1 - power * 0.07);
    let raf = 0;
    const draw = () => { const now = performance.now();
      // each dart thrown makes the aim wander faster
      const speed = baseSpeed * (1 + s.marks.length * 0.09);
      const t = ((now - s.start) / 1000) * speed;
      const aimX = CX + Math.cos(t * 1.9) * 150 * Math.cos(t * 0.53);
      const aimY = CY + Math.sin(t * 2.6) * 128 * Math.sin(t * 0.71 + 1);
      aimRef.current = { x: aimX, y: aimY };
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#263238";
        ctx.fillRect(0, 0, W, H);
        const rings: [number, string][] = [
          [168, "#37474f"], [128, "#eceff1"], [88, "#37474f"],
          [50, "#eceff1"], [20, "#e53935"],
        ];
        for (const [r, color] of rings) {
          ctx.beginPath();
          ctx.arc(CX, CY, r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 19px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("20", CX, CY - 138);
        ctx.fillText("40", CX, CY - 96);
        ctx.fillText("70", CX, CY - 58);
        ctx.fillText("100", CX, CY - 26);
        for (const m of s.marks) {
          const age = (now - m.at) / 1000;
          if (age < 0.45) {
            ctx.beginPath();
            ctx.arc(m.x, m.y, 10 + age * 46, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(253,216,53,${1 - age / 0.45})`;
            ctx.lineWidth = 4;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(m.x, m.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = "#fdd835";
          ctx.fill();
          ctx.strokeStyle = "#263238";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.strokeStyle = "#e65100";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(aimX, aimY, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(aimX - 26, aimY); ctx.lineTo(aimX + 26, aimY);
        ctx.moveTo(aimX, aimY - 26); ctx.lineTo(aimX, aimY + 26);
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const aimRef = useRef({ x: CX, y: CY });

  const throwDart = () => {
    const s = stateRef.current;
    if (doneRef.current || s.marks.length >= 10) return;
    const { x, y } = aimRef.current;
    s.marks.push({ x, y, at: performance.now() });
    const dist = Math.hypot(x - CX, y - CY);
    const pts = dist <= 20 ? 150 : dist <= 50 ? 100 : dist <= 88 ? 70
      : dist <= 128 ? 40 : dist <= 168 ? 20 : 0;
    s.streak = pts >= 100 ? s.streak + 1 : 0;
    const streakBonus = s.streak >= 2 ? (s.streak - 1) * 30 : 0;
    s.score += pts + (pts >= 100 ? power * 8 : 0) + streakBonus;
    setHud({ score: s.score, left: 10 - s.marks.length, last: pts + streakBonus, streak: s.streak });
    if (s.marks.length >= 10) {
      doneRef.current = true;
      window.setTimeout(() => {
        onFinish(s.score, Math.min(1, s.score / 1100),
          `ダーツ ${s.score}点（10本投げた）`);
      }, 650);
    }
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ダーツ 残り{hud.left}本</span>
        <span>得点 {hud.score}</span>
        {hud.last >= 0 && <span>前回 +{hud.last}点</span>}
        {hud.streak >= 2 && <span>{hud.streak}連続100点以上！</span>}
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ダーツの的。照準が真ん中に重なったら投げる"
        onPointerDown={throwDart}
      />
      <div className="mt-2 flex justify-center">
        <button type="button" aria-label="ダーツを投げる" className={btnCls(perf)} onClick={throwDart}>
          投げる！
        </button>
      </div>
      <Msg perf={perf}>照準が真ん中（赤）に重なった瞬間に投げよう。真ん中150点・投げるほど照準が速くなる・100点以上を続けるとボーナス</Msg>
    </div>
  );
}

// ---------- 星屑卓球 ----------
// A real rally on a table with a net: the ball arcs,
// bounces on each side, and carries topspin, backspin
// and side spin. Move the racket left and right, let
// the ball bounce on your side, then swing a drive, a
// cut, a smash or a block into the left or right
// course. Eight named opponents climb in a ladder; each
// has a habit and a weakness to read, and every win
// teaches the beaten opponent. Matches carry home
// 回転の星屑 for permanent upgrades that survive
// rebirth. The match simulation itself lives in
// pong-core.ts; every number shown comes from play.ts.

interface PongProps extends CardGameProps {
  muted: boolean;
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
}

type PongMode = "single" | "streak" | "shin";
const PONG_MODES: {
  id: PongMode; name: string; desc: string;
}[] = [
  { id: "single", name: "一騎打ち",
    desc: "選んだ相手と先に7点勝負。勝てば次の相手と台が開く" },
  { id: "streak", name: "勝ち抜き挑戦",
    desc: "参加費1回で相手を連続対戦。勝つたび切り上げか続行かを選べる。連勝で回転の星屑が増え、倒した相手は全員学習する" },
  { id: "shin", name: "真剣勝負",
    desc: "撃破済みの相手限定。再戦学習が一段進んだ条件で戦い、回転の星屑は1.5倍。得点は正規化される" },
];

const PONG_SHOTS: { shot: PongShot; course: -1 | 0 | 1; label: string; hint: string }[] = [
  { shot: "drive", course: -1, label: "左ドライブ", hint: "上回転で速く左へ" },
  { shot: "drive", course: 1, label: "右ドライブ", hint: "上回転で速く右へ" },
  { shot: "cut", course: -1, label: "左カット", hint: "下回転で低く左へ" },
  { shot: "cut", course: 1, label: "右カット", hint: "下回転で低く右へ" },
  { shot: "smash", course: 0, label: "スマッシュ", hint: "高い球を叩く" },
  { shot: "block", course: 0, label: "ブロック", hint: "安全に返す" },
];

export function PongGame(props: PongProps) {
  const { light, perf, power, fee, muted } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<
    "select" | "match" | "choice">("select");
  const [mode, setMode] = useState<PongMode>("single");
  const [curTier, setCurTier] = useState(1);
  const [matchKey, setMatchKey] = useState(0);
  const [choice, setChoice] = useState<{
    wins: number; shards: number; nextName: string;
  } | null>(null);
  const runRef = useRef({
    mode: "single" as PongMode, wins: 0,
    beaten: [] as number[], scores: [] as number[],
    shards: 0, bestWinSec: 0,
  });
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.pongBestTier + 1)));
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [msg, setMsg] = useState("相手を選んで試合を始めよう");
  const [hud, setHud] = useState({ me: 0, cpu: 0, rally: 0, shards: 0, serve: "あなた" });
  const doneRef = useRef(false);
  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;
  const [spent, setSpent] = useState(0);
  const [bought, setBought] = useState<Record<string, number>>({});
  const baseShardsRef = useRef(props.pongShards);
  const shards = Math.max(0, Math.min(
    props.pongShards, baseShardsRef.current - spent));
  const levels: Record<string, number> = {};
  for (const def of PONG_UPGRADES)
    levels[def.id] = Math.max(
      props.pongUpgrades[def.id] ?? 0, bought[def.id] ?? 0);
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  const unlockedTier = Math.min(8, props.pongBestTier + 1);
  const selOpp = PONG_OPPONENTS[tier - 1] as PongOpponentDef;
  const selWins = props.pongTierWins[String(tier)] ?? 0;
  const selBeaten = tier <= props.pongBestTier;
  const effMode: PongMode =
    mode === "shin" && !selBeaten ? "single" : mode;
  const inputRef = useRef<{ targetX: number; swing?: { shot: PongShot; course: -1 | 0 | 1 } }>(
    { targetX: 0 });
  const matchRef = useRef<PongState | null>(null);
  const fxRef = useRef({
    trail: [] as { x: number; y: number; z: number }[],
    popups: [] as { text: string; color: string; life: number; size: number }[],
    parts: [] as {
      x: number; y: number; z: number;
      vx: number; vy: number; vz: number; life: number; color: string;
    }[],
    rings: [] as {
      x: number; y: number; z: number; life: number; color: string;
    }[],
    mySwingAt: -9, shake: 0,
  });

  const startBout = (boutTier: number) => {
    const up = levelsRef.current;
    const opp = PONG_OPPONENTS[boutTier - 1] as PongOpponentDef;
    const wins = props.pongTierWins[String(boutTier)] ?? 0;
    matchRef.current = createPongMatch(opp, {
      power,
      upgrades: up,
      rematchLv: wins + (runRef.current.mode === "shin" ? 1 : 0),
      readSec: pongReadSec(up["read"] ?? 0),
    });
    fxRef.current.trail = [];
    fxRef.current.popups = [];
    fxRef.current.parts = [];
    fxRef.current.rings = [];
    inputRef.current = { targetX: 0 };
    doneRef.current = false;
    setCurTier(boutTier);
    setMatchKey((k) => k + 1);
    setHud({ me: 0, cpu: 0, rally: 0, shards: 0, serve: "あなた" });
    setMsg(`${opp.title} ${opp.name} との試合。先に7点取ろう。サーブはトスの頂点で打つ`);
    setScreen("match");
  };

  const startMatch = () => {
    runRef.current = {
      mode: effMode, wins: 0, beaten: [], scores: [],
      shards: 0, bestWinSec: 0,
    };
    setChoice(null);
    startBout(tier);
  };

  // 勝ち抜き挑戦の精算: 勝った試合の平均得点に連勝ボーナスを
  // 足す。負けた試合は半分の重みで混ざるので、切り上げずに
  // 負けると得点も下がる
  const settleStreak = () => {
    const run = runRef.current;
    const shards = run.shards + pongStreakShardBonus(run.wins);
    const won = run.scores.slice(0, run.wins);
    const lost = run.scores.slice(run.wins);
    const score = pongStreakScore(
      won, lost.length ? (lost[0] as number) : null);
    const top = run.beaten.length ? Math.max(...run.beaten) : 0;
    props.onPongRun(shards, top, run.bestWinSec, {
      beatenTiers: run.beaten, streakWins: run.wins,
    });
    onFinishRef.current(score, Math.min(1, score / 1100),
      `卓球勝ち抜き挑戦 ${run.wins}連勝` +
      `（回転の星屑+${shards}個） ${score}点`);
  };

  useEffect(() => {
    if (screen !== "match") return;
    const s = matchRef.current;
    if (!s) return;
    const opp = s.opp;
    const runMode = runRef.current.mode;
    const upTotalNow = PONG_UPGRADES.reduce(
      (a, def) => a + (levelsRef.current[def.id] ?? 0), 0);
    const harvestMul = pongHarvestMul(levelsRef.current["harvest"] ?? 0);
    const fx = fxRef.current;
    (window as unknown as Record<string, unknown>).__pong = s;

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
    // generated BGM: a bright plucked groove that
    // quickens with the opponent's tier and the rally.
    // 軽量 keeps bass and kick only; パフォーマンス and
    // the overall mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [98, 0, 98, 0, 110, 0, 98, 0,
        87.3, 0, 87.3, 0, 130.8, 0, 110, 0];
      const arp = [392, 493.9, 587.3, 784, 587.3, 493.9, 440, 587.3];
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
        const bpm = 100 + opp.tier * 4 + Math.min(18, s.rally * 2);
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current) {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.92, 0.08, "triangle");
            if (!light && i % 2 === 0)
              note(arp[(stepIdx >> 1) % 8] as number,
                nextAt, stepDur * 0.8, 0.018, "square");
            if (i % 4 === 0) note(60, nextAt, 0.12, 0.08, "sine");
            if (i % 2 === 1 && !light)
              note(6500, nextAt, 0.03, 0.005, "square");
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
      pongShardGain(opp.tier, win, s.me, s.bestRally,
        s.smashWinners) * harvestMul *
      (runMode === "shin" ? PONG_SHIN_SHARD_MUL : 1));
    let finishAt = 0;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const win = s.winner === "me";
      let score = pongConvertScore(
        s.me, s.cpu, opp.tier, s.bestRally, s.smashWinners,
        upTotalNow, power);
      if (runMode === "shin")
        score = Math.round(score / PONG_SHIN_SCORE_DIVISOR);
      const gain = shardsNow(win);
      if (runMode === "streak") {
        const run = runRef.current;
        run.scores.push(score);
        run.shards += gain;
        if (win && (run.bestWinSec <= 0 ||
          Math.round(s.time) < run.bestWinSec))
          run.bestWinSec = Math.round(s.time);
        if (win) {
          run.wins += 1;
          run.beaten.push(opp.tier);
          if (opp.tier < 8) {
            const next = PONG_OPPONENTS[opp.tier] as
              PongOpponentDef;
            setChoice({
              wins: run.wins,
              shards: run.shards + pongStreakShardBonus(run.wins),
              nextName: `${next.title} ${next.name}`,
            });
            setScreen("choice");
            return;
          }
        }
        settleStreak();
        return;
      }
      props.onPongRun(gain, win ? opp.tier : 0,
        win ? Math.round(s.time) : 0,
        runMode === "shin" && win
          ? { shinTier: opp.tier } : undefined);
      onFinishRef.current(score, Math.min(1, score / 1100),
        `卓球 ${runMode === "shin" ? "真剣勝負 " : ""}${opp.title} ${opp.name} に ${s.me}-${s.cpu} で${win ? "勝ち" : "負け"}（最長ラリー${s.bestRally}・回転の星屑+${gain}個・${score}点）`);
    };

    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      const input = inputRef.current;
      const events = stepPong(s, dt, {
        racketTargetX: input.targetX,
        swing: input.swing,
      });
      input.swing = undefined;
      for (const e of events) {
        if (e.kind === "hit" || e.kind === "serve") {
          if (e.who === "me") fx.mySwingAt = s.time;
          if (!perf && !light) {
            fx.rings.push({
              x: s.ball.x, y: s.ball.y, z: s.ball.z, life: 0,
              color: e.shot === "smash" ? "#ffd54f" :
                e.shot === "cut" ? "#64b5f6" : "#fff8e1",
            });
            if (e.shot === "smash")
              for (let i = 0; i < 10; i++)
                fx.parts.push({
                  x: s.ball.x, y: s.ball.y, z: s.ball.z,
                  vx: (Math.random() - 0.5) * 1.6,
                  vy: (Math.random() - 0.5) * 1.6,
                  vz: Math.random() * 1.4,
                  life: 0, color: "#ffd54f",
                });
          }
          const base = e.shot === "smash" ? 220 :
            e.shot === "drive" ? 520 :
            e.shot === "cut" ? 340 : 430;
          tone(base, 0.07, e.shot === "smash" ? 0.11 : 0.06,
            "square", base * 0.6);
          noise(0.04, 0.025, 2600);
          if (e.text)
            fx.popups.push({ text: e.text, color: "#ffd54f", life: 0, size: 34 });
          if (e.kind === "hit" && s.rally >= 8 && s.rally % 4 === 0)
            fx.popups.push({
              text: `${s.rally}ラリー！`, color: "#80deea", life: 0, size: 30,
            });
        } else if (e.kind === "bounce") {
          tone(1150, 0.035, 0.02, "sine");
        } else if (e.kind === "net") {
          tone(160, 0.16, 0.06, "sawtooth", 90);
        } else if (e.kind === "whiff") {
          fx.mySwingAt = s.time;
          noise(0.09, 0.03, 900);
          setMsg("空振り。球が自分の台で跳ねてから打とう");
        } else if (e.kind === "let") {
          setMsg("ネットイン。サーブを打ち直そう");
        } else if (e.kind === "point") {
          const mine = e.who === "me";
          if (!perf && !light)
            for (let i = 0; i < (mine ? 16 : 8); i++)
              fx.parts.push({
                x: s.ball.x, y: s.ball.y, z: Math.max(0.1, s.ball.z),
                vx: (Math.random() - 0.5) * 2.2,
                vy: (Math.random() - 0.5) * 2.2,
                vz: 0.6 + Math.random() * 1.6,
                life: 0,
                color: mine ? "#a5d6a7" : "#ef9a9a",
              });
          fx.popups.push({
            text: e.text ?? "", life: 0, size: 42,
            color: mine ? "#a5d6a7" : "#ef9a9a",
          });
          if (!perf) fx.shake = mine ? 5 : 3;
          if (mine) {
            tone(659, 0.12, 0.07); tone(880, 0.16, 0.07);
            noise(0.25, 0.03, 1800);
          } else tone(330, 0.2, 0.06, "triangle", 220);
          setMsg(`${e.text ?? ""} あなた ${s.me} - ${s.cpu} ${opp.name}`);
        }
      }
      if (s.phase === "serveMe" && s.phaseT < dt * 2)
        setMsg("サーブ。トスの頂点で打球ボタンを押そう");
      if (s.phase === "done" && finishAt === 0)
        finishAt = now + 1300;
      if (finishAt > 0 && now >= finishAt) { finish(); return; }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawPong(ctx, s, fx, perf, light);
      if (now - lastHud > 180) {
        lastHud = now;
        setHud({
          me: s.me, cpu: s.cpu, rally: s.rally,
          shards: shardsNow(s.me > s.cpu),
          serve: s.server === "me" ? "あなた" : opp.name,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft")
        inputRef.current.swing = { shot: "drive", course: -1 };
      else if (e.key === "ArrowRight")
        inputRef.current.swing = { shot: "drive", course: 1 };
      else if (e.key === "ArrowDown")
        inputRef.current.swing = { shot: "cut", course: 0 };
      else if (e.key === "ArrowUp")
        inputRef.current.swing = { shot: "smash", course: 0 };
      else if (e.key === " ")
        inputRef.current.swing = { shot: "block", course: 0 };
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", down);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
      const w = window as unknown as Record<string, unknown>;
      if (w.__pong === s) delete w.__pong;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, matchKey]);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((clientX - rect.left) / rect.width) * W;
    inputRef.current.targetX =
      Math.max(-1.25, Math.min(1.25, (px - W / 2) / 305));
  };

  if (screen === "select") {
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>星屑卓球</span>
          <span>回転の星屑 {shards}個</span>
          <span>参加費 {fmtShort(fee)}枚</span>
        </Hud>
        <p className={`mt-2 font-black ${perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9688rem] text-white"}`}>
          相手を選ぼう。先に7点取れば勝ちで、次の相手と台が開く。
          同じ相手は勝つたび足が速くなり、読みと狙いのずれが減って、弱点も覚えてくる
          {props.pongBestTier > 0 &&
            `（最高到達: ${PONG_OPPONENTS[props.pongBestTier - 1]?.name}撃破）`}
          {props.pongBestWinSec > 0 &&
            ` 最速勝利${Math.round(props.pongBestWinSec)}秒`}
          {props.pongStreakBest > 0 &&
            ` 勝ち抜き最高${props.pongStreakBest}連勝`}
          {props.pongShinBestTier > 0 &&
            ` 真剣勝負最高 ${PONG_OPPONENTS[props.pongShinBestTier - 1]?.name}撃破`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="戦い方を選ぶ">
          {PONG_MODES.map((m) => (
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
          {(PONG_MODES.find((m) => m.id === mode) as
            typeof PONG_MODES[number]).desc}
          {mode === "shin" && !selBeaten &&
            "。選んだ相手はまだ撃破していないので一騎打ちになる"}
          {mode === "streak" &&
            `。${selOpp.name}から始めて最後の相手まで進める`}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PONG_OPPONENTS.map((o) => {
            const locked = o.tier > unlockedTier;
            const beaten = o.tier <= props.pongBestTier;
            const wins = props.pongTierWins[String(o.tier)] ?? 0;
            return (
              <button
                key={o.tier}
                type="button"
                disabled={locked}
                aria-label={locked
                  ? `${o.title} ${o.name}（前の相手に勝つと開く）`
                  : `${o.title} ${o.name} を選ぶ（${o.table}・足の速さ${Math.round(pongSpeed(o.speed, wins) * 100)}）`}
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
                <span className="block text-[1rem]">
                  {o.tier}. {o.title} {o.name}{beaten ? " ★" : ""}
                </span>
                <span className="block text-[0.8125rem] font-bold opacity-85">
                  {locked ? "前の相手に勝つと開く"
                    : `${o.table}・足の速さ${Math.round(pongSpeed(o.speed, wins) * 100)}`}
                  {wins > 0 && `（再戦学習${wins}段）`}
                </span>
                <span className="block text-[0.8125rem] font-bold opacity-75">
                  {o.trait}
                </span>
                <span className="block text-[0.8125rem] font-bold opacity-75">
                  得意な球質: {o.signature}・{o.stance}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`mt-3 rounded-2xl p-3 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/8 text-white"}`}>
          <p className="font-black">
            回転の星屑で永続強化（消えない） 残り{shards}個
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {PONG_UPGRADES.map((def) => {
              const lv = levels[def.id] ?? 0;
              const cost = pongUpgradeCost(def, lv);
              const afford = shards >= cost;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!afford}
                  aria-label={`${def.name}を回転の星屑${cost}個で強化する`}
                  onClick={() => {
                    if (props.onBuyPongUpgrade(def.id)) {
                      setSpent(spent + cost);
                      setBought({ ...bought, [def.id]: lv + 1 });
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left font-black ${
                    perf ? "bg-white text-[#102027]" : "bg-white/10 text-white"
                  } ${afford ? "" : "opacity-55"}`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[1.0625rem] text-white"
                    style={{ background: def.color }}
                  >{def.mark}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9688rem]">{def.name} {lv}段</span>
                    <span className="block text-[0.8125rem] font-bold opacity-80">
                      {pongUpgradeText(def.id, lv)} → {pongUpgradeText(def.id, lv + 1)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f9a825] px-2 py-1 text-[0.875rem] text-[#263238]">
                    {cost}個
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[0.8438rem] font-bold opacity-80">
            回転の星屑は試合で持ち帰る。勝つと{5 + 3 * tier}個以上、長いラリーとスマッシュの決め球でも増える。放置では1個も入らない。
            永続強化と道具が強いほど広場の得点は割り引かれる。強化は勝ちやすさと回転の星屑に効く
          </p>
        </div>
        <button
          type="button"
          aria-label="星屑卓球を始める"
          onClick={startMatch}
          className="mt-3 w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[1.375rem] font-black text-white active:scale-[0.98]"
        >
          {effMode === "streak"
            ? `${selOpp.name}から勝ち抜き挑戦を始める（先に7点・${selOpp.table}から）`
            : effMode === "shin"
              ? `${selOpp.title} ${selOpp.name} と真剣勝負（先に7点・${selOpp.table}）`
              : `${selOpp.title} ${selOpp.name} と戦う（先に7点・${selOpp.table}）`}
          {selWins > 0 && ` 再戦学習${selWins}段`}
        </button>
        <Msg perf={perf}>
          ラケットを左右に動かし、球が自分の台で跳ねたら打球ボタンで返す。台の外へ飛ぶ球は見送れば得点になる
        </Msg>
      </div>
    );
  }

  if (screen === "choice" && choice) {
    const nextTier = Math.min(8, curTier + 1);
    const next = PONG_OPPONENTS[nextTier - 1] as PongOpponentDef;
    const nextWins = props.pongTierWins[String(nextTier)] ?? 0;
    return (
      <div className="mt-3 panel-in">
        <Hud perf={perf}>
          <span>勝ち抜き挑戦</span>
          <span>{choice.wins}連勝</span>
          <span>回転の星屑 {choice.shards}個</span>
        </Hud>
        <p className={`mt-3 text-[1.1875rem] font-black ${perf ? "text-[#102027]" : "text-white"}`}>
          {choice.wins}連勝！ 次は{choice.nextName}
          （{next.table}・足の速さ{Math.round(pongSpeed(next.speed, nextWins) * 100)}・
          得意な球質: {next.signature}）。
          負けると連勝は負けた時点で終わり、得点も下がる
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            aria-label="次の相手へ進む"
            onClick={() => { setChoice(null); startBout(nextTier); }}
            className="w-full rounded-2xl bg-[#c62828] px-4 py-3.5 text-[1.25rem] font-black text-white active:scale-[0.98]"
          >
            次の相手へ進む（{choice.nextName}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            onClick={() => settleStreak()}
            className={`w-full rounded-2xl px-4 py-3 text-[1.125rem] font-black active:scale-[0.98] ${
              perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
            }`}
          >
            持ち点を精算して切り上げる（回転の星屑{choice.shards}個を持ち帰る）
          </button>
        </div>
      </div>
    );
  }

  const curOpp = PONG_OPPONENTS[curTier - 1] as PongOpponentDef;
  return (
    <div className="mt-3 panel-in">
      <Hud perf={perf}>
        {runRef.current.mode === "streak" &&
          <span>勝ち抜き {runRef.current.wins}連勝中</span>}
        {runRef.current.mode === "shin" && <span>真剣勝負</span>}
        <span>{curOpp.title} {curOpp.name}</span>
        <span>あなた {hud.me} - {hud.cpu} 相手</span>
        <span>ラリー {hud.rally}</span>
        <span>サーブ {hud.serve}</span>
        <span>持ち帰り予定 回転の星屑{hud.shards}個</span>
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
        aria-label="卓球の画面。指やマウスでラケットを左右に動かし、打球ボタンで返す"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => moveTo(e.clientX)}
      />
      <div className="mt-2 grid grid-cols-3 gap-2">
        {PONG_SHOTS.map((b) => (
          <button
            key={b.label}
            type="button"
            aria-label={`${b.label}（${b.hint}）`}
            className={btnCls(perf)}
            onPointerDown={() => {
              inputRef.current.swing = { shot: b.shot, course: b.course };
            }}
          >
            {b.label}
          </button>
        ))}
      </div>
      <Msg perf={perf}>{msg}</Msg>
    </div>
  );
}

// Canvas drawing for the pong match: the opponent's
// table colours and name, a dressed opponent across the
// net, ball and spin colour, the 読み landing
// marker, and the player's racket in the foreground.
// パフォーマンス is flat shapes on white with only the
// necessary marks; 軽量 drops trail and shake.
// The eight venues behind the table, one per opponent:
// star field, moon and lanterns, rock peaks, waterfall,
// wind streaks, sunset waves, a star ring, and crystals.
// 軽量 keeps outlines only; パフォーマンス never calls
// this (flat white). No image assets.
function drawPongScenery(
  ctx: CanvasRenderingContext2D, tier: number,
  light: boolean, time: number,
) {
  ctx.save();
  if (tier === 1) {
    ctx.fillStyle = "rgba(255,213,79,0.9)";
    ctx.font = "900 54px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", W / 2, 92);
    if (!light) {
      ctx.strokeStyle = "rgba(255,213,79,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, 72, 52, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (tier === 2) {
    ctx.fillStyle = "#f4ecd8";
    ctx.beginPath();
    ctx.arc(W - 92, 58, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1033";
    ctx.beginPath();
    ctx.arc(W - 78, 50, 22, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const lx = 70 + i * 116;
      ctx.strokeStyle = "rgba(255,248,225,0.5)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 34 + (i % 2) * 12);
      ctx.stroke();
      ctx.fillStyle = light ? "rgba(255,183,77,0.5)" : "#ffb74d";
      ctx.beginPath();
      ctx.ellipse(lx, 48 + (i % 2) * 12, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tier === 3) {
    for (let i = 0; i < 4; i++) {
      const px = 40 + i * 190;
      const ph = 96 + (i % 2) * 44;
      ctx.fillStyle = light ? "rgba(55,71,79,0.6)" : "#37474f";
      ctx.beginPath();
      ctx.moveTo(px, 150);
      ctx.lineTo(px + 80, 150 - ph);
      ctx.lineTo(px + 160, 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#eceff1";
      ctx.beginPath();
      ctx.moveTo(px + 62, 150 - ph + 24);
      ctx.lineTo(px + 80, 150 - ph);
      ctx.lineTo(px + 98, 150 - ph + 24);
      ctx.lineTo(px + 86, 150 - ph + 16);
      ctx.lineTo(px + 74, 150 - ph + 20);
      ctx.closePath();
      ctx.fill();
    }
  } else if (tier === 4) {
    for (let i = 0; i < 7; i++) {
      const fx2 = 56 + i * 102;
      ctx.strokeStyle = light
        ? "rgba(179,229,252,0.4)" : "rgba(179,229,252,0.75)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      const off = (time * 60 + i * 37) % 26;
      for (let y = -26 + off; y < 140; y += 26) {
        ctx.moveTo(fx2, y);
        ctx.lineTo(fx2 + 4, y + 16);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,105,92,0.5)";
    ctx.fillRect(0, 138, W, 12);
  } else if (tier === 5) {
    ctx.strokeStyle = light
      ? "rgba(255,236,179,0.35)" : "rgba(255,236,179,0.7)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const wy = 26 + i * 20;
      const off = (time * (120 + i * 30) + i * 170) % (W + 220) - 110;
      ctx.beginPath();
      ctx.moveTo(off, wy);
      ctx.quadraticCurveTo(off + 60, wy - 9, off + 130, wy);
      ctx.stroke();
    }
  } else if (tier === 6) {
    ctx.fillStyle = "#ff8a65";
    ctx.beginPath();
    ctx.arc(W / 2, 118, 40, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = light
      ? "rgba(128,222,234,0.4)" : "rgba(128,222,234,0.8)";
    ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const y = 126 + r * 13 +
          Math.sin(x / 46 + time * 2 + r) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (tier === 7) {
    ctx.strokeStyle = "rgba(255,213,79,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(W / 2, 66, 150, 34, -0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd54f";
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 5; i++) {
      const a = time * 0.5 + i * (Math.PI * 2 / 5);
      ctx.fillText("★",
        W / 2 + Math.cos(a) * 150, 74 + Math.sin(a) * 34);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const cx = 70 + i * 118;
      const ch = 52 + (i % 3) * 30;
      ctx.fillStyle = light
        ? "rgba(179,229,252,0.35)" : "rgba(179,229,252,0.8)";
      ctx.beginPath();
      ctx.moveTo(cx - 17, 150);
      ctx.lineTo(cx, 150 - ch);
      ctx.lineTo(cx + 17, 150);
      ctx.closePath();
      ctx.fill();
      if (!light) {
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, 150 - ch);
        ctx.lineTo(cx, 150);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPong(
  ctx: CanvasRenderingContext2D,
  s: PongState,
  fx: {
    trail: { x: number; y: number; z: number }[];
    popups: { text: string; color: string; life: number; size: number }[];
    parts: {
      x: number; y: number; z: number;
      vx: number; vy: number; vz: number; life: number; color: string;
    }[];
    rings: {
      x: number; y: number; z: number; life: number; color: string;
    }[];
    mySwingAt: number; shake: number;
  },
  perf: boolean,
  light: boolean,
) {
  const opp = s.opp;
  const proj = (x: number, y: number, z: number) => {
    const t = (y + 1) / 2;
    const halfW = 305 - t * 118;
    const scale = 1 - t * 0.45;
    return {
      sx: W / 2 + x * halfW,
      sy: 368 - t * 248 - z * 150 * scale,
      scale,
    };
  };
  ctx.save();
  if (fx.shake > 0 && !perf && !light) {
    ctx.translate((Math.random() - 0.5) * fx.shake,
      (Math.random() - 0.5) * fx.shake);
    fx.shake *= 0.82;
    if (fx.shake < 0.4) fx.shake = 0;
  }
  // backdrop
  if (perf) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, opp.tableColors[0]);
    g.addColorStop(1, "#0a0f24");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (!light) {
      ctx.fillStyle = "rgba(255,248,225,0.8)";
      for (let i = 0; i < 26; i++) {
        const sx = (i * 173) % W;
        const sy = (i * 67) % 110;
        ctx.fillRect(sx, sy, 2.4, 2.4);
      }
    }
    drawPongScenery(ctx, opp.tier, light, s.time);
    ctx.font = "900 19px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText(opp.table, 16, 30);
    ctx.textAlign = "center";
  }
  // opponent character across the net: size, lean and
  // ear shape follow the opponent's stance and look
  const op = proj(s.oppX, 1.34, 0);
  const bodyR = opp.look === 2 ? 40 : opp.look === 7 ? 37 : 33;
  const lean = opp.look === 1 || opp.look === 4 ? -5 :
    opp.look === 3 ? 5 : opp.look === 2 ? 3 : 0;
  op.sy += lean;
  ctx.fillStyle = perf ? "#eceff1" : "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(op.sx, op.sy + 52, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // tail swaying behind, then ears in the opponent's shape
  if (!perf) {
    const sway = Math.sin(s.time * 3 + opp.look) * 7;
    ctx.strokeStyle = opp.body;
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(op.sx - bodyR + 4, op.sy + 34);
    ctx.quadraticCurveTo(
      op.sx - bodyR - 26, op.sy + 30,
      op.sx - bodyR - 30 + sway, op.sy - 2);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  ctx.fillStyle = perf ? "#102027" : opp.body;
  for (const dir of [-1, 1]) {
    const ear = opp.look % 4;
    ctx.beginPath();
    if (ear === 0) { // upright triangles
      ctx.moveTo(op.sx + dir * 24, op.sy - 22);
      ctx.lineTo(op.sx + dir * 38, op.sy - 52);
      ctx.lineTo(op.sx + dir * 6, op.sy - 34);
    } else if (ear === 1) { // long swept ears
      ctx.moveTo(op.sx + dir * 20, op.sy - 26);
      ctx.lineTo(op.sx + dir * 52, op.sy - 44);
      ctx.lineTo(op.sx + dir * 10, op.sy - 36);
    } else if (ear === 2) { // round ears
      ctx.arc(op.sx + dir * 27, op.sy - 30, 13, 0, Math.PI * 2);
    } else { // drooping ears
      ctx.moveTo(op.sx + dir * 16, op.sy - 32);
      ctx.lineTo(op.sx + dir * 44, op.sy - 18);
      ctx.lineTo(op.sx + dir * 30, op.sy + 8);
      ctx.lineTo(op.sx + dir * 14, op.sy - 8);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(op.sx, op.sy, bodyR, 0, Math.PI * 2);
  ctx.fill();
  if (!perf) {
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath();
    ctx.ellipse(op.sx, op.sy + 12, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // eyes track the ball; cheeks, brows and mouth
    // follow the score
    const lookX = Math.max(-3, Math.min(3, (s.ball.x - s.oppX) * 4));
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.arc(op.sx - 11 + lookX, op.sy - 6, 3.4, 0, Math.PI * 2);
    ctx.arc(op.sx + 11 + lookX, op.sy - 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(244,143,177,0.55)";
    ctx.beginPath();
    ctx.ellipse(op.sx - 20, op.sy + 6, 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(op.sx + 20, op.sy + 6, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const ahead = s.cpu - s.me;
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2.6;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(op.sx + dir * 5, op.sy - 15 - (ahead < 0 ? 2 : 0));
      ctx.lineTo(op.sx + dir * 17, op.sy - 15 + (ahead > 0 ? 1 : -2));
      ctx.stroke();
    }
    ctx.beginPath();
    if (ahead > 0)
      ctx.arc(op.sx, op.sy + 12, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (ahead < 0)
      ctx.arc(op.sx, op.sy + 22, 7, 1.15 * Math.PI, 1.85 * Math.PI);
    else {
      ctx.moveTo(op.sx - 6, op.sy + 16);
      ctx.lineTo(op.sx + 6, op.sy + 16);
    }
    ctx.stroke();
    // accessory
    ctx.fillStyle = opp.accent;
    if (opp.accessory === "headband" || opp.accessory === "cap") {
      ctx.fillRect(op.sx - 30, op.sy - 30, 60, 11);
      if (opp.accessory === "cap")
        ctx.fillRect(op.sx - 30, op.sy - 20, 66, 6);
    } else if (opp.accessory === "ribbon") {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(op.sx + dir * 17, op.sy - 34, 13, 8,
          dir * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (opp.accessory === "belt" || opp.accessory === "scarf") {
      ctx.fillRect(op.sx - 32, op.sy + 26, 64, 10);
    } else if (opp.accessory === "mask") {
      ctx.fillRect(op.sx - 26, op.sy - 13, 52, 13);
    } else {
      // crown / star crown
      ctx.beginPath();
      ctx.moveTo(op.sx - 22, op.sy - 28);
      ctx.lineTo(op.sx - 22, op.sy - 46);
      ctx.lineTo(op.sx - 8, op.sy - 34);
      ctx.lineTo(op.sx, op.sy - 50);
      ctx.lineTo(op.sx + 8, op.sy - 34);
      ctx.lineTo(op.sx + 22, op.sy - 46);
      ctx.lineTo(op.sx + 22, op.sy - 28);
      ctx.closePath();
      ctx.fill();
      if (opp.accessory === "starcrown") {
        ctx.font = "900 17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", op.sx, op.sy - 52);
      }
    }
  }
  // opponent racket, swings on their hit
  const oppSwing = Math.max(0, 1 - (s.time - s.oppSwingAt) / 0.3);
  const orx = op.sx + 44 + oppSwing * 16;
  const ory = op.sy + 16 - oppSwing * 26;
  ctx.strokeStyle = perf ? "#102027" : "#6d4c41";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(op.sx + 26, op.sy + 30);
  ctx.lineTo(orx, ory + 16);
  ctx.stroke();
  ctx.fillStyle = perf ? "#c62828" : opp.racket;
  ctx.beginPath();
  ctx.ellipse(orx, ory, 17, 20, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // table
  const c1 = proj(-1, -1, 0), c2 = proj(1, -1, 0);
  const c3 = proj(1, 1, 0), c4 = proj(-1, 1, 0);
  ctx.fillStyle = perf ? "#eceff1" : opp.tableColors[1];
  ctx.beginPath();
  ctx.moveTo(c1.sx, c1.sy); ctx.lineTo(c2.sx, c2.sy);
  ctx.lineTo(c3.sx, c3.sy); ctx.lineTo(c4.sx, c4.sy);
  ctx.closePath();
  ctx.fill();
  if (!perf && !light) {
    const g2 = ctx.createLinearGradient(0, c4.sy, 0, c1.sy);
    g2.addColorStop(0, "rgba(255,255,255,0.16)");
    g2.addColorStop(0.5, "rgba(255,255,255,0)");
    g2.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g2;
    ctx.fill();
  }
  ctx.strokeStyle = perf ? "#102027" : "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();
  if (!perf) {
    // apron and legs so the table stands in the venue
    ctx.fillStyle = "rgba(10,15,36,0.55)";
    ctx.beginPath();
    ctx.moveTo(c1.sx, c1.sy);
    ctx.lineTo(c2.sx, c2.sy);
    ctx.lineTo(c2.sx, c2.sy + 16);
    ctx.lineTo(c1.sx, c1.sy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(c1.sx + 26, c1.sy + 14, 12, 34);
    ctx.fillRect(c2.sx - 38, c2.sy + 14, 12, 34);
  }
  // centre line
  const m1 = proj(0, -1, 0), m2 = proj(0, 1, 0);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(m1.sx, m1.sy); ctx.lineTo(m2.sx, m2.sy);
  ctx.stroke();
  // net
  const nL = proj(-1.08, 0, 0), nR = proj(1.08, 0, 0);
  const nLt = proj(-1.08, 0, 0.17), nRt = proj(1.08, 0, 0.17);
  if (!perf) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= 14; i++) {
      const x = -1.08 + (i / 14) * 2.16;
      const a = proj(x, 0, 0), b = proj(x, 0, 0.17);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    for (let i = 1; i <= 3; i++) {
      const a = proj(-1.08, 0, 0.17 * i / 4);
      const b = proj(1.08, 0, 0.17 * i / 4);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = perf ? "#102027" : "#ffffff";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(nLt.sx, nLt.sy); ctx.lineTo(nRt.sx, nRt.sy);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(nL.sx, nL.sy); ctx.lineTo(nLt.sx, nLt.sy);
  ctx.moveTo(nR.sx, nR.sy); ctx.lineTo(nRt.sx, nRt.sy);
  ctx.stroke();

  const b = s.ball;
  // 読み landing marker
  if (s.landing && s.readSec > 0 && s.landing.t <= s.readSec) {
    const lp = proj(s.landing.x, s.landing.y, 0);
    ctx.strokeStyle = perf ? "#c62828" : "#ffd54f";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(lp.sx, lp.sy, 26 * lp.scale, 10 * lp.scale,
      0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // trail
  if (!perf && !light) {
    fx.trail.push({ x: b.x, y: b.y, z: b.z });
    if (fx.trail.length > 14) fx.trail.shift();
    for (let i = 0; i < fx.trail.length; i++) {
      const tp = fx.trail[i] as { x: number; y: number; z: number };
      const pp = proj(tp.x, tp.y, tp.z);
      ctx.globalAlpha = (i / fx.trail.length) * 0.35;
      ctx.fillStyle = "#fff8e1";
      ctx.beginPath();
      ctx.arc(pp.sx, pp.sy, 9 * pp.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // ball and ball; spin shows as colour
  const sh = proj(b.x, b.y, 0);
  ctx.fillStyle = perf ? "rgba(16,32,39,0.25)" : "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(sh.sx, sh.sy, 13 * sh.scale, 5 * sh.scale,
    0, 0, Math.PI * 2);
  ctx.fill();
  const bp = proj(b.x, b.y, b.z);
  const spinColor = Math.abs(b.spinSide) > 0.45 ? "#ba68c8" :
    b.spinTop < -0.65 ? "#64b5f6" :
    b.spinTop > 0.85 ? "#ffb74d" : "#ffffff";
  ctx.fillStyle = perf ? "#e65100" : spinColor;
  ctx.beginPath();
  ctx.arc(bp.sx, bp.sy, 12 * bp.scale, 0, Math.PI * 2);
  ctx.fill();
  if (!perf) {
    ctx.strokeStyle = "rgba(38,50,56,0.5)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(bp.sx - 4 * bp.scale, bp.sy - 4 * bp.scale,
      3.4 * bp.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // spin shows as turning arcs on the ball
  if (!perf && Math.abs(b.spinTop) > 0.4) {
    ctx.strokeStyle = b.spinTop > 0
      ? "rgba(230,81,0,0.8)" : "rgba(21,101,192,0.8)";
    ctx.lineWidth = 2.2;
    const rot = s.time * (b.spinTop > 0 ? 14 : -14);
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(bp.sx, bp.sy, 8.5 * bp.scale,
        rot + i * Math.PI, rot + i * Math.PI + 1.9);
      ctx.stroke();
    }
  }
  // hit rings and point particles
  if (!perf && !light) {
    for (let i = fx.rings.length - 1; i >= 0; i--) {
      const r = fx.rings[i] as typeof fx.rings[number];
      r.life += 1 / 60;
      if (r.life > 0.32) { fx.rings.splice(i, 1); continue; }
      const rp2 = proj(r.x, r.y, r.z);
      ctx.globalAlpha = 1 - r.life / 0.32;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rp2.sx, rp2.sy,
        (10 + r.life * 130) * rp2.scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = fx.parts.length - 1; i >= 0; i--) {
      const pt = fx.parts[i] as typeof fx.parts[number];
      pt.life += 1 / 60;
      if (pt.life > 0.7) { fx.parts.splice(i, 1); continue; }
      pt.x += pt.vx / 60; pt.y += pt.vy / 60;
      pt.z += pt.vz / 60; pt.vz -= 3.2 / 60;
      const pp = proj(pt.x, pt.y, Math.max(-0.4, pt.z));
      ctx.globalAlpha = 1 - pt.life / 0.7;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pp.sx, pp.sy, 3.6 * pp.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // player racket in the foreground
  const mySwing = Math.max(0, 1 - (s.time - fx.mySwingAt) / 0.3);
  const rp = proj(s.racketX, -1.22, 0.1);
  const rx = rp.sx + mySwing * 26;
  const ry = rp.sy - mySwing * 34;
  ctx.strokeStyle = perf ? "#102027" : "#6d4c41";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(rx, ry + 34);
  ctx.lineTo(rx - 6, ry + 78);
  ctx.stroke();
  ctx.fillStyle = perf ? "#102027" : "#c62828";
  ctx.beginPath();
  ctx.ellipse(rx, ry, 40, 46, -0.25 - mySwing * 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (!perf) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.ellipse(rx - 10, ry - 14, 15, 20, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // spin label and popups
  ctx.textAlign = "center";
  if (s.spinLabel && s.time - s.spinLabelAt < 0.9) {
    ctx.font = "900 32px sans-serif";
    ctx.fillStyle = perf ? "#c62828" : "#ffd54f";
    ctx.fillText(s.spinLabel, W / 2, 84);
  }
  for (let i = fx.popups.length - 1; i >= 0; i--) {
    const p = fx.popups[i] as { text: string; color: string; life: number; size: number };
    p.life += 1 / 60;
    if (p.life > 1.15) { fx.popups.splice(i, 1); continue; }
    ctx.globalAlpha = Math.max(0, 1 - p.life / 1.15);
    ctx.font = `900 ${p.size}px sans-serif`;
    ctx.fillStyle = perf ? "#102027" : p.color;
    ctx.fillText(p.text, W / 2, 150 - p.life * 26);
  }
  ctx.globalAlpha = 1;
  // score watermark
  ctx.font = "900 44px sans-serif";
  ctx.fillStyle = perf ? "#102027" : "rgba(255,255,255,0.9)";
  ctx.fillText(`${s.me} - ${s.cpu}`, W / 2, 44);
  if (s.phase === "serveMe") {
    ctx.font = "900 26px sans-serif";
    ctx.fillStyle = perf ? "#c62828" : "#ffd54f";
    ctx.fillText("トスの頂点で打とう", W / 2, 396);
  }
  stageFinish(ctx, W, H, perf, light, "#ffd54f", performance.now());
  ctx.restore();
}

// ---------- 星屑シューティング ----------

interface Enemy { x: number; y: number; vy: number; hp: number; gold: boolean; big: boolean }
interface Bullet { x: number; y: number; vx: number }

export function ShootingGame({ perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: 45, lives: 3, kills: 0, combo: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    shipX: W / 2, enemies: [] as Enemy[], bullets: [] as Bullet[],
    score: 0, kills: 0, combo: 0, lives: 3 + Math.floor(power / 3),
    keys: new Set<string>(), end: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.end = performance.now() + 45000;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1400), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastShot = 0;
    let lastSpawn = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      // cg-round71: a long blank shifts the deadline
      s.end += longGapShiftMs(last, now);
      last = now;
      const left = Math.max(0, (s.end - now) / 1000);
      if (left <= 0) { finish(`シューティング ${s.score}点（${s.kills}機撃墜）`); return; }
      if (s.keys.has("left")) s.shipX -= 520 * dt;
      if (s.keys.has("right")) s.shipX += 520 * dt;
      s.shipX = Math.max(30, Math.min(W - 30, s.shipX));
      if (now - lastShot > 210) {
        lastShot = now;
        s.bullets.push({ x: s.shipX, y: H - 64, vx: 0 });
        if (power >= 2) {
          s.bullets.push({ x: s.shipX - 16, y: H - 52, vx: -70 });
          s.bullets.push({ x: s.shipX + 16, y: H - 52, vx: 70 });
        }
        if (power >= 6) {
          s.bullets.push({ x: s.shipX - 26, y: H - 44, vx: -150 });
          s.bullets.push({ x: s.shipX + 26, y: H - 44, vx: 150 });
        }
      }
      const elapsed = 45 - left;
      if (now - lastSpawn > Math.max(340, 760 - elapsed * 9)) {
        lastSpawn = now;
        const roll = Math.random();
        const big = roll < 0.1;
        s.enemies.push({
          x: 40 + Math.random() * (W - 80), y: -30,
          vy: (big ? 62 : 105 + Math.random() * 80) + elapsed * 1.6,
          hp: big ? 5 : 1, gold: !big && roll > 0.88, big,
        });
      }
      for (const b of s.bullets) { b.y -= 640 * dt; b.x += b.vx * dt; }
      s.bullets = s.bullets.filter((b) => b.y > -16);
      for (const e of s.enemies) e.y += e.vy * dt;
      for (const b of s.bullets) {
        const hit = s.enemies.find((e) =>
          e.hp > 0 && Math.abs(e.x - b.x) < (e.big ? 44 : 26) &&
          Math.abs(e.y - b.y) < (e.big ? 40 : 26));
        if (hit) {
          b.y = -99;
          hit.hp -= 1;
          if (hit.hp <= 0) {
            s.kills += 1;
            s.combo += 1;
            const mult = 1 + Math.min(2, Math.floor(s.combo / 8));
            s.score += ((hit.big ? 120 : hit.gold ? 120 : 30) + power * 3) * mult;
          }
        }
      }
      s.bullets = s.bullets.filter((b) => b.y > -16);
      const leaked = s.enemies.filter((e) => e.hp > 0 && e.y > H + 30);
      if (leaked.length > 0) {
        s.combo = 0;
        s.lives -= leaked.length;
        if (s.lives <= 0) { finish(`シューティング ${s.score}点（${s.kills}機撃墜・ライフ切れ）`); return; }
      }
      s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y <= H + 30);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#0a1030";
        ctx.fillRect(0, 0, W, H);
        for (const e of s.enemies) {
          ctx.fillStyle = e.gold ? "#f9a825" : e.big ? "#8e24aa" : "#e53935";
          ctx.font = `900 ${e.big ? 64 : 40}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("★", e.x, e.y + (e.big ? 22 : 14));
          if (e.big && e.hp < 5) {
            ctx.fillStyle = perf ? "#102027" : "#ffffff";
            ctx.font = "900 18px sans-serif";
            ctx.fillText(`あと${e.hp}`, e.x, e.y - 34);
          }
        }
        ctx.fillStyle = perf ? "#e65100" : "#ffd54f";
        for (const b of s.bullets) ctx.fillRect(b.x - 3, b.y - 12, 6, 16);
        ctx.fillStyle = perf ? "#102027" : "#4fc3f7";
        ctx.beginPath();
        ctx.moveTo(s.shipX, H - 78);
        ctx.lineTo(s.shipX - 30, H - 30);
        ctx.lineTo(s.shipX + 30, H - 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("狐", s.shipX, H - 38);
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ score: s.score, time: Math.ceil(left), lives: s.lives, kills: s.kills, combo: s.combo });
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
    const onBlur = () => s.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.shipX = ((clientX - rect.left) / rect.width) * W;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>シューティング 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>撃墜 {hud.kills}</span>
        <span>ライフ {hud.lives}</span>
        <span>{hud.combo >= 8 ? `連続撃墜${hud.combo} 得点×${1 + Math.min(2, Math.floor(hud.combo / 8))}` : `連続撃墜 ${hud.combo}`}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/25" role="img" aria-label={`残り${hud.time}秒`}>
        <div className="h-full rounded-full bg-sky-400" style={{ width: `${(hud.time / 45) * 100}%` }} />
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="シューティングの画面。指やマウスで自機を左右に動かす"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX); }}
      />
      <div className="mt-2 flex justify-center gap-3">
        <button type="button" aria-label="自機を左へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("left")}
          onPointerUp={() => stateRef.current.keys.delete("left")}
          onPointerLeave={() => stateRef.current.keys.delete("left")}
          onPointerCancel={() => stateRef.current.keys.delete("left")}>◀ 左</button>
        <button type="button" aria-label="自機を右へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("right")}
          onPointerUp={() => stateRef.current.keys.delete("right")}
          onPointerLeave={() => stateRef.current.keys.delete("right")}
          onPointerCancel={() => stateRef.current.keys.delete("right")}>右 ▶</button>
      </div>
      <Msg perf={perf}>弾は自動で出る。金の敵120点、大きい敵は5発。8機連続で得点2倍、16機で3倍。逃がすと連続が切れる</Msg>
    </div>
  );
}

// ---------- 星屑計算バトル ----------

interface MathQ { text: string; answer: number; choices: number[] }

function makeMathQ(level: number): MathQ {
  const ri = (min: number, max: number) =>
    min + Math.floor(Math.random() * (max - min + 1));
  let text = "";
  let answer = 0;
  const kind = level <= 2 ? ri(0, 1) : level <= 5 ? ri(0, 2) : ri(0, 3);
  if (kind === 0) {
    const a = ri(6, 30 + level * 14);
    const b = ri(6, 30 + level * 14);
    text = `${a} + ${b} = ?`;
    answer = a + b;
  } else if (kind === 1) {
    const a = ri(20, 60 + level * 16);
    const b = ri(5, a - 1);
    text = `${a} - ${b} = ?`;
    answer = a - b;
  } else if (kind === 2) {
    const a = ri(3, 9 + Math.floor(level / 2));
    const b = ri(3, 12);
    text = `${a} × ${b} = ?`;
    answer = a * b;
  } else {
    const b = ri(3, 12);
    answer = ri(3, 15);
    text = `${b * answer} ÷ ${b} = ?`;
  }
  const choices = new Set<number>([answer]);
  while (choices.size < 4) {
    const delta = ri(1, 12) * (Math.random() < 0.5 ? -1 : 1);
    if (answer + delta >= 0) choices.add(answer + delta);
  }
  return { text, answer, choices: [...choices].sort(() => Math.random() - 0.5) };
}

export function MathGame({ perf, power, fee, onFinish }: CardGameProps) {
  const perQ = 12 + power * 2;
  const [qIdx, setQIdx] = useState(0);
  const [q, setQ] = useState<MathQ>(() => makeMathQ(0));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(perQ);
  const [flash, setFlash] = useState("");
  const doneRef = useRef(false);
  const stateRef = useRef({ score: 0, streak: 0, correct: 0, qStart: performance.now(), locked: false });

  const next = (idx: number) => {
    const s = stateRef.current;
    if (idx >= 10) {
      if (!doneRef.current) {
        doneRef.current = true;
        onFinish(s.score, Math.min(1, s.score / 1400),
          `計算バトル ${s.correct}/10問正解で${s.score}点`);
      }
      return;
    }
    setQIdx(idx);
    setQ(makeMathQ(idx));
    setTimeLeft(perQ);
    s.qStart = performance.now();
    s.locked = false;
  };

  useEffect(() => {
    let lastTick = performance.now();
    const iv = window.setInterval(() => {
      const s = stateRef.current;
      const nowMs = performance.now();
      // cg-round71: a long blank shifts the question
      // clock instead of timing the question out
      if (!s.locked && !doneRef.current)
        s.qStart += longGapShiftMs(lastTick, nowMs);
      lastTick = nowMs;
      if (s.locked || doneRef.current) return;
      const left = perQ - (nowMs - s.qStart) / 1000;
      setTimeLeft(Math.max(0, left));
      if (left <= 0) {
        s.locked = true;
        s.streak = 0;
        setStreak(0);
        setFlash("時間切れ！");
        window.setTimeout(() => next(qIdxRef.current + 1), 700);
      }
    }, 100);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const qIdxRef = useRef(0);
  qIdxRef.current = qIdx;

  const answer = (choice: number) => {
    const s = stateRef.current;
    if (s.locked || doneRef.current) return;
    s.locked = true;
    if (choice === q.answer) {
      const speedBonus = Math.round(80 * Math.max(0, timeLeft / perQ));
      const gained = 100 + speedBonus + s.streak * 10 + power * 9;
      s.score += gained;
      s.streak += 1;
      s.correct += 1;
      setScore(s.score);
      setStreak(s.streak);
      setFlash(`正解！ +${gained}点`);
    } else {
      s.streak = 0;
      setStreak(0);
      setFlash(`はずれ… 答えは${q.answer}`);
    }
    window.setTimeout(() => next(qIdx + 1), 750);
  };

  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>計算バトル {Math.min(10, qIdx + 1)}/10問</span>
        <span>得点 {score}</span>
        <span>連続正解 {streak}</span>
        <span>残り{Math.ceil(timeLeft)}秒</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/25" role="img" aria-label={`出題中の問題の残り${Math.ceil(timeLeft)}秒`}>
        <div className={`h-full rounded-full ${timeLeft < 3 ? "bg-red-500" : "bg-emerald-400"}`} style={{ width: `${Math.max(0, (timeLeft / perQ) * 100)}%` }} />
      </div>
      <div
        className={`mt-3 rounded-2xl p-6 text-center font-black tabular-nums ${
          perf ? "bg-[#eceff1] text-[2.75rem] text-[#102027]" : "bg-white/12 text-[2.5rem] text-white"
        }`}
        role="status"
        aria-label={`問題 ${q.text}`}
      >
        {q.text}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {q.choices.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`答え ${c}`}
            className={`rounded-2xl py-4 font-black tabular-nums active:scale-[0.98] ${
              perf ? "bg-[#102027] text-[1.875rem] text-white" : "bg-[#f9a825] text-[1.75rem] text-[#263238]"
            }`}
            onClick={() => answer(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <Msg perf={perf}>{flash || "速く正解するほど高得点。連続正解でボーナス"}</Msg>
    </div>
  );
}

// ---------- 星屑ダイスポーカー ----------

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function diceHand(dice: number[]): { name: string; pts: number } {
  const counts = new Map<number, number>();
  for (const d of dice) counts.set(d, (counts.get(d) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);
  const uniq = [...counts.keys()].sort((a, b) => a - b);
  const sum = dice.reduce((a, b) => a + b, 0);
  if (groups[0] === 5) return { name: "5つそろい！", pts: 750 };
  if (groups[0] === 4) return { name: "4つそろい", pts: 525 };
  if (uniq.length === 5 && (uniq[4] as number) - (uniq[0] as number) === 4)
    return { name: "ストレート", pts: 480 };
  if (groups[0] === 3 && groups[1] === 2) return { name: "フルハウス", pts: 450 };
  if (groups[0] === 3) return { name: "3つそろい", pts: 270 };
  if (groups[0] === 2 && groups[1] === 2) return { name: "2ペア", pts: 180 };
  if (groups[0] === 2) return { name: "1ペア", pts: 90 };
  return { name: "役なし", pts: sum };
}

export function DiceGame({ perf, power, fee, onFinish }: CardGameProps) {
  const maxRerolls = 2 + Math.floor(power / 3);
  const [round, setRound] = useState(1);
  const [dice, setDice] = useState<number[]>([1, 2, 3, 4, 5]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [rerolls, setRerolls] = useState(maxRerolls);
  const [rolled, setRolled] = useState(false);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState("");
  const doneRef = useRef(false);
  const scoreRef = useRef(0);
  // round 58: rolled/rerolls are state, so a same-tick
  // double confirm added the hand's points twice, and a
  // double reroll at one reroll left drove the counter
  // negative. Both guards move synchronously in refs.
  const confirmedRoundRef = useRef(0);
  const rerollsRef = useRef(maxRerolls);

  const roll = () => {
    if (confirmedRoundRef.current === round && rolled) return;
    if (rolled) {
      if (rerollsRef.current <= 0) return;
      rerollsRef.current -= 1;
      setRerolls(rerollsRef.current);
    }
    setDice((prev) =>
      prev.map((d, i) => (rolled && held[i] ? d : 1 + Math.floor(Math.random() * 6))));
    setRolled(true);
    setFlash("");
  };
  const confirm = () => {
    if (!rolled || doneRef.current) return;
    if (confirmedRoundRef.current === round) return;
    confirmedRoundRef.current = round;
    const hand = diceHand(dice);
    const gained = hand.pts + power * 14;
    scoreRef.current += gained;
    setScore(scoreRef.current);
    if (round >= 5) {
      doneRef.current = true;
      setFlash(`${hand.name} +${gained}点`);
      window.setTimeout(() => {
        onFinish(scoreRef.current, Math.min(1, scoreRef.current / 1200),
          `ダイスポーカー 5回戦で${scoreRef.current}点`);
      }, 800);
      return;
    }
    setFlash(`${hand.name} +${gained}点。次の回戦へ`);
    setRound(round + 1);
    setHeld([false, false, false, false, false]);
    rerollsRef.current = maxRerolls;
    setRerolls(maxRerolls);
    setRolled(false);
  };
  const hand = rolled ? diceHand(dice) : null;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ダイスポーカー {round}/5回戦</span>
        <span>得点 {score}</span>
        <span>振り直し残り {rolled ? rerolls : maxRerolls}回</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-3 flex justify-center gap-2" role="group" aria-label="サイコロ5個。タップで残す目を選ぶ">
        {dice.map((d, i) => (
          <button
            key={i}
            type="button"
            aria-label={`サイコロ${i + 1}は${d}${held[i] ? "（残している）" : ""}`}
            aria-pressed={held[i]}
            disabled={!rolled}
            className={`flex h-20 w-16 flex-col items-center justify-center rounded-2xl font-black ${
              held[i]
                ? "bg-[#2e7d32] text-white ring-4 ring-[#f9a825]"
                : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white text-[#263238]"
            }`}
            onClick={() =>
              setHeld((prev) => prev.map((h, j) => (j === i ? !h : h)))}
          >
            <span className="text-[2.75rem] leading-none">{DICE_FACES[d - 1]}</span>
            <span className="text-[0.875rem]">{held[i] ? "残す" : `${d}`}</span>
          </button>
        ))}
      </div>
      <Msg perf={perf}>
        {flash || (hand
          ? `いまの役：${hand.name}（${hand.pts}点）。残す目をタップして振り直せる`
          : "まずサイコロを振ろう")}
      </Msg>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          aria-label={rolled ? "残していないサイコロを振り直す" : "サイコロを振る"}
          disabled={rolled && rerolls <= 0}
          className={`${btnCls(perf)} disabled:opacity-40`}
          onClick={roll}
        >
          {rolled ? "振り直す" : "振る！"}
        </button>
        <button
          type="button"
          aria-label="選んだ役で確定する"
          disabled={!rolled}
          className={`rounded-2xl bg-[#f57c00] px-6 py-3 font-black text-white active:scale-[0.98] disabled:opacity-40 ${
            perf ? "text-[1.375rem]" : "text-[1.25rem]"
          }`}
          onClick={confirm}
        >
          表示中の役で確定
        </button>
      </div>
    </div>
  );
}
