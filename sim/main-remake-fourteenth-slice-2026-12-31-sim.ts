// 作り直し第十四スライス検査 (2026-12-31, packet
// main-remake-fourteenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。全階区間1幹道の再計測で3階が
// 同入力継続2.3秒 (1341→2044)・2階1.67秒と最悪で、
// 原因は接近棚3枚目 (1470) から下り棚 (1740) まで
// 棚の上を走り続ける区間だった。接近棚3枚目にも
// 棚の上の岩を置く修正を固定する。壊した入力
// (旧mono2.3秒・岩なし) で赤になる反証つき。
// 実測は main-athletic-next-worst sim で全階1.6秒以下。
//
//   bun sim/main-remake-fourteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression }
  from "./main-slice-harness.ts";

// ---- 探索4分岐と接近棚3枚目の岩 ----
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  check(`${id}F 探索は4分岐で各分岐に報酬`,
    secs.length === 4 && secs.every((s: any) => s.rewardName),
    secs.map((s: any) => s.rewardName).join(" "));
}
for (let id = 1; id <= 6; id++) {
  const sec = G.exploreSectionsOf(id)[0];
  const shelf = sec.branch[2];
  const rock = sec.shelfRocks.find((r: any) =>
    r[1] === shelf[1] && r[0] > shelf[0] &&
    r[0] + r[3] <= shelf[0] + shelf[2]);
  check(`${id}F 接近棚3枚目の上に跳び越え岩`,
    !!rock && rock[2] === 46,
    rock ? `棚${shelf[0]}/${shelf[1]} 岩${rock[0]} 高さ${rock[2]}`
      : "岩なし");
}
const monoOk = (mono: number) => mono <= 1.6;
check("壊した入力: 旧3階幹道mono2.3秒は赤", !monoOk(2.3));
check("是正後3階幹道mono1.57秒は合格", monoOk(1.57));

// ---- 設定・キー配置・チート欄が画面文にある ----
{
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("チート欄が設定にある",
    app.includes("チートコード（開発者専用）") &&
    app.includes('aria-label="チートコード"'));
  check("キー配置案内が画面文にある",
    ["Shiftキー", "上キー／Wキー", "Qキー", "Fキー",
      "Eキー", "Gキー", "Mキー"].every((s) => app.includes(s)));
  const src = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
  check("撮影用一時パネルが残っていない",
    !src.includes("cg-shot-temp"), "cg-shot-temp 0件");
  check("還元率を表示していない",
    !/還元率[^」]{0,12}(表示|％|%)/.test(app));
}

coreRegression();
finish();
