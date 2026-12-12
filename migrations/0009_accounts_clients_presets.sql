-- Migration: 0009_accounts_clients_presets.sql
-- Adds saved Clients directory, Multi-Bank Receiving Accounts, customizable Dropdown Presets
-- (HSN/SAC codes, units, tax rates, currencies, payment modes, terms & notes),
-- and default billable service catalog entries so Accounts UI works via dropdowns out-of-the-box.

CREATE TABLE IF NOT EXISTS cms_billing_clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  pan TEXT NOT NULL DEFAULT '',
  state_name TEXT NOT NULL DEFAULT 'Uttar Pradesh',
  state_code TEXT NOT NULL DEFAULT '09',
  place_of_supply TEXT NOT NULL DEFAULT 'Uttar Pradesh (09)',
  billing_address TEXT NOT NULL DEFAULT '',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'system',
  updated_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_billing_clients_name ON cms_billing_clients(company, name);

CREATE TABLE IF NOT EXISTS cms_billing_bank_accounts (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  ifsc_code TEXT NOT NULL DEFAULT '',
  branch_name TEXT NOT NULL DEFAULT '',
  swift_code TEXT NOT NULL DEFAULT '',
  upi_id TEXT NOT NULL DEFAULT '',
  account_type TEXT NOT NULL DEFAULT 'Savings Account',
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
  created_by TEXT NOT NULL DEFAULT 'system',
  updated_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO cms_billing_bank_accounts (
  id, label, account_holder_name, bank_name, account_number, ifsc_code,
  branch_name, swift_code, upi_id, account_type, is_default, created_by, updated_by
) VALUES (
  'bank-default-icici',
  'Tushar Rai · ICICI Bank (••••1377)',
  'Tushar Rai',
  'ICICI Bank',
  '125801501377',
  'ICIC0006959',
  'Lucknow - Central Academy',
  '',
  '',
  'Savings Account',
  1,
  'system',
  'system'
);

CREATE TABLE IF NOT EXISTS cms_billing_presets (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN (
    'hsn', 'unit', 'tax_rate', 'currency', 'payment_mode', 'terms_template', 'note_template', 'account_type'
  )),
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  meta_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(meta_json)),
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(category, value)
);
CREATE INDEX IF NOT EXISTS idx_billing_presets_cat ON cms_billing_presets(category, label);

-- Standard HSN / SAC Codes for IT, Consulting, Marketing & Hardware
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('hsn-998314', 'hsn', '998314 — IT Design & Software Development', '998314'),
  ('hsn-998313', 'hsn', '998313 — IT Consulting & Advisory', '998313'),
  ('hsn-998315', 'hsn', '998315 — Cloud Hosting & Infrastructure', '998315'),
  ('hsn-998316', 'hsn', '998316 — System Management & Support Retainer', '998316'),
  ('hsn-998319', 'hsn', '998319 — Other Information Technology Services', '998319'),
  ('hsn-998311', 'hsn', '998311 — Management & Strategy Consulting', '998311'),
  ('hsn-998361', 'hsn', '998361 — Digital Marketing & SEO Services', '998361'),
  ('hsn-998391', 'hsn', '998391 — UI/UX & Brand Design Services', '998391'),
  ('hsn-999293', 'hsn', '999293 — Corporate AI Training & Workshops', '999293'),
  ('hsn-8523', 'hsn', '8523 — Packaged Software / SaaS License', '8523');

-- Standard Billing Units
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('unit-project', 'unit', 'Project', 'Project'),
  ('unit-month', 'unit', 'Month (Retainer)', 'Month'),
  ('unit-hour', 'unit', 'Hour', 'Hour'),
  ('unit-day', 'unit', 'Day', 'Day'),
  ('unit-sprint', 'unit', 'Sprint', 'Sprint'),
  ('unit-milestone', 'unit', 'Milestone', 'Milestone'),
  ('unit-license', 'unit', 'License', 'License'),
  ('unit-user', 'unit', 'User / Seat', 'User');

-- Standard Tax Rates
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('tax-18', 'tax_rate', '18% GST (Standard Services)', '18'),
  ('tax-0', 'tax_rate', '0% (Exempt / Export / LUT)', '0'),
  ('tax-5', 'tax_rate', '5% GST', '5'),
  ('tax-12', 'tax_rate', '12% GST', '12'),
  ('tax-28', 'tax_rate', '28% GST', '28');

-- Currencies
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('ccy-inr', 'currency', 'INR (₹) — Indian Rupee', 'INR'),
  ('ccy-usd', 'currency', 'USD ($) — US Dollar', 'USD'),
  ('ccy-eur', 'currency', 'EUR (€) — Euro', 'EUR'),
  ('ccy-gbp', 'currency', 'GBP (£) — British Pound', 'GBP'),
  ('ccy-aed', 'currency', 'AED (د.إ) — UAE Dirham', 'AED'),
  ('ccy-sgd', 'currency', 'SGD (S$) — Singapore Dollar', 'SGD');

-- Account Types
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('at-savings', 'account_type', 'Savings Account', 'Savings Account'),
  ('at-current', 'account_type', 'Current Account', 'Current Account'),
  ('at-eefc', 'account_type', 'EEFC / Export Account', 'EEFC Account');

-- Payment Modes
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('pm-upi', 'payment_mode', 'UPI', 'UPI'),
  ('pm-neft', 'payment_mode', 'NEFT', 'NEFT'),
  ('pm-rtgs', 'payment_mode', 'RTGS', 'RTGS'),
  ('pm-imps', 'payment_mode', 'IMPS', 'IMPS'),
  ('pm-icici', 'payment_mode', 'ICICI Bank Transfer', 'ICICI Bank Transfer'),
  ('pm-swift', 'payment_mode', 'SWIFT / International Wire', 'SWIFT'),
  ('pm-card', 'payment_mode', 'Payment Link / Card', 'Card');

-- Reusable Terms Templates
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('terms-standard-15', 'terms_template', 'Standard 15-Day Payment Terms', '1. Payment is due within 15 days of invoice date via NEFT/RTGS/IMPS, UPI, or Wire Transfer.\n2. Please mention the Invoice / PI Number in the payment reference.\n3. All disputes are subject to Lucknow jurisdiction.'),
  ('terms-50-50', 'terms_template', '50% Advance / 50% Delivery', '1. 50% advance payment upon Proforma Invoice approval to initiate sprint.\n2. Balance 50% due prior to production deployment and final handover.\n3. Quote valid for 15 days from issue date.'),
  ('terms-export-lut', 'terms_template', 'International Export / Wire Transfer', '1. Supply meant for export without payment of IGST under LUT.\n2. Remit funds via SWIFT Wire / ACH mentioning the Invoice Number.\n3. Bank intermediary fees, if any, to be borne by the remitter.');

-- Reusable Client Note Templates
INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('note-kickoff', 'note_template', 'Sprint Kickoff Appreciation', 'Thank you for partnering with Trai Inc. Share payment confirmation on support@traiinc.com to initiate kickoff.'),
  ('note-retainer', 'note_template', 'Monthly Engineering Retainer', 'Monthly engineering retainer covering architecture, development, QA, and cloud operations.');

-- Pre-seed core Trai Inc billable services (idempotent)
INSERT OR IGNORE INTO cms_billing_catalog (id, name, description, hsn_code, unit, default_rate, currency, tax_rate, active) VALUES
  ('cat-ai-agent', 'AI Agent & Workflow Automation', 'Custom autonomous AI agents, LLM orchestration, and workflow automation', '998314', 'Project', 75000, 'INR', 18, 1),
  ('cat-web-saas', 'Custom Web & SaaS Platform Engineering', 'Full-stack web application design, API architecture, and cloud deployment', '998314', 'Project', 100000, 'INR', 18, 1),
  ('cat-mobile-app', 'Mobile App Development (iOS & Android)', 'Cross-platform or native mobile application build and store release', '998314', 'Project', 120000, 'INR', 18, 1),
  ('cat-devops-cloud', 'Cloud Architecture & DevOps Setup', 'CI/CD pipelines, Cloudflare/AWS infrastructure, monitoring, and security hardening', '998315', 'Project', 45000, 'INR', 18, 1),
  ('cat-cto-retainer', 'Fractional CTO & Technical Advisory', 'Architecture review, sprint leadership, and technical advisory retainer', '998313', 'Month', 60000, 'INR', 18, 1),
  ('cat-seo-growth', 'Technical SEO & Performance Engineering', 'Core Web Vitals optimization, schema markup, and CMS growth engineering', '998361', 'Month', 30000, 'INR', 18, 1);
