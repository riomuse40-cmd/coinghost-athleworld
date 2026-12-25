// 挨拶エモートの作り直しと全エモート名前一致・エモート中の
// 武器非表示 (2026-12-25 ユーザー実プレイ判定):
// いつものあいさつは浮いて回るだけだった。地面に立ったまま
// 片手を上げて振り、軽く頭を下げる動きにする。回転は名前に
// 回る・舞うを含むエモートだけ。エモート中は武器を描かず、
// 終了・移動キャンセル後に戻る（決闘中は変えない）。
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression, step } from "./main-slice-harness.ts";

const TAU = Math.PI * 2;
const frame = (id: string, t: number, skin = "akagitsune", pet = "none", weapon = "") =>
  G.emoteChoreography(skin, pet, t, weapon, id);
const samples = (id: string, skin = "akagitsune", pet = "none", weapon = "") =>
  Array.from({ length: 61 }, (_, i) => frame(id, i / 60, skin, pet, weapon).player);
const maxOf = (ps: any[], f: (p: any) => number) => Math.max(...ps.map(f));
const minOf = (ps: any[], f: (p: any) => number) => Math.min(...ps.map(f));

// ---- いつものあいさつ: 全キャラで浮遊・回転なし、手を振って頭を下げる ----
for (const skin of G.SKINS) {
  for (const petId of ["none", "hiyoko"]) {
    const ps = samples("", skin.id, petId);
    const wave = ps.slice(12, 40); // t=0.2..0.66
    check(`あいさつ浮遊・回転なし ${skin.id}/${petId}`,
      minOf(ps, (p) => p.dy) > -8 &&
      maxOf(ps, (p) => Math.abs(p.dx)) < 12 &&
      maxOf(ps, (p) => Math.abs(p.rot)) < 0.6 &&
      minOf(ps, (p) => p.sx) > 0.75 &&
      !ps.some((p) => p.flip),
      `dy最小${minOf(ps, (p) => p.dy).toFixed(0)} dx最大${maxOf(ps, (p) => Math.abs(p.dx)).toFixed(0)} rot最大${maxOf(ps, (p) => Math.abs(p.rot)).toFixed(2)} sx最小${minOf(ps, (p) => p.sx).toFixed(2)}`);
    check(`あいさつは片手を上げて振る ${skin.id}/${petId}`,
      wave.every((p) => typeof p.armF === "number") &&
      minOf(wave, (p) => p.armF) < -1.15 &&
      maxOf(wave, (p) => p.armF) - minOf(wave, (p) => p.armF) > 0.55,
      `armF最小${minOf(wave, (p) => p.armF ?? 9).toFixed(2)} 振幅${(maxOf(wave, (p) => p.armF ?? 9) - minOf(wave, (p) => p.armF ?? 9)).toFixed(2)}`);
  }
}
{
  const ps = samples("");
  check("あいさつは後半に軽く頭を下げる",
    frame("", 0.84).player.rot > 0.24 && frame("", 0.84).player.rot < 0.6 &&
    Math.abs(frame("", 0).player.rot) < 0.1 &&
    Math.abs(frame("", 1).player.rot) < 0.1 &&
    frame("", 0).player.armF > 1.1 && frame("", 1).player.armF > 1.1,
    `rot0.84=${frame("", 0.84).player.rot.toFixed(2)}`);
  check("あいさつの名前が動きと一致",
    /手を振る|あいさつ/.test(G.emoteFor("akagitsune", "none").name) &&
    !/回|浮|跳/.test(G.emoteFor("akagitsune", "none").name),
    G.emoteFor("akagitsune", "none").name);
  // ペットも地面の横で、まわりを回らない
  const petFrames = Array.from({ length: 61 }, (_, i) =>
    frame("", i / 60, "akagitsune", "hiyoko").pet);
  check("あいさつ中ペットは横で地面",
    petFrames.every((q: any) => q.visible && q.dy > -24 && Math.abs(q.rot) < 0.5) &&
    maxOf(petFrames, (q: any) => q.dx) - minOf(petFrames, (q: any) => q.dx) < 30,
    `pet dy最小${minOf(petFrames, (q: any) => q.dy).toFixed(0)} dx幅${(maxOf(petFrames, (q: any) => q.dx) - minOf(petFrames, (q: any) => q.dx)).toFixed(0)}`);
}

// ---- 回転は回る・舞う名前のエモートだけ ----
const ROTATING = new Set(["hoshi-jump", "kurukuru", "tsuki-waltz", "ryusei-spin", "seiza-bow", "ginga-finale"]);
for (const d of G.EMOTE_SHOP) {
  const nameSaysRotate = /回|舞う/.test(d.name);
  check(`回転の名前判定「${d.name}」`, nameSaysRotate === ROTATING.has(d.id), d.name);
  const ps = samples(d.id);
  if (!ROTATING.has(d.id)) {
    check(`非回転系に回転成分なし「${d.name}」`,
      maxOf(ps, (p) => Math.abs(p.rot)) < 1.3 &&
      minOf(ps, (p) => p.sx) > 0.65 &&
      !ps.some((p) => p.flip),
      `rot最大${maxOf(ps, (p) => Math.abs(p.rot)).toFixed(2)} sx最小${minOf(ps, (p) => p.sx).toFixed(2)} flip=${ps.some((p) => p.flip)}`);
  } else {
    const spins = maxOf(ps, (p) => Math.abs(p.rot)) > TAU * 0.8 ||
      minOf(ps, (p) => p.sx) < 0.35 ||
      (ps.some((p) => p.flip) && maxOf(ps, (p) => p.dx) - minOf(ps, (p) => p.dx) > 90) ||
      maxOf(ps, (p) => Math.abs(p.dx)) > 55;
    check(`回転系は回る「${d.name}」`, spins,
      `rot最大${maxOf(ps, (p) => Math.abs(p.rot)).toFixed(2)} sx最小${minOf(ps, (p) => p.sx).toFixed(2)}`);
  }
  // 武器を持っても姿勢は変わらない（武器で回らない・浮かない）
  for (const w of ["pachinko", "starbow"]) {
    const withW = samples(d.id, "akagitsune", "none", w);
    check(`武器で姿勢不変「${d.name}」/${w}`,
      JSON.stringify(withW) === JSON.stringify(ps), "");
  }
}
{
  const ps = samples("");
  for (const w of ["pachinko", "starbow", "flamestaff"]) {
    check(`あいさつは武器で姿勢不変/${w}`,
      JSON.stringify(samples("", "akagitsune", "none", w)) === JSON.stringify(ps), "");
  }
}

// ---- エモート中は武器を描かない。終了・移動キャンセル後に戻る ----
{
  const g = makeGame([]);
  const melee = G.WEAPONS.find((w: any) => w.kind === "melee");
  g.save.weapon = melee.id;
  g.save.ownedWeapons = [melee.id, "pachinko"];
  let drawn = 0;
  g.drawWeapon = () => { drawn++; };
  const countDraw = () => { drawn = 0; g.drawPlayer(); return drawn; };
  g.emoteT = 99;
  check("通常時は武器表示", countDraw() === 1, `drawn=${drawn} weapon=${melee.id}`);
  g.save.coins = 999_000_000;
  const target = G.EMOTE_SHOP[0];
  check("店で購入", g.buyEmote(target.id) && g.save.ownedEmotes.includes(target.id), target.name);
  check("ロッカー枠へ装備", g.setEmoteSlot(2, target.id) && g.save.emoteSlots[2] === target.id, "");
  g.emoteT = 99;
  check("プレイ中再生", g.playEmoteById(target.id) && g.emoteActive, "");
  g.emoteT = g.emoteDur * 0.5;
  check("エモート中は武器非表示", countDraw() === 0, `drawn=${drawn}`);
  check("装備・攻撃力は不変", g.save.weapon === melee.id && g.heldWeaponId() === melee.id, g.save.weapon);
  // 移動キャンセル後は戻る
  for (let i = 0; i < 30 && g.emoteActive; i++) step(g, { right: true });
  check("移動キャンセルで終了", !g.emoteActive, `emoteT=${g.emoteT}`);
  check("移動キャンセル後に武器表示復帰", countDraw() === 1, `drawn=${drawn}`);
  check("移動後に名前表示が残らない", (g.ownEmote ?? "") === "", JSON.stringify(g.ownEmote));
  // もう1回再生→自然終了後も戻る
  g.emoteT = 99;
  check("もう1回再生", g.playEmoteById(target.id) && g.emoteActive, "");
  g.emoteT = g.emoteDur * 0.5;
  check("もう1回も武器非表示", countDraw() === 0, `drawn=${drawn}`);
  g.emoteT = g.emoteDur + 1;
  check("終了後に武器表示復帰", countDraw() === 1, `drawn=${drawn}`);
  check("所持数が減らない", g.save.ownedEmotes.length === 1, JSON.stringify(g.save.ownedEmotes));
  // あいさつでも武器は隠れる
  g.emoteT = 99;
  g.playGreeting();
  g.emoteT = g.emoteDur * 0.4;
  check("あいさつ中も武器非表示", g.emoteActive && countDraw() === 0, `drawn=${drawn}`);
  // 決闘中の武器表示は変えない
  g.inArena = true;
  check("決闘中はエモート中でも武器表示不変", countDraw() === 1, `drawn=${drawn}`);
  g.inArena = false;
  // 銃でも同じ
  g.save.weapon = "pachinko";
  g.emoteT = g.emoteDur * 0.4;
  check("銃もエモート中は非表示", countDraw() === 0, `drawn=${drawn}`);
  g.emoteT = 99;
  g.inPractice = true;
  check("試し跳びの庭では終了後に銃表示", countDraw() === 1, `drawn=${drawn}`);
  g.inPractice = false;
}

// ---- 新規状態で未開放要素が出ない ----
{
  const fresh = makeGame([]);
  check("新規で決闘・試し跳び未開放",
    !fresh.save.duelFoundEver && !fresh.practiceUnlocked(),
    `duelFoundEver=${fresh.save.duelFoundEver} practice=${fresh.practiceUnlocked()}`);
  check("新規で転生未開放", !fresh.save.rebirthUnlockedEver && fresh.save.rebirths === 0, "");
  const srcAll = readdirSync("client/src")
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
  check("月夜の配達便が出ない", !srcAll.includes("月夜の配達便"), "");
}
coreRegression();
finish();
