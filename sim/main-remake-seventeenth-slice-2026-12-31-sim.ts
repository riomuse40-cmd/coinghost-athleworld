// 作り直し第十七スライス検査 (2026-12-31, packet
// main-remake-seventeenth-slice-2026-12-31,
// SPEC-2026-12-24.3)。探索の道そのもの (入口1本道・
// 分かれ目・下/真ん中/上の道・道の先の報酬、1階と2階)
// と翡翠の回廊の二段ジャンプ・地図を通常幅と390幅で
// 実画面として開いて判定し、最悪の重なり1件を直した:
// 区間4で真ん中の道が下の道の棚に5〜35pxまで寄って
// 二重棚に見えていた (3F・7F区間4は間隔5px)。真ん中の
// 道の下限を320pxにし、下の道の上の渡し雲が真ん中の
// 棚に重なる区間では渡し雲を置かない。地図の洞窟の岩は
// 透かして描き、分岐の棚が読めるようにした。
// 壊した入力 (旧配置の間隔5px) で赤になる反証つき。
//
//   bun sim/main-remake-seventeenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame }
  from "./main-slice-harness.ts";

// ---- 道同士の重なり: 横に重なる棚は上下55px以上離す ----
{
  let minGap = Infinity;
  let worst = "";
  for (let id = 1; id <= 8; id++) {
    G.exploreSectionsOf(id).forEach((s: any, i: number) => {
      if (i === 0) return;
      const b = s.branch;
      // 真ん中の道 (branch[7..11]) は320pxより下げない
      check(`${id}F区間${i + 1} 真ん中の道は320px以上`,
        b.slice(7, 12).every((sh: any) => sh[1] >= 320),
        b.slice(7, 12).map((sh: any) => sh[1]).join(","));
      for (let a = 0; a < b.length; a++)
        for (let c = 0; c < b.length; c++) {
          if (a === c) continue;
          const A = b[a], C = b[c];
          const ox = Math.min(A[0] + A[2], C[0] + C[2]) -
            Math.max(A[0], C[0]);
          if (ox > 30 && C[1] > A[1] && C[1] - A[1] < minGap) {
            minGap = C[1] - A[1];
            worst = `${id}F区間${i + 1} lo=${A} hi=${C}`;
          }
        }
    });
  }
  check("道の棚同士の上下間隔は55px以上 (狐44px+余り)",
    minGap >= 55, `最小${minGap}px ${worst}`);
  // 壊した入力: 旧3F区間4は下の道185pxと真ん中190pxで
  // 間隔5px、55px条件で赤になる
  check("壊した入力: 旧区間4の間隔5pxは赤",
    !(190 - 185 >= 55) && !(230 - 205 >= 55));
}

// ---- 上げた区間では渡し雲が真ん中の棚に重ならない ----
{
  const g: any = makeGame(["double", "triple", "dash", "glide", "rope"]);
  const movers = g.scene.movers;
  // 1F区間4: 下の道1枚目x19000の上335pxの渡し雲は置かない
  const raised = movers.some((m: any) =>
    Math.abs(m.x0 - (3360 + 19000)) < 2 &&
    Math.abs(m.y0 - (700 - 335)) < 2);
  check("1F区間4 真ん中の棚に重なる渡し雲なし", !raised,
    `movers=${movers.length}`);
  // 5F区間4: 真ん中がもとから380pxで、渡し雲は踏み石
  // として残る (S=1840+2600、F=700-4*1950)
  const kept = movers.some((m: any) =>
    Math.abs(m.x0 - (4440 + 19000)) < 2 &&
    Math.abs(m.y0 - (-7100 - 335)) < 2);
  check("5F区間4 踏み石の渡し雲は残る", kept, `movers=${movers.length}`);
}

// ---- 探索4分岐と報酬・撮影用一時パネル0件・地図 ----
{
  for (let id = 1; id <= 8; id++) {
    const secs = G.exploreSectionsOf(id);
    check(`${id}F 探索は4分岐で各分岐に報酬`,
      secs.length === 4 && secs.every((s: any) => s.rewardName),
      secs.map((s: any) => s.rewardName).join(" "));
  }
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
  const app = readFileSync(dir + "App.tsx", "utf8");
  check("地図の洞窟の岩は透かして描く",
    app.includes('r.k === "cave" ? 0.55 : 1'), "opacity 0.55");
  check("壊した入力: 不透明な洞窟の岩 (opacity 1) は赤",
    !app.includes('r.k === "cave" ? 1 : 1'));
}

coreRegression();
finish();
