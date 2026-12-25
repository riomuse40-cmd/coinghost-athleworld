// 各階の登りアスレと右端探索の実画面通しで見つけた欠陥の是正
// (2026-12-25, SPEC-2026-12-24.2, packet
// main-upper-explore-real-screen-2026-12-25)。
// 390幅・通常幅で全階（登り入口・途中・次階到達 1〜6階、
// 探索入口・奥・報酬 1〜8階）を実画面で開いて確認した結果:
//  (1) 探索の高棚（報酬取得）で場所名が次階の「アスレの屋根」
//      になり、いる階と食い違う
//  (2) 報酬取得ポップアップ文字が390幅で画面左へはみ出して切れる
//  (3) HUD情報欄の入力遅延表示が折り返さずミニマップ下へ潜る
//  (4) ミニマップの薄い棚が細線でほぼ見えず空の箱に見える
// 是正前FAIL→是正後ALL PASSを直接条件で固定する。あわせて
// 誘導札・旗・階段移動の不在、登り・探索の階別相違、新規状態で
// 決闘・転生・試し跳びの庭・月夜の配達便が出ないことを守る。
//
//   bun sim/main-upper-explore-real-screen-2026-12-25-sim.ts
import { readFileSync, readdirSync } from "node:fs";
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
const gameSrc = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}

// ---------- 実画面証拠: 84枚（42地点×390幅・通常幅） ----------
try {
  const dir = `${process.env.HOME}/workspace/goals/goal-2/hidden_files/screens/main-upper-explore-real-screen-2026-12-25`;
  const files = readdirSync(dir).filter((f) => f.endsWith(".png"));
  check("実画面画像が42地点×2幅=84枚＋是正前後", files.length >= 84 && files.some((f) => f.startsWith("before-")) && files.some((f) => f.startsWith("after-")), `files=${files.length}`);
} catch {
  check("実画面画像が42地点×2幅=84枚＋是正前後", false, "screens dir unreadable");
}

// ---------- (1) 場所名: 探索の高棚でもいる階の東の野 ----------
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
function placeAt(districtId: number, px: number, feetY: number): string {
  const save = G.defaultSave();
  save.quality = "normal"; save.muted = true;
  const g: any = new G.Game(canvasStub, save, cb);
  g.districtId = districtId;
  // district は高さ由来で次階へ寄ることがある（実画面の再現）
  g.district = G.districtAt(feetY).name;
  g.px = px; g.py = feetY - 44;
  return g.placeName();
}
for (let id = 1; id <= 8; id++) {
  const S = id === 1 ? 3360 : (G.FLOOR_OFF[id] ?? 0) + 2600;
  const place = placeAt(id, S + 21580, FLOOR_Y(id) - 1120);
  check(`${id}F 探索報酬棚の場所名がその階の東の野`,
    place.endsWith("・東の野") && !place.includes("アスレの屋根"), place);
}
// 登りの屋根では従来どおり屋根と出る（1階・工房上）
{
  const place = placeAt(1, 1400 + 500, FLOOR_Y(1) - 1100);
  check("登り屋根の場所名は屋根のまま", place === "翡翠の回廊・アスレの屋根", place);
}

// ---------- (2) ポップアップ文字が画面内に収まる ----------
check("ポップアップ横位置の画面内寄せがある",
  typeof G.clampPopupX === "function");
if (typeof G.clampPopupX === "function") {
  // 390幅相当（world viewW=780, camX=1000）で左端・右端の文字
  const left = G.clampPopupX(1010, 300, 1000, 780);
  const right = G.clampPopupX(1770, 300, 1000, 780);
  const mid = G.clampPopupX(1390, 300, 1000, 780);
  check("左端ポップアップが画面内へ寄る", left - 1000 >= 150, `left=${left}`);
  check("右端ポップアップが画面内へ寄る", right - 1000 <= 780 - 150, `right=${right}`);
  check("中央ポップアップは動かない", mid === 1390, `mid=${mid}`);
  check("描画が寄せ関数を使う", /clampPopupX\(\s*p\.x/.test(gameSrc));
}

// ---------- (3) HUD情報欄が折り返してミニマップへ潜らない ----------
check("入力遅延表示が折り返す（nowrapで潜らない）",
  !/whitespace-nowrap font-bold tabular-nums \$\{hud\?\.quality === "performance" \? "text-\[14px\] text-white\/75"/.test(appSrc));

// ---------- (4) ミニマップの薄い棚に最低限の太さ ----------
check("地図地形の薄い棚に最低表示厚がある",
  appSrc.includes("Math.max(r.h, 34)"));

// ---------- 維持条件 ----------
const scene = G.buildWorld();
check("誘導札（看板）が無い", scene.signs.length === 0, `signs=${scene.signs.length}`);
check("階段接触で移動する扉が無い",
  scene.doors.filter((d: any) => d.kind === "stair").length === 0);
check("旗表示の描画呼び出しが無い",
  !gameSrc.includes('drawGoalFlag(cs.goalX') && !gameSrc.includes('"ゴール")'));
check("登り地形が階ごとに違う",
  new Set(G.CLIMB_ATHLETIC.map((t: any) => t.move)).size === 6 &&
  G.CLIMB_ATHLETIC.every((t: any) => t.route[t.route.length - 1][1] >= 1950));
check("探索地形が階ごとに違う",
  new Set(G.EXPLORE_TERRAIN.map((t: any) => t.move)).size === 8);
const fresh = G.defaultSave();
check("新規状態で決闘・転生が未開放",
  fresh.duelFoundEver === false && fresh.rebirthUnlockedEver === false &&
  JSON.stringify(fresh.discovered) === "[1]");
check("月夜の配達便が無い",
  !gameSrc.includes("月夜の配達便") && !appSrc.includes("月夜の配達便"));
check("撮影用フックが出荷コードに無い",
  !gameSrc.includes("TEMP-SHOT-HOOK") && !gameSrc.includes("cgShotIdx"));

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
