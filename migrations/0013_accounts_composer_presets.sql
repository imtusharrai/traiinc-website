-- Migration: 0013_accounts_composer_presets.sql
-- Adds rich customizable dropdown presets for PI & Invoice creation and Payment Recording:
-- Mode/Terms of Payment, Buyer's Order / PO No., Dispatched Through, Destination, Place of Supply,
-- Reference No., Consignee State, Line Scope Presets, Discount %, plus expanded Payment Modes & Terms/Notes.

CREATE TABLE IF NOT EXISTS cms_billing_composer_presets (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN (
    'dispatch_payment_mode', 'buyer_order_preset', 'dispatched_through',
    'destination', 'place_of_supply', 'ref_no_preset', 'consignee_state_preset',
    'scope_preset', 'discount_preset'
  )),
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  meta_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(meta_json)),
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(category, value)
);
CREATE INDEX IF NOT EXISTS idx_composer_presets_cat ON cms_billing_composer_presets(category, label);

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('dpm-bank-transfer', 'dispatch_payment_mode', 'Bank Transfer (NEFT / RTGS / UPI)', 'Bank Transfer (NEFT / RTGS / UPI)'),
  ('dpm-against-pi', 'dispatch_payment_mode', 'Against PI (NEFT / RTGS / UPI)', 'Against PI (NEFT / RTGS / UPI)'),
  ('dpm-100-adv', 'dispatch_payment_mode', 'Against PI (100% Advance)', 'Against PI (100% Advance)'),
  ('dpm-po-100-adv', 'dispatch_payment_mode', '100% Advance with Purchase Order', '100% Advance with Purchase Order'),
  ('dpm-50-50', 'dispatch_payment_mode', '50% Advance / 50% on Delivery', '50% Advance / 50% on Delivery'),
  ('dpm-40-40-20', 'dispatch_payment_mode', '40% Advance / 40% UAT / 20% Go-Live', '40% Advance / 40% UAT / 20% Go-Live'),
  ('dpm-30-40-30', 'dispatch_payment_mode', '30% Advance / 40% Dispatch / 30% Commissioning', '30% Advance / 40% Dispatch / 30% Commissioning'),
  ('dpm-milestone', 'dispatch_payment_mode', 'Milestone Linked (Custom Milestones)', 'Milestone Linked (Custom Milestones)'),
  ('dpm-due-receipt', 'dispatch_payment_mode', 'Due on Receipt', 'Due on Receipt'),
  ('dpm-net7', 'dispatch_payment_mode', 'Net 7 Days (Bank Transfer)', 'Net 7 Days (Bank Transfer)'),
  ('dpm-net15', 'dispatch_payment_mode', 'Net 15 Days (Bank Transfer)', 'Net 15 Days (Bank Transfer)'),
  ('dpm-net30', 'dispatch_payment_mode', 'Net 30 Days (Corporate PO)', 'Net 30 Days (Corporate PO)'),
  ('dpm-net45', 'dispatch_payment_mode', 'Net 45 Days (Enterprise / Govt PO)', 'Net 45 Days (Enterprise / Govt PO)'),
  ('dpm-net60', 'dispatch_payment_mode', 'Net 60 Days', 'Net 60 Days'),
  ('dpm-monthly-adv', 'dispatch_payment_mode', 'Monthly Advance (Retainer by 5th)', 'Monthly Advance (Retainer by 5th)'),
  ('dpm-quarterly-adv', 'dispatch_payment_mode', 'Quarterly Advance', 'Quarterly Advance'),
  ('dpm-annual-adv', 'dispatch_payment_mode', 'Annual Subscription Advance', 'Annual Subscription Advance'),
  ('dpm-upi', 'dispatch_payment_mode', 'UPI / Instant Payment', 'UPI / Instant Payment'),
  ('dpm-gateway', 'dispatch_payment_mode', 'Payment Gateway / Card / Link', 'Payment Gateway / Card / Link'),
  ('dpm-cheque', 'dispatch_payment_mode', 'Cheque / Demand Draft Payable at Lucknow', 'Cheque / Demand Draft Payable at Lucknow'),
  ('dpm-gem-pfms', 'dispatch_payment_mode', 'GeM / PFMS / Treasury Transfer', 'GeM / PFMS / Treasury Transfer'),
  ('dpm-lc', 'dispatch_payment_mode', 'Letter of Credit (LC)', 'Letter of Credit (LC)'),
  ('dpm-swift', 'dispatch_payment_mode', 'International Wire / SWIFT (Advance)', 'International Wire / SWIFT (Advance)');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('bop-verbal-rfq', 'buyer_order_preset', 'Verbal / RFQ', 'Verbal / RFQ'),
  ('bop-against-pi', 'buyer_order_preset', 'Against PI', 'Against PI'),
  ('bop-email-wo', 'buyer_order_preset', 'Email Approval / Work Order', 'Email Approval / Work Order'),
  ('bop-wa-confirm', 'buyer_order_preset', 'WhatsApp Confirmation', 'WhatsApp Confirmation'),
  ('bop-sow', 'buyer_order_preset', 'Signed Proposal / SOW', 'Signed Proposal / SOW'),
  ('bop-gem-tender', 'buyer_order_preset', 'GeM / Government Tender PO', 'GeM / Government Tender PO'),
  ('bop-l1-loa', 'buyer_order_preset', 'L1 Tender Award / LOA', 'L1 Tender Award / LOA'),
  ('bop-rate-contract', 'buyer_order_preset', 'Rate Contract / Empanelment', 'Rate Contract / Empanelment'),
  ('bop-amc', 'buyer_order_preset', 'Annual Maintenance Contract (AMC)', 'Annual Maintenance Contract (AMC)'),
  ('bop-retainer', 'buyer_order_preset', 'Retainer Agreement', 'Retainer Agreement'),
  ('bop-direct', 'buyer_order_preset', 'Direct Online / Subscription Order', 'Direct Online / Subscription Order');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('dt-courier', 'dispatched_through', 'Courier / Transporter', 'Courier / Transporter'),
  ('dt-courier-cloud', 'dispatched_through', 'Courier & Cloud Provisioning', 'Courier & Cloud Provisioning'),
  ('dt-cloud-digital', 'dispatched_through', 'Cloud Provision & Digital Delivery', 'Cloud Provision & Digital Delivery'),
  ('dt-email-portal', 'dispatched_through', 'Digital Delivery / Email & Portal', 'Digital Delivery / Email & Portal'),
  ('dt-onsite', 'dispatched_through', 'On-Site Commissioning & Handover', 'On-Site Commissioning & Handover'),
  ('dt-ssh-deploy', 'dispatched_through', 'Remote Server Deployment & SSH', 'Remote Server Deployment & SSH'),
  ('dt-bluedart', 'dispatched_through', 'BlueDart Air Express', 'BlueDart Air Express'),
  ('dt-dtdc', 'dispatched_through', 'DTDC Courier', 'DTDC Courier'),
  ('dt-delhivery', 'dispatched_through', 'Delhivery Surface / Air', 'Delhivery Surface / Air'),
  ('dt-speedpost', 'dispatched_through', 'Speed Post (India Post)', 'Speed Post (India Post)'),
  ('dt-lr', 'dispatched_through', 'Transport / Lorry Receipt (LR)', 'Transport / Lorry Receipt (LR)'),
  ('dt-pickup', 'dispatched_through', 'Self Pickup / Ex-Works Lucknow', 'Self Pickup / Ex-Works Lucknow'),
  ('dt-na-service', 'dispatched_through', 'Not Applicable (Pure Service)', 'Not Applicable (Pure Service)');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('dest-lucknow', 'destination', 'Lucknow, Uttar Pradesh', 'Lucknow, Uttar Pradesh'),
  ('dest-kanpur', 'destination', 'Kanpur, Uttar Pradesh', 'Kanpur, Uttar Pradesh'),
  ('dest-varanasi', 'destination', 'Varanasi, Uttar Pradesh', 'Varanasi, Uttar Pradesh'),
  ('dest-prayagraj', 'destination', 'Prayagraj, Uttar Pradesh', 'Prayagraj, Uttar Pradesh'),
  ('dest-noida', 'destination', 'Noida / Greater Noida, UP', 'Noida / Greater Noida, UP'),
  ('dest-delhi', 'destination', 'Delhi NCR', 'Delhi NCR'),
  ('dest-gurugram', 'destination', 'Gurugram, Haryana', 'Gurugram, Haryana'),
  ('dest-bengaluru', 'destination', 'Bengaluru, Karnataka', 'Bengaluru, Karnataka'),
  ('dest-mumbai', 'destination', 'Mumbai, Maharashtra', 'Mumbai, Maharashtra'),
  ('dest-pune', 'destination', 'Pune, Maharashtra', 'Pune, Maharashtra'),
  ('dest-hyderabad', 'destination', 'Hyderabad, Telangana', 'Hyderabad, Telangana'),
  ('dest-chennai', 'destination', 'Chennai, Tamil Nadu', 'Chennai, Tamil Nadu'),
  ('dest-ahmedabad', 'destination', 'Ahmedabad, Gujarat', 'Ahmedabad, Gujarat'),
  ('dest-jaipur', 'destination', 'Jaipur, Rajasthan', 'Jaipur, Rajasthan'),
  ('dest-dehradun', 'destination', 'Dehradun, Uttarakhand', 'Dehradun, Uttarakhand'),
  ('dest-chamoli', 'destination', 'Chamoli, Uttarakhand', 'Chamoli, Uttarakhand'),
  ('dest-bhopal', 'destination', 'Bhopal, Madhya Pradesh', 'Bhopal, Madhya Pradesh'),
  ('dest-patna', 'destination', 'Patna, Bihar', 'Patna, Bihar'),
  ('dest-kolkata', 'destination', 'Kolkata, West Bengal', 'Kolkata, West Bengal'),
  ('dest-pan-india', 'destination', 'Pan India / Remote Delivery', 'Pan India / Remote Delivery'),
  ('dest-export', 'destination', 'International / Export', 'International / Export');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('ref-direct', 'ref_no_preset', 'Direct Order (No Prior Reference)', 'Direct Order'),
  ('ref-tender', 'ref_no_preset', 'Against Tender / RFP', 'Against Tender / RFP'),
  ('ref-rate-contract', 'ref_no_preset', 'Against Annual Rate Contract', 'Against Annual Rate Contract');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('scope-sitc', 'scope_preset', 'SITC — Supply, Installation, Testing & Commissioning', 'Supply, Installation, Testing & Commissioning (SITC) with 12 months warranty'),
  ('scope-telemetry-amc', 'scope_preset', 'Remote Monitoring & Cloud Telemetry Subscription', '12 months cloud telemetry portal, real-time alerts, API & historian access'),
  ('scope-solar-scada', 'scope_preset', 'Solar SCADA / MFM / Weather Station Integration', 'Modbus/RS-485 integration, data logger configuration & SLDC/portal sync'),
  ('scope-software-dev', 'scope_preset', 'Full-Stack Software Engineering & QA Delivery', 'Requirements, UI/UX, backend API engineering, testing & production deployment'),
  ('scope-ai-agent', 'scope_preset', 'AI Agent & Workflow Automation Build', 'LLM workflow orchestration, webhook/API connectors & production monitoring'),
  ('scope-devops', 'scope_preset', 'Cloud Architecture, Security & DevOps Setup', 'Cloudflare/AWS provisioning, CI/CD pipelines, SSL & zero-downtime deployment'),
  ('scope-freight', 'scope_preset', 'Packaging, Freight & Transit Insurance', 'Insured courier/transport handling to destination site');

INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value) VALUES
  ('disc-0', 'discount_preset', '0%', '0'),
  ('disc-2', 'discount_preset', '2%', '2'),
  ('disc-5', 'discount_preset', '5%', '5'),
  ('disc-10', 'discount_preset', '10%', '10'),
  ('disc-12', 'discount_preset', '12%', '12'),
  ('disc-15', 'discount_preset', '15%', '15'),
  ('disc-20', 'discount_preset', '20%', '20'),
  ('disc-25', 'discount_preset', '25%', '25'),
  ('disc-50', 'discount_preset', '50%', '50');

INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value) VALUES
  ('pm-bank-transfer', 'payment_mode', 'Bank Transfer', 'Bank Transfer'),
  ('pm-gpay', 'payment_mode', 'Google Pay (GPay)', 'Google Pay (GPay)'),
  ('pm-phonepe', 'payment_mode', 'PhonePe', 'PhonePe'),
  ('pm-paytm', 'payment_mode', 'Paytm UPI', 'Paytm UPI'),
  ('pm-cheque', 'payment_mode', 'Cheque / Demand Draft', 'Cheque / Demand Draft'),
  ('pm-cash', 'payment_mode', 'Cash', 'Cash'),
  ('pm-razorpay', 'payment_mode', 'Razorpay / Payment Gateway', 'Razorpay / Payment Gateway'),
  ('pm-wise', 'payment_mode', 'Wise / Payoneer', 'Wise / Payoneer'),
  ('pm-tds-adj', 'payment_mode', 'TDS / Credit Adjustment', 'TDS / Credit Adjustment'),
  ('at-odcc', 'account_type', 'Overdraft / CC Account', 'Overdraft Account'),
  ('terms-pi-validity', 'terms_template', 'Proforma Invoice Validity (15 Days)', '1. This Proforma Invoice is valid for 15 days from issue date.' || char(10) || '2. Tax Invoice with GSTIN and HSN/SAC codes will be issued upon payment realization.' || char(10) || '3. All disputes are subject to Lucknow jurisdiction.'),
  ('terms-100-hw', 'terms_template', '100% Advance — Hardware & IoT Supply', '1. 100% advance payment prior to material dispatch.' || char(10) || '2. Standard 12-month OEM replacement/repair warranty against manufacturing defects.' || char(10) || '3. Dispatch within 3–5 business days of payment confirmation. Subject to Lucknow jurisdiction.'),
  ('terms-solar-sitc', 'terms_template', 'Solar / Industrial Telemetry SITC Terms', '1. Payment: 50% advance with PO, 40% upon material delivery, 10% on commissioning.' || char(10) || '2. Includes 12 months cloud remote monitoring portal & SIM/telemetry support.' || char(10) || '3. Site electrical readiness and 230V AC / CT tapping to be provided by client.'),
  ('terms-saas-amc', 'terms_template', 'SaaS / Cloud / Annual AMC Retainer', '1. Annual subscription / AMC payable in advance.' || char(10) || '2. Covers 99.5% cloud uptime SLA, security updates, and business-hours support.' || char(10) || '3. Disputes subject to Lucknow jurisdiction.'),
  ('note-pi-advance', 'note_template', 'Proforma Advance & Tax Invoice Note', 'Proforma Invoice issued for advance payment processing. GST Tax Invoice with HSN/SAC codes will follow on payment receipt.'),
  ('note-telemetry', 'note_template', 'Remote Monitoring & Hardware Dispatch', 'Includes pre-configured telemetry gateway, SIM/cloud onboarding, and remote commissioning support via support@traiinc.com.'),
  ('note-thankyou', 'note_template', 'Payment & UTR Confirmation Request', 'Thank you for your business with Trai Inc Services! Kindly share UTR / payment confirmation on hello@traiinc.com or +91 79054 95478.');

UPDATE cms_billing_profiles
SET default_terms = replace(default_terms, '\n', char(10))
WHERE default_terms LIKE '%\n%';

UPDATE cms_billing_presets
SET value = replace(value, '\n', char(10))
WHERE category IN ('terms_template', 'note_template') AND value LIKE '%\n%';
