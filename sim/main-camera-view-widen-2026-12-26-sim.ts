// 視点（見える範囲）を2026-12-24 19:59画面くらい広げる
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-camera-view-widen-2026-12-26)。
// ユーザー判定「変わってないじゃん」「全く変わってない
// よ」「前はこれ（12月24日画面）」「ただ改悪はしないで
// ね（前のはまだバグがある）」。758相当への復元では
// ユーザーの画面で変わって見えなかった。試し跳びの庭の
// 札は現在の約6割、工房の品4件と入口が一画面に見える
// 広さ（見える幅1200前後）へ広げ、全階で一定にする。
// 透明化・壁の向こう表示・カメラ跳び・揺れは戻さない:
// 見える幅が結界内の区画幅902を超える分は、壁の向こう
// を不透明な壁面で覆い、映さない。
//
// 是正前の実測 (このsimの測定コード、2026-12-26):
//   1280x800 倍率1.689 見える幅758 狐74.3px (FAIL)
//   1366x640 倍率1.800 見える幅758 狐79.2px (FAIL)
//   390x844  倍率0.672 見える幅580 狐29.6px (FAIL)
//   試し跳びの庭の札の前では工房の品2件しか見えない
// 是正後: 通常幅で見える幅1150〜1250・狐45px前後、
// 390幅でも見える幅580より広く、全階倍率変動0。
//
//   bun sim/main-camera-view-widen-2026-12-26-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];

// ---------- 倍率そのもの: 見える範囲が12月24日画面くらい ----------
// [cssW, cssH, 見える幅の下限, 見える幅の上限, 狐の高さの上限]
const SIZES: [number, number, number, number, number][] = [
  [1280, 800, 1150, 1250, 52],
  [1366, 640, 1150, 1250, 56],
  [1920, 1080, 1150, 1250, 76],
  [1024, 768, 950, 1250, 50],
  [780, 590, 1150, 1250, 44], // 2026-12-26 ユーザーの画面: 通常幅は1240一定
  [390, 844, 620, 780, 29],
  [390, 590, 620, 780, 29],
];
for (const [w, h, viewMin, viewMax, foxMax] of SIZES) {
  const scales = [758, 902, 984, 2600, 23400].map(
    (cw) => G.cameraViewScale(w, h, cw));
  const s = scales[0] as number;
  const viewW = w / s, foxH = 44 * s;
  console.log(`視点 ${w}x${h}`, JSON.stringify({
    scale: Math.round(s * 1000) / 1000,
    viewW: Math.round(viewW), viewH: Math.round(h / s),
    foxH: Math.round(foxH * 10) / 10 }));
  check(`${w}x${h}: 区画幅によらず倍率一定`,
    scales.every((v: number) => v === s),
    `倍率=${scales.map((v: number) => v.toFixed(3)).join("/")}`);
  check(`${w}x${h}: 見える幅が${viewMin}〜${viewMax}相当`,
    viewW >= viewMin && viewW <= viewMax,
    `見える幅=${Math.round(viewW)}`);
  check(`${w}x${h}: 狐が目に見えて小さい`,
    foxH <= foxMax, `狐の高さ=${foxH.toFixed(1)}px 上限=${foxMax}px`);
}

// ---------- 全階・登り途中と壁際で実効倍率変動0・狐が隠れない ----------
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 195; g.camY = g.py - 500;
  g.camLimitL = NaN; g.camSeat = -1;
  g.lastSafe = { x: g.px, y: g.py };
}
function settledAt(floor: number, cx: number, h: number,
  cssW: number, cssH: number) {
  const g: any = makeGame(ALL);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, floor, cx, h);
  for (let i = 0; i < 240; i++) { g.frameDt = 1 / 60; g.draw(); }
  return g;
}
for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  const seen: string[] = [];
  let sMin = 9, sMax = 0, seatOk = true, seatDetail = "";
  for (let id = 1; id <= 6; id++) {
    const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
    const wp = def.route[Math.floor(def.route.length / 2)];
    for (const [cx, h, where] of
      [[wp[0], wp[1], "登り途中"], [700, 0, "壁際"],
       [356, 0, "工房"], [1100, 0, "結界内"]] as [number, number, string][]) {
      const g = settledAt(id, cx, h, cssW, cssH);
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      sMin = Math.min(sMin, g.camScaleCur);
      sMax = Math.max(sMax, g.camScaleCur);
      seen.push(`${id}F${where} sx=${sx.toFixed(2)} sy=${sy.toFixed(2)}`);
      if (!(sx > 0.02 && sx < 0.98 && sy > 0.2 && sy < 0.88)) {
        seatOk = false;
        seatDetail += ` ${id}F${where} sx=${sx.toFixed(2)} sy=${sy.toFixed(2)}`;
      }
    }
  }
  console.log(label, seen.join(" / "));
  check(`${label}: 全階・登り途中と壁際で実効倍率の変動0`,
    sMax - sMin === 0,
    `倍率=${sMin.toFixed(3)}..${sMax.toFixed(3)}`);
  check(`${label}: 狐が画面端へ押し込まれない`,
    seatOk, seatDetail || "全地点で画面内側");
}

// ---------- 工房の品4件と試し跳びの庭の札が一画面に見える ----------
// 1F下段4件 (中心1712/1832/1952/2072、札は中心±56) と
// 試し跳びの庭の入口 (x1500、札は±90)。狐が札の前
// (cx=100) でも工房の入口 (cx=356) でも、通常幅では
// 全部が画面内に収まること。
for (const cx of [100, 356]) {
  const g = settledAt(1, cx, 0, 1280, 800);
  const lower = g.scene.blocks.filter(
    (b: any) => Math.abs(b.y - (700 - 148)) < 2 &&
      b.x > OFF(1) && b.x < OFF(1) + 760);
  const inView = lower.filter((b: any) =>
    b.x + 26 - 56 >= g.camX && b.x + 26 + 56 <= g.camX + g.viewW);
  const doorIn = 1500 - 90 >= g.camX && 1500 + 90 <= g.camX + g.viewW;
  console.log(`工房一画面 cx=${cx}`, JSON.stringify({
    camX: Math.round(g.camX), viewW: Math.round(g.viewW),
    lower: lower.length, inView: inView.length, doorIn }));
  check(`通常幅cx=${cx}: 工房の品4件が一画面に見える`,
    lower.length === 4 && inView.length === 4,
    `見える品=${inView.length}/4 camX=${Math.round(g.camX)} 見える幅=${Math.round(g.viewW)}`);
  check(`通常幅cx=${cx}: 試し跳びの庭の札も同じ画面に見える`,
    doorIn, `札=1410..1590 画面=${Math.round(g.camX)}..${Math.round(g.camX + g.viewW)}`);
}

// ---------- 工房上段の価格札が切れない ----------
// 上段ブロック (y=F-428) の札は cardTop=y-88 付近から
// 高さ約140、価格札はその下部。地面・画廊のどちらでも
// 札が画面上端で半分だけ見える状態にならないこと
// （完全に出るか、札の上端が画面内に入る）。
for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  for (const [cx, h, where] of
    [[356, 0, "工房地面"], [356, 285, "工房画廊"]] as const) {
    const g = settledAt(1, cx, h, cssW, cssH);
    const upper = g.scene.blocks.filter(
      (b: any) => Math.abs(b.y - (700 - 428)) < 2 &&
        b.x > OFF(1) && b.x < OFF(1) + 760);
    let ok = upper.length > 0, detail = `上段=${upper.length}個`;
    for (const b of upper) {
      const top = (b.y - 88 - g.camY) * g.camScaleCur;
      const bottom = top + 140 * g.camScaleCur;
      const fullyOut = bottom <= 0;
      const fullyIn = top >= -2 && bottom <= cssH;
      if (!fullyOut && !fullyIn) {
        ok = false;
        detail += ` ${b.kind} top=${Math.round(top)} bottom=${Math.round(bottom)}`;
      }
    }
    check(`${label}${where}: 上段の価格札が切れない`, ok, detail);
  }
}

// ---------- 結界内: 見える幅が区画より広くても壁の向こうを映さない ----------
// 結界内区画は幅902。見える幅1200では左右へはみ出す分を
// 不透明な壁面 (sealMaskRects) で覆い、壁の向こうの
// 工房・東の部屋を映さない。狐自身は覆われない。
{
  const g = settledAt(1, 1100, 0, 1280, 800);
  const bounds = G.cameraCompartmentBounds({
    districtId: 1, px: g.px, py: g.py,
    inArena: false, inPractice: false,
  });
  const spillL = Math.max(0, bounds.x0 - g.camX);
  const spillR = Math.max(0, g.camX + g.viewW - bounds.x1);
  const rects = typeof G.sealMaskRects === "function"
    ? G.sealMaskRects(bounds, g.camX, g.camY, g.viewW, g.viewH, 700 - 220)
    : [];
  const coverL = rects.some((r: any) =>
    r.x <= g.camX + 1 && r.x + r.w >= bounds.x0 - 1 &&
    r.y <= g.camY + 1 && r.y + r.h >= 700 - 220 - 1);
  const coverR = rects.some((r: any) =>
    r.x <= bounds.x1 + 1 && r.x + r.w >= g.camX + g.viewW - 1 &&
    r.y <= g.camY + 1 && r.y + r.h >= g.camY + g.viewH - 1);
  const foxCovered = rects.some((r: any) =>
    g.px + 17 > r.x && g.px + 17 < r.x + r.w &&
    g.py + 22 > r.y && g.py + 22 < r.y + r.h);
  console.log("結界内", JSON.stringify({
    camX: Math.round(g.camX), viewW: Math.round(g.viewW),
    bounds: [bounds.x0, bounds.x1],
    spill: [Math.round(spillL), Math.round(spillR)],
    rects: rects.length }));
  check("結界内: はみ出し分が壁面で覆われ壁の向こうが見えない",
    (spillL <= 1 || coverL) && (spillR <= 1 || coverR) &&
      typeof G.sealMaskRects === "function",
    `はみ出し左=${Math.round(spillL)} 右=${Math.round(spillR)} 壁面=${rects.length}件`);
  check("結界内: 狐自身は壁面に覆われない", !foxCovered,
    `狐cx=${Math.round(g.px + 17)}`);
  // 390幅は見える幅680で区画902に収まる: 壁面は出ない
  const gp = settledAt(1, 1100, 0, 390, 844);
  const bp = G.cameraCompartmentBounds({
    districtId: 1, px: gp.px, py: gp.py,
    inArena: false, inPractice: false,
  });
  const rectsP = typeof G.sealMaskRects === "function"
    ? G.sealMaskRects(bp, gp.camX, gp.camY, gp.viewW, gp.viewH, 700 - 220)
    : [{}];
  check("390幅結界内: 画面が区画に収まり壁面が出ない",
    gp.camX >= bp.x0 - 1 && gp.camX + gp.viewW <= bp.x1 + 1 &&
      rectsP.length === 0,
    `画面=${Math.round(gp.camX)}..${Math.round(gp.camX + gp.viewW)} 区画=${bp.x0}..${bp.x1}`);
}

// ---------- 実入力: 工房から結界へ入って壁際まで、跳ばず揺れない ----------
{
  const g: any = makeGame(["double"]);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1];
  g.save.discovered = [1, 2];
  place(g, 1, 356, 0);
  let maxExcess = 0, foxOff = 0, beyond = 0;
  let prev: [number, number, number, number] | null = null;
  for (let i = 0; i < 60 * 30; i++) {
    step(g, { right: true });
    g.frameDt = 1 / 60; g.draw();
    const cx = g.px + 17 - OFF(1);
    if (i > 40) {
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      if (sx < -0.001 || sx > 1.001 || sy < -0.001 || sy > 1.001)
        foxOff++;
      if (prev) {
        const excess = Math.max(
          Math.abs(g.camX - prev[0]) - Math.abs(g.px + 17 - prev[2]),
          Math.abs(g.camY - prev[1]) - Math.abs(g.py + 22 - prev[3]));
        if (Math.hypot(g.px + 17 - prev[2], g.py + 22 - prev[3]) <= 120)
          maxExcess = Math.max(maxExcess, excess);
      }
      // 壁の向こうが見える幅: 区画からはみ出して壁面で
      // 覆われていない分 (入口の開口の下は除く)
      const bounds = G.cameraCompartmentBounds({
        districtId: g.districtId, px: g.px, py: g.py,
        inArena: false, inPractice: false,
      });
      const rects = typeof G.sealMaskRects === "function"
        ? G.sealMaskRects(bounds, g.camX, g.camY, g.viewW, g.viewH,
            FLOOR_Y(g.districtId) - 220)
        : [];
      const covered = (x0: number, x1: number) =>
        rects.some((r: any) => r.x <= x0 + 1 && r.x + r.w >= x1 - 1);
      if (bounds.sealL && g.camX < bounds.x0 - 1 &&
          !covered(g.camX, bounds.x0)) beyond++;
      if (bounds.sealR && g.camX + g.viewW > bounds.x1 + 1 &&
          !covered(bounds.x1, g.camX + g.viewW)) beyond++;
    }
    prev = [g.camX, g.camY, g.px + 17, g.py + 22];
    if (cx >= 1500) break;
  }
  const cxEnd = g.px + 17 - OFF(1);
  console.log("結界入り", JSON.stringify({
    cx: Math.round(cxEnd), foxOff, beyond,
    maxExcess: Math.round(maxExcess * 10) / 10 }));
  check("実キーで工房から結界内へ入れる", cxEnd >= 1400,
    `cx=${Math.round(cxEnd)}`);
  check("結界入りでカメラが跳ばず・狐が画面外へ出ず・壁の向こうが見えない",
    maxExcess <= 720 / 60 + 1.6 && foxOff === 0 && beyond === 0,
    `超過最大=${maxExcess.toFixed(1)}px/frame 画面外=${foxOff} 壁の向こう=${beyond}フレーム`);
}

// ---------- 実入力: 1F工房から登り区間を通って上階へ ----------
function climb1F(cssW: number, cssH: number, label: string) {
  const g: any = makeGame(["double"]);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1];
  g.save.discovered = [1, 2];
  place(g, 1, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === 1);
  const route = [[356, 0], [432, 148], [432, 285],
    ...def.route] as [number, number][];
  const cx = () => g.px + 17 - OFF(1);
  const h = () => 700 - (g.py + 44);
  let wi = 0, held = false, ok = false;
  let sMin = 9, sMax = 0, foxOff = 0, maxExcess = 0;
  let prev: [number, number, number, number] | null = null;
  for (let i = 0; i < 60 * 90; i++) {
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number];
      if (g.grounded &&
          ((Math.abs(cx() - wp[0]) < 55 && Math.abs(h() - wp[1]) < 80) ||
           (Math.abs(h() - wp[1]) < 35 && Math.abs(cx() - wp[0]) < 230) ||
           (h() > wp[1] - 60 && Math.abs(cx() - wp[0]) < 130))) wi++;
      else break;
    }
    if (g.grounded && wi > 0) {
      const p = route[wi - 1] as [number, number];
      if (h() < p[1] - 170) wi--;
    }
    const wp = route[Math.min(wi, route.length - 1)] as [number, number];
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false;
    const left = dx < -10, right = dx > 10;
    if (g.grounded && dh > 40 && Math.abs(dx) < 460) jump = true;
    else if (!g.grounded && dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax) jump = !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    held = jump;
    step(g, { left, right, jump });
    g.frameDt = 1 / 60; g.draw();
    if (i > 40) {
      sMin = Math.min(sMin, g.camScaleCur);
      sMax = Math.max(sMax, g.camScaleCur);
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      if (sx < -0.001 || sx > 1.001 || sy < -0.001 || sy > 1.001)
        foxOff++;
      if (prev) {
        const excess = Math.max(
          Math.abs(g.camX - prev[0]) - Math.abs(g.px + 17 - prev[2]),
          Math.abs(g.camY - prev[1]) - Math.abs(g.py + 22 - prev[3]));
        if (Math.hypot(g.px + 17 - prev[2], g.py + 22 - prev[3]) <= 120)
          maxExcess = Math.max(maxExcess, excess);
      }
    }
    prev = [g.camX, g.camY, g.px + 17, g.py + 22];
    if (g.grounded && h() >= 1920) { ok = true; break; }
  }
  console.log(label, JSON.stringify({ ok, wi, cx: Math.round(cx()),
    h: Math.round(h()), scale: [sMin, sMax], foxOff,
    maxExcess: Math.round(maxExcess * 10) / 10 }));
  check(`${label}: 実キーで1F工房から上階の床まで登り切れる`, ok,
    `cx=${Math.round(cx())} h=${Math.round(h())} wp=${wi}/${route.length}`);
  // 1フレーム上限は狐の移動+720px/s+画素量子1/倍率
  const excessMax = 720 / 60 + 1 / G.cameraViewScale(cssW, cssH) + 0.2;
  check(`${label}: 登攀中も倍率変動0・狐が画面外へ出ない・跳ばない`,
    sMax - sMin === 0 && foxOff === 0 && maxExcess <= excessMax,
    `倍率=${sMin.toFixed(3)}..${sMax.toFixed(3)} 画面外=${foxOff} 超過最大=${maxExcess.toFixed(1)}px/frame`);
}
climb1F(1280, 800, "1F登り通常幅");
climb1F(390, 844, "1F登り390幅");

coreRegression();
finish();
