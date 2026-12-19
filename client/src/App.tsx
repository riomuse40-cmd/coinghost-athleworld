// コインゴースト アスレワールド — rebuilt from scratch (2026-12-19).
// One core loop, nothing else: run the athletic course, coins burst
// at the goal, head-butt blocks to upgrade, shadow foxes replay your
// best lap for income, buy the next technique, climb. Eight floors,
// ~5 hours to the summit for a casual player (simulated: skilled
// ~3h, casual ~5.2h, double jump at ~30min), rebirth keeps the
// efficiency climb going. All the old side games are gone on purpose:
// density down, the loop itself is the game.

import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import bgDayUrl from "./assets/bg-day.jpg";
import bgNightUrl from "./assets/bg-night.jpg";
import keyartUrl from "./assets/keyart.jpg";
// AI-painted backgrounds (2026-12-19 graphics pass). Only the
// pretty/auto quality draws them; light keeps the gradient and
// perf keeps white, so weak devices never pay for the art.
const bgImages: Record<string, HTMLImageElement> = {};
function bgImage(url: string): HTMLImageElement {
  let img = bgImages[url];
  if (!img) { img = new Image(); img.src = url; bgImages[url] = img; }
  return img;
}
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
const FIELDS = actionFields<typeof Actions>();

// ---------- economy (simulated, see header) ----------
const FLOORS = 8;
const BASE = [18, 69, 267, 1028, 3957, 15234, 58651, 225807];
const PAR = [15, 16, 17, 18, 19, 20, 21, 23]; // skilled lap seconds
const FLOOR_NAMES = [
  "はじまりの回廊", "二段の塔", "疾風の回廊", "三段の塔",
  "滑空の谷", "壁蹴りの塔", "星屑の回廊", "頂上",
];
// gate to ENTER floor f+2: technique (or seal) name + price
const GATES: { name: string; price: number; desc: string }[] = [
  { name: "二段ジャンプ", price: 6000, desc: "空中でもう一度跳べる。2Fへ" },
  { name: "ダッシュ", price: 80000, desc: "空中を一気に駆ける（Shift）。3Fへ" },
  { name: "三段ジャンプ", price: 760000, desc: "空中で三度跳べる。4Fへ" },
  { name: "滑空", price: 7200000, desc: "跳び切ってから↑で滑る。↓急降下→↑で上昇。5Fへ" },
  { name: "壁キック", price: 68000000, desc: "壁を蹴って登る。6Fへ" },
  { name: "星屑の印", price: 650000000, desc: "7Fの扉が開く" },
  { name: "頂上の印", price: 6200000000, desc: "頂上への扉が開く" },
];
const DROP = { base: 40, growth: 2.52, effect: 1.12 }; // 星の雫 +12%
const BAG = { base: 60, growth: 3.55, effect: 1.3 }; // まるもうけ袋 +30%
const FOX = { base: 250, growth: 3.95 }; // 影狐: 40% of best lap / best time
const ALTAR = { base: 1000000, growth: 7, effect: 1.02 }; // 星屑の祭壇 +2%
const priceOf = (b: { base: number; growth: number }, lv: number) =>
  Math.ceil(b.base * Math.pow(b.growth, lv));

const UNITS = ["", "万", "億", "兆", "京", "垓", "𥝱", "穣", "溝", "澗", "正", "載", "極"];
export function fmt(n: number): string {
  if (!isFinite(n)) return "∞";
  if (n < 10000) return Math.floor(n).toLocaleString("ja-JP");
  let u = 0;
  let v = n;
  while (v >= 10000 && u < UNITS.length - 1) { v /= 10000; u++; }
  const s = v >= 1000 ? v.toFixed(0) : v >= 100 ? v.toFixed(1) : v.toFixed(2);
  return `${s.replace(/\.?0+$/, "")}${UNITS[u]}`;
}

// ---------- save ----------
interface Save {
  v2: true;
  coins: number;
  totalEarned: number;
  floor: number; // current 1..8
  highest: number; // highest unlocked
  cleared: boolean[];
  best: (number | null)[];
  drop: number; bag: number; fox: number; altar: number;
  rebirths: number; shards: number; // cumulative shards (bonus + perks)
  crown: boolean;
  techOff: boolean[]; // per technique [double,dash,triple,glide,wall]
  glideAuto: boolean;
  quality: "auto" | "pretty" | "light" | "perf";
  sound: boolean;
  guide: number; // tutorial step done
  // legacy fields the server reads (offline fox settlement, slot list)
  ghostRate: number; savedAt: number;
}
const freshSave = (): Save => ({
  v2: true, coins: 0, totalEarned: 0, floor: 1, highest: 1,
  cleared: Array(FLOORS).fill(false), best: Array(FLOORS).fill(null),
  drop: 0, bag: 0, fox: 0, altar: 0, rebirths: 0, shards: 0, crown: false,
  techOff: [false, false, false, false, false], glideAuto: true,
  quality: "auto", sound: true, guide: 0, ghostRate: 0, savedAt: Date.now(),
});
// Old-format saves convert: progress carries over, the purse is
// capped near the next gate so the old inflation can't skip the game.
function convertSave(raw: string | null): Save {
  if (!raw) return freshSave();
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (o.v2) return { ...freshSave(), ...(o as unknown as Save) };
    const s = freshSave();
    const clearedCount = Array.isArray(o.cleared) ? o.cleared.length : 0;
    s.highest = Math.min(FLOORS, Math.max(1, clearedCount + 1));
    s.floor = s.highest;
    s.cleared = s.cleared.map((_, i) => i < clearedCount);
    s.rebirths = typeof o.rebirths === "number" ? o.rebirths : 0;
    s.shards = s.rebirths * 10;
    s.crown = !!o.crown;
    const gate = GATES[s.highest - 1];
    const oldCoins = typeof o.coins === "number" ? o.coins : 0;
    s.coins = Math.min(oldCoins, gate ? gate.price * 3 : 1e12);
    s.guide = 9;
    return s;
  } catch { return freshSave(); }
}
const techCount = (s: Save) => Math.min(5, s.highest - 1); // techniques owned
const hasTech = (s: Save, i: number) => techCount(s) > i && !s.techOff[i];
const multOf = (s: Save) =>
  Math.pow(DROP.effect, s.drop) * Math.pow(BAG.effect, s.bag) *
  Math.pow(ALTAR.effect, s.altar) * (1 + 0.2 * s.shards);
const lapReward = (s: Save, floor: number, time: number | null) => {
  const speed = time ? Math.min(0.75, Math.max(0, PAR[floor - 1]! / time - 1)) : 0;
  return BASE[floor - 1]! * multOf(s) * (1 + speed);
};
const foxRate = (s: Save) => {
  if (s.fox === 0) return 0;
  const best = s.best[s.floor - 1] ?? PAR[s.floor - 1]! * 1.6;
  return (s.fox * 0.4 * lapReward(s, s.floor, best)) / best;
};
const shardsOnRebirth = (s: Save) =>
  Math.floor(Math.pow(s.highest - 1, 1.5) + Math.log10(s.totalEarned + 1));

// ---------- courses ----------
// World: workshop x<780 (flat), start gate 800, course to goal ~3500.
// Ground top GY. Platform y is its top surface.
const GY = 520;
interface Plat {
  x: number; y: number; w: number; h: number;
  kind: "solid" | "drop" | "spike" | "spring" | "wall";
  move?: { dx: number; dy: number; period: number; phase: number };
}
const P = (x: number, y: number, w: number, kind: Plat["kind"] = "solid", h = 26): Plat =>
  ({ x, y, w, h, kind });
const GOAL_X = 3520;
function course(floor: number): Plat[] {
  const g: Plat[] = [P(-200, GY, 980)]; // workshop floor to x=780
  const add = (...ps: Plat[]) => g.push(...ps);
  if (floor === 1) {
    add(P(920, GY - 90, 170), P(1180, GY - 170, 170), P(1440, GY - 90, 170),
      P(1700, GY, 260), P(1780, GY - 26, 110, "spike", 26),
      P(2050, GY - 110, 160), P(2300, GY - 200, 160), P(2550, GY - 110, 160),
      P(2800, GY, 200), P(2860, GY - 26, 90, "spike", 26),
      P(3090, GY - 130, 170), P(3340, GY, 420));
  } else if (floor === 2) {
    // 240px ledge: single jump (160) cannot, double (290) can
    add(P(920, GY - 80, 160), P(1170, GY - 160, 160), P(1420, GY - 400, 200),
      P(1720, GY - 300, 160), P(1980, GY - 190, 160), P(2230, GY - 300, 160),
      P(2480, GY - 420, 200), P(2780, GY - 300, 160), P(3030, GY - 170, 160),
      P(3280, GY, 480));
  } else if (floor === 3) {
    // long spike beds: double jump alone (~430px) falls short, air dash crosses
    add(P(920, GY - 90, 170), P(1180, GY - 180, 170),
      P(1440, GY, 620), P(1460, GY - 26, 460, "spike", 26),
      P(2150, GY - 120, 160), P(2400, GY - 240, 160), P(2650, GY - 360, 160),
      P(2900, GY, 560), P(2920, GY - 26, 400, "spike", 26), P(3340, GY, 420));
    // fix overlap: last ground segment starts after spikes end
    g[g.length - 1] = P(3520 - 180, GY, 420);
  } else if (floor === 4) {
    // 370px ledges: triple jump territory
    add(P(920, GY - 120, 160), P(1170, GY - 490, 200), P(1470, GY - 360, 160),
      P(1720, GY - 490, 160), P(1980, GY - 120, 160), P(2230, GY - 490, 200),
      P(2530, GY - 340, 160), P(2780, GY - 200, 160), P(3030, GY - 90, 160),
      P(3280, GY, 480));
  } else if (floor === 5) {
    // glide chasms: 760px with a drop, dive then climb back
    add(P(920, GY - 140, 180), P(1190, GY - 260, 180),
      P(2130, GY - 180, 200), P(2420, GY - 300, 180),
      P(3100, GY - 220, 180), P(3340, GY, 420));
  } else if (floor === 6) {
    // wall shaft: climb between two walls, then drop-run
    add(P(920, GY - 100, 170), P(1180, GY - 200, 170),
      P(1450, GY, 420),
      P(1560, GY - 560, 34, "wall", 380), P(1780, GY - 560, 34, "wall", 560),
      P(1450, GY - 560, 110), P(1814, GY - 560, 56),
      P(1960, GY - 450, 160), P(2210, GY - 330, 160), P(2460, GY - 210, 160),
      P(2710, GY - 330, 160), P(2960, GY - 180, 160), P(3210, GY, 550));
  } else if (floor === 7) {
    add(P(920, GY - 160, 160), P(1170, GY - 480, 180),
      P(1440, GY, 600), P(1460, GY - 26, 560, "spike", 26),
      P(2130, GY - 200, 170), P(2390, GY - 420, 170),
      P(3150, GY - 260, 170), P(3340, GY, 420));
  } else {
    const mv = (x: number, y: number, w: number, dx: number, dy: number, ph: number): Plat =>
      ({ x, y, w, h: 24, kind: "solid", move: { dx, dy, period: 2.6, phase: ph } });
    add(P(920, GY - 140, 150), mv(1160, GY - 300, 140, 0, 90, 0),
      P(1420, GY - 520, 180), P(1690, GY, 560), P(1710, GY - 26, 520, "spike", 26),
      P(2340, GY - 220, 160), mv(2590, GY - 400, 140, 110, 0, 1.3),
      P(2920, GY - 260, 160), P(3170, GY - 130, 150), P(3340, GY, 420));
  }
  return g;
}
const FLOOR_HUES = [205, 262, 168, 322, 196, 24, 282, 46];
const courseCache = new Map<number, Plat[]>();
function courseCached(floor: number): Plat[] {
  let c = courseCache.get(floor);
  if (!c) { c = course(floor); courseCache.set(floor, c); }
  return c;
}

// ---------- sound (synth, no assets) ----------
let AC: AudioContext | null = null;
function beep(freq: number, dur = 0.09, type: OscillatorType = "sine", vol = 0.12, slide = 0) {
  try {
    AC ??= new AudioContext();
    if (AC.state === "suspended") void AC.resume();
    const o = AC.createOscillator(); const g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), AC.currentTime + dur);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch { /* no audio */ }
}
const SFX = {
  jump: () => beep(420, 0.12, "sine", 0.08, 320),
  djump: () => beep(560, 0.12, "sine", 0.09, 420),
  dash: () => beep(900, 0.16, "sawtooth", 0.05, -600),
  coin: () => { beep(1180, 0.09, "square", 0.06); setTimeout(() => beep(1560, 0.14, "square", 0.06), 70); },
  buy: () => { beep(660, 0.09, "triangle", 0.12); setTimeout(() => beep(990, 0.16, "triangle", 0.12), 80); },
  deny: () => beep(180, 0.16, "square", 0.07, -60),
  hurt: () => beep(240, 0.18, "sawtooth", 0.08, -140),
  goal: () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.22, "triangle", 0.13), i * 90)),
  gate: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.3, "triangle", 0.13), i * 110)),
};

// ---------- blocks (head-butt upgrades in the workshop) ----------
interface BlockDef {
  id: "drop" | "bag" | "fox" | "gate" | "altar" | "rebirth";
  label: string; icon: string; color: string;
  sub: (s: Save) => string;
  price: (s: Save) => number | null;
}
const BLOCKS: BlockDef[] = [
  { id: "drop", label: "星の雫", icon: "雫", color: "#42a5f5",
    sub: (s) => `Lv${s.drop} +12%`,
    price: (s) => priceOf(DROP, s.drop) },
  { id: "bag", label: "まるもうけ袋", icon: "袋", color: "#f9a825",
    sub: (s) => `Lv${s.bag} +30%`,
    price: (s) => priceOf(BAG, s.bag) },
  { id: "fox", label: "影狐", icon: "影", color: "#7e57c2",
    sub: (s) => `${s.fox}匹 自動周回`,
    price: (s) => priceOf(FOX, s.fox) },
  { id: "gate", label: "技", icon: "技", color: "#e53935",
    sub: (s) => GATES[s.highest - 1]?.name ?? "頂上到達",
    price: (s) => GATES[s.highest - 1]?.price ?? null },
  { id: "altar", label: "星屑の祭壇", icon: "壇", color: "#26a69a",
    sub: (s) => `Lv${s.altar} +2%`,
    price: (s) => priceOf(ALTAR, s.altar) },
  { id: "rebirth", label: "転生", icon: "転", color: "#5e35b1",
    sub: (s) => `欠片${s.shards} +${s.shards * 20}%`,
    price: () => null },
];
const visibleBlocks = (s: Save) =>
  BLOCKS.filter((b) => b.id !== "altar" || s.highest >= 3);

// ---------- engine ----------
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; coin?: boolean }
interface FloatText { x: number; y: number; text: string; life: number; color: string; size: number }
interface GameState {
  x: number; y: number; vx: number; vy: number; face: 1 | -1;
  grounded: boolean; coyote: number; jumpsUsed: number; dashLeft: number;
  dashCd: number; gliding: boolean; glideSpeed: number; wallDir: number;
  runTime: number | null; checkpoint: { x: number; y: number };
  camX: number; camY: number; squash: number; hurtCd: number;
  blockBump: Record<string, number>; celebrate: number;
}
const PW = 34, PH = 44;
const newGameState = (): GameState => ({
  x: 300, y: GY - PH, vx: 0, vy: 0, face: 1, grounded: true, coyote: 0,
  jumpsUsed: 0, dashLeft: 0, dashCd: 0, gliding: false, glideSpeed: 0,
  wallDir: 0, runTime: null, checkpoint: { x: 300, y: GY - PH },
  camX: 0, camY: 0, squash: 0, hurtCd: 0, blockBump: {}, celebrate: 0,
});
interface Input { left: boolean; right: boolean; up: boolean; down: boolean; dash: boolean;
  upPressed: boolean; dashPressed: boolean }
const newInput = (): Input => ({ left: false, right: false, up: false, down: false, dash: false, upPressed: false, dashPressed: false });

// ---------- component ----------
interface SlotInfo { slot: number; exists: boolean; coins: number; rebirths: number; cleared: number; crown: boolean }
const TECH_NAMES = ["二段ジャンプ", "ダッシュ", "三段ジャンプ", "滑空", "壁キック"];

export function App() {
  const [screen, setScreen] = useState<"title" | "game">("title");
  const [slots, setSlots] = useState<SlotInfo[]>([]);
  const [slot, setSlot] = useState(1);
  const [panel, setPanel] = useState<null | "menu" | "rebirth">(null);
  const [bulk, setBulk] = useState<1 | 10 | 0>(1); // 0 = MAX
  const [banner, setBanner] = useState<{ title: string; sub: string } | null>(null);
  const [toast, setToast] = useState("");
  const [hud, setHud] = useState({ coins: 0, floor: 1, time: null as number | null, best: null as number | null, rate: 0, guide: 0, gateName: "", gatePrice: 0, highest: 1 });
  const [cheat, setCheat] = useState("");
  const [menuTick, setMenuTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const saveRef = useRef<Save>(freshSave());
  const gameRef = useRef<GameState>(newGameState());
  const inputRef = useRef<Input>(newInput());
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatText[]>([]);
  const secretRef = useRef<string>("");
  const dirtyRef = useRef(false);
  const panelRef = useRef(panel);
  panelRef.current = panel;
  const bulkRef = useRef(bulk);
  bulkRef.current = bulk;
  const fpsRef = useRef({ acc: 0, n: 0, bad: 0, downgraded: false });
  const bgLayerRef = useRef<{ key: string; canvas: HTMLCanvasElement | null; iw: number; ih: number }>({ key: "", canvas: null, iw: 0, ih: 0 });
  const rateCacheRef = useRef({ at: 0, rate: 0 });

  if (!secretRef.current) {
    try {
      const blob = JSON.parse(localStorage.getItem("cg-account-v1") ?? "null") as { secret?: string } | null;
      secretRef.current = blob?.secret ?? localStorage.getItem("cg-player-secret") ?? "";
      if (secretRef.current.length < 16) {
        secretRef.current = Array.from(crypto.getRandomValues(new Uint8Array(24)))
          .map((b) => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem("cg-player-secret", secretRef.current);
      }
    } catch { secretRef.current = "local-only-secret-0001"; }
  }

  const showBanner = (title: string, sub: string) => {
    setBanner({ title, sub });
    setTimeout(() => setBanner(null), 2600);
  };
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(""), 3200); };

  useEffect(() => {
    api.listSaves({ ownerSecret: secretRef.current })
      .then((r) => setSlots(r.slots)).catch(() => setSlots([]));
  }, [screen]);

  const persist = async () => {
    const s = saveRef.current;
    s.ghostRate = foxRate(s);
    s.savedAt = Date.now();
    try { localStorage.setItem(`cg-v2-slot${slot}`, JSON.stringify(s)); } catch { /* ignore */ }
    try { await api.saveSave({ data: JSON.stringify(s), slot, ownerSecret: secretRef.current }); }
    catch { /* local backup holds */ }
    dirtyRef.current = false;
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;

  const startGame = async (n: number) => {
    setSlot(n);
    let raw: string | null = null;
    let offline = 0;
    try {
      const r = await api.loadSave({ slot: n, ownerSecret: secretRef.current });
      raw = r.data; offline = r.offlineAmount;
    } catch { /* offline: local backup */ }
    if (!raw) { try { raw = localStorage.getItem(`cg-v2-slot${n}`); } catch { raw = null; } }
    saveRef.current = convertSave(raw);
    gameRef.current = newGameState();
    particlesRef.current = []; floatsRef.current = [];
    setPanel(null);
    setScreen("game");
    if (offline > 0) setTimeout(() => showToast(`影狐が留守中に ${fmt(offline)} 枚稼いだ（75%）`), 600);
  };

  // ----- buying -----
  const buyBlock = (id: BlockDef["id"]) => {
    const s = saveRef.current;
    const g = gameRef.current;
    if (id === "rebirth") { setPanel("rebirth"); return; }
    if (id === "gate") {
      const gate = GATES[s.highest - 1];
      if (!gate) { showToast("頂上に到達している"); return; }
      if (!s.cleared[s.highest - 1] && s.highest > 1) { /* gate buyable anytime */ }
      if (s.coins < gate.price) { if (s.sound) SFX.deny(); showToast(`${gate.name}まであと ${fmt(gate.price - s.coins)} 枚`); return; }
      s.coins -= gate.price;
      s.highest += 1;
      s.floor = s.highest;
      g.x = 300; g.y = GY - PH; g.vx = 0; g.vy = 0; g.runTime = null;
      g.checkpoint = { x: 300, y: GY - PH }; g.camX = 0;
      if (s.sound) SFX.gate();
      showBanner(`${s.floor}F ${FLOOR_NAMES[s.floor - 1]}`, `${gate.name}を覚えた！ ${gate.desc}`);
      if (s.guide < 3) s.guide = 3;
      dirtyRef.current = true;
      void persistRef.current();
      return;
    }
    const def = id === "drop" ? DROP : id === "bag" ? BAG : id === "fox" ? FOX : ALTAR;
    const key = id as "drop" | "bag" | "fox" | "altar";
    const want = bulkRef.current === 0 ? 10000 : bulkRef.current;
    let bought = 0; let spent = 0;
    while (bought < want) {
      const p = priceOf(def, s[key] + bought);
      if (s.coins - spent < p) break;
      spent += p; bought++;
    }
    if (bought === 0) {
      if (s.sound) SFX.deny();
      showToast(`あと ${fmt(priceOf(def, s[key]) - s.coins)} 枚`);
      return;
    }
    s.coins -= spent; s[key] += bought;
    if (s.sound) SFX.buy();
    const label = BLOCKS.find((b) => b.id === id)!.label;
    floatsRef.current.push({ x: g.x + PW / 2, y: g.y - 30, text: `${label} +${bought}`, life: 1.2, color: "#fff176", size: 26 });
    burst(g.x + PW / 2, g.y, 14, "#ffd54f");
    if (s.guide === 1) s.guide = 2;
    if (id === "fox" && s.guide === 2) s.guide = 3;
    dirtyRef.current = true;
  };
  const buyRef = useRef(buyBlock);
  buyRef.current = buyBlock;

  const burst = (x: number, y: number, n: number, color: string, coin = false) => {
    if (saveRef.current.quality === "perf") return;
    if (particlesRef.current.length > 240) particlesRef.current.splice(0, particlesRef.current.length - 240);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 320;
      particlesRef.current.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
        life: 0.7 + Math.random() * 0.6, max: 1.3, color, size: coin ? 7 : 4, coin });
    }
  };

  const doRebirth = () => {
    const s = saveRef.current;
    const gain = shardsOnRebirth(s);
    if (gain <= 0) { showToast("まだ欠片が集まらない（階を登る・稼ぐ）"); return; }
    const keep = { quality: s.quality, sound: s.sound, techOff: s.techOff, glideAuto: s.glideAuto, altar: s.altar };
    const shards = s.shards + gain;
    const ns = freshSave();
    Object.assign(ns, keep);
    ns.shards = shards; ns.rebirths = s.rebirths + 1; ns.guide = 9;
    if (shards >= 5) { ns.highest = 2; ns.floor = 2; } // 二段保持
    if (shards >= 50) { ns.highest = Math.max(ns.highest, 3); ns.floor = ns.highest; } // ダッシュ保持
    if (shards >= 15) ns.fox = 3;
    if (shards >= 30) ns.coins = 1000000;
    saveRef.current = ns;
    gameRef.current = newGameState();
    setPanel(null);
    showBanner("転生", `星の欠片 +${gain}（合計${shards}・コイン+${shards * 20}%）`);
    if (ns.sound) SFX.gate();
    dirtyRef.current = true;
    void persistRef.current();
  };

  // ----- keyboard -----
  useEffect(() => {
    if (screen !== "game") return;
    const down = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") inp.left = true;
      if (k === "arrowright" || k === "d") inp.right = true;
      if (k === "arrowdown" || k === "s") inp.down = true;
      if ((k === "arrowup" || k === "w" || k === " ") && !inp.up) { inp.up = true; inp.upPressed = true; }
      if ((k === "shift" || k === "x" || k === "k") && !inp.dash) { inp.dash = true; inp.dashPressed = true; }
      if (k === "escape" || k === "p") setPanel((p) => (p ? null : "menu"));
      if (k === "r" && panelRef.current === null) {
        const g = gameRef.current;
        g.x = 300; g.y = GY - PH; g.vx = 0; g.vy = 0; g.runTime = null;
      }
    };
    const up = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") inp.left = false;
      if (k === "arrowright" || k === "d") inp.right = false;
      if (k === "arrowdown" || k === "s") inp.down = false;
      if (k === "arrowup" || k === "w" || k === " ") inp.up = false;
      if (k === "shift" || k === "x" || k === "k") inp.dash = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [screen]);

  // ----- main loop -----
  useEffect(() => {
    if (screen !== "game") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let saveAt = performance.now();

    const platAt = (p: Plat, t: number) => p.move
      ? { x: p.x + Math.sin(t / p.move.period * Math.PI * 2 + p.move.phase) * p.move.dx,
          y: p.y + Math.sin(t / p.move.period * Math.PI * 2 + p.move.phase) * p.move.dy }
      : { x: p.x, y: p.y };

    const step = (dt: number, tNow: number) => {
      const s = saveRef.current;
      const g = gameRef.current;
      const inp = inputRef.current;
      const plats = courseCached(s.floor);
      const maxJumps = 1 + (hasTech(s, 0) ? 1 : 0) + (hasTech(s, 2) ? 1 : 0);

      // fox income, real-time (rate cached, refreshed 4x/sec)
      if (tNow - rateCacheRef.current.at > 0.25) {
        rateCacheRef.current = { at: tNow, rate: foxRate(s) };
      }
      const rate = rateCacheRef.current.rate;
      if (rate > 0) { s.coins += rate * dt; s.totalEarned += rate * dt; dirtyRef.current = true; }

      if (panelRef.current) { inp.upPressed = false; inp.dashPressed = false; return; }

      // horizontal
      const accel = g.grounded ? 2600 : 1800;
      if (inp.left) { g.vx -= accel * dt; g.face = -1; }
      if (inp.right) { g.vx += accel * dt; g.face = 1; }
      if (!inp.left && !inp.right) {
        const fr = g.grounded ? 2400 : 300;
        g.vx -= Math.sign(g.vx) * Math.min(Math.abs(g.vx), fr * dt);
      }
      const maxRun = g.gliding ? 430 : 345;
      if (g.dashLeft <= 0) g.vx = Math.max(-maxRun, Math.min(maxRun, g.vx));

      // dash
      g.dashCd -= dt;
      if (inp.dashPressed && hasTech(s, 1) && g.dashCd <= 0 && (g.grounded || !g.gliding || true)) {
        if (g.grounded || g.dashLeft <= 0) {
          g.dashLeft = 0.17; g.dashCd = g.gliding ? 0.8 : 0.45;
          g.vx = g.face * 700; g.vy = Math.min(g.vy, 0);
          if (s.sound) SFX.dash();
          burst(g.x + PW / 2, g.y + PH / 2, 8, "#80deea");
        }
      }
      if (g.dashLeft > 0) { g.dashLeft -= dt; g.vy = 0; }

      // jumping: hold ↑ repeats on landing; glide only after every jump is spent
      g.coyote -= dt;
      const wantJump = inp.upPressed || (inp.up && g.grounded);
      if (wantJump) {
        if (g.grounded || g.coyote > 0) {
          g.vy = -800; g.grounded = false; g.coyote = 0; g.jumpsUsed = 1; g.gliding = false;
          g.squash = -0.25;
          if (s.sound) SFX.jump();
        } else if (g.wallDir !== 0 && hasTech(s, 4)) {
          g.vy = -770; g.vx = -g.wallDir * 390; g.face = (g.wallDir > 0 ? -1 : 1) as 1 | -1;
          g.jumpsUsed = Math.max(g.jumpsUsed, 1);
          if (s.sound) SFX.djump();
          burst(g.x + PW / 2, g.y + PH, 6, "#ffcc80");
        } else if (inp.upPressed && g.jumpsUsed < maxJumps) {
          g.jumpsUsed++;
          g.vy = g.jumpsUsed === 2 ? -730 : -690;
          g.gliding = false;
          if (s.sound) SFX.djump();
          burst(g.x + PW / 2, g.y + PH, 8, "#fff59d");
        }
      }
      // glide
      const canGlide = hasTech(s, 3) && !g.grounded && g.jumpsUsed >= maxJumps && g.vy > -60;
      if (canGlide && ((s.glideAuto && inp.up) || inp.upPressed)) {
        if (!g.gliding) { g.gliding = true; g.glideSpeed = Math.max(300, Math.abs(g.vx)); }
      }
      if (g.gliding) {
        if (g.grounded || !inp.up && !s.glideAuto) g.gliding = false;
        else {
          if (inp.down) { g.glideSpeed = Math.min(760, g.glideSpeed + 900 * dt); g.vy = Math.min(540, g.vy + 1500 * dt); }
          else if (inp.up) {
            // dive momentum converts to climb, roughly returning dived altitude
            const climb = Math.max(0, (g.glideSpeed - 300)) * 0.85;
            g.vy = Math.max(-climb - 40, g.vy - 1900 * dt);
            g.glideSpeed = Math.max(280, g.glideSpeed - 420 * dt);
            if (g.glideSpeed <= 285) g.vy = Math.min(g.vy + 900 * dt, 60);
          } else {
            g.vy = Math.min(75, g.vy + 700 * dt);
            g.glideSpeed = Math.max(320, g.glideSpeed - 160 * dt);
          }
          g.vx = g.face * Math.max(Math.abs(g.vx), g.glideSpeed * 0.82);
          if (Math.random() < 0.35) burst(g.x + PW / 2 - g.face * 16, g.y + 16, 1, "#b3e5fc");
        }
      }
      // gravity (variable jump height)
      if (g.dashLeft <= 0 && !g.gliding) {
        const grav = g.vy < 0 && !inp.up ? 3100 : 2000;
        g.vy = Math.min(980, g.vy + grav * dt);
      }
      // wall slide
      if (!g.grounded && g.wallDir !== 0 && hasTech(s, 4) &&
          ((g.wallDir > 0 && inp.right) || (g.wallDir < 0 && inp.left))) {
        g.vy = Math.min(g.vy, 150);
      }

      // integrate + collide (axis separated)
      const prevBottom = g.y + PH;
      const prevTop = g.y;
      g.x += g.vx * dt;
      g.x = Math.max(16, Math.min(3740, g.x));
      g.wallDir = 0;
      for (const p of plats) {
        if (p.kind === "spike") continue;
        const { x: px, y: py } = platAt(p, tNow);
        if (g.x + PW > px && g.x < px + p.w && g.y + PH > py + 6 && g.y < py + p.h - 4) {
          if (g.vx > 0) { g.x = px - PW; g.wallDir = 1; }
          else if (g.vx < 0) { g.x = px + p.w; g.wallDir = -1; }
          if (g.dashLeft <= 0) g.vx = 0;
        }
      }
      g.y += g.vy * dt;
      const wasGrounded = g.grounded;
      g.grounded = false;
      for (const p of plats) {
        const { x: px, y: py } = platAt(p, tNow);
        if (!(g.x + PW > px + 2 && g.x < px + p.w - 2)) continue;
        if (p.kind === "spike") {
          if (g.y + PH > py + 10 && g.y < py + p.h && g.hurtCd <= 0) {
            g.hurtCd = 1;
            if (s.sound) SFX.hurt();
            burst(g.x + PW / 2, g.y + PH / 2, 12, "#ef5350");
            g.x = g.checkpoint.x; g.y = g.checkpoint.y; g.vx = 0; g.vy = 0; g.gliding = false;
          }
          continue;
        }
        if (g.vy >= 0 && prevBottom <= py + 14 && g.y + PH >= py) {
          if (p.kind === "spring") { g.vy = -1150; g.jumpsUsed = 1; if (s.sound) SFX.djump(); }
          else {
            g.y = py - PH; g.vy = 0; g.grounded = true;
            if (p.move) { // carry
              const a = platAt(p, tNow), b = platAt(p, tNow - dt);
              g.x += a.x - b.x; g.y += a.y - b.y;
            }
          }
        } else if (g.vy < 0 && prevTop >= py + p.h - 14 && g.y < py + p.h) {
          g.y = py + p.h; g.vy = 0;
        }
      }
      // blocks: head-butt from below
      const blocks = visibleBlocks(s);
      blocks.forEach((b, i) => {
        const bx = blockX(i, blocks.length);
        const by = GY - 172;
        if (g.vy < 0 && g.x + PW > bx && g.x < bx + 58 &&
            prevTop >= by + 58 - 16 && g.y < by + 58) {
          g.y = by + 58; g.vy = 60;
          g.blockBump[b.id] = 1;
          buyRef.current(b.id);
        }
      });
      if (g.grounded) {
        if (!wasGrounded) g.squash = 0.3;
        g.jumpsUsed = 0; g.gliding = false; g.coyote = 0.09;
        if (g.x > 820 && g.x > g.checkpoint.x + 520) g.checkpoint = { x: g.x, y: g.y };
      }
      g.squash *= Math.pow(0.0001, dt); // fast decay
      g.hurtCd -= dt;
      for (const k of Object.keys(g.blockBump)) g.blockBump[k] = Math.max(0, (g.blockBump[k] ?? 0) - dt * 4);
      g.celebrate = Math.max(0, g.celebrate - dt);

      // fall out
      if (g.y > GY + 340) {
        g.x = g.checkpoint.x; g.y = g.checkpoint.y; g.vx = 0; g.vy = 0; g.gliding = false;
        if (s.sound) SFX.hurt();
      }
      // timer / goal
      if (g.runTime === null && g.x >= 800 && g.x < GOAL_X) {
        g.runTime = 0; g.checkpoint = { x: 820, y: GY - PH };
      }
      if (g.runTime !== null) {
        g.runTime += dt;
        if (g.x < 700) g.runTime = null;
        else if (g.x >= GOAL_X) {
          const time = g.runTime;
          g.runTime = null;
          const reward = Math.floor(lapReward(s, s.floor, time));
          s.coins += reward; s.totalEarned += reward;
          const prevBest = s.best[s.floor - 1] ?? null;
          const isBest = prevBest === null || time < prevBest;
          if (isBest) s.best[s.floor - 1] = time;
          const firstClear = !s.cleared[s.floor - 1];
          s.cleared[s.floor - 1] = true;
          if (s.floor === FLOORS) s.crown = true;
          if (s.guide === 0) s.guide = 1;
          g.celebrate = 1.4;
          if (s.sound) SFX.goal();
          burst(g.x + PW / 2, g.y, 46, "#ffd54f", true);
          floatsRef.current.push({ x: g.x, y: g.y - 70,
            text: `+${fmt(reward)}`, life: 1.8, color: "#ffd54f", size: 54 });
          floatsRef.current.push({ x: g.x, y: g.y - 24,
            text: `${time.toFixed(2)}秒${isBest ? " 自己ベスト！" : ""}`, life: 1.8, color: "#ffffff", size: 24 });
          if (firstClear && s.floor < FLOORS) {
            const gate = GATES[s.floor - 1]!;
            showBanner(`${s.floor}F クリア！`, `次の技「${gate.name}」${fmt(gate.price)}枚 — 工房の赤いブロック`);
          } else if (firstClear && s.floor === FLOORS) {
            showBanner("頂上到達！", "王冠を手に入れた。転生でさらに効率化できる");
          }
          dirtyRef.current = true;
          void persistRef.current();
          setTimeout(() => {
            const gg = gameRef.current;
            gg.x = 300; gg.y = GY - PH; gg.vx = 0; gg.vy = 0;
            gg.checkpoint = { x: 300, y: GY - PH };
          }, 1300);
        }
      }
      // camera
      const vw = canvas.clientWidth;
      const targetX = Math.max(0, Math.min(3760 - vw, g.x - vw * 0.38));
      g.camX += (targetX - g.camX) * Math.min(1, dt * 7);
      const targetY = Math.max(-260, Math.min(60, g.y - GY + 40));
      g.camY += (targetY - g.camY) * Math.min(1, dt * 5);

      inp.upPressed = false; inp.dashPressed = false;
    };

    const drawFox = (x: number, y: number, face: number, run: number, alpha: number, ghost: boolean, gliding: boolean, squash: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x + PW / 2, y + PH);
      ctx.scale(face * (1 + squash * 0.4), 1 - squash * 0.5);
      const body = ghost ? "#9575cd" : "#fb8c00";
      const belly = ghost ? "#d1c4e9" : "#fff3e0";
      const dark = ghost ? "#5e35b1" : "#4e2600";
      // tail
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(-20, -18 + Math.sin(run * 2) * 2, 15, 8, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath(); ctx.ellipse(-30, -24 + Math.sin(run * 2) * 2, 7, 5, -0.6, 0, Math.PI * 2); ctx.fill();
      // legs
      ctx.strokeStyle = dark; ctx.lineWidth = 5; ctx.lineCap = "round";
      for (const [lx, ph] of [[-9, 0], [9, Math.PI]] as const) {
        const sw = gliding ? 4 : Math.sin(run + ph) * 9;
        ctx.beginPath(); ctx.moveTo(lx, -12); ctx.lineTo(lx + sw, 0); ctx.stroke();
      }
      // body
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, -22, 19, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath(); ctx.ellipse(4, -17, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
      // head + ears
      ctx.fillStyle = body;
      for (const ex of [-4, 8]) {
        ctx.beginPath();
        ctx.moveTo(ex - 5, -44); ctx.lineTo(ex + 1, -60); ctx.lineTo(ex + 7, -44);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(6, -38, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath(); ctx.ellipse(13, -33, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(19, -35, 2.6, 0, Math.PI * 2); ctx.fill(); // nose
      ctx.beginPath(); ctx.arc(9, -40, 2.4, 0, Math.PI * 2); ctx.fill(); // eye
      if (!ghost) {
        ctx.fillStyle = "rgba(244,143,177,0.75)";
        ctx.beginPath(); ctx.ellipse(3, -33, 4.4, 3, 0, 0, Math.PI * 2); ctx.fill(); // cheek
        // blue scarf, streaming behind
        ctx.fillStyle = "#1e88e5";
        const fl = Math.sin(run * 1.4) * 3;
        ctx.beginPath();
        ctx.moveTo(-2, -30);
        ctx.quadraticCurveTo(-20, -34 + fl, -34, -24 + fl * 1.6);
        ctx.quadraticCurveTo(-18, -20, -2, -22);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(2, -27, 9, 5.4, 0.25, 0, Math.PI * 2); ctx.fill();
      }
      if (gliding) { // scarf wing
        ctx.fillStyle = ghost ? "#b39ddb" : "#29b6f6";
        ctx.beginPath();
        ctx.moveTo(-6, -34); ctx.quadraticCurveTo(-34, -44, -44, -26);
        ctx.quadraticCurveTo(-24, -24, -6, -26); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };

    const draw = (tNow: number) => {
      const s = saveRef.current;
      const g = gameRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, s.quality === "pretty" ? 1.5 : s.quality === "auto" ? 1.25 : 1);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const perf = s.quality === "perf";
      const pretty = s.quality === "pretty" || (s.quality === "auto" && !fpsRef.current.downgraded);
      const hue = FLOOR_HUES[s.floor - 1]!;
      // sky
      if (perf) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); }
      else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, `hsl(${hue} 65% ${s.floor === 8 ? 72 : 62}%)`);
        grad.addColorStop(1, `hsl(${(hue + 40) % 360} 80% 84%)`);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        if (pretty) {
          const img = bgImage(s.floor >= 5 ? bgNightUrl : bgDayUrl);
          if (img.complete && img.naturalWidth > 0) {
            // prerender the painting at half resolution once per
            // floor/size; each frame is then two cheap blits
            const key = `${s.floor >= 5 ? "n" : "d"}-${Math.round(W / 64)}x${Math.round(H / 64)}`;
            if (bgLayerRef.current.key !== key) {
              const iw0 = Math.max(W, H * 16 / 9) * 1.25;
              const c = document.createElement("canvas");
              c.width = Math.ceil(iw0 / 2); c.height = Math.ceil(iw0 * 9 / 16 / 2);
              c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
              bgLayerRef.current = { key, canvas: c, iw: iw0, ih: iw0 * 9 / 16 };
            }
            const layer = bgLayerRef.current;
            const iw = layer.iw, ih = layer.ih;
            const ox = -((g.camX * 0.12) % iw);
            const oy = (H - ih) / 2 - g.camY * 0.3;
            ctx.drawImage(layer.canvas!, ox, oy, iw, ih);
            ctx.drawImage(layer.canvas!, ox + iw, oy, iw, ih);
            // per-floor tint + veil so platforms and text stay readable
            ctx.fillStyle = `hsla(${hue} 70% 60% / 0.16)`;
            ctx.fillRect(0, 0, W, H);
            const veil = ctx.createLinearGradient(0, H * 0.45, 0, H);
            veil.addColorStop(0, "rgba(255,255,255,0)");
            veil.addColorStop(1, "rgba(255,255,255,0.34)");
            ctx.fillStyle = veil; ctx.fillRect(0, 0, W, H);
          }
        }
        if (pretty && !bgImage(s.floor >= 5 ? bgNightUrl : bgDayUrl).complete) {
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          for (let i = 0; i < 40; i++) {
            const sx = ((i * 173.3 - g.camX * 0.15) % (W + 40) + W + 40) % (W + 40) - 20;
            const sy = (i * 97.7) % (H * 0.55);
            ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, Math.PI * 2); ctx.fill();
          }
          // distant hills
          ctx.fillStyle = `hsla(${hue} 45% 45% / 0.35)`;
          ctx.beginPath(); ctx.moveTo(0, H);
          for (let x = 0; x <= W; x += 24) {
            const wx = x + g.camX * 0.35;
            ctx.lineTo(x, H * 0.78 - Math.sin(wx * 0.004) * 46 - Math.sin(wx * 0.011) * 18);
          }
          ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        }
      }
      const scale = Math.min(1.15, Math.max(0.72, H / 640));
      ctx.save();
      ctx.translate(0, H - GY * scale - 56);
      ctx.scale(scale, scale);
      ctx.translate(-g.camX, -g.camY);
      const plats = courseCached(s.floor);
      // workshop backdrop sign
      if (!perf) {
        ctx.font = "900 30px 'M PLUS Rounded 1c', sans-serif";
        ctx.textAlign = "left";
        ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 6;
        ctx.strokeText(`${s.floor}F ${FLOOR_NAMES[s.floor - 1]}`, 40, GY - 300);
        ctx.fillStyle = "rgba(38,50,56,0.88)";
        ctx.fillText(`${s.floor}F ${FLOOR_NAMES[s.floor - 1]}`, 40, GY - 300);
        ctx.font = "700 17px 'M PLUS Rounded 1c', sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeText("工房（頭突きで強化）", 40, GY - 268);
        ctx.fillText("工房（頭突きで強化）", 40, GY - 268);
        ctx.strokeText("アスレ →", 830, GY - 268);
        ctx.fillText("アスレ →", 830, GY - 268);
      }
      // platforms
      for (const p of plats) {
        const { x: px, y: py } = platAt(p, tNow);
        if (px + p.w < g.camX - 80 || px > g.camX + W / scale + 80) continue;
        if (p.kind === "spike") {
          ctx.fillStyle = perf ? "#000" : "#546e7a";
          const n = Math.floor(p.w / 22);
          for (let i = 0; i < n; i++) {
            ctx.beginPath();
            ctx.moveTo(px + i * 22, py + p.h);
            ctx.lineTo(px + i * 22 + 11, py);
            ctx.lineTo(px + i * 22 + 22, py + p.h);
            ctx.closePath(); ctx.fill();
          }
          continue;
        }
        ctx.fillStyle = perf ? "#111" : `hsl(${hue} 38% ${p.kind === "wall" ? 34 : 40}%)`;
        ctx.beginPath(); ctx.roundRect(px, py, p.w, Math.max(p.h, 60), 8); ctx.fill();
        ctx.fillStyle = perf ? "#444" : `hsl(${hue} 70% 62%)`;
        ctx.beginPath(); ctx.roundRect(px, py, p.w, 12, 6); ctx.fill();
        if (pretty && p.kind !== "wall") {
          // grass blades, tiny flowers, stone speckle (deterministic per platform)
          const seed = Math.floor(px * 7 + py * 13);
          ctx.strokeStyle = `hsl(${hue} 65% 42%)`; ctx.lineWidth = 2;
          for (let i = 0; i < p.w / 26; i++) {
            const gx = px + 8 + i * 26 + ((seed >> (i % 12)) % 9);
            const sway = Math.sin(tNow * 2 + gx * 0.05) * 2;
            ctx.beginPath(); ctx.moveTo(gx, py + 2);
            ctx.quadraticCurveTo(gx + sway, py - 7, gx + sway * 1.6, py - 11); ctx.stroke();
            if ((seed + i * 31) % 5 === 0) {
              ctx.fillStyle = ["#f8bbd0", "#fff9c4", "#ffffff"][(seed + i) % 3]!;
              ctx.beginPath(); ctx.arc(gx + 5, py - 5, 3, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.fillStyle = "rgba(0,0,0,0.14)";
          for (let i = 0; i < p.w / 44; i++) {
            const sx2 = px + 14 + i * 44 + ((seed >> (i % 10)) % 17);
            ctx.beginPath(); ctx.ellipse(sx2, py + 30 + (i % 3) * 9, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      // start gate + goal arch
      const arch = (x: number, label: string, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(x - 6, GY - 190, 12, 190);
        ctx.fillRect(x + 74, GY - 190, 12, 190);
        ctx.beginPath(); ctx.roundRect(x - 16, GY - 228, 112, 42, 10); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 24px 'M PLUS Rounded 1c', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, x + 40, GY - 198);
      };
      arch(800, "スタート", perf ? "#000" : "#2e7d32");
      arch(GOAL_X, "ゴール", perf ? "#000" : "#c62828");
      // blocks
      const blocks = visibleBlocks(s);
      blocks.forEach((b, i) => {
        const bx = blockX(i, blocks.length);
        const bump = g.blockBump[b.id] ?? 0;
        const by = GY - 172 - Math.sin(bump * Math.PI) * 12;
        const price = b.price(s);
        const afford = price === null || s.coins >= price;
        ctx.save();
        ctx.globalAlpha = afford ? 1 : 0.55;
        ctx.fillStyle = perf ? "#fff" : b.color;
        ctx.strokeStyle = perf ? "#000" : "rgba(0,0,0,0.25)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(bx, by, 58, 58, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = perf ? "#000" : "#fff";
        ctx.font = "900 30px 'M PLUS Rounded 1c', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.icon, bx + 29, by + 40);
        // label bubble
        ctx.font = "800 16px 'M PLUS Rounded 1c', sans-serif";
        const label = b.id === "gate" ? b.sub(s) : b.label;
        const sub = b.id === "gate" ? (price ? `${fmt(price)}枚` : "到達")
          : price === null ? b.sub(s) : `${b.sub(s)}・${fmt(price)}枚`;
        const wdt = Math.max(ctx.measureText(label).width, ctx.measureText(sub).width) + 18;
        ctx.fillStyle = perf ? "#fff" : "rgba(255,255,255,0.94)";
        ctx.beginPath(); ctx.roundRect(bx + 29 - wdt / 2, by - 62, wdt, 52, 10); ctx.fill();
        ctx.fillStyle = "#263238";
        ctx.fillText(label, bx + 29, by - 38);
        ctx.font = "700 14px 'M PLUS Rounded 1c', sans-serif";
        ctx.fillStyle = afford ? "#2e7d32" : "#b71c1c";
        ctx.fillText(sub, bx + 29, by - 18);
        ctx.restore();
      });
      // shadow foxes replaying the course
      if (s.fox > 0) {
        const best = s.best[s.floor - 1] ?? PAR[s.floor - 1]! * 1.6;
        const shown = Math.min(8, s.fox);
        for (let i = 0; i < shown; i++) {
          const prog = ((tNow / best) + i / shown) % 1;
          const fx = 820 + prog * (GOAL_X - 820);
          let fy = GY - PH;
          for (const p of plats) {
            if (p.kind === "spike") continue;
            const { x: px, y: py } = platAt(p, tNow);
            if (fx >= px && fx <= px + p.w && py - PH < fy + 4) fy = Math.min(fy, py - PH);
          }
          drawFox(fx, fy + Math.abs(Math.sin(tNow * 9 + i)) * -8, 1, tNow * 11 + i * 2, 0.4, true, false, 0);
        }
      }
      // player
      const runPhase = Math.abs(g.vx) > 20 && g.grounded ? tNow * 13 : 0;
      drawFox(g.x, g.y, g.face, runPhase, g.hurtCd > 0.6 ? 0.4 : 1, false, g.gliding, g.squash);
      if (s.crown) {
        ctx.fillStyle = "#ffd54f";
        ctx.beginPath();
        const cx = g.x + PW / 2, cy = g.y - 16;
        ctx.moveTo(cx - 12, cy); ctx.lineTo(cx - 12, cy - 12); ctx.lineTo(cx - 4, cy - 5);
        ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 4, cy - 5); ctx.lineTo(cx + 12, cy - 12);
        ctx.lineTo(cx + 12, cy); ctx.closePath(); ctx.fill();
      }
      // particles + floats
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.max);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
        if (pt.coin) { ctx.fillStyle = "#fff8e1"; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * 0.55, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      for (const f of floatsRef.current) {
        ctx.globalAlpha = Math.min(1, f.life);
        ctx.font = `900 ${f.size}px 'M PLUS Rounded 1c', sans-serif`;
        ctx.strokeStyle = "rgba(38,50,56,0.8)"; ctx.lineWidth = 5;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (pretty) {
        const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
        vg.addColorStop(0, "rgba(10,10,40,0)");
        vg.addColorStop(1, "rgba(10,10,40,0.22)");
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      // auto quality: sustained low fps -> light rendering
      const f = fpsRef.current;
      f.acc += dt; f.n++;
      if (f.acc >= 2) {
        if (f.n / f.acc < 45) { f.bad++; if (f.bad >= 1) f.downgraded = true; }
        f.acc = 0; f.n = 0;
      }
      step(dt, now / 1000);
      // particles/floats update
      particlesRef.current = particlesRef.current.filter((p) => (p.life -= dt) > 0);
      for (const p of particlesRef.current) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
      floatsRef.current = floatsRef.current.filter((x) => (x.life -= dt) > 0);
      for (const x of floatsRef.current) x.y -= 46 * dt;
      draw(now / 1000);
      if (now - hudAt > 120) {
        hudAt = now;
        const s = saveRef.current; const g = gameRef.current;
        const gate = GATES[s.highest - 1];
        setHud({ coins: s.coins, floor: s.floor, time: g.runTime,
          best: s.best[s.floor - 1] ?? null, rate: foxRate(s), guide: s.guide,
          gateName: gate?.name ?? "", gatePrice: gate?.price ?? 0, highest: s.highest });
      }
      if (now - saveAt > 6000) {
        saveAt = now;
        if (dirtyRef.current) void persistRef.current();
      }
    };
    raf = requestAnimationFrame(frame);
    const onVis = () => { if (document.hidden && dirtyRef.current) void persistRef.current(); };
    document.addEventListener("visibilitychange", onVis);
    // verification hook (also handy for support): read-only state + warp
    (window as unknown as { __cg?: unknown }).__cg = {
      state: () => ({ save: saveRef.current, game: gameRef.current }),
      warp: (x: number) => { gameRef.current.x = x; },
      buy: (id: BlockDef["id"]) => buyRef.current(id),
    };
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", onVis); };
  }, [screen]);

  const s = saveRef.current;
  const guideText = hud.guide === 0 ? "→ ゴールまで走ろう！速いほどコインが跳ねる"
    : hud.guide === 1 ? "工房のブロックに頭突きで強化しよう"
    : hud.guide === 2 ? "影狐を買うと、自分の最速タイムで自動周回して稼ぐ"
    : "";

  const touchBtn = (label: string, key: "left" | "right" | "up" | "down" | "dash", cls: string) => (
    <button
      aria-label={label}
      className={`pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full bg-black/35 text-2xl font-black text-white backdrop-blur-sm active:bg-black/55 ${cls}`}
      onPointerDown={(e) => {
        e.preventDefault();
        const inp = inputRef.current;
        if (key === "up" && !inp.up) inp.upPressed = true;
        if (key === "dash" && !inp.dash) inp.dashPressed = true;
        inp[key] = true;
      }}
      onPointerUp={() => { inputRef.current[key] = false; }}
      onPointerLeave={() => { inputRef.current[key] = false; }}
      onPointerCancel={() => { inputRef.current[key] = false; }}
      onContextMenu={(e) => e.preventDefault()}
    >{label}</button>
  );

  if (screen === "title") {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-5 px-4 py-8 text-white"
        style={{ backgroundImage: `linear-gradient(rgba(13,18,54,0.34), rgba(13,18,54,0.55)), url(${keyartUrl})`, backgroundSize: "cover", backgroundPosition: "center" }}>
        <div className="text-center" style={{ textShadow: "0 2px 14px rgba(10,16,60,0.75), 0 1px 3px rgba(10,16,60,0.9)" }}>
          <div className="font-display text-5xl font-black leading-tight title-ink">コインゴースト</div>
          <div className="font-display text-2xl font-bold tracking-[0.3em] text-amber-200">アスレワールド</div>
          <p className="mt-3 text-base text-indigo-100">
            走って、跳ねて、頭突きで強化。影狐が最速の自分を追いかけて稼ぐ塔。
          </p>
        </div>
        <div className="flex w-full max-w-md flex-col gap-3">
          {[1, 2, 3].map((n) => {
            const info = slots.find((x) => x.slot === n);
            return (
              <div key={n} className="flex items-stretch gap-2">
                <button
                  className="flex-1 rounded-2xl bg-white/95 px-5 py-4 text-left text-slate-800 shadow-lg transition active:scale-[0.98]"
                  onClick={() => void startGame(n)}
                >
                  <div className="text-xl font-black">
                    スロット{n}{info?.crown ? " 👑" : ""}
                    <span className="ml-2 text-base font-bold text-slate-500">
                      {info?.exists ? `${info.cleared + 1}F・${fmt(info.coins)}枚・転生${info.rebirths}回` : "はじめから"}
                    </span>
                  </div>
                </button>
                {info?.exists && (
                  <button
                    aria-label={`スロット${n}を削除`}
                    className="rounded-2xl bg-white/20 px-3 text-sm font-bold text-white"
                    onClick={async () => {
                      if (!window.confirm(`スロット${n}を消す？`)) return;
                      await api.deleteSave({ slot: n, ownerSecret: secretRef.current }).catch(() => {});
                      try { localStorage.removeItem(`cg-v2-slot${n}`); } catch { /* ignore */ }
                      const r = await api.listSaves({ ownerSecret: secretRef.current }).catch(() => null);
                      if (r) setSlots(r.slots);
                    }}
                  >削除</button>
                )}
              </div>
            );
          })}
        </div>
        <div className="max-w-md rounded-2xl bg-black/25 px-5 py-4 text-base leading-relaxed text-indigo-50">
          <div>←→ 移動　↑ ジャンプ（長押しで連続）　Shift ダッシュ　↓ 急降下</div>
          <div>ゴールでコインが一気に跳ねる。速いほど多い。</div>
          <div>工房のブロックに頭突きで強化。影狐は自動で周回して稼ぐ。</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#0d1226] select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pt-safe">
        <div className="rounded-2xl bg-black/40 px-4 py-2 text-white backdrop-blur-sm">
          <div className="text-3xl font-black leading-none tabular-nums">🪙 {fmt(hud.coins)}</div>
          {hud.rate > 0 && (
            <div className="mt-1 text-sm font-bold text-purple-200 tabular-nums">
              影狐 {fmt(hud.rate * 60)}枚/分
            </div>
          )}
        </div>
        <div className="rounded-2xl bg-black/40 px-4 py-2 text-center text-white backdrop-blur-sm">
          <div className="text-xl font-black leading-none">{hud.floor}F {FLOOR_NAMES[hud.floor - 1]}</div>
          <div className="mt-1 text-sm font-bold tabular-nums">
            {hud.time !== null ? `⏱ ${hud.time.toFixed(2)}秒` : hud.best ? `自己ベスト ${hud.best.toFixed(2)}秒` : "スタートをくぐると計測開始"}
          </div>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button aria-label="まとめ買い切替" className="rounded-2xl bg-black/40 px-3 py-2 text-base font-black text-white backdrop-blur-sm"
            onClick={() => setBulk(bulk === 1 ? 10 : bulk === 10 ? 0 : 1)}>
            ×{bulk === 0 ? "MAX" : bulk}
          </button>
          <button aria-label="メニュー" className="rounded-2xl bg-black/40 px-3 py-2 text-xl font-black text-white backdrop-blur-sm"
            onClick={() => setPanel("menu")}>☰</button>
        </div>
      </div>
      {/* next gate progress */}
      {hud.gatePrice > 0 && (
        <div className="pointer-events-none absolute left-3 top-24 w-56 rounded-2xl bg-black/40 px-3 py-2 text-white backdrop-blur-sm">
          <div className="text-sm font-black">次の技「{hud.gateName}」{fmt(hud.gatePrice)}枚</div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${Math.min(100, (hud.coins / hud.gatePrice) * 100)}%` }} />
          </div>
        </div>
      )}
      {guideText && !panel && (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 flex justify-center px-4">
          <div className="rounded-full bg-black/55 px-5 py-2 text-center text-lg font-black text-amber-200 backdrop-blur-sm">
            {guideText}
          </div>
        </div>
      )}
      {banner && (
        <div className="pointer-events-none absolute inset-x-0 top-[22%] flex justify-center px-4">
          <div className="dopa-pop rounded-3xl bg-black/60 px-8 py-4 text-center text-white backdrop-blur">
            <div className="font-display text-4xl font-black text-amber-300">{banner.title}</div>
            <div className="mt-1 text-lg font-bold">{banner.sub}</div>
          </div>
        </div>
      )}
      {toast && (
        <div className="pointer-events-none absolute inset-x-0 bottom-40 flex justify-center px-4">
          <div className="rounded-full bg-black/65 px-5 py-2 text-base font-bold text-white">{toast}</div>
        </div>
      )}
      {/* touch controls */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-4 pb-safe">
        <div className="flex gap-3">
          {touchBtn("◀", "left", "")}
          {touchBtn("▶", "right", "")}
        </div>
        <div className="flex gap-3">
          {touchBtn("▼", "down", "h-14 w-14 text-xl")}
          {touchBtn("疾", "dash", "h-14 w-14 text-xl")}
          {touchBtn("跳", "up", "h-20 w-20 text-3xl")}
        </div>
      </div>

      {panel === "menu" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4" onClick={() => setPanel(null)}>
          <div className="panel-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 text-slate-800"
            onClick={(e) => e.stopPropagation()} key={menuTick}>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-black">メニュー</div>
              <button aria-label="閉じる" className="rounded-full bg-slate-100 px-3 py-1 text-lg font-black" onClick={() => setPanel(null)}>✕</button>
            </div>
            <div className="mt-3 text-base font-bold text-slate-500">階（クリア済み・到達済みへ移動）</div>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {Array.from({ length: FLOORS }, (_, i) => i + 1).map((f) => (
                <button key={f} disabled={f > s.highest}
                  className={`rounded-xl px-2 py-2 text-base font-black ${f === s.floor ? "bg-amber-400 text-white" : f <= s.highest ? "bg-slate-100" : "bg-slate-50 text-slate-300"}`}
                  onClick={() => {
                    s.floor = f;
                    const g = gameRef.current;
                    g.x = 300; g.y = GY - PH; g.vx = 0; g.vy = 0; g.runTime = null; g.camX = 0;
                    g.checkpoint = { x: 300, y: GY - PH };
                    setPanel(null); dirtyRef.current = true;
                  }}>
                  {f}F{s.cleared[f - 1] ? "✓" : ""}
                  <div className="text-xs font-bold opacity-70">{s.best[f - 1] ? `${s.best[f - 1]!.toFixed(1)}秒` : "—"}</div>
                </button>
              ))}
            </div>
            <div className="mt-4 text-base font-bold text-slate-500">技のON/OFF</div>
            <div className="mt-1 flex flex-col gap-1">
              {TECH_NAMES.map((name, i) => (
                <button key={name} disabled={techCount(s) <= i}
                  className="flex justify-between rounded-xl bg-slate-100 px-3 py-2 text-base font-bold disabled:opacity-40"
                  onClick={() => { s.techOff[i] = !s.techOff[i]; setMenuTick(menuTick + 1); dirtyRef.current = true; }}>
                  <span>{techCount(s) > i ? name : "？？？"}</span>
                  <span>{techCount(s) > i ? (s.techOff[i] ? "OFF" : "ON") : ""}</span>
                </button>
              ))}
              <button className="flex justify-between rounded-xl bg-slate-100 px-3 py-2 text-base font-bold"
                onClick={() => { s.glideAuto = !s.glideAuto; setMenuTick(menuTick + 1); dirtyRef.current = true; }}>
                <span>滑空の自動展開（↑長押し）</span><span>{s.glideAuto ? "ON" : "OFF"}</span>
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="rounded-xl bg-slate-100 px-3 py-2 text-base font-bold"
                onClick={() => {
                  const order: Save["quality"][] = ["auto", "pretty", "light", "perf"];
                  s.quality = order[(order.indexOf(s.quality) + 1) % order.length]!;
                  fpsRef.current.downgraded = false;
                  setMenuTick(menuTick + 1); dirtyRef.current = true;
                }}>
                画質：{{ auto: "自動", pretty: "きれい", light: "軽量", perf: "パフォーマンス" }[s.quality]}
              </button>
              <button className="rounded-xl bg-slate-100 px-3 py-2 text-base font-bold"
                onClick={() => { s.sound = !s.sound; setMenuTick(menuTick + 1); dirtyRef.current = true; }}>
                音：{s.sound ? "ON" : "OFF"}
              </button>
              <button className="rounded-xl bg-purple-100 px-3 py-2 text-base font-black text-purple-800"
                onClick={() => setPanel("rebirth")}>転生（欠片{s.shards}）</button>
              <button className="rounded-xl bg-slate-100 px-3 py-2 text-base font-bold"
                onClick={async () => { await persist(); setPanel(null); setScreen("title"); }}>
                セーブしてタイトルへ
              </button>
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600">
              影狐は今いる階の自己ベストで周回し、1周あたり報酬の40%を稼ぐ。
              最速タイムを更新すると影狐も速くなる。留守中は75%で稼ぐ。
              Rキーで工房へ戻る。Escでメニュー。
            </div>
            <div className="mt-3 flex gap-2">
              <input {...FIELDS.devCheat.code} value={cheat} onChange={(e) => setCheat(e.target.value)}
                placeholder="コード" aria-label="コード"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-base" />
              <button className="rounded-xl bg-slate-800 px-4 py-2 text-base font-bold text-white"
                onClick={async () => {
                  await persist();
                  try {
                    const r = await api.devCheat({ code: cheat.trim(), kind: "coins10b", slot, ownerSecret: secretRef.current }) as { ok?: boolean };
                    if (r && r.ok === false) { showToast("コードが違う"); return; }
                    const loaded = await api.loadSave({ slot, ownerSecret: secretRef.current });
                    saveRef.current = convertSave(loaded.data);
                    showToast("コインを受け取った");
                    setMenuTick(menuTick + 1);
                  } catch { showToast("コードが違う"); }
                }}>使う</button>
            </div>
          </div>
        </div>
      )}

      {panel === "rebirth" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4" onClick={() => setPanel(null)}>
          <div className="panel-in w-full max-w-md rounded-3xl bg-white p-5 text-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="font-display text-3xl font-black text-purple-800">転生</div>
            <p className="mt-2 text-base leading-relaxed">
              コイン・強化・技・階をリセットして、星の欠片を
              <b className="text-purple-700"> {shardsOnRebirth(s)}個 </b>得る。
              欠片1個で全コイン+20%（累計{s.shards + shardsOnRebirth(s)}個で+{(s.shards + shardsOnRebirth(s)) * 20}%）。
              祭壇は残る。
            </p>
            <ul className="mt-2 space-y-1 text-base font-bold text-slate-600">
              <li>{s.shards + shardsOnRebirth(s) >= 5 ? "✓" : "・"} 欠片5：二段ジャンプを持って始める</li>
              <li>{s.shards + shardsOnRebirth(s) >= 15 ? "✓" : "・"} 欠片15：影狐3匹を持って始める</li>
              <li>{s.shards + shardsOnRebirth(s) >= 30 ? "✓" : "・"} 欠片30：100万枚を持って始める</li>
              <li>{s.shards + shardsOnRebirth(s) >= 50 ? "✓" : "・"} 欠片50：ダッシュを持って始める</li>
            </ul>
            <div className="mt-4 flex gap-2">
              <button className="flex-1 rounded-2xl bg-purple-700 px-4 py-3 text-lg font-black text-white" onClick={doRebirth}>
                転生する
              </button>
              <button className="flex-1 rounded-2xl bg-slate-100 px-4 py-3 text-lg font-bold" onClick={() => setPanel(null)}>
                やめる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// workshop block x positions, evenly spaced, clear of the start gate
function blockX(i: number, n: number): number {
  const left = 90, right = 700;
  if (n === 1) return (left + right) / 2;
  return left + (i * (right - left)) / (n - 1) - 29;
}
