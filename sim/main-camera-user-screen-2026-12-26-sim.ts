// カメラをユーザーの画面で12月24日画面の見え方にする
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-camera-user-screen-2026-12-26)。
// ユーザー指示「探索より先にカメラを直して」。
// 基準画面 Screenshot_2026-12-24_19.59.03.png
// (1366x768、画布はおよそ1366x605) を自分で開いて実測:
// 工房下段4件の中心間隔は平均約135pxで、品の間隔は
// 世界120pxなので倍率は約1.125、見える幅は約1214相当。
// 狐の高さ44px換算の画面占有率は 44/1214 = 3.62%。
// 試し跳びの庭の札は幅約160px (占有率11.7%)。
//
// 是正前の切り分け: 見える幅は窓幅で増える式だったため、
// 窓幅1280未満では見える幅が1200未満に狭まり、狐と札の
// 占有率が基準画面より大きくなっていた。1024幅では
// 見える幅1050・占有率4.19%で、通常幅の目安1150〜1250
// からも外れていた。1280/1366の高い窓でも見える幅1200
// で占有率3.67%と基準をわずかに超えていた。ユーザーの
// 窓そのもの (1366x605) は高さの歯止めで見える幅1264と
// 基準以下だったが、窓の大きさが変わるたびに見え方が
// 変わるのが食い違いの原因。
// 是正後: 通常幅は窓幅によらず見える幅1240相当を一定に
// し、390幅は680相当を保つ。画質設定による倍率差0、
// 全階倍率変動0、壁の向こうは壁面で覆い映さない。
//
//   bun sim/main-camera-user-screen-2026-12-26-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];
// 基準画面の占有率: 狐44px / 見える幅1214相当
const REF_FOX_SHARE = 44 / 1214;
const REF_SIGN_SHARE = 160 / 1366;
// 試し跳びの庭の札の世界幅 (基準画面160px / 倍率1.125)
const SIGN_WORLD_W = 160 / 1.125;

function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.camLimitL = NaN; g.camSeat = -1;
  g.lastSafe = { x: g.px, y: g.py };
}
function settledAt(floor: number, cx: number, h: number,
  cssW: number, cssH: number, quality = "normal") {
  const g: any = makeGame(ALL);
  g.cssW = cssW; g.cssH = cssH;
  g.save.quality = quality;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, floor, cx, h);
  for (let i = 0; i < 240; i++) { g.frameDt = 1 / 60; g.draw(); }
  return g;
}

// ---------- 窓4種 x 画質3設定: 翡翠の回廊の実測表 ----------
// 翡翠の回廊は1F。狐は試し跳びの庭の札の前 (cx=100)。
const SIZES: [number, number][] = [
  [1366, 605], [1280, 800], [1024, 768], [390, 844],
];
const QUALITIES = ["performance", "normal", "pretty"];
for (const [w, h] of SIZES) {
  const scales: number[] = [];
  for (const q of QUALITIES) {
    const g = settledAt(1, 100, 0, w, h, q);
    const s = g.camScaleCur;
    scales.push(s);
    const lower = g.scene.blocks.filter(
      (b: any) => Math.abs(b.y - (700 - 148)) < 2 &&
        b.x > OFF(1) && b.x < OFF(1) + 760);
    const inView = lower.filter((b: any) =>
      b.x + 26 - 56 >= g.camX && b.x + 26 + 56 <= g.camX + g.viewW);
    console.log(`実測 ${w}x${h} ${q}`, JSON.stringify({
      scale: Math.round(s * 1000) / 1000,
      viewW: Math.round(g.viewW), viewH: Math.round(g.viewH),
      foxPx: Math.round(44 * s * 10) / 10,
      signPx: Math.round(SIGN_WORLD_W * s),
      foxShare: Math.round(44 / g.viewW * 10000) / 100,
      items: `${inView.length}/${lower.length}`,
    }));
    if (q === "normal") {
      if (w >= 1024) {
        // 横長の窓では高さの歯止め (見える高さ560) が効いて
        // 見える幅が1250を超える分、狐と札は基準より小さく
        // なるので許す。狭い側だけが基準を超える原因になる。
        check(`${w}x${h}: 見える幅1150相当以上`,
          g.viewW >= 1150 &&
            (g.viewW <= 1250 || g.viewH <= 565),
          `見える幅=${Math.round(g.viewW)} 見える高さ=${Math.round(g.viewH)}`);
        check(`${w}x${h}: 狐の占有率が12月24日画面以下`,
          44 / g.viewW <= REF_FOX_SHARE,
          `占有率=${(44 / g.viewW * 100).toFixed(2)}% 基準=${(REF_FOX_SHARE * 100).toFixed(2)}%`);
        check(`${w}x${h}: 札の占有率が12月24日画面以下`,
          SIGN_WORLD_W / g.viewW <= REF_SIGN_SHARE,
          `占有率=${(SIGN_WORLD_W / g.viewW * 100).toFixed(2)}% 基準=${(REF_SIGN_SHARE * 100).toFixed(2)}%`);
        check(`${w}x${h}: 工房の品4件が一画面に見える`,
          lower.length === 4 && inView.length === 4,
          `見える品=${inView.length}/4`);
      } else {
        check(`${w}x${h}: 見える幅680相当以上`,
          g.viewW >= 680, `見える幅=${Math.round(g.viewW)}`);
      }
    }
  }
  check(`${w}x${h}: 画質設定による倍率差0`,
    Math.max(...scales) - Math.min(...scales) === 0,
    `倍率=${scales.map((s) => s.toFixed(3)).join("/")}`);
}

// ---------- 全階・登り途中と壁際で実効倍率変動0 ----------
for (const [cssW, cssH, label] of
  [[1024, 768, "1024幅"], [1366, 605, "ユーザーの窓"]] as const) {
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
      if (!(sx > 0.02 && sx < 0.98 && sy > 0.15 && sy < 0.9)) {
        seatOk = false;
        seatDetail += ` ${id}F${where} sx=${sx.toFixed(2)} sy=${sy.toFixed(2)}`;
      }
    }
  }
  check(`${label}: 全階・登り途中と壁際で実効倍率の変動0`,
    sMax - sMin === 0,
    `倍率=${sMin.toFixed(3)}..${sMax.toFixed(3)}`);
  check(`${label}: 狐が画面端へ押し込まれない`,
    seatOk, seatDetail || "全地点で画面内側");
}

// ---------- 実入力: 跳びで揺れず、着地で座りへ戻る ----------
{
  const g: any = makeGame(ALL);
  g.cssW = 1366; g.cssH = 605;
  g.save.cleared = [1];
  g.save.discovered = [1, 2];
  place(g, 1, -600, 0);
  for (let i = 0; i < 120; i++) { g.frameDt = 1 / 60; g.draw(); }
  const seatY0 = g.camY;
  // 一段跳び: 画面が動かないこと
  let plainTravel = 0;
  for (let i = 0; i < 90; i++) {
    step(g, { jump: i < 24 });
    g.frameDt = 1 / 60; g.draw();
    plainTravel = Math.max(plainTravel, Math.abs(g.camY - seatY0));
  }
  for (let i = 0; i < 90; i++) {
    step(g, {}); g.frameDt = 1 / 60; g.draw();
  }
  check("一段跳びでカメラが動かない",
    plainTravel <= 2 && Math.abs(g.camY - seatY0) <= 2,
    `移動最大=${plainTravel.toFixed(1)}px 戻り差=${Math.abs(g.camY - seatY0).toFixed(1)}px`);
  // 三段跳び: 跳ばず、往復の揺れがなく、着地後に座りへ戻る
  let maxExcess = 0, reversals = 0, prevDy = 0, foxOff = 0;
  let prev: [number, number, number, number] | null = null;
  let jumpPhase = 0;
  for (let i = 0; i < 60 * 6; i++) {
    let jump = false;
    if (jumpPhase === 0 && i < 20) jump = true;
    else if (jumpPhase === 0 && !g.grounded && g.vy > -80) {
      jumpPhase = 1; jump = true;
    } else if (jumpPhase === 1 && !g.grounded && g.vy > -80 &&
        g.airJumps < g.airJumpMax) {
      jumpPhase = 2; jump = true;
    } else if (jumpPhase >= 1 && i < 20 + 40) jump = jumpPhase < 2;
    step(g, { jump });
    g.frameDt = 1 / 60; g.draw();
    const sy = (g.py + 22 - g.camY) / g.viewH;
    if (sy < -0.001 || sy > 1.001) foxOff++;
    if (prev) {
      const excess = Math.abs(g.camY - prev[1]) -
        Math.abs(g.py + 22 - prev[3]);
      maxExcess = Math.max(maxExcess, excess);
      const dy = g.camY - prev[1];
      if (Math.abs(dy) > 0.6 && Math.abs(prevDy) > 0.6 &&
          Math.sign(dy) !== Math.sign(prevDy)) reversals++;
      if (Math.abs(dy) > 0.6) prevDy = dy;
    }
    prev = [g.camX, g.camY, g.px + 17, g.py + 22];
  }
  console.log("三段跳び", JSON.stringify({
    maxExcess: Math.round(maxExcess * 10) / 10, reversals, foxOff,
    seatDiff: Math.round(Math.abs(g.camY - seatY0) * 10) / 10 }));
  check("三段跳びでカメラが跳ばず・狐が画面外へ出ない・座りへ戻る",
    maxExcess <= 720 / 60 + 1.6 && foxOff === 0 &&
      Math.abs(g.camY - seatY0) <= 3,
    `超過最大=${maxExcess.toFixed(1)}px/frame 画面外=${foxOff} 戻り差=${Math.abs(g.camY - seatY0).toFixed(1)}px`);
  check("三段跳びでカメラの往復揺れが小さい",
    reversals <= 3, `方向転換=${reversals}回`);
}

// ---------- 実入力: 工房から結界の壁際まで、壁の向こうを映さない ----------
{
  const g: any = makeGame(["double"]);
  g.cssW = 1024; g.cssH = 768;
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
      const bounds = G.cameraCompartmentBounds({
        districtId: g.districtId, px: g.px, py: g.py,
        inArena: false, inPractice: false, viewW: g.viewW,
      });
      const rects = G.sealMaskRects(bounds, g.camX, g.camY,
        g.viewW, g.viewH, FLOOR_Y(g.districtId) - 220);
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
  console.log("結界入り1024幅", JSON.stringify({
    cx: Math.round(cxEnd), foxOff, beyond,
    maxExcess: Math.round(maxExcess * 10) / 10 }));
  check("実キーで工房から結界内へ入れる (1024幅)", cxEnd >= 1400,
    `cx=${Math.round(cxEnd)}`);
  check("結界入りで跳ばず・狐が画面外へ出ず・壁の向こうが見えない",
    maxExcess <= 720 / 60 + 1.6 && foxOff === 0 && beyond === 0,
    `超過最大=${maxExcess.toFixed(1)}px/frame 画面外=${foxOff} 壁の向こう=${beyond}フレーム`);
}

// ---------- 実入力: 1F工房から登り区間を通って上階へ (1024幅) ----------
{
  const g: any = makeGame(["double"]);
  g.cssW = 1024; g.cssH = 768;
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
  console.log("1F登り1024幅", JSON.stringify({ ok, wi,
    cx: Math.round(cx()), h: Math.round(h()),
    scale: [sMin, sMax], foxOff,
    maxExcess: Math.round(maxExcess * 10) / 10 }));
  check("実キーで1F工房から上階の床まで登り切れる (1024幅)", ok,
    `cx=${Math.round(cx())} h=${Math.round(h())} wp=${wi}/${route.length}`);
  const excessMax = 720 / 60 + 1 / G.cameraViewScale(1024, 768) + 0.2;
  check("登攀中も倍率変動0・狐が画面外へ出ない・跳ばない",
    sMax - sMin === 0 && foxOff === 0 && maxExcess <= excessMax,
    `倍率=${sMin.toFixed(3)}..${sMax.toFixed(3)} 画面外=${foxOff} 超過最大=${maxExcess.toFixed(1)}px/frame`);
}

coreRegression();
finish();
