import { Form, Link, redirect } from "react-router";
import { createDatabase, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { hmacDigest, randomToken, constantTimeStringEqual } from "../../../../packages/security/src/crypto";
import { assertSameOrigin } from "../../../../packages/security/src/http";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { cartFingerprint, clearCartCookie, readSignedCart } from "../../../../packages/platform/src/commerce/cart";
import { createOrderAccessCookie } from "../../../../packages/platform/src/commerce/order-access";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";

interface Product extends Record<string, unknown> {
  id: string;
  sku: string;
  title: string;
  price_minor: number;
  currency: string;
  stock_quantity: number | null;
  status: string;
}
interface CheckoutLine {
  productId: string;
  quantity: number;
  product: Product;
}
interface CheckoutLoaderData {
  siteName: string;
  lines: CheckoutLine[];
  total: number;
  currency: string;
  checkoutToken: string;
}

async function makeCheckoutToken(siteId: string, fingerprint: string, envSecret: string): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + 900;
  const nonce = randomToken(24);
  const signature = await hmacDigest(envSecret, `checkout:${siteId}:${expires}:${nonce}:${fingerprint}`);
  return `${expires}.${nonce}.${signature}`;
}

async function verifyCheckoutToken(token: string, siteId: string, fingerprint: string, envSecret: string): Promise<string> {
  const [expiresText, nonce, signature, extra] = token.split(".");
  const expires = Number(expiresText);
  const now = Math.floor(Date.now() / 1000);
  if (extra !== undefined || !Number.isSafeInteger(expires) || expires < now || expires > now + 901 || !/^[A-Za-z0-9_-]{20,80}$/.test(nonce ?? "")) {
    throw new Response("فرم سفارش منقضی شده است؛ صفحه را تازه‌سازی کنید.", { status: 403 });
  }
  const expected = await hmacDigest(envSecret, `checkout:${siteId}:${expires}:${nonce}:${fingerprint}`);
  if (!constantTimeStringEqual(expected, signature ?? "")) throw new Response("اعتبار فرم سفارش صحیح نیست.", { status: 403 });
  return nonce;
}

function money(value: number, currency: string): string {
  return formatMinorAmount(value, currency);
}

export async function loader({ request, context }: { request: Request; context: unknown }): Promise<CheckoutLoaderData | Response> {
  const env = getRuntimeEnv(context);
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname);
    if (!site) throw new Response("سایت پیدا نشد.", { status: 404 });
    const cart = await readSignedCart(request, site.id, env.RATE_LIMIT_SECRET);
    if (!cart || cart.items.length === 0) return redirect("/cart");
    const ids = cart.items.map((item) => item.productId);
    const products = await queryRows<Product>(db, `SELECT id, sku, title, price_minor, currency, stock_quantity, status FROM store_products WHERE site_id = ? AND status = 'published' AND id IN (${ids.map(() => "?").join(",")})`, [site.id, ...ids]);
    if (products.length !== cart.items.length) return redirect("/cart");
    const byId = new Map(products.map((product) => [product.id, product]));
    const lines: CheckoutLine[] = cart.items.map((item) => ({ ...item, product: byId.get(item.productId)! }));
    if (lines.some((line) => line.product.stock_quantity !== null && line.product.stock_quantity < line.quantity)) return redirect("/cart");
    const currency = lines[0].product.currency;
    if (lines.some((line) => line.product.currency !== currency)) throw new Response("برای سفارش چندمحصولی، همه محصولات باید واحد پول یکسان داشته باشند.", { status: 409 });
    const total = lines.reduce((sum, line) => sum + line.product.price_minor * line.quantity, 0);
    if (!Number.isSafeInteger(total) || total > 9_999_999_999_99) throw new Response("مبلغ سفارش از حد مجاز بیشتر است.", { status: 400 });
    return {
      siteName: site.name,
      lines,
      total,
      currency,
      checkoutToken: await makeCheckoutToken(site.id, cartFingerprint(cart.items), env.RATE_LIMIT_SECRET),
    };
  } finally {
    db.close();
  }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  assertSameOrigin(request);
  const env = getRuntimeEnv(context);
  const form = await readBoundedUrlEncodedForm(request, 12_000);
  const checkoutToken = String(form.get("checkoutToken") ?? "");
  const customerName = String(form.get("customerName") ?? "").trim();
  const customerEmail = String(form.get("customerEmail") ?? "").trim().toLowerCase();
  const customerPhone = String(form.get("customerPhone") ?? "").trim();
  const shippingAddress = String(form.get("shippingAddress") ?? "").trim();
  const customerNote = String(form.get("customerNote") ?? "").trim();
  const paymentMethod = String(form.get("paymentMethod") ?? "manual");
  if (customerName.length < 2 || customerName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerEmail.length > 254 || customerPhone.length < 5 || customerPhone.length > 40 || shippingAddress.length < 5 || shippingAddress.length > 1500 || customerNote.length > 1000) {
    return { error: "اطلاعات تماس یا نشانی معتبر نیست." };
  }
  if (paymentMethod !== "manual" && paymentMethod !== "cod") return { error: "روش پرداخت معتبر نیست." };
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname);
    if (!site) return { error: "سایت پیدا نشد." };
    const cart = await readSignedCart(request, site.id, env.RATE_LIMIT_SECRET);
    if (!cart || cart.items.length === 0) return { error: "سبد خرید خالی یا نامعتبر است." };
    const idempotencyKey = await verifyCheckoutToken(checkoutToken, site.id, cartFingerprint(cart.items), env.RATE_LIMIT_SECRET);
    const extension = await db.execute({ sql: "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", args: [site.id] });
    if ((extension.rows[0] as { status?: string } | undefined)?.status !== "active") return { error: "فروشگاه فعال نیست." };
    const ids = cart.items.map((item) => item.productId);
    const products = await queryRows<Product>(db, `SELECT id, sku, title, price_minor, currency, stock_quantity, status FROM store_products WHERE site_id = ? AND status = 'published' AND id IN (${ids.map(() => "?").join(",")})`, [site.id, ...ids]);
    if (products.length !== cart.items.length) return { error: "یک یا چند محصول از فروشگاه حذف یا غیرفعال شده است؛ سبد خرید را اصلاح کنید." };
    const byId = new Map(products.map((product) => [product.id, product]));
    const lines: CheckoutLine[] = cart.items.map((item) => ({ ...item, product: byId.get(item.productId)! }));
    if (lines.some((line) => line.product.stock_quantity !== null && line.product.stock_quantity < line.quantity)) return { error: "موجودی یک یا چند محصول کافی نیست." };
    const currency = lines[0].product.currency;
    if (lines.some((line) => line.product.currency !== currency)) return { error: "برای سفارش چندمحصولی، همه محصولات باید واحد پول یکسان داشته باشند." };
    const subtotal = lines.reduce((sum, line) => sum + line.product.price_minor * line.quantity, 0);
    if (!Number.isSafeInteger(subtotal) || subtotal > 9_999_999_999_99) return { error: "مبلغ سفارش از حد مجاز بیشتر است." };
    const orderId = crypto.randomUUID();
    const orderAccess = await createOrderAccessCookie(orderId, env.RATE_LIMIT_SECRET);
    const accessHash = orderAccess.tokenHash;
    const now = Date.now();
    const orderNumber = `NX-${now.toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const statements = [
      {
        sql: `INSERT INTO store_orders (id, site_id, order_number, idempotency_key, access_token_hash, customer_name, customer_email, customer_phone, shipping_address, currency, subtotal_minor, total_minor, status, payment_method, payment_status, customer_note, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, 'pending', ?, ?, ?)`,
        args: [orderId, site.id, orderNumber, idempotencyKey, accessHash, customerName, customerEmail, customerPhone, shippingAddress, currency, subtotal, subtotal, paymentMethod, customerNote, now, now],
      },
      ...lines.map((line) => ({
        sql: "INSERT INTO store_order_items (id, site_id, order_id, product_id, sku_snapshot, title_snapshot, quantity, unit_price_minor, line_total_minor, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        args: [crypto.randomUUID(), site.id, orderId, line.product.id, line.product.sku, line.product.title, line.quantity, line.product.price_minor, line.product.price_minor * line.quantity, now],
      })),
      {
        sql: "INSERT INTO audit_events (id, action, target_type, target_id, details_json, created_at) VALUES (?, 'store.order.created', 'order', ?, ?, ?)",
        args: [crypto.randomUUID(), orderId, JSON.stringify({ siteId: site.id, lineCount: lines.length, paymentMethod }), now],
      },
    ];
    await db.batch(statements, "immediate");
    const headers = new Headers();
    headers.append("Set-Cookie", clearCartCookie());
    headers.append("Set-Cookie", orderAccess.cookie);
    return redirect(`/order/${orderId}`, { headers });
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof Error && /UNIQUE constraint failed: store_orders\.site_id, store_orders\.idempotency_key/.test(error.message)) {
      return { error: "این فرم سفارش قبلاً ارسال شده است. برای سفارش جدید، صفحه پرداخت را دوباره باز کنید." };
    }
    return { error: "ثبت سفارش انجام نشد. اطلاعات را بررسی و دوباره تلاش کنید." };
  } finally {
    db.close();
  }
}

export default function Checkout({ loaderData, actionData }: {
  loaderData: CheckoutLoaderData;
  actionData?: { error?: string };
}) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" to="/shop"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link>
        <span className="eyebrow">SECURE ORDER</span>
        <h1>تکمیل سفارش</h1>
        <div className="order-summary">
          {loaderData.lines.map((line) => (
            <div className="order-line" key={line.product.id}>
              <span>{line.product.title} × {line.quantity}</span>
              <strong>{money(line.product.price_minor * line.quantity, line.product.currency)}</strong>
            </div>
          ))}
          <div className="order-line order-total"><span>مجموع</span><strong>{money(loaderData.total, loaderData.currency)}</strong></div>
        </div>
        {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
        <Form method="post" className="form-stack">
          <input type="hidden" name="checkoutToken" value={loaderData.checkoutToken}/>
          <label>نام و نام خانوادگی<input name="customerName" required minLength={2} maxLength={120}/></label>
          <label>ایمیل<input name="customerEmail" type="email" required maxLength={254}/></label>
          <label>شماره تماس<input name="customerPhone" required minLength={5} maxLength={40}/></label>
          <label>نشانی تحویل<textarea name="shippingAddress" required minLength={5} maxLength={1500} rows={3}/></label>
          <label>روش پرداخت<select name="paymentMethod"><option value="manual">هماهنگی و پرداخت دستی</option><option value="cod">پرداخت هنگام تحویل</option></select></label>
          <label>توضیحات سفارش<textarea name="customerNote" rows={2} maxLength={1000}/></label>
          <div className="notice">قیمت‌ها و موجودی در لحظه ثبت سفارش از دیتابیس خوانده می‌شوند. پرداخت آنلاین در این نسخه فعال نیست و سفارش پس از ثبت توسط مدیر بررسی می‌شود.</div>
          <button className="button button-primary button-full" type="submit">ثبت سفارش</button>
        </Form>
        <p className="creator">Created by Dr.Hamid</p>
      </section>
    </main>
  );
}
