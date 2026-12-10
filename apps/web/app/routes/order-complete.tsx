import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { verifyOrderAccess } from "../../../../packages/platform/src/commerce/order-access";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";
interface OrderDetails extends Record<string, unknown> { id: string; order_number: string; customer_name: string; total_minor: number; currency: string; status: string; payment_status: string; payment_method: string; shipping_address: string; }
interface ItemDetails extends Record<string, unknown> { title_snapshot: string; sku_snapshot: string; quantity: number; unit_price_minor: number; line_total_minor: number; }
function money(value: number, currency: string): string { return formatMinorAmount(value, currency); }
export async function loader({ request, params, context }: { request: Request; params: { orderId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context); const orderId = params.orderId ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) throw new Response("سفارش پیدا نشد.", { status: 404 });
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname); if (!site) throw new Response("سفارش پیدا نشد.", { status: 404 });
    const order = await queryOne<OrderDetails & { access_token_hash: string }>(db, "SELECT id, order_number, customer_name, total_minor, currency, status, payment_status, payment_method, shipping_address, access_token_hash FROM store_orders WHERE id = ? AND site_id = ?", [orderId, site.id]);
    if (!order || !(await verifyOrderAccess(request, orderId, order.access_token_hash, env.RATE_LIMIT_SECRET))) throw new Response("سفارش پیدا نشد.", { status: 404 });
    const items = await queryRows<ItemDetails>(db, "SELECT title_snapshot, sku_snapshot, quantity, unit_price_minor, line_total_minor FROM store_order_items WHERE order_id = ? AND site_id = ?", [orderId, site.id]);
    return { siteName: site.name, order, items };
  } finally { db.close(); }
}
export default function OrderComplete({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { order } = loaderData;
  return <main className="auth-shell"><section className="auth-panel"><div className="success-mark">✓</div><span className="eyebrow">ORDER RECEIVED</span><h1>سفارش شما ثبت شد</h1><p className="muted">شماره سفارش: <strong>{order.order_number}</strong></p><div className="order-summary">{loaderData.items.map((item, index) => <div className="order-line" key={`${item.sku_snapshot}-${index}`}><span>{item.title_snapshot} × {item.quantity}</span><strong>{money(item.line_total_minor, order.currency)}</strong></div>)}<div className="order-line order-total"><span>مجموع</span><strong>{money(order.total_minor, order.currency)}</strong></div></div><p className="muted">وضعیت: {order.payment_status === "paid" ? "پرداخت تأیید شده" : "در انتظار بررسی فروشگاه"}</p><p className="muted">روش پرداخت: {order.payment_method === "cod" ? "پرداخت هنگام تحویل" : "هماهنگی و پرداخت دستی"}</p><p className="muted">نشانی ثبت‌شده: {order.shipping_address}</p><Link className="button button-primary button-full" to="/shop">بازگشت به فروشگاه</Link><p className="creator">Created by Dr.Hamid</p></section></main>;
}
