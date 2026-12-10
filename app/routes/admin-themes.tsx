import { Form } from "react-router";
import { createDatabase, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { THEME_CATALOG, findTheme } from "../../../../packages/platform/src/themes/catalog";

interface InstalledTheme extends Record<string, unknown> { id: string; theme_id: string; version: string; status: string; installed_at: number; }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const db = await createDatabase(env);
  try {
    const rows = await queryRows<InstalledTheme>(db, "SELECT id, theme_id, version, status, installed_at FROM installed_themes WHERE site_id = ? ORDER BY installed_at DESC", [session.siteId]);
    const installed = new Map(rows.map((row) => [row.theme_id, row]));
    return { themes: THEME_CATALOG.map((theme) => ({ ...theme, installed: installed.get(theme.id) ?? null })), csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
  } finally { db.close(); }
}
export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const form = await readBoundedUrlEncodedForm(request, 4096);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const themeId = String(form.get("themeId") ?? "");
  const operation = String(form.get("operation") ?? "");
  const theme = findTheme(themeId);
  if (!theme || !["install", "activate"].includes(operation)) return { error: "قالب یا عملیات درخواستی معتبر نیست." };
  const db = await createDatabase(env);
  const now = Date.now();
  try {
    if (operation === "install") {
      await db.batch([
        { sql: "INSERT INTO installed_themes (id, site_id, theme_id, version, status, settings_json, installed_at) VALUES (?, ?, ?, ?, 'inactive', '{}', ?) ON CONFLICT(site_id, theme_id) DO NOTHING", args: [crypto.randomUUID(), session.siteId, theme.id, theme.version, now] },
        { sql: "INSERT INTO theme_events (id, site_id, theme_id, action, actor_user_id, created_at) SELECT ?, ?, ?, 'installed', ?, ? WHERE changes() = 1", args: [crypto.randomUUID(), session.siteId, theme.id, session.userId, now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'theme.installed', 'theme', ?, '{}', ?)", args: [crypto.randomUUID(), session.userId, theme.id, now] },
      ], "immediate");
    } else {
      const existing = await db.execute({ sql: "SELECT id FROM installed_themes WHERE site_id = ? AND theme_id = ?", args: [session.siteId, theme.id] });
      if (existing.rows.length === 0) return { error: "ابتدا قالب را نصب کنید." };
      await db.batch([
        { sql: "UPDATE installed_themes SET status = 'inactive' WHERE site_id = ? AND status = 'active'", args: [session.siteId] },
        { sql: "UPDATE installed_themes SET status = 'active', activated_at = ? WHERE site_id = ? AND theme_id = ?", args: [now, session.siteId, theme.id] },
        { sql: "INSERT INTO theme_events (id, site_id, theme_id, action, actor_user_id, created_at) VALUES (?, ?, ?, 'activated', ?, ?)", args: [crypto.randomUUID(), session.siteId, theme.id, session.userId, now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'theme.activated', 'theme', ?, '{}', ?)", args: [crypto.randomUUID(), session.userId, theme.id, now] },
      ], "immediate");
    }
    return Response.redirect(new URL("/admin/themes", request.url), 303);
  } finally { db.close(); }
}
export default function AdminThemes({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">THEME ENGINE</span><h1>قالب‌های سایت</h1><p className="muted">قالب‌ها مستقل از محتوا هستند؛ نصب یا تعویض آن‌ها صفحات و محصولات را حذف نمی‌کند.</p></div></div>
    {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
    <div className="theme-grid">{loaderData.themes.map((theme) => <article className={`panel theme-card theme-preview-${theme.preview}`} key={theme.id}><div className="theme-preview-art"><span className="theme-preview-brand">NexaOS</span><span className="theme-preview-line"/><span className="theme-preview-line short"/><span className="theme-preview-button"/></div><div className="theme-meta"><span>{theme.appearance === "dark" ? "DARK" : "LIGHT"}</span><span>v{theme.version}</span></div><h2>{theme.name}</h2><p className="muted">{theme.description}</p>{theme.installed?.status === "active" ? <span className="status status-published">قالب فعال</span> : theme.installed ? <Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="themeId" value={theme.id}/><input type="hidden" name="operation" value="activate"/><button className="button button-primary" type="submit">فعال‌سازی قالب</button></Form> : <Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="themeId" value={theme.id}/><input type="hidden" name="operation" value="install"/><button className="button button-secondary" type="submit">نصب قالب</button></Form>}</article>)}</div>
    <p className="creator">NexaOS Theme Engine · Created by Dr.Hamid</p>
  </>;
}
