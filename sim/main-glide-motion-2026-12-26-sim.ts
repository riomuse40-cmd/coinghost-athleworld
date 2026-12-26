// 滑空の上昇と下降でモーションを分ける (2026-12-26,
// SPEC-2026-12-24.2)。上昇中は体を起こし気味に手足と翼を
// 下へ押し下げ、下降中は体を前へ倒し手足と翼を後ろへ流し、
// 垂直速度に応じてなめらかに連続切り替えする（跳び・揺れ
// なし）。低画質でも姿勢差は残す。滑空の物理（↓急降下・
// ↑上昇・勢い変換・滑空ダッシュ上下・到達距離・上昇量）と
// 三段ジャンプが残る間は滑空を開かない条件は不変。
//
//   bun sim/main-glide-motion-2026-12-26-sim.ts
import {
  check, finish, makeGame, step, place, coreRegression, ALL_TECHS, G,
} from "./main-slice-harness.ts";

const FIELD = { x: 3360 + 10000, floorY: 700 };
const altOf = (g: any) => FIELD.floorY - (g.py + 44);

function openGlideCruise() {
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1400);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  for (let f = 0; f < 45; f++) step(g, { right: true });
  return g;
}

// ---- (1) 姿勢パラメータ: 上昇と下降で全項目に差がある ----
const gp = G.glidePoseParams as
  | ((vy: number) => Record<string, number>) | undefined;
check("(1) glidePoseParamsが公開されている", typeof gp === "function",
  `typeof=${typeof gp}`);
if (gp) {
  const rise = gp(-650); // 滑空上昇中
  const cruise = gp(110); // 巡航（緩やかな下降）
  const dive = gp(820); // ↓急降下中
  console.log("上昇", JSON.stringify(rise));
  console.log("巡航", JSON.stringify(cruise));
  console.log("下降", JSON.stringify(dive));
  const keys = [
    "bodyTilt", "armFront", "armBack", "legFrontRot", "legBackRot",
    "legFrontLift", "legBackLift", "wingNearRot", "wingFarRot",
    "wingY", "tailRot", "tailY", "scarfRot", "clothFlow", "clothLift",
    "hatTilt", "hatLift", "flapAmp",
  ];
  const noDiff = keys.filter(
    (k) => Math.abs((rise[k] ?? 0) - (dive[k] ?? 0)) < 0.05);
  check("(1) 体の傾き・手足・翼・しっぽ等すべて上昇/下降で差がある",
    noDiff.length === 0, `差なし=${noDiff.join(",") || "なし"}`);
  // 上昇: 体は起き（傾き小）、前腕は下向き（cos>0で手が下）、
  // 脚は下へ押し下げ（回転小）、翼は下へ押し下げ（回転大）、
  // しっぽは下へ流れる（回転小）
  check("(1) 上昇の形: 体起こし・手足と翼を下へ・しっぽ下向き",
    rise.bodyTilt < cruise.bodyTilt &&
      Math.cos(rise.armFront) > 0.1 &&
      rise.legFrontRot < cruise.legFrontRot &&
      rise.wingNearRot > cruise.wingNearRot &&
      rise.tailRot < cruise.tailRot,
    `bodyTilt=${rise.bodyTilt.toFixed(2)} armFront=${rise.armFront.toFixed(2)} ` +
    `leg=${rise.legFrontRot.toFixed(2)} wing=${rise.wingNearRot.toFixed(2)} ` +
    `tail=${rise.tailRot.toFixed(2)}`);
  // 下降: 体は前へ倒れ、前腕は後ろへ流れ（手が後ろ=-sin<0）、
  // 脚は後ろへ流れ（回転大）、翼は後ろへ畳まれ（回転小）、
  // しっぽは上後ろへ流れる（回転大）
  check("(1) 下降の形: 体前倒し・手足と翼を後ろへ・しっぽ上後ろ",
    dive.bodyTilt > cruise.bodyTilt &&
      -Math.sin(dive.armFront) < -0.3 &&
      dive.legFrontRot > cruise.legFrontRot &&
      dive.wingNearRot < cruise.wingNearRot &&
      dive.tailRot > cruise.tailRot,
    `bodyTilt=${dive.bodyTilt.toFixed(2)} armFront=${dive.armFront.toFixed(2)} ` +
    `leg=${dive.legFrontRot.toFixed(2)} wing=${dive.wingNearRot.toFixed(2)} ` +
    `tail=${dive.tailRot.toFixed(2)}`);
  check("(1) 巡航は上昇と下降の間にある",
    cruise.bodyTilt > rise.bodyTilt &&
      cruise.bodyTilt < dive.bodyTilt &&
      cruise.armFront > rise.armFront &&
      cruise.armFront < dive.armFront,
    `cruise bodyTilt=${cruise.bodyTilt.toFixed(2)} armFront=${cruise.armFront.toFixed(2)}`);

  // ---- (2) 垂直速度への連続性: 跳びなし・単調 ----
  let maxStep = 0, monotone = true;
  let prev = gp(-1400);
  for (let vy = -1390; vy <= 2200; vy += 10) {
    const cur = gp(vy);
    for (const k of keys)
      maxStep = Math.max(maxStep,
        Math.abs((cur[k] ?? 0) - (prev[k] ?? 0)));
    if (cur.blend < prev.blend - 1e-9 ||
        cur.armFront < prev.armFront - 1e-9 ||
        cur.bodyTilt < prev.bodyTilt - 1e-9 ||
        cur.tailRot < prev.tailRot - 1e-9) monotone = false;
    prev = cur;
  }
  // 角度は0.06rad未満、px系（布・帽子）も0.15px未満/10px/s
  check("(2) vy 10px/s刻みで姿勢が跳ばない（最大変化が小さい）",
    maxStep < 0.15, `最大変化=${maxStep.toFixed(4)}`);
  check("(2) blend・腕・体の傾き・しっぽはvyに対して単調",
    monotone, `monotone=${monotone}`);
  check("(2) blendは-1..1に収まる",
    gp(-5000).blend >= -1 && gp(5000).blend <= 1 &&
      gp(-5000).blend < -0.99 && gp(5000).blend > 0.99,
    `blend(-5000)=${gp(-5000).blend.toFixed(3)} blend(5000)=${gp(5000).blend.toFixed(3)}`);
}

// ---- (3) 描画命令そのものが上昇/下降で変わる ----
// drawCharacterを記録用ctxで直接呼び、rotate/translate等の
// 命令列を比べる。是正前はvyを渡しても命令列が同一だった。
function drawCommands(blend: number, quality = "pretty") {
  const calls: string[] = [];
  const grad = { addColorStop() {} };
  const rec: any = new Proxy({}, {
    get(_t, p) {
      if (p === "measureText")
        return (s: string) => ({ width: String(s).length * 10 });
      if (p === "createLinearGradient" ||
          p === "createRadialGradient" || p === "createPattern")
        return () => grad;
      if (p === "canvas") return { width: 320, height: 320 };
      return (...a: any[]) => {
        calls.push(`${String(p)}(${a.map((v) =>
          typeof v === "number" ? v.toFixed(3) : String(v)).join(",")})`);
      };
    },
    set() { return true; },
  });
  const painter: any = Object.create(G.Game.prototype);
  painter.ctx = rec;
  painter.time = 0.4;
  painter.motionT = 0;
  painter.frameEma = 0.008;
  painter.save = { quality, skin: "akagitsune", hat: "cap", outfit: "cape" };
  painter.drawCharacter(
    63, 58, 1, 0, G.skinById("akagitsune"), "glide", true,
    "cap", "cape", false, blend,
  );
  return calls;
}
{
  const riseBlend = gp ? gp(-650).blend : -0.9;
  const diveBlend = gp ? gp(820).blend : 0.95;
  const riseCalls = drawCommands(riseBlend);
  const diveCalls = drawCommands(diveBlend);
  const diff = riseCalls.filter((c, i) => c !== diveCalls[i]).length;
  check("(3) 描画命令が上昇と下降で変わる（帽子・衣装込み）",
    diff >= 12,
    `命令数 上昇${riseCalls.length}/下降${diveCalls.length} 差分${diff}件`);
  const midCalls = drawCommands(gp ? gp(110).blend : 0.2);
  const midDiff = midCalls.filter((c, i) => c !== riseCalls[i]).length;
  check("(3) 巡航の描画も上昇と異なる", midDiff >= 8,
    `差分${midDiff}件`);
}

// ---- (4) 低画質でも上昇/下降の姿勢差が残る ----
// poseTransformの回転を画質ごとに直接測る。glidePitchは
// 物理がvyから決める値（0.42+vy*0.0011を-0.38..1.0に制限）。
for (const quality of ["performance", "light", "normal", "pretty"]) {
  const rots: number[] = [];
  for (const vy of [-650, 820]) {
    const g = makeGame(ALL_TECHS);
    g.save.quality = quality;
    g.facing = 1; g.motionT = 0; g.time = 0.4;
    g.gliding = true; g.grounded = false; g.vy = vy;
    g.frameEma = 0.008;
    g.glidePitch = Math.max(-0.38, Math.min(1.0, 0.42 + vy * 0.0011));
    rots.push(g.poseTransform("glide").rot);
  }
  check(`(4) ${quality}: 上昇と下降で体の回転が違う`,
    Math.abs(rots[1] - rots[0]) > 0.25,
    `上昇rot=${rots[0].toFixed(3)} 下降rot=${rots[1].toFixed(3)}`);
}

// ---- (5) 実入力: 滑空開始→下降→上昇→着地、物理は不変 ----
{
  // 巡航の到達距離（3秒）と高度低下
  const g = openGlideCruise();
  const x0 = g.px, alt0 = altOf(g);
  for (let f = 0; f < 120; f++) step(g, { right: true });
  const cruiseDist = g.px - x0;
  const cruiseDrop = alt0 - altOf(g);
  console.log(`巡航2秒 到達${cruiseDist.toFixed(1)}px 高度低下${cruiseDrop.toFixed(1)}px vy=${g.vy.toFixed(1)}`);
  check("(5) 巡航の到達距離と高度低下が是正前実測と一致",
    Math.abs(cruiseDist - 830.0) < 3 && Math.abs(cruiseDrop - 220.0) < 3 && g.gliding,
    `到達${cruiseDist.toFixed(1)}px 高度低下${cruiseDrop.toFixed(1)}px`);
}
{
  // ↓急降下→↑上昇（勢い変換）の上昇量
  const g = openGlideCruise();
  let vyMax = 0;
  for (let f = 0; f < 45; f++) {
    step(g, { right: true, down: true });
    vyMax = Math.max(vyMax, g.vy);
  }
  const altLow = altOf(g);
  let altMax = altLow, vyMin = 0;
  for (let f = 0; f < 120; f++) {
    step(g, { right: true, jump: true });
    altMax = Math.max(altMax, altOf(g));
    vyMin = Math.min(vyMin, g.vy);
  }
  const climb = altMax - altLow;
  console.log(`急降下 vyMax=${vyMax.toFixed(1)} 上昇量=${climb.toFixed(1)}px vyMin=${vyMin.toFixed(1)}`);
  check("(5) 急降下速度と上昇量が是正前実測と一致",
    Math.abs(vyMax - 820) < 5 && Math.abs(climb - 187.0) < 4 &&
      vyMin < -600,
    `vyMax=${vyMax.toFixed(1)} 上昇量=${climb.toFixed(1)}px vyMin=${vyMin.toFixed(1)}`);
}
{
  // 着地まで通る
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 500);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  const opened = g.gliding;
  let landed = false;
  for (let f = 0; f < 900 && !landed; f++) {
    step(g, { right: true, down: true });
    landed = g.grounded;
  }
  for (let f = 0; f < 5; f++) step(g, {}); // 着地で翼が畳まれる
  check("(5) 滑空を開いて下降し着地する（翼は畳まれる）",
    opened && landed && !g.gliding,
    `opened=${opened} landed=${landed} gliding=${g.gliding}`);
}
{
  // 滑空ダッシュ上下の移動量
  const up = openGlideCruise();
  const upAlt0 = altOf(up);
  let upMax = upAlt0, upMinVy = 0;
  for (let f = 0; f < 60; f++) {
    step(up, { right: true, jump: f >= 2, dash: f === 2 });
    upMax = Math.max(upMax, altOf(up));
    upMinVy = Math.min(upMinVy, up.vy);
  }
  const down = openGlideCruise();
  const downAlt0 = altOf(down);
  let downMin = downAlt0, downMaxVy = 0;
  for (let f = 0; f < 60; f++) {
    step(down, { right: true, down: f >= 2, dash: f === 2 });
    downMin = Math.min(downMin, altOf(down));
    downMaxVy = Math.max(downMaxVy, down.vy);
  }
  console.log(`滑空ダッシュ上 上昇${(upMax - upAlt0).toFixed(1)}px vyMin=${upMinVy.toFixed(1)} / 下 下降${(downAlt0 - downMin).toFixed(1)}px vyMax=${downMaxVy.toFixed(1)}`);
  // 上197.6px・下1074.3pxが現行実測 (2026-12-27)。
  // 下限だけでは下降の暴走を見逃すので両方向とも
  // 実測値との一致で固定する。
  check("(5) 滑空ダッシュ上下の移動量が実測と一致",
    Math.abs((upMax - upAlt0) - 197.6) < 4 &&
      Math.abs((downAlt0 - downMin) - 1074.3) < 4,
    `上${(upMax - upAlt0).toFixed(1)}px 下${(downAlt0 - downMin).toFixed(1)}px`);
}
{
  // 三段ジャンプが残る間は滑空を開かない
  const g = makeGame(ALL_TECHS);
  place(g, FIELD.x, FIELD.floorY, 1400);
  g.airJumps = 0;
  g.vy = 500;
  for (let f = 0; f < 12; f++)
    step(g, { right: true, jump: f === 2 });
  check("(5) 空中ジャンプが残る間は↑で滑空を開かない",
    !g.gliding && g.airJumps > 0,
    `gliding=${g.gliding} airJumps=${g.airJumps}/${g.airJumpMax}`);
}

coreRegression();
finish();
