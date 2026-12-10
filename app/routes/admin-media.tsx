import { Form } from "react-router";
import { createDatabase, queryRows, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedFormData } from "../../../../packages/security/src/forms";
import { requireExtensionActive } from "../../../../packages/platform/src/marketplace/guards";
import { detectDocumentMime, detectImageMime, MAX_DOCUMENT_BYTES, MAX_IMAGE_BYTES, safeUploadFilename } from "../../../../packages/platform/src/media/validation";

interface MediaRow extends Record<string, unknown> { id: string; filename: string; mime_type: string; byte_size: number; alt_text: string; visibility: string; created_at: number; }
interface MediaFileRow extends Record<string, unknown> { id: string; filename: string; mime_type: string; byte_size: number; visibility: string; created_at: number; }
function hex(bytes: Uint8Array): string { return [...bytes].map((v) => v.toString(16).padStart(2, "0")).join(""); }

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "author");
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.media-library");
    const search = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const [media, files] = await Promise.all([
      queryRows<MediaRow>(db, `SELECT id, filename, mime_type, byte_size, alt_text, visibility, created_at
        FROM media_assets WHERE site_id = ? AND status = 'active' AND (? = '' OR filename LIKE ? ESCAPE '\\' OR alt_text LIKE ? ESCAPE '\\') ORDER BY created_at DESC LIMIT 100`, [session.siteId, search, pattern, pattern]),
      queryRows<MediaFileRow>(db, "SELECT id, filename, mime_type, byte_size, visibility, created_at FROM media_files WHERE site_id = ? AND status = 'active' AND (? = '' OR filename LIKE ? ESCAPE '\\') ORDER BY created_at DESC LIMIT 100", [session.siteId, search, pattern]),
    ]);
    return { media, files, search, csrfToken: readCookie(request, CSRF_COOKIE) ?? "", storageReady: Boolean(env.MEDIA_BUCKET) };
  } finally { db.close(); }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "author");
  const form = await readBoundedFormData(request, MAX_DOCUMENT_BYTES + 64 * 1024);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const operation = String(form.get("operation") ?? "upload");
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.media-library");
    if (operation === "metadata") {
      requireMinimumRole(session, "editor");
      const assetId = String(form.get("assetId") ?? "");
      const alt = String(form.get("altText") ?? "").trim();
      const visibility = String(form.get("visibility") ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(assetId) || alt.length > 180 || !["public", "private"].includes(visibility)) return { error: "اطلاعات رسانه معتبر نیست." };
      const asset = await queryOne<MediaRow & { object_key: string }>(db, "SELECT id, object_key, filename, mime_type, byte_size, alt_text, visibility, created_at FROM media_assets WHERE id = ? AND site_id = ? AND status = 'active'", [assetId, session.siteId]);
      if (!asset) return { error: "رسانه پیدا نشد." };
      if (visibility === "private" && asset.visibility !== "private") {
        const used = await queryOne<{ count: number | string }>(db, `SELECT (SELECT COUNT(*) FROM store_products WHERE site_id = ? AND image_asset_id = ?) + (SELECT COUNT(*) FROM page_documents WHERE site_id = ? AND document_json LIKE '%' || ? || '%') AS count`, [session.siteId, assetId, session.siteId, assetId]);
        if (Number(used?.count ?? 0) > 0) return { error: "این تصویر در محتوای عمومی استفاده شده است؛ ابتدا ارجاع‌ها را حذف کنید یا سطح دسترسی را عمومی نگه دارید." };
      }
      const now = Date.now();
      await db.batch([
        { sql: "UPDATE media_assets SET alt_text = ?, visibility = ?, updated_at = ? WHERE id = ? AND site_id = ?", args: [alt, visibility, now, assetId, session.siteId] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'media.metadata.updated', 'media', ?, ?, ?)", args: [crypto.randomUUID(), session.userId, assetId, JSON.stringify({ visibility, altLength: alt.length }), now] },
      ], "immediate");
      return Response.redirect(new URL("/admin/media", request.url), 303);
    }
    if (operation === "delete-file") {
      requireMinimumRole(session, "administrator");
      const fileId = String(form.get("fileId") ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(fileId) || !env.MEDIA_BUCKET) return { error: "شناسه فایل یا فضای ذخیره‌سازی معتبر نیست." };
      const file = await queryOne<MediaFileRow & { object_key: string }>(db, "SELECT id, object_key, filename, mime_type, byte_size, visibility, created_at FROM media_files WHERE id = ? AND site_id = ? AND status = 'active'", [fileId, session.siteId]);
      if (!file) return { error: "فایل پیدا نشد." };
      await db.execute({ sql: "UPDATE media_files SET status = 'deleting', updated_at = ? WHERE id = ? AND site_id = ? AND status = 'active'", args: [Date.now(), fileId, session.siteId] });
      try {
        await env.MEDIA_BUCKET.delete(file.object_key);
        await db.batch([
          { sql: "DELETE FROM media_files WHERE id = ? AND site_id = ? AND status = 'deleting'", args: [fileId, session.siteId] },
          { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'media.file.deleted', 'media-file', ?, '{}', ?)", args: [crypto.randomUUID(), session.userId, fileId, Date.now()] },
        ], "immediate");
      } catch {
        await db.execute({ sql: "UPDATE media_files SET status = 'active', updated_at = ? WHERE id = ? AND site_id = ?", args: [Date.now(), fileId, session.siteId] });
        return { error: "حذف فایل از فضای ذخیره‌سازی انجام نشد." };
      }
      return Response.redirect(new URL("/admin/media", request.url), 303);
    }
    if (operation === "upload-file") {
      if (!env.MEDIA_BUCKET) return { error: "Binding فضای ذخیره‌سازی R2 با نام MEDIA_BUCKET تنظیم نشده است." };
      const file = form.get("document");
      if (!(file instanceof File) || file.size < 1 || file.size > MAX_DOCUMENT_BYTES) return { error: "یک فایل PDF، TXT یا CSV با حجم حداکثر ۱۲ مگابایت انتخاب کنید." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const detected = detectDocumentMime(bytes, file.type, file.name);
      if (!detected) return { error: "محتوای فایل با نوع مجاز PDF، TXT یا CSV مطابقت ندارد." };
      const visibility = String(form.get("visibility") ?? "private");
      if (visibility !== "public" && visibility !== "private") return { error: "سطح دسترسی فایل معتبر نیست." };
      const fileId = crypto.randomUUID();
      const filename = safeUploadFilename(file.name, "image");
      const objectKey = `${session.siteId}/files/${fileId}/${filename}`;
      const digest = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
      await env.MEDIA_BUCKET.put(objectKey, bytes, { httpMetadata: { contentType: detected, cacheControl: visibility === "public" ? "public, max-age=300" : "private, no-store" }, customMetadata: { siteId: session.siteId, fileId, sha256: digest } });
      const now = Date.now();
      try {
        await db.batch([
          { sql: "INSERT INTO media_files (id, site_id, object_key, filename, mime_type, byte_size, sha256, visibility, status, uploaded_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)", args: [fileId, session.siteId, objectKey, filename, detected, bytes.byteLength, digest, visibility, session.userId, now, now] },
          { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'media.file.uploaded', 'media-file', ?, ?, ?)", args: [crypto.randomUUID(), session.userId, fileId, JSON.stringify({ mimeType: detected, byteSize: bytes.byteLength, visibility }), now] },
        ], "immediate");
      } catch (error) { await env.MEDIA_BUCKET.delete(objectKey); throw error; }
      return Response.redirect(new URL("/admin/media", request.url), 303);
    }
    if (operation === "delete") {
      requireMinimumRole(session, "administrator");
      const assetId = String(form.get("assetId") ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(assetId) || !env.MEDIA_BUCKET) return { error: "شناسه رسانه یا فضای ذخیره‌سازی معتبر نیست." };
      const asset = await queryOne<MediaRow & { object_key: string }>(db, "SELECT id, object_key, filename, mime_type, byte_size, alt_text, visibility, created_at FROM media_assets WHERE id = ? AND site_id = ? AND status = 'active'", [assetId, session.siteId]);
      if (!asset) return { error: "رسانه پیدا نشد." };
      const used = await queryOne<{ count: number | string }>(db, `SELECT
        (SELECT COUNT(*) FROM store_products WHERE site_id = ? AND image_asset_id = ?) +
        (SELECT COUNT(*) FROM page_documents WHERE site_id = ? AND document_json LIKE '%' || ? || '%') AS count`, [session.siteId, assetId, session.siteId, assetId]);
      if (Number(used?.count ?? 0) > 0) return { error: "این فایل در محصول یا صفحه استفاده شده است؛ ابتدا ارجاع آن را بردارید." };
      await db.execute({ sql: "UPDATE media_assets SET status = 'deleting', updated_at = ? WHERE id = ? AND site_id = ? AND status = 'active'", args: [Date.now(), assetId, session.siteId] });
      try {
        await env.MEDIA_BUCKET.delete(asset.object_key);
        await db.batch([
          { sql: "DELETE FROM media_assets WHERE id = ? AND site_id = ? AND status = 'deleting'", args: [assetId, session.siteId] },
          { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'media.deleted', 'media', ?, '{}', ?)", args: [crypto.randomUUID(), session.userId, assetId, Date.now()] },
        ], "immediate");
      } catch {
        await db.execute({ sql: "UPDATE media_assets SET status = 'active', updated_at = ? WHERE id = ? AND site_id = ?", args: [Date.now(), assetId, session.siteId] });
        return { error: "حذف فایل از فضای ذخیره‌سازی انجام نشد." };
      }
      return Response.redirect(new URL("/admin/media", request.url), 303);
    }
    if (!env.MEDIA_BUCKET) return { error: "Binding فضای ذخیره‌سازی R2 با نام MEDIA_BUCKET تنظیم نشده است." };
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > MAX_IMAGE_BYTES) return { error: "یک تصویر معتبر با حجم حداکثر ۸ مگابایت انتخاب کنید." };
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detected = detectImageMime(bytes);
    if (!detected || detected !== file.type) return { error: "نوع فایل با محتوای واقعی تصویر مطابقت ندارد. فقط JPEG، PNG، GIF و WebP مجاز است." };
    const alt = String(form.get("altText") ?? "").trim();
    if (alt.length > 180) return { error: "متن جایگزین حداکثر ۱۸۰ نویسه است." };
    const visibility = String(form.get("visibility") ?? "public");
    if (visibility !== "public" && visibility !== "private") return { error: "سطح دسترسی فایل معتبر نیست." };
    const assetId = crypto.randomUUID();
    const filename = safeUploadFilename(file.name, "image");
    const objectKey = `${session.siteId}/${assetId}/${filename}`;
    const digest = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
    await env.MEDIA_BUCKET.put(objectKey, buffer, {
      httpMetadata: { contentType: detected, cacheControl: visibility === "public" ? "public, max-age=3600" : "private, no-store" },
      customMetadata: { siteId: session.siteId, assetId, sha256: digest },
    });
    const now = Date.now();
    try {
      await db.batch([
        { sql: `INSERT INTO media_assets (id, site_id, object_key, filename, mime_type, byte_size, sha256, alt_text, visibility, status, uploaded_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
          args: [assetId, session.siteId, objectKey, filename, detected, bytes.byteLength, digest, alt, visibility, session.userId, now, now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'media.uploaded', 'media', ?, ?, ?)", args: [crypto.randomUUID(), session.userId, assetId, JSON.stringify({ mimeType: detected, byteSize: bytes.byteLength, visibility }), now] },
      ], "immediate");
    } catch (error) {
      await env.MEDIA_BUCKET.delete(objectKey);
      throw error;
    }
    return Response.redirect(new URL("/admin/media", request.url), 303);
  } catch (error) {
    if (error instanceof Response) throw error;
    return { error: error instanceof Error ? error.message.slice(0, 220) : "آپلود فایل انجام نشد." };
  } finally { db.close(); }
}

export default function AdminMedia({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">MEDIA LIBRARY</span><h1>کتابخانه رسانه</h1><p className="muted">مدیریت تصاویر با فضای ذخیره‌سازی مستقل R2</p></div></div>
    {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
    {!loaderData.storageReady && <div className="notice notice-error">Binding با نام MEDIA_BUCKET روی Worker تنظیم نشده است.</div>}
    <section className="panel"><h2>آپلود تصویر جدید</h2><Form method="post" encType="multipart/form-data" className="form-stack"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><label>فایل تصویر<input type="file" name="file" accept="image/jpeg,image/png,image/gif,image/webp" required/></label><label>متن جایگزین<input name="altText" maxLength={180} placeholder="توضیح تصویر برای دسترس‌پذیری"/></label><label>دسترسی<select name="visibility"><option value="public">عمومی — قابل نمایش در صفحات</option><option value="private">خصوصی — فقط اعضای مجاز</option></select></label><button className="button button-primary" disabled={!loaderData.storageReady}>آپلود در R2</button><small className="muted">حداکثر ۸ مگابایت؛ فقط JPEG، PNG، GIF و WebP. SVG و HTML پذیرفته نمی‌شود.</small></Form></section>
    <section className="panel"><h2>بارگذاری فایل مستندات</h2><Form method="post" encType="multipart/form-data" className="form-stack"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="upload-file"/><label>فایل PDF، TXT یا CSV<input type="file" name="document" accept="application/pdf,text/plain,text/csv" required/></label><label>دسترسی<select name="visibility"><option value="private">خصوصی</option><option value="public">عمومی</option></select></label><button className="button button-secondary" disabled={!loaderData.storageReady}>ذخیره فایل در R2</button><small className="muted">حداکثر ۱۲ مگابایت. HTML، SVG، JavaScript و فایل اجرایی پذیرفته نمی‌شوند.</small></Form></section>
    <section className="panel list-panel media-list-panel"><div className="section-title"><h2>فایل‌های تصویری</h2><span className="count-pill">{loaderData.media.length}</span></div>
      <Form method="get" className="media-search"><input name="q" defaultValue={loaderData.search} placeholder="جستجو در نام فایل و متن جایگزین"/><button className="button button-secondary" type="submit">جستجو</button></Form>
      {loaderData.media.length === 0 ? <p className="empty-state">هنوز فایلی بارگذاری نشده است.</p> : <div className="media-grid">{loaderData.media.map((asset) => <article className="media-card" key={asset.id}><img src={`/media/${asset.id}`} alt={asset.alt_text || asset.filename} loading="lazy"/><div className="media-card-body"><strong>{asset.filename}</strong><small>{(asset.byte_size / 1024).toFixed(1)} KB · {asset.visibility === "public" ? "عمومی" : "خصوصی"}</small><code>{asset.id}</code><details><summary className="mini-action">ویرایش مشخصات</summary><div className="media-edit-popover"><Form method="post" encType="multipart/form-data" className="form-stack"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="metadata"/><input type="hidden" name="assetId" value={asset.id}/><label>متن جایگزین<input name="altText" maxLength={180} defaultValue={asset.alt_text}/></label><label>سطح دسترسی<select name="visibility" defaultValue={asset.visibility}><option value="public">عمومی</option><option value="private">خصوصی</option></select></label><button className="button button-secondary" type="submit">ذخیره</button></Form></div></details><Form method="post" encType="multipart/form-data"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="delete"/><input type="hidden" name="assetId" value={asset.id}/><button className="mini-action danger-action" type="submit">حذف رسانه</button></Form></div></article>)}</div>}
    </section>
    <section className="panel list-panel"><div className="section-title"><h2>فایل‌های مستندات</h2><span className="count-pill">{loaderData.files.length}</span></div>{loaderData.files.length === 0 ? <p className="empty-state">هنوز فایل مستندی بارگذاری نشده است.</p> : <div className="table-wrap"><table><thead><tr><th>نام فایل</th><th>نوع</th><th>حجم</th><th>دسترسی</th><th>عملیات</th></tr></thead><tbody>{loaderData.files.map((file) => <tr key={file.id}><td><strong>{file.filename}</strong><small className="table-slug">{file.id}</small></td><td>{file.mime_type}</td><td>{(file.byte_size / 1024).toFixed(1)} KB</td><td>{file.visibility === "public" ? "عمومی" : "خصوصی"}</td><td><div className="row-actions"><a className="mini-action" href={`/file/${file.id}`}>دریافت</a><Form method="post" encType="multipart/form-data"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="delete-file"/><input type="hidden" name="fileId" value={file.id}/><button className="mini-action danger-action" type="submit">حذف</button></Form></div></td></tr>)}</tbody></table></div>}</section>
    <p className="creator">Created by Dr.Hamid · Private R2 object storage</p>
  </>;
}
