// マップ隅々見直し・扉移動の残骸・登りでその階の技
// (2026-12-27, SPEC-2026-12-24.2, packet
// main-map-fullscreen-door-climb-2026-12-27)。
// ユーザー判定「完全にマップを隅々まで実画面でしっかり
// 見直して」「最初の扉で移動しようとしていた残骸なども
// だよ」「上の階へ登るアスレが全く面白くない／その階で
// 使う身体能力強化を使わせろ」への是正を直接assertする。
//
// 是正前実測 (2026-12-27, 本sim初回実行):
//   扉移動の残骸: 型・定数・移動先・施錠・地図スポット
//   種別に残存。登り分岐棚が技なしの迂回路として残存。
//   屋根から上の登り棚は上昇130〜180pxの通常ジャンプ
//   棚並びで、その階の技が中心になっていない。
//   ロープの角への掛かりは壁の向こうの角を選べる。
// 是正後: 残骸0件、分岐迂回0件、各階登りの屋根から上は
// その階の技が必須の動きだけで構成され、実キーで登り
// 切れ、対象技OFFでは屋根から上へ進めない。
//
//   bun sim/main-map-fullscreen-door-climb-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const src = fs.readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const app = fs.readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
};
const FLOOR_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide",
  5: "rope", 6: "rope",
};

// ---------- 扉移動の残骸0件 ----------
{
  const remnants: [string, boolean][] = [
    ["移動先座標の型", /toX\?:|toFloorY\?:/.test(src)],
    ["施錠扉の型", /opensWhenCleared|lockedHint/.test(src)],
    ["帰還扉の定数", src.includes("DOOR_RETURN_X")],
    ["移動先のずらし計算", src.includes("destOff")],
    ["地図スポットの扉・探索種別",
      /"workshop" \| "door" \| "explore"/.test(src) ||
      /"workshop" \| "door" \| "explore"/.test(app)],
    ["扉移動の分岐", src.includes("doorLocked")],
  ];
  for (const [name, found] of remnants)
    check(`扉残骸: ${name}が残っていない`, !found,
      found ? "残存" : "0件");
  const g: any = makeGame(ALL);
  const kinds = [...new Set(g.scene.doors.map((d: any) => d.kind))];
  const facility = ["shop", "trade", "wardrobe", "arena",
    "practice", "race", "play", "gamble", "guide"];
  check("扉残骸: 入口は遊び系施設だけ",
    kinds.every((k) => facility.includes(k as string)),
    `種類=${kinds.join(",")}`);
  const spots = g.miniSpots();
  check("扉残骸: 地図スポットは工房だけ",
    spots.length === 8 &&
      spots.every((s: any) => s.kind === "workshop"),
    `スポット=${spots.length}件`);
  check("撮影用一時コードが残っていない",
    !src.includes("__cgShot") && !app.includes("__cgShot") &&
      !src.includes("__cgGame") && !app.includes("__cgGame"),
    "一時フック0件");
}

// ---------- 登り分岐の迂回路0件 ----------
{
  const g: any = makeGame(ALL);
  check("登り分岐: 分岐棚の表が残っていない",
    G.CLIMB_BRANCHES === undefined &&
      !src.includes("climbBranchOf"),
    `CLIMB_BRANCHES=${typeof G.CLIMB_BRANCHES}`);
  // 報酬コインは登りの正規棚の上に残る
  for (let id = 1; id <= 6; id++) {
    const cache = g.scene.caches.find(
      (c: any) => c.id === `climb-branch-c${id}`);
    const F = FLOOR_Y(id);
    const onShelf = cache && g.scene.solids.some((s: any) =>
      cache.x >= s.x && cache.x <= s.x + s.w &&
      Math.abs((s.y) - (cache.y + 38)) < 4 &&
      s.y < F - 1062);
    check(`${id}F登り報酬: 正規の登り棚の上にある`,
      !!onShelf,
      cache ? `x=${Math.round(cache.x - OFF(id))} ` +
        `h=${Math.round(F - cache.y)}` : "なし");
  }
}

// ---------- 不要壁・埋没物・重複棚0件 ----------
{
  const g: any = makeGame(ALL);
  check("扉残骸: 扉移動を前提にした記述が残っていない",
    !/forward door|return door|move door/.test(src) &&
      !src.includes('a.phase === "door"'),
    "0件");
  // 登り天井は技を強制する3枚だけ (3F・4F・6F)
  const ceilings = g.scene.solids.filter(
    (x: any) => x.route === "登り" && x.kind === "brick");
  check("不要壁: 登りの天井は技区間の3枚だけ",
    ceilings.length === 3, `天井=${ceilings.length}枚`);
  // 登り棚が上の階の床スラブに埋まっていない:
  // h1610より上の棚は開口の柱の中にある
  let buried = 0, dup = 0;
  const seen = new Set<string>();
  for (let id = 1; id <= 6; id++) {
    const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
    const opening: [number, number] = id === 1
      ? [-780, -620] : [1020, 1180];
    for (const sh of def.shelves) {
      const key = `${id}:${sh.x}:${sh.h}:${sh.w}`;
      if (seen.has(key)) dup++;
      seen.add(key);
      if (sh.h > 1610 &&
          (sh.x + sh.w <= opening[0] || sh.x >= opening[1]))
        buried++;
    }
  }
  check("埋没物: 登り棚が床スラブに埋まっていない",
    buried === 0, `埋没=${buried}件`);
  check("重複棚: 登り棚に重複がない", dup === 0,
    `重複=${dup}件`);
  let cacheInside = 0;
  for (const c of g.scene.caches)
    if (g.scene.solids.some((x: any) =>
      c.x > x.x + 2 && c.x < x.x + x.w - 2 &&
      c.y > x.y + 2 && c.y < x.y + x.h - 2))
      cacheInside++;
  check("埋没物: 隠しコインが地形の中に埋まっていない",
    cacheInside === 0,
    `埋没=${cacheInside}件/${g.scene.caches.length}件`);
}

// ---------- 屋根から上の登りはその階の技の動きだけ ----------
// 経由点のうち屋根 (h1062) から上の区間を数える。各区間は
// その階の技でしか越えられない形でなければならない:
//  1F 二段: 上昇210px超 (通常187・装備最大202を上回る)
//  2F 三段: 上昇380px超 (二段346・装備最大374を上回る)
//  3F ダッシュ: ダッシュ印の平らな横断か上昇380px超
//  4F 滑空: 滑空印の横断か上昇380px超
//  5F ロープ: ロープ印か上昇520px超 (三段505を上回る)
//  6F 卒業: ダッシュ・滑空・ロープ印か上昇380px超
// 最後の開口から上の階の床への一歩 (上昇200px以下) だけは
// 到達の締めとして通常の跳躍を許す。
{
  const table: Record<string, unknown> = {};
  for (let id = 1; id <= 6; id++) {
    const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
    const route = def.route as [number, number, string?][];
    const roofIdx = id === 1
      ? route.findIndex((wp) => wp[1] >= 1150)
      : id === 5
        ? route.findIndex((wp) => wp[1] === 1480 && wp[0] === 1020)
        : route.findIndex((wp) => wp[1] === 1062);
    const segs: string[] = [];
    let plain = 0, techSegs = 0;
    for (let i = roofIdx; i < route.length - 1; i++) {
      const a = route[i] as [number, number, string?];
      const b = route[i + 1] as [number, number, string?];
      const rise = b[1] - a[1];
      const gap = Math.abs(b[0] - a[0]);
      const tag = b[2] ?? "";
      const last = i === route.length - 2;
      let tech = false;
      if (id === 1) tech = rise > 210;
      else if (id === 2) tech = rise > 380;
      else if (id === 3)
        tech = tag === "dash" || rise > 380;
      else if (id === 4)
        tech = tag === "glide" || tag === "glide4" ||
          rise > 380;
      else if (id === 5)
        tech = tag === "rope" || rise > 520;
      else
        tech = ["dash", "glide", "rope"].includes(tag) ||
          rise > 380;
      segs.push(`${a[1]}->${b[1]}(上昇${rise} 横${gap}` +
        `${tag ? " " + tag : ""})`);
      if (tech) techSegs++;
      else if (!(last && rise <= 200 && rise > 0)) plain++;
    }
    table[`${id}F`] = { tech: FLOOR_TECH[id], segs, plain };
    check(`${id}F登り: 屋根から上は${FLOOR_TECH[id]}の動きだけ`,
      plain === 0 && techSegs >= 2,
      `技区間=${techSegs} 通常区間=${plain} ${segs.join(" ")}`);
  }
  console.log("登り区間表", JSON.stringify(table));
}

// ---------- ロープは壁の向こうの角へ掛からない ----------
{
  // 1F結界の東壁 (local x1616..1638) の西側から、壁の
  // 向こうの探索棚の角を狙う。掛け先が壁を越えたら貫通。
  const g: any = makeGame(ALL);
  const F = 700, off = OFF(1);
  let crossed = 0, tried = 0;
  for (const h of [120, 300, 520, 760, 1000]) {
    for (const cx of [1450, 1520, 1580]) {
      g.px = off + cx - 17; g.py = F - h - 44;
      g.vx = 0; g.vy = 0; g.grounded = false; g.facing = 1;
      g.districtId = 1; g.ropeAnchor = null; g.ropeCdUntil = 0;
      for (const ang of [-0.95, -0.72, -0.45, -0.2]) {
        tried++;
        const t = g.ropeTarget(ang);
        if (t) {
          // 結界東壁 x1616..1638, h0..1062 の内部を
          // 線分が通ったら貫通 (壁の上を越えるのは正当)
          const ax = cx, ay = h;
          const bx = t.x - off, by = F - t.y;
          let t0 = 0, t1 = 1, hit = true;
          for (const [a, b, lo, hi] of [
            [ax, bx, 1618, 1636], [ay, by, 2, 1060]] as
            [number, number, number, number][]) {
            if (Math.abs(b - a) < 1e-9) {
              if (a <= lo || a >= hi) hit = false;
            } else {
              let ta = (lo - a) / (b - a);
              let tb = (hi - a) / (b - a);
              if (ta > tb) [ta, tb] = [tb, ta];
              t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
            }
          }
          if (hit && t1 > t0 && t0 < 0.98 && t1 > 0.02)
            crossed++;
        }
      }
    }
  }
  check("ロープ: 結界の壁を越えた先へ掛からない",
    crossed === 0, `試行=${tried} 貫通=${crossed}`);
}

// ---------- 実キー登攀と対象技OFF ----------
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor),
    h: () => F - (g.py + 44) };
}
// 経由点を実キーで辿る汎用パイロット (camera-upper simと
// 同じ操作系に、真上ロープと天井下の滑空を合わせた)
function pilot(g: any, floor: number,
  route: [number, number, string?][],
  seconds = 90) {
  const p = { cx: () => g.px + 17 - OFF(floor),
    h: () => FLOOR_Y(floor) - (g.py + 44) };
  let wi = 0, held = false, dashedWi = -1, glideAttempt = 0, wasGroundedHigh = false, glideRun = false;
  let lastProgressFrame = 0, bestWi = 0, maxH = 0, wasAnchored = false;
  const maxFrames = 60 * seconds;
  for (let i = 0; i < maxFrames; i++) {
    // 経由点の到達判定と、落下時の戻り
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
      if (wp[2] === "chimney5" && p.h() > wp[1] + 60 &&
          Math.abs(p.cx() - wp[0]) < 90) { wi += 1; continue; }
      if (wp[2] === "spring") {
        if (p.h() > wp[1] + 80) { wi += 1; continue; }
        break;
      }
      if (g.grounded &&
          ((Math.abs(p.cx() - wp[0]) < 55 && Math.abs(p.h() - wp[1]) < 80) ||
           (Math.abs(p.h() - wp[1]) < 35 && Math.abs(p.cx() - wp[0]) < 230) ||
           (p.h() > wp[1] - 60 && Math.abs(p.cx() - wp[0]) < 130))) wi += 1;
      else break;
    }
    if (wi > bestWi) { bestWi = wi; lastProgressFrame = i; }
    if (g.grounded && wi > 0) {
      const prev = route[wi - 1] as [number, number];
      if (p.h() < prev[1] - 170 ||
          (Math.abs(p.cx() - prev[0]) > 260 && p.h() <= prev[1] + 10 &&
           (route[wi] as [number, number])[1] > p.h() + 200))
        wi -= 1;
    }
    maxH = Math.max(maxH, p.h());
    if (g.grounded && p.h() >= 1920)
      return { ok: true, sec: i / 60, maxH, wi };
    const wp = route[Math.min(wi, route.length - 1)] as [number, number, string?];
    const dx = wp[0] - p.cx(), dh = wp[1] - p.h();
    if (g.grounded && (dx > 560 || p.cx() < wp[0] - 340)) dashedWi = -1;
    let jump = false, dash = false, attack = false, down = false;
    let left = dx < -10, right = dx > 10;
    if (dh > 200 && p.cx() > wp[0] + 20) right = false;
    const mode = wp[2] ?? "";
    if ((mode === "dash" || mode === "dashjump") && g.grounded && dx > 60 && dx < 560 && dashedWi !== wi) {
      dash = true; dashedWi = wi;
    }
    // ダッシュの終わり際で跳んで棘床を越え切る
    if (mode === "dashjump" && g.dashTime > 0 && g.dashTime < 0.2 && g.grounded)
      jump = true;
    if (mode === "blocktop" && !g.grounded && p.h() < wp[1] - 30) {
      // ブロック上面の中心へ寄せる (2026-12-26: 壁キックの
      // 救済に頼らず上面へ着地する操作)
      left = dx < -10; right = dx > 10;
    }
    if (mode === "blocktop" && g.grounded && Math.abs(dx) < 48 && dh > 40) {
      // ブロック真下では頭を打つだけなので、横へ出てから跳ぶ
      left = true; right = false;
    }
    if (mode === "double") {
      left = dx < -10; right = dx > 10;
      if (g.grounded && dh > 45 &&
          (wp[1] <= 1500 || p.cx() < wp[0] + 420)) jump = true;
      else if (!g.grounded && dh > 24 && g.vy > -60 &&
          (wp[1] > 1500 ? p.cx() < wp[0] + 80 : p.cx() < wp[0] + 280 || dh < 140) &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    }
    if (mode === "pillar5") {
      left = dx < -10; right = dx > 10;
      if (g.grounded && dh > 45) jump = true;
      else if (g.gliding) { down = true; jump = false; }
      else if (!g.grounded && dh > 24 && g.vy > -60 &&
          p.cx() > 820 && g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150 && dh > 0) jump = true;
    }
    if (mode === "rope") {
      left = false; right = false; jump = true;
      if (!g.grounded && !g.ropeAnchor && g.vy > -80 &&
          p.h() < wp[1] - 40)
        attack = i % 6 === 0;
      if (g.ropeAnchor &&
          (g.ropeLen <= 90 || p.h() > wp[1] - 95))
        attack = i % 6 === 3;
      if (!g.grounded && !g.ropeAnchor && p.h() > wp[1] + 20) {
        right = dx > 10; left = dx < -40; jump = false; down = true;
      }
    }
    if (g.ropeAnchor && mode !== "rope" && mode !== "chimney5" &&
        mode !== "chimney6")
      attack = i % 6 === 0;
    if ((mode === "rope" || mode === "chimney5") &&
        wasAnchored && !g.ropeAnchor)
      jump = !held;
    wasAnchored = !!g.ropeAnchor;
    if (mode === "chimney5" || mode === "chimney6") {
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 80 && p.h() < wp[1] - 120) { attack = true; jump = false; }
        // ロープ上端では離して押し直し、棚へ跳び移る
        // (2026-12-26: 押し続けの壁キック救済はもうない)
        else if (p.h() > wp[1] - 90) jump = !held;
      } else if (g.grounded && p.h() < wp[1] - 60) jump = true;
      else if (!g.grounded && g.vy > -80) attack = true;
    }
    if (mode === "glide" && g.grounded && p.h() > 1400) {
      right = true; left = false; jump = false;
    } else if (mode === "glide" && g.gliding) {
      if (p.cx() < 800) { down = g.vy < 380; right = true; left = false; }
      else jump = true;
    } else if (mode === "glide" && !g.grounded) {
      right = true; left = false;
      if (g.vy > 60) jump = !held;
    }
    if (mode === "glide4") {
      // 失敗したら次の試行で空中ジャンプ位置・潜る深さ・
      // 張り上がる位置を変える（実プレイの試行錯誤と同じ）
      if (p.h() < 600) { wasGroundedHigh = false; glideRun = false; }
      if (g.grounded && p.h() > 1000 && !wasGroundedHigh && i > 400)
        glideAttempt += 1;
      if (g.grounded && p.h() > 1000) wasGroundedHigh = true;
      const airAt = [60, 100, 140][glideAttempt % 3] as number;
      const diveTo = [460, 420, 380, 340][glideAttempt % 4] as number;
      const flareAt = [430, 380, 340][Math.floor(glideAttempt / 4) % 3] as number;
      if (g.grounded && p.h() > 1000) jump = false;
      else if (g.grounded && p.h() < 1000) jump = true;
      else if (!g.grounded && !g.gliding && g.vy < -60) jump = true;
      else if (!g.grounded && !g.gliding && p.cx() > airAt &&
          g.vy > 120 && g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 140) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 520 && p.h() > diveTo) {
          // 東へ潜り続ける (2026-12-26: 潜行中に西へ寄せると
          // 西側の棘棚へ落ちて勢いが消える)
          down = g.vy < 650;
          left = false;
          right = true;
        } else if (p.h() < 975) {
          // 東壁に触れたら離して押し直す: 三段使い切り後の
          // 壁キックで棚へ戻る (2026-12-26)。壁から離れて
          // いる間は押し続けて張り上がる。
          jump = p.cx() > 690 ? !held : true;
          left = p.cx() > 658; right = p.cx() < 638;
          // 張り上がり中に滑空ダッシュを重ねる
          if (p.cx() <= 690 && i % 16 === 0) dash = true;
        } else { down = true; right = p.cx() < 690; left = p.cx() > 720; }
      }
      if (!g.gliding) { left = false; right = true; }
      // 発射棚の西端から助走する
      if (g.grounded && p.h() > 1000 && !glideRun) {
        if (p.cx() > 70) { left = true; right = false; }
        else glideRun = true;
      }
    }
    if (mode === "glide5") {
      // 5Fコース: 雲棚960から東へ、ひれの下へ潜って
      // 着地棚900へ張り上がる（張り出しの間を縫う）
      right = true; left = false;
      if (g.grounded && p.h() > 930 && p.cx() > 855) jump = true;
      else if (!g.grounded && !g.gliding && g.vy > -40 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 160) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 1150) {
          down = p.h() > 380;
          left = p.cx() > 900 && p.h() > 600;
          right = !left;
        } else if (p.h() < 905) {
          const tx = p.h() < 430 || (p.h() >= 520 && p.h() < 630) ||
            p.h() >= 720 ? 1426 : 1402;
          jump = (p.cx() < 1330 && p.h() < 365) ||
            Math.abs(p.cx() - tx) < 12;
          left = p.cx() > tx + 6;
          right = p.cx() < tx - 6;
          if (tx === 1426 && p.cx() < 1414 && p.h() > 480 && p.h() < 600) {
            jump = false; down = true; left = false; right = true;
          }
          if (jump && Math.abs(p.cx() - tx) < 16 && g.dashCd <= 0)
            dash = true;
        } else {
          jump = p.h() < 900;
          right = p.cx() < 1480; left = p.cx() > 1520;
        }
      }
    }
    if (mode === "dashbed4") {
      // 低く跳んで空中ダッシュで棘床920..1340を渡る
      right = true; left = false;
      if (g.grounded && p.cx() > 872 && p.cx() < 905 && dashedWi !== wi)
        jump = true;
      else if (!g.grounded && dashedWi !== wi && p.cx() > 922) {
        dash = true; dashedWi = wi;
      }
      if (g.grounded && p.cx() < 700) dashedWi = -1;
    }
    if (mode === "lift4") {
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[4] ?? 0) + 1390)) < 2);
      const liftH = lift ? FLOOR_Y(4) - lift.cy : 0;
      if (p.h() > 700) { right = p.cx() < 1470; left = p.cx() > 1500; }
      else if (g.grounded && p.h() < 60) {
        right = p.cx() < 1460; left = p.cx() > 1500;
        if (liftH < 200 && p.cx() > 1400 && p.cx() < 1550) jump = true;
      } else if (!g.grounded && p.h() < 200 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 1500 && g.vx > -70;
        right = p.cx() < 1440 && g.vx < 70;
      }
    }
    if (mode === "lift5") {
      // リフトの西端に乗る（真ん中は棘棚の下で潰れる）
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[5] ?? 0) + 860)) < 2);
      const liftH = lift ? FLOOR_Y(5) - lift.cy : 0;
      if (g.grounded && p.h() < 60) {
        right = p.cx() < 845; left = p.cx() > 875;
        if (liftH < 230 && p.cx() > 815 && p.cx() < 895) jump = true;
      } else if (!g.grounded && p.h() < liftH - 15 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (!g.grounded && p.h() < 400) {
        left = p.cx() > 868; right = p.cx() < 842;
      }
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 862 && g.vx > -60;
        right = p.cx() < 848 && g.vx < 60;
      }
    }
    if (mode === "lift" && g.standingMover) {
      // 動く棚に乗ったら上がり切るまで立つ
      left = false; right = false;
    }
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && (dx < -10 || Math.abs(g.vx) > 200)) &&
        mode !== "spring" && mode !== "dashbed4" && mode !== "lift5" &&
        mode !== "lift4" &&
        mode !== "glide5" && mode !== "glide4" && mode !== "double" && mode !== "pillar5" &&
        !(mode === "lift" && g.standingMover) &&
        !(mode === "blocktop" && Math.abs(dx) < 48)) jump = true;
    else if (!g.grounded && !g.gliding && dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax && mode !== "glide4" && mode !== "glide5" && mode !== "double" && mode !== "pillar5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4")
      jump = !held;
    // 空中ジャンプを使い切って落ち始めたら押し直す
    // (2026-12-26): 壁に触れていれば壁キック、滑空が
    // あれば翼が開く。滑空中は押し続けて張り上がる。
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax && mode !== "glide4" &&
        mode !== "glide5" && mode !== "dashbed4" &&
        mode !== "lift5" && mode !== "lift4" &&
        mode !== "rope" && mode !== "chimney5" &&
        mode !== "chimney6" && mode !== "glide")
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0 &&
        mode !== "glide4" && mode !== "glide5" &&
        mode !== "dashbed4" && mode !== "lift5" && mode !== "lift4") jump = true;
    held = jump;
    step(g, { left, right, jump, dash, attack, down });
    if (process.env.SIM_TRACE && String(floor) === process.env.SIM_TRACE && i % 20 === 0)
      console.error("trace", i, Math.round(p.cx()), Math.round(p.h()),
        "vy", Math.round(g.vy), "gr", g.grounded, "wi", wi,
        "rope", g.ropeAnchor ? [Math.round(g.ropeAnchor.x - OFF(floor)), Math.round(FLOOR_Y(floor) - g.ropeAnchor.y), Math.round(g.ropeLen)] : null,
        "glide", g.gliding, "airJ", g.airJumps);
    if (i - lastProgressFrame > 60 * 45)
      return { ok: false, sec: i / 60, maxH, wi, detail: `停滞 cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length} target=${JSON.stringify(wp)} grounded=${g.grounded}` };
  }
  return { ok: false, sec: seconds, maxH, wi, detail: `時間切れ cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}` };
}

// 工房の地面（開始位置）から登り入口までの接近路。
// ブロック上→画廊285→各階の入口棚。

// ---------- 全階: 工房地面から次階の床まで実キーで登る ----------

const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620],
    [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};
for (let id = 1; id <= 6; id++) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route);
  console.log(`${id}F登り実キー`, JSON.stringify({
    ok: r.ok, sec: Math.round(r.sec * 10) / 10,
    maxH: Math.round(r.maxH), detail: r.detail ?? "" }));
  check(`${id}F登り: その階の技で実キーで次階へ登り切れる`,
    r.ok, r.detail ?? `${Math.round(r.sec * 10) / 10}秒`);
}
// 対象技OFF: 屋根の上から始めても次階へ進めない
for (let id = 1; id <= 6; id++) {
  const tech = FLOOR_TECH[id] as string;
  const g: any = makeGame(CLIMB_TECHS[id] as string[], [tech]);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
  const route = def.route as [number, number, string?][];
  const roofIdx = id === 1
    ? route.findIndex((wp) => wp[1] >= 1150)
    : id === 5
      ? route.findIndex((wp) => wp[0] === 700 && wp[1] === 1480)
      : route.findIndex((wp) => wp[1] === 1062);
  const start = route[roofIdx] as [number, number];
  place(g, id, start[0], start[1]);
  const r = pilot(g, id, route.slice(roofIdx), 40);
  console.log(`${id}F登り${tech}OFF`, JSON.stringify({
    ok: r.ok, maxH: Math.round(r.maxH) }));
  check(`${id}F登り: ${tech}OFFでは屋根から上を登り切れない`,
    !r.ok, `最高到達h=${Math.round(r.maxH)}`);
}

// 頂上から秘回廊への登りも実キーで登り切れる
{
  const g: any = makeGame(ALL);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, 8, 700, 0);
  const route: [number, number, string?][] = [
    [930, 390], [1080, 780], [1000, 1170],
    [1100, 1710, "rope"], [1100, 1950]];
  const r = pilot(g, 8, route, 60);
  console.log("頂上登り実キー", JSON.stringify({
    ok: r.ok, sec: Math.round(r.sec * 10) / 10,
    maxH: Math.round(r.maxH), detail: r.detail ?? "" }));
  check("頂上登り: 秘回廊へ実キーで登り切れる", r.ok,
    r.detail ?? `${Math.round(r.sec * 10) / 10}秒`);
}

coreRegression();
finish();
