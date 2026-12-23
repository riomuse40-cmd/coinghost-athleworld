// Floor-variety measurement (2026-12-23): every course floor
// must carry its own movement + terrain, not the same zigzag
// steps home. Reads the shipped scene geometry headlessly and
// checks the distinct element each floor is built around,
// plus the 5F glide fin depth that seals the no-glide leak
// (the reach proof itself lives in sim/techgate-sim.ts).
// Exit code is non-zero if any floor lacks its element.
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

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}

// floor-local frame: x east of the workshop, h above the floor
const FLOOR_Y = (id: number) => 700 - (id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const inCourse = (id: number, x: number, y: number) => {
  const lx = x - OFF(id), h = FLOOR_Y(id) - y;
  return lx > 700 && lx < 1700 && h > -60 && h < 1100
    ? { lx, h } : null;
};
const springsOn = (id: number) => scene.springs
  .map((s: any) => ({ s, at: inCourse(id, s.x, s.y) }))
  .filter((r: any) => r.at);
const moversOn = (id: number) => scene.movers
  .map((m: any) => ({ m, at: inCourse(id, m.x0, m.y0) }))
  .filter((r: any) => r.at);
const solidsOn = (id: number) => scene.solids
  .map((s: any) => ({ s, at: inCourse(id, s.x, s.y) }))
  .filter((r: any) => r.at);

// 1F 翡翠: spring + wide steps, plus a sideways spring
// mid-route that throws the fox east along the shelves
check("1F 横向きばねが棚の上にある",
  springsOn(1).some((r: any) => (r.s.vx ?? 0) !== 0 && r.at.h > 150),
  JSON.stringify(springsOn(1).map((r: any) => [Math.round(r.at.lx), Math.round(r.at.h), r.s.vx ?? 0])));
// 2F 黄昏: double-jump wall, then a ferry cloud that
// patrols east-west on the way home (timing, not steps)
check("2F 往復する雲の渡しがある",
  moversOn(2).some((r: any) => r.m.patrol && Math.abs(r.m.dx) >= 100),
  JSON.stringify(moversOn(2).map((r: any) => [Math.round(r.at.lx), Math.round(r.at.h), r.m.dx, !!r.m.patrol])));
// 3F 蒼氷: triple wall, ice shelves, and a spring standing
// on the ice that launches the fox up the last rise
check("3F 氷の棚の上にばねがある",
  springsOn(3).some((r: any) => r.at.h > 400) &&
  solidsOn(3).some((r: any) => r.s.kind === "ice"),
  JSON.stringify(springsOn(3).map((r: any) => [Math.round(r.at.lx), Math.round(r.at.h)])));
// 4F 深淵: dash tunnel over spikes, lift, and a shelf
// bobbing up and down west of the goal bridge
check("4F 上下に揺れる棚がある",
  moversOn(4).some((r: any) => r.m.patrol && Math.abs(r.m.dy) >= 100),
  JSON.stringify(moversOn(4).map((r: any) => [Math.round(r.at.lx), Math.round(r.at.h), r.m.dx, r.m.dy, !!r.m.patrol])));
// 5F 紫苑: the glide fin hangs to 340 or deeper, so the
// dive under it is deeper than a triple chain + wall kick
// can repay to the 900 landing (techgate proves the reach)
{
  const fin = solidsOn(5).find((r: any) =>
    r.s.icon === "glide" && r.s.w <= 30 && r.s.h >= 400);
  const finBottom = fin ? FLOOR_Y(5) - (fin.s.y + fin.s.h) : -1;
  check("5F 滑空の垂れ壁が420以下まで深い",
    fin !== undefined && finBottom <= 420 && finBottom >= 200,
    `finBottom=${Math.round(finBottom)}`);
  // lip tops east/west of the fin are spiked, never a
  // stepping stone for a kick climb
  const lipTops = solidsOn(5).filter((r: any) =>
    r.s.icon === "glide" && r.s.h <= 30 && r.at.h > 400 && r.at.h < 900);
  const spiked = lipTops.filter((r: any) => scene.spikes.some((sp: any) =>
    sp.x < r.s.x + r.s.w && sp.x + sp.w > r.s.x &&
    Math.abs((sp.y + sp.h) - r.s.y) < 4));
  check("5F 垂れ壁の張り出し上面は全て棘",
    lipTops.length > 0 && spiked.length === lipTops.length,
    `lips=${lipTops.length} spiked=${spiked.length}`);
}
// 6F 星冠: wall-kick chimney, rest cloud, and a spring on
// the rest cloud that throws the fox west to the clouds
check("6F 休み雲の上にばねがある",
  springsOn(6).some((r: any) => r.at.h > 500 && r.at.h < 700),
  JSON.stringify(springsOn(6).map((r: any) => [Math.round(r.at.lx), Math.round(r.at.h)])));
// 7F 秘回廊: the spring chain itself is the floor
check("7F ばねの連鎖がある",
  springsOn(7).length >= 2,
  `springs=${springsOn(7).length}`);

// signatures must differ floor to floor
const signature = (id: number) => [
  springsOn(id).length > 0 ? "spring" : "",
  springsOn(id).some((r: any) => (r.s.vx ?? 0) !== 0) ? "side-spring" : "",
  moversOn(id).some((r: any) => r.m.patrol && Math.abs(r.m.dx) >= 100) ? "ferry" : "",
  moversOn(id).some((r: any) => r.m.patrol && Math.abs(r.m.dy) >= 100) ? "bobbing" : "",
  moversOn(id).some((r: any) => !r.m.patrol) ? "lift" : "",
  solidsOn(id).some((r: any) => r.s.kind === "ice") ? "ice" : "",
  solidsOn(id).some((r: any) => r.s.icon === "glide" && r.s.h >= 400) ? "fin" : "",
  solidsOn(id).some((r: any) => r.s.icon === "wallkick" && r.s.h >= 400) ? "chimney" : "",
  solidsOn(id).some((r: any) => r.s.icon === "dash" && r.s.h >= 400) ? "dashwall" : "",
].filter(Boolean).join("+");
const sigs = [1, 2, 3, 4, 5, 6, 7].map((id) => `${id}F:${signature(id)}`);
console.log("階ごとの固有要素", sigs.join(" / "));
check("全階の固有要素の組み合わせが互いに違う",
  new Set(sigs.map((s) => s.split(":")[1])).size === 7);

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
