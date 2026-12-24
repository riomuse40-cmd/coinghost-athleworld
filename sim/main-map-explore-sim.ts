// 地図移動は工房のみ・探索洞窟化・東の野表示削除
// (packet main-map-explore-cave-2026-12-23)
//   bun sim/main-map-explore-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");

// 1. 地図移動は工房のみ
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.discovered = [1, 2, 3];
  const mini = g.miniMap();
  const kinds = new Set(mini.spots.map((s: any) => s.kind));
  check("地図の移動地点は工房のみ",
    kinds.size === 1 && kinds.has("workshop") && mini.spots.length === 8,
    `kinds=${[...kinds].join(",")} spots=${mini.spots.length}`);
  check("扉・東の野への地図移動は拒否",
    g.teleportToSpot("door", 2) === false &&
    g.teleportToSpot("explore", 1) === false &&
    g.teleportToSpot("workshop", 2) === true,
    "teleportToSpotの種別判定");
  check("地図画面に扉・東の野の移動ボタンなし",
    !app.includes("東の野の入口") &&
    !app.includes('(["workshop", "door", "explore"]') &&
    !app.includes("東の野・台座") && !app.includes("東の野・探索武器"),
    "地図画面の移動ボタンと東の野表示");
}

// 2. 探索は各階右端までの空間自体（別洞窟なし）で、
// 地形は EXPLORE_TERRAIN 表で階ごとに作り直され、分岐・
// 隠し部屋を持ち、地面で帰れる（2026-12-24 スライス4で
// 旧「洞窟形の天井・垂れ壁」基準を現仕様へ更新）
{
  const g = makeGame();
  for (let id = 1; id <= 6; id++) {
    const S = id === 1 ? 1400 + 1960 : G.FLOOR_OFF[id] + G.FLOOR_W;
    const F = 700 - (id - 1) * 1950;
    const E = S + G.EXPLORE_W;
    const inField = g.scene.solids.filter((s: any) =>
      s.x >= S && s.x < E && s.y <= F && s.y > F - 1700);
    const shelves = inField.filter((s: any) =>
      s.y < F - 120 &&
      ["cloud", "platform", "ice"].includes(s.kind));
    const heights = new Set(shelves.map((s: any) =>
      Math.round((F - s.y) / 60)));
    const fake = g.scene.fakeWalls.filter((w: any) =>
      w.x >= S && w.x < E && w.y <= F && w.y > F - 1700);
    const springs = g.scene.springs.filter((sp: any) =>
      sp.x > S && sp.x < E && sp.y <= F && sp.y > F - 1700);
    const terrain = (G.EXPLORE_TERRAIN ?? [])
      .find((t: any) => t.floor === id);
    // 地面が途切れず続く（歩いて進め、地上を帰れる）
    const grounds = g.scene.solids.filter((s: any) =>
      s.kind === "ground" && s.y === F && s.x < E && s.x + s.w > S)
      .sort((a: any, b: any) => a.x - b.x);
    let cover = S;
    for (const gr of grounds) if (gr.x <= cover + 1) cover = Math.max(cover, gr.x + gr.w);
    const ped = g.scene.pedestals.find((p: any) => p.floorId === id);
    const backDoors = g.scene.doors.filter((d: any) =>
      d.x > S && d.x < E && Math.abs(d.y - F) < 1);
    check(`${id}階 探索は右端空間で台座に届き地面で帰れる`,
      !!terrain && shelves.length >= 24 && heights.size >= 8 &&
      fake.length >= 2 && springs.length === 0 &&
      cover >= E - 1 && !!ped && ped.x > S && ped.x < E &&
      backDoors.length === 0,
      `棚${shelves.length} 高さ${heights.size}種 偽壁${fake.length} ` +
      `台${springs.length} 地面到達${cover - S}/${G.EXPLORE_W} ` +
      `台座x=${ped?.x} 帰り扉${backDoors.length} 動き=${terrain?.move}`);
  }
}

// 3. 左上説明文の重なり0: 情報欄は1列で、誘導文は出ない
check("左上情報欄は1列・誘導文なし",
  app.includes("cg-hud-info") && app.includes("flex-col") &&
  !app.includes("cg-hud-objective"),
  "HUD情報欄の組み方");

coreRegression();
finish();
