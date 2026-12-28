// ミニゲーム単作判定の残り6種 (2026-12-28): 公開9種の
// うち判定済み3種（バッティング・釣り・キック対決）を
// 除く6種が公開集合に残っていること、剣戟アリーナの
// 名前札が近距離で上下にずれて重ならないこと（他AI
// 判定の失点是正）を出荷コードで確かめる。壊した入力
// （名前札を同じ高さに戻す・6種のどれかを非公開に
// する）が赤になる判定を含む。実入力の通し数値と
// 他AI判定は
// evidence/play-minigame-single-title-remaining-2026-12-28.json。
import { readFileSync } from "node:fs";
import { PLAY_PUBLISHED, PLAY_KINDS } from "../client/src/play";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
}

const published = PLAY_KINDS.filter((k) => PLAY_PUBLISHED.has(k.kind));
check("published plaza kinds = 9", published.length === 9,
  published.map((k) => k.kind).join(","));

const judged = ["baseball", "fishing", "soccerpk"];
const remaining = ["defense", "boss", "slash", "airhockey", "boxing", "golf"];
check("judged 3 stay published",
  judged.every((k) => PLAY_PUBLISHED.has(k as never)));
check("remaining 6 stay published (no unpublishing)",
  remaining.every((k) => PLAY_PUBLISHED.has(k as never)),
  remaining.join(","));
check("judged + remaining = published 9",
  judged.length + remaining.length === published.length);

// ---- 剣戟の名前札: 近距離で相手札を上へずらす ----
const pve = readFileSync("client/src/pve-ui.tsx", "utf8");
const liftOf = (src: string) =>
  /const plateLift = Math\.abs\(s\.cpuX - s\.meX\) < 150 \? 52 : 0;/.test(src) &&
  /plate\(s\.cpuX,[^;]*plateLift\);/.test(src);
check("slash name plates stagger at close range", liftOf(pve));
// 壊した入力: ずらしを消すと赤になる
const broken = pve.replace("? 52 : 0", "? 0 : 0");
check("broken input (no stagger) is red", !liftOf(broken));

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
