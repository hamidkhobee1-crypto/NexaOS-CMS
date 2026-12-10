import { Link } from "react-router";
import { createDatabase, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { formatAuditDetails } from "../../../../packages/platform/src/audit/details";

interface AuditRow extends Record<string, unknown> {
  id: string;
  actor_email: string | null;
  actor_name: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details_json: string;
  created_at: number;
}

const PAGE_SIZE = 30;
const ACTION_FILTERS = ["all", "auth", "content", "commerce", "media", "site"] as const;
type ActionFilter = (typeof ACTION_FILTERS)[number];

function actionPredicate(filter: ActionFilter): string {
  switch (filter) {
    case "auth": return "action LIKE 'auth.%' OR action LIKE 'login.%' OR action LIKE 'session.%'";
    case "content": return "action LIKE 'content.%' OR action LIKE 'page.%' OR action LIKE 'seo.%'";
    case "commerce": return "action LIKE 'commerce.%' OR action LIKE 'order.%' OR action LIKE 'product.%' OR action LIKE 'store.%'";
    case "media": return "action LIKE 'media.%'";
    case "site": return "action LIKE 'site.%' OR action LIKE 'theme.%' OR action LIKE 'extension.%'";
    default: return "1 = 1";
  }
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const url = new URL(request.url);
  const rawPage = Number(url.searchParams.get("page") ?? "1");
  const page = Number.isSafeInteger(rawPage) ? Math.max(1, Math.min(rawPage, 100_000)) : 1;
  const requestedFilter = url.searchParams.get("filter") ?? "all";
  const filter: ActionFilter = ACTION_FILTERS.includes(requestedFilter as ActionFilter)
    ? requestedFilter as ActionFilter
    : "all";
  const db = await createDatabase(env);
  try {
    const where = actionPredicate(filter);
    const countRows = await queryRows<{ total: number | string }>(
      db,
      `SELECT COUNT(*) AS total FROM audit_events WHERE ${where}`,
    );
    const total = Number(countRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const offset = (currentPage - 1) * PAGE_SIZE;
    const events = await queryRows<AuditRow>(
      db,
      `SELECT a.id, a.action, a.target_type, a.target_id, a.details_json, a.created_at,
              u.email AS actor_email, u.display_name AS actor_name
       FROM audit_events a
       LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE ${where}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ? OFFSET ?`,
      [PAGE_SIZE, offset],
    );
    return { events, total, currentPage, totalPages, filter };
  } finally {
    db.close();
  }
}

const FILTER_LABELS: Record<ActionFilter, string> = {
  all: "همه رویدادها",
  auth: "ورود و امنیت",
  content: "محتوا",
  commerce: "فروشگاه و سفارش‌ها",
  media: "رسانه‌ها",
  site: "تنظیمات و ماژول‌ها",
};

function formatTimestamp(value: number): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
}

export default function AdminAudit({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { events, total, currentPage, totalPages, filter } = loaderData;
  return (
    <>
      <div className="page-heading">
        <div><span className="eyebrow">SECURITY & ACCOUNTABILITY</span><h1>گزارش رویدادها</h1><p className="muted">تاریخچه تغییرات و عملیات ثبت‌شده در سیستم؛ رویدادها قابل ویرایش یا حذف نیستند.</p></div>
        <Link className="button button-secondary" to="/admin">بازگشت به داشبورد</Link>
      </div>
      <section className="panel audit-panel">
        <div className="audit-toolbar">
          <div><strong>{total.toLocaleString("fa-IR")}</strong><span> رویداد ثبت‌شده</span></div>
          <nav className="audit-filters" aria-label="فیلتر رویدادها">
            {ACTION_FILTERS.map((item) => (
              <Link key={item} className={filter === item ? "audit-filter active" : "audit-filter"} to={`/admin/audit?filter=${item}`} aria-current={filter === item ? "page" : undefined}>{FILTER_LABELS[item]}</Link>
            ))}
          </nav>
        </div>
        {events.length === 0 ? <div className="empty-state">برای این دسته هنوز رویدادی ثبت نشده است.</div> : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead><tr><th>رویداد</th><th>عامل</th><th>موضوع</th><th>زمان</th></tr></thead>
              <tbody>{events.map((event) => (
                <tr key={event.id}>
                  <td><code dir="ltr">{event.action}</code><small>{event.id.slice(0, 8)}</small>
                    <details className="audit-details"><summary>مشاهده جزئیات</summary><pre dir="ltr">{formatAuditDetails(event.details_json)}</pre></details>
                  </td>
                  <td>{event.actor_name || "کاربر حذف‌شده"}<small>{event.actor_email || "—"}</small></td>
                  <td>{event.target_type}<small>{event.target_id || "—"}</small></td>
                  <td><time dateTime={new Date(event.created_at).toISOString()}>{formatTimestamp(event.created_at)}</time></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <div className="audit-pagination">
          <span>صفحه {currentPage.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}</span>
          <div>
            {currentPage > 1 && <Link className="button button-quiet" to={`/admin/audit?filter=${filter}&page=${currentPage - 1}`}>جدیدتر</Link>}
            {currentPage < totalPages && <Link className="button button-quiet" to={`/admin/audit?filter=${filter}&page=${currentPage + 1}`}>قدیمی‌تر</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
