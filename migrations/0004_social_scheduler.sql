-- Migration: 0004_social_scheduler.sql
-- Multi-platform social media scheduler: connected accounts (with encrypted credentials),
-- OAuth CSRF state tracking, scheduled/published posts, and per-platform delivery logs.

CREATE TABLE IF NOT EXISTS cms_social_accounts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN (
    'linkedin', 'facebook', 'instagram', 'threads', 'x', 'youtube', 'gbp',
    'bluesky', 'mastodon', 'telegram', 'devto', 'webhook'
  )),
  account_name TEXT NOT NULL,
  external_account_id TEXT NOT NULL DEFAULT '',
  auth_mode TEXT NOT NULL DEFAULT 'token' CHECK (auth_mode IN ('oauth2', 'token', 'app_password', 'webhook')),
  credentials_enc TEXT NOT NULL DEFAULT '',
  token_expires_at TEXT,
  config_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(config_json)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  last_verified_at TEXT,
  last_error TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON cms_social_accounts(platform, active);

CREATE TABLE IF NOT EXISTS cms_social_oauth_states (
  state TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  account_name TEXT NOT NULL DEFAULT '',
  code_verifier TEXT NOT NULL DEFAULT '',
  config_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(config_json)),
  actor_email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_social_oauth_expires ON cms_social_oauth_states(expires_at);

CREATE TABLE IF NOT EXISTS cms_social_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  link_url TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'none' CHECK (media_type IN ('none', 'image', 'video')),
  cta_type TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'value' CHECK (category IN (
    'value', 'case_study', 'behind_scenes', 'announcement', 'pitch', 'blog_syndication'
  )),
  per_platform_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(per_platform_json)),
  target_account_ids_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(target_account_ids_json)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'scheduled', 'publishing', 'published', 'partial_failed', 'failed', 'cancelled'
  )),
  scheduled_at TEXT,
  published_at TEXT,
  source_entry_id TEXT,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_social_posts_due ON cms_social_posts(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_social_posts_created ON cms_social_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS cms_social_deliveries (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES cms_social_posts(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES cms_social_accounts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'publishing', 'published', 'failed', 'skipped')),
  external_post_id TEXT,
  external_post_url TEXT,
  error_message TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(post_id, account_id)
);
CREATE INDEX IF NOT EXISTS idx_social_deliveries_post ON cms_social_deliveries(post_id);
