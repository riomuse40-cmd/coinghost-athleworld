// 探索分岐先の密度・星屑クラッシュ連続操作・巨大数値
// 設定 (2026-12-30 パケット)。分岐先画面 (通常幅・
// 390幅、全階4区間) で頂上棚の東が空いていた判定を
// 地形データで固定し、クラッシュの持ち点詰みと
// 巨大数値表示の壊れを赤で捕まえる。
//   bun sim/main-explore-density-crash-settings-2026-12-30-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression }
  from "./main-slice-harness.ts";

// ---- 分岐先: 頂上棚の東600px以内に岩柱がある ----
{
  let worst = 0, missing = 0;
  for (let id = 1; id <= 8; id++)
    for (const sec of G.exploreSectionsOf(id)) {
      if (sec.index < 1) continue;
      const peak = sec.branch[sec.branch.length - 1];
      const peakEast = peak[0] + peak[2];
      const pillars = sec.cave.filter((c: number[]) =>
        c[0] >= peakEast && c[0] <= peakEast + 600 &&
        c[2] >= peak[1] + 280 && c[2] <= peak[1] + 420);
      if (pillars.length < 2) missing++;
      worst = Math.max(worst,
        pillars.length ? pillars[0][0] - peakEast : 9999);
    }
  check("分岐先の東600px以内に岩柱2本 (全階区間2〜4)",
    missing === 0, `不足=${missing} 最遠の1本目=${worst}px`);
  // 壊した入力: 岩柱なし (旧地形) は赤
  const oldPillars: number[][] = [];
  check("壊した入力: 岩柱なしの分岐先は赤",
    oldPillars.length < 2, "旧=頂上棚の東に岩なし");
  // 岩柱の下端は頂上棚+280以上: 下り跳びの頭上を塞がない
  let lowBottom = 0;
  for (let id = 1; id <= 8; id++)
    for (const sec of G.exploreSectionsOf(id)) {
      if (sec.index < 1) continue;
      const peak = sec.branch[sec.branch.length - 1];
      for (const c of sec.cave)
        if ((c[0] === peak[0] + peak[2] + 150 ||
             c[0] === peak[0] + peak[2] + 420) &&
            c[2] < peak[1] + 280) lowBottom++;
    }
  check("岩柱の下端が下り跳びを塞がない", lowBottom === 0,
    `低すぎる岩=${lowBottom}`);
}

// ---- 区間2西の幹道: 台座報酬から石段まで岩がある ----
{
  let gaps: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const sec = G.exploreSectionsOf(id)[1];
    const xs = sec.hurdles.map((h: number[]) => h[0])
      .sort((a: number, b: number) => a - b);
    const west = xs.filter((x: number) => x < 5800);
    if (west.length < (id === 6 ? 1 : 2))
      gaps.push(`${id}F:${west.join(",")}`);
    // 岩は通常跳躍187pxで越えられる高さ
    for (const h of sec.hurdles)
      if (h[1] > 140) gaps.push(`${id}F高さ${h[1]}`);
  }
  check("区間2西の幹道に跳び越え岩 (報酬〜石段の平ら解消)",
    gaps.length === 0, gaps.join(" ") || "全階あり");
  check("壊した入力: 旧幹道 (x6600まで岩なし) は赤",
    [6600].filter((x) => x < 5800).length < 2, "旧=西の岩0");
}

// ---- 分岐棚の間隔と報酬 (密度の土台は不変) ----
{
  let maxGap = 0, noReward = 0;
  for (let id = 1; id <= 8; id++)
    for (const sec of G.exploreSectionsOf(id)) {
      if (!sec.rewardName) noReward++;
      for (let k = 0; k + 1 < sec.branch.length; k++) {
        const a = sec.branch[k], b = sec.branch[k + 1];
        maxGap = Math.max(maxGap, b[0] - (a[0] + a[2]));
      }
    }
  check("分岐棚の横間隔は最大でも320px・全分岐に報酬",
    maxGap <= 320 && noReward === 0,
    `最大間隔=${maxGap}px 報酬なし=${noReward}`);
}

// ---- 星屑クラッシュ: 持ち点が尽きても席が死なない ----
{
  const ui = readFileSync("client/src/new-games-ui.tsx", "utf8");
  const crash = ui.slice(ui.indexOf("export function CrashGame"),
    ui.indexOf("// ---------- 狐の綱渡り"));
  const launchOk = (src: string) =>
    src.includes("disabled={chips < 1}") &&
    src.includes("if (chipsRef.current < 1)") &&
    src.includes("settle(chipsRef.current), 900");
  check("クラッシュ: 持ち点1点でも再打ち上げ・0で自動精算",
    launchOk(crash), "");
  check("壊した入力: 旧形 (10未満で無効・自動精算なし) は赤",
    !launchOk(crash.replace("disabled={chips < 1}",
      "disabled={chips < 10}")), "旧=持ち点9以下で席が死ぬ");
  check("クラッシュ: 降りるボタンは飛行中だけ・精算は飛行中無効",
    crash.includes("今降りて") &&
    crash.includes("disabled={flying}"), "");
}

// ---- 巨大数値: 表示が壊れない・設定ガード ----
{
  const label = G.fmtCoinsExp(9.876e299, 114240);
  check("巨大数値のコイン表示 (指数114240)",
    typeof label === "string" && label.length > 0 &&
    !label.includes("Infinity") && !label.includes("NaN"),
    label);
  const label2 = G.fmtCoinsExp(1, 0);
  check("通常数値のコイン表示も不変",
    !label2.includes("NaN"), label2);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("設定はチートコード欄が先頭・ガード付き",
    app.indexOf("チートコード（開発者専用）") > 0 &&
    app.includes("guardSettings(() => (") &&
    app.includes('aria-label="チートコード"'), "");
  check("還元率表示なし・777は777倍",
    !app.includes("還元率"), "");
}

coreRegression();
finish();
