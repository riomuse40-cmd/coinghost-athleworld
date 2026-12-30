// Patrol completion + cheat field (2026-12-30 packet
// main-patrol-complete-kart-screen, SPEC-2026-12-24.3).
//
// exploration-patrol could not finish floor 1 in 900s:
// its pilot still threw the rope on the attack key after
// the F/Q split, and its per-frame scans were quadratic
// after the cave densification. This sim pins:
//   union   - the PATROL_FLOORS splits cover floors 1-8
//             exactly once each, and every per-floor check
//             template (west walk, gate weapon, all finds,
//             east walk, walk home, no double grant, gate
//             refusal x2) plus the shared checks (shape,
//             map, chimney, reward=grant, core x4,
//             penetration 0) exists in the patrol source
//   broken  - with the attack->rope translation removed
//             (attack alone, the pre-fix pilot input) the
//             rope never hooks in the tower; with the
//             translation (attack read as rope, explicit
//             rope wins) it hooks. F alone must not rope:
//             the shipped F/Q split is unchanged
//   ceiling - the 6F chimney-top cloud west exit is not
//             sealed by cave ceiling rock: no solid hangs
//             into the head band over the cloud's west
//             edge (the return-walk trap)
//   cheat   - the cheat-code entry sits at the top of
//             settings, before the device-mode section,
//             labelled チートコード, wired to unlockDev
import { readFileSync } from "node:fs";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const patrol = readFileSync("sim/exploration-patrol-sim.ts", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");

// ---- union coverage ----
const floorIds = [...patrol.matchAll(/\{ id: (\d), S: \d+, F: -?\d+, req:/g)]
  .map((m) => Number(m[1]));
check("分割の和集合が1〜8階をちょうど1回ずつ覆う",
  JSON.stringify(floorIds) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8]) &&
    patrol.includes("PATROL_FLOORS") &&
    patrol.includes("ONLY.includes(x.id)"),
  `floors=${floorIds.join(",")}`);
const templates = [
  "入口から探索の野の西側まで歩ける",
  "技の壁を越えて台座の武器を入手",
  "探索洞窟の全地点に到達",
  "探索洞窟を西から奥の東端まで歩き通せる",
  "探索洞窟の奥から西側へ歩いて帰還",
  "取得済みの隠し要素に再び触れても二重付与なし",
  "迂回到達できない",
  "探索の野 8面の地点構成",
  "地図に東の野の棒表示なし",
  "煙突の上の隠しコインと星のかけらに星屑ロープで到達",
  "隠し要素の報酬表示=付与（全取得分）",
  "核心 新規150枚",
  "核心 1F1周は周回中に入らず一括付与",
  "核心 頭突き表示価格=支払い",
  "核心 まとめ買い見積=支払い x10",
  "探索パトロール中 固体地形への貫通0",
];
const missing = templates.filter((t) => !patrol.includes(t));
check("全階・全条件の判定が削除されず残っている",
  missing.length === 0,
  missing.length ? `欠落=${missing.join(",")}` : `${templates.length}判定`);
check("上限時間・到達条件が緩和されていない",
  patrol.includes("driveTo(g, f.F, f.S + G.EXPLORE_W - 500, 240)") &&
    patrol.includes("driveTo(g, f.F, f.S + 1200, 240)") &&
    patrol.includes("penFrames === 0"),
  "歩き通し/帰還240秒・貫通0のまま");
check("attack→rope読み替えと走査高速化が入っている",
  patrol.includes("inp.rope === undefined && inp.attack") &&
    patrol.includes("const tallSolids") &&
    patrol.includes("const lowCeil = spikesAtF.some"),
  "明示rope優先・近傍部分集合・定数事前計算");

// ---- broken input: F alone never ropes, Q does ----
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
function ropeHooks(input: any): boolean {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of ["double", "triple", "dash", "glide", "rope"])
    save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  // 6F chimney foot, airborne facing the west wall
  g.px = 4900 + 11600; g.py = -9050 - 400;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = false;
  g.viewW = 900; g.viewH = 700;
  let hooked = false;
  for (let i = 0; i < 90; i++) {
    g.input = {
      left: false, right: false, down: false, jump: true,
      dash: false, attack: false, rope: false, ...input,
    };
    if (i === 5) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false;
    if (g.ropeAnchor) hooked = true;
  }
  return hooked;
}
check("壊した入力: F攻撃だけではロープが掛からない（旧操縦は赤）",
  !ropeHooks({ attack: true }), "attack単独=未掛かり");
check("Qロープでは掛かる（読み替え後の操縦）",
  ropeHooks({ attack: true, rope: true }), "rope=掛かり");

// ---- 6F chimney cloud west exit not sealed ----
{
  const world = G.buildWorld();
  const S = 4900, F = -9050;
  // head band over the cloud west edge: x rel 11700-11860,
  // feet h1180, head h1224; ceiling rock must clear it
  const sealers = world.solids.filter((s: any) =>
    !s.oneWay && s.x < S + 11860 && s.x + s.w > S + 11700 &&
    s.y < F - 1180 && s.y + s.h > F - 1260 &&
    !(s.icon === "wallkick"));
  check("6階煙突の雲の西出口が天井岩で塞がれていない",
    sealers.length === 0 &&
      game.includes('[11780, 1180, 300, "cloud"]'),
    sealers.length
      ? `塞ぐ岩=${sealers.map((s: any) =>
          `${Math.round(s.x - S)}/${Math.round(F - (s.y + s.h))}`).join(",")}`
      : "頭上帯に岩なし");
  // broken input for the same判定: the old ceiling slab
  // (bottom h1170 over x11380-11800) would be caught
  const oldSlab = { x: S + 11380, y: F - 1610, w: 420, h: 440,
    oneWay: false, icon: "" };
  const caught = !oldSlab.oneWay &&
    oldSlab.x < S + 11860 && oldSlab.x + oldSlab.w > S + 11700 &&
    oldSlab.y < F - 1180 && oldSlab.y + oldSlab.h > F - 1260;
  check("壊した入力: 旧天井スラブ（下面h1170）は赤になる",
    caught, "旧配置を判定が捕まえる");
}

// ---- cheat field at the top of settings ----
{
  const cheatAt = app.indexOf("チートコード（開発者専用）");
  const deviceAt = app.indexOf("携帯モード／パソコンモード");
  const settingsAt = app.indexOf('data-cg-panel="settings"');
  check("チートコード欄が設定の先頭にある",
    cheatAt > settingsAt && deviceAt > cheatAt,
    `設定=${settingsAt} チート=${cheatAt} 端末モード=${deviceAt}`);
  check("チートコード欄が解錠に配線されている",
    app.includes('aria-label="チートコード"') &&
      app.includes('placeholder="チートコード"') &&
      app.includes("onClick={unlockDev}") &&
      app.includes("チートコードを入れるとチートが使える"),
    "入力欄+解錠ボタン");
  check("チート欄は1つだけ（重複なし）",
    app.split("チートコード（開発者専用）").length === 2,
    "見出し1件");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
