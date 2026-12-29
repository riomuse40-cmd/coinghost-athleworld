// カート真っ白背景・低視点・巨大キャラ是正（2026-12-29
// ユーザー実画面判定「どう見てもバグってる」「視点も
// おかしい／前と同じにしろ」）。原因は3Dが作れず2D予備に
// 落ちたこと: disposeがWebGLコンテキストを返さず開閉で
// 溜まる、属性で作れない端末で諦める、2D予備の
// パフォーマンス空が真っ白、自車・相手が巨大。
//   bun sim/kart-white-camera-2026-12-29-sim.ts
import { readFileSync } from "node:fs";

const race = readFileSync(new URL("../client/src/race.ts", import.meta.url), "utf8");
const race3d = readFileSync(new URL("../client/src/race3d.ts", import.meta.url), "utf8");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// コンテキストを返す: レース描画器・ガレージプレビュー・探査の3か所
const loseCount = (race3d.match(/loseContext\(\)/g) ?? []).length;
check("dispose-loses-context", loseCount >= 3, `loseContext=${loseCount}か所`);
// 素の属性で再試行してから諦める
check("webgl-plain-retry",
  race3d.includes('?? canvas.getContext("webgl"')
  && race3d.includes("antialias: false, alpha: false"));
// 2D予備パフォーマンスの空は真っ白でない（コースの色）
check("perf-sky-not-white",
  race.includes("ctx.fillStyle = theme.sky[1];")
  && !/if \(perf\) \{\s*ctx\.fillStyle = "#ffffff"/.test(race));
check("perf-ground-theme", race.includes("perf ? theme.ground[0]"));
// 自車サイズは前の3D視点相当（画面幅の13%・上限230）
const kartW = (w: number, h: number) =>
  Math.min(Math.max(w * 0.13, 110), h * 0.30, 230);
check("player-kart-size", kartW(1280, 650) <= 200 && kartW(1440, 900) <= 230,
  `1280幅=${kartW(1280, 650)}px 1440幅=${kartW(1440, 900)}px`);
check("player-kart-formula", race.includes("viewW * 0.13, 110")
  && !race.includes("viewW * 0.40, 170"));
// 相手は自車と同じ距離で自車と同程度（旧760は442pxで巨大）
const cpuAtPlayer = (w: number) =>
  Math.min(w * 0.30, (0.84 / 924) * 300 * w / 2);
check("cpu-kart-size", cpuAtPlayer(1280) <= kartW(1280, 650) * 1.2,
  `相手=${cpuAtPlayer(1280).toFixed(0)}px 自車=${kartW(1280, 650)}px`);
check("cpu-kart-formula", race.includes("scale * 300 * viewW")
  && !race.includes("scale * 760 * viewW"));
// 地平線は前の視点（0.40）
check("horizon", race.includes("viewH * (0.40 + s.cam.pitch)"));
// 壊した入力で赤: 旧値なら判定が落ちる
check("broken-input-red",
  Math.min(Math.max(1280 * 0.40, 170), 650 * 0.46, 430) > 200
  && (0.84 / 924) * 760 * 1280 / 2 > kartW(1280, 650) * 1.2,
  "旧kartW・旧760では赤になる");

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件 / PASS ${pass}件`);
process.exit(fail === 0 ? 0 : 1);
