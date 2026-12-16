ALTER TABLE online_players ADD COLUMN hat TEXT NOT NULL DEFAULT 'none';
--> statement-breakpoint
ALTER TABLE online_players ADD COLUMN outfit TEXT NOT NULL DEFAULT 'none';
--> statement-breakpoint
CREATE TABLE wallets (
  player_id TEXT PRIMARY KEY,
  coins INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE trade_offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id TEXT NOT NULL,
  seller_name TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  price INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  buyer_id TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  closed_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE trade_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  other_name TEXT NOT NULL DEFAULT '',
  item_kind TEXT NOT NULL DEFAULT '',
  item_id TEXT NOT NULL DEFAULT '',
  coins INTEGER NOT NULL DEFAULT 0,
  seen INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL
);
