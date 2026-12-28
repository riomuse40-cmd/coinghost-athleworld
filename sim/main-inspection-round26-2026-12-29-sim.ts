// 全範囲検査26巡目 (2026-12-29): カメラと壁際の見え方。
// 全階・全区画（工房/広間/探索東端/決闘場/庭）の区画境界と
// 収まったカメラのはみ出し0、見える範囲が階で変わらないこと、
// 窓幅ごとの見える幅、落下・西端落下で狐が画面端に張り付か
// ないことを固定する。失点は1件: 階の西端から落ちると区画が
// 着地まで旧階に残り、狐が1950pxの落下を画面下端（中心が
// screenY 1.00）と左端に張り付いたまま落ち、着地先が見えな
// かった。区画の残り3辺も狐が越えたときだけ狐に付いて行く
// ようにした（cg-cam-fall-r26）。壁の内側で壁際に立っても
// 向こうへはみ出さない。経済定数は不変。
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

const FLOORS: [number, number][] = [[1, 700], [2, -1250],
  [3, -3200], [4, -5150], [5, -7100], [6, -9050],
  [8, -11000], [7, -12950]];

// 1. 区画の全数と経済定数
{
  const rows = FLOORS.map(([id, F]) => {
    const b = G.cameraCompartmentBounds({
      districtId: id, px: G.floorOff(id) + 700, py: F - 44,
      inArena: false, inPractice: false });
    return [id, b.x0, b.x1, b.y0, b.y1];
  });
  check("全階の区画境界（横は地形端・縦はF-1520〜F+330）",
    JSON.stringify(rows) === JSON.stringify([
      [1, 0, 26760, -820, 1030], [2, 460, 26460, -2770, -920],
      [3, 920, 26920, -4720, -2870], [4, 1380, 27380, -6670, -4820],
      [5, 1840, 27840, -8620, -6770], [6, 2300, 28300, -10570, -8720],
      [8, 2760, 28760, -12520, -10670],
      [7, 3220, 29220, -14470, -12620]]),
    rows.map((r) => r.join(":")).join(" "));
  const arena = G.cameraCompartmentBounds({ districtId: 1,
    px: 700, py: 2600, inArena: true, inPractice: false });
  const prac = G.cameraCompartmentBounds({ districtId: 1,
    px: 700, py: 7200, inArena: false, inPractice: true });
  check("決闘場・庭の区画境界",
    arena.x0 === 0 && arena.x1 === 2600 &&
    arena.y0 === 660 && arena.y1 === 2980 &&
    prac.x0 === 0 && prac.x1 === 5820 &&
    prac.y0 === 2610 && prac.y1 === 7530,
    `arena=${JSON.stringify(arena)} prac=${JSON.stringify(prac)}`);
  const params = [1, 2, 3, 4, 5, 6, 7, 8].map((id) =>
    JSON.stringify(G.cameraParamsForFloor(id)));
  check("カメラ定数は全階同一（階で見える範囲が変わらない）",
    params.every((p) => p === params[0]), "");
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

// 2. 窓幅ごとの見える範囲（通常の窓では幅1240・390幅680）
{
  const view = (w: number, h: number) => {
    const s = G.cameraViewScale(w, h);
    return [Math.round(w / s), Math.round(h / s)];
  };
  const table: [number, number, number, number][] = [
    [390, 844, 680, 1472], [390, 590, 680, 1029],
    [760, 590, 1240, 963], [1024, 768, 1240, 930],
    [1280, 800, 1240, 775], [1440, 900, 1240, 775],
    [1920, 1080, 1240, 698], [3840, 2160, 1240, 698],
  ];
  check("見える範囲は窓幅760以上で1240固定・390幅で680",
    table.every(([w, h, vw, vh]) => {
      const [aw, ah] = view(w, h);
      return aw === vw && ah === vh;
    }),
    table.map(([w, h]) => `${w}x${h}=${view(w, h).join("x")}`)
      .join(" "));
  // 短い窓・超横長窓は高さ560の歯止めが優先し幅が1240を
  // 超える（札が潰れないための既存の取捨。数値を固定して
  // 変化に気づけるようにする）
  check("短い窓・超横長窓の見える幅（高さ560優先の既存取捨）",
    JSON.stringify([view(1366, 605), view(2560, 1080),
      view(5120, 1440)]) ===
      JSON.stringify([[1264, 560], [1327, 560], [1991, 560]]),
    [view(1366, 605), view(2560, 1080), view(5120, 1440)]
      .map((v) => v.join("x")).join(" "));
}

// 3. 壁際・東端・工房で収まったカメラは区画からはみ出さない
{
  for (const [cssW, cssH] of [[1280, 800], [390, 844]] as
      [number, number][]) {
    let worstSpill = 0, spots = 0;
    for (const [id, F] of FLOORS) {
      const b = G.cameraCompartmentBounds({ districtId: id,
        px: G.floorOff(id) + 700, py: F - 44,
        inArena: false, inPractice: false });
      const cxs = [b.x0 + 40,
        G.floorOff(id) + (id === 1 ? 1400 : 0) + 700, b.x1 - 40];
      for (const cx of cxs) {
        const g: any = makeGame(ALL_TECHS);
        g.cssW = cssW; g.cssH = cssH; g.districtId = id;
        place(g, cx, F); g.grounded = true;
        g.frameDt = 1 / 60;
        for (let i = 0; i < 240; i++) g.draw();
        worstSpill = Math.max(worstSpill, b.x0 - g.camX,
          g.camX + g.viewW - b.x1, b.y0 - g.camY,
          g.camY + g.viewH - b.y1);
        spots++;
      }
    }
    check(`${cssW}幅: 全階24地点で収まったカメラのはみ出し0`,
      spots === 24 && worstSpill <= 1,
      `地点=${spots} 最大はみ出し=${worstSpill.toFixed(1)}px`);
  }
  // 壊した入力: はみ出し判定そのものが赤になる
  const spillOf = (camX: number, viewW: number, x1: number) =>
    Math.max(0, camX + viewW - x1);
  check("壊した入力（区画外へ300pxはみ出すカメラ）を検出できる",
    spillOf(25520, 1240, 26760) === 0 &&
    spillOf(25820, 1240, 26760) === 300, "");
}

// 4. 落下・西端落下で狐が画面端に張り付かない（実測）
{
  for (const [cssW, cssH, maxY] of [[1280, 800, 0.90],
      [390, 844, 0.95]] as [number, number, number][]) {
    const g: any = makeGame(ALL_TECHS);
    g.cssW = cssW; g.cssH = cssH; g.districtId = 2;
    place(g, 520, -1250); g.grounded = true;
    g.frameDt = 1 / 60;
    for (let i = 0; i < 120; i++) g.draw();
    let minX = 9, worstY = -9, landed = -1;
    for (let f = 0; f < 480; f++) {
      step(g, { left: true });
      g.frameDt = 1 / 60; g.draw();
      if (g.districtId === 1 && g.grounded) { landed = f; break; }
      if (f > 20) {
        minX = Math.min(minX, (g.px + 17 - g.camX) / g.viewW);
        worstY = Math.max(worstY, (g.py + 22 - g.camY) / g.viewH);
      }
    }
    check(`${cssW}幅: 2階西端から1階へ落ちる間、狐は端に張り付かない`,
      landed > 0 && minX > 0.03 && worstY < maxY,
      `着地f=${landed} 最左=${minX.toFixed(3)} 最下=${worstY.toFixed(3)}`);
  }
  // 区画の辺は狐が越えたときだけ動く（壁際で立っても不変）
  const inside = G.cameraCompartmentBounds({ districtId: 2,
    px: 483, py: -1294, inArena: false, inPractice: false });
  const past = G.cameraCompartmentBounds({ districtId: 2,
    px: 283, py: -800, inArena: false, inPractice: false });
  check("壁の内側では区画不変・越えたら狐に付いて行く",
    inside.x0 === 460 && inside.y1 === -920 &&
    past.x0 === 300 - 160 && past.y1 === -800 + 44 + 330,
    `inside=${inside.x0}/${inside.y1} past=${past.x0}/${past.y1}`);
}

// 5. 区画移動のパン上限と滑空ダッシュ上下（回帰、sim実測）
{
  const g: any = makeGame(ALL_TECHS);
  g.cssW = 1280; g.cssH = 800;
  place(g, 200, 700); g.grounded = true;
  g.frameDt = 1 / 60;
  for (let i = 0; i < 120; i++) g.draw();
  let maxExcess = 0, pc = [g.camX, g.camY], pf = [g.px, g.py];
  for (let f = 0; f < 60 * 20; f++) {
    step(g, { right: true });
    g.frameDt = 1 / 60; g.draw();
    maxExcess = Math.max(maxExcess,
      Math.abs(g.camX - pc[0]) - Math.abs(g.px - pf[0]),
      Math.abs(g.camY - pc[1]) - Math.abs(g.py - pf[1]));
    pc = [g.camX, g.camY]; pf = [g.px, g.py];
  }
  check("歩行中のカメラ移動は狐の移動＋12px/frame以内（跳ねない）",
    maxExcess <= 13.5, `最大超過=${maxExcess.toFixed(1)}px/frame`);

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
