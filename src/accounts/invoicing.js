/**
 * src/accounts/invoicing.js
 *
 * Accounts & Billing Admin API module:
 * - Business & Bank Account profile (ICICI / Tushar Rai pre-seeded + editable)
 * - Services & HSN/SAC Catalog (manual + one-click sync from Website CMS services)
 * - Proforma Invoices (PI — strictly NO HSN codes), Tax Invoices (with HSN), and Sales Invoices (with HSN)
 * - Sequential document numbering, server-side GST calculation, and PI -> Tax/Sales conversion
 */

import { hasCapability } from "../rbac.js";
import { encryptCredentials, decryptCredentials } from "../social/crypto.js";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

export const ACCOUNTS_API_VERSION = "2026.12.2";
export const VALID_DOC_TYPES = new Set(["proforma_invoice", "tax_invoice", "sales_invoice"]);
export const VALID_TAX_MODES = new Set(["none", "cgst_sgst", "igst"]);
export const VALID_INVOICE_STATUSES = new Set([
  "draft", "issued", "sent", "partially_paid", "paid", "overdue", "cancelled", "converted"
]);

const DOC_TYPE_CONFIG = {
  proforma_invoice: { prefixCol: "pi_prefix", seqCol: "next_pi_seq", defaultPrefix: "PI-TRAI-", showHsn: false },
  tax_invoice: { prefixCol: "tax_invoice_prefix", seqCol: "next_tax_seq", defaultPrefix: "TI-TRAI-", showHsn: true },
  sales_invoice: { prefixCol: "sales_invoice_prefix", seqCol: "next_sales_seq", defaultPrefix: "SI-TRAI-", showHsn: true }
};

const EXTRA_HSN_PRESETS = [
  { id: "hsn-999612", category: "hsn", label: "999612 — Motion Video & Animation Production", value: "999612" },
  { id: "hsn-998399", category: "hsn", label: "998399 — Other Professional & Content Services", value: "998399" },
  { id: "hsn-8517", category: "hsn", label: "8517 — IoT Gateways, SD-WAN Routers & SIP Bridges", value: "8517" },
  { id: "hsn-9025", category: "hsn", label: "9025 — Cold-Chain Temperature & Humidity Sensors", value: "9025" },
  { id: "hsn-9030", category: "hsn", label: "9030 — Smart 3-Phase Energy, DG & Solar Meters", value: "9030" },
  { id: "hsn-9027", category: "hsn", label: "9027 — Cleanroom IAQ & Air Quality Analyzers", value: "9027" },
  { id: "hsn-9031", category: "hsn", label: "9031 — AgriTech Soil & Telemetry Instruments", value: "9031" },
  { id: "hsn-8526", category: "hsn", label: "8526 — GPS Fleet Trackers & Telemetry Receivers", value: "8526" },
  { id: "hsn-8471", category: "hsn", label: "8471 — Edge AI Compute Boxes & Security Bastions", value: "8471" },
  { id: "hsn-8543", category: "hsn", label: "8543 — Biometric Attendance & Smart Access Terminals", value: "8543" },
  { id: "hsn-8470", category: "hsn", label: "8470 — Smart Retail POS & Thermal Billing Terminals", value: "8470" },
  { id: "hsn-9015", category: "hsn", label: "9015 — Solar Weather & Meteorological Monitoring Stations", value: "9015" },
  { id: "hsn-85371000", category: "hsn", label: "85371000 — DG-PV Sync Controllers & Switchgear Panels", value: "85371000" },
  { id: "hsn-85363000", category: "hsn", label: "85363000 — Surge Protection Devices (Line / RS-485 SPD)", value: "85363000" },
  { id: "hsn-90283010", category: "hsn", label: "90283010 — Multifunction Energy Meters (MFM) & CTs", value: "90283010" },
  { id: "hsn-996812", category: "hsn", label: "996812 — Shipping, Freight & Courier Handling", value: "996812" }
];

const TRAI_FULL_CATALOG_ITEMS = [
  { id: "cat-ai-agent", cmsSlug: "ai-automation", name: "AI Agent & Workflow Automation", description: "Custom autonomous AI agents, LLM orchestration, and workflow automation", hsn: "998314", unit: "Project", rate: 75000, taxRate: 18 },
  { id: "cat-web-saas", cmsSlug: "web-development", name: "Custom Web & SaaS Platform Engineering", description: "Full-stack web application design, API architecture, and cloud deployment", hsn: "998314", unit: "Project", rate: 100000, taxRate: 18 },
  { id: "cat-mobile-app", cmsSlug: "mobile-apps", name: "Mobile App Development (iOS & Android)", description: "Cross-platform or native mobile application build and store release", hsn: "998314", unit: "Project", rate: 120000, taxRate: 18 },
  { id: "cat-devops-cloud", cmsSlug: "cloud-devops", name: "Cloud Architecture & DevOps Setup", description: "CI/CD pipelines, Cloudflare/AWS infrastructure, monitoring, and security hardening", hsn: "998315", unit: "Project", rate: 45000, taxRate: 18 },
  { id: "cat-cto-retainer", cmsSlug: null, name: "Fractional CTO & Technical Advisory", description: "Architecture review, sprint leadership, and technical advisory retainer", hsn: "998313", unit: "Month", rate: 60000, taxRate: 18 },
  { id: "cat-seo-growth", cmsSlug: null, name: "Technical SEO & Performance Engineering", description: "Core Web Vitals optimization, schema markup, and CMS growth engineering", hsn: "998361", unit: "Month", rate: 30000, taxRate: 18 },
  { id: "cat-custom-software", cmsSlug: "custom-software", name: "Custom Software & API Systems", description: "Bespoke enterprise software, microservices APIs, and legacy system integration", hsn: "998314", unit: "Project", rate: 90000, taxRate: 18 },
  { id: "cat-ecommerce", cmsSlug: "ecommerce-development", name: "E-Commerce Storefront Engineering", description: "High-converting Shopify, WooCommerce, or headless commerce storefronts and payments", hsn: "998314", unit: "Project", rate: 65000, taxRate: 18 },
  { id: "cat-wordpress-cms", cmsSlug: "wordpress-cms-development", name: "WordPress & Headless CMS Development", description: "Custom WordPress themes, plugins, edge caching, and scalable editorial CMS builds", hsn: "998314", unit: "Project", rate: 40000, taxRate: 18 },
  { id: "cat-flutter-app", cmsSlug: "flutter-app-development", name: "Cross-Platform App Development (Flutter)", description: "Single-codebase iOS and Android Flutter mobile apps with native performance", hsn: "998314", unit: "Project", rate: 110000, taxRate: 18 },
  { id: "cat-app-store", cmsSlug: null, name: "App Store Publishing & Compliance Setup", description: "Apple App Store and Google Play release management, guideline compliance, and review approvals", hsn: "998319", unit: "Project", rate: 20000, taxRate: 18 },
  { id: "cat-desktop-apps", cmsSlug: null, name: "Desktop Application Engineering", description: "Cross-platform macOS, Windows, and Linux desktop software and local integrations", hsn: "998314", unit: "Project", rate: 85000, taxRate: 18 },
  { id: "cat-workflow-automation", cmsSlug: "workflow-automation", name: "Business Workflow & API Automation", description: "End-to-end CRM, ERP, WhatsApp, and SaaS workflow automation pipelines", hsn: "998314", unit: "Project", rate: 45000, taxRate: 18 },
  { id: "cat-ai-voice-agents", cmsSlug: null, name: "AI Voice & Customer Support Agents", description: "Conversational AI voice bots, RAG knowledge bases, and 24/7 customer support automation", hsn: "998314", unit: "Project", rate: 65000, taxRate: 18 },
  { id: "cat-lead-gen", cmsSlug: "lead-gen-scraping", name: "Lead Generation & Data Extraction Automation", description: "Automated B2B lead enrichment, web data pipelines, and CRM sync bots", hsn: "998319", unit: "Project", rate: 40000, taxRate: 18 },
  { id: "cat-data-analytics", cmsSlug: "data-analytics", name: "Data Analytics, BI & ETL Pipelines", description: "Executive BI dashboards, data warehousing, ETL pipelines, and predictive reporting", hsn: "998314", unit: "Project", rate: 60000, taxRate: 18 },
  { id: "cat-enterprise-erp", cmsSlug: "enterprise-platforms", name: "Enterprise Platforms, ERP & HRMS Systems", description: "Unified ERP workflows, HR/workforce portals, inventory, and role-based operations software", hsn: "998314", unit: "Project", rate: 150000, taxRate: 18 },
  { id: "cat-custom-crm", cmsSlug: "custom-crm-development", name: "Custom CRM Development & Implementation", description: "Bespoke multi-pipeline CRM, lead scoring, billing sync, and full data ownership", hsn: "998314", unit: "Project", rate: 85000, taxRate: 18 },
  { id: "cat-cybersecurity", cmsSlug: "cybersecurity", name: "Cybersecurity Audit & Zero-Trust Hardening", description: "VAPT security audits, OWASP/Cloudflare zero-trust hardening, and compliance readiness", hsn: "998313", unit: "Project", rate: 50000, taxRate: 18 },
  { id: "cat-digital-marketing", cmsSlug: "digital-marketing", name: "Digital Marketing & Paid Growth Retainer", description: "Performance ads (Google/Meta/LinkedIn), funnel CRO, retention automation, and ROI tracking", hsn: "998361", unit: "Month", rate: 40000, taxRate: 18 },
  { id: "cat-ui-ux-design", cmsSlug: "ui-ux-design", name: "UI/UX Product & Brand Identity Design", description: "Wireframes, high-fidelity Figma design systems, conversion UX, and brand identity", hsn: "998391", unit: "Project", rate: 45000, taxRate: 18 },
  { id: "cat-motion-video", cmsSlug: "motion-video", name: "Motion Graphics & Product Explainer Video", description: "2D/3D product explainers, UI walkthrough animations, and launch videos", hsn: "999612", unit: "Project", rate: 35000, taxRate: 18 },
  { id: "cat-ai-content", cmsSlug: "content-creation", name: "AI Content Creation & Creative Production", description: "Multi-channel AI copywriting, social creatives, audio/video assets, and editorial workflows", hsn: "998399", unit: "Month", rate: 25000, taxRate: 18 },
  { id: "cat-sre-retainer", cmsSlug: null, name: "Managed Cloud & SRE Support Retainer", description: "24/7 uptime monitoring, CI/CD maintenance, observability, and SLA engineering support", hsn: "998316", unit: "Month", rate: 35000, taxRate: 18 },
  { id: "cat-remote-monitoring", cmsSlug: "remote-monitoring", name: "Remote Monitoring Systems & 24/7 Telemetry", description: "Multi-site IoT, cold-chain, energy, NVR/CCTV, fleet, and server monitoring across all business verticals", hsn: "998316", unit: "Month", rate: 35000, taxRate: 18 },
  { id: "cat-solar-rms", cmsSlug: "solar-remote-monitoring", name: "Solar RMS, Nodal API & Tender Telemetry AMC", description: "PM-KUSUM, MNRE & DISCOM solar remote monitoring software, inverter SCADA integration, and 5-year cloud AMC", hsn: "998316", unit: "Project", rate: 45000, taxRate: 18 },
  { id: "prod-pulse-gx", cmsSlug: null, name: "TRAI Pulse-GX Industrial IoT Gateway", description: "RS-485/Modbus/OPC-UA to MQTT/4G LTE DIN-rail edge gateway with offline ring buffer", hsn: "8517", unit: "Project", rate: 14500, taxRate: 18 },
  { id: "prod-solarlog-4g", cmsSlug: null, name: "TRAI SolarLog-4G RMS Tender Data Logger", description: "PM-KUSUM/MNRE 4G + RS-485 solar inverter data logger with 90-day offline buffer and DISCOM API push", hsn: "8517", unit: "Project", rate: 13500, taxRate: 18 },
  { id: "prod-wms-station", cmsSlug: null, name: "TRAI MetStation Solar Weather Kit (WMS)", description: "Solar GHI/POA pyranometer, module/ambient PT100 sensors & RS-485 anemometer for tender PR% audits", hsn: "9015", unit: "Project", rate: 34000, taxRate: 18 },
  { id: "prod-zeroexport", cmsSlug: null, name: "TRAI ZeroExport DG-PV Reverse Power Controller", description: "Sub-second inverter curtailment controller for rooftop zero-export and DG-PV synchronization", hsn: "9030", unit: "Project", rate: 22000, taxRate: 18 },
  { id: "prod-coldguard", cmsSlug: null, name: "TRAI ColdGuard LoRaWAN Temp & Humidity Node", description: "Wireless -40C to +85C cold-chain and pharma WHO-GDP compliance sensor", hsn: "9025", unit: "Project", rate: 6800, taxRate: 18 },
  { id: "prod-wattsense", cmsSlug: null, name: "TRAI WattSense 3-Phase Smart Energy & DG Meter", description: "CT-clamp 3-phase power quality, solar net generation, and DG runtime analyzer", hsn: "9030", unit: "Project", rate: 9500, taxRate: 18 },
  { id: "prod-enviroair", cmsSlug: null, name: "TRAI EnviroAir IAQ & Cleanroom Compliance Sensor", description: "CO2, PM2.5, VOC, humidity, and cleanroom differential pressure monitor", hsn: "9027", unit: "Project", rate: 11200, taxRate: 18 },
  { id: "prod-agroprobe", cmsSlug: null, name: "TRAI AgroProbe Soil & Pump Telemetry Kit", description: "IP68 solar soil NPK/moisture probe with remote 3-phase irrigation pump relay", hsn: "9031", unit: "Project", rate: 12500, taxRate: 18 },
  { id: "prod-fleettrack", cmsSlug: null, name: "TRAI FleetTrack 4G CAN-Bus & Cold-Van GPS Tracker", description: "4G LTE vehicle telemetry with BLE cargo bay temp tags and geofencing", hsn: "8526", unit: "Project", rate: 4900, taxRate: 18 },
  { id: "prod-watchtower", cmsSlug: null, name: "TRAI Watchtower SD-WAN & Heartbeat Router", description: "Dual-WAN + 4G failover router with local ONVIF NVR/CCTV and POS probe", hsn: "8517", unit: "Project", rate: 16500, taxRate: 18 },
  { id: "prod-sensevision", cmsSlug: null, name: "TRAI SenseVision AI Edge NVR Box", description: "On-premise GPU/NPU edge AI appliance for PPE detection, ANPR gates, and footfall analytics", hsn: "8471", unit: "Project", rate: 38000, taxRate: 18 },
  { id: "prod-bioaccess", cmsSlug: null, name: "TRAI BioAccess Cloud Attendance & Access Terminal", description: "AI face/fingerprint/RFID biometric terminal synced live with HRMS & ERP", hsn: "8543", unit: "Project", rate: 12900, taxRate: 18 },
  { id: "prod-retailpos", cmsSlug: null, name: "TRAI RetailPOS Smart Countertop & Thermal Kit", description: "Dual-display Android POS billing terminal with 80mm thermal printer & QR display", hsn: "8470", unit: "Project", rate: 19500, taxRate: 18 },
  { id: "prod-voicebox", cmsSlug: null, name: "TRAI VoiceBox Edge SIP / AI Telephony Bridge", description: "4G/GSM & PRI-to-SIP bridge connecting office telephony to TRAI AI Voice Agents", hsn: "8517", unit: "Project", rate: 15000, taxRate: 18 },
  { id: "prod-cloudvault", cmsSlug: null, name: "TRAI CloudVault Zero-Trust Security Kit", description: "WireGuard/Cloudflare Tunnel hardware bastion paired with 5x FIDO2 MFA keys", hsn: "8471", unit: "Project", rate: 18000, taxRate: 18 }
];

const TRAI_CMS_SLUG_MAP = Object.fromEntries(
  TRAI_FULL_CATALOG_ITEMS.filter(item => item.cmsSlug).map(item => [item.cmsSlug, item])
);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

function cleanStr(val, maxLen = 500) {
  return String(val ?? "").trim().slice(0, maxLen);
}

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatIsoToDmy(iso) {
  const m = String(iso || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return cleanStr(iso, 40);
  const idx = parseInt(m[2], 10) - 1;
  return `${m[3]}-${MONTH_ABBR[idx] || m[2]}-${m[1]}`;
}

async function parseBody(request, maxBytes = 524288) {
  try {
    const text = await request.text();
    if (text.length > maxBytes) return { error: json({ error: "Payload too large" }, 413) };
    if (!text.trim()) return { data: {} };
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: json({ error: "JSON body must be an object" }, 400) };
    }
    return { data };
  } catch {
    return { error: json({ error: "Invalid JSON body" }, 400) };
  }
}

function normalizeWhatsAppDigits(raw) {
  let digits = String(raw || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 8 || digits.length > 15) return "";
  return digits;
}

function serializeBillingProfile(profile) {
  if (!profile) return null;
  const { whatsapp_access_token_enc: tokenEnc, ...safe } = profile;
  return {
    ...safe,
    whatsapp_phone_number_id: cleanStr(profile.whatsapp_phone_number_id, 64),
    whatsapp_business_number: cleanStr(profile.whatsapp_business_number, 32),
    whatsapp_configured: Boolean(tokenEnc && cleanStr(profile.whatsapp_phone_number_id, 64))
  };
}

let contactSchemaEnsured = false;
const COMPOSER_PRESET_CATEGORIES = new Set([
  "dispatch_payment_mode",
  "buyer_order_preset",
  "dispatched_through",
  "destination",
  "place_of_supply",
  "ref_no_preset",
  "consignee_state_preset",
  "scope_preset",
  "discount_preset"
]);

const COMPOSER_DEFAULT_PRESETS = [
  ["dpm-bank-transfer", "dispatch_payment_mode", "Bank Transfer (NEFT / RTGS / UPI)", "Bank Transfer (NEFT / RTGS / UPI)"],
  ["dpm-against-pi", "dispatch_payment_mode", "Against PI (NEFT / RTGS / UPI)", "Against PI (NEFT / RTGS / UPI)"],
  ["dpm-100-adv", "dispatch_payment_mode", "Against PI (100% Advance)", "Against PI (100% Advance)"],
  ["dpm-po-100-adv", "dispatch_payment_mode", "100% Advance with Purchase Order", "100% Advance with Purchase Order"],
  ["dpm-50-50", "dispatch_payment_mode", "50% Advance / 50% on Delivery", "50% Advance / 50% on Delivery"],
  ["dpm-40-40-20", "dispatch_payment_mode", "40% Advance / 40% UAT / 20% Go-Live", "40% Advance / 40% UAT / 20% Go-Live"],
  ["dpm-30-40-30", "dispatch_payment_mode", "30% Advance / 40% Dispatch / 30% Commissioning", "30% Advance / 40% Dispatch / 30% Commissioning"],
  ["dpm-milestone", "dispatch_payment_mode", "Milestone Linked (Custom Milestones)", "Milestone Linked (Custom Milestones)"],
  ["dpm-due-receipt", "dispatch_payment_mode", "Due on Receipt", "Due on Receipt"],
  ["dpm-net7", "dispatch_payment_mode", "Net 7 Days (Bank Transfer)", "Net 7 Days (Bank Transfer)"],
  ["dpm-net15", "dispatch_payment_mode", "Net 15 Days (Bank Transfer)", "Net 15 Days (Bank Transfer)"],
  ["dpm-net30", "dispatch_payment_mode", "Net 30 Days (Corporate PO)", "Net 30 Days (Corporate PO)"],
  ["dpm-net45", "dispatch_payment_mode", "Net 45 Days (Enterprise / Govt PO)", "Net 45 Days (Enterprise / Govt PO)"],
  ["dpm-net60", "dispatch_payment_mode", "Net 60 Days", "Net 60 Days"],
  ["dpm-monthly-adv", "dispatch_payment_mode", "Monthly Advance (Retainer by 5th)", "Monthly Advance (Retainer by 5th)"],
  ["dpm-quarterly-adv", "dispatch_payment_mode", "Quarterly Advance", "Quarterly Advance"],
  ["dpm-annual-adv", "dispatch_payment_mode", "Annual Subscription Advance", "Annual Subscription Advance"],
  ["dpm-upi", "dispatch_payment_mode", "UPI / Instant Payment", "UPI / Instant Payment"],
  ["dpm-gateway", "dispatch_payment_mode", "Payment Gateway / Card / Link", "Payment Gateway / Card / Link"],
  ["dpm-cheque", "dispatch_payment_mode", "Cheque / Demand Draft Payable at Lucknow", "Cheque / Demand Draft Payable at Lucknow"],
  ["dpm-gem-pfms", "dispatch_payment_mode", "GeM / PFMS / Treasury Transfer", "GeM / PFMS / Treasury Transfer"],
  ["dpm-lc", "dispatch_payment_mode", "Letter of Credit (LC)", "Letter of Credit (LC)"],
  ["dpm-swift", "dispatch_payment_mode", "International Wire / SWIFT (Advance)", "International Wire / SWIFT (Advance)"],
  ["bop-verbal-rfq", "buyer_order_preset", "Verbal / RFQ", "Verbal / RFQ"],
  ["bop-against-pi", "buyer_order_preset", "Against PI", "Against PI"],
  ["bop-email-wo", "buyer_order_preset", "Email Approval / Work Order", "Email Approval / Work Order"],
  ["bop-wa-confirm", "buyer_order_preset", "WhatsApp Confirmation", "WhatsApp Confirmation"],
  ["bop-sow", "buyer_order_preset", "Signed Proposal / SOW", "Signed Proposal / SOW"],
  ["bop-gem-tender", "buyer_order_preset", "GeM / Government Tender PO", "GeM / Government Tender PO"],
  ["bop-l1-loa", "buyer_order_preset", "L1 Tender Award / LOA", "L1 Tender Award / LOA"],
  ["bop-rate-contract", "buyer_order_preset", "Rate Contract / Empanelment", "Rate Contract / Empanelment"],
  ["bop-amc", "buyer_order_preset", "Annual Maintenance Contract (AMC)", "Annual Maintenance Contract (AMC)"],
  ["bop-retainer", "buyer_order_preset", "Retainer Agreement", "Retainer Agreement"],
  ["bop-direct", "buyer_order_preset", "Direct Online / Subscription Order", "Direct Online / Subscription Order"],
  ["dt-courier", "dispatched_through", "Courier / Transporter", "Courier / Transporter"],
  ["dt-courier-cloud", "dispatched_through", "Courier & Cloud Provisioning", "Courier & Cloud Provisioning"],
  ["dt-cloud-digital", "dispatched_through", "Cloud Provision & Digital Delivery", "Cloud Provision & Digital Delivery"],
  ["dt-email-portal", "dispatched_through", "Digital Delivery / Email & Portal", "Digital Delivery / Email & Portal"],
  ["dt-onsite", "dispatched_through", "On-Site Commissioning & Handover", "On-Site Commissioning & Handover"],
  ["dt-ssh-deploy", "dispatched_through", "Remote Server Deployment & SSH", "Remote Server Deployment & SSH"],
  ["dt-bluedart", "dispatched_through", "BlueDart Air Express", "BlueDart Air Express"],
  ["dt-dtdc", "dispatched_through", "DTDC Courier", "DTDC Courier"],
  ["dt-delhivery", "dispatched_through", "Delhivery Surface / Air", "Delhivery Surface / Air"],
  ["dt-speedpost", "dispatched_through", "Speed Post (India Post)", "Speed Post (India Post)"],
  ["dt-lr", "dispatched_through", "Transport / Lorry Receipt (LR)", "Transport / Lorry Receipt (LR)"],
  ["dt-pickup", "dispatched_through", "Self Pickup / Ex-Works Lucknow", "Self Pickup / Ex-Works Lucknow"],
  ["dt-na-service", "dispatched_through", "Not Applicable (Pure Service)", "Not Applicable (Pure Service)"],
  ["dest-lucknow", "destination", "Lucknow, Uttar Pradesh", "Lucknow, Uttar Pradesh"],
  ["dest-kanpur", "destination", "Kanpur, Uttar Pradesh", "Kanpur, Uttar Pradesh"],
  ["dest-varanasi", "destination", "Varanasi, Uttar Pradesh", "Varanasi, Uttar Pradesh"],
  ["dest-prayagraj", "destination", "Prayagraj, Uttar Pradesh", "Prayagraj, Uttar Pradesh"],
  ["dest-noida", "destination", "Noida / Greater Noida, UP", "Noida / Greater Noida, UP"],
  ["dest-delhi", "destination", "Delhi NCR", "Delhi NCR"],
  ["dest-gurugram", "destination", "Gurugram, Haryana", "Gurugram, Haryana"],
  ["dest-bengaluru", "destination", "Bengaluru, Karnataka", "Bengaluru, Karnataka"],
  ["dest-mumbai", "destination", "Mumbai, Maharashtra", "Mumbai, Maharashtra"],
  ["dest-pune", "destination", "Pune, Maharashtra", "Pune, Maharashtra"],
  ["dest-hyderabad", "destination", "Hyderabad, Telangana", "Hyderabad, Telangana"],
  ["dest-chennai", "destination", "Chennai, Tamil Nadu", "Chennai, Tamil Nadu"],
  ["dest-ahmedabad", "destination", "Ahmedabad, Gujarat", "Ahmedabad, Gujarat"],
  ["dest-jaipur", "destination", "Jaipur, Rajasthan", "Jaipur, Rajasthan"],
  ["dest-dehradun", "destination", "Dehradun, Uttarakhand", "Dehradun, Uttarakhand"],
  ["dest-chamoli", "destination", "Chamoli, Uttarakhand", "Chamoli, Uttarakhand"],
  ["dest-bhopal", "destination", "Bhopal, Madhya Pradesh", "Bhopal, Madhya Pradesh"],
  ["dest-patna", "destination", "Patna, Bihar", "Patna, Bihar"],
  ["dest-kolkata", "destination", "Kolkata, West Bengal", "Kolkata, West Bengal"],
  ["dest-pan-india", "destination", "Pan India / Remote Delivery", "Pan India / Remote Delivery"],
  ["dest-export", "destination", "International / Export", "International / Export"],
  ["ref-direct", "ref_no_preset", "Direct Order (No Prior Reference)", "Direct Order"],
  ["ref-tender", "ref_no_preset", "Against Tender / RFP", "Against Tender / RFP"],
  ["ref-rate-contract", "ref_no_preset", "Against Annual Rate Contract", "Against Annual Rate Contract"],
  ["scope-sitc", "scope_preset", "SITC — Supply, Installation, Testing & Commissioning", "Supply, Installation, Testing & Commissioning (SITC) with 12 months warranty"],
  ["scope-telemetry-amc", "scope_preset", "Remote Monitoring & Cloud Telemetry Subscription", "12 months cloud telemetry portal, real-time alerts, API & historian access"],
  ["scope-solar-scada", "scope_preset", "Solar SCADA / MFM / Weather Station Integration", "Modbus/RS-485 integration, data logger configuration & SLDC/portal sync"],
  ["scope-software-dev", "scope_preset", "Full-Stack Software Engineering & QA Delivery", "Requirements, UI/UX, backend API engineering, testing & production deployment"],
  ["scope-ai-agent", "scope_preset", "AI Agent & Workflow Automation Build", "LLM workflow orchestration, webhook/API connectors & production monitoring"],
  ["scope-devops", "scope_preset", "Cloud Architecture, Security & DevOps Setup", "Cloudflare/AWS provisioning, CI/CD pipelines, SSL & zero-downtime deployment"],
  ["scope-freight", "scope_preset", "Packaging, Freight & Transit Insurance", "Insured courier/transport handling to destination site"],
  ["disc-0", "discount_preset", "0%", "0"],
  ["disc-2", "discount_preset", "2%", "2"],
  ["disc-5", "discount_preset", "5%", "5"],
  ["disc-10", "discount_preset", "10%", "10"],
  ["disc-12", "discount_preset", "12%", "12"],
  ["disc-15", "discount_preset", "15%", "15"],
  ["disc-20", "discount_preset", "20%", "20"],
  ["disc-25", "discount_preset", "25%", "25"],
  ["disc-50", "discount_preset", "50%", "50"]
];

const EXTRA_BASE_PRESETS = [
  ["pm-bank-transfer", "payment_mode", "Bank Transfer", "Bank Transfer"],
  ["pm-gpay", "payment_mode", "Google Pay (GPay)", "Google Pay (GPay)"],
  ["pm-phonepe", "payment_mode", "PhonePe", "PhonePe"],
  ["pm-paytm", "payment_mode", "Paytm UPI", "Paytm UPI"],
  ["pm-cheque", "payment_mode", "Cheque / Demand Draft", "Cheque / Demand Draft"],
  ["pm-cash", "payment_mode", "Cash", "Cash"],
  ["pm-razorpay", "payment_mode", "Razorpay / Payment Gateway", "Razorpay / Payment Gateway"],
  ["pm-wise", "payment_mode", "Wise / Payoneer", "Wise / Payoneer"],
  ["pm-tds-adj", "payment_mode", "TDS / Credit Adjustment", "TDS / Credit Adjustment"],
  ["at-odcc", "account_type", "Overdraft / CC Account", "Overdraft Account"],
  ["terms-pi-validity", "terms_template", "Proforma Invoice Validity (15 Days)", "1. This Proforma Invoice is valid for 15 days from issue date.\n2. Tax Invoice with GSTIN and HSN/SAC codes will be issued upon payment realization.\n3. All disputes are subject to Lucknow jurisdiction."],
  ["terms-100-hw", "terms_template", "100% Advance — Hardware & IoT Supply", "1. 100% advance payment prior to material dispatch.\n2. Standard 12-month OEM replacement/repair warranty against manufacturing defects.\n3. Dispatch within 3–5 business days of payment confirmation. Subject to Lucknow jurisdiction."],
  ["terms-solar-sitc", "terms_template", "Solar / Industrial Telemetry SITC Terms", "1. Payment: 50% advance with PO, 40% upon material delivery, 10% on commissioning.\n2. Includes 12 months cloud remote monitoring portal & SIM/telemetry support.\n3. Site electrical readiness and 230V AC / CT tapping to be provided by client."],
  ["terms-saas-amc", "terms_template", "SaaS / Cloud / Annual AMC Retainer", "1. Annual subscription / AMC payable in advance.\n2. Covers 99.5% cloud uptime SLA, security updates, and business-hours support.\n3. Disputes subject to Lucknow jurisdiction."],
  ["note-pi-advance", "note_template", "Proforma Advance & Tax Invoice Note", "Proforma Invoice issued for advance payment processing. GST Tax Invoice with HSN/SAC codes will follow on payment receipt."],
  ["note-telemetry", "note_template", "Remote Monitoring & Hardware Dispatch", "Includes pre-configured telemetry gateway, SIM/cloud onboarding, and remote commissioning support via support@traiinc.com."],
  ["note-thankyou", "note_template", "Payment & UTR Confirmation Request", "Thank you for your business with Trai Inc Services! Kindly share UTR / payment confirmation on hello@traiinc.com or +91 79054 95478."]
];

let contactSchemaPromise = null;
async function ensureAccountsContactSchema(env) {
  if (contactSchemaEnsured && env?.ENVIRONMENT !== "test") return;
  if (contactSchemaPromise && env?.ENVIRONMENT !== "test") return await contactSchemaPromise;

  const runCheck = async () => {
    const checks = [
      { table: "cms_billing_clients", col: "contact_person", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_billing_clients", col: "whatsapp_number", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_invoices", col: "client_contact_person", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_invoices", col: "client_whatsapp", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_invoices", col: "whatsapp_sent_at", def: "TEXT" },
      { table: "cms_invoices", col: "payment_date", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_invoices", col: "payment_mode", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_billing_profiles", col: "whatsapp_phone_number_id", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_billing_profiles", col: "whatsapp_business_number", def: "TEXT NOT NULL DEFAULT ''" },
      { table: "cms_billing_profiles", col: "whatsapp_access_token_enc", def: "TEXT NOT NULL DEFAULT ''" }
    ];
    const tableCols = new Map();
    for (const c of checks) {
      if (!tableCols.has(c.table)) {
        const { results = [] } = await env.DB.prepare(`PRAGMA table_info(${c.table})`).all();
        tableCols.set(c.table, new Set(results.map(r => r.name)));
      }
      if (!tableCols.get(c.table).has(c.col)) {
        try {
          await env.DB.prepare(`ALTER TABLE ${c.table} ADD COLUMN ${c.col} ${c.def}`).run();
        } catch (err) {
          if (!/duplicate column/i.test(String(err?.message || err))) throw err;
        }
        tableCols.get(c.table).add(c.col);
      }
    }

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS cms_billing_composer_presets (
         id TEXT PRIMARY KEY,
         category TEXT NOT NULL,
         label TEXT NOT NULL,
         value TEXT NOT NULL,
         meta_json TEXT NOT NULL DEFAULT '{}',
         created_by TEXT NOT NULL DEFAULT 'system',
         created_at TEXT NOT NULL DEFAULT (datetime('now')),
         UNIQUE(category, value)
       )`
    ).run();
    const composerSeedKey = "accounts.composer_presets_version";
    const composerMarker = await env.DB.prepare(
      "SELECT value_json FROM cms_settings WHERE setting_key = ?"
    ).bind(composerSeedKey).first();
    if (!composerMarker || composerMarker.value_json !== '"v2"') {
      for (const [id, category, label, value] of COMPOSER_DEFAULT_PRESETS) {
        await env.DB.prepare(
          "INSERT OR IGNORE INTO cms_billing_composer_presets (id, category, label, value, created_by) VALUES (?, ?, ?, ?, 'system')"
        ).bind(id, category, label, value).run();
      }
      for (const [id, category, label, value] of EXTRA_BASE_PRESETS) {
        await env.DB.prepare(
          "INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value, created_by) VALUES (?, ?, ?, ?, 'system')"
        ).bind(id, category, label, value).run();
      }
      await env.DB.prepare(
        "UPDATE cms_billing_profiles SET default_terms = replace(default_terms, '\\n', char(10)) WHERE default_terms LIKE '%\\n%'"
      ).run();
      await env.DB.prepare(
        "UPDATE cms_billing_presets SET value = replace(value, '\\n', char(10)) WHERE category IN ('terms_template', 'note_template') AND value LIKE '%\\n%'"
      ).run();
      await env.DB.prepare(
        `INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at)
         VALUES (?, '"v2"', 'system', datetime('now'))
         ON CONFLICT(setting_key) DO UPDATE SET value_json = '"v2"', updated_at = datetime('now')`
      ).bind(composerSeedKey).run();
    }

    contactSchemaEnsured = true;
  };

  if (env?.ENVIRONMENT === "test") {
    await runCheck();
    return;
  }
  contactSchemaPromise = runCheck().finally(() => { contactSchemaPromise = null; });
  await contactSchemaPromise;
}

export async function ensureDefaultBillingProfile(env) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO cms_billing_profiles (
       id, business_name, legal_name, gstin, pan, state_name, state_code, address, email, phone, website,
       account_holder_name, bank_name, account_number, ifsc_code, branch_name, swift_code, upi_id, account_type,
       pi_prefix, tax_invoice_prefix, sales_invoice_prefix
     ) VALUES (
       'default', 'Trai Inc Services', 'Trai Inc Services', '09AVRPR6144G1ZZ', 'AVRPR6144G', 'Uttar Pradesh', '09',
       'B-42, Rajeev Nagar, Kalyanpur, Lucknow - 226022, Uttar Pradesh, India',
       'hello@traiinc.com', '+91 79054 95478', 'https://traiinc.com',
       'Tushar Rai', 'ICICI Bank', '125801501377', 'ICIC0006959', 'Lucknow - Central Academy', '', '', 'Savings Account',
       'PI-TRAI-', 'TI-TRAI-', 'SI-TRAI-'
     )`
  ).run();

  const syncKey = "accounts.profile_sync_version";
  const marker = await env.DB.prepare(
    "SELECT value_json FROM cms_settings WHERE setting_key = ?"
  ).bind(syncKey).first();

  if (!marker || marker.value_json !== '"2026-12-21.2"') {
    await env.DB.prepare(
      `UPDATE cms_billing_profiles SET
         business_name = CASE WHEN business_name IN ('', 'Trai Inc') THEN 'Trai Inc Services' ELSE business_name END,
         legal_name = CASE WHEN legal_name IN ('', 'Trai Inc') THEN 'Trai Inc Services' ELSE legal_name END,
         gstin = CASE WHEN gstin = '' THEN '09AVRPR6144G1ZZ' ELSE gstin END,
         pan = CASE WHEN pan = '' THEN 'AVRPR6144G' ELSE pan END,
         address = CASE WHEN address = '' OR address LIKE '%DLF MyPad%' THEN 'B-42, Rajeev Nagar, Kalyanpur, Lucknow - 226022, Uttar Pradesh, India' ELSE address END,
         email = CASE WHEN email IN ('', 'support@traiinc.com') THEN 'hello@traiinc.com' ELSE email END,
         pi_prefix = CASE WHEN pi_prefix IN ('', 'PI-') THEN 'PI-TRAI-' ELSE pi_prefix END,
         tax_invoice_prefix = CASE WHEN tax_invoice_prefix IN ('', 'TI-') THEN 'TI-TRAI-' ELSE tax_invoice_prefix END,
         sales_invoice_prefix = CASE WHEN sales_invoice_prefix IN ('', 'SI-') THEN 'SI-TRAI-' ELSE sales_invoice_prefix END,
         updated_at = datetime('now')
       WHERE id = 'default'`
    ).run();

    await env.DB.prepare(
      `INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at)
       VALUES (?, '"2026-12-21.2"', 'system', datetime('now'))
       ON CONFLICT(setting_key) DO UPDATE SET value_json = '"2026-12-21.2"', updated_at = datetime('now')`
    ).bind(syncKey).run();
  }

  return await env.DB.prepare("SELECT * FROM cms_billing_profiles WHERE id = 'default'").first();
}

async function ensureFullServiceCatalog(env) {
  const seedKey = "accounts.catalog_seed_version";
  const marker = await env.DB.prepare(
    "SELECT value_json FROM cms_settings WHERE setting_key = ?"
  ).bind(seedKey).first();
  if (marker && marker.value_json === '"v5"') return;

  for (const p of EXTRA_HSN_PRESETS) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO cms_billing_presets (id, category, label, value, created_by) VALUES (?, ?, ?, ?, 'system')"
    ).bind(p.id, p.category, p.label, p.value).run();
  }

  const profile = await ensureDefaultBillingProfile(env);
  const { results: existingCatalog = [] } = await env.DB.prepare(
    "SELECT id, source_entry_id, name FROM cms_billing_catalog"
  ).all();
  const { results: cmsServices = [] } = await env.DB.prepare(
    "SELECT id, slug FROM cms_entries WHERE content_type = 'service'"
  ).all();

  const existingIds = new Set(existingCatalog.map(c => c.id));
  const existingNames = new Set(existingCatalog.map(c => String(c.name || "").trim().toLowerCase()));
  const usedSourceIds = new Set(existingCatalog.map(c => c.source_entry_id).filter(Boolean));
  const slugToEntryId = new Map(cmsServices.map(s => [s.slug, s.id]));

  for (const item of TRAI_FULL_CATALOG_ITEMS) {
    const matchedEntryId = item.cmsSlug ? (slugToEntryId.get(item.cmsSlug) || null) : null;
    const linkEntryId = matchedEntryId && !usedSourceIds.has(matchedEntryId) ? matchedEntryId : null;

    if (!existingIds.has(item.id) && !existingNames.has(item.name.toLowerCase())) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO cms_billing_catalog
           (id, source_entry_id, name, description, hsn_code, unit, default_rate, currency, tax_rate, active, created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'system', 'system')`
      ).bind(
        item.id,
        linkEntryId,
        item.name,
        item.description,
        item.hsn,
        item.unit,
        item.rate,
        profile?.default_currency || "INR",
        item.taxRate
      ).run();
      if (linkEntryId) usedSourceIds.add(linkEntryId);
    } else if (linkEntryId) {
      await env.DB.prepare(
        "UPDATE cms_billing_catalog SET source_entry_id = ? WHERE (id = ? OR lower(name) = ?) AND source_entry_id IS NULL"
      ).bind(linkEntryId, item.id, item.name.toLowerCase()).run();
      usedSourceIds.add(linkEntryId);
    }
  }

  await env.DB.prepare(
    `INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at)
     VALUES (?, '"v5"', 'system', datetime('now'))
     ON CONFLICT(setting_key) DO UPDATE SET value_json = '"v5"', updated_at = datetime('now')`
  ).bind(seedKey).run();
}

export function computeInvoiceTotals(rawItems, opts = {}) {
  const docType = VALID_DOC_TYPES.has(opts.docType) ? opts.docType : "proforma_invoice";
  const showHsn = docType !== "proforma_invoice";
  const taxMode = VALID_TAX_MODES.has(opts.taxMode)
    ? opts.taxMode
    : (docType === "tax_invoice" ? "cgst_sgst" : "none");
  const defaultTaxRate = Math.min(100, Math.max(0, Number(opts.defaultTaxRate ?? 18) || 0));
  const catalogHsnMap = opts.catalogHsnMap || new Map();

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: "At least one service line item is required" };
  }
  if (rawItems.length > 50) {
    return { error: "Maximum 50 line items allowed per invoice" };
  }

  let subtotal = 0;
  let discountAmount = 0;
  let taxableAmount = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  const items = [];
  for (let i = 0; i < rawItems.length; i++) {
    const raw = rawItems[i];
    if (!raw || typeof raw !== "object") {
      return { error: `Line item ${i + 1} must be an object` };
    }
    const name = cleanStr(raw.name, 200);
    if (!name) {
      return { error: `Line item ${i + 1} requires a service/item name` };
    }
    const qty = Math.max(0, Number(raw.qty ?? 1));
    const rate = Math.max(0, Number(raw.rate ?? 0));
    if (!Number.isFinite(qty) || !Number.isFinite(rate)) {
      return { error: `Line item ${i + 1} has invalid quantity or rate` };
    }

    const gross = round2(qty * rate);
    const discountPct = Math.min(100, Math.max(0, Number(raw.discount_pct ?? 0) || 0));
    const lineDiscount = (raw.discount_amount !== undefined && raw.discount_amount !== "" && raw.discount_amount !== null)
      ? Math.min(gross, Math.max(0, round2(raw.discount_amount)))
      : round2(gross * (discountPct / 100));
    const lineTaxable = round2(gross - lineDiscount);
    const itemTaxRate = taxMode === "none"
      ? 0
      : Math.min(100, Math.max(0, Number(raw.tax_rate !== undefined && raw.tax_rate !== "" ? raw.tax_rate : defaultTaxRate) || 0));

    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    if (taxMode === "cgst_sgst") {
      cgst = round2(lineTaxable * (itemTaxRate / 200));
      sgst = round2(lineTaxable * (itemTaxRate / 200));
    } else if (taxMode === "igst") {
      igst = round2(lineTaxable * (itemTaxRate / 100));
    }
    const lineTotal = round2(lineTaxable + cgst + sgst + igst);

    const catalogId = cleanStr(raw.catalog_id, 64);
    const matchedCatalogHsn = (catalogId && catalogHsnMap.get(catalogId))
      || catalogHsnMap.get(name.toLowerCase())
      || "998314";
    // Proforma Invoices must never carry or expose HSN codes; Tax & Sales Invoices always include them.
    const resolvedHsn = showHsn ? cleanStr(raw.hsn_code || matchedCatalogHsn, 24) : "";

    items.push({
      catalog_id: catalogId,
      name,
      description: cleanStr(raw.description, 400),
      ...(showHsn ? { hsn_code: resolvedHsn } : {}),
      qty: round2(qty),
      unit: cleanStr(raw.unit || "Project", 40),
      rate: round2(rate),
      discount_pct: round2(discountPct),
      discount_amount: lineDiscount,
      taxable_amount: lineTaxable,
      tax_rate: round2(itemTaxRate),
      cgst,
      sgst,
      igst,
      total: lineTotal
    });

    subtotal = round2(subtotal + gross);
    discountAmount = round2(discountAmount + lineDiscount);
    taxableAmount = round2(taxableAmount + lineTaxable);
    cgstTotal = round2(cgstTotal + cgst);
    sgstTotal = round2(sgstTotal + sgst);
    igstTotal = round2(igstTotal + igst);
  }

  const taxTotal = round2(cgstTotal + sgstTotal + igstTotal);
  const rawGrand = round2(taxableAmount + taxTotal);
  const roundOff = opts.autoRoundOff ? round2(Math.round(rawGrand) - rawGrand) : round2(opts.roundOff || 0);
  const grandTotal = round2(rawGrand + roundOff);

  return {
    items,
    show_hsn: showHsn ? 1 : 0,
    tax_mode: taxMode,
    subtotal,
    discount_amount: discountAmount,
    taxable_amount: taxableAmount,
    cgst_total: cgstTotal,
    sgst_total: sgstTotal,
    igst_total: igstTotal,
    tax_total: taxTotal,
    round_off: roundOff,
    grand_total: grandTotal
  };
}

function cleanDispatchMeta(raw) {
  if (!raw || typeof raw !== "object") return undefined;
  const meta = {
    consignee_name: cleanStr(raw.consignee_name, 160),
    consignee_address: cleanStr(raw.consignee_address, 400),
    consignee_state: cleanStr(raw.consignee_state, 100),
    consignee_gstin: cleanStr(raw.consignee_gstin, 40).toUpperCase(),
    consignee_pan: cleanStr(raw.consignee_pan, 40).toUpperCase(),
    mode_of_payment: cleanStr(raw.mode_of_payment, 120),
    ref_no_date: cleanStr(raw.ref_no_date, 120),
    other_references: cleanStr(raw.other_references, 120),
    buyer_order_no: cleanStr(raw.buyer_order_no, 120),
    buyer_order_date: cleanStr(raw.buyer_order_date, 40),
    delivery_note: cleanStr(raw.delivery_note, 120),
    dispatch_doc_no: cleanStr(raw.dispatch_doc_no, 120),
    dispatched_through: cleanStr(raw.dispatched_through, 120),
    destination: cleanStr(raw.destination, 120),
    eway_bill_no: cleanStr(raw.eway_bill_no, 64),
    irn_no: cleanStr(raw.irn_no, 100),
    terms_of_delivery: cleanStr(raw.terms_of_delivery, 300)
  };
  return Object.values(meta).some(Boolean) ? meta : undefined;
}

function buildSellerSnapshot(profile, overrides = {}) {
  const dispatchMeta = cleanDispatchMeta(overrides.dispatch_meta || profile.dispatch_meta);
  const paymentHistory = Array.isArray(overrides.payment_history)
    ? overrides.payment_history
    : (Array.isArray(profile.payment_history) ? profile.payment_history : undefined);
  return {
    business_name: cleanStr(overrides.business_name ?? profile.business_name, 160),
    legal_name: cleanStr(overrides.legal_name ?? profile.legal_name, 160),
    gstin: cleanStr(overrides.gstin ?? profile.gstin, 40).toUpperCase(),
    pan: cleanStr(overrides.pan ?? profile.pan, 40).toUpperCase(),
    udyam_no: cleanStr(overrides.udyam_no ?? profile.udyam_no ?? "UDYAM-UP-50-0287902", 60),
    reg_no: cleanStr(overrides.reg_no ?? profile.reg_no ?? "UPSA28728526", 60),
    state_name: cleanStr(overrides.state_name ?? profile.state_name, 80),
    state_code: cleanStr(overrides.state_code ?? profile.state_code, 10),
    address: cleanStr(overrides.address ?? profile.address, 400),
    email: cleanStr(overrides.email ?? profile.email, 160),
    phone: cleanStr(overrides.phone ?? profile.phone, 60),
    website: cleanStr(overrides.website ?? profile.website, 200),
    ...(dispatchMeta ? { dispatch_meta: dispatchMeta } : {}),
    ...(paymentHistory && paymentHistory.length ? { payment_history: paymentHistory } : {})
  };
}

function buildBankSnapshot(profile, overrides = {}) {
  return {
    bank_account_id: cleanStr(overrides.id ?? overrides.bank_account_id ?? profile.bank_account_id ?? "", 64),
    account_holder_name: cleanStr(overrides.account_holder_name ?? profile.account_holder_name, 160),
    bank_name: cleanStr(overrides.bank_name ?? profile.bank_name, 120),
    account_number: cleanStr(overrides.account_number ?? profile.account_number, 60),
    ifsc_code: cleanStr(overrides.ifsc_code ?? profile.ifsc_code, 24).toUpperCase(),
    branch_name: cleanStr(overrides.branch_name ?? profile.branch_name, 160),
    swift_code: cleanStr(overrides.swift_code ?? profile.swift_code, 32).toUpperCase(),
    upi_id: cleanStr(overrides.upi_id ?? profile.upi_id, 120),
    account_type: cleanStr(overrides.account_type ?? profile.account_type, 80)
  };
}

async function resolveBankSnapshot(env, profile, bankAccountId, fallbackSource, overrides = {}) {
  if (bankAccountId) {
    const bankRow = await env.DB.prepare("SELECT * FROM cms_billing_bank_accounts WHERE id = ?").bind(bankAccountId).first();
    if (bankRow) {
      return buildBankSnapshot(bankRow, { ...overrides, bank_account_id: bankRow.id });
    }
  }
  return buildBankSnapshot(fallbackSource || profile, overrides);
}

async function maybeUpsertClientFromInvoice(env, member, b) {
  const name = cleanStr(b.client_name, 160);
  if (!name) return null;
  const company = cleanStr(b.client_company, 160);
  const email = cleanStr(b.client_email, 160);
  const existing = email
    ? await env.DB.prepare("SELECT id FROM cms_billing_clients WHERE lower(email) = lower(?) LIMIT 1").bind(email).first()
    : await env.DB.prepare("SELECT id FROM cms_billing_clients WHERE lower(name) = lower(?) AND lower(company) = lower(?) LIMIT 1").bind(name, company).first();

  if (existing) {
    await env.DB.prepare(
      `UPDATE cms_billing_clients SET
         contact_person = CASE WHEN ? != '' THEN ? ELSE contact_person END,
         phone = CASE WHEN ? != '' THEN ? ELSE phone END,
         whatsapp_number = CASE WHEN ? != '' THEN ? ELSE whatsapp_number END,
         gstin = CASE WHEN ? != '' THEN ? ELSE gstin END,
         state_name = CASE WHEN ? != '' THEN ? ELSE state_name END,
         state_code = CASE WHEN ? != '' THEN ? ELSE state_code END,
         place_of_supply = CASE WHEN ? != '' THEN ? ELSE place_of_supply END,
         billing_address = CASE WHEN ? != '' THEN ? ELSE billing_address END,
         default_currency = CASE WHEN ? != '' THEN ? ELSE default_currency END,
         updated_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).bind(
      cleanStr(b.client_contact_person, 160), cleanStr(b.client_contact_person, 160),
      cleanStr(b.client_phone, 60), cleanStr(b.client_phone, 60),
      cleanStr(b.client_whatsapp, 60), cleanStr(b.client_whatsapp, 60),
      cleanStr(b.client_gstin, 40).toUpperCase(), cleanStr(b.client_gstin, 40).toUpperCase(),
      cleanStr(b.client_state, 80), cleanStr(b.client_state, 80),
      cleanStr(b.client_state_code, 10), cleanStr(b.client_state_code, 10),
      cleanStr(b.place_of_supply, 120), cleanStr(b.place_of_supply, 120),
      cleanStr(b.billing_address, 500), cleanStr(b.billing_address, 500),
      cleanStr(b.currency, 10).toUpperCase(), cleanStr(b.currency, 10).toUpperCase(),
      member.email, existing.id
    ).run();
    return existing.id;
  }

  const newClientId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO cms_billing_clients
       (id, name, company, contact_person, email, phone, whatsapp_number, gstin, pan, state_name, state_code, place_of_supply, billing_address, default_currency, created_by, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    newClientId, name, company,
    cleanStr(b.client_contact_person, 160), email,
    cleanStr(b.client_phone, 60), cleanStr(b.client_whatsapp, 60),
    cleanStr(b.client_gstin, 40).toUpperCase(),
    cleanStr(b.client_pan, 40).toUpperCase(),
    cleanStr(b.client_state || "Uttar Pradesh", 80),
    cleanStr(b.client_state_code || "09", 10),
    cleanStr(b.place_of_supply, 120),
    cleanStr(b.billing_address, 500),
    cleanStr(b.currency || "INR", 10).toUpperCase(),
    member.email, member.email
  ).run();
  return newClientId;
}

function resolveDocNumberParts(profile, docType, issueDate = "") {
  const cfg = DOC_TYPE_CONFIG[docType] || DOC_TYPE_CONFIG.proforma_invoice;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanStr(issueDate, 20));
  let year, mmdd;
  if (dateMatch) {
    year = dateMatch[1];
    mmdd = `${dateMatch[2]}${dateMatch[3]}`;
  } else {
    const ist = new Date(Date.now() + 330 * 60 * 1000);
    year = String(ist.getUTCFullYear());
    mmdd = `${String(ist.getUTCMonth() + 1).padStart(2, "0")}${String(ist.getUTCDate()).padStart(2, "0")}`;
  }
  const prefix = cleanStr(profile[cfg.prefixCol] || cfg.defaultPrefix, 24) || cfg.defaultPrefix;
  return { cfg, prefix, dateStem: `${prefix}${year}-${mmdd}-` };
}

async function previewNextDocNumber(env, profile, docType, issueDate = "") {
  const { cfg, dateStem } = resolveDocNumberParts(profile, docType, issueDate);
  const { results = [] } = await env.DB.prepare(
    "SELECT doc_number FROM cms_invoices WHERE doc_number LIKE ?"
  ).bind(`${dateStem}%`).all();

  let maxOnDate = 0;
  for (const row of results) {
    const suffix = String(row.doc_number || "").slice(dateStem.length);
    if (/^\d+$/.test(suffix)) {
      maxOnDate = Math.max(maxOnDate, parseInt(suffix, 10) || 0);
    }
  }

  let seq = maxOnDate + 1;
  for (let attempts = 0; attempts < 50; attempts++) {
    const candidate = `${dateStem}${String(seq).padStart(2, "0")}`;
    const clash = await env.DB.prepare("SELECT id FROM cms_invoices WHERE doc_number = ?").bind(candidate).first();
    if (!clash) return { cfg, seq, candidate };
    seq++;
  }
  return { cfg, seq, candidate: `${dateStem}${crypto.randomUUID().slice(0, 4).toUpperCase()}` };
}

async function allocateDocNumber(env, profile, docType, issueDate = "") {
  const { cfg, seq, candidate } = await previewNextDocNumber(env, profile, docType, issueDate);
  await env.DB.prepare(
    `UPDATE cms_billing_profiles SET ${cfg.seqCol} = ?, updated_at = datetime('now') WHERE id = 'default'`
  ).bind(seq + 1).run();
  return candidate;
}

async function getCatalogHsnMap(env) {
  const { results = [] } = await env.DB.prepare("SELECT id, name, hsn_code FROM cms_billing_catalog").all();
  const map = new Map();
  for (const r of results) {
    if (r.id) map.set(r.id, r.hsn_code || "998314");
    if (r.name) map.set(String(r.name).toLowerCase(), r.hsn_code || "998314");
  }
  return map;
}

function serializeInvoice(row) {
  if (!row) return null;
  let items = [];
  let bankSnapshot = {};
  let sellerSnapshot = {};
  try { items = JSON.parse(row.items_json || "[]"); } catch {}
  try { bankSnapshot = JSON.parse(row.bank_snapshot_json || "{}"); } catch {}
  try { sellerSnapshot = JSON.parse(row.seller_snapshot_json || "{}"); } catch {}

  const showHsn = row.doc_type !== "proforma_invoice";
  const normalizedItems = Array.isArray(items)
    ? items.map(item => {
        if (!showHsn) {
          const { hsn_code: _omitted, ...rest } = item;
          return rest;
        }
        return { ...item, hsn_code: item.hsn_code || "998314" };
      })
    : [];

  return {
    id: row.id,
    doc_type: row.doc_type,
    doc_number: row.doc_number,
    status: row.status,
    source_pi_id: row.source_pi_id,
    issue_date: row.issue_date,
    due_date: row.due_date,
    supply_date: row.supply_date,
    client_name: row.client_name,
    client_company: row.client_company,
    client_contact_person: row.client_contact_person || "",
    client_email: row.client_email,
    client_phone: row.client_phone,
    client_whatsapp: row.client_whatsapp || "",
    client_gstin: row.client_gstin,
    client_pan: row.client_pan,
    client_state: row.client_state,
    client_state_code: row.client_state_code,
    billing_address: row.billing_address,
    place_of_supply: row.place_of_supply,
    currency: row.currency,
    tax_mode: row.tax_mode,
    show_hsn: showHsn,
    include_bank_details: Boolean(row.include_bank_details),
    items: normalizedItems,
    subtotal: Number(row.subtotal || 0),
    discount_amount: Number(row.discount_amount || 0),
    taxable_amount: Number(row.taxable_amount || 0),
    cgst_total: Number(row.cgst_total || 0),
    sgst_total: Number(row.sgst_total || 0),
    igst_total: Number(row.igst_total || 0),
    tax_total: Number(row.tax_total || 0),
    round_off: Number(row.round_off || 0),
    grand_total: Number(row.grand_total || 0),
    amount_paid: Number(row.amount_paid || 0),
    balance_due: round2(Math.max(0, Number(row.grand_total || 0) - Number(row.amount_paid || 0))),
    bank_snapshot: bankSnapshot,
    seller_snapshot: sellerSnapshot,
    notes: row.notes,
    terms: row.terms,
    payment_reference: row.payment_reference,
    payment_date: row.payment_date || "",
    payment_mode: row.payment_mode || "",
    payment_history: Array.isArray(sellerSnapshot.payment_history) ? sellerSnapshot.payment_history : [],
    whatsapp_sent_at: row.whatsapp_sent_at || null,
    paid_at: row.paid_at,
    created_by: row.created_by,
    updated_by: row.updated_by,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export async function handleAccountsAdminApi(request, env, ctx, member, audit) {
  if (!hasCapability(member.role, "accounts.read")) {
    return json({ error: "Forbidden: accounts.read permission required" }, 403);
  }

  await ensureAccountsContactSchema(env);

  const url = new URL(request.url);
  const subParts = url.pathname.replace(/^\/api\/admin\/v1\/accounts\/?/, "").split("/").filter(Boolean);
  const resource = subParts[0] || "";
  const id = subParts[1] || null;
  const action = subParts[2] || null;

  const canWrite = () => {
    if (!hasCapability(member.role, "accounts.write")) {
      return json({ error: "Forbidden: accounts.write permission required" }, 403);
    }
    return null;
  };

  // -------------------------------------------------------------------------
  // 1. Billing & Bank Profile (/api/admin/v1/accounts/profile)
  // -------------------------------------------------------------------------
  if (resource === "profile") {
    const profile = await ensureDefaultBillingProfile(env);
    if (request.method === "GET") {
      return json({ profile: serializeBillingProfile(profile) });
    }
    if (request.method === "PATCH") {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      let nextWaTokenEnc = profile.whatsapp_access_token_enc || "";
      if (b.clear_whatsapp_token) {
        nextWaTokenEnc = "";
      } else if (cleanStr(b.whatsapp_access_token, 1000)) {
        nextWaTokenEnc = await encryptCredentials(env, { access_token: cleanStr(b.whatsapp_access_token, 1000) });
      }

      const next = {
        business_name: cleanStr(b.business_name ?? profile.business_name, 160) || "Trai Inc Services",
        legal_name: cleanStr(b.legal_name ?? profile.legal_name, 160) || "Trai Inc Services",
        gstin: cleanStr(b.gstin ?? profile.gstin, 40).toUpperCase(),
        pan: cleanStr(b.pan ?? profile.pan, 40).toUpperCase(),
        state_name: cleanStr(b.state_name ?? profile.state_name, 80),
        state_code: cleanStr(b.state_code ?? profile.state_code, 10),
        address: cleanStr(b.address ?? profile.address, 400),
        email: cleanStr(b.email ?? profile.email, 160),
        phone: cleanStr(b.phone ?? profile.phone, 60),
        website: cleanStr(b.website ?? profile.website, 200),
        account_holder_name: cleanStr(b.account_holder_name ?? profile.account_holder_name, 160),
        bank_name: cleanStr(b.bank_name ?? profile.bank_name, 120),
        account_number: cleanStr(b.account_number ?? profile.account_number, 60),
        ifsc_code: cleanStr(b.ifsc_code ?? profile.ifsc_code, 24).toUpperCase(),
        branch_name: cleanStr(b.branch_name ?? profile.branch_name, 160),
        swift_code: cleanStr(b.swift_code ?? profile.swift_code, 32).toUpperCase(),
        upi_id: cleanStr(b.upi_id ?? profile.upi_id, 120),
        account_type: cleanStr(b.account_type ?? profile.account_type, 80) || "Savings Account",
        default_currency: cleanStr(b.default_currency ?? profile.default_currency, 10).toUpperCase() || "INR",
        default_tax_rate: Math.min(100, Math.max(0, Number(b.default_tax_rate ?? profile.default_tax_rate ?? 18) || 0)),
        pi_prefix: cleanStr(b.pi_prefix ?? profile.pi_prefix, 24) || "PI-TRAI-",
        tax_invoice_prefix: cleanStr(b.tax_invoice_prefix ?? profile.tax_invoice_prefix, 24) || "TI-TRAI-",
        sales_invoice_prefix: cleanStr(b.sales_invoice_prefix ?? profile.sales_invoice_prefix, 24) || "SI-TRAI-",
        next_pi_seq: Math.max(1, parseInt(b.next_pi_seq ?? profile.next_pi_seq ?? 1, 10) || 1),
        next_tax_seq: Math.max(1, parseInt(b.next_tax_seq ?? profile.next_tax_seq ?? 1, 10) || 1),
        next_sales_seq: Math.max(1, parseInt(b.next_sales_seq ?? profile.next_sales_seq ?? 1, 10) || 1),
        default_terms: cleanStr(b.default_terms ?? profile.default_terms, 2000),
        whatsapp_phone_number_id: cleanStr(b.whatsapp_phone_number_id ?? profile.whatsapp_phone_number_id, 64),
        whatsapp_business_number: cleanStr(b.whatsapp_business_number ?? profile.whatsapp_business_number, 32),
        whatsapp_access_token_enc: nextWaTokenEnc
      };

      await env.DB.prepare(
        `UPDATE cms_billing_profiles SET
           business_name = ?, legal_name = ?, gstin = ?, pan = ?, state_name = ?, state_code = ?,
           address = ?, email = ?, phone = ?, website = ?,
           account_holder_name = ?, bank_name = ?, account_number = ?, ifsc_code = ?,
           branch_name = ?, swift_code = ?, upi_id = ?, account_type = ?,
           default_currency = ?, default_tax_rate = ?,
           pi_prefix = ?, tax_invoice_prefix = ?, sales_invoice_prefix = ?,
           next_pi_seq = ?, next_tax_seq = ?, next_sales_seq = ?,
           default_terms = ?, whatsapp_phone_number_id = ?, whatsapp_business_number = ?, whatsapp_access_token_enc = ?,
           updated_by = ?, updated_at = datetime('now')
         WHERE id = 'default'`
      ).bind(
        next.business_name, next.legal_name, next.gstin, next.pan, next.state_name, next.state_code,
        next.address, next.email, next.phone, next.website,
        next.account_holder_name, next.bank_name, next.account_number, next.ifsc_code,
        next.branch_name, next.swift_code, next.upi_id, next.account_type,
        next.default_currency, next.default_tax_rate,
        next.pi_prefix, next.tax_invoice_prefix, next.sales_invoice_prefix,
        next.next_pi_seq, next.next_tax_seq, next.next_sales_seq,
        next.default_terms, next.whatsapp_phone_number_id, next.whatsapp_business_number, next.whatsapp_access_token_enc,
        member.email
      ).run();

      await audit(env, member, "accounts.profile.update", "billing_profile", "default", {
        account_holder_name: next.account_holder_name,
        ifsc_code: next.ifsc_code
      });

      const updated = await env.DB.prepare("SELECT * FROM cms_billing_profiles WHERE id = 'default'").first();
      await env.DB.prepare(
        `UPDATE cms_billing_bank_accounts SET
           account_holder_name = ?, bank_name = ?, account_number = ?, ifsc_code = ?,
           branch_name = ?, swift_code = ?, upi_id = ?, account_type = ?,
           label = ?, updated_by = ?, updated_at = datetime('now')
         WHERE is_default = 1`
      ).bind(
        next.account_holder_name, next.bank_name, next.account_number, next.ifsc_code,
        next.branch_name, next.swift_code, next.upi_id, next.account_type,
        `${next.account_holder_name} · ${next.bank_name} (••••${String(next.account_number || "").slice(-4)})`,
        member.email
      ).run();
      return json({ profile: serializeBillingProfile(updated) });
    }
  }

  // -------------------------------------------------------------------------
  // 1B. Clients Directory (/api/admin/v1/accounts/clients)
  // -------------------------------------------------------------------------
  if (resource === "clients") {
    if (request.method === "GET" && !id) {
      const { results = [] } = await env.DB.prepare(
        "SELECT * FROM cms_billing_clients ORDER BY company ASC, name ASC"
      ).all();
      return json({ items: results });
    }
    if (request.method === "POST" && !id) {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const name = cleanStr(b.name, 160);
      if (!name) return json({ error: "Client name is required" }, 400);

      const newId = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO cms_billing_clients
           (id, name, company, contact_person, email, phone, whatsapp_number, gstin, pan, state_name, state_code, place_of_supply, billing_address, default_currency, notes, created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        newId, name, cleanStr(b.company, 160), cleanStr(b.contact_person, 160),
        cleanStr(b.email, 160), cleanStr(b.phone, 60), cleanStr(b.whatsapp_number, 60),
        cleanStr(b.gstin, 40).toUpperCase(), cleanStr(b.pan, 40).toUpperCase(),
        cleanStr(b.state_name || "Uttar Pradesh", 80), cleanStr(b.state_code || "09", 10),
        cleanStr(b.place_of_supply, 120), cleanStr(b.billing_address, 500),
        cleanStr(b.default_currency || "INR", 10).toUpperCase(), cleanStr(b.notes, 1000),
        member.email, member.email
      ).run();
      await audit(env, member, "accounts.client.create", "billing_client", newId, { name });
      const item = await env.DB.prepare("SELECT * FROM cms_billing_clients WHERE id = ?").bind(newId).first();
      return json({ item }, 201);
    }
    if (request.method === "PATCH" && id) {
      const denied = canWrite();
      if (denied) return denied;
      const existing = await env.DB.prepare("SELECT * FROM cms_billing_clients WHERE id = ?").bind(id).first();
      if (!existing) return json({ error: "Client not found" }, 404);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const name = cleanStr(b.name ?? existing.name, 160);
      if (!name) return json({ error: "Client name cannot be empty" }, 400);

      await env.DB.prepare(
        `UPDATE cms_billing_clients SET
           name = ?, company = ?, contact_person = ?, email = ?, phone = ?, whatsapp_number = ?, gstin = ?, pan = ?,
           state_name = ?, state_code = ?, place_of_supply = ?, billing_address = ?,
           default_currency = ?, notes = ?, updated_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        name, cleanStr(b.company ?? existing.company, 160),
        cleanStr(b.contact_person ?? existing.contact_person, 160),
        cleanStr(b.email ?? existing.email, 160), cleanStr(b.phone ?? existing.phone, 60),
        cleanStr(b.whatsapp_number ?? existing.whatsapp_number, 60),
        cleanStr(b.gstin ?? existing.gstin, 40).toUpperCase(), cleanStr(b.pan ?? existing.pan, 40).toUpperCase(),
        cleanStr(b.state_name ?? existing.state_name, 80), cleanStr(b.state_code ?? existing.state_code, 10),
        cleanStr(b.place_of_supply ?? existing.place_of_supply, 120), cleanStr(b.billing_address ?? existing.billing_address, 500),
        cleanStr(b.default_currency ?? existing.default_currency, 10).toUpperCase(), cleanStr(b.notes ?? existing.notes, 1000),
        member.email, id
      ).run();
      await audit(env, member, "accounts.client.update", "billing_client", id, { name });
      const updated = await env.DB.prepare("SELECT * FROM cms_billing_clients WHERE id = ?").bind(id).first();
      return json({ item: updated });
    }
    if (request.method === "DELETE" && id) {
      const denied = canWrite();
      if (denied) return denied;
      const res = await env.DB.prepare("DELETE FROM cms_billing_clients WHERE id = ?").bind(id).run();
      if ((res.meta?.changes || 0) === 0) return json({ error: "Client not found" }, 404);
      await audit(env, member, "accounts.client.delete", "billing_client", id, {});
      return json({ deleted: true });
    }
  }

  // -------------------------------------------------------------------------
  // 1C. Bank Accounts Directory (/api/admin/v1/accounts/banks)
  // -------------------------------------------------------------------------
  if (resource === "banks") {
    if (request.method === "GET" && !id) {
      const { results = [] } = await env.DB.prepare(
        "SELECT * FROM cms_billing_bank_accounts ORDER BY is_default DESC, label ASC"
      ).all();
      return json({ items: results });
    }
    if (request.method === "POST" && !id) {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const holder = cleanStr(b.account_holder_name, 160);
      const bankName = cleanStr(b.bank_name, 120);
      const accNo = cleanStr(b.account_number, 60);
      if (!holder || !bankName || !accNo) {
        return json({ error: "account_holder_name, bank_name, and account_number are required" }, 400);
      }
      const newId = crypto.randomUUID();
      const label = cleanStr(b.label, 160) || `${holder} · ${bankName} (••••${accNo.slice(-4)})`;
      const isDefault = b.is_default ? 1 : 0;
      if (isDefault) {
        await env.DB.prepare("UPDATE cms_billing_bank_accounts SET is_default = 0").run();
      }
      await env.DB.prepare(
        `INSERT INTO cms_billing_bank_accounts
           (id, label, account_holder_name, bank_name, account_number, ifsc_code, branch_name, swift_code, upi_id, account_type, is_default, created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        newId, label, holder, bankName, accNo,
        cleanStr(b.ifsc_code, 24).toUpperCase(), cleanStr(b.branch_name, 160),
        cleanStr(b.swift_code, 32).toUpperCase(), cleanStr(b.upi_id, 120),
        cleanStr(b.account_type || "Savings Account", 80) || "Savings Account",
        isDefault, member.email, member.email
      ).run();

      if (isDefault) {
        await env.DB.prepare(
          `UPDATE cms_billing_profiles SET
             account_holder_name = ?, bank_name = ?, account_number = ?, ifsc_code = ?,
             branch_name = ?, swift_code = ?, upi_id = ?, account_type = ?, updated_by = ?, updated_at = datetime('now')
           WHERE id = 'default'`
        ).bind(
          holder, bankName, accNo, cleanStr(b.ifsc_code, 24).toUpperCase(),
          cleanStr(b.branch_name, 160), cleanStr(b.swift_code, 32).toUpperCase(),
          cleanStr(b.upi_id, 120), cleanStr(b.account_type || "Savings Account", 80), member.email
        ).run();
      }
      await audit(env, member, "accounts.bank.create", "billing_bank", newId, { label });
      const item = await env.DB.prepare("SELECT * FROM cms_billing_bank_accounts WHERE id = ?").bind(newId).first();
      return json({ item }, 201);
    }
    if (request.method === "DELETE" && id) {
      const denied = canWrite();
      if (denied) return denied;
      const existing = await env.DB.prepare("SELECT is_default FROM cms_billing_bank_accounts WHERE id = ?").bind(id).first();
      if (!existing) return json({ error: "Bank account not found" }, 404);
      if (existing.is_default) return json({ error: "Cannot delete the default receiving bank account" }, 400);
      await env.DB.prepare("DELETE FROM cms_billing_bank_accounts WHERE id = ?").bind(id).run();
      await audit(env, member, "accounts.bank.delete", "billing_bank", id, {});
      return json({ deleted: true });
    }
  }

  // -------------------------------------------------------------------------
  // 1D. Dropdown Presets (/api/admin/v1/accounts/presets)
  // -------------------------------------------------------------------------
  if (resource === "presets") {
    if (request.method === "GET" && !id) {
      await ensureFullServiceCatalog(env);
      const { results: baseResults = [] } = await env.DB.prepare(
        "SELECT * FROM cms_billing_presets ORDER BY category ASC, created_at ASC"
      ).all();
      const { results: composerResults = [] } = await env.DB.prepare(
        "SELECT * FROM cms_billing_composer_presets ORDER BY category ASC, created_at ASC"
      ).all();
      const results = [...baseResults, ...composerResults];
      const grouped = {};
      for (const row of results) {
        if (!grouped[row.category]) grouped[row.category] = [];
        grouped[row.category].push(row);
      }
      return json({ items: results, grouped });
    }
    if (request.method === "POST" && !id) {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const baseCats = new Set(["hsn", "unit", "tax_rate", "currency", "payment_mode", "terms_template", "note_template", "account_type"]);
      const category = cleanStr(b.category, 40);
      const isComposer = COMPOSER_PRESET_CATEGORIES.has(category);
      if (!baseCats.has(category) && !isComposer) return json({ error: "Invalid preset category" }, 400);
      const value = category === "hsn" || category === "currency"
        ? cleanStr(b.value, 200).toUpperCase()
        : cleanStr(b.value, 2000);
      if (!value) return json({ error: "Preset value is required" }, 400);
      const label = cleanStr(b.label, 240) || value;

      const targetTable = isComposer ? "cms_billing_composer_presets" : "cms_billing_presets";
      const newId = `${category}-${crypto.randomUUID().slice(0, 8)}`;
      await env.DB.prepare(
        `INSERT INTO ${targetTable} (id, category, label, value, created_by)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(category, value) DO UPDATE SET label = excluded.label`
      ).bind(newId, category, label, value, member.email).run();
      await audit(env, member, "accounts.preset.upsert", "billing_preset", category, { label, value: value.slice(0, 80) });
      const item = await env.DB.prepare(
        `SELECT * FROM ${targetTable} WHERE category = ? AND value = ?`
      ).bind(category, value).first();
      return json({ item }, 201);
    }
    if (request.method === "DELETE" && id) {
      const denied = canWrite();
      if (denied) return denied;
      let res = await env.DB.prepare("DELETE FROM cms_billing_presets WHERE id = ?").bind(id).run();
      if ((res.meta?.changes || 0) === 0) {
        res = await env.DB.prepare("DELETE FROM cms_billing_composer_presets WHERE id = ?").bind(id).run();
      }
      if ((res.meta?.changes || 0) === 0) return json({ error: "Preset not found" }, 404);
      return json({ deleted: true });
    }
  }

  // -------------------------------------------------------------------------
  // 2. Services & HSN Catalog (/api/admin/v1/accounts/catalog)
  // -------------------------------------------------------------------------
  if (resource === "catalog") {
    if (request.method === "GET" && !id) {
      await ensureFullServiceCatalog(env);
      const { results = [] } = await env.DB.prepare(
        "SELECT * FROM cms_billing_catalog ORDER BY active DESC, name ASC"
      ).all();
      return json({ items: results });
    }

    if (request.method === "POST" && id === "sync-cms") {
      const denied = canWrite();
      if (denied) return denied;
      const profile = await ensureDefaultBillingProfile(env);
      await ensureFullServiceCatalog(env);
      const { results: services = [] } = await env.DB.prepare(
        "SELECT id, title, slug, data_json FROM cms_entries WHERE content_type = 'service' ORDER BY title ASC"
      ).all();

      let imported = 0;
      for (const svc of services) {
        const existingBySource = await env.DB.prepare(
          "SELECT id FROM cms_billing_catalog WHERE source_entry_id = ?"
        ).bind(svc.id).first();
        if (existingBySource) continue;

        let parsedData = {};
        let summary = "";
        try {
          parsedData = JSON.parse(svc.data_json || "{}");
          summary = cleanStr(parsedData.summary || parsedData.subtitle || "", 350);
        } catch {}

        const mapped = TRAI_CMS_SLUG_MAP[svc.slug] || null;
        if (mapped) {
          const existingByName = await env.DB.prepare(
            "SELECT id, source_entry_id FROM cms_billing_catalog WHERE id = ? OR lower(name) = ? LIMIT 1"
          ).bind(mapped.id, mapped.name.toLowerCase()).first();
          if (existingByName) {
            if (!existingByName.source_entry_id) {
              await env.DB.prepare(
                "UPDATE cms_billing_catalog SET source_entry_id = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?"
              ).bind(svc.id, member.email, existingByName.id).run();
            }
            continue;
          }
        }

        const svcName = cleanStr(parsedData.billing_name || parsedData.service_name || mapped?.name || svc.title, 200);
        const svcDesc = cleanStr(mapped?.description || summary, 400);
        const svcHsn = cleanStr(parsedData.hsn_code || mapped?.hsn || "998314", 24) || "998314";
        const svcUnit = cleanStr(parsedData.unit || mapped?.unit || "Project", 40) || "Project";
        const svcRate = Math.max(0, round2(parsedData.default_rate ?? mapped?.rate ?? 0));
        const svcTaxRate = Math.min(100, Math.max(0, Number(parsedData.tax_rate ?? mapped?.taxRate ?? profile.default_tax_rate ?? 18) || 0));

        await env.DB.prepare(
          `INSERT INTO cms_billing_catalog
             (id, source_entry_id, name, description, hsn_code, unit, default_rate, currency, tax_rate, active, created_by, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
        ).bind(
          crypto.randomUUID(),
          svc.id,
          svcName,
          svcDesc,
          svcHsn,
          svcUnit,
          svcRate,
          profile.default_currency || "INR",
          svcTaxRate,
          member.email,
          member.email
        ).run();
        imported++;
      }

      await audit(env, member, "accounts.catalog.sync", "billing_catalog", null, { imported, total_cms_services: services.length });
      const { results = [] } = await env.DB.prepare("SELECT * FROM cms_billing_catalog ORDER BY active DESC, name ASC").all();
      return json({ imported, items: results });
    }

    if (request.method === "POST" && !id) {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const name = cleanStr(b.name, 200);
      const hsnCode = cleanStr(b.hsn_code || "998314", 24);
      if (!name) return json({ error: "Service name is required" }, 400);
      if (!hsnCode) return json({ error: "HSN / SAC code is required for catalog services" }, 400);

      const newId = crypto.randomUUID();
      const rate = Math.max(0, round2(b.default_rate || 0));
      const taxRate = Math.min(100, Math.max(0, Number(b.tax_rate ?? 18) || 0));
      await env.DB.prepare(
        `INSERT INTO cms_billing_catalog
           (id, source_entry_id, name, description, hsn_code, unit, default_rate, currency, tax_rate, active, created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        newId,
        b.source_entry_id ? cleanStr(b.source_entry_id, 64) : null,
        name,
        cleanStr(b.description, 400),
        hsnCode,
        cleanStr(b.unit || "Project", 40) || "Project",
        rate,
        cleanStr(b.currency || "INR", 10).toUpperCase() || "INR",
        taxRate,
        b.active === 0 || b.active === false ? 0 : 1,
        member.email,
        member.email
      ).run();

      await audit(env, member, "accounts.catalog.create", "billing_catalog", newId, { name, hsn_code: hsnCode });
      const item = await env.DB.prepare("SELECT * FROM cms_billing_catalog WHERE id = ?").bind(newId).first();
      return json({ item }, 201);
    }

    if (request.method === "PATCH" && id) {
      const denied = canWrite();
      if (denied) return denied;
      const existing = await env.DB.prepare("SELECT * FROM cms_billing_catalog WHERE id = ?").bind(id).first();
      if (!existing) return json({ error: "Catalog service not found" }, 404);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      const name = cleanStr(b.name ?? existing.name, 200);
      const hsnCode = cleanStr(b.hsn_code ?? existing.hsn_code, 24);
      if (!name || !hsnCode) return json({ error: "name and hsn_code are required" }, 400);

      await env.DB.prepare(
        `UPDATE cms_billing_catalog SET
           name = ?, description = ?, hsn_code = ?, unit = ?, default_rate = ?,
           currency = ?, tax_rate = ?, active = ?, updated_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        name,
        cleanStr(b.description ?? existing.description, 400),
        hsnCode,
        cleanStr(b.unit ?? existing.unit, 40) || "Project",
        Math.max(0, round2(b.default_rate ?? existing.default_rate)),
        cleanStr(b.currency ?? existing.currency, 10).toUpperCase() || "INR",
        Math.min(100, Math.max(0, Number(b.tax_rate ?? existing.tax_rate) || 0)),
        b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
        member.email,
        id
      ).run();

      await audit(env, member, "accounts.catalog.update", "billing_catalog", id, { name, hsn_code: hsnCode });
      const updated = await env.DB.prepare("SELECT * FROM cms_billing_catalog WHERE id = ?").bind(id).first();
      return json({ item: updated });
    }

    if (request.method === "DELETE" && id) {
      const denied = canWrite();
      if (denied) return denied;
      const res = await env.DB.prepare("DELETE FROM cms_billing_catalog WHERE id = ?").bind(id).run();
      if ((res.meta?.changes || 0) === 0) return json({ error: "Catalog service not found" }, 404);
      await audit(env, member, "accounts.catalog.delete", "billing_catalog", id, {});
      return json({ deleted: true });
    }
  }

  // -------------------------------------------------------------------------
  // 2B. Next Automatic Document Number Preview (/api/admin/v1/accounts/next-number)
  // -------------------------------------------------------------------------
  if (resource === "next-number" && request.method === "GET") {
    const profile = await ensureDefaultBillingProfile(env);
    const reqType = cleanStr(url.searchParams.get("doc_type") || "proforma_invoice", 40);
    const docType = VALID_DOC_TYPES.has(reqType) ? reqType : "proforma_invoice";
    const issueDate = cleanStr(url.searchParams.get("issue_date"), 20) || new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
    const { candidate } = await previewNextDocNumber(env, profile, docType, issueDate);
    return json({ doc_number: candidate, doc_type: docType, issue_date: issueDate });
  }

  // -------------------------------------------------------------------------
  // 3. Invoices & Proforma Invoices (/api/admin/v1/accounts/invoices)
  // -------------------------------------------------------------------------
  if (resource === "invoices") {
    if (request.method === "GET" && !id) {
      const docTypeFilter = url.searchParams.get("doc_type") || "";
      const statusFilter = url.searchParams.get("status") || "";
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();

      if (docTypeFilter && !VALID_DOC_TYPES.has(docTypeFilter)) {
        return json({ error: "Invalid doc_type filter" }, 400);
      }
      if (statusFilter && !VALID_INVOICE_STATUSES.has(statusFilter)) {
        return json({ error: "Invalid status filter" }, 400);
      }

      let sql = "SELECT * FROM cms_invoices WHERE 1=1";
      const bindings = [];
      if (docTypeFilter) {
        sql += " AND doc_type = ?";
        bindings.push(docTypeFilter);
      }
      if (statusFilter) {
        sql += " AND status = ?";
        bindings.push(statusFilter);
      }
      sql += " ORDER BY issue_date DESC, created_at DESC LIMIT 200";

      const { results = [] } = await env.DB.prepare(sql).bind(...bindings).all();
      const filtered = q
        ? results.filter(r =>
            String(r.doc_number || "").toLowerCase().includes(q)
            || String(r.client_name || "").toLowerCase().includes(q)
            || String(r.client_company || "").toLowerCase().includes(q)
          )
        : results;

      const { results: allForMetrics = [] } = await env.DB.prepare(
        "SELECT doc_type, status, grand_total, amount_paid FROM cms_invoices"
      ).all();
      const metrics = {
        proforma_count: 0,
        tax_invoice_count: 0,
        sales_invoice_count: 0,
        paid_total: 0,
        outstanding_total: 0
      };
      for (const row of allForMetrics) {
        if (row.doc_type === "proforma_invoice") metrics.proforma_count++;
        if (row.doc_type === "tax_invoice") metrics.tax_invoice_count++;
        if (row.doc_type === "sales_invoice") metrics.sales_invoice_count++;
        if (row.doc_type !== "proforma_invoice" && row.status !== "cancelled" && row.status !== "draft") {
          const total = Number(row.grand_total || 0);
          const paid = row.status === "paid" ? Math.max(total, Number(row.amount_paid || 0)) : Number(row.amount_paid || 0);
          metrics.paid_total = round2(metrics.paid_total + paid);
          if (row.status !== "paid") {
            metrics.outstanding_total = round2(metrics.outstanding_total + Math.max(0, total - paid));
          }
        }
      }

      return json({ items: filtered.map(serializeInvoice), metrics });
    }

    if (request.method === "GET" && id && !action) {
      const row = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "Invoice not found" }, 404);
      return json({ item: serializeInvoice(row) });
    }

    if (request.method === "POST" && !id) {
      const denied = canWrite();
      if (denied) return denied;
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      const docType = cleanStr(b.doc_type || "proforma_invoice", 40);
      if (!VALID_DOC_TYPES.has(docType)) {
        return json({ error: "doc_type must be proforma_invoice, tax_invoice, or sales_invoice" }, 400);
      }
      const clientName = cleanStr(b.client_name, 160);
      if (!clientName) return json({ error: "client_name is required" }, 400);

      const status = VALID_INVOICE_STATUSES.has(b.status) ? b.status : "issued";
      const profile = await ensureDefaultBillingProfile(env);
      const catalogHsnMap = await getCatalogHsnMap(env);

      const calc = computeInvoiceTotals(b.items, {
        docType,
        taxMode: b.tax_mode,
        defaultTaxRate: profile.default_tax_rate,
        autoRoundOff: Boolean(b.auto_round_off),
        roundOff: b.round_off,
        catalogHsnMap
      });
      if (calc.error) return json({ error: calc.error }, 400);

      const issueDate = cleanStr(b.issue_date, 20) || new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
      const docNumber = cleanStr(b.doc_number, 64) || await allocateDocNumber(env, profile, docType, issueDate);
      const clash = await env.DB.prepare("SELECT id FROM cms_invoices WHERE doc_number = ?").bind(docNumber).first();
      if (clash) return json({ error: `Document number '${docNumber}' already exists` }, 409);
      const newId = crypto.randomUUID();
      const amountPaid = status === "paid"
        ? calc.grand_total
        : Math.min(calc.grand_total, Math.max(0, round2(b.amount_paid || 0)));
      const includeBank = b.include_bank_details === 0 || b.include_bank_details === false ? 0 : 1;
      const bankSnapshot = await resolveBankSnapshot(env, profile, b.bank_account_id, profile, b.bank_details || {});
      const sellerSnapshot = buildSellerSnapshot(profile, {
        ...(b.seller_details || {}),
        ...(b.dispatch_meta ? { dispatch_meta: b.dispatch_meta } : {})
      });
      if (b.save_client) {
        await maybeUpsertClientFromInvoice(env, member, b);
      }

      await env.DB.prepare(
        `INSERT INTO cms_invoices (
           id, doc_type, doc_number, status, source_pi_id,
           issue_date, due_date, supply_date,
           client_name, client_company, client_contact_person, client_email, client_phone, client_whatsapp,
           client_gstin, client_pan, client_state, client_state_code,
           billing_address, place_of_supply, currency, tax_mode, show_hsn, include_bank_details,
           items_json, subtotal, discount_amount, taxable_amount,
           cgst_total, sgst_total, igst_total, tax_total, round_off, grand_total, amount_paid,
           bank_snapshot_json, seller_snapshot_json, notes, terms, payment_reference, paid_at,
           created_by, updated_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        newId, docType, docNumber, status, b.source_pi_id ? cleanStr(b.source_pi_id, 64) : null,
        issueDate, cleanStr(b.due_date, 20), cleanStr(b.supply_date, 20),
        clientName, cleanStr(b.client_company, 160), cleanStr(b.client_contact_person, 160),
        cleanStr(b.client_email, 160), cleanStr(b.client_phone, 60), cleanStr(b.client_whatsapp, 60),
        cleanStr(b.client_gstin, 40).toUpperCase(), cleanStr(b.client_pan, 40).toUpperCase(),
        cleanStr(b.client_state, 80), cleanStr(b.client_state_code, 10),
        cleanStr(b.billing_address, 500), cleanStr(b.place_of_supply, 120),
        cleanStr(b.currency || profile.default_currency || "INR", 10).toUpperCase(),
        calc.tax_mode, calc.show_hsn, includeBank,
        JSON.stringify(calc.items), calc.subtotal, calc.discount_amount, calc.taxable_amount,
        calc.cgst_total, calc.sgst_total, calc.igst_total, calc.tax_total, calc.round_off, calc.grand_total, amountPaid,
        JSON.stringify(bankSnapshot), JSON.stringify(sellerSnapshot),
        cleanStr(b.notes, 2000), cleanStr(b.terms !== undefined ? b.terms : profile.default_terms, 3000),
        cleanStr(b.payment_reference, 160), status === "paid" ? new Date().toISOString() : null,
        member.email, member.email
      ).run();

      await audit(env, member, "accounts.invoice.create", "invoice", newId, {
        doc_type: docType,
        doc_number: docNumber,
        grand_total: calc.grand_total,
        show_hsn: calc.show_hsn
      });

      const created = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(newId).first();
      return json({ item: serializeInvoice(created) }, 201);
    }

    if (request.method === "POST" && id && action === "convert") {
      const denied = canWrite();
      if (denied) return denied;
      const source = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!source) return json({ error: "Proforma Invoice not found" }, 404);
      if (source.doc_type !== "proforma_invoice") {
        return json({ error: "Only Proforma Invoices can be converted to Tax or Sales Invoices" }, 400);
      }

      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;
      const targetType = b.target_type === "sales_invoice" ? "sales_invoice" : "tax_invoice";
      const profile = await ensureDefaultBillingProfile(env);
      const catalogHsnMap = await getCatalogHsnMap(env);

      let sourceItems = [];
      try { sourceItems = JSON.parse(source.items_json || "[]"); } catch {}
      const inputItems = Array.isArray(b.items) && b.items.length ? b.items : sourceItems;

      const calc = computeInvoiceTotals(inputItems, {
        docType: targetType,
        taxMode: b.tax_mode || (source.tax_mode === "none" && targetType === "tax_invoice" ? "cgst_sgst" : source.tax_mode),
        defaultTaxRate: profile.default_tax_rate,
        catalogHsnMap
      });
      if (calc.error) return json({ error: calc.error }, 400);

      const newId = crypto.randomUUID();
      const pd = b.payment_details && typeof b.payment_details === "object" ? b.payment_details : null;
      const hasInlinePay = Boolean(pd && (Number(pd.amount_paid || 0) > 0 || pd.mark_full || cleanStr(pd.payment_reference, 160) || cleanStr(pd.payment_date, 20)));
      const prevSourcePaid = Math.max(0, round2(source.amount_paid || 0));
      const inlineInstallment = pd ? Math.max(0, round2(pd.amount_paid || 0)) : 0;
      const convertedPaid = hasInlinePay
        ? (pd.mark_full
            ? calc.grand_total
            : Math.min(calc.grand_total, round2(pd.add_partial ? (prevSourcePaid + inlineInstallment) : inlineInstallment)))
        : Math.min(calc.grand_total, prevSourcePaid);
      const convertedPending = round2(Math.max(0, calc.grand_total - convertedPaid));
      const convertedPayDate = hasInlinePay
        ? (cleanStr(pd.payment_date, 20) || (convertedPaid > 0 ? new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10) : ""))
        : cleanStr(source.payment_date, 20);
      const convertedPayMode = hasInlinePay
        ? cleanStr(pd.payment_mode, 80)
        : cleanStr(source.payment_mode, 80);
      const convertedPayRef = hasInlinePay
        ? cleanStr(pd.payment_reference, 160)
        : cleanStr(source.payment_reference, 160);
      const convertedStatus = convertedPaid >= calc.grand_total && calc.grand_total > 0
        ? "paid"
        : (convertedPaid > 0 ? "partially_paid" : "issued");
      const convertedPaidAt = convertedPaid > 0
        ? (convertedPayDate ? `${convertedPayDate}T00:00:00.000Z` : (source.paid_at || new Date().toISOString()))
        : null;

      const issueDate = cleanStr(b.issue_date, 20) || (convertedPayDate || new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10));
      const docNumber = cleanStr(b.doc_number, 64) || await allocateDocNumber(env, profile, targetType, issueDate);

      let sourceSeller = {};
      try { sourceSeller = JSON.parse(source.seller_snapshot_json || "{}"); } catch {}
      const existingHist = Array.isArray(sourceSeller.payment_history) ? [...sourceSeller.payment_history] : [];
      if (hasInlinePay && convertedPaid > 0) {
        const entryAmt = pd.mark_full
          ? round2(Math.max(0, calc.grand_total - (pd.add_partial ? prevSourcePaid : 0)))
          : inlineInstallment;
        if (entryAmt > 0 || convertedPayRef) {
          existingHist.push({
            amount: entryAmt,
            total_paid: convertedPaid,
            pending_amount: convertedPending,
            date: convertedPayDate,
            mode: convertedPayMode,
            ref: convertedPayRef,
            recorded_by: member.email
          });
        }
      }
      const paymentModeText = convertedPaid > 0
        ? `${convertedPayMode || "Bank Transfer"}${convertedStatus === "paid" ? " (Paid in Full)" : " (Part Paid)"}`
        : (sourceSeller.dispatch_meta?.mode_of_payment && !/^against\s*pi$/i.test(sourceSeller.dispatch_meta.mode_of_payment)
            ? sourceSeller.dispatch_meta.mode_of_payment
            : "Bank Transfer (NEFT / RTGS / UPI)");

      const convertedSeller = buildSellerSnapshot(profile, {
        ...sourceSeller,
        ...(existingHist.length ? { payment_history: existingHist } : {}),
        dispatch_meta: {
          ...(sourceSeller.dispatch_meta || {}),
          mode_of_payment: paymentModeText,
          buyer_order_no: sourceSeller.dispatch_meta?.buyer_order_no && sourceSeller.dispatch_meta.buyer_order_no !== source.doc_number
            ? sourceSeller.dispatch_meta.buyer_order_no
            : "Against PI",
          ref_no_date: `${source.doc_number} dt. ${formatIsoToDmy(source.issue_date)}`,
          eway_bill_no: cleanStr(b.eway_bill_no, 64),
          irn_no: cleanStr(b.irn_no, 100),
          dispatched_through: sourceSeller.dispatch_meta?.dispatched_through || "Courier / Transporter"
        }
      });

      const updatedSourceSeller = hasInlinePay
        ? JSON.stringify(buildSellerSnapshot(profile, { ...sourceSeller, ...(existingHist.length ? { payment_history: existingHist } : {}) }))
        : source.seller_snapshot_json;

      const batchStatements = [
        env.DB.prepare(
          `INSERT INTO cms_invoices (
             id, doc_type, doc_number, status, source_pi_id,
             issue_date, due_date, supply_date,
             client_name, client_company, client_contact_person, client_email, client_phone, client_whatsapp,
             client_gstin, client_pan, client_state, client_state_code,
             billing_address, place_of_supply, currency, tax_mode, show_hsn, include_bank_details,
             items_json, subtotal, discount_amount, taxable_amount,
             cgst_total, sgst_total, igst_total, tax_total, round_off, grand_total, amount_paid,
             bank_snapshot_json, seller_snapshot_json, notes, terms, payment_reference, payment_date, payment_mode, paid_at,
             created_by, updated_by
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          newId, targetType, docNumber, convertedStatus, source.id,
          issueDate, cleanStr(b.due_date || source.due_date, 20), cleanStr(b.supply_date || issueDate, 20),
          source.client_name, source.client_company, source.client_contact_person || "", source.client_email, source.client_phone, source.client_whatsapp || "",
          source.client_gstin, source.client_pan, source.client_state, source.client_state_code,
          source.billing_address, source.place_of_supply, source.currency,
          calc.tax_mode, source.include_bank_details,
          JSON.stringify(calc.items), calc.subtotal, calc.discount_amount, calc.taxable_amount,
          calc.cgst_total, calc.sgst_total, calc.igst_total, calc.tax_total, calc.round_off, calc.grand_total, convertedPaid,
          source.bank_snapshot_json, JSON.stringify(convertedSeller), source.notes, source.terms,
          convertedPayRef, convertedPayDate, convertedPayMode, convertedPaidAt,
          member.email, member.email
        ),
        hasInlinePay
          ? env.DB.prepare(
              `UPDATE cms_invoices SET
                 status = 'converted',
                 amount_paid = ?, payment_reference = ?, payment_date = ?, payment_mode = ?, paid_at = ?,
                 seller_snapshot_json = ?, updated_by = ?, updated_at = datetime('now')
               WHERE id = ?`
            ).bind(convertedPaid, convertedPayRef, convertedPayDate, convertedPayMode, convertedPaidAt, updatedSourceSeller, member.email, source.id)
          : env.DB.prepare(
              "UPDATE cms_invoices SET status = 'converted', updated_by = ?, updated_at = datetime('now') WHERE id = ?"
            ).bind(member.email, source.id)
      ];

      await env.DB.batch(batchStatements);

      await audit(env, member, "accounts.invoice.convert", "invoice", newId, {
        source_pi_id: source.id,
        source_pi_number: source.doc_number,
        target_type: targetType,
        doc_number: docNumber
      });

      const converted = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(newId).first();
      return json({ item: serializeInvoice(converted) }, 201);
    }

    if (request.method === "POST" && id && action === "send-whatsapp") {
      const denied = canWrite();
      if (denied) return denied;
      const row = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "Invoice not found" }, 404);
      const parsed = await parseBody(request, 10 * 1024 * 1024);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      const mode = b.mode === "cloud_api" ? "cloud_api" : "manual_share";
      const rawWa = cleanStr(b.whatsapp_number ?? row.client_whatsapp ?? row.client_phone, 60);
      const digits = normalizeWhatsAppDigits(rawWa);
      if (!digits) {
        return json({ error: "Please provide a valid recipient WhatsApp number with country code (e.g. +91 98765 43210)" }, 400);
      }
      const nextContactPerson = cleanStr(b.client_contact_person ?? row.client_contact_person, 160);
      const filename = cleanStr(b.filename || `${row.doc_number}.pdf`, 120).replace(/[^a-zA-Z0-9._-]/g, "_") || `${row.doc_number}.pdf`;
      const caption = cleanStr(b.caption, 1500) || `Document ${row.doc_number} from Trai Inc Services`;

      let cloudMessageId = null;
      if (mode === "cloud_api") {
        const profile = await ensureDefaultBillingProfile(env);
        const phoneNumberId = cleanStr(profile.whatsapp_phone_number_id, 64);
        if (!phoneNumberId || !profile.whatsapp_access_token_enc) {
          return json({ error: "WhatsApp Business Cloud API is not configured yet. Configure Phone Number ID & Token in Bank & Billing Setup, or use Download PDF & Open WhatsApp." }, 400);
        }
        const rawB64 = String(b.pdf_base64 || "").replace(/^data:application\/pdf;base64,/, "").trim();
        if (!rawB64) {
          return json({ error: "Missing generated PDF payload for WhatsApp Cloud API delivery" }, 400);
        }
        const binStr = atob(rawB64);
        if (binStr.length > 8 * 1024 * 1024) {
          return json({ error: "Generated PDF exceeds 8 MB WhatsApp document limit" }, 413);
        }
        const pdfBytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) pdfBytes[i] = binStr.charCodeAt(i);

        const creds = await decryptCredentials(env, profile.whatsapp_access_token_enc);
        const accessToken = cleanStr(creds.access_token, 1000);
        if (!accessToken) return json({ error: "Stored WhatsApp Cloud API token is empty" }, 400);

        const form = new FormData();
        form.append("messaging_product", "whatsapp");
        form.append("type", "application/pdf");
        form.append("file", new Blob([pdfBytes], { type: "application/pdf" }), filename);

        const mediaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/media`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: form
        });
        const mediaData = await mediaRes.json().catch(() => ({}));
        if (!mediaRes.ok || !mediaData.id) {
          return json({ error: `WhatsApp media upload failed: ${mediaData.error?.message || mediaRes.statusText || mediaRes.status}` }, 502);
        }

        const msgRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: digits,
            type: "document",
            document: {
              id: mediaData.id,
              filename,
              caption
            }
          })
        });
        const msgData = await msgRes.json().catch(() => ({}));
        if (!msgRes.ok) {
          return json({ error: `WhatsApp message delivery failed: ${msgData.error?.message || msgRes.statusText || msgRes.status}` }, 502);
        }
        cloudMessageId = msgData.messages?.[0]?.id || null;
      }

      const nextStatus = (b.mark_sent !== false && (row.status === "draft" || row.status === "issued")) ? "sent" : row.status;
      await env.DB.prepare(
        `UPDATE cms_invoices SET
           client_whatsapp = ?,
           client_contact_person = ?,
           status = ?,
           whatsapp_sent_at = datetime('now'),
           updated_by = ?,
           updated_at = datetime('now')
         WHERE id = ?`
      ).bind(rawWa, nextContactPerson, nextStatus, member.email, id).run();

      await maybeUpsertClientFromInvoice(env, member, {
        client_name: row.client_name,
        client_company: row.client_company,
        client_contact_person: nextContactPerson,
        client_email: row.client_email,
        client_phone: row.client_phone,
        client_whatsapp: rawWa
      });

      await audit(env, member, mode === "cloud_api" ? "accounts.invoice.whatsapp_sent" : "accounts.invoice.whatsapp_prepared", "invoice", id, {
        doc_number: row.doc_number,
        whatsapp_digits: digits,
        mode,
        message_id: cloudMessageId
      });

      const updated = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      return json({
        ok: true,
        mode,
        whatsapp_number: rawWa,
        digits,
        message_id: cloudMessageId,
        wa_url: `https://wa.me/${digits}?text=${encodeURIComponent(caption)}`,
        item: serializeInvoice(updated)
      });
    }

    if (request.method === "POST" && id && action === "payment") {
      const denied = canWrite();
      if (denied) return denied;
      const row = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "Invoice not found" }, 404);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      const grandTotal = Number(row.grand_total || 0);
      const prevPaid = Math.max(0, round2(row.amount_paid || 0));
      const inputAmt = Math.max(0, round2(b.amount_paid ?? row.amount_paid));
      const nextPaid = b.mark_full
        ? grandTotal
        : Math.min(grandTotal, b.add_partial ? round2(prevPaid + inputAmt) : inputAmt);
      const pendingAmount = round2(Math.max(0, grandTotal - nextPaid));
      const autoStatus = nextPaid >= grandTotal && grandTotal > 0 ? "paid" : (nextPaid > 0 ? "partially_paid" : row.status);
      const nextStatus = b.status && VALID_INVOICE_STATUSES.has(b.status)
        ? ((b.status === "paid" && pendingAmount > 0 && !b.mark_full) ? "partially_paid" : b.status)
        : autoStatus;
      const nextPayDate = b.payment_date !== undefined
        ? cleanStr(b.payment_date, 20)
        : (cleanStr(row.payment_date, 20) || (nextPaid > 0 ? new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10) : ""));
      const nextPayMode = cleanStr(b.payment_mode ?? row.payment_mode, 80);
      const nextPayRef = cleanStr(b.payment_reference ?? row.payment_reference, 160);
      const nextPaidAt = nextPaid > 0
        ? (cleanStr(b.paid_at, 40) || (nextPayDate ? `${nextPayDate}T00:00:00.000Z` : new Date().toISOString()))
        : null;

      let rowSeller = {};
      try { rowSeller = JSON.parse(row.seller_snapshot_json || "{}"); } catch {}
      const payHist = Array.isArray(rowSeller.payment_history) ? [...rowSeller.payment_history] : [];
      const installmentLogged = b.add_partial
        ? Math.min(inputAmt, round2(Math.max(0, grandTotal - prevPaid)))
        : (b.mark_full ? round2(Math.max(0, grandTotal - prevPaid)) : inputAmt);
      if (nextPaid > 0 && (installmentLogged > 0 || nextPayRef)) {
        if (b.add_partial || !payHist.length) {
          payHist.push({
            amount: installmentLogged > 0 ? installmentLogged : nextPaid,
            total_paid: nextPaid,
            pending_amount: pendingAmount,
            date: nextPayDate,
            mode: nextPayMode,
            ref: nextPayRef,
            recorded_by: member.email
          });
        } else {
          payHist[payHist.length - 1] = {
            amount: installmentLogged,
            total_paid: nextPaid,
            pending_amount: pendingAmount,
            date: nextPayDate,
            mode: nextPayMode,
            ref: nextPayRef,
            recorded_by: member.email
          };
        }
      } else if (nextPaid === 0) {
        payHist.length = 0;
      }
      const nextSellerJson = JSON.stringify({
        ...rowSeller,
        ...(payHist.length ? { payment_history: payHist } : { payment_history: [] })
      });

      await env.DB.prepare(
        `UPDATE cms_invoices SET
           amount_paid = ?, status = ?, payment_reference = ?, payment_date = ?, payment_mode = ?,
           seller_snapshot_json = ?, paid_at = ?, updated_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        nextPaid,
        nextStatus,
        nextPayRef,
        nextPayDate,
        nextPayMode,
        nextSellerJson,
        nextPaidAt,
        member.email,
        id
      ).run();

      await audit(env, member, "accounts.invoice.payment", "invoice", id, {
        doc_number: row.doc_number,
        amount_paid: nextPaid,
        pending_amount: pendingAmount,
        payment_date: nextPayDate,
        payment_mode: nextPayMode,
        payment_reference: nextPayRef,
        status: nextStatus
      });

      const updated = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      return json({ item: serializeInvoice(updated) });
    }

    if (request.method === "PATCH" && id && !action) {
      const denied = canWrite();
      if (denied) return denied;
      const existing = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!existing) return json({ error: "Invoice not found" }, 404);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const b = parsed.data;

      const docType = b.doc_type !== undefined ? cleanStr(b.doc_type, 40) : existing.doc_type;
      if (!VALID_DOC_TYPES.has(docType)) return json({ error: "Invalid doc_type" }, 400);
      const status = b.status !== undefined
        ? (VALID_INVOICE_STATUSES.has(b.status) ? b.status : null)
        : existing.status;
      if (!status) return json({ error: "Invalid status" }, 400);

      const profile = await ensureDefaultBillingProfile(env);
      const catalogHsnMap = await getCatalogHsnMap(env);
      let existingItems = [];
      try { existingItems = JSON.parse(existing.items_json || "[]"); } catch {}

      const calc = computeInvoiceTotals(b.items !== undefined ? b.items : existingItems, {
        docType,
        taxMode: b.tax_mode !== undefined ? b.tax_mode : existing.tax_mode,
        defaultTaxRate: profile.default_tax_rate,
        autoRoundOff: Boolean(b.auto_round_off),
        roundOff: b.round_off !== undefined ? b.round_off : existing.round_off,
        catalogHsnMap
      });
      if (calc.error) return json({ error: calc.error }, 400);

      const docNumber = cleanStr(b.doc_number ?? existing.doc_number, 64);
      if (!docNumber) return json({ error: "doc_number cannot be empty" }, 400);
      if (docNumber !== existing.doc_number) {
        const clash = await env.DB.prepare("SELECT id FROM cms_invoices WHERE doc_number = ? AND id != ?").bind(docNumber, id).first();
        if (clash) return json({ error: `Document number '${docNumber}' already exists` }, 409);
      }

      const clientName = cleanStr(b.client_name ?? existing.client_name, 160);
      if (!clientName) return json({ error: "client_name is required" }, 400);

      let existingBank = {};
      let existingSeller = {};
      try { existingBank = JSON.parse(existing.bank_snapshot_json || "{}"); } catch {}
      try { existingSeller = JSON.parse(existing.seller_snapshot_json || "{}"); } catch {}

      const bankSnapshot = (b.refresh_bank_from_profile || b.bank_account_id)
        ? await resolveBankSnapshot(env, profile, b.bank_account_id, profile, b.bank_details || {})
        : buildBankSnapshot(existingBank, b.bank_details || {});
      const sellerOverrides = {
        ...(b.seller_details || {}),
        ...(b.dispatch_meta !== undefined ? { dispatch_meta: b.dispatch_meta } : {})
      };
      const sellerSnapshot = b.refresh_bank_from_profile
        ? buildSellerSnapshot(profile, { dispatch_meta: existingSeller.dispatch_meta, payment_history: existingSeller.payment_history, ...sellerOverrides })
        : buildSellerSnapshot(existingSeller, sellerOverrides);
      if (b.save_client) {
        await maybeUpsertClientFromInvoice(env, member, { ...existing, ...b });
      }

      const amountPaid = status === "paid"
        ? calc.grand_total
        : Math.min(calc.grand_total, Math.max(0, round2(b.amount_paid ?? existing.amount_paid)));

      await env.DB.prepare(
        `UPDATE cms_invoices SET
           doc_type = ?, doc_number = ?, status = ?,
           issue_date = ?, due_date = ?, supply_date = ?,
           client_name = ?, client_company = ?, client_contact_person = ?, client_email = ?, client_phone = ?, client_whatsapp = ?,
           client_gstin = ?, client_pan = ?, client_state = ?, client_state_code = ?,
           billing_address = ?, place_of_supply = ?, currency = ?,
           tax_mode = ?, show_hsn = ?, include_bank_details = ?,
           items_json = ?, subtotal = ?, discount_amount = ?, taxable_amount = ?,
           cgst_total = ?, sgst_total = ?, igst_total = ?, tax_total = ?,
           round_off = ?, grand_total = ?, amount_paid = ?,
           bank_snapshot_json = ?, seller_snapshot_json = ?,
           notes = ?, terms = ?, payment_reference = ?, paid_at = ?,
           updated_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        docType, docNumber, status,
        cleanStr(b.issue_date ?? existing.issue_date, 20),
        cleanStr(b.due_date ?? existing.due_date, 20),
        cleanStr(b.supply_date ?? existing.supply_date, 20),
        clientName,
        cleanStr(b.client_company ?? existing.client_company, 160),
        cleanStr(b.client_contact_person ?? existing.client_contact_person, 160),
        cleanStr(b.client_email ?? existing.client_email, 160),
        cleanStr(b.client_phone ?? existing.client_phone, 60),
        cleanStr(b.client_whatsapp ?? existing.client_whatsapp, 60),
        cleanStr(b.client_gstin ?? existing.client_gstin, 40).toUpperCase(),
        cleanStr(b.client_pan ?? existing.client_pan, 40).toUpperCase(),
        cleanStr(b.client_state ?? existing.client_state, 80),
        cleanStr(b.client_state_code ?? existing.client_state_code, 10),
        cleanStr(b.billing_address ?? existing.billing_address, 500),
        cleanStr(b.place_of_supply ?? existing.place_of_supply, 120),
        cleanStr(b.currency ?? existing.currency, 10).toUpperCase(),
        calc.tax_mode, calc.show_hsn,
        b.include_bank_details !== undefined ? (b.include_bank_details ? 1 : 0) : existing.include_bank_details,
        JSON.stringify(calc.items), calc.subtotal, calc.discount_amount, calc.taxable_amount,
        calc.cgst_total, calc.sgst_total, calc.igst_total, calc.tax_total,
        calc.round_off, calc.grand_total, amountPaid,
        JSON.stringify(bankSnapshot), JSON.stringify(sellerSnapshot),
        cleanStr(b.notes ?? existing.notes, 2000),
        cleanStr(b.terms ?? existing.terms, 3000),
        cleanStr(b.payment_reference ?? existing.payment_reference, 160),
        amountPaid > 0 ? (existing.paid_at || new Date().toISOString()) : null,
        member.email, id
      ).run();

      await audit(env, member, "accounts.invoice.update", "invoice", id, {
        doc_type: docType,
        doc_number: docNumber,
        grand_total: calc.grand_total
      });

      const updated = await env.DB.prepare("SELECT * FROM cms_invoices WHERE id = ?").bind(id).first();
      return json({ item: serializeInvoice(updated) });
    }

    if (request.method === "DELETE" && id && !action) {
      const denied = canWrite();
      if (denied) return denied;
      const row = await env.DB.prepare("SELECT doc_number FROM cms_invoices WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "Invoice not found" }, 404);
      await env.DB.prepare("DELETE FROM cms_invoices WHERE id = ?").bind(id).run();
      await audit(env, member, "accounts.invoice.delete", "invoice", id, { doc_number: row.doc_number });
      return json({ deleted: true });
    }
  }

  return json({ error: "Accounts route not found" }, 404);
}
