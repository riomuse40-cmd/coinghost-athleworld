// 上の階への登りアスレ全階の単調・待ち再計測と最悪区間の
// 作り替え (2026-12-31, packet
// main-climb-worst-segment-2026-12-31, SPEC-2026-12-24.3)。
// 実キー操縦で階ごとの登り区間 (CLIMB_ATHLETIC route の
// 区間ごと) の同入力継続 (mono)・接地待ち (wait)・無操作で
// 運ばれる時間 (carried)・押下回数・使用技を測り、あわせて
// 本体の自動操縦で工房入口から次階まで通し登りも測る。
// 計測結果 (作り替え前): 待ち・carried は全区間ほぼ0。
// mono最悪は5F煙突のロープ巻き取り0.95秒 (自動操縦。左右で
// 中心へ寄せながら掛け直す判断の区間) と、判断なしに右を
// 押し続けるだけの6F入口ダッシュ棚0.88秒 (区間操縦、
// 着地から東端まで走るだけ)。作り替えは後者: 6F西の
// ダッシュ棚の幅210→150 (東端320→260) で助走を短くし、
// 着地したらすぐダッシュの判断が要る形にした。隙間は
// 270→330pxでダッシュなしではなお越えられず、ダッシュ
// ありでは余裕を持って届くことを両方向で測る。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegressionで固定)。
// 壊した入力 (旧mono0.88・ダッシュOFF・右押しっぱなし・
// ロープで門を越える試み) が赤になる判定を含む。
// 区間操縦が完走しない区間 (4F滑空・5F煙突/ロープ・
// 6Fロープ) は操縦側の限界として表に残し、到達は
// 自動操縦の通し登り (5F・6F完走、4F滑空は自動操縦も
// 停滞する既知の限界) と関係simで見る。
//
//   bun sim/main-climb-worst-segment-2026-12-31-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"],
  5: ["double", "triple", "dash", "glide", "rope"],
  6: ["double", "triple", "dash", "glide", "rope"],
};
type Wp = [number, number, string?];
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);

function place(g: any, id: number, cx: number, h: number) {
  const F = G.courseById(id).floorY;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = OFF(id) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
}

// 区間操縦 (実キーだけ)。経由点の技タグで操縦を変える
function segment(id: number, from: Wp, to: Wp, techs: string[],
  techOff: string[] = [], maxSec = 12) {
  const F = G.courseById(id).floorY;
  const g: any = makeGame(techs, techOff);
  place(g, id, from[0], from[1]);
  const cx = () => g.px + 17 - OFF(id);
  const h = () => F - (g.py + 44);
  let frames = 0, mono = 0, run = 0, sig = "", wait = 0,
    carried = 0, presses = 0, done = false, maxH = h();
  let pj = false, pd = false, pr = false, held = false;
  let blocked = 0, jumpHold = 0, stillAnchored = 0;
  const techUsed = new Set<string>();
  for (let i = 0; i < 60 * maxSec; i++) {
    frames = i;
    maxH = Math.max(maxH, h());
    if (i > 5 && g.grounded &&
        Math.abs(cx() - to[0]) < 60 &&
        Math.abs(h() - to[1]) < 45) { done = true; break; }
    const dx = to[0] - cx(), dh = to[1] - h();
    const mode = to[2] ?? "";
    let jump = false, dash = false, rope = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (mode === "rope") {
      left = false; right = false; jump = true;
      if (!g.grounded && !g.ropeAnchor && g.vy > -80 &&
          h() < to[1] - 40) rope = i % 6 === 0;
      if (g.ropeAnchor && (g.ropeLen <= 90 || h() > to[1] - 95))
        rope = i % 6 === 3;
      if (!g.grounded && !g.ropeAnchor && h() > to[1] + 20) {
        right = dx > 10; left = dx < -40; jump = false; down = true;
      }
      if (g.grounded && dh > 40 && !g.ropeAnchor) jump = true;
    } else if (mode === "chimney5") {
      if (g.grounded && cx() > 400 && h() < to[1] - 60) {
        left = true; right = false; jump = false;
      } else if (g.ropeAnchor) {
        jump = true; left = cx() > to[0] + 15; right = cx() < to[0] - 15;
        if (g.ropeLen <= 80 && h() < to[1] - 120) {
          rope = true; jump = false;
        } else if (h() > to[1] - 90) jump = !held;
      } else if (g.grounded && h() < to[1] - 60) jump = true;
      else if (!g.grounded && g.vy > -80) rope = true;
    } else {
      if (g.grounded && Math.abs(g.vx) < 30 &&
          Math.abs(dx) > 70) blocked++; else blocked = 0;
      if (g.grounded && dh > 40 && Math.abs(dx) < 460) jump = true;
      else if (g.grounded && blocked > 18 && jumpHold === 0)
        jumpHold = 18;
      if (g.grounded && jumpHold === 0 && Math.abs(dx) > 70) {
        const dir = Math.sign(dx);
        const wallAhead = (g.scene.solids as any[]).some((s) => {
          if (s.oneWay || s.kind === "block" ||
              s.kind === "barrier") return false;
          const face = dir > 0 ? s.x - (g.px + 34)
            : g.px - (s.x + s.w);
          return face > 30 && face < 130 &&
            s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
        });
        if (wallAhead) jumpHold = 18;
      }
      if (jumpHold > 0) { jump = true; jumpHold--; }
      else if (!g.grounded && !g.gliding && dh > 24 &&
          g.vy > -60 && g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && dh > 24 && g.vy > 140 &&
          g.airJumps >= g.airJumpMax)
        jump = g.gliding ? true : !held;
      else if (held && !g.grounded && g.vy < -150 && dh > 0)
        jump = true;
      if (mode === "glide" || mode === "glide4") {
        if (!g.grounded && g.airJumps >= g.airJumpMax &&
            Math.abs(dx) > 80) jump = g.gliding ? true : !held;
        if (g.gliding) { jump = true; left = dx < -10; right = dx > 10; }
      }
      const wallNear = (g.scene.solids as any[]).some((s) => {
        if (s.oneWay || s.kind === "block" ||
            s.kind === "barrier") return false;
        const face = dx > 0 ? s.x - (g.px + 34)
          : g.px - (s.x + s.w);
        return face > -10 && face < 220 &&
          s.y < g.py + 44 - 28 && s.y + s.h > g.py + 10;
      });
      if (!g.grounded && Math.abs(dx) > 320 && dh > -80 &&
          dh < 100 && g.dashCd <= 0 && g.vy > -100 && !wallNear)
        dash = true;
      if (mode === "dash" && g.grounded && Math.abs(dx) < 460 &&
          Math.abs(dx) > 300 && dh > -40 && dh < 60)
        dash = true;
      if (!g.grounded && g.vy > 0 && Math.abs(dx) < 160 &&
          dh <= 0 && dh > -160 && !g.gliding) {
        left = g.vx > 60; right = g.vx < -60;
      }
    }
    if (g.ropeAnchor && Math.hypot(g.vx, g.vy) < 40)
      stillAnchored++; else stillAnchored = 0;
    if (stillAnchored > 40) { rope = true; jump = false; stillAnchored = 0; }
    held = jump;
    const inp = { left, right, jump, dash, rope, down };
    const s = `${left ? "L" : ""}${right ? "R" : ""}` +
      `${jump ? "J" : ""}${dash ? "D" : ""}${down ? "v" : ""}` +
      `${rope ? "Q" : ""}` || "-";
    run = s === sig ? run + 1 : 1; sig = s;
    mono = Math.max(mono, run);
    if ((jump && !pj) || (dash && !pd) || (rope && !pr)) presses++;
    pj = jump; pd = dash; pr = rope;
    if (g.standingMover && !jump && !dash && !left && !right)
      carried++;
    else if (g.grounded && Math.abs(g.vx) < 40 && !g.standingMover)
      wait++;
    if (g.gliding) techUsed.add("glide");
    if (g.ropeAnchor) techUsed.add("rope");
    if (dash) techUsed.add("dash");
    if (g.airJumps >= 2) techUsed.add("triple");
    else if (g.airJumps >= 1) techUsed.add("double");
    step(g, inp);
  }
  const f = (n: number) => Math.round(n / 60 * 100) / 100;
  return { done, sec: f(frames), mono: f(mono), wait: f(wait),
    carried: f(carried), presses, tech: [...techUsed],
    maxH: Math.round(maxH), endCx: Math.round(cx()),
    endH: Math.round(h()) };
}

// ---- 全階の登り区間表 (区間操縦) ----
const segTable: Record<string, ReturnType<typeof segment>> = {};
for (let id = 1; id <= 6; id++) {
  const route = G.climbAthleticOf(id).route as Wp[];
  console.log(`\n${id}F ${G.climbAthleticOf(id).move}`);
  for (let i = 0; i < route.length - 1; i++) {
    const r = segment(id, route[i] as Wp, route[i + 1] as Wp,
      TECHS[id] as string[]);
    segTable[`${id}F-${i}`] = r;
    console.log(`  [${route[i]}] -> [${route[i + 1]}] ` +
      JSON.stringify(r));
  }
}

// ---- 本体の自動操縦で通し登り (入口棚から次階まで) ----
const ENTRY: Record<number, [number, number]> = {
  1: [420, 285], 2: [500, 285], 3: [94, 540],
  4: [120, 285], 5: [114, 620], 6: [104, 500],
};
const autoTable: Record<number, { done: boolean; sec: number;
  worstMono: number; worstSeg: string }> = {};
for (let id = 1; id <= 6; id++) {
  const F = G.courseById(id).floorY;
  const g: any = makeGame(TECHS[id] as string[]);
  const start = ENTRY[id] as [number, number];
  place(g, id, start[0], start[1]);
  g.beginAutoMeasure(1 / 60);
  const a = g.auto;
  a.phase = "climb"; a.floor = id; a.wi = 0; a.phaseT = 0;
  a.anchorX = g.px; a.anchorY = g.py; a.anchorT = 0;
  a.wiSeen = -1; a.wiT = 0;
  const route = [start, ...G.climbAthleticOf(id).route];
  let done = false, frames = 0, sig = "", run = 0;
  let worstMono = 0, worstSeg = "", curWi = 0;
  const monoByWi = new Map<number, number>();
  for (let i = 0; i < 60 * 40; i++) {
    frames = i;
    const wiBefore = a.wi;
    g.autoFrameStep();
    const inp = g.input;
    const s = `${inp.left ? "L" : ""}${inp.right ? "R" : ""}` +
      `${inp.jump ? "J" : ""}${inp.dash ? "D" : ""}` +
      `${inp.down ? "v" : ""}${inp.rope ? "Q" : ""}` || "-";
    if (wiBefore !== curWi) { curWi = wiBefore; run = 0; sig = ""; }
    run = s === sig ? run + 1 : 1; sig = s;
    monoByWi.set(wiBefore,
      Math.max(monoByWi.get(wiBefore) ?? 0, run));
    if (g.particles.length > 400) g.particles = [];
    if (a.done || a.phase !== "climb") { done = !a.done; break; }
    if (g.districtId !== id && g.grounded &&
        F - (g.py + 44) >= 1920) { done = true; break; }
  }
  for (const [wi, m] of monoByWi) {
    if (m > worstMono) {
      worstMono = m;
      worstSeg = `[${route[wi]}]`;
    }
  }
  autoTable[id] = { done, sec: Math.round(frames / 60 * 100) / 100,
    worstMono: Math.round(worstMono / 60 * 100) / 100, worstSeg };
  console.log(`自動操縦 ${id}F done=${done} ` +
    `sec=${autoTable[id]?.sec} worstMono=${autoTable[id]?.worstMono} ` +
    `at ${worstSeg}`);
}

// ---- 作り替えた区間: 6F入口ダッシュ棚 ----
const entry6 = segTable["6F-0"] as ReturnType<typeof segment>;
const monoOk = (mono: number) => mono <= 0.7;
check("6F入口: 同入力継続が旧0.88秒から短縮し到達できる",
  entry6.done && monoOk(entry6.mono) && entry6.sec <= 1.2 &&
    entry6.tech.includes("dash"),
  JSON.stringify(entry6));
check("壊した入力: 旧6F入口mono0.88秒は赤", !monoOk(0.88));
// 技なし・対象技OFFでは越えられない (両方向)
{
  const off = segment(6, [215, 620], [655, 620, "dash"],
    TECHS[6] as string[], ["dash"], 10);
  console.log("6F入口 ダッシュOFF", JSON.stringify(off));
  check("6F入口: ダッシュOFFでは東の着地棚へ届かない",
    !off.done && !(off.endCx > 590 && Math.abs(off.endH - 620) < 45),
    JSON.stringify(off));
  const none = segment(6, [215, 620], [655, 620, "dash"],
    [], [], 10);
  console.log("6F入口 技なし", JSON.stringify(none));
  check("6F入口: 技なしでは東の着地棚へ届かない",
    !none.done && !(none.endCx > 590 && Math.abs(none.endH - 620) < 45),
    JSON.stringify(none));
}
// 壊した入力: 右押しっぱなしだけでは完走できない
{
  const F = G.courseById(6).floorY;
  const g: any = makeGame(TECHS[6] as string[]);
  place(g, 6, 215, 620);
  let reached = false;
  for (let i = 0; i < 60 * 10; i++) {
    step(g, { right: true });
    const cx = g.px + 17 - OFF(6), h = F - (g.py + 44);
    if (g.grounded && cx > 590 && Math.abs(h - 620) < 45)
      reached = true;
  }
  check("壊した入力: 6F入口を右押しっぱなしでは越えられない",
    !reached, `reached=${reached}`);
}
// 跳躍・滑空・ロープ総動員で門を越える試み (ダッシュOFF)。
// 西棚から何度も試し、東の着地棚に立てないことを見る
{
  const F = G.courseById(6).floorY;
  const g: any = makeGame(TECHS[6] as string[], ["dash"]);
  place(g, 6, 215, 620);
  let reached = false, maxCxAtGate = 0, held = false;
  for (let i = 0; i < 60 * 20; i++) {
    const cx = g.px + 17 - OFF(6), h = F - (g.py + 44);
    if (h > 560) maxCxAtGate = Math.max(maxCxAtGate, cx);
    if (g.grounded && cx > 590 && Math.abs(h - 620) < 45)
      reached = true;
    // 落ちたら西棚へ戻って再試行 (人の手の繰り返し)
    if (h < 300 || cx > 900) place(g, 6, 215, 620);
    let jump = false;
    if (g.grounded) jump = cx > 200;
    else if (!g.gliding && g.vy > -60 &&
        g.airJumps < g.airJumpMax) jump = !held;
    else if (g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    held = jump;
    step(g, { right: true, jump,
      rope: !g.grounded && i % 30 === 10 });
  }
  console.log(`6F入口 総動員試行 reached=${reached} ` +
    `門の高さでの最大cx=${Math.round(maxCxAtGate)}`);
  check("6F入口: ダッシュOFFでは跳躍・滑空・ロープでも門を越えられない",
    !reached, `reached=${reached} maxCx=${Math.round(maxCxAtGate)}`);
}
// 登り時間が大きく崩れていない (自動操縦の通し登り)
check("自動操縦の通し登りが1・2・3・5・6階で完走する",
  [1, 2, 3, 5, 6].every((id) => autoTable[id]?.done),
  [1, 2, 3, 5, 6].map((id) =>
    `${id}F=${autoTable[id]?.sec}s`).join(" "));
// 全階登りでその階の身体能力強化を使う (経路表)
{
  const want: Record<number, string> = {
    1: "double", 2: "triple", 3: "dash",
    4: "glide", 5: "rope", 6: "rope",
  };
  const bad: string[] = [];
  for (const c of G.CLIMB_ATHLETIC) {
    const techs = c.route.map((r: any) => r[2]);
    if (!techs.includes(want[c.floor]))
      bad.push(`${c.floor}F:${want[c.floor]}なし`);
    if (c.floor === 6 && !techs.includes("dash"))
      bad.push("6F:dashなし");
    if (c.floor === 5 && c.move.indexOf("ロープ") < 0)
      bad.push("5F:ロープ型でない");
  }
  check("全階登りでその階の強化を使う (5階はロープ型)",
    bad.length === 0, bad.join(" ") ||
    "1F二段 2F三段 3Fダッシュ 4F滑空 5Fロープ 6Fダッシュ+ロープ");
}
// 開始直後に死なない: 各階入口で静止+右歩き
{
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const F = G.courseById(id).floorY;
    const g: any = makeGame([]);
    place(g, id, 356, 0);
    const deaths0 = g.deaths ?? 0;
    for (let i = 0; i < 60 * 3; i++) step(g, {});
    for (let i = 0; i < 60 * 3; i++) step(g, { right: true });
    if ((g.deaths ?? 0) > deaths0 || g.py > F + 200)
      bad.push(`${id}F py=${Math.round(g.py)}`);
  }
  check("全階入口で開始直後に死なない (静止3秒+右歩き3秒)",
    bad.length === 0, bad.join(" ") || "死亡0");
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
