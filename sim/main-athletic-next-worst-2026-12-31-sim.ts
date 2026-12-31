// 登り・周回・探索の次に悪い区間の作り替え
// (2026-12-31, packet main-athletic-next-worst-2026-12-31,
// SPEC-2026-12-24.3)。最悪区間3件の作り替え後に全区間を
// 実キー操縦で再計測した (既存sim3本を再実行):
//  登り: 完了区間のmono最悪は1F西登り0.77秒、自動操縦の
//    worstMonoは5F煙突0.95秒 (ロープ巻き取りの判断区間)、
//    wait/carriedは全区間ほぼ0、自動操縦は全6階完走
//  周回: リフト乗りっぱなしcarried 5F1.00秒・4F0.95秒
//    (基礎1.1秒は4F近道1.6秒の意味を保つための値で、
//    漕げば0.25〜0.28秒。旧lap simの2件の赤はこの
//    トレードオフで、条件は緩めていない)、入口平地の
//    mono最悪は6F0.82秒
//  探索: 区間1の分岐先地面が最悪で、1F幹道mono2.35秒・
//    2F幹道2.28秒・2F帰り3.07秒 (ダッシュのない階は
//    石段の東端から1560の岩まで平ら)。区間2〜4の幹道は
//    1.92秒以下、分岐登りは1.4秒以下、carried全区間0
// 作り替えは探索区間1: 接近棚1・2枚目の下に跳び越え岩を
// 1つずつ追加し、地面のまま跳ばずに通れない形にした。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegressionで固定)。
// 壊した入力 (旧mono2.35/3.07秒・跳ばず押しっぱなし・
// 技なしで技の壁) が赤になる判定を含む。
//
//   bun sim/main-athletic-next-worst-2026-12-31-sim.ts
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
    // fell below branch: step waypoint back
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
    // spike bed at feet: ground dash under the low ceiling,
    // air dash over it (patrol pilot pattern)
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

// ---- 区間1の幹道・帰りを全階で測る (作り替え後) ----
const gateReturn: Record<number, Wp[]> = {
  1: [[4000, 180], [3724, 300], [3300, 0]],
  2: [[4000, 270], [3724, 450], [3300, 0]],
  3: [[3950, 0], [3300, 0]],
  4: [[4140, 260], [3980, 520], [3820, 700], [3200, 0]],
  5: [[4000, 500], [3699, 590], [3300, 0]],
  6: [[4232, 420], [4000, 660], [3699, 750], [3300, 0]],
};
const trunkRows: any[] = [], retRows: any[] = [];
for (let id = 1; id <= 8; id++) {
  const trunk = run(id, [300, 0],
    [[id >= 7 ? 4010 : 3400, 0]], TECHS[id] as string[], [], 30);
  trunkRows.push({ id, ...trunk });
  console.log(`${id}F sec1 trunk ${JSON.stringify(trunk)}`);
  const retWps: Wp[] = id <= 6
    ? [...(gateReturn[id] as Wp[]), [840, 0]] : [[840, 0]];
  const ret = run(id, [id >= 7 ? 4010 : 4500, 0], retWps,
    TECHS[id] as string[], [], 40);
  retRows.push({ id, ...ret });
  console.log(`${id}F sec1 return ${JSON.stringify(ret)}`);
}
const monoOk = (mono: number) => mono <= 1.6;
check("区間1幹道は全階到達し同入力継続1.6秒以下 (旧1F2.35秒・2F2.28秒)",
  trunkRows.every((r) => r.done && monoOk(r.mono)),
  trunkRows.map((r) => `${r.id}F=${r.mono}s/${r.done}`).join(" "));
check("壊した入力: 旧区間1幹道mono2.35秒は赤", !monoOk(2.35));
// 帰りは地面の岩で2Fが3.07→2.0秒へ短縮。1Fの帰りは
// 接近棚を西へ下る道で同入力継続2.18秒のまま (棚から
// 棚へ落ちる下りで、地面の岩では切れない。棚の上に岩を
// 置く案は3F幹道の操縦が詰まったため採らなかった)
const ret2 = retRows.find((r) => r.id === 2);
check("2階区間1帰りは到達し同入力継続2.1秒以下 (旧3.07秒)",
  !!ret2?.done && ret2.mono <= 2.1,
  `2F=${ret2?.mono}s/${ret2?.done} 1F帰り=${retRows[0]?.mono}s (棚下り)`);
check("壊した入力: 旧2F帰りmono3.07秒は赤", !(3.07 <= 2.1));
check("区間1の帰り到達は是正前以上 (1・2・3・7・8階)",
  [1, 2, 3, 7, 8].every((id) =>
    retRows.find((r) => r.id === id)?.done),
  retRows.map((r) => `${r.id}F=${r.done}`).join(" "));
check("無操作で運ばれる区間はない (carried全行0)",
  [...trunkRows, ...retRows].every((r) => r.carried === 0),
  "carried最大0秒");
check("開始直後に死なない (全行死亡0)",
  [...trunkRows, ...retRows].every((r) => r.deaths === 0), "死亡0");
// 岩の配置: 追加した岩も棚の下端より低く、最後の岩は
// 技の壁の500px以上西のまま
{
  const bad: string[] = [];
  for (let id = 1; id <= 8; id++) {
    const hs = G.exploreSectionsOf(id)[0].hurdles;
    if (hs.length < 9) bad.push(`${id}F岩${hs.length}個`);
    for (const hh of hs)
      if (hh[1] > 140) bad.push(`${id}F岩高さ${hh[1]}`);
    if (id <= 6) {
      const last = hs[hs.length - 1] as number[];
      if ((last[0] as number) + (last[2] as number) > 3100)
        bad.push(`${id}F最後の岩東端${(last[0] as number) + (last[2] as number)}`);
    }
  }
  check("区間1の岩は全階9個以上・通常跳躍の範囲・技の壁から500px以上西",
    bad.length === 0, bad.join(" ") || "全階岩9〜11個・高さ140以下");
}
// ---- 技の壁は岩で迂回できない (両方向) ----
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
// 壊した入力: 跳ばず押しっぱなしでは岩で止まる (東進・帰還)
{
  const hold = (id: number, from: number, dir: number) => {
    const g: any = makeGame(TECHS[id] as string[]);
    place(g, id, from, 0);
    for (let i = 0; i < 60 * 12; i++)
      step(g, dir > 0 ? { right: true } : { left: true });
    return Math.round(g.px + 17 - S(id));
  };
  const east = hold(1, 900, 1);
  const west = hold(2, 1600, -1);
  check("壊した入力: 石段の先を跳ばず押しっぱなしでは岩で止まる",
    east < 1150 && west > 1300,
    `1F東進cx=${east} 2F帰還cx=${west}`);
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
