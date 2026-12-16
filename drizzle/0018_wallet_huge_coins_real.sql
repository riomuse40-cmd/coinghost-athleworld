CREATE TABLE wallets_new (
  player_id TEXT PRIMARY KEY NOT NULL,
  coins REAL NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
INSERT INTO wallets_new (player_id, coins, updated_at) SELECT player_id, coins, updated_at FROM wallets;
--> statement-breakpoint
DROP TABLE wallets;
--> statement-breakpoint
ALTER TABLE wallets_new RENAME TO wallets;
--> statement-breakpoint
CREATE TABLE trade_offers_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  seller_id TEXT NOT NULL,
  seller_name TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  price REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  buyer_id TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  closed_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
INSERT INTO trade_offers_new (id, seller_id, seller_name, kind, item_id, price, status, buyer_id, created_at, closed_at) SELECT id, seller_id, seller_name, kind, item_id, price, status, buyer_id, created_at, closed_at FROM trade_offers;
--> statement-breakpoint
DROP TABLE trade_offers;
--> statement-breakpoint
ALTER TABLE trade_offers_new RENAME TO trade_offers;
--> statement-breakpoint
CREATE TABLE trade_events_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  player_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  other_name TEXT NOT NULL DEFAULT '',
  item_kind TEXT NOT NULL DEFAULT '',
  item_id TEXT NOT NULL DEFAULT '',
  coins REAL NOT NULL DEFAULT 0,
  seen INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO trade_events_new (id, player_id, kind, other_name, item_kind, item_id, coins, seen, at) SELECT id, player_id, kind, other_name, item_kind, item_id, coins, seen, at FROM trade_events;
--> statement-breakpoint
DROP TABLE trade_events;
--> statement-breakpoint
ALTER TABLE trade_events_new RENAME TO trade_events;
