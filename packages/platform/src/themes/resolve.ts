import { queryOne, type DatabaseClient } from "../../../database/src/client";
import { normalizeThemeId } from "./catalog";
export async function resolveActiveTheme(db: DatabaseClient, siteId: string): Promise<string> {
  const row = await queryOne<{ theme_id: string }>(db, "SELECT theme_id FROM installed_themes WHERE site_id = ? AND status = 'active' LIMIT 1", [siteId]);
  return normalizeThemeId(row?.theme_id);
}
