ALTER TABLE pvp_players ADD COLUMN mode TEXT NOT NULL DEFAULT 'duel';
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN team INTEGER NOT NULL DEFAULT 0;
