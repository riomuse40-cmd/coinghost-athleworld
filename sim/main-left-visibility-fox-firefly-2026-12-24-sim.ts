// 左側アスレの見え方と狐・蛍・キャラの区別
// (2026-12-24, SPEC-2026-12-24.2, packet
// main-left-visibility-fox-firefly-2026-12-24):
// ユーザー指摘「左側アスレが透明化している」「狐の種類を
// 区別する」「蛍が気持ち悪い」「キャラモデルが似すぎている」
// の是正を判定する。左側の画廊・登り棚（雲棚含む）は全品質で
// 不透明に描かれ、遮蔽クリップはなく、壁の向こうはカメラの
// 区画制限で映らないこと（2026-12-25）。狐は種類ごとに
// 模様で区別でき、影狐は足元の輪で見分けられ、ほたるは
// 脚・触角・縞の虫らしい描画でなく小さな光の姿であること。
//
//   bun sim/main-left-visibility-fox-firefly-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const game = read("client/src/game.ts");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fails++;
};

// ---- 雲棚（左側画廊・登り棚の素材）の不透明描画 ----
// 棚本体の塗りが半透明 rgba だと、背景が透けて
// 「透明化している」と読める。本体塗りの alpha を数値で見る。
function sliceBetween(src: string, start: string, end: string): string {
  const i = src.indexOf(start);
  if (i < 0) return "";
  const j = src.indexOf(end, i + start.length);
  return j < 0 ? src.slice(i) : src.slice(i, j);
}
const alphasOf = (s: string) =>
  [...s.matchAll(/rgba\(\d+,\d+,\d+,([\d.]+)\)/g)]
    .map((m) => Number(m[1]));
// きれい側 drawSolids の cloud 分岐
const prettyCloud = sliceBetween(game,
  '} else if (s.kind === "cloud") {', '} else if (s.kind === "brick") {');
check("きれい側の雲棚本体が不透明",
  prettyCloud.length > 0 &&
    alphasOf(prettyCloud).every((a) => a >= 0.95),
  `alphas=${alphasOf(prettyCloud).join(",")}`);
// 軽量・パフォーマンス側 drawPerfSolids の cloud 分岐
const perfCloud = sliceBetween(game,
  'if (s.kind === "cloud") {', "// ground / brick / platform / ice");
check("軽量・パフォーマンス側の雲棚本体が不透明",
  perfCloud.length > 0 &&
    alphasOf(perfCloud).every((a) => a >= 0.95),
  `alphas=${alphasOf(perfCloud).join(",")}`);
// 動く棚（渡し雲）も同じ
const mover = sliceBetween(game,
  "// drop-through cloud, same language as every shelf",
  "Everything a block sells");
check("動く雲棚本体が不透明",
  mover.length > 0 && alphasOf(mover).every((a) => a >= 0.95),
  `alphas=${alphasOf(mover).join(",")}`);
// 雲棚の説明コメントが「透けて見えるガラス」のまま残っていない
check("半透明の雲色の塗りがどこにも残っていない",
  !/rgba\(53,182,232,0\./.test(game));
check("雲棚が透けるガラスとして説明されていない",
  !/sky-blue glass you can see through|THIN sky-blue glass/.test(game));

// ---- 遮蔽は壁の向こうだけ（実地形の幾何） ----
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const scene = G.buildWorld();
const FLOOR_Y = (id: number) => 700 - (id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
// 2026-12-25: 遮蔽クリップは廃止。左側の棚は不透明に
// 描かれ、壁の向こうはカメラの区画制限で映らない。
for (let id = 1; id <= 7; id++) {
  const F = FLOOR_Y(id), off = OFF(id);
  const shelves = scene.solids.filter((s: any) => {
    const lx = s.x - off, h = F - s.y;
    return lx >= -60 && lx < 736 && h > 200 && h < 1600 &&
      (s.kind === "cloud" || s.kind === "platform" || s.kind === "ice");
  });
  const plan = G.terrainPaintPlan(shelves, []);
  check(`${id}F 左側の棚が不透明に描かれる`,
    shelves.length > 0 &&
      plan.every((t: any) => t.opacity >= 1),
    `shelves=${shelves.length}`);
}
// 壁の向こうは映らないまま: 封印壁の東（封印内）に立つと
// カメラ左端は封印西壁より西へ行かず、西の画廊は画面外。
for (const id of [1, 4]) {
  const F = FLOOR_Y(id), off = OFF(id);
  const b = G.cameraCompartmentBounds({
    districtId: id, px: off + 1500 - 17, py: F - 300 - 22,
    inArena: false, inPractice: false });
  const c = G.clampCameraToBounds(
    off + 1500 - 290, F - 300 - 627, 580, 1255, b);
  check(`${id}F 壁の向こう（西の画廊）は映らない`,
    c.x >= off + 736 && off + 200 < c.x,
    `camX=${Math.round(c.x)} 壁=${off + 736}`);
  check(`${id}F 同じ側（封印内）は画面内`,
    off + 1500 - c.x >= 0 && off + 1500 - c.x <= 580,
    `画面x=${Math.round(off + 1500 - c.x)}`);
}

// ---- 狐の種類の区別 ----
// きつね系キャラは全員、色だけでなく模様の描画分岐を持つ。
const foxIds = G.SKINS.filter((s: any) => s.ear === "fox")
  .map((s: any) => s.id as string);
const marking = sliceBetween(game, "fox variant markings", "ctx.restore(); // head group");
const unmarked = foxIds.filter((id: string) =>
  id !== "akagitsune" && !marking.includes(`"${id}"`));
check("きつね系キャラ全員に模様の描画分岐がある",
  marking.length > 0 && unmarked.length === 0,
  `fox=${foxIds.join(",")} unmarked=${unmarked.join(",")}`);
// 影狐は足元の輪で自分・ライバル・自己ベストと区別できる
const ghosts = sliceBetween(game, "private drawGhosts()", "private drawSolids(");
check("影狐に足元の輪がある（水色）",
  /ellipse\(pos\.x \+ PW \/ 2, pos\.y \+ PH \+ 6/.test(ghosts) &&
    ghosts.includes("#7fd4ff"));
// キャラ名は普通の言葉＋動物の名前（きつね系は全員
// 「〜きつね」で、互いに重ならない。2026-12-25 同名区別）
{
  const foxes = G.SKINS.filter((s: any) => s.ear === "fox");
  check("きつね系の名前は区別できる普通の言葉＋きつね",
    foxes.every((s: any) => /(きつね|ぎつね)$/.test(s.name) &&
      /^[ぁ-んー]+$/.test(s.name)) &&
    new Set(foxes.map((s: any) => s.name)).size === foxes.length,
    foxes.map((s: any) => s.name).join("・"));
}
// 種族ごとに骨格が違う（似すぎ対策の土台が生きている）
const ears = [...new Set(G.SKINS.map((s: any) => s.ear as string))];
const skels = ears.map((e: string) => {
  const s = G.SKINS.find((x: any) => x.ear === e);
  const k = G.skeletonOf(s.id);
  return [k.head, k.bodyW, k.bodyH, k.leg, k.arm]
    .map((v: number) => v.toFixed(2)).join("/");
});
check("種族ごとに骨格が違う",
  new Set(skels).size === ears.length,
  `ears=${ears.length} distinct=${new Set(skels).size}`);

// ---- 蛍 ----
// ペットのほたる: 脚・触角・縞模様の虫らしい描画をやめ、
// 小さな丸い光の姿にする。
const hotaru = sliceBetween(game, '// a small round light with tiny wings',
  '} else if (id === "kageko") {');
check("ほたるに脚・触角・縞の描画がない",
  hotaru.length > 0 &&
    !/six little legs|antennae|striped body|paddling/.test(hotaru));
// 背景の蛍は小さな光点で、数が控えめ
const backdrop = sliceBetween(game,
  "// distant birds on day floors, fireflies on night floors",
  "ctx.globalAlpha = 1;\n    }\n  }");
const ffCount = Number(backdrop.match(/for \(let i = 0; i < (\d+); i\+\+\) \{\n        const fx/)?.[1] ?? 99);
const ffR = Number(backdrop.match(/ctx\.arc\(fx, fy, ([\d.]+),/)?.[1] ?? 99);
check("背景の蛍は小さく控えめな数",
  ffCount <= 16 && ffR <= 2,
  `count=${ffCount} r=${ffR}`);

// ---- 不変条件 ----
// 地形データ・経済数値は変えていない（代表値）
check("技価格が不変",
  /id: "double"[^}]*cost: 900000/.test(game) &&
    /id: "rope"[^}]*cost: 10200000/.test(game));
check("左側地形表が不変（7階）",
  Array.isArray(G.LEFT_ATHLETIC) && G.LEFT_ATHLETIC.length === 7);

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
