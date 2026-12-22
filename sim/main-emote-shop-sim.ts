// エモート購入・ストック・G選択 (2026-12-23): 買えて複数ストック、
// G選択盤は所持分だけ、吹き出し文字なしアクションのみ、旧セーブ互換。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";
check("エモート品目", Array.isArray(G.EMOTE_SHOP) && G.EMOTE_SHOP.length>=6, `${G.EMOTE_SHOP?.length??0}種`);
const g=makeGame([]); g.save.shopUnlockedEver=true; g.save.cleared=[1,2]; g.save.coins=999_000_000;
check("初期ストック空", Array.isArray(g.save.ownedEmotes) && g.save.ownedEmotes.length===0, JSON.stringify(g.save.ownedEmotes));
if (Array.isArray(G.EMOTE_SHOP) && G.EMOTE_SHOP.length>=2) {
  const [a,b]=G.EMOTE_SHOP;
  const before=g.purse();
  check("購入できる", typeof g.buyEmote==="function" && g.buyEmote(a.id) && before-g.purse()===a.price, `価格${a.price} 支払${before-g.purse()}`);
  check("複数ストック", g.buyEmote(b.id) && g.save.ownedEmotes.length===2, JSON.stringify(g.save.ownedEmotes));
  const before2=g.purse();
  check("再購入で二重払いなし", g.buyEmote(a.id) && g.purse()===before2 && g.save.ownedEmotes.length===2, "");
  // 発動: 所持分だけ、アクションのみ（吹き出し文字なし）
  let sent=""; g.cb={...g.cb,onEmote:(t:string)=>{sent=t;}};
  g.emoteT=99;
  check("所持エモート発動", typeof g.playEmoteById==="function" && g.playEmoteById(a.id) && g.emoteActive, `sent=${JSON.stringify(sent)}`);
  check("吹き出し文字なし", sent.length<=24 && !/[ぁ-んァ-ヶ一-龠]/.test(sent), JSON.stringify(sent));
  g.emoteT=99;
  const unowned=G.EMOTE_SHOP.find((d:any)=>!g.save.ownedEmotes.includes(d.id));
  check("未所持は発動できない", !!unowned && !g.playEmoteById(unowned.id) && !g.emoteActive, unowned?.name??"");
  // 動きが品ごとに違う
  const frames=G.EMOTE_SHOP.map((d:any)=>JSON.stringify(G.emoteChoreography("akagitsune","none",0.4,"pachinko",d.id)));
  check("品ごとに動きが違う", new Set(frames).size===frames.length, `${new Set(frames).size}/${frames.length}`);
}
// 旧セーブ互換: ownedEmotesなしで読み込める
const legacy=G.defaultSave(); delete legacy.ownedEmotes; legacy.coins=12345;
const restored=G.normalizeSave(JSON.parse(JSON.stringify(legacy)));
check("旧セーブ互換", Array.isArray(restored.ownedEmotes) && restored.coins===12345, JSON.stringify(restored.ownedEmotes));
const app=readFileSync("client/src/App.tsx","utf8");
check("G選択盤の配線", app.includes("emoteWheel") && app.includes("ownedEmotes"), "");
check("ショップにエモート棚", app.includes("EMOTE_SHOP"), "");
coreRegression();
finish();
