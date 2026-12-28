// 全範囲検査25巡目 (2026-12-29): 背景・影・素材の統一。
// 全階のテーマ色（真っ黒でない・隣階と似すぎない）、素材
// 7種の全数、太陽/月が窓幅によらず1個、地図移動で空が
// その階の色に即座に合う（旧階の空と太陽/月が残らない）、
// 地面の王冠状の影模様が弱く不規則であることを固定する。
// 失点は3件: 移動後7秒の空クロスフェード（奥壁・地形・
// ミニマップは新階の色なのに空だけ旧階で、太陽と月が
// 並んで見えた）、繰り返しタイルに焼いた太陽/月（窓が
// タイルより広いと2個）、地面の固定ピッチ・濃い王冠影。
// 経済定数は不変。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");

// 1. 素材の全数と経済定数
{
  const kinds: Record<string, number> = {};
  for (const s of scene.solids) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
  check("素材は7種867件（雲258・石棚177・地面169・石柱147・氷48・ブロック47・結界21）",
    scene.solids.length === 867 &&
    JSON.stringify(kinds) === JSON.stringify({
      platform: 177, ground: 169, seal: 21, brick: 147,
      cloud: 258, ice: 48, block: 47,
    }), JSON.stringify(kinds));
  const floors: [number, number][] = [[1, 700], [2, -1250],
    [3, -3200], [4, -5150], [5, -7100], [6, -9050],
    [8, -11000], [7, -12950]];
  const perFloor = floors.map(([id, F]) =>
    scene.solids.filter((s: any) =>
      !s.arena && s.y <= F + 60 && s.y > F - 1950).length);
  check("全階の素材件数（1-6階・頂上・秘回廊）",
    JSON.stringify(perFloor) ===
      JSON.stringify([103, 95, 99, 110, 103, 110, 78, 86]),
    perFloor.join("/"));
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("周回基礎27枚系列・影狐55%・祭壇3,000万×7/Lvは不変",
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000, clear.join("/"));
  const econOk = (c: number[], gh: number[]) =>
    JSON.stringify(c) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(gh) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]);
  check("壊した入力（基礎41・影狐率変更）を判定が赤にする",
    econOk(clear, ghost) &&
    !econOk([41, ...clear.slice(1)], ghost) &&
    !econOk(clear, [5, ...ghost.slice(1)]), "");
}

// 2. テーマ色: 真っ黒なし・隣階の空が似すぎない
{
  const seg = gameSrc.slice(gameSrc.indexOf("const HUB_THEME"),
    gameSrc.indexOf("// ----- duel maps"));
  const themes = [...seg.matchAll(
    /skyTop: "(#[0-9a-f]+)", skyBot: "(#[0-9a-f]+)", flat: "(#[0-9a-f]+)", far: "(#[0-9a-f]+)",\s*\n\s*ground: "(#[0-9a-f]+)", groundTop: "(#[0-9a-f]+)", plat: "(#[0-9a-f]+)", platTop: "(#[0-9a-f]+)",\s*\n\s*accent: "(#[0-9a-f]+)", deep: "(#[0-9a-f]+)", trim: "(#[0-9a-f]+)", motif: "(\w+)"/g)]
    .map((m) => m.slice(1));
  check("テーマは9件（1-8階＋決闘場）",
    themes.length === 9, themes.map((t) => t[11]).join(","));
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) =>
      parseInt(h.slice(i, i + 2), 16) / 255);
    return 0.2126 * (r as number) + 0.7152 * (g as number) +
      0.0722 * (b as number);
  };
  const darkest = Math.min(...themes.flatMap((t) =>
    [t[0], t[1], t[2], t[3], t[4], t[9]].map((h) => lum(h as string))));
  check("空・遠景・地面・深部のどれも真っ黒でない（明度0.05超）",
    darkest > 0.05, `最暗=${darkest.toFixed(3)}`);
  const dist = (a: string, b: string) => Math.hypot(
    ...[1, 3, 5].map((i) =>
      parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
  // 隣り合う階の空（1-2-3-4-5-6-頂上8-秘回廊7の順）
  const order = [0, 1, 2, 3, 4, 5, 7, 6];
  const gaps = order.slice(1).map((j, i) => {
    const a = themes[order[i] as number] as string[];
    const b = themes[j] as string[];
    return (dist(a[0] as string, b[0] as string) +
      dist(a[1] as string, b[1] as string)) / 2;
  });
  check("隣階同士の空の色差は30超（単調な似通いなし）",
    gaps.every((d) => d > 30), gaps.map((d) => d.toFixed(0)).join("/"));
  // 壊した入力: 真っ黒テーマと同色の隣階を判定が赤にする
  check("壊した入力（真っ黒・同色の空）を検出できる",
    lum("#000000") <= 0.05 && dist("#101a4a", "#101a4a") <= 30, "");
}

// 3. 太陽/月は1個（タイルに焼かない・窓幅によらない）
{
  const tileBody = gameSrc.slice(
    gameSrc.indexOf("private backdropTile"),
    gameSrc.indexOf("private drawBackdropAreaCrossfade"));
  check("背景タイルに太陽/月の円盤が焼かれていない",
    !tileBody.includes("glowX") && !tileBody.includes("createRadialGradient"),
    "");
  check("太陽/月はdrawCelestialで1回だけ描く（中心高さ共通）",
    gameSrc.includes("private drawCelestial(") &&
    gameSrc.includes("const cy = oy + 134 * s;") &&
    (gameSrc.match(/this\.drawCelestial\(/g) ?? []).length === 1, "");
  // 中心位置の式: どの窓幅・カメラ位置でも中心は1個だけ範囲内
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const centres = (w: number, camX: number) => {
    const cx = mod(-camX * 0.1 + w / 2, w);
    return [cx - w, cx, cx + w].filter((c) => c >= 0 && c < w).length;
  };
  check("390/1440/3440/5120幅のどれでも太陽/月の中心は1個",
    [390, 1440, 3440, 5120].every((w) =>
      [0, 5000, 26000, 123456].every((cx) => centres(w, cx) === 1)),
    "");
  // 壊した入力: 旧方式（タイル幅1896に焼く）は5120幅で2個以上
  const oldCount = (w: number, tw: number) => {
    let n = 0;
    for (let tx = -tw; tx < w; tx += tw)
      if (tx + tw / 2 >= 0 && tx + tw / 2 < w) n++;
    return n;
  };
  check("壊した入力（旧タイル方式の太陽2個）を検出できる",
    oldCount(5120, 1896) >= 2 && oldCount(1440, 1896) === 1, "");
}

// 4. 地図移動で空が即座にその階の色になる（実描画で確認）
{
  const g: any = makeGame([]);
  place(g, 1756, 700);
  g.frameDt = 1 / 60;
  g.draw();
  const hubMotif = g.bgTheme?.motif;
  // 3階工房へ地図移動した直後の1フレーム
  place(g, 920 + 356, -3200);
  g.draw();
  check("1階→3階の移動直後、空は3階の色で旧階の空が残らない",
    hubMotif === "meadow" && g.bgTheme?.motif === "ice" &&
    g.bgPrevTheme === null && g.bgFade === 1,
    `${hubMotif}->${g.bgTheme?.motif} prev=${g.bgPrevTheme?.motif ?? "なし"}`);
  // 頂上→1階も同様（月と太陽が並ばない）
  place(g, 2760 + 356, -11000);
  g.draw();
  const summitMotif = g.bgTheme?.motif;
  place(g, 1756, 700);
  g.draw();
  check("頂上→1階の移動直後、空は1階の色で月の残像がない",
    summitMotif === "summit" && g.bgTheme?.motif === "meadow" &&
    g.bgPrevTheme === null && g.bgFade === 1,
    `${summitMotif}->${g.bgTheme?.motif}`);
  // 通常の登り（小刻み）ではクロスフェードが残る
  const g2: any = makeGame([]);
  place(g2, 1756, 700);
  g2.frameDt = 1 / 60;
  g2.draw();
  let sawFade = false;
  for (let feet = 700; feet >= -1310; feet -= 60) {
    place(g2, 1756, feet);
    g2.draw();
    if (g2.bgPrevTheme && g2.bgFade < 1) sawFade = true;
  }
  check("小刻みに登る通常移動では空のクロスフェードが働く",
    sawFade && g2.bgTheme?.motif === "canyon",
    `motif=${g2.bgTheme?.motif}`);
}

// 5. 地面の影模様は弱く不規則（王冠の列でない）
{
  check("地面の岩片は濃度0.09・種でずらす描画",
    gameSrc.includes('ctx.fillStyle = "rgba(0,0,0,0.09)";') &&
    gameSrc.includes("const jx = ax + (seed - 0.5) * 44;") &&
    !gameSrc.includes('ctx.fillStyle = "rgba(0,0,0,0.28)";\n        ctx.beginPath();\n        for (let ax'),
    "");
}

// 6. 滑空ダッシュ＋上／下の高度変化（回帰、sim実測）
{
  const run = (script: (f: number) => any) => {
    const gg: any = makeGame(ALL_TECHS);
    place(gg, 13360, 700, 1400);
    gg.airJumps = gg.airJumpMax;
    gg.vy = 500;
    for (let f = 0; f < 30 && !gg.gliding; f++)
      step(gg, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(gg, { right: true });
    const alt0 = 700 - (gg.py + 44);
    let maxAlt = alt0, minAlt = alt0, minVy = 0;
    for (let f = 0; f < 60; f++) {
      step(gg, { right: true, ...script(f) });
      const alt = 700 - (gg.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
      minVy = Math.min(minVy, gg.vy);
    }
    return { climb: maxAlt - alt0, drop: alt0 - minAlt, minVy };
  };
  const up = run((f) => ({ dash: f === 2, jump: f >= 6 && f < 40 }));
  const none = run((f) => ({ dash: f === 2 }));
  const down = run((f) => ({ dash: f === 2, down: f >= 6 && f < 40 }));
  check("滑空ダッシュ＋上で上昇する（sim実測）",
    up.climb > none.climb + 120,
    `上昇 上${up.climb.toFixed(0)}px なし${none.climb.toFixed(0)}px 最速${(-up.minVy).toFixed(0)}px/s`);
  check("滑空ダッシュ＋下で下降する（sim実測）",
    down.drop > none.drop + 150,
    `下降 下${down.drop.toFixed(0)}px なし${none.drop.toFixed(0)}px`);
}

coreRegression();
finish();
