// 全範囲検査24巡目 (2026-12-29): 入口と札の被り・
// 歩いて届かない入口・未開放の決闘/転生の漏れ・
// 扉移動時代の残骸札。入口11件（1階広間8・3階決闘場・
// 6階店2）と周回入口札7枚を全数数え、札同士・札×地形・
// 札×ブロック札・札×棘/移動棚の被り0、歩行到達、
// 未開放では決闘場（1階）・試し跳びの庭・転生ブロックが
// 実体も近接も無いこと、看板/ヒント実体0・扉移動の
// 文言が画面文に無いことを固定する。失点は入口札
// （高さ38）が刻印ブロック副題札へ12px被っていたこと
// で、高さ24へ是正。経済定数は不変。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression, makeGame, step,
  place, ALL_TECHS } from "./main-slice-harness.ts";
import { shownGuideEntries } from "../client/src/guide-entries.ts";

const scene = G.buildWorld();
const gameSrc = readFileSync(
  new URL("../client/src/game.ts", import.meta.url), "utf8");
const appSrc = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url), "utf8");
const ov = (a: any, o: any) =>
  Math.min(a.x + a.w, o.x + o.w) - Math.max(a.x, o.x) > 0 &&
  Math.min(a.y + a.h, o.y + o.h) - Math.max(a.y, o.y) > 0;

// 1. 全数と経済定数
{
  const byKind: Record<string, number> = {};
  for (const d of scene.doors) byKind[d.kind] = (byKind[d.kind] ?? 0) + 1;
  check("入口11件（決闘場2・ショップ2・取引所2・他5種各1）",
    scene.doors.length === 11 && byKind.arena === 2 &&
    byKind.shop === 2 && byKind.trade === 2 &&
    ["race", "practice", "play", "gamble", "guide"]
      .every((k) => byKind[k] === 1),
    JSON.stringify(byKind));
  check("看板・ヒントの実体は0件（扉移動時代の残骸札なし）",
    scene.signs.length === 0 && scene.hints.length === 0, "");
  check("画面文に「工房へ戻る」「扉」が無い",
    !appSrc.includes("工房へ戻る") &&
    !/["`][^"`]*扉/.test(appSrc) &&
    !/drawTextSign\("[^"]*扉/.test(gameSrc), "");
  const g: any = makeGame([]);
  const clear = [1, 2, 3, 4, 5, 6].map((id) => g.clearBase(id));
  const ghost = [1, 2, 3, 4, 5, 6].map((id) => g.ghostPayout(id));
  check("周回基礎27枚系列・影狐55%・祭壇3,000万×7/Lvは不変",
    JSON.stringify(clear) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(ghost) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]) &&
    G.altarCost(0) === 30_000_000 &&
    G.altarCost(1) === 210_000_000, clear.join("/"));
  const econOk = (c: number[], gh: number[]) =>
    JSON.stringify(c) ===
      JSON.stringify([27, 405, 1800, 10500, 33000, 90000]) &&
    JSON.stringify(gh) ===
      JSON.stringify([10, 149, 660, 3850, 12100, 33000]);
  check("壊した入力（基礎41・影狐率変更）を判定が赤にする",
    econOk(clear, ghost) &&
    !econOk([41, ...clear.slice(1)], ghost) &&
    !econOk(clear, [5, ...ghost.slice(1)]), "");
}

// 2. 札の被り全数（入口札11枚＋周回入口札7枚）
{
  const off: Record<string, number> = { trade: 172, arena: 176,
    wardrobe: 196, shop: 190, play: 140, gamble: 206, race: 140,
    guide: 160, practice: 176 };
  const plates = scene.doors.map((d: any) => {
    const w = [...d.label].length * 22 + 38;
    return { x: d.x - w / 2, y: d.y - (off[d.kind] ?? 152) - 23,
      w, h: 46, label: d.label };
  });
  // 周回入口札: 高さ24、F-262..F-238、幅は17px文字2字+34
  const plaques: any[] = [];
  for (let id = 1; id <= 7; id++) {
    const F = G.courseById(id).floorY;
    const OX = G.floorOff(id) + (id === 1 ? 1400 : 0);
    plaques.push({ x: 736 + OX - 68 - 14, y: F - 262, w: 68, h: 24,
      label: `入口${id}階` });
  }
  const bad: string[] = [];
  const all = [...plates, ...plaques];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      if (ov(all[i], all[j]))
        bad.push(`${all[i].label}x${all[j].label}`);
  for (const p of all) {
    for (const t of scene.solids) {
      if (t.kind === "ground" || t.kind === "block") continue;
      if (ov(p, t)) bad.push(`${p.label} x ${t.kind}@${t.x},${t.y}`);
    }
    for (const b of scene.blocks) {
      const card = { x: b.x + 26 - 56, y: b.y - 88, w: 112, h: 168 };
      if (ov(p, card)) bad.push(`${p.label} x block ${b.kind}:${b.ref}`);
    }
    for (const sp of scene.spikes)
      if (ov(p, sp)) bad.push(`${p.label} x spike@${sp.x},${sp.y}`);
    for (const m of scene.movers) {
      const r = { x: m.x0 + Math.min(0, m.dx),
        y: m.y0 + Math.min(0, m.dy),
        w: m.w + Math.abs(m.dx), h: 20 + Math.abs(m.dy) };
      if (ov(p, r)) bad.push(`${p.label} x mover@${m.x0},${m.y0}`);
    }
  }
  // カート横断幕（170..778, F-282..F-230）と広間札
  const banner = { x: 170, y: 700 - 282, w: 608, h: 52 };
  for (const p of plates)
    if (ov(p, banner)) bad.push(`${p.label} x banner`);
  check("入口札・周回入口札が互い・地形・ブロック札・棘・移動棚・横断幕と重ならない",
    bad.length === 0, bad.join(" "));
  // 壊した入力: 旧入口札（高さ38）は刻印副題札と重なる
  const unit = scene.blocks.find((b: any) =>
    b.kind === "unit" && b.ref === "1");
  const card = { x: unit.x + 26 - 56, y: unit.y - 88, w: 112, h: 168 };
  check("壊した入力（旧入口札高さ38の被り12px）を検出できる",
    ov({ x: 2046, y: 700 - 262, w: 76, h: 38 }, card) &&
    !ov(plaques[0], card), "");
  check("入口札の描画は高さ24・文字17px",
    gameSrc.includes("roundRect(ctx, SX0 - gw - 14, F - 262, gw, 24, 12)"),
    "");
}

// 3. 歩いて届く（跳躍なしの歩行のみ）
{
  const walk = (g: any, fromX: number, y: number, toX: number) => {
    place(g, fromX, y);
    for (let i = 0; i < 60 * 30; i++) {
      const cx = g.px + 17;
      if (Math.abs(cx - toX) < 20 && g.grounded) return g.nearDoor;
      step(g, { left: cx > toX, right: cx < toX });
    }
    return null;
  };
  const fresh: any = makeGame([]);
  const hallKinds = ["shop", "race", "trade", "guide", "play", "gamble"];
  const hallX: Record<string, number> = { shop: 360, race: 474,
    trade: 624, guide: 800, play: 1020, gamble: 1240 };
  check("1階広間の入口6件へ工房から歩いて届き近接が付く",
    hallKinds.every((k) =>
      walk(makeGame([]), 1756, 700, hallX[k] as number)?.kind === k),
    hallKinds.join(","));
  check("3階決闘場へ工房から歩いて届く（発見になる）",
    walk(fresh, 1276, -3200, 1116)?.kind === "arena" &&
    fresh.save.duelFoundEver === true, "");
  const found: any = makeGame([]);
  found.save.duelFoundEver = true;
  check("発見後は1階決闘場へ歩いて届く",
    walk(found, 1756, 700, 140)?.kind === "arena", "");
  const crown: any = makeGame([]);
  crown.save.crown = true;
  check("頂上後は試し跳びの庭へ歩いて届く",
    walk(crown, 1756, 700, 1500)?.kind === "practice", "");
  check("6階ショップ・取引所へ東の部屋から歩いて届く",
    walk(makeGame([]), 4000, -9050, 4580)?.kind === "shop" &&
    walk(makeGame([]), 4000, -9050, 4800)?.kind === "trade", "");
  // 周回入口: 工房から歩いて結界の口（736+ずれ）へ入れる
  const enter = (id: number) => {
    const g: any = makeGame([]);
    const F = G.courseById(id).floorY;
    const OX = G.floorOff(id) + (id === 1 ? 1400 : 0);
    place(g, OX + 356, F);
    for (let i = 0; i < 60 * 20; i++) {
      if (g.px + 17 > OX + 800) return true;
      step(g, { right: true });
    }
    return false;
  };
  check("全7階の周回入口へ歩いて入れる",
    [1, 2, 3, 4, 5, 6, 7].every(enter), "");
}

// 4. 未開放の漏れ（決闘・転生・試し跳びの庭）
{
  const g: any = makeGame([]);
  place(g, 140, 700); step(g, {});
  const hallArenaHidden = !g.nearDoor;
  place(g, 1500, 700); step(g, {});
  const practiceHidden = !g.nearDoor;
  check("未発見では1階決闘場・試し跳びの庭に近接が付かない",
    hallArenaHidden && practiceHidden &&
    !g.duelFound() && !g.rebirthUnlocked() &&
    !g.practiceUnlocked(), "");
  check("案内広場の案内に未開放の決闘場・試し跳びの庭が並ばない",
    shownGuideEntries({ duelFound: false, shopUnlocked: false,
      practiceUnlocked: false })
      .every((e) => e.action !== "arena" && e.action !== "practice") &&
    shownGuideEntries({ duelFound: true, shopUnlocked: true,
      practiceUnlocked: true }).length === 6, "");
  check("手引きの決闘場・転生の節は開放後だけ出る",
    appSrc.includes("{hud?.duelFound && (\n                <p><span className=\"text-[#6a1b9a]\">決闘場</span>") &&
    appSrc.includes("{hud?.rebirthUnlocked && (\n                <p><span className=\"text-[#8e24aa]\">転生</span>") &&
    appSrc.includes("{hud && hud.rebirthUnlocked && ("), "");
  check("転生ブロックは未開放では固体でない（描画・頭突きなし）",
    gameSrc.includes('s.block?.kind === "rebirth" && !this.rebirthUnlocked()') &&
    gameSrc.includes('b.kind === "rebirth" && !this.rebirthUnlocked()) continue'), "");
  // 壊した入力: 発見済みにすると1階決闘場が近接する
  const g2: any = makeGame([]);
  g2.save.duelFoundEver = true;
  place(g2, 140, 700); step(g2, {});
  check("壊した入力（発見済みで1階決闘場が現れる）を検出できる",
    g2.nearDoor?.kind === "arena", "");
}

// 5. 滑空ダッシュ＋上／下の高度変化（回帰、sim実測）
{
  const run = (script: (f: number) => any) => {
    const gg: any = makeGame(ALL_TECHS);
    place(gg, 13360, 700, 1400);
    gg.airJumps = gg.airJumpMax;
    gg.vy = 500;
    for (let f = 0; f < 30 && !gg.gliding; f++)
      step(gg, { right: true, jump: f === 2 });
    for (let f = 0; f < 45; f++) step(gg, { right: true });
    const alt0 = 700 - (gg.py + 44);
    let maxAlt = alt0, minAlt = alt0, minVy = 0;
    for (let f = 0; f < 60; f++) {
      step(gg, { right: true, ...script(f) });
      const alt = 700 - (gg.py + 44);
      maxAlt = Math.max(maxAlt, alt);
      minAlt = Math.min(minAlt, alt);
      minVy = Math.min(minVy, gg.vy);
    }
    return { climb: maxAlt - alt0, drop: alt0 - minAlt, minVy };
  };
  const up = run((f) => ({ dash: f === 2, jump: f >= 6 && f < 40 }));
  const none = run((f) => ({ dash: f === 2 }));
  const down = run((f) => ({ dash: f === 2, down: f >= 6 && f < 40 }));
  check("滑空ダッシュ＋上で上昇する（sim実測）",
    up.climb > none.climb + 120,
    `上昇 上${up.climb.toFixed(0)}px なし${none.climb.toFixed(0)}px 最速${(-up.minVy).toFixed(0)}px/s`);
  check("滑空ダッシュ＋下で下降する（sim実測）",
    down.drop > none.drop + 150,
    `下降 下${down.drop.toFixed(0)}px なし${none.drop.toFixed(0)}px`);
}

coreRegression();
finish();
