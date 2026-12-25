// 壁キックを出しやすくする (SPEC-2026-12-24.2,
// 2026-12-24夕方の実プレイ判定「壁キックがとても難しい」)。
//
// 是正前の実測 (実移動処理の直接実行、10ms刻み、壁へ
// 380px/sで進みながら接触前後にジャンプ入力):
//   購入なし:       タップ/長押しとも -120〜+120ms 全て発動
//   二段ジャンプ所持: タップは -120〜+120ms 全て不発
//                     (空中ジャンプに食われる)、長押しでも
//                     発動は接触+100〜+340ms遅れ
//   滑空所持・空中ジャンプ使用済み: タップ全て不発
//                     (滑空が開いて食われる)
//   壁滑り落下中タップ (二段所持): 不発、左右とも
// つまり二段ジャンプを買った後、意図したタップでは
// 壁キックが一切出なかったのが「とても難しい」の実体。
//
// 2026-12-26更新 (ユーザー明示条件): 壁キックは三段
// ジャンプを使い切った後、壁接触中に空中でジャンプ
// キーを押し直したときだけ発動する。空中ジャンプ残り
// ありの押下は二段・三段として消費され、接触前の押下・
// 長押し・接触のみでは発動しない。高度上限・同じ壁面
// ロックは不変で壁上りと技ゲート迂回はできない。
//
//   bun sim/main-wallkick-ease-2026-12-25-sim.ts
import { check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const DT = 0.01; // 10ms刻み: オフセットが正確に置ける
function stepMs(g: any, inp: any = {}) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  g.update(DT);
  g.jumpPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
function tallWall(g: any) {
  return g.scene.solids.find(
    (s: any) => s.h >= 1500 && s.w <= 60 && !s.oneWay);
}
function setup(techs: string[], side: 1 | -1, airJumps = 0) {
  const g = makeGame(techs);
  const wall = tallWall(g);
  g.px = side > 0 ? wall.x - 34 - 150 : wall.x + wall.w + 150;
  g.py = wall.y + 300;
  g.vx = side * 380; g.vy = 200;
  g.grounded = false; g.airJumps = airJumps; g.airKicks = 0;
  g.airStartY = g.py;
  g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
  g.gliding = false; g.glideAuto = true; g.dashTime = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  return { g, wall };
}
function gap(g: any, wall: any, side: number) {
  return side > 0 ? wall.x - (g.px + 34) : g.px - (wall.x + wall.w);
}
// 接触 = 壁面まで12px以内に初めて入るステップ (入力なし)
function contactStep(techs: string[], side: 1 | -1, airJumps = 0) {
  const { g, wall } = setup(techs, side, airJumps);
  for (let f = 0; f < 200; f++) {
    stepMs(g, { right: side > 0, left: side < 0 });
    if (gap(g, wall, side) <= 12) return f;
  }
  return -1;
}
function trial(techs: string[], side: 1 | -1, offMs: number,
    hold: boolean, airJumps = 0) {
  const cs = contactStep(techs, side, airJumps);
  const { g } = setup(techs, side, airJumps);
  const pressAt = cs + offMs / 10;
  let kickAt = -1, kvx = 0, kvy = 0, glidingAtKick = false;
  for (let f = 0; f < cs + 60; f++) {
    const jump = hold ? f >= pressAt : f >= pressAt && f < pressAt + 3;
    stepMs(g, { right: side > 0, left: side < 0, jump });
    if (kickAt < 0 && g.airKicks > 0) {
      kickAt = f; kvx = g.vx; kvy = g.vy; glidingAtKick = g.gliding;
    }
  }
  return { cs, kickOffMs: kickAt >= 0 ? (kickAt - cs) * 10 : -9999,
    kvx, kvy, airJumps: g.airJumps, gliding: glidingAtKick };
}

// 購入なしで最初から使え、切替で無効化できない
{
  const g = makeGame([]);
  check("購入なし新規で壁キック有効・切替で無効化できない",
    g.techOn("wallkick") && g.toggleTech("wallkick") === true &&
      g.techOn("wallkick") && !g.save.techOff.includes("wallkick"),
    `techOn=${g.techOn("wallkick")}`);
}

// 接触前後±120ms: 発動するのは「空中ジャンプを使い
// 切っている (または未所持) かつ接触後に押し直した」
// 場合だけ。残りありでは空中ジャンプが消費される。
for (const [label, techs, spent] of [
  ["購入なし", [], 0],
  ["二段所持", ["double"], 0],
  ["三段所持", ["double", "triple"], 0],
  ["滑空所持・空中ジャンプ使用済み",
    ["double", "triple", "glide"], 2],
] as const) {
  for (const hold of [false, true]) {
    const rows: string[] = [];
    let ok = true;
    const maxAir = techs.includes("triple") ? 2
      : techs.includes("double") ? 1 : 0;
    for (const off of [-120, -60, 0, 60, 120]) {
      const r = trial([...techs], 1, off, hold, spent);
      const expectKick = spent >= maxAir && off >= 60;
      const fired = expectKick
        ? r.kickOffMs >= off - 10 && r.kickOffMs <= 140 &&
          r.kvx < -200 && r.kvy < -500 &&
          r.airJumps === spent && !r.gliding
        : r.kickOffMs === -9999 &&
          (spent < maxAir ? r.airJumps === spent + 1
            : r.airJumps === spent);
      ok = ok && fired;
      rows.push(`${off}ms→${r.kickOffMs}ms vx=${Math.round(r.kvx)} ` +
        `vy=${Math.round(r.kvy)} 空中J=${r.airJumps}`);
    }
    check(`右壁 ${label} ${hold ? "長押し" : "タップ"} 条件どおり発動/不発動`,
      ok, rows.join(" / "));
  }
}
// 左壁でも同じ (二段残りありは不発動で空中ジャンプ消費)
{
  const rows: string[] = [];
  let ok = true;
  for (const off of [-120, -60, 0, 60, 120]) {
    const r = trial(["double"], -1, off, false);
    ok = ok && r.kickOffMs === -9999 && r.airJumps === 1;
    rows.push(`${off}ms→${r.kickOffMs}ms vx=${Math.round(r.kvx)} ` +
      `vy=${Math.round(r.kvy)}`);
  }
  check("左壁 二段残りありタップは壁キックしない", ok, rows.join(" / "));
}

// 壁滑り落下中のタップ: 二段残りありは空中ジャンプ、
// 使い切り後は押し込み・無入力とも左右で壁キック
for (const side of [1, -1] as const) {
  for (const neutral of [false, true]) {
   for (const spent of [0, 1]) {
    const g = makeGame(["double"]);
    const wall = tallWall(g);
    g.px = side > 0 ? wall.x - 36 : wall.x + wall.w + 2;
    g.py = wall.y + 300; g.vx = 0; g.vy = 400;
    g.grounded = false; g.airJumps = spent; g.airKicks = 0;
    g.airStartY = g.py;
    g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
    g.gliding = false; g.dashTime = 0;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    const into = { right: side > 0, left: side < 0 };
    for (let f = 0; f < 30; f++) stepMs(g, neutral ? {} : into);
    const vySlide = g.vy;
    stepMs(g, { ...(neutral ? {} : into), jump: true });
    check(`壁滑り落下タップ ${side > 0 ? "右壁" : "左壁"}` +
        `${neutral ? "・無入力" : "・押し込み"}` +
        `${spent ? "・二段使用済み" : "・二段残り"}`,
      spent
        ? g.airKicks === 1 && Math.sign(g.vx) === -side &&
          Math.abs(g.vx) > 200 && g.vy < -500 && g.airJumps === 1
        : g.airKicks === 0 && g.airJumps === 1 && g.vy < -500,
      `滑りvy=${Math.round(vySlide)} vx=${Math.round(g.vx)} ` +
        `vy=${Math.round(g.vy)} 空中J=${g.airJumps}`);
   }
  }
}

// 壁から離れる向きの入力は空中ジャンプ優先のまま
// (壁際で離れる向きに跳ぶ登りルートを壊さない)
{
  const g = makeGame(["double"]);
  const wall = tallWall(g);
  g.px = wall.x - 36; g.py = wall.y + 300; g.vx = 0; g.vy = 200;
  g.grounded = false; g.airJumps = 0; g.airKicks = 0;
  g.airStartY = g.py;
  g.lastKickSol = null; g.lastKickLock = 0; g.wallCoyote = 0;
  g.gliding = false; g.dashTime = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  stepMs(g, { left: true, jump: true });
  check("壁から離れる向きのタップは二段ジャンプ優先",
    g.airJumps === 1 && g.airKicks === 0 && g.vy < -500,
    `空中J=${g.airJumps} kicks=${g.airKicks} vy=${Math.round(g.vy)}`);
}

// 同じ壁で繰り返し蹴っても到達高度は増え続けず、
// 地面へ落ちる (二段所持でタップ連打でも壁上り不可)。
// 星屑ロープなしの技ゲート迂回は既存techgate条件
// (core main) が引き続き担う。
for (const techs of [[], ["double", "triple", "dash", "glide"]]) {
  const g = makeGame(techs);
  const wall = tallWall(g);
  g.px = wall.x - 36; g.py = wall.y + 300;
  g.vx = 0; g.vy = 0; g.grounded = false; g.airJumps = 99;
  g.airStartY = g.py; g.airKicks = 0;
  g.lastKickSol = null; g.lastKickLock = 0;
  g.save.glideAuto = false; // 壁キック単体の高度を測る
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  const y0 = g.py;
  let minPy = g.py, maxKicks = 0;
  for (let f = 0; f < 60 * 15 && !g.grounded; f++) {
    step(g, { right: true, jump: f % 10 < 8 });
    minPy = Math.min(minPy, g.py);
    maxKicks = Math.max(maxKicks, g.airKicks);
  }
  check(`繰り返し蹴っても壁を登れない [${techs.join(",") || "購入なし"}]`,
    maxKicks >= 2 && y0 - minPy <= 160 && g.grounded && g.py > y0,
    `kicks=${maxKicks} gain=${Math.round(y0 - minPy)}px ` +
      `grounded=${g.grounded} endBelowStart=${g.py > y0}`);
}

coreRegression();
finish();
