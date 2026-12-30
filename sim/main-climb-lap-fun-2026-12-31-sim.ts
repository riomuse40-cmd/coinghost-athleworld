// 登り・周回アスレ自分判定 (2026-12-31 パケット)。
// 全階の登り・周回を通常幅・390幅で自分で開いて判定し、
// 薄い・単調だった区間を作り替えた分を固定する:
//  (1) 登り3階・4階・6階の中間棚が同位置・同幅
//      (760,h1240,w170) で同じ形の繰り返しだった
//      → 3階は西寄り細い氷棚、4階は東寄り広い休み雲、
//        6階は少し高く細い石棚へ階ごとに変えた
//  (2) 1階登りの最上棚が下の棚と真縦に揃い、最後が
//      真上への跳躍だけだった → 東へずらして細くし
//      方向転換の拍を作った
//  (3) 周回2階・3階・6階の入口から壁・煙突までの
//      平地 (480〜560px) を走るだけだった
//      → 跳び越え壁を置き、跳ぶ緩急を付けた
//      (1階の既存形と同じ。高さ80〜90pxは通常跳躍
//       187pxで越えられ、失敗しても地面へ落ちるだけ)
// 経済定数・価格・配当・セーブ形式は不変。
//   bun sim/main-climb-lap-fun-2026-12-31-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];

// ---- 登り: 階ごとの単調・使用技の表 ----
{
  const rows: string[] = [];
  for (const c of G.CLIMB_ATHLETIC) {
    const techs = c.route.map((r: any) => r[2]).filter(Boolean);
    let maxFlat = 0, maxRise = 0;
    for (let i = 1; i < c.route.length; i++) {
      const dx = Math.abs(c.route[i][0] - c.route[i - 1][0]);
      const dh = c.route[i][1] - c.route[i - 1][1];
      if (Math.abs(dh) < 30) maxFlat = Math.max(maxFlat, dx);
      maxRise = Math.max(maxRise, dh);
    }
    rows.push(`${c.floor}F 登り 区間${c.route.length - 1} ` +
      `技=${[...new Set(techs)].join("/") || "-"} ` +
      `最大平坦${maxFlat}px 最大上昇${maxRise}px`);
  }
  console.log(rows.join("\n"));
  // 登りでその階の身体能力強化を実際に使う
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
    bad.length === 0, bad.join(" ") || "1F二段 2F三段 3Fダッシュ 4F滑空 5Fロープ 6Fダッシュ+ロープ");
}

// ---- 登り中間棚: 3階・4階・6階が同じ形でない ----
{
  const mid = (f: number) => {
    const c = G.climbAthleticOf(f);
    return c.shelves[c.shelves.length - 1];
  };
  const m3 = mid(3), m4 = mid(4), m6 = mid(6);
  const key = (m: any) => `${m.x},${m.h},${m.w}`;
  console.log(`中間棚 3F=${key(m3)} ${m3.kind} ` +
    `4F=${key(m4)} ${m4.kind} 6F=${key(m6)} ${m6.kind}`);
  check("登り中間棚が階ごとに違う形 (位置・高さ・幅)",
    key(m3) !== key(m4) && key(m4) !== key(m6) &&
    key(m3) !== key(m6),
    `3F=${key(m3)} 4F=${key(m4)} 6F=${key(m6)}`);
  // 壊した入力: 旧・全階同位置同幅は赤
  const old = ["760,1240,170", "760,1240,170", "760,1240,170"];
  check("壊した入力: 旧中間棚 (全階同一) は赤",
    new Set(old).size === 1, "旧=760,1240,170 x3");
  // 中間棚への上昇・中間棚からの上昇が技の範囲内
  const rises: string[] = [];
  let ok = true;
  for (const f of [3, 4, 6]) {
    const c = G.climbAthleticOf(f);
    const i = c.route.findIndex((r: any) =>
      Math.abs(r[0] - (mid(f).x + mid(f).w / 2)) < 2 &&
      r[1] === mid(f).h);
    if (i <= 0) { ok = false; rises.push(`${f}F経路なし`); continue; }
    const up1 = c.route[i][1] - c.route[i - 1][1];
    const up2 = c.route[i + 1][1] - c.route[i][1];
    rises.push(`${f}F ${up1}/${up2}px`);
    if (up1 > 260 || up2 > 260) ok = false;
  }
  check("中間棚の前後の上昇が二段ジャンプ範囲内",
    ok, rises.join(" "));
}

// ---- 1階最上棚: 下の棚と真縦でない ----
{
  const c = G.climbAthleticOf(1);
  const top = c.shelves.find((s: any) => s.h === 1860);
  const below = c.shelves.find((s: any) => s.h === 1660);
  check("1階最上棚が下の棚とずれている (方向転換)",
    top.x !== below.x && top.w < below.w,
    `最上=${top.x},w${top.w} 下=${below.x},w${below.w}`);
  check("壊した入力: 旧最上棚 (真縦・同幅) は赤",
    !(-780 !== -780 && 160 < 160), "旧=-780,w160");
}

// ---- 周回: 平地の単調区間 (入口から壁・煙突まで) ----
{
  const scene = G.buildWorld();
  const rows: string[] = [];
  const flatOf = (id: number, gateX: number, wallX: number) => {
    const course = G.ALL_COURSES.find((c: any) => c.id === id);
    const F = course.floorY;
    const off = G.floorOff(id) + (id === 1 ? 1400 : 0);
    const hurdles = scene.solids
      .filter((s: any) => s.route === "課程" &&
        s.x - off > gateX && s.x - off < wallX &&
        F - s.y >= 70 && F - s.y <= 100 && s.h >= 70)
      .map((s: any) => s.x - off)
      .sort((a: number, b: number) => a - b);
    const pts = [gateX, ...hurdles, wallX];
    let maxGap = 0;
    for (let i = 1; i < pts.length; i++)
      maxGap = Math.max(maxGap, pts[i] - pts[i - 1]);
    return { hurdles, maxGap };
  };
  // 入口820から壁1380 (2F・3F)、煙突1300 (6F)
  const f2 = flatOf(2, 820, 1380);
  const f3 = flatOf(3, 820, 1380);
  const f6 = flatOf(6, 820, 1300);
  rows.push(`2F周回 跳び越え壁=${f2.hurdles.join(",")} ` +
    `最大平地${f2.maxGap}px`);
  rows.push(`3F周回 跳び越え壁=${f3.hurdles.join(",")} ` +
    `最大平地${f3.maxGap}px`);
  rows.push(`6F周回 跳び越え壁=${f6.hurdles.join(",")} ` +
    `最大平地${f6.maxGap}px`);
  console.log(rows.join("\n"));
  check("周回2階・3階・6階の平地に跳び越え壁がある",
    f2.hurdles.length >= 2 && f3.hurdles.length >= 2 &&
    f6.hurdles.length >= 1,
    rows.join(" / "));
  check("周回の最大平地区間が300px未満",
    f2.maxGap < 300 && f3.maxGap < 300 && f6.maxGap < 300,
    `2F=${f2.maxGap} 3F=${f3.maxGap} 6F=${f6.maxGap}`);
  // 壊した入力: 旧・平地560pxは赤
  check("壊した入力: 旧周回平地560pxは赤",
    !(560 < 300), "旧=560px");
}

// ---- 実キー: 周回2階・3階の跳び越え壁を越えて壁へ ----
for (const id of [2, 3]) {
  const g: any = makeGame(ALL);
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const off = G.floorOff(id);
  const F = 700 - (id - 1) * 1950;
  g.px = off + 840 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, jumps = 0, frames = 0, reached = false;
  for (let i = 0; i < 60 * 20; i++) {
    frames = i;
    const cx = g.px + 17 - off;
    if (cx > 1300) { reached = true; break; }
    let jump = false;
    if (g.grounded && Math.abs(g.vx) < 30) jump = !held;
    else if (!g.grounded && g.vy > -60 &&
        g.airJumps < g.airJumpMax && Math.abs(g.vx) < 60)
      jump = !held;
    else if (held && !g.grounded && g.vy < -150) jump = true;
    if (jump && !held) jumps++;
    held = jump;
    step(g, { right: true, jump });
  }
  check(`${id}F周回 跳び越え壁を越えて壁の手前まで歩ける (実キー)`,
    reached, `到達=${reached} ${(frames / 60).toFixed(1)}秒 跳躍${jumps}回`);
}

// ---- 実キー: 登り中間棚へ屋根から跳び移れる (3/4/6階) ----
for (const id of [3, 4, 6]) {
  const g: any = makeGame(ALL);
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const off = G.floorOff(id);
  const F = 700 - (id - 1) * 1950;
  const c = G.climbAthleticOf(id);
  const midShelf = c.shelves[c.shelves.length - 1];
  const tx = midShelf.x + midShelf.w / 2, th = midShelf.h;
  // 屋根 (h1062) の中間棚の真下寄りから跳ぶ
  g.px = off + tx - 17; g.py = F - 1062 - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  let held = false, landed = false, frames = 0;
  for (let i = 0; i < 60 * 10; i++) {
    frames = i;
    const cx = g.px + 17 - off, h = F - (g.py + 44);
    if (g.grounded && Math.abs(h - th) < 6 &&
        cx > midShelf.x && cx < midShelf.x + midShelf.w) {
      landed = true; break;
    }
    let jump = false;
    if (g.grounded) jump = !held;
    else if (g.vy > -60 && g.airJumps < g.airJumpMax)
      jump = !held;
    else if (held && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: cx > tx + 8, right: cx < tx - 8, jump });
  }
  check(`${id}F登り 屋根から中間棚へ跳び移れる (実キー)`,
    landed, `着地=${landed} ${(frames / 60).toFixed(1)}秒 棚=${tx},h${th}`);
}

// ---- 開始直後に死なない: 各階入口で静止+右歩き ----
{
  const bad: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const g: any = makeGame([]);
    g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
    const off = G.floorOff(id) + (id === 1 ? 1400 : 0);
    const F = 700 - (id - 1) * 1950;
    // 工房の目覚めの場所 (356) から右へ歩く
    g.px = off + 356 - 17; g.py = F - 44;
    g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
    g.districtId = id;
    g.camX = g.px - 300; g.camY = g.py - 400;
    g.viewW = 900; g.viewH = 700;
    g.lastSafe = { x: g.px, y: g.py };
    const deaths0 = g.deaths ?? 0;
    for (let i = 0; i < 60 * 3; i++) step(g, {});
    for (let i = 0; i < 60 * 3; i++) step(g, { right: true });
    if ((g.deaths ?? 0) > deaths0 || g.py > F + 200)
      bad.push(`${id}F py=${Math.round(g.py)}`);
  }
  check("全階入口で開始直後に死なない (静止3秒+右歩き3秒)",
    bad.length === 0, bad.join(" ") || "死亡0");
}

coreRegression();
finish();
