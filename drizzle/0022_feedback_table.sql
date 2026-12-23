CREATE TABLE feedback (
  id integer PRIMARY KEY AUTOINCREMENT,
  player_id text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  text text NOT NULL,
  at integer NOT NULL
);
