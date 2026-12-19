CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  maker TEXT NOT NULL,
  category TEXT NOT NULL,
  license TEXT NOT NULL,
  description TEXT NOT NULL,
  source TEXT NOT NULL,
  image TEXT,
  price INTEGER,
  checkout TEXT,
  created_at INTEGER NOT NULL,
  CHECK ((price IS NULL AND checkout IS NULL) OR (price > 0 AND checkout IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS projects_newest ON projects (created_at DESC, id DESC);
