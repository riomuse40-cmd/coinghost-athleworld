// 誘導文字削除と遊んで覚える案内広場
// (packet main-tutorial-guide-plaza-2026-12-23)
//   bun sim/main-tutorial-guide-sim.ts
import { readFileSync } from "node:fs";
import { check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const gameSrc = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");
const guideSrc = readFileSync(new URL("../client/src/guide-entries.ts", import.meta.url), "utf8");

// 1. 誘導文字0件: 立て札・施設案内・探索案内・タイトル誘導カードなし
{
  const g = makeGame();
  check("立て札の誘導文字0件", g.scene.hints.length === 0,
    `hints=${g.scene.hints.length}`);
  check("施設案内の誘導文字なし", !gameSrc.includes("facilityHint"),
    "facilityHint実装の有無");
  check("タイトル誘導カードなし",
    !app.includes("cg-title-flow") && !app.includes("遊びの流れ"),
    "タイトル誘導カードの有無");
  const obj = g.objectiveText();
  check("塔内の誘導文なし", obj === "", `objective=「${obj}」`);
}

// 2. 1階案内広場: 入口があり、体験ボタンで各機能へ実際に入れる
{
  const g = makeGame();
  const guide = g.scene.doors.filter((d: any) => d.kind === "guide");
  check("1階に案内広場の入口が1件",
    guide.length === 1 && guide[0].label === "案内広場" &&
    Math.abs(guide[0].y - 700) < 1,
    `guide=${JSON.stringify(guide.map((d: any) => [d.x, d.y, d.label]))}`);
  check("案内広場パネルに体験入口がある",
    app.includes("案内広場") && app.includes("guidePanel") &&
    app.includes("ゲームを遊ぶ") &&
    app.includes("race: () => openRace()") &&
    app.includes("play: () => openPlay()") &&
    app.includes("gamble: () => openGamble()"),
    "案内広場パネルと体験ボタンの有無");
}

// 3. 未開放機能は案内広場でも表示しない
check("未開放の決闘・ショップ・庭は案内広場に出ない",
  guideSrc.includes("show: flags.duelFound") &&
  guideSrc.includes("show: flags.shopUnlocked") &&
  guideSrc.includes("show: flags.practiceUnlocked") &&
  guideSrc.includes(".filter((g) => g.show)") &&
  app.includes("shownGuideEntries({"),
  "案内広場の開放条件分岐を確認");

coreRegression();
finish();
