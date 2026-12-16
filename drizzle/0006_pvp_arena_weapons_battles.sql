CREATE TABLE pvp_players (
  player_id TEXT PRIMARY KEY,
  in_arena INTEGER NOT NULL DEFAULT 0,
  hp INTEGER NOT NULL DEFAULT 100,
  max_hp INTEGER NOT NULL DEFAULT 100,
  weapon TEXT NOT NULL DEFAULT 'pachinko',
  weapon_lv INTEGER NOT NULL DEFAULT 0,
  kills INTEGER NOT NULL DEFAULT 0,
  deaths INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_shot_at INTEGER NOT NULL DEFAULT 0,
  respawn_at INTEGER NOT NULL DEFAULT 0,
  invuln_until INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE pvp_shots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shooter_id TEXT NOT NULL,
  weapon TEXT NOT NULL,
  weapon_lv INTEGER NOT NULL DEFAULT 0,
  x REAL NOT NULL,
  y REAL NOT NULL,
  angle REAL NOT NULL,
  at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE pvp_hits (
  shot_id INTEGER NOT NULL,
  pellet INTEGER NOT NULL,
  victim_id TEXT NOT NULL,
  PRIMARY KEY (shot_id, pellet, victim_id)
);
--> statement-breakpoint
CREATE TABLE pvp_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT '',
  target_name TEXT NOT NULL DEFAULT '',
  dmg INTEGER NOT NULL DEFAULT 0,
  weapon TEXT NOT NULL DEFAULT '',
  at INTEGER NOT NULL
);
