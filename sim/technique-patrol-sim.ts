// Technique patrol measurement (2026-12-23,
// SPEC-2026-12-23.5): the five bought techniques'
// individual ON/OFF switches (二段/三段/ダッシュ/滑空/
// 星屑ロープ; 1-5 keys in that order), the always-on
// wall-kick bounce (no purchase, no OFF switch, repeated
// kicks never gain height), and the glide opening rules,
// measured
// by driving the shipped Game headlessly in the practice
// garden (stub canvas/DOM, the techgate-sim pattern) with
// every technique owned, plus source asserts on the HUD
// toggle chips.
//
//   bun sim/technique-patrol-sim.ts
//
// Checks:
//   toggle - 二段/三段ジャンプ, ダッシュ, 滑空, 星屑ロープ
//            each switch off alone: that technique never
//            fires and the others still do; switching
//            back on restores it; the OFF state survives
//            a save round-trip. 壁キック is not a bought
//            technique: it bounces off a wall from a fresh
//            save, cannot be switched off, and repeated
//            kicks in one airborne stretch never climb
//   glide  - holding ↑ from the ground never opens the
//            wings; a fresh airborne press while the
//            triple jump remains spends the air jump
//            instead, and the wings open only on a later
//            falling press once every air jump is spent
//   dive   - ↓ dive builds glide speed, then ↑ flare
//            returns at least 80% of the height the dive
//            spent (and of the pre-dive altitude)
//   core   - fresh 150 coins, one 1F lap paid as a lump
//            sum (shown = granted), head-butt tag price
//            = paid, bulk quote = paid
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const TECHS = ["double", "triple", "dash", "glide", "rope"];
function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of TECHS) save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  g.save.crown = true; g.enterPractice();
  return g;
}
function step(g: any, inp: any = {}) {
  const prev = g.input;
  const next = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false, ...inp,
  };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false;
  g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}
// garden floor height, read off the spawn the game chose
const floorYOf = (g: any) => g.py + 44;
function place(g: any, x: number, alt: number, vy = 0) {
  const floorY = floorYOf(makeGame());
  g.px = x;
  g.py = floorY - alt - 44;
  g.vx = 0;
  g.vy = vy;
  g.grounded = alt === 0;
  g.airJumps = 0;
  g.gliding = false;
  g.dashTime = 0;
  g.airDashUsed = false;
  g.jumpBuffer = 0;
  g.coyote = 0;
  g.input = {
    left: false, right: false, down: false,
    jump: false, dash: false, attack: false,
  };
  return floorY;
}

// ground jump, then fresh airborne presses every 30
// frames: how many air jumps actually fire
function airJumpRun(off: string[]) {
  const g = makeGame();
  for (const t of off) g.toggleTech(t);
  place(g, 1850, 0);
  let glided = false, used = 0;
  for (let f = 0; f < 150; f++) {
    step(g, { jump: f % 30 < 12 });
    if (g.gliding) glided = true;
    used = Math.max(used, g.airJumps);
  }
  return { max: g.airJumpMax, used, glided, g };
}
function dashRun(off: string[]) {
  const g = makeGame();
  for (const t of off) g.toggleTech(t);
  place(g, 2050, 600);
  let sawDash = false, maxVx = 0;
  for (let f = 0; f < 40; f++) {
    step(g, { right: true, dash: f === 2 });
    if (g.dashTime > 0) sawDash = true;
    maxVx = Math.max(maxVx, g.vx);
  }
  return { sawDash, maxVx, g };
}
function glideRun(off: string[]) {
  const g = makeGame();
  for (const t of off) g.toggleTech(t);
  place(g, 3600, 2000, 500);
  g.airJumps = g.airJumpMax; // every air jump spent
  let glided = false;
  for (let f = 0; f < 60; f++) {
    step(g, { right: true, jump: f === 2 });
    if (g.gliding) glided = true;
  }
  return { glided, g };
}
function wallkickRun(off: string[]) {
  const g = makeGame();
  for (const t of off) g.toggleTech(t);
  // the garden's friendly wall-kick tower face at x=2480.
  // airStartY is the height the fox left the ground from
  // (the game records it on every grounded step); the
  // first kick hops from there, later kicks only bounce
  // sideways and check the fall, never gaining height.
  // rising press: a falling fresh press with every air
  // jump spent opens the wings first (glide priority),
  // so the kick is isolated on the way up
  place(g, 2480 - 34 - 4, 600, -100);
  g.airJumps = g.airJumpMax; // isolate the kick itself
  g.airStartY = g.py;
  g.airKicks = 0;
  g.lastKickSol = null;
  g.lastKickLock = 0;
  g.wallCoyote = 0;
  let kicked = false, minVy = 0, awayVx = 0;
  for (let f = 0; f < 30; f++) {
    step(g, { right: true, jump: f < 3 });
    minVy = Math.min(minVy, g.vy);
    awayVx = Math.min(awayVx, g.vx);
    // bounce = thrown away from the wall (vx strongly
    // negative) with the fall checked into a hop
    if (g.vy < -500 && g.vx < -200) kicked = true;
  }
  return { kicked, minVy, awayVx, g };
}
// fresh save, nothing bought, tower (not the garden where
// techniques are lent): steer into a tall wall and keep
// kicking; the bounce must fire and the height gained
// must stay inside the first hop, ending on the ground
// below the start -- repeated kicks never climb a wall
function freshWallkickClimbRun() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  const wall = g.scene.solids.find(
    (s: any) => s.h >= 1500 && s.w <= 60 && !s.oneWay);
  g.px = wall.x - 36;
  g.py = wall.y + 300;
  g.vx = 0; g.vy = 0; g.grounded = false;
  g.airJumps = 99; // no air jump may answer the press
  g.airStartY = g.py;
  g.airKicks = 0;
  g.lastKickSol = null;
  g.lastKickLock = 0;
  g.camX = g.px - 300; g.camY = g.py - 400;
  g.viewW = 900; g.viewH = 700;
  const y0 = g.py;
  let minPy = g.py, maxKicks = 0, firstKickVy = 0, firstKickVx = 0;
  for (let f = 0; f < 60 * 15 && !g.grounded; f++) {
    step(g, { right: true, jump: f % 10 < 8 });
    minPy = Math.min(minPy, g.py);
    if (g.airKicks > maxKicks) {
      maxKicks = g.airKicks;
      if (maxKicks === 1) {
        firstKickVy = g.vy;
        firstKickVx = g.vx;
      }
    }
  }
  return {
    gain: y0 - minPy, maxKicks, firstKickVy, firstKickVx,
    grounded: g.grounded, endBelowStart: g.py > y0,
    upgrades: { ...save.upgrades },
  };
}

// ---- every technique on: the baseline ----
{
  const aj = airJumpRun([]);
  check("全技入: 空中ジャンプ2回",
    aj.max === 2 && aj.used === 2,
    `airJumpMax=${aj.max} used=${aj.used}`);
  const d = dashRun([]);
  check("全技入: ダッシュ発動",
    d.sawDash && d.maxVx > 700,
    `dashTime検出=${d.sawDash} maxVx=${d.maxVx.toFixed(0)}`);
  const gl = glideRun([]);
  check("全技入: 滑空が開く", gl.glided, `gliding=${gl.glided}`);
  const wk = wallkickRun([]);
  check("全技入: 壁キックが横へ跳ねて落下を止める",
    wk.kicked,
    `kicked=${wk.kicked} minVy=${wk.minVy.toFixed(0)} awayVx=${wk.awayVx.toFixed(0)}`);
}

// ---- each technique off alone: only it goes silent ----
{
  const dbl = airJumpRun(["double"]);
  const dblDash = dashRun(["double"]);
  check("二段切: 空中ジャンプは三段の1回だけ・ダッシュは発動",
    dbl.max === 1 && dbl.used === 1 && dblDash.sawDash,
    `airJumpMax=${dbl.max} used=${dbl.used} dash=${dblDash.sawDash}`);
  const tpl = airJumpRun(["triple"]);
  const tplGlide = glideRun(["triple"]);
  check("三段切: 空中ジャンプは二段の1回だけ・滑空は開く",
    tpl.max === 1 && tpl.used === 1 && tplGlide.glided,
    `airJumpMax=${tpl.max} used=${tpl.used} glide=${tplGlide.glided}`);
  const both = airJumpRun(["double", "triple"]);
  check("二段・三段とも切: 空中ジャンプ0回",
    both.max === 0 && both.used === 0,
    `airJumpMax=${both.max} used=${both.used}`);
  const d = dashRun(["dash"]);
  const dAj = airJumpRun(["dash"]);
  check("ダッシュ切: ダッシュ不発・空中ジャンプは2回",
    !d.sawDash && d.maxVx < 700 && dAj.used === 2,
    `dashTime検出=${d.sawDash} maxVx=${d.maxVx.toFixed(0)} airJumps=${dAj.used}`);
  const gl = glideRun(["glide"]);
  const glDash = dashRun(["glide"]);
  const glAj = airJumpRun(["glide"]);
  check("滑空切: 翼が開かない・ダッシュと空中ジャンプは発動",
    !gl.glided && glDash.sawDash && glAj.used === 2,
    `gliding=${gl.glided} dash=${glDash.sawDash} airJumps=${glAj.used}`);
  // 壁キック has no OFF switch and no purchase: trying to
  // toggle it changes nothing, the bounce still fires,
  // and a fresh save with nothing bought bounces too --
  // but repeated kicks never climb the wall
  const wkG = makeGame();
  const toggleResult = wkG.toggleTech("wallkick");
  const wk = wallkickRun(["wallkick"]);
  const wkAj = airJumpRun(["wallkick"]);
  check("壁キックは切れない・反発は残る・空中ジャンプは2回",
    toggleResult === true && wkG.techOn("wallkick") &&
      !wkG.save.techOff.includes("wallkick") &&
      wk.kicked && wkAj.used === 2,
    `toggle=${toggleResult} techOff=[${wkG.save.techOff.join(",")}] kicked=${wk.kicked} airJumps=${wkAj.used}`);
  const fresh = freshWallkickClimbRun();
  check("購入なし新規でも壁キックが反発する",
    fresh.maxKicks >= 1 && fresh.firstKickVy < -500 &&
      fresh.firstKickVx < -200,
    `kicks=${fresh.maxKicks} firstVy=${fresh.firstKickVy.toFixed(0)} firstVx=${fresh.firstKickVx.toFixed(0)}`);
  check("繰り返し蹴っても壁を登れない",
    fresh.maxKicks >= 2 && fresh.gain <= 160 &&
      fresh.grounded && fresh.endBelowStart,
    `kicks=${fresh.maxKicks} gain=${fresh.gain.toFixed(0)}px grounded=${fresh.grounded} endBelowStart=${fresh.endBelowStart}`);
  // toggling back on restores the technique, and the
  // OFF state itself survives a save round-trip
  const g = makeGame();
  const states = TECHS.map((t) => {
    const offNow = g.toggleTech(t) === false && !g.techOn(t);
    const backOn = g.toggleTech(t) === true && g.techOn(t);
    return `${t}:${offNow && backOn ? "切→入" : "異常"}`;
  });
  check("5技すべて切→入に戻せる",
    states.every((s) => s.endsWith("切→入")), states.join(" "));
  g.toggleTech("dash");
  g.toggleTech("glide");
  g.toggleTech("rope");
  const loaded = G.normalizeSave(
    JSON.parse(JSON.stringify(g.save)));
  check("切状態がセーブ往復で残る（星屑ロープ含む）",
    loaded.techOff.includes("dash") &&
      loaded.techOff.includes("rope") &&
      loaded.glideAuto === false,
    `techOff=[${loaded.techOff.join(",")}] glideAuto=${loaded.glideAuto}`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("技設定入口の配線（HUDチップ・1〜5キー）",
    app.includes("cg-tech-chips") &&
      app.includes("onClick={() => gameRef.current?.toggleTech(a.id)}") &&
      readFileSync("client/src/game.ts", "utf8").includes(
        '["double", "triple", "dash", "glide", "rope"]'),
    "覚えた能力チップをタップ／1〜5キー（5=星屑ロープ）で切替");
}

// ---- holding ↑ alone never opens the wings ----
{
  const g = makeGame();
  place(g, 2050, 0);
  let glided = false, bounces = 0, wasGrounded = true;
  for (let f = 0; f < 60 * 4; f++) {
    step(g, { jump: true });
    if (g.gliding) glided = true;
    if (wasGrounded && !g.grounded) bounces++;
    wasGrounded = g.grounded;
  }
  check("↑長押し単独では滑空が開かない",
    !glided && bounces >= 3,
    `gliding=${glided} 跳び直し=${bounces}回 airJumps=${g.airJumps}`);
  // the pure gate, every clause
  const base = {
    gliding: false, glideAuto: true, hasGlide: true,
    grounded: false, vy: 500, airJumps: 2, airJumpMax: 2,
    jumpPressed: true, jumpPressAirborne: true, jumpHeld: true,
  };
  check("滑空ゲート: 消費後・落下中の新規押下だけ開く",
    G.shouldOpenGlide(base) === true &&
      G.shouldOpenGlide({ ...base, airJumps: 1 }) === false &&
      G.shouldOpenGlide({ ...base, airJumps: 0 }) === false &&
      G.shouldOpenGlide({
        ...base, jumpPressed: false, jumpPressAirborne: false,
      }) === false &&
      G.shouldOpenGlide({ ...base, glideAuto: false }) === false &&
      G.shouldOpenGlide({ ...base, grounded: true }) === false,
    "三段残存・長押しのみ・滑空切・接地では開かない");
}

// ---- triple remaining: press spends it, glide after ----
{
  const g = makeGame();
  const floorY = place(g, 3600, 2500, 500);
  g.airJumps = 1; // 二段 spent, 三段 still in hand
  step(g, { right: true, jump: true });
  const afterPress = {
    airJumps: g.airJumps, gliding: g.gliding, vy: g.vy,
  };
  let glidedEarly = false;
  // ride the triple jump up and back down to a fast fall
  for (let f = 0; f < 60 * 3 && g.vy < 300; f++) {
    step(g, { right: true });
    if (g.gliding) glidedEarly = true;
  }
  const fallVy = g.vy;
  step(g, { right: true, jump: true });
  check("三段残存中は滑空が開かず三段を消費する",
    afterPress.airJumps === 2 && !afterPress.gliding &&
      afterPress.vy < -600 && !glidedEarly,
    `押下後 airJumps=${afterPress.airJumps} gliding=${afterPress.gliding} vy=${afterPress.vy.toFixed(0)}`);
  check("三段消費後の落下押下で滑空が開く",
    g.gliding === true && fallVy >= 300,
    `落下vy=${fallVy.toFixed(0)} gliding=${g.gliding} 高度=${(floorY - g.py - 44).toFixed(0)}px`);
}

// ---- dive builds speed, flare returns the height ----
{
  const g = makeGame();
  const floorY = place(g, 1700, 3000, 500);
  g.airJumps = g.airJumpMax;
  step(g, { right: true, jump: true });
  for (let f = 0; f < 30; f++) step(g, { right: true });
  const altBefore = floorY - g.py - 44;
  const speedBefore = g.glideSpeed;
  let maxDiveSpeed = 0, maxDiveVy = 0;
  for (let f = 0; f < 48; f++) {
    step(g, { right: true, down: true });
    maxDiveSpeed = Math.max(maxDiveSpeed, g.glideSpeed);
    maxDiveVy = Math.max(maxDiveVy, g.vy);
  }
  const altDived = floorY - g.py - 44;
  let altTop = altDived;
  for (let f = 0; f < 60 * 4; f++) {
    step(g, { right: true, jump: true });
    altTop = Math.max(altTop, floorY - g.py - 44);
    if (g.vy > 0 && f > 30) break;
  }
  const spent = altBefore - altDived;
  const returned = altTop - altDived;
  check("急降下で滑空速度が増える",
    maxDiveSpeed > speedBefore + 200 && maxDiveVy > 600,
    `速度 ${speedBefore.toFixed(0)}→${maxDiveSpeed.toFixed(0)} 落下vy最大=${maxDiveVy.toFixed(0)}`);
  check("上昇で高度が急降下前の80%以上へ戻る",
    spent > 200 && returned / spent >= 0.8 &&
      altTop / altBefore >= 0.8,
    `高度 急降下前${altBefore.toFixed(0)}px→底${altDived.toFixed(0)}px→頂${altTop.toFixed(0)}px 戻り${(returned / spent * 100).toFixed(1)}%（対急降下前${(altTop / altBefore * 100).toFixed(1)}%）`);
}

// ---- core regression: fresh lap, head-butt, bulk ----
{
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  const stepCore = (inp: any = {}) => {
    const prev = g.input;
    const next = {
      left: false, right: false, down: false,
      jump: false, dash: false, attack: false, ...inp,
    };
    g.input = next;
    if (next.jump && !prev.jump) g.jumpPressed = true;
    g.update(1 / 60);
    g.jumpPressed = false;
    if (g.particles.length > 400) g.particles = [];
  };
  check("新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse();
  let lapTime = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    // 1F段差 (2026-12-30): 段の面で止まったら跳んで上がる
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0)
      jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const clearsBefore = g.save.stats.clears;
    stepCore({ left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears === clearsBefore)
      purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const par = G.courseById(1).par;
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, par));
  check("新規1F1周完走・周回中は入らず一括受取（表示=付与）",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected && base === 27,
    `lap=${lapTime.toFixed(2)}s base=${base} delta=${g.purse() - 150} expected=${expected}`);
  const blk = g.scene.blocks.find(
    (b: any) => b.kind === "unit" && b.ref === "1");
  const shown = g.blockInfo(blk).cost;
  const before = g.purse();
  let paid = -1;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17, target = blk.x + 26;
    const dir = Math.abs(cx - target) < 8 ? 0 : Math.sign(target - cx);
    stepCore({ left: dir < 0, right: dir > 0, jump: dir === 0 && g.grounded });
    if (g.purse() !== before) { paid = before - g.purse(); break; }
  }
  check("頭突き購入 表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid} purse=${g.purse()}`);
  g.save.coins = 10_000_000;
  g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
