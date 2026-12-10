import { Form } from "react-router";
import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie } from "../../../../packages/security/src/http";
import { CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";

interface SiteRow extends Record<string, unknown> {
  name: string;
  slug: string;
  default_locale: string;
  timezone: string;
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  const db = await createDatabase(env);
  try {
    const site = await queryOne<SiteRow>(db, "SELECT name, slug, default_locale, timezone FROM sites WHERE id = ?", [session.siteId]);
    if (!site) throw new Response("Site not found.", { status: 404 });
    return { site, csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
  } finally {
    db.close();
  }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const form = await readBoundedUrlEncodedForm(request, 8_192);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "نام سایت باید ۲ تا ۸۰ نویسه باشد." };
  const db = await createDatabase(env);
  try {
    const now = Date.now();
    await db.batch([
      { sql: "UPDATE sites SET name = ?, updated_at = ? WHERE id = ?", args: [name, now, session.siteId] },
      {
        sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
              VALUES (?, ?, 'site.settings.updated', 'site', ?, '{}', ?)`,
        args: [crypto.randomUUID(), session.userId, session.siteId, now],
      },
    ], "immediate");
  } finally {
    db.close();
  }
  return Response.redirect(new URL("/admin/settings", request.url), 303);
}

export default function AdminSettings({ loaderData, actionData }: {
  loaderData: Awaited<ReturnType<typeof loader>>;
  actionData?: { error?: string };
}) {
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">SYSTEM SETTINGS</span><h1>تنظیمات سایت</h1><p className="muted">تنظیمات پایه وب‌سایت فعال</p></div></div>
      {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
      <section className="panel settings-panel">
        <Form method="post" className="form-stack">
          <input type="hidden" name="_csrf" value={loaderData.csrfToken}/>
          <label>نام سایت<input name="name" defaultValue={loaderData.site.name} required minLength={2} maxLength={80}/></label>
          <label>شناسه سایت<input value={loaderData.site.slug} readOnly/></label>
          <label>شناسه سازنده محصول<input value={PRODUCT_IDENTITY.creator} readOnly/></label>
          <button type="submit" className="button button-primary">ذخیره تنظیمات</button>
        </Form>
        <div className="identity-card"><strong>NexaOS</strong><span>Created by {PRODUCT_IDENTITY.creator}</span><small>هویت محصول از تنظیمات عادی سایت مستقل است.</small></div>
      </section>
    </>
  );
}
