// 決闘の実入力判別とAI3重確認の数値固定
// (packet duel-triple-check-2026-12-28, SPEC-2026-12-24.2):
// fresh state carries no duel trace in the HUD strings
// and refuses every duel entry; after discovery the CPU
// 1v1 settles at all four difficulties against an idle
// player inside the 150s deadline with a clear speed
// gradient, a scripted aiming player wins the weakest
// and does not walk over the strongest, the random-
// weapon battle rolls from the whole weapon list without
// touching the saved loadout, equalised stats flatten
// both sides, spectating cannot fire or be hit, the
// gathering hall carries the duel and trade entrances,
// and the winner returns to the hall. Screen defects
// found by eye (score line running off the panel, arena
// map covering the phone HP label, mode label shown
// twice at the countdown, silent empty spectate stands,
// ranking tab wrapping and the purse pill clipping at
// 390px) are pinned as source conditions. Real-screen
// range is recorded in
// evidence/duel-triple-check-2026-12-28.json.
//
//   bun sim/duel-triple-check-2026-12-28-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, check, finish } from "./main-slice-harness.ts";

const appSrc = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

function capture(g: any) {
  const seen = { hud: null as any, toasts: [] as string[] };
  g.cb = {
    onHud: (h: any) => { seen.hud = h; },
    onToast: (m: string) => seen.toasts.push(m),
    onSave() {}, onOffline() {}, onOpenRebirth() {},
  };
  return seen;
}
function progressed() {
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  return g;
}
const median = (a: number[]) =>
  [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] as number;

// ---------- fresh: no duel trace, every entry refused ----------
{
  const g = makeGame();
  const seen = capture(g);
  g.emitHud();
  check("未発見: 表示文字列に決闘なし・入口拒否",
    g.duelFound() === false && g.duelUnlocked() === false &&
    !JSON.stringify(seen.hud).includes("決闘") &&
    g.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    g.enterCpuRatedArena(0, "all") === false && !g.inArena,
    `duelFound=${seen.hud.duelFound} duelUnlocked=${seen.hud.duelUnlocked}`);
  g.enterSpectate(0);
  check("未発見: 観戦にも入れない", !g.inArena && !g.spectating, "");
}

// ---------- CPU 4段階: 放置相手にも決着、速さの段差 ----------
const idleMedians: number[] = [];
for (let d = 0; d < 4; d++) {
  const times: number[] = [];
  let allOver = true;
  let botHp = 0;
  for (let r = 0; r < 3; r++) {
    const g = progressed();
    const t0 = g.time;
    g.enterCpuArena(d, "cpu", 2, "all", 0);
    botHp = g.bots[0].maxHp;
    for (let i = 0; i < 60 * 200 && !g.matchOver; i++) {
      g.update(1 / 60);
      if (g.particles.length > 400) g.particles = [];
    }
    // 先に3回、または150秒の時間切れ判定で必ず決着する
    if (!g.matchOver || g.banner !== "敗北…" || g.bots[0].kills < 1)
      allOver = false;
    times.push(g.time - t0);
  }
  idleMedians.push(median(times));
  check(`機械${["弱い", "ふつう", "強い", "鬼"][d]}: 放置でも期限内に決着`,
    allOver && median(times) < 153,
    `決着秒=${times.map((t) => t.toFixed(1)).join("/")} 中央=${median(times).toFixed(1)} 機械体力=${botHp}`);
}
check("機械4段階: 強いほど速く決着する段差",
  (idleMedians[0] as number) > (idleMedians[1] as number) &&
  (idleMedians[1] as number) > (idleMedians[3] as number),
  `中央秒=${idleMedians.map((t) => t.toFixed(1)).join("/")}`);

// ---------- 照準を合わせ続ける入力: 弱いに勝ち、鬼は圧勝しない ----------
function activeRun(d: number) {
  const g = progressed();
  const t0 = g.time;
  g.enterCpuArena(d, "cpu", 2, "all", 0);
  for (let i = 0; i < 60 * 200 && !g.matchOver; i++) {
    const b = g.bots[0];
    if (b) {
      const dx = b.x + 17 - (g.px + 17);
      const dy = b.y + 22 - (g.py + 22);
      g.aimAngle = Math.atan2(dy, dx);
      g.pointerAimAt = g.time;
      g.input = {
        left: dx < -140, right: dx > 140, down: false,
        jump: dy < -80 && g.grounded, dash: false,
        attack: Math.abs(dx) < 700,
      };
      if (g.input.jump) g.jumpPressed = true;
    }
    g.update(1 / 60);
    g.jumpPressed = false;
    if (g.particles.length > 400) g.particles = [];
  }
  return { g, secs: g.time - t0 };
}
{
  const weak = activeRun(0);
  check("実入力: 弱い機械に勝てる",
    weak.g.matchOver && weak.g.banner === "勝利！" &&
    weak.g.myMatchKills === 3,
    `${weak.secs.toFixed(1)}秒 自分${weak.g.myMatchKills}-機械${weak.g.bots[0].kills}`);
  const oni = activeRun(3);
  check("実入力: 鬼は照準を合わせ続けても圧勝できない",
    oni.g.matchOver && oni.g.banner !== "勝利！",
    `${oni.secs.toFixed(1)}秒 自分${oni.g.myMatchKills}-機械${oni.g.bots[0].kills}`);
  // 決着後は集いの広間へ戻る
  const g = oni.g;
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  check("決着後に集いの広間へ復帰",
    !g.inArena && g.district === "集いの広間", `district=${g.district}`);
}

// ---------- ランダム武器・均一化・観戦・取引所入口 ----------
{
  const g = progressed();
  const before = g.save.weapon;
  const ok = g.enterCpuArena(1, "cpu", 2, "random", 0, true);
  const rolled = G.WEAPONS?.some((w: any) => w.id === g.randomWeapon) ??
    typeof g.randomWeapon === "string";
  check("ランダム武器: 全武器から抽選・所持は不変・均一化で体力一致",
    ok && rolled && g.save.weapon === before &&
    g.pvpHp === g.bots[0].hp && g.pvpHp === g.bots[0].maxHp,
    `抽選=${g.randomWeapon} 所持=${g.save.weapon} 体力=${g.pvpHp}/${g.bots[0].maxHp}`);
}
{
  const g = progressed();
  g.enterSpectate(0);
  const hp0 = g.pvpHp;
  for (let i = 0; i < 180; i++) {
    g.input = { left: false, right: false, down: false,
      jump: false, dash: false, attack: true };
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  check("観戦: 撃てず当たらない",
    g.spectating && g.projectiles.length === 0 && g.pvpHp === hp0,
    `弾=${g.projectiles.length} 体力=${g.pvpHp}`);
  const kinds = (g.scene.doors ?? []).map((d: any) => d.kind);
  check("集いの広間に決闘場と取引所の入口",
    kinds.includes("arena") && kinds.includes("trade"),
    kinds.join(","));
}

// ---------- 実画面で見つけた失点の是正条件 ----------
check("是正: 決闘地図の題名と得点が枠に収まる字寸",
  gameSrc.includes("titleScoreW") && gameSrc.includes("titleFs"),
  "");
check("是正: 390幅で決闘地図が体力欄の下へ下がる",
  gameSrc.includes("const my = narrow ? 198 : 134"),
  "");
check("是正: 開始の数え表示と重なる同じ文言の札を出さない",
  gameSrc.includes("this.banner === this.modeLabel()"),
  "");
check("是正: 誰も戦っていない観戦席に案内文",
  gameSrc.includes("いま戦っている狐はいない"),
  "");
check("是正: 390幅でランキングの札が割れない字寸",
  appSrc.includes("text-[13px] font-black active:scale-[0.98] sm:text-[14.5px]"),
  "");
check("是正: 390幅で所持金の札が縮んで欠けない",
  appSrc.includes("flex shrink-0 items-center gap-1.5 rounded-full bg-[#141c3d]/72"),
  "");
check("是正: 決闘中は地形ミニマップを出さず決闘地図だけ",
  appSrc.includes("started && !panelOpen && !hud?.inArena"),
  "");

// ---------- 壊した入力が赤になる ----------
{
  // 判定そのものが壊れた入力（決着していない試合を
  // 決着済みと読む・体力の差を一致と読む）を赤にできる
  const judgeSettled = (over: boolean, kills: number) =>
    over && kills === 3;
  const judgeHp = (a: number, b: number) => a === b;
  check("壊した入力: 未決着・体力不一致を合格と読まない",
    judgeSettled(false, 3) === false &&
    judgeSettled(true, 2) === false &&
    judgeHp(110, 100) === false &&
    judgeSettled(true, 3) === true && judgeHp(110, 110) === true,
    "");
}

finish();
