import { Link } from "react-router";
import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";

interface CountRow extends Record<string, unknown> { total: number | string }

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  const db = await createDatabase(env);
  try {
    const [all, published, drafts] = await Promise.all([
      queryOne<CountRow>(db, "SELECT COUNT(*) AS total FROM content_items WHERE site_id = ?", [session.siteId]),
      queryOne<CountRow>(db, "SELECT COUNT(*) AS total FROM content_items WHERE site_id = ? AND status = 'published'", [session.siteId]),
      queryOne<CountRow>(db, "SELECT COUNT(*) AS total FROM content_items WHERE site_id = ? AND status = 'draft'", [session.siteId]),
    ]);
    return { all: Number(all?.total ?? 0), published: Number(published?.total ?? 0), drafts: Number(drafts?.total ?? 0) };
  } finally {
    db.close();
  }
}

export default function AdminHome({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">OVERVIEW</span><h1>نمای کلی</h1><p className="muted">وضعیت محتوای سایت شما</p></div><Link className="button button-primary" to="/admin/content">مدیریت محتوا</Link></div>
      <section className="metric-grid">
        <article className="metric-card"><span>کل محتوا</span><strong>{loaderData.all}</strong><small>صفحات و نوشته‌ها</small></article>
        <article className="metric-card"><span>منتشرشده</span><strong>{loaderData.published}</strong><small>قابل مشاهده برای بازدیدکنندگان</small></article>
        <article className="metric-card"><span>پیش‌نویس</span><strong>{loaderData.drafts}</strong><small>منتظر بازبینی یا انتشار</small></article>
      </section>
      <section className="panel welcome-panel"><span className="panel-icon">✦</span><div><h2>هسته NexaOS فعال است</h2><p>از صفحه‌ساز، کتابخانه رسانه و بازار ماژول‌ها برای توسعه سایت استفاده کنید. فروشگاه پس از نصب ماژول Nexa Commerce فعال می‌شود.</p><div className="dashboard-shortcuts"><Link to="/admin/builder">صفحه‌ساز</Link><Link to="/admin/media">کتابخانه رسانه</Link><Link to="/admin/marketplace">بازار ماژول‌ها</Link><Link to="/admin/store">مدیریت فروشگاه</Link><Link to="/admin/audit">گزارش رویدادها</Link></div></div></section>
    </>
  );
}
