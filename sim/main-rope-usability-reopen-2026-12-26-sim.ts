// 星屑ロープ再是正 (2026-12-26、2026-12-27に新仕様へ
// 更新): 結晶限定をやめ地形・足場・壁・建物へ掛かる。
// 発動成功率（案内広場・各階探索帯の地面）、登る速さ、
// 振れ幅、離脱後の勢い、壁への掛け直し、技ゲート両方向、
// ロープだけでは下層の門を越えられないことを直接assertする。
// 結晶・点線の不在とカメラの固定は
// main-camera-upper-rope-2026-12-27-sim.ts がassertする。
import { makeGame, step, place, check, finish, ALL_TECHS } from "./main-slice-harness.ts";

const OFF: Record<number, number> = {
  1: 0, 2: 460, 3: 920, 4: 1380, 5: 1840, 6: 2300, 7: 3220, 8: 2760,
};
const floorY = (f: number) => 700 - (f - 1) * 1950;
const localOff = (f: number) => (OFF[f] ?? 0) + (f === 1 ? 1400 : 0);

// ---- 発動成功率: 地面に立ってFキー（tryRope） ----
{
  let okAll = 0, totAll = 0, previewAll = 0;
  const rows: string[] = [];
  // 案内広場（1階・集いの広間）
  {
    let ok = 0, tot = 0;
    for (let x = 200; x <= 1300; x += 100) {
      tot++;
      const g: any = makeGame(ALL_TECHS);
      place(g, x, 700, 0);
      if (g.ropeTarget()) previewAll++;
      if (g.tryRope() && g.ropeAnchor) ok++;
    }
    rows.push(`案内広場 ${ok}/${tot}`);
    okAll += ok; totAll += tot;
  }
  for (let f = 1; f <= 8; f++) {
    let ok = 0, tot = 0;
    for (let lx = 4500; lx <= 24500; lx += 500) {
      tot++;
      const g: any = makeGame(ALL_TECHS);
      place(g, localOff(f) + lx, floorY(f), 0);
      if (g.ropeTarget()) previewAll++;
      if (g.tryRope() && g.ropeAnchor) ok++;
    }
    rows.push(`${f}階探索 ${ok}/${tot}`);
    okAll += ok; totAll += tot;
  }
  console.log(`発動成功率表: ${rows.join(" / ")}`);
  check("地面から発動成功率90%以上（案内広場+全階探索）",
    totAll > 0 && okAll / totAll >= 0.9,
    `${okAll}/${totAll}=${Math.round((okAll / totAll) * 100)}%`);
  check("掛かる面が発動前に分かる（表示判定=発動判定）",
    previewAll >= okAll, `preview=${previewAll} attached=${okAll}`);
}

// ---- 登る・振れる・離れる（煙突の結晶、実入力） ----
const base: any = makeGame(ALL_TECHS);
check("結晶の物体がない", base.ropeAnchors().length === 0, "");
// 5階の煙突 (local x240) の壁へ掛ける基準点
const chimney = { x: localOff(5) + 240, y: floorY(5) - 1050 };
const under = (g: any, a: any, dy: number) => {
  place(g, a.x, a.y + dy, 0);
  g.py = a.y + dy - 44;
  g.grounded = false;
};
{
  const g: any = makeGame(ALL_TECHS);
  under(g, chimney, 430);
  check("煙突の壁へ430px下から掛かる", g.tryRope() && !!g.ropeAnchor, "");
  const y0 = g.py;
  let minY = g.py;
  for (let i = 0; i < 90; i++) { step(g, { jump: true }); minY = Math.min(minY, g.py); }
  console.log(`登る: 1.5秒で${Math.round(y0 - minY)}px上昇 attached=${!!g.ropeAnchor}`);
  check("↑押し続けで掛け先まで巻き取れる（離れない）",
    y0 - minY >= 110 && !!g.ropeAnchor && g.ropeLen <= 95, `rise=${Math.round(y0 - minY)}`);
}
{
  // 振れる区間は開けた結晶（案内広場）で測る。煙突の中は
  // 壁に挟まれて振れ幅が物理的に出ない。
  const g: any = makeGame(ALL_TECHS);
  place(g, 800, 700, 0);
  g.tryRope();
  const x0 = g.px;
  let minX = g.px, maxX = g.px, maxVx = 0;
  for (let i = 0; i < 150; i++) {
    step(g, { right: g.vx >= 0, left: g.vx < 0 });
    minX = Math.min(minX, g.px); maxX = Math.max(maxX, g.px);
    maxVx = Math.max(maxVx, Math.abs(g.vx));
  }
  console.log(`振れる: 2.5秒右押し 振れ幅${Math.round(maxX - minX)}px 最大横速度${Math.round(maxVx)}`);
  check("左右入力で大きく振れる（振れ幅260px以上）",
    maxX - minX >= 260, `range=${Math.round(maxX - minX)}`);
  check("振り子の勢いが付く（最大横速度560以上）",
    maxVx >= 560, `maxVx=${Math.round(maxVx)}`);
  // 離れる: 勢いが残る
  let guard = 0;
  while (Math.hypot(g.vx, g.vy) < 420 && guard++ < 240) step(g, { right: g.vx >= 0, left: g.vx < 0 });
  const vxBefore = g.vx, vyBefore = g.vy;
  const speedBefore = Math.hypot(vxBefore, vyBefore);
  g.ropeCdUntil = 0;
  const released = g.tryRope();
  const speedAfter = Math.hypot(g.vx, g.vy);
  console.log(`離れる: 速度${Math.round(speedBefore)}→${Math.round(speedAfter)}`);
  check("Fキーで離れても勢いが残る（保持率85%以上・速度420以上）",
    released && !g.ropeAnchor && speedAfter >= speedBefore * 0.85 &&
      speedAfter >= 420,
    `before=${Math.round(speedBefore)} after=${Math.round(speedAfter)}`);
}
{
  // ↑押し直しで跳んで離れる
  const g: any = makeGame(ALL_TECHS);
  under(g, chimney, 430);
  g.tryRope();
  for (let i = 0; i < 30; i++) step(g, {});
  step(g, { jump: true });
  check("↑押し直しで跳んで離れる（上向き速度600以上）",
    !g.ropeAnchor && g.vy <= -600, `vy=${Math.round(g.vy)} attached=${!!g.ropeAnchor}`);
}

// ---- 壁への掛け直し: 登って離して上の壁へ移り、煙突を登る ----
{
  const g: any = makeGame(ALL_TECHS);
  under(g, chimney, 430);
  g.input = { ...g.input, jump: true };
  g.tryRope();
  let chains = 0;
  let prevAnchor = g.ropeAnchor;
  let minY = g.py;
  const y0 = g.py;
  for (let i = 0; i < 60 * 8; i++) {
    if (g.ropeAnchor && g.ropeLen <= 90) {
      g.ropeCdUntil = 0;
      g.input = { ...g.input, jump: true };
      g.tryRope(); // 離す
      g.ropeCdUntil = 0;
      g.tryRope(); // 上の壁へ掛け直す
      if (g.ropeAnchor && g.ropeAnchor !== prevAnchor) chains++;
      prevAnchor = g.ropeAnchor;
    }
    step(g, { jump: true });
    minY = Math.min(minY, g.py);
    if (g.py < chimney.y - 260) break;
  }
  console.log(`掛け直し登り: chains=${chains} rise=${Math.round(y0 - minY)}`);
  check("登って上の壁へ掛け直しながら煙突を登れる",
    chains >= 1 && y0 - minY >= 620,
    `rise=${Math.round(y0 - minY)} chains=${chains}`);
}

// ---- 案内広場で遊んで覚える: 掛ける・振れる・離れる ----
{
  const g: any = makeGame(ALL_TECHS);
  place(g, 800, 700, 0);
  const attached = g.tryRope() && !!g.ropeAnchor;
  const x0 = g.px;
  let maxDx = 0;
  for (let i = 0; i < 120; i++) {
    step(g, { right: g.vx >= 0, left: g.vx < 0 });
    maxDx = Math.max(maxDx, Math.abs(g.px - x0));
  }
  g.ropeCdUntil = 0;
  const released = g.tryRope() && !g.ropeAnchor;
  console.log(`案内広場: attached=${attached} swingDx=${Math.round(maxDx)} released=${released}`);
  check("案内広場でロープを掛けて振れて離れられる",
    attached && maxDx >= 120 && released, `dx=${Math.round(maxDx)}`);
}

// ---- 技ゲート両方向 ----
{
  for (const [label, techs, off] of [
    ["ロープなし", ["double", "triple", "dash", "glide"], []],
    ["ロープ技OFF", ALL_TECHS, ["rope"]],
  ] as const) {
    const g: any = makeGame([...techs], [...off]);
    under(g, chimney, 430);
    check(`${label}では煙突の壁に掛からない`,
      g.tryRope() === false && !g.ropeAnchor, "");
  }
  const g: any = makeGame(ALL_TECHS);
  under(g, chimney, 430);
  g.tryRope();
  const y0 = g.py;
  let minY = g.py;
  for (let i = 0; i < 360; i++) {
    if (g.ropeAnchor && g.ropeLen <= 150) { g.ropeCdUntil = 0; g.tryRope(); }
    step(g, { jump: true }); minY = Math.min(minY, g.py);
  }
  check("購入済み・技ONでは煙突を登り切れる",
    y0 - minY >= 110, `rise=${Math.round(y0 - minY)}`);
}
{
  // ロープだけ（転生直後の記憶）で1階の門を越えられない:
  // 案内広場で掛けて登って跳んで離れるを繰り返しても
  // 高さ800px（次の階への棚）へ届かない
  const g: any = makeGame(["rope"]);
  place(g, 800, 700, 0);
  let maxH = 0;
  for (let i = 0; i < 60 * 8; i++) {
    const h = 700 - (g.py + 44);
    maxH = Math.max(maxH, h);
    if (!g.ropeAnchor) {
      g.ropeCdUntil = 0;
      if (!g.tryRope()) step(g, { jump: g.grounded });
      else step(g, { jump: true });
    } else if (g.ropeLen <= 70) {
      step(g, {}); // ↑を離す
      step(g, { jump: true, right: true }); // 跳んで離れる
    } else step(g, { jump: true });
  }
  console.log(`ロープだけ1階: 最大高さ${Math.round(maxH)}px`);
  check("ロープだけでは1階の門（高さ800px）へ届かない",
    maxH < 800, `maxH=${Math.round(maxH)}`);
}
finish();
