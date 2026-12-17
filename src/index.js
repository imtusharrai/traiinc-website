import { handleSocialAdminApi, runSocialCron } from "./social/scheduler.js";
import { handleAccountsAdminApi } from "./accounts/invoicing.js";
import { ensureCmsBaselineSync } from "./cms/syncBaseline.js";
import { ROLES, ROLE_CATALOG, isValidRole, hasCapability, getCapabilitiesForRole, getRoleMeta } from "./rbac.js";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const VALID_CONTENT_TYPES = new Set([
  "page", "service", "blog", "case_study", "landing_page", "navigation", "footer"
]);
const MAX_PAYLOAD_BYTES = 1048576; // 1 MB limit
const SESSION_COOKIE_NAME = "cms_session";
const SESSION_TTL_SECONDS = 86400; // 24 hours
const PBKDF2_ITERATIONS = 100000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_MINUTES = 15;
const DUMMY_PASSWORD_HASH = "pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesToHex(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function constantTimeEqual(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Hex(value) {
  const encoded = new TextEncoder().encode(String(value || ""));
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

function validatePasswordStrength(password) {
  if (typeof password !== "string") {
    return { valid: false, error: "Password must be a string" };
  }
  if (password.length < 10) {
    return { valid: false, error: "Password must be at least 10 characters long" };
  }
  if (password.length > 128) {
    return { valid: false, error: "Password must be 128 characters or fewer" };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?~`]/.test(password)) {
    return { valid: false, error: "Password must include at least one letter and one number or symbol" };
  }
  return { valid: true };
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(new Uint8Array(derivedBits))}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || password.length === 0 || password.length > 256) {
    return false;
  }
  if (typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;

  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 100000) return false;

  let salt;
  let expectedBytes;
  try {
    salt = base64ToBytes(parts[2]);
    expectedBytes = base64ToBytes(parts[3]);
  } catch {
    return false;
  }

  if (salt.length === 0 || expectedBytes.length === 0) return false;

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    expectedBytes.length * 8
  );
  return constantTimeEqual(new Uint8Array(derivedBits), expectedBytes);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  const pairs = String(cookieHeader).split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

function isLocalRequest(request) {
  const url = new URL(request.url);
  const hostHeader = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const clientIp = (request.headers.get("cf-connecting-ip") || "").trim();
  const isLoopbackIp = clientIp === "127.0.0.1" || clientIp === "::1" || clientIp === "::ffff:127.0.0.1";
  const isLoopbackHost = url.hostname === "localhost" || url.hostname === "127.0.0.1" || hostHeader === "localhost" || hostHeader === "127.0.0.1";
  return isLoopbackHost || (url.protocol === "http:" && isLoopbackIp);
}

function buildSessionCookie(request, token, maxAgeSeconds = SESSION_TTL_SECONDS) {
  const url = new URL(request.url);
  const encoded = encodeURIComponent(token || "");
  if (isLocalRequest(request)) {
    return `${SESSION_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax`;
  }
  const domainPart = (url.hostname === "traiinc.com" || url.hostname.endsWith(".traiinc.com"))
    ? " Domain=.traiinc.com;"
    : "";
  return `${SESSION_COOKIE_NAME}=${encoded};${domainPart} Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

function toSqliteUtc(dateMs) {
  return new Date(dateMs).toISOString().slice(0, 19).replace("T", " ");
}

function parseSqliteUtc(ts) {
  if (!ts) return null;
  const normalized = String(ts).includes("T") ? String(ts) : `${String(ts).replace(" ", "T")}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function isLoginRateLimited(env, keys) {
  for (const key of keys) {
    const row = await env.DB.prepare(
      "SELECT locked_until FROM cms_login_attempts WHERE attempt_key = ?"
    ).bind(key).first();
    if (row && row.locked_until) {
      const lockedUntilDate = parseSqliteUtc(row.locked_until);
      if (lockedUntilDate && lockedUntilDate.getTime() > Date.now()) {
        return true;
      }
    }
  }
  return false;
}

async function recordFailedLoginAttempt(env, key) {
  const windowCutoffMs = Date.now() - LOGIN_LOCK_MINUTES * 60 * 1000;
  const row = await env.DB.prepare(
    "SELECT fail_count, first_failed_at FROM cms_login_attempts WHERE attempt_key = ?"
  ).bind(key).first();

  let failCount = 1;
  let firstFailedAt = toSqliteUtc(Date.now());
  if (row && row.first_failed_at) {
    const firstDate = parseSqliteUtc(row.first_failed_at);
    if (firstDate && firstDate.getTime() > windowCutoffMs) {
      failCount = (row.fail_count || 0) + 1;
      firstFailedAt = row.first_failed_at;
    }
  }

  const lockedUntil = failCount >= MAX_LOGIN_ATTEMPTS
    ? toSqliteUtc(Date.now() + LOGIN_LOCK_MINUTES * 60 * 1000)
    : null;

  await env.DB.prepare(
    "INSERT INTO cms_login_attempts (attempt_key, fail_count, first_failed_at, locked_until) VALUES (?, ?, ?, ?) ON CONFLICT(attempt_key) DO UPDATE SET fail_count = excluded.fail_count, first_failed_at = excluded.first_failed_at, locked_until = excluded.locked_until"
  ).bind(key, failCount, firstFailedAt, lockedUntil).run();
}

async function clearLoginAttempts(env, keys) {
  for (const key of keys) {
    await env.DB.prepare("DELETE FROM cms_login_attempts WHERE attempt_key = ?").bind(key).run();
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 160);
}

async function parseJsonBody(request) {
  const len = request.headers.get("content-length");
  if (len && parseInt(len, 10) > MAX_PAYLOAD_BYTES) {
    return { error: json({ error: "Payload too large. Maximum size is 1MB." }, 413) };
  }
  try {
    const text = await request.text();
    if (text.length > MAX_PAYLOAD_BYTES) {
      return { error: json({ error: "Payload too large. Maximum size is 1MB." }, 413) };
    }
    const data = JSON.parse(text);
    return { data };
  } catch (err) {
    return { error: json({ error: "Malformed JSON body" }, 400) };
  }
}

async function requireMember(request, env, minimumRole = "viewer") {
  if (env.ENVIRONMENT === "test" && env.__testMember) {
    const member = env.__testMember;
    const userLevel = ROLES[member.role] || 0;
    const requiredLevel = ROLES[minimumRole] || 99;
    if (userLevel < requiredLevel) {
      return { error: `Forbidden: role '${member.role}' does not meet required role '${minimumRole}'`, status: 403 };
    }
    return { member };
  }

  const cookies = parseCookies(request.headers.get("cookie") || "");
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) {
    return { error: "Authentication required", status: 401 };
  }

  const tokenHash = await sha256Hex(rawToken);
  const row = await env.DB.prepare(
    "SELECT s.id AS session_id, s.expires_at, m.email, m.role, m.active FROM cms_sessions s JOIN cms_members m ON m.email = s.email WHERE s.token_hash = ? LIMIT 1"
  ).bind(tokenHash).first();

  if (!row) {
    return { error: "Invalid or expired session", status: 401 };
  }

  const expiresDate = parseSqliteUtc(row.expires_at);
  if (!expiresDate || expiresDate.getTime() <= Date.now()) {
    await env.DB.prepare("DELETE FROM cms_sessions WHERE id = ?").bind(row.session_id).run();
    return { error: "Session expired. Please sign in again.", status: 401 };
  }

  if (row.active !== 1) {
    await env.DB.prepare("DELETE FROM cms_sessions WHERE email = ?").bind(row.email).run();
    return { error: "User is not an active CMS member", status: 401 };
  }

  const userLevel = ROLES[row.role] || 0;
  const requiredLevel = ROLES[minimumRole] || 99;
  if (userLevel < requiredLevel) {
    return { error: `Forbidden: role '${row.role}' does not meet required role '${minimumRole}'`, status: 403 };
  }

  return { member: { email: row.email, role: row.role, sessionId: row.session_id, tokenHash } };
}

async function handleLogin(request, env) {
  const parsed = await parseJsonBody(request);
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  const email = String(body.email || "").toLowerCase().trim();
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !email.includes("@") || !password) {
    return json({ error: "Email and password are required" }, 400);
  }
  if (password.length > 256) {
    return json({ error: "Invalid email or password" }, 401);
  }

  const clientIp = (request.headers.get("cf-connecting-ip") || "").trim();
  const rateKeys = [`email:${email}`];
  if (clientIp) rateKeys.push(`ip:${clientIp}`);

  if (await isLoginRateLimited(env, rateKeys)) {
    return json({ error: "Too many failed login attempts. Please try again in 15 minutes." }, 429);
  }

  const member = await env.DB.prepare(
    "SELECT email, role, active, password_hash FROM cms_members WHERE email = ?"
  ).bind(email).first();

  const passwordValid = await verifyPassword(password, member?.password_hash || DUMMY_PASSWORD_HASH);
  const authorized = Boolean(member && member.active === 1 && member.password_hash && passwordValid);

  if (!authorized) {
    for (const key of rateKeys) {
      await recordFailedLoginAttempt(env, key);
    }
    if (member) {
      await audit(env, { email }, "auth.login_failed", "auth", email, {
        ip: clientIp || "unknown",
        reason: member.active !== 1 ? "inactive" : (!member.password_hash ? "no_password" : "bad_password")
      });
    }
    return json({ error: "Invalid email or password" }, 401);
  }

  await clearLoginAttempts(env, rateKeys);
  await env.DB.prepare("DELETE FROM cms_sessions WHERE expires_at <= datetime('now')").run();

  const rawToken = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(rawToken);
  const sessionId = crypto.randomUUID();
  const expiresAt = toSqliteUtc(Date.now() + SESSION_TTL_SECONDS * 1000);
  const userAgent = (request.headers.get("user-agent") || "").slice(0, 250);

  await env.DB.prepare(
    "INSERT INTO cms_sessions (id, email, token_hash, expires_at, created_at, last_seen_at, user_agent, ip_address) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'), ?, ?)"
  ).bind(sessionId, member.email, tokenHash, expiresAt, userAgent, clientIp).run();

  await audit(env, { email: member.email }, "auth.login", "auth", sessionId, { ip: clientIp || "unknown" });

  return json(
    {
      member: {
        email: member.email,
        role: member.role,
        role_label: getRoleMeta(member.role).label,
        capabilities: getCapabilitiesForRole(member.role)
      }
    },
    200,
    { "set-cookie": buildSessionCookie(request, rawToken, SESSION_TTL_SECONDS) }
  );
}

async function handleLogout(request, env) {
  const cookies = parseCookies(request.headers.get("cookie") || "");
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = await sha256Hex(rawToken);
    const session = await env.DB.prepare(
      "SELECT id, email FROM cms_sessions WHERE token_hash = ? LIMIT 1"
    ).bind(tokenHash).first();
    await env.DB.prepare("DELETE FROM cms_sessions WHERE token_hash = ?").bind(tokenHash).run();
    if (session && session.email) {
      await audit(env, { email: session.email }, "auth.logout", "auth", session.id, {});
    }
  }

  return json(
    { ok: true },
    200,
    { "set-cookie": buildSessionCookie(request, "", 0) }
  );
}

async function audit(env, actor, action, entityType, entityId, detail = {}) {
  await env.DB.prepare(
    "INSERT INTO cms_audit_logs (actor_email, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))"
  ).bind(actor.email, action, entityType, entityId || null, JSON.stringify(detail)).run();
}

async function invalidateCache(ctx, env, tags = []) {
  if (!tags || !tags.length) return;
  const uniqueTags = Array.from(new Set(tags.filter(Boolean)));
  if (!uniqueTags.length) return;

  if (env && Array.isArray(env.__testPurgeTags)) {
    env.__testPurgeTags.push(...uniqueTags);
  }

  try {
    if (ctx && ctx.cache && typeof ctx.cache.purge === "function") {
      await ctx.cache.purge({ tags: uniqueTags });
    }
  } catch (err) {
    console.warn("Workers cache purge warning:", err.message);
  }
}

async function publicContent(request, env, ctx) {
  await ensureCmsBaselineSync(env, ctx, invalidateCache);
  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const slugValue = url.searchParams.get("slug");

  const noStoreHeaders = {
    "cache-control": "no-store",
    "access-control-allow-origin": "*"
  };

  if (slugValue) {
    const cleanSlug = slug(slugValue);
    const row = await env.DB.prepare(
      "SELECT id, content_type, slug, title, data_json, seo_json, published_at, updated_at FROM cms_entries WHERE slug = ? AND status = 'published' LIMIT 1"
    ).bind(cleanSlug).first();

    if (!row) {
      return json({ error: "Not found" }, 404, noStoreHeaders);
    }

    const publicCacheHeaders = {
      "cache-control": "public, max-age=0, s-maxage=300, must-revalidate",
      "cache-tag": `cms-public-content, cms-entry:${cleanSlug}`,
      "access-control-allow-origin": "*"
    };

    return json(
      { item: { ...row, data: JSON.parse(row.data_json), seo: row.seo_json ? JSON.parse(row.seo_json) : {} } },
      200,
      publicCacheHeaders
    );
  }

  if (type && !VALID_CONTENT_TYPES.has(type)) {
    return json({ error: "Invalid content_type filter" }, 400, noStoreHeaders);
  }

  const stmt = type
    ? env.DB.prepare("SELECT id, content_type, slug, title, data_json, seo_json, published_at, updated_at FROM cms_entries WHERE status = 'published' AND content_type = ? ORDER BY published_at DESC").bind(type)
    : env.DB.prepare("SELECT id, content_type, slug, title, data_json, seo_json, published_at, updated_at FROM cms_entries WHERE status = 'published' ORDER BY content_type, published_at DESC");

  const { results = [] } = await stmt.all();
  const listCacheHeaders = {
    "cache-control": "public, max-age=0, s-maxage=300, must-revalidate",
    "cache-tag": "cms-public-content",
    "access-control-allow-origin": "*"
  };

  return json(
    { items: results.map(row => ({ ...row, data: JSON.parse(row.data_json), seo: row.seo_json ? JSON.parse(row.seo_json) : {} })) },
    200,
    listCacheHeaders
  );
}

async function adminApi(request, env, ctx, member) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const resource = parts[3] || "";
  const id = parts[4] || "";
  const subAction = parts[5] || "";
  const userLevel = ROLES[member.role] || 0;

  // 1. Current user identity / session info & role catalog
  if (request.method === "GET" && resource === "me") {
    return json({
      member: {
        email: member.email,
        role: member.role,
        role_label: getRoleMeta(member.role).label,
        capabilities: getCapabilitiesForRole(member.role)
      }
    });
  }

  if (request.method === "GET" && resource === "roles") {
    return json({ roles: ROLE_CATALOG });
  }

  if (request.method === "POST" && resource === "auth" && id === "change-password") {
    const parsed = await parseJsonBody(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;

    const currentPassword = typeof body.current_password === "string" ? body.current_password : "";
    const newPassword = typeof body.new_password === "string" ? body.new_password : "";

    if (!currentPassword || !newPassword) {
      return json({ error: "Current password and new password are required" }, 400);
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return json({ error: strength.error }, 400);
    }

    const row = await env.DB.prepare(
      "SELECT password_hash FROM cms_members WHERE email = ?"
    ).bind(member.email).first();

    const currentValid = await verifyPassword(currentPassword, row?.password_hash || DUMMY_PASSWORD_HASH);
    if (!row || !row.password_hash || !currentValid) {
      return json({ error: "Current password is incorrect" }, 401);
    }

    const newHash = await hashPassword(newPassword);
    await env.DB.prepare(
      "UPDATE cms_members SET password_hash = ?, password_updated_at = datetime('now'), updated_at = datetime('now') WHERE email = ?"
    ).bind(newHash, member.email).run();

    // Revoke all other active sessions for this member
    if (member.tokenHash) {
      await env.DB.prepare(
        "DELETE FROM cms_sessions WHERE email = ? AND token_hash != ?"
      ).bind(member.email, member.tokenHash).run();
    } else {
      await env.DB.prepare("DELETE FROM cms_sessions WHERE email = ?").bind(member.email).run();
    }

    await audit(env, member, "auth.password_change", "member", member.email, {});
    return json({ ok: true });
  }

  // 2. Metrics & Overview
  if (request.method === "GET" && resource === "overview") {
    await ensureCmsBaselineSync(env, ctx, invalidateCache);
    const entriesCounts = await env.DB.prepare(
      "SELECT COUNT(*) AS total, SUM(status = 'published') AS published, SUM(status = 'draft') AS drafts, SUM(status = 'archived') AS archived FROM cms_entries"
    ).first();

    const membersCount = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_members WHERE active = 1").first();
    const redirectsCount = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_redirects WHERE active = 1").first();
    const mediaCount = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_media_assets").first();
    let socialScheduledCount = 0;
    let socialAccountsCount = 0;
    let accountsInvoicesCount = 0;
    try {
      const sPosts = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_social_posts WHERE status = 'scheduled'").first();
      const sAccs = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_social_accounts WHERE active = 1").first();
      socialScheduledCount = sPosts?.count || 0;
      socialAccountsCount = sAccs?.count || 0;
    } catch (_) {}
    try {
      const invCnt = await env.DB.prepare("SELECT COUNT(*) AS count FROM cms_invoices").first();
      accountsInvoicesCount = invCnt?.count || 0;
    } catch (_) {}

    const byTypeCounts = await env.DB.prepare(
      "SELECT content_type, COUNT(*) AS count FROM cms_entries GROUP BY content_type"
    ).all();
    const byType = {};
    for (const row of (byTypeCounts?.results || [])) {
      byType[row.content_type] = row.count;
    }

    return json({
      metrics: {
        total: entriesCounts?.total || 0,
        published: entriesCounts?.published || 0,
        drafts: entriesCounts?.drafts || 0,
        archived: entriesCounts?.archived || 0,
        members: membersCount?.count || 0,
        redirects: redirectsCount?.count || 0,
        media: mediaCount?.count || 0,
        social_scheduled: socialScheduledCount,
        social_accounts: socialAccountsCount,
        accounts_invoices: accountsInvoicesCount,
        by_type: byType
      }
    });
  }

  // 2B. Social Media Scheduler & Connected Platforms
  if (resource === "social") {
    return await handleSocialAdminApi(request, env, ctx, member, audit);
  }

  // 2C. Accounts & Invoicing (PI, Tax Invoice, Sales Invoice, Services & HSN, Bank Details)
  if (resource === "accounts") {
    return await handleAccountsAdminApi(request, env, ctx, member, audit);
  }

  // 3. Content Entries (CRUD + Workflow)
  if (resource === "entries") {
    // Single entry fetch with revisions
    if (request.method === "GET" && id) {
      const row = await env.DB.prepare("SELECT * FROM cms_entries WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "Not found" }, 404);

      const revisions = await env.DB.prepare(
        "SELECT id, title, status, actor_email, created_at FROM cms_entry_revisions WHERE entry_id = ? ORDER BY created_at DESC LIMIT 10"
      ).bind(id).all();

      return json({
        item: {
          ...row,
          data: JSON.parse(row.data_json),
          seo: row.seo_json ? JSON.parse(row.seo_json) : {}
        },
        revisions: revisions?.results || []
      });
    }

    // List entries (with optional type, status, q filters, pagination)
    if (request.method === "GET" && !id) {
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      const q = url.searchParams.get("q");
      const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10), 1), 100);
      const offset = Math.max(parseInt(url.searchParams.get("offset") || "0", 10), 0);

      let sql = "SELECT id, content_type, slug, title, status, created_by, updated_by, created_at, updated_at, published_at FROM cms_entries WHERE 1=1";
      const bindings = [];

      if (status) {
        if (!["draft", "published", "archived"].includes(status)) {
          return json({ error: "Invalid status parameter" }, 400);
        }
        sql += " AND status = ?";
        bindings.push(status);
      }

      if (type) {
        if (!VALID_CONTENT_TYPES.has(type)) {
          return json({ error: "Invalid type parameter" }, 400);
        }
        sql += " AND content_type = ?";
        bindings.push(type);
      }

      if (q) {
        sql += " AND (title LIKE ? OR slug LIKE ?)";
        bindings.push(`%${q}%`, `%${q}%`);
      }

      sql += " ORDER BY updated_at DESC LIMIT ? OFFSET ?";
      bindings.push(limit, offset);

      const { results = [] } = await env.DB.prepare(sql).bind(...bindings).all();

      let countSql = "SELECT COUNT(*) AS total FROM cms_entries WHERE 1=1";
      const countBindings = [];
      if (status) {
        countSql += " AND status = ?";
        countBindings.push(status);
      }
      if (type) {
        countSql += " AND content_type = ?";
        countBindings.push(type);
      }
      if (q) {
        countSql += " AND (title LIKE ? OR slug LIKE ?)";
        countBindings.push(`%${q}%`, `%${q}%`);
      }
      const countRow = await env.DB.prepare(countSql).bind(...countBindings).first();

      return json({ items: results, total: countRow?.total || results.length });
    }

    // Create entry
    if (request.method === "POST" && !id) {
      if (!hasCapability(member.role, "content.write")) return json({ error: "Forbidden: content.write permission required" }, 403);

      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const title = String(body.title || "").trim().slice(0, 240);
      const contentType = String(body.content_type || "").trim().toLowerCase();
      const entrySlug = slug(body.slug || title);

      if (!title) return json({ error: "title is required" }, 400);
      if (!VALID_CONTENT_TYPES.has(contentType)) {
        return json({ error: `Invalid content_type. Must be one of: ${Array.from(VALID_CONTENT_TYPES).join(", ")}` }, 400);
      }
      if (!entrySlug) return json({ error: "Valid slug or title is required" }, 400);
      if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
        return json({ error: "data must be a JSON object" }, 400);
      }
      if (body.seo && (typeof body.seo !== "object" || Array.isArray(body.seo))) {
        return json({ error: "seo must be a JSON object if provided" }, 400);
      }

      const existingSlug = await env.DB.prepare("SELECT id FROM cms_entries WHERE slug = ?").bind(entrySlug).first();
      if (existingSlug) {
        return json({ error: `Slug '${entrySlug}' is already in use` }, 409);
      }

      const entryId = crypto.randomUUID();
      const dataJson = JSON.stringify(body.data);
      const seoJson = JSON.stringify(body.seo || {});

      await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO cms_entries (id, content_type, slug, title, data_json, seo_json, status, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, datetime('now'), datetime('now'))"
        ).bind(entryId, contentType, entrySlug, title, dataJson, seoJson, member.email, member.email),
        env.DB.prepare(
          "INSERT INTO cms_entry_revisions (id, entry_id, title, data_json, seo_json, status, actor_email, created_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, datetime('now'))"
        ).bind(crypto.randomUUID(), entryId, title, dataJson, seoJson, member.email)
      ]);

      await audit(env, member, "entry.create", contentType, entryId, { title, slug: entrySlug });
      return json({ id: entryId, status: "draft" }, 201);
    }

    // Update entry (PATCH)
    if (request.method === "PATCH" && id) {
      const canWriteContent = hasCapability(member.role, "content.write");
      const canWriteSeo = hasCapability(member.role, "content.seo.write");
      if (!canWriteContent && !canWriteSeo) {
        return json({ error: "Forbidden: content.write or content.seo.write permission required" }, 403);
      }

      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const current = await env.DB.prepare("SELECT * FROM cms_entries WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Not found" }, 404);

      if (!canWriteContent) {
        const titleChanged = body.title !== undefined && String(body.title).trim().slice(0, 240) !== current.title;
        const slugChanged = body.slug !== undefined && slug(body.slug) !== current.slug;
        const typeChanged = body.content_type !== undefined && String(body.content_type).trim().toLowerCase() !== current.content_type;
        const dataChanged = body.data !== undefined && JSON.stringify(body.data) !== current.data_json;
        if (titleChanged || slugChanged || typeChanged || dataChanged) {
          return json({ error: "Forbidden: role can only update SEO metadata" }, 403);
        }
      }

      const title = body.title !== undefined ? String(body.title).trim().slice(0, 240) : current.title;
      const entrySlug = body.slug !== undefined ? slug(body.slug) : current.slug;
      const contentType = body.content_type !== undefined ? String(body.content_type).trim().toLowerCase() : current.content_type;

      if (!title) return json({ error: "title cannot be empty" }, 400);
      if (!entrySlug) return json({ error: "slug cannot be empty" }, 400);
      if (!VALID_CONTENT_TYPES.has(contentType)) {
        return json({ error: `Invalid content_type` }, 400);
      }

      if (entrySlug !== current.slug) {
        const slugConflict = await env.DB.prepare("SELECT id FROM cms_entries WHERE slug = ? AND id != ?").bind(entrySlug, id).first();
        if (slugConflict) {
          return json({ error: `Slug '${entrySlug}' is already in use by another entry` }, 409);
        }
      }

      const dataJson = body.data !== undefined ? JSON.stringify(body.data) : current.data_json;
      const seoJson = body.seo !== undefined ? JSON.stringify(body.seo) : (current.seo_json || "{}");

      await env.DB.batch([
        env.DB.prepare(
          "UPDATE cms_entries SET title = ?, slug = ?, content_type = ?, data_json = ?, seo_json = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(title, entrySlug, contentType, dataJson, seoJson, member.email, id),
        env.DB.prepare(
          "INSERT INTO cms_entry_revisions (id, entry_id, title, data_json, seo_json, status, actor_email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))"
        ).bind(crypto.randomUUID(), id, title, dataJson, seoJson, current.status, member.email)
      ]);

      await audit(env, member, "entry.update", contentType, id, { title, slug: entrySlug });

      if (current.status === "published") {
        await invalidateCache(ctx, env, [
          "cms-public-content",
          `cms-entry:${current.slug}`,
          `cms-entry:${entrySlug}`
        ]);
      }

      return json({ id, status: current.status });
    }

    // Publish entry
    if (request.method === "POST" && id && subAction === "publish") {
      if (!hasCapability(member.role, "content.publish")) return json({ error: "Forbidden: content.publish permission required" }, 403);
      const current = await env.DB.prepare("SELECT slug, status FROM cms_entries WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Not found" }, 404);

      const result = await env.DB.prepare(
        "UPDATE cms_entries SET status = 'published', published_at = COALESCE(published_at, datetime('now')), updated_by = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(member.email, id).run();
      if (!result.meta.changes) return json({ error: "Not found" }, 404);

      await audit(env, member, "entry.publish", "content", id);
      await invalidateCache(ctx, env, ["cms-public-content", `cms-entry:${current.slug}`]);
      return json({ id, status: "published" });
    }

    // Unpublish entry
    if (request.method === "POST" && id && subAction === "unpublish") {
      if (!hasCapability(member.role, "content.publish")) return json({ error: "Forbidden: content.publish permission required" }, 403);
      const current = await env.DB.prepare("SELECT slug, status FROM cms_entries WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Not found" }, 404);

      const result = await env.DB.prepare(
        "UPDATE cms_entries SET status = 'draft', updated_by = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(member.email, id).run();
      if (!result.meta.changes) return json({ error: "Not found" }, 404);

      await audit(env, member, "entry.unpublish", "content", id);
      await invalidateCache(ctx, env, ["cms-public-content", `cms-entry:${current.slug}`]);
      return json({ id, status: "draft" });
    }

    // Archive entry (POST /entries/:id/archive or DELETE /entries/:id)
    if ((request.method === "POST" && id && subAction === "archive") || (request.method === "DELETE" && id)) {
      if (!hasCapability(member.role, "content.publish")) return json({ error: "Forbidden: content.publish permission required" }, 403);
      const current = await env.DB.prepare("SELECT slug, status FROM cms_entries WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Not found" }, 404);

      const result = await env.DB.prepare(
        "UPDATE cms_entries SET status = 'archived', updated_by = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(member.email, id).run();
      if (!result.meta.changes) return json({ error: "Not found" }, 404);

      await audit(env, member, "entry.archive", "content", id);
      if (current.status === "published") {
        await invalidateCache(ctx, env, ["cms-public-content", `cms-entry:${current.slug}`]);
      }
      return json({ id, status: "archived" });
    }
  }

  // 4. Media Library
  if (resource === "media") {
    if (request.method === "GET") {
      const { results = [] } = await env.DB.prepare(
        "SELECT id, object_key, public_url, mime_type, size_bytes, alt_text, uploaded_by, created_at FROM cms_media_assets ORDER BY created_at DESC LIMIT 100"
      ).all();
      return json({ items: results });
    }

    if (request.method === "POST") {
      if (!hasCapability(member.role, "media.write")) return json({ error: "Forbidden: media.write permission required" }, 403);
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const objectKey = String(body.object_key || "").trim();
      const publicUrl = String(body.public_url || "").trim() || null;
      const mimeType = String(body.mime_type || "application/octet-stream").trim();
      const sizeBytes = parseInt(body.size_bytes || 0, 10);
      const altText = String(body.alt_text || "").trim();

      if (!objectKey) return json({ error: "object_key is required" }, 400);

      const assetId = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO cms_media_assets (id, object_key, public_url, mime_type, size_bytes, alt_text, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))"
      ).bind(assetId, objectKey, publicUrl, mimeType, sizeBytes, altText, member.email).run();

      await audit(env, member, "media.create", "media", assetId, { object_key: objectKey, public_url: publicUrl });
      return json({ id: assetId, object_key: objectKey, public_url: publicUrl }, 201);
    }

    if (request.method === "DELETE" && id) {
      if (!hasCapability(member.role, "content.publish")) return json({ error: "Forbidden: admin role required" }, 403);
      const result = await env.DB.prepare("DELETE FROM cms_media_assets WHERE id = ?").bind(id).run();
      if (!result.meta.changes) return json({ error: "Not found" }, 404);
      await audit(env, member, "media.delete", "media", id);
      return json({ id, deleted: true });
    }
  }

  // 5. Redirects Management
  if (resource === "redirects") {
    if (request.method === "GET") {
      const { results = [] } = await env.DB.prepare(
        "SELECT id, source_path, destination_url, status_code, active, created_by, created_at FROM cms_redirects ORDER BY created_at DESC"
      ).all();
      return json({ items: results });
    }

    if (request.method === "POST") {
      if (!hasCapability(member.role, "redirects.write")) return json({ error: "Forbidden: redirects.write permission required" }, 403);
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const sourcePath = String(body.source_path || "").trim();
      const destinationUrl = String(body.destination_url || "").trim();
      const statusCode = [301, 302, 307, 308].includes(body.status_code) ? body.status_code : 301;
      const active = body.active === 0 || body.active === false ? 0 : 1;

      if (!sourcePath || !sourcePath.startsWith("/")) {
        return json({ error: "source_path must start with a leading slash (/)" }, 400);
      }
      if (!destinationUrl) {
        return json({ error: "destination_url is required" }, 400);
      }

      const redirectId = crypto.randomUUID();
      try {
        await env.DB.prepare(
          "INSERT INTO cms_redirects (id, source_path, destination_url, status_code, active, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
        ).bind(redirectId, sourcePath, destinationUrl, statusCode, active, member.email).run();
      } catch (err) {
        if (String(err).includes("UNIQUE")) {
          return json({ error: `Redirect for '${sourcePath}' already exists` }, 409);
        }
        throw err;
      }

      await audit(env, member, "redirect.create", "redirect", redirectId, { source_path: sourcePath, destination_url: destinationUrl });
      return json({ id: redirectId, source_path: sourcePath, destination_url: destinationUrl, status_code: statusCode, active }, 201);
    }

    if (request.method === "PATCH" && id) {
      if (!hasCapability(member.role, "redirects.write")) return json({ error: "Forbidden: redirects.write permission required" }, 403);
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const current = await env.DB.prepare("SELECT * FROM cms_redirects WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Not found" }, 404);

      const destinationUrl = body.destination_url !== undefined ? String(body.destination_url).trim() : current.destination_url;
      const statusCode = body.status_code !== undefined && [301, 302, 307, 308].includes(body.status_code) ? body.status_code : current.status_code;
      const active = body.active !== undefined ? (body.active ? 1 : 0) : current.active;

      await env.DB.prepare(
        "UPDATE cms_redirects SET destination_url = ?, status_code = ?, active = ? WHERE id = ?"
      ).bind(destinationUrl, statusCode, active, id).run();

      await audit(env, member, "redirect.update", "redirect", id, { destination_url: destinationUrl, status_code: statusCode, active });
      return json({ id, destination_url: destinationUrl, status_code: statusCode, active });
    }

    if (request.method === "DELETE" && id) {
      if (!hasCapability(member.role, "redirects.write")) return json({ error: "Forbidden: redirects.write permission required" }, 403);
      const result = await env.DB.prepare("DELETE FROM cms_redirects WHERE id = ?").bind(id).run();
      if (!result.meta.changes) return json({ error: "Not found" }, 404);
      await audit(env, member, "redirect.delete", "redirect", id);
      return json({ id, deleted: true });
    }
  }

  // 6. Team & Access Control
  if (resource === "members") {
    if (request.method === "GET") {
      if (!hasCapability(member.role, "members.read")) return json({ error: "Forbidden: members.read permission required" }, 403);
      const { results = [] } = await env.DB.prepare(
        "SELECT email, role, active, password_updated_at, created_at, updated_at, (password_hash IS NOT NULL AND password_hash != '') AS has_password FROM cms_members ORDER BY role = 'owner' DESC, role, email"
      ).all();
      return json({ items: results });
    }

    if (request.method === "POST") {
      if (!hasCapability(member.role, "members.manage")) return json({ error: "Forbidden: owner role required to manage team members" }, 403);
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const email = String(body.email || "").toLowerCase().trim();
      const role = String(body.role || "").toLowerCase().trim();
      const active = body.active === 0 || body.active === false ? 0 : 1;
      const rawPassword = typeof body.password === "string" ? body.password : "";

      if (!email || !email.includes("@")) return json({ error: "Valid email is required" }, 400);
      if (!isValidRole(role)) return json({ error: `Invalid role. Must be one of: ${Object.keys(ROLES).join(", ")}` }, 400);

      if (role === "owner") {
        return json({ error: "Cannot create an additional owner. There can be only one owner." }, 400);
      }

      // Check whether the requested email already belongs to an existing owner
      const existing = await env.DB.prepare("SELECT email, role, password_hash FROM cms_members WHERE email = ?").bind(email).first();
      if (existing && existing.role === "owner") {
        return json({ error: "Cannot modify or reassign an existing owner record through member-upsert endpoint" }, 409);
      }

      if (!existing && !rawPassword) {
        return json({ error: "Password is required when creating a new team member" }, 400);
      }

      let passwordHashToStore = existing?.password_hash || null;
      let passwordChanged = false;
      if (rawPassword) {
        const strength = validatePasswordStrength(rawPassword);
        if (!strength.valid) {
          return json({ error: strength.error }, 400);
        }
        passwordHashToStore = await hashPassword(rawPassword);
        passwordChanged = true;
      }

      if (passwordChanged || !existing) {
        await env.DB.prepare(
          "INSERT INTO cms_members (email, role, active, password_hash, password_updated_at, created_at, updated_at) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now')) ON CONFLICT(email) DO UPDATE SET role = excluded.role, active = excluded.active, password_hash = excluded.password_hash, password_updated_at = datetime('now'), updated_at = datetime('now')"
        ).bind(email, role, active, passwordHashToStore).run();
      } else {
        await env.DB.prepare(
          "INSERT INTO cms_members (email, role, active, created_at, updated_at) VALUES (?, ?, ?, datetime('now'), datetime('now')) ON CONFLICT(email) DO UPDATE SET role = excluded.role, active = excluded.active, updated_at = datetime('now')"
        ).bind(email, role, active).run();
      }

      if (passwordChanged || active === 0) {
        await env.DB.prepare("DELETE FROM cms_sessions WHERE email = ?").bind(email).run();
      }

      await audit(env, member, "member.upsert", "member", email, { role, active, password_updated: passwordChanged });
      return json({ email, role, active }, 201);
    }

    if (request.method === "PATCH" && id) {
      if (!hasCapability(member.role, "members.manage")) return json({ error: "Forbidden: owner role required to modify team members" }, 403);
      const targetEmail = decodeURIComponent(id).toLowerCase().trim();
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const target = await env.DB.prepare("SELECT * FROM cms_members WHERE email = ?").bind(targetEmail).first();
      if (!target) return json({ error: "Member not found" }, 404);

      // Determine requested active state, protecting against both numeric 0 and boolean false
      const isDeactivating = body.active === 0 || body.active === false;
      const requestedActive = body.active !== undefined
        ? (isDeactivating ? 0 : 1)
        : target.active;

      // Never allow the sole owner to be deactivated
      if (target.role === "owner" && isDeactivating) {
        return json({ error: "Cannot deactivate the owner account" }, 400);
      }

      const requestedRole = body.role !== undefined ? String(body.role).toLowerCase().trim() : target.role;

      if (!isValidRole(requestedRole)) return json({ error: `Invalid role` }, 400);

      // Never allow the sole owner to be demoted or have role changed
      if (target.role === "owner" && requestedRole !== "owner") {
        return json({ error: "Cannot demote or change the role of the sole owner" }, 400);
      }

      // Prevent promoting any other member to owner (preserving single-owner invariant)
      if (target.role !== "owner" && requestedRole === "owner") {
        return json({ error: "Cannot promote to owner. There can be only one owner." }, 400);
      }

      const rawPassword = typeof body.password === "string" ? body.password : "";
      if (target.role === "owner" && body.password !== undefined) {
        return json({ error: "Use Change Password in account settings to update the owner password" }, 400);
      }

      let passwordChanged = false;
      if (rawPassword) {
        const strength = validatePasswordStrength(rawPassword);
        if (!strength.valid) {
          return json({ error: strength.error }, 400);
        }
        const newHash = await hashPassword(rawPassword);
        await env.DB.prepare(
          "UPDATE cms_members SET role = ?, active = ?, password_hash = ?, password_updated_at = datetime('now'), updated_at = datetime('now') WHERE email = ?"
        ).bind(requestedRole, requestedActive, newHash, targetEmail).run();
        passwordChanged = true;
      } else {
        await env.DB.prepare(
          "UPDATE cms_members SET role = ?, active = ?, updated_at = datetime('now') WHERE email = ?"
        ).bind(requestedRole, requestedActive, targetEmail).run();
      }

      if (passwordChanged || requestedActive === 0) {
        await env.DB.prepare("DELETE FROM cms_sessions WHERE email = ?").bind(targetEmail).run();
      }

      await audit(env, member, "member.update", "member", targetEmail, {
        role: requestedRole,
        active: requestedActive,
        password_updated: passwordChanged
      });
      return json({ email: targetEmail, role: requestedRole, active: requestedActive });
    }
  }

  // 7. Site Settings
  if (resource === "settings") {
    if (request.method === "GET") {
      const { results = [] } = await env.DB.prepare(
        "SELECT setting_key, value_json, updated_by, updated_at FROM cms_settings WHERE setting_key NOT LIKE '%_enc'"
      ).all();
      const settings = {};
      for (const row of results) {
        try {
          settings[row.setting_key] = JSON.parse(row.value_json);
        } catch {
          settings[row.setting_key] = row.value_json;
        }
      }
      return json({ settings });
    }

    if (request.method === "PATCH") {
      if (!hasCapability(member.role, "settings.write")) return json({ error: "Forbidden: settings.write permission required" }, 403);
      const parsed = await parseJsonBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      if (!body.settings || typeof body.settings !== "object" || Array.isArray(body.settings)) {
        return json({ error: "settings must be an object of key-value pairs" }, 400);
      }

      const statements = [];
      for (const [key, val] of Object.entries(body.settings)) {
        const valJson = JSON.stringify(val);
        statements.push(
          env.DB.prepare(
            "INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')"
          ).bind(key, valJson, member.email)
        );
      }

      if (statements.length > 0) {
        await env.DB.batch(statements);
        await audit(env, member, "settings.update", "settings", null, { keys: Object.keys(body.settings) });
        await invalidateCache(ctx, env, ["cms-public-content", "cms-public-settings"]);
      }

      return json({ updated: Object.keys(body.settings) });
    }
  }

  // 8. Audit Log
  if (resource === "audit" && request.method === "GET") {
    if (!hasCapability(member.role, "audit.read")) return json({ error: "Forbidden: audit.read permission required" }, 403);
    const { results = [] } = await env.DB.prepare(
      "SELECT id, actor_email, action, entity_type, entity_id, detail_json, created_at FROM cms_audit_logs ORDER BY created_at DESC LIMIT 50"
    ).all();
    return json({
      items: results.map(r => ({
        ...r,
        detail: r.detail_json ? JSON.parse(r.detail_json) : {}
      }))
    });
  }

  return json({ error: "Route not found" }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    // Public content route CORS (read-only for all origins, e.g. traiinc.com)
    if (url.pathname === "/api/public/v1/content") {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-methods": "GET, OPTIONS",
            "access-control-allow-headers": "content-type"
          }
        });
      }
      if (request.method !== "GET") {
        return json({ error: "Method not allowed" }, 405, { "access-control-allow-origin": "*" });
      }
      return await publicContent(request, env, ctx);
    }

    // Public settings route CORS (read-only for all origins)
    if (url.pathname === "/api/public/v1/settings") {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-methods": "GET, OPTIONS",
            "access-control-allow-headers": "content-type"
          }
        });
      }
      if (request.method !== "GET") {
        return json({ error: "Method not allowed" }, 405, { "access-control-allow-origin": "*" });
      }
      const { results = [] } = await env.DB.prepare(
        "SELECT setting_key, value_json, updated_at FROM cms_settings WHERE setting_key NOT LIKE '%_enc'"
      ).all();
      const settings = {};
      for (const row of results) {
        try {
          settings[row.setting_key] = JSON.parse(row.value_json);
        } catch {
          settings[row.setting_key] = row.value_json;
        }
      }
      const settingsCacheHeaders = {
        "cache-control": "public, max-age=0, s-maxage=300, must-revalidate",
        "cache-tag": "cms-public-content, cms-public-settings",
        "access-control-allow-origin": "*"
      };
      return json({ settings }, 200, settingsCacheHeaders);
    }

    // Admin API routes (strictly whitelisted CORS for admin origin with credentials)
    const isLocalDevOrigin = isLocalRequest(request) &&
      origin && (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:"));
    const isAllowedAdminOrigin = (origin && env.ADMIN_ORIGIN && origin === env.ADMIN_ORIGIN) || isLocalDevOrigin;

    const adminCors = isAllowedAdminOrigin
      ? { "access-control-allow-origin": origin, "access-control-allow-credentials": "true", "vary": "Origin" }
      : {};

    // Handle preflight OPTIONS before authentication
    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/admin/v1/")) {
      return new Response(null, {
        status: 204,
        headers: {
          ...adminCors,
          "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
          "access-control-allow-headers": "content-type"
        }
      });
    }

    let response;
    try {
      if (url.pathname.startsWith("/api/admin/v1/")) {
        if (!["GET", "POST", "PATCH", "DELETE"].includes(request.method)) {
          response = json({ error: "Method not allowed" }, 405);
        } else if (["POST", "PATCH", "DELETE"].includes(request.method) && (!origin || !isAllowedAdminOrigin)) {
          // Enforce Origin check for state-mutating requests from browser clients
          response = json({ error: "Forbidden: invalid or missing request origin" }, 403);
        } else if (url.pathname === "/api/admin/v1/auth/login") {
          if (request.method !== "POST") {
            response = json({ error: "Method not allowed" }, 405);
          } else {
            response = await handleLogin(request, env);
          }
        } else if (url.pathname === "/api/admin/v1/auth/logout") {
          if (request.method !== "POST") {
            response = json({ error: "Method not allowed" }, 405);
          } else {
            response = await handleLogout(request, env);
          }
        } else {
          const authResult = await requireMember(request, env, "viewer");
          if (authResult.error) {
            response = json({ error: authResult.error }, authResult.status || 401);
          } else {
            response = await adminApi(request, env, ctx, authResult.member);
          }
        }
      } else {
        response = json({ error: "Not found" }, 404);
      }
    } catch (error) {
      console.error("CMS API unexpected error:", error);
      response = json({ error: "Internal server error" }, 500);
    }

    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(adminCors)) {
      headers.set(key, value);
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runSocialCron(env, ctx));
  }
};
