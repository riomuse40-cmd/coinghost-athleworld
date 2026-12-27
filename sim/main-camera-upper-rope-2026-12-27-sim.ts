// カメラ・上の階アスレ・星屑ロープ (2026-12-27,
// SPEC-2026-12-24.2, packet main-camera-upper-rope-2026-12-27)。
// ユーザー判定「カメラと上の階へ行くアスレの両方が
// バグっている」「結晶で発動じゃなくてすべてのもので
// できるようにして／結晶を消して／点線の表示も消して」
// 「すべてのものが揺れ動いてる／特にギャンブルホール」
// への是正を、出荷Gameの実物理・実キー・実描画座標で
// 直接assertする。
//
// 是正前の実測 (2026-12-27, 同条件の測定コード):
//   結晶317個、点線表示あり
//   ロープ使用6秒でカメラ横移動範囲699px・縦208px、
//     ギャンブルホール建物の画面位置範囲722px、
//     狐の画面y最小0.183 (上端寄り)
//   登攀パイロット: 5F停滞・壁への入り込み34px・
//     画面x最大1.00。登り棚の幅は2Fで120〜150px
// 是正後: 結晶0・点線なし、ロープは地形・足場・壁・
// 建物へ狙いどおり掛かり、振れ中もカメラはほぼ止まり
// 建物の画面位置が揺れず、全階を実キーで登り切れ、
// 技なし・技OFF・ロープだけでは門を越えられない。
//
//   bun sim/main-camera-upper-rope-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
};

function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor), h: () => F - (g.py + 44) };
}
function frame(g: any, inp: any) {
  step(g, inp); g.frameDt = 1 / 60; g.draw();
}

// ---------- 結晶・点線・案内文 ----------
{
  const g: any = makeGame(ALL);
  check("結晶の物体が0個", g.ropeAnchors().length === 0,
    `結晶=${g.ropeAnchors().length}個`);
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("ロープの点線表示がない",
    !src.includes("setLineDash([8, 7])"), "点線[8,7]なし");
  const ropeDef = G.ABILITIES.find((a: any) => a.id === "rope");
  check("案内文が結晶前提でない",
    !ropeDef.desc.includes("結晶") && !ropeDef.how.includes("結晶") &&
      !app.includes("点線で結ばれた"),
    `desc=${ropeDef.desc}`);
}

// ---------- 狙いどおり掛かる: 建物・足場・壁・ブロック ----------
{
  // ギャンブルホール建物 (広間 x1240, 屋根 y516)
  const g: any = makeGame(ALL);
  g.px = 1000 - 17; g.py = 700 - 44; g.grounded = true;
  g.districtId = 1; g.facing = 1;
  g.input = { ...g.input, right: true, down: true };
  const t = g.ropeTarget();
  check("建物へ狙いどおり掛かる",
    !!t && t.x >= 1150 && t.x <= 1330 && t.y >= 500 && t.y <= 700,
    `掛け先=${JSON.stringify(t && [Math.round(t.x), Math.round(t.y)])}`);
  check("建物へ発動できる", g.tryRope() && !!g.ropeAnchor, "");
}
{
  // 足場: 1F登り棚の下から上向き。真上にある一番
  // 近い棚は h970 棚 (x24..304) で、その下面
  // (700-970+22=-248) に掛かるのが正しい
  // (2026-12-27 3重確認: 旧期待 h1150 棚は、その
  // 手前に h970 棚が入った地形変更で古くなっていた。
  // 遠い棚へ素通りして掛かる方が不具合になる)。
  const g: any = makeGame(ALL);
  place(g, 1, 220, 900);
  g.grounded = false;
  g.input = { ...g.input, jump: true };
  const t = g.ropeTarget();
  check("足場へ狙いどおり掛かる",
    !!t && Math.abs(t.y - (700 - 970 + 22)) < 30,
    `掛け先=${JSON.stringify(t && [Math.round(t.x), Math.round(t.y)])}`);
}
{
  // 壁: 2Fコースの二段壁 (local x1380, h300) へ横向き
  const g: any = makeGame(ALL);
  place(g, 2, 1150, 60);
  g.grounded = false;
  g.input = { ...g.input, right: true, down: true };
  const t = g.ropeTarget();
  check("壁へ狙いどおり掛かる",
    !!t && Math.abs(t.x - (OFF(2) + 1380)) < 80,
    `掛け先=${JSON.stringify(t && [Math.round(t.x - OFF(2)), Math.round(t.y)])}`);
}
{
  // 画面を押した場所: 狙いの角度を直接与える
  const g: any = makeGame(ALL);
  g.px = 1080 - 17; g.py = 700 - 44; g.grounded = true;
  g.districtId = 1;
  g.aimAngle = Math.atan2(540 - 672, 1240 - 1080);
  g.pointerAimAt = g.time;
  const t = g.ropeTarget();
  check("押した場所の向きへ掛かる",
    !!t && t.x > 1100,
    `掛け先=${JSON.stringify(t && [Math.round(t.x), Math.round(t.y)])}`);
}

// ---------- 振れ中のカメラ・建物の固定・狐の位置 ----------
{
  const g: any = makeGame(ALL);
  g.cssW = 1280; g.cssH = 800;
  g.px = 1000 - 17; g.py = 700 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.districtId = 1; g.facing = 1;
  for (let i = 0; i < 70; i++) frame(g, {});
  g.input = { ...g.input, right: true };
  const attached = g.tryRope() && !!g.ropeAnchor;
  check("広間で建物へ掛けて振れる", attached,
    `掛け先=${JSON.stringify(g.ropeAnchor && [Math.round(g.ropeAnchor.x), Math.round(g.ropeAnchor.y)])}`);
  let minCamX = 1e9, maxCamX = -1e9, minCamY = 1e9, maxCamY = -1e9;
  let minSY = 9, maxSY = -9, minSX = 9, maxSX = -9;
  let bMin = 1e9, bMax = -1e9, flips = 0, prevDx = 0, prevCamX = g.camX;
  let minFoxX = 1e9, maxFoxX = -1e9, maxSpeed = 0;
  for (let i = 0; i < 60; i++)
    frame(g, { right: g.vx >= 0, left: g.vx < 0 });
  prevCamX = g.camX;
  for (let i = 0; i < 60 * 6; i++) {
    // 振れに合わせて漕ぐ (実キー左右)
    const right = g.vx >= 0;
    frame(g, { right, left: !right });
    minCamX = Math.min(minCamX, g.camX); maxCamX = Math.max(maxCamX, g.camX);
    minCamY = Math.min(minCamY, g.camY); maxCamY = Math.max(maxCamY, g.camY);
    const sx = (g.px + 17 - g.camX) / g.viewW;
    const sy = (g.py + 22 - g.camY) / g.viewH;
    minSX = Math.min(minSX, sx); maxSX = Math.max(maxSX, sx);
    minSY = Math.min(minSY, sy); maxSY = Math.max(maxSY, sy);
    const bx = (1240 - g.camX) * g.camScaleCur;
    bMin = Math.min(bMin, bx); bMax = Math.max(bMax, bx);
    const dx = g.camX - prevCamX;
    if (Math.abs(dx) > 3 && Math.abs(prevDx) > 3 &&
        Math.sign(dx) !== Math.sign(prevDx)) flips++;
    prevDx = dx; prevCamX = g.camX;
    minFoxX = Math.min(minFoxX, g.px); maxFoxX = Math.max(maxFoxX, g.px);
    maxSpeed = Math.max(maxSpeed, Math.hypot(g.vx, g.vy));
  }
  console.log("振れ中", JSON.stringify({
    camXRange: Math.round(maxCamX - minCamX),
    camYRange: Math.round(maxCamY - minCamY),
    buildingRangePx: Math.round(bMax - bMin),
    foxScreenX: [+minSX.toFixed(2), +maxSX.toFixed(2)],
    foxScreenY: [+minSY.toFixed(2), +maxSY.toFixed(2)],
    swingRange: Math.round(maxFoxX - minFoxX),
    maxSpeed: Math.round(maxSpeed), flips }));
  check("振れ幅と勢いが出る",
    maxFoxX - minFoxX >= 240 && maxSpeed >= 480,
    `振れ幅=${Math.round(maxFoxX - minFoxX)}px 最大速度=${Math.round(maxSpeed)}`);
  check("振れ中もカメラがほぼ止まる",
    maxCamX - minCamX <= 260 && maxCamY - minCamY <= 90 && flips === 0,
    `カメラ横範囲=${Math.round(maxCamX - minCamX)}px 縦範囲=${Math.round(maxCamY - minCamY)}px 往復=${flips}回`);
  check("建物の画面位置が揺れない",
    bMax - bMin <= 270,
    `ギャンブルホール画面位置範囲=${Math.round(bMax - bMin)}px`);
  check("狐が画面内に保たれ上端へ張り付かない",
    minSX > 0.04 && maxSX < 0.96 && minSY > 0.14 && maxSY < 0.92,
    `画面x=${minSX.toFixed(2)}..${maxSX.toFixed(2)} 画面y=${minSY.toFixed(2)}..${maxSY.toFixed(2)}`);
  // 離したいときに離れる: Fキーで即離れ、勢いが残る
  const speedBefore = Math.hypot(g.vx, g.vy);
  g.ropeCdUntil = 0;
  const released = g.tryRope() && !g.ropeAnchor;
  const speedAfter = Math.hypot(g.vx, g.vy);
  check("Fキーで離れて勢いが残る",
    released && speedAfter >= speedBefore * 0.85,
    `速度${Math.round(speedBefore)}→${Math.round(speedAfter)}`);
  // 着地まで実キーで通る
  let landed = false;
  for (let i = 0; i < 60 * 4; i++) {
    frame(g, {});
    if (g.grounded) { landed = true; break; }
  }
  check("離脱後に着地できる", landed, `grounded=${g.grounded}`);
}

// ---------- 巻き取りで登り、↑押し直しで跳んで離れる ----------
{
  const g: any = makeGame(ALL);
  // 5F煙突の中 (local x240付近、壁の間)
  place(g, 5, 240, 620);
  g.grounded = false;
  g.input = { ...g.input, jump: true };
  const attached = g.tryRope() && !!g.ropeAnchor;
  const y0 = g.py;
  let minY = g.py;
  for (let i = 0; i < 90; i++) {
    step(g, { jump: true });
    minY = Math.min(minY, g.py);
  }
  console.log("巻き取り", JSON.stringify({
    attached, rise: Math.round(y0 - minY),
    anchor: g.ropeAnchor && [Math.round(g.ropeAnchor.x - OFF(5)),
      Math.round(FLOOR_Y(5) - g.ropeAnchor.y)] }));
  check("煙突の壁へ掛けて巻き取りで登れる",
    attached && y0 - minY >= 170 && !!g.ropeAnchor && g.ropeLen <= 95,
    `上昇=${Math.round(y0 - minY)}px 長さ=${Math.round(g.ropeLen)}`);
  step(g, {}); // ↑を離す
  step(g, { jump: true }); // 押し直し
  check("↑押し直しで跳んで離れる",
    !g.ropeAnchor && g.vy <= -560,
    `vy=${Math.round(g.vy)} attached=${!!g.ropeAnchor}`);
}

// ---------- ロープで門を越えられない ----------
function ropeGateAttempt(label: string, techs: string[],
    off: string[], setup: (g: any) => void,
    maxH: (g: any) => number, capH: number) {
  const g: any = makeGame(techs, off);
  setup(g);
  let peak = maxH(g);
  for (let i = 0; i < 60 * 10; i++) {
    if (!g.ropeAnchor) {
      g.ropeCdUntil = 0;
      g.input = { ...g.input, jump: true, right: i % 120 < 60,
        left: i % 120 >= 60 };
      if (!g.tryRope()) step(g, { jump: g.grounded, right: true });
      else step(g, { jump: true });
    } else if (g.ropeLen <= 80) {
      step(g, {});
      step(g, { jump: true, right: true });
    } else step(g, { jump: true });
    peak = Math.max(peak, maxH(g));
  }
  check(label, peak < capH, `最大高さ=${Math.round(peak)}px 上限=${capH}px`);
}
ropeGateAttempt("ロープだけでは1F登りの門を越えられない",
  ["rope"], [], (g) => { place(g, 1, 356, 0); },
  (g) => 700 - (g.py + 44), 700);
ropeGateAttempt("三段OFF+ロープでは2F登りの門を越えられない",
  ALL, ["triple"], (g) => { place(g, 2, 356, 0); },
  (g) => FLOOR_Y(2) - (g.py + 44), 860);
ropeGateAttempt("二段・三段なし+ロープでは2Fコースの壁を越えられない",
  ["rope"], [],
  (g) => { place(g, 2, 1150, 0); },
  (g) => FLOOR_Y(2) - (g.py + 44), 300);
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
        "airJ", g.airJumps, "/", g.airJumpMax,
        "rope", g.ropeAnchor ? [Math.round(g.ropeAnchor.x - OFF(floor)), Math.round(FLOOR_Y(floor) - g.ropeAnchor.y), Math.round(g.ropeLen)] : null,
        "vx", Math.round(g.vx));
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

// ---------- 全階: 工房地面から次階の床まで実キーで登る ----------
const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620], [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};
function climb(id: number, cssW: number, cssH: number, label: string) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route, {
    seconds: 90, done: (_cx, h) => g.grounded && h >= 1920 });
  console.log(label, JSON.stringify({
    ok: r.ok, sec: Math.round(r.frames / 6) / 10,
    maxPen: Math.round(r.maxPen * 10) / 10,
    screenX: [Math.round(r.minScreenX * 100) / 100,
      Math.round(r.maxScreenX * 100) / 100],
    screenY: [Math.round(r.minScreenY * 100) / 100,
      Math.round(r.maxScreenY * 100) / 100],
    detail: r.detail }));
  check(`${label}: 実キーで次階の床まで登り切れる`, r.ok, r.detail);
  check(`${label}: 登りで壁・床へ入り込まない`, r.maxPen <= 2,
    `maxPen=${r.maxPen.toFixed(1)} ${r.penWhat}`);
  check(`${label}: 狐が画面内に保たれる`,
    r.minScreenX > 0.01 && r.maxScreenX < 0.99 &&
      r.minScreenY > 0.08 && r.maxScreenY < 0.97,
    `画面x=${r.minScreenX.toFixed(2)}..${r.maxScreenX.toFixed(2)} 画面y=${r.minScreenY.toFixed(2)}..${r.maxScreenY.toFixed(2)}`);
}
for (let id = 1; id <= 6; id++) climb(id, 390, 844, `${id}F登り390幅`);
climb(1, 1280, 800, "1F登り通常幅");
climb(2, 1280, 800, "2F登り通常幅");
climb(5, 1280, 800, "5F登り通常幅");

// ---------- 技なし・技OFFでは登り入口の門を越えられない ----------
const GATE_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide", 5: "rope", 6: "dash",
};
function gateAttempt(id: number, techs: string[], off: string[] = []) {
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const g: any = makeGame(techs, off);
  g.save.hat = "pirate"; g.save.outfit = "ninja";
  g.save.effect = "crownlight";
  g.save.ownedHats = ["pirate"]; g.save.ownedOutfits = ["ninja"];
  g.save.ownedEffects = ["crownlight"];
  const entry = def.route[0] as [number, number];
  const gate = def.gate as [number, number];
  const p = place(g, id, entry[0], entry[1]);
  let maxH = p.h(), held = false, reached = false;
  for (let i = 0; i < 60 * 12; i++) {
    const dx = gate[0] - p.cx();
    let jump = false;
    if (g.grounded) jump = true;
    else if (!g.gliding && g.vy > -60) jump = !held;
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
for (let id = 1; id <= 6; id++) {
  const gate = GATE_TECH[id] as string;
  const heldBefore = (CLIMB_TECHS[id] as string[])
    .filter((t) => t !== gate);
  // ロープを持っていても門の技がなければ越えられない
  const withRope = [...new Set([...heldBefore, "rope"])]
    .filter((t) => t !== gate);
  const r = gateAttempt(id, withRope);
  check(`${id}F 門の技なし(ロープあり)で登り入口ゲートを越えられない`,
    !r.reached, `maxH=${Math.round(r.maxH)} 対象技=${gate}`);
  const rOff = gateAttempt(id, CLIMB_TECHS[id] as string[], [gate]);
  check(`${id}F 門の技OFFで登り入口ゲートを越えられない`,
    !rOff.reached, `maxH=${Math.round(rOff.maxH)} 対象技=${gate}`);
}

coreRegression();
finish();
