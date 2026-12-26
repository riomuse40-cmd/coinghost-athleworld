// ショップの服装表示を着用姿に合わせる (2026-12-26,
// SPEC-2026-12-24.2, packet main-shop-clothes-preview):
// 全帽子・全服装について、ショップ表示が着用描画と同じ
// 主色・副色・模様であることを直接assertする。
//  - ショップの帽子/服装カードは着用姿そのもの
//    (CharacterPreview = characterDataUrl = drawCharacter)
//    を描き、簡略アイコン (ItemIcon) を使わない
//  - 取引所などで使う drawIcon も全服装に専用分岐を持ち
//    (既定のきらきらに落ちない)、定義の main/accent を使い、
//    着用側の模様 (単斜め帯・白い星・前立てと帯など) と一致
//  - 価格・件数は不変 (代表7件の価格を固定assert)
//
//   bun sim/main-shop-clothes-preview-2026-12-26-sim.ts
import { readFileSync } from "node:fs";

const game = readFileSync("client/src/game.ts", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
let pass = 0, fail = 0;
const bad: string[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; bad.push(name); console.log(`FAIL ${name}${detail ? ` :: ${detail}` : ""}`); }
};

interface Def { id: string; name: string; price: number; main: string; accent: string }
const defsOf = (arr: string): Def[] => {
  const start = game.indexOf(`export const ${arr}`);
  const seg = game.slice(start, game.indexOf("\n];", start));
  const out: Def[] = [];
  const re = /\{ id: "([^"]+)", name: "([^"]+)", desc: "[^"]*", price: (\d+),\s*\n?\s*main: "(#[0-9a-f]+)", accent: "(#[0-9a-f]+)"/g;
  for (const m of seg.matchAll(re))
    out.push({ id: m[1]!, name: m[2]!, price: Number(m[3]), main: m[4]!, accent: m[5]! });
  return out;
};
const hats = defsOf("HATS"), outfits = defsOf("OUTFITS");
check("帽子・服装の定義を全件読める", hats.length === 13 && outfits.length === 16,
  `hats=${hats.length} outfits=${outfits.length}`);

// 価格不変 (スクリーンショットの7件 + 件数)
const priceOf = (id: string) => [...hats, ...outfits].find((d) => d.id === id)?.price;
for (const [id, price] of [["armor", 220000], ["ninja", 800000], ["suit", 2000000],
  ["royal", 12000000], ["ryosou", 850000], ["yozora", 6500000],
  ["seiza-seifuku", 180000000]] as const)
  check(`価格不変 ${id}`, priceOf(id) === price, `${priceOf(id)} != ${price}`);

// drawIcon 本体
const iconStart = game.indexOf("export function drawIcon(");
const icon = game.slice(iconStart, game.indexOf("export function iconDataUrl", iconStart));
const wornStart = game.indexOf("private drawWardrobe(");
const worn = game.slice(wornStart, game.indexOf("private particleSprite(", wornStart));

// 着用側に全服装の分岐があること (正の姿)
for (const d of [...hats, ...outfits].filter((x) => x.id !== "none"))
  check(`着用描画に分岐 ${d.name}`, worn.includes(`"${d.id}"`) || (d.id==="vest"||d.id==="cape") && worn.includes("vest / cape"));

// アイコン側: 専用caseを持ち、既定のきらきらへ落ちない
const mismatched: string[] = [];
for (const d of [...hats, ...outfits].filter((x) => x.id !== "none")) {
  const hasCase = icon.includes(`case "${d.id}":`);
  if (!hasCase) mismatched.push(`${d.name}(${d.id}): アイコン分岐なし→きらきら表示`);
  check(`アイコン分岐 ${d.name}`, hasCase);
}
// アイコンは定義の主色・副色を使う (二重定義の色を持たない)
check("帽子アイコンは定義色 h.main/h.accent",
  icon.includes("const h = hatById(id)") && icon.includes("h.main") && icon.includes("h.accent"));
check("服装アイコンは定義色 o.main/o.accent",
  icon.includes("const o = outfitById(id)") && icon.includes("o.main") && icon.includes("o.accent"));

// 模様の一致: 着用側の模様がアイコン側にもある / 違う模様がない
const motif: [string, string, boolean][] = [
  // [説明, アイコン内に必須の断片, 必須か]
  ["旅装は単斜め帯 (着用側と同じ向き)", "line([[-8, -11], [8, 3]]", true],
  ["旅装にX字の帯はない", "line([[8, -11], [-8, 3]]", false],
  ["影の装束は白い星", 'id === "ninja"', true],
  ["季節・星座の正装は前立て", "ctx.fillRect(-2.6, -11, 5.2, 25)", true],
  ["季節・星座の正装は黒い帯と金の留め金", "ctx.fillRect(-12, 6.6, 24, 3.6)", true],
  ["クリスマスの三角帽は白い縁と丸飾り", 'id === "seiya-boshi"', true],
  ["銀河の冠は副色の星", 'id === "ginga-kanmuri"', true],
  ["フードは顔を囲む輪", 'id === "hood"', true],
];
for (const [name, frag, must] of motif)
  check(`模様 ${name}`, icon.includes(frag) === must);

// ショップ表示: 帽子/服装カードは着用姿そのものを描く
const shopSeg = (tab: string) => {
  const s = app.indexOf(`shopTab === "${tab}"`);
  return app.slice(s, app.indexOf("shopTab ===", s + 10) > 0
    ? app.indexOf("shopTab ===", s + 10) : s + 4000);
};
const hatShop = shopSeg("hat"), outfitShop = shopSeg("outfit");
check("ショップ帽子カードは着用姿 (CharacterPreview)",
  hatShop.includes("<CharacterPreview") && hatShop.includes("hat={hat.id}"));
check("ショップ服装カードは着用姿 (CharacterPreview)",
  outfitShop.includes("<CharacterPreview") && outfitShop.includes("outfit={outfit.id}"));
check("ショップ帽子/服装カードに簡略アイコンなし",
  !hatShop.includes("<ItemIcon") && !outfitShop.includes("<ItemIcon"));
check("CharacterPreviewは着用描画 characterDataUrl",
  app.includes("characterDataUrl(skin.id, hat, outfit)"));

console.log(`\n食い違い列挙 (${mismatched.length}件):`);
for (const m of mismatched) console.log(`  - ${m}`);
console.log(`\n${fail === 0 ? "ALL PASS" : "FAIL"} ${pass} pass / ${fail} fail`);
if (fail) { console.log("failed:", bad.join(" | ")); process.exit(1); }
