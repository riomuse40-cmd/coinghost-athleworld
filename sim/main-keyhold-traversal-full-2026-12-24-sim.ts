// キー長押し通しの範囲拡大 (2026-12-24,
// SPEC-2026-12-24.2, packet
// main-keyhold-traversal-full-2026-12-24):
// 前スライス監査の範囲不足（新規1階登階・各階右端探索の
// 進入/発見物/帰還・移動中カメラ）を、出荷Gameの実キー
// 処理（onKeyDown/onKeyUpへkeydown保持・keyupまで物理
// 更新）で固定する。操縦パイロットの判断は
// exploration-patrol-sim と同じで、入力の出し方だけを
// 直接代入から実キー保持へ替えた。
//
// 仕様との衝突の記録: パケットは「新規状態（技なし・
// 壁キックのみ）で2階へ到達」を求めるが、不変仕様は
// 「技は物理的に必須、二段ジャンプが2階への条件」で、
// 技なし到達は技ゲート漏れそのものになる。ゲートを
// 壊さず、新規状態では1階アスレを通って階段が施錠で
// あること、二段ジャンプ取得後に同じ登階ルートで
// 2階の床に立てることを分けて固定する。
//
//   bun sim/main-keyhold-traversal-full-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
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
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fails++;
};
const ALL = ["double", "triple", "dash", "glide", "rope"];
function mk(mut?: (s: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal"; save.muted = true;
  mut?.(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
const ev = (key: string) => ({
  key, repeat: false, target: { tagName: "BODY" },
  preventDefault() {}, timeStamp: performance.now(),
});
const KEYMAP: Record<string, string> = {
  left: "ArrowLeft", right: "ArrowRight", down: "ArrowDown",
  jump: "ArrowUp", dash: "Shift", attack: "f",
};
// 実キー保持ドライバ: 欲しい入力状態との差分だけ
// keydown/keyupを送り、押したキーはkeyupまで保持される。
// 描画も毎フレーム回し、カメラの1フレーム移動量を測る
// （最初の30フレームは初期フレーミングの寄せを除く）。
function makeDriver(g: any) {
  const held = new Set<string>();
  let frames = 0, maxCamDx = 0, maxCamDy = 0;
  let maxExcessX = 0, maxExcessY = 0, teleportGrace = 0;
  let prevCam: [number, number] | null = null;
  let camJumpAt = "";
  let prevPx: number | null = null, prevPy: number | null = null, teleports = 0;
  const step = (inp: any = {}) => {
    for (const k of Object.keys(KEYMAP)) {
      const want = !!inp[k];
      if (want && !held.has(k)) { held.add(k); g.onKeyDown(ev(KEYMAP[k] as string)); }
      if (!want && held.has(k)) { held.delete(k); g.onKeyUp(ev(KEYMAP[k] as string)); }
    }
    g.update(1 / 60);
    frames++;
    g.draw();
    const foxDx = prevPx === null ? 0 : Math.abs(g.px - prevPx);
    const foxDy = prevPy === null ? 0 : Math.abs(g.py - prevPy);
    const teleported = foxDx > 60 || foxDy > 60;
    if (teleported) { teleports++; teleportGrace = 10; }
    else if (teleportGrace > 0) teleportGrace--;
    prevPx = g.px; prevPy = g.py;
    if (prevCam && frames > 30 && !teleported && teleportGrace === 0) {
      const dx = Math.abs(g.camX - prevCam[0]);
      const dy = Math.abs(g.camY - prevCam[1]);
      const excessX = dx - foxDx, excessY = dy - foxDy;
      if (excessX > maxExcessX) {
        maxExcessX = excessX;
        camJumpAt = `f${frames} dx${dx.toFixed(1)} 狐dx${foxDx.toFixed(1)} px${Math.round(g.px)} py${Math.round(g.py)} vx${Math.round(g.vx)} vy${Math.round(g.vy)} dist${g.districtId} gnd${g.grounded}`;
      }
      maxExcessY = Math.max(maxExcessY, excessY);
      maxCamDx = Math.max(maxCamDx, dx);
      maxCamDy = Math.max(maxCamDy, dy);
    }
    prevCam = [g.camX, g.camY];
    if (g.particles.length > 400) g.particles = [];
  };
  const release = () => {
    for (const k of [...held]) { held.delete(k); g.onKeyUp(ev(KEYMAP[k] as string)); }
  };
  return {
    step, release,
    get frames() { return frames; },
    get maxCamDx() { return maxCamDx; },
    get maxCamDy() { return maxCamDy; },
    get camJumpAt() { return camJumpAt; },
    get teleports() { return teleports; },
    get maxExcessX() { return maxExcessX; },
    get maxExcessY() { return maxExcessY; },
  };
}
// カメラ跳びの判定: 1フレームのカメラ移動量から
// 狐自身の移動量を引いた超過分で測る。滑空ダッシュ
// （vx1132）では狐が19px/frame進みカメラも25px動くが
// 跳びではない。向き反転で先読み目標が即時反転した
// ときは狐が数pxしか動かないのにカメラが31-55px
// 跳んだ（是正前実測）。超過12pxを上限とする。
// 本体の上限は狐の移動+720px/s (60Hzで12px)+描画格子
// 1デバイスpx分 (390幅で約1.7px、1280幅で約1.0px)。
const CAM_EXCESS_MAX = 12 + 1.8;

// 棚を順に登る操縦。出荷コードの自動操縦
// （autoWaypointInputの汎用モード）と同じ押し方:
// 地上で跳び、上昇中は押し続け、頂点近くで2フレーム
// 離してから押し直して空中ジャンプを使う。入力は
// 実キー保持ドライバへ渡す。
function climbRoute(
  g: any, d: any, off: number, F: number,
  route: [number, number, string?][],
  until: () => boolean,
): boolean {
  let wi = 0, held = false, rel = 0;
  for (let i = 0; i < 60 * 60; i++) {
    if (until()) return true;
    const cx = g.px + 17 - off, h = F - (g.py + 44);
    while (wi < route.length - 1) {
      const wp = route[wi] as [number, number, string?];
      if (g.grounded &&
          ((Math.abs(cx - wp[0]) < 50 && Math.abs(h - wp[1]) < 60) ||
           (cx > wp[0] + 30 && h > wp[1] - 70) ||
           (Math.abs(cx - wp[0]) < 120 && h > wp[1] + 70))) wi++;
      else break;
    }
    const wp = route[Math.min(wi, route.length - 1)] as
      [number, number, string?];
    const [tx, th, mode] = wp;
    if (wi === route.length - 1 && g.grounded &&
        Math.abs(cx - tx) < 50 && Math.abs(h - th) < 60)
      return true;
    const dx = tx - cx, dh = th - h;
    let jump = false;
    const left = dx < -10, right = dx > 10;
    if (rel > 0) rel--;
    if (mode === "spring") {
      // ばねに任せる。地上で跳ぶとばねを飛び越す
    } else if (g.grounded && dh < -70) {
      // 下の棚へは東端から歩いて落ちる
      d.step({ right: true });
      held = false;
      continue;
    } else if (mode === "gapjump" && g.grounded && dh > 45) {
      // 上段ブロックの隙間（cx580付近）まで走ってから
      // 跳ぶ。ブロック真下で跳ぶと頭突きで跳ね返る。
      jump = cx > 580;
    } else if (g.grounded && dh > 45 && dh <= 560 &&
        Math.abs(dx) < 420) jump = true;
    else if (!g.grounded && dh > 30 &&
        g.vy > (dh > 180 ? -220 : -60) &&
        g.airJumps < g.airJumpMax) {
      if (held) rel = 2; else jump = true;
    } else if (held && !g.grounded && g.vy < -150 && dh > 0)
      jump = true;
    if (rel > 0) jump = false;
    held = jump;
    if (process.env.SIM_DEBUG && i % 300 === 0)
      console.error("climb", i, "wi", wi, "cx", Math.round(cx),
        "h", Math.round(h), "wp", tx, th);
    d.step({ left, right, jump });
  }
  return until();
}

// 探索パイロット（exploration-patrol-simと同じ判断）。
// stepは現在の実キー保持ドライバへ委譲する。
let curDriver: any = null;
function step(g: any, inp: any) { curDriver.step(inp); }
const place = (g: any, x: number, F: number) => {
  g.px = x - 17; g.py = F - 44; g.vx = 0; g.vy = 0;
  g.facing = 1; g.grounded = true;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
};
function driveTo(
  g: any, F: number, targetX: number, maxSec: number,
  until?: () => boolean, 
): { ok: boolean; maxCx: number; sec: number } {
  let jumpHold = 0, airCd = 0, dashCd = 0, blockedT = 0;
  let dir = 1, dirT = 0, maxCx = g.px + 17;
  let prevJump = false, tapQueued = false, tapCd = 32;
  let ropeRel = 0, ropeDone = false, dropCd = 0, retreatT = 0;
  let springLaunched = false, dropPhase = 0;
  const toward = Math.sign(targetX - (g.px + 17)) || 1;
  let bestScore = toward * (g.px + 17), noProgress = 0;
  for (let i = 0; i < 60 * maxSec; i++) {
    const cx = g.px + 17, h = F - (g.py + 44);
    maxCx = Math.max(maxCx, cx);
    if (until ? until()
        : g.grounded && Math.abs(cx - targetX) < 34 && h < 60)
      return { ok: true, maxCx, sec: i / 60 };
    if (airCd > 0) airCd--;
    if (dashCd > 0) dashCd--;
    if (dirT > 0) dirT--;
    else dir = Math.abs(targetX - cx) < 20 ? 0 : Math.sign(targetX - cx);
    // progress is ground gained toward the target: height
    // over the ground route counts against it, so bouncing
    // on a shelf above a ground find is not progress
    const score = toward * cx - h * 0.5;
    if (score > bestScore + 40) {
      bestScore = score; noProgress = 0;
    } else noProgress++;
    // shaft detection: tall walls on both sides whose span
    // covers the climb band above the fox
    const tallNear = (west: boolean) => g.scene.solids.find((sol: any) =>
      !sol.oneWay && sol.h > 200 && sol.icon === "wallkick" &&
      (west ? cx - (sol.x + sol.w) > -10 && cx - (sol.x + sol.w) < 220
            : sol.x - cx > -10 && sol.x - cx < 220) &&
      sol.y < g.py + 44 && sol.y + sol.h > g.py - 500);
    const westWall = tallNear(true), eastWall = tallNear(false);
    if (g.grounded || (!g.ropeAnchor && !westWall && !eastWall))
      ropeDone = false;
    // a lone tall chimney wall blocking the way (the 6F
    // field chimney on the walk home): rope up its face
    const aheadRopeWall = dir > 0 ? eastWall : dir < 0 ? westWall : undefined;
    const loneWall = !ropeDone && aheadRopeWall &&
      !(westWall && eastWall) &&
      (targetX - cx) * dir > 300 &&
      h < F - aheadRopeWall.y - 10;
    const inShaft = !ropeDone && ((westWall && eastWall &&
      (g.ropeAnchor || h < F - Math.min(westWall.y, eastWall.y) - 10)) ||
      loneWall || (g.ropeAnchor && aheadRopeWall));
    if (inShaft) {
      const centerX = westWall && eastWall
        ? (westWall.x + westWall.w + eastWall.x) / 2
        : aheadRopeWall
          ? (dir > 0 ? aheadRopeWall.x - 60
                     : aheadRopeWall.x + aheadRopeWall.w + 60)
          : cx;
      const topH = westWall && eastWall
        ? F - Math.min(westWall.y, eastWall.y)
        : aheadRopeWall ? F - aheadRopeWall.y : h + 100;
      let jump = false, attack = false, rdir = 0;
      if (ropeRel > 0) ropeRel--;
      if (h > topH - 45 && g.ropeAnchor) {
        attack = ropeRel === 0;
        if (attack) { ropeRel = 8; ropeDone = true; }
        rdir = Math.abs(targetX - cx) < 16 ? 0
          : Math.sign(targetX - cx);
      } else if (h > topH - 45) {
        ropeDone = true;
        rdir = Math.abs(targetX - cx) < 16 ? 0
          : Math.sign(targetX - cx);
      } else if (g.ropeAnchor) {
        jump = true;
        rdir = cx > centerX + 7 ? -1 : cx < centerX - 7 ? 1 : 0;
        if (g.ropeLen <= 70) {
          attack = ropeRel === 0;
          if (attack) ropeRel = 8;
          jump = false;
        }
      } else if (g.grounded) {
        jump = true;
        rdir = cx < centerX - 30 ? 1 : cx > centerX + 30 ? -1 : 0;
      } else {
        // ↑を押したまま攻撃キーで真上へ掛ける
        // (2026-12-27: 横向き狙いは横壁の低い面に掛かり
        // 巻き取りが止まった。結晶はない)
        jump = true;
        attack = ropeRel === 0 && g.vy > -120;
        if (attack) ropeRel = 8;
        rdir = 0;
      }
      prevJump = jump;
      step(g, { left: rdir < 0, right: rdir > 0, jump, attack });
      continue;
    }
    // a find overhead with a spring under it: stand on the
    // spring, then steer onto the find while airborne
    const springNear = until && Math.abs(targetX - cx) < 700
      ? g.scene.springs
          .filter((sp: any) =>
            Math.abs(sp.x - targetX) < 230 && Math.abs(sp.y - F) < 60 &&
            !sp.vx)
          .sort((a: any, b: any) =>
            Math.abs(a.x - targetX) - Math.abs(b.x - targetX))[0]
      : undefined;
    if (springNear && g.grounded && h < 100 &&
        Math.abs(cx - springNear.x) > 24) {
      dir = Math.sign(springNear.x - cx); dirT = 2;
    } else if (springNear && !g.grounded) {
      dir = Math.abs(targetX - cx) < 36 ? 0 : Math.sign(targetX - cx);
      dirT = 2;
    }
    let jump = false, dash = false, down = false, wantTap = false;
    if (g.grounded) springLaunched = false;
    else if (g.vy < -1100) springLaunched = true;
    const aheadWallTop = (() => {
      const w = g.scene.solids.find((sol: any) =>
        !sol.oneWay && sol.h > 200 &&
        (dir < 0 ? Math.abs(sol.x + sol.w - (cx - 17)) < 260
                 : Math.abs(sol.x - (cx + 17)) < 260) &&
        g.py + 44 > sol.y && g.py < sol.y + sol.h);
      return w ? F - w.y : -1;
    })();
    // a strong directional spring arc toward the target
    // is ridden out, not tapped or dived away
    const springArc = springLaunched && !g.grounded &&
      Math.abs(g.vx) > 500 && Math.sign(g.vx) === toward;
    const springCruise = springLaunched && !springNear && !springArc &&
      !(aheadWallTop > 0 && aheadWallTop < h + 160) &&
      // a high return arc (no find overhead) is flown
      // out with air jumps and the glide, never dived
      // onto the spiked shelves below it
      !(!until && h > 600);
    if (springCruise && g.vy > -200 && h > 150) down = true;
    // jump over springs that are not the climb spring for
    // this find, instead of being launched past it
    if (until && springNear && !g.grounded && dashCd === 0 && dir !== 0 &&
        !westWall && !eastWall &&
        g.scene.springs.some((sp: any) =>
          sp !== springNear && Math.abs(sp.y - F) < 60 &&
          Math.abs(sp.x - cx) < 70 && h < 120 &&
          (targetX - sp.x) * dir > 600)) {
      dash = true; dashCd = 70;
    }
    if (until && g.grounded && h < 60 && dir !== 0 &&
        jumpHold === 0 && g.scene.springs.some((sp: any) =>
          sp !== springNear && Math.abs(sp.y - F) < 60 &&
          (sp.x - cx) * dir > 20 && (sp.x - cx) * dir < 115 &&
          (targetX - sp.x) * dir > 0)) {
      jumpHold = 18;
    }
    if (g.grounded && dir !== 0 && Math.abs(g.vx) < 30 && i > 20)
      blockedT++; else blockedT = 0;
    if (blockedT > 8 && jumpHold === 0) { jumpHold = 24; blockedT = 0; }
    // dead-end shelf or roof: no progress toward the
    // target for six seconds while high over the ground
    // route — stop jumping, walk back the way the fox
    // came, drop to the ground route and approach again
    // underneath (hanging pillars end above head height)
    if (dropCd > 0) dropCd--;
    if (noProgress > (springNear ? 600 : 360) && h > 80 &&
        g.grounded && dropCd === 0 && !westWall && !eastWall) {
      retreatT = 100; dropCd = 170; noProgress = 0; jumpHold = 0;
    }
    if (retreatT > 0) {
      retreatT--; dir = -toward; dirT = 2;
      jumpHold = 0;
      if (!g.grounded && g.vy > -100) down = true;
      if (g.grounded && g.standingOneWay && h > 120) {
        // fresh down press drops through the shelf
        if (dropPhase === 0) dropPhase = 2;
      }
    }
    if (dropPhase === 2) { down = false; jump = false; dropPhase = 1; }
    else if (dropPhase === 1) { down = true; jump = false; dropPhase = 0; }
    // target is overhead (high shard, lookout): jump
    // from under it and let air jumps / springs climb
    if (until && g.grounded && Math.abs(targetX - cx) < 46 &&
        h < 100 && jumpHold === 0 && !springNear) {
      jumpHold = 24; dir = 1; dirT = 20;
    }
    if (until && g.grounded && Math.abs(targetX - cx) < 420 &&
        h >= 100 && !g.standingOneWay && !springNear) {
      dir = toward; dirT = 2;
    }
    // standing on a one-way shelf right over a ground
    // find: drop through it onto the find
    if (until && g.grounded && g.standingOneWay && h >= 100 &&
        Math.abs(targetX - cx) < 80 && !springNear &&
        dropPhase === 0) {
      dropPhase = 2;
    }
    // on a high shelf with a ground target far away: drop
    // to the ground route instead of shelf-hopping into
    // hanging pillars (chimney rest ledges excluded)
    if (g.grounded && g.standingOneWay && h > 200 &&
        Math.abs(targetX - cx) > 400 && !springNear &&
        !westWall && !eastWall && dropPhase === 0) {
      dropPhase = 2;
    }
    // on a shelf under a spring-climb find: drop to the
    // spring and launch again with air jumps
    if (until && g.grounded && g.standingOneWay && h > 200 &&
        springNear && Math.abs(targetX - cx) < 420 &&
        dropPhase === 0) {
      dropPhase = 2;
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    const wallSide = (west: boolean) => g.scene.solids.find((sol: any) =>
      (west ? Math.abs(sol.x + sol.w - (cx - 17)) < 70
            : Math.abs(sol.x - (cx + 17)) < 70) &&
      g.py + 44 > sol.y && g.py < sol.y + sol.h && sol.h > 200);
    const aheadWall = wallSide(dir < 0);
    const deepShaft = aheadWall && F - aheadWall.y > h + 260;
    const inChimney = !!wallSide(true) && !!wallSide(false);
    if (!g.grounded && !g.gliding && g.vy > (springArc ? -450 : -120) && airCd === 0 &&
        g.airJumps < g.airJumpMax &&
        (Math.abs(g.vx) < 170 || springNear ||
          (springLaunched && h > 500 && h < 1100) ||
          (!until && h > 550 && aheadWallTop > h &&
            aheadWallTop < h + 220)) &&
        !springCruise && retreatT === 0) {
      wantTap = true; tapCd = 20;
    }
    if (!g.grounded && airCd === 0 &&
        g.airJumps >= g.airJumpMax && g.vy > -80 &&
        (inChimney || deepShaft)) {
      wantTap = true; tapCd = 14;
      dir = dir === 1 ? -1 : 1; dirT = 17;
    } else if (!g.grounded && !g.gliding && airCd === 0 &&
        g.airJumps >= g.airJumpMax && g.vy > 80 && !springNear &&
        (!springCruise || (!until && springLaunched && h > 600)) &&
        retreatT === 0) {
      wantTap = true; tapCd = 32; // open the glide
    }
    // spike bed ahead at feet level: jump, then air-dash
    const spikeAhead = g.scene.spikes.some((sp: any) =>
      dir > 0
        ? sp.x > cx && sp.x < cx + 90 &&
          Math.abs(sp.y + sp.h - F) < 40
        : sp.x + sp.w < cx && sp.x + sp.w > cx - 90 &&
          Math.abs(sp.y + sp.h - F) < 40);
    const lowCeil = g.scene.spikes.some((sp: any) =>
      Math.abs(sp.y + sp.h - F) < 40 &&
      g.scene.solids.some((sol: any) => !sol.oneWay &&
        sol.y + sol.h > F - 220 && sol.y + sol.h < F - 50 &&
        sol.x < sp.x + sp.w && sol.x + sol.w > sp.x));
    if (g.grounded && spikeAhead && lowCeil && dashCd === 0) {
      dash = true; dashCd = 70;
    } else if (g.grounded && spikeAhead && jumpHold === 0) jumpHold = 10;
    if (!g.grounded && !g.gliding && dashCd === 0 && g.vy > -200 &&
        g.scene.spikes.some((sp: any) =>
          cx > sp.x - 160 && cx < sp.x + sp.w + 40 &&
          Math.abs(sp.y + sp.h - F) < 40)) {
      dash = true; dashCd = 90;
    }
    if (g.gliding) {
      if (Math.abs(targetX - cx) < 500) {
        jump = false;
        // dive to land instead of circling low over a find
        down = h > 520 || h < 450;
      } else if (Math.abs(g.vx) < 200 && h > 300) {
        // stalled glide: dive to regain speed first
        jump = false; down = true;
      } else {
        // far target: climb the glide over shelves and
        // walls, dive only to bank momentum high up
        jump = h < 880;
        down = h > 1040;
      }
    }
    // a tap must be a fresh press: release for one frame
    // first if jump is still held from the ground jump
    if (tapQueued) { jump = true; tapQueued = false; airCd = tapCd; jumpHold = 24; }
    else if (wantTap && prevJump) { jump = false; tapQueued = true; }
    else if (wantTap) { jump = true; airCd = tapCd; jumpHold = 24; }
    prevJump = jump;
    if (process.env.SIM_TRACE && i % 20 === 0)
      console.error("trace", Math.round(cx), Math.round(h),
        Math.round(g.vx), Math.round(g.vy), g.grounded, g.gliding,
        g.airJumps, dir, jump, noProgress, dropCd, dropPhase,
        g.standingOneWay, down, !!g.ropeAnchor, ropeDone);
    step(g, { left: dir < 0, right: dir > 0, jump, dash, down });
  }
  return { ok: false, maxCx, sec: maxSec };
}

// floor 4 gate route: lift to the cloud, jump chain, glide
// the descending spiked shelves, land east of the wall and
// walk to the pedestal
function driveGlideGate(
  g: any, S: number, F: number, pedX: number, weaponId: string,
  maxSec: number,
): { ok: boolean; maxCx: number } {
  let phase = 0, jumpHold = 0, airCd = 0, maxCx = g.px + 17;
  for (let i = 0; i < 60 * maxSec; i++) {
    const cx = g.px + 17, rel = cx - S, h = F - (g.py + 44);
    maxCx = Math.max(maxCx, cx);
    if (g.save.ownedWeapons.includes(weaponId))
      return { ok: true, maxCx };
    if (airCd > 0) airCd--;
    let dir = 1, jump = false, down = false;
    if (phase === 0) { // board the lift, ride it up
      if (h < 100) {
        dir = 1;
        if (g.grounded && rel > 2960 && jumpHold === 0) jumpHold = 14;
      } else dir = Math.abs(rel - 3145) < 12 ? 0 : Math.sign(3145 - rel);
      if (h > 690 && g.grounded) phase = 1;
    } else if (phase === 1) { // lift top -> cloud
      dir = g.grounded && h > 800 ? 0 : -1;
      if (g.grounded && h > 600 && h < 800 && jumpHold === 0)
        jumpHold = 14;
      if (g.grounded && h > 800) phase = 2;
    } else if (phase === 2) { // jump chain -> glide east
      dir = g.gliding ? 1 : 0;
      if (g.grounded && jumpHold === 0) jumpHold = 14;
      if (!g.grounded && !g.gliding && g.vy > -40 && airCd === 0 &&
          g.airJumps < g.airJumpMax) { jump = true; airCd = 16; }
      if (!g.grounded && !g.gliding && airCd === 0 &&
          g.airJumps >= g.airJumpMax && g.vy > 80) {
        jump = true; airCd = 16;
      }
      if (g.gliding) { jump = false; down = rel > 3750; }
      if (rel > 3900 && h < 60) phase = 3;
    } else {
      return { ok: driveTo(g, F, pedX, 30,
        () => g.save.ownedWeapons.includes(weaponId)).ok, maxCx };
    }
    if (jumpHold > 0) { jump = true; jumpHold--; }
    step(g, { left: dir < 0, right: dir > 0, jump, down });
  }
  return { ok: false, maxCx };
}

// high finds (upper cache, technique find, shard,
// lookout): climb the shelf steps toward the find the
// way a player does — pick the lowest shelf above the
// feet on the way to the find, jump/air-jump onto it,
// repeat. The generic driveTo pilot penalises height
// and never climbs a shelf route on purpose, so without
// this the rebuilt per-floor terrain (2026-12-24) could
// not be proven reachable even where its steps are
// plain. Reach conditions themselves are unchanged.
function climbFind(
  g: any, F: number, targetX: number, targetY: number,
  until: () => boolean, 
): { ok: boolean } {
  const targetH = F - targetY;
  const climbTo = (tx: number, ty: number, sec: number) => {
    let jumpHold = 0, tapCd = 0;
    for (let i = 0; i < 60 * sec; i++) {
      if (until()) return true;
      const cx = g.px + 17, feet = g.py + 44;
      if (g.grounded && Math.abs(feet - ty) < 8 &&
          Math.abs(cx - tx) < 110) return true;
      const dir = Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx);
      let jump = false;
      if (tapCd > 0) tapCd--;
      if (g.grounded && feet > ty + 40 && jumpHold === 0)
        jumpHold = 16;
      if (jumpHold > 0) {
        jump = true; jumpHold--;
        if (jumpHold === 0) tapCd = 5;
      } else if (!g.grounded && g.vy > -60 && feet > ty + 30 &&
          tapCd === 0) {
        jump = true; tapCd = 9;
      }
      step(g, { left: dir < 0, right: dir > 0, jump });
    }
    return until();
  };
  for (let hop = 0; hop < 14 && !until(); hop++) {
    const cx = g.px + 17, feetH = F - (g.py + 44);
    // the lowest shelf above the feet: stepping stones
    // in order up to the find's own shelf
    const candidates = g.scene.solids
      .filter((sol: any) => sol.oneWay &&
        ["cloud", "platform", "ice"].includes(sol.kind) &&
        F - sol.y > feetH + 70 &&
        F - sol.y <= targetH + 90 &&
        sol.x + sol.w > cx - 500 && sol.x < targetX + 250 &&
        sol.y <= F && sol.y > F - 1700)
      .sort((a: any, b: any) => (F - a.y) - (F - b.y));
    const shelf = candidates[0];
    if (process.env.SIM_DEBUG)
      console.error("hop", hop, "cx", Math.round(cx), "feetH",
        Math.round(feetH), "shelf", shelf &&
        [shelf.x, F - shelf.y, shelf.w, shelf.kind]);
    if (!shelf) break;
    climbTo(Math.min(Math.max(targetX, shelf.x + 40),
      shelf.x + shelf.w - 40), shelf.y, 25);
  }
  if (!until())
    climbTo(targetX, targetY + 22, 25);
  return { ok: until() };
}


// ----- 新規状態: 未開放漏れ・階段施錠・遮蔽 -----
const scene = G.buildWorld();
{
  const g = mk();
  check("新規状態で決闘・転生・試し跳びの庭が未開放",
    !g.duelUnlocked() && !g.rebirthUnlocked() && !g.practiceUnlocked());
  const stair = scene.doors.find(
    (d: any) => d.kind === "stair");
  check("新規状態で接触移動の階段が無く、登りは技ゲート",
    !stair && g.districtId === 1 &&
    (G.CLIMB_ATHLETIC ?? []).length === 6,
    `stair=${!!stair}`);
  check("黒ポリゴン遮蔽が復活していない",
    !/wallShadow|shadowPolygon|黒い多角形/.test(gameSrc));
  // 壁の向こうは映らない（2026-12-25: 遮蔽クリップ廃止、
  // カメラの区画制限）。封印内に立つとカメラ左端は封印
  // 西壁より西へ行かず、西の画廊は画面外で、狐は画面内。
  const b = G.cameraCompartmentBounds({
    districtId: 1, px: 1400 + 1500 - 17, py: 700 - 300 - 22,
    inArena: false, inPractice: false });
  const c = G.clampCameraToBounds(
    1400 + 1500 - 290, 700 - 300 - 627, 580, 1255, b);
  check("壁の向こう（西の画廊）はカメラ制限で映らない",
    c.x >= 1400 + 736 && 1400 + 200 < c.x &&
      1400 + 1500 - c.x >= 0 && 1400 + 1500 - c.x <= 580,
    `camX=${Math.round(c.x)} 画面x=${Math.round(1400 + 1500 - c.x)}`);
  check("遮蔽クリップの関数が残っていない",
    G.wallOccluders === undefined &&
      G.visibilityPolygon === undefined);
}

// ----- 新規状態: 実キー保持で1階アスレを通る -----
{
  const g = mk();
  const d = makeDriver(g); curDriver = d;
  const ok = climbRoute(g, d, 1400, 700,
    [[1150, 0, "spring"], [1450, 230, "spring"],
     [1050, 360], [1210, 490], [1260, 620], [1440, 760]],
    () => g.save.stats.clears > 0);
  d.release();
  check("新規状態の実キー保持で1階アスレを通って1周する",
    ok && g.save.stats.clears >= 1 && g.districtId === 1,
    `frames=${d.frames} purse=${g.purse()} 位置=(${Math.round(g.px)},${Math.round(g.py)})`);
  check("新規状態の移動中カメラ跳びなし",
    d.maxExcessX <= CAM_EXCESS_MAX && d.maxExcessY <= CAM_EXCESS_MAX,
    `最大dx=${d.maxCamDx.toFixed(1)} 最大dy=${d.maxCamDy.toFixed(1)} 超過=${d.maxExcessX.toFixed(1)}/${d.maxExcessY.toFixed(1)} 上限${CAM_EXCESS_MAX} ${d.camJumpAt}`);
}

// ----- 二段ジャンプ取得後: 登階ルートで2階の床へ -----
{
  const g = mk((s) => { s.upgrades.double = 1; s.cleared = [1]; });
  const d = makeDriver(g); curDriver = d;
  const okCourse = climbRoute(g, d, 1400, 700,
    [[1150, 0, "spring"], [1450, 230, "spring"],
     [1050, 360], [1210, 490], [1260, 620], [1440, 760]],
    () => g.save.stats.clears > 0);
  // 工房の画廊→上段ブロック上→左棚→屋根の柱→階段
  const climbDef = G.CLIMB_ATHLETIC.find((t: any) => t.floor === 1);
  const ok = okCourse && climbRoute(g, d, 1400, 700,
    [[420, 285], [664, 428, "gapjump"],
     ...climbDef.route.slice(1)], () => g.districtId === 2);
  for (let i = 0; i < 180; i++) d.step({});
  d.release();
  check("二段ジャンプ取得後の登階で2階の床に立つ",
    ok && g.districtId === 2 && g.grounded &&
    Math.abs(g.py + 44 - (700 - 1950)) < 2,
    `frames=${d.frames} 位置=(${Math.round(g.px)},${Math.round(g.py)}) feet=${Math.round(g.py + 44)}`);
  check("登階中のカメラ跳びなし",
    d.maxExcessX <= CAM_EXCESS_MAX && d.maxExcessY <= CAM_EXCESS_MAX,
    `最大dx=${d.maxCamDx.toFixed(1)} 最大dy=${d.maxCamDy.toFixed(1)} 超過=${d.maxExcessX.toFixed(1)}/${d.maxExcessY.toFixed(1)} 上限${CAM_EXCESS_MAX} ${d.camJumpAt}`);
}

// ----- 通常幅（1280x800）でもカメラ跳びなし -----
{
  const g = mk();
  g.cssW = 1280; g.cssH = 800;
  const d = makeDriver(g); curDriver = d;
  const ok = climbRoute(g, d, 1400, 700,
    [[1150, 0, "spring"], [1450, 230, "spring"],
     [1050, 360], [1210, 490], [1260, 620], [1440, 760]],
    () => g.save.stats.clears > 0);
  d.release();
  check("通常幅1280の実キー保持で1階アスレを通る",
    ok && g.save.stats.clears >= 1,
    `frames=${d.frames} view=${Math.round(g.viewW)}x${Math.round(g.viewH)}`);
  check("通常幅1280の移動中カメラ跳びなし",
    d.maxExcessX <= CAM_EXCESS_MAX && d.maxExcessY <= CAM_EXCESS_MAX,
    `最大dx=${d.maxCamDx.toFixed(1)} 最大dy=${d.maxCamDy.toFixed(1)} 超過=${d.maxExcessX.toFixed(1)}/${d.maxExcessY.toFixed(1)} 上限${CAM_EXCESS_MAX} ${d.camJumpAt}`);
}

// ----- 各階右端探索: 進入→発見物→入口より西へ帰還 -----
const FLOORS = [
  { id: 1, S: 3360, F: 700 }, { id: 2, S: 3060, F: -1250 },
  { id: 3, S: 3520, F: -3200 }, { id: 4, S: 3980, F: -5150 },
  { id: 5, S: 4440, F: -7100 }, { id: 6, S: 4900, F: -9050 },
  { id: 7, S: 5820, F: -12950 },
];
for (const f of FLOORS) {
  const g = mk((s) => {
    for (const t of ALL) s.upgrades[t] = 1;
    s.cleared = [1, 2, 3, 4, 5, 6];
  });
  const d = makeDriver(g); curDriver = d;
  g.districtId = f.id;
  const reward = G.EXPLORE_REWARDS.find(
    (r: any) => r.floor === f.id && r.tier === 1);
  place(g, f.S + 100, f.F);
  const entranceX = f.S + 100;
  let entered = false;
  if (f.id === 4) {
    const ped = scene.pedestals.find((x: any) => x.floorId === 4);
    const drop = G.EXPLORE_DROPS.find((x: any) => x.floor === 4);
    driveTo(g, f.F, f.S + 2900, 60);
    entered = driveGlideGate(g, f.S, f.F, ped.x, drop.weaponId, 60).ok;
  }
  const go = driveTo(g, f.F, reward.x, 240,
    () => g.save.exploreRewards.includes(reward.id));
  const gotAt = Math.round(g.px + 17);
  const goFrames = d.frames;
  // 帰還: 入口より西（S-300の地上）まで歩いて戻る。
  // 4階の滑空の門は地上が塞がれているため、門の東の
  // 段々を登って滑空で西へ渡る実経路を通る。
  let backOk = false;
  if (f.id === 4) {
    const toGate = driveTo(g, f.F, f.S + 4600, 240);
    const Gt = f.S + 3600;
    const climbStep = (tx: number, ty: number) => {
      let jumpHold = 0, tapCd = 0;
      for (let i = 0; i < 60 * 25; i++) {
        const cx = g.px + 17, feet = g.py + 44;
        if (g.grounded && Math.abs(feet - ty) < 8 &&
            Math.abs(cx - tx) < 100) return true;
        const dir = Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx);
        let jump = false;
        if (tapCd > 0) tapCd--;
        if (g.grounded && feet > ty + 40 && jumpHold === 0) jumpHold = 16;
        if (jumpHold > 0) {
          jump = true; jumpHold--;
          if (jumpHold === 0) tapCd = 5;
        } else if (!g.grounded && g.vy > -60 && feet > ty + 30 && tapCd === 0) {
          jump = true; tapCd = 9;
        }
        step(g, { left: dir < 0, right: dir > 0, jump });
      }
      return false;
    };
    const up = climbStep(Gt + 560, f.F - 260) &&
      climbStep(Gt + 400, f.F - 520) &&
      climbStep(Gt + 200, f.F - 700);
    let tapCd = 0, jumpHold = 14, minCx = 1e9;
    for (let i = 0; i < 60 * 25 && minCx > -700; i++) {
      let jump = false;
      if (tapCd > 0) tapCd--;
      if (g.grounded && jumpHold === 0 && g.px + 17 < Gt + 200)
        jumpHold = 14;
      if (jumpHold > 0) {
        jump = true; jumpHold--;
        if (jumpHold === 0) tapCd = 5;
      } else if (!g.grounded && g.vy > -60 && tapCd === 0 &&
          g.airJumps < 2) {
        jump = true; tapCd = 9;
      } else if (!g.grounded) jump = true;
      step(g, { left: true, jump, dash: !g.grounded && i % 90 === 0 });
      minCx = Math.min(minCx, g.px + 17 - Gt);
    }
    for (let i = 0; i < 60 * 40; i++) {
      if (g.grounded && g.px + 17 < Gt - 500 &&
          f.F - (g.py + 44) < 160) break;
      step(g, { left: true, jump: !g.grounded });
    }
    const west = driveTo(g, f.F, f.S - 300, 120);
    backOk = toGate.ok && up && minCx < -700 && west.ok;
  } else {
    backOk = driveTo(g, f.F, f.S - 300, 240).ok;
  }
  d.release();
  check(`${f.id}階 右端探索へ進入し発見物「${reward.name}」に到達`,
    go.ok && g.save.exploreRewards.includes(reward.id) &&
    (f.id !== 4 || entered),
    `入口x=${entranceX} 発見物=(${reward.x},${reward.y}) 到達cx=${gotAt} frames=${goFrames}`);
  check(`${f.id}階 探索から入口より西へ帰還`,
    backOk && g.px + 17 < f.S,
    `帰還cx=${Math.round(g.px + 17)} 入口帯x=${f.S} frames=${d.frames}`);
  check(`${f.id}階 探索往復のカメラ跳びなし`,
    d.maxExcessX <= CAM_EXCESS_MAX && d.maxExcessY <= CAM_EXCESS_MAX,
    `最大dx=${d.maxCamDx.toFixed(1)} 最大dy=${d.maxCamDy.toFixed(1)} 超過=${d.maxExcessX.toFixed(1)}/${d.maxExcessY.toFixed(1)} 上限${CAM_EXCESS_MAX} ${d.camJumpAt}`);
}

console.log(fails === 0 ? "ALL PASS" : `FAIL ${fails}件`);
process.exit(fails === 0 ? 0 : 1);
