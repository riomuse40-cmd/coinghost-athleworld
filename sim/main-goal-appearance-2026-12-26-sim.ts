// アスレのゴールを地形と見た目で分かる形にする
// (2026-12-26, SPEC-2026-12-24.2, packet
// main-goal-appearance-2026-12-26)。
// ユーザー報告「アスレのゴールがなくなっている」への是正。
// 是正前は旗＋「ゴール」札（誘導文字）で、仕様の「誘導表示
// なしで地形とゴールの見た目で分かる」に反していた。
// 全コース（1〜7）と頂上のゴール描画を記録用canvasで
// 直接測り（札の文字0件・門の柱が両側・市松帯・双旗・
// 光柱・全コース同じ相対配置）、実キーで全コースを周回して
// ゴール判定がちょうど1回・コインが増えることをassertする。
// 文字列存在確認だけの条件にしない。
//
//   bun sim/main-goal-appearance-2026-12-26-sim.ts
type Call = { m: string; a: any[]; fill: string; stroke: string };
let calls: Call[] = [];
const grad = { addColorStop() {} };
const ctxState: Record<string, any> = { fillStyle: "", strokeStyle: "" };
const ctxStub: any = new Proxy({}, {
  get(_t, p: string) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" ||
        p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    if (p in ctxState) return ctxState[p];
    return (...a: any[]) => {
      calls.push({ m: p, a, fill: String(ctxState.fillStyle),
        stroke: String(ctxState.strokeStyle) });
      return undefined;
    };
  },
  set(_t, p: string, v: any) { ctxState[p] = v; return true; },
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
let failures = 0, passes = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1; else passes += 1;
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
    if (mode === "rope" && !g.grounded && !g.ropeAnchor && g.vy > -80) attack = true;
    if (mode === "chimney5" || mode === "chimney6") {
      if (g.ropeAnchor) {
        jump = true;
        if (g.ropeLen <= 45 && p.h() < wp[1] - 120) { attack = true; jump = false; }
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
    if (g.grounded && dh > 40 && Math.abs(dx) < (dh > 200 ? 300 : 460) &&
        !(dh > 200 && (dx < -10 || Math.abs(g.vx) > 200)) &&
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


// ---------- ゴール描画の直接測定 ----------
// ゴール地点を画面中央に置いて drawSealHall を呼び、
// 記録した描画命令をゴール相対座標で測る。
function measureGoal(quality: string, courseId: number) {
  const g = makeGame({ techs: ALL });
  g.save.quality = quality;
  g.save.cleared = [1, 2, 3, 4, 5, 6];
  g.save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
  const cs = g.scene.courseStarts.find((c: any) => c.courseId === courseId);
  g.viewW = 900; g.viewH = 700;
  g.camX = cs.goalX - 450; g.camY = cs.goalY - 420;
  g.inArena = false;
  calls = [];
  g.drawSealHall(900);
  const gx = cs.goalX, gy = cs.goalY;
  const texts = calls.filter((c) => c.m === "fillText")
    .map((c) => String(c.a[0]));
  const rects = calls.filter((c) => c.m === "fillRect").map((c) => ({
    x: c.a[0] - gx, y: c.a[1] - gy, w: c.a[2], h: c.a[3], fill: c.fill,
  })).filter((r) => Math.abs(r.x) < 220 && r.y > -340 && r.y < 40);
  const pts = calls.filter((c) => c.m === "moveTo" || c.m === "lineTo")
    .map((c) => ({ x: c.a[0] - gx, y: c.a[1] - gy }))
    .filter((p) => Math.abs(p.x) < 220 && p.y > -340 && p.y < 40);
  const arcs = calls.filter((c) => c.m === "arc").map((c) => ({
    x: c.a[0] - gx, y: c.a[1] - gy, r: c.a[2], fill: c.fill,
  })).filter((p) => Math.abs(p.x) < 220 && p.y > -340 && p.y < 40);
  return { texts, rects, pts, arcs, gx, gy };
}
function gateSignature(m: ReturnType<typeof measureGoal>): string {
  // 門の骨格（柱・市松・光柱）の相対配置だけを署名にする
  return m.rects
    .filter((r) => r.h >= 14)
    .map((r) => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}`)
    .sort().join(";");
}
for (const quality of ["normal", "performance", "pretty"]) {
  const sigs: string[] = [];
  for (let id = 1; id <= 7; id++) {
    const m = measureGoal(quality, id);
    const guide = m.texts.filter((t) =>
      t.includes("ゴール") || t.includes("触れる") || t.includes("クリア"));
    check(`${quality} ${id}コース 誘導文字の札0件`,
      guide.length === 0, `texts=${JSON.stringify(m.texts)}`);
    const pillarL = m.rects.some((r) =>
      r.x >= -125 && r.x <= -65 && r.h >= 150 && r.y <= -150);
    const pillarR = m.rects.some((r) =>
      r.x >= 55 && r.x <= 115 && r.h >= 150 && r.y <= -150);
    check(`${quality} ${id}コース 門の柱が両側に立つ`,
      pillarL && pillarR,
      `rects=${m.rects.filter((r) => r.h >= 100).map((r) => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)}x${Math.round(r.h)}`).join(" ")}`);
    const checker = m.rects.filter((r) =>
      r.w >= 10 && r.w <= 24 && r.h >= 10 && r.h <= 24 &&
      r.y >= -235 && r.y <= -150);
    const checkerFills = new Set(checker.map((r) => r.fill));
    check(`${quality} ${id}コース 門の上に市松帯`,
      checker.length >= 12 && checkerFills.size >= 2,
      `checker=${checker.length} fills=${[...checkerFills].join("/")}`);
    const pennantL = m.pts.some((p) => p.x < -60 && p.y < -150);
    const pennantR = m.pts.some((p) => p.x > 60 && p.y < -150);
    check(`${quality} ${id}コース 双旗が門の両端`,
      pennantL && pennantR,
      `pts=${m.pts.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ")}`);
    const light = m.rects.some((r) =>
      Math.abs(r.x + r.w / 2) < 8 && r.w >= 56 && r.h >= 210 &&
      (r.fill.includes("rgba") || r.fill.includes("255")));
    check(`${quality} ${id}コース 光柱が門の中央`,
      light,
      `tall=${m.rects.filter((r) => r.h >= 210).map((r) => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)}x${Math.round(r.h)} ${r.fill}`).join(" ")}`);
    const top = Math.min(...m.rects.map((r) => r.y),
      ...m.pts.map((p) => p.y), ...m.arcs.map((p) => p.y - p.r));
    const width = Math.max(...m.rects.map((r) => r.x + r.w)) -
      Math.min(...m.rects.map((r) => r.x));
    check(`${quality} ${id}コース 近づく前から分かる大きさ`,
      top <= -200 && width >= 190,
      `top=${Math.round(top)} width=${Math.round(width)}`);
    sigs.push(gateSignature(m));
  }
  check(`${quality} 全コース同じ見た目の約束`,
    new Set(sigs).size === 1, `sigs=${new Set(sigs).size}種`);
}
// 頂上: 星冠の上に誘導文字を出さず、同じ門が立つ
{
  const g = makeGame({ techs: ALL });
  g.save.quality = "normal";
  g.viewW = 900; g.viewH = 700;
  // 頂上座標は scene のコース7ゴールから北西へ辿れないので
  // drawTowerDecor / drawSealHall の記録全体から文字を測る
  g.camX = 0; g.camY = -20000; g.inArena = false;
  calls = [];
  g.drawTowerDecor();
  g.drawSealHall(900);
  const texts = calls.filter((c) => c.m === "fillText")
    .map((c) => String(c.a[0]));
  check("頂上 誘導文字0件（星冠に触れる等の札なし）",
    !texts.some((t) => t.includes("触れる") || t.includes("ゴール")),
    `texts=${JSON.stringify(texts)}`);
}

// ---------- 実キーで全コース周回: 判定1回・コイン増 ----------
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
  // ゴール棚に立ち続けても二重に判定しない
  for (let i = 0; i < 180; i++) step(g, {});
  console.log(`${id}コース周回`, JSON.stringify({
    ok: r.ok, sec: Math.round(r.frames / 6) / 10, clearEvents,
    coinsDelta: g.save.coins - coins0, detail: r.detail }));
  check(`${id}コース 入口からゴールまで実キーで周回できる`, r.ok, r.detail);
  check(`${id}コース ゴール判定ちょうど1回・コイン増`,
    clearEvents === 1 && g.save.stats.clears === clears0 + 1 &&
    g.save.coins > coins0,
    `clearEvents=${clearEvents} coinsDelta=${g.save.coins - coins0}`);
}
// 判定範囲を狭めていない: 棚の西端・東端・下通過
{
  const g = makeGame({ techs: ALL });
  const cs = g.scene.courseStarts[0];
  const feet = (x: number, topOff: number, grounded: boolean) =>
    G.goalTouched(x, x, cs.goalY - 44 + topOff, cs.goalY - 44 + topOff,
      grounded, cs.goalX, cs.goalY, cs.goalMinX, cs.goalMaxX);
  check("判定 棚の西端で成立", feet(cs.goalMinX - 10, 0, true) === true,
    `minX=${cs.goalMinX}`);
  check("判定 棚の東端で成立", feet(cs.goalMaxX + 10, 0, true) === true,
    `maxX=${cs.goalMaxX}`);
  check("判定 棚の下では成立しない", feet(cs.goalX, 90, false) === false, "");
  check("判定 棚から離れた場所では成立しない",
    feet(cs.goalMinX - 200, 0, true) === false, "");
}
console.log(failures === 0 ? `ALL PASS ${passes} pass` :
  `${failures} FAILURES ${passes} pass`);
process.exit(failures === 0 ? 0 : 1);
