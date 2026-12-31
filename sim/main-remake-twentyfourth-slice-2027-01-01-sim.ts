// 作り直し第二十四スライス検査 (2027-01-01, packet
// main-remake-twentyfourth-slice-2027-01-01,
// SPEC-2026-12-24.3)。公開中ミニゲーム9台の入口と
// 代表台（星屑釣り・星屑パット）の開始・遊び・終了・
// 報酬・もう1回を通常幅と390幅で実入力判定した。
// 最悪は精算画面の「もう1回」がコイン不足で押せない
// とき理由が画面に出ず、意味のない薄いボタンに見えた
// 点（星屑釣り参加費100枚・戻り0枚・いま50枚、
// 星屑パット参加費50枚・戻り0枚・いま0枚で実測）。
// 理由の文を出し、0点では自己ベストと出さない形に
// した。このsimは公開9台と個別案内、精算の参加費と
// 戻り、もう1回の可否を出荷コードで数え、壊した入力
// （同額・数値でない所持・0点）で赤になる反証つき。
//
//   bun sim/main-remake-twentyfourth-slice-2027-01-01-sim.ts
import { readFileSync } from "node:fs";
import {
  PLAY_PUBLISHED, PLAY_KINDS, PLAY_MAX_MULT,
  playSettlement, playAgainBlocked,
} from "../client/src/play";
import { PLAY_GUIDES } from "../client/src/play-guide";

let pass = 0;
const ok = (cond: boolean, label: string) => {
  if (!cond) throw new Error(`FAIL ${label}`);
  pass += 1;
  console.log(`ok ${label}`);
};

// 公開中は9台で、案内は台ごとに個別に読める
ok(PLAY_PUBLISHED.size === 9, "公開中ミニゲーム9台");
ok(PLAY_GUIDES.length === 9, "個別案内9件");
for (const g of PLAY_GUIDES) {
  ok(g.how.length > 20 && g.win.length > 10 &&
    g.bet.includes("参加費") && g.reward.includes("2.6倍"),
    `${g.name}の案内が進め方・勝ち方・参加費・報酬で読める`);
}
ok(PLAY_GUIDES.some((g) => g.name === "星屑釣り"),
  "星屑釣りの案内がある");
ok(new Set(PLAY_GUIDES.map((g) => g.how)).size === 9,
  "案内の進め方は9台とも別文");
ok(PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind))
  .every((k) => PLAY_GUIDES.some((g) => g.id === k.kind)),
  "公開9台すべてに案内がある");

// 精算: 実測した2件と勝ち・引き分けの上限
const settle = (score: number, rivalScore: number, feeLog: number) =>
  playSettlement({
    score, rivalScore, rivalWinMul: 1.12, feeLog,
    streakBefore: 0, gearPower: 0, collectionCount: 0,
    gambleItemCount: 0, featured: false,
  });
const fish = settle(0, 747, 2);
ok(fish.outcome === "lose" && fish.rewardLog === -1,
  "星屑釣り0点・参加費100枚は戻り0枚");
const putt = settle(79, 576, Math.log10(50));
ok(putt.outcome === "lose" && putt.rewardMult > 0 &&
  putt.rewardMult < 0.02,
  "星屑パット79点・参加費50枚は戻りが参加費の2%未満");
const win = settle(900, 747, 2);
ok(win.outcome === "win" && win.rewardLog > 2 &&
  win.rewardMult <= PLAY_MAX_MULT,
  "ライバル超えは参加費より多く戻り最大2.6倍まで");
const draw = settle(747, 747, 2);
ok(draw.outcome === "draw" && draw.rewardMult < 1,
  "同点は参加費全額は戻らない");

// もう1回: 実測2件は押せず、足りれば押せる
ok(playAgainBlocked(Math.log10(50), 2),
  "いま50枚・参加費100枚はもう1回できない");
ok(playAgainBlocked(-Infinity, Math.log10(50)),
  "いま0枚・参加費50枚はもう1回できない");
ok(!playAgainBlocked(2, 2),
  "反証: 同額100枚・参加費100枚は押せる");
ok(!playAgainBlocked(Math.log10(150), 2),
  "反証: いま150枚・参加費100枚は押せる");
ok(playAgainBlocked(NaN, 2),
  "反証: 数値でない所持では押せない");

// 画面側: 理由の文と0点自己ベスト抑止が実在し、
// 撮影用一時パネルは残っていない
const ui = readFileSync(
  new URL("../client/src/play-ui.tsx", import.meta.url), "utf8");
ok(ui.includes("コインが足りないので、もう1回はできない"),
  "精算画面に押せない理由の文がある");
ok(ui.includes("res.isBest && score > 0"),
  "0点では自己ベストと出さない");
ok(!ui.includes("cg-shot-temp") && !ui.includes("cgshot"),
  "撮影用一時パネルなし");

console.log(`ALL PASS ${pass}件`);
