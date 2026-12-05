# TRAI Inc CMS — Authentication & Access Control Configuration

This document specifies the authentication, authorization, CORS, and session management architecture for the TRAI Inc Content Management System (CMS).

---

## 1. Architecture Overview

The CMS consists of two separate, isolated Cloudflare components:
1. **CMS Admin Interface:** Hosted on Cloudflare Pages (`traiinc-cms-admin`), served from `admin.traiinc.com`.
2. **CMS Worker API:** Hosted on Cloudflare Workers (`traiinc-cms-api`), served from `api.traiinc.com`.

The public website (`traiinc.com`, `traiinc-website.pages.dev`) is completely decoupled and remains read-only with respect to CMS endpoints.

```
[ Operator Browser ]
        │
        ▼ (HTTPS · Email + Password Sign-In)
┌──────────────────────────────────────┐  ┌──────────────────────────────────────┐
│ Domain 1: admin.traiinc.com          │  │ Domain 2: api.traiinc.com            │
│ • Renders Sign-In Gate until authed  │  │ • Validates HttpOnly cms_session     │
│ • Sends credentials: "include"       │  │ • Verifies PBKDF2-SHA256 passwords   │
└──────────────────────────────────────┘  └──────────────────────────────────────┘
                                                               │
                                          ┌────────────────────┴─────────────────┐
                                          ▼                                      ▼
                             ┌────────────────────────┐      ┌────────────────────────┐
                             │ /api/admin/v1/*        │      │ /api/public/v1/content │
                             │ [PROTECTED BY SESSION] │      │ [UNPROTECTED / PUBLIC] │
                             │ • D1 cms_sessions check│      │ • Open CORS (Origin: *)│
                             │ • Enforces D1 RBAC     │      │ • Read-only cached     │
                             │ • Enforces Origin check│      └────────────────────────┘
                             └────────────────────────┘
```

---

## 2. Email & Password Authentication

Cloudflare Zero Trust Email OTP has been replaced with first-party **Email & Password** authentication backed by Cloudflare D1:

- **No Self-Registration:** Only pre-provisioned, active accounts in `cms_members` (`active = 1`) with a configured password hash can sign in.
- **Password Hashing:** PBKDF2-SHA256 (`100,000` iterations, 16-byte cryptographic salt, constant-time comparison) via Web Crypto API.
- **Password Strength Policy:** Minimum 10 characters, maximum 128 characters, requiring at least one letter and one number or symbol.
- **Session Management:**
  - `POST /api/admin/v1/auth/login` verifies credentials and issues a 256-bit random session token stored hashed (`SHA-256`) in `cms_sessions` (`24h` TTL).
  - Delivered via `cms_session` cookie (`Domain=.traiinc.com; Path=/; HttpOnly; Secure; SameSite=Lax`).
  - `POST /api/admin/v1/auth/logout` deletes the session record in D1 and clears the cookie.
  - `POST /api/admin/v1/auth/change-password` verifies the current password, updates the hash, and revokes all other active sessions.
- **Brute-Force Protection:** Failed login attempts are tracked in `cms_login_attempts`. After 5 failed attempts within 15 minutes, further attempts return `429 Too Many Requests` for 15 minutes.
- **Immediate Revocation:** Deactivating a member or resetting their password immediately deletes all active rows in `cms_sessions` for that account.

---

## 3. Security & Authorization Boundaries

1. **HttpOnly Session Cookie:** Prevents client-side JavaScript access to session tokens.
2. **Database Authorization (RBAC):** Every admin API call joins `cms_sessions` with `cms_members`, requiring `active = 1` and checking role levels (`owner: 5, admin: 4, editor: 3, seo_manager: 2, viewer: 1`).
3. **Origin Validation (CSRF Protection):** For browser-originated mutating requests (`POST`, `PATCH`, `DELETE`), including `login` and `logout`, the Worker strictly validates `Origin === env.ADMIN_ORIGIN` (or `localhost` in local development).
4. **Cloudflare Access Removal:** Do not attach Cloudflare Zero Trust Email OTP Access policies to `admin.traiinc.com` or `api.traiinc.com`, as the Worker and Admin UI enforce Email + Password authentication directly.

---

## 4. Provisioning & Password Management CLI

### Initial Owner Provisioning
```bash
./scripts/provision-owner.sh --remote --config wrangler.worker.jsonc "imtusharrai@gmail.com"
```

### Setting or Resetting Member Passwords via CLI
```bash
# Local D1 (prompts securely for password):
node scripts/set-password.mjs --local "imtusharrai@gmail.com"

# Remote Production D1 (prompts securely for password):
node scripts/set-password.mjs --remote --confirm-remote "imtusharrai@gmail.com"
```

Team members (`admin`, `editor`, `seo_manager`, `viewer`) can also be created and have their passwords reset directly inside the **Team & Roles** view in `https://admin.traiinc.com` by the Owner.
