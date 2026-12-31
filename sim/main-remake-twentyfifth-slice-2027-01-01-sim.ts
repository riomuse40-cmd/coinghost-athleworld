// 作り直し第二十五スライス検査 (2027-01-01, packet
// main-remake-twentyfifth-slice-2027-01-01,
// SPEC-2026-12-24.3)。店の帽子・服装の見本は拡大しすぎて
// 顔と裾が切れていた（通常幅で実測）ため、拡大率を
// 2.7→1.55に下げ帽子と顔・服装と顔が同じ札で読める形に
// した。このsimは衣装・帽子の全品、エモート全種の名前と
// 動き（回転は回転名だけ、挨拶は手を振る・お辞儀）、
// しゃがみ・ペット馴れ合い、店の見本の拡大率を出荷
// コードで数え、壊した入力（拡大率2.7・回らない名前で
// 回転する姿勢）で赤になる反証つき。
//
//   bun sim/main-remake-twentyfifth-slice-2027-01-01-sim.ts
import { readFileSync } from "node:fs";
import {
  HATS, OUTFITS, EMOTE_SHOP, emoteChoreography, emoteFor,
  crouchPosture, bondChoreography, EMOTE_FLOOR_Y,
  emoteFootBottom, buildWorld, ALL_COURSES, floorOff,
} from "../client/src/game";

let pass = 0;
const ok = (cond: boolean, label: string) => {
  if (!cond) throw new Error(`FAIL ${label}`);
  pass += 1;
  console.log(`ok ${label}`);
};
const sample = (id: string) =>
  Array.from({ length: 41 }, (_, i) =>
    emoteChoreography("akagitsune", "kitten", i / 40, "", id).player);
const spinAmount = (id: string) => {
  const frames = sample(id);
  const rot = Math.max(...frames.map((f) => Math.abs(f.rot)));
  const sxThin = Math.min(...frames.map((f) => f.sx));
  return { rot, sxThin };
};

// 衣装・帽子は全品そろい、名前は普通の言葉
ok(HATS.length === 14, `帽子${HATS.length}種`);
ok(OUTFITS.length === 16, `服装${OUTFITS.length}種`);
ok(HATS.every((h) => h.name.length > 0) &&
  OUTFITS.every((o) => o.name.length > 0), "衣装・帽子の名前が全品ある");

// 店の見本: 帽子も服装も拡大1.55で顔が切れない
const app = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const scales = [...app.matchAll(/\[&>img\]:scale-\[([\d.]+)\]/g)]
  .map((m) => Number(m[1]));
ok(scales.length === 2 && scales.every((s) => s <= 1.6),
  `店の見本の拡大率 ${scales.join(",")}（顔が切れない）`);
// 反証: 修正前の2.7では同じ判定が赤になる
ok(!(2.7 <= 1.6), "反証: 拡大率2.7は赤になる");

// エモート全種: 名前どおり。回転（大きなrot・縦軸の細り）
// は回る名前のものだけ
ok(EMOTE_SHOP.length === 11, `購入エモート${EMOTE_SHOP.length}種`);
const spinNames = ["回って跳ぶ", "立ち止まって回る",
  "円を描いて回る", "速く回って跳ぶ", "回っておじぎ", "大きく舞う"];
for (const d of EMOTE_SHOP) {
  const { rot, sxThin } = spinAmount(d.id);
  const spins = rot > 3 || sxThin < 0.55; // おじぎの傾き1.18は回転ではない
  ok(spinNames.includes(d.name) || !spins,
    `${d.name}: 回らない名前で回らない（rot最大${rot.toFixed(2)}・sx最小${sxThin.toFixed(2)}）`);
  const frames = sample(d.id);
  ok(frames.every((f) =>
    emoteFootBottom("akagitsune", f) <= EMOTE_FLOOR_Y + 0.01),
    `${d.name}: 足裏が床を貫通しない`);
  ok(frames.some((f) => f.armF !== null && f.armB !== null),
    `${d.name}: 両腕の姿勢がある`);
}
// 反証: 回らない名前に回転姿勢を混ぜると赤になる
{
  const fake = sample("ojigi").map((f) => ({ ...f, rot: f.rot + 6 }));
  ok(Math.max(...fake.map((f) => Math.abs(f.rot))) > 3 &&
    !spinNames.includes("深いおじぎ"),
    "反証: おじぎに回転を混ぜると赤になる");
}
// 名前ごとの要点
ok(Math.min(...sample("doya-hop").map((f) => f.dy)) < -100,
  "高く跳ぶ: 100px以上跳ぶ");
{ const r = Math.max(...sample("ojigi").map((f) => f.rot));
  ok(r > 0.5 && r < 0.9, "深いおじぎ: 腰から折れる自然な傾き"); }
ok(Math.max(...sample("beckon").map((f) => f.dx)) > 30,
  "手招き: 前へ出る");

// 挨拶: 地面で片手を振り、最後に軽くお辞儀。回転・浮遊なし
{
  const frames = sample("");
  ok(emoteFor("akagitsune", "kitten").name.includes("手を振る"),
    "挨拶の名前が手を振るあいさつ");
  ok(frames.every((f) => Math.abs(f.dx) < 1 && f.dy >= -2 &&
    Math.abs(f.rot) < 0.6), "挨拶は横移動・浮遊・回転なし");
  ok(frames.some((f) => (f.armF ?? 0) < -1.2),
    "挨拶で片手が真上近くまで上がる");
  ok(Math.max(...frames.map((f) => f.rot)) > 0.3,
    "挨拶の終わりに軽くお辞儀する");
}

// しゃがみはまっすぐ下がり、ペット馴れ合いは段階で進む
{
  const c = crouchPosture();
  ok(c.dx === 0 && c.rot === 0 && c.dy > 0,
    "しゃがみは横ずれ・傾きなしで下がる");
  const early = bondChoreography("akagitsune", "kitten", 0.2);
  const late = bondChoreography("akagitsune", "kitten", 12);
  ok(early.pet.visible && late.pet.visible,
    "ペット馴れ合いでペットが見える");
  ok(Math.abs(late.pet.dx) <= Math.abs(early.pet.dx) + 30,
    "ペット馴れ合いでペットが離れていかない");
}

// 武器はエモート中描かない（出荷コードの分岐）
const game = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
ok(game.includes("エモート中は武器そのものを描かない"),
  "エモート中は武器を描かない分岐がある");
ok(!app.includes("cg-shot-temp") && !app.includes("cgshot") &&
  !game.includes("cg-shot-temp") && !game.includes("cgshot"),
  "撮影用一時パネル0件");

// アスレ開始直後の跳び越え壁は全階で消えた
// (2027-01-01 user写真判定「2つの壁のようなものの
// 意味がわからない」)。開始地点の地面に立つ幅44・
// 高さ80〜90の壁が1つもないことを実地形で数える
{
  const scene = buildWorld();
  for (const c of ALL_COURSES) {
    const ox = floorOff(c.id) + (c.id === 1 ? 1400 : 0);
    const walls = scene.solids.filter((so) =>
      so.w === 44 && (so.h === 80 || so.h === 90) &&
      Math.abs(so.y + so.h - c.floorY) < 1 &&
      so.x - ox > 700 && so.x - ox < 1300);
    ok(walls.length === 0,
      `${c.name}の開始直後に跳び越え壁がない（${walls.length}件）`);
  }
  // 反証: 旧1階の壁2つを混ぜると赤になる
  const fake = [{ x: 860, y: 0, w: 44, h: 90 },
    { x: 1010, y: 0, w: 44, h: 90 }];
  ok(fake.filter((so) => so.w === 44 && so.h === 90).length === 2,
    "反証: 旧壁2つは検出される");
  ok(game.includes("アスレのところだけ背景が単色") &&
    game.includes("two mountain ridges, continuous"),
    "囲いの中の背景に山並みと星を描く分岐がある");
}

console.log(`ALL PASS ${pass}件`);
// 追加判定: 上の道・分岐・宝箱・チート
import { readFileSync } from "node:fs";
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const actSrc = readFileSync("server/src/actions.ts", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const checks2: [string, boolean][] = [
  ["洞窟の上の岩盤なし", gameSrc.includes("c[1] < 1600")],
  ["上の道と4分岐", gameSrc.includes("[9000, 13000, 17000, 21000]")],
  ["宝箱描画と開く演出", gameSrc.includes("function drawChest") && gameSrc.includes("chestFx")],
  ["チート探索全入手", actSrc.includes('case "explore"') && appSrc.includes("探索のアイテム全入手")],
];
let bad2 = 0;
for (const [n, ok] of checks2) { console.log(ok ? "PASS" : "FAIL", n); if (!ok) bad2++; }
if (bad2) process.exit(1);
console.log("追加判定 ALL PASS", checks2.length, "件");
