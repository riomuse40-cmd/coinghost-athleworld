ALTER TABLE pvp_players ADD COLUMN spawn_slot INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN spawn_pair INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN respawn_pair INTEGER NOT NULL DEFAULT 0;
