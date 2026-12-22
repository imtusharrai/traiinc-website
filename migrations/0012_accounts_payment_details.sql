-- Migration: 0012_accounts_payment_details.sql
-- Adds structured payment_date and payment_mode columns to cms_invoices
-- so payment receipts carry exact transaction date, mode, and reference/UTR
-- across Proforma Invoices and converted Tax / Sales Invoices.

ALTER TABLE cms_invoices ADD COLUMN payment_date TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_invoices ADD COLUMN payment_mode TEXT NOT NULL DEFAULT '';
