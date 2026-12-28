// 中層・上層・登階・右端探索・決闘の実画面到達通し
// (2026-12-24, SPEC-2026-12-24.2, packet
// main-upper-explore-duel-screen-2026-12-24):
// 実画面通し（進行済み状態で4階・6階工房、決闘ロビー→
// 機械1対1開始→決闘場を出て復帰、390幅1階、新規状態
// タイトルに決闘・転生・試し跳びの庭なし）で不具合が
// 見つからなかったため、到達・表示条件をここに固定する。
//   bun sim/main-upper-explore-duel-screen-2026-12-24-sim.ts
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

import { readFileSync } from "node:fs";
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const gameSrc = read("client/src/game.ts");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fails++;
};
const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
const mk = (mut?: (s: any) => void) => {
  const save = G.defaultSave();
  save.quality = "normal"; save.muted = true;
  mut?.(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
};
// 新規状態: 決闘・転生・試し跳びの庭は未開放
const fresh = mk();
check("新規状態で決闘が未開放", fresh.duelUnlocked() === false);
check("新規状態で転生が未開放", fresh.rebirthUnlocked() === false);
check("新規状態で試し跳びの庭が未開放", fresh.practiceUnlocked() === false);
// 2階クリアだけでは決闘は出ない（3階発見が条件）
const cleared2 = mk((s) => { s.cleared = [1, 2]; s.discovered = 3; });
check("2階クリアだけでは決闘が出ない", cleared2.duelUnlocked() === false);
// 進行済み状態: 3つとも開放
const prog = mk((s) => {
  s.cleared = [1, 2, 3, 4, 5, 6, 7, 8];
  s.duelFoundEver = true; s.crown = true; s.summitClears = 1;
  s.rebirthUnlockedEver = true;
});
check("進行済みで決闘が開放", prog.duelUnlocked() === true);
check("進行済みで転生が開放", prog.rebirthUnlocked() === true);
check("進行済みで試し跳びの庭が開放", prog.practiceUnlocked() === true);
// 登階アスレ: 全階で動きが違い、扉・階段だけの形でない。
// 屋根の柱は登りが踏む2F・5Fだけ (2026-12-28: 1Fの柱と
// 下り棚、3F・4F・6Fの柱はどの登りも触れない無駄地形
// として削除。ユーザー画面で即見つかった)
const upper = G.UPPER_ATHLETIC as any[];
check("登階アスレ表が1〜6階そろう・柱は2Fと5Fだけ・屋根棚なし",
  Array.isArray(upper) && upper.length === 6 &&
  upper.every((d) =>
    (d.floor === 2 || d.floor === 5 ? !!d.pillar : d.pillar === null) &&
    d.shelves.length === 0 && d.route.length >= 2));
check("登階の動きが階ごとに違う",
  new Set(upper.map((d) => d.move)).size === 6,
  upper.map((d) => `${d.floor}F:${d.move}`).join(" / "));
check("登階の動き文に扉・階段・指示語・英字略号がない",
  upper.every((d) => !/扉|階段|これ|それ|あれ|[A-Za-z]{2,}/.test(d.move)));
// 右端探索: 全階に地形があり動きが階ごとに違う
const explore = G.EXPLORE_TERRAIN as any[];
check("右端探索地形が全階そろう",
  Array.isArray(explore) && explore.length >= 7 &&
  explore.every((d) => d.shelves.length >= 3));
check("探索の動きが階ごとに違う",
  new Set(explore.map((d) => d.move)).size === explore.length,
  explore.map((d) => `${d.floor}F:${d.move}`).join(" / "));
check("探索の動き文に指示語・英字略号がない",
  explore.every((d) => !/これ|それ|あれ|[A-Za-z]{2,}/.test(d.move)));
// 壁向こう遮蔽は黒ポリゴンでない（視界クリップ方式のまま）
check("黒ポリゴン遮蔽が復活していない",
  !/wallShadow|shadowPolygon|黒い多角形/.test(gameSrc));
// 決闘の復帰先と入口表示の条件が画面側に残っている
check("決闘入口ボタンが開放条件で出し分けられる",
  /duelUnlocked/.test(app));
check("決闘場を出る導線がある", app.includes("決闘場を出る"));
check("機械1対1の開始導線がある", app.includes("機械1対1を始める"));
console.log(fails === 0 ? "ALL PASS" : `FAIL ${fails}件`);
process.exit(fails === 0 ? 0 : 1);
