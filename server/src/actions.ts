import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, inArray, lt, ne, or } from "drizzle-orm";
import * as schema from "./schema";
import {
  judgeTransferImport,
  sameSaveContent,
} from "./transfer-judge";

// Shadow-fox income is settled here, on the server, instead of on
// the player's device: the client reports its current coins-per-
// second rate (and any not-yet-settled coins it already spent),
// and the server integrates that rate over real elapsed time,
// writes the coins into the stored save, and returns the net
// amount added. Offline earnings are settled the same way on
// load, from the rate and timestamp stored in the save. The
// device only interpolates the purse display between settlements
// and never autosaves the drip — rendering, input and physics
// stay on the device, everything countable moves here.

type SaveJson = Record<string, unknown>;

// three save slots per owner; the pre-slot save lives in slot 1,
// and each slot keeps its own shadow-fox accrual clock (same id)
const slotArg = z.number().int().min(1).max(3).default(1);
// the device account secret, sent with save actions so the public
// server build (deploy/) can tell whose slots these are; inside
// Muse the signed-in viewer decides instead (resolveSaveOwner)
const ownerSecretArg = z.string().min(16).max(128).optional();

function parseSave(data: string): SaveJson | null {
  try {
    const parsed: unknown = JSON.parse(data);
    return parsed && typeof parsed === "object"
      ? (parsed as SaveJson)
      : null;
  } catch {
    return null;
  }
}

// coin ceiling shared with the client: far past
// 無量大数無量大数無量大数 (10^204), still finite, so no
// wallet, payout or save field can become Infinity/NaN
const COIN_CAP = 1e308;
// cg-round69: one settlement never pays for more than a
// week, however the clocks got there — a device clock set
// back before saving (savedAt far in the past), a tab
// asleep for a month, and a plain long absence all settle
// the same bounded week the online accrual always capped
// at, instead of an unbounded explosion
const GHOST_ELAPSED_CAP_SEC = 7 * 24 * 3600;
const clampCoin = (n: number): number =>
  Number.isNaN(n) ? 0
  : n === Infinity ? COIN_CAP
  : n === -Infinity ? 0
  : Math.min(COIN_CAP, Math.max(0, n));

function num(obj: SaveJson, key: string): number {
  const v = obj[key];
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

// 月影の札 raises the away rate by 25% per level, as in the game
function moonsealFactor(save: SaveJson): number {
  const perks = save.perks;
  const lv =
    perks && typeof perks === "object"
      ? num(perks as SaveJson, "moonseal")
      : 0;
  return 1 + 0.25 * Math.max(0, lv);
}

function creditSave(save: SaveJson, gross: number, net: number, now: number) {
  // purse is coins × 10^coinExp (client v30): credit the
  // scaled amount and re-fold, never flatten the exponent
  let coins = num(save, "coins");
  let coinExp = Math.max(0, Math.floor(num(save, "coinExp")));
  const scaled = coinExp > 0
    ? net / Math.pow(10, Math.min(coinExp, 400)) : net;
  coins = Math.max(0, coins + scaled);
  if (coins <= 0) { coins = 0; coinExp = 0; }
  while (coins >= 1e300) { coins /= 1e10; coinExp += 10; }
  while (coinExp >= 10 && coins > 0 && coins < 1e290) {
    coins *= 1e10; coinExp -= 10;
  }
  save.coins = clampCoin(coins);
  save.coinExp = coinExp;
  save.lifeEarned = clampCoin(num(save, "lifeEarned") + Math.max(0, gross));
  const stats =
    save.stats && typeof save.stats === "object"
      ? (save.stats as SaveJson)
      : {};
  stats.earned = clampCoin(num(stats, "earned") + Math.max(0, gross));
  save.stats = stats;
  save.savedAt = now;
}

// log10 amounts with -1 as "none", mirroring the client:
// fox income past 1e308 settles in log space so the purse
// keeps accumulating instead of pinning at the cap
const logAddAmount = (a: number, b: number): number => {
  if (a < 0) return b;
  if (b < 0) return a;
  const hi = Math.max(a, b);
  return hi + Math.log10(1 + Math.pow(10, Math.min(a, b) - hi));
};
const logSubAmount = (a: number, b: number): number => {
  if (a < 0 || b >= a) return -1;
  if (b < 0) return a;
  return a + Math.log10(1 - Math.pow(10, b - a));
};
function creditSaveLog(
  save: SaveJson, grossLog: number, netLog: number, now: number,
) {
  let coins = num(save, "coins");
  let coinExp = Math.max(0, Math.floor(num(save, "coinExp")));
  const purseLog = coins > 0 ? Math.log10(coins) + coinExp : -1;
  const totalLog = logAddAmount(purseLog, netLog);
  if (totalLog < 0) {
    coins = 0;
    coinExp = 0;
  } else {
    coinExp = Math.max(0, Math.floor(totalLog - 295));
    coins = Math.pow(10, totalLog - coinExp);
    while (coins >= 1e300) { coins /= 1e10; coinExp += 10; }
    while (coinExp >= 10 && coins > 0 && coins < 1e290) {
      coins *= 1e10;
      coinExp -= 10;
    }
  }
  save.coins = clampCoin(coins);
  save.coinExp = coinExp;
  const grossNum = grossLog >= 308 ? COIN_CAP
    : grossLog >= 0 ? Math.pow(10, grossLog) : 0;
  save.lifeEarned = clampCoin(num(save, "lifeEarned") + grossNum);
  const stats =
    save.stats && typeof save.stats === "object"
      ? (save.stats as SaveJson)
      : {};
  stats.earned = clampCoin(num(stats, "earned") + grossNum);
  save.stats = stats;
  save.savedAt = now;
}

// ---------- online play ----------
// Realtime presence, rankings, rival ghosts and chat all ride
// on these actions: clients heartbeat their fox's position a
// few times a second and receive everyone else who is in the
// tower right now, plus any chat since their last poll. Best
// times are submitted with their ghost recording, so another
// player can race the exact run. The server sanity-checks
// every record (a time no fox could run, or a recording that
// does not match the time, is refused) so the ranking stays
// honest even though the game itself runs on the device.

const ONLINE_WINDOW_MS = 15000; // generous: a laggy device may stall seconds between heartbeats // heartbeat older than this = gone

// Rolling cleanups (expired chat, old shots/events) used to
// run inside every heartbeat. On the public server each one
// is a Turso HTTPS round trip in series with a dozen others,
// which is what made duels feel seconds behind: the arena
// heartbeat is 110ms, so its handler must cost a handful of
// parallel round trips, not fifteen sequential ones. These
// stamps throttle the sweeps to once a minute per process;
// whichever heartbeat finds one due carries it in its
// parallel batch. (Module state may reset with the worker —
// that only means one extra sweep, never a missed one for
// long, since reads always filter by age anyway.)
let lastChatSweepAt = 0;
let lastPvpSweepAt = 0;

const playerIdSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);
const secretSchema = z.string().min(16).max(128);

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// 'ok' secret matches, 'claim' row predates secrets and takes
// this one, 'new' no row yet, 'bad' someone else's identity.
// A Google login mints an extra credential for the same fox
// (account_credentials); it proves identity exactly like the
// primary device secret, and neither replaces the other, so
// the original device keeps working after linking.
async function secretVerdict(
  ctx: Ctx,
  row: { secretHash: string } | undefined,
  playerId: string,
  secret: string,
): Promise<"ok" | "claim" | "new" | "bad"> {
  if (!row) return "new";
  if (!row.secretHash) return "claim";
  const hash = await sha256Hex(secret);
  if (row.secretHash === hash) return "ok";
  const db = ctx.db<typeof schema>();
  const cred = await db
    .select({ playerId: schema.accountCredentials.playerId })
    .from(schema.accountCredentials)
    .where(eq(schema.accountCredentials.secretHash, hash))
    .limit(1);
  return cred[0]?.playerId === playerId ? "ok" : "bad";
}

// Whose save slots an action touches, and who may adopt the
// saves written before owners existed (owner '').
//
// Inside Muse the signed-in viewer is the owner, so the same
// tower follows the player across devices exactly as the old
// single save did. Only the space's verified owner may adopt
// the legacy unowned rows; another viewer gets fresh slots of
// their own and can never take the owner's tower by arriving
// first. With no viewer at all (agent invocations, old
// clients) the legacy slots answer directly, as before.
//
// On the public server build (deploy/, whose server marks
// its ctx publicServer) there is no viewer, so the owner is a
// hash of the device account secret the client sends —
// unguessable, stable for that device, never stored in the
// clear. A fresh public database has no unowned rows; if the
// operator carries a database over and wants its legacy save
// adopted, they set CG_CLAIM_LEGACY_SAVES=1 for the first
// open by the save's owner, then unset it. Nobody else can
// claim it.
async function resolveSaveOwner(
  ctx: Ctx,
  ownerSecret: string | undefined,
): Promise<string> {
  const viewer = ctx.viewer as
    | {
        ownerUserId?: string;
        userId?: string;
        shareId?: string;
        isOwner?: boolean;
      }
    | undefined;
  // the public build's server marks its ctx (deploy/server.ts);
  // inside Muse these flags are simply absent
  const host = ctx as { publicServer?: boolean; claimLegacySaves?: boolean };
  const publicServer = host.publicServer === true;
  let owner = "";
  let mayClaimLegacy = false;
  if (viewer && (viewer.userId || viewer.shareId)) {
    // key slots by the viewer themselves, not the space owner:
    // a guest viewer must never land in the owner's slots
    owner = `viewer:${viewer.userId ?? viewer.shareId}`;
    mayClaimLegacy =
      viewer.isOwner === true ||
      (!!viewer.userId && viewer.userId === viewer.ownerUserId);
  } else if (publicServer && ownerSecret) {
    // A Google-linked fox's slots key on the player, not the
    // device: the credential a Google login minted, and the
    // original device secret of a linked fox, both resolve
    // to the same owner, so the tower follows the account
    // across devices. Linking copies the device-keyed slots
    // over (deploy/server.ts callback); unlinked foxes keep
    // the device key exactly as before.
    const hash = await sha256Hex(ownerSecret);
    const db = ctx.db<typeof schema>();
    const [cred, bySecret] = await Promise.all([
      Promise.resolve(db
        .select({ playerId: schema.accountCredentials.playerId })
        .from(schema.accountCredentials)
        .where(eq(schema.accountCredentials.secretHash, hash))
        .limit(1)),
      Promise.resolve(db
        .select({ id: schema.onlinePlayers.id })
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.secretHash, hash))
        .limit(1)),
    ]);
    let linkedPlayer = cred[0]?.playerId ?? "";
    if (!linkedPlayer && bySecret[0]) {
      const g = await db
        .select({ playerId: schema.googleAccounts.playerId })
        .from(schema.googleAccounts)
        .where(eq(schema.googleAccounts.playerId, bySecret[0].id))
        .limit(1);
      if (g[0]) linkedPlayer = bySecret[0].id;
    }
    owner = linkedPlayer ? `player:${linkedPlayer}` : `device:${hash}`;
    mayClaimLegacy = host.claimLegacySaves === true;
  }
  if (!owner || !mayClaimLegacy) return owner;
  const db = ctx.db<typeof schema>();
  const own = await db
    .select({ id: schema.saves.id })
    .from(schema.saves)
    .where(eq(schema.saves.owner, owner))
    .limit(1);
  if (own.length === 0) {
    await db
      .update(schema.saves)
      .set({ owner })
      .where(eq(schema.saves.owner, ""));
    await db
      .update(schema.ghostAccrual)
      .set({ owner })
      .where(eq(schema.ghostAccrual.owner, ""));
  }
  return owner;
}

const cleanName = (raw: string) =>
  raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 12) || "名無しの狐";
const cleanText = (raw: string, max: number) =>
  raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Math.floor(v)));

// overall standing: progress through the tower, weighted so a
// crown and emblems outrank raw grinding, rebirths and the
// altar keep counting forever
function overallScore(p: {
  emblems: number;
  seals: number;
  rebirths: number;
  altarLv: number;
  crown: number;
  discovered: number;
}): number {
  return (
    p.emblems * 1000 +
    p.seals * 120 +
    p.discovered * 150 +
    (p.crown ? 2500 : 0) +
    p.rebirths * 600 +
    p.altarLv * 80
  );
}

const presenceSchema = z.object({
  id: playerIdSchema,
  name: z.string().max(12),
  skin: z.string().max(40),
  pet: z.string().max(40),
  hat: z.string().max(40).optional(),
  outfit: z.string().max(40).optional(),
  // staircase tower leans east and every floor's exploration
  // field runs 23400px further east (world width 29220):
  // the old 6500 cap rejected every heartbeat in the field,
  // so presence froze and the connection showed as broken
  // for the whole exploration walk (2027-01-01 slice 27)
  x: z.number().min(-200).max(30000),
  // the PvP arena sits one floor below the tower foot
  y: z.number().min(-14500).max(8200),
  facing: z.number(),
  pose: z.string().max(16),
  place: z.string().max(40),
  emote: z.string().max(48),
  emoteSeq: z.number().int().min(0).max(1e9),
  emblems: z.number().int().min(0).max(100),
  seals: z.number().int().min(0).max(1000),
  rebirths: z.number().int().min(0).max(1e6),
  altarLv: z.number().int().min(0).max(1e6),
  crown: z.boolean(),
  discovered: z.number().int().min(0).max(100),
  // PvP loadout, reported with every heartbeat so the arena
  // always knows what each fox is carrying
  weapon: z.string().max(40).optional(),
  weaponLv: z.number().int().min(0).max(80).optional(),
  maxHp: z.number().int().min(100).max(100000).optional(),
  inArena: z.boolean().optional(),
  // duel format: "duel" | "ffa" | "team1".."team4" | "rated",
  // with an optional weapon rule suffix "-gun" / "-sword"
  arenaMode: z.string().max(24).optional(),
  duelAtk: z.number().int().min(0).max(30).optional(),
  duelDef: z.number().int().min(0).max(30).optional(),
  arenaSession: z.number().int().min(0).max(1e9).optional(),
  // rated search timed out client-side: drop the queue so
  // the client can switch to a CPU fight. Honoured only
  // while still waiting; a pairing that already landed
  // simply starts the match instead.
  ratedCancel: z.boolean().optional(),
  // the rated CPU fallback match ended: its result, settled
  // server-side so the rating moves exactly like a rated
  // win/loss. Honoured only while a timed-out rated queue is
  // still unsettled (see settleRatedCpu) — a manual CPU
  // fight, casual, FFA and team matches never carry this
  // and never move the rating.
  ratedCpuResult: z.enum(["win", "loss", "draw"]).optional(),
  // economic power for the ranking: log10 of the purse
  // and its abbreviated label
  ecoLog: z.number().min(0).max(100000).optional(),
  ecoLabel: z.string().max(24).optional(),
});

// ---------- PvP arena ----------
// Weapons are bought with coins on the client, but damage and
// cooldown are refereed here from this table — a client can
// claim any weapon level it likes and still only ever deal
// this table's damage at this table's pace. Keep in step with
// WEAPONS in client/src/game.ts.
const PVP_WEAPONS: Record<
  string,
  { dmg: number; cd: number; pellets: number; speed: number;
    range: number; melee?: boolean }
> = {
  pachinko: { dmg: 7, cd: 0.28, pellets: 1, speed: 1080, range: 560 },
  starbow: { dmg: 13, cd: 0.43, pellets: 1, speed: 1320, range: 760 },
  windshot: { dmg: 5, cd: 0.66, pellets: 5, speed: 1040, range: 430 },
  flamestaff: { dmg: 21, cd: 0.56, pellets: 1, speed: 1050, range: 620 },
  icespear: { dmg: 16, cd: 0.33, pellets: 1, speed: 1440, range: 820 },
  thunderrifle: { dmg: 28, cd: 0.83, pellets: 1, speed: 1900, range: 1000 },
  dragoncannon: { dmg: 13, cd: 0.72, pellets: 3, speed: 1060, range: 640 },
  starcannon: { dmg: 45, cd: 1.09, pellets: 1, speed: 1120, range: 700 },
  mameppou: { dmg: 4, cd: 0.19, pellets: 1, speed: 1040, range: 480 },
  hanabi: { dmg: 12, cd: 0.63, pellets: 1, speed: 950, range: 540 },
  shuriken: { dmg: 9, cd: 0.26, pellets: 1, speed: 1430, range: 620 },
  mizudeppou: { dmg: 6, cd: 0.15, pellets: 2, speed: 1120, range: 500 },
  dokubari: { dmg: 11, cd: 0.39, pellets: 1, speed: 1300, range: 700 },
  jishaku: { dmg: 14, cd: 0.49, pellets: 1, speed: 1040, range: 600 },
  hikari: { dmg: 18, cd: 0.32, pellets: 1, speed: 1560, range: 680 },
  ganseki: { dmg: 31, cd: 0.91, pellets: 1, speed: 910, range: 580 },
  fubuki: { dmg: 7, cd: 0.56, pellets: 6, speed: 1110, range: 460 },
  coilgun: { dmg: 22, cd: 0.59, pellets: 1, speed: 2170, range: 1100 },
  yougan: { dmg: 20, cd: 0.8, pellets: 2, speed: 1010, range: 620 },
  kagebari: { dmg: 24, cd: 0.42, pellets: 1, speed: 1630, range: 800 },
  ryusei: { dmg: 52, cd: 1.23, pellets: 1, speed: 880, range: 520 },
  arashi: { dmg: 14, cd: 0.87, pellets: 4, speed: 1080, range: 660 },
  tokidokei: { dmg: 34, cd: 0.72, pellets: 1, speed: 1210, range: 760 },
  ginga: { dmg: 58, cd: 1.16, pellets: 1, speed: 1170, range: 780 },
  shuuen: { dmg: 77, cd: 1.44, pellets: 1, speed: 1060, range: 820 },
  // 近距離武器: a swing travels the same shot stream; range
  // is the arc's reach and speed only sets the hit window
  bokken: { dmg: 14, cd: 0.38, pellets: 1, speed: 900, range: 108, melee: true },
  tantou: { dmg: 17, cd: 0.27, pellets: 1, speed: 900, range: 100, melee: true },
  ootsuchi: { dmg: 32, cd: 0.78, pellets: 1, speed: 900, range: 114, melee: true },
  tsukikage: { dmg: 37, cd: 0.44, pellets: 1, speed: 900, range: 124, melee: true },
  nagayari: { dmg: 45, cd: 0.55, pellets: 1, speed: 900, range: 158, melee: true },
  ryuurin: { dmg: 72, cd: 0.95, pellets: 1, speed: 900, range: 122, melee: true },
  sousei: { dmg: 54, cd: 0.32, pellets: 1, speed: 900, range: 114, melee: true },
  oougama: { dmg: 90, cd: 0.85, pellets: 1, speed: 900, range: 148, melee: true },
  shuuenken: { dmg: 135, cd: 1.1, pellets: 1, speed: 900, range: 140, melee: true },
  kyokkou: { dmg: 36, cd: 0.92, pellets: 3, speed: 1180, range: 720 },
  suisei: { dmg: 120, cd: 1.6, pellets: 1, speed: 2400, range: 1300 },
  amanogawa: { dmg: 30, cd: 1.05, pellets: 6, speed: 1120, range: 760 },
  suiseikama: { dmg: 110, cd: 0.5, pellets: 1, speed: 900, range: 132, melee: true },
  gingatachi: { dmg: 180, cd: 0.95, pellets: 1, speed: 900, range: 150, melee: true },
  hajimari: { dmg: 260, cd: 1.2, pellets: 1, speed: 900, range: 156, melee: true },
  // ギャンブル限定武器: main slot / pachinko drops only,
  // never sold or traded (see GAMBLE_DUEL_DROPS in game.ts)
  nanatsu: { dmg: 34, cd: 0.9, pellets: 1, speed: 1150, range: 700 },
  ougonpachi: { dmg: 9, cd: 0.16, pellets: 1, speed: 1520, range: 640 },
  // 探索武器: pedestals in each floor's exploration field
  // only, never sold or traded (see EXPLORE_DROPS in game.ts)
  hisuiyabuki: { dmg: 15, cd: 0.34, pellets: 1, speed: 1420, range: 740 },
  tasogarehou: { dmg: 23, cd: 0.62, pellets: 1, speed: 1080, range: 640 },
  souhyoujuu: { dmg: 21, cd: 0.48, pellets: 1, speed: 1680, range: 840 },
  shinenhou: { dmg: 38, cd: 0.85, pellets: 1, speed: 1120, range: 720 },
  shionhou: { dmg: 48, cd: 1.0, pellets: 1, speed: 1140, range: 760 },
  oukanken: { dmg: 105, cd: 1.0, pellets: 1, speed: 900, range: 146, melee: true },
  gekko: { dmg: 7, cd: 0.3, pellets: 2, speed: 1380, range: 700 },
  enbu: { dmg: 62, cd: 0.42, pellets: 1, speed: 900, range: 118, melee: true },
  kyokusei: { dmg: 80, cd: 1.3, pellets: 1, speed: 1240, range: 860 },
  seikai: { dmg: 300, cd: 1.35, pellets: 1, speed: 900, range: 162, melee: true },
  // 期間限定武器 (seasonal shop weapons, game.ts WEAPONS)
  "seiya-suzu": { dmg: 13, cd: 0.82, pellets: 3, speed: 1150, range: 720 },
  "kabocha-tane": { dmg: 40, cd: 0.95, pellets: 1, speed: 1100, range: 700 },
  "hamaya-yumi": { dmg: 30, cd: 0.62, pellets: 1, speed: 1750, range: 980 },
  "hanafubuki-ougi": { dmg: 9, cd: 0.58, pellets: 5, speed: 1180, range: 620 },
};
const pvpWeapon = (id: string) =>
  PVP_WEAPONS[id] ?? (PVP_WEAPONS.pachinko as (typeof PVP_WEAPONS)["pachinko"]);
const pvpDamage = (id: string, lv: number) =>
  Math.max(1, Math.round(pvpWeapon(id).dmg * Math.pow(1.1, Math.min(80, lv))));

// arena format strings: base ("duel" | "ffa" | "team1".."team4"
// | "rated") plus an optional weapon rule ("-gun" 銃だけ /
// "-sword" 剣だけ / "-random" ランダム武器) plus an optional
// "-eq" (体力とステータスをそろえる) plus an optional duel
// map ("-m1" / "-m2"; no suffix is the first map, matching
// older clients). Each full string is its own slot pool, so
// a gun-only duel never meets a sword-only one, a random-
// weapon battle never meets a plain one, an equalised match
// never meets an un-equalised one, and foxes who picked
// different maps never meet at all — the map is fixed by
// the pool, never negotiated mid-match. Anything
// unrecognised falls back to the plain first-map duel.
function parseArenaMode(raw: string | undefined): {
  mode: string; base: string; rule: string; teamSize: number;
  map: number; equal: boolean;
} {
  const m = /^(duel|ffa|team([1-4])|rated)(?:-(gun|sword|random))?(-eq)?(?:-m([12]))?$/
    .exec(raw ?? "");
  if (!m)
    return { mode: "duel", base: "duel", rule: "all", teamSize: 1, map: 0, equal: false };
  return {
    mode: m[0],
    base: m[2] ? `team${m[2]}` : (m[1] as string),
    rule: m[3] ?? "all",
    teamSize: m[2] ? Number(m[2]) : 1,
    map: m[5] ? Number(m[5]) : 0,
    equal: !!m[4],
  };
}
const weaponFitsRule = (id: string, rule: string) =>
  rule === "all" || rule === "random" ||
  (rule === "sword" ? !!pvpWeapon(id).melee : !pvpWeapon(id).melee);

// レートマッチ resolution: Elo (K=32), written to both
// fighters at once. Idempotent — a match already finished
// (the other side resolved it first) is left alone, so a
// disconnect seen from both heartbeats counts once.
async function resolveRatedMatch(
  ctx: Ctx, winnerId: string, loserId: string, now: number,
): Promise<void> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.pvpPlayers)
    .where(or(
      eq(schema.pvpPlayers.playerId, winnerId),
      eq(schema.pvpPlayers.playerId, loserId),
    ))
    .limit(2);
  const winner = rows.find((r) => r.playerId === winnerId);
  const loser = rows.find((r) => r.playerId === loserId);
  if (!winner || !loser) return;
  if (winner.matchState === "finished" &&
      loser.matchState === "finished") return;
  // a half-written resolution (one side finished, the
  // other not) must complete the missing side with the
  // same delta, never strand it: the old early return
  // left exactly that state unpaid forever
  if (winner.matchState === "finished" ||
      loser.matchState === "finished") {
    const delta = Math.abs(
      winner.matchState === "finished"
        ? winner.ratingDelta : loser.ratingDelta) || 1;
    if (winner.matchState !== "finished")
      await db.update(schema.pvpPlayers).set({
        rating: winner.rating + delta,
        ratedWins: winner.ratedWins + 1,
        matchWins: winner.matchWins + 1,
        matchState: "finished", matchResult: "win",
        ratingDelta: delta, resolvedAt: now, updatedAt: now,
      }).where(eq(schema.pvpPlayers.playerId, winnerId));
    if (loser.matchState !== "finished") {
      // cg-round63: record the change that really lands
      const lossDelta = Math.min(delta, loser.rating);
      await db.update(schema.pvpPlayers).set({
        rating: loser.rating - lossDelta,
        ratedLosses: loser.ratedLosses + 1,
        matchLosses: loser.matchLosses + 1,
        matchState: "finished", matchResult: "loss",
        ratingDelta: -lossDelta, resolvedAt: now, updatedAt: now,
      }).where(eq(schema.pvpPlayers.playerId, loserId));
    }
    return;
  }
  const expected = 1 /
    (1 + Math.pow(10, (loser.rating - winner.rating) / 400));
  const delta = Math.max(1, Math.round(32 * (1 - expected)));
  await Promise.all([
    Promise.resolve(db.update(schema.pvpPlayers).set({
      rating: winner.rating + delta,
      ratedWins: winner.ratedWins + 1,
      matchWins: winner.matchWins + 1,
      matchState: "finished", matchResult: "win",
      ratingDelta: delta, resolvedAt: now, updatedAt: now,
    }).where(eq(schema.pvpPlayers.playerId, winnerId))),
    Promise.resolve(db.update(schema.pvpPlayers).set({
      // cg-round63: at the floor the recorded loss is the
      // loss that really lands (rating 5 records -5)
      rating: loser.rating - Math.min(delta, loser.rating),
      ratedLosses: loser.ratedLosses + 1,
      matchLosses: loser.matchLosses + 1,
      matchState: "finished", matchResult: "loss",
      ratingDelta: -Math.min(delta, loser.rating),
      resolvedAt: now, updatedAt: now,
    }).where(eq(schema.pvpPlayers.playerId, loserId))),
  ]);
}

// A rated pairing that dissolves before the fight really
// starts — countdown exit, a heartbeat stall, a tab closed
// on the pairing banner — is not a loss for anyone. While
// neither side has a KO and the pairing is seconds old
// (queueAt carries the pairing stamp), void it instead:
// the leaver's match state clears and the other side goes
// back to waiting, with no win, loss or rating movement.
// Once a KO lands or the fight has run a while, leaving
// is the disconnect loss resolveRatedMatch records.
async function voidEarlyRatedMatch(
  ctx: Ctx, leaverId: string, stayerId: string, now: number,
): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.pvpPlayers)
    .where(or(
      eq(schema.pvpPlayers.playerId, leaverId),
      eq(schema.pvpPlayers.playerId, stayerId),
    ))
    .limit(2);
  const leaver = rows.find((r) => r.playerId === leaverId);
  const stayer = rows.find((r) => r.playerId === stayerId);
  if (!leaver || !stayer) return false;
  if (leaver.matchState !== "matched" ||
      stayer.matchState !== "matched") return false;
  if (leaver.matchKills > 0 || stayer.matchKills > 0) return false;
  const pairedAt = Math.max(leaver.queueAt, stayer.queueAt);
  if (!pairedAt) return false;
  // cg-round72: the pairing write stamps both rows'
  // updatedAt with the pairing time, and every heartbeat
  // after that moves it. A leaver whose updatedAt never
  // passed the pairing stamp never saw the match (the tab
  // slept / closed on the queue) — but the silence check
  // that finds them needs 12s, past this 8s window, so the
  // stall this void exists for always landed as a
  // disconnect loss. Never-arrived voids at any age; a
  // leaver who did heartbeat into the match keeps the 8s
  // early-dissolve window and is a disconnect after it.
  if (leaver.updatedAt > pairedAt && now - pairedAt >= 8000)
    return false;
  await Promise.all([
    Promise.resolve(db.update(schema.pvpPlayers).set({
      matchState: "", matchKey: "", opponentId: "", queueAt: 0,
      matchResult: "", ratingDelta: 0, updatedAt: now,
    }).where(eq(schema.pvpPlayers.playerId, leaverId))),
    Promise.resolve(db.update(schema.pvpPlayers).set({
      matchState: stayer.inArena === 1 ? "waiting" : "",
      matchKey: "", opponentId: "",
      queueAt: stayer.inArena === 1 ? now : 0,
      matchResult: "", ratingDelta: 0, updatedAt: now,
    }).where(eq(schema.pvpPlayers.playerId, stayerId))),
  ]);
  return true;
}

// レートマッチ CPU fallback resolution: no human opponent
// was found in time, so the duel ran against a CPU tuned to
// the player's own rating — the Elo expectation is even
// (K=32, ±16) and only this player's row moves, exactly
// like a rated win/loss. The pending state is the timed-out
// queue itself: "cancelled" once the server dropped the
// queue for the CPU switch, or a "waiting" queue long past
// the 20s search limit when the switch happened offline and
// the cancel never arrived. Settlement consumes that state
// ("finished"), so a repeated report never pays twice, and
// no other format can reach it — manual CPU, casual, FFA
// and team fights never leave a timed-out rated queue
// behind. Returns whether this call settled the match.
async function settleRatedCpu(
  ctx: Ctx, playerId: string,
  result: boolean | "draw", now: number,
  // a reported result must come after a match could
  // actually have been played (countdown + first-to-3
  // KOs); abandonment losses settle at once, since
  // delaying those would only reward dodging
  minElapsedMs = 0,
): Promise<boolean> {
  const won = result === true;
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.pvpPlayers)
    .where(eq(schema.pvpPlayers.playerId, playerId))
    .limit(1);
  const fighter = rows[0];
  if (!fighter) return false;
  const pending = fighter.matchState === "cancelled" ||
    (fighter.matchState === "waiting" && fighter.queueAt > 0 &&
      now - fighter.queueAt >= 18000);
  // 保留記録のない直接報告は受けない。通常の機械戦・
  // カジュアルは報告自体を送らないのでレートは動かない
  if (!pending) return false;
  // the pending record is created only by the server-side
  // rated queue flow above (waiting on arena entry, then
  // cancelled after the 18s search timeout, both stamped
  // with server time); a direct result report with no such
  // record is rejected by the pending check, and a win or
  // draw additionally requires the fighter to still be in
  // the arena the queue was entered from — a report sent
  // from outside after merely waiting out the timers
  // settles nothing. Losses/abandonment settle regardless,
  // so dodging never pays.
  // (no inArena requirement: the CPU fight itself reports
  // inArena 0 — the validated hit evidence below is what
  // proves the match was fought, not a presence flag)
  // server-verified participation and outcome evidence:
  // the shots the server itself accepted during this
  // pending CPU match (counted in cpuShots, reset when
  // the queue cancels, and stamped in pvpShots). A win or
  // draw needs at least six accepted shots — three KOs
  // cannot land on fewer with any weapon — spread over
  // at least 12 seconds of server time, so a fabricated
  // result after merely waiting out the timers and firing
  // a token burst settles nothing; the evidence has to
  // look like a match that was actually fought, at match
  // pace, inside the arena the queue was entered from.
  if (result !== false) {
    if (fighter.cpuShots < 6) return false;
    const shotRows = await db
      .select({ at: schema.pvpShots.at })
      .from(schema.pvpShots)
      .where(and(
        eq(schema.pvpShots.shooterId, playerId),
        gt(schema.pvpShots.at, fighter.queueAt - 1),
      ))
      .orderBy(asc(schema.pvpShots.at))
      .limit(400);
    const firstShot = shotRows[0]?.at ?? 0;
    const lastShot = shotRows[shotRows.length - 1]?.at ?? 0;
    if (shotRows.length < 6) return false;
    if (lastShot - firstShot < 12_000) return false;
    // outcome evidence: damage the server itself validated
    // hit by hit (each tied to one accepted shot, capped
    // by the server weapon table and the 45%-of-maxHp
    // single-hit rule, counted once per shot — see the
    // cpuHits path in the heartbeat). A win is three KOs
    // of a CPU whose HP scales with the player's own
    // (0.8x-1.8x by skill, minus overkill waste on each
    // finishing hit), so the pool must reach 2.2x the
    // fighter's maxHp; a draw needs at least one KO's
    // worth (1.1x). Firing into the air, however long,
    // settles nothing.
    const need = Math.round(fighter.maxHp * (won ? 2.2 : 1.1));
    if (fighter.cpuDamage < need) return false;
  }
  if (minElapsedMs > 0 && fighter.queueAt > 0 &&
      now - fighter.queueAt < minElapsedMs) return false;
  // the CPU was tuned to this rating, so the expectation is
  // even; written as the same Elo the human resolution uses
  const cpuRating = fighter.rating;
  const expected = 1 /
    (1 + Math.pow(10, (cpuRating - fighter.rating) / 400));
  // cg38 security: a client-reported CPU win/draw is not
  // server-verified (no server-side CPU position or KO),
  // so it can never raise the rating or count as a win;
  // it settles as a no-change draw. Only a reported loss
  // (which can only hurt the reporter) still counts.
  const rawDelta = result === false
    ? -Math.max(1, Math.round(32 * expected)) : 0;
  // cg-round63: the recorded change is the change that
  // really lands at the rating floor (5 -> 0 records -5,
  // never -16), so the result screen and the row agree;
  // a draw moves nothing and counts as neither win nor loss
  const delta = Math.max(0, fighter.rating + rawDelta) - fighter.rating;
  await db.update(schema.pvpPlayers).set({
    rating: fighter.rating + delta,
    ratedWins: fighter.ratedWins,
    ratedLosses: fighter.ratedLosses + (result === false ? 1 : 0),
    matchWins: fighter.matchWins,
    matchLosses: fighter.matchLosses + (result === false ? 1 : 0),
    matchState: "finished", cpuShots: 0, cpuDamage: 0,
    matchResult: result === false ? "loss" : "draw",
    ratingDelta: delta, queueAt: 0, matchKey: "",
    opponentId: "", resolvedAt: now, updatedAt: now,
  }).where(eq(schema.pvpPlayers.playerId, playerId));
  return true;
}

const emptyPvp = {
  hp: 100,
  maxHp: 100,
  kills: 0,
  deaths: 0,
  score: 0,
  streak: 0,
  respawnAt: 0,
  invulnUntil: 0,
  duelFull: false,
  team: 0,
  mode: "duel",
  players: [] as {
    id: string; name: string; hp: number; maxHp: number;
    weapon: string; weaponLv: number; kills: number;
    deaths: number; score: number; dead: boolean;
    team: number; mode: string;
  }[],
  shots: [] as {
    id: number; shooterId: string; weapon: string; weaponLv: number;
    x: number; y: number; angle: number; at: number;
  }[],
  events: [] as {
    id: number; kind: string; actorId: string; targetId: string;
    actorName: string; targetName: string; dmg: number;
    weapon: string; at: number;
  }[],
  shotLatest: 0,
  eventLatest: 0,
  rating: 1500,
  ratedWins: 0,
  ratedLosses: 0,
  matchState: "",
  opponentName: "",
  opponentRating: 0,
  ratingDelta: 0,
  matchResult: "",
  ratedCpuAck: false,
  matchKills: 0,
  opponentMatchKills: 0,
  spawnSlot: 0,
  spawnPair: 0,
  respawnPair: 0,
  resolvedAt: 0,
  respawns: [] as {
    id: string; at: number; pair: number; slot: number; team: number;
  }[],
};


// ---------- 取引所 (exchange) ----------
// Wallets and the trade board. Identity is the same
// per-device id + secret as presence; a wallet row is
// created on first use. Coin amounts are whole coins.
// not .int(): zod ints must be safe integers, and purses
// pass that by 無量大数^3; handlers floor the amount
const coinAmount = z.number().min(1).max(1e308);
const coinAmt = (n: number) => clampCoin(Math.floor(n));
const tradeAuth = z.object({
  playerId: playerIdSchema,
  secret: secretSchema,
  name: z.string().max(12).optional(),
});
async function tradePlayer(
  ctx: Ctx, playerId: string, secret: string, name?: string,
): Promise<{ ok: boolean; name: string }> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.onlinePlayers)
    .where(eq(schema.onlinePlayers.id, playerId))
    .limit(1);
  const verdict = await secretVerdict(ctx, rows[0], playerId, secret);
  if (verdict === "bad") return { ok: false, name: "" };
  const now = Date.now();
  if (verdict === "new") {
    await db.insert(schema.onlinePlayers).values({
      id: playerId,
      name: cleanName(name ?? ""),
      secretHash: await sha256Hex(secret),
      createdAt: now,
      lastSeen: 0,
    });
    return { ok: true, name: cleanName(name ?? "") };
  }
  if (verdict === "claim") {
    await db
      .update(schema.onlinePlayers)
      .set({ secretHash: await sha256Hex(secret) })
      .where(eq(schema.onlinePlayers.id, playerId));
  }
  return { ok: true, name: rows[0]?.name ?? cleanName(name ?? "") };
}
async function walletBalance(ctx: Ctx, playerId: string): Promise<number> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.wallets)
    .where(eq(schema.wallets.playerId, playerId))
    .limit(1);
  return clampCoin(rows[0]?.coins ?? 0);
}
async function walletSet(ctx: Ctx, playerId: string, rawCoins: number) {
  const coins = clampCoin(rawCoins);
  const db = ctx.db<typeof schema>();
  await db
    .insert(schema.wallets)
    .values({ playerId, coins, updatedAt: Date.now() })
    .onConflictDoUpdate({
      target: schema.wallets.playerId,
      set: { coins, updatedAt: Date.now() },
    });
}
const tradeOfferView = z.object({
  id: z.number(),
  sellerId: z.string(),
  sellerName: z.string(),
  kind: z.string(),
  itemId: z.string(),
  price: z.number(),
  mine: z.boolean(),
});
const tradeEventView = z.object({
  id: z.number(),
  kind: z.string(),
  otherName: z.string(),
  itemKind: z.string(),
  itemId: z.string(),
  coins: z.number(),
  at: z.number(),
});
const tradeState = z.object({
  ok: z.boolean(),
  reason: z.string(),
  wallet: z.number(),
  offers: z.array(tradeOfferView),
  events: z.array(tradeEventView),
});
async function tradeStateOf(
  ctx: Ctx, playerId: string,
): Promise<z.infer<typeof tradeState>> {
  const db = ctx.db<typeof schema>();
  // the three reads are independent: on the public server
  // each one is a Turso HTTPS round trip, so they fly
  // together instead of queueing behind each other
  const [offers, events, wallet] = await Promise.all([
    db
      .select()
      .from(schema.tradeOffers)
      .where(eq(schema.tradeOffers.status, "open"))
      .orderBy(desc(schema.tradeOffers.id))
      .limit(80),
    db
      .select()
      .from(schema.tradeEvents)
      .where(
        and(
          eq(schema.tradeEvents.playerId, playerId),
          eq(schema.tradeEvents.seen, 0),
        ),
      )
      .orderBy(asc(schema.tradeEvents.id))
      .limit(40),
    walletBalance(ctx, playerId),
  ]);
  return {
    ok: true,
    reason: "",
    wallet,
    offers: offers.map((o) => ({
      id: o.id,
      sellerId: o.sellerId,
      sellerName: o.sellerName,
      kind: o.kind,
      itemId: o.itemId,
      price: o.price,
      mine: o.sellerId === playerId,
    })),
    events: events.map((e) => ({
      id: e.id,
      kind: e.kind,
      otherName: e.otherName,
      itemKind: e.itemKind,
      itemId: e.itemId,
      coins: e.coins,
      at: e.at,
    })),
  };
}
const tradeFail = (reason: string): z.infer<typeof tradeState> => ({
  ok: false, reason, wallet: 0, offers: [], events: [],
});

export const Actions = {
  listSaves: defineAction({
    description:
      "Lists the three save slots for コインゴースト アスレワールド with a small summary of each (coins, rebirths, cleared floors, crown, last saved), so the player can pick a slot to continue, start fresh, or delete.",
    request: z.object({ ownerSecret: ownerSecretArg }),
    response: z.object({
      slots: z.array(z.object({
        slot: z.number(),
        exists: z.boolean(),
        updatedAt: z.number().nullable(),
        coins: z.number(),
        coinExp: z.number(),
        rebirths: z.number(),
        cleared: z.number(),
        crown: z.boolean(),
        recordGen: z.number(),
      })),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const rows = await db
        .select()
        .from(schema.saves)
        .where(eq(schema.saves.owner, owner));
      const byId = new Map(rows.map((r) => [r.id, r]));
      return {
        slots: [1, 2, 3].map((slot) => {
          const row = byId.get(slot);
          const save = row ? parseSave(row.data) : null;
          return {
            slot,
            exists: !!row,
            updatedAt: row ? row.updatedAt : null,
            // cg-settings-malformed-1231: a malformed save
            // document must not hand the settings slot row
            // a negative purse or a 1e308 coin exponent
            coins: save ? Math.max(0, num(save, "coins")) : 0,
            coinExp: save
              ? Math.min(1_000_000, Math.max(0, num(save, "coinExp")))
              : 0,
            rebirths: save ? Math.max(0, num(save, "rebirths")) : 0,
            cleared: save && Array.isArray(save.cleared)
              ? save.cleared.length : 0,
            crown: !!(save && save.crown),
            recordGen: save ? Math.max(0, num(save, "recordGen")) : 0,
          };
        }),
      };
    },
  }),

  loadSave: defineAction({
    description:
      "Loads the saved game state for コインゴースト アスレワールド, settling shadow-fox offline earnings on the server first, or null when no save exists yet.",
    request: z.object({ slot: slotArg, ownerSecret: ownerSecretArg }),
    response: z.object({
      data: z.string().nullable(),
      updatedAt: z.number().nullable(),
      offlineAmount: z.number(),
      offlineLog10: z.number(),
      // cg-round64: 保存文書そのものの時刻と世代（離席精算で
      // 進める前）。端末の鏡像がこれより新しいとき、閉じる
      // 直前の購入・設定がサーバーへ届いていないと分かる
      savedAt: z.number(),
      recordGen: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const rows = await db
        .select()
        .from(schema.saves)
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        )
        .limit(1);
      const row = rows[0];
      if (!row) return { data: null, updatedAt: null, offlineAmount: 0, offlineLog10: -1, savedAt: 0, recordGen: 0 };
      const now = Date.now();
      // a fresh session starts the server's fox clock now; away
      // time is paid by the offline settlement below, never twice
      await db
        .insert(schema.ghostAccrual)
        .values({ owner, id: args.slot, lastAt: now, bank: 0 })
        .onConflictDoUpdate({
          target: [schema.ghostAccrual.owner, schema.ghostAccrual.id],
          // cg-round64: 1枚未満の積み残し（bank）は再読込で
          // 捨てない。時計だけ今へ進める
          set: { lastAt: now },
        });
      const save = parseSave(row.data);
      if (!save) return { data: row.data, updatedAt: row.updatedAt, offlineAmount: 0, offlineLog10: -1, savedAt: 0, recordGen: 0 };
      // offline earnings, settled server-side: 75% of the written
      // rate for the whole time away (月影の札 raises it), once the
      // game has been closed for at least a minute
      const rate = num(save, "ghostRate");
      const rateLog = num(save, "ghostRateLog10");
      const savedAt = num(save, "savedAt");
      // cg-round69: a savedAt far in the future is a device
      // clock that was set ahead when saving. Left alone it
      // suppresses offline earnings until real time catches
      // up with the stamp; clamp the stored stamp to now so
      // away time from here on settles normally. The
      // returned savedAt stays the original for the client's
      // mirror comparison
      if (savedAt > now + 5 * 60 * 1000) {
        save.savedAt = now;
        await db
          .update(schema.saves)
          .set({ data: JSON.stringify(save), updatedAt: now })
          .where(
            and(
              eq(schema.saves.owner, owner),
              eq(schema.saves.id, args.slot),
            ),
          );
        return {
          data: JSON.stringify(save), updatedAt: now,
          offlineAmount: 0, offlineLog10: -1,
          savedAt, recordGen: num(save, "recordGen"),
        };
      }
      const elapsed = savedAt > 0
        ? Math.min(GHOST_ELAPSED_CAP_SEC, (now - savedAt) / 1000)
        : 0;
      if (rateLog > 290 && elapsed >= 60) {
        const amountLog = rateLog +
          Math.log10(elapsed * 0.75 * moonsealFactor(save));
        creditSaveLog(save, amountLog, amountLog, now);
        const data = JSON.stringify(save);
        await db
          .update(schema.saves)
          .set({ data, updatedAt: now })
          .where(
            and(
              eq(schema.saves.owner, owner),
              eq(schema.saves.id, args.slot),
            ),
          );
        return {
          data, updatedAt: now,
          offlineAmount: COIN_CAP, offlineLog10: amountLog,
          savedAt, recordGen: num(save, "recordGen"),
        };
      }
      if (rate > 0 && elapsed >= 60) {
        const amount = clampCoin(Math.floor(
          rate * elapsed * 0.75 * moonsealFactor(save),
        ));
        if (amount > 0) {
          creditSave(save, amount, amount, now);
          const data = JSON.stringify(save);
          await db
            .update(schema.saves)
            .set({ data, updatedAt: now })
            .where(
              and(
                eq(schema.saves.owner, owner),
                eq(schema.saves.id, args.slot),
              ),
            );
          return {
            data, updatedAt: now, offlineAmount: amount,
            offlineLog10: amount > 0 ? Math.log10(amount) : -1,
            savedAt, recordGen: num(save, "recordGen"),
          };
        }
      }
      return { data: row.data, updatedAt: row.updatedAt, offlineAmount: 0, offlineLog10: -1, savedAt, recordGen: num(save, "recordGen") };
    },
  }),

  accrueGhosts: defineAction({
    description:
      "Settles shadow-fox income on the server: integrates the reported coins-per-second rate over the real time since the last settlement, writes the coins into the stored save, and returns the net amount added.",
    request: z.object({
      // the coin economy inflates without a ceiling, so these
      // caps sit far past any reachable rate — a tighter cap
      // made late-game settlements fail validation outright
      ratePerSec: z.number().min(0).max(1e308),
      spent: z.number().min(0).max(1e308),
      // log10 rate/spent for income past the double ceiling
      rateLog10: z.number().min(-1).max(100000).default(-1),
      spentLog10: z.number().min(-1).max(100000).default(-1),
      away: z.boolean(),
      slot: slotArg,
      ownerSecret: ownerSecretArg,
    }),
    response: z.object({
      added: z.number(), applied: z.boolean(), addedLog10: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const now = Date.now();
      const accrualRows = await db
        .select()
        .from(schema.ghostAccrual)
        .where(
          and(
            eq(schema.ghostAccrual.owner, owner),
            eq(schema.ghostAccrual.id, args.slot),
          ),
        )
        .limit(1);
      const accrual = accrualRows[0];
      // a zero rate with nothing spent is the client's clock-reset
      // signal (rebirth / fresh life): restart from now, bank empty
      if (args.ratePerSec <= 0 && args.spent <= 0 &&
        args.rateLog10 < 0 && args.spentLog10 < 0) {
        await db
          .insert(schema.ghostAccrual)
          .values({ owner, id: args.slot, lastAt: now, bank: 0 })
          .onConflictDoUpdate({
            target: [schema.ghostAccrual.owner, schema.ghostAccrual.id],
            set: { lastAt: now, bank: 0 },
          });
        return { added: 0, applied: true, addedLog10: -1 };
      }
      if (!accrual) {
        await db
          .insert(schema.ghostAccrual)
          .values({ owner, id: args.slot, lastAt: now, bank: 0 });
        return { added: 0, applied: false, addedLog10: -1 };
      }
      const saveRows = await db
        .select()
        .from(schema.saves)
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        )
        .limit(1);
      const saveRow = saveRows[0];
      const save = saveRow ? parseSave(saveRow.data) : null;
      if (!saveRow || !save) return { added: 0, applied: false, addedLog10: -1 };
      const elapsed = Math.min(
        GHOST_ELAPSED_CAP_SEC,
        Math.max(0, (now - accrual.lastAt) / 1000),
      );
      // while the game is open the written rate is paid in full;
      // time with the tab hidden or the device asleep pays the
      // offline 75% past the first two seconds, as the help says
      const effective = args.away
        ? Math.min(elapsed, 2) +
          Math.max(0, elapsed - 2) * 0.75 * moonsealFactor(save)
        : Math.min(elapsed, 180) +
          Math.max(0, elapsed - 180) * 0.75 * moonsealFactor(save);
      if (args.rateLog10 > 290) {
        // cg-round69: spent can exceed this interval's gross
        // (the display drip ran at full rate while settlement
        // was skipped — a kart race, a hidden tab — and the
        // server discounts past 180s). The excess is a debt
        // carried in bankLog (< -1 encodes -(debtLog + 2);
        // -1 stays "none"), paid from later income exactly
        // like the ordinary path's negative bank. Returning
        // added=COIN_CAP with addedLog10=-1 here made the
        // client earn the coin cap outright
        const grossLog = effective > 0
          ? args.rateLog10 + Math.log10(effective) : -1;
        const totalLog = logAddAmount(
          accrual.bankLog >= 0 ? accrual.bankLog : -1, grossLog);
        const debtLog = accrual.bankLog < -1
          ? -accrual.bankLog - 2 : -1;
        const obligations = logAddAmount(args.spentLog10, debtLog);
        const netLog = logSubAmount(totalLog, obligations);
        let nextBankLog = -1;
        if (netLog < 0 && obligations >= 0) {
          const excessLog = totalLog >= 0
            ? logSubAmount(obligations, totalLog) : obligations;
          if (excessLog >= 0) nextBankLog = -(excessLog + 2);
        }
        creditSaveLog(save, grossLog, netLog, now);
        save.ghostRate = args.ratePerSec;
        save.ghostRateLog10 = args.rateLog10;
        await db
          .update(schema.saves)
          .set({ data: JSON.stringify(save), updatedAt: now })
          .where(
            and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
          );
        await db
          .update(schema.ghostAccrual)
          .set({ lastAt: now, bank: 0, bankLog: nextBankLog })
          .where(
            and(
              eq(schema.ghostAccrual.owner, owner),
              eq(schema.ghostAccrual.id, args.slot),
            ),
          );
        return {
          added: netLog >= 0 ? COIN_CAP : 0,
          applied: true, addedLog10: netLog,
        };
      }
      const gross = clampCoin(args.ratePerSec * effective);
      // cg-round69: a debt carried from the log regime folds
      // into the ordinary bank once, never resurfacing later
      const logDebt = accrual.bankLog < -1
        ? Math.pow(10, Math.min(308, -accrual.bankLog - 2)) : 0;
      const bankRaw = accrual.bank + gross - args.spent - logDebt;
      const bank = clampCoin(bankRaw) * (bankRaw < 0 ? -1 : 1);
      const added = Math.trunc(bank);
      creditSave(save, Math.round(gross), added, now);
      save.ghostRate = args.ratePerSec;
      await db
        .update(schema.saves)
        .set({ data: JSON.stringify(save), updatedAt: now })
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        );
      await db
        .update(schema.ghostAccrual)
        .set({ lastAt: now, bank: bank - added, bankLog: -1 })
        .where(
          and(
            eq(schema.ghostAccrual.owner, owner),
            eq(schema.ghostAccrual.id, args.slot),
          ),
        );
      return { added, applied: true, addedLog10: -1 };
    },
  }),

  saveSave: defineAction({
    description:
      "Persists the whole game state JSON for コインゴースト アスレワールド so progress, best times and ghosts survive reloads.",
    request: z.object({
      data: z.string().min(2).max(2_000_000),
      slot: slotArg,
      ownerSecret: ownerSecretArg,
    }),
    response: z.object({ ok: z.literal(true), savedAt: z.number() }),
    async handler(ctx, args): Promise<{ ok: true; savedAt: number }> {
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const now = Date.now();
      await db
        .insert(schema.saves)
        .values({ owner, id: args.slot, data: args.data, updatedAt: now })
        .onConflictDoUpdate({
          target: [schema.saves.owner, schema.saves.id],
          set: { data: args.data, updatedAt: now },
        });
      return { ok: true, savedAt: now };
    },
  }),

  // 引き継ぎコードの読み込み。サーバーに記録済みの
  // セーブより古い内容（発行時刻・世代が前）では
  // コイン・所持品・進行を後戻りさせない。拒否時は
  // 保存済みセーブを一切変更しない。空きスロットと
  // 世代記録のない既存セーブへの初回読み込みは許可
  // し、読み込み後は世代を記録する。判定は
  // transfer-judge.ts をクライアントと共有する。
  importTransferSave: defineAction({
    description:
      "Imports a save-transfer code into a slot of コインゴースト アスレワールド, refusing a code older than the server-recorded save so coins, items and progress never roll back; an empty slot or a legacy save without a generation record accepts the import and records the generation from then on.",
    request: z.object({
      data: z.string().min(2).max(2_000_000),
      slot: slotArg,
      exportedAt: z.number().int().min(0),
      ownerSecret: ownerSecretArg,
    }),
    response: z.object({
      ok: z.boolean(),
      reason: z.string(),
      data: z.string(),
    }),
    async handler(ctx, args) {
      const incoming = parseSave(args.data);
      if (!incoming ||
          typeof incoming.coins !== "number" ||
          !Number.isFinite(incoming.coins) || incoming.coins < 0 ||
          !Array.isArray(incoming.cleared))
        return { ok: false, reason: "broken", data: "" };
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const rows = await db
        .select()
        .from(schema.saves)
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        )
        .limit(1);
      const row = rows[0];
      const dest = row ? parseSave(row.data) : null;
      const verdict = judgeTransferImport(
        {
          exists: !!row,
          updatedAt: row ? row.updatedAt : null,
          recordGen: dest ? num(dest, "recordGen") : 0,
          sameContent: dest ? sameSaveContent(dest, incoming) : false,
        },
        {
          exportedAt: args.exportedAt,
          recordGen: num(incoming, "recordGen"),
        },
      );
      if (!verdict.ok)
        return { ok: false, reason: verdict.reason, data: "" };
      const now = Date.now();
      incoming.recordGen = Math.max(
        dest ? num(dest, "recordGen") : 0,
        num(incoming, "recordGen"),
      ) + 1;
      incoming.savedAt = now;
      const data = JSON.stringify(incoming);
      await db
        .insert(schema.saves)
        .values({ owner, id: args.slot, data, updatedAt: now })
        .onConflictDoUpdate({
          target: [schema.saves.owner, schema.saves.id],
          set: { data, updatedAt: now },
        });
      return { ok: true, reason: verdict.reason, data };
    },
  }),

  deleteSave: defineAction({
    description:
      "Deletes the saved game state for コインゴースト アスレワールド entirely, so the next load starts a brand-new tower.",
    request: z.object({ slot: slotArg, ownerSecret: ownerSecretArg }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      await db
        .delete(schema.saves)
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        );
      await db
        .delete(schema.ghostAccrual)
        .where(
          and(
            eq(schema.ghostAccrual.owner, owner),
            eq(schema.ghostAccrual.id, args.slot),
          ),
        );
      return { ok: true };
    },
  }),
  // Developer cheats: authorization and application both live
  // here. The client only sends the code the developer typed;
  // the expected value exists solely as a hash in this server
  // module, never in client-visible source. A wrong code is a
  // plain refusal, and nothing is written.
  devCheat: defineAction({
    description:
      "Developer-only cheat for コインゴースト アスレワールド: verifies the developer code on the server and applies the requested grant (coins, weapons, HP, abilities, stage unlocks, shards) directly to the stored save.",
    request: z.object({
      code: z.string().min(1).max(64),
      kind: z.enum([
        "check", "coins1m", "coins100m", "coins10b",
        "weapons", "hp", "abilities", "unlock", "shards", "seals", "explore",
      ]),
      slot: slotArg,
      ownerSecret: ownerSecretArg,
    }),
    response: z.object({ ok: z.boolean(), data: z.string() }),
    async handler(ctx, args) {
      const expected =
        "78ff1fb4a1429482194abd61e5d4b3a703da61ff895e8f7eba797a2076731c9b";
      if ((await sha256Hex(args.code.trim())) !== expected)
        return { ok: false, data: "" };
      if (args.kind === "check") return { ok: true, data: "" };
      const db = ctx.db<typeof schema>();
      const owner = await resolveSaveOwner(ctx, args.ownerSecret);
      const rows = await db
        .select()
        .from(schema.saves)
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        )
        .limit(1);
      const row = rows[0];
      const save = row ? parseSave(row.data) : null;
      if (!row || !save) return { ok: false, data: "" };
      const rec = (key: string): SaveJson => {
        const v = save[key];
        const out =
          v && typeof v === "object" && !Array.isArray(v)
            ? (v as SaveJson)
            : {};
        save[key] = out;
        return out;
      };
      switch (args.kind) {
        case "coins1m":
          save.coins = clampCoin(num(save, "coins") + 100_000_000);
          break;
        case "coins100m":
          save.coins = clampCoin(num(save, "coins") + 10_000_000_000);
          break;
        case "coins10b":
          save.coins = clampCoin(num(save, "coins") + 1_000_000_000_000);
          break;
        case "weapons": {
          const ids = [
            "pachinko", "starbow", "windshot", "flamestaff", "icespear",
            "thunderrifle", "dragoncannon", "starcannon", "mameppou",
            "hanabi", "shuriken", "mizudeppou", "dokubari", "jishaku",
            "hikari", "ganseki", "fubuki", "coilgun", "yougan",
            "kagebari", "ryusei", "arashi", "tokidokei", "ginga", "shuuen",
            "bokken", "tantou", "ootsuchi", "tsukikage", "nagayari",
            "ryuurin", "sousei", "oougama", "shuuenken",
            // exploration pedestal weapons and gamble drops
            // are part of "all items" too (2026-12-23)
            "hisuiyabuki", "tasogarehou", "souhyoujuu", "shinenhou",
            "shionhou", "oukanken", "nanatsu", "ougonpachi",
            "seiya-suzu",
          ];
          const ownedBefore = Array.isArray(save.ownedWeapons)
            ? (save.ownedWeapons as string[]) : [];
          save.ownedWeapons = [...new Set([...ownedBefore, ...ids])];
          const lv = rec("weaponLv");
          for (const id of ids) lv[id] = num(lv, id) + 10;
          break;
        }
        case "hp":
          save.hpLv = num(save, "hpLv") + 10;
          save.bootsLv = 5;
          save.featherLv = 2;
          break;
        case "abilities": {
          const up = rec("upgrades");
          for (const id of ["double", "triple", "dash", "glide", "wallkick"])
            up[id] = 1;
          break;
        }
        case "unlock":
          save.discovered = [1, 2, 3, 4, 5, 6, 7, 8];
          save.cleared = [1, 2, 3, 4, 5, 6, 7];
          save.unlocked = [1, 2, 3, 4, 5, 6, 7];
          save.crown = true;
          save.hiddenFound = true;
          break;
        case "seals": {
          // every 印 (emblem / swift / untouched on all
          // floors, 星屑の印 included) plus reward-stamp
          // levels on every floor
          const seals = rec("seals");
          const unit = rec("unit");
          for (const id of [1, 2, 3, 4, 5, 6, 7]) {
            seals[String(id)] = 7;
            unit[String(id)] = num(unit, String(id)) + 10;
          }
          break;
        }
        case "explore": {
          // 探索のアイテム全入手: 宝箱の報酬・強化石・台座の武器
          const ids: string[] = [];
          for (let f = 1; f <= 8; f++)
            for (const k of ["r1", "r2", "r3", "w1", "w2"])
              ids.push(`explore-${k[0]}${f}-${k[1]}`);
          const before = Array.isArray(save.exploreRewards)
            ? (save.exploreRewards as string[]) : [];
          save.exploreRewards = [...new Set([...before, ...ids])];
          const ped = ["hisuiyabuki", "tasogarehou", "souhyoujuu",
            "shinenhou", "shionhou", "oukanken"];
          const owned = Array.isArray(save.ownedWeapons)
            ? (save.ownedWeapons as string[]) : [];
          save.ownedWeapons = [...new Set([...owned, ...ped])];
          const lv2 = rec("weaponLv");
          for (const id of ped) lv2[id] = Math.max(num(lv2, id), 6);
          break;
        }
        case "shards":
          save.shards = num(save, "shards") + 100;
          save.totalShards = num(save, "totalShards") + 100;
          save.altarLv = num(save, "altarLv") + 1;
          break;
      }
      const now = Date.now();
      save.savedAt = now;
      await db
        .update(schema.saves)
        .set({ data: JSON.stringify(save), updatedAt: now })
        .where(
          and(eq(schema.saves.owner, owner), eq(schema.saves.id, args.slot)),
        );
      return { ok: true, data: JSON.stringify(save) };
    },
  }),

  // The account itself, apart from presence: the public id +
  // secret the device keeps locally are registered here on
  // first entry and reconciled on every load and every name
  // or setting change, so re-entering restores the same
  // account — name, rating record, wallet and settings —
  // instead of minting a new fox. Name and settings carry
  // the device timestamp of their last change; anything
  // older (a stale tab, an out-of-order retry) is refused
  // and the stored, newer values are returned for the
  // client to adopt, so a rename can never roll back.
  accountSync: defineAction({
    description:
      "Registers or restores this device's online account for コインゴースト アスレワールド (public id, display name, settings, rating record and wallet), refusing stale name/setting writes so renames never roll back.",
    request: z.object({
      id: playerIdSchema,
      secret: secretSchema,
      name: z.string().max(16),
      nameAt: z.number().int().min(0),
      online: z.boolean(),
      glideAuto: z.boolean(),
      settingsAt: z.number().int().min(0),
    }),
    response: z.object({
      ok: z.boolean(),
      id: z.string(),
      name: z.string(),
      nameAt: z.number(),
      online: z.boolean(),
      glideAuto: z.boolean(),
      settingsAt: z.number(),
      rating: z.number(),
      ratedWins: z.number(),
      ratedLosses: z.number(),
      wallet: z.number(),
      createdAt: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const fail = {
        ok: false, id: args.id, name: "", nameAt: 0,
        online: args.online, glideAuto: args.glideAuto,
        settingsAt: args.settingsAt, rating: 1500,
        ratedWins: 0, ratedLosses: 0, wallet: 0, createdAt: 0,
      };
      const rows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.id))
        .limit(1);
      const prev = rows[0];
      const verdict = await secretVerdict(ctx, prev, args.id, args.secret);
      if (verdict === "bad") return fail;
      const secretHash = await sha256Hex(args.secret);
      const incomingName = cleanName(args.name);
      const acceptName = !prev || args.nameAt >= prev.nameAt;
      const name = acceptName ? incomingName : prev.name;
      const nameAt = acceptName
        ? Math.max(args.nameAt, prev?.nameAt ?? 0)
        : prev.nameAt;
      let storedSettings: {
        online?: unknown; glideAuto?: unknown; at?: unknown;
      } = {};
      try {
        const parsed: unknown = JSON.parse(prev?.settings || "{}");
        if (parsed && typeof parsed === "object")
          storedSettings = parsed as typeof storedSettings;
      } catch { /* a corrupt settings blob just gets replaced */ }
      const storedAt =
        typeof storedSettings.at === "number" ? storedSettings.at : 0;
      const acceptSettings = !prev || args.settingsAt >= storedAt;
      const online = acceptSettings
        ? args.online
        : storedSettings.online !== false;
      const glideAuto = acceptSettings
        ? args.glideAuto
        : storedSettings.glideAuto !== false;
      const settingsAt = acceptSettings
        ? Math.max(args.settingsAt, storedAt)
        : storedAt;
      const settings = JSON.stringify({ online, glideAuto, at: settingsAt });
      if (!prev) {
        await db.insert(schema.onlinePlayers).values({
          id: args.id,
          name,
          nameAt,
          settings,
          secretHash,
          createdAt: now,
          lastSeen: 0, // presence heartbeat owns lastSeen
        });
      } else {
        await db
          .update(schema.onlinePlayers)
          .set({
            name, nameAt, settings,
            // never replace the primary device secret with a
            // Google-minted credential (or vice versa): both
            // must keep proving this fox
            secretHash: prev.secretHash || secretHash,
          })
          .where(eq(schema.onlinePlayers.id, args.id));
        if (prev.name !== name) {
          // rankings and open trade offers show the new name
          // at once, not whenever they next happen to update
          await db
            .update(schema.onlineRecords)
            .set({ name })
            .where(eq(schema.onlineRecords.playerId, args.id));
          await db
            .update(schema.tradeOffers)
            .set({ sellerName: name })
            .where(
              and(
                eq(schema.tradeOffers.sellerId, args.id),
                eq(schema.tradeOffers.status, "open"),
              ),
            );
        }
      }
      // the rating record and wallet belong to the account:
      // make sure both rows exist from first entry, so the
      // restored account always carries them
      const pvpRows = await db
        .select()
        .from(schema.pvpPlayers)
        .where(eq(schema.pvpPlayers.playerId, args.id))
        .limit(1);
      if (!pvpRows[0])
        await db.insert(schema.pvpPlayers).values({
          playerId: args.id, updatedAt: now,
        });
      const walletRows = await db
        .select()
        .from(schema.wallets)
        .where(eq(schema.wallets.playerId, args.id))
        .limit(1);
      if (!walletRows[0])
        await db.insert(schema.wallets).values({
          playerId: args.id, coins: 0, updatedAt: now,
        });
      const pvp = pvpRows[0];
      return {
        ok: true,
        id: args.id,
        name,
        nameAt,
        online,
        glideAuto,
        settingsAt,
        rating: pvp?.rating ?? 1500,
        ratedWins: pvp?.ratedWins ?? 0,
        ratedLosses: pvp?.ratedLosses ?? 0,
        wallet: walletRows[0]?.coins ?? 0,
        createdAt: prev?.createdAt ?? now,
      };
    },
  }),

  onlineSync: defineAction({
    description:
      "Realtime online heartbeat for コインゴースト アスレワールド: publishes this fox's position, look, stamp and progress, referees PvP arena shots and hits, and returns every other player currently in the tower plus new chat messages and arena state.",
    request: z.object({
      me: presenceSchema,
      secret: secretSchema,
      chatSince: z.number().int().min(0),
      // PvP: shots fired since the last heartbeat, hits the
      // victim's client saw land, and the cursors for the
      // shot / event streams coming back
      shots: z
        .array(
          z.object({
            x: z.number().min(-200).max(3000),
            y: z.number().min(-14500).max(8200),
            angle: z.number().min(-Math.PI * 2).max(Math.PI * 2),
            ageMs: z.number().int().min(0).max(3000),
            weapon: z.string().max(40).optional(),
            weaponLv: z.number().int().min(0).max(80).optional(),
            // the firing client's shot counter, so a
            // rated-CPU hit report can name this exact shot
            seq: z.number().int().min(0).max(1e9).optional(),
          }),
        )
        .max(12)
        .optional(),
      // rated CPU fallback hits: each names one accepted
      // shot by seq and the damage it dealt the CPU; the
      // server caps it by its own weapon table and counts
      // it once per shot (see cpuDamage in settleRatedCpu)
      cpuHits: z
        .array(
          z.object({
            seq: z.number().int().min(1).max(1e9),
            dmg: z.number().int().min(1).max(1000000),
          }),
        )
        .max(24)
        .optional(),
      hits: z
        .array(
          z.object({
            shotId: z.number().int().min(1),
            pellet: z.number().int().min(0).max(8),
          }),
        )
        .max(24)
        .optional(),
      shotSince: z.number().int().min(0).optional(),
      eventSince: z.number().int().min(0).optional(),
    }),
    response: z.object({
      ok: z.boolean(),
      serverNow: z.number(),
      // how long the handler itself took, so the client can
      // tell network distance from server work in its
      // 通信 display
      serverMs: z.number().optional(),
      onlineCount: z.number(),
      players: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          skin: z.string(),
          pet: z.string(),
          hat: z.string(),
          outfit: z.string(),
          x: z.number(),
          y: z.number(),
          facing: z.number(),
          pose: z.string(),
          place: z.string(),
          emote: z.string(),
          emoteAt: z.number(),
          emblems: z.number(),
          crown: z.boolean(),
          // server time of this player's last heartbeat:
          // the stamp the duel interpolation buffer
          // orders snapshots by (stale ones are dropped)
          seenAt: z.number(),
        }),
      ),
      chat: z.array(
        z.object({
          id: z.number(),
          playerId: z.string(),
          name: z.string(),
          text: z.string(),
          at: z.number(),
        }),
      ),
      chatLatest: z.number(),
      chatReset: z.boolean().optional(),
      pvp: z.object({
        hp: z.number(),
        maxHp: z.number(),
        kills: z.number(),
        deaths: z.number(),
        score: z.number(),
        streak: z.number(),
        respawnAt: z.number(),
        invulnUntil: z.number(),
        duelFull: z.boolean().optional(),
        team: z.number().optional(),
        mode: z.string().optional(),
        players: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            hp: z.number(),
            maxHp: z.number(),
            weapon: z.string(),
            weaponLv: z.number(),
            kills: z.number(),
            deaths: z.number(),
            score: z.number(),
            dead: z.boolean(),
            team: z.number().optional(),
            mode: z.string().optional(),
            spawnSlot: z.number().optional(),
            ageMs: z.number().optional(),
          }),
        ),
        shots: z.array(
          z.object({
            id: z.number(),
            shooterId: z.string(),
            weapon: z.string(),
            weaponLv: z.number(),
            x: z.number(),
            y: z.number(),
            angle: z.number(),
            at: z.number(),
          }),
        ),
        events: z.array(
          z.object({
            id: z.number(),
            kind: z.string(),
            actorId: z.string(),
            targetId: z.string(),
            actorName: z.string(),
            targetName: z.string(),
            dmg: z.number(),
            weapon: z.string(),
            at: z.number(),
          }),
        ),
        shotLatest: z.number(),
        eventLatest: z.number(),
        rating: z.number().optional(),
        ratedWins: z.number().optional(),
        ratedLosses: z.number().optional(),
        matchState: z.string().optional(),
        opponentName: z.string().optional(),
        opponentRating: z.number().optional(),
        opponentId: z.string().optional(),
        ratingDelta: z.number().optional(),
        matchResult: z.string().optional(),
        // the rated CPU result this heartbeat carried was
        // received and needs no resend (settled now, already
        // settled, or nothing was pending)
        ratedCpuAck: z.boolean().optional(),
        matchKills: z.number().optional(),
        opponentMatchKills: z.number().optional(),
        spawnSlot: z.number().optional(),
        spawnPair: z.number().optional(),
        respawnPair: z.number().optional(),
        resolvedAt: z.number().optional(),
        respawns: z.array(z.object({
          id: z.string(), at: z.number(), pair: z.number(),
          slot: z.number(), team: z.number(),
        })).optional(),
      }),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const me = args.me;
      const name = cleanName(me.name);
      const parsedMode = parseArenaMode(me.arenaMode);
      const arenaMode = parsedMode.mode;
      // Latency shape of this handler (the duel heartbeat):
      // on the public server every query is a Turso HTTPS
      // round trip, so independent reads/writes are started
      // together and awaited as batches — a plain arena
      // heartbeat costs ~4 round trips instead of the ~15
      // sequential ones it used to, which at Render↔Turso
      // distances was most of a second per beat. `start`
      // begins a query now; `queue` begins a write whose
      // completion is awaited before anything that must
      // observe it.
      const start = <T,>(q: PromiseLike<T>): Promise<T> =>
        Promise.resolve(q);
      const writes: Promise<unknown>[] = [];
      const queue = (q: PromiseLike<unknown>) => {
        writes.push(start(q));
      };
      const flushWrites = async () => {
        if (writes.length) await Promise.all(writes.splice(0));
      };
      // ----- batch A: the three reads everything keys off,
      // flown together (my presence row, my fighter row,
      // and who already holds slots in this format)
      const secretHash = await sha256Hex(args.secret);
      const [existing, pvpRows, active, credRows] = await Promise.all([
        start(db
          .select()
          .from(schema.onlinePlayers)
          .where(eq(schema.onlinePlayers.id, me.id))
          .limit(1)),
        start(db
          .select()
          .from(schema.pvpPlayers)
          .where(eq(schema.pvpPlayers.playerId, me.id))
          .limit(1)),
        me.inArena
          ? start(db
              .select({
                playerId: schema.pvpPlayers.playerId,
                team: schema.pvpPlayers.team,
                spawnSlot: schema.pvpPlayers.spawnSlot,
              })
              .from(schema.pvpPlayers)
              .where(
                and(
                  eq(schema.pvpPlayers.inArena, 1),
                  eq(schema.pvpPlayers.mode, arenaMode),
                  gt(schema.pvpPlayers.updatedAt, now - ONLINE_WINDOW_MS),
                ),
              )
              .limit(16))
          : Promise.resolve([] as {
              playerId: string; team: number; spawnSlot: number;
            }[]),
        // a Google-minted credential proves this fox too
        start(db
          .select({ playerId: schema.accountCredentials.playerId })
          .from(schema.accountCredentials)
          .where(eq(schema.accountCredentials.secretHash, secretHash))
          .limit(1)),
      ]);
      const prev = existing[0];
      if (prev && prev.secretHash && prev.secretHash !== secretHash &&
          credRows[0]?.playerId !== me.id) {
        // someone else's public id without their secret: refuse
        // quietly, publish nothing, reveal nothing
        return {
          ok: false,
          serverNow: now,
          serverMs: Date.now() - now,
          onlineCount: 0,
          players: [],
          chat: [],
          chatLatest: args.chatSince,
          pvp: {
            ...emptyPvp,
            shotLatest: args.shotSince ?? 0,
            eventLatest: args.eventSince ?? 0,
          },
        };
      }
      const wasAway = !prev || prev.lastSeen < now - ONLINE_WINDOW_MS;
      const emoteChanged = !prev || me.emoteSeq !== prev.emoteSeq;
      // accountSync owns the display name once it has been
      // timestamped: a heartbeat from a stale tab carrying
      // the old name must not roll a rename back. Legacy
      // rows (nameAt 0) still take the heartbeat's name.
      const row = {
        id: me.id,
        name: prev && prev.nameAt > 0 ? prev.name : name,
        skin: cleanText(me.skin, 40) || "akagitsune",
        pet: cleanText(me.pet, 40) || "none",
        hat: cleanText(me.hat ?? "none", 40) || "none",
        outfit: cleanText(me.outfit ?? "none", 40) || "none",
        x: me.x,
        y: me.y,
        facing: me.facing < 0 ? -1 : 1,
        pose: cleanText(me.pose, 16) || "idle",
        place: cleanText(me.place, 40),
        emote: cleanText(me.emote, 48),
        emoteSeq: me.emoteSeq,
        emoteAt: emoteChanged && me.emote ? now : (prev?.emoteAt ?? 0),
        emblems: clampInt(me.emblems, 0, 6),
        seals: clampInt(me.seals, 0, 18),
        rebirths: clampInt(me.rebirths, 0, 1e6),
        altarLv: clampInt(me.altarLv, 0, 1e6),
        crown: me.crown ? 1 : 0,
        ecoLog: me.ecoLog ?? prev?.ecoLog ?? 0,
        ecoLabel: cleanText(me.ecoLabel ?? "", 24) || prev?.ecoLabel || "",
        discovered: clampInt(me.discovered, 0, 8),
        // keep the primary device secret; a heartbeat proven
        // by a Google credential must not overwrite it
        secretHash: prev?.secretHash || secretHash,
        createdAt: prev?.createdAt ?? now,
        lastSeen: now,
      };
      queue(db
        .insert(schema.onlinePlayers)
        .values(row)
        .onConflictDoUpdate({
          target: schema.onlinePlayers.id,
          set: row,
        }));
      // keep record names in step with a rename, cheaply: only
      // when the name actually changed
      if (prev && prev.name !== row.name) {
        queue(db
          .update(schema.onlineRecords)
          .set({ name: row.name })
          .where(eq(schema.onlineRecords.playerId, me.id)));
      }
      // ----- PvP arena refereeing -----
      // This fox's fighter row: created on first heartbeat,
      // healed on entering the arena, revived when its respawn
      // time passes. Weapon and maxHp follow the loadout the
      // client reports (bought with coins there); damage and
      // cooldown are enforced from PVP_WEAPONS here.
      const weaponId =
        me.weapon && PVP_WEAPONS[me.weapon] ? me.weapon : "pachinko";
      // 体力とステータスをそろえる: the referee itself holds
      // every fighter at HP 100, weapon 段階0 and no character
      // correction, whatever the client reports — both sides
      // are exactly equal by construction, not by trust
      const weaponLv = parsedMode.equal
        ? 0 : clampInt(me.weaponLv ?? 0, 0, 80);
      const maxHp = parsedMode.equal
        ? 100 : clampInt(me.maxHp ?? 100, 100, 100000);
      const duelAtk = parsedMode.equal
        ? 0 : clampInt(me.duelAtk ?? 0, 0, 20);
      const duelDef = parsedMode.equal
        ? 0 : clampInt(me.duelDef ?? 0, 0, 20);
      let inArena = me.inArena ? 1 : 0;
      let duelFull = false;
      const capacity = parsedMode.base === "ffa" ? 8
        : parsedMode.base.startsWith("team")
          ? parsedMode.teamSize * 2
          : parsedMode.base === "rated" ? 999
          : 2;
      let assignedTeam = 0;
      // symmetric spawn assignment candidates, applied
      // only on a fresh entry (see entering below)
      let takenSlots: number[] = [];
      let duelOtherId = "";
      if (inArena === 1) {
        // each format has its own slots: 1v1 two foxes, FFA
        // eight, team twice the team size. A full format
        // sends this fox back to the lobby.
        const othersActive = active.filter((f) => f.playerId !== me.id);
        const mine = active.find((f) => f.playerId === me.id);
        if (!mine && othersActive.length >= capacity) {
          inArena = 0;
          duelFull = true;
        }
        if (parsedMode.base.startsWith("team")) {
          assignedTeam = mine
            ? mine.team
            : othersActive.filter((f) => f.team === 0).length <=
                othersActive.filter((f) => f.team === 1).length
              ? 0
              : 1;
          takenSlots = othersActive
            .filter((f) => f.team === assignedTeam)
            .map((f) => f.spawnSlot);
        } else {
          takenSlots = othersActive.map((f) => f.spawnSlot);
          duelOtherId = othersActive[0]?.playerId ?? "";
        }
      }
      const freeSlot = (cap: number) => {
        for (let i = 0; i < cap; i++)
          if (!takenSlots.includes(i)) return i;
        return 0;
      };
      const assignedSlot = parsedMode.base === "ffa"
        ? freeSlot(8)
        : parsedMode.base.startsWith("team") ? freeSlot(4)
        : freeSlot(2);
      const assignedPair = Math.floor(Math.random() * 7);
      let ratedCpuAck = false;
      let fighter = pvpRows[0];
      if (!fighter) {
        fighter = {
          playerId: me.id, inArena, hp: maxHp, maxHp,
          weapon: weaponId, weaponLv, kills: 0, deaths: 0,
          score: 0, streak: 0, lastShotAt: 0, respawnAt: 0,
          invulnUntil: inArena ? now + 1500 : 0,
          mode: arenaMode, team: assignedTeam,
          atk: duelAtk, def: duelDef, updatedAt: now,
          rating: 1500, ratedWins: 0, ratedLosses: 0,
          matchKey: "",
          // a first-ever rated entry queues immediately,
          // exactly like a re-entry does
          queueAt: inArena === 1 && parsedMode.base === "rated"
            ? now : 0,
          matchKills: 0, cpuShots: 0, cpuDamage: 0,
          matchState: inArena === 1 && parsedMode.base === "rated"
            ? "waiting" : "",
          matchResult: "", ratingDelta: 0,
          opponentId: "", resolvedAt: 0,
          arenaSession: me.arenaSession ?? 0,
          spawnSlot: assignedSlot, spawnPair: assignedPair,
          respawnPair: assignedPair,
          matchWins: 0, matchLosses: 0,
        };
        queue(db.insert(schema.pvpPlayers).values(fighter));
      } else {
        const sessionChanged =
          me.arenaSession !== undefined && me.arenaSession > 0 &&
          me.arenaSession !== fighter.arenaSession;
        const entering =
          inArena === 1 &&
          (fighter.inArena !== 1 || fighter.mode !== arenaMode ||
            sessionChanged);
        // rated CPU fallback settlement, before any arena
        // transition below can clear the pending state: a
        // reported result settles as reported (win up, loss
        // down, saved on the row the answer re-reads), and
        // entering another format with the CPU match still
        // unsettled is abandoning it — a loss, like a rated
        // disconnect. Only a timed-out rated queue reaches
        // this; manual CPU, casual, FFA and team fights never
        // leave that state behind.
        if (me.ratedCpuResult) {
          const settled = await settleRatedCpu(
            ctx, me.id,
            me.ratedCpuResult === "draw" ? "draw"
              : me.ratedCpuResult === "win", now, 30_000);
          if (settled) {
            const fresh = await db
              .select()
              .from(schema.pvpPlayers)
              .where(eq(schema.pvpPlayers.playerId, me.id))
              .limit(1);
            if (fresh[0]) fighter = fresh[0];
          }
          // ack unless the queue is merely young (a result
          // reported before the search could have timed out
          // is kept for resend, never silently dropped)
          ratedCpuAck = settled ||
            fighter.matchState === "finished" ||
            (fighter.matchState !== "cancelled" &&
              fighter.matchState !== "waiting");
        } else if (entering && (fighter.matchState === "cancelled" ||
            // cg-round68: 募集の取消が届かないまま機械戦へ移り、
            // 試合の途中で再読込すると保留は古い "waiting" の
            // まま残る。別の形式へ入る遷移でそのまま消すと棄権
            // 逃れになるため、募集時間を大きく超えた waiting
            // も機械戦の保留として扱う。募集の途中で決闘場を
            // 出た若い waiting は下の leftQueue で消える
            (fighter.matchState === "waiting" &&
              fighter.queueAt > 0 &&
              now - fighter.queueAt >= 18000))) {
          // only a fresh pending CPU match counts as
          // abandoned: a "cancelled" left over from an old
          // session (its result report never landed, the
          // tab closed on the result banner) must not turn
          // into a loss days later — clear it unsettled.
          // queueAt carries the cancel stamp; rows from
          // before stamps existed read as stale.
          const freshPending = fighter.queueAt > 0 &&
            now - fighter.queueAt < 600_000;
          if (freshPending) {
            if (await settleRatedCpu(ctx, me.id, false, now)) {
              const fresh = await db
                .select()
                .from(schema.pvpPlayers)
                .where(eq(schema.pvpPlayers.playerId, me.id))
                .limit(1);
              if (fresh[0]) fighter = fresh[0];
            }
          } else {
            fighter = {
              ...fighter, matchState: "", queueAt: 0,
              matchKey: "", opponentId: "",
            };
            queue(db.update(schema.pvpPlayers).set({
              matchState: "", queueAt: 0, matchKey: "",
              opponentId: "", updatedAt: now,
            }).where(eq(schema.pvpPlayers.playerId, me.id)));
          }
        }
        // abandoning a matched rated game — leaving, moving
        // to another format, or re-entering fresh — is a
        // disconnect loss; the opponent never waits forever.
        // A pairing that dissolves in its first seconds
        // with no KO yet is void instead (see
        // voidEarlyRatedMatch), never a phantom loss.
        if ((inArena === 0 || entering) &&
            fighter.matchState === "matched" &&
            fighter.opponentId) {
          const voided = await voidEarlyRatedMatch(
            ctx, me.id, fighter.opponentId, now);
          if (!voided)
            await resolveRatedMatch(ctx, fighter.opponentId, me.id, now);
          const fresh = await db
            .select()
            .from(schema.pvpPlayers)
            .where(eq(schema.pvpPlayers.playerId, me.id))
            .limit(1);
          if (fresh[0]) fighter = fresh[0];
        }
        // a casual duel's second entrant chooses the mirror
        // pair for both sides; the first entrant re-places
        // when the new pair arrives with their heartbeat
        if (entering && parsedMode.base === "duel" && duelOtherId)
          queue(db.update(schema.pvpPlayers)
            .set({ spawnPair: assignedPair })
            .where(eq(schema.pvpPlayers.playerId, duelOtherId)));
        const revived =
          fighter.hp <= 0 && fighter.respawnAt > 0 && now >= fighter.respawnAt;
        // cg-round68: 募集の途中で決闘場を出たら募集は終わり。
        // 若い waiting を残すと、後で別の形式へ入ったときに
        // 機械戦の保留と誤認して棄権の負けになり得た。募集
        // 時間（20秒）と取消の猶予（10秒）を過ぎた waiting は
        // 機械戦の保留なので、決闘場の外のハートビートでも残す
        const leftQueue = !entering && inArena === 0 &&
          fighter.matchState === "waiting" &&
          now - fighter.queueAt < 30000;
        // cg-round72: rated, in the arena, queue voided
        // while away — rejoin the queue (see matchState
        // below). Only this transition writes matchState
        // from a plain heartbeat; writing "waiting" every
        // beat could overwrite a pairing landing at the
        // same moment.
        const requeued = !entering && inArena === 1 &&
          parsedMode.base === "rated" &&
          fighter.matchState === "";
        fighter = {
          ...fighter,
          inArena,
          mode: arenaMode,
          team: entering ? assignedTeam : fighter.team,
          weapon: weaponId,
          weaponLv,
          maxHp,
          atk: duelAtk,
          def: duelDef,
          hp:
            entering || revived || inArena === 0
              ? maxHp
              : Math.min(fighter.hp, maxHp),
          respawnAt: revived || entering || inArena === 0 ? 0 : fighter.respawnAt,
          invulnUntil:
            entering || revived ? now + 2200 : fighter.invulnUntil,
          // rated queue: entering rated starts waiting, and
          // entering any format clears the previous match
          // state. Merely leaving the arena does not: a rated
          // CPU fallback reports inArena 0 for the whole CPU
          // fight, and its pending settlement ("cancelled",
          // or the timed-out "waiting" queue) must survive
          // those heartbeats until the result lands. Pairing
          // still requires inArena 1, so a preserved queue
          // never matches anyone from outside the arena.
          // cg-round72: a rated fighter still standing in
          // the arena whose queue was voided while they
          // were away (matchState "") rejoins the queue on
          // their next heartbeat. Without this the client
          // waited out its search clock, switched to the
          // CPU, and the result settled on nothing — the
          // pending state was gone, so the rating silently
          // never moved.
          matchState: entering
            ? parsedMode.base === "rated" ? "waiting" : ""
            : leftQueue ? ""
            : requeued ? "waiting" : fighter.matchState,
          queueAt: entering
            ? parsedMode.base === "rated" ? now : 0
            : leftQueue ? 0
            : requeued ? now : fighter.queueAt,
          matchKey: entering || inArena === 0 ? "" : fighter.matchKey,
          opponentId: entering || inArena === 0
            ? "" : fighter.opponentId,
          matchKills: entering ? 0 : fighter.matchKills,
          matchResult: entering ? "" : fighter.matchResult,
          ratingDelta: entering ? 0 : fighter.ratingDelta,
          arenaSession: me.arenaSession ?? fighter.arenaSession,
          spawnSlot: entering ? assignedSlot : fighter.spawnSlot,
          spawnPair: entering ? assignedPair : fighter.spawnPair,
          updatedAt: now,
        };
        // Write only the fields this heartbeat owns. The
        // old full-row write raced the opponent's
        // heartbeat: a winner whose heartbeat was in flight
        // while the victim's report resolved the match
        // wrote its stale rating / matchState / matchKills
        // back over the resolution, and the idempotent
        // resolve then refused to pay the win out — the
        // rating simply never rose. Rating, record and
        // match kills are only ever written by the
        // resolution / hit paths, never by a heartbeat.
        const heartbeatSet: Partial<typeof fighter> = {
          inArena: fighter.inArena,
          mode: fighter.mode,
          team: fighter.team,
          weapon: fighter.weapon,
          weaponLv: fighter.weaponLv,
          maxHp: fighter.maxHp,
          atk: fighter.atk,
          def: fighter.def,
          arenaSession: fighter.arenaSession,
          updatedAt: fighter.updatedAt,
        };
        // hp / respawn / invulnerability are owned by the
        // hit, pairing and revival paths. A plain heartbeat
        // writing its stale copy back could resurrect hp a
        // hit just took, clear a respawn timer, or stretch
        // spawn protection — so only the transitions that
        // legitimately reset them write them here.
        if (entering || revived || inArena === 0) {
          heartbeatSet.hp = fighter.hp;
          heartbeatSet.respawnAt = fighter.respawnAt;
          heartbeatSet.invulnUntil = fighter.invulnUntil;
        }
        if (entering) {
          heartbeatSet.spawnSlot = fighter.spawnSlot;
          heartbeatSet.spawnPair = fighter.spawnPair;
        }
        if (entering || leftQueue || requeued) {
          heartbeatSet.matchState = fighter.matchState;
          heartbeatSet.queueAt = fighter.queueAt;
        }
        if (entering) {
          heartbeatSet.matchKills = fighter.matchKills;
          heartbeatSet.matchResult = fighter.matchResult;
          heartbeatSet.ratingDelta = fighter.ratingDelta;
        }
        if (entering || inArena === 0) {
          heartbeatSet.matchKey = fighter.matchKey;
          heartbeatSet.opponentId = fighter.opponentId;
        }
        queue(db
          .update(schema.pvpPlayers)
          .set(heartbeatSet)
          .where(eq(schema.pvpPlayers.playerId, me.id)));
      }
      // rated queue cancel (search timed out, CPU fallback):
      // only while still waiting — once matched, the match
      // stands and leaving is a disconnect loss as before.
      // "cancelled" is the CPU match's pending settlement:
      // the rating moves when its result is reported (see
      // settleRatedCpu), not here.
      if (me.ratedCancel && inArena === 1 &&
          parsedMode.base === "rated" &&
          fighter.matchState === "waiting" &&
          // the CPU fallback is for a search that really
          // timed out (~20s), never an instant cancel
          fighter.queueAt > 0 && now - fighter.queueAt >= 18000) {
        // queueAt carries the cancel stamp, so a pending
        // CPU settlement can be told fresh from stale
        fighter = {
          ...fighter, matchState: "cancelled", queueAt: now,
          cpuShots: 0, cpuDamage: 0,
          matchKey: "", opponentId: "", updatedAt: now,
        };
        queue(db
          .update(schema.pvpPlayers)
          .set({
            matchState: "cancelled", queueAt: now, cpuShots: 0,
            cpuDamage: 0,
            matchKey: "", opponentId: "", updatedAt: now,
          })
          .where(eq(schema.pvpPlayers.playerId, me.id)));
      }
      // shots fired since the last heartbeat: accepted only
      // from a living fighter in the arena, at the weapon's
      // own pace (20% tolerance for clock jitter). Accepted
      // shots land in one multi-row insert, queued with the
      // heartbeat writes above.
      // the rated CPU fight reports inArena 0 (it is not
      // the online arena), so its shots arrive on the
      // evidence path: while the pending settlement is
      // "cancelled" they are still pace- and rule-checked
      // against the rated format the queue was entered
      // with, counted in cpuShots, and stored with their
      // client seq so cpuHits can name them
      const cpuEvidence = fighter.matchState === "cancelled";
      const shotMode = cpuEvidence && !inArena
        ? parseArenaMode(fighter.mode) : parsedMode;
      if (((inArena && fighter.hp > 0) || cpuEvidence) &&
          args.shots?.length &&
          !(shotMode.base === "rated" &&
            fighter.matchState !== "matched" &&
            // rated CPU fallback: shots are accepted and
            // counted server-side as participation evidence
            // for the rating settlement (see settleRatedCpu)
            fighter.matchState !== "cancelled")) {
        const accepted: {
          shooterId: string; weapon: string; weaponLv: number;
          x: number; y: number; angle: number; at: number;
          clientSeq: number;
        }[] = [];
        for (const s of args.shots) {
          // the weapon actually fired (two can be held)
          const shotWeapon =
            s.weapon && PVP_WEAPONS[s.weapon] ? s.weapon : weaponId;
          // 銃だけ / 剣だけ: a rule-breaking weapon never fires
          if (!weaponFitsRule(shotWeapon, shotMode.rule)) continue;
          const def = pvpWeapon(shotWeapon);
          const shotAt = now - Math.min(3000, s.ageMs);
          if (shotAt - fighter.lastShotAt < def.cd * 800) continue;
          fighter.lastShotAt = shotAt;
          // attacking ends spawn protection: the shield is
          // for getting clear of the spawn, not firing from it
          if (fighter.invulnUntil > now) fighter.invulnUntil = now;
          accepted.push({
            shooterId: me.id, weapon: shotWeapon,
            weaponLv: shotMode.equal ? 0 : clampInt(s.weaponLv ?? weaponLv, 0, 80),
            x: s.x, y: s.y, angle: s.angle, at: shotAt,
            clientSeq: s.seq ?? 0,
          });
        }
        if (accepted.length) {
          queue(db.insert(schema.pvpShots).values(accepted));
          if (fighter.matchState === "cancelled")
            fighter.cpuShots += accepted.length;
          queue(db
            .update(schema.pvpPlayers)
            .set({
              lastShotAt: fighter.lastShotAt,
              invulnUntil: fighter.invulnUntil,
              cpuShots: fighter.cpuShots,
            })
            .where(eq(schema.pvpPlayers.playerId, me.id)));
        }
      }
      // rated CPU hits: validate each report against the
      // accepted shot it names. The shot must be this
      // fighter's, fired after the queue cancelled, and
      // not already counted; the damage is capped by the
      // server weapon table (all pellets, character atk
      // correction as clamped on the fighter row) and by
      // the 45%-of-maxHp single-hit rule the CPU fight
      // itself uses. What survives accumulates in
      // cpuDamage — the outcome evidence settleRatedCpu
      // requires for a win or draw.
      if (cpuEvidence && args.cpuHits?.length) {
        await flushWrites();
        let gained = 0;
        for (const h of args.cpuHits) {
          const rows = await db
            .select()
            .from(schema.pvpShots)
            .where(and(
              eq(schema.pvpShots.shooterId, me.id),
              eq(schema.pvpShots.clientSeq, h.seq),
              eq(schema.pvpShots.cpuHit, 0),
              gt(schema.pvpShots.at, fighter.queueAt - 1),
            ))
            .limit(1);
          const shot = rows[0];
          if (!shot) continue;
          const def = pvpWeapon(shot.weapon);
          const cap = Math.min(
            Math.round(fighter.maxHp * 0.45),
            Math.round(def.pellets *
              pvpDamage(shot.weapon, shot.weaponLv) *
              (1 + fighter.atk / 100)),
          );
          gained += Math.max(0, Math.min(h.dmg, cap));
          queue(db.update(schema.pvpShots).set({ cpuHit: 1 })
            .where(eq(schema.pvpShots.id, shot.id)));
        }
        if (gained > 0) {
          fighter.cpuDamage += gained;
          queue(db.update(schema.pvpPlayers)
            .set({ cpuDamage: fighter.cpuDamage })
            .where(eq(schema.pvpPlayers.playerId, me.id)));
        }
      }
      // ----- batch B: everything the answer needs that does
      // not depend on this heartbeat's writes, flown while
      // those writes land. The arena roster joins names in
      // the same query (the old code fetched every player's
      // name, unbounded, every beat); presence reads only
      // the columns the answer prints.
      const shotSince = args.shotSince ?? 0;
      const eventSince = args.eventSince ?? 0;
      const hitIds = (args.hits ?? []).map((h) => h.shotId);
      const wantHits = inArena === 1 && fighter.hp > 0 &&
        now >= fighter.invulnUntil && hitIds.length > 0;
      const chatQuery = () => start(db
        .select()
        .from(schema.onlineChat)
        .where(
          and(
            gt(schema.onlineChat.id, args.chatSince),
            gt(schema.onlineChat.at, now - 15 * 60 * 1000),
          ),
        )
        .orderBy(asc(schema.onlineChat.id))
        .limit(60));
      if (now - lastChatSweepAt > 60_000) {
        lastChatSweepAt = now;
        // chat lives 15 minutes; reads filter by age anyway,
        // so the sweep is housekeeping, not correctness
        queue(db
          .delete(schema.onlineChat)
          .where(lt(schema.onlineChat.at, now - 15 * 60 * 1000)));
      }
      const arenaPromise = start(db
        .select({
          fighter: schema.pvpPlayers,
          name: schema.onlinePlayers.name,
        })
        .from(schema.pvpPlayers)
        .leftJoin(
          schema.onlinePlayers,
          eq(schema.onlinePlayers.id, schema.pvpPlayers.playerId),
        )
        .where(
          and(
            eq(schema.pvpPlayers.inArena, 1),
            gt(schema.pvpPlayers.updatedAt, now - ONLINE_WINDOW_MS),
          ),
        )
        .limit(48));
      const othersPromise = start(db
        .select({
          id: schema.onlinePlayers.id,
          name: schema.onlinePlayers.name,
          skin: schema.onlinePlayers.skin,
          pet: schema.onlinePlayers.pet,
          hat: schema.onlinePlayers.hat,
          outfit: schema.onlinePlayers.outfit,
          x: schema.onlinePlayers.x,
          y: schema.onlinePlayers.y,
          facing: schema.onlinePlayers.facing,
          pose: schema.onlinePlayers.pose,
          place: schema.onlinePlayers.place,
          emote: schema.onlinePlayers.emote,
          emoteAt: schema.onlinePlayers.emoteAt,
          emblems: schema.onlinePlayers.emblems,
          crown: schema.onlinePlayers.crown,
          lastSeen: schema.onlinePlayers.lastSeen,
        })
        .from(schema.onlinePlayers)
        .where(
          and(
            ne(schema.onlinePlayers.id, me.id),
            gt(schema.onlinePlayers.lastSeen, now - ONLINE_WINDOW_MS),
          ),
        )
        .orderBy(desc(schema.onlinePlayers.lastSeen))
        .limit(48));
      const shotsPromise = inArena
        ? start(db
            .select()
            .from(schema.pvpShots)
            .where(
              shotSince === 0
                ? gt(schema.pvpShots.at, now - 3000)
                : gt(schema.pvpShots.id, shotSince),
            )
            .orderBy(asc(schema.pvpShots.id))
            .limit(80))
        : Promise.resolve([] as (typeof schema.pvpShots.$inferSelect)[]);
      // a returning fox's chat read waits until we know
      // whether the room emptied while it was away (then
      // the old conversation is cleared unread, below)
      const chatPromise = wasAway ? null : chatQuery();
      const hitShotsPromise = wantHits
        ? start(db
            .select()
            .from(schema.pvpShots)
            .where(inArray(schema.pvpShots.id, hitIds))
            .limit(24))
        : Promise.resolve([] as (typeof schema.pvpShots.$inferSelect)[]);
      const dupePromise = wantHits
        ? start(db
            .select({
              shotId: schema.pvpHits.shotId,
              pellet: schema.pvpHits.pellet,
            })
            .from(schema.pvpHits)
            .where(
              and(
                eq(schema.pvpHits.victimId, me.id),
                inArray(schema.pvpHits.shotId, hitIds),
              ),
            )
            .limit(48))
        : Promise.resolve([] as { shotId: number; pellet: number }[]);
      // レートマッチ: pair waiting fighters of the same rule
      // by closest rating; the acceptable gap widens the
      // longer either side has waited (100 + 25/s, cap 600).
      // Pairing writes matchState, so this heartbeat's own
      // writes must land first or its stale "waiting" could
      // overwrite the pairing — rated queue beats pay that
      // one extra round trip, fight beats never wait here.
      if (inArena === 1 && parsedMode.base === "rated" &&
          fighter.matchState === "waiting") {
        await flushWrites();
        const waiting = await db
          .select()
          .from(schema.pvpPlayers)
          .where(and(
            eq(schema.pvpPlayers.inArena, 1),
            eq(schema.pvpPlayers.mode, arenaMode),
            eq(schema.pvpPlayers.matchState, "waiting"),
            gt(schema.pvpPlayers.updatedAt, now - 12000),
          ))
          .limit(24);
        let best: (typeof waiting)[number] | undefined;
        let bestDiff = Infinity;
        for (const other of waiting) {
          if (other.playerId === me.id) continue;
          const waited = Math.max(
            now - fighter.queueAt, now - other.queueAt) / 1000;
          const tolerance = Math.min(600, 100 + waited * 25);
          const diff = Math.abs(other.rating - fighter.rating);
          if (diff <= tolerance && diff < bestDiff) {
            best = other;
            bestDiff = diff;
          }
        }
        if (best) {
          const matchKey = `${now}-${me.id}`;
          // symmetric start: one mirror pair, slot 0 left
          // and slot 1 right, facing each other
          const spawnPair = Math.floor(Math.random() * 7);
          const pairSet = {
            matchKey, matchState: "matched", matchKills: 0,
            matchResult: "", ratingDelta: 0,
            // queueAt doubles as the pairing stamp while
            // matched, so an early dissolve can be told
            // from a real disconnect (voidEarlyRatedMatch)
            queueAt: now,
            invulnUntil: now + 3500, updatedAt: now, spawnPair,
          };
          await Promise.all([
            start(db.update(schema.pvpPlayers)
              .set({ ...pairSet, opponentId: best.playerId,
                spawnSlot: 0, hp: fighter.maxHp, respawnAt: 0 })
              .where(eq(schema.pvpPlayers.playerId, me.id))),
            start(db.update(schema.pvpPlayers)
              .set({ ...pairSet, opponentId: me.id,
                spawnSlot: 1, hp: best.maxHp, respawnAt: 0 })
              .where(eq(schema.pvpPlayers.playerId, best.playerId))),
          ]);
          fighter = {
            ...fighter, ...pairSet, opponentId: best.playerId,
            spawnSlot: 0, hp: fighter.maxHp, respawnAt: 0,
          };
        }
      }
      // a matched opponent who stopped heartbeating (or left)
      // loses by disconnect; resolveRatedMatch is idempotent
      if (inArena === 1 && parsedMode.base === "rated" &&
          fighter.matchState === "matched" && fighter.opponentId) {
        await flushWrites();
        const oppRows = await db
          .select({
            inArena: schema.pvpPlayers.inArena,
            updatedAt: schema.pvpPlayers.updatedAt,
          })
          .from(schema.pvpPlayers)
          .where(eq(schema.pvpPlayers.playerId, fighter.opponentId))
          .limit(1);
        const opp = oppRows[0];
        // a laggy device heartbeats every 110ms but a free
        // server round trip can stall seconds: only a long
        // silence (or an explicit leave) is a disconnect,
        // and a pairing dissolving in its first seconds
        // with no KO is void, not a win/loss for anyone
        if (!opp || opp.inArena !== 1 ||
            opp.updatedAt < now - 12000) {
          const voided = await voidEarlyRatedMatch(
            ctx, fighter.opponentId, me.id, now);
          if (!voided)
            await resolveRatedMatch(ctx, me.id, fighter.opponentId, now);
          const fresh = await db
            .select()
            .from(schema.pvpPlayers)
            .where(eq(schema.pvpPlayers.playerId, me.id))
            .limit(1);
          if (fresh[0]) fighter = fresh[0];
        }
      }
      const [arenaRows, others, shotRows, hitShotRows, dupeRows] =
        await Promise.all([
          arenaPromise, othersPromise, shotsPromise,
          hitShotsPromise, dupePromise,
        ]);
      await flushWrites();
      // hits this fox took: the victim's client reports what
      // it saw land. Each pellet can hurt each victim once,
      // the shot must be fresh enough to still be flying, and
      // spawn protection is absolute. The shot rows and the
      // already-counted pellets arrived with batch B; the
      // shooters' rows and names fly together next, then
      // the whole volley is written in a few batched writes
      // instead of ~6 sequential queries per pellet.
      if (wantHits) {
        const shotOf = new Map(hitShotRows.map((s) => [s.id, s]));
        const dupeOf = new Set(
          dupeRows.map((d) => `${d.shotId}:${d.pellet}`));
        const shooterIds = [...new Set(
          hitShotRows.map((s) => s.shooterId).filter((id) => id !== me.id),
        )];
        const [shooterRows, shooterNameRows] = shooterIds.length
          ? await Promise.all([
              start(db
                .select()
                .from(schema.pvpPlayers)
                .where(inArray(schema.pvpPlayers.playerId, shooterIds))
                .limit(24)),
              start(db
                .select({
                  id: schema.onlinePlayers.id,
                  name: schema.onlinePlayers.name,
                })
                .from(schema.onlinePlayers)
                .where(inArray(schema.onlinePlayers.id, shooterIds))
                .limit(24)),
            ])
          : [[], []];
        const shooterOf = new Map(
          shooterRows.map((r) => [r.playerId, { ...r }]));
        const shooterNameOf = new Map(
          shooterNameRows.map((r) => [r.id, r.name]));
        const hitInserts: {
          shotId: number; pellet: number; victimId: string;
        }[] = [];
        const eventInserts: {
          kind: string; actorId: string; targetId: string;
          actorName: string; targetName: string; dmg: number;
          weapon: string; at: number;
        }[] = [];
        let duelFinished = false;
        for (const h of args.hits ?? []) {
          if (fighter.hp <= 0) break;
          const shot = shotOf.get(h.shotId);
          if (!shot || shot.shooterId === me.id) continue;
          const shooterFighter = shooterOf.get(shot.shooterId);
          // a shot from another format or weapon rule never
          // lands here (gun-only and sword-only are separate
          // pools, and rated pairs only hurt each other)
          if (!shooterFighter ||
              shooterFighter.mode !== fighter.mode ||
              !weaponFitsRule(shot.weapon, parsedMode.rule)) continue;
          if (parsedMode.base === "rated" &&
              fighter.opponentId !== shot.shooterId) continue;
          // no friendly fire in team formats
          if (
            fighter.mode.startsWith("team") &&
            shooterFighter.mode === fighter.mode &&
            shooterFighter.team === fighter.team
          ) continue;
          const def = pvpWeapon(shot.weapon);
          if (h.pellet >= def.pellets) continue;
          const flightMs = (def.range / def.speed) * 1000;
          if (now - shot.at > flightMs + 2000) continue;
          if (dupeOf.has(`${h.shotId}:${h.pellet}`)) continue;
          dupeOf.add(`${h.shotId}:${h.pellet}`);
          hitInserts.push({
            shotId: h.shotId, pellet: h.pellet, victimId: me.id,
          });
          // balance cap: one volley never takes more than 45%
          // of the victim's max HP (split across its pellets),
          // so a huge strengthening gap still needs three
          // clean volleys — never a one-shot
          // skin duel performance: shooter's attack +% and
          // victim's damage-taken -% bend the weapon damage
          const bent = Math.max(1, Math.round(
            pvpDamage(shot.weapon, shot.weaponLv) *
              (1 + shooterFighter.atk / 100) *
              (1 - fighter.def / 100),
          ));
          const dmg = Math.min(
            bent,
            Math.max(1, Math.ceil((fighter.maxHp * 0.45) / def.pellets)),
          );
          fighter.hp = Math.max(0, fighter.hp - dmg);
          const shooterName =
            shooterNameOf.get(shot.shooterId) ?? "名無しの狐";
          eventInserts.push({
            kind: "hit", actorId: shot.shooterId, targetId: me.id,
            actorName: shooterName, targetName: name,
            dmg, weapon: shot.weapon, at: now,
          });
          if (fighter.hp <= 0) {
            fighter.deaths += 1;
            fighter.streak = 0;
            fighter.respawnAt = now + 2200;
            // the respawn mirror pair, chosen now so both
            // clients know it: victim one side, killer the
            // other, re-placed at the same moment
            fighter.respawnPair = Math.floor(Math.random() * 7);
            const shooter = shooterFighter;
            const streak = shooter.streak + 1;
            const ratedKo = parsedMode.base === "rated" &&
              shooter.matchState === "matched" &&
              shooter.opponentId === me.id;
            const duelKo = parsedMode.base === "duel" &&
              shooter.inArena === 1 &&
              shooter.matchState !== "finished" &&
              fighter.matchState !== "finished";
            const matchKills = ratedKo || duelKo
              ? shooter.matchKills + 1
              : shooter.matchKills;
            shooter.kills += 1;
            shooter.streak = streak;
            shooter.score += 100 + 25 * Math.min(8, streak - 1);
            shooter.matchKills = matchKills;
            queue(db
              .update(schema.pvpPlayers)
              .set({
                kills: shooter.kills,
                streak: shooter.streak,
                score: shooter.score,
                matchKills: shooter.matchKills,
                updatedAt: now,
              })
              .where(eq(schema.pvpPlayers.playerId, shot.shooterId)));
            // first to 3 KO takes a casual duel too: the
            // win/loss lands in the ranking record once
            if (duelKo && matchKills >= 3) {
              duelFinished = true;
              shooter.matchWins += 1;
              queue(db.update(schema.pvpPlayers).set({
                matchWins: shooter.matchWins,
                matchState: "finished", matchResult: "win",
                updatedAt: now,
              }).where(eq(schema.pvpPlayers.playerId, shot.shooterId)));
              fighter = {
                ...fighter,
                matchLosses: fighter.matchLosses + 1,
                matchState: "finished", matchResult: "loss",
              };
            }
            // first to 3 KO takes the rated match; the
            // resolution touches only rating/match fields,
            // and the final re-read below picks its result
            // up together with this volley's hp writes
            if (ratedKo && matchKills >= 3) {
              await resolveRatedMatch(ctx, shot.shooterId, me.id, now);
            }
            eventInserts.push({
              kind: "ko", actorId: shot.shooterId, targetId: me.id,
              actorName: shooterName, targetName: name,
              dmg, weapon: shot.weapon, at: now,
            });
          }
        }
        if (hitInserts.length) {
          queue(db.insert(schema.pvpHits).values(hitInserts));
          queue(db.insert(schema.pvpEvents).values(eventInserts));
          queue(db
            .update(schema.pvpPlayers)
            .set({
              hp: fighter.hp, deaths: fighter.deaths,
              streak: fighter.streak, respawnAt: fighter.respawnAt,
              respawnPair: fighter.respawnPair,
              ...(duelFinished
                ? {
                    matchLosses: fighter.matchLosses,
                    matchState: "finished", matchResult: "loss",
                  }
                : {}),
              updatedAt: now,
            })
            .where(eq(schema.pvpPlayers.playerId, me.id)));
          await flushWrites();
        }
      }
      // ----- final batch: the settled word. My row is
      // re-read (the opponent's heartbeat may have resolved
      // the match and moved my rating while this one was in
      // flight), the opponent's row and the event feed fly
      // with it, and a deferred chat read / room reset /
      // rolling sweep ride along.
      const lastShot = shotRows[shotRows.length - 1];
      if (now - lastPvpSweepAt > 60_000 && lastShot) {
        lastPvpSweepAt = now;
        queue(db
          .delete(schema.pvpShots)
          .where(lt(schema.pvpShots.at, now - 60000)));
        queue(db
          .delete(schema.pvpEvents)
          .where(lt(schema.pvpEvents.at, now - 180000)));
        queue(db
          .delete(schema.pvpHits)
          .where(lt(schema.pvpHits.shotId, lastShot.id - 4000)));
      }
      // chat lives 15 minutes, and a room everyone left
      // starts empty: if this fox was away and nobody else
      // is here, the old conversation is cleared before it
      // can be read again
      const chatReset = wasAway && others.length === 0;
      if (chatReset) queue(db.delete(schema.onlineChat));
      const [freshRows, opponentRows, eventRows, chatRows] =
        await Promise.all([
          start(db
            .select()
            .from(schema.pvpPlayers)
            .where(eq(schema.pvpPlayers.playerId, me.id))
            .limit(1)),
          fighter.opponentId
            ? start(db
                .select({
                  fighter: schema.pvpPlayers,
                  name: schema.onlinePlayers.name,
                })
                .from(schema.pvpPlayers)
                .leftJoin(
                  schema.onlinePlayers,
                  eq(schema.onlinePlayers.id, schema.pvpPlayers.playerId),
                )
                .where(eq(schema.pvpPlayers.playerId, fighter.opponentId))
                .limit(1))
            : Promise.resolve([] as {
                fighter: typeof fighter; name: string | null;
              }[]),
          start(db
            .select()
            .from(schema.pvpEvents)
            .where(
              and(
                eventSince === 0
                  ? gt(schema.pvpEvents.at, now - 15000)
                  : gt(schema.pvpEvents.id, eventSince),
                or(
                  eq(schema.pvpEvents.kind, "ko"),
                  eq(schema.pvpEvents.actorId, me.id),
                  eq(schema.pvpEvents.targetId, me.id),
                ),
              ),
            )
            .orderBy(asc(schema.pvpEvents.id))
            .limit(60)),
          chatPromise ??
            (chatReset
              ? Promise.resolve([] as (typeof schema.onlineChat.$inferSelect)[])
              : chatQuery()),
        ]);
      await flushWrites();
      if (freshRows[0]) fighter = freshRows[0];
      const opponentRow = opponentRows[0]?.fighter;
      const nameOf = new Map<string, string>();
      for (const r of arenaRows)
        if (r.name) nameOf.set(r.fighter.playerId, r.name);
      if (opponentRow && opponentRows[0]?.name)
        nameOf.set(opponentRow.playerId, opponentRows[0].name);
      const pvp = {
        duelFull,
        team: fighter.team,
        mode: fighter.mode,
        hp: fighter.hp,
        maxHp: fighter.maxHp,
        kills: fighter.kills,
        deaths: fighter.deaths,
        score: fighter.score,
        streak: fighter.streak,
        respawnAt: fighter.respawnAt,
        invulnUntil: fighter.invulnUntil,
        players: arenaRows
          .filter((r) => r.fighter.playerId !== me.id)
          .map((r) => ({
            id: r.fighter.playerId,
            name: r.name ?? "名無しの狐",
            hp: r.fighter.hp,
            maxHp: r.fighter.maxHp,
            weapon: r.fighter.weapon,
            weaponLv: r.fighter.weaponLv,
            kills: r.fighter.kills,
            deaths: r.fighter.deaths,
            score: r.fighter.score,
            dead: r.fighter.hp <= 0,
            team: r.fighter.team,
            mode: r.fighter.mode,
            spawnSlot: r.fighter.spawnSlot,
            ageMs: Math.max(0, now - r.fighter.updatedAt),
          })),
        shots: shotRows.map((s) => ({
          id: s.id, shooterId: s.shooterId, weapon: s.weapon,
          weaponLv: s.weaponLv, x: s.x, y: s.y, angle: s.angle, at: s.at,
        })),
        events: eventRows.map((e) => ({
          id: e.id, kind: e.kind, actorId: e.actorId, targetId: e.targetId,
          actorName: e.actorName, targetName: e.targetName,
          dmg: e.dmg, weapon: e.weapon, at: e.at,
        })),
        rating: fighter.rating,
        ratedWins: fighter.ratedWins,
        ratedLosses: fighter.ratedLosses,
        matchState: fighter.matchState,
        opponentName: fighter.opponentId
          ? (nameOf.get(fighter.opponentId) ?? "名無しの狐")
          : "",
        opponentRating: opponentRow?.rating ?? 0,
        opponentId: fighter.opponentId,
        ratingDelta: fighter.ratingDelta,
        matchResult: fighter.matchResult,
        ratedCpuAck,
        matchKills: fighter.matchKills,
        opponentMatchKills: opponentRow?.matchKills ?? 0,
        spawnSlot: fighter.spawnSlot,
        spawnPair: fighter.spawnPair,
        respawnPair: fighter.respawnPair,
        resolvedAt: fighter.resolvedAt,
        respawns: arenaRows
          .filter((r) => r.fighter.hp <= 0 && r.fighter.respawnAt > now &&
            r.fighter.mode === fighter.mode)
          .map((r) => ({
            id: r.fighter.playerId, at: r.fighter.respawnAt,
            pair: r.fighter.respawnPair, slot: r.fighter.spawnSlot,
            team: r.fighter.team,
          })),
        shotLatest: lastShot ? lastShot.id : shotSince,
        eventLatest: eventRows.length
          ? (eventRows[eventRows.length - 1]?.id ?? eventSince)
          : eventSince,
      };
      // first poll (chatSince 0) gets only the recent tail, so a
      // newcomer sees the conversation, not its whole history
      const chat =
        args.chatSince === 0 ? chatRows.slice(-24) : chatRows;
      return {
        ok: true,
        serverNow: now,
        serverMs: Date.now() - now,
        onlineCount: others.length + 1,
        players: others.map((p) => ({
          id: p.id,
          name: p.name,
          skin: p.skin,
          pet: p.pet,
          hat: p.hat,
          outfit: p.outfit,
          x: p.x,
          y: p.y,
          facing: p.facing,
          pose: p.pose,
          place: p.place,
          emote: now - p.emoteAt < 4000 ? p.emote : "",
          emoteAt: p.emoteAt,
          emblems: p.emblems,
          crown: p.crown === 1,
          seenAt: p.lastSeen,
        })),
        chat: chat.map((c) => ({
          id: c.id,
          playerId: c.playerId,
          name: c.name,
          text: c.text,
          at: c.at,
        })),
        chatLatest: chatRows.length
          ? (chatRows[chatRows.length - 1]?.id ?? args.chatSince)
          : args.chatSince,
        chatReset,
        pvp,
      };
    },
  }),

  onlineLeave: defineAction({
    description:
      "Marks this player as having left the tower, so other players stop seeing their fox immediately instead of waiting for the heartbeat to expire.",
    request: z.object({ id: playerIdSchema, secret: secretSchema }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.id))
        .limit(1);
      const row = rows[0];
      const leaveHash = await sha256Hex(args.secret);
      const leaveCred = row && row.secretHash !== leaveHash
        ? await db
            .select({ playerId: schema.accountCredentials.playerId })
            .from(schema.accountCredentials)
            .where(eq(schema.accountCredentials.secretHash, leaveHash))
            .limit(1)
        : [];
      if (row && (!row.secretHash || row.secretHash === leaveHash ||
          leaveCred[0]?.playerId === args.id)) {
        await db
          .update(schema.onlinePlayers)
          .set({ lastSeen: 0 })
          .where(eq(schema.onlinePlayers.id, args.id));
        const fRows = await db
          .select()
          .from(schema.pvpPlayers)
          .where(eq(schema.pvpPlayers.playerId, args.id))
          .limit(1);
        const leaving = fRows[0];
        if (leaving?.matchState === "matched" && leaving.opponentId) {
          // cg-round72: the same early-dissolve rule as the
          // heartbeat paths — a pairing that never really
          // started (no KO, leaver never arrived or left in
          // the first seconds) voids instead of recording a
          // disconnect loss through this door only
          const voided = await voidEarlyRatedMatch(
            ctx, args.id, leaving.opponentId, Date.now());
          if (!voided)
            await resolveRatedMatch(
              ctx, leaving.opponentId, args.id, Date.now());
        }
        // a rated CPU fallback in progress ("cancelled")
        // keeps its pending settlement across a leave: this
        // fires on a mere tab hide too, and the CPU match
        // continues locally — its result settles on the next
        // heartbeats, or as an abandonment loss when another
        // format is entered without one. cg-round68: 取消が
        // 届かないまま機械戦へ移った保留（募集時間を大きく
        // 超えた "waiting"）も同じで、タブ非表示で消すと結果
        // が精算されずレートが動かなかった。若い waiting は
        // 募集の取りやめとして消す
        const leaveNow = Date.now();
        const cpuPending = leaving?.matchState === "cancelled" ||
          (leaving?.matchState === "waiting" &&
            leaveNow - leaving.queueAt >= 30000);
        await db
          .update(schema.pvpPlayers)
          .set({
            inArena: 0,
            matchState: cpuPending ? (leaving?.matchState ?? "") : "",
            queueAt: cpuPending ? (leaving?.queueAt ?? 0) : 0,
            opponentId: "", matchKey: "", updatedAt: leaveNow,
          })
          .where(eq(schema.pvpPlayers.playerId, args.id));
      }
      return { ok: true };
    },
  }),

  // 直接の機械レート戦: レートに見合った強さの機械と戦い、
  // この試合だけレートが動く。開始時に保留状態を作り、
  // 結果は既存の機械戦精算（settleRatedCpu）で確定する。
  // 通常の機械戦はこの保留を作らないのでレートは動かない。
  startRatedCpuMatch: defineAction({
    description:
      "Starts a direct rated CPU duel: marks a pending rated CPU match whose result settles the rating like a rated win or loss.",
    request: z.object({ id: playerIdSchema, secret: secretSchema }),
    response: z.object({
      ok: z.boolean(), rating: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const rows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.id))
        .limit(1);
      const row = rows[0];
      const hash = await sha256Hex(args.secret);
      const cred = row && row.secretHash !== hash
        ? await db
            .select({ playerId: schema.accountCredentials.playerId })
            .from(schema.accountCredentials)
            .where(eq(schema.accountCredentials.secretHash, hash))
            .limit(1)
        : [];
      if (!row || (row.secretHash && row.secretHash !== hash &&
          cred[0]?.playerId !== args.id))
        return { ok: false, rating: 1500 };
      let fighter = (await db
        .select()
        .from(schema.pvpPlayers)
        .where(eq(schema.pvpPlayers.playerId, args.id))
        .limit(1))[0];
      if (!fighter) {
        await db.insert(schema.pvpPlayers)
          .values({ playerId: args.id, updatedAt: now });
        fighter = (await db
          .select()
          .from(schema.pvpPlayers)
          .where(eq(schema.pvpPlayers.playerId, args.id))
          .limit(1))[0];
      }
      if (!fighter) return { ok: false, rating: 1500 };
      // 人とのレート戦の最中は始めない。募集が若い間も同じ
      if (fighter.matchState === "matched" ||
          (fighter.matchState === "waiting" &&
            now - fighter.queueAt < 58000))
        return { ok: false, rating: fighter.rating };
      // cg-round68: 前の機械レート戦の保留が残ったまま新しい
      // 保留で上書きすると、再読込で途中放棄した試合の負けが
      // 消えて棄権逃れになった。新しい保留を作る前に、鮮度の
      // ある保留（直接開始の cancelled、募集時間切れで機械戦へ
      // 移ったはずの waiting）は棄権の負けとして一度だけ精算
      // する。結果報告済みなら finished になっているので二重に
      // はならない。古い保留は従来どおり精算せずに捨てる
      const abandonedPending =
        (fighter.matchState === "cancelled" &&
          fighter.queueAt > 0 && now - fighter.queueAt < 600_000) ||
        (fighter.matchState === "waiting" &&
          now - fighter.queueAt >= 18000 &&
          now - fighter.queueAt < 600_000);
      if (abandonedPending &&
          await settleRatedCpu(ctx, args.id, false, now)) {
        const fresh = (await db
          .select()
          .from(schema.pvpPlayers)
          .where(eq(schema.pvpPlayers.playerId, args.id))
          .limit(1))[0];
        if (fresh) fighter = fresh;
      }
      await db.update(schema.pvpPlayers).set({
        matchState: "cancelled", queueAt: now, matchKey: "",
        opponentId: "", matchResult: "", ratingDelta: 0,
        mode: "duel", updatedAt: now,
      }).where(eq(schema.pvpPlayers.playerId, args.id));
      return { ok: true, rating: fighter.rating };
    },
  }),

  submitRecord: defineAction({
    description:
      "Submits a course clear time with its ghost recording to the online ranking; only a faster time replaces the stored record, and implausible times or recordings are refused.",
    request: z.object({
      playerId: playerIdSchema,
      secret: secretSchema,
      name: z.string().max(12),
      skin: z.string().max(40),
      courseId: z.number().int().min(1).max(7),
      time: z.number().min(0.2).max(3600),
      rec: z
        .array(z.tuple([z.number(), z.number(), z.number()]))
        .max(2500),
    }),
    response: z.object({
      accepted: z.boolean(),
      isBest: z.boolean(),
      rank: z.number(), // 1-based among all players, 0 when refused
      total: z.number(),
      bestTime: z.number(),
      reason: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const refuse = (reason: string) => ({
        accepted: false,
        isBest: false,
        rank: 0,
        total: 0,
        bestTime: 0,
        reason,
      });
      const playerRows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.playerId))
        .limit(1);
      const verdict = await secretVerdict(ctx, playerRows[0], args.playerId, args.secret);
      if (verdict === "bad") return refuse("入力した名前では登録できない");
      if (verdict === "new") {
        const t0 = Date.now();
        await db.insert(schema.onlinePlayers).values({
          id: args.playerId,
          name: cleanName(args.name),
          skin: cleanText(args.skin, 40) || "akagitsune",
          secretHash: await sha256Hex(args.secret),
          createdAt: t0,
          lastSeen: 0,
        });
      } else if (verdict === "claim") {
        await db
          .update(schema.onlinePlayers)
          .set({ secretHash: await sha256Hex(args.secret) })
          .where(eq(schema.onlinePlayers.id, args.playerId));
      }
      // A fox holding every technique laps the first course
      // in 0.8s — a tenth of par — so there is no par-based
      // floor under a record any more (the old par*0.32 rule
      // refused every genuinely fast run). What still has to
      // hold: the ghost recording (one sample every 0.08s)
      // must cover the run it claims to be.
      if (args.time < 0.2) return refuse("速すぎる記録は登録できない");
      if (args.rec.length < Math.floor((args.time / 0.08) * 0.55))
        return refuse("走りの記録が足りない");
      for (const pt of args.rec) {
        if (pt[0] < -200 || pt[0] > 6500 || pt[1] < -14500 || pt[1] > 1200)
          return refuse("走りの記録が塔の外にある");
      }
      const now = Date.now();
      const name = cleanName(args.name);
      const prevRows = await db
        .select()
        .from(schema.onlineRecords)
        .where(
          and(
            eq(schema.onlineRecords.playerId, args.playerId),
            eq(schema.onlineRecords.courseId, args.courseId),
          ),
        )
        .limit(1);
      const prev = prevRows[0];
      const isBest = !prev || args.time < prev.time;
      if (isBest) {
        const recJson = JSON.stringify(
          args.rec.map((pt) => [
            Math.round(pt[0]),
            Math.round(pt[1]),
            pt[2] < 0 ? -1 : 1,
          ]),
        );
        await db
          .insert(schema.onlineRecords)
          .values({
            playerId: args.playerId,
            courseId: args.courseId,
            name,
            skin: cleanText(args.skin, 40) || "akagitsune",
            time: args.time,
            rec: recJson,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              schema.onlineRecords.playerId,
              schema.onlineRecords.courseId,
            ],
            set: {
              name,
              skin: cleanText(args.skin, 40) || "akagitsune",
              time: args.time,
              rec: recJson,
              updatedAt: now,
            },
          });
      }
      const bestTime = isBest ? args.time : (prev?.time ?? args.time);
      const faster = await db
        .select({ playerId: schema.onlineRecords.playerId })
        .from(schema.onlineRecords)
        .where(
          and(
            eq(schema.onlineRecords.courseId, args.courseId),
            lt(schema.onlineRecords.time, bestTime),
          ),
        );
      const all = await db
        .select({ playerId: schema.onlineRecords.playerId })
        .from(schema.onlineRecords)
        .where(eq(schema.onlineRecords.courseId, args.courseId));
      return {
        accepted: true,
        isBest,
        rank: faster.length + 1,
        total: all.length,
        bestTime,
        reason: "",
      };
    },
  }),

  // courses were rebuilt on 2026-12-16; times set on the
  // old stages no longer rank (and rival ghosts from them
  // are not offered) — only new-stage times count
  getRankings: defineAction({
    description:
      "Returns the online rankings: fastest times per course and the overall tower standing, with this player's own entries marked.",
    request: z.object({ playerId: playerIdSchema }),
    response: z.object({
      courses: z.array(
        z.object({
          courseId: z.number(),
          entries: z.array(
            z.object({
              rank: z.number(),
              playerId: z.string(),
              name: z.string(),
              skin: z.string(),
              time: z.number(),
              isMe: z.boolean(),
              online: z.boolean(),
            }),
          ),
          myRank: z.number(),
          myTime: z.number(),
          total: z.number(),
        }),
      ),
      overall: z.array(
        z.object({
          rank: z.number(),
          playerId: z.string(),
          name: z.string(),
          skin: z.string(),
          score: z.number(),
          emblems: z.number(),
          seals: z.number(),
          rebirths: z.number(),
          altarLv: z.number(),
          crown: z.boolean(),
          isMe: z.boolean(),
          online: z.boolean(),
          pvpWins: z.number(),
          pvpLosses: z.number(),
          pvpWinRate: z.number(),
          rating: z.number(),
          ecoLabel: z.string(),
          ecoLog: z.number(),
        }),
      ),
      myOverallRank: z.number(),
      totalPlayers: z.number(),
      onlineCount: z.number(),
      // PvP arena standing: score from KOs (streaks pay more),
      // all-time, with each fighter's current weapon
      pvp: z.array(
        z.object({
          rank: z.number(),
          playerId: z.string(),
          name: z.string(),
          skin: z.string(),
          weapon: z.string(),
          weaponLv: z.number(),
          kills: z.number(),
          deaths: z.number(),
          score: z.number(),
          isMe: z.boolean(),
          online: z.boolean(),
          inArena: z.boolean(),
          wins: z.number(),
          losses: z.number(),
          winRate: z.number(),
          rating: z.number(),
          ecoLabel: z.string(),
          ecoLog: z.number(),
        }),
      ),
      myPvpRank: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const players = await db.select().from(schema.onlinePlayers);
      const onlineIds = new Set(
        players
          .filter((p) => now - p.lastSeen < ONLINE_WINDOW_MS)
          .map((p) => p.id),
      );
      const COURSE_EPOCH = Date.UTC(2026, 11, 15, 15, 0, 0);
      const records = (await db
        .select()
        .from(schema.onlineRecords)
        .orderBy(asc(schema.onlineRecords.time)))
        .filter((r) => r.updatedAt >= COURSE_EPOCH);
      const courses = [1, 2, 3, 4, 5, 6, 7].map((courseId) => {
        const rows = records.filter((r) => r.courseId === courseId);
        const myIdx = rows.findIndex((r) => r.playerId === args.playerId);
        const rankOf = (time: number) =>
          1 + rows.filter((r) => r.time < time).length;
        return {
          courseId,
          entries: rows.slice(0, 10).map((r) => ({
            rank: rankOf(r.time),
            playerId: r.playerId,
            name: r.name,
            skin: r.skin,
            time: r.time,
            isMe: r.playerId === args.playerId,
            online: onlineIds.has(r.playerId),
          })),
          myRank: myIdx >= 0 ? rankOf(rows[myIdx]?.time ?? 0) : 0,
          myTime: myIdx >= 0 ? (rows[myIdx]?.time ?? 0) : 0,
          total: rows.length,
        };
      });
      const scored = players
        .map((p) => ({ p, score: overallScore(p) }))
        .sort((a, b) => b.score - a.score || a.p.createdAt - b.p.createdAt);
      const myOverallIdx = scored.findIndex(
        (s) => s.p.id === args.playerId,
      );
      const fighters = (await db.select().from(schema.pvpPlayers))
        .filter((f) => f.kills + f.deaths + f.matchWins + f.matchLosses > 0)
        .sort((a, b) => b.score - a.score || b.kills - a.kills);
      const playerOf = new Map(players.map((p) => [p.id, p]));
      const fighterOf = new Map(
        (await db.select().from(schema.pvpPlayers))
          .map((f) => [f.playerId, f]),
      );
      const winRate = (w: number, l: number) =>
        w + l > 0 ? Math.round((w / (w + l)) * 1000) / 10 : 0;
      const myPvpIdx = fighters.findIndex(
        (f) => f.playerId === args.playerId,
      );
      return {
        courses,
        overall: scored.slice(0, 20).map((s, i) => ({
          rank: i + 1,
          playerId: s.p.id,
          name: s.p.name,
          skin: s.p.skin,
          score: s.score,
          emblems: s.p.emblems,
          seals: s.p.seals,
          rebirths: s.p.rebirths,
          altarLv: s.p.altarLv,
          crown: s.p.crown === 1,
          isMe: s.p.id === args.playerId,
          online: onlineIds.has(s.p.id),
          pvpWins: fighterOf.get(s.p.id)?.matchWins ?? 0,
          pvpLosses: fighterOf.get(s.p.id)?.matchLosses ?? 0,
          pvpWinRate: winRate(
            fighterOf.get(s.p.id)?.matchWins ?? 0,
            fighterOf.get(s.p.id)?.matchLosses ?? 0),
          rating: fighterOf.get(s.p.id)?.rating ?? 1500,
          ecoLabel: s.p.ecoLabel,
          ecoLog: s.p.ecoLog,
        })),
        myOverallRank: myOverallIdx >= 0 ? myOverallIdx + 1 : 0,
        totalPlayers: players.length,
        onlineCount: onlineIds.size,
        pvp: fighters.slice(0, 20).map((f, i) => ({
          rank: i + 1,
          playerId: f.playerId,
          name: playerOf.get(f.playerId)?.name ?? "名無しの狐",
          skin: playerOf.get(f.playerId)?.skin ?? "akagitsune",
          weapon: f.weapon,
          weaponLv: f.weaponLv,
          kills: f.kills,
          deaths: f.deaths,
          score: f.score,
          isMe: f.playerId === args.playerId,
          online: onlineIds.has(f.playerId),
          inArena:
            f.inArena === 1 && now - f.updatedAt < ONLINE_WINDOW_MS,
          wins: f.matchWins,
          losses: f.matchLosses,
          winRate: winRate(f.matchWins, f.matchLosses),
          rating: f.rating,
          ecoLabel: playerOf.get(f.playerId)?.ecoLabel ?? "",
          ecoLog: playerOf.get(f.playerId)?.ecoLog ?? 0,
        })),
        myPvpRank: myPvpIdx >= 0 ? myPvpIdx + 1 : 0,
      };
    },
  }),

  getRivalGhost: defineAction({
    description:
      "Fetches another player's ghost recording for a course (the fastest rival, or a named one) so it can be raced side by side in the course.",
    request: z.object({
      playerId: playerIdSchema,
      courseId: z.number().int().min(1).max(7),
      targetPlayerId: z.string().max(64).optional(),
    }),
    response: z.object({
      found: z.boolean(),
      playerId: z.string(),
      name: z.string(),
      skin: z.string(),
      courseId: z.number(),
      time: z.number(),
      rec: z.array(z.tuple([z.number(), z.number(), z.number()])),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const empty = {
        found: false,
        playerId: "",
        name: "",
        skin: "akagitsune",
        courseId: args.courseId,
        time: 0,
        rec: [] as [number, number, number][],
      };
      let rows;
      if (args.targetPlayerId) {
        rows = await db
          .select()
          .from(schema.onlineRecords)
          .where(
            and(
              eq(schema.onlineRecords.courseId, args.courseId),
              eq(schema.onlineRecords.playerId, args.targetPlayerId),
            ),
          )
          .limit(1);
      } else {
        rows = await db
          .select()
          .from(schema.onlineRecords)
          .where(
            and(
              eq(schema.onlineRecords.courseId, args.courseId),
              ne(schema.onlineRecords.playerId, args.playerId),
            ),
          )
          .orderBy(asc(schema.onlineRecords.time))
          .limit(20);
      }
      // old-stage times (before the 2026-12-16 rebuild)
      // are not offered as rivals either
      const row = rows.find(
        (r) => r.updatedAt >= Date.UTC(2026, 11, 15, 15, 0, 0));
      if (!row) return empty;
      let rec: [number, number, number][] = [];
      try {
        const parsed: unknown = JSON.parse(row.rec);
        if (Array.isArray(parsed)) {
          rec = parsed
            .filter(
              (pt): pt is [number, number, number] =>
                Array.isArray(pt) &&
                pt.length >= 3 &&
                pt.every((v) => typeof v === "number"),
            )
            .slice(0, 2500);
        }
      } catch {
        rec = [];
      }
      if (rec.length < 2) return empty;
      return {
        found: true,
        playerId: row.playerId,
        name: row.name,
        skin: row.skin,
        courseId: row.courseId,
        time: row.time,
        rec,
      };
    },
  }),

  getChatHistory: defineAction({
    description:
      "Returns recent tower chat messages after the given id, so the chat can be read from the title screen before entering the tower.",
    request: z.object({ since: z.number().int().min(0) }),
    response: z.object({
      chat: z.array(
        z.object({
          id: z.number(),
          playerId: z.string(),
          name: z.string(),
          text: z.string(),
          at: z.number(),
        }),
      ),
      chatLatest: z.number(),
      // cg-round69: the client prunes by server time, so a
      // device clock set ahead cannot vanish fresh chat
      // and one set back cannot keep expired chat
      serverNow: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      await db
        .delete(schema.onlineChat)
        .where(lt(schema.onlineChat.at, now - 15 * 60 * 1000));
      const rows = await db
        .select()
        .from(schema.onlineChat)
        .where(
          and(
            gt(schema.onlineChat.id, args.since),
            gt(schema.onlineChat.at, now - 15 * 60 * 1000),
          ),
        )
        .orderBy(asc(schema.onlineChat.id))
        .limit(80);
      const chat = args.since === 0 ? rows.slice(-40) : rows;
      return {
        chat: chat.map((c) => ({
          id: c.id,
          playerId: c.playerId,
          name: c.name,
          text: c.text,
          at: c.at,
        })),
        chatLatest: rows.length
          ? (rows[rows.length - 1]?.id ?? args.since)
          : args.since,
        serverNow: now,
      };
    },
  }),

  sendFeedback: defineAction({
    description:
      "Stores a free-text feedback report from the settings screen of コインゴースト アスレワールド so the developer can read what players found.",
    request: z.object({
      playerId: playerIdSchema.optional(),
      secret: secretSchema.optional(),
      name: z.string().max(16).default(""),
      text: z.string().trim().min(1).max(1000),
    }),
    response: z.object({ ok: z.boolean(), reason: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      // Display name follows the same rule as chat/presence
      // (cleanName: control chars stripped, 12-char cap, empty
      // falls back to 名無しの狐) instead of storing the raw
      // client claim. One send per sender per 30s: long enough
      // to stop flooding the feedback list, short enough that a
      // player who spots a second bug right after sending is
      // only briefly held. Senders without a playerId are held
      // by their cleaned display name.
      const name = cleanName(args.name);
      const playerId = args.playerId ?? "";
      // A claimed playerId must prove itself with the device
      // secret when that identity is already registered, so
      // feedback cannot be filed under another fox's name or
      // used to spend their 30s slot.
      if (playerId && !args.secret)
        return {
          ok: false,
          reason:
            "フィードバックの送信者を確認できなかった。塔へ入り直してからもう一度送ってほしい",
        };
      if (playerId && args.secret) {
        const playerRows = await db
          .select()
          .from(schema.onlinePlayers)
          .where(eq(schema.onlinePlayers.id, playerId))
          .limit(1);
        const verdict = await secretVerdict(
          ctx,
          playerRows[0],
          playerId,
          args.secret,
        );
        if (verdict === "bad")
          return {
            ok: false,
            reason:
              "フィードバックの送信者を確認できなかった。塔へ入り直してからもう一度送ってほしい",
          };
      }
      const now = Date.now();
      const recent = await db
        .select()
        .from(schema.feedback)
        .where(
          playerId
            ? eq(schema.feedback.playerId, playerId)
            : and(
                eq(schema.feedback.playerId, ""),
                eq(schema.feedback.name, name),
              ),
        )
        .orderBy(desc(schema.feedback.at))
        .limit(1);
      if (recent[0] && now - recent[0].at < 30_000)
        return {
          ok: false,
          reason:
            "フィードバックは30秒に1回まで送れる。少し待ってからもう一度送ってほしい",
        };
      await db.insert(schema.feedback).values({
        playerId,
        name,
        text: args.text,
        at: now,
      });
      return { ok: true, reason: "" };
    },
  }),

  sendChat: defineAction({
    description:
      "Posts a short chat message to everyone currently in the tower; messages arrive with the next presence heartbeat.",
    request: z.object({
      playerId: playerIdSchema,
      secret: secretSchema,
      name: z.string().max(12),
      text: z.string().min(1).max(80),
    }),
    response: z.object({
      ok: z.boolean(),
      id: z.number(),
      reason: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const text = cleanText(args.text, 80);
      if (!text) return { ok: false, id: 0, reason: "空のメッセージは送れない" };
      const playerRows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.playerId))
        .limit(1);
      const verdict = await secretVerdict(ctx, playerRows[0], args.playerId, args.secret);
      if (verdict === "bad")
        return { ok: false, id: 0, reason: "入力した名前では送れない" };
      if (verdict === "new") {
        const t0 = Date.now();
        await db.insert(schema.onlinePlayers).values({
          id: args.playerId,
          name: cleanName(args.name),
          secretHash: await sha256Hex(args.secret),
          createdAt: t0,
          lastSeen: 0,
        });
      } else if (verdict === "claim") {
        await db
          .update(schema.onlinePlayers)
          .set({ secretHash: await sha256Hex(args.secret) })
          .where(eq(schema.onlinePlayers.id, args.playerId));
      }
      const now = Date.now();
      const recent = await db
        .select()
        .from(schema.onlineChat)
        .where(eq(schema.onlineChat.playerId, args.playerId))
        .orderBy(desc(schema.onlineChat.id))
        .limit(1);
      if (recent[0] && now - recent[0].at < 1200)
        return { ok: false, id: 0, reason: "少し待ってから送ってね" };
      const inserted = await db
        .insert(schema.onlineChat)
        .values({
          playerId: args.playerId,
          name: cleanName(args.name),
          text,
          at: now,
        })
        .returning({ id: schema.onlineChat.id });
      const id = inserted[0]?.id ?? 0;
      // rolling log: keep roughly the last 400 messages
      if (id > 400 && id % 20 === 0) {
        await db
          .delete(schema.onlineChat)
          .where(lt(schema.onlineChat.id, id - 400));
      }
      return { ok: true, id, reason: "" };
    },
  }),
  tradeSync: defineAction({
    description:
      "取引所の状態を返す：自分の財布の残高、掲示板の出品一覧、未読の取引通知（送金受領・自分の品が売れた等）。",
    request: tradeAuth,
    response: tradeState,
    async handler(ctx, args) {
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  tradeAck: defineAction({
    description: "取引通知を受け取って処理したことを知らせ、既読にする。",
    request: tradeAuth.extend({
      ids: z.array(z.number().int().min(1)).max(40),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return { ok: false };
      for (const id of args.ids) {
        await db
          .update(schema.tradeEvents)
          .set({ seen: 1 })
          .where(
            and(
              eq(schema.tradeEvents.id, id),
              eq(schema.tradeEvents.playerId, args.playerId),
            ),
          );
      }
      return { ok: true };
    },
  }),

  walletDeposit: defineAction({
    description:
      "手持ちのコインを取引所の財布へ預ける。クライアントは成功後に同額を手持ちから引く。",
    request: tradeAuth.extend({ amount: coinAmount }),
    response: tradeState,
    async handler(ctx, args) {
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      const bal = await walletBalance(ctx, args.playerId);
      await walletSet(ctx, args.playerId, bal + coinAmt(args.amount));
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  walletWithdraw: defineAction({
    description:
      "取引所の財布からコインを引き出す。クライアントは成功後に同額を手持ちへ足す。",
    request: tradeAuth.extend({ amount: coinAmount }),
    response: tradeState,
    async handler(ctx, args) {
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      const bal = await walletBalance(ctx, args.playerId);
      if (bal < coinAmt(args.amount)) return tradeFail("財布のコインが足りない");
      await walletSet(ctx, args.playerId, bal - coinAmt(args.amount));
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  walletWithdrawAll: defineAction({
    description:
      "取引所の財布の残高を全額引き出す。額はサーバーが残高自体から決めるので、表示と残高がずれていても財布は空になる。クライアントは成功後に withdrawn の額を手持ちへ足す。財布が空なら withdrawn は0。",
    request: tradeAuth,
    response: tradeState.extend({ withdrawn: z.number() }),
    async handler(ctx, args) {
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok)
        return { ...tradeFail("入力した名前では取引できない"), withdrawn: 0 };
      const bal = await walletBalance(ctx, args.playerId);
      const withdrawn = clampCoin(Math.floor(bal));
      if (withdrawn > 0) await walletSet(ctx, args.playerId, 0);
      const state = await tradeStateOf(ctx, args.playerId);
      return { ...state, withdrawn };
    },
  }),

  walletSend: defineAction({
    description: "財布のコインを別の狐の財布へ送る（送金・お金のやり取り）。",
    request: tradeAuth.extend({
      toId: playerIdSchema,
      amount: coinAmount,
    }),
    response: tradeState,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      if (args.toId === args.playerId)
        return tradeFail("自分には送れない");
      const bal = await walletBalance(ctx, args.playerId);
      if (bal < coinAmt(args.amount)) return tradeFail("財布のコインが足りない");
      const target = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.toId))
        .limit(1);
      if (!target[0]) return tradeFail("送り先の狐が見つからない");
      await walletSet(ctx, args.playerId, bal - coinAmt(args.amount));
      await walletSet(ctx, args.toId,
        (await walletBalance(ctx, args.toId)) + coinAmt(args.amount),
      );
      await db.insert(schema.tradeEvents).values({
        playerId: args.toId,
        kind: "received",
        otherName: me.name,
        coins: coinAmt(args.amount),
        at: Date.now(),
      });
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  tradePost: defineAction({
    description:
      "帽子・服装・武器を掲示板に出品する。売れたら代金が財布に入り、品は通知で手放す。",
    request: tradeAuth.extend({
      kind: z.enum(["hat", "outfit", "weapon"]),
      itemId: z.string().min(1).max(40).regex(/^[A-Za-z0-9_-]+$/),
      price: coinAmount,
    }),
    response: tradeState,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      const mine = await db
        .select()
        .from(schema.tradeOffers)
        .where(
          and(
            eq(schema.tradeOffers.sellerId, args.playerId),
            eq(schema.tradeOffers.status, "open"),
          ),
        )
        .limit(20);
      if (mine.length >= 8)
        return tradeFail("出品は8つまで。売れるか取り下げてから出してね");
      if (mine.some((o) => o.kind === args.kind && o.itemId === args.itemId))
        return tradeFail("出品中の品は重ねて出せない");
      // ギャンブル限定武器は取引に出せない: the machine
      // drop is the only way any fox gets one
      if (args.kind === "weapon" &&
          (args.itemId === "nanatsu" || args.itemId === "ougonpachi"))
        return tradeFail("ギャンブル限定武器は出品できない");
      // 探索武器も出品できない: the pedestal is the only
      // way any fox gets one
      if (args.kind === "weapon" &&
          ["hisuiyabuki", "tasogarehou", "souhyoujuu",
           "shinenhou", "shionhou", "oukanken"].includes(args.itemId))
        return tradeFail("探索武器は出品できない");
      await db.insert(schema.tradeOffers).values({
        sellerId: args.playerId,
        sellerName: me.name,
        kind: args.kind,
        itemId: args.itemId,
        price: coinAmt(args.price),
        status: "open",
        createdAt: Date.now(),
      });
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  tradeBuy: defineAction({
    description:
      "掲示板の出品を財布のコインで買う。代金は売り手の財布へ移り、品は買い手のものになる。",
    request: tradeAuth.extend({ offerId: z.number().int().min(1) }),
    response: tradeState.extend({
      boughtKind: z.string(),
      boughtItemId: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const fail = (reason: string) => ({
        ...tradeFail(reason), boughtKind: "", boughtItemId: "",
      });
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return fail("入力した名前では取引できない");
      const rows = await db
        .select()
        .from(schema.tradeOffers)
        .where(eq(schema.tradeOffers.id, args.offerId))
        .limit(1);
      const offer = rows[0];
      if (!offer || offer.status !== "open")
        return fail("選んだ出品はもう終わっている");
      if (offer.sellerId === args.playerId)
        return fail("自分の出品は買えない");
      const bal = await walletBalance(ctx, args.playerId);
      if (bal < offer.price)
        return fail("財布のコインが足りない。手持ちから預けてね");
      // claim the listing first, conditionally: if two
      // buyers race the same offer, only the update that
      // still sees status="open" lands, so the item can
      // never be granted (or paid for) twice
      const claimed = await db
        .update(schema.tradeOffers)
        .set({
          status: "sold",
          buyerId: args.playerId,
          closedAt: Date.now(),
        })
        .where(
          and(
            eq(schema.tradeOffers.id, offer.id),
            eq(schema.tradeOffers.status, "open"),
          ),
        )
        .returning({ id: schema.tradeOffers.id });
      if (claimed.length === 0)
        return fail("選んだ出品はもう終わっている");
      await walletSet(ctx, args.playerId, bal - offer.price);
      await walletSet(ctx, offer.sellerId,
        (await walletBalance(ctx, offer.sellerId)) + offer.price,
      );
      const now = Date.now();
      await db.insert(schema.tradeEvents).values([
        {
          playerId: offer.sellerId,
          kind: "sold",
          otherName: me.name,
          itemKind: offer.kind,
          itemId: offer.itemId,
          coins: offer.price,
          at: now,
        },
        {
          playerId: args.playerId,
          kind: "bought",
          otherName: offer.sellerName,
          itemKind: offer.kind,
          itemId: offer.itemId,
          coins: offer.price,
          at: now,
        },
      ]);
      const state = await tradeStateOf(ctx, args.playerId);
      return { ...state, boughtKind: offer.kind, boughtItemId: offer.itemId };
    },
  }),

  tradeCancel: defineAction({
    description: "自分の出品を取り下げる。",
    request: tradeAuth.extend({ offerId: z.number().int().min(1) }),
    response: tradeState,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await tradePlayer(ctx, args.playerId, args.secret, args.name);
      if (!me.ok) return tradeFail("入力した名前では取引できない");
      await db
        .update(schema.tradeOffers)
        .set({ status: "cancelled", closedAt: Date.now() })
        .where(
          and(
            eq(schema.tradeOffers.id, args.offerId),
            eq(schema.tradeOffers.sellerId, args.playerId),
            eq(schema.tradeOffers.status, "open"),
          ),
        );
      return tradeStateOf(ctx, args.playerId);
    },
  }),

  // ----- 星屑グランプリ TA / オンライン -----
  // Time attack is solo against a ghost; the finish time
  // and its ghost recording register here, one best row
  // per player per course. The server checks the run is
  // physically possible on that course (total distance,
  // sample count for the claimed time, per-sample speed)
  // before it can rank, the same honesty rule as the
  // tower records. Track totals are segments*200*3 laps
  // from race.ts TRACK_LAYOUTS.
  submitRaceTime: defineAction({
    description:
      "Registers a 星屑グランプリ time-attack finish (time, lap splits and ghost recording) to the online ranking for that course; only a faster time replaces the stored best, and implausible runs are refused.",
    request: z.object({
      playerId: playerIdSchema,
      secret: secretSchema,
      name: z.string().max(12),
      skin: z.string().max(40),
      kart: z.string().max(40),
      trackId: z.enum(["stardust", "emerald", "ice", "port", "summit"]),
      time: z.number().min(20).max(1800),
      lapTimes: z.array(z.number().min(5).max(900)).max(3),
      rec: z
        .array(z.tuple([z.number(), z.number(), z.number(), z.number()]))
        .max(6000),
    }),
    response: z.object({
      accepted: z.boolean(),
      isBest: z.boolean(),
      rank: z.number(),
      total: z.number(),
      bestTime: z.number(),
      reason: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const refuse = (reason: string) => ({
        accepted: false, isBest: false, rank: 0, total: 0,
        bestTime: 0, reason,
      });
      const playerRows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.playerId))
        .limit(1);
      const verdict = await secretVerdict(
        ctx, playerRows[0], args.playerId, args.secret);
      if (verdict === "bad") return refuse("入力した名前では登録できない");
      if (verdict === "new") {
        const t0 = Date.now();
        await db.insert(schema.onlinePlayers).values({
          id: args.playerId,
          name: cleanName(args.name),
          skin: cleanText(args.skin, 40) || "akagitsune",
          secretHash: await sha256Hex(args.secret),
          createdAt: t0,
          lastSeen: 0,
        });
      } else if (verdict === "claim") {
        await db
          .update(schema.onlinePlayers)
          .set({ secretHash: await sha256Hex(args.secret) })
          .where(eq(schema.onlinePlayers.id, args.playerId));
      }
      const totals: Record<string, number> = {
        stardust: 723 * 200 * 3,
        emerald: 618 * 200 * 3,
        ice: 558 * 200 * 3,
        port: 528 * 200 * 3,
        summit: 606 * 200 * 3,
      };
      const totalDist = totals[args.trackId] as number;
      // even boosting through every shortcut the whole way
      // cannot average this; a claimed time under it is fake
      if (args.time < totalDist / 4300)
        return refuse("速すぎる記録は登録できない");
      if (args.lapTimes.length !== 3)
        return refuse("ラップタイムが足りない");
      const lapSum = args.lapTimes.reduce((a, b) => a + b, 0);
      if (Math.abs(lapSum - args.time) > 2.5)
        return refuse("ラップタイムが合計と合わない");
      // ghost samples every 0.1s must cover the run
      const expect = args.time / 0.1;
      if (args.rec.length < expect * 0.72 ||
          args.rec.length > expect * 1.35 + 20)
        return refuse("ゴーストの記録がタイムと合わない");
      let prevDist = -1;
      for (const pt of args.rec) {
        const [dist, x, height, angle] = pt;
        if (!Number.isFinite(dist) || !Number.isFinite(x) ||
            !Number.isFinite(height) || !Number.isFinite(angle))
          return refuse("ゴーストの記録が壊れている");
        if (x < -2.2 || x > 2.2 || height < -0.6 || height > 3.2 ||
            angle < -2.2 || angle > 2.2)
          return refuse("ゴーストがコースの外にある");
        if (prevDist >= 0) {
          const step = dist - prevDist;
          // 0.1s of travel: boost + grand shortcut tops out
          // near 700; backwards travel never happens
          if (step < -5 || step > 850)
            return refuse("ゴーストの動きがありえない");
        }
        prevDist = dist;
      }
      const first = args.rec[0];
      const last = args.rec[args.rec.length - 1];
      if (!first || !last || first[0] > 1500 ||
          last[0] < totalDist - 2500 || last[0] > totalDist + 6000)
        return refuse("ゴーストがゴールまで走っていない");
      const now = Date.now();
      const name = cleanName(args.name);
      const skin = cleanText(args.skin, 40) || "akagitsune";
      const kart = cleanText(args.kart, 40) || "standard";
      const bestLap = Math.min(...args.lapTimes);
      const prevRows = await db
        .select()
        .from(schema.raceRecords)
        .where(and(
          eq(schema.raceRecords.playerId, args.playerId),
          eq(schema.raceRecords.trackId, args.trackId),
        ))
        .limit(1);
      const prev = prevRows[0];
      const isBest = !prev || args.time < prev.time;
      if (isBest) {
        const recJson = JSON.stringify(args.rec.map((pt) => [
          Math.round(pt[0]),
          Math.round(pt[1] * 1000) / 1000,
          Math.round(pt[2] * 1000) / 1000,
          Math.round(pt[3] * 1000) / 1000,
        ]));
        const values = {
          playerId: args.playerId,
          trackId: args.trackId,
          name, skin, kart,
          time: args.time,
          bestLap,
          lapTimes: JSON.stringify(args.lapTimes),
          rec: recJson,
          updatedAt: now,
        };
        await db
          .insert(schema.raceRecords)
          .values(values)
          .onConflictDoUpdate({
            target: [
              schema.raceRecords.playerId,
              schema.raceRecords.trackId,
            ],
            set: values,
          });
      }
      const bestTime = isBest ? args.time : (prev?.time ?? args.time);
      const rows = await db
        .select({ playerId: schema.raceRecords.playerId, time: schema.raceRecords.time })
        .from(schema.raceRecords)
        .where(eq(schema.raceRecords.trackId, args.trackId));
      const rank = 1 + rows.filter((r) => r.time < bestTime).length;
      return {
        accepted: true, isBest, rank,
        total: rows.length, bestTime, reason: "",
      };
    },
  }),

  getRaceRanking: defineAction({
    description:
      "Returns the online time-attack ranking for one 星屑グランプリ course (fastest first, with this player's own rank and time), so the garage can show it and offer each ghost as a rival.",
    request: z.object({
      playerId: playerIdSchema,
      trackId: z.enum(["stardust", "emerald", "ice", "port", "summit"]),
    }),
    response: z.object({
      trackId: z.string(),
      entries: z.array(z.object({
        rank: z.number(),
        playerId: z.string(),
        name: z.string(),
        skin: z.string(),
        kart: z.string(),
        time: z.number(),
        bestLap: z.number(),
        isMe: z.boolean(),
        online: z.boolean(),
        updatedAt: z.number(),
      })),
      myRank: z.number(),
      myTime: z.number(),
      total: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const [rows, players] = await Promise.all([
        Promise.resolve(db
          .select()
          .from(schema.raceRecords)
          .where(eq(schema.raceRecords.trackId, args.trackId))
          .orderBy(asc(schema.raceRecords.time))),
        Promise.resolve(db
          .select({ id: schema.onlinePlayers.id, lastSeen: schema.onlinePlayers.lastSeen })
          .from(schema.onlinePlayers)),
      ]);
      const onlineIds = new Set(
        players.filter((p) => now - p.lastSeen < ONLINE_WINDOW_MS)
          .map((p) => p.id));
      const myIdx = rows.findIndex((r) => r.playerId === args.playerId);
      // 同タイムは同順位（検査61巡目）。登録直後の順位
      // （submitRaceTime）は厳密に速い人数+1なのに、一覧は
      // 行番号そのままで、同タイムの2人が別順位に見えた
      const rankOf = (time: number) =>
        1 + rows.filter((r) => r.time < time).length;
      return {
        trackId: args.trackId,
        entries: rows.slice(0, 20).map((r) => ({
          rank: rankOf(r.time),
          playerId: r.playerId,
          name: r.name || "名無しの狐",
          skin: r.skin,
          kart: r.kart,
          time: r.time,
          bestLap: r.bestLap,
          isMe: r.playerId === args.playerId,
          online: onlineIds.has(r.playerId),
          updatedAt: r.updatedAt,
        })),
        myRank: myIdx >= 0 ? rankOf(rows[myIdx]?.time ?? 0) : 0,
        myTime: myIdx >= 0 ? (rows[myIdx]?.time ?? 0) : 0,
        total: rows.length,
      };
    },
  }),

  getRaceGhost: defineAction({
    description:
      "Fetches a time-attack ghost recording for one 星屑グランプリ course — a named player's best, or the fastest rival — so it can be raced side by side in TA.",
    request: z.object({
      playerId: playerIdSchema,
      trackId: z.enum(["stardust", "emerald", "ice", "port", "summit"]),
      targetPlayerId: z.string().max(64).optional(),
    }),
    response: z.object({
      found: z.boolean(),
      playerId: z.string(),
      name: z.string(),
      skin: z.string(),
      kart: z.string(),
      trackId: z.string(),
      time: z.number(),
      bestLap: z.number(),
      lapTimes: z.array(z.number()),
      rec: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const empty = {
        found: false, playerId: "", name: "", skin: "akagitsune",
        kart: "standard", trackId: args.trackId, time: 0,
        bestLap: 0, lapTimes: [] as number[],
        rec: [] as [number, number, number, number][],
      };
      const rows = args.targetPlayerId
        ? await db
            .select()
            .from(schema.raceRecords)
            .where(and(
              eq(schema.raceRecords.trackId, args.trackId),
              eq(schema.raceRecords.playerId, args.targetPlayerId),
            ))
            .limit(1)
        : await db
            .select()
            .from(schema.raceRecords)
            .where(and(
              eq(schema.raceRecords.trackId, args.trackId),
              ne(schema.raceRecords.playerId, args.playerId),
            ))
            .orderBy(asc(schema.raceRecords.time))
            .limit(1);
      const row = rows[0];
      if (!row) return empty;
      let rec: [number, number, number, number][] = [];
      let lapTimes: number[] = [];
      try {
        const parsed: unknown = JSON.parse(row.rec);
        if (Array.isArray(parsed)) {
          rec = parsed
            .filter((pt): pt is [number, number, number, number] =>
              Array.isArray(pt) && pt.length >= 4 &&
              pt.every((v) => typeof v === "number"))
            .slice(0, 6000);
        }
        const laps: unknown = JSON.parse(row.lapTimes);
        if (Array.isArray(laps))
          lapTimes = laps.filter((v): v is number => typeof v === "number");
      } catch {
        rec = [];
      }
      if (rec.length < 10) return empty;
      return {
        found: true,
        playerId: row.playerId,
        name: row.name || "名無しの狐",
        skin: row.skin,
        kart: row.kart,
        trackId: row.trackId,
        time: row.time,
        bestLap: row.bestLap,
        lapTimes,
        rec,
      };
    },
  }),


  // ----- 遊び広場 オンライン対戦（スコアランキング） -----
  // Each coin-play game's best score registers here, one
  // row per player per game, ranked against everyone
  // else's. The server caps every score at what that
  // game's rules can actually produce, so a forged claim
  // cannot top the board.
  submitPlayScore: defineAction({
    description:
      "Registers a 遊び広場 coin-play score (fishing, archery, putting, bowling, crane, stacking or maze) to that game's online ranking; only a higher score replaces the stored best, and scores past what the game can produce are refused.",
    request: z.object({
      playerId: playerIdSchema,
      secret: secretSchema,
      name: z.string().max(12),
      skin: z.string().max(40),
      kind: z.enum([
        "fishing", "archery", "golf", "bowling",
        "crane", "stack", "maze", "speed", "memory",
        "daifugo", "blackjack", "reversi",
        "poker", "oldmaid", "highlow", "gomoku",
        "slot", "whack", "rhythm", "merge", "mines",
        "breakout", "snake", "blocks", "match3", "darts",
        "pong", "shooting", "math", "dice",
        "autoslot", "pachinko", "roulette", "horserace",
        "wheel", "pusher", "scratch", "bingo",
        "defense", "boss", "danmaku", "sniper", "slash",
        "connect4", "airhockey", "baseball", "soccerpk",
        "boxing", "billiards", "ski", "hitblow", "crash", "tightrope",
      ]),
      score: z.number().int().min(0).max(100000),
    }),
    response: z.object({
      accepted: z.boolean(),
      isBest: z.boolean(),
      rank: z.number(),
      total: z.number(),
      bestScore: z.number(),
      reason: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const refuse = (reason: string) => ({
        accepted: false, isBest: false, rank: 0, total: 0,
        bestScore: 0, reason,
      });
      const caps: Record<string, number> = {
        fishing: 4200, archery: 9000, golf: 1600,
        bowling: 2600, crane: 3000, stack: 3400, maze: 3400,
        speed: 3000, memory: 2400, daifugo: 2000,
        blackjack: 3600, reversi: 2400,
        poker: 4200, oldmaid: 2600, highlow: 3600, gomoku: 2600,
        slot: 6000, whack: 12000, rhythm: 6000, merge: 6000,
        mines: 2600, breakout: 9000, snake: 7000,
        blocks: 14000, match3: 14000, darts: 3400,
        pong: 2600, shooting: 9000, math: 4200, dice: 4200,
        autoslot: 90000, pachinko: 14000, roulette: 60000,
        horserace: 45000, wheel: 60000, pusher: 9000,
        scratch: 60000, bingo: 60000, defense: 6000,
        boss: 6000, danmaku: 6000, sniper: 5000, slash: 6000,
        connect4: 2600, airhockey: 2600, baseball: 3200,
        soccerpk: 3000, boxing: 3000, billiards: 3200,
        ski: 3200, hitblow: 2000, crash: 90000, tightrope: 6000,
      };
      if (args.score > (caps[args.kind] ?? 0))
        return refuse("ありえない得点は登録できない");
      const playerRows = await db
        .select()
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, args.playerId))
        .limit(1);
      const verdict = await secretVerdict(
        ctx, playerRows[0], args.playerId, args.secret);
      if (verdict === "bad") return refuse("入力した名前では登録できない");
      const now = Date.now();
      if (verdict === "new") {
        await db.insert(schema.onlinePlayers).values({
          id: args.playerId,
          name: cleanName(args.name),
          skin: cleanText(args.skin, 40) || "akagitsune",
          secretHash: await sha256Hex(args.secret),
          createdAt: now,
          lastSeen: 0,
        });
      } else if (verdict === "claim") {
        await db
          .update(schema.onlinePlayers)
          .set({ secretHash: await sha256Hex(args.secret) })
          .where(eq(schema.onlinePlayers.id, args.playerId));
      }
      const prevRows = await db
        .select()
        .from(schema.playRecords)
        .where(and(
          eq(schema.playRecords.playerId, args.playerId),
          eq(schema.playRecords.kind, args.kind),
        ))
        .limit(1);
      const prev = prevRows[0];
      const isBest = !prev || args.score > prev.score;
      const values = {
        playerId: args.playerId,
        kind: args.kind,
        name: cleanName(args.name),
        skin: cleanText(args.skin, 40) || "akagitsune",
        score: isBest ? args.score : (prev?.score ?? args.score),
        plays: (prev?.plays ?? 0) + 1,
        updatedAt: now,
      };
      await db
        .insert(schema.playRecords)
        .values(values)
        .onConflictDoUpdate({
          target: [
            schema.playRecords.playerId,
            schema.playRecords.kind,
          ],
          set: values,
        });
      const rows = await db
        .select({
          playerId: schema.playRecords.playerId,
          score: schema.playRecords.score,
        })
        .from(schema.playRecords)
        .where(eq(schema.playRecords.kind, args.kind));
      const rank = 1 + rows.filter((r) => r.score > values.score).length;
      return {
        accepted: true, isBest, rank,
        total: rows.length, bestScore: values.score, reason: "",
      };
    },
  }),

  getPlayRanking: defineAction({
    description:
      "Returns the online 遊び広場 ranking for one coin-play game (highest score first, with this player's own rank and best), so the plaza can show who to beat.",
    request: z.object({
      playerId: playerIdSchema,
      kind: z.enum([
        "fishing", "archery", "golf", "bowling",
        "crane", "stack", "maze", "speed", "memory",
        "daifugo", "blackjack", "reversi",
        "poker", "oldmaid", "highlow", "gomoku",
        "slot", "whack", "rhythm", "merge", "mines",
        "breakout", "snake", "blocks", "match3", "darts",
        "pong", "shooting", "math", "dice",
        "autoslot", "pachinko", "roulette", "horserace",
        "wheel", "pusher", "scratch", "bingo",
        "defense", "boss", "danmaku", "sniper", "slash",
        "connect4", "airhockey", "baseball", "soccerpk",
        "boxing", "billiards", "ski", "hitblow", "crash", "tightrope",
      ]),
    }),
    response: z.object({
      kind: z.string(),
      entries: z.array(z.object({
        rank: z.number(),
        playerId: z.string(),
        name: z.string(),
        skin: z.string(),
        score: z.number(),
        plays: z.number(),
        isMe: z.boolean(),
        online: z.boolean(),
        updatedAt: z.number(),
      })),
      myRank: z.number(),
      myScore: z.number(),
      total: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const [rows, players] = await Promise.all([
        Promise.resolve(db
          .select()
          .from(schema.playRecords)
          .where(eq(schema.playRecords.kind, args.kind))
          .orderBy(desc(schema.playRecords.score))),
        Promise.resolve(db
          .select({
            id: schema.onlinePlayers.id,
            lastSeen: schema.onlinePlayers.lastSeen,
          })
          .from(schema.onlinePlayers)),
      ]);
      const onlineIds = new Set(
        players.filter((p) => now - p.lastSeen < ONLINE_WINDOW_MS)
          .map((p) => p.id));
      const myIdx = rows.findIndex((r) => r.playerId === args.playerId);
      const rankOf = (score: number) =>
        1 + rows.filter((r) => r.score > score).length;
      return {
        kind: args.kind,
        entries: rows.slice(0, 20).map((r) => ({
          rank: rankOf(r.score),
          playerId: r.playerId,
          name: r.name || "名無しの狐",
          skin: r.skin,
          score: r.score,
          plays: r.plays,
          isMe: r.playerId === args.playerId,
          online: onlineIds.has(r.playerId),
          updatedAt: r.updatedAt,
        })),
        myRank: myIdx >= 0 ? rankOf(rows[myIdx]?.score ?? 0) : 0,
        myScore: myIdx >= 0 ? (rows[myIdx]?.score ?? 0) : 0,
        total: rows.length,
      };
    },
  }),

} satisfies ActionsModule;
