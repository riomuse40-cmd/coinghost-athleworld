ALTER TABLE online_players ADD COLUMN name_at integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE online_players ADD COLUMN settings text NOT NULL DEFAULT '';
