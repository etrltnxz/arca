-- ARCA v3: Versioned snapshot store for optimistic concurrency control (prevents lost updates)
CREATE TABLE IF NOT EXISTS arca_state_snapshot (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT NOW()
);
