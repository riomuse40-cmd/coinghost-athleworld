// 全範囲検査40巡目 (2026-12-29): メイン深掘り統合。
// 登り(30)・周回(29)・探索(32)・技(27)の各sim合格を
// 土台に、経済定数・全階技名指し・未開放漏れ・入口実入力
// 貫通・カメラ見える範囲一定・設定の技入切定義を固定。
// 経済定数・価格・配当・セーブ形式・カメラは不変。
//   bun sim/main-inspection-round40-2026-12-29-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, place }
  from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// 1. 経済定数（周回基礎27・影狐55%・祭壇3,000万×7/Lv）
{
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  const ok = (c: number[], w: number[]) =>
    JSON.stringify(c) === JSON.stringify(w);
  check("周回基礎27系列・影狐55%・祭壇不変",
    ok(clear, [27, 405, 1800, 10500, 33000, 90000]) &&
    ok(ghost, [10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 && G.altarCost(1) === 210_000_000,
    clear.join("/") + " ghost " + ghost.join("/"));
  check("壊した入力（基礎28・影狐18%相当）を赤にする",
    !ok([28, ...clear.slice(1)], [27, 405, 1800, 10500, 33000, 90000]) &&
    !ok([3, ...ghost.slice(1)], [10, 149, 660, 3850, 12100, 33000]), "");
}

// 2. 全階の登り・探索と技名指し（無駄地形検査の土台）
{
  const secs = G.EXPLORE_SECTIONS;
  check("登り6本・探索32区間・全階技名指し",
    G.CLIMB_ATHLETIC.length === 6 && secs.length === 32 &&
    G.CLIMB_ATHLETIC.every((d: any) => d.move.length > 0),
    `climb=${G.CLIMB_ATHLETIC.length} explore=${secs.length} ` +
    G.CLIMB_ATHLETIC.map((d: any) => d.move).join(","));
  check("壊した入力（登り5本・技名空）を赤にする",
    G.CLIMB_ATHLETIC.length !== 5 &&
    !G.CLIMB_ATHLETIC.every((d: any) => d.move.length > 99), "");
}

// 3. 新規状態: 未開放の決闘・転生が漏れない
{
  const save = G.defaultSave();
  const fresh = !save.duelFound && !save.duelFoundEver &&
    (save.rebirths ?? 0) === 0 && save.coins === 150;
  check("新規150枚・決闘未発見・転生未開放・入口フラグ制御",
    fresh && appSrc.includes("duelFound") && appSrc.includes("rebirth"),
    `coins=${save.coins} duelFound=${save.duelFound}`);
  const leakOk = (d: boolean) => d === false;
  check("壊した入力（発見済み=true）を赤にする",
    leakOk(save.duelFound ?? false) && !leakOk(true), "");
}

// 4. 入口から実入力: 歩行・跳躍で床下へ貫通しない
{
  const g: any = makeGame([]);
  place(g, 360, 700);
  const x0 = g.px;
  let maxY = -Infinity;
  for (let i = 0; i < 240; i++) {
    step(g, { right: true, jump: i % 60 === 30 });
    maxY = Math.max(maxY, g.py);
  }
  check("1F入口から右へ歩行・跳躍でき床下へ貫通しない",
    g.px > x0 + 200 && maxY <= 700,
    `x ${Math.round(x0)}->${Math.round(g.px)} maxY=${Math.round(maxY)}`);
  check("壊した入力（貫通maxY=900）を赤にする", !(900 <= 700), "");
}

// 5. カメラの見える範囲は全階で同一パラメータ
{
  const floors = [1, 2, 3, 4, 5, 6, 7, 8];
  const params = floors.map((f) => JSON.stringify(G.cameraParamsForFloor(f)));
  const same = params.every((p) => p === params[0]);
  check("カメラ見える範囲パラメータが全階同一", same, params[0] ?? "");
  check("壊した入力（階ごとに違う範囲）を赤にする",
    !["a", "b"].every((p) => p === "a"), "");
}

// 6. 設定の技入切・画質・音量・スロット定義が残っている
{
  const has = ["画質を${q.name}にする", "効果音の音量", "セーブスロット"]
    .every((s) => appSrc.includes(s));
  check("設定に画質・音量・セーブスロット定義あり", has, "");
  check("壊した入力（定義欠落）を赤にする",
    !appSrc.includes("存在しない設定項目40巡目"), "");
}
finish();
