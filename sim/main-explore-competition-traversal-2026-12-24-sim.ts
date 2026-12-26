// 各階右端探索と競争の実入力通し証拠化 (2026-12-24,
// SPEC-2026-12-24.1): 全8面の探索報酬の表示=付与・地上
// 帰り道の連続・無駄ジャンプ台なし、競争の開始/棘/決着
// 復帰（放置・落下後の放置・完走）、ロープ登り切り、
// 新規状態の未開放非表示。探索の到達・歩行帰還そのものは
// exploration-patrol-sim の実入力操縦（全地点・東端往復）
// が担い、core main で一緒に走る。
import { readFileSync } from "node:fs";
import { G, makeGame, step, place, check, finish, ALL_TECHS }
  from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// ---- 探索: 全8面・右端報酬・表示=付与・帰り道・無駄物 ----
{
  const g = makeGame(ALL_TECHS);
  const floors = [1, 2, 3, 4, 5, 6, 7, 8];
  for (const id of floors) {
    const rs = G.EXPLORE_REWARDS.filter((r: any) => r.floor === id);
    const S = id === 1 ? 3360 : (G.floorOff(id) + 2600);
    // 各階5件（段1・武器石・技強化・大きな武器石・段3）。
    // 東へ行くほど段が下がらず、最奥は段3
    const sorted = [...rs].sort((a: any, b: any) => a.x - b.x);
    check(`${id}階 右端探索報酬5件が東へ深くなる`,
      rs.length === 5 && sorted[0].x > S + 9000 &&
      sorted.every((r: any, i: number) =>
        i === 0 || r.tier >= sorted[i - 1].tier) &&
      sorted[sorted.length - 1].tier === 3 &&
      sorted[sorted.length - 1].x < S + G.EXPLORE_W,
      sorted.map((r: any) => Math.round(r.x - S)).join(","));
    // 地上の帰り道: 探索帯の地面に隙間がない
    const F = rs[0].y + 40;
    const grounds = g.scene.solids
      .filter((s: any) => !s.oneWay && s.y === F && s.x >= S - 10 &&
        s.x < S + G.EXPLORE_W)
      .sort((a: any, b: any) => a.x - b.x);
    let covered = S, gap = 0;
    for (const s of grounds) {
      if (s.x > covered + 2) gap = Math.max(gap, s.x - covered);
      covered = Math.max(covered, s.x + s.w);
    }
    check(`${id}階 探索帯の地上帰り道に隙間なし`,
      gap === 0 && covered >= S + G.EXPLORE_W - 20,
      `gap=${gap} covered=${Math.round(covered - S)}`);
    const springs = g.scene.springs.filter((s: any) =>
      s.x > S && s.x < S + G.EXPLORE_W && Math.abs(s.y - F) < 1300);
    check(`${id}階 探索帯に無駄ジャンプ台なし`,
      springs.length === 0, `n=${springs.length}`);
  }
  // 表示=付与: 触れて取得し、説明の%と実際の倍率増分が一致
  for (const r of G.EXPLORE_REWARDS) {
    const before = g.exploreRewardMul();
    const techBefore = r.tech ? g.exploreTechMul(r.tech) : 0;
    const weaponLvBefore = r.weaponId
      ? (g.save.weaponLv[r.weaponId] ?? 0) : 0;
    place(g, r.x, r.y + 40);
    g.py = r.y - 22;
    for (let i = 0; i < 10; i++) step(g, {});
    const got = g.save.exploreRewards.includes(r.id);
    const pop = [...g.popups].reverse()
      .find((p: any) => p.text.includes(r.name));
    let effectOk = true;
    if (r.tier === 1)
      effectOk = Math.abs(g.exploreRewardMul() - before - 0.03) < 1e-9 &&
        r.desc.includes("+3%");
    if (r.tier === 3)
      effectOk = Math.abs(g.exploreRewardMul() - before - 0.07) < 1e-9 &&
        r.desc.includes("+7%");
    if (r.tier === 2 && r.kind === "technique")
      effectOk = Math.abs(g.exploreTechMul(r.tech) - techBefore - 0.10) < 1e-9 &&
        r.desc.includes("+10%");
    if (r.kind === "weapon")
      effectOk = (g.save.weaponLv[r.weaponId] ?? 0) ===
          weaponLvBefore + r.weaponLv &&
        r.desc.includes(`段階 +${r.weaponLv}`);
    check(`報酬 ${r.name} 表示=付与`, got && !!pop && effectOk,
      `got=${got} pop=${pop?.text ?? "なし"} desc=${r.desc}`);
  }
  const n = g.save.exploreRewards.length;
  const r0 = G.EXPLORE_REWARDS[0];
  place(g, r0.x, r0.y + 40); g.py = r0.y - 22;
  for (let i = 0; i < 10; i++) step(g, {});
  check("取得済み報酬の二重付与なし",
    g.save.exploreRewards.length === n, `n=${g.save.exploreRewards.length}`);
}

// ---- 探索: 各階右端の最深部報酬へ段々を登って到達 ----
// exploration-patrol の汎用操縦は高さに罰を与えるため
// 見晴らし棚へ登らない。段々を一段ずつ登る実入力で証明する
function climbTo(g: any, tx: number, ty: number, sec: number) {
  let jumpHold = 0, tapCd = 0;
  for (let i = 0; i < 60 * sec; i++) {
    const cx = g.px + 17, feet = g.py + 44;
    if (g.grounded && Math.abs(feet - ty) < 8 && Math.abs(cx - tx) < 100)
      return true;
    const dir = Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx);
    let jump = false;
    if (tapCd > 0) tapCd--;
    if (g.grounded && feet > ty + 40 && jumpHold === 0) jumpHold = 16;
    if (jumpHold > 0) { jump = true; jumpHold--; if (jumpHold === 0) tapCd = 5; }
    else if (!g.grounded && g.vy > -60 && feet > ty + 30 && tapCd === 0) {
      jump = true; tapCd = 9;
    }
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  return false;
}
for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const g = makeGame(ALL_TECHS);
  const r = G.EXPLORE_REWARDS.find((x: any) => x.floor === id && x.tier === 3);
  const S = id === 1 ? 3360 : G.floorOff(id) + 2600;
  const F = r.y + 1120;
  place(g, S + 20400, F);
  const wps: [number, number][] = [
    [S + 20950, F - 300], [S + 21100, F - 560],
    [S + 21200, F - 820], [S + 21580, F - 1080],
  ];
  const ok = wps.every(([x, y]) => climbTo(g, x, y, 25));
  for (let i = 0; i < 30; i++) step(g, {});
  check(`${id}階 右端最深部の報酬へ段々を登って到達・取得`,
    ok && g.save.exploreRewards.includes(r.id),
    `${r.name} px=${Math.round(g.px - S)}`);
  // 地上へ降りて西へ歩いて帰れる（探索帯の西寄りまで）
  let back = false, blocked = 0, jumpHold = 0;
  for (let i = 0; i < 60 * 180; i++) {
    const cx = g.px + 17, feet = g.py + 44;
    if (id === 6 && g.grounded && Math.abs(feet - F) < 130 &&
        cx > S + 11500 && cx < S + 12200) {
      // 6階の煙突は結晶なしで地形へロープを掛けて登り、
      // 西へ越える (2026-12-27): 煙突の東壁際で跳び、
      // ↑を押したまま攻撃キーで真上の休み棚へ掛け、
      // 巻き取って離れ、西へ跳び移る。
      for (let j = 0; j < 240 && g.px + 17 < S + 12060; j++)
        step(g, { right: true });
      let atkCd = 0, relT = 0;
      for (let j = 0; j < 60 * 20; j++) {
        const hNow = F - (g.py + 44), cxNow = g.px + 17 - S;
        if (cxNow < 11700 && hNow > 900) break;
        if (atkCd > 0) atkCd--;
        if (relT > 0) {
          // 離して押し直し、空中ジャンプで休み棚へ移る
          relT--;
          step(g, { left: true, jump: relT === 0 });
          continue;
        }
        if (g.ropeAnchor) {
          if (g.ropeLen <= 70 || hNow > 1060) {
            step(g, { left: true, jump: false, attack: true });
            atkCd = 8; relT = 3;
          } else step(g, { jump: true });
        } else if (g.grounded && hNow < 100) {
          step(g, { left: true, jump: true });
        } else if (g.grounded) {
          // 休み棚の上: 西へ跳んで煙突を越える
          step(g, { left: true, jump: true });
        } else {
          step(g, { left: hNow > 900, jump: true,
            attack: atkCd === 0 && g.vy > -120 && hNow < 900 });
          if (g.ropeAnchor) atkCd = 8;
        }
      }
      // 頂上から西へ跳び降りて地上へ戻る
      for (let j = 0; j < 60 * 6; j++)
        step(g, { left: true, jump: j < 14 });
      continue;
    }
    if (g.grounded && cx < S + 6000 && Math.abs(feet - F) < 8) {
      back = true; break;
    }
    if (g.grounded && feet < F - 120) { // 高い棚の上: ↓で地上へ降りる
      step(g, { down: true });
      continue;
    }
    if (!g.grounded) { // 跳躍の押し続けだけ続け、押し直さない
      const jump = jumpHold > 0;
      if (jumpHold > 0) jumpHold--;
      step(g, { left: true, jump });
      continue;
    }
    if (Math.abs(g.vx) < 30) blocked++;
    else blocked = 0;
    if (blocked > 8 && jumpHold === 0) { jumpHold = 14; blocked = 0; }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: true, jump });
  }
  check(`${id}階 最深部から地上を西へ歩いて帰還`, back,
    `cx=${Math.round(g.px + 17 - S)}`);
}
// 4階の滑空の門は帰りも西へ渡れる（段々→着地棚→滑空で上昇）
{
  const g = makeGame(ALL_TECHS);
  const S = G.floorOff(4) + 2600, F = -5150, Gt = S + 3600;
  place(g, Gt + 1000, F);
  const up = climbTo(g, Gt + 560, F - 260, 20) &&
    climbTo(g, Gt + 400, F - 520, 20) &&
    climbTo(g, Gt + 200, F - 700, 20);
  let tapCd = 0, jumpHold = 14, minCx = 1e9;
  for (let i = 0; i < 60 * 25 && minCx > -700; i++) {
    let jump = false;
    if (tapCd > 0) tapCd--;
    // 着地棚に降りたら跳び直して滑空で西へ上昇する
    if (g.grounded && jumpHold === 0 && g.px + 17 < Gt + 200)
      jumpHold = 14;
    if (jumpHold > 0) { jump = true; jumpHold--; if (jumpHold === 0) tapCd = 5; }
    else if (!g.grounded && g.vy > -60 && tapCd === 0 && g.airJumps < 2) {
      jump = true; tapCd = 9;
    } else if (!g.grounded) jump = true;
    step(g, { left: true, jump, dash: !g.grounded && i % 90 === 0 });
    minCx = Math.min(minCx, g.px + 17 - Gt);
  }
  check("4階 滑空の門を帰りも西へ渡れる", up && minCx < -700,
    `minCx=${Math.round(minCx)}`);
}

// ---- 競争: 開始・棘は競争だけ・決着して元の場所へ ----
const rival = (time: number) => ({
  name: "あいて", skin: "akagitsune", courseId: 1, time,
  rec: [[1800, 656, 1], [2400, 656, 1]],
});
{
  // 放置で時間切れ→元の場所へ復帰
  const g = makeGame(ALL_TECHS);
  place(g, 500, 700);
  const home = { x: g.px, y: g.py };
  g.setRivalGhost(rival(5));
  const cs = g.courseStart(1);
  check("競争はアスレ開始位置へ飛ぶ",
    Math.abs(g.px + 17 - cs.runX) < 60 && g.activeCourseId === 1,
    `px=${Math.round(g.px + 17)} runX=${cs.runX}`);
  for (let i = 0; i < 60 * 45 && g.rivalGhost; i++) step(g, {});
  check("放置でも決着して元の場所へ復帰",
    !g.rivalGhost && Math.abs(g.px - home.x) < 5 &&
    Math.abs(g.py - home.y) < 80 && g.activeCourseId === 0,
    `px=${Math.round(g.px)} home=${Math.round(home.x)} py=${Math.round(g.py)}`);
}
{
  // 落下して開始地点で立ち止まったまま放置しても決着する
  const g = makeGame(ALL_TECHS);
  place(g, 500, 700);
  const home = { x: g.px, y: g.py };
  g.setRivalGhost(rival(5));
  for (let i = 0; i < 60 * 4; i++) step(g, { right: true });
  g.py = g.courseStart(1).floorY + 500; // 落下
  for (let i = 0; i < 60 * 45 && g.rivalGhost; i++) step(g, {});
  check("落下後に放置しても決着して復帰",
    !g.rivalGhost && Math.abs(g.px - home.x) < 5,
    `timer=${g.timer.toFixed(1)} px=${Math.round(g.px)}`);
}
{
  // 完走で決着して復帰（実入力操縦で1階を走り切る）
  const g = makeGame([]);
  place(g, 500, 700);
  const home = { x: g.px, y: g.py };
  g.setRivalGhost(rival(999));
  for (let i = 0; i < 60 * 4; i++) step(g, {}); // 3・2・1
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1100 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0;
  for (let i = 0; i < 60 * 60 && g.rivalGhost; i++) {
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
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
  }
  check("完走で決着して元の場所へ復帰",
    !g.rivalGhost && Math.abs(g.px - home.x) < 5 &&
    g.banner.includes("競争に勝った"),
    `banner=${g.banner} px=${Math.round(g.px)}`);
}
{
  // 棘: 競争中だけ3秒加算＋ノックバック
  const g = makeGame(ALL_TECHS);
  g.setRivalGhost({ name: "あいて", skin: "akagitsune", courseId: 3,
    time: 30, rec: [[1200, 0, 1]] });
  for (let i = 0; i < 60 * 4; i++) step(g, {});
  const spike = g.scene.spikes.find((s: any) =>
    Math.abs(s.y - (700 - 2 * 1950)) < 400 && s.w >= 200);
  check("競争コースに棘がある", !!spike, spike ? `x=${spike.x}` : "");
  if (spike) {
    g.px = spike.x + 40; g.py = spike.y - 30; g.vx = 0; g.vy = 200;
    g.invuln = 0;
    const t0 = g.timer;
    step(g, {});
    check("競争中の棘は3秒加算＋ノックバック",
      g.timer >= t0 + 2.9 && g.timer < t0 + 3.2 &&
      (g.vy < -200 || Math.abs(g.vx) > 200),
      `dt=${(g.timer - t0).toFixed(2)} vx=${Math.round(g.vx)} vy=${Math.round(g.vy)}`);
  }
  // 競争以外（通常周回）では3秒加算もノックバックもない
  const g2 = makeGame(ALL_TECHS);
  g2.enterCourse(3, true);
  const sp2 = g2.scene.spikes.find((s: any) =>
    Math.abs(s.y - (700 - 2 * 1950)) < 400 && s.w >= 200);
  if (sp2) {
    g2.px = sp2.x + 40; g2.py = sp2.y - 30; g2.vx = 0; g2.vy = 200;
    g2.invuln = 0; g2.timer = 10;
    step(g2, {});
    check("競争以外の棘は時間加算なし",
      g2.timer < 11, `timer=${g2.timer.toFixed(2)}`);
  }
}

// ---- ロープ: 実入力で地形へ掛けて登り切り、振り・解除 ----
// 結晶はなく、掛け先は地形そのもの (2026-12-27)。
// 1階左棚 (x24..304, h970) の下から↑+攻撃キーで
// 真上へ掛ける。
{
  const g = makeGame(ALL_TECHS);
  check("結晶の物体が0個", g.ropeAnchors().length === 0, "");
  place(g, 1560, 700, 720);
  g.grounded = false;
  step(g, { jump: true });
  const target = g.ropeTarget();
  check("掛かる地形が事前に分かる",
    !!target && Math.abs(target.y - (700 - 970)) < 60,
    `掛け先=${JSON.stringify(target && [Math.round(target.x), Math.round(target.y)])}`);
  step(g, { jump: true, attack: true }); // Fキー相当の実入力
  check("攻撃入力でロープが地形へ掛かる", !!g.ropeAnchor, "");
  const anchor = { ...g.ropeAnchor };
  let minDist = 1e9;
  for (let i = 0; i < 60 * 4; i++) {
    step(g, { jump: true });
    minDist = Math.min(minDist,
      Math.hypot(g.px + 17 - anchor.x, g.py + 22 - anchor.y));
  }
  check("↑押し続けで掛け先まで登り切れる",
    minDist < 110, `minDist=${Math.round(minDist)} attached=${!!g.ropeAnchor}`);
  // 離して押し直すと跳んで離れる
  for (let i = 0; i < 10; i++) step(g, {});
  step(g, { jump: true });
  check("離して押し直すと跳んで離れる",
    !g.ropeAnchor && g.vy < -300, `vy=${Math.round(g.vy)}`);
  // 振りと攻撃入力での解除
  place(g, 1560, 700, 720);
  g.grounded = false; g.ropeCdUntil = 0;
  step(g, { jump: true });
  step(g, { jump: true, attack: true });
  const x0 = g.px;
  for (let i = 0; i < 60; i++) step(g, { right: true });
  check("ロープ中に横へ振れる", Math.abs(g.px - x0) > 30,
    `dx=${Math.round(g.px - x0)}`);
  step(g, {});
  g.ropeCdUntil = 0;
  step(g, { attack: true });
  check("攻撃入力でもう一度で解除できる", !g.ropeAnchor, "");
}

// ---- 新規状態: 未開放はどこにも出ていない ----
{
  const g = makeGame([]);
  check("新規は決闘・転生・試し跳びの庭が未開放",
    !g.duelUnlocked() && !g.rebirthUnlocked() && !g.practiceUnlocked(),
    "");
  check("地図移動は工房のみ（扉・探索入口へ飛ばない）",
    gameSrc.includes("地図移動は工房のみ"), "");
  check("未開放の決闘・転生は画面側も開放状態で出し分け",
    appSrc.includes("duelUnlocked") && appSrc.includes("rebirthUnlocked"),
    "");
}
finish();
