-- KINETIC v2: Users, Role-Based Auth, Game Licenses & Admin Audit Tables

CREATE TABLE IF NOT EXISTS kinetic_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'user',
  password_hash TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  avatar_url TEXT NOT NULL,
  wallet_cents INTEGER NOT NULL DEFAULT 10000,
  storage_free_gb NUMERIC(6,1) NOT NULL DEFAULT 500.0,
  storage_total_gb NUMERIC(6,1) NOT NULL DEFAULT 1000.0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_licenses (
  license_key TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES kinetic_users(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  edition TEXT NOT NULL DEFAULT 'Standard',
  signature TEXT NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  issued_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, game_id)
);

CREATE TABLE IF NOT EXISTS license_audit_log (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_handle TEXT NOT NULL,
  game_id TEXT NOT NULL,
  game_title TEXT NOT NULL,
  license_key TEXT,
  outcome TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
