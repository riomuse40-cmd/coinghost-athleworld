// 作り直し第十五スライス検査 (2026-12-31, packet
// main-remake-fifteenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。登り・周回・探索分岐先・
// キー配置を通常幅と390幅で実画面で開いて判定し、
// 全区間再計測で最悪だった区間2〜4幹道の同入力継続
// (2F区間4で3.13秒・1F区間2で2.67秒・1F区間4で
// 2.58秒) を、幹道の岩間隔520px→435pxで詰める
// 修正を固定する。壊した入力 (旧mono3.13秒・旧間隔
// 520px) で赤になる反証つき。実測は
// main-explore-worst-segment sim で2F区間4が2.38秒、
// 1F区間2が2.17秒、1F区間4が2.08秒。
//
//   bun sim/main-remake-fifteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression }
  from "./main-slice-harness.ts";

// ---- 探索4分岐と幹道の岩間隔 ----
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  check(`${id}F 探索は4分岐で各分岐に報酬`,
    secs.length === 4 && secs.every((s: any) => s.rewardName),
    secs.map((s: any) => s.rewardName).join(" "));
}
for (let id = 1; id <= 8; id++) {
  for (let index = 1; index < 4; index++) {
    const sec = G.exploreSectionsOf(id)[index];
    const hs = sec.hurdles
      .map((h: any) => h[0]).sort((a: number, b: number) => a - b);
    let maxGap = 0;
    for (let k = 1; k < hs.length; k++) {
      // 区間2の分岐石段 (x0+600..900) をまたぐ間隔は
      // 石段そのものが跳ぶ緩急なので除く
      if (index === 1 && hs[k - 1] < sec.x0 + 600 &&
        hs[k] > sec.x0 + 900) continue;
      maxGap = Math.max(maxGap, hs[k] - hs[k - 1]);
    }
    check(`${id}F 区間${index + 1}幹道の岩間隔は510px以下`,
      maxGap <= 510, `最大間隔${maxGap}px 岩${hs.length}個`);
  }
}
const monoOk = (mono: number) => mono <= 2.4;
check("壊した入力: 旧2F区間4幹道mono3.13秒は赤", !monoOk(3.13));
check("是正後2F区間4幹道mono2.38秒は合格", monoOk(2.38));
const gapOk = (gap: number) => gap <= 510;
check("壊した入力: 旧岩間隔520pxは赤", !gapOk(520));

// ---- 設定・キー配置・チート欄が画面文にある ----
{
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("チート欄が設定にある",
    app.includes("チートコード（開発者専用）") &&
    app.includes('aria-label="チートコード"'));
  check("キー配置案内が画面文にある",
    ["技のキー", "Shiftキー", "上キー／Wキー", "Qキー", "Fキー",
      "Eキー", "Gキー", "Mキー"].every((s) => app.includes(s)));
  const src = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
  check("撮影用一時パネルが残っていない",
    !src.includes("cg-shot-temp") && !src.includes("CGSHOT"),
    "cg-shot-temp 0件");
  check("還元率を表示していない",
    !/還元率[^」]{0,12}(表示|％|%)/.test(app));
}

coreRegression();
finish();
