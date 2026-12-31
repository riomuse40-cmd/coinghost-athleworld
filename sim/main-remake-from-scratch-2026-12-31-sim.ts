// 一から作り直しの第一スライス検査 (2026-12-31, packet
// main-remake-from-scratch-2026-12-31, SPEC-2026-12-24.3)。
// ユーザー指示「一からゲームを作り直して／ミスや指示語
// 無駄な地形をすべて削ぎ落として／神ゲー(Steamで販売
// できるレベル)を作って」「アスレや探索などをすべて
// 作り直してね」「帰還は3日間(期限2027-01-03まで)」。
// 作り直し前のコピーは
// ~/workspace/backups/coinghost-pre-remake-2026-12-31/。
// ステージ案は3AI同時依頼 (Groq=登り・Cohere=周回・
// Cloudflare=探索、Z.aiは無応答)。案のうち仕様違反
// (テレポート復帰・中間チェックポイント・風・斜面前提・
// 物理数値の誤り) は採らず、判断の瞬間と緩急の原則だけ
// 採用した。
// このスライスで削ぎ落としたもの:
//  (1) 岩の中に完全に埋まった洞窟地形76件と、上の階の
//      地面へ突き出た部屋天井3件 (当たり判定の和集合は
//      不変)。走査で埋没・重複・ゼロ寸法0件を固定
//  (2) ゲーム内文の指示語6件を具体名へ (そのまま/どちら/
//      この端末)。走査で0件を固定 (〜そう・向こう・
//      こうもり等の誤検出は除外表で明示)
// アスレの単調計測は main-athletic-next-worst sim、
// キー対応は main-keybindings-all sim で固定済み。
// 経済定数・価格・配当・セーブ形式は不変 (周回基礎27枚・
// 影狐55%不変、coreRegressionで固定)。
//
//   bun sim/main-remake-from-scratch-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { check, finish, makeGame, coreRegression }
  from "./main-slice-harness.ts";

// ---- 無駄地形走査: 埋没・重複・ゼロ寸法 ----
{
  const g: any = makeGame(["double", "triple", "dash",
    "glide", "rope"]);
  const solids = g.scene.solids as any[];
  const key = (s: any) => `${s.x},${s.y},${s.w},${s.h},${s.kind}`;
  const seen = new Map<string, number>();
  let zero = 0;
  for (const s of solids) {
    seen.set(key(s), (seen.get(key(s)) ?? 0) + 1);
    if (s.w <= 0 || s.h <= 0) zero++;
  }
  let dup = 0;
  for (const n of seen.values()) if (n > 1) dup += n - 1;
  let buried = 0;
  const buriedEx: string[] = [];
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i];
    for (let j = 0; j < solids.length; j++) {
      if (i === j) continue;
      const b = solids[j];
      if (a.x >= b.x && a.y >= b.y &&
          a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
          (a.w < b.w || a.h < b.h)) {
        buried++;
        if (buriedEx.length < 5) buriedEx.push(key(a));
        break;
      }
    }
  }
  check("無駄地形: 埋没した地形が0件 (旧76件)",
    buried === 0, `solids=${solids.length} buried=${buried} ` +
    buriedEx.join(" "));
  check("無駄地形: 重複した地形が0件", dup === 0, `dup=${dup}`);
  check("無駄地形: ゼロ寸法の地形が0件", zero === 0,
    `zero=${zero}`);
  // 壊した入力: 埋没判定そのものが赤を出せる
  const fake = [{ x: 0, y: 0, w: 100, h: 100 },
    { x: 10, y: 10, w: 20, h: 20 }];
  const fakeBuried = fake.some((a, i) => fake.some((b, j) =>
    i !== j && a.x >= b.x && a.y >= b.y &&
    a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
    (a.w < b.w || a.h < b.h)));
  check("壊した入力: 埋没した地形の見本は赤になる", fakeBuried);
}

// ---- 指示語走査: ゲーム内文に指示語0件 ----
{
  const words = ["これ", "それ", "あれ", "ここ", "そこ",
    "あそこ", "この", "その", "あの", "こんな", "そんな",
    "あんな", "こちら", "そちら", "あちら", "どちら",
    "こっち", "そっち", "あっち"];
  // 誤検出の除外: 〜そう(意向)・向こう・こうもり・
  // 触れそう等の語の一部。指示語そのものではない
  const exclude = ["向こう", "こうもり", "触れそう"];
  const hits: string[] = [];
  const dir = new URL("../client/src/", import.meta.url);
  for (const name of readdirSync(dir)) {
    if (!/\.tsx?$/.test(name)) continue;
    const text = readFileSync(new URL(name, dir), "utf8");
    text.split("\n").forEach((line, idx) => {
      const code = line.split("//")[0] as string;
      for (const m of code.matchAll(
        /"([^"\\]{2,})"|`([^`\\]{2,})`|>([^<>{}]{2,})</g)) {
        let t = m[1] ?? m[2] ?? m[3] ?? "";
        if (!/[ぁ-んァ-ヶ一-龠]/.test(t)) continue;
        for (const ex of exclude) t = t.split(ex).join("");
        t = t.replace(/[ぁ-ん]そう/g, "");
        for (const w of words)
          if (t.includes(w)) {
            hits.push(`${name}:${idx + 1} ${w} ${t.trim().slice(0, 60)}`);
            break;
          }
      }
    });
  }
  check("ゲーム内文に指示語が0件", hits.length === 0,
    hits.slice(0, 8).join(" / ") || "指示語0件");
  check("壊した入力: 指示語の見本は赤になる",
    words.some((w) => "それを取って".includes(w)));
}
coreRegression();
finish();
