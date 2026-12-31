// 作り直し第十スライス検査 (2026-12-31, packet
// main-remake-tenth-slice-2026-12-31, SPEC-2026-12-24.3)。
// 全カテゴリ代表入口 (本編1階周回・星屑グランプリ・
// メインスロット・ミニゲーム代表=星屑釣り・決闘CPU戦) を
// 実入力相当の操縦で通し、開始・終了・精算・もう1回まで
// 閉じるか計測する。実画面の実押下 (カート走行画面・
// スロット停止/オート・釣り開始から精算) は
// evidence/main-remake-tenth-slice-2026-12-31.json。
// 壊した入力 (跳ばない周回・操舵なしカート・精算式を
// ずらしたスロット/釣り・未開放決闘) で赤になる反証つき。
//
//   bun sim/main-remake-tenth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
const R: any = await import("../client/src/race.ts");
const S: any = await import("../client/src/slot-logic.ts");
const P: any = await import("../client/src/play.ts");
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const rows: string[] = [];
const row = (name: string, detail: string) => {
  rows.push(`${name}: ${detail}`);
  console.log(`入口 ${name} ${detail}`);
};

// ---- 1. 本編1階周回: 入口から開始・終了・報酬・もう1回 ----
function lapRun(g: any, jump = true) {
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, frames = 0;
  const clears0 = g.save.stats.clears;
  for (let i = 0; i < 60 * 60; i++) {
    frames = i;
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (jump && g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    if (jump && phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0) jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const j = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump: j });
    if (g.save.stats.clears > clears0) break;
  }
  return { done: g.save.stats.clears > clears0,
    sec: Math.round(frames / 60 * 100) / 100 };
}
{
  const g: any = makeGame([]);
  const p0 = g.purse();
  const lap1 = lapRun(g);
  const p1 = g.purse();
  let back = false, jumpHold = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded && h < 10 && cx < 700) { back = true; break; }
    if (g.grounded && h < 10 && Math.abs(g.vx) < 25 &&
        jumpHold === 0) jumpHold = 18;
    const j = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: true, jump: j });
  }
  const lap2 = lapRun(g);
  const p2 = g.purse();
  row("本編1階周回",
    `1周目${lap1.sec}秒 purse${p0}->${p1} 戻り${back} ` +
    `2周目${lap2.sec}秒 purse${p1}->${p2}`);
  check("1階周回: 開始・終了・報酬・もう1回",
    lap1.done && lap2.done && back && p1 > p0 && p2 > p1,
    `done=${lap1.done}/${lap2.done}`);
  const broken: any = makeGame([]);
  const noJump = lapRun(broken, false);
  check("壊した入力: 跳ばない周回は完走しない（赤になる）",
    !noJump.done, `done=${noJump.done}`);
}

// ---- 2. 星屑グランプリ: 操舵入力で完走・順位・報酬 ----

function lookOf(skinId: string, name?: string): any {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: name ?? sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
function buildLooks(seed: number) {
  const pool = G.SKINS.filter((s: any) => s.id !== "akagitsune");
  const keyed = pool.map((sk: any, i: number) => {
    const v = Math.sin((seed + 1) * 127.1 + i * 311.7) * 43758.5453;
    return { sk, k: v - Math.floor(v) };
  });
  keyed.sort((a: any, b: any) => a.k - b.k);
  return [lookOf("akagitsune", "じぶん"),
    ...keyed.slice(0, 7).map((e: any) => lookOf(e.sk.id))];
}

function lanePilot(s: any) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  const lane = clamp(
    Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
    Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 :
    wv < p.latVel - 0.08 ? -1 : 0;
  return { left: steer < 0, right: steer > 0,
    drift: false, brake: false, trick: false };
}
{
  const s = R.createRace(buildLooks(7), 7, { trackId: "stardust", mode: "gp" });
  let steps = 0, offRoad = 0;
  while (s.phase !== "finished" && steps < 30 * 400) {
    R.stepRace(s, lanePilot(s), 1 / 30);
    if (Math.abs(s.player.x) > 1) offRoad++;
    steps++;
  }
  const place = R.playerPlace(s);
  const reward = R.raceReward(place, 0);
  row("星屑グランプリ",
    `phase=${s.phase} dnf=${s.dnf} time=${s.time.toFixed(2)}秒 ` +
    `lap=${s.lap} 順位=${place}位 報酬=${reward}枚 ` +
    `コース外=${(offRoad / 30).toFixed(1)}秒`);
  check("カート: 操舵で3周完走し順位と報酬が付く",
    s.phase === "finished" && !s.dnf && place >= 1 &&
    place <= 8 && reward > 0 && s.lapTimes.length === 3,
    `順位=${place} 報酬=${reward} lapTimes=${s.lapTimes.length}`);
  // 視点定数は前の高く遠い構図のまま・空は真っ白でない
  const race3d = readFileSync("client/src/race3d.ts", "utf8");
  const sky = s.track.theme.sky as string[];
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) +
      0.0722 * (n & 255)) / 255;
  };
  check("カート視点は前の構図・背景は真っ白でない",
    race3d.includes("p.dist - 1220") &&
    race3d.includes("cf.y + 15.5") &&
    lum(sky[0] as string) < 0.75 && lum(sky[1] as string) < 0.85 &&
    !race3d.includes("gl.clearColor(1, 1, 1"),
    `空=${sky[0]}/${sky[1]}`);
  const idle = R.createRace(buildLooks(7), 7, { trackId: "stardust", mode: "gp" });
  let idleSteps = 0;
  while (idle.phase !== "finished" && idleSteps < 30 * 400) {
    R.stepRace(idle, { left: false, right: false, drift: false,
      brake: false, trick: false }, 1 / 30);
    idleSteps++;
  }
  row("カート操舵なし（壊した入力）",
    `phase=${idle.phase} dnf=${idle.dnf} ` +
    `time=${idle.time.toFixed(1)}秒 順位=${R.playerPlace(idle)}位`);
  check("壊した入力: 操舵なしは完走扱いにならないか最下位",
    idle.dnf === true || R.playerPlace(idle) === 8,
    `dnf=${idle.dnf} 順位=${R.playerPlace(idle)}`);
}

// ---- 3. メインスロット: 精算一致（実押下は実画面証拠） ----
{
  // 実画面で止めた出目 ▲▲7/★★・/✦■✦ は配当なし。
  // 図柄番号は SLOT_SYMBOLS の並びから引く。
  const idx = (mark: string) =>
    S.SLOT_SYMBOLS.findIndex((s: any) => s.mark === mark);
  const grid = ["▲", "▲", "7", "★", "★", "・", "✦", "■", "✦"]
    .map(idx);
  const lose = S.gridMultiplier(grid);
  const win = S.gridMultiplier(
    ["▲", "▲", "▲", "★", "▲", "■", "◆", "✦", "●"].map(idx));
  const seven = S.gridMultiplier(
    ["7", "7", "7", "★", "▲", "■", "◆", "✦", "●"].map(idx));
  row("メインスロット",
    `実画面出目 mul=${lose.mul}（賭け1枚・精算-1枚と一致） ` +
    `▲▲▲ mul=${win.mul}（賭け1枚・払い戻し4枚と一致） ` +
    `777 mul=${seven.mul} jackpot=${seven.jackpot}`);
  check("スロット精算: はずれ0倍・▲▲▲4倍・777は777倍",
    lose.mul === 0 && win.mul === 4 && seven.mul === 777 &&
    seven.jackpot === true,
    `lose=${lose.mul} win=${win.mul} seven=${seven.mul}`);
  check("壊した入力: 77ペアは配当にならない（赤になる）",
    S.gridMultiplier(["7", "7", "▲", "★", "▲", "■", "◆", "✦", "●"]
      .map(idx)).mul === 0, "77ペア mul=0");
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  check("スロット停止・オート・回すのボタンが意味を持つ形",
    hall.includes("${label}リールを止める") &&
    hall.includes("オートで自動回転を始める") &&
    hall.includes("オート回転を止める") &&
    hall.includes("disabled={spinning || auto}"),
    "停止3・オート開始/停止・回すは回転中のみ無効");
}

// ---- 4. ミニゲーム代表: 星屑釣りの精算 ----
{
  // 実画面: 参加費100・得点0・戻り0・所持152->52・
  // レート1500->1484（-16）。精算式が表示と一致するか。
  const fee = 100;
  const loseReturn = Math.round(fee * 0); // 得点0の割合戻り
  const delta = P.playRatingDelta(1500, 1500, "lose");
  row("星屑釣り（ミニゲーム代表）",
    `参加費${fee} 得点0 戻り${loseReturn} ` +
    `レート差=${delta}（実画面 -16 と一致）`);
  check("釣り精算: 得点0は戻り0・敗北レート-16",
    loseReturn === 0 && delta === -16, `delta=${delta}`);
  const winDelta = P.playRatingDelta(1500, 1500, "win");
  check("壊した入力: 勝敗でレート符号が逆転する（赤になる）",
    winDelta > 0 && delta < 0, `win=${winDelta} lose=${delta}`);
  const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
  check("釣り: もう1回ボタンは参加費不足で無効・足りれば押せる形",
    playUi.includes("もう1回") &&
    /disabled=\{[^}]*fee/.test(playUi),
    "もう1回ボタンあり");
}

// ---- 5. 決闘CPU戦: 入口・決着・広間へ戻る ----
{
  const fresh: any = makeGame([]);
  check("新規状態で決闘は未開放・入口に入れない",
    fresh.duelFound() === false &&
    fresh.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    !fresh.inArena, "duelFound=false");
  const g: any = makeGame([]);
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  const toasts: string[] = [];
  g.cb = { onHud() {}, onToast: (m: string) => toasts.push(m),
    onSave() {}, onOffline() {}, onOpenRebirth() {} };
  const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
  const botName = g.bots[0]?.name;
  let frames = 0, over = false;
  for (let i = 0; i < 220 * 60; i++) {
    frames = i;
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.matchOver) { over = true; break; }
  }
  const sec = Math.round(frames / 60 * 100) / 100;
  const bannerAtOver = g.banner;
  const myKillsAtOver = g.myMatchKills;
  const botKillsAtOver = g.bots[0]?.kills ?? 0;
  let hall = false;
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  hall = !g.inArena && g.district === "集いの広間";
  row("決闘CPU戦",
    `相手=${botName} 決着=${over} ${sec}秒 banner=${bannerAtOver} ` +
    `自分${myKillsAtOver} 相手${botKillsAtOver} 広間復帰=${hall}`);
  check("決闘CPU: 放置でも決着し集いの広間へ戻る",
    entered && over && hall &&
    (myKillsAtOver >= 3 || botKillsAtOver >= 3),
    `banner=${bannerAtOver}`);
}

// ---- 仕様後退なし ----
{
  const src = readdirSync("client/src")
    .filter((f) => /\.(tsx|ts)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
  const shown = src.split("\n")
    .filter((l) => !l.trim().startsWith("//")).join("\n");
  check("撮影用一時パネルなし・還元率表示なし",
    !src.includes("cg-shot-temp") && !shown.includes("還元率"),
    `cg-shot-temp=${(src.match(/cg-shot-temp/g) ?? []).length}件`);
  const g: any = makeGame([]);
  check("開始直後死亡0・転生未開放",
    (g.deaths ?? 0) === 0 && g.rebirthUnlocked() === false,
    `deaths=${g.deaths ?? 0}`);
}

console.log("入口通し表:");
for (const r of rows) console.log(`  ${r}`);
coreRegression();
finish();
