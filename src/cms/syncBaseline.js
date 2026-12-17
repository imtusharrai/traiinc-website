import { CMS_BASELINE_ENTRIES, CMS_BASELINE_VERSION } from "./baselineData.js";

const UNEDITED_IMPORT_CUTOFF = "2026-11-23 00:00:00";

/**
 * Safely synchronizes newly added or unedited (pre-Nov 23) repository CMS baseline entries
 * into D1 once per CMS_BASELINE_VERSION without overwriting manual CMS Admin edits.
 */
export async function ensureCmsBaselineSync(env, ctx, invalidateCache) {
  if (!env?.DB || env.ENVIRONMENT === "test") return false;

  try {
    const markerKey = "cms.baseline_sync_version";
    const expectedJson = JSON.stringify(CMS_BASELINE_VERSION);
    const marker = await env.DB.prepare(
      "SELECT value_json FROM cms_settings WHERE setting_key = ?"
    ).bind(markerKey).first();
    if (marker && marker.value_json === expectedJson) return false;

    const existingCount = await env.DB.prepare(
      "SELECT COUNT(*) AS c FROM cms_entries"
    ).first();
    if (!existingCount || Number(existingCount.c) < 20) return false;

    const changedSlugs = [];
    for (const item of CMS_BASELINE_ENTRIES) {
      const dataJson = JSON.stringify(item.data || {});
      const seoJson = JSON.stringify(item.seo || {});
      const existing = await env.DB.prepare(
        "SELECT id, updated_at FROM cms_entries WHERE slug = ? LIMIT 1"
      ).bind(item.slug).first();

      if (!existing) {
        const newId = crypto.randomUUID();
        await env.DB.prepare(
          `INSERT INTO cms_entries
             (id, content_type, slug, title, data_json, seo_json, status, created_by, updated_by, published_at)
           VALUES (?, ?, ?, ?, ?, ?, 'published', 'system', 'system', datetime('now'))`
        ).bind(newId, item.content_type, item.slug, item.title, dataJson, seoJson).run();

        await env.DB.prepare(
          `INSERT INTO cms_entry_revisions
             (id, entry_id, title, data_json, seo_json, status, actor_email)
           VALUES (?, ?, ?, ?, ?, 'published', 'system')`
        ).bind(crypto.randomUUID(), newId, item.title, dataJson, seoJson).run();
        changedSlugs.push(item.slug);
      } else if (String(existing.updated_at || "") <= UNEDITED_IMPORT_CUTOFF) {
        await env.DB.prepare(
          `UPDATE cms_entries
             SET title = ?, data_json = ?, seo_json = ?, updated_by = 'system', updated_at = datetime('now')
           WHERE id = ?`
        ).bind(item.title, dataJson, seoJson, existing.id).run();

        await env.DB.prepare(
          `INSERT INTO cms_entry_revisions
             (id, entry_id, title, data_json, seo_json, status, actor_email)
           VALUES (?, ?, ?, ?, ?, 'published', 'system')`
        ).bind(crypto.randomUUID(), existing.id, item.title, dataJson, seoJson).run();
        changedSlugs.push(item.slug);
      }
    }

    await env.DB.prepare(
      `INSERT INTO cms_settings (setting_key, value_json, updated_by, updated_at)
       VALUES (?, ?, 'system', datetime('now'))
       ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
    ).bind(markerKey, expectedJson).run();

    if (changedSlugs.length > 0 && typeof invalidateCache === "function") {
      await invalidateCache(ctx, env, [
        "cms-public-content",
        ...changedSlugs.map(s => `cms-entry:${s}`)
      ]);
    }
    return changedSlugs.length > 0;
  } catch (err) {
    console.warn("CMS baseline sync skipped:", err?.message || err);
    return false;
  }
}
