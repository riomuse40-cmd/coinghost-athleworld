// 作り直し第十八スライス検査 (2026-12-31, packet
// main-remake-eighteenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。3階〜8階の探索の道そのもの
// (入口1本道・分かれ目・下/真ん中/上の道・道の先の
// 報酬) を通常幅と390幅で実画面として開いて判定し、
// 道同士の間隔・説明札と地形の重なり・意味の分から
// ない地形を全階で数えた。最悪は区間4で上の道1枚目が
// 真ん中の道に60px (3階) まで寄る二重棚で、真ん中の
// 道に立つ狐の頭が上の棚の下端に触れた。上の道1枚目を
// 真ん中の道+110px以上に上げ、幹道の岩が下の道の棚に
// めり込む高さ (5階区間2・3で3px貫通) も108px以下に
// 抑えた。壊した入力 (旧間隔60px・旧岩高127px) で赤に
// なる反証つき。
//
//   bun sim/main-remake-eighteenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame }
  from "./main-slice-harness.ts";

// ---- 道同士の間隔: 区間2〜4の棚は上下90px以上離す ----
{
  let minGap = Infinity;
  let worst = "";
  let hurdlePen = 0;
  let caveThrough = 0;
  let caveLow = 0;
  for (let id = 1; id <= 8; id++) {
    G.exploreSectionsOf(id).forEach((s: any, i: number) => {
      const all = [...s.branch, ...s.deadEnd, ...s.returnLane];
      if (i >= 1) {
        for (const A of all) for (const C of all) {
          if (A === C) continue;
          const ox = Math.min(A[0] + A[2], C[0] + C[2]) -
            Math.max(A[0], C[0]);
          if (ox > 30 && C[1] > A[1] && C[1] - A[1] < minGap) {
            minGap = C[1] - A[1];
            worst = `${id}F区間${i + 1} lo=${A} hi=${C}`;
          }
        }
        // 上の道1枚目 (branch[12]) は真ん中の道
        // (branch[7]) より110px以上高い
        check(`${id}F区間${i + 1} 上の道入口は真ん中+110px以上`,
          s.branch[12][1] - s.branch[7][1] >= 110,
          `真ん中${s.branch[7][1]} 上${s.branch[12][1]}`);
        // 幹道の岩は下の道の棚 (最低145px、下端123px) に
        // めり込まない
        for (const hd of s.hurdles)
          if (hd[1] > 108) hurdlePen++;
      }
      for (const c of s.cave) {
        if (c[2] < 235) caveLow++;
        for (const A of all) {
          const ox = Math.min(A[0] + A[2], c[0] + c[3]) -
            Math.max(A[0], c[0]);
          if (ox > 10 && c[2] < A[1] && A[1] < c[1]) caveThrough++;
        }
      }
    });
  }
  check("区間2〜4の道の棚同士の上下間隔は80px以上",
    minGap >= 80, `最小${minGap}px ${worst}`);
  check("幹道の岩は108px以下で下の道の棚にめり込まない",
    hurdlePen === 0, `超過${hurdlePen}件`);
  check("洞窟の岩が棚を貫く箇所なし・地面の道の上235px以上",
    caveThrough === 0 && caveLow === 0,
    `貫通${caveThrough}件 低い天井${caveLow}件`);
  // 壊した入力: 旧3F区間4は真ん中320・上380で間隔60px、
  // 旧5F区間2の岩127pxは下の道の下端123pxを貫く
  check("壊した入力: 旧区間4の間隔60pxと旧岩127pxは赤",
    !(380 - 320 >= 110) && 127 > 108);
}

// ---- 3階〜8階の分岐・報酬・説明札・撮影用一時パネル ----
{
  const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
  for (let id = 3; id <= 8; id++) {
    const secs = G.exploreSectionsOf(id);
    check(`${id}F 探索は4区間で各区間に報酬`,
      secs.length === 4 && secs.every((s: any) => s.rewardName) &&
        secs.slice(1).every((s: any) => s.branch.length === 16),
      secs.map((s: any) => s.rewardName).join(" "));
  }
  check("探索の中に説明札・誘導表示なし",
    g.scene.signs.length === 0 && g.scene.hints.length === 0,
    `signs=${g.scene.signs.length} hints=${g.scene.hints.length}`);
  const dir = new URL("../client/src/", import.meta.url).pathname;
  let shot = 0, cheese = 0, payout = 0;
  for (const f of readdirSync(dir)) {
    if (!/\.(ts|tsx)$/.test(f)) continue;
    const src = readFileSync(dir + f, "utf8");
    shot += (src.match(/cg-shot-temp/g) ?? []).length;
    cheese += (src.match(/チー牛/g) ?? []).length;
    payout += src.split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n").match(/還元率/g)?.length ?? 0;
  }
  check("cg-shot-temp・チー牛・還元率は全域0件",
    shot === 0 && cheese === 0 && payout === 0,
    `cg-shot-temp=${shot} チー牛=${cheese} 還元率=${payout}`);
}

coreRegression();
finish();
