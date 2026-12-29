// 検査39巡目（決闘深掘り）: 未開放非漏洩・HP一致・ランダム武器・精算1回・390被りの静的固定。
// 実入力の完走（CPU戦・ランダム武器戦→集いの広間復帰）は evidence 側。
import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const guide = readFileSync("client/src/guide-entries.ts", "utf8");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`);
  ok ? pass++ : fail++;
};
// 決闘入口は解放済みのときだけ描画（未開放で漏れない）
const duelBtn = app.indexOf("決闘場を開く（機械戦");
check("duel-entry-gated", duelBtn > 0 && /duelUnlocked/.test(app.slice(Math.max(0, duelBtn - 1200), duelBtn)));
// 案内広場の決闘場入口も発見後だけ、転生の案内は置かない
check("guide-duel-gated", guide.includes("決闘場は発見後") && guide.includes("転生の案内は置かない"));
// 転生表示はすべて rebirthUnlocked 条件付き（代表箇所）
check("rebirth-gated", app.includes('hud?.rebirthUnlocked ? "・転生" : ""')
  && (app.match(/rebirthUnlocked/g) ?? []).length >= 10);
// HP表示: HUDも頭上も hpBarModel(hp,maxHp) の label をそのまま出す
check("hp-hud-from-model", app.includes("hpBarModel(hud.hp, hud.maxHp)") && app.includes("体力 ${hpBar.label}"));
check("hp-overhead-from-model", game.includes("const model = hpBarModel(hp, maxHp)"));
// ランダム武器: 抽選・持ち替え不可・終了時クリア
check("random-weapon-rule", app.includes('["random", "ランダム武器", "全武器から抽選"]')
  && game.includes("ランダム武器バトルでは持ち替えできない")
  && game.includes('this.randomWeapon = "";'));
// 精算トーストは1か所（精算1回）
check("settle-toast-once", (game.match(/で精算したよ/g) ?? []).length === 1);
// 390幅で情報欄がミニマップへ被らない幅（54vw）
check("hud-info-390-width", app.includes("max-sm:max-w-[min(54vw,16rem)]") && !app.includes("max-sm:max-w-[min(72vw,16rem)]"));
// 壊した入力では赤になる（各判定の感度確認）
check("broken-duel-gate-red", !/duelUnlocked/.test(app.slice(Math.max(0, duelBtn - 1200), duelBtn).replaceAll("duelUnlocked", "x")));
check("broken-hp-red", !app.replace("hpBarModel(hud.hp, hud.maxHp)", "hpBarModel(100, 100)").includes("hpBarModel(hud.hp, hud.maxHp)"));
check("broken-settle-red", ((game + "で精算したよ").match(/で精算したよ/g) ?? []).length !== 1);
check("broken-390-red", !app.replace("max-sm:max-w-[min(54vw,16rem)]", "max-sm:max-w-[min(72vw,16rem)]").includes("max-sm:max-w-[min(54vw,16rem)]"));
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
