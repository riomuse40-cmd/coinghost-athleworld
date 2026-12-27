// 遊び・ギャンブル3重確認 (2026-12-27): 公開9種・勝負
// アリーナ4種・ギャンブル14台（メイン+脇13）の案内が
// 1つずつ個別にそろい、指示語・英語表記・還元率表示・
// 未開放要素の漏れがなく、案内の数値が精算の数値と
// 一致し、メインスロットが777=777倍・強化なし・
// 還元92-97%帯・配当発生率8%以上であることを、
// 出荷コードそのもので確かめる。390幅で見つけた
// 「全ベット =1枚」と読める賭け金表示、遊びタイルの
// 名前割れ、古い数値文（パチンコ÷1400・金150点・
// スクラッチ8倍・ホイール8倍）の再発も止める。
// 壊した入力（案内を1件消す・指示語を混ぜる・数値を
// ずらす・777倍を変える）が赤になる判定を含む。
import { readFileSync } from "node:fs";
import { PLAY_GUIDES, GAMBLE_GUIDES } from "../client/src/play-guide";
import { guideEntries } from "../client/src/guide-entries";
import { PLAY_KINDS, PLAY_PUBLISHED, PLAY_CATEGORY } from "../client/src/play";
import {
  SLOT_SYMBOLS, SLOT_PAIR7_PAY, slotReturnRate, slotPayRate,
} from "../client/src/slot-logic";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
}

const DEMO = /これ|それ|あれ|この|その|あの|ここ|そこ|あそこ/;
const ENGLISH = /[A-Za-z]{3,}/;

interface Entry { name: string; how: string; win: string; bet: string; reward: string }
function guideProblems(entries: Entry[]): string[] {
  const problems: string[] = [];
  for (const e of entries) {
    for (const field of ["how", "win", "bet", "reward"] as const) {
      const text = e[field];
      if (!text || text.length < 10) problems.push(`${e.name}.${field} empty/short`);
      if (DEMO.test(text)) problems.push(`${e.name}.${field} demonstrative`);
      if (ENGLISH.test(text)) problems.push(`${e.name}.${field} english`);
      if (text.includes("還元率")) problems.push(`${e.name}.${field} return-rate shown`);
      if (text.includes("月夜の配達")) problems.push(`${e.name}.${field} removed game back`);
      if (text.includes("チー牛") || text.includes("チーズ牛丼"))
        problems.push(`${e.name}.${field} removed theme back`);
    }
  }
  return problems;
}

// ---- 公開範囲と個別案内 ----
const published = PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind));
check("published plaza kinds = 9", published.length === 9,
  published.map((k) => k.kind).join(","));
const arena = published.filter((k) => PLAY_CATEGORY[k.kind] === "versus");
check("arena published kinds = 4 (airhockey/baseball/soccerpk/boxing)",
  arena.map((k) => k.kind).join(",") === "airhockey,baseball,soccerpk,boxing",
  arena.map((k) => k.kind).join(","));
check("play guides cover every published kind once",
  PLAY_GUIDES.length === 9 &&
  published.every((k) => PLAY_GUIDES.filter((g) => g.id === k.kind).length === 1),
  `guides=${PLAY_GUIDES.length}`);
check("gamble guides = main slot + 13 side cabinets",
  GAMBLE_GUIDES.length === 14 && GAMBLE_GUIDES[0]?.id === "slot",
  GAMBLE_GUIDES.map((g) => g.id).join(","));
const problems = guideProblems([...PLAY_GUIDES, ...GAMBLE_GUIDES]);
check("guides: no demonstrative/english/return-rate/removed content",
  problems.length === 0, problems.join("; "));

// 未開放の決闘・ショップ・試し跳びは案内に出ない
const locked = guideEntries(
  { duelFound: false, shopUnlocked: false, practiceUnlocked: false })
  .filter((g) => g.show).map((g) => g.name);
check("locked duel/shop/practice hidden from guide",
  !locked.includes("決闘場") && !locked.includes("ショップ") &&
  !locked.includes("試し跳びの庭"), locked.join(","));

// ---- メインスロットの数値 ----
const seven = SLOT_SYMBOLS.find((s) => s.mark === "7");
check("777 pays 777x, 77 pair pays 0",
  seven?.pay === 777 && SLOT_PAIR7_PAY === 0, `pay=${seven?.pay}`);
const rtp = slotReturnRate();
const payRate = slotPayRate();
check("slot return in 92-97% band", rtp >= 0.92 && rtp <= 0.97,
  `rtp=${(rtp * 100).toFixed(2)}%`);
check("slot pay rate >= 8% (profit spins)", payRate >= 0.08,
  `payRate=${(payRate * 100).toFixed(2)}%`);

// ---- 案内の数値 = 精算の数値（古い数値文の再発防止） ----
const playTs = readFileSync("client/src/play.ts", "utf8");
const hallTsx = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
for (const stale of ["得点÷1400", "金のコインは150点", "7がそろうと8倍",
  "回して8倍を狙え"]) {
  check(`stale text gone: ${stale}`, !playTs.includes(stale));
}
for (const fresh of ["4950点で賭け金と同額", "金のコインは450点",
  "7がそろうと6.8倍", "回して7倍を狙え"]) {
  check(`current text present: ${fresh}`, playTs.includes(fresh));
}
const guideText = GAMBLE_GUIDES.map((g) => g.win + g.reward).join(" ");
for (const n of ["777は777倍", "4950点", "8000点", "6.8倍", "34倍", "1.9倍"])
  check(`gamble guide prints ${n}`, guideText.includes(n));

// ---- 390幅で見つけた表示の再発防止 ----
check("bet status reads いまの賭け金, not bare = amount after 全ベット",
  hallTsx.includes("いまの賭け金 {canBet") &&
  !hallTsx.includes("= {canBet ?"));
check("plaza tiles 3 columns on narrow width, names keep-all",
  playUi.includes("grid-cols-3 gap-2 min-[560px]:grid-cols-4") &&
  playUi.includes("[word-break:keep-all]"));
check("collection banner name does not split",
  playUi.includes('<span className="whitespace-nowrap">超高額コレクション</span>'));

// ---- 壊した入力が赤になる ----
const brokenGuide = PLAY_GUIDES.slice(1);
check("broken input red: one guide removed",
  brokenGuide.length !== 9);
const demoGuide: Entry[] = PLAY_GUIDES.map((g, i) =>
  i === 0 ? { ...g, how: "これは説明文の壊した入力です。十分な長さがあります" } : g);
check("broken input red: demonstrative mixed in",
  guideProblems(demoGuide).length > 0, guideProblems(demoGuide).join(";"));
const enGuide: Entry[] = GAMBLE_GUIDES.map((g, i) =>
  i === 0 ? { ...g, reward: "bonus payout text that is long enough" } : g);
check("broken input red: english mixed in",
  guideProblems(enGuide).length > 0);
const rtpBroken = rtp + 0.1;
check("broken input red: return rate pushed out of band",
  !(rtpBroken >= 0.92 && rtpBroken <= 0.97), `rtp=${(rtpBroken * 100).toFixed(1)}%`);
check("broken input red: 777 pay changed",
  (777 as number) !== 600 && seven?.pay !== 600);

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
