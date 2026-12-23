// ギャンブル後半セッションの勝ち目と停滞実証 (2026-12-22,
// SPEC-2026-12-22.1, packet gamble-late-session):
// For every cabinet, sessions of 100 and 1000 plays betting
// 0.1% / 1% / 10% / 100% of the current purse each play:
// final purse multiple median / 10% / 90% points, profit
// share and half-loss share. One play is one main-slot
// spin (shipped gridMultiplier + jackpot pool) or one
// side-cabinet seat session (the exact session-multiple
// generators of sim/gamble-patrol-sim.ts, dumped via
// GAMBLE_MULS_OUT, with the shipped 連勝ボーナス applied
// in sequence). Checks: every cabinet returns at most
// 100%, the main-slot headline pays are unchanged and
// displayed = settled, auto/all-in expectation is never
// positive, and a 100-play session at a sustainable bet
// (1% / 10%) profits neither never nor always. Also the
// late-game recovery time: how many minutes of lap +
// shadow-fox income refill a halved purse at the last
// technique price. Real-device win feel stays
// unverified_manual.
//
//   bun sim/gamble-late-session-sim.ts
//
// Exit code is non-zero if any check fails. Not imported by
// the client; this file never ships in the bundle.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  SLOT_POOL_RATE, SLOT_SYMBOLS, gridMultiplier, pickSlotSymbol,
  slotReturnRate,
} from "../client/src/slot-logic";
import { crashPointFor } from "../client/src/play";
import {
  G, canvasStub, cb, check, coreRegression, finish,
} from "./main-slice-harness";

const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const FRACTIONS = [0.001, 0.01, 0.1, 1];
const ROUNDS = [100, 1000];
const SESSIONS = 4000;

interface Stats {
  median: number; p10: number; p90: number;
  profitShare: number; halfShare: number; mean: number;
}
function statsOf(finals: number[]): Stats {
  const sorted = [...finals].sort((a, b) => a - b);
  const q = (p: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] as number;
  return {
    median: q(0.5), p10: q(0.1), p90: q(0.9),
    profitShare: finals.filter((v) => v > 1).length / finals.length,
    halfShare: finals.filter((v) => v < 0.5).length / finals.length,
    mean: finals.reduce((a, b) => a + b, 0) / finals.length,
  };
}
// apply one multiplier sequence at every bet fraction;
// purse multiple after 100 and after 1000 plays
function applySequence(muls: number[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of FRACTIONS) {
    let purse = 1;
    for (let i = 0; i < muls.length; i++) {
      purse *= 1 - f + f * (muls[i] as number);
      if (i + 1 === 100) out[`${f}/100`] = purse;
      if (purse === 0) {
        if (i + 1 < 100) out[`${f}/100`] = 0;
        break;
      }
    }
    out[`${f}/1000`] = purse;
  }
  return out;
}
interface CabinetResult {
  id: string; name: string; rtp: number;
  byKey: Record<string, Stats>;
}
const results: CabinetResult[] = [];
function runCabinet(
  id: string, name: string, rtp: number,
  sequence: (rng: () => number) => number[],
) {
  const finals: Record<string, number[]> = {};
  for (const f of FRACTIONS)
    for (const r of ROUNDS) finals[`${f}/${r}`] = [];
  const rng = mulberry32(20261222 + id.length * 131 + id.charCodeAt(0));
  for (let s = 0; s < SESSIONS; s++) {
    const applied = applySequence(sequence(rng));
    for (const k of Object.keys(finals))
      (finals[k] as number[]).push(applied[k] as number);
  }
  const byKey: Record<string, Stats> = {};
  for (const k of Object.keys(finals))
    byKey[k] = statsOf(finals[k] as number[]);
  results.push({ id, name, rtp, byKey });
  for (const r of ROUNDS) {
    const cells = FRACTIONS.map((f) => {
      const st = byKey[`${f}/${r}`] as Stats;
      return `${f * 100}%賭け 中央${st.median.toFixed(3)}倍 ` +
        `10%点${st.p10.toFixed(3)} 90%点${st.p90.toFixed(3)} ` +
        `黒字${(st.profitShare * 100).toFixed(1)}% ` +
        `半減${(st.halfShare * 100).toFixed(1)}%`;
    });
    console.log(`${name} ${r}回: ${cells.join(" | ")}`);
  }
}

// ---------- main slot ----------
const slotRtp = slotReturnRate();
runCabinet("slot", "メインスロット", slotRtp, (rng) => {
  const muls: number[] = [];
  let poolUnits = 0; // jackpot pool in units of the bet
  for (let i = 0; i < 1000; i++) {
    poolUnits += SLOT_POOL_RATE;
    const grid = Array.from({ length: 9 }, () => pickSlotSymbol(rng));
    const r = gridMultiplier(grid);
    let mul = r.mul;
    if (r.jackpot) {
      mul += poolUnits;
      poolUnits = 1; // shipped reseed: one bet
    }
    muls.push(mul);
  }
  return muls;
});

// ---------- side cabinets (patrol generators) ----------
const dumpPath = "/tmp/gamble-muls-late-session.json";
execFileSync("bun", ["sim/gamble-patrol-sim.ts"], {
  env: { ...process.env, GAMBLE_MULS_OUT: dumpPath },
  stdio: "pipe",
});
const dump = JSON.parse(readFileSync(dumpPath, "utf8")) as
  Record<string, { name: string; muls: number[] }>;
const streakMean = (muls: number[]): number => {
  let streak = 0, total = 0;
  for (const mul of muls) {
    const bonus = mul > 1.05
      ? 1 + Math.min(0.05, streak * 0.01) : 1;
    const eff = mul * bonus;
    total += eff;
    streak = eff > 1 ? streak + 1 : 0;
  }
  return total / muls.length;
};
for (const [id, entry] of Object.entries(dump)) {
  runCabinet(id, entry.name, streakMean(entry.muls), (rng) => {
    const muls: number[] = [];
    let streak = 0;
    for (let i = 0; i < 1000; i++) {
      const raw = entry.muls[
        Math.floor(rng() * entry.muls.length)] as number;
      const bonus = raw > 1.05
        ? 1 + Math.min(0.05, streak * 0.01) : 1;
      const eff = raw * bonus;
      streak = eff > 1 ? streak + 1 : 0;
      muls.push(eff);
    }
    return muls;
  });
}

// ---------- checks ----------
check("全台の還元率が100%以下",
  results.length === 14 && results.every((r) => r.rtp <= 1),
  results.map((r) => `${r.name}${(r.rtp * 100).toFixed(1)}%`).join(" "));
// crash per-launch return at the auto cash-out, analytic
// over the shipped crashPointFor (the session figure above
// also carries the 250-chip stake sizing of its seat)
{
  let ev = 0;
  const N = 200000;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    if (crashPointFor(u, 0) >= 2) ev += 2 / N;
  }
  check("星屑クラッシュ自動精算2倍の還元率が92〜97%帯",
    ev >= 0.92 && ev <= 0.97, `還元率=${(ev * 100).toFixed(2)}%`);
}
{
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const pays = SLOT_SYMBOLS.map((s) => s.pay);
  const settled = [
    gridMultiplier([0, 0, 0, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([1, 1, 1, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([2, 2, 2, 7, 7, 7, 7, 7, 7]).mul,
    gridMultiplier([3, 3, 3, 7, 7, 7, 7, 7, 7]).mul,
  ];
  check("メインスロット見出し配当不変・表示配当=精算・強化なし",
    JSON.stringify(pays) === "[777,50,10,4,4,4,4,0]" &&
    JSON.stringify(settled) === "[777,50,10,4]" &&
    (SLOT_SYMBOLS[7] as typeof SLOT_SYMBOLS[number]).weight === 8 &&
    hall.includes("777=777倍") && hall.includes("★★★=50倍") &&
    hall.includes("◆◆◆=10倍") &&
    hall.includes("const payoutMul = 1; // 強化なし"),
    `配当=${pays.join("/")} 精算=${settled.join("/")} 空白8%`);
}
check("オート放置と全ベットで期待値が正にならない",
  results.every((r) => r.rtp - 1 < 0) &&
  results.every((r) => Math.pow(r.rtp, 100) < 1),
  `期待利益/賭け金 最大=${Math.max(...results.map((r) => r.rtp - 1)).toFixed(4)} ` +
  `(還元率最大${(Math.max(...results.map((r) => r.rtp)) * 100).toFixed(2)}%)`);
for (const f of [0.01, 0.1]) {
  const bad = results.filter((r) => {
    const share = (r.byKey[`${f}/100`] as Stats).profitShare;
    return share <= 0 || share >= 1;
  });
  check(`100回セッション黒字割合が0%でも100%でもない (${f * 100}%賭け・全台)`,
    bad.length === 0,
    results.map((r) =>
      `${r.name}${((r.byKey[`${f}/100`] as Stats).profitShare * 100).toFixed(1)}%`)
      .join(" "));
}

// ---------- late-game recovery ----------
// stated late state: floor 5 workshop levels a rational
// player carries near the last technique (stamps/bag 10,
// fortune 10, ten shadow foxes a floor, best 6.5s)
{
  const save = G.defaultSave();
  save.quality = "normal";
  save.discovered = [1, 2, 3, 4, 5, 6];
  save.priceSeen = [1, 2, 3, 4, 5, 6];
  save.cleared = [1, 2, 3, 4];
  save.perks = { coinbag: 10, fortune: 10 };
  for (let f = 1; f <= 5; f++) {
    save.unit[String(f)] = 10;
    save.ghosts[String(f)] = 10;
    save.best[String(f)] = { time: 6.5, rec: [] };
  }
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  const lapPerMin = g.clearBase(5) * 60 / 6.5;
  const ghostPerMin = g.ghostRate();
  const income = lapPerMin + ghostPerMin;
  const wallkick = 71_400_000_000;
  const recoverHalf = (wallkick / 2) / income;
  const recoverFull = wallkick / income;
  console.log(
    `後半収入: 5階周回${Math.round(lapPerMin).toLocaleString("ja-JP")}枚/分 ` +
    `影狐${Math.round(ghostPerMin).toLocaleString("ja-JP")}枚/分 ` +
    `合計${Math.round(income).toLocaleString("ja-JP")}枚/分 ` +
    `壁キック価格の半分回復=${recoverHalf.toFixed(1)}分 全額=${recoverFull.toFixed(1)}分`);
  check("負け続けても次の技価格までの不足が周回+影狐で戻る",
    income > 0 && recoverHalf < 600,
    `半分回復=${recoverHalf.toFixed(1)}分`);
}

coreRegression();
finish();
