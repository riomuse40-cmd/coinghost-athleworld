// カメラ一定化・上の階へのアスレ・壁キック発動条件
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-camera-upper-wallkick-2026-12-26)。
// ユーザー判定「カメラがクソ気持ち悪い」「視点はずっと
// 大きい方で一定」「壁に触れただけで勝手に壁キックする」
// への是正を、出荷Gameの実物理・実キー・実描画座標で
// 直接assertする。ソース文字列の代理条件にしない。
//
// 是正前の実測 (同条件の測定コード、2026-12-26):
//   倍率 1280x800: 西部屋1.689 / 封印内1.419 / 屋根・東1.400
//     → 変動0.270。ゲート往復中の実倍率も1.419..1.689
//   ゲート通過のカメラ跳び: 390幅で558.0px/frame、
//     1280幅で861.5px/frame (倍率の緩和も重なった)
//   壁キック: 三段ジャンプ残りありの新規押下で発動
//     (空中ジャンプ未消費)、↑長押しで壁接触中に2回自動発動
// 是正後: 倍率は大きい方で一定 (変動0)、カメラ移動は
// 狐自身の移動+720px/s (60Hzで12px/frame) 以内、
// 壁キックは空中ジャンプ使い切り+壁接触+空中での
// 新規押下の全条件がそろう場合だけ発動する。
//
//   bun sim/main-camera-upper-wallkick-2026-12-26-sim.ts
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
  shakeFlips: number; minSX: number; maxSX: number;
  minSY: number; maxSY: number;
}
function recordCamera(g: any): CamRec {
  const rec: CamRec = { frames: 0, sMin: 9, sMax: 0,
    maxExcess: 0, excessAt: "", foxOff: 0, shakeFlips: 0,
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
        // 揺れ: 大きな移動が次フレームで逆向きになる往復
        if ((Math.abs(dx) > 6 && Math.abs(prevDx) > 6 &&
            Math.sign(dx) !== Math.sign(prevDx)) ||
            (Math.abs(dy) > 6 && Math.abs(prevDy) > 6 &&
            Math.sign(dy) !== Math.sign(prevDy)))
          rec.shakeFlips++;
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
    `往復=${rec.shakeFlips}回 画面外=${rec.foxOff}フレーム 画面x=${rec.minSX.toFixed(2)}..${rec.maxSX.toFixed(2)} 画面y=${rec.minSY.toFixed(2)}..${rec.maxSY.toFixed(2)}`);
}

// ---------- 倍率そのもの: 場所で変わらず大きい方 ----------
{
  const wide = [758, 902, 984, 2600, 23400].map(
    (w) => G.cameraViewScale(1280, 800, w));
  const phone = [758, 902, 984, 2600].map(
    (w) => G.cameraViewScale(390, 844, w));
  // 2026-12-26視点拡大で見える幅は1200相当へ広がった
  // （758相当ではユーザーの画面で変わって見えなかった）。
  // 一定であることは不変。
  check("1280幅の倍率は区画幅によらず大きく一定",
    wide.every((s: number) => s === wide[0]) &&
      Math.abs((wide[0] as number) - 1280 / 1240) < 1e-9,
    `倍率=${wide.map((s: number) => s.toFixed(3)).join("/")}`);
  check("390幅の倍率は区画幅によらず一定",
    phone.every((s: number) => s === phone[0]),
    `倍率=${phone.map((s: number) => s.toFixed(3)).join("/")}`);
  check("1フレーム移動上限の定数が720px/s",
    G.CAMERA_STEP_EXCESS === 720, `上限=${G.CAMERA_STEP_EXCESS}px/s`);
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
    // 2026-12-27: ロープは地形へ掛かる。Fキーは押し続けで
    // なく叩く操作なので、掛ける・離すとも脈打たせる
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
    if (mode === "chimney5" || mode === "chimney6") {
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 45 && p.h() < wp[1] - 120) { attack = true; jump = false; }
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

// ---------- 壁キック条件表: 発動1件・不発動4件+派生 ----------
function tallWall(g: any) {
  return g.scene.solids.find(
    (s: any) => s.h >= 1500 && s.w <= 60 && !s.oneWay);
}
function wkSetup(techs: string[], side: 1 | -1, airJumps: number) {
  const g: any = makeGame(techs);
  const wall = tallWall(g);
  g.px = side > 0 ? wall.x - 36 : wall.x + wall.w + 2;
  g.py = wall.y + 300; g.vx = 0; g.vy = 200;
  g.grounded = false; g.airJumps = airJumps; g.airKicks = 0;
  g.airStartY = g.py;
  g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
  g.gliding = false; g.dashTime = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  return { g, wall };
}
// 発動: 三段使い切り+壁接触+空中で新規押下 (左右)
for (const side of [1, -1] as const) {
  const { g } = wkSetup(["double", "triple"], side, 2);
  step(g, { right: side > 0, left: side < 0, jump: true });
  check(`壁キック発動 ${side > 0 ? "右壁" : "左壁"}: 三段使い切り+接触+新規押下`,
    g.airKicks === 1 && Math.sign(g.vx) === -side &&
      Math.abs(g.vx) > 200 && g.vy < -500,
    `kicks=${g.airKicks} vx=${Math.round(g.vx)} vy=${Math.round(g.vy)}`);
}
// 不発動1: 壁接触のみ (キーなし)
{
  const { g } = wkSetup(["double", "triple"], 1, 2);
  for (let i = 0; i < 90; i++) step(g, { right: true });
  check("壁キック不発動: 壁接触のみでキーなし",
    g.airKicks === 0, `kicks=${g.airKicks} vy=${Math.round(g.vy)}`);
}
// 不発動2: 三段ジャンプ残りあり (押下は空中ジャンプになる)
{
  const { g } = wkSetup(["double", "triple"], 1, 0);
  step(g, { right: true, jump: true });
  check("壁キック不発動: 三段ジャンプ残りあり",
    g.airKicks === 0 && g.airJumps === 1 && g.vy < -500,
    `kicks=${g.airKicks} 空中J=${g.airJumps} vy=${Math.round(g.vy)}`);
  // 二段だけ残っている場合も同じ
  const s2 = wkSetup(["double", "triple"], 1, 1);
  step(s2.g, { right: true, jump: true });
  check("壁キック不発動: 三段だけ残っている",
    s2.g.airKicks === 0 && s2.g.airJumps === 2,
    `kicks=${s2.g.airKicks} 空中J=${s2.g.airJumps}`);
}
// 不発動3: 地上 (押下は地上ジャンプになる)
{
  const g: any = makeGame(["double", "triple"]);
  const wall = tallWall(g);
  g.px = wall.x - 36; g.py = 700 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.airJumps = 2; g.airKicks = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  step(g, { right: true, jump: true });
  check("壁キック不発動: 地上で壁際の押下",
    g.airKicks === 0 && g.vy < -500,
    `kicks=${g.airKicks} vy=${Math.round(g.vy)}`);
}
// 不発動4: キー押し続け (長押しでは自動発動しない)
{
  const { g } = wkSetup(["double", "triple"], 1, 2);
  g.input = { ...g.input, jump: true }; // 接触前から押し続け
  for (let i = 0; i < 90; i++) step(g, { right: true, jump: true });
  check("壁キック不発動: ↑押し続けで壁接触",
    g.airKicks === 0, `kicks=${g.airKicks} vy=${Math.round(g.vy)}`);
}
// 派生: 接触前に押して押し続けたまま接触しても発動しない
{
  const g: any = makeGame(["double", "triple", "glide"]);
  const wall = tallWall(g);
  g.px = wall.x - 34 - 90; g.py = wall.y + 300;
  g.vx = 380; g.vy = 200;
  g.grounded = false; g.airJumps = 2; g.airKicks = 0;
  g.airStartY = g.py;
  g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
  g.gliding = false; g.dashTime = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  step(g, { right: true, jump: true }); // 接触前に新規押下
  for (let i = 0; i < 60; i++) step(g, { right: true, jump: true });
  check("壁キック不発動: 接触前の押下を持ち込まない",
    g.airKicks === 0, `kicks=${g.airKicks} gliding=${g.gliding}`);
}
// 派生: 空中ジャンプを持っていない新規でも発動する
{
  const { g } = wkSetup([], 1, 0);
  step(g, { right: true, jump: true });
  check("壁キック発動: 空中ジャンプ未所持の新規",
    g.airKicks === 1 && g.vx < -200 && g.vy < -500,
    `kicks=${g.airKicks} vx=${Math.round(g.vx)} vy=${Math.round(g.vy)}`);
}
// 派生: 滑空所持でも発動条件がそろえば翼でなく蹴る
{
  const { g } = wkSetup(ALL, 1, 2);
  step(g, { right: true, jump: true });
  check("壁キック発動: 滑空所持・三段使い切り・接触・新規押下",
    g.airKicks === 1 && !g.gliding && g.vx < -200,
    `kicks=${g.airKicks} gliding=${g.gliding} vx=${Math.round(g.vx)}`);
}
// 繰り返し蹴っても壁を登れない (新規押下の連打でも)
for (const techs of [[], ALL]) {
  const g: any = makeGame(techs);
  const wall = tallWall(g);
  g.px = wall.x - 36; g.py = wall.y + 300;
  g.vx = 0; g.vy = 0; g.grounded = false;
  g.airJumps = 99; g.airStartY = g.py; g.airKicks = 0;
  g.lastKickSol = null; g.lastKickLock = 0;
  g.save.glideAuto = false;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  const y0 = g.py;
  let minPy = g.py, maxKicks = 0;
  for (let f = 0; f < 60 * 15 && !g.grounded; f++) {
    step(g, { right: true, jump: f % 10 < 8 });
    minPy = Math.min(minPy, g.py);
    maxKicks = Math.max(maxKicks, g.airKicks);
  }
  check(`繰り返し蹴っても壁を登れない [${techs.join(",") || "購入なし"}]`,
    maxKicks >= 2 && y0 - minPy <= 160 && g.grounded && g.py > y0,
    `kicks=${maxKicks} gain=${Math.round(y0 - minPy)}px grounded=${g.grounded}`);
}

// ---------- 技なし・壁キックのみで技ゲートを越えられない ----------
const GATE_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide", 5: "rope", 6: "dash",
};
function gateAttempt(id: number, techs: string[]) {
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const g: any = makeGame(techs);
  g.save.hat = "pirate"; g.save.outfit = "ninja";
  g.save.effect = "crownlight";
  g.save.ownedHats = ["pirate"]; g.save.ownedOutfits = ["ninja"];
  g.save.ownedEffects = ["crownlight"];
  const entry = def.route[0] as [number, number];
  const gate = def.gate as [number, number];
  const p = place(g, id, entry[0], entry[1]);
  let maxH = p.h(), held = false, reached = false, kicks = 0;
  for (let i = 0; i < 60 * 12; i++) {
    const dx = gate[0] - p.cx();
    let jump = false;
    if (g.grounded) jump = true;
    // 空中でも押し直し続ける: 壁キック条件がそろえば蹴る試行
    else if (!g.gliding && g.vy > -60) jump = !held;
    else if (held && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: dx < -10, right: dx > 10, jump,
      dash: i % 90 === 0, attack: i % 120 === 0 });
    kicks = Math.max(kicks, g.airKicks);
    maxH = Math.max(maxH, p.h());
    if (g.grounded && Math.abs(p.cx() - gate[0]) < 75 &&
        Math.abs(p.h() - gate[1]) < 45) reached = true;
    if (p.cx() < -900 || p.cx() > 1800 || p.h() < -200) break;
  }
  return { reached, maxH, kicks };
}
for (let id = 1; id <= 6; id++) {
  const gate = GATE_TECH[id] as string;
  const heldBefore = (CLIMB_TECHS[id] as string[])
    .filter((t) => t !== gate);
  const r = gateAttempt(id, heldBefore);
  check(`${id}F 技なし・最大装備・壁キック試行で登り入口ゲートを越えられない`,
    !r.reached,
    `maxH=${Math.round(r.maxH)} kicks=${r.kicks} 対象技=${gate}`);
}

coreRegression();
finish();
