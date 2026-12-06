-- Migration: 0006_rbac_roles.sql
-- Expand cms_members.role CHECK constraint to include 'social_manager' alongside
-- 'owner', 'admin', 'editor', 'seo_manager', 'viewer', while preserving all existing members and sessions.

PRAGMA defer_foreign_keys = ON;

CREATE TABLE cms_sessions_backup AS
SELECT id, email, token_hash, expires_at, created_at, last_seen_at, user_agent, ip_address FROM cms_sessions;

CREATE TABLE cms_members_new (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('owner','admin','editor','social_manager','seo_manager','viewer')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  password_hash TEXT,
  password_updated_at TEXT
);

INSERT INTO cms_members_new (email, role, active, created_at, updated_at, password_hash, password_updated_at)
SELECT email, role, active, created_at, updated_at, password_hash, password_updated_at FROM cms_members;

DROP TABLE cms_sessions;
DROP TABLE cms_members;
ALTER TABLE cms_members_new RENAME TO cms_members;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cms_members_single_owner
ON cms_members(role)
WHERE role = 'owner';

CREATE TABLE cms_sessions (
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

INSERT INTO cms_sessions (id, email, token_hash, expires_at, created_at, last_seen_at, user_agent, ip_address)
SELECT id, email, token_hash, expires_at, created_at, last_seen_at, user_agent, ip_address FROM cms_sessions_backup;

DROP TABLE cms_sessions_backup;
