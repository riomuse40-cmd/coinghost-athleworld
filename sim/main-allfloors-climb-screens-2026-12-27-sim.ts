// 全階の登り区間の実画面と、建物の揺れとカメラ移動の
// 切り分け (2026-12-27, SPEC-2026-12-24.2,
// packet main-allfloors-climb-screens-2026-12-27)。
//
// 前スライスの証拠は工房画面中心で、建物の画面位置変化
// (範囲105px) のうちカメラ移動で説明できない残り
// (揺れ成分) が未提示だった。本simは描画が実際に使う
// 世界変換 (translate) を毎フレーム捕捉し、建物・札・品
// の画面位置変化からカメラ移動分を差し引いた残差を
// ロープ振れ中と通常移動中の両方で直接assertする。
// 揺れ設定が効く場面を模して shake を毎フレーム立てても、
// 本編の建物・札・品が往復しないことを数値で示す。
// あわせてロープがゲーム内の物の全種類へ掛かることを
// 種類ごとに直接assertする (敵・乗り物はこのゲームに
// 存在しない。課程の門・ばね・棘・台座・隠しコイン・
// 星のかけら・探索報酬・展示カートも物として含める)。
//
// 是正前実測 (2026-12-27): 本sim初回実行の FAIL 行を
// evidence に記録する (掛からない種類の列挙)。
// 是正前比較: ギャンブルホール画面位置範囲722px
// (前スライス是正前)、是正後105px。本simでは残差
// (カメラ移動分を除いた揺れ成分) の上限を2pxとする。
//
//   bun sim/main-allfloors-climb-screens-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);

// ---------- 描画変換の捕捉 ----------
interface FrameMark {
  camX: number; camY: number; scale: number;
  tx: number; ty: number; // 描画が使った translate 引数
}
function recordingCtx(g: any): { marks: FrameMark[] } {
  const marks: FrameMark[] = [];
  const real = g.ctx;
  let pending: { tx: number; ty: number } | null = null;
  g.ctx = new Proxy(real, {
    get(t, p) {
      if (p === "translate")
        return (x: number, y: number) => {
          // 世界変換は translate(-camX+揺れ, -camY+揺れ)。
          // カメラ位置から揺れ分 (最大でも数px) 以内の組
          // だけを拾い、部品内の移動と区別する。
          if (!pending && Math.abs(x + g.camX) <= 8 &&
              Math.abs(y + g.camY) <= 8)
            pending = { tx: x, ty: y };
          return t.translate(x, y);
        };
      const v = t[p];
      return typeof v === "function" ? v.bind(t) : v;
    },
    set(t, p, v) { t[p] = v; return true; },
  });
  g.__flushMark = () => {
    if (pending)
      marks.push({
        camX: g.camX, camY: g.camY, scale: g.drawScaleCur,
        tx: pending.tx, ty: pending.ty,
      });
    pending = null;
  };
  return { marks };
}
function frame(g: any, inp: any) {
  step(g, inp);
  g.frameDt = 1 / 60;
  g.shake = 6; // 揺れ演出が立つ場面でも本編は揺れない
  g.draw();
  g.__flushMark();
}
// 固定した世界の点の画面位置 = scale * (world + translate)。
// 残差 = 画面位置の変化 + scale * カメラ移動量。
// カメラ移動だけで説明できる分を除いた、揺れ成分そのもの。
function residualStats(marks: FrameMark[], wx: number, wy: number) {
  let maxRes = 0, flips = 0, prevRx = 0, prevRy = 0;
  let minSX = 1e9, maxSX = -1e9, minSY = 1e9, maxSY = -1e9;
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i] as FrameMark;
    const sx = m.scale * (wx + m.tx), sy = m.scale * (wy + m.ty);
    minSX = Math.min(minSX, sx); maxSX = Math.max(maxSX, sx);
    minSY = Math.min(minSY, sy); maxSY = Math.max(maxSY, sy);
    if (i === 0) continue;
    const p = marks[i - 1] as FrameMark;
    const rx = (sx - p.scale * (wx + p.tx)) +
      m.scale * (m.camX - p.camX);
    const ry = (sy - p.scale * (wy + p.ty)) +
      m.scale * (m.camY - p.camY);
    maxRes = Math.max(maxRes, Math.abs(rx), Math.abs(ry));
    if (Math.abs(rx) > 0.5 && Math.abs(prevRx) > 0.5 &&
        Math.sign(rx) !== Math.sign(prevRx)) flips++;
    if (Math.abs(ry) > 0.5 && Math.abs(prevRy) > 0.5 &&
        Math.sign(ry) !== Math.sign(prevRy)) flips++;
    prevRx = rx; prevRy = ry;
  }
  return {
    maxRes, flips,
    rangeX: maxSX - minSX, rangeY: maxSY - minSY,
  };
}
function anchors(g: any) {
  const gamble = g.scene.doors.find((d: any) => d.kind === "gamble");
  const block = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  return [
    { name: "ギャンブルホール建物", x: gamble.x - 83, y: gamble.y - 184 },
    { name: "ギャンブルホールの札", x: gamble.x, y: gamble.y - 206 },
    { name: "工房ブロックの品札", x: block.x + 26, y: block.y - 63 },
    { name: "展示カートの横断幕", x: 474, y: 700 - 258 },
  ];
}
function assertResiduals(label: string, g: any, marks: FrameMark[]) {
  for (const a of anchors(g)) {
    const s = residualStats(marks, a.x, a.y);
    console.log(label, a.name, JSON.stringify({
      screenRangeX: Math.round(s.rangeX),
      screenRangeY: Math.round(s.rangeY),
      maxResidualPx: Math.round(s.maxRes * 100) / 100,
      residualFlips: s.flips,
    }));
    check(`${label}: ${a.name}の残差(揺れ成分)が2px以下で往復しない`,
      s.maxRes <= 2 && s.flips === 0,
      `残差最大=${s.maxRes.toFixed(2)}px 往復=${s.flips}回 ` +
      `画面位置範囲=横${Math.round(s.rangeX)}px 縦${Math.round(s.rangeY)}px`);
  }
}

// ---------- ロープ振れ中の残差 ----------
{
  const g: any = makeGame(ALL);
  g.cssW = 1280; g.cssH = 800;
  g.px = 1000 - 17; g.py = 700 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.districtId = 1; g.facing = 1;
  const { marks } = recordingCtx(g);
  for (let i = 0; i < 70; i++) frame(g, {});
  g.input = { ...g.input, right: true };
  const attached = g.tryRope() && !!g.ropeAnchor;
  check("残差測定: 広間で建物へ掛けて振れる", attached,
    `掛け先=${JSON.stringify(g.ropeAnchor &&
      [Math.round(g.ropeAnchor.x), Math.round(g.ropeAnchor.y)])}`);
  for (let i = 0; i < 60; i++)
    frame(g, { right: g.vx >= 0, left: g.vx < 0 });
  marks.length = 0;
  let minFoxX = 1e9, maxFoxX = -1e9;
  for (let i = 0; i < 60 * 6; i++) {
    const right = g.vx >= 0;
    frame(g, { right, left: !right });
    minFoxX = Math.min(minFoxX, g.px);
    maxFoxX = Math.max(maxFoxX, g.px);
  }
  check("残差測定: 振れ幅が出ている (静止測定でない)",
    maxFoxX - minFoxX >= 240 && marks.length >= 300,
    `振れ幅=${Math.round(maxFoxX - minFoxX)}px 捕捉=${marks.length}フレーム`);
  assertResiduals("ロープ振れ中", g, marks);
}

// ---------- 通常移動中の残差 (走る・跳ぶ・向きを変える) ----------
{
  const g: any = makeGame(ALL);
  g.cssW = 1280; g.cssH = 800;
  g.px = 700 - 17; g.py = 700 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.districtId = 1; g.facing = 1;
  const { marks } = recordingCtx(g);
  for (let i = 0; i < 70; i++) frame(g, {});
  marks.length = 0;
  let minFoxX = 1e9, maxFoxX = -1e9, jumps = 0, wasGrounded = true;
  for (let i = 0; i < 60 * 8; i++) {
    const phase = Math.floor(i / 110) % 4;
    const right = phase === 0 || phase === 2;
    const jump = (i % 55) < 18;
    frame(g, { right, left: !right, jump,
      dash: i % 220 === 0 });
    if (g.grounded && !wasGrounded) jumps++;
    wasGrounded = g.grounded;
    minFoxX = Math.min(minFoxX, g.px);
    maxFoxX = Math.max(maxFoxX, g.px);
  }
  check("残差測定: 通常移動で広間を往復し跳んでいる",
    maxFoxX - minFoxX >= 500 && jumps >= 3 && marks.length >= 400,
    `移動幅=${Math.round(maxFoxX - minFoxX)}px 着地=${jumps}回 捕捉=${marks.length}フレーム`);
  assertResiduals("通常移動中", g, marks);
}

// ---------- ロープが物の全種類へ掛かる ----------
interface Rect { x: number; y: number; w: number; h: number }
function hookable(g: any, rects: Rect[]): boolean {
  // 代表の矩形ごとに、周囲の位置から中心を狙って発動を試す。
  // 掛け先がその矩形の上 (2px許容) にあればその種類は掛かる。
  for (const r of rects) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    for (const dist of [170, 260, 380]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const fx = cx + Math.cos(a) * dist;
        const fy = cy + Math.sin(a) * dist;
        // 狐の中心が矩形の中・掛け先が足元より下になる
        // 配置は仕様で掛からないので試行から外す
        if (fx > r.x - 4 && fx < r.x + r.w + 4 &&
            fy > r.y - 4 && fy < r.y + r.h + 4) continue;
        if (cy > fy + 16) continue;
        g.px = fx - 17; g.py = fy - 16; g.vx = 0; g.vy = 0;
        g.grounded = false; g.facing = fx < cx ? 1 : -1;
        g.ropeAnchor = null; g.ropeCdUntil = 0;
        const angle = Math.atan2(cy - (fy - 6), cx - fx);
        const t = g.ropeTarget(angle);
        if (t && t.x >= r.x - 2 && t.x <= r.x + r.w + 2 &&
            t.y >= r.y - 2 && t.y <= r.y + r.h + 2)
          return true;
      }
    }
  }
  return false;
}
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.summitClears = 1; // 試し跳びの庭の建物も描かれる状態
  const s = g.scene;
  const byKind = (arr: any[]) => {
    const m = new Map<string, any[]>();
    for (const o of arr) {
      const list = m.get(o.kind) ?? [];
      list.push(o); m.set(o.kind, list);
    }
    return m;
  };
  const table: Record<string, boolean> = {};
  const assertKind = (name: string, rects: Rect[]) => {
    const ok = rects.length > 0 && hookable(g, rects);
    table[name] = ok;
    check(`ロープ: ${name}へ掛かる`, ok,
      `代表=${rects.length}個`);
  };
  // 地形・足場・壁 (solid の全種類)
  for (const [kind, list] of byKind(s.solids))
    assertKind(`地形(${kind})`,
      list.filter((o: any) => !o.arena).slice(0, 14)
        .map((o: any) => ({ x: o.x, y: o.y, w: o.w, h: o.h })));
  // ハテナブロックの全種類 (品)
  for (const [kind, list] of byKind(s.blocks))
    assertKind(`ブロック(${kind})`,
      list.slice(0, 8).map((o: any) =>
        ({ x: o.x, y: o.y, w: 52, h: 52 })));
  // 建物・店先 (door の全種類)。矩形は ropeTarget の
  // 建物判定と同じ寸法で代表させる
  for (const [kind, list] of byKind(s.doors)) {
    if (kind === "practice" && !g.practiceUnlocked()) {
      table[`建物(${kind})`] = false;
      console.log(`SKIP 建物(${kind}) 未解禁では描かれない`);
      continue;
    }
    const half = kind === "gamble" ? 83 : 62;
    const top = kind === "gamble" ? 184 : 150;
    assertKind(`建物(${kind})`,
      list.map((o: any) =>
        ({ x: o.x - half, y: o.y - top, w: half * 2, h: top })));
  }
  assertKind("動く棚", s.movers.slice(0, 14).map((o: any) =>
    ({ x: o.cx - o.w / 2, y: o.cy - o.h / 2, w: o.w, h: o.h })));
  // 偽壁は2026-12-27に全廃 (壁内空洞を消す)。ロープの
  // 対象種類からは外れ、存在しないことを直接assertする
  check("ロープ: 偽壁が存在しない", s.fakeWalls.length === 0,
    `偽壁=${s.fakeWalls.length}個`);
  assertKind("ばね", s.springs.slice(0, 10).map((o: any) =>
    ({ x: o.x - 28, y: o.y - 40, w: 56, h: 40 })));
  assertKind("棘", s.spikes.filter((o: any) => !o.arena)
    .slice(0, 10).map((o: any) =>
      ({ x: o.x, y: o.y, w: o.w, h: o.h })));
  assertKind("課程の門(アーチ)", s.gates.map((o: any) =>
    ({ x: o.x - 86, y: o.y - 344, w: 172, h: 118 })));
  assertKind("課程の門(柱)", s.gates.map((o: any) =>
    ({ x: o.x - 86, y: o.y - 238, w: 34, h: 238 })));
  assertKind("武器の台座", s.pedestals.map((o: any) =>
    ({ x: o.x - 34, y: o.y - 50, w: 68, h: 50 })));
  assertKind("隠しコイン", s.caches.slice(0, 12).map((o: any) =>
    ({ x: o.x - 30, y: o.y - 22, w: 60, h: 36 })));
  assertKind("星のかけら", s.shards.map((o: any) =>
    ({ x: o.x - 14, y: o.y - 22, w: 28, h: 44 })));
  assertKind("探索報酬", s.rewards.slice(0, 12).map((o: any) =>
    ({ x: o.x - 18, y: o.y - 18, w: 36, h: 36 })));
  assertKind("展示カート", [{ x: 482 - 48, y: 700 - 92, w: 96, h: 92 }]);
  assertKind("展示カートの横断幕",
    [{ x: 170, y: 700 - 292, w: 608, h: 92 }]);
  // 押した場所の向き (画面タップ相当の角度指定)
  g.px = 1080 - 17; g.py = 700 - 44; g.grounded = true;
  g.districtId = 1;
  g.aimAngle = Math.atan2(540 - 672, 1240 - 1080);
  g.pointerAimAt = g.time;
  const t = g.ropeTarget();
  table["押した場所の向き"] = !!t && t.x > 1100;
  check("ロープ: 押した場所の向きへ掛かる", table["押した場所の向き"] as boolean,
    `掛け先=${JSON.stringify(t && [Math.round(t.x), Math.round(t.y)])}`);
  console.log("ロープ対象表", JSON.stringify(table));
  // 結晶・点線なし (前スライスの再固定)
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  check("結晶の物体が0個で点線表示がない",
    g.ropeAnchors().length === 0 &&
      !src.includes("setLineDash([8, 7])"),
    `結晶=${g.ropeAnchors().length}個`);
  // 撮影用一時コードの残存0件
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("撮影用一時コードが残っていない",
    !src.includes("__cgShot") && !app.includes("__cgShot") &&
      !src.includes("__cgGame") && !app.includes("__cgGame"),
    "一時フック0件");
}

// ---------- 登り区間の撮影位置表 (入口・中間・到達直前) ----------
{
  const table: Record<string, unknown> = {};
  for (let id = 1; id <= 6; id++) {
    const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
    const route = def.route as [number, number][];
    const entry = route[0] as [number, number];
    const mid = route[Math.floor(route.length / 2)] as [number, number];
    const near = route[route.length - 2] as [number, number];
    table[`${id}F`] = {
      entry, mid, nearTop: near,
      worldEntry: [OFF(id) + entry[0], FLOOR_Y(id) - entry[1]],
    };
    check(`${id}F登り: 入口・中間・到達直前の高さが単調に上がる`,
      entry[1] < mid[1] && mid[1] < near[1] && near[1] >= 1650,
      `入口h=${entry[1]} 中間h=${mid[1]} 到達直前h=${near[1]}`);
  }
  console.log("撮影位置表", JSON.stringify(table));
}

coreRegression();
finish();
