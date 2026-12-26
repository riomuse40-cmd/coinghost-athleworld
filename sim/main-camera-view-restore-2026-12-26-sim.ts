// 視点（見える範囲）を再オープン前と同じくらい大きく戻す
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-camera-view-restore-2026-12-26)。
// ユーザー判定「まあったくカメラが治ってない／前と同じ
// 大きさにしろ／そしてお前が確かめろ」「シテを前と同じ
// くらい大きくしろよ」。視点は見える範囲のことであり、
// 狐を大きくするズームインではない。再オープン
// (main-camera-upper-reopen) は見える幅758→580へ狭めて
// 狐を74→97pxにした逆向きの是正だった。
//
// 是正前の実測 (このsimの測定コード、2026-12-26):
//   1280x800 倍率2.207 見える幅580 狐の高さ97.1px (FAIL)
//   390x844  倍率0.867 見える幅450 狐の高さ38.1px (FAIL)
// 是正後: 再オープン前の実測値（1280x800 倍率1.689・
// 見える幅758・狐74.3px、390幅 見える幅580・狐29.6px）
// 以上に見える範囲を戻し、全階・全区間で倍率変動0。
// 2026-12-26視点拡大でさらに広げた（通常幅1200相当・
// 狐46.9px、390幅680相当・狐25.2px）ため、下の期待値
// は拡大後の幾何に合わせた。758相当ではユーザーの
// 画面で変わって見えなかったためである。
// 棚の見た目・床裏黒帯解消・壁際ミニマップ退避・上下
// 追従の滑らかさは残す。透明化処理は戻さない。
//
//   bun sim/main-camera-view-restore-2026-12-26-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];

// ---------- 倍率そのもの: 見える範囲が再オープン前以上 ----------
// [cssW, cssH, 再オープン前の見える幅, 再オープン前の狐の高さ]
const BEFORE: [number, number, number, number][] = [
  [1280, 800, 1240, 45.4], [390, 844, 680, 25.2],
  [390, 590, 680, 25.2], [780, 590, 1240, 27.7],
  [1920, 1080, 1240, 68.1], [1024, 768, 1240, 36.3],
];
for (const [w, h, beforeViewW, beforeFoxH] of BEFORE) {
  const scales = [758, 902, 984, 2600, 23400].map(
    (cw) => G.cameraViewScale(w, h, cw));
  const s = scales[0] as number;
  const viewW = w / s, foxH = 44 * s;
  console.log(`視点 ${w}x${h}`, JSON.stringify({
    scale: Math.round(s * 1000) / 1000,
    viewW: Math.round(viewW), viewH: Math.round(h / s),
    foxH: Math.round(foxH * 10) / 10,
    beforeViewW, beforeFoxH }));
  check(`${w}x${h}: 区画幅によらず倍率一定`,
    scales.every((v: number) => v === s),
    `倍率=${scales.map((v: number) => v.toFixed(3)).join("/")}`);
  check(`${w}x${h}: 見える幅が再オープン前以上`,
    viewW >= beforeViewW - 1,
    `見える幅=${Math.round(viewW)} 再オープン前=${beforeViewW}`);
  check(`${w}x${h}: 狐が拡大後の大きさ（大きくしない）`,
    Math.abs(foxH - beforeFoxH) <= Math.max(2, beforeFoxH * 0.06),
    `狐の高さ=${foxH.toFixed(1)}px 再オープン前=${beforeFoxH}px`);
}

// ---------- 全階・登り途中と壁際で実効倍率変動0・狐が隠れない ----------
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 195; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
}
function settledAt(floor: number, cx: number, h: number,
  cssW: number, cssH: number) {
  const g: any = makeGame(ALL);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, floor, cx, h);
  for (let i = 0; i < 180; i++) { g.frameDt = 1 / 60; g.draw(); }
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
       [356, 0, "工房"]] as [number, number, string][]) {
      const g = settledAt(id, cx, h, cssW, cssH);
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      sMin = Math.min(sMin, g.camScaleCur);
      sMax = Math.max(sMax, g.camScaleCur);
      seen.push(`${id}F${where} sx=${sx.toFixed(2)} sy=${sy.toFixed(2)}`);
      // 視点拡大で縦も広がり390幅登り途中のsyは0.25まで
      // 上がる（上端から368px、画面端ではない）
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
  check(`${label}: 登り途中で狐が画面端へ押し込まれない`,
    seatOk, seatDetail || "全地点で画面内側");
}

// ---------- 工房上段の価格札が上端で切れない ----------
// 上段ブロック (y=F-428) の札は cardTop=y-88 付近から
// 高さ約140。地面・画廊のどちらでも、札が画面上端で
// 半分だけ見える／HUD帯 (上56px) に半分重なる状態に
// ならないこと（完全に出るか、HUDの下に完全に入る）。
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
      // 視点拡大後の座りでは上段札の上端が画面上端付近に
      // 入る（半分だけ切れないことが条件）
      const fullyIn = top >= -2;
      if (!fullyOut && !fullyIn) {
        ok = false;
        detail += ` ${b.kind} top=${Math.round(top)} bottom=${Math.round(bottom)}`;
      }
    }
    check(`${label}${where}: 上段の価格札が上端で切れない`, ok, detail);
  }
}

// ---------- 壁際でミニマップ退避の材料が渡る ----------
{
  const g = settledAt(2, 700, 0, 1280, 800);
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (hh: any) => { hud = hh; } };
  g.lastHudAt = 0; g.emitHud();
  check("壁際: HUDが狐の画面内位置を渡す（ミニマップ退避用）",
    hud && typeof hud.mini.sx === "number" &&
      typeof hud.mini.sy === "number" && hud.mini.sx > 0.7,
    hud ? `sx=${hud.mini.sx?.toFixed(2)} sy=${hud.mini.sy?.toFixed(2)}`
      : "hudなし");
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
  check(`${label}: 登攀中も倍率変動0・狐が画面外へ出ない・跳ばない`,
    sMax - sMin === 0 && foxOff === 0 &&
      maxExcess <= 720 / 60 + 1 / G.cameraViewScale(cssW, cssH) + 0.2,
    `倍率=${sMin.toFixed(3)}..${sMax.toFixed(3)} 画面外=${foxOff} 超過最大=${maxExcess.toFixed(1)}px/frame`);
}
climb1F(1280, 800, "1F登り通常幅");
climb1F(390, 844, "1F登り390幅");

coreRegression();
finish();
