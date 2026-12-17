import { Form, Link, Outlet } from "react-router";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { requireUser } from "../../../../packages/security/src/auth";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  return {
    session: { userId: session.userId, email: session.email, displayName: session.displayName, siteId: session.siteId, siteName: session.siteName, role: session.role },
    csrfToken: readCookie(request, CSRF_COOKIE) ?? "",
  };
}

export default function AdminLayout({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { session, csrfToken } = loaderData;
  const canManageSecurity = session.role === "owner" || session.role === "administrator";
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Link className="brand brand-sidebar" to="/admin"><span className="brand-mark">N</span><span>NexaOS</span></Link>
        <div className="workspace-label">مدیریت وب‌سایت</div>
        <nav className="side-nav">
          <Link to="/admin">نمای کلی</Link>
          <Link to="/admin/content">محتوا</Link>
          <Link to="/admin/builder">صفحه‌ساز</Link>
          <Link to="/admin/media">رسانه‌ها</Link>
          <Link to="/admin/marketplace">بازار ماژول‌ها</Link>
          <Link to="/admin/tools">ابزارهای سایت</Link>
          <Link to="/admin/store">محصولات فروشگاه</Link>
          <Link to="/admin/orders">سفارش‌ها</Link>
          <Link to="/admin/themes">قالب‌های سایت</Link>
          <Link to="/admin/settings">تنظیمات سایت</Link>
          {canManageSecurity ? <Link to="/admin/backup">پشتیبان‌گیری</Link> : null}
          {canManageSecurity ? <Link to="/admin/audit">گزارش رویدادها</Link> : null}
        </nav>
        <div className="sidebar-bottom">
          <span className="creator">Created by {PRODUCT_IDENTITY.creator}</span>
          <Form method="post" action="/logout">
            <input type="hidden" name="_csrf" value={csrfToken}/>
            <button className="logout-button" type="submit">خروج از حساب</button>
          </Form>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div><span className="muted">وب‌سایت فعال</span><strong>{session.siteName}</strong></div><div className="user-chip"><span className="avatar">{session.displayName.slice(0, 1)}</span><span>{session.displayName}</span></div></header>
        <div className="admin-content"><Outlet/></div>
      </main>
    </div>
  );
}
