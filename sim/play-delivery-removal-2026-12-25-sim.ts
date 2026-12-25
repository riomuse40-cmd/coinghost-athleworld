// 月夜の配達便 removal (2026-12-25, SPEC-2026-12-24.2,
// user: 「月の配達便は消せ」). Pre-fix FAIL measured on the
// delivered JS index-ty5vm1sd.js: 「配達便」 appeared 7 times
// and the HUD carried a 配達便 entrance button. This sim
// pins the absence on every shipped source surface, save
// compatibility with leftover delivery values, and that
// other modes' entrances/settlement paths are unchanged.
//
//   bun sim/play-delivery-removal-2026-12-25-sim.ts
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { defaultSave, normalizeSave } from "../client/src/game.ts";

let fails = 0;
const check = (n: string, ok: boolean, d = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`);
  if (!ok) fails++;
};

const srcDir = new URL("../client/src/", import.meta.url);
const files = readdirSync(srcDir).filter((f) => /\.(ts|tsx|css)$/.test(f));
const all = files.map((f) => ({
  f, text: readFileSync(new URL(f, srcDir), "utf8"),
}));

check("配達便の名前が全表示面のソースに無い",
  all.every(({ text }) => !text.includes("配達便")),
  all.filter(({ text }) => text.includes("配達便")).map(({ f }) => f).join(","));
check("delivery の識別子・表示文字列が残っていない",
  all.every(({ text }) => !/delivery/i.test(text)),
  all.filter(({ text }) => /delivery/i.test(text)).map(({ f }) => f).join(","));
check("delivery-ui.tsx / delivery.ts が削除されている",
  !existsSync(new URL("delivery-ui.tsx", srcDir)) &&
  !existsSync(new URL("delivery.ts", srcDir)));

const app = all.find(({ f }) => f === "App.tsx")?.text ?? "";
const game = all.find(({ f }) => f === "game.ts")?.text ?? "";
check("入口ボタン・画面遷移・測定画面名から消えている",
  !app.includes("openDelivery") && !app.includes("DeliveryScreen") &&
  !app.includes("deliveryOpen"));
check("精算メソッドが消えている",
  !game.includes("payDeliveryFeeLog10") &&
  !game.includes("grantDeliveryRewardLog10"));

// Existing save carrying leftover delivery values: loads,
// coins untouched, nothing throws.
{
  const base = defaultSave();
  const legacy = {
    ...base, coins: 123456, coinExp: 0,
    deliveryWins: 9, deliveryFee: 999, delivery: { legs: 5 },
  };
  const loaded = normalizeSave(legacy);
  check("配達便の値が残る既存セーブでも落ちずコイン不変",
    loaded.coins === 123456 && (loaded.coinExp ?? 0) === 0,
    `coins=${loaded.coins}`);
  const huge = normalizeSave({ ...base, coins: 5, coinExp: 40, deliveryBest: 1 });
  check("巨大数セーブ＋配達便の残値でもコイン不変",
    Math.abs(Math.log10(huge.coins) + (huge.coinExp ?? 0) -
      (Math.log10(5) + 40)) < 1e-9,
    `coins=${huge.coins} coinExp=${huge.coinExp}`);
}

// Other modes unchanged: entrances, settlement, play again.
check("遊び広場・勝負・賭け場の入口が残っている",
  app.includes("openPlay()") && app.includes("openPlay(true)") &&
  app.includes("openGamble") && app.includes("広場") &&
  app.includes("勝負") && app.includes("賭け場"));
check("遊び広場・ギャンブルの精算経路が残っている",
  game.includes("grantPlayRewardLog10") &&
  game.includes("gambleWinLog10") &&
  app.includes("GambleHall") && app.includes("PlayScreen"));
check("スロット777=777倍が不変",
  all.some(({ text }) => text.includes("777")) &&
  !all.some(({ text }) => /777\s*=\s*600/.test(text)));

console.log(fails === 0 ? "ALL PASS" : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
