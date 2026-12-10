import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { formatMinorAmount } from "../../../../packages/platform/src/commerce/money";
interface ProductCard extends Record<string, unknown> { id: string; slug: string; title: string; description: string; price_minor: number; currency: string; image_asset_id: string | null; stock_quantity: number | null; }
function money(value: number, currency: string): string { return formatMinorAmount(value, currency); }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname);
    if (!site) throw new Response("فروشگاه پیدا نشد.", { status: 404 });
    const extension = await queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", [site.id]);
    const theme = await resolveActiveTheme(db, site.id);
    if (extension?.status !== "active") return { siteName: site.name, enabled: false, theme, products: [] as ProductCard[] };
    const products = await queryRows<ProductCard>(db, `SELECT id, slug, title, description, price_minor, currency, image_asset_id, stock_quantity
      FROM store_products WHERE site_id = ? AND status = 'published' ORDER BY updated_at DESC LIMIT 100`, [site.id]);
    return { siteName: site.name, enabled: true, theme, products };
  } finally { db.close(); }
}
export default function Shop({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return <main className={`public-shell theme-${loaderData.theme}`} data-theme={loaderData.theme}><header className="topbar container"><Link className="brand" to="/"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><nav className="public-nav"><Link className="button button-quiet" to="/">صفحه اصلی</Link><Link className="button button-primary" to="/cart">سبد خرید</Link></nav></header><section className="container store-shell"><div className="page-heading"><div><span className="eyebrow">ONLINE STORE</span><h1>فروشگاه</h1><p className="muted">محصولات این وب‌سایت</p></div></div>{!loaderData.enabled ? <div className="notice notice-error">فروشگاه هنوز توسط مدیر فعال نشده است.</div> : loaderData.products.length === 0 ? <p className="empty-state">در حال حاضر محصولی برای نمایش وجود ندارد.</p> : <div className="store-grid">{loaderData.products.map((product) => <article className="store-card" key={product.id}>{product.image_asset_id ? <img src={`/media/${product.image_asset_id}`} alt={product.title} loading="lazy"/> : <div className="store-placeholder">N</div>}<div className="store-card-body"><h2>{product.title}</h2><p>{product.description.slice(0, 120)}</p><strong>{money(product.price_minor, product.currency)}</strong><span className="muted">{product.stock_quantity === null ? "موجودی نامحدود" : product.stock_quantity > 0 ? `موجودی: ${product.stock_quantity}` : "اتمام موجودی"}</span><Link className="button button-primary" to={`/shop/${product.slug}`} aria-disabled={product.stock_quantity === 0}>مشاهده و سفارش</Link></div></article>)}</div>}<p className="creator">Created by Dr.Hamid</p></section></main>;
}
