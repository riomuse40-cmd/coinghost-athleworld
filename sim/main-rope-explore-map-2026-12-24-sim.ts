import { readFileSync } from "node:fs";
import { G, makeGame, step, place, check, finish, ALL_TECHS } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const css = readFileSync("client/src/theme.css", "utf8");

// ロープ: 結晶の下で掛けて、↑を押し続けて登り切れる
{
  const g = makeGame(ALL_TECHS);
  const anchors = g.ropeAnchors().filter((a: any) => a.y < 700 - 3 * 1950);
  check("ロープ結晶がある", anchors.length > 0, `n=${anchors.length}`);
  const a = anchors[0];
  place(g, a.x, a.y + 430, 0);
  g.py = a.y + 430 - 44; g.grounded = false;
  const target = typeof g.ropeTarget === "function" ? g.ropeTarget() : null;
  check("掛かる結晶が事前に分かる", !!target, `target=${JSON.stringify(target)}`);
  const attached = g.tryRope();
  check("ロープが結晶に掛かる", attached && !!g.ropeAnchor, `attached=${attached}`);
  const y0 = g.py;
  let minY = g.py;
  for (let i = 0; i < 60 * 3; i++) {
    step(g, { jump: true });
    minY = Math.min(minY, g.py);
  }
  check("↑押し続けで登れる（離れない）", y0 - minY >= 220,
    `rise=${Math.round(y0 - minY)} attached=${!!g.ropeAnchor}`);
  // 横移動と解除（掛け直した直後の長いロープで振る）
  g.tryRope();
  place(g, a.x, a.y + 430, 0);
  g.py = a.y + 430 - 44; g.grounded = false;
  g.ropeCdUntil = 0;
  g.tryRope();
  const x0 = g.px;
  for (let i = 0; i < 60; i++) step(g, { right: true });
  check("ロープ中に横へ振れる", Math.abs(g.px - x0) > 30, `dx=${Math.round(g.px - x0)}`);
  g.tryRope();
  check("もう一度で解除できる", !g.ropeAnchor, "");
  // 技なしでは使えない
  const g2 = makeGame([]);
  place(g2, a.x, a.y + 430, 0); g2.py = a.y + 430 - 44; g2.grounded = false;
  check("技なしではロープ不可", g2.tryRope() === false && !g2.ropeAnchor, "");
}
// 探索: 洞窟なし・各階右端に分岐/隠し部屋/報酬・無駄ジャンプ台なし
{
  check("洞窟地形が残っていない",
    !gameSrc.includes("洞窟の天井") && !gameSrc.includes("caveBranch") &&
    !gameSrc.includes("drawCaveDressing"), ""); // 宝箱の所持キーは互換のため維持
  const g = makeGame(ALL_TECHS);
  // 1階探索帯（S=3360..26760, 床700）のジャンプ台
  const wingSprings = g.scene.springs.filter((s: any) =>
    s.x > 3360 && s.x < 26760 && Math.abs(s.y - 700) < 1300);
  check("探索帯に無駄ジャンプ台がない", wingSprings.length === 0,
    `n=${wingSprings.length}`);
  const rewards = G.EXPLORE_REWARDS;
  check("各階右端まで探索報酬がある",
    rewards.length === 24 && rewards.every((r: any) => r.x > 9000),
    `n=${rewards.length}`);
  const fake = g.scene.fakeWalls.filter((f: any) => Math.abs(f.y + f.h - 700) < 10);
  check("隠し部屋の偽壁がある", fake.length >= 2, `n=${fake.length}`);
}
// マップ: 背景グラデーション一致・金の枠・壁の向こう隠し
check("ミニマップ背景が階の空色グラデーション",
  appSrc.includes("miniSky") && appSrc.includes("skyTop"), "");
check("マップに金の二重枠", appSrc.includes("cg-map-frame"), "");
check("ミニマップは壁の向こうを隠す", appSrc.includes("occludedByWall"), "");
// 改行: 文節単位
check("改行が文節単位（auto-phrase）", css.includes("auto-phrase"), "");
finish();
