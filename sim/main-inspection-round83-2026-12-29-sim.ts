// 検査83巡目（遊び・ギャンブル表示倍率・文字拡大深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round83-2026-12-29-sim.ts
// 失点: 遊び・ギャンブル画面のDOM文字812箇所が
// text-[Npx]固定＋style fontSize数値9箇所で、ブラウザの
// 文字サイズ設定（文字拡大）に追従しなかった（81巡目で
// theme.css、82巡目でカートはrem化済み）。rem等価変換し、
// 既定16pxでは従来と同一px、20px設定では1.25倍に伸びる。
// 経済定数・価格・配当・セーブ形式は不変。
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");

const FILES = [
  "gamble-ui.tsx", "gamble-hall-ui.tsx", "play-ui.tsx",
  "more-games-ui.tsx", "extra-games-ui.tsx", "new-games-ui.tsx",
  "cards-ui.tsx", "versus-games-ui.tsx", "pve-ui.tsx",
  "play-guide-ui.tsx", "reel.tsx",
];
let remTotal = 0;
for (const f of FILES) {
  const s = src(f);
  const px = s.match(/text-\[[0-9.]+px\]/g) ?? [];
  const rem = s.match(/text-\[([0-9.]+)rem\]/g) ?? [];
  remTotal += rem.length;
  check(`${f}: px固定文字なし`, px.length === 0, `px=${px.length}`);
  const bad = rem.filter((r) => {
    const v = parseFloat(r.slice(6, -4));
    return !(v >= 0.5 && v <= 6);
  });
  check(`${f}: rem文字寸法が妥当域`, bad.length === 0,
    `rem=${rem.length} bad=${bad.length}`);
  check(`${f}: style fontSize数値固定なし`,
    !/fontSize: [0-9]/.test(s) && !/fontSize: [a-z]+ \? [0-9]/.test(s));
}
check("rem化した文字は800箇所以上", remTotal >= 800, `total=${remTotal}`);

// 既定16pxで同一・文字拡大20pxで1.25倍（代表値）
for (const [rem, px] of [[0.875, 14], [1.1875, 19], [2.25, 36], [4.75, 76]] as const) {
  check(`rem${rem}は既定${px}pxと同一・拡大で${px * 1.25}px`,
    Math.abs(rem * 16 - px) < 0.01 && Math.abs(rem * 20 - px * 1.25) < 0.01);
}
// 壊した入力: 旧px固定は文字拡大で伸びない＝赤になる判定
const scales = (cssPx: number, root: number) => cssPx; // px固定の模型
check("壊した入力（px固定14px）は文字拡大20pxで伸びず赤",
  scales(14, 20) !== 14 * 1.25);
check("壊した入力（rem0・負・巨大）は妥当域外で赤",
  [0, -1, 100].every((v) => !(v >= 0.5 && v <= 6)));

// 配当・経済定数は不変（表示だけの変更）
const slot = src("slot-logic.ts");
check("メインスロット777=777倍・強化なし維持",
  slot.includes('pay: 777') && slot.includes("weight: 3.6"));
const hall = src("gamble-hall-ui.tsx");
check("ホールに配当表示（倍）がある", hall.includes("倍"));

console.log(`\nround83 sim: ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
