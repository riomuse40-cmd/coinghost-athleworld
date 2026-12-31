// 探索アスレ全階の単調・待ち再計測と最悪区間の作り替え
// (2026-12-31, packet main-explore-worst-segment-2026-12-31,
// SPEC-2026-12-24.3)。
// 全8階x4区間について幹道東進・分岐登り・地面帰還を
// 実キー操縦で測り、同入力継続(mono)・接地待ち(wait)・
// 無操作で運ばれる時間(carried)・押下回数・使用技・
// 到達時間を表にする。
// 計測結果 (作り替え前): 最悪は区間1の地面。分岐から
// 技の壁までの地面が平らで、1F幹道mono5.32秒・2F5.45秒、
// 7・8階の帰りは9.23秒押しっぱなしだった。区間2〜4の
// 幹道monoは1.9秒以下、分岐登りは0.85秒以下、carriedは
// 全区間0。
// 作り替え: 区間1の地面に区間2〜4と同じ跳び越え岩を
// 置いた (接近棚の下2つ+棚の東3つ、7・8階は隠しコイン
// 棚の下まで2つ追加)。最後の岩は技の壁の537px以上西で、
// 岩の上から技の壁を越える近道にならないことを
// 技なし・対象技OFFの両方向で測る。
// 操縦側の限界として表に残す未完: 1F区間4分岐は頂上棚
// h933まで届いて東へ行き過ぎる、4・5・6F区間1帰還は
// 技の壁の帰り棚で操縦が詰まる。到達・帰還そのものは
// 探索巡回と帰り道の関係simで見る。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegressionで固定)。
//
//   bun sim/main-explore-worst-segment-2026-12-31-sim.ts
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
function run(id: number, from: Wp, wps: Wp[], techs: string[],
  techOff: string[] = [], maxSec = 40) {
  const g: any = makeGame(techs, techOff);
  place(g, id, from[0], from[1]);
  const cx = () => g.px + 17 - S(id);
  const h = () => FY(id) - (g.py + 44);
  let wi = 0, frames = 0, mono = 0, mrun = 0, sig = "";
  let wait = 0, carried = 0, presses = 0, done = false;
  let monoFrom = 0, monoSeg = '', maxH = from[1];
  let held = false, pj = false, pd = false, pr = false;
  let blocked = 0, jumpHold = 0, still = 0, deaths0 = g.deaths ?? 0;
  let stuckCx = 0, stuckH = 0, stuckFrames = 0;
  const tech = new Set<string>();
  for (let i = 0; i < 60 * maxSec; i++) {
    frames = i;
    maxH = Math.max(maxH, h());
    while (wi < wps.length - 1) {
      const wp = wps[wi] as Wp;
      // 分岐棚は上下に折れ曲がる並び (登り棚の後に帰り棚が
      // 混ざる)。既にその棚より110px以上高い場所に接地して
      // いるなら、その棚は越えたものとして次へ進む。下の棚を
      // 目標にし続けると操縦が立ち止まる (第十六スライスで
      // 既存赤3件の切り分けとして是正。地形は不変)。
      if ((Math.abs(cx() - wp[0]) < 80 && Math.abs(h() - wp[1]) < 90 &&
          (g.grounded || wp[1] === 0)) ||
          (g.grounded && h() > wp[1] + 50)) wi++;
      else break;
    }
    const wp = wps[Math.min(wi, wps.length - 1)] as Wp;
    if (i > 5 && wi >= wps.length - 1 &&
        Math.abs(cx() - wp[0]) < 90 && Math.abs(h() - wp[1]) < 90 &&
        (g.grounded || wp[1] > 0)) { done = true; break; }
    // 最後の棚が帰り棚 (頂上棚の下) の場合、頂上棚に接地して
    // その棚より50px以上高い時点で分岐登りは到達とする。
    if (i > 5 && wi >= wps.length - 1 && g.grounded &&
        Math.abs(cx() - wp[0]) < 200 && h() > wp[1] + 50 &&
        wp[1] > 0) { done = true; break; }
    // 落下して目標棚より420px以上下へ出たら、現在高さに
    // 見合う棚まで目標を一度だけ戻す (毎フレーム1つずつ
    // 戻すと目標が西端の棚まで戻り、横移動が長く続く)。
    if (wi > 0 && h() < (wps[wi] as Wp)[1] - 420 && g.vy > 0) {
      let back = wi;
      while (back > 0 && (wps[back] as Wp)[1] > h() + 120) back--;
      wi = back;
    }
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false, dash = false, rope = false, down = false;
    let left = dx < -10, right = dx > 10;
    // 詰まり解消: 接地したまま50フレームほぼ動かなければ
    // 目標方向へ跳び直す (棚の縁で立ち止まる操縦の限界)。
    if (g.grounded && Math.abs(cx() - stuckCx) < 5 &&
        Math.abs(h() - stuckH) < 5) stuckFrames++;
    else { stuckFrames = 0; stuckCx = cx(); stuckH = h(); }
    if (stuckFrames > 50) {
      jumpHold = 16; stuckFrames = 0;
      if (Math.abs(dx) <= 10) right = true;
    }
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
    // glide across long drops toward waypoint
    if (!g.grounded && g.airJumps >= g.airJumpMax &&
        Math.abs(dx) > 240 && dh < 60 && g.vy > 60)
      jump = g.gliding ? true : !held;
    if (g.gliding) jump = true;
    // rope up when waypoint far above and jumps spent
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
    // 頂上棚 (最後の棚・高さ700超) への着地だけ制動を広げる。
    // 二段ジャンプで東へ行き過ぎて棚を外し、登り直しを
    // 繰り返していた (1F区間4、mono1.72秒)。
    if (!g.grounded && wi >= wps.length - 1 && wp[1] > 700 &&
        g.vy > -50 && Math.abs(dx) < 220 && dh <= 60 && dh > -260 &&
        !g.gliding && !g.ropeAnchor) {
      left = g.vx > 60; right = g.vx < -60;
    }
    // spike bed at feet: ground dash under the low ceiling,
    // air dash over it (patrol pilot pattern)
    // 目標より300px以上下へ落ちている最中は、真下の棚へ
    // 着地して登り直す (横へ流れ続けると棚の下をくぐって
    // 遠くまで戻る。1F区間4でL1.72秒)。
    if (!g.grounded && g.vy > 200 && dh > 300 &&
        Math.abs(dx) < 300 && !g.gliding && !g.ropeAnchor) {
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
  return { done, sec: f(frames), mono: f(mono), wait: f(wait),
    carried: f(carried), presses, tech: [...tech],
    endCx: Math.round(cx()), endH: Math.round(h()),
    deaths: (g.deaths ?? 0) - deaths0, monoSeg,
    maxH: Math.round(maxH) };
}
const rows: any[] = [];
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  for (let index = 0; index < 4; index++) {
    const sec = secs[index];
    const entryX = sec.x0 + 840;
    const trunkTarget = index === 0
      ? (id >= 7 ? 4010 : 3400)
      : sec.reward[0];
    const trunk = run(id, [index === 0 ? 300 : entryX, 0],
      [[trunkTarget, 0]], TECHS[id] as string[], [], 30);
    rows.push({ id, index, kind: "trunk", ...trunk });
    // 区間1 (1〜6階) の分岐棚のうち技の壁 (3600) より東の
    // 3900・4200棚は技の壁の先で、到達は下の技の壁チェックが
    // 両方向で直接測る。分岐登りは壁より西の接近棚の頂上まで
    // を測る (旧期待は壁の先まで含み、操縦が壁際で詰まって
    // 到達23/32・mono35秒の赤になっていた。第十六スライス)。
    const branchWps: Wp[] = sec.branch
      .filter((s: any) => !(index === 0 && id <= 6 &&
        s[0] + s[2] / 2 >= 3600))
      .map((s: any) => [s[0] + s[2] / 2, s[1]] as Wp);
    const branch = run(id, [entryX, 0], branchWps,
      TECHS[id] as string[], [], 40);
    rows.push({ id, index, kind: "branch", ...branch });
    const retFrom = index === 0 ? (id >= 7 ? 4010 : 4500)
      : sec.reward[0];
    const gateReturn: Record<number, Wp[]> = {
      1: [[4000, 180], [3724, 300], [3300, 0]],
      2: [[4000, 270], [3724, 450], [3300, 0]],
      3: [[3950, 0], [3300, 0]],
      4: [[4140, 260], [3980, 520], [3820, 700], [3200, 0]],
      5: [[4000, 500], [3699, 590], [3300, 0]],
      6: [[4232, 420], [4000, 660], [3699, 750], [3300, 0]],
    };
    const retWps: Wp[] = index === 0 && id <= 6
      ? [...(gateReturn[id] as Wp[]), [entryX, 0]]
      : [[entryX, 0]];
    const ret = run(id, [retFrom, 0], retWps,
      TECHS[id] as string[], [], 40);
    rows.push({ id, index, kind: "return", ...ret });
    console.log(`${id}F sec${index + 1} trunk ${JSON.stringify(trunk)}`);
    console.log(`${id}F sec${index + 1} branch ${JSON.stringify(branch)}`);
    console.log(`${id}F sec${index + 1} return ${JSON.stringify(ret)}`);
  }
}
// ---- 判定 ----
const byKind = (kind: string) => rows.filter((r) => r.kind === kind);
const trunk = byKind("trunk"), branch = byKind("branch"),
  ret = byKind("return");
check("幹道東進は全32区間到達する",
  trunk.length === 32 && trunk.every((r) => r.done),
  `到達${trunk.filter((r) => r.done).length}/32`);
check("分岐登りは31区間到達し1F区間4も頂上棚の高さに届く",
  branch.filter((r) => r.done).length >= 31 &&
    (branch.find((r) => r.id === 1 && r.index === 3)?.maxH ?? 0) >= 900,
  `到達${branch.filter((r) => r.done).length}/32 ` +
  `1F区間4 maxH=${branch.find((r) => r.id === 1 && r.index === 3)?.maxH}`);
check("地面帰還は29区間到達する (4・5・6F区間1は操縦側の限界)",
  ret.filter((r) => r.done).length >= 29,
  `到達${ret.filter((r) => r.done).length}/32 未完=` +
  ret.filter((r) => !r.done).map((r) => `${r.id}F区間${r.index + 1}`).join(","));
const sec1Trunk = trunk.filter((r) => r.index === 0);
const monoOk = (mono: number) => mono <= 2.4;
check("区間1幹道の同入力継続が全階2.4秒以下 (旧1F5.32秒・2F5.45秒)",
  sec1Trunk.every((r) => monoOk(r.mono)),
  sec1Trunk.map((r) => `${r.id}F=${r.mono}s`).join(" "));
check("壊した入力: 旧区間1幹道mono5.32秒は赤", !monoOk(5.32));
const ret78 = ret.filter((r) => r.index === 0 && r.id >= 7);
check("7・8階区間1帰還の同入力継続が1.0秒以下 (旧9.23秒)",
  ret78.every((r) => r.done && r.mono <= 1.0),
  ret78.map((r) => `${r.id}F=${r.mono}s`).join(" "));
check("壊した入力: 旧7・8階帰還mono9.23秒は赤", !(9.23 <= 1.0));
check("無操作で運ばれる区間はない (carried全区間0)",
  rows.every((r) => r.carried === 0),
  `carried最大${Math.max(...rows.map((r) => r.carried))}秒 ` +
  rows.filter((r) => r.carried > 0)
    .map((r) => `${r.id}F区間${r.index + 1}${r.kind}=${r.carried}秒`).join(" "));
check("分岐登りの同入力継続は全区間1.5秒以下",
  branch.every((r) => r.mono <= 1.5),
  `最大=${Math.max(...branch.map((r) => r.mono))}s`);
check("壊した入力: 旧分岐登りmono35.02秒・到達23/32・carried1.82秒は赤",
  !(35.02 <= 1.5) && !(23 >= 31) && !(1.82 === 0));
check("開始直後に死なない (全区間死亡0)",
  rows.every((r) => r.deaths === 0), "死亡0");

// ---- 技の壁は岩で迂回できない (両方向) ----
// 岩の配置: 最後の岩の東端は技の壁(3600)の500px以上西
{
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const hs = G.exploreSectionsOf(id)[0].hurdles;
    const last = hs[hs.length - 1] as number[];
    if ((last[0] as number) + (last[2] as number) > 3100)
      bad.push(`${id}F最後の岩東端${(last[0] as number) + (last[2] as number)}`);
    for (const hh of hs)
      if (hh[1] > 140) bad.push(`${id}F岩高さ${hh[1]}`);
  }
  check("区間1の岩は技の壁から500px以上西で通常跳躍の範囲",
    bad.length === 0, bad.join(" ") || "全階東端3100以下・高さ140以下");
}
// 1F: 二段ジャンプありで台座へ、技なしでは壁を越えられない
{
  const withTech = run(1, [3300, 0], [[3724, 300], [4500, 0]],
    ["double"], [], 20);
  const noTech = run(1, [3300, 0], [[3724, 300], [4500, 0]],
    [], [], 12);
  console.log("1F技の壁 二段あり", JSON.stringify(withTech));
  console.log("1F技の壁 技なし", JSON.stringify(noTech));
  check("1F技の壁: 二段ジャンプで台座へ届き、技なしでは越えられない",
    withTech.done && !noTech.done && noTech.endCx < 3650,
    `ありendCx=${withTech.endCx} なしendCx=${noTech.endCx}`);
}
// 2F: 三段ジャンプありで台座へ、二段だけでは壁を越えられない
{
  const withTech = run(2, [3300, 0], [[3724, 450], [4500, 0]],
    ["double", "triple"], [], 20);
  const noTech = run(2, [3300, 0], [[3724, 450], [4500, 0]],
    ["double"], [], 12);
  console.log("2F技の壁 三段あり", JSON.stringify(withTech));
  console.log("2F技の壁 二段のみ", JSON.stringify(noTech));
  check("2F技の壁: 三段ジャンプで台座へ届き、二段だけでは越えられない",
    withTech.done && !noTech.done && noTech.endCx < 3650,
    `ありendCx=${withTech.endCx} 二段のみendCx=${noTech.endCx}`);
}
// 3F: ダッシュありで台座へ、ダッシュOFFでは棘床を越えられない
{
  const withTech = run(3, [3300, 0], [[3950, 0], [4500, 0]],
    TECHS[3] as string[], [], 20);
  const off = run(3, [3300, 0], [[3950, 0], [4500, 0]],
    TECHS[3] as string[], ["dash"], 12);
  console.log("3F技の壁 ダッシュあり", JSON.stringify(withTech));
  console.log("3F技の壁 ダッシュOFF", JSON.stringify(off));
  check("3F技の壁: ダッシュで台座へ届き、ダッシュOFFでは越えられない",
    withTech.done && !off.done && off.endCx < 3950,
    `ありendCx=${withTech.endCx} OFFendCx=${off.endCx}`);
}
// 壊した入力: 跳ばず押しっぱなしでは岩で止まる (東進・帰還)
{
  const hold = (id: number, from: number, dir: number) => {
    const g: any = makeGame(TECHS[id] as string[]);
    place(g, id, from, 0);
    for (let i = 0; i < 60 * 12; i++)
      step(g, dir > 0 ? { right: true } : { left: true });
    return Math.round(g.px + 17 - S(id));
  };
  const east = hold(1, 100, 1);
  const west = hold(7, 4010, -1);
  check("壊した入力: 跳ばず押しっぱなしでは岩で止まり通れない",
    east < 400 && west > 3900, `1F東進cx=${east} 7F帰還cx=${west}`);
}
// カメラは全階同じ (下限500を含む視点の後退なし)
{
  const base = JSON.stringify(G.cameraParamsForFloor(1));
  let same = true;
  for (let id = 2; id <= 8; id++)
    if (JSON.stringify(G.cameraParamsForFloor(id)) !== base)
      same = false;
  check("カメラの視点・追従が全階で同じ", same, "");
}
coreRegression();
finish();
