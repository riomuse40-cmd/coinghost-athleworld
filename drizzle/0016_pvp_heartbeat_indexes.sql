CREATE INDEX IF NOT EXISTS pvp_players_arena_idx ON pvp_players (in_arena, mode, updated_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pvp_shots_at_idx ON pvp_shots (at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pvp_events_at_idx ON pvp_events (at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS trade_offers_status_idx ON trade_offers (status, id);
