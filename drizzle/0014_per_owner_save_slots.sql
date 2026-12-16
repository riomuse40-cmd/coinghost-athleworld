CREATE TABLE saves_new (
  owner TEXT NOT NULL DEFAULT '',
  id INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner, id)
);
--> statement-breakpoint
INSERT INTO saves_new (owner, id, data, updated_at)
  SELECT '', id, data, updated_at FROM saves;
--> statement-breakpoint
DROP TABLE saves;
--> statement-breakpoint
ALTER TABLE saves_new RENAME TO saves;
--> statement-breakpoint
CREATE TABLE ghost_accrual_new (
  owner TEXT NOT NULL DEFAULT '',
  id INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  bank REAL NOT NULL,
  PRIMARY KEY (owner, id)
);
--> statement-breakpoint
INSERT INTO ghost_accrual_new (owner, id, last_at, bank)
  SELECT '', id, last_at, bank FROM ghost_accrual;
--> statement-breakpoint
DROP TABLE ghost_accrual;
--> statement-breakpoint
ALTER TABLE ghost_accrual_new RENAME TO ghost_accrual;
