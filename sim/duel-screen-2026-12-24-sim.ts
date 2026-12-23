// 決闘画面の実画面通しと被り是正
// (packet duel-screen-2026-12-24, SPEC-2026-12-24.1):
// duel-visible display text carries no alphabet
// abbreviations (weapon/body stage as 段階, opponent as
// 相手, frame rate as コマ/秒, input delay as ミリ秒),
// the in-match HUD row wraps instead of squeezing two
// long lines side by side in the narrow info column,
// and the discovered traversal (entrance -> match ->
// finish -> again -> gathering hall), idle settlement,
// rating rules, shown price = paid and fresh-state
// hiding all hold. Real-screen range is recorded in
// evidence/duel-screen-2026-12-24.json.
//
//   bun sim/duel-screen-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, check, finish } from "./main-slice-harness.ts";

const stripComments = (s: string) =>
  s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const appCode = stripComments(
  readFileSync("client/src/App.tsx", "utf8"));
const gameCode = stripComments(
  readFileSync("client/src/game.ts", "utf8"));

// ---------- duel-visible text: no alphabet abbreviations ----------
{
  const bad: string[] = [];
  if (appCode.includes(">Lv{lv}<")) bad.push("武器棚Lv");
  if (appCode.includes("name} Lv{")) bad.push("対戦中武器Lv");
  if (appCode.includes("` ・ vs ${")) bad.push("vs");
  if (appCode.includes(">Lv{it.lv}")) bad.push("体の強化Lv");
  if (appCode.includes("} FPS{")) bad.push("FPS");
  if (appCode.includes("}ms（最大")) bad.push("入力ms");
  if (appCode.includes("通信{pingMs}ms")) bad.push("通信ms");
  if (/FPS/.test(appCode.replace(/\/\/[^\n]*/g, "")) &&
      appCode.includes("FPS")) bad.push("FPS残存");
  if (appCode.includes("}ms") || appCode.includes("ms）") ||
      appCode.includes("ms。") || appCode.includes("msが") ||
      appCode.includes("}fps") || appCode.includes("のfps") ||
      gameCode.includes("}ms") || gameCode.includes("のms")) bad.push("ms残存");
  check("決闘画面の英字略号なし（段階・相手・コマ/秒・ミリ秒）",
    bad.length === 0, bad.join("、") || "なし");
}
// ---------- in-match HUD row wraps in the narrow column ----------
{
  const arenaStart = appCode.indexOf(
    "(hud?.inArena || hud?.inPractice) && (");
  const arenaHud = appCode.slice(arenaStart,
    appCode.indexOf("cg-tech-chips", arenaStart));
  const arenaRow = arenaHud.slice(0, 200);
  check("対戦中表示の行が折り返す（細い列で潰れない）",
    arenaRow.includes("flex flex-wrap items-center gap-x-2"),
    arenaRow.includes("flex items-center gap-2") ? "折り返しなし" : "");
  const duelToasts = gameCode.slice(
    gameCode.indexOf("を強化した（段階"), gameCode.indexOf("星屑の祭壇に"));
  check("武器・体の強化の知らせに英字略号なし",
    !duelToasts.includes("Lv${"), "");
  check("長い横断幕が390幅に収まるまで縮む",
    gameCode.includes("Math.max(15, Math.floor((bannerPx"),
    "下限20pxでは開始の横断幕が両端切れ");
  check("対戦中表示に体力・勝敗・機械の強さが出る",
    arenaHud.includes("体力 ") && arenaHud.includes("勝") &&
    arenaHud.includes("機械") && arenaHud.includes("背負い"),
    "");
}

// ---------- traversal: entrance -> finish -> again -> hall ----------
function idleUntilOver(g: any, capSec = 220) {
  for (let i = 0; i < capSec * 60; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.matchOver) return true;
  }
  return false;
}
function waitHall(g: any) {
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  return !g.inArena && g.district === "集いの広間";
}
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  const ratingBefore = g.rating;
  const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
  check("発見済み入口から機械対戦開始",
    entered && g.inArena && g.bots.length === 1,
    `相手=${g.bots[0]?.name}`);
  const over = idleUntilOver(g);
  check("放置でも決着し勝者表示が出る",
    over && (g.banner === "勝利！" || g.banner === "敗北…"),
    `banner=${g.banner}`);
  check("通常の機械戦でレートは動かない",
    g.rating === ratingBefore && g.ratedCpuResult === "",
    `rating=${g.rating}`);
  check("決着後に集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
  const again = g.enterCpuArena(1, "cpu", 2, "all", 0);
  check("もう1回対戦して決着・復帰",
    !!again && idleUntilOver(g) && waitHall(g),
    `banner=${g.banner} district=${g.district}`);
}
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  g.rating = 1500;
  const ok = g.enterCpuRatedArena(1, "all", 0);
  const over = ok && idleUntilOver(g);
  check("機械レート戦は放置決着で±16だけ動く",
    !!over && ((g.ratedCpuResult === "loss" &&
      g.ratedCpuPredicted === 1484) ||
      (g.ratedCpuResult === "win" &&
      g.ratedCpuPredicted === 1516)),
    `result=${g.ratedCpuResult} predicted=${g.ratedCpuPredicted}`);
  check("機械レート戦の決着後も集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
}
// ---------- shown price = paid (weapon shelf + body) ----------
{
  const g = makeGame();
  g.save.cleared = [1, 2];
  const w = G.WEAPONS.find((x: any) =>
    !x.exploreOnly && !x.gambleOnly && !x.season &&
    !g.save.ownedWeapons.includes(x.id));
  g.save.coins = w.price + 100000;
  g.save.coinExp = 0;
  const before = g.purse();
  const ok = g.buyWeapon(w.id);
  check("武器の表示価格=支払い",
    ok && before - g.purse() === w.price,
    `${w.name} ${w.price}枚`);
  const hpCost = G.hpUpgradeCost(g.save.hpLv);
  const before2 = g.purse();
  const ok2 = g.buyHpUpgrade(1);
  check("体力強化の表示価格=支払い",
    ok2 && before2 - g.purse() === hpCost,
    `${hpCost}枚 段階${g.save.hpLv}`);
}
// ---------- fresh state: unopened duel/rebirth/garden hidden ----------
{
  const g = makeGame();
  check("新規状態で決闘・転生は未開放",
    g.duelFound() === false && g.duelUnlocked() === false &&
    g.rebirthUnlocked() === false, "");
  check("新規状態で決闘入口から入れない",
    g.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    !g.inArena, "");
  check("新規状態で試し跳びの庭に入っていない",
    g.inPractice === false && g.save.rebirthUnlockedEver === false,
    "");
}
finish();
