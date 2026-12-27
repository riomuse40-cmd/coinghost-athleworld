// 09:12-09:20ユーザー判定 (2026-12-27, SPEC-2026-12-24.2,
// packet main-user-judgement-0912-0920-2026-12-27)。
// 是正前実測: カメラは結界区画固定で登り入口fx=0.94
// (1280幅、2F/6F)。体・ロープ貫通0件、5Fロープ門は
// 正常。4F強化ブロックと登り棚の重なり96px2、
// 滑空ダッシュ上 (貯めなし) 上昇18px、画廊経由で
// 工房へ戻るとタイマー+1.45秒継続、工房復帰後の棘で
// 目覚めの場所へ757px戻る、7F/8F入口区間のコインが
// 棚の東へ浮いていた。是正後は全項目を実キー・
// 直接assertで確認する。
//   bun sim/main-user-judgement-0912-0920-2026-12-27-sim.ts
import { G, check, finish, makeGame, step, coreRegression } from "./main-slice-harness.ts";
const ALL=["double","triple","dash","glide","rope"];
const FLOOR_Y=(id:number)=>700-(id===8?6:id===7?7:id-1)*1950;
const OFF=(id:number)=>(G.FLOOR_OFF[id]??0)+(id===1?1400:0);
const CLIMB_TECHS:Record<number,string[]>={1:["double"],2:["double","triple"],3:["double","triple","dash"],4:["double","triple","dash","glide"],5:ALL,6:ALL};
const APPROACH:Record<number,[number,number,string?][]>={1:[[356,0],[432,148],[432,285]],2:[[356,0],[432,148],[500,285]],3:[[356,0],[432,148],[94,285],[94,540]],4:[[356,0],[432,148],[89,285],[89,620],[89,900,"lift"]],5:[[356,0],[432,148],[300,285]],6:[[356,0],[432,148],[104,285],[104,500]]};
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
    if ((globalThis as any).__hook) (globalThis as any).__hook(g, i);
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

// ---- 1+2: camera / body / rope during real-key climbs ----
for (const [cssW, cssH] of [[1280, 800], [390, 844]] as [number, number][])
for (let id = 2; id <= 6; id++) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1,2,3,4,5,6]; g.save.discovered = [1,2,3,4,5,6,7,8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === id);
  const route = [...(APPROACH[id] as any[]), ...def.route] as [number,number,string?][];
  let prev: any = null, maxEx = 0, minFx = 1, maxFx = 0, edge = 0, frames = 0;
  let maxPen = 0, ropeCross = 0, ropeFrames = 0;
  const viewWs = new Set<number>();
  (globalThis as any).__hook = (gg: any) => {
    gg.frameDt = 1 / 60; gg.draw(); frames++;
    viewWs.add(Math.round(gg.viewW));
    const fx = (gg.px + 17 - gg.camX) / gg.viewW;
    const fy = (gg.py + 22 - gg.camY) / gg.viewH;
    minFx = Math.min(minFx, fx); maxFx = Math.max(maxFx, fx);
    if (fx < 0.04 || fx > 0.96 || fy < 0.04 || fy > 0.96) edge++;
    if (prev) maxEx = Math.max(maxEx,
      Math.abs(gg.camX - prev[0]) - Math.abs(gg.px - prev[2]),
      Math.abs(gg.camY - prev[1]) - Math.abs(gg.py - prev[3]));
    prev = [gg.camX, gg.camY, gg.px, gg.py];
    for (const s of gg.nearSolids()) {
      if (s.oneWay || s.kind === "barrier") continue;
      const ox = Math.min(gg.px + 34, s.x + s.w) - Math.max(gg.px, s.x);
      const oy = Math.min(gg.py + 44, s.y + s.h) - Math.max(gg.py, s.y);
      if (ox > 0 && oy > 0) maxPen = Math.max(maxPen, Math.min(ox, oy));
    }
    if (gg.ropeAnchor) {
      ropeFrames++;
      const ax = gg.px + 17, ay = gg.py + 16;
      const bx = gg.ropeAnchor.x, by = gg.ropeAnchor.y;
      for (const s of gg.scene.solids) {
        if (s.arena || s.oneWay) continue;
        if (s.x > Math.max(ax,bx) || s.x + s.w < Math.min(ax,bx) ||
            s.y > Math.max(ay,by) || s.y + s.h < Math.min(ay,by)) continue;
        let t0 = 0, t1 = 1, hit = true;
        for (const [a,b,lo,hi] of [[ax,bx,s.x+2,s.x+s.w-2],[ay,by,s.y+2,s.y+s.h-2]] as [number,number,number,number][]) {
          if (Math.abs(b-a) < 1e-9) { if (a <= lo || a >= hi) hit = false; }
          else { let ta=(lo-a)/(b-a), tb=(hi-a)/(b-a);
            if (ta>tb) [ta,tb]=[tb,ta];
            t0=Math.max(t0,ta); t1=Math.min(t1,tb); }
        }
        if (hit && t1 > t0 && t0 < 0.97 && t1 > 0.03) { ropeCross++; break; }
      }
    }
  };
  const r = pilot(g, id, route, 60);
  (globalThis as any).__hook = null;
  console.log(`CAM ${cssW} ${id}F`, JSON.stringify({
    ok: r.ok, viewW: [...viewWs], fx: [minFx.toFixed(2), maxFx.toFixed(2)],
    edge, frames, maxExcess: +maxEx.toFixed(1),
    maxPen: +maxPen.toFixed(1), ropeCross, ropeFrames }));
  check(`カメラ ${cssW} ${id}F登り: 跳ばず端に張り付かない`,
    r.ok && edge === 0 && maxEx <= 14 && maxFx <= 0.90,
    `fx=${minFx.toFixed(2)}..${maxFx.toFixed(2)} edge=${edge} excess=${maxEx.toFixed(1)}`);
  check(`貫通 ${cssW} ${id}F登り: 体とロープが地形を貫通しない`,
    maxPen <= 1 && ropeCross === 0,
    `maxPen=${maxPen.toFixed(1)} ropeCross=${ropeCross}/${ropeFrames}`);
}
// rope target sweep (reachable positions only)
{
  const g: any = makeGame(ALL);
  let tried = 0, cross = 0;
  for (let id = 1; id <= 8; id++) {
    const F = FLOOR_Y(id), off = OFF(id);
    for (const cx of [200,420,640,860,1080,1300,1520])
    for (const h of [60,300,560,820,1080,1340])
    for (const ang of [-2.6,-2.2,-1.85,-1.57,-1.25,-0.95,-0.6,-0.25,0.1]) {
      g.px = off + cx - 17; g.py = F - h - 44;
      g.vx = 0; g.vy = 0; g.grounded = false; g.facing = 1;
      g.districtId = id; g.ropeAnchor = null;
      if (g.scene.solids.some((s: any) => !s.oneWay &&
        g.px + 34 > s.x + 2 && g.px < s.x + s.w - 2 &&
        g.py + 44 > s.y + 2 && g.py < s.y + s.h - 2)) continue;
      const t = g.ropeTarget(ang); tried++;
      if (!t) continue;
      const ax = cx, ay = h + 22, bx = t.x - off, by = F - t.y;
      for (const s of g.scene.solids) {
        if (s.arena || s.oneWay) continue;
        const sx = s.x - off, sy = F - (s.y + s.h);
        if (sx > Math.max(ax,bx) || sx + s.w < Math.min(ax,bx)) continue;
        let t0 = 0, t1 = 1, hit = true;
        for (const [a,b,lo,hi] of [[ax,bx,sx+2,sx+s.w-2],[ay,by,sy+2,sy+s.h-2]] as [number,number,number,number][]) {
          if (Math.abs(b-a) < 1e-9) { if (a <= lo || a >= hi) hit = false; }
          else { let ta=(lo-a)/(b-a), tb=(hi-a)/(b-a);
            if (ta>tb) [ta,tb]=[tb,ta];
            t0=Math.max(t0,ta); t1=Math.min(t1,tb); }
        }
        if (hit && t1 > t0 && t0 < 0.97 && t1 > 0.03) { cross++; break; }
      }
    }
  }
  check("ロープ: 全階の狙いで壁・床・柱を貫通しない",
    cross === 0, `試行=${tried} 貫通=${cross}`);
}
// ---- 3: unrelated coins ----
{
  const g: any = makeGame(ALL);
  let unsupported = 0;
  for (const c of g.scene.caches) {
    const sup = g.scene.solids.some((s: any) =>
      c.x >= s.x - 10 && c.x <= s.x + s.w + 10 &&
      s.y >= c.y && s.y <= c.y + 90);
    if (!sup) unsupported++;
  }
  check("コイン: 全ての隠しコインが棚・床の上にある",
    unsupported === 0, `浮いたコイン=${unsupported}/${g.scene.caches.length}`);
}
// ---- 4: 4F (and all floors) block vs climb overlap ----
{
  const g: any = makeGame(ALL);
  for (let id = 1; id <= 8; id++) {
    const F = FLOOR_Y(id), off = OFF(id);
    const blocks = g.scene.blocks.filter((b: any) =>
      b.y < F + 60 && b.y > F - 1400 && b.x > off - 1200 && b.x < off + 2200);
    const solids = g.scene.solids.filter((s: any) =>
      s.route === "登り" && s.x > off - 1200 && s.x < off + 2200 &&
      s.y < F + 60 && s.y > F - 1950);
    let area = 0;
    for (const b of blocks) for (const s of solids) {
      const ox = Math.max(0, Math.min(b.x + 52, s.x + s.w) - Math.max(b.x, s.x));
      const oy = Math.max(0, Math.min(b.y + 52, s.y + s.h) - Math.max(b.y, s.y));
      area += ox * oy;
    }
    check(`重なり ${id}F: 強化ブロックと登り地形が重ならない`,
      area === 0, `面積=${area}`);
  }
}
// ---- 5: glide dash vertical ----
function glideDash(dir: string, bank: number) {
  const g: any = makeGame(ALL);
  g.px = OFF(4) + 600; g.py = FLOOR_Y(4) - 900;
  g.vx = 415; g.vy = 110; g.facing = 1;
  g.grounded = false; g.gliding = true; g.glideEnergy = bank;
  g.glideSpeed = 415; g.glideAt = g.time - 1; g.districtId = 4;
  g.airJumps = g.airJumpMax;
  const y0 = g.py;
  let peak = 0;
  for (let i = 0; i < 36; i++) {
    step(g, { right: true, jump: dir === "up",
      down: dir === "down", dash: i === 0 });
    peak = Math.max(peak, y0 - g.py);
  }
  return { rise: Math.round(y0 - g.py), peak: Math.round(peak) };
}
{
  const upFull = glideDash("up", 800), downFull = glideDash("down", 800);
  const upEmpty = glideDash("up", 0), downEmpty = glideDash("down", 0);
  console.log("GLIDEDASH", JSON.stringify({ upFull, downFull, upEmpty, downEmpty }));
  check("滑空ダッシュ: 上で上がり下で下がる (貯めあり)",
    upFull.rise > 200 && downFull.rise < -200,
    `上=${upFull.rise} 下=${downFull.rise}`);
  check("滑空ダッシュ: 貯めなしでも上で目に見えて上がる",
    upEmpty.peak > 80 && downEmpty.rise < -200,
    `上peak=${upEmpty.peak} 下=${downEmpty.rise}`);
  // borrowed hop repays: 3s of cruise after empty-bank up dash
  // must not keep the borrowed height
  const g: any = makeGame(ALL);
  // open sky over the exploration field: no shelf to land on
  g.px = OFF(4) + 9000; g.py = FLOOR_Y(4) - 900;
  g.vx = 415; g.vy = 110; g.facing = 1; g.grounded = false;
  g.gliding = true; g.glideEnergy = 0; g.glideSpeed = 415;
  g.glideAt = g.time - 1; g.districtId = 4; g.airJumps = g.airJumpMax;
  const y0 = g.py;
  for (let i = 0; i < 180; i++)
    step(g, { right: true, jump: i < 36, dash: i === 0 });
  check("滑空ダッシュ: 借りた高さは沈んで返る (純増なし)",
    y0 - g.py < 40, `3秒後=${Math.round(y0 - g.py)}px`);
}
// ---- 6: 5F rope gate ----
for (const [name, techs, off, want] of [
  ["ロープあり", ALL, [], true],
  ["ロープOFF", ALL, ["rope"], false],
  ["ロープなし", ["double","triple","dash","glide"], [], false],
  ["壁キックのみ", ["double","triple"], [], false],
] as [string, string[], string[], boolean][]) {
  const g: any = makeGame(techs, off);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1,2,3,4,5,6]; g.save.discovered = [1,2,3,4,5,6,7,8];
  place(g, 5, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((d: any) => d.floor === 5);
  const route = [...(APPROACH[5] as any[]), ...def.route] as [number,number,string?][];
  const r = pilot(g, 5, route, want ? 30 : 25);
  console.log(`5F ${name}`, JSON.stringify({ ok: r.ok, maxH: Math.round(r.maxH) }));
  check(`5F登り: ${name}で${want ? "登り切れる" : "登り切れない"}`,
    r.ok === want, `最高到達h=${Math.round(r.maxH)}`);
}
// ---- 7: timer / spike after leaving ----
{
  const g: any = makeGame(ALL); place(g, 1, 356, 0);
  for (let i = 0; i < 60 * 8 && !g.activeCourseId; i++) step(g, { right: true });
  for (let i = 0; i < 60; i++) step(g, { right: true });
  g.returnToWorkshop();
  const t0 = g.timer;
  for (let i = 0; i < 180; i++) step(g, {});
  check("タイマー: 工房へ戻ると止まる",
    g.activeCourseId === 0 && g.timer === t0,
    `active=${g.activeCourseId} timer=${t0.toFixed(2)}->${g.timer.toFixed(2)}`);
  // return over the gallery with real keys
  const g2: any = makeGame(ALL); place(g2, 1, 356, 0);
  for (let i = 0; i < 60 * 8 && !g2.activeCourseId; i++) step(g2, { right: true });
  for (let i = 0; i < 60; i++) step(g2, { right: true });
  g2.px = OFF(1) + 432 - 17; g2.py = 700 - 285 - 44; g2.vx = 0; g2.vy = 0;
  const t1 = g2.timer;
  for (let i = 0; i < 180; i++) step(g2, { left: true });
  check("タイマー: 画廊から工房へ戻っても止まる",
    g2.activeCourseId === 0 && g2.timer - t1 < 0.05,
    `active=${g2.activeCourseId} timer=${t1.toFixed(2)}->${g2.timer.toFixed(2)}`);
  // spike far from lastSafe: no spawn teleport
  const g3: any = makeGame(ALL); place(g3, 4, 356, 0);
  g3.returnToWorkshop();
  for (let i = 0; i < 30; i++) step(g3, {});
  const sp = g3.scene.spikes.find((s: any) => Math.round(s.x - OFF(4)) === 920);
  g3.px = sp.x + sp.w / 2 - 17; g3.py = sp.y - 44 + 10;
  g3.vx = 0; g3.vy = 0; g3.invuln = 0; g3.grounded = false; g3.activeCourseId = 0;
  const bx = g3.px;
  for (let i = 0; i < 30; i++) step(g3, {});
  check("棘: 工房復帰後に触れても目覚めの場所へ戻らない",
    Math.abs(g3.px - bx) < 300,
    `移動=${Math.round(g3.px - bx)}px 現在x=${Math.round(g3.px + 17 - OFF(4))}`);
}
coreRegression();
finish();
