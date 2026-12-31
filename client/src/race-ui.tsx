// 星屑グランプリ screen: canvas + touch buttons + results.
// The engine and painting live in race.ts; this component
// owns input, the animation loop and the reward claim.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
RACE_KARTS, RACE_KITES, RACE_TIRES, RACE_TRACKS, SKINS, fmtShort,
  seasonalVisible,
raceKartById, raceKiteById, raceStatsOf, raceTireById,
raceStatBars, raceTireDirtPct, raceTotalParams, raceTrackById,
raceWeightClass, skinById, type RaceWeightClass,
type QualityMode, type SkinDef,
} from "./game";
import {
KART_QUALITY_OPTIONS,
RACE_LAPS,
courseCardArt,
createRace,
drawRace,
drawRaceHud,
kartCanvasSize,
kartInitialScale,
kartPreviewSize,
kartRenderPaceWaitMs,
kartRenderPlan,
kartScaleStep,
netTimeout,
kartGapNeedsPause,
KartInputSources,
raceReward,
raceTimeLimit,
raceTimeText,
restartRace,
sanitizeTaBest,
setRacePaused,
standings,
stepRace,
taBestUpdate,
trackById,
type KartQuality,
type RaceInput,
type RaceState,
type RacerLook,
} from "./race";
import {
createKartPreview, createRace3D, type KartPreview, type Race3D,
} from "./race3d";
import { api } from "./api";
import type { GhostData, TaBestRecord } from "./race";

export type RaceGearKind = "kart" | "tire" | "kite" | "track";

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
  kuma: ["#8d6e63", "#4e342e"],
  hayabusa: ["#5b7fa6", "#22344a"],
  kirin: ["#f2c14e", "#c47f2a"],
  zou: ["#9aa7b8", "#44536a"],
  same: ["#29b6f6", "#01579b"],
  uma: ["#b07a4f", "#6d4525"],
  gigagame: ["#2f6f5e", "#1d4a3c"],
  mikeneko: ["#e8a87c", "#b56a3a"],
  yukiusagi: ["#90caf9", "#42a5f5"],
  shimarisu: ["#a1887f", "#5d4037"],
  akapannda: ["#e07a4a", "#9c4a1f"],
  koara: ["#90a4ae", "#546e7a"],
  aozorapengin: ["#29b6f6", "#0277bd"],
  sakurashika: ["#f48fb1", "#c2185b"],
  furamingo: ["#f78fb0", "#d14d7a"],
  iruka: ["#4fc3f7", "#0288d1"],
  shimauma: ["#eceff1", "#263238"],
  kaba: ["#9575cd", "#5e35b1"],
  yukifukurou: ["#cfd8dc", "#78909c"],
  kuroookami: ["#37474f", "#10151f"],
  honoogitsune: ["#ff7043", "#bf360c"],
  tsukigitsune: ["#b0bec5", "#5e35b1"],
  yuuyakekirin: ["#ffb74d", "#e65100"],
  midorigame: ["#66bb6a", "#2e7d32"],
  hoshiusagi: ["#9575cd", "#512da8"],
};

// CPU tire stripes / kite colours cycle so the pack
// does not all wear the same gear
const CPU_TIRES = ["#eceff1", "#42a5f5", "#ef5350", "#ba68c8", "#ffd93b", "#a1887f"];
const CPU_KITES: [string, string, string][] = [
  ["#ef5350", "#ffffff", "wing"], ["#42a5f5", "#e3f2fd", "swallow"],
  ["#26a69a", "#ffd93b", "dragon"], ["#fb8c00", "#e53935", "phoenix"],
  ["#ab47bc", "#ffffff", "wing"], ["#66bb6a", "#fff8e1", "swallow"],
  ["#f48fb1", "#ffffff", "wing"],
];
const CPU_KART_STYLES = ["standard", "wing", "standard", "heavy", "wing", "royal", "standard"];

function lookOf(skinId: string, name?: string, cpuIndex = 0): RacerLook {
  const sk = skinById(skinId);
  const [kart, kartDark] = KART_PAINT[sk.id] ?? ["#ef5350", "#b71c1c"];
  const stats = raceStatsOf(sk);
  const kite = CPU_KITES[cpuIndex % CPU_KITES.length] as [string, string, string];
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
    kartStyle: CPU_KART_STYLES[cpuIndex % CPU_KART_STYLES.length] as string,
    topSpeed: stats.topSpeed,
    accel: stats.accel,
    handling: stats.handling,
    weight: stats.weight,
    size: stats.size,
    dirt: stats.dirt,
    glide: stats.glide,
    tireStripe: CPU_TIRES[cpuIndex % CPU_TIRES.length] as string,
    tireHub: "#eceff1",
    tireWidth: 1,
    tireTread: 1 + (cpuIndex % 3),
    kiteColor: kite[0],
    kiteColor2: kite[1],
    kiteShape: kite[2],
  };
}

// seven CPU rivals drawn from the whole animal cast
// (never the player's own skin): a seeded shuffle of
// every character, so over races the entire paddock —
// free and paid alike — shows up on the grid
function buildLooks(
  playerSkin: string, playerName: string, seed: number,
  gear: { kart: string; tire: string; kite: string },
): RacerLook[] {
  const pool = SKINS.filter((sk) => sk.id !== playerSkin);
  const keyed = pool.map((sk, i) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a, b) => a.k - b.k);
  const rivals: RacerLook[] = keyed.slice(0, 7)
    .map((entry, i) => lookOf(entry.sk.id, undefined, i));
  const me = lookOf(playerSkin, playerName || skinById(playerSkin).name);
  const kart = raceKartById(gear.kart);
  me.kart = kart.kart;
  me.kartDark = kart.kartDark;
  me.kartStyle = kart.style;
  const tire = raceTireById(gear.tire);
  me.tireStripe = tire.stripe;
  me.tireHub = tire.hub;
  me.tireWidth = tire.width;
  me.tireTread = tire.tread;
  const kite = raceKiteById(gear.kite);
  me.kiteColor = kite.color;
  me.kiteColor2 = kite.color2;
  me.kiteShape = kite.shape;
  return [me, ...rivals];
}

// course picture for the garage stage cards: the
// circuit ribbon over its own sky, mountains and water,
// glide stretch in blue, jump ramps as orange wedges,
// goal checker, and the course's landmark kinds along
// the road (courseCardArt in race.ts is the data; the
// sim asserts it per course). Top quality tiers draw
// the rich scene — more landmarks, centre dashes,
// stars, window light; light tiers draw the same shape
// with fewer pieces. Shortcuts stay off the picture.
function LandmarkMark({ kind, x, y, s, theme, rich }: {
  kind: string; x: number; y: number; s: number;
  theme: { building: string; roof: string; ground: [string, string] };
  rich: boolean;
}) {
  const g = (children: React.ReactNode) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>
  );
  if (kind === "pine") return g(<>
    <rect x={-0.7} y={0.5} width={1.4} height={2.6} fill="#5d4037" />
    <path d="M0 -7 L3.2 0.8 L-3.2 0.8 Z" fill="#2e6b46" />
    <path d="M0 -4.6 L2.4 1.6 L-2.4 1.6 Z" fill="#357a50" />
    {rich && <path d="M0 -7 L1.4 -3.4 L-1.4 -3.4 Z" fill="#eef6fb" opacity={0.85} />}
  </>);
  if (kind === "house" || kind === "stand") return g(<>
    <rect x={-3.4} y={-2.6} width={6.8} height={5.4} fill={theme.building} />
    <path d="M-4.2 -2.6 L0 -6 L4.2 -2.6 Z" fill={theme.roof} />
    {rich && <>
      <rect x={-2.2} y={-0.8} width={1.5} height={1.7} fill="#ffe9a8" />
      <rect x={0.9} y={-0.8} width={1.5} height={1.7} fill="#ffe9a8" />
      <rect x={-0.7} y={0.9} width={1.4} height={1.9} fill="#4e342e" />
    </>}
  </>);
  if (kind === "tower" || kind === "pillar") return g(<>
    <rect x={-1.9} y={-8.5} width={3.8} height={11.3} fill={theme.building} />
    <path d="M-2.7 -8.5 L0 -12 L2.7 -8.5 Z" fill={theme.roof} />
    {rich && <>
      <rect x={-0.8} y={-6.8} width={1.6} height={1.9} fill="#ffe9a8" />
      <rect x={-0.8} y={-3.6} width={1.6} height={1.9} fill="#ffe9a8" />
      <circle cx={0} cy={-12.6} r={0.9} fill="#ffd54f" />
    </>}
  </>);
  if (kind === "crystal" || kind === "ice") return g(<>
    <path d="M0 -7.5 L2.6 2.8 L-2.6 2.8 Z" fill="#a8dcf2" opacity={0.92} />
    <path d="M0 -7.5 L2.6 2.8 L0 2.8 Z" fill="#6fb9dd" opacity={0.9} />
    {rich && <path d="M-2.9 -3.4 L-0.9 2.8 L-4.2 2.8 Z" fill="#cdeefb" opacity={0.85} />}
  </>);
  if (kind === "lamp") return g(<>
    <rect x={-0.45} y={-4.6} width={0.9} height={7.4} fill="#37474f" />
    <circle cx={0} cy={-5.6} r={1.7} fill="#ffe9a8" />
    {rich && <circle cx={0} cy={-5.6} r={3.1} fill="#ffe9a8" opacity={0.28} />}
  </>);
  if (kind === "banner") return g(<>
    <rect x={-0.45} y={-7.6} width={0.9} height={10.4} fill="#5d4037" />
    <path d="M0.45 -7.6 L5.4 -5.9 L0.45 -4.2 Z" fill="#e53935" />
    {rich && <circle cx={1.9} cy={-5.9} r={0.85} fill="#fff8e1" />}
  </>);
  if (kind === "rock") return g(<>
    <path d="M-3.6 2.8 L-2.2 -2.4 L1.2 -3.8 L3.8 0.4 L3.2 2.8 Z" fill="#8d9aa5" />
    {rich && <path d="M-2.2 -2.4 L1.2 -3.8 L0.4 -0.6 L-1.6 0.2 Z" fill="#aebbc4" />}
  </>);
  // tree and anything else: a round canopy tree
  return g(<>
    <rect x={-0.7} y={0.4} width={1.4} height={2.6} fill="#5d4037" />
    <circle cx={0} cy={-2.6} r={3.6} fill={theme.ground[0]} />
    <circle cx={-1.4} cy={-3.8} r={2.1} fill={theme.ground[1]} />
    {rich && <>
      <circle cx={1.5} cy={-1.8} r={0.65} fill="#ef5350" />
      <circle cx={-0.8} cy={-4.6} r={0.65} fill="#ef5350" />
    </>}
  </>);
}

function TrackThumb({ trackId, rich, large }: {
  trackId: string; rich: boolean; large?: boolean;
}) {
  const track = trackById(trackId);
  const art = courseCardArt(track, rich);
  const theme = track.theme;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const line = (pts: { x: number; y: number }[]) =>
    pts.map((m) => `${m.x.toFixed(1)},${m.y.toFixed(1)}`).join(" ");
  const goal = art.goal;
  return (
    <svg viewBox="0 0 100 78" preserveAspectRatio="xMidYMid meet"
      className={large
        ? "mx-auto aspect-[100/78] w-full max-w-[500px]"
        : "aspect-[100/78] w-full"}
      role="img" aria-label="コースの形と景色">
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.sky[0]} />
          <stop offset="45%" stopColor={theme.sky[1]} />
          <stop offset="78%" stopColor={theme.sky[2]} />
          <stop offset="100%" stopColor={theme.sky[3]} />
        </linearGradient>
        <linearGradient id={`gnd${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.ground[0]} />
          <stop offset="100%" stopColor={theme.ground[1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={100} height={78} fill={`url(#sky${uid})`} />
      {art.stars.map((st, i) => (
        <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff8e1" opacity={0.9} />
      ))}
      <circle cx={art.sun.x} cy={art.sun.y} r={art.sun.r + 2.6}
        fill={theme.sun} opacity={0.3} />
      <circle cx={art.sun.x} cy={art.sun.y} r={art.sun.r} fill={theme.sun} />
      {art.mountains.map((m, i) => (
        <g key={i}>
          <path d={`M${m.x - m.w / 2} ${m.y} L${m.x} ${m.y - m.h} L${m.x + m.w / 2} ${m.y} Z`}
            fill={i % 2 ? theme.mountainNear : theme.mountainFar} opacity={0.92} />
          {rich && (
            <path d={`M${m.x - m.w * 0.13} ${m.y - m.h * 0.74} L${m.x} ${m.y - m.h} L${m.x + m.w * 0.13} ${m.y - m.h * 0.74} L${m.x + m.w * 0.05} ${m.y - m.h * 0.66} L${m.x} ${m.y - m.h * 0.72} L${m.x - m.w * 0.05} ${m.y - m.h * 0.66} Z`}
              fill="#f4f9fc" opacity={0.95} />
          )}
        </g>
      ))}
      <rect x={0} y={34} width={100} height={44} fill={`url(#gnd${uid})`} opacity={0.96} />
      {art.waters.map((w, i) => (
        <g key={i}>
          <ellipse cx={w.x} cy={w.y} rx={w.rx} ry={w.ry} fill={theme.water} />
          {rich && <>
            <path d={`M${w.x - w.rx * 0.6} ${w.y - w.ry * 0.25} q${w.rx * 0.3} ${-w.ry * 0.5} ${w.rx * 0.6} 0 q${w.rx * 0.3} ${w.ry * 0.5} ${w.rx * 0.6} 0`}
              fill="none" stroke="#e3f2fd" strokeWidth={0.55} opacity={0.8} />
            <path d={`M${w.x - w.rx * 0.45} ${w.y + w.ry * 0.4} q${w.rx * 0.25} ${-w.ry * 0.45} ${w.rx * 0.5} 0 q${w.rx * 0.25} ${w.ry * 0.45} ${w.rx * 0.5} 0`}
              fill="none" stroke="#e3f2fd" strokeWidth={0.5} opacity={0.65} />
          </>}
        </g>
      ))}
      {/* road ribbon: white edge, asphalt, centre dashes */}
      <polyline points={line(art.outline)} fill="none" stroke="rgba(255,255,255,0.95)"
        strokeWidth={large ? 6.4 : 7.4} strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={line(art.outline)} fill="none" stroke={theme.road[0]}
        strokeWidth={large ? 4.6 : 5.4} strokeLinejoin="round" strokeLinecap="round" />
      {art.dashes.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={rich ? 0.62 : 0.8} fill="#fff8e1" opacity={0.9} />
      ))}
      <polyline points={line(art.glide)} fill="none" stroke="#42a5f5"
        strokeWidth={large ? 4.6 : 5.4} strokeLinecap="round" />
      {rich && (
        <polyline points={line(art.glide)} fill="none" stroke="#bbdefb"
          strokeWidth={1.5} strokeLinecap="round" strokeDasharray="2.4 2.2" />
      )}
      {art.landmarks.map((l, i) => (
        <LandmarkMark key={i} kind={l.kind} x={l.x} y={l.y} s={l.s}
          theme={theme} rich={rich} />
      ))}
      {/* jump ramps: orange wedges on the road */}
      {art.ramps.map((r, i) => (
        <path key={i} d={`M${r.x - 2.6} ${r.y + 1.8} L${r.x + 2.6} ${r.y + 1.8} L${r.x + 2.6} ${r.y - 1.9} Z`}
          fill="#fb8c00" stroke="#fff3e0" strokeWidth={0.55} strokeLinejoin="round" />
      ))}
      <rect x={goal.x - 3.5} y={goal.y - 3.5} width={7} height={7}
        fill="#ffffff" stroke="#ffd54f" strokeWidth={1.4} />
      <rect x={goal.x - 3.5} y={goal.y - 3.5} width={3.5} height={3.5} fill="#263238" />
      <rect x={goal.x} y={goal.y} width={3.5} height={3.5} fill="#263238" />
    </svg>
  );
}

// a small front-facing head so each character reads at a
// glance in the garage grid
function SkinHead({ skin }: { skin: SkinDef }) {
  const ear = (side: number) => {
    const cx = 50 + side * 24;
    if (skin.ear === "rabbit")
      return <ellipse key={side} cx={cx} cy={16} rx={8} ry={17} fill={skin.body} stroke={skin.outline} strokeWidth={2.5} transform={`rotate(${side * 10} ${cx} 16)`} />;
    if (skin.ear === "elephant")
      return <ellipse key={side} cx={50 + side * 33} cy={54} rx={13} ry={19} fill={skin.dark} stroke={skin.outline} strokeWidth={2.5} transform={`rotate(${side * 14} ${50 + side * 33} 54)`} />;
    if (skin.ear === "giraffe")
      return (
        <g key={side}>
          <line x1={cx} y1={30} x2={cx + side * 3} y2={12} stroke={skin.dark} strokeWidth={5} strokeLinecap="round" />
          <circle cx={cx + side * 3} cy={11} r={5.5} fill={skin.dark} stroke={skin.outline} strokeWidth={2} />
          <ellipse cx={50 + side * 35} cy={40} rx={9} ry={5.5} fill={skin.body} stroke={skin.outline} strokeWidth={2.5} transform={`rotate(${side * 24} ${50 + side * 35} 40)`} />
        </g>
      );
    if (skin.ear === "panda" || skin.ear === "tanuki" || skin.ear === "deer" || skin.ear === "bear")
      return <circle key={side} cx={cx} cy={30} r={11} fill={skin.ear === "panda" ? skin.dark : skin.body} stroke={skin.outline} strokeWidth={2.5} />;
    if (skin.ear === "owl" || skin.ear === "penguin" || skin.ear === "turtle" || skin.ear === "shark" || skin.ear === "falcon") return null;
    return (
      <path key={side} d={`M ${cx - 11} 34 L ${cx + side * 4} 8 L ${cx + 12} 32 Z`}
        fill={skin.body} stroke={skin.outline} strokeWidth={2.5} strokeLinejoin="round" />
    );
  };
  return (
    <svg viewBox="0 0 100 100" className="h-14 w-14" aria-hidden="true">
      {skin.ear === "turtle" && (
        <>
          <ellipse cx={50} cy={62} rx={42} ry={34} fill={skin.dark} stroke={skin.outline} strokeWidth={2.5} />
          <ellipse cx={34} cy={50} rx={13} ry={10} fill="none" stroke="rgba(20,50,40,0.6)" strokeWidth={2} />
          <ellipse cx={64} cy={58} rx={14} ry={11} fill="none" stroke="rgba(20,50,40,0.6)" strokeWidth={2} />
          <path d="M22 34 L28 16 L34 34 Z" fill="#ffb300" stroke={skin.outline} strokeWidth={1.8} />
          <path d="M66 34 L72 16 L78 34 Z" fill="#ffb300" stroke={skin.outline} strokeWidth={1.8} />
        </>
      )}
      {skin.ear === "horse" && (
        <path d="M34 22 Q22 44 28 72 Q36 58 34 44 Q40 58 42 70 Q44 40 46 24 Z" fill={skin.dark} stroke={skin.outline} strokeWidth={2} />
      )}
      {ear(-1)}
      {ear(1)}
      {skin.ear === "shark" && (
        <path d="M40 30 Q50 6 62 28 Q52 22 40 30 Z" fill={skin.dark} stroke={skin.outline} strokeWidth={2.2} />
      )}
      {skin.ear === "falcon" && (
        <path d="M30 34 Q22 16 34 10 Q32 24 40 28 Q34 18 46 14 Q42 26 50 30 L30 34 Z" fill={skin.dark} stroke={skin.outline} strokeWidth={2} />
      )}
      {skin.ear === "turtle" && (
        <>
          <path d="M38 30 L44 14 L50 30 Z" fill="#ffb300" stroke={skin.outline} strokeWidth={1.8} />
          <path d="M50 28 L56 10 L62 28 Z" fill="#ffb300" stroke={skin.outline} strokeWidth={1.8} />
        </>
      )}
      <ellipse cx={50} cy={58} rx={34} ry={32} fill={skin.body} stroke={skin.outline} strokeWidth={2.5} />
      <ellipse cx={50} cy={72} rx={19} ry={15} fill={skin.cream} />
      <circle cx={38} cy={56} r={4} fill="#263238" />
      <circle cx={62} cy={56} r={4} fill="#263238" />
      <ellipse cx={29} cy={67} rx={7} ry={4.5} fill={skin.cheek} />
      <ellipse cx={71} cy={67} rx={7} ry={4.5} fill={skin.cheek} />
      {skin.ear === "elephant" ? (
        <path d="M50 66 Q56 80 50 92" fill="none" stroke={skin.body} strokeWidth={9} strokeLinecap="round" />
      ) : skin.ear === "falcon" ? (
        <path d="M42 66 L58 66 L50 78 Z" fill="#ffb300" stroke={skin.outline} strokeWidth={2} />
      ) : skin.ear === "shark" ? (
        <path d="M40 68 L45 76 L50 68 L55 76 L60 68" fill="#ffffff" stroke={skin.outline} strokeWidth={1.8} />
      ) : (
        <path d="M 44 70 Q 50 75 56 70" fill="none" stroke="#263238" strokeWidth={2.5} strokeLinecap="round" />
      )}
      {skin.ear === "giraffe" && (
        <>
          <ellipse cx={34} cy={46} rx={7} ry={5.5} fill={skin.dark} opacity={0.75} />
          <ellipse cx={66} cy={50} rx={6} ry={5} fill={skin.dark} opacity={0.75} />
        </>
      )}
      <rect x={34} y={86} width={32} height={9} rx={4.5} fill={skin.accent} />
    </svg>
  );
}

// 秒の繰り上がりはraceTimeText側で処理する（59.999秒が
// 「0:60.00」になっていた、検査61巡目）
const fmtTime = raceTimeText;

interface BestRecord {
  time: number;
  place: number;
  wins: number;
  races: number;
}
const loadBest = (): BestRecord | null => {
  try {
    const raw = localStorage.getItem("coinghost-race-best");
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return null;
    const r = parsed as Record<string, unknown>;
    const pos = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
    const time = pos(r.time);
    if (!time) return null;
    return {
      time,
      place: Math.max(1, Math.floor(pos(r.place)) || 8),
      wins: Math.floor(pos(r.wins)),
      races: Math.floor(pos(r.races)),
    };
  } catch {
    return null;
  }
};

// TA bests live per course on this device (time + the
// whole ghost), and the same run registers online; the
// server copy is the ranking's, this copy is what you
// race when offline or before the fetch lands.
type TaBest = TaBestRecord;
type TaBestMap = Record<string, TaBest>;
const TA_KEY = "coinghost-race-ta-v1";
const loadTaBests = (): TaBestMap => {
  try {
    const raw = localStorage.getItem(TA_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return {};
    const out: TaBestMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const clean = sanitizeTaBest(v);
      if (clean) out[k] = clean;
    }
    return out;
  } catch {
    return {};
  }
};
const saveTaBests = (map: TaBestMap) => {
  try {
    localStorage.setItem(TA_KEY, JSON.stringify(map));
  } catch {
    // storage full / private mode: the online copy remains
  }
};

// 送信できていないTA記録の待ち行列は端末にも残す
// （検査66巡目）。メモリ内だけでは、通信失敗の直後に
// 再読込すると再送ボタンごと消え、ベストは端末にある
// のにオンライン記録だけが永遠に登録されなかった。
// 秘密の合言葉は保存せず、再送時に今の合言葉を付ける。
const PENDING_SUBMIT_KEY = "coinghost-race-pending-submit-v1";
const PENDING_TRACKS = ["stardust", "emerald", "ice", "port", "summit"];
interface PendingSubmitRecord {
  id: number;
  payload: {
    playerId: string; secret: string; name: string; skin: string;
    kart: string;
    trackId: "stardust" | "emerald" | "ice" | "port" | "summit";
    time: number; lapTimes: number[];
    rec: [number, number, number, number][];
  };
}
export const sanitizePendingSubmit = (v: unknown): PendingSubmitRecord | null => {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  const p = r.payload as Record<string, unknown> | null;
  if (!p || typeof p !== "object") return null;
  const id = typeof r.id === "number" && Number.isFinite(r.id)
    ? Math.floor(r.id) : 0;
  const time = typeof p.time === "number" ? p.time : NaN;
  if (id <= 0 || !Number.isFinite(time) || time <= 0 || time >= 3600)
    return null;
  if (typeof p.playerId !== "string" || !p.playerId) return null;
  if (typeof p.trackId !== "string" ||
      !PENDING_TRACKS.includes(p.trackId)) return null;
  const lapTimes = Array.isArray(p.lapTimes)
    ? p.lapTimes.filter((x): x is number =>
        typeof x === "number" && Number.isFinite(x) && x > 0)
    : [];
  const rec: [number, number, number, number][] = [];
  if (Array.isArray(p.rec)) {
    for (const row of p.rec) {
      if (Array.isArray(row) && row.length >= 4 &&
          row.slice(0, 4).every((x) =>
            typeof x === "number" && Number.isFinite(x))) {
        rec.push([row[0] as number, row[1] as number,
          row[2] as number, row[3] as number]);
      }
    }
  }
  const str = (x: unknown, fallback: string) =>
    typeof x === "string" && x ? x.slice(0, 64) : fallback;
  return {
    id,
    payload: {
      playerId: p.playerId,
      secret: "",
      name: str(p.name, "名無しの狐").slice(0, 12),
      skin: str(p.skin, "akagitsune"),
      kart: str(p.kart, "standard"),
      trackId: p.trackId as PendingSubmitRecord["payload"]["trackId"],
      time, lapTimes, rec,
    },
  };
};
export const loadPendingSubmits = (): PendingSubmitRecord[] => {
  try {
    const raw = localStorage.getItem(PENDING_SUBMIT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    const out: PendingSubmitRecord[] = [];
    for (const v of parsed) {
      const clean = sanitizePendingSubmit(v);
      if (clean && !seen.has(clean.id)) {
        seen.add(clean.id);
        out.push(clean);
      }
    }
    return out.slice(-8);
  } catch {
    return [];
  }
};
export const savePendingSubmits = (list: PendingSubmitRecord[]) => {
  try {
    if (list.length === 0) localStorage.removeItem(PENDING_SUBMIT_KEY);
    else localStorage.setItem(PENDING_SUBMIT_KEY, JSON.stringify(
      list.slice(-8).map((e) => ({
        id: e.id,
        payload: { ...e.payload, secret: "" },
      }))));
  } catch {
    // storage full / private mode: the in-memory queue remains
  }
};

interface RankingEntry {
  rank: number; playerId: string; name: string; skin: string;
  kart: string; time: number; bestLap: number; isMe: boolean;
  online: boolean; updatedAt: number;
}
interface RankingData {
  // 取得したコースを一緒に持つ。コースを替えた直後に
  // 前のコースの順位が新しいコース名の下へ出ないように
  // （検査53巡目）
  trackId: string;
  entries: RankingEntry[]; myRank: number; myTime: number; total: number;
}

export function RaceScreen(props: {
  rebirthUnlocked?: boolean;
  playerId: string;
  secret: string;
  onlineEnabled: boolean;
  playerSkin: string;
  playerName: string;
  quality: QualityMode;
  kartQuality: KartQuality;
  volume: number;
  onSetKartQuality: (q: KartQuality) => void;
  onSetVolume: (v: number) => void;
  clearedCount: number;
  coins: number;
  ownedSkins: string[];
  raceKart: string;
  ownedRaceKarts: string[];
  raceTire: string;
  ownedRaceTires: string[];
  raceKite: string;
  ownedRaceKites: string[];
  raceTrack: string;
  ownedRaceTracks: string[];
  onBuySkin: (id: string) => boolean;
  onSelectSkin: (id: string) => void;
  onBuyGear: (kind: RaceGearKind, id: string) => boolean;
  onSelectGear: (kind: RaceGearKind, id: string) => void;
  onReward: (coins: number, place: number) => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // 描画器は画質変更で作り直さない。作り直すたびに
  // WebGLコンテキストと探査用コンテキストが増え、
  // 弱い端末で上限に当たって背景が真っ白になった
  // （2026-12-29再発判定）。画質はsetQualityで変える
  const rendererRef = useRef<Race3D | null>(null);
  useEffect(() => () => {
    rendererRef.current?.dispose();
    rendererRef.current = null;
  }, []);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewViewRef = useRef({ yaw: 0, pitch: 0.12, lastDrag: 0 });
  const inGarageRef = useRef(true);
  const inputRef = useRef<RaceInput>({ left: false, right: false, drift: false, brake: false, trick: false });
  // 入力は源ごとのOR（検査74巡目）。←+Aや↑+Space、
  // タッチドリフト+Shiftを同時に押して一方を離すと、
  // 押しっぱなしのもう一方まで落ちていた
  const inputSourcesRef = useRef(new KartInputSources());
  const syncInput = useCallback(() => {
    inputRef.current = inputSourcesRef.current.snapshot();
  }, []);
  const stateRef = useRef<RaceState | null>(null);
  const claimedRef = useRef(false);
  const [result, setResult] = useState<{
    mode: "gp" | "ta";
    place: number;
    time: number;
    reward: number;
    rows: { name: string; kart: string; isPlayer: boolean; gap: string }[];
    bestLap: number | null;
    isBest: boolean;
    lapTimes: number[];
    ghostName: string;
    ghostTime: number;
    onlineText: string;
    dnf: boolean;
    // 記録送信の通し番号。古い送信の応答が今の結果を
    // 上書きしないための照合用（検査53巡目）
    submitId: number;
  } | null>(null);
  const [mode, setMode] = useState<"gp" | "ta">("gp");
  const [weightFilter, setWeightFilter] =
    useState<"全部" | RaceWeightClass>("全部");
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const [ghostChoice, setGhostChoice] =
    useState<"self" | "rival" | "none">("self");
  const [rivalTarget, setRivalTarget] =
    useState<{ id: string; name: string } | null>(null);
  const [taBests, setTaBests] = useState<TaBestMap>(() => loadTaBests());
  const taBestsRef = useRef(taBests);
  taBestsRef.current = taBests;
  const [ranking, setRanking] = useState<RankingData | null>(null);
  const [rankingState, setRankingState] =
    useState<"idle" | "loading" | "ok" | "error" | "off">("idle");
  const [starting, setStarting] = useState(false);
  // 開始の二重押しと、ゴースト読み込み中（最大4秒）の
  // 文脈変化を止める（検査49巡目）。結果画面の「もう一度」
  // はdisabledがなく、TAでは二つの開始が交錯して走行中の
  // レースが後から来た開始に上書きされ得た。読み込み中に
  // コース・モード・装備が変わる／ガレージへ戻ると世代が
  // 進み、古い開始は取り消される
  const startingRef = useRef(false);
  const startGenRef = useRef(0);
  const rankingSeqRef = useRef(0);
  useEffect(() => { startGenRef.current++; },
    [mode, ghostChoice, rivalTarget, props.raceTrack, props.raceKart,
     props.raceTire, props.raceKite, props.playerSkin]);
  // 読み込み中に広間へ戻ると画面ごと消える。古い開始が
  // 消えた画面でレースを作らないよう、離脱でも取り消す
  // （検査57巡目。ライバル選択の変更も上の世代に含めた:
  // ゴースト読み込み中に別のライバルを選ぶと、表示は
  // 新しいライバルなのに古いゴーストで始まっていた）
  useEffect(() => () => { startGenRef.current++; }, []);
  const lastGhostRef = useRef<GhostData | null>(null);
  const [best, setBest] = useState<BestRecord | null>(() => loadBest());
  const propsRef = useRef(props);
  propsRef.current = props;

  const [paused, setPausedState] = useState(false);
  const pausedRef = useRef(false);
  const setPaused = useCallback((v: boolean) => {
    pausedRef.current = v;
    setPausedState(v);
  }, []);
  const resultRef = useRef<typeof result>(null);
  resultRef.current = result;
  // cg-round86: keyboard-only operation of the kart sheets.
  // The dialog is modal, so Tab cycles inside the open sheet
  // (garage / pause / result) or, while racing, inside the
  // dialog's own buttons — never to the hall behind it.
  // Sheets take focus when opened from the keyboard, racing
  // parks focus on the dialog itself so Space stays the
  // trick key, and closing returns focus to the opener.
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const keyboardModeRef = useRef(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const openerLabelRef = useRef<string | null>(null);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const focusablesIn = useCallback((root: ParentNode | null) =>
    root ? Array.from(root.querySelectorAll<HTMLElement>(
      "button:not([disabled]), input:not([disabled]), " +
      "select:not([disabled]), textarea:not([disabled]), " +
      "summary, a[href], [tabindex]:not([tabindex='-1'])"))
      .filter((el) => el.offsetParent !== null ||
        el === document.activeElement) : [], []);
  const focusSheetFirst = useCallback((sheet: string) => {
    const el = focusablesIn(dialogRef.current?.querySelector(
      `[data-cg-kart-sheet="${sheet}"]`) ?? null)[0];
    el?.focus();
    return !!el;
  }, [focusablesIn]);
  const clearInput = useCallback(() => {
    inputSourcesRef.current.clear();
    inputRef.current = {
      left: false, right: false, drift: false,
      brake: false, trick: false,
    };
  }, []);
  // escape-key pause: only while racing (after the
  // countdown). The race state itself holds still
  // (setRacePaused), held keys are dropped so nothing
  // sticks on resume, and the frame loop keeps drawing
  // the held scene so a quality change shows at once.
  const openPause = useCallback(() => {
    const s = stateRef.current;
    if (!s || inGarageRef.current || s.phase === "finished" ||
        resultRef.current) return false;
    setRacePaused(s, true);
    clearInput();
    setPaused(true);
    return true;
  }, [clearInput, setPaused]);
  const closePause = useCallback(() => {
    const s = stateRef.current;
    if (s) setRacePaused(s, false);
    clearInput();
    setPaused(false);
  }, [clearInput, setPaused]);
  useEffect(() => {
    // opened from the keyboard: the entrance button still
    // holds focus behind the dialog. Move into the garage
    // and remember the opener for the return trip. A pointer
    // open leaves focus on the body (App blurs the clicked
    // button), so nothing is stolen then.
    // capture synchronously: the title unmounts behind the
    // dialog, so by the next tick focus has dropped to the
    // body and the opener is only findable by its label
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body &&
        dialogRef.current && !dialogRef.current.contains(active)) {
      keyboardModeRef.current = true;
      openerRef.current = active;
      openerLabelRef.current = active.getAttribute("aria-label");
    }
    return () => {
      if (!keyboardModeRef.current) return;
      const back = openerRef.current;
      const label = openerLabelRef.current;
      window.setTimeout(() => {
        const el = back?.isConnected ? back
          : label ? document.querySelector<HTMLElement>(
              `button[aria-label="${CSS.escape(label)}"]`)
          : Array.from(document.querySelectorAll<HTMLElement>("button"))
              .find((b) => b.textContent?.includes("星屑グランプリ"))
              ?? null;
        el?.focus();
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // タブを隠す・アプリを切り替える中断では自動で
  // ポーズする（検査66巡目）。非表示中は描画の
  // コールバックが止まり、復帰した最初のコマで
  // 最大4秒ぶんの走行が一気に進んでいた（重い端末の
  // 実時間を捨てないための上限4秒が、そのまま
  // 無操作運転になっていた）。ポーズ中は復帰コマの
  // 時刻で基準が更新されるので、再開しても跳ばない。
  // ガレージ・結果表示中はopenPauseが何もしない
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) openPause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () =>
      document.removeEventListener("visibilitychange", onVisibility);
  }, [openPause]);
  // 最初からやり直す: same course, same field, same
  // seed (restartRace). The dropped race never finished,
  // so its record and reward were never claimed; the
  // new race claims exactly once when it finishes.
  const restartFromPause = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    stateRef.current = restartRace(s);
    claimedRef.current = false;
    setResult(null);
    clearInput();
    setPaused(false);
  }, [clearInput, setPaused]);
  const [inGarage, setInGarageState] = useState(true);
  const setInGarage = useCallback((v: boolean) => {
    inGarageRef.current = v;
    setInGarageState(v);
  }, []);
  useEffect(() => {
    // modal sheets take focus however they were opened;
    // :focus-visible keeps the ring keyboard-only, and a
    // sheet whose opener unmounted would otherwise leave
    // focus on the body behind the dialog
    if (paused) { focusSheetFirst("pause"); return; }
    if (result) {
      // the finish can land while Space (trick) is still
      // held; focusing a button then would let the keyup
      // click it. Wait for the key to come up first.
      let tries = 0;
      const t = window.setInterval(() => {
        tries++;
        if (!keysHeldRef.current.has(" ") || tries > 40) {
          window.clearInterval(t);
          if (resultRef.current && !pausedRef.current)
            focusSheetFirst("result");
        }
      }, 50);
      return () => window.clearInterval(t);
    }
    if (inGarage) { focusSheetFirst("garage"); return; }
    // racing: park focus on the dialog so Space/Shift are
    // race keys, not a leftover sheet button
    dialogRef.current?.focus();
  }, [inGarage, paused, result, focusSheetFirst]);
  // garage feedback lives inside the garage: the tower
  // toast renders underneath this screen, so a purchase
  // (or a shortfall) used to happen in silence
  const [notice, setNotice] = useState("");
  const buySkin = (id: string, name: string, price: number, owned: boolean) => {
    if (owned) {
      props.onSelectSkin(id);
      setNotice(`${name}で出走する`);
    } else if (props.onBuySkin(id)) {
      setNotice(`${name}を${fmtShort(price)}枚で買った！出走中`);
    } else {
      setNotice(`コインがあと${fmtShort(Math.max(0, price - props.coins))}枚足りない（${name}は${fmtShort(price)}枚）`);
    }
  };
  const buyGear = (
    kind: RaceGearKind, id: string, name: string, price: number, owned: boolean,
  ) => {
    if (owned) {
      props.onSelectGear(kind, id);
      setNotice(`${name}を選んだ`);
    } else if (props.onBuyGear(kind, id)) {
      setNotice(`${name}を${fmtShort(price)}枚で買った！`);
    } else {
      setNotice(`コインがあと${fmtShort(Math.max(0, price - props.coins))}枚足りない（${name}は${fmtShort(price)}枚）`);
    }
  };
  // online TA ranking for the selected course; refreshed
  // when the garage opens, the course changes, and after
  // a TA finish registers
  const fetchRanking = useCallback(async () => {
    const pr = propsRef.current;
    // コースを素早く替えると古いコースの応答が後から
    // 届いて今のコースの表示を上書きし得た（検査49巡目）。
    // 最後に始めた取得だけを反映する
    const seq = ++rankingSeqRef.current;
    if (!pr.onlineEnabled) {
      setRankingState("off");
      return;
    }
    setRankingState("loading");
    try {
      const res = await netTimeout(api.getRaceRanking({
        playerId: pr.playerId,
        trackId: pr.raceTrack as "stardust" | "emerald" | "ice" | "port" | "summit",
      }), 8000);
      if (seq !== rankingSeqRef.current) return;
      setRanking({
        trackId: pr.raceTrack,
        entries: res.entries, myRank: res.myRank,
        myTime: res.myTime, total: res.total,
      });
      setRankingState("ok");
    } catch {
      if (seq !== rankingSeqRef.current) return;
      setRankingState("error");
    }
  }, []);
  useEffect(() => {
    if (inGarage) void fetchRanking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inGarage, props.raceTrack, props.onlineEnabled, props.playerId]);

  // 記録送信の失敗と再送（検査53巡目）。送信には時間切れ
  // がなく、固まると「登録中…」のままで再送もできなかっ
  // た。失敗した送信は中身ごと保持し、結果画面でも
  // ガレージへ戻った後でも再送できる。再送は記録だけを
  // 送り直すので、報酬が二重に払われることはない
  // （精算は完走時にclaimedRefで1回だけ）。
  type SubmitPayload = Parameters<typeof api.submitRaceTime>[0];
  // 失敗した送信は待ち行列で保持する（検査57巡目）。
  // 1件だけ持つ形では、再送しないまま次のTAを完走すると
  // 前の失敗が新しい送信に上書きされて再送できなくなった。
  // 同じ送信の連打はsubmittingRefで二重送信にしない
  // 再読込前に送信できなかった記録は、失敗した送信として
  // 戻してガレージから再送できるようにする（検査66巡目）
  const [pendingSubmits, setPendingSubmits] = useState<{
    id: number; payload: SubmitPayload;
    state: "sending" | "failed";
  }[]>(() => loadPendingSubmits().map((e) => ({
    ...e, state: "failed" as const,
  })));
  const pendingSubmitsRef = useRef(pendingSubmits);
  pendingSubmitsRef.current = pendingSubmits;
  useEffect(() => {
    savePendingSubmits(pendingSubmits);
  }, [pendingSubmits]);
  const submittingRef = useRef<Set<number>>(new Set());
  const submitSeqRef = useRef(
    pendingSubmits.reduce((m, e) => Math.max(m, e.id), 0));
  const doSubmit = useCallback(async (entry: {
    id: number; payload: SubmitPayload;
  }) => {
    if (submittingRef.current.has(entry.id)) return;
    submittingRef.current.add(entry.id);
    setPendingSubmits((cur) => [
      ...cur.filter((e) => e.id !== entry.id),
      { ...entry, state: "sending" as const },
    ]);
    let text: string;
    let failed = false;
    try {
      // 端末から戻した送信には合言葉が入っていないので、
      // 今の合言葉を付けてから送る（検査66巡目）
      const payload = entry.payload.secret
        ? entry.payload
        : { ...entry.payload, secret: propsRef.current.secret };
      const res = await netTimeout(api.submitRaceTime(payload), 10000);
      text = res.accepted
        ? res.isBest
          ? `オンライン登録！ ${raceTrackById(entry.payload.trackId).name} ${res.rank}位／${res.total}人`
          : `オンラインの自己ベストは ${fmtTime(res.bestTime)}（${res.rank}位／${res.total}人）`
        : `オンライン登録できなかった: ${res.reason}`;
    } catch {
      failed = true;
      text = "オンライン登録に失敗した（通信）。ベストとゴーストは今の端末に保存済み。「もう一度試す」で再送できる";
    }
    submittingRef.current.delete(entry.id);
    setPendingSubmits((cur) => failed
      ? cur.map((e) => e.id === entry.id
        ? { ...entry, state: "failed" as const } : e)
      : cur.filter((e) => e.id !== entry.id));
    setResult((r) => (r && r.mode === "ta" && r.submitId === entry.id
      ? { ...r, onlineText: text } : r));
    if (failed && !(resultRef.current &&
        resultRef.current.submitId === entry.id)) {
      // 結果画面を離れた後の失敗はガレージで知らせる
      setNotice("オンライン登録に失敗した（通信）。ベストとゴーストは今の端末に保存済み。下のボタンで再送できる");
    }
    if (!failed) void fetchRanking();
  }, [fetchRanking]);

  // 通信が戻ったら、失敗した記録送信を一度だけ自動で
  // 再送する（検査66巡目）。記録の登録だけで報酬は
  // 払い直さないので、二重計上にはならない
  useEffect(() => {
    const onOnline = () => {
      if (!propsRef.current.onlineEnabled) return;
      for (const e of pendingSubmitsRef.current)
        if (e.state === "failed") void doSubmit(e);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [doSubmit]);

  const ghostFromLocal = useCallback((trackId: string): GhostData | null => {
    const b = taBestsRef.current[trackId];
    if (!b || !b.samples?.length) return null;
    return {
      name: b.name || propsRef.current.playerName || "自分のベスト",
      skin: b.skin, kart: b.kart, time: b.time,
      bestLap: b.bestLap, lapTimes: b.lapTimes,
      samples: b.samples, source: "self",
    };
  }, []);

  // failed=true は通信失敗・時間切れ。「まだ記録がない」
  // と混ぜると、回線のせいなのに相手がいないように
  // 読めてしまう（検査53巡目）
  const fetchGhost = useCallback(async (
    targetPlayerId: string | undefined, source: "self" | "rival",
  ): Promise<{ ghost: GhostData | null; failed: boolean }> => {
    const pr = propsRef.current;
    if (!pr.onlineEnabled) return { ghost: null, failed: false };
    try {
      // never let a slow network hold the start hostage:
      // after 4s the TA starts ghost-less / with the local best
      const res = await netTimeout(api.getRaceGhost({
        playerId: pr.playerId,
        trackId: pr.raceTrack as "stardust" | "emerald" | "ice" | "port" | "summit",
        ...(targetPlayerId ? { targetPlayerId } : {}),
      }), 4000);
      if (!res.found || res.rec.length < 10)
        return { ghost: null, failed: false };
      return {
        ghost: {
          name: res.name, skin: res.skin, kart: res.kart,
          time: res.time, bestLap: res.bestLap,
          lapTimes: res.lapTimes, samples: res.rec, source,
        },
        failed: false,
      };
    } catch {
      return { ghost: null, failed: true };
    }
  }, []);

  const startRace = useCallback(async (modeOverride?: "gp" | "ta") => {
    if (startingRef.current) return;
    startingRef.current = true;
    const gen = startGenRef.current;
    const pr = propsRef.current;
    const runMode = modeOverride ?? modeRef.current;
    setStarting(true);
    let ghost: GhostData | null = null;
    if (runMode === "ta") {
      if (ghostChoice === "rival") {
        const got = await fetchGhost(rivalTarget?.id, "rival");
        ghost = got.ghost;
        if (!ghost) {
          ghost = ghostFromLocal(pr.raceTrack);
          setNotice(got.failed
            ? ghost
              ? "ライバルのゴーストを取得できなかった（通信）。自分のベストと競う。ガレージでスタートを押し直すと再試行できる"
              : "ライバルのゴーストを取得できなかった（通信）。記録なしで走れる。ガレージでスタートを押し直すと再試行できる"
            : ghost
              ? "ライバルのゴーストがまだいないから、自分のベストと競う"
              : "ライバルのゴーストがまだいない。まず自分の記録を作ろう");
        }
      } else if (ghostChoice === "self") {
        ghost = ghostFromLocal(pr.raceTrack);
        if (!ghost) {
          const got = await fetchGhost(pr.playerId, "self");
          ghost = got.ghost;
          if (!ghost && got.failed)
            setNotice("自分のゴーストを取得できなかった（通信）。記録なしで走れる。完走すればベストタイムが残る");
        }
      }
    }
    if (gen !== startGenRef.current) {
      // 読み込み中にコース・モード・装備が変わったか
      // ガレージへ戻った。古い文脈のまま始めず取り消す
      startingRef.current = false;
      setStarting(false);
      setNotice("選択が変わったからスタートを取り消した。もう一度スタートを押して");
      return;
    }
    lastGhostRef.current = ghost;
    const seed = Math.floor(Math.random() * 100000);
    const tire = raceTireById(pr.raceTire);
    const kite = raceKiteById(pr.raceKite);
    let looks: RacerLook[];
    if (runMode === "ta") {
      const me = buildLooks(pr.playerSkin, pr.playerName, seed, {
        kart: pr.raceKart, tire: pr.raceTire, kite: pr.raceKite,
      })[0] as RacerLook;
      looks = [me];
      if (ghost) {
        const g = lookOf(ghost.skin, ghost.name, 1);
        const gk = raceKartById(ghost.kart);
        g.kart = gk.kart; g.kartDark = gk.kartDark; g.kartStyle = gk.style;
        looks.push(g);
      }
    } else {
      looks = buildLooks(pr.playerSkin, pr.playerName, seed, {
        kart: pr.raceKart, tire: pr.raceTire, kite: pr.raceKite,
      });
    }
    stateRef.current = createRace(looks, seed, {
      trackId: pr.raceTrack,
      tire: { grip: tire.grip, top: tire.top, accel: tire.accel, offroad: tire.offroad },
      kite: { lift: kite.lift, speed: kite.speed, handling: kite.handling },
      mode: runMode,
      ghost,
    });
    claimedRef.current = false;
    setResult(null);
    // ガレージ・結果画面で押しっぱなしのキーを
    // カウントダウンへ持ち込まない（検査74巡目）。
    // 持ち込むと回転が「3」より前から始まった扱いで
    // エンジンが止まり、ハンドルも切れたまま始まった。
    // 自動リピートは源に加えないので、押し直すまで
    // 入力は入らない
    clearInput();
    startingRef.current = false;
    setStarting(false);
    setPaused(false);
    setInGarage(false);
  }, [clearInput, fetchGhost, ghostChoice, ghostFromLocal, rivalTarget, setInGarage, setPaused]);

  // animation loop: fixed-step physics at 60Hz, WebGL 3D
  // rendering with adaptive resolution under a hard
  // pixel budget per quality (the frame rate is defended
  // by shrinking the render target before anything else,
  // fast, and it only climbs back after sustained
  // headroom so resizes never oscillate), HUD on a 2D
  // overlay redrawn at 12-20Hz with its static minimap
  // cached. If WebGL is unavailable the old 2D painter
  // takes over.
  useEffect(() => {
    const canvas = canvasRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!canvas || !hudCanvas) return;
    const hudCtx = hudCanvas.getContext("2d");
    if (!hudCtx) return;
    // カート画質設定（2026-12-24）: 設定画面で選んだ
    // カートだけの画質を描画計画に変える。高画質・最高
    // （4K）は画素数を固定して解像度を落とさず、軽量側は
    // 全体がきれいMAXでも軽いまま。"follow" は従来どおり
    // 全体設定（自動は普通から始めて重ければ下げる）。
    const weakCpu = (navigator.hardwareConcurrency ?? 8) <= 4;
    // 描画先の一辺上限とソフトウェア描画は、描画器を
    // 作ってからでないと分からない。画質の段階は上限で
    // 変わらないので、先に段階だけ決めて描画器を作り、
    // 画素数の計画には上限を渡す。3Dが使えない端末の
    // 2D予備も大きな描画先で固まらないよう同じ扱い。
    let limits: { maxDim?: number; software?: boolean } = {};
    const planFor = (w: number, h: number) => kartRenderPlan(
      props.kartQuality, props.quality, w, h,
      window.devicePixelRatio || 1, weakCpu, limits);
    const provisional = planFor(
      canvas.parentElement?.clientWidth ?? window.innerWidth,
      canvas.parentElement?.clientHeight ?? window.innerHeight);
    let renderer: Race3D | null =
      rendererRef.current && !rendererRef.current.isContextLost()
        ? rendererRef.current
        : createRace3D(canvas, provisional.quality,
            props.kartQuality === "max4k");
    rendererRef.current = renderer;
    renderer?.setQuality(provisional.quality,
      props.kartQuality === "max4k");
    // コンテキストが失われても真っ白のままにしない:
    // 既定動作を止めて復帰を待ち、復帰したら次の
    // コマで描画器を作り直す
    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rendererRef.current === renderer)
        rendererRef.current = null;
      renderer = null;
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    limits = renderer
      ? { maxDim: renderer.maxDim, software: renderer.softwareRenderer }
      : { software: true };
    const firstPlan = planFor(
      canvas.parentElement?.clientWidth ?? window.innerWidth,
      canvas.parentElement?.clientHeight ?? window.innerHeight);
    let effQuality: QualityMode = firstPlan.quality;
    const fallbackCtx = renderer ? null : canvas.getContext("2d");
    let raf = 0;
    let last = performance.now();
    // ポーズ中の止まった画面は1回だけ描く（2026-12-26）。
    // 画質変更でこのループが再起動したときと、窓の大きさが
    // 変わって描画先が消えたときだけ描き直す。最高（4K）の
    // 1コマが数秒かかる端末で繰り返し描くと、ポーズの
    // ボタンが押せなくなる。
    let pausedRendered = false;
    // 直前のコマにかかった時間と描き終わった時刻。
    // 重いコマの後だけ間合いを空ける（kartRenderPaceWaitMs）
    let lastFrameCostMs = 0;
    let lastRenderEndAt = 0;
    let paceUntil = 0;
    // 間合いは描いたコマの後だけ1回空ける。表示が
    // 詰まってコールバック自体が数秒空くと、空けるたびに
    // 次の間合いが延びて二度と描かなくなるため
    let paceArmed = false;
    let lastRenderFrameAt = 0;
    let accumulator = 0;
    let hudTimer = 0;
    let fpsEma = 60;
    let frameMsEma = 16.7;
    let adaptCooldown = 0;
    let { pixelBudget, prCap, prFloor } = firstPlan;
    const adaptive = firstPlan.adaptive;
    // 最高（4K）は開始直後から計画どおりの画素数で描き、
    // 時間が経っても解像度・描き込み段階を落とさない
    // （2026-12-26判定: 一定時間でモザイク状に粗くなる）。
    // 高画質だけは従来の守り（開始抑制・上昇・段階下げ）
    // を残す。倍率の時間変化は kartScaleStep が持つ。
    let planScale = firstPlan.scale;
    let scaleState = {
      renderScale: 0, emergencyFactor: 1,
      slowFrames: 0, fastT: 0, detailDropped: false,
    };
    let renderScale = adaptive ? prCap
      : kartInitialScale(props.kartQuality, firstPlan,
          firstPlan.width / firstPlan.scale,
          firstPlan.height / firstPlan.scale);
    scaleState.renderScale = renderScale;
    let headroomT = 0;
    let slowT = 0;
    let preloadedTrack = "";
    // the scale the canvas was actually sized with; the
    // 2D fallback must draw with this, not renderScale,
    // or a budget-capped canvas crops the scene's
    // right and bottom edges after a resize
    let effScaleCur = 1;
    // 直前に描画先を合わせた表示寸法と画素比（検査78巡目）。
    // 窓の表示寸法が変わらず画素比だけ変わる場合（ズーム・
    // 別モニタへ移動）はResizeObserverが鳴らないため、
    // コマごとに画素比を見て追従する。表示寸法そのものが
    // 変わったときは、描画先が消えた画面を間合いの最中でも
    // 次のコマで描き直し、HUDも待たずに描き直す。
    let lastCssW = 0, lastCssH = 0, lastDpr = 0;
    let resizeNeedsRender = false;
    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth ?? window.innerWidth;
      const h = parent?.clientHeight ?? window.innerHeight;
      const dprNow = window.devicePixelRatio || 1;
      const cssChanged = w !== lastCssW || h !== lastCssH ||
        dprNow !== lastDpr;
      lastCssW = w; lastCssH = h; lastDpr = dprNow;
      if (cssChanged) {
        resizeNeedsRender = true;
        hudTimer = 0;
      }
      if (!adaptive) {
        // 高画質・最高（4K）: 窓の大きさが変わっても
        // 目標画素数で描き直す（解像度を落とさない）。
        // 最高は常に計画どおり、高画質だけ段階下げ分を守る。
        const plan = planFor(w, h);
        planScale = plan.scale;
        prCap = plan.prCap; prFloor = plan.prFloor;
        renderScale = props.kartQuality === "max4k"
          ? planScale
          : Math.min(renderScale,
              planScale * scaleState.emergencyFactor);
        scaleState.renderScale = renderScale;
      }
      // 一辺上限は倍率で守る（kartCanvasSize）。幅・高さへ
      // 別々に掛けると縦横比が崩れて視点が伸びた
      const sized = kartCanvasSize(
        w, h, renderScale, pixelBudget, limits.maxDim);
      effScaleCur = sized.effScale;
      canvas.width = sized.width;
      canvas.height = sized.height;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.dataset.kartQuality = props.kartQuality;
      canvas.dataset.renderW = String(canvas.width);
      canvas.dataset.renderH = String(canvas.height);
      canvas.dataset.qualityStage = effQuality;
      canvas.dataset.softwareRenderer =
        limits.software ? "1" : "0";
      // 描画先の大きさを変えると中身が消えるので、
      // ポーズ中なら止まった画面を1回描き直す
      pausedRendered = false;
      // HUD text is always rendered at (near) device
      // resolution so it stays big and crisp in every
      // quality mode, however the 3D target adapts
      const hudScale = Math.min(
        Math.max(window.devicePixelRatio || 1, 1.25),
        effQuality === "performance" ? 1.15
        : effQuality === "light" ? 1.35 : 2.0);
      hudCanvas.width = Math.round(w * hudScale);
      hudCanvas.height = Math.round(h * hudScale);
      hudCanvas.style.width = `${w}px`;
      hudCanvas.style.height = `${h}px`;
      hudCanvas.dataset.scale = String(hudScale);
      hudCanvas.dataset.w = String(w);
      hudCanvas.dataset.h = String(h);
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const rawDt = Math.max(0, (now - last) / 1000);
      last = now;
      // 表示寸法が同じまま画素比だけ変わった（ズーム・
      // 別モニタへ移動）ときも描画先を合わせ直す。
      // 合わせないと古い倍率のまま粗く伸びて見えた
      if ((window.devicePixelRatio || 1) !== lastDpr) resize();
      // 失われたコンテキストが復帰したら描画器を
      // 作り直す。作れない間は暗い下地のまま待つ
      // （真っ白な背景で固まらない）
      if (!renderer && !fallbackCtx) {
        renderer = createRace3D(canvas, effQuality,
          propsRef.current.kartQuality === "max4k");
        if (renderer) {
          rendererRef.current = renderer;
          pausedRendered = false;
          resize();
        }
      }
      if (inGarageRef.current) {
        // garage covers the canvas; build the 3D circuit
        // once per selected track so starting never
        // hitches, instead of re-checking it every frame
        // behind the garage (cg-normal-actor-kart-0618)
        const trackId = propsRef.current.raceTrack;
        if (preloadedTrack !== trackId) {
          preloadedTrack = trackId;
          renderer?.preload(trackById(trackId));
        }
        return;
      }
      if (pausedRef.current) {
        // paused: draw the held scene (a quality change
        // restarts this loop and must show at once) but
        // advance nothing. `last` was already updated
        // above, so resuming never sees the paused span
        // as one long frame. The held scene is drawn
        // once per pause (and once after a resize clears
        // the canvas): at the highest quality one frame
        // takes seconds on a software renderer, and
        // repainting it back to back starved the pause
        // controls and screen capture for over 30s
        // (measured 2026-12-26). The scene is frozen
        // while paused, so one drawing is the whole
        // picture; resolution and detail stay as chosen.
        if (pausedRendered) return;
        const s = stateRef.current;
        if (!s) return;
        pausedRendered = true;
        resizeNeedsRender = false;
        if (renderer) {
          renderer.setQuality(effQuality);
          renderer.render(s, 0);
          const hudScale = Number(hudCanvas.dataset.scale ?? 1);
          const w = Number(hudCanvas.dataset.w ?? hudCanvas.width);
          const h = Number(hudCanvas.dataset.h ?? hudCanvas.height);
          hudCtx.setTransform(hudScale, 0, 0, hudScale, 0, 0);
          hudCtx.clearRect(0, 0, w, h);
          drawRaceHud(hudCtx, w, h, s, effQuality === "performance",
            s.time, fpsEma);
        } else if (fallbackCtx) {
          const w = canvas.parentElement?.clientWidth ?? window.innerWidth;
          const h = canvas.parentElement?.clientHeight ?? window.innerHeight;
          fallbackCtx.setTransform(effScaleCur, 0, 0, effScaleCur, 0, 0);
          drawRace(fallbackCtx, w, h, s, effQuality, 0);
        }
        return;
      }
      // スリープ復帰など非表示イベントの来ない長い
      // 空白（検査70巡目）: そのまま進めると上限4秒
      // ぶん無操作運転になるので、走行中ならポーズを
      // 開いてこのコマは進めない。ガレージ・完走後は
      // openPauseが何もせず、通常どおり描く
      if (kartGapNeedsPause(rawDt) && openPause()) return;
      // 走行に戻ったら、次のポーズで止まった画面を
      // 描き直せるようにする
      pausedRendered = false;
      // 重いコマの後は間合いを空ける。解像度も
      // 描き込み段階も落とさず、入力と表示の合成が
      // 割り込めるようにする（kartRenderPaceWaitMs）。
      // 判定は描画命令の発行時間と表示間隔の大きい方:
      // 描画側が非同期に溜まると発行は速くても表示が
      // 数秒止まる（2026-12-26実測）
      const heavyMs = Math.max(lastFrameCostMs, rawDt * 1000);
      // 間合いの期限は実時刻で持つ。コールバックの引数の
      // 時刻は表示が詰まると過去の時刻で届くため、それを
      // 基準にすると期限が既に過ぎていて間合いが空かない
      const nowMs = performance.now();
      if (heavyMs > 250 && paceArmed && nowMs >= paceUntil) {
        paceUntil = nowMs + kartRenderPaceWaitMs(heavyMs);
        paceArmed = false;
      }
      // 間合いは描画だけ空ける。走行の計算まで止めると、
      // 重いコマが続く端末では間合い1.5秒ごとに0.066秒
      // しか進まず、カウントダウンだけで1分かかる
      // スローモーションになる（2026-12-29ユーザー判定
      // 「カートレースが超バグってる」、実画面で再現）。
      // 間合い中も実時間ぶん（上限4秒。描画が数秒止まる
      // 端末でも実時間を捨てない。検査33巡目）だけ走行を
      // 進め、描画と画質調整だけ次のコマへ回す。
      // 窓の大きさが変わった直後は描画先が消えている。
      // 間合い中でも1コマだけ描き直し、暗い下地のまま
      // 最大1.5秒待たせない（検査78巡目）
      if (nowMs < paceUntil && !resizeNeedsRender) {
        const sPace = stateRef.current;
        if (sPace) {
          const stepDt = Math.min(4, rawDt);
          const subCount = Math.max(1,
            Math.ceil(stepDt / (1 / 60)));
          const sub = stepDt / subCount;
          for (let i = 0; i < subCount; i++)
            stepRace(sPace, inputRef.current, sub);
        }
        return;
      }
      const frameStartAt = performance.now();
      const dt = Math.min(0.066, rawDt);
      // 表示コマ数は実際に描いたコマの間隔で数える。
      // 間合い中のrAF間隔（約16ミリ秒）で数えると、
      // 描画が1コマ/秒でも「60コマ/秒」と出てしまう
      // （2026-12-29実画面）。
      const renderDt = lastRenderFrameAt > 0
        ? (nowMs - lastRenderFrameAt) / 1000 : rawDt;
      lastRenderFrameAt = nowMs;
      if (renderDt > 0) {
        const emaK = effQuality === "performance" ||
          effQuality === "light" ? 0.14 : 0.06;
        fpsEma += (1 / renderDt - fpsEma) * emaK;
        frameMsEma += (renderDt * 1000 - frameMsEma) * emaK;
      }
      // adaptive resolution: shrink before dropping
      // frames, proportionally to how badly they miss;
      // climb back only after ~2.5s of clear headroom,
      // in small steps, so the target never oscillates
      adaptCooldown -= Math.min(rawDt, 0.5);
      if (frameMsEma < 12.5) headroomT += dt;
      else headroomT = 0;
      if (adaptive && adaptCooldown <= 0 && prFloor < prCap) {
        const missMs = effQuality === "performance" ||
          effQuality === "light" ? 17.5 : 19;
        if (frameMsEma > missMs && renderScale > prFloor) {
          // only a real miss (under ~42fps) shrinks the
          // target, in proportion to the miss; between
          // 42 and 60fps the picture stays sharp and the
          // frame rate is simply what it is
          const factor = Math.max(0.7,
            Math.min(0.94, Math.sqrt(19 / frameMsEma)));
          renderScale = Math.max(prFloor, renderScale * factor);
          resize();
          adaptCooldown = 0.1;
          headroomT = 0;
        } else if (headroomT > 2.5 && renderScale < prCap) {
          renderScale = Math.min(prCap, renderScale * 1.08);
          resize();
          adaptCooldown = 1.2;
          headroomT = 0;
        }
      }
      // 固定画質の倍率（kartScaleStep）: 最高（4K）は
      // 重いフレームが続いても計画どおりの画素数のまま
      // で、描き込み段階も落とさない。高画質だけ従来の
      // 上昇・段階下げが働く。
      if (!adaptive) {
        const before = renderScale;
        const wasDropped = scaleState.detailDropped;
        scaleState = kartScaleStep(
          props.kartQuality, planScale, scaleState, rawDt);
        renderScale = scaleState.renderScale;
        if (scaleState.detailDropped && !wasDropped &&
            props.kartQuality !== "max4k") {
          effQuality = "normal";
          renderer?.setQuality("normal");
        }
        canvas.dataset.emergencyFactor =
          scaleState.emergencyFactor.toFixed(2);
        if (renderScale !== before) resize();
      }
      // geometry downgrade: resolution alone was not
      // enough on weak GPUs (vertex-bound), so sustained
      // missed frames also drop the detail level for the
      // rest of this race — normal -> light -> performance
      if (adaptive && effQuality !== "pretty" && effQuality !== "performance") {
        // 30fps floor: sustained frames past ~26ms drop
        // a geometry level quickly, never sit under 30
        if (frameMsEma > 26) slowT += dt * 3;
        else if (frameMsEma > 19.5) slowT += dt;
        else slowT = 0;
        if (slowT > 0.8) {
          slowT = 0;
          effQuality = effQuality === "normal" ? "light" : "performance";
          const dropped = kartRenderPlan(
            effQuality === "light" ? "light" : "follow",
            effQuality,
            canvas.parentElement?.clientWidth ?? window.innerWidth,
            canvas.parentElement?.clientHeight ?? window.innerHeight,
            window.devicePixelRatio || 1, weakCpu);
          ({ pixelBudget, prCap, prFloor } = dropped);
          renderScale = Math.min(renderScale, prCap);
          renderer?.setQuality(effQuality);
          resize();
        }
      }
      const s = stateRef.current;
      if (!s) return;
      // real-dt stepping, split into equal substeps of at
      // most 1/60: fixed 1/60 steps without interpolation
      // advanced 2,3,2,3 steps per frame on a ~23fps device
      // and the whole view juddered (user 2026-12-23).
      // Equal substeps keep drift/boost timing steady while
      // every frame moves the kart by the same amount.
      // The step cap is 4s of real time, not 4/60: on a
      // device whose render blocks for seconds, capping at
      // 4/60 (then 0.5s) discarded elapsed time and the
      // whole race ran in slow motion (2026-12-29, round
      // 33). stepRace costs ~0.02ms, so 240 substeps of
      // catch-up are ~5ms — real time is never discarded
      // for any frame a player can actually sit through.
      accumulator = Math.min(rawDt, 4);
      const subCount = Math.max(1, Math.ceil(accumulator / (1 / 60)));
      const sub = accumulator / subCount;
      for (let i = 0; i < subCount; i++)
        stepRace(s, inputRef.current, sub);
      accumulator = 0;
      const quality = effQuality;
      resizeNeedsRender = false;
      if (renderer) {
        renderer.setQuality(quality);
        renderer.render(s, dt);
        hudTimer -= dt;
        if (hudTimer <= 0) {
          hudTimer = quality === "performance" ? 0.125
            : quality === "light" ? 0.1 : 0.05;
          const hudScale = Number(hudCanvas.dataset.scale ?? 1);
          const w = Number(hudCanvas.dataset.w ?? hudCanvas.width);
          const h = Number(hudCanvas.dataset.h ?? hudCanvas.height);
          hudCtx.setTransform(hudScale, 0, 0, hudScale, 0, 0);
          hudCtx.clearRect(0, 0, w, h);
          drawRaceHud(hudCtx, w, h, s, quality === "performance",
            s.time, fpsEma);
        }
      } else if (fallbackCtx) {
        const w = canvas.parentElement?.clientWidth ?? window.innerWidth;
        const h = canvas.parentElement?.clientHeight ?? window.innerHeight;
        fallbackCtx.setTransform(effScaleCur, 0, 0, effScaleCur, 0, 0);
        drawRace(fallbackCtx, w, h, s, quality, dt);
      }
      if (s.phase === "finished" && !claimedRef.current) {
        claimedRef.current = true;
        const place = s.finishPlace;
        const pr = propsRef.current;
        if (s.mode === "ta") {
          // TA finish: save the ghost locally per course,
          // register the time online, pay a modest reward
          // (bigger for a new best / beating the ghost)
          const trackId = s.trackId;
          const prevBest = taBestsRef.current[trackId];
          // a time-limit DNF records nothing and pays
          // nothing: no best, no ghost, no online entry;
          // only a strictly faster finish replaces the
          // stored ghost (taBestUpdate in race.ts)
          const bestLap = s.lapTimes.length ? Math.min(...s.lapTimes) : s.time / RACE_LAPS;
          const { isBest, best } = taBestUpdate(prevBest, {
            time: s.time, bestLap, lapTimes: [...s.lapTimes],
            samples: s.recSamples, skin: pr.playerSkin,
            kart: pr.raceKart, name: pr.playerName, at: Date.now(),
            dnf: s.dnf,
          });
          if (isBest && best) {
            const nextMap: TaBestMap = {
              ...taBestsRef.current,
              [trackId]: best,
            };
            taBestsRef.current = nextMap;
            saveTaBests(nextMap);
            setTaBests(nextMap);
          }
          const beatGhost = !s.dnf && !!s.ghost && s.time < s.ghost.time;
          const reward = s.dnf
            ? 0
            : raceReward(beatGhost || isBest ? 3 : 5, pr.clearedCount);
          if (!s.dnf) pr.onReward(reward, place);
          const ghostName = s.ghost?.name ?? "";
          const ghostTime = s.ghost?.time ?? 0;
          const lapTimes = [...s.lapTimes];
          const finishTime = s.time;
          const samples = s.recSamples;
          const submitId = pr.onlineEnabled && !s.dnf
            ? ++submitSeqRef.current : 0;
          window.setTimeout(() => {
            // restarted during the coast: the old result
            // must not overlay (or re-pay from) the new race
            if (stateRef.current !== s) return;
            setResult({
              mode: "ta", place, time: finishTime, reward,
              rows: [], bestLap, isBest, lapTimes,
              ghostName, ghostTime, dnf: s.dnf, submitId,
              onlineText: s.dnf
                ? "時間切れ。記録と報酬はない"
                : pr.onlineEnabled
                  ? "オンラインに登録中…"
                  : "オフライン（今の端末にベストとゴーストを保存した）",
            });
          }, 1200);
          if (submitId > 0) {
            void doSubmit({
              id: submitId,
              payload: {
                playerId: pr.playerId,
                secret: pr.secret,
                name: (pr.playerName || "名無しの狐").slice(0, 12),
                skin: pr.playerSkin,
                kart: pr.raceKart,
                trackId: trackId as "stardust" | "emerald" | "ice" | "port" | "summit",
                time: finishTime,
                lapTimes,
                rec: samples,
              },
            });
          }
        } else {
          // time-limit DNF: no reward, and the best
          // record keeps its time, place and wins (the
          // race itself still counts as a race run)
          const reward = s.dnf ? 0 : raceReward(place, pr.clearedCount);
          if (!s.dnf) pr.onReward(reward, place);
          const prev = loadBest();
          const isBest = !s.dnf && (!prev || s.time < prev.time);
          // a first-ever DNF creates no best record at
          // all: the limit time is not a best time
          if (!s.dnf || prev) {
            const next: BestRecord = {
              time: isBest ? s.time : (prev?.time ?? s.time),
              place: s.dnf
                ? (prev?.place ?? place)
                : Math.min(prev?.place ?? place, place),
              wins: (prev?.wins ?? 0) + (!s.dnf && place === 1 ? 1 : 0),
              races: (prev?.races ?? 0) + 1,
            };
            try {
              localStorage.setItem("coinghost-race-best", JSON.stringify(next));
            } catch {
              // private mode: the record simply does not persist
            }
            setBest(next);
          }
          const total = s.track.len * RACE_LAPS;
          const rows = standings(s).map((r) => {
            const look = s.looks[r.look] as RacerLook;
            let gap: string;
            if (r.isPlayer) gap = s.dnf ? "時間切れ" : fmtTime(s.time);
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
            if (stateRef.current !== s) return;
            setResult({
              mode: "gp", place, time: s.time, reward, rows,
              bestLap: s.lapTimes.length ? Math.min(...s.lapTimes) : null,
              isBest, lapTimes: [...s.lapTimes],
              ghostName: "", ghostTime: 0, onlineText: "", dnf: s.dnf,
              submitId: 0,
            });
          }, 1400);
        }
      }
      lastRenderEndAt = performance.now();
      lastFrameCostMs = lastRenderEndAt - frameStartAt;
      paceArmed = true;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      // 描画器は次回のループ（画質変更後）でも使う。
      // 破棄は画面を閉じるときだけ（rendererRef）
    };
    // the loop restarts when quality changes so the
    // resolution cap and antialiasing follow it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.quality, props.kartQuality]);

  // garage 3D preview: the selected character + kart +
  // tires + kite as one rotatable model. Small canvas,
  // ~30fps, only while the garage is open; drag to turn
  // it, and it slowly auto-rotates when left alone.
  useEffect(() => {
    if (!inGarage) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const preview: KartPreview | null = createKartPreview(canvas);
    if (!preview) return;
    const resize = () => {
      const w = canvas.parentElement?.clientWidth ?? 560;
      // cg-normal-actor-kart-0618: 普通・軽量 preview at
      // near-CSS pixels; きれいMAX keeps its 1.8x model
      const previewQuality = kartRenderPlan(
        propsRef.current.kartQuality, propsRef.current.quality,
        620, 230, window.devicePixelRatio || 1, false).quality;
      const scale = previewQuality === "performance" ? 0.85
        : previewQuality === "light" ? 0.95
        : previewQuality === "pretty" ? 1.8
        : previewQuality === "normal" ? 1.1 : 1.35;
      // 実寸の縦横比を表示（親の幅×230）とそろえる。
      // 幅だけ620で頭打ちにすると広い窓でモデルが横に
      // 伸びた（検査78巡目）
      const sized = kartPreviewSize(w, scale);
      canvas.width = sized.width;
      canvas.height = sized.height;
      canvas.style.width = "100%";
      canvas.style.height = "230px";
    };
    resize();
    // ガレージ表示中の窓幅変更にも実寸を追従させる。
    // 以前は開いたときの1回だけで、幅を変えると古い
    // 実寸が引き伸ばされて見えた
    const ro = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    let lastPreviewDpr = window.devicePixelRatio || 1;
    let raf = 0;
    let last = 0;
    let visible = true;
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
        }, { rootMargin: "120px" })
      : null;
    io?.observe(canvas);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // ズーム・別モニタ移動で画素比だけ変わっても追従
      const dprNow = window.devicePixelRatio || 1;
      if (dprNow !== lastPreviewDpr) {
        lastPreviewDpr = dprNow;
        resize();
      }
      // the garage opens on the course list with this
      // model far below the fold; rendering it unseen
      // was the garage's whole frame cost in 普通
      if (!visible) { last = now; return; }
      const frameMs = propsRef.current.kartQuality === "high" ||
          propsRef.current.kartQuality === "max4k" ||
          propsRef.current.quality === "pretty" ? 33
        : propsRef.current.quality === "performance" ||
          propsRef.current.quality === "light" ? 66 : 50;
      if (now - last < frameMs) return;
      const dt = Math.min(0.1, (now - last) / 1000 || 0.033);
      last = now;
      const view = previewViewRef.current;
      if (now - view.lastDrag > 2200) view.yaw += dt * 0.55;
      const pr = propsRef.current;
      const look = buildLooks(pr.playerSkin, pr.playerName, 1, {
        kart: pr.raceKart, tire: pr.raceTire, kite: pr.raceKite,
      })[0] as RacerLook;
      preview.setLook(look, kartRenderPlan(
        pr.kartQuality, pr.quality, 620, 230,
        window.devicePixelRatio || 1, false).quality);
      preview.render(view.yaw, view.pitch);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      preview.dispose();
    };
  }, [inGarage]);

  // keyboard: arrows/AD steer, Shift is drift. The jump
  // keys (Up/W/Space/Z/X) are the trick press alone and
  // never start a drift, so JA can be pressed fresh off
  // a ramp even while Shift is held through the drift.
  // Down/S brake, Esc back to the hall
  useEffect(() => {
    const actionOf = (key: string): keyof RaceInput | null => {
      const k = key.toLowerCase();
      if (k === "arrowleft" || k === "a") return "left";
      if (k === "arrowright" || k === "d") return "right";
      if (k === "shift") return "drift";
      // Z/X were abolished game-wide; trick is jump keys only
      if (k === "arrowup" || k === "w" || k === " ") return "trick";
      if (k === "arrowdown" || k === "s") return "brake";
      return null;
    };
    const onDown = (e: KeyboardEvent) => {
      keyboardModeRef.current = true;
      keysHeldRef.current.add(e.key.toLowerCase());
      const target = e.target as HTMLElement | null;
      const sheetOpen = inGarageRef.current || pausedRef.current ||
        !!resultRef.current;
      if (e.key === "Tab") {
        // Tab cycles inside the open sheet, or inside the
        // dialog while racing; it never reaches the hall
        // behind the modal. Shift+Tab must not leave a
        // drift source held from the Shift press.
        e.preventDefault();
        e.stopPropagation();
        inputSourcesRef.current.release("key:shift");
        syncInput();
        const sheet = pausedRef.current ? "pause"
          : resultRef.current ? "result"
          : inGarageRef.current ? "garage" : null;
        const root = sheet
          ? dialogRef.current?.querySelector(
              `[data-cg-kart-sheet="${sheet}"]`)
          : dialogRef.current;
        const items = focusablesIn(root ?? null);
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        const active = document.activeElement;
        const idx = items.indexOf(active as HTMLElement);
        if (idx < 0) (e.shiftKey ? last : first).focus();
        else if (e.shiftKey)
          items[(idx - 1 + items.length) % items.length]!.focus();
        else items[(idx + 1) % items.length]!.focus();
        return;
      }
      if (e.key !== "Escape" && target &&
          (target.tagName === "INPUT" || target.tagName === "SELECT" ||
           target.tagName === "TEXTAREA")) return;
      if (sheetOpen && e.key !== "Escape") {
        // a sheet is up: Space/Enter decide the focused
        // button, arrows move sliders and scroll, Shift is
        // only Shift+Tab. Race keys must not fire, stick,
        // or swallow the sheet's own keys (検査86巡目:
        // Space on a garage button used to be eaten as the
        // trick key and the button never fired).
        e.stopPropagation();
        return;
      }
      if (!sheetOpen && e.key === " " && target &&
          target.tagName === "BUTTON") {
        // racing with a dialog button focused (Tab reached
        // it): Space decides that button, it is not a trick
        e.stopPropagation();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        // Esc押しっぱなしの自動リピートでポーズが
        // 開閉を繰り返し、離した瞬間の偶然で状態が
        // 決まっていた（検査74巡目）。1回の押下は
        // 1回の開閉だけ
        if (e.repeat) return;
        // selection screen: back to the hall. Racing:
        // open the pause. Paused: back to the race.
        if (pausedRef.current) closePause();
        else if (!openPause()) propsRef.current.onClose();
        return;
      }
      const action = actionOf(e.key);
      // 自動リピートは源に加えない: ポーズ・開始で
      // 消した入力が、押しっぱなしのまま復活しない
      if (action && !e.repeat && !pausedRef.current) {
        inputSourcesRef.current.press(`key:${e.key.toLowerCase()}`, action);
        syncInput();
      }
      if (action) e.preventDefault();
      e.stopPropagation();
    };
    const onUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key.toLowerCase());
      const action = actionOf(e.key);
      const target0 = e.target as HTMLElement | null;
      const sheetOpen = inGarageRef.current || pausedRef.current ||
        !!resultRef.current;
      if (sheetOpen || (e.key === " " && target0 &&
          target0.tagName === "BUTTON")) {
        // mirror of the keydown sheet rule: releasing Space
        // on a focused button is its click, not a trick end
        if (action) {
          inputSourcesRef.current.release(`key:${e.key.toLowerCase()}`);
          syncInput();
        }
        e.stopPropagation();
        return;
      }
      if (action) {
        // 入力欄へフォーカスが移った後の離しでも
        // 源は消す（押しっぱなしの残留防止）
        inputSourcesRef.current.release(`key:${e.key.toLowerCase()}`);
        syncInput();
        const target = e.target as HTMLElement | null;
        if (!target || (target.tagName !== "INPUT" &&
            target.tagName !== "SELECT" && target.tagName !== "TEXTAREA"))
          e.preventDefault();
      }
      e.stopPropagation();
    };
    // Leaving the window mid-hold loses the keyup, so a
    // held drift/steer would stick on return and the
    // charge would never release. Clear every source.
    const onBlur = () => { keysHeldRef.current.clear(); clearInput(); };
    const onPointer = () => { keyboardModeRef.current = false; };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown, true);
      window.removeEventListener("keyup", onUp, true);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [clearInput, closePause, focusablesIn, openPause, syncInput]);

  const bind = (key: keyof RaceInput) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      // 指ごとに源を分ける: 同じボタンの2本指や
      // キーボード併用で、一方を離しても残りが残る
      inputSourcesRef.current.press(`touch:${key}:${e.pointerId}`, key);
      syncInput();
    },
    onPointerUp: (e: React.PointerEvent) => {
      inputSourcesRef.current.release(`touch:${key}:${e.pointerId}`);
      syncInput();
    },
    onPointerCancel: (e: React.PointerEvent) => {
      inputSourcesRef.current.release(`touch:${key}:${e.pointerId}`);
      syncInput();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const touchBtn =
    "flex items-center justify-center rounded-full border-2 font-black text-white select-none touch-none active:scale-95";

  return (
    <div ref={dialogRef} tabIndex={-1} data-cg-panel="kart" className="cg-race-dialog absolute inset-0 z-40 bg-[#141b3d] outline-none" role="dialog" aria-label="星屑グランプリ">
      <canvas ref={canvasRef} className="absolute inset-0 bg-[#141b3d]" aria-label="レース画面" />
      <canvas
        ref={hudCanvasRef}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      {!inGarage && !paused && !result && (
      <button
        type="button"
        aria-label="ポーズを開く"
        onClick={openPause}
        className="absolute left-3 top-[18.25rem] z-10 rounded-full border border-white/50 bg-black/55 px-4 py-2 text-[1rem] font-black text-white active:scale-95"
      >
        ポーズ
      </button>
      )}
      {!inGarage && !paused && (
      <button
        type="button"
        aria-label="レースをやめて集いの広間へ戻る"
        onClick={props.onClose}
        className="absolute left-3 top-[21.25rem] z-10 rounded-full border border-white/50 bg-black/55 px-4 py-2 text-[1rem] font-black text-white active:scale-95"
      >
        広間へ戻る
      </button>
      )}
      {!inGarage && !paused && mode === "ta" && !result && (
        <button
          type="button"
          aria-label="タイムアタックを最初からやり直す"
          onClick={restartFromPause}
          className="absolute left-3 top-[24.25rem] z-10 rounded-full border border-[#4fc3f7]/80 bg-[#0277bd]/80 px-4 py-2 text-[1rem] font-black text-white active:scale-95"
        >
          最初からやり直す
        </button>
      )}

      {paused && (
        <div
          data-cg-kart-sheet="pause"
          className="absolute inset-0 z-30 flex overflow-y-auto bg-[#0d1226]/80 p-4 pb-safe pt-safe"
          role="dialog"
          aria-label="レースのポーズ"
        >
          <div className="m-auto w-full max-w-[520px] rounded-3xl border-2 border-[#c9a227]/80 bg-[#141b3d] p-5 shadow-2xl">
            <h2 className="text-center text-[1.625rem] font-black text-[#f4ecd8]">
              ポーズ
            </h2>
            <p className="mt-1 text-center text-[0.9375rem] font-bold text-white/80">
              レースの時間は止まっている。画質と音量は変えた瞬間に反映されて保存される。
            </p>
            <div className="mt-4 text-[1.0625rem] font-black text-[#ffd54f]">
              カートの画質
            </div>
            <div
              className="mt-2 grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-label="カートの画質"
            >
              {KART_QUALITY_OPTIONS.map((q) => {
                const selected = props.kartQuality === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`カートの画質を${q.name}にする`}
                    onClick={() => props.onSetKartQuality(q.id)}
                    className={`rounded-2xl px-2 py-2.5 text-center active:scale-[0.97] ${
                      selected
                        ? "bg-[#1d2b45] text-white outline-4 outline-[#ffd93b]"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    <span className="block text-[1.0312rem] font-black">{q.name}</span>
                    <span className="mt-0.5 block text-[0.7812rem] font-bold leading-snug text-white/70">
                      {q.desc}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <label
                htmlFor="kart-pause-volume"
                className="text-[1.0625rem] font-black text-[#ffd54f]"
              >
                音量
              </label>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="音量を下げる"
                  onClick={() => props.onSetVolume(
                    Math.max(0, Math.round(props.volume * 100 - 10) / 100))}
                  className="rounded-full border border-white/40 bg-white/10 px-3.5 py-1 text-[1.0625rem] font-black text-white active:scale-95"
                >
                  −
                </button>
                <span className="min-w-[3.5rem] text-center text-[1.0625rem] font-black tabular-nums text-white">
                  {Math.round(props.volume * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="音量を上げる"
                  onClick={() => props.onSetVolume(
                    Math.min(1, Math.round(props.volume * 100 + 10) / 100))}
                  className="rounded-full border border-white/40 bg-white/10 px-3.5 py-1 text-[1.0625rem] font-black text-white active:scale-95"
                >
                  ＋
                </button>
              </span>
            </div>
            <input
              id="kart-pause-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(props.volume * 100)}
              aria-label="効果音の音量"
              onChange={(e) =>
                props.onSetVolume(Number(e.target.value) / 100)}
              className="mt-1 w-full accent-[#ffd54f]"
            />
            <button
              type="button"
              aria-label="レースに戻る"
              onClick={closePause}
              className="mt-5 w-full rounded-3xl bg-[#c62828] py-3.5 text-[1.25rem] font-black text-white active:scale-[0.98]"
            >
              レースに戻る
            </button>
            <button
              type="button"
              aria-label="最初からやり直す"
              onClick={restartFromPause}
              className="mt-2.5 w-full rounded-3xl bg-[#0277bd] py-3 text-[1.125rem] font-black text-white active:scale-[0.98]"
            >
              最初からやり直す
            </button>
            <button
              type="button"
              aria-label="コース選択へ戻る"
              onClick={() => { startGenRef.current++; closePause(); setResult(null); setInGarage(true); }}
              className="mt-2.5 w-full rounded-3xl border border-white/40 bg-white/10 py-3 text-[1.0625rem] font-black text-white active:scale-[0.98]"
            >
              コース選択へ戻る
            </button>
            <button
              type="button"
              aria-label="レースをやめて集いの広間へ戻る"
              onClick={() => { closePause(); props.onClose(); }}
              className="mt-2.5 w-full rounded-3xl border border-white/40 bg-white/10 py-3 text-[1.0625rem] font-black text-white active:scale-[0.98]"
            >
              集いの広間へ戻る
            </button>
          </div>
        </div>
      )}
      {/* the best/wins pill used to float here and cover
          the standings list mid-race; it lives in the
          garage text now */}

      {inGarage && (
        <div data-cg-kart-sheet="garage" className="absolute inset-0 z-20 overflow-y-auto bg-[#141b3d]/97 p-4 pb-safe pt-safe">
          <div className="mx-auto w-full max-w-[680px]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[1.625rem] font-black text-[#f4ecd8]">星屑グランプリ</h2>
              <div className="flex items-center gap-2">
                <div className="rounded-full bg-[#f57c00] px-4 py-1.5 text-[1.125rem] font-black text-white">
                  {fmtShort(props.coins)} 枚
                </div>
                <button
                  type="button"
                  aria-label="ガレージを閉じて集いの広間へ戻る"
                  onClick={props.onClose}
                  className="rounded-full border border-white/50 bg-white/10 px-4 py-1.5 text-[1rem] font-black text-white active:scale-95"
                >
                  戻る
                </button>
              </div>
            </div>
            <details className="mt-1">
              <summary className="cursor-pointer text-[0.9688rem] font-black text-[#81d4fa]">
                遊び方（ドリフト・滑空・コイン・ジャンプ台）
              </summary>
            <p className="mt-1 text-[1rem] font-bold text-white/85">
              8人対戦・3周。アイテムなし、勝負はドリフトとカイト滑空だけ。
              スタートは「2」が出たらドリフト（Shift）を押しっぱなしでスタートダッシュ。
              「3」から押すとエンストするから注意。
              ドリフトを溜めて（青→橙→紫）離すとブースト。直線でもカーブでも同じように溜まる。
              道の外のダート（雪原では踏み固めた雪）では減速する（ブースト中は緩い）。
              青いグライダー台を駆け上がるとカイトが開いて滑空する。↓で急降下して加速、↑で上昇。
              道のコインは1枚ごとに最高速+1%（最大10枚で+10%）。
              ぶつかったり草地に出たりするとコインを落とす。
              オレンジのジャンプ台を速く踏むと大きく跳ぶ。
              {best && <> ベスト {fmtTime(best.time)}・優勝{best.wins}回／{best.races}戦。</>}
              タイムアタックはひとりで3周、自分のベストや他の人のゴーストと競って、完走タイムがコースごとのオンラインランキングに登録される。
            </p>
            </details>
            <p className="mt-2 rounded-2xl border border-[#ffd54f]/60 bg-[#ffd54f]/12 px-4 py-2.5 text-[0.9688rem] font-black text-[#ffe082]">
              ガレージ：下のステージ・キャラクター・カート・タイヤ・カイトは全部コインで買える。
              値札の「◯枚で買う」を押すとすぐに購入して装備する。{props.rebirthUnlocked ? "買った物は転生しても消えない。" : "買った物は消えない。"}
            </p>
            {notice && (
              <div
                role="status"
                className="mt-3 rounded-2xl border border-[#ffd54f]/70 bg-[#ffd54f]/15 px-4 py-2.5 text-[1.0312rem] font-black text-[#ffe082]"
              >
                {notice}
              </div>
            )}
            {pendingSubmits.filter((e) => e.state === "failed").map((e) => (
              <button
                key={e.id}
                type="button"
                aria-label="オンライン登録をもう一度試す"
                onClick={() => void doSubmit(e)}
                className="mt-3 w-full rounded-2xl border-2 border-[#4fc3f7]/80 bg-[#0277bd]/40 px-4 py-3 text-[1.0625rem] font-black text-[#b3e5fc] active:scale-[0.98]"
              >
                オンライン登録をもう一度試す（{raceTrackById(e.payload.trackId).name} {fmtTime(e.payload.time)}）
              </button>
            ))}


            {/* mode: 8人GP / TA(タイムアタック)+オンライン */}
            <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="レースモード">
              <button
                type="button"
                aria-label="8人対戦グランプリを選ぶ"
                aria-pressed={mode === "gp"}
                onClick={() => setMode("gp")}
                className={`rounded-2xl border-2 px-3 py-3 text-left active:scale-[0.98] ${
                  mode === "gp" ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                }`}
              >
                <span className="block text-[1.1875rem] font-black text-white">グランプリ</span>
                <span className="block text-[0.8438rem] font-bold text-white/75">8人対戦・3周。順位で報酬</span>
              </button>
              <button
                type="button"
                aria-label="タイムアタックを選ぶ"
                aria-pressed={mode === "ta"}
                onClick={() => setMode("ta")}
                className={`rounded-2xl border-2 px-3 py-3 text-left active:scale-[0.98] ${
                  mode === "ta" ? "border-[#4fc3f7] bg-[#4fc3f7]/20" : "border-white/25 bg-white/5"
                }`}
              >
                <span className="block text-[1.1875rem] font-black text-white">タイムアタック</span>
                <span className="block text-[0.8438rem] font-bold text-white/75">ひとりで3周。ゴーストと競ってオンライン登録</span>
              </button>
            </div>

            {mode === "ta" && (
            <div className="mt-3 rounded-3xl border-2 border-[#4fc3f7]/60 bg-[#10233d] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[1.1875rem] font-black text-[#81d4fa]">
                  タイムアタック・オンラインランキング
                </h3>
                <button
                  type="button"
                  aria-label="オンラインランキングを更新する"
                  onClick={() => void fetchRanking()}
                  className="rounded-full border border-[#4fc3f7]/70 bg-[#4fc3f7]/15 px-4 py-1.5 text-[0.9062rem] font-black text-[#b3e5fc] active:scale-95"
                >
                  更新
                </button>
              </div>
              <p className="mt-1 text-[0.9062rem] font-bold leading-snug text-white/80">
                {raceTrackById(props.raceTrack).name} ・ あなたは「{props.playerName || "名無しの狐"}」
                {taBests[props.raceTrack]
                  ? <> ・ 自分のベスト <span className="text-[#ffd54f]">{fmtTime(taBests[props.raceTrack]?.time ?? 0)}</span></>
                  : " ・ まだ記録なし"}
                {ranking && ranking.trackId === props.raceTrack && ranking.myRank > 0
                  ? <> ・ オンライン <span className="text-[#81d4fa]">{ranking.myRank}位／{ranking.total}人</span></>
                  : ""}
                。タイムアタックを完走するとタイムとゴーストがオンラインに登録される。
                名前・レート・設定はアカウントに保存されたまま使われる。
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="ゴーストの相手">
                {([
                  ["self", "自分のベスト"],
                  ["rival", rivalTarget ? `${rivalTarget.name}のゴースト` : "最速ライバル"],
                  ["none", "ゴーストなし"],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={`ゴーストの相手: ${label}`}
                    aria-pressed={ghostChoice === id}
                    onClick={() => { setGhostChoice(id); setMode("ta"); }}
                    className={`rounded-xl border-2 px-2 py-2 text-[0.9062rem] font-black text-white active:scale-[0.97] ${
                      ghostChoice === id ? "border-[#4fc3f7] bg-[#4fc3f7]/25" : "border-white/25 bg-white/5"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {rankingState === "off" && (
                <p className="mt-3 rounded-xl bg-white/5 px-3 py-2.5 text-[0.9062rem] font-bold text-white/75">
                  オンラインがオフ。タイムアタックのベストとゴーストは使用中の端末に保存される。オンラインをオンにするとランキング登録とライバルゴーストが使える。
                </p>
              )}
              {rankingState === "loading" && (
                <p className="mt-3 text-[0.9062rem] font-bold text-white/70">ランキング読み込み中…</p>
              )}
              {rankingState === "error" && (
                <p className="mt-3 rounded-xl bg-[#c62828]/25 px-3 py-2.5 text-[0.9062rem] font-bold text-[#ffcdd2]">
                  ランキングを取得できなかった。「更新」を押すか、記録なしでタイムアタックは走れる。
                </p>
              )}
              {rankingState === "ok" && ranking && ranking.trackId === props.raceTrack && ranking.entries.length === 0 && (
                <p className="mt-3 rounded-xl bg-white/5 px-3 py-2.5 text-[0.9062rem] font-bold text-white/80">
                  選んだコースはまだ誰もタイムアタックの記録を登録していない。最初の1位になろう。
                </p>
              )}
              {ranking && ranking.trackId === props.raceTrack && ranking.entries.length > 0 && (
                <ol className="mt-3 space-y-1">
                  {ranking.entries.slice(0, 10).map((e) => (
                    <li
                      key={e.playerId}
                      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[0.9688rem] ${
                        e.isMe ? "bg-[#ffd54f]/25 font-black text-white" : "bg-white/5 font-bold text-white/90"
                      }`}
                    >
                      <span className="w-9 shrink-0">{e.rank}位</span>
                      <span className="min-w-0 flex-1 truncate">
                        {e.name}{e.isMe ? "（あなた）" : ""}{e.online ? " ・オンライン" : ""}
                        <span className="block text-[0.7812rem] font-bold text-white/60">
                          {skinById(e.skin).name} ・ ベストラップ {fmtTime(e.bestLap)}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums">{fmtTime(e.time)}</span>
                      {!e.isMe && (
                        <button
                          type="button"
                          aria-label={`${e.name}のゴーストとタイムアタックで競う`}
                          onClick={() => {
                            setRivalTarget({ id: e.playerId, name: e.name });
                            setGhostChoice("rival");
                            setMode("ta");
                            setNotice(`${e.name}のゴースト（${fmtTime(e.time)}）と競う。タイムアタックのスタートを押してね`);
                          }}
                          className="shrink-0 rounded-full bg-[#0277bd] px-3 py-1.5 text-[0.8438rem] font-black text-white active:scale-95"
                        >
                          ゴーストと競う
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              </div>
            )}
            <div className="mt-3 rounded-3xl border-2 border-white/20 bg-[#10233d] p-4">
              <p className="text-center text-[0.9375rem] font-black tabular-nums text-[#ffe082]">
                参加費なし ・ 報酬 1位{fmtShort(raceReward(1, props.clearedCount))}枚
                〜8位{fmtShort(raceReward(8, props.clearedCount))}枚
                {mode === "ta" ? "（タイムアタックはベスト更新で3位ぶん）" : ""}
                <span className="block">
                  制限時間 {fmtTime(raceTimeLimit(trackById(props.raceTrack)))}
                  。過ぎると時間切れで報酬と記録はない
                </span>
              </p>
              <button
                type="button"
                aria-label={mode === "ta" ? "タイムアタックスタート" : "グランプリスタート"}
                disabled={starting}
                onClick={() => void startRace()}
                className={`mt-4 w-full rounded-3xl py-4 text-[1.375rem] font-black text-white active:scale-[0.98] disabled:opacity-60 ${
                  mode === "ta" ? "bg-[#0277bd]" : "bg-[#c62828]"
                }`}
              >
                {starting
                  ? "ゴーストを読み込み中…"
                  : mode === "ta"
                    ? `${raceTrackById(props.raceTrack).name} タイムアタックスタート！`
                    : `${raceTrackById(props.raceTrack).name} スタート！`}
              </button>
              <p className="mt-2 text-center text-[0.875rem] font-bold text-white/70">
                カートの画質：{KART_QUALITY_OPTIONS.find((q) => q.id === props.kartQuality)?.name ?? props.kartQuality}
                （設定画面と一時停止画面で変えられる）
              </p>
            </div>

            <div className="mt-4 overflow-hidden rounded-3xl border-2 border-[#c9a227]/70 bg-[#141b3d]">
              <div className="flex items-stretch">
              <div
                className="relative min-w-0 flex-1 touch-none select-none"
                role="img"
                aria-label={`選択中の組み合わせの3Dモデル: ${skinById(props.playerSkin).name}、${raceKartById(props.raceKart).name}、${raceTireById(props.raceTire).name}、${raceKiteById(props.raceKite).name}。ドラッグで回せる`}
                onPointerDown={(e) => {
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                  previewViewRef.current.lastDrag = performance.now();
                  (e.currentTarget as HTMLElement).dataset.dragX = String(e.clientX);
                  (e.currentTarget as HTMLElement).dataset.dragY = String(e.clientY);
                }}
                onPointerMove={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  if (el.dataset.dragX === undefined) return;
                  const dx = e.clientX - Number(el.dataset.dragX);
                  const dy = e.clientY - Number(el.dataset.dragY);
                  el.dataset.dragX = String(e.clientX);
                  el.dataset.dragY = String(e.clientY);
                  const view = previewViewRef.current;
                  view.yaw -= dx * 0.012;
                  view.pitch = Math.max(-0.15, Math.min(0.75, view.pitch + dy * 0.006));
                  view.lastDrag = performance.now();
                }}
                onPointerUp={(e) => {
                  delete (e.currentTarget as HTMLElement).dataset.dragX;
                  previewViewRef.current.lastDrag = performance.now();
                }}
                onPointerCancel={(e) => {
                  delete (e.currentTarget as HTMLElement).dataset.dragX;
                }}
              >
                <canvas ref={previewCanvasRef} className="block w-full" aria-hidden="true" />
                <div className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-black/55 px-3 py-1 text-[0.8125rem] font-black text-white/90">
                  ドラッグで回せる
                </div>
              </div>
              {/* total performance beside the 3D model:
                  character x tire x kite, as raced */}
              <div
                className="w-[168px] shrink-0 border-l border-white/15 px-3 py-2.5 sm:w-[232px]"
                role="group"
                aria-label={`合計性能: ${raceTotalParams(skinById(props.playerSkin), raceTireById(props.raceTire), raceKiteById(props.raceKite)).map((p) => `${p.label} ${p.text}`).join("、")}`}
              >
                <div className="text-[0.875rem] font-black text-[#ffd54f]">
                  合計性能
                  <span className="ml-1.5 rounded-full bg-[#ffd54f] px-2 py-0.5 text-[0.75rem] font-black text-[#263238]">
                    {raceWeightClass(skinById(props.playerSkin))}級
                  </span>
                </div>
                <div className="mt-1.5 space-y-1.5">
                  {raceTotalParams(
                    skinById(props.playerSkin),
                    raceTireById(props.raceTire),
                    raceKiteById(props.raceKite),
                  ).map((p) => (
                    <div key={p.label}>
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-[0.7812rem] font-black text-white/80">{p.label}</span>
                        <span className="text-[0.8125rem] font-black tabular-nums text-white">{p.text}</span>
                      </div>
                      <div className="h-[7px] overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#42a5f5] to-[#ffd54f]"
                          style={{ width: `${Math.round(p.v * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-[0.7188rem] font-bold leading-snug text-white/60">
                  キャラ×タイヤ×カイトの合計。カートは見た目だけ
                </p>
              </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[0.9375rem] font-black text-[#f4ecd8]">
                <span>{skinById(props.playerSkin).name}</span>
                <span className="text-white/50">×</span>
                <span>{raceKartById(props.raceKart).name}</span>
                <span className="text-white/50">×</span>
                <span>{raceTireById(props.raceTire).name}</span>
                <span className="text-white/50">×</span>
                <span>{raceKiteById(props.raceKite).name}</span>
              </div>
            </div>

            <h3 className="mt-5 text-[1.1875rem] font-black text-[#ffd54f]">ステージ（コインで買える）</h3>
            <p className="text-[0.9062rem] font-bold text-white/70">
              コースの形と景色が全部違う。青い部分がカイト滑空区間、橙の三角がジャンプ台。{props.rebirthUnlocked ? "買ったステージは転生しても消えない。" : "買ったステージは消えない。"}
            </p>
            {/* the selected course, big: its whole shape and
                scenery read at a glance before the grid */}
            <div className="mt-2 overflow-hidden rounded-2xl border-2 border-[#ffd54f]/70">
              <TrackThumb trackId={props.raceTrack} large
                rich={props.kartQuality === "max4k" || props.kartQuality === "high" ||
                  props.quality === "pretty"} />
              <div className="flex flex-wrap items-baseline gap-x-3 bg-black/45 px-3 py-2">
                <span className="text-[1.125rem] font-black text-[#ffd54f]">
                  {raceTrackById(props.raceTrack).name}
                </span>
                <span className="text-[0.875rem] font-bold text-white/80">
                  {raceTrackById(props.raceTrack).desc}
                </span>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RACE_TRACKS.map((tr) => {
                const owned = props.ownedRaceTracks.includes(tr.id);
                const selected = props.raceTrack === tr.id;
                const afford = props.coins >= tr.price;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    aria-label={owned
                      ? `${tr.name}でレースする${selected ? "（選択中）" : ""}`
                      : `${tr.name}を${fmtShort(tr.price)}枚で買う`}
                    onClick={() => buyGear("track", tr.id, tr.name, tr.price, owned)}
                    className={`rounded-2xl border-2 px-3 py-2.5 text-left text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <TrackThumb trackId={tr.id}
                      rich={props.kartQuality === "max4k" || props.kartQuality === "high" ||
                        props.quality === "pretty"} />
                    <span className="mt-1 block text-[1.0312rem] font-black">{tr.name}</span>
                    <span className="block text-[0.8125rem] font-bold leading-snug text-white/70">{tr.desc}</span>
                    <span className={`text-[0.9062rem] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : afford ? "text-[#ffb74d]" : "text-white/45"}`}>
                      {selected ? "選択中" : owned ? "所持" : `${fmtShort(tr.price)}枚で買う${afford ? "" : "（不足）"}`}
                    </span>
                    {taBests[tr.id] && (
                      <span className="block text-[0.8125rem] font-black text-[#81d4fa]">
                        ベスト {fmtTime(taBests[tr.id]?.time ?? 0)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <h3 className="mt-5 text-[1.1875rem] font-black text-[#ffd54f]">キャラクター（コインで買える）</h3>
            <p className="text-[0.9062rem] font-bold text-white/70">
              全員に得意と苦手がある（最高速・加速・曲がり・重さ・ダート・滑空）。
              買えるキャラは少し強いくらい。無料のあかぎつねは弱点なしの万能型で十分勝てる。
              買ったキャラは塔でも使えて、{props.rebirthUnlocked ? "転生しても消えない" : "消えない"}。選ぶと上の3Dモデルに反映される。
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="重量クラスで絞り込む">
              {(["全部", "軽量", "中量", "重量"] as const).map((wc) => (
                <button
                  key={wc}
                  type="button"
                  aria-label={`重量クラス ${wc}${wc === "全部" ? "" : "級"}のキャラクターを見る`}
                  aria-pressed={weightFilter === wc}
                  onClick={() => setWeightFilter(wc)}
                  className={`rounded-full border-2 px-4 py-1.5 text-[0.9375rem] font-black active:scale-95 ${
                    weightFilter === wc
                      ? "border-[#ffd54f] bg-[#ffd54f] text-[#263238]"
                      : "border-white/30 bg-white/5 text-white"
                  }`}
                >
                  {wc}{wc === "全部" ? "" : "級"}
                  <span className="ml-1 text-[0.7812rem] opacity-75">
                    {wc === "全部" ? SKINS.length
                      : SKINS.filter((sk) => raceWeightClass(sk) === wc).length}人
                  </span>
                </button>
              ))}
              <span className="self-center text-[0.8125rem] font-bold text-white/65">
                軽量は曲がりと加速、重量は最高速とぶつかり合い、中量はバランス
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {SKINS.filter((sk) =>
                (weightFilter === "全部" || raceWeightClass(sk) === weightFilter) &&
                seasonalVisible(sk, new Date(), props.ownedSkins.includes(sk.id)),
              ).map((sk) => {
                const owned = props.ownedSkins.includes(sk.id);
                const selected = props.playerSkin === sk.id;
                const afford = props.coins >= sk.price;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    aria-label={owned
                      ? `${sk.name}で出走する${selected ? "（選択中）" : ""}`
                      : `${sk.name}を${fmtShort(sk.price)}枚で買う`}
                    onClick={() => buySkin(sk.id, sk.name, sk.price, owned)}
                    className={`flex flex-col items-center rounded-2xl border-2 px-1 py-2 text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <SkinHead skin={sk} />
                    <span className="mt-0.5 text-[0.9375rem] font-black leading-tight">{sk.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[0.7188rem] font-black ${
                      raceWeightClass(sk) === "重量"
                        ? "bg-[#c62828] text-white"
                        : raceWeightClass(sk) === "軽量"
                          ? "bg-[#42a5f5] text-white"
                          : "bg-[#66bb6a] text-[#102027]"
                    }`}>
                      {raceWeightClass(sk)}級
                    </span>
                    <span className="mt-1.5 grid w-full grid-cols-2 gap-x-2 gap-y-1">
                      {raceStatBars(sk).map((bar) => (
                        <span key={bar.label} className="flex items-center gap-1">
                          <span className="w-[34px] shrink-0 text-left text-[0.6562rem] font-black leading-none text-white/75">
                            {bar.label}
                          </span>
                          <span className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/15">
                            <span
                              className="block h-full rounded-full bg-[#ffd54f]"
                              style={{ width: `${Math.round(bar.v * 100)}%` }}
                            />
                          </span>
                        </span>
                      ))}
                    </span>
                    <span className={`text-[0.8438rem] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : afford ? "text-[#ffb74d]" : "text-white/45"}`}>
                      {selected ? "出走中" : owned ? "所持" : `${fmtShort(sk.price)}枚で買う${afford ? "" : "（不足）"}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <h3 className="mt-5 text-[1.1875rem] font-black text-[#ffd54f]">カート（コインで買える）</h3>
            <p className="text-[0.9062rem] font-bold text-white/70">
              色とボディの形が違う。{props.rebirthUnlocked ? "買ったカートは転生しても消えない。" : "買ったカートは消えない。"}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RACE_KARTS.map((k) => {
                const owned = props.ownedRaceKarts.includes(k.id);
                const selected = props.raceKart === k.id;
                const afford = props.coins >= k.price;
                return (
                  <button
                    key={k.id}
                    type="button"
                    aria-label={owned
                      ? `${k.name}に乗る${selected ? "（選択中）" : ""}`
                      : `${k.name}を${fmtShort(k.price)}枚で買う`}
                    onClick={() => buyGear("kart", k.id, k.name, k.price, owned)}
                    className={`rounded-2xl border-2 px-3 py-2.5 text-left text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-6 w-10 shrink-0 rounded-md border border-white/50"
                        style={{ background: `linear-gradient(180deg, ${k.kart} 55%, ${k.kartDark} 55%)` }}
                      />
                      <span className="text-[1.0312rem] font-black">{k.name}</span>
                    </span>
                    <span className="mt-1 block text-[0.8438rem] font-bold text-white/70">{k.desc}</span>
                    <span className={`text-[0.9062rem] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : afford ? "text-[#ffb74d]" : "text-white/45"}`}>
                      {selected ? "乗車中" : owned ? "所持" : `${fmtShort(k.price)}枚で買う${afford ? "" : "（不足）"}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <h3 className="mt-5 text-[1.1875rem] font-black text-[#ffd54f]">タイヤ（コインで買える）</h3>
            <p className="text-[0.9062rem] font-bold text-white/70">
              グリップ・最高速・ダート速度が変わる。ダート速度は道の外の土や雪の上で出せる速さ（最高速に対する割合）。
              {props.rebirthUnlocked ? "買ったタイヤは転生しても消えない。" : "買ったタイヤは消えない。"}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RACE_TIRES.map((tr) => {
                const owned = props.ownedRaceTires.includes(tr.id);
                const selected = props.raceTire === tr.id;
                const afford = props.coins >= tr.price;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    aria-label={owned
                      ? `${tr.name}を履く${selected ? "（選択中）" : ""}`
                      : `${tr.name}を${fmtShort(tr.price)}枚で買う`}
                    onClick={() => buyGear("tire", tr.id, tr.name, tr.price, owned)}
                    className={`rounded-2xl border-2 px-3 py-2.5 text-left text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4 bg-[#141a22]"
                        style={{ borderColor: tr.stripe }}
                      >
                        <span className="h-3 w-3 rounded-full" style={{ background: tr.hub }} />
                      </span>
                      <span className="text-[1.0312rem] font-black">{tr.name}</span>
                    </span>
                    <span className="mt-1 block text-[0.8438rem] font-bold text-white/70">{tr.desc}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      <span className="text-[0.75rem] font-black text-[#d7ccc8]">ダート速度</span>
                      <span className="h-[7px] flex-1 overflow-hidden rounded-full bg-white/15">
                        <span
                          className="block h-full rounded-full bg-[#a1887f]"
                          style={{ width: `${raceTireDirtPct(tr)}%` }}
                        />
                      </span>
                      <span className="text-[0.8125rem] font-black text-[#d7ccc8]">{raceTireDirtPct(tr)}%</span>
                    </span>
                    <span className={`text-[0.9062rem] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : afford ? "text-[#ffb74d]" : "text-white/45"}`}>
                      {selected ? "装着中" : owned ? "所持" : `${fmtShort(tr.price)}枚で買う${afford ? "" : "（不足）"}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <h3 className="mt-5 text-[1.1875rem] font-black text-[#ffd54f]">カイト（コインで買える）</h3>
            <p className="text-[0.9062rem] font-bold text-white/70">
              滑空区間で開く翼。高さ・滑空速度・空中での曲がりやすさが変わる。{props.rebirthUnlocked ? "買ったカイトは転生しても消えない。" : "買ったカイトは消えない。"}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RACE_KITES.map((kt) => {
                const owned = props.ownedRaceKites.includes(kt.id);
                const selected = props.raceKite === kt.id;
                const afford = props.coins >= kt.price;
                return (
                  <button
                    key={kt.id}
                    type="button"
                    aria-label={owned
                      ? `${kt.name}を使う${selected ? "（選択中）" : ""}`
                      : `${kt.name}を${fmtShort(kt.price)}枚で買う`}
                    onClick={() => buyGear("kite", kt.id, kt.name, kt.price, owned)}
                    className={`rounded-2xl border-2 px-3 py-2.5 text-left text-white active:scale-[0.97] ${
                      selected ? "border-[#ffd54f] bg-[#ffd54f]/20" : "border-white/25 bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg viewBox="0 0 48 24" className="h-7 w-12 shrink-0" aria-hidden="true">
                        <path d="M2 18 Q24 -6 46 18 Q24 10 2 18 Z" fill={kt.color} stroke="rgba(255,255,255,0.6)" />
                        <path d="M12 15 Q24 2 36 15 Q24 9 12 15 Z" fill={kt.color2} />
                      </svg>
                      <span className="text-[1.0312rem] font-black">{kt.name}</span>
                    </span>
                    <span className="mt-1 block text-[0.8438rem] font-bold text-white/70">{kt.desc}</span>
                    <span className={`text-[0.9062rem] font-black ${selected ? "text-[#ffd54f]" : owned ? "text-emerald-300" : afford ? "text-[#ffb74d]" : "text-white/45"}`}>
                      {selected ? "装着中" : owned ? "所持" : `${fmtShort(kt.price)}枚で買う${afford ? "" : "（不足）"}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label={mode === "ta" ? "タイムアタックスタート" : "レーススタート"}
              disabled={starting}
              onClick={() => void startRace()}
              className={`mt-6 w-full rounded-3xl py-4 text-[1.5rem] font-black text-white active:scale-[0.98] disabled:opacity-60 ${
                mode === "ta" ? "bg-[#0277bd]" : "bg-[#c62828]"
              }`}
            >
              {starting
                ? "ゴーストを読み込み中…"
                : mode === "ta"
                  ? `${raceTrackById(props.raceTrack).name} タイムアタックスタート！`
                  : `${raceTrackById(props.raceTrack).name} スタート！`}
            </button>
            <button
              type="button"
              aria-label="集いの広間へ戻る"
              onClick={props.onClose}
              className="mt-3 w-full rounded-3xl border border-white/50 bg-white/10 py-3 text-[1.125rem] font-black text-white active:scale-[0.98]"
            >
              広間へ戻る
            </button>
          </div>
        </div>
      )}
      {/* touch controls (hidden in PC device mode) */}
      {!inGarage && (() => {
        try { return window.localStorage.getItem("cg-device-mode") !== "pc"; }
        catch { return true; }
      })() && (<>
      <div className="absolute bottom-4 left-3 z-10 flex gap-2 pb-safe">
        <button
          type="button"
          aria-label="左へハンドル"
          className={`${touchBtn} h-[min(7rem,21vw)] w-[min(7rem,21vw)] border-white/60 bg-black/45 text-[2.5rem]`}
          {...bind("left")}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="右へハンドル"
          className={`${touchBtn} h-[min(7rem,21vw)] w-[min(7rem,21vw)] border-white/60 bg-black/45 text-[2.5rem]`}
          {...bind("right")}
        >
          ▶
        </button>
      </div>
      <div className="absolute bottom-4 right-3 z-10 flex items-end gap-2 pb-safe">
        <button
          type="button"
          aria-label="ブレーキ"
          className={`${touchBtn} h-[min(5.5rem,17vw)] w-[min(5.5rem,17vw)] border-white/60 bg-black/45 text-[0.9375rem]`}
          {...bind("brake")}
        >
          ブレーキ
        </button>
        <button
          type="button"
          aria-label="ドリフト（押し続けて溜め、離すとブースト）"
          className={`${touchBtn} h-[min(8rem,24vw)] w-[min(8rem,24vw)] flex-col border-[#ffd54f] bg-[#e65100]/85 text-[1.3125rem]`}
          {...bind("drift")}
        >
          ドリフト
          <span className="text-[0.875rem] font-black">溜めて離す</span>
        </button>
      </div>
      </>)}

      {result && (
        <div data-cg-kart-sheet="result" className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-[430px] rounded-3xl border-2 border-[#c9a227] bg-[#1d2b45] p-5 text-white ">
            <div className="text-center">
              <div className="text-[1.0625rem] font-black tracking-wide text-[#ffd54f]">
                {result.mode === "ta"
                  ? `${raceTrackById(props.raceTrack).name} タイムアタック結果`
                  : "星屑グランプリ 結果"}
              </div>
              {result.mode === "ta" ? (
                <>
                  <div className="mt-1 text-[3.25rem] font-black leading-none tabular-nums">
                    {result.dnf ? "時間切れ" : fmtTime(result.time)}
                  </div>
                  <div className="mt-2 text-[1.0625rem] font-bold text-white/90">
                    {result.isBest
                      ? <span className="text-[#ffd54f]">自己ベスト更新！ゴーストを保存した</span>
                      : taBests[props.raceTrack]
                        ? <>自己ベスト {fmtTime(taBests[props.raceTrack]?.time ?? 0)}</>
                        : null}
                    {result.ghostTime > 0 && (
                      <span className={result.time < result.ghostTime ? "text-[#a5d6a7]" : "text-[#ef9a9a]"}>
                        {" "}・ ゴースト{result.ghostName} {fmtTime(result.ghostTime)}に
                        {result.time < result.ghostTime
                          ? `${(result.ghostTime - result.time).toFixed(2)}秒勝ち！`
                          : `${(result.time - result.ghostTime).toFixed(2)}秒負け`}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex justify-center gap-2 text-[0.9375rem] font-black">
                    {result.lapTimes.map((lt, i) => (
                      <span key={i} className={`rounded-lg px-2.5 py-1 tabular-nums ${
                        result.bestLap !== null && lt === result.bestLap
                          ? "bg-[#ffd54f]/30 text-[#ffe082]" : "bg-white/10 text-white/85"
                      }`}>
                        {i + 1}周 {fmtTime(lt)}
                      </span>
                    ))}
                  </div>
                  <div role="status" className="mt-3 rounded-2xl border border-[#4fc3f7]/70 bg-[#0277bd]/30 px-4 py-2.5 text-[1.0312rem] font-black text-[#b3e5fc]">
                    {result.onlineText}
                  </div>
                  {pendingSubmits.filter((e) => e.state === "failed" &&
                    e.id === result.submitId).map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      aria-label="オンライン登録をもう一度試す"
                      onClick={() => void doSubmit(e)}
                      className="mt-3 w-full rounded-2xl bg-[#0277bd] px-4 py-3 text-[1.0625rem] font-black text-white active:scale-[0.98]"
                    >
                      オンライン登録をもう一度試す
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <div className="mt-1 text-[3.375rem] font-black leading-none">
                    {result.place}位
                    <span className="text-[1.375rem] text-white/70"> / 8人</span>
                  </div>
                  <div className="mt-2 text-[1.125rem] font-bold text-white/90">
                    {result.dnf
                      ? "時間切れ。報酬と記録はない"
                      : <>タイム {fmtTime(result.time)}</>}
                    {!result.dnf && result.bestLap !== null && <> ・ ベストラップ {fmtTime(result.bestLap)}</>}
                    {result.isBest && <span className="text-[#ffd54f]"> ・ 自己ベスト！</span>}
                  </div>
                </>
              )}
              {/* cg-no-earn-display: reward amount lives in
                  the top-left purse total only */}
            </div>
            {result.mode === "gp" && (
            <ol className="mt-4 space-y-1">
              {result.rows.map((r, i) => (
                <li
                  key={`${r.name}-${i}`}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[1rem] ${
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
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                aria-label={result.mode === "ta" ? "もう一度タイムアタックする" : "もう一度レースする"}
                disabled={starting}
                onClick={() => void startRace(result.mode)}
                className="flex-1 rounded-2xl bg-[#2e7d32] py-3.5 text-[1.1875rem] font-black active:scale-[0.98]"
              >
                {result.mode === "ta" ? "もう一度" : "もう一度"}
              </button>
              <button
                type="button"
                aria-label="ガレージでキャラとカートを選ぶ"
                onClick={() => { startGenRef.current++; setResult(null); setInGarage(true); }}
                className="flex-1 rounded-2xl border border-[#ffd54f]/70 bg-[#ffd54f]/15 py-3.5 text-[1.1875rem] font-black active:scale-[0.98]"
              >
                ガレージ
              </button>
              <button
                type="button"
                aria-label="集いの広間へ戻る"
                onClick={props.onClose}
                className="flex-1 rounded-2xl border border-white/50 bg-white/10 py-3.5 text-[1.1875rem] font-black active:scale-[0.98]"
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
