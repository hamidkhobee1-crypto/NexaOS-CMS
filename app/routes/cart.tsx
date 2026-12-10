import { Form, Link, redirect } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { assertSameOrigin } from "../../../../packages/security/src/http";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { createCartCookie, readSignedCart, clearCartCookie, type CartItem, MAX_CART_LINES, MAX_CART_QUANTITY } from "../../../../packages/platform/src/commerce/cart";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";
interface Product extends Record<string, unknown> { id: string; slug: string; title: string; price_minor: number; currency: string; stock_quantity: number | null; image_asset_id: string | null; status: string; }
function money(value: number, currency: string): string { return formatMinorAmount(value, currency); }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context); const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname); if (!site) throw new Response("سایت پیدا نشد.", { status: 404 });
    const cart = await readSignedCart(request, site.id, env.RATE_LIMIT_SECRET);
    if (!cart) throw new Response("سبد خرید معتبر نیست؛ کوکی‌های سایت را پاک و دوباره تلاش کنید.", { status: 400 });
    const ids = cart.items.map((item) => item.productId);
    const products = ids.length ? await queryRows<Product>(db, `SELECT id, slug, title, price_minor, currency, stock_quantity, image_asset_id, status FROM store_products WHERE site_id = ? AND status = 'published' AND id IN (${ids.map(() => "?").join(",")})`, [site.id, ...ids]) : [];
    const byId = new Map(products.map((product) => [product.id, product]));
    const lines = cart.items.map((item) => ({ ...item, product: byId.get(item.productId) ?? null }));
    const availableLines = lines.filter((line) => line.product !== null);
    const currency = availableLines[0]?.product?.currency ?? "USD";
    const total = availableLines.reduce((sum, line) => sum + (line.product?.price_minor ?? 0) * line.quantity, 0);
    const invalidItems = lines.filter((line) => !line.product || (line.product.stock_quantity !== null && line.product.stock_quantity < line.quantity)).length;
    return { siteName: site.name, lines, currency, total, invalidItems };
  } finally { db.close(); }
}
export async function action({ request, context }: { request: Request; context: unknown }) {
  assertSameOrigin(request);
  const env = getRuntimeEnv(context); const form = await readBoundedUrlEncodedForm(request, 4_096);
  const operation = String(form.get("operation") ?? "");
  const productId = String(form.get("productId") ?? "");
  const quantity = Number(form.get("quantity"));
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname); if (!site) throw new Response("سایت پیدا نشد.", { status: 404 });
    const cart = await readSignedCart(request, site.id, env.RATE_LIMIT_SECRET);
    if (!cart) throw new Response("سبد خرید معتبر نیست؛ کوکی‌های سایت را پاک و دوباره تلاش کنید.", { status: 400 });
    let items: CartItem[] = [...cart.items];
    if (operation === "clear") items = [];
    else {
      if (!/^[0-9a-f-]{36}$/i.test(productId)) return { error: "محصول معتبر نیست." };
      const index = items.findIndex((item) => item.productId === productId);
      if (operation === "remove") {
        if (index >= 0) items.splice(index, 1);
      } else if (operation === "add" || operation === "update") {
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) return { error: "تعداد باید بین ۱ تا ۹۹ باشد." };
        const product = await queryOne<Product>(db, "SELECT id, slug, title, price_minor, currency, stock_quantity, image_asset_id, status FROM store_products WHERE id = ? AND site_id = ? AND status = 'published'", [productId, site.id]);
        if (!product || product.stock_quantity === 0) return { error: "محصول موجود نیست." };
        if (product.stock_quantity !== null && quantity > product.stock_quantity) return { error: "تعداد درخواستی از موجودی بیشتر است." };
        if (operation === "add" && index >= 0) {
          const next = items[index].quantity + quantity;
          if (next > MAX_CART_QUANTITY || (product.stock_quantity !== null && next > product.stock_quantity)) return { error: "تعداد سبد خرید از سقف موجودی یا تعداد مجاز بیشتر می‌شود." };
          items[index] = { productId, quantity: next };
        } else if (index >= 0) items[index] = { productId, quantity };
        else {
          if (items.length >= MAX_CART_LINES) return { error: "سبد خرید حداکثر ۲۰ محصول متفاوت می‌پذیرد." };
          items.push({ productId, quantity });
        }
      } else return { error: "عملیات سبد خرید معتبر نیست." };
    }
    const cookie = items.length ? await createCartCookie({ version: 1, siteId: site.id, expiresAt: Date.now(), items }, env.RATE_LIMIT_SECRET) : clearCartCookie();
    return redirect("/cart", { headers: { "Set-Cookie": cookie } });
  } finally { db.close(); }
}
export default function Cart({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <main className="public-shell"><header className="topbar container"><Link className="brand" to="/shop"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><Link className="button button-quiet" to="/shop">ادامه خرید</Link></header><section className="container cart-shell"><div className="page-heading"><div><span className="eyebrow">SHOPPING CART</span><h1>سبد خرید</h1><p className="muted">قیمت و موجودی قبل از ثبت سفارش مجدداً در سرور بررسی می‌شود.</p></div></div>{actionData?.error && <div className="notice notice-error">{actionData.error}</div>}{loaderData.lines.length === 0 ? <section className="panel empty-state">سبد خرید خالی است.<p><Link className="button button-primary" to="/shop">مشاهده محصولات</Link></p></section> : <><section className="panel cart-lines">{loaderData.lines.map((line) => <article className="cart-line" key={line.productId}>{line.product?.image_asset_id ? <img src={`/media/${line.product.image_asset_id}`} alt={line.product.title}/> : <div className="store-placeholder">N</div>}<div className="cart-line-main">{line.product ? <><strong>{line.product.title}</strong><span>{money(line.product.price_minor, line.product.currency)}</span>{line.product.stock_quantity !== null && line.product.stock_quantity < line.quantity && <span className="notice notice-error">موجودی کافی نیست.</span>}</> : <strong>این محصول دیگر در فروشگاه موجود نیست.</strong>}<Form method="post" className="cart-line-actions"><input type="hidden" name="productId" value={line.productId}/><input type="hidden" name="operation" value="update"/><input type="number" name="quantity" min="1" max="99" defaultValue={line.quantity}/><button className="mini-action" type="submit">به‌روزرسانی</button></Form></div><div className="cart-line-end">{line.product && <strong>{money(line.product.price_minor * line.quantity, line.product.currency)}</strong>}<Form method="post"><input type="hidden" name="productId" value={line.productId}/><input type="hidden" name="operation" value="remove"/><button className="mini-action danger-action" type="submit">حذف</button></Form></div></article>)}</section><section className="panel cart-summary"><div className="order-line"><span>جمع کل</span><strong>{money(loaderData.total, loaderData.currency)}</strong></div>{loaderData.invalidItems > 0 ? <div className="notice notice-error">ابتدا محصولات ناموجود یا تعدادهای بیش از موجودی را اصلاح کنید.</div> : <Link className="button button-primary button-full" to="/checkout">ادامه و ثبت سفارش</Link>}<Form method="post"><input type="hidden" name="operation" value="clear"/><button className="mini-action danger-action" type="submit">خالی‌کردن سبد</button></Form></section></>}<p className="creator">Created by Dr.Hamid</p></section></main>;
}
