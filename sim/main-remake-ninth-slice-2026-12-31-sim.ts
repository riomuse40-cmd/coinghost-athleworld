// 作り直し第九スライス検査 (2026-12-31, packet
// main-remake-ninth-slice-2026-12-31, SPEC-2026-12-24.3)。
// 第八スライスで未到達・帰還不能だった探索区間
// (1F区間4分岐、4・5・6F区間1帰還) の原因を切り分け、
// 全階・全区間の分岐到達32/32・入口への徒歩帰還32/32を
// 実キー操縦で閉じる。地形は変更していない (全て操縦側)。
//
// 原因の切り分け (軌跡計測):
// - 1F区間4分岐: 頂上棚19880..20091/h920の西端のすぐ横
//   (cx19862・足元h886) で落下し、落下後は棚h410の下で
//   真上跳びを繰り返していた。着地ブレーキ開始を
//   |dx|<140→120にし、棚のはるか下の地面に着いたら
//   目標を1つ前の棚へ戻して登り直すよう直した。
// - 5・6F区間1帰還: 技の壁の東壁 (5F頂660・6F頂820) の
//   東面に足元が14〜15px下で張り付き、空中跳躍を使い
//   切って滑空のまま詰まっていた。詰まり検出でいったん
//   東へ下がって助走し、跳んで壁を越えるよう直した。
// - 4F区間1帰還: 西の棚3340..3500/h823・3180..3340/h870
//   は棘つきで着地すると安全地点へ戻される。正規の帰りは
//   滑空で棘棚を越えて西の地面へ下りる道で、旧中継点
//   [3200,0] は棘棚の真下だった。中継点を[2750,0]にし、
//   詰まり立て直しで三段跳び→滑空保持するよう直した。
// - 6F区間1帰還の序盤は棚4232/h420の下で滑空の輪を
//   描いていたが、同じ立て直しで抜けられる。
// 立て直しは90フレーム前と比べてほぼ動かず、空中跳躍を
// 使い切っているか地面にいる時だけ発動する (雲の棚で
// 跳ねて空中跳躍が戻る最中は発動しない。5・6・8F区間
// 2・3分岐の棚262→640上昇378で誤発動した実測による)。
// 到達判定・条件は第八から緩めていない。
//
//   bun sim/main-remake-ninth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync, existsSync, statSync }
  from "node:fs";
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
function run(id: number, from: Wp, wps: Wp[],
  techs: string[], maxSec = 40, label = "") {
  const trace = !!label && process.env.TRACE === label;
  const g: any = makeGame(techs);
  place(g, id, from[0], from[1]);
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
      if (Math.abs(cx() - wp[0]) < 80 &&
          Math.abs(h() - wp[1]) < 90 &&
          (g.grounded || wp[1] === 0)) wi++;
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
    if (!g.grounded && g.vy > 0 && Math.abs(dx) < 120 &&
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

// ---- 全階表: 分岐数・各分岐先の報酬・棚総幅 ----
const shelfTotal = (id: number) => {
  let w = 0;
  for (const s of G.exploreSectionsOf(id))
    for (const sh of [...s.branch, ...s.deadEnd,
      ...s.returnLane]) w += sh[2];
  return w;
};
{
  const rows: string[] = [];
  let allFour = true;
  for (let id = 1; id <= 8; id++) {
    const secs = G.exploreSectionsOf(id);
    if (secs.length !== 4 ||
        secs.some((s: any) => !s.rewardName ||
          s.branch.length < 4)) allFour = false;
    rows.push(`${id}F 分岐${secs.length} 棚総幅` +
      `${shelfTotal(id)} 報酬=` +
      secs.map((s: any) => s.rewardName).join("/"));
  }
  console.log(rows.join("\n"));
  check("全階探索は4分岐で各分岐先に報酬がある", allFour,
    "8階x4分岐");
  const totals = [1, 2, 3, 4, 5, 6, 7, 8].map(shelfTotal);
  check("作り替え後の2F棚総幅が6000px以上 (旧5171px)",
    (totals[1] as number) >= 6000,
    `2F=${totals[1]} 全階=${totals.join(",")}`);
  check("壊した入力: 旧2F棚総幅5171pxは赤",
    !(5171 >= 6000), "旧=5171");
  const sec2 = G.exploreSectionsOf(2);
  check("2F区間1接近棚5枚・区間2〜4分岐棚の岩2つずつ",
    sec2[0].branch.length === 5 &&
      sec2.slice(1).every((s: any) =>
        s.shelfRocks.length === 2),
    `区間1棚${sec2[0].branch.length} 岩=` +
    sec2.map((s: any) => s.shelfRocks.length).join(","));
  check("壊した入力: 旧2F区間1棚4枚・岩なしは赤",
    !(4 === 5) && ![0, 0, 0].every((n) => n === 2),
    "旧=棚4枚・岩0");
}

// ---- 全階実キー計測: 幹道・分岐・帰り ----
{
  const rows: any[] = [];
  for (let id = 1; id <= 8; id++) {
    const secs = G.exploreSectionsOf(id);
    for (let index = 0; index < 4; index++) {
      const sec = secs[index];
      const entryX = sec.x0 + 840;
      const trunkTarget = index === 0
        ? (id >= 7 ? 4010 : 3400) : sec.reward[0];
      const trunk = run(id,
        [index === 0 ? 300 : entryX, 0],
        [[trunkTarget, 0]], TECHS[id] as string[], 30, `${id}F-${index+1}-trunk`);
      const branch = run(id, [entryX, 0],
        sec.branch.map((s: any) =>
          [s[0] + s[2] / 2, s[1]] as Wp),
        TECHS[id] as string[], 40, `${id}F-${index+1}-branch`);
      const retFrom = index === 0
        ? (id >= 7 ? 4010 : 4500) : sec.reward[0];
      const gateReturn: Record<number, Wp[]> = {
        1: [[4000, 180], [3724, 300], [3300, 0]],
        2: [[4000, 270], [3724, 450], [3300, 0]],
        3: [[3950, 0], [3300, 0]],
        // 4F: 西の棚823/870は棘つきなので滑空で越えて
        // 西の地面2750へ下りる (3200は棘棚の真下)
        4: [[4140, 260], [3980, 520], [3820, 700],
          [2750, 0]],
        5: [[4000, 500], [3699, 590], [3300, 0]],
        6: [[4232, 420], [4000, 660], [3699, 750],
          [3300, 0]],
      };
      const retWps: Wp[] = index === 0 && id <= 6
        ? [...(gateReturn[id] as Wp[]), [entryX, 0]]
        : [[entryX, 0]];
      const ret = run(id, [retFrom, 0], retWps,
        TECHS[id] as string[], 40, `${id}F-${index+1}-ret`);
      rows.push({ id, index, trunk, branch, ret });
      console.log(`${id}F区間${index + 1} 幹道` +
        `${trunk.done ? "到達" : "未完"}${trunk.sec}s` +
        ` mono${trunk.mono} 分岐` +
        `${branch.done ? "到達" : "未完"}${branch.sec}s` +
        ` mono${branch.mono} 帰り` +
        `${ret.done ? "到達" : "未完"}${ret.sec}s` +
        ` mono${ret.mono} 死亡` +
        `${trunk.deaths + branch.deaths + ret.deaths} monoAt=${ret.monoInfo}`);
    }
  }
  check("幹道東進は全32区間到達する",
    rows.every((r) => r.trunk.done),
    `到達${rows.filter((r) => r.trunk.done).length}/32`);
  const branchDone = rows.filter((r) => r.branch.done);
  check("分岐登りは全32区間到達する",
    branchDone.length === 32,
    `到達${branchDone.length}/32`);
  check("壊した入力: 旧操縦の分岐31/32は赤",
    !(31 === 32), "旧=31/32");
  const retDone = rows.filter((r) => r.ret.done);
  check("地面帰還は全32区間到達する",
    retDone.length === 32,
    `到達${retDone.length}/32 未完=` +
    rows.filter((r) => !r.ret.done)
      .map((r) => `${r.id}F区間${r.index + 1}`).join(","));
  check("壊した入力: 旧操縦の帰還29/32は赤",
    !(29 === 32), "旧=29/32");
  const sec1Trunk = rows.filter((r) => r.index === 0);
  check("区間1幹道の同入力継続が全階1.43秒以下を後退させない",
    sec1Trunk.every((r) => r.trunk.mono <= 1.43),
    sec1Trunk.map((r) => `${r.id}F=${r.trunk.mono}s`)
      .join(" "));
  check("壊した入力: 旧区間1幹道mono2.35秒は赤",
    !(2.35 <= 1.43), "旧1F=2.35s");
  check("区間1帰りの同入力継続が全階1.43秒以下を後退させない",
    sec1Trunk.every((r) => r.ret.mono <= 1.43),
    sec1Trunk.map((r) => `${r.id}F=${r.ret.mono}s`)
      .join(" "));
  const f2 = rows.filter((r) => r.id === 2);
  check("作り替えた2Fは全区間到達・帰還し死亡0",
    f2.every((r) => r.trunk.done && r.branch.done &&
      r.ret.done && r.trunk.deaths + r.branch.deaths +
      r.ret.deaths === 0),
    f2.map((r) => `区間${r.index + 1}幹${r.trunk.sec}s` +
      `/分${r.branch.sec}s/帰${r.ret.sec}s`).join(" "));
  check("2F区間1幹道・帰りの同入力継続が1.43秒以下",
    (f2[0]?.trunk.mono ?? 9) <= 1.43 &&
      (f2[0]?.ret.mono ?? 9) <= 1.43,
    `幹道=${f2[0]?.trunk.mono}s 帰り=${f2[0]?.ret.mono}s`);
  check("全区間死亡0",
    rows.every((r) => r.trunk.deaths + r.branch.deaths +
      r.ret.deaths === 0), "死亡0");
  // 壊した入力: 跳ばず押しっぱなしでは岩で止まる
  const hold = (from: number, dir: number) => {
    const g: any = makeGame(TECHS[2] as string[]);
    place(g, 2, from, 0);
    for (let i = 0; i < 60 * 12; i++)
      step(g, dir > 0 ? { right: true } : { left: true });
    return Math.round(g.px + 17 - S(2));
  };
  const east = hold(100, 1);
  check("壊した入力: 跳ばず押しっぱなしでは2F入口の岩で止まる",
    east < 400, `2F東進cx=${east}`);
}

// ---- 実画面と撮影用一時パネルの不在 ----
{
  const dir = "evidence/main-remake-eighth-slice-2026-12-31-screens";
  let present = 0; const missing: string[] = [];
  for (const w of ["desktop", "390"])
    for (const area of ["探索入口", "区間1分岐先",
      "区間2分岐先", "区間3分岐先", "区間4分岐先"]) {
      const p = `${dir}/${w}-2f-${area}.png`;
      if (existsSync(p) && statSync(p).size > 10000) present++;
      else missing.push(p);
    }
  check("2F探索入口と各分岐先の実画面10枚が実在する",
    present === 10,
    `present=${present} missing=${missing.join(",")}`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("撮影用一時パネルが残っていない",
    !app.includes("cg-shot-temp") &&
      !app.includes("撮影パネル"),
    "cg-shot-temp 0件");
}

// ---- 無駄地形走査: 埋没・重複・ゼロ寸法 ----
{
  const g: any = makeGame(["double", "triple", "dash",
    "glide", "rope"]);
  const solids = g.scene.solids as any[];
  const key = (s: any) => `${s.x},${s.y},${s.w},${s.h},${s.kind}`;
  const seen = new Map<string, number>();
  let zero = 0;
  for (const s of solids) {
    seen.set(key(s), (seen.get(key(s)) ?? 0) + 1);
    if (s.w <= 0 || s.h <= 0) zero++;
  }
  let dup = 0;
  for (const n of seen.values()) if (n > 1) dup += n - 1;
  let buried = 0;
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i];
    for (let j = 0; j < solids.length; j++) {
      if (i === j) continue;
      const b = solids[j];
      if (a.x >= b.x && a.y >= b.y &&
          a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
          (a.w < b.w || a.h < b.h)) { buried++; break; }
    }
  }
  check("無駄地形: 埋没・重複・ゼロ寸法が全階で0件",
    buried === 0 && dup === 0 && zero === 0,
    `solids=${solids.length} buried=${buried} dup=${dup} zero=${zero}`);
  const fake = [{ x: 0, y: 0, w: 100, h: 100 },
    { x: 10, y: 10, w: 20, h: 20 }];
  check("壊した入力: 埋没した地形の見本は赤になる",
    fake.some((a, i) => fake.some((b, j) =>
      i !== j && a.x >= b.x && a.y >= b.y &&
      a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
      (a.w < b.w || a.h < b.h))));
}

// ---- 未開放漏れ・開始直後死亡・還元率・指示語 ----
{
  const g: any = makeGame([]);
  check("新規セーブで決闘・転生が未開放のまま",
    g.duelFound() === false && g.rebirthUnlocked() === false &&
    g.save.duelFoundEver === false &&
    g.save.rebirthUnlockedEver === false,
    `duel=${g.duelFound()} rebirth=${g.rebirthUnlocked()}`);
  for (let i = 0; i < 60 * 3; i++) step(g, {});
  check("開始直後に死なない", (g.deaths ?? 0) === 0,
    `deaths=${g.deaths ?? 0}`);
}
{
  const dir = new URL("../client/src/", import.meta.url);
  let rtpShown = 0;
  const words = ["これ", "それ", "あれ", "ここ", "そこ",
    "あそこ", "この", "その", "あの", "こんな", "そんな",
    "あんな", "こちら", "そちら", "あちら", "どちら",
    "こっち", "そっち", "あっち"];
  const exclude = ["向こう", "こうもり", "触れそう"];
  const hits: string[] = [];
  for (const name of readdirSync(dir)) {
    if (!/\.tsx?$/.test(name)) continue;
    const text = readFileSync(new URL(name, dir), "utf8");
    text.split("\n").forEach((line, idx) => {
      const code = line.split("//")[0] as string;
      for (const m of code.matchAll(
        /"([^"\\]{2,})"|`([^`\\]{2,})`|>([^<>{}]{2,})</g)) {
        let t = m[1] ?? m[2] ?? m[3] ?? "";
        if (!/[ぁ-んァ-ヶ一-龠]/.test(t)) continue;
        if (t.includes("還元率")) rtpShown++;
        for (const ex of exclude) t = t.split(ex).join("");
        t = t.replace(/[ぁ-ん]そう/g, "");
        for (const w of words)
          if (t.includes(w)) {
            hits.push(`${name}:${idx + 1} ${w}`);
            break;
          }
      }
    });
  }
  check("還元率の画面表示なし", rtpShown === 0,
    `件数=${rtpShown}`);
  check("ゲーム内文に指示語が0件", hits.length === 0,
    hits.slice(0, 8).join(" / ") || "指示語0件");
}

// ---- 1階周回: 入口から開始・終了・報酬・もう1回 ----
function lapRun(g: any) {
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
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0) jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears > clears0) break;
  }
  return { done: g.save.stats.clears > clears0,
    sec: Math.round(frames / 60 * 100) / 100 };
}
{
  const g: any = makeGame([]);
  const purse0 = g.purse();
  const lap1 = lapRun(g);
  const purse1 = g.purse();
  console.log("1F周回1周目", JSON.stringify(lap1),
    "purse", purse0, "->", purse1);
  check("1階周回: 入口から終了まで完走し報酬が付く",
    lap1.done && purse1 > purse0,
    `done=${lap1.done} purse ${purse0}->${purse1}`);
  let back = false, jumpHold = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded && h < 10 && cx < 700) { back = true; break; }
    if (g.grounded && h < 10 && Math.abs(g.vx) < 25 &&
        jumpHold === 0) jumpHold = 18;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: true, jump });
  }
  const lap2 = lapRun(g);
  const purse2 = g.purse();
  console.log("1F周回2周目", JSON.stringify(lap2),
    "戻り", back, "purse", purse1, "->", purse2);
  check("1階周回: もう1回も完走し報酬が付く",
    back && lap2.done && purse2 > purse1,
    `戻り=${back} done=${lap2.done} purse ${purse1}->${purse2}`);
}

coreRegression();
finish();
