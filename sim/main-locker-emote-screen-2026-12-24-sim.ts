// 装備ロッカー・エモート・キャラ選択の実画面通し (2026-12-24):
// 進行済み状態でロッカー上部の一覧が潰れないこと、エモートが
// 表示価格どおり買えて5枠へ入れてGキー選択盤から発動できること、
// モーションが名前と一致し互いに区別できること、キャラ選択に
// 装備中の服が出ないこと、新規状態で決闘・転生・試し跳びの庭が
// 出ないことを証明する。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");

// --- ロッカー上部: ペット装備時も一覧が1文字縦列に潰れない ---
// 390幅ではモデル128px+ペット画像80px+余白で一覧が約90pxしか
// 残らず、装備名が1文字ずつ折り返していた（実画面で確認）。
const lockerHead = app.slice(app.indexOf("装備ロッカー: マリオカート式"),
  app.indexOf("装備の種類"));
check("ロッカー上部の一覧に最小幅がある",
  /min-w-\[(?:8|9|10)rem\]/.test(lockerHead), "");
check("ペット画像が狭い画面で一覧を圧迫しない",
  lockerHead.includes("hidden") && lockerHead.includes("sm:block"), "");
check("装備名が文節で折り返る指定",
  lockerHead.includes("break-keep") || lockerHead.includes("[word-break:auto-phrase]"), "");

// --- キャラ選択: 装備中の帽子・服装を出さない ---
check("ロッカーのキャラ棚は服なし表示",
  app.includes('img={characterDataUrl(x.id, "none", "none")}'), "");
check("ショップのキャラ棚は服なし表示",
  app.includes("<CharacterPreview skin={skin} />"), "");

// --- エモート購入・装備・発動 ---
const g = makeGame([]);
g.save.shopUnlockedEver = true;
g.save.cleared = [1, 2];
g.save.coins = 999_000_000;
const defs = G.EMOTE_SHOP;
check("エモート品目", defs.length >= 11, `${defs.length}種`);
for (const d of defs.slice(0, 5)) {
  const before = g.purse();
  check(`表示価格どおり買える「${d.name}」`,
    g.buyEmote(d.id) && before - g.purse() === d.price,
    `価格${d.price} 支払${before - g.purse()}`);
}
check("買った5種が5枠へ入る",
  g.save.emoteSlots.filter(Boolean).length === 5,
  JSON.stringify(g.save.emoteSlots));
// 枠の入れ替え: 6種目を買って枠3へ入れる
const sixth = defs[5];
g.buyEmote(sixth.id);
check("枠を指定して入れ替えられる",
  g.setEmoteSlot(2, sixth.id) && g.save.emoteSlots[2] === sixth.id &&
  g.save.emoteSlots.filter((s: string) => s === sixth.id).length === 1,
  JSON.stringify(g.save.emoteSlots));
check("未所持は枠へ入れられない",
  !g.setEmoteSlot(0, defs[10].id), "");
// Gキー選択盤の配線と発動（動作のみ・吹き出しなし）
check("Gキーで選択盤が開く配線",
  game.includes("onOpenEmoteWheel") && app.includes("setEmoteWheel(true)"), "");
check("選択盤は装備枠の分だけ出す",
  app.includes("EMOTE_SHOP.filter((d) => (hud?.emoteSlots ?? []).includes(d.id))"), "");
let sent = "";
g.cb = { ...g.cb, onEmote: (t: string) => { sent = t; } };
for (const id of g.save.emoteSlots) {
  g.emoteT = 99;
  check(`枠のエモート「${G.emoteShopById(id).name}」が発動する`,
    g.playEmoteById(id) && g.emoteActive, "");
}
check("発動は動作のみで言葉を出さない",
  sent.startsWith("\u0001") && !/[ぁ-んァ-ヶ一-龠]/.test(sent),
  JSON.stringify(sent));
check("ハートや恋愛的な演出なし",
  !defs.some((d: any) => /ハート|恋|愛|キス/.test(d.name + d.desc)), "");

// --- モーションが名前と一致し互いに区別できる ---
const frame = (id: string, u: number) =>
  G.emoteChoreography("akagitsune", "none", u, "", id).player;
const peak = (id: string, f: (p: any) => number) =>
  Math.max(...[0.2, 0.35, 0.5, 0.65, 0.8].map((u) => f(frame(id, u))));
check("深いおじぎは深く頭を下げる", peak("ojigi", (p) => p.rot) > 0.7,
  `${peak("ojigi", (p) => p.rot).toFixed(2)}`);
check("くるくる回転は何度も回る",
  Math.abs(frame("kurukuru", 0.9).rot) > Math.PI * 3,
  `${frame("kurukuru", 0.9).rot.toFixed(2)}`);
check("どや跳びは大きく跳ぶ", peak("doya-hop", (p) => -p.dy) > 60,
  `${peak("doya-hop", (p) => -p.dy).toFixed(0)}`);
check("手招きは前へ出て招く", peak("beckon", (p) => p.dx) > 25,
  `${peak("beckon", (p) => p.dx).toFixed(0)}`);
check("肩すくめ踊りは左右に揺れる",
  frame("shrug-dance", 0.3).dx * frame("shrug-dance", 0.55).dx < 0, "");
const sigs = defs.map((d: any) =>
  [0.25, 0.5, 0.75].map((u) => {
    const p = frame(d.id, u);
    return [p.dx, p.dy, p.rot].map((v: number) => v.toFixed(1)).join(",");
  }).join("|"));
check("全エモートの動きが互いに違う",
  new Set(sigs).size === defs.length, `${new Set(sigs).size}/${defs.length}`);

// --- 新規状態: 決闘・転生・試し跳びの庭が出ない ---
const fresh = makeGame([]);
const hud = fresh.hudState ? fresh.hudState() : null;
check("新規は決闘未発見", !fresh.save.duelFound, "");
check("新規は転生未開放", !fresh.save.rebirthUnlocked, "");
check("新規は試し跳びの庭未開放",
  !(hud?.practiceUnlocked ?? fresh.save.practiceUnlocked), "");
check("案内広場の決闘・庭は開放時のみ",
  app.includes('show: !!hud?.duelFound') &&
  app.includes('show: !!hud?.practiceUnlocked'), "");

coreRegression();
finish();
