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

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf
      ? "bg-[#102027] text-[21px] text-white"
      : "bg-white/15 text-[19px] text-white"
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
          onPointerLeave={() => stateRef.current.keys.delete("left")}>◀ 左</button>
        <button type="button" aria-label="バーを右へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("right")}
          onPointerUp={() => stateRef.current.keys.delete("right")}
          onPointerLeave={() => stateRef.current.keys.delete("right")}>右 ▶</button>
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
    const iv = window.setInterval(() => {
      const left = Math.max(0, (s.end - performance.now()) / 1000);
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
            className={`flex aspect-square items-center justify-center rounded-xl text-[30px] font-black ${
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

export function PongGame({ perf, power, fee, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ me: 0, cpu: 0, rally: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    myY: H / 2, cpuY: H / 2, ballX: W / 2, ballY: H / 2,
    vx: 330, vy: 150, me: 0, cpu: 0, rally: 0, bestRally: 0,
    keys: new Set<string>(), start: 0, pauseUntil: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now();
    const paddleH = Math.min(230, 96 + power * 13);
    const cpuSpeed = Math.max(120, 330 - power * 22);
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      const score = Math.max(0,
        s.me * 120 + s.bestRally * 8 + (s.me > s.cpu ? 300 : 0) - s.cpu * 40);
      onFinish(score, Math.min(1, score / 1100),
        `卓球 ${s.me}-${s.cpu}で${s.me > s.cpu ? "勝ち" : s.me === s.cpu ? "引き分け" : "負け"}（${score}点）`);
    };
    const serve = (toMe: boolean) => {
      s.ballX = W / 2; s.ballY = H / 2;
      s.vx = (toMe ? -1 : 1) * 330;
      s.vy = (Math.random() * 2 - 1) * 190;
      s.rally = 0;
      s.pauseUntil = performance.now() + 650;
    };
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      if ((now - s.start) / 1000 >= 90) { finish(); return; }
      if (s.keys.has("up")) s.myY -= 520 * dt;
      if (s.keys.has("down")) s.myY += 520 * dt;
      s.myY = Math.max(paddleH / 2, Math.min(H - paddleH / 2, s.myY));
      const cpuTarget = s.vx > 0 ? s.ballY : H / 2;
      const cpuMove = Math.max(-cpuSpeed * dt, Math.min(cpuSpeed * dt, cpuTarget - s.cpuY));
      s.cpuY = Math.max(paddleH / 2, Math.min(H - paddleH / 2, s.cpuY + cpuMove));
      if (now >= s.pauseUntil) {
        s.ballX += s.vx * dt;
        s.ballY += s.vy * dt;
        if (s.ballY < 12) { s.ballY = 12; s.vy = Math.abs(s.vy); }
        if (s.ballY > H - 12) { s.ballY = H - 12; s.vy = -Math.abs(s.vy); }
        if (
          s.vx < 0 && s.ballX < 52 && s.ballX > 24 &&
          Math.abs(s.ballY - s.myY) < paddleH / 2 + 10
        ) {
          const off = (s.ballY - s.myY) / (paddleH / 2);
          const sp = Math.min(720, Math.hypot(s.vx, s.vy) * 1.05);
          s.vy = off * sp * 0.8;
          s.vx = Math.sqrt(Math.max(200 * 200, sp * sp - s.vy * s.vy));
          s.rally += 1;
          s.bestRally = Math.max(s.bestRally, s.rally);
        }
        if (
          s.vx > 0 && s.ballX > W - 52 && s.ballX < W - 24 &&
          Math.abs(s.ballY - s.cpuY) < paddleH / 2 + 10
        ) {
          const off = (s.ballY - s.cpuY) / (paddleH / 2);
          const sp = Math.min(720, Math.hypot(s.vx, s.vy) * 1.05);
          s.vy = off * sp * 0.8 + (Math.random() * 2 - 1) * 40;
          s.vx = -Math.sqrt(Math.max(200 * 200, sp * sp - s.vy * s.vy));
          s.rally += 1;
          s.bestRally = Math.max(s.bestRally, s.rally);
        }
        if (s.ballX < -16) {
          s.cpu += 1;
          if (s.cpu >= 7) { finish(); return; }
          serve(true);
        } else if (s.ballX > W + 16) {
          s.me += 1;
          if (s.me >= 7) { finish(); return; }
          serve(false);
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#14406b";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = perf ? "#90a4ae" : "rgba(255,255,255,0.5)";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = perf ? "#102027" : "#ffd54f";
        ctx.fillRect(34, s.myY - paddleH / 2, 16, paddleH);
        ctx.fillStyle = perf ? "#c62828" : "#ef9a9a";
        ctx.fillRect(W - 50, s.cpuY - paddleH / 2, 16, paddleH);
        ctx.beginPath();
        ctx.arc(s.ballX, s.ballY, 11, 0, Math.PI * 2);
        ctx.fillStyle = perf ? "#e65100" : "#ffffff";
        ctx.fill();
        ctx.font = "900 44px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = perf ? "#102027" : "#ffffff";
        ctx.fillText(String(s.me), W / 2 - 70, 56);
        ctx.fillText(String(s.cpu), W / 2 + 70, 56);
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ me: s.me, cpu: s.cpu, rally: s.rally });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") s.keys.add("up");
      if (e.key === "ArrowDown") s.keys.add("down");
    };
    const up = (e: KeyboardEvent) => {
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

  const moveTo = (clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.myY = ((clientY - rect.top) / rect.height) * H;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>卓球 あなた {hud.me} - {hud.cpu} CPU</span>
        <span>ラリー {hud.rally}</span>
        <span>{hud.me === 6 || hud.cpu === 6 ? "マッチポイント！" : "先に7点"}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="卓球の画面。指やマウスで左のラケットを上下に動かす"
        onPointerDown={(e) => moveTo(e.clientY)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientY); }}
      />
      <div className="mt-2 flex justify-center gap-3">
        <button type="button" aria-label="ラケットを上へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("up")}
          onPointerUp={() => stateRef.current.keys.delete("up")}
          onPointerLeave={() => stateRef.current.keys.delete("up")}>▲ 上</button>
        <button type="button" aria-label="ラケットを下へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("down")}
          onPointerUp={() => stateRef.current.keys.delete("down")}
          onPointerLeave={() => stateRef.current.keys.delete("down")}>▼ 下</button>
      </div>
      <Msg perf={perf}>ラケットの端で返すと鋭く曲がる。ラリーが続くほど球が速くなる</Msg>
    </div>
  );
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
          onPointerLeave={() => stateRef.current.keys.delete("left")}>◀ 左</button>
        <button type="button" aria-label="自機を右へ" className={btnCls(perf)}
          onPointerDown={() => stateRef.current.keys.add("right")}
          onPointerUp={() => stateRef.current.keys.delete("right")}
          onPointerLeave={() => stateRef.current.keys.delete("right")}>右 ▶</button>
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
    const iv = window.setInterval(() => {
      const s = stateRef.current;
      if (s.locked || doneRef.current) return;
      const left = perQ - (performance.now() - s.qStart) / 1000;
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
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/25" role="img" aria-label={`この問題の残り${Math.ceil(timeLeft)}秒`}>
        <div className={`h-full rounded-full ${timeLeft < 3 ? "bg-red-500" : "bg-emerald-400"}`} style={{ width: `${Math.max(0, (timeLeft / perQ) * 100)}%` }} />
      </div>
      <div
        className={`mt-3 rounded-2xl p-6 text-center font-black tabular-nums ${
          perf ? "bg-[#eceff1] text-[44px] text-[#102027]" : "bg-white/12 text-[40px] text-white"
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
              perf ? "bg-[#102027] text-[30px] text-white" : "bg-[#f9a825] text-[28px] text-[#263238]"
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

  const roll = () => {
    setDice((prev) =>
      prev.map((d, i) => (rolled && held[i] ? d : 1 + Math.floor(Math.random() * 6))));
    if (rolled) setRerolls((r) => r - 1);
    setRolled(true);
    setFlash("");
  };
  const confirm = () => {
    if (!rolled || doneRef.current) return;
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
            <span className="text-[44px] leading-none">{DICE_FACES[d - 1]}</span>
            <span className="text-[14px]">{held[i] ? "残す" : `${d}`}</span>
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
            perf ? "text-[22px]" : "text-[20px]"
          }`}
          onClick={confirm}
        >
          この役で確定
        </button>
      </div>
    </div>
  );
}
