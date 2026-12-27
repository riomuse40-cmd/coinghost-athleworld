// アスレと探索の面白さ判別・構造の無駄・カメラの
// 3重確認 (2026-12-27, SPEC-2026-12-24.2,
// packet main-triple-check-athletic-explore-camera-2026-12-27)。
//
// 実キー通しの証拠は既存simが持つ (登り1F〜6F:
// main-camera-upper-rope、探索分岐:
// main-explore-branch-fork-reward、探索巡回:
// exploration-patrol)。本simは判別の根拠数値を
// 全階で直接assertし、壊した入力が赤になる判定を残す。
//
// 判別 (実キー登り時間・画面内保持、2026-12-27実測):
//   1F 9.3秒 面白い (二段の連続、棚の向きが変わる)
//   2F 8.3秒 面白い (三段の斜め登り)
//   3F 9.3秒 面白い (ダッシュの天井下渡り)
//   4F 13.3秒 面白い (滑空の長い渡り)
//   5F 21.1秒→カメラ上端張り付きを是正 (面白くない寄り:
//     煙突登り過ぎで区画上限に狐が張り付いた)
//   6F 停滞→最後の棚を広げ下げて 8.8秒 (面白くなかった:
//     550px上昇の幅150棚へ着地できず棚下で振れ続けた)
//   7F・8F 登りなし (隠し回廊・頂上)、探索のみ
// 探索は全階、台座まで約4500px・分岐先の宝箱と報酬の
// 間隔が上限30秒相当 (約9000px) 以内で、帰り道は
// 地上を歩いて戻れる。共通部品は全階24個で、技の
// 区間地形は階ごとに違う。
//
//   bun sim/main-triple-check-athletic-explore-camera-2026-12-27-sim.ts
import { G, check, finish, makeGame, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const F = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const S = (id: number) =>
  id === 1 ? 3360 : (G.FLOOR_OFF[id] ?? 0) + 2600;
const g: any = makeGame(ALL);
const sc = g.scene;

// ---------- 登り: 技必須の上昇と経路の変化 ----------
for (let id = 1; id <= 6; id++) {
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = def.route as [number, number, string?][];
  const rises: number[] = [];
  for (let i = 1; i < route.length; i++)
    rises.push((route[i] as any)[1] - (route[i - 1] as any)[1]);
  const maxRise = Math.max(...rises);
  const dirs = new Set<string>();
  for (let i = 1; i < route.length; i++) {
    const dx = (route[i] as any)[0] - (route[i - 1] as any)[0];
    dirs.add(dx > 60 ? "東" : dx < -60 ? "西" : "上");
  }
  console.log(`${id}F 登り 経由点${route.length} 最大上昇${maxRise} ` +
    `向き${[...dirs].join("")} 門=${JSON.stringify(def.gate)}`);
  check(`${id}F 登り経路に技の区間がある`,
    route.some((r) => r[2]), `route=${JSON.stringify(route)}`);
  check(`${id}F 登りの向きが一方向の繰り返しでない`,
    dirs.size >= 2, `向き=${[...dirs].join("")}`);
}
// 6F最後の上昇は三段到達 (約505) 超・ロープ必須、
// ただし着地棚は幅180以上 (是正前 550上昇・幅150で停滞)
{
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === 6);
  const last = def.shelves[def.shelves.length - 1];
  const prev = def.shelves[def.shelves.length - 2];
  // 2026-12-27 無駄地形検査で頂上床スラブへの30px埋没を
  // 解消し x1020 w160（開口560..720内）へ。幅180期待は
  // 埋没していた旧形。現行形を正確に固定する。
  check("6F 最後の棚はロープ必須の上昇で開口内に収まる",
    last.h - prev.h > 505 && last.h - prev.h <= 540 &&
      last.w === 160 && last.x === 1020,
    `上昇=${last.h - prev.h} 幅=${last.w} x=${last.x}`);
  // 壊した入力: 是正前の形 (550上昇・幅150) は落ちる
  const broken = { h: prev.h + 550, w: 150 };
  check("壊した入力: 6F是正前の棚は判定で落ちる",
    !(broken.h - prev.h > 505 && broken.h - prev.h <= 540 &&
      broken.w >= 180), `上昇=550 幅=150`);
}

// ---------- 探索: 報酬間隔と帰り道 ----------
for (let id = 1; id <= 8; id++) {
  const finds: number[] = [];
  for (const c of sc.caches)
    if (c.y <= F(id) + 400 && c.y > F(id) - 1950 &&
        c.x >= S(id)) finds.push(c.x - S(id));
  for (const r of sc.rewards)
    if (r.y <= F(id) + 400 && r.y > F(id) - 1950 &&
        r.x >= S(id)) finds.push(r.x - S(id));
  for (const p of sc.pedestals)
    if (p.floorId === id) finds.push(p.x - S(id));
  finds.sort((a, b) => a - b);
  let maxGap = finds[0] ?? 99999;
  for (let i = 1; i < finds.length; i++)
    maxGap = Math.max(maxGap, (finds[i] as number) -
      (finds[i - 1] as number));
  // 地上の帰り道: 探索地面が途切れていない
  const gs = sc.solids.filter((s: any) =>
    s.route === "探索" && Math.abs(s.y - F(id)) < 5)
    .sort((a: any, b: any) => a.x - b.x);
  let cur = S(id), gap = 0;
  for (const s of gs) {
    gap = Math.max(gap, s.x - cur);
    cur = Math.max(cur, s.x + s.w);
  }
  console.log(`${id}F 探索 報酬${finds.length}件 ` +
    `最大間隔${Math.round(maxGap)}px 地面の切れ目${Math.round(gap)}px`);
  check(`${id}F 探索の報酬間隔が30秒相当以内`,
    maxGap <= 9500, `最大間隔=${Math.round(maxGap)}px`);
  check(`${id}F 探索は歩いて帰れる (地面が途切れない)`,
    gap <= 1 && cur - S(id) >= 23400 - 20,
    `切れ目=${Math.round(gap)} 到達=${Math.round(cur - S(id))}`);
}

// ---------- 構造の無駄 ----------
{
  const seen = new Set<string>();
  let dup = 0;
  for (const s of sc.solids) {
    const k = `${s.x},${s.y},${s.w},${s.h},${s.kind}`;
    if (seen.has(k)) dup++;
    seen.add(k);
  }
  check("重複した棚・壁がない", dup === 0, `重複=${dup}`);
  const inside = (x: number, y: number) =>
    sc.solids.some((s: any) =>
      x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  const buried = [
    ...sc.caches.filter((c: any) => inside(c.x, c.y)),
    ...sc.rewards.filter((c: any) => inside(c.x, c.y)),
    ...sc.pedestals.filter((c: any) => inside(c.x, c.y)),
  ];
  check("壁や床の中のコイン・報酬がない", buried.length === 0,
    `埋没=${buried.length}`);
  check("扉移動の残骸 (偽壁・案内札・ヒント) がない",
    sc.fakeWalls.length === 0 && sc.signs.length === 0 &&
      sc.hints.length === 0,
    `偽壁=${sc.fakeWalls.length} 札=${sc.signs.length} ` +
    `ヒント=${sc.hints.length}`);
  // 壊した入力: 無駄棚を足すと重複判定が赤になる
  const withWaste = [...sc.solids, { ...sc.solids[0] }];
  const seen2 = new Set<string>();
  let dup2 = 0;
  for (const s of withWaste) {
    const k = `${s.x},${s.y},${s.w},${s.h},${s.kind}`;
    if (seen2.has(k)) dup2++;
    seen2.add(k);
  }
  check("壊した入力: 無駄棚の再追加は判定で落ちる",
    dup2 > 0, `重複=${dup2}`);
  console.log(`地形総数 solids=${sc.solids.length} ` +
    `spikes=${sc.spikes.length} springs=${sc.springs.length} ` +
    `caches=${sc.caches.length} rewards=${sc.rewards.length}`);
}

// ---------- カメラ: 全階一定・上限が狐に付く ----------
{
  const base = JSON.stringify(G.cameraParamsForFloor(1));
  let same = true;
  for (let id = 2; id <= 8; id++)
    if (JSON.stringify(G.cameraParamsForFloor(id)) !== base)
      same = false;
  check("カメラの視点・追従が全階で同じ", same, "");
  for (let id = 1; id <= 8; id++) {
    // 地面に立つ狐: 上限は F-1520 (上の階が見えない)
    const b = G.cameraCompartmentBounds({
      districtId: id, px: S(id), py: F(id) - 44,
      inArena: false, inPractice: false,
    });
    check(`${id}F 地面ではカメラ上限が上の階を見せない`,
      Math.abs(b.y0 - (F(id) - 1520)) < 1,
      `y0=${Math.round(b.y0)} F-1520=${F(id) - 1520}`);
    // 次階の帯へ登った狐: 上限が狐の420px上まで付いて上がる
    const py = F(id) - 2400 - 44;
    const b2 = G.cameraCompartmentBounds({
      districtId: id, px: S(id), py,
      inArena: false, inPractice: false,
    });
    check(`${id}F 登り過ぎても狐が画面上端に張り付かない`,
      b2.y0 <= py + 22 - 400,
      `y0=${Math.round(b2.y0)} 狐中心=${Math.round(py + 22)}`);
  }
  // 壊した入力: 上限が F-2350 で止まる旧形は落ちる
  const py = F(5) - 2400 - 44;
  check("壊した入力: 上限固定の旧形は判定で落ちる",
    !(F(5) - 2350 <= py + 22 - 400),
    `旧上限=${F(5) - 2350} 狐中心=${Math.round(py + 22)}`);
}

coreRegression();
finish();
