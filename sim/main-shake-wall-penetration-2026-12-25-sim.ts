// ジャンプ時の画面揺れと壁貫通を直す (SPEC-2026-12-24.2,
// packet main-shake-wall-penetration-2026-12-25):
// 2026-12-25 09:44動画判定「揺れてるのわかる？ 治ってない
// じゃん」と09:45スクリーンショット判定「壁を貫通している
// から直して」への是正。実ゲームを実入力で駆動し、カメラ
// 縦移動量・体の入り込み深さ・描画オフセット・描画順を
// 実座標でassertする（ソース文字列の代理条件なし）。
//
// 是正前の実測（同じ駆動、1280x800・集いの広間の平地）:
//   通常ジャンプ: 地面の画面位置の上下幅192.1px、
//     1フレーム最大17.1px、着地フレーム15.0px
//   二段: 上下幅325.0px、最大19.3px、着地17.1px
//   三段: 上下幅458.6px、最大19.3px、着地14.3px
//   三段・50ms間隔: 上下幅398.6px、最大51.4px、着地31.4px
//   三段・390x844: 上下幅426.2px
//   柱・封印壁への体の入り込みは当たり判定上0だったが、
//   体の絵は判定より後ろへ約24px・前へ約12px広く、壁面に
//   押し付けると絵が柱へ入り込んで見えた。足場と柱の重なり
//   53件では描画順が地形生成順のままで、足場が柱の面を
//   横切って見える組があった。
//
// 是正: カメラ縦追従に不感帯を持たせ、帯の中ではカメラを
// 動かさず、帯を出た分だけ緩やかに追い、着地後は座り位置へ
// 緩やかに戻す（1フレーム移動量に上限）。壁際では体の絵を
// 壁面から離れる向きへ描画オフセットし、高い柱・封印壁は
// 足場より後に描いて足場が柱を横切って見えないようにする。
// 技価格・経済・セーブ・地形形状・星屑ロープは不変。
//
//   bun sim/main-shake-wall-penetration-2026-12-25-sim.ts
import { check, finish, makeGame, G, coreRegression }
  from "./main-slice-harness.ts";

const PW = 34, PH = 44, HUB_Y = 700;
function frame(g: any, dt: number, inp: any = {}, draw = false) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(dt);
  if (draw) g.draw();
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
const pen = (g: any, s: any) => {
  const ox = Math.min(g.px + PW, s.x + s.w) - Math.max(g.px, s.x);
  const oy = Math.min(g.py + PH, s.y + s.h) - Math.max(g.py, s.y);
  return ox > 0 && oy > 0 ? Math.min(ox, oy) : 0;
};

// ---- カメラ縦揺れ: 集いの広間の平地で跳ぶ ----
function jumpTrial(techs: string[], jumps: number, dt: number,
    cssW = 1280, cssH = 800) {
  const g = makeGame(techs);
  g.cssW = cssW; g.cssH = cssH;
  g.px = 700; g.py = HUB_Y - PH; g.vx = 0; g.vy = 0;
  g.grounded = true; g.facing = 1;
  for (let i = 0; i < Math.round(1.5 / dt); i++)
    frame(g, dt, {}, true);
  const baseCam = g.camY;
  let min = baseCam, max = baseCam, maxStep = 0, landStep = 0;
  let prev = g.camY, wasGround = true, apex = HUB_Y;
  let foxOff = 0, wallOver = 0;
  const presses = [0, 0.42, 0.84].slice(0, jumps);
  const total = Math.round(3.4 / dt);
  for (let f = 0; f < total; f++) {
    const t = f * dt;
    const jump = presses.some((p) => t >= p && t < p + 0.12);
    frame(g, dt, { jump }, true);
    apex = Math.min(apex, g.py + PH);
    min = Math.min(min, g.camY); max = Math.max(max, g.camY);
    const st = Math.abs(g.camY - prev);
    maxStep = Math.max(maxStep, st);
    if (g.grounded && !wasGround) landStep = Math.max(landStep, st);
    wasGround = g.grounded; prev = g.camY;
    const fx = g.px + PW / 2, fy = g.py + PH / 2;
    if (fx < g.camX || fx > g.camX + g.viewW ||
        fy < g.camY || fy > g.camY + g.viewH) foxOff++;
    const b = G.cameraCompartmentBounds({
      districtId: g.districtId, px: g.px, py: g.py,
      inArena: g.inArena, inPractice: g.inPractice });
    if (b.sealR) wallOver = Math.max(wallOver, g.camX + g.viewW - b.x1);
    if (b.sealL) wallOver = Math.max(wallOver, b.x0 - g.camX);
    if (g.viewH <= b.y1 - b.y0)
      wallOver = Math.max(wallOver, b.y0 - g.camY,
        g.camY + g.viewH - b.y1);
  }
  return {
    range: max - min, maxStep, landStep, apexH: HUB_Y - apex,
    foxOff, wallOver, viewW: g.viewW, viewH: g.viewH,
    settled: Math.abs(g.camY - baseCam), grounded: g.grounded,
  };
}
{
  const one = jumpTrial([], 1, 1 / 60);
  console.log("通常ジャンプ", JSON.stringify(one));
  check("通常ジャンプで地面が上下しない",
    one.range <= 12 && one.maxStep <= 4 && one.landStep <= 4 &&
    one.apexH > 140 && one.foxOff === 0 && one.wallOver <= 0.01,
    `上下幅=${one.range.toFixed(1)} 最大=${one.maxStep.toFixed(1)} ` +
    `着地=${one.landStep.toFixed(1)} 跳躍高=${one.apexH.toFixed(0)}`);
  // 2026-12-26再オープンで視点が寄り、1280x800の
  // 見える高さは474→362になった。座り位置261pxに
  // 対し二段の頂点288px・三段412pxは画面の上へ
  // 出るため、狐を画面内に保つだけでもカメラは
  // 二段で約76px・三段で約200px移動しなければ
  // ならない（頂点-座り+上余白49px）。上下幅の
  // 上限はその幾何学的な最小移動に合わせ、揺れの
  // 本体である1フレーム移動・着地の跳び・戻り残り
  // は従来どおり厳しく見る。
  const two = jumpTrial(["double"], 2, 1 / 60);
  console.log("二段ジャンプ", JSON.stringify(two));
  check("二段ジャンプで地面が大きく上下しない",
    two.range <= 85 && two.maxStep <= 8 && two.landStep <= 8 &&
    two.apexH > 260 && two.foxOff === 0 && two.wallOver <= 0.01,
    `上下幅=${two.range.toFixed(1)} 最大=${two.maxStep.toFixed(1)} ` +
    `着地=${two.landStep.toFixed(1)} 跳躍高=${two.apexH.toFixed(0)}`);
  const three = jumpTrial(["double", "triple"], 3, 1 / 60);
  console.log("三段ジャンプ", JSON.stringify(three));
  check("三段ジャンプでも上下幅が最小移動の範囲・着地で跳ばない",
    three.range <= 215 && three.maxStep <= 13 &&
    three.landStep <= 10 && three.apexH > 380 &&
    three.foxOff === 0 && three.wallOver <= 0.01 &&
    three.settled <= 6 && three.grounded,
    `上下幅=${three.range.toFixed(1)} 最大=${three.maxStep.toFixed(1)} ` +
    `着地=${three.landStep.toFixed(1)} 跳躍高=${three.apexH.toFixed(0)} ` +
    `戻り残=${three.settled.toFixed(1)}`);
  for (const dt of [0.04, 0.05, 0.06]) {
    const low = jumpTrial(["double", "triple"], 3, dt);
    console.log(`三段・${dt * 1000}ms間隔`, JSON.stringify(low));
    check(`低FPS相当${dt * 1000}msでもカメラが跳ねない`,
      low.range <= 195 && low.maxStep <= 26 &&
      low.landStep <= 26 && low.foxOff === 0 &&
      low.wallOver <= 0.01,
      `上下幅=${low.range.toFixed(1)} 最大=${low.maxStep.toFixed(1)} ` +
      `着地=${low.landStep.toFixed(1)}`);
  }
  const phone = jumpTrial(["double", "triple"], 3, 1 / 60, 390, 844);
  console.log("三段・390x844", JSON.stringify(phone));
  check("390幅でも三段で地面が大きく上下しない",
    phone.range <= 80 && phone.maxStep <= 10 &&
    phone.foxOff === 0 && phone.wallOver <= 0.01,
    `上下幅=${phone.range.toFixed(1)} 最大=${phone.maxStep.toFixed(1)}`);
  const short = jumpTrial(["double", "triple"], 3, 0.05, 390, 590);
  console.log("三段・390x590・50ms", JSON.stringify(short));
  check("390x590低FPS相当でもカメラが跳ねず狐が画面内",
    short.range <= 170 && short.maxStep <= 26 &&
    short.foxOff === 0 && short.wallOver <= 0.01,
    `上下幅=${short.range.toFixed(1)} 最大=${short.maxStep.toFixed(1)}`);
}

// ---- 壁貫通: 左右・上・下・ダッシュ・壁キック ----
function wallTrial(label: string, find: (g: any) => any,
    setup: (g: any, s: any) => void,
    inp: any, frames = 200, dt = 1 / 60) {
  const g = makeGame(["double", "triple", "dash", "glide"]);
  const s = find(g);
  setup(g, s);
  let maxPen = 0, at = "";
  for (let f = 0; f < frames; f++) {
    frame(g, dt, typeof inp === "function" ? inp(f, g) : inp);
    const p = pen(g, s);
    if (p > maxPen) {
      maxPen = p;
      at = `f${f} px=${g.px.toFixed(1)} py=${g.py.toFixed(1)}`;
    }
  }
  check(label, maxPen <= 0.001,
    `入り込み最大=${maxPen.toFixed(2)} ${at} ` +
    `終端=(${g.px.toFixed(1)},${g.py.toFixed(1)}) ` +
    `壁=[${s.x},${s.x + s.w}]x[${s.y},${s.y + s.h}]`);
  return { g, s, maxPen };
}
const eastSeal = (g: any) => g.scene.solids.find(
  (x: any) => x.kind === "seal" && x.h > 1000 && x.x > 3000);
const terracePillar = (g: any) => g.scene.solids.find(
  (x: any) => x.kind === "brick" && x.x === 1816 && x.y === -200);
wallTrial("封印壁へ左から走って当たる", eastSeal,
  (g, s) => { g.px = s.x - 200; g.py = HUB_Y - PH; g.grounded = true; },
  { right: true });
wallTrial("封印壁へ左からダッシュで当たる", eastSeal,
  (g, s) => { g.px = s.x - 320; g.py = HUB_Y - PH; g.grounded = true; },
  (f: number) => ({ right: true, dash: f === 2 }));
wallTrial("封印壁へ右から走って当たる", eastSeal,
  (g, s) => { g.px = s.x + s.w + 200; g.py = HUB_Y - PH; g.grounded = true; },
  { left: true });
wallTrial("封印壁へ右からダッシュで当たる", eastSeal,
  (g, s) => { g.px = s.x + s.w + 320; g.py = HUB_Y - PH; g.grounded = true; },
  (f: number) => ({ left: true, dash: f === 2 }));
wallTrial("封印壁の上へ落ちる", eastSeal,
  (g, s) => { g.px = s.x - 5; g.py = s.y - 320; g.vy = 900; g.grounded = false; },
  {});
wallTrial("封印壁へ滑空ダッシュで当たる", eastSeal,
  (g, s) => {
    g.px = s.x - 520; g.py = 200; g.vx = 420; g.vy = 0;
    g.grounded = false; g.gliding = true; g.airJumps = 2;
  },
  (f: number) => ({ right: true, dash: f === 2 }));
wallTrial("封印壁へ壁キック入力で当たる", eastSeal,
  (g, s) => {
    g.px = s.x - 130; g.py = 300; g.vx = 380; g.vy = 200;
    g.grounded = false; g.airStartY = g.py;
  },
  (f: number) => ({ right: true, jump: f >= 8 && f < 11 }));
wallTrial("低FPS相当60msでダッシュしても封印壁をすり抜けない",
  eastSeal,
  (g, s) => { g.px = s.x - 320; g.py = HUB_Y - PH; g.grounded = true; },
  (f: number) => ({ right: true, dash: f === 1 }), 70, 0.06);
// 判定スクリーンショットの柱: 1階左アスレ段丘を挟む柱
wallTrial("段丘の柱へ棚の上から左へ押し付ける", terracePillar,
  (g, s) => { g.px = s.x + s.w + 60; g.py = -20 - PH; g.grounded = true; },
  { left: true });
wallTrial("段丘の柱へ棚の上からダッシュで当たる", terracePillar,
  (g, s) => { g.px = s.x + s.w + 90; g.py = -20 - PH; g.grounded = true; },
  (f: number) => ({ left: true, dash: f === 1 }));
wallTrial("段丘の柱の下から跳んで当たる", terracePillar,
  (g, s) => {
    g.px = s.x + 5; g.py = s.y + s.h + 130; g.vy = -950;
    g.grounded = false;
  },
  { jump: true });
wallTrial("段丘の柱の上へ落ちる", terracePillar,
  (g, s) => { g.px = s.x + 5; g.py = s.y - 320; g.vy = 900; g.grounded = false; },
  {});

// 全階の封印壁・柱へ両側からダッシュで当てる
{
  const scene = G.buildWorld();
  const targets = scene.solids.filter((s: any) =>
    ((s.kind === "seal" && s.h > s.w) ||
     (s.kind === "brick" && s.h >= 150 && s.w <= 70)) && !s.oneWay);
  let worst = 0, worstInfo = "", tested = 0, skipped = 0;
  for (const s of targets) {
    for (const side of [1, -1]) {
      const g = makeGame(["double", "triple", "dash", "glide"]);
      const target = g.scene.solids.find((x: any) =>
        x.x === s.x && x.y === s.y && x.w === s.w &&
        x.h === s.h && x.kind === s.kind);
      g.px = side > 0 ? s.x - PW - 160 : s.x + s.w + 160;
      g.py = s.y + Math.min(s.h - 60, Math.max(60, s.h / 2));
      g.vx = side * 900; g.vy = 0; g.grounded = false;
      g.airStartY = g.py;
      const insideOther = g.scene.solids.some((o: any) =>
        o !== target && !o.oneWay && pen(g, o) > 0);
      if (insideOther) { skipped++; continue; }
      tested++;
      let mp = 0;
      for (let f = 0; f < 90; f++) {
        frame(g, 1 / 60,
          { right: side > 0, left: side < 0, dash: f === 1 });
        mp = Math.max(mp, pen(g, target));
      }
      if (mp > worst) {
        worst = mp;
        worstInfo = `${s.kind} [${s.x},${s.y},${s.w},${s.h}] side=${side}`;
      }
    }
  }
  // 対象件数は現地形の実数 (2026-12-26: 全164試行中
  // 開始時他地形内の16件を除く148件。地形作り直しで
  // 柱の数が変わったため下限を現数に合わせる)
  check("全階の封印壁・柱へ両側から当てても入り込まない",
    worst <= 0.001 && tested >= 140,
    `対象=${tested}件 除外(開始時他地形内)=${skipped}件 ` +
    `入り込み最大=${worst.toFixed(2)} ${worstInfo}`);
}

// ---- 体の絵が壁面へ入り込まない（描画オフセット） ----
{
  const g = makeGame(["double", "triple", "dash", "glide"]);
  const s = terracePillar(g);
  // 棚の上で左の柱へ押し付け、顔を柱へ向ける
  g.px = s.x + s.w + 60; g.py = -20 - PH; g.grounded = true;
  for (let f = 0; f < 120; f++) frame(g, 1 / 60, { left: true });
  const hasOffset = typeof g.wallDrawOffset === "function";
  const off = hasOffset ? g.wallDrawOffset() : { x: 0, y: 0 };
  // 顔側の絵の広がり12px: 絵の左端が柱の右面より左へ出ない
  const spriteLeft = g.px - 12 + off.x;
  check("柱へ押し付けても体の絵が柱へ入り込まない（顔側）",
    hasOffset && spriteLeft >= s.x + s.w - 0.01 && pen(g, s) <= 0.001,
    `px=${g.px.toFixed(1)} facing=${g.facing} off.x=${off.x.toFixed(1)} ` +
    `絵左端=${spriteLeft.toFixed(1)} 柱右面=${s.x + s.w}`);
  // 尻尾側を柱へ向ける（右向きで左の柱に背を向ける）
  g.facing = 1;
  const off2 = hasOffset ? g.wallDrawOffset() : { x: 0, y: 0 };
  const spriteLeft2 = g.px - 24 + off2.x;
  check("柱へ背を向けても尻尾の絵が柱へ入り込まない",
    hasOffset && spriteLeft2 >= s.x + s.w - 0.01,
    `px=${g.px.toFixed(1)} off.x=${off2.x.toFixed(1)} ` +
    `絵左端=${spriteLeft2.toFixed(1)} 柱右面=${s.x + s.w}`);
  // 壁から離れた場所ではオフセットなし（絵と判定がずれない）
  g.px = 700; g.py = HUB_Y - PH; g.facing = 1;
  const off3 = hasOffset ? g.wallDrawOffset() : { x: 99, y: 99 };
  check("壁から離れた場所では描画オフセットが0",
    hasOffset && Math.abs(off3.x) < 0.01 && Math.abs(off3.y) < 0.01,
    `off=(${off3.x.toFixed(1)},${off3.y.toFixed(1)})`);
}

// ---- 足場と柱の描画順（足場が柱を横切って見えない） ----
{
  const scene = G.buildWorld();
  const plan = G.terrainPaintPlan(scene.solids, scene.fakeWalls);
  const orderOf = new Map<any, number>();
  // 計画は地形の実体と同じ座標を持つ。座標で対応付ける
  const key = (r: any) => `${r.x},${r.y},${r.w},${r.h},${r.kind}`;
  plan.forEach((p: any, i: number) => {
    if (!orderOf.has(key(p))) orderOf.set(key(p), i);
  });
  let overlaps = 0, crossed = 0, crossedInfo = "";
  for (const a of scene.solids) {
    if (a.h > 30) continue;
    if (!(a.oneWay || a.kind === "platform" ||
          a.kind === "cloud" || a.kind === "ice")) continue;
    for (const b of scene.solids) {
      if (b === a) continue;
      if (!((b.kind === "brick" || b.kind === "seal") &&
            b.h >= 100 && b.w <= 90)) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox <= 0 || oy <= 0) continue;
      overlaps++;
      const ai = orderOf.get(key(a)) ?? -1;
      const bi = orderOf.get(key(b)) ?? -1;
      if (bi < ai) {
        crossed++;
        if (!crossedInfo)
          crossedInfo = `足場[${a.x},${a.y},${a.w}] 柱[${b.x},${b.y},${b.w},${b.h}]`;
      }
    }
  }
  check("足場と重なる柱・封印壁は足場より後に描かれる",
    overlaps > 0 && crossed === 0,
    `重なり=${overlaps}件 足場が後=${crossed}件 ${crossedInfo}`);
  check("地形描画計画の不透明度が全て1（透明化なし維持）",
    plan.every((p: any) => p.opacity >= 1),
    `計画=${plan.length}件`);
}

coreRegression();
finish();
