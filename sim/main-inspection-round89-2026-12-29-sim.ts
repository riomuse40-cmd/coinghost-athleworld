// Round89: exploration cave rebuild (2026-12-30 user
// judgements on the whole-map screen: shelves sparse,
// most of the field empty, no cave feel; then density
// tight-packed, entrance a single path that branches
// and spreads). The field is now rock: a single-path
// tunnel west of every fork (underside h340), a stepped
// ceiling in 600px slabs east of it (underside 380px+
// over the highest shelf crossed, 480px+ over bare
// road), stalactite teeth, dead-end / lookout chamber
// walls, and a cave back-wall backdrop inside the
// field. No new shelves (parallel shelves are useless
// terrain), no difficulty or guidance labels, rewards
// and prices untouched, ground road walked home under
// every rock piece, technique gate band carries no
// ceiling slab to rope or wall-kick over the gate.
import { readFileSync } from "node:fs";
(globalThis as any).window = {
  innerWidth: 1440, innerHeight: 900,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
(globalThis as any).document = {
  createElement: () => ({
    style: {},
    getContext: () => new Proxy({}, {
      get: () => () => undefined, set: () => true,
    }),
  }),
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
const game = readFileSync("client/src/game.ts", "utf8");
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => {
  c ? pass++ : fail++; if (!c) console.log("FAIL", n);
};
type Cave = [number, number, number, number][];
// rock coverage of the field's x span, union of pieces
function coverage(cave: Cave): number {
  const iv = cave.map(([x, , , w]) => [x, x + w] as const)
    .sort((a, b) => a[0] - b[0]);
  let cov = 0, curS = -1, curE = -1;
  for (const [a, b] of iv) {
    if (a > curE) {
      if (curE >= 0) cov += curE - curS;
      curS = a; curE = b;
    } else curE = Math.max(curE, b);
  }
  return cov + curE - curS;
}
// lowest rock underside: the ground road home must pass
// under every piece (fox is 44 tall, ears to ~64)
function roadClear(cave: Cave): boolean {
  return cave.every(([, , bottom]) => bottom >= 235);
}
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  const cave: Cave = secs.flatMap((s: any) => s.cave);
  const cov = coverage(cave);
  // tight-packed: 90% of the field roofed on gate floors
  // (the 1700px gate band stays open), 97% on 7F/8F
  ok(cov >= (id >= 7 ? 22700 : 21000),
    `${id}F cave coverage ${cov}/23000`);
  ok(cave.length >= 60, `${id}F cave pieces ${cave.length}`);
  ok(roadClear(cave), `${id}F ground road under all rock`);
  // no ceiling slab over the technique gate band
  if (id <= 6)
    ok(!cave.some(([x, , , w]) => x + w > 2700 && x < 4400),
      `${id}F gate band carries no ceiling slab`);
  // headroom: rock over a shelf clears it by 340px+
  // (stalactite teeth over the dead-end middle shelf
  // are the tightest at 353px)
  const shelves = [
    ...G.exploreTerrainOf(id).shelves,
    ...secs.flatMap((s: any) =>
      [...s.branch, ...s.deadEnd, ...s.returnLane]),
  ];
  let minHead = Infinity;
  for (const [sx, sh, sw] of shelves)
    for (const [cx, , bottom, w] of cave)
      if (Math.min(cx + w, sx + sw) - Math.max(cx, sx) > 0 &&
          bottom > sh)
        minHead = Math.min(minHead, bottom - sh);
  ok(minHead >= 340, `${id}F shelf headroom ${minHead}`);
  for (const sec of secs) {
    // entrance is a single path: tunnel rock west of the
    // fork steps, underside h340, no shelf west of the
    // fork steps in this section's branch
    const forkX = sec.fork.length
      ? Math.min(...sec.fork.map((f: any) => f[0]))
      : sec.entry[0] - 240;
    const tunnel = cave.some(([x, top, bottom, w]) =>
      bottom === 340 && top >= 1000 &&
      x < forkX && x + w >= forkX - 60);
    ok(tunnel, `${id}F sec${sec.index} single-path tunnel`);
    // fork reading: entry, first shelf 90px east at h85
    // whole inside both the 1240 and 680 views, second
    // shelf entering the 680 view, ground road east
    // visible under the first shelf
    const [fx, fh, fw] = sec.branch[0];
    ok(fx - sec.entry[0] === 90 && fh === 85,
      `${id}F sec${sec.index} first shelf at fork`);
    ok(fx + fw <= sec.entry[0] + 412,
      `${id}F sec${sec.index} first shelf whole at 390 width`);
    const [sx2] = sec.branch[1];
    ok(sx2 < sec.entry[0] + 412,
      `${id}F sec${sec.index} second shelf enters 390 view`);
    ok(fx + fw <= sec.entry[0] + 712,
      `${id}F sec${sec.index} fork whole at normal width`);
    // no difficulty / guidance labels on the branch
    ok(!/難|易し|おすすめ|推奨|危険|安全/.test(sec.name),
      `${id}F sec${sec.index} no difficulty label`);
    // reward is a special item, not coins (7F/8F section
    // 1 keeps its long-standing hidden coin cache)
    if (!(id >= 7 && sec.index === 0))
      ok(!sec.rewardName.includes("コイン"),
        `${id}F sec${sec.index} reward ${sec.rewardName}`);
  }
}
// cave backdrop inside the field, sky outside it
ok(game.includes("caveBackdropAlpha"), "cave backdrop alpha");
ok(game.includes("探索洞窟の奥壁"), "cave back wall painted");
ok(game.includes("if (this.caveBackdropAlpha() > 0.5) return;"),
  "no clouds/birds inside the cave");
// fresh state leaks no duel / rebirth (title gating is
// round88's sim; here the section data itself names
// neither)
ok(!G.EXPLORE_SECTIONS.some((s: any) =>
  /決闘|転生/.test(s.name + s.rewardName)),
  "exploration data leaks no duel/rebirth");
// economy constants untouched by the cave rebuild
ok(game.includes("base: 18"), "lap base 18 (27 paid) intact");
// broken-input checks: the predicates must go red on
// mutated cave data, not pass vacuously
{
  const secs = G.exploreSectionsOf(1);
  const cave: Cave = secs.flatMap((s: any) => s.cave);
  const sparse = cave.filter((_, i) => i % 4 === 0);
  ok(coverage(sparse) < 21000, "broken sparse cave detected");
  const blocked = cave.map((c) =>
    [c[0], c[1], 100, c[3]] as [number, number, number, number]);
  ok(!roadClear(blocked), "broken low rock detected");
  const gated: Cave = [...cave, [3000, 1000, 620, 600]];
  ok(gated.some(([x, , , w]) => x + w > 2700 && x < 4400),
    "broken gate-band slab detected");
}
console.log(`sim89 ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
