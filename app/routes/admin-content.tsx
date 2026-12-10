import { Form } from "react-router";
import { createDatabase, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie } from "../../../../packages/security/src/http";
import { CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";

interface ContentRow extends Record<string, unknown> {
  id: string;
  title: string;
  slug: string;
  type: string;
  status: string;
  updated_at: number;
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  const db = await createDatabase(env);
  try {
    const items = await queryRows<ContentRow>(db, `SELECT id, title, slug, type, status, updated_at
      FROM content_items WHERE site_id = ? ORDER BY updated_at DESC LIMIT 100`, [session.siteId]);
    return { items, csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
  } finally {
    db.close();
  }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "author");
  const form = await readBoundedUrlEncodedForm(request, 120_000);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const operation = String(form.get("operation") ?? "create");
  if (operation !== "create" && operation !== "publish" && operation !== "unpublish") {
    return { error: "عملیات درخواست‌شده معتبر نیست." };
  }
  if (operation === "publish" || operation === "unpublish") {
    requireMinimumRole(session, "editor");
    const contentId = String(form.get("contentId") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(contentId)) return { error: "شناسه محتوا معتبر نیست." };
    const db = await createDatabase(env);
    try {
      const now = Date.now();
      const results = await db.batch([
        { sql: "UPDATE content_items SET status = ?, updated_at = ? WHERE id = ? AND site_id = ?", args: [operation === "publish" ? "published" : "draft", now, contentId, session.siteId] },
        {
          sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
                SELECT ?, ?, ?, 'content', ?, '{}', ?
                WHERE EXISTS (SELECT 1 FROM content_items WHERE id = ? AND site_id = ?)`,
          args: [crypto.randomUUID(), session.userId, operation === "publish" ? "content.published" : "content.unpublished", contentId, now, contentId, session.siteId],
        },
      ], "immediate");
      if (results[0].rowsAffected === 0) return { error: "محتوا پیدا نشد." };
    } finally { db.close(); }
    return Response.redirect(new URL("/admin/content", request.url), 303);
  }
  const title = String(form.get("title") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const body = String(form.get("body") ?? "").trim();
  const type = String(form.get("type") ?? "page");
  if (title.length < 2 || title.length > 180) return { error: "عنوان باید ۲ تا ۱۸۰ نویسه باشد." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return { error: "شناسه URL معتبر نیست." };
  if (body.length > 100_000) return { error: "متن از حد مجاز بزرگ‌تر است." };
  if (type !== "page" && type !== "post") return { error: "نوع محتوا معتبر نیست." };
  const id = crypto.randomUUID();
  const now = Date.now();
  const db = await createDatabase(env);
  try {
    await db.batch([
      {
        sql: `INSERT INTO content_items (id, site_id, type, title, slug, body, status, created_by, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
        args: [id, session.siteId, type, title, slug, body, session.userId, now, now],
      },
      {
        sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
              VALUES (?, ?, 'content.created', ?, ?, '{}', ?)`,
        args: [crypto.randomUUID(), session.userId, type, id, now],
      },
    ], "immediate");
  } catch (error) {
    const message = error instanceof Error && error.message.includes("UNIQUE") ? "این شناسه URL قبلاً استفاده شده است." : "ذخیره محتوا انجام نشد.";
    return { error: message };
  } finally {
    db.close();
  }
  return Response.redirect(new URL("/admin/content", request.url), 303);
}

export default function AdminContent({ loaderData, actionData }: {
  loaderData: Awaited<ReturnType<typeof loader>>;
  actionData?: { error?: string };
}) {
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">CONTENT MANAGEMENT</span><h1>مدیریت محتوا</h1><p className="muted">ایجاد و نگهداری نوشته‌ها و صفحات سایت</p></div></div>
      {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
      <div className="content-layout">
        <section className="panel editor-panel">
          <h2>ایجاد محتوای جدید</h2>
          <Form method="post" className="form-stack">
            <input type="hidden" name="_csrf" value={loaderData.csrfToken}/>
            <label>نوع محتوا<select name="type"><option value="page">صفحه</option><option value="post">نوشته</option></select></label>
            <label>عنوان<input name="title" required maxLength={180}/></label>
            <label>شناسه URL<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="about-us"/></label>
            <label>متن<textarea name="body" rows={8} maxLength={100000} placeholder="متن ساده؛ HTML اجرایی پذیرفته نمی‌شود."/></label>
            <button className="button button-primary" type="submit">ذخیره پیش‌نویس</button>
          </Form>
        </section>
        <section className="panel list-panel">
          <div className="section-title"><h2>محتواهای اخیر</h2><span className="count-pill">{loaderData.items.length}</span></div>
          {loaderData.items.length === 0 ? <p className="empty-state">هنوز محتوایی ایجاد نشده است.</p> : (
            <div className="table-wrap"><table><thead><tr><th>عنوان</th><th>نوع</th><th>وضعیت</th></tr></thead><tbody>
              {loaderData.items.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><small className="table-slug">/{item.slug}</small></td><td>{item.type === "page" ? "صفحه" : "نوشته"}</td><td><div className="row-actions"><span className={`status status-${item.status}`}>{item.status === "draft" ? "پیش‌نویس" : "منتشرشده"}</span><Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="contentId" value={item.id}/><input type="hidden" name="operation" value={item.status === "published" ? "unpublish" : "publish"}/><button className="mini-action" type="submit">{item.status === "published" ? "پیش‌نویس" : "انتشار"}</button></Form></div></td></tr>)}
            </tbody></table></div>
          )}
        </section>
      </div>
    </>
  );
}
