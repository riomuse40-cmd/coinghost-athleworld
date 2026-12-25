// カートのガレージ購入・TA・ゴースト・ランキング通し
// (packet kart-garage-ta-loop-2026-12-25,
// SPEC-2026-12-24.2): the whole loop in one place --
// buy on all four garage shelves at the tag price and
// equip, insufficient funds charge nothing, re-selecting
// owned gear charges nothing, the fastest build stays
// within +7.59% top speed, a time attack driven with
// steering input finishes and its record/ghost is saved,
// a slower run never overwrites it and a faster run
// does, the saved ghost races the next run, an 8-racer
// grand prix standings order equals finish order, the
// online ranking stores the record under the player's
// own id with the only-faster rule, its display carries
// no code-like text or alphabet abbreviations, and the
// result screen can run again. Ownership survives
// rebirth. Real-screen confirmation (390 width and
// normal width) is recorded in the packet evidence.
//
//   bun sim/kart-garage-ta-loop-2026-12-25-sim.ts
import { readFileSync } from "node:fs";
import { G, canvasStub, cb, check, finish } from "./main-slice-harness.ts";

const R: any = await import("../client/src/race.ts");
const raceUi = readFileSync("client/src/race-ui.tsx", "utf8");
const actions = readFileSync("server/src/actions.ts", "utf8");
const shown = raceUi.replace(/\/\/[^\n]*/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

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

// ---------- garage: buy at tag price, equip, look ----------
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
  check("ガレージ全63品 表示価格=支払額・購入で装備", bad === 0,
    `不一致${bad}品（キャラ40・カート11・タイヤ6・カイト6）`);
  // insufficient funds: no charge, no ownership, no equip
  const g2 = makeGame();
  fund(g2, 100);
  const before = { ...g2.save };
  const denied = g2.buyRaceGear("kart", "rainbow") === false &&
    g2.buySkin("hoshiusagi", true) === false &&
    g2.purse() === 100 &&
    !g2.save.ownedRaceKarts.includes("rainbow") &&
    g2.save.raceKart === before.raceKart &&
    g2.save.skin === before.skin;
  check("コイン不足では課金も装備変更もない", denied,
    `purse=${g2.purse()}`);
  // re-selecting owned gear never charges again
  fund(g, 12345);
  const reselect = g.buyRaceGear("kart", "standard") === true &&
    g.buyRaceGear("tire", "standard") === true &&
    g.buyRaceGear("kite", "standard") === true &&
    g.purse() === 12345 &&
    g.save.raceKart === "standard" && g.save.raceTire === "standard" &&
    g.save.raceKite === "standard";
  check("所持品の再選択で二重課金なし", reselect, `purse=${g.purse()}`);
  // choose by look: head icon, kart paint, tire ring, kite
  // wing, and the 3D preview naming the equipped set
  check("見た目で選べる（顔・色・タイヤ・翼・3Dモデル）",
    raceUi.includes("<SkinHead skin={sk} />") &&
      raceUi.includes("k.kart") && raceUi.includes("tr.stripe") &&
      raceUi.includes("kt.color") &&
      raceUi.includes("選択中の組み合わせの3Dモデル"),
    "棚ごとに絵があり装備が3Dモデルへ反映");
  const ANIMALS = new Set(["きつね", "ぎつね", "ねこ", "うさぎ", "ぱんだ", "たぬき",
    "りす", "しか", "ぺんぎん", "ふくろう", "おおかみ", "くま",
    "はやぶさ", "きりん", "ぞう", "さめ", "うま", "かめ",
    "れっさーぱんだ", "こあら", "ふらみんご", "いるか", "しまうま", "かば"]);
// 2026-12-25 同名区別: 普通の言葉＋動物の名前も可
const isAnimalName = (n: string) =>
  [...ANIMALS].some((a) => n.replace("（味方）", "").endsWith(a)) &&
  /^[ぁ-んー]+$/.test(n.replace("（味方）", ""));
  check("キャラ名は普通の言葉＋動物の名前",
    G.SKINS.every((s: any) => isAnimalName(s.name)),
    `全${G.SKINS.length}体`);
  // fastest money build: top-speed advantage within band
  const stdTop = G.raceStatsOf(G.SKINS[0]).topSpeed * G.RACE_TIRES[0].top;
  let bestTop = 0;
  for (const skin of G.SKINS) for (const tire of G.RACE_TIRES)
    bestTop = Math.max(bestTop, G.raceStatsOf(skin).topSpeed * tire.top);
  const adv = bestTop / stdTop - 1;
  check("最速構成の最高速優位は+7.59%以内",
    adv > 0 && adv <= 0.0759,
    `優位=${(adv * 100).toFixed(4)}%`);
}

// ---------- time attack driven with steering input ----------
const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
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
// clean-line pilot: steering input only, no drift
function pilot(s: any) {
  const p = s.player;
  const cm = R.curveAt(p.dist + R.PLAYER_Z + 1500, s.track);
  const cf = R.curveAt(p.dist + R.PLAYER_Z + 3200, s.track);
  const lane = clamp(
    Math.sign(cm) * Math.min(0.66, Math.abs(cm) * 0.17) +
    Math.sign(cf) * Math.min(0.2, Math.abs(cf) * 0.05), -0.84, 0.84);
  const wv = clamp((lane - p.x) * 1.7, -1.1, 1.1);
  const steer = wv > p.latVel + 0.08 ? 1 : wv < p.latVel - 0.08 ? -1 : 0;
  return { left: steer < 0, right: steer > 0, drift: false, brake: false, trick: false };
}
// cautious pilot: late reactions, brakes for curves
function makeCautious() {
  let frame = 0, steer = 0, brake = false;
  return (s: any) => {
    const p = s.player;
    frame++;
    if (frame % 12 === 1) {
      const cm = R.curveAt(p.dist + R.PLAYER_Z + 700, s.track);
      const lane = clamp(Math.sign(cm) * Math.min(0.45, Math.abs(cm) * 0.12), -0.45, 0.45);
      const wv = clamp((lane - p.x) * 1.5, -1.15, 1.15);
      steer = wv > p.latVel + 0.14 ? 1 : wv < p.latVel - 0.14 ? -1 : 0;
      brake = Math.abs(cm) > 2.2 && p.speed > R.MAX_SPEED * 0.72 && !p.gliding;
    }
    return { left: steer < 0, right: steer > 0, drift: false, brake, trick: false };
  };
}
function runTa(drive: (s: any) => any, ghost: any = null) {
  const s = R.createRace(looks8(), 7, { trackId: "stardust", mode: "ta", ghost });
  let steps = 0;
  while (s.phase !== "finished" && steps < 60 * 400) {
    R.stepRace(s, drive(s), 1 / 60);
    steps++;
  }
  return s;
}
const recordOf = (s: any, at: number) => ({
  time: s.time, bestLap: Math.min(...s.lapTimes),
  lapTimes: [...s.lapTimes], samples: s.recSamples,
  skin: "akagitsune", kart: "standard", name: "あなた",
  at, dnf: s.dnf,
});
{
  const slow = runTa(makeCautious());
  const fast = runTa(pilot);
  check("タイムアタックを実入力で完走（遅い走りと速い走り）",
    slow.phase === "finished" && fast.phase === "finished" &&
      !slow.dnf && !fast.dnf && fast.time < slow.time &&
      slow.lapTimes.length === 3 && fast.lapTimes.length === 3,
    `遅い=${slow.time.toFixed(2)}秒 速い=${fast.time.toFixed(2)}秒`);
  // record save + overwrite rule, through the same
  // per-course map + JSON the garage persists on device
  let map: any = {};
  const saveRun = (s: any, at: number) => {
    const { isBest, best } = R.taBestUpdate(map.stardust, recordOf(s, at));
    if (isBest && best) map = { ...map, stardust: best };
    map = JSON.parse(JSON.stringify(map));
    return isBest;
  };
  const first = saveRun(slow, 1);
  check("初完走で記録とゴーストを保存",
    first && Math.abs(map.stardust.time - slow.time) < 1e-9 &&
      map.stardust.samples.length === slow.recSamples.length,
    `best=${map.stardust.time.toFixed(2)}秒 samples=${map.stardust.samples.length}`);
  const slowerAgain = saveRun(slow, 2);
  check("同タイム・遅い記録では上書きしない",
    !slowerAgain && Math.abs(map.stardust.time - slow.time) < 1e-9,
    `best=${map.stardust.time.toFixed(2)}秒`);
  const faster = saveRun(fast, 3);
  check("速い記録で更新する",
    faster && Math.abs(map.stardust.time - fast.time) < 1e-9 &&
      map.stardust.samples.length === fast.recSamples.length,
    `best=${map.stardust.time.toFixed(2)}秒`);
  const slowAfter = saveRun(slow, 4);
  check("更新後の遅い走りでも上書きしない",
    !slowAfter && Math.abs(map.stardust.time - fast.time) < 1e-9,
    `best=${map.stardust.time.toFixed(2)}秒 遅い=${slow.time.toFixed(2)}秒`);
  // next run: the saved ghost is on track and replays
  const ghost = {
    name: map.stardust.name, skin: map.stardust.skin,
    kart: map.stardust.kart, time: map.stardust.time,
    bestLap: map.stardust.bestLap, lapTimes: map.stardust.lapTimes,
    samples: map.stardust.samples, source: "self",
  };
  const next = R.createRace(looks8(), 7,
    { trackId: "stardust", mode: "ta", ghost });
  let mono = true, prevDist = -1, deltaSeen = false;
  for (let i = 0; i < 60 * 30; i++) {
    R.stepRace(next, pilot(next), 1 / 60);
    const at = R.ghostAt(next);
    if (at) {
      if (at.dist < prevDist - 1e-9) mono = false;
      prevDist = Math.max(prevDist, at.dist);
    }
    if (R.ghostDelta(next) !== null) deltaSeen = true;
  }
  check("次回にゴーストが表示され記録通りに走る",
    !!next.ghost && mono && prevDist > 0 && deltaSeen,
    `ghostTime=${ghost.time.toFixed(2)}秒 30秒地点の距離=${Math.round(prevDist)}`);
  // idle run times out and records nothing
  const idle = runTa(() => ({ left: false, right: false, drift: false, brake: false, trick: false }));
  const idleSave = R.taBestUpdate(map.stardust,
    { ...recordOf(fast, 5), time: 1, dnf: true });
  check("時間切れは記録を作らない",
    idle.dnf === true && !idleSave.isBest &&
      Math.abs(idleSave.best.time - fast.time) < 1e-9,
    `放置=${idle.time.toFixed(1)}秒で時間切れ`);
}
// grand prix: standings order equals finish order
{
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
  check("完走順と表示順位が一致する",
    s.phase === "finished" && rows.length === 8 && orderOk &&
      shownPlace === s.finishPlace,
    `表示=${shownPlace}位 結果=${s.finishPlace}位 完走者=${finRows.length}人`);
}

// ---------- ranking: stored under own id, display clean ----------
{
  const submit = actions.slice(actions.indexOf("submitRaceTime:"),
    actions.indexOf("getRaceRanking:"));
  check("ランキング記録は自分のIDで保存される",
    submit.includes("playerId: args.playerId") &&
      !submit.includes('playerId: ""'),
    "空のIDで保存すると全員の記録が1行に潰れる");
  check("サーバーも速い記録だけ上書きし順位を数える",
    submit.includes("const isBest = !prev || args.time < prev.time") &&
      submit.includes("const rank = 1 + rows.filter((r) => r.time < bestTime).length"),
    "上書き規則と順位計算");
  check("ランキング表示にコード的表示・英字略号なし",
    !shown.includes(">{e.playerId}") &&
      !/(?<![A-Za-z_])TA(?![A-Za-z_])/.test(shown) &&
      !shown.includes("SJ") && !shown.includes("JA") &&
      raceUi.includes("タイムアタック・オンラインランキング") &&
      raceUi.includes("ベストラップ"),
    "名前・動物名・タイムだけを表示");
  check("結果からもう1回走れる",
    raceUi.includes("もう一度タイムアタックする") &&
      raceUi.includes("startRace(result.mode)") &&
      raceUi.includes("ガレージでキャラとカートを選ぶ"),
    "もう一度・ガレージ・広間への入口");
  check("未開放の決闘・転生をガレージに出さない",
    !shown.includes("決闘") &&
      (!shown.includes("転生") || shown.includes("rebirthUnlocked")),
    "転生の言及は開放後の文だけ");
}

// ---------- rebirth keeps the garage ----------
{
  const save = G.defaultSave();
  save.quality = "normal";
  save.cleared = [1, 2, 3, 4, 5, 6, 7];
  save.crown = true;
  save.rebirthUnlockedEver = true;
  save.lifeEarned = 400_000_000;
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  fund(g, 2_000_000_000);
  for (const skin of G.SKINS) g.buySkin(skin.id, true);
  for (const kart of G.RACE_KARTS) g.buyRaceGear("kart", kart.id);
  for (const tire of G.RACE_TIRES) g.buyRaceGear("tire", tire.id);
  for (const kite of G.RACE_KITES) g.buyRaceGear("kite", kite.id);
  const equip = [g.save.skin, g.save.raceKart, g.save.raceTire, g.save.raceKite];
  const ok = g.rebirth() &&
    g.save.ownedSkins.length === 40 &&
    g.save.ownedRaceKarts.length === 11 &&
    g.save.ownedRaceTires.length === 6 &&
    g.save.ownedRaceKites.length === 6 &&
    [g.save.skin, g.save.raceKart, g.save.raceTire, g.save.raceKite]
      .every((v: string, i: number) => v === equip[i]);
  check("転生してもガレージの所持と装備が残る", ok,
    `所持=${g.save.ownedSkins.length}/${g.save.ownedRaceKarts.length}/` +
    `${g.save.ownedRaceTires.length}/${g.save.ownedRaceKites.length}`);
}

// ---------- server ranking, driven for real ----------
// Two clients register through the shipped actions against
// an in-memory database built from the shipped migrations:
// each record lands under its own player id (the empty-id
// bug collapsed every racer into one row), a slower run
// never overwrites, a faster run does, the ranking lists
// both in time order, and the stored ghost comes back.
{
  const { Database } = await import("bun:sqlite");
  const { drizzle } = await import("drizzle-orm/bun-sqlite");
  const { readdirSync } = await import("node:fs");
  const schema: any = await import("../server/src/schema.ts");
  const sqlite = new Database(":memory:");
  for (const file of readdirSync("drizzle").sort()) {
    if (!file.endsWith(".sql")) continue;
    const sql = readFileSync(`drizzle/${file}`, "utf8");
    for (const stmt of sql.split("--> statement-breakpoint"))
      if (stmt.trim()) sqlite.exec(stmt);
  }
  const db = drizzle(sqlite, { schema });
  const ctx: any = { viewer: { userId: "sim", isOwner: false }, db: () => db };
  const A: any = await import("../server/src/actions.ts");
  const TOTAL = 723 * 200 * 3;
  const rec = (time: number) => {
    const n = Math.round(time / 0.1);
    return Array.from({ length: n }, (_, i) =>
      [TOTAL * i / (n - 1), 0, 0, 0] as [number, number, number, number]);
  };
  const reg = (id: string, name: string, time: number) =>
    A.Actions.submitRaceTime.handler(ctx, {
      playerId: id, secret: `secret-${id}-0123456789`, name,
      skin: "akagitsune", kart: "standard", trackId: "stardust",
      time, lapTimes: [time / 3, time / 3, time / 3], rec: rec(time),
    });
  const a1 = await reg("kart-loop-a", "きつね", 150);
  const b1 = await reg("kart-loop-b", "ねこ", 140);
  check("オンライン登録が2人分それぞれ残る",
    a1.accepted && b1.accepted && a1.total === 1 && b1.total === 2 &&
      b1.rank === 1,
    `1人目 total=${a1.total} 2人目 total=${b1.total} rank=${b1.rank}`);
  const aSlow = await reg("kart-loop-a", "きつね", 160);
  check("オンラインでも遅い記録は上書きしない",
    aSlow.accepted && !aSlow.isBest && aSlow.bestTime === 150 &&
      aSlow.rank === 2,
    `best=${aSlow.bestTime} rank=${aSlow.rank}`);
  const aFast = await reg("kart-loop-a", "きつね", 135);
  check("オンラインでも速い記録で更新し1位になる",
    aFast.accepted && aFast.isBest && aFast.bestTime === 135 &&
      aFast.rank === 1 && aFast.total === 2,
    `best=${aFast.bestTime} rank=${aFast.rank} total=${aFast.total}`);
  const ranking = await A.Actions.getRaceRanking.handler(ctx,
    { playerId: "kart-loop-a", trackId: "stardust" });
  check("ランキングに記録がタイム順で載る",
    ranking.entries.length === 2 &&
      ranking.entries[0].name === "きつね" &&
      ranking.entries[0].time === 135 &&
      ranking.entries[1].name === "ねこ" &&
      ranking.entries[1].time === 140 &&
      ranking.myRank === 1,
    ranking.entries.map((e: any) => `${e.rank}位 ${e.name} ${e.time}秒`).join(" / "));
  const ghostRes = await A.Actions.getRaceGhost.handler(ctx,
    { playerId: "kart-loop-b", trackId: "stardust", targetPlayerId: "kart-loop-a" });
  check("保存したゴーストを次回取得できる",
    ghostRes.found && ghostRes.time === 135 && ghostRes.rec.length > 1000,
    `found=${ghostRes.found} time=${ghostRes.time} samples=${ghostRes.rec.length}`);
}
finish();
