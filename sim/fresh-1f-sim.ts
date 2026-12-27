// Fresh-state floor-1 playthrough proof: drives the shipped
// Game physics headlessly (stub canvas/DOM, same steering
// pilot style as sim/techgate-sim.ts) from a brand-new save
// and asserts the whole first loop end to end:
//
//   1. 150 coins, no technique, no gear: the pilot walks
//      from the workshop spawn through the gate, rides the
//      spring and zigzags the step shelves to the 1F goal
//      within 60s of game time.
//   2. The goal pays once, in one lump sum, and the purse
//      moves on exactly one frame of the lap. The breakdown
//      (base 27 + speed bonus capped at +75% + first-lap
//      base) sums to the amount paid, and the HUD estimate
//      shown before/after matches base / base+speed.
//   3. Back in the workshop the stamp block is bought by
//      head-butt: paid 120 = price tag 120, and the purse
//      is 150 + reward - 120.
//   4. The shadow-fox block shows tag 800 and the
//      約75枚/分 sub-tag in the fresh state; with too few
//      coins the head-butt is refused and the purse does
//      not move. The pilot then farms real laps until the
//      purse covers 800, buys one fox by head-butt, and
//      the written 枚/分 (55% bring-home) matches what
//      tickGhosts actually pays over a synthetic minute.
//   5. No door teleports between floors (2026-12-23+):
//      no opensWhenCleared door exists, the way up is the
//      floor-1 climb athletic (double-jump gate, route
//      ending on floor 2's ground at h1950), taking the
//      二段ジャンプ by head-butt clears floor 1 (side
//      instance, granted coins, 900,000 tag asserted),
//      the 案内広場 signpost opens the guide panel, its
//      fresh entries hide arena/shop/practice/rebirth,
//      and descending on foot never plunges below.
//   6. In the fresh state the rebirth entrances/names are
//      hidden and there is no floor-1 duel gate (the
//      summit-gated unlock from the previous slice).
//
//   bun sim/fresh-1f-sim.ts
//
// Exit code is non-zero if any check disagrees. Not
// imported by the client; this file never ships in the
// bundle. It reads the same client/src/game.ts the game
// runs, and changes no price, reward or terrain.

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
let lastHud: any = null;
const toasts: string[] = [];
const cb = { onHud(h: any) { lastHud = h; }, onToast(t: string) { toasts.push(t); }, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function hudOf(g: any) {
  g.lastHudAt = -1e9; // emitHud throttles to 160ms of wall time
  g.emitHud();
  return lastHud;
}

function makeFresh() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
// one physics frame at 60Hz with a held-input set; edges derived
function step(g: any, inp: Partial<Record<string, boolean>> = {}) {
  const prev = g.input;
  const next = { left: false, right: false, down: false, jump: false, dash: false, attack: false, ...inp };
  g.input = next;
  if (next.jump && !prev.jump) g.jumpPressed = true;
  if (next.dash && !prev.dash) g.dashPressed = true;
  if (next.down && !prev.down) g.downPressed = true;
  g.update(1 / 60);
  g.jumpPressed = false; g.dashPressed = false; g.downPressed = false;
  if (g.particles.length > 400) g.particles = [];
}

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!cond) failures += 1;
}
const cx = (g: any) => g.px + 17;
const feet = (g: any) => g.py + 44;

// Steering pilot for the 1F athletic, in the techgate
// style: fixed waypoints (spring -> step shelves zigzag ->
// goal bridge), jump held while rising, never jumping on
// the workshop floor (that would head-butt the lower block
// row) and never jumping from the ground at the spring
// shelf (the spring does that rise). A waypoint only
// counts when landed on, so a shelf passed in the air
// cannot advance the route past a landing that never
// happened.
const LAP_WP: [number, number][] = [
  [2550, 700], [2850, 470], [2450, 340],
  [2550, 210], [2650, 80], [2840, -60],
];
function lapPilot(g: any, maxSec = 60) {
  const clears0 = g.save.stats.clears;
  const purse0 = g.purse();
  let wi = 0, frames = 0, holding = false, purseMoves = 0, lastPurse = purse0;
  while (g.save.stats.clears === clears0 && frames < 60 * maxSec) {
    let [tx, ty] = LAP_WP[Math.min(wi, LAP_WP.length - 1)] as [number, number];
    if (g.grounded && Math.abs(cx(g) - tx) < 70 && Math.abs(feet(g) - ty) < 50 &&
        wi < LAP_WP.length - 1) {
      wi++;
      [tx, ty] = LAP_WP[wi] as [number, number];
    }
    if (g.grounded && ty < feet(g) - 40 && feet(g) - ty <= 170 && cx(g) > 2220)
      holding = true;
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { left: cx(g) > tx + 8, right: cx(g) < tx - 8, jump: holding });
    frames++;
    if (g.purse() !== lastPurse) { purseMoves++; lastPurse = g.purse(); }
  }
  return {
    ok: g.save.stats.clears === clears0 + 1,
    frames, sec: frames / 60,
    timer: g.save.best["1"]?.time ?? -1,
    paid: g.purse() - purse0, purseMoves,
    popups: g.popups.map((p: any) => p.text as string),
  };
}
// flat-ground walk to a centre x (workshop / hall floor)
function walkTo(g: any, tx: number, maxSec = 20) {
  for (let i = 0; i < 60 * maxSec && Math.abs(cx(g) - tx) > 6; i++)
    step(g, { left: cx(g) > tx, right: cx(g) < tx });
  for (let i = 0; i < 30 && !g.grounded; i++) step(g);
  return Math.abs(cx(g) - tx) <= 12 && g.grounded;
}
// stand under a block and head-butt it once: walk to its
// centre, hold jump until the bonk lands, then settle.
// Returns the purse delta across the whole manoeuvre.
function headbutt(g: any, block: any) {
  walkTo(g, block.x + 26);
  const purse0 = g.purse();
  const bonks0 = g.save.stats.bonks;
  let holding = true;
  for (let i = 0; i < 60 * 3; i++) {
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { jump: holding });
    if (g.save.stats.bonks > bonks0 && g.grounded) break;
  }
  for (let i = 0; i < 30 && !g.grounded; i++) step(g);
  return { delta: g.purse() - purse0, bonked: g.save.stats.bonks > bonks0 };
}
const blockOf = (g: any, kind: string, ref = "1") =>
  g.scene.blocks.find((b: any) => b.kind === kind && b.ref === ref && b.floorY === 700);
// parse the goal popup's own breakdown string:
// "+70枚（基礎27・速度16・初回27）" -> total + components
function parseBreakdown(popups: string[]) {
  const text = popups.find((t) => /^\+[\d,]+枚（/.test(t)) ?? "";
  const total = Number((text.match(/^\+([\d,]+)枚/)?.[1] ?? "").replace(/,/g, ""));
  const parts: Record<string, number> = {};
  for (const m of text.matchAll(/(基礎|速度|初回|記録|印|幸運)([\d,]+)/g))
    parts[m[1] as string] = Number((m[2] as string).replace(/,/g, ""));
  return { text, total, parts,
    sum: Object.values(parts).reduce((a, b) => a + b, 0) };
}

// ---------- fresh state: purse, tags, hidden entrances ----------
const g = makeFresh();
check("新規状態: 開始150枚・技なし・装備なし",
  g.purse() === 150 && Object.keys(g.save.upgrades).length === 0 &&
  g.save.ghosts["1"] === undefined && g.unitLv(1) === 0,
  `purse=${g.purse()} spawn cx=${Math.round(cx(g))} feet=${Math.round(feet(g))}`);
{
  const stamp = g.blockInfo(blockOf(g, "unit"));
  const fox = g.blockInfo(blockOf(g, "ghost"));
  const dbl = g.blockInfo(blockOf(g, "upgrade", "double"));
  check("新規状態: 刻印の価格札120枚", stamp.cost === 120,
    `cost=${stamp.cost} status=${stamp.status}`);
  check("新規状態: 影狐の価格札800枚・小札「約75枚/分」",
    fox.cost === 800 && fox.subLabel === "約75枚/分",
    `cost=${fox.cost} subLabel=${fox.subLabel} lines=${fox.lines.join("/")}`);
  check("新規状態: 二段ジャンプの価格札900,000枚", dbl.cost === 900_000,
    `cost=${dbl.cost}`);
  const hud = hudOf(g);
  check("新規状態: HUD表示は1周+27枚（基礎27・初回報酬なし）",
    hud.lapPayout === 27 && hud.lapBreakdown === "基礎27" &&
    g.clearBase(1) === 27,
    `lapPayout=${hud.lapPayout} lapPerMin=${Math.round(hud.lapPerMin)}`);
}
{
  const hallDoor = g.scene.doors.find((d: any) => d.hallDuel);
  const rebirthBlock = blockOf(g, "rebirth", "");
  g.px = hallDoor.x - 17; g.py = hallDoor.y - 44; g.grounded = true;
  const nearHall = g.findNearDoor();
  g.px = rebirthBlock.x + 26 - 17; g.py = rebirthBlock.y + 26 - 22;
  const nearBlock = g.nearestBlock();
  const solid = g.scene.solids.find((s: any) => s.block === rebirthBlock);
  const hud = hudOf(g);
  check("新規状態: 転生まわり非表示・実行不可",
    g.rebirthUnlocked() === false && hud.rebirthUnlocked === false &&
    g.rebirth() === false && g.rebirthGain() === 0 &&
    nearBlock?.kind !== "rebirth" && g.solidLive(solid) === false &&
    !hud.objective.includes("転生") && !hud.objective.includes("祭壇"),
    `objective=${hud.objective}`);
  check("新規状態: 決闘の1階入口なし",
    g.duelFound() === false && hud.duelFound === false && nearHall === null);
  // back to the workshop spawn for the playthrough
  g.px = 1756; g.py = 656; g.vx = 0; g.vy = 0; g.grounded = true;
}

// ---------- 1+2: first lap, one lump sum, breakdown ----------
const lap1 = lapPilot(g);
const par = G.COURSES[0].par;
const base = 27;
const bonusRate = g.speedBonusRate(lap1.timer, par);
const timeBonus = Math.round(base * bonusRate);
check("1Fゴール到達（技なし・60秒以内）",
  lap1.ok && lap1.sec <= 60,
  `到達=${lap1.sec.toFixed(2)}秒 周回タイマー=${lap1.timer.toFixed(2)}秒 par=${par}秒`);
check("報酬は1回だけ一括付与（二重付与0回）",
  lap1.purseMoves === 1 && g.save.stats.clears === 1,
  `purseMoves=${lap1.purseMoves} paid=${lap1.paid}`);
check("内訳一致: 基礎27+速度ボーナス(上限+75%)=付与（初回報酬なし）",
  bonusRate <= 0.75 && base + timeBonus === lap1.paid,
  `基礎${base} 速度+${timeBonus}(${(bonusRate * 100).toFixed(1)}%) 合計${base + timeBonus} 付与${lap1.paid}`);
{
  const purseAfter = g.purse();
  for (let i = 0; i < 120; i++) step(g); // idle at the re-armed start
  const hud = hudOf(g);
  check("ゴール後2秒待っても二重付与なし",
    g.purse() === purseAfter && g.save.stats.clears === 1,
    `purse=${g.purse()}`);
  check("表示一致: HUDの1周表示=基礎+速度ボーナス（2周目以降）",
    hud.lapPayout === base + timeBonus &&
    hud.lapBreakdown === `基礎${base}・速度${timeBonus}`,
    `lapPayout=${hud.lapPayout} 基礎+速度=${base + timeBonus}`);
  const bd = parseBreakdown(lap1.popups);
  check("表示一致: ゴール表示文字列の内訳・合計=付与額（初回分なし）",
    bd.total === lap1.paid && bd.sum === lap1.paid &&
    bd.parts["基礎"] === base && bd.parts["速度"] === timeBonus &&
    bd.parts["初回"] === undefined,
    `表示="${bd.text}" 合計${bd.total} 内訳和${bd.sum} 付与${lap1.paid}`);
  check("初回トースト発火",
    toasts.some((t) => t.includes("翡翠の紋章")),
    `toasts=${toasts.join("/")}`);
}
const reward = lap1.paid;

// ---------- 3: stamp by head-butt ----------
{
  const tag = g.blockInfo(blockOf(g, "unit")).cost;
  const r = headbutt(g, blockOf(g, "unit"));
  check("刻印を頭突き購入: 支払い120=価格札120",
    r.bonked && r.delta === -120 && tag === 120 && g.unitLv(1) === 1,
    `delta=${r.delta} tag=${tag} unitLv=${g.unitLv(1)}`);
  check("残高=150+報酬-120",
    g.purse() === 150 + reward - 120,
    `purse=${g.purse()} 期待=${150 + reward - 120}`);
}

// ---------- 4: shadow fox refused, farmed for, bought ----------
{
  const tag = g.blockInfo(blockOf(g, "ghost")).cost;
  const purse0 = g.purse();
  const r = headbutt(g, blockOf(g, "ghost"));
  check("影狐: 残高不足時は購入拒否・残高不変",
    r.bonked && tag === 800 && purse0 < 800 &&
    r.delta === 0 && g.purse() === purse0 &&
    (g.save.ghosts["1"] ?? 0) === 0,
    `purse=${purse0} tag=${tag} delta=${r.delta}`);
}
let farmLaps = 0;
while (g.purse() < 800 && farmLaps < 40) {
  const lap = lapPilot(g);
  if (!lap.ok || lap.paid <= 0) break;
  farmLaps++;
  if (farmLaps === 1) {
    const bd2 = parseBreakdown(lap.popups);
    check("表示一致: 2周目のゴール表示は初回分なしで合計=付与額",
      bd2.total === lap.paid && bd2.sum === lap.paid &&
      bd2.parts["初回"] === undefined && (bd2.parts["基礎"] ?? 0) > 0,
      `表示="${bd2.text}" 合計${bd2.total} 内訳和${bd2.sum} 付与${lap.paid}`);
  }
}
check("影狐代を実周回で貯める", g.purse() >= 800,
  `追加${farmLaps}周 purse=${g.purse()} clears=${g.save.stats.clears}`);
{
  const info = g.blockInfo(blockOf(g, "ghost"));
  const r = headbutt(g, blockOf(g, "ghost"));
  check("影狐を頭突き購入: 支払い800=価格札800・1体増える",
    r.bonked && r.delta === -800 && info.cost === 800 &&
    (g.save.ghosts["1"] ?? 0) === 1,
    `delta=${r.delta} ghosts=${g.save.ghosts["1"]} purse=${g.purse()}`);
  const payout = g.ghostPayout(1);
  const lapSec = g.ghostLap(1);
  const rate = g.ghostRate();
  const after = g.blockInfo(blockOf(g, "ghost"));
  check("持ち帰り55%: 1周付与=刻印基礎×55%",
    payout === Math.round(g.stampBase(1) * 0.55),
    `stampBase=${g.stampBase(1)} payout=${payout} lap=${lapSec.toFixed(2)}秒`);
  check("枚/分表示=実率（小札・HUD率）",
    Math.abs(rate - (payout * 60) / lapSec) < 1e-9 &&
    after.subLabel === `約${G.fmtRate((payout * 60) / lapSec)}枚/分`,
    `rate=${rate.toFixed(2)}枚/分 subLabel=${after.subLabel}`);
  // one synthetic minute through the shipped drip: the
  // written 枚/分 is a promise about real minutes
  const purse0 = g.purse();
  g.tickGhosts(0);
  for (let i = 1; i <= 3600; i++) g.tickGhosts((i * 1000) / 60);
  const paidMinute = g.purse() - purse0;
  check("実付与率: 60秒で表示率どおり入る",
    Math.abs(paidMinute - rate) <= 1,
    `60秒付与=${paidMinute}枚 表示率=${rate.toFixed(2)}枚/分`);
}

// ---------- 5: no floor doors, climb + guide plaza ----------
{
  const GE: any = await import("../client/src/guide-entries.ts");
  const g2 = makeFresh();
  const doors = g2.scene.doors;
  const climb = G.climbAthleticOf(1);
  const lastRoute = climb.route[climb.route.length - 1];
  const freshFlags = { duelFound: false, shopUnlocked: false, practiceUnlocked: false };
  const shownNames = (flags: any) =>
    GE.shownGuideEntries(flags).map((e: any) => e.name);
  const freshShownOk = (names: string[]) =>
    names.length === 3 && names.includes("星屑グランプリ") &&
    names.includes("遊び広場") && names.includes("ギャンブルホール") &&
    !names.some((n) => ["決闘場", "ショップ", "試し跳びの庭", "転生"].includes(n));
  check("扉なし: 階移動の扉（opensWhenCleared）が存在しない",
    doors.every((d: any) => d.opensWhenCleared === undefined) &&
    doors.filter((d: any) => d.kind === "arena").length === 2,
    `doors=${doors.map((d: any) => d.kind).join(",")}`);
  check("登りアスレ: 1Fは二段ジャンプ必須で2Fの床(h1950)へ続く",
    climb.gate[1] === 720 && lastRoute[1] === 1950 &&
    climb.route.some((r: any) => r[2] === "double") &&
    climb.shelves.length === 4,
    `gate=${climb.gate} route末尾=${lastRoute} shelves=${climb.shelves.length}`);
  check("案内広場: 新規状態の表示は3件で未開放施設と転生を出さない",
    freshShownOk(shownNames(freshFlags)),
    `表示=${shownNames(freshFlags).join("/")}`);
  const appSrc = await Bun.file(
    new URL("../client/src/App.tsx", import.meta.url)).text();
  const panelOk = (src: string) =>
    src.includes("max-h-[calc(100svh-1.5rem)]") &&
    src.includes('入口・施設：Eキー') &&
    src.includes('shopUnlocked ? "、ショップ：Bキー" : ""') &&
    !src.includes("ドア・施設：Eキー");
  check("案内広場パネル: 390幅で題字が切れず未開放ショップのキーを出さない",
    panelOk(appSrc));
  check("壊した入力が赤になる: 旧い高さ上限・扉表記に戻すと落ちる",
    !panelOk(appSrc.replace("max-h-[calc(100svh-1.5rem)]", "max-h-full")) &&
    !panelOk(appSrc.replace("入口・施設：Eキー", "ドア・施設：Eキー")));
  check("壊した入力が赤になる: 決闘発見済みに偽ると新規判定が落ちる",
    !freshShownOk(shownNames({ ...freshFlags, duelFound: true })) &&
    !freshShownOk([...shownNames(freshFlags), "転生"]));
  // the signpost itself: standing at it and pressing E
  // asks the app to open the guide panel, nothing else
  const guideDoor = doors.find((d: any) => d.kind === "guide");
  const opened: string[] = [];
  g2.cb.onOpenPanel = (kind: string) => opened.push(kind);
  g2.px = guideDoor.x - 17; g2.py = guideDoor.y - 44;
  g2.vx = 0; g2.vy = 0; g2.grounded = true;
  const nearGuide = g2.findNearDoor();
  g2.interact();
  check("案内広場: 看板でEを押すと案内パネルだけ開く",
    nearGuide?.kind === "guide" && opened.join(",") === "guide",
    `near=${nearGuide?.kind} opened=${opened.join(",")}`);
  // clear floor 1 the real way: head-butt the 二段ジャンプ
  // block from the gallery cloud (coins granted only here,
  // so the 900,000 tag is what is actually paid)
  g2.save.coins = 900_000;
  const dbl = blockOf(g2, "upgrade", "double");
  g2.px = dbl.x + 26 - 17; g2.py = 415 - 44; g2.vx = 0; g2.vy = 0;
  g2.grounded = true;
  const purse0 = g2.purse();
  let holding = true;
  for (let i = 0; i < 180; i++) {
    if (!g2.grounded && g2.vy > 0) holding = false;
    step(g2, { jump: holding });
    if (g2.save.cleared.includes(1) && g2.grounded) break;
  }
  check("二段ジャンプ頭突き購入で1Fクリア（支払い900,000=価格札）",
    g2.save.cleared.includes(1) && purse0 - g2.purse() === 900_000,
    `paid=${purse0 - g2.purse()} cleared=${g2.save.cleared}`);
  // no return door: down from 2F is walking off the
  // workshop's west edge onto 1F, usable from the first
  // visit with nothing cleared
  const destY = 700 - 1950;
  const g3 = makeFresh();
  const edgeX = G.FLOOR_OFF[2];
  g3.px = edgeX + 70 - 17; g3.py = destY - 44; g3.vx = 0; g3.vy = 0;
  g3.grounded = true; g3.districtId = 2;
  let phase = 0, arrived = false;
  for (let i = 0; i < 60 * 12; i++) {
    if (phase === 0 && cx(g3) < edgeX - 60) phase = 1;
    if (phase === 1 && g3.grounded && feet(g3) > destY + 200) phase = 2;
    step(g3, phase === 0 ? { left: true }
      : phase === 1 ? { right: g3.vx < -40 }
      : { right: true });
    if (g3.districtId === 1 && g3.grounded &&
        feet(g3) > destY + 900) { arrived = true; break; }
  }
  check("西端から降りて1Fへ（扉なし・最初から）",
    arrived && Math.abs(feet(g3) - 700) < 330,
    `district=${g3.districtId} feet=${Math.round(feet(g3))}`);
  for (let i = 0; i < 120; i++) step(g3);
  check("降りた先で下階へ落ち込まない",
    g3.districtId === 1 && Math.abs(feet(g3) - 700) < 2,
    `district=${g3.districtId} feet=${Math.round(feet(g3))}`);
}

console.log(
  `結果表: 開始150枚 -> 1周目${lap1.timer.toFixed(2)}秒 +${reward}枚 ` +
  `(基礎27+速度${timeBonus}) -> 刻印-120 -> 追加${farmLaps}周で影狐-800 ` +
  `-> 影狐${g.ghostPayout(1)}枚/${g.ghostLap(1).toFixed(2)}秒=${g.ghostRate().toFixed(1)}枚/分 ` +
  `最終残高${g.purse()}枚`);
console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
