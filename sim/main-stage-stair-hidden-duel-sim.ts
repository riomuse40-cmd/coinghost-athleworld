// 階段状ステージ・未開放決闘の非表示・中間/誘導削除
// (packet main-stage-stair-hidden-duel-2026-12-22)
//   bun sim/main-stage-stair-hidden-duel-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const gameSrc = readFileSync(new URL("../client/src/game.ts", import.meta.url), "utf8");

// 1. 次階へは階段（扉移動の次階経路0件、階段が全階にある）
{
  const g = makeGame();
  const fwdDoors = g.scene.doors.filter((d: any) => d.opensWhenCleared !== undefined && d.kind === "move");
  const stairs = g.scene.doors.filter((d: any) => d.kind === "stair");
  check("次階への扉移動0件・階段が6階ぶん",
    fwdDoors.length === 0 && stairs.length === 6,
    `扉${fwdDoors.length}件 階段${stairs.length}件`);
  // 階段はクリア前は進めず、クリア後に登ると次階へ
  const g2 = makeGame(["double"]);
  const st = g2.scene.doors.find((d: any) => d.kind === "stair" && d.opensWhenCleared === 1);
  if (!st || typeof g2.tryStair !== "function") {
    check("階段はクリア前進めずクリア後に次階へ", false, "階段なし");
  } else {
    g2.px = st.x - 17; g2.py = st.y - 44; g2.grounded = true;
    const yBefore = g2.py;
    g2.tryStair(st);
    const blocked = g2.py === yBefore;
    g2.save.cleared.push(1);
    g2.tryStair(st);
    check("階段はクリア前進めずクリア後に次階へ",
      blocked && g2.py + 44 === st.toFloorY,
      `前py=${yBefore} 後feet=${g2.py + 44} 宛先=${st.toFloorY}`);
  }
}

// 2. 全階アスレの要求技・地形が階ごとに異なる
{
  const g = makeGame();
  const sigs = new Set<string>();
  for (let id = 1; id <= 6; id++) {
    const off = id === 1 ? 1400 : G.FLOOR_OFF[id];
    const F = 700 - (id - 1) * 1950;
    const icons = new Set(g.scene.solids
      .filter((s: any) => s.icon && s.x >= off + 700 && s.x < off + 1700 && s.y < F && s.y > F - 1100)
      .map((s: any) => s.icon));
    const spikes = g.scene.spikes.filter((s: any) =>
      s.x >= off + 700 && s.x < off + 1700 && s.y < F && s.y > F - 1100).length;
    const springs = g.scene.springs.filter((s: any) =>
      s.x >= off + 700 && s.x < off + 1700 && s.y <= F && s.y > F - 1100).length;
    sigs.add(`${[...icons].sort().join("+")}|トゲ${spikes}|バネ${springs}`);
  }
  check("全階アスレの地形・要求動作が階ごとに異なる",
    sigs.size === 6, [...sigs].join(" / "));
}

// 3. 未開放決闘: 左上ボタン・チャット定型文・マップに出ない
check("未開放時は左上の決闘ボタン非表示",
  app.includes("hud?.duelUnlocked && (") || app.includes("hud.duelUnlocked && ("),
  `条件付き=${app.includes("duelUnlocked && (")}`);
check("未開放時はチャット定型文に決闘なし",
  app.includes('hud?.duelUnlocked ? "決闘しよう！⚔"') ||
  app.includes("duelUnlocked ? ["),
  "定型文の条件分岐を確認");
check("未開放時はマップに決闘場の行なし",
  app.includes("hud?.duelFound") && app.includes("kind: \"arena\"") &&
  /duelFound \? \[\{ id: 9/.test(app),
  "地図の決闘場行が発見後のみ");

// 4. 中間地点・誘導表示0件、1階施設案内あり
{
  const g = makeGame();
  check("中間地点0件",
    g.scene.checkpoints.length === 0 && !gameSrc.includes('"中間地点"'),
    `checkpoints=${g.scene.checkpoints.length}`);
  const g2 = makeGame();
  const obj = g2.objectiveText();
  check("誘導の案内文なし（通常時）", obj === "", `objective=「${obj}」`);
  check("1階に案内広場があり誘導文字なし",
    gameSrc.includes("案内広場") && gameSrc.includes("ギャンブルホール") &&
    !gameSrc.includes("facilityHint"),
    "案内広場と誘導削除を確認");
}

// 5. 壁の向こう非表示・背景の段階遷移・ゴール高速通過
check("壁の向こうの宝は入るまで描かない",
  gameSrc.includes("behindFakeWall"),
  "behindFakeWall判定の有無");
{
  // 背景色: 階境界をまたぐ細かい刻みで色が段階的に変わる
  const cols = new Set<string>();
  for (let i = 0; i <= 20; i++) {
    const feetY = 700 - 1000 - i * 40; // 1階→2階境界付近
    cols.add(typeof G.themeBlendAt === "function" ? G.themeBlendAt(feetY).skyTop : "なし");
  }
  check("背景色が段階遷移する", cols.size >= 5, `色数${cols.size}/21刻み`);
}
{
  // ゴール: 高速で横切っても成立、橋の下は不成立
  const gx = 1440, gy = -60;
  const fast = G.goalTouched(gx - 400, gx + 400, gy - 44, gy - 44, false, gx, gy, gx - 110, gx + 176);
  const under = G.goalTouched(gx - 400, gx + 400, gy + 60, gy + 60, false, gx, gy, gx - 110, gx + 176);
  check("ゴール判定が高速通過でも成立・橋の下は不成立",
    fast === true && under === false, `高速=${fast} 橋下=${under}`);
}

coreRegression();
finish();
