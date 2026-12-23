// 工房へ戻る削除・扉完全削除（遊び系以外）
// (packet main-no-doors-workshop-return-2026-12-23,
//  SPEC-2026-12-23.5, ユーザー指示2026-12-23 19:25)
//   bun sim/main-no-doors-workshop-return-2026-12-23-sim.ts
//
// 是正前は「工房へ戻る」導線と遊び系以外の扉（移動ドア）が
// 残っていて FAIL（終了コード1）、是正後は ALL PASS。
import { readFileSync } from "node:fs";
import {
  G, check, finish, makeGame, step, place, coreRegression,
} from "./main-slice-harness.ts";

const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

// ---- 1. 移動ドア（kind=move）が世界に1つもない ----
{
  const g = makeGame();
  const doors = g.scene.doors;
  const moves = doors.filter((d: any) => d.kind === "move");
  check("移動ドア0件", moves.length === 0,
    `move=${moves.length} 全入口=${doors.length} ` +
    moves.slice(0, 3).map((d: any) => d.label).join("/"));
  const allowed = new Set(["stair", "shop", "trade", "arena",
    "practice", "race", "play", "gamble", "guide"]);
  const bad = doors.filter((d: any) => !allowed.has(d.kind));
  check("入口は施設・遊び系・階段だけ", bad.length === 0,
    `想定外=${bad.map((d: any) => d.kind).join(",")}`);
  const badLabel = doors.filter((d: any) =>
    /扉|工房へ戻る|下の階|一気に降りる|決闘の門/.test(
      `${d.label} ${d.prompt}`));
  check("札・案内に扉の言葉なし", badLabel.length === 0,
    badLabel.map((d: any) => d.label).join("/"));
}

// ---- 2. 「工房へ戻る」ボタン・案内が全画面にない ----
check("工房へ戻るボタンなし（ポーズ・地図）",
  !app.includes("工房へ戻る") && !app.includes("今いる階の工房へ") &&
  !app.includes("returnToWorkshop"),
  `工房へ戻る=${app.includes("工房へ戻る")} ` +
  `今いる階の工房へ=${app.includes("今いる階の工房へ")} ` +
  `returnToWorkshop呼出=${app.includes("returnToWorkshop")}`);
check("案内文に扉・移動ドアの言葉なし",
  !/星屑の扉|決闘の門|戻る扉|移動ドア|進むドア|左のドア|ドアへ|扉と店|西端の扉/.test(
    app + gameSrc),
  "扉まわりの旧案内の残存を確認");

// ---- 3. 階移動は階段アスレのみ（頂上→秘回廊も階段） ----
{
  const g = makeGame();
  const stairs = g.scene.doors.filter((d: any) => d.kind === "stair");
  const summitStair = stairs.find(
    (d: any) => d.toFloorY === 700 - 7 * 1950);
  check("階段は6階ぶん＋頂上から秘回廊",
    stairs.length === 7 && !!summitStair &&
    stairs.every((d: any) => d.label === "" && d.prompt === ""),
    `階段=${stairs.length} 頂上階段=${!!summitStair}`);
  // 頂上の階段を登ると秘回廊へ着く
  const g2 = makeGame();
  g2.save.crown = true;
  if (summitStair) {
    g2.px = summitStair.x - 17; g2.py = summitStair.y - 44;
    g2.grounded = true; g2.districtId = 8;
    g2.tryStair(summitStair);
  }
  check("頂上の階段で秘回廊へ", !!summitStair && g2.districtId === 7 &&
    Math.abs(g2.py + 44 - (700 - 7 * 1950)) < 1,
    `district=${g2.districtId} feet=${Math.round(g2.py + 44)}`);
}

// ---- 4. 下の階へは西端から地形を降りる（扉なし） ----
{
  // 2〜6階→下の階、秘回廊→頂上、頂上→6階
  const cases: [number, number, number][] = [
    // [開始district, 西端world x, 開始floorY]
    [2, G.FLOOR_OFF[2], 700 - 1950],
    [3, G.FLOOR_OFF[3], 700 - 2 * 1950],
    [4, G.FLOOR_OFF[4], 700 - 3 * 1950],
    [5, G.FLOOR_OFF[5], 700 - 4 * 1950],
    [6, G.FLOOR_OFF[6], 700 - 5 * 1950],
    [7, G.FLOOR_OFF[7], 700 - 7 * 1950],
    [8, G.FLOOR_OFF[8], 700 - 6 * 1950],
  ];
  const want: Record<number, number> = {
    2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 8, 8: 6,
  };
  for (const [from, edgeX, F] of cases) {
    const g = makeGame();
    place(g, edgeX + 70, F);
    g.districtId = from;
    // walk west off the edge and keep heading west,
    // hopping down whatever climb shelf of the floor
    // below catches the fox: the drop itself is the
    // route down, no door, no button
    let arrived = false;
    let phase = 0; // 0 walk off edge, 1 steer east falling,
    // 2 walk east into the workshop of the floor below
    for (let i = 0; i < 60 * 12; i++) {
      const feet = g.py + 44;
      if (phase === 0 && g.px + 17 < edgeX - 60) phase = 1;
      if (phase === 1 && g.grounded && feet > F + 200) phase = 2;
      step(g, phase === 0 ? { left: true }
        : phase === 1 ? { right: g.vx < -40 }
        : { right: true,
            // drop through a climb shelf with a down tap,
            // the same move a player makes there
            down: g.grounded && feet < F + 1500 && i % 90 === 0 });
      if (g.districtId === want[from] && g.grounded &&
          feet > F + 900) { arrived = true; break; }
    }
    check(`${from}→${want[from]} 西端から降りて到着`,
      arrived,
      `district=${g.districtId} feet=${Math.round(g.py + 44)} ` +
      `cx=${Math.round(g.px + 17)}`);
  }
}

// ---- 5. 探索の野は地面が続き歩いて帰れる（帰り扉なし） ----
{
  const g = makeGame();
  for (let id = 1; id <= 6; id++) {
    const S = id === 1 ? 1400 + 1960 : G.FLOOR_OFF[id] + G.FLOOR_W;
    const F = 700 - (id - 1) * 1950;
    const E = S + G.EXPLORE_W;
    const grounds = g.scene.solids.filter((s: any) =>
      s.kind === "ground" && s.y === F && s.x < E && s.x + s.w > S)
      .sort((a: any, b: any) => a.x - b.x);
    let cover = S;
    for (const gr of grounds)
      if (gr.x <= cover + 1) cover = Math.max(cover, gr.x + gr.w);
    check(`${id}階 探索の地面が途切れず歩いて帰れる`,
      cover >= E - 1, `地面到達=${cover - S}/${G.EXPLORE_W}`);
  }
}

// ---- 6. 遊び系・施設の入口は残り、未開放決闘は出ない ----
{
  const g = makeGame();
  const kinds = new Set(g.scene.doors.map((d: any) => d.kind));
  check("遊び系・施設の入口が残っている",
    ["play", "gamble", "race", "guide", "shop", "trade",
     "arena", "practice"].every((k) => kinds.has(k)),
    [...kinds].join(","));
  const hallDuel = g.scene.doors.find((d: any) => d.hallDuel);
  check("1階の決闘入口は発見後のみ表示",
    !!hallDuel && gameSrc.includes("d.hallDuel && !this.duelFound()"),
    `hallDuel=${!!hallDuel}`);
  check("未開放決闘は手引きにも出ない",
    !app.includes("決闘の門は3階") &&
    app.includes("hud?.duelFound ? \"決闘場は3階"),
    "手引きの決闘文が発見条件付きか確認");
}

// ---- 7. 地図は工房スポットのみ・扉記号なし ----
{
  const g = makeGame();
  g.save.cleared = [1];
  g.save.discovered = [1, 2];
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = -1000; g.emitHud();
  const spots = hud?.mini?.spots ?? [];
  check("地図スポットは工房だけ",
    spots.length > 0 && spots.every((s: any) => s.kind === "workshop"),
    spots.map((s: any) => s.kind).join(","));
  check("地図から扉へは移動できない",
    g.teleportToSpot("door", 1) === false &&
    g.teleportToSpot("workshop", 2) === true,
    "door拒否・到達済み工房は可");
}

coreRegression();
finish();
