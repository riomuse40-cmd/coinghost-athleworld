ALTER TABLE pvp_players ADD COLUMN rating INTEGER NOT NULL DEFAULT 1500;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN rated_wins INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN rated_losses INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN match_key TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN queue_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN match_kills INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN match_state TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN match_result TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN rating_delta INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN opponent_id TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN resolved_at INTEGER NOT NULL DEFAULT 0;
