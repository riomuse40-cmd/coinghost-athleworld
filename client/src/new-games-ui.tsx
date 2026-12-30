// 新作2種（2026-12-19）: ギャンブルホールの新台
// 「星屑クラッシュ」と、遊び広場の腕試し「狐の綱渡り」。
// どちらも既存の棚・台フロアの中に置くので、広間や
// ホールの密度は上がらない。精算は他と同方式:
// 参加費→持ち点1000点、精算時の持ち点が得点。
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CardGameProps } from "./cards-ui";
import { crashPointFor } from "./play";
import { longGapShiftMs, stageFinish, stageShadow } from "./mini-stage";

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

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf ? "bg-[#102027] text-[1.3125rem] text-white" : "bg-white/15 text-[1.1875rem] text-white"
  }`;
const chipCls = (perf: boolean, active: boolean) =>
  `rounded-full px-4 py-2 font-black tabular-nums active:scale-[0.97] ${
    active
      ? "bg-[#c62828] text-white"
      : perf
        ? "bg-[#eceff1] text-[#102027]"
        : "bg-white/12 text-white"
  } ${perf ? "text-[1.1875rem]" : "text-[1.0312rem]"}`;

// ---------- 星屑クラッシュ ----------
// 倍率が指数で跳ね上がる星のロケット。墜落する前に
// 降りれば倍率ぶん持ち点が増え、墜落すれば賭け点は消える。
// 墜落点は crashPointFor（play.ts）: 最低でも1.02倍まで
// 上がってから墜落する。1.00倍の即撃墜はない。
// 配当強化（power）は墜落点を少しだけ先へずらす。

// cg-round67: 飛行の時計は実時間で進むため、タブ非表示で
// 描画が止まっている間も倍率だけ進み、復帰した瞬間に
// 墜落扱いになった（自動で降りる設定でも墜落判定が先）。
// 非表示だった時間ぶん開始時刻をずらして飛行を止める
export function shiftCrashClock(
  t0: number, hiddenAt: number, visibleAt: number,
): number {
  if (!Number.isFinite(t0) || !Number.isFinite(hiddenAt) ||
      !Number.isFinite(visibleAt) || hiddenAt <= 0 ||
      visibleAt <= hiddenAt)
    return t0;
  return t0 + (visibleAt - hiddenAt);
}

const CRASH_BETS = [100, 250, 500, 1000] as const;
const AUTO_CASHOUTS = [0, 1.5, 2, 3, 5] as const;

export function CrashGame({ perf, power, onFinish }: CardGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState(250);
  const [betText, setBetText] = useState("");
  const [betError, setBetError] = useState("");
  const [autoAt, setAutoAt] = useState(0);
  // the launch handler reads the auto-cashout choice from
  // this ref, written in the same click that sets the
  // state: a fast 設定→打ち上げ sequence must never
  // launch with the previous choice because the re-render
  // had not committed yet (measured 2026-12-28: rapid
  // clicks crashed at 2.41x past a 1.5x auto-cashout)
  const autoAtRef = useRef(0);
  const [phase, setPhase] = useState<"ready" | "flying" | "crashed" | "cashed">("ready");
  const [mult, setMult] = useState(1);
  const [msg, setMsg] = useState("賭け点を決めて打ち上げよう。墜落する前に降りるのが勝負");
  const [history, setHistory] = useState<number[]>([]);
  const [lastNet, setLastNet] = useState(0);
  const st = useRef({
    flying: false, t0: 0, crashAt: 1, bet: 0, autoAt: 0,
    trail: [] as { t: number; m: number }[], done: false, beepAt: 1,
    hiddenAt: 0, lastTick: 0,
  });
  useEffect(() => {
    // 検査75巡目: タブ非表示だけでなく、ウィンドウの
    // フォーカス喪失（blur）でも飛行時計を止める。
    // 見ていない間に倍率だけ進んで墜落しない
    const onAway = () => {
      const s = st.current;
      if (s.flying && s.hiddenAt === 0) s.hiddenAt = performance.now();
    };
    const onBack = () => {
      const s = st.current;
      if (s.flying && s.hiddenAt > 0) {
        s.t0 = shiftCrashClock(s.t0, s.hiddenAt, performance.now());
        s.hiddenAt = 0;
      }
    };
    const onVisibility = () => {
      if (document.hidden) onAway(); else onBack();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onAway);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onAway);
      window.removeEventListener("focus", onBack);
    };
  }, []);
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
      // round 58: keep the ref in step synchronously, so
      // a settle pressed in the same tick as landing
      // cannot settle the pre-gain chips shown on screen
      chipsRef.current += gain;
      setChips(chipsRef.current);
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
    // 持ち点が尽きたら同じ席で自動精算 (2026-12-30):
    // 持ち点10未満では打ち上げボタンが無効のまま
    // 精算しかできず、席が死んで見えた。他の台と
    // 同じく持ち点0で精算へ進み、1点以上残れば
    // そのまま全額で再打ち上げできる
    if (chipsRef.current < 1)
      window.setTimeout(() => settle(chipsRef.current), 900);
  };

  const launch = () => {
    const s = st.current;
    if (s.flying || s.done) return;
    // the button promises min(bet, chips): stake exactly
    // that, so a short stack launches all-in as labelled
    const b = Math.min(bet, chipsRef.current);
    if (b < 1) {
      setMsg("賭け点が持ち点に合っていない。賭け点を直そう");
      return;
    }
    chipsRef.current -= b;
    setChips(chipsRef.current);
    // crash point from crashPointFor: always past 1.02x
    // before it can fall; payout power nudges the point
    // a little further out.
    s.crashAt = crashPointFor(Math.random(), power);
    s.bet = b;
    s.autoAt = autoAtRef.current;
    s.trail = [{ t: 0, m: 1 }];
    s.beepAt = 1.25;
    s.t0 = performance.now();
    s.lastTick = s.t0;
    s.flying = true;
    setPhase("flying");
    setMult(1);
    setLastNet(0);
    setMsg("飛んでる！ 墜落する前に降りよう");
    beep(520, 0.1);
    const tick = () => {
      if (!s.flying) return;
      // cg-round71: sleep with no visibilitychange jumped
      // the multiplier past the crash point (and past the
      // auto-cashout) on the first frame back; shift the
      // flight clock by the blank like the hidden path
      const nowMs = performance.now();
      s.t0 += longGapShiftMs(s.lastTick, nowMs);
      s.lastTick = nowMs;
      const t = (nowMs - s.t0) / 1000;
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
    // a tap landing before the first frame back from a
    // long blank gets the same clock shift as the tick
    const nowMs = performance.now();
    s.t0 += longGapShiftMs(s.lastTick, nowMs);
    s.lastTick = nowMs;
    const t = (nowMs - s.t0) / 1000;
    const m = Math.exp(t * 0.2);
    if (m < 1.02) return; // 1.02倍までは降りられない
    if (m >= s.crashAt) { endFlight(null); return; }
    setMult(m);
    endFlight(m);
  };

  const flying = phase === "flying";
  const potential = Math.floor(st.current.bet * mult);
  return (
    <div className="flex flex-col gap-3">
      <Hud perf={perf}>
        <span>持ち点 {chips.toLocaleString("ja-JP")}点</span>
        <span className={lastNet > 0 ? "text-[#a5d6a7]" : lastNet < 0 ? "text-[#ef9a9a]" : ""}>
          {lastNet !== 0 ? `前回 ${lastNet > 0 ? "+" : ""}${lastNet}点` : "1000点でトントン"}
        </span>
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
          style={{ fontSize: perf ? "2.75rem" : "3.25rem" }}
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
        <input
          type="text" inputMode="numeric"
          aria-label="賭け点を直接入力（1点以上、持ち点まで）"
          placeholder="賭け点 例 37"
          value={betText}
          disabled={flying}
          onChange={(e) => { setBetText(e.target.value); setBetError(""); }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            const t = betText.replace(/[,，\s]/g, "");
            const v = Number(t);
            if (!/^\d+$/.test(t) || !(v >= 1)) setBetError("賭け点は1点以上の数字で入れてね");
            else if (v > chips) setBetError(`持ち点を超えている（持ち点 ${chips}点）`);
            else { setBetError(""); setBet(v); }
          }}
          className={`h-10 w-36 rounded-full px-3.5 font-black tabular-nums outline-none ${
            perf
              ? "bg-[#eceff1] text-[1.0625rem] text-[#102027] ring-2 ring-[#102027]/30"
              : "bg-black/40 text-[1rem] text-white ring-1 ring-white/35 placeholder:text-white/45"
          }`}
        />
        <button type="button" aria-label="入力した賭け点を設定する"
          disabled={flying} className={chipCls(perf, false)}
          onClick={() => {
            const t = betText.replace(/[,，\s]/g, "");
            const v = Number(t);
            if (!/^\d+$/.test(t) || !(v >= 1)) setBetError("賭け点は1点以上の数字で入れてね");
            else if (v > chips) setBetError(`持ち点を超えている（持ち点 ${chips}点）`);
            else { setBetError(""); setBet(v); }
          }}>
          設定
        </button>
        <span className={`font-black tabular-nums ${perf ? "text-[#37474f]" : "text-[#ffd54f]"}`}
          role="status">
          いま {bet}点
        </span>
        {betError && (
          <span className="w-full font-black text-[#ef9a9a]" role="alert">{betError}</span>
        )}
        <span className={`ml-2 font-black ${perf ? "text-[#37474f]" : "text-white/80"}`}>自動で降りる</span>
        {AUTO_CASHOUTS.map((a) => (
          <button
            key={a}
            type="button"
            aria-label={a === 0 ? "自動で降りない" : `${a}倍で自動で降りる`}
            aria-pressed={autoAt === a}
            disabled={flying}
            className={chipCls(perf, autoAt === a)}
            onClick={() => { autoAtRef.current = a; setAutoAt(a); }}
          >
            {a === 0 ? "なし" : `${a}倍`}
          </button>
        ))}
      </div>
      <p className={`text-center font-black ${perf ? "text-[1.25rem] text-[#102027]" : "text-[1.125rem] text-white"}`} role="status">
        {msg}
      </p>
      <div className="flex gap-2">
        {flying ? (
          <button
            type="button"
            aria-label={`今降りて${potential}点を受け取る`}
            className="flex-1 rounded-2xl bg-[#2e7d32] px-5 py-4 text-[1.375rem] font-black text-white active:scale-[0.98]"
            onClick={cashOut}
          >
            降りる！ {potential.toLocaleString("ja-JP")}点
          </button>
        ) : (
          <button
            type="button"
            aria-label={`${Math.min(bet, chips)}点を賭けて打ち上げる`}
            className="flex-1 rounded-2xl bg-[#c62828] px-5 py-4 text-[1.375rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
            disabled={chips < 1}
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
          onClick={() => settle(chipsRef.current)}
        >
          精算
        </button>
      </div>
    </div>
  );
}

// ---------- 狐の綱渡り ----------
// Eight rope courses between towers. The fox moves only
// while 進む is held; balance is an inverted pendulum
// leaned against with the pole, gusts and birds are
// telegraphed so the player chooses advance / stop /
// crouch, and idling from the start falls to the wind
// with a score of exactly zero. Clearing opens the
// next course and tightens the cleared course for the
// re-challenge. Crossings carry home 風の星屑 for
// permanent upgrades that survive rebirth. Three ways
// to cross (2026-12-21): 一本渡り (one course),
// 連渡挑戦 (from the chosen course up to the eighth in
// a row for one fee, continue / cash-out after every
// clear, shards pay the streak bonus), and 真剣渡り
// (a cleared course again with conditions one step
// tighter, shards half again as much, score divided
// back). The settled score is converted by
// ropeConvertScore so upgrades and gear buy clears and
// shards, never settlement margin. The run itself is
// rope-core.ts; this file only draws it. Every course
// has its own scenery and every warning its own shape;
// performance mode keeps the flat white stage and big
// text, light mode thins the scenery.

import {
ROPE_COURSES, ROPE_SHIN_CLEAR_BONUS, ROPE_SHIN_SCORE_DIV,
ROPE_SHIN_SHARD_MUL, ROPE_UPGRADES, type RopeCourseDef,
ropeConvertScore, ropeGust, ropeHarvestMul, ropeShardGain,
ropeStreakScore, ropeStreakShardBonus, ropeSway, ropeTimeLimit,
ropeUpgradeCost, ropeUpgradeText,
} from "./play";
import {
createRopeRun, stepRope, type RopeInput, type RopeState,
} from "./rope-core";

export interface TightropeGameProps extends CardGameProps {
  muted: boolean;
  ropeShards: number;
  ropeUpgrades: Record<string, number>;
  ropeBestTier: number;
  ropeBestClearSec: number;
  ropeTierWins: Record<string, number>;
  ropeStreakBest: number;
  ropeShinBestTier: number;
  onBuyRopeUpgrade: (id: string) => boolean;
  onRopeRun: (shards: number, tierCleared: number, clearSec: number,
    extra?: { clearedTiers?: number[]; streakWins?: number;
      shinTier?: number }) => void;
}

type RopeMode = "single" | "streak" | "shin";

export function TightropeGame(props: TightropeGameProps) {
  const { light, perf, power, onFinish } = props;
  const [phase, setPhase] = useState<"select" | "run">("select");
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, props.ropeBestTier + 1)));
  const [mode, setMode] = useState<RopeMode>("single");
  const [music, setMusic] = useState(true);
  const [mirror, setMirror] = useState(() => ({
    shards: props.ropeShards,
    upgrades: { ...props.ropeUpgrades },
  }));
  const [hud, setHud] = useState({
    dist: 0, length: 60, stars: 0, starMax: 6, timeLeft: 75,
    shards: 0, msg: "", over: false, courseName: "",
    streakWins: 0, between: false, nextName: "",
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef<RopeState | null>(null);
  const inputRef = useRef<RopeInput>({ lean: 0, advance: false, crouch: false });
  const keysRef = useRef({ left: false, right: false, advance: false, crouch: false });
  const doneRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const musicRef = useRef<{ timer: number; step: number } | null>(null);
  const msgRef = useRef<{ text: string; until: number }>({ text: "", until: 0 });
  const fallRef = useRef(0);
  // 連渡挑戦 bookkeeping across the courses of one fee
  const streakRef = useRef<{
    scores: number[]; shards: number; cleared: number[];
    fastest: number; between: boolean;
  }>({ scores: [], shards: 0, cleared: [], fastest: 0, between: false });
  const modeRef = useRef<RopeMode>("single");

  const def = (ROPE_COURSES.find((c) => c.tier === tier) ??
    ROPE_COURSES[0]) as RopeCourseDef;
  const clearLv = props.ropeTierWins[String(tier)] ?? 0;
  const unlocked = tier <= props.ropeBestTier + 1;
  const shinOpen = tier <= props.ropeBestTier;
  const effMode: RopeMode = mode === "shin" && !shinOpen ? "single" : mode;
  const upgradeLvTotal = Object.values(mirror.upgrades)
    .reduce((a, b) => a + b, 0);

  const audio = (): AudioContext | null => {
    if (perf || props.muted) return null;
    try {
      audioRef.current ??= new AudioContext();
      if (audioRef.current.state === "suspended")
        void audioRef.current.resume();
      return audioRef.current;
    } catch { return null; }
  };
  const tone = (freq: number, dur = 0.1, type: OscillatorType = "triangle",
    vol = 0.06, slideTo = 0) => {
    const ctx = audio();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo > 0)
        osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* sound is decoration */ }
  };

  // generated BGM: a slow pentatonic sway that quickens
  // with the course tier; light mode keeps bass only,
  // performance mode and the toggle silence it
  useEffect(() => {
    if (phase !== "run" || !music || perf || props.muted) return;
    const scale = [262, 294, 330, 392, 440, 523];
    const beat = Math.max(0.24, 0.42 - tier * 0.02);
    const state = { timer: 0, step: 0 };
    musicRef.current = state;
    const tick = () => {
      const i = state.step++;
      if (!light || i % 2 === 0)
        tone((scale[(i * 2 + Math.floor(i / 4)) % scale.length] ?? 262) / 2, beat * 0.9,
          "sine", 0.035);
      if (!light && i % 4 === 2)
        tone(scale[(i + 2) % scale.length] ?? 330, beat * 0.7, "triangle", 0.022);
      state.timer = window.setTimeout(tick, beat * 1000);
    };
    tick();
    return () => window.clearTimeout(state.timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, music, perf, light, tier, props.muted]);

  const draw = () => {
    const canvas = canvasRef.current;
    const s = runRef.current;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    const ropeY = 252;
    const foxX = W * 0.42;
    const spanPx = 9; // px per metre
    const xOf = (m: number) => foxX + (m - s.dist) * spanPx;
    if (perf) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, s.def.sky[0]);
      sky.addColorStop(1, s.def.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < (light ? 24 : 64); i++) {
        const sx = ((i * 211.3 - s.dist * 5) % W + W) % W;
        const sy = (i * 83.7) % (H * 0.55);
        ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 4) * 0.16})`;
        ctx.beginPath(); ctx.arc(sx, sy, i % 6 === 0 ? 2.2 : 1.2, 0, Math.PI * 2); ctx.fill();
      }
      // --- course scenery, one set per course ---
      const t = s.def.tier;
      if (t === 2 || t === 1) {
        // moon: a fat crescent on 月見の綱, smaller on 星屑の綱
        const mr = t === 2 ? 44 : 27;
        ctx.fillStyle = "#f4ecd8";
        ctx.beginPath(); ctx.arc(W - 96, 66, mr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = s.def.sky[0];
        ctx.beginPath(); ctx.arc(W - 96 + mr * 0.55, 66 - mr * 0.3, mr * 0.85, 0, Math.PI * 2); ctx.fill();
      }
      if (t === 1 && !light) {
        // shooting stars over 星屑の綱
        ctx.strokeStyle = "rgba(255,248,225,0.8)";
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 3; i++) {
          const px = ((i * 331 + s.t * 90) % (W + 240) + W + 240) % (W + 240) - 120;
          const py = 40 + i * 46 + ((s.t * 34 + i * 70) % 60);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 44, py + 18); ctx.stroke();
          ctx.fillStyle = "#fff8e1";
          ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (t === 2) {
        // pine silhouettes under 月見の綱
        ctx.fillStyle = "rgba(10,16,40,0.85)";
        const n = light ? 6 : 11;
        for (let i = 0; i < n; i++) {
          const px = ((i * 149 - s.dist * 14) % (W + 160) + W + 160) % (W + 160) - 80;
          const ph = 64 + (i % 3) * 22;
          ctx.beginPath();
          ctx.moveTo(px, H - ph); ctx.lineTo(px - 20, H - ph * 0.45);
          ctx.lineTo(px - 7, H - ph * 0.45); ctx.lineTo(px - 24, H);
          ctx.lineTo(px + 24, H); ctx.lineTo(px + 7, H - ph * 0.45);
          ctx.lineTo(px + 20, H - ph * 0.45);
          ctx.closePath(); ctx.fill();
        }
      }
      if (t === 3) {
        // rock spires under 岩山の綱
        const n = light ? 5 : 9;
        for (let i = 0; i < n; i++) {
          const px = ((i * 187 - s.dist * 16) % (W + 200) + W + 200) % (W + 200) - 100;
          const ph = 90 + (i % 4) * 34;
          ctx.fillStyle = i % 2 ? "rgba(38,50,56,0.9)" : "rgba(55,71,79,0.9)";
          ctx.beginPath();
          ctx.moveTo(px - 42, H); ctx.lineTo(px - 8, H - ph);
          ctx.lineTo(px + 6, H - ph * 0.82); ctx.lineTo(px + 38, H);
          ctx.closePath(); ctx.fill();
          if (!light) {
            ctx.fillStyle = "rgba(255,248,225,0.75)";
            ctx.beginPath();
            ctx.moveTo(px - 8, H - ph); ctx.lineTo(px + 6, H - ph * 0.82);
            ctx.lineTo(px - 1, H - ph * 0.78);
            ctx.closePath(); ctx.fill();
          }
        }
      }
      if (t === 4) {
        // waterfall columns and spray at 滝の綱
        const n = light ? 2 : 3;
        for (let i = 0; i < n; i++) {
          const px = ((i * 317 - s.dist * 12) % (W + 260) + W + 260) % (W + 260) - 130;
          const grad = ctx.createLinearGradient(0, 60, 0, H);
          grad.addColorStop(0, "rgba(179,229,252,0.05)");
          grad.addColorStop(1, "rgba(179,229,252,0.5)");
          ctx.fillStyle = grad;
          ctx.fillRect(px - 26, 60, 52, H - 60);
          if (!light) {
            ctx.fillStyle = "rgba(225,245,254,0.8)";
            for (let j = 0; j < 12; j++) {
              const dy = ((j * 53 + s.t * 260) % (H - 70)) + 66;
              ctx.beginPath();
              ctx.arc(px - 20 + (j % 5) * 10, dy, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.beginPath();
            ctx.ellipse(px, H - 16, 58, 15, 0, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(225,245,254,0.35)";
            ctx.fill();
          }
        }
      }
      if (t === 5) {
        // valley walls closing in at 疾風の綱
        ctx.fillStyle = "rgba(20,10,38,0.88)";
        ctx.beginPath();
        ctx.moveTo(0, 40); ctx.lineTo(120, 150); ctx.lineTo(70, H);
        ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(W, 30); ctx.lineTo(W - 130, 160); ctx.lineTo(W - 64, H);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        if (!light) {
          // wind ribbons streaming through the valley
          ctx.strokeStyle = "rgba(255,236,179,0.5)";
          ctx.lineWidth = 3;
          for (let i = 0; i < 4; i++) {
            const wy = 110 + i * 52;
            const off = (s.t * (120 + i * 30) + i * 210) % (W + 200) - 100;
            ctx.beginPath();
            ctx.moveTo(off, wy);
            ctx.quadraticCurveTo(off + 70, wy - 16, off + 150, wy);
            ctx.stroke();
          }
        }
      }
      if (t === 6) {
        // sunset band and a distant flock at 夕凪の綱
        const band = ctx.createLinearGradient(0, H * 0.42, 0, H);
        band.addColorStop(0, "rgba(255,138,101,0)");
        band.addColorStop(1, "rgba(255,112,67,0.55)");
        ctx.fillStyle = band;
        ctx.fillRect(0, H * 0.42, W, H * 0.58);
        ctx.fillStyle = "#ffccbc";
        ctx.beginPath(); ctx.arc(W * 0.72, H - 74, 34, 0, Math.PI * 2); ctx.fill();
        if (!light) {
          ctx.strokeStyle = "rgba(38,24,54,0.9)";
          ctx.lineWidth = 2.6;
          for (let i = 0; i < 7; i++) {
            const bx = ((i * 113 - s.t * 26 - s.dist * 8) % (W + 120) + W + 120) % (W + 120) - 60;
            const by = 62 + (i % 3) * 26 + Math.sin(s.t * 3 + i) * 4;
            const flap = Math.sin(s.t * 9 + i * 1.7) * 5;
            ctx.beginPath();
            ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 4, bx + 11, by - flap);
            ctx.stroke();
          }
        }
      }
      if (t === 8) {
        // aurora bands and a ringed planet at 天空の綱
        if (!light) {
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = `rgba(${i === 1 ? "128,222,234" : "105,240,174"},${0.13 - i * 0.03})`;
            ctx.beginPath();
            ctx.moveTo(0, 46 + i * 30);
            for (let x = 0; x <= W; x += 60)
              ctx.lineTo(x, 46 + i * 30 + Math.sin(x / 130 + s.t * 0.7 + i) * 20);
            ctx.lineTo(W, 110 + i * 30); ctx.lineTo(0, 110 + i * 30);
            ctx.closePath(); ctx.fill();
          }
        }
        ctx.fillStyle = "#b39ddb";
        ctx.beginPath(); ctx.arc(96, 78, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(149,117,205,0.8)";
        ctx.beginPath(); ctx.ellipse(96, 86, 30, 9, 0, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = "rgba(255,248,225,0.85)";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(96, 78, 52, 14, -0.32, 0, Math.PI * 2); ctx.stroke();
      }
      if (!light) {
        for (let i = 0; i < 10; i++) {
          const cx = ((i * 173 - s.dist * 20) % (W + 220) + W + 220) % (W + 220) - 110;
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.ellipse(cx, H - 30 + (i % 3) * 13, 88, 22, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (s.def.rain > 0 && !light) {
        ctx.strokeStyle = "rgba(179,229,252,0.55)";
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 97 + s.t * 320) % W + W) % W;
          const ry = ((i * 61 + s.t * 520) % H + H) % H;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
        }
        // splash rings where rain lands on the cloud sea
        ctx.strokeStyle = "rgba(179,229,252,0.5)";
        for (let i = 0; i < 8; i++) {
          const rx = ((i * 131 + s.t * 60) % W + W) % W;
          const rr = 4 + ((s.t * 22 + i * 7) % 12);
          ctx.beginPath();
          ctx.ellipse(rx, H - 26 + (i % 3) * 10, rr, rr * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    const tower = (x: number, goal: boolean) => {
      ctx.fillStyle = perf ? "#102027" : "#141c33";
      ctx.beginPath();
      ctx.moveTo(x - 32, H); ctx.lineTo(x - 21, ropeY - 6);
      ctx.lineTo(x + 21, ropeY - 6); ctx.lineTo(x + 32, H);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x, ropeY - 8, 25, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = goal ? "#ffd54f" : "#90a4ae";
      ctx.beginPath(); ctx.arc(x, ropeY - 42, goal ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      if (!perf) {
        ctx.fillStyle = "#ffe082";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(x + Math.sin(i * 1.6) * 9, ropeY + 44 + i * 44, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (s.def.tier === 1) {
          // paper lanterns strung on the 星屑の綱 towers
          for (let i = 0; i < 3; i++) {
            const lx = x + (goal ? -30 : 30);
            const ly = ropeY - 26 + i * 30 + Math.sin(s.t * 2 + i) * 2;
            ctx.strokeStyle = "rgba(255,224,130,0.7)";
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(x, ropeY - 34 + i * 30); ctx.lineTo(lx, ly - 9); ctx.stroke();
            ctx.fillStyle = i % 2 ? "#ef9a9a" : "#ffe082";
            ctx.beginPath(); ctx.ellipse(lx, ly, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
        if (s.def.tier === 6 && goal) {
          // bird nest on the 夕凪の綱 goal tower
          ctx.fillStyle = "#6d4c41";
          ctx.beginPath(); ctx.ellipse(x + 18, ropeY - 30, 17, 8, 0, 0, Math.PI); ctx.fill();
          ctx.fillStyle = "#fff3e0";
          ctx.beginPath(); ctx.ellipse(x + 12, ropeY - 34, 5, 6, 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x + 23, ropeY - 34, 5, 6, -0.3, 0, Math.PI * 2); ctx.fill();
        }
        if (s.def.tier === 8 && goal) {
          // star crown finial on the 天空の綱 goal tower
          ctx.fillStyle = "#ffd54f";
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 17 : 7;
            const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + s.t * 0.4;
            const px = x + Math.cos(a) * r, py = ropeY - 62 + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        }
      }
    };
    if (xOf(0) > -90) tower(xOf(0), false);
    if (xOf(s.def.length) < W + 90) tower(xOf(s.def.length), true);
    // shake zones marked on the rope, frayed where it shakes
    for (const [a, b] of s.shakeAt) {
      const x1 = Math.max(0, xOf(a)), x2 = Math.min(W, xOf(b));
      if (x2 <= 0 || x1 >= W) continue;
      ctx.strokeStyle = "#ef5350";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, ropeY + 6);
      ctx.lineTo(x2, ropeY + 6);
      ctx.stroke();
      if (!perf && !light) {
        ctx.strokeStyle = "rgba(239,83,80,0.85)";
        ctx.lineWidth = 1.8;
        for (let x = x1 + 8; x < x2; x += 18) {
          const j = Math.sin(s.t * 26 + x) * 3;
          ctx.beginPath();
          ctx.moveTo(x, ropeY + 2 + j); ctx.lineTo(x - 5, ropeY - 8 + j);
          ctx.moveTo(x + 6, ropeY + 10 + j); ctx.lineTo(x + 11, ropeY + 19 + j);
          ctx.stroke();
        }
      }
    }
    // rope with a sag that follows the fox
    const shakeOff = s.inShake ? Math.sin(s.t * 26) * 3 : 0;
    ctx.strokeStyle = perf ? "#102027" : "#e8ddc4";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, ropeY - 4);
    ctx.quadraticCurveTo(foxX, ropeY + 16 + Math.abs(s.tilt) * 10 + shakeOff,
      W, ropeY - 4);
    ctx.stroke();
    if (s.def.rain > 0 && !perf) {
      // rain drips falling off the wet rope
      ctx.fillStyle = "rgba(179,229,252,0.85)";
      for (let i = 0; i < (light ? 4 : 9); i++) {
        const dx = ((i * 97 - s.dist * 9) % W + W) % W;
        const dy = ropeY + 12 + ((s.t * 190 + i * 37) % 64);
        ctx.beginPath(); ctx.ellipse(dx, dy, 2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // distance flags every 10m
    ctx.font = "800 14px 'M PLUS Rounded 1c', sans-serif";
    ctx.textAlign = "center";
    for (let m = Math.floor(s.dist / 10) * 10; m <= s.def.length; m += 10) {
      if (m <= 0) continue;
      const x = xOf(m);
      if (x < 0 || x > W) continue;
      ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.75)";
      ctx.fillRect(x, ropeY - 22, 2.4, 20);
      ctx.beginPath();
      ctx.moveTo(x + 2, ropeY - 22); ctx.lineTo(x + 17, ropeY - 16);
      ctx.lineTo(x + 2, ropeY - 10);
      ctx.closePath();
      ctx.fillStyle = m >= s.def.length ? "#ffd54f" : "#ef5350";
      ctx.fill();
      ctx.fillStyle = perf ? "#37474f" : "rgba(255,255,255,0.85)";
      ctx.fillText(`${m}メートル`, x + 4, ropeY + 36);
    }
    // stars on the rope
    for (const at of s.starAt) {
      if (s.gotStars.has(at)) continue;
      const x = xOf(at);
      if (x < -30 || x > W + 30) continue;
      const bob = perf ? 0 : Math.sin(s.t * 3 + at) * 5;
      ctx.save();
      ctx.translate(x, ropeY - 36 + bob);
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 13 : 5.6;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      if (!perf && !light) {
        ctx.fillStyle = "rgba(255,248,225,0.9)";
        ctx.beginPath(); ctx.arc(-3, -4, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // wind streaks, stronger while a gust blows
    const windShow = s.gustPhase === "blow"
      ? s.gustDir * (1 + s.gustStrength) : s.wind;
    if (!perf && Math.abs(windShow) > 0.3) {
      ctx.strokeStyle = s.gustPhase === "blow"
        ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 7; i++) {
        const wy = 66 + i * 34;
        const wx = ((i * 197 + s.t * 300 * Math.sign(windShow)) % (W + 160) +
          W + 160) % (W + 160) - 80;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.sign(windShow) * (36 + Math.abs(windShow) * 26), wy);
        ctx.stroke();
      }
    }
    // gust warning: leaves stream in from the side the
    // gust comes from, chevrons count the strength
    if (s.gustPhase === "warn") {
      const fromLeft = s.gustDir > 0;
      if (!perf && !light) {
        ctx.fillStyle = "rgba(165,214,167,0.9)";
        for (let i = 0; i < 10; i++) {
          const prog = ((s.t * 1.6 + i * 0.37) % 1);
          const lx = fromLeft ? prog * W * 0.5 : W - prog * W * 0.5;
          const ly = 90 + (i % 5) * 42 + Math.sin(s.t * 9 + i * 2.1) * 9;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(s.t * 7 + i);
          ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      const chevrons = s.gustStrength > 1.5 ? "≫≫≫"
        : s.gustStrength > 0.8 ? "≫≫" : "≫";
      ctx.fillStyle = perf ? "#c62828" : "#ffecb3";
      ctx.font = "900 30px 'M PLUS Rounded 1c', sans-serif";
      const arrow = fromLeft ? chevrons : chevrons.replace(/≫/g, "≪");
      const ax = fromLeft ? 76 : W - 76;
      ctx.fillText(arrow, ax, 120 + Math.sin(s.t * 10) * 4);
      ctx.font = "900 19px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillText("突風！", ax, 148);
    }
    // bird: a races over the clouds first, then
    // the body sweeps across during the swoop
    if (s.birdPhase !== "none") {
      const prog = s.birdPhase === "warn"
        ? 0.12 : 1 - Math.max(0, s.birdT) / 0.55;
      const bx = W * 0.95 - prog * W * 0.62;
      const by = 92 + prog * 96 + Math.sin(s.t * 18) * 5;
      if (!perf) {
        ctx.fillStyle = "rgba(10,14,34,0.4)";
        ctx.beginPath();
        ctx.ellipse(bx - 30, H - 44, 44, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        if (s.birdPhase === "warn" && !light) {
          // a loose feather drifting down ahead of the bird
          const fx = bx - 40 + Math.sin(s.t * 6) * 12;
          const fy2 = by + 34 + Math.sin(s.t * 4.4) * 8;
          ctx.fillStyle = "rgba(255,243,224,0.95)";
          ctx.save();
          ctx.translate(fx, fy2);
          ctx.rotate(Math.sin(s.t * 5) * 0.8);
          ctx.beginPath(); ctx.ellipse(0, 0, 11, 4.4, 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      ctx.fillStyle = perf ? "#102027" : "#263238";
      ctx.beginPath(); ctx.ellipse(bx, by, 21, 10, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx - 20, by - 5, 8, 0, Math.PI * 2); ctx.fill();
      const flap = Math.sin(s.t * 22) * 15;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 4); ctx.lineTo(bx + 8, by - 24 - flap);
      ctx.lineTo(bx + 20, by - 3); ctx.closePath(); ctx.fill();
      if (!perf && !light) {
        // wing bars and a pale belly
        ctx.fillStyle = "#eceff1";
        ctx.beginPath(); ctx.ellipse(bx + 2, by + 4, 13, 5, -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#90a4ae";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx - 2, by - 6); ctx.lineTo(bx + 9, by - 20 - flap);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffb300";
      ctx.beginPath();
      ctx.moveTo(bx - 27, by - 5); ctx.lineTo(bx - 37, by - 2);
      ctx.lineTo(bx - 27, by + 1); ctx.closePath(); ctx.fill();
      if (s.birdPhase === "warn") {
        ctx.fillStyle = perf ? "#c62828" : "#ffecb3";
        ctx.font = "900 19px 'M PLUS Rounded 1c', sans-serif";
        ctx.fillText("鳥！しゃがめ", bx, by - 34);
      }
    }
    // the fox with its balancing pole and a wind-blown scarf
    const fy = ropeY + 10 + fallRef.current;
    stageShadow(ctx, foxX, ropeY + 16, 30, perf);
    ctx.save();
    ctx.translate(foxX, fy);
    ctx.rotate(s.tilt);
    const crouch = s.crouching ? 13 : 0;
    ctx.strokeStyle = perf ? "#102027" : "#8d6e63";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-76, -54 + crouch); ctx.lineTo(76, -54 + crouch);
    ctx.stroke();
    ctx.fillStyle = "#ffd54f";
    ctx.beginPath(); ctx.arc(-76, -54 + crouch, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(76, -54 + crouch, 7, 0, Math.PI * 2); ctx.fill();
    if (!perf && !light) {
      // tassels swinging from the pole ends
      ctx.strokeStyle = "#c62828";
      ctx.lineWidth = 2.6;
      for (const px of [-76, 76]) {
        const sway = Math.sin(s.t * 6 + px) * 5 - s.tilt * 26;
        ctx.beginPath();
        ctx.moveTo(px, -48 + crouch);
        ctx.quadraticCurveTo(px + sway * 0.5, -36 + crouch, px + sway, -26 + crouch);
        ctx.stroke();
      }
    }
    // tail with a pale tip and a dark band
    ctx.fillStyle = perf ? "#102027" : "#e65100";
    ctx.beginPath();
    ctx.ellipse(-26, -22 + crouch, 20, 9, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = perf ? "#ffffff" : "#fff3e0";
    ctx.beginPath();
    ctx.ellipse(-38, -14 + crouch, 8, 5, 0.7, 0, Math.PI * 2); ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#bf360c";
      ctx.beginPath();
      ctx.ellipse(-31, -18 + crouch, 6, 6.4, 0.7, 0, Math.PI * 2); ctx.fill();
    }
    // body and belly
    ctx.fillStyle = perf ? "#102027" : "#ef6c00";
    ctx.beginPath();
    ctx.ellipse(0, -26 + crouch, 17, 21 - crouch * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#ffe0b2";
      ctx.beginPath();
      ctx.ellipse(3, -20 + crouch, 9, 13 - crouch * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // arm reaching up to the pole
      ctx.strokeStyle = "#e65100";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(8, -36 + crouch); ctx.lineTo(20, -52 + crouch);
      ctx.stroke();
    }
    // head, ears with pale inners, muzzle, cheek
    ctx.fillStyle = perf ? "#102027" : "#ef6c00";
    ctx.beginPath(); ctx.arc(4, -52 + crouch, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -62 + crouch); ctx.lineTo(-3, -78 + crouch);
    ctx.lineTo(3, -64 + crouch); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -64 + crouch); ctx.lineTo(14, -78 + crouch);
    ctx.lineTo(17, -61 + crouch); ctx.closePath(); ctx.fill();
    if (!perf) {
      ctx.fillStyle = "#ffccbc";
      ctx.beginPath();
      ctx.moveTo(-3.4, -65 + crouch); ctx.lineTo(-2.4, -73 + crouch);
      ctx.lineTo(1, -65.4 + crouch); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(11, -65 + crouch); ctx.lineTo(13.6, -73 + crouch);
      ctx.lineTo(15.4, -63.6 + crouch); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = perf ? "#ffffff" : "#fff3e0";
    ctx.beginPath();
    ctx.ellipse(10, -46 + crouch, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#263238";
    ctx.beginPath(); ctx.arc(9, -54 + crouch, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(17, -47 + crouch, 2.4, 0, Math.PI * 2); ctx.fill();
    if (!perf && !light) {
      ctx.fillStyle = "rgba(255,138,101,0.75)";
      ctx.beginPath(); ctx.arc(2, -46 + crouch, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    if (!perf) {
      // scarf streaming with the wind the fox feels
      const windFeel = s.gustPhase === "blow"
        ? s.gustDir * (1 + s.gustStrength) : s.wind;
      const stream = -14 - windFeel * 16;
      const flutter = Math.sin(s.t * 11) * 4;
      ctx.fillStyle = "#c62828";
      ctx.beginPath();
      ctx.moveTo(-4, -42 + crouch);
      ctx.quadraticCurveTo(stream, -40 + crouch + flutter,
        stream - 16, -34 + crouch + flutter * 1.6);
      ctx.quadraticCurveTo(stream + 2, -32 + crouch, -2, -34 + crouch);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1, -39 + crouch, 10, 5.4, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    // feet on the rope, stepping while advancing
    const step = s.moving && !perf ? Math.sin(s.t * 9) * 7 : 0;
    ctx.strokeStyle = perf ? "#102027" : "#bf360c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-4, -10 + crouch); ctx.lineTo(-4 + step, 0); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -10 + crouch); ctx.lineTo(6 - step, 0); ctx.stroke();
    ctx.restore();
    // tilt meter
    const meterW = 300, meterX = (W - meterW) / 2, meterY = H - 30;
    ctx.fillStyle = perf ? "#eceff1" : "rgba(255,255,255,0.2)";
    ctx.beginPath(); ctx.roundRect(meterX, meterY, meterW, 14, 7); ctx.fill();
    ctx.fillStyle = "#ef5350";
    ctx.fillRect(meterX, meterY, 34, 14);
    ctx.fillRect(meterX + meterW - 34, meterY, 34, 14);
    ctx.fillStyle = Math.abs(s.tilt) > 0.55 ? "#ef5350" : "#ffd54f";
    const needleX = meterX + meterW / 2 + (s.tilt / 0.85) * (meterW / 2);
    ctx.beginPath();
    ctx.arc(Math.max(meterX + 8, Math.min(meterX + meterW - 8, needleX)),
      meterY + 7, 9, 0, Math.PI * 2);
    ctx.fill();
    stageFinish(ctx, W, H, perf, light, "#ffd54f", performance.now());
  };

  const shardsOf = (run: RopeState): number => Math.floor(
    ropeShardGain(run.def.tier, run.clear,
      run.dist / run.def.length, run.stars,
      run.stars >= run.def.stars) *
    ropeHarvestMul(mirror.upgrades.harvest ?? 0));

  const finishAll = (
    rawScore: number, shards: number, note: string,
    extra: { clearedTiers?: number[]; streakWins?: number;
      shinTier?: number },
    fastest: number,
  ) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const converted = ropeConvertScore(rawScore, upgradeLvTotal, power);
    const score = modeRef.current === "shin"
      ? Math.round(converted / ROPE_SHIN_SCORE_DIV) : converted;
    const highest = Math.max(0, ...(extra.clearedTiers ?? [0]));
    props.onRopeRun(shards, highest, fastest, extra);
    onFinish(score, Math.min(1, score / 900), note);
  };

  const startCourse = (courseTier: number) => {
    const m = modeRef.current;
    const baseLv = props.ropeTierWins[String(courseTier)] ?? 0;
    const lv = m === "shin" ? baseLv + ROPE_SHIN_CLEAR_BONUS : baseLv;
    const s = createRopeRun(courseTier, {
      clearLv: lv, power, upgrades: mirror.upgrades,
    });
    runRef.current = s;
    fallRef.current = 0;
    inputRef.current = { lean: 0, advance: false, crouch: false };
    const cDef = (ROPE_COURSES.find((c) => c.tier === courseTier) ??
      ROPE_COURSES[0]) as RopeCourseDef;
    setHud({
      dist: 0, length: cDef.length, stars: 0, starMax: cDef.stars,
      timeLeft: s.timeLimit, shards: streakRef.current.shards,
      msg: m === "streak" && streakRef.current.cleared.length > 0
        ? `${cDef.name}へ進んだ。進むを長押しで渡ろう`
        : "進むを長押しで渡ろう。風の予告が出たらしゃがもう",
      over: false, courseName: cDef.name,
      streakWins: streakRef.current.cleared.length,
      between: false, nextName: "",
    });
    let last = performance.now();
    let hudT = 0;
    const tick = (now: number) => {
      const run = runRef.current;
      if (!run) return;
      let dt = Math.min(0.033, (now - last) / 1000);
      if (!Number.isFinite(dt) || dt < 0) dt = 0.016;
      last = now;
      if (streakRef.current.between) {
        draw();
        requestAnimationFrame(tick);
        return;
      }
      if (run.over) {
        if (run.fell && fallRef.current < 210) {
          fallRef.current += 320 * dt;
          draw();
          requestAnimationFrame(tick);
        }
        return;
      }
      const k = keysRef.current;
      const input: RopeInput = {
        lean: (inputRef.current.lean !== 0 ? inputRef.current.lean
          : (k.right ? 1 : 0) - (k.left ? 1 : 0)),
        advance: inputRef.current.advance || k.advance,
        crouch: inputRef.current.crouch || k.crouch,
      };
      const events = stepRope(run, dt, input);
      for (const ev of events) {
        if (ev.type === "gustWarn") {
          msgRef.current = {
            text: ev.dir > 0 ? "右から突風！しゃがむか備えよう"
              : "左から突風！しゃがむか備えよう",
            until: now + 1400,
          };
          tone(520, 0.16, "sine", 0.05, 760);
        } else if (ev.type === "gust") {
          tone(300, 0.4, "sawtooth", 0.028, 150);
        } else if (ev.type === "birdWarn") {
          msgRef.current = { text: "鳥が来る！しゃがもう", until: now + 1300 };
          tone(1560, 0.09, "square", 0.035, 1180);
          window.setTimeout(() => tone(1560, 0.09, "square", 0.035, 1180), 130);
        } else if (ev.type === "birdHit") {
          msgRef.current = { text: "鳥に当たった！", until: now + 1100 };
          tone(220, 0.2, "square", 0.06, 140);
        } else if (ev.type === "birdDodge") {
          msgRef.current = { text: "鳥をかわした", until: now + 1000 };
          tone(880, 0.1, "triangle", 0.05);
        } else if (ev.type === "star") {
          tone(1180, 0.1, "triangle", 0.06);
          window.setTimeout(() => tone(1560, 0.12, "triangle", 0.05), 70);
        } else if (ev.type === "shake") {
          msgRef.current = { text: "綱が揺れる区間！一気に渡ろう", until: now + 1400 };
          tone(180, 0.25, "sawtooth", 0.04, 120);
        } else if (ev.type === "fall") {
          tone(660, 0.55, "sine", 0.07, 110);
        } else if (ev.type === "clear") {
          tone(784, 0.14, "triangle", 0.07);
          window.setTimeout(() => tone(988, 0.14, "triangle", 0.07), 120);
          window.setTimeout(() => tone(1319, 0.22, "triangle", 0.07), 240);
        } else if (ev.type === "timeout") {
          tone(392, 0.3, "triangle", 0.06, 262);
        }
      }
      draw();
      hudT -= dt;
      if (hudT <= 0 || run.over) {
        hudT = 0.12;
        const shards = streakRef.current.shards + shardsOf(run);
        setHud((h) => ({
          ...h,
          dist: Math.floor(run.dist), length: run.def.length,
          stars: run.stars, starMax: run.def.stars,
          timeLeft: Math.max(0, Math.ceil(run.timeLimit - run.t)),
          shards,
          msg: run.over
            ? run.clear
              ? `渡り切った！風の星屑+${shardsOf(run)}個`
              : run.fell
                ? `落ちた。風の星屑+${shardsOf(run)}個`
                : `時間切れ。風の星屑+${shardsOf(run)}個`
            : now < msgRef.current.until ? msgRef.current.text
              : run.inShake ? "綱が揺れている"
                : run.crouching ? "しゃがんで耐えている"
                  : run.moving ? "進んでいる" : "止まっている。進むを長押し",
          over: run.over,
        }));
      }
      if (run.over) {
        const m2 = modeRef.current;
        const st = streakRef.current;
        if (m2 === "streak" && run.clear && run.def.tier < 8) {
          // 連渡挑戦: bank the crossing, offer the next rope
          st.scores.push(run.score);
          st.shards += shardsOf(run);
          st.cleared.push(run.def.tier);
          const sec = Math.round(run.t);
          if (st.fastest <= 0 || sec < st.fastest) st.fastest = sec;
          st.between = true;
          const next = ROPE_COURSES.find(
            (c) => c.tier === run.def.tier + 1);
          setHud((h) => ({
            ...h, between: true, over: false,
            streakWins: st.cleared.length,
            shards: st.shards,
            nextName: next?.name ?? "",
            msg: `${run.def.name}を渡り切った。${st.cleared.length}本連続。次の綱へ進むか、切り上げるか選ぼう`,
          }));
          requestAnimationFrame(tick);
          return;
        }
        window.setTimeout(() => {
          if (m2 === "streak") {
            const wins = st.cleared.length;
            const raw = ropeStreakScore(st.scores,
              run.clear ? null : run.score);
            const shards = st.shards +
              (run.clear ? shardsOf(run) : shardsOf(run)) +
              ropeStreakShardBonus(wins + (run.clear ? 1 : 0));
            const cleared = run.clear
              ? [...st.cleared, run.def.tier] : st.cleared;
            const sec = run.clear ? Math.round(run.t) : 0;
            const fastest = sec > 0 && (st.fastest <= 0 || sec < st.fastest)
              ? sec : st.fastest;
            finishAll(raw, shards,
              `狐の綱渡り 連渡挑戦 ${cleared.length}本連続`,
              { clearedTiers: cleared, streakWins: cleared.length },
              fastest);
          } else if (m2 === "shin") {
            const shards = Math.floor(
              shardsOf(run) * ROPE_SHIN_SHARD_MUL);
            finishAll(run.score, shards,
              `狐の綱渡り 真剣渡り ${run.def.name} ${Math.floor(run.dist)}メートル・星${run.stars}個${run.clear ? "・クリア" : ""}`,
              { clearedTiers: run.clear ? [run.def.tier] : [],
                shinTier: run.clear ? run.def.tier : 0 },
              run.clear ? Math.round(run.t) : 0);
          } else {
            finishAll(run.score, shardsOf(run),
              `狐の綱渡り ${run.def.name} ${Math.floor(run.dist)}メートル・星${run.stars}個${run.clear ? "・クリア" : ""}`,
              { clearedTiers: run.clear ? [run.def.tier] : [] },
              run.clear ? Math.round(run.t) : 0);
          }
        }, run.fell ? 850 : 650);
        if (run.fell) requestAnimationFrame(tick);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const start = () => {
    if (!unlocked || doneRef.current) return;
    modeRef.current = effMode;
    streakRef.current = {
      scores: [], shards: 0, cleared: [], fastest: 0, between: false,
    };
    setPhase("run");
    startCourse(tier);
  };

  const continueStreak = () => {
    const run = runRef.current;
    if (!run || !streakRef.current.between) return;
    streakRef.current.between = false;
    startCourse(run.def.tier + 1);
  };

  const cashOut = () => {
    const st = streakRef.current;
    if (!st.between || doneRef.current) return;
    st.between = false;
    const wins = st.cleared.length;
    const raw = ropeStreakScore(st.scores, null);
    const shards = st.shards + ropeStreakShardBonus(wins);
    finishAll(raw, shards,
      `狐の綱渡り 連渡挑戦 ${wins}本連続で切り上げ`,
      { clearedTiers: st.cleared, streakWins: wins },
      st.fastest);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") keysRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d") keysRef.current.right = true;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === " ")
        keysRef.current.advance = true;
      if (e.key === "ArrowDown" || e.key === "s") keysRef.current.crouch = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") keysRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d") keysRef.current.right = false;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === " ")
        keysRef.current.advance = false;
      if (e.key === "ArrowDown" || e.key === "s") keysRef.current.crouch = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      runRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase === "run") {
      draw();
      (window as unknown as { __rope?: unknown }).__rope = {
        state: () => runRef.current && {
          dist: runRef.current.dist, tilt: runRef.current.tilt,
          over: runRef.current.over, clear: runRef.current.clear,
          score: runRef.current.score, stars: runRef.current.stars,
          between: streakRef.current.between,
          streakWins: streakRef.current.cleared.length,
        },
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const holdBtn = (
    label: string, aria: string,
    apply: (down: boolean) => void, accent = false,
  ) => (
    <button
      type="button"
      aria-label={aria}
      className={`flex-1 rounded-2xl px-2 py-5 text-[1.3125rem] font-black text-white active:scale-[0.97] ${
        accent ? "bg-[#c62828]" : perf ? "bg-[#102027]" : "bg-white/15"}`}
      onPointerDown={(e) => { e.preventDefault(); apply(true); }}
      onPointerUp={() => apply(false)}
      onPointerLeave={() => apply(false)}
      onPointerCancel={() => apply(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );

  if (phase === "select") {
    const modeBtn = (m: RopeMode, label: string, desc: string) => (
      <button
        type="button"
        aria-label={`${label}を選ぶ。${desc}`}
        className={`flex-1 rounded-2xl px-3 py-2 text-left font-black ${
          mode === m
            ? "bg-[#c62828] text-white"
            : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"}`}
        onClick={() => setMode(m)}
      >
        <span className="block text-[1.0625rem]">{label}</span>
        <span className="block text-[0.8125rem] opacity-85">{desc}</span>
      </button>
    );
    return (
      <div className="flex flex-col gap-3">
        <Hud perf={perf}>
          <span>風の星屑 {mirror.shards}個</span>
          <span>渡った綱 {props.ropeBestTier}本</span>
          {props.ropeBestClearSec > 0 &&
            <span>最速クリア {Math.round(props.ropeBestClearSec)}秒</span>}
          {props.ropeStreakBest > 0 &&
            <span>連渡最高 {props.ropeStreakBest}本連続</span>}
          {props.ropeShinBestTier > 0 &&
            <span>真剣渡り最高 {ROPE_COURSES[props.ropeShinBestTier - 1]?.name}</span>}
          <button
            type="button"
            aria-label={music ? "音楽を止める" : "音楽を流す"}
            className="rounded-full bg-white/15 px-3 py-1 text-[0.9375rem] font-black text-white"
            style={perf ? { background: "#102027" } : undefined}
            onClick={() => setMusic((m) => !m)}
          >
            音楽 {music ? "入" : "切"}
          </button>
        </Hud>
        <div className="flex gap-2">
          {modeBtn("single", "一本渡り", "選んだ綱を1本渡る")}
          {modeBtn("streak", "連渡挑戦",
            "選んだ綱から8本目まで連続。連続ボーナスの星屑が付く")}
          {modeBtn("shin", "真剣渡り",
            shinOpen
              ? "条件が一段締まる。星屑1.5倍"
              : "渡り切った綱だけ選べる。星屑1.5倍")}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ROPE_COURSES.map((c) => {
            const open = c.tier <= props.ropeBestTier + 1;
            const lv = props.ropeTierWins[String(c.tier)] ?? 0;
            return (
              <button
                key={c.tier}
                type="button"
                disabled={!open}
                aria-label={open ? `${c.name}を選ぶ` : `${c.name}はまだ開いていない`}
                className={`rounded-2xl px-3 py-2 text-left font-black ${
                  tier === c.tier
                    ? "bg-[#c62828] text-white"
                    : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                } ${open ? "" : "opacity-45"}`}
                onClick={() => setTier(c.tier)}
              >
                <span className="block text-[1.0625rem]">
                  {c.tier}. {c.name}{open ? "" : "（未開放）"}
                </span>
                <span className="block text-[0.8125rem] opacity-85">
                  {c.title}・{c.length}メートル・星{c.stars}個
                  {lv > 0 ? `・クリア${lv}回で条件が締まった` : ""}
                </span>
              </button>
            );
          })}
        </div>
        <div className={`rounded-2xl px-4 py-3 font-black ${
          perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"}`}>
          <p className="text-[1.1875rem]">{def.name}（{def.title}）{def.length}メートル</p>
          <p className="text-[0.9375rem] opacity-90">{def.trait}</p>
          <p className="text-[0.9375rem] opacity-90">
            制限{ropeTimeLimit(def.timeLimit,
              clearLv + (effMode === "shin" ? ROPE_SHIN_CLEAR_BONUS : 0))}秒・
            突風の強さ{Math.round(ropeGust(def.gust,
              clearLv + (effMode === "shin" ? ROPE_SHIN_CLEAR_BONUS : 0)) * 10)}・
            揺れ{Math.round(ropeSway(def.sway,
              clearLv + (effMode === "shin" ? ROPE_SHIN_CLEAR_BONUS : 0)) * 10)}
            {def.birds > 0 ? `・鳥${def.birds}羽` : ""}
            {def.shakeZones > 0 ? `・揺れ区間${def.shakeZones}か所` : ""}
            {def.rain > 0 ? "・雨で滑る" : ""}
            {clearLv > 0 ? `・再挑戦${clearLv}回目で条件が締まっている` : ""}
            {effMode === "shin" ? "・真剣渡りで条件が一段締まる" : ""}
          </p>
          <p className="text-[0.9375rem] opacity-90">
            クリアで風の星屑{5 + 3 * def.tier}個＋星3個ごとに1個。
            進む・止まる・しゃがむと左右の傾き戻しで渡ろう
          </p>
          <p className="text-[0.9375rem] opacity-90">
            得点は永続強化と道具の分だけ割り引いて換算する。
            強化は渡りやすさと風の星屑に効く
          </p>
          {mode === "shin" && !shinOpen && (
            <p className="text-[0.9375rem] opacity-90">
              真剣渡りは渡り切った綱だけ。{def.name}は一本渡りになる
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ROPE_UPGRADES.map((u) => {
            const lv = mirror.upgrades[u.id] ?? 0;
            const cost = ropeUpgradeCost(u, lv);
            return (
              <button
                key={u.id}
                type="button"
                aria-label={`${u.name}を買う。風の星屑${cost}個`}
                className={`rounded-2xl px-3 py-2 text-left font-black ${
                  perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"}`}
                onClick={() => {
                  if (props.onBuyRopeUpgrade(u.id)) {
                    setMirror((m) => ({
                      shards: m.shards - cost,
                      upgrades: { ...m.upgrades, [u.id]: lv + 1 },
                    }));
                    tone(988, 0.12, "triangle", 0.06);
                  } else {
                    tone(220, 0.15, "square", 0.05);
                  }
                }}
              >
                <span className="block text-[1rem]">
                  <span
                    className="mr-1 inline-block rounded-md px-1.5 text-white"
                    style={{ background: u.color }}
                  >{u.mark}</span>
                  {u.name} {lv}段
                </span>
                <span className="block text-[0.8125rem] opacity-85">
                  {ropeUpgradeText(u.id, lv)} → {ropeUpgradeText(u.id, lv + 1)}
                </span>
                <span className="block text-[0.8125rem] opacity-85">
                  風の星屑{cost}個（消えない）
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label={`${def.name}を渡り始める`}
          disabled={!unlocked}
          className="rounded-2xl bg-[#c62828] px-5 py-4 text-[1.375rem] font-black text-white active:scale-[0.98] disabled:opacity-45"
          onClick={start}
        >
          {effMode === "streak"
            ? `連渡挑戦を始める（${def.name}から）`
            : effMode === "shin"
              ? `真剣渡りで${def.name}を渡る（${def.length}メートル）`
              : `${def.name}を渡る（${def.length}メートル）`}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Hud perf={perf}>
        <span>{hud.courseName || def.name}</span>
        {modeRef.current === "streak" &&
          <span>{hud.streakWins}本連続中</span>}
        {modeRef.current === "shin" && <span>真剣渡り</span>}
        <span>{hud.dist}メートル / {hud.length}メートル</span>
        <span>星 {hud.stars}/{hud.starMax}個</span>
        <span>残り{hud.timeLeft}秒</span>
        <span>風の星屑+{hud.shards}個</span>
        <button
          type="button"
          aria-label={music ? "音楽を止める" : "音楽を流す"}
          className="rounded-full bg-white/15 px-3 py-1 text-[0.9375rem] font-black text-white"
          style={perf ? { background: "#102027" } : undefined}
          onClick={() => setMusic((m) => !m)}
        >
          音楽 {music ? "入" : "切"}
        </button>
      </Hud>
      <div className={`h-3 overflow-hidden rounded-full ${
        perf ? "bg-[#eceff1]" : "bg-white/15"}`} role="status"
        aria-label="渡った割合">
        <div
          className="h-full bg-[#ffd54f]"
          style={{ width: `${Math.min(100, (hud.dist / hud.length) * 100)}%` }}
        />
      </div>
      <canvas
        ref={canvasRef}
        width={720}
        height={420}
        className="w-full rounded-3xl"
        aria-label="狐の綱渡りの画面。進む・止まる・しゃがむと左右で傾きを戻して綱を渡る"
      />
      <p className={`text-center font-black ${
        perf ? "text-[1.1875rem] text-[#102027]" : "text-[1.0625rem] text-white/90"}`}
        role="status">
        {hud.msg}
      </p>
      {hud.between ? (
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={`次の綱${hud.nextName}へ進む`}
            className="flex-1 rounded-2xl bg-[#c62828] px-2 py-5 text-[1.25rem] font-black text-white active:scale-[0.97]"
            onClick={continueStreak}
          >
            次の綱へ進む（{hud.nextName}）
          </button>
          <button
            type="button"
            aria-label="持ち点を精算して切り上げる"
            className={`flex-1 rounded-2xl px-2 py-5 text-[1.25rem] font-black text-white active:scale-[0.97] ${
              perf ? "bg-[#102027]" : "bg-white/15"}`}
            onClick={cashOut}
          >
            持ち点を精算して切り上げる
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          {holdBtn("◀ 傾き戻し", "左へ傾きを戻す（長押し）",
            (d) => { inputRef.current.lean = d ? -1 : 0; })}
          {holdBtn("進む ▶", "進む（長押し）",
            (d) => { inputRef.current.advance = d; }, true)}
          {holdBtn("しゃがむ", "しゃがむ（長押し）",
            (d) => { inputRef.current.crouch = d; })}
          {holdBtn("傾き戻し ▶", "右へ傾きを戻す（長押し）",
            (d) => { inputRef.current.lean = d ? 1 : 0; })}
        </div>
      )}
      <p className={`text-center font-black ${
        perf ? "text-[1.0625rem] text-[#102027]" : "text-[0.9375rem] text-white/75"}`}>
        傾いた向きと反対へ押し戻そう。突風と鳥の予告が出たらしゃがみ、
        風の合間に進もう。星は20点、渡った割合とクリアで得点が伸びる
      </p>
    </div>
  );
}
