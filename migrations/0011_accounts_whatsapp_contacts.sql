-- Migration: 0011_accounts_whatsapp_contacts.sql
-- Adds Client Contact Person Name & WhatsApp Number to clients and invoices,
-- whatsapp_sent_at tracking on invoices, and optional Meta WhatsApp Business Cloud API
-- settings on the billing profile for automated PDF delivery.

ALTER TABLE cms_billing_clients ADD COLUMN contact_person TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_billing_clients ADD COLUMN whatsapp_number TEXT NOT NULL DEFAULT '';

ALTER TABLE cms_invoices ADD COLUMN client_contact_person TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_invoices ADD COLUMN client_whatsapp TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_invoices ADD COLUMN whatsapp_sent_at TEXT;

ALTER TABLE cms_billing_profiles ADD COLUMN whatsapp_phone_number_id TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_billing_profiles ADD COLUMN whatsapp_business_number TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_billing_profiles ADD COLUMN whatsapp_access_token_enc TEXT NOT NULL DEFAULT '';
