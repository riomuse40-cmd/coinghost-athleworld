CREATE TABLE race_records (
  player_id TEXT NOT NULL,
  track_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  skin TEXT NOT NULL DEFAULT 'akagitsune',
  kart TEXT NOT NULL DEFAULT 'standard',
  time REAL NOT NULL,
  best_lap REAL NOT NULL DEFAULT 0,
  lap_times TEXT NOT NULL DEFAULT '[]',
  rec TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, track_id)
);
