-- Migration: 0007_social_profile_both.sql
-- Expand cms_social_accounts.profile_type to allow 'both' (shared across Personal & Company profiles)
-- while preserving all existing connected accounts and delivery logs cleanly.

PRAGMA defer_foreign_keys = ON;

CREATE TABLE cms_social_deliveries_backup AS
SELECT id, post_id, account_id, platform, status, external_post_id, external_post_url, error_message, attempt_count, published_at, updated_at
FROM cms_social_deliveries;

CREATE TABLE cms_social_accounts_new (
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
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  profile_type TEXT NOT NULL DEFAULT 'company' CHECK (profile_type IN ('company', 'founder', 'both')),
  brand_name TEXT NOT NULL DEFAULT 'Trai Inc'
);

INSERT INTO cms_social_accounts_new (
  id, platform, account_name, external_account_id, auth_mode, credentials_enc,
  token_expires_at, config_json, active, last_verified_at, last_error,
  created_by, created_at, updated_at, profile_type, brand_name
)
SELECT
  id, platform, account_name, external_account_id, auth_mode, credentials_enc,
  token_expires_at, config_json, active, last_verified_at, last_error,
  created_by, created_at, updated_at, profile_type, brand_name
FROM cms_social_accounts;

DROP TABLE cms_social_deliveries;
DROP TABLE cms_social_accounts;
ALTER TABLE cms_social_accounts_new RENAME TO cms_social_accounts;

CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON cms_social_accounts(platform, active);
CREATE INDEX IF NOT EXISTS idx_social_accounts_profile ON cms_social_accounts(profile_type, active);

CREATE TABLE cms_social_deliveries (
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

INSERT INTO cms_social_deliveries (
  id, post_id, account_id, platform, status, external_post_id, external_post_url,
  error_message, attempt_count, published_at, updated_at
)
SELECT
  id, post_id, account_id, platform, status, external_post_id, external_post_url,
  error_message, attempt_count, published_at, updated_at
FROM cms_social_deliveries_backup;

DROP TABLE cms_social_deliveries_backup;
