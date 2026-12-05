-- Migration: 0003_password_auth.sql
-- Replace Cloudflare Access Email OTP with first-party Email + Password authentication,
-- revocable D1-backed sessions, and login brute-force rate limiting.

ALTER TABLE cms_members ADD COLUMN password_hash TEXT;
ALTER TABLE cms_members ADD COLUMN password_updated_at TEXT;

CREATE TABLE IF NOT EXISTS cms_sessions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES cms_members(email) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  user_agent TEXT NOT NULL DEFAULT '',
  ip_address TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_cms_sessions_email ON cms_sessions(email);
CREATE INDEX IF NOT EXISTS idx_cms_sessions_expires ON cms_sessions(expires_at);

CREATE TABLE IF NOT EXISTS cms_login_attempts (
  attempt_key TEXT PRIMARY KEY,
  fail_count INTEGER NOT NULL DEFAULT 0,
  first_failed_at TEXT NOT NULL DEFAULT (datetime('now')),
  locked_until TEXT
);
