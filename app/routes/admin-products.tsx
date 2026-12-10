import { Form, Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { requireExtensionActive } from "../../../../packages/platform/src/marketplace/guards";
import { formatMinorAmount, minorAmountToInput, parseMoneyToMinor } from "../../../../packages/platform/src/commerce/money";

interface ProductRow extends Record<string, unknown> { id: string; sku: string; slug: string; title: string; description: string; price_minor: number; currency: string; stock_quantity: number | null; status: string; image_asset_id: string | null; }
interface MediaOption extends Record<string, unknown> { id: string; filename: string; }
function formatPrice(value: number, currency: string): string { return formatMinorAmount(value, currency); }
function ProductForm({ product, media, csrfToken, operation }: { product?: ProductRow; media: MediaOption[]; csrfToken: string; operation: "create" | "update" }) {
  return <Form method="post" className="form-stack"><input type="hidden" name="_csrf" value={csrfToken}/><input type="hidden" name="operation" value={operation}/>{product && <input type="hidden" name="productId" value={product.id}/>}<div className="field-row"><label>SKU<input name="sku" required maxLength={40} defaultValue={product?.sku ?? ""} placeholder="SKU-001"/></label><label>شناسه URL<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={product?.slug ?? ""} placeholder="sample-product"/></label></div><label>عنوان محصول<input name="title" required minLength={2} maxLength={160} defaultValue={product?.title ?? ""}/></label><label>توضیحات<textarea name="description" rows={4} maxLength={8000} defaultValue={product?.description ?? ""}/></label><div className="field-row"><label>قیمت<input name="price" required inputMode="decimal" placeholder="19.90" defaultValue={product ? minorAmountToInput(product.price_minor, product.currency) : ""}/></label><label>واحد پول<input name="currency" required defaultValue={product?.currency ?? "USD"} maxLength={3} pattern="[A-Z]{3}"/></label></div><div className="field-row"><label>موجودی<input name="stock" type="number" min="0" max="1000000000" placeholder="خالی = نامحدود" defaultValue={product?.stock_quantity ?? ""}/></label><label>تصویر محصول<select name="imageAssetId" defaultValue={product?.image_asset_id ?? ""}><option value="">بدون تصویر</option>{media.map((asset) => <option value={asset.id} key={asset.id}>{asset.filename}</option>)}</select></label></div><button className="button button-primary" type="submit">{operation === "create" ? "ذخیره پیش‌نویس محصول" : "ذخیره تغییرات محصول"}</button></Form>;
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context); const session = await requireUser(request, env); requireMinimumRole(session, "administrator");
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.commerce");
    const [products, media] = await Promise.all([
      queryRows<ProductRow>(db, "SELECT id, sku, slug, title, description, price_minor, currency, stock_quantity, status, image_asset_id FROM store_products WHERE site_id = ? ORDER BY updated_at DESC LIMIT 200", [session.siteId]),
      queryRows<MediaOption>(db, "SELECT id, filename FROM media_assets WHERE site_id = ? AND status = 'active' AND visibility = 'public' ORDER BY created_at DESC LIMIT 100", [session.siteId]),
    ]);
    return { products, media, enabled: true, csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
  } finally { db.close(); }
}
export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context); const session = await requireUser(request, env); requireMinimumRole(session, "administrator");
  const form = await readBoundedUrlEncodedForm(request, 20_000); await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const operation = String(form.get("operation") ?? "create"); const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.commerce");
    if (operation === "publish" || operation === "archive") {
      const productId = String(form.get("productId") ?? ""); if (!/^[0-9a-f-]{36}$/i.test(productId)) return { error: "شناسه محصول معتبر نیست." };
      const result = await db.execute({ sql: "UPDATE store_products SET status = ?, updated_at = ? WHERE id = ? AND site_id = ?", args: [operation === "publish" ? "published" : "archived", Date.now(), productId, session.siteId] });
      if (!result.rowsAffected) return { error: "محصول پیدا نشد." };
      return Response.redirect(new URL("/admin/store", request.url), 303);
    }
    if (operation !== "create" && operation !== "update") return { error: "عملیات محصول معتبر نیست." };
    const productId = String(form.get("productId") ?? "");
    if (operation === "update" && !/^[0-9a-f-]{36}$/i.test(productId)) return { error: "شناسه محصول معتبر نیست." };
    const sku = String(form.get("sku") ?? "").trim().toUpperCase(); const slug = String(form.get("slug") ?? "").trim().toLowerCase();
    const title = String(form.get("title") ?? "").trim(); const description = String(form.get("description") ?? "").trim();
    const currency = String(form.get("currency") ?? "USD").trim().toUpperCase();
    let priceMinor: number | null = null;
    try { priceMinor = parseMoneyToMinor(String(form.get("price") ?? ""), currency); } catch { priceMinor = null; }
    const stockRaw = String(form.get("stock") ?? "").trim(); const stock = stockRaw === "" ? null : Number(stockRaw);
    const imageAssetId = String(form.get("imageAssetId") ?? "").trim();
    if (!/^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(sku)) return { error: "SKU باید ۲ تا ۴۰ نویسه معتبر داشته باشد." };
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return { error: "شناسه URL معتبر نیست." };
    if (title.length < 2 || title.length > 160 || description.length > 8000) return { error: "عنوان یا توضیحات محصول معتبر نیست." };
    if (priceMinor === null || !/^[A-Z]{3}$/.test(currency)) return { error: "قیمت یا واحد پول معتبر نیست." };
    if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000_000)) return { error: "موجودی باید عدد صحیح نامنفی باشد." };
    if (imageAssetId && !/^[0-9a-f-]{36}$/i.test(imageAssetId)) return { error: "شناسه تصویر معتبر نیست." };
    if (imageAssetId) {
      const asset = await queryOne<{ id: string }>(db, "SELECT id FROM media_assets WHERE id = ? AND site_id = ? AND status = 'active' AND visibility = 'public'", [imageAssetId, session.siteId]);
      if (!asset) return { error: "تصویر انتخاب‌شده در کتابخانه رسانه این سایت موجود نیست." };
    }
    const now = Date.now();
    if (operation === "create") {
      const id = crypto.randomUUID();
      await db.batch([
        { sql: "INSERT INTO store_products (id, site_id, sku, slug, title, description, price_minor, currency, stock_quantity, image_asset_id, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)", args: [id, session.siteId, sku, slug, title, description, priceMinor, currency, stock, imageAssetId || null, session.userId, now, now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'product.created', 'product', ?, '{}', ?)", args: [crypto.randomUUID(), session.userId, id, now] },
      ], "immediate");
    } else {
      const result = await db.batch([
        { sql: "UPDATE store_products SET sku = ?, slug = ?, title = ?, description = ?, price_minor = ?, currency = ?, stock_quantity = ?, image_asset_id = ?, updated_at = ? WHERE id = ? AND site_id = ?", args: [sku, slug, title, description, priceMinor, currency, stock, imageAssetId || null, now, productId, session.siteId] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
                SELECT ?, ?, 'product.updated', 'product', ?, '{}', ? WHERE changes() = 1`, args: [crypto.randomUUID(), session.userId, productId, now] },
      ], "immediate");
      if (result[0].rowsAffected !== 1 || result[1].rowsAffected !== 1) return { error: "محصول پیدا نشد یا هم‌زمان تغییر کرده است." };
    }
    return Response.redirect(new URL("/admin/store", request.url), 303);
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof Error && /UNIQUE constraint failed/.test(error.message)) return { error: "SKU یا شناسه URL قبلاً استفاده شده است." };
    return { error: error instanceof Error ? error.message.slice(0, 220) : "ذخیره محصول انجام نشد." };
  } finally { db.close(); }
}
export default function AdminProducts({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">COMMERCE</span><h1>محصولات فروشگاه</h1><p className="muted">مدیریت کاتالوگ، قیمت و موجودی</p></div><Link className="button button-secondary" to="/shop" target="_blank" rel="noopener noreferrer">مشاهده فروشگاه</Link></div>
    {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
    <section className="panel"><h2>افزودن محصول</h2><ProductForm media={loaderData.media} csrfToken={loaderData.csrfToken} operation="create"/></section>
    <section className="panel list-panel"><div className="section-title"><h2>کاتالوگ محصولات</h2><span className="count-pill">{loaderData.products.length}</span></div>{loaderData.products.length === 0 ? <p className="empty-state">هنوز محصولی ثبت نشده است.</p> : <div className="table-wrap"><table><thead><tr><th>محصول</th><th>قیمت</th><th>موجودی</th><th>وضعیت</th><th>ویرایش/انتشار</th></tr></thead><tbody>{loaderData.products.map((product) => <tr key={product.id}><td><strong>{product.title}</strong><small className="table-slug">{product.sku} · /shop/{product.slug}</small></td><td>{formatPrice(product.price_minor, product.currency)}</td><td>{product.stock_quantity === null ? "نامحدود" : product.stock_quantity}</td><td>{product.status}</td><td><div className="product-actions"><details><summary className="mini-action">ویرایش</summary><div className="product-edit-popover"><ProductForm product={product} media={loaderData.media} csrfToken={loaderData.csrfToken} operation="update"/></div></details><Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="productId" value={product.id}/><input type="hidden" name="operation" value={product.status === "published" ? "archive" : "publish"}/><button className="mini-action" type="submit">{product.status === "published" ? "بایگانی" : "انتشار"}</button></Form></div></td></tr>)}</tbody></table></div>}</section>
  </>;
}
