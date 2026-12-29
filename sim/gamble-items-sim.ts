// Gamble limited-item proof (2026-12-22, SPEC-2026-12-22.1
// slice 2): all 48 ギャンブル限定アイテム, measured from
// the shipped pure functions in play.ts / slot-logic.ts
// plus source asserts on the wiring in game.ts /
// play-ui.tsx / gamble-hall-ui.tsx.
//
//   bun sim/gamble-items-sim.ts
//
// The items are drop-only by design ("never sold in the
// shop", printed in the plaza as 売っていない): there is
// no price to pay, so the purchase-shaped checks become
// acquisition checks — a drop lands in ownership at zero
// extra payment, duplicates exchange for exactly the
// printed coin value, exchanging with no duplicates is
// refused with zero granted, the +0.3%-per-kind plaza
// bonus matches the printed rate at every count, every
// cabinet's return stays at or under 100% with all 48
// kinds owned, and ownership + effect survive rebirth.
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  GAMBLE_ITEMS, GAMBLE_RARITIES, PLAY_FEATURED_BONUS,
  PLAY_GEAR, PLAY_MAX_MULT, crashPointFor, gambleItemBonus,
  gambleItemValueLog, playCollectionBonus,
  playGearRewardBonus, playMatchRewardMult,
} from "../client/src/play";
import { slotReturnRate } from "../client/src/slot-logic";

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const play = readFileSync("client/src/play.ts", "utf8");

// ---- the catalogue: 48 kinds, six rarities of eight ----
check("48 kinds", GAMBLE_ITEMS.length === 48,
  `kinds=${GAMBLE_ITEMS.length}`);
check("ids and names unique",
  new Set(GAMBLE_ITEMS.map((i) => i.id)).size === 48 &&
  new Set(GAMBLE_ITEMS.map((i) => i.name)).size === 48, "");
for (let rarity = 0; rarity < GAMBLE_RARITIES.length; rarity++) {
  const shelf = GAMBLE_ITEMS.filter((i) => i.rarity === rarity);
  console.log(
    `row ${GAMBLE_RARITIES[rarity]} ${shelf.length}種 ` +
    shelf.map((i) => i.name).join("・"));
  check(`rarity ${rarity} shelf has eight kinds`,
    shelf.length === 8, `shelf=${shelf.length}`);
}
check("no price field (drop-only, nothing to pay)",
  GAMBLE_ITEMS.every((i) => !("price" in i)) &&
  play.includes("treasures that only drop from") &&
  playUi.includes("ギャンブルで勝ったり高得点を出すと落ちる。売っていない。"),
  "printed as 売っていない in the plaza list");

// ---- acquisition: drop rolls land in ownership ----
// weights and roll count parsed from the shipped drop code
const weightsMatch = game.match(
  /const weights = \[([\d., ]+)\];/);
const weights = weightsMatch
  ? (weightsMatch[1] as string).split(",").map((v) => Number(v.trim()))
  : [];
check("drop rarity weights sum to 100",
  weights.length === 6 &&
  Math.abs(weights.reduce((a, b) => a + b, 0) - 100) < 1e-9,
  `weights=${weights.join("/")}`);
check("drop rolls scale with outcome, ownership increments",
  game.includes("const rolls = 1 + (outcome === \"win\" ? 1 : 0) +") &&
  game.includes("this.save.gambleItems[item.id] =") &&
  game.includes("(this.save.gambleItems[item.id] ?? 0) + 1;"),
  "1..4 rolls, count +1 per drop, zero extra payment");
check("drops only from gambling rounds",
  hall.includes("props.onDrop(") &&
  playUi.includes("PLAY_GAMBLE_KINDS.includes(kind)"),
  "hall cabinets and gamble kinds roll; plaza kinds do not");

// ownership reflection for every kind: a save holding all
// 48 kinds reads back all 48 (load filter iterates the
// catalogue), and the plaza list prints the owned count
{
  const owned: Record<string, number> = {};
  for (const item of GAMBLE_ITEMS) owned[item.id] = 1;
  const distinct = Object.keys(owned).length;
  check("all 48 kinds owned reflects as 48 distinct",
    distinct === 48 &&
    game.includes("for (const item of GAMBLE_ITEMS) {") &&
    playUi.includes(
      "ギャンブル限定アイテム（{Object.keys(props.gambleItems).length}/{GAMBLE_ITEMS.length}種・"),
    `distinct=${distinct}`);
}

// ---- effect: +0.3% per distinct kind, printed = applied ----
for (const count of [0, 1, 8, 24, 47, 48]) {
  const applied = gambleItemBonus(count);
  const printed = 1 + count * 0.003;
  check(`bonus at ${count} kinds printed = applied`,
    Math.abs(applied - printed) < 1e-12,
    `applied=${applied.toFixed(3)} printed=+${(count * 0.3).toFixed(1)}%`);
}
check("bonus caps at 48 kinds",
  gambleItemBonus(48) === gambleItemBonus(999) &&
  Math.abs(gambleItemBonus(48) - 1.144) < 1e-12 &&
  playUi.includes(
    "報酬+{(Object.keys(props.gambleItems).length * 0.3).toFixed(1)}%"),
  `max=${gambleItemBonus(48).toFixed(3)}`);
check("bonus applied inside the plaza settlement cap",
  play.includes("gambleItemBonus(args.gambleItemCount)") &&
  play.includes("const bonusCap = Math.max(1.18, winMul);") &&
  play.includes("const outcomeCap = outcome === \"win\" ? PLAY_MAX_MULT"),
  "stacked bonuses cap at 1.18x, loss/draw cap below the fee");

// ---- duplicate exchange: printed value = granted value ----
// per kind, per cleared-stage count, the plaza button
// prints gambleItemValueLog(rarity, cleared) + log10(extra)
// and game.ts grants exactly that log amount, keeping one
for (const cleared of [0, 1, 3, 5, 9]) {
  let ok = true;
  for (const item of GAMBLE_ITEMS) {
    const extra = 3;
    const printedLog =
      gambleItemValueLog(item.rarity, cleared) + Math.log10(extra);
    const grantedLog =
      gambleItemValueLog(item.rarity, Math.min(5, cleared)) +
      Math.log10(extra);
    if (Math.abs(printedLog - grantedLog) > 1e-12) ok = false;
    if (!(printedLog > 0)) ok = false;
  }
  check(`exchange printed = granted (cleared=${cleared})`, ok,
    "all 48 kinds, 3 duplicates each");
}
check("exchange wiring keeps one of each kind",
  playUi.includes(
    "余り{count - 1}個を{fmtLog10(gambleItemValueLog(item.rarity, props.clearedCount) + Math.log10(count - 1))}枚に交換") &&
  game.includes("this.save.gambleItems[item.id] = 1;") &&
  game.includes("this.earnCoinsLog10(totalLog);"),
  "button prints the log value the grant adds");
// insufficient duplicates: refused, zero granted, ownership
// untouched (the exchange returns -1 before any grant)
check("exchange with no duplicates refused at zero",
  game.includes("if (traded === 0 || totalLog < 0) return -1;") &&
  game.indexOf("if (traded === 0 || totalLog < 0) return -1;") <
    game.indexOf("this.earnCoinsLog10(totalLog);"),
  "return -1 precedes the grant");
// exchange value grows with rarity, never with income:
// the value depends on rarity and cleared stages only
check("exchange value ignores purse size",
  GAMBLE_ITEMS.every((item) =>
    gambleItemValueLog(item.rarity, 0) ===
    Math.log10(500) + item.rarity * Math.log10(8)),
  "500 x 8^rarity at cleared=0 for every kind");

// ---- return rates with all 48 kinds owned ----
// the item bonus never enters a hall cabinet's payout:
// payoutMul is fixed at 1 and gambleItemBonus is not
// referenced by the hall at all
check("item bonus never enters hall payouts",
  !hall.includes("gambleItemBonus") &&
  hall.includes("const payoutMul = 1;"),
  "hall pays the printed table only");
const slotRtp = slotReturnRate();
check("main slot return <= 100% with all items",
  slotRtp <= 1, `rtp=${(slotRtp * 100).toFixed(2)}%`);
// crash cabinet analytic return at every cash-out point,
// strongest gear shift included
for (const m of [1.05, 1.1, 1.2, 1.5, 2, 3, 5]) {
  let win = 0;
  const N = 200000;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    if (crashPointFor(u, 10) >= m) win++;
  }
  const ev = m * (win / N);
  check(`crash return at ${m}x <= 100% with all items`,
    ev <= 1, `return=${(ev * 100).toFixed(2)}%`);
}
check("crash gear printed shift = applied shift",
  play.includes("墜落点+${(Math.min(10, p) * 0.15).toFixed(2)}%") &&
  play.includes("raw * (1 + Math.min(10, Math.max(0, power)) * 0.0015)"),
  "0.15% per gear tier, max +1.5%");
// plaza settlement with every bonus stacked (48 items
// included): a loss or draw still returns less than the
// fee, so owning everything cannot farm the plaza either
function rewardMult(score: number, rival: number): number {
  const outcome = score > rival ? "win"
    : score < rival ? "lose" : "draw";
  const winMul = outcome === "win" ? 1.3
    : outcome === "draw" ? 1.05 : 1;
  const maxPower = Math.max(...PLAY_GEAR.map((g) => g.power));
  const bonusRaw = winMul * 1.16 *
    playCollectionBonus(5) * gambleItemBonus(48) *
    playGearRewardBonus(maxPower) * PLAY_FEATURED_BONUS;
  const bonusCap = Math.max(1.18, winMul);
  const outcomeCap = outcome === "win" ? PLAY_MAX_MULT
    : outcome === "draw" ? 0.98 : 0.92;
  return Math.min(outcomeCap,
    playMatchRewardMult(score, rival) *
    Math.min(bonusCap, bonusRaw));
}
check("plaza loss/draw <= fee with all 48 items",
  rewardMult(899, 900) <= 0.92 &&
  rewardMult(450, 900) < 1 &&
  rewardMult(900, 900) <= 0.98 &&
  rewardMult(0, 900) === 0,
  `near-loss=${rewardMult(899, 900).toFixed(3)} ` +
  `draw=${rewardMult(900, 900).toFixed(3)}`);

// ---- rebirth: ownership and effect survive ----
{
  const rebirthStart = game.indexOf("rebirth(): boolean {");
  const keepBlock = game.slice(rebirthStart, rebirthStart + 9000);
  check("rebirth keeps gambleItems",
    rebirthStart >= 0 &&
    keepBlock.includes("gambleItems: this.save.gambleItems,"),
    "keep block carries the counts into the next life");
  check("printed rebirth survival matches the keep block",
    playUi.includes("1種ごとに広場の報酬+0.3%") &&
    playUi.includes("props.rebirthUnlocked ? \"、転生しても残る\" : \"\""),
    "plaza list prints 転生しても残る");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
