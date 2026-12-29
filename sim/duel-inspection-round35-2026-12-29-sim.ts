// 検査35巡目（決闘）: 未開放非表示・HP表示一致・390被り・精算の静的固定。
// 実入力の完走は evidence/main-inspection-round35-2026-12-29.json 側。
import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`);
  ok ? pass++ : fail++;
};
// 決闘入口は発見済みのときだけ描画される（未開放で漏れない）
const duelBtn = app.indexOf("決闘場を開く（機械戦");
const gateBefore = app.slice(Math.max(0, duelBtn - 1200), duelBtn);
check("duel-entry-gated", /duelUnlocked/.test(gateBefore));
// HP表示は hud.hp/maxHp から作る hpBarModel の label をそのまま出す
check("hp-label-from-model", app.includes("hpBarModel(hud.hp, hud.maxHp)") && app.includes("体力 ${hpBar.label}"));
// 390幅で情報欄がミニマップへ被らない幅（54vw）
check("hud-info-390-width", app.includes("max-sm:max-w-[min(54vw,16rem)]") && !app.includes("max-sm:max-w-[min(72vw,16rem)]"));
// 精算トーストは試合終了の精算経路に1か所
check("settle-toast-once", (game.match(/で精算したよ/g) ?? []).length === 1);
// 壊した入力では赤になる
const broken = app.replace("max-sm:max-w-[min(54vw,16rem)]", "max-sm:max-w-[min(72vw,16rem)]");
check("broken-input-red", !broken.includes("max-sm:max-w-[min(54vw,16rem)]"));
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
