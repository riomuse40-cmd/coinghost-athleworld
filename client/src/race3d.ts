// 星屑グランプリ 3D renderer: a small hand-rolled WebGL
// pipeline (no library) built for weak devices, tuned to
// run as close to lag-free as the hardware allows. The
// circuit is merged into vertex-coloured chunk buffers
// (only chunks near the camera are drawn; the far half
// of the course costs nothing), each kart is a merged
// body plus four wheels, particles are one Points draw.
// A frame allocates nothing: matrices, racer transforms,
// shadow and particle buffers are all preallocated
// scratch, and shader/uniform locations are cached.
// Lighting is computed per-vertex (the geometry is
// flat-shaded anyway), so the fragment shader only
// mixes fog. Quality modes trade decoration and
// resolution for frame rate: performance keeps only
// road, rails and box karts at low resolution with no
// sky pass and no particles, light drops the sky pass,
// sun and most particles, pretty keeps everything at
// full resolution.
import {
COIN_RESPAWN, DRIFT_SPARK_MAX_DIAM_FRAC, DRIFT_SPARK_NEAR_FADE,
DRIFT_SPARK_SPAWN_P, GLIDE_PAD_LEN, GLIDE_PAD_LIFT, MAX_SPEED, ROAD_HALF,
SEG_LEN, chargeTier, driftSparkStyle, driftSparkVelocity, frameAt,
frameAtInto, ghostAt, glidePadEnd, kartDetailFor,
rendererNameIsSoftware,
type RaceQuality, type RaceState, type RacerLook,
type TrackData, type TrackFrame,
} from "./race";

// ---------- tiny math ----------
// Every matrix op writes into a caller-owned scratch
// array: the render loop allocates nothing per frame.
type Mat4 = Float32Array;
const mat4IdentityInto = (m: Mat4): Mat4 => {
  m.fill(0);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};
const mulScratch = new Float32Array(16);
function mat4MulInto(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  const o = mulScratch;
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++)
        sum += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      o[c * 4 + r] = sum;
    }
  out.set(o);
  return out;
}
function mat4PerspectiveInto(
  m: Mat4, fovDeg: number, aspect: number, near: number, far: number,
): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
  m.fill(0);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
type V3 = [number, number, number];
const vSub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vCross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vNorm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
function mat4LookAtInto(m: Mat4, eye: V3, center: V3, up: V3): Mat4 {
  // backward / right / up, computed inline (no tuples)
  let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
  let zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl; zy /= zl; zz /= zl;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  zl = Math.hypot(xx, xy, xz) || 1;
  xx /= zl; xy /= zl; xz /= zl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  m.fill(0);
  m[0] = xx; m[4] = xy; m[8] = xz;
  m[1] = yx; m[5] = yy; m[9] = yz;
  m[2] = zx; m[6] = zy; m[10] = zz;
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  m[15] = 1;
  return m;
}
// model matrix: translate * rotY(yaw) * rotX(pitch) * rotZ(roll) * scale
function mat4ModelInto(
  m: Mat4, pos: V3, yaw: number, pitch: number, roll: number, scale = 1,
): Mat4 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const cz = Math.cos(roll), sz = Math.sin(roll);
  m.fill(0);
  m[0] = (cy * cz + sy * sx * sz) * scale;
  m[1] = (cx * sz) * scale;
  m[2] = (-sy * cz + cy * sx * sz) * scale;
  m[4] = (-cy * sz + sy * sx * cz) * scale;
  m[5] = (cx * cz) * scale;
  m[6] = (sy * sz + cy * sx * cz) * scale;
  m[8] = (sy * cx) * scale;
  m[9] = (-sx) * scale;
  m[10] = (cy * cx) * scale;
  m[12] = pos[0]; m[13] = pos[1]; m[14] = pos[2];
  m[15] = 1;
  return m;
}

// ---------- colours ----------
const colorCache = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let c = colorCache.get(hex);
  if (c) return c;
  const n = parseInt(hex.slice(1), 16);
  c = Number.isNaN(n)
    ? [1, 0, 1]
    : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  colorCache.set(hex, c);
  return c;
}
const shadeHex = (hex: string, amt: number): string => {
  const [r, g, b] = rgb(hex);
  const f = (v: number) =>
    Math.round(255 * (amt >= 0 ? v + (1 - v) * amt : v * (1 + amt)));
  return `#${[f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

// ---------- geometry builder ----------
// Vertex format: position(3) normal(3) colour(3) emissive(1).
// Parts are authored in a local frame (x = right, y = up,
// z = forward) and optionally placed through `xf`, which
// maps that frame onto a track frame.
interface Xf {
  ox: number; oy: number; oz: number;
  rx: number; rz: number; tx: number; tz: number;
}
class Geo {
  data: number[] = [];
  xf: Xf | null = null;
  // radial segment scale: light quality builds the same
  // shapes with fewer sides instead of dropping parts
  segScale = 1;
  private seg(n: number): number {
    return Math.max(4, Math.round(n * this.segScale));
  }

  private pt(p: V3): V3 {
    const xf = this.xf;
    if (!xf) return p;
    return [
      xf.ox + xf.rx * p[0] + xf.tx * p[2],
      xf.oy + p[1],
      xf.oz + xf.rz * p[0] + xf.tz * p[2],
    ];
  }
  tri(a: V3, b: V3, c: V3, hex: string, emissive = 0) {
    const pa = this.pt(a), pb = this.pt(b), pc = this.pt(c);
    const n = vNorm(vCross(vSub(pb, pa), vSub(pc, pa)));
    const col = rgb(hex);
    for (const p of [pa, pb, pc])
      this.data.push(p[0], p[1], p[2], n[0], n[1], n[2],
        col[0], col[1], col[2], emissive);
  }
  quad(a: V3, b: V3, c: V3, d: V3, hex: string, emissive = 0) {
    this.tri(a, b, c, hex, emissive);
    this.tri(a, c, d, hex, emissive);
  }
  // triangle with authored (smooth) vertex normals, for
  // spheres and cylinders: the surface shades round
  // instead of faceted, which is most of the jump in
  // perceived quality at the top modes
  triN(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3,
    hex: string, emissive = 0) {
    const xf = this.xf;
    const rotN = (n: V3): V3 => xf
      ? vNorm([xf.rx * n[0] + xf.tx * n[2], n[1],
          xf.rz * n[0] + xf.tz * n[2]])
      : vNorm(n);
    const col = rgb(hex);
    const pts: [V3, V3][] = [
      [this.pt(a), rotN(na)], [this.pt(b), rotN(nb)],
      [this.pt(c), rotN(nc)],
    ];
    for (const [pt, n] of pts)
      this.data.push(pt[0], pt[1], pt[2], n[0], n[1], n[2],
        col[0], col[1], col[2], emissive);
  }
  quadN(a: V3, b: V3, c: V3, d: V3,
    na: V3, nb: V3, nc: V3, nd: V3, hex: string, emissive = 0) {
    this.triN(a, b, c, na, nb, nc, hex, emissive);
    this.triN(a, c, d, na, nc, nd, hex, emissive);
  }
  // axis-aligned box, optionally yawed in the local frame
  box(cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    hex: string, rotY = 0, emissive = 0) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const corner = (x: number, y: number, z: number): V3 => [
      cx + x * cos + z * sin, cy + y, cz - x * sin + z * cos,
    ];
    const c000 = corner(-hx, -hy, -hz), c100 = corner(hx, -hy, -hz);
    const c110 = corner(hx, hy, -hz), c010 = corner(-hx, hy, -hz);
    const c001 = corner(-hx, -hy, hz), c101 = corner(hx, -hy, hz);
    const c111 = corner(hx, hy, hz), c011 = corner(-hx, hy, hz);
    this.quad(c001, c101, c111, c011, hex, emissive); // front +z
    this.quad(c100, c000, c010, c110, hex, emissive); // back
    this.quad(c101, c100, c110, c111, hex, emissive); // right +x
    this.quad(c000, c001, c011, c010, hex, emissive); // left
    this.quad(c011, c111, c110, c010, hex, emissive); // top
    this.quad(c000, c100, c101, c001, hex, emissive); // bottom
  }
  // cylinder along y, x or z
  cylinder(cx: number, cy: number, cz: number, r: number, h: number,
    hex: string, segIn = 8, axis: "x" | "y" | "z" = "y", emissive = 0,
    rTop?: number) {
    const seg = this.seg(segIn);
    const rt = rTop ?? r;
    const ring = (t: number, rad: number, along: number): V3 => {
      const a = (t / seg) * Math.PI * 2;
      const u = Math.cos(a) * rad, v = Math.sin(a) * rad;
      if (axis === "y") return [cx + u, cy + along, cz + v];
      if (axis === "x") return [cx + along, cy + u, cz + v];
      return [cx + u, cy + v, cz + along];
    };
    const slope = (r - rt) / Math.max(0.001, h);
    const ringN = (t: number): V3 => {
      const a = (t / seg) * Math.PI * 2;
      const u = Math.cos(a), v = Math.sin(a);
      if (axis === "y") return [u, slope, v];
      if (axis === "x") return [slope, u, v];
      return [u, v, slope];
    };
    for (let i = 0; i < seg; i++) {
      const a0 = ring(i, r, -h / 2), a1 = ring(i + 1, r, -h / 2);
      const b0 = ring(i, rt, h / 2), b1 = ring(i + 1, rt, h / 2);
      const n0 = ringN(i), n1 = ringN(i + 1);
      if (axis === "x") this.quadN(a1, a0, b0, b1, n1, n0, n0, n1, hex, emissive);
      else this.quadN(a0, a1, b1, b0, n0, n1, n1, n0, hex, emissive);
    }
    // caps as fans
    const capC = (along: number): V3 =>
      axis === "y" ? [cx, cy + along, cz]
      : axis === "x" ? [cx + along, cy, cz]
      : [cx, cy, cz + along];
    for (let i = 0; i < seg; i++) {
      if (axis === "x") {
        this.tri(capC(h / 2), ring(i, rt, h / 2), ring(i + 1, rt, h / 2), hex, emissive);
        this.tri(capC(-h / 2), ring(i + 1, r, -h / 2), ring(i, r, -h / 2), hex, emissive);
      } else {
        this.tri(capC(h / 2), ring(i + 1, rt, h / 2), ring(i, rt, h / 2), hex, emissive);
        this.tri(capC(-h / 2), ring(i, r, -h / 2), ring(i + 1, r, -h / 2), hex, emissive);
      }
    }
  }
  cone(cx: number, cy: number, cz: number, r: number, h: number,
    hex: string, seg = 8, emissive = 0) {
    this.cylinder(cx, cy, cz, r, h, hex, seg, "y", emissive, 0.01);
  }
  sphere(cx: number, cy: number, cz: number,
    rx: number, ry: number, rz: number,
    hex: string, segIn = 9, ringsIn = 6, emissive = 0) {
    const seg = this.seg(segIn);
    const rings = Math.max(3, Math.round(ringsIn * this.segScale));
    const ptAt = (i: number, j: number): V3 => {
      const phi = (j / rings) * Math.PI;
      const th = (i / seg) * Math.PI * 2;
      return [
        cx + Math.sin(phi) * Math.cos(th) * rx,
        cy + Math.cos(phi) * ry,
        cz + Math.sin(phi) * Math.sin(th) * rz,
      ];
    };
    const nAt = (pt: V3): V3 => [
      (pt[0] - cx) / (rx * rx), (pt[1] - cy) / (ry * ry),
      (pt[2] - cz) / (rz * rz),
    ];
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = ptAt(i, j), b = ptAt(i + 1, j);
        const c = ptAt(i + 1, j + 1), d = ptAt(i, j + 1);
        this.quadN(b, a, d, c, nAt(b), nAt(a), nAt(d), nAt(c),
          hex, emissive);
      }
  }
  // triangular prism: a wedge/roof. Ridge along z at top,
  // base rectangle sx by sz, height sy, base at cy.
  prism(cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number, hex: string, emissive = 0) {
    const hx = sx / 2, hz = sz / 2;
    const bl: V3 = [cx - hx, cy, cz - hz], br: V3 = [cx + hx, cy, cz - hz];
    const fl: V3 = [cx - hx, cy, cz + hz], fr: V3 = [cx + hx, cy, cz + hz];
    const tb: V3 = [cx, cy + sy, cz - hz], tf: V3 = [cx, cy + sy, cz + hz];
    this.quad(fl, fr, tf, tf, hex, emissive); // front gable (degenerate ok)
    this.tri(fl, fr, tf, hex, emissive);
    this.tri(br, bl, tb, hex, emissive);
    this.quad(fr, br, tb, tf, hex, emissive);
    this.quad(bl, fl, tf, tb, hex, emissive);
    this.quad(bl, br, fr, fl, hex, emissive);
  }
  // flat ribbon band between two lateral offsets, following
  // the track path; colour per segment from the callback
  ribbon(track: TrackData, latA: number, latB: number, yOff: number,
    colorAt: (seg: number) => string | null, emissive = 0, step = 1,
    from = 0, to = track.path.length) {
    const N = track.path.length;
    for (let i = from; i < to; i += step) {
      const col = colorAt(i);
      if (!col) continue;
      const a = track.path[i] as TrackData["path"][number];
      const b = track.path[(i + step) % N] as TrackData["path"][number];
      const arx = -a.tz, arz = a.tx, brx = -b.tz, brz = b.tx;
      this.xf = null;
      this.quad(
        [a.x + arx * latA, a.y + yOff, a.z + arz * latA],
        [a.x + arx * latB, a.y + yOff, a.z + arz * latB],
        [b.x + brx * latB, b.y + yOff, b.z + brz * latB],
        [b.x + brx * latA, b.y + yOff, b.z + brz * latA],
        col, emissive,
      );
    }
  }
  get vertexCount() {
    return this.data.length / 10;
  }
}

const xfAt = (f: TrackFrame, lateral: number, yOff = 0): Xf => ({
  ox: f.x + f.rx * lateral,
  oy: f.y + yOff,
  oz: f.z + f.rz * lateral,
  rx: f.rx, rz: f.rz, tx: f.tx, tz: f.tz,
});

// ---------- mountains ----------
// cg-kart-mountain-1226: 背景の山は滑らかな円錐の
// 繰り返しをやめ、山ごとに高さ・幅・峰の寄り・
// 稜線の凹凸が違う多面体で作る。面ごとに太陽への
// 向きで明暗を付け、麓は木立、中腹は岩肌の縞、
// 稜線近くは雪と描き分ける。雪は山本体の面の色
// として描くので、別体の帽子のように継ぎ目が
// 割れて見えない。呼び出し側が far.xf を山の
// 足元中心に置く（回転なし）。
const mixHex = (a: string, b: string, t: number): string => {
  const ca = rgb(a), cb = rgb(b);
  const f = (i: number) => Math.round(255 *
    ((ca[i] as number) + ((cb[i] as number) - (ca[i] as number)) * t));
  return `#${[f(0), f(1), f(2)].map((v) =>
    v.toString(16).padStart(2, "0")).join("")}`;
};
interface MountainOpts {
  seed: number; h: number; baseR: number;
  seg: number; rings: number;
  baseCol: string; forestCol: string; rockCol: string;
  snowLine: number; // 高さの割合。1を超えると雪なし
  forestMix: number; jag: number; emissive: number;
  trees: number;
}
function buildMountain(g: Geo, o: MountainOpts) {
  const { seed, h, baseR, seg, rings } = o;
  const ph2 = hash(seed * 3 + 1) * 6.28;
  const ph3 = hash(seed * 5 + 2) * 6.28;
  const ph5 = hash(seed * 7 + 3) * 6.28;
  const ph8 = hash(seed * 11 + 4) * 6.28;
  const leanA = hash(seed * 13 + 5) * 6.28;
  const lean = baseR * (0.08 + hash(seed * 17 + 6) * 0.16);
  const shoulderA = hash(seed * 19 + 7) * 6.28;
  // 太陽の方位（描画側の sunDir と同じ向き）
  const sunAz = Math.atan2(0.33, -0.43);
  const radiusAt = (th: number, t: number) => {
    const mod = 1 + o.jag * (
      0.17 * Math.sin(2 * th + ph2) * (1 - t * 0.45) +
      0.13 * Math.sin(3 * th + ph3 + t * 1.7) +
      0.09 * Math.sin(5 * th + ph5 - t * 2.3) +
      0.055 * Math.sin(8 * th + ph8 + t * 3.1));
    return Math.max(baseR * 0.012,
      baseR * Math.pow(1 - t, 0.82) * mod);
  };
  const ptAt = (i: number, j: number): V3 => {
    const th = (i / seg) * Math.PI * 2;
    const t = j / rings;
    const r = radiusAt(th, t);
    const cxo = Math.cos(leanA) * lean * Math.pow(t, 1.5);
    const czo = Math.sin(leanA) * lean * Math.pow(t, 1.5);
    // 肩の張り出しと稜線のうねりで、峰が単なる
    // 円錐の頂点にならないようにする
    const shoulder = Math.pow(Math.max(0,
      Math.cos(th - shoulderA)), 3) *
      Math.sin(Math.PI * Math.min(1, t * 1.12)) * 0.11;
    const y = h * (t + shoulder * o.jag +
      0.035 * o.jag * Math.sin(3 * th + ph3) * t * (1 - t));
    return [cxo + Math.cos(th) * r, y, czo + Math.sin(th) * r];
  };
  const faceCol = (th: number, f: number, i: number,
    j: number): [string, number] => {
    // 斜面の明暗: 太陽へ向く面は明るく、背く面は
    // 影に寄せる。面ごとのばらつきで岩肌らしくする
    const lit = 0.5 + 0.5 * Math.cos(th - sunAz);
    let amt = (lit - 0.5) * 0.52 +
      (hash(seed * 23 + i * 7 + j * 13) - 0.5) * 0.13;
    let col = o.baseCol;
    const forestTop = 0.36 + 0.1 * Math.sin(2 * th + ph2) +
      (hash(seed * 29 + i) - 0.5) * 0.08;
    if (f < forestTop)
      col = mixHex(col, o.forestCol,
        o.forestMix * Math.sqrt(1 - f / Math.max(0.05, forestTop)));
    // 岩肌の縞: 高さ方向の帯で色を変える
    if (Math.sin(f * 24 + th * 1.4 + ph5) > 0.45)
      col = mixHex(col, o.rockCol, 0.42);
    let emissive = o.emissive;
    // 段数が少ない画質では面の中心が高く出るので、
    // 雪の境を上げて上半分が真っ白にならないように
    const snowAt = Math.max(o.snowLine, 1 - 1.35 / rings) +
      0.085 * Math.sin(3 * th + ph3) +
      (hash(seed * 31 + i) - 0.5) * 0.07;
    if (f > snowAt) {
      col = mixHex(col, "#eef3f7",
        clamp(0.3 + (f - snowAt) * 2.6, 0, 0.94));
      amt *= 0.55; // 雪は影でも白く残す
      emissive = Math.min(0.29, o.emissive + 0.05);
    }
    return [shadeHex(col, clamp(amt, -0.42, 0.34)), emissive];
  };
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++) {
      const a = ptAt(i, j), b = ptAt(i + 1, j);
      const c = ptAt(i + 1, j + 1), d = ptAt(i, j + 1);
      const th = ((i + 0.5) / seg) * Math.PI * 2;
      const f = (j + 0.5) / rings;
      const [col, emissive] = faceCol(th, f, i, j);
      // 面ごとの平らな陰影（法線は面から出す）で
      // 斜面の明暗がはっきり分かれる
      g.quad(a, b, c, d, col, emissive);
    }
  // 木立: 麓の斜面に小さな松を散らす（最高画質だけ
  // 呼び出し側が数を入れる）。四角錐12頂点で軽い
  for (let k = 0; k < o.trees; k++) {
    const th = hash(seed * 37 + k * 3) * Math.PI * 2;
    const t = 0.05 + hash(seed * 41 + k * 5) * 0.34;
    const r = radiusAt(th, t) * 0.99;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    const y = h * t;
    const s = h * (0.045 + hash(seed * 43 + k * 7) * 0.035);
    const w = s * 0.42;
    const col = shadeHex(o.forestCol,
      -0.18 + hash(seed * 47 + k * 11) * 0.22);
    const top: V3 = [x, y + s, z];
    const c1: V3 = [x - w, y - s * 0.15, z - w];
    const c2: V3 = [x + w, y - s * 0.15, z - w];
    const c3: V3 = [x + w, y - s * 0.15, z + w];
    const c4: V3 = [x - w, y - s * 0.15, z + w];
    g.tri(c1, c2, top, col, o.emissive * 0.6);
    g.tri(c2, c3, top, col, o.emissive * 0.6);
    g.tri(c3, c4, top, col, o.emissive * 0.6);
    g.tri(c4, c1, top, col, o.emissive * 0.6);
  }
}

// ---------- scenery ----------
function buildScenery(g: Geo, kind: string, seed: number,
  theme: TrackData["theme"], detail: number) {
  const r = hash(seed);
  const s = 0.85 + r * 0.5;
  // cg-max-scenery-shadow: 最高画質だけ、装飾の足元に
  // 太陽と反対側へ寄せた影の円盤を敷く。物が地面から
  // 浮いて見えるのをなくす
  const shadow = (rad: number) => {
    if (detail >= 3)
      g.cylinder(1.1, 0.02, 0.6, rad, 0.05,
        shadeHex(theme.ground[1], -0.30), 12);
  };
  switch (kind) {
    case "pine": {
      shadow(2.8 * s);
      g.cylinder(0, 1.6 * s, 0, 0.32 * s, 3.2 * s, "#5d4037", 6);
      g.cone(0, 5.2 * s, 0, 2.5 * s, 5.4 * s, shadeHex(theme.mountainNear, 0.25), 8);
      g.cone(0, 8 * s, 0, 1.8 * s, 4.4 * s, shadeHex(theme.mountainNear, 0.4), 8);
      g.cone(0, 10.4 * s, 0, 1.1 * s, 3.2 * s, shadeHex(theme.mountainNear, 0.55), 8);
      break;
    }
    case "lamp": {
      shadow(1.0);
      g.cylinder(0, 3.4, 0, 0.16, 6.8, "#37474f", 6);
      g.sphere(0, 7.1, 0, 0.55, 0.55, 0.55, "#ffe082", 8, 5, 0.9);
      g.cone(0, 7.75, 0, 0.85, 0.6, "#263238", 8);
      break;
    }
    case "banner": {
      shadow(1.0);
      g.cylinder(0, 4.2, 0, 0.15, 8.4, "#4e342e", 6);
      const cols = ["#c65a4e", "#5a86b8", "#e3c766", "#8a6fa8", "#5a9b96"];
      const col = cols[Math.floor(hash(seed * 3) * cols.length)] as string;
      g.box(1.15, 7.2, 0, 2.3, 1.7, 0.12, col);
      g.box(1.15, 7.2, 0.09, 1.5, 1.0, 0.06, "#ffffff");
      break;
    }
    case "crystal": {
      shadow(1.9 * s);
      const cols = ["#7fb8d9", "#a88fc4", "#e3c766", "#8fbc94"];
      const col = cols[Math.floor(hash(seed * 7) * cols.length)] as string;
      g.cone(0, 2.6 * s, 0, 1.1 * s, 5.6 * s, col, 6, 0.45);
      g.cone(1.2 * s, 1.5 * s, 0.4, 0.7 * s, 3.2 * s, shadeHex(col, 0.25), 6, 0.45);
      g.cone(-1.1 * s, 1.1 * s, -0.3, 0.55 * s, 2.4 * s, shadeHex(col, -0.15), 6, 0.45);
      break;
    }
    case "pillar": {
      shadow(2.1);
      g.box(0, 0.5, 0, 2.4, 1, 2.4, shadeHex(theme.building, -0.1));
      g.cylinder(0, 5.4, 0, 0.85, 8.8, shadeHex(theme.building, 0.22), 8);
      g.box(0, 10.2, 0, 2.5, 0.9, 2.5, shadeHex(theme.building, 0.05));
      g.sphere(0, 11.4, 0, 0.7, 0.7, 0.7, "#ffd54f", 8, 5, 0.5);
      break;
    }
    case "house": {
      shadow(5.2 * s);
      const w = 6.5 * s, h = 4.6 * s, d = 5.6 * s;
      g.box(0, h / 2, 0, w, h, d, shadeHex(theme.building, (r - 0.5) * 0.24));
      g.prism(0, h, 0, w + 1.1, 2.6 * s, d + 1.0, theme.roof);
      if (detail >= 2) {
        for (const wx of [-w / 4, w / 4]) {
          g.box(wx, h * 0.58, d / 2 + 0.06, 1.1, 1.3, 0.1, "#ffe082", 0, 0.85);
          g.box(wx, h * 0.58, -d / 2 - 0.06, 1.1, 1.3, 0.1, "#ffe082", 0, 0.85);
        }
        g.box(0, 1.15, d / 2 + 0.06, 1.2, 2.3, 0.1, shadeHex(theme.roof, -0.25));
      }
      break;
    }
    case "stand": {
      shadow(6.8);
      // grandstand: stepped benches under a roof
      for (let i = 0; i < 4; i++)
        g.box(0, 0.8 + i * 1.05, -i * 1.5, 11, 1.6, 1.7,
          shadeHex(theme.building, 0.08 * i));
      const crowd = ["#c65a4e", "#5a86b8", "#e3c766", "#8a6fa8", "#6fa86a", "#d99a5a"];
      if (detail >= 2)
        for (let i = 0; i < 22; i++) {
          const row = Math.floor(hash(seed + i * 3) * 4);
          g.box(-5 + hash(seed + i * 7) * 10, 1.95 + row * 1.05,
            -row * 1.5 + 0.2, 0.62, 0.78, 0.62,
            crowd[Math.floor(hash(seed + i * 11) * crowd.length)] as string);
        }
      g.box(0, 7.6, -2.4, 12, 0.4, 7.5, theme.roof);
      for (const px of [-5.4, 5.4])
        g.cylinder(px, 3.8, 0.6, 0.18, 7.6, "#455a64", 6);
      break;
    }
    case "tower": {
      shadow(3.6 * s);
      g.cylinder(0, 7 * s, 0, 2.3 * s, 14 * s, shadeHex(theme.building, 0.1), 9);
      g.cone(0, 16.4 * s, 0, 3.1 * s, 5.2 * s, theme.roof, 9);
      g.sphere(0, 19.4 * s, 0, 0.55, 0.55, 0.55, "#ffd54f", 8, 5, 0.6);
      if (detail >= 2)
        for (let i = 0; i < 3; i++)
          g.box(0, (4 + i * 3.6) * s, 2.32 * s, 0.9, 1.4, 0.12, "#ffe082", 0, 0.85);
      break;
    }
    case "rock": {
      shadow(2.7 * s);
      g.sphere(0, 0.8 * s, 0, 2.2 * s, 1.5 * s, 1.8 * s, "#78909c", 7, 5);
      g.sphere(1.6 * s, 0.5 * s, 0.6, 1.2 * s, 0.9 * s, 1.1 * s, "#90a4ae", 7, 5);
      break;
    }
    case "ice": {
      shadow(2.3 * s);
      g.cone(0, 3 * s, 0, 1.7 * s, 6.4 * s, "#b3e5fc", 6, 0.25);
      g.cone(1.5 * s, 1.8 * s, 0.5, 1.0 * s, 3.8 * s, "#e1f5fe", 6, 0.25);
      break;
    }
    default: { // tree
      shadow(3.3 * s);
      g.cylinder(0, 1.7 * s, 0, 0.36 * s, 3.4 * s, "#5d4037", 6);
      const leaf = shadeHex(theme.ground[0], 0.12 + r * 0.2);
      g.sphere(0, 5.6 * s, 0, 2.7 * s, 2.5 * s, 2.7 * s, leaf, 7, 5);
      g.sphere(1.5 * s, 4.4 * s, 0.7, 1.7 * s, 1.5 * s, 1.7 * s,
        shadeHex(leaf, 0.14), 7, 5);
      g.sphere(-1.4 * s, 4.7 * s, -0.5, 1.5 * s, 1.4 * s, 1.5 * s,
        shadeHex(leaf, -0.1), 7, 5);
      if (detail >= 3) {
        // fuller canopy + fruit dots at top quality
        g.sphere(0.4 * s, 7.3 * s, -0.4, 1.8 * s, 1.6 * s, 1.8 * s,
          shadeHex(leaf, 0.2), 8, 6);
        g.sphere(-1.9 * s, 5.9 * s, 0.8, 1.25 * s, 1.15 * s, 1.25 * s,
          shadeHex(leaf, 0.06), 8, 6);
        for (let i = 0; i < 7; i++) {
          const a = hash(seed * 3 + i * 11) * Math.PI * 2;
          g.sphere(Math.cos(a) * 2.5 * s,
            (4.6 + hash(seed + i * 7) * 2.2) * s,
            Math.sin(a) * 2.5 * s, 0.2 * s, 0.2 * s, 0.2 * s,
            i % 2 ? "#ef5350" : "#ffd54f", 6, 4, 0.3);
        }
      }
    }
  }
}

// ---------- static world ----------
// The circuit is built in segment-range chunks plus one
// "far" buffer (ground plane, mountain ring, star tower).
// The renderer draws only chunks whose bounding sphere
// is within view distance and not behind the camera, so
// the far side of the course — most of the scenery —
// costs no vertex work at all. Bounding spheres (not
// segment distance) decide, so a hairpin that folds back
// beside the road you are on still shows.
export interface WorldChunk {
  geo: Geo;
  cx: number; cy: number; cz: number; r: number;
}
export interface WorldGeo {
  far: Geo;
  chunks: WorldChunk[];
}
// smaller chunks on the light details so distance
// culling actually drops most of the circuit: at 64
// segments a chunk's bounding radius was so large
// that nearly every chunk passed the view test
const chunkSegsFor = (detail: number) =>
  detail === 3 ? 64 : detail === 2 ? 40 : 28;

function buildWorldRange(
  track: TrackData, detail: number, from: number, to: number,
): Geo {
  const g = new Geo();
  if (detail === 1) g.segScale = 0.85;
  if (detail === 2) g.segScale = 1.05;
  if (detail === 3) g.segScale = 2.2; // top quality: rounder everything
  const theme = track.theme;
  const perf = detail === 0;
  const inGlide = (i: number) => i >= track.glideFrom && i < track.glideTo;
  const alt = (i: number) => Math.floor(i / 3) % 2 === 0;
  // the verge follows the track's own height in every
  // quality. Performance used to skip it and rely on the
  // flat far ground plane, so elevated sections floated
  // over a white void (カートの背景がバグる). Perf keeps
  // one flat theme colour at half stride — still cheap.
  g.ribbon(track, -ROAD_HALF * 1.95, ROAD_HALF * 1.95, -0.14, (i) =>
    inGlide(i) ? null
    : perf ? theme.ground[1]
    : detail === 3
      ? shadeHex(theme.ground[0],
          (hash(Math.floor(i / 4) * 13) - 0.5) * 0.09)
      : alt(i) ? theme.ground[0] : theme.ground[1],
    detail === 3 ? 0.06 : 0, detail === 3 ? 1 : 2, from, to);
  if (detail >= 2) {
    // cg-max-verge-layer: 路肩の外にもう一段、一段低く
    // 暗い草地の層を敷く。草地が崖のように途切れて
    // 平らな地面へ落ちる見え方をなくし、遠景の野原へ
    // つなげる。普通画質以上だけ（軽量側は従来のまま、
    // 粒感は最高画質だけ）
    const meadow = (i: number) => inGlide(i) ? null
      : shadeHex(theme.ground[1], -0.06 - hash(i * 17) * 0.14);
    const meadowE = detail === 3 ? 0.06 : 0;
    const meadowStep = detail === 3 ? 2 : 3;
    g.ribbon(track, -ROAD_HALF * 3.5, -ROAD_HALF * 1.9, -0.6,
      meadow, meadowE, meadowStep, from, to);
    g.ribbon(track, ROAD_HALF * 1.9, ROAD_HALF * 3.5, -0.6,
      meadow, meadowE, meadowStep, from, to);
  }
  if (!perf)
    g.ribbon(track, -ROAD_HALF * 2.7, ROAD_HALF * 2.7, -7.5, (i) =>
      inGlide(i) ? theme.water : null,
      detail === 3 ? 0.18 : 0.12, detail === 3 ? 1 : 2, from, to);

  // road bands: rumble, gold edge, asphalt, lane dashes.
  // Performance takes every second segment with flat
  // colours (the alternating bands would strobe at that
  // stride); the dashes keep full stride so they stay
  // dashes.
  const bandStep = perf ? 2 : 1;
  const rumble = (i: number) =>
    perf ? "#c25a3a"
    : inGlide(i) ? "#5a9bc4"
    : alt(i) ? "#c8554a" : "#f2ede4";
  g.ribbon(track, -ROAD_HALF * 1.06, -ROAD_HALF, 0.01, rumble, 0, bandStep, from, to);
  g.ribbon(track, ROAD_HALF, ROAD_HALF * 1.06, 0.01, rumble, 0, bandStep, from, to);
  // dirt shoulder: the brown band outside the rumble
  // strip. It reads instantly against asphalt and grass,
  // and it is exactly the |x| 1.02..1.38 zone where the
  // physics drags (see stepRace). No dirt on the glide
  // bridge — there the edge is the drop.
  // cg-kart-triple-1227: 路肩の色はコースの地面に合わせる。
  // 雪原に茶色い土、夜の山岳に明るい砂色は色彩がおかしく
  // 見えた。踏み固めた雪・暗い土・港の砂で描き分ける
  const dirtCols: [string, string] =
    track.id === "ice" ? ["#b7c9d6", "#a7bccb"]
    : track.id === "summit" ? ["#5d4c3c", "#514134"]
    : track.id === "port" ? ["#a98a64", "#9a7c58"]
    : ["#9a7b5f", "#8a6c52"];
  const dirt = (i: number) =>
    inGlide(i) ? null
    : perf ? dirtCols[0]
    : alt(i) ? dirtCols[0] : dirtCols[1];
  const dirtE = detail === 3 ? 0.04 : 0;
  g.ribbon(track, -ROAD_HALF * 1.38, -ROAD_HALF * 1.06, 0.005, dirt, dirtE, bandStep, from, to);
  g.ribbon(track, ROAD_HALF * 1.06, ROAD_HALF * 1.38, 0.005, dirt, dirtE, bandStep, from, to);
  if (!perf) {
    const edge = (i: number) => (inGlide(i) ? "#81d4fa" : "#c9a227");
    g.ribbon(track, -ROAD_HALF, -ROAD_HALF + 0.55, 0.03, edge, 0, 1, from, to);
    g.ribbon(track, ROAD_HALF - 0.55, ROAD_HALF, 0.03, edge, 0, 1, from, to);
  }
  g.ribbon(track, -ROAD_HALF, ROAD_HALF, 0.02, (i) =>
    perf ? theme.road[0]
    : inGlide(i) ? (alt(i) ? "#7a5c42" : "#6d5138")
    : detail === 3
      ? shadeHex(theme.road[0],
          (hash(Math.floor(i / 5) * 19) - 0.5) * 0.06)
      : alt(i) ? theme.road[0] : theme.road[1],
    detail === 3 ? 0.02 : 0, bandStep, from, to);
  const dash = (i: number) =>
    alt(i) ? (perf ? "#ffffff" : "#fff8e1") : null;
  const dashLat = ROAD_HALF * 0.34;
  g.ribbon(track, -dashLat - 0.45, -dashLat, 0.05, dash, 0, 1, from, to);
  g.ribbon(track, dashLat, dashLat + 0.45, 0.05, dash, 0, 1, from, to);
  if (detail >= 1) {
    // road paint: centre dashes at every non-perf
    // quality; outer lane lines and a pale worn
    // wheel-track sheen from normal up
    g.ribbon(track, -0.28, 0.28, 0.055, dash, 0, 1, from, to);
  }
  if (detail >= 2) {
    const outer = ROAD_HALF * 0.68;
    g.ribbon(track, -outer - 0.32, -outer, 0.05, dash, 0, 1, from, to);
    g.ribbon(track, outer, outer + 0.32, 0.05, dash, 0, 1, from, to);
    const sheen = (i: number) => inGlide(i) ? null
      : detail === 3
        ? shadeHex(theme.road[0],
            0.05 + (hash(Math.floor(i / 5) * 19) - 0.5) * 0.06)
        : alt(i) ? shadeHex(theme.road[0], 0.07)
        : shadeHex(theme.road[1], 0.07);
    g.ribbon(track, -ROAD_HALF * 0.52, -ROAD_HALF * 0.16, 0.035,
      sheen, 0, 1, from, to);
    g.ribbon(track, ROAD_HALF * 0.16, ROAD_HALF * 0.52, 0.035,
      sheen, 0, 1, from, to);
    // glowing gold edge lines just inside the rumble
    // strips: the road outline reads from far away and
    // streams past like a light trail at speed
    const glow = (i: number) => inGlide(i) ? "#7fb8d9" : "#e8c766";
    const glowE = detail === 3 ? 0.5 : 0.4;
    g.ribbon(track, -ROAD_HALF + 0.55, -ROAD_HALF + 1.05, 0.045,
      glow, glowE, 1, from, to);
    g.ribbon(track, ROAD_HALF - 1.05, ROAD_HALF - 0.55, 0.045,
      glow, glowE, 1, from, to);
  }

  // ----- shortcuts (hidden) -----
  // Nothing signposts a cut: no arrow boards, no gold
  // paint, no cones, no ring. The only trace is the
  // dirt shoulder spilling a little further onto the
  // inside edge of the hairpin, in the shoulder's own
  // colours — terrain, not signage. The grand cut's
  // apron reaches a touch wider, toward the rail.
  // The glide cut draws nothing at all.
  for (const sc of track.shortcuts) {
    if (sc.kind === "glide") continue;
    const sFrom = Math.max(from, sc.from);
    const sTo = Math.min(to, sc.to);
    if (sFrom >= sTo) continue;
    const latIn = sc.side * ROAD_HALF * 0.96;
    const latOut = sc.side * ROAD_HALF * (sc.kind === "grand" ? 1.44 : 1.38);
    g.ribbon(track, Math.min(latIn, latOut), Math.max(latIn, latOut),
      0.045, (i) => perf ? dirtCols[0]
        : alt(i) ? dirtCols[0] : dirtCols[1],
      0, bandStep, sFrom, sTo);
  }
  // ----- the glider pad （グライダー台） -----
  // Where the kite opens: a blue launch deck across
  // the whole road, rising on the same smoothstep the
  // physics lifts the kart with, white chevrons
  // pointing up it, gold-edged sides, support pillars
  // under the lip and flag pylons at its corners. It
  // reads from far down the road in every quality
  // mode, so the moment of becoming a glider has a
  // place, not just a banner.
  {
    const padEnd = glidePadEnd(track);
    const padStart = padEnd - GLIDE_PAD_LEN;
    const lipH = GLIDE_PAD_LIFT * 6.5; // height units -> world
    const deckH = (u: number) => lipH * u * u * (3 - 2 * u);
    const half = ROAD_HALF * 1.08;
    const slices = 7;
    const pt = (d: number, lat: number, y: number): V3 => {
      const f = frameAt(track, d);
      return [f.x + f.rx * lat, f.y + y, f.z + f.rz * lat];
    };
    for (let k = 0; k < slices; k++) {
      const d0 = padStart + (GLIDE_PAD_LEN * k) / slices;
      const d1 = padStart + (GLIDE_PAD_LEN * (k + 1)) / slices;
      const segIdx = Math.floor(d0 / SEG_LEN);
      if (segIdx < from || segIdx >= to) continue;
      const u0 = k / slices, u1 = (k + 1) / slices;
      const h0 = deckH(u0) + 0.06, h1 = deckH(u1) + 0.06;
      g.xf = null;
      // deck surface
      g.quad(pt(d0, -half, h0), pt(d0, half, h0),
        pt(d1, half, h1), pt(d1, -half, h1),
        perf ? "#7fb8d9" : k % 2 === 0 ? "#3a7ca5" : "#346e93",
        perf ? 0 : 0.12);
      // side skirts down to the road, gold top edge
      for (const side of [-1, 1]) {
        g.quad(pt(d0, side * half, h0), pt(d1, side * half, h1),
          pt(d1, side * half, -0.1), pt(d0, side * half, -0.1),
          perf ? "#a8c8dd" : "#2c5a7a");
        const eIn = side * (half - 1.1);
        g.quad(pt(d0, eIn, h0 + 0.05), pt(d0, side * half, h0 + 0.05),
          pt(d1, side * half, h1 + 0.05), pt(d1, eIn, h1 + 0.05),
          "#ffd54f", perf ? 0 : 0.35);
      }
      // white chevrons pointing up the deck
      if (k % 2 === 0) {
        const cw = ROAD_HALF * 0.52;
        const mid0 = h0 + (h1 - h0) * 0.85 + 0.07;
        const base = h0 + 0.07;
        g.tri(pt(d0, -cw, base), pt(d0, cw, base),
          pt(d0 + SEG_LEN * 0.85, 0, mid0),
          "#ffffff", perf ? 0 : 0.25);
        // deck-coloured notch cut into its base, so it
        // reads as a chevron stripe, not a solid wedge
        g.tri(pt(d0, -cw * 0.62, base + 0.01), pt(d0, cw * 0.62, base + 0.01),
          pt(d0 + SEG_LEN * 0.52, 0, h0 + (h1 - h0) * 0.52 + 0.08),
          perf ? "#7fb8d9" : k % 2 === 0 ? "#3a7ca5" : "#346e93",
          perf ? 0 : 0.12);
      }
      // support pillars under the rising deck
      if (!perf && (k === 3 || k === 5 || k === 6)) {
        const f = frameAt(track, d1);
        for (const side of [-1, 1]) {
          g.xf = xfAt(f, side * ROAD_HALF * 0.82);
          const ph = deckH(u1);
          g.box(0, ph / 2 - 0.4, 0, 1.5, ph + 0.8, 1.5, "#546e7a");
        }
        g.xf = null;
      }
    }
    // lip face: the drop the kite launches over, with
    // a gold lip bar across the top
    {
      const segIdx = Math.floor(padEnd / SEG_LEN);
      if (segIdx >= from && segIdx < to) {
        g.xf = null;
        g.quad(pt(padEnd, -half, lipH + 0.06), pt(padEnd, half, lipH + 0.06),
          pt(padEnd, half, -0.1), pt(padEnd, -half, -0.1),
          perf ? "#a8c8dd" : "#2c5a7a");
        const f = frameAt(track, padEnd);
        g.xf = xfAt(f, 0, lipH + 0.22);
        g.box(0, 0, 0, half * 2, 0.4, 0.8, "#ffd54f", 0, perf ? 0 : 0.5);
        // flag pylons at the lip corners
        if (!perf)
          for (const side of [-1, 1]) {
            g.xf = xfAt(f, side * ROAD_HALF * 1.24);
            g.cylinder(0, 4.6, 0, 0.2, 9.2, "#263238", 6);
            g.sphere(0, 9.6, 0, 0.55, 0.55, 0.55, "#81d4fa", 8, 5, 0.7);
            g.box(-side * 1.5, 8.2, 0, 3.0, 1.7, 0.1,
              side < 0 ? "#42a5f5" : "#1e88e5", 0, 0.3);
            g.box(-side * 1.5, 8.2, -0.08, 1.9, 0.95, 0.06,
              "#ffffff", 0, 0.2);
          }
        g.xf = null;
      }
    }
  }
  // ----- jump ramps -----
  // Orange wedges with white chevrons and a gold lip,
  // readable from far down the straight in every mode.
  for (const ramp of track.ramps) {
    if (ramp.seg < from || ramp.seg >= to) continue;
    const f = frameAt(track, ramp.seg * SEG_LEN);
    g.xf = xfAt(f, ramp.x * ROAD_HALF, 0.04);
    const hw = ROAD_HALF * 0.37; // half width
    const z0 = -10, z1 = 2.2, h = 2.9;
    // slope face
    g.quad([-hw, 0, z0], [hw, 0, z0], [hw, h, z1], [-hw, h, z1],
      perf ? "#d99a7a" : "#d97c36");
    // white chevron stripes up the slope
    for (let k = 0; k < 3; k++) {
      const t0 = 0.18 + k * 0.27, t1 = t0 + 0.13;
      const za = z0 + (z1 - z0) * t0, zb = z0 + (z1 - z0) * t1;
      const ya = h * t0 + 0.05, yb = h * t1 + 0.05;
      const inset = hw * (1 - k * 0.16);
      g.quad([-inset, ya, za], [0, ya + 0.55, za + 1.1],
        [0, yb + 0.55, zb + 1.1], [-inset, yb, zb], "#ffffff");
      g.quad([0, ya + 0.55, za + 1.1], [inset, ya, za],
        [inset, yb, zb], [0, yb + 0.55, zb + 1.1], "#ffffff");
    }
    // gold lip + drop face + side skirts
    g.box(0, h + 0.12, z1 + 0.25, hw * 2, 0.34, 0.7,
      "#ffd54f", 0, perf ? 0 : 0.45);
    g.quad([-hw, h, z1], [hw, h, z1], [hw, 0, z1 + 1.6],
      [-hw, 0, z1 + 1.6], "#37474f");
    g.tri([-hw, 0, z0], [-hw, h, z1], [-hw, 0, z1 + 1.6], "#e65100");
    g.tri([hw, 0, z0], [hw, 0, z1 + 1.6], [hw, h, z1], "#e65100");
    // small flags on the lip corners
    if (!perf) {
      for (const side of [-1, 1]) {
        g.cylinder(side * hw, h + 1.5, z1, 0.09, 3.2, "#263238", 5);
        g.box(side * hw + side * 0.75, h + 2.7, z1, 1.5, 0.85, 0.08,
          side < 0 ? "#42a5f5" : "#ef5350", 0, 0.25);
      }
    }
  }
  g.xf = null;

  // start line checker (segment 2, like the 2D painter)
  if (from <= 2 && 2 < to) {
    const f = frameAt(track, 2 * SEG_LEN);
    g.xf = xfAt(f, 0, 0.06);
    const cols = 8, cw = (ROAD_HALF * 2) / cols;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < 2; j++)
        g.box(-ROAD_HALF + cw * (i + 0.5), 0, (j - 0.5) * 1.6,
          cw, 0.08, 1.6, (i + j) % 2 ? "#263238" : "#ffffff");
  }

  // guardrails: posts + a continuous rail band each side.
  // One quad per span: face culling is off, so the band
  // already renders from both sides — the old mirrored
  // duplicate was double fill for nothing.
  for (const side of [-1, 1]) {
    const lat = side * ROAD_HALF * 1.46;
    for (let i = from; i < to; i += 2) {
      const a = track.path[i % track.path.length] as TrackData["path"][number];
      const b = track.path[(i + 2) % track.path.length] as TrackData["path"][number];
      const arx = -a.tz, arz = a.tx, brx = -b.tz, brz = b.tx;
      g.xf = null;
      const col = perf ? "#90a4ae"
        : Math.floor(i / 6) % 2 === 0 ? "#e8e4da" : "#c8554a";
      const p = (pt: typeof a, rx: number, rz: number, y: number): V3 =>
        [pt.x + rx * lat, pt.y + y, pt.z + rz * lat];
      g.quad(p(a, arx, arz, 0.62), p(b, brx, brz, 0.62),
        p(b, brx, brz, 1.12), p(a, arx, arz, 1.12), col);
      if (detail === 3)
        // cg-max-rail-band: 下段の帯と明るい上端で
        // ガードレールの厚みを読む
        g.quad(p(a, arx, arz, 0.16), p(b, brx, brz, 0.16),
          p(b, brx, brz, 0.44), p(a, arx, arz, 0.44),
          shadeHex(col, -0.16));
      if (i % 4 === 0 && !(perf && i % 8 !== 0)) {
        const f = frameAt(track, i * SEG_LEN);
        g.xf = xfAt(f, lat);
        g.box(0, 0.55, 0, 0.28, 1.1, 0.28, "#455a64");
      }
    }
  }

  // bridge pillars under the glide deck
  if (!perf)
    for (let i = Math.max(from, track.glideFrom);
      i < Math.min(to, track.glideTo); i += 7) {
      const f = frameAt(track, i * SEG_LEN);
      g.xf = xfAt(f, 0);
      g.box(-ROAD_HALF + 1.5, -3.8, 0, 1.6, 7.6, 1.6, "#546e7a");
      g.box(ROAD_HALF - 1.5, -3.8, 0, 1.6, 7.6, 1.6, "#546e7a");
    }

  // scenery from the segment sprites
  if (!perf) {
    for (const seg of track.segs) {
      if (!seg.sprite || seg.index < from || seg.index >= to) continue;
      if (detail === 1 && seg.index % 2 !== 0) continue;
      if (detail === 2 && seg.index % 3 === 2) continue;
      const f = frameAt(track, seg.index * SEG_LEN);
      g.xf = xfAt(f, seg.sprite.offset * ROAD_HALF, -0.1);
      buildScenery(g, seg.sprite.kind, seg.index * 13 + 5, theme, detail);
    }
    // verge dressing: grass tufts and flower dots lining
    // both shoulders, deterministic per segment — dense
    // at top quality, sparser in normal mode
    if (detail >= 2) {
      const flowerCols = ["#f48fb1", "#fff59d", "#ffffff", "#ce93d8"];
      for (let i = from; i < to; i += detail === 3 ? 2 : 4) {
        if (inGlide(i)) continue;
        for (const side of [-1, 1]) {
          const h1 = hash(i * 31 + side * 7);
          if (h1 < 0.35) continue;
          const f = frameAt(track, i * SEG_LEN);
          const lat = side * (ROAD_HALF * 1.56 + h1 * 5.5);
          g.xf = xfAt(f, lat, -0.1);
          const tuft = shadeHex(theme.ground[0], 0.16 + h1 * 0.18);
          g.cone(0, 0.55, 0, 0.55, 1.15, tuft, 6);
          g.cone(0.5, 0.4, 0.3, 0.4, 0.85, shadeHex(tuft, 0.12), 6);
          if (h1 > 0.72)
            g.sphere(0.15, 1.05, 0.1, 0.2, 0.2, 0.2,
              flowerCols[Math.floor(hash(i * 13 + side) * 4)] as string,
              6, 4, 0.25);
        }
      }
      g.xf = null;
    }
    // chevron boards before hard bends
    for (const seg of track.segs) {
      if (!seg.chevron || seg.index < from || seg.index >= to) continue;
      const f = frameAt(track, seg.index * SEG_LEN);
      g.xf = xfAt(f, -seg.chevron * ROAD_HALF * 1.62);
      if (detail === 1) {
        // 軽量側は柱と矢印を平らな形で読めるようにし、
        // 急カーブが増えたコースでも頂点数を増やさない
        g.box(0, 2.2, 0, 0.32, 4.4, 0.32, "#263238");
        g.box(0, 5.4, 0, 4.6, 2.6, 0.24, "#ffb300");
        const cxo = seg.chevron * -0.3;
        const stripe = (x: number, y: number, w: number, h: number) =>
          g.quad([x - w / 2, y - h / 2, -0.17], [x + w / 2, y - h / 2, -0.17],
            [x + w / 2, y + h / 2, -0.17], [x - w / 2, y + h / 2, -0.17],
            "#263238");
        stripe(cxo - seg.chevron * 0.45, 5.95, 1.5, 0.42);
        stripe(cxo - seg.chevron * 0.45, 4.85, 1.5, 0.42);
        stripe(cxo + seg.chevron * 0.42, 5.4, 0.42, 1.5);
      } else {
        g.cylinder(0, 2.2, 0, 0.16, 4.4, "#263238", 6);
        g.box(0, 5.4, 0, 4.6, 2.6, 0.24, "#ffb300");
        for (const off of [-1.1, 0.5]) {
          const cxo = seg.chevron * off;
          g.box(cxo - seg.chevron * 0.45, 5.95, -0.17, 1.5, 0.42, 0.1,
            "#263238", 0);
          g.box(cxo - seg.chevron * 0.45, 4.85, -0.17, 1.5, 0.42, 0.1,
            "#263238", 0);
          g.box(cxo + seg.chevron * 0.42, 5.4, -0.17, 0.42, 1.5, 0.1,
            "#263238", 0);
        }
      }
    }
  }

  // festival banner poles along the straights and
  // glowing reflectors on the rails, so the road edge
  // sparkles as it streams past — dense at top quality,
  // sparser (but present) in normal mode; light and
  // performance skip them entirely to hold frame rate
  if (detail >= 2) {
    const bannerCols = ["#c65a4e", "#5a86b8", "#e3c766", "#8a6fa8", "#6fa86a"];
    const bannerStep = detail === 3 ? 12 : 24;
    for (let i = from; i < to; i += bannerStep) {
      if (inGlide(i)) continue;
      const side = Math.floor(i / bannerStep) % 2 === 0 ? -1 : 1;
      const f = frameAt(track, i * SEG_LEN);
      g.xf = xfAt(f, side * ROAD_HALF * 1.62);
      g.cylinder(0, 4.6, 0, 0.14, 9.2, "#263238", 6);
      g.sphere(0, 9.5, 0, 0.42, 0.42, 0.42, "#ffd54f", 8, 5, 0.6);
      const col = bannerCols[Math.floor(hash(i * 7) * bannerCols.length)] as string;
      g.box(-side * 1.35, 8.1, 0, 2.7, 1.9, 0.1, col, 0, 0.18);
      g.box(-side * 1.35, 8.1, -0.08, 1.7, 1.1, 0.06, "#ffffff", 0, 0.1);
      g.box(-side * 1.35, 6.55, 0, 2.7, 0.5, 0.1,
        bannerCols[(Math.floor(hash(i * 7) * bannerCols.length) + 2) %
          bannerCols.length] as string, 0, 0.18);
    }
    for (const side of [-1, 1])
      for (let i = from; i < to; i += detail === 3 ? 5 : 9) {
        const f = frameAt(track, i * SEG_LEN);
        g.xf = xfAt(f, side * ROAD_HALF * 1.46);
        g.box(0, 1.32, 0, 0.34, 0.34, 0.34,
          i % 12 === 0 ? "#ffd54f" : "#ffecb3", 0, 0.85);
      }
    g.xf = null;
  }

  // start gantry + glide gates
  const gate = (segIdx: number, banner: string, checker: boolean) => {
    if (segIdx < from || segIdx >= to) return;
    const f = frameAt(track, segIdx * SEG_LEN);
    g.xf = xfAt(f, 0);
    const gw = ROAD_HALF * 1.58, gh = 12.5;
    for (const side of [-1, 1]) {
      g.box(side * gw, gh / 2, 0, 1.1, gh, 1.1, "#263238");
      if (perf) g.box(side * gw, gh + 0.7, 0, 1.1, 1.1, 1.1, "#ffd54f");
      else g.sphere(side * gw, gh + 0.7, 0, 0.75, 0.75, 0.75, "#ffd54f", 8, 5, 0.55);
    }
    g.box(0, gh - 1.5, 0, gw * 2 + 1.2, 3.1, 0.7, banner);
    if (checker && !perf) {
      const cols = 16, cw = (gw * 2) / cols;
      for (let i = 0; i < cols; i++) {
        g.box(-gw + cw * (i + 0.5), gh - 0.35, -0.42, cw, 0.75, 0.14,
          i % 2 ? "#263238" : "#ffffff");
        g.box(-gw + cw * (i + 0.5), gh - 2.65, -0.42, cw, 0.75, 0.14,
          i % 2 ? "#ffffff" : "#263238");
      }
      // gold star at the banner's centre
      g.cone(0, gh - 1.1, -0.55, 0.85, 1.7, "#ffd54f", 5, 0.6);
    }
  };
  gate(16, "#1d2b45", true);
  if (!perf) {
    gate(track.glideFrom, "#0277bd", false);
    gate(track.glideTo, "#2e7d32", false);
  }
  g.xf = null;
  return g;
}

export function buildWorld(track: TrackData, detail: number): WorldGeo {
  const theme = track.theme;
  const N = track.path.length;
  const perf = detail === 0;
  const xs = track.path.map((p) => p.x), zs = track.path.map((p) => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const minY = Math.min(...track.path.map((p) => p.y));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ);

  // far buffer: ground plane, mountain ring, star tower —
  // always drawn, a few thousand triangles at most
  const far = new Geo();
  const gs = span * 1.9 + 700;
  far.xf = null;
  far.quad(
    [cx - gs / 2, minY - 2.2, cz - gs / 2],
    [cx - gs / 2, minY - 2.2, cz + gs / 2],
    [cx + gs / 2, minY - 2.2, cz + gs / 2],
    [cx + gs / 2, minY - 2.2, cz - gs / 2],
    shadeHex(theme.ground[1], perf ? -0.14 : -0.16),
  );
  {
    // mountains in every quality: without them the
    // lowest setting was a flat sky over a fog wall
    // (背景がバグる). The ring sits inside the fog's
    // far edge so the silhouettes actually show.
    // cg-kart-mountain-1226: 山は円錐の繰り返しを
    // やめ、稜線・斜面の明暗・雪・岩肌・木立を
    // 描き分けた多面体にする。最高画質は近い丘・
    // 中間の山・遠い山の3層を重ね、普通画質は
    // 中間の山だけを同じ頂点予算で多面体化する。
    // 軽量側（段階0・1）は従来の円錐のまま頂点数
    // を増やさない（同頂点数で多面体化する）。
    // コースごとに雪の量・木立の
    // 濃さ・稜線の荒さ・高さを変える
    const mtnStyle = track.id === "ice"
      ? { snowLine: 0.36, forestMix: 0.18, jag: 1.15, hMul: 1.05 }
      : track.id === "emerald"
      ? { snowLine: 0.8, forestMix: 0.88, jag: 0.78, hMul: 0.95 }
      : track.id === "port"
      ? { snowLine: 0.84, forestMix: 0.45, jag: 0.62, hMul: 0.78 }
      : track.id === "summit"
      ? { snowLine: 0.52, forestMix: 0.42, jag: 1.32, hMul: 1.2 }
      : { snowLine: 0.66, forestMix: 0.58, jag: 1.0, hMul: 1.0 };
    const trackSeed = [...track.id].reduce(
      (a, ch) => a + ch.charCodeAt(0) * 131, 7);
    // 雪原コースは地面が白いので、木立は濃い松の色
    const groundRgb = rgb(theme.ground[1]);
    const forestCol = (groundRgb[0] + groundRgb[1] +
        groundRgb[2]) / 3 > 0.72
      ? "#33523f" : shadeHex(theme.ground[1], -0.22);
    const rockCol = mixHex(theme.mountainNear, "#8a7a68", 0.45);
    if (detail <= 1) {
      const count = perf ? 18 : 24;
      const mtnSeg = perf ? 5 : 7;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + hash(i * 7) * 0.12;
        const rad = span * (0.62 + hash(i * 13) * 0.2) + 220;
        const h = 78 + hash(i * 17) * 112;
        far.xf = {
          ox: cx + Math.cos(a) * rad, oy: minY - 3,
          oz: cz + Math.sin(a) * rad, rx: 1, rz: 0, tx: 0, tz: 1,
        };
        const spacing = (Math.PI * 2 * rad) / count;
        const baseR = clamp(h * (0.85 + hash(i * 19) * 0.5),
          spacing * 0.72, spacing * 1.7);
        // 軽量側も円錐と同頂点数（分割×段2）で
        // 多面体化し、稜線と斜面の明暗・雪を出す
        buildMountain(far, {
          seed: trackSeed + i * 101, h, baseR,
          seg: mtnSeg, rings: 2,
          baseCol: shadeHex(i % 2 === 0
            ? theme.mountainFar : theme.mountainNear, -0.14),
          forestCol, rockCol,
          snowLine: mtnStyle.snowLine,
          forestMix: mtnStyle.forestMix, jag: mtnStyle.jag,
          emissive: 0.24, trees: 0,
        });
      }
    } else {
      // 中間の山: 普通・最高の両方。普通は分割7・
      // 段2で従来の円錐+雪帽子以下の頂点数
      const midCount = detail === 3 ? 44 : 38;
      for (let i = 0; i < midCount; i++) {
        const a = (i / midCount) * Math.PI * 2 +
          hash(i * 7 + trackSeed) * 0.1;
        const rad = span * (0.66 + hash(i * 13 + trackSeed) * 0.14) + 120;
        const h = (98 + hash(i * 17 + trackSeed) * 78) * mtnStyle.hMul;
        far.xf = {
          ox: cx + Math.cos(a) * rad, oy: minY - 3,
          oz: cz + Math.sin(a) * rad, rx: 1, rz: 0, tx: 0, tz: 1,
        };
        const spacing = (Math.PI * 2 * rad) / midCount;
        buildMountain(far, {
          seed: trackSeed + i * 101, h,
          baseR: clamp(h * (0.98 + hash(i * 19 + trackSeed) * 0.42),
            spacing * 0.8, spacing * 1.55),
          seg: detail === 3 ? 15 : 7,
          rings: detail === 3 ? 6 : 2,
          baseCol: mixHex(i % 2 === 0
            ? theme.mountainNear : mixHex(theme.mountainNear,
              theme.mountainFar, 0.35), theme.fog, 0.16),
          forestCol, rockCol,
          snowLine: mtnStyle.snowLine,
          forestMix: mtnStyle.forestMix, jag: mtnStyle.jag,
          emissive: 0.2, trees: detail === 3 ? 10 : 0,
        });
      }
    }
    if (detail === 3) {
      // cg-max-far-layers: 最高画質だけの遠近の層
      const sampled = track.path.filter((_, i) => i % 6 === 0);
      const clearOfTrack = (x: number, z: number, d: number) =>
        sampled.every((pt) =>
          Math.hypot(pt.x - x, pt.z - z) > d);
      // 遠い山: 高く淡く、中間の山の後ろに重なる。
      // 霧へ寄せた色で遠近を出す
      const farCount = 36;
      for (let i = 0; i < farCount; i++) {
        const a = (i / farCount) * Math.PI * 2 + 0.09 +
          hash(i * 29 + trackSeed) * 0.09;
        const rad = span * (0.98 + hash(i * 31 + trackSeed) * 0.18) + 260;
        const h = (175 + hash(i * 37 + trackSeed) * 125) * mtnStyle.hMul;
        far.xf = {
          ox: cx + Math.cos(a) * rad, oy: minY - 4,
          oz: cz + Math.sin(a) * rad, rx: 1, rz: 0, tx: 0, tz: 1,
        };
        const spacing = (Math.PI * 2 * rad) / farCount;
        buildMountain(far, {
          seed: trackSeed + 5000 + i * 103, h,
          baseR: clamp(h * (0.95 + hash(i * 39 + trackSeed) * 0.4),
            spacing * 0.8, spacing * 1.55),
          seg: 13, rings: 5,
          baseCol: mixHex(theme.mountainFar, theme.fog, 0.22),
          forestCol: mixHex(forestCol, theme.fog, 0.3),
          rockCol: mixHex(rockCol, theme.fog, 0.3),
          snowLine: mtnStyle.snowLine - 0.06,
          forestMix: mtnStyle.forestMix * 0.7,
          jag: mtnStyle.jag, emissive: 0.25, trees: 0,
        });
      }
      // 近い丘: 山の手前に低く重なる木立の丘
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + 0.16 +
          hash(i * 43 + trackSeed) * 0.14;
        const rad = span * (0.4 + hash(i * 47 + trackSeed) * 0.14) + 70;
        const x = cx + Math.cos(a) * rad;
        const z = cz + Math.sin(a) * rad;
        if (!clearOfTrack(x, z, 150)) continue;
        far.xf = { ox: x, oy: minY - 4, oz: z, rx: 1, rz: 0, tx: 0, tz: 1 };
        buildMountain(far, {
          seed: trackSeed + 9000 + i * 107,
          h: 22 + hash(i * 59 + trackSeed) * 22,
          baseR: 85 + hash(i * 53 + trackSeed) * 75,
          seg: 11, rings: 3,
          baseCol: mixHex(theme.ground[1], theme.fog, 0.12),
          forestCol, rockCol,
          snowLine: 2, forestMix: 0.9, jag: 0.5,
          emissive: 0.08, trees: 8,
        });
      }
      // 野原の区画: 地面の一枚板に畑の色の区切りを入れる
      const cell = 170;
      // 区画の色もコースに合わせる（雪原に麦色の畑、
      // 夜の山岳に明るい砂色の板が浮いていた）
      const fieldCols = track.id === "ice"
        ? [shadeHex(theme.ground[0], 0.02),
           shadeHex(theme.ground[1], -0.05),
           "#cfe0ec", "#bcd2e2", "#e6eff6"]
        : track.id === "summit"
        ? [shadeHex(theme.ground[0], 0.04),
           shadeHex(theme.ground[1], -0.08),
           shadeHex(theme.ground[0], -0.14),
           "#4c5a44", "#3d5248"]
        : [
            shadeHex(theme.ground[0], 0.05),
            shadeHex(theme.ground[1], -0.08),
            shadeHex(theme.ground[0], -0.12),
            "#c2ab7d", "#93a06b",
          ];
      for (let gx = -4; gx <= 4; gx++)
        for (let gz = -4; gz <= 4; gz++) {
          const x = cx + gx * cell + (hash(gx * 67 + gz * 71) - 0.5) * 30;
          const z = cz + gz * cell + (hash(gx * 73 + gz * 79) - 0.5) * 30;
          if (!clearOfTrack(x, z, 120)) continue;
          far.xf = null;
          const hw = cell * 0.49;
          far.quad(
            [x - hw, minY - 2.0, z - hw], [x - hw, minY - 2.0, z + hw],
            [x + hw, minY - 2.0, z + hw], [x + hw, minY - 2.0, z - hw],
            fieldCols[Math.floor(hash(gx * 83 + gz * 89) *
              fieldCols.length)] as string, 0.06);
        }
      // 湖: コースからいちばん離れた候補に置く
      {
        let best: [number, number] = [cx, cz];
        let bestD = -1;
        for (const [ox, oz] of [[0.36, -0.3], [-0.38, 0.26],
            [0.3, 0.36], [-0.32, -0.36]] as [number, number][]) {
          const x = cx + span * ox, z = cz + span * oz;
          const d = Math.min(...sampled.map((pt) =>
            Math.hypot(pt.x - x, pt.z - z)));
          if (d > bestD) { bestD = d; best = [x, z]; }
        }
        far.xf = {
          ox: best[0], oy: minY - 2.05, oz: best[1],
          rx: 1, rz: 0, tx: 0, tz: 1,
        };
        far.cylinder(0, 0, 0, 118, 0.3, track.id === "ice" ? "#d7e5ef" : track.id === "summit" ? "#4a4238" : "#c9b48c", 24);
        far.xf = {
          ox: best[0], oy: minY - 1.85, oz: best[1],
          rx: 1, rz: 0, tx: 0, tz: 1,
        };
        far.cylinder(0, 0, 0, 104, 0.3, theme.water, 24, "y", 0.14);
      }
      // 林と家並み: 内側の空き地と外側に散らす。コース
      // から離れた場所だけに置く
      let placed = 0;
      for (let i = 0; i < 420 && placed < 240; i++) {
        const a = hash(i * 97) * Math.PI * 2;
        const rad = Math.sqrt(hash(i * 101)) * span * 0.66 + 40;
        const x = cx + Math.cos(a) * rad;
        const z = cz + Math.sin(a) * rad;
        if (!clearOfTrack(x, z, ROAD_HALF * 2.9)) continue;
        placed++;
        const sc = 0.8 + hash(i * 103) * 0.9;
        far.xf = {
          ox: x, oy: minY - 2.1, oz: z,
          rx: Math.cos(a), rz: Math.sin(a),
          tx: -Math.sin(a), tz: Math.cos(a),
        };
        if (i % 17 === 0) {
          // 家: 壁と屋根
          far.box(0, 3.4 * sc, 0, 9 * sc, 6.8 * sc, 8 * sc,
            shadeHex(theme.building, (hash(i * 107) - 0.5) * 0.2));
          far.prism(0, 6.8 * sc, 0, 10.4 * sc, 3.6 * sc,
            9.2 * sc, theme.roof);
        } else {
          // 松: 幹と二段の葉
          far.cylinder(0, 2.2 * sc, 0, 0.45 * sc, 4.4 * sc,
            "#5d4632", 5);
          far.cone(0, 7.6 * sc, 0, 3.4 * sc, 8.4 * sc,
            shadeHex(mixHex(theme.ground[0], "#2e5238", 0.72),
              -0.1 - hash(i * 109) * 0.14), 7);
          far.cone(0, 11.4 * sc, 0, 2.3 * sc, 6.2 * sc,
            shadeHex(mixHex(theme.ground[0], "#2e5238", 0.6),
              -0.04 - hash(i * 113) * 0.1), 7);
        }
      }
    }
    if (detail >= 2) {
      // star tower silhouette: round observatory tower
      // with a dome, side turrets and lit round windows
      far.xf = {
        ox: cx - span * 0.52, oy: minY + 6, oz: cz - span * 0.4,
        rx: 0.8, rz: 0.6, tx: -0.6, tz: 0.8,
      };
      const dark = "#141c33";
      far.cylinder(0, 26, 0, 13, 52, dark, 14, "y");
      far.sphere(0, 52, 0, 14.5, 10, 14.5, dark, 14, 7);
      far.cone(0, 66, 0, 2.2, 10, dark, 6);
      far.sphere(0, 73, 0, 2, 2, 2, "#ffd54f", 7, 5, 0.7);
      for (const tx of [-24, 24]) {
        far.cylinder(tx, 18, 0, 6.5, 36, dark, 10, "y");
        far.cone(tx, 43, 0, 8.5, 15, dark, 10);
        far.sphere(tx, 52, 0, 1.6, 1.6, 1.6, "#ffd54f", 7, 5, 0.7);
      }
      const glass = ["#4fc3f7", "#ba68c8", "#ffd54f", "#81c784", "#f48fb1"];
      glass.forEach((col, i) => {
        far.cylinder(Math.sin(i * 1.4) * 6, 12 + i * 8, 12.6, 2.2, 0.5, col, 10, "z", 0.8);
      });
      far.cylinder(0, 55, 13.8, 3.4, 0.5, "#fff3c4", 12, "z", 0.7);
    }
  }
  far.xf = null;

  const chunks: WorldChunk[] = [];
  const chunkSegs = chunkSegsFor(detail);
  for (let from = 0; from < N; from += chunkSegs) {
    const to = Math.min(N, from + chunkSegs);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = from; i < to; i++) {
      const p = track.path[i] as TrackData["path"][number];
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
      z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
      y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    chunks.push({
      geo: buildWorldRange(track, detail, from, to),
      cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2,
      // half the diagonal plus room for scenery standing
      // off the road (sprites reach ~3 road-widths out)
      r: Math.hypot(x1 - x0, z1 - z0) / 2 + ROAD_HALF * 3.4 + 24,
    });
  }
  return { far, chunks };
}

// ---------- karts ----------
interface KartGeo {
  body: Geo;
  wheel: Geo | null; // null in performance: wheels baked into the body
  kite: Geo;
  wheelR: number;
  wheelPos: [number, number, number][];
}
// performance kart: boxes and a few cones only, wheels
// baked into the body (one draw per kart, no spin), the
// driver reduced to torso + head + ears so the animal
// still reads. A few hundred triangles instead of a
// few thousand.
function buildKartPerf(look: RacerLook, isCpu: boolean): KartGeo {
  const g = new Geo();
  const sz = look.size;
  const bodyW = 3.3 * sz * (look.kartStyle === "heavy" ? 1.14 : 1);
  g.box(0, 0.62, 0, bodyW, 0.62, 4.5 * sz, look.kartDark);
  g.box(0, 0.98, -0.25, bodyW * 0.92, 0.5, 3.9 * sz, look.kart);
  g.box(0, 0.72, 2.0 * sz, bodyW * 0.62, 0.55, 1.1 * sz, look.kart);
  g.box(0, 1.72, -1.78 * sz, bodyW * 0.68, 1.5, 0.4, "#263238");
  const spoilY = look.kartStyle === "royal" ? 2.5 : 2.05;
  g.box(0, spoilY, -2.2 * sz, bodyW * 1.2, 0.2, 1.05,
    look.kartStyle === "royal" ? "#c9a227" : look.kart);
  // driver: torso, head, ears, tail hint
  const dy = 1.15;
  if (look.ear === "turtle")
    g.box(0, dy + 0.9, -1.15 * sz, 2.9 * sz, 2.4 * sz, 2.4 * sz, look.dark);
  g.box(0, dy + 0.75, -0.55 * sz, 1.7 * sz, 1.8 * sz, 1.5 * sz, look.body);
  const hy = dy + 2.25 * sz, hz = -0.5 * sz;
  g.box(0, hy, hz, 1.85 * sz, 1.75 * sz, 1.7 * sz, look.body);
  g.box(0, hy - 0.35 * sz, hz + 0.85 * sz, 1.0 * sz, 0.75 * sz, 0.5 * sz, look.cream);
  for (const side of [-1, 1]) {
    const ex = side * 0.58 * sz;
    if (look.ear === "rabbit")
      g.box(ex, hy + 1.55 * sz, hz, 0.55 * sz, 2.0 * sz, 0.3 * sz, look.body);
    else if (look.ear === "elephant")
      g.box(side * 1.1 * sz, hy, hz, 0.4 * sz, 1.6 * sz, 1.3 * sz, look.dark);
    else if (look.ear === "panda" || look.ear === "bear" || look.ear === "tanuki")
      g.box(ex, hy + 0.85 * sz, hz, 0.8 * sz, 0.8 * sz, 0.55 * sz,
        look.ear === "panda" ? look.dark : look.body);
    else if (look.ear !== "penguin" && look.ear !== "shark" && look.ear !== "turtle")
      g.cone(ex, hy + 1.05 * sz, hz, 0.42 * sz, 1.05 * sz, look.body, 4);
  }
  if (look.ear === "shark")
    g.box(0, hy + 1.0 * sz, hz - 0.3 * sz, 0.18, 0.95 * sz, 1.1 * sz, look.dark);
  if (isCpu) {
    const my = hy + 1.95 * sz;
    g.cone(0, my + 0.3, hz, 0.3, 0.6, look.kart, 4, 0.55);
    g.cylinder(0, my - 0.3, hz, 0.01, 0.6, look.kart, 4, "y", 0.55, 0.3);
  }
  // wheels baked in
  const wr = 0.64 * sz * (look.kartStyle === "heavy" ? 1.12 : 1);
  const wheelPos: [number, number, number][] = [
    [-bodyW * 0.58, wr, 1.55 * sz],
    [bodyW * 0.58, wr, 1.55 * sz],
    [-bodyW * 0.58, wr, -1.6 * sz],
    [bodyW * 0.58, wr, -1.6 * sz],
  ];
  for (const wp of wheelPos) {
    g.cylinder(wp[0], wp[1], wp[2], wr, 0.58 * look.tireWidth * sz,
      "#1c242e", 8, "x");
    g.cylinder(wp[0], wp[1], wp[2], wr * 0.48,
      0.58 * look.tireWidth * sz + 0.1, look.tireHub, 6, "x");
  }
  const kite = buildKite(look, 0);
  return { body: g, wheel: null, kite, wheelR: wr, wheelPos };
}

function buildKite(look: RacerLook, detail: number): Geo {
  const kite = new Geo();
  const sz = look.size;
  const kw = 4.4 * sz, ky = 6.4, kz = -1.1 * sz;
  const segsK = detail === 0 ? 4 : detail === 1 ? 6 : detail === 3 ? 14 : 9;
  for (let i = 0; i < segsK; i++) {
    const u0 = i / segsK, u1 = (i + 1) / segsK;
    const x0 = (u0 - 0.5) * 2 * kw, x1 = (u1 - 0.5) * 2 * kw;
    const y0 = ky - Math.pow(Math.abs(u0 - 0.5) * 2, 1.6) * 1.15;
    const y1 = ky - Math.pow(Math.abs(u1 - 0.5) * 2, 1.6) * 1.15;
    const chord = 2.5 * sz;
    const col = i % 2 === 0 ? look.kiteColor : look.kiteColor2;
    kite.quad([x0, y0, kz + chord / 2], [x1, y1, kz + chord / 2],
      [x1, y1 - 0.34, kz - chord / 2], [x0, y0 - 0.34, kz - chord / 2], col, 0.18);
    // underside layer only where fill is affordable;
    // without face culling one quad already shows below
    if (detail >= 2)
      kite.quad([x1, y1, kz + chord / 2], [x0, y0, kz + chord / 2],
        [x0, y0 - 0.34, kz - chord / 2], [x1, y1 - 0.34, kz - chord / 2],
        shadeHex(col, -0.18), 0.1);
  }
  for (const side of [-1, 1]) {
    const tip: V3 = [side * kw * 0.92, ky - 1.05, kz];
    const seat: V3 = [side * 0.7 * sz, 1.7, -0.9 * sz];
    kite.quad(
      [tip[0] - 0.035, tip[1], tip[2]], [tip[0] + 0.035, tip[1], tip[2]],
      [seat[0] + 0.035, seat[1], seat[2]], [seat[0] - 0.035, seat[1], seat[2]],
      "#eceff1", 0.3,
    );
  }
  return kite;
}

export function buildKart(look: RacerLook, detail: number, isCpu: boolean): KartGeo {
  if (detail === 0) return buildKartPerf(look, isCpu);
  const lite = detail === 1;
  const g = new Geo();
  if (lite) g.segScale = 0.8;
  if (detail === 3) g.segScale = 1.7; // showroom-round driver + kart
  const sz = look.size;
  const W = 3.3 * sz; // body width
  const heavy = look.kartStyle === "heavy";
  const wing = look.kartStyle === "wing";
  const royal = look.kartStyle === "royal";
  const bodyW = W * (heavy ? 1.14 : 1);
  // chassis + nose
  g.box(0, 0.62, 0, bodyW, 0.62, 4.5 * sz, look.kartDark);
  g.box(0, 0.98, -0.25, bodyW * 0.92, 0.5, 3.9 * sz, look.kart);
  // nose wedge sloping down to the front (+z)
  const nw = bodyW * 0.62;
  g.quad([-nw / 2, 1.2, 1.15 * sz], [nw / 2, 1.2, 1.15 * sz],
    [nw / 2, 0.55, 2.45 * sz], [-nw / 2, 0.55, 2.45 * sz], look.kart);
  g.quad([nw / 2, 1.2, 1.15 * sz], [nw / 2, 0.55, 2.45 * sz],
    [nw / 2, 0.35, 2.45 * sz], [nw / 2, 0.9, 1.15 * sz], look.kartDark);
  g.quad([-nw / 2, 0.55, 2.45 * sz], [-nw / 2, 1.2, 1.15 * sz],
    [-nw / 2, 0.9, 1.15 * sz], [-nw / 2, 0.35, 2.45 * sz], look.kartDark);
  g.box(0, 0.48, 2.42 * sz, nw, 0.34, 0.24, "#263238"); // front bumper
  // headlights (every quality: they read at a glance)
  {
    g.sphere(-nw * 0.32, 0.82, 2.3 * sz, 0.21, 0.21, 0.14, "#fff9c4", 7, 5, 0.8);
    g.sphere(nw * 0.32, 0.82, 2.3 * sz, 0.21, 0.21, 0.14, "#fff9c4", 7, 5, 0.8);
  }
  // side pods + seat
  for (const side of [-1, 1])
    g.box(side * bodyW * 0.52, 0.85, -0.5 * sz, 0.55, 0.72, 2.2 * sz,
      shadeHex(look.kart, -0.12));
  g.box(0, 1.05, -1.05 * sz, bodyW * 0.66, 0.42, 1.5 * sz, "#37474f");
  g.box(0, 1.72, -1.78 * sz, bodyW * 0.68, 1.5, 0.4, "#263238");
  g.box(0, 1.78, -1.55 * sz, bodyW * 0.6, 1.3, 0.14, look.accent);
  // spoiler by style
  const spoilY = royal ? 2.5 : wing ? 2.25 : heavy ? 1.95 : 2.05;
  const spoilW = bodyW * (wing || royal ? 1.34 : 1.16);
  for (const side of [-1, 1])
    g.box(side * bodyW * 0.34, (spoilY + 0.9) / 2, -2.15 * sz,
      0.22, spoilY - 0.9, 0.5, look.kartDark);
  g.box(0, spoilY, -2.2 * sz, spoilW, 0.2, 1.05,
    royal ? "#c9a227" : look.kart);
  g.box(0, spoilY + 0.16, -2.62 * sz, spoilW, 0.34, 0.16,
    royal ? "#ffd54f" : look.kartDark);
  if (royal && !lite)
    for (const px of [-0.8, 0, 0.8])
      g.cone(px * sz, spoilY + 0.62, -2.2 * sz, 0.3, 0.85, "#ffd54f", 5, 0.35);
  // exhausts
  for (const side of [-1, 1])
    g.cylinder(side * bodyW * 0.3, 0.72, -2.42 * sz, 0.2, 0.65,
      "#78909c", 7, "z");
  // steering column + wheel
  g.cylinder(0, 1.5, 0.62 * sz, 0.11, 1.0, "#263238", 6, "z");
  g.cylinder(0, 1.78, 0.42 * sz, 0.52, 0.14, "#263238", 10, "z");
  g.cylinder(0, 1.78, 0.5 * sz, 0.2, 0.16, look.accent, 8, "z");

  // ----- driver -----
  const dy = 1.15; // seat height
  if (look.ear === "turtle") {
    // giant shell dome behind the driver, amber spikes
    g.sphere(0, dy + 0.9, -1.15 * sz, 1.55 * sz, 1.5 * sz, 1.35 * sz,
      shadeHex(look.dark, 0.05), 10, 7);
    for (const [px, py] of [[-0.9, 2.2], [0, 2.75], [0.9, 2.2], [-0.45, 2.6], [0.45, 2.6]] as const)
      g.cone(px * sz, dy + py * sz, -1.2 * sz, 0.34 * sz, 0.95 * sz,
        "#ffb300", 5, 0.3);
  }
  // torso + arms to the wheel
  g.sphere(0, dy + 0.75, -0.55 * sz, 0.92 * sz, 0.95 * sz, 0.8 * sz, look.body, 9, 7);
  g.sphere(0, dy + 0.62, -0.05 * sz, 0.62 * sz, 0.7 * sz, 0.5 * sz, look.cream, 8, 6);
  for (const side of [-1, 1]) {
    g.cylinder(side * 0.78 * sz, dy + 0.85, 0.05 * sz, 0.26 * sz,
      1.25 * sz, look.body, 6, "z");
    g.sphere(side * 0.52 * sz, dy + 0.92, 0.55 * sz, 0.3 * sz, 0.28 * sz,
      0.3 * sz, look.cream, 7, 5);
  }
  // scarf / collar ring
  g.cylinder(0, dy + 1.52, -0.5 * sz, 0.72 * sz, 0.42, look.accent, 9);
  g.box(0.55 * sz, dy + 1.15, -1.25 * sz, 0.5, 0.95, 0.14, look.accent);
  // head
  const hy = dy + 2.25 * sz, hz = -0.5 * sz;
  const hr = 0.98 * sz;
  g.sphere(0, hy, hz, hr, hr * 0.94, hr * 0.92, look.body, 11, 8);
  // muzzle + nose (front, seen when a rival is alongside)
  g.sphere(0, hy - 0.34 * sz, hz + hr * 0.78, 0.52 * sz, 0.4 * sz, 0.42 * sz,
    look.cream, 8, 6);
  g.sphere(0, hy - 0.16 * sz, hz + hr * 1.08, 0.2 * sz, 0.16 * sz, 0.16 * sz,
    "#263238", 7, 5);
  for (const side of [-1, 1]) {
      g.sphere(side * 0.38 * sz, hy + 0.18 * sz, hz + hr * 0.86,
        0.13 * sz, 0.17 * sz, 0.1 * sz, "#263238", 6, 5);
      g.sphere(side * 0.72 * sz, hy - 0.3 * sz, hz + hr * 0.62,
        0.26 * sz, 0.17 * sz, 0.14 * sz, look.cheek, 7, 5);
    }
  // ears / species marks, readable from behind
  const ear = look.ear;
  for (const side of [-1, 1]) {
    const ex = side * 0.58 * sz;
    if (ear === "rabbit") {
      g.sphere(ex, hy + 1.55 * sz, hz - 0.1, 0.3 * sz, 1.05 * sz, 0.16 * sz,
        look.body, 7, 6);
      g.sphere(ex, hy + 1.5 * sz, hz + 0.04, 0.16 * sz, 0.8 * sz, 0.08 * sz,
        look.cheek, 6, 5);
    } else if (ear === "elephant") {
      g.sphere(side * 1.12 * sz, hy + 0.05, hz - 0.15, 0.22 * sz, 0.85 * sz,
        0.7 * sz, shadeHex(look.body, -0.12), 8, 6);
    } else if (ear === "giraffe") {
      g.cylinder(ex, hy + 1.05 * sz, hz, 0.13 * sz, 0.85 * sz, look.dark, 6);
      g.sphere(ex, hy + 1.52 * sz, hz, 0.26 * sz, 0.26 * sz, 0.26 * sz,
        look.dark, 7, 5);
      g.sphere(side * 0.95 * sz, hy + 0.45 * sz, hz, 0.42 * sz, 0.2 * sz,
        0.14 * sz, look.body, 7, 5);
    } else if (ear === "deer") {
      g.cylinder(ex, hy + 1.1 * sz, hz - 0.1, 0.11 * sz, 1.0 * sz, "#8d6e63", 5);
      g.cylinder(ex + side * 0.3 * sz, hy + 1.35 * sz, hz - 0.1, 0.08 * sz,
        0.7 * sz, "#8d6e63", 5, "x");
      g.sphere(side * 0.92 * sz, hy + 0.5 * sz, hz, 0.4 * sz, 0.2 * sz,
        0.14 * sz, look.body, 7, 5);
    } else if (ear === "panda" || ear === "bear" || ear === "tanuki") {
      g.sphere(ex, hy + 0.82 * sz, hz - 0.05, 0.42 * sz, 0.42 * sz, 0.3 * sz,
        ear === "panda" ? look.dark : look.body, 8, 6);
    } else if (ear === "owl" || ear === "falcon") {
      g.cone(ex, hy + 1.05 * sz, hz - 0.08, 0.3 * sz, 0.85 * sz, look.dark, 5);
    } else if (ear === "penguin" || ear === "shark" || ear === "turtle") {
      // no ears; marks below
    } else {
      // fox / cat / wolf / squirrel / horse: pointed ears
      g.cone(ex, hy + 1.02 * sz, hz - 0.05, 0.42 * sz, 1.05 * sz, look.body, 5);
      g.cone(ex, hy + 0.95 * sz, hz + 0.1, 0.22 * sz, 0.7 * sz, look.dark, 5);
    }
  }
  if (ear === "elephant")
    for (let i = 0; i < 3; i++)
      g.cylinder(0, hy - (0.55 + i * 0.42) * sz, hz + (1.05 - i * 0.14) * sz,
        (0.3 - i * 0.06) * sz, 0.55 * sz, look.body, 7);
  if (ear === "falcon" || ear === "penguin")
    g.cone(0, hy - 0.28 * sz, hz + hr * 1.05, 0.3 * sz, 0.62 * sz, "#ffb300", 5);
  if (ear === "shark") {
    g.prism(0, hy + 0.72 * sz, hz - 0.35 * sz, 0.18, 0.95 * sz, 1.1 * sz, look.dark);
    g.prism(0, dy + 1.1, -1.5 * sz, 0.18, 0.9 * sz, 1.2 * sz, look.dark);
  }
  if (ear === "horse")
    g.box(0, hy + 0.35 * sz, hz - hr * 0.82, 0.55 * sz, 1.9 * sz, 0.3,
      look.dark);
  if (ear === "giraffe")
    for (const [px, py] of [[-0.55, 0.45], [0.6, 0.2], [0.1, 0.75]] as const)
      g.sphere(px * sz, hy + py * sz, hz - hr * 0.8, 0.3 * sz, 0.26 * sz,
        0.16 * sz, look.dark, 7, 5);
  if (ear === "tanuki")
    g.sphere(0, hy + 1.02 * sz, hz, 0.42 * sz, 0.14 * sz, 0.42 * sz,
      "#66bb6a", 8, 5);
  // tail, big and readable from behind
  if (ear === "fox" || ear === "wolf" || ear === "squirrel") {
    g.cone(0, dy + 0.35, -2.45 * sz, 0.44 * sz, 1.5 * sz, look.body, 7);
    g.sphere(0, dy + 1.02, -2.55 * sz, 0.33 * sz, 0.4 * sz, 0.33 * sz,
      look.cream, 7, 5);
  } else if (ear === "cat") {
    g.cylinder(0.5 * sz, dy + 0.9, -2.3 * sz, 0.16 * sz, 1.7 * sz,
      look.body, 6);
    g.sphere(0.5 * sz, dy + 1.85, -2.3 * sz, 0.24 * sz, 0.24 * sz, 0.24 * sz,
      look.dark, 7, 5);
  } else if (ear === "rabbit" || ear === "bear" || ear === "panda") {
    g.sphere(0, dy + 0.35, -2.35 * sz, 0.45 * sz, 0.45 * sz, 0.45 * sz,
      look.cream, 8, 6);
  }
  // CPU marker diamond so rivals read at a distance
  if (isCpu) {
    const my = hy + 1.95 * sz;
    g.cone(0, my + 0.3, hz, 0.3, 0.6, look.kart, 4, 0.55);
    g.cylinder(0, my - 0.3, hz, 0.01, 0.6, look.kart, 4, "y", 0.55, 0.3);
  }
  // wheels: tyre, stripe ring, hub, spokes (spin reads)
  const wheel = new Geo();
  const wr = 0.64 * sz * (heavy ? 1.12 : 1);
  const ww = 0.58 * look.tireWidth * sz;
  const wSeg = lite ? 10 : detail === 3 ? 22 : 14;
  wheel.cylinder(0, 0, 0, wr, ww, "#1c242e", wSeg, "x");
  wheel.cylinder(0, 0, 0, wr * 1.005, ww * 0.34, look.tireStripe, wSeg, "x");
  wheel.cylinder(0, 0, 0, wr * 0.48, ww + 0.1, look.tireHub, lite ? 7 : 9, "x");
  wheel.box(0, 0, 0, ww + 0.16, wr * 1.55, 0.2, shadeHex(look.tireHub, -0.25));
  wheel.box(0, 0, 0, ww + 0.16, 0.2, wr * 1.55, shadeHex(look.tireHub, -0.25));
  if (look.tireTread >= 3 && !lite)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      wheel.box(0, Math.cos(a) * wr * 0.98, Math.sin(a) * wr * 0.98,
        ww * 0.9, 0.24, 0.3, "#263238");
    }
  const wheelPos: [number, number, number][] = [
    [-bodyW * 0.58, wr, 1.55 * sz],
    [bodyW * 0.58, wr, 1.55 * sz],
    [-bodyW * 0.58, wr, -1.6 * sz],
    [bodyW * 0.58, wr, -1.6 * sz],
  ];

  const kite = buildKite(look, detail);
  return { body: g, wheel, kite, wheelR: wr, wheelPos };
}

// ---------- shaders ----------
const VERT = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute float aEmissive;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vEmissive;
varying float vDist;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vec4 viewPos = uView * world;
  vWorld = world.xyz;
  vDist = -viewPos.z;
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vEmissive = aEmissive;
  gl_Position = uProj * viewPos;
}`;
const FRAG = `
precision mediump float;
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vEmissive;
varying float vDist;
uniform vec3 uFogColor;
uniform vec2 uFogRange;
uniform float uAlpha;
uniform vec3 uCamPos;
uniform float uPretty;
uniform float uTime;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  // 太陽の向きは固定。画素ごとに normalize と pow を
  // 繰り返すと、最高（4K）の830万画素ではソフトウェア
  // 描画で1コマ約5秒かかった（2026-12-26実測）。定数化と
  // 掛け算への置き換えで、計算結果は変えずに軽くする。
  vec3 sunDir = vec3(-0.4412, 0.8311, 0.3386);
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  float ndh2 = 0.0, ndh4 = 0.0, ndh8 = 0.0;
  float ndh16 = 0.0, ndh32 = 0.0;
  float fresBase = 0.0, fres2 = 0.0, fres3 = 0.0;
  // wrapped diffuse: light bleeds a little around the
  // terminator, the soft toy-like shading of a modern
  // kart racer instead of a hard lambert edge
  float diff = clamp((dot(n, sunDir) + 0.38) / 1.38, 0.0, 1.0);
  diff = diff * diff * (3.0 - 2.0 * diff);
  // hemisphere ambient: sky from above, ground bounce below
  // cg-kart-color-1226: 光の倍率を抑える。以前は上向き面が
  // 1.3倍を超えて色が洗われ、ダートが桃色、草地が蛍光緑に
  // 見えた。空の明かりと太陽の合計で自然な明暗に留める
  vec3 hemi = mix(vec3(0.36, 0.34, 0.31), vec3(0.47, 0.52, 0.60),
    n.y * 0.5 + 0.5);
  vec3 col = vColor * (hemi + vec3(1.04, 0.99, 0.90) * diff * 0.66);
  // glossy specular + fresnel rim, full strength only in
  // the top quality mode (uniform branch, coherent)
  if (uPretty > 0.01) {
    viewDir = normalize(uCamPos - vWorld);
    vec3 halfDir = normalize(sunDir + viewDir);
    // pow(x, 46) と同じ値を掛け算で出す（32+8+4+2）
    float ndh = max(dot(n, halfDir), 0.0);
    ndh2 = ndh * ndh;
    ndh4 = ndh2 * ndh2;
    ndh8 = ndh4 * ndh4;
    ndh16 = ndh8 * ndh8;
    ndh32 = ndh16 * ndh16;
    float spec = ndh32 * ndh8 * ndh4 * ndh2;
    float gloss = clamp(1.0 - vEmissive, 0.0, 1.0);
    // cg-kart-color-1226: 照り返しの加算は近くの物だけ。
    // 遠くの山や家まで足すと灰色に洗われて色が消えた
    float glossFade = 1.0 - smoothstep(150.0, 520.0, vDist);
    col += vec3(1.0, 0.97, 0.9) * spec * gloss *
      mix(0.06, 0.30, uPretty) * glossFade;
    fresBase = 1.0 - max(dot(n, viewDir), 0.0);
    fres2 = fresBase * fresBase;
    fres3 = fres2 * fresBase;
    col += uFogColor * fres3 * 0.18 * uPretty * glossFade;
  }
  // water (authored with emissive ~0.36 in top quality):
  // animated sun glitter on the surface
  if (vEmissive > 0.30 && vEmissive < 0.44) {
    vec2 cell = floor(vWorld.xz * 1.4) +
      floor(uTime * 2.6) * vec2(17.0, 29.0);
    float sparkle = step(0.90, hash12(cell));
    col += vec3(1.0, 0.98, 0.92) * sparkle * 0.55 * uPretty;
  }
  col += vColor * vEmissive * 0.9;
  // top quality colour grade: richer saturation, gentle
  // contrast, never clipped flat
  if (uPretty > 0.9) {
    // second, tighter specular lobe + warm back-rim so
    // kart shells and scenery edges catch a highlight
    // band instead of one flat gloss dot (4K mode only;
    // light details never enter this branch)
    // viewDir と ndh の累乗は上の分岐で計算済みのものを使う。
    // pow(x, 140) は 128+8+4 の掛け算で同じ値になる
    float ndh64 = ndh32 * ndh32;
    float ndh128 = ndh64 * ndh64;
    float spec2 = ndh128 * ndh8 * ndh4;
    // cg-kart-color-1226: 照り返しの加算は発光値ほぼ0の
    // 塗装面だけ。地面の符号（0.02〜0.06）まで足すと
    // 草地が薄荷色に洗われた
    float glossSurf = (1.0 - smoothstep(0.004, 0.018, vEmissive)) *
      (1.0 - smoothstep(120.0, 420.0, vDist));
    col += vec3(1.0, 0.96, 0.88) * spec2 * glossSurf * 0.40;
    float rim = fres2 * fres2 *
      clamp(dot(n, sunDir) * 0.5 + 0.5, 0.0, 1.0);
    col += vec3(1.0, 0.82, 0.55) * rim * glossSurf * 0.16;
    // aerial perspective: distant scenery cools toward
    // the sky before the fog takes it, so depth reads
    // at 4K instead of flattening into the fog colour
    float aerial = smoothstep(uFogRange.x * 0.35,
      uFogRange.y, vDist);
    col = mix(col, col * vec3(0.88, 0.94, 1.05) +
      uFogColor * 0.08, aerial * 0.40);
    // cg-kart-color-1226: 彩度は少しだけ。1.28倍と強い
    // コントラスト曲線が色を不自然にしていた
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, 1.08);
    // cg-max-ground-grain: 路面・ダート・草地の粒感。
    // 最高画質だけ、面の種類を小さな発光値の符号で分け
    // （路面0.02・ダート0.04・草地0.06）、世界座標の
    // 細かい斑で質感を出す。遠くでは消えてちらつかない
    if (n.y > 0.72 && vDist < 230.0 && vEmissive > 0.01 &&
        vEmissive < 0.075) {
      float fade = 1.0 - vDist / 230.0;
      float fine = hash12(floor(vWorld.xz * 2.6));
      float coarse = hash12(floor(vWorld.xz * 0.55));
      if (vEmissive < 0.03) {
        // アスファルトの骨材
        col *= 1.0 + (fine - 0.5) * 0.10 * fade +
          (coarse - 0.5) * 0.07 * fade;
      } else if (vEmissive < 0.05) {
        // ダートの土の斑
        col *= 1.0 + (fine - 0.5) * 0.13 * fade +
          (coarse - 0.5) * 0.09 * fade;
      } else {
        // 草地は明暗の斑にわずかな黄緑を混ぜる
        col *= 1.0 + (fine - 0.5) * 0.11 * fade +
          (coarse - 0.5) * 0.08 * fade;
        col += vec3(0.03, 0.04, 0.0) *
          step(0.82, fine) * fade * clamp(diff, 0.0, 1.0);
      }
    }
    // cg-max-clearcoat-2343: clearcoat sheen on glossy
    // shells (kart body, scenery gloss) — a broad warm
    // fresnel band plus a cool sky reflection on
    // up-facing gloss, so painted surfaces read as
    // lacquered instead of matte plastic at 4K
    float coat = fres2;
    col += vec3(1.0, 0.88, 0.66) * coat * glossSurf * 0.08;
    col += vec3(0.55, 0.68, 0.90) *
      clamp(n.y, 0.0, 1.0) * coat * glossSurf * 0.05;
    // cg-max-bloom-2355: emissive surfaces (signs, lamps,
    // boost pads) bleed a soft halo into their own colour
    // at grazing angles, and down-facing paint picks up a
    // warm ground bounce — the two cues that separate a
    // lit 3D scene from flat-shaded polygons at 4K
    float glow = clamp(vEmissive, 0.0, 1.0);
    col += vColor * glow * glow *
      (0.35 + 0.65 * coat) * 0.30;
    col += vec3(0.98, 0.80, 0.58) *
      clamp(-n.y, 0.0, 1.0) * 0.06 *
      clamp(1.0 - vEmissive, 0.0, 1.0);
    // cg-max-contact-0104: MAX-only contact shading and a
    // brushed-metal highlight. Down-facing and low surfaces
    // darken slightly where they meet the ground, while a
    // narrow view-dependent streak gives kart shells a
    // machined edge. detail<3 never enters uPretty>0.9.
    float contact = smoothstep(0.25, -0.65, n.y) *
      clamp(1.0 - vEmissive, 0.0, 1.0);
    col *= 1.0 - contact * 0.13;
    // pow(x, 220) は 128+64+16+8+4 の掛け算で同じ値になる
    float brush = ndh128 * ndh64 * ndh16 * ndh8 * ndh4 *
      (0.55 + 0.45 * sin(vWorld.x * 18.0 + vWorld.z * 7.0));
    col += vec3(1.0, 0.94, 0.82) * brush * glossSurf * 0.18;
    // cg-kart-color-1226: 視角で色相がずれる演出と金属片の
    // 閃きは色彩の違和感の元だったので外した。irid は
    // 空の照り返し用に残す
    float irid = fres3;
    // cg-max-sunhalo-0436: a warm sun halo on up-facing
    // surfaces toward the sun azimuth plus a cool sky
    // sheen at grazing angles — the course reads lit by
    // one sun instead of uniformly shaded. MAX only
    // (uPretty>0.9); light details never enter here and
    // the render resolution is unchanged.
    vec3 flatView = normalize(vec3(viewDir.x, 0.0, viewDir.z));
    vec3 flatSun = vec3(-0.7933, 0.0, 0.6088);
    float towardSun = clamp(dot(flatView, flatSun) * 0.5 + 0.5,
      0.0, 1.0);
    col += vec3(1.0, 0.84, 0.55) * towardSun * towardSun *
      clamp(n.y, 0.0, 1.0) * clamp(diff, 0.0, 1.0) * 0.06;
    col += vec3(0.45, 0.62, 0.92) * irid *
      clamp(n.y * 0.5 + 0.5, 0.0, 1.0) * glossSurf * 0.04;
    // cg-max-road-sheen-0618: anisotropic sheen on
    // up-facing ground at grazing view angles — long
    // aggregate streaks stretch toward the camera the
    // way real asphalt catches low sun, fading by 190m
    // so it never shimmers across the course. Inside
    // uPretty > 0.9 only; light details never enter.
    if (n.y > 0.78 && vDist < 190.0) {
      float grazeBase = 1.0 - clamp(viewDir.y, 0.0, 1.0);
      float graze = grazeBase * grazeBase * grazeBase;
      vec2 streak = vec2(vWorld.x * 0.55 + vWorld.z * 0.18,
        vWorld.z * 2.6 - vWorld.x * 0.12);
      float grain = 0.55 + 0.45 * hash12(floor(streak));
      col += vec3(1.0, 0.90, 0.74) * graze * grain *
        towardSun * (1.0 - vDist / 190.0) *
        clamp(1.0 - vEmissive, 0.0, 1.0) * 0.10;
    }
    // ordered dither at one 8-bit step: at 4K the sky and
    // fog gradients band visibly without it; the noise is
    // static per pixel, so it reads as grain, not shimmer
    col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  }
  float fog = smoothstep(uFogRange.x, uFogRange.y, vDist);
  gl_FragColor = vec4(mix(col, uFogColor, fog), uAlpha);
}`;
const SKY_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.9999, 1.0);
}`;
const SKY_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uPretty;
uniform float uTime;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  float y = vUv.y;
  vec3 col = mix(uC3, uC2, smoothstep(0.32, 0.52, y));
  col = mix(col, uC1, smoothstep(0.52, 0.78, y));
  col = mix(col, uC0, smoothstep(0.78, 1.0, y));
  if (uPretty > 0.9) {
    // cg-kart-color-1226: 太陽は3Dの球1つだけ。画面に
    // 張り付く太陽円盤・光線・反対側の光・オーロラは
    // 太陽が2つあるように見え、色も不自然だったので
    // 外した。空には雲の層と、地平の淡い明るさだけ残す
    float cl = sin(vUv.x * 23.0 + uTime * 0.014 +
      sin(vUv.y * 31.0 + vUv.x * 7.0) * 2.4) * 0.5 + 0.5;
    float band = smoothstep(0.55, 0.85, y) *
      smoothstep(1.0, 0.82, y);
    col = mix(col, vec3(1.0, 0.99, 0.97),
      smoothstep(0.68, 0.97, cl) * band * 0.09);
    float cl2 = sin(vUv.x * 11.0 - uTime * 0.008 +
      sin(vUv.y * 19.0 + 2.0 + vUv.x * 5.0) * 2.8) * 0.5 + 0.5;
    col = mix(col, mix(uC2, vec3(1.0), 0.55),
      smoothstep(0.74, 0.98, cl2) *
      smoothstep(0.42, 0.62, y) * smoothstep(0.86, 0.66, y) * 0.07);
    // 星は空の上が暗いコースだけ
    float skyLuma = dot(uC0, vec3(0.299, 0.587, 0.114));
    if (skyLuma < 0.22) {
      vec2 cell = floor(vUv * vec2(220.0, 130.0));
      float star = step(0.997, hash12(cell)) *
        smoothstep(0.72, 0.95, y);
      col += vec3(star) * (0.5 + 0.5 * sin(uTime * 2.0 +
        hash12(cell + 7.0) * 40.0)) * 0.7;
    }
    float rim = smoothstep(0.40, 0.52, y) *
      smoothstep(0.64, 0.52, y);
    col += vec3(1.0, 0.85, 0.62) * rim * 0.08;
  }
  gl_FragColor = vec4(col, 1.0);
}`;
const PT_VERT = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform mat4 uVP;
uniform float uPtScale;
uniform float uPtMax;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = uVP * vec4(aPos, 1.0);
  // 点の直径は画面短辺に対する割合で決める。描画先の
  // 画素数と無関係な上限だと、解像度が低いときや
  // カメラへ近づいたときに巨大な円盤になって前方を
  // 塞いだ（2026-12-26）。上限は短辺の3%まで。
  gl_PointSize = clamp(aSize * uPtScale / max(1.0, -mv.z), 1.0, uPtMax);
  vColor = aColor;
  vAlpha = aAlpha;
  gl_Position = mv;
}`;
const PT_FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.25, 0.014, dot(d, d)) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

interface GlBuffer {
  buf: WebGLBuffer;
  count: number;
}

interface KartBuffers {
  body: GlBuffer;
  wheel: GlBuffer | null;
  kite: GlBuffer;
  wheelR: number;
  wheelPos: [number, number, number][];
}
interface RacerDraw {
  pos: V3; yaw: number; pitch: number; roll: number;
  frame: TrackFrame; lateral: number; height: number;
  dist: number; steer: number; visible: boolean;
  gliding: boolean;
}
const blankFrame = (): TrackFrame => ({
  x: 0, z: 0, y: 0, tx: 0, tz: 1, rx: -1, rz: 0, slope: 0,
});

// quality -> geometry detail. "auto" starts at light
// detail: it used to fall through to normal (detail 2,
// ~200k world verts + antialias), which is exactly the
// lag weak devices reported; race-ui drops it further
// to performance if frames still miss. きれいMAX (3)
// is never reduced.
const detailFor = (quality: RaceQuality): number =>
  kartDetailFor(quality, false, false);

// ソフトウェア描画（画素をCPUで描く端末）かどうか。
// 名前が明示している場合だけ真にする。描画器名が空・
// 取得不可の端末はソフトウェア描画とは判定しない
// （2026-12-26: 名前不明を理由に最高（4K）の画素数を
// 960x540相当まで抑え、描き込み段階も落としていた）。
// 最高（4K）の計画維持は race.ts の kartRenderPlan と
// kartDetailFor が持ち、ここは名前の取得だけを行う。
// 探査用WebGLコンテキストは一度だけ作る。画質変更の
// たびに作って捨てると、弱い端末でコンテキスト上限に
// 当たって本物の描画が真っ白になる（再発判定
// 2026-12-29「背景が真っ白（以前も起きた）」）
let softwareRendererCache: boolean | null = null;
const isSoftwareRenderer = (): boolean => {
  if (softwareRendererCache !== null) return softwareRendererCache;
  try {
    const probe = document.createElement("canvas")
      .getContext("webgl") as WebGLRenderingContext | null;
    if (!probe) { softwareRendererCache = false; return false; }
    const dbg = probe.getExtension("WEBGL_debug_renderer_info");
    const name = dbg
      ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? "")
      : "";
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    softwareRendererCache = rendererNameIsSoftware(name);
    return softwareRendererCache;
  } catch {
    softwareRendererCache = false;
    return false;
  }
};

export class Race3D {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private skyProg: WebGLProgram;
  private ptProg: WebGLProgram;
  private quality: RaceQuality;
  private detail: number;
  // 最高（4K）選択時は描画器名によらず描き込み段階を
  // 最上段に維持する（kartDetailFor の keepMax）。
  private keepMaxDetail: boolean;
  // 描画先の一辺上限とソフトウェア描画かどうか。
  // 最高（4K）の描画計画が、作れない大きさの描画先や
  // 固まる画素数を選ばないために走行画面へ渡す。
  readonly maxDim: number;
  readonly softwareRenderer: boolean;
  camY = Number.NaN; // smoothed camera height
  // 前のレース（やり直し前・別コース）のカメラ高さを
  // 持ち越すと、開始直後の視点位置が変になる
  // （2026-12-29判定）。状態が変わったら初期化する
  private lastState: RaceState | null = null;
  isContextLost(): boolean {
    try { return this.gl.isContextLost(); } catch { return true; }
  }
  private rollSmooth = 0;
  // cached attribute/uniform locations: string lookups
  // every frame were a steady tax on weak CPUs
  private loc: {
    aPos: number; aNormal: number; aColor: number; aEmissive: number;
    uProj: WebGLUniformLocation | null;
    uView: WebGLUniformLocation | null;
    uModel: WebGLUniformLocation | null;
    uFogColor: WebGLUniformLocation | null;
    uFogRange: WebGLUniformLocation | null;
    uAlpha: WebGLUniformLocation | null;
    uCamPos: WebGLUniformLocation | null;
    uPretty: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    skyPos: number;
    skyC: (WebGLUniformLocation | null)[];
    skyPretty: WebGLUniformLocation | null;
    skyTime: WebGLUniformLocation | null;
    ptPos: number; ptColor: number; ptSize: number; ptAlpha: number;
    ptVP: WebGLUniformLocation | null;
    ptScale: WebGLUniformLocation | null;
    ptMax: WebGLUniformLocation | null;
  };
  private worldTrack: TrackData | null = null;
  private worldDetail = -1;
  private farBuf: GlBuffer | null = null;
  private chunkBufs: { buf: GlBuffer; cx: number; cy: number; cz: number; r: number }[] = [];
  private kartLooks: RacerLook[] | null = null;
  private kartDetail = -1;
  private karts: KartBuffers[] = [];
  private skyBuf: WebGLBuffer;
  private shadowBuf: WebGLBuffer;
  private coinBuf: GlBuffer | null = null;
  private coinFrame = blankFrame();
  private cloudBuf: GlBuffer | null = null;
  private sunBuf: GlBuffer | null = null;
  private sunKey = "";
  // particles, pooled; the active cap follows quality
  // (performance spawns none at all)
  private static MAXP = 700;
  private pPos = new Float32Array(Race3D.MAXP * 3);
  private pCol = new Float32Array(Race3D.MAXP * 3);
  private pSize = new Float32Array(Race3D.MAXP);
  private pAlpha = new Float32Array(Race3D.MAXP);
  private pVel = new Float32Array(Race3D.MAXP * 3);
  private pLife = new Float32Array(Race3D.MAXP);
  private pMaxLife = new Float32Array(Race3D.MAXP);
  private pGrow = new Float32Array(Race3D.MAXP);
  private pHead = 0;
  private pData = new Float32Array(Race3D.MAXP * 8);
  private ptBuf: WebGLBuffer;
  private time = 0;
  // preallocated scratch: a frame allocates nothing
  private mProj = new Float32Array(16);
  private mView = new Float32Array(16);
  private mVp = new Float32Array(16);
  private mModel = new Float32Array(16);
  private mTmp = new Float32Array(16);
  private mTmp2 = new Float32Array(16);
  private mIdent = mat4IdentityInto(new Float32Array(16));
  private pf = blankFrame();
  private cf = blankFrame();
  private racers: RacerDraw[] = Array.from({ length: 8 }, () => ({
    pos: [0, 0, 0] as V3, yaw: 0, pitch: 0, roll: 0,
    frame: blankFrame(), lateral: 0, height: 0,
    dist: 0, steer: 0, visible: true, gliding: false,
  }));
  private shadowData = new Float32Array(8 * 12 * 10);

  constructor(
    canvas: HTMLCanvasElement, quality: RaceQuality,
    keepMaxDetail = false,
  ) {
    this.keepMaxDetail = keepMaxDetail;
    const software = isSoftwareRenderer();
    const gl = (canvas.getContext("webgl", {
      // antialiasing on everywhere except performance:
      // jagged edges were half of "the picture is bad",
      // and the adaptive resolution defends frame rate.
      // Software rendering skips it too: multisampling
      // every pixel on the CPU froze the race screen.
      antialias: quality !== "performance" && !software,
      alpha: false,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: false,
      desynchronized: true,
      powerPreference: "high-performance",
    }) ?? canvas.getContext("webgl", {
      // 弱い端末が上の属性で作れないときは素の属性で
      // もう一度。ここで諦めると2D予備に落ちて視点も
      // 背景も変わってしまう（2026-12-29判定）
      antialias: false, alpha: false, depth: true,
      stencil: false, preserveDrawingBuffer: false,
    })) as WebGLRenderingContext | null;
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    this.quality = quality;
    this.softwareRenderer = software;
    // 最高（4K）では描画器名が不明でも明示ソフトウェア
    // 描画でも描き込み段階を落とさない。最高以外は
    // ソフトウェア描画で詳細を一段抑える守りを残す。
    this.detail = kartDetailFor(quality, software, keepMaxDetail);
    this.maxDim = Math.min(
      Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) || 4096,
      Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096);
    this.prog = this.makeProgram(VERT, FRAG);
    this.skyProg = this.makeProgram(SKY_VERT, SKY_FRAG);
    this.ptProg = this.makeProgram(PT_VERT, PT_FRAG);
    const A = (p: WebGLProgram, n: string) => gl.getAttribLocation(p, n);
    const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    this.loc = {
      aPos: A(this.prog, "aPos"),
      aNormal: A(this.prog, "aNormal"),
      aColor: A(this.prog, "aColor"),
      aEmissive: A(this.prog, "aEmissive"),
      uProj: U(this.prog, "uProj"),
      uView: U(this.prog, "uView"),
      uModel: U(this.prog, "uModel"),
      uFogColor: U(this.prog, "uFogColor"),
      uFogRange: U(this.prog, "uFogRange"),
      uAlpha: U(this.prog, "uAlpha"),
      uCamPos: U(this.prog, "uCamPos"),
      uPretty: U(this.prog, "uPretty"),
      uTime: U(this.prog, "uTime"),
      skyPos: A(this.skyProg, "aPos"),
      skyC: [0, 1, 2, 3].map((i) => U(this.skyProg, `uC${i}`)),
      skyPretty: U(this.skyProg, "uPretty"),
      skyTime: U(this.skyProg, "uTime"),
      ptPos: A(this.ptProg, "aPos"),
      ptColor: A(this.ptProg, "aColor"),
      ptSize: A(this.ptProg, "aSize"),
      ptAlpha: A(this.ptProg, "aAlpha"),
      ptVP: U(this.ptProg, "uVP"),
      ptScale: U(this.ptProg, "uPtScale"),
      ptMax: U(this.ptProg, "uPtMax"),
    };
    this.skyBuf = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.shadowBuf = gl.createBuffer() as WebGLBuffer;
    this.ptBuf = gl.createBuffer() as WebGLBuffer;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  setQuality(quality: RaceQuality, keepMaxDetail?: boolean) {
    if (keepMaxDetail !== undefined &&
        keepMaxDetail !== this.keepMaxDetail)
      this.keepMaxDetail = keepMaxDetail;
    else if (quality === this.quality) return;
    this.quality = quality;
    this.detail = kartDetailFor(quality,
      this.softwareRenderer, this.keepMaxDetail);
    this.worldDetail = -1;
    this.kartDetail = -1;
    this.pMaxLife.fill(0);
  }

  private makeProgram(vs: string, fs: string): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type) as WebGLShader;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
      return sh;
    };
    const prog = gl.createProgram() as WebGLProgram;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    return prog;
  }

  private upload(geo: Geo): GlBuffer {
    const gl = this.gl;
    const buf = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.data), gl.STATIC_DRAW);
    return { buf, count: geo.vertexCount };
  }
  private free(b: GlBuffer | null) {
    if (b) this.gl.deleteBuffer(b.buf);
  }

  // build the circuit while the garage is open so the
  // start click never hitches
  preload(track: TrackData) {
    this.ensureWorld(track);
  }

  private ensureWorld(track: TrackData) {
    if (track === this.worldTrack && this.detail === this.worldDetail) return;
    this.free(this.farBuf);
    for (const c of this.chunkBufs) this.free(c.buf);
    const world = buildWorld(track, this.detail);
    this.farBuf = this.upload(world.far);
    this.chunkBufs = world.chunks.map((c) => ({
      buf: this.upload(c.geo), cx: c.cx, cy: c.cy, cz: c.cz, r: c.r,
    }));
    this.worldTrack = track;
    this.worldDetail = this.detail;
    // clouds: flattened ellipsoids drifting over the
    // course. Every quality gets some (few and coarse
    // on the low settings) — an empty sky was half of
    // "the background is bugged" on weak devices.
    this.free(this.cloudBuf);
    this.cloudBuf = null;
    {
      // 雲の色は空に合わせる。夜のコースで真っ白な雲が
      // 浮き、夕方のコースでも白すぎた
      const skyRgb = rgb(track.theme.sky[0] as string);
      const skyLuma = skyRgb[0] * 0.299 + skyRgb[1] * 0.587 +
        skyRgb[2] * 0.114;
      const cloudTop = skyLuma < 0.22
        ? mixHex("#ffffff", track.theme.sky[1] as string, 0.68)
        : mixHex("#ffffff", track.theme.sun, 0.22);
      const cloudSide = mixHex(cloudTop,
        track.theme.sky[1] as string, 0.25);
      const cloudBase = mixHex(cloudTop, "#8fa3b8", 0.35);
      const cloudCount = this.detail === 3 ? 22
        : this.detail === 2 ? 14 : this.detail === 1 ? 10 : 7;
      const g = new Geo();
      const xs = track.path.map((p) => p.x), zs = track.path.map((p) => p.z);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const topY = Math.max(...track.path.map((p) => p.y));
      for (let i = 0; i < cloudCount; i++) {
        const a = hash(i * 31) * Math.PI * 2;
        const rad = this.detail >= 2
          ? 340 + hash(i * 37) * 560 : 260 + hash(i * 37) * 520;
        g.xf = {
          ox: cx + Math.cos(a) * rad,
          oy: topY + (this.detail >= 2
            ? 135 + hash(i * 41) * 75 : 95 + hash(i * 41) * 55),
          oz: cz + Math.sin(a) * rad, rx: 1, rz: 0, tx: 0, tz: 1,
        };
        const w = this.detail >= 2
          ? 26 + hash(i * 43) * 32 : 42 + hash(i * 43) * 55;
        const cSeg = this.detail >= 2 ? 8 : 6;
        if (this.detail >= 2) {
          // cg-kart-color-1226: 平たい円盤ではなく、
          // 膨らみを重ねた雲。上面は白く、下面は淡い影色
          const puff = (dx: number, dy: number, dz: number,
            r: number, hex: string) =>
            g.sphere(dx, dy, dz, r, r * 0.62, r * 0.8, hex, cSeg, 5, 0.5);
          puff(0, 0, 0, w * 0.62, cloudTop);
          puff(w * 0.52, -w * 0.06, w * 0.1, w * 0.44, cloudTop);
          puff(-w * 0.54, -w * 0.08, -w * 0.08, w * 0.4, cloudSide);
          puff(w * 0.14, w * 0.2, -w * 0.06, w * 0.42, cloudTop);
          puff(-w * 0.2, w * 0.14, w * 0.14, w * 0.34, cloudSide);
          g.sphere(0, -w * 0.16, 0, w * 0.78, w * 0.2, w * 0.5,
            cloudBase, cSeg, 4, 0.5);
        } else {
          g.sphere(0, 0, 0, w, w * 0.11, w * 0.42, cloudTop, cSeg, 4, 0.32);
          g.sphere(w * 0.4, w * 0.04, 0, w * 0.6, w * 0.09, w * 0.34,
            cloudSide, cSeg, 4, 0.32);
        }
      }
      this.cloudBuf = this.upload(g);
    }
  }

  private ensureKarts(looks: RacerLook[]) {
    if (looks === this.kartLooks && this.detail === this.kartDetail) return;
    for (const k of this.karts) {
      this.free(k.body); this.free(k.wheel); this.free(k.kite);
    }
    this.karts = looks.map((look, i) => {
      const built = buildKart(look, this.detail, i > 0);
      return {
        body: this.upload(built.body),
        wheel: built.wheel ? this.upload(built.wheel) : null,
        kite: this.upload(built.kite),
        wheelR: built.wheelR,
        wheelPos: built.wheelPos,
      };
    });
    this.kartLooks = looks;
    this.kartDetail = this.detail;
  }

  private particleCap(): number {
    // パフォーマンスでもドリフトの火花だけは出す（段階は
    // 走りの情報）。上限を小さくして軽さは守る。
    return this.detail === 0 ? 90
      : this.detail === 1 ? 200
      : this.detail === 3 ? Race3D.MAXP : 360;
  }

  private spawn(pos: V3, vel: V3, hex: string, size: number,
    life: number, grow: number, alpha: number, essential = false) {
    // essential = ドリフトの火花。パフォーマンスでは
    // それ以外を一切出さない。
    if (this.detail === 0 && !essential) return;
    const cap = this.particleCap();
    if (cap === 0) return;
    const i = this.pHead % cap;
    this.pHead = i + 1;
    this.pPos.set(pos, i * 3);
    this.pVel.set(vel, i * 3);
    const c = rgb(hex);
    this.pCol.set(c, i * 3);
    this.pSize[i] = size;
    this.pLife[i] = 0;
    this.pMaxLife[i] = life;
    this.pGrow[i] = grow;
    this.pAlpha[i] = alpha;
  }

  render(s: RaceState, dt: number) {
    const gl = this.gl;
    const loc = this.loc;
    this.time += dt;
    const t = this.time;
    const perf = this.detail === 0;
    const light = this.detail === 1;
    if (s !== this.lastState) {
      this.lastState = s;
      this.camY = Number.NaN;
      this.rollSmooth = 0;
    }
    this.ensureWorld(s.track);
    this.ensureKarts(s.looks);
    const p = s.player;
    const theme = s.track.theme;

    // ----- camera -----
    const pf = frameAtInto(s.track, p.dist, this.pf);
    const lift = p.height * 6.5;
    const kartPos: V3 = [
      pf.x + pf.rx * p.x * ROAD_HALF,
      pf.y + lift,
      pf.z + pf.rz * p.x * ROAD_HALF,
    ];
    const cf = frameAtInto(s.track, p.dist - 1220, this.cf);
    // camera height follows the road behind the kart,
    // smoothed hard: the old max() of two heights
    // switched sources over every hill and bobbed the
    // whole view up and down （気持ち悪い）. One source,
    // slow smoothing, and the look height is steadier
    // than the kart's own bounce.
    const camYTarget = cf.y + 15.5 + p.height * 5.6;
    if (!Number.isFinite(this.camY) ||
        Math.abs(camYTarget - this.camY) > 60)
      this.camY = camYTarget;
    else
      this.camY += (camYTarget - this.camY) *
        (1 - Math.exp(-dt * 1.9));
    // cam.x already targets p.x * 0.98 in the physics;
    // applying 0.98 again here left a permanent sideways
    // offset at the road edge
    const camPos: V3 = [
      cf.x + cf.rx * s.cam.x * ROAD_HALF,
      this.camY,
      cf.z + cf.rz * s.cam.x * ROAD_HALF,
    ];
    // minimum camera distance: where the course folds back
    // on itself, the point 1220 behind can land on top of
    // the kart (measured depth ~0 with the kart far
    // offroad in a hairpin, sim/kart-camera-sim.ts) and the
    // kart blows past the frame edge for a few frames.
    // The old framing's own depth is 28+ (the lap minimum
    // on the centre line); an 18 floor still left the
    // kart ~1.7x normal size and cropped at the bottom
    // edge on a 390-wide screen (measured 2026-12-31,
    // shortcut across the infield). Below 28 the camera
    // eases toward 28 behind the kart along the track
    // tangent — fully there by 18, untouched at 28 — so
    // ordinary curve framing (chord depth 26-28 at the
    // road edge) barely moves, the collapse is centred
    // at the usual size, and nothing snaps (pushing
    // along the away line instead swung the kart to the
    // frame edge, measured).
    const camDepth = Math.hypot(camPos[0] - kartPos[0],
      camPos[2] - kartPos[2]);
    if (camDepth < 28) {
      // ease in polar form (angle + radius), not a plain
      // lerp: where the folded point sits opposite the
      // tangent-behind point, a lerp path crosses the
      // kart itself (measured effective depth 4.9 on the
      // ice and summit courses, sim below)
      const w = Math.min(1, (28 - camDepth) / 10);
      const from = Math.atan2(camPos[2] - kartPos[2],
        camPos[0] - kartPos[0]);
      let turn = Math.atan2(-pf.tz, -pf.tx) - from;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const ang = from + turn * w;
      const rad = camDepth + (28 - camDepth) * w;
      camPos[0] = kartPos[0] + Math.cos(ang) * rad;
      camPos[2] = kartPos[2] + Math.sin(ang) * rad;
    }
    // Aim the yaw just ahead of the kart (10 units, not
    // 38): aiming far up the tangent swung the kart to
    // the frame edge on every bend — measured centre
    // offset up to 206px on a 390px-wide screen (past
    // the edge) with the far aim, ~90px with this one.
    // The pitch stays at the old framing (tan 0.187
    // below horizontal, plus the glide lift) so the
    // horizon and the kart's height on screen do not
    // move; only the yaw centres on the kart.
    const lookX = pf.x + pf.tx * 10 + pf.rx * p.x * ROAD_HALF * 0.98;
    const lookZ = pf.z + pf.tz * 10 + pf.rz * p.x * ROAD_HALF * 0.98;
    const lookHd = Math.hypot(lookX - camPos[0], lookZ - camPos[2]);
    const lookPos: V3 = [
      lookX,
      this.camY - 0.187 * lookHd + p.height * 4.6,
      lookZ,
    ];
    // horizon stays level: no camera roll, ever
    const up: V3 = [0, 1, 0];
    const canvas = gl.canvas as HTMLCanvasElement;
    // 構図は表示上の形で決める。描画先の画素数が窓の
    // 大きさや画質切替に追いつく前のコマで、バッファの
    // 縦横比を使うと自車と相手だけ巨大に見えた
    // （2026-12-31 翡翠渓谷の開始直後に実画面で確認）。
    // 表示比で投影すれば、バッファが表示へ伸ばされても
    // 前の高く遠い構図のままになる。
    const aspect = canvas.clientWidth > 0 && canvas.clientHeight > 0
      ? canvas.clientWidth / canvas.clientHeight
      : canvas.width / Math.max(1, canvas.height);
    const speedPct = p.speed / MAX_SPEED;
    // fixed FOV (aspect only): speed/boost FOV swing
    // was half the nausea
    const fov = 64 + (aspect < 1 ? (1 - aspect) * 18 : 0);
    // view distance follows the fog: geometry past the
    // fog's far edge is invisible, so it is not drawn
    const viewDist = perf ? 720 : light ? 1150
      : this.detail === 3 ? 100000 : 1300;
    mat4PerspectiveInto(this.mProj, clamp(fov, 62, 78), aspect, 0.5,
      perf ? 1100 : light ? 1650 : this.detail === 3 ? 3400 : 2200);
    mat4LookAtInto(this.mView, camPos, lookPos, up);
    mat4MulInto(this.mVp, this.mProj, this.mView);
    // camera forward, for chunk/kart culling
    let fwdX = lookPos[0] - camPos[0];
    let fwdY = lookPos[1] - camPos[1];
    let fwdZ = lookPos[2] - camPos[2];
    const fwdL = Math.hypot(fwdX, fwdY, fwdZ) || 1;
    fwdX /= fwdL; fwdY /= fwdL; fwdZ /= fwdL;

    gl.viewport(0, 0, canvas.width, canvas.height);
    // every quality gets the sky gradient — one triangle
    // is cheap, and the flat pale clear on performance
    // was the "bugged background". The top mode adds
    // sun, cloud bands and stars in the same pass.
    const clearCol = rgb(theme.sky[3] as string);
    gl.clearColor(clearCol[0], clearCol[1], clearCol[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
      gl.enableVertexAttribArray(loc.skyPos);
      gl.vertexAttribPointer(loc.skyPos, 2, gl.FLOAT, false, 0, 0);
      theme.sky.forEach((col, i) => {
        gl.uniform3fv(loc.skyC[i] ?? null, rgb(col));
      });
      gl.uniform1f(loc.skyPretty, this.detail >= 2 ? 1 : this.detail === 1 ? 0.65 : 0);
      gl.uniform1f(loc.skyTime, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(loc.skyPos);
      gl.enable(gl.DEPTH_TEST);
    }

    // ----- main program setup -----
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(loc.uProj, false, this.mProj);
    gl.uniformMatrix4fv(loc.uView, false, this.mView);
    // cg-kart-color-1226: 霧の効き始めを遠くし、山が
    // 霧色一色の三角に染まらないようにする
    const fogRange: [number, number] = perf ? [240, 1400]
      : light ? [340, 2200]
      : this.detail === 3 ? [480, 3400] : [420, 2600];
    gl.uniform3fv(loc.uFogColor, rgb(theme.fog));
    gl.uniform2f(loc.uFogRange, fogRange[0], fogRange[1]);
    gl.uniform1f(loc.uAlpha, 1);
    gl.uniform3f(loc.uCamPos, camPos[0], camPos[1], camPos[2]);
    gl.uniform1f(loc.uPretty, this.detail === 3 ? 1 : this.detail === 2 ? 0.72 : this.detail === 1 ? 0.45 : 0);
    gl.uniform1f(loc.uTime, t);
    const bindGeo = (b: GlBuffer) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(loc.aNormal);
      gl.vertexAttribPointer(loc.aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(loc.aColor);
      gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(loc.aEmissive);
      gl.vertexAttribPointer(loc.aEmissive, 1, gl.FLOAT, false, stride, 36);
    };
    const drawGeo = (b: GlBuffer, model: Mat4) => {
      bindGeo(b);
      gl.uniformMatrix4fv(loc.uModel, false, model);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
    };

    // sun disc far away in a fixed direction
    if (this.detail >= 1) {
      const sunDir: V3 = vNorm([-0.55, 0.34, -0.75]);
      const sunPos: V3 = [
        camPos[0] + sunDir[0] * 900,
        camPos[1] + sunDir[1] * 900,
        camPos[2] + sunDir[2] * 900,
      ];
      if (!this.sunBuf || this.sunKey !== theme.sun) {
        this.free(this.sunBuf);
        const g = new Geo();
        g.sphere(0, 0, 0, 34, 34, 34, theme.sun, 12, 8, 0.55);
        this.sunBuf = this.upload(g);
        this.sunKey = theme.sun;
      }
      drawGeo(this.sunBuf,
        mat4ModelInto(this.mModel, sunPos, 0, 0, 0));
    }

    // static world: far buffer + near chunks only
    if (this.farBuf) drawGeo(this.farBuf, this.mIdent);
    for (const c of this.chunkBufs) {
      const dx = c.cx - camPos[0];
      const dy = c.cy - camPos[1];
      const dz = c.cz - camPos[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist > viewDist + c.r) continue;
      if (dx * fwdX + dy * fwdY + dz * fwdZ < -c.r) continue;
      drawGeo(c.buf, this.mIdent);
    }

    // clouds drift slowly
    if (this.cloudBuf) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(loc.uAlpha, this.detail === 3 ? 0.34 : this.detail === 2 ? 0.32 : 0.3);
      const drift = (t * 2.2) % 1600;
      drawGeo(this.cloudBuf,
        mat4ModelInto(this.mModel, [drift - 800, 0, 0], 0, 0, 0));
      gl.uniform1f(loc.uAlpha, 1);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // ----- racer transforms (preallocated) -----
    const racers = this.racers;
    // no constant road bounce: at low frame rates the
    // sampled sine read as the kart shaking. Only rough
    // ground judders, gentler than before.
    // no road bounce and no stall shake: sampled sines at
    // low frame rates read as the kart shaking on its own
    // (user 2026-12-23). Only the drift-start hop moves it.
    const hop = p.hopT > 0
      ? Math.sin((1 - p.hopT / 0.22) * Math.PI) * 0.55 : 0;
    const r0 = racers[0] as RacerDraw;
    r0.frame.x = pf.x; r0.frame.z = pf.z; r0.frame.y = pf.y;
    r0.frame.tx = pf.tx; r0.frame.tz = pf.tz;
    r0.frame.rx = pf.rx; r0.frame.rz = pf.rz; r0.frame.slope = pf.slope;
    r0.pos[0] = kartPos[0];
    r0.pos[1] = kartPos[1] + hop;
    r0.pos[2] = kartPos[2];
    r0.yaw = Math.atan2(pf.tx, pf.tz) - p.angle;
    r0.pitch = -Math.atan(pf.slope) +
      (p.gliding ? -0.06 - p.glidePitch * 0.2 : 0) +
      // trick backflip: a full turn over the spin timer
      (p.trickSpinT > 0 ? (0.5 - p.trickSpinT) / 0.5 * Math.PI * 2 : 0);
    r0.gliding = p.gliding;
    // rollSmooth: one low-passed lean, never a back-and-
    // forth wobble; deadband so straight driving is still
    const rollTarget = clamp(-p.steerVis * 0.04 - p.angle * 0.13, -0.2, 0.2);
    this.rollSmooth += (rollTarget - this.rollSmooth) *
      (1 - Math.exp(-dt * 7));
    if (Math.abs(rollTarget) < 0.004 && Math.abs(this.rollSmooth) < 0.004)
      this.rollSmooth = 0;
    r0.roll = this.rollSmooth;
    r0.lateral = p.x; r0.height = p.height;
    r0.dist = p.dist; r0.steer = p.steerVis; r0.visible = true;
    s.cpus.forEach((c, i) => {
      const r = racers[i + 1] as RacerDraw;
      const f = frameAtInto(s.track, c.dist, r.frame);
      r.pos[0] = f.x + f.rx * c.x * ROAD_HALF;
      r.pos[1] = f.y + c.height * 6.5 +
        (c.hopT > 0 ? Math.sin((1 - c.hopT / 0.22) * Math.PI) * 0.55 : 0);
      r.pos[2] = f.z + f.rz * c.x * ROAD_HALF;
      r.yaw = Math.atan2(f.tx, f.tz) - c.angle;
      r.pitch = -Math.atan(f.slope) +
        (c.trickSpinT > 0 ? (0.5 - c.trickSpinT) / 0.5 * Math.PI * 2 : 0);
      r.gliding = c.gliding;
      r.roll = clamp(-c.angle * 0.16, -0.2, 0.2);
      r.lateral = c.x; r.height = c.height;
      r.dist = c.dist; r.steer = Math.sign(c.angle);
      const dx = r.pos[0] - camPos[0];
      const dy = r.pos[1] - camPos[1];
      const dz = r.pos[2] - camPos[2];
      r.visible = Math.hypot(dx, dy, dz) < viewDist + 60 &&
        dx * fwdX + dy * fwdY + dz * fwdZ > -40;
    });
    // TA ghost: racers[1], drawn translucent below; it
    // has no shadow and no particles — a recording, not
    // a rival kart you can bump
    const ghostPos = s.mode === "ta" ? ghostAt(s) : null;
    const hasGhost = !!ghostPos && s.looks.length > 1;
    if (ghostPos && hasGhost) {
      const r = racers[1] as RacerDraw;
      const f = frameAtInto(s.track, ghostPos.dist, r.frame);
      r.pos[0] = f.x + f.rx * ghostPos.x * ROAD_HALF;
      r.pos[1] = f.y + ghostPos.height * 6.5;
      r.pos[2] = f.z + f.rz * ghostPos.x * ROAD_HALF;
      r.yaw = Math.atan2(f.tx, f.tz) - ghostPos.angle;
      r.pitch = -Math.atan(f.slope);
      r.gliding = ghostPos.height > 0.35;
      r.roll = clamp(-ghostPos.angle * 0.16, -0.2, 0.2);
      r.lateral = ghostPos.x; r.height = ghostPos.height;
      r.dist = ghostPos.dist; r.steer = Math.sign(ghostPos.angle);
      const dx = r.pos[0] - camPos[0];
      const dy = r.pos[1] - camPos[1];
      const dz = r.pos[2] - camPos[2];
      r.visible = Math.hypot(dx, dy, dz) < viewDist + 60 &&
        dx * fwdX + dy * fwdY + dz * fwdZ > -40;
    }
    const racerCount = hasGhost ? 2 : 1 + s.cpus.length;

    // blob shadows on the road under each visible kart,
    // written straight into the preallocated buffer
    {
      const data = this.shadowData;
      let v = 0;
      const sc = rgb("#10151f");
      // top quality gets a wide soft penumbra under the
      // core shadow; other modes draw the core only
      const layers = this.detail === 3 ? 2 : 1;
      for (let layer = 0; layer < layers; layer++)
      for (let i = 0; i < racerCount; i++) {
        if (hasGhost && i === 1) continue; // ghost casts none
        const r = racers[i] as RacerDraw;
        if (!r.visible) continue;
        const f = r.frame;
        const shrink = 1 - clamp(r.height, 0, 1.4) * 0.22;
        const grow = layer === 0 && layers === 2 ? 1.45 : 1;
        const w = 2.5 * shrink * grow, l = 3.1 * shrink * grow;
        const ox = f.x + f.rx * r.lateral * ROAD_HALF;
        const oy = f.y + 0.07;
        const oz = f.z + f.rz * r.lateral * ROAD_HALF;
        // corners (-w,-l) (w,-l) (w,l) (-w,l), two tris
        const corners = [
          -w, -l, w, -l, w, l, -w, -l, w, l, -w, l,
        ];
        for (let k = 0; k < 6; k++) {
          const lx = corners[k * 2] as number;
          const lz = corners[k * 2 + 1] as number;
          const o = v * 10;
          data[o] = ox + f.rx * lx + f.tx * lz;
          data[o + 1] = oy;
          data[o + 2] = oz + f.rz * lx + f.tz * lz;
          data[o + 3] = 0; data[o + 4] = 1; data[o + 5] = 0;
          data[o + 6] = sc[0]; data[o + 7] = sc[1]; data[o + 8] = sc[2];
          data[o + 9] = 0;
          v++;
        }
      }
      if (v > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
        gl.bufferData(gl.ARRAY_BUFFER,
          data.subarray(0, v * 10), gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        bindGeo({ buf: this.shadowBuf, count: v });
        gl.uniformMatrix4fv(loc.uModel, false, this.mIdent);
        if (layers === 2) {
          const half = v / 2;
          gl.uniform1f(loc.uAlpha, 0.16); // penumbra
          gl.drawArrays(gl.TRIANGLES, 0, half);
          gl.uniform1f(loc.uAlpha, 0.4); // core
          gl.drawArrays(gl.TRIANGLES, half, v - half);
        } else {
          gl.uniform1f(loc.uAlpha, 0.34);
          gl.drawArrays(gl.TRIANGLES, 0, v);
        }
        gl.uniform1f(loc.uAlpha, 1);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    // karts + wheels + kites (far CPUs culled whole);
    // the TA ghost is translucent and writes no depth,
    // so driving through it never hides the road
    for (let i = 0; i < racerCount; i++) {
      const r = racers[i] as RacerDraw;
      if (!r.visible) continue;
      const kart = this.karts[i];
      if (!kart) continue;
      const isGhost = hasGhost && i === 1;
      if (isGhost) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.uniform1f(loc.uAlpha, 0.42);
      }
      mat4ModelInto(this.mModel, r.pos, r.yaw, r.pitch, r.roll);
      drawGeo(kart.body, this.mModel);
      if (kart.wheel) {
        const spin = (r.dist / SEG_LEN) * 5 / kart.wheelR;
        kart.wheelPos.forEach((wp, wi) => {
          const steerYaw = wi < 2 ? -r.steer * 0.32 : 0;
          mat4ModelInto(this.mTmp, wp, steerYaw, 0, 0);
          mat4ModelInto(this.mTmp2, [0, 0, 0], 0, spin, 0);
          mat4MulInto(this.mTmp, this.mTmp, this.mTmp2);
          mat4MulInto(this.mTmp, this.mModel, this.mTmp);
          drawGeo(kart.wheel as GlBuffer, this.mTmp);
        });
      }
      if (r.gliding && r.height > 0.04) {
        const sway = Math.sin(t * 2.6 + i * 1.7) * 0.07;
        mat4ModelInto(this.mTmp, [0, (r.height - 1) * 1.2, 0], 0, 0, sway,
          clamp(r.height, 0.25, 1.15));
        mat4MulInto(this.mTmp, this.mModel, this.mTmp);
        drawGeo(kart.kite, this.mTmp);
      }
      if (isGhost) {
        gl.uniform1f(loc.uAlpha, 1);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    // ----- coins -----
    // Spinning gold discs on the course (and the ones
    // knocked loose), drawn in every quality mode: they
    // are gameplay, not decoration. Only coins near the
    // player along the course are drawn.
    {
      if (!this.coinBuf) {
        const g = new Geo();
        g.cylinder(0, 0, 0, 1.12, 0.3, "#c9a227", 14, "z", 0.3);
        g.cylinder(0, 0, 0, 0.84, 0.36, "#ffd54f", 14, "z", 0.45);
        g.cone(0, 0, 0.22, 0.42, 0.3, "#fff8e1", 5, 0.5);
        this.coinBuf = this.upload(g);
      }
      const len = s.track.len;
      const lapDist = ((p.dist % len) + len) % len;
      const drawCoin = (
        dist: number, x: number, air: boolean, seed: number,
      ) => {
        const f = frameAtInto(s.track, dist, this.coinFrame);
        const bob = Math.sin(t * 3 + seed * 1.7) * 0.22;
        const pos: V3 = [
          f.x + f.rx * x * ROAD_HALF,
          f.y + (air ? 7.4 : 1.45) + bob,
          f.z + f.rz * x * ROAD_HALF,
        ];
        const yaw = Math.atan2(f.tx, f.tz) + t * 3.4 + seed;
        mat4ModelInto(this.mModel, pos, yaw, 0, 0);
        drawGeo(this.coinBuf as GlBuffer, this.mModel);
      };
      for (let i = 0; i < s.track.coins.length; i++) {
        if (s.time - (s.coinTakenAt[i] as number) < COIN_RESPAWN) continue;
        const coin = s.track.coins[i] as TrackData["coins"][number];
        let ahead = coin.seg * SEG_LEN - lapDist;
        if (ahead > len / 2) ahead -= len;
        if (ahead < -len / 2) ahead += len;
        if (ahead < -1600 || ahead > 26000) continue;
        drawCoin(coin.seg * SEG_LEN, coin.x, coin.air, i * 0.9);
      }
      for (const d of s.droppedCoins) {
        const ahead = d.dist - p.dist;
        if (ahead < -1600 || ahead > 26000) continue;
        if (s.time > d.expires) continue;
        drawCoin(d.dist, d.x, d.air, d.dist * 0.01);
      }
    }

    // ----- particles -----
    const cap = this.particleCap();
    if (cap > 0 && dt > 0) {
      const spawnScale = light ? 0.5 : this.detail === 3 ? 1 : 0.9;
      const rear = (r: RacerDraw, side: number): V3 => {
        const f = r.frame;
        const lat = r.lateral * ROAD_HALF + side * 1.7;
        return [
          f.x + f.rx * lat - f.tx * 2.6,
          r.pos[1] + 0.35,
          f.z + f.rz * lat - f.tz * 2.6,
        ];
      };
      const player = racers[0] as RacerDraw;
      if (p.drifting && s.phase === "racing") {
        const tier = chargeTier(p.charge);
        const spark = driftSparkStyle(tier);
        for (const side of [-1, 1]) {
          if (Math.random() < 0.9 * spawnScale)
            this.spawn(rear(player, side),
              [(Math.random() - 0.5) * 3 - pf.tx * 4, 1.6 + Math.random() * 2,
               (Math.random() - 0.5) * 3 - pf.tz * 4],
              "#eceff1", 1.5 + Math.random(), 0.55, 3.2, 0.4);
          if (tier > 0)
            for (let i = 0; i < spark.count; i++)
              // 発生は秒単位の計画どおり。後輪から横と
              // 後ろだけへ飛ばし、前方視界を塞がない
              if (Math.random() <
                  Math.min(1, DRIFT_SPARK_SPAWN_P * dt * 60))
                this.spawn(rear(player, side),
                  driftSparkVelocity(pf.tx, pf.tz, pf.rx, pf.rz,
                    side, tier,
                    Math.random(), Math.random(), Math.random()),
                  spark.color, spark.size, spark.life, 0.25, 0.9, true);
        }
      }
      if (p.boostT > 0) {
        const cols = ["", "#42a5f5", "#ffa726", "#ba68c8"];
        for (const side of [-1, 1]) {
          if (Math.random() < 0.95 * spawnScale)
            this.spawn(rear(player, side * 0.55),
              [-pf.tx * (16 + Math.random() * 8), 0.4,
               -pf.tz * (16 + Math.random() * 8)],
              cols[p.boostTier] || "#ffa726",
              1.05 + p.boostTier * 0.45, 0.34, -1.6, 0.95);
          if (Math.random() < 0.7 * spawnScale)
            this.spawn(rear(player, side * 0.55),
              [-pf.tx * (11 + Math.random() * 5), 0.3,
               -pf.tz * (11 + Math.random() * 5)],
              "#fff8e1", 0.7, 0.2, -1.2, 0.9);
        }
      }
      // hidden surge: white-gold wind streaks streaming
      // past the kart so the extra acceleration is felt
      // in the picture, never named on screen. Top modes
      // also get faint speed streaks at full pace.
      if (p.sjSurgeT > 0 && this.detail >= 1) {
        for (const side of [-1, 1])
          if (Math.random() < 0.95 * spawnScale)
            this.spawn(
              [kartPos[0] + pf.rx * side * (2.6 + Math.random() * 2.2),
               kartPos[1] + 0.8 + Math.random() * 1.8,
               kartPos[2] + pf.rz * side * (2.6 + Math.random() * 2.2)],
              [-pf.tx * (26 + Math.random() * 12), 0.2,
               -pf.tz * (26 + Math.random() * 12)],
              Math.random() < 0.5 ? "#ffffff" : "#ffe082",
              0.5, 0.3, -0.4, 0.85);
      } else if (this.detail >= 2 && speedPct > 1.08 &&
          s.phase === "racing" && Math.random() < 0.55) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.spawn(
          [kartPos[0] + pf.rx * side * (4.5 + Math.random() * 4),
           kartPos[1] + 1 + Math.random() * 3,
           kartPos[2] + pf.rz * side * (4.5 + Math.random() * 4)],
          [-pf.tx * (30 + Math.random() * 14), 0,
           -pf.tz * (30 + Math.random() * 14)],
          "#e3f2fd", 0.42, 0.26, -0.3, 0.5);
      }
      // revving on the grid: exhaust flame whose colour
      // is the verdict — red too early, green in the
      // zone, gold grabbed late; a stall coughs smoke
      if (s.phase === "countdown" && p.revving)
        for (const side of [-1, 1])
          if (Math.random() < 0.9 * spawnScale)
            this.spawn(rear(player, side * 0.55),
              [-pf.tx * (9 + Math.random() * 7), 0.6,
               -pf.tz * (9 + Math.random() * 7)],
              p.revAt > 1.02 ? "#ef5350"
                : p.revAt > 0.5 ? "#a5d6a7" : "#ffd54f",
              1.0, 0.28, -1.2, 0.9);
      if (p.stallT > 0 && Math.random() < 0.95 * spawnScale)
        this.spawn(rear(player, Math.random() < 0.5 ? -0.55 : 0.55),
          [(Math.random() - 0.5) * 3 - pf.tx * 3, 2.6,
           (Math.random() - 0.5) * 3 - pf.tz * 3],
          "#546e7a", 1.7, 0.8, 2.6, 0.55);
      // dirt / grass spray in the surface's own colour
      if (p.offroad && p.speed > 700 && Math.random() < 0.85 * spawnScale)
        this.spawn(rear(player, Math.random() < 0.5 ? -1 : 1),
          [(Math.random() - 0.5) * 4, 2.4, (Math.random() - 0.5) * 4],
          p.surface === 1 ? (s.trackId === "ice" ? "#dbe9f2" : s.trackId === "summit" ? "#6d5a48" : "#a1887f") : "#a5d6a7", 1.3, 0.5, 2.4, 0.45);
      if (s.phase === "finished" && Math.random() < 0.7 * spawnScale) {
        const cols = ["#ffd54f", "#f48fb1", "#81d4fa", "#a5d6a7", "#ba68c8"];
        this.spawn(
          [kartPos[0] + (Math.random() - 0.5) * 26, kartPos[1] + 13,
           kartPos[2] + (Math.random() - 0.5) * 26],
          [(Math.random() - 0.5) * 3, -3.4, (Math.random() - 0.5) * 3],
          cols[Math.floor(Math.random() * cols.length)] as string,
          0.65, 2.2, 0, 0.95);
      }
      // landing dust after a jump
      if (p.landT > 0.3 && Math.random() < 0.9 * spawnScale)
        this.spawn(rear(player, Math.random() < 0.5 ? -1 : 1),
          [(Math.random() - 0.5) * 6, 1.8, (Math.random() - 0.5) * 6],
          "#d7ccc8", 1.5, 0.55, 3.4, 0.45);
      // coin sparkle around the player on a pickup or loss
      if (p.coinFlashT > 0 && Math.random() < 0.85 * spawnScale)
        this.spawn(
          [kartPos[0] + (Math.random() - 0.5) * 4,
           kartPos[1] + 1.6 + Math.random() * 1.6,
           kartPos[2] + (Math.random() - 0.5) * 4],
          [(Math.random() - 0.5) * 2, 2.6, (Math.random() - 0.5) * 2],
          p.coinDelta >= 0 ? "#ffd54f" : "#ef5350",
          0.55, 0.5, 0.2, 0.95);
      // CPU drift smoke + tier sparks + boost flame,
      // only near the camera — so a rival's charge and
      // boost read like the player's own. In
      // パフォーマンス only the sparks pass spawn().
      s.cpus.forEach((c, ci) => {
        if (!c.drifting && c.boostT <= 0) return;
        const r = racers[ci + 1] as RacerDraw;
        if (!r.visible) return;
        const d = Math.hypot(r.pos[0] - camPos[0], r.pos[2] - camPos[2]);
        if (d > 150) return;
        if (c.drifting && Math.random() < 0.5) {
          const tier = chargeTier(c.charge);
          const spark = driftSparkStyle(tier);
          const side = Math.random() < 0.5 ? -1 : 1;
          this.spawn(rear(r, side),
            tier > 0
              ? driftSparkVelocity(r.frame.tx, r.frame.tz,
                  r.frame.rx, r.frame.rz, side, tier,
                  Math.random(), Math.random(), Math.random())
              : [0, 1.5, 0],
            tier > 0 && Math.random() < 0.75
              ? spark.color : "#eceff1",
            tier > 0 ? spark.size * 0.8 : 1.4,
            tier > 0 ? spark.life : 0.45,
            tier > 0 ? 0.25 : 3, tier > 0 ? 0.9 : 0.5, tier > 0);
        }
        if (c.boostT > 0 && Math.random() < 0.8) {
          const cols = ["", "#42a5f5", "#ffa726", "#ba68c8"];
          const f = r.frame;
          this.spawn(rear(r, Math.random() < 0.5 ? -0.55 : 0.55),
            [-f.tx * 15, 0.4, -f.tz * 15],
            cols[c.boostTier] || "#ffa726", 1.05, 0.3, -1.4, 0.85);
        }
      });
    }
    // update + draw particles (preallocated upload)
    if (cap > 0) {
      const stride = 8;
      const buf = this.pData;
      let alive = 0;
      for (let i = 0; i < cap; i++) {
        if ((this.pMaxLife[i] as number) <= 0) continue;
        this.pLife[i] = (this.pLife[i] as number) + dt;
        if ((this.pLife[i] as number) >= (this.pMaxLife[i] as number)) {
          this.pMaxLife[i] = 0;
          continue;
        }
        const o = i * 3;
        this.pPos[o] = (this.pPos[o] as number) + (this.pVel[o] as number) * dt;
        this.pPos[o + 1] = (this.pPos[o + 1] as number) + (this.pVel[o + 1] as number) * dt;
        this.pPos[o + 2] = (this.pPos[o + 2] as number) + (this.pVel[o + 2] as number) * dt;
        const frac = (this.pLife[i] as number) / (this.pMaxLife[i] as number);
        const bo = alive * stride;
        buf[bo] = this.pPos[o] as number;
        buf[bo + 1] = this.pPos[o + 1] as number;
        buf[bo + 2] = this.pPos[o + 2] as number;
        buf[bo + 3] = this.pCol[o] as number;
        buf[bo + 4] = this.pCol[o + 1] as number;
        buf[bo + 5] = this.pCol[o + 2] as number;
        buf[bo + 6] = Math.max(0.15,
          (this.pSize[i] as number) + (this.pGrow[i] as number) * frac);
        // カメラへ近づいた粒は薄れて消える。後ろへ流れた
        // 火花がカメラの目の前で巨大な円盤になり、前方が
        // 見えなくなるのを防ぐ
        const cdx = (buf[bo] as number) - camPos[0];
        const cdy = (buf[bo + 1] as number) - camPos[1];
        const cdz = (buf[bo + 2] as number) - camPos[2];
        const camDist = Math.sqrt(cdx * cdx + cdy * cdy + cdz * cdz);
        const nearFade = Math.min(1, Math.max(0,
          (camDist - 2.5) / (DRIFT_SPARK_NEAR_FADE - 2.5)));
        buf[bo + 7] = (this.pAlpha[i] as number) * (1 - frac) * nearFade;
        alive++;
      }
      if (alive > 0) {
        gl.useProgram(this.ptProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ptBuf);
        gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, alive * stride),
          gl.DYNAMIC_DRAW);
        const strideB = stride * 4;
        gl.enableVertexAttribArray(loc.ptPos);
        gl.vertexAttribPointer(loc.ptPos, 3, gl.FLOAT, false, strideB, 0);
        gl.enableVertexAttribArray(loc.ptColor);
        gl.vertexAttribPointer(loc.ptColor, 3, gl.FLOAT, false, strideB, 12);
        gl.enableVertexAttribArray(loc.ptSize);
        gl.vertexAttribPointer(loc.ptSize, 1, gl.FLOAT, false, strideB, 24);
        gl.enableVertexAttribArray(loc.ptAlpha);
        gl.vertexAttribPointer(loc.ptAlpha, 1, gl.FLOAT, false, strideB, 28);
        gl.uniformMatrix4fv(loc.ptVP, false, this.mVp);
        const shortSide = Math.min(canvas.width, canvas.height);
        gl.uniform1f(loc.ptScale, shortSide * 0.38);
        gl.uniform1f(loc.ptMax,
          Math.max(1, shortSide * DRIFT_SPARK_MAX_DIAM_FRAC));
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.drawArrays(gl.POINTS, 0, alive);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }
  }

  dispose() {
    const gl = this.gl;
    this.free(this.farBuf);
    for (const c of this.chunkBufs) this.free(c.buf);
    this.free(this.coinBuf);
    this.free(this.cloudBuf);
    this.free(this.sunBuf);
    for (const k of this.karts) {
      this.free(k.body); this.free(k.wheel); this.free(k.kite);
    }
    gl.deleteBuffer(this.skyBuf);
    gl.deleteBuffer(this.shadowBuf);
    gl.deleteBuffer(this.ptBuf);
    // コンテキスト自体を返す。返さないとガレージとレースを
    // 開くたびに溜まり、上限で3Dが作れなくなって2D予備
    // （真っ白背景・巨大キャラ）に落ちる（2026-12-29判定）
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export function createRace3D(
  canvas: HTMLCanvasElement, quality: RaceQuality,
  keepMaxDetail = false,
): Race3D | null {
  try {
    return new Race3D(canvas, quality, keepMaxDetail);
  } catch {
    return null;
  }
}

// ---------- garage 3D preview ----------
// The selected character + kart + tires + kite as one
// real 3D model the player can drag to rotate. It
// reuses the race geometry builders at the current
// quality detail, renders into a small canvas at a
// capped rate from race-ui, and only while the garage
// is open — the race itself never pays for it.
export class KartPreview {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private loc: {
    aPos: number; aNormal: number; aColor: number; aEmissive: number;
    uProj: WebGLUniformLocation | null;
    uView: WebGLUniformLocation | null;
    uModel: WebGLUniformLocation | null;
    uFogColor: WebGLUniformLocation | null;
    uFogRange: WebGLUniformLocation | null;
    uAlpha: WebGLUniformLocation | null;
    uCamPos: WebGLUniformLocation | null;
    uPretty: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
  };
  private body: GlBuffer | null = null;
  private wheel: GlBuffer | null = null;
  private kite: GlBuffer | null = null;
  private ground: GlBuffer | null = null;
  private wheelPos: [number, number, number][] = [];
  private lookKey = "";
  private detail = 2; // quality detail of the current look
  private mProj = new Float32Array(16);
  private mView = new Float32Array(16);
  private mModel = new Float32Array(16);
  private mTmp = new Float32Array(16);

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", {
      antialias: true, alpha: false, depth: true, stencil: false,
      preserveDrawingBuffer: false, powerPreference: "low-power",
    }) as WebGLRenderingContext | null;
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type) as WebGLShader;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    this.prog = gl.createProgram() as WebGLProgram;
    gl.attachShader(this.prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(this.prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(this.prog);
    const A = (n: string) => gl.getAttribLocation(this.prog, n);
    const U = (n: string) => gl.getUniformLocation(this.prog, n);
    this.loc = {
      aPos: A("aPos"), aNormal: A("aNormal"),
      aColor: A("aColor"), aEmissive: A("aEmissive"),
      uProj: U("uProj"), uView: U("uView"), uModel: U("uModel"),
      uFogColor: U("uFogColor"), uFogRange: U("uFogRange"),
      uAlpha: U("uAlpha"), uCamPos: U("uCamPos"),
      uPretty: U("uPretty"), uTime: U("uTime"),
    };
    // display plinth: a dark disc with a gold rim
    const g = new Geo();
    const seg = 28;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      g.tri([0, 0, 0],
        [Math.cos(a1) * 5.6, 0, Math.sin(a1) * 5.6],
        [Math.cos(a0) * 5.6, 0, Math.sin(a0) * 5.6], "#232c4d");
      g.quad(
        [Math.cos(a0) * 5.6, 0, Math.sin(a0) * 5.6],
        [Math.cos(a1) * 5.6, 0, Math.sin(a1) * 5.6],
        [Math.cos(a1) * 6.1, -0.35, Math.sin(a1) * 6.1],
        [Math.cos(a0) * 6.1, -0.35, Math.sin(a0) * 6.1], "#c9a227");
    }
    this.ground = this.upload(g);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  private upload(geo: Geo): GlBuffer {
    const gl = this.gl;
    const buf = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.data), gl.STATIC_DRAW);
    return { buf, count: geo.vertexCount };
  }
  private free(b: GlBuffer | null) {
    if (b) this.gl.deleteBuffer(b.buf);
  }

  setLook(look: RacerLook, quality: RaceQuality) {
    const detail = detailFor(quality);
    this.detail = detail;
    const key = [look.id, look.kart, look.kartStyle, look.tireStripe,
      look.tireHub, look.tireWidth, look.tireTread, look.kiteColor,
      look.kiteColor2, detail].join("|");
    if (key === this.lookKey) return;
    this.lookKey = key;
    this.free(this.body); this.free(this.wheel); this.free(this.kite);
    const built = buildKart(look, detail, false);
    this.body = this.upload(built.body);
    this.wheel = built.wheel ? this.upload(built.wheel) : null;
    this.kite = this.upload(built.kite);
    this.wheelPos = built.wheelPos;
  }

  render(yaw: number, pitch: number) {
    const gl = this.gl;
    const loc = this.loc;
    const canvas = gl.canvas as HTMLCanvasElement;
    const aspect = canvas.width / Math.max(1, canvas.height);
    mat4PerspectiveInto(this.mProj, 40, aspect, 0.5, 80);
    const dist = 13.5;
    const eye: V3 = [
      Math.sin(yaw) * Math.cos(pitch) * dist,
      3.4 + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    ];
    mat4LookAtInto(this.mView, eye, [0, 2.1, 0], [0, 1, 0]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.08, 0.1, 0.22, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(loc.uProj, false, this.mProj);
    gl.uniformMatrix4fv(loc.uView, false, this.mView);
    gl.uniform3fv(loc.uFogColor, [0.08, 0.1, 0.22]);
    gl.uniform2f(loc.uFogRange, 60, 90); // effectively no fog
    gl.uniform1f(loc.uAlpha, 1);
    gl.uniform3f(loc.uCamPos, eye[0], eye[1], eye[2]);
    // the showroom follows the same quality ladder as the
    // race: the MAX grade (uPretty 1) never leaks into the
    // light modes, even on this small canvas
    gl.uniform1f(loc.uPretty,
      this.detail === 3 ? 1 : this.detail === 2 ? 0.72
      : this.detail === 1 ? 0.45 : 0);
    gl.uniform1f(loc.uTime, performance.now() / 1000);
    const draw = (b: GlBuffer | null, model: Mat4) => {
      if (!b) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(loc.aNormal);
      gl.vertexAttribPointer(loc.aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(loc.aColor);
      gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(loc.aEmissive);
      gl.vertexAttribPointer(loc.aEmissive, 1, gl.FLOAT, false, stride, 36);
      gl.uniformMatrix4fv(loc.uModel, false, model);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
    };
    mat4IdentityInto(this.mModel);
    draw(this.ground, this.mModel);
    // kart faces +z; the opening yaw shows its front-left
    mat4ModelInto(this.mModel, [0, 0.05, 0], 0.5, 0, 0);
    draw(this.body, this.mModel);
    if (this.wheel)
      for (const wp of this.wheelPos) {
        mat4ModelInto(this.mTmp, wp, 0, 0, 0);
        mat4MulInto(this.mTmp, this.mModel, this.mTmp);
        draw(this.wheel, this.mTmp);
      }
    // kite deployed above, so the wing choice shows too
    mat4ModelInto(this.mTmp, [0, 0.4, 0], 0, 0, 0, 0.92);
    mat4MulInto(this.mTmp, this.mModel, this.mTmp);
    draw(this.kite, this.mTmp);
  }

  dispose() {
    this.free(this.body); this.free(this.wheel);
    this.free(this.kite); this.free(this.ground);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export function createKartPreview(
  canvas: HTMLCanvasElement,
): KartPreview | null {
  try {
    return new KartPreview(canvas);
  } catch {
    return null;
  }
}
