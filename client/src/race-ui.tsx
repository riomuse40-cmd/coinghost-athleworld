// 星屑グランプリ screen: canvas + touch buttons + results.
// The engine and painting live in race.ts; this component
// owns input, the animation loop and the reward claim.
import { useCallback, useEffect, useRef, useState } from "react";
import { RACE_KARTS, SKINS, fmtShort, raceKartById, skinById, type QualityMode, type SkinDef } from "./game";
import {
  RACE_LAPS,
  TRACK_LEN,
  createRace,
  drawRace,
  raceReward,
  standings,
  stepRace,
  type RaceInput,
  type RaceState,
  type RacerLook,
} from "./race";

// kart paint per racer, distinct at a glance in the pack
const KART_PAINT: Record<string, [string, string]> = {
  akagitsune: ["#ef5350", "#b71c1c"],
  yukigistune: ["#4fc3f7", "#0277bd"],
  midorineko: ["#26a69a", "#00695c"],
  sakurausagi: ["#ec407a", "#ad1457"],
  yorugitsune: ["#5e35b1", "#311b92"],
  hoshipanda: ["#8e24aa", "#4a148c"],
  kuroneko: ["#37474f", "#102027"],
  kingitsune: ["#ffb300", "#e65100"],
  tanuki: ["#66bb6a", "#2e7d32"],
  risu: ["#ff7043", "#bf360c"],
  shika: ["#ab47bc", "#6a1b9a"],
  pengin: ["#29b6f6", "#01579b"],
  fukurou: ["#8d6e63", "#4e342e"],
  ookami: ["#78909c", "#37474f"],
  racerfox: ["#e53935", "#7f0000"],
};

function lookOf(skinId: string, name?: string): RacerLook {
  const sk = skinById(skinId);
  const [kart, kartDark] = KART_PAINT[sk.id] ?? ["#ef5350", "#b71c1c"];
  return {
    id: sk.id,
    name: name ?? sk.name,
    ear: sk.ear,
    body: sk.body,
    dark: sk.dark,
    cream: sk.cream,
    accent: sk.accent,
    outline: sk.outline,
    cheek: sk.cheek,
    kart,
    kartDark,
  };
}

// seven CPU rivals drawn from the animal cast (never the
// player's own skin), rotated by seed so the grid varies
function buildLooks(playerSkin: string, playerName: string, seed: number, playerKart: string): RacerLook[] {
  const pool = SKINS.filter((sk) => sk.id !== playerSkin);
  const start = Math.abs(seed) % pool.length;
  const rivals: RacerLook[] = [];
  for (let i = 0; i < 7; i++) {
    const sk = pool[(start + i * 2) % pool.length] as (typeof pool)[number];
    if (rivals.some((r) => r.id === sk.id)) {
      const alt = pool.find((c) => !rivals.some((r) => r.id === c.id));
      if (alt) rivals.push(lookOf(alt.id));
    } else {
      rivals.push(lookOf(sk.id));
    }
  }
  const me = lookOf(playerSkin, playerName || skinById(playerSkin).name);
  const kart = raceKartById(playerKart);
  me.kart = kart.kart;
  me.kartDark = kart.kartDark;
  return [me, ...rivals];
}

// a small front-facing head so each character reads at a
// glance in the garage grid
function SkinHead({ skin }: { skin: SkinDef }) {
  const ear = (side: number) => {
    const cx = 50 + side * 24;
    if (skin.ear === "rabbit")
      return <ellipse key={side} cx={cx} cy={16} rx={8} ry={17} fill={skin.body} stroke={skin.outline} strokeWidth={2.5} transform={`rotate(${side * 10} ${cx} 16)`} />;
    if (skin.ear === "panda" || skin.ear === "tanuki" || skin.ear === "deer")
      return <circle key={side} cx={cx} cy={30} r={11} fill={skin.ear === "panda" ? skin.dark : skin.body} stroke={skin.outline} strokeWidth={2.5} />;
    if (skin.ear === "owl" || skin.ear === "penguin") return null;
    return (
      <path key={side} d={`M ${cx - 11} 34 L ${cx + side * 4} 8 L ${cx + 12} 32 Z`}
        fill={skin.body} stroke={skin.outline} strokeWidth={2.5} strokeLinejoin="round" />
    );
  };
  return (
    <svg viewBox="0 0 100 100" className="h-14 w-14" aria-hidden="true">
      {ear(-1)}
      {ear(1)}
      <ellipse cx={50} cy={58} rx={34} ry={32} fill={skin.body} stroke={skin.outline} strokeWidth={2.5} />
      <ellipse cx={50} cy={72} rx={19} ry={15} fill={skin.cream} />
      <circle cx={38} cy={56} r={4} fill="#263238" />
      <circle cx={62} cy={56} r={4} fill="#263238" />
      <ellipse cx={29} cy={67} rx={7} ry={4.5} fill={skin.cheek} />
      <ellipse cx={71} cy={67} rx={7} ry={4.5} fill={skin.cheek} />
      <path d="M 44 70 Q 50 75 56 70" fill="none" stroke="#263238" strokeWidth={2.5} strokeLinecap="round" />
      <rect x={34} y={86} width={32} height={9} rx={4.5} fill={skin.accent} />
    </svg>
  );
}

const fmtTime = (sec: number) => {
  const m = Math.floor(sec / 60);
  const ss = sec - m * 60;
  return `${m}:${ss.toFixed(2).padStart(5, "0")}`;
};

interface BestRecord {
  time: number;
  place: number;
  wins: number;
  races: number;
}
const loadBest = (): BestRecord | null => {
  try {
    const raw = localStorage.getItem("coinghost-race-best");
    return raw ? (JSON.parse(raw) as BestRecord) : null;
  } catch {
    return null;
  }
};

export function RaceScreen(props: {
  playerSkin: string;
  playerName: string;
  quality: QualityMode;
  clearedCount: number;
  coins: number;
  ownedSkins: string[];
  raceKart: string;
  ownedRaceKarts: string[];
  onBuySkin: (id: string) => boolean;
  onSelectSkin: (id: string) => void;
  onBuyKart: (id: string) => boolean;
  onSelectKart: (id: string) => void;
  onReward: (coins: number, place: number) => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<RaceInput>({ left: false, right: false, drift: false, brake: false });
  const stateRef = useRef<RaceState | null>(null);
  const claimedRef = useRef(false);
  const [result, setResult] = useState<{
    place: number;
    time: number;
    reward: number;
    rows: { name: string; kart: string; isPlayer: boolean; gap: string }[];
    bestLap: number | null;
    isBest: boolean;
  } | null>(null);
  const [best, setBest] = useState<BestRecord | null>(() => loadBest());
  const propsRef = useRef(props);
  propsRef.current = props;

  const [inGarage, setInGarage] = useState(true);
  const startRace = useCallback(() => {
    const seed = Math.floor(Math.random() * 100000);
    stateRef.current = createRace(
      buildLooks(
        propsRef.current.playerSkin,
        propsRef.current.playerName,
        seed,
        propsRef.current.raceKart,
      ),
      seed,
    );
    claimedRef.current = false;
    setResult(null);
    setInGarage(false);
  }, []);

  // animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const dprCap =
      props.quality === "performance" ? 0.75
      : props.quality === "light" ? 1
      : props.quality === "pretty" ? 1.75
      : 1.3;
    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth ?? window.innerWidth;
      const h = parent?.clientHeight ?? window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (!s) return;
      // fixed-step physics so drift charge and boost feel
      // identical at 20fps and 120fps
      let remain = dt;
      while (remain > 0) {
        const step = Math.min(remain, 1 / 120);
        stepRace(s, inputRef.current, step);
        remain -= step;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRace(
        ctx,
        canvas.width / dpr,
        canvas.height / dpr,
        s,
        propsRef.current.quality,
        dt,
      );
      if (s.phase === "finished" && !claimedRef.current) {
        claimedRef.current = true;
        const place = s.finishPlace;
        const reward = raceReward(place, propsRef.current.clearedCount);
        propsRef.current.onReward(reward, place);
        const prev = loadBest();
        const isBest = !prev || s.time < prev.time;
        const next: BestRecord = {
          time: isBest ? s.time : (prev?.time ?? s.time),
          place: Math.min(prev?.place ?? place, place),
          wins: (prev?.wins ?? 0) + (place === 1 ? 1 : 0),
          races: (prev?.races ?? 0) + 1,
        };
        try {
          localStorage.setItem("coinghost-race-best", JSON.stringify(next));
        } catch {
          // private mode: the record simply does not persist
        }
        setBest(next);
        const total = TRACK_LEN * RACE_LAPS;
        const rows = standings(s).map((r) => {
          const look = s.looks[r.look] as RacerLook;
          let gap: string;
          if (r.isPlayer) gap = fmtTime(s.time);
          else if (r.dist >= total) gap = "ゴール済み";
          else {
            const cpu = s.cpus.find((c) => c.look === r.look);
            const remainDist = total - r.dist;
            const eta = cpu && cpu.speed > 100 ? remainDist / cpu.speed : 0;
            gap = `+${eta.toFixed(1)}秒`;
          }
          return { name: look.name, kart: look.kart, isPlayer: r.isPlayer, gap };
        });
        // brief coast under the confetti, then the results
        window.setTimeout(() => {
          setResult({
            place,
            time: s.time,
            reward,
            rows,
            bestLap: s.lapTimes.length ? Math.min(...s.lapTimes) : null,
            isBest,
          });
        }, 1400);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
    // quality is read through propsRef for drawing; the
    // loop itself only restarts when the DPR cap changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.quality]);

  // keyboard: arrows/AD steer, Shift/Space/Z drift,
  // Down/S brake, Esc back to the hall
  useEffect(() => {
    const set = (key: string, down: boolean) => {
      const k = key.toLowerCase();
      const input = inputRef.current;
      if (k === "arrowleft" || k === "a") input.left = down;
      else if (k === "arrowright" || k === "d") input.right = down;
      else if (k === "shift" || k === " " || k === "z" || k === "x") input.drift = down;
      else if (k === "arrowdown" || k === "s") input.brake = down;
      else return false;
      return true;
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        propsRef.current.onClose();
        return;
      }
      if (set(e.key, true)) e.preventDefault();
      e.stopPropagation();
    };
    const onUp = (e: KeyboardEvent) => {
      if (set(e.key, false)) e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    return () => {
      window.removeEventListener("keydown", onDown, true);
      window.removeEventListener("keyup", onUp, true);
    };
  }, []);

  const bind = (key: keyof RaceInput) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      inputRef.current[key] = true;
    },
    onPointerUp: () => {
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const touchBtn =
    "flex items-center justify-center rounded-full border-2 font-black text-white select-none touch-none active:scale-95";

  return (
    <div className="absolute inset-0 z-40 bg-[#141b3d]" role="dialog" aria-label="星屑グランプリ">
      <canvas ref={canvasRef} className="absolute inset-0" aria-label="レース画面" />
      <button
        type="button"
        aria-label="レースをやめて集いの広間へ戻る"
        onClick={props.onClose}
        className="absolute left-3 top-[168px] z-10 rounded-full border border-white/50 bg-black/55 px-4 py-2 text-[16px] font-black text-white active:scale-95"
      >
        広間へ戻る
      </button>
      {best && !result && (
        <div className="absolute right-3 top-[300px] z-10 hidden rounded-xl bg-black/45 px-3 py-1.5 text-[14px] font-bold text-white/85 sm:block">
          ベスト {fmtTime(best.time)} ・ 優勝{best.wins}回／{best.races}戦
        </div>
      )}

      {inGarage && (
        <div className="absolute inset-0 z-20 overflow-y-auto bg-[#141b3d]/97 p-4 pb-safe pt-safe">
          <div className="mx-auto w-full max-w-[640px]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[26px] font-black text-[#f4ecd8]">星屑グランプリ</h2>
              <div className="rounded-full bg-[#f57c00] px-4 py-1.5 text-[18px] font-black text-white">
                {fmtShort(props.coins)} 枚
              </div>
            </div>
            <p className="mt-1 text-[16px] font-bold text-white/85">
              8人対戦・3周。アイテムなし、勝負はドリフトだけ。
              カーブでドリフトを溜めて（青→橙→紫）離すとブースト。
              {best && <> ベスト {fmtTime(best.time)}・優勝{best.wins}回／{best.races}戦。</>}
            </p>
            <h3 className="mt-5 text-[19px] font-black text-[#ffd54f]">キャラクター</h3>
            <p className="text-[14.5px] font-bold text-white/70">
              買ったキャラは塔でも使えて、転生しても消えない。
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {SKINS.map((sk) => {
                const owned = props.ownedSkins.includes(sk.id);
                const selected = props.playerSkin === sk.id;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    aria-label={owned
                      ? `${sk.name}で出走する${selected ? "（選択中）" : ""}`
                      : `${sk.name}を${fmtShort(sk.price)}枚で買う`}
                    onClick={() => owned ? props.onSelectSkin(sk.id) : props.onBuySkin(sk.id)}
                    className={`flex flex-col items-center rounded-2xl border-2 px-1 py-2 text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <SkinHead skin={sk} />
                    <span className="mt-0.5 text-[15px] font-black leading-tight">{sk.name}</span>
                    <span className={`text-[13.5px] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : "text-[#ffb74d]"}`}>
                      {selected ? "出走中" : owned ? "所持" : `${fmtShort(sk.price)} 枚`}
                    </span>
                  </button>
                );
              })}
            </div>
            <h3 className="mt-5 text-[19px] font-black text-[#ffd54f]">カート</h3>
            <p className="text-[14.5px] font-bold text-white/70">
              見た目だけの違いで性能は全部同じ。買ったカートは転生しても消えない。
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RACE_KARTS.map((k) => {
                const owned = props.ownedRaceKarts.includes(k.id);
                const selected = props.raceKart === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    aria-label={owned
                      ? `${k.name}に乗る${selected ? "（選択中）" : ""}`
                      : `${k.name}を${fmtShort(k.price)}枚で買う`}
                    onClick={() => owned ? props.onSelectKart(k.id) : props.onBuyKart(k.id)}
                    className={`rounded-2xl border-2 px-3 py-2.5 text-left text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-6 w-10 shrink-0 rounded-md border border-white/50"
                        style={{ background: `linear-gradient(180deg, ${k.kart} 55%, ${k.kartDark} 55%)` }}
                      />
                      <span className="text-[16.5px] font-black">{k.name}</span>
                    </span>
                    <span className="mt-1 block text-[13.5px] font-bold text-white/70">{k.desc}</span>
                    <span className={`text-[14.5px] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : "text-[#ffb74d]"}`}>
                      {selected ? "乗車中" : owned ? "所持" : `${fmtShort(k.price)} 枚`}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="レーススタート"
              onClick={startRace}
              className="mt-6 w-full rounded-3xl bg-[#c62828] py-4 text-[24px] font-black text-white shadow-lg active:scale-[0.98]"
            >
              スタート！
            </button>
            <button
              type="button"
              aria-label="集いの広間へ戻る"
              onClick={props.onClose}
              className="mt-3 w-full rounded-3xl border border-white/50 bg-white/10 py-3 text-[18px] font-black text-white active:scale-[0.98]"
            >
              広間へ戻る
            </button>
          </div>
        </div>
      )}
      {/* touch controls */}
      {!inGarage && (<>
      <div className="absolute bottom-5 left-4 z-10 flex gap-3 pb-safe">
        <button
          type="button"
          aria-label="左へハンドル"
          className={`${touchBtn} h-[76px] w-[76px] border-white/60 bg-black/45 text-[34px]`}
          {...bind("left")}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="右へハンドル"
          className={`${touchBtn} h-[76px] w-[76px] border-white/60 bg-black/45 text-[34px]`}
          {...bind("right")}
        >
          ▶
        </button>
      </div>
      <div className="absolute bottom-5 right-4 z-10 flex items-end gap-3 pb-safe">
        <button
          type="button"
          aria-label="ブレーキ"
          className={`${touchBtn} h-[64px] w-[64px] border-white/60 bg-black/45 text-[15px]`}
          {...bind("brake")}
        >
          ブレーキ
        </button>
        <button
          type="button"
          aria-label="ドリフト（押し続けて溜め、離すとブースト）"
          className={`${touchBtn} h-[92px] w-[92px] border-[#ffd54f] bg-[#e65100]/80 text-[19px]`}
          {...bind("drift")}
        >
          ドリフト
        </button>
      </div>
      </>)}

      {result && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-[430px] rounded-3xl border-2 border-[#c9a227] bg-[#1d2b45] p-5 text-white shadow-2xl">
            <div className="text-center">
              <div className="text-[17px] font-black tracking-wide text-[#ffd54f]">
                星屑グランプリ 結果
              </div>
              <div className="mt-1 text-[54px] font-black leading-none">
                {result.place}位
                <span className="text-[22px] text-white/70"> / 8人</span>
              </div>
              <div className="mt-2 text-[18px] font-bold text-white/90">
                タイム {fmtTime(result.time)}
                {result.bestLap !== null && <> ・ ベストラップ {fmtTime(result.bestLap)}</>}
                {result.isBest && <span className="text-[#ffd54f]"> ・ 自己ベスト！</span>}
              </div>
              <div className="mt-3 rounded-2xl bg-[#f57c00] px-4 py-2.5 text-[21px] font-black">
                報酬 +{fmtShort(result.reward)} 枚
              </div>
            </div>
            <ol className="mt-4 space-y-1">
              {result.rows.map((r, i) => (
                <li
                  key={`${r.name}-${i}`}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[17px] ${
                    r.isPlayer ? "bg-[#ffd54f]/25 font-black" : "bg-white/5 font-bold"
                  }`}
                >
                  <span className="w-7">{i + 1}位</span>
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60"
                    style={{ background: r.kart }}
                  />
                  <span className="flex-1 truncate">
                    {r.name}
                    {r.isPlayer ? "（あなた）" : ""}
                  </span>
                  <span className="text-white/75">{r.gap}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                aria-label="もう一度レースする"
                onClick={startRace}
                className="flex-1 rounded-2xl bg-[#2e7d32] py-3.5 text-[19px] font-black active:scale-[0.98]"
              >
                もう一度
              </button>
              <button
                type="button"
                aria-label="ガレージでキャラとカートを選ぶ"
                onClick={() => { setResult(null); setInGarage(true); }}
                className="flex-1 rounded-2xl border border-[#ffd54f]/70 bg-[#ffd54f]/15 py-3.5 text-[19px] font-black active:scale-[0.98]"
              >
                ガレージ
              </button>
              <button
                type="button"
                aria-label="集いの広間へ戻る"
                onClick={props.onClose}
                className="flex-1 rounded-2xl border border-white/50 bg-white/10 py-3.5 text-[19px] font-black active:scale-[0.98]"
              >
                広間へ戻る
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
