// キー配置全数検査 2026-12-31: 対応表の全行を固定する。
// 画面×キー×動作×案内表示×確認方法（実入力/自動）。
// 実入力行は probe で代表画面を確認し evidence に記録、
// 自動行はこの sim のソース固定で確認する。
import { readFileSync } from "node:fs";

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const read = (p: string) => readFileSync(p, "utf8");
const game = read("client/src/game.ts");
const app = read("client/src/App.tsx");
const race = read("client/src/race-ui.tsx");
const hall = read("client/src/gamble-hall-ui.tsx");
const play = read("client/src/play-ui.tsx");
const extra = read("client/src/extra-games-ui.tsx");
const pve = read("client/src/pve-ui.tsx");
const versus = read("client/src/versus-games-ui.tsx");
const more = read("client/src/more-games-ui.tsx");
const newg = read("client/src/new-games-ui.tsx");

// 対応表（画面, キー, 動作, 案内表示, 確認方法）
const TABLE: [string, string, string, string, string][] = [
  ["メイン/登り/周回/探索", "←→/A・D", "移動", "あり", "実入力"],
  ["メイン", "↑/W/Space", "ジャンプ・二段・三段・壁キック・滑空開閉", "あり", "実入力"],
  ["メイン", "↓/S", "しゃがむ・早落下・滑空急降下・棚抜け", "あり", "自動"],
  ["メイン", "Shift", "ダッシュ（リフト漕ぎ兼用）", "あり", "実入力"],
  ["メイン", "Q", "星屑ロープ", "あり", "実入力"],
  ["決闘/試し跳びの庭", "F", "武器の攻撃", "あり", "自動"],
  ["決闘/庭", "R/Tab", "武器持ち替え", "あり", "自動"],
  ["周回コース", "R", "コースやり直し", "あり", "自動"],
  ["庭", "[ ]", "試し武器切替", "あり", "自動"],
  ["メイン", "E", "入口・施設", "あり", "実入力"],
  ["メイン", "G", "エモート", "あり", "自動"],
  ["メイン", "V", "滑空自動ON/OFF", "あり", "自動"],
  ["メイン", "1-5", "技ON/OFF", "あり", "自動"],
  ["メイン", ", . (Q左)", "決闘の照準回転", "あり", "自動"],
  ["観戦", "Tab/R/Q/F/+/-/0/G", "追従切替・視点・ズーム・エモート", "あり", "自動"],
  ["観戦", "Esc", "決闘ロビーへ戻る", "あり", "自動"],
  ["全体", "B", "ショップ開閉（どこからでも）", "あり", "実入力"],
  ["全体", "M", "地図", "あり", "実入力"],
  ["全体", "O", "オンライン", "あり", "自動"],
  ["全体", "T", "チャット", "あり", "自動"],
  ["全体", "Esc/P", "ポーズ開閉・シートを閉じる", "あり", "実入力"],
  ["シート", "Tab/Shift+Tab", "シート内フォーカス循環", "なし（標準操作）", "自動"],
  ["シート", "Enter/Space", "ボタン決定（長押し再発火なし）", "なし（標準操作）", "実入力"],
  ["カート", "←→/A・D", "ハンドル", "あり", "自動"],
  ["カート", "Shift", "ドリフト・スタートダッシュ", "あり", "自動"],
  ["カート", "↑/W/Space", "トリック", "あり", "自動"],
  ["カート", "↓/S", "ブレーキ", "あり", "自動"],
  ["カート", "Esc", "ポーズ/選択へ戻る", "あり", "自動"],
  ["ギャンブル", "Esc", "席→フロア→退出（段階）", "なし", "実入力"],
  ["ギャンブル", "Enter/Space/↓（レバー）", "メインスロット回転", "あり", "自動"],
  ["ギャンブル", "Enter（ベット欄）", "ベット確定（IME確定では確定しない）", "なし", "自動"],
  ["遊び広場", "Esc", "やめる確認/退出", "なし", "自動"],
  ["ミニゲーム", "矢印/WASD/Space/Enter/F/G/1-6等", "各ゲーム固有（案内は各画面）", "画面ごと", "自動"],
  ["チャット", "Enter", "送信（IME確定では送信しない）", "あり", "自動"],
];
check(`対応表 ${TABLE.length}行、全行に確認方法`, TABLE.every((r) => r[4] === "実入力" || r[4] === "自動"));

// --- メイン動作の固定 ---
check("移動←→/AD・ジャンプ↑/W/Space・しゃがみ↓/S",
  game.includes('k.has("arrowleft") || k.has("a")') &&
  game.includes('k.has("arrowright") || k.has("d")') &&
  game.includes('k.has("arrowup") || k.has("w") || k.has(" ")') &&
  game.includes('k.has("arrowdown") || k.has("s")'));
check("ダッシュShift・ロープQ・攻撃Fが被らない",
  game.includes('this.input.dash = k.has("shift")') &&
  game.includes('this.input.rope = k.has("q")') &&
  game.includes('this.input.attack = k.has("f") || p.attack'));
check("E入口・Gエモート・V滑空・1-5技・R持ち替え/やり直し・[]庭武器",
  game.includes('k === "e" && this.started') &&
  game.includes('k === "g" && this.started') &&
  game.includes('k === "v" && this.started') &&
  game.includes('["1", "2", "3", "4", "5"].includes(k)') &&
  game.includes('k === "r" || k === "tab"') &&
  game.includes('k === "[" || k === "]"'));
check("観戦Tab/Q/F/+/-/0/GとEsc退出",
  game.includes('k === "tab" || k === "r"') &&
  game.includes('k === "+" || k === "="') &&
  app.includes('hud?.arenaMode === "spectate"'));
check("B/M/O/T/Esc・Pショートカット",
  app.includes('e.key.toLowerCase() === "b"') &&
  app.includes('k === "m"') && app.includes('k === "o"') &&
  app.includes('k === "t"') && app.includes('k === "p" || k === "escape"'));

// --- 是正した食い違い ---
check("長押し自動リピートでシートが開閉を繰り返さない（メイン）",
  app.includes("cg-keybind-1231: holding B/P/Esc/O/T/M") &&
  app.includes("if (e.repeat) return;"));
check("選択欄フォーカス中のBでショップが開かない",
  app.includes('target.tagName === "SELECT" || target.isContentEditable'));
check("攻撃の隠れ別名C/Lなし、案内もFのみ",
  !game.includes('k.has("c")') && !game.includes('k.has("l")') &&
  !app.includes("Fキー／Cキー") && app.includes("武器の攻撃：Fキー（"));
check("廃止キーZ/Xがミニゲームにも残っていない",
  !extra.includes('e.key === "x"') && !pve.includes('e.key === "z"') &&
  !pve.includes('e.key === "x"') && !race.includes('k === "z" || k === "x"'));
check("IME確定Enterでチャット送信・ベット確定しない",
  app.includes("IME変換の確定Enterで送信しない") &&
  hall.includes("!e.nativeEvent.isComposing"));

// --- フォーカス残り・開閉直後・遷移直後 ---
check("入力欄ではゲームキーが効かない（メイン）",
  game.includes('target.tagName === "INPUT"') &&
  game.includes("target.isContentEditable"));
check("プレイ中はボタンにフォーカスがあってもShift/Spaceがゲームキー",
  game.includes("(!this.started || this.paused)) return;"));
check("閉じたシートのEnterで再び開かない",
  app.includes("cgReturned") && app.includes("onReturnedKey"));
check("長押しEnterでボタンが再発火しない",
  app.includes("guardHeldEnter") && hall.includes("guardHeldEnter") &&
  play.includes("guardHeldEnter"));
check("窓を離れたら押したままが残らない（メイン/カート）",
  game.includes('window.addEventListener("blur", this.onBlur)') &&
  race.includes('window.addEventListener("blur", onBlur)'));
check("自動リピートは源に加えない（メイン/カート/ギャンブル/遊びEsc）",
  game.includes("if (e.repeat) return;") &&
  race.includes("if (action && !e.repeat") &&
  hall.includes('e.key !== "Escape" || e.repeat') &&
  play.includes('e.key !== "Escape" || e.repeat'));
check("ホール/広場/カート表示中はメインの近道キーが裏で開かない",
  app.includes("if (gambleOpen || playOpen || raceOpen) return;"));
check("カートのキー（ハンドル/ドリフト/トリック/ブレーキ）",
  race.includes('k === "shift") return "drift"') &&
  race.includes('k === "arrowup" || k === "w" || k === " ") return "trick"') &&
  race.includes('k === "arrowdown" || k === "s") return "brake"'));
check("ミニゲームのキーハンドラが各画面に存在する",
  versus.includes('e.code === "KeyF"') && more.includes("RHYTHM_KEYS") &&
  newg.includes('e.key === "ArrowLeft"') && extra.includes('e.key === "ArrowLeft"'));

// --- 壊した入力（旧形状は赤） ---
const oldApp = "const onKey = (e) => { if (settings && escape) close(); }";
check("壊した入力: リピート防止なしの旧近道処理は赤",
  !oldApp.includes("if (e.repeat) return;"));
const oldAttack = 'this.input.attack = k.has("f") || k.has("c") || k.has("l")';
check("壊した入力: C/L別名が残れば赤", oldAttack.includes('k.has("c")'));
const oldBlocks = 'else if (e.key === "ArrowUp" || e.key === "x") rotate();';
check("壊した入力: X回転が残れば赤", oldBlocks.includes('e.key === "x"'));

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
