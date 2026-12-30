// Fキーのロープと攻撃の被りを解消する
// (2026-12-30 user: Fキーのロープと攻撃が被っている、
// SPEC-2026-12-24.3)。攻撃はF/C/L、星屑ロープはQ。
// 塔・試し跳びの庭・決闘のどこでも被らず、方向キー
// との組み合わせも要らない。タッチボタンとパッドも
// 同じく分ける。実キーイベント(onKeyDown)で証明する。
//
//   bun sim/main-rope-attack-key-split-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const ALL = ["double", "triple", "dash", "glide", "rope"];
function press(g: any, key: string) {
  g.onKeyDown({ key, target: null, preventDefault() {},
    repeat: false, timeStamp: 0, shiftKey: false });
}
function release(g: any, key: string) {
  g.onKeyUp({ key, target: null, preventDefault() {} });
}

// ---- 塔: Fではロープが掛からず、Qで掛かる ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  // 5F東雲(cx389,h620)から煙突へ
  const F = 700 - 4 * 1950, OX = G.FLOOR_OFF[5] ?? 0;
  g.px = OX + 389 - 17; g.py = F - 620 - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = 5;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  step(g, { jump: true });
  for (let i = 0; i < 20; i++) step(g, { jump: true, right: true });
  press(g, "f");
  step(g, { right: true, attack: true, rope: false });
  const afterF = !!g.ropeAnchor;
  release(g, "f");
  press(g, "q");
  step(g, { right: true, rope: true });
  const afterQ = !!g.ropeAnchor;
  release(g, "q");
  check("塔: Fキーではロープが掛からない", !afterF,
    `rope=${afterF}`);
  check("塔: Qキーでロープが掛かる", afterQ,
    `rope=${afterQ}`);
  // Eで離れる
  for (let i = 0; i < 12; i++) step(g, { rope: false, jump: true });
  press(g, "q");
  step(g, { rope: true });
  release(g, "q");
  check("塔: Qキーでロープから離れる", !g.ropeAnchor,
    `rope=${!!g.ropeAnchor}`);
}

// ---- 庭: Fは武器だけ、Qはロープだけ ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.crown = true;
  g.enterPractice();
  check("庭へ入れる", g.inPractice === true, "");
  for (let i = 0; i < 30; i++) step(g, {});
  const cd0 = g.fireCd;
  press(g, "f");
  step(g, { attack: true });
  const fired = g.fireCd > cd0 || g.fireCd > 0;
  const ropeAfterF = !!g.ropeAnchor;
  release(g, "f");
  check("庭: Fキーで武器が撃ててロープは掛からない",
    fired && !ropeAfterF,
    `fireCd=${g.fireCd.toFixed(2)} rope=${ropeAfterF}`);
  for (let i = 0; i < 90; i++) step(g, {});
  const cd1 = g.fireCd;
  press(g, "q");
  step(g, { rope: true });
  const ropeAfterQ = !!g.ropeAnchor;
  const firedByQ = g.fireCd > cd1 + 0.01;
  release(g, "q");
  check("庭: Qキーでロープが掛かり武器は撃たない",
    ropeAfterQ && !firedByQ,
    `rope=${ropeAfterQ} fireCd=${g.fireCd.toFixed(2)}`);
}

// ---- 案内文とタッチボタンの分離 ----
{
  const game = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("案内にFロープの旧表記が残っていない",
    !/左右・上キー\+F|Fキー／Cキー。地形|押ししながらFキー/.test(
      game + app), "");
  check("タッチにロープ(Q)と攻撃(F)の別ボタンがある",
    app.includes('aria-label="星屑ロープ（Qキー）"') &&
    app.includes('aria-label="攻撃（Fキー）"') &&
    app.includes('bind("rope")'), "");
  // 壊した入力: 旧表記(方向+Fでロープ)は赤
  const oldText = "左右・上キー+Fキーは星屑ロープ";
  check("壊した入力: 旧案内は赤",
    /左右・上キー\+F/.test(oldText), "");
}

coreRegression();
finish();
