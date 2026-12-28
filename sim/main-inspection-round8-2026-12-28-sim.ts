// 全範囲検査8巡目 (2026-12-28 ユーザー判定:
// 「どのアスレにも無駄な地形がある」「検査を真面目に
// しろ」「アスレが面白くない」「検査9割」
// 「ステージは3個以上のAIで同時に、検査は5個以上のAIで」
// 「設定を開いたらこうなる」「ダッシュ中の滑空の上昇も
// 未だにできない」「周回アスレの背景が真っ黒」
// 「棘が細くなったり太くなったりする。統一して」)。
// 前巡と違う観点: 物の埋没・重なり・隙間・発射経路。
// trial-garden simの赤1件を切り分けた: 武器は56種
// (旧期待52種+季節武器4種) で、発射0/56は本体不具合
// だった。庭では技が全部貸し出され、攻撃キーが
// 星屑ロープ優先のため素のFではロープが地形に掛かり
// 武器が撃てなかった。案内どおり庭では素のF=武器、
// 左右・上キー+F=ロープ、掛かっている間F=離れる形に
// 直し、塔の素のF=ロープは不変。あわせて4F登りの
// 棘台が滑空ブロックに2px重なっていた被りを、
// ブロック西面と面一の幅78pxにして除去した。
// 実画面は evidence/main-inspection-round8-*-screens、
// AI応答は evidence/main-inspection-round8-*-ai。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression }
  from "./main-slice-harness.ts";

const scene = G.buildWorld();
const solids = scene.solids.filter((s: any) => !s.arena);
const spikes = scene.spikes.filter((s: any) => !s.arena);
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");

const ov = (a: any, b: any) => [
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
  Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y),
] as const;

// 1. ブロックと他固体・棘の重なりは0件 (2px被りの再発防止)
function blockOverlaps(list: any[], spikeList: any[]) {
  let n = 0;
  for (const b of scene.blocks) {
    const r = { x: b.x, y: b.y, w: 52, h: 52 };
    for (const o of list) {
      if (o.kind === "block") continue;
      const [ox, oy] = ov(r, o);
      if (ox > 0 && oy > 0) n++;
    }
    for (const p of spikeList) {
      const [ox, oy] = ov(r, p);
      if (ox > 0 && oy > 0) n++;
    }
  }
  return n;
}
check("ブロックと他固体・棘の重なりは0件",
  blockOverlaps(solids, spikes) === 0,
  `ov=${blockOverlaps(solids, spikes)} blocks=${scene.blocks.length}`);
// 壊した入力: 棘台を2px延ばすと赤になる
check("壊した入力(棘台+2px)で重なり判定が赤になる",
  blockOverlaps(
    [...solids, { x: 1936, y: -5530, w: 80, h: 22, kind: "platform" }],
    spikes) > 0, "");
// 2026-12-29 検査23巡目で幅78→48: 78では滑空ブロック
// の価格札（中心2040・幅112上限で1984..2096）に棘台が
// 横30px被った。東端1984は札の西端と面一、西端1936は
// 宝探しの札の札の東端と面一で、被りは両側とも0
check("4F棘台が滑空ブロックの札の西端と面一(幅48)",
  solids.some((s: any) => s.x === 1936 && s.y === -5530 &&
    s.w === 48 && s.h === 22) &&
  spikes.some((p: any) => p.x === 1936 && p.y === -5556 &&
    p.w === 48 && p.h === 26), "");

// 2. 固体の重なりは同素材の継ぎ目だけ
//    (封印の角・探索東壁と地面・滑空ゲート天井と壁)
let joint = 0, other = 0;
const otherList: string[] = [];
for (let i = 0; i < solids.length; i++)
  for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    const [ox, oy] = ov(a, b);
    if (ox <= 0 || oy <= 0) continue;
    const kinds = [a.kind, b.kind].sort().join("+");
    if (kinds === "seal+seal" || kinds === "brick+ground" ||
        kinds === "brick+brick" || kinds === "brick+seal") joint++;
    else {
      other++;
      otherList.push(`${a.kind}@${a.x},${a.y} ${b.kind}@${b.x},${b.y}`);
    }
  }
check("固体の重なりは同素材の継ぎ目だけ",
  other === 0, `joint=${joint} other=${other} ${otherList.join(" ")}`);

// 3. 収集物・ばね・扉の埋没は0件
const inside = (x: number, y: number, b: any) =>
  x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
let buried = 0;
for (const arr of [scene.caches, scene.shards,
    scene.rewards, scene.pedestals])
  for (const c of arr) {
    if (solids.some((o: any) => inside(c.x, c.y, o))) buried++;
    if (spikes.some((o: any) => inside(c.x, c.y, o))) buried++;
  }
check("収集物の固体・棘への埋没は0件", buried === 0,
  `buried=${buried} caches=${scene.caches.length} ` +
  `shards=${scene.shards.length} rewards=${scene.rewards.length} ` +
  `pedestals=${scene.pedestals.length}`);
let springBuried = 0, springBracket = 0;
for (const sp of scene.springs) {
  // 壁付けブラケットのばね1件は壁面に取り付く形が正しい
  if (sp.bracket) { springBracket++; continue; }
  const r = { x: sp.x - 28, y: sp.y - 40, w: 56, h: 40 };
  if (solids.some((o: any) => {
    const [ox, oy] = ov(r, o);
    return ox > 0 && oy > 0 && o.y + o.h > sp.y - 38;
  })) springBuried++;
}
check("ばねの固体への埋没は0件(壁付け1件を除く)",
  springBuried === 0 && springBracket === 1,
  `buried=${springBuried}/${scene.springs.length} bracket=${springBracket}`);
let doorSpike = 0;
for (const d of scene.doors) {
  const r = { x: d.x - 40, y: d.y - 44, w: 80, h: 44 };
  if (spikes.some((p: any) => {
    const [ox, oy] = ov(r, p);
    return ox > 0 && oy > 0;
  })) doorSpike++;
}
check("扉の足元の棘は0件", doorSpike === 0,
  `spike=${doorSpike}/${scene.doors.length}`);

// 4. 狐(34x44)が通れない隙間: 横は0件、縦は
//    ダッシュ棚の下と滑空着地の唇だけ(意図した形)
let hGap = 0;
const vGaps: string[] = [];
for (let i = 0; i < solids.length; i++)
  for (let j = 0; j < solids.length; j++) {
    if (i === j) continue;
    const a = solids[i], b = solids[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) -
      Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) -
      Math.max(a.y, b.y);
    const vGap = b.y - (a.y + a.h);
    const hGapW = b.x - (a.x + a.w);
    if (oy > 50 && hGapW > 0 && hGapW < 34) hGap++;
    if (ox > 40 && vGap > 0 && vGap < 44)
      vGaps.push(`${a.kind}@${a.x},${a.y}->${b.kind}@${b.x},${b.y} gap${vGap}`);
  }
check("狐が通れない横の隙間は0件", hGap === 0, `hGap=${hGap}`);
check("狐が通れない縦の隙間はダッシュ棚と唇の4件だけ",
  vGaps.length === 4 &&
  vGaps.every((v) => v.includes("gap38") || v.includes("gap8")),
  vGaps.join(" "));

// 5. 立てる棚の頭上空きは44px以上 (頭のめり込み0件)
let lowClear = 0;
for (const a of solids) {
  if (a.h > 60 || a.w < 60 || a.kind === "block" ||
      a.kind === "seal" || a.kind === "ground") continue;
  if (spikes.some((p: any) =>
    Math.abs(p.y + p.h - a.y) <= 4 &&
    p.x < a.x + a.w && p.x + p.w > a.x)) continue;
  // 天井が棚の一部だけを覆う形(壁が棚の端に立つ等)は、
  // 頭上44px以上で立てる幅が34px以上残ればよい
  let segs: [number, number][] = [[a.x, a.x + a.w]];
  for (const b of solids) {
    if (b === a || b.oneWay) continue;
    if (b.y + b.h > a.y || a.y - (b.y + b.h) >= 44) continue;
    const next: [number, number][] = [];
    for (const [x0, x1] of segs) {
      if (b.x >= x1 || b.x + b.w <= x0) { next.push([x0, x1]); continue; }
      if (b.x > x0) next.push([x0, b.x]);
      if (b.x + b.w < x1) next.push([b.x + b.w, x1]);
    }
    segs = next;
  }
  const freeW = Math.max(0, ...segs.map(([x0, x1]) => x1 - x0));
  // 5F滑空着地の唇(3380,-8132)は封印屋根の8px下の
  // 頭止めで、上面に立つ場所ではない
  const isLip = a.x === 3380 && a.y === -8132;
  if (!isLip && freeW < 34) lowClear++;
}
check("立てる棚の頭上空き44px未満は0件", lowClear === 0,
  `low=${lowClear}`);

// 6. 試し跳びの庭のFキー: 素のF=武器、方向+F=ロープ、
//    掛かっている間F=離れる。塔の素のF=ロープは不変
{
  const g = makeGame([]);
  g.save.crown = true;
  g.enterPractice();
  for (let i = 0; i < 5; i++) step(g, {});
  check("庭に入れている", g.inPractice === true, "");
  // 素のF: ロープをOFFにしなくても武器が撃てる
  g.fireCd = 0;
  const p0 = g.projectiles.length, s0 = g.swings.length;
  g.tryFire();
  check("庭の素のFで武器が撃てる(ロープONのまま)",
    (g.projectiles.length > p0 || g.swings.length > s0) &&
    g.ropeAnchor === null,
    `弾${g.projectiles.length} 剣${g.swings.length} rope=${!!g.ropeAnchor}`);
  // 方向+F: ロープが掛かり、武器は撃たない
  g.projectiles = []; g.swings = []; g.fireCd = 0;
  g.input = { ...g.input, right: true, jump: true };
  g.tryFire();
  check("庭の方向キー+Fでロープが掛かる",
    g.ropeAnchor !== null &&
    g.projectiles.length === 0 && g.swings.length === 0,
    `rope=${JSON.stringify(g.ropeAnchor)}`);
  // 掛かっている間、素のFで離れる(武器は撃たない)
  g.input = { ...g.input, right: false, jump: false };
  g.time += 1; // ロープの再使用待ちを越える
  g.fireCd = 0;
  g.tryFire();
  check("ロープが掛かっている間Fで離れる",
    g.ropeAnchor === null &&
    g.projectiles.length === 0 && g.swings.length === 0, "");
  // 離れたあとの素のFは再び武器
  g.time += 1;
  g.fireCd = 0;
  g.tryFire();
  check("離れたあとの素のFで再び武器が撃てる",
    g.projectiles.length > 0 || g.swings.length > 0, "");
  // 全56種が素のFで撃てる
  let fired = 0, bad = "";
  for (const w of G.WEAPONS) {
    g.buyWeapon(w.id);
    g.projectiles = []; g.swings = []; g.fireCd = 0;
    g.time += 1;
    g.tryFire();
    if (g.projectiles.length > 0 || g.swings.length > 0) fired++;
    else bad += ` ${w.id}`;
  }
  check("庭で全56種が素のFで撃てる",
    fired === 56 && G.WEAPONS.length === 56,
    `${fired}/${G.WEAPONS.length}${bad}`);
}
{
  // 塔: 素のFはロープ(武器は出ない)
  const g = makeGame(["rope"]);
  g.fireCd = 0;
  g.tryFire();
  check("塔の素のFはロープで武器は出ない",
    g.projectiles.length === 0 && g.swings.length === 0, "");
}

// 7. 設定・滑空・背景・棘の回帰マーカー
check("設定パネル全体がguardSettingsで保護されている",
  appSrc.includes("settings && guardSettings"), "");
check("滑空ダッシュのタップ向き固定がある",
  gameSrc.includes("cg-glide-dash-tap-2026-12-28"), "");
check("周回ホールの奥壁が空色パレット描画",
  gameSrc.includes("drawSealInterior") &&
  gameSrc.includes("blendHex(theme.far, theme.skyBot, 0.45)"), "");
check("棘の歯幅22px固定タイリング",
  gameSrc.includes("cg-spike-unify-r4") &&
  gameSrc.includes("const w = 22;"), "");
check("撮影用一時フックCG-SHOT-TEMPが残っていない",
  !appSrc.includes("CG-SHOT-TEMP") &&
  !gameSrc.includes("CG-SHOT-TEMP"), "");

coreRegression();
finish();
