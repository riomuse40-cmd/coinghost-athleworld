// 新規の案内広場から初回周回・頭突き購入までの通し条件固定
// (packet main-tutorial-first-loop-2026-12-25,
// SPEC-2026-12-24.2): fresh state shows no duel / rebirth /
// practice-garden entrance or name on any reachable screen
// (including other players' place labels in chat/online),
// every guide-plaza entry actually starts its game and
// closing it returns to the guide panel, the first 1F lap
// pays one lump sum whose displayed breakdown (base 27 +
// speed, no first-clear reward) equals the purse delta,
// and the head-butt stamp purchase pays exactly the price
// string the block card paints (captured from fillText on
// the real draw path) with the effect live immediately.
// Real-screen range (390 + normal width) is recorded in
// evidence/main-tutorial-first-loop-2026-12-25.json.
//
//   bun sim/main-tutorial-first-loop-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, step, check, finish } from "./main-slice-harness.ts";
import {
  guideEntries, shownGuideEntries, guideCloseDecision,
  type GuideAction,
} from "../client/src/guide-entries.ts";

const appSrc = readFileSync("client/src/App.tsx", "utf8");
const FORBIDDEN = ["決闘", "転生", "試し跳びの庭"];

function capture(g: any) {
  const seen = { hud: null as any, toasts: [] as string[],
    panels: [] as string[] };
  g.cb = {
    onHud: (h: any) => { seen.hud = h; },
    onToast: (m: string) => seen.toasts.push(m),
    onSave() {}, onOffline() {}, onOpenRebirth() {},
    onOpenPanel: (k: string) => seen.panels.push(k),
  };
  return seen;
}
const cx = (g: any) => g.px + 17;
const feet = (g: any) => g.py + 44;
function walkTo(g: any, tx: number, maxSec = 25) {
  for (let i = 0; i < 60 * maxSec && Math.abs(cx(g) - tx) > 6; i++)
    step(g, { left: cx(g) > tx, right: cx(g) < tx });
  for (let i = 0; i < 30 && !g.grounded; i++) step(g);
  return Math.abs(cx(g) - tx) <= 14 && g.grounded;
}

// ---------- fresh state: locked features nowhere reachable ----------
{
  const g = makeGame();
  const seen = capture(g);
  g.emitHud();
  check("新規状態で決闘・転生・試し跳びの庭・店はすべて未開放",
    g.duelFound() === false && g.duelUnlocked() === false &&
    g.rebirthUnlocked() === false &&
    g.practiceUnlocked() === false &&
    g.shopUnlocked() === false &&
    seen.hud.duelFound === false && seen.hud.duelUnlocked === false &&
    seen.hud.rebirthUnlocked === false &&
    seen.hud.practiceUnlocked === false, "");
  check("新規状態で未開放の入口は実行しても入れない",
    g.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    g.enterCpuRatedArena(0, "all") === false && !g.inArena &&
    g.rebirth() === false &&
    (g.enterPractice(), !g.inPractice), "");
  // stand at every 1F facility front: the door prompt and
  // the HUD every screen renders from carry no locked name
  const doors = g.scene.doors.filter((d: any) => d.y === 700);
  const labels: string[] = [];
  let clean = true;
  for (const d of doors) {
    g.px = d.x - 17; g.py = 700 - 44; g.vx = 0; g.vy = 0;
    g.grounded = true;
    for (let i = 0; i < 5; i++) step(g);
    g.emitHud();
    const near = g.nearDoor?.label ?? "-";
    labels.push(`${d.kind}:${near}`);
    if (FORBIDDEN.some((w) => near.includes(w))) clean = false;
    // the strings the HUD actually paints (place / objective);
    // perk catalogues ride the HUD object but render only
    // inside the rebirthUnlocked settings section, checked
    // by source below
    const paintedHud = `${seen.hud.place} ${seen.hud.objective}`;
    if (FORBIDDEN.some((w) => paintedHud.includes(w))) clean = false;
  }
  check("新規状態の施設前・表示文字列に未開放の名前なし",
    clean && labels.some((l) => l === "guide:案内広場"),
    labels.join(" "));
  check("新規状態で未開放の案内文も出ない",
    !seen.toasts.some((t) => FORBIDDEN.some((w) => t.includes(w))),
    seen.toasts.join(" / "));
  // other players standing in locked places must not leak
  // the name into a fresh player's chat / online list
  const vis = (G as any).visiblePlaceFor;
  check("ほかの狐の現在地は未開放の場所名を伏せる",
    typeof vis === "function" &&
    vis("決闘場", false, false) === "塔のどこか" &&
    vis("試し跳びの庭", false, false) === "塔のどこか" &&
    vis("決闘場", true, false) === "決闘場" &&
    vis("試し跳びの庭", false, true) === "試し跳びの庭" &&
    vis("翡翠の回廊", false, false) === "翡翠の回廊" &&
    vis("", false, false) === "塔のどこか",
    typeof vis === "function" ? "" : "visiblePlaceFor なし");
  check("現在地の表示箇所はすべて伏せ字を通す",
    (appSrc.match(/visiblePlaceFor\(/g) ?? []).length >= 2 &&
    !appSrc.includes("{p.place ||") &&
    !appSrc.includes("（{pl.place}）"), "");
  check("設定・手引き・地図の未開放節は開放条件の内側",
    appSrc.includes("{hud && hud.rebirthUnlocked && (") &&
    appSrc.includes("{hud?.rebirthUnlocked && (") &&
    (appSrc.match(/\{hud\?\.practiceUnlocked && \(/g) ?? []).length >= 3,
    "");
  // 案内一覧そのものを実行して列挙する: 新規状態の実フラグ
  // では常時開放の3件だけが並び、未開放3件は並ばない
  const freshFlags = {
    duelFound: g.duelFound(), shopUnlocked: g.shopUnlocked(),
    practiceUnlocked: g.practiceUnlocked(),
  };
  const freshShown = shownGuideEntries(freshFlags);
  check("新規状態の案内広場は開放済み3件だけ並ぶ",
    freshShown.map((e) => e.name).join("・") ===
      "星屑グランプリ・遊び広場・ギャンブルホール" &&
    guideEntries(freshFlags).filter((e) => !e.show)
      .map((e) => e.name).join("・") ===
      "決闘場・ショップ・試し跳びの庭",
    freshShown.map((e) => e.name).join("・"));
}

// ---------- guide plaza: start each entry, return to guide ----------
{
  const g = makeGame();
  const seen = capture(g);
  const guideDoor = g.scene.doors.find((d: any) => d.kind === "guide");
  const walked = walkTo(g, guideDoor.x);
  for (let i = 0; i < 10; i++) step(g);
  const nearLabel = g.nearDoor?.label;
  g.interact();
  check("集いの広間を歩いて案内広場の入口から開ける",
    walked && nearLabel === "案内広場" &&
    seen.panels.includes("guide"),
    `cx=${Math.round(cx(g))} near=${nearLabel} panels=${seen.panels}`);
  // 全案内を列挙し、開始操作と閉じる・退出の復帰判定を
  // 直接実行する。画面そのものの開閉は実画面（390幅・
  // 通常幅）で全件クリックして固定する（evidence参照）。
  // ここでは案内一覧・復帰判定の実装と、ゲーム側の開始・
  // 退出操作（決闘入場・庭の入退場・ショップ開放）を実行
  // して画面状態に相当する状態遷移をassertする。
  const idle = { inMatch: false, spectating: false };
  const all = makeGame();
  all.save.duelFoundEver = true;
  all.save.cleared = [1, 2, 3];
  all.save.crown = true;
  const allFlags = {
    duelFound: all.duelFound(), shopUnlocked: all.shopUnlocked(),
    practiceUnlocked: all.practiceUnlocked(),
  };
  const shown = shownGuideEntries(allFlags);
  check("全開放状態の案内広場は6件すべて並ぶ",
    shown.map((e) => e.name).join("・") ===
      "星屑グランプリ・遊び広場・ギャンブルホール・決闘場・ショップ・試し跳びの庭",
    shown.map((e) => e.name).join("・"));
  for (const e of shown) {
    check(`案内「${e.name}」を閉じる・退出すると案内広場へ戻る`,
      guideCloseDecision(e.action, e.action, idle) === "reopen",
      `action=${e.action} decision=${guideCloseDecision(e.action, e.action, idle)}`);
  }
  // 決闘: 試合・観戦へ入るためのロビー閉じでは戻りを保留し、
  // 試合を出てロビーを閉じたときに案内広場へ戻る
  check("決闘の試合開始・観戦開始では案内への戻りを保留する",
    guideCloseDecision("arena", "arena",
      { inMatch: true, spectating: false }) === "defer" &&
    guideCloseDecision("arena", "arena",
      { inMatch: false, spectating: true }) === "defer" &&
    guideCloseDecision("arena", "arena", idle) === "reopen",
    "");
  // 案内から始めていない閉じ方・別の画面の閉じ方では戻らない
  const actions = shown.map((e) => e.action) as GuideAction[];
  check("案内から始めていない画面を閉じても案内広場は開かない",
    actions.every((a) => guideCloseDecision(null, a, idle) === "none") &&
    actions.every((a) => actions
      .filter((b) => b !== a)
      .every((b) => guideCloseDecision(a, b, idle) === "none")),
    "");
  // 決闘場の開始操作: 開放後は機械戦へ実際に入場でき、
  // 退出で試合状態が解ける（未開放の拒否は上の新規状態）
  const arenaIn = all.enterCpuArena(1, "cpu", 2, "all", 0);
  const inMatchNow = all.inMatch();
  const deferNow = guideCloseDecision("arena", "arena",
    { inMatch: inMatchNow, spectating: all.isSpectating() });
  all.leaveArena();
  check("決闘場の開始操作で試合へ入り退出で解ける",
    arenaIn === true && inMatchNow === true &&
    deferNow === "defer" && all.inMatch() === false &&
    guideCloseDecision("arena", "arena",
      { inMatch: all.inMatch(),
        spectating: all.isSpectating() }) === "reopen",
    `入場=${arenaIn} 試合中=${inMatchNow}`);
  // 試し跳びの庭の開始・退出操作: 開放後は実際に入れて、
  // 集いの広間へ戻る操作で庭状態が解ける
  const allSeen = capture(all);
  // emitHud は実時間160ms間引き。simでは dirty() と同じ
  // 強制フラグで表示状態を読み直す
  const readHud = () => {
    all.lastHudAt = 0;
    all.emitHud();
    return allSeen.hud;
  };
  all.enterPractice();
  const inPracticeNow = readHud()?.inPractice === true;
  all.returnToWorkshop();
  readHud();
  check("試し跳びの庭の開始操作で入り退出で集いの広間へ戻る",
    inPracticeNow && allSeen.hud?.inPractice === false,
    `入場=${inPracticeNow} 退出後=${allSeen.hud?.inPractice}`);
  // ショップの開始条件: 2階クリア前は閉じ、クリア後は開く
  check("ショップは2階クリアで開放され開始できる",
    g.shopUnlocked() === false && all.shopUnlocked() === true,
    "");
}

// ---------- first lap: displayed breakdown = purse delta ----------
const LAP_WP: [number, number][] = [
  [2550, 700], [2850, 470], [2450, 340],
  [2550, 210], [2650, 80], [2840, -60],
];
function lapPilot(g: any, maxSec = 60) {
  const clears0 = g.save.stats.clears;
  const purse0 = g.purse();
  let wi = 0, frames = 0, holding = false, purseMoves = 0;
  let lastPurse = purse0;
  while (g.save.stats.clears === clears0 && frames < 60 * maxSec) {
    let [tx, ty] = LAP_WP[Math.min(wi, LAP_WP.length - 1)] as
      [number, number];
    if (g.grounded && Math.abs(cx(g) - tx) < 70 &&
        Math.abs(feet(g) - ty) < 50 && wi < LAP_WP.length - 1) {
      wi++;
      [tx, ty] = LAP_WP[wi] as [number, number];
    }
    if (g.grounded && ty < feet(g) - 40 && feet(g) - ty <= 170 &&
        cx(g) > 2220)
      holding = true;
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { left: cx(g) > tx + 8, right: cx(g) < tx - 8,
      jump: holding });
    frames++;
    if (g.purse() !== lastPurse) {
      purseMoves++; lastPurse = g.purse();
    }
  }
  return { ok: g.save.stats.clears === clears0 + 1,
    sec: frames / 60, paid: g.purse() - purse0, purseMoves,
    popups: g.popups.map((p: any) => p.text as string) };
}

const g = makeGame();
const seen = capture(g);
g.emitHud();
check("新規状態の目標表示は1つ（1周の表示だけ・誘導文なし）",
  seen.hud.objective === "" && seen.hud.lapPayout === 27 &&
  seen.hud.lapBreakdown === "基礎27" &&
  g.scene.hints.length === 0,
  `objective=「${seen.hud.objective}」 lap=${seen.hud.lapPayout} ${seen.hud.lapBreakdown}`);
const lap = lapPilot(g);
check("新規状態から実入力で1階を1周できる",
  lap.ok && lap.sec <= 60, `到達=${lap.sec.toFixed(2)}秒`);
{
  const text = lap.popups.find((t) => /^\+\d+枚（/.test(t)) ?? "";
  const total = Number(text.match(/^\+(\d+)枚/)?.[1] ?? NaN);
  const parts: Record<string, number> = {};
  for (const m of text.matchAll(/(基礎|速度|初回|記録|印|幸運)(\d+)/g))
    parts[m[1] as string] = Number(m[2]);
  const sum = Object.values(parts).reduce((a, b) => a + b, 0);
  check("獲得表示＝所持金増分・基礎27を含む内訳一致・初回報酬なし",
    lap.purseMoves === 1 && total === lap.paid && sum === lap.paid &&
    parts["基礎"] === 27 && parts["初回"] === undefined &&
    g.purse() === 150 + lap.paid,
    `表示=「${text}」 増分=${lap.paid} purse=${g.purse()}`);
}

// ---------- head-butt: painted price string = paid, effect now ----------
// capture every string the real block-card draw path paints
const painted: string[] = [];
{
  const grad = { addColorStop() {} };
  const recCtx: any = new Proxy({}, {
    get(_t, p) {
      if (p === "measureText")
        return (s: string) => ({ width: String(s).length * 10 });
      if (p === "createLinearGradient" ||
          p === "createRadialGradient" || p === "createPattern")
        return () => grad;
      if (p === "getImageData")
        return () => ({ data: new Uint8ClampedArray(4) });
      if (p === "fillText" || p === "strokeText")
        return (s: string) => { painted.push(String(s)); };
      return (..._a: any[]) => undefined;
    },
    set() { return true; },
  });
  (globalThis as any).document.createElement = () => ({
    width: 390, height: 844, style: {}, parentElement: null,
    getContext: () => recCtx,
    getBoundingClientRect: () =>
      ({ left: 0, top: 0, width: 390, height: 844 }),
    addEventListener() {}, removeEventListener() {},
    setAttribute() {},
  });
}
{
  const blk = g.scene.blocks.find((b: any) =>
    b.kind === "unit" && b.ref === "1" && b.floorY === 700);
  const walked = walkTo(g, blk.x + 26);
  for (let i = 0; i < 10; i++) step(g);
  g.tagSprites?.clear?.();
  g.blockCardSprites?.clear?.();
  painted.length = 0;
  g.drawBlock(blk);
  const priceText = painted.find((t) => /^[\d,]+$/.test(t)) ?? "";
  const shown = Number(priceText.replace(/,/g, ""));
  const baseBefore = g.clearBase(1);
  const purse0 = g.purse();
  const bonks0 = g.save.stats.bonks;
  let holding = true;
  for (let i = 0; i < 60 * 3; i++) {
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { jump: holding });
    if (g.save.stats.bonks > bonks0 && g.grounded) break;
  }
  const paid = purse0 - g.purse();
  g.emitHud();
  check("札に描かれた価格文字列＝頭突きの支払額",
    walked && painted.includes("報酬の刻印") &&
    shown > 0 && paid === shown,
    `描画=[${painted.join("/")}] 表示=${shown} 支払=${paid}`);
  check("購入の効果が直後に反映される（刻印段階・周回基礎・表示）",
    g.unitLv(1) === 1 && g.clearBase(1) > baseBefore &&
    seen.hud.lapBreakdown.includes(`基礎${g.clearBase(1)}`),
    `unitLv=${g.unitLv(1)} 基礎 ${baseBefore}->${g.clearBase(1)} 表示=${seen.hud.lapBreakdown}`);
}
finish();
