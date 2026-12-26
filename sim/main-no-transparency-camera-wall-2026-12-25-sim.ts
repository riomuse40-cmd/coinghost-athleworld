// 透明化処理をなくし壁でカメラ移動を制限する
// (2026-12-25, SPEC-2026-12-24.2, packet
// main-no-transparency-camera-wall-2026-12-25):
// 2026-12-24夕方の実プレイで左側アスレ地形の透明化が
// 直っていないと判定され、ユーザーは透明関連の処理を
// なくして壁でカメラ移動を制限する形を指定した。
// 地形・壁・床の描画計画の不透明度が全て1であること、
// 遮蔽クリップ（可視ポリゴン）が描画経路に残っていない
// こと、壁際・区画の隅・登階中・各階右端探索でカメラの
// 映す範囲が壁の向こうの区画を含まずプレイヤーが画面内
// に収まることを、実座標・実数値で直接assertする。
//
//   bun sim/main-no-transparency-camera-wall-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const gameSrc = read("client/src/game.ts");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fails++;
};

// ---- ブラウザ用スタブ（他simと同じ最小構成） ----
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const scene = G.buildWorld();

// ---- 描画計画の不透明度（実数値） ----
// 地形・壁・床・偽壁の全件について、描画計画が返す
// 不透明度そのものを数える。1未満が1件でもあればFAIL。
check("地形描画計画の関数がある",
  typeof G.terrainPaintPlan === "function",
  `terrainPaintPlan=${typeof G.terrainPaintPlan}`);
if (typeof G.terrainPaintPlan === "function") {
  const plan = G.terrainPaintPlan(scene.solids, scene.fakeWalls);
  const kinds = new Map<string, { n: number; min: number }>();
  let minAll = Infinity, under = 0;
  for (const p of plan) {
    const k = kinds.get(p.kind) ?? { n: 0, min: Infinity };
    k.n++; k.min = Math.min(k.min, p.opacity);
    kinds.set(p.kind, k);
    minAll = Math.min(minAll, p.opacity);
    if (!(p.opacity >= 1)) under++;
  }
  console.log("描画計画", [...kinds.entries()]
    .map(([k, v]) => `${k}:${v.n}件 min=${v.min}`).join(" / "));
  check("地形・壁・床・偽壁の不透明度が全て1",
    plan.length === scene.solids.length + scene.fakeWalls.length &&
      under === 0 && minAll >= 1,
    `計画=${plan.length}件 solids=${scene.solids.length} ` +
    `fakeWalls=${scene.fakeWalls.length} 1未満=${under} min=${minAll}`);
  // 星棚（旧: 距離で0.14まで透けた）と封印壁を名指しで見る。
  // 現在の場面に星棚の実体はないので、星棚・偽壁の描画計画は
  // その種類の地形を計画関数へ渡した実数値で見る。
  const starScene = plan.filter((p: any) => p.star);
  const star = G.terrainPaintPlan(
    [{ x: 0, y: 0, w: 200, h: 15, kind: "platform", star: true }],
    [{ x: 0, y: 0, w: 44, h: 218 }]);
  console.log(`場面内の星棚=${starScene.length}件`);
  const seal = plan.filter((p: any) => p.kind === "seal");
  check("星棚・偽壁の描画計画が不透明",
    star.length === 2 && star.every((p: any) => p.opacity >= 1),
    `計画=${star.map((p: any) => `${p.kind}:${p.opacity}`).join(",")}`);
  check("封印壁・屋根が不透明",
    seal.length > 0 && seal.every((p: any) => p.opacity >= 1),
    `封印=${seal.length}件 min=` +
    `${seal.length ? Math.min(...seal.map((p: any) => p.opacity)) : "-"}`);
}
// 遮蔽クリップは描画経路から消えている（関数の不在を
// 実物で見る。ソース文字列は補助として併記するだけ）
check("遮蔽クリップの関数が残っていない",
  G.wallOccluders === undefined &&
    G.visibilityPolygon === undefined &&
    G.pointVisible === undefined,
  `wallOccluders=${typeof G.wallOccluders} ` +
  `visibilityPolygon=${typeof G.visibilityPolygon} ` +
  `pointVisible=${typeof G.pointVisible}`);
check("描画経路にclipPath遮蔽が残っていない（補助）",
  !/occlusionPoly|occlusionClip/.test(gameSrc));

// ---- カメラの壁制限（実座標） ----
check("カメラ区画・制限の関数がある",
  typeof G.cameraCompartmentBounds === "function" &&
    typeof G.clampCameraToBounds === "function",
  `bounds=${typeof G.cameraCompartmentBounds} ` +
  `clamp=${typeof G.clampCameraToBounds}`);

const HUB_Y = 700, FLOOR_H = 1950;
const floorY = (id: number) =>
  HUB_Y - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * FLOOR_H;
const offOf = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
// 390x844 / 390x590 / 1280x800 の実ビュー寸法（viewScale換算）
const views = [
  { name: "390x844", w: 580, h: 1255 },
  { name: "390x590", w: 580, h: 878 },
  { name: "1280x800", w: 914, h: 571 },
];

if (typeof G.cameraCompartmentBounds === "function" &&
    typeof G.clampCameraToBounds === "function") {
  let cases = 0, bad = 0;
  const badList: string[] = [];
  const probe = (label: string, id: number,
    localX: number, feetAbove: number) => {
    const F = floorY(id), off = offOf(id);
    const px = off + localX, py = F - feetAbove;
    const b = G.cameraCompartmentBounds(
      { districtId: id, px: px - 17, py: py - 22,
        inArena: false, inPractice: false });
    for (const v of views) {
      cases++;
      // プレイヤー中心へ寄せようとするカメラを制限する
      const c = G.clampCameraToBounds(
        px - v.w / 2, py - v.h / 2, v.w, v.h, b);
      const sx = px - c.x, sy = py - c.y;
      const problems: string[] = [];
      if (sx < -0.001 || sx > v.w + 0.001)
        problems.push(`画面x=${sx.toFixed(1)}/${v.w}`);
      if (sy < -0.001 || sy > v.h + 0.001)
        problems.push(`画面y=${sy.toFixed(1)}/${v.h}`);
      // 封印壁側の辺は壁を越えない。両側が封印壁で
      // ビューが区画より広い場合（通常幅で封印内だけ:
      // 区画902 < ビュー914）は、はみ出し合計が
      // ビュー幅-区画幅の最小値であることを見る。
      if (b.sealL && b.sealR && v.w > b.x1 - b.x0) {
        const spill = Math.max(0, b.x0 - c.x) +
          Math.max(0, c.x + v.w - b.x1);
        if (spill > v.w - (b.x1 - b.x0) + 0.001)
          problems.push(`両壁はみ出し合計=${spill.toFixed(1)}`);
      } else {
        if (b.sealR && c.x + v.w > b.x1 + 0.001)
          problems.push(`右端=${(c.x + v.w).toFixed(1)}>壁${b.x1}`);
        if (b.sealL && c.x < b.x0 - 0.001)
          problems.push(`左端=${c.x.toFixed(1)}<壁${b.x0}`);
      }
      // 区画に収まるビューは区画の外を一切映さない
      if (v.w <= b.x1 - b.x0 &&
          (c.x < b.x0 - 0.001 || c.x + v.w > b.x1 + 0.001))
        problems.push(`横範囲=[${c.x.toFixed(1)},${(c.x + v.w).toFixed(1)}] 区画=[${b.x0},${b.x1}]`);
      if (v.h <= b.y1 - b.y0 &&
          (c.y < b.y0 - 0.001 || c.y + v.h > b.y1 + 0.001))
        problems.push(`縦範囲=[${c.y.toFixed(1)},${(c.y + v.h).toFixed(1)}] 区画=[${b.y0},${b.y1}]`);
      if (problems.length) {
        bad++;
        if (badList.length < 12)
          badList.push(`${label} ${v.name}: ${problems.join(" ")}`);
      }
    }
    return b;
  };

  for (let id = 1; id <= 6; id++) {
    probe(`${id}F西壁際・画廊`, id, 700, 285);
    probe(`${id}F西壁際・地上`, id, 700, 0);
    probe(`${id}F左上隅・登階`, id, 120, 970);
    probe(`${id}F登階・屋根手前`, id, 620, 1030);
    probe(`${id}F屋根上・登階`, id, 1000, 1062);
    probe(`${id}F入口の隙間`, id, 747, 0);
    probe(`${id}F封印内・西隅`, id, 800, 0);
    probe(`${id}F封印内・東上隅`, id, 1550, 900);
    probe(`${id}F東壁際・外`, id, 1700, 0);
    // 各階右端探索: 区画右端（探索の野の外壁）際
    const bEast = G.cameraCompartmentBounds({
      districtId: id, px: offOf(id) + 20000, py: floorY(id),
      inArena: false, inPractice: false });
    probe(`${id}F右端探索`, id,
      bEast.x1 - offOf(id) - 60, 0);
    probe(`${id}F右端探索・高所`, id,
      bEast.x1 - offOf(id) - 60, 1100);
  }
  // 頂上・隠し回廊・決闘場・試し跳びの庭も区画内に収まる
  probe("8F頂上・西端", 8, 60, 0);
  probe("8F右端探索", 8, 2600 + 23400 - 60, 0);
  probe("7F西壁際", 7, 700, 285);
  {
    const b = G.cameraCompartmentBounds({
      districtId: 1, px: 1300, py: HUB_Y + FLOOR_H,
      inArena: true, inPractice: false });
    const c = G.clampCameraToBounds(1300 - 290, HUB_Y + FLOOR_H - 627,
      580, 1255, b);
    check("決闘場カメラが区画内",
      c.x >= b.x0 - 0.001 && c.x + 580 <= b.x1 + 0.001,
      `cam=[${c.x.toFixed(1)},${(c.x + 580).toFixed(1)}] 区画=[${b.x0},${b.x1}]`);
  }
  console.log(`カメラ実座標 ${cases}件中 不正${bad}件`);
  for (const s of badList) console.log("  BAD " + s);
  check("壁際・隅・登階・右端探索で壁の向こうを映さず画面内に収まる",
    bad === 0, `${cases}件 不正${bad}件`);

  // 代表値の実測表示（1F左側アスレ壁際・390幅）
  const F = floorY(1), off = offOf(1);
  const b = G.cameraCompartmentBounds({
    districtId: 1, px: off + 700 - 17, py: F - 285 - 22,
    inArena: false, inPractice: false });
  const c = G.clampCameraToBounds(off + 700 - 290, F - 285 - 627,
    580, 1255, b);
  console.log("1F西壁際390幅", JSON.stringify({
    区画: [b.x0, b.x1, b.y0, b.y1], sealL: b.sealL, sealR: b.sealR,
    camX: Math.round(c.x), cam右端: Math.round(c.x + 580),
    封印西壁: [off + 736, off + 758],
    プレイヤー画面x: Math.round(off + 700 - c.x),
  }));
  check("1F西壁際でカメラ右端が封印西壁の東面を越えない",
    c.x + 580 <= off + 758 + 0.001 &&
      off + 700 - c.x >= 0 && off + 700 - c.x <= 580,
    `右端=${(c.x + 580).toFixed(1)} 壁東面=${off + 758} ` +
    `画面x=${(off + 700 - c.x).toFixed(1)}`);
}

// ---- 区画移動の遷移フレーム列（実ゲーム駆動） ----
// main-camera-wall-transition-2026-12-25 / 2026-12-26更新:
// 区画切替でカメラが跳ばず、狐が画面内にいて、収まった
// フレームは現在区画の壁を越えないことを、出荷Gameを
// 実キーで動かした遷移フレーム列の実座標で直接assertする。
// 2026-12-26のユーザー判定「カメラがクソ気持ち悪い」で
// 優先順位が変わった: 切替フレームの558px跳びは廃止し、
// ゲート開口部を通る間だけ上限付きで滑って収まる。
// 透明化は戻さない。倍率は見える範囲を広く一定
// (2026-12-26視点拡大、通常幅ビュー1200相当。結界内
// 区画902より広い分は不透明な壁面で覆う)。
{
  const cb = { onHud() {}, onToast() {}, onSave() {},
    onOffline() {}, onOpenRebirth() {} };
  const ev = (key: string) => ({ key, repeat: false,
    target: { tagName: "BODY" }, preventDefault() {},
    timeStamp: performance.now() });
  const OX1 = 1400; // 1F: hall 1400 + floorOff 0
  const F1 = floorY(1);

  interface Rec {
    frames: number; violations: number; worst: number;
    worstAt: string; foxOff: number; boundsChanges: number;
    maxDx: number; maxDy: number; maxExcessX: number;
    prevCam: [number, number] | null;
    prevFox: [number, number] | null; prevBounds: string; lastOver: number;
    firstBad: string[];
  }
  const newRec = (): Rec => ({ frames: 0, violations: 0,
    worst: 0, worstAt: "", foxOff: 0, boundsChanges: 0,
    maxDx: 0, maxDy: 0, maxExcessX: 0, prevCam: null,
    prevFox: null, prevBounds: "", lastOver: 0, firstBad: [] });

  const mkGame = (cssW: number, cssH: number) => {
    const save = G.defaultSave();
    save.quality = "normal"; save.muted = true;
    const g: any = new G.Game(
      { ...canvasStub, style: {} }, save, cb);
    g.started = true;
    g.cssW = cssW; g.cssH = cssH;
    return g;
  };
  // 1フレーム進めて描画し、カメラ範囲と現在区画を実座標で見る
  const frame = (g: any, rec: Rec, label: string) => {
    g.update(1 / 60);
    g.draw();
    if (g.particles.length > 400) g.particles = [];
    const b = G.cameraCompartmentBounds({
      districtId: g.districtId, px: g.px, py: g.py,
      inArena: g.inArena, inPractice: g.inPractice,
      viewW: g.viewW });
    const vw = g.viewW, vh = g.viewH;
    const key = `${b.x0},${b.x1},${b.y0},${b.y1}`;
    if (rec.prevBounds && key !== rec.prevBounds)
      rec.boundsChanges++;
    rec.prevBounds = key;
    rec.frames++;
    const fx = g.px + 17, fy = g.py + 22;
    if (fx < g.camX - 0.001 || fx > g.camX + vw + 0.001 ||
        fy < g.camY - 0.001 || fy > g.camY + vh + 0.001)
      rec.foxOff++;
    let over = 0;
    if (b.sealR) over = Math.max(over, g.camX + vw - b.x1);
    if (b.sealL) over = Math.max(over, b.x0 - g.camX);
    if (vw <= b.x1 - b.x0)
      over = Math.max(over, b.x0 - g.camX,
        g.camX + vw - b.x1);
    if (vh <= b.y1 - b.y0)
      over = Math.max(over, b.y0 - g.camY,
        g.camY + vh - b.y1);
    rec.lastOver = over;
    if (over > 0.001) {
      rec.violations++;
      if (over > rec.worst) {
        rec.worst = over;
        rec.worstAt = `${label} f${rec.frames} ` +
          `cam=[${g.camX.toFixed(1)},${(g.camX + vw).toFixed(1)}] ` +
          `区画=[${b.x0},${b.x1}] sealL=${b.sealL} sealR=${b.sealR} ` +
          `狐x=${fx.toFixed(1)}`;
      }
      if (rec.firstBad.length < 4)
        rec.firstBad.push(
          `${label} f${rec.frames} 越え=${over.toFixed(1)}px ` +
          `cam=[${g.camX.toFixed(1)},${(g.camX + vw).toFixed(1)}] ` +
          `区画=[${b.x0},${b.x1}] 狐x=${fx.toFixed(1)} scale=${g.drawScaleCur} css=${g.cssW}x${g.cssH} view=${vw}x${vh}`);
    }
    if (rec.prevCam && rec.prevFox) {
      const dx = Math.abs(g.camX - rec.prevCam[0]);
      const dy = Math.abs(g.camY - rec.prevCam[1]);
      rec.maxDx = Math.max(rec.maxDx, dx);
      rec.maxDy = Math.max(rec.maxDy, dy);
      rec.maxExcessX = Math.max(rec.maxExcessX,
        dx - Math.abs(fx - rec.prevFox[0]));
    }
    rec.prevCam = [g.camX, g.camY];
    rec.prevFox = [fx, fy];
  };
  const report = (label: string, rec: Rec,
    minChanges: number) => {
    console.log(`${label}: ${rec.frames}フレーム ` +
      `区画切替=${rec.boundsChanges}回 壁越え=${rec.violations}件 ` +
      `最大越え=${rec.worst.toFixed(1)}px 画面外=${rec.foxOff}件 ` +
      `カメラ最大移動 dx=${rec.maxDx.toFixed(1)} dy=${rec.maxDy.toFixed(1)} ` +
      `超過=${rec.maxExcessX.toFixed(1)}px/frame`);
    for (const s of rec.firstBad) console.log("  BAD " + s);
    if (rec.worstAt) console.log("  最大越え " + rec.worstAt);
    check(`${label}で跳ばずに滑って収まり狐が画面内`,
      rec.foxOff === 0 && rec.boundsChanges >= minChanges &&
        // 上限720px/s+描画格子の量子1/倍率（390幅で1.74px）
        rec.maxExcessX <= 720 / 60 + 1 / 0.574 + 0.2 &&
        rec.lastOver <= 0.01,
      `遷移中の壁越え=${rec.violations}件 最大=${rec.worst.toFixed(1)}px ` +
      `収まり後の越え=${rec.lastOver.toFixed(2)}px ` +
      `画面外=${rec.foxOff}件 区画切替=${rec.boundsChanges}回 ` +
      `カメラ最大dx=${rec.maxDx.toFixed(1)} 超過=${rec.maxExcessX.toFixed(1)}`);
    return rec;
  };

  // ゲート通過（西→封印内→西）を実キー保持で往復する
  const gateTrip = (cssW: number, cssH: number,
    label: string) => {
    const g = mkGame(cssW, cssH);
    g.districtId = 1;
    g.px = OX1 + 560 - 17; g.py = F1 - 44;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
    const rec = newRec();
    for (let i = 0; i < 30; i++) frame(g, rec, label);
    rec.prevCam = [g.camX, g.camY];
    rec.prevFox = [g.px + 17, g.py + 22];
    rec.maxDx = 0; rec.maxDy = 0; rec.maxExcessX = 0;
    g.onKeyDown(ev("ArrowRight"));
    for (let i = 0; i < 900 && g.px + 17 < OX1 + 1100; i++)
      frame(g, rec, label);
    g.onKeyUp(ev("ArrowRight"));
    const reachedIn = g.px + 17 >= OX1 + 1100;
    g.onKeyDown(ev("ArrowLeft"));
    for (let i = 0; i < 900 && g.px + 17 > OX1 + 560; i++)
      frame(g, rec, label);
    g.onKeyUp(ev("ArrowLeft"));
    const backOut = g.px + 17 <= OX1 + 560;
    for (let i = 0; i < 90; i++) frame(g, rec, label);
    check(`${label}でゲートを往復できた（遷移の実在）`,
      reachedIn && backOut,
      `到達=${reachedIn} 帰還=${backOut} 狐x=${(g.px + 17).toFixed(0)}`);
    return report(label, rec, 2);
  };
  const rec390 = gateTrip(390, 844, "390幅ゲート往復");
  const recWide = gateTrip(1280, 800, "通常幅ゲート往復");

  // 屋根上から西側／東側区画へ落ちる遷移（制限が狭まる方向）
  const roofDrop = (localX: number, label: string) => {
    const g = mkGame(390, 844);
    g.districtId = 1;
    g.px = OX1 + localX - 17; g.py = F1 - 1300;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = false;
    const rec = newRec();
    for (let i = 0; i < 300; i++) frame(g, rec, label);
    return report(label, rec, 1);
  };
  const recWest = roofDrop(650, "屋根から西側へ落下");
  const recEast = roofDrop(1750, "屋根から東側へ落下");

  // カメラ跳び上限は超過12px/frame+描画格子。2026-12-26
  // 以前は切替前 camX <= 壁東面-ビュー幅、切替後
  // camX >= 壁西面のため跳び >= ビュー幅-壁厚
  // （390幅で580-22=558px）が下限だったが、上限付きの
  // 滑りで収まる形に変わり、超過は上限以内に収まる。
  // 全区画ペアの遷移でも実効制限が現在区画の内側に収まる
  // （1-6階 × 西/封印内/東/屋根上 × 390幅/通常幅、180フレーム）
  {
    let pairs = 0, badPairs = 0, worstSub = 0;
    for (let id = 1; id <= 6; id++) {
      const F = floorY(id), off = offOf(id);
      const spots: [string, number, number][] = [
        ["西", 700, 0], ["封印内", 1100, 0],
        ["東", 2000, 0], ["屋根上", 1100, 1200],
      ];
      const boundsOf = (s: [string, number, number]) =>
        G.cameraCompartmentBounds({ districtId: id,
          px: off + s[1] - 17, py: F - s[2] - 44,
          inArena: false, inPractice: false });
      for (const from of spots) for (const to of spots) {
        if (from[0] === to[0]) continue;
        for (const vw of [580, 914]) {
          pairs++;
          const bFrom = boundsOf(from), bTo = boundsOf(to);
          let l = bFrom.x0, r = bFrom.x1;
          for (let f = 0; f < 180; f++) {
            const e = G.easeCameraLimits(l, r, bTo, vw, 1 / 60);
            l = e.x0; r = e.x1;
            const sub = Math.max(bTo.x0 - l, r - bTo.x1);
            worstSub = Math.max(worstSub, sub);
            const spanOk = r - l >=
              Math.min(vw, bTo.x1 - bTo.x0) - 0.001;
            if (sub > 0.001 || !spanOk) { badPairs++; break; }
          }
        }
      }
    }
    check("全区画ペア遷移で実効制限が現在区画の内側",
      badPairs === 0 && typeof G.easeCameraLimits === "function",
      `${pairs}遷移 不正=${badPairs} 最大はみ出し=${worstSub.toFixed(1)}px`);
  }

  const maxExcess = Math.max(rec390.maxExcessX,
    recWide.maxExcessX, recWest.maxExcessX, recEast.maxExcessX);
  console.log(`カメラ1フレーム移動量の最大: ` +
    `390幅dx=${rec390.maxDx.toFixed(1)} 通常幅dx=${recWide.maxDx.toFixed(1)} ` +
    `西落下dx=${recWest.maxDx.toFixed(1)} 東落下dx=${recEast.maxDx.toFixed(1)} ` +
    `超過最大=${maxExcess.toFixed(1)}px/frame ` +
    `(既存上限12pxとの差=${(maxExcess - 12).toFixed(1)}px)`);
}

// ---- 壁キック・星屑ロープ・技ゲートの不変 ----
{
  const ids = G.ABILITIES.map((a: any) => a.id);
  const rope = G.ABILITIES.find((a: any) => a.id === "rope");
  check("壁キックは購入技にない（最初から使える）",
    !ids.includes("wallkick"), `技=${ids.join(",")}`);
  check("星屑ロープは購入技のまま",
    !!rope && rope.cost > 0 && rope.soldAt === 5,
    rope ? `cost=${rope.cost} soldAt=${rope.soldAt}` : "なし");
  check("技ゲートの順序が変わっていない",
    JSON.stringify(ids) ===
      JSON.stringify(["double", "triple", "dash", "glide", "rope"]),
    ids.join(","));
}

console.log(fails === 0 ? "ALL PASS" : `${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
