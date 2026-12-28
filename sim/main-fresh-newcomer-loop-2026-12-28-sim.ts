// 新規状態から最初の周回と強化購入までの通し
// (packet main-fresh-newcomer-loop-2026-12-28,
// SPEC-2026-12-24.3)。既存セーブに触れない一時状態
// (defaultSave) から、入口の出現位置→案内広場の看板
// (Eで案内だけ開く)→工房へ戻る→1階の登り→ゴール
// 一括受け取り→ハテナブロック頭突きで刻印購入→
// 次の周回完了、までを入力フレームで通し、区間時間
// と金額を数値で出す。ここでの時間は操縦入力の
// ゲーム内時間であり、人の実入力時間ではない
// (実画面の入口・工房は evidence の撮影で確認)。
// 二段ジャンプは価格札と「あと約何周分」の行が
// 吹き出し情報に載ることを固定する。壊した入力が
// 赤になる判定を含む。
//
//   bun sim/main-fresh-newcomer-loop-2026-12-28-sim.ts
import { G, makeGame, step, check, finish } from "./main-slice-harness.ts";
import { shownGuideEntries } from "../client/src/guide-entries.ts";

const cx = (g: any) => g.px + 17;
const feet = (g: any) => g.py + 44;
let frames = 0;
function walkTo(g: any, tx: number, maxSec = 30) {
  const f0 = frames;
  for (let i = 0; i < 60 * maxSec && Math.abs(cx(g) - tx) > 6; i++) {
    step(g, { left: cx(g) > tx, right: cx(g) < tx });
    frames++;
  }
  for (let i = 0; i < 30 && !g.grounded; i++) { step(g); frames++; }
  return { ok: Math.abs(cx(g) - tx) <= 12 && g.grounded,
    sec: (frames - f0) / 60 };
}
const LAP_WP: [number, number][] = [
  [2550, 700], [2850, 470], [2450, 340],
  [2550, 210], [2650, 80], [2840, -60],
];
function lapPilot(g: any, maxSec = 60) {
  const clears0 = g.save.stats.clears;
  const purse0 = g.purse();
  const f0 = frames;
  let wi = 0, holding = false, purseMoves = 0, lastPurse = purse0;
  while (g.save.stats.clears === clears0 && frames - f0 < 60 * maxSec) {
    let [tx, ty] = LAP_WP[Math.min(wi, LAP_WP.length - 1)] as [number, number];
    if (g.grounded && Math.abs(cx(g) - tx) < 70 &&
        Math.abs(feet(g) - ty) < 50 && wi < LAP_WP.length - 1) {
      wi++;
      [tx, ty] = LAP_WP[wi] as [number, number];
    }
    if (g.grounded && ty < feet(g) - 40 && feet(g) - ty <= 170 &&
        cx(g) > 2220) holding = true;
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { left: cx(g) > tx + 8, right: cx(g) < tx - 8, jump: holding });
    frames++;
    if (g.purse() !== lastPurse) { purseMoves++; lastPurse = g.purse(); }
  }
  return { ok: g.save.stats.clears === clears0 + 1,
    sec: (frames - f0) / 60, paid: g.purse() - purse0, purseMoves,
    timer: g.save.best["1"]?.time ?? -1 };
}
const blockOf = (g: any, kind: string, ref = "1") =>
  g.scene.blocks.find((b: any) =>
    b.kind === kind && b.ref === ref && b.floorY === 700);

const g = makeGame([]);
check("新規: 開始150枚・技なし・出現は工房",
  g.purse() === 150 && Object.keys(g.save.upgrades).length === 0,
  `purse=${g.purse()} cx=${Math.round(cx(g))} feet=${Math.round(feet(g))}`);

// 案内広場: 看板まで歩き、Eで案内だけ開く
const guideDoor = g.scene.doors.find((d: any) => d.kind === "guide");
const toGuide = walkTo(g, guideDoor.x);
const opened: string[] = [];
g.cb.onOpenPanel = (kind: string) => opened.push(kind);
const nearGuide = g.findNearDoor();
g.interact();
check("案内広場: 看板まで歩いてEで案内だけ開く",
  toGuide.ok && nearGuide?.kind === "guide" && opened.join(",") === "guide",
  `歩行=${toGuide.sec.toFixed(2)}秒 opened=${opened.join(",")}`);
{
  const shown = shownGuideEntries({ duelFound: false,
    shopUnlocked: false, practiceUnlocked: false }).map((e: any) => e.name);
  check("案内広場: 新規表示に決闘・転生・店・庭なし",
    shown.length === 3 &&
    !shown.some((n: string) =>
      ["決闘場", "転生", "ショップ", "試し跳びの庭"].includes(n)),
    `表示=${shown.join("/")}`);
  check("壊した入力: 決闘発見済みに偽ると新規判定が落ちる",
    shownGuideEntries({ duelFound: true, shopUnlocked: false,
      practiceUnlocked: false }).length !== 3);
}

// 工房へ戻って1周目
const back = walkTo(g, 1773);
const lap1 = lapPilot(g);
check("1周目: 登ってゴール・一括付与1回だけ",
  back.ok && lap1.ok && lap1.purseMoves === 1,
  `戻り=${back.sec.toFixed(2)}秒 周回=${lap1.sec.toFixed(2)}秒 ` +
  `タイマー=${lap1.timer.toFixed(2)}秒 +${lap1.paid}枚 残高=${g.purse()}`);
check("1周目: 付与は基礎27以上・残高=150+付与",
  lap1.paid >= 27 && g.purse() === 150 + lap1.paid,
  `+${lap1.paid}枚 残高=${g.purse()}`);

// 刻印を頭突き購入
{
  const block = blockOf(g, "unit");
  const tag = g.blockInfo(block).cost;
  const walk = walkTo(g, block.x + 26);
  const purse0 = g.purse();
  const bonks0 = g.save.stats.bonks;
  const f0 = frames;
  let holding = true;
  for (let i = 0; i < 60 * 3; i++) {
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { jump: holding });
    frames++;
    if (g.save.stats.bonks > bonks0 && g.grounded) break;
  }
  check("強化: 刻印を頭突き購入・支払い=価格札120",
    walk.ok && g.save.stats.bonks > bonks0 &&
    purse0 - g.purse() === 120 && tag === 120 && g.unitLv(1) === 1,
    `歩行=${walk.sec.toFixed(2)}秒 頭突き=${((frames - f0) / 60).toFixed(2)}秒 ` +
    `${purse0}→${g.purse()}枚 段階=${g.unitLv(1)}`);
}

// 次の周回
const lap2 = lapPilot(g);
check("2周目: 購入後も周回が回り一括付与",
  lap2.ok && lap2.purseMoves === 1 && lap2.paid > lap1.paid,
  `周回=${lap2.sec.toFixed(2)}秒 +${lap2.paid}枚 残高=${g.purse()}`);

// 二段ジャンプ: 価格と必要周回数が読めるか
{
  const info = g.blockInfo(blockOf(g, "upgrade", "double"));
  const runsLine = info.lines.find((l: string) => l.includes("周分")) ?? "";
  const runsText = runsLine.match(/約([\d,.]+)(万)?周/) ;
  const runs = runsText
    ? Math.round(Number(runsText[1]) * (runsText[2] ? 10000 : 1)) : 0;
  const expect = Math.ceil((900_000 - g.purse()) / g.clearBase(1));
  const readable = (price: number, line: string) =>
    price === 900_000 && /いまの1周基礎[\d,]+枚ならあと約[\d,.]+万?周分/.test(line);
  check("二段ジャンプ: 価格札90万・必要周回数の行あり",
    readable(info.cost, runsLine) && Math.abs(runs - expect) <= 50,
    `札=${info.cost} 行="${runsLine}" 計算=${expect}周 ` +
    `状態="${info.status}"`);
  check("壊した入力: 周回数の行を消すと読める判定が落ちる",
    !readable(info.cost, "") && !readable(800_000, runsLine) &&
    !readable(info.cost, "あと約21949周分のコインがいる"));
  console.log(
    `二段までの読み取り: 価格900,000枚 残高${g.purse()}枚 ` +
    `1周基礎${g.clearBase(1)}枚 あと約${runs}周分` +
    `(強化で基礎が増えるため実際の到達はこれより早い)`);
}

console.log(
  `区間表(操縦入力のゲーム内時間): 案内まで${toGuide.sec.toFixed(2)}秒 ` +
  `戻り${back.sec.toFixed(2)}秒 1周目${lap1.sec.toFixed(2)}秒+${lap1.paid}枚 ` +
  `刻印-120枚 2周目${lap2.sec.toFixed(2)}秒+${lap2.paid}枚 ` +
  `合計${(frames / 60).toFixed(2)}秒 残高${g.purse()}枚`);
finish();
