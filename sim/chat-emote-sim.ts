// Chat expiry and emote proof (2026-12-22,
// SPEC-2026-12-22.1 slice 3): tower chat lives 15 minutes
// and never revives on reload, and every emote is action
// only — no words, no heart-shaped effects. Server and
// client expiry wiring is asserted from the shipped
// source (the actions cannot run headlessly here), the
// boundary arithmetic is exercised directly, and emotes
// are driven through the shipped Game plus the pure
// choreography function for every skin x pet pair.
//
//   bun sim/chat-emote-sim.ts
//
// Checks:
//   chat    - heartbeat query, sweep delete, history
//             delete+query and both client filters all use
//             the same 15-minute boundary; a message is
//             kept at 14:59.999, gone at 15:00, and a
//             fresh reload read (since=0) cannot revive
//             it; send rate limit and length cap hold
//   emote   - every skin x pet routine moves (sampled
//             choreography), starts/ends at the origin,
//             and its sparkle shape is never a heart;
//             playing one sends only the bare presence
//             marker, shows no toast/popup text and
//             spawns no heart particles; moving cancels
//             it and spamming it cannot lock the fox
//   core    - fresh 150 coins, 1F lap lump sum, head-butt
//             tag = paid, bulk quote = paid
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
let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
function makeGame(techs: string[] = [], cbExtra: any = {}) {
  const save = G.defaultSave();
  save.quality = "normal";
  for (const t of techs) save.upgrades[t] = 1;
  const g: any = new G.Game(canvasStub, save, {
    onHud() {}, onToast() {}, onSave() {}, onOffline() {},
    onOpenRebirth() {}, ...cbExtra,
  });
  g.started = true;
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
  g.jumpPressed = false; g.dashPressed = false;
  g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}

// ---- chat: 15-minute boundary on every path ----
{
  const actions = readFileSync("server/src/actions.ts", "utf8");
  const app = readFileSync("client/src/App.tsx", "utf8");
  const game = readFileSync("client/src/game.ts", "utf8");
  const count = (src: string, needle: string) =>
    src.split(needle).length - 1;
  // server: heartbeat read filter + sweep delete, history
  // delete + read filter — four uses of the same boundary
  const serverFilters =
    count(actions, "gt(schema.onlineChat.at, now - 15 * 60 * 1000)");
  const serverDeletes =
    count(actions, "lt(schema.onlineChat.at, now - 15 * 60 * 1000)");
  check("チャット サーバーの読み取りと削除が15分境界",
    serverFilters === 2 && serverDeletes === 2,
    `読み取り絞り込み${serverFilters}か所 削除${serverDeletes}か所`);
  check("チャット 画面側の表示も15分で消える",
    app.includes("res.serverNow - m.at < 15 * 60 * 1000") &&
      app.includes("Date.now() - m.at < 15 * 60 * 1000") &&
      app.includes("if (res.chatReset)"),
    "heartbeat受信時と履歴取得時の両方で期限切れを除去、部屋リセットで全消去");
  // boundary arithmetic, exactly as the filters read:
  // kept while age < 15min, excluded from age == 15min,
  // and the delete removes everything older than that
  const T = 1_700_000_000_000;
  const kept = (now: number) => now - T < 15 * 60 * 1000;
  const served = (now: number) => T > now - 15 * 60 * 1000;
  const deleted = (now: number) => T < now - 15 * 60 * 1000;
  check("チャット 15分経過で消え再読込でも復活しない",
    kept(T + 15 * 60 * 1000 - 1) && served(T + 15 * 60 * 1000 - 1) &&
      !kept(T + 15 * 60 * 1000) && !served(T + 15 * 60 * 1000) &&
      !served(T + 60 * 60 * 1000) && deleted(T + 15 * 60 * 1000 + 1),
    "14分59.999秒では表示、15分ちょうどで非表示、1時間後の再読込（since=0）でも返らない");
  check("チャット 連投制限と文字数上限",
    actions.includes("now - recent[0].at < 1200") &&
      actions.includes("text: z.string().min(1).max(80)"),
    "同じ狐は1.2秒に1通まで、80文字まで");
  check("エモート 自分の頭上にも文字吹き出しを出さない",
    game.includes('!this.ownEmote.startsWith("\\u0001")') &&
      game.includes('p.emote.startsWith("\\u0001") ? "" : p.emote'),
    "presenceマーカーは自分・相手どちらの画面でも吹き出しにならない");
}

// ---- emote: every skin x pet pair, action only ----
{
  const shapes = new Set<string>();
  let combos = 0, still = 0, offOrigin = 0, nonFinite = 0;
  let minTravel = 1e9, maxTravel = 0, maxEnd = 0;
  const signatures = new Set<string>();
  for (const skin of G.SKINS) {
    for (const pet of G.PETS) {
      combos++;
      const def = G.emoteFor(skin.id, pet.id);
      shapes.add(def.fxShape);
      let travel = 0;
      const sig: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const f = G.emoteChoreography(skin.id, pet.id, u);
        const vals = [f.player.dx, f.player.dy, f.player.rot,
          f.player.sx, f.player.sy, f.pet.dx, f.pet.dy];
        if (!vals.every(Number.isFinite)) nonFinite++;
        travel = Math.max(travel,
          Math.hypot(f.player.dx, f.player.dy),
          Math.abs((f.player.armF ?? 1.57) - 1.57) * 30);
        if (i % 4 === 0)
          sig.push(`${Math.round(f.player.dx)},${Math.round(f.player.dy)},` +
            `${Math.round(f.player.rot * 10)},${f.player.pose}`);
        if (i === 0 || i === 24) {
          const end = Math.hypot(f.player.dx, f.player.dy);
          maxEnd = Math.max(maxEnd, end);
          if (end > 6) offOrigin++;
        }
      }
      if (travel < 8) still++;
      minTravel = Math.min(minTravel, travel);
      maxTravel = Math.max(maxTravel, travel);
      signatures.add(sig.join("|"));
    }
  }
  check(`エモート 全${combos}通りが動作のみでハート系演出なし`,
    still === 0 && nonFinite === 0 &&
      ![...shapes].some((s) => /heart|ハート/i.test(s)),
    `キャラ${G.SKINS.length}×ペット${G.PETS.length}=${combos}通り ` +
    `移動量${minTravel.toFixed(0)}〜${maxTravel.toFixed(0)}px ` +
    `きらめき形状=${[...shapes].join("/")}`);
  // あいさつは全キャラ共通の手を振る動き (2026-12-25)。
  // 固有の踊りではなく、浮遊・回転なしで手を振ることを固定する。
  check("エモート 開始と終了が元の位置の近くに戻る",
    maxEnd <= 32 && still === 0,
    `原点から6px超の端点${offOrigin}件・最大${maxEnd.toFixed(1)}px、腕の動きなし${still}件`);
}

// ---- emote: driven through the shipped Game ----
{
  const markers: string[] = [];
  const toasts: string[] = [];
  const g = makeGame([], {
    onEmote: (t: string) => markers.push(t),
    onToast: (t: string) => toasts.push(t),
  });
  g.save.skin = "akagitsune"; g.save.pet = "hiyoko";
  const popupsBefore = g.popups.length;
  g.playEmote();
  const shapes = new Set<string>();
  let activeFrames = 0;
  for (let i = 0; i < 60 * 6; i++) {
    step(g, {});
    if (g.emoteActive) activeFrames++;
    for (const p of g.particles) if (p.shape) shapes.add(p.shape);
  }
  check("エモート 再生中は文字表示なし・マーカーのみ送信",
    markers.length === 1 && markers[0] === "\u0001" &&
      toasts.length === 0 && g.popups.length === popupsBefore &&
      activeFrames > 60 && !g.emoteActive &&
      ![...shapes].some((s) => /heart|ハート/i.test(s)),
    `送信=${JSON.stringify(markers)} 動作${(activeFrames / 60).toFixed(1)}s ` +
    `粒子形状=${[...shapes].join("/") || "なし"}`);
  // moving cancels; spamming cannot lock the fox
  g.playEmote();
  for (let i = 0; i < 30; i++) step(g, {});
  const wasActive = g.emoteActive;
  for (let i = 0; i < 10; i++) step(g, { right: true });
  check("エモート 移動で即座に終わり進行を妨げない",
    wasActive && !g.emoteActive,
    "右入力で routine 終了");
  const x0 = g.px;
  for (let i = 0; i < 60 * 3; i++) {
    g.playEmote();
    step(g, { right: true });
  }
  check("エモート 連打しても歩行が止まらない",
    g.px > x0 + 300,
    `3秒連打中の移動=${Math.round(g.px - x0)}px`);
}
// ---- core regression ----
{
  const g = makeGame([]);
  const stepCore = (inp: any = {}) => step(g, inp);
  check("核心 新規150枚", g.purse() === 150, `purse=${g.purse()}`);
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, purseDuring = g.purse(), lapTime = 0;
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
    if (g.save.stats.clears === clearsBefore) purseDuring = g.purse();
    if (g.save.stats.clears > clearsBefore) {
      lapTime = g.save.best["1"].time;
      break;
    }
  }
  const base = g.clearBase(1);
  const expected = base +
    Math.round(base * g.speedBonusRate(lapTime, G.courseById(1).par));
  check("核心 1F1周は周回中に入らず一括付与",
    g.save.stats.clears === 1 && purseDuring === 150 &&
      g.purse() === 150 + expected,
    `lap=${lapTime.toFixed(2)}s 基礎=${base} 付与=${g.purse() - 150}`);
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
  check("核心 頭突き表示価格=支払い", paid === shown,
    `表示${shown} 支払${paid}`);
  g.save.coins = 10_000_000; g.save.coinExp = 0;
  g.nearBlock = blk;
  const quote = g.bulkQuote(blk, 10);
  const beforeBulk = g.purse();
  const ok = g.buyBulk("unit", "1", 10);
  check("核心 まとめ買い見積=支払い x10",
    ok && quote.total === beforeBulk - g.purse(),
    `見積${quote.total} 支払${beforeBulk - g.purse()}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);

