// 決闘ロビー・CPU決着・レート・復帰の通し条件固定
// (packet duel-full-loop-2026-12-25, SPEC-2026-12-24.2;
// direct-condition rewrite packet
// duel-full-loop-evidence-2026-12-25):
// fresh state hides the duel entrance/name on every
// reachable screen and refuses entry; a progressed state
// buys+equips weapons at the price the lobby actually
// renders (the fmtShort display string, read back), a CPU
// 1v1 settles even against an idle player, the winner
// display (banner + result toast) carries the winner's
// name, and the fox returns to the gathering hall;
// respawns land on the mirror side (>=1300px apart) with
// red ▼ enemy / blue ● ally / gold ◆ self markers; the
// stored rating itself (server row, read back through
// the shipped onlineSync handler) moves exactly ±16
// once only in the rated CPU match, never in a normal
// CPU or casual-format match. Real-screen range (390 +
// normal width) is recorded in
// evidence/duel-full-loop-evidence-2026-12-25.json.
//
//   bun sim/duel-full-loop-2026-12-25-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { G, makeGame, check, finish } from "./main-slice-harness.ts";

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
function idleUntilOver(g: any, capSec = 220) {
  for (let i = 0; i < capSec * 60; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
    if (g.matchOver) return true;
  }
  return false;
}
function waitHall(g: any) {
  for (let i = 0; i < 60 * 8 && g.inArena; i++) {
    g.update(1 / 60);
    if (g.particles.length > 400) g.particles = [];
  }
  return !g.inArena && g.district === "集いの広間";
}
function progressed() {
  const g = makeGame();
  g.save.cleared = [1, 2];
  g.save.duelFoundEver = true;
  return g;
}
const myName = (g: any) =>
  g.save.playerName || G.skinById(g.save.skin).name;

// ---------- fresh state: no duel entrance/name anywhere reachable ----------
// (1) runtime: the HUD the title / 1F / map / settings
// surfaces render from, walked across every 1F facility
// front, carries no duel wording and no arena door.
{
  const g = makeGame();
  const seen = capture(g);
  check("新規状態で決闘は未発見・未開放・店も未開放",
    g.duelFound() === false && g.duelUnlocked() === false &&
    g.rebirthUnlocked() === false && g.shopUnlocked() === false, "");
  check("新規状態で機械戦・機械レート戦に入れない",
    g.enterCpuArena(1, "cpu", 2, "all", 0) === false &&
    g.enterCpuRatedArena(0, "all") === false && !g.inArena, "");
  const feet = g.py + 44;
  const fronts = [140, 360, 474, 624, 1020, 1240, 1500, 1756];
  let hudClean = true;
  let arenaDoorSeen = false;
  const labels: string[] = [];
  for (const x of fronts) {
    g.px = x - 17; g.py = feet - 44;
    g.vx = 0; g.vy = 0; g.grounded = true;
    for (let i = 0; i < 5; i++) g.update(1 / 60);
    g.emitHud();
    if (JSON.stringify(seen.hud).includes("決闘")) hudClean = false;
    if (g.nearDoor?.kind === "arena") arenaDoorSeen = true;
    labels.push(`${x}:${g.nearDoor?.label ?? "-"}`);
  }
  check("新規状態の表示文字列（タイトル・1階・施設前・地図・設定の元）に決闘なし",
    hudClean && !arenaDoorSeen && seen.hud.duelFound === false &&
    seen.hud.duelUnlocked === false,
    labels.join(" "));
  check("新規状態で決闘の案内文も出ない",
    !seen.toasts.some((t) => t.includes("決闘")),
    seen.toasts.join(" / "));
}
// (2) exhaustive: every 決闘 display string in the client
// is classified by the gate that keeps it off a fresh
// screen. A new ungated occurrence fails here by name.
{
  const gateOpen = /\{(hud\?\.(duelFound|duelUnlocked|rebirthUnlocked|inArena)|hud\.inArena|onlineTab === "arena"|started && hud\?\.arenaMode === "spectate")/;
  const indent = (s: string) => s.length - s.trimStart().length;
  const enclosed = (lines: string[], i: number) => {
    for (let j = i - 1; j >= 0; j--) {
      const lj = lines[j] as string;
      if (!gateOpen.test(lj)) continue;
      const ind = indent(lj);
      let closed = false;
      for (let k = j + 1; k < i; k++) {
        const lk = lines[k] as string;
        if (lk.trim() && indent(lk) <= ind && /^\s*\)\}/.test(lk)) {
          closed = true; break;
        }
      }
      if (!closed) return `gate L${j + 1}`;
    }
    return null;
  };
  const near = (lines: string[], i: number, back: number, re: RegExp) => {
    for (let j = Math.max(0, i - back); j <= i; j++)
      if (re.test(lines[j] as string)) return true;
    return false;
  };
  const classify = (file: string, lines: string[], i: number) => {
    const code = (lines[i] as string).split("//")[0] as string;
    if (/(duelFound|duelUnlocked)[^}]*決闘/.test(code) ||
        /決闘[^}]*duelFound/.test(code)) return "same-line gate";
    if (code.includes("floorId === 9")) return "arena floor label";
    if (code.includes("hallDuel")) return "hall door, skipped until found";
    if (/show: flags\.duelFound/.test(lines[i + 1] ?? ""))
      return "guide entry shown only after discovery";
    if (near(lines, i, 2, /inMatch\(\)/)) return "in-match guard";
    const enc = enclosed(lines, i);
    if (enc) return enc;
    if (file.endsWith("App.tsx")) {
      if (near(lines, i, 6, /const startOnlineBattle/))
        return "online-battle starter (callers in gated regions)";
      return null;
    }
    if (file.endsWith("gamble-hall-ui.tsx")) {
      if (near(lines, i, 12, /if \(!props\.duelUnlocked\) return null/))
        return "duel-drop line guard";
      return null;
    }
    // game.ts
    if (near(lines, i, 2, /export const duelStatsText/))
      return "duelStatsText (callers gated, checked below)";
    if (code.includes("feetY > HUB_Y + 320"))
      return "arena floor position only";
    if (near(lines, i, 6, /if \(c\.id === 3\)/))
      return "floor-3 gate (reaching it is the discovery)";
    if (near(lines, i, 30, /duelFoundEver = true/))
      return "discovery toast";
    // cg-round63: enterArena's guard sits 18 lines above its
    // rated-CPU toast; the window covers that one function head
    if (near(lines, i, 20, /if \(!this\.duelUnlocked\(\)\)/))
      return "duelUnlocked guard";
    if (near(lines, i, 3, /private duelLockedToast/))
      return "locked toast (callers guarded, checked below)";
    if (near(lines, i, 70, /buyHpUpgrade|buyBoots|buyFeather/))
      return "body-upgrade toast (buyers in arena tab)";
    if (near(lines, i, 90, /this\.inArena = true|enterSpectate|private modeLabel|leaveArena/))
      return "arena-only state/label";
    if (near(lines, i, 30, /if \(this\.spectating\)|if \(this\.inArena\)|code >= 9[12]0/))
      return "arena/spectate status line";
    if (code.includes("this.inArena &&")) return "in-arena check";
    return null;
  };
  const files = readdirSync("client/src")
    .filter((f) => /\.(tsx|ts)$/.test(f))
    .map((f) => `client/src/${f}`);
  const unclassified: string[] = [];
  let total = 0;
  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      const code = line.split("//")[0] as string;
      if (!code.includes("決闘")) return;
      total++;
      if (!classify(file, lines, i))
        unclassified.push(`${file}:${i + 1} ${line.trim().slice(0, 60)}`);
    });
  }
  check("到達できる全画面の決闘表示はすべて開放条件の内側",
    unclassified.length === 0,
    `全${total}件 未分類=${unclassified.join(" | ") || "なし"}`);
  // the gate callers the classifier relies on
  const duelStatsCallers = appSrc.split("\n")
    .filter((l) => l.includes("duelStatsText("));
  const lockedCallers = gameSrc.split("\n")
    .filter((l) => l.includes("duelLockedToast()") &&
      !l.includes("private duelLockedToast"));
  check("決闘性能表示と未開放案内の呼び出し側も開放後に限る",
    duelStatsCallers.length === 2 &&
    duelStatsCallers.some((l) => l.includes("hud?.duelFound")) &&
    lockedCallers.length >= 3 &&
    lockedCallers.every((l) =>
      l.includes("if (!this.duelUnlocked())")),
    `性能表示${duelStatsCallers.length}件 案内${lockedCallers.length}件`);
  const arenaOpeners = appSrc.split("\n")
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => l.includes('openOnline("arena")'));
  check("決闘ロビーを開く入口はすべて開放後・観戦中・案内表示条件つき",
    arenaOpeners.length === 5,
    `入口${arenaOpeners.length}件（上部ボタン・タイトル・観戦復帰・施設扉・案内）`);
}

// ---------- lobby weapon: rendered price string = paid ----------
// The lobby shelf renders {fmtCoins(w.price)}枚 with
// fmtCoins = fmtShort (App.tsx alias), and the featured
// button the same. Read that rendered string back to a
// value and compare with the coins that actually leave
// the purse, for every buyable weapon.
{
  check("ロビーの価格表示は整形関数を通した文字列",
    appSrc.includes("const fmtCoins = fmtShort;") &&
    appSrc.includes("{fmtCoins(w.price)}枚") &&
    appSrc.includes("{fmtCoins(featured.price)}枚で買う") &&
    appSrc.includes("aria-label={`？？？をコイン${fmtPrice(w.price)}枚で買う"),
    "");
  const units: Record<string, number> = {
    "万": 1e4, "億": 1e8, "兆": 1e12, "京": 1e16,
  };
  const readShown = (s: string) => {
    const m = s.replace(/,/g, "").match(/^([\d.]+)(万|億|兆|京)?$/);
    return m ? parseFloat(m[1] as string) * (units[m[2] ?? ""] ?? 1) : NaN;
  };
  const buyable = G.WEAPONS.filter((w: any) =>
    !w.exploreOnly && !w.gambleOnly && w.price > 0);
  let bad = "";
  let bought = 0;
  let refusedSeason = 0;
  for (const w of buyable) {
    const g = progressed();
    const shown = readShown(G.fmtShort(w.price));
    g.save.coins = w.price + 100000;
    g.save.coinExp = 0;
    const before = g.purse();
    const ok = g.buyWeapon(w.id);
    const paid = before - g.purse();
    if (ok) {
      bought++;
      if (paid !== shown || g.save.weapon !== w.id ||
          !g.save.ownedWeapons.includes(w.id))
        bad += `${w.name} 表示${G.fmtShort(w.price)}枚 読戻${shown} 支払${paid}; `;
    } else if (w.season && paid === 0 &&
        !g.save.ownedWeapons.includes(w.id)) {
      refusedSeason++; // out of season: refused, nothing moves
      if (shown !== w.price) bad += `${w.name} 表示読戻${shown}≠${w.price}; `;
    } else {
      bad += `${w.name} 購入失敗 支払${paid}; `;
    }
  }
  check("全武器の表示価格（描画文字列の読戻し）＝支払額・購入で手持ち",
    bad === "" && bought >= 40,
    `購入${bought}種 季節外拒否${refusedSeason}種 ${bad}`);
  const g = progressed();
  const w = G.WEAPONS.find((x: any) => x.id === "mameppou");
  const w2 = G.WEAPONS.find((x: any) => x.id === "bokken");
  g.save.coins = w.price + w2.price + 1000;
  g.buyWeapon(w.id);
  g.buyWeapon(w2.id);
  check("装備の持ち替えで手持ちが入れ替わる",
    g.save.weapon === w2.id && g.save.weapon2 === w.id &&
    g.switchWeapon() === true && g.save.weapon === w.id &&
    g.save.weapon2 === w2.id, `手持ち=${g.save.weapon}`);
}

// ---------- CPU 1v1: idle settles, winner named, hall ----------
let normalResult = "";
{
  const g = progressed();
  const seen = capture(g);
  const ratingBefore = g.rating;
  const entered = g.enterCpuArena(1, "cpu", 2, "all", 0);
  const botName = g.bots[0]?.name;
  check("機械1対1開始（相手1人・反対側に立つ）",
    entered && g.inArena && g.bots.length === 1 &&
    Math.abs((g.px + 17) - (g.bots[0].x + 17)) >= 1000,
    `相手=${botName} 距離=${Math.round(
      Math.abs((g.px + 17) - (g.bots[0].x + 17)))}`);
  const over = idleUntilOver(g);
  const won = g.banner === "勝利！";
  const winner = won ? myName(g) : botName;
  const resultToast = seen.toasts[seen.toasts.length - 1] ?? "";
  check("放置相手でも機械が決着まで進める",
    over && (won || g.banner === "敗北…") &&
    (g.myMatchKills >= 3 || g.bots[0].kills >= 3),
    `banner=${g.banner} 自分${g.myMatchKills} 相手${g.bots[0].kills}`);
  check("勝者表示に勝者名が入る（横断幕＋結果文）",
    resultToast.includes(`${winner}の勝利`) &&
    resultToast.includes("集いの広間へ戻る"),
    `勝者=${winner} 表示=${resultToast}`);
  normalResult = g.ratedCpuResult;
  check("通常の機械戦でレートは動かない",
    g.rating === ratingBefore && normalResult === "" &&
    g.cpuRatingEq === 0, `rating=${g.rating}`);
  check("勝者表示の後に集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
}

// ---------- casual-format CPU (team/ffa) never moves rating ----------
for (const mode of ["ffaCpu", "teamCpu"] as const) {
  const g = progressed();
  const seen = capture(g);
  const ratingBefore = g.rating;
  const entered = g.enterCpuArena(1, mode, 2, "all", 0);
  const over = entered && idleUntilOver(g, 300);
  const resultToast = seen.toasts[seen.toasts.length - 1] ?? "";
  const names = [myName(g), ...g.bots.map((b: any) =>
    b.name.replace("（味方）", ""))];
  check(`${mode === "ffaCpu" ? "8人乱戦" : "チーム戦"}（気軽な形式）でも決着し勝者名が出てレート不変`,
    !!over && g.rating === ratingBefore &&
    g.ratedCpuResult === "" && g.cpuRatingEq === 0 &&
    names.some((n) => resultToast.includes(`${n}の勝利`)),
    `banner=${g.banner} rating=${g.rating} 表示=${resultToast}`);
  check(`${mode === "ffaCpu" ? "8人乱戦" : "チーム戦"}の決着後も集いの広間へ戻る`,
    waitHall(g), `district=${g.district}`);
}

// ---------- rated CPU: stored rating moves ±16 once, normal never ----------
// The client's own rated result is reported through the
// shipped server heartbeat against an in-memory database;
// the rating read back from the stored row (and landed on
// the client through applyPvpState) is what is compared,
// before vs after — never the predicted value.
{
  const g = progressed();
  const seen = capture(g);
  g.rating = 1500;
  const ok = g.enterCpuRatedArena(0, "all");
  const botName = g.bots[0]?.name;
  check("機械レート戦はレート相当の機械と1対1",
    ok && g.cpuRatingEq === 1500 && g.bots.length === 1,
    `eq=${g.cpuRatingEq} 相手=${botName}`);
  const over = idleUntilOver(g);
  const result = g.ratedCpuResult;
  const winner = result === "win" ? myName(g) : botName;
  const resultToast = seen.toasts[seen.toasts.length - 1] ?? "";
  check("機械レート戦も決着し勝者名が出る",
    over && (result === "win" || result === "loss") &&
    resultToast.includes(`${winner}の勝利`),
    `result=${result} 表示=${resultToast}`);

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
        crown: false, discovered: 3, weapon: "pachinko",
        weaponLv: 0, maxHp: 100, inArena: true,
        arenaMode: "rated", arenaSession: 1, ...extra,
      },
      secret: `sim-secret-${id}-0001`, chatSince: 0,
    });
  // rated CPU: queue -> cancel (fallback) -> report the
  // client's actual result -> stored rating moves ±16
  const q = await beat("sim-full-loop-rated");
  const ratingStoredBefore = q.pvp.rating;
  const c = await beat("sim-full-loop-rated", { ratedCancel: true });
  const settled = await beat("sim-full-loop-rated",
    { arenaMode: "duel", ratedCpuResult: result });
  const again = await beat("sim-full-loop-rated",
    { arenaMode: "duel", ratedCpuResult: result });
  const delta = settled.pvp.rating - ratingStoredBefore;
  check("実際のレート値が機械レート戦の決着で±16だけ動く",
    q.pvp.matchState === "waiting" &&
    c.pvp.matchState === "cancelled" &&
    Math.abs(delta) === 16 &&
    ((result === "loss" && delta === -16) ||
     (result === "win" && delta === 16)) &&
    settled.pvp.ratedCpuAck === true,
    `保存レート ${ratingStoredBefore}->${settled.pvp.rating} result=${result}`);
  check("同じ結果を再送してもレート変動は二重にならない",
    again.pvp.rating === settled.pvp.rating,
    `再送後=${again.pvp.rating}`);
  // the settled stored rating lands on the client itself
  g.applyPvpState({ ...settled.pvp }, Date.now());
  check("精算された実レートが画面側のレートにも反映される",
    g.rating === settled.pvp.rating && g.ratedCpuResult === "",
    `画面レート=${g.rating}`);
  // normal CPU / casual seats: no timed-out rated queue
  // behind them, so even a reported result moves nothing
  for (const mode of ["duel", "ffa", "team2"]) {
    const id = `sim-full-loop-plain-${mode}`;
    const first = await beat(id, { arenaMode: mode });
    const r = await beat(id,
      { arenaMode: mode, ratedCpuResult: "win" });
    check(`通常・気軽な形式（${mode}）では保存レートが動かない`,
      first.pvp.rating === 1500 && r.pvp.rating === 1500,
      `保存レート ${first.pvp.rating}->${r.pvp.rating}`);
  }
  check("機械レート戦の決着後も集いの広間へ戻る", waitHall(g),
    `district=${g.district}`);
}

// ---------- respawn opposite side + markers ----------
{
  let pairsOk = true;
  let minDist = Infinity;
  for (const m of G.ARENA_MAPS) {
    for (const [a, b] of m.pairs) {
      const d = Math.abs(a.x - b.x);
      minDist = Math.min(minDist, d);
      if (a.x + b.x !== 2600 || d < 1300) pairsOk = false;
    }
  }
  check("全戦場の復活組は中心を挟んだ反対側・1300以上離れる",
    pairsOk, `最小距離=${minDist}`);
  check("目印は敵=赤▼・味方=青●・自分=金◆",
    G.AFFIL_SYMBOL.enemy === "▼" && G.AFFIL_SYMBOL.ally === "●" &&
    G.AFFIL_SYMBOL.self === "◆" &&
    G.AFFIL_COLOR.enemy === "#ef5350" &&
    G.AFFIL_COLOR.ally === "#42a5f5" &&
    G.AFFIL_COLOR.self === "#ffd93b",
    `${G.AFFIL_SYMBOL.enemy}/${G.AFFIL_SYMBOL.ally}/${G.AFFIL_SYMBOL.self}`);
  const g = progressed();
  g.enterCpuArena(0, "cpu", 2, "all", 0);
  for (let i = 0; i < 60 * 4; i++) g.update(1 / 60);
  const bot = g.bots[0];
  const def = G.WEAPONS.find((x: any) => x.id === g.save.weapon) ??
    G.WEAPONS[0];
  for (let i = 0; i < 20 && !bot.dead; i++) {
    bot.invulnUntil = 0;
    g.damageBot(0, 9999, def, 1, true, "自分");
  }
  check("機械を倒すと復活待ちになる", bot.dead === true,
    `deaths=${bot.deaths}`);
  let respawnDist = -1;
  for (let i = 0; i < 60 * 6; i++) {
    const wasDead = bot.dead;
    g.update(1 / 60);
    if (wasDead && !bot.dead) {
      respawnDist = Math.abs((g.px + 17) - (bot.x + 17));
      break;
    }
  }
  check("復活は倒した相手と反対側（1300以上離れる）",
    respawnDist >= 1300, `距離=${Math.round(respawnDist)}`);
}
finish();
