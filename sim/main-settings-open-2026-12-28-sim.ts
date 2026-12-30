// 設定を開けない判定 (2026-12-28) の固定。
// 原因: タイトルの設定入口が引き継ぎコードと
// セーブスロットの下にあり、タイトル1画面目に
// 設定ボタンがなかった。設定パネル自体は
// 通常幅・390幅とも開くことを実画面で確認済み。
// ここでは入口の位置とパネルの重なり順・
// スクロール受付を出荷ソースで直接assertする。
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name); }
};
const check = (src: string) => {
  const titleBtn = src.indexOf('aria-label="タイトルから設定を開く"');
  // 2026-12-30 陳腐化切り分け: タイトルの引き継ぎ欄は
  // 設定ガードで包まれ {transferPanel(true)} の字面は
  // 消えたが、入口が引き継ぎ欄より上という条件自体は
  // 不変。呼び出しそのものの位置で直接見る (定義は
  // transferPanel = (dark) なので一致しない)
  const transfer = src.indexOf("transferPanel(true)");
  const hudBtn = src.indexOf('aria-label="設定"');
  return {
    titleFirstScreen: titleBtn >= 0 && transfer > titleBtn,
    hudEntry: hudBtn >= 0 && src.includes('openSettings(started ? "hud" : "title")'),
    pauseEntry: src.includes('openSettings("pause")'),
    panelTop: src.includes('z-[80] flex items-center justify-center bg-[#1d2b45]/55 p-4'),
    panelScroll: src.includes("touch-pan-y overflow-y-auto overscroll-contain"),
    escapeClose: src.includes('if (settings && e.key.toLowerCase() === "escape")'),
  };
};
const r = check(app);
ok("タイトル1画面目に設定入口（引き継ぎコードより上）", r.titleFirstScreen);
ok("HUDの設定入口", r.hudEntry);
ok("ポーズの設定入口", r.pauseEntry);
ok("設定パネルは最前面 z-[80]", r.panelTop);
ok("設定パネルは縦スクロール受付", r.panelScroll);
ok("Escapeで設定を閉じる", r.escapeClose);
// 壊した入力: 入口を消す・下へ移す・重なり順を落とす
const broken1 = app.replace('aria-label="タイトルから設定を開く"', 'aria-label="設定"');
ok("壊した入力: タイトル入口なしは赤", !check(broken1).titleFirstScreen);
const broken2 = app.replaceAll("z-[80] flex", "flex");
ok("壊した入力: 最前面でない設定は赤", !check(broken2).panelTop);
const broken3 = app.replace("touch-pan-y overflow-y-auto overscroll-contain", "overflow-y-auto");
ok("壊した入力: スクロール受付なしは赤", !check(broken3).panelScroll);
// 入口を引き継ぎ欄の下へ移した形も赤 (置換条件の判定)
const broken4 = "transferPanel(true) aria-label=\"タイトルから設定を開く\"";
ok("壊した入力: 入口が引き継ぎ欄の下は赤", !check(broken4).titleFirstScreen);
console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);
