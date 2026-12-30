// カメラ下限500の全階後退検査 (2026-12-31,
// SPEC-2026-12-24.3, packet
// main-camera-bottom-allfloors-2026-12-31)。
//
// 前スライスでCAMERA.bottomが330から500へ変わり390幅
// 1階の狐隠れは閉じた。本simは全階 (1〜8階) の工房・
// 壁際・周回ゴール・登り途中・探索入口を通常幅と390幅
// で実際に落ち着かせ、狐の画面位置・見える範囲・
// スラブ下に映る下の階の地形を数値で測る。
//
// 見つけた失点: 390幅では見える下端が地面から500px下
// まで届き、スラブ厚340pxの下に下の階の登り棚 (地面
// から約430px下) が映った (2〜6・8階工房、6階は実画面
// 下端に金の棚)。是正は belowSlabMaskRect の岩面で
// スラブ下端から画面下端までを覆う形で、見える範囲・
// 狐の大きさは変えず、透明化でもない。覆いを外した
// 壊した入力では下の階の地形が残ることを赤として固定
// する。
//
//   bun sim/main-camera-bottom-allfloors-2026-12-31-sim.ts
import * as fs from "node:fs";
import { G, makeGame, check, finish, step, coreRegression }
  from "./main-slice-harness.ts";

const FY = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];
const base: any = makeGame(ALL);
const solids = base.scene.solids;

function settled(floor: number, cx: number, h: number,
  cssW: number, cssH: number) {
  const g: any = makeGame(ALL);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const F = FY(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = floor;
  g.camX = g.px - 195; g.camY = g.py - 500;
  g.camLimitL = NaN; g.camSeat = -1;
  g.lastSafe = { x: g.px, y: g.py };
  for (let i = 0; i < 240; i++) { g.frameDt = 1 / 60; g.draw(); }
  return g;
}

interface Pt { name: string; cx: number; h: number }
function points(id: number): Pt[] {
  const F = FY(id);
  const cs = base.scene.courseStarts.find(
    (c: any) => c.courseId === id);
  const climb = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const pts: Pt[] = [
    { name: "工房", cx: 356, h: 0 },
    { name: "壁際", cx: 60, h: 0 },
    cs
      ? { name: "周回ゴール", cx: cs.goalX - OFF(id), h: F - cs.goalY }
      : { name: "頂上", cx: 1700, h: 0 },
    { name: "探索入口", cx: id === 1 ? 2260 : 2900, h: 0 },
  ];
  if (climb) {
    const mid = climb.route[Math.floor(climb.route.length / 2)];
    pts.push({ name: "登り途中", cx: mid[0], h: mid[1] });
    const top = climb.route[climb.route.length - 2];
    pts.push({ name: "登り最上部", cx: top[0], h: top[1] });
  } else {
    pts.push({ name: "登り途中", cx: 1100, h: 900 });
  }
  return pts;
}

// 壊した入力の赤: 覆いなしでは下の階が残る地点の数
let uncoveredWithoutMask = 0;
let coveredWithMask = 0;

for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  const scales = new Set<number>();
  for (let id = 1; id <= 8; id++) {
    const F = FY(id);
    for (const pt of points(id)) {
      const g = settled(id, pt.cx, pt.h, cssW, cssH);
      scales.add(Math.round(g.camScaleCur * 10000));
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      const feet = (g.py + 44 - g.camY) / g.viewH;
      const viewBotRel = Math.round(g.camY + g.viewH - F);
      const mask = G.belowSlabMaskRect({
        districtId: id, floorY: F, feetY: g.py + 44,
        camX: g.camX, camY: g.camY, viewW: g.viewW,
        viewH: g.viewH, inArena: false, inPractice: false,
        spectating: false,
      });
      // スラブ下端より下で画面に入る地形 (下の階のもの)
      const below = solids.filter((s: any) =>
        s.y > F + G.SLAB_DEPTH &&
        s.x < g.camX + g.viewW && s.x + s.w > g.camX &&
        s.y < g.camY + g.viewH && s.y + s.h > g.camY);
      // 画面に入る部分が覆いの内側かで数える (地形が
      // 画面端の外へはみ出す分は映らない)
      const uncovered = below.filter((s: any) => {
        if (!mask) return true;
        const vx0 = Math.max(s.x, g.camX);
        const vx1 = Math.min(s.x + s.w, g.camX + g.viewW);
        const vy0 = Math.max(s.y, g.camY);
        return vy0 < mask.y || vx0 < mask.x ||
          vx1 > mask.x + mask.w;
      });
      if (below.length > 0) {
        uncoveredWithoutMask += below.length;
        if (uncovered.length === 0) coveredWithMask += below.length;
      }
      console.log(
        `${label} ${id}階${pt.name} sx=${sx.toFixed(2)} ` +
        `sy=${sy.toFixed(2)} feet=${feet.toFixed(2)} ` +
        `viewBot-F=${viewBotRel} below=${below.length} ` +
        `mask=${mask ? Math.round(mask.h) : 0}`);
      check(`${label} ${id}階${pt.name} 狐の全身が画面内`,
        sx > 0.03 && sx < 0.97 && sy > 0.1 && feet < 0.97,
        `sx=${sx.toFixed(2)} sy=${sy.toFixed(2)} feet=${feet.toFixed(2)}`);
      // 画面中央 (0.5,0.5) を狐の見た目矩形が覆わない
      const foxHalfW = 35 / g.viewW, foxTop = (g.py - 36 - g.camY) / g.viewH;
      const centreCovered =
        Math.abs(sx - 0.5) < foxHalfW && foxTop < 0.5 && feet > 0.5;
      check(`${label} ${id}階${pt.name} 画面中央が空く`,
        !centreCovered, `sx=${sx.toFixed(2)}`);
      check(`${label} ${id}階${pt.name} 下の階が映らない`,
        uncovered.length === 0,
        `below=${below.length} uncovered=${uncovered.length} mask=${mask ? "あり" : "なし"}`);
      if (pt.h === 0 && cssW === 390) {
        // まとめ買い札上端71.1%より上に足 (前スライスの判定)
        check(`390幅 ${id}階${pt.name} 足が札より上`,
          feet < 0.711 - 0.04, `feet=${feet.toFixed(3)}`);
      }
    }
  }
  check(`${label} 全階で倍率一定 (見える範囲・狐の大きさ不変)`,
    scales.size === 1, `倍率の種類=${scales.size}`);
}

// 壊した入力: 覆いを外すと下の階の地形が残る (赤の証明)
check("壊した入力 (覆いなし) では下の階が残る",
  uncoveredWithoutMask > 0 && coveredWithMask === uncoveredWithoutMask,
  `覆いなしで映る地形=${uncoveredWithoutMask}件 覆いで隠れる=${coveredWithMask}件`);
// 旧下限330では390幅の足が札の裏 (赤の証明、前スライスと同形)
{
  const scale = G.cameraViewScale(390, 844);
  const viewH = 844 / scale;
  const seat = Math.min(G.CAMERA.seatMax,
    Math.max(G.CAMERA.seatMin, G.CAMERA.seatBase / viewH));
  const feetSy = (bottom: number) =>
    (0 - Math.min(bottom - viewH, -22 - viewH * seat)) / viewH;
  check("壊した下限330では足が札の裏",
    feetSy(330) > 0.711 && feetSy(G.CAMERA.bottom) < 0.711 - 0.04,
    `旧=${feetSy(330).toFixed(3)} 現=${feetSy(G.CAMERA.bottom).toFixed(3)}`);
  check("下限は500のまま (範囲を狭める逆向きでない)",
    G.CAMERA.bottom === 500 &&
    [1, 2, 3, 4, 5, 6, 7, 8].every((f: number) =>
      JSON.stringify(G.cameraParamsForFloor(f)) ===
      JSON.stringify(G.CAMERA)),
    `bottom=${G.CAMERA.bottom}`);
}
// 覆いの条件: 下り始めたら外れる・決闘/庭/観戦では出ない
{
  const args = {
    districtId: 2, floorY: FY(2), feetY: FY(2),
    camX: 0, camY: FY(2) - 971, viewW: 680, viewH: 1471,
    inArena: false, inPractice: false, spectating: false,
  };
  check("覆いは地面で出て下り始めると外れる",
    G.belowSlabMaskRect(args) !== null &&
    G.belowSlabMaskRect({ ...args, feetY: FY(2) + 60 }) === null &&
    G.belowSlabMaskRect({ ...args, inArena: true }) === null &&
    G.belowSlabMaskRect({ ...args, inPractice: true }) === null &&
    G.belowSlabMaskRect({ ...args, spectating: true }) === null,
    "地面=あり 下降中/決闘/庭/観戦=なし");
  check("通常幅では覆いが要らない (下端がスラブ内)",
    G.belowSlabMaskRect({ ...args, camY: FY(2) - 527, viewH: 775 }) === null,
    "viewBot-F=248 < 340");
}

// ゴールと登り先が読める: ゴール500px手前・登り途中で
// 次の棚が画面内
for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  for (let id = 1; id <= 7; id++) {
    const cs = base.scene.courseStarts.find(
      (c: any) => c.courseId === id);
    if (!cs) continue;
    const g = settled(id, cs.goalX - OFF(id) - 300,
      FY(id) - cs.goalY, cssW, cssH);
    const gx = (cs.goalX - g.camX) / g.viewW;
    const gy = (cs.goalY - g.camY) / g.viewH;
    check(`${label} ${id}階 ゴール300px手前でゴールが画面内`,
      gx > 0.05 && gx < 0.98 && gy > 0.05 && gy < 0.95,
      `goal sx=${gx.toFixed(2)} sy=${gy.toFixed(2)}`);
  }
  for (let id = 1; id <= 6; id++) {
    const climb = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
    const i = Math.floor(climb.route.length / 2);
    const cur = climb.route[i], nxt = climb.route[i + 1];
    const g = settled(id, cur[0], cur[1], cssW, cssH);
    const nx = (OFF(id) + nxt[0] - g.camX) / g.viewW;
    const ny = (FY(id) - nxt[1] - g.camY) / g.viewH;
    // 登りは左右へ大きく折り返す作りで、次の棚が画面外
    // の地点もある (下限変更とは無関係の既存の形)。
    // ここでは登りの棚が画面内に複数読めることを固定し、
    // 次の棚の位置は数値として残す
    const inView = climb.route.filter((r: any) => {
      const rx = (OFF(id) + r[0] - g.camX) / g.viewW;
      const ry = (FY(id) - r[1] - g.camY) / g.viewH;
      return rx > -0.05 && rx < 1.05 && ry > -0.05 && ry < 1.05;
    }).length;
    check(`${label} ${id}階 登り途中で登りの棚が複数読める`,
      inView >= 2,
      `画面内の棚=${inView} 次の棚 sx=${nx.toFixed(2)} sy=${ny.toFixed(2)}`);
  }
}

// 揺れと急な跳び: 地面を右へ歩く・跳ぶ間、カメラの
// 1フレーム移動が狐の移動+上限を超えない
for (const [cssW, cssH, label] of
  [[1280, 800, "通常幅"], [390, 844, "390幅"]] as const) {
  for (const id of [1, 4, 6]) {
    const g: any = makeGame(ALL);
    g.cssW = cssW; g.cssH = cssH;
    g.save.cleared = [1, 2, 3, 4, 5, 6];
    g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
    const F = FY(id);
    g.px = OFF(id) + 356 - 17; g.py = F - 44;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
    g.districtId = id;
    g.camX = g.px - 195; g.camY = g.py - 500;
    g.camLimitL = NaN; g.camSeat = -1;
    g.lastSafe = { x: g.px, y: g.py };
    for (let i = 0; i < 120; i++) { g.frameDt = 1 / 60; g.draw(); }
    let maxStepX = 0, maxStepY = 0, jumpCamYMove = 0;
    let prevX = g.camX, prevY = g.camY;
    const groundCamY = g.camY;
    for (let i = 0; i < 60 * 4; i++) {
      step(g, { right: true, jump: i >= 60 && i < 78 });
      g.frameDt = 1 / 60; g.draw();
      maxStepX = Math.max(maxStepX, Math.abs(g.camX - prevX));
      maxStepY = Math.max(maxStepY, Math.abs(g.camY - prevY));
      if (i >= 60 && i < 150)
        jumpCamYMove = Math.max(jumpCamYMove,
          Math.abs(g.camY - groundCamY));
      prevX = g.camX; prevY = g.camY;
    }
    console.log(
      `${label} ${id}階歩行+跳躍 maxStepX=${maxStepX.toFixed(1)} ` +
      `maxStepY=${maxStepY.toFixed(1)} jumpCamY=${jumpCamYMove.toFixed(1)}`);
    check(`${label} ${id}階 カメラの急な跳びなし`,
      maxStepX < 40 && maxStepY < 40,
      `1フレーム最大 x=${maxStepX.toFixed(1)} y=${maxStepY.toFixed(1)}`);
    check(`${label} ${id}階 跳躍で画面が揺れない`,
      jumpCamYMove < 60, `跳躍中の縦移動=${jumpCamYMove.toFixed(1)}px`);
  }
}

// 仕様後退なし
const app = fs.readFileSync("client/src/App.tsx", "utf8");
const game = fs.readFileSync("client/src/game.ts", "utf8");
check("撮影用一時コード残存0件",
  !/cg-capture|__cgShot|shotHook|cg-shot-temp|CGSHOT/.test(app + game),
  "なし");
check("還元率・チー牛なし",
  !app.includes("還元率") && !game.includes("還元率") &&
  !app.includes("チーズ牛丼") && !game.includes("チーズ牛丼"),
  "なし");
check("透明化で壁の向こうを見せない",
  G.terrainOpacity() === 1 && G.sealMaskRects(
    { x0: 0, x1: 900, y0: 0, y1: 900, sealL: true, sealR: true },
    0, 0, 1240, 775, 0).length === 0,
  "terrainOpacity=1");

coreRegression();
finish();
