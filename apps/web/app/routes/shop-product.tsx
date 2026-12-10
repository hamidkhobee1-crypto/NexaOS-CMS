import { Form, Link } from "react-router";
import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";
interface Product extends Record<string, unknown> { id: string; slug: string; title: string; description: string; price_minor: number; currency: string; image_asset_id: string | null; stock_quantity: number | null; }
function money(value: number, currency: string): string { return formatMinorAmount(value, currency); }
export async function loader({ request, params, context }: { request: Request; params: { slug?: string }; context: unknown }) {
  const slug = params.slug ?? "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Response("محصول پیدا نشد.", { status: 404 });
  const db = await createDatabase(getRuntimeEnv(context));
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname);
    if (!site) throw new Response("محصول پیدا نشد.", { status: 404 });
    const extension = await queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", [site.id]);
    if (extension?.status !== "active") throw new Response("فروشگاه غیرفعال است.", { status: 404 });
    const theme = await resolveActiveTheme(db, site.id);
    const product = await queryOne<Product>(db, `SELECT id, slug, title, description, price_minor, currency, image_asset_id, stock_quantity FROM store_products WHERE site_id = ? AND slug = ? AND status = 'published' LIMIT 1`, [site.id, slug]);
    if (!product) throw new Response("محصول پیدا نشد.", { status: 404 });
    return { siteName: site.name, product, theme };
  } finally { db.close(); }
}
export default function ShopProduct({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const product = loaderData.product;
  return <main className={`public-shell theme-${loaderData.theme}`} data-theme={loaderData.theme}><header className="topbar container"><Link className="brand" to="/shop"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><nav className="public-nav"><Link className="button button-quiet" to="/shop">بازگشت به فروشگاه</Link><Link className="button button-primary" to="/cart">سبد خرید</Link></nav></header><article className="container product-detail">{product.image_asset_id ? <img className="product-detail-image" src={`/media/${product.image_asset_id}`} alt={product.title}/> : <div className="product-detail-placeholder">N</div>}<div><span className="eyebrow">PRODUCT DETAILS</span><h1>{product.title}</h1><p className="product-description">{product.description}</p><strong className="product-price">{money(product.price_minor, product.currency)}</strong><p className="muted">{product.stock_quantity === null ? "موجودی نامحدود" : `موجودی فعلی: ${product.stock_quantity}`}</p>{product.stock_quantity !== 0 ? <Form method="post" action="/cart" className="product-add-form"><input type="hidden" name="operation" value="add"/><input type="hidden" name="productId" value={product.id}/><label>تعداد<input type="number" name="quantity" min="1" max={Math.min(99, product.stock_quantity ?? 99)} defaultValue="1"/></label><button className="button button-primary" type="submit">افزودن به سبد خرید</button></Form> : <span className="status status-draft">اتمام موجودی</span>}</div></article><footer className="site-footer container"><span>{loaderData.siteName}</span><strong>Created by Dr.Hamid</strong></footer></main>;
}
