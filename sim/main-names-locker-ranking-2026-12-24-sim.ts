import { readFileSync } from "node:fs";
import { G, check, finish } from "./main-slice-harness.ts";
const appSrc = readFileSync("client/src/App.tsx", "utf8");

const ANIMALS = new Set(["きつね", "ねこ", "うさぎ", "ぱんだ", "たぬき", "りす",
  "しか", "ぺんぎん", "ふくろう", "おおかみ", "くま", "はやぶさ", "きりん",
  "ぞう", "さめ", "うま", "かめ", "れっさーぱんだ", "こあら", "ふらみんご",
  "いるか", "しまうま", "かば", "ひよこ", "こねこ", "りゅう", "くじら",
  "とり", "みみずく", "かーと", "くらげ", "ほたる", "こじか", "こうもり", "なし"]);
const badSkins = G.SKINS.filter((s: any) => !ANIMALS.has(s.name));
check("キャラ名は動物の名前だけ", badSkins.length === 0,
  badSkins.map((s: any) => s.name).join(","));
const badPets = G.PETS.filter((s: any) => !ANIMALS.has(s.name));
check("ペット名も動物の名前だけ", badPets.length === 0,
  badPets.map((s: any) => s.name).join(","));
const WEIRD = ["終焉", "蒼氷", "星海", "極星", "始まりの星剣", "双星", "竜鱗",
  "紫苑", "深淵", "黄昏", "翡翠", "月影", "影縫い", "極光", "天の川"];
const badWeapons = G.WEAPONS.filter((w: any) =>
  WEIRD.some((k) => w.name.includes(k)));
check("アイテム名は普通の言葉", badWeapons.length === 0,
  badWeapons.map((w: any) => w.name).join(","));
// ランキングにコード状表示（英字略号）なし
const rankSlice = appSrc.slice(appSrc.indexOf("決闘ランキング"),
  appSrc.indexOf("決闘ランキング") + 3000);
check("ランキングに英字コード表示なし",
  !rankSlice.includes("PVP") && !rankSlice.includes("KO") &&
  !rankSlice.includes("Lv{"), "");
// キャラ選択は衣装なし
check("ロッカーのキャラ選択は衣装なし表示",
  appSrc.includes('characterDataUrl(x.id, "none", "none")'), "");
check("ロッカーは390幅で2列・大きい文字",
  appSrc.includes("grid-cols-2 gap-2.5 sm:grid-cols-3"), "");
// エモート: 名前とモーション一致
const frame = (id: string, u: number) =>
  G.emoteChoreography("akagitsune", "none", u, "", id).player;
let ojigiRot = 0, kuruRot = 0, doyaDy = 0, beckonDx = 0, beckonDy = 0;
for (let i = 0; i <= 40; i++) {
  const u = i / 40;
  ojigiRot = Math.max(ojigiRot, frame("ojigi", u).rot);
  kuruRot = Math.max(kuruRot, Math.abs(frame("kurukuru", u).rot));
  doyaDy = Math.min(doyaDy, frame("doya-hop", u).dy);
  const b = frame("beckon", u);
  beckonDx = Math.max(beckonDx, Math.abs(b.dx));
  beckonDy = Math.min(beckonDy, b.dy);
}
check("深いおじぎは深く頭を下げる", ojigiRot > 0.55, `rot=${ojigiRot.toFixed(2)}`);
check("くるくる回転は回り続ける", kuruRot > Math.PI * 2, `rot=${kuruRot.toFixed(2)}`);
check("どや跳びは大きく跳ぶ", doyaDy < -60, `dy=${Math.round(doyaDy)}`);
check("手招きは前に出て招く（跳ばない）",
  beckonDx > 18 && beckonDy > -25, `dx=${Math.round(beckonDx)} dy=${Math.round(beckonDy)}`);
finish();
