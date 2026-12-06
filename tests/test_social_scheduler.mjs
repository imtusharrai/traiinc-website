import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import workerModule from '../src/index.js';
import { encryptCredentials, decryptCredentials } from '../src/social/crypto.js';
import { runSocialCron } from '../src/social/scheduler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

console.log("Running Social Media Scheduler & Multi-Platform API Tests...\n");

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

// Test 1: AES-256-GCM encryption fails closed in production without key & roundtrips cleanly
{
  await assert.rejects(
    () => encryptCredentials({}, { access_token: "secret" }),
    /SOCIAL_ENCRYPTION_KEY/
  );
  const enc = await encryptCredentials({ SOCIAL_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" }, { token: "abc-123" });
  assert.ok(enc.startsWith("v1."), "Encrypted envelope must use v1 prefix");
  const dec = await decryptCredentials({ SOCIAL_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" }, enc);
  assert.strictEqual(dec.token, "abc-123");
  console.log("PASS Test 1: AES-256-GCM credential encryption/decryption & fail-closed guard verified.");
}

const db = createMemoryD1();
db.sqlite.prepare("INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)").run("owner@traiinc.com", "owner");

const mockApiCalls = [];
let simulateIgFailure = true;

const mockFetch = async (url, opts = {}) => {
  const u = String(url);
  const body = opts.body ? (typeof opts.body === "string" ? opts.body : "<binary>") : "";
  mockApiCalls.push({ url: u, method: opts.method || "GET", body });

  const jsonRes = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

  if (u.includes("api.linkedin.com/rest/posts")) return jsonRes({ id: "urn:li:share:999" }, 201);
  if (u.includes("graph.facebook.com/v21.0/") && u.endsWith("/photos")) return jsonRes({ id: "fb_photo_1" });
  if (u.includes("graph.facebook.com/v21.0/") && u.endsWith("/media")) {
    if (simulateIgFailure) return jsonRes({ error: { message: "Temporary IG media fetch timeout" } }, 500);
    return jsonRes({ id: "ig_container_1" });
  }
  if (u.includes("graph.facebook.com/v21.0/") && u.endsWith("/media_publish")) return jsonRes({ id: "ig_post_1" });
  if (u.includes("graph.threads.net/v1.0/") && u.endsWith("/threads")) return jsonRes({ id: "th_container_1" });
  if (u.includes("graph.threads.net/v1.0/") && u.endsWith("/threads_publish")) return jsonRes({ id: "th_post_1" });
  if (u.includes("api.twitter.com/2/tweets")) return jsonRes({ data: { id: "tw_12345" } }, 201);
  if (u.includes("api.twitter.com/2/oauth2/token")) return jsonRes({ access_token: "x_tok_new", refresh_token: "x_ref_new", expires_in: 7200 });
  if (u.includes("api.twitter.com/2/users/me")) return jsonRes({ data: { id: "888", username: "inctrai" } });
  if (u.includes("mybusiness.googleapis.com/v4/")) return jsonRes({ name: "accounts/1/locations/2/localPosts/3", searchUrl: "https://posts.gle/abc" });
  if (u.includes("bsky.social/xrpc/com.atproto.server.createSession")) return jsonRes({ accessJwt: "bsky_jwt", did: "did:plc:trai" });
  if (u.includes("bsky.social/xrpc/com.atproto.repo.createRecord")) return jsonRes({ uri: "at://did:plc:trai/app.bsky.feed.post/3kabc" });
  if (u.includes("api.telegram.org/bot")) return jsonRes({ ok: true, result: { message_id: 42 } });
  if (u.includes("dev.to/api/articles")) return jsonRes({ id: 777, url: "https://dev.to/traiinc/post-777" });
  if (u.includes("hooks.example.com/webhook")) return jsonRes({ id: "wh_1", url: "https://hooks.example.com/ok" });

  return jsonRes({ error: `Unhandled mock URL: ${u}` }, 404);
};

const env = {
  ENVIRONMENT: "test",
  ADMIN_ORIGIN: "https://admin.traiinc.com",
  SOCIAL_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  __testMember: { email: "owner@traiinc.com", role: "owner" },
  __fetch: mockFetch,
  DB: db
};

async function adminCall(pathArg, method = "GET", body = null) {
  const req = new Request(`https://api.traiinc.com${pathArg}`, {
    method,
    headers: {
      "Origin": "https://admin.traiinc.com",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  return workerModule.fetch(req, env, { waitUntil() {} });
}

// Test 2: Platform catalog includes all 12 platforms
{
  const res = await adminCall("/api/admin/v1/social/platforms");
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  const ids = new Set(data.platforms.map(p => p.id));
  for (const required of ["linkedin", "facebook", "instagram", "threads", "x", "youtube", "gbp", "bluesky", "mastodon", "telegram", "devto", "webhook"]) {
    assert.ok(ids.has(required), `Missing platform ${required}`);
    const plat = data.platforms.find(p => p.id === required);
    assert.ok(plat.setupGuide && Array.isArray(plat.setupGuide.steps) && plat.setupGuide.steps.length >= 3, `${required} must include step-by-step setupGuide`);
    assert.ok(Array.isArray(plat.setupGuide.links) && plat.setupGuide.links.length >= 1 && plat.setupGuide.links.every(l => l.url.startsWith("https://")), `${required} must include https setup links`);
  }
  console.log("PASS Test 2: All 12 social & distribution platforms exposed cleanly with official setup guides and links.");
}

// Test 3: Connect accounts across platforms; credentials stored encrypted and never leaked
const accountIds = {};
{
  const setups = [
    { platform: "linkedin", account_name: "Trai Inc LinkedIn", config: { author_urn: "urn:li:organization:101" }, credentials: { access_token: "li_sec_1" } },
    { platform: "facebook", account_name: "Trai Inc FB", config: { page_id: "202" }, credentials: { access_token: "fb_sec_1" } },
    { platform: "instagram", account_name: "@traiinc IG", config: { ig_user_id: "303" }, credentials: { access_token: "ig_sec_1" } },
    { platform: "threads", account_name: "@traiinc Threads", config: { threads_user_id: "404" }, credentials: { access_token: "th_sec_1" } },
    { platform: "x", account_name: "@inctrai X", config: { username: "@inctrai" }, credentials: { access_token: "x_sec_1" } },
    { platform: "gbp", account_name: "Trai Inc Lucknow GBP", config: { account_id: "1", location_id: "2" }, credentials: { access_token: "gbp_sec_1" } },
    { platform: "bluesky", account_name: "traiinc.bsky.social", config: { handle: "traiinc.bsky.social" }, credentials: { app_password: "bsky-app-password" } },
    { platform: "telegram", account_name: "@traiinc_official", config: { chat_id: "@traiinc_official" }, credentials: { bot_token: "123:tg_bot" } },
    { platform: "devto", account_name: "Trai Inc Dev.to", config: { default_tags: "ai,software" }, credentials: { api_key: "devto_key_1" } },
    { platform: "webhook", account_name: "n8n Automation Bridge", config: {}, credentials: { webhook_url: "https://hooks.example.com/webhook", signing_secret: "wh_secret" } }
  ];

  for (const s of setups) {
    const res = await adminCall("/api/admin/v1/social/accounts", "POST", s);
    assert.strictEqual(res.status, 201, `Creating ${s.platform} account should succeed`);
    const created = await res.json();
    accountIds[s.platform] = created.id;
  }

  // Raw DB check: encrypted
  const rawRow = db.sqlite.prepare("SELECT credentials_enc FROM cms_social_accounts WHERE id = ?").get(accountIds.linkedin);
  assert.ok(rawRow.credentials_enc.startsWith("v1."), "Stored credentials must be encrypted");

  // API GET check: never returns credentials_enc
  const listRes = await adminCall("/api/admin/v1/social/accounts");
  const listData = await listRes.json();
  assert.strictEqual(listData.items.length, setups.length);
  for (const item of listData.items) {
    assert.strictEqual(item.credentials_enc, undefined, "credentials_enc must never be returned by API");
    assert.strictEqual(item.has_credentials, 1);
  }
  console.log("PASS Test 3: Connected accounts encrypt credentials at rest and never expose them via API.");
}

// Test 4: OAuth App Setup + OAuth Start + OAuth Callback flow
{
  const appRes = await adminCall("/api/admin/v1/social/oauth-apps", "PATCH", {
    platform: "x",
    client_id: "x_client_id_123",
    client_secret: "x_client_secret_xyz"
  });
  assert.strictEqual(appRes.status, 200);

  const getAppsRes = await adminCall("/api/admin/v1/social/oauth-apps");
  const getAppsData = await getAppsRes.json();
  assert.strictEqual(getAppsData.apps.x.client_id, "x_client_id_123");
  assert.strictEqual(getAppsData.apps.x.has_secret, true);
  assert.strictEqual(getAppsData.apps.x.client_secret, undefined, "client_secret must never be returned");

  // Explicit owner-only audited secret reveal returns secret, while non-owners get 403
  const revealOwnerRes = await adminCall("/api/admin/v1/social/oauth-apps/x/reveal", "POST", {});
  assert.strictEqual(revealOwnerRes.status, 200);
  const revealOwnerData = await revealOwnerRes.json();
  assert.strictEqual(revealOwnerData.client_secret, "x_client_secret_xyz");

  const revealNonOwnerRes = await workerModule.fetch(new Request("https://api.traiinc.com/api/admin/v1/social/oauth-apps/x/reveal", {
    method: "POST",
    headers: { "Origin": "https://admin.traiinc.com", "Content-Type": "application/json" },
    body: "{}"
  }), { ...env, __testMember: { email: "social@traiinc.com", role: "social_manager" } }, { waitUntil() {} });
  assert.strictEqual(revealNonOwnerRes.status, 403, "Non-owner roles must be blocked from revealing stored OAuth secrets");

  const startRes = await adminCall("/api/admin/v1/social/oauth/start", "POST", {
    platform: "x",
    account_name: "Trai Inc OAuth X"
  });
  assert.strictEqual(startRes.status, 200);
  const startData = await startRes.json();
  const authUrl = new URL(startData.authorize_url);
  const state = authUrl.searchParams.get("state");
  assert.ok(state, "OAuth authorize URL must include state");
  assert.ok(authUrl.searchParams.get("code_challenge"), "X OAuth must include PKCE code_challenge");

  const cbRes = await adminCall(`/api/admin/v1/social/oauth/callback?code=auth_code_99&state=${encodeURIComponent(state)}`);
  assert.strictEqual(cbRes.status, 200);
  const cbHtml = await cbRes.text();
  assert.ok(cbHtml.includes("Account Connected"), "OAuth callback must connect account cleanly");
  console.log("PASS Test 4: OAuth 2.0 PKCE start, encrypted app config, and callback exchange verified.");
}

// Test 5: Post validation rejects IG without media or X >280 chars without override
{
  const noMediaIg = await adminCall("/api/admin/v1/social/posts", "POST", {
    body: "Text only post",
    target_account_ids: [accountIds.instagram],
    status: "scheduled",
    scheduled_at: new Date(Date.now() + 3600000).toISOString()
  });
  assert.strictEqual(noMediaIg.status, 400);

  const longX = await adminCall("/api/admin/v1/social/posts", "POST", {
    body: "A".repeat(290),
    target_account_ids: [accountIds.x],
    status: "scheduled",
    scheduled_at: new Date(Date.now() + 3600000).toISOString()
  });
  assert.strictEqual(longX.status, 400);
  console.log("PASS Test 5: Platform validation blocks invalid IG media or oversized X posts.");
}

// Test 6: Schedule due post + future post; Cron publishes due post atomically and supports partial_failed retry
{
  const dueTargets = [
    accountIds.linkedin, accountIds.facebook, accountIds.instagram,
    accountIds.threads, accountIds.x, accountIds.gbp,
    accountIds.bluesky, accountIds.telegram, accountIds.devto, accountIds.webhook
  ];

  // Due 2 minutes ago
  const duePostRes = await adminCall("/api/admin/v1/social/posts", "POST", {
    title: "AI Engineering Playbook 2026",
    body: "Ship investor-ready AI platforms in 30 days with milestone guarantees.",
    link_url: "https://traiinc.com/blog-building-mvp-30-days.html",
    media_url: "https://traiinc.com/img/blog/mvp-playbook.webp",
    media_type: "image",
    category: "blog_syndication",
    per_platform: { x: { body: "Ship AI platforms in 30 days. Playbook inside:" } },
    target_account_ids: dueTargets,
    status: "scheduled",
    scheduled_at: new Date(Date.now() - 120000).toISOString()
  });
  assert.strictEqual(duePostRes.status, 201);
  const duePost = await duePostRes.json();

  // Future post (2 hours ahead) must NOT be picked up by cron
  const futurePostRes = await adminCall("/api/admin/v1/social/posts", "POST", {
    title: "Future Scheduled Post",
    body: "This belongs in the future queue.",
    target_account_ids: [accountIds.linkedin],
    status: "scheduled",
    scheduled_at: new Date(Date.now() + 7200000).toISOString()
  });
  assert.strictEqual(futurePostRes.status, 201);
  const futurePost = await futurePostRes.json();

  // Run cron with simulated IG failure -> should result in partial_failed (9 succeeded, 1 failed)
  const cronResult = await runSocialCron(env, { waitUntil() {} }, { fetchImpl: mockFetch });
  assert.strictEqual(cronResult.length, 1, "Cron must only dispatch the 1 due post, skipping future post");
  assert.strictEqual(cronResult[0].post_id, duePost.id);
  assert.strictEqual(cronResult[0].status, "partial_failed");

  // Confirm future post stayed scheduled
  const futureRow = db.sqlite.prepare("SELECT status FROM cms_social_posts WHERE id = ?").get(futurePost.id);
  assert.strictEqual(futureRow.status, "scheduled");

  // Retry failed only -> IG succeeds now without re-posting to the 9 already-published platforms!
  mockApiCalls.length = 0;
  simulateIgFailure = false;
  const retryRes = await adminCall(`/api/admin/v1/social/posts/${duePost.id}/retry`, "POST", {});
  assert.strictEqual(retryRes.status, 200);
  const retryData = await retryRes.json();
  assert.strictEqual(retryData.status, "published");
  assert.strictEqual(retryData.deliveries.length, 1, "Retry must ONLY target the 1 failed delivery");
  assert.strictEqual(retryData.deliveries[0].platform, "instagram");
  assert.strictEqual(mockApiCalls.filter(c => c.url.includes("api.linkedin.com")).length, 0, "Already-published platforms must not be double-posted");

  // Confirm 10 deliveries recorded cleanly
  const postsList = await (await adminCall("/api/admin/v1/social/posts")).json();
  const updatedDue = postsList.items.find(p => p.id === duePost.id);
  assert.strictEqual(updatedDue.status, "published");
  assert.strictEqual(updatedDue.deliveries.length, 10);
  assert.ok(updatedDue.deliveries.every(d => d.status === "published"));
  console.log("PASS Test 6: Cron dispatch, multi-platform delivery tracking, future-queue skipping, and failed-only retry verified.");
}

// Test 7: Founder Profile vs Company Profile channels, filtering, OAuth persistence, and simultaneous dual-voice publishing
{
  const founderLiRes = await adminCall("/api/admin/v1/social/accounts", "POST", {
    platform: "linkedin",
    profile_type: "founder",
    brand_name: "Tushar Rai",
    account_name: "Tushar Rai LinkedIn",
    config: { author_urn: "urn:li:person:tushar99" },
    credentials: { access_token: "li_founder_sec" }
  });
  assert.strictEqual(founderLiRes.status, 201);
  const founderLi = await founderLiRes.json();
  assert.strictEqual(founderLi.profile_type, "founder");
  assert.strictEqual(founderLi.brand_name, "Tushar Rai");

  // Filter checks on GET /accounts
  const founderOnlyAccs = await (await adminCall("/api/admin/v1/social/accounts?profile_type=founder")).json();
  assert.ok(founderOnlyAccs.items.some(a => a.id === founderLi.id));
  assert.ok(founderOnlyAccs.items.every(a => a.profile_type === "founder"));

  const companyOnlyAccs = await (await adminCall("/api/admin/v1/social/accounts?profile_type=company")).json();
  assert.ok(companyOnlyAccs.items.some(a => a.id === accountIds.linkedin));
  assert.ok(companyOnlyAccs.items.every(a => a.profile_type === "company"));

  // OAuth start/callback preserves Founder profile metadata
  const startFounderOAuth = await (await adminCall("/api/admin/v1/social/oauth/start", "POST", {
    platform: "x",
    profile_type: "founder",
    brand_name: "Tushar Rai",
    account_name: "Tushar Rai Personal X"
  })).json();
  const stateFounder = new URL(startFounderOAuth.authorize_url).searchParams.get("state");
  const cbFounder = await adminCall(`/api/admin/v1/social/oauth/callback?code=founder_code&state=${encodeURIComponent(stateFounder)}`);
  assert.strictEqual(cbFounder.status, 200);
  const founderRow = db.sqlite.prepare("SELECT profile_type, brand_name FROM cms_social_accounts WHERE account_name = ?").get("Tushar Rai Personal X");
  assert.strictEqual(founderRow.profile_type, "founder");
  assert.strictEqual(founderRow.brand_name, "Tushar Rai");

  // Create Founder-only draft & dual-profile scheduled post
  const founderDraftRes = await adminCall("/api/admin/v1/social/posts", "POST", {
    title: "Founder Only Draft",
    body: "Lessons from building AI systems as a founder.",
    target_account_ids: [founderLi.id],
    status: "draft"
  });
  assert.strictEqual(founderDraftRes.status, 201);
  const founderDraft = await founderDraftRes.json();
  assert.strictEqual(founderDraft.profile_scope, "founder");

  const bothPostRes = await adminCall("/api/admin/v1/social/posts", "POST", {
    title: "Launch Announcement",
    body: "Fallback master caption",
    per_platform: {
      __founder: { body: "Personal founder take from Tushar!" },
      __company: { body: "Official Trai Inc engineering update." }
    },
    target_account_ids: [founderLi.id, accountIds.linkedin],
    status: "scheduled",
    scheduled_at: new Date(Date.now() + 3600000).toISOString()
  });
  assert.strictEqual(bothPostRes.status, 201);
  const bothPost = await bothPostRes.json();
  assert.strictEqual(bothPost.profile_scope, "both");

  // Filter GET /posts by profile_scope
  const founderPosts = await (await adminCall("/api/admin/v1/social/posts?profile_scope=founder")).json();
  assert.ok(founderPosts.items.some(p => p.id === founderDraft.id));
  assert.ok(founderPosts.items.some(p => p.id === bothPost.id));

  const companyPosts = await (await adminCall("/api/admin/v1/social/posts?profile_scope=company")).json();
  assert.ok(!companyPosts.items.some(p => p.id === founderDraft.id), "Founder-only post must not appear in Company-only view");
  assert.ok(companyPosts.items.some(p => p.id === bothPost.id), "Both-profile post should appear in Company view");

  // Publish simultaneously to Founder LinkedIn + Company LinkedIn and verify separate voice copy
  mockApiCalls.length = 0;
  const pubRes = await adminCall(`/api/admin/v1/social/posts/${bothPost.id}/publish-now`, "POST", {});
  assert.strictEqual(pubRes.status, 200);
  const pubData = await pubRes.json();
  assert.strictEqual(pubData.status, "published");

  const liPayloads = mockApiCalls
    .filter(c => c.url.includes("api.linkedin.com/rest/posts"))
    .map(c => JSON.parse(c.body));
  assert.strictEqual(liPayloads.length, 2);
  const founderCall = liPayloads.find(p => p.author === "urn:li:person:tushar99");
  const companyCall = liPayloads.find(p => p.author === "urn:li:organization:101");
  assert.ok(founderCall && founderCall.commentary.includes("Personal founder take from Tushar!"));
  assert.ok(companyCall && companyCall.commentary.includes("Official Trai Inc engineering update."));

  // Switching an account to profile_type="both" makes it appear in BOTH Personal and Company filters
  const patchBothRes = await adminCall(`/api/admin/v1/social/accounts/${founderLi.id}`, "PATCH", {
    profile_type: "both",
    brand_name: "Tushar Rai & Trai Inc"
  });
  assert.strictEqual(patchBothRes.status, 200);
  const personalFiltered = await (await adminCall("/api/admin/v1/social/accounts?profile_type=founder")).json();
  const companyFiltered = await (await adminCall("/api/admin/v1/social/accounts?profile_type=company")).json();
  assert.ok(personalFiltered.items.some(a => a.id === founderLi.id), "'both' channel must appear in Personal Profile filter");
  assert.ok(companyFiltered.items.some(a => a.id === founderLi.id), "'both' channel must appear in Company Profile filter");

  const sharedPostRes = await adminCall("/api/admin/v1/social/posts", "POST", {
    title: "Shared Channel Draft",
    body: "Shared channel post across personal and company visibility.",
    target_account_ids: [founderLi.id],
    status: "draft"
  });
  assert.strictEqual(sharedPostRes.status, 201);
  const sharedPost = await sharedPostRes.json();
  assert.strictEqual(sharedPost.profile_scope, "both");
  console.log("PASS Test 7: Personal & Company profiles, shared 'both' visibility, filtering, OAuth persistence, and dual-voice publishing verified.");
}

console.log("\nALL 7 SOCIAL MEDIA SCHEDULER & MULTI-PLATFORM API TESTS PASSED!");
