// 作り直し第六スライス検査 (2026-12-31, packet
// main-remake-sixth-slice-2026-12-31, SPEC-2026-12-24.3)。
// ユーザー写真判定「早速無駄な地形の壁がある」(1階工房東側)、
// 「安定のダッシュが使えなくなった（Shift）」、「スロットも
// ボタンが意味ない」「オートも自動で回らない」を閉じる。
// 変更: 1階720棚を挟んで浮いていた柱2本を削除。柱が塞いで
// いたのは4階で覚える滑空の張り上がりだけで、初回遭遇時の
// 二段ジャンプ門は720の高さ自体が守る (後半技で戻るのは
// 漏れではない、LEFT_ATHLETICの注記どおり)。
// Shiftは実キーハンドラ (onKeyDown/onKeyUp) を直接叩いて
// 速度を実測する。ボタンにフォーカスが残った状態でも効く
// こと (2026-12-31の不発原因) も同じ経路で確かめる。
// スロット停止・オートの実押下はprobeで確認しevidenceへ。
// ここでは精算の一致 (表示配当=gridMultiplier) を固定する。
//
//   bun sim/main-remake-sixth-slice-2026-12-31-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";
import { gridMultiplier } from "../client/src/slot-logic.ts";

// ---- 無駄地形走査: 埋没・重複・ゼロ寸法 + 浮いた柱の削除 ----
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
  // 1階工房の上に浮いていた柱2本 (旧 x1816/1984 y-200) がない
  const pillars = solids.filter((s: any) =>
    (s.x === 1816 || s.x === 1984) && s.y === -200);
  check("無駄地形: 1階720棚の浮いた柱2本が削除済み",
    pillars.length === 0, `残り=${pillars.length}`);
  // 壊した入力: 埋没判定そのものが赤を出せる
  const fake = [{ x: 0, y: 0, w: 100, h: 100 },
    { x: 10, y: 10, w: 20, h: 20 }];
  check("壊した入力: 埋没した地形の見本は赤になる",
    fake.some((a, i) => fake.some((b, j) =>
      i !== j && a.x >= b.x && a.y >= b.y &&
      a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h &&
      (a.w < b.w || a.h < b.h))));
}

// ---- 二段ジャンプ門の両方向 (柱削除後も720は守られる) ----
function tryTerrace(techs: string[]) {
  const g: any = makeGame(techs);
  // 上段ブロックの上 (h428) から720棚 (x1867..1977) を狙う
  g.px = 1905; g.py = 700 - 428 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.facing = 1;
  let landed = false, maxH = 428, phase = 0;
  for (let i = 0; i < 60 * 6; i++) {
    const h = 700 - (g.py + 44);
    maxH = Math.max(maxH, h);
    if (g.grounded && Math.abs(h - 720) < 6 &&
        g.px + 17 > 1867 && g.px + 17 < 1977) {
      landed = true; break;
    }
    // 跳び上がりを押し続け、頂点で離して押し直す人の手
    let jump = false;
    if (phase === 0) {
      jump = true;
      if (!g.grounded && g.vy > -40) phase = 1;
    } else if (phase === 1) { jump = false; phase = 2; }
    else jump = true;
    step(g, { jump });
    if (g.grounded && h < 100) break;
  }
  return { landed, maxH: Math.round(maxH) };
}
{
  const withDouble = tryTerrace(["double"]);
  const without = tryTerrace([]);
  console.log("720棚 二段あり", JSON.stringify(withDouble),
    "二段なし", JSON.stringify(without));
  check("1階登り: 二段ジャンプで720棚へ立てる",
    withDouble.landed, JSON.stringify(withDouble));
  check("1階登り: 二段なしでは720棚へ届かない",
    !without.landed && without.maxH < 720,
    JSON.stringify(without));
}

// ---- Shiftダッシュ: 実キーハンドラで速度実測 ----
function keyEvent(key: string, tagName = "BODY") {
  return { key, target: { tagName, getAttribute: () => null },
    preventDefault() {}, repeat: false, timeStamp: 0 };
}
function dashRun(tagName: string) {
  const g: any = makeGame(["double", "triple", "dash"]);
  g.px = 500; g.py = 700 - 44; g.vx = 0; g.vy = 0;
  g.grounded = true; g.facing = 1;
  // 1階の地面、東向き。右キーを実ハンドラで押す
  g.onKeyDown(keyEvent("ArrowRight", tagName));
  let runVx = 0;
  for (let i = 0; i < 60; i++) { g.update(1 / 60); runVx = g.vx; }
  const x0 = g.px;
  g.onKeyDown(keyEvent("Shift", tagName));
  let dashVx = 0;
  for (let i = 0; i < 30; i++) {
    g.update(1 / 60);
    dashVx = Math.max(dashVx, g.vx);
  }
  const dist = g.px - x0;
  g.onKeyUp(keyEvent("Shift", tagName));
  g.onKeyUp(keyEvent("ArrowRight", tagName));
  return { runVx: Math.round(runVx), dashVx: Math.round(dashVx),
    dist: Math.round(dist), deaths: g.deaths ?? 0 };
}
{
  const body = dashRun("BODY");
  console.log("Shiftダッシュ (通常)", JSON.stringify(body));
  check("Shiftダッシュが実キーで効き速度が上がる",
    body.dashVx > body.runVx + 200 && body.dist > 300,
    `走り${body.runVx} -> ダッシュ${body.dashVx} 距離${body.dist}px/0.5秒`);
  // シートを閉じた直後など、ボタンにフォーカスが残っても効く
  const btn = dashRun("BUTTON");
  console.log("Shiftダッシュ (ボタンfocus残り)", JSON.stringify(btn));
  check("ボタンにフォーカスが残ってもShiftダッシュが効く",
    btn.dashVx > btn.runVx + 200,
    `走り${btn.runVx} -> ダッシュ${btn.dashVx}`);
  check("開始直後に死なない", body.deaths === 0 && btn.deaths === 0,
    `deaths=${body.deaths}/${btn.deaths}`);
}

// ---- スロット精算: 表示配当と精算倍率の一致 ----
{
  // 777 (記号0) 横1列 = 777倍、斜め3連 = 2倍、はずれ = 0
  const g777 = [0, 0, 0, 1, 2, 3, 4, 5, 6];
  const gDiag = [1, 2, 3, 4, 1, 5, 6, 3, 1];
  const gMiss = [1, 2, 3, 4, 5, 6, 2, 3, 4];
  check("スロット精算: 777は777倍",
    gridMultiplier(g777).mul === 777,
    `mul=${gridMultiplier(g777).mul}`);
  check("スロット精算: 斜め3連は2倍",
    gridMultiplier(gDiag).mul === 2,
    `mul=${gridMultiplier(gDiag).mul}`);
  check("スロット精算: はずれは0倍",
    gridMultiplier(gMiss).mul === 0,
    `mul=${gridMultiplier(gMiss).mul}`);
  const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
  check("スロット停止ボタン3つとオートが実在する",
    hall.includes('aria-label="リール停止ボタン"') &&
    hall.includes("左\", \"中\", \"右") &&
    hall.includes("オートで自動回転を始める") &&
    hall.includes("looping={spinning && !auto}"));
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
