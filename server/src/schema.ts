import {
integer,
primaryKey,
real,
sqliteTable,
text,
} from "drizzle-orm/sqlite-core";

// Save slots for the game, three per owner. The whole game state
// (currency, upgrades, best times, ghost recordings, summoned
// ghosts) is stored as one JSON document written by the client.
// Shadow-fox income is the exception: the server settles it (see
// accrueGhosts in actions.ts), integrating the rate the client
// reports over real elapsed time and writing the coins into the
// stored save itself, so the player's device neither counts the
// drip nor autosaves it. Owner is who the slots belong to: the
// signed-in viewer inside Muse (the same on every device), or a
// hash of the device account secret on the public server build
// (deploy/), where many players share one database and must never
// overwrite each other's tower. Rows from before owners existed
// carry owner '' and are adopted only by the verified space
// owner, or on the public build when the operator explicitly
// enables it for one open (see resolveSaveOwner in actions.ts).
export const saves = sqliteTable(
  "saves",
  {
    owner: text("owner").notNull().default(""),
    id: integer("id").notNull(),
    data: text("data").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.id] })],
);

// The server-side shadow-fox clock: when income was last settled,
// and the fractional coins banked toward the next whole coin.
// One clock per owner per slot, matching saves.
export const ghostAccrual = sqliteTable(
  "ghost_accrual",
  {
    owner: text("owner").notNull().default(""),
    id: integer("id").notNull(),
    lastAt: integer("last_at").notNull(),
    bank: real("bank").notNull(),
    // log10 banked income past the double ceiling (-1 = none)
    bankLog: real("bank_log").notNull().default(-1),
  },
  (t) => [primaryKey({ columns: [t.owner, t.id] })],
);

// Online play. Every client that opens this tower shares these
// tables through the server actions: a presence row per player
// (position, look, latest stamp, progress summary), one best
// record + ghost recording per player per course for the
// rankings and rival-ghost races, and a short rolling chat log.
// Presence is "online" only while lastSeen is a few seconds old;
// the row itself stays so the overall ranking keeps its names.
export const onlinePlayers = sqliteTable("online_players", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  skin: text("skin").notNull().default("akagitsune"),
  pet: text("pet").notNull().default("none"),
  hat: text("hat").notNull().default("none"),
  outfit: text("outfit").notNull().default("none"),
  x: real("x").notNull().default(360),
  y: real("y").notNull().default(656),
  facing: integer("facing").notNull().default(1),
  pose: text("pose").notNull().default("idle"),
  place: text("place").notNull().default(""),
  emote: text("emote").notNull().default(""),
  emoteSeq: integer("emote_seq").notNull().default(0),
  emoteAt: integer("emote_at").notNull().default(0),
  emblems: integer("emblems").notNull().default(0),
  seals: integer("seals").notNull().default(0),
  rebirths: integer("rebirths").notNull().default(0),
  altarLv: integer("altar_lv").notNull().default(0),
  crown: integer("crown").notNull().default(0),
  discovered: integer("discovered").notNull().default(1),
  // SHA-256 of the device's secret token. The public id is
  // shown to everyone (rankings, presence); only whoever holds
  // the secret may act as that player.
  secretHash: text("secret_hash").notNull().default(""),
  // account persistence: when the display name last changed
  // on the owner's device (a stale heartbeat or an old tab
  // carrying an older nameAt can never roll the name back),
  // and the account's own settings as JSON (online on/off,
  // glide auto-open) so re-entry restores the same account
  nameAt: integer("name_at").notNull().default(0),
  settings: text("settings").notNull().default(""),
  // economic power for the ranking: log10 of the purse
  // (coins outgrow any integer column) plus its
  // abbreviated label, reported with the heartbeat
  ecoLog: real("eco_log").notNull().default(0),
  ecoLabel: text("eco_label").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  lastSeen: integer("last_seen").notNull(),
});

export const onlineRecords = sqliteTable(
  "online_records",
  {
    playerId: text("player_id").notNull(),
    courseId: integer("course_id").notNull(),
    name: text("name").notNull(),
    skin: text("skin").notNull().default("akagitsune"),
    time: real("time").notNull(),
    // ghost recording: JSON [[x, y, facing], ...] every 0.08s
    rec: text("rec").notNull().default("[]"),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.courseId] })],
);

export const onlineChat = sqliteTable("online_chat", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  playerId: text("player_id").notNull(),
  name: text("name").notNull(),
  text: text("text").notNull(),
  at: integer("at").notNull(),
});

// PvP arena （決闘場）. The server is the referee: it owns every
// fighter's hp, kills, deaths and score, validates each shot
// against the weapon table (damage and cooldown come from the
// server's copy, never the client's), and records hits once
// per pellet per victim so a reported hit can never be farmed.
// Clients simulate projectile flight locally and the victim's
// own client reports the hit it actually saw land — dodging
// what you see is dodging for real.
export const pvpPlayers = sqliteTable("pvp_players", {
  playerId: text("player_id").primaryKey(),
  inArena: integer("in_arena").notNull().default(0),
  hp: integer("hp").notNull().default(100),
  maxHp: integer("max_hp").notNull().default(100),
  weapon: text("weapon").notNull().default("pachinko"),
  weaponLv: integer("weapon_lv").notNull().default(0),
  kills: integer("kills").notNull().default(0),
  deaths: integer("deaths").notNull().default(0),
  score: integer("score").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastShotAt: integer("last_shot_at").notNull().default(0),
  respawnAt: integer("respawn_at").notNull().default(0),
  invulnUntil: integer("invuln_until").notNull().default(0),
  // duel format: "duel" (1v1), "ffa", "team1".."team4";
  // team is 0/1 in team formats, assigned on entry
  mode: text("mode").notNull().default("duel"),
  team: integer("team").notNull().default(0),
  // skin duel performance reported by the client, clamped
  // server-side: attack +% dealt, damage taken -%
  atk: integer("atk").notNull().default(0),
  def: integer("def").notNull().default(0),
  // レートマッチ: Elo rating, record, and the current
  // rated match (queue -> matched -> finished). matchKey
  // pairs the two fighters; opponentId names the other.
  rating: integer("rating").notNull().default(1500),
  ratedWins: integer("rated_wins").notNull().default(0),
  ratedLosses: integer("rated_losses").notNull().default(0),
  matchKey: text("match_key").notNull().default(""),
  queueAt: integer("queue_at").notNull().default(0),
  matchKills: integer("match_kills").notNull().default(0),
  // server-counted shots fired during a rated CPU fallback
  // match ("cancelled"): participation evidence the rating
  // settlement requires before a win/draw can land
  cpuShots: integer("cpu_shots").notNull().default(0),
  // server-validated damage dealt to the rated CPU: each
  // point comes from a hit report tied to one accepted
  // shot (see cpuHits in actions.ts), capped by the
  // server weapon table — the outcome evidence a win or
  // draw settlement requires, reset with cpuShots
  cpuDamage: integer("cpu_damage").notNull().default(0),
  matchState: text("match_state").notNull().default(""),
  matchResult: text("match_result").notNull().default(""),
  ratingDelta: integer("rating_delta").notNull().default(0),
  opponentId: text("opponent_id").notNull().default(""),
  resolvedAt: integer("resolved_at").notNull().default(0),
  // client arena-entry counter: a changed session is a
  // fresh match even if no heartbeat left the arena
  arenaSession: integer("arena_session").notNull().default(0),
  // symmetric spawns: formation slot assigned on entry
  // (1v1 side / team slot / FFA slot), the mirror pair a
  // 1v1 start uses, and the mirror pair chosen at a KO
  // for the victim's respawn (the killer re-places on
  // its other side, so respawns cannot be camped)
  spawnSlot: integer("spawn_slot").notNull().default(0),
  spawnPair: integer("spawn_pair").notNull().default(0),
  respawnPair: integer("respawn_pair").notNull().default(0),
  // 1v1 match record (duel + rated), for the ranking's
  // PVP wins and win rate
  matchWins: integer("match_wins").notNull().default(0),
  matchLosses: integer("match_losses").notNull().default(0),
  updatedAt: integer("updated_at").notNull().default(0),
});

// One row per trigger pull (a shotgun blast is one shot with
// several pellets). Other clients replay the flight from the
// origin and angle; rows are pruned once they are old.
export const pvpShots = sqliteTable("pvp_shots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  shooterId: text("shooter_id").notNull(),
  weapon: text("weapon").notNull(),
  weaponLv: integer("weapon_lv").notNull().default(0),
  x: real("x").notNull(),
  y: real("y").notNull(),
  angle: real("angle").notNull(),
  at: integer("at").notNull(),
  // the firing client's own shot counter, so a rated-CPU
  // hit report can name the exact accepted shot it came
  // from; cpuHit marks that shot's one validated CPU hit
  // as spent, so a hit can never be counted twice
  clientSeq: integer("client_seq").notNull().default(0),
  cpuHit: integer("cpu_hit").notNull().default(0),
});

export const pvpHits = sqliteTable(
  "pvp_hits",
  {
    shotId: integer("shot_id").notNull(),
    pellet: integer("pellet").notNull(),
    victimId: text("victim_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.shotId, t.pellet, t.victimId] })],
);

// Hit and KO feed, delivered with the presence heartbeat so
// the shooter gets a hitmarker and everyone sees the KO call.
export const pvpEvents = sqliteTable("pvp_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(), // "hit" | "ko"
  actorId: text("actor_id").notNull(),
  targetId: text("target_id").notNull(),
  actorName: text("actor_name").notNull().default(""),
  targetName: text("target_name").notNull().default(""),
  dmg: integer("dmg").notNull().default(0),
  weapon: text("weapon").notNull().default(""),
  at: integer("at").notNull(),
});

// 取引所 (the exchange in the gathering hall): every player
// keeps a server-side coin wallet, separate from the shared
// save purse. Coins move purse -> wallet (deposit), wallet
// -> purse (withdraw), wallet -> wallet (send to another
// fox), and wallet -> wallet through the trade board, where
// a hat, outfit or weapon is offered for a coin price. The
// item itself lives in the seller's save, so a completed
// sale leaves a trade event telling the seller's client to
// hand the item over (remove it) next time it syncs; the
// buyer is granted the item by the accept response itself.
export const wallets = sqliteTable("wallets", {
  playerId: text("player_id").primaryKey(),
  // REAL, not INTEGER: purses pass 無量大数 (10^68) and the
  // wallet must hold them (clamped to 1e308 server-side)
  coins: real("coins").notNull().default(0),
  updatedAt: integer("updated_at").notNull().default(0),
});

export const tradeOffers = sqliteTable("trade_offers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sellerId: text("seller_id").notNull(),
  sellerName: text("seller_name").notNull().default(""),
  kind: text("kind").notNull(), // "hat" | "outfit" | "weapon"
  itemId: text("item_id").notNull(),
  price: real("price").notNull(),
  status: text("status").notNull().default("open"), // open|sold|cancelled
  buyerId: text("buyer_id").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  closedAt: integer("closed_at").notNull().default(0),
});

// Wallet notices: coins received, an item of yours sold
// (hand it over), a sale completed. Delivered once via
// tradeSync (rows are marked seen, never deleted, so the
// history stays auditable in the table).
export const tradeEvents = sqliteTable("trade_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  playerId: text("player_id").notNull(),
  kind: text("kind").notNull(), // "received" | "sold" | "bought"
  otherName: text("other_name").notNull().default(""),
  itemKind: text("item_kind").notNull().default(""),
  itemId: text("item_id").notNull().default(""),
  coins: real("coins").notNull().default(0),
  seen: integer("seen").notNull().default(0),
  at: integer("at").notNull(),
});

// Googleアカウント連携 (public server only; the Muse build
// never writes these). A Google account (its stable `sub`)
// is linked to one existing fox identity (player_id), so
// name, rating, wallet, trade offers and — through
// resolveSaveOwner — the save slots all follow the Google
// login to any device. The original device secret keeps
// working untouched: a Google login instead mints an extra
// credential (only its SHA-256 is stored) that the actions
// accept alongside the primary secretHash.
export const googleAccounts = sqliteTable("google_accounts", {
  sub: text("sub").primaryKey(),
  playerId: text("player_id").notNull(),
  email: text("email").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  lastLoginAt: integer("last_login_at").notNull(),
});

export const accountCredentials = sqliteTable("account_credentials", {
  secretHash: text("secret_hash").primaryKey(),
  playerId: text("player_id").notNull(),
  kind: text("kind").notNull().default("google"),
  createdAt: integer("created_at").notNull(),
  lastUsedAt: integer("last_used_at").notNull().default(0),
});

// 星屑グランプリ TA (time attack): one best time + ghost
// recording per player per course. The ghost samples are
// [dist, x, height, angle] every 0.1s of the run, stored
// as JSON; lapTimes is the three lap splits as JSON.
// Only a faster TA run replaces the row, so the ranking
// and the rival ghost always show that player's best.
export const raceRecords = sqliteTable(
  "race_records",
  {
    playerId: text("player_id").notNull(),
    trackId: text("track_id").notNull(),
    name: text("name").notNull().default(""),
    skin: text("skin").notNull().default("akagitsune"),
    kart: text("kart").notNull().default("standard"),
    time: real("time").notNull(),
    bestLap: real("best_lap").notNull().default(0),
    lapTimes: text("lap_times").notNull().default("[]"),
    rec: text("rec").notNull().default("[]"),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.trackId] })],
);

// 遊び広場 online records: one best score per player per
// coin-play game, so the plaza ranks like the race TA
// does. Only a higher score replaces the row; the server
// caps each game's score at what its rules can produce.
export const playRecords = sqliteTable(
  "play_records",
  {
    playerId: text("player_id").notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull().default(""),
    skin: text("skin").notNull().default("akagitsune"),
    score: integer("score").notNull(),
    plays: integer("plays").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.kind] })],
);

// プレイヤーからのフィードバック: free-text reports sent
// from the settings screen. No personal data is asked for;
// the display name rides along only so a report can be
// matched to a save when the player wants that.
export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  playerId: text("player_id").notNull().default(""),
  name: text("name").notNull().default(""),
  text: text("text").notNull(),
  at: integer("at").notNull(),
});
