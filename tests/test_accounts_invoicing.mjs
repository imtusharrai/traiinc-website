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

console.log("\nALL 7 ACCOUNTS, PROFORMA INVOICE, TAX INVOICE & SALES INVOICE API TESTS PASSED!");
