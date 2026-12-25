// 試し跳びの庭便利化・エモート真面目化・カート高画質設定と
// MT/SMT/UMT火花 (2026-12-24, SPEC-2026-12-24.2):
// 庭は入って2手以内で全武器・技入切・各練習場所・帰還へ
// 届き、未開放では何も出ない。エモート名は真面目で普通の
// 言葉、モーションは名前どおりで互いに区別でき、買えて
// 5枠へ入れてG選択盤から出せる。カート画質は設定から
// 選べて保存され、最高は4K相当（3840x2160画素）の描画
// 解像度で固定（落とさない）、軽量側は軽いまま。火花は
// 段階ごとに色・大きさ・量が違い、軽量側でも出る。
// 隠し技SJ/JAの説明・誘導は出さない。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");
const raceSrc = readFileSync("client/src/race.ts", "utf8");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");
const R: any = await import("../client/src/race.ts");

function hudOf(g: any) {
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = 0; g.lastHudKey = "";
  g.emitHud();
  return hud;
}

// ---------- 試し跳びの庭: 手数 ----------
{
  const fresh = makeGame([]);
  check("未開放では庭へ入れない",
    fresh.practiceUnlocked() === false &&
    (fresh.enterPractice(), fresh.inPractice === false), "");
  check("庭のパネルは庭の中だけで描く",
    app.includes("hud?.inPractice && practicePanel") &&
    app.includes("aria-label=\"試し跳びの庭の武器と技と場所を開く\""), "");

  const g = makeGame([]);
  g.save.crown = true;
  const coins0 = g.purse();
  g.enterPractice();
  check("入ってすぐ的が見える入口に立つ",
    g.inPractice === true && Math.abs(g.px - 300) < 60, `x=${Math.round(g.px)}`);

  // 武器: 一覧から1手で任意の武器（末尾の武器でも巡回不要）
  const last = G.WEAPONS[G.WEAPONS.length - 1];
  const okW = g.trialEquipWeapon(last.id);
  check("任意の武器へ1手で試し使い",
    okW === true && g.trialWeapon === last.id && g.purse() === coins0 &&
    !g.save.ownedWeapons.includes(last.id), last.name);
  check("武器一覧は全武器を庭パネルに出す",
    app.includes("WEAPONS.map") && app.includes("trialEquipWeapon"), "");

  // 技: 庭では全部使えて、入切もその場で1手
  const hud = hudOf(g);
  check("庭では全技が使える表示",
    hud.abilities.every((a: any) => a.owned === true),
    hud.abilities.map((a: any) => `${a.id}:${a.owned}`).join(","));
  const before = g.techOn("dash");
  g.toggleTech("dash");
  check("技の入切が庭で効く", g.techOn("dash") === !before, "");
  g.toggleTech("dash");
  check("技の入切を戻せる", g.techOn("dash") === before, "");
  check("技チップは庭パネルにある",
    app.includes("庭で試す技") && app.includes("toggleTech"), "");

  // 場所: 各練習場所へ1手で移動でき、名前と試す内容が分かる
  const zones = G.PRACTICE_ZONES ?? [];
  check("練習場所の一覧がある", zones.length >= 5,
    zones.map((z: any) => z.name).join("・"));
  for (const z of zones) {
    const ok = typeof g.warpPracticeZone === "function" &&
      g.warpPracticeZone(z.id) === true;
    check(`場所「${z.name}」へ1手で移動`,
      ok && g.inPractice === true &&
      Math.abs(g.px - z.x) < 80, `x=${Math.round(g.px)}`);
    check(`場所「${z.name}」に試す内容の説明`,
      typeof z.desc === "string" && z.desc.length >= 6, z.desc ?? "");
  }
  check("知らない場所へは移動しない",
    typeof g.warpPracticeZone === "function" &&
    g.warpPracticeZone("nai-basho") === false, "");

  // 帰還: 入口へ1手、集いの広間へ1手
  g.resetPractice();
  check("入口へ1手で戻る", Math.abs(g.px - 300) < 60 && g.inPractice, "");
  g.returnToWorkshop();
  check("集いの広間へ1手で戻り庭の状態が残らない",
    g.inPractice === false, "");
  g.enterPractice();
  g.returnToStage1();
  check("1ステージへ戻っても庭の状態が残らない",
    g.inPractice === false, "");
  check("帰還ボタンは庭パネルにある",
    app.includes("集いの広間へ戻る") && app.includes("庭の入口へ戻る"), "");
  // 的の距離表示（試す対象の分かりやすさ）
  check("的には入口からの距離が出る",
    gameSrc.includes("メートル先の的"), "");
}

// ---------- エモート真面目化 ----------
{
  const banned = ["どや", "フィナーレ", "ワルツ", "スピン", "星座", "銀河",
    "流星", "花火踊り", "星跳び", "バックフリップ", "カービング",
    "チェッカーフラッグ", "ハート", "♥", "❤"];
  for (const d of G.EMOTE_SHOP) {
    check(`エモート名「${d.name}」は真面目で普通の言葉`,
      !banned.some((b) => d.name.includes(b)) &&
      !/[A-Za-z]/.test(d.name), d.desc);
  }
  // あいさつ名（キャラ×ペット）にもふざけた名前・英語が残らない
  let greetBad = "";
  for (const sk of G.SKINS) for (const pt of G.PETS) {
    const n = G.emoteFor(sk.id, pt.id).name;
    if (banned.some((b) => n.includes(b)) || /[A-Za-z]/.test(n))
      greetBad = n;
  }
  check("あいさつ名にもふざけた名前・ローマ字が残らない",
    greetBad === "", greetBad);

  // モーション区別: 全購入エモートの軌跡が互いに十分違う
  const sig = (id: string) => {
    const pts: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const f = G.emoteChoreography("akagitsune", "none", i / 20, "", id);
      pts.push(f.player.dx, f.player.dy, f.player.rot * 40,
        (f.player.sx - 1) * 100, (f.player.sy - 1) * 100);
    }
    return pts;
  };
  const ids = G.EMOTE_SHOP.map((d: any) => d.id);
  let minDist = Infinity; let pair = "";
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const a = sig(ids[i]), b = sig(ids[j]);
      let s = 0;
      for (let k = 0; k < a.length; k++) s += (a[k] - b[k]) ** 2;
      const d = Math.sqrt(s / a.length);
      if (d < minDist) { minDist = d; pair = `${ids[i]} vs ${ids[j]}`; }
    }
  check("全エモートのモーションが互いに区別できる",
    minDist >= 14, `最小距離${minDist.toFixed(1)} ${pair}`);

  // 名前と動きの一致（代表例を数値で）
  const peak = (id: string, fn: (p: any) => number) => {
    let m = -Infinity;
    for (let i = 0; i <= 40; i++)
      m = Math.max(m, fn(G.emoteChoreography(
        "akagitsune", "none", i / 40, "", id).player));
    return m;
  };
  check("おじぎは深く頭を下げる（回転が大きく跳ばない）",
    peak("ojigi", (p) => p.rot) > 0.8 &&
    peak("ojigi", (p) => -p.dy) < 20, "");
  // その場で回るは縦軸回転 (2026-12-25): sxが細くなって反転し、
  // 後ろ回転（rotの大回転）はしない
  check("その場回転は回り続けて横へ動かない",
    peak("kurukuru", (p) => -p.sx) > -0.35 &&
    peak("kurukuru", (p) => Math.abs(p.rot)) < 0.4 &&
    peak("kurukuru", (p) => Math.abs(p.dx)) < 12, "");
  check("手招きは前へ出て跳ばない",
    peak("beckon", (p) => p.dx) > 25 &&
    peak("beckon", (p) => -p.dy) < 16, "");
  check("高く跳ぶは大きく跳ね上がる",
    peak("doya-hop", (p) => -p.dy) > 70, "");

  // 買えて・5枠へ入れて・G選択盤から出せる
  const g = makeGame([]);
  g.save.coins = 100_000_000;
  const first5 = ids.slice(0, 5);
  for (const id of first5) g.buyEmote(id);
  check("エモートが買える",
    first5.every((id: string) => g.save.ownedEmotes.includes(id)),
    g.save.ownedEmotes.join(","));
  first5.forEach((id: string, i: number) => g.setEmoteSlot(i, id));
  check("5枠へ装備できる",
    g.save.emoteSlots.join(",") === first5.join(","),
    g.save.emoteSlots.join(","));
  const hud = hudOf(g);
  check("装備がHUDへ出る（G選択盤の材料）",
    hud.emoteSlots.join(",") === first5.join(","), "");
  g.playEmoteById(first5[0]);
  check("選んだエモートが発動する", g.emoteVariant === first5[0], "");
  check("G選択盤は装備枠だけを出す",
    app.includes("emoteSlots") && app.includes("playEmoteById"), "");
}

// ---------- カート高画質設定 ----------
{
  check("カート画質の描画計画がある",
    typeof R.kartRenderPlan === "function", "");
  if (typeof R.kartRenderPlan === "function") {
    const plan = R.kartRenderPlan;
    // 最高: 1920x1080の窓でも4K相当（3840x2160画素）で固定
    const max = plan("max4k", "normal", 1920, 1080, 1, false);
    check("最高は4K相当の画素数",
      Math.abs(max.width * max.height - 3840 * 2160) <
        3840 * 2160 * 0.03,
      `${max.width}x${max.height}`);
    check("最高は解像度を落とさない（自動調整なし）",
      max.adaptive === false && max.quality === "pretty", "");
    // 高画質: 2560x1440相当
    const high = plan("high", "normal", 1920, 1080, 1, false);
    check("高画質は2560x1440相当で固定",
      Math.abs(high.width * high.height - 2560 * 1440) <
        2560 * 1440 * 0.03 && high.adaptive === false,
      `${high.width}x${high.height}`);
    // 4Kの窓では等倍以上（落とさない）
    const native = plan("max4k", "normal", 3840, 2160, 1, false);
    check("4Kの窓では等倍で描く",
      native.width >= 3840 && native.height >= 2160,
      `${native.width}x${native.height}`);
    // 軽量側は軽いまま（弱い端末でも画素予算が小さい）
    const light = plan("light", "pretty", 1920, 1080, 1, true);
    check("軽量は全体がきれいMAXでも軽い",
      light.quality === "light" &&
      light.width * light.height <= 900_000,
      `${light.width}x${light.height} ${light.quality}`);
    // 全体設定に従う: きれいMAXなら落とさない、軽量なら軽い
    const followPretty = plan("follow", "pretty", 1920, 1080, 1, false);
    const followLight = plan("follow", "light", 1920, 1080, 1, true);
    check("全体設定に従う（きれいMAXは固定・軽量は軽い）",
      followPretty.adaptive === false &&
      followLight.width * followLight.height <= 900_000,
      `${followPretty.width}x${followPretty.height} / ` +
      `${followLight.width}x${followLight.height}`);
  }
  // 保存: 新キーだけ追加、既存セーブは既定値で読める
  const g = makeGame([]);
  check("既定は全体設定に従う", g.save.kartQuality === "follow",
    String(g.save.kartQuality));
  g.setKartQuality("max4k");
  check("設定が保存対象になる", g.save.kartQuality === "max4k", "");
  const hud = hudOf(g);
  check("設定がHUDへ出る", hud.kartQuality === "max4k", "");
  const old = G.defaultSave();
  delete old.kartQuality;
  const loaded = G.normalizeSave(JSON.parse(JSON.stringify(old)));
  check("旧セーブ（キーなし）も読める",
    loaded.kartQuality === "follow", String(loaded.kartQuality));
  const bad = G.normalizeSave({ ...G.defaultSave(), kartQuality: "ultra" });
  check("知らない値は既定へ戻る", bad.kartQuality === "follow", "");
  check("設定画面にカート画質の選択がある",
    app.includes("カートの画質") && app.includes("setKartQuality") &&
    app.includes("3840"), "");
  check("カート画面が設定を反映する",
    raceUiSrc.includes("kartQuality") &&
    raceUiSrc.includes("kartRenderPlan"), "");
}

// ---------- MT/SMT/UMT火花 ----------
{
  check("火花の段階定義がある",
    typeof R.driftSparkStyle === "function", "");
  if (typeof R.driftSparkStyle === "function") {
    const s1 = R.driftSparkStyle(1);
    const s2 = R.driftSparkStyle(2);
    const s3 = R.driftSparkStyle(3);
    check("段階ごとに色が違う",
      new Set([s1.color, s2.color, s3.color]).size === 3,
      `${s1.color} ${s2.color} ${s3.color}`);
    check("段階が上がるほど大きく多い",
      s1.size < s2.size && s2.size < s3.size &&
      s1.count < s2.count && s2.count < s3.count,
      `${s1.size}/${s1.count} ${s2.size}/${s2.count} ${s3.size}/${s3.count}`);
  }
  check("3Dで火花を段階定義から出す",
    race3dSrc.includes("driftSparkStyle"), "");
  check("2Dでも火花を段階定義から出す",
    raceSrc.includes("driftSparkStyle"), "");
  check("パフォーマンスでも火花だけは出す",
    race3dSrc.includes("essential") &&
    !raceSrc.includes("if (!perf && s.phase !== \"countdown\") {\n    if (p.drifting)"), "");
  // 隠し技の説明・誘導を出さない（火花表示だけ）
  const uiText = app + raceSrc + raceUiSrc;
  check("隠し技SJ/JAの説明文がない",
    !/SJ|JA/.test(uiText.replace(/\/\/[^\n]*/g, "")), "");
}

finish();
