// 星屑グランプリ 3D renderer: a small hand-rolled WebGL
// pipeline (no library) built for weak devices. The whole
// circuit — road, rails, scenery, mountains — is merged
// into ONE vertex-coloured buffer drawn in a single call;
// each kart is a merged body plus four wheels; particles
// are one Points draw. A frame is ~50 draw calls and no
// per-frame allocation, where the old 2D painter redrew
// hundreds of paths every frame. Quality modes trade
// decoration and resolution for frame rate: performance
// keeps only road, rails and karts at low resolution,
// pretty keeps everything at full resolution.
import {
  MAX_SPEED, ROAD_HALF, SEG_LEN, chargeTier, frameAt,
  type RaceQuality, type RaceState, type RacerLook,
  type TrackData, type TrackFrame,
} from "./race";

// ---------- tiny math ----------
type Mat4 = Float32Array;
const mat4Identity = (): Mat4 => {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};
function mat4Mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++)
        sum += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      o[c * 4 + r] = sum;
    }
  return o;
}
function mat4Perspective(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
  const m = new Float32Array(16);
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
function mat4LookAt(eye: V3, center: V3, up: V3): Mat4 {
  const z = vNorm(vSub(eye, center)); // backward
  const x = vNorm(vCross(up, z)); // right
  const y = vCross(z, x);
  const m = mat4Identity();
  m[0] = x[0]; m[4] = x[1]; m[8] = x[2];
  m[1] = y[0]; m[5] = y[1]; m[9] = y[2];
  m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
  m[12] = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
  m[13] = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
  m[14] = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);
  return m;
}
// model matrix: translate * rotY(yaw) * rotX(pitch) * rotZ(roll) * scale
function mat4Model(
  pos: V3, yaw: number, pitch: number, roll: number, scale = 1,
): Mat4 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const cz = Math.cos(roll), sz = Math.sin(roll);
  const m = new Float32Array(16);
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
    hex: string, seg = 8, axis: "x" | "y" | "z" = "y", emissive = 0,
    rTop?: number) {
    const rt = rTop ?? r;
    const ring = (t: number, rad: number, along: number): V3 => {
      const a = (t / seg) * Math.PI * 2;
      const u = Math.cos(a) * rad, v = Math.sin(a) * rad;
      if (axis === "y") return [cx + u, cy + along, cz + v];
      if (axis === "x") return [cx + along, cy + u, cz + v];
      return [cx + u, cy + v, cz + along];
    };
    for (let i = 0; i < seg; i++) {
      const a0 = ring(i, r, -h / 2), a1 = ring(i + 1, r, -h / 2);
      const b0 = ring(i, rt, h / 2), b1 = ring(i + 1, rt, h / 2);
      if (axis === "x") this.quad(a1, a0, b0, b1, hex, emissive);
      else this.quad(a0, a1, b1, b0, hex, emissive);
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
    hex: string, seg = 9, rings = 6, emissive = 0) {
    const ptAt = (i: number, j: number): V3 => {
      const phi = (j / rings) * Math.PI;
      const th = (i / seg) * Math.PI * 2;
      return [
        cx + Math.sin(phi) * Math.cos(th) * rx,
        cy + Math.cos(phi) * ry,
        cz + Math.sin(phi) * Math.sin(th) * rz,
      ];
    };
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = ptAt(i, j), b = ptAt(i + 1, j);
        const c = ptAt(i + 1, j + 1), d = ptAt(i, j + 1);
        this.quad(b, a, d, c, hex, emissive);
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
    colorAt: (seg: number) => string | null, emissive = 0, step = 1) {
    const N = track.path.length;
    for (let i = 0; i < N; i += step) {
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

// ---------- scenery ----------
function buildScenery(g: Geo, kind: string, seed: number,
  theme: TrackData["theme"], detail: number) {
  const r = hash(seed);
  const s = 0.85 + r * 0.5;
  switch (kind) {
    case "pine": {
      g.cylinder(0, 1.6 * s, 0, 0.32 * s, 3.2 * s, "#5d4037", 6);
      g.cone(0, 5.2 * s, 0, 2.5 * s, 5.4 * s, shadeHex(theme.mountainNear, 0.25), 8);
      g.cone(0, 8 * s, 0, 1.8 * s, 4.4 * s, shadeHex(theme.mountainNear, 0.4), 8);
      g.cone(0, 10.4 * s, 0, 1.1 * s, 3.2 * s, shadeHex(theme.mountainNear, 0.55), 8);
      break;
    }
    case "lamp": {
      g.cylinder(0, 3.4, 0, 0.16, 6.8, "#37474f", 6);
      g.sphere(0, 7.1, 0, 0.55, 0.55, 0.55, "#ffe082", 8, 5, 0.9);
      g.cone(0, 7.75, 0, 0.85, 0.6, "#263238", 8);
      break;
    }
    case "banner": {
      g.cylinder(0, 4.2, 0, 0.15, 8.4, "#4e342e", 6);
      const cols = ["#e53935", "#1e88e5", "#fdd835", "#8e24aa", "#00acc1"];
      const col = cols[Math.floor(hash(seed * 3) * cols.length)] as string;
      g.box(1.15, 7.2, 0, 2.3, 1.7, 0.12, col);
      g.box(1.15, 7.2, 0.09, 1.5, 1.0, 0.06, "#ffffff");
      break;
    }
    case "crystal": {
      const cols = ["#4fc3f7", "#ba68c8", "#ffd54f", "#81c784"];
      const col = cols[Math.floor(hash(seed * 7) * cols.length)] as string;
      g.cone(0, 2.6 * s, 0, 1.1 * s, 5.6 * s, col, 6, 0.45);
      g.cone(1.2 * s, 1.5 * s, 0.4, 0.7 * s, 3.2 * s, shadeHex(col, 0.25), 6, 0.45);
      g.cone(-1.1 * s, 1.1 * s, -0.3, 0.55 * s, 2.4 * s, shadeHex(col, -0.15), 6, 0.45);
      break;
    }
    case "pillar": {
      g.box(0, 0.5, 0, 2.4, 1, 2.4, shadeHex(theme.building, -0.1));
      g.cylinder(0, 5.4, 0, 0.85, 8.8, shadeHex(theme.building, 0.22), 8);
      g.box(0, 10.2, 0, 2.5, 0.9, 2.5, shadeHex(theme.building, 0.05));
      g.sphere(0, 11.4, 0, 0.7, 0.7, 0.7, "#ffd54f", 8, 5, 0.5);
      break;
    }
    case "house": {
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
      // grandstand: stepped benches under a roof
      for (let i = 0; i < 4; i++)
        g.box(0, 0.8 + i * 1.05, -i * 1.5, 11, 1.6, 1.7,
          shadeHex(theme.building, 0.08 * i));
      const crowd = ["#ef5350", "#42a5f5", "#ffee58", "#ab47bc", "#66bb6a", "#ffa726"];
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
      g.cylinder(0, 7 * s, 0, 2.3 * s, 14 * s, shadeHex(theme.building, 0.1), 9);
      g.cone(0, 16.4 * s, 0, 3.1 * s, 5.2 * s, theme.roof, 9);
      g.sphere(0, 19.4 * s, 0, 0.55, 0.55, 0.55, "#ffd54f", 8, 5, 0.6);
      if (detail >= 2)
        for (let i = 0; i < 3; i++)
          g.box(0, (4 + i * 3.6) * s, 2.32 * s, 0.9, 1.4, 0.12, "#ffe082", 0, 0.85);
      break;
    }
    case "rock": {
      g.sphere(0, 0.8 * s, 0, 2.2 * s, 1.5 * s, 1.8 * s, "#78909c", 7, 5);
      g.sphere(1.6 * s, 0.5 * s, 0.6, 1.2 * s, 0.9 * s, 1.1 * s, "#90a4ae", 7, 5);
      break;
    }
    case "ice": {
      g.cone(0, 3 * s, 0, 1.7 * s, 6.4 * s, "#b3e5fc", 6, 0.25);
      g.cone(1.5 * s, 1.8 * s, 0.5, 1.0 * s, 3.8 * s, "#e1f5fe", 6, 0.25);
      break;
    }
    default: { // tree
      g.cylinder(0, 1.7 * s, 0, 0.36 * s, 3.4 * s, "#5d4037", 6);
      const leaf = shadeHex(theme.ground[0], 0.12 + r * 0.2);
      g.sphere(0, 5.6 * s, 0, 2.7 * s, 2.5 * s, 2.7 * s, leaf, 7, 5);
      g.sphere(1.5 * s, 4.4 * s, 0.7, 1.7 * s, 1.5 * s, 1.7 * s,
        shadeHex(leaf, 0.14), 7, 5);
      g.sphere(-1.4 * s, 4.7 * s, -0.5, 1.5 * s, 1.4 * s, 1.5 * s,
        shadeHex(leaf, -0.1), 7, 5);
    }
  }
}

// ---------- static world ----------
export function buildWorld(track: TrackData, detail: number): Geo {
  const g = new Geo();
  const theme = track.theme;
  const N = track.path.length;
  const perf = detail === 0;
  const xs = track.path.map((p) => p.x), zs = track.path.map((p) => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const minY = Math.min(...track.path.map((p) => p.y));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ);

  // far ground plane
  const gs = span * 1.9 + 700;
  g.xf = null;
  g.quad(
    [cx - gs / 2, minY - 2.2, cz - gs / 2],
    [cx - gs / 2, minY - 2.2, cz + gs / 2],
    [cx + gs / 2, minY - 2.2, cz + gs / 2],
    [cx + gs / 2, minY - 2.2, cz - gs / 2],
    perf ? "#e8f5e9" : shadeHex(theme.ground[1], -0.16),
  );

  const inGlide = (i: number) => i >= track.glideFrom && i < track.glideTo;
  const alt = (i: number) => Math.floor(i / 3) % 2 === 0;

  // grass verge / water under the glide bridge
  g.ribbon(track, -(ROAD_HALF + 17), ROAD_HALF + 17, -0.14, (i) =>
    perf ? "#e8f5e9"
    : inGlide(i) ? null
    : alt(i) ? theme.ground[0] : theme.ground[1], 0, 2);
  if (!perf)
    g.ribbon(track, -(ROAD_HALF + 46), ROAD_HALF + 46, -7.5, (i) =>
      inGlide(i) ? theme.water : null, 0.12, 2);

  // road bands: rumble, gold edge, asphalt, lane dashes
  const rumble = (i: number) =>
    perf ? "#b0bec5"
    : inGlide(i) ? "#42a5f5"
    : alt(i) ? "#e53935" : "#f5f5f5";
  g.ribbon(track, -ROAD_HALF - 1.7, -ROAD_HALF, 0.01, rumble);
  g.ribbon(track, ROAD_HALF, ROAD_HALF + 1.7, 0.01, rumble);
  if (!perf) {
    const edge = (i: number) => (inGlide(i) ? "#81d4fa" : "#c9a227");
    g.ribbon(track, -ROAD_HALF, -ROAD_HALF + 0.55, 0.03, edge);
    g.ribbon(track, ROAD_HALF - 0.55, ROAD_HALF, 0.03, edge);
  }
  g.ribbon(track, -ROAD_HALF, ROAD_HALF, 0.02, (i) =>
    perf ? (alt(i) ? "#90a4ae" : "#78909c")
    : inGlide(i) ? (alt(i) ? "#7a5c42" : "#6d5138")
    : alt(i) ? theme.road[0] : theme.road[1]);
  const dash = (i: number) =>
    alt(i) ? (perf ? "#ffffff" : "#fff8e1") : null;
  g.ribbon(track, -3.55, -3.1, 0.05, dash);
  g.ribbon(track, 3.1, 3.55, 0.05, dash);

  // start line checker (segment 2, like the 2D painter)
  {
    const f = frameAt(track, 2 * SEG_LEN);
    g.xf = xfAt(f, 0, 0.06);
    const cols = 8, cw = (ROAD_HALF * 2) / cols;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < 2; j++)
        g.box(-ROAD_HALF + cw * (i + 0.5), 0, (j - 0.5) * 1.6,
          cw, 0.08, 1.6, (i + j) % 2 ? "#263238" : "#ffffff");
  }

  // guardrails: posts + a continuous rail band each side
  for (const side of [-1, 1]) {
    const lat = side * (ROAD_HALF + 2.4);
    for (let i = 0; i < N; i += 2) {
      const a = track.path[i] as TrackData["path"][number];
      const b = track.path[(i + 2) % N] as TrackData["path"][number];
      const arx = -a.tz, arz = a.tx, brx = -b.tz, brz = b.tx;
      g.xf = null;
      const col = perf ? "#90a4ae"
        : Math.floor(i / 6) % 2 === 0 ? "#eceff1" : "#e53935";
      const p = (pt: typeof a, rx: number, rz: number, y: number): V3 =>
        [pt.x + rx * lat, pt.y + y, pt.z + rz * lat];
      // double-sided band (winding flips with side)
      g.quad(p(a, arx, arz, 0.62), p(b, brx, brz, 0.62),
        p(b, brx, brz, 1.12), p(a, arx, arz, 1.12), col);
      g.quad(p(b, brx, brz, 0.62), p(a, arx, arz, 0.62),
        p(a, arx, arz, 1.12), p(b, brx, brz, 1.12), col);
      if (i % 4 === 0 && !(perf && i % 8 !== 0)) {
        const f = frameAt(track, i * SEG_LEN);
        g.xf = xfAt(f, lat);
        g.box(0, 0.55, 0, 0.28, 1.1, 0.28, "#455a64");
      }
    }
  }

  // bridge pillars under the glide deck
  if (!perf)
    for (let i = track.glideFrom; i < track.glideTo; i += 7) {
      const f = frameAt(track, i * SEG_LEN);
      g.xf = xfAt(f, 0);
      g.box(-ROAD_HALF + 1.5, -3.8, 0, 1.6, 7.6, 1.6, "#546e7a");
      g.box(ROAD_HALF - 1.5, -3.8, 0, 1.6, 7.6, 1.6, "#546e7a");
    }

  // scenery from the segment sprites
  if (!perf) {
    for (const seg of track.segs) {
      if (!seg.sprite) continue;
      if (detail === 1 && seg.index % 3 !== 0) continue;
      if (detail === 2 && seg.index % 3 === 2) continue;
      const f = frameAt(track, seg.index * SEG_LEN);
      g.xf = xfAt(f, seg.sprite.offset * ROAD_HALF, -0.1);
      buildScenery(g, seg.sprite.kind, seg.index * 13 + 5, theme, detail);
    }
    // chevron boards before hard bends
    for (const seg of track.segs) {
      if (!seg.chevron) continue;
      const f = frameAt(track, seg.index * SEG_LEN);
      g.xf = xfAt(f, -seg.chevron * (ROAD_HALF + 4.6));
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

  // start gantry + glide gates
  const gate = (segIdx: number, banner: string, checker: boolean) => {
    const f = frameAt(track, segIdx * SEG_LEN);
    g.xf = xfAt(f, 0);
    const gw = ROAD_HALF + 3.4, gh = 11.5;
    for (const side of [-1, 1]) {
      g.box(side * gw, gh / 2, 0, 1.1, gh, 1.1, "#263238");
      g.sphere(side * gw, gh + 0.7, 0, 0.75, 0.75, 0.75, "#ffd54f", 8, 5, 0.55);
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

  // mountain ring + a cathedral landmark on its hill
  if (!perf) {
    const count = detail === 1 ? 22 : 34;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + hash(i * 7) * 0.12;
      const rad = span * (0.62 + hash(i * 13) * 0.26) + 210;
      const h = 80 + hash(i * 17) * 130;
      g.xf = {
        ox: cx + Math.cos(a) * rad, oy: minY - 3, oz: cz + Math.sin(a) * rad,
        rx: 1, rz: 0, tx: 0, tz: 1,
      };
      const far = i % 2 === 0;
      g.cone(0, h / 2, 0, h * (0.85 + hash(i * 19) * 0.5), h,
        far ? theme.mountainFar : theme.mountainNear, 7);
      if (detail >= 2 && hash(i * 23) > 0.55)
        g.cone(0, h * 0.86, 0, h * 0.2, h * 0.3, "#eceff1", 7);
    }
    if (detail >= 2) {
      // cathedral silhouette with glowing stained glass
      g.xf = {
        ox: cx - span * 0.52, oy: minY + 6, oz: cz - span * 0.4,
        rx: 0.8, rz: 0.6, tx: -0.6, tz: 0.8,
      };
      const dark = "#141c33";
      g.box(0, 13, 0, 44, 26, 30, dark);
      g.prism(0, 26, 0, 48, 16, 34, dark);
      for (const tx of [-30, 30]) {
        g.box(tx, 22, 0, 11, 44, 11, dark);
        g.cone(tx, 52, 0, 8.5, 18, dark, 4);
        g.sphere(tx, 62, 0, 1.6, 1.6, 1.6, "#ffd54f", 7, 5, 0.7);
      }
      const glass = ["#4fc3f7", "#ba68c8", "#ffd54f", "#81c784", "#f48fb1"];
      glass.forEach((col, i) => {
        g.box((i - 2) * 8, 11, 15.2, 4.4, 15, 0.4, col, 0, 0.8);
      });
      g.cylinder(0, 31, 15.2, 5, 0.5, "#ffd54f", 12, "z", 0.7);
    }
  }
  g.xf = null;
  return g;
}

// ---------- karts ----------
interface KartGeo {
  body: Geo;
  wheel: Geo;
  kite: Geo;
  wheelR: number;
  wheelPos: [number, number, number][];
}
export function buildKart(look: RacerLook, detail: number, isCpu: boolean): KartGeo {
  const g = new Geo();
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
  // headlights
  g.sphere(-nw * 0.32, 0.82, 2.3 * sz, 0.21, 0.21, 0.14, "#fff9c4", 7, 5, 0.8);
  g.sphere(nw * 0.32, 0.82, 2.3 * sz, 0.21, 0.21, 0.14, "#fff9c4", 7, 5, 0.8);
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
  if (royal)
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
  void detail;

  // wheels: tyre, stripe ring, hub, spokes (spin reads)
  const wheel = new Geo();
  const wr = 0.64 * sz * (heavy ? 1.12 : 1);
  const ww = 0.58 * look.tireWidth * sz;
  wheel.cylinder(0, 0, 0, wr, ww, "#1c242e", 12, "x");
  wheel.cylinder(0, 0, 0, wr * 1.005, ww * 0.34, look.tireStripe, 12, "x");
  wheel.cylinder(0, 0, 0, wr * 0.48, ww + 0.1, look.tireHub, 9, "x");
  wheel.box(0, 0, 0, ww + 0.16, wr * 1.55, 0.2, shadeHex(look.tireHub, -0.25));
  wheel.box(0, 0, 0, ww + 0.16, 0.2, wr * 1.55, shadeHex(look.tireHub, -0.25));
  if (look.tireTread >= 3)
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

  // kite canopy + lines, in kart space (seat at z -0.8)
  const kite = new Geo();
  const kw = 4.4 * sz, ky = 6.4, kz = -1.1 * sz;
  const segsK = 8;
  for (let i = 0; i < segsK; i++) {
    const u0 = i / segsK, u1 = (i + 1) / segsK;
    const x0 = (u0 - 0.5) * 2 * kw, x1 = (u1 - 0.5) * 2 * kw;
    const y0 = ky - Math.pow(Math.abs(u0 - 0.5) * 2, 1.6) * 1.15;
    const y1 = ky - Math.pow(Math.abs(u1 - 0.5) * 2, 1.6) * 1.15;
    const chord = 2.5 * sz;
    const col = i % 2 === 0 ? look.kiteColor : look.kiteColor2;
    kite.quad([x0, y0, kz + chord / 2], [x1, y1, kz + chord / 2],
      [x1, y1 - 0.34, kz - chord / 2], [x0, y0 - 0.34, kz - chord / 2], col, 0.18);
    kite.quad([x1, y1, kz + chord / 2], [x0, y0, kz + chord / 2],
      [x0, y0 - 0.34, kz - chord / 2], [x1, y1 - 0.34, kz - chord / 2],
      shadeHex(col, -0.18), 0.1);
  }
  for (const side of [-1, 1]) {
    // line from wingtip down to the seat, as a thin quad
    const tip: V3 = [side * kw * 0.92, ky - 1.05, kz];
    const seat: V3 = [side * 0.7 * sz, 1.7, -0.9 * sz];
    kite.quad(
      [tip[0] - 0.035, tip[1], tip[2]], [tip[0] + 0.035, tip[1], tip[2]],
      [seat[0] + 0.035, seat[1], seat[2]], [seat[0] - 0.035, seat[1], seat[2]],
      "#eceff1", 0.3,
    );
  }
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
varying float vEmissive;
varying float vDist;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vec4 viewPos = uView * world;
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
varying float vEmissive;
varying float vDist;
uniform vec3 uFogColor;
uniform vec2 uFogRange;
uniform float uAlpha;
void main() {
  vec3 n = normalize(vNormal);
  float diff = max(dot(n, normalize(vec3(-0.45, 0.85, 0.35))), 0.0);
  vec3 col = vColor * (0.5 + 0.46 * diff) + vColor * vEmissive;
  float fog = smoothstep(uFogRange.x, uFogRange.y, vDist);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, uAlpha);
}`;
const SKY_VERT = `
attribute vec2 aPos;
varying float vY;
void main() {
  vY = aPos.y * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.9999, 1.0);
}`;
const SKY_FRAG = `
precision mediump float;
varying float vY;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
void main() {
  vec3 col = mix(uC3, uC2, smoothstep(0.32, 0.52, vY));
  col = mix(col, uC1, smoothstep(0.52, 0.78, vY));
  col = mix(col, uC0, smoothstep(0.78, 1.0, vY));
  gl_FragColor = vec4(col, 1.0);
}`;
const PT_VERT = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform mat4 uVP;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = uVP * vec4(aPos, 1.0);
  gl_PointSize = clamp(aSize * 340.0 / max(1.0, -mv.z), 1.0, 90.0);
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
  float a = smoothstep(0.5, 0.12, length(d)) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

interface GlBuffer {
  buf: WebGLBuffer;
  count: number;
}

export class Race3D {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private skyProg: WebGLProgram;
  private ptProg: WebGLProgram;
  private quality: RaceQuality;
  private detail: number;
  private worldKey = "";
  private world: GlBuffer | null = null;
  private kartKey = "";
  private karts: { body: GlBuffer; wheel: GlBuffer; kite: GlBuffer;
    wheelR: number; wheelPos: [number, number, number][] }[] = [];
  private skyBuf: WebGLBuffer;
  private shadowBuf: WebGLBuffer;
  private cloudBuf: GlBuffer | null = null;
  private sunBuf: GlBuffer | null = null;
  private sunKey = "";
  private cloudKey = "";
  // particles, pooled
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
  private ptBuf: WebGLBuffer;
  private time = 0;

  constructor(canvas: HTMLCanvasElement, quality: RaceQuality) {
    const gl = canvas.getContext("webgl", {
      antialias: quality === "pretty" || quality === "normal" || quality === "auto",
      alpha: false,
      powerPreference: "high-performance",
    }) as WebGLRenderingContext | null;
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    this.quality = quality;
    this.detail = quality === "performance" ? 0
      : quality === "light" ? 1
      : quality === "pretty" ? 3 : 2;
    this.prog = this.makeProgram(VERT, FRAG);
    this.skyProg = this.makeProgram(SKY_VERT, SKY_FRAG);
    this.ptProg = this.makeProgram(PT_VERT, PT_FRAG);
    this.skyBuf = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.shadowBuf = gl.createBuffer() as WebGLBuffer;
    this.ptBuf = gl.createBuffer() as WebGLBuffer;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  setQuality(quality: RaceQuality) {
    if (quality === this.quality) return;
    this.quality = quality;
    this.detail = quality === "performance" ? 0
      : quality === "light" ? 1
      : quality === "pretty" ? 3 : 2;
    this.worldKey = "";
    this.kartKey = "";
    this.cloudKey = "";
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
    const key = `${track.id}:${this.detail}`;
    if (key === this.worldKey) return;
    this.free(this.world);
    this.world = this.upload(buildWorld(track, this.detail));
    this.worldKey = key;
    // clouds: flattened ellipsoids drifting over the course
    this.free(this.cloudBuf);
    this.cloudBuf = null;
    if (this.detail >= 2) {
      const g = new Geo();
      const xs = track.path.map((p) => p.x), zs = track.path.map((p) => p.z);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const topY = Math.max(...track.path.map((p) => p.y));
      for (let i = 0; i < 12; i++) {
        const a = hash(i * 31) * Math.PI * 2;
        const rad = 260 + hash(i * 37) * 520;
        g.xf = {
          ox: cx + Math.cos(a) * rad, oy: topY + 95 + hash(i * 41) * 55,
          oz: cz + Math.sin(a) * rad, rx: 1, rz: 0, tx: 0, tz: 1,
        };
        const w = 42 + hash(i * 43) * 55;
        g.sphere(0, 0, 0, w, w * 0.11, w * 0.42, "#ffffff", 8, 5, 0.32);
        g.sphere(w * 0.4, w * 0.04, 0, w * 0.6, w * 0.09, w * 0.34,
          "#ffffff", 8, 5, 0.32);
      }
      this.cloudBuf = this.upload(g);
    }
    this.cloudKey = key;
    void this.cloudKey;
  }

  private ensureKarts(looks: RacerLook[]) {
    const key = looks.map((l) =>
      [l.id, l.kart, l.kartStyle, l.tireStripe, l.kiteColor].join("|"),
    ).join(";") + `:${this.detail}`;
    if (key === this.kartKey) return;
    for (const k of this.karts) {
      this.free(k.body); this.free(k.wheel); this.free(k.kite);
    }
    this.karts = looks.map((look, i) => {
      const built = buildKart(look, this.detail, i > 0);
      return {
        body: this.upload(built.body),
        wheel: this.upload(built.wheel),
        kite: this.upload(built.kite),
        wheelR: built.wheelR,
        wheelPos: built.wheelPos,
      };
    });
    this.kartKey = key;
  }

  private spawn(pos: V3, vel: V3, hex: string, size: number,
    life: number, grow: number, alpha: number) {
    const i = this.pHead;
    this.pHead = (this.pHead + 1) % Race3D.MAXP;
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
    this.time += dt;
    const t = this.time;
    const perf = this.detail === 0;
    const light = this.detail === 1;
    this.ensureWorld(s.track);
    this.ensureKarts(s.looks);
    const p = s.player;
    const theme = s.track.theme;

    // ----- camera -----
    const pf = frameAt(s.track, p.dist);
    const lift = p.height * 6.5;
    const kartPos: V3 = [
      pf.x + pf.rx * p.x * ROAD_HALF,
      pf.y + lift,
      pf.z + pf.rz * p.x * ROAD_HALF,
    ];
    const cf = frameAt(s.track, p.dist - 640);
    const camPos: V3 = [
      cf.x + cf.rx * s.cam.x * ROAD_HALF * 0.94,
      Math.max(cf.y + 8.9 + p.height * 4.6, pf.y + 5.2),
      cf.z + cf.rz * s.cam.x * ROAD_HALF * 0.94,
    ];
    const lookPos: V3 = [
      pf.x + pf.tx * 21 + pf.rx * p.x * ROAD_HALF * 0.5,
      pf.y + 2.7 + lift * 0.72,
      pf.z + pf.tz * 21 + pf.rz * p.x * ROAD_HALF * 0.5,
    ];
    const rightV: V3 = [pf.rx, 0, pf.rz];
    const roll = s.cam.roll * 2.4;
    const up: V3 = vNorm([
      rightV[0] * roll, 1, rightV[2] * roll,
    ]);
    const canvas = gl.canvas as HTMLCanvasElement;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const speedPct = p.speed / MAX_SPEED;
    const fov = 63 + (s.cam.fov - 1) * 58 + speedPct * 3 +
      (aspect < 1 ? (1 - aspect) * 24 : 0);
    const proj = mat4Perspective(clamp(fov, 60, 88), aspect, 0.5,
      perf ? 800 : light ? 1400 : 2300);
    const view = mat4LookAt(camPos, lookPos, up);
    const vp = mat4Mul(proj, view);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...rgb(theme.sky[1]), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // ----- sky gradient -----
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.skyProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    const skyPos = gl.getAttribLocation(this.skyProg, "aPos");
    gl.enableVertexAttribArray(skyPos);
    gl.vertexAttribPointer(skyPos, 2, gl.FLOAT, false, 0, 0);
    const skyCols = perf
      ? ["#ffffff", "#ffffff", "#f1f8e9", "#e8f5e9"]
      : theme.sky;
    skyCols.forEach((col, i) => {
      gl.uniform3fv(gl.getUniformLocation(this.skyProg, `uC${i}`), rgb(col));
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(skyPos);
    gl.enable(gl.DEPTH_TEST);

    // ----- main program setup -----
    gl.useProgram(this.prog);
    const aPos = gl.getAttribLocation(this.prog, "aPos");
    const aNormal = gl.getAttribLocation(this.prog, "aNormal");
    const aColor = gl.getAttribLocation(this.prog, "aColor");
    const aEmissive = gl.getAttribLocation(this.prog, "aEmissive");
    const uModel = gl.getUniformLocation(this.prog, "uModel");
    gl.uniformMatrix4fv(gl.getUniformLocation(this.prog, "uProj"), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.prog, "uView"), false, view);
    const fogRange: [number, number] = perf ? [150, 580]
      : light ? [230, 1050]
      : this.detail === 3 ? [380, 1850] : [310, 1550];
    gl.uniform3fv(gl.getUniformLocation(this.prog, "uFogColor"),
      rgb(perf ? "#e8f5e9" : theme.fog));
    gl.uniform2f(gl.getUniformLocation(this.prog, "uFogRange"),
      fogRange[0], fogRange[1]);
    gl.uniform1f(gl.getUniformLocation(this.prog, "uAlpha"), 1);
    const bindGeo = (b: GlBuffer) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(aColor);
      gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(aEmissive);
      gl.vertexAttribPointer(aEmissive, 1, gl.FLOAT, false, stride, 36);
    };
    const drawGeo = (b: GlBuffer, model: Mat4) => {
      bindGeo(b);
      gl.uniformMatrix4fv(uModel, false, model);
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
    };

    // sun disc far away in a fixed direction
    if (!perf) {
      const sunDir: V3 = vNorm([-0.55, 0.34, -0.75]);
      const sunPos: V3 = [
        camPos[0] + sunDir[0] * 900,
        camPos[1] + sunDir[1] * 900,
        camPos[2] + sunDir[2] * 900,
      ];
      if (!this.sunBuf || this.sunKey !== theme.sun) {
        this.free(this.sunBuf);
        const g = new Geo();
        g.sphere(0, 0, 0, 46, 46, 46, theme.sun, 12, 8, 1.1);
        this.sunBuf = this.upload(g);
        this.sunKey = theme.sun;
      }
      drawGeo(this.sunBuf, mat4Model(sunPos, 0, 0, 0));
    }

    // static world, one draw
    if (this.world) drawGeo(this.world, mat4Identity());

    // clouds drift slowly
    if (this.cloudBuf) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(gl.getUniformLocation(this.prog, "uAlpha"), 0.3);
      const drift = (t * 2.2) % 1600;
      drawGeo(this.cloudBuf,
        mat4Model([drift - 800, 0, 0], 0, 0, 0));
      gl.uniform1f(gl.getUniformLocation(this.prog, "uAlpha"), 1);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // ----- racer transforms -----
    interface RacerDraw {
      pos: V3; yaw: number; pitch: number; roll: number;
      frame: TrackFrame; lateral: number; height: number;
      dist: number; steer: number;
    }
    const racers: RacerDraw[] = [];
    const bounce = p.offroad && p.speed > 400
      ? Math.abs(Math.sin(t * 30)) * 0.22
      : Math.sin(t * 16) * 0.035 * speedPct;
    racers.push({
      pos: [kartPos[0], kartPos[1] + bounce, kartPos[2]],
      yaw: Math.atan2(pf.tx, pf.tz) - p.angle,
      pitch: -Math.atan(pf.slope) + (p.gliding ? -0.06 : 0),
      roll: clamp(-p.steerVis * 0.05 - p.angle * 0.16, -0.22, 0.22),
      frame: pf, lateral: p.x, height: p.height,
      dist: p.dist, steer: p.steerVis,
    });
    for (const c of s.cpus) {
      const f = frameAt(s.track, c.dist);
      racers.push({
        pos: [
          f.x + f.rx * c.x * ROAD_HALF,
          f.y + c.height * 6.5 + Math.sin(t * 14 + c.phase) * 0.04,
          f.z + f.rz * c.x * ROAD_HALF,
        ],
        yaw: Math.atan2(f.tx, f.tz) - c.angle,
        pitch: -Math.atan(f.slope),
        roll: clamp(-c.angle * 0.16, -0.2, 0.2),
        frame: f, lateral: c.x, height: c.height,
        dist: c.dist, steer: Math.sign(c.angle),
      });
    }

    // blob shadows on the road under each kart
    {
      const g = new Geo();
      for (const r of racers) {
        const f = r.frame;
        const shrink = 1 - clamp(r.height, 0, 1.4) * 0.22;
        g.xf = xfAt(f, r.lateral * ROAD_HALF, 0.07);
        const w = 2.5 * shrink, l = 3.1 * shrink;
        const alphaCol = "#10151f";
        g.quad([-w, 0, -l], [w, 0, -l], [w, 0, l], [-w, 0, l], alphaCol);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.data),
        gl.DYNAMIC_DRAW);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(gl.getUniformLocation(this.prog, "uAlpha"), 0.34);
      bindGeo({ buf: this.shadowBuf, count: g.vertexCount });
      gl.uniformMatrix4fv(uModel, false, mat4Identity());
      gl.drawArrays(gl.TRIANGLES, 0, g.vertexCount);
      gl.uniform1f(gl.getUniformLocation(this.prog, "uAlpha"), 1);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // karts + wheels + kites
    racers.forEach((r, i) => {
      const kart = this.karts[i];
      if (!kart) return;
      const model = mat4Model(r.pos, r.yaw, r.pitch, r.roll);
      drawGeo(kart.body, model);
      const spin = (r.dist / SEG_LEN) * 5 / kart.wheelR;
      kart.wheelPos.forEach((wp, wi) => {
        const steerYaw = wi < 2 ? -r.steer * 0.32 : 0;
        const local = mat4Model(wp, steerYaw, 0, 0);
        const spinM = mat4Model([0, 0, 0], 0, spin, 0);
        drawGeo(kart.wheel, mat4Mul(model, mat4Mul(local, spinM)));
      });
      if (r.height > 0.04) {
        const sway = Math.sin(t * 2.6 + i * 1.7) * 0.07;
        const kiteModel = mat4Mul(model,
          mat4Model([0, (r.height - 1) * 1.2, 0], 0, 0, sway,
            clamp(r.height, 0.25, 1.15)));
        drawGeo(kart.kite, kiteModel);
      }
    });

    // ----- particles -----
    if (!perf && dt > 0) {
      const spawnScale = light ? 0.5 : 1;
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
        const tierCols = ["", "#42a5f5", "#ffa726", "#ba68c8"];
        for (const side of [-1, 1]) {
          if (Math.random() < 0.9 * spawnScale)
            this.spawn(rear(player, side),
              [(Math.random() - 0.5) * 3 - pf.tx * 4, 1.6 + Math.random() * 2,
               (Math.random() - 0.5) * 3 - pf.tz * 4],
              "#eceff1", 1.5 + Math.random(), 0.55, 3.2, 0.4);
          if (tier > 0 && Math.random() < 0.95 * spawnScale)
            this.spawn(rear(player, side),
              [(Math.random() - 0.5) * 7 - pf.tx * 7, 2 + Math.random() * 4,
               (Math.random() - 0.5) * 7 - pf.tz * 7],
              tierCols[tier] as string, 0.55, 0.36, 0.4, 0.95);
        }
      }
      if (p.boostT > 0) {
        const cols = ["", "#42a5f5", "#ffa726", "#ba68c8"];
        for (const side of [-1, 1])
          if (Math.random() < 0.95 * spawnScale)
            this.spawn(rear(player, side * 0.55),
              [-pf.tx * (16 + Math.random() * 8), 0.4,
               -pf.tz * (16 + Math.random() * 8)],
              cols[p.boostTier] || "#ffa726", 1.15, 0.3, -1.6, 0.9);
      }
      if (p.offroad && p.speed > 900 && Math.random() < 0.8 * spawnScale)
        this.spawn(rear(player, Math.random() < 0.5 ? -1 : 1),
          [(Math.random() - 0.5) * 4, 2.4, (Math.random() - 0.5) * 4],
          "#a5d6a7", 1.3, 0.5, 2.4, 0.45);
      if (s.phase === "finished" && Math.random() < 0.7 * spawnScale) {
        const cols = ["#ffd54f", "#f48fb1", "#81d4fa", "#a5d6a7", "#ba68c8"];
        this.spawn(
          [kartPos[0] + (Math.random() - 0.5) * 26, kartPos[1] + 13,
           kartPos[2] + (Math.random() - 0.5) * 26],
          [(Math.random() - 0.5) * 3, -3.4, (Math.random() - 0.5) * 3],
          cols[Math.floor(Math.random() * cols.length)] as string,
          0.65, 2.2, 0, 0.95);
      }
      // CPU drift smoke, only near the camera
      if (!light)
        s.cpus.forEach((c, ci) => {
          if (!c.drifting || Math.random() > 0.4) return;
          const r = racers[ci + 1] as RacerDraw;
          const d = Math.hypot(r.pos[0] - camPos[0], r.pos[2] - camPos[2]);
          if (d > 130) return;
          this.spawn(rear(r, Math.random() < 0.5 ? -1 : 1),
            [0, 1.5, 0], "#eceff1", 1.4, 0.5, 3, 0.35);
        });
    }
    // update + draw particles (interleaved upload)
    {
      const stride = 8;
      const buf = new Float32Array(Race3D.MAXP * stride);
      let alive = 0;
      for (let i = 0; i < Race3D.MAXP; i++) {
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
        buf[bo + 7] = (this.pAlpha[i] as number) * (1 - frac);
        alive++;
      }
      if (alive > 0) {
        gl.useProgram(this.ptProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ptBuf);
        gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, alive * stride),
          gl.DYNAMIC_DRAW);
        const strideB = stride * 4;
        const attrs: [string, number, number][] = [
          ["aPos", 3, 0], ["aColor", 3, 12], ["aSize", 1, 24], ["aAlpha", 1, 28],
        ];
        for (const [name, size, off] of attrs) {
          const loc = gl.getAttribLocation(this.ptProg, name);
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, gl.FLOAT, false, strideB, off);
        }
        gl.uniformMatrix4fv(
          gl.getUniformLocation(this.ptProg, "uVP"), false, vp);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.drawArrays(gl.POINTS, 0, alive);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        for (const [name] of attrs)
          gl.disableVertexAttribArray(gl.getAttribLocation(this.ptProg, name));
      }
    }
    // disable main attribs
    gl.useProgram(this.prog);
    for (const loc of [aPos, aNormal, aColor, aEmissive])
      gl.disableVertexAttribArray(loc);
  }

  dispose() {
    const gl = this.gl;
    this.free(this.world);
    this.free(this.cloudBuf);
    this.free(this.sunBuf);
    for (const k of this.karts) {
      this.free(k.body); this.free(k.wheel); this.free(k.kite);
    }
    gl.deleteBuffer(this.skyBuf);
    gl.deleteBuffer(this.shadowBuf);
    gl.deleteBuffer(this.ptBuf);
  }
}

export function createRace3D(
  canvas: HTMLCanvasElement, quality: RaceQuality,
): Race3D | null {
  try {
    return new Race3D(canvas, quality);
  } catch {
    return null;
  }
}
