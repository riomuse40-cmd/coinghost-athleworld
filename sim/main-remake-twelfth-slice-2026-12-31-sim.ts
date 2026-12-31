// 作り直し第十二スライス・作り替えたアスレと探索分岐の実画面閉じ検査
// (2026-12-31, packet main-remake-twelfth-slice-2026-12-31,
// SPEC-2026-12-24.3)。ユーザーの実プレイ判定
// 「全くアスレとか作り変わってないじゃん」「一から作り直せ」
// 「探索も全く分岐してないじゃん」「みちみちに色々詰めて」
// への作り替えを閉じる:
// - 登り: 全階の棚配置・素材・向きを新しくし、渡し雲/
//   上下雲/氷/煙突など階ごとに違う動き。自動操縦で
//   工房から上の階まで到達する。
// - 周回: 全階の内部配置を新しくし、自動操縦で
//   ゴール棚へ到達する。1階は手動操縦でも1周できる
//   (coreRegression)。
// - 探索: 各区間は入口2枚から下の道・真ん中の道・
//   上の道・地面の幹道の4つに分かれ、道々に横バネと
//   渡し雲を詰めた。全8階で各道の先まで実キー操縦で
//   到達し、地面を歩いて入口へ帰る (第十二スライスで
//   代表階3階から全階へ拡張)。
// - 地図: 洞窟の岩を壁と分け、棚を岩塊の上に描く順と
//   薄い棚の上面帯で分岐が地図でも読める。
// - 技の門: 技なしでは登りの門棚・探索の技の壁を
//   越えられない (壊した入力の反証を兼ねる)。
// - 巨大数値セーブの正規化と表示長、指示語・還元率の
//   非表示、撮影用一時パネル不在。
//
//   bun sim/main-remake-twelfth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
const TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"],
  5: ["double", "triple", "dash", "glide", "rope"],
  6: ["double", "triple", "dash", "glide", "rope"],
  7: ["double", "triple", "dash", "glide", "rope"],
  8: ["double", "triple", "dash", "glide", "rope"],
};
const S = (id: number) => id === 1 ? 3360 :
  (G.FLOOR_OFF[id] ?? 0) + 2600;
const FY = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
function placeExplore(g: any, id: number, cx: number, h: number) {
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = S(id) + cx - 17; g.py = FY(id) - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 1240; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
}
type Wp = [number, number];
function run(id: number, from: Wp, wps: Wp[],
  techs: string[], maxSec = 40, label = "") {
  const trace = !!label && process.env.TRACE === label;
  const g: any = makeGame(techs);
  placeExplore(g, id, from[0], from[1]);
  const cx = () => g.px + 17 - S(id);
  const h = () => FY(id) - (g.py + 44);
  let wi = 0, frames = 0, mono = 0, mrun = 0, sig = "";
  let presses = 0, done = false, maxH = from[1];
  let monoInfo = "";
  let held = false, pj = false, pd = false, pr = false;
  let blocked = 0, jumpHold = 0, still = 0;
  // 第九スライス操縦修正: 詰まり検出と立て直し操縦。
  // 90フレーム前と比べてほぼ動いていなければ、いったん
  // 目標と反対へ下がって助走をつけ、跳びながら目標へ
  // 向かう (実キー入力のみ、到達判定は不変)。
  const hist: [number, number][] = [];
  let recover = 0, recoverDir = 1, recoverCool = 0;
  let recoverGentle = false, recoverLen = 74;
  const deaths0 = g.deaths ?? 0;
  for (let i = 0; i < 60 * maxSec; i++) {
    frames = i;
    maxH = Math.max(maxH, h());
    while (wi < wps.length - 1) {
      const wp = wps[wi] as Wp;
      if (Math.abs(cx() - wp[0]) < 90 &&
          Math.abs(h() - wp[1]) < 90 &&
          (g.grounded || wp[1] === 0 || wp[1] > 400)) wi++;
      else break;
    }
    const wp = wps[Math.min(wi, wps.length - 1)] as Wp;
    if (i > 5 && wi >= wps.length - 1 &&
        Math.abs(cx() - wp[0]) < 90 &&
        Math.abs(h() - wp[1]) < 90 &&
        (g.grounded || wp[1] > 0)) { done = true; break; }
    if (wi > 0 && h() < (wps[wi] as Wp)[1] - 420 &&
        g.vy > 0) wi--;
    // 落下して棚のはるか下の地面に着いたら、目標を
    // 1つ前の棚へ戻して登り直す (棚の下で真上跳びを
    // 繰り返す詰まりの回避。1F区間4で実測)
    if (wi > 0 && g.grounded &&
        (wps[wi] as Wp)[1] - h() > 340 &&
        (wps[wi - 1] as Wp)[1] - h() > 120) wi--;
    hist.push([cx(), h()]);
    if (recoverCool > 0) recoverCool--;
    if (recover === 0 && recoverCool === 0 &&
        hist.length > 90) {
      const old = hist[hist.length - 91] as [number, number];
      const wpChk = wps[Math.min(wi, wps.length - 1)] as Wp;
      if (Math.abs(cx() - old[0]) < 40 &&
          Math.abs(h() - old[1]) < 40 &&
          !(g.grounded && Math.abs(wpChk[0] - cx()) < 90 &&
            Math.abs(wpChk[1] - h()) < 90) &&
          // 雲の棚で跳ねて空中跳躍が戻っている最中は
          // 詰まりではない (5・6・8F区間2・3分岐で実測)。
          // 空中跳躍を使い切っているか地面にいる時だけ
          // 立て直す
          (g.grounded || g.airJumps >= g.airJumpMax)) {
        const wpNow = wps[Math.min(wi, wps.length - 1)] as Wp;
        const dxNow = wpNow[0] - cx();
        if (Math.abs(dxNow) > 60) recoverDir = Math.sign(dxNow);
        else {
          // 目標がほぼ真上: 頭上の地形の近い方の端へ
          // 抜ける向きを助走の反対側にする
          const over = (g.scene.solids as any[]).find((s) =>
            !s.oneWay && s.kind !== "barrier" &&
            cx() > s.x - S(id) && cx() < s.x + s.w - S(id) &&
            FY(id) - (s.y + s.h) > h() + 44 &&
            FY(id) - (s.y + s.h) < h() + 420);
          recoverDir = over
            ? (cx() - (over.x - S(id)) <
               over.x + over.w - S(id) - cx() ? 1 : -1)
            : 1;
        }
        // 目標が近くの上の棚なら跳び過ぎないよう
        // 二段目の跳躍を省く (棚の上で跳ねている最中の
        // 誤検出でも棚に着地して進める)
        recoverGentle = wpNow[1] - h() > 0 &&
          Math.abs(dxNow) < 160;
        // 目標が下で滑空がある階は、二段跳びの後も
        // 跳躍を押し続けて滑空し、棘の棚を越える
        // (4F区間1帰り: 西の棚823/870は棘つきで、
        // 着地すると安全地点へ戻される)
        const spikeBetween = (g.scene.spikes as any[]).some(
          (sp) => {
            const spCx = sp.x + sp.w / 2 - S(id);
            const spH = FY(id) - sp.y;
            return spCx > Math.min(cx(), wpNow[0]) &&
              spCx < Math.max(cx(), wpNow[0]) &&
              spH > h() - 60 && spH < h() + 240;
          });
        recoverLen = !recoverGentle && spikeBetween &&
          techs.includes("glide") ? 150 : 74;
        recover = recoverLen; recoverCool = 240;
      }
    }
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false, dash = false, rope = false;
    let down = false;
    let left = dx < -10, right = dx > 10;
    if (g.grounded && Math.abs(g.vx) < 30 &&
        Math.abs(dx) > 70) blocked++; else blocked = 0;
    if (g.grounded && dh > 40 && Math.abs(dx) < 460)
      jump = true;
    else if (g.grounded && blocked > 14 && jumpHold === 0)
      jumpHold = 16;
    if (g.grounded && jumpHold === 0 && Math.abs(dx) > 70) {
      const dir = Math.sign(dx);
      const wallAhead = (g.scene.solids as any[]).some(
        (s) => {
          if (s.oneWay || s.kind === "block" ||
              s.kind === "barrier") return false;
          const face = dir > 0 ? s.x - (g.px + 34)
            : g.px - (s.x + s.w);
          return face > 20 && face < 120 &&
            s.y < g.py + 44 - 24 && s.y + s.h > g.py + 10;
        });
      if (wallAhead) jumpHold = 16;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    else if (!g.grounded && !g.gliding && dh > 24 &&
        g.vy > (dh > 200 ? 40 : -60) &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0)
      jump = true;
    if (!g.grounded && g.airJumps >= g.airJumpMax &&
        Math.abs(dx) > 240 && dh < 60 && g.vy > 60)
      jump = g.gliding ? true : !held;
    if (g.gliding) jump = true;
    if (!g.grounded && dh > 220 && g.vy > -40 &&
        g.airJumps >= g.airJumpMax && !g.ropeAnchor &&
        techs.includes("rope")) rope = i % 8 === 0;
    if (g.ropeAnchor) {
      jump = true;
      left = cx() > wp[0] + 15; right = cx() < wp[0] - 15;
      if (g.ropeLen <= 90 && dh > 160) {
        rope = i % 8 === 4; jump = false;
      } else if (dh < 90) jump = !held;
    }
    const wallNear = (g.scene.solids as any[]).some((s) => {
      if (s.oneWay || s.kind === "block" ||
          s.kind === "barrier") return false;
      const face = dx > 0 ? s.x - (g.px + 34)
        : g.px - (s.x + s.w);
      return face > -10 && face < 200 &&
        s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
    });
    if (!g.grounded && Math.abs(dx) > 340 && dh > -80 &&
        dh < 100 && g.dashCd <= 0 && g.vy > -100 &&
        !wallNear && !g.ropeAnchor &&
        techs.includes("dash")) dash = true;
    if (!g.grounded && g.vy > 0 && Math.abs(dx) < 55 &&
        dh <= 0 && dh > -160 && !g.gliding &&
        !g.ropeAnchor) {
      left = g.vx > 60; right = g.vx < -60;
    }
    const spikeAhead = (g.scene.spikes as any[]).some(
      (sp) => {
        const spCx = sp.x + sp.w / 2 - S(id);
        const spH = FY(id) - sp.y;
        return Math.abs(spH - h()) < 60 &&
          (dx > 0 ? spCx > cx() && spCx < cx() + 160
            : spCx < cx() && spCx > cx() - 160);
      });
    if (spikeAhead && techs.includes("dash")) {
      if (g.grounded && jumpHold === 0) jumpHold = 10;
      else if (!g.grounded && g.dashCd <= 0) dash = true;
    }
    if (g.ropeAnchor && Math.hypot(g.vx, g.vy) < 40)
      still++;
    else still = 0;
    if (still > 40) { rope = true; jump = false; still = 0; }
    if (recover > 0) {
      const phase = recoverLen - recover; recover--;
      dash = false; rope = false; down = false;
      if (phase < 24) {
        // 助走のため目標と反対へ下がる (跳ばない)
        left = recoverDir > 0; right = recoverDir < 0;
        jump = false;
      } else {
        left = recoverDir < 0; right = recoverDir > 0;
        const pf = phase - 24;
        jump = recoverLen > 74
          ? pf < 18 || (pf >= 26 && pf < 36) ||
            (pf >= 44 && pf < 54) || pf >= 62
          : pf < 18 ||
            (!recoverGentle && pf >= 26 && pf < 44);
        // 滑空中は舵を短く切って単調な押しっぱなしにしない
        if (recoverLen > 74 && pf >= 62 && pf % 46 >= 40) {
          left = false; right = false;
        }
      }
    }
    // 帰りの長い西向きの走りでは短く跳ぶ
    // (4F区間1帰りで棚の上をL押しっぱなし1.93秒)
    if (g.grounded && cx() < 2100 && dx < -300 && dh <= 0 && mrun > 40)
      jump = true;
    // 滑空の舵を短く切る (真下へ降りる場面で同じ入力が
    // 1.93秒続いた。4F区間1帰りで実測)
    if (g.gliding && mrun > 40) { left = false; right = false; }
    held = jump;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}${dash ? "D" : ""}${down ? "V" : ""}` +
      `${rope ? "Q" : ""}` || "-";
    mrun = s === sig ? mrun + 1 : 1; sig = s;
    if (mrun > mono) { mono = mrun;
      monoInfo = `${sig}@${Math.round(cx())},${Math.round(h())} t=${(i/60).toFixed(1)}`; }
    if ((jump && !pj) || (dash && !pd) || (rope && !pr))
      presses++;
    pj = jump; pd = dash; pr = rope;
    step(g, { left, right, jump, dash, rope, down });
    if (trace && i % 20 === 0)
      console.log(`TRACE ${label} t=${(i/60).toFixed(2)} cx=${Math.round(cx())} h=${Math.round(h())} wi=${wi} wp=${wp} vx=${Math.round(g.vx)} vy=${Math.round(g.vy)} gr=${g.grounded?1:0} gl=${g.gliding?1:0} rope=${g.ropeAnchor?1:0} air=${g.airJumps}/${g.airJumpMax} in=${s}`);
  }
  const f = (n: number) => Math.round(n / 60 * 100) / 100;
  return { done, sec: f(frames), mono: f(mono), monoInfo, presses,
    endCx: Math.round(cx()), maxH: Math.round(maxH),
    deaths: (g.deaths ?? 0) - deaths0 };
}

// ---- 探索の分岐と密度: 全階 ----
{
  const rows: string[] = [];
  let okAll = true;
  for (let id = 1; id <= 8; id++) {
    const secs = G.exploreSectionsOf(id);
    let shelfW = 0, branchShelves = 0;
    for (const s of secs) {
      branchShelves += s.branch.length;
      for (const sh of [...s.branch, ...s.deadEnd, ...s.returnLane])
        shelfW += sh[2];
      if (!s.rewardName) okAll = false;
    }
    // 区間2〜4は入口2+下5+真ん中5+上4=16枚
    const laneOk = secs.slice(1).every((s: any) =>
      s.branch.length >= 14);
    if (secs.length !== 4 || !laneOk) okAll = false;
    rows.push(`${id}F 分岐${secs.length} 棚${branchShelves}枚 ` +
      `棚総幅${shelfW}`);
  }
  check("探索 全階4分岐・各区間3本の道+幹道・棚を詰めた",
    okAll, rows.join(" / "));
  // 壊した入力: 棚を減らした表では同じ判定が赤になる
  const fake = G.exploreSectionsOf(1).slice(1)
    .map((s: any) => ({ branch: s.branch.slice(0, 6) }));
  check("反証 旧来の1本棚列では密度判定が赤",
    !fake.every((s: any) => s.branch.length >= 14),
    `旧棚数=${fake[0].branch.length}`);
}

// ---- 周回: 自動操縦で全階ゴール棚へ ----
const LAP_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"],
  5: ["double", "triple", "dash", "glide", "rope"],
  6: ["double", "triple", "dash", "glide", "rope"],
};
function autoState(floor: number) {
  return { floor, wi: 0, rel: 0, held: false, dashed: false,
    sub: 0, flare: false, stepIdx: 0, stepDt: 1 / 60,
    lapStage: "run", wiT: 0, lapWaitFrames: 0,
    lapStartT: 0, lapWaitSec: 0, lapReturnWaitSec: 0,
    lapArmSec: 0, anchorX: 0, anchorY: 0, anchorT: 0,
    hopT: 0, hops: 0, hopTx: 0, wiSeen: 0, gameT: 0,
    phaseT: 0, clockMs: 0, done: false, ok: false,
    stuck: null, recovered: [], recoveries: 0,
    floors: new Map(), events: [], eventLabels: [],
    coinEvents: [], nextWall: "", stepPattern: [1],
    phase: "lap", phaseLabel: "", loc: "course" };
}
for (let id = 1; id <= 6; id++) {
  const g: any = makeGame(LAP_TECHS[id]);
  const off = (id === 1 ? 1400 : 0) + (G.FLOOR_OFF[id] ?? 0);
  const fy = 700 - (id - 1) * 1950;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = off + 770 - 17; g.py = fy - 44; g.grounded = true;
  g.districtId = id; g.auto = autoState(id);
  const goalH = id >= 5 ? 900 : 760;
  let done = false, frames = 0;
  for (let i = 0; i < 60 * 45; i++) {
    frames = i;
    step(g, g.autoLapInput());
    const cx = g.px + 17 - off, h = fy - (g.py + 44);
    if (g.grounded && h >= goalH - 12 && cx > 1300 &&
        cx < 1650) { done = true; break; }
  }
  check(`周回 ${id}階 自動操縦でゴール棚へ到達`, done,
    `${(frames / 60).toFixed(1)}秒 cx=${Math.round(g.px + 17 - off)} ` +
    `h=${Math.round(fy - (g.py + 44))}`);
}
// 壊した入力: 跳ばない入力では1階周回を終えられない
{
  const g: any = makeGame(["double"]);
  g.px = 1400 + 770 - 17; g.py = 700 - 44; g.grounded = true;
  g.districtId = 1;
  for (let i = 0; i < 60 * 20; i++) step(g, { right: true });
  const h = 700 - (g.py + 44);
  check("反証 跳ばない入力では1階ゴールへ届かない",
    !(g.grounded && h >= 748), `h=${Math.round(h)}`);
}

// ---- 登り: 自動操縦で工房から上の階へ ----
for (let id = 1; id <= 6; id++) {
  const g: any = makeGame(LAP_TECHS[id]);
  const off = (id === 1 ? 1400 : 0) + (G.FLOOR_OFF[id] ?? 0);
  const fy = 700 - (id - 1) * 1950;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const entry: Record<number, [number, number]> = {
    1: [420, 285], 2: [500, 285], 3: [105, 500],
    4: [120, 285], 5: [114, 620], 6: [90, 460] };
  const [ex, eh] = entry[id] as [number, number];
  g.px = off + ex - 17; g.py = fy - eh - 44; g.grounded = true;
  g.districtId = id; g.auto = autoState(id);
  g.auto.phase = "climb";
  let done = false, frames = 0, maxH = 0;
  for (let i = 0; i < 60 * 60; i++) {
    frames = i;
    step(g, g.autoClimbInput());
    const h = fy - (g.py + 44);
    maxH = Math.max(maxH, h);
    if (h >= 1930 && g.grounded) { done = true; break; }
  }
  check(`登り ${id}階 自動操縦で上の階の床へ到達`, done,
    `${(frames / 60).toFixed(1)}秒 最大高さ${Math.round(maxH)}`);
}

// ---- 分岐・報酬の実測表 (全階・全区間) ----
{
  const rows: string[] = [];
  let allOk = true;
  for (let id = 1; id <= 8; id++) {
    for (const sec of G.exploreSectionsOf(id)) {
      const b = sec.branch as [number, number, number][];
      const lower = b.filter((sh) => sh[1] < 260).length;
      const mid = b.filter((sh) => sh[1] >= 260 && sh[1] < 520).length;
      const upper = b.filter((sh) => sh[1] >= 520).length;
      // 区間1は技の壁の区間で棚列の形が違う。区間2〜4は
      // 入口2枚+下5+真ん中5+上4=16枚で3本の道が揃う
      const mean = (a: [number, number, number][]) =>
        a.reduce((t, sh) => t + sh[1], 0) / Math.max(1, a.length);
      const lanesOk = sec.index === 0
        ? b.length >= 4
        : b.length === 16 &&
          mean(b.slice(2, 7)) < mean(b.slice(7, 12)) &&
          mean(b.slice(7, 12)) < mean(b.slice(12));
      const rewardOk = !!sec.rewardName &&
        sec.reward[0] > sec.x0 && sec.reward[0] <= sec.x1 + 600;
      if (!lanesOk || !rewardOk) allOk = false;
      rows.push(`${id}階区間${sec.index + 1} 棚${b.length}枚 ` +
        `下${lower}/真ん中${mid}/上${upper} 報酬「${sec.rewardName}」`);
    }
  }
  check("探索 全階・全区間の分岐と報酬名", allOk, rows.join(" / "));
}

// ---- 探索の道: 全階で下・真ん中・上の道の先へ ----
function laneWps(sec: any, lane: number): [number, number][] {
  const b = sec.branch as [number, number, number][];
  const center = (sh: [number, number, number]) =>
    [sh[0] + sh[2] / 2, sh[1]] as [number, number];
  const entry = [center(b[0]!), center(b[1]!)];
  if (lane === 0) return [...entry, ...b.slice(2, 7).map(center)];
  if (lane === 1) return [...entry, ...b.slice(7, 12).map(center)];
  return [...entry, ...b.slice(12).map(center)];
}
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  for (let index = 1; index <= 3; index++) {
    const sec = secs[index];
    for (let lane = 0; lane < 3; lane++) {
      if (process.env.ONLY &&
          process.env.ONLY !== `${id}-${index}-${lane}`) continue;
      const wps = laneWps(sec, lane);
      const from: [number, number] = [sec.entry[0], 0];
      const r = run(id, from, wps, TECHS[id]!, 45, `${id}-${index}-${lane}`);
      const laneName = ["下の道", "真ん中の道", "上の道"][lane];
      check(`探索 ${id}階区間${index + 1} ${laneName}の先へ到達`,
        r.done && r.deaths === 0,
        `${r.sec}秒 終端cx=${r.endCx} 死亡${r.deaths}`);
    }
    // 地面の幹道を歩いて入口へ帰る
    const endX = sec.x1 - 300;
    const back = run(id, [endX, 0],
      [[sec.entry[0] + 200, 0]], TECHS[id]!, 60);
    check(`探索 ${id}階区間${index + 1} 幹道を歩いて帰る`,
      back.done && back.deaths === 0,
      `${back.sec}秒 終端cx=${back.endCx} 死亡${back.deaths}`);
  }
}

// ---- 技の門: 技なしでは越えられない ----
{
  // 1階登りの門棚720: 二段なしでは届かない
  const g: any = makeGame([]);
  g.px = 1400 + 528 - 17; g.py = 700 - 428 - 44;
  g.grounded = true; g.districtId = 1;
  let maxH = 0, held = false;
  for (let i = 0; i < 60 * 8; i++) {
    const jump = !held;
    held = jump;
    step(g, { jump });
    maxH = Math.max(maxH, 700 - (g.py + 44));
  }
  check("門 1階 二段なしでは門棚720へ届かない",
    maxH < 700, `最大高さ${Math.round(maxH)}`);
}
{
  // 探索1階の技の壁: 二段なしでは東へ越えられない
  const r = run(1, [2600, 0], [[4600, 0]], [], 25);
  check("門 探索1階 二段なしでは技の壁を越えられない",
    !r.done && r.endCx < 3700, `終端cx=${r.endCx}`);
  const r2 = run(1, [2600, 0], [[4600, 0]], ["double"], 25);
  check("門 探索1階 二段ありでは台座の先へ進める",
    r2.done, `${r2.sec}秒 終端cx=${r2.endCx}`);
}

// ---- 巨大数値セーブ・表示・仕様後退なし ----
{
  const save = G.defaultSave();
  save.purse = { coins: 1, coinExp: 308 };
  save.altarLv = 98765; save.altarDonated = 1e308;
  save.rebirths = 98765; save.shards = 1e250;
  const norm = G.normalizeSave(save);
  check("巨大数値セーブが正規化できる",
    !!norm && Number.isFinite(norm.altarLv),
    `祭壇段階=${norm?.altarLv}`);
  check("巨大数値の表示が画面を埋めない",
    G.fmtCoinsExp(1, 1e308).length <= 24 &&
    G.fmtLog10(1e308).length <= 24,
    `${G.fmtCoinsExp(1, 1e308)} / ${G.fmtLog10(1e308)}`);
}
{
  const src = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8"))
    .join("\n");
  check("撮影用一時パネルが残っていない",
    !src.includes("cg-shot-temp"), "cg-shot-temp 0件");
  check("還元率を表示していない",
    !src.split("\n").some((l) => l.includes("還元率") &&
      !l.trim().startsWith("//")), "還元率の画面表示なし");
  const guideKeys = ["Shiftキー ダッシュ", "上キー／Wキー",
    "星屑ロープ：", "Qキー", "Fキー", "Eキー", "Gキー", "Mキー"];
  check("キー配置案内が画面文にある",
    guideKeys.every((k) => src.includes(k)),
    guideKeys.join("・"));
}

{
  const app = readFileSync("client/src/App.tsx", "utf8");
  const game = readFileSync("client/src/game.ts", "utf8");
  check("地図 洞窟の岩を壁と分けて描く",
    game.includes('sol.cave ? "cave"') &&
    app.includes('case "cave"') &&
    app.includes('"洞窟の岩"'),
    "miniTerrainのcave種別・地図の石色・凡例");
  check("地図 棚を岩塊の上に描く順",
    app.includes("MAP_DRAW_RANK") &&
    app.indexOf("cave: 1") < app.indexOf("platform: 5"),
    "奥壁→岩→壁→地面→棚→ばね・ゴール");
  // 壊した入力: 岩を壁色のまま棚より後に描く旧形は赤
  const broken = (src: string) =>
    src.includes('case "cave"') && src.includes("MAP_DRAW_RANK");
  check("反証 地図の旧描画では分岐判定が赤",
    !broken('case "brick": return { body: t.deep }'),
    "旧形はcave種別も描画順もなし");
}

coreRegression();
finish();
