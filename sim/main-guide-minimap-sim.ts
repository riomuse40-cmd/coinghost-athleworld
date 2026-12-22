// Guide / minimap / digits proof (2026-12-22,
// SPEC-2026-12-22.1 slice 1): useless guidance trimmed,
// the right-side map is a terrain minimap that follows the
// fox (shape / height / branches readable), the duplicate
// 「工房に戻る」 button is gone and reached workshops /
// doors / exploration entrances teleport from the minimap
// while unreached spots refuse, ability switches read
// ON/OFF, and huge numbers stay short enough that their
// type never shrinks under the floor.
//
//   bun sim/main-guide-minimap-sim.ts
//
// Exit code is non-zero if any check fails.
import { readFileSync } from "node:fs";
import {
  G, check, finish, makeGame, step, place, coreRegression,
} from "./main-slice-harness.ts";

const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

// ---- ability switches read ON/OFF, nothing else ----
check("能力入切はON/OFF表示",
  app.includes('a.on ? "ON" : "OFF"') &&
    !app.includes('? "入" : "切"') &&
    !app.includes('? "切" : "入"'),
  `ON/OFF=${app.includes('a.on ? "ON" : "OFF"')} 入切残り=${app.includes('? "入" : "切"')}`);

// ---- duplicate return button gone ----
check("重複した工房に戻るボタンなし",
  !app.includes('aria-label="工房に戻る"'),
  `aria工房に戻る=${app.includes('aria-label="工房に戻る"')}`);

// ---- guidance trimmed ----
{
  const g = makeGame(["double", "triple", "dash", "glide", "wallkick"]);
  g.inPractice = true;
  const practice = g.objectiveText();
  g.inPractice = false;
  // stand in the exploration field of floor 1
  place(g, 3360 + 3000, 700);
  g.districtId = 1;
  const explore = g.objectiveText();
  check("案内文が短い（庭・東の野）",
    practice.length <= 34 && explore.length <= 30,
    `庭${practice.length}字「${practice}」 東の野${explore.length}字「${explore}」`);
  check("能力まわりの案内文が短い",
    !app.includes("覚えた能力は全部、設定の「能力の入切」で個別に無効化できる"),
    "長い能力説明の残存なし");
}

// ---- minimap terrain + follow + spots ----
{
  const g = makeGame();
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = -1000; g.emitHud();
  const mini = hud?.mini;
  const kinds = new Set((mini?.terrain ?? []).map((r: any) => r.k));
  check("ミニマップ地形（形・高低・分岐）",
    !!mini && mini.terrain.length >= 40 && kinds.size >= 3 &&
      mini.spots.length === 8 &&
      mini.spots.every((s: any) => s.kind === "workshop"),
    mini
      ? `地形${mini.terrain.length}件 種類${[...kinds].join(",")} 地点${mini.spots.length}件`
      : "hud.mini なし");
  const x0 = mini?.px ?? -1;
  place(g, (g.px + 17) + 900, 700);
  g.lastHudAt = -1000; g.emitHud();
  check("ミニマップ現在地が追従",
    !!hud?.mini && Math.abs(hud.mini.px - x0 - 900) < 2,
    `px ${x0} -> ${hud?.mini?.px}`);
}

// ---- teleport: reached only ----
{
  const g = makeGame();
  check("テレポート入口がある",
    typeof g.teleportToSpot === "function",
    `teleportToSpot=${typeof g.teleportToSpot}`);
  if (typeof g.teleportToSpot === "function") {
    // floor 6 workshop is unreached on a fresh save
    const before = { x: g.px, y: g.py };
    const refused = g.teleportToSpot("workshop", 6);
    check("未到達の工房へは飛べない",
      refused === false && g.px === before.x && g.py === before.y,
      `refused=${refused} pos=${Math.round(g.px)},${Math.round(g.py)}`);
    // exploration entrance needs the floor cleared
    const refusedExplore = g.teleportToSpot("explore", 1);
    check("未クリア階の探索入口へは飛べない",
      refusedExplore === false,
      `refused=${refusedExplore}`);
    g.save.cleared = [1];
    g.save.discovered = [1, 2];
    const okExplore = g.teleportToSpot("explore", 1);
    check("探索入口へは地図移動できない（工房のみ）",
      okExplore === false,
      `ok=${okExplore} cx=${Math.round(g.px + 17)}`);
    const okWorkshop = g.teleportToSpot("workshop", 2);
    check("到達済み工房へ飛べる",
      okWorkshop === true && g.districtId === 2,
      `ok=${okWorkshop} district=${g.districtId} cx=${Math.round(g.px + 17)}`);
    const okDoor = g.teleportToSpot("door", 2);
    check("扉へは地図移動できない（工房のみ）",
      okDoor === false && g.districtId === 2,
      `ok=${okDoor} district=${g.districtId} cx=${Math.round(g.px + 17)}`);
    const refusedDoor = g.teleportToSpot("door", 5);
    check("未到達階の扉へは飛べない",
      refusedDoor === false,
      `refused=${refusedDoor}`);
  }
}

// ---- huge numbers stay short; type floor held ----
{
  let worst = "", worstLen = 0;
  for (let e = 4; e <= 308; e += 3) {
    for (const m of [1, 1.2345, 9.999]) {
      const s = G.fmtShort(m * Math.pow(10, e));
      if (s.length > worstLen) { worstLen = s.length; worst = s; }
    }
  }
  for (const exp of [309, 500, 1000, 10000, 100000]) {
    const s = G.fmtCoinsExp(9.999e307, exp);
    if (s.length > worstLen) { worstLen = s.length; worst = s; }
    const t = G.fmtLog10(exp + 307);
    if (t.length > worstLen) { worstLen = t.length; worst = t; }
  }
  check("巨大数の表記が短い（12字以内）",
    worstLen <= 12,
    `最長${worstLen}字「${worst}」`);
  const clampMin = Math.min(...[...app.matchAll(
    /text-\[clamp\((\d+)px/g)].map((m) => Number(m[1])));
  check("所持金の文字サイズ下限15px以上",
    clampMin >= 15,
    `clamp下限=${clampMin}px`);
  // exact value still reachable: purse title carries full text
  check("正確な値はタイトルで確認できる",
    app.includes("title={hud ? `${hud.purseText}枚`"),
    "purse title あり");
}

coreRegression();
finish();
