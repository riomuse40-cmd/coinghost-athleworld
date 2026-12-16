CREATE TABLE online_players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  skin TEXT NOT NULL DEFAULT 'akagitsune',
  pet TEXT NOT NULL DEFAULT 'none',
  x REAL NOT NULL DEFAULT 360,
  y REAL NOT NULL DEFAULT 656,
  facing INTEGER NOT NULL DEFAULT 1,
  pose TEXT NOT NULL DEFAULT 'idle',
  place TEXT NOT NULL DEFAULT '',
  emote TEXT NOT NULL DEFAULT '',
  emote_seq INTEGER NOT NULL DEFAULT 0,
  emote_at INTEGER NOT NULL DEFAULT 0,
  emblems INTEGER NOT NULL DEFAULT 0,
  seals INTEGER NOT NULL DEFAULT 0,
  rebirths INTEGER NOT NULL DEFAULT 0,
  altar_lv INTEGER NOT NULL DEFAULT 0,
  crown INTEGER NOT NULL DEFAULT 0,
  discovered INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX online_players_last_seen_idx ON online_players (last_seen);
--> statement-breakpoint
CREATE TABLE online_records (
  player_id TEXT NOT NULL,
  course_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  skin TEXT NOT NULL DEFAULT 'akagitsune',
  time REAL NOT NULL,
  rec TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, course_id)
);
--> statement-breakpoint
CREATE INDEX online_records_course_time_idx ON online_records (course_id, time);
--> statement-breakpoint
CREATE TABLE online_chat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX online_chat_at_idx ON online_chat (at);
