// 探索を幹道＋4分岐の洞窟へ作り替える
// (2026-12-30 user: 探索マップの意味がわからない /
// これで楽しめるとでも / 1ステージで4つくらい分岐して
// ほしい、SPEC-2026-12-24.3)。
//
// 形: 入口1本道のトンネルから幹道が東へ伸び、1階に
// 4つの分岐区間が幹道から登る。各分岐は棚列のアスレ
// で、先に報酬(武器台座/特殊報酬/隠しコイン)があり、
// 地面の幹道を歩いて帰れる。意味は灯りで読む: 幹道・
// 分岐入口・分岐棚・報酬に灯りを置き、案内文なしで
// 「東へ進む道と、登る分岐の先の報酬」が分かる。
// 密度: 天井スラブ450px間隔で棚の270px上まで下げ、
// 牙2本/スラブ、分岐棚の間に岩柱、幹道に跳び越え岩。
//
//   bun sim/main-explore-four-branches-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];

// ---- 構造: 1階4分岐・各分岐にアスレと報酬 ----
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  const ok = secs.length === 4 && secs.every((s: any) =>
    s.branch.length >= 4 && s.rewardName && s.fork.length >= 0);
  check(`${id}F 探索は4分岐で各分岐に棚列と報酬`,
    ok, secs.map((s: any) =>
      `${s.branch.length}棚/${s.rewardName}`).join(" "));
}

// ---- 密度: 天井・牙・分岐岩柱・幹道の跳び越え岩 ----
{
  const g: any = makeGame(ALL);
  let caveSolids = 0, hurdles = 0;
  for (let id = 1; id <= 8; id++)
    for (const s of G.exploreSectionsOf(id)) {
      caveSolids += s.cave.length;
      hurdles += s.hurdles.length;
    }
  const denseOk = (cave: number, hurd: number) =>
    cave >= 850 && hurd >= 140;
  check("探索の密度: 洞窟岩と幹道の跳び越え岩がきつい",
    denseOk(caveSolids, hurdles),
    `洞窟岩=${caveSolids} 跳び越え岩=${hurdles}`);
  // 壊した入力: 旧密度(天井600間隔・牙1本・幹道は
  // 入口2つだけ)は赤
  check("壊した入力: 旧密度は赤",
    !denseOk(520, 16), "旧=洞窟岩約520・跳び越え岩16");
  void g;
}

// ---- 幹道を歩いて帰れる: 区間3の地面から入口まで西へ ----
// 跳び越え岩は通常跳躍で越え、詰まらないことを実キーで
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const F = 700, S = 1400 + 1960; // 1F探索開始
  g.px = S + 15000 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = -1; g.grounded = true;
  g.districtId = 1;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, done = false, jumps = 0, frames = 0;
  let stuck = 0, maxStuck = 0, lastX = g.px;
  for (let i = 0; i < 60 * 120; i++) {
    frames = i;
    const cx = g.px + 17 - S, h = F - (g.py + 44);
    if (cx < 400 && h < 80) { done = true; break; }
    let jump = false;
    if (g.grounded && Math.abs(g.vx) < 30) jump = !held;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax && Math.abs(g.vx) < 60)
      jump = !held;
    else if (held && !g.grounded && g.vy < -150) jump = true;
    if (jump && !held) jumps++;
    held = jump;
    step(g, { left: true, jump });
    if (Math.abs(g.px - lastX) < 0.5 && g.grounded) {
      stuck++; maxStuck = Math.max(maxStuck, stuck);
    } else stuck = 0;
    lastX = g.px;
  }
  const cx = g.px + 17 - S;
  check("探索幹道: 奥から入口まで歩いて帰れる",
    done && maxStuck < 180,
    `cx=${Math.round(cx)} ${(frames / 60).toFixed(1)}秒 ` +
    `跳躍${jumps}回 最大停止${(maxStuck / 60).toFixed(1)}秒`);
}

// ---- 分岐を登って報酬へ: 1F区間2の棚列 ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const F = 700, S = 1400 + 1960;
  const sec = G.exploreSectionsOf(1)[1];
  const route = sec.branch.map((s: any) =>
    [s[0] + s[2] / 2, s[1]] as [number, number]);
  g.px = S + sec.entry[0] - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = 1;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let wi = 0, held = false, done = false;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - S, h = F - (g.py + 44);
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number];
      if (g.grounded && Math.abs(cx - wp[0]) < 70 &&
          Math.abs(h - wp[1]) < 70) wi++;
      else break;
    }
    const wp = route[Math.min(wi, route.length - 1)] as
      [number, number];
    if (wi >= route.length - 1 && g.grounded &&
        Math.abs(cx - wp[0]) < 90 &&
        Math.abs(h - wp[1]) < 80) { done = true; break; }
    if (g.grounded && wi > 0 && h < (route[wi - 1] as any)[1] - 200)
      wi--;
    const dx = wp[0] - cx, dh = wp[1] - h;
    let jump = false;
    if (g.grounded && dh > 40 && Math.abs(dx) < 460) jump = true;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax && dh > 24) jump = !held;
    else if (held && !g.grounded && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: dx < -10, right: dx > 10, jump });
  }
  const cx = g.px + 17 - S, h = F - (g.py + 44);
  check("探索分岐: 棚列を登って先の報酬棚へ届く",
    done, `cx=${Math.round(cx)} h=${Math.round(h)} wi=${wi}/${route.length}`);
}

coreRegression();
finish();
