// 期間限定品+ショップインフレ追随 (2026-12-23): クリスマスから開始、
// 期間内だけ表示・期間外0件、固定価格（所持金・収入で不変）、
// 表示=支払い、効果は環境レベル帯（ほぼ確実に勝てる強さにしない）。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";
check("季節判定の公開", typeof G.seasonOf === "function" && typeof G.seasonalVisible === "function", "");
if (typeof G.seasonOf === "function") {
  check("クリスマス期間", G.seasonOf(new Date(2026,11,23))==="christmas" && G.seasonOf(new Date(2026,11,25))==="christmas", G.seasonOf(new Date(2026,11,23)));
  check("期間外は無季節", G.seasonOf(new Date(2026,5,15))===null, String(G.seasonOf(new Date(2026,5,15))));
  check("ハロウィン期間", G.seasonOf(new Date(2026,9,31))==="halloween", G.seasonOf(new Date(2026,9,31)));
}
const cats: [string, any[]][] = [["服装",G.OUTFITS],["武器",G.WEAPONS],["ペット",G.PETS],["帽子",G.HATS]];
for (const season of ["christmas","halloween","newyear","sakura"]) {
  for (const [label,arr] of cats.slice(0,3)) {
    const items = arr.filter((d:any)=>d.season===season);
    check(`${season} ${label}1種以上`, items.length>=1, `${items.length}件 ${items.map((d:any)=>d.name).join(",")}`);
  }
}
// 期間外表示0件・期間内は表示（未所持）
if (typeof G.seasonalVisible === "function") {
  const all=[...G.OUTFITS,...G.WEAPONS,...G.PETS,...G.HATS].filter((d:any)=>d.season);
  const off = all.filter((d:any)=>G.seasonalVisible(d,new Date(2026,5,15),false));
  const on = all.filter((d:any)=>G.seasonalVisible(d,new Date(2026,11,23),false));
  check("期間外は表示0件", off.length===0, `${off.length}件`);
  check("クリスマス期間は表示", on.length>=3 && on.every((d:any)=>d.season==="christmas"), `${on.length}件`);
  check("所持済みは期間外でも使える", all.every((d:any)=>G.seasonalVisible(d,new Date(2026,5,15),true)), "");
}
// 固定価格: 所持金・収入を変えても価格不変、表示=支払い
const g = makeGame([]); g.save.shopUnlockedEver=true; g.save.cleared=[1,2];
const xmasOutfit = G.OUTFITS.find((d:any)=>d.season==="christmas");
if (xmasOutfit) {
  const p1=xmasOutfit.price;
  g.save.coins=10; const poor=g.buyOutfit(xmasOutfit.id);
  g.save.coins=999_000_000; g.save.lifeEarned=999_000_000;
  check("価格は所持金・収入で上がらない", xmasOutfit.price===p1 && !poor, `価格${p1}`);
  const before=g.purse(); const ok=g.buyOutfit(xmasOutfit.id);
  check("表示価格=支払い", ok && before-g.purse()===p1, `表示${p1} 支払${before-g.purse()}`);
} else check("クリスマス服装が存在", false, "なし");
// 効果は環境レベル帯: 既存上位品の範囲内（跳躍・速度・コイン・武器DPS）
const maxStat=(arr:any[],k:string)=>Math.max(...arr.filter((d:any)=>!d.season).map((d:any)=>d.stats?.[k]??0));
for (const [label,arr] of [["服装",G.OUTFITS],["ペット",G.PETS],["帽子",G.HATS]] as [string,any[]][]) {
  for (const d of arr.filter((x:any)=>x.season)) {
    check(`${label} ${d.name} 効果が既存帯内`,
      d.stats.speed<=maxStat(arr,"speed") && d.stats.jump<=maxStat(arr,"jump") && d.stats.coin<=maxStat(arr,"coin"),
      JSON.stringify(d.stats));
  }
}
const dps=(w:any)=>w.dmg*w.pellets/w.cd;
const maxDps=Math.max(...G.WEAPONS.filter((w:any)=>!w.season).map(dps));
for (const w of G.WEAPONS.filter((x:any)=>x.season))
  check(`武器 ${w.name} DPSが既存帯内`, dps(w)<=maxDps, `dps=${dps(w).toFixed(1)} 上限${maxDps.toFixed(1)} 価格${w.price}`);
// 価格帯: インフレ帯（安すぎて即買い全制覇にならない中〜高額）
for (const d of [...G.OUTFITS,...G.WEAPONS,...G.PETS].filter((x:any)=>x.season))
  check(`${d.name} 固定価格が中高額帯`, d.price>=100000, `${d.price}`);
// App表示フィルタ配線
const app=readFileSync("client/src/App.tsx","utf8");
check("Appが期間フィルタを使う", app.includes("seasonalVisible"), "");
coreRegression();
finish();
