ALTER TABLE pvp_players ADD COLUMN match_wins integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_players ADD COLUMN match_losses integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE online_players ADD COLUMN eco_log real NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE online_players ADD COLUMN eco_label text NOT NULL DEFAULT '';
