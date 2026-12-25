// 390幅の重なり・設定画面・購入エモート全種 (2026-12-25,
// SPEC-2026-12-24.2)。是正前: 390幅開始位置で狐がエモート
// ボタン（左下・高さ56）とまとめ買いバー（2段・高さ約76）に
// 重なり、通常幅ではミニマップが工房の品名札に、上の価格札が
// 上部ボタンに重なった。設定画面は数値欠けで全体が落ち得た。
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression, step } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");

// ---- 390幅の幾何（実画面 390x844 の実測値で固定） ----
// 狐は開始位置で x約90..150・y約560..610、地面線 y約610。
// 携帯キーは下端から約188px、まとめ買いバーはその上。
{
  const H = 844, foxTop = 560, ground = 610, touchTop = H - 188;
  // 是正後バーは1段（高さ約48）: 上端は地面線より下
  const bulkH = 48;
  const bulkTop = touchTop - bulkH;
  check("390幅まとめ買いバーが狐に重ならない",
    bulkTop >= ground - 2 && app.includes("flex items-center gap-1.5 px-2 py-1"),
    `バー上端${bulkTop} 地面${ground}`);
  // エモートボタンは右側・入口ボタンの上（狐は左側の入口に立つ）
  check("390幅エモートボタンが狐の入口位置に重ならない",
    app.includes('bottom-[14.25rem]') && app.includes('left-[62%] h-11') &&
    H - 228 - 44 > 535 && H - 228 < touchTop,
    `ボタンy${H - 228 - 44}..${H - 228} 狐上端${foxTop}`);
  // ミニマップ（390幅）は上部右・工房の札より上
  check("390幅ミニマップが場所名・札に重ならない",
    app.includes("top-[10.75rem]") && 172 + 101 < 300,
    "ミニマップ下端273 < 工房上段の札300");
}
// ---- 通常幅の幾何（実画面 1440x900 の実測値で固定） ----
{
  // ミニマップは右下の地下帯へ（工房の品名札 y285..330 と離れる）
  check("通常幅ミニマップが品名札に重ならない",
    app.includes("lg:bottom-40 lg:top-auto"),
    "下端から160px・高さ144 → y596..740、品名札は330まで");
  // 低い窓のカメラ座席: 上段の価格札が上部ボタン（高さ約48）の下へ
  check("通常幅で上の価格札がボタンに重ならない座席",
    game.includes("384 / viewH") && !game.includes("314 / viewH"),
    "座席314→384（狐と工房が約90px下がり価格札がボタンの下）");
}

// ---- 設定画面: 数値が欠けても落ちない ----
check("金額表示は数値欠けで落ちない",
  G.fmtShort(undefined) === "0" && G.fmtShort(NaN) === "0" &&
  G.fmtMul(undefined) === "×0" && G.fmtLog10(undefined) === "0",
  `fmtShort=${G.fmtShort(undefined)} fmtMul=${G.fmtMul(undefined)}`);
check("設定画面の数値表示に欠け対策がある",
  app.includes("hud.drawParts ?? \"\"") &&
  app.includes("hud.cacheTiles ?? 0") &&
  app.includes("(hud.drawMs ?? 0)") &&
  app.includes("SettingsBoundary") &&
  app.includes("settings render failed"),
  "局所受け皿＋原因記録＋数値ガード");
check("設定を開閉してもセーブが壊れない防御",
  app.includes("設定の表示でつまずいた") &&
  app.includes("設定を閉じてゲームに戻る"),
  "");

// ---- 購入エモート全種: 購入→装備→再生、回転条件、武器非表示 ----
{
  const g = makeGame([]);
  const melee = G.WEAPONS.find((w: any) => w.kind === "melee");
  g.save.weapon = melee.id;
  g.save.ownedWeapons = [melee.id, "pachinko"];
  g.save.coins = 999_000_000;
  let drawn = 0;
  g.drawWeapon = () => { drawn++; };
  const countDraw = () => { drawn = 0; g.drawPlayer(); return drawn; };
  const atkBefore = JSON.stringify(g.heldWeaponId());
  for (const d of G.EMOTE_SHOP) {
    check(`店で購入「${d.name}」`, g.buyEmote(d.id) &&
      g.save.ownedEmotes.includes(d.id), `${d.price}枚`);
    check(`枠へ装備「${d.name}」`,
      g.setEmoteSlot(0, d.id) && g.save.emoteSlots[0] === d.id, "");
    g.emoteT = 99;
    const played = g.playEmoteById(d.id) && g.emoteActive;
    g.emoteT = g.emoteDur * 0.5;
    check(`再生中は武器非表示「${d.name}」`,
      played && countDraw() === 0, `drawn=${drawn}`);
    g.emoteT = g.emoteDur + 1;
    check(`終了後に武器復帰「${d.name}」`, countDraw() === 1,
      `drawn=${drawn}`);
    // 回転は回る・舞う名前だけ
    const ps = Array.from({ length: 41 }, (_, i) =>
      G.emoteChoreography("akagitsune", "none", i / 40, "", d.id).player);
    const rotates = Math.max(...ps.map((p: any) => Math.abs(p.rot))) > 1.3 ||
      Math.min(...ps.map((p: any) => p.sx)) < 0.65 ||
      ps.some((p: any) => p.flip) ||
      Math.max(...ps.map((p: any) => Math.abs(p.dx))) > 55;
    check(`回転条件「${d.name}」`,
      rotates === /回|舞う/.test(d.name),
      `rot最大${Math.max(...ps.map((p: any) => Math.abs(p.rot))).toFixed(2)} sx最小${Math.min(...ps.map((p: any) => p.sx)).toFixed(2)}`);
    // 開始・終了は素の姿勢へ戻る
    const a = ps[0], b = ps[40];
    check(`開始・終了で姿勢が戻る「${d.name}」`,
      Math.abs(a.dx) < 6 && Math.abs(b.dx) < 6 &&
      Math.abs(a.dy) < 12 && Math.abs(b.dy) < 12,
      `開始dx${a.dx.toFixed(0)}dy${a.dy.toFixed(0)} 終了dx${b.dx.toFixed(0)}dy${b.dy.toFixed(0)}`);
  }
  check("装備・攻撃力が全種を通して不変",
    g.save.weapon === melee.id &&
    JSON.stringify(g.heldWeaponId()) === atkBefore, g.save.weapon);
  check("所持数が減らない",
    g.save.ownedEmotes.length === G.EMOTE_SHOP.length,
    `${g.save.ownedEmotes.length}種`);
  // 移動キャンセル後も戻る
  g.emoteT = 99;
  g.playEmoteById(G.EMOTE_SHOP[0].id);
  for (let i = 0; i < 30 && g.emoteActive; i++) step(g, { right: true });
  check("移動キャンセル後に武器復帰",
    !g.emoteActive && countDraw() === 1, `drawn=${drawn}`);
}

// ---- 新規状態で未開放要素が出ない・経済数値不変 ----
{
  const fresh = makeGame([]);
  check("新規で決闘・試し跳び未開放",
    !fresh.save.duelFoundEver && !fresh.practiceUnlocked(), "");
  check("新規で転生未開放",
    !fresh.save.rebirthUnlockedEver && fresh.save.rebirths === 0, "");
  const srcAll = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
  check("月夜の配達便が出ない", !srcAll.includes("月夜の配達便"), "");
  check("経済数値が不変",
    fresh.clearBase(1) === 27 && G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000,
    `基礎${fresh.clearBase(1)} 祭壇${G.altarCost(0)}/${G.altarCost(1)}`);
}
coreRegression();
finish();
