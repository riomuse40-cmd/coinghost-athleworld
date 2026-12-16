CREATE TABLE IF NOT EXISTS google_accounts (
  sub TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  last_login_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS google_accounts_player_idx ON google_accounts (player_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS account_credentials (
  secret_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'google',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_credentials_player_idx ON account_credentials (player_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS online_players_secret_hash_idx ON online_players (secret_hash);
