// Duel patrol measurement (2026-12-23,
// SPEC-2026-12-23.5): CPU duel
// completion against an idle player, rated-CPU-only
// rating movement, respawn separation, and the winner
// banner -> gathering hall return, measured by driving
// the shipped Game headlessly (stub canvas/DOM, the
// techgate-sim pattern) plus source asserts on the
// server settlement gate.
//
//   bun sim/duel-patrol-sim.ts
//
// Checks:
//   idle     - a CPU duel finishes (target KO or the
//              decision clock) with zero player input,
//              in 1v1, FFA and team formats
//   rating   - only the rated-match CPU fallback moves
//              the rating, by exactly +-16; manual CPU,
//              FFA and team matches leave it untouched,
//              and the server settles only from a
//              timed-out rated queue
//   respawn  - every spawn pair on every map is at
//              least half the arena width apart, and a
//              measured respawn lands that far from the
//              killer (no instant re-KO loop)
//   return   - the winner banner shows first, then the
//              fox is back in the gathering hall
//   roster   - weapon counts (56 = 41 ranged + 15
//              melee, incl. 4 seasonal) and affiliation
//              markers; every weapon's shown price =
//              paid, seasonal weapons sell only in their
//              season (refused out of season, no coins
//              move, ownership unchanged)
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText")
      return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" ||
        p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData")
      return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () =>
    ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {},
  setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" },
  configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = {
  onHud() {}, onToast() {}, onSave() {}, onOffline() {},
  onOpenRebirth() {},
};

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

function makeGame() {
  const save = G.defaultSave();
  save.quality = "normal";
  save.cleared = [1, 2]; save.duelFoundEver = true; // gate found on floor 3
  const g: any = new G.Game(canvasStub, save, cb);
  g.started = true;
  return g;
}

// step at 60Hz with no input at all until the match ends
// (or the cap), watching respawn separation on the way
function idleMatch(g: any, capSec = 200) {
  let minRespawnDist = Infinity;
  let respawns = 0;
  let wasDead = false;
  let bannerAtEnd = "";
  const steps = Math.floor(capSec * 60);
  for (let i = 0; i < steps; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    const dead = g.pvpHp <= 0;
    if (wasDead && !dead && g.inArena && !g.matchOver) {
      respawns++;
      for (const b of g.bots) {
        if (b.dead) continue;
        const d = Math.hypot(
          (b.x + 18) - (g.px + 18), (b.y) - (g.py));
        if (d < minRespawnDist) minRespawnDist = d;
      }
    }
    wasDead = dead;
    if (g.matchOver) { bannerAtEnd = g.banner; break; }
  }
  return {
    over: g.matchOver, time: g.time, respawns,
    minRespawnDist, bannerAtEnd,
    myKills: g.myMatchKills,
    botKills: g.bots.map((b: any) => b.kills),
  };
}

// ---- roster + markers (unchanged by this slice) ----
{
  const melee = G.WEAPONS.filter((w: any) => w.kind === "melee").length;
  const seasonal = G.WEAPONS.filter((w: any) => w.season);
  check("weapons roster", G.WEAPONS.length === 56 &&
    G.WEAPONS.length - melee === 41 && melee === 15 &&
    seasonal.length === 4 &&
    ["christmas", "halloween", "newyear", "sakura"].every(
      (season) => seasonal.some((w: any) => w.season === season)),
    `total=${G.WEAPONS.length} ranged=${G.WEAPONS.length - melee} melee=${melee} seasonal=${seasonal.map((w: any) => `${w.id}:${w.season}`).join(",")}`);
  check("affiliation markers",
    G.AFFIL_SYMBOL.enemy === "▼" && G.AFFIL_SYMBOL.ally === "●" &&
    G.AFFIL_SYMBOL.self === "◆" &&
    G.AFFIL_COLOR.enemy === "#ef5350" &&
    G.AFFIL_COLOR.ally === "#42a5f5" &&
    G.AFFIL_COLOR.self === "#ffd93b",
    "enemy red ▼ / ally blue ● / self gold ◆");
}

// ---- respawn pair geometry, every map ----
{
  const half = G.FLOOR_W / 2;
  let worst = Infinity;
  let worstWhere = "";
  for (const map of G.ARENA_MAPS)
    map.pairs.forEach((pair: any, i: number) => {
      const d = Math.hypot(pair[1].x - pair[0].x,
        pair[1].yOff - pair[0].yOff);
      if (d < worst) { worst = d; worstWhere = `${map.name} pair${i}`; }
    });
  check("respawn pairs >= half arena width", worst >= half,
    `worst=${worst.toFixed(0)}px (${worstWhere}) half=${half}px width=${G.FLOOR_W}px`);
}

// ---- idle 1v1 CPU duel finishes, banner, hall return ----
{
  const g = makeGame();
  const ratingBefore = g.rating;
  const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
  check("cpu duel entry", entered && g.inArena, `mode=${g.arenaMode}`);
  const r = idleMatch(g);
  check("idle cpu duel finishes", r.over,
    `t=${r.time.toFixed(1)}s myKills=${r.myKills} botKills=${r.botKills.join(",")}`);
  check("winner banner before return",
    r.bannerAtEnd === "勝利！" || r.bannerAtEnd === "敗北…",
    `banner=${r.bannerAtEnd}`);
  check("manual cpu rating untouched",
    g.rating === ratingBefore && g.ratedCpuResult === "",
    `rating=${g.rating} ratedCpuResult="${g.ratedCpuResult}"`);
  check("respawn separation measured",
    r.respawns === 0 || r.minRespawnDist >= G.FLOOR_W / 2,
    `respawns=${r.respawns} minDist=${
      r.respawns ? r.minRespawnDist.toFixed(0) + "px" : "n/a"}`);
  // banner holds, then the fox flies to the gathering hall
  for (let i = 0; i < 60 * 6 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  check("returns to gathering hall after banner",
    !g.inArena && g.district === "集いの広間",
    `inArena=${g.inArena} district=${g.district}`);
}

// ---- idle FFA / team CPU matches finish, no rating ----
for (const mode of ["ffaCpu", "teamCpu"] as const) {
  const g = makeGame();
  const ratingBefore = g.rating;
  g.enterCpuArena(1, mode, 2, "all", 0);
  const r = idleMatch(g);
  check(`idle ${mode} finishes`, r.over,
    `t=${r.time.toFixed(1)}s myKills=${r.myKills} botKills=${r.botKills.join(",")}`);
  check(`${mode} rating untouched`,
    g.rating === ratingBefore && g.ratedCpuResult === "",
    `rating=${g.rating}`);
}

// ---- rated CPU fallback: exactly +-16, only there ----
{
  // loss by idling, with the fallback state the rated
  // queue timeout sets (cpuRatingEq = own rating)
  const g = makeGame();
  g.enterCpuArena(1, "cpu", 2, "all", 0);
  g.cpuRatingEq = g.rating;
  const before = g.rating;
  const r = idleMatch(g);
  check("rated cpu fallback idle finishes", r.over,
    `t=${r.time.toFixed(1)}s banner=${r.bannerAtEnd}`);
  check("rated cpu loss moves rating -16",
    g.ratedCpuResult === "loss" &&
    g.ratedCpuPredicted === Math.max(0, before - 16),
    `result=${g.ratedCpuResult} predicted=${g.ratedCpuPredicted} before=${before}`);
  // win side through the same settlement path
  const g2 = makeGame();
  g2.enterCpuArena(1, "cpu", 2, "all", 0);
  g2.cpuRatingEq = g2.rating;
  const before2 = g2.rating;
  g2.endMatch(true, "sim");
  check("rated cpu win moves rating +16",
    g2.ratedCpuResult === "win" &&
    g2.ratedCpuPredicted === before2 + 16,
    `result=${g2.ratedCpuResult} predicted=${g2.ratedCpuPredicted} before=${before2}`);
  // server gate: settlement only from a timed-out rated
  // queue, delta from the even-expectation Elo (K=32)
  const actions = readFileSync("server/src/actions.ts", "utf8");
  const expected = 1 / (1 + Math.pow(10, 0 / 400));
  const delta = Math.round(32 * (1 - expected));
  check("server rated-cpu settlement gate",
    actions.includes('fighter.matchState === "cancelled"') &&
    actions.includes('fighter.matchState === "waiting"') &&
    actions.includes("now - fighter.queueAt >= 58000") &&
    delta === 16,
    `pending=cancelled|waiting>=58s delta=${delta}`);
  // client queues a result only inside the fallback
  const game = readFileSync("client/src/game.ts", "utf8");
  check("client result queued only in fallback",
    game.includes("if (this.ratedCpuFallback() && !this.ratedCpuResult)") &&
    game.includes("this.cpuRatingEq = this.rating;"),
    "ratedCpuFallback gate present");
}


// ---- all 56 weapons: shown price = paid, ownership ----
// Every shipped weapon is enumerated with name, price and
// ownership state; sellable ones are bought headlessly at
// exactly the shown price, non-sellable ones (gamble /
// exploration drops, and seasonal weapons outside their
// season) refuse without spending or granting ownership.
{
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("shop shows the weapon price tag",
    app.includes("{fmtCoins(w.price)}枚") &&
    app.includes("？？？をコイン${fmtPrice(w.price)}枚で買う"),
    "buy button prints w.price, the amount buyWeapon spends");
  let sellable = 0, refused = 0, bad = "";
  for (const w of G.WEAPONS) {
    const g = makeGame();
    const startCoins = w.price + 12345;
    g.save.coins = startCoins;
    g.save.coinExp = 0;
    const ownedBefore = g.save.ownedWeapons.includes(w.id);
    const ok = g.buyWeapon(w.id);
    const paid = startCoins - g.save.coins;
    const ownedAfter = g.save.ownedWeapons.includes(w.id);
    console.log(
      `weapon ${w.name} ${w.kind === "melee" ? "近距離" : "遠距離"} ` +
      `価格=${w.price}枚 所持=${ownedBefore ? "所持済み" : "未所持"}` +
      `${w.gambleOnly ? " ギャンブル限定" : ""}` +
      `${w.exploreOnly ? " 探索入手" : ""}` +
      `${w.season ? ` 季節限定(${w.season}${G.seasonNow() === w.season ? "・当季" : "・季節外"})` : ""} ` +
      `購入=${ok ? "成立" : "不成立"} 支払=${paid}枚 ` +
      `購入後所持=${ownedAfter ? "あり" : "なし"}`);
    const seasonClosed = !!w.season && G.seasonNow() !== w.season;
    if (w.gambleOnly || w.exploreOnly || seasonClosed) {
      refused++;
      if (ok || paid !== 0 || ownedAfter !== ownedBefore)
        bad += ` ${w.id}:refused-but-changed`;
    } else if (ownedBefore) {
      if (!ok || paid !== 0 || !ownedAfter)
        bad += ` ${w.id}:owned-rebuy`;
    } else {
      sellable++;
      if (!ok || paid !== w.price || !ownedAfter ||
          g.save.weapon !== w.id)
        bad += ` ${w.id}:paid=${paid} price=${w.price}`;
    }
  }
  check("all 56 weapons price = payment, ownership lands",
    bad === "" && sellable + refused + 1 === 56,
    `sellable=${sellable} non-sellable=${refused} starter=1 seasonNow=${G.seasonNow()}${bad}`);
  // seasonal weapons, every season: in season the shown
  // price is paid and ownership lands; out of season the
  // sale is refused, no coins move, ownership does not
  // grow; an owned seasonal weapon stays equippable
  // out of season. Dates are faked per season so this
  // holds whatever day the patrol runs.
  const seasonDates: Record<string, Date> = {
    christmas: new Date(2026, 11, 23, 12),
    halloween: new Date(2026, 9, 28, 12),
    newyear: new Date(2027, 0, 3, 12),
    sakura: new Date(2027, 3, 1, 12),
  };
  const outOfSeason = new Date(2026, 5, 15, 12);
  const RealDate = Date;
  const withDate = (date: Date, fn: () => void) => {
    const fake = date.getTime();
    (globalThis as any).Date = class extends RealDate {
      constructor(...args: any[]) {
        super(...(args.length ? args : [fake]));
      }
      static now() { return fake; }
    };
    try { fn(); } finally { (globalThis as any).Date = RealDate; }
  };
  let seasonBad = "";
  const seasonDetail: string[] = [];
  for (const w of G.WEAPONS.filter((x: any) => x.season)) {
    withDate(seasonDates[w.season] as Date, () => {
      if (G.seasonNow() !== w.season)
        seasonBad += ` ${w.id}:season-window`;
      const g = makeGame();
      g.save.coins = w.price + 12345;
      g.save.coinExp = 0;
      const ok = g.buyWeapon(w.id);
      const paid = w.price + 12345 - g.save.coins;
      if (!ok || paid !== w.price ||
          !g.save.ownedWeapons.includes(w.id))
        seasonBad += ` ${w.id}:in-season ok=${ok} paid=${paid}`;
      seasonDetail.push(`${w.id}当季paid=${paid}`);
    });
    withDate(outOfSeason, () => {
      if (G.seasonNow() !== null)
        seasonBad += ` ${w.id}:out-date-is-season`;
      const g = makeGame();
      g.save.coins = w.price + 12345;
      g.save.coinExp = 0;
      const ownedBefore = g.save.ownedWeapons.length;
      const ok = g.buyWeapon(w.id);
      const paid = w.price + 12345 - g.save.coins;
      if (ok || paid !== 0 ||
          g.save.ownedWeapons.includes(w.id) ||
          g.save.ownedWeapons.length !== ownedBefore)
        seasonBad += ` ${w.id}:out-of-season ok=${ok} paid=${paid}`;
      // owned stays usable out of season, free to equip
      g.save.ownedWeapons.push(w.id);
      const equipOk = g.buyWeapon(w.id);
      const equipPaid = w.price + 12345 - g.save.coins;
      if (!equipOk || equipPaid !== 0 || g.save.weapon !== w.id)
        seasonBad += ` ${w.id}:owned-equip ok=${equipOk} paid=${equipPaid}`;
      seasonDetail.push(`${w.id}季節外paid=${paid}`);
    });
  }
  check("seasonal weapons sell only in season",
    seasonBad === "", seasonDetail.join(" ") + seasonBad);
}

// ---- two-weapon switch + weapon rules in a match ----
{
  const g = makeGame();
  g.save.coins = 10_000_000_000;
  g.save.coinExp = 0;
  const ranged = G.WEAPONS.filter((w: any) => w.kind !== "melee" &&
    !w.gambleOnly && !w.exploreOnly && w.price > 0);
  const melee = G.WEAPONS.filter((w: any) => w.kind === "melee" &&
    !w.gambleOnly && !w.exploreOnly);
  g.buyWeapon(ranged[0].id);
  g.buyWeapon(ranged[1].id);
  g.buyWeapon(melee[0].id);
  g.buyWeapon(melee[1].id);
  // free rule: switch between the two held weapons mid-match
  g.equipWeapon(ranged[0].id);
  g.equipWeapon2(melee[0].id);
  g.enterCpuArena(1, "cpu", 2, "all", 0);
  const handBefore = g.save.weapon;
  const switched = g.switchWeapon();
  check("mid-match two-weapon switch",
    switched && g.save.weapon === melee[0].id &&
    g.save.weapon2 === handBefore && g.switchWeapon() &&
    g.save.weapon === handBefore,
    `hand=${handBefore}->${melee[0].id}->${handBefore}`);
  // gun-only: loadout fits ranged only, melee switch refused
  // cg-round68: ロビーへ戻ってから入り直す実際の流れに合わせる
  // （同じ試合への連打は59巡目のガードで作り直されない）
  g.leaveArena(true);
  g.enterCpuArena(1, "cpu", 2, "gun", 0);
  const gunHand = G.weaponById(g.save.weapon);
  const gunBack = g.save.weapon2
    ? G.weaponById(g.save.weapon2) : null;
  g.save.weapon2 = melee[0].id; // force a violating back slot
  const gunSwitch = g.switchWeapon();
  check("gun-only refuses melee",
    gunHand.kind !== "melee" &&
    (gunBack === null || gunBack.kind !== "melee") &&
    !gunSwitch && g.save.weapon === gunHand.id,
    `hand=${gunHand.name} back=${gunBack?.name ?? "なし"} switch=${gunSwitch}`);
  // sword-only: melee only, ranged switch refused, and
  // body-boost skills (boots / feather / gear) switch off
  g.save.bootsLv = 10;
  g.save.featherLv = 2;
  g.leaveArena(true); // cg-round68: ロビー経由で入り直す
  g.enterCpuArena(1, "cpu", 2, "sword", 0);
  const swordHand = G.weaponById(g.save.weapon);
  const swordBack = g.save.weapon2
    ? G.weaponById(g.save.weapon2) : null;
  const swordSpeed = g.speed;
  const swordAir = g.airJumpMax;
  g.save.weapon2 = ranged[0].id;
  const swordSwitch = g.switchWeapon();
  g.weaponRule = "all";
  const freeSpeed = g.speed;
  const freeAir = g.airJumpMax;
  check("sword-only refuses ranged",
    swordHand.kind === "melee" &&
    (swordBack === null || swordBack.kind === "melee") &&
    !swordSwitch && g.save.weapon === swordHand.id,
    `hand=${swordHand.name} back=${swordBack?.name ?? "なし"} switch=${swordSwitch}`);
  check("sword-only disables body-boost skills",
    swordSpeed < freeSpeed && swordAir === freeAir - 2,
    `speed sword=${swordSpeed.toFixed(1)} free=${freeSpeed.toFixed(1)} ` +
    `airJumps sword=${swordAir} free=${freeAir} (bootsLv10 featherLv2)`);
  check("bots also carry rule-fitting pairs",
    g.bots.every((b: any) =>
      G.weaponFitsRule(G.weaponById(b.weapon), "sword") &&
      G.weaponFitsRule(G.weaponById(b.weapon2), "sword")),
    `bots=${g.bots.map((b: any) => b.weapon).join(",")}`);
}

// ---- spectate: all / follow / free camera, cycle, zoom,
//      return to the gathering hall (2026-12-22 slice 2) ----
// Two fighters are injected into the presence maps the
// heartbeat fills; draw() is stepped headlessly so the
// camera focus math itself is measured, not just the mode
// flags. The spectator seat must never move.
{
  const g = makeGame();
  g.district = "集いの広間";
  g.districtId = 1;
  const homeX = g.px, homeY = g.py;
  g.enterSpectate(0);
  check("spectate entry",
    g.spectating && g.district === "決闘場・観戦席" &&
    g.specMode === "all" && g.specZoom === 1 && g.bots.length === 0,
    `district=${g.district} mode=${g.specMode} zoom=${g.specZoom}`);
  const seatX = g.px, seatY = g.py;
  const fighters = [
    { id: "sim-fighter-a", name: "あか", cx: 700 },
    { id: "sim-fighter-b", name: "あお", cx: 1900 },
  ];
  for (const f of fighters) {
    g.onlineRt.set(f.id, {
      id: f.id, name: f.name, cx: f.cx, cy: g.py,
      x: f.cx, y: g.py, skin: "akagitsune", pet: "none",
      hat: "none", outfit: "none", facing: 1, pose: "idle",
      place: "決闘場", emote: "", emoteSeq: 0, emoteAt: 0,
      seenAt: Date.now(), vx: 0, vy: 0, emoteStart: 0,
    });
    g.pvpFighters.set(f.id,
      { id: f.id, name: f.name, mode: "duel", hp: 100, maxHp: 100 });
  }
  g.frameDt = 1 / 60;
  const settle = (frames = 240) => {
    for (let i = 0; i < frames; i++) g.draw();
    return g.camX + g.viewW / 2;
  };
  // 全体: focus is the fighters' midpoint (+17 = PW/2)
  const mid = settle();
  check("spectate all frames midpoint",
    Math.abs(mid - (1300 + 17)) < 60,
    `camCenter=${mid.toFixed(0)} midpoint=${1300 + 17} viewW=${g.viewW.toFixed(0)}`);
  // 選手切替 -> 追従 on the first, then the second fighter
  g.spectateCycleTarget(1);
  const followA = settle();
  check("spectate cycle to follow first fighter",
    g.specMode === "follow" && g.specTargetId === "sim-fighter-a" &&
    Math.abs(followA - (700 + 17)) < 60,
    `target=${g.specTargetId} camCenter=${followA.toFixed(0)} want=${700 + 17}`);
  g.spectateCycleTarget(1);
  const followB = settle();
  check("spectate cycle to second fighter",
    g.specTargetId === "sim-fighter-b" &&
    Math.abs(followB - (1900 + 17)) < 60,
    `target=${g.specTargetId} camCenter=${followB.toFixed(0)} want=${1900 + 17}`);
  g.spectateCycleTarget(-1);
  check("spectate cycle back",
    g.specTargetId === "sim-fighter-a", `target=${g.specTargetId}`);
  // 拡大: zoom in/out with hard clamps 0.55..2.2
  for (let i = 0; i < 12; i++) g.spectateZoomBy(1.2);
  const zoomMax = g.specZoom;
  for (let i = 0; i < 24; i++) g.spectateZoomBy(1 / 1.2);
  check("spectate zoom clamps",
    zoomMax === 2.2 && g.specZoom === 0.55,
    `max=${zoomMax} min=${g.specZoom}`);
  g.spectateReset();
  check("spectate reset to all/100%",
    g.specMode === "all" && g.specZoom === 1,
    `mode=${g.specMode} zoom=${g.specZoom}`);
  // 自由: starts at the current camera centre, arrow keys
  // roam the camera only, the seat never moves
  settle();
  g.spectateSetMode("free");
  const freeStartX = g.specX;
  g.input.right = true;
  for (let i = 0; i < 60; i++) g.draw();
  g.input.right = false;
  check("spectate free camera roams, seat stays",
    g.specMode === "free" && g.specX > freeStartX + 100 &&
    g.px === seatX && g.py === seatY,
    `specX ${freeStartX.toFixed(0)}->${g.specX.toFixed(0)} seat=(${g.px},${g.py})`);
  // 広間復帰: leave returns to the exact entry spot/district
  const left = g.leaveArena();
  check("spectate returns to gathering hall",
    left && !g.inArena && g.district === "集いの広間" &&
    g.px === homeX && g.py === homeY,
    `district=${g.district} pos=(${g.px},${g.py}) home=(${homeX},${homeY})`);
  // UI entry points exist (buttons wired to the same calls)
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("spectate UI controls wired",
    app.includes("spectateSetMode") && app.includes("spectateCycleTarget") &&
    app.includes("spectateZoomBy") && app.includes("ロビーへ戻る"),
    "全体/追従/自由・選手切替・拡大・ロビーへ戻る");
}

// ---- trade board: shown price = paid, ownership moves,
//      cancel returns, double grant = 0 (slice 2) ----
// The shipped server handlers run against an in-memory
// database built from the shipped migrations; the real
// app.db is never touched. Client ownership moves through
// the shipped grantItem/removeItem the app calls.
{
  const { Database } = await import("bun:sqlite");
  const { drizzle } = await import("drizzle-orm/bun-sqlite");
  const { readdirSync } = await import("node:fs");
  const sqlite = new Database(":memory:");
  for (const file of readdirSync("drizzle")
      .filter((f: string) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(`drizzle/${file}`, "utf8");
    for (const stmt of sql.split("--> statement-breakpoint"))
      if (stmt.trim()) sqlite.exec(stmt);
  }
  const db = drizzle(sqlite);
  const ctx: any = { db: () => db };
  const { Actions }: any = await import("../server/src/actions.ts");
  const call = (name: string, args: any) =>
    Actions[name].handler(ctx, args);
  const seller = { playerId: "sim-seller-1", secret: "sim-secret-seller-01", name: "売り手" };
  const buyer = { playerId: "sim-buyer-1", secret: "sim-secret-buyer-001", name: "買い手" };
  const buyer2 = { playerId: "sim-buyer-2", secret: "sim-secret-buyer-002", name: "二人目" };
  await call("walletDeposit", { ...buyer, amount: 10000 });
  await call("walletDeposit", { ...buyer2, amount: 10000 });

  const sellerGame = makeGame();
  const buyerGame = makeGame();
  const hat = G.HATS[1]; // 星のキャップ
  sellerGame.grantItem("hat", hat.id);
  const PRICE = 1234;
  const posted = await call("tradePost",
    { ...seller, kind: "hat", itemId: hat.id, price: PRICE });
  const offer = posted.offers.find((o: any) => o.itemId === hat.id);
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("trade listing shows the posted price",
    posted.ok && !!offer && offer.price === PRICE &&
    app.includes("{fmtPrice(offer.price)}枚") &&
    app.includes("コイン${fmtCoins(offer.price)}枚で買う"),
    `offer price=${offer?.price} posted=${PRICE}, board prints offer.price`);
  // 自分の出品は買えない / 残高不足は買えない
  const ownBuy = await call("tradeBuy", { ...seller, offerId: offer.id });
  const poor = { playerId: "sim-buyer-3", secret: "sim-secret-buyer-003", name: "貧乏" };
  const poorBuy = await call("tradeBuy", { ...poor, offerId: offer.id });
  check("trade refuses own listing and short wallet",
    !ownBuy.ok && !poorBuy.ok && ownBuy.boughtItemId === "" &&
    poorBuy.boughtItemId === "",
    `own="${ownBuy.reason}" poor="${poorBuy.reason}"`);
  // 購入: 表示価格ちょうど支払い、売り手へ同額、所持移転
  const bought = await call("tradeBuy", { ...buyer, offerId: offer.id });
  const sellerState = await call("tradeSync", { ...seller });
  const soldEvent = sellerState.events.find((e: any) => e.kind === "sold");
  if (bought.ok && bought.boughtItemId)
    buyerGame.grantItem(bought.boughtKind, bought.boughtItemId);
  if (soldEvent) sellerGame.removeItem(soldEvent.itemKind, soldEvent.itemId);
  check("trade buy pays shown price exactly",
    bought.ok && bought.wallet === 10000 - PRICE &&
    sellerState.wallet === PRICE,
    `buyer wallet=${bought.wallet} (10000-${PRICE}) seller wallet=${sellerState.wallet}`);
  check("trade ownership moves seller -> buyer",
    buyerGame.ownsItem("hat", hat.id) &&
    !sellerGame.ownsItem("hat", hat.id) &&
    !!soldEvent && soldEvent.coins === PRICE,
    `buyer owns=${buyerGame.ownsItem("hat", hat.id)} seller owns=${sellerGame.ownsItem("hat", hat.id)}`);
  // 二重付与0: 同じ出品をもう一度買っても何も起きない
  const again = await call("tradeBuy", { ...buyer2, offerId: offer.id });
  const buyer2State = await call("tradeSync", { ...buyer2 });
  check("trade double grant is zero (sequential)",
    !again.ok && again.boughtItemId === "" &&
    buyer2State.wallet === 10000,
    `again ok=${again.ok} buyer2 wallet=${buyer2State.wallet}`);
  // 同時購入でも付与は1回だけ
  const outfit = G.OUTFITS[1];
  sellerGame.grantItem("outfit", outfit.id);
  const posted2 = await call("tradePost",
    { ...seller, kind: "outfit", itemId: outfit.id, price: 2000 });
  const offer2 = posted2.offers.find((o: any) => o.itemId === outfit.id);
  const sellerBefore = (await call("tradeSync", { ...seller })).wallet;
  const [raceA, raceB] = await Promise.all([
    call("tradeBuy", { ...buyer, offerId: offer2.id }),
    call("tradeBuy", { ...buyer2, offerId: offer2.id }),
  ]);
  const sellerAfter = (await call("tradeSync", { ...seller })).wallet;
  check("trade double grant is zero (concurrent)",
    [raceA, raceB].filter((r: any) => r.ok && r.boughtItemId).length === 1 &&
    sellerAfter - sellerBefore === 2000,
    `grants=${[raceA, raceB].filter((r: any) => r.ok && r.boughtItemId).length} seller +${sellerAfter - sellerBefore}`);
  // 取消返却: 他人は取り下げられず、自分の取消で品は手元に
  // 残り、コインは動かず、以後は買えない
  const hat2 = G.HATS[2];
  sellerGame.grantItem("hat", hat2.id);
  const posted3 = await call("tradePost",
    { ...seller, kind: "hat", itemId: hat2.id, price: 3000 });
  const offer3 = posted3.offers.find((o: any) => o.itemId === hat2.id);
  await call("tradeCancel", { ...buyer, offerId: offer3.id });
  const stillOpen = (await call("tradeSync", { ...buyer }))
    .offers.some((o: any) => o.id === offer3.id);
  const sellerWalletBefore = (await call("tradeSync", { ...seller })).wallet;
  await call("tradeCancel", { ...seller, offerId: offer3.id });
  const afterCancel = await call("tradeSync", { ...seller });
  const buyCancelled = await call("tradeBuy", { ...buyer, offerId: offer3.id });
  check("trade cancel returns item, moves no coins",
    stillOpen &&
    !afterCancel.offers.some((o: any) => o.id === offer3.id) &&
    afterCancel.wallet === sellerWalletBefore &&
    sellerGame.ownsItem("hat", hat2.id) &&
    !buyCancelled.ok && buyCancelled.boughtItemId === "",
    `other-cancel ignored=${stillOpen} seller owns=${sellerGame.ownsItem("hat", hat2.id)} wallet=${afterCancel.wallet}`);
}

// ---- rated fallback timing + server settlement
// (2026-12-22, SPEC-2026-12-22.1) ----
// The rated search asks the server to drop the queue at
// 20s; the arena heartbeat (90ms) carries the request and
// the "cancelled" answer back, so the CPU takes over
// inside 18-25s, tuned to the player's own rating. A
// casual search never falls back. On the server, the
// shipped heartbeat handler settles the fallback result
// at exactly +-16 once, and a result reported without a
// timed-out rated queue (manual CPU / casual / FFA /
// team) moves nothing.
{
  const g = makeGame();
  g.rating = 1640;
  const entered = g.enterArena("rated", 2, "all", 0);
  const t0 = g.time;
  let cancelAt = -1;
  for (let i = 0; i < 60 * 30 && cancelAt < 0; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.ratedCancelPending) cancelAt = g.time - t0;
  }
  check("rated search requests CPU fallback at 18-25s",
    entered && cancelAt >= 18 && cancelAt <= 25 &&
      g.arenaMode === "rated" && g.cpuRatingEq === 0,
    `cancel requested at ${cancelAt.toFixed(2)}s mode=${g.arenaMode}`);
  // the server's "cancelled" answer on the next heartbeat
  // (90ms in the arena) starts the fallback immediately
  g.applyPvpState(
    { rating: 1640, matchState: "cancelled" }, Date.now());
  const fallbackAt = g.time - t0;
  check("rated fallback CPU is tuned to own rating",
    g.arenaMode === "cpu" && g.cpuRatingEq === 1640 &&
      g.bots.length === 1 && fallbackAt >= 18 && fallbackAt <= 25,
    `fallback at ${fallbackAt.toFixed(2)}s cpuRatingEq=${g.cpuRatingEq} bots=${g.bots.length} skill=${g.cpuSkill.toFixed(2)}`);
  const before = g.rating;
  g.endMatch(true, "sim");
  check("rated fallback win predicts +16",
    g.ratedCpuResult === "win" &&
      g.ratedCpuPredicted === before + 16,
    `predicted=${g.ratedCpuPredicted} before=${before}`);
  // casual online search: no fallback clock at all
  const g2 = makeGame();
  g2.enterArena("online", 2, "all", 0);
  for (let i = 0; i < 60 * 30; i++) {
    g2.update(1 / 60);
    if (g2.particles.length > 400) g2.particles = [];
  }
  const rating2 = g2.rating;
  g2.endMatch(true, "sim");
  check("casual search never falls back, rating untouched",
    g2.arenaMode === "online" && g2.cpuRatingEq === 0 &&
      !g2.ratedCancelPending && g2.rating === rating2 &&
      g2.ratedCpuResult === "",
    `mode=${g2.arenaMode} cpuRatingEq=${g2.cpuRatingEq} rating=${g2.rating}`);
  // server settlement through the shipped heartbeat
  const { Database } = await import("bun:sqlite");
  const { drizzle } = await import("drizzle-orm/bun-sqlite");
  const { readdirSync } = await import("node:fs");
  const sqlite = new Database(":memory:");
  for (const file of readdirSync("drizzle")
      .filter((f: string) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(`drizzle/${file}`, "utf8");
    for (const stmt of sql.split("--> statement-breakpoint"))
      if (stmt.trim()) sqlite.exec(stmt);
  }
  const db = drizzle(sqlite);
  const ctx: any = { db: () => db };
  const { Actions }: any = await import("../server/src/actions.ts");
  const beat = (id: string, extra: any = {}) =>
    Actions.onlineSync.handler(ctx, {
      me: {
        id, name: "sim", skin: "akagitsune", pet: "none",
        x: 500, y: 600, facing: 1, pose: "idle",
        place: "決闘場", emote: "", emoteSeq: 0,
        emblems: 0, seals: 0, rebirths: 0, altarLv: 0,
        crown: false, discovered: 3, weapon: "pachinko",
        weaponLv: 0, maxHp: 100, inArena: true,
        arenaMode: "rated", arenaSession: 1, ...extra,
      },
      secret: `sim-secret-${id}-0001`, chatSince: 0,
    });
  // win side: queue -> cancel -> report win -> +16 once
  const q1 = await beat("sim-rated-win");
  const c1 = await beat("sim-rated-win", { ratedCancel: true });
  const w1 = await beat("sim-rated-win",
    { arenaMode: "duel", ratedCpuResult: "win" });
  const w2 = await beat("sim-rated-win",
    { arenaMode: "duel", ratedCpuResult: "win" });
  check("server settles rated CPU win at +16 exactly once",
    q1.pvp.matchState === "waiting" &&
      c1.pvp.matchState === "cancelled" &&
      w1.pvp.rating === 1516 && w1.pvp.ratedCpuAck === true &&
      w2.pvp.rating === 1516,
    `queue=${q1.pvp.matchState} cancel=${c1.pvp.matchState} rating 1500->${w1.pvp.rating}->${w2.pvp.rating}`);
  // loss side: queue -> cancel -> report loss -> -16
  await beat("sim-rated-loss");
  await beat("sim-rated-loss", { ratedCancel: true });
  const l1 = await beat("sim-rated-loss",
    { arenaMode: "duel", ratedCpuResult: "loss" });
  check("server settles rated CPU loss at -16",
    l1.pvp.rating === 1484 && l1.pvp.ratedCpuAck === true,
    `rating 1500->${l1.pvp.rating}`);
  // no timed-out rated queue behind it: a reported result
  // from a manual CPU / casual / FFA / team seat is inert
  for (const mode of ["duel", "ffa", "team2"]) {
    const id = `sim-plain-${mode}`;
    await beat(id, { arenaMode: mode });
    const r = await beat(id,
      { arenaMode: mode, ratedCpuResult: "win" });
    check(`server rating untouched without rated queue (${mode})`,
      r.pvp.rating === 1500,
      `mode=${mode} rating=${r.pvp.rating}`);
  }
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
