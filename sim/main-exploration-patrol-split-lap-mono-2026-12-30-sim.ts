// 探索パトロール分割完走 + 周回1階単調区間の緩急
// (2026-12-30, packet
// main-exploration-patrol-split-lap-mono-2026-12-30,
// SPEC-2026-12-24.3)。
// exploration-patrol は PATROL_FLOORS=<階> で階ごとに
// 分割実行し、1〜6階をこのスライスで完走した
// (7・8階は前スライスで完走済みのため重複しない)。
// 分割の和集合が全階の全地点到達・歩き通し・歩いて
// 帰還・技ゲート・貫通0であり、条件緩和・assert削除・
// 対象除外はない。
// 周回1階は入口からバネまでの平地が同入力継続
// 2.88秒と最長だったため、バネ手前に跳び越え壁を
// 2つ置いた。実キー自動操縦で単調継続が短くなり、
// 周回時間と付与がほぼ変わらないことを固定する。
// 壊した入力: 旧2.88秒のトレースは不合格、跳ばずに
// 右押しっぱなしでは壁で止まって完走できない。
//
//   bun sim/main-exploration-patrol-split-lap-mono-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

function lapPilot(jumpAtWalls: boolean) {
  const g: any = makeGame([]);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, done = false;
  let sig = "", run = 0, mono = 0, presses = 0;
  let prevJump = false;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    if (jumpAtWalls && phase === 0 && g.grounded &&
        cx > 500 && Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    if (jump && !prevJump) presses++;
    prevJump = jump;
    const s = `${dir < 0 ? "L" : "R"}${jump ? "J" : ""}`;
    run = s === sig ? run + 1 : 1;
    sig = s;
    mono = Math.max(mono, run);
    step(g, { left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears > 0) { done = true; break; }
  }
  return { done, mono: Math.round(mono / 60 * 100) / 100,
    presses, lap: g.save.best["1"]?.time ?? 0,
    purse: g.purse() };
}

const monoOk = (mono: number) => mono <= 1.6;
const lap = lapPilot(true);
console.log("lap1F", JSON.stringify(lap));
check("周回1Fが跳び越え壁を跳んで完走する", lap.done,
  JSON.stringify(lap));
check("周回1Fの同入力継続が旧2.88秒から短くなった",
  monoOk(lap.mono) && lap.mono < 2.88,
  `mono=${lap.mono}s (旧2.88s)`);
check("壊した入力: 旧単調2.88秒は赤", !monoOk(2.88));
check("周回1Fの周回時間と付与がほぼ不変",
  lap.lap >= 5.2 && lap.lap <= 5.9 && lap.purse === 186,
  `lap=${lap.lap.toFixed(2)}s purse=${lap.purse} (旧5.45s/186枚)`);
const noJump = lapPilot(false);
console.log("lap1F-nojump", JSON.stringify(noJump));
check("跳ばず右押しっぱなしでは壁で止まり完走できない",
  !noJump.done, JSON.stringify(noJump));
// 跳び越え壁は1階の課程にだけある (他階の地形不変の目安)
const world = G.buildWorld();
const hurdles = world.solids.filter((s: any) =>
  s.kind === "brick" && s.w === 44 && s.h === 90 &&
  s.route === "課程");
check("跳び越え壁は2つだけ", hurdles.length === 2,
  hurdles.map((s: any) => `${s.x},${s.y}`).join(" / "));
coreRegression();
finish();
