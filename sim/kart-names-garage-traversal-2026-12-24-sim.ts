// カートの名前是正とガレージ・レース実入力通し
// (packet kart-names-garage-traversal-2026-12-24,
// SPEC-2026-12-24.1): garage display names follow the
// plain-words standard (characters are animal names
// only, karts/tires/kites are ordinary words, no
// alphabet abbreviations or coined fancy words in the
// garage text), ids/prices/performance and old-save
// ownership stay put, buying equips at the tag price
// and the bought parts reach the race, drift needs
// Shift (release fires the mini-turbo), and an
// 8-racer GP finishes with standings = finish order
// and a way back to the garage/hall.
//
//   bun sim/kart-names-garage-traversal-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, canvasStub, cb, check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");

// ---------- names ----------
const ANIMALS = new Set(["きつね", "ぎつね", "ねこ", "うさぎ", "ぱんだ", "たぬき",
  "りす", "しか", "ぺんぎん", "ふくろう", "おおかみ", "くま",
  "はやぶさ", "きりん", "ぞう", "さめ", "うま", "かめ",
  "れっさーぱんだ", "こあら", "ふらみんご", "いるか", "しまうま", "かば"]);
// 2026-12-25 同名区別: 普通の言葉＋動物の名前も可
const isAnimalName = (n: string) =>
  [...ANIMALS].some((a) => n.replace("（味方）", "").endsWith(a)) &&
  /^[ぁ-んー]+$/.test(n.replace("（味方）", ""));
check("ガレージ品数 キャラ40・カート11・タイヤ6・カイト6",
  G.SKINS.length === 40 && G.RACE_KARTS.length === 11 &&
    G.RACE_TIRES.length === 6 && G.RACE_KITES.length === 6,
  `skins=${G.SKINS.length} karts=${G.RACE_KARTS.length} ` +
  `tires=${G.RACE_TIRES.length} kites=${G.RACE_KITES.length}`);
const badChars = G.SKINS.filter((s: any) => !isAnimalName(s.name));
check("キャラ名は普通の言葉＋動物の名前", badChars.length === 0,
  badChars.map((s: any) => s.name).join(",") || "全40体が区別名");
// coined/fancy words the main-side rename already banned,
// plus the kart shelves' own fancy coinages
const FANCY = ["翡翠", "蒼氷", "紫苑", "黒曜", "星冠", "星屑", "真紅",
  "虹星", "伝説", "終焉", "深淵", "黄昏", "月影", "極光", "聖堂", "回廊"];
for (const [label, defs] of [["カート", G.RACE_KARTS],
    ["タイヤ", G.RACE_TIRES], ["カイト", G.RACE_KITES]] as const) {
  const bad = defs.filter((d: any) =>
    FANCY.some((w) => d.name.includes(w) || d.desc.includes(w)) ||
    /[A-Za-z]/.test(d.name));
  check(`${label}名は普通の言葉（造語・英字なし）`, bad.length === 0,
    bad.map((d: any) => `${d.name}／${d.desc}`).join("、") ||
    defs.map((d: any) => d.name).join("・"));
  const names = defs.map((d: any) => d.name);
  check(`${label}名は棚の中で重ならない`,
    new Set(names).size === names.length, names.join("・"));
}
// garage text: no alphabet abbreviation for the time
// attack, no stale pre-rename character name, no
// hidden-technique hint
const raceUiShown = raceUi.replace(/\/\/[^\n]*/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");
check("ガレージ文に英字略号TAが残っていない",
  !/(?<![A-Za-z_])TA(?![A-Za-z_])/.test(raceUiShown),
  "表示文はタイムアタックと書く");
check("ガレージ文は区別名で書く（同名の裸のきつねなし）",
  raceUi.includes("無料のあかぎつね") &&
  !raceUi.includes("無料のきつねは"), "無料のあかぎつねと書く");
check("隠し技のヒントを表示しない",
  !raceUiShown.includes("SJ") && !raceUiShown.includes("JA") &&
    !raceUiShown.includes("スライドジャンプ"), "");

// ---------- ids / prices / performance unchanged ----------
const EXPECT: Record<string, [string, number][]> = {
  karts: [["standard", 0], ["emerald", 50000], ["sapphire", 300000],
    ["amethyst", 1500000], ["obsidian", 3000000], ["gold", 8000000],
    ["crown", 40000000], ["sakura", 180000], ["mint", 900000],
    ["crimson", 6000000], ["rainbow", 90000000]],
  tires: [["standard", 0], ["grip", 80000], ["dirt", 250000],
    ["speed", 400000], ["drift", 1200000], ["crown", 6000000]],
  kites: [["standard", 0], ["swallow", 150000], ["dragon", 900000],
    ["phoenix", 3000000], ["shell", 5000000], ["crown", 12000000]],
};
for (const [key, defs] of [["karts", G.RACE_KARTS],
    ["tires", G.RACE_TIRES], ["kites", G.RACE_KITES]] as const) {
  const got = defs.map((d: any) => [d.id, d.price]);
  check(`${key} の所持IDと価格が不変`,
    JSON.stringify(got) === JSON.stringify(EXPECT[key]),
    JSON.stringify(got));
}
check("タイヤ・カイト性能が不変",
  G.RACE_TIRES[5].grip === 1.16 && G.RACE_TIRES[5].top === 1.035 &&
    G.RACE_KITES[5].lift === 1.32 && G.RACE_KITES[5].speed === 1.18 &&
    G.RACE_KITES[5].handling === 1.32, "最上位の数値で代表確認");

// old save: every garage id owned + equipped survives
// normalizeSave (the load path) untouched
{
  const raw = G.defaultSave();
  raw.ownedSkins = G.SKINS.map((s: any) => s.id);
  raw.ownedRaceKarts = G.RACE_KARTS.map((d: any) => d.id);
  raw.ownedRaceTires = G.RACE_TIRES.map((d: any) => d.id);
  raw.ownedRaceKites = G.RACE_KITES.map((d: any) => d.id);
  raw.skin = "hoshiusagi"; raw.raceKart = "rainbow";
  raw.raceTire = "crown"; raw.raceKite = "crown";
  const loaded = G.normalizeSave(JSON.parse(JSON.stringify(raw)));
  check("旧セーブの所持・装備が消えない",
    loaded.ownedSkins.length === 40 &&
      loaded.ownedRaceKarts.length === 11 &&
      loaded.ownedRaceTires.length === 6 &&
      loaded.ownedRaceKites.length === 6 &&
      loaded.skin === "hoshiusagi" && loaded.raceKart === "rainbow" &&
      loaded.raceTire === "crown" && loaded.raceKite === "crown",
    `skins=${loaded.ownedSkins.length} karts=${loaded.ownedRaceKarts.length}` +
    ` tire=${loaded.raceTire} kite=${loaded.raceKite}`);
}

// ---------- buy at tag price, equip, reach the race ----------
function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}
const fund = (g: any, coins: number) => {
  g.save.coins = coins; g.save.coinExp = 0;
};
{
  const g = makeGame();
  const shelves: any[] = [
    { label: "キャラ", defs: G.SKINS, buy: (id: string) => g.buySkin(id, true),
      ownedKey: "ownedSkins", equipKey: "skin" },
    { label: "カート", defs: G.RACE_KARTS, buy: (id: string) => g.buyRaceGear("kart", id),
      ownedKey: "ownedRaceKarts", equipKey: "raceKart" },
    { label: "タイヤ", defs: G.RACE_TIRES, buy: (id: string) => g.buyRaceGear("tire", id),
      ownedKey: "ownedRaceTires", equipKey: "raceTire" },
    { label: "カイト", defs: G.RACE_KITES, buy: (id: string) => g.buyRaceGear("kite", id),
      ownedKey: "ownedRaceKites", equipKey: "raceKite" },
  ];
  let bad = 0;
  for (const shelf of shelves) {
    for (const def of shelf.defs) {
      g.save[shelf.ownedKey] = g.save[shelf.ownedKey]
        .filter((id: string) => id !== def.id);
      fund(g, def.price);
      const ok = shelf.buy(def.id) === true && g.purse() === 0 &&
        g.save[shelf.ownedKey].includes(def.id) &&
        g.save[shelf.equipKey] === def.id;
      if (!ok) { bad++; console.log(`row 不一致 ${shelf.label} ${def.id}`); }
    }
  }
  check("ガレージ全63品 表示価格=支払い・購入で装備", bad === 0,
    `不一致${bad}品`);
  // bought parts reach the race: the garage builds the
  // player look from the equipped ids, and the equipped
  // tire/kite move the total params off the standard set
  check("装備がレースの見た目と性能へ渡る配線",
    raceUi.includes("raceKartById(props.raceKart)") &&
      raceUi.includes("raceTireById(props.raceTire)") &&
      raceUi.includes("raceKiteById(props.raceKite)"), "");
  const std = G.raceTotalParams(G.SKINS[0], G.RACE_TIRES[0], G.RACE_KITES[0]);
  const top = G.raceTotalParams(G.skinById(g.save.skin),
    G.raceTireById(g.save.raceTire), G.raceKiteById(g.save.raceKite));
  check("買ったタイヤ・カイトで合計性能が変わる",
    std.some((p: any, i: number) => p.text !== top[i].text),
    `標準=${std.map((p: any) => p.text).join("/")} ` +
    `装備=${top.map((p: any) => p.text).join("/")}`);
}

// ---------- drift input + mini-turbo ----------
function lookOf(skinId: string, name?: string): any {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: name ?? sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
}
const looks8 = () => [lookOf("akagitsune", "あなた"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((sk: any) => lookOf(sk.id))];
check("ドリフト入力はShiftだけ",
  raceUi.includes('k === "shift"') &&
    !/drift[^=]*=\s*[^;]*arrowup/.test(raceUi), "");
{
  // steering hard without Shift: never drifts, lateral
  // velocity stays gripped (bounded, settles on release)
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing";
  s.player.speed = R.MAX_SPEED * 0.9;
  let driftFrames = 0, maxLat = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const right = Math.floor(i / 90) % 2 === 0;
    R.stepRace(s, { left: !right, right, drift: false, brake: false, trick: false }, 1 / 60);
    if (s.player.drifting) driftFrames++;
    maxLat = Math.max(maxLat, Math.abs(s.player.latVel));
  }
  check("Shiftなしではドリフトせず横グリップが効く",
    driftFrames === 0 && maxLat < 2.2,
    `driftFrames=${driftFrames} maxLatVel=${maxLat.toFixed(2)}`);
}
{
  // Shift drift charges; releasing fires the mini-turbo
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode: "gp" });
  s.phase = "racing";
  s.player.speed = R.MAX_SPEED * 0.9;
  let driftFrames = 0;
  for (let i = 0; i < 60 * 3; i++) {
    R.stepRace(s, { left: false, right: true, drift: true, brake: false, trick: true }, 1 / 60);
    if (s.player.drifting) driftFrames++;
  }
  const charge = s.player.charge;
  let boostSeen = 0;
  for (let i = 0; i < 30; i++) {
    R.stepRace(s, { left: false, right: false, drift: false, brake: false, trick: false }, 1 / 60);
    boostSeen = Math.max(boostSeen, s.player.boostT);
  }
  check("Shiftでドリフトし離すとミニターボが出る",
    driftFrames > 60 && charge >= 0.45 && boostSeen > 0,
    `driftFrames=${driftFrames} charge=${charge.toFixed(2)} boostT=${boostSeen.toFixed(2)}`);
}

// ---------- 8-racer GP finish, order, way back ----------
{
  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, v));
  const pilot = (s: any) => {
    const p = s.player;
    const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
    const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
    const lane = clamp(
      Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
      Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
    const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
    const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
    return { left: steer < 0, right: steer > 0, drift: false, brake: false, trick: false };
  };
  const s = R.createRace(looks8(), 42, { trackId: "stardust", mode: "gp" });
  let steps = 0;
  while (s.phase !== "finished" && steps < 60 * 400) {
    R.stepRace(s, pilot(s), 1 / 60);
    steps++;
  }
  const rows = R.standings(s);
  const shownPlace = rows.findIndex((r: any) => r.isPlayer) + 1;
  const finishAt = (r: any) => r.isPlayer
    ? (s.dnf ? 0 : s.player.finishedAt || s.time)
    : (s.cpus.find((c: any) => c.look === r.look)?.finishedAt ?? 0);
  const finRows = rows.filter((r: any) => finishAt(r) > 0);
  const orderOk = finRows.every((r: any, i: number) =>
    i === 0 || finishAt(finRows[i - 1]) <= finishAt(r) + 1e-9);
  check("8人レースが完走し順位表示と結果が一致",
    s.phase === "finished" && rows.length === 8 && orderOk &&
      shownPlace === s.finishPlace,
    `phase=${s.phase} 表示=${shownPlace}位 結果=${s.finishPlace}位 ` +
    `完走者=${finRows.length}人 ${(steps / 60).toFixed(1)}秒`);
  check("結果から元の画面へ復帰できる",
    raceUi.includes("広間へ戻る") && raceUi.includes("もう一度") &&
      raceUi.includes("onClose"), "結果画面に戻る・もう一度の入口");
}
finish();
