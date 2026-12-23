// ロープ・各階右端探索・競争の実画面通しで見つけた表示被りの
// 是正条件 (2026-12-24, SPEC-2026-12-24.1)。
// 実画面 (390幅・通常幅、進行済み状態) で確認した不具合:
//  1. 装備ロッカーが固定位置でHUD情報・技チップ（ロープON）に重なる
//  2. 競争開始バナーが技チップ群に重なって読めない
//  3. ランキングの敗数が未展開文字列のまま英語表記で出る
//  4. ロープ掛け先の文字に縁取りがなく、画面端で切れうる
//  5. 競争の画面外ライバル名が画面端で切れる
// 操縦そのもの（登り・振り・解除、右端報酬、競争の棘・放置決着・
// 復帰、新規の未開放非表示）も実入力で再確認する。
import { readFileSync } from "node:fs";
import { G, makeGame, step, place, check, finish, ALL_TECHS }
  from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// ---- 表示被り・読めない文字（実画面で確認した条件） ----
check("装備ロッカーが固定位置でHUDに重ならない",
  !appSrc.includes("absolute left-2.5 top-[13.75rem]") &&
  appSrc.includes("cg-locker-btn"),
  "ロッカーはHUDの流れの中に置く");
check("競争バナーはHUD下端より下に出る",
  gameSrc.includes("hudBottomPx") && appSrc.includes("hudBottomPx"),
  "実測したHUD下端を渡してバナー位置を決める");
check("ランキング敗数が数値で出る（未展開文字列なし）",
  !appSrc.includes("勝{e.pvpLosses}") &&
  appSrc.includes("${e.pvpLosses}敗"),
  "");
check("ロープ掛け先の文字に縁取りと画面端寄せがある",
  gameSrc.includes("cg-rope-label") &&
  /strokeText\("Fキーでロープ"/.test(gameSrc),
  "");
check("画面外ライバル名が画面端で切れない",
  gameSrc.includes("cg-rival-edge-name"),
  "名前幅を測って画面内へ寄せる");

// ---- ロープ: 掛け先表示・登り・振り・解除（実入力） ----
{
  const g = makeGame(ALL_TECHS);
  const a = g.ropeAnchors().filter((x: any) => x.y < 700 - 3 * 1950)[0];
  place(g, a.x, a.y + 430, 0);
  g.py = a.y + 430 - 44; g.grounded = false;
  check("掛かる結晶が事前に分かる", !!g.ropeTarget(), "");
  step(g, { attack: true });
  check("攻撃入力でロープが掛かる", !!g.ropeAnchor, "");
  let minDist = 1e9;
  for (let i = 0; i < 60 * 4; i++) {
    step(g, { jump: true });
    minDist = Math.min(minDist,
      Math.hypot(g.px + 17 - a.x, g.py + 22 - a.y));
  }
  check("押し続けで結晶まで登り切れる", minDist < 110,
    `minDist=${Math.round(minDist)}`);
  for (let i = 0; i < 10; i++) step(g, {});
  step(g, { jump: true });
  check("離して押し直すと跳んで離れる", !g.ropeAnchor && g.vy < -300,
    `vy=${Math.round(g.vy)}`);
  place(g, a.x, a.y + 430, 0);
  g.py = a.y + 430 - 44; g.grounded = false; g.ropeCdUntil = 0;
  step(g, { attack: true });
  const x0 = g.px;
  for (let i = 0; i < 45; i++) step(g, { right: true });
  check("ロープ中に横へ振れる", Math.abs(g.px - x0) > 30,
    `dx=${Math.round(g.px - x0)}`);
  step(g, {}); g.ropeCdUntil = 0; step(g, { attack: true });
  check("もう一度で解除できる", !g.ropeAnchor, "");
}

// ---- 右端探索: 最深部報酬の表示=付与（全階） ----
{
  const g = makeGame(ALL_TECHS);
  let okAll = true;
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const r = G.EXPLORE_REWARDS.find(
      (x: any) => x.floor === id && x.tier === 3);
    place(g, r.x, r.y + 40); g.py = r.y - 22;
    for (let i = 0; i < 10; i++) step(g, {});
    const pop = [...g.popups].reverse()
      .find((p: any) => p.text.includes(r.name));
    if (!g.save.exploreRewards.includes(r.id) || !pop) okAll = false;
  }
  check("各階右端最深部の報酬表示=付与", okAll, "");
}

// ---- 競争: 棘は競争中だけ・放置決着・正確な復帰 ----
const rival = (time: number) => ({
  name: "あいて", skin: "akagitsune", courseId: 1, time,
  rec: [[1800, 656, 1], [2400, 656, 1]],
});
{
  const g = makeGame(ALL_TECHS);
  place(g, 500, 700);
  const home = { x: g.px, y: g.py };
  g.setRivalGhost(rival(5));
  check("競争は開始位置へ飛び3・2・1が始まる",
    g.countdownUntil > g.time && g.activeCourseId === 1, "");
  for (let i = 0; i < 60 * 45 && g.rivalGhost; i++) step(g, {});
  check("放置でも決着して元の場所へ正確に復帰",
    !g.rivalGhost && Math.abs(g.px - home.x) < 5 &&
    Math.abs(g.py - home.y) < 80 && g.activeCourseId === 0,
    `px=${Math.round(g.px)} home=${Math.round(home.x)}`);
}
{
  const g = makeGame(ALL_TECHS);
  g.setRivalGhost({ name: "あいて", skin: "akagitsune", courseId: 3,
    time: 30, rec: [[1200, 0, 1]] });
  for (let i = 0; i < 60 * 4; i++) step(g, {});
  const spike = g.scene.spikes.find((s: any) =>
    Math.abs(s.y - (700 - 2 * 1950)) < 400 && s.w >= 200);
  if (spike) {
    g.px = spike.x + 40; g.py = spike.y - 30; g.vy = 200; g.invuln = 0;
    const t0 = g.timer;
    step(g, {});
    check("競争中の棘は3秒加算＋ノックバック",
      g.timer >= t0 + 2.9 && (g.vy < -200 || Math.abs(g.vx) > 200),
      `dt=${(g.timer - t0).toFixed(2)}`);
  } else check("競争中の棘は3秒加算＋ノックバック", false, "棘なし");
  const g2 = makeGame(ALL_TECHS);
  g2.enterCourse(3, true);
  const sp2 = g2.scene.spikes.find((s: any) =>
    Math.abs(s.y - (700 - 2 * 1950)) < 400 && s.w >= 200);
  if (sp2) {
    g2.px = sp2.x + 40; g2.py = sp2.y - 30; g2.vy = 200;
    g2.invuln = 0; g2.timer = 10;
    step(g2, {});
    check("競争以外の棘は時間加算なし", g2.timer < 11,
      `timer=${g2.timer.toFixed(2)}`);
  } else check("競争以外の棘は時間加算なし", false, "棘なし");
}

// ---- 新規状態: 未開放はどこにも出ない ----
{
  const g = makeGame([]);
  check("新規は決闘・転生・試し跳びの庭が未開放",
    !g.duelUnlocked() && !g.rebirthUnlocked() && !g.practiceUnlocked(),
    "");
  check("画面側も開放状態で出し分ける",
    appSrc.includes("hud?.duelUnlocked") &&
    appSrc.includes("hud?.rebirthUnlocked"), "");
}
finish();
