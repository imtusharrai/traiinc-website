/**
 * src/rbac.js
 *
 * Single source of truth for Role-Based Access Control (RBAC) roles,
 * capability grants, and route authorization helpers.
 */

export const ROLES = {
  owner: 6,
  admin: 5,
  editor: 4,
  social_manager: 3,
  seo_manager: 2,
  viewer: 1
};

export const ROLE_CATALOG = [
  {
    id: "owner",
    label: "Owner",
    summary: "Sole workspace owner with full platform authority, team role & password management, and billing/ownership protection.",
    capabilities: [
      "content.read",
      "content.write",
      "content.seo.write",
      "content.publish",
      "media.write",
      "redirects.write",
      "redirects.delete",
      "social.posts.write",
      "social.posts.publish",
      "social.channels.read",
      "social.channels.manage",
      "accounts.read",
      "accounts.write",
      "settings.write",
      "audit.read",
      "members.read",
      "members.manage"
    ]
  },
  {
    id: "admin",
    label: "Admin",
    summary: "Full operational control: publish/archive pages, manage SEO & redirects, run social campaigns, view audit logs, and configure site settings.",
    capabilities: [
      "content.read",
      "content.write",
      "content.seo.write",
      "content.publish",
      "media.write",
      "redirects.write",
      "redirects.delete",
      "social.posts.write",
      "social.posts.publish",
      "social.channels.read",
      "social.channels.manage",
      "accounts.read",
      "accounts.write",
      "settings.write",
      "audit.read",
      "members.read"
    ]
  },
  {
    id: "editor",
    label: "Editor",
    summary: "Create & edit website content drafts, upload media metadata, edit SEO, and draft or schedule social posts.",
    capabilities: [
      "content.read",
      "content.write",
      "content.seo.write",
      "media.write",
      "social.posts.write",
      "social.channels.read"
    ]
  },
  {
    id: "social_manager",
    label: "Social Manager",
    summary: "Full Social Scheduler & Connected Channels management (Founder & Company profiles), plus read-only CMS access for repurposing.",
    capabilities: [
      "content.read",
      "social.posts.write",
      "social.posts.publish",
      "social.channels.read",
      "social.channels.manage"
    ]
  },
  {
    id: "seo_manager",
    label: "SEO Manager",
    summary: "Manage URL redirects and edit SEO metadata (meta title, description, canonical, OpenGraph) across website entries.",
    capabilities: [
      "content.read",
      "content.seo.write",
      "redirects.write",
      "social.channels.read"
    ]
  },
  {
    id: "viewer",
    label: "Viewer",
    summary: "Read-only observer access to website content, media, redirects, and social post queues.",
    capabilities: [
      "content.read",
      "social.channels.read"
    ]
  }
];

export const CAPABILITY_MAP = Object.fromEntries(
  ROLE_CATALOG.map(r => [r.id, new Set(r.capabilities)])
);

export function isValidRole(role) {
  return Boolean(role && CAPABILITY_MAP[String(role).toLowerCase().trim()]);
}

export function hasCapability(role, capability) {
  const set = CAPABILITY_MAP[String(role || "").toLowerCase().trim()];
  return set ? set.has(capability) : false;
}

export function getCapabilitiesForRole(role) {
  const set = CAPABILITY_MAP[String(role || "").toLowerCase().trim()];
  return set ? Array.from(set) : [];
}

export function getRoleMeta(role) {
  return ROLE_CATALOG.find(r => r.id === String(role || "").toLowerCase().trim()) || ROLE_CATALOG[ROLE_CATALOG.length - 1];
}
