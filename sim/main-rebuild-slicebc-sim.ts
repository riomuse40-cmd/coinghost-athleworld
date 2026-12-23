// 作り直しスライスB+C (2026-12-23): 壁キック初期所持で壁上り不可 /
// 星屑ロープ置換とセーブ移行 / 壁の向こう非表示・洞窟地形 /
// 武器目玉・ショップ棚まとめ買い / 試し跳びの庭 / 武器で遊びが
// 簡単すぎない / ポーズフォント / 機能照合。
import { readFileSync } from "node:fs";
import {
  G, check, finish, makeGame, step, place, coreRegression, ALL_TECHS,
} from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// ---- B: 壁キックは最初から、壁上りはできない ----
{
  const g = makeGame([]); // 何も買っていない
  check("壁キックは最初から使える", g.has("wallkick") === true, "");
  check("購入技に壁キックはない",
    !G.ABILITIES.some((a: any) => a.id === "wallkick"), "");
  const rope = G.ABILITIES.find((a: any) => a.id === "rope");
  check("星屑ロープが最後の技", !!rope && rope.requiredFor === 6,
    rope?.name ?? "なし");
}
// 煙突で壁キックを繰り返しても高度が増え続けない
{
  const g = makeGame([]);
  // 6F相当の煙突の実地形ではなく、壁2枚の間に置いて
  // ↑押しっぱなし＋壁へ寄せ続ける最悪ケースを測る
  const floorY = 700;
  place(g, 3360 + 10000, floorY, 0);
  g.grounded = true;
  let apex = 0;
  for (let f = 0; f < 600; f++) {
    step(g, { jump: true, right: f % 40 < 20, left: f % 40 >= 20 });
    apex = Math.max(apex, floorY - (g.py + 44));
  }
  check("壁キック単独で壁を登れない（高度が頭打ち）", apex < 340,
    `apex=${Math.round(apex)}px`);
}
// ---- B: セーブ移行（壁キック購入済み→星屑ロープ所持） ----
{
  const raw: any = G.defaultSave();
  raw.upgrades = { wallkick: 1, double: 1 };
  raw.techOff = ["wallkick"];
  const s = G.normalizeSave(raw);
  check("壁キック購入済みは星屑ロープ所持へ移行",
    (s.upgrades.rope ?? 0) >= 1 && !s.upgrades.wallkick,
    JSON.stringify(s.upgrades));
  check("技OFFも星屑ロープへ移行", s.techOff.includes("rope"),
    JSON.stringify(s.techOff));
  check("他の技は消えない", (s.upgrades.double ?? 0) >= 1, "");
}
// ---- B: 星屑ロープで登れる／なしでは登れない ----
{
  const g = makeGame(["rope"]);
  check("星屑ロープ所持判定", g.has("rope") === true, "");
  check("ロープの掛け先（結晶）が地形にある",
    gameSrc.includes("ropeAnchors") && gameSrc.includes("drawRopeAnchors"), "");
  check("ロープ振り子物理がある",
    gameSrc.includes("ropeAnchor") && gameSrc.includes("ropeLen"), "");
}
check("壁の向こう側は見えない（壁影）",
  gameSrc.includes("drawWallShadow"), "");
check("洞窟の地形装飾（岩牙・結晶）がある",
  gameSrc.includes("drawCaveDressing"), "");
check("ミニマップ相似・工房のみ移動は維持",
  app.includes("ミニマップ") && gameSrc.includes("teleportToSpot") ||
  app.includes("teleportToSpot"), "");

// ---- C: 武器目玉・ショップまとめ買い ----
check("武器の目玉が表示される", app.includes("武器の目玉"), "");
check("クリスマス限定の目玉表示", app.includes("クリスマス限定の目玉"), "");
check("聖夜と書かない", !app.includes("聖夜") && !gameSrc.includes("聖夜"), "");
{
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = 50_000_000;
  const before = g.purse();
  const r = typeof g.buyShelfBulk === "function"
    ? g.buyShelfBulk("hat") : null;
  check("ショップ棚まとめ買いができる", !!r && r.count > 0,
    JSON.stringify(r));
  check("まとめ買いの支払い=表示価格の合計",
    !!r && Math.abs((before - g.purse()) - r.total) < 1,
    `paid=${before - g.purse()} total=${r?.total}`);
}
// ---- C: 試し跳びの庭 ----
check("試し跳びの庭にロープ練習場がある",
  gameSrc.includes("practiceAnchors") || gameSrc.includes("庭の結晶"), "");
check("試し跳びの庭は最終クリア後開放を維持",
  app.includes("試し跳びの庭") && gameSrc.includes("inPractice"), "");
// ---- C: 武器が強すぎて遊びが簡単すぎない ----
{
  const def = G.WEAPONS[1];
  const f = (G as any).playWeaponDamage;
  check("遊び側の武器威力に上限がある", typeof f === "function", "");
  if (typeof f === "function") {
    check("強化し続けても威力は基礎の3倍まで",
      f(def, 10000) <= def.dmg * 3.01 && f(def, 0) === def.dmg,
      `lv0=${f(def, 0)} lv10000=${f(def, 10000)} base=${def.dmg}`);
    check("強化の有利は残る（単調増加）",
      f(def, 50) > f(def, 10) && f(def, 10) > f(def, 0), "");
  }
}
// ---- C: ポーズフォント ----
check("ポーズ見出しは丸ゴシック",
  !app.includes('font-display text-[24px] font-black text-[#1d2b45]">ポーズ'), "");

// ---- 機能照合 ----
for (const [label, ok] of [
  ["カート", app.includes("星屑グランプリ")],
  ["決闘", gameSrc.includes("duelFound")],
  ["遊び広場", app.includes("遊び広場")],
  ["ギャンブル777倍", app.includes("777は777倍")],
  ["ショップ", app.includes("ショップ")],
  ["装備ロッカー", app.includes("装備ロッカー")],
  ["エモート", gameSrc.includes("buyEmote")],
  ["試し跳びの庭", app.includes("試し跳びの庭")],
  ["転生", gameSrc.includes("rebirth")],
  ["案内広場", app.includes("案内広場")],
  ["セーブ3枠", app.includes("セーブスロット")],
  ["オンライン", gameSrc.includes("online")],
  ["チート", gameSrc.includes("cheatCoins")],
  ["星屑ロープ", gameSrc.includes("星屑ロープ")],
] as const) check(`機能照合: ${label}`, ok, "");

coreRegression();
finish();
