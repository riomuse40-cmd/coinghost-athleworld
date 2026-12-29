// 全範囲検査27巡目 (2026-12-29): 技の実キー発動と姿勢。
// 5技（二段・三段・ダッシュ・滑空・星屑ロープ）＋壁キックを
// 実キー相当の入力で発動・不発動の両方向から全数確認する。
// 失点は3件: (1) 星屑ロープを振り子中にOFFにしても掛かった
// まま登り続けられた (2) 二段OFF・三段ONの空中ジャンプの
// 姿勢が二段のままだった (3) 地面から360px先の高い壁へ
// →+Fで何にも掛からなかった（射線は壁の上を過ぎ、角の
// フォールバックは狐と同じ高さの最近点しか見ていなかった）。
// 経済定数・価格・セーブ形式・カメラの見える範囲は不変。
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";

// 1. 技の総数・価格・経済定数
{
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("技は5つ（二段・三段・ダッシュ・滑空・星屑ロープ）",
    JSON.stringify(G.ABILITIES.map((a: any) => a.id)) ===
      JSON.stringify(["double", "triple", "dash", "glide", "rope"]),
    G.ABILITIES.map((a: any) => a.name).join("/"));
  check("技の素価格は不変",
    JSON.stringify(G.ABILITIES.map((a: any) => a.cost)) ===
      JSON.stringify([900000, 2650000, 3100000, 7200000, 10200000]),
    G.ABILITIES.map((a: any) => a.cost).join("/"));
  check("周回基礎27枚系列・影狐55%・祭壇3,000万×7/Lvは不変",
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000, clear.join("/"));
  const econOk = (c: number[], gh: number[]) =>
    JSON.stringify(c) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(gh) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]);
  check("壊した入力（基礎41・影狐率変更）を判定が赤にする",
    econOk(clear, ghost) &&
    !econOk([41, ...clear.slice(1)], ghost) &&
    !econOk(clear, [5, ...ghost.slice(1)]), "");
}

// 2. 二段・三段ジャンプ: 回数・姿勢・高さ・ON/OFF
{
  const airPresses = (techs: string[], off: string[]) => {
    const g: any = makeGame(techs, off);
    place(g, 13360, 700, 1400); g.vy = 300;
    const rec: string[] = [];
    for (let press = 0; press < 4; press++) {
      const before = g.airJumps;
      step(g, { jump: true });
      if (g.airJumps > before) rec.push(g.motionKind);
      for (let i = 0; i < 8; i++) step(g, {});
    }
    return rec;
  };
  const cases: [string[], string[], string[]][] = [
    [[], [], []],
    [["double"], [], ["double"]],
    [["double", "triple"], [], ["double", "triple"]],
    [["double", "triple"], ["double"], ["triple"]],
    [["double", "triple"], ["triple"], ["double"]],
    [["double", "triple"], ["double", "triple"], []],
    [["triple"], [], ["double", "triple"]],
  ];
  check("空中ジャンプの回数と姿勢（所持×ON/OFF全組合せ）",
    cases.every(([t, off, want]) =>
      JSON.stringify(airPresses(t, off)) === JSON.stringify(want)),
    cases.map(([t, off]) =>
      `${t.join("+") || "なし"}/${off.join("+") || "-"}:` +
      airPresses(t, off).join(",")).join(" "));
  // 長押しでは空中ジャンプを勝手に使わない
  const g: any = makeGame(ALL_TECHS);
  place(g, 10200, 700); g.grounded = true;
  let maxAir = 0;
  for (let f = 0; f < 120; f++) {
    step(g, { jump: true });
    maxAir = Math.max(maxAir, g.airJumps);
  }
  check("↑長押しでは二段・三段を勝手に使わない",
    maxAir === 0, `airJumps最大=${maxAir}`);
  const height = (techs: string[], presses: number[]) => {
    const gg: any = makeGame(techs);
    place(gg, 10200, 700); gg.grounded = true;
    let maxAlt = 0;
    for (let f = 0; f < 300; f++) {
      const press = presses.includes(f);
      step(gg, { jump: press || !presses.some((p) => f === p - 1) });
      maxAlt = Math.max(maxAlt, 700 - (gg.py + 44));
      if (f > 60 && gg.grounded) break;
    }
    return Math.round(maxAlt);
  };
  const hPlain = height([], [0]);
  const hDouble = height(["double"], [0, 34]);
  const hTriple = height(["double", "triple"], [0, 34, 66]);
  check("跳躍高さ 素187px・二段327px・三段468px",
    hPlain === 187 && hDouble === 327 && hTriple === 468,
    `${hPlain}/${hDouble}/${hTriple}px`);
  const heightOk = (a: number, b: number, c: number) =>
    a === 187 && b === 327 && c === 468;
  check("壊した入力（高さ改変）を判定が赤にする",
    heightOk(hPlain, hDouble, hTriple) &&
    !heightOk(187, 400, 468), "");
}

// 3. ダッシュ: 地上・空中1回・滑空中は繰り返し・OFF・未所持
{
  const g: any = makeGame(ALL_TECHS);
  place(g, 13360, 700); g.grounded = true;
  step(g, { right: true, dash: true });
  check("地上ダッシュが発動し姿勢がダッシュ",
    g.dashTime > 0.5 && g.vx >= 780 && g.motionKind === "dash",
    `dashTime=${g.dashTime.toFixed(2)} vx=${Math.round(g.vx)}`);
  const g2: any = makeGame(ALL_TECHS);
  place(g2, 13360, 700, 900);
  step(g2, { right: true, dash: true });
  const air1 = g2.dashTime > 0.5;
  for (let i = 0; i < 50; i++) step(g2, { right: true });
  step(g2, { right: true, dash: true });
  check("空中ダッシュは1回だけ（2回目は不発）",
    air1 && g2.dashTime <= 0, `2回目dashTime=${g2.dashTime.toFixed(2)}`);
  const g3: any = makeGame(ALL_TECHS, ["dash"]);
  place(g3, 13360, 700); g3.grounded = true;
  step(g3, { right: true, dash: true });
  const g4: any = makeGame([]);
  place(g4, 13360, 700); g4.grounded = true;
  step(g4, { right: true, dash: true });
  check("ダッシュOFF・未所持では不発",
    g3.dashTime <= 0 && g4.dashTime <= 0, "");
  const g5: any = makeGame(ALL_TECHS);
  place(g5, 13360, 700); g5.grounded = true;
  step(g5, { right: true, dash: true });
  g5.toggleTech("dash");
  check("ダッシュ中にOFFにすると止まる", g5.dashTime === 0, "");
  // 地上ダッシュの再発動間隔（押しっぱなし連打でも約0.55秒周期）
  const g6: any = makeGame(ALL_TECHS);
  place(g6, 10200, 700); g6.grounded = true;
  const fires: number[] = [];
  for (let f = 0; f < 180; f++) {
    const before = g6.dashTime;
    step(g6, { right: true, dash: f % 10 === 0 });
    if (g6.dashTime > 0.5 && before <= 0.5) fires.push(f);
  }
  check("地上ダッシュは間隔を置いて再発動できる",
    fires.length >= 4 &&
    fires.every((f, i) => i === 0 || f - (fires[i - 1] as number) >= 28),
    `発動f=${fires.join(",")}`);
}

// 4. 滑空: 開く条件・開かない条件・姿勢・ダッシュ＋上/下
{
  const g: any = makeGame(ALL_TECHS);
  place(g, 13360, 700); g.grounded = true;
  let opened = false;
  for (let i = 0; i < 180; i++) {
    step(g, { right: true, jump: true });
    opened ||= g.gliding;
  }
  check("↑長押しでは滑空は開かない", !opened, "");
  const g2: any = makeGame(ALL_TECHS);
  place(g2, 13360, 700, 1400); g2.airJumps = g2.airJumpMax; g2.vy = 500;
  step(g2, { right: true, jump: true });
  check("三段を使い切って落下中に↑で滑空が開く", g2.gliding === true, "");
  const g3: any = makeGame(ALL_TECHS);
  place(g3, 13360, 700, 1400); g3.vy = 500;
  step(g3, { right: true, jump: true });
  check("空中ジャンプが残る間は滑空でなく二段が出る",
    g3.gliding === false && g3.airJumps === 1 &&
    g3.motionKind === "double", "");
  const g4: any = makeGame(ALL_TECHS, ["glide"]);
  place(g4, 13360, 700, 1400); g4.airJumps = g4.airJumpMax; g4.vy = 500;
  step(g4, { right: true, jump: true });
  const g5: any = makeGame(ALL_TECHS);
  place(g5, 13360, 700, 1400); g5.airJumps = g5.airJumpMax; g5.vy = 500;
  step(g5, { right: true, jump: true });
  const wasGliding = g5.gliding;
  g5.toggleTech("glide");
  check("滑空OFFでは開かず、滑空中にOFFで畳む",
    g4.gliding === false && wasGliding && g5.gliding === false, "");
  const pose = (script: any) => {
    const gg: any = makeGame(ALL_TECHS);
    place(gg, 13360, 700, 1600); gg.airJumps = gg.airJumpMax; gg.vy = 500;
    step(gg, { right: true, jump: true });
    for (let i = 0; i < 30; i++) step(gg, { right: true, ...script });
    return { pitch: gg.glidePitch, vy: gg.vy };
  };
  const cruise = pose({}), dive = pose({ down: true });
  const flarePose = G.glidePoseParams(-650);
  const divePose = G.glidePoseParams(820);
  check("滑空の姿勢: 急降下は前倒し・上昇は起こし気味で分かれる",
    dive.pitch > cruise.pitch + 0.3 &&
    divePose.blend > 0.9 && flarePose.blend < -0.9 &&
    divePose.bodyTilt > flarePose.bodyTilt + 0.2,
    `pitch 巡航${cruise.pitch.toFixed(2)} 急降下${dive.pitch.toFixed(2)} ` +
    `blend 上昇${flarePose.blend.toFixed(2)} 下降${divePose.blend.toFixed(2)}`);
  const run = (script: (f: number) => any) => {
    const gg: any = makeGame(ALL_TECHS);
    place(gg, 13360, 700, 1400);
    gg.airJumps = gg.airJumpMax; gg.vy = 500;
    for (let f = 0; f < 30 && !gg.gliding; f++)
      step(gg, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(gg, { right: true });
    const alt0 = 700 - (gg.py + 44);
    let maxAlt = alt0, minAlt = alt0, minVy = 0, maxVy = 0;
    for (let f = 0; f < 60; f++) {
      step(gg, { right: true, ...script(f) });
      const alt = 700 - (gg.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
      minVy = Math.min(minVy, gg.vy);
      maxVy = Math.max(maxVy, gg.vy);
    }
    return { climb: maxAlt - alt0, drop: alt0 - minAlt, minVy, maxVy };
  };
  const up = run((f) => ({ dash: f === 2, jump: f >= 6 && f < 40 }));
  const none = run((f) => ({ dash: f === 2 }));
  const down = run((f) => ({ dash: f === 2, down: f >= 6 && f < 40 }));
  const tapUp = run((f) => ({ dash: f === 2, jump: f === 6 }));
  check("滑空ダッシュ＋上で上昇355px（なし0px）・タップでも同じ",
    Math.round(up.climb) === 355 && Math.round(none.climb) === 0 &&
    Math.round(tapUp.climb) === 355,
    `上昇 上${up.climb.toFixed(0)}px なし${none.climb.toFixed(0)}px ` +
    `タップ${tapUp.climb.toFixed(0)}px 最速${(-up.minVy).toFixed(0)}px/s`);
  check("滑空ダッシュ＋下で下降577px（なし48px）",
    Math.round(down.drop) === 577 && Math.round(none.drop) === 48,
    `下降 下${down.drop.toFixed(0)}px なし${none.drop.toFixed(0)}px ` +
    `最速${down.maxVy.toFixed(0)}px/s`);
  const glideOk = (u: number, d: number) => u > 300 && d > 500;
  check("壊した入力（上昇・下降なし）を判定が赤にする",
    glideOk(up.climb, down.drop) && !glideOk(0, 48), "");
}

// 5. 壁キック: 発動条件の両方向
{
  const wallSetup = (techs: string[], airJumps: number, gap = 6) => {
    const g: any = makeGame(techs);
    g.px = 6960 - gap - 34; g.py = 520; g.vx = 0; g.vy = 200;
    g.grounded = false; g.facing = 1; g.airJumps = airJumps;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    return g;
  };
  let g = wallSetup(ALL_TECHS, 2);
  step(g, { right: true, jump: true });
  check("壁キック: 三段使い切り＋壁接触＋↑押し直しで発動",
    g.airKicks === 1 && g.motionKind === "wallkick" &&
    g.vx < -200 && g.vy < -600,
    `vx=${Math.round(g.vx)} vy=${Math.round(g.vy)} 向きは入力追従=${g.facing}`);
  g = wallSetup(ALL_TECHS, 0);
  step(g, { right: true, jump: true });
  check("壁キック: 空中ジャンプが残る間は出ず二段が出る",
    g.airKicks === 0 && g.airJumps === 1 &&
    g.motionKind === "double", "");
  g = wallSetup(ALL_TECHS, 2);
  g.input = { left: false, right: true, down: false,
    jump: true, dash: false, attack: false };
  for (let i = 0; i < 30; i++) step(g, { right: true, jump: true });
  check("壁キック: ↑長押し・壁接触だけでは出ない",
    g.airKicks === 0, `airKicks=${g.airKicks}`);
  g = wallSetup([], 0);
  step(g, { right: true, jump: true });
  check("壁キック: 技なしでも最初から使える",
    g.airKicks === 1 && g.motionKind === "wallkick", "");
  g = wallSetup(ALL_TECHS, 2, 60);
  step(g, { right: true, jump: true });
  check("壁キック: 壁から離れていると出ない",
    g.airKicks === 0, "");
  g = wallSetup(ALL_TECHS, 2);
  g.py = 700 - 44; g.grounded = true;
  step(g, { right: true, jump: true });
  check("壁キック: 地上では通常ジャンプ",
    g.airKicks === 0 && g.motionKind === "jump", "");
  g = wallSetup(ALL_TECHS, 2);
  step(g, { right: true, jump: true });
  for (let i = 0; i < 10; i++) step(g, { right: true });
  g.px = 6960 - 6 - 34; g.vy = 200; g.vx = 0;
  step(g, { right: true, jump: true });
  check("壁キック: 同じ壁面では連続で蹴れない",
    g.airKicks === 1, `airKicks=${g.airKicks}`);
}

// 6. 星屑ロープ: 全ての面へ掛かる・OFF・画面が揺れない
{
  const target = (setup: (g: any) => void, inp: any) => {
    const g: any = makeGame(ALL_TECHS);
    setup(g);
    g.input = { left: false, right: false, down: false,
      jump: false, dash: false, attack: false, ...inp };
    return g.ropeTarget();
  };
  const wall = target((g) => { place(g, 6600, 700); g.grounded = true; },
    { right: true, jump: true });
  const wallSide = target((g) => { place(g, 6600, 700); g.grounded = true; },
    { right: true });
  const shelf = target((g) => {
    g.px = 2873 - 17; g.py = 240; g.grounded = false; g.vx = g.vy = 0;
  }, { jump: true });
  const building = target((g) => { place(g, 900, 700); g.grounded = true; },
    { right: true, jump: true });
  const block = target((g) => {
    g.px = 1712 - 17; g.py = 752; g.grounded = false; g.vx = g.vy = 0;
  }, { jump: true });
  const mover = target((g) => {
    g.px = 1560 - 17; g.py = -1495; g.grounded = false; g.vx = g.vy = 0;
  }, { jump: true });
  const fmt = (t: any) =>
    t ? `${Math.round(t.x)},${Math.round(t.y)}` : "なし";
  check("ロープは地形の壁へ掛かる（→↑・→だけの両方）",
    !!wall && wall.x === 6960 &&
    !!wallSide && wallSide.x === 6960 && wallSide.y === 400,
    `→↑=${fmt(wall)} →=${fmt(wallSide)}`);
  check("ロープは足場（棚の裏）へ掛かる",
    !!shelf && shelf.y === 242, fmt(shelf));
  check("ロープは建物（遊び広場の入口）へ掛かる",
    !!building && building.x === 958, fmt(building));
  check("ロープはブロックへ掛かる",
    !!block && block.y === 604, fmt(block));
  check("ロープは動く棚へ掛かる",
    !!mover && mover.x === 1560, fmt(mover));
  check("壊した入力（掛かり先なし）を判定が赤にする",
    [wall, shelf, building, block, mover].every(Boolean) &&
    ![wall, null].every(Boolean), "");
  // 発射・巻き取り・離れる・OFF
  const g: any = makeGame(ALL_TECHS);
  place(g, 6600, 700); g.grounded = true;
  g.input = { left: false, right: true, down: false,
    jump: true, dash: false, attack: false };
  g.tryFire();
  const anchored = !!g.ropeAnchor;
  const y0 = g.py;
  for (let i = 0; i < 90; i++) step(g, { jump: true });
  check("ロープ発射と↑巻き取りで登れる",
    anchored && !!g.ropeAnchor && g.py < y0 - 120,
    `dy=${Math.round(g.py - y0)}px len=${Math.round(g.ropeLen)}`);
  g.toggleTech("rope");
  check("ロープ中にOFFにすると離れる（勢いは残る）",
    g.ropeAnchor === null && g.techOn("rope") === false, "");
  const g2: any = makeGame(ALL_TECHS, ["rope"]);
  place(g2, 6600, 700); g2.grounded = true;
  g2.input = { left: false, right: true, down: false,
    jump: true, dash: false, attack: false };
  g2.tryFire();
  const g3: any = makeGame([]);
  place(g3, 6600, 700); g3.grounded = true;
  g3.input = { left: false, right: true, down: false,
    jump: true, dash: false, attack: false };
  g3.tryFire();
  check("ロープOFF・未所持では発射しない",
    g2.ropeAnchor === null && g3.ropeAnchor === null, "");
  // 画面全体が揺れない: カメラ移動は狐の移動＋上限以内、
  // 本編の揺れ量は0
  const g4: any = makeGame(ALL_TECHS);
  g4.cssW = 1280; g4.cssH = 800;
  place(g4, 6600, 700); g4.grounded = true;
  g4.frameDt = 1 / 60;
  for (let i = 0; i < 120; i++) g4.draw();
  g4.input = { left: false, right: true, down: false,
    jump: true, dash: false, attack: false };
  g4.tryFire();
  let maxExcess = 0;
  let pc = [g4.camX, g4.camY], pf = [g4.px, g4.py];
  for (let f = 0; f < 60 * 6; f++) {
    step(g4, { right: true, jump: f > 60 });
    g4.frameDt = 1 / 60; g4.draw();
    maxExcess = Math.max(maxExcess,
      Math.abs(g4.camX - pc[0]) - Math.abs(g4.px - pf[0]),
      Math.abs(g4.camY - pc[1]) - Math.abs(g4.py - pf[1]));
    pc = [g4.camX, g4.camY]; pf = [g4.px, g4.py];
  }
  check("ロープ中も画面全体は揺れない（カメラは狐＋12px/frame以内）",
    maxExcess <= 13.5 && g4.shake === 0,
    `最大超過=${maxExcess.toFixed(1)}px/frame shake=${g4.shake}`);
  // 結晶・点線なし
  const g5: any = makeGame(ALL_TECHS);
  check("結晶の掛け先一覧は空（地形そのものへ掛かる）",
    g5.ropeAnchors().length === 0, "");
}

// 7. 技ごとのON/OFF切替が全技で効く
{
  const g: any = makeGame(ALL_TECHS);
  const results: string[] = [];
  for (const id of ["double", "triple", "dash", "glide", "rope"]) {
    const before = g.techOn(id);
    g.toggleTech(id);
    const off = g.techOn(id);
    g.toggleTech(id);
    const back = g.techOn(id);
    results.push(`${id}:${before}->${off}->${back}`);
  }
  check("5技すべてON/OFF切替が効いて戻せる",
    results.every((r) => r.endsWith("true->false->true")),
    results.join(" "));
}

coreRegression();
finish();
