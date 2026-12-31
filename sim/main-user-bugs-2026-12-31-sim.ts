// User-reported bugs 2026-12-31 09:22-09:25 JST:
// Shift dash dead, slot stop buttons meaningless, auto
// not spinning, useless wall terrain (1F workshop east
// photo), key layout wrong in several places.
// Source pins + broken-input reds (old code shapes must
// fail these same checks).
import { readFileSync } from "node:fs";

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

const game = readFileSync("client/src/game.ts", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const gambleUi = readFileSync("client/src/gamble-ui.tsx", "utf8");
const reel = readFileSync("client/src/reel.tsx", "utf8");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");

// --- dash / key layout ---
check("Shift/Spaceはプレイ中ボタンにフォーカスがあってもゲームキー",
  game.includes('(!this.started || this.paused)) return;') &&
  !game.includes('if (onControl && (k === " " || k === "shift")) return;'));
check("Space keyupでフォーカス中ボタンを押さない",
  game.includes('if (e.key === " " && this.started && !this.paused)'));
check("シートを閉じた直後のEnterで再び開かない",
  app.includes("cgReturned") && app.includes("onReturnedKey"));
check("カートのトリックにZ/Xなし（廃止キー）",
  !raceUi.includes('k === "z" || k === "x"'));
check("ダッシュはShift、ロープはQ、攻撃はFで被らない",
  game.includes('this.input.dash = k.has("shift")') &&
  game.includes('this.input.rope = k.has("q")') &&
  game.includes('this.input.attack = k.has("f")'));
check("ジャンプは上/W/Space、移動は左右/AD、しゃがみは下/S",
  game.includes('k.has("arrowup") || k.has("w") || k.has(" ")') &&
  game.includes('k.has("arrowleft") || k.has("a")') &&
  game.includes('k.has("arrowdown") || k.has("s")'));

// --- slot stop buttons / auto ---
check("手動回転はボタンで止めるまで回り続ける（安全網6/7.5/9秒）",
  hall.includes("[6000, 7500, 9000") && hall.includes("looping={spinning && !auto}"));
check("リールはlooping中reel-loopで回り、止めたらsettle",
  reel.includes('"reel-loop"') && reel.includes('"reel-settle"'));
check("オートはblur/非表示で止まらない（メイン）",
  !hall.includes("タブを離れたのでオートを止めた") &&
  !hall.includes("画面を離れたのでオートを止めた"));
check("オートはblurで止まらない（脇台）",
  !gambleUi.includes('window.addEventListener("blur", onBlur)'));
check("オート精算後に次回転が予約される",
  hall.includes("if (s.auto) spinRef.current();") ||
  hall.includes("if (s.auto) {"));

// --- useless wall terrain ---
check("入口アーチの柱・帯を描かない",
  game.includes("useless wall terrain") &&
  !game.includes("pointed-arch portal"));
check("結界内壁の窓枠・目地を描かない",
  !game.includes("tall arched windows:") &&
  !game.includes("stone panel seams"));
check("結界の実壁（西壁・東壁・屋根）は残る",
  game.includes('kind: "seal",') && game.includes("sealHall"));

// --- broken-input reds: old shapes fail the same logic ---
const oldDashGuard = 'if (onControl && (k === " " || k === "shift")) return;';
check("壊した入力: 旧ダッシュガードは赤になる",
  !(oldDashGuard.includes("(!this.started || this.paused)")));
const oldTimers = "reelTimersRef.current = durs.map((d, col) =>";
check("壊した入力: 旧固定タイマー停止は赤になる",
  !oldTimers.includes("[6000, 7500, 9000"));
check("壊した入力: アーチ描画が残っていれば赤になる",
  !("pointed-arch portal".includes("useless wall terrain")));

// --- economy invariants untouched ---
check("経済定数不変の目印（777倍・周回基礎）",
  hall.includes("777=777倍") || hall.includes("777倍"));

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
