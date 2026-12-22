import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import workerModule from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

console.log("Running Accounts, Invoices & Proforma Invoice API Tests...\n");

function createMemoryD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  const migrationFiles = fs.readdirSync(path.join(rootDir, "migrations"))
    .filter(f => f.endsWith(".sql"))
    .sort();
  for (const file of migrationFiles) {
    sqlite.exec(fs.readFileSync(path.join(rootDir, "migrations", file), "utf8"));
  }

  return {
    sqlite,
    prepare(sql) {
      function makeStatement(args = []) {
        return {
          _sql: sql,
          _args: args,
          bind(...newArgs) {
            return makeStatement(newArgs);
          },
          async first() {
            const stmt = sqlite.prepare(sql);
            return stmt.get(...args) || null;
          },
          async all() {
            const stmt = sqlite.prepare(sql);
            return { results: stmt.all(...args) };
          },
          async run() {
            const stmt = sqlite.prepare(sql);
            const info = stmt.run(...args);
            return { meta: { changes: info.changes } };
          }
        };
      }
      return makeStatement();
    },
    async batch(statements) {
      sqlite.exec("BEGIN TRANSACTION;");
      try {
        const results = [];
        for (const prep of statements) {
          const stmt = sqlite.prepare(prep._sql);
          const info = stmt.run(...(prep._args || []));
          results.push({ meta: { changes: info.changes } });
        }
        sqlite.exec("COMMIT;");
        return results;
      } catch (err) {
        sqlite.exec("ROLLBACK;");
        throw err;
      }
    }
  };
}

const db = createMemoryD1();
db.sqlite.prepare("INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)").run("owner@traiinc.com", "owner");
db.sqlite.prepare("INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)").run("editor@traiinc.com", "editor");
db.sqlite.prepare("INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)").run("viewer@traiinc.com", "viewer");
db.sqlite.prepare(
  "INSERT INTO cms_entries (id, content_type, slug, title, status, data_json, created_by, updated_by) VALUES (?, 'service', ?, ?, 'published', ?, 'owner@traiinc.com', 'owner@traiinc.com')"
).run("svc-1", "ai-agent-systems", "AI Agent Engineering", JSON.stringify({ summary: "Custom multi-agent automation workflows" }));

function makeEnv(role = "owner") {
  const email = role === "owner" ? "owner@traiinc.com" : (role === "editor" ? "editor@traiinc.com" : "viewer@traiinc.com");
  return {
    ENVIRONMENT: "test",
    ADMIN_ORIGIN: "https://admin.traiinc.com",
    DB: db,
    __testMember: { email, role }
  };
}

async function apiCall(pathname, method = "GET", body = undefined, role = "owner") {
  const req = new Request(`https://api.traiinc.com${pathname}`, {
    method,
    headers: {
      Origin: "https://admin.traiinc.com",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  return await workerModule.fetch(req, makeEnv(role), { waitUntil() {} });
}

// Test 1: Pre-seeded ICICI / Tushar Rai Bank Details, Trai Inc Services Seller Identity & Profile Update
{
  const res = await apiCall("/api/admin/v1/accounts/profile");
  assert.strictEqual(res.status, 200);
  const { profile } = await res.json();
  assert.strictEqual(profile.business_name, "Trai Inc Services");
  assert.strictEqual(profile.gstin, "09AVRPR6144G1ZZ");
  assert.strictEqual(profile.pan, "AVRPR6144G");
  assert.strictEqual(profile.email, "hello@traiinc.com");
  assert.ok(profile.address.includes("B-42, Rajeev Nagar, Kalyanpur, Lucknow - 226022"));
  assert.strictEqual(profile.account_holder_name, "Tushar Rai");
  assert.strictEqual(profile.account_number, "125801501377");
  assert.strictEqual(profile.ifsc_code, "ICIC0006959");
  assert.strictEqual(profile.account_type, "Savings Account");
  assert.strictEqual(profile.bank_name, "ICICI Bank");
  assert.strictEqual(profile.branch_name, "Lucknow - Central Academy");

  const patchRes = await apiCall("/api/admin/v1/accounts/profile", "PATCH", {
    swift_code: "ICICINBBXXX",
    upi_id: "tusharrai@okicici",
    gstin: "09AABCT1234F1Z5"
  });
  assert.strictEqual(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.strictEqual(patched.profile.swift_code, "ICICINBBXXX");
  assert.strictEqual(patched.profile.upi_id, "tusharrai@okicici");
  assert.strictEqual(patched.profile.gstin, "09AABCT1234F1Z5");
  console.log("PASS Test 1: Pre-seeded ICICI Bank details & billing profile update verified.");
}

// Test 2: RBAC enforcement (viewer/editor blocked from Accounts API; unauthenticated gets 401)
{
  const unauthReq = new Request("https://api.traiinc.com/api/admin/v1/accounts/invoices", {
    method: "GET",
    headers: { Origin: "https://admin.traiinc.com" }
  });
  const unauthRes = await workerModule.fetch(unauthReq, { ENVIRONMENT: "production", ADMIN_ORIGIN: "https://admin.traiinc.com", DB: db }, { waitUntil() {} });
  assert.strictEqual(unauthRes.status, 401);

  for (const role of ["viewer", "editor"]) {
    const r = await apiCall("/api/admin/v1/accounts/profile", "GET", undefined, role);
    assert.strictEqual(r.status, 403, `Role ${role} must be blocked from Accounts module`);
  }
  console.log("PASS Test 2: Accounts RBAC & authentication boundary enforced.");
}

// Test 3: Sync website CMS services + create custom service with HSN/SAC code
let syncedCatalogId = "";
{
  const syncRes = await apiCall("/api/admin/v1/accounts/catalog/sync-cms", "POST", {});
  assert.strictEqual(syncRes.status, 200);
  const syncData = await syncRes.json();
  assert.strictEqual(syncData.imported, 1);
  const cmsSvc = syncData.items.find(s => s.name === "AI Agent Engineering");
  assert.ok(cmsSvc);
  assert.strictEqual(cmsSvc.hsn_code, "998314");
  syncedCatalogId = cmsSvc.id;

  const updRes = await apiCall(`/api/admin/v1/accounts/catalog/${syncedCatalogId}`, "PATCH", {
    default_rate: 100000,
    hsn_code: "998313",
    tax_rate: 18
  });
  assert.strictEqual(updRes.status, 200);
  const upd = await updRes.json();
  assert.strictEqual(upd.item.hsn_code, "998313");
  assert.strictEqual(Number(upd.item.default_rate), 100000);

  // Also verify full TRAI Inc service catalog & tagline-safe sync
  db.sqlite.prepare(
    "INSERT INTO cms_entries (id, content_type, slug, title, status, data_json, created_by, updated_by) VALUES (?, 'service', ?, ?, 'published', ?, 'owner@traiinc.com', 'owner@traiinc.com')"
  ).run("svc-cyber", "cybersecurity", "Zero trust. Total protection.", JSON.stringify({ summary: "Enterprise zero-trust hardening" }));

  const catRes = await (await apiCall("/api/admin/v1/accounts/catalog")).json();
  assert.ok(catRes.items.length >= 41, `Expected >=41 catalog items (services + products + solar), got ${catRes.items.length}`);
  assert.ok(catRes.items.some(i => i.name === "Cybersecurity Audit & Zero-Trust Hardening" && i.hsn_code === "998313"));
  assert.ok(catRes.items.some(i => i.name === "Remote Monitoring Systems & 24/7 Telemetry" && i.hsn_code === "998316"));
  assert.ok(catRes.items.some(i => i.name === "Solar RMS, Nodal API & Tender Telemetry AMC" && i.hsn_code === "998316"));
  assert.ok(catRes.items.some(i => i.name === "TRAI SolarLog-4G RMS Tender Data Logger" && i.hsn_code === "8517"));
  assert.ok(catRes.items.some(i => i.name === "TRAI Pulse-GX Industrial IoT Gateway" && i.hsn_code === "8517"));
  assert.ok(catRes.items.some(i => i.name === "Motion Graphics & Product Explainer Video" && i.hsn_code === "999612"));
  assert.ok(catRes.items.some(i => i.name === "Digital Marketing & Paid Growth Retainer" && i.hsn_code === "998361"));

  const resync = await (await apiCall("/api/admin/v1/accounts/catalog/sync-cms", "POST", {})).json();
  assert.strictEqual(resync.items.some(i => i.name === "Zero trust. Total protection."), false, "CMS marketing tagline must not duplicate mapped Cybersecurity catalog service");
  console.log("PASS Test 3: Website CMS service sync & full 24-service HSN/SAC catalog pricing verified.");
}

// Test 4: Proforma Invoice (PI) omits HSN codes completely + includes bank snapshot
let piId = "";
{
  const piRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-11-28",
    client_name: "Arjun Verma",
    client_company: "Veloce Ops Pvt Ltd",
    tax_mode: "cgst_sgst",
    items: [
      {
        catalog_id: syncedCatalogId,
        name: "AI Agent Engineering",
        hsn_code: "998313", // Even if passed by caller, PI must suppress HSN codes!
        qty: 1,
        unit: "Project",
        rate: 100000,
        discount_pct: 10,
        tax_rate: 18
      }
    ]
  });
  assert.strictEqual(piRes.status, 201);
  const { item: pi } = await piRes.json();
  piId = pi.id;
  assert.strictEqual(pi.doc_number, "PI-TRAI-2026-1128-01");
  assert.strictEqual(pi.show_hsn, false, "Proforma Invoice MUST have show_hsn=false");
  assert.strictEqual(pi.items[0].hsn_code, undefined, "Proforma Invoice items MUST NOT expose hsn_code");
  // Math: 100,000 - 10% = 90,000 taxable; CGST 9% = 8,100; SGST 9% = 8,100; Grand = 106,200
  assert.strictEqual(pi.taxable_amount, 90000);
  assert.strictEqual(pi.cgst_total, 8100);
  assert.strictEqual(pi.sgst_total, 8100);
  assert.strictEqual(pi.grand_total, 106200);
  assert.strictEqual(pi.bank_snapshot.account_number, "125801501377");
  assert.strictEqual(pi.bank_snapshot.ifsc_code, "ICIC0006959");
  assert.strictEqual(pi.bank_snapshot.account_holder_name, "Tushar Rai");
  assert.strictEqual(pi.bank_snapshot.account_type, "Savings Account");
  const previewSameDayRes = await apiCall("/api/admin/v1/accounts/next-number?doc_type=proforma_invoice&issue_date=2026-11-28");
  assert.strictEqual(previewSameDayRes.status, 200);
  assert.strictEqual((await previewSameDayRes.json()).doc_number, "PI-TRAI-2026-1128-02");

  const previewNewDayRes = await apiCall("/api/admin/v1/accounts/next-number?doc_type=proforma_invoice&issue_date=2026-12-22");
  assert.strictEqual(previewNewDayRes.status, 200);
  assert.strictEqual((await previewNewDayRes.json()).doc_number, "PI-TRAI-2026-1222-01");

  const pi2Res = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-11-28",
    client_name: "Same Day Client",
    tax_mode: "none",
    items: [{ name: "Quick Advisory", qty: 1, rate: 1000 }]
  });
  assert.strictEqual(pi2Res.status, 201);
  assert.strictEqual((await pi2Res.json()).item.doc_number, "PI-TRAI-2026-1128-02");

  const piNextDayRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-12-22",
    client_name: "Next Day Client",
    tax_mode: "none",
    items: [{ name: "Quick Advisory", qty: 1, rate: 1000 }]
  });
  assert.strictEqual(piNextDayRes.status, 201);
  assert.strictEqual((await piNextDayRes.json()).item.doc_number, "PI-TRAI-2026-1222-01");

  console.log("PASS Test 4: Proforma Invoice excludes HSN codes & computes GST/bank snapshot accurately.");
}

// Test 5: Convert Proforma Invoice -> Tax Invoice automatically adds catalog HSN code (998313) & marks PI converted
let taxInvoiceId = "";
{
  const convRes = await apiCall(`/api/admin/v1/accounts/invoices/${piId}/convert`, "POST", {
    target_type: "tax_invoice"
  });
  assert.strictEqual(convRes.status, 201);
  const { item: taxInv } = await convRes.json();
  taxInvoiceId = taxInv.id;
  assert.ok(taxInv.doc_number.startsWith("TI-"));
  assert.strictEqual(taxInv.doc_type, "tax_invoice");
  assert.strictEqual(taxInv.source_pi_id, piId);
  assert.strictEqual(taxInv.show_hsn, true, "Tax Invoice MUST show HSN codes");
  assert.strictEqual(taxInv.items[0].hsn_code, "998313", "Converted Tax Invoice must inherit service HSN code from catalog");
  assert.strictEqual(taxInv.grand_total, 106200);
  assert.strictEqual(taxInv.seller_snapshot.dispatch_meta.ref_no_date, "PI-TRAI-2026-1128-01 dt. 28-Nov-2026");
  assert.strictEqual(taxInv.seller_snapshot.dispatch_meta.buyer_order_no, "Against PI");
  assert.strictEqual(taxInv.seller_snapshot.dispatch_meta.mode_of_payment, "Bank Transfer (NEFT / RTGS / UPI)");
  assert.strictEqual(taxInv.seller_snapshot.dispatch_meta.dispatched_through, "Courier / Transporter");

  const srcPi = await (await apiCall(`/api/admin/v1/accounts/invoices/${piId}`)).json();
  assert.strictEqual(srcPi.item.status, "converted");
  console.log("PASS Test 5: PI -> Tax Invoice conversion attaches catalog HSN code and updates PI status.");
}

// Test 6: Sales Invoice with HSN code, IGST/none tax mode, payment recording, and dashboard metrics
{
  const salesRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "sales_invoice",
    client_name: "Global Systems Inc",
    currency: "USD",
    tax_mode: "none",
    items: [
      {
        name: "Enterprise Cloud Advisory",
        hsn_code: "998314",
        qty: 2,
        unit: "Month",
        rate: 2500
      }
    ]
  });
  assert.strictEqual(salesRes.status, 201);
  const { item: salesInv } = await salesRes.json();
  assert.ok(salesInv.doc_number.startsWith("SI-"));
  assert.strictEqual(salesInv.show_hsn, true, "Sales Invoice MUST show HSN codes");
  assert.strictEqual(salesInv.items[0].hsn_code, "998314");
  assert.strictEqual(salesInv.grand_total, 5000);
  assert.strictEqual(salesInv.tax_total, 0);

  const payRes = await apiCall(`/api/admin/v1/accounts/invoices/${taxInvoiceId}/payment`, "POST", {
    mark_full: true,
    payment_reference: "UTR-ICIC-998877"
  });
  assert.strictEqual(payRes.status, 200);
  const paidInv = (await payRes.json()).item;
  assert.strictEqual(paidInv.status, "paid");
  assert.strictEqual(paidInv.balance_due, 0);

  const listRes = await (await apiCall("/api/admin/v1/accounts/invoices")).json();
  assert.strictEqual(listRes.metrics.proforma_count, 3);
  assert.strictEqual(listRes.metrics.tax_invoice_count, 1);
  assert.strictEqual(listRes.metrics.sales_invoice_count, 1);
  assert.strictEqual(listRes.metrics.paid_total, 106200);
  assert.strictEqual(listRes.metrics.outstanding_total, 5000);
  console.log("PASS Test 6: Sales Invoice with HSN, payment recording, and Accounts metrics verified.");
}

// Test 7: Clients Directory, Auto-Save Client on Invoice, Custom Dropdown Presets, & Multi-Bank Accounts
{
  const presetsRes = await (await apiCall("/api/admin/v1/accounts/presets")).json();
  assert.ok(presetsRes.grouped.hsn.some(p => p.value === "998314"));
  assert.ok(presetsRes.grouped.unit.some(p => p.value === "Project"));
  assert.ok(presetsRes.grouped.currency.some(p => p.value === "INR"));

  const addPresetRes = await apiCall("/api/admin/v1/accounts/presets", "POST", {
    category: "hsn",
    value: "998312",
    label: "998312 — Business Consulting Services"
  });
  assert.strictEqual(addPresetRes.status, 201);
  const presetsAfter = await (await apiCall("/api/admin/v1/accounts/presets")).json();
  assert.ok(presetsAfter.grouped.hsn.some(p => p.value === "998312"));

  const bankCreateRes = await apiCall("/api/admin/v1/accounts/banks", "POST", {
    account_holder_name: "Trai Inc",
    bank_name: "ICICI Bank Current",
    account_number: "125805009999",
    ifsc_code: "ICIC0006959",
    branch_name: "Lucknow - Central Academy",
    account_type: "Current Account"
  });
  assert.strictEqual(bankCreateRes.status, 201);
  const { item: secondBank } = await bankCreateRes.json();

  const invWithClientAndBankRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "tax_invoice",
    client_name: "Meera Nair",
    client_company: "FinScale Labs",
    client_email: "billing@finscale.io",
    client_state: "Karnataka",
    client_state_code: "29",
    place_of_supply: "Karnataka (29)",
    tax_mode: "igst",
    bank_account_id: secondBank.id,
    save_client: true,
    items: [
      {
        name: "Technical Advisory",
        hsn_code: "998312",
        qty: 1,
        unit: "Month",
        rate: 50000,
        tax_rate: 18
      }
    ]
  });
  assert.strictEqual(invWithClientAndBankRes.status, 201);
  const createdInv = (await invWithClientAndBankRes.json()).item;
  assert.strictEqual(createdInv.bank_snapshot.account_number, "125805009999");
  assert.strictEqual(createdInv.igst_total, 9000);
  assert.strictEqual(createdInv.items[0].hsn_code, "998312");

  const clientsRes = await (await apiCall("/api/admin/v1/accounts/clients")).json();
  assert.ok(clientsRes.items.some(c => c.email === "billing@finscale.io" && c.company === "FinScale Labs"));
  console.log("PASS Test 7: Clients directory auto-save, custom HSN/unit/currency presets, and multi-bank selection verified.");
}

// Test 8: Client Contact Person Name, Contact Number, WhatsApp Number & WhatsApp PDF Delivery (manual_share + Cloud API)
{
  const cliCreateRes = await apiCall("/api/admin/v1/accounts/clients", "POST", {
    name: "Apex Renewables Pvt Ltd",
    company: "Apex Renewables Pvt Ltd",
    contact_person: "Vikram Patel",
    email: "accounts@apexrenew.in",
    phone: "+91 98111 22334",
    whatsapp_number: "9876543210",
    state_name: "Gujarat",
    state_code: "24"
  });
  assert.strictEqual(cliCreateRes.status, 201);
  const { item: waClient } = await cliCreateRes.json();
  assert.strictEqual(waClient.contact_person, "Vikram Patel");
  assert.strictEqual(waClient.phone, "+91 98111 22334");
  assert.strictEqual(waClient.whatsapp_number, "9876543210");

  const waPiRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-12-22",
    client_name: waClient.name,
    client_company: waClient.company,
    client_contact_person: waClient.contact_person,
    client_email: waClient.email,
    client_phone: waClient.phone,
    client_whatsapp: waClient.whatsapp_number,
    tax_mode: "igst",
    items: [{ name: "Solar RMS Controller", qty: 2, unit: "Nos", rate: 15000, tax_rate: 18 }]
  });
  assert.strictEqual(waPiRes.status, 201);
  const { item: waPi } = await waPiRes.json();
  assert.strictEqual(waPi.client_contact_person, "Vikram Patel");
  assert.strictEqual(waPi.client_whatsapp, "9876543210");

  // Converting PI -> Tax Invoice carries forward contact person & WhatsApp number
  const waConvRes = await apiCall(`/api/admin/v1/accounts/invoices/${waPi.id}/convert`, "POST", {
    target_type: "tax_invoice",
    issue_date: "2026-12-22"
  });
  assert.strictEqual(waConvRes.status, 201);
  const { item: waTaxInv } = await waConvRes.json();
  assert.strictEqual(waTaxInv.client_contact_person, "Vikram Patel");
  assert.strictEqual(waTaxInv.client_whatsapp, "9876543210");

  // Mode 1: manual_share (Download PDF & Open WhatsApp)
  const manualRes = await apiCall(`/api/admin/v1/accounts/invoices/${waTaxInv.id}/send-whatsapp`, "POST", {
    mode: "manual_share",
    whatsapp_number: "9876543210",
    client_contact_person: "Vikram Patel",
    caption: "Please find Tax Invoice attached",
    filename: `${waTaxInv.doc_number}.pdf`
  });
  assert.strictEqual(manualRes.status, 200);
  const manualData = await manualRes.json();
  assert.strictEqual(manualData.digits, "919876543210");
  assert.ok(manualData.wa_url.startsWith("https://wa.me/919876543210?text="));
  assert.strictEqual(manualData.item.status, "sent");
  assert.ok(manualData.item.whatsapp_sent_at);

  // Save Meta WhatsApp Cloud API config & ensure encrypted token is never returned
  const waCfgRes = await apiCall("/api/admin/v1/accounts/profile", "PATCH", {
    whatsapp_business_number: "+91 79054 95478",
    whatsapp_phone_number_id: "482910472819204",
    whatsapp_access_token: "EAAG_MOCK_WA_TOKEN_12345"
  });
  assert.strictEqual(waCfgRes.status, 200);
  const waCfg = (await waCfgRes.json()).profile;
  assert.strictEqual(waCfg.whatsapp_configured, true);
  assert.strictEqual(waCfg.whatsapp_access_token_enc, undefined, "Encrypted WhatsApp token must NEVER leak in profile JSON");

  // Mode 2: cloud_api auto-send PDF via Meta Graph API
  const origFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url: String(url), method: opts?.method, body: opts?.body });
    if (String(url).endsWith("/media")) {
      return new Response(JSON.stringify({ id: "wa-media-999" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (String(url).endsWith("/messages")) {
      return new Response(JSON.stringify({ messages: [{ id: "wamid.HBgMOTE5ODc2" }] }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return origFetch(url, opts);
  };
  try {
    const cloudRes = await apiCall(`/api/admin/v1/accounts/invoices/${waPi.id}/send-whatsapp`, "POST", {
      mode: "cloud_api",
      whatsapp_number: "+91 98765 43210",
      client_contact_person: "Vikram Patel",
      filename: `${waPi.doc_number}.pdf`,
      caption: "Attached Proforma Invoice PDF",
      pdf_base64: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n").toString("base64")
    });
    assert.strictEqual(cloudRes.status, 200);
    const cloudData = await cloudRes.json();
    assert.strictEqual(cloudData.mode, "cloud_api");
    assert.strictEqual(cloudData.message_id, "wamid.HBgMOTE5ODc2");
    assert.strictEqual(calls.length, 2);
    assert.ok(calls[0].url.includes("/v21.0/482910472819204/media"));
    assert.ok(calls[1].url.includes("/v21.0/482910472819204/messages"));
    const sentPayload = JSON.parse(calls[1].body);
    assert.strictEqual(sentPayload.to, "919876543210");
    assert.strictEqual(sentPayload.type, "document");
    assert.strictEqual(sentPayload.document.id, "wa-media-999");
    assert.strictEqual(sentPayload.document.filename, `${waPi.doc_number}.pdf`);
  } finally {
    globalThis.fetch = origFetch;
  }
  console.log("PASS Test 8: Client contact person, contact/WhatsApp numbers & WhatsApp PDF delivery (manual + Cloud API) verified.");
}

// Test 9: Payment Received Date, Mode, Transaction No. & Generate Invoice against PI with Payment Details
{
  const paidPiRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-12-20",
    client_name: "Neha Gupta",
    client_company: "Solarix EPC India",
    client_contact_person: "Neha Gupta",
    client_phone: "+91 98180 11223",
    client_whatsapp: "+91 98180 11223",
    tax_mode: "igst",
    items: [{ name: "DG-PV Controller", qty: 1, unit: "Set", rate: 100000, tax_rate: 18 }]
  });
  assert.strictEqual(paidPiRes.status, 201);
  const { item: paidPi } = await paidPiRes.json();

  // Record payment details directly during PI -> Tax Invoice generation
  const genRes = await apiCall(`/api/admin/v1/accounts/invoices/${paidPi.id}/convert`, "POST", {
    target_type: "tax_invoice",
    issue_date: "2026-12-21",
    eway_bill_no: "481797814184",
    irn_no: "e695429c4e313c4417a66c8c94a1ca3b11c2c86a739769431cb6703b15467ded",
    payment_details: {
      amount_paid: 118000,
      payment_date: "2026-12-21",
      payment_mode: "UPI",
      payment_reference: "435612894012",
      mark_full: true
    }
  });
  assert.strictEqual(genRes.status, 201);
  const { item: genTaxInv } = await genRes.json();
  assert.strictEqual(genTaxInv.issue_date, "2026-12-21");
  assert.strictEqual(genTaxInv.status, "paid");
  assert.strictEqual(genTaxInv.amount_paid, 118000);
  assert.strictEqual(genTaxInv.balance_due, 0);
  assert.strictEqual(genTaxInv.payment_date, "2026-12-21");
  assert.strictEqual(genTaxInv.payment_mode, "UPI");
  assert.strictEqual(genTaxInv.payment_reference, "435612894012");
  assert.strictEqual(genTaxInv.seller_snapshot.dispatch_meta.eway_bill_no, "481797814184");
  assert.strictEqual(genTaxInv.seller_snapshot.dispatch_meta.irn_no, "e695429c4e313c4417a66c8c94a1ca3b11c2c86a739769431cb6703b15467ded");
  assert.ok(genTaxInv.seller_snapshot.dispatch_meta.mode_of_payment.includes("UPI"));

  const updatedSourcePi = (await (await apiCall(`/api/admin/v1/accounts/invoices/${paidPi.id}`)).json()).item;
  assert.strictEqual(updatedSourcePi.status, "converted");
  assert.strictEqual(updatedSourcePi.amount_paid, 118000);
  assert.strictEqual(updatedSourcePi.payment_date, "2026-12-21");
  assert.strictEqual(updatedSourcePi.payment_mode, "UPI");
  assert.strictEqual(updatedSourcePi.payment_reference, "435612894012");

  // Editing metadata on an already-converted PI must preserve converted status and succeed
  const editConvertedRes = await apiCall(`/api/admin/v1/accounts/invoices/${paidPi.id}`, "PATCH", {
    status: "converted",
    dispatch_meta: { ref_no_date: `${genTaxInv.doc_number} dt. 21-Dec-2026` }
  });
  assert.strictEqual(editConvertedRes.status, 200);
  assert.strictEqual((await editConvertedRes.json()).item.status, "converted");

  // Also test partial payment on invoice via POST /payment
  const partPiRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-12-20",
    client_name: "Kiran Rao",
    tax_mode: "cgst_sgst",
    items: [{ name: "Cloud Portal", qty: 1, unit: "Job", rate: 50000, tax_rate: 18 }]
  });
  const partPi = (await partPiRes.json()).item;
  const partPayRes = await apiCall(`/api/admin/v1/accounts/invoices/${partPi.id}/payment`, "POST", {
    amount_paid: 30000,
    status: "partially_paid",
    payment_date: "2026-12-22",
    payment_mode: "NEFT",
    payment_reference: "ICICR202612229901"
  });
  assert.strictEqual(partPayRes.status, 200);
  const partPiUpdated = (await partPayRes.json()).item;
  assert.strictEqual(partPiUpdated.payment_date, "2026-12-22");
  assert.strictEqual(partPiUpdated.payment_mode, "NEFT");
  assert.strictEqual(partPiUpdated.payment_reference, "ICICR202612229901");

  const partSalesRes = await apiCall(`/api/admin/v1/accounts/invoices/${partPi.id}/convert`, "POST", {
    target_type: "sales_invoice"
  });
  assert.strictEqual(partSalesRes.status, 201);
  const partSalesInv = (await partSalesRes.json()).item;
  assert.strictEqual(partSalesInv.status, "partially_paid");
  assert.strictEqual(partSalesInv.amount_paid, 30000);
  assert.strictEqual(partSalesInv.balance_due, 29000);
  assert.strictEqual(partSalesInv.payment_date, "2026-12-22");
  assert.strictEqual(partSalesInv.payment_mode, "NEFT");
  assert.strictEqual(partSalesInv.payment_reference, "ICICR202612229901");
  assert.ok(Array.isArray(partSalesInv.payment_history) && partSalesInv.payment_history.length === 1);

  // Second partial installment via add_partial: 30000 + 15000 = 45000 paid, 14000 pending
  const partPayRes2 = await apiCall(`/api/admin/v1/accounts/invoices/${partSalesInv.id}/payment`, "POST", {
    amount_paid: 15000,
    add_partial: true,
    status: "partially_paid",
    payment_date: "2026-12-23",
    payment_mode: "UPI",
    payment_reference: "UPI-INST-2"
  });
  assert.strictEqual(partPayRes2.status, 200);
  const partSalesInst2 = (await partPayRes2.json()).item;
  assert.strictEqual(partSalesInst2.status, "partially_paid");
  assert.strictEqual(partSalesInst2.amount_paid, 45000);
  assert.strictEqual(partSalesInst2.balance_due, 14000);
  assert.strictEqual(partSalesInst2.payment_history.length, 2);

  // Final settlement installment via add_partial: 45000 + 14000 = 59000 paid, 0 pending
  const partPayRes3 = await apiCall(`/api/admin/v1/accounts/invoices/${partSalesInv.id}/payment`, "POST", {
    amount_paid: 14000,
    add_partial: true,
    payment_date: "2026-12-24",
    payment_mode: "IMPS",
    payment_reference: "IMPS-FINAL-3"
  });
  assert.strictEqual(partPayRes3.status, 200);
  const partSalesSettled = (await partPayRes3.json()).item;
  assert.strictEqual(partSalesSettled.status, "paid");
  assert.strictEqual(partSalesSettled.amount_paid, 59000);
  assert.strictEqual(partSalesSettled.balance_due, 0);
  assert.strictEqual(partSalesSettled.payment_history.length, 3);

  // Inline partial payment during PI -> Tax Invoice conversion (must not overwrite partial to full)
  const convPartPiRes = await apiCall("/api/admin/v1/accounts/invoices", "POST", {
    doc_type: "proforma_invoice",
    issue_date: "2026-12-20",
    client_name: "Inline Partial Co",
    tax_mode: "cgst_sgst",
    items: [
      { name: "Inline Partial Service", hsn_sac: "998314", qty: 1, unit: "Job", rate: 50000, tax_rate: 18 }
    ]
  });
  assert.strictEqual(convPartPiRes.status, 201);
  const convPartPi = (await convPartPiRes.json()).item;

  const convPartRes = await apiCall(`/api/admin/v1/accounts/invoices/${convPartPi.id}/convert`, "POST", {
    target_type: "tax_invoice",
    payment_details: {
      amount_paid: 20000,
      payment_date: "2026-12-22",
      payment_mode: "UPI",
      payment_reference: "PARTIAL-UTR-1",
      mark_full: false
    }
  });
  assert.strictEqual(convPartRes.status, 201);
  const convPartInv = (await convPartRes.json()).item;
  assert.strictEqual(convPartInv.status, "partially_paid");
  assert.strictEqual(convPartInv.amount_paid, 20000);
  assert.strictEqual(convPartInv.balance_due, 39000);
  assert.ok(Array.isArray(convPartInv.payment_history) && convPartInv.payment_history.length === 1);

  // Composer dropdown presets (dispatch_payment_mode, buyer_order_preset, dispatched_through, destination, scope_preset, discount_preset, expanded payment_mode)
  const compPresetsRes = await (await apiCall("/api/admin/v1/accounts/presets")).json();
  assert.ok(compPresetsRes.grouped.dispatch_payment_mode?.length >= 20);
  assert.ok(compPresetsRes.grouped.buyer_order_preset?.length >= 10);
  assert.ok(compPresetsRes.grouped.dispatched_through?.length >= 10);
  assert.ok(compPresetsRes.grouped.destination?.length >= 18);
  assert.ok(compPresetsRes.grouped.scope_preset?.length >= 5);
  assert.ok(compPresetsRes.grouped.discount_preset?.length >= 8);
  assert.ok(compPresetsRes.grouped.payment_mode?.length >= 14);

  const customDestRes = await apiCall("/api/admin/v1/accounts/presets", "POST", {
    category: "destination",
    value: "Jaipur, Rajasthan",
    label: "Jaipur, Rajasthan"
  });
  assert.strictEqual(customDestRes.status, 201);
  const customDest = (await customDestRes.json()).item;
  assert.strictEqual(customDest.category, "destination");
  assert.strictEqual(customDest.value, "Jaipur, Rajasthan");

  const customPoRes = await apiCall("/api/admin/v1/accounts/presets", "POST", {
    category: "buyer_order_preset",
    value: "NHPC/2026/PO-441"
  });
  assert.strictEqual(customPoRes.status, 201);

  const compAfterRes = await (await apiCall("/api/admin/v1/accounts/presets")).json();
  assert.ok(compAfterRes.grouped.destination.some(p => p.value === "Jaipur, Rajasthan"));
  assert.ok(compAfterRes.grouped.buyer_order_preset.some(p => p.value === "NHPC/2026/PO-441"));

  const delDestRes = await apiCall(`/api/admin/v1/accounts/presets/${customDest.id}`, "DELETE");
  assert.strictEqual(delDestRes.status, 200);
  console.log("PASS Test 9: Payment received date, mode, UTR, partial installments, composer dropdown presets & PI-to-invoice conversion verified.");
}

console.log("\nALL 9 ACCOUNTS, PROFORMA INVOICE, TAX INVOICE & SALES INVOICE API TESTS PASSED!");
