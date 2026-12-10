import { queryOne, type DatabaseClient } from "../../database/src/client";
export interface ResolvedSite extends Record<string, unknown> { id: string; name: string; slug: string; default_locale: string; timezone: string; }
export async function resolveSiteByHost(db: DatabaseClient, hostname: string): Promise<ResolvedSite | null> {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");
  if (!normalized || normalized.length > 253 || /[^a-z0-9.-]/.test(normalized)) return null;
  return queryOne<ResolvedSite>(db, `SELECT s.id, s.name, s.slug, s.default_locale, s.timezone
    FROM sites s JOIN site_domains d ON d.site_id = s.id
    WHERE d.hostname = ? AND d.verified_at IS NOT NULL AND s.status = 'active' LIMIT 1`, [normalized]);
}
