// 遊び広場 screen: three coin-play games beside the kart
// race — fishing (strike timing + reel control), archery
// (aiming at moving targets) and putting (angle + power).
// Coins buy the gear, pay the entry fee and come back as
// prizes scaled by the score. Flat shapes and big text
// in every quality; 軽量/パフォーマンス drops gradients
// and decoration so the games stay light on weak devices.
import { useCallback, useEffect, useRef, useState } from "react";
import { fmtShort, type QualityMode } from "./game";
import {
  PLAY_FEES, PLAY_GEAR, PLAY_KINDS, PLAY_MAX_MULT, playGearById,
  playReward, type PlayKind,
} from "./play";

export interface PlayScreenProps {
  coins: number;
  quality: QualityMode;
  playGear: Record<string, string>;
  ownedPlayGear: string[];
  playBest: Record<string, number>;
  playPlays: Record<string, number>;
  onBuyGear: (id: string) => boolean;
  onSelectGear: (id: string) => void;
  onPayFee: (kind: PlayKind, fee: number) => boolean;
  onReward: (kind: PlayKind, score: number, reward: number) => void;
  onClose: () => void;
}

interface Result {
  kind: PlayKind;
  fee: number;
  score: number;
  reward: number;
  note: string;
}

const W = 720;
const H = 420;

export function PlayScreen(props: PlayScreenProps) {
  const [tab, setTab] = useState<PlayKind>("fishing");
  const [fee, setFee] = useState<number>(PLAY_FEES[0] as number);
  const [session, setSession] = useState<{ kind: PlayKind; fee: number } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [quitAsk, setQuitAsk] = useState(false);
  const light = props.quality === "light" || props.quality === "performance";
  const perf = props.quality === "performance";
  const def = PLAY_KINDS.find((k) => k.kind === tab) ?? (PLAY_KINDS[0] as typeof PLAY_KINDS[number]);
  const gearId = props.playGear[tab] ?? "";
  const gear = playGearById(gearId);

  const start = () => {
    if (!props.onPayFee(tab, fee)) return;
    setResult(null);
    setQuitAsk(false);
    setSession({ kind: tab, fee });
  };
  const finish = useCallback(
    (kind: PlayKind, sessionFee: number, score: number, ratio: number, note: string) => {
      const reward = playReward(sessionFee, ratio);
      props.onReward(kind, score, reward);
      setSession(null);
      setResult({ kind, fee: sessionFee, score, reward, note });
    },
    // props callbacks are stable enough via gameRef in App
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <div
      className={`absolute inset-0 z-40 overflow-y-auto pb-safe ${perf ? "bg-white text-[#102027]" : "bg-[#0d2b26] text-white"}`}
      role="dialog"
      aria-label="遊び広場（釣り・的当て・パット。コインで道具を買い、参加費を払って遊び、得点で報酬）"
    >
      <div className="mx-auto w-full max-w-3xl px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`${perf ? "text-[30px]" : "text-[26px]"} font-black leading-tight`}>
            遊び広場
          </h2>
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#102027] text-[20px] text-white" : "bg-white/15 text-[18px]"}`}>
            コイン {fmtShort(props.coins)}枚
          </span>
          <span className="flex-1" />
          {!session && (
            <button
              type="button"
              aria-label="集いの広間へ戻る"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[19px] text-white" : "bg-white/15 text-[17px] text-white"}`}
              onClick={props.onClose}
            >
              広間へ戻る
            </button>
          )}
          {session && !quitAsk && (
            <button
              type="button"
              aria-label="途中でやめる（参加費は戻らず、報酬もなし）"
              className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#37474f] text-[19px] text-white" : "bg-white/15 text-[17px] text-white"}`}
              onClick={() => setQuitAsk(true)}
            >
              やめる
            </button>
          )}
          {session && quitAsk && (
            <>
              <span className="text-[16px] font-black">参加費は戻らないよ。本当にやめる？</span>
              <button
                type="button"
                aria-label="本当にやめて遊び広場へ戻る"
                className="rounded-full bg-[#c62828] px-4 py-2 text-[17px] font-black text-white"
                onClick={() => { setSession(null); setQuitAsk(false); }}
              >
                やめる
              </button>
              <button
                type="button"
                aria-label="やめずに続ける"
                className={`rounded-full px-4 py-2 text-[17px] font-black ${perf ? "bg-[#102027] text-white" : "bg-white/15 text-white"}`}
                onClick={() => setQuitAsk(false)}
              >
                続ける
              </button>
            </>
          )}
        </div>

        {!session && (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="遊びの種類">
              {PLAY_KINDS.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  role="tab"
                  aria-selected={tab === k.kind}
                  aria-label={`${k.name}（${k.tagline}）`}
                  className={`rounded-2xl px-2 py-3 text-center font-black leading-tight ${
                    tab === k.kind
                      ? "bg-[#f9a825] text-[#263238]"
                      : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                  } ${perf ? "text-[21px]" : "text-[19px]"}`}
                  onClick={() => { setTab(k.kind); setResult(null); }}
                >
                  {k.name}
                  <span className={`block font-bold ${perf ? "text-[15px]" : "text-[13.5px]"} opacity-80`}>
                    {k.tagline}
                  </span>
                </button>
              ))}
            </div>

            {result && result.kind === tab && (
              <div
                className={`mt-3 rounded-2xl p-4 text-center ${perf ? "bg-[#fff8e1] text-[#102027] ring-2 ring-[#f9a825]" : "bg-[#fff8e1] text-[#263238]"}`}
                role="status"
              >
                <div className="text-[20px] font-black">{result.note}</div>
                <div className="mt-1 text-[18px] font-bold tabular-nums">
                  得点 {result.score.toLocaleString("ja-JP")} ・ 参加費 {fmtShort(result.fee)}枚
                </div>
                <div className="text-[34px] font-black tabular-nums leading-tight text-[#e65100]">
                  報酬 +{fmtShort(result.reward)}枚
                </div>
                <div className="text-[16px] font-bold tabular-nums">
                  {result.reward >= result.fee
                    ? `差し引き +${fmtShort(result.reward - result.fee)}枚`
                    : `差し引き -${fmtShort(result.fee - result.reward)}枚`}
                </div>
              </div>
            )}

            <p className={`mt-3 font-bold leading-snug ${perf ? "text-[19px]" : "text-[17px]"}`}>
              {def.how}
            </p>
            <p className={`mt-1 font-bold tabular-nums ${perf ? "text-[17px]" : "text-[15.5px]"} opacity-85`}>
              ベスト {((props.playBest[tab] ?? 0)).toLocaleString("ja-JP")}点 ・
              遊んだ回数 {props.playPlays[tab] ?? 0}回 ・
              報酬は得点次第で最大 参加費×{PLAY_MAX_MULT}
            </p>

            <div className="mt-3">
              <div className={`font-black ${perf ? "text-[19px]" : "text-[17px]"}`}>参加費</div>
              <div className="mt-1 flex flex-wrap gap-2">
                {PLAY_FEES.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-label={`参加費${fmtShort(f)}枚`}
                    aria-pressed={fee === f}
                    className={`rounded-full px-4 py-2 font-black tabular-nums ${
                      fee === f
                        ? "bg-[#2e7d32] text-white"
                        : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                    } ${perf ? "text-[20px]" : "text-[18px]"}`}
                    onClick={() => setFee(f)}
                  >
                    {fmtShort(f)}枚
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label={`${def.name}を参加費${fmtShort(fee)}枚で始める`}
                disabled={props.coins < fee}
                className={`mt-3 w-full rounded-2xl py-4 font-black ${
                  props.coins < fee
                    ? "bg-[#90a4ae] text-white"
                    : "bg-[#f57c00] text-white active:scale-[0.99]"
                } ${perf ? "text-[26px]" : "text-[23px]"}`}
                onClick={start}
              >
                {props.coins < fee
                  ? `コインが足りない（あと${fmtShort(fee - props.coins)}枚）`
                  : `参加費 ${fmtShort(fee)}枚で${def.name}を始める`}
              </button>
              <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
                途中でやめると参加費は戻らない。道具は転生しても残る
              </p>
            </div>

            <div className="mt-4">
              <div className={`font-black ${perf ? "text-[19px]" : "text-[17px]"}`}>
                道具（いま：{gear.name}）
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PLAY_GEAR.filter((g) => g.kind === tab).map((g) => {
                  const owned = props.ownedPlayGear.includes(g.id);
                  const equipped = gearId === g.id;
                  const afford = props.coins >= g.price;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={equipped || (!owned && !afford)}
                      aria-label={
                        equipped ? `${g.name}（装備中）`
                        : owned ? `${g.name}に持ち替える`
                        : `${g.name}を${fmtShort(g.price)}枚で買う（${g.desc}）`
                      }
                      className={`rounded-2xl p-3 text-left ${
                        equipped
                          ? "bg-[#2e7d32] text-white"
                          : perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                      } ${!owned && !afford ? "opacity-55" : ""}`}
                      onClick={() => {
                        if (owned) props.onSelectGear(g.id);
                        else props.onBuyGear(g.id);
                      }}
                    >
                      <span className={`block font-black leading-tight ${perf ? "text-[20px]" : "text-[18px]"}`}>
                        {g.name}
                        {equipped ? "（装備中）" : ""}
                      </span>
                      <span className={`block font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-85`}>
                        {g.desc}
                      </span>
                      <span className={`block font-black tabular-nums ${perf ? "text-[18px]" : "text-[16px]"}`}>
                        {owned ? (equipped ? "使っている" : "持ち替える")
                          : afford ? `${fmtShort(g.price)}枚で買う`
                          : `${fmtShort(g.price)}枚（あと${fmtShort(g.price - props.coins)}枚）`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {session?.kind === "fishing" && (
          <FishingGame
            light={light} perf={perf} power={gear.power} fee={session.fee}
            onFinish={(score, ratio, note) => finish("fishing", session.fee, score, ratio, note)}
          />
        )}
        {session?.kind === "archery" && (
          <ArcheryGame
            light={light} perf={perf} power={gear.power} fee={session.fee}
            onFinish={(score, ratio, note) => finish("archery", session.fee, score, ratio, note)}
          />
        )}
        {session?.kind === "golf" && (
          <GolfGame
            light={light} perf={perf} power={gear.power} fee={session.fee}
            onFinish={(score, ratio, note) => finish("golf", session.fee, score, ratio, note)}
          />
        )}
      </div>
    </div>
  );
}

// ---------- shared bits ----------

function Bar(props: { label: string; value: number; color: string; perf: boolean }) {
  const v = Math.max(0, Math.min(100, props.value));
  return (
    <div className="flex items-center gap-2">
      <span className={`w-24 shrink-0 font-black ${props.perf ? "text-[18px]" : "text-[16px]"}`}>
        {props.label}
      </span>
      <div className={`h-6 flex-1 overflow-hidden rounded-full ${props.perf ? "bg-[#cfd8dc]" : "bg-white/20"}`}>
        <div className="h-full rounded-full" style={{ width: `${v}%`, background: props.color }} />
      </div>
      <span className={`w-14 shrink-0 text-right font-black tabular-nums ${props.perf ? "text-[18px]" : "text-[16px]"}`}>
        {Math.round(v)}
      </span>
    </div>
  );
}

interface GameProps {
  light: boolean;
  perf: boolean;
  power: number;
  fee: number;
  onFinish: (score: number, ratio: number, note: string) => void;
}

// ---------- 星屑釣り ----------

type FishPhase = "ready" | "waiting" | "bite" | "reel" | "caught" | "escaped";

const FISH_KINDS = [
  { name: "星屑フナ", pts: 100, color: "#90caf9", size: 34 },
  { name: "銀鱗アユ", pts: 180, color: "#eceff1", size: 42 },
  { name: "金鱗コイ", pts: 300, color: "#ffd54f", size: 52 },
  { name: "星冠マグロ", pts: 500, color: "#ba68c8", size: 64 },
] as const;

function FishingGame({ light, perf, power, fee, onFinish }: GameProps) {
  const st = useRef({
    phase: "ready" as FishPhase,
    fishIndex: 0,
    score: 0,
    caught: [] as string[],
    biteAt: 0,
    biteStart: 0,
    window: 0.6,
    reaction: 0,
    fish: 0,
    progress: 0,
    tension: 30,
    overT: 0,
    reelT: 0,
    goodT: 0,
    holding: false,
    phaseT: 0,
    done: false,
    msg: "投げて、浮きが沈むのを待とう",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // the finish callback arrives as a fresh inline arrow on
  // every HUD render; keeping it in a ref stops the frame
  // loop effect from restarting (and starving) each render
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const nextFish = useCallback(() => {
    const s = st.current;
    s.fishIndex += 1;
    if (s.fishIndex >= 3) {
      if (!s.done) {
        s.done = true;
        const note = s.caught.length
          ? `${s.caught.join("・")}を釣り上げた！`
          : "一匹も釣れなかった…";
        finishRef.current(s.score, s.score / 1050, note);
      }
      return;
    }
    s.phase = "ready";
    s.msg = `${s.fishIndex + 1}匹目。投げよう`;
  }, []);

  const press = useCallback(() => {
    const s = st.current;
    const now = performance.now() / 1000;
    if (s.phase === "ready") {
      s.phase = "waiting";
      s.biteAt = now + 0.9 + Math.random() * 1.8;
      s.msg = "浮きを見て…沈んだらすぐ合わせる";
    } else if (s.phase === "waiting") {
      s.phase = "escaped";
      s.phaseT = now;
      s.msg = "早合わせ！逃げられた";
    } else if (s.phase === "bite") {
      s.reaction = now - s.biteStart;
      const roll = Math.random() * 100;
      s.fish = roll < 4 + power * 1.5 ? 3 : roll < 15 + power * 2 ? 2 : roll < 40 ? 1 : 0;
      s.phase = "reel";
      s.progress = 0;
      s.tension = 35;
      s.overT = 0;
      s.reelT = 0;
      s.goodT = 0;
      s.msg = "かかった！長押しで巻いて、張りすぎたら離す";
    }
  }, [power]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // one clock for press and frame alike: mixing the rAF
      // timestamp with performance.now() froze the bite
      // timer in environments where their origins differ
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.05, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      const now = nowMs / 1000;
      if (s.phase === "waiting" && now >= s.biteAt) {
        s.phase = "bite";
        s.biteStart = now;
        s.window = 0.55 + power * 0.09;
        s.msg = "いまだ！合わせろ！";
      } else if (s.phase === "bite" && now - s.biteStart > s.window) {
        s.phase = "escaped";
        s.phaseT = now;
        s.msg = "合わせが遅れた…逃げられた";
      } else if (s.phase === "reel") {
        s.reelT += dt;
        const pull = 0.55 + 0.45 * Math.sin(s.reelT * 2.6 + s.fishIndex * 2);
        const surge = Math.sin(s.reelT * 0.9 + 1.3) > 0.82 ? 0.7 : 0;
        if (s.holding) {
          s.progress += (22 + power * 2) * dt * (s.tension > 88 ? 0.35 : 1);
          s.tension += (24 + (pull + surge) * 20 - power * 3) * dt;
        } else {
          s.tension -= 52 * dt;
          s.progress = Math.max(0, s.progress - 2.6 * dt);
        }
        s.tension = Math.max(0, Math.min(100, s.tension));
        if (s.tension >= 35 && s.tension <= 82) s.goodT += dt;
        if (s.tension >= 100) {
          s.overT += dt;
          if (s.overT > 0.4) {
            s.phase = "escaped";
            s.phaseT = now;
            s.msg = "糸が切れた！張りすぎだ";
          }
        } else s.overT = Math.max(0, s.overT - dt * 2);
        if (s.phase === "reel" && s.progress >= 100) {
          const kind = FISH_KINDS[s.fish] ?? FISH_KINDS[0];
          const reactionBonus = Math.round(50 * Math.max(0, 1 - s.reaction / s.window));
          const controlBonus = Math.round(50 * Math.min(1, s.goodT / Math.max(1, s.reelT)));
          const pts = kind.pts + reactionBonus + controlBonus;
          s.score += pts;
          s.caught.push(kind.name);
          s.phase = "caught";
          s.phaseT = now;
          s.msg = `${kind.name}を釣り上げた！ +${pts}点`;
        } else if (s.phase === "reel" && s.reelT > 16) {
          s.phase = "escaped";
          s.phaseT = now;
          s.msg = "粘り負け…逃げられた";
        }
      } else if ((s.phase === "caught" || s.phase === "escaped") && now - s.phaseT > 1.6) {
        nextFish();
      }
      drawFishing(canvasRef.current, s, light, now);
      const key = `${s.phase}|${s.msg}|${s.score}|${s.fishIndex}|${Math.round(s.progress)}|${Math.round(s.tension)}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light, power, nextFish]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!e.repeat) press();
      st.current.holding = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") st.current.holding = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [press]);

  const s = st.current;
  const btnLabel =
    s.phase === "ready" ? "投げる"
    : s.phase === "waiting" ? "待つ…（押すと早合わせ）"
    : s.phase === "bite" ? "合わせる！"
    : s.phase === "reel" ? "長押しで巻く（離すと緩む）"
    : "…";
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑釣り {Math.min(3, s.fishIndex + 1)}匹目 / 3匹</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full rounded-2xl"
        aria-label="釣り場の絵。浮きが沈んだら合わせ、長押しと離しで糸の張りを保ちながら巻き取る"
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      {s.phase === "reel" && (
        <div className="grid gap-1.5">
          <Bar label="巻き取り" value={s.progress} color="#66bb6a" perf={perf} />
          <Bar
            label="糸の張り" value={s.tension} perf={perf}
            color={s.tension > 88 ? "#e53935" : s.tension >= 35 ? "#ffb300" : "#90caf9"}
          />
        </div>
      )}
      <button
        type="button"
        aria-label={btnLabel}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.phase === "bite" ? "bg-[#e53935]" : "bg-[#0277bd]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => { e.preventDefault(); press(); st.current.holding = true; }}
        onPointerUp={() => { st.current.holding = false; }}
        onPointerLeave={() => { st.current.holding = false; }}
        onPointerCancel={() => { st.current.holding = false; }}
      >
        {btnLabel}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        スペースキーでも同じ操作。張りが赤いまま続けると糸が切れる
      </p>
    </div>
  );
}

function drawFishing(
  cv: HTMLCanvasElement | null,
  s: { phase: FishPhase; fish: number; progress: number; tension: number },
  light: boolean, t: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#e3f2fd" : "#0b3550";
  ctx.fillRect(0, 0, W, H);
  // water
  ctx.fillStyle = light ? "#90caf9" : "#1565c0";
  ctx.fillRect(0, 190, W, H - 190);
  if (!light) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      const y = 230 + i * 38;
      for (let x = 0; x <= W; x += 24)
        ctx.lineTo(x, y + Math.sin(x / 46 + t * 2 + i) * 4);
      ctx.stroke();
    }
  }
  // dock + fox silhouette spot
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(0, 168, 190, 22);
  ctx.fillRect(24, 190, 16, 70);
  ctx.fillRect(140, 190, 16, 70);
  // rod
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(120, 150);
  ctx.quadraticCurveTo(260, 60, 430, 92);
  ctx.stroke();
  const bobX = 470;
  const bobY = s.phase === "bite" ? 232 : 206 + Math.sin(t * 3) * 3;
  if (s.phase !== "ready") {
    ctx.strokeStyle = light ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(430, 92);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    // bobber
    ctx.fillStyle = "#e53935";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(bobX, bobY, 13, 0, Math.PI); ctx.fill();
    if (s.phase === "bite") {
      ctx.fillStyle = "#e53935";
      ctx.font = "900 64px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("！", bobX, bobY - 42);
    }
  }
  // fish
  if (s.phase === "reel" || s.phase === "caught") {
    const kind = FISH_KINDS[s.fish] ?? FISH_KINDS[0];
    const fx = 560 - s.progress * 2.6;
    const fy = 320 - s.progress * 0.9 + Math.sin(t * 9) * 7;
    ctx.fillStyle = kind.color;
    ctx.beginPath();
    ctx.ellipse(fx, fy, kind.size, kind.size * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + kind.size * 0.85, fy);
    ctx.lineTo(fx + kind.size * 1.45, fy - kind.size * 0.5);
    ctx.lineTo(fx + kind.size * 1.45, fy + kind.size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#102027";
    ctx.beginPath();
    ctx.arc(fx - kind.size * 0.55, fy - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light ? "#37474f" : "#eceff1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(430, 92);
    ctx.lineTo(fx - kind.size * 0.8, fy);
    ctx.stroke();
  }
}

// ---------- 星的当て ----------

interface Target { x: number; y: number; vx: number; r: number; gold: boolean; id: number }

function ArcheryGame({ light, perf, power, fee, onFinish }: GameProps) {
  const st = useRef({
    targets: [] as Target[],
    nextId: 1,
    spawnT: 0,
    arrows: 10,
    score: 0,
    hits: 0,
    aimX: W / 2,
    aimY: H / 2,
    cool: 0,
    time: 0,
    flash: null as { x: number; y: number; text: string; until: number } | null,
    done: false,
    endAt: 0,
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const shoot = useCallback(() => {
    const s = st.current;
    const now = performance.now() / 1000;
    if (s.arrows <= 0 || now < s.cool || s.done) return;
    s.cool = now + 0.25;
    s.arrows -= 1;
    let best: Target | null = null;
    let bestD = Infinity;
    for (const tg of s.targets) {
      const d = Math.hypot(tg.x - s.aimX, tg.y - s.aimY);
      if (d <= tg.r + power * 3 && d < bestD) { best = tg; bestD = d; }
    }
    if (best) {
      const ratio = bestD / best.r;
      const base = ratio < 0.25 ? 100 : ratio < 0.55 ? 60 : ratio < 0.85 ? 30 : 15;
      const pts = Math.round(base * (best.gold ? 3 : 1) * (1 + power * 0.04));
      s.score += pts;
      s.hits += 1;
      s.flash = { x: best.x, y: best.y - best.r - 8, text: `+${pts}`, until: now + 0.8 };
      s.targets = s.targets.filter((tg) => tg.id !== (best as Target).id);
    } else {
      s.flash = { x: s.aimX, y: s.aimY - 24, text: "はずれ", until: now + 0.6 };
    }
    if (s.arrows <= 0) s.endAt = now + 1.1;
  }, [power]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // one clock for press and frame alike: mixing the rAF
      // timestamp with performance.now() froze the bite
      // timer in environments where their origins differ
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.05, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      const now = nowMs / 1000;
      s.time += dt;
      // keyboard aim
      const sp = 460 * dt;
      if (keys.current.has("ArrowLeft")) s.aimX -= sp;
      if (keys.current.has("ArrowRight")) s.aimX += sp;
      if (keys.current.has("ArrowUp")) s.aimY -= sp;
      if (keys.current.has("ArrowDown")) s.aimY += sp;
      s.aimX = Math.max(10, Math.min(W - 10, s.aimX));
      s.aimY = Math.max(10, Math.min(H - 10, s.aimY));
      // spawn + move targets
      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.targets.length < 4 && s.arrows > 0) {
        s.spawnT = 0.75;
        const lane = Math.floor(Math.random() * 3);
        const gold = Math.random() < 0.12;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const r = gold ? 20 : [36, 30, 24][lane] ?? 30;
        s.targets.push({
          id: s.nextId++,
          x: dir > 0 ? -50 : W + 50,
          y: [92, 202, 312][lane] ?? 202,
          vx: dir * (gold ? 215 : [72, 118, 168][lane] ?? 110) * (0.85 + Math.random() * 0.4),
          r, gold,
        });
      }
      for (const tg of s.targets) tg.x += tg.vx * dt;
      s.targets = s.targets.filter((tg) => tg.x > -80 && tg.x < W + 80);
      if (!s.done && ((s.arrows <= 0 && now >= s.endAt) || s.time > 50)) {
        s.done = true;
        finishRef.current(
          s.score, s.score / 700,
          s.hits >= 8 ? `${s.hits}本命中！名手だ` : `${s.hits}本命中した`,
        );
      }
      drawArchery(canvasRef.current, s, light, now);
      const key = `${s.arrows}|${s.score}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [light]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code.startsWith("Arrow")) { e.preventDefault(); keys.current.add(e.code); }
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) shoot(); }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [shoot]);

  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    st.current.aimX = ((e.clientX - rect.left) / rect.width) * W;
    st.current.aimY = ((e.clientY - rect.top) / rect.height) * H;
  };
  const s = st.current;
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星的当て</span>
        <span>矢 {s.arrows}本</span>
        <span>得点 {s.score}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="的当ての場。動く的を狙ってタップかクリック、または矢印キーで照準を動かしてスペースで撃つ"
        onPointerMove={aimFromPointer}
        onPointerDown={(e) => { aimFromPointer(e); shoot(); }}
      />
      <p className={`mt-2 font-bold ${perf ? "text-[18px]" : "text-[16px]"}`}>
        的をタップ／クリックで撃つ。真ん中100点・金色の的は3倍。矢印キー＋スペースでも撃てる
      </p>
    </div>
  );
}

function drawArchery(
  cv: HTMLCanvasElement | null,
  s: { targets: Target[]; aimX: number; aimY: number; flash: { x: number; y: number; text: string; until: number } | null },
  light: boolean, now: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#f1f8e9" : "#17301f";
  ctx.fillRect(0, 0, W, H);
  // lanes
  ctx.strokeStyle = light ? "#c5e1a5" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  for (const y of [92, 202, 312]) {
    ctx.beginPath(); ctx.moveTo(0, y + 46); ctx.lineTo(W, y + 46); ctx.stroke();
  }
  for (const tg of s.targets) {
    const rings: [number, string][] = tg.gold
      ? [[1, "#ffb300"], [0.66, "#ffe082"], [0.36, "#ff8f00"]]
      : [[1, "#e53935"], [0.66, "#ffffff"], [0.36, "#e53935"]];
    for (const [f, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r * f, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = tg.gold ? "#fff8e1" : "#263238";
    ctx.beginPath(); ctx.arc(tg.x, tg.y, Math.max(4, tg.r * 0.13), 0, Math.PI * 2); ctx.fill();
  }
  if (s.flash && now < s.flash.until) {
    ctx.fillStyle = light ? "#263238" : "#ffe082";
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.flash.text, s.flash.x, s.flash.y);
  }
  // crosshair
  ctx.strokeStyle = light ? "#c62828" : "#ffd54f";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(s.aimX, s.aimY, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.aimX - 26, s.aimY); ctx.lineTo(s.aimX - 8, s.aimY);
  ctx.moveTo(s.aimX + 8, s.aimY); ctx.lineTo(s.aimX + 26, s.aimY);
  ctx.moveTo(s.aimX, s.aimY - 26); ctx.lineTo(s.aimX, s.aimY - 8);
  ctx.moveTo(s.aimX, s.aimY + 8); ctx.lineTo(s.aimX, s.aimY + 26);
  ctx.stroke();
}

// ---------- 星屑パット ----------

const GOLF_COURSES = [
  {
    ball: [86, 332], hole: [624, 92],
    walls: [[300, 60, 26, 190], [470, 220, 26, 150]] as [number, number, number, number][],
    circles: [[392, 322, 34]] as [number, number, number][],
  },
  {
    ball: [86, 92], hole: [628, 330],
    walls: [[250, 170, 190, 26], [520, 40, 26, 170]] as [number, number, number, number][],
    circles: [[356, 316, 36]] as [number, number, number][],
  },
  {
    ball: [360, 356], hole: [360, 66],
    walls: [[120, 190, 180, 26], [420, 190, 180, 26]] as [number, number, number, number][],
    circles: [[360, 210, 30]] as [number, number, number][],
  },
] as const;

function GolfGame({ light, perf, power, fee, onFinish }: GameProps) {
  const courseRef = useRef(
    GOLF_COURSES[Math.floor(Math.random() * GOLF_COURSES.length)] ?? GOLF_COURSES[0],
  );
  const course = courseRef.current;
  const st = useRef({
    x: course.ball[0] as number, y: course.ball[1] as number, vx: 0, vy: 0,
    angle: Math.atan2(course.hole[1] - course.ball[1], course.hole[0] - course.ball[0]),
    charging: false, charge: 0, chargeDir: 1,
    strokes: 0, rolling: false, sunk: false, done: false,
    msg: "角度を決めて、長押しで強さを溜めて離す",
  });
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudKey = useRef("");

  const releaseShot = useCallback(() => {
    const s = st.current;
    if (!s.charging || s.rolling || s.done) return;
    s.charging = false;
    const speed = 130 + s.charge * 5.4;
    s.vx = Math.cos(s.angle) * speed;
    s.vy = Math.sin(s.angle) * speed;
    s.strokes += 1;
    s.rolling = true;
    s.msg = `${s.strokes}打目…`;
    s.charge = 0;
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.max(0, Math.min(0.033, (nowMs - last) / 1000));
      last = nowMs;
      const s = st.current;
      if (!s.rolling && !s.done) {
        if (keys.current.has("ArrowLeft")) s.angle -= 1.5 * dt;
        if (keys.current.has("ArrowRight")) s.angle += 1.5 * dt;
        if (s.charging) {
          s.charge += s.chargeDir * 95 * dt;
          if (s.charge >= 100) { s.charge = 100; s.chargeDir = -1; }
          if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
        }
      }
      if (s.rolling) {
        const steps = 4;
        const sdt = dt / steps;
        const friction = 148 - power * 5;
        for (let i = 0; i < steps; i++) {
          s.x += s.vx * sdt;
          s.y += s.vy * sdt;
          const sp = Math.hypot(s.vx, s.vy);
          if (sp > 0) {
            const ns = Math.max(0, sp - friction * sdt);
            s.vx *= ns / sp;
            s.vy *= ns / sp;
          }
          const R = 11;
          if (s.x < R) { s.x = R; s.vx = Math.abs(s.vx) * 0.72; }
          if (s.x > W - R) { s.x = W - R; s.vx = -Math.abs(s.vx) * 0.72; }
          if (s.y < R) { s.y = R; s.vy = Math.abs(s.vy) * 0.72; }
          if (s.y > H - R) { s.y = H - R; s.vy = -Math.abs(s.vy) * 0.72; }
          for (const [wx, wy, ww, wh] of course.walls) {
            const cx = Math.max(wx, Math.min(wx + ww, s.x));
            const cy = Math.max(wy, Math.min(wy + wh, s.y));
            const d = Math.hypot(s.x - cx, s.y - cy);
            if (d < R && d > 0.01) {
              const nx = (s.x - cx) / d;
              const ny = (s.y - cy) / d;
              s.x = cx + nx * R;
              s.y = cy + ny * R;
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx -= 1.72 * dot * nx;
                s.vy -= 1.72 * dot * ny;
              }
            }
          }
          for (const [cx, cy, cr] of course.circles) {
            const d = Math.hypot(s.x - cx, s.y - cy);
            if (d < cr + R && d > 0.01) {
              const nx = (s.x - cx) / d;
              const ny = (s.y - cy) / d;
              s.x = cx + nx * (cr + R);
              s.y = cy + ny * (cr + R);
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx -= 1.72 * dot * nx;
                s.vy -= 1.72 * dot * ny;
              }
            }
          }
          const hd = Math.hypot(s.x - course.hole[0], s.y - course.hole[1]);
          const speedNow = Math.hypot(s.vx, s.vy);
          if (hd < 13 + power * 2.5 && (speedNow < 270 || hd < 6)) {
            s.sunk = true;
            s.rolling = false;
            s.x = course.hole[0];
            s.y = course.hole[1];
            break;
          }
        }
        if (s.rolling && Math.hypot(s.vx, s.vy) < 9) {
          s.rolling = false;
          s.vx = 0; s.vy = 0;
          s.angle = Math.atan2(course.hole[1] - s.y, course.hole[0] - s.x);
          if (s.strokes < 5) s.msg = `止まった。あと${5 - s.strokes}打`;
        }
        if (!s.rolling && !s.done && (s.sunk || s.strokes >= 5)) {
          s.done = true;
          const dist = Math.hypot(s.x - course.hole[0], s.y - course.hole[1]);
          const score = s.sunk
            ? [0, 1000, 800, 600, 450, 320][s.strokes] ?? 320
            : Math.max(0, Math.round((320 - dist) * 0.6));
          const note = s.sunk
            ? s.strokes === 1 ? "ホールインワン！" : `${s.strokes}打でカップイン！`
            : "カップインならず…";
          window.setTimeout(() => finishRef.current(score, score / 850, note), 900);
          s.msg = note;
        }
      }
      drawGolf(canvasRef.current, course, s, light, power);
      const key = `${s.strokes}|${Math.round(s.charge)}|${s.msg}|${s.rolling}|${s.done}`;
      if (key !== hudKey.current) { hudKey.current = key; setTick((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [course, light, power]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        keys.current.add(e.code);
      }
      if (e.code === "Space") {
        e.preventDefault();
        const s = st.current;
        if (!s.rolling && !s.done && !s.charging) {
          s.charging = true;
          s.charge = 0;
          s.chargeDir = 1;
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      if (e.code === "Space") releaseShot();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [releaseShot]);

  const s = st.current;
  const aimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (s.rolling || s.charging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    s.angle = Math.atan2(py - s.y, px - s.x);
  };
  return (
    <div className="mt-3">
      <div className={`flex flex-wrap gap-x-4 font-black tabular-nums ${perf ? "text-[20px]" : "text-[18px]"}`}>
        <span>星屑パット</span>
        <span>{s.strokes}打 / 5打</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </div>
      <canvas
        ref={canvasRef} width={W} height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        aria-label="パットのコース。タップした方向に角度が向き、長押しで強さを溜めて離すと打つ。矢印キーでも角度を変えられる"
        onPointerDown={aimFromPointer}
        onPointerMove={(e) => { if (e.buttons > 0) aimFromPointer(e); }}
      />
      <p className={`mt-2 min-h-[1.6em] font-black ${perf ? "text-[22px]" : "text-[20px]"}`} role="status">
        {s.msg}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="角度を左へ"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowLeft"); }}
          onPointerUp={() => keys.current.delete("ArrowLeft")}
          onPointerLeave={() => keys.current.delete("ArrowLeft")}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="角度を右へ"
          className={`rounded-2xl px-5 py-4 font-black ${perf ? "bg-[#37474f] text-[24px] text-white" : "bg-white/15 text-[22px] text-white"}`}
          onPointerDown={() => { keys.current.add("ArrowRight"); }}
          onPointerUp={() => keys.current.delete("ArrowRight")}
          onPointerLeave={() => keys.current.delete("ArrowRight")}
        >
          →
        </button>
        <div className="flex-1">
          <Bar label="強さ" value={s.charge} color="#f57c00" perf={perf} />
        </div>
      </div>
      <button
        type="button"
        aria-label="長押しで強さを溜めて、離して打つ"
        disabled={s.rolling || s.done}
        className={`mt-3 w-full touch-none select-none rounded-2xl py-5 font-black text-white ${
          s.rolling || s.done ? "bg-[#90a4ae]" : "bg-[#2e7d32]"
        } ${perf ? "text-[28px]" : "text-[24px]"}`}
        onPointerDown={(e) => {
          e.preventDefault();
          if (!s.rolling && !s.done) {
            s.charging = true;
            s.charge = 0;
            s.chargeDir = 1;
          }
        }}
        onPointerUp={releaseShot}
        onPointerLeave={releaseShot}
        onPointerCancel={releaseShot}
      >
        {s.rolling ? "転がっている…" : "長押しで溜めて、離して打つ"}
      </button>
      <p className={`mt-1 font-bold ${perf ? "text-[16px]" : "text-[14.5px]"} opacity-80`}>
        コースをタップするとその方向を向く。速すぎるとカップを跳び越える
      </p>
    </div>
  );
}

function drawGolf(
  cv: HTMLCanvasElement | null,
  course: (typeof GOLF_COURSES)[number],
  s: { x: number; y: number; angle: number; rolling: boolean; sunk: boolean; charge: number },
  light: boolean, power: number,
) {
  const ctx = cv?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = light ? "#c8e6c9" : "#2e7d32";
  ctx.fillRect(0, 0, W, H);
  if (!light) {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let i = 0; i < 6; i++) ctx.fillRect(i * 120, 0, 60, H);
  }
  ctx.fillStyle = light ? "#8d6e63" : "#5d4037";
  for (const [x, y, w, h] of course.walls) ctx.fillRect(x, y, w, h);
  for (const [x, y, r] of course.circles) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // hole + flag
  const [hx, hy] = course.hole;
  ctx.fillStyle = "#102027";
  ctx.beginPath(); ctx.arc(hx, hy, 13 + power * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#eceff1";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 62); ctx.stroke();
  ctx.fillStyle = "#e53935";
  ctx.beginPath();
  ctx.moveTo(hx, hy - 62);
  ctx.lineTo(hx + 34, hy - 50);
  ctx.lineTo(hx, hy - 38);
  ctx.closePath();
  ctx.fill();
  // aim guide
  if (!s.rolling && !s.sunk) {
    ctx.strokeStyle = light ? "#263238" : "#ffe082";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.angle) * (90 + s.charge * 1.6),
      s.y + Math.sin(s.angle) * (90 + s.charge * 1.6));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // ball
  if (!s.sunk) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#90a4ae";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f9a825";
    ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 3, 0, Math.PI * 2); ctx.fill();
  }
}
