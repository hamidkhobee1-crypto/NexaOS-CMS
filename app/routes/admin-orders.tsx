import { Form } from "react-router";
import { createDatabase, queryRows, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { requireExtensionActive } from "../../../../packages/platform/src/marketplace/guards";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";
interface OrderRow extends Record<string, unknown> { id: string; order_number: string; customer_name: string; customer_email: string; customer_phone: string; total_minor: number; currency: string; status: string; payment_method: string; payment_status: string; created_at: number; }
function money(value: number, currency: string): string { return formatMinorAmount(value, currency); }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context); const session = await requireUser(request, env); requireMinimumRole(session, "administrator");
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.commerce");
    const orders = await queryRows<OrderRow>(db, `SELECT id, order_number, customer_name, customer_email, customer_phone, total_minor, currency, status, payment_method, payment_status, created_at FROM store_orders WHERE site_id = ? ORDER BY created_at DESC LIMIT 200`, [session.siteId]);
    const extension = await queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", [session.siteId]);
    return { orders, enabled: extension?.status === "active", csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
  } finally { db.close(); }
}
export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context); const session = await requireUser(request, env); requireMinimumRole(session, "administrator");
  const form = await readBoundedUrlEncodedForm(request, 8_192); await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const orderId = String(form.get("orderId") ?? ""); const operation = String(form.get("operation") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return { error: "شناسه سفارش معتبر نیست." };
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.commerce");
    const order = await queryOne<OrderRow>(db, "SELECT id, order_number, customer_name, customer_email, customer_phone, total_minor, currency, status, payment_method, payment_status, created_at FROM store_orders WHERE id = ? AND site_id = ?", [orderId, session.siteId]);
    if (!order) return { error: "سفارش پیدا نشد." };
    const now = Date.now();
    if (operation === "mark-paid") {
      if (order.payment_status !== "pending") return { error: "وضعیت پرداخت این سفارش قبلاً تغییر کرده است." };
      const results = await db.batch([
        { sql: `UPDATE store_orders SET payment_status = 'paid', payment_verified_by = ?, status = CASE WHEN status = 'new' THEN 'processing' ELSE status END, updated_at = ? WHERE id = ? AND site_id = ? AND payment_status = 'pending'`, args: [session.userId, now, orderId, session.siteId] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
                SELECT ?, ?, 'store.payment.confirmed', 'order', ?, ?, ? WHERE changes() = 1`, args: [crypto.randomUUID(), session.userId, orderId, JSON.stringify({ orderNumber: order.order_number }), now] },
      ], "immediate");
      if (results[0].rowsAffected !== 1 || results[1].rowsAffected !== 1) return { error: "وضعیت سفارش هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید." };
    } else if (operation === "refund") {
      if (order.payment_status !== "paid") return { error: "فقط سفارش پرداخت‌شده قابل ثبت به‌عنوان بازپرداخت است." };
      const results = await db.batch([
        { sql: "UPDATE store_orders SET payment_status = 'refunded', updated_at = ? WHERE id = ? AND site_id = ? AND payment_status = 'paid'", args: [now, orderId, session.siteId] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
                SELECT ?, ?, 'store.payment.refunded', 'order', ?, '{}', ? WHERE changes() = 1`, args: [crypto.randomUUID(), session.userId, orderId, now] },
      ], "immediate");
      if (results[0].rowsAffected !== 1 || results[1].rowsAffected !== 1) return { error: "وضعیت سفارش هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید." };
    } else if (operation === "status") {
      const nextStatus = String(form.get("status") ?? "");
      if (!new Set(["processing", "completed", "cancelled"]).has(nextStatus)) return { error: "وضعیت سفارش معتبر نیست." };
      if (nextStatus === order.status) return { error: "وضعیت سفارش تغییری نکرده است." };
      if (nextStatus === "completed" && (order.payment_status !== "paid" || order.status !== "processing")) return { error: "تکمیل سفارش به پرداخت تأییدشده و وضعیت در حال پردازش نیاز دارد." };
      if (nextStatus === "cancelled" && (!new Set(["pending", "refunded"]).has(order.payment_status) || !["new", "processing"].includes(order.status))) return { error: "فقط سفارش پرداخت‌نشده یا بازپرداخت‌شده و باز قابل لغو است." };
      if (nextStatus === "processing" && order.status !== "new") return { error: "فقط سفارش جدید را می‌توان وارد مرحله پردازش کرد." };
      const results = await db.batch([
        { sql: "UPDATE store_orders SET status = ?, updated_at = ? WHERE id = ? AND site_id = ? AND status = ? AND payment_status = ?", args: [nextStatus, now, orderId, session.siteId, order.status, order.payment_status] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
                SELECT ?, ?, 'store.order.status_changed', 'order', ?, ?, ? WHERE changes() = 1`, args: [crypto.randomUUID(), session.userId, orderId, JSON.stringify({ status: nextStatus }), now] },
      ], "immediate");
      if (results[0].rowsAffected !== 1 || results[1].rowsAffected !== 1) return { error: "وضعیت سفارش هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید." };
    } else return { error: "عملیات سفارش معتبر نیست." };
    return Response.redirect(new URL("/admin/orders", request.url), 303);
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof Error && error.message.includes("INSUFFICIENT_STOCK")) return { error: "موجودی کافی نیست؛ پرداخت تأیید نشد و سفارش در حالت پرداخت‌نشده باقی ماند." };
    return { error: "به‌روزرسانی سفارش انجام نشد." };
  } finally { db.close(); }
}
export default function AdminOrders({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <><div className="page-heading"><div><span className="eyebrow">COMMERCE OPERATIONS</span><h1>سفارش‌ها</h1><p className="muted">بررسی سفارش‌ها، تأیید پرداخت و مدیریت وضعیت</p></div></div>{actionData?.error && <div className="notice notice-error">{actionData.error}</div>}{!loaderData.enabled && <div className="notice notice-error">ماژول فروشگاه فعال نیست.</div>}<section className="panel list-panel"><div className="section-title"><h2>سفارش‌های اخیر</h2><span className="count-pill">{loaderData.orders.length}</span></div>{loaderData.orders.length === 0 ? <p className="empty-state">سفارشی ثبت نشده است.</p> : <div className="table-wrap"><table><thead><tr><th>سفارش</th><th>مشتری</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{loaderData.orders.map((order) => <tr key={order.id}><td><strong>{order.order_number}</strong><small className="table-slug">{new Date(order.created_at).toLocaleString("fa-IR")}</small></td><td><strong>{order.customer_name}</strong><small className="table-slug">{order.customer_email} · {order.customer_phone}</small></td><td>{money(order.total_minor, order.currency)}</td><td>{order.payment_status === "paid" ? "پرداخت‌شده" : order.payment_status === "refunded" ? "بازپرداخت‌شده" : "در انتظار"}<small className="table-slug">{order.payment_method === "cod" ? "پرداخت هنگام تحویل" : "دستی"}</small></td><td>{order.status}</td><td><div className="order-actions">{order.payment_status === "pending" && <Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="orderId" value={order.id}/><input type="hidden" name="operation" value="mark-paid"/><button className="mini-action" type="submit">تأیید پرداخت</button></Form>}{order.payment_status === "paid" && <Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="orderId" value={order.id}/><input type="hidden" name="operation" value="refund"/><button className="mini-action danger-action" type="submit">ثبت بازپرداخت</button></Form>}<Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="orderId" value={order.id}/><input type="hidden" name="operation" value="status"/><select name="status" defaultValue={order.status}><option value="processing">در حال پردازش</option><option value="completed">تکمیل‌شده</option><option value="cancelled">لغوشده</option></select><button className="mini-action" type="submit">ذخیره</button></Form></div></td></tr>)}</tbody></table></div>}</section><p className="muted small-note">تأیید پرداخت باعث کاهش موجودی به‌صورت اتمیک می‌شود. ثبت بازپرداخت به‌تنهایی موجودی را برنمی‌گرداند؛ بازگشت کالا باید جداگانه بررسی شود.</p></>;
}
