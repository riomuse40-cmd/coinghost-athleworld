// Slice1 (2026-12-23 user): minimap must be visible during
// play (it vanished in the whole workshop incl. spawn and sat
// 15.5rem down), terrain is a similar reduction, workshop-only
// teleport, and 「聖夜」 wording becomes 「クリスマス」.
import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) fails++;
};
check("聖夜表記0件", !game.includes("聖夜") && !app.includes("聖夜"));
check("クリスマス表記あり", (game.match(/クリスマス/g) ?? []).length >= 5,
  `count=${(game.match(/クリスマス/g) ?? []).length}`);
const miniBtn = app.slice(app.indexOf("cg-minimap absolute") - 200,
  app.indexOf("cg-minimap absolute") + 500);
check("ミニマップ常時表示（工房で消えない）",
  !miniBtn.includes("opacity-0") && !miniBtn.includes("max-height:480px]:hidden"),
  miniBtn.replace(/\s+/g, " ").slice(0, 220));
const top = /top-\[([\d.]+)rem\]/.exec(miniBtn);
check("ミニマップは上部ボタン列の直下（top<=9rem）",
  !!top && Number(top[1]) <= 9, `top=${top?.[1]}rem`);
// similar reduction: uniform scale via viewBox + meet
check("相似縮小（preserveAspectRatio meet）",
  app.includes('preserveAspectRatio="xMidYMid meet"'));
// workshop-only teleport + no duel/rebirth leak in minimap spots
check("地図移動は工房のみ", game.includes('if (kind !== "workshop"'));
check("ミニマップ印は工房だけ",
  !/kind: "(door|explore)"/.test(game.slice(game.indexOf("private miniSpots"), game.indexOf("private miniMap"))));
console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
