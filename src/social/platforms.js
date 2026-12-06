/**
 * src/social/platforms.js
 *
 * Platform capability registry, OAuth2 helpers, validation, and publishing adapters
 * for all supported social and distribution channels.
 */

import { signHmacSha256Hex } from "./crypto.js";

export const PLATFORMS = {
  linkedin: {
    id: "linkedin",
    name: "LinkedIn",
    maxChars: 3000,
    supportsOAuth: true,
    requiresMedia: false,
    supportedMedia: ["none", "image"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://www.linkedin.com/oauth/v2/authorization",
    oauthTokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    oauthScopes: ["openid", "profile", "w_member_social", "w_organization_social"],
    credentialFields: [
      { key: "access_token", label: "Access Token", secret: true, required: true }
    ],
    configFields: [
      { key: "author_urn", label: "Author URN", placeholder: "urn:li:organization:123456 or urn:li:person:abc" }
    ],
    notes: "Supports Personal Profile (urn:li:person:...) or Company Page (urn:li:organization:...).",
    setupGuide: {
      difficulty: "OAuth 2.0 App (~5 min)",
      steps: [
        "First sign in at www.linkedin.com/login in this browser, THEN open My LinkedIn Apps (clicking Sign In inside developer.linkedin.com can hit a broken linkedin.com/developers/login 404 page).",
        "Click Create App, link your Trai Inc LinkedIn Company Page under App Info, and click Verify.",
        "Under the Products tab, request 'Share on LinkedIn' and 'Sign In with LinkedIn using OpenID Connect' (and Community Management API if posting to a Company Page).",
        "Under Auth -> OAuth 2.0 settings, add this exact Redirect URL: https://api.traiinc.com/api/admin/v1/social/oauth/callback",
        "Copy Client ID & Primary Client Secret into OAuth App here. Personal profile auto-sets urn:li:person:...; for Company Page, connect a second LinkedIn channel with Author URN = urn:li:organization:<PAGE_ID>."
      ],
      links: [
        { label: "1. Sign into LinkedIn First ↗", url: "https://www.linkedin.com/login" },
        { label: "2. Open My LinkedIn Apps ↗", url: "https://www.linkedin.com/developers/apps" },
        { label: "LinkedIn Posts API Docs ↗", url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api" }
      ]
    }
  },
  facebook: {
    id: "facebook",
    name: "Facebook Page",
    maxChars: 63206,
    supportsOAuth: true,
    requiresMedia: false,
    supportedMedia: ["none", "image", "video"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
    oauthTokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
    oauthScopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
    credentialFields: [
      { key: "access_token", label: "Page Access Token", secret: true, required: true }
    ],
    configFields: [
      { key: "page_id", label: "Facebook Page ID", placeholder: "123456789012345" }
    ],
    notes: "Publishes text, link previews, photos, and videos to your Facebook Page via Meta Graph API.",
    setupGuide: {
      difficulty: "OAuth 2.0 App (~10 min)",
      steps: [
        "Open Meta for Developers -> My Apps -> Create App (choose Business use case / Authenticate & manage Pages).",
        "Add the 'Facebook Login for Business' product and paste the Redirect URI: https://api.traiinc.com/api/admin/v1/social/oauth/callback into Valid OAuth Redirect URIs.",
        "Copy App ID (Client ID) and App Secret from App Settings -> Basic into OAuth App here.",
        "Click + Connect (Company Profile) -> Authorize with OAuth Popup -> grant Pages permissions. If you manage multiple Pages, paste your specific Facebook Page ID into Config."
      ],
      links: [
        { label: "Meta App Dashboard ↗", url: "https://developers.facebook.com/apps/" },
        { label: "Meta Graph API Explorer (Quick Token) ↗", url: "https://developers.facebook.com/tools/explorer/" },
        { label: "Pages Publishing Docs ↗", url: "https://developers.facebook.com/docs/pages-api/posts" }
      ]
    }
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    maxChars: 2200,
    supportsOAuth: true,
    requiresMedia: true,
    supportedMedia: ["image", "video"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
    oauthTokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
    oauthScopes: ["instagram_basic", "instagram_content_publish", "pages_show_list", "pages_read_engagement"],
    credentialFields: [
      { key: "access_token", label: "Meta Graph Access Token", secret: true, required: true }
    ],
    configFields: [
      { key: "ig_user_id", label: "Instagram Business Account ID", placeholder: "17841400000000000" }
    ],
    notes: "Instagram API requires an image or video URL (text-only posts are rejected by Meta).",
    setupGuide: {
      difficulty: "OAuth 2.0 App (~10 min)",
      steps: [
        "Switch your Instagram account(s) to a Business or Creator account and link it to your Facebook Page (Instagram Settings -> Account Type / Linked Accounts).",
        "Use the same Meta App ID & Secret from Facebook (configure under OAuth App for Instagram with Redirect URI: https://api.traiinc.com/api/admin/v1/social/oauth/callback).",
        "Enable Instagram Graph API / instagram_content_publish permissions in your Meta App.",
        "Click + Connect (choose Personal Profile for personal Creator IG or Company Profile for brand IG) -> Authorize with OAuth Popup."
      ],
      links: [
        { label: "Meta App Dashboard ↗", url: "https://developers.facebook.com/apps/" },
        { label: "IG Content Publishing Docs ↗", url: "https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/content-publishing" },
        { label: "Graph API Explorer ↗", url: "https://developers.facebook.com/tools/explorer/" }
      ]
    }
  },
  threads: {
    id: "threads",
    name: "Threads",
    maxChars: 500,
    supportsOAuth: true,
    requiresMedia: false,
    supportedMedia: ["none", "image", "video"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://threads.net/oauth/authorize",
    oauthTokenUrl: "https://graph.threads.net/oauth/access_token",
    oauthScopes: ["threads_basic", "threads_content_publish"],
    credentialFields: [
      { key: "access_token", label: "Threads Access Token", secret: true, required: true }
    ],
    configFields: [
      { key: "threads_user_id", label: "Threads User ID", placeholder: "1234567890" }
    ],
    notes: "Publishes text, image, and video posts up to 500 characters via Meta Threads API.",
    setupGuide: {
      difficulty: "OAuth 2.0 App (~10 min)",
      steps: [
        "In Meta App Dashboard, create/open your app and add the 'Access the Threads API' use case.",
        "Go to Use Cases -> Access the Threads API -> Settings, and add Redirect Callback URL: https://api.traiinc.com/api/admin/v1/social/oauth/callback",
        "Note: Threads uses the Threads App ID & Threads App Secret shown inside the Threads API Settings tab (different from the main Facebook App Secret!).",
        "Save those in OAuth App, then click Authorize with OAuth Popup. The scheduler automatically exchanges for a 60-day long-lived token."
      ],
      links: [
        { label: "Meta App Dashboard ↗", url: "https://developers.facebook.com/apps/" },
        { label: "Threads API Overview ↗", url: "https://developers.facebook.com/docs/threads" }
      ]
    }
  },
  x: {
    id: "x",
    name: "X (Twitter)",
    maxChars: 280,
    supportsOAuth: true,
    requiresMedia: false,
    supportedMedia: ["none"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://twitter.com/i/oauth2/authorize",
    oauthTokenUrl: "https://api.twitter.com/2/oauth2/token",
    oauthScopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    usePkce: true,
    credentialFields: [
      { key: "access_token", label: "OAuth 2.0 User Access Token", secret: true, required: true },
      { key: "refresh_token", label: "Refresh Token (optional)", secret: true, required: false }
    ],
    configFields: [
      { key: "username", label: "X Handle", placeholder: "@inctrai" }
    ],
    notes: "Enforces 280-character limit on standard posts via X API v2.",
    setupGuide: {
      difficulty: "OAuth 2.0 PKCE (~5 min)",
      steps: [
        "Open X Developer Portal -> Projects & Apps -> Select/create your App.",
        "Open User Authentication Settings -> Set Up: set App permissions to 'Read and write' and Type of App to 'Web App' (OAuth 2.0 with PKCE).",
        "Set Callback URI to: https://api.traiinc.com/api/admin/v1/social/oauth/callback and Website URL to https://traiinc.com",
        "Copy the OAuth 2.0 Client ID and Client Secret into OAuth App here, then authorize once for your Personal X account and once for your Company X account."
      ],
      links: [
        { label: "X Developer Portal ↗", url: "https://developer.x.com/" },
        { label: "X API Console ↗", url: "https://console.x.com/" },
        { label: "X OAuth 2.0 PKCE Guide ↗", url: "https://developer.x.com/en/docs/authentication/oauth-2-0/authorization-code" }
      ]
    }
  },
  youtube: {
    id: "youtube",
    name: "YouTube",
    maxChars: 5000,
    supportsOAuth: true,
    requiresMedia: true,
    supportedMedia: ["video"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    oauthTokenUrl: "https://oauth2.googleapis.com/token",
    oauthScopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly"
    ],
    credentialFields: [
      { key: "access_token", label: "OAuth Access Token", secret: true, required: true },
      { key: "refresh_token", label: "OAuth Refresh Token", secret: true, required: false }
    ],
    configFields: [
      { key: "channel_id", label: "Channel ID", placeholder: "UC..." },
      { key: "default_privacy", label: "Default Privacy (public|unlisted|private)", placeholder: "public" }
    ],
    notes: "Uploads Shorts and Videos via YouTube Data API v3. Requires a direct video URL (<=20MB in Worker).",
    setupGuide: {
      difficulty: "OAuth 2.0 App (~5 min)",
      steps: [
        "Open Google Cloud Console -> Select or create a project -> Enable 'YouTube Data API v3'.",
        "Configure OAuth Consent Screen (add your Personal & Company Google emails as Test Users while in Testing, or publish the app for your org).",
        "Under APIs & Services -> Credentials -> Create Credentials -> OAuth client ID (Web application), add Redirect URI: https://api.traiinc.com/api/admin/v1/social/oauth/callback",
        "Paste Client ID & Client Secret in OAuth App, then authorize each YouTube channel (Founder & Company) via OAuth Popup."
      ],
      links: [
        { label: "Enable YouTube API v3 ↗", url: "https://console.cloud.google.com/apis/library/youtube.googleapis.com" },
        { label: "Google Cloud Credentials ↗", url: "https://console.cloud.google.com/apis/credentials" },
        { label: "OAuth Consent Screen ↗", url: "https://console.cloud.google.com/apis/consent" }
      ]
    }
  },
  gbp: {
    id: "gbp",
    name: "Google Business Profile",
    maxChars: 1500,
    supportsOAuth: true,
    requiresMedia: false,
    supportedMedia: ["none", "image"],
    authModes: ["oauth2", "token"],
    oauthAuthorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    oauthTokenUrl: "https://oauth2.googleapis.com/token",
    oauthScopes: ["https://www.googleapis.com/auth/business.manage"],
    credentialFields: [
      { key: "access_token", label: "OAuth Access Token", secret: true, required: true },
      { key: "refresh_token", label: "OAuth Refresh Token", secret: true, required: false }
    ],
    configFields: [
      { key: "account_id", label: "GBP Account ID", placeholder: "123456789012345678901" },
      { key: "location_id", label: "GBP Location ID", placeholder: "9876543210987654321" }
    ],
    notes: "Publishes Google Business Profile Updates & CTAs for your Lucknow/Bengaluru/global locations.",
    setupGuide: {
      difficulty: "OAuth + Google Review",
      steps: [
        "Submit Google's Business Profile API Access Request Form for your Google Cloud Project (Google requires approval before enabling GBP APIs).",
        "Once approved, enable 'My Business Account Management API' and 'Google My Business API' in Google Cloud Console.",
        "Use your Google Cloud OAuth 2.0 Web Client with Redirect URI: https://api.traiinc.com/api/admin/v1/social/oauth/callback",
        "Authorize via OAuth Popup (auto-populates GBP Account ID), then click Edit on the connected channel to add your specific GBP Location ID."
      ],
      links: [
        { label: "Request GBP API Access Form ↗", url: "https://support.google.com/business/contact/api_default" },
        { label: "GBP API Prerequisites Docs ↗", url: "https://developers.google.com/my-business/content/prereqs" },
        { label: "Google Cloud Credentials ↗", url: "https://console.cloud.google.com/apis/credentials" }
      ]
    }
  },
  bluesky: {
    id: "bluesky",
    name: "Bluesky",
    maxChars: 300,
    supportsOAuth: false,
    requiresMedia: false,
    supportedMedia: ["none"],
    authModes: ["app_password"],
    credentialFields: [
      { key: "app_password", label: "Bluesky App Password", secret: true, required: true }
    ],
    configFields: [
      { key: "handle", label: "Bluesky Handle", placeholder: "traiinc.bsky.social" },
      { key: "pds_url", label: "PDS URL (optional)", placeholder: "https://bsky.social" }
    ],
    notes: "Instant setup using a Bluesky App Password (no app review required).",
    setupGuide: {
      difficulty: "Instant (~1 min)",
      steps: [
        "Open Bluesky App Passwords settings using the direct link below (sign in to your Personal or Company Bluesky account).",
        "Click '+ Add App Password', name it 'Trai CMS Scheduler', and copy the 19-character token (xxxx-xxxx-xxxx-xxxx).",
        "Enter your Bluesky Handle (e.g. tusharrai.bsky.social or traiinc.bsky.social) and paste the App Password here."
      ],
      links: [
        { label: "Open Bluesky App Passwords ↗", url: "https://bsky.app/settings/app-passwords" }
      ]
    }
  },
  mastodon: {
    id: "mastodon",
    name: "Mastodon",
    maxChars: 500,
    supportsOAuth: false,
    requiresMedia: false,
    supportedMedia: ["none"],
    authModes: ["token"],
    credentialFields: [
      { key: "access_token", label: "Access Token", secret: true, required: true }
    ],
    configFields: [
      { key: "instance_url", label: "Instance URL", placeholder: "https://mastodon.social" }
    ],
    notes: "Instant setup using a personal access token from your Mastodon instance.",
    setupGuide: {
      difficulty: "Instant (~2 min)",
      steps: [
        "Open your Mastodon server -> Preferences -> Development -> Click 'New application'.",
        "Name it 'Trai CMS Scheduler', ensure 'write:statuses' scope is checked, and click Submit.",
        "Open the created application and copy 'Your access token'.",
        "Enter your Instance URL (e.g. https://mastodon.social) and paste the Access Token."
      ],
      links: [
        { label: "Mastodon Apps Settings (mastodon.social) ↗", url: "https://mastodon.social/settings/applications" },
        { label: "Mastodon Statuses API Docs ↗", url: "https://docs.joinmastodon.org/methods/statuses/" }
      ]
    }
  },
  telegram: {
    id: "telegram",
    name: "Telegram Channel",
    maxChars: 4096,
    supportsOAuth: false,
    requiresMedia: false,
    supportedMedia: ["none", "image", "video"],
    authModes: ["token"],
    credentialFields: [
      { key: "bot_token", label: "Bot Token", secret: true, required: true }
    ],
    configFields: [
      { key: "chat_id", label: "Channel Username or Chat ID", placeholder: "@traiinc_official" }
    ],
    notes: "Add your Telegram Bot as an admin in your channel and enter @channel_handle.",
    setupGuide: {
      difficulty: "Instant (~2 min)",
      steps: [
        "Open @BotFather in Telegram (link below), send /newbot, and copy the HTTP API Bot Token it gives you.",
        "Open your Telegram Channel -> Administrators -> Add Admin -> search your bot's username and grant 'Post Messages' permission.",
        "Enter your Channel Handle (e.g. @traiinc_official for public channels, or -100... chat_id for private channels) and paste the Bot Token."
      ],
      links: [
        { label: "Open @BotFather in Telegram ↗", url: "https://t.me/BotFather" },
        { label: "Telegram Bot API Docs ↗", url: "https://core.telegram.org/bots/api#sendmessage" }
      ]
    }
  },
  devto: {
    id: "devto",
    name: "Dev.to (Blog Syndication)",
    maxChars: 50000,
    supportsOAuth: false,
    requiresMedia: false,
    supportedMedia: ["none", "image"],
    authModes: ["token"],
    credentialFields: [
      { key: "api_key", label: "Dev.to API Key", secret: true, required: true }
    ],
    configFields: [
      { key: "default_tags", label: "Default Tags (comma-separated, max 4)", placeholder: "ai,software,startup,cloud" }
    ],
    notes: "Syndicates full engineering articles with canonical_url pointing back to traiinc.com.",
    setupGuide: {
      difficulty: "Instant (~1 min)",
      steps: [
        "Open your Dev.to Extensions Settings page (direct link below) and scroll to 'DEV Community API Keys'.",
        "Enter description 'Trai CMS Scheduler' and click 'Generate API Key'.",
        "Copy the API Key and enter up to 4 comma-separated default tags (e.g. ai,software,startup,cloud)."
      ],
      links: [
        { label: "Open Dev.to API Keys Settings ↗", url: "https://dev.to/settings/extensions" },
        { label: "DEV API Articles Docs ↗", url: "https://developers.forem.com/api/v1#tag/articles/operation/createArticle" }
      ]
    }
  },
  webhook: {
    id: "webhook",
    name: "Custom Webhook (Slack / Discord / n8n / Make)",
    maxChars: 20000,
    supportsOAuth: false,
    requiresMedia: false,
    supportedMedia: ["none", "image", "video"],
    authModes: ["webhook"],
    credentialFields: [
      { key: "webhook_url", label: "Webhook Destination URL", secret: true, required: true },
      { key: "signing_secret", label: "HMAC Signing Secret (optional)", secret: true, required: false }
    ],
    configFields: [],
    notes: "Delivers structured signed JSON payloads to Slack, Discord, Zapier, Make, or n8n workflows.",
    setupGuide: {
      difficulty: "Instant (~2 min)",
      steps: [
        "In Slack (Incoming Webhooks), Discord (Channel -> Integrations -> Webhooks), n8n (Webhook Trigger node), or Make, create a Webhook URL.",
        "Copy the HTTPS Webhook URL and paste it here (optional: enter an HMAC-SHA256 Signing Secret verified via X-Trai-Signature header).",
        "Each scheduled post delivers title, body, link_url, media_url, brand_name, and profile_type as JSON."
      ],
      links: [
        { label: "Slack Incoming Webhooks ↗", url: "https://api.slack.com/messaging/webhooks" },
        { label: "Discord Webhooks Guide ↗", url: "https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks" },
        { label: "n8n Webhook Docs ↗", url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/" }
      ]
    }
  }
};

export function getPlatformSpec(platformId) {
  return PLATFORMS[String(platformId || "").toLowerCase().trim()] || null;
}

export function getPublicPlatformsList() {
  return Object.values(PLATFORMS).map(p => ({
    id: p.id,
    name: p.name,
    maxChars: p.maxChars,
    supportsOAuth: p.supportsOAuth,
    requiresMedia: p.requiresMedia,
    supportedMedia: p.supportedMedia,
    authModes: p.authModes,
    oauthScopes: p.oauthScopes || [],
    credentialFields: p.credentialFields,
    configFields: p.configFields,
    notes: p.notes,
    setupGuide: p.setupGuide || null
  }));
}

export function composePlatformText(post, platformId, profileType = "company") {
  const overrides = post.per_platform || {};
  const profileOverride = profileType === "founder"
    ? (overrides.__founder || {})
    : (profileType === "company" ? (overrides.__company || {}) : {});
  const platformOverride = overrides[platformId] || {};
  const scopedPlatformOverride = overrides[`${platformId}:${profileType}`] || {};

  let baseText = String(post.body || "").trim();
  if (typeof scopedPlatformOverride.body === "string" && scopedPlatformOverride.body.trim()) {
    baseText = scopedPlatformOverride.body.trim();
  } else if (typeof platformOverride.body === "string" && platformOverride.body.trim()) {
    baseText = platformOverride.body.trim();
  } else if (typeof profileOverride.body === "string" && profileOverride.body.trim()) {
    baseText = profileOverride.body.trim();
  }

  const link = String(post.link_url || "").trim();
  if (!link || baseText.includes(link)) {
    return baseText;
  }
  // GBP passes link via callToAction, Dev.to uses canonical_url, YouTube uses description
  if (platformId === "gbp" || platformId === "devto") {
    return baseText;
  }
  return `${baseText}\n\n${link}`;
}

export function validatePostForAccount(post, account) {
  const spec = getPlatformSpec(account.platform);
  if (!spec) return `Unsupported platform '${account.platform}'`;

  const composed = composePlatformText(post, account.platform, account.profile_type || "company");
  if (!composed) {
    return `${spec.name}: post text cannot be empty`;
  }
  if (composed.length > spec.maxChars) {
    return `${spec.name}: text is ${composed.length} chars (max ${spec.maxChars})`;
  }
  if (spec.requiresMedia) {
    const mediaType = post.media_type || "none";
    if (!post.media_url || !spec.supportedMedia.includes(mediaType)) {
      return `${spec.name}: requires ${spec.supportedMedia.join(" or ")} media URL`;
    }
  }
  return null;
}

async function fetchWithTimeout(fetchImpl, url, options = {}, timeoutMs = 15000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, {
      ...options,
      signal: controller ? controller.signal : undefined
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    return { ok: res.ok, status: res.status, data: json, rawText: text };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function buildOAuthAuthorizeUrl({ platformId, clientId, redirectUri, state, codeChallenge, profileType = "company" }) {
  const spec = getPlatformSpec(platformId);
  if (!spec || !spec.supportsOAuth) {
    throw new Error(`Platform '${platformId}' does not use OAuth2`);
  }

  let scopes = spec.oauthScopes;
  if (platformId === "linkedin" && profileType !== "company") {
    scopes = scopes.filter(s => s !== "w_organization_social");
  }

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: scopes.join(platformId === "facebook" || platformId === "instagram" || platformId === "threads" ? "," : " ")
  });

  if (platformId === "x" && codeChallenge) {
    params.set("code_challenge", codeChallenge);
    params.set("code_challenge_method", "S256");
  }
  if (platformId === "youtube" || platformId === "gbp") {
    params.set("access_type", "offline");
    params.set("prompt", "consent");
    params.set("include_granted_scopes", "true");
  }

  return `${spec.oauthAuthorizeUrl}?${params.toString()}`;
}

export async function exchangeOAuthCode({
  platformId, code, redirectUri, clientId, clientSecret, codeVerifier, fetchImpl = fetch
}) {
  const spec = getPlatformSpec(platformId);
  if (!spec || !spec.supportsOAuth) {
    throw new Error(`Platform '${platformId}' does not support OAuth2`);
  }

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId
  });
  const headers = { "content-type": "application/x-www-form-urlencoded", "accept": "application/json" };

  if (platformId === "x") {
    form.set("code_verifier", codeVerifier || "");
    headers["authorization"] = `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
  } else {
    form.set("client_secret", clientSecret);
  }

  const res = await fetchWithTimeout(fetchImpl, spec.oauthTokenUrl, {
    method: "POST",
    headers,
    body: form.toString()
  });

  if (!res.ok || !res.data?.access_token) {
    const errMsg = res.data?.error_description || res.data?.error?.message || res.data?.error || `HTTP ${res.status}`;
    throw new Error(`OAuth token exchange failed for ${spec.name}: ${errMsg}`);
  }

  let accessToken = res.data.access_token;
  let refreshToken = res.data.refresh_token || "";
  let expiresIn = res.data.expires_in ? Number(res.data.expires_in) : null;
  let discovered = { externalAccountId: "", accountName: "", config: {} };

  if (platformId === "threads") {
    // Exchange short-lived Threads token for long-lived 60-day token when possible
    const llParams = new URLSearchParams({
      grant_type: "th_exchange_token",
      client_secret: clientSecret,
      access_token: accessToken
    });
    const llRes = await fetchWithTimeout(fetchImpl, `https://graph.threads.net/access_token?${llParams.toString()}`);
    if (llRes.ok && llRes.data?.access_token) {
      accessToken = llRes.data.access_token;
      expiresIn = llRes.data.expires_in ? Number(llRes.data.expires_in) : expiresIn;
    }
    const meRes = await fetchWithTimeout(fetchImpl, `https://graph.threads.net/v1.0/me?fields=id,username&access_token=${encodeURIComponent(accessToken)}`);
    if (meRes.ok && meRes.data?.id) {
      discovered.externalAccountId = String(meRes.data.id);
      discovered.accountName = meRes.data.username ? `@${meRes.data.username}` : `Threads ${meRes.data.id}`;
      discovered.config = { threads_user_id: String(meRes.data.id) };
    }
  } else if (platformId === "linkedin") {
    const meRes = await fetchWithTimeout(fetchImpl, "https://api.linkedin.com/v2/userinfo", {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (meRes.ok && meRes.data?.sub) {
      discovered.externalAccountId = `urn:li:person:${meRes.data.sub}`;
      discovered.accountName = meRes.data.name || meRes.data.email || "LinkedIn Profile";
      discovered.config = { author_urn: discovered.externalAccountId };
    }
  } else if (platformId === "facebook" || platformId === "instagram") {
    const pagesRes = await fetchWithTimeout(
      fetchImpl,
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${encodeURIComponent(accessToken)}`
    );
    const pages = pagesRes.data?.data || [];
    if (platformId === "facebook" && pages.length > 0) {
      const page = pages[0];
      accessToken = page.access_token || accessToken;
      discovered.externalAccountId = String(page.id);
      discovered.accountName = page.name || `Facebook Page ${page.id}`;
      discovered.config = { page_id: String(page.id) };
    } else if (platformId === "instagram") {
      const withIg = pages.find(p => p.instagram_business_account?.id);
      if (withIg) {
        const ig = withIg.instagram_business_account;
        accessToken = withIg.access_token || accessToken;
        discovered.externalAccountId = String(ig.id);
        discovered.accountName = ig.username ? `@${ig.username}` : `IG ${ig.id}`;
        discovered.config = { ig_user_id: String(ig.id) };
      }
    }
  } else if (platformId === "x") {
    const meRes = await fetchWithTimeout(fetchImpl, "https://api.twitter.com/2/users/me", {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (meRes.ok && meRes.data?.data?.id) {
      discovered.externalAccountId = String(meRes.data.data.id);
      discovered.accountName = meRes.data.data.username ? `@${meRes.data.data.username}` : "X Account";
      discovered.config = { username: meRes.data.data.username ? `@${meRes.data.data.username}` : "" };
    }
  } else if (platformId === "youtube") {
    const chRes = await fetchWithTimeout(fetchImpl, "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    const ch = chRes.data?.items?.[0];
    if (ch) {
      discovered.externalAccountId = String(ch.id);
      discovered.accountName = ch.snippet?.title || "YouTube Channel";
      discovered.config = { channel_id: String(ch.id), default_privacy: "public" };
    }
  } else if (platformId === "gbp") {
    const accRes = await fetchWithTimeout(fetchImpl, "https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    const acc = accRes.data?.accounts?.[0];
    if (acc?.name) {
      const accountId = String(acc.name).replace(/^accounts\//, "");
      discovered.externalAccountId = accountId;
      discovered.accountName = acc.accountName || `GBP ${accountId}`;
      discovered.config = { account_id: accountId };
    }
  }

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString().slice(0, 19).replace("T", " ") : null,
    discovered
  };
}

export async function refreshOAuthTokenIfNeeded({
  account, credentials, oauthAppCredentials, fetchImpl = fetch
}) {
  if (!credentials.refresh_token || !account.token_expires_at) {
    return null;
  }
  const expiresMs = new Date(account.token_expires_at.replace(" ", "T") + "Z").getTime();
  // Refresh if expired or within 5 minutes of expiry
  if (!Number.isFinite(expiresMs) || expiresMs > Date.now() + 5 * 60 * 1000) {
    return null;
  }
  const spec = getPlatformSpec(account.platform);
  if (!spec || !spec.oauthTokenUrl || !oauthAppCredentials?.client_id) {
    return null;
  }

  const form = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: credentials.refresh_token,
    client_id: oauthAppCredentials.client_id
  });
  const headers = { "content-type": "application/x-www-form-urlencoded", "accept": "application/json" };

  if (account.platform === "x" && oauthAppCredentials.client_secret) {
    headers["authorization"] = `Basic ${btoa(`${oauthAppCredentials.client_id}:${oauthAppCredentials.client_secret}`)}`;
  } else if (oauthAppCredentials.client_secret) {
    form.set("client_secret", oauthAppCredentials.client_secret);
  }

  const res = await fetchWithTimeout(fetchImpl, spec.oauthTokenUrl, {
    method: "POST",
    headers,
    body: form.toString()
  });

  if (!res.ok || !res.data?.access_token) {
    return null;
  }

  const expiresIn = res.data.expires_in ? Number(res.data.expires_in) : 3600;
  return {
    ...credentials,
    access_token: res.data.access_token,
    refresh_token: res.data.refresh_token || credentials.refresh_token,
    expires_at: new Date(Date.now() + expiresIn * 1000).toISOString().slice(0, 19).replace("T", " ")
  };
}

export async function publishToPlatform({ account, credentials, config, post, fetchImpl = fetch }) {
  const platform = account.platform;
  const text = composePlatformText(post, platform, account.profile_type || "company");
  const overrides = post.per_platform?.[platform] || {};

  if (platform === "linkedin") {
    const author = config.author_urn || account.external_account_id;
    if (!author) throw new Error("LinkedIn author_urn is not configured");
    if (!credentials.access_token) throw new Error("LinkedIn access_token is missing");

    const payload = {
      author,
      commentary: text,
      visibility: "PUBLIC",
      distribution: {
        feedDistribution: "MAIN_FEED",
        targetEntities: [],
        thirdPartyDistributionChannels: []
      },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false
    };
    if (post.link_url) {
      payload.content = {
        article: {
          source: post.link_url,
          title: post.title || "Trai Inc",
          description: text.slice(0, 200)
        }
      };
    }

    const res = await fetchWithTimeout(fetchImpl, "https://api.linkedin.com/rest/posts", {
      method: "POST",
      headers: {
        authorization: `Bearer ${credentials.access_token}`,
        "content-type": "application/json",
        "x-restli-protocol-version": "2.0.0",
        "linkedin-version": "202509"
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`LinkedIn API error (${res.status}): ${res.data?.message || res.rawText}`);
    }
    const postId = res.data?.id || "";
    return {
      externalPostId: postId,
      externalPostUrl: postId ? `https://www.linkedin.com/feed/update/${postId}` : ""
    };
  }

  if (platform === "facebook") {
    const pageId = config.page_id || account.external_account_id;
    if (!pageId) throw new Error("Facebook page_id is not configured");
    if (!credentials.access_token) throw new Error("Facebook access_token is missing");

    let endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`;
    const body = { access_token: credentials.access_token };

    if (post.media_url && post.media_type === "image") {
      endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/photos`;
      body.url = post.media_url;
      body.caption = text;
    } else if (post.media_url && post.media_type === "video") {
      endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/videos`;
      body.file_url = post.media_url;
      body.description = text;
    } else {
      body.message = text;
      if (post.link_url) body.link = post.link_url;
    }

    const res = await fetchWithTimeout(fetchImpl, endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok || !res.data?.id) {
      throw new Error(`Facebook API error (${res.status}): ${res.data?.error?.message || res.rawText}`);
    }
    return {
      externalPostId: String(res.data.id),
      externalPostUrl: `https://www.facebook.com/${res.data.id}`
    };
  }

  if (platform === "instagram") {
    const igUserId = config.ig_user_id || account.external_account_id;
    if (!igUserId) throw new Error("Instagram ig_user_id is not configured");
    if (!credentials.access_token) throw new Error("Instagram access_token is missing");
    if (!post.media_url) throw new Error("Instagram requires a public image or video URL");

    const createBody = {
      caption: text,
      access_token: credentials.access_token
    };
    if (post.media_type === "video") {
      createBody.media_type = "REELS";
      createBody.video_url = post.media_url;
    } else {
      createBody.image_url = post.media_url;
    }

    const containerRes = await fetchWithTimeout(
      fetchImpl,
      `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(createBody)
      }
    );
    if (!containerRes.ok || !containerRes.data?.id) {
      throw new Error(`Instagram container error (${containerRes.status}): ${containerRes.data?.error?.message || containerRes.rawText}`);
    }

    const publishRes = await fetchWithTimeout(
      fetchImpl,
      `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media_publish`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          creation_id: containerRes.data.id,
          access_token: credentials.access_token
        })
      }
    );
    if (!publishRes.ok || !publishRes.data?.id) {
      throw new Error(`Instagram publish error (${publishRes.status}): ${publishRes.data?.error?.message || publishRes.rawText}`);
    }
    return {
      externalPostId: String(publishRes.data.id),
      externalPostUrl: ""
    };
  }

  if (platform === "threads") {
    const threadsUserId = config.threads_user_id || account.external_account_id;
    if (!threadsUserId) throw new Error("Threads threads_user_id is not configured");
    if (!credentials.access_token) throw new Error("Threads access_token is missing");

    const createBody = {
      text,
      access_token: credentials.access_token,
      media_type: post.media_url && post.media_type === "image"
        ? "IMAGE"
        : (post.media_url && post.media_type === "video" ? "VIDEO" : "TEXT")
    };
    if (createBody.media_type === "IMAGE") createBody.image_url = post.media_url;
    if (createBody.media_type === "VIDEO") createBody.video_url = post.media_url;

    const containerRes = await fetchWithTimeout(
      fetchImpl,
      `https://graph.threads.net/v1.0/${encodeURIComponent(threadsUserId)}/threads`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(createBody)
      }
    );
    if (!containerRes.ok || !containerRes.data?.id) {
      throw new Error(`Threads container error (${containerRes.status}): ${containerRes.data?.error?.message || containerRes.rawText}`);
    }

    const publishRes = await fetchWithTimeout(
      fetchImpl,
      `https://graph.threads.net/v1.0/${encodeURIComponent(threadsUserId)}/threads_publish`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          creation_id: containerRes.data.id,
          access_token: credentials.access_token
        })
      }
    );
    if (!publishRes.ok || !publishRes.data?.id) {
      throw new Error(`Threads publish error (${publishRes.status}): ${publishRes.data?.error?.message || publishRes.rawText}`);
    }
    return {
      externalPostId: String(publishRes.data.id),
      externalPostUrl: ""
    };
  }

  if (platform === "x") {
    if (!credentials.access_token) throw new Error("X access_token is missing");
    const res = await fetchWithTimeout(fetchImpl, "https://api.twitter.com/2/tweets", {
      method: "POST",
      headers: {
        authorization: `Bearer ${credentials.access_token}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ text })
    });
    if (!res.ok || !res.data?.data?.id) {
      throw new Error(`X API error (${res.status}): ${res.data?.detail || res.data?.title || res.rawText}`);
    }
    const id = String(res.data.data.id);
    const handle = String(config.username || "").replace(/^@/, "");
    return {
      externalPostId: id,
      externalPostUrl: handle ? `https://x.com/${handle}/status/${id}` : `https://x.com/i/web/status/${id}`
    };
  }

  if (platform === "youtube") {
    if (!credentials.access_token) throw new Error("YouTube access_token is missing");
    if (!post.media_url || post.media_type !== "video") {
      throw new Error("YouTube upload requires a video media URL");
    }
    const mediaFetch = await fetchImpl(post.media_url);
    if (!mediaFetch.ok) {
      throw new Error(`Failed to fetch YouTube video from media_url (${mediaFetch.status})`);
    }
    const videoBuf = await mediaFetch.arrayBuffer();
    if (videoBuf.byteLength > 20 * 1024 * 1024) {
      throw new Error("Video exceeds 20MB Worker upload limit");
    }
    const mimeType = mediaFetch.headers.get("content-type") || "video/mp4";
    const metadata = {
      snippet: {
        title: (overrides.title || post.title || text.split("\n")[0] || "Trai Inc Update").slice(0, 100),
        description: text,
        tags: Array.isArray(overrides.tags) ? overrides.tags : ["TraiInc", "SoftwareEngineering", "AI"]
      },
      status: {
        privacyStatus: ["public", "unlisted", "private"].includes(config.default_privacy)
          ? config.default_privacy
          : "public"
      }
    };

    const boundary = `traiinc_${crypto.randomUUID().replace(/-/g, "")}`;
    const metaPart = new TextEncoder().encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
    );
    const endPart = new TextEncoder().encode(`\r\n--${boundary}--`);
    const bodyBytes = new Uint8Array(metaPart.byteLength + videoBuf.byteLength + endPart.byteLength);
    bodyBytes.set(metaPart, 0);
    bodyBytes.set(new Uint8Array(videoBuf), metaPart.byteLength);
    bodyBytes.set(endPart, metaPart.byteLength + videoBuf.byteLength);

    const res = await fetchWithTimeout(
      fetchImpl,
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status",
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${credentials.access_token}`,
          "content-type": `multipart/related; boundary=${boundary}`
        },
        body: bodyBytes
      },
      30000
    );
    if (!res.ok || !res.data?.id) {
      throw new Error(`YouTube API error (${res.status}): ${res.data?.error?.message || res.rawText}`);
    }
    return {
      externalPostId: String(res.data.id),
      externalPostUrl: `https://www.youtube.com/watch?v=${res.data.id}`
    };
  }

  if (platform === "gbp") {
    const accountId = config.account_id || account.external_account_id;
    const locationId = config.location_id;
    if (!accountId || !locationId) throw new Error("GBP account_id and location_id are required");
    if (!credentials.access_token) throw new Error("GBP access_token is missing");

    const gbpPayload = {
      languageCode: "en",
      summary: text,
      topicType: "STANDARD"
    };
    if (post.link_url) {
      gbpPayload.callToAction = {
        actionType: post.cta_type || "LEARN_MORE",
        url: post.link_url
      };
    }
    if (post.media_url && post.media_type === "image") {
      gbpPayload.media = [{ mediaFormat: "PHOTO", sourceUrl: post.media_url }];
    }

    const res = await fetchWithTimeout(
      fetchImpl,
      `https://mybusiness.googleapis.com/v4/accounts/${encodeURIComponent(accountId)}/locations/${encodeURIComponent(locationId)}/localPosts`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${credentials.access_token}`,
          "content-type": "application/json"
        },
        body: JSON.stringify(gbpPayload)
      }
    );
    if (!res.ok) {
      throw new Error(`Google Business Profile API error (${res.status}): ${res.data?.error?.message || res.rawText}`);
    }
    return {
      externalPostId: String(res.data?.name || ""),
      externalPostUrl: String(res.data?.searchUrl || "")
    };
  }

  if (platform === "bluesky") {
    const handle = config.handle || account.external_account_id;
    const pds = String(config.pds_url || "https://bsky.social").replace(/\/+$/, "");
    if (!handle || !credentials.app_password) throw new Error("Bluesky handle and app_password are required");

    const sessRes = await fetchWithTimeout(fetchImpl, `${pds}/xrpc/com.atproto.server.createSession`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: handle, password: credentials.app_password })
    });
    if (!sessRes.ok || !sessRes.data?.accessJwt || !sessRes.data?.did) {
      throw new Error(`Bluesky auth error (${sessRes.status}): ${sessRes.data?.message || sessRes.rawText}`);
    }

    const record = {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString()
    };
    const facets = buildBlueskyLinkFacets(text);
    if (facets.length > 0) record.facets = facets;

    const postRes = await fetchWithTimeout(fetchImpl, `${pds}/xrpc/com.atproto.repo.createRecord`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${sessRes.data.accessJwt}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        repo: sessRes.data.did,
        collection: "app.bsky.feed.post",
        record
      })
    });
    if (!postRes.ok || !postRes.data?.uri) {
      throw new Error(`Bluesky post error (${postRes.status}): ${postRes.data?.message || postRes.rawText}`);
    }
    const rkey = String(postRes.data.uri).split("/").pop();
    return {
      externalPostId: String(postRes.data.uri),
      externalPostUrl: `https://bsky.app/profile/${handle}/post/${rkey}`
    };
  }

  if (platform === "mastodon") {
    const instance = String(config.instance_url || "https://mastodon.social").replace(/\/+$/, "");
    if (!credentials.access_token) throw new Error("Mastodon access_token is missing");
    const res = await fetchWithTimeout(fetchImpl, `${instance}/api/v1/statuses`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${credentials.access_token}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ status: text, visibility: "public" })
    });
    if (!res.ok || !res.data?.id) {
      throw new Error(`Mastodon API error (${res.status}): ${res.data?.error || res.rawText}`);
    }
    return {
      externalPostId: String(res.data.id),
      externalPostUrl: String(res.data.url || "")
    };
  }

  if (platform === "telegram") {
    const chatId = config.chat_id || account.external_account_id;
    if (!chatId || !credentials.bot_token) throw new Error("Telegram chat_id and bot_token are required");
    const base = `https://api.telegram.org/bot${credentials.bot_token}`;
    let endpoint = `${base}/sendMessage`;
    const body = { chat_id: chatId };

    if (post.media_url && post.media_type === "image") {
      endpoint = `${base}/sendPhoto`;
      body.photo = post.media_url;
      body.caption = text.slice(0, 1024);
    } else if (post.media_url && post.media_type === "video") {
      endpoint = `${base}/sendVideo`;
      body.video = post.media_url;
      body.caption = text.slice(0, 1024);
    } else {
      body.text = text;
    }

    const res = await fetchWithTimeout(fetchImpl, endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok || !res.data?.ok) {
      throw new Error(`Telegram API error (${res.status}): ${res.data?.description || res.rawText}`);
    }
    const msgId = res.data.result?.message_id;
    const channelSlug = String(chatId).startsWith("@") ? String(chatId).slice(1) : "";
    return {
      externalPostId: String(msgId || ""),
      externalPostUrl: channelSlug && msgId ? `https://t.me/${channelSlug}/${msgId}` : ""
    };
  }

  if (platform === "devto") {
    if (!credentials.api_key) throw new Error("Dev.to api_key is missing");
    const defaultTags = String(config.default_tags || "ai,software,startup,webdev")
      .split(",")
      .map(t => t.trim().toLowerCase().replace(/[^a-z0-9]/g, ""))
      .filter(Boolean)
      .slice(0, 4);

    const articlePayload = {
      article: {
        title: post.title || text.split("\n")[0].slice(0, 120) || "Trai Inc Engineering Update",
        body_markdown: post.link_url ? `${text}\n\n---\n*Originally published on [Trai Inc](${post.link_url})*` : text,
        published: true,
        tags: defaultTags
      }
    };
    if (post.link_url) articlePayload.article.canonical_url = post.link_url;
    if (post.media_url && post.media_type === "image") articlePayload.article.main_image = post.media_url;

    const res = await fetchWithTimeout(fetchImpl, "https://dev.to/api/articles", {
      method: "POST",
      headers: {
        "api-key": credentials.api_key,
        "content-type": "application/json",
        "user-agent": "TraiInc-CMS/1.0"
      },
      body: JSON.stringify(articlePayload)
    });
    if (!res.ok || !res.data?.id) {
      throw new Error(`Dev.to API error (${res.status}): ${res.data?.error || res.rawText}`);
    }
    return {
      externalPostId: String(res.data.id),
      externalPostUrl: String(res.data.url || "")
    };
  }

  if (platform === "webhook") {
    const webhookUrl = credentials.webhook_url;
    if (!webhookUrl) throw new Error("Webhook URL is missing");
    const payload = JSON.stringify({
      event: "social.post.publish",
      post_id: post.id,
      account_id: account.id,
      account_name: account.account_name,
      category: post.category,
      title: post.title,
      text,
      link_url: post.link_url || null,
      media_url: post.media_url || null,
      media_type: post.media_type || "none",
      timestamp: new Date().toISOString()
    });
    const headers = { "content-type": "application/json" };
    if (credentials.signing_secret) {
      headers["x-trai-signature"] = `sha256=${await signHmacSha256Hex(credentials.signing_secret, payload)}`;
    }
    const res = await fetchWithTimeout(fetchImpl, webhookUrl, {
      method: "POST",
      headers,
      body: payload
    });
    if (!res.ok) {
      throw new Error(`Webhook delivery error (${res.status}): ${res.rawText}`);
    }
    return {
      externalPostId: String(res.data?.id || post.id),
      externalPostUrl: String(res.data?.url || "")
    };
  }

  throw new Error(`No publisher implemented for '${platform}'`);
}

function buildBlueskyLinkFacets(text) {
  const facets = [];
  const enc = new TextEncoder();
  const urlRegex = /https?:\/\/[^\s)]+/g;
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    const before = text.slice(0, match.index);
    const byteStart = enc.encode(before).byteLength;
    const byteEnd = byteStart + enc.encode(match[0]).byteLength;
    facets.push({
      index: { byteStart, byteEnd },
      features: [{ $type: "app.bsky.richtext.facet#link", uri: match[0] }]
    });
  }
  return facets;
}
