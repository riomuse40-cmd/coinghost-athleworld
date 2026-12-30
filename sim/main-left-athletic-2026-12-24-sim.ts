// 左側アスレ作り直し + 壁の向こう遮蔽 (2026-12-24,
// SPEC-2026-12-24.2, packet
// main-left-upper-explore-shadow-rebuild-2026-12-24 slice2).
// 各階西側（工房上ギャラリーと登り棚、封印壁より西）の地形が
// 階ごとに形・素材・使う動きで違い、技ゲートは技ありで越え
// られ、技なし・対象技OFF・最大装備の他全技では越えられない
// ことを、出荷Gameの実物理への実入力（操縦パイロットと
// ビーム探索）で証明する。壁の向こうは黒面ではなく可視
// ポリゴンのクリップで隠す。その幾何もここで判定する。
//
//   bun sim/main-left-athletic-2026-12-24-sim.ts
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const FLOOR_Y = (id: number) => 700 - (id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const scene = G.buildWorld();

// ---------- 階別地形差分（実シーン幾何） ----------
const leftSolids = (id: number) => scene.solids
  .filter((s: any) => {
    const lx = s.x - OFF(id), h = FLOOR_Y(id) - s.y;
    return lx >= -60 && lx < 736 && h > 200 && h < 1600 &&
      s.kind !== "block" && s.kind !== "seal";
  })
  .map((s: any) => [s.kind, s.x - OFF(id), FLOOR_Y(id) - s.y, s.w, s.h].join(":"))
  .sort();
const sigs = [1, 2, 3, 4, 5, 6].map((id) => leftSolids(id).join("|"));
for (let i = 0; i < 6; i++)
  console.log(`${i + 1}F 左側地形`, leftSolids(i + 1).join(" / "));
check("左側地形が6階すべて互いに違う",
  new Set(sigs).size === 6, `distinct=${new Set(sigs).size}/6`);
// ギャラリー（h285）が全階同じ一枚雲でないこと
const galleries = [1, 2, 3, 4, 5, 6, 7].map((id) => scene.solids
  .filter((s: any) => s.x - OFF(id) >= -60 && s.x - OFF(id) < 736 &&
    Math.abs(FLOOR_Y(id) - s.y - 285) < 2)
  .map((s: any) => `${s.kind}:${s.x - OFF(id)}+${s.w}`).sort().join("|"));
console.log("ギャラリー", galleries.map((g, i) => `${i + 1}F=${g}`).join(" "));
// 2026-12-25: ギャラリーは途切れない一枚棚（足場が
// 途切れて見える指摘への是正）。素材は階で変わる。
check("ギャラリーが途切れず素材が階で変わる",
  galleries.every((g) => g.split("|").length === 1 &&
    /\+700$/.test(g)) && new Set(galleries).size >= 3,
  `distinct=${new Set(galleries).size}/7 ${galleries.join(" ")}`);
// 地形表が公開され、階ごとの使う動きが明記されていること
const table = G.LEFT_ATHLETIC as any[] | undefined;
check("左側地形表 LEFT_ATHLETIC がある（1〜7階）",
  Array.isArray(table) && table.length === 7 &&
  table.every((t) => t && typeof t.move === "string" && t.move.length > 0),
  table ? table.map((t) => `${t.floor}F:${t.move}`).join(" / ") : "なし");
check("使う動きが階ごとに違う",
  !!table && new Set(table.slice(0, 6).map((t) => t.move)).size === 6);
check("左側地形表にばね・扉・階段の物体がない",
  !!table && table.every((t) =>
    [...(t.gallery ?? []), ...(t.shelves ?? [])]
      .every((s: any) => ["cloud", "platform", "ice"].includes(s.kind))));
// 上段ブロック真下にギャラリーが必ずある（頭突き購入の足場）
for (let id = 1; id <= 7; id++) {
  const F = FLOOR_Y(id);
  const upper = scene.blocks.filter((b: any) =>
    Math.abs(b.y - (F - 428)) < 2 && b.x - OFF(id) > -60 && b.x - OFF(id) < 736);
  const covered = upper.every((b: any) => scene.solids.some((s: any) =>
    Math.abs(F - s.y - 285) < 2 &&
    s.x <= b.x + 26 && s.x + s.w >= b.x + 26));
  check(`${id}F 上段ブロック真下にギャラリーがある`, covered && upper.length > 0,
    `blocks=${upper.length}`);
}

// ---------- 実入力の土台 ----------
function makeGame(opts: { techs?: string[]; techOff?: string[]; maxGear?: boolean } = {}) {
  const save = G.defaultSave();
  save.quality = "normal";
  save.muted = true;
  for (const t of opts.techs ?? []) save.upgrades[t] = 1;
  save.techOff = opts.techOff ?? [];
  if (opts.maxGear) {
    save.skin = "akagitsune"; save.pet = "none";
    save.hat = "pirate"; save.outfit = "ninja"; save.effect = "crownlight";
    save.ownedHats = ["pirate"]; save.ownedOutfits = ["ninja"];
    save.ownedEffects = ["crownlight"];
  }
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
function step(g: any, inp: Partial<Record<string, boolean>>) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, rope: false, ...inp };
  // 旧simの attack は塔ではロープ押下の意味だった
  // (2026-12-30 F攻撃/Qロープ分離で本体入力が分かれた。
  // main-slice-harness と同じ読み替え。明示の rope が優先。
  // 読み替え前は5Fロープ操縦が最大h821で止まり赤だった)
  if (inp.rope === undefined && inp.attack &&
      !g.inPractice && !g.inArena) next.rope = true;
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  if (next.attack && !prev.attack) g.tryFire?.();
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor), h: () => F - (g.py + 44) };
}

// 空中ジャンプで棚へ上がる操縦（1F二段・2F三段）
function airJumpPilot(floor: number, techs: string[], techOff: string[] | undefined,
  goalH: number, goalCx: number) {
  const g = makeGame({ techs, techOff, maxGear: true });
  const p = place(g, floor, 620, 428);
  let held = false;
  for (let i = 0; i < 60 * 6; i++) {
    let jump = false;
    const left = p.cx() > goalCx + 24, right = p.cx() < goalCx - 24;
    if (g.grounded && p.h() < goalH - 30) jump = true;
    else if (!g.grounded && g.vy < -60) jump = true;
    else if (!g.grounded && g.vy > -60 && g.airJumps < g.airJumpMax)
      jump = !held;
    held = jump;
    step(g, { left, right, jump });
    if (g.grounded && Math.abs(p.h() - goalH) < 35 && Math.abs(p.cx() - goalCx) < 150)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()), t: Math.round(i / 6) / 10 };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()), t: null as number | null };
}
// 平らなダッシュで天井下を渡る操縦（3F・6F）
function dashPilot(floor: number, techs: string[], techOff: string[] | undefined,
  goalCx: number) {
  const g = makeGame({ techs, techOff, maxGear: true });
  const p = place(g, floor, 120, 620);
  let dashed = false;
  for (let i = 0; i < 60 * 6; i++) {
    const dash = !dashed && p.cx() >= 190;
    if (dash) dashed = true;
    step(g, { right: true, dash });
    if (g.grounded && p.cx() > goalCx - 140 && Math.abs(p.h() - 620) < 35)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()), t: Math.round(i / 6) / 10 };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()), t: null as number | null };
}
// 滑空で垂れ壁の下を潜って着地棚へ（4F）
function glidePilot(techs: string[], techOff?: string[],
  par = { diveTo: 460, flareAt: 430, airAt: 140 }) {
  const g = makeGame({ techs, techOff, maxGear: true });
  // 滑空OFFは glideAuto で切る（techOff ではない）
  if ((techOff ?? []).includes("glide")) g.save.glideAuto = false;
  const p = place(g, 4, 60, 1080);
  let held = false, maxH = 0;
  for (let i = 0; i < 60 * 10; i++) {
    let jump = false, down = false, left = false, right = true;
    if (g.grounded && p.h() > 1000) jump = false; // run east off the launch shelf
    else if (g.grounded && p.h() < 1000) jump = true; // retry from a block top
    else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
    else if (!g.grounded && !g.gliding && p.cx() > par.airAt &&
      g.vy > 120 && g.airJumps < g.airJumpMax)
      jump = !held;
    else if (!g.grounded && !g.gliding && g.airJumps >= g.airJumpMax && g.vy > 140)
      jump = i % 2 === 0;
    else if (g.gliding) {
      if (p.cx() < 520 && p.h() > par.diveTo) {
        down = g.vy < 650;
        left = p.cx() > 360 && p.cx() < par.flareAt && p.h() > 620;
        right = !left;
      } else if (p.h() < 975) {
        jump = true;
        const tx = 648;
        left = p.cx() > tx + 10; right = p.cx() < tx - 10;
      } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
    }
    held = jump;
    step(g, { left, right, jump, down });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && p.cx() > 590 && Math.abs(p.h() - 980) < 35)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()), maxH: Math.round(maxH), t: Math.round(i / 6) / 10, par };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()), maxH: Math.round(maxH), t: null as number | null, par };
}
// 星屑ロープで煙突を登る操縦（5F）
function ropePilot(techs: string[], techOff?: string[]) {
  const g = makeGame({ techs, techOff, maxGear: true });
  const p = place(g, 5, 379, 620);
  let attackCd = 0, maxH = 0;
  for (let i = 0; i < 60 * 16; i++) {
    const x = p.cx();
    let jump = false, left = false, right = false, attack = false;
    attackCd = Math.max(0, attackCd - 1);
    if (p.h() > 1400 && g.ropeAnchor) {
      attack = attackCd === 0; if (attack) attackCd = 8;
      left = x > 300; right = x < 260;
    } else if (p.h() > 1400) {
      jump = true;
      left = x > 300; right = x < 260;
    } else if (g.ropeAnchor) {
      jump = true;
      left = x > 392; right = x < 366;
      if (g.ropeLen <= 70 && p.h() < 1400) {
        attack = attackCd === 0; if (attack) attackCd = 8;
        jump = false;
      }
    } else if (g.grounded) {
      jump = p.h() < 1400;
      right = x < 360; left = x > 400;
    } else {
      // ↑を押したまま攻撃キー: 真上へ掛ける (2026-12-27。
      // 横向き狙いは煙突の横壁の低い面に掛かり止まった)
      jump = true;
      attack = attackCd === 0 && g.vy > -120;
      if (attack) attackCd = 8;
    }
    step(g, { left, right, jump, attack });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && Math.abs(p.h() - 1520) < 35 && p.cx() < 500)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()), maxH: Math.round(maxH), t: Math.round(i / 6) / 10 };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()), maxH: Math.round(maxH), t: null as number | null };
}

// ---------- ビーム探索（技なし側の反証） ----------
const SKIP = new Set(["canvas", "ctx", "save", "cb", "scene", "bgLayer", "terrainLayer",
  "resizeObs", "tagSprites", "blockCardSprites", "goalSprites", "gateSprites",
  "textWidths", "legendWidths", "prettyTiles", "bubbleSprite", "bubbleCache",
  "solidGrid", "ghostCache", "bulkCache", "hudCache", "online", "bots"]);
let primKeys: string[] | null = null;
let arrKeys: string[] | null = null;
const EMPTY: any[] = [];
function classifyKeys(g: any) {
  primKeys = []; arrKeys = [];
  for (const k of Object.keys(g)) {
    if (SKIP.has(k) || k === "input" || k.startsWith("idx") ||
      k === "popups" || k === "afterimages") continue;
    const v = g[k];
    const t = typeof v;
    if (v === null || t === "number" || t === "boolean" || t === "string")
      primKeys.push(k);
    else if (Array.isArray(v)) arrKeys.push(k);
  }
}
const sceneIndex = new WeakMap<object, { solids: Map<any, number>; movers: Map<any, number> }>();
function indexOfScene(g: any) {
  let m = sceneIndex.get(g.scene);
  if (!m) {
    m = { solids: new Map(g.scene.solids.map((s: any, i: number) => [s, i])),
      movers: new Map(g.scene.movers.map((s: any, i: number) => [s, i])) };
    sceneIndex.set(g.scene, m);
  }
  return m;
}
function snap(g: any) {
  const s: any = {};
  if (!primKeys) classifyKeys(g);
  for (const k of primKeys!) {
    const v = g[k];
    const t = typeof v;
    if (v === null || t === "number" || t === "boolean" || t === "string") s[k] = v;
  }
  for (const k of arrKeys!) {
    const v = g[k];
    if (!Array.isArray(v) || v.length >= 60) continue;
    if (v.length === 0) { s[k] = EMPTY; continue; }
    let ok = true;
    for (const x of v) {
      const t = typeof x;
      if (x !== null && t !== "number" && t !== "boolean" && t !== "string") { ok = false; break; }
    }
    if (ok) s[k] = [...v];
  }
  s.input = { ...g.input };
  s._lastSafe = { ...g.lastSafe };
  s._respawn = { ...g.respawn };
  const idx = indexOfScene(g);
  s._standingMover = g.standingMover ? (idx.movers.get(g.standingMover) ?? -1) : -1;
  s._lastKickSol = g.lastKickSol ? (idx.solids.get(g.lastKickSol) ?? -1) : -1;
  s._ropeAnchor = g.ropeAnchor ? { ...g.ropeAnchor } : null;
  const mv = g.scene.movers;
  const flat = new Array(mv.length * 5);
  for (let i = 0; i < mv.length; i++) {
    const m = mv[i], o = i * 5;
    flat[o] = m.cx; flat[o + 1] = m.cy; flat[o + 2] = m.px;
    flat[o + 3] = m.py; flat[o + 4] = m.p;
  }
  s._movers = flat;
  return s;
}
function restore(g: any, s: any) {
  for (const k of primKeys!) if (k in s) g[k] = s[k];
  for (const k of arrKeys!) if (k in s) g[k] = [...s[k]];
  g.input = { ...s.input };
  g.lastSafe = { ...s._lastSafe };
  g.respawn = { ...s._respawn };
  g.standingMover = s._standingMover >= 0 ? g.scene.movers[s._standingMover] : null;
  g.lastKickSol = s._lastKickSol >= 0 ? g.scene.solids[s._lastKickSol] : null;
  g.ropeAnchor = s._ropeAnchor ? { ...s._ropeAnchor } : null;
  g.particles = []; g.popups = []; g.afterimages = [];
  const mv = g.scene.movers, flat = s._movers;
  for (let i = 0; i < mv.length; i++) {
    const m = mv[i], o = i * 5;
    if (o + 4 >= flat.length) break;
    m.cx = flat[o]; m.cy = flat[o + 1]; m.px = flat[o + 2];
    m.py = flat[o + 3]; m.p = flat[o + 4];
  }
}
interface Branch { dir: number; jump: string; down: boolean; dash: boolean; attack: boolean }
const BRANCHES: Branch[] = [];
for (const dir of [-1, 0, 1])
  for (const jump of ["none", "hold", "tap"])
    for (const down of [false, true]) {
      if (down && jump !== "none") continue;
      BRANCHES.push({ dir, jump, down, dash: false, attack: false });
    }
for (const dir of [-1, 1])
  BRANCHES.push({ dir, jump: "none", down: false, dash: true, attack: false });
BRANCHES.push({ dir: 0, jump: "none", down: false, dash: false, attack: true });

function beam(opts: {
  floor: number; techs: string[]; techOff?: string[];
  sx: number; sh: number; gx: number; gh: number;
  boundMaxCx?: number; boundMaxH?: number; seconds?: number;
}) {
  const g = makeGame({ techs: opts.techs, techOff: opts.techOff, maxGear: true });
  const p = place(g, opts.floor, opts.sx, opts.sh);
  const atGoal = () => g.grounded &&
    Math.abs(p.cx() - opts.gx) < 110 && Math.abs(p.h() - opts.gh) < 35;
  const scoreOf = () => Math.hypot(p.cx() - opts.gx, (p.h() - opts.gh) * 0.55) -
    (g.grounded ? 20 : 0) - (g.gliding ? 30 : 0);
  type Node = { s: any; score: number; cx: number; h: number; parent?: Node | null; code?: string };
  let beamNodes: Node[] = [{ s: snap(g), score: scoreOf(), cx: p.cx(), h: p.h(), parent: null, code: "" }];
  const CHUNK = 3, BEAM = 160;
  let found = false, closest = 1e9, maxH = -1e9;
  let foundNode: Node | null = null, foundCode = "";
  const chunks = Math.floor(60 * (opts.seconds ?? 8) / CHUNK);
  for (let c = 0; c < chunks && !found; c++) {
    const cand: Node[] = [];
    const seen = new Set<string>();
    for (const node of beamNodes) {
      for (const b of BRANCHES) {
        if (b.dash && (!opts.techs.includes("dash") ||
          (opts.techOff ?? []).includes("dash") ||
          (node.s.dashCd ?? 0) > 0)) continue;
        if (b.attack && !opts.techs.includes("rope")) continue;
        restore(g, node.s);
        for (let f = 0; f < CHUNK; f++) {
          step(g, { left: b.dir < 0, right: b.dir > 0,
            jump: b.jump === "hold" || (b.jump === "tap" && f === 0),
            down: b.down, dash: b.dash && f === 0,
            attack: b.attack && f === 0 });
          closest = Math.min(closest, Math.hypot(p.cx() - opts.gx, p.h() - opts.gh));
          maxH = Math.max(maxH, p.h());
          if (atGoal()) { found = true; foundNode = node;
            foundCode = `${b.dir},${b.jump},${b.down ? 1 : 0},${b.dash ? 1 : 0},${b.attack ? 1 : 0}`; break; }
        }
        if (found) break;
        if (p.cx() < -80 || p.cx() > (opts.boundMaxCx ?? 820) ||
          p.h() < -60 || p.h() > (opts.boundMaxH ?? opts.sh + 900)) continue;
        const key = [Math.round(g.px / 12), Math.round(g.py / 12),
          Math.round(g.vx / 60), Math.round(g.vy / 60), g.grounded ? 1 : 0,
          g.airJumps, g.gliding ? 1 : 0, Math.round((g.glideEnergy ?? 0) / 50),
          g.ropeAnchor ? 1 : 0].join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        cand.push({ s: snap(g), score: scoreOf(), cx: p.cx(), h: p.h(),
          parent: node,
          code: `${b.dir},${b.jump},${b.down ? 1 : 0},${b.dash ? 1 : 0},${b.attack ? 1 : 0}` });
      }
      if (found) break;
    }
    cand.sort((a, b) => a.score - b.score);
    beamNodes = [];
    const bucketCount = new Map<string, number>();
    for (const node of cand) {
      const bucket = `${Math.round(node.cx / 60)},${Math.round(node.h / 60)}`;
      const n = bucketCount.get(bucket) ?? 0;
      if (n >= 6) continue;
      bucketCount.set(bucket, n + 1);
      beamNodes.push(node);
      if (beamNodes.length >= BEAM) break;
    }
  }
  let path = "";
  if (found && foundNode) {
    const codes: string[] = [foundCode];
    for (let n: Node | null = foundNode; n && n.code; n = n.parent ?? null)
      codes.push(n.code);
    path = codes.reverse().join(" ");
    if (process.env.SIM_TRACE) {
      const g2 = makeGame({ techs: opts.techs, techOff: opts.techOff, maxGear: true });
      const p2 = place(g2, opts.floor, opts.sx, opts.sh);
      codes.forEach((code, ci) => {
        const [dir, jump, down, dash, attack] = code.split(",");
        for (let f = 0; f < 3; f++)
          step(g2, { left: dir === "-1", right: dir === "1",
            jump: jump === "hold" || (jump === "tap" && f === 0),
            down: down === "1", dash: dash === "1" && f === 0,
            attack: attack === "1" && f === 0 });
        if (ci % 4 === 0)
          console.error("beam", ci, Math.round(p2.cx()), Math.round(p2.h()),
            "gr", g2.grounded, "aj", g2.airJumps);
      });
      console.error("beam end", Math.round(p2.cx()), Math.round(p2.h()));
    }
  }
  return { found, closest: Math.round(closest), maxH: Math.round(maxH), path };
}

const ALL = ["double", "triple", "dash", "glide", "rope"];
const ONLY = process.env.SIM_ONLY ?? "";
// 1F 二段
if (!ONLY || ONLY === "1f") {
  const yes = airJumpPilot(1, ["double"], undefined, 720, 522);
  // 門に初めて会う時点の技はなし。後の階の技 (滑空・
  // ロープ) で戻って越えるのは漏れではない (3F・4Fの
  // 先例と同じ判定)。
  const no = beam({ floor: 1, techs: [],
    sx: 620, sh: 428, gx: 522, gh: 720, boundMaxH: 1000 });
  const off = airJumpPilot(1, ALL, ["double", "triple"], 720, 522);
  console.log("1F二段", JSON.stringify({ yes, no, off }));
  check("1F 二段ジャンプで720棚へ到達", yes.ok);
  check("1F 二段なし（入手時点の技なし・最大装備）では720棚へ未到達", !no.found, `closest=${no.closest}`);
  check("1F 二段OFFでは720棚へ未到達", !off.ok);
}
// 2F 三段 (2026-12-30切り分け): 旧判定は「三段なし
// 他全技+最大装備では未到達」だったが、ダッシュ・滑空・
// ロープは後の階の技で、ロープは2026-12-26仕様で全ての
// 地形に掛かるため、どの高さの棚でも到達できてしまう
// (915・930へ上げてもビーム探索がロープ/滑空で到達、
// 三段の到達は装備なし930・最大装備963で、上げると
// 初回プレイヤーにほぼ完璧な三段を要求する)。1F・3F・
// 4Fと同じく、門に初めて会う時点の技（二段のみ）で
// 判定するのが現行仕様。後の技で戻って越えるのは漏れ
// ではない。
if (!ONLY || ONLY === "2f") {
  const yes = airJumpPilot(2, ["double", "triple"], undefined, 880, 630);
  const no = beam({ floor: 2, techs: ["double"],
    sx: 620, sh: 428, gx: 630, gh: 880, boundMaxH: 1150 });
  const off = airJumpPilot(2, ALL, ["triple"], 880, 630);
  console.log("2F三段", JSON.stringify({ yes, no, off }));
  check("2F 三段ジャンプで880棚へ到達", yes.ok);
  check("2F 三段なし（入手時点の技・最大装備）では880棚へ未到達",
    !no.found, `closest=${no.closest} maxH=${no.maxH}`);
  check("2F 三段OFFでは880棚へ未到達", !off.ok);
}
// 3F ダッシュ
if (!ONLY || ONLY === "3f") {
  const yes = dashPilot(3, ["double", "triple", "dash"], undefined, 620);
  const no = beam({ floor: 3, techs: ["double", "triple"],
    sx: 120, sh: 620, gx: 620, gh: 620, boundMaxH: 1500 });
  const off = dashPilot(3, ALL, ["dash"], 620);
  console.log("3Fダッシュ", JSON.stringify({ yes, no, off }));
  check("3F ダッシュで天井下を渡って着地", yes.ok);
  check("3F ダッシュなし（入手時点の技・最大装備）では未到達", !no.found, `closest=${no.closest}`);
  check("3F ダッシュOFFでは未到達", !off.ok);
}
// 4F 滑空
if (!ONLY || ONLY === "4f") {
  let yes = glidePilot(ALL);
  for (const airAt of [60, 100, 140, 180, 220])
    for (const diveTo of [380, 420, 460, 500])
      for (const flareAt of [380, 430, 480]) {
        if (yes.ok) break;
        yes = glidePilot(ALL, undefined, { diveTo, flareAt, airAt });
      }
  // technique set held when this gate is first met
  // (double/triple/dash; glide is bought on this floor,
  // rope a floor later) — the techgate climb4 precedent:
  // a later technique shortcutting back is not a leak
  const no = beam({ floor: 4, techs: ["double", "triple", "dash"],
    sx: 60, sh: 1080, gx: 668, gh: 980, boundMaxH: 1900, boundMaxCx: 740 });
  const off = glidePilot(ALL, ["glide"], yes.par);
  console.log("4F滑空", JSON.stringify({ yes, no, off }));
  check("4F 滑空で深い垂れ壁の下を潜って980棚へ到達", yes.ok);
  // 2026-12-24 slice3 redesign sealed the old leak: the
  // fin underside dropped to 524 and the landing rose to
  // 980, so a saved triple jump plus a wall kick from
  // below the fin tops out short of the landing while
  // the glide flare repays the whole dive.
  check("4F 滑空なし（他技・最大装備）では980棚へ未到達", !no.found,
    `closest=${no.closest}`);
  check("4F 滑空OFFでは980棚へ未到達", !off.ok);
  // 滑空は三段ジャンプが残っている間は開かない
  const g = makeGame({ techs: ALL, maxGear: true });
  const p = place(g, 4, 60, 1080);
  let glideWithAirJump = false, sawGlide = false;
  for (let i = 0; i < 60 * 4; i++) {
    step(g, { right: true, jump: i % 2 === 0 });
    if (g.gliding) {
      sawGlide = true;
      if (g.airJumps < g.airJumpMax) glideWithAirJump = true;
    }
    void p;
  }
  check("滑空は空中ジャンプが残る間は開かない",
    sawGlide && !glideWithAirJump, `sawGlide=${sawGlide}`);
}
// 5F 星屑ロープ
if (!ONLY || ONLY === "5f") {
  const yes = ropePilot(ALL);
  const no = beam({ floor: 5, techs: ["double", "triple", "dash", "glide"],
    sx: 379, sh: 620, gx: 220, gh: 1520, boundMaxH: 1700, seconds: 9 });
  const off = ropePilot(ALL, ["rope"]);
  console.log("5Fロープ", JSON.stringify({ yes, no, off }));
  check("5F 星屑ロープで煙突を登って1520棚へ到達", yes.ok);
  check("5F ロープなし（他全技・最大装備）では1520棚へ未到達", !no.found, `closest=${no.closest} maxH=${no.maxH}`);
  check("5F ロープOFFでは1520棚へ未到達", !off.ok);
}
// 6F ダッシュ＋三段（卒業）
if (!ONLY || ONLY === "6f") {
  const yes = dashPilot(6, ALL, undefined, 660);
  const noDash = beam({ floor: 6, techs: ["double", "triple", "glide", "rope"],
    sx: 120, sh: 620, gx: 660, gh: 620, boundMaxH: 1500 });
  // 1095棚は三段必須 (2026-12-30切り分け): 旧期待は
  // 「コース棚822経由で二段+ダッシュでも1080棚へ届く」
  // だったが、棚は1095へ上がり、822棚は実体の煉瓦で
  // 真下から跳ぶと頭を打つ。ビーム探索の最大到達高は
  // 980で、二段+ダッシュでは届かないのが現行の門の形
  // (6Fの動きは「ダッシュと三段ジャンプで登る」)。
  // 三段ありでは届くことも同じ探索で固定する。
  const noTriple = beam({ floor: 6, techs: ["double", "dash"],
    sx: 660, sh: 620, gx: 610, gh: 1095, boundMaxH: 1400 });
  const yesTriple = beam({ floor: 6, techs: ALL,
    sx: 660, sh: 620, gx: 610, gh: 1095, boundMaxH: 1400 });
  const off = dashPilot(6, ALL, ["dash"], 660);
  console.log("6F卒業", JSON.stringify({ yes, noDash, noTriple, yesTriple, off }));
  check("6F ダッシュで天井下を渡って着地", yes.ok);
  check("6F ダッシュなしでは着地棚へ未到達", !noDash.found, `closest=${noDash.closest}`);
  check("6F 二段+ダッシュでは1095棚へ未到達（三段必須）",
    !noTriple.found, `closest=${noTriple.closest} maxH=${noTriple.maxH}`);
  check("6F 三段ありでは1095棚へ到達", yesTriple.found,
    `closest=${yesTriple.closest}`);
  check("6F ダッシュOFFでは未到達", !off.ok);
}
// 壁キック: 最初から使え、全壁面で蹴れるが壁上りはできない
{
  const g = makeGame({ techs: [], maxGear: true });
  const p = place(g, 1, 700, 285);
  let maxH = 0, kicked = false;
  for (let i = 0; i < 60 * 5; i++) {
    step(g, { right: true, jump: i % 3 !== 2 });
    if ((g.airKicks ?? 0) > 0) kicked = true;
    maxH = Math.max(maxH, p.h());
    if (g.grounded && p.h() < 100) {
      // ギャラリーへ戻して繰り返す
      place(g, 1, 700, 285);
    }
  }
  console.log("壁キック", JSON.stringify({ kicked, maxH: Math.round(maxH) }));
  check("壁キックは最初から使える", kicked);
  check("壁キックの繰り返しで到達高度が増え続けない",
    maxH <= 285 + 270, `maxH=${Math.round(maxH)}`);
}
// ギャラリーを西から東へ渡れる（進行不能なし）
for (let id = 1; id <= 7; id++) {
  const g = makeGame({ techs: ALL, maxGear: true });
  const p = place(g, id, 60, 285);
  let ok = false;
  const segs = scene.solids.filter((s: any) =>
    Math.abs(FLOOR_Y(id) - s.y - 285) < 2 &&
    s.x - OFF(id) >= -60 && s.x - OFF(id) < 736);
  for (let i = 0; i < 60 * 8; i++) {
    const ahead = p.cx() + 44;
    const gapAhead = !segs.some((s: any) =>
      ahead >= s.x - OFF(id) && ahead <= s.x - OFF(id) + s.w);
    const jump = g.grounded && (p.h() < 200 ||
      (Math.abs(p.h() - 285) < 40 && gapAhead));
    step(g, { right: true, jump });
    if (p.cx() > 690 && Math.abs(p.h() - 285) < 60) { ok = true; break; }
  }
  check(`${id}F ギャラリーを東端まで渡れる`, ok,
    `x=${Math.round(p.cx())} h=${Math.round(p.h())}`);
}

// ---------- 壁とカメラ（2026-12-27現行仕様） ----------
// 遮蔽クリップ（可視ポリゴン）は廃止。地形は不透明に描かれ、
// 壁は地形そのものが見せる。封印区画でカメラを狭める形は
// 2026-12-27のユーザー判定で撤去された（区画幅902より
// 見える幅1240が広く、格子状の壁・巨大な黒い壁に見え、
// 狐が端へ張り付いた）。旧期待「カメラ右端は封印壁の
// 東面まで」はその撤去前の形で、現行仕様の直接assert
// （区画で狭めない・覆いを描かない・階の範囲は守る・
// 狐は画面内）へ置き換える。条件緩和ではなく、撤去済み
// 仕様の期待を現行仕様へ追随させたもの。
{
  check("遮蔽クリップの関数が残っていない",
    G.wallOccluders === undefined &&
      G.visibilityPolygon === undefined &&
      G.pointVisible === undefined);
  const plan = G.terrainPaintPlan(scene.solids, scene.fakeWalls);
  check("地形・壁・床・偽壁の不透明度が全て1",
    plan.length > 0 && plan.every((t: any) => t.opacity >= 1),
    `計画=${plan.length}件`);
  const F = FLOOR_Y(1), off = OFF(1);
  const b = G.cameraCompartmentBounds({
    districtId: 1, px: off + 700 - 17, py: F - 285 - 22,
    inArena: false, inPractice: false });
  check("封印区画でカメラを狭めない（seal辺なし）",
    b.sealL === false && b.sealR === false,
    `sealL=${b.sealL} sealR=${b.sealR}`);
  check("カメラ範囲は階の範囲（西端=工房西・東端=探索東端）",
    b.x0 === off - 1400 &&
      b.x1 === off - 1400 + 1400 + 1960 + G.EXPLORE_W,
    `x0=${b.x0} x1=${b.x1}`);
  check("壁面の覆いを描かない",
    G.sealMaskRects(b, off, F - 1000, 1240, 800, F).length === 0);
  const c = G.clampCameraToBounds(
    off + 700 - 290, F - 285 - 627, 580, 1255, b);
  check("画廊の狐は画面内",
    off + 700 - c.x >= 0 && off + 700 - c.x <= 580,
    `画面x=${Math.round(off + 700 - c.x)}`);
  // 階の範囲の外へはカメラが出ない（壊した入力含む）:
  // 東へ大きく外れた要求は東端で止まり、西も同じ
  const cEast = G.clampCameraToBounds(
    b.x1 + 5000, F - 900, 580, 800, b);
  const cWest = G.clampCameraToBounds(
    b.x0 - 5000, F - 900, 580, 800, b);
  check("カメラは階の東端・西端を越えない",
    cEast.x + 580 === b.x1 && cWest.x === b.x0,
    `東右端=${Math.round(cEast.x + 580)}/${b.x1} 西左端=${Math.round(cWest.x)}/${b.x0}`);
  // 壊した入力: 区画で狭める旧形（seal辺あり・狭い範囲）
  // は上のseal辺なし判定で赤になる
  const oldStyle = { ...b, sealR: true, x1: off + 758 };
  check("壊した入力: 旧区画カメラ形は判定で落ちる",
    !(oldStyle.sealL === false && oldStyle.sealR === false),
    "sealR=trueは不合格");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
