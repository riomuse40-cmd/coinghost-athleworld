import { readFileSync } from "node:fs";
import { G, makeGame, step, check, finish, ALL_TECHS } from "./main-slice-harness.ts";
const actionsSrc = readFileSync("server/src/actions.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");

// 競争: アスレ開始位置へ飛んで3・2・1、カウント中は動けない
{
  const g = makeGame(ALL_TECHS);
  g.px = 400; g.py = 656;
  g.setRivalGhost({ name: "あいて", skin: "akagitsune", courseId: 1,
    time: 20, rec: [[1800, 656, 1], [2400, 656, 1]] });
  const cs = g.courseStart(1);
  check("競争はアスレ開始位置へ飛ぶ",
    Math.abs(g.px + 17 - cs.runX) < 60 && g.activeCourseId === 1,
    `px=${Math.round(g.px + 17)} runX=${cs.runX}`);
  const x0 = g.px;
  for (let i = 0; i < 60; i++) step(g, { right: true });
  check("カウント中は動けない", Math.abs(g.px - x0) < 4 && g.timer === 0,
    `dx=${Math.round(g.px - x0)} timer=${g.timer}`);
  for (let i = 0; i < 60 * 3; i++) step(g, { right: true });
  check("3・2・1の後に開始する", g.timer > 0.5 && g.px > x0 + 60,
    `timer=${g.timer.toFixed(2)} dx=${Math.round(g.px - x0)}`);
  // 放置でも時間切れで決着し、競争が終わる
  for (let i = 0; i < 60 * 40 && g.rivalGhost; i++) step(g, {});
  check("放置でも競争が決着して終わる", !g.rivalGhost,
    `timer=${g.timer.toFixed(1)}`);
}
// 棘: 競争中だけノックバック＋時間ダメージ
{
  const g = makeGame(ALL_TECHS);
  g.setRivalGhost({ name: "あいて", skin: "akagitsune", courseId: 3,
    time: 30, rec: [[1200, 0, 1]] });
  for (let i = 0; i < 60 * 4; i++) step(g, {});
  const spike = g.scene.spikes.find((s: any) =>
    Math.abs(s.y - (700 - 2 * 1950)) < 400 && s.w >= 200);
  check("競争コースに棘がある", !!spike, spike ? `x=${spike.x}` : "");
  if (spike) {
    g.px = spike.x + 40; g.py = spike.y - 30; g.vx = 0; g.vy = 200;
    g.invuln = 0;
    const t0 = g.timer;
    step(g, {});
    check("競争中の棘は時間ダメージ＋ノックバック",
      g.timer >= t0 + 2.5 && (g.vy < -200 || Math.abs(g.vx) > 200),
      `dt=${(g.timer - t0).toFixed(2)} vx=${Math.round(g.vx)} vy=${Math.round(g.vy)}`);
  }
}
// CPUレート戦: 直接入口・レート相当・通常CPUは不変
{
  const g = makeGame(ALL_TECHS);
  g.save.cleared = [1, 2, 3];
  g.rating = 1700;
  check("CPUレート戦の入口がある", typeof g.enterCpuRatedArena === "function", "");
  if (typeof g.enterCpuRatedArena === "function") {
    const ok = g.enterCpuRatedArena(1, "all", -1);
    check("CPUレート戦はレート相当の強さ",
      ok && g.cpuRatingEq === 1700 && g.arenaMode === "cpu",
      `eq=${g.cpuRatingEq}`);
  }
  const g2 = makeGame(ALL_TECHS);
  g2.save.cleared = [1, 2, 3];
  g2.enterCpuArena(1, "cpu", 2, "all", -1);
  check("通常CPU戦ではレート不変（相当値なし）", g2.cpuRatingEq === 0,
    `eq=${g2.cpuRatingEq}`);
}
check("サーバーにCPUレート戦開始がある",
  actionsSrc.includes("startRatedCpuMatch"), "");
check("決闘ロビーにCPUレート戦ボタン",
  appSrc.includes("機械レート戦"), "");
finish();
