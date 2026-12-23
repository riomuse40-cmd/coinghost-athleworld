// 作り直しスライス0+A (2026-12-23, SPEC-2026-12-23.2):
// エモート購入が画面に反映される / 遊び・ギャンブル中は買えない /
// ダッシュ+ジャンプ急上昇と滑空ダッシュ上下 / 骨格の個体差 /
// 攻撃・被弾・勝利・あおりモーション / ロッカー表示=着用姿 /
// 機能一覧の前後照合（消えた入口0件）。
import { readFileSync } from "node:fs";
import {
  G, check, finish, makeGame, step, place, coreRegression, ALL_TECHS,
} from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

// ---- スライス0: エモート購入（所持金が巨大でも画面へ反映） ----
{
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = 1e25; // 価格を引いても double が動かない所持金
  let lastHud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { lastHud = h; } };
  g.emitHud();
  const first = G.EMOTE_SHOP[0];
  check("エモート購入できる", g.buyEmote(first.id) === true, first.name);
  check("購入がHUDへ反映される（巨大所持金でも）",
    !!lastHud && lastHud.ownedEmotes.includes(first.id),
    `owned=${JSON.stringify(lastHud?.ownedEmotes)}`);
  check("5枠へ自動で入る",
    g.save.emoteSlots.includes(first.id) &&
    !!lastHud && lastHud.emoteSlots.includes(first.id),
    JSON.stringify(g.save.emoteSlots));
  const second = G.EMOTE_SHOP[1];
  g.buyEmote(second.id);
  check("枠の付け替えがHUDへ反映される",
    g.setEmoteSlot(4, second.id) === true &&
    !!lastHud && lastHud.emoteSlots[4] === second.id,
    JSON.stringify(lastHud?.emoteSlots));
  g.emoteT = 99;
  check("G発動できる", g.playEmoteById(second.id) === true, second.name);
}

// ---- スライス0: 遊び・ギャンブル中は買えない ----
{
  const g = makeGame([]);
  g.save.shopUnlockedEver = true;
  g.save.cleared = [1, 2];
  g.save.coins = 999_000_000;
  check("購入ブロックの入口がある",
    typeof g.setPurchaseBlocked === "function", "");
  if (typeof g.setPurchaseBlocked === "function") {
    g.setPurchaseBlocked(true);
    const before = g.purse();
    const emoteOk = g.buyEmote(G.EMOTE_SHOP[0].id);
    const skin = G.SKINS.find((s: any) => s.price > 0);
    const skinOk = g.buySkin(skin.id);
    check("遊び・ギャンブル中はエモートもキャラも買えない",
      emoteOk === false && skinOk === false && g.purse() === before,
      `emote=${emoteOk} skin=${skinOk}`);
    g.setPurchaseBlocked(false);
    check("戻れば買える", g.buyEmote(G.EMOTE_SHOP[0].id) === true, "");
  }
  check("App側でも遊び・ギャンブル中のショップ開放を止める",
    /playOpen \|\| gambleOpen/.test(app) &&
    app.includes("setPurchaseBlocked"), "");
}

// ---- スライス0: ダッシュ+ジャンプ同時押し急上昇 ----
function jumpHeight(script: (f: number) => any, techs = ALL_TECHS) {
  const g = makeGame(techs);
  const floorY = 700;
  place(g, 3360 + 10000, floorY, 0);
  g.grounded = true;
  let maxAlt = 0;
  for (let f = 0; f < 60; f++) {
    step(g, { right: true, ...script(f) });
    maxAlt = Math.max(maxAlt, floorY - (g.py + 44));
  }
  return maxAlt;
}
{
  const plain = jumpHeight((f) => ({ jump: f < 30 }));
  const dashJump = jumpHeight((f) => ({ jump: f < 30, dash: f === 0 }));
  check("ダッシュ+ジャンプ同時押しで急上昇する",
    dashJump > plain * 1.18,
    `通常${plain.toFixed(0)}px 同時押し${dashJump.toFixed(0)}px`);
  check("急上昇でも二段ジャンプの壁（300px）を越えない",
    dashJump < 300, `${dashJump.toFixed(0)}px`);
  const noDash = jumpHeight(
    (f) => ({ jump: f < 30, dash: f === 0 }),
    ["double", "triple", "glide", "wallkick"]);
  check("ダッシュなしでは急上昇しない",
    noDash < plain * 1.1, `${noDash.toFixed(0)}px`);
}

// ---- スライス0: 滑空ダッシュの上下 ----
{
  const g = makeGame(ALL_TECHS);
  const floorY = 700;
  place(g, 3360 + 10000, floorY, 1500);
  g.airJumps = g.airJumpMax;
  g.vy = 500;
  for (let f = 0; f < 30 && !g.gliding; f++)
    step(g, { right: true, jump: f === 2 });
  for (let f = 0; f < 55; f++) step(g, { right: true, down: true });
  let minVy = 0;
  for (let f = 0; f < 40; f++) {
    step(g, { right: true, jump: f >= 2, dash: f === 2 });
    minVy = Math.min(minVy, g.vy);
  }
  check("滑空ダッシュの上昇が速い", minVy < -1350,
    `最高上昇速度${minVy.toFixed(0)}px/s`);
  const g2 = makeGame(ALL_TECHS);
  place(g2, 3360 + 10000, floorY, 1500);
  g2.airJumps = g2.airJumpMax;
  g2.vy = 500;
  for (let f = 0; f < 30 && !g2.gliding; f++)
    step(g2, { right: true, jump: f === 2 });
  for (let f = 0; f < 45; f++) step(g2, { right: true });
  let maxVy = 0;
  for (let f = 0; f < 40; f++) {
    step(g2, { right: true, down: f >= 2, dash: f === 2 });
    maxVy = Math.max(maxVy, g2.vy);
  }
  check("滑空ダッシュの下降が速い", maxVy > 1400,
    `最高下降速度${maxVy.toFixed(0)}px/s`);
}

// ---- スライスA: 骨格の個体差（キャラ・ペット） ----
{
  check("骨格プロファイルがある", typeof G.skeletonOf === "function", "");
  if (typeof G.skeletonOf === "function") {
    const tuples = G.SKINS.map((s: any) => {
      const k = G.skeletonOf(s.id);
      return [k.head, k.bodyW, k.bodyH, k.leg, k.arm, k.lean, k.neck]
        .map((v: number) => v.toFixed(3)).join("/");
    });
    check("キャラごとに骨格が違う",
      new Set(tuples).size === tuples.length,
      `${new Set(tuples).size}/${tuples.length}種`);
    const heads = G.SKINS.map((s: any) => G.skeletonOf(s.id).head);
    const legs = G.SKINS.map((s: any) => G.skeletonOf(s.id).leg);
    check("頭身と手足の長さに幅がある",
      Math.max(...heads) - Math.min(...heads) > 0.25 &&
      Math.max(...legs) - Math.min(...legs) > 0.45,
      `頭${Math.min(...heads).toFixed(2)}-${Math.max(...heads).toFixed(2)} 脚${Math.min(...legs).toFixed(2)}-${Math.max(...legs).toFixed(2)}`);
  }
  check("ペット骨格プロファイルがある",
    typeof G.petSkeletonOf === "function", "");
  if (typeof G.petSkeletonOf === "function") {
    const pets = G.PETS.filter((p: any) => p.id !== "none");
    const tuples = pets.map((p: any) => {
      const k = G.petSkeletonOf(p.id);
      return `${k.bodyW.toFixed(3)}/${k.bodyH.toFixed(3)}/${k.lean.toFixed(3)}`;
    });
    check("ペットごとに骨格が違う",
      new Set(tuples).size === tuples.length,
      `${new Set(tuples).size}/${tuples.length}種`);
  }
  const skinNames = G.SKINS.map((s: any) => s.name);
  const petNames = G.PETS.filter((p: any) => p.id !== "none")
    .map((p: any) => p.name);
  check("キャラ名・ペット名が重ならない",
    new Set(skinNames).size === skinNames.length &&
    new Set(petNames).size === petNames.length,
    `キャラ${skinNames.length} ペット${petNames.length}`);
  check("名前が単語一つの手抜きでない",
    skinNames.every((n: string) => n.length >= 4) &&
    petNames.every((n: string) => n.length >= 4),
    skinNames.filter((n: string) => n.length < 4).join(","));
}

// ---- スライスA: モーション（攻撃・被弾・勝利・あおり） ----
{
  for (const kind of ["attack", "hurt", "victory", "taunt"]) {
    const g = makeGame([]);
    g.motionKind = kind;
    g.motionT = 0.05;
    g.grounded = true;
    g.vx = 0;
    check(`モーション「${kind}」の姿勢がある`,
      g.currentPose() === kind, `pose=${g.currentPose()}`);
  }
  check("低グラフィックではモーションを付けない",
    G.poseMotionScale("light") === 0 &&
    G.poseMotionScale("performance") === 0 &&
    G.poseMotionScale("pretty") === 1, "");
  for (const pose of ["idle", "run", "jump", "fall", "dash", "glide",
    "wallkick"]) {
    check(`既存モーション「${pose}」が残る`,
      gameSrc.includes(`"${pose}"`), "");
  }
}

// ---- スライスA: ロッカー表示=着用姿・被りなし ----
{
  check("ロッカーは実際の描画でモデル表示する",
    app.includes("characterDataUrl") &&
    typeof G.characterDataUrl === "function", "");
  check("ロッカーの汎用SVG重ね描きが消えた",
    !app.includes("M28 72 Q50 62 72 72"), "");
  check("装備中が分かる表示がある", app.includes("装備中"), "");
  check("クリスマス帽子・衣装に専用描画がある",
    (gameSrc.match(/seiya-boshi/g) ?? []).length >= 2 &&
    (gameSrc.match(/seiya-seifuku/g) ?? []).length >= 2, "");
  check("クリスマスと書く（聖夜なし）",
    !app.includes("聖夜") && !gameSrc.includes("聖夜"), "");
}

// ---- 機能一覧の前後照合（消えた機能・入口・購入導線0件） ----
{
  const features: [string, boolean][] = [
    ["カート", app.includes("星屑グランプリ")],
    ["決闘", app.includes("決闘場")],
    ["遊び広場", app.includes("遊び広場")],
    ["ギャンブル777倍", app.includes("777で777倍") ||
      gameSrc.includes("777")],
    ["ショップ", app.includes("ショップを開く")],
    ["装備ロッカー", app.includes("装備ロッカーを開く")],
    ["エモート購入導線", app.includes("buyEmote")],
    ["エモート5枠", app.includes("エモート5枠")],
    ["G発動", app.includes("emoteWheel")],
    ["試し跳びの庭", app.includes("試し跳びの庭")],
    ["転生", app.includes("転生")],
    ["案内広場", app.includes("案内広場")],
    ["ミニマップ", app.includes("ミニマップ")],
    ["セーブ3枠", app.includes("スロット") || app.includes("セーブ")],
    ["オンライン", app.includes("オンライン")],
    ["チート", gameSrc.includes("cheatCoins") && app.includes("チート有効中")],
    ["まとめ買い", app.includes("まとめ買い")],
  ];
  for (const [name, ok] of features)
    check(`機能照合: ${name}`, ok, "");
}

coreRegression();
finish();
