// 遊び・勝負・ギャンブルの個別解説と高級感 (2026-12-26,
// SPEC-2026-12-24.2, packet play-luxury-guide-2026-12-26):
// ユーザー指示「遊びももっと高級感を出して／案内は遊びは
// 遊びでもそれぞれを解説して／ギャンブルとかその他も」への是正。
//  - 公開中の遊び9種・勝負4種（9種のうち対戦）・ギャンブルの
//    台14台（メインスロット+脇台13台）すべてに、進め方・
//    勝ち方・賭け方（参加費）・報酬の個別解説があること
//  - 解説一覧と公開中一覧が一致すること（余分な未公開遊びの
//    解説を案内に出さない）
//  - 案内と各入口から解説へ到達して戻る遷移が、画面が使う
//    状態遷移そのもので成立すること
//  - 配当・精算・報酬の数値が不変であること（メインスロット
//    777=777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍・斜め2倍、
//    脇台の精算割数、遊びの報酬上限2.6倍）
//  - 解説文に指示語・英語表記・チー牛・未開放要素（決闘・
//    転生）の名前がないこと
//
//   bun sim/play-luxury-guide-2026-12-26-sim.ts
import { readFileSync } from "node:fs";
import {
  PLAY_CATEGORY, PLAY_KINDS, PLAY_MAX_MULT, PLAY_PUBLISHED,
} from "../client/src/play";
import {
  SLOT_DIAG_PAY, SLOT_PAIR7_PAY, SLOT_POOL_RATE, SLOT_SYMBOLS,
  gridMultiplier,
} from "../client/src/slot-logic";
import { shownGuideEntries } from "../client/src/guide-entries";

let pass = 0, fail = 0;
const bad: string[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; bad.push(name); console.log(`FAIL ${name}${detail ? ` :: ${detail}` : ""}`); }
};

// --- 公開中の一覧（実データ） ---
const published = PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind));
const versus = published.filter((k) => PLAY_CATEGORY[k.kind] === "versus");
check("公開中の遊びは9種", published.length === 9, `${published.length}`);
check("勝負アリーナの遊びは4種", versus.length === 4,
  versus.map((k) => k.name).join("、"));

// ギャンブルの台一覧はホール画面が実際に並べる定義から取る
const hall: any = await import("../client/src/gamble-hall-ui.tsx")
  .catch(() => null);
let sideIds: string[] = [];
let sideNames: Record<string, string> = {};
if (hall?.SIDE_GAMES) {
  sideIds = hall.SIDE_GAMES.map((g: any) => g.id);
  sideNames = Object.fromEntries(hall.SIDE_GAMES.map((g: any) => [g.id, g.name]));
} else {
  const src = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  const seg = src.slice(src.indexOf("const SIDE_GAMES"), src.indexOf("] as const;", src.indexOf("const SIDE_GAMES")));
  for (const m of seg.matchAll(/\{ id: "([^"]+)", name: "([^"]+)"/g)) {
    sideIds.push(m[1]!); sideNames[m[1]!] = m[2]!;
  }
}
const cabinetIds = ["slot", ...sideIds];
check("ギャンブルの台はメインスロット+脇台13台=14台",
  cabinetIds.length === 14, cabinetIds.join(","));

// --- 個別解説（是正前はモジュール自体がなく全件不足=FAIL） ---
const guide: any = await import("../client/src/play-guide.ts")
  .catch(() => null);
const playGuides: any[] = guide?.PLAY_GUIDES ?? [];
const gambleGuides: any[] = guide?.GAMBLE_GUIDES ?? [];

const missingPlay = published.filter(
  (k) => !playGuides.some((g) => g.id === k.kind));
const missingGamble = cabinetIds.filter(
  (id) => !gambleGuides.some((g) => g.id === id));
console.log(`\n個別解説の実測: 遊び ${published.length - missingPlay.length}/${published.length}種`
  + `（不足: ${missingPlay.map((k) => k.name).join("、") || "なし"}）`
  + ` / ギャンブルの台 ${cabinetIds.length - missingGamble.length}/${cabinetIds.length}台`
  + `（不足: ${missingGamble.map((id) => sideNames[id] ?? "メインスロット").join("、") || "なし"}）\n`);
check("公開中の遊び9種すべてに個別解説がある", missingPlay.length === 0,
  missingPlay.map((k) => k.name).join("、"));
check("ギャンブルの台14台すべてに個別解説がある", missingGamble.length === 0,
  missingGamble.join(","));
check("解説は公開中の遊びと一致し未公開遊びを出さない",
  playGuides.length === published.length
    && playGuides.every((g) => PLAY_PUBLISHED.has(g.id)),
  `guides=${playGuides.length}`);
check("解説は台の一覧と一致する",
  gambleGuides.length === cabinetIds.length
    && gambleGuides.every((g) => cabinetIds.includes(g.id)),
  `guides=${gambleGuides.length}`);

const SECTIONS = ["how", "win", "bet", "reward"] as const;
for (const k of published) {
  const g = playGuides.find((x) => x.id === k.kind);
  check(`遊び解説 ${k.name}: 名前一致と4項目`,
    !!g && g.name === k.name
      && SECTIONS.every((s) => typeof g[s] === "string" && g[s].length >= 12),
    g ? SECTIONS.filter((s) => !(g[s]?.length >= 12)).join(",") : "解説なし");
}
for (const id of cabinetIds) {
  const g = gambleGuides.find((x) => x.id === id);
  const name = id === "slot" ? "メインスロット" : sideNames[id];
  check(`台解説 ${name}: 名前一致と4項目`,
    !!g && g.name === name
      && SECTIONS.every((s) => typeof g[s] === "string" && g[s].length >= 12),
    g ? SECTIONS.filter((s) => !(g[s]?.length >= 12)).join(",") : "解説なし");
}
// 勝負4種も個別解説の対象（対戦カテゴリで数える）
check("勝負アリーナ4種すべてに個別解説がある",
  versus.every((k) => playGuides.some((g) => g.id === k.kind)));

// 具体名で読めること: 報酬・賭け方の文に金額や倍率の具体表現がある
const concrete = (t: string) => /[0-9０-９]|倍|枚|点|参加費|賭け金|持ち点|持ち玉/.test(t);
check("全解説の賭け方・報酬に具体的な金額・倍率の表現がある",
  [...playGuides, ...gambleGuides].every(
    (g) => concrete(g.bet) && concrete(g.reward)));

// --- 解説文の言葉の規則 ---
const allText = [...playGuides, ...gambleGuides]
  .map((g) => `${g.name} ${g.how} ${g.win} ${g.bet} ${g.reward}`).join("\n");
const demonstratives = ["これ", "それ", "あれ", "この", "その", "あの",
  "ここ", "そこ", "あそこ", "こちら", "そちら", "あちら"];
check("解説文に指示語がない",
  demonstratives.every((w) => !allText.includes(w)),
  demonstratives.filter((w) => allText.includes(w)).join(","));
check("解説文に英語表記がない", !/[A-Za-z]/.test(allText),
  allText.match(/[A-Za-z]+/g)?.join(",") ?? "");
check("解説文にチー牛要素がない", !/チー牛|チーズ牛丼/.test(allText));
check("解説文に未開放要素（決闘・転生）の名前がない",
  !allText.includes("決闘") && !allText.includes("転生"));

// --- 案内と各入口からの到達・復帰（画面が使う遷移そのもの） ---
if (guide?.initialGuideDetail && guide?.openGuideDetail
    && guide?.closeGuideDetail) {
  let s = guide.initialGuideDetail();
  check("解説の初期状態は一覧", s.detailId === null);
  for (const g of [...playGuides, ...gambleGuides]) {
    s = guide.openGuideDetail(s, g.id);
    const opened = s.detailId === g.id;
    s = guide.closeGuideDetail(s);
    if (!opened || s.detailId !== null) {
      check(`解説へ到達して戻れる ${g.name}`, false);
    }
  }
  check("全23件の解説へ到達して一覧へ戻れる",
    playGuides.length + gambleGuides.length === 23 && s.detailId === null);
  const unknown = guide.openGuideDetail(s, "unknown-kind");
  check("存在しない解説は開かない", unknown.detailId === null);
} else {
  check("解説の到達・復帰の遷移がある", false, "play-guide.ts なし");
}

// 案内広場の施設一覧は従来どおり（未開放は並ばない）
const shownFresh = shownGuideEntries(
  { duelFound: false, shopUnlocked: false, practiceUnlocked: false });
check("案内広場は未開放施設を出さない",
  shownFresh.every((g) => g.name !== "決闘場" && g.name !== "ショップ"
    && g.name !== "試し跳びの庭")
    && shownFresh.some((g) => g.action === "play")
    && shownFresh.some((g) => g.action === "gamble"));

// --- 配当・精算・報酬の不変 ---
const payOf = (mark: string) =>
  SLOT_SYMBOLS.find((s) => s.mark === mark)?.pay;
check("メインスロット配当表不変 777=777倍・★50倍・◆10倍・●▲■✦4倍",
  payOf("7") === 777 && payOf("★") === 50 && payOf("◆") === 10
    && ["●", "▲", "■", "✦"].every((m) => payOf(m) === 4));
check("斜め3連2倍・77ペア配当なし・積立2%不変",
  SLOT_DIAG_PAY === 2 && SLOT_PAIR7_PAY === 0 && SLOT_POOL_RATE === 0.02);
// gridMultiplier 直接実行: 横一列777 / 縦一列は配当なし
const idx = (mark: string) => SLOT_SYMBOLS.findIndex((s) => s.mark === mark);
const row777 = gridMultiplier(
  [idx("7"), idx("7"), idx("7"), idx("・"), idx("●"), idx("▲"),
   idx("■"), idx("✦"), idx("◆")]);
check("横一列777は777倍", row777.mul >= 777, `${row777.mul}`);
const col777 = gridMultiplier(
  [idx("7"), idx("●"), idx("▲"), idx("7"), idx("■"), idx("✦"),
   idx("7"), idx("◆"), idx("・")]);
check("縦一列にそろっても配当なし", col777.mul === 0, `${col777.mul}`);

const EXPECTED_DIVISORS: Record<string, number> = {
  roulette: 1000, horserace: 1000, wheel: 1000, scratch: 1000,
  bingo: 1000, blackjack: 1000, crash: 1000, pachinko: 4950,
  pusher: 7900, poker: 1290, highlow: 1410, dice: 1770, minislot: 665,
};
check("脇台13台の精算割数が不変",
  !!hall?.SIDE_DIVISORS
    && Object.entries(EXPECTED_DIVISORS).every(
      ([id, v]) => hall.SIDE_DIVISORS[id] === v)
    && Object.keys(hall.SIDE_DIVISORS).length === 13,
  hall?.SIDE_DIVISORS ? JSON.stringify(hall.SIDE_DIVISORS) : "未export");
check("遊びの報酬上限は参加費×2.6倍で不変", PLAY_MAX_MULT === 2.6);

// --- 画面への結線（補助確認。主判定は上の実データと遷移） ---
const app = readFileSync("client/src/App.tsx", "utf8");
const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const hallSrc = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
check("案内広場と旅の手引きが個別解説を表示する",
  app.includes("PLAY_GUIDES") && app.includes("GAMBLE_GUIDES"));
check("遊び広場の詳細が個別解説を表示する",
  playUi.includes("playGuideOf"));
check("ギャンブルホールが台ごとの解説を表示する",
  hallSrc.includes("gambleGuideOf"));

console.log(`\n${fail === 0 ? "ALL PASS" : "FAIL"} ${pass} pass / ${fail} fail`);
if (fail) { console.log("failed:", bad.join(" | ")); process.exit(1); }
