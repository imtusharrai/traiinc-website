-- Migration: 0005_social_profiles.sql
-- Support managing both Founder personal profile channels and Company brand profile channels
-- within the same Social Media Scheduler.

ALTER TABLE cms_social_accounts ADD COLUMN profile_type TEXT NOT NULL DEFAULT 'company' CHECK (profile_type IN ('company', 'founder'));
ALTER TABLE cms_social_accounts ADD COLUMN brand_name TEXT NOT NULL DEFAULT 'Trai Inc';

CREATE INDEX IF NOT EXISTS idx_social_accounts_profile ON cms_social_accounts(profile_type, active);

ALTER TABLE cms_social_posts ADD COLUMN profile_scope TEXT NOT NULL DEFAULT 'company' CHECK (profile_scope IN ('company', 'founder', 'both'));
CREATE INDEX IF NOT EXISTS idx_social_posts_profile ON cms_social_posts(profile_scope, status);
