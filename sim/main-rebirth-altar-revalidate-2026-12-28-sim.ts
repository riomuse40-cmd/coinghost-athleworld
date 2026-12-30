// 転生・祭壇の再確認 (SPEC-2026-12-24.3): 未開放では転生の
// 入口・文言が画面へ渡らず転生も祭壇も特典も実行できないこと、
// 頂上クリアで開放され星の欠片+20%/個・店/印/レース購入と
// エモートが保持されること、祭壇30,000,000×7/Lv・上限なし・
// +2%/Lv・転生後保持・永久ボーナス加算、転生を重ねても効率が
// 伸び続けることを数値で固定する。壊した入力（未開放での実行、
// 価格・倍率の食い違い、保持漏れ）は赤になる。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame } from "./main-slice-harness.ts";

function hudOf(g: any) {
  let hud: any = null;
  g.cb = { onHud: (h: any) => { hud = h; }, onToast() {},
    onSave() {}, onOffline() {}, onOpenRebirth() {} };
  g.lastHudAt = 0; g.benching = false; g.lastHudKey = "";
  g.emitHud();
  return hud;
}

// ---- 未開放: 入口なし・実行不可（壊した入力が赤） ----
{
  const g = makeGame();
  g.save.lifeEarned = 1e12; // 稼いでいても頂上未クリアなら未開放
  g.save.coins = 1e12;
  const hud = hudOf(g);
  check("未開放: 転生・決闘が画面へ渡らない",
    hud.rebirthUnlocked === false && hud.duelFound === false &&
    hud.rebirthGain === 0,
    `rebirth=${hud.rebirthUnlocked} duel=${hud.duelFound} gain=${hud.rebirthGain}`);
  check("未開放: 転生・祭壇・特典の実行を拒む",
    g.rebirth() === false && g.donateAltar() === false &&
    g.buyRebirthPerk("hoshi") === false &&
    g.save.rebirths === 0 && g.save.altarLv === 0,
    `rebirths=${g.save.rebirths} altarLv=${g.save.altarLv}`);
}

// ---- 開放条件と保持物 ----
function progressed() {
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.save.rebirthUnlockedEver = true;
  g.save.crown = true;
  g.save.summitClears = 1;
  g.save.cleared = [1, 2, 3, 4, 5, 6, 7];
  g.save.shopUnlockedEver = true;
  g.save.ownedSkins = ["akagitsune", "gin"];
  g.save.ownedHats = ["none", "mugi"];
  g.save.ownedEmotes = ["beckon", "ojigi"];
  g.save.equippedEmote = "ojigi";
  g.save.emoteSlots = ["beckon", "ojigi", "", "", ""];
  g.save.seals = { "1": 3, "2": 1 };
  g.save.ownedRaceKarts = ["standard", "hayabusa"];
  g.save.ownedRaceTracks = ["stardust", "sakura"];
  g.save.altarLv = 5;
  g.save.altarDonated = 123456;
  g.save.shards = 10;
  g.save.totalShards = 10;
  g.save.lifeEarned = 12_000_000_000; // sqrt(12e9/1.2e9)=3
  g.save.coins = 1e12;
  return g;
}
{
  const g = progressed();
  const hud = hudOf(g);
  const gain = g.rebirthGain();
  check("開放: 転生入口が出て欠片が集まる",
    hud.rebirthUnlocked === true && gain >= 3,
    `unlocked=${hud.rebirthUnlocked} gain=${gain}`);
  check("欠片+20%/個: 倍率は 1+0.2×累計欠片",
    G.rebirthMultiplier(0) === 1 && G.rebirthMultiplier(1) === 1.2 &&
    Math.abs(G.rebirthMultiplier(10) - 3) < 1e-12 &&
    Math.abs(G.rebirthMultiplier(11) - G.rebirthMultiplier(10) - 0.2) < 1e-12,
    `x0=${G.rebirthMultiplier(0)} x1=${G.rebirthMultiplier(1)} x10=${G.rebirthMultiplier(10)}`);
  const ok = g.rebirth();
  const s = g.save;
  check("転生後: 店・印・レース・エモート・祭壇を保持",
    ok && s.rebirthUnlockedEver === true && s.rebirths === 1 &&
    s.shopUnlockedEver === true &&
    s.ownedSkins.includes("gin") && s.ownedHats.includes("mugi") &&
    s.ownedEmotes.includes("beckon") && s.ownedEmotes.includes("ojigi") &&
    s.equippedEmote === "ojigi" && s.emoteSlots[0] === "beckon" &&
    s.seals["1"] === 3 && s.seals["2"] === 1 &&
    s.ownedRaceKarts.includes("hayabusa") &&
    s.ownedRaceTracks.includes("sakura") &&
    s.altarLv === 5 && s.altarDonated === 123456,
    `emotes=${s.ownedEmotes} altarLv=${s.altarLv} seals=${JSON.stringify(s.seals)}`);
  check("転生後: 欠片が増え倍率が伸びる",
    s.totalShards === 10 + gain && s.shards === 10 + gain &&
    Math.abs(G.rebirthMultiplier(s.totalShards) - (1 + 0.2 * (10 + gain))) < 1e-12,
    `totalShards=${s.totalShards} mul=${G.rebirthMultiplier(s.totalShards)}`);
}

// ---- 祭壇: 価格列・上限なし・+2%/Lv・加算 ----
{
  const prices = [0, 1, 2, 3, 10].map((lv) => G.altarCost(lv));
  check("祭壇価格 30,000,000×7/Lv",
    prices[0] === 30_000_000 && prices[1] === 210_000_000 &&
    prices[2] === 1_470_000_000 && prices[3] === 10_290_000_000 &&
    Math.abs(G.altarCostLog(10) - Math.log10(30_000_000 * 7 ** 10)) < 1e-9,
    `prices=${prices.join(",")}`);
  // 上限なし: 高段階でも価格が定義され続け、買える
  const g = progressed();
  g.save.altarLv = 40;
  g.save.coins = 1e15; g.save.coinExp = 30; // 1e45
  const before = g.save.altarLv;
  const ok = g.donateAltar();
  check("祭壇上限なし: 段階40からも注げる",
    ok && g.save.altarLv === before + 1,
    `altarLv=${before}->${g.save.altarLv}`);
  // +2%/Lv の加算: 祭壇5段+探索なし = 1.10、探索分と足し算
  const g2 = progressed();
  g2.save.exploreRewards = [];
  check("祭壇+2%/Lv・永久ボーナスは加算",
    Math.abs(g2.permanentFindMul() - 1.10) < 1e-12,
    `permanentFindMul(altar5)=${g2.permanentFindMul()}`);
}

// ---- 転生を重ねても効率が伸びる（3周目以降も） ----
{
  let total = 0;
  const muls: number[] = [];
  for (let life = 0; life < 6; life++) {
    const g = progressed();
    g.save.totalShards = total;
    g.save.shards = total;
    g.save.rebirths = life;
    const gain = g.rebirthGain();
    if (!g.rebirth()) break;
    total = g.save.totalShards;
    muls.push(G.rebirthMultiplier(total));
    check(`転生${life + 1}回目: 欠片+${gain}で効率が伸びる`,
      gain > 0 && (life === 0 || muls[life]! > muls[life - 1]!),
      `totalShards=${total} mul=${muls[life]}`);
  }
  check("転生6回でも即終了にならない倍率の伸び",
    muls.length === 6 && muls[5]! > muls[0]!,
    `muls=${muls.map((m) => m.toFixed(2)).join("->")}`);
}

// ---- 文言の数値一致（工房ブロックの条件） ----
{
  const src = readFileSync("client/src/game.ts", "utf8");
  check("条件文が生涯12億枚と一致（旧400万枚なし）",
    src.includes("生涯12億枚で1個") && !src.includes("生涯400万枚"),
    "game.ts text");
}

finish();
