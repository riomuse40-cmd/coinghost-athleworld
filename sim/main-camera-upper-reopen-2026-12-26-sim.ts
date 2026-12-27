// カメラ視点を大きく一定にし上の階へのアスレの感触を直す
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-camera-upper-reopen-2026-12-26)。
// ユーザー実プレイ判定「視点は小さいままだし上の階へ
// 向かうアスレも気持ち悪い」への是正。前スライスの倍率
// 数値が合格でも実プレイで小さいと判定されたため、
// 倍率定数ではなく実画面の見え方（画面上のキャラクター
// 高さ・見える世界の幅・実効倍率）を全階で実測する。
//
// 是正前の実測 (同条件の測定コード、2026-12-26):
//   1280x800 倍率1.689 見える幅758 狐の高さ74.3px
//   390x844  倍率0.672 見える幅580 狐の高さ29.6px
//   780x590  倍率1.093 見える幅714 狐の高さ48.1px
//   登り途中・壁際の実画面: 雲棚は青い細棒が宙に浮き、
//   上の階の床裏は黒い帯、柱は金色三角、壁際の狐は
//   ミニマップの下に隠れた（証拠画面 before-*）。
// 是正後: 見える幅580・高さ430を目安に倍率を上げ
// （狐の高さは是正前の1.22倍以上）、全階・全区間で
// 一定、壁際・区画移動・屋根落下でも縮まない・跳ば
// ない・揺れない。登りは実キーで全階登り切れる。
//
//   bun sim/main-camera-upper-reopen-2026-12-26-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
};
// 上限+描画格子の量子（量子は1/倍率。視点拡大後の
// 390幅では1/0.574=1.74px）
const excessMax = (rec: CamRec) => 720 / 60 + 1 / rec.sMin + 0.2;

function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 195; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor), h: () => F - (g.py + 44) };
}

// 描画ごとのカメラ実座標を記録する。跳びは狐自身の
// 移動量を引いた超過分で測る (滑空ダッシュ・落下で
// カメラが狐と同じだけ動くのは跳びではない)。
interface CamRec {
  frames: number; sMin: number; sMax: number;
  maxExcess: number; excessAt: string; foxOff: number;
  shakeFlips: number; flipAt: string; minSX: number; maxSX: number;
  minSY: number; maxSY: number;
}
function recordCamera(g: any): CamRec {
  const rec: CamRec = { frames: 0, sMin: 9, sMax: 0,
    maxExcess: 0, excessAt: "", foxOff: 0, shakeFlips: 0, flipAt: "",
    minSX: 9, maxSX: -9, minSY: 9, maxSY: -9 };
  let prev: [number, number, number, number] | null = null;
  let prevDx = 0, prevDy = 0;
  const origDraw = g.draw.bind(g);
  g.draw = () => {
    origDraw();
    rec.frames++;
    rec.sMin = Math.min(rec.sMin, g.camScaleCur);
    rec.sMax = Math.max(rec.sMax, g.camScaleCur);
    const fx = g.px + 17, fy = g.py + 22;
    const sx = (fx - g.camX) / g.viewW, sy = (fy - g.camY) / g.viewH;
    if (rec.frames > 40) {
      rec.minSX = Math.min(rec.minSX, sx);
      rec.maxSX = Math.max(rec.maxSX, sx);
      rec.minSY = Math.min(rec.minSY, sy);
      rec.maxSY = Math.max(rec.maxSY, sy);
      if (sx < -0.001 || sx > 1.001 || sy < -0.001 || sy > 1.001)
        rec.foxOff++;
    }
    if (prev && rec.frames > 40) {
      const dx = g.camX - prev[0], dy = g.camY - prev[1];
      const fox = Math.hypot(fx - prev[2], fy - prev[3]);
      if (fox <= 120) { // ワープは跳びの対象外
        const excess = Math.max(
          Math.abs(dx) - Math.abs(fx - prev[2]),
          Math.abs(dy) - Math.abs(fy - prev[3]));
        if (excess > rec.maxExcess) {
          rec.maxExcess = excess;
          rec.excessAt = `f${rec.frames} cam移動=${Math.hypot(dx, dy).toFixed(1)} 狐移動=${fox.toFixed(1)}`;
        }
        // 揺れ: 大きな移動が次フレームで逆向きになる往復。
        // 狐自身が逆向きに動いたフレーム（落下し直し・
        // ロープの振れ戻しで操縦が戻る）はカメラの揺れ
        // ではないので数えない。カメラだけが狐と逆に
        // 跳ね返る場合だけが揺れ（2026-12-27切り分け:
        // 5F往復1回は狐の戻りにカメラが追ったもの）。
        const foxDx = fx - prev[2], foxDy = fy - prev[3];
        if (((Math.abs(dx) > 6 && Math.abs(prevDx) > 6 &&
            Math.sign(dx) !== Math.sign(prevDx) &&
            Math.sign(foxDx) === Math.sign(prevDx)) ||
            (Math.abs(dy) > 6 && Math.abs(prevDy) > 6 &&
            Math.sign(dy) !== Math.sign(prevDy) &&
            Math.sign(foxDy) === Math.sign(prevDy)))) {
          rec.shakeFlips++;
          if (!rec.flipAt) rec.flipAt =
            `f${rec.frames} cam=(${prevDx.toFixed(1)},${prevDy.toFixed(1)})->(${dx.toFixed(1)},${dy.toFixed(1)}) fox=(${foxDx.toFixed(1)},${foxDy.toFixed(1)}) camXY=${Math.round(g.camX)},${Math.round(g.camY)} foxXY=${Math.round(fx)},${Math.round(fy)} view=${Math.round(g.viewW)}x${Math.round(g.viewH)} lim=${Math.round(g.camLimitL)},${Math.round(g.camLimitR)},${Math.round(g.camLimitT)},${Math.round(g.camLimitB)} seat=${g.camSeat?.toFixed(2)} gr=${g.grounded} vy=${Math.round(g.vy)} district=${g.districtId}`;
        }
      }
      prevDx = dx; prevDy = dy;
    }
    prev = [g.camX, g.camY, fx, fy];
  };
  return rec;
}
function checkCamera(label: string, rec: CamRec) {
  check(`${label}: カメラ倍率の変動0`,
    rec.sMax - rec.sMin === 0,
    `倍率=${rec.sMin.toFixed(3)}..${rec.sMax.toFixed(3)} 変動=${(rec.sMax - rec.sMin).toFixed(3)}`);
  check(`${label}: 1フレーム移動が上限以内`,
    rec.maxExcess <= excessMax(rec),
    `超過最大=${rec.maxExcess.toFixed(1)}px/frame 上限=${excessMax(rec).toFixed(1)} ${rec.excessAt}`);
  check(`${label}: 往復揺れなし・狐が画面内`,
    rec.shakeFlips === 0 && rec.foxOff === 0,
    `往復=${rec.shakeFlips}回 画面外=${rec.foxOff}フレーム 画面x=${rec.minSX.toFixed(2)}..${rec.maxSX.toFixed(2)} 画面y=${rec.minSY.toFixed(2)}..${rec.maxSY.toFixed(2)} ${rec.flipAt}`);
}

// ---------- 倍率そのもの: 大きく、場所で変わらない ----------
// 是正前の実測値（上記）を下限の基準にする。倍率定数の
// 文字列確認ではなく、見える世界の幅と画面上の狐の
// 高さで直接assertする。
const BEFORE: [number, number, number][] = [
  // [cssW, cssH, 視点拡大後の狐の高さpx]
  // 2026-12-26視点拡大: 758相当ではユーザーの画面で
  // 変わって見えず、通常幅1200相当まで広げた
  [1280, 800, 45.4], [390, 844, 25.2], [390, 590, 25.2],
  [780, 590, 27.7], [1920, 1080, 68.1], [1024, 768, 36.34],
];
for (const [w, h, beforeFoxH] of BEFORE) {
  const scales = [758, 902, 984, 2600, 23400].map(
    (cw) => G.cameraViewScale(w, h, cw));
  const s = scales[0] as number;
  const foxH = 44 * s;
  console.log(`視点 ${w}x${h}`, JSON.stringify({
    scale: Math.round(s * 1000) / 1000,
    viewW: Math.round(w / s), viewH: Math.round(h / s),
    foxH: Math.round(foxH * 10) / 10, beforeFoxH }));
  check(`${w}x${h}: 区画幅によらず倍率一定`,
    scales.every((v: number) => v === s),
    `倍率=${scales.map((v: number) => v.toFixed(3)).join("/")}`);
  // 2026-12-26視点復旧: 再オープンの「狐を大きく」は
  // ユーザー判定で逆向きとされ、見える範囲を再オープン
  // 前以上へ戻した。狐は前と同じくらいが正しい。
  check(`${w}x${h}: 狐が視点拡大後の大きさ`,
    Math.abs(foxH - beforeFoxH) <= Math.max(2, beforeFoxH * 0.06),
    `狐の高さ=${foxH.toFixed(1)}px 再オープン前=${beforeFoxH}px 比=${(foxH / beforeFoxH).toFixed(2)}`);
  check(`${w}x${h}: 見える世界の幅が再オープン前以上`,
    w / s >= w / (beforeFoxH / 44) - 1, `見える幅=${Math.round(w / s)}`);
}
check("1フレーム移動上限の定数が720px/s",
  G.CAMERA_STEP_EXCESS === 720, `上限=${G.CAMERA_STEP_EXCESS}px/s`);

// ---------- 全階・登り途中と壁際で実効倍率と狐の大きさ一定 ----------
function settledAt(floor: number, cx: number, h: number,
  cssW: number, cssH: number) {
  const g: any = makeGame(ALL);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, floor, cx, h);
  for (let i = 0; i < 120; i++) { g.frameDt = 1 / 60; g.draw(); }
  return g;
}
for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  const seen: string[] = [];
  let sMin = 9, sMax = 0, foxMin = 9e9, foxMax = 0;
  let seatOk = true, seatDetail = "";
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
      foxMin = Math.min(foxMin, 44 * g.camScaleCur);
      foxMax = Math.max(foxMax, 44 * g.camScaleCur);
      seen.push(`${id}F${where} sx=${sx.toFixed(2)} sy=${sy.toFixed(2)}`);
      // 視点拡大で縦に見える範囲が広がり、390幅登り途中の
      // syは0.25まで上がる（上端から368px）。下限は0.2。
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
  check(`${label}: 画面上の狐の高さが全階で一定`,
    foxMax - foxMin < 0.01,
    `狐の高さ=${foxMin.toFixed(1)}..${foxMax.toFixed(1)}px`);
  check(`${label}: 狐が画面の端や下へ押し込まれない`,
    seatOk, seatDetail || "全地点で画面内側");
}

// ---------- 足場の描き方: 青い細棒・黒い塊でない ----------
// 描画命令を記録して、雲棚が白い雲の形（楕円の重なり）で
// 描かれ、石棚に下向きの支えが付き、床裏が真っ黒で
// ないことを直接assertする。
function recordPaint(g: any) {
  const fills: string[] = [];
  let ellipses = 0;
  const grad = { addColorStop(_o: number, c: string) {
    fills.push(String(c)); } };
  const rec: any = new Proxy({}, {
    get(_t, p) {
      if (p === "measureText")
        return (s: string) => ({ width: String(s).length * 10 });
      if (p === "createLinearGradient" ||
          p === "createRadialGradient" || p === "createPattern")
        return () => grad;
      if (p === "ellipse") return () => { ellipses++; };
      if (p === "canvas") return g.canvas;
      return (..._a: any[]) => undefined;
    },
    set(_t, p, v) {
      if (p === "fillStyle") fills.push(String(v));
      return true;
    },
  });
  const real = g.ctx;
  g.ctx = rec;
  try { g.drawSolids(g.viewW, true); } finally { g.ctx = real; }
  return { fills, ellipses };
}
{
  // 2F登り途中の雲棚まわり
  const g = settledAt(2, 995, 1260, 1280, 800);
  const paint = recordPaint(g);
  check("雲棚は青い細棒でなく白い雲の形で描かれる",
    !paint.fills.includes("#63c7ee") && paint.ellipses >= 6 &&
      paint.fills.some((f) => f === "#ffffff" || f === "#f4fbff"),
    `楕円=${paint.ellipses} 青棒=${paint.fills.includes("#63c7ee")}`);
  // 1F登りの石棚まわり（支えの描画を含む）
  const g1 = settledAt(1, -70, 1280, 1280, 800);
  const paint1 = recordPaint(g1);
  check("石棚と床裏に真っ黒な塊がない",
    !paint1.fills.includes("#000000") &&
      !paint1.fills.includes("rgb(0,0,0)"),
    `塗り色の種類=${new Set(paint1.fills).size}`);
}

// ---------- 壁際でミニマップが狐を隠さない材料 ----------
{
  const g = settledAt(2, 700, 0, 1280, 800);
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = 0; g.emitHud();
  // 2026-12-27 現行仕様への直接assert化: 全階1Fカメラ化
  // で壁際でも狐は画面x=0.20（通常幅）に座る。旧期待
  // sx>0.75は区画カメラ時代の値。HUDが渡す位置が実カメラ
  // から計算した画面内位置と一致することを直接固定する
  // （ミニマップ退避の材料として正しいことが本質）。
  const expectSx = (g.px + 17 - g.camX) / g.viewW;
  const expectSy = (g.py + 22 - g.camY) / g.viewH;
  check("HUDが狐の画面内位置を渡す（ミニマップ退避用）",
    hud && typeof hud.mini.sx === "number" &&
      typeof hud.mini.sy === "number" &&
      Math.abs(hud.mini.sx - expectSx) < 0.02 &&
      Math.abs(hud.mini.sy - expectSy) < 0.02 &&
      hud.mini.sx > 0.02 && hud.mini.sx < 0.98,
    hud ? `sx=${hud.mini.sx?.toFixed(2)} sy=${hud.mini.sy?.toFixed(2)}`
      : "hudなし");
}

// ---------- ゲート往復: 壁際で跳ばず揺れず、収まれば壁内 ----------
function gateTrip(cssW: number, cssH: number, label: string) {
  const g: any = makeGame([]);
  g.cssW = cssW; g.cssH = cssH;
  place(g, 1, 560, 0);
  const rec = recordCamera(g);
  const frame = (inp: any) => {
    step(g, inp); g.frameDt = 1 / 60; g.draw();
  };
  for (let i = 0; i < 50; i++) frame({});
  // 右へ: ゲートを抜けて封印内1100まで。カメラは単調に右へ
  let monoR = true, prevCamX = g.camX;
  for (let i = 0; i < 900 && g.px + 17 - OFF(1) < 1100; i++) {
    frame({ right: true });
    if (g.camX < prevCamX - 0.6) monoR = false;
    prevCamX = g.camX;
  }
  const reachedIn = g.px + 17 - OFF(1) >= 1100;
  for (let i = 0; i < 90; i++) frame({});
  const bIn = G.cameraCompartmentBounds({
    districtId: g.districtId, px: g.px, py: g.py,
    inArena: false, inPractice: false });
  // 視点拡大後は見える幅1200が結界内区画902より広く、
  // はみ出し分は不透明な壁面で覆われる。収まった画面で
  // 壁の向こうが見えないことが条件（幾何の内側か、
  // 壁面で覆われているか）。
  const maskIn = G.sealMaskRects(bIn, g.camX, g.camY,
    g.viewW, g.viewH, 700 - 220);
  const settledIn =
    (g.camX >= bIn.x0 - 0.01 ||
      maskIn.some((r: any) => r.x <= g.camX + 1 &&
        r.x + r.w >= bIn.x0 - 1)) &&
    (g.camX + g.viewW <= bIn.x1 + 0.01 ||
      maskIn.some((r: any) => r.x <= bIn.x1 + 1 &&
        r.x + r.w >= g.camX + g.viewW - 1));
  const sxIn = (g.px + 17 - g.camX) / g.viewW;
  // 左へ戻る: カメラは単調に左へ、西部屋へ収まる
  let monoL = true; prevCamX = g.camX;
  for (let i = 0; i < 900 && g.px + 17 - OFF(1) > 560; i++) {
    frame({ left: true });
    if (g.camX > prevCamX + 0.6) monoL = false;
    prevCamX = g.camX;
  }
  const backOut = g.px + 17 - OFF(1) <= 560;
  for (let i = 0; i < 90; i++) frame({});
  const bOut = G.cameraCompartmentBounds({
    districtId: g.districtId, px: g.px, py: g.py,
    inArena: false, inPractice: false });
  const settledOut = g.camX + g.viewW <= bOut.x1 + 0.01;
  console.log(label, JSON.stringify({
    reachedIn, backOut, monoR, monoL, settledIn, settledOut,
    scale: [rec.sMin, rec.sMax], maxExcess: rec.maxExcess,
    view: [Math.round(g.viewW), Math.round(g.viewH)] }));
  check(`${label}: ゲートを往復できた`, reachedIn && backOut,
    `到達=${reachedIn} 帰還=${backOut}`);
  check(`${label}: 壁際でカメラが逆向きへ跳ねない`,
    monoR && monoL, `右行単調=${monoR} 左行単調=${monoL}`);
  check(`${label}: 収まったフレームで壁の向こうが見えない`,
    settledIn && settledOut,
    `封印内=${settledIn} 西部屋=${settledOut}`);
  check(`${label}: 進む先が見える位置に狐がいる`,
    sxIn > 0.2 && sxIn < 0.8, `封印内での画面x=${sxIn.toFixed(2)}`);
  checkCamera(label, rec);
}
gateTrip(390, 844, "390幅ゲート往復");
gateTrip(1280, 800, "通常幅ゲート往復");

// ---------- 上下追従: 平地ジャンプで画面が揺れない ----------
{
  const g: any = makeGame(["double", "triple"]);
  g.cssW = 390; g.cssH = 844;
  place(g, 1, 356, 0);
  const rec = recordCamera(g);
  const frame = (inp: any) => {
    step(g, inp); g.frameDt = 1 / 60; g.draw();
  };
  for (let i = 0; i < 50; i++) frame({});
  const camY0 = g.camY;
  let camYMin = camY0, camYMax = camY0, held = false;
  // 地上→二段→三段まで押し直して着地まで
  for (let i = 0; i < 60 * 4; i++) {
    let jump = false;
    if (g.grounded && i < 10) jump = true;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    held = jump;
    frame({ jump });
    camYMin = Math.min(camYMin, g.camY);
    camYMax = Math.max(camYMax, g.camY);
  }
  check("三段ジャンプでも上下追従が滑らかで跳ばない",
    rec.maxExcess <= excessMax(rec) && rec.shakeFlips === 0 &&
      rec.foxOff === 0,
    `カメラ縦移動幅=${(camYMax - camYMin).toFixed(1)}px 超過最大=${rec.maxExcess.toFixed(1)} 往復=${rec.shakeFlips} 画面外=${rec.foxOff}`);
  checkCamera("平地三段ジャンプ", rec);
}

// 経由点列を実キーで辿るパイロット (上の階アスレsimと同型)
function penetration(g: any): { depth: number; what: string } {
  let depth = 0, what = "";
  const x0 = g.px, x1 = g.px + 34, y0 = g.py, y1 = g.py + 44;
  const test = (sx: number, sy: number, sw: number, sh: number, kind: string) => {
    const ox = Math.min(x1, sx + sw) - Math.max(x0, sx);
    const oy = Math.min(y1, sy + sh) - Math.max(y0, sy);
    if (ox > 0 && oy > 0) {
      const d = Math.min(ox, oy);
      if (d > depth) { depth = d; what = `${kind}@${Math.round(sx)},${Math.round(sy)} ${sw}x${sh}`; }
    }
  };
  for (const s of g.scene.solids) {
    if (s.oneWay) continue;
    if (s.x > x1 + 4 || s.x + s.w < x0 - 4 || s.y > y1 + 4 || s.y + s.h < y0 - 4) continue;
    test(s.x, s.y, s.w, s.h, s.kind);
  }
  for (const b of g.scene.blocks) {
    if (b.x > x1 + 4 || b.x + 52 < x0 - 4 || b.y > y1 + 4 || b.y + 52 < y0 - 4) continue;
    test(b.x, b.y, 52, 52, "block");
  }
  return { depth, what };
}

const wp0 = (route: [number, number, string?][], wi: number) =>
  (route[Math.min(wi, route.length - 1)] as [number, number])[1];
interface PilotResult {
  ok: boolean; frames: number; maxPen: number; penWhat: string;
  maxCamJump: number; camJumpAt: string; districtSeq: number[]; placeSeq: string[];
  minScreenX: number; maxScreenX: number; minScreenY: number; maxScreenY: number; minSYAt: string;
  detail: string;
}

// 経由点列を実キーで辿る汎用パイロット。落ちたら前の
// 経由点へ戻って再試行する（実際の遊びと同じ復帰）。
// mode: dash=平らにダッシュ / glide=滑空 / glide4=4F登り
// / glide5=5Fコース / chimney5=ロープ煙突 / rope=空中ロープ
// / lift=動く棚を待って乗る / spring=ばねに乗る
function pilot(g: any, floor: number,
  route: [number, number, string?][],
  opts: { seconds?: number; done?: (cx: number, h: number) => boolean } = {},
): PilotResult {
  const p = { cx: () => g.px + 17 - OFF(floor),
    h: () => FLOOR_Y(floor) - (g.py + 44) };
  let wi = 0, held = false, dashedWi = -1, glideAttempt = 0, wasGroundedHigh = false, glideRun = false;
  let maxPen = 0, penWhat = "", maxCamJump = 0, camJumpAt = "";
  let prevCamX = g.camX, prevCamY = g.camY;
  let prevPx = g.px, prevPy = g.py;
  const districtSeq: number[] = [g.districtId];
  const placeSeq: string[] = [];
  let minSX = 1e9, maxSX = -1e9, minSY = 1e9, maxSY = -1e9, minSYAt = "";
  let lastProgressFrame = 0, bestWi = 0;
  const maxFrames = 60 * (opts.seconds ?? 75);
  for (let i = 0; i < maxFrames; i++) {
    // 経由点の到達判定と、落下時の戻り
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
      if (wp[2] === "spring") {
        if (p.h() > wp[1] + 80) { wi += 1; continue; }
        break;
      }
      if (g.grounded &&
          ((Math.abs(p.cx() - wp[0]) < 55 && Math.abs(p.h() - wp[1]) < 80) ||
           (Math.abs(p.h() - wp[1]) < 35 && Math.abs(p.cx() - wp[0]) < 230) ||
           (p.h() > wp[1] - 60 && Math.abs(p.cx() - wp[0]) < 130))) wi += 1;
      else break;
    }
    if (wi > bestWi) { bestWi = wi; lastProgressFrame = i; }
    if (g.grounded && wi > 0) {
      const prev = route[wi - 1] as [number, number];
      if (p.h() < prev[1] - 170 ||
          (Math.abs(p.cx() - prev[0]) > 260 && p.h() <= prev[1] + 10 &&
           wp0(route, wi) > p.h() + 200))
        wi -= 1;
    }
    const wp = route[Math.min(wi, route.length - 1)] as [number, number, string?];
    const dx = wp[0] - p.cx(), dh = wp[1] - p.h();
    if (g.grounded && (dx > 560 || p.cx() < wp[0] - 340)) dashedWi = -1;
    let jump = false, dash = false, attack = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (dh > 200 && p.cx() > wp[0] + 20) right = false;
    const mode = wp[2] ?? "";
    if ((mode === "dash" || mode === "dashjump") && g.grounded && dx > 60 && dx < 560 && dashedWi !== wi) {
      dash = true; dashedWi = wi;
    }
    // ダッシュの終わり際で跳んで棘床を越え切る
    if (mode === "dashjump" && g.dashTime > 0 && g.dashTime < 0.2 && g.grounded)
      jump = true;
    if (mode === "blocktop" && !g.grounded && p.h() < wp[1] - 30) {
      // ブロック上面の中心へ寄せる (2026-12-26: 壁キックの
      // 救済に頼らず上面へ着地する操作)
      left = dx < -10; right = dx > 10;
    }
    if (mode === "blocktop" && g.grounded && Math.abs(dx) < 48 && dh > 40) {
      // ブロック真下では頭を打つだけなので、横へ出てから跳ぶ
      left = true; right = false;
    }
    // ロープは結晶なしで地形へ (2026-12-27): 攻撃キーを
    // 押しっぱなしにすると掛けては離れるを繰り返すので、
    // 6フレームに1回だけ押す。巻き取り切ったら離して
    // 棚へ跳び移る (現行の登り操縦と同じ)。
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
    if (mode === "chimney5" || mode === "chimney6") {
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 80 && p.h() < wp[1] - 120) { attack = true; jump = false; }
        // ロープ上端では離して押し直し、棚へ跳び移る
        // (2026-12-26: 押し続けの壁キック救済はもうない)
        else if (p.h() > wp[1] - 90) jump = !held;
      } else if (g.grounded && p.h() < wp[1] - 60) jump = true;
      else if (!g.grounded && g.vy > -80) attack = true;
    }
    if (mode === "glide" && !g.grounded && g.airJumps >= g.airJumpMax) jump = true;
    if (mode === "glide4") {
      // 失敗したら次の試行で空中ジャンプ位置・潜る深さ・
      // 張り上がる位置を変える（実プレイの試行錯誤と同じ）
      if (p.h() < 600) { wasGroundedHigh = false; glideRun = false; }
      if (g.grounded && p.h() > 1000 && !wasGroundedHigh && i > 400)
        glideAttempt += 1;
      if (g.grounded && p.h() > 1000) wasGroundedHigh = true;
      const airAt = [60, 100, 140][glideAttempt % 3] as number;
      const diveTo = [460, 420, 380, 340][glideAttempt % 4] as number;
      const flareAt = [430, 380, 340][Math.floor(glideAttempt / 4) % 3] as number;
      if (g.grounded && p.h() > 1000) jump = false;
      else if (g.grounded && p.h() < 1000) jump = true;
      else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
      else if (!g.grounded && !g.gliding && p.cx() > airAt &&
          g.vy > 120 && g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 140) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 520 && p.h() > diveTo) {
          // 東へ潜り続ける (2026-12-26: 潜行中に西へ寄せると
          // 西側の棘棚へ落ちて勢いが消える)
          down = g.vy < 650;
          left = false;
          right = true;
        } else if (p.h() < 975) {
          // 東壁に触れたら離して押し直す: 三段使い切り後の
          // 壁キックで棚へ戻る (2026-12-26)。壁から離れて
          // いる間は押し続けて張り上がる。
          jump = p.cx() > 690 ? !held : true;
          left = p.cx() > 658; right = p.cx() < 638;
          // 張り上がり中に滑空ダッシュを重ねる
          if (p.cx() <= 690 && i % 16 === 0) dash = true;
        } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
      }
      if (!g.gliding) { left = false; right = true; }
      // 発射棚の西端から助走する
      if (g.grounded && p.h() > 1000 && !glideRun) {
        if (p.cx() > 70) { left = true; right = false; }
        else glideRun = true;
      }
    }
    if (mode === "glide5") {
      // 5Fコース: 雲棚960から東へ、ひれの下へ潜って
      // 着地棚900へ張り上がる（張り出しの間を縫う）
      right = true; left = false;
      if (g.grounded && p.h() > 930 && p.cx() > 855) jump = true;
      else if (!g.grounded && !g.gliding && g.vy > -40 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 160) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 1150) {
          down = p.h() > 380;
          left = p.cx() > 900 && p.h() > 600;
          right = !left;
        } else if (p.h() < 905) {
          const tx = p.h() < 430 || (p.h() >= 520 && p.h() < 630) ||
            p.h() >= 720 ? 1426 : 1402;
          jump = (p.cx() < 1330 && p.h() < 365) ||
            Math.abs(p.cx() - tx) < 12;
          left = p.cx() > tx + 6;
          right = p.cx() < tx - 6;
          if (tx === 1426 && p.cx() < 1414 && p.h() > 480 && p.h() < 600) {
            jump = false; down = true; left = false; right = true;
          }
          if (jump && Math.abs(p.cx() - tx) < 16 && g.dashCd <= 0)
            dash = true;
        } else {
          jump = p.h() < 900;
          right = p.cx() < 1480; left = p.cx() > 1520;
        }
      }
    }
    if (mode === "dashbed4") {
      // 低く跳んで空中ダッシュで棘床920..1340を渡る
      right = true; left = false;
      if (g.grounded && p.cx() > 872 && p.cx() < 905 && dashedWi !== wi)
        jump = true;
      else if (!g.grounded && dashedWi !== wi && p.cx() > 922) {
        dash = true; dashedWi = wi;
      }
      if (g.grounded && p.cx() < 700) dashedWi = -1;
    }
    if (mode === "lift4") {
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[4] ?? 0) + 1390)) < 2);
      const liftH = lift ? FLOOR_Y(4) - lift.cy : 0;
      if (p.h() > 700) { right = p.cx() < 1470; left = p.cx() > 1500; }
      else if (g.grounded && p.h() < 60) {
        right = p.cx() < 1460; left = p.cx() > 1500;
        if (liftH < 200 && p.cx() > 1400 && p.cx() < 1550) jump = true;
      } else if (!g.grounded && p.h() < 200 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 1500 && g.vx > -70;
        right = p.cx() < 1440 && g.vx < 70;
      }
    }
    if (mode === "lift5") {
      // リフトの西端に乗る（真ん中は棘棚の下で潰れる）
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[5] ?? 0) + 860)) < 2);
      const liftH = lift ? FLOOR_Y(5) - lift.cy : 0;
      if (g.grounded && p.h() < 60) {
        right = p.cx() < 845; left = p.cx() > 875;
        if (liftH < 230 && p.cx() > 815 && p.cx() < 895) jump = true;
      } else if (!g.grounded && p.h() < liftH - 15 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (!g.grounded && p.h() < 400) {
        left = p.cx() > 868; right = p.cx() < 842;
      }
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 862 && g.vx > -60;
        right = p.cx() < 848 && g.vx < 60;
      }
    }
    if (mode === "lift" && g.standingMover) {
      // 動く棚に乗ったら上がり切るまで立つ
      left = false; right = false;
    }
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && (dx < -10 || Math.abs(g.vx) > 200)) &&
        mode !== "spring" && mode !== "dashbed4" && mode !== "lift5" &&
        mode !== "lift4" &&
        mode !== "glide5" && mode !== "glide4" &&
        !(mode === "lift" && g.standingMover) &&
        !(mode === "blocktop" && Math.abs(dx) < 48)) jump = true;
    else if (!g.grounded && !g.gliding && dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax && mode !== "glide4" && mode !== "glide5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4")
      jump = !held;
    // 空中ジャンプを使い切って落ち始めたら押し直す
    // (2026-12-26): 壁に触れていれば壁キック、滑空が
    // あれば翼が開く。滑空中は押し続けて張り上がる。
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax && mode !== "glide4" &&
        mode !== "glide5" && mode !== "dashbed4" &&
        mode !== "lift5" && mode !== "lift4" &&
        mode !== "rope" && mode !== "chimney5" &&
        mode !== "chimney6" && mode !== "glide")
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0 &&
        mode !== "glide4" && mode !== "glide5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4") jump = true;
    held = jump;
    step(g, { left, right, jump, dash, attack, down });
    g.frameDt = 1 / 60;
    g.draw();
    const pen = penetration(g);
    if (pen.depth > maxPen) { maxPen = pen.depth; penWhat = pen.what; }
    const camJump = Math.hypot(g.camX - prevCamX, g.camY - prevCamY);
    const teleported = Math.hypot(g.px - prevPx, g.py - prevPy) > 120;
    if (i > 40 && !teleported && camJump > maxCamJump) {
      maxCamJump = camJump;
      camJumpAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} district=${g.districtId} view=${Math.round(g.viewW)}x${Math.round(g.viewH)} cam=${Math.round(prevCamX)},${Math.round(prevCamY)}->${Math.round(g.camX)},${Math.round(g.camY)} lim=${Math.round(g.camLimitL)},${Math.round(g.camLimitR)},${Math.round(g.camLimitT)},${Math.round(g.camLimitB)} scale=${g.camScaleCur?.toFixed(3)} seat=${g.camSeat?.toFixed(2)} gr=${g.grounded}`;
    }
    prevCamX = g.camX; prevCamY = g.camY;
    prevPx = g.px; prevPy = g.py;
    if (g.districtId !== districtSeq[districtSeq.length - 1])
      districtSeq.push(g.districtId);
    const place = g.placeName();
    if (place !== placeSeq[placeSeq.length - 1]) placeSeq.push(place);
    if (i > 40) {
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      minSX = Math.min(minSX, sx); maxSX = Math.max(maxSX, sx);
      if (sy < minSY) { minSY = sy;
        minSYAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} vy=${Math.round(g.vy)} gr=${g.grounded} district=${g.districtId}`; }
      maxSY = Math.max(maxSY, sy);
    }
    if (process.env.SIM_TRACE && String(floor) === process.env.SIM_TRACE &&
        i % 10 === 0)
      console.error("trace", i, "cx", Math.round(p.cx()), "h", Math.round(p.h()),
        "cam", Math.round(g.camX), Math.round(g.camY),
        "view", Math.round(g.viewW), Math.round(g.viewH),
        "vy", Math.round(g.vy), "gr", g.grounded, "wi", wi,
        "district", g.districtId, "seat", g.camSeat?.toFixed(2),
        "kicks", g.airKicks, "glide", g.gliding,
        "airJ", g.airJumps, "/", g.airJumpMax);
    if (opts.done?.(p.cx(), p.h()))
      return { ok: true, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `cx=${Math.round(p.cx())} h=${Math.round(p.h())} wi=${wi}/${route.length}` };
    if (i - lastProgressFrame > 60 * 45)
      return { ok: false, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `停滞 cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length} target=${JSON.stringify(wp)} grounded=${g.grounded}` };
  }
  return { ok: false, frames: maxFrames, maxPen, penWhat, maxCamJump, camJumpAt,
    districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
    minScreenY: minSY, maxScreenY: maxSY, minSYAt,
    detail: `時間切れ cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}` };
}

// 工房の地面（開始位置）から登り入口までの接近路。
// ブロック上→画廊285→各階の入口棚。
const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620], [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};


// ---------- 全階: 工房地面から次階の床まで実キーで登る ----------
function climb(id: number, cssW: number, cssH: number, label: string) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const rec = recordCamera(g);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route, {
    seconds: 90, done: (_cx, h) => g.grounded && h >= 1920 });
  console.log(label, JSON.stringify({
    ok: r.ok, sec: Math.round(r.frames / 6) / 10,
    maxPen: Math.round(r.maxPen * 10) / 10,
    scale: [rec.sMin, rec.sMax],
    maxExcess: Math.round(rec.maxExcess * 10) / 10,
    screenX: [Math.round(rec.minSX * 100) / 100,
      Math.round(rec.maxSX * 100) / 100],
    screenY: [Math.round(rec.minSY * 100) / 100,
      Math.round(rec.maxSY * 100) / 100],
    detail: r.detail }));
  check(`${label}: 実キーで次階の床まで登り切れる`, r.ok, r.detail);
  check(`${label}: 登りで壁・床へ入り込まない`, r.maxPen <= 2,
    `maxPen=${r.maxPen.toFixed(1)} ${r.penWhat}`);
  checkCamera(label, rec);
}
for (let id = 1; id <= 6; id++) climb(id, 390, 844, `${id}F登り390幅`);
climb(4, 1280, 800, "4F登り通常幅");
climb(1, 1280, 800, "1F登り通常幅");

coreRegression();
finish();
