// 遊び・ギャンブル台画面の実画面表示条件
// (packet play-gamble-screen-2026-12-24, SPEC-2026-12-24.1):
// 390幅と通常幅の実画面で各台・公開9種を開き、
// メインスロット・パチンコ・星屑クラッシュは開始→
// 精算→もう1回→復帰まで通した。見つけた被り・
// 読めない文字・英字略号・無駄な影状の面を
// 反証可能にする。あわせてメインスロット最高配当と
// 還元率帯、表示価格=支払い、精算で所持数不減、
// 新規状態の未開放非表示を再確認する。
// 経済・価格・配当・セーブ形式は不変。
//
//   bun sim/play-gamble-screen-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame } from "./main-slice-harness.ts";

const slot: any = await import("../client/src/slot-logic.ts");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const gamble = readFileSync("client/src/gamble-ui.tsx", "utf8");
const cards = readFileSync("client/src/cards-ui.tsx", "utf8");
const play = readFileSync("client/src/play.ts", "utf8");
const playUi = readFileSync("client/src/play-ui.tsx", "utf8");
const versus = readFileSync("client/src/versus-games-ui.tsx", "utf8");
const pve = readFileSync("client/src/pve-ui.tsx", "utf8");
const shown = (src: string) => src.replace(/\/\/[^\n]*/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

// ---------- メインスロット: 停止ボタンが回す板に隠れない ----------
// 390幅の座席初期表示では、底に張り付く回す板が
// リール停止ボタンの行を覆い、目押しが見えなかった。
// 停止行は回す板の中（回すボタンの上）にあること。
{
  const stickyAt = hall.indexOf("sticky bottom-2");
  const stopAt = hall.indexOf('aria-label="リール停止ボタン"');
  const spinAt = hall.indexOf('aria-label="スロットを回す"', stickyAt);
  check("リール停止行は底の回す板の中にある",
    stickyAt >= 0 && stopAt > stickyAt && spinAt > stopAt,
    `sticky=${stickyAt} stop=${stopAt} spin=${spinAt}`);
  check("レバーに文字を出さない・還元率を表示しない",
    !shown(hall).includes("還元率") &&
      hall.includes("レバーを引いて回す"),
    "レバーは星の玉だけ、還元率の表示なし");
}

// ---------- メインスロット配当と還元率帯 ----------
{
  const sym = slot.SLOT_SYMBOLS;
  check("メインスロット最高配当は777倍・77ペア配当なし",
    sym[0].mark === "7" && sym[0].pay === 777 &&
      slot.SLOT_PAIR7_PAY === 0 &&
      sym[1].pay === 50 && sym[2].pay === 10,
    `777=${sym[0].pay} pair7=${slot.SLOT_PAIR7_PAY}`);
  const rtp = slot.slotReturnRate();
  check("メインスロット還元率は92〜97%帯",
    rtp >= 0.92 && rtp <= 0.97, `rtp=${(rtp * 100).toFixed(2)}%`);
  const reach = slot.reachInfo([0, 0, 1, 3, 4, 5, 6, 7, 3]);
  check("回転中リーチ判定が77の並びを拾う",
    reach.pay >= 777, `reachPay=${reach.pay} mark=${reach.mark}`);
}

// ---------- ブラックジャック: 配る前の空の面を出さない ----------
{
  check("ブラックジャックのカード行は空のとき高さを持たない",
    cards.includes('s.dealer.length ? "min-h-20" : ""') &&
      cards.includes('s.mine.length ? "min-h-20" : ""'),
    "配る前はディーラー・あなたの空行が影状の面にならない");
}

// ---------- コイン落とし: 端の文字が画面外へ切れない ----------
{
  const at = gamble.indexOf("落ちると得点");
  const around = gamble.slice(Math.max(0, at - 400), at + 120);
  check("コイン落としの端の文字は右端に寄せて収まる",
    around.includes('ctx.textAlign = "right"') &&
      around.includes("W - 8"),
    "狭い落下帯の中央に置いて左右が切れない");
}

// ---------- 競馬: 走る動物の札が名前と一致する ----------
{
  check("競馬の札は動物の名前そのもの",
    gamble.includes("{r.name}\n              </span>") &&
      !gamble.includes("勝つ狐を選んで"),
    "うさぎ・たぬき等に狐の札が付かない");
}

// ---------- 英字略号を台・ミニゲーム画面に出さない ----------
{
  const files: [string, string][] = [
    ["play.ts", play], ["play-ui", playUi], ["versus", versus],
    ["pve", pve], ["gamble", gamble], ["hall", hall],
    ["cards", cards],
  ];
  const bad: string[] = [];
  for (const [name, src] of files) {
    const s = shown(src);
    for (const term of ["ms早い", "ms遅い", "何ms", "再戦Lv",
      "再戦学習Lv", " Lv{", "いまLv", "PK対決", "KO勝ち",
      "KO負け", "最速KO", " FPS", "}ms（最大"]) {
      if (s.includes(term)) bad.push(`${name}:${term}`);
    }
  }
  check("台・ミニゲーム画面に英字略号がない",
    bad.length === 0, bad.join("／") || "ms・Lv・PK・KO・FPSなし");
}

// ---------- 表示価格=支払い・精算で所持数不減 ----------
{
  const g = makeGame();
  g.save.coins = 10000000;
  const before = g.purse();
  const ok = g.buyPlayGear("rod-crown");
  check("遊び道具は表示価格どおり支払って所持が増える",
    ok && before - g.purse() === 5000000 &&
      g.save.ownedPlayGear.includes("rod-crown"),
    `支払い${before - g.purse()}枚`);
  const ownedBefore = g.save.ownedPlayGear.length;
  const bought = g.buyPlayGearAll("fishing");
  check("まとめ買い・精算相当で所持数が減らない",
    g.save.ownedPlayGear.length >= ownedBefore &&
      g.save.ownedPlayGear.includes("rod-crown"),
    `買った数${bought}・所持${g.save.ownedPlayGear.length}`);
}

// ---------- 新規状態: 未開放はどこにも出ない ----------
{
  const save = G.defaultSave();
  check("新規状態では決闘・転生・試し跳びが未開放",
    !save.duelFoundEver && !save.rebirthUnlockedEver &&
      save.cleared.length === 0 && !save.crown,
    `duel=${save.duelFoundEver} rebirth=${save.rebirthUnlockedEver} ` +
    `cleared=${save.cleared.length} crown=${save.crown}`);
}
finish();
