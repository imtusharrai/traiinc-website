/**
 * src/social/scheduler.js
 *
 * Social Media Scheduler API endpoints, OAuth2 orchestration,
 * encrypted credential management, and Cloudflare Cron dispatch engine.
 */

import { hasCapability } from "../rbac.js";
import { decryptCredentials, encryptCredentials, generatePkcePair, bytesToBase64Url } from "./crypto.js";
import {
  buildOAuthAuthorizeUrl,
  exchangeOAuthCode,
  getPlatformSpec,
  getPublicPlatformsList,
  publishToPlatform,
  refreshOAuthTokenIfNeeded,
  validatePostForAccount
} from "./platforms.js";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function parseBody(request) {
  try {
    const text = await request.text();
    if (text.length > 524288) return { error: json({ error: "Payload too large" }, 413) };
    return { data: JSON.parse(text) };
  } catch {
    return { error: json({ error: "Malformed JSON body" }, 400) };
  }
}

function normalizeUtcSchedule(val) {
  if (!val) return null;
  const d = new Date(String(val).trim());
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace("T", " ");
}

async function loadOAuthAppsMap(env) {
  const row = await env.DB.prepare(
    "SELECT value_json FROM cms_settings WHERE setting_key = 'social_oauth_apps_enc' LIMIT 1"
  ).first();
  if (!row || !row.value_json) return {};
  try {
    const wrapped = JSON.parse(row.value_json);
    if (typeof wrapped === "string" && wrapped.startsWith("v1.")) {
      return await decryptCredentials(env, wrapped);
    }
    return {};
  } catch {
    return {};
  }
}

async function getOAuthAppCredentials(env, platformId) {
  // Check Worker env vars/secrets first, then encrypted cms_settings
  const envPrefix = `OAUTH_${String(platformId).toUpperCase()}`;
  const envClientId = env[`${envPrefix}_CLIENT_ID`];
  const envClientSecret = env[`${envPrefix}_CLIENT_SECRET`];
  if (envClientId && envClientSecret) {
    return { client_id: envClientId, client_secret: envClientSecret };
  }
  const map = await loadOAuthAppsMap(env);
  return map[platformId] || null;
}

export async function dispatchSocialPost(env, postRow, options = {}) {
  const fetchImpl = options.fetchImpl || env.__fetch || fetch;
  const retryOnlyFailed = Boolean(options.retryOnlyFailed);

  const targetIds = JSON.parse(postRow.target_account_ids_json || "[]");
  if (!Array.isArray(targetIds) || targetIds.length === 0) {
    await env.DB.prepare(
      "UPDATE cms_social_posts SET status = 'failed', updated_at = datetime('now') WHERE id = ?"
    ).bind(postRow.id).run();
    return { status: "failed", deliveries: [] };
  }

  const post = {
    id: postRow.id,
    title: postRow.title || "",
    body: postRow.body || "",
    link_url: postRow.link_url || "",
    media_url: postRow.media_url || "",
    media_type: postRow.media_type || "none",
    cta_type: postRow.cta_type || "",
    category: postRow.category || "value",
    per_platform: JSON.parse(postRow.per_platform_json || "{}")
  };

  let existingSucceededIds = new Set();
  if (retryOnlyFailed) {
    const { results: prev = [] } = await env.DB.prepare(
      "SELECT account_id, status FROM cms_social_deliveries WHERE post_id = ?"
    ).bind(postRow.id).all();
    for (const d of prev) {
      if (d.status === "published") existingSucceededIds.add(d.account_id);
    }
  }

  const deliveries = [];
  let successCount = existingSucceededIds.size;
  let failureCount = 0;

  for (const accountId of targetIds) {
    if (retryOnlyFailed && existingSucceededIds.has(accountId)) {
      continue;
    }

    const account = await env.DB.prepare(
      "SELECT * FROM cms_social_accounts WHERE id = ? LIMIT 1"
    ).bind(accountId).first();

    if (!account || account.active !== 1) {
      failureCount++;
      const errMsg = !account ? "Target account was deleted" : "Target account is inactive";
      await upsertDelivery(env, {
        postId: postRow.id,
        accountId,
        platform: account?.platform || "unknown",
        status: "failed",
        errorMessage: errMsg
      });
      deliveries.push({ account_id: accountId, status: "failed", error_message: errMsg });
      continue;
    }

    const validationError = validatePostForAccount(post, account);
    if (validationError) {
      failureCount++;
      await upsertDelivery(env, {
        postId: postRow.id,
        accountId: account.id,
        platform: account.platform,
        status: "failed",
        errorMessage: validationError
      });
      deliveries.push({ account_id: account.id, platform: account.platform, status: "failed", error_message: validationError });
      continue;
    }

    let credentials;
    let config;
    try {
      credentials = await decryptCredentials(env, account.credentials_enc);
      config = JSON.parse(account.config_json || "{}");

      if (account.auth_mode === "oauth2") {
        const oauthApp = await getOAuthAppCredentials(env, account.platform);
        const refreshed = await refreshOAuthTokenIfNeeded({
          account,
          credentials,
          oauthAppCredentials: oauthApp,
          fetchImpl
        });
        if (refreshed) {
          credentials = refreshed;
          const encrypted = await encryptCredentials(env, refreshed);
          await env.DB.prepare(
            "UPDATE cms_social_accounts SET credentials_enc = ?, token_expires_at = ?, updated_at = datetime('now') WHERE id = ?"
          ).bind(encrypted, refreshed.expires_at || null, account.id).run();
        }
      }

      const result = await publishToPlatform({ account, credentials, config, post, fetchImpl });
      successCount++;

      await upsertDelivery(env, {
        postId: postRow.id,
        accountId: account.id,
        platform: account.platform,
        status: "published",
        externalPostId: result.externalPostId || "",
        externalPostUrl: result.externalPostUrl || "",
        errorMessage: null
      });
      await env.DB.prepare(
        "UPDATE cms_social_accounts SET last_verified_at = datetime('now'), last_error = NULL, updated_at = datetime('now') WHERE id = ?"
      ).bind(account.id).run();

      deliveries.push({
        account_id: account.id,
        platform: account.platform,
        status: "published",
        external_post_id: result.externalPostId || "",
        external_post_url: result.externalPostUrl || ""
      });
    } catch (err) {
      failureCount++;
      const msg = String(err?.message || err).slice(0, 500);
      await upsertDelivery(env, {
        postId: postRow.id,
        accountId: account.id,
        platform: account.platform,
        status: "failed",
        errorMessage: msg
      });
      await env.DB.prepare(
        "UPDATE cms_social_accounts SET last_error = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(msg, account.id).run();

      deliveries.push({ account_id: account.id, platform: account.platform, status: "failed", error_message: msg });
    }
  }

  let finalStatus = "failed";
  if (successCount > 0 && failureCount === 0) finalStatus = "published";
  else if (successCount > 0 && failureCount > 0) finalStatus = "partial_failed";

  await env.DB.prepare(
    "UPDATE cms_social_posts SET status = ?, published_at = CASE WHEN ? > 0 THEN COALESCE(published_at, datetime('now')) ELSE published_at END, updated_at = datetime('now') WHERE id = ?"
  ).bind(finalStatus, successCount, postRow.id).run();

  return { status: finalStatus, deliveries };
}

async function upsertDelivery(env, { postId, accountId, platform, status, externalPostId = null, externalPostUrl = null, errorMessage = null }) {
  const id = crypto.randomUUID();
  const publishedAtSql = status === "published" ? "datetime('now')" : "NULL";
  await env.DB.prepare(
    `INSERT INTO cms_social_deliveries (
      id, post_id, account_id, platform, status, external_post_id, external_post_url, error_message, attempt_count, published_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ${publishedAtSql}, datetime('now'))
    ON CONFLICT(post_id, account_id) DO UPDATE SET
      status = excluded.status,
      external_post_id = COALESCE(excluded.external_post_id, cms_social_deliveries.external_post_id),
      external_post_url = COALESCE(excluded.external_post_url, cms_social_deliveries.external_post_url),
      error_message = excluded.error_message,
      attempt_count = cms_social_deliveries.attempt_count + 1,
      published_at = CASE WHEN excluded.status = 'published' THEN datetime('now') ELSE cms_social_deliveries.published_at END,
      updated_at = datetime('now')`
  ).bind(id, postId, accountId, platform, status, externalPostId, externalPostUrl, errorMessage).run();
}

export async function runSocialCron(env, ctx, options = {}) {
  await env.DB.prepare("DELETE FROM cms_social_oauth_states WHERE expires_at <= datetime('now')").run();

  const { results: duePosts = [] } = await env.DB.prepare(
    "SELECT * FROM cms_social_posts WHERE status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= datetime('now') ORDER BY scheduled_at ASC LIMIT 10"
  ).all();

  const processed = [];
  for (const postRow of duePosts) {
    // Atomic claim prevents duplicate publishing across overlapping cron runs
    const claim = await env.DB.prepare(
      "UPDATE cms_social_posts SET status = 'publishing', updated_at = datetime('now') WHERE id = ? AND status = 'scheduled'"
    ).bind(postRow.id).run();

    if (!claim?.meta?.changes) continue;

    const result = await dispatchSocialPost(env, postRow, options);
    processed.push({ post_id: postRow.id, status: result.status });

    await env.DB.prepare(
      "INSERT INTO cms_audit_logs (actor_email, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))"
    ).bind("system@scheduler", "social.post.cron_publish", "social_post", postRow.id, JSON.stringify({ status: result.status })).run();
  }

  return processed;
}

async function validatePostTargetsAndScope(db, candidatePost, targetIds, requestedScope) {
  const scopes = new Set();
  for (const accId of targetIds) {
    const acc = await db.prepare("SELECT id, platform, profile_type, active FROM cms_social_accounts WHERE id = ?").bind(accId).first();
    if (!acc || acc.active !== 1) {
      return { error: `Selected account '${accId}' is missing or inactive` };
    }
    const vErr = validatePostForAccount(candidatePost, acc);
    if (vErr) return { error: vErr };
    if (acc.profile_type === "both") {
      scopes.add("founder");
      scopes.add("company");
    } else {
      scopes.add(acc.profile_type === "founder" ? "founder" : "company");
    }
  }
  let profileScope = ["founder", "company", "both"].includes(requestedScope) ? requestedScope : "";
  if (!profileScope) {
    if (scopes.has("founder") && scopes.has("company")) profileScope = "both";
    else if (scopes.has("founder")) profileScope = "founder";
    else profileScope = "company";
  }
  return { profileScope };
}

export async function handleSocialAdminApi(request, env, ctx, member, auditFn) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  // parts: ['api', 'admin', 'v1', 'social', subResource, id, action]
  const subResource = parts[4] || "";
  const id = parts[5] || "";
  const action = parts[6] || "";

  // 1. Platform catalog + OAuth configuration status
  if (request.method === "GET" && subResource === "platforms") {
    const oauthMap = await loadOAuthAppsMap(env);
    const platforms = getPublicPlatformsList().map(p => {
      const envPrefix = `OAUTH_${p.id.toUpperCase()}`;
      const configured = Boolean((env[`${envPrefix}_CLIENT_ID`] && env[`${envPrefix}_CLIENT_SECRET`]) || (oauthMap[p.id]?.client_id && oauthMap[p.id]?.client_secret));
      return { ...p, oauth_configured: configured };
    });
    return json({ platforms });
  }

  // 2. OAuth App Credentials Config (Client ID + encrypted Client Secret)
  if (subResource === "oauth-apps") {
    if (request.method === "GET") {
      if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
      const oauthMap = await loadOAuthAppsMap(env);
      const apps = {};
      for (const [platformId, val] of Object.entries(oauthMap)) {
        apps[platformId] = {
          client_id: val.client_id || "",
          has_secret: Boolean(val.client_secret)
        };
      }
      return json({ apps, redirect_uri: `${url.origin}/api/admin/v1/social/oauth/callback` });
    }

    if (request.method === "PATCH") {
      if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const { platform, client_id, client_secret } = parsed.data;
      const spec = getPlatformSpec(platform);
      if (!spec || !spec.supportsOAuth) {
        return json({ error: "Unsupported OAuth platform" }, 400);
      }

      const existingMap = await loadOAuthAppsMap(env);
      const prev = existingMap[spec.id] || {};
      const nextClientId = client_id !== undefined ? String(client_id).trim() : (prev.client_id || "");
      const nextSecret = client_secret !== undefined && String(client_secret).trim()
        ? String(client_secret).trim()
        : (prev.client_secret || "");

      if (!nextClientId || !nextSecret) {
        return json({ error: "Both client_id and client_secret are required" }, 400);
      }

      existingMap[spec.id] = { client_id: nextClientId, client_secret: nextSecret };
      const encEnvelope = await encryptCredentials(env, existingMap);

      await env.DB.prepare(
        "INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at) VALUES ('social_oauth_apps_enc', ?, ?, datetime('now')) ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')"
      ).bind(JSON.stringify(encEnvelope), member.email).run();

      await auditFn(env, member, "social.oauth_app.update", "social_oauth", spec.id, { client_id: nextClientId });
      return json({ ok: true, platform: spec.id, client_id: nextClientId, has_secret: true });
    }

    if (request.method === "POST" && id && action === "reveal") {
      if (!hasCapability(member.role, "members.manage")) {
        return json({ error: "Forbidden: owner role required to reveal stored OAuth secrets" }, 403);
      }
      const spec = getPlatformSpec(id);
      if (!spec || !spec.supportsOAuth) return json({ error: "Unsupported OAuth platform" }, 400);
      const oauthMap = await loadOAuthAppsMap(env);
      const entry = oauthMap[spec.id];
      if (!entry || !entry.client_secret) return json({ error: "No stored client secret found" }, 404);
      await auditFn(env, member, "social.oauth_app.reveal", "social_oauth", spec.id, {});
      return json({ platform: spec.id, client_secret: entry.client_secret });
    }
  }

  // 3. OAuth Start & Callback
  if (subResource === "oauth" && id === "start" && request.method === "POST") {
    if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
    const parsed = await parseBody(request);
    if (parsed.error) return parsed.error;

    const platform = String(parsed.data.platform || "").toLowerCase().trim();
    const accountName = String(parsed.data.account_name || "").trim();
    const profileType = ["company", "founder", "both"].includes(parsed.data.profile_type) ? parsed.data.profile_type : "company";
    const brandName = String(parsed.data.brand_name || (profileType === "founder" ? "Tushar Rai" : (profileType === "both" ? "Tushar Rai & Trai Inc" : "Trai Inc"))).trim();
    const config = parsed.data.config && typeof parsed.data.config === "object" ? { ...parsed.data.config } : {};
    config.__profile_type = profileType;
    config.__brand_name = brandName;
    const spec = getPlatformSpec(platform);
    if (!spec || !spec.supportsOAuth) {
      return json({ error: "Platform does not support OAuth2" }, 400);
    }

    const oauthCreds = await getOAuthAppCredentials(env, platform);
    if (!oauthCreds?.client_id || !oauthCreds?.client_secret) {
      return json({ error: `Configure ${spec.name} OAuth Client ID and Client Secret first.` }, 400);
    }

    const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(24)));
    const pkce = spec.usePkce ? await generatePkcePair() : { verifier: "", challenge: "" };
    const redirectUri = `${url.origin}/api/admin/v1/social/oauth/callback`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 19).replace("T", " ");

    await env.DB.prepare(
      "INSERT INTO cms_social_oauth_states (state, platform, account_name, code_verifier, config_json, actor_email, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))"
    ).bind(state, platform, accountName, pkce.verifier, JSON.stringify(config), member.email, expiresAt).run();

    const authorizeUrl = buildOAuthAuthorizeUrl({
      platformId: platform,
      clientId: oauthCreds.client_id,
      redirectUri,
      state,
      codeChallenge: pkce.challenge,
      profileType
    });

    return json({ authorize_url: authorizeUrl, redirect_uri: redirectUri });
  }

  if (subResource === "oauth" && id === "callback" && request.method === "GET") {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const oauthErr = url.searchParams.get("error");
    const adminOrigin = env.ADMIN_ORIGIN || "https://admin.traiinc.com";

    if (oauthErr) {
      return htmlResponse(renderOAuthPopupResult(false, `Authorization declined: ${oauthErr}`, adminOrigin), 400);
    }
    if (!code || !state) {
      return htmlResponse(renderOAuthPopupResult(false, "Missing OAuth code or state parameter", adminOrigin), 400);
    }

    const stateRow = await env.DB.prepare(
      "SELECT * FROM cms_social_oauth_states WHERE state = ? AND expires_at > datetime('now') LIMIT 1"
    ).bind(state).first();

    if (!stateRow) {
      return htmlResponse(renderOAuthPopupResult(false, "OAuth state expired or invalid. Please retry.", adminOrigin), 400);
    }

    // Consume state immediately (single-use)
    await env.DB.prepare("DELETE FROM cms_social_oauth_states WHERE state = ?").bind(state).run();

    if (stateRow.actor_email !== member.email) {
      return htmlResponse(renderOAuthPopupResult(false, "Session mismatch for OAuth callback", adminOrigin), 403);
    }

    const oauthCreds = await getOAuthAppCredentials(env, stateRow.platform);
    if (!oauthCreds) {
      return htmlResponse(renderOAuthPopupResult(false, "OAuth app configuration missing", adminOrigin), 500);
    }

    try {
      const fetchImpl = env.__fetch || fetch;
      const exchanged = await exchangeOAuthCode({
        platformId: stateRow.platform,
        code,
        redirectUri: `${url.origin}/api/admin/v1/social/oauth/callback`,
        clientId: oauthCreds.client_id,
        clientSecret: oauthCreds.client_secret,
        codeVerifier: stateRow.code_verifier,
        fetchImpl
      });

      const userConfig = JSON.parse(stateRow.config_json || "{}");
      const profileType = ["company", "founder", "both"].includes(userConfig.__profile_type) ? userConfig.__profile_type : "company";
      const brandName = String(userConfig.__brand_name || (profileType === "founder" ? "Tushar Rai" : (profileType === "both" ? "Tushar Rai & Trai Inc" : "Trai Inc"))).trim();
      delete userConfig.__profile_type;
      delete userConfig.__brand_name;
      const mergedConfig = { ...(exchanged.discovered?.config || {}), ...userConfig };
      const externalId = exchanged.discovered?.externalAccountId || mergedConfig.author_urn || mergedConfig.page_id || mergedConfig.ig_user_id || mergedConfig.threads_user_id || mergedConfig.channel_id || mergedConfig.account_id || "";
      const accountName = stateRow.account_name || exchanged.discovered?.accountName || `${getPlatformSpec(stateRow.platform)?.name || stateRow.platform} Account`;
      const encrypted = await encryptCredentials(env, {
        access_token: exchanged.access_token,
        refresh_token: exchanged.refresh_token || ""
      });

      const accountId = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO cms_social_accounts (id, platform, profile_type, brand_name, account_name, external_account_id, auth_mode, credentials_enc, token_expires_at, config_json, active, last_verified_at, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'oauth2', ?, ?, ?, 1, datetime('now'), ?, datetime('now'), datetime('now'))"
      ).bind(accountId, stateRow.platform, profileType, brandName, accountName, externalId, encrypted, exchanged.expires_at || null, JSON.stringify(mergedConfig), member.email).run();

      await auditFn(env, member, "social.account.connect_oauth", "social_account", accountId, { platform: stateRow.platform, profile_type: profileType, brand_name: brandName, account_name: accountName });
      return htmlResponse(renderOAuthPopupResult(true, `Connected ${accountName}`, adminOrigin), 200);
    } catch (err) {
      return htmlResponse(renderOAuthPopupResult(false, err.message || "OAuth connection failed", adminOrigin), 500);
    }
  }

  // 4. Connected Social Accounts CRUD
  if (subResource === "accounts") {
    if (request.method === "GET") {
      const profileType = url.searchParams.get("profile_type");
      let sql = "SELECT id, platform, profile_type, brand_name, account_name, external_account_id, auth_mode, token_expires_at, config_json, active, last_verified_at, last_error, created_by, created_at, updated_at, (credentials_enc IS NOT NULL AND credentials_enc != '') AS has_credentials FROM cms_social_accounts";
      const bindings = [];
      if (profileType === "company" || profileType === "founder") {
        sql += " WHERE (profile_type = ? OR profile_type = 'both')";
        bindings.push(profileType);
      } else if (profileType === "both") {
        sql += " WHERE profile_type = 'both'";
      }
      sql += " ORDER BY profile_type DESC, platform, created_at DESC";
      const { results = [] } = await env.DB.prepare(sql).bind(...bindings).all();
      return json({
        items: results.map(r => ({
          ...r,
          config: r.config_json ? JSON.parse(r.config_json) : {}
        }))
      });
    }

    if (request.method === "POST" && !id) {
      if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const platform = String(body.platform || "").toLowerCase().trim();
      const spec = getPlatformSpec(platform);
      if (!spec) return json({ error: "Unsupported social platform" }, 400);

      const accountName = String(body.account_name || "").trim();
      if (!accountName) return json({ error: "Account name is required" }, 400);

      const profileType = ["company", "founder", "both"].includes(body.profile_type) ? body.profile_type : "company";
      const brandName = String(body.brand_name || (profileType === "founder" ? "Tushar Rai" : (profileType === "both" ? "Tushar Rai & Trai Inc" : "Trai Inc"))).trim();

      const credentials = body.credentials && typeof body.credentials === "object" ? body.credentials : {};
      for (const field of spec.credentialFields) {
        if (field.required && !String(credentials[field.key] || "").trim()) {
          return json({ error: `${field.label} is required for ${spec.name}` }, 400);
        }
      }

      const config = body.config && typeof body.config === "object" ? body.config : {};
      const externalId = String(
        body.external_account_id ||
        config.author_urn || config.page_id || config.ig_user_id ||
        config.threads_user_id || config.chat_id || config.handle || config.location_id || ""
      ).trim();

      const authMode = spec.authModes.includes(body.auth_mode) ? body.auth_mode : spec.authModes[0];
      const encrypted = await encryptCredentials(env, credentials);
      const accountId = crypto.randomUUID();

      await env.DB.prepare(
        "INSERT INTO cms_social_accounts (id, platform, profile_type, brand_name, account_name, external_account_id, auth_mode, credentials_enc, config_json, active, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'), datetime('now'))"
      ).bind(accountId, platform, profileType, brandName, accountName, externalId, authMode, encrypted, JSON.stringify(config), member.email).run();

      await auditFn(env, member, "social.account.create", "social_account", accountId, { platform, profile_type: profileType, brand_name: brandName, account_name: accountName });
      return json({ id: accountId, platform, profile_type: profileType, brand_name: brandName, account_name: accountName, external_account_id: externalId, active: 1 }, 201);
    }

    if (request.method === "PATCH" && id) {
      if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
      const current = await env.DB.prepare("SELECT * FROM cms_social_accounts WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Account not found" }, 404);

      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const accountName = body.account_name !== undefined ? String(body.account_name).trim() : current.account_name;
      const profileType = body.profile_type !== undefined && ["company", "founder", "both"].includes(body.profile_type)
        ? body.profile_type
        : (current.profile_type || "company");
      const brandName = body.brand_name !== undefined ? String(body.brand_name).trim() : (current.brand_name || "Trai Inc");
      const active = body.active !== undefined ? (body.active ? 1 : 0) : current.active;
      const currentConfig = JSON.parse(current.config_json || "{}");
      const nextConfig = body.config && typeof body.config === "object" ? { ...currentConfig, ...body.config } : currentConfig;
      const externalId = body.external_account_id !== undefined ? String(body.external_account_id).trim() : current.external_account_id;

      let nextEncrypted = current.credentials_enc;
      if (body.credentials && typeof body.credentials === "object" && Object.keys(body.credentials).length > 0) {
        const prevCreds = current.credentials_enc ? await decryptCredentials(env, current.credentials_enc) : {};
        nextEncrypted = await encryptCredentials(env, { ...prevCreds, ...body.credentials });
      }

      await env.DB.prepare(
        "UPDATE cms_social_accounts SET profile_type = ?, brand_name = ?, account_name = ?, external_account_id = ?, credentials_enc = ?, config_json = ?, active = ?, updated_at = datetime('now') WHERE id = ?"
      ).bind(profileType, brandName, accountName, externalId, nextEncrypted, JSON.stringify(nextConfig), active, id).run();

      await auditFn(env, member, "social.account.update", "social_account", id, { profile_type: profileType, brand_name: brandName, account_name: accountName, active });
      return json({ id, profile_type: profileType, brand_name: brandName, account_name: accountName, active });
    }

    if (request.method === "POST" && id && action === "reveal") {
      if (!hasCapability(member.role, "members.manage")) {
        return json({ error: "Forbidden: owner role required to reveal stored credentials" }, 403);
      }
      const current = await env.DB.prepare("SELECT id, platform, credentials_enc FROM cms_social_accounts WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Account not found" }, 404);
      const credentials = current.credentials_enc ? await decryptCredentials(env, current.credentials_enc) : {};
      await auditFn(env, member, "social.account.reveal", "social_account", id, { platform: current.platform });
      return json({ id: current.id, credentials });
    }

    if (request.method === "DELETE" && id) {
      if (!hasCapability(member.role, "social.channels.manage")) return json({ error: "Forbidden: social.channels.manage permission required" }, 403);
      const result = await env.DB.prepare("DELETE FROM cms_social_accounts WHERE id = ?").bind(id).run();
      if (!result.meta.changes) return json({ error: "Account not found" }, 404);
      await auditFn(env, member, "social.account.delete", "social_account", id, {});
      return json({ id, deleted: true });
    }
  }

  // 5. Social Posts & Scheduler Queue
  if (subResource === "posts") {
    if (request.method === "GET" && !id) {
      const status = url.searchParams.get("status");
      const category = url.searchParams.get("category");
      const profileScope = url.searchParams.get("profile_scope");
      let sql = "SELECT * FROM cms_social_posts WHERE 1=1";
      const bindings = [];

      if (status) {
        sql += " AND status = ?";
        bindings.push(status);
      }
      if (category) {
        sql += " AND category = ?";
        bindings.push(category);
      }
      if (profileScope === "founder" || profileScope === "company") {
        sql += " AND (profile_scope = ? OR profile_scope = 'both')";
        bindings.push(profileScope);
      } else if (profileScope === "both") {
        sql += " AND profile_scope = 'both'";
      }
      sql += " ORDER BY COALESCE(scheduled_at, created_at) DESC LIMIT 100";

      const { results: posts = [] } = await env.DB.prepare(sql).bind(...bindings).all();
      const postIds = posts.map(p => p.id);
      let deliveriesByPost = {};

      if (postIds.length > 0) {
        const { results: allDelivs = [] } = await env.DB.prepare(
          "SELECT d.*, a.account_name, a.profile_type, a.brand_name FROM cms_social_deliveries d LEFT JOIN cms_social_accounts a ON a.id = d.account_id ORDER BY d.updated_at DESC"
        ).all();
        for (const d of allDelivs) {
          if (!deliveriesByPost[d.post_id]) deliveriesByPost[d.post_id] = [];
          deliveriesByPost[d.post_id].push(d);
        }
      }

      let cadenceSql = "SELECT SUM(category != 'pitch') AS value_posts, SUM(category = 'pitch') AS pitch_posts, SUM(status = 'scheduled') AS scheduled_count, SUM(status = 'published') AS published_count, SUM(status IN ('failed','partial_failed')) AS failed_count FROM cms_social_posts WHERE 1=1";
      const cadenceBindings = [];
      if (profileScope === "founder" || profileScope === "company") {
        cadenceSql += " AND (profile_scope = ? OR profile_scope = 'both')";
        cadenceBindings.push(profileScope);
      } else if (profileScope === "both") {
        cadenceSql += " AND profile_scope = 'both'";
      }
      const cadence = await env.DB.prepare(cadenceSql).bind(...cadenceBindings).first();

      return json({
        items: posts.map(p => ({
          ...p,
          profile_scope: p.profile_scope || "company",
          per_platform: JSON.parse(p.per_platform_json || "{}"),
          target_account_ids: JSON.parse(p.target_account_ids_json || "[]"),
          deliveries: deliveriesByPost[p.id] || []
        })),
        metrics: {
          value_posts: cadence?.value_posts || 0,
          pitch_posts: cadence?.pitch_posts || 0,
          scheduled: cadence?.scheduled_count || 0,
          published: cadence?.published_count || 0,
          failed: cadence?.failed_count || 0
        }
      });
    }

    if (request.method === "POST" && !id) {
      if (!hasCapability(member.role, "social.posts.write")) return json({ error: "Forbidden: social.posts.write permission required" }, 403);
      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const text = String(body.body || "").trim();
      if (!text) return json({ error: "Post body text is required" }, 400);

      const title = String(body.title || "").trim();
      const linkUrl = String(body.link_url || "").trim();
      const mediaUrl = String(body.media_url || "").trim();
      const mediaType = ["none", "image", "video"].includes(body.media_type) ? body.media_type : (mediaUrl ? "image" : "none");
      const ctaType = String(body.cta_type || "").trim();
      const category = ["value", "case_study", "behind_scenes", "announcement", "pitch", "blog_syndication"].includes(body.category)
        ? body.category
        : "value";
      const perPlatform = body.per_platform && typeof body.per_platform === "object" ? body.per_platform : {};
      const targetIds = Array.isArray(body.target_account_ids) ? body.target_account_ids.filter(Boolean) : [];
      const scheduledAt = normalizeUtcSchedule(body.scheduled_at);
      const requestedStatus = body.status === "scheduled" ? "scheduled" : "draft";

      if (requestedStatus === "scheduled" && !scheduledAt) {
        return json({ error: "Valid scheduled_at timestamp is required to schedule a post" }, 400);
      }
      if (requestedStatus === "scheduled" && targetIds.length === 0) {
        return json({ error: "Select at least one target social account before scheduling" }, 400);
      }

      const candidatePost = { title, body: text, link_url: linkUrl, media_url: mediaUrl, media_type: mediaType, per_platform: perPlatform };
      const targetCheck = await validatePostTargetsAndScope(env.DB, candidatePost, targetIds, body.profile_scope);
      if (targetCheck.error) return json({ error: targetCheck.error }, 400);
      const profileScope = targetCheck.profileScope;

      const postId = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO cms_social_posts (
          id, title, body, link_url, media_url, media_type, cta_type, category,
          profile_scope, per_platform_json, target_account_ids_json, status, scheduled_at, source_entry_id,
          created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      ).bind(
        postId, title, text, linkUrl, mediaUrl, mediaType, ctaType, category,
        profileScope, JSON.stringify(perPlatform), JSON.stringify(targetIds), requestedStatus, scheduledAt, body.source_entry_id || null,
        member.email, member.email
      ).run();

      await auditFn(env, member, "social.post.create", "social_post", postId, { status: requestedStatus, targets: targetIds.length, profile_scope: profileScope });
      return json({ id: postId, status: requestedStatus, scheduled_at: scheduledAt, profile_scope: profileScope }, 201);
    }

    if (request.method === "PATCH" && id && !action) {
      if (!hasCapability(member.role, "social.posts.write")) return json({ error: "Forbidden: social.posts.write permission required" }, 403);
      const current = await env.DB.prepare("SELECT * FROM cms_social_posts WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Post not found" }, 404);
      if (current.status === "publishing" || current.status === "published") {
        return json({ error: "Cannot edit a post that is publishing or already published" }, 409);
      }

      const parsed = await parseBody(request);
      if (parsed.error) return parsed.error;
      const body = parsed.data;

      const text = body.body !== undefined ? String(body.body).trim() : current.body;
      if (!text) return json({ error: "Post body text is required" }, 400);
      const title = body.title !== undefined ? String(body.title).trim() : current.title;
      const linkUrl = body.link_url !== undefined ? String(body.link_url).trim() : current.link_url;
      const mediaUrl = body.media_url !== undefined ? String(body.media_url).trim() : current.media_url;
      const mediaType = body.media_type !== undefined && ["none", "image", "video"].includes(body.media_type)
        ? body.media_type
        : current.media_type;
      const ctaType = body.cta_type !== undefined ? String(body.cta_type).trim() : current.cta_type;
      const category = body.category !== undefined ? String(body.category) : current.category;
      const perPlatform = body.per_platform !== undefined ? body.per_platform : JSON.parse(current.per_platform_json || "{}");
      const targetIds = body.target_account_ids !== undefined ? body.target_account_ids : JSON.parse(current.target_account_ids_json || "[]");
      const scheduledAt = body.scheduled_at !== undefined ? normalizeUtcSchedule(body.scheduled_at) : current.scheduled_at;
      const status = body.status !== undefined && ["draft", "scheduled", "cancelled"].includes(body.status) ? body.status : current.status;

      if (status === "scheduled" && (!scheduledAt || targetIds.length === 0)) {
        return json({ error: "Scheduled posts require scheduled_at and at least one target account" }, 400);
      }

      const candidatePost = { title, body: text, link_url: linkUrl, media_url: mediaUrl, media_type: mediaType, per_platform: perPlatform };
      const requestedScope = body.profile_scope !== undefined ? body.profile_scope : (body.target_account_ids !== undefined ? "auto" : current.profile_scope);
      const targetCheck = await validatePostTargetsAndScope(env.DB, candidatePost, targetIds, requestedScope);
      if (targetCheck.error) return json({ error: targetCheck.error }, 400);
      const profileScope = targetCheck.profileScope;

      await env.DB.prepare(
        `UPDATE cms_social_posts SET
          title = ?, body = ?, link_url = ?, media_url = ?, media_type = ?, cta_type = ?, category = ?,
          profile_scope = ?, per_platform_json = ?, target_account_ids_json = ?, status = ?, scheduled_at = ?, updated_by = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).bind(
        title, text, linkUrl, mediaUrl, mediaType, ctaType, category,
        profileScope, JSON.stringify(perPlatform), JSON.stringify(targetIds), status, scheduledAt, member.email, id
      ).run();

      await auditFn(env, member, "social.post.update", "social_post", id, { status, profile_scope: profileScope });
      return json({ id, status, scheduled_at: scheduledAt, profile_scope: profileScope });
    }

    if (request.method === "POST" && id && action === "publish-now") {
      if (!hasCapability(member.role, "social.posts.publish")) return json({ error: "Forbidden: social.posts.publish permission required" }, 403);
      const claim = await env.DB.prepare(
        "UPDATE cms_social_posts SET status = 'publishing', updated_by = ?, updated_at = datetime('now') WHERE id = ? AND status IN ('draft', 'scheduled', 'failed', 'partial_failed')"
      ).bind(member.email, id).run();
      if (!claim?.meta?.changes) {
        return json({ error: "Post not found or currently publishing/already published" }, 409);
      }
      const postRow = await env.DB.prepare("SELECT * FROM cms_social_posts WHERE id = ?").bind(id).first();
      const result = await dispatchSocialPost(env, postRow);
      await auditFn(env, member, "social.post.publish_now", "social_post", id, { status: result.status });
      return json(result);
    }

    if (request.method === "POST" && id && action === "retry") {
      if (!hasCapability(member.role, "social.posts.publish")) return json({ error: "Forbidden: social.posts.publish permission required" }, 403);
      const claim = await env.DB.prepare(
        "UPDATE cms_social_posts SET status = 'publishing', updated_by = ?, updated_at = datetime('now') WHERE id = ? AND status IN ('partial_failed', 'failed')"
      ).bind(member.email, id).run();
      if (!claim?.meta?.changes) {
        return json({ error: "Only failed or partial_failed posts can be retried" }, 409);
      }
      const postRow = await env.DB.prepare("SELECT * FROM cms_social_posts WHERE id = ?").bind(id).first();
      const result = await dispatchSocialPost(env, postRow, { retryOnlyFailed: true });
      await auditFn(env, member, "social.post.retry", "social_post", id, { status: result.status });
      return json(result);
    }

    if (request.method === "POST" && id && action === "cancel") {
      if (!hasCapability(member.role, "social.posts.write")) return json({ error: "Forbidden: social.posts.write permission required" }, 403);
      const res = await env.DB.prepare(
        "UPDATE cms_social_posts SET status = 'cancelled', updated_by = ?, updated_at = datetime('now') WHERE id = ? AND status IN ('draft', 'scheduled')"
      ).bind(member.email, id).run();
      if (!res?.meta?.changes) return json({ error: "Post cannot be cancelled in its current state" }, 409);
      await auditFn(env, member, "social.post.cancel", "social_post", id, {});
      return json({ id, status: "cancelled" });
    }

    if (request.method === "POST" && id && action === "reveal") {
      if (!hasCapability(member.role, "members.manage")) {
        return json({ error: "Forbidden: owner role required to reveal stored credentials" }, 403);
      }
      const current = await env.DB.prepare("SELECT id, platform, credentials_enc FROM cms_social_accounts WHERE id = ?").bind(id).first();
      if (!current) return json({ error: "Account not found" }, 404);
      const credentials = current.credentials_enc ? await decryptCredentials(env, current.credentials_enc) : {};
      await auditFn(env, member, "social.account.reveal", "social_account", id, { platform: current.platform });
      return json({ id: current.id, credentials });
    }

    if (request.method === "DELETE" && id) {
      if (!hasCapability(member.role, "social.posts.write")) return json({ error: "Forbidden: social.posts.write permission required" }, 403);
      const res = await env.DB.prepare("DELETE FROM cms_social_posts WHERE id = ?").bind(id).run();
      if (!res?.meta?.changes) return json({ error: "Post not found" }, 404);
      await auditFn(env, member, "social.post.delete", "social_post", id, {});
      return json({ id, deleted: true });
    }
  }

  return json({ error: "Social route not found" }, 404);
}

function renderOAuthPopupResult(success, message, adminOrigin) {
  const safeMsg = escapeHtml(message);
  const safeOrigin = escapeHtml(adminOrigin);
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Social Account Connection</title>
<style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f9fafb;color:#111827;margin:0}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:32px;max-width:420px;text-align:center}
h2{margin:0 0 8px;font-size:18px;color:${success ? "#15803d" : "#b91010"}}p{font-size:14px;color:#6b7280;margin:0 0 20px}
a{display:inline-block;padding:8px 16px;background:#d91414;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:13px}</style>
</head><body><div class="card">
<h2>${success ? "Account Connected" : "Connection Failed"}</h2>
<p>${safeMsg}</p>
<a href="${safeOrigin}">Return to CMS Admin</a>
</div>
<script>
try {
  if (window.opener) {
    window.opener.postMessage({ type: "trai_social_oauth", success: ${Boolean(success)}, message: ${JSON.stringify(message)} }, ${JSON.stringify(adminOrigin)});
    setTimeout(function(){ window.close(); }, 1200);
  }
} catch(e) {}
</script>
</body></html>`;
}
