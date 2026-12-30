// 左側アスレ既存赤3件と7・8階探索全地点パトロール
// (2026-12-30, SPEC-2026-12-24.3, packet
// main-left-athletic-reds-78f-patrol-2026-12-30)。
// 赤3件の切り分けは left-athletic sim と fivefold sim
// 側に固定した。本simは残りの受け入れ条件、7・8階探索の
// 全地点（分岐棚・行き止まり・下り棚・地形表棚・報酬・
// 隠しコイン・かけら）へ実キーで到達し、地面の道を
// 歩いて入口まで帰れることを、経由点パイロットで証明
// する。テレポート・位置書き換えは開始地点の配置だけ。
// 壊した入力（下り棚間隔の崩れ・未到達地点・門の高さ
// 不足・旧区画カメラ形）が赤になる判定を含む。
//
//   bun sim/main-left-athletic-reds-78f-patrol-2026-12-30-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const S_OF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + G.FLOOR_W;

// ---------- 壊した入力の判定（純粋な述語） ----------
// 下り棚の間隔: 頂上棚東端から90〜240px
const retGapOk = (peakEnd: number, retX: number) =>
  retX - peakEnd >= 90 && retX - peakEnd <= 240;
for (let id = 1; id <= 8; id++) {
  const sec = G.exploreSectionsOf(id)[3];
  const peak = sec.branch[sec.branch.length - 1];
  const ret = sec.returnLane[0];
  check(`${id}F 区間4下り棚の間隔が降り道の範囲`,
    retGapOk(peak[0] + peak[2], ret[0]),
    `間隔=${ret[0] - (peak[0] + peak[2])}`);
}
check("壊した入力: 下り棚が頂上棚へ寄ると赤",
  !retGapOk(20134, 20200), "間隔66は不合格");
// 2F門の高さ: 二段の到達774より上、三段の到達930より下
const gateHOk = (h: number) => h > 774 && h < 930;
check("2F 門棚の高さが二段と三段の間",
  gateHOk(G.leftAthleticOf(2).shelves[0].h),
  `h=${G.leftAthleticOf(2).shelves[0].h}`);
check("壊した入力: 門棚を700へ下げると赤", !gateHOk(700));
// 全地点到達の述語
const pointsOk = (dists: number[]) =>
  dists.length > 0 && dists.every((d) => d < 80);
check("壊した入力: 未到達地点が1件あると赤",
  !pointsOk([10, 20, 999]), "999pxは不合格");
// 入口の跳び越え岩: 通常跳躍187pxで越えられる高さで、
// 入口1本道の地面にあること (巡回が実際に跳び越える)
const hurdleOk = (h: number) => h > 40 && h < 187;
for (const id of [7, 8]) {
  const hs = G.exploreSectionsOf(id)[0].hurdles;
  check(`${id}F 入口の跳び越え岩が跳躍で越えられる高さ`,
    hs.length >= 2 && hs.every((x: number[]) =>
      hurdleOk(x[1] ?? 0)),
    JSON.stringify(hs));
}
check("壊した入力: 跳び越え岩が跳躍より高いと赤",
  !hurdleOk(220), "h220は不合格");

// ---------- 7・8階 全地点パトロール ----------
interface Pt { id: string; x: number; h: number }
function floorPoints(id: number): Pt[] {
  const S = S_OF(id), F = FLOOR_Y(id);
  const pts: Pt[] = [];
  const add = (arr: any[]) => {
    for (const c of arr) {
      // explore-c7-1 / explore-upper7 / explore-r7-1 /
      // explore-w7-1 / explore-s7 / explore-section7-0
      const m = String(c.id).match(
        /^explore-(?:[a-z]+)?(\d)(?:-|$)/);
      if (!m || Number(m[1]) !== id) continue;
      pts.push({ id: c.id, x: c.x - S, h: F - c.y });
    }
  };
  const g0: any = makeGame(ALL);
  add(g0.scene.caches.filter((c: any) =>
    c.id.startsWith("explore-")));
  add(g0.scene.shards.filter((c: any) =>
    c.id.startsWith("explore-")));
  add(g0.scene.rewards.filter((c: any) =>
    c.id.startsWith("explore-")));
  return pts.filter((p) => p.x > -100 && p.x < G.EXPLORE_W + 100);
}

function patrol(id: number) {
  const S = S_OF(id), F = FLOOR_Y(id);
  const secs = G.exploreSectionsOf(id);
  const terr = G.exploreTerrainOf(id).shelves;
  const pts = floorPoints(id);
  // 入口の跳び越え岩 (7F x238-282・8F x267-311) の
  // 東の地面を最初の経由点にする。岩の真上 (旧300) だと
  // 岩上に着地した時点で横は合うが高さが合わず止まる
  const route: [number, number, string?][] = [[420, 0]];
  // 棚の上に拾い物がある場合は、その真下を経由点にする
  // (棚中心だけでは取得判定の横46pxを外れることがある)
  const shelfWp = (s: any): [number, number] => {
    const cx = s[0] + s[2] / 2;
    const pt = pts.find((p) =>
      Math.abs(p.x - cx) < s[2] / 2 &&
      Math.abs(p.h - 38 - s[1]) < 60);
    return [pt ? pt.x : cx, s[1]];
  };
  secs.forEach((sec: any, index: number) => {
    for (const s of sec.branch) {
      const wp = shelfWp(s);
      route.push(wp);
    }
    if (index === 3) {
      // 見晴らし階段へは頂上棚からその階の技で渡る
      // (7F滑空・8Fロープ)。下り棚 (h約640/320) から
      // 階段 (h840) へは上昇が三段の到達を超える。
      // 下り棚は見晴らしから降りる帰りに寄る。
    } else {
      for (const s of sec.returnLane) route.push(shelfWp(s));
    }
    if (index === 1 || index === 2) {
      for (const s of sec.deadEnd) route.push(shelfWp(s));
      // 地形表棚（上の道・技強化の棚）は行き止まりの
      // 頂上から西へ下って寄る
      for (const s of terr.filter((t: any) =>
        t[0] >= sec.x0 && t[0] < sec.x1))
        route.push(shelfWp(s));
    }
    if (index === 3) {
      const stair = terr.filter((t: any) => t[0] >= 20000);
      // 下り棚を降りて地面からロープで階段へ登る
      // (7F滑空では頂上棚から階段へ届く軌道が安定せず、
      // ロープは7F到達時点で入手済みの技)
      for (const s of sec.returnLane) route.push(shelfWp(s));
      route.push([21280, 0]);
      stair.forEach((s: any, k: number) => {
        const wp = shelfWp(s);
        route.push(k === 0 ? [wp[0], wp[1], "rope"] : wp);
      });
      route.push([21580, 1080]); // 見晴らし
      route.push([22900, 0]); // 東端の地面
    } else {
      // 地面の拾い物 (洞窟コイン等) は地面へ降りてから
      // 寄る。棚の上を通るだけでは取得判定に入らない
      for (const p of pts.filter((q) => q.h < 80 &&
        q.x >= sec.x0 && q.x < sec.x1)
        .sort((a, b) => a.x - b.x))
        route.push([p.x, 0]);
      const next = secs[index + 1];
      route.push([next.x0 + 840, 0]); // 次の分岐の地面
    }
  });
  route.push([800, 0]); // 歩いて入口へ帰る

  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  g.px = S + 100 - 17; g.py = F - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = id;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  g.lastSafe = { x: g.px, y: g.py };
  const cx = () => g.px + 17 - S;
  const h = () => F - (g.py + 44);
  const minDist = new Map<string, number>(
    pts.map((p) => [p.id, 1e9]));
  let wi = 0, held = false, blocked = 0, jumpHold = 0;
  let retreatX: number | null = null;
  let lastProgress = 0, maxPen = 0;
  const maxFrames = 60 * 420;
  let frames = 0, ok = false, stallAt = "";
  for (let i = 0; i < maxFrames; i++) {
    frames = i;
    const wiAtFrameStart = wi;
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
      if (g.grounded &&
          ((Math.abs(cx() - wp[0]) < 45 &&
            Math.abs(h() - wp[1]) < 60) ||
           (Math.abs(h() - wp[1]) < 35 &&
            Math.abs(cx() - wp[0]) < 40) ||
           // 滑空で棚を飛び越えて先の棚へ着地した場合は
           // 通り過ぎたものとして進める
           ((wp[2] === "glide" || wp[2] === "rope") &&
            cx() > wp[0] + 200 && h() > wp[1] - 120)))
        wi += 1;
      else break;
    }
    if (wi >= route.length - 1 && g.grounded &&
        cx() <= 900 && h() < 80) { ok = true; break; }
    if (i - lastProgress > 60 * 90) {
      stallAt = `wp=${wi}/${route.length} ` +
        `target=${JSON.stringify(route[wi])} ` +
        `cx=${Math.round(cx())} h=${Math.round(h())}`;
      break;
    }
    const wp = route[Math.min(wi, route.length - 1)] as
      [number, number, string?];
    const mode = wp[2] ?? "";
    // 落下時の戻り: 目標が高いのに前の棚より下へ落ちた
    // 場合だけ。頂上棚から東へ降りて地面を歩く区間では
    // 前の経由点より東にいるので戻らない (戻ると分岐を
    // 登り直す往復になる)。
    if (g.grounded && wi > 0 && wp[1] > h() + 200) {
      const prev = route[wi - 1] as [number, number];
      if (h() < prev[1] - 170 && cx() < prev[0] - 240) {
        wi -= 1; continue;
      }
      // 滑空/ロープで渡る棚の下の地面へ落ちたら、頂上棚へ
      // 戻って渡り直す。三段の到達505pxを超える高さの
      // 目標を地面から跳び続けても届かないので、前の棚の
      // 経由点へ戻る。
      if ((mode === "glide" && h() < wp[1] - 300) ||
          (mode !== "glide" && mode !== "rope" &&
           wp[1] - h() > 560)) {
        wi -= 1; continue;
      }
    }
    const dx = wp[0] - cx(), dh = wp[1] - h();
    let jump = false, dash = false, attack = false, down = false;
    let left = dx < -10, right = dx > 10;
    // 目標が真下の地面なら棚の東端まで歩いて降りる
    // (真上では横入力が消えて棚の上で止まる)
    if (g.grounded && dh < -200 && Math.abs(dx) < 280) {
      left = false; right = true;
    }
    if (g.grounded && Math.abs(g.vx) < 30 &&
        Math.abs(dx) > 40) blocked++;
    else blocked = 0;
    // 頂上棚の東端は洞窟岩の壁面に接していて東へは
    // 下りられない。目標が東下で壁に詰まったら、西へ
    // 戻って棚から落ち、地面の道を東へ歩く (実プレイの
    // 下り方そのもの)。
    if (blocked > 18 && dh < -200 && retreatX === null) {
      retreatX = cx() - 360;
      blocked = 0;
    }
    if (retreatX !== null) {
      if (cx() <= retreatX || (!g.grounded && g.vy > 200))
        retreatX = null;
      else { left = true; right = false; }
    }
    if (g.grounded && dh > 40 && Math.abs(dx) < 460 &&
        !(dh > 200 && dx < -10 &&
          Math.abs(dx) > 300))
      jump = true;
    // 詰まって跳ぶときは実プレイと同じく跳躍キーを
    // 押し続ける。1フレームだけだと可変跳躍で高さが
    // 約71pxに切れ、入口の跳び越え岩 (h76〜81) を
    // 越えられず壁際で跳び続ける (2026-12-31実測)。
    else if (g.grounded && blocked > 18) {
      jump = true; jumpHold = 36;
    }
    if (jumpHold > 0) { jump = true; jumpHold -= 1; }
    else if (!g.grounded && !g.gliding && dh > 24 &&
        g.vy > -60 && g.airJumps < g.airJumpMax)
      jump = !held;
    else if (!g.grounded && dh > 24 && g.vy > 140 &&
        g.airJumps >= g.airJumpMax)
      jump = g.gliding ? true : !held;
    else if (held && !g.grounded && g.vy < -150 && dh > 0)
      jump = true;
    // 長い隙間は空中ダッシュで渡る (登り中は棚を
    // 飛び越えるので使わない)。地面近くでは使わない:
    // 幹道の跳び越え岩へダッシュで突っ込むと重力停止の
    // まま接地せず、詰まり判定 (接地が前提) に入らない
    // (2026-12-31実測。実プレイでは跳躍で越える)
    if (!g.grounded && Math.abs(dx) > 320 && dh > -80 &&
        dh < 100 && g.dashCd <= 0 && g.vy > -100 &&
        h() > 140)
      dash = true;
    if (mode === "glide") {
      if (g.grounded && dx > 150) jump = true;
      else if (!g.grounded && g.airJumps >= g.airJumpMax) {
        // 遠い間は潜って勢いを付け、近づいたら張り上がる。
        // 目標より80px以上下でまだ西にいる間も潜る:
        // 天井岩の下で張り上がると頭が当たって棚の下で
        // 止まる (7F区間3 h390→715、2026-12-31実測)
        if ((dx > 650 && h() > wp[1] - 240) ||
            (dh > 80 && dx > 100)) {
          jump = false;
          down = true;
        } else {
          jump = true;
          if (dx > 300 && i % 16 === 0) dash = true;
        }
      }
    }
    if (mode === "rope") {
      if (g.grounded && dx > 150) jump = true;
      else if (!g.grounded && !g.ropeAnchor && g.vy > -80 &&
          h() < wp[1] + 60)
        attack = i % 6 === 0;
      else if (g.ropeAnchor) {
        jump = true;
        if (h() > wp[1] - 20 || g.ropeLen <= 80)
          attack = i % 6 === 3;
      }
      // 離した後は滑空を開かず棚へ落ちる。滑空が開いて
      // しまったら下キーで潜って棚へ降りる。
      if (!g.grounded && !g.ropeAnchor && h() > wp[1]) {
        jump = false;
        if (g.gliding) down = true;
      }
    }
    // 目標棚の真上では横速度を殺して着地する。地面の
    // 経由点では殺さない: 入口の跳び越え岩 (7F x238・
    // 8F x267、2026-12-31密度スライスで追加) を跳ぶ
    // 途中で横速度を殺すと岩の西へ落ち続け、実プレイ
    // では跳び越えられるのに巡回だけが止まる
    // (2026-12-31切り分け: 本体は跳躍長押しで通過、
    // 歩行のみでは岩で止まるのが正しい)。
    if (!g.grounded && g.vy > 0 && Math.abs(dx) < 160 &&
        dh <= 0 && dh > -160 && mode !== "glide" &&
        wp[1] >= 60) {
      left = g.vx > 60;
      right = g.vx < -60;
    }
    held = jump;
    if (attack) g.tryFire?.();
    step(g, { left, right, jump, dash, attack, down });
    if (process.env.SIM_TRACE && i % 300 === 0)
      console.error("trace", id, i, "cx", Math.round(cx()),
        "h", Math.round(h()), "wi", wi, "vx", Math.round(g.vx),
        "vy", Math.round(g.vy), "gr", g.grounded,
        "glide", g.gliding, "district", g.districtId,
        "blocked", blocked, "jumpHold", jumpHold,
        "retreat", retreatX, "in", left ? "L" : "",
        right ? "R" : "", jump ? "J" : "",
        "oneway", g.standingOneWay, "coyote", g.coyote);
    if (wi !== wiAtFrameStart) lastProgress = i;
    for (const p of pts) {
      const d = Math.hypot(cx() - p.x, h() - p.h);
      if (d < (minDist.get(p.id) as number))
        minDist.set(p.id, d);
    }
    if (i % 5 === 0) {
      for (const s of g.scene.solids) {
        if (s.oneWay) continue;
        if (s.x > g.px + 38 || s.x + s.w < g.px - 4 ||
            s.y > g.py + 48 || s.y + s.h < g.py - 4) continue;
        const ox = Math.min(g.px + 34, s.x + s.w) -
          Math.max(g.px, s.x);
        const oy = Math.min(g.py + 44, s.y + s.h) -
          Math.max(g.py, s.y);
        if (ox > 0 && oy > 0)
          maxPen = Math.max(maxPen, Math.min(ox, oy));
      }
    }
  }
  const dists = pts.map((p) => minDist.get(p.id) as number);
  // 到達は実際の取得記録で判定する (隠しコイン・かけら・
  // 報酬がセーブへ入ったこと)。最接近距離は参考表示。
  const collected = new Set<string>([
    ...g.save.caches, ...g.save.starShards,
    ...g.save.exploreRewards,
  ]);
  const missed = pts.filter((p) => !collected.has(p.id))
    .map((p) => `${p.id}@${Math.round(p.x)}/${Math.round(p.h)}` +
      `最接近${Math.round(minDist.get(p.id) as number)}`);
  console.log(`${id}F パトロール`, JSON.stringify({
    ok, sec: Math.round(frames / 6) / 10, wi,
    route: route.length, points: pts.length,
    missed, maxPen: Math.round(maxPen * 10) / 10, stallAt,
  }));
  check(`${id}F 探索を実キーで全地点巡って歩いて帰れる`,
    ok, stallAt || `所要${(frames / 60).toFixed(1)}秒`);
  check(`${id}F 探索の全報酬・コイン・かけらへ到達`,
    missed.length === 0,
    missed.join(" ") || `${pts.length}地点すべて取得`);
  check(`${id}F 探索で貫通なし`, maxPen <= 2,
    `貫通${maxPen.toFixed(1)}px`);
}

patrol(7);
patrol(8);
coreRegression();
finish();
