// White screen / slot spin / glide-dash vertical slice
// (2026-12-24, SPEC-2026-12-24.2): user reports 12:57
// 「すべて白」 (fresh state did not reproduce), 10:07
// 「スロットが回らない」, 10:10 glide-dash vertical
// movement too weak (nth time).
//
//   bun sim/main-whitescreen-slot-glide-2026-12-24-sim.ts
//
// White: corrupted / old-format / progressed saves must
// normalize and construct without throwing or hanging,
// progress must survive, and the startup path must have
// an error boundary + a load timeout so a render throw
// or a hung server answer can never leave a white page.
// Slot: the reel travel animation must survive the
// perf-light animation kill (every quality below
// きれいMAX carries perf-light, so the reels never
// visibly moved on the user's settings); paytable,
// reach and settlement stay exactly as specified.
// Glide: dive/climb answer clearly harder (peak speeds
// and height moved), paid from the dive bank so gates
// and the no-net-climb rule hold.
import { readFileSync } from "node:fs";
import {
  G, canvasStub, check, finish, makeGame, step, place,
  coreRegression, ALL_TECHS,
} from "./main-slice-harness.ts";
import {
  SLOT_SYMBOLS, gridMultiplier, reachInfo, reelDurations,
} from "../client/src/slot-logic.ts";

const src = (p: string) =>
  readFileSync(new URL(`../client/src/${p}`, import.meta.url), "utf8");

// ---------- white screen: save shapes ----------
const progressed = {
  v: 32, coins: 1e250, coinExp: 5000,
  upgrades: { double: 1, triple: 1, dash: 1, glide: 1, rope: 1 },
  cleared: [1, 2, 3, 4, 5, 6], crown: true, rebirths: 3, shards: 40,
  altarLv: 25, duelFoundEver: true, rebirthUnlockedEver: true,
  skin: "kingitsune", ownedSkins: ["akagitsune", "kingitsune"],
  hat: "none", outfit: "none",
  ownedEmotes: ["bow", "wave"], equippedEmote: "bow",
  discovered: [1, 2, 3, 4, 5, 6, 7, 8], priceSeen: [1, 2, 3, 4, 5, 6],
  ghosts: { "1": 50, "2": 30 }, unit: { "1": 40 },
  best: { "1": { time: 3.2, rec: [[100, 200, 1], [300, 400, -1]] } },
  quality: "performance",
};
const shapes: Record<string, unknown> = {
  progressed,
  bestNullOld: { v: 20, best: { "1": null, "2": { time: 5, rec: [null] } } },
  bestNullNew: { v: 32, best: { "1": null } },
  bestString: { v: 18, best: { "1": "abc", "3": 42 } },
  bestPtNull: { v: 22, best: { "1": { time: 4, rec: [null, "x", [1]] } } },
  statsWrong: { v: 32, stats: { clears: "x", earned: "y" } },
  coinsNull: { v: 32, coins: null, coinExp: 999999 },
  arraysWrong: { v: 32, cleared: "123", discovered: { a: 1 } },
  emoteBad: { v: 32, ownedEmotes: [123, null, {}], emoteSlots: "x" },
  saveArray: [1, 2, 3],
  saveString: "hello",
};
for (const [name, raw] of Object.entries(shapes)) {
  let ok = true, detail = "";
  try {
    const save = G.normalizeSave(raw);
    let hud: any = null;
    const g: any = new G.Game(canvasStub, save, {
      onHud: (h: any) => { hud = h; }, onToast() {}, onSave() {},
      onOffline() {}, onOpenRebirth() {},
    });
    g.setStarted(false);
    for (let i = 0; i < 10; i++) g.update(1 / 60);
    g.emitHud();
    ok = !!hud;
    detail = `hud=${hud ? "yes" : "no"} purseText=${hud?.purseText}`;
    if (name === "progressed") {
      ok = ok && save.crown === true && save.rebirths === 3 &&
        save.duelFoundEver === true &&
        Math.abs(save.coinExp + Math.log10(save.coins) - 5250) < 1 &&
        save.upgrades.glide === 1 && save.quality === "performance";
      detail += ` crown=${save.crown} rebirths=${save.rebirths} coinExp=${save.coinExp}`;
    }
  } catch (e) {
    ok = false;
    detail = `THROW ${(e as Error).message}`;
  }
  check(`白画面: 保存値 ${name} で例外なく起動`, ok, detail);
}
// a huge retired-perk level must not hang startup in a
// per-level refund loop
{
  const t0 = performance.now();
  G.normalizeSave({ v: 32, perks: { wallclaw: 10_000_000 } });
  const ms = performance.now() - t0;
  check("白画面: 巨大な廃止強化レベルでも固まらない", ms < 200,
    `normalize=${ms.toFixed(1)}ms`);
}
// startup guards in source: error boundary, load timeout,
// constructor fallback — a throw or a hung answer must
// still reach a title with a playable entry
{
  const main = src("main.tsx"), app = src("App.tsx");
  check("白画面: 描画例外の受け皿がある",
    /ErrorBoundary|componentDidCatch|getDerivedStateFromError/.test(main + app),
    "main.tsx/App.tsx");
  check("白画面: セーブ読込に時間切れがある",
    /loadSaveTimeout/.test(app),
    "App.tsx startup");
  check("白画面: 起動例外でも入口を出す受け皿がある",
    /startupFallback|bootError/.test(app), "App.tsx startup");
}

// ---------- slot ----------
{
  const css = src("theme.css");
  check("スロット: 軽量表示でもリールが回る",
    /\.perf-light \.reel-drop/.test(css) &&
    /\.perf-light \.reel-settle/.test(css),
    "theme.css perf-light exemption");
  const g777 = gridMultiplier([0, 0, 0, 1, 2, 3, 4, 5, 6]);
  const g77 = gridMultiplier([0, 0, 1, 2, 3, 4, 5, 6, 1]);
  check("スロット: 777=777倍・77ペア配当なし",
    g777.mul === 777 && g777.jackpot && g77.mul === 0,
    `777=${g777.mul} 77pair=${g77.mul}`);
  const reach = reachInfo([0, 0, 1, 2, 3, 4, 5, 6, 1]);
  const durs = reelDurations(reach.pay);
  check("スロット: リーチ判定と右リール伸長",
    reach.pay === 777 && durs[0] < durs[1] && durs[1] < durs[2] &&
    reelDurations(0)[2] < durs[2],
    `reach=${reach.pay} durs=${durs.join(",")}`);
  check("スロット: 図柄確率（7=3.6%・空白8%）不変",
    SLOT_SYMBOLS[0].weight === 3.6 &&
    SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].weight === 8,
    `7=${SLOT_SYMBOLS[0].weight}`);
}

// ---------- glide dash vertical ----------
const FIELD = { x: 3360 + 10000, floorY: 700 };
const altOf = (g: any, floorY: number) => floorY - (g.py + 44);
function glideRun(
  script: (f: number) => any, frames: number,
  techs: string[] = ALL_TECHS, off: string[] = [],
) {
  const g = makeGame(techs, off);
  const floorY = FIELD.floorY;
  place(g, FIELD.x, floorY, 1400);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  for (let f = 0; f < 45; f++) step(g, { right: true });
  const alt0 = altOf(g, floorY);
  let maxAlt = alt0, minAlt = alt0, peakUp = 0, peakDown = 0;
  for (let f = 0; f < frames; f++) {
    step(g, { right: true, ...script(f) });
    maxAlt = Math.max(maxAlt, altOf(g, floorY));
    minAlt = Math.min(minAlt, altOf(g, floorY));
    peakUp = Math.min(peakUp, g.vy);
    peakDown = Math.max(peakDown, g.vy);
  }
  return {
    g, climb: maxAlt - alt0, drop: alt0 - minAlt,
    peakUp, peakDown, maxAlt, minAlt, alt0,
    endAlt: altOf(g, floorY),
  };
}
{
  const up = glideRun((f) => ({ dash: f === 0, jump: f >= 0 }), 90);
  console.log(`INFO 上ダッシュ climb=${up.climb.toFixed(0)} peakUp=${up.peakUp.toFixed(0)}`);
  check("滑空ダッシュ: 上入力の上昇が強い",
    up.climb >= 165 && up.peakUp <= -950,
    `climb=${up.climb.toFixed(0)}px peakUp=${up.peakUp.toFixed(0)}px/s (是正前 149px)`);
  const down = glideRun((f) => ({ dash: f === 0, down: f >= 0 }), 90);
  console.log(`INFO 下ダッシュ drop=${down.drop.toFixed(0)} peakDown=${down.peakDown.toFixed(0)}`);
  check("滑空ダッシュ: 下入力の潜降が強い",
    down.drop >= 720 && down.peakDown >= 1750,
    `drop=${down.drop.toFixed(0)}px peakDown=${down.peakDown.toFixed(0)}px/s (是正前 596px)`);
  // steer down mid-dash after a level start must dive
  // just as hard (live steering, no 1020 fall cap)
  const steer = glideRun(
    (f) => ({ dash: f === 0, down: f >= 10 }), 90);
  console.log(`INFO 途中下入力 drop=${steer.drop.toFixed(0)} peakDown=${steer.peakDown.toFixed(0)}`);
  check("滑空ダッシュ: 途中の下入力でも潜降する",
    steer.peakDown >= 1500,
    `peakDown=${steer.peakDown.toFixed(0)}px/s`);
  // dive, then up-dash: the banked height comes back
  // fast and high
  const ret = glideRun((f) => f < 30
    ? { down: true }
    : { dash: f === 30, jump: f >= 30 }, 150);
  console.log(`INFO 潜降→上 底=${ret.minAlt.toFixed(0)} 頂=${ret.maxAlt.toFixed(0)} peakUp=${ret.peakUp.toFixed(0)}`);
  check("滑空ダッシュ: 潜降の勢いから上昇へ転じる",
    ret.maxAlt >= ret.alt0 + 40 && ret.peakUp <= -1450,
    `開始${ret.alt0.toFixed(0)} 底${ret.minAlt.toFixed(0)} 頂${ret.maxAlt.toFixed(0)} peakUp=${ret.peakUp.toFixed(0)}`);
  // gates: no net climb from repeated cycles, OFF and
  // missing techniques stay shut, ↑ hold never opens
  const cyc = glideRun((f) => {
    const phase = Math.floor(f / 54) % 2;
    return phase === 0
      ? { down: true, dash: f % 54 === 0 }
      : { jump: true, dash: f % 54 === 0 };
  }, 54 * 10);
  console.log(`INFO 繰り返し 開始=${cyc.alt0.toFixed(0)} 最高=${cyc.maxAlt.toFixed(0)} 終了=${cyc.endAlt.toFixed(0)}`);
  check("滑空ダッシュ: 繰り返しで登り続けられない",
    cyc.endAlt <= cyc.alt0 + 60,
    `開始${cyc.alt0.toFixed(0)} 終了${cyc.endAlt.toFixed(0)} 最高${cyc.maxAlt.toFixed(0)}`);
  const noGlide = glideRun((f) => ({ dash: f === 0, jump: true }),
    60, ["double", "triple", "dash"]);
  check("滑空ダッシュ: 滑空なしでは開かない",
    !noGlide.g.gliding, `gliding=${noGlide.g.gliding}`);
  const hold = (() => {
    const g = makeGame(ALL_TECHS);
    place(g, FIELD.x, FIELD.floorY, 0);
    let glided = false;
    for (let f = 0; f < 120; f++) {
      step(g, { right: true, jump: true });
      if (g.gliding) glided = true;
    }
    return glided;
  })();
  check("滑空: 上長押しでは開かない", !hold, `glided=${hold}`);
  const tripleLeft = G.shouldOpenGlide({
    gliding: false, glideAuto: true, hasGlide: true,
    grounded: false, vy: 500, airJumps: 1, airJumpMax: 2,
    jumpPressed: true, jumpPressAirborne: true, jumpHeld: true,
  });
  check("滑空: 三段ジャンプ残存時は開かない", !tripleLeft,
    `open=${tripleLeft}`);
}

coreRegression();
finish();
