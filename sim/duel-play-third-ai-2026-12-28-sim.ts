// 決闘・遊び3重確認の3社目指摘の是正固定
// (packet duel-play-third-ai-2026-12-28, SPEC-2026-12-24.2):
// the third reviewer pointed out the settlement card
// (4.8s) was cut by the hall flight at +4.6s. The flight
// now leaves at +4.9s on both settlement paths (own
// match and spectated match), so the card is readable to
// its end and the fox still returns to the gathering
// hall. Screen evidence is recorded in
// evidence/duel-play-third-ai-2026-12-28.json.
//
//   bun sim/duel-play-third-ai-2026-12-28-sim.ts
import { readFileSync } from "node:fs";
import { makeGame, check, finish } from "./main-slice-harness.ts";

const gameSrc = readFileSync("client/src/game.ts", "utf8");

// 札の表示秒と広間へ飛ぶ秒の組が正しいか
const pairOk = (card: number, flight: number) =>
  card >= 4.8 && flight > card && flight - card <= 0.5;

{
  const g: any = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  const entered = g.enterCpuArena(1, "cpu", 0, "all", 0);
  const t0 = g.time;
  g.endMatch(true, "3回倒した");
  const card = g.bannerUntil - t0;
  const flight = g.hallAt - t0;
  check("決着札: 札4.8秒を最後まで見せてから広間へ飛ぶ",
    entered && g.banner === "勝利！" && pairOk(card, flight),
    `札=${card.toFixed(1)}秒 復帰=${flight.toFixed(1)}秒`);
  // 札が出ている間はまだ決闘場にいる
  for (let i = 0; i < 60 * 4; i++) g.update(1 / 60);
  check("決着札: 表示中は決闘場から離れない",
    g.inArena && g.time < g.bannerUntil,
    `経過=${(g.time - t0).toFixed(1)}秒`);
  for (let i = 0; i < 60 * 3 && g.inArena; i++) g.update(1 / 60);
  check("決着札: 札の後に集いの広間へ復帰",
    !g.inArena && g.district === "集いの広間",
    `district=${g.district}`);
}

check("観戦の決着も同じ順序（札4.8秒・復帰4.9秒）",
  (gameSrc.match(/this\.bannerUntil = this\.time \+ 4\.8;/g) ?? [])
    .length === 2 &&
  (gameSrc.match(/this\.hallAt = this\.time \+ 4\.9;/g) ?? [])
    .length === 2 &&
  !gameSrc.includes("this.hallAt = this.time + 4.6;"),
  "");

check("壊した入力: 札より先に飛ぶ組・短い札を合格と読まない",
  !pairOk(4.8, 4.6) && !pairOk(3.2, 3.4) && !pairOk(4.8, 4.8) &&
  pairOk(4.8, 4.9),
  "");

finish();
