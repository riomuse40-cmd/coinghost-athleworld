CREATE TABLE play_records (
  player_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  skin TEXT NOT NULL DEFAULT 'akagitsune',
  score INTEGER NOT NULL,
  plays INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, kind)
);
