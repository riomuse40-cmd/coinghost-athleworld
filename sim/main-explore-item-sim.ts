// 探索アイテム上限・転生非表示・壁キック全壁・鏡削除と決闘扉移設
// (packet main-explore-item-rebirth-wall-2026-12-23)
//   bun sim/main-explore-item-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression, step } from "./main-slice-harness.ts";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const gameSrc = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");

// 1. 探索アイテムはその階で取れる身体強化の強化まで・実用効果
{
  const floorTech: Record<number, string> = {
    1: "double", 2: "triple", 3: "dash", 4: "glide",
    5: "rope", 6: "rope", 7: "glide", 8: "rope",
  };
  const tier2 = G.EXPLORE_REWARDS.filter((d: any) => d.tier === 2);
  check("探索の技強化はその階の技まで",
    tier2.length === 8 &&
    tier2.every((d: any) => d.tech === floorTech[d.floor]),
    tier2.map((d: any) => `${d.floor}階:${d.tech ?? "なし"}`).join(" "));
  const g = makeGame();
  g.save.exploreRewards = G.EXPLORE_REWARDS.map((d: any) => d.id);
  check("探索アイテムの効果が実用帯",
    g.exploreRewardMul() >= 1.4 &&
    typeof g.exploreTechMul === "function" &&
    g.exploreTechMul("double") >= 1.08 &&
    g.exploreTechMul("dash") >= 1.08 &&
    g.exploreTechMul("rope") >= 1.08,
    `coin=${g.exploreRewardMul()} tech=${typeof g.exploreTechMul === "function" ? g.exploreTechMul("dash") : "なし"}`);
}

// 2. 未開放時は転生に触れる文を出さない
{
  const g = makeGame();
  const descs = G.EXPLORE_REWARDS.map((d: any) => d.desc).join(" ");
  check("探索アイテム説明に転生の文なし", !descs.includes("転生"), descs);
  check("未開放で転生文言を出す面がない",
    !app.includes("転生しても祭壇と装飾は残る") &&
    !app.includes("転生しても残る") &&
    !gameSrc.includes("（転生しても残る）"),
    "転生しても残る文の残存確認");
  void g;
}

// 3. 壁キックはどこの壁でも可能（刻み壁でない通常の壁で成立）
{
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  // 1階工房の西壁（通常の壁・刻みなし）の東面に張り付いて跳ぶ
  const wall = g.scene.solids.find((s: any) =>
    s.x === 0 && s.h > 1000 && !s.icon);
  // 滑空が開くと壁キックより滑空が優先される仕様のため、
  // 壁キック単体を測るこの検査では滑空を切っておく
  g.save.glideAuto = false;
  g.px = wall.x + wall.w + 2; g.py = wall.y + 600;
  g.airStartY = g.py;
  g.vx = 0; g.vy = 200; g.grounded = false; g.facing = -1; g.airJumps = 2;
  const vyBefore = g.vy;
  step(g, { left: true, jump: true });
  check("通常の壁でも壁キック成立",
    g.vy < vyBefore - 400,
    `vy ${vyBefore} -> ${Math.round(g.vy)} wallIcon=${wall.icon ?? "なし"}`);
}

// 4. 鏡0件・決闘扉は元鏡の場所・庭は全階クリア後開放で大改造
{
  const g = makeGame();
  const mirror = g.scene.doors.filter((d: any) =>
    d.kind === "wardrobe" || d.label === "衣装の鏡");
  const hallDuel = g.scene.doors.find((d: any) => d.hallDuel);
  check("衣装の鏡0件・決闘扉は元鏡の場所",
    mirror.length === 0 && hallDuel?.x === 140 &&
    !app.includes("衣装の鏡") && !gameSrc.includes("衣装の鏡"),
    `mirror=${mirror.length} duelX=${hallDuel?.x}`);
  const g2 = makeGame();
  g2.enterPractice();
  const lockedOut = !g2.inPractice;
  g2.save.crown = true;
  g2.enterPractice();
  check("試し跳びの庭は全階クリア後に開放",
    lockedOut && g2.inPractice === true,
    `未クリア入場=${!lockedOut} クリア後=${g2.inPractice}`);
  const pracSolids = g.scene.solids.filter((s: any) => s.y > 700 + 320);
  const pracSprings = g.scene.springs.filter((s: any) => s.y > 700 + 320);
  check("試し跳びの庭が大改造されている",
    pracSolids.length >= 60 && pracSprings.length >= 6 &&
    app.includes("hud?.practiceUnlocked && ("),
    `庭の地形${pracSolids.length} バネ${pracSprings.length}`);
}

coreRegression();
finish();
