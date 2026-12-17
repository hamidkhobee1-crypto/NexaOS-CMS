// Server-side helpers for the first-party site tools module.
import { queryRows, type DatabaseClient } from "../../database/src/client";
import { isExtensionActive } from "../../platform/src/marketplace/guards";
import { TOOL_REGISTRY, type ToolDef } from "./registry";

export const TOOLS_EXTENSION_ID = "nexa.tools";

export interface SiteToolState {
  active: boolean;
  disabled: Set<string>;
}

export async function loadSiteToolState(db: DatabaseClient, siteId: string): Promise<SiteToolState> {
  const active = await isExtensionActive(db, siteId, TOOLS_EXTENSION_ID);
  const rows = await queryRows<{ tool_id: string; enabled: number }>(
    db,
    "SELECT tool_id, enabled FROM site_tool_settings WHERE site_id = ?",
    [siteId],
  );
  const disabled = new Set(rows.filter((row) => Number(row.enabled) === 0).map((row) => row.tool_id));
  return { active, disabled };
}

export function enabledTools(state: SiteToolState): ToolDef[] {
  if (!state.active) return [];
  return TOOL_REGISTRY.filter((tool) => !state.disabled.has(tool.slug));
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface ToolUsageInfo { today: number; total: number }

export async function toolUsageSnapshot(db: DatabaseClient, siteId: string, day: string): Promise<Map<string, ToolUsageInfo>> {
  const rows = await queryRows<{ tool_id: string; today: number | null; total: number | null }>(
    db,
    `SELECT tool_id,
       SUM(CASE WHEN day = ? THEN usage_count ELSE 0 END) AS today,
       SUM(usage_count) AS total
     FROM tool_usage_daily WHERE site_id = ? GROUP BY tool_id`,
    [day, siteId],
  );
  const map = new Map<string, ToolUsageInfo>();
  for (const row of rows) {
    map.set(row.tool_id, { today: Number(row.today ?? 0), total: Number(row.total ?? 0) });
  }
  return map;
}
