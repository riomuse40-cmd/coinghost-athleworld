// 陳腐化sim2件の切り分けと星屑クラッシュ手動降り
// (2026-12-30, SPEC-2026-12-24.3, packet
// main-stale-sims-crash-manual-2026-12-30)。
// 陳腐化の正体:
//  - main-explore-branch-fork-reward-2026-12-27 の52 FAIL
//    は入口1本道化 (分岐全体が東へ540px、entry x0+840)
//    と区間3・4の休み棚、下り棚の returnLane 分離に
//    旧期待が追いついていないもの。本体の後退ではない。
//    同sim内で entry 基準の入口画面・休み1段までの登り・
//    下り棚の東進へ同強度で置換し、壊した入力で赤になる
//    判定を足した。実入力パイロットも幹道の跳び越え岩を
//    跳ぶ形にし、頂上棚到達と歩行帰還を再確認した。
//  - main-settings-open-2026-12-28 の1 FAIL はタイトルの
//    引き継ぎ欄が設定ガードで包まれ字面が変わったもの。
//    入口が引き継ぎ欄より上という条件は呼び出し位置で
//    直接見る形に置換し、下へ移した壊した入力で赤にした。
// ここではクラッシュ手動降りの経路を出荷ソースで直接
// assertする: 飛行中だけ降りられ、1.02倍未満では降りず、
// 墜落点到達後は降りられず墜落になり、受け取りは
// floor(賭け点×倍率) で持ち点へ同期加算され、精算は
// 一度だけ、同じ席で再打ち上げでき、持ち点0では自動
// 精算する。実入力のクリック確認は証拠JSONの実画面記録。
import { readFileSync } from "node:fs";
const src = readFileSync(
  new URL("../client/src/new-games-ui.tsx", import.meta.url),
  "utf8");
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name); }
};
const check = (s: string) => {
  const cash = s.slice(s.indexOf("const cashOut = () => {"),
    s.indexOf("const flying = phase"));
  const end = s.slice(s.indexOf("const endFlight ="),
    s.indexOf("const launch = () => {"));
  return {
    onlyFlying: cash.includes("if (!s.flying) return;"),
    minMult: cash.includes("if (m < 1.02) return;"),
    crashFirst: cash.includes(
      "if (m >= s.crashAt) { endFlight(null); return; }"),
    manualEnds: cash.includes("endFlight(m);"),
    gainFloor: end.includes(
      "const gain = Math.floor(s.bet * cashedAt);"),
    chipsSync: end.includes("chipsRef.current += gain;") &&
      end.includes("setChips(chipsRef.current);"),
    flyingOff: end.includes("s.flying = false;"),
    autoSettleZero: end.includes("if (chipsRef.current < 1)") &&
      end.includes("settle(chipsRef.current)"),
    settleOnce: s.includes("if (st.current.done) return;") &&
      s.includes("st.current.done = true;"),
    relaunchSameSeat: s.includes("disabled={chips < 1}") &&
      s.includes("onClick={launch}") &&
      s.includes("if (s.flying || s.done) return;"),
    cashButton: s.includes("onClick={cashOut}") &&
      s.includes("降りる！"),
    settleButton: s.includes(
      "onClick={() => settle(chipsRef.current)}") &&
      s.includes("disabled={flying}"),
  };
};
const r = check(src);
ok("手動降りは飛行中だけ効く", r.onlyFlying);
ok("1.02倍未満では降りられない", r.minMult);
ok("墜落点到達後は降りられず墜落", r.crashFirst);
ok("手動降りは現在倍率で飛行を終える", r.manualEnds);
ok("受け取りは賭け点×倍率の切り捨て", r.gainFloor);
ok("受け取りは持ち点へ同期加算", r.chipsSync);
ok("飛行終了で飛行中フラグが落ちる（二重降りなし）",
  r.flyingOff);
ok("持ち点0では同じ席で自動精算", r.autoSettleZero);
ok("精算は一度だけ", r.settleOnce);
ok("同じ席で再打ち上げできる", r.relaunchSameSeat);
ok("降りるボタンが手動降りに結線", r.cashButton);
ok("精算ボタンは飛行中無効", r.settleButton);
// 数値モデル: 賭け250点を1.50倍で降りれば375点受け取り
// 純増125点、持ち点1000→750→1125。二度目の降りは
// 飛行中でないため何も起きない形を数でも固定する
{
  let chips = 1000, flying = false;
  const bet = 250;
  chips -= bet; flying = true;
  const cash = (m: number) => {
    if (!flying || m < 1.02) return 0;
    flying = false;
    const gain = Math.floor(bet * m);
    chips += gain;
    return gain;
  };
  ok("数値: 250点×1.50倍=375点・持ち点1125",
    cash(1.5) === 375 && chips === 1125);
  ok("数値: 二度目の降りは0点・持ち点不変",
    cash(2) === 0 && chips === 1125);
}
// 壊した入力: 各ガードを外すと赤になる
const broken: [string, string, keyof ReturnType<typeof check>][] = [
  ["飛行中ガードなし", src.replace(
    "const cashOut = () => {\n    const s = st.current;\n    if (!s.flying) return;",
    "const cashOut = () => {\n    const s = st.current;"),
    "onlyFlying"],
  ["最低倍率なし", src.replace(
    "if (m < 1.02) return;", ""), "minMult"],
  ["墜落判定なし", src.replace(
    "if (m >= s.crashAt) { endFlight(null); return; }", ""),
    "crashFirst"],
  ["受け取り切り捨てなし", src.replace(
    "Math.floor(s.bet * cashedAt)", "s.bet * cashedAt"),
    "gainFloor"],
  ["精算一度だけなし", src.replace(
    "if (st.current.done) return;", ""), "settleOnce"],
  ["再打ち上げ無効化なし", src.replace(
    "disabled={chips < 1}", "disabled={false}"),
    "relaunchSameSeat"],
];
for (const [name, s, key] of broken)
  ok(`壊した入力: ${name}は赤`, !check(s)[key]);
console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);
