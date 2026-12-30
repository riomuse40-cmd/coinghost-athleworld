// 上階への登りアスレと右端探索地形の作り直し
// (2026-12-25, SPEC-2026-12-24.2, packet
// main-terrain-rebuild-2026-12-25)。
// 階段接触の移動・誘導札・旗表示が無く、全階で登りアスレを
// 物理的に登って次階の床へ着地でき、技なし・対象技OFF・
// 最大装備では登り入口の技ゲートを越えられず、右端探索に
// 分岐・報酬・帰り道があり (偽壁の隠し部屋は2026-12-27全廃)、足場の見た目と判定が
// 一致し、低FPSでも壁をすり抜けないことを、出荷Gameの
// 実物理への実キー駆動と実シーン幾何で直接判定する。
//
//   bun sim/main-terrain-rebuild-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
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
const src = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const scene = G.buildWorld();
const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
};
const GATE_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide", 5: "rope", 6: "dash",
};

// ---------- 誘導札・旗・階段移動の不在 ----------
const stairs = scene.doors.filter((d: any) => d.kind === "stair");
check("階段接触で移動する扉が無い", stairs.length === 0,
  `stair doors=${stairs.length}`);
check("旗表示の描画呼び出しが無い",
  !src.includes('drawGoalFlag(cs.goalX') && !src.includes('"ゴール")'),
  "drawGoalFlag call / ゴール label");
check("技名の誘導札描画が無い",
  !src.includes("drawTextSign(this.iconLabel") &&
  !src.includes("drawImage(this.iconSprite(s.icon)"),
  "icon sign / carving draw");
check("登り・探索の看板が無い", scene.signs.length === 0,
  `signs=${scene.signs.length}`);

// ---------- 登り地形表: 階ごとの区間と次階到達点 ----------
const climb = G.CLIMB_ATHLETIC as any[] | undefined;
check("登り地形表 CLIMB_ATHLETIC がある（1〜6階）",
  Array.isArray(climb) && climb.length === 6,
  climb ? climb.map((t) => `${t.floor}F:${t.sections}区間`).join(" ") : "なし");
if (climb) {
  // 前提更新 (main-sim-reds-after-fork-2026-12-27):
  // 旧判定は区間数の設計値 3/4/4/5/5/6 を守っていたが、
  // 2026-12-27の登り作り替えで全階3区間・階ごとに棚の
  // 位置/幅/高さと横移動の形を変える設計になった
  // (ユーザー判定「上階の登りが楽しくない・その階の
  // 身体能力強化を使わせろ」への対応)。区間数の数値
  // 自体は仕様ではなく、守るべきは「単調な繰り返しで
  // なく、その階の技を使う登りが実在すること」。
  // 置き換え判定は旧判定より厳しい: sections欄の値
  // だけでなく実経路 (route) の経由点数・経路の形の
  // 階ごとの相違・その階のゲート技の区間実在まで
  // 要求する (旧判定はsections欄が合えば経路が
  // 空でも通った)。
  const climbShapeOk = (t: any) =>
    t.sections >= 3 &&
    Array.isArray(t.route) && t.route.length >= 8 &&
    t.route.some((w: any) =>
      typeof w[2] === "string" &&
      w[2].startsWith(GATE_TECH[t.floor] as string));
  check("登りが全階3区間以上・経由点8以上・その階の技区間あり",
    climb.every(climbShapeOk),
    climb.map((t) =>
      `${t.floor}F:${t.sections}区間/経由${t.route.length}`).join(" "));
  check("登り経路の形が階ごとに違う",
    new Set(climb.map((t) => JSON.stringify(t.route))).size === 6);
  // わざと壊した入力が赤になること: 区間不足・経由点
  // 不足・技区間なしの登り表は上の述語で必ず落ちる
  check("壊した入力: 区間/経由点/技区間を欠く登り表は判定で落ちる",
    !climbShapeOk({ floor: 1, sections: 2,
      route: climb[0].route }) &&
    !climbShapeOk({ floor: 1, sections: 3,
      route: climb[0].route.slice(0, 4) }) &&
    !climbShapeOk({ floor: 1, sections: 3,
      route: climb[0].route.map(
        (w: any) => [w[0], w[1]]) }),
    "3種とも不合格");
  check("登り方（move）が階ごとに違う",
    new Set(climb.map((t) => t.move)).size === 6);
  check("登り棚の形が階ごとに違う",
    new Set(climb.map((t) =>
      t.shelves.map((s: any) => `${s.x}:${s.h}:${s.w}:${s.kind}`).join("|"))).size === 6);
  // 次階の床（h1950）へ届く棚が登りの最後にある
  for (const t of climb) {
    const top = Math.max(...t.shelves.map((s: any) => s.h));
    check(`${t.floor}F 登りが次階の床の高さまで続く`,
      top >= 1780 && t.route[t.route.length - 1][1] >= 1950,
      `topShelf=${top} routeEnd=${JSON.stringify(t.route[t.route.length - 1])}`);
  }
}

// ---------- 工房ギャラリーの連続性（足場が途切れて見えない） ----------
for (let id = 1; id <= 7; id++) {
  const F = FLOOR_Y(id);
  const segs = scene.solids
    .filter((s: any) => Math.abs(F - s.y - 285) < 2 &&
      s.x - OFF(id) >= -60 && s.x - OFF(id) < 736)
    .map((s: any) => [s.x - OFF(id), s.x - OFF(id) + s.w] as [number, number])
    .sort((a: any, b: any) => a[0] - b[0]);
  let gap = 0, cover = segs.length ? (segs[0] as any)[1] : 0;
  for (const [x0, x1] of segs.slice(1)) {
    gap = Math.max(gap, x0 - cover); cover = Math.max(cover, x1);
  }
  check(`${id}F 工房ギャラリーに隙間がない`, segs.length > 0 && gap <= 0,
    `segs=${segs.map((s: any) => s.join("..")).join(",")} maxGap=${gap}`);
}
// 地面の描画が判定箱の上へはみ出さない
check("地面の上面描画が判定と一致する（s.y-8 のはみ出しなし）",
  !src.includes("ctx.fillRect(gx0, s.y - 8,"));
// 一方向棚の下向き三角印は2026-12-25の動画判定で
// 「意味のない飾り」として削除した（薄い棚の形で読む）
check("一方向棚の下に三角印がない",
  !src.includes("drawDropMarks"));

// ---------- 右端探索: 分岐・報酬・帰り道 (偽壁なし) ----------
for (let id = 1; id <= 8; id++) {
  const F = FLOOR_Y(id);
  const S = OFF(id) + (id === 1 ? 1960 : 2600);
  const terrain = G.exploreTerrainOf(id);
  const shelves = terrain.shelves as any[];
  // upper/lower routes include the section branch and
  // dead-end shelves (2026-12-26: the branch forks are
  // the upper route; terrain shelves alone undercount)
  const routeShelves = [...shelves,
    ...G.EXPLORE_SECTIONS.filter((x: any) => x.floor === id)
      .flatMap((x: any) => [...x.branch, ...x.deadEnd])];
  const upper = routeShelves.filter((s) => s[1] >= 500);
  const lower = routeShelves.filter((s) => s[1] < 500);
  const rewards = scene.rewards.filter((r: any) =>
    r.x >= S && r.x < S + G.EXPLORE_W && Math.abs(r.y - F) < 1300);
  const fake = scene.fakeWalls.filter((w: any) =>
    w.x >= S && w.x < S + G.EXPLORE_W && Math.abs(w.y + w.h - F) < 1300);
  // 帰り道: 地面が探索全幅に途切れなくある
  const grounds = scene.solids
    .filter((s: any) => s.kind === "ground" && Math.abs(s.y - F) < 2 &&
      s.x + s.w > S && s.x < S + G.EXPLORE_W)
    .map((s: any) => [Math.max(s.x, S), Math.min(s.x + s.w, S + G.EXPLORE_W)] as [number, number])
    .sort((a: any, b: any) => a[0] - b[0]);
  let cover = S, groundGap = 0;
  for (const [x0, x1] of grounds) {
    if (x0 > cover) groundGap = Math.max(groundGap, x0 - cover);
    cover = Math.max(cover, x1);
  }
  // 登り口の雲棚（次階床と面一）だけは地面の代わりに歩ける
  const cloudCover = scene.solids.some((s: any) =>
    s.kind === "cloud" && s.oneWay && Math.abs(s.y - F) < 2 && s.w >= 120);
  check(`${id}F 右端探索に上回り・下回り・報酬・帰り道があり偽壁がない`,
    upper.length >= 8 && lower.length >= 8 && fake.length === 0 &&
    rewards.length >= 3 && (groundGap === 0 || cloudCover),
    `upper=${upper.length} lower=${lower.length} fake=${fake.length} rewards=${rewards.length} groundGap=${groundGap}`);
  // 探索棚同士が重なって団子になっていない
  let overlaps = 0;
  for (let i = 0; i < shelves.length; i++)
    for (let j = i + 1; j < shelves.length; j++) {
      const a = shelves[i], b = shelves[j];
      if (Math.abs(a[1] - b[1]) < 24 && a[0] < b[0] + b[2] && b[0] < a[0] + a[2])
        overlaps += 1;
    }
  check(`${id}F 探索棚が重なっていない`, overlaps === 0, `overlaps=${overlaps}`);
}
// 報酬はその階の身体強化の強化まで（最強級でない）
check("探索報酬が身体強化の範囲内",
  G.EXPLORE_REWARDS.every((r: any) =>
    r.tier !== 2 || r.kind === "weapon" ||
    ["double", "triple", "dash", "glide", "rope"].includes(r.tech)));

// ---------- 実入力の土台 ----------
function makeGame(opts: { techs?: string[]; techOff?: string[]; maxGear?: boolean } = {}) {
  const save = G.defaultSave();
  save.quality = "normal";
  save.muted = true;
  for (const t of opts.techs ?? []) save.upgrades[t] = 1;
  save.techOff = opts.techOff ?? [];
  if (save.techOff.includes("glide")) save.glideAuto = false;
  if (opts.maxGear) {
    save.hat = "pirate"; save.outfit = "ninja"; save.effect = "crownlight";
    save.ownedHats = ["pirate"]; save.ownedOutfits = ["ninja"];
    save.ownedEffects = ["crownlight"];
  }
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
function step(g: any, inp: Partial<Record<string, boolean>>, dt = 1 / 60) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, ...inp };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  if (next.attack && !prev.attack) g.tryFire?.();
  g.update(dt);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor), h: () => F - (g.py + 44) };
}

// ---------- 探索の身体強化報酬を取得できる ----------
for (let id = 1; id <= 8; id++) {
  const def = G.EXPLORE_REWARDS.find(
    (d: any) => d.floor === id && d.tier === 2);
  const rw = scene.rewards.find((r: any) => r.id === def.id);
  const g = makeGame({ techs: FLOOR_TECHS[Math.min(id,6)] });
  g.state = "play"; g.activeCourseId = 0;
  g.px = rw.x - 17; g.py = rw.y - 44;
  g.vx = 0; g.vy = 0; g.grounded = true;
  g.camX = g.px - 300; g.camY = g.py - 400; g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  for (let i = 0; i < 90; i++) step(g, {});
  check(`${id}F 探索の身体強化報酬を取得できる`,
    g.save.exploreRewards.includes(def.id),
    `${def.name} ${def.desc}`);
}

// ---------- 登り入口から次階到達まで実キー駆動 ----------
// 操縦は2026-12-27の登り作り替え (階ごとに棚配置と
// 横移動の形が違う) に対応した
// main-map-fullscreen-door-climb sim の実キー操縦と
// 同じ操作系に揃えた (main-sim-reds-after-fork)。
// 到達条件は不変: 40秒以内に次階の床 h>=1920 へ
// 接地し、移動 (teleport) 0回。旧操縦は1F西向き
// 二段ジャンプ区間と6F真上ロープ区間で循環した
// (実測: 1F maxH1566 wp7/10、6F maxH1848 wp6/8。
// 同じ登りを作り替え対応操縦では1F 9.2秒・6F 8.9秒
// で登り切れることを別simで実測済み = 本体不具合
// ではなく検査側操縦の陳腐化)。
function climbPilot(id: number) {
  const def = climb?.find((t: any) => t.floor === id);
  if (!def) return { ok: false, detail: "登り表なし" };
  const g = makeGame({ techs: FLOOR_TECHS[id] });
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const route: [number, number, string?][] = def.route;
  const start = route[0] as [number, number];
  const p = place(g, id, start[0], start[1]);
  let wi = 1, held = false, maxH = 0, teleports = 0, dashedWi = -1;
  let prevX = g.px, prevY = g.py, wasAnchored = false;
  for (let i = 0; i < 60 * 40; i++) {
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number];
      if (g.grounded &&
          ((Math.abs(p.cx() - wp[0]) < 55 && Math.abs(p.h() - wp[1]) < 80) ||
           (Math.abs(p.h() - wp[1]) < 35 && Math.abs(p.cx() - wp[0]) < 230) ||
           (p.h() > wp[1] - 60 && Math.abs(p.cx() - wp[0]) < 130))) wi += 1;
      else break;
    }
    // 落下したら経由点を1つ戻して登り直す (実プレイの
    // やり直しと同じ。戻さないと届かない高さの経由点を
    // 狙い続けて循環する)
    if (g.grounded && wi > 0) {
      const prev = route[wi - 1] as [number, number];
      if (p.h() < prev[1] - 170 ||
          (Math.abs(p.cx() - prev[0]) > 260 && p.h() <= prev[1] + 10 &&
           (route[wi] as [number, number])[1] > p.h() + 200))
        wi -= 1;
    }
    const wp = route[Math.min(wi, route.length - 1)] as [number, number, string?];
    const dx = wp[0] - p.cx(), dh = wp[1] - p.h();
    if (g.grounded && (dx > 560 || p.cx() < wp[0] - 340)) dashedWi = -1;
    let jump = false, dash = false, attack = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (dh > 200 && p.cx() > wp[0] + 20) right = false;
    const mode = wp[2] ?? "";
    if (mode === "dash" && g.grounded && dx > 60 &&
        dx < 560 && dashedWi !== wi) { dash = true; dashedWi = wi; }
    if (mode === "double") {
      // 1F: 石棚を西へ跳び移る二段ジャンプ区間。高い
      // 棚へは真下から跳び、空中ジャンプは棚の西端を
      // 越える前に使う
      left = dx < -10; right = dx > 10;
      if (g.grounded && dh > 45 &&
          (wp[1] <= 1500 || p.cx() < wp[0] + 420)) jump = true;
      else if (!g.grounded && dh > 24 && g.vy > -60 &&
          (wp[1] > 1500 ? p.cx() < wp[0] + 80 : p.cx() < wp[0] + 280 || dh < 140) &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    }
    if (mode === "rope") {
      // 真上ロープ: 横キーを離して↑を押し続け、巻き
      // 上げて棚の高さ近くで離し、空中ジャンプで乗る
      left = false; right = false; jump = true;
      if (!g.grounded && !g.ropeAnchor && g.vy > -80 &&
          p.h() < wp[1] - 40)
        attack = i % 6 === 0;
      if (g.ropeAnchor &&
          (g.ropeLen <= 90 || p.h() > wp[1] - 95))
        attack = i % 6 === 3;
      if (!g.grounded && !g.ropeAnchor &&
          (p.h() > wp[1] + 20 || Math.abs(dx) > 160)) {
        // 棚の上を越えた・横へ行き過ぎたら経由点へ戻る
        // (↑押し続けの滑空で東へ流れ続けない)
        right = dx > 10; left = dx < -40; jump = false;
        down = p.h() > wp[1] + 20;
      }
    }
    if (g.ropeAnchor && mode !== "rope" && mode !== "chimney5")
      attack = i % 6 === 0;
    if ((mode === "rope" || mode === "chimney5") &&
        wasAnchored && !g.ropeAnchor)
      jump = !held;
    wasAnchored = !!g.ropeAnchor;
    if (mode === "chimney5") {
      // rope chimney: throw, hold jump to climb, re-throw
      // higher, settle on the top shelf.
      // 2026-12-26 追随 (main-existing-reds): 壁キックが
      // 「三段使い切り＋壁接触＋跳ぶ押し直し」だけに
      // なったため、押し続けでは煙突上端から棚へ移れない。
      // 実プレイと同じく上端で離して押し直す操作を
      // main-upper-athletic-bugs sim と揃えた。地形・
      // 到達条件・技ゲートは無変更で、技なし/OFF側の
      // gateAttempt もそのまま残す。
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 45 && p.h() < wp[1] - 120) {
          attack = true; jump = false;
        } else if (p.h() > wp[1] - 90) jump = !held;
      } else if (g.grounded && p.h() < wp[1] - 60) jump = true;
      else if (!g.grounded && g.vy > -80) attack = true;
    }
    if (mode === "glide" && !g.grounded && g.airJumps >= g.airJumpMax) jump = true;
    if (mode === "glide4") {
      // 4F: run east off the launch shelf, spend air jumps,
      // glide, dive under the fin, flare onto the landing
      if (!g.grounded && !g.gliding && g.vy > 120 &&
          p.h() < 1125 && p.cx() > 60 && g.airJumps < g.airJumpMax)
        jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 160) jump = !held;
      else if (g.gliding) {
        // fin eased to x500 / underside h560 and the
        // landing widened west to x560 on 2026-12-25
        down = p.cx() < 490 ? p.h() > 460 : false;
        if (p.cx() >= 490) jump = p.cx() < 620 && p.h() < 992 && !down;
      }
    }
    if (mode === "dive" && !g.grounded) down = true;
    // 汎用跳躍: 専用操縦のある区間 (double/rope) では
    // 上書きしない (ropeは↑押し続けで巻き上げるため
    // 汎用の押し直しが入ると登れない)
    if (mode !== "double" && mode !== "rope") {
      // 5F入口の休み雲2枚 (2026-12-30経路へ追加) は
      // 同じ高さで126px空く。実プレイと同じく跳んで渡る
      if (id === 5 && wi === 1 && g.grounded &&
          Math.abs(dh) < 10 && dx > 60) jump = true;
      else if (g.grounded && dh > 40 && Math.abs(dx) < 460) jump = true;
      else if (!g.grounded && !g.gliding && dh > 24 && g.vy > -60 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150 && dh > 0)
        jump = true;
    }
    held = jump;
    step(g, { left: mode === "glide4" ? p.cx() > 658 && p.cx() >= 490 : left,
      right: mode === "glide4" ? !(p.cx() > 658 && p.cx() >= 490) : right,
      jump, dash, attack, down });
    if (Math.abs(g.px - prevX) > 260 || Math.abs(g.py - prevY) > 260)
      teleports += 1;
    prevX = g.px; prevY = g.py;
    maxH = Math.max(maxH, p.h());
    // 次階の床（h1950）か、そのギャラリー（h1950+285）に接地
    if (g.grounded && p.h() >= 1920) {
      return { ok: teleports === 0, detail:
        `到達 h=${Math.round(p.h())} cx=${Math.round(p.cx())} district=${g.districtId} teleports=${teleports} frames=${i}` };
    }
  }
  return { ok: false, detail:
    `未到達 maxH=${Math.round(maxH)} cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}` };
}
if (climb) for (let id = 1; id <= 6; id++) {
  const r = climbPilot(id);
  check(`${id}F 登り入口から次階の床へ実キーで到達（移動なし）`, r.ok, r.detail);
}

// ---------- 技ゲート: 技なし・OFF・最大装備では入口を越えられない ----------
// 入口ゲート棚（登り表の gateH）へ、最大装備+他全技で
// 壁キック繰り返しを含め届かないことを高さ上限で判定する。
// 実物理の到達高さは入口足場から跳び続けて測る。
function gateAttempt(id: number, techs: string[], techOff: string[] = []) {
  const def = climb?.find((t: any) => t.floor === id);
  const g = makeGame({ techs, techOff, maxGear: true });
  const entry = def.route[0] as [number, number];
  const gate = def.gate as [number, number];
  const p = place(g, id, entry[0], entry[1]);
  let maxH = p.h(), held = false, reached = false;
  // 入口からゲート地点へ跳び続け、壁キック・ダッシュ・
  // ロープも試す（12秒）。ゲート棚に接地したら到達。
  for (let i = 0; i < 60 * 12; i++) {
    const dx = gate[0] - p.cx();
    let jump = false;
    if (g.grounded) jump = true;
    else if (!g.gliding && g.vy > -60 && g.airJumps < g.airJumpMax) jump = !held;
    else if (held && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: dx < -10, right: dx > 10, jump,
      dash: i % 90 === 0, attack: i % 120 === 0 });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && Math.abs(p.cx() - gate[0]) < 75 &&
        Math.abs(p.h() - gate[1]) < 45) reached = true;
    if (p.cx() < -900 || p.cx() > 1800 || p.h() < -200) break;
  }
  return { reached, maxH };
}
if (climb) for (let id = 1; id <= 6; id++) {
  const def = climb.find((t: any) => t.floor === id);
  const gate = GATE_TECH[id] as string;
  const heldBefore = (FLOOR_TECHS[id] as string[]).filter((t) => t !== gate);
  const no = gateAttempt(id, heldBefore);
  const off = gateAttempt(id, FLOOR_TECHS[id] as string[], [gate]);
  check(`${id}F 技なし・最大装備で登り入口ゲートを越えられない`,
    !no.reached, `maxH=${Math.round(no.maxH)} gate=${JSON.stringify(def.gate)}`);
  check(`${id}F 対象技OFF・最大装備で登り入口ゲートを越えられない`,
    !off.reached, `maxH=${Math.round(off.maxH)} gate=${JSON.stringify(def.gate)}`);
}

// ---------- 壁貫通: 低FPS（20fps相当）で壁へ押し続けても入り込まない ----------
{
  const g = makeGame({ techs: ALL });
  // 1F 封印東壁（x1616..1638）の東面へ西向きに押し付ける
  const p = place(g, 1, 1700, 0);
  let maxPen = 0;
  for (let i = 0; i < 20 * 6; i++) {
    step(g, { left: true, jump: i % 20 === 0, dash: i % 40 === 0 }, 1 / 20);
    if (p.h() < 1000) maxPen = Math.max(maxPen, 1638 - (p.cx() - 17));
  }
  check("低FPSでも封印壁へ体が入り込まない", maxPen <= 1,
    `maxPen=${maxPen.toFixed(2)} cx=${Math.round(p.cx())} h=${Math.round(p.h())}`);
}
// 探索の柱は結晶廃止 (2026-12-26) と無駄地形検査
// (2026-12-27) で全削除。代わりに5F課程の西壁へ
// 低FPSで押し付けても入り込まないことを見る。
{
  const g = makeGame({ techs: ALL });
  check("探索の浮き柱は全階0件",
    [1,2,3,4,5,6,7,8].every((id) =>
      G.exploreTerrainOf(id).pillars.length === 0));
  const p = place(g, 5, 1500, 0);
  let maxPen = 0;
  for (let i = 0; i < 20 * 6; i++) {
    step(g, { right: true, jump: i % 20 === 10, dash: i % 40 === 0 }, 1 / 20);
    if (p.h() < 1062) maxPen = Math.max(maxPen, p.cx() + 17 - 1616);
  }
  check("低FPSでも結界の東壁へ体が入り込まない", maxPen <= 1,
    `maxPen=${maxPen.toFixed(2)} cx=${Math.round(p.cx())}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
