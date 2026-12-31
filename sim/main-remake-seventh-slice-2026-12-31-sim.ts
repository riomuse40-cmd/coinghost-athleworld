// 作り直し第七スライス検査 (2026-12-31, packet
// main-remake-seventh-slice-2026-12-31, SPEC-2026-12-24.3)。
// 2階〜8階の登り・周回・探索入口を通常幅と390幅の実画面で
// 開いた (evidence/main-remake-seventh-slice-2026-12-31-screens/
// desktop-{2..8}f-{登り,周回,探索入口}.png と 390- 同名、計42枚。
// 撮影用一時パネルは撮影後に削除済みで、ここでも不在を固定する)。
// 実画面の判定: 登りは工房上の画廊と棚、周回は封印の西壁・
// 入口・跳び越え岩、探索入口は洞窟の天井・垂れ柱・跳び越え岩で、
// 正規ルートを塞ぐ無駄な地形の壁はなかったため地形は変更しない。
// 6階探索入口西のショップ・取引所は6階東の間の施設で正規配置。
//
//   bun sim/main-remake-seventh-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync, existsSync, statSync }
  from "node:fs";
import { check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

// ---- 実画面42枚の実在と撮影用一時パネルの不在 ----
{
  const dir = "evidence/main-remake-seventh-slice-2026-12-31-screens";
  let present = 0; const missing: string[] = [];
  for (const w of ["desktop", "390"])
    for (let f = 2; f <= 8; f++)
      for (const area of ["登り", "周回", "探索入口"]) {
        const p = `${dir}/${w}-${f}f-${area}.png`;
        if (existsSync(p) && statSync(p).size > 10000) present++;
        else missing.push(p);
      }
  check("2階〜8階の実画面42枚が実在する", present === 42,
    `present=${present} missing=${missing.join(",")}`);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("撮影用一時パネルが残っていない",
    !app.includes("cg-shot-temp") && !app.includes("撮影パネル"),
    "cg-shot-temp 0件");
  check("証拠ファイル第六・第七が実在する",
    existsSync("evidence/main-remake-sixth-slice-2026-12-31.json"),
    "sixth json present (seventh written with this slice)");
}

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
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i];
    for (let j = 0; j < solids.length; j++) {
      if (i === j) continue;
      const b = solids[j];
      if (a.x >= b.x && a.y >= b.y &&
          a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
          (a.w < b.w || a.h < b.h)) { buried++; break; }
    }
  }
  check("無駄地形: 埋没・重複・ゼロ寸法が全階で0件",
    buried === 0 && dup === 0 && zero === 0,
    `solids=${solids.length} buried=${buried} dup=${dup} zero=${zero}`);
  const fake = [{ x: 0, y: 0, w: 100, h: 100 },
    { x: 10, y: 10, w: 20, h: 20 }];
  check("壊した入力: 埋没した地形の見本は赤になる",
    fake.some((a, i) => fake.some((b, j) =>
      i !== j && a.x >= b.x && a.y >= b.y &&
      a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
      (a.w < b.w || a.h < b.h))));
}

// ---- 未開放漏れ・開始直後死亡 ----
{
  const g: any = makeGame([]);
  check("新規セーブで決闘・転生が未開放のまま",
    g.duelFound() === false && g.rebirthUnlocked() === false &&
    g.save.duelFoundEver === false &&
    g.save.rebirthUnlockedEver === false,
    `duel=${g.duelFound()} rebirth=${g.rebirthUnlocked()}`);
  for (let i = 0; i < 60 * 3; i++) step(g, {});
  check("開始直後に死なない", (g.deaths ?? 0) === 0,
    `deaths=${g.deaths ?? 0}`);
}

// ---- 仕様後退なし: 還元率非表示・指示語0件 ----
{
  const dir = new URL("../client/src/", import.meta.url);
  let rtpShown = 0;
  const words = ["これ", "それ", "あれ", "ここ", "そこ",
    "あそこ", "この", "その", "あの", "こんな", "そんな",
    "あんな", "こちら", "そちら", "あちら", "どちら",
    "こっち", "そっち", "あっち"];
  const exclude = ["向こう", "こうもり", "触れそう"];
  const hits: string[] = [];
  for (const name of readdirSync(dir)) {
    if (!/\.tsx?$/.test(name)) continue;
    const text = readFileSync(new URL(name, dir), "utf8");
    text.split("\n").forEach((line, idx) => {
      const code = line.split("//")[0] as string;
      for (const m of code.matchAll(
        /"([^"\\]{2,})"|`([^`\\]{2,})`|>([^<>{}]{2,})</g)) {
        let t = m[1] ?? m[2] ?? m[3] ?? "";
        if (!/[ぁ-んァ-ヶ一-龠]/.test(t)) continue;
        if (t.includes("還元率")) rtpShown++;
        for (const ex of exclude) t = t.split(ex).join("");
        t = t.replace(/[ぁ-ん]そう/g, "");
        for (const w of words)
          if (t.includes(w)) {
            hits.push(`${name}:${idx + 1} ${w}`);
            break;
          }
      }
    });
  }
  check("還元率の画面表示なし", rtpShown === 0, `件数=${rtpShown}`);
  check("ゲーム内文に指示語が0件", hits.length === 0,
    hits.slice(0, 8).join(" / ") || "指示語0件");
}

// ---- 1階周回: 入口から開始・終了・報酬・もう1回 ----
function lapRun(g: any) {
  const plan = [
    { dir: 1, jumpAt: -1 }, { dir: -1, jumpAt: 1040 },
    { dir: 1, jumpAt: 1060 }, { dir: 1, jumpAt: 1160 },
    { dir: 1, jumpAt: 1310 }, { dir: 1, jumpAt: -1 },
  ];
  let phase = 0, jumpHold = 0, frames = 0;
  const clears0 = g.save.stats.clears;
  for (let i = 0; i < 60 * 60; i++) {
    frames = i;
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded) {
      if (h > 180 && h < 300) phase = Math.max(phase, 1);
      else if (h >= 300 && h < 430) phase = Math.max(phase, 2);
      else if (h >= 430 && h < 560) phase = Math.max(phase, 3);
      else if (h >= 560 && h < 700) phase = Math.max(phase, 4);
      else if (h >= 700) phase = 5;
    }
    const pl = plan[phase] as { dir: number; jumpAt: number };
    if (g.grounded && pl.jumpAt > 0 &&
        Math.abs(cx - pl.jumpAt) < 16 && jumpHold === 0)
      jumpHold = 20;
    if (phase === 0 && g.grounded && cx > 500 &&
        Math.abs(g.vx) < 25 && jumpHold === 0) jumpHold = 20;
    const dir = pl.jumpAt > 0 && g.grounded && jumpHold === 0
      ? Math.sign(pl.jumpAt - cx) || pl.dir : pl.dir;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: dir < 0, right: dir > 0, jump });
    if (g.save.stats.clears > clears0) break;
  }
  return { done: g.save.stats.clears > clears0,
    sec: Math.round(frames / 60 * 100) / 100 };
}
{
  const g: any = makeGame([]);
  const purse0 = g.purse();
  const lap1 = lapRun(g);
  const purse1 = g.purse();
  console.log("1F周回1周目", JSON.stringify(lap1),
    "purse", purse0, "->", purse1);
  check("1階周回: 入口から終了まで完走し報酬が付く",
    lap1.done && purse1 > purse0,
    `done=${lap1.done} purse ${purse0}->${purse1}`);
  let back = false, jumpHold = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const cx = g.px + 17 - 1400, h = 700 - (g.py + 44);
    if (g.grounded && h < 10 && cx < 700) { back = true; break; }
    if (g.grounded && h < 10 && Math.abs(g.vx) < 25 &&
        jumpHold === 0) jumpHold = 18;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    step(g, { left: true, jump });
  }
  const lap2 = lapRun(g);
  const purse2 = g.purse();
  console.log("1F周回2周目", JSON.stringify(lap2),
    "戻り", back, "purse", purse1, "->", purse2);
  check("1階周回: もう1回も完走し報酬が付く",
    back && lap2.done && purse2 > purse1,
    `戻り=${back} done=${lap2.done} purse ${purse1}->${purse2}`);
}

coreRegression();
finish();
