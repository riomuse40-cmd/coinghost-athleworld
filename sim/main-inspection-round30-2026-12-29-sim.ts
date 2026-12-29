// 全範囲検査30巡目 (2026-12-29): 全階の上の階へ登る
// アスレ。1-6階の登り定義・ルート着地の支え・頭上空間・
// 登り区画の地形の重なり（継ぎ目を除く貫通）・各階の
// 身体能力強化が実際に必要か（跳躍到達の実測と門の
// 高さ差/横距離の比較）・カメラが全階1階と同じ見える
// 範囲か・開口雲が上の階の床と面一かを全数数える。
// 経済定数・価格・セーブ形式・カメラの見える範囲は不変。
//
//   bun sim/main-inspection-round30-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const F = (f: number) => f === 8 ? 700 - 6 * 1950
  : f === 7 ? 700 - 7 * 1950 : 700 - (f - 1) * 1950;
const OFF = (f: number) => G.floorOff(f) + (f === 1 ? 1400 : 0);

// 1. 総数・経済定数
{
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("登りは1-6階の6本・周回基礎27系列・影狐55%・祭壇不変",
    G.CLIMB_ATHLETIC.length === 6 &&
    G.CLIMB_ATHLETIC.every((d: any, i: number) =>
      d.floor === i + 1) &&
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000, clear.join("/"));
  const econOk = (c: number[]) => JSON.stringify(c) ===
    JSON.stringify([27, 405, 1800, 10500, 33000, 90000]);
  check("壊した入力（基礎41）を判定が赤にする",
    econOk(clear) && !econOk([41, ...clear.slice(1)]), "");
}

// 2. 各階の技とルート: 最終着地は上の階の床(h1950)
{
  const want = ["二段ジャンプ", "三段ジャンプ", "ダッシュ",
    "滑空", "星屑ロープ", "ロープ"];
  const rows: string[] = []; let ok = true;
  for (const d of G.CLIMB_ATHLETIC) {
    const last = d.route[d.route.length - 1];
    rows.push(`${d.floor}階 ${d.move} 区間${d.sections}` +
      ` 着地${d.route.length} 最終h${last[1]}`);
    if (!d.move.includes(want[d.floor - 1] as string) ||
        last[1] !== 1950 || d.sections !== 3) ok = false;
  }
  check("全6階の登りがその階の技を名指しし上の階の床で終わる",
    ok, rows.join(" / "));
}

// 3. ルート着地の支えと頭上空間（耳先56pxがめり込まない）
{
  const g: any = makeGame([]);
  let landings = 0, unsupported = 0, minHead = Infinity;
  const rows: string[] = [];
  for (const d of G.CLIMB_ATHLETIC) {
    let floorMin = Infinity;
    for (const [x, h] of d.route) {
      landings++;
      const wx = OFF(d.floor) + x, wy = F(d.floor) - h;
      const sup = g.scene.solids.some((s: any) =>
        Math.abs(s.y - wy) < 2 && wx >= s.x - 5 &&
        wx <= s.x + s.w + 5);
      if (!sup) unsupported++;
      for (const s of g.scene.solids)
        if (wx > s.x && wx < s.x + s.w &&
            s.y + s.h <= wy && s.y + s.h > wy - 220)
          floorMin = Math.min(floorMin, wy - (s.y + s.h));
    }
    minHead = Math.min(minHead, floorMin);
    rows.push(`${d.floor}階 頭上最小${floorMin === Infinity
      ? "なし" : Math.round(floorMin) + "px"}`);
  }
  check("全ルート着地に支えがあり頭上空間は58px以上",
    unsupported === 0 && minHead >= 58,
    `着地${landings} 支えなし${unsupported} ` + rows.join(" "));
  const headOk = (v: number) => v >= 58;
  check("壊した入力（頭上38px）を判定が赤にする",
    headOk(minHead) && !headOk(38), "");
}

// 4. 登り区画の地形: 継ぎ目(22px角)以外の重なりなし
{
  const g: any = makeGame([]);
  let overlaps = 0, joints = 0, climbSolids = 0;
  const rows: string[] = [];
  for (let f = 1; f <= 8; f++) {
    const box = g.scene.solids.filter((s: any) =>
      s.x + s.w > OFF(f) - 900 && s.x < OFF(f) + 1800 &&
      s.y < F(f) + 50 && s.y + s.h > F(f) - 2000);
    climbSolids += box.filter((s: any) =>
      s.route === "登り").length;
    let ov = 0;
    for (let i = 0; i < box.length; i++)
      for (let j = i + 1; j < box.length; j++) {
        const a = box[i], b = box[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) -
          Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) -
          Math.max(a.y, b.y);
        if (ox > 0 && oy > 0) {
          // 壁と床/屋根の角の継ぎ目だけ許す
          if (ox <= 44 && oy <= 22 ||
              ox <= 26 && oy <= 340) joints++;
          else { ov++; overlaps++; }
        }
      }
    rows.push(`${f}階 地形${box.length} 貫通${ov}`);
  }
  check("登り区画に継ぎ目以外の貫通なし・登り地形が全階にある",
    overlaps === 0 && climbSolids >= 50,
    `登り地形${climbSolids} 継ぎ目${joints} ` + rows.join(" "));
}

// 5. 跳躍到達の実測と門の必要性
{
  const height = (techs: string[], presses: number[]) => {
    const gg: any = makeGame(techs);
    place(gg, 10200, 700); gg.grounded = true;
    let maxAlt = 0;
    for (let f = 0; f < 300; f++) {
      const press = presses.includes(f);
      step(gg, { jump: press ||
        !presses.some((p) => f === p - 1) });
      maxAlt = Math.max(maxAlt, 700 - (gg.py + 44));
      if (f > 60 && gg.grounded) break;
    }
    return Math.round(maxAlt);
  };
  const h1 = height([], [0]);
  const h2 = height(["double"], [0, 34]);
  const h3 = height(["double", "triple"], [0, 34, 66]);
  // 門の高さ差: 1階428->720 / 2階1455->1860 / 6階1325->1860
  check("跳躍到達187/327/468で1階門292・2階門405・6階門535が技を要する",
    h1 === 187 && h2 === 327 && h3 === 468 &&
    292 > h1 && 292 < h2 && 405 > h2 && 405 < h3 &&
    535 > h3, `${h1}/${h2}/${h3}px`);
  const gateOk = (rise: number, without: number, withT: number) =>
    rise > without && rise < withT;
  check("壊した入力（門を低くした292->150）を判定が赤にする",
    gateOk(292, h1, h2) && !gateOk(150, h1, h2), "");
  // 横の門: 3階ダッシュ棚間310 / 4階滑空棚間380 /
  // 6階ダッシュ棚間280 は素の跳躍横距離より広い
  const jumpDist = (techs: string[], dash: boolean) => {
    const gg: any = makeGame(techs);
    place(gg, 10200, 700, 0);
    let startX = 0, air = false;
    for (let i = 0; i < 300; i++) {
      step(gg, { right: true, jump: i >= 30 && i < 48,
        dash: dash && i >= 32 });
      if (i === 30) startX = gg.px;
      if (i > 40 && !gg.grounded) air = true;
      if (air && gg.grounded) return Math.round(gg.px - startX);
    }
    return 0;
  };
  const plain = jumpDist(["double", "triple"], false);
  const dashed = jumpDist(["double", "triple", "dash"], true);
  check("横の門280-380pxは素の跳躍で届かずダッシュで届く",
    plain < 280 && dashed > 380,
    `素${plain}px ダッシュ${dashed}px`);
}

// 6. カメラ: 全階1階と同じ・見える幅は窓幅で増えない
{
  const params = [1, 2, 3, 4, 5, 6, 7, 8].map((f) =>
    JSON.stringify(G.cameraParamsForFloor(f)));
  check("カメラ定数は全階で同一（差0）",
    new Set(params).size === 1 &&
    G.CAMERA.viewWCap === 1240 &&
    G.CAMERA.viewWPhone === 680, "");
  // 開口雲は上の階の床と面一（登り切ればそのまま歩ける）
  const g: any = makeGame([]);
  let ok = true; const rows: string[] = [];
  for (const d of G.CLIMB_ATHLETIC) {
    const last = d.route[d.route.length - 1];
    const wx = OFF(d.floor) + last[0];
    const wy = F(d.floor) - 1950;
    const flush = g.scene.solids.some((s: any) =>
      Math.abs(s.y - wy) < 2 && wx >= s.x && wx <= s.x + s.w);
    rows.push(`${d.floor}階 開口${flush ? 1 : 0}`);
    if (!flush) ok = false;
  }
  check("開口雲が上の階の床と面一で全階登り切れる", ok,
    rows.join(" "));
  check("カメラ区画は階の範囲だけ（壁覆いの描画なし）",
    gameSrc.includes("cameraParamsForFloor") &&
    G.sealMaskRects({ x0: 0, x1: 902, y0: 0, y1: 1950,
      sealL: true, sealR: true }, 0, 0, 1240, 900, 0)
      .length === 0, "");
}

// 7. 棘・滑空の回帰（数値の固定）
{
  const spikeBlock = gameSrc.slice(
    gameSrc.indexOf("for (const sp of spikeSeen)"),
    gameSrc.indexOf("spikeSprites.set") + 200)
    .split("\n").filter((l: string) =>
      !l.trim().startsWith("//")).join("\n");
  check("棘は(w,h)だけの焼き付け絵・歯22px固定・時間の項なし",
    spikeBlock.includes("const w = 22;") &&
    !/this\.time|Date\.now/.test(spikeBlock), "");
}

coreRegression();
finish();
