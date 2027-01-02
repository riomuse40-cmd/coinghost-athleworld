ALTER TABLE pvp_players ADD COLUMN cpu_damage INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_shots ADD COLUMN client_seq INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE pvp_shots ADD COLUMN cpu_hit INTEGER NOT NULL DEFAULT 0;
