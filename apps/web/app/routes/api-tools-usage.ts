// Anonymous usage recording for the first-party tools module.
// POST /api/tools/usage { toolId } — same-origin only, size-bounded, registry-validated.
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { isToolSlug } from "../../../../packages/tools/src/registry";
import { loadSiteToolState, todayUtc } from "../../../../packages/tools/src/site-tools";
import { assertSameOrigin } from "../../../../packages/security/src/http";

export async function loader(): Promise<Response> {
  return new Response(JSON.stringify({ error: "method_not_allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
}

export async function action({ request, context }: { request: Request; context: unknown }): Promise<Response> {
  const json = (status: number, body: Record<string, unknown>): Response =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  try {
    if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
    assertSameOrigin(request);
    const raw = await request.text();
    if (raw.length > 200) return json(400, { error: "invalid_payload" });
    let toolId = "";
    try {
      const parsed = JSON.parse(raw) as { toolId?: unknown };
      if (typeof parsed.toolId === "string") toolId = parsed.toolId;
    } catch {
      return json(400, { error: "invalid_payload" });
    }
    if (!/^[a-z0-9-]{2,64}$/.test(toolId) || !isToolSlug(toolId)) return json(400, { error: "invalid_tool" });

    const env = getRuntimeEnv(context);
    if (env.FREEKIT_DEMO === "1") return json(200, { ok: true, demo: true });
    const db = await createDatabase(env);
    try {
      const host = new URL(request.url).hostname.toLowerCase();
      const site = await resolveSiteByHost(db, host);
      if (!site) return json(404, { error: "site_not_found" });
      const state = await loadSiteToolState(db, site.id);
      if (!state.active || state.disabled.has(toolId)) return json(404, { error: "tool_not_found" });
      await db.execute({
        sql: `INSERT INTO tool_usage_daily (site_id, tool_id, day, usage_count) VALUES (?, ?, ?, 1)
              ON CONFLICT(site_id, tool_id, day) DO UPDATE SET usage_count = usage_count + 1`,
        args: [site.id, toolId, todayUtc()],
      });
      return json(200, { ok: true });
    } finally { db.close(); }
  } catch {
    return json(500, { error: "internal_error" });
  }
}
