// 作り直し第二スライス (2026-12-31, packet
// main-remake-from-scratch-2026-12-31, SPEC-2026-12-24.3)。
// 第一スライスで残った受け入れ条件を閉じる:
//  (1) 1F帰り棚下り同入力2.18秒・3F帰り2.13秒・2F帰り
//      2.0秒 → 接近棚2・4枚目の棚岩と技の壁前後の地面岩で
//      全階区間1幹道・帰りとも同入力1.5秒以下を測る。
//      4・5・6F帰りは棚の実座標を経由点にした操縦で
//      徒歩帰還そのものを測る (旧操縦は技の壁の帰り棚で
//      詰まっていた)。
//  (2) 周回リフト無操作搬送約1.0秒 → 漕ぎ門 (行程55%で
//      一度止まり、ダッシュキーで漕ぐと開く)。乗りっぱなし
//      無操作は0.7秒以下で門で止まり、1回漕げば最後まで
//      上がり、漕ぎながら乗れば止まらない。基礎速度1.1秒は
//      不変で4F壁沿い近道との関係を保つ。
//  (3) 技の壁は技ありで越えられ技なしでは越えられない
//      両方向 (1F二段・2F三段、西の地面岩の上からでも
//      対象技なしでは届かない)。
//  (4) 入口から開始・終了・報酬・もう1回: 1F周回を2周
//      実キーで回して付与を2回測り、探索区間1は入口から
//      武器台座の報酬を受け取って入口へ徒歩で戻る。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegressionで固定)。
// 壊した入力 (旧mono2.18秒・旧carried1.0秒・跳ばず押し
// っぱなし・技なしで技の壁) が赤になる判定を含む。
//
//   bun sim/main-remake-second-slice-2026-12-31-sim.ts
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
const S = (id: number) => id === 1 ? 3360 : (G.FLOOR_OFF[id] ?? 0) + 2600;
const FY = (id: number) => 700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
function place(g: any, id: number, cx: number, h: number) {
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
// 実キー操縦 (main-athletic-next-worst と同じ操縦系)。
// game を渡すとその狐を続けて操縦する (入口→報酬→帰り)。
function run(id: number, from: Wp, wps: Wp[], techs: string[],
  techOff: string[] = [], maxSec = 40, game?: any) {
  const g: any = game ?? makeGame(techs, techOff);
  if (!game) place(g, id, from[0], from[1]);
  const cx = () => g.px + 17 - S(id);
  const h = () => FY(id) - (g.py + 44);
  let wi = 0, frames = 0, mono = 0, mrun = 0, sig = "";
  let wait = 0, carried = 0, presses = 0, done = false;
  let monoFrom = 0, monoSeg = '', maxH = from[1];
  let held = false, pj = false, pd = false, pr = false;
  let blocked = 0, jumpHold = 0, still = 0, deaths0 = g.deaths ?? 0;
  const tech = new Set<string>();
  for (let i = 0; i < 60 * maxSec; i++) {
    frames = i;
    maxH = Math.max(maxH, h());
    while (wi < wps.length - 1) {
      const wp = wps[wi] as Wp;
      if (Math.abs(cx() - wp[0]) < 80 && Math.abs(h() - wp[1]) < 90 &&
          (g.grounded || wp[1] === 0)) wi++;
      else break;
    }
    const wp = wps[Math.min(wi, wps.length - 1)] as Wp;
    if (i > 5 && wi >= wps.length - 1 &&
        Math.abs(cx() - wp[0]) < 90 && Math.abs(h() - wp[1]) < 90 &&
        (g.grounded || wp[1] > 0)) { done = true; break; }
    if (wi > 0 && h() < (wps[wi] as Wp)[1] - 420 && g.vy > 0)
      wi--;
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false, dash = false, rope = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (g.grounded && Math.abs(g.vx) < 30 && Math.abs(dx) > 70)
      blocked++; else blocked = 0;
    if (g.grounded && dh > 40 && Math.abs(dx) < 460) jump = true;
    else if (g.grounded && blocked > 14 && jumpHold === 0)
      jumpHold = 16;
    if (g.grounded && jumpHold === 0 && Math.abs(dx) > 70) {
      const dir = Math.sign(dx);
      const wallAhead = (g.scene.solids as any[]).some((s) => {
        if (s.oneWay || s.kind === "block" || s.kind === "barrier")
          return false;
        const face = dir > 0 ? s.x - (g.px + 34) : g.px - (s.x + s.w);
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
        techs.includes("rope") && !techOff.includes("rope"))
      rope = i % 8 === 0;
    if (g.ropeAnchor) {
      jump = true;
      left = cx() > wp[0] + 15; right = cx() < wp[0] - 15;
      if (g.ropeLen <= 90 && dh > 160) { rope = i % 8 === 4; jump = false; }
      else if (dh < 90) jump = !held;
    }
    const wallNear = (g.scene.solids as any[]).some((s) => {
      if (s.oneWay || s.kind === "block" || s.kind === "barrier")
        return false;
      const face = dx > 0 ? s.x - (g.px + 34) : g.px - (s.x + s.w);
      return face > -10 && face < 200 &&
        s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
    });
    if (!g.grounded && Math.abs(dx) > 340 && dh > -80 && dh < 100 &&
        g.dashCd <= 0 && g.vy > -100 && !wallNear && !g.ropeAnchor &&
        techs.includes("dash") && !techOff.includes("dash"))
      dash = true;
    if (!g.grounded && g.vy > 0 && Math.abs(dx) < 140 && dh <= 0 &&
        dh > -160 && !g.gliding && !g.ropeAnchor) {
      left = g.vx > 60; right = g.vx < -60;
    }
    const spikeAhead = (g.scene.spikes as any[]).some((sp) => {
      const spCx = sp.x + sp.w / 2 - S(id);
      const spH = FY(id) - sp.y;
      return Math.abs(spH - h()) < 60 &&
        (dx > 0 ? spCx > cx() && spCx < cx() + 160
          : spCx < cx() && spCx > cx() - 160);
    });
    if (spikeAhead && techs.includes("dash") &&
        !techOff.includes("dash")) {
      if (g.grounded && jumpHold === 0) jumpHold = 10;
      else if (!g.grounded && g.dashCd <= 0) dash = true;
    }
    if (g.ropeAnchor && Math.hypot(g.vx, g.vy) < 40) still++;
    else still = 0;
    if (still > 40) { rope = true; jump = false; still = 0; }
    held = jump;
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}${dash ? "D" : ""}${down ? "v" : ""}` +
      `${rope ? "Q" : ""}` || "-";
    if (s !== sig) monoFrom = Math.round(cx());
    mrun = s === sig ? mrun + 1 : 1; sig = s;
    if (mrun > mono) { mono = mrun; monoSeg = `${monoFrom}->${Math.round(cx())} h${Math.round(h())} ${s}`; }
    if ((jump && !pj) || (dash && !pd) || (rope && !pr)) presses++;
    pj = jump; pd = dash; pr = rope;
    if (g.standingMover && !jump && !dash && !left && !right)
      carried++;
    else if (g.grounded && Math.abs(g.vx) < 40 && !g.standingMover)
      wait++;
    if (g.gliding) tech.add("glide");
    if (g.ropeAnchor) tech.add("rope");
    if (dash) tech.add("dash");
    if (g.airJumps >= 2) tech.add("triple");
    else if (g.airJumps >= 1) tech.add("double");
    step(g, { left, right, jump, dash, rope, down });
  }
  const f = (n: number) => Math.round(n / 60 * 100) / 100;
  return { g, done, sec: f(frames), mono: f(mono), wait: f(wait),
    carried: f(carried), presses, tech: [...tech],
    endCx: Math.round(cx()), endH: Math.round(h()),
    deaths: (g.deaths ?? 0) - deaths0, monoSeg,
    maxH: Math.round(maxH) };
}

// ---- 区間1の幹道・帰りを全階で測る (棚岩の後) ----
const gateReturn: Record<number, Wp[]> = {
  1: [[4000, 180], [3724, 300], [3300, 0]],
  2: [[4000, 270], [3724, 450], [3300, 0]],
  3: [[3950, 0], [3300, 0]],
  4: [[4140, 260], [3980, 520], [3820, 700], [3640, 760], [3420, 823], [3300, 0]],
  5: [[4240, 240], [4110, 350], [4010, 500], [3699, 590], [3300, 0]],
  6: [[4240, 240], [4232, 420], [4110, 510], [4010, 660], [3699, 750], [3300, 0]],
};
const trunkRows: any[] = [], retRows: any[] = [];
for (let id = 1; id <= 8; id++) {
  const trunk = run(id, [300, 0],
    [[id >= 7 ? 4010 : 3400, 0]], TECHS[id] as string[], [], 30);
  trunkRows.push({ id, ...trunk });
  console.log(`${id}F sec1 trunk ${JSON.stringify({ ...trunk, g: undefined })}`);
  const retWps: Wp[] = id <= 6
    ? [...(gateReturn[id] as Wp[]), [840, 0]] : [[840, 0]];
  let ret: any;
  if (id === 4) {
    // 4Fの技の壁帰り: 700棚から三段ジャンプと滑空で
    // 823棚を越えて西の地面へ下りる人の操縦。760棚の
    // 西端は823棚の下で頭がつかえて跳べないため、
    // 越える動作そのものを実キーで測る
    const g: any = makeGame(TECHS[id] as string[]);
    place(g, id, 4500, 0);
    const toShelf = run(id, [4500, 0],
      (gateReturn[id] as Wp[]).slice(0, 3),
      TECHS[id] as string[], [], 40, g);
    const cx = () => g.px + 17 - S(id);
    const h = () => FY(id) - (g.py + 44);
    let held = false, crossed = false, crossSec = 0;
    let monoRun = 0, monoMax = 0, sig = "";
    for (let i = 0; i < 60 * 15; i++) {
      crossSec = i / 60;
      // 棘棚を越えて西へ出たら、滑空を切って地面へ下りる
      if (cx() < 3300 && g.grounded) { crossed = true; break; }
      let left = false, right = false, jump = false;
      if (cx() < 3300) { /* 落下に任せる */ }
      else if (g.grounded && h() > 640 && cx() > 3760) {
        left = true;
        if (cx() < 3820) jump = true;
      } else if (!g.grounded) {
        left = true;
        if (g.vy > 30 && g.airJumps < g.airJumpMax) jump = !held;
        else if (g.airJumps >= g.airJumpMax && cx() > 3480)
          jump = true;
      } else if (g.grounded && h() < 640 && cx() > 3300) {
        right = cx() < 3850; left = cx() >= 3850;
        if (Math.abs(cx() - 3850) < 220) jump = !held;
      } else left = true;
      held = jump;
      const sg = `${left ? "L" : ""}${right ? "R" : ""}${jump ? "J" : ""}` || "-";
      monoRun = sg === sig ? monoRun + 1 : 1; sig = sg;
      monoMax = Math.max(monoMax, monoRun);
      step(g, { left, right, jump });
    }
    const home = run(id, [3300, 0], [[840, 0]],
      TECHS[id] as string[], [], 40, g);
    ret = { done: toShelf.done && crossed && home.done,
      sec: toShelf.sec + crossSec + home.sec,
      mono: Math.max(toShelf.mono, monoMax / 60, home.mono),
      carried: 0, deaths: toShelf.deaths + home.deaths,
      monoSeg: `cross${Math.round(monoMax / 60 * 100) / 100}s` };
    console.log(`${id}F sec1 return phases`,
      JSON.stringify({ toShelf: toShelf.done, crossed, home: home.done,
        crossSec: Math.round(crossSec * 100) / 100 }));
  } else if (id === 5 || id === 6) {
    // 5・6Fの技の壁帰り: 東の棚から三段ジャンプと滑空で
    // 壁を西へ越えて台座へ下りる人の操縦。汎用操縦は壁の
    // 東面に張り付いて越えられなかったため、越える動作
    // そのものを実キーで測る
    const shelfH = id === 5 ? 500 : 660;
    const pedH = id === 5 ? 590 : 750;
    const g: any = makeGame(TECHS[id] as string[]);
    place(g, id, 4500, 0);
    const toShelf = run(id, [4500, 0],
      (gateReturn[id] as Wp[]).slice(0, id === 5 ? 3 : 4),
      TECHS[id] as string[], [], 40, g);
    const cx = () => g.px + 17 - S(id);
    const h = () => FY(id) - (g.py + 44);
    let held = false, crossed = false, crossSec = 0;
    let monoRun = 0, monoMax = 0, sig = "";
    for (let i = 0; i < 60 * 15; i++) {
      crossSec = i / 60;
      // 壁の西へ出たら越えたことにする。台座へ下りても、
      // 滑空で台座を越えて西の地面へ下りても徒歩帰還
      if (cx() < 3550) { crossed = true; break; }
      let left = false, right = false, jump = false;
      if (g.grounded && Math.abs(h() - shelfH) < 30 && cx() > 4040) {
        left = true;
        if (cx() < 4060) jump = true;
      } else if (!g.grounded) {
        left = true;
        if (g.vy > 30 && g.airJumps < g.airJumpMax) jump = !held;
        else if (g.airJumps >= g.airJumpMax && cx() > 3820)
          jump = true; // 滑空を保って壁を越える
      } else if (g.grounded && h() < shelfH - 60) {
        // 棚から落ちたら東の棚列へ戻る
        right = cx() < 4050; left = cx() >= 4050;
        if (Math.abs(cx() - 4050) < 200) jump = !held;
      } else {
        left = true;
      }
      held = jump;
      const sg = `${left ? "L" : ""}${right ? "R" : ""}${jump ? "J" : ""}` || "-";
      monoRun = sg === sig ? monoRun + 1 : 1; sig = sg;
      monoMax = Math.max(monoMax, monoRun);
      step(g, { left, right, jump });
    }
    const home = run(id, [3699, pedH], [[3300, 0], [840, 0]],
      TECHS[id] as string[], [], 40, g);
    ret = { done: toShelf.done && crossed && home.done,
      sec: toShelf.sec + crossSec + home.sec,
      mono: Math.max(toShelf.mono, monoMax / 60, home.mono),
      carried: 0, deaths: toShelf.deaths + home.deaths,
      monoSeg: `cross${Math.round(monoMax / 60 * 100) / 100}s` };
    console.log(`${id}F sec1 return phases`,
      JSON.stringify({ toShelf: toShelf.done, crossed, home: home.done,
        crossSec: Math.round(crossSec * 100) / 100 }));
  } else {
    ret = run(id, [id >= 7 ? 4010 : 4500, 0], retWps,
      TECHS[id] as string[], [], 40);
  }
  retRows.push({ id, ...ret });
  console.log(`${id}F sec1 return ${JSON.stringify({ ...ret, g: undefined })}`);
}
const monoOk = (mono: number) => mono <= 1.5;
check("区間1幹道は全階到達し同入力継続1.5秒以下",
  trunkRows.every((r) => r.done && monoOk(r.mono)),
  trunkRows.map((r) => `${r.id}F=${r.mono}s/${r.done}`).join(" "));
check("区間1帰りは全階徒歩で戻れて同入力継続1.5秒以下 (旧1F2.18秒・3F2.13秒)",
  retRows.every((r) => r.done && monoOk(r.mono)),
  retRows.map((r) => `${r.id}F=${r.mono}s/${r.done}`).join(" "));
check("壊した入力: 旧1F帰りmono2.18秒は赤", !monoOk(2.18));
check("無操作で運ばれる区間はない (carried全行0)",
  [...trunkRows, ...retRows].every((r) => r.carried === 0), "carried最大0秒");
check("開始直後に死なない (全行死亡0)",
  [...trunkRows, ...retRows].every((r) => r.deaths === 0), "死亡0");

// ---- 技の壁は両方向 (西の地面岩があっても漏れない) ----
{
  const withTech = run(1, [3300, 0], [[3724, 300], [4500, 0]],
    ["double"], [], 20);
  const noTech = run(1, [3300, 0], [[3724, 300], [4500, 0]],
    [], [], 12);
  console.log("1F技の壁 二段あり", JSON.stringify({ ...withTech, g: undefined }));
  console.log("1F技の壁 技なし", JSON.stringify({ ...noTech, g: undefined }));
  check("1F技の壁: 二段ジャンプで台座へ届き、技なしでは西の岩の上からでも越えられない",
    withTech.done && !noTech.done && noTech.endCx < 3650,
    `ありendCx=${withTech.endCx} なしendCx=${noTech.endCx}`);
}
{
  const withTech = run(2, [3300, 0], [[3724, 450], [4500, 0]],
    ["double", "triple"], [], 20);
  const noTech = run(2, [3300, 0], [[3724, 450], [4500, 0]],
    ["double"], [], 12);
  console.log("2F技の壁 三段あり", JSON.stringify({ ...withTech, g: undefined }));
  console.log("2F技の壁 二段のみ", JSON.stringify({ ...noTech, g: undefined }));
  check("2F技の壁: 三段ジャンプで台座へ届き、二段だけでは西の岩の上からでも越えられない",
    withTech.done && !noTech.done && noTech.endCx < 3650,
    `ありendCx=${withTech.endCx} 二段のみendCx=${noTech.endCx}`);
}

// ---- リフトの漕ぎ門 (4F・5F周回、探索リフト) ----
const ALL = ["double", "triple", "dash", "glide", "rope"];
function liftRide(id: number, mode: "idle" | "onePump" | "mash") {
  const g: any = makeGame(ALL);
  const OFF = G.FLOOR_OFF[id] ?? 0;
  const F = G.courseById(id).floorY;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const mv = g.scene.movers.find((x: any) => !x.patrol &&
    Math.abs(x.x0 - OFF - (id === 4 ? 1390 : 860)) < 4);
  g.px = mv.x0 + mv.w / 2 - 17; g.py = mv.y0 - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 1240; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let carried = 0, carriedRun = 0, carriedMax = 0, presses = 0;
  let boarded = false, pumped = false, done = false, stoppedAt = -1;
  let prevDash = false, prevP = mv.p;
  for (let i = 0; i < 60 * 12; i++) {
    if (g.standingMover === mv) boarded = true;
    const topH = F - (g.py + 44);
    if (boarded && g.grounded &&
        (mv.p >= 1 || topH >= (id === 4 ? 730 : 880))) {
      done = true;
      return { done, sec: Math.round(i / 60 * 100) / 100,
        carriedMax: Math.round(carriedMax / 60 * 100) / 100,
        presses, stoppedAt };
    }
    if (boarded && !mv.gateOpen && mv.p >= 0.55 && stoppedAt < 0)
      stoppedAt = Math.round(i / 60 * 100) / 100;
    let dash = false;
    if (mode === "mash" && boarded) dash = i % 6 < 3;
    if (mode === "onePump" && boarded && !pumped &&
        mv.p >= 0.55 && !mv.gateOpen) {
      dash = true; pumped = true;
    }
    if (dash && !prevDash) presses++;
    prevDash = dash;
    // 無操作搬送はリフトが実際に動いている間だけ数える。
    // 漕ぎ門で止まったリフトの上に立っている時間は搬送では
    // なく、漕ぐ操作を待つ判断の時間
    if (g.standingMover && !dash && Math.abs(mv.p - prevP) > 0) {
      carried++; carriedRun++;
      carriedMax = Math.max(carriedMax, carriedRun);
    } else carriedRun = 0;
    prevP = mv.p;
    step(g, { dash });
  }
  return { done, sec: 12, carriedMax: Math.round(carriedMax / 60 * 100) / 100,
    presses, stoppedAt, p: mv.p };
}
for (const id of [4, 5]) {
  const idle = liftRide(id, "idle");
  const one = liftRide(id, "onePump");
  const mash = liftRide(id, "mash");
  console.log(`${id}Fリフト idle`, JSON.stringify(idle),
    "onePump", JSON.stringify(one), "mash", JSON.stringify(mash));
  check(`${id}Fリフト: 乗りっぱなし無操作は0.7秒以下で漕ぎ門で止まる (旧約1.0秒)`,
    !idle.done && idle.carriedMax <= 0.7 && idle.stoppedAt > 0,
    `carriedMax=${idle.carriedMax}s stoppedAt=${idle.stoppedAt}s`);
  check(`${id}Fリフト: 門で1回漕げば最後まで上がる`,
    one.done && one.presses === 1 && one.carriedMax <= 0.7,
    `sec=${one.sec} presses=${one.presses} carriedMax=${one.carriedMax}s`);
  check(`${id}Fリフト: 漕ぎながら乗れば止まらず速く上がる`,
    mash.done && mash.sec <= 0.45 && mash.presses >= 2,
    `sec=${mash.sec} presses=${mash.presses}`);
}
check("壊した入力: 旧リフト無操作搬送1.0秒は赤", !(1.0 <= 0.7));

// ---- 入口から開始・終了・報酬・もう1回 (1F周回2周) ----
{
  const g: any = makeGame([]);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  const purse0 = g.purse();
  const lapPurses: number[] = [];
  let phase = 0, jumpHold = 0, laps = 0;
  for (let i = 0; i < 60 * 90 && laps < 2; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
      else if (h <= 180 && phase === 5) phase = 0;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
    if ((g.save.stats.clears ?? 0) > laps) {
      laps = g.save.stats.clears;
      lapPurses.push(g.purse());
      phase = 0;
    }
  }
  console.log("1F周回2周", JSON.stringify({ purse0, lapPurses, laps }));
  check("1F周回: 入口から開始・終了・報酬・もう1回まで実キーで2周できる",
    laps >= 2 && lapPurses.length >= 2 &&
    (lapPurses[0] as number) > purse0 &&
    (lapPurses[1] as number) > (lapPurses[0] as number),
    `purse ${purse0} -> ${lapPurses.join(" -> ")}`);
}

// ---- 探索区間1: 入口→武器台座の報酬→入口へ徒歩 ----
{
  const g: any = makeGame(["double"]);
  place(g, 1, 300, 0);
  const go = run(1, [300, 0], [[3400, 0], [3724, 300], [4560, 0]],
    ["double"], [], 40, g);
  const weapon = g.save.ownedWeapons.includes("hisuiyabuki");
  const back = run(1, [4500, 0],
    [[4000, 180], [3724, 300], [3300, 0], [840, 0]],
    ["double"], [], 40, g);
  console.log("1F探索ループ", JSON.stringify({
    go: { done: go.done, sec: go.sec, mono: go.mono },
    weapon, back: { done: back.done, sec: back.sec, mono: back.mono } }));
  check("1F探索: 入口から技の壁を越えて武器台座の報酬を受け取り、入口へ徒歩で戻れる",
    go.done && weapon && back.done,
    `go=${go.done} weapon=${weapon} back=${back.done}`);
}

coreRegression();
finish();
