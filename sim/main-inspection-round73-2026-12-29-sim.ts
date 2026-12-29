// 検査73巡目（メイン連打・同時入力深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round73-2026-12-29-sim.ts
// 失点2件:
// (1) 押下即時ステップの借金上限0.05秒で、返済より速い
//     連打（マクロ・多キー連打）の物理時間が実時間を
//     超えて進んだ。合成入力の塊では1タスクで何百段も
//     回って固まる。上限超過の押下は次コマ待ちにする
//     （押下フラグは残り、入力は失われない）。
// (2) タッチボタンは input へ直接書いていたため、syncKeys
//     （キー操作、パッド接続中は毎コマの pollPad）が
//     押し続けている指を消した。パッド接続中はタッチが
//     死に、タッチ+キー同時押しでもタッチが落ちた。
//     touchHeld としてキー・パッドとOR統合する。
//     フォーカス喪失では指と押下待ちも全部消す。
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};

// ---------- (1) 連打と物理時間 ----------
// 60fps・物理120Hz（sub=1/120）。各コマ: 借金返済
// debt=min(debt, min(0.05, rawDt))、dt=min(0.05,rawDt)-debt。
// 押下辺は即時1段。旧: debt=min(0.05, debt+sub)（超過は
// 免除）。新: debt+sub>0.05 なら即時段なし（次コマ待ち）。
const SUB = 1 / 120, FRAME = 1 / 60;
function runMash(edgesPerSec: number, seconds: number,
  mode: "old" | "new", burst = 0) {
  let debt = 0, phys = 0, edgeAcc = 0;
  const frames = Math.round(seconds / FRAME);
  for (let f = 0; f < frames; f++) {
    const repay = Math.min(debt, Math.min(0.05, FRAME));
    debt -= repay;
    phys += Math.min(0.05, FRAME) - repay;
    edgeAcc += edgesPerSec * FRAME + (f === 0 ? burst : 0);
    const edges = Math.floor(edgeAcc);
    edgeAcc -= edges;
    for (let e = 0; e < edges; e++) {
      if (mode === "new" && debt + SUB > 0.05 + 1e-9) continue;
      phys += SUB;
      debt = Math.min(0.05, debt + SUB);
    }
  }
  return phys;
}
for (const [name, rate] of [
  ["human-mash-20", 20], ["drumming-120", 120],
  ["macro-480", 480], ["macro-960", 960],
] as const) {
  const oldPhys = runMash(rate, 10, "old");
  const newPhys = runMash(rate, 10, "new");
  check(`${name}-new-real-time`, newPhys <= 10 + 0.05 + 1e-9,
    `phys=${newPhys.toFixed(3)}`);
  check(`${name}-new-not-frozen`, newPhys >= 10 - 0.05,
    `phys=${newPhys.toFixed(3)}`);
  if (rate >= 480)
    check(`${name}-old-fast-forward`, oldPhys > 11,
      `old=${oldPhys.toFixed(2)}`);
}
// 合成入力の塊: 1コマに1000辺。旧は1000段=8.3秒ぶんが
// 1タスクで回り、新は上限6段まで
{
  const oldBurst = runMash(0, FRAME, "old", 1000);
  const newBurst = runMash(0, FRAME, "new", 1000);
  check("burst-old-hundreds-of-steps", oldBurst > 8,
    `old=${oldBurst.toFixed(2)}`);
  check("burst-new-capped", newBurst <= FRAME + 0.05 + 1e-9,
    `new=${newBurst.toFixed(4)}`);
}
// 通常の同時押し（跳躍+ダッシュ+左右の4辺/コマ）は
// 即時段のまま失われない
{
  let debt = 0, stepped = 0;
  for (let e = 0; e < 4; e++) {
    if (debt + SUB > 0.05 + 1e-9) continue;
    stepped++; debt = Math.min(0.05, debt + SUB);
  }
  check("simultaneous-4-edges-step", stepped === 4);
}

// ---------- (2) タッチとキー・パッドの同時押し ----------
// 旧: input はタッチ直接書き、syncKeys が上書き。
// 新: input = keys OR pad OR touchHeld。
{
  const oldSync = (key: boolean, pad: boolean) => key || pad;
  let oldInput = true; // 指を押し続けている
  oldInput = oldSync(false, false); // パッド接続中の pollPad
  check("old-touch-wiped-by-sync", oldInput === false);
  const merge = (key: boolean, pad: boolean, touch: boolean) =>
    key || pad || touch;
  check("new-touch-survives-sync", merge(false, false, true));
  check("new-touch-release-key-holds", merge(true, false, false));
  check("new-all-released", !merge(false, false, false));
  // フォーカス喪失: 全源と押下待ちを消すので、指の
  // pointerup が来なくても押しっぱなしにならない
  const afterBlur = merge(false, false, false);
  check("blur-clears-held", afterBlur === false);
}

// ---------- 購入連打で一度だけ精算（既存機構の固定） ----------
// 頭突き連打: 1回ごとに現在段階の価格を再計算し、
// 財布が足りる分だけ段階が進む。支払い合計=各段階価格の和、
// 財布は負にならない（価格は段階ごとに上がる）。
{
  let purse = 10_000, lv = 0, paid = 0;
  const price = (l: number) => Math.round(100 * Math.pow(2.2, l));
  for (let i = 0; i < 1000; i++) {
    const cost = price(lv);
    if (purse < cost) continue; // dull: 支払いなし
    purse -= cost; paid += cost; lv++;
  }
  let expect = 0;
  for (let l = 0; l < lv; l++) expect += price(l);
  check("bonk-mash-paid-sum", paid === expect && purse >= 0,
    `lv=${lv} paid=${paid} purse=${purse}`);
  check("bonk-mash-stops-at-purse", price(lv) > purse);
}
// まとめ買い連打: 同じ個数の再実行は新しい段階から
// 再見積もりされ、足りなければ何も引かれない
{
  let purse = 5_000, lv = 0;
  const price = (l: number) => Math.round(100 * Math.pow(2.2, l));
  const buyBulk = (count: number) => {
    let total = 0;
    for (let i = 0; i < count; i++) total += price(lv + i);
    if (purse < total) return false;
    purse -= total; lv += count; return true;
  };
  const first = buyBulk(3);
  const purseAfterFirst = purse;
  // 2回目は新しい段階の価格で再見積もりされ、残高不足で
  // 拒否される。拒否では1枚も引かれない
  const second = buyBulk(3);
  check("bulk-mash-requotes-refuses",
    first && !second && purse === purseAfterFirst && lv === 3,
    `purse=${purse}`);
  check("bulk-mash-never-negative", purse >= 0 && lv % 3 === 0,
    `lv=${lv} purse=${purse}`);
}
// 店の所持品連打: 所持済みは装備のみで二重支払いなし
// （buyWeapon/buyEmote 等の owned 分岐を配線で固定）

// ---------- 配線（本体コード） ----------
const game = fs.readFileSync("client/src/game.ts", "utf8");
check("wire-press-debt-bound",
  game.includes("if (this.pressStepDebt + sub > 0.05 + 1e-9) return;"));
check("wire-touch-held-merged",
  game.includes("private touchHeld") &&
  game.includes("p.jump || t.jump"));
check("wire-touch-writes-held",
  game.includes("this.touchHeld[name] = down;"));
check("wire-no-direct-touch-input",
  !game.includes("this.input.jump = down;") &&
  !game.includes("this.input[name] = down;"));
check("wire-blur-clears-touch",
  game.includes("cg-round73: a finger held through the blur"));
check("wire-key-repeat-ignored", game.includes("if (e.repeat) return;"));
check("wire-bonk-requotes",
  game.includes("const costLog = this.priceLog(perkCostLog(def, lv), def.stage);"));
check("wire-bulk-requotes",
  game.includes("const quote = this.bulkQuote(b, count);"));
check("wire-owned-no-repay",
  game.includes("if (this.save.ownedWeapons.includes(id)) return this.equipWeapon(id);"));
check("wire-interact-grounded",
  game.includes("if (this.inArena || !this.grounded) return null;"));
// 経済定数不変の目印（周回基礎27・祭壇3,000万×7）
check("economy-unchanged",
  game.includes("starts at 27 coins a lap") &&
  game.includes("30_000_000 * Math.pow(7, lv)"));

console.log(`\nround73: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
