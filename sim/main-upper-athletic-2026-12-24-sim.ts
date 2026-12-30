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
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, ...inp };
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

// ---------- 登階地形の階別差分（実シーン幾何） ----------
const upperSolids = (id: number) => scene.solids
  .filter((s: any) => {
    const lx = s.x - OFF(id), h = FLOOR_Y(id) - s.y;
    return lx >= 700 && lx < 1350 && h > 1062 && h < 1610 &&
      s.kind !== "seal" && s.kind !== "ground";
  })
  .map((s: any) => [s.kind, s.x - OFF(id), FLOOR_Y(id) - s.y, s.w, s.h].join(":"))
  .sort();
const upperSigs = [1, 2, 3, 4, 5, 6].map((id) => upperSolids(id).join("|"));
for (let i = 0; i < 6; i++)
  console.log(`${i + 1}F 登階地形`, upperSolids(i + 1).join(" / "));
check("登階地形が6階すべて互いに違う",
  new Set(upperSigs).size === 6, `distinct=${new Set(upperSigs).size}/6`);
const upperTable = G.UPPER_ATHLETIC as any[] | undefined;
check("登階地形表 UPPER_ATHLETIC がある（1〜6階）",
  Array.isArray(upperTable) && upperTable.length === 6 &&
  upperTable.every((t) => t && typeof t.move === "string" && t.move.length > 0),
  upperTable ? upperTable.map((t) => `${t.floor}F:${t.move}`).join(" / ") : "なし");
check("登階で使う動きが階ごとに違う",
  !!upperTable && new Set(upperTable.map((t) => t.move)).size === 6);
check("登階地形表にばね・扉・階段の物体がない",
  !!upperTable && upperTable.every((t) =>
    (t.shelves ?? []).every((s: any) =>
      ["cloud", "platform", "ice"].includes(s.kind))));
// 登りは接触移動の階段ではなく、次階の床まで続く
// アスレ地形そのもの（2026-12-25）
for (let id = 1; id <= 6; id++) {
  const stair = scene.doors.filter((d: any) => d.kind === "stair");
  const climb = (G.CLIMB_ATHLETIC ?? []).find((t: any) => t.floor === id);
  check(`${id}F 登りは次階まで続くアスレ（階段接触移動なし）`,
    stair.length === 0 && !!climb &&
    climb.route[climb.route.length - 1][1] >= 1950,
    `stairDoors=${stair.length} routeEnd=${climb?.route?.at(-1)}`);
}
// ミニマップ/M地図は実地形 solids から作られ登階・4F垂れ壁を含む
{
  const g = makeGame({ techs: ALL });
  for (let id = 1; id <= 6; id++) {
    const terrain = g.miniTerrain(id) as any[];
    const F = FLOOR_Y(id);
    const hasUpper = terrain.some((t: any) => {
      const lx = t.x - OFF(id), h = F - t.y;
      return lx >= 700 && lx < 1350 && h > 1062 && h < 1610 &&
        t.k !== "seal" && t.k !== "ground";
    });
    // 2026-12-28: 1Fの登りは西側で、屋根上（700〜1350、
    // h1062超）に地形が無いこと自体が無駄地形0の証拠。
    // 他階は登り棚・柱が地図に入る
    if (id === 1) {
      const westClimb = terrain.some((t: any) => {
        const lx = t.x - OFF(id), h = F - t.y;
        return lx < 700 && h > 1062 && h < 1950 &&
          t.k !== "seal" && t.k !== "ground";
      });
      check("1F 地図地形に西の登りが入り屋根上は空", westClimb && !hasUpper,
        `terrain=${terrain.length} westClimb=${westClimb} roof=${hasUpper}`);
    } else {
      check(`${id}F 地図地形に登階が相似で入る`, hasUpper,
        `terrain=${terrain.length}`);
    }
  }
  const t4 = g.miniTerrain(4) as any[];
  const F4 = FLOOR_Y(4);
  check("4F 地図地形に垂れ壁と着地棚が入る",
    // fin eased to x500 and the landing shelf widened
    // west to x560 on 2026-12-25 (upper-athletic bugs)
    t4.some((t: any) => t.x - OFF(4) === 500 && F4 - t.y === 1160) &&
    t4.some((t: any) => t.x - OFF(4) === 570 && F4 - t.y === 980));
}

// ---------- 登階を通常装備の実入力で渡る ----------
const FLOOR_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"],
  5: ALL, 6: ALL,
};
function upperPilot(id: number) {
  const def = upperTable?.find((t: any) => t.floor === id);
  const route: [number, number, string?][] = def?.route ?? [[1150, 1062]];
  const g = makeGame({ techs: FLOOR_TECHS[id] });
  const start = id === 5 ? [700, 1480] : [800, 1062];
  const p = place(g, id, start[0] as number, start[1] as number);
  let wi = 0, held = false, dashedWi = -1;
  for (let i = 0; i < 60 * 14; i++) {
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number];
      if (g.grounded &&
          ((Math.abs(p.cx() - wp[0]) < 50 && Math.abs(p.h() - wp[1]) < 75) ||
           (p.cx() > wp[0] + 30 && p.h() > wp[1] - 70))) wi += 1;
      // ロープで経由点の棚より上まで巻き取ったら、
      // 着地しなくても次の経由点へ進む (5F: 1635棚を
      // 通り過ぎて1885棚の下で振れ続けていた)
      else if ((wp as [number, number, string?])[2] === "rope" &&
          p.h() > wp[1] + 80 && Math.abs(p.cx() - wp[0]) < 220)
        wi += 1;
      else break;
    }
    const wp = route[Math.min(wi, route.length - 1)] as
      [number, number, string?];
    const dx = wp[0] - p.cx(), dh = wp[1] - p.h();
    const mode = wp[2] ?? "";
    let jump = false, dash = false, attack = false;
    // 経路の技入力 (2026-12-28: 旧操縦は跳躍と歩行だけで
    // ダッシュ/ロープ入力がなく、6F登り（ダッシュ→
    // ロープ）が操縦できず赤だった。実プレイと同じく
    // その階の技を押す。ロープは6フレームに1回だけ
    // 押し、巻き切ったら離して棚へ跳び移る)
    if (mode === "dash" && g.grounded && dx > 60 && dx < 560 &&
        dashedWi !== wi) {
      dash = true; dashedWi = wi;
    }
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
    // ロープに掛かったら↑押し続けで巻き取る
    if (mode === "rope" && g.ropeAnchor && !attack) jump = true;
    else if (g.grounded && dh > 45 && Math.abs(dx) < 420) jump = true;
    else if (!g.grounded && !g.gliding && dh > 30 && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    // 次階の床の高さまで来たら跳ばず終点へ寄せて降りる
    // (巻き取りの勢いで開口を通り過ぎ、上の階の棚まで
    // 登り続ける操縦にならないように)
    const endWp = route[route.length - 1] as [number, number];
    const atTop = p.h() > endWp[1] - 40;
    if (atTop) jump = false;
    held = jump;
    const dropEast = g.grounded && dh < -70;
    step(g, atTop
      ? { left: p.cx() > endWp[0] + 10, right: p.cx() < endWp[0] - 10,
          jump, dash, attack, down: g.grounded && p.h() > endWp[1] + 40 }
      : { left: !dropEast && dx < -10,
          right: dropEast || dx > 10, jump, dash, attack });
    // 2026-12-28: 成功は経路の終点（1Fは屋根東端、
    // 2〜6Fは次階の床h1950）に着地したこと。旧判定は
    // 屋根東端固定で、次階まで登り切っても赤だった
    const end = route[route.length - 1] as [number, number];
    if (g.grounded && Math.abs(p.cx() - end[0]) < 70 &&
        Math.abs(p.h() - end[1]) <= 84)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()),
        t: Math.round(i / 6) / 10 };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()), t: null };
}
for (let id = 1; id <= 6; id++) {
  const r = upperPilot(id);
  console.log(`${id}F登階`, JSON.stringify(r));
  check(`${id}F 登階を通常装備で登り切れる`, r.ok);
}

// ---------- 4F滑空ゲート両方向 ----------
function glidePilot4(opts: { techs: string[]; glideOff?: boolean;
  maxGear?: boolean; par: { diveTo: number; flareAt: number; airAt: number } }) {
  const g = makeGame({ techs: opts.techs, maxGear: opts.maxGear });
  if (opts.glideOff) g.save.glideAuto = false;
  const p = place(g, 4, 60, 1080);
  const par = opts.par;
  let held = false, maxH = 0;
  for (let i = 0; i < 60 * 10; i++) {
    let jump = false, down = false, left = false, right = true;
    if (g.grounded && p.h() > 1000) jump = false;
    else if (g.grounded && p.h() < 1000) jump = true;
    else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
    else if (!g.grounded && !g.gliding && p.cx() > par.airAt &&
        g.vy > 120 && g.airJumps < g.airJumpMax) jump = !held;
    else if (!g.grounded && !g.gliding &&
        g.airJumps >= g.airJumpMax && g.vy > 140) jump = i % 2 === 0;
    else if (g.gliding) {
      if (p.cx() < 520 && p.h() > par.diveTo) {
        down = g.vy < 650;
        left = p.cx() > 360 && p.cx() < par.flareAt && p.h() > 620;
        right = !left;
      } else if (p.h() < 975) {
        jump = true;
        left = p.cx() > 658; right = p.cx() < 638;
      } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
    }
    held = jump;
    step(g, { left, right, jump, down });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && p.cx() > 590 && Math.abs(p.h() - 980) < 35)
      return { ok: true, x: Math.round(p.cx()), h: Math.round(p.h()),
        maxH: Math.round(maxH), t: Math.round(i / 6) / 10, par };
  }
  return { ok: false, x: Math.round(p.cx()), h: Math.round(p.h()),
    maxH: Math.round(maxH), t: null as number | null, par };
}
{
  const pars: { diveTo: number; flareAt: number; airAt: number }[] = [];
  for (const airAt of [60, 100, 140, 180, 220])
    for (const diveTo of [380, 420, 460, 500])
      for (const flareAt of [380, 430, 480])
        pars.push({ diveTo, flareAt, airAt });
  const normalOk = pars.filter((par) =>
    glidePilot4({ techs: ["double", "triple", "dash", "glide"], par }).ok);
  const maxOk = pars.filter((par) =>
    glidePilot4({ techs: ALL, maxGear: true, par }).ok);
  console.log("4F滑空 pilot変種", JSON.stringify({
    normal: `${normalOk.length}/${pars.length}`,
    maxGear: `${maxOk.length}/${pars.length}`,
    first: normalOk[0] ?? null }));
  check("4F 滑空あり通常装備で着地棚980へ到達（複数変種）",
    normalOk.length >= 8, `${normalOk.length}/${pars.length}`);
  check("4F 滑空あり最大装備でも到達", maxOk.length >= 4,
    `${maxOk.length}/${pars.length}`);
  const par = (normalOk[0] ?? pars[0]) as typeof pars[number];
  const off = glidePilot4({ techs: ALL, glideOff: true, maxGear: true, par });
  const noTech = glidePilot4({
    techs: ["double", "triple", "dash"], maxGear: true, par });
  console.log("4F滑空なし pilot", JSON.stringify({ off, noTech }));
  check("4F 滑空OFFでは着地棚へ未到達", !off.ok);
  check("4F 滑空なしでは着地棚へ未到達", !noTech.ok);
  // 技なし側の反証: その階で持つ技（滑空購入前）+最大装備
  const no = beam({ floor: 4, techs: ["double", "triple", "dash"],
    sx: 60, sh: 1080, gx: 668, gh: 980, boundMaxH: 1900, boundMaxCx: 740 });
  console.log("4F滑空なし beam", JSON.stringify(no));
  check("4F 滑空なし（他技・最大装備）beam未到達", !no.found,
    `closest=${no.closest}`);
  // 発射棚へ通常装備で上がれる（進行不能なし）: 620棚→動く雲→1080棚
  const g = makeGame({ techs: ["double", "triple", "dash", "glide"] });
  const p = place(g, 4, 89, 620);
  let reached = false, held = false;
  for (let i = 0; i < 60 * 14; i++) {
    const tx = p.h() < 900 ? 89 : 64;
    const th = p.h() < 740 ? 800 : 1080;
    const dh = th - p.h();
    let jump = false;
    if (g.grounded && dh > 45) jump = true;
    else if (!g.grounded && dh > 30 && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    held = jump;
    step(g, { left: p.cx() > tx + 10, right: p.cx() < tx - 10, jump });
    if (g.grounded && Math.abs(p.h() - 1080) < 35 && p.cx() < 130) {
      reached = true; break;
    }
  }
  console.log("4F発射棚", JSON.stringify({
    reached, x: Math.round(p.cx()), h: Math.round(p.h()) }));
  check("4F 発射棚1080へ通常装備で上がれる", reached);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
