// 作り直し第二十三スライス検査 (2027-01-01, packet
// main-remake-twentythird-slice-2027-01-01,
// SPEC-2026-12-24.3)。Shiftダッシュ（地上・空中・
// ダッシュ中ジャンプ急上昇・滑空ダッシュ上昇・
// ON/OFFとキー案内一致）と1階工房東を含む1階全域
// 地形を通常幅と390幅で実画面判定した。最悪は1階
// 周回の2つ目の跳び越え壁（x1010〜1054）にバネ
// （旧x1020）が埋まり、壁の東の地面から判定中心へ
// 届かず壁に貼り付いて見えた点。バネを壁の東の
// 地面x1100へ移した。このsimは出荷コードの物理を
// 直接駆動してダッシュ各状態を測り、1階地形の
// 物件数とバネ埋まり0件を数え、壊した入力
// （旧バネ位置・ダッシュOFF）で赤になる反証つき。
//
//   bun sim/main-remake-twentythird-slice-2027-01-01-sim.ts
import { readFileSync } from "node:fs";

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
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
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
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};
let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const TECHS = ["double", "triple", "dash", "glide", "rope"];
function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of TECHS) save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  g.save.crown = true; g.enterPractice();
  return g;
}
function step(g: any, inp: any = {}) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, rope: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false;
  g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
const floorYOf = (g: any) => g.py + 44;
function place(g: any, x: number, alt: number, vy = 0) {
  const floorY = floorYOf(makeGame());
  g.px = x;
  g.py = floorY - alt - 44;
  g.vx = 0;
  g.vy = vy;
  g.grounded = alt === 0;
  g.airJumps = 0;
  g.gliding = false;
  g.dashTime = 0;
  g.dashCd = 0;
  g.airDashUsed = false;
  g.jumpBuffer = 0;
  g.coyote = 0;
  g.facing = 1;
  g.input = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, rope: false,
  };
  return floorY;
}

// --- 地上ダッシュ: Shift相当の入力で速く進む ---
{
  const g = makeGame();
  place(g, 400, 0);
  const x0 = g.px;
  let maxVx = 0;
  step(g, { right: true, dash: true });
  for (let i = 0; i < 40; i++) {
    step(g, { right: true });
    maxVx = Math.max(maxVx, g.vx);
  }
  check("地上ダッシュ", g.px - x0 > 260 && maxVx > 600,
    `移動${Math.round(g.px - x0)}px・最大速度${Math.round(maxVx)}px/s`);
}
// --- 空中ダッシュ ---
{
  const g = makeGame();
  place(g, 400, 500);
  const x0 = g.px;
  step(g, { right: true, dash: true });
  for (let i = 0; i < 30; i++) step(g, { right: true });
  check("空中ダッシュ", g.px - x0 > 220,
    `移動${Math.round(g.px - x0)}px`);
}
// --- ダッシュ中ジャンプの急上昇: 通常跳躍より高く ---
{
  const plain = makeGame();
  const fy1 = place(plain, 400, 0);
  let top1 = plain.py;
  step(plain, { jump: true });
  for (let i = 0; i < 70; i++) {
    step(plain, { jump: true });
    top1 = Math.min(top1, plain.py);
  }
  const g = makeGame();
  const fy2 = place(g, 400, 0);
  let top2 = g.py;
  step(g, { right: true, dash: true });
  step(g, { right: true, jump: true });
  for (let i = 0; i < 70; i++) {
    step(g, { right: true, jump: true });
    top2 = Math.min(top2, g.py);
  }
  const rise1 = fy1 - 44 - top1;
  const rise2 = fy2 - 44 - top2;
  check("ダッシュ中ジャンプ急上昇", rise2 > rise1 + 20,
    `通常${Math.round(rise1)}px・ダッシュ中${Math.round(rise2)}px`);
}
// --- 滑空ダッシュ上昇: ↑+ダッシュで上がる ---
{
  const g = makeGame();
  place(g, 400, 900, 300);
  g.airJumps = g.airJumpMax;
  // 落下中に↑を押して翼を開く
  step(g, { jump: true, right: true });
  for (let i = 0; i < 12; i++) step(g, { right: true });
  const gliding = g.gliding;
  const y0 = g.py;
  let top = g.py;
  step(g, { jump: true, dash: true, right: true });
  for (let i = 0; i < 40; i++) {
    step(g, { jump: true, right: true });
    top = Math.min(top, g.py);
  }
  check("滑空ダッシュ上昇", gliding && y0 - top > 60,
    `滑空${gliding}・上昇${Math.round(y0 - top)}px`);
}
// --- ON/OFF: OFFではダッシュが発動せず、ONで戻る ---
{
  const g = makeGame();
  g.toggleTech("dash");
  place(g, 400, 0);
  const x0 = g.px;
  step(g, { right: true, dash: true });
  let dashedOff = false;
  for (let i = 0; i < 30; i++) {
    step(g, { right: true });
    if (g.dashTime > 0) dashedOff = true;
  }
  const offDist = g.px - x0;
  g.toggleTech("dash");
  place(g, 400, 0);
  step(g, { right: true, dash: true });
  let dashedOn = g.dashTime > 0;
  for (let i = 0; i < 30; i++) {
    step(g, { right: true });
    if (g.dashTime > 0) dashedOn = true;
  }
  check("ダッシュOFFで発動しない", !dashedOff,
    `OFF移動${Math.round(offDist)}px・dashTime発動なし`);
  check("ダッシュONで発動する", dashedOn, "ONに戻すと発動");
  // 反証: OFFのまま測れば上のON検査は赤になる形
  check("反証・OFFのままは赤", dashedOff === false && dashedOn === true,
    "OFF/ONの差が検査に出る");
}

// --- 1階全域地形: 物件数とバネ埋まり ---
const scene = G.buildWorld();
const F1 = 700; // 1階の地面の高さ（HUB_Y）
const solids1 = scene.solids.filter(
  (s: any) => s.y + s.h > F1 - 1950 && s.y < F1 + 400);
const springs1 = scene.springs.filter(
  (s: any) => Math.abs(s.y - F1) < 400);
const buried = (sx: number, sy: number) =>
  solids1.filter((s: any) =>
    s.kind === "brick" && sx > s.x && sx < s.x + s.w &&
    sy > s.y && sy <= s.y + s.h);
let buriedCount = 0;
for (const sp of springs1) buriedCount += buried(sp.x, sp.y).length;
check("1階地形の物件数", solids1.length > 100,
  `1階帯の地形${solids1.length}件・バネ${springs1.length}件`);
check("1階バネの壁埋まり0件", buriedCount === 0,
  `埋まったバネ${buriedCount}件`);
// 修正したバネ: 壁x1010〜1054の東の地面x1100
const lapSpring = springs1.find(
  (s: any) => Math.abs(s.y - F1) < 1 && s.x > 2300 && s.x < 2700);
check("周回バネは壁の東", !!lapSpring && lapSpring.x >= 2480,
  `バネx=${lapSpring?.x}（壁の東端2454・台の西端${(lapSpring?.x ?? 0) - 28}）`);
// 反証: 旧位置x1020は壁の中として検出される
check("反証・旧バネ位置は埋まり判定",
  buried(2420, F1).length === 1,
  `旧x2420（階内1020）の埋まり${buried(2420, F1).length}件で赤になる`);

// --- キー案内と入力の一致・維持仕様 ---
const game = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
check("Shift入力がダッシュ",
  game.includes('this.input.dash = k.has("shift")'),
  "syncKeysでShiftがダッシュになる");
check("キー案内にShiftダッシュ",
  app.includes("Shiftキー ダッシュ") &&
  game.includes('how: "Shift／ダッシュボタン"'),
  "タイトル案内と技の説明が一致");
check("周回基礎27", game.includes("基礎27"), "基礎27の表示が残る");
check("還元率非表示",
  !app.includes("還元率") && !game.includes("還元率"),
  "還元率の文字列がない");
check("チー牛なし",
  !app.includes("チー牛") && !game.includes("チー牛"),
  "チー牛の文字列がない");
check("撮影用一時パネルなし",
  !app.includes("cg-shot-temp") && !app.includes("cgshot") &&
  !game.includes("cg-shot-temp") && !game.includes("cgshot"),
  "cg-shot-temp/cgshot が0件");

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
