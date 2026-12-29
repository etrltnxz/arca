-- KINETIC Game Storefront & Launcher — PostgreSQL Schema & Initial Seed
-- Auto-applied by Netlify Database on deploy

CREATE TABLE IF NOT EXISTS user_profile (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 42,
  status TEXT NOT NULL DEFAULT 'Online',
  avatar_url TEXT NOT NULL,
  wallet_cents INTEGER NOT NULL DEFAULT 6420,
  storage_free_gb NUMERIC(6,1) NOT NULL DEFAULT 412.0,
  storage_total_gb NUMERIC(6,1) NOT NULL DEFAULT 1000.0
);

CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  developer TEXT NOT NULL,
  genre TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  release_date TEXT NOT NULL,
  retail_cents INTEGER NOT NULL,
  sale_cents INTEGER NOT NULL,
  deluxe_cents INTEGER NOT NULL,
  discount_pct INTEGER NOT NULL DEFAULT 0,
  offer_ends TEXT,
  is_weekly_free BOOLEAN NOT NULL DEFAULT FALSE,
  badge TEXT,
  rating_pct INTEGER NOT NULL DEFAULT 94,
  review_count INTEGER NOT NULL DEFAULT 1200,
  size_gb NUMERIC(5,1) NOT NULL DEFAULT 45.0,
  hero_image TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  rec_specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  patch_version TEXT NOT NULL DEFAULT '1.0.0',
  patch_notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS user_library (
  game_id TEXT PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
  installed BOOLEAN NOT NULL DEFAULT FALSE,
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  collection TEXT NOT NULL DEFAULT 'Backlog',
  playtime_hours NUMERIC(6,1) NOT NULL DEFAULT 0.0,
  last_played TEXT NOT NULL DEFAULT 'Never',
  cloud_sync TEXT NOT NULL DEFAULT 'Up to date',
  achievements_unlocked INTEGER NOT NULL DEFAULT 0,
  achievements_total INTEGER NOT NULL DEFAULT 40,
  owned_edition TEXT NOT NULL DEFAULT 'Standard',
  acquired_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  edition TEXT NOT NULL DEFAULT 'Standard',
  added_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(game_id)
);

CREATE TABLE IF NOT EXISTS wishlist_items (
  game_id TEXT PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
  added_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS friends (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  presence TEXT NOT NULL,
  game_title TEXT,
  action_type TEXT NOT NULL DEFAULT 'none',
  accent TEXT NOT NULL DEFAULT 'neutral',
  owns_solaris BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS downloads (
  id TEXT PRIMARY KEY,
  game_id TEXT,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  downloaded_gb NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_gb NUMERIC(6,1) NOT NULL DEFAULT 10,
  speed_mbps NUMERIC(6,1) NOT NULL DEFAULT 84.2,
  status TEXT NOT NULL DEFAULT 'downloading',
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  hours_played NUMERIC(6,1) NOT NULL DEFAULT 1.0,
  recommended BOOLEAN NOT NULL DEFAULT TRUE,
  body TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  verb TEXT NOT NULL,
  highlight TEXT NOT NULL,
  context TEXT NOT NULL DEFAULT '',
  accent TEXT NOT NULL DEFAULT 'cyan',
  time_ago TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  items JSONB NOT NULL,
  promo_code TEXT,
  gift_recipient TEXT,
  payment_method TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS news_posts (
  id TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  image_url TEXT NOT NULL,
  published_at TEXT NOT NULL,
  read_time TEXT NOT NULL
);

INSERT INTO user_profile (id, handle, level, status, avatar_url, wallet_cents, storage_free_gb, storage_total_gb)
VALUES ('kaelen', 'Kaelen_V', 42, 'Online', '/images/avatar_player.jpg', 6420, 412.0, 1000.0)
ON CONFLICT (id) DO NOTHING;
