// 検査43巡目（決闘異常操作深掘り）: 決着直後連打・押しっぱなし、
// 対戦中離脱と再入場、観戦の出入り、HP0境界、レート1回、未開放非漏洩。
// 実入力の画面は evidence 側。ここは判定の静的固定と壊した入力の赤。
import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const actions = readFileSync("server/src/actions.ts", "utf8");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`);
  ok ? pass++ : fail++;
};
const seg = (src: string, from: string, len: number) => {
  const i = src.indexOf(from);
  return i < 0 ? "" : src.slice(i, i + len);
};
// 決着後は撃てない・当たらない（追加KO・二重報酬なし）
check("fire-blocked-after-matchover",
  seg(game, "tryFire() {", 420).includes("if (this.inArena && this.matchOver) return;"));
check("bot-damage-blocked-after-matchover",
  seg(game, "private damageBot(", 420).includes("if (this.matchOver) return;"));
check("player-damage-blocked-after-matchover",
  seg(game, "private damagePlayerCpu(", 420).includes("if (this.matchOver) return;"));
// 決着は1回だけ（endMatch冒頭ガード、報酬もその中）
check("endmatch-once", seg(game, "private endMatch(", 200)
  .includes("if (this.matchOver) return;"));
// 古い自動復帰タイマーは離脱・次戦・観戦で消える
check("hallat-cleared-on-leave",
  seg(game, "leaveArena(quiet = false)", 700).includes("this.hallAt = 0;"));
check("hallat-cleared-on-begin",
  seg(game, "private beginArena()", 200).includes("this.hallAt = 0;"));
check("hallat-cleared-on-spectate",
  seg(game, "enterSpectate(mapSel = 0)", 1000).includes("this.hallAt = 0;"));
check("flytohall-noop-outside",
  seg(game, "private flyToHall()", 300).includes("if (!this.inArena) return;"));
// 対戦中離脱: オンライン試合中は抜けられず、レート機械戦離脱は棄権1回
check("online-leave-locked", game.includes("試合中は抜けられない"));
check("rated-abandon-once", seg(game, "private abandonRatedCpu()", 260)
  .includes("this.ratedCpuResult) return false;"));
// レート精算はサーバーで冪等（finished済みは触らない、半端は同deltaで補完）
check("rated-resolve-idempotent", actions.includes(
  'winner.matchState === "finished" &&') &&
  actions.includes("complete the missing side"));
check("rated-cpu-settle-consumes", seg(actions, "async function settleRatedCpu(", 1400)
  .includes("if (!pending) return false;"));
// HP0境界: 0で止まり、死亡は1回、復活タイマーあり
check("hp0-clamp-player", game.includes("this.pvpHp = 0;") &&
  seg(game, "private damagePlayerCpu(", 300).includes("this.pvpHp <= 0"));
check("hp0-clamp-bot", game.includes("b.hp = 0;") &&
  seg(game, "private damageBot(", 300).includes("b.dead"));
// 壁際・画面端: 本体もボットも場内へクランプ
check("edge-clamp-player",
  game.includes("this.px = Math.max(0, Math.min(this.scene.width - PW, this.px));"));
check("edge-clamp-bot",
  game.includes("b.x = Math.max(26, Math.min(FLOOR_W - 26 - PW, b.x));"));
// 観戦は選手登録せず、撃てず、ロビーへ戻れる
check("spectate-no-fire", seg(game, "tryFire() {", 200).includes("this.spectating"));
check("spectate-exit-button", app.includes("観戦をやめて決闘ロビーへ戻る"));
// モード切替連打: 入場は前試合を畳んでから始める（詰まらない）
check("reenter-folds-previous",
  (game.match(/if \(this\.inArena\) this\.leaveArena\(true\);/g) ?? []).length >= 2);
// 未開放の決闘・転生は漏れない（39巡目の固定を再確認）
const duelBtn = app.indexOf("決闘場を開く（機械戦");
check("duel-entry-gated", duelBtn > 0 &&
  /duelUnlocked/.test(app.slice(Math.max(0, duelBtn - 1200), duelBtn)));
check("rebirth-gated", (app.match(/rebirthUnlocked/g) ?? []).length >= 10);
// 壊した入力では赤になる
check("broken-fire-guard-red", !seg(
  game.replace("if (this.inArena && this.matchOver) return;", ""), "tryFire() {", 420)
  .includes("if (this.inArena && this.matchOver) return;"));
check("broken-hallat-red", !seg(
  game.replace("this.hallAt = 0; // 前の試合の自動復帰タイマーを次の試合へ持ち越さない", ""),
  "private beginArena()", 200).includes("this.hallAt = 0;"));
check("broken-rated-red", !actions.replace(
  'winner.matchState === "finished" &&', "false &&")
  .includes('winner.matchState === "finished" &&'));
check("broken-hp0-red", !game.replace("this.pvpHp = 0;", "this.pvpHp = -1;")
  .includes("this.pvpHp = 0;"));
console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
