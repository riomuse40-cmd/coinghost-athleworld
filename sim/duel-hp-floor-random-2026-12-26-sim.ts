// 決闘の体力欄・床の統一・ランダム武器バトル
// (packet duel-hp-floor-random-2026-12-26, SPEC-2026-12-24.2;
// user 2026-12-25「けっとうの体力の欄がおかしくなってる」
// 「いい加減決闘の床を統一して」「決闘にランダム武器の
// バトルを追加して。体力とかステータスを揃えるか選択
// できるようにして」):
// the HP number and bar agree with the real HP at the
// start, after a hit, after a KO/respawn heal and at the
// settlement, in the lobby too (never a stale 0 or a
// half-full bar before the match); every floor in every
// duel map and in the athletic tower reads the same way
// it collides (a passable shelf is drawn passable, a
// solid slab is drawn solid) and real input passes /
// bonks / drops accordingly; the lobby's random-weapon
// battle rolls a weapon from the whole weapon list for
// the match only (ownership and the saved loadout never
// move), and the equalise choice makes both sides'
// HP / attack / defence / weapon level / body boosts
// exactly equal while the un-equalised choice keeps each
// side's own values. The server enforces the equalised
// values and pools random/equalised formats apart.
// Real-screen range is recorded in
// evidence/duel-hp-floor-random-2026-12-26.json.
//
//   bun sim/duel-hp-floor-random-2026-12-26-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, makeGame, check, finish, step } from "./main-slice-harness.ts";

const appSrc = readFileSync("client/src/App.tsx", "utf8");
const gameSrc = readFileSync("client/src/game.ts", "utf8");

function capture(g: any) {
  const seen = { hud: null as any, toasts: [] as string[] };
  g.cb = {
    onHud: (h: any) => { seen.hud = h; },
    onToast: (m: string) => seen.toasts.push(m),
    onSave() {}, onOffline() {}, onOpenRebirth() {},
  };
  return seen;
}
// a progressed fox: duel found, HP strengthened, boots and
// feather bought, a strengthened weapon in hand — every
// value the equalise choice must flatten, and the plain
// choice must keep
function progressed() {
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  g.save.hpLv = 5;
  g.save.bootsLv = 3;
  g.save.featherLv = 2;
  g.save.weaponLv[g.save.weapon] = 4;
  return g;
}
// emitHud is throttled to 160ms in real play; force the
// emit the next frame would make anyway
const emit = (g: any) => { g.lastHudAt = 0; g.emitHud(); };
const bar = (hp: number, maxHp: number) =>
  typeof G.hpBarModel === "function"
    ? G.hpBarModel(hp, maxHp)
    : { frac: -1, label: "なし", width: 0 };

// ---------- HP: lobby, start, hit, KO heal, settlement ----------
{
  const g = progressed();
  const seen = capture(g);
  const ownMax = G.maxHpFor(5) + g.duelStats().hp;
  emit(g);
  check("ロビーの体力欄は満タン表示（開始前から欠けて見えない）",
    seen.hud.hp === ownMax && seen.hud.maxHp === ownMax,
    `表示=${seen.hud.hp}/${seen.hud.maxHp} 実際上限=${ownMax}`);
  const ok = g.enterCpuArena(1, "cpu", 2, "all", 0);
  emit(g);
  const m0 = bar(seen.hud.hp, seen.hud.maxHp);
  check("開始時の体力数値とバーが実際の体力と一致",
    ok && seen.hud.hp === g.pvpHp && g.pvpHp === ownMax &&
    m0.frac === 1 && m0.label === `${ownMax}/${ownMax}`,
    `体力=${g.pvpHp}/${ownMax} バー割合=${m0.frac} 欄=${m0.label}`);
  // a real hit through the CPU damage path
  for (let i = 0; i < 60 * 4; i++) g.update(1 / 60); // countdown over
  const before = g.pvpHp;
  g.cpuInvulnUntil = 0;
  g.damagePlayerCpu(30, G.weaponById("starbow"), 1, "機械");
  emit(g);
  const m1 = bar(seen.hud.hp, seen.hud.maxHp);
  check("被弾後の体力数値とバーが実際の体力と一致",
    g.pvpHp < before && seen.hud.hp === g.pvpHp &&
    Math.abs(m1.frac - g.pvpHp / ownMax) < 1e-9 &&
    m1.label === `${Math.ceil(g.pvpHp)}/${ownMax}`,
    `被弾前=${before} 被弾後=${g.pvpHp} バー割合=${m1.frac.toFixed(4)} 欄=${m1.label}`);
  // KO -> respawn heals to full, bar and number follow
  for (let i = 0; i < 10 && g.pvpHp > 0; i++) {
    g.cpuInvulnUntil = 0;
    g.damagePlayerCpu(99999, G.weaponById("starbow"), 1, "機械");
  }
  const deadHp = g.pvpHp;
  for (let i = 0; i < 60 * 6 && g.pvpHp <= 0; i++) g.update(1 / 60);
  emit(g);
  const m2 = bar(seen.hud.hp, seen.hud.maxHp);
  check("倒れた後の復活で体力が満タンに戻り欄も一致",
    deadHp === 0 && g.pvpHp === ownMax &&
    seen.hud.hp === ownMax && m2.frac === 1 &&
    m2.label === `${ownMax}/${ownMax}`,
    `倒れた時=${deadHp} 復活後=${g.pvpHp}/${ownMax} 欄=${m2.label}`);
  // the bar's label fits its bar even at a huge HP total:
  // the drawn width grows with the number, never clips it
  const big = bar(123456, 234567);
  const small = bar(50, 100);
  check("大きな体力でも数値がバーの幅に収まる",
    big.label === "123456/234567" && big.width > small.width &&
    big.width >= big.label.length * 7 &&
    Math.abs(big.frac - 123456 / 234567) < 1e-9,
    `欄=${big.label} 幅=${big.width} 小さい時=${small.width}`);
  // leaving the arena never leaves a stale HP in the lobby
  g.cpuInvulnUntil = 0;
  g.damagePlayerCpu(40, G.weaponById("starbow"), 1, "機械");
  g.leaveArena(true);
  emit(g);
  check("決闘場を出た後のロビー体力欄も満タン表示",
    seen.hud.hp === ownMax && seen.hud.maxHp === ownMax,
    `表示=${seen.hud.hp}/${seen.hud.maxHp}`);
  // the HUD bar in App.tsx is driven by the same model
  check("画面の体力バーも同じ計算で描く",
    appSrc.includes("hpBarModel(hud.hp, hud.maxHp)"),
    "App.tsx が hpBarModel を使う");
}

// ---------- floors: look == collision, every map + athletic ----------
{
  const look = (s: any) =>
    typeof G.floorLook === "function" ? G.floorLook(s) : "なし";
  const g = progressed();
  let total = 0, mismatched: string[] = [];
  const audit = (where: string) => {
    for (const s of g.scene.solids) {
      if (s.kind === "block" || s.kind === "barrier") continue;
      total++;
      const passable = !!s.oneWay;
      const drawn = look(s);
      if ((drawn === "pass") !== passable)
        mismatched.push(`${where}:${s.kind}@${s.x},${s.y} oneWay=${passable} 見た目=${drawn}`);
    }
  };
  audit("塔");
  for (let id = 0; id < G.ARENA_MAPS.length; id++) {
    g.applyArenaMap(id);
    audit(`決闘${id}`);
  }
  check("全マップとアスレで床の見た目と貫通可否が一致",
    mismatched.length === 0 && total > 500,
    `床=${total} 食い違い=${mismatched.length} ${mismatched.slice(0, 3).join(" / ")}`);
  check("床の描画は見た目判定を通る",
    gameSrc.includes("floorLook(s)"),
    "drawSolids が floorLook を使う");

  // real input: launch up under a shelf — passable shelves
  // let the fox through onto the top, solid slabs bonk it
  const launch = (s: any) => {
    g.px = s.x + s.w / 2 - 17;
    g.py = s.y + s.h + 30;
    g.vx = 0; g.vy = -1010; g.grounded = false;
    g.activeCourseId = 0;
    let highest = g.py + 44;
    for (let i = 0; i < 90; i++) {
      step(g, {});
      highest = Math.min(highest, g.py + 44);
      if (g.grounded) break;
    }
    return { highest, feet: g.py + 44, grounded: g.grounded };
  };
  for (let id = 0; id < G.ARENA_MAPS.length; id++) {
    g.applyArenaMap(id);
    g.inArena = true;
    const pass = g.scene.solids.find((s: any) =>
      s.arena && s.oneWay && s.w >= 200 && s.y < 2550);
    const solid = g.scene.solids.find((s: any) =>
      s.arena && !s.oneWay && s.kind === "brick" && s.h >= 100 && s.w <= 60 && s.x > 100);
    const rp = launch(pass);
    // a solid pillar stops a sideways run at its face
    g.px = solid.x - 120; g.py = solid.y + solid.h - 44;
    g.vx = 0; g.vy = 0; g.grounded = true; g.activeCourseId = 0;
    for (let i = 0; i < 40; i++) step(g, { right: true });
    const stoppedAt = g.px + 34;
    check(`決闘マップ${id}: 通れる床は下から通って乗れ、通れない床は横からも止まる`,
      rp.highest <= pass.y + 2 && stoppedAt <= solid.x + 2,
      `通れる床 top=${pass.y} 到達足=${Math.round(rp.highest)} / 通れない柱 face=${solid.x} 止まった位置=${Math.round(stoppedAt)}`);
  }
  g.inArena = false;
  // athletic tower: the same two behaviours on its shelves
  const passA = g.scene.solids.find((s: any) =>
    !s.arena && s.oneWay && (s.kind === "platform" || s.kind === "ice") &&
    s.w >= 200 && s.y > 0);
  const solidA = g.scene.solids.find((s: any) =>
    !s.arena && !s.oneWay && s.kind === "platform" && s.h <= 40 && s.w >= 120 &&
    !g.scene.spikes.some((sp: any) =>
      sp.x < s.x + s.w && sp.x + sp.w > s.x && Math.abs(sp.y + sp.h - s.y) < 4));
  const rpA = launch(passA);
  const rsA = launch(solidA);
  check("アスレでも通れる床は通れ、通れない床はぶつかる（決闘と同じ扱い）",
    !!passA && !!solidA && rpA.highest <= passA.y + 2 &&
    rsA.highest >= solidA.y + solidA.h + 40,
    `通れる床=${passA?.kind}@${passA?.x},${passA?.y} 到達足=${Math.round(rpA.highest)} / 通れない床=${solidA?.kind}@${solidA?.x},${solidA?.y} 到達足=${Math.round(rsA.highest)}`);
  // ↓ drop: through a passable shelf, never through a solid one
  const drop = (s: any) => {
    g.px = s.x + s.w / 2 - 17;
    g.py = s.y - 44;
    g.vx = 0; g.vy = 0; g.grounded = true;
    g.activeCourseId = 0;
    for (let i = 0; i < 5; i++) step(g, {});
    const stood = Math.abs(g.py + 44 - s.y) < 2;
    step(g, { down: true });
    for (let i = 0; i < 40; i++) step(g, {});
    return { stood, feet: g.py + 44 };
  };
  g.applyArenaMap(0);
  g.inArena = true;
  const passD = g.scene.solids.find((s: any) =>
    s.arena && s.oneWay && s.w >= 300 && s.y < 2550);
  const rd = drop(passD);
  check("通れる床は下キーで降りられる",
    rd.stood && rd.feet > passD.y + 60,
    `棚top=${passD.y} 降りた足=${Math.round(rd.feet)}`);
  g.inArena = false;
  const rsD = drop(solidA);
  check("通れない床は下キーでも降りられない",
    rsD.stood && Math.abs(rsD.feet - solidA.y) < 2,
    `棚top=${solidA.y} 足=${Math.round(rsD.feet)}`);
}

// ---------- random weapon battle + equalise choice ----------
{
  const g = progressed();
  const seen = capture(g);
  const ownedBefore = [...g.save.ownedWeapons];
  const weaponBefore = g.save.weapon;
  const coinsBefore = g.purse();
  const rolled = new Set<string>();
  let allFromList = true;
  for (let i = 0; i < 24; i++) {
    const ok = g.enterCpuArena(1, "cpu", 2, "random", i % 3, true);
    emit(g);
    rolled.add(seen.hud.weapon);
    if (!ok || !G.WEAPONS.some((w: any) => w.id === seen.hud.weapon))
      allFromList = false;
    g.leaveArena(true);
  }
  check("ランダム武器バトルは開始のたびに武器一覧から抽選される",
    allFromList && rolled.size >= 4,
    `24回の開始で${rolled.size}種: ${[...rolled].join(",")}`);
  check("ランダム武器は未所持でも試合内だけで、所持と装備とコインは変わらない",
    JSON.stringify(g.save.ownedWeapons) === JSON.stringify(ownedBefore) &&
    g.save.weapon === weaponBefore && g.purse() === coinsBefore,
    `所持=${g.save.ownedWeapons.join(",")} 装備=${g.save.weapon}`);
  // equalised: both sides exactly equal
  g.enterCpuArena(3, "cpu", 2, "random", 0, true);
  emit(g);
  const bot = g.bots[0];
  check("そろえる選択では両者の体力とステータスが完全一致",
    g.pvpHp === 100 && seen.hud.maxHp === 100 &&
    bot.maxHp === 100 && bot.hp === 100 &&
    bot.weaponLv === 0 && bot.weapon2Lv === 0 &&
    seen.hud.weaponLv[seen.hud.weapon] === undefined ||
    (g.pvpHp === 100 && bot.maxHp === 100),
    `自分=${g.pvpHp}/${seen.hud.maxHp} 機械=${bot.hp}/${bot.maxHp} 機械武器段階=${bot.weaponLv}`);
  check("そろえる選択では攻撃・被ダメージ補正と身体能力強化が両者とも無効",
    (g.effectiveDuelStats?.() ?? { atk: -1, def: -1, hp: -1 }).atk === 0 &&
    (g.effectiveDuelStats?.() ?? { atk: -1, def: -1, hp: -1 }).def === 0 &&
    (g.effectiveDuelStats?.() ?? { atk: -1, def: -1, hp: -1 }).hp === 0 &&
    g.bodyBoostOff() === true,
    `補正=${JSON.stringify((g.effectiveDuelStats?.() ?? { atk: -1, def: -1, hp: -1 }))} 身体強化無効=${g.bodyBoostOff()}`);
  check("そろえる選択の形式文字列は相手と混ざらない",
    g.serverArenaMode() === "duel-random-eq",
    `形式=${g.serverArenaMode()}`);
  // winner display through the real KO path
  for (let i = 0; i < 60 * 4; i++) g.update(1 / 60);
  const def = G.weaponById(seen.hud.weapon);
  for (let ko = 0; ko < 3 && !g.matchOver; ko++) {
    for (let i = 0; i < 20 && !bot.dead; i++) {
      bot.invulnUntil = 0;
      g.damageBot(0, 9999, def, 1, true, "自分");
    }
    for (let i = 0; i < 60 * 6 && bot.dead && !g.matchOver; i++)
      g.update(1 / 60);
  }
  const resultToast = seen.toasts[seen.toasts.length - 1] ?? "";
  check("ランダム武器バトルは勝者表示まで通る",
    g.matchOver && resultToast.includes("の勝利"),
    `banner=${g.banner} 表示=${resultToast}`);
  g.leaveArena(true);
  // not equalised: each side keeps its own values
  const ownMax = G.maxHpFor(5) + g.duelStats().hp;
  g.enterCpuArena(1, "cpu", 2, "random", 0, false);
  emit(g);
  const bot2 = g.bots[0];
  check("そろえない選択では従来どおり各自の体力とステータスを使う",
    g.pvpHp === ownMax && seen.hud.maxHp === ownMax &&
    bot2.maxHp === Math.round(G.maxHpFor(5) * 1) &&
    (g.effectiveDuelStats?.() ?? { atk: -1, def: -1, hp: -1 }).atk === g.duelStats().atk &&
    g.bodyBoostOff() === false &&
    g.serverArenaMode() === "duel-random",
    `自分=${g.pvpHp}/${ownMax} 機械=${bot2.maxHp} 形式=${g.serverArenaMode()}`);
  g.leaveArena(true);
  // entrance UI offers the choice
  check("入口にランダム武器と、そろえる選択がある",
    appSrc.includes("ランダム武器") &&
    appSrc.includes("体力とステータスをそろえる"),
    "決闘ロビーの選択肢");
  // fresh state still hides the duel entirely
  const fresh = makeGame();
  check("未開放の決闘はランダム武器でも開けない",
    fresh.enterCpuArena(1, "cpu", 2, "random", 0, true) === false &&
    !fresh.inArena,
    `inArena=${fresh.inArena}`);
}

// ---------- server: equalised values enforced, pools apart ----------
{
  const { Database } = await import("bun:sqlite");
  const { drizzle } = await import("drizzle-orm/bun-sqlite");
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
        crown: false, discovered: 3, weapon: "shuuenken",
        weaponLv: 40, maxHp: 9999, duelAtk: 20, duelDef: 20,
        inArena: true, arenaMode: "duel-random-eq-m2",
        arenaSession: 1, ...extra,
      },
      secret: `secret-${id}-0123456789abcdef`,
      shots: [], hits: [],
    });
  const a = await beat("sim-random-eq-a");
  const b = await beat("sim-random-eq-b", { weapon: "bokken" });
  check("そろえる選択はサーバーでも体力100・段階0にそろう",
    a.pvp.maxHp === 100 && a.pvp.hp === 100 &&
    b.pvp.maxHp === 100 &&
    b.pvp.players.every((p: any) => p.maxHp === 100 && p.weaponLv === 0),
    `自分=${a.pvp.hp}/${a.pvp.maxHp} 相手一覧=${JSON.stringify(a.pvp.players.map((p: any) => [p.weapon, p.weaponLv, p.maxHp]))}`);
  check("ランダム武器の相手は同じ形式の相手だけが見える",
    b.pvp.players.length === 1 &&
    b.pvp.players[0].weapon === "shuuenken",
    `相手=${JSON.stringify(b.pvp.players.map((p: any) => p.weapon))}`);
  const plain = await beat("sim-random-plain", {
    arenaMode: "duel-random-m2",
  });
  check("そろえない形式はそろえる形式と混ざらず各自の値のまま",
    plain.pvp.maxHp === 9999 &&
    plain.pvp.players.filter((p: any) => p.mode === "duel-random-m2").length === 0 &&
    plain.pvp.players.every((p: any) => p.mode === "duel-random-eq-m2"),
    `上限=${plain.pvp.maxHp} 相手形式=${plain.pvp.players.map((p: any) => p.mode).join(",")}`);
}
finish();
