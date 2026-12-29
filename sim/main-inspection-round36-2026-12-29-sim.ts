// 全範囲検査36巡目 (2026-12-29): メイン深掘り統合。
// 登り(30)・周回(29)・探索(32)・技(27)の各simが合格した
// 上で、新規状態から入口を実入力で歩き、未開放の決闘・
// 転生が漏れないこと、経済定数・価格・カメラ、カート
// 予備描画の真っ白再発防止（35巡目是正）を固定する。
// 経済定数・価格・配当・セーブ形式・カメラは不変。
//   bun sim/main-inspection-round36-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place } from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const raceSrc = readFileSync("client/src/race3d.ts", "utf8");
const race2dSrc = readFileSync("client/src/race.ts", "utf8");

// 1. 経済定数・価格（周回基礎27・影狐55%・祭壇）
{
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  const ok = (c: number[], want: number[]) =>
    JSON.stringify(c) === JSON.stringify(want);
  check("周回基礎27系列・影狐55%・祭壇3,000万×7/Lv不変",
    ok(clear, [27, 405, 1800, 10500, 33000, 90000]) &&
    ok(ghost, [10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000,
    clear.join("/") + " ghost " + ghost.join("/"));
  check("壊した入力（基礎28・影狐18%相当）を赤にする",
    !ok([28, ...clear.slice(1)], [27, 405, 1800, 10500, 33000, 90000]) &&
    !ok([3, ...ghost.slice(1)], [10, 149, 660, 3850, 12100, 33000]), "");
}

// 2. 全階の登り・探索の総数（無駄地形検査の土台）
{
  const secs = G.EXPLORE_SECTIONS;
  check("登り6本・探索32区間・全階技名指し",
    G.CLIMB_ATHLETIC.length === 6 && secs.length === 32 &&
    G.CLIMB_ATHLETIC.every((d: any) => d.move.length > 0),
    `climb=${G.CLIMB_ATHLETIC.length} explore=${secs.length}`);
}

// 3. 新規状態: 未開放の決闘・転生が状態にも画面定義にも漏れない
{
  const save = G.defaultSave();
  const fresh = !save.duelFound && !save.duelFoundEver &&
    (save.rebirths ?? 0) === 0;
  // App側は発見フラグで入口を出し分ける定義が残っていること
  const gated = appSrc.includes("duelFound") &&
    appSrc.includes("rebirth");
  check("新規セーブで決闘未発見・転生未開放、入口はフラグ制御",
    fresh && gated,
    `duelFound=${save.duelFound} rebirths=${save.rebirths}`);
  const leakOk = (d: boolean) => d === false;
  check("壊した入力（発見済み=true）を赤にする",
    leakOk(save.duelFound ?? false) && !leakOk(true), "");
}

// 4. 入口から実入力: 1Fを歩いて跳ぶ（貫通で床を抜けない）
{
  const g: any = makeGame([]);
  place(g, 360, 700);
  const x0 = g.px;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < 240; i++) {
    step(g, { right: true, jump: i % 60 === 30 });
    minY = Math.min(minY, g.py); maxY = Math.max(maxY, g.py);
  }
  check("1F入口から右へ歩行・跳躍でき床下へ貫通しない",
    g.px > x0 + 200 && maxY <= 700,
    `x ${Math.round(x0)}->${Math.round(g.px)} py ${Math.round(minY)}..${Math.round(maxY)}`);
}

// 5. カート予備描画: 真っ白空・巨大相手の再発防止（35巡目是正の固定）
{
  // 2D予備の空はコース色グラデーション必須。空への
  // 白塗り（fillStyle/stop の #ffffff）は直接不合格。
  const skyStops = [0, 1, 2, 3].every((i) =>
    race2dSrc.includes(`sky.addColorStop(${i === 0 ? 0 : i === 1 ? 0.45 : i === 2 ? 0.78 : 1}, theme.sky[${i}])`));
  const skySec = race2dSrc.slice(
    race2dSrc.indexOf("// ----- sky -----"),
    race2dSrc.indexOf("const wrap01"));
  const whiteSkyFill = /fillStyle\s*=\s*"#ffffff"/.test(skySec) ||
    /addColorStop\([^,]+,\s*"#ffffff"\)/.test(skySec) ||
    !skySec.includes("ctx.fillStyle = theme.sky[1]");
  const noWhiteSky = skyStops && !whiteSkyFill;
  const dispose = (raceSrc.match(/WEBGL_lose_context/g) ?? []).length >= 2;
  check("カートWebGL解放あり・真っ白固まり経路なし",
    noWhiteSky && dispose,
    `loseContext=${(raceSrc.match(/WEBGL_lose_context/g) ?? []).length}`);
  const whiteOk = (s: string) => !/addColorStop\([^,]+,\s*"#ffffff"\)/.test(s);
  check("壊した入力（空#ffffff固定）を赤にする",
    whiteOk(skySec) && !whiteOk('sky.addColorStop(0, "#ffffff")'), "");
}

// 6. 禁止表記の漏れ（チー牛・工房へ戻る・大聖堂・星リング・月夜の配達便）
{
  const banned = ["チー牛", "チーズ牛丼", "工房へ戻る", "大聖堂",
    "星リング", "月夜の配達便"];
  const hits = banned.filter((w) => appSrc.includes(w));
  check("禁止表記がApp画面定義にない", hits.length === 0,
    hits.join(",") || "0件");
}

coreRegression();
finish();
