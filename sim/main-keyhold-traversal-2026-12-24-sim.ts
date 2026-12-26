// キー長押しでの登階・右端探索の手操作通し
// (2026-12-24, SPEC-2026-12-24.2, packet
// main-keyhold-traversal-2026-12-24):
// 監査環境のキー送信は押してすぐ離す形で、長押しの
// 移動量が実画面で取れない（右キー80回でも工房内を
// わずかに進むだけだった）。代替の持続入力として、
// 出荷Gameの実キー処理（onKeyDown/onKeyUp）へ
// keydownを1回だけ送り、keyupまで物理更新を回し続ける
// 形で、入力保持・登階・探索の往復をここに固定する。
// 実画面では新規状態タイトル（決闘・転生・試し跳びの
// 庭なし）と入塔直後を確認した。ユーザー端末での
// 長押しの手触りそのものは未確認として残す。
//
//   bun sim/main-keyhold-traversal-2026-12-24-sim.ts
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

import { readFileSync } from "node:fs";
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const gameSrc = read("client/src/game.ts");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fails++;
};
const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
const ALL = ["double", "triple", "dash", "glide", "rope"];
function mk(mut?: (s: any) => void) {
  const save = G.defaultSave();
  save.quality = "normal"; save.muted = true;
  mut?.(save);
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
const ev = (key: string, repeat = false) => ({
  key, repeat, target: { tagName: "BODY" },
  preventDefault() {}, timeStamp: performance.now(),
});
function frame(g: any) {
  g.update(1 / 60);
  if (g.particles.length > 400) g.particles = [];
}
const FLOOR_Y = (id: number) => 700 - (id === 7 ? 7 : id - 1) * 1950;
const OFF = (id: number) => (G.FLOOR_OFF[id] ?? 0) + (id === 1 ? 1400 : 0);

// ----- 新規状態: 未開放が漏れない -----
const fresh0 = mk();
check("新規状態で決闘が未開放", fresh0.duelUnlocked() === false);
check("新規状態で転生が未開放", fresh0.rebirthUnlocked() === false);
check("新規状態で試し跳びの庭が未開放", fresh0.practiceUnlocked() === false);
check("黒ポリゴン遮蔽が復活していない",
  !/wallShadow|shadowPolygon|黒い多角形/.test(gameSrc));

// ----- 入力保持の土台 -----
{
  const g = mk();
  g.onKeyDown(ev("ArrowUp"));
  g.jumpPressed = false;
  g.onKeyDown(ev("ArrowUp", true)); // 長押しの繰り返し送信
  check("キー繰り返し送信でジャンプが再発火しない",
    g.jumpPressed === false && g.input.jump === true);
  g.onKeyDown(ev("w"));
  g.onKeyUp(ev("ArrowUp"));
  check("上キーを離してもWキーが残ればジャンプ保持",
    g.input.jump === true);
  g.onKeyUp(ev("w"));
  check("両方離すとジャンプが切れる", g.input.jump === false);
  g.onKeyDown(ev("ArrowRight"));
  g.onKeyDown(ev("Shift"));
  g.onBlur();
  check("画面から外れると保持キーが全部切れる",
    !g.input.right && !g.input.dash && !g.input.jump);
}

// ----- 新規状態: キー保持で1階アスレを進み登る -----
// 正規ルート以外の足場が消えた (2026-12-27) ため、
// 右長押し＋周期ジャンプの盲操縦では棚を登れない。
// 実キー保持のまま正規ルートの経由点へ操縦する。
{
  const g = mk();
  const x0 = g.px;
  let maxX = g.px, minY = g.py, heldSomeDir = true, entered = false;
  const route: [number, number][] = [[1150, 0], [1450, 230],
    [1050, 360], [1210, 490], [1260, 620], [1440, 760]];
  let ti = 0, heldDir = "", jumpHeld = false;
  const setDir = (d: string) => {
    if (d === heldDir) return;
    if (heldDir) g.onKeyUp(ev(heldDir));
    heldDir = d;
    if (d) g.onKeyDown(ev(d));
  };
  for (let t = 0; t < 60 * 30 && ti < route.length; t++) {
    const [tx, th] = route[ti] as [number, number];
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded &&
        ((Math.abs(cx - tx) < 50 && Math.abs(h - th) < 60) ||
         (cx > tx + 30 && h > th - 70) ||
         (Math.abs(cx - tx) < 120 && h > th + 70))) {
      ti++; continue;
    }
    setDir(cx < tx - 10 ? "ArrowRight" :
      cx > tx + 10 ? "ArrowLeft" : "");
    const wantJump = ti >= 2 && (
      (g.grounded && th - h > 45 && th - h <= 560 &&
        Math.abs(tx - cx) < 420) ||
      (!g.grounded && th - h > 30 &&
        g.vy > (th - h > 180 ? -220 : -60) &&
        g.airJumps < g.airJumpMax) ||
      (jumpHeld && !g.grounded && g.vy < -150 && th > h));
    if (wantJump && !jumpHeld) {
      g.onKeyDown(ev("ArrowUp")); jumpHeld = true;
    }
    if (!wantJump && jumpHeld) {
      g.onKeyUp(ev("ArrowUp")); jumpHeld = false;
    }
    frame(g);
    if (heldDir && !g.input.right && !g.input.left)
      heldSomeDir = false;
    if (g.activeCourseId === 1) entered = true;
    maxX = Math.max(maxX, g.px); minY = Math.min(minY, g.py);
    if (g.save.stats.clears > 0) break;
  }
  check("方向キー保持が操縦中1フレームも切れない", heldSomeDir);
  check("キー保持で工房から試練へ入る", entered && maxX - x0 > 1000,
    `dx=${Math.round(maxX - x0)}`);
  check("キー保持＋ジャンプで正規ルートを登る（上昇700px以上）",
    656 - minY >= 700, `rise=${Math.round(656 - minY)} ti=${ti}/${route.length}`);
  setDir("");
  check("方向キーを離すと移動入力が切れる",
    !g.input.right && !g.input.left);
}

// ----- ダッシュ長押し（Shift保持） -----
{
  const speeds: Record<string, number> = {};
  for (const dash of [false, true]) {
    const g = mk((s) => { for (const t of ALL) s.upgrades[t] = 1; });
    g.px = 4200; g.py = 700 - 44; g.vx = 0; g.vy = 0; g.grounded = true;
    g.onKeyDown(ev("ArrowRight"));
    if (dash) g.onKeyDown(ev("Shift"));
    let maxVx = 0, dashHeld = true;
    for (let t = 0; t < 60 * 3; t++) {
      frame(g);
      maxVx = Math.max(maxVx, g.vx);
      if (dash && !g.input.dash) dashHeld = false;
    }
    speeds[dash ? "dash" : "walk"] = maxVx;
    if (dash) check("Shift長押しが3秒間切れない", dashHeld);
  }
  check("Shift長押しで通常移動より速い",
    (speeds.dash ?? 0) > (speeds.walk ?? 0) * 1.2,
    `walk=${Math.round(speeds.walk ?? 0)} dash=${Math.round(speeds.dash ?? 0)}`);
}

// ----- 中層・上層の登階ルートをキー保持で通す -----
for (const floor of [1, 4, 6]) {
  const def = G.UPPER_ATHLETIC.find((d: any) => d.floor === floor);
  const g = mk((s) => { for (const t of ALL) s.upgrades[t] = 1; });
  const F = FLOOR_Y(floor), off = OFF(floor);
  const [sx, sh] = def.route[0];
  g.px = off + sx - 17; g.py = F - sh - 44;
  g.vx = 0; g.vy = 0; g.grounded = true; g.viewW = 900; g.viewH = 700;
  let ti = 1, heldDir = "", jumpHeld = false, dropping = false;
  const setDir = (d: string) => {
    if (d === heldDir) return;
    if (heldDir) g.onKeyUp(ev(heldDir));
    heldDir = d;
    if (d) g.onKeyDown(ev(d));
  };
  for (let t = 0; t < 60 * 30 && ti < def.route.length; t++) {
    const [tx, th] = def.route[ti];
    const cx = g.px + 17 - off, h = F - (g.py + 44);
    if (Math.abs(cx - tx) < 45 && Math.abs(h - th) < 55 && g.grounded) {
      ti++; dropping = false; continue;
    }
    // 目標が下の屋根なら下キーですり抜けて降りる。
    // ジャンプを押しっぱなしだと着地の瞬間に跳ね返る
    // ので、降り切るまで離し続ける (2026-12-27)。
    if ((g.grounded && th < h - 55 && Math.abs(cx - tx) < 45) ||
        dropping) {
      if (jumpHeld) { g.onKeyUp(ev("ArrowUp")); jumpHeld = false; }
      if (g.grounded && Math.abs(h - th) < 55) dropping = false;
      else if (!dropping) {
        dropping = true;
        g.onKeyDown(ev("ArrowDown")); frame(g);
        g.onKeyUp(ev("ArrowDown"));
        continue;
      }
      if (dropping) {
        setDir(cx < tx - 8 ? "ArrowRight" :
          cx > tx + 8 ? "ArrowLeft" : "");
        frame(g);
        continue;
      }
    }
    setDir(cx < tx - 8 ? "ArrowRight" : cx > tx + 8 ? "ArrowLeft" : "");
    const wantJump =
      (g.grounded && (th > h + 30 || Math.abs(tx - cx) > 60)) ||
      (!g.grounded && g.vy > 40 && th > h - 10 && g.airJumps < g.airJumpMax);
    if (wantJump && !jumpHeld) { g.onKeyDown(ev("ArrowUp")); jumpHeld = true; }
    if (!wantJump && jumpHeld) { g.onKeyUp(ev("ArrowUp")); jumpHeld = false; }
    frame(g);
    if (h < 200) break;
  }
  check(`${floor}階の登階ルートをキー保持で通し切る`,
    ti >= def.route.length, `到達=${ti}/${def.route.length}`);
}

// ----- 右端探索: 進入して帰り道で戻る（1階・進行済み） -----
{
  const g = mk((s) => {
    for (const t of ALL) s.upgrades[t] = 1;
    s.cleared = [1, 2, 3, 4, 5, 6];
  });
  g.px = 4200; g.py = 700 - 44; g.vx = 0; g.vy = 0; g.grounded = true;
  const x0 = g.px;
  let maxX = g.px;
  g.onKeyDown(ev("ArrowRight")); g.onKeyDown(ev("Shift"));
  for (let t = 0; t < 60 * 25; t++) {
    if (t % 54 === 0 && t > 0) g.onKeyDown(ev("ArrowUp"));
    if (t % 54 === 18) g.onKeyUp(ev("ArrowUp"));
    frame(g); maxX = Math.max(maxX, g.px);
  }
  check("右長押し＋ダッシュで探索の奥へ進める",
    maxX - x0 > 2000, `dx=${Math.round(maxX - x0)}`);
  g.onKeyUp(ev("ArrowRight"));
  g.onKeyDown(ev("ArrowLeft")); // Shiftは保持したまま帰る
  let minX = g.px;
  for (let t = 0; t < 60 * 25; t++) {
    if (t % 54 === 0 && t > 0) g.onKeyDown(ev("ArrowUp"));
    if (t % 54 === 18) g.onKeyUp(ev("ArrowUp"));
    frame(g); minX = Math.min(minX, g.px);
  }
  check("左長押しで探索入口まで帰れる",
    minX <= x0, `帰還x=${Math.round(minX)} 入口x=${x0}`);
  check("帰りもShift保持が切れていない", g.input.dash === true);
}

console.log(fails === 0 ? "ALL PASS" : `FAIL ${fails}件`);
process.exit(fails === 0 ? 0 : 1);
