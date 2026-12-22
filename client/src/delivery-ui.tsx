// 月夜の配達便: a gentle coin-spending contest, separate
// from the gamble hall and the play plaza. The entry fee
// is a share of the purse (1% / 10% / 50%); five delivery
// legs against a rival courier, choosing 近道 / 本道 /
// 寄り道 each leg while reading the road condition.
// Winning returns 1.38x the fee, a draw 0.85x, losing
// 0.50x — a loss never wipes the fee out, and even sharp
// play returns under 100% in simulation, so the purse
// drains slowly instead of vanishing or growing for free.
// No earned amount is shown anywhere: the purse total in
// the header is the only coin figure besides the fee the
// player is about to pay.
import { useEffect, useRef, useState } from "react";
import { fmtLog10 } from "./game";

export interface DeliveryProps {
  perf: boolean;
  purseText: string;
  purseLog: number;
  onPay: (feeLog: number) => number; // actual fee log, -1 refused
  onReward: (rewardLog: number) => void;
  onClose: () => void;
}

type Route = "short" | "main" | "detour" | "rest";
interface Courier { time: number; cargo: number; stamina: number }
const LEGS = 5;
const TURN_SEC = 12;
const PLACES = ["星屑郵便局", "翡翠の茶屋", "黄昏の工房", "蒼氷の蔵", "星冠の門前"];
const scoreOf = (c: Courier) => 100 - c.time * 1.2 + c.cargo * 0.55 + c.stamina * 1.5;

function runLeg(c: Courier, route: Route, muddy: boolean): Courier {
  let { time, cargo, stamina } = c;
  if (route === "short") {
    time += 6 + Math.random() * 2 + (stamina < 2 ? 4 : 0) + (muddy ? 1.5 : 0);
    if (Math.random() < (muddy ? 0.65 : 0.15)) cargo -= 18;
    stamina = Math.max(0, stamina - 2);
  } else if (route === "main") {
    time += 9 + Math.random() * 2;
    if (Math.random() < 0.2) cargo -= 4;
    stamina = Math.max(0, stamina - 1);
  } else if (route === "detour") {
    time += 13 + Math.random() * 2;
    cargo = Math.min(100, cargo + 10);
    stamina = Math.min(10, stamina + 2);
  } else {
    time += 15;
    cargo -= 2;
    stamina = Math.min(10, stamina + 1);
  }
  return { time, cargo: Math.max(0, cargo), stamina };
}

// Rival courier: reads the road and the score gap, protects
// a lead on the main road, gambles on a dry shortcut when
// behind, detours when tired or the cargo is battered —
// and misjudges about one leg in five.
function rivalRoute(me: Courier, foe: Courier, leg: number, muddy: boolean): Route {
  if (Math.random() < 0.18)
    return (["short", "main", "detour"] as Route[])[Math.floor(Math.random() * 3)] as Route;
  const rem = LEGS - leg;
  const mine = scoreOf({ ...me, time: me.time + rem * 10 });
  const theirs = scoreOf({ ...foe, time: foe.time + rem * 10 });
  if (me.stamina < 2) return me.cargo < 85 ? "detour" : "main";
  if (me.cargo < 50) return "detour";
  if (!muddy && me.cargo >= 70) return "short";
  if (mine < theirs - 3 && !muddy) return "short";
  return "main";
}

export function DeliveryScreen(props: DeliveryProps) {
  const { perf } = props;
  const [share, setShare] = useState(0.01);
  const [phase, setPhase] = useState<"entry" | "run" | "done">("entry");
  const [leg, setLeg] = useState(0);
  const [muddy, setMuddy] = useState(false);
  const [me, setMe] = useState<Courier>({ time: 0, cargo: 100, stamina: 6 });
  const [rival, setRival] = useState<Courier>({ time: 0, cargo: 100, stamina: 6 });
  const [log, setLog] = useState<string[]>([]);
  const [result, setResult] = useState<"win" | "draw" | "lose" | null>(null);
  const [left, setLeft] = useState(TURN_SEC);
  const feeLogRef = useRef(-1);
  const settledRef = useRef(false);
  const stateRef = useRef({ leg, me, rival, muddy, phase });
  stateRef.current = { leg, me, rival, muddy, phase };

  const feeLog = Number.isFinite(props.purseLog)
    ? props.purseLog + Math.log10(share)
    : -1;

  const choose = (route: Route) => {
    const s = stateRef.current;
    if (s.phase !== "run") return;
    const nextMe = runLeg(s.me, route, s.muddy);
    const rRoute = rivalRoute(s.rival, s.me, s.leg, s.muddy);
    const nextRival = runLeg(s.rival, rRoute, s.muddy);
    const routeName = { short: "近道", main: "本道", detour: "寄り道", rest: "休憩" }[route];
    const rivalName = { short: "近道", main: "本道", detour: "寄り道", rest: "休憩" }[rRoute];
    setLog((prev) => [
      `${PLACES[s.leg]}へ あなたは${routeName}・配達員は${rivalName}`,
      ...prev,
    ]);
    setMe(nextMe);
    setRival(nextRival);
    if (s.leg + 1 >= LEGS) {
      const diff = scoreOf(nextMe) - scoreOf(nextRival);
      const outcome = diff >= 2 ? "win" : diff > -2 ? "draw" : "lose";
      setResult(outcome);
      setPhase("done");
      if (!settledRef.current && feeLogRef.current >= 0) {
        settledRef.current = true;
        const mul = outcome === "win" ? 1.38 : outcome === "draw" ? 0.85 : 0.5;
        props.onReward(feeLogRef.current + Math.log10(mul));
      }
    } else {
      setLeg(s.leg + 1);
      setMuddy(Math.random() < 0.5);
      setLeft(TURN_SEC);
    }
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  // A leg left unchosen becomes a rest: idling always
  // finishes the run, and finishes it badly.
  useEffect(() => {
    if (phase !== "run") return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          window.clearInterval(id);
          chooseRef.current("rest");
          return TURN_SEC;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, leg]);

  const start = () => {
    if (feeLog < 0) return;
    const paid = props.onPay(feeLog);
    if (paid < 0) return;
    feeLogRef.current = paid;
    settledRef.current = false;
    setMe({ time: 0, cargo: 100, stamina: 6 });
    setRival({ time: 0, cargo: 100, stamina: 6 });
    setLog([]);
    setResult(null);
    setLeg(0);
    setMuddy(Math.random() < 0.5);
    setLeft(TURN_SEC);
    setPhase("run");
  };

  const panel = perf ? "bg-white text-[#102027]" : "bg-[#14213d] text-white";
  const bar = (label: string, c: Courier) => (
    <div className="rounded-2xl bg-black/15 px-3 py-2">
      <div className="flex flex-wrap gap-x-3 font-black tabular-nums">
        <span>{label}</span>
        <span>荷物 {Math.round(c.cargo)}</span>
        <span>体力 {c.stamina}</span>
        <span>得点 {Math.max(0, Math.round(scoreOf(c)))}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/25">
        <div
          className="h-full rounded-full bg-[#ffd54f]"
          style={{ width: `${Math.min(100, Math.max(0, scoreOf(c)))}%` }}
        />
      </div>
    </div>
  );

  return (
    <div
      className={`absolute inset-0 z-40 overflow-y-auto pb-safe pt-safe ${perf ? "bg-white text-[#102027]" : "bg-[#0d1226] text-white"}`}
      role="dialog"
      aria-label="月夜の配達便（参加費を払って配達員と5か所を回る勝負。負けても参加費の半分が戻る）"
    >
      <div className="mx-auto w-full max-w-2xl px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-[26px] font-black leading-tight">月夜の配達便</h2>
          <span className={`rounded-full px-3 py-1 font-black tabular-nums ${perf ? "bg-[#102027] text-white" : "bg-white/15"}`}>
            コイン {props.purseText}枚
          </span>
          <span className="flex-1" />
          <button
            type="button"
            aria-label="月夜の配達便を出て集いの広間へ戻る"
            className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#eceff1]" : "bg-white/15"}`}
            onClick={props.onClose}
            disabled={phase === "run"}
          >
            店を出る
          </button>
        </div>

        <div className={`mt-3 rounded-3xl px-4 py-3 ${panel}`}>
          <p className="font-bold leading-relaxed">
            配達員の狐と5か所を回る勝負。近道は速いが荷物が傷みやすく、
            ぬかるんだ近道はもっと危ない。寄り道は遅い代わりに荷物と体力が戻る。
            勝てば参加費より少し多く、引き分けと負けでも一部が戻る。
          </p>
          {phase === "entry" && (
            <>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="参加費（所持金に対する割合）">
                {[0.01, 0.1, 0.5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`参加費を所持の${s * 100}%にする`}
                    aria-pressed={share === s}
                    className={`rounded-full px-4 py-2 font-black ${share === s ? "bg-[#f57c00] text-white" : perf ? "bg-[#eceff1]" : "bg-white/15"}`}
                    onClick={() => setShare(s)}
                  >
                    所持の{s * 100}%
                  </button>
                ))}
              </div>
              <p className="mt-2 font-black tabular-nums" role="status">
                参加費 {feeLog >= 0 ? `${fmtLog10(feeLog)}枚` : "—"}
              </p>
              <button
                type="button"
                aria-label="参加費を払って配達を始める"
                className="mt-3 w-full rounded-full bg-[#f57c00] py-3.5 text-lg font-black text-white active:scale-[0.98] disabled:opacity-50"
                onClick={start}
                disabled={feeLog < 0}
              >
                配達を始める
              </button>
            </>
          )}
          {phase !== "entry" && (
            <div className="mt-3 grid gap-2">
              {bar("あなた", me)}
              {bar("配達員", rival)}
            </div>
          )}
          {phase === "run" && (
            <>
              <p className="mt-3 text-center text-lg font-black" role="status">
                {leg + 1}か所目：{PLACES[leg]}（残り{left}秒）
              </p>
              <p className="text-center font-bold" role="status">
                {muddy ? "近道はぬかるんでいる" : "近道は乾いている"}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <button type="button" aria-label="近道を行く（速いが荷物が傷みやすい）"
                  className="rounded-2xl bg-[#c62828] px-2 py-3 font-black text-white active:scale-[0.98]"
                  onClick={() => choose("short")}>近道</button>
                <button type="button" aria-label="本道を行く（安定した速さ）"
                  className="rounded-2xl bg-[#2e7d32] px-2 py-3 font-black text-white active:scale-[0.98]"
                  onClick={() => choose("main")}>本道</button>
                <button type="button" aria-label="寄り道を行く（遅いが荷物と体力が戻る）"
                  className="rounded-2xl bg-[#1565c0] px-2 py-3 font-black text-white active:scale-[0.98]"
                  onClick={() => choose("detour")}>寄り道</button>
              </div>
            </>
          )}
          {phase === "done" && result && (
            <div className="mt-3 text-center">
              <p className="text-3xl font-black" role="status">
                {result === "win" ? "配達勝ち！" : result === "draw" ? "引き分け" : "配達員の勝ち"}
              </p>
              <p className="mt-1 font-bold">
                {result === "win"
                  ? "参加費より少し多く戻った。左上の合計を見てね"
                  : "参加費の一部が戻った。左上の合計を見てね"}
              </p>
              <button
                type="button"
                aria-label="もう一度参加費を選ぶ"
                className="mt-3 w-full rounded-full bg-[#f57c00] py-3.5 text-lg font-black text-white active:scale-[0.98]"
                onClick={() => setPhase("entry")}
              >
                もう一度
              </button>
            </div>
          )}
          {log.length > 0 && (
            <ul className="mt-3 grid gap-1 font-bold" aria-label="配達の記録">
              {log.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
