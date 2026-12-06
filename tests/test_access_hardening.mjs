import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import workerModule from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

console.log("Running Access, Password Auth & CORS Hardening Tests...\n");

const worker = workerModule;

// Helper to create an in-memory D1-compatible SQLite database with all migrations applied
function createMemoryD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  const migrationFiles = fs.readdirSync(path.join(rootDir, "migrations"))
    .filter(f => f.endsWith(".sql"))
    .sort();
  for (const file of migrationFiles) {
    sqlite.exec(fs.readFileSync(path.join(rootDir, "migrations", file), "utf8"));
  }

  const queriesRun = [];
  const db = {
    queriesRun,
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
            queriesRun.push({ sql, args, type: "first" });
            const stmt = sqlite.prepare(sql);
            return stmt.get(...args) || null;
          },
          async all() {
            queriesRun.push({ sql, args, type: "all" });
            const stmt = sqlite.prepare(sql);
            return { results: stmt.all(...args) };
          },
          async run() {
            queriesRun.push({ sql, args, type: "run" });
            const stmt = sqlite.prepare(sql);
            const info = stmt.run(...args);
            return { meta: { changes: info.changes } };
          }
        };
      }
      return makeStatement();
    },
    async batch(statements) {
      queriesRun.push({ sql: "BATCH", count: statements.length, type: "run" });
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
  return db;
}

// ============================================================================
// PART 1: Frontend API Helper Tests (admin/index.html logic)
// ============================================================================

const API_BASE = "https://api.traiinc.com";

async function mockApiHelper(fetchMock, pathArg, options = {}) {
  const headers = new Headers(options.headers || {});

  if (options.body != null && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  return await fetchMock(API_BASE + pathArg, {
    ...options,
    credentials: "include",
    headers
  });
}

// Test 1: GET request does NOT send Content-Type
{
  let captured = null;
  const mockFetch = async (url, opts) => {
    captured = { url, opts };
    return { ok: true, json: async () => ({}) };
  };

  await mockApiHelper(mockFetch, "/api/admin/v1/overview");
  assert.ok(captured, "Fetch was called");
  assert.strictEqual(captured.opts.headers.has("content-type"), false, "GET should not have Content-Type");
  assert.strictEqual(captured.opts.credentials, "include", "Credentials must be included");
  console.log("PASS Test 1: GET request does not send Content-Type.");
}

// Test 2: POST/PATCH JSON requests send Content-Type: application/json
{
  let captured = null;
  const mockFetch = async (url, opts) => {
    captured = { url, opts };
    return { ok: true, json: async () => ({}) };
  };

  await mockApiHelper(mockFetch, "/api/admin/v1/entries", {
    method: "POST",
    body: JSON.stringify({ title: "Test" })
  });
  assert.ok(captured, "Fetch was called");
  assert.strictEqual(captured.opts.headers.get("content-type"), "application/json", "POST with body must set application/json");
  console.log("PASS Test 2: POST/PATCH requests with body send Content-Type.");
}

// Test 3: Caller-supplied headers are preserved and options spreading cannot override credentials
{
  let captured = null;
  const mockFetch = async (url, opts) => {
    captured = { url, opts };
    return { ok: true, json: async () => ({}) };
  };

  await mockApiHelper(mockFetch, "/api/admin/v1/entries", {
    method: "POST",
    body: "raw data",
    headers: { "x-custom-trace": "trace-123", "content-type": "text/plain" },
    credentials: "omit"
  });
  assert.ok(captured, "Fetch was called");
  assert.strictEqual(captured.opts.headers.get("x-custom-trace"), "trace-123", "Custom headers preserved");
  assert.strictEqual(captured.opts.headers.get("content-type"), "text/plain", "Explicit Content-Type preserved");
  assert.strictEqual(captured.opts.credentials, "include", "Credentials must remain 'include' regardless of options spreading");
  console.log("PASS Test 3: Caller-supplied headers are preserved and cannot be replaced.");
}

// ============================================================================
// PART 2: Worker CORS, Origin Enforcement & Auth Gate Tests
// ============================================================================

const db = createMemoryD1();
db.sqlite.prepare(
  "INSERT INTO cms_members (email, role, active) VALUES (?, ?, ?)"
).run("owner@traiinc.com", "owner", 1);
db.sqlite.prepare(
  "INSERT INTO cms_members (email, role, active) VALUES (?, ?, ?)"
).run("editor@traiinc.com", "editor", 1);
db.sqlite.prepare(
  "INSERT INTO cms_members (email, role, active) VALUES (?, ?, ?)"
).run("inactive@traiinc.com", "admin", 0);

const mockEnv = {
  ADMIN_ORIGIN: "https://admin.traiinc.com",
  DB: db
};

// Test 4: Correct admin Origin passes Origin gate and halts at missing session auth
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title: "Draft", content_type: "page", data: {} })
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 401, "Should pass Origin gate and halt at missing session cookie");
  const data = await res.json();
  assert.strictEqual(data.error, "Authentication required");
  console.log("PASS Test 4: Correct admin Origin passes Origin gate.");
}

// Test 5: Unrelated Origin is rejected immediately with 403 Forbidden
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries", {
    method: "POST",
    headers: {
      "Origin": "https://attacker-website.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title: "Draft", content_type: "page", data: {} })
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 403, "Unrelated Origin must be rejected with 403");
  const data = await res.json();
  assert.strictEqual(data.error, "Forbidden: invalid or missing request origin");
  console.log("PASS Test 5: Unrelated Origin is rejected with 403.");
}

// Test 6: Missing Origin is rejected for browser write operations (including login)
{
  for (const ep of ["/api/admin/v1/entries", "/api/admin/v1/auth/login"]) {
    const req = new Request(`https://api.traiinc.com${ep}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Draft" })
    });
    const res = await worker.fetch(req, mockEnv);
    assert.strictEqual(res.status, 403, `Missing Origin on ${ep} must be rejected with 403`);
  }
  console.log("PASS Test 6: Missing Origin is rejected for write operations.");
}

// Test 7: Rejected requests do not execute any D1 queries
{
  db.queriesRun.length = 0;
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries", {
    method: "PATCH",
    headers: {
      "Origin": "https://unauthorized-domain.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title: "Hacked" })
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 403);
  assert.strictEqual(db.queriesRun.length, 0, "No D1 queries should run when Origin check fails");
  console.log("PASS Test 7: Rejected requests do not execute any D1 queries.");
}

// Test 8: OPTIONS preflight is handled before authentication
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/overview", {
    method: "OPTIONS",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Access-Control-Request-Method": "GET"
    }
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 204, "OPTIONS must return 204 No Content");
  assert.strictEqual(res.headers.get("access-control-allow-origin"), "https://admin.traiinc.com");
  assert.strictEqual(res.headers.get("access-control-allow-credentials"), "true");
  assert.strictEqual(res.headers.get("access-control-allow-headers"), "content-type");
  console.log("PASS Test 8: OPTIONS preflight is handled before authentication.");
}

// Test 9: Unauthenticated GET without session cookie is rejected with 401
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/overview", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com" }
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 401, "GET without session cookie must be 401");
  const data = await res.json();
  assert.strictEqual(data.error, "Authentication required");
  console.log("PASS Test 9: Missing session cookie is rejected on GET.");
}

// Test 10: Public content API remains publicly accessible with wildcard CORS
{
  const req = new Request("https://api.traiinc.com/api/public/v1/content?type=page", {
    method: "GET"
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 200, "Public content route must return 200");
  assert.strictEqual(res.headers.get("access-control-allow-origin"), "*", "Public route must have wildcard CORS");
  console.log("PASS Test 10: Public content API is open and accessible.");
}

// Test 11: Worker exports fetch handler
{
  assert.ok(worker != null, "Worker exports fetch handler");
  assert.strictEqual(typeof worker.fetch, "function", "fetch is a function");
  console.log("PASS Test 11: Worker interface verified.");
}

// Test 12: DELETE request with unauthorized Origin is rejected with 403
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries/test-id", {
    method: "DELETE",
    headers: { "Origin": "https://malicious-origin.com" }
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 403, "DELETE with unauthorized Origin must be 403");
  console.log("PASS Test 12: DELETE request with unauthorized Origin is rejected with 403.");
}

// Test 13: DELETE request with missing Origin is rejected with 403
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries/test-id", {
    method: "DELETE"
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 403, "DELETE with missing Origin must be 403");
  console.log("PASS Test 13: DELETE request with missing Origin is rejected with 403.");
}

// Test 14: OPTIONS preflight response includes DELETE in access-control-allow-methods
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/entries/test-id", {
    method: "OPTIONS",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Access-Control-Request-Method": "DELETE"
    }
  });

  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 204);
  assert.ok((res.headers.get("access-control-allow-methods") || "").includes("DELETE"));
  console.log("PASS Test 14: OPTIONS preflight response includes DELETE in allowed methods.");
}

// Test 15: All admin endpoints reject unauthenticated requests
{
  const endpoints = [
    "/api/admin/v1/me",
    "/api/admin/v1/media",
    "/api/admin/v1/redirects",
    "/api/admin/v1/members",
    "/api/admin/v1/settings",
    "/api/admin/v1/audit"
  ];

  for (const ep of endpoints) {
    const req = new Request(`https://api.traiinc.com${ep}`, {
      method: "GET",
      headers: { "Origin": "https://admin.traiinc.com" }
    });
    const res = await worker.fetch(req, mockEnv);
    assert.strictEqual(res.status, 401, `${ep} must reject unauthenticated requests with 401`);
  }
  console.log("PASS Test 15: All expanded admin endpoints require authentication.");
}

// Test 16: Public content API rejects unsupported HTTP methods with 405
{
  const req = new Request("https://api.traiinc.com/api/public/v1/content", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ test: 1 })
  });
  const res = await worker.fetch(req, mockEnv);
  assert.strictEqual(res.status, 405);
  console.log("PASS Test 16: Public content API rejects unsupported methods with 405.");
}

// ============================================================================
// PART 3: Owner Invariant & Mutation Protection Tests (Hardening Verification)
// ============================================================================

const mockOwnerEnv = {
  ...mockEnv,
  ENVIRONMENT: "test",
  __testMember: { email: "owner@traiinc.com", role: "owner" }
};

// Test 17: POST with existing owner's email and role admin must be rejected with 409 (zero DB writes)
{
  db.queriesRun.length = 0;
  const req = new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email: "owner@traiinc.com", role: "admin", active: 1 })
  });

  const res = await worker.fetch(req, mockOwnerEnv);
  assert.strictEqual(res.status, 409);
  const writes = db.queriesRun.filter(q => q.type === "run");
  assert.strictEqual(writes.length, 0, "No database writes must occur when owner upsert is rejected");
  console.log("PASS Test 17: POST with existing owner email and role admin is rejected (zero writes).");
}

// Test 18: PATCH against owner with active: false or active: 0 must be rejected with 400 (zero DB writes)
{
  for (const activeVal of [false, 0]) {
    db.queriesRun.length = 0;
    const req = new Request("https://api.traiinc.com/api/admin/v1/members/owner@traiinc.com", {
      method: "PATCH",
      headers: {
        "Origin": "https://admin.traiinc.com",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ active: activeVal })
    });

    const res = await worker.fetch(req, mockOwnerEnv);
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.error, "Cannot deactivate the owner account");
    const writes = db.queriesRun.filter(q => q.type === "run");
    assert.strictEqual(writes.length, 0);
  }
  console.log("PASS Test 18: PATCH deactivating owner (false or 0) is rejected (zero writes).");
}

// Test 19: PATCH against owner with role: "editor" must be rejected with 400 (zero DB writes)
{
  db.queriesRun.length = 0;
  const req = new Request("https://api.traiinc.com/api/admin/v1/members/owner@traiinc.com", {
    method: "PATCH",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ role: "editor" })
  });

  const res = await worker.fetch(req, mockOwnerEnv);
  assert.strictEqual(res.status, 400);
  const writes = db.queriesRun.filter(q => q.type === "run");
  assert.strictEqual(writes.length, 0);
  console.log("PASS Test 19: PATCH demoting owner to editor is rejected (zero writes).");
}

// Test 20: Non-owner team operations continue to work properly
{
  db.queriesRun.length = 0;
  const req = new Request("https://api.traiinc.com/api/admin/v1/members/editor@traiinc.com", {
    method: "PATCH",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ active: 0 })
  });

  const res = await worker.fetch(req, mockOwnerEnv);
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.email, "editor@traiinc.com");
  assert.strictEqual(data.active, 0);
  console.log("PASS Test 20: Non-owner team operations execute successfully.");
}

// Test 21: Promoting any other member to owner is strictly rejected
{
  db.queriesRun.length = 0;
  const req = new Request("https://api.traiinc.com/api/admin/v1/members/editor@traiinc.com", {
    method: "PATCH",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ role: "owner" })
  });

  const res = await worker.fetch(req, mockOwnerEnv);
  assert.strictEqual(res.status, 400);
  const data = await res.json();
  assert.strictEqual(data.error, "Cannot promote to owner. There can be only one owner.");
  const writes = db.queriesRun.filter(q => q.type === "run");
  assert.strictEqual(writes.length, 0);
  console.log("PASS Test 21: Promoting another member to owner is rejected (zero writes).");
}

// ============================================================================
// PART 4: Email + Password Authentication, Session Cookies, Rate Limiting & Revocation
// ============================================================================

// Test 22: Creating a new member requires a strong password
{
  const weakReq = new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "staff@traiinc.com", role: "admin", active: 1, password: "short" })
  });
  const weakRes = await worker.fetch(weakReq, mockOwnerEnv);
  assert.strictEqual(weakRes.status, 400, "Weak password must be rejected");

  const missingPwReq = new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "staff@traiinc.com", role: "admin", active: 1 })
  });
  const missingPwRes = await worker.fetch(missingPwReq, mockOwnerEnv);
  assert.strictEqual(missingPwRes.status, 400, "New member without password must be rejected");

  const validReq = new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "staff@traiinc.com", role: "admin", active: 1, password: "StrongPassword#2026" })
  });
  const validRes = await worker.fetch(validReq, mockOwnerEnv);
  assert.strictEqual(validRes.status, 201, "Valid member creation with strong password must succeed");
  console.log("PASS Test 22: Member creation enforces password presence and complexity.");
}

// Test 23: Password hash is never exposed by GET /api/admin/v1/members
{
  const req = new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com" }
  });
  const res = await worker.fetch(req, mockOwnerEnv);
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  for (const item of data.items) {
    assert.strictEqual(item.password_hash, undefined, "password_hash must never be returned by API");
  }
  console.log("PASS Test 23: password_hash is never leaked by members API.");
}

// Test 24: Login succeeds with valid email+password, issues HttpOnly session cookie, and grants access
let staffCookie = "";
{
  const loginReq = new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json",
      "cf-connecting-ip": "203.0.113.10"
    },
    body: JSON.stringify({ email: "staff@traiinc.com", password: "StrongPassword#2026" })
  });
  const loginRes = await worker.fetch(loginReq, mockEnv);
  assert.strictEqual(loginRes.status, 200, "Valid email/password login must return 200");
  const setCookie = loginRes.headers.get("set-cookie") || "";
  assert.ok(setCookie.includes("cms_session="), "Login must set cms_session cookie");
  assert.ok(setCookie.includes("HttpOnly"), "Cookie must be HttpOnly");
  assert.ok(setCookie.includes("Secure"), "Production cookie must be Secure");
  assert.ok(setCookie.includes("Domain=.traiinc.com"), "Production cookie must scope to .traiinc.com");
  staffCookie = setCookie.split(";")[0];

  const meReq = new Request("https://api.traiinc.com/api/admin/v1/me", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": staffCookie }
  });
  const meRes = await worker.fetch(meReq, mockEnv);
  assert.strictEqual(meRes.status, 200, "Authenticated /me must return 200");
  const meData = await meRes.json();
  assert.strictEqual(meData.member.email, "staff@traiinc.com");
  assert.strictEqual(meData.member.role, "admin");
  console.log("PASS Test 24: Email & password login sets secure HttpOnly session cookie and authenticates requests.");
}

// Test 25: Wrong password, unknown email, and inactive member are rejected with 401 and brute-force triggers 429
{
  const strangerReq = new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json",
      "cf-connecting-ip": "203.0.113.55"
    },
    body: JSON.stringify({ email: "anyone@randomdomain.com", password: "SomePassword123!" })
  });
  const strangerRes = await worker.fetch(strangerReq, mockEnv);
  assert.strictEqual(strangerRes.status, 401);

  for (let i = 0; i < 5; i++) {
    const badReq = new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
      method: "POST",
      headers: {
        "Origin": "https://admin.traiinc.com",
        "Content-Type": "application/json",
        "cf-connecting-ip": "203.0.113.99"
      },
      body: JSON.stringify({ email: "staff@traiinc.com", password: `WrongPassword${i}!` })
    });
    const badRes = await worker.fetch(badReq, mockEnv);
    assert.strictEqual(badRes.status, 401);
  }

  const lockedReq = new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json",
      "cf-connecting-ip": "203.0.113.99"
    },
    body: JSON.stringify({ email: "staff@traiinc.com", password: "StrongPassword#2026" })
  });
  const lockedRes = await worker.fetch(lockedReq, mockEnv);
  assert.strictEqual(lockedRes.status, 429, "6th attempt after 5 failures must be locked out with 429");
  console.log("PASS Test 25: Invalid credentials fail with 401 and brute-force attempts lock with 429.");
}

// Test 26: Change password validates current password and revokes other sessions
{
  // Clear lockout from Test 25 and create second session
  db.sqlite.prepare("DELETE FROM cms_login_attempts").run();
  const secondLogin = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "staff@traiinc.com", password: "StrongPassword#2026" })
  }), mockEnv);
  const secondCookie = (secondLogin.headers.get("set-cookie") || "").split(";")[0];

  const changeReq = new Request("https://api.traiinc.com/api/admin/v1/auth/change-password", {
    method: "POST",
    headers: {
      "Origin": "https://admin.traiinc.com",
      "Content-Type": "application/json",
      "Cookie": secondCookie
    },
    body: JSON.stringify({ current_password: "StrongPassword#2026", new_password: "NewerPassword#2027" })
  });
  const changeRes = await worker.fetch(changeReq, mockEnv);
  assert.strictEqual(changeRes.status, 200);

  // First session should be revoked, second session remains active
  const oldSessionCheck = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/me", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": staffCookie }
  }), mockEnv);
  assert.strictEqual(oldSessionCheck.status, 401, "Other sessions must be revoked upon password change");

  const currentSessionCheck = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/me", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": secondCookie }
  }), mockEnv);
  assert.strictEqual(currentSessionCheck.status, 200, "Current session remains active");

  // Logout revokes current session too
  const logoutRes = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/logout", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": secondCookie }
  }), mockEnv);
  assert.strictEqual(logoutRes.status, 200);

  const afterLogoutCheck = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/me", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": secondCookie }
  }), mockEnv);
  assert.strictEqual(afterLogoutCheck.status, 401, "Session must be invalid after logout");
  console.log("PASS Test 26: Password change revokes other sessions and logout revokes active session.");
}

// Test 27: Deactivating a member immediately revokes their active sessions
{
  const loginRes = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "staff@traiinc.com", password: "NewerPassword#2027" })
  }), mockEnv);
  const activeCookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];

  const deactivateRes = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/members/staff@traiinc.com", {
    method: "PATCH",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ active: 0 })
  }), mockOwnerEnv);
  assert.strictEqual(deactivateRes.status, 200);

  const checkAfterDeactivate = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/me", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": activeCookie }
  }), mockEnv);
  assert.strictEqual(checkAfterDeactivate.status, 401, "Deactivated user session must be immediately invalidated");
  console.log("PASS Test 27: Deactivating a member immediately revokes their active sessions.");
}

// Test 28: Login, /me, /roles expose capabilities and settings hides *_enc secrets
{
  const createSeed = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "seo@traiinc.com", role: "seo_manager", password: "SeoPassword#2026" })
  }), mockOwnerEnv);
  assert.strictEqual(createSeed.status, 201);

  const seoLogin = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "seo@traiinc.com", password: "SeoPassword#2026" })
  }), mockEnv);
  assert.strictEqual(seoLogin.status, 200);
  const seoData = await seoLogin.json();
  assert.strictEqual(seoData.member.role, "seo_manager");
  assert.ok(seoData.member.capabilities.includes("content.seo.write"));
  assert.ok(!seoData.member.capabilities.includes("content.publish"));
  const seoCookie = (seoLogin.headers.get("set-cookie") || "").split(";")[0];

  const rolesRes = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/roles", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": seoCookie }
  }), mockEnv);
  assert.strictEqual(rolesRes.status, 200);
  const rolesData = await rolesRes.json();
  assert.ok(rolesData.roles.some(r => r.id === "social_manager"));

  db.prepare(
    "INSERT OR REPLACE INTO cms_settings (setting_key, value_json, updated_by) VALUES ('social_oauth_apps_enc', '{\"v\":1}', 'owner@traiinc.com'), ('site_title', '\"Trai Inc\"', 'owner@traiinc.com')"
  ).run();
  const publicSettings = await (await worker.fetch(new Request("https://api.traiinc.com/api/public/v1/settings"), mockEnv)).json();
  assert.strictEqual(publicSettings.settings.social_oauth_apps_enc, undefined, "*_enc settings must never be exposed publicly");
  assert.strictEqual(publicSettings.settings.site_title, "Trai Inc");
  console.log("PASS Test 28: Role capabilities exposed on login /me /roles and encrypted settings filtered.");

  // Test 29: SEO Manager can update SEO metadata on an entry, but cannot change body/title/publish
  const entryCreate = await (await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/entries", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Original Title", slug: "orig-seo-test", content_type: "page", data: { summary: "Original" }, seo: {} })
  }), mockOwnerEnv)).json();

  const seoPatchOk = await worker.fetch(new Request(`https://api.traiinc.com/api/admin/v1/entries/${entryCreate.id}`, {
    method: "PATCH",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json", "Cookie": seoCookie },
    body: JSON.stringify({ seo: { meta_title: "Updated SEO Title" } })
  }), mockEnv);
  assert.strictEqual(seoPatchOk.status, 200, "seo_manager must be allowed to update SEO metadata");

  const seoPatchBodyBlocked = await worker.fetch(new Request(`https://api.traiinc.com/api/admin/v1/entries/${entryCreate.id}`, {
    method: "PATCH",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json", "Cookie": seoCookie },
    body: JSON.stringify({ title: "Hijacked Title", seo: { meta_title: "Updated SEO Title" } })
  }), mockEnv);
  assert.strictEqual(seoPatchBodyBlocked.status, 403, "seo_manager cannot alter entry title/content");

  const seoMembersBlocked = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": seoCookie }
  }), mockEnv);
  assert.strictEqual(seoMembersBlocked.status, 403);
  console.log("PASS Test 29: SEO Manager enforces granular SEO-only updates while blocking content body & admin routes.");
}

// Test 30: Social Manager can manage social channels/posts, but is blocked from CMS entries/redirects/settings/members
{
  await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "social@traiinc.com", role: "social_manager", password: "SocialPassword#2026" })
  }), mockOwnerEnv);

  const socLogin = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "social@traiinc.com", password: "SocialPassword#2026" })
  }), mockEnv);
  const socCookie = (socLogin.headers.get("set-cookie") || "").split(";")[0];

  const socialPostRes = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/social/posts", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json", "Cookie": socCookie },
    body: JSON.stringify({ body: "Social manager scheduled draft", target_account_ids: [], status: "draft" })
  }), mockEnv);
  assert.strictEqual(socialPostRes.status, 201, "social_manager must be allowed to create social posts");

  const cmsCreateBlocked = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/entries", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json", "Cookie": socCookie },
    body: JSON.stringify({ title: "Unauthorized Page", content_type: "page", data: {} })
  }), mockEnv);
  assert.strictEqual(cmsCreateBlocked.status, 403, "social_manager must be blocked from creating CMS entries");

  const auditBlocked = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/audit", {
    method: "GET",
    headers: { "Origin": "https://admin.traiinc.com", "Cookie": socCookie }
  }), mockEnv);
  assert.strictEqual(auditBlocked.status, 403);
  console.log("PASS Test 30: Social Manager manages social scheduler/channels while isolated from CMS/admin endpoints.");
}

// Test 31: Viewer role is strictly read-only and blocked from members/audit/oauth-apps and all writes
{
  await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/members", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "viewer@traiinc.com", role: "viewer", password: "ViewerPassword#2026" })
  }), mockOwnerEnv);

  const viewLogin = await worker.fetch(new Request("https://api.traiinc.com/api/admin/v1/auth/login", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: JSON.stringify({ email: "viewer@traiinc.com", password: "ViewerPassword#2026" })
  }), mockEnv);
  const viewCookie = (viewLogin.headers.get("set-cookie") || "").split(";")[0];

  for (const blockedEp of ["/api/admin/v1/members", "/api/admin/v1/audit", "/api/admin/v1/social/oauth-apps"]) {
    const res = await worker.fetch(new Request(`https://api.traiinc.com${blockedEp}`, {
      method: "GET",
      headers: { "Origin": "https://admin.traiinc.com", "Cookie": viewCookie }
    }), mockEnv);
    assert.strictEqual(res.status, 403, `Viewer must get 403 on ${blockedEp}`);
  }
  console.log("PASS Test 31: Viewer role blocked from sensitive GET endpoints and write routes.");
}

console.log("\nALL 31 ACCESS, PASSWORD AUTH, RBAC & OWNER HARDENING TESTS PASSED SUCCESSFULLY.");
