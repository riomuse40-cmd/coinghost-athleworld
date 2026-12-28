// 試し跳びの庭の実画面通し (2026-12-24): 開放状態で入口から
// 武器切替・無料試用・体からの攻撃発射・復帰までを通し、
// 庭のHUDに決闘の募集文や体力欄が漏れないこと、ミニマップが
// 庭の地形を「試し跳びの庭」として描くこと、全武器が無料で
// 試せてコインと所持状態が変わらないこと、通常ステージで
// 攻撃が有効にならないこと、新規状態で決闘・転生・
// 試し跳びの庭が出ないことを証明する。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");

function hudOf(g: any) {
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = 0; g.lastHudKey = "";
  g.emitHud();
  return hud;
}

// --- 新規状態: 決闘・転生・試し跳びの庭が出ない ---
{
  const fresh = makeGame([]);
  const hud = hudOf(fresh);
  check("新規は決闘未発見", fresh.duelFound() === false && hud.duelFound === false, "");
  check("新規は転生未開放", fresh.rebirthUnlocked() === false && hud.rebirthUnlocked === false, "");
  check("新規は試し跳びの庭未開放",
    fresh.practiceUnlocked() === false && hud.practiceUnlocked === false, "");
  fresh.enterPractice();
  check("未開放では庭へ入れない", fresh.inPractice === false, "");
  check("入口は開放時のみ描く",
    app.includes("{hud?.practiceUnlocked && (") &&
    app.includes("practiceUnlocked: !!hud?.practiceUnlocked") &&
    app.includes("duelFound: !!hud?.duelFound"), "");
  check("庭の扉は未開放で描かない・触れない",
    (game.match(/d\.kind === "practice" && !this\.practiceUnlocked\(\)/g) ?? []).length >= 3, "");
}

// --- 通常ステージ: 攻撃は有効にならない ---
{
  const g = makeGame(["rope"]);
  g.save.crown = true; // 開放済みでも通常ステージでは撃てない
  const coins0 = g.purse();
  g.fireCd = 0;
  g.tryFire();
  check("通常ステージで弾も剣も出ない",
    g.projectiles.length === 0 && g.swings.length === 0,
    `弾${g.projectiles.length} 剣${g.swings.length}`);
  step(g, { attack: true });
  step(g, { attack: true });
  check("攻撃キーを押し続けても出ない",
    g.projectiles.length === 0 && g.swings.length === 0 && g.purse() === coins0, "");
  check("攻撃ボタンの表示は決闘と庭だけ",
    app.includes('{(hud?.inArena || hud?.inPractice) && (\n                  <button type="button" aria-label="攻撃（Fキー）"'), "");
}

// --- 開放状態: 入口→全武器無料試用→体から発射→復帰 ---
{
  const g = makeGame([]);
  g.save.crown = true;
  const coins0 = g.purse();
  const owned0 = [...g.save.ownedWeapons];
  const hand0 = g.save.weapon, back0 = g.save.weapon2;
  g.enterPractice();
  check("開放状態で庭へ入れる", g.inPractice === true, "");
  for (let i = 0; i < 5; i++) step(g, {});
  const hud = hudOf(g);
  check("庭の場所名", hud.place === "試し跳びの庭", hud.place);
  // ミニマップ: 庭は10として地形つきで描かれ、名前も庭になる
  check("庭のミニマップ地形が空でない",
    hud.mini.terrain.length > 0, `地形${hud.mini.terrain.length}件`);
  check("庭の階表示が庭の名前になる",
    hud.floorId === 10 && app.includes('hud?.floorId === 10 ? "試し跳びの庭"'),
    `floorId=${hud.floorId}`);
  check("庭のミニマップは決闘場と混ざらない",
    hud.mini.floorId === 10, `mini.floorId=${hud.mini.floorId}`);
  // HUD: 決闘の勝敗・募集文・体力欄を庭へ漏らさない
  const hudBlock = app.slice(app.indexOf("{(hud?.inArena || hud?.inPractice) && ("),
    app.indexOf("cg-tech-chips"));
  check("庭のHUDに決闘の募集文を出さない",
    hudBlock.includes('hud.inArena && hud.arenaMode === "rated"') &&
    hudBlock.indexOf("参加者募集中") > hudBlock.indexOf("{hud.inArena && ("),
    "");
  check("庭のHUDに体力欄を出さない",
    hudBlock.includes("{hud.inArena && (") &&
    hudBlock.indexOf("体力 ${") > hudBlock.indexOf("{hud.inArena && ("),
    "");

  // 全武器: 無料で試せ、弾・剣は体から出て、コインと所持は不変。
  // 庭では素のFは武器、方向キー+Fは星屑ロープ
  // (2026-12-28 検査8巡目。ロープをOFFにしなくても撃てる)
  let fired = 0, fromBody = 0, bad = "";
  for (const w of G.WEAPONS) {
    const ok = g.buyWeapon(w.id); // 庭では試し使いになる
    g.fireCd = 0;
    const p0 = g.projectiles.length, s0 = g.swings.length;
    const cx = g.px + 17, cy = g.py + 22;
    g.tryFire();
    const proj = g.projectiles[g.projectiles.length - 1];
    const swing = g.swings[g.swings.length - 1];
    const shot = g.projectiles.length > p0 || g.swings.length > s0;
    if (shot) fired++;
    // 発射点は体の中心から14px以内（剣の扇は体の中心そのもの）
    const originOk = g.projectiles.length > p0
      ? Math.hypot(proj.x - cx, proj.y - (cy + 8)) <= 15
      : g.swings.length > s0
        ? Math.hypot(swing.x - cx, swing.y - (cy + 8)) <= 1
        : false;
    if (originOk) fromBody++;
    if (!ok || g.heldWeaponId() !== w.id || !shot || !originOk) bad += ` ${w.id}`;
    g.projectiles = []; g.swings = [];
  }
  check("全武器が無料で試せて発射できる",
    bad === "" && fired === G.WEAPONS.length,
    `${fired}/${G.WEAPONS.length}${bad}`);
  check("攻撃はすべて体から発射される",
    fromBody === G.WEAPONS.length, `${fromBody}/${G.WEAPONS.length}`);
  check("試用でコインが変わらない", g.purse() === coins0,
    `${coins0}→${g.purse()}`);
  check("試用で所持状態が変わらない",
    JSON.stringify(g.save.ownedWeapons) === JSON.stringify(owned0) &&
    g.save.weapon === hand0 && g.save.weapon2 === back0, "");
  check("庭で強化は買えない",
    g.upgradeWeapon(G.WEAPONS[0].id) === false && g.purse() === coins0, "");
  // 切替で全武器を一巡できる
  const seen = new Set<string>([g.heldWeaponId()]);
  for (let i = 0; i < G.WEAPONS.length; i++) {
    g.cycleTrialWeapon(1);
    seen.add(g.heldWeaponId());
  }
  check("武器切替で全武器を試せる", seen.size === G.WEAPONS.length,
    `${seen.size}/${G.WEAPONS.length}`);
  check("切替でもコインと所持は不変",
    g.purse() === coins0 &&
    JSON.stringify(g.save.ownedWeapons) === JSON.stringify(owned0), "");

  // 復帰: 元の装備に戻り、庭の外では試し使いできない
  g.returnToStage1();
  check("復帰で庭を出て元の装備に戻る",
    g.inPractice === false && g.heldWeaponId() === hand0 &&
    g.purse() === coins0, `手持ち=${g.heldWeaponId()}`);
  const pricey = [...G.WEAPONS].sort((a: any, b: any) => b.price - a.price)[0];
  check("庭の外では試し使いできない",
    g.trialEquipWeapon(pricey.id) === false &&
    !g.save.ownedWeapons.includes(pricey.id), "");
  // 決闘場のミニマップ地形が庭の地形で汚染されていない
  const arenaTerrain = g.miniTerrain(9);
  const gardenTerrain = g.miniTerrain(10);
  check("決闘場と庭の地形は別々に描かれる",
    arenaTerrain.length > 20 && gardenTerrain.length > 20 &&
    arenaTerrain !== gardenTerrain,
    `決闘${arenaTerrain.length}件 庭${gardenTerrain.length}件`);
}

check("試用通知は一行に収まる短さ",
  game.includes("を試し使い中${owned ? \"\" : \"（未所持）\"}`)") &&
  !game.includes("コインも所持も変わらない"), "");

coreRegression();
finish();
