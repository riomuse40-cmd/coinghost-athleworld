// 全画面の英字略号残り一掃 (SPEC-2026-12-24.1):
// 表示文字列（文字列リテラル＋JSX本文）に英字略号が残っていないか走査する。
// 例外（仕様確定名・固有名詞・キー名）: きれいMAX / ON・OFF（ユーザー指定表記）/
// Google / Shift・Space・Tab・単字キー / トランプの絵札。
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame } from "./main-slice-harness.ts";

const PATTERNS: [string, RegExp][] = [
  ["Lv", /Lv/], ["vs", /\bvs\b/], ["FPS", /FPS/], ["HP", /\bHP\b/],
  ["KO", /\bKO\b/], ["TA", /\bTA\b/], ["GO!", /GO!/], ["OK", /\bOK\b/],
  ["CPU", /\bCPU\b/], ["GP", /\bGP\b/], ["PC", /PC/],
  ["km/h", /km\/h/], ["px²", /px²/], ["m単位", /\}m(?=[`・）< /])/],
];
const hits: string[] = [];
for (const f of readdirSync("client/src")) {
  if (!/\.tsx?$/.test(f)) continue;
  const raw = readFileSync(`client/src/${f}`, "utf8");
  const src = raw.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const strings: string[] = [];
  for (const m of src.matchAll(/"([^"\n]*)"|`([^`]*)`/g))
    strings.push((m[1] ?? m[2] ?? "").replace(/\$\{[^}]*\}/g, "${}"));
  // JSX本文（タグの間）も表示文字列
  for (const m of src.matchAll(/>([^<>{}]+)</g)) strings.push(m[1] ?? "");
  for (const s of strings) {
    // コード断片（入れ子テンプレートの誤抽出）は表示文字列ではない
    if (/[;={}]|=>/.test(s.replace(/\$\{\}/g, ""))) continue;
    for (const [name, re] of PATTERNS)
      if (re.test(s)) hits.push(`${f}: ${name} in 「${s.trim().slice(0, 60)}」`);
  }
}
check("表示文字列に英字略号の残り0件", hits.length === 0,
  hits.slice(0, 12).join(" / ") + (hits.length ? ` …計${hits.length}件` : ""));

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
check("祭壇・刻印は段階表記",
  app.includes("祭壇 段階") && game.includes("の刻印 段階"), "");
check("既存の是正表記が生きている（コマ/秒・ミリ秒・タイムアタック・倒し切り）",
  readFileSync("client/src/race.ts", "utf8").includes("コマ/秒") &&
  readFileSync("client/src/gamble-hall-ui.tsx", "utf8").includes("ミリ秒") &&
  readFileSync("client/src/race-ui.tsx", "utf8").includes("タイムアタック") &&
  readFileSync("client/src/versus-games-ui.tsx", "utf8").includes("倒し切り"), "");
// 経済数値不変: 祭壇 3,000万×7/段階・周回基礎27・影狐55%
check("祭壇の値段 3,000万×7/段階（表示=支払いの元）",
  G.altarCost(0) === 30_000_000 && G.altarCost(1) === 210_000_000 &&
  G.altarCost(2) === 1_470_000_000, `altarCost0=${G.altarCost(0)}`);
// 新規状態: 未開放の決闘・転生・試し跳びの庭が出ない（入口の門番が生きている）
const g = makeGame();
const hud = g.hudState ? g.hudState() : null;
check("新規状態で転生・決闘が未開放",
  !g.save.rebirthUnlocked && !(hud?.rebirthUnlocked) &&
  !(hud?.duelUnlocked), `rebirth=${hud?.rebirthUnlocked} duel=${hud?.duelUnlocked}`);
check("転生・祭壇表示は開放後にだけ出る門番",
  app.includes("hud?.rebirthUnlocked && e.altarLv > 0"), "");
finish();
