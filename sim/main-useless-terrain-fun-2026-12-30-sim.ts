// 無駄地形の隅々検査とアスレ面白さの自分判定
// (2026-12-30 パケット main-useless-terrain-fun)。
// 全階の地形を走査し、正規ルート・探索分岐・報酬・
// 帰り道のどれにも属さない無駄な足場・壁・柱・空洞・
// 埋没コインが無いことを数値で固定する。走査で見つけた
// 動く棚の貫通2件 (4階渡し棚がリフトシャフト西壁を
// 72px貫通して東端の狐を落とす、6階往復雲が岩の
// まぐさを貫通して狐が26pxめり込む) は本体で是正し、
// ここでは実入力で乗り直して貫通・落下が無いことを
// 測る。壊した入力 (旧位置の棚・無駄足場の追加) で
// 赤になる判定を含む。
//
//   bun sim/main-useless-terrain-fun-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const g0: any = makeGame(ALL);
const S = g0.scene.solids as any[];
const hard = S.filter((s) => !s.oneWay);

// ---- 走査1: 全固体の役割 ----
// route (施設/課程/探索/登り/報酬) か、地面・封印・
// ブロック・技アイコン壁・決闘場のどれかで役割を
// 言えること。言えない物は境界壁・煙突壁・練習場壁
// として幾何で分類し、残りが0であることを固定する
{
  const ROLES = new Set(["施設", "課程", "探索", "登り", "報酬"]);
  const rest = S.filter((s) => !ROLES.has(s.route) &&
    !["ground", "seal", "block"].includes(s.kind) &&
    !s.icon && !s.arena);
  const boundary = rest.filter((s) =>
    (s.w <= 26 && s.h >= 900) || s.y >= 2650);
  const chimney = rest.filter((s) => !boundary.includes(s));
  console.log(`走査: 固体${S.length} 役割不明${rest.length}` +
    ` 境界/練習場${boundary.length} 煙突等の壁${chimney.length}`);
  for (const s of chimney)
    console.log(`  壁 ${s.x},${s.y} ${s.w}x${s.h}`);
  // 煙突等の壁は登り・周回の構造壁として高さ100以上か
  // 棚状の張り出し (幅48以上) のどちらかであること
  check("役割不明の固体は境界壁か構造壁だけ",
    chimney.every((s) => s.kind === "brick" &&
      (s.h >= 100 || s.w >= 48)),
    `rest=${rest.length} chimney=${chimney.length}`);
  // 壊した入力: 役割の無い浮き棚を足すと赤
  const fake = { x: 5000, y: -400, w: 90, h: 22,
    kind: "platform", oneWay: true };
  const withFake = [...S, fake].filter((s) =>
    !ROLES.has(s.route) &&
    !["ground", "seal", "block"].includes(s.kind) &&
    !s.icon && !s.arena);
  const fakeRest = withFake.filter((s) =>
    !((s.w <= 26 && s.h >= 900) || s.y >= 2650) &&
    !(s.kind === "brick" && (s.h >= 100 || s.w >= 48)));
  check("壊した入力: 無駄足場を1つ戻すと赤",
    fakeRest.length === 1, `fakeRest=${fakeRest.length}`);
}

// ---- 走査2: 埋没コイン・重複・孤立棚・重なり ----
{
  const inside = (x: number, y: number) => hard.find((s) =>
    x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  let buried = 0;
  for (const arr of [g0.scene.caches, g0.scene.shards,
    g0.scene.rewards])
    for (const c of arr) if (inside(c.x, c.y)) buried++;
  check("埋没コイン0 (宝箱・欠片・報酬)", buried === 0,
    `buried=${buried}`);
  const seen = new Set<string>(); let dup = 0;
  for (const s of S) {
    const k = `${s.x},${s.y},${s.w},${s.h}`;
    if (seen.has(k)) dup++; seen.add(k);
  }
  check("重複した地形0", dup === 0, `dup=${dup}`);
  const tops = S.map((s) => ({ x0: s.x, x1: s.x + s.w, y: s.y, s }));
  let orphan = 0;
  for (const a of S.filter((s) => s.oneWay)) {
    let best = 1e9;
    for (const t of tops) {
      if (t.s === a) continue;
      const dx = Math.max(t.x0 - (a.x + a.w), a.x - t.x1, 0);
      const dy = Math.abs(t.y - a.y);
      if (dx < 700 && dy < 700)
        best = Math.min(best, Math.hypot(dx, dy));
    }
    if (best > 650) orphan++;
  }
  check("孤立した浮き棚0", orphan === 0, `orphan=${orphan}`);
  let blockHit = 0, doorHit = 0;
  for (const b of g0.scene.blocks)
    if (hard.some((s) => s.kind !== "block" &&
      b.x + 52 > s.x && b.x < s.x + s.w &&
      b.y + 52 > s.y && b.y < s.y + s.h)) blockHit++;
  for (const d of g0.scene.doors)
    if (hard.some((s) => s.kind !== "ground" &&
      d.x + 30 > s.x && d.x - 30 < s.x + s.w &&
      d.y - 44 > s.y && d.y < s.y + s.h)) doorHit++;
  check("ブロック・扉への地形の重なり0",
    blockHit === 0 && doorHit === 0,
    `block=${blockHit} door=${doorHit}`);
  // 洞窟岩柱は塗りの中でも後から描かれて柱として
  // 見える (isTallPillar)。埋没して見えない固体は
  // 天井岩が上の階の地面へ食い込む分だけであること
  let contained = 0, invisible = 0;
  for (const a of S) {
    if (a.oneWay) continue;
    const b = hard.find((s) => s !== a && a.x >= s.x &&
      a.y >= s.y && a.x + a.w <= s.x + s.w &&
      a.y + a.h <= s.y + s.h && s.w * s.h > a.w * a.h);
    if (!b) continue;
    contained++;
    if (!(a.cave && b.cave && G.isTallPillar(a)) &&
        !(a.cave && b.kind === "ground")) invisible++;
  }
  console.log(`走査: 包含固体${contained} (洞窟岩柱+天井の食い込み)`);
  check("見えない埋没固体0", invisible === 0,
    `invisible=${invisible}`);
}

// ---- 走査3: 動く棚の掃引が固体・棘を貫通しない ----
function sweepHits(movers: any[]): string[] {
  const hits: string[] = [];
  for (const m of movers) {
    const x0 = Math.min(m.x0, m.x0 + m.dx);
    const x1 = Math.max(m.x0, m.x0 + m.dx) + m.w;
    const y0 = Math.min(m.y0, m.y0 + m.dy);
    const y1 = Math.max(m.y0, m.y0 + m.dy) + m.h;
    for (const s of hard) {
      if (s.kind === "ground") continue;
      const ox = Math.min(x1, s.x + s.w) - Math.max(x0, s.x);
      const oy = Math.min(y1, s.y + s.h) - Math.max(y0, s.y);
      if (ox > 10 && oy > 10)
        hits.push(`棚${m.x0},${m.y0}×${s.kind}${s.x},${s.y}`);
    }
    for (const sp of g0.scene.spikes) {
      const ox = Math.min(x1, sp.x + sp.w) - Math.max(x0, sp.x);
      const oy = Math.min(y1, sp.y + sp.h) - Math.max(y0, sp.y);
      if (ox > 10 && oy > 10)
        hits.push(`棚${m.x0},${m.y0}×棘${sp.x},${sp.y}`);
    }
  }
  return hits;
}
{
  const hits = sweepHits(g0.scene.movers);
  check("動く棚の掃引貫通0 (全43台)", hits.length === 0,
    hits.join(" ") || `movers=${g0.scene.movers.length}`);
  // 壊した入力: 旧位置 (4階1020・6階1040幅200) は赤
  const old = g0.scene.movers.map((m: any) => ({ ...m }));
  const m4 = old.find((m: any) => m.y0 === -5870 && m.dx === 220);
  if (m4) m4.x0 += 80; // 940→1020 (階ローカル旧位置)
  const m6 = old.find((m: any) => m.y0 === -9790 && m.dy === -100);
  if (m6) { m6.x0 -= 140; m6.y0 += 20; m6.dy = -120; m6.w = 200; }
  const oldHits = sweepHits(old);
  check("壊した入力: 旧位置の棚2台は貫通で赤",
    oldHits.length >= 2, oldHits.join(" "));
}

// ---- 実入力: 4階渡し棚の東端に立って往復 ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const mv = g.scene.movers.find((m: any) =>
    m.y0 === -5870 && m.dx === 220);
  g.px = mv.cx + mv.w - 34; g.py = mv.cy - 44;
  g.vx = 0; g.vy = 0; g.districtId = 4; g.grounded = true;
  let maxPen = 0, below = 0;
  for (let i = 0; i < 60 * 10; i++) {
    step(g, {});
    for (const s of g.scene.solids) {
      if (s.oneWay || s.kind === "ground") continue;
      const ox = Math.min(g.px + 34, s.x + s.w) - Math.max(g.px, s.x);
      const oy = Math.min(g.py + 44, s.y + s.h) - Math.max(g.py, s.y);
      if (ox > 0 && oy > 0)
        maxPen = Math.max(maxPen, Math.min(ox, oy));
    }
    // 上下棚 (高さ600〜760) へ乗り移るのは落下ではない
    if (g.py > -5650) below++;
  }
  check("4階渡し棚: 東端に立っても落ちず貫通しない",
    maxPen === 0 && below === 0,
    `pen=${Math.round(maxPen)} below=${below} ` +
    `final=${Math.round(g.px)},${Math.round(g.py)}`);
}

// ---- 実入力: 6階往復雲に乗って上がり、壁を越える ----
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  const mv = g.scene.movers.find((m: any) =>
    m.y0 === -9790 && m.dy === -100);
  check("6階往復雲がまぐさ東・煙突西壁の間に収まる",
    !!mv && mv.x0 >= 3480 && mv.x0 + mv.w <= 3590,
    mv ? `x0=${mv.x0} w=${mv.w}` : "mover not found");
  g.px = mv.cx + 20; g.py = mv.cy - 44;
  g.vx = 0; g.vy = 0; g.districtId = 6; g.grounded = true;
  let maxPen = 0;
  for (let i = 0; i < 60 * 6; i++) {
    step(g, {});
    for (const s of g.scene.solids) {
      if (s.oneWay || s.kind === "ground") continue;
      const ox = Math.min(g.px + 34, s.x + s.w) - Math.max(g.px, s.x);
      const oy = Math.min(g.py + 44, s.y + s.h) - Math.max(g.py, s.y);
      if (ox > 0 && oy > 0)
        maxPen = Math.max(maxPen, Math.min(ox, oy));
    }
  }
  check("6階往復雲: 乗って上がっても岩へめり込まない",
    maxPen === 0, `pen=${Math.round(maxPen)}`);
  // 上端で東へ跳んで煙突西壁 (高さ900) を越え、
  // 休み雲 (高さ590) かゴール棚へ入れること
  let crossed = false;
  for (let i = 0; i < 60 * 6 && !crossed; i++) {
    const onTop = g.standingMover === mv && mv.cy <= -9880;
    step(g, onTop || !g.grounded
      ? { right: true, jump: true } : {});
    if (g.px > 3650 && g.py < -9600) crossed = true;
  }
  check("6階往復雲: 上端から跳んで煙突へ入れる", crossed,
    `final=${Math.round(g.px)},${Math.round(g.py)}`);
}

// ---- 地面の連続: 探索幹道は全階歩いて帰れる ----
{
  for (const cs of g0.scene.courseStarts) {
    const gs = S.filter((s) => s.kind === "ground" &&
      s.y === cs.floorY).sort((a, b) => a.x - b.x);
    let gaps = 0;
    for (let i = 1; i < gs.length; i++)
      if ((gs[i] as any).x -
          ((gs[i - 1] as any).x + (gs[i - 1] as any).w) > 200)
        gaps++;
    check(`${cs.courseId}階: 地面の大きな切れ目なし`,
      gaps === 0, `segs=${gs.length} gaps=${gaps}`);
  }
}

coreRegression();
finish();
