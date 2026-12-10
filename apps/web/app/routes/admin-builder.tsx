import { Link } from "react-router";
import { createDatabase, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";

interface BuilderPage extends Record<string, unknown> { id: string; title: string; slug: string; status: string; updated_at: number; }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  const session = await requireUser(request, getRuntimeEnv(context));
  requireMinimumRole(session, "editor");
  const db = await createDatabase(getRuntimeEnv(context));
  try {
    const pages = await queryRows<BuilderPage>(db, `SELECT id, title, slug, status, updated_at FROM content_items WHERE site_id = ? AND type = 'page' ORDER BY updated_at DESC LIMIT 100`, [session.siteId]);
    return { pages };
  } finally { db.close(); }
}
export default function AdminBuilder({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">VISUAL EDITOR</span><h1>صفحه‌ساز Nexa</h1><p className="muted">صفحات را با بلوک‌های امن بسازید و ترتیب آن‌ها را تغییر دهید.</p></div><Link className="button button-secondary" to="/admin/content">ایجاد صفحه</Link></div>
    <section className="panel list-panel"><div className="section-title"><h2>صفحات قابل ویرایش</h2><span className="count-pill">{loaderData.pages.length}</span></div>
      {loaderData.pages.length === 0 ? <p className="empty-state">ابتدا از بخش محتوا یک صفحه بسازید.</p> : <div className="table-wrap"><table><thead><tr><th>صفحه</th><th>وضعیت</th><th>ویرایش</th></tr></thead><tbody>{loaderData.pages.map((page) => <tr key={page.id}><td><strong>{page.title}</strong><small className="table-slug">/{page.slug}</small></td><td>{page.status === "published" ? "منتشرشده" : "پیش‌نویس"}</td><td><Link className="mini-action" to={`/admin/builder/${page.id}`}>بازکردن صفحه‌ساز</Link></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}
