// 上の階へ行く登りアスレと全ステージのバグ是正
// (2026-12-25, SPEC-2026-12-24.2, packet
// main-upper-athletic-bugs-2026-12-25)。
// ユーザー判定「色々とステージがバグってる」「上の階へ
// 行くアスレのバグが酷い」への是正。各階の工房の地面
// （実際の開始位置）から登り入口を経て次階の床まで、
// 全コース（1〜7）の入口からゴールまで、次階からの
// 降下と西端からの降下を、出荷Gameの実物理へ実キーで
// 駆動し、到達・貫通・カメラ跳び・場所名の行き来・
// 報酬とゴールの判定回数を実数値で直接assertする。
// ソース文字列の代理条件にしない。
//
//   bun sim/main-upper-athletic-bugs-2026-12-25-sim.ts
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const FLOOR_Y = (id: number) =>
  700 - (id === 8 ? 6 : id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);
const ALL = ["double", "triple", "dash", "glide", "rope"];
// その階で登りに使う技（その階で買った技まで）
const CLIMB_TECHS: Record<number, string[]> = {
  1: ["double"], 2: ["double", "triple"],
  3: ["double", "triple", "dash"],
  4: ["double", "triple", "dash", "glide"], 5: ALL, 6: ALL,
};
// そのコースを周回するときに持っている技（前の階までの技）
const COURSE_TECHS: Record<number, string[]> = {
  1: [], 2: ["double"], 3: ["double", "triple"],
  4: ["double", "triple", "dash"],
  5: ["double", "triple", "dash", "glide"], 6: ALL, 7: ALL,
};

function makeGame(opts: { techs?: string[]; techOff?: string[]; maxGear?: boolean;
  viewW?: number; viewH?: number } = {}) {
  const save = G.defaultSave();
  save.quality = "normal";
  save.muted = true;
  for (const t of opts.techs ?? []) save.upgrades[t] = 1;
  save.techOff = opts.techOff ?? [];
  if (save.techOff.includes("glide")) save.glideAuto = false;
  if (opts.maxGear) {
    save.hat = "pirate"; save.outfit = "ninja"; save.effect = "crownlight";
    save.ownedHats = ["pirate"]; save.ownedOutfits = ["ninja"];
    save.ownedEffects = ["crownlight"];
  }
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  g.viewW = opts.viewW ?? 390;
  g.viewH = opts.viewH ?? 844;
  return g;
}
function step(g: any, inp: Partial<Record<string, boolean>>, dt = 1 / 60) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, ...inp };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  if (next.attack && !prev.attack) g.tryFire?.();
  g.update(dt);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
function place(g: any, floor: number, cx: number, h: number) {
  const F = FLOOR_Y(floor);
  g.px = OFF(floor) + cx - 17; g.py = F - h - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true; g.districtId = floor;
  g.camX = g.px - 195; g.camY = g.py - 500;
  g.lastSafe = { x: g.px, y: g.py };
  return { cx: () => g.px + 17 - OFF(floor), h: () => F - (g.py + 44) };
}

// 体が非一方向の固体へ入り込んでいる深さ（px）。接地の
// 接触（0）は数えない。ブロックも固体として見る。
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
  detail: string;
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
    // ロープは6フレームに1回だけ押す（押しっぱなしは
    // 掛けては離れるを繰り返す）。巻き切ったら離して
    // 棚へ跳び移る (2026-12-28: 新規simの操縦を移植。
    // 旧操縦は5F登りのロープ棚で停滞していた)
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80)
      attack = i % 6 === 0;
    if (mode === "rope" && g.ropeAnchor &&
        (g.ropeLen <= 90 || p.h() > wp[1] - 30))
      attack = i % 6 === 3;
    if (mode === "chimney6" && g.grounded && p.h() < 60 &&
        p.cx() < 1360) {
      // 煙突の西壁は地面から200px上で止まる: 跳ばずに
      // 壁の下を歩いて煙突へ入る (2026-12-28: 旧操縦は
      // 壁の西で跳び続けて入らなかった)
      right = true; left = false; jump = false;
    } else if (mode === "chimney5" || mode === "chimney6") {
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
      // 雲の上では跳ばない: 屋根裏まで頭の余地が36px
      // しかなく跳ぶと頭を打って滑空が開かない。東へ
      // 走り出て落ちながら空中ジャンプする
      // (2026-12-28: 旧操縦は雲で跳んで頭を打ち、
      // 真下へ潜って棘棚へ落ち続けていた。影狐の
      // autoLap5Inputと同じ操縦に直した)
      right = true; left = false;
      if (g.grounded && p.h() > 930) jump = false;
      else if (!g.grounded && !g.gliding && g.vy > -40 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (!g.grounded && !g.gliding &&
          g.airJumps >= g.airJumpMax && g.vy > 60) jump = !held;
      else if (g.gliding) {
        if (p.cx() < 1150) {
          down = p.h() > 380;
          left = p.cx() > 900 && p.h() > 600;
          right = !left;
        } else if (p.h() < 905) {
          // 張り出しの間の溝の真ん中1434を保って上がる
          const tx = 1434;
          jump = (p.cx() < 1330 && p.h() < 365) ||
            Math.abs(p.cx() - tx) < 12;
          left = p.cx() > tx + 2;
          right = p.cx() < tx - 2;
          if (jump && Math.abs(p.cx() - tx) < 16 && g.dashCd <= 0 &&
              g.glideEnergy > 100)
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
      // リフト860..1010の真ん中に乗る (2026-12-28:
      // 棘棚がリフト東端1010から始まる形に直したので
      // 真ん中乗りで潰れない。旧操縦の西端乗りは
      // 棘棚がshaftを切っていた頃の回避)
      const lift = g.scene.movers.find(
        (m: any) => Math.abs(m.x0 - ((G.FLOOR_OFF[5] ?? 0) + 860)) < 2);
      const liftH = lift ? FLOOR_Y(5) - lift.cy : 0;
      if (g.grounded && p.h() < 60) {
        right = p.cx() < 920; left = p.cx() > 950;
        if (liftH < 230 && p.cx() > 880 && p.cx() < 990) jump = true;
      } else if (!g.grounded && p.h() < liftH - 15 && g.vy > 0 &&
          g.airJumps < g.airJumpMax) jump = !held;
      else if (held && !g.grounded && g.vy < -150) jump = true;
      if (!g.grounded && p.h() < 400) {
        left = p.cx() > 948; right = p.cx() < 922;
      }
      if (g.grounded && p.h() > 60) {
        left = p.cx() > 942 && g.vx > -60;
        right = p.cx() < 928 && g.vx < 60;
      }
    }
    if (mode === "lift" && g.standingMover) {
      // 動く棚に乗ったら上がり切るまで立つ
      left = false; right = false;
    }
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && (dx < -10 || Math.abs(g.vx) > 200)) &&
        !(mode === "chimney6" && p.h() < 60 && p.cx() < 1360) &&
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
    step(g, { left, right, jump, dash, attack, down });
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
        detail: `cx=${Math.round(p.cx())} h=${Math.round(p.h())} wi=${wi}/${route.length}` };
    if (i - lastProgressFrame > 60 * 45)
      return { ok: false, frames: i, maxPen, penWhat, maxCamJump, camJumpAt,
        districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
        minScreenY: minSY, maxScreenY: maxSY, minSYAt, minSYAt, minSYAt,
        detail: `停滞 cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length} target=${JSON.stringify(wp)} grounded=${g.grounded}` };
  }
  return { ok: false, frames: maxFrames, maxPen, penWhat, maxCamJump, camJumpAt,
    districtSeq, placeSeq, minScreenX: minSX, maxScreenX: maxSX,
    minScreenY: minSY, maxScreenY: maxSY, minSYAt,
    detail: `時間切れ cx=${Math.round(p.cx())} h=${Math.round(p.h())} wp=${wi}/${route.length}` };
}

// 工房の地面（開始位置）から登り入口までの接近路。
// ブロック上→画廊285→各階の入口棚。
const APPROACH: Record<number, [number, number, string?][]> = {
  1: [[356, 0], [432, 148], [432, 285]],
  2: [[356, 0], [432, 148], [500, 285]],
  3: [[356, 0], [432, 148], [94, 285], [94, 540]],
  4: [[356, 0], [432, 148], [89, 285], [89, 620], [89, 900, "lift"]],
  5: [[356, 0], [432, 148], [300, 285]],
  6: [[356, 0], [432, 148], [104, 285], [104, 500]],
};

// ---------- 全階: 工房地面→登り入口→次階の床 ----------
for (let id = 1; id <= 6; id++) {
  const g = makeGame({ techs: CLIMB_TECHS[id] });
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const route = [...(APPROACH[id] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, id, route, {
    seconds: 90,
    done: (_cx, h) => g.grounded && h >= 1920,
  });
  console.log(`${id}F登り全体`, JSON.stringify({
    ok: r.ok, sec: Math.round(r.frames / 6) / 10,
    maxPen: Math.round(r.maxPen * 10) / 10, penWhat: r.penWhat,
    maxCamJump: Math.round(r.maxCamJump), camJumpAt: r.camJumpAt,
    district: r.districtSeq.join(">"), place: r.placeSeq.join(">"),
    screenX: [Math.round(r.minScreenX * 100) / 100, Math.round(r.maxScreenX * 100) / 100],
    screenY: [Math.round(r.minScreenY * 100) / 100, Math.round(r.maxScreenY * 100) / 100],
    minSYAt: r.minSYAt,
    detail: r.detail }));
  check(`${id}F 工房地面から次階の床まで実キーで登り切れる`, r.ok, r.detail);
  check(`${id}F 登りで壁・床へ入り込まない`, r.maxPen <= 2,
    `maxPen=${r.maxPen.toFixed(1)} ${r.penWhat}`);
  check(`${id}F 登りでカメラが跳ばない`, r.maxCamJump <= 60,
    `maxCamJump=${Math.round(r.maxCamJump)}px/frame ${r.camJumpAt}`);
  check(`${id}F 登りで区画が行き来しない`,
    r.districtSeq.length <= 2, r.districtSeq.join(">"));
  check(`${id}F 登りで場所名が行き来しない`,
    r.placeSeq.length <= 3, r.placeSeq.join(">"));
  check(`${id}F 登りで狐が画面端へ押し出されない`,
    r.minScreenX > 0.02 && r.maxScreenX < 0.98 &&
    r.minScreenY > 0.05 && r.maxScreenY < 0.95,
    `screenX=${r.minScreenX.toFixed(2)}..${r.maxScreenX.toFixed(2)} screenY=${r.minScreenY.toFixed(2)}..${r.maxScreenY.toFixed(2)} ${r.minSYAt}`);
}

// ---------- 全コース: 入口からゴールまで周回 ----------
const COURSE_ROUTE: Record<number, [number, number, string?][]> = {
  1: [[900, 0], [1150, 0, "spring"], [1450, 230], [1050, 360],
    [820, 360, "spring"], [1210, 490], [1260, 620], [1440, 760]],
  2: [[1100, 0], [1340, 0], [1480, 300], [1250, 430],
    [1230, 560, "lift"], [1230, 670], [1450, 760]],
  3: [[1100, 0], [1340, 0], [1480, 450], [1250, 570],
    [1330, 690], [1450, 760]],
  4: [[810, 0], [1400, 0, "dashbed4"], [1470, 760, "lift4"]],
  5: [[840, 0], [855, 900, "lift5"], [840, 960], [1500, 900, "glide5"]],
  6: [[1100, 0], [1390, 0], [1399, 590, "chimney6"],
    [1240, 680], [1240, 720], [1500, 900]],
  7: [[900, 0], [1150, 0, "spring"], [1170, 240, "spring"],
    [1050, 470, "spring"], [1240, 640], [1450, 760]],
};
for (let id = 1; id <= 7; id++) {
  const g = makeGame({ techs: COURSE_TECHS[id] });
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 356, 0);
  const clears0 = g.save.stats.clears;
  const coins0 = g.save.coins;
  let clearEvents = 0;
  const origClear = g.clearCourse.bind(g);
  g.clearCourse = () => { clearEvents += 1; origClear(); };
  const r = pilot(g, id, COURSE_ROUTE[id] as [number, number, string?][], {
    seconds: 60,
    done: () => clearEvents >= 1,
  });
  console.log(`${id}コース周回`, JSON.stringify({
    ok: r.ok, sec: Math.round(r.frames / 6) / 10, clearEvents,
    coinsDelta: g.save.coins - coins0,
    maxPen: Math.round(r.maxPen * 10) / 10, penWhat: r.penWhat,
    maxCamJump: Math.round(r.maxCamJump),
    district: r.districtSeq.join(">"), place: r.placeSeq.join(">"),
    detail: r.detail }));
  check(`${id}コース 入口からゴールまで実キーで周回できる`, r.ok, r.detail);
  check(`${id}コース ゴール判定と報酬が1回だけ入る`,
    clearEvents === 1 && g.save.stats.clears === clears0 + 1 &&
    g.save.coins > coins0,
    `clearEvents=${clearEvents} coinsDelta=${g.save.coins - coins0}`);
  check(`${id}コース 壁・床へ入り込まない`, r.maxPen <= 2,
    `maxPen=${r.maxPen.toFixed(1)} ${r.penWhat}`);
}

// ---------- 次階の登り口から降りる／西端から降りる ----------
for (let id = 2; id <= 8; id++) {
  const g = makeGame({ techs: ALL });
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const open = G.CLIMB_OPENING[id] as [number, number];
  place(g, id, (open[0] + open[1]) / 2, 0);
  let maxPen = 0, landedBelow = false, minH = 0;
  for (let i = 0; i < 20; i++) step(g, {});
  for (let i = 0; i < 60 * 8; i++) {
    // ↓は棚に着くたび押し直す実プレイの降り方
    // (2026-12-28: 2F開口の真下は1F登り最上棚h1890
    // =2F床の60px下で、1回の↓ではその棚に着地する。
    // 棚からもう一度↓で下の階へ降りるのが正規の降下)
    step(g, { down: g.grounded && i % 40 < 12 });
    maxPen = Math.max(maxPen, penetration(g).depth);
    const h = FLOOR_Y(id) - (g.py + 44);
    minH = Math.min(minH, h);
    if (i > 30 && g.grounded && h < -60) { landedBelow = true; break; }
  }
  const h = FLOOR_Y(id) - (g.py + 44);
  console.log(`${id}F登り口降下`, JSON.stringify({
    landedBelow, h: Math.round(h), district: g.districtId,
    maxPen: Math.round(maxPen * 10) / 10 }));
  check(`${id}F 登り口の雲棚から下の階へ降りて着地できる`,
    landedBelow && h > -1950, `h=${Math.round(h)} district=${g.districtId}`);
  check(`${id}F 降下で壁・床へ入り込まない`, maxPen <= 2,
    `maxPen=${maxPen.toFixed(1)}`);
}
for (let id = 2; id <= 6; id++) {
  const g = makeGame({ techs: ALL });
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, id, 200, 0);
  let landed = false, fellBelow = false;
  for (let i = 0; i < 60 * 14; i++) {
    const h0 = FLOOR_Y(id) - (g.py + 44);
    if (h0 < -100) fellBelow = true;
    // 西へ歩いて落ち、下の階では工房の地面
    // (cxBelow 200付近) へ寄せて止まる実プレイの降り方
    // (2026-12-28: 旧操縦は着地後も西へ歩き続け、
    // 6Fから5Fを素通りして2階下まで落ちていた)
    const cxB = g.px + 17 - OFF(id - 1);
    // 下の階の棚（登り棚・画廊）に着いたら西へ歩いて
    // 次の棚へ落ち続け、画廊より下（h<-1600）で止まる。
    // 空中ではcxBelow200より西へ行き過ぎないよう東へ
    // 寄せて、地面の西端を素通りしない
    step(g, !fellBelow ? { left: true }
      : g.grounded
        ? (h0 < -1600
          ? { left: cxB > 260, right: cxB < 140 }
          : { left: true })
        : { right: cxB < 200 });
    const h = FLOOR_Y(id) - (g.py + 44);
    if (fellBelow && g.grounded && h < -1600) { landed = true; break; }
  }
  const h = FLOOR_Y(id) - (g.py + 44);
  const cxBelow = g.px + 17 - OFF(id - 1);
  console.log(`${id}F西端降下`, JSON.stringify({
    landed, h: Math.round(h), district: g.districtId,
    cxBelow: Math.round(cxBelow) }));
  check(`${id}F 西端から下の階の工房へ降りて着地できる`,
    landed && h > -2100 && cxBelow > -1400 && cxBelow < 900,
    `h=${Math.round(h)} cxBelow=${Math.round(cxBelow)} district=${g.districtId}`);
}


// ---------- 技なし・対象技OFF・最大装備では登り入口を越えられない ----------
const GATE_TECH: Record<number, string> = {
  1: "double", 2: "triple", 3: "dash", 4: "glide", 5: "rope", 6: "dash",
};
function gateAttempt(id: number, techs: string[], techOff: string[] = []) {
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === id);
  const g = makeGame({ techs, techOff, maxGear: true });
  const entry = def.route[0] as [number, number];
  const gate = def.gate as [number, number];
  const p = place(g, id, entry[0], entry[1]);
  let maxH = p.h(), held = false, reached = false;
  for (let i = 0; i < 60 * 12; i++) {
    const dx = gate[0] - p.cx();
    let jump = false;
    if (g.grounded) jump = true;
    else if (!g.gliding && g.vy > -60 && g.airJumps < g.airJumpMax) jump = !held;
    else if (held && g.vy < -150) jump = true;
    held = jump;
    step(g, { left: dx < -10, right: dx > 10, jump,
      dash: i % 90 === 0, attack: i % 120 === 0 });
    maxH = Math.max(maxH, p.h());
    if (g.grounded && Math.abs(p.cx() - gate[0]) < 75 &&
        Math.abs(p.h() - gate[1]) < 45) reached = true;
    if (p.cx() < -900 || p.cx() > 1800 || p.h() < -200) break;
  }
  return { reached, maxH };
}
for (let id = 1; id <= 6; id++) {
  const gate = GATE_TECH[id] as string;
  const heldBefore = (CLIMB_TECHS[id] as string[]).filter((t) => t !== gate);
  const no = gateAttempt(id, heldBefore);
  const off = gateAttempt(id, CLIMB_TECHS[id] as string[], [gate]);
  check(`${id}F 技なし・最大装備で登り入口ゲートを越えられない`,
    !no.reached, `maxH=${Math.round(no.maxH)}`);
  check(`${id}F 対象技OFF・最大装備で登り入口ゲートを越えられない`,
    !off.reached, `maxH=${Math.round(off.maxH)}`);
}

// ---------- 頂上の星冠判定は1回だけ、離れて戻ればもう1回 ----------
{
  const g = makeGame({ techs: ALL });
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  // 頂上ゴール（SUMMIT_GOAL_X = FLOOR_OFF[8]+1700、台座上60）
  place(g, 8, 1700, 60);
  for (let i = 0; i < 60 * 5; i++) step(g, {});
  check("頂上の星冠判定が立ち続けても1回だけ入る",
    g.save.summitClears === 1 && g.save.crown === true,
    `summitClears=${g.save.summitClears}`);
  place(g, 8, 600, 0);
  for (let i = 0; i < 60; i++) step(g, {});
  place(g, 8, 1700, 60);
  for (let i = 0; i < 60 * 3; i++) step(g, {});
  check("頂上から離れて戻れば星冠判定がもう1回入る",
    g.save.summitClears === 2, `summitClears=${g.save.summitClears}`);
}

// ---------- 探索報酬は立ち続けても1回だけ ----------
for (let id = 1; id <= 8; id++) {
  const def = G.EXPLORE_REWARDS.find(
    (d: any) => d.floor === id && d.tier === 2);
  const scene = G.buildWorld();
  const rw = scene.rewards.find((r: any) => r.id === def.id);
  const g = makeGame({ techs: ALL });
  g.px = rw.x - 17; g.py = rw.y - 44;
  g.vx = 0; g.vy = 0; g.grounded = true;
  g.lastSafe = { x: g.px, y: g.py };
  for (let i = 0; i < 60 * 4; i++) step(g, {});
  const count = g.save.exploreRewards.filter(
    (x: string) => x === def.id).length;
  check(`${id}F 探索報酬が1回だけ入る`, count === 1,
    `${def.name} count=${count}`);
}

// ---------- 通常幅（1280x800）でも登りと周回でカメラが跳ばない ----------
{
  const g = makeGame({ techs: CLIMB_TECHS[4] });
  g.cssW = 1280; g.cssH = 800;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  place(g, 4, 356, 0);
  const def = G.CLIMB_ATHLETIC.find((t: any) => t.floor === 4);
  const route = [...(APPROACH[4] as [number, number, string?][]),
    ...def.route] as [number, number, string?][];
  const r = pilot(g, 4, route, {
    seconds: 90, done: (_cx, h) => g.grounded && h >= 1920 });
  console.log("4F登り通常幅", JSON.stringify({
    ok: r.ok, maxCamJump: Math.round(r.maxCamJump),
    screenX: [Math.round(r.minScreenX * 100) / 100, Math.round(r.maxScreenX * 100) / 100],
    screenY: [Math.round(r.minScreenY * 100) / 100, Math.round(r.maxScreenY * 100) / 100],
    detail: r.detail }));
  check("通常幅でも4F登りが通りカメラが跳ばず狐が画面内",
    r.ok && r.maxCamJump <= 60 && r.minScreenY > 0.02 &&
    r.maxScreenY < 0.98 && r.minScreenX > 0.01 && r.maxScreenX < 0.99,
    `maxCamJump=${Math.round(r.maxCamJump)} ${r.camJumpAt}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
