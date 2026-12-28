// 無駄地形・ユーザー画面の再検査と全アスレ作り直し
// (2026-12-28, SPEC-2026-12-24.3, packet
// main-useless-terrain-user-screen-2026-12-28)。
// ユーザー判定「普通にすぐ無駄な地形が見つかった」
// (1F翡翠の回廊・アスレの屋根: 柱と東へ下る浮き棚2枚、
// 囲いの枠組みと空洞)「どのアスレにも無駄な地形がある／
// 検査を真面目にしろ」「アスレが面白くない（上の階へ
// 行くアスレ、周回アスレ、探索）」「完全に無駄な地形や
// 楽しめない探索やめて」。検査9割・作成1割。
//
// 前回検査 (2026-12-27 fivefold) の穴: 探索の到達可能性
// グラフだけを見て、登り・屋根・周回・囲い・左側棚・
// 門の封印・頂上・秘回廊を一度も列挙しなかった。分岐棚・
// 石段・行き止まりは「正規ルート」として守り、役割を
// 問わなかった。実画面で見たのは1F工房・地図・ミニ
// マップだけで、2〜8Fの実画面は未確認と明記したまま
// 0件と判定した。だから1F屋根の柱と下り棚と枠組みが
// そのまま通った。
//
// 本simは検査方法を変える:
//  (1) 全アスレ (登り・周回・探索) の地形を階・区画・
//      出所ごとに列挙し、役割を言える形か判定する
//  (2) 屋根の柱・棚は登り経路が実際に踏む物だけ残す。
//      経路が触れない柱・棚は無駄として数え、ユーザー
//      画面の構成 (柱+東へ下る棚) を壊した入力で再現
//      して赤になることを示す
//  (3) 囲いは奥壁で内側を塗り、実画面・地図・ミニ
//      マップのどれでも枠組み・空洞に見えない
//  (4) 面白さの形: 登り・周回・探索とも棚幅と間隔に
//      緩急があり、探索分岐は報酬へ下る棚でつながり、
//      入口で両方向と最初の棚が同時に見える
//  (5) 全階の登りを実キーで通し、その階の技OFFでは
//      登れずONで登れること、探索分岐を登って報酬側へ
//      下り、歩いて帰れることを測る
//
//   bun sim/main-useless-terrain-user-screen-2026-12-28-sim.ts
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import * as fs from "node:fs";

const ALL = ["double", "triple", "dash", "glide", "rope"];
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) =>
  (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
  7: ALL, 8: ALL,
};
// その階の登りが要求する身体能力強化
const FLOOR_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide",
  5: "rope", 6: "rope",
};
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44;
  g.vx = 0; g.vy = 0; g.facing = 1; g.grounded = true;
  g.districtId = floor;
  g.camX = g.px - 300; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
}

function penetration(g: any): { depth: number; what: string } {
  let depth = 0, what = "";
  const x0 = g.px, x1 = g.px + 34, y0 = g.py, y1 = g.py + 44;
  const test = (sx: number, sy: number, sw: number, sh: number, kind: string) => {
    const ox = Math.min(x1, sx + sw) - Math.max(x0, sx);
    const oy = Math.min(y1, sy + sh) - Math.max(y0, sy);
    if (ox > 0 && oy > 0) {
      const d = Math.min(ox, oy);
      if (d > depth) { depth = d; what = `${kind}@${Math.round(sx)},${Math.round(sy)} ${sw}x${sh}`; }
    }
  };
  for (const s of g.scene.solids) {
    if (s.oneWay) continue;
    if (s.x > x1 + 4 || s.x + s.w < x0 - 4 || s.y > y1 + 4 || s.y + s.h < y0 - 4) continue;
    test(s.x, s.y, s.w, s.h, s.kind);
  }
  for (const b of g.scene.blocks) {
    if (b.x > x1 + 4 || b.x + 52 < x0 - 4 || b.y > y1 + 4 || b.y + 52 < y0 - 4) continue;
    test(b.x, b.y, 52, 52, "block");
  }
  return { depth, what };
}

const wp0 = (route: [number, number, string?][], wi: number) =>
  (route[Math.min(wi, route.length - 1)] as [number, number])[1];
interface PilotResult {
  ok: boolean; frames: number; maxPen: number; penWhat: string;
  maxCamJump: number; camJumpAt: string; districtSeq: number[]; placeSeq: string[];
  minScreenX: number; maxScreenX: number; minScreenY: number; maxScreenY: number; minSYAt: string;
  detail: string; waitSec: number; returns: number;
  airJumps: number; dashes: number; glideSec: number;
  ropeAnchors: number; maxStallSec: number;
}

// 経由点列を実キーで辿る汎用パイロット。落ちたら前の
// 経由点へ戻って再試行する（実際の遊びと同じ復帰）。
// mode: dash=平らにダッシュ / glide=滑空 / glide4=4F登り
// / glide5=5Fコース / chimney5=ロープ煙突 / rope=空中ロープ
// / lift=動く棚を待って乗る / spring=ばねに乗る
function pilot(g: any, floor: number,
  route: [number, number, string?][],
  opts: { seconds?: number; done?: (cx: number, h: number) => boolean } = {},
): PilotResult {
  const p = { cx: () => g.px + 17 - OFF(floor),
    h: () => FLOOR_Y(floor) - (g.py + 44) };
  let wi = 0, held = false, dashedWi = -1, glideAttempt = 0, wasGroundedHigh = false, glideRun = false;
  let maxPen = 0, penWhat = "", maxCamJump = 0, camJumpAt = "";
  let prevCamX = g.camX, prevCamY = g.camY;
  let prevPx = g.px, prevPy = g.py;
  const districtSeq: number[] = [g.districtId];
  const placeSeq: string[] = [];
  let minSX = 1e9, maxSX = -1e9, minSY = 1e9, maxSY = -1e9, minSYAt = "";
  let lastProgressFrame = 0, bestWi = 0;
  let waitFrames = 0, returns = 0, airJumpUses = 0;
  let dashUses = 0, glideFrames = 0, ropeAnchors = 0;
  let prevAir = 0, prevDash = 0, prevRope = false;
  let stallFrames = 0, maxStallFrames = 0, prevWi = 0;
  const maxFrames = 60 * (opts.seconds ?? 75);
  for (let i = 0; i < maxFrames; i++) {
    // 経由点の到達判定と、落下時の戻り
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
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
           wp0(route, wi) > p.h() + 200))
        wi -= 1;
    }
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
    // ロープは結晶なしで地形へ (2026-12-27): 攻撃キーを
    // 押しっぱなしにすると掛けては離れるを繰り返すので、
    // 6フレームに1回だけ押す。巻き取り切ったら離して
    // 棚へ跳び移る (現行の登り操縦と同じ)。
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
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
    if (mode === "glide" && !g.grounded && g.airJumps >= g.airJumpMax) jump = true;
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
    // 2026-12-28: 棚の西端まで来たら、目標が西上でも
    // その場で跳ぶ (助走の余地がない棚端で往復しない)
    const atWestEdge = g.grounded && !g.scene.solids.some((t: any) =>
      Math.abs(FLOOR_Y(floor) - t.y - p.h()) < 4 &&
      OFF(floor) + p.cx() - 55 >= t.x &&
      OFF(floor) + p.cx() - 55 < t.x + t.w);
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && ((dx < -10 && !atWestEdge) || Math.abs(g.vx) > 200)) &&
        mode !== "spring" && mode !== "dashbed4" && mode !== "lift5" &&
        mode !== "lift4" &&
        mode !== "glide5" && mode !== "glide4" &&
        !(mode === "lift" && g.standingMover) &&
        !(mode === "blocktop" && Math.abs(dx) < 48)) jump = true;
    else if (!g.grounded && !g.gliding && dh > 24 && g.vy > -60 &&
        g.airJumps < g.airJumpMax && mode !== "glide4" && mode !== "glide5" &&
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
    if (wi < prevWi) returns++;
    prevWi = wi;
    step(g, { left, right, jump, dash, attack, down });
    if (Math.hypot(g.vx, g.vy) < 40) waitFrames++;
    if (g.airJumps > prevAir) airJumpUses += g.airJumps - prevAir;
    prevAir = g.airJumps;
    if (g.dashTime > 0 && prevDash <= 0) dashUses++;
    prevDash = g.dashTime;
    if (g.gliding) glideFrames++;
    if (g.ropeAnchor && !prevRope) ropeAnchors++;
    prevRope = !!g.ropeAnchor;
    if (Math.hypot(g.vx, g.vy) < 40 && g.grounded) {
      stallFrames++; maxStallFrames = Math.max(maxStallFrames, stallFrames);
    } else stallFrames = 0;
    g.frameDt = 1 / 60;
    g.draw();
    const pen = penetration(g);
    if (pen.depth > maxPen) { maxPen = pen.depth; penWhat = pen.what; }
    const camJump = Math.hypot(g.camX - prevCamX, g.camY - prevCamY);
    const teleported = Math.hypot(g.px - prevPx, g.py - prevPy) > 120;
    if (i > 40 && !teleported && camJump > maxCamJump) {
      maxCamJump = camJump;
      camJumpAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} district=${g.districtId} view=${Math.round(g.viewW)}x${Math.round(g.viewH)} cam=${Math.round(prevCamX)},${Math.round(prevCamY)}->${Math.round(g.camX)},${Math.round(g.camY)} lim=${Math.round(g.camLimitL)},${Math.round(g.camLimitR)},${Math.round(g.camLimitT)},${Math.round(g.camLimitB)} scale=${g.camScaleCur?.toFixed(3)} seat=${g.camSeat?.toFixed(2)} gr=${g.grounded}`;
    }
    prevCamX = g.camX; prevCamY = g.camY;
    prevPx = g.px; prevPy = g.py;
    if (g.districtId !== districtSeq[districtSeq.length - 1])
      districtSeq.push(g.districtId);
    const place = g.placeName();
    if (place !== placeSeq[placeSeq.length - 1]) placeSeq.push(place);
    if (i > 40) {
      const sx = (g.px + 17 - g.camX) / g.viewW;
      const sy = (g.py + 22 - g.camY) / g.viewH;
      minSX = Math.min(minSX, sx); maxSX = Math.max(maxSX, sx);
      if (sy < minSY) { minSY = sy;
        minSYAt = `frame=${i} cx=${Math.round(p.cx())} h=${Math.round(p.h())} vy=${Math.round(g.vy)} gr=${g.grounded} district=${g.districtId}`; }
      maxSY = Math.max(maxSY, sy);
    }
    if (process.env.SIM_TRACE && String(floor) === process.env.SIM_TRACE &&
        i % 10 === 0)
      console.error("trace", i, "cx", Math.round(p.cx()), "h", Math.round(p.h()),
        "cam", Math.round(g.camX), Math.round(g.camY),
        "view", Math.round(g.viewW), Math.round(g.viewH),
        "vy", Math.round(g.vy), "gr", g.grounded, "wi", wi,
        "district", g.districtId, "seat", g.camSeat?.toFixed(2),
        "kicks", g.airKicks, "glide", g.gliding,
        "airJ", g.airJumps, "/", g.airJumpMax);
    if (opts.done?.(p.cx(), p.h()))
      return { ok: true, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `cx=${Math.round(p.cx())} h=${Math.round(p.h())} wi=${wi}/${route.length}`,
        waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
    if (i - lastProgressFrame > 60 * 45)
      return { ok: false, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `停滞 cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length} target=${JSON.stringify(wp)} grounded=${g.grounded}`,
        waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
  }
  return { ok: false, frames: maxFrames, maxPen, penWhat, maxCamJump, camJumpAt,
    districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
    minScreenY: minSY, maxScreenY: maxSY, minSYAt,
    detail: `時間切れ cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}`,
    waitSec: waitFrames / 60, returns, airJumps: airJumpUses,
        dashes: dashUses, glideSec: glideFrames / 60,
        ropeAnchors, maxStallSec: maxStallFrames / 60, };
}



// ---------- (1) 全アスレ地形の列挙と役割判定 ----------
const g0: any = makeGame(ALL);
const sc = g0.scene;
console.log("列挙: solids", sc.solids.length, "movers",
  sc.movers.length, "springs", sc.springs.length, "spikes",
  sc.spikes.length, "doors", sc.doors.length, "blocks",
  sc.blocks.length, "caches", sc.caches.length, "shards",
  sc.shards.length, "rewards", sc.rewards.length,
  "pedestals", sc.pedestals.length, "fakeWalls",
  sc.fakeWalls.length);
{
  const byRoute = new Map<string, number>();
  for (const s of sc.solids) {
    const k = `${s.kind}/${s.route ?? "用途なし"}` +
      (s.arena ? "/決闘場" : "");
    byRoute.set(k, (byRoute.get(k) ?? 0) + 1);
  }
  console.log("地形の出所別", JSON.stringify(
    Object.fromEntries([...byRoute.entries()].sort())));
  const isShelf = (s: any) =>
    (s.kind === "cloud" || s.kind === "platform" ||
     s.kind === "ice") && s.h <= 40;
  const routeless = sc.solids.filter(
    (s: any) => isShelf(s) && !s.arena && !s.route);
  check("用途タグのない棚0件 (全アスレ列挙)",
    routeless.length === 0,
    `棚${sc.solids.filter(isShelf).length} 用途なし${routeless.length}`);
  const seals = sc.solids.filter((s: any) => s.kind === "seal");
  check("囲いは7コース×3 (西壁・東壁・屋根スラブ)",
    seals.length === 21, `囲い${seals.length}`);
  check("偽壁0件", sc.fakeWalls.length === 0,
    `偽壁${sc.fakeWalls.length}`);
  // 重なって二重になった棚
  const shelves = sc.solids.filter(
    (s: any) => isShelf(s) && !s.arena);
  let dup = 0;
  for (let i = 0; i < shelves.length; i++)
    for (let j = i + 1; j < shelves.length; j++) {
      const a = shelves[i], b = shelves[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) -
        Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) -
        Math.max(a.y, b.y);
      if (ox > 10 && oy > 4) dup++;
    }
  check("重なって二重になった棚0件", dup === 0, `重複${dup}`);
  const items = [...sc.caches, ...sc.shards, ...sc.rewards];
  let buried = 0;
  for (const it of items)
    for (const s of sc.solids)
      if (it.x > s.x && it.x < s.x + s.w &&
          it.y > s.y && it.y < s.y + s.h) buried++;
  check("壁・床の中のコイン・報酬0件", buried === 0,
    `物件${items.length} 埋没${buried}`);
}

// ---------- (2) 屋根の柱・棚は登りが踏む物だけ ----------
// 登り経路 (CLIMB_ATHLETIC.route) の経由点が柱の上面・
// 棚の上に乗らない柱・棚は、どの登りも触れない無駄地形。
function uselessRoofTerrain(upper: any, climbRoute: any[]): string[] {
  const out: string[] = [];
  const onRoute = (x0: number, x1: number, h: number) =>
    climbRoute.some((wp: any) =>
      wp[0] >= x0 - 60 && wp[0] <= x1 + 60 &&
      Math.abs(wp[1] - h) <= 45);
  if (upper.pillar &&
      !onRoute(upper.pillar.x, upper.pillar.x + upper.pillar.w,
        upper.pillar.top))
    out.push(`柱 x${upper.pillar.x} top${upper.pillar.top}`);
  for (const sh of upper.shelves)
    if (!onRoute(sh.x, sh.x + sh.w, sh.h))
      out.push(`棚 x${sh.x} h${sh.h} w${sh.w}`);
  return out;
}
for (let id = 1; id <= 6; id++) {
  const upper = G.upperAthleticOf(id);
  const climb = G.climbAthleticOf(id);
  const useless = uselessRoofTerrain(upper, climb.route);
  console.log(`${id}F 屋根: 柱${upper.pillar ? "あり" : "なし"}` +
    ` 屋根棚${upper.shelves.length} 無駄${useless.length}`);
  check(`${id}F 屋根に登りが触れない柱・棚0件`,
    useless.length === 0, useless.join(" ") || "0件");
  check(`${id}F 屋根の柱は登りが踏む階だけ (2F・5F)`,
    (id === 2 || id === 5) === !!upper.pillar,
    `柱${upper.pillar ? "あり" : "なし"}`);
}
// 壊した入力: ユーザー画面の構成 (1Fの柱+東へ下る棚2枚、
// 3F・4F・6Fの柱) を再現すると判定が赤になる
{
  const broken1 = uselessRoofTerrain(
    { pillar: { x: 830, top: 1230, w: 64 },
      shelves: [
        { x: 950, h: 1160, w: 170, kind: "platform" },
        { x: 1080, h: 1110, w: 100, kind: "platform" },
      ] },
    G.climbAthleticOf(1).route);
  check("壊した入力: 1Fユーザー画面の柱+下り棚は赤",
    broken1.length === 3, broken1.join(" "));
  for (const [id, pillar] of [
    [3, { x: 810, top: 1180, w: 56 }],
    [4, { x: 840, top: 1280, w: 44 }],
    [6, { x: 830, top: 1360, w: 44 }],
  ] as [number, any][]) {
    const broken = uselessRoofTerrain(
      { pillar, shelves: [] }, G.climbAthleticOf(id).route);
    check(`壊した入力: ${id}Fの旧柱は赤`,
      broken.length === 1, broken.join(" "));
  }
}

// ---------- (2b) 動く棚は固体を貫通しない ----------
// 動く棚の移動範囲が非一方向の固体と重なると、乗る
// 場所が一部だけ潰れて残りが役割のない地形に見える
// (2026-12-28継続検査で発見: 5コースのリフト
// 860..1010を棘棚880..1616が切っていて、西端の
// 細い帯しか乗れなかった。棘棚をリフト東端1010
// から始まる形に直した)。本編アスレ (登り・周回)
// の動く棚を全件列挙する。
function moverCrossings(movers: any[], solids: any[]): string[] {
  const out: string[] = [];
  for (const m of movers) {
    const x0 = Math.min(m.x0, m.x0 + m.dx);
    const x1 = Math.max(m.x0 + m.w, m.x0 + m.dx + m.w);
    const y0 = Math.min(m.y0, m.y0 + m.dy);
    const y1 = Math.max(m.y0 + m.h, m.y0 + m.dy + m.h);
    for (const s of solids) {
      if (s.oneWay) continue;
      const ox = Math.min(x1, s.x + s.w) - Math.max(x0, s.x);
      const oy = Math.min(y1, s.y + s.h) - Math.max(y0, s.y);
      if (ox > 4 && oy > 4)
        out.push(`動く棚x${m.x0}×${s.kind}x${s.x} ${Math.round(ox)}x${Math.round(oy)}`);
    }
  }
  return out;
}
{
  const mainMovers = sc.movers.filter(
    (m: any) => !m.arena && m.route !== "施設");
  const crossings = moverCrossings(mainMovers, sc.solids);
  console.log(`本編の動く棚${mainMovers.length}件 貫通${crossings.length}件`);
  check("本編の動く棚が固体を貫通しない (全件列挙)",
    crossings.length === 0, crossings.join(" ") || "0件");
  // 壊した入力: 旧5コース棘棚 (x880 w736) を戻すと赤
  const lift5 = sc.movers.find(
    (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[5] ?? 0) + 860)) < 2);
  const broken = moverCrossings([lift5], [{
    x: (G.FLOOR_OFF[5] ?? 0) + 880, y: FLOOR_Y(5) - 180,
    w: 736, h: 22, kind: "platform", oneWay: false,
  }]);
  check("壊した入力: 旧5コース棘棚はリフト貫通で赤",
    broken.length === 1, broken.join(" "));
}

// ---------- (3) 囲いの奥壁: 実画面・地図・ミニマップ ----------
{
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("囲いの奥壁を実画面に描く (全画質のタイル内)",
    src.includes("drawSealInterior") &&
    (src.match(/this\.drawSealInterior\(\)/g) ?? []).length >= 2,
    "drawSealInterior呼び出し2箇所 (軽量・通常)");
  check("地図・ミニマップも囲いの内側を塗る",
    src.includes('k: "hall"') && app.includes('case "hall"'),
    "hall矩形+地図塗り");
  // ミニマップ地形に各階の奥壁が入る
  for (let id = 1; id <= 7; id++) {
    const terrain = g0.miniTerrain(id);
    const hall = terrain.filter((r: any) => r.k === "hall");
    check(`${id}F ミニマップに囲いの内側が塗られる`,
      hall.length === 1 && hall[0].w > 800 && hall[0].h > 900,
      `奥壁${hall.length}件`);
  }
}

// ---------- (4) 面白さの形: 緩急・選択・報酬の向き ----------
for (let id = 1; id <= 6; id++) {
  const left = G.leftAthleticOf(id);
  const climb = G.climbAthleticOf(id);
  const widths = new Set([
    ...left.shelves.map((s: any) => s.w),
    ...climb.shelves.map((s: any) => s.w),
  ]);
  const dirs = new Set<string>();
  for (let i = 1; i < climb.route.length; i++) {
    const dx = climb.route[i][0] - climb.route[i - 1][0];
    if (Math.abs(dx) > 60) dirs.add(dx > 0 ? "東" : "西");
  }
  check(`${id}F 登り棚の幅に緩急がある`,
    widths.size >= 3, `幅の種類${widths.size}`);
  console.log(`${id}F 登り: 棚幅${[...widths].sort((a, b) => a - b)}` +
    ` 向き${[...dirs].join("")} 動き「${climb.move}」`);
}
for (let id = 1; id <= 8; id++) {
  const secs = G.exploreSectionsOf(id);
  for (const sec of secs.slice(1)) {
    const branch = sec.branch;
    const gaps: number[] = [];
    for (let i = 1; i < 6; i++)
      gaps.push(branch[i][0] - (branch[i - 1][0] +
        branch[i - 1][2]));
    const rises: number[] = [];
    for (let i = 1; i < 6; i++)
      rises.push(branch[i][1] - branch[i - 1][1]);
    const techStep = rises.some((r) => r > 190) ||
      gaps.some((g) => g > 300);
    check(`${id}F 区間${sec.index + 1} 分岐にその階の技の段がある`,
      techStep,
      `上昇${rises.join("/")} 隙間${gaps.join("/")}`);
    check(`${id}F 区間${sec.index + 1} 分岐の間隔が等間隔でない`,
      new Set(gaps).size >= 3, `隙間${gaps.join("/")}`);
    // 分岐の先から報酬へ下る棚2枚 (東へ下って報酬へつながる)
    const descent = branch.slice(6);
    check(`${id}F 区間${sec.index + 1} 分岐から報酬へ下る棚がある`,
      descent.length === 2 &&
      descent[0][0] > branch[5][0] &&
      descent[0][1] < branch[5][1] &&
      descent[1][0] > descent[0][0] &&
      descent[1][1] < descent[0][1],
      `下り棚${descent.map((s: any) => `${s[0]}/${s[1]}`).join(" ")}`);
  }
  // 入口で両方向と最初の棚が同時に見える (通常1240・390幅680)
  for (const sec of secs) {
    const entry = sec.x0 + 300;
    const first = sec.branch[0];
    const forkW = sec.fork.length
      ? Math.min(...sec.fork.map((f: any) => f[0])) : entry;
    for (const viewW of [1240, 680]) {
      const seat = viewW * 528 / 1240;
      const viewL = entry - seat, viewR = viewL + viewW;
      const firstWhole = first &&
        first[0] >= viewL && first[0] + first[2] <= viewR;
      const forkSeen = forkW >= viewL - 160;
      const groundEast = viewR > entry + 200;
      check(`${id}F 区間${sec.index + 1} 入口${viewW}幅で` +
        `両方向と最初の棚が見える`,
        !!firstWhole && forkSeen && groundEast,
        `最初の棚${first?.[0]}..${first ? first[0] + first[2] : "-"} ` +
        `画面${Math.round(viewL)}..${Math.round(viewR)}`);
    }
  }
}

// ---------- (5) 全階の登りを実キーで通す / 技OFFで登れない ----------
const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620],
    [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};
const climbRows: Record<string, unknown>[] = [];
function climb(id: number, cssW: number, cssH: number,
  techOff: string[] = []) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[], techOff);
  g.cssW = cssW; g.cssH = cssH;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route, {
    seconds: techOff.length ? 35 : 90,
    done: (_cx, h) => g.grounded && h >= 1920 });
  return { g, r };
}
for (let id = 1; id <= 6; id++) {
  for (const [cssW, cssH] of [[390, 844], [1280, 800]] as const) {
    const { r } = climb(id, cssW, cssH);
    const row = { floor: id, width: cssW, ok: r.ok,
      sec: Math.round(r.frames / 6) / 10,
      waitSec: Math.round(r.waitSec * 10) / 10,
      maxStallSec: Math.round(r.maxStallSec * 10) / 10,
      returns: r.returns, airJumps: r.airJumps,
      dashes: r.dashes,
      glideSec: Math.round(r.glideSec * 10) / 10,
      ropeAnchors: r.ropeAnchors,
      maxPen: Math.round(r.maxPen * 10) / 10,
      maxCamJump: Math.round(r.maxCamJump),
      detail: r.detail };
    climbRows.push(row);
    console.log(`登り ${id}F ${cssW}幅`, JSON.stringify(row));
    check(`${id}F登り${cssW}幅 実キーで次階へ登り切れる`,
      r.ok, r.detail);
    check(`${id}F登り${cssW}幅 貫通なし・停滞なし`,
      r.maxPen <= 2 && r.maxStallSec <= 3,
      `貫通${r.maxPen.toFixed(1)}px 最大停滞` +
      `${r.maxStallSec.toFixed(1)}秒`);
    check(`${id}F登り${cssW}幅 その階の技を使う`,
      r.airJumps + r.dashes + r.ropeAnchors +
        Math.round(r.glideSec) >= 2,
      `空中跳躍${r.airJumps} ダッシュ${r.dashes} 滑空` +
      `${r.glideSec.toFixed(1)}秒 ロープ${r.ropeAnchors}回`);
    check(`${id}F登り${cssW}幅 カメラが跳ばない・狐が画面内`,
      r.maxCamJump <= 60 && r.minScreenX >= -0.02 &&
        r.maxScreenX <= 1.02 && r.minScreenY >= -0.02 &&
        r.maxScreenY <= 1.02,
      `カメラ跳び最大${Math.round(r.maxCamJump)}px ` +
      `画面x${r.minScreenX.toFixed(2)}-${r.maxScreenX.toFixed(2)} ` +
      `y${r.minScreenY.toFixed(2)}-${r.maxScreenY.toFixed(2)}`);
  }
  // その階の技OFFでは登り切れない
  const off = FLOOR_TECH[id] as string;
  const { r: rOff } = climb(id, 1280, 800, [off]);
  console.log(`登り ${id}F ${off}OFF`, JSON.stringify({
    ok: rOff.ok, detail: rOff.detail }));
  check(`${id}F登り ${off}OFFでは次階へ登れない`,
    !rOff.ok, rOff.detail);
}

// ---------- 探索分岐を登って報酬側へ下り、歩いて帰る ----------
const branchRows: Record<string, unknown>[] = [];
for (let id = 1; id <= 8; id++) {
  const g: any = makeGame(CLIMB_TECHS[id] as string[]);
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const base = (id === 1 ? 1960 : 2600) + 5200; // 区間2入口
  const sec = G.exploreSectionsOf(id)[1];
  place(g, id, base + 300, 0);
  const mode = id >= 5 ? "rope"
    : id === 3 ? "dash" : undefined;
  const route: [number, number, string?][] = [
    [base + 300, 0],
    ...sec.branch.slice(0, 6).map((s: any, i: number) =>
      [base + s[0] - 5200 + s[2] / 2, s[1],
        i === 2 ? mode : undefined] as
        [number, number, string?]),
  ];
  // 分岐の先 (h920) まで登る
  const r = pilot(g, id, route, { seconds: 60,
    done: (_cx, h) => g.grounded && h >= 900 });
  // 下り棚を東へ下って報酬側の地面へ (実プレイの動き:
  // 東へ走って棚から落ちる。詰まったら跳ぶ)
  let downFrames = 0, downOk = false, heldJump2 = false;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - OFF(id);
    const h = FLOOR_Y(id) - (g.py + 44);
    if (g.grounded && h < 80 && cx > base + 2400) {
      downOk = true; break;
    }
    const jump = g.grounded && Math.abs(g.vx) < 30 &&
      h > 80 && !heldJump2;
    heldJump2 = jump;
    step(g, { right: true, jump });
    downFrames++;
    if (g.particles.length > 400) g.particles = [];
  }
  r.ok = r.ok && downOk;
  r.detail += ` 下り${downOk ? "到達" : "未達"}` +
    `${(downFrames / 60).toFixed(1)}秒`;
  let backFrames = 0, backOk = false, heldJump = false;
  for (let i = 0; i < 60 * 90; i++) {
    const cx = g.px + 17 - OFF(id);
    if (g.grounded && cx <= base + 320 &&
        FLOOR_Y(id) - (g.py + 44) < 80) { backOk = true; break; }
    const jump = g.grounded && Math.abs(g.vx) < 30 &&
      FLOOR_Y(id) - (g.py + 44) < 120 && !heldJump;
    heldJump = jump;
    step(g, { left: true, jump });
    backFrames++;
    if (g.particles.length > 400) g.particles = [];
  }
  const row = { floor: id, ok: r.ok,
    sec: Math.round(r.frames / 6) / 10,
    returns: r.returns, airJumps: r.airJumps,
    dashes: r.dashes, ropeAnchors: r.ropeAnchors,
    maxPen: Math.round(r.maxPen * 10) / 10,
    backOk, backSec: Math.round(backFrames / 6) / 10,
    detail: r.detail };
  branchRows.push(row);
  console.log(`分岐 ${id}F 区間2`, JSON.stringify(row));
  check(`${id}F 探索分岐を登って報酬側の地面へ下りられる`,
    r.ok, r.detail);
  check(`${id}F 探索分岐から歩いて帰れる`, backOk,
    `帰り${(backFrames / 60).toFixed(1)}秒`);
  check(`${id}F 探索分岐で貫通なし`, r.maxPen <= 2,
    `貫通${r.maxPen.toFixed(1)}px ${r.penWhat}`);
}
console.log("登り表", JSON.stringify(climbRows));
console.log("分岐表", JSON.stringify(branchRows));

// ---------- 場所名とミニマップの階表示の一致 ----------
for (let id = 1; id <= 6; id++) {
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  step(g, {});
  const name = g.placeName();
  const mini = g.miniMap();
  check(`${id}F 場所名とミニマップの階が一致`,
    mini.floorId === id && name.length > 0,
    `場所「${name}」 ミニマップ${mini.floorId}階`);
}
// 1F屋根 (ユーザー画面の場所) でも1階と一致する
{
  const g: any = makeGame(ALL);
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, 1, 1150, 1062);
  step(g, {});
  const name = g.placeName();
  const mini = g.miniMap();
  check("1F屋根 場所名とミニマップの階が一致",
    mini.floorId === 1 && name.includes("翡翠"),
    `場所「${name}」 ミニマップ${mini.floorId}階`);
}

// 撮影用一時コード残存なし
{
  const src = fs.readFileSync(
    new URL("../client/src/game.ts", import.meta.url), "utf8");
  const app = fs.readFileSync(
    new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("撮影用一時コード残存0件",
    !/__cgShot|__cgGame|shotMode/.test(src + app), "一時フック0件");
}

coreRegression();
finish();
