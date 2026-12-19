// 新作2種（2026-12-19）: ギャンブルホールの新台
// 「星屑クラッシュ」と、遊び広場の腕試し「狐の綱渡り」。
// どちらも既存の棚・台フロアの中に置くので、広間や
// ホールの密度は上がらない。精算は他と同方式:
// 参加費→持ち点1000点、精算時の持ち点が得点。
import { useEffect, useRef, useState, type ReactNode } from "react";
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

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf ? "bg-[#102027] text-[21px] text-white" : "bg-white/15 text-[19px] text-white"
  }`;
const chipCls = (perf: boolean, active: boolean) =>
  `rounded-full px-4 py-2 font-black tabular-nums active:scale-[0.97] ${
    active
      ? "bg-[#c62828] text-white"
      : perf
        ? "bg-[#eceff1] text-[#102027]"
        : "bg-white/12 text-white"
  } ${perf ? "text-[19px]" : "text-[16.5px]"}`;

// ---------- 星屑クラッシュ ----------
// 倍率が指数で跳ね上がる星のロケット。墜落する前に
// 降りれば倍率ぶん持ち点が増え、墜落すれば賭け点は消える。
// 墜落点は P(墜落点>m)=1.08/m（還元率約108%）で決まる。
// 配当強化（power）は墜落点を少しだけ先へずらす。

const CRASH_BETS = [100, 250, 500, 1000] as const;
const AUTO_CASHOUTS = [0, 1.5, 2, 3, 5] as const;

export function CrashGame({ perf, power, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState(250);
  const [autoAt, setAutoAt] = useState(0);
  const [phase, setPhase] = useState<"ready" | "flying" | "crashed" | "cashed">("ready");
  const [mult, setMult] = useState(1);
  const [msg, setMsg] = useState("賭け点を決めて打ち上げよう。墜落する前に降りるのが勝負");
  const [history, setHistory] = useState<number[]>([]);
  const [lastNet, setLastNet] = useState(0);
  const st = useRef({
    flying: false, t0: 0, crashAt: 1, bet: 0, autoAt: 0,
    trail: [] as { t: number; m: number }[], done: false, beepAt: 1,
  });
  const audioRef = useRef<AudioContext | null>(null);
  const chipsRef = useRef(chips);
  chipsRef.current = chips;

  const beep = (freq: number, dur = 0.08, type: OscillatorType = "triangle") => {
    if (perf) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* sound is decoration */ }
  };

  const draw = (m: number, crashed: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = perf ? "#ffffff" : "#0d1030";
    ctx.fillRect(0, 0, W, H);
    if (!perf) {
      // starfield
      for (let i = 0; i < 90; i++) {
        const sx = ((i * 173.3) % W), sy = ((i * 97.7) % H);
        ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.13})`;
        ctx.beginPath(); ctx.arc(sx, sy, i % 7 === 0 ? 2.2 : 1.2, 0, Math.PI * 2); ctx.fill();
      }
      // distant floating islands
      ctx.fillStyle = "rgba(90,110,200,0.35)";
      for (const [ix, iy, iw] of [[90, 300, 130], [560, 330, 170], [330, 356, 100]] as const) {
        ctx.beginPath();
        ctx.moveTo(ix - iw / 2, iy);
        ctx.lineTo(ix - iw * 0.15, iy + iw * 0.34);
        ctx.lineTo(ix + iw * 0.2, iy + iw * 0.26);
        ctx.lineTo(ix + iw / 2, iy);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(120,220,190,0.5)";
        ctx.beginPath(); ctx.ellipse(ix, iy, iw / 2, iw * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(90,110,200,0.35)";
      }
    }
    // multiplier grid lines
    const maxM = Math.max(2, m * 1.25);
    const yOf = (v: number) => H - 34 - (Math.log(v) / Math.log(maxM)) * (H - 90);
    ctx.font = "700 15px 'M PLUS Rounded 1c', sans-serif";
    ctx.textAlign = "left";
    for (const v of [1, 1.5, 2, 3, 5, 10, 20, 50]) {
      if (v > maxM) break;
      const y = yOf(v);
      ctx.strokeStyle = perf ? "#cfd8dc" : "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(W - 14, y); ctx.stroke();
      ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.65)";
      ctx.fillText(`${v}倍`, 6, y + 5);
    }
    // flight curve
    const trail = st.current.trail;
    if (trail.length > 1) {
      const tMax = Math.max(3, trail[trail.length - 1]!.t * 1.15);
      const xOf = (t: number) => 48 + (t / tMax) * (W - 110);
      ctx.strokeStyle = crashed ? "#ef5350" : "#ffd54f";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      trail.forEach((p, i) => {
        const x = xOf(p.t), y = yOf(Math.max(1, p.m));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      if (!perf) {
        ctx.strokeStyle = crashed ? "rgba(239,83,80,0.3)" : "rgba(255,213,79,0.3)";
        ctx.lineWidth = 11;
        ctx.stroke();
      }
      // the star fox at the tip
      const tip = trail[trail.length - 1]!;
      const tx = xOf(tip.t), ty = yOf(Math.max(1, tip.m));
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(crashed ? 0.9 : -0.35);
      ctx.font = "34px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(crashed ? "💥" : "🦊", 0, 12);
      ctx.restore();
      if (!perf && !crashed) {
        for (let i = 0; i < 14; i++) {
          const px = tx - 14 - ((i * 37) % 60);
          const py = ty + 10 + ((i * 23) % 26);
          ctx.fillStyle = i % 3 === 0 ? "#ffe082" : "#ffb74d";
          ctx.beginPath(); ctx.arc(px, py, 2.6 - (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  };

  useEffect(() => { draw(1, false); }, [perf]);

  const settle = (finalChips: number) => {
    if (st.current.done) return;
    st.current.done = true;
    const c = Math.max(0, Math.floor(finalChips));
    onFinish(c, Math.min(1, c / 2500),
      c >= 1000 ? `星屑クラッシュで持ち点${c}点` : `星屑クラッシュ、持ち点${c}点で精算`);
  };

  const endFlight = (cashedAt: number | null) => {
    const s = st.current;
    s.flying = false;
    const crashAt = s.crashAt;
    setHistory((h) => [crashAt, ...h].slice(0, 12));
    if (cashedAt !== null) {
      const gain = Math.floor(s.bet * cashedAt);
      const net = gain - s.bet;
      setChips((c) => c + gain);
      setLastNet(net);
      setPhase("cashed");
      setMsg(`${cashedAt.toFixed(2)}倍で降りた！ +${net}点（墜落点は${crashAt.toFixed(2)}倍だった）`);
      beep(880, 0.12); setTimeout(() => beep(1319, 0.18), 90);
      draw(cashedAt, false);
    } else {
      setLastNet(-s.bet);
      setPhase("crashed");
      setMsg(`${crashAt.toFixed(2)}倍で墜落… -${s.bet}点`);
      beep(160, 0.3, "sawtooth");
      draw(crashAt, true);
    }
  };

  const launch = () => {
    const s = st.current;
    if (s.flying || s.done) return;
    const b = Math.min(bet, chipsRef.current);
    if (b < 10) { setMsg("持ち点が足りない。精算しよう"); return; }
    setChips((c) => c - b);
    // crash point: P(crash > m) = 1.08 / m, capped at 100x;
    // payout power nudges the point a little further out
    const u = Math.random();
    const raw = 1.08 / Math.max(0.001, 1 - u);
    s.crashAt = Math.min(100, Math.max(1, raw * (1 + Math.min(10, power) * 0.008)));
    s.bet = b;
    s.autoAt = autoAt;
    s.trail = [{ t: 0, m: 1 }];
    s.beepAt = 1.25;
    s.t0 = performance.now();
    s.flying = true;
    setPhase("flying");
    setMult(1);
    setLastNet(0);
    setMsg("飛んでる！ 墜落する前に降りよう");
    beep(520, 0.1);
    const tick = () => {
      if (!s.flying) return;
      const t = (performance.now() - s.t0) / 1000;
      // multiplier grows exponentially; ~2x at 3.5s, ~10x at 11.5s
      const m = Math.exp(t * 0.2);
      s.trail.push({ t, m: Math.min(m, s.crashAt) });
      if (s.trail.length > 900) s.trail.splice(0, s.trail.length - 900);
      if (m >= s.crashAt) {
        setMult(s.crashAt);
        endFlight(null);
        return;
      }
      if (s.autoAt > 0 && m >= s.autoAt) {
        setMult(s.autoAt);
        endFlight(s.autoAt);
        return;
      }
      setMult(m);
      if (m >= s.beepAt) {
        beep(440 + Math.min(900, m * 90), 0.06);
        s.beepAt *= 1.35;
      }
      draw(m, false);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const cashOut = () => {
    const s = st.current;
    if (!s.flying) return;
    const t = (performance.now() - s.t0) / 1000;
    const m = Math.exp(t * 0.2);
    if (m >= s.crashAt) { endFlight(null); return; }
    setMult(m);
    endFlight(m);
  };

  const flying = phase === "flying";
  const potential = Math.floor(Math.min(bet, chips) * mult);
  return (
    <div className="flex flex-col gap-3">
      <Hud perf={perf}>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span className={lastNet > 0 ? "text-[#a5d6a7]" : lastNet < 0 ? "text-[#ef9a9a]" : ""}>
          {lastNet !== 0 ? `前回 ${lastNet > 0 ? "+" : ""}${lastNet}点` : "1000点でトントン"}
        </span>
        <span>還元率 約108%</span>
      </Hud>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={720}
          height={420}
          className="w-full rounded-3xl"
          aria-label="星屑クラッシュの飛行グラフ"
        />
        <div
          className={`pointer-events-none absolute inset-x-0 top-3 text-center font-black tabular-nums ${
            phase === "crashed" ? "text-[#ef5350]" : perf ? "text-[#102027]" : "text-white"
          }`}
          style={{ fontSize: perf ? 44 : 52, textShadow: perf ? "none" : "0 3px 14px rgba(0,0,0,0.6)" }}
          role="status"
          aria-label={`現在の倍率 ${mult.toFixed(2)}倍`}
        >
          {mult.toFixed(2)}倍
        </div>
        {flying && (
          <div className="pointer-events-none absolute inset-x-0 top-[74px] text-center text-lg font-black text-[#ffe082] tabular-nums">
            今降りれば {potential.toLocaleString("ja-JP")}点
          </div>
        )}
      </div>
      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="過去の墜落点">
          <span className={`text-sm font-black ${perf ? "text-[#37474f]" : "text-white/70"}`}>墜落点</span>
          {history.map((h, i) => (
            <span
              key={i}
              className={`rounded-full px-2.5 py-0.5 text-sm font-black tabular-nums ${
                h >= 10 ? "bg-[#f9a825] text-white"
                : h >= 2 ? "bg-[#2e7d32] text-white"
                : perf ? "bg-[#eceff1] text-[#b71c1c]" : "bg-white/12 text-[#ef9a9a]"
              }`}
            >
              {h.toFixed(2)}倍
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`font-black ${perf ? "text-[#37474f]" : "text-white/80"}`}>賭け点</span>
        {CRASH_BETS.map((b) => (
          <button
            key={b}
            type="button"
            aria-label={`賭け点を${b}点にする`}
            aria-pressed={bet === b}
            disabled={flying}
            className={chipCls(perf, bet === b)}
            onClick={() => setBet(b)}
          >
            {b}点
          </button>
        ))}
        <span className={`ml-2 font-black ${perf ? "text-[#37474f]" : "text-white/80"}`}>自動で降りる</span>
        {AUTO_CASHOUTS.map((a) => (
          <button
            key={a}
            type="button"
            aria-label={a === 0 ? "自動で降りない" : `${a}倍で自動で降りる`}
            aria-pressed={autoAt === a}
            disabled={flying}
            className={chipCls(perf, autoAt === a)}
            onClick={() => setAutoAt(a)}
          >
            {a === 0 ? "なし" : `${a}倍`}
          </button>
        ))}
      </div>
      <p className={`text-center font-black ${perf ? "text-[20px] text-[#102027]" : "text-[18px] text-white"}`} role="status">
        {msg}
      </p>
      <div className="flex gap-2">
        {flying ? (
          <button
            type="button"
            aria-label={`今降りて${potential}点を受け取る`}
            className="flex-1 rounded-2xl bg-[#2e7d32] px-5 py-4 text-[22px] font-black text-white active:scale-[0.98]"
            onClick={cashOut}
          >
            降りる！ {potential.toLocaleString("ja-JP")}点
          </button>
        ) : (
          <button
            type="button"
            aria-label={`${Math.min(bet, chips)}点を賭けて打ち上げる`}
            className="flex-1 rounded-2xl bg-[#c62828] px-5 py-4 text-[22px] font-black text-white active:scale-[0.98] disabled:opacity-50"
            disabled={chips < 10}
            onClick={launch}
          >
            打ち上げ（{Math.min(bet, chips)}点）
          </button>
        )}
        <button
          type="button"
          aria-label={`精算して持ち点${chips}点を得点にする`}
          className={btnCls(perf)}
          disabled={flying}
          onClick={() => settle(chips)}
        >
          精算
        </button>
      </div>
    </div>
  );
}

// ---------- 狐の綱渡り ----------
// 塔と塔のあいだの綱を渡る腕試し。←→（または左右ボタン）
// で体の傾きを戻し、風の突風に耐えながら星を集めて
// できるだけ遠くへ。傾きすぎると落ちる。

export function TightropeGame({ perf, power, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ dist: 0, stars: 0, wind: 0, over: false });
  const [started, setStarted] = useState(false);
  const st = useRef({
    running: false, done: false, tilt: 0, tiltVel: 0, dist: 0,
    stars: 0, wind: 0, windT: 0, gust: 0, gustT: 0, t: 0,
    left: false, right: false, starAt: [] as number[], got: new Set<number>(),
    fallY: 0,
  });
  const audioRef = useRef<AudioContext | null>(null);

  const beep = (freq: number, dur = 0.09) => {
    if (perf) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* sound is decoration */ }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = st.current;
    const W = canvas.width, H = canvas.height;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (perf) { ctx.fillStyle = "#ffffff"; }
    else {
      sky.addColorStop(0, "#1a2a6e");
      sky.addColorStop(0.6, "#3a4a9e");
      sky.addColorStop(1, "#7e6bb8");
      ctx.fillStyle = sky;
    }
    ctx.fillRect(0, 0, W, H);
    if (!perf) {
      for (let i = 0; i < 70; i++) {
        const sx = ((i * 211.3 - s.dist * 6) % W + W) % W;
        const sy = (i * 83.7) % (H * 0.6);
        ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 4) * 0.16})`;
        ctx.beginPath(); ctx.arc(sx, sy, i % 6 === 0 ? 2.2 : 1.2, 0, Math.PI * 2); ctx.fill();
      }
      // moon
      ctx.fillStyle = "#f4ecd8";
      ctx.beginPath(); ctx.arc(W - 86, 64, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#232f73";
      ctx.beginPath(); ctx.arc(W - 70, 54, 26, 0, Math.PI * 2); ctx.fill();
      // cloud sea below
      for (let i = 0; i < 12; i++) {
        const cx = ((i * 173 - s.dist * 22) % (W + 220) + W + 220) % (W + 220) - 110;
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.beginPath();
        ctx.ellipse(cx, H - 34 + (i % 3) * 14, 92, 24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // far floating islands
      ctx.fillStyle = "rgba(40,52,110,0.55)";
      for (let i = 0; i < 4; i++) {
        const ix = ((i * 331 - s.dist * 12) % (W + 320) + W + 320) % (W + 320) - 160;
        const iy = 268 + (i % 2) * 44;
        ctx.beginPath();
        ctx.moveTo(ix - 70, iy); ctx.lineTo(ix - 14, iy + 44);
        ctx.lineTo(ix + 24, iy + 34); ctx.lineTo(ix + 70, iy);
        ctx.closePath(); ctx.fill();
      }
    }
    const ropeY = 248;
    const foxX = W * 0.42;
    // towers at both ends of the visible span
    const tower = (x: number) => {
      ctx.fillStyle = perf ? "#102027" : "#141c33";
      ctx.beginPath();
      ctx.moveTo(x - 30, H); ctx.lineTo(x - 20, ropeY - 6);
      ctx.lineTo(x + 20, ropeY - 6); ctx.lineTo(x + 30, H);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.arc(x, ropeY - 8, 24, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath(); ctx.arc(x, ropeY - 40, 4.5, 0, Math.PI * 2); ctx.fill();
      if (!perf) {
        ctx.fillStyle = "#ffe082";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(x + Math.sin(i * 1.6) * 9, ropeY + 42 + i * 44, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    const spanPx = 9; // px per metre
    const leftTowerX = foxX - s.dist * spanPx;
    if (leftTowerX > -80) tower(leftTowerX);
    // rope with a sag that follows the fox
    ctx.strokeStyle = perf ? "#102027" : "#e8ddc4";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, ropeY - 4);
    ctx.quadraticCurveTo(foxX, ropeY + 16 + Math.abs(s.tilt) * 10, W, ropeY - 4);
    ctx.stroke();
    // distance flags every 10m
    ctx.font = "800 14px 'M PLUS Rounded 1c', sans-serif";
    ctx.textAlign = "center";
    for (let m = Math.floor(s.dist / 10) * 10; m < s.dist + 46; m += 10) {
      if (m <= 0) continue;
      const x = foxX + (m - s.dist) * spanPx;
      if (x < 0 || x > W) continue;
      ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.75)";
      ctx.fillRect(x, ropeY - 22, 2.4, 20);
      ctx.beginPath();
      ctx.moveTo(x + 2, ropeY - 22); ctx.lineTo(x + 17, ropeY - 16); ctx.lineTo(x + 2, ropeY - 10);
      ctx.closePath();
      ctx.fillStyle = "#ef5350";
      ctx.fill();
      ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.85)";
      ctx.fillText(`${m}m`, x + 4, ropeY + 34);
    }
    // stars to collect on the rope
    for (const at of s.starAt) {
      if (s.got.has(at)) continue;
      const x = foxX + (at - s.dist) * spanPx;
      if (x < -30 || x > W + 30) continue;
      const bob = Math.sin(s.t * 3 + at) * 5;
      ctx.save();
      ctx.translate(x, ropeY - 34 + bob);
      ctx.rotate(Math.sin(s.t * 2 + at) * 0.25);
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 13 : 5.6;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // wind streaks
    if (!perf && Math.abs(s.wind) > 0.25) {
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 7; i++) {
        const wy = 70 + i * 34;
        const wx = ((i * 197 + s.t * 260 * Math.sign(s.wind)) % (W + 160) + W + 160) % (W + 160) - 80;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.sign(s.wind) * (34 + Math.abs(s.wind) * 30), wy);
        ctx.stroke();
      }
    }
    // the fox, balancing pole in paws
    const fy = ropeY + 8 + s.fallY;
    ctx.save();
    ctx.translate(foxX, fy);
    ctx.rotate(s.tilt);
    ctx.strokeStyle = perf ? "#102027" : "#8d6e63";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-72, -52); ctx.lineTo(72, -52); ctx.stroke();
    ctx.fillStyle = "#ffd54f";
    ctx.beginPath(); ctx.arc(-72, -52, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(72, -52, 7, 0, Math.PI * 2); ctx.fill();
    ctx.font = "46px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🦊", 0, -18);
    ctx.restore();
    // tilt meter
    const meterW = 300, meterX = (W - meterW) / 2, meterY = H - 30;
    ctx.fillStyle = perf ? "#eceff1" : "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.roundRect(meterX, meterY, meterW, 14, 7);
    ctx.fill();
    ctx.fillStyle = Math.abs(s.tilt) > 0.55 ? "#ef5350" : "#ffd54f";
    const needleX = meterX + meterW / 2 + (s.tilt / 0.85) * (meterW / 2);
    ctx.beginPath();
    ctx.arc(Math.max(meterX + 8, Math.min(meterX + meterW - 8, needleX)), meterY + 7, 9, 0, Math.PI * 2);
    ctx.fill();
  };

  useEffect(() => { draw(); }, [perf]);

  const finish = () => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    s.running = false;
    const score = Math.floor(s.dist) * 10 + s.stars * 100;
    onFinish(score, Math.min(1, score / 2200),
      `綱渡り ${Math.floor(s.dist)}m・星${s.stars}個`);
  };

  const start = () => {
    const s = st.current;
    if (s.running || s.done) return;
    s.running = true;
    s.starAt = Array.from({ length: 60 }, (_, i) => 14 + i * 11 + ((i * 37) % 5));
    setStarted(true);
    let last = performance.now();
    const tick = (now: number) => {
      if (!s.running) return;
      let dt = Math.min(0.033, (now - last) / 1000);
      if (!Number.isFinite(dt) || dt < 0) dt = 0.016;
      last = now;
      s.t += dt;
      // wind: slow wander plus gusts that grow with distance;
      // gear (power) steadies the pole a little
      s.windT -= dt;
      if (s.windT <= 0) {
        s.windT = 1.3 + Math.random() * 1.8;
        s.gust = (Math.random() * 2 - 1) * (0.5 + Math.min(3.2, s.dist / 30));
      }
      s.wind += (s.gust - s.wind) * Math.min(1, dt * 1.6);
      const steady = 1 - Math.min(4, power) * 0.06;
      const push = (s.right ? 1 : 0) - (s.left ? 1 : 0);
      // inverted-pendulum feel: tilt feeds itself, hands fight it
      const sway = (1.5 + Math.min(1.6, s.dist / 110)) * steady;
      s.tiltVel += (s.tilt * sway + s.wind * 0.55 + push * 3.8) * dt;
      s.tiltVel *= Math.pow(0.5, dt);
      if (!Number.isFinite(s.tiltVel)) s.tiltVel = 0;
      if (!Number.isFinite(s.tilt)) s.tilt = 0;
      if (!Number.isFinite(s.dist)) s.dist = 0;
      if (!Number.isFinite(s.wind)) s.wind = 0;
      s.tilt += s.tiltVel * dt;
      const speed = 2.6 + Math.min(2.6, s.dist / 55);
      s.dist += speed * dt * Math.max(0.25, 1 - Math.abs(s.tilt) * 0.7);
      for (const at of s.starAt) {
        if (!s.got.has(at) && Math.abs(at - s.dist) < 0.9 && Math.abs(s.tilt) < 0.62) {
          s.got.add(at);
          s.stars += 1;
          beep(1180, 0.1);
        }
      }
      if (Math.abs(s.tilt) > 0.85) {
        s.fallY += 300 * dt;
        draw();
        if (s.fallY > 190) {
          setHud({ dist: Math.floor(s.dist), stars: s.stars, wind: s.wind, over: true });
          beep(220, 0.35);
          finish();
          return;
        }
        requestAnimationFrame(tick);
        return;
      }
      setHud({ dist: Math.floor(s.dist), stars: s.stars, wind: s.wind, over: false });
      draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") st.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d") st.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") st.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d") st.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      st.current.running = false;
    };
  }, []);

  const holdBtn = (label: string, key: "left" | "right") => (
    <button
      type="button"
      aria-label={key === "left" ? "左へ傾きを戻す（長押し）" : "右へ傾きを戻す（長押し）"}
      className="flex-1 rounded-2xl bg-white/15 px-5 py-5 text-[26px] font-black text-white active:bg-white/30"
      style={perf ? { background: "#102027" } : undefined}
      onPointerDown={(e) => { e.preventDefault(); st.current[key] = true; }}
      onPointerUp={() => { st.current[key] = false; }}
      onPointerLeave={() => { st.current[key] = false; }}
      onPointerCancel={() => { st.current[key] = false; }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <Hud perf={perf}>
        <span>{hud.dist}m</span>
        <span>星 {hud.stars}個</span>
        <span>
          風 {hud.wind > 0.25 ? "→".repeat(Math.min(3, Math.ceil(hud.wind * 2)))
            : hud.wind < -0.25 ? "←".repeat(Math.min(3, Math.ceil(-hud.wind * 2))) : "なし"}
        </span>
        <span>得点 {hud.dist * 10 + hud.stars * 100}</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={720}
        height={420}
        className="w-full rounded-3xl"
        aria-label="狐の綱渡りの画面。左右で傾きを戻して綱を渡る"
      />
      {!started ? (
        <button
          type="button"
          aria-label="綱渡りを始める"
          className="rounded-2xl bg-[#c62828] px-5 py-4 text-[22px] font-black text-white active:scale-[0.98]"
          onClick={start}
        >
          綱を渡り始める（←→で傾きを戻す）
        </button>
      ) : (
        <div className="flex gap-3">
          {holdBtn("◀ 左", "left")}
          {holdBtn("右 ▶", "right")}
        </div>
      )}
      <p className={`text-center font-black ${perf ? "text-[19px] text-[#102027]" : "text-[17px] text-white/85"}`}>
        傾いた向きと反対へ押し戻そう。風が強いほど、遠くへ行くほど揺れる。星は100点、1mで10点
      </p>
    </div>
  );
}
