// 12:45〜12:53ユーザー判定の是正検査 (2026-12-27)。
// ユーザー画像7枚の欠陥を配置・カメラの数値で測る:
//  1. 結界の覆い (格子壁・巨大な黒い壁) の面積
//  2. 棚が柱を貫通する重なり
//  3. 強化ブロックと棘・棚の重なり
//  4. 意味不明位置のバネ (平地の救済バネ等)
//  5. ゴール判定 (棚の上=成立 / 棚の下=不成立)
//  6. カメラ: 全階同じ定数・狐が画面内・区画跳ねなし
//   bun sim/main-user-judgement-1245-1253-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, place, coreRegression }
  from "./main-slice-harness.ts";

const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const band = (y: number) => {
  const id = Math.floor((700 - y) / 1950) + 1;
  return id < 1 ? 0 : Math.min(8, id);
};
const ov = (a: any, b: any) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};

const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
const sc = g.scene;

// ---- 1. 結界の覆い: 全階・代表位置で面積0 ----
{
  let trials = 0, masked = 0, maxArea = 0;
  for (let id = 1; id <= 8; id++) {
    const F = FLOOR_Y(id), off = OFF(id);
    for (const lx of [200, 700, 900, 1200, 1500, 2000, 3000]) {
      for (const alt of [0, 400, 800, 1100]) {
        const px = off + lx, py = F - alt - 44;
        const b = G.cameraCompartmentBounds({
          districtId: id, px, py, inArena: false,
          inPractice: false, viewW: 1240,
        });
        const cam = G.clampCameraToBounds(
          px - 620, py - 350, 1240, 700, b);
        const rects = G.sealMaskRects(
          b, cam.x, cam.y, 1240, 700, F - 220);
        trials++;
        const area = rects.reduce(
          (s: number, r: any) => s + r.w * r.h, 0);
        if (area > 0) masked++;
        maxArea = Math.max(maxArea, area);
        // 狐は常に対象画面内 (端張り付き0.02〜0.98)
        const sx = (px + 17 - cam.x) / 1240;
        if (!(sx > 0.0 && sx < 1.0))
          check(`カメラ狐画面内 ${id}階 x${lx} alt${alt}`,
            false, `sx=${sx.toFixed(3)}`);
      }
    }
  }
  check("結界の覆い面積0 (格子壁・黒い壁なし)",
    masked === 0, `試行${trials} 覆いあり${masked} 最大面積${maxArea}`);
  // 狐の画面内位置の範囲 (通常幅1240 / 390幅680、全階)
  for (const viewW of [1240, 680]) {
    let lo = 1, hi = 0, n = 0;
    for (let id = 1; id <= 8; id++) {
      const F = FLOOR_Y(id), off = OFF(id);
      for (const lx of [200, 700, 900, 1200, 1500, 2000, 3000]) {
        for (const alt of [0, 400, 800, 1100]) {
          const px = off + lx, py = F - alt - 44;
          const b = G.cameraCompartmentBounds({
            districtId: id, px, py, inArena: false,
            inPractice: false, viewW,
          });
          const cam = G.clampCameraToBounds(
            px - viewW / 2, py - 350, viewW, 700, b);
          const sx = (px + 17 - cam.x) / viewW;
          lo = Math.min(lo, sx); hi = Math.max(hi, sx); n++;
        }
      }
    }
    check(`カメラ狐画面内位置 視界幅${viewW}`,
      lo > 0 && hi < 1,
      `試行${n} 左端比${lo.toFixed(3)}〜${hi.toFixed(3)}`);
  }
}

// ---- 2. 棚×柱の貫通 / 3. 強化×棘・棚の重なり ----
{
  const shelves = sc.solids.filter((s: any) =>
    s.h <= 30 && ["platform", "cloud", "ice"].includes(s.kind));
  const pillars = sc.solids.filter((s: any) =>
    s.h >= 100 && s.w <= 90 && s.kind !== "block");
  let pen = 0, penArea = 0;
  const penByFloor: Record<number, number> = {};
  for (const sh of shelves) for (const p of pillars) {
    const a = ov(sh, p);
    if (a > 0) {
      pen++; penArea += a;
      const f = band(sh.y);
      penByFloor[f] = (penByFloor[f] ?? 0) + 1;
    }
  }
  console.log("棚×柱 階別", JSON.stringify(penByFloor));
  check("棚が柱を貫通しない", pen === 0,
    `貫通${pen}件 面積${penArea}`);

  let blkOv = 0, blkArea = 0;
  const blkByFloor: Record<number, number> = {};
  for (const b of sc.blocks) {
    const br = { x: b.x, y: b.y, w: 52, h: 52 };
    for (const sp of sc.spikes) {
      const a = ov(br, sp);
      if (a > 0) {
        blkOv++; blkArea += a;
        const f = band(b.y);
        blkByFloor[f] = (blkByFloor[f] ?? 0) + 1;
      }
    }
    for (const sh of shelves) {
      const a = ov(br, sh);
      if (a > 0) {
        blkOv++; blkArea += a;
        const f = band(b.y);
        blkByFloor[f] = (blkByFloor[f] ?? 0) + 1;
      }
    }
  }
  console.log("強化×棘棚 階別", JSON.stringify(blkByFloor));
  check("強化とアスレ棚・棘の重なり面積0", blkOv === 0,
    `重なり${blkOv}件 面積${blkArea}`);
}

// ---- 4. バネ: 課程内は着地棚が真上にあるものだけ ----
{
  // 課程区画 (結界内 x736..1638) のバネは、真上700px以内に
  // 着地できる棚があること。平地で跳んでも棚に届かない
  // バネは意味不明として数える。
  let bad = 0;
  const list: string[] = [];
  for (const sp of sc.springs) {
    const f = band(sp.y);
    if (f < 1 || f > 7) continue;
    const lx = sp.x - OFF(f);
    if (lx < 736 || lx > 1638) continue;
    const shelfAbove = sc.solids.some((s: any) =>
      s.h <= 30 && sp.x >= s.x - 60 && sp.x <= s.x + s.w + 60 &&
      s.y < sp.y - 80 && s.y > sp.y - 760);
    const goalAbove = sc.courseStarts.some((cs: any) =>
      cs.courseId === f && sp.x >= cs.goalMinX - 60 &&
      sp.x <= cs.goalMaxX + 60 && cs.goalY < sp.y - 80 &&
      cs.goalY > sp.y - 760);
    list.push(`${f}階 x${lx} h${FLOOR_Y(f) - sp.y}`);
    if (!shelfAbove && !goalAbove) bad++;
  }
  console.log("課程バネ", list.join(" / "));
  check("意味不明位置のバネ0", bad === 0, `不良${bad}件`);
}

// ---- 5. ゴール判定 ----
{
  let okAll = true;
  for (const cs of sc.courseStarts) {
    const mid = (cs.goalMinX + cs.goalMaxX) / 2;
    const on = G.goalTouched(mid, mid, cs.goalY - 44,
      cs.goalY - 44, true, cs.goalX, cs.goalY,
      cs.goalMinX, cs.goalMaxX);
    const under = G.goalTouched(mid, mid, cs.goalY + 200,
      cs.goalY + 200, true, cs.goalX, cs.goalY,
      cs.goalMinX, cs.goalMaxX);
    if (!on || under) okAll = false;
  }
  check("ゴール判定: 棚の上=成立・下=不成立", okAll,
    `課程${sc.courseStarts.length}件`);
}

// ---- 6. カメラ定数は全階同一・窓幅非依存 ----
{
  const base = JSON.stringify(G.cameraParamsForFloor(1));
  let same = true;
  for (let id = 2; id <= 8; id++)
    if (JSON.stringify(G.cameraParamsForFloor(id)) !== base)
      same = false;
  check("カメラ定数 全階同一", same, base.slice(0, 60));
  // 見える幅: 窓が広くなっても上限1240で止まる
  const w1 = 1366 / G.cameraViewScale(1366, 768);
  const w2 = 2560 / G.cameraViewScale(2560, 1440);
  const w390 = 390 / G.cameraViewScale(390, 700);
  check("見える幅は窓幅で増えない (上限あり)",
    Math.abs(w1 - w2) < 1 && w390 < w1,
    `1366幅=${w1.toFixed(0)} 2560幅=${w2.toFixed(0)} 390幅=${w390.toFixed(0)}`);
}

// ---- 7. 体の貫通: 全階の壁へ実キーで押し付け・跳ね ----
{
  let trials = 0, pen = 0;
  for (let id = 1; id <= 6; id++) {
    const F = FLOOR_Y(id), off = OFF(id);
    // 結界東壁 (x1616) へ右押し+ジャンプ連打
    place(g, off + 1550, F, 0);
    for (let i = 0; i < 240; i++) {
      step(g, { right: true, jump: i % 30 < 15 });
      trials++;
      // 体が固体内部へ食い込んでいないか
      for (const s of sc.solids) {
        if (s.oneWay || s.kind === "ground") continue;
        const a = ov({ x: g.px, y: g.py, w: 34, h: 44 }, s);
        if (a > 34 * 6) { pen++; break; }
      }
    }
  }
  check("体が壁を貫通しない (実キー押し付け)",
    pen === 0, `試行${trials} 貫通フレーム${pen}`);
}

coreRegression();
finish();
