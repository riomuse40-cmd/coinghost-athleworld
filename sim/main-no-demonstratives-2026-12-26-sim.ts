// ゲーム内文の指示語を全画面でなくす (2026-12-26,
// SPEC-2026-12-24.2, packet main-no-demonstratives-2026-12-26)。
// ユーザー再指示「そして指示語を使うな」への是正。
// 出荷ソース (client/src + server/src) から表示文字列
// (引用符・テンプレート・JSX本文) を全抽出し、指示語
// (これ・それ・あれ・この・その・あの・ここ・そこ・
// あそこ・こちら・そちら・あちら・こんな・そんな・
// あんな・こいつ・そいつ・あいつ・こっち・そっち・
// あっち・こういう・そういう・ああいう等) を含む文が
// 0件であることを、表示される文の集合に対して直接
// assertする。コメントは表示文ではないので除く。
// 除外 (対象を指していない語、理由つき):
//   - 「こうもり」: 動物の名前。指示語の「こう」ではない。
//   - 「ほかの」等は指示語ではないため対象外。
// 是正前実測は evidence に記録 (画面別件数つき FAIL)。
//
//   bun sim/main-no-demonstratives-2026-12-26-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { check, finish } from "./main-slice-harness.ts";

const PATTERNS = [
  "これら", "それら", "あれら", "これ", "それ", "あれ",
  "この", "その", "あの", "ここ", "そこ", "あそこ",
  "こちら", "そちら", "あちら", "こんな", "そんな", "あんな",
  "こいつ", "そいつ", "あいつ", "こっち", "そっち", "あっち",
  "こういう", "そういう", "ああいう", "こうした", "そうした",
  "ああした", "それぞれ",
];
// 除外語: 含む文から先に取り除いてから判定する。
const EXCLUSIONS: { word: string; reason: string }[] = [
  { word: "こうもり", reason: "動物の名前で指示語ではない" },
  { word: "子こうもり", reason: "動物の名前で指示語ではない" },
];

// 画面分類 (ファイル単位)
const SCREEN: Record<string, string> = {
  "App.tsx": "案内広場・店・技説明・地図・設定・決闘案内",
  "game.ts": "工房・技・エモート・塔内案内",
  "play-ui.tsx": "遊び広場",
  "pve-ui.tsx": "遊び広場（討伐）",
  "extra-games-ui.tsx": "遊び広場（追加遊び）",
  "versus-games-ui.tsx": "勝負アリーナ",
  "play.ts": "遊び広場の品名・説明",
  "savecode.ts": "引き継ぎコード",
  "gamble-ui.tsx": "ギャンブル",
  "gamble-hall-ui.tsx": "ギャンブルホール",
  "race-ui.tsx": "星屑グランプリ",
  "cards-ui.tsx": "遊び広場（札）",
  "more-games-ui.tsx": "遊び広場（追加）",
  "new-games-ui.tsx": "遊び広場（新作）",
  "actions.ts": "サーバー表示文",
};

// コメントを除き、引用符・テンプレート文字列と
// JSX本文行を集める簡易スキャナ。
function displayStrings(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i] ?? "";
    const d = src[i + 1] ?? "";
    if (c === "/" && d === "/") {
      while (i < n && src[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
    } else if (c === '"' || c === "'" || c === "`") {
      const q = c;
      i++;
      let s = "";
      while (i < n && src[i] !== q) {
        if (src[i] === "\\") { s += src[i + 1] ?? ""; i += 2; }
        else if (q === "`" && src[i] === "$" && src[i + 1] === "{") {
          // 補間は表示時に具体名が入る。括弧の対応を飛ばす
          let depth = 1;
          i += 2;
          while (i < n && depth > 0) {
            if (src[i] === "{") depth++;
            else if (src[i] === "}") depth--;
            i++;
          }
          s += "◯";
        } else { s += src[i]; i++; }
      }
      i++;
      if (/[ぁ-んァ-ヶ一-龠]/.test(s)) out.push(s);
    } else {
      i++;
    }
  }
  // JSX本文: コード記号を含まない日本語だけの行
  const pureLines: string[] = [];
  for (const line of src.split("\n")) {
    const t = line.trim();
    if (!/[ぁ-んァ-ヶ一-龠]/.test(t)) continue;
    if (/[=({};<>[\]*/+|&?:]/.test(t)) continue;
    if (t.startsWith("//") || t.startsWith("*")) continue;
    pureLines.push(t);
    out.push(t);
  }
  // 式入りのJSX本文 (全{数}種の武器から…等) は
  // >本文< と }本文< の断片で拾う。コメントは先に除く。
  const noComments = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");
  const seen = new Map<string, number>();
  for (const t of pureLines) seen.set(t, (seen.get(t) ?? 0) + 1);
  for (const m of noComments.matchAll(/[>}]([^{<>]+)</g)) {
    const t = (m[1] ?? "").trim();
    if (t.includes("\n")) continue; // 複数行断片は本文行側で拾う
    if (!/[ぁ-んァ-ヶ一-龠]/.test(t)) continue;
    if (/[=;[\]|&]/.test(t)) continue;
    const dup = seen.get(t) ?? 0;
    if (dup > 0) { seen.set(t, dup - 1); continue; }
    out.push(t);
  }
  return out;
}

const files: string[] = [];
for (const dir of ["client/src", "server/src"]) {
  for (const f of readdirSync(dir)) {
    if (/\.(ts|tsx)$/.test(f)) files.push(`${dir}/${f}`);
  }
}

type Hit = { file: string; screen: string; word: string; text: string };
const hits: Hit[] = [];
let totalStrings = 0;
const allText: string[] = [];
for (const file of files.sort()) {
  const base = file.split("/").pop() ?? file;
  const strs = displayStrings(readFileSync(file, "utf8"));
  totalStrings += strs.length;
  for (const raw of strs) {
    allText.push(raw);
    let s = raw;
    for (const ex of EXCLUSIONS) s = s.split(ex.word).join("");
    for (const p of PATTERNS) {
      if (s.includes(p)) {
        hits.push({
          file, screen: SCREEN[base] ?? base, word: p,
          text: raw.slice(0, 90),
        });
        break;
      }
    }
  }
}

// 同じ文の重複抽出は1件に数える (出現箇所数は別途 grep で確認)
const deduped: Hit[] = [];
const seenHit = new Set<string>();
for (const h of hits) {
  const k = `${h.file}\n${h.text}`;
  if (seenHit.has(k)) continue;
  seenHit.add(k);
  deduped.push(h);
}
hits.length = 0;
hits.push(...deduped);
const byScreen = new Map<string, number>();
for (const h of hits) byScreen.set(h.screen, (byScreen.get(h.screen) ?? 0) + 1);
console.log(`表示文字列 ${totalStrings}件 / 指示語を含む文 ${hits.length}件`);
for (const [screen, count] of byScreen) console.log(`  ${screen}: ${count}件`);
for (const h of hits) console.log(`  HIT [${h.word}] ${h.file} 「${h.text}」`);
for (const ex of EXCLUSIONS) console.log(`  除外 「${ex.word}」: ${ex.reason}`);

check("表示される文の集合に指示語が0件", hits.length === 0,
  `${hits.length}件`);

// 代表画面の文が具体名で読めること
const joined = allText.join("\n");
const concrete: [string, string][] = [
  ["地図の現在地表示", "現在地"],
  ["装備カードの装備ボタン", "装備する"],
  ["店のまとめ買いボタン", "開いている棚をまとめ買い"],
  ["エモート名（回転）", "立ち止まって回る"],
  ["引き継ぎコード期限切れ文", "入力された引き継ぎコードは発行から90日"],
  ["決闘の抽選武器説明", "抽選された武器だけで戦う"],
  ["遊びの切り上げボタン", "いま切り上げる"],
];
for (const [label, needle] of concrete) {
  check(`具体名表示: ${label}`, joined.includes(needle), needle);
}
check("チー牛要素なし", !/チー牛|チーズ牛丼/.test(joined), "0件");
finish();
