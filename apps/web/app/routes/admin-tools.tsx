// Admin management for the first-party tools module (per-site tool toggles).
import { Form, Link } from "react-router";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { TOOL_CATEGORIES, TOOL_REGISTRY, categoryLabel, isToolSlug } from "../../../../packages/tools/src/registry";
import { loadSiteToolState, TOOLS_EXTENSION_ID } from "../../../../packages/tools/src/site-tools";

const T = {
  fa: {
    eyebrow: "NEXA TOOLS", heading: "ابزارهای سایت", intro: "ماژول ابزارها را در بازار ماژول‌ها فعال کنید و سپس هر ابزار را به‌تفکیک سایت روشن یا خاموش کنید.",
    moduleOff: "ماژول «ابزارهای سایت» هنوز نصب یا فعال نشده است.", openMarketplace: "رفتن به بازار ماژول‌ها",
    enabled: "فعال", disabled: "غیرفعال", enable: "فعال‌سازی", disable: "غیرفعال‌سازی",
    saved: "تغییرات ذخیره شد.", invalid: "ابزار درخواستی معتبر نیست.", note: "ابزارها کاملاً داخل مرورگر بازدیدکننده اجرا می‌شوند و هیچ فایلی به سرور ارسال نمی‌شود.",
  },
  en: {
    eyebrow: "NEXA TOOLS", heading: "Site tools", intro: "Install the tools module from the marketplace, then toggle each tool per site.",
    moduleOff: "The tools module is not installed or active for this site.", openMarketplace: "Open marketplace",
    enabled: "Enabled", disabled: "Disabled", enable: "Enable", disable: "Disable",
    saved: "Changes saved.", invalid: "Invalid tool.", note: "Tools run entirely in the visitor's browser; no file is ever uploaded.",
  },
} as const;

interface SettingsRow extends Record<string, unknown> { tool_id: string; enabled: number }

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const db = await createDatabase(env);
  try {
    const state = await loadSiteToolState(db, session.siteId);
    return {
      moduleActive: state.active,
      csrfToken: readCookie(request, CSRF_COOKIE) ?? "",
      tools: TOOL_REGISTRY.map((tool) => ({
        slug: tool.slug, glyph: tool.glyph, category: tool.category,
        name: tool.name.fa, description: tool.description.fa,
        enabled: state.active && !state.disabled.has(tool.slug),
      })),
    };
  } finally { db.close(); }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const form = await readBoundedUrlEncodedForm(request, 4096);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const toolId = String(form.get("toolId") ?? "");
  const operation = String(form.get("operation") ?? "");
  if (!isToolSlug(toolId) || !["enable", "disable"].includes(operation)) {
    return { error: T.fa.invalid };
  }
  const db = await createDatabase(env);
  const now = Date.now();
  try {
    await db.batch([
      { sql: `INSERT INTO site_tool_settings (site_id, tool_id, enabled, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(site_id, tool_id) DO UPDATE SET enabled = excluded.enabled, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
        args: [session.siteId, toolId, operation === "enable" ? 1 : 0, session.userId, now] },
      { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
              VALUES (?, ?, ?, 'tool', ?, '{}', ?)`,
        args: [crypto.randomUUID(), session.userId, operation === "enable" ? "tool.enabled" : "tool.disabled", toolId, now] },
    ], "immediate");
    return Response.redirect(new URL("/admin/tools", request.url), 303);
  } finally { db.close(); }
}

export default function AdminTools({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  if (!loaderData.moduleActive) {
    return <>
      <div className="page-heading"><div><span className="eyebrow">{T.fa.eyebrow}</span><h1>{T.fa.heading}</h1></div></div>
      <div className="notice notice-error">{T.fa.moduleOff}</div>
      <p className="creator"><Link className="button button-primary" to="/admin/marketplace">{T.fa.openMarketplace}</Link></p>
    </>;
  }
  return <>
    <div className="page-heading"><div>
      <span className="eyebrow">{T.fa.eyebrow}</span>
      <h1>{T.fa.heading}</h1>
      <p className="muted">{T.fa.note}</p>
    </div></div>
    {actionData?.error ? <div className="notice notice-error">{actionData.error}</div> : null}
    {TOOL_CATEGORIES.map((category) => {
      const group = loaderData.tools.filter((tool) => tool.category === category.key);
      return (
        <section className="panel list-panel" key={category.key}>
          <div className="section-title"><h2>{categoryLabel(category.key, "fa-IR")}</h2><span className="count-pill">{group.length}</span></div>
          <div className="tool-admin-list">
            {group.map((tool) => (
              <article className="tool-admin-row" key={tool.slug}>
                <span className="tool-glyph" aria-hidden="true">{tool.glyph}</span>
                <div className="tool-admin-info">
                  <strong>{tool.name}</strong>
                  <small className="table-slug">{tool.slug} · {tool.description}</small>
                </div>
                <div className="extension-actions">
                  <span className={`status ${tool.enabled ? "status-published" : "status-draft"}`}>{tool.enabled ? T.fa.enabled : T.fa.disabled}</span>
                  <Form method="post">
                    <input type="hidden" name="_csrf" value={loaderData.csrfToken} />
                    <input type="hidden" name="toolId" value={tool.slug} />
                    <input type="hidden" name="operation" value={tool.enabled ? "disable" : "enable"} />
                    <button className="mini-action" type="submit">{tool.enabled ? T.fa.disable : T.fa.enable}</button>
                  </Form>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    })}
    <p className="creator">NexaOS Tools Module · {TOOLS_EXTENSION_ID} · Created by Dr.Hamid</p>
  </>;
}
