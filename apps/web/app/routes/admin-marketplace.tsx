import { Form } from "react-router";
import { createDatabase, queryRows, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedFormData } from "../../../../packages/security/src/forms";
import { MARKETPLACE_CATALOG, findMarketplaceItem } from "../../../../packages/platform/src/marketplace/catalog";
import { validateSignedExtensionZip } from "../../../../packages/platform/src/extensions/package";

interface InstalledRow extends Record<string, unknown> { id: string; extension_id: string; version: string; status: string; source: string; package_type: string; digest: string; manifest_json: string; installed_at: number; }
function compareVersions(left: string, right: string): number {
  const parse = (value: string) => value.split("-")[0].split(".").map(Number);
  const a = parse(left); const b = parse(right);
  for (let i = 0; i < 3; i += 1) { const diff = (a[i] ?? 0) - (b[i] ?? 0); if (diff !== 0) return diff; }
  if (left === right) return 0;
  return left.includes("-") ? -1 : right.includes("-") ? 1 : 0;
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const db = await createDatabase(env);
  try {
    const rows = await queryRows<InstalledRow>(db, `SELECT id, extension_id, version, status, source, package_type, digest, manifest_json, installed_at
      FROM installed_extensions WHERE site_id = ? ORDER BY installed_at DESC`, [session.siteId]);
    const installed = new Map(rows.map((row) => [row.extension_id, row]));
    const url = new URL(request.url);
    const search = (url.searchParams.get("q") ?? "").trim().slice(0, 80).toLocaleLowerCase();
    const category = url.searchParams.get("category") ?? "all";
    const catalog = MARKETPLACE_CATALOG
      .filter((item) => category === "all" || item.category === category)
      .filter((item) => !search || `${item.name} ${item.description} ${item.id}`.toLocaleLowerCase().includes(search))
      .map((item) => ({ ...item, installed: installed.get(item.id) ?? null }));
    const custom = rows.filter((row) => !findMarketplaceItem(row.extension_id)).map((row) => ({
      id: row.extension_id, version: row.version, status: row.status, source: row.source,
      manifest: (() => { try { return JSON.parse(row.manifest_json) as { name?: string; description?: string; author?: string }; } catch { return {}; } })(),
    }));
    return { catalog, custom, search, category, csrfToken: readCookie(request, CSRF_COOKIE) ?? "", uploadEnabled: Boolean(env.EXTENSION_TRUSTED_PUBLIC_KEY && env.EXTENSION_TRUSTED_KEY_ID) };
  } finally { db.close(); }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const form = await readBoundedFormData(request, 2_400_000);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const operation = String(form.get("operation") ?? "");
  const extensionId = String(form.get("extensionId") ?? "");
  const db = await createDatabase(env);
  try {
    if (operation === "install") {
      const item = findMarketplaceItem(extensionId);
      if (!item) return { error: "این بسته در مخزن رسمی وجود ندارد." };
      const id = crypto.randomUUID();
      const now = Date.now();
      await db.batch([
        { sql: `INSERT INTO installed_extensions (id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at)
                VALUES (?, ?, ?, ?, 'first-party', 'official', 'active', ?, ?, ?, ?)`,
          args: [id, session.siteId, item.id, item.version, `builtin-${item.version}`, JSON.stringify(item), now, now] },
        { sql: `INSERT INTO marketplace_events (id, site_id, extension_id, action, actor_user_id, details_json, created_at) VALUES (?, ?, ?, 'installed', ?, '{}', ?)`, args: [crypto.randomUUID(), session.siteId, item.id, session.userId, now] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'extension.installed', 'extension', ?, '{}', ?)`, args: [crypto.randomUUID(), session.userId, item.id, now] },
      ], "immediate");
      return Response.redirect(new URL("/admin/marketplace", request.url), 303);
    }
    if (operation === "enable" || operation === "disable") {
      if (!/^[a-z][a-z0-9.-]{2,95}$/.test(extensionId)) return { error: "شناسه افزونه معتبر نیست." };
      const now = Date.now();
      const status = operation === "enable" ? "active" : "disabled";
      const result = await db.batch([
        { sql: "UPDATE installed_extensions SET status = ?, updated_at = ? WHERE site_id = ? AND extension_id = ? AND status IN ('active','disabled')", args: [status, now, session.siteId, extensionId] },
        { sql: "INSERT INTO marketplace_events (id, site_id, extension_id, action, actor_user_id, details_json, created_at) SELECT ?, ?, ?, ?, ?, '{}', ? WHERE EXISTS (SELECT 1 FROM installed_extensions WHERE site_id = ? AND extension_id = ?)", args: [crypto.randomUUID(), session.siteId, extensionId, status === "active" ? "enabled" : "disabled", session.userId, now, session.siteId, extensionId] },
      ], "immediate");
      if (result[0].rowsAffected === 0) return { error: "افزونه نصب‌شده پیدا نشد." };
      return Response.redirect(new URL("/admin/marketplace", request.url), 303);
    }
    if (operation === "remove") {
      if (!/^[a-z][a-z0-9-]{2,63}$/.test(extensionId) || extensionId.startsWith("nexa-")) return { error: "ماژول رسمی یا شناسه نامعتبر از این مسیر حذف نمی‌شود." };
      const existing = await queryOne<InstalledRow>(db, "SELECT id, extension_id, version, source, status, package_type, digest, manifest_json, installed_at FROM installed_extensions WHERE site_id = ? AND extension_id = ? AND source = 'signed-upload'", [session.siteId, extensionId]);
      if (!existing) return { error: "افزونه سفارشی پیدا نشد." };
      const used = await queryOne<{ count: number | string }>(db, "SELECT COUNT(*) AS count FROM page_documents WHERE site_id = ? AND document_json LIKE ?", [session.siteId, `%\"type\":\"ext:${extensionId}:%`]);
      if (Number(used?.count ?? 0) > 0) return { error: "این افزونه بلوک‌هایی در صفحات دارد. ابتدا آن بلوک‌ها را از صفحات حذف کنید." };
      const now = Date.now();
      const removal = await db.batch([
        { sql: "DELETE FROM installed_extensions WHERE id = ? AND site_id = ? AND source = 'signed-upload'", args: [existing.id, session.siteId] },
        { sql: "INSERT INTO marketplace_events (id, site_id, extension_id, action, actor_user_id, details_json, created_at) SELECT ?, ?, ?, 'removed', ?, '{}', ? WHERE changes() = 1", args: [crypto.randomUUID(), session.siteId, extensionId, session.userId, now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) SELECT ?, ?, 'extension.removed', 'extension', ?, '{}', ? WHERE changes() = 1", args: [crypto.randomUUID(), session.userId, extensionId, now] },
      ], "immediate");
      if (removal[0].rowsAffected !== 1) return { error: "افزونه هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید." };
      return Response.redirect(new URL("/admin/marketplace", request.url), 303);
    }
    if (operation === "upload") {
      if (!env.EXTENSION_TRUSTED_PUBLIC_KEY || !env.EXTENSION_TRUSTED_KEY_ID) return { error: "کلید عمومی و شناسه کلید ناشر برای اعتبارسنجی بسته‌ها تنظیم نشده است." };
      const file = form.get("package");
      if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".zip") || file.size < 22 || file.size > 2 * 1024 * 1024) return { error: "فایل ZIP معتبر با حداکثر حجم ۲ مگابایت انتخاب کنید." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const validated = await validateSignedExtensionZip(bytes, env.EXTENSION_TRUSTED_PUBLIC_KEY, env.EXTENSION_TRUSTED_KEY_ID);
      if (validated.manifest.id.startsWith("nexa-")) return { error: "پیشوند nexa برای افزونه‌های رسمی رزرو شده است." };
      const existing = await queryOne<InstalledRow>(db, "SELECT id, extension_id, version, source, status, package_type, digest, manifest_json, installed_at FROM installed_extensions WHERE site_id = ? AND extension_id = ?", [session.siteId, validated.manifest.id]);
      if (existing && existing.source !== "signed-upload") return { error: "شناسه این بسته متعلق به یک ماژول رسمی است." };
      if (existing && compareVersions(validated.manifest.version, existing.version) <= 0) return { error: "نسخه بسته باید از نسخه نصب‌شده جدیدتر باشد." };
      const id = existing?.id ?? crypto.randomUUID();
      const now = Date.now();
      const manifestJson = JSON.stringify(validated.manifest);
      const statements = existing ? [
        { sql: "DELETE FROM extension_files WHERE installed_extension_id = ?", args: [id] },
        { sql: "UPDATE installed_extensions SET version = ?, package_type = 'declarative', source = 'signed-upload', status = 'active', digest = ?, manifest_json = ?, updated_at = ? WHERE id = ? AND site_id = ? AND source = 'signed-upload'", args: [validated.manifest.version, validated.digest, manifestJson, now, id, session.siteId] },
        ...validated.files.map((item) => ({ sql: "INSERT INTO extension_files (id, installed_extension_id, file_path, file_type, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?)", args: [crypto.randomUUID(), id, item.path, item.type, item.contentJson, now] })),
        { sql: "INSERT INTO marketplace_events (id, site_id, extension_id, action, actor_user_id, details_json, created_at) VALUES (?, ?, ?, 'updated', ?, ?, ?)", args: [crypto.randomUUID(), session.siteId, validated.manifest.id, session.userId, JSON.stringify({ digest: validated.digest, files: validated.files.length, previousVersion: existing.version, version: validated.manifest.version }), now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'extension.updated', 'extension', ?, ?, ?)", args: [crypto.randomUUID(), session.userId, validated.manifest.id, JSON.stringify({ digest: validated.digest, version: validated.manifest.version }), now] },
      ] : [
        { sql: "INSERT INTO installed_extensions (id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at) VALUES (?, ?, ?, ?, 'declarative', 'signed-upload', 'active', ?, ?, ?, ?)", args: [id, session.siteId, validated.manifest.id, validated.manifest.version, validated.digest, manifestJson, now, now] },
        ...validated.files.map((item) => ({ sql: "INSERT INTO extension_files (id, installed_extension_id, file_path, file_type, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?)", args: [crypto.randomUUID(), id, item.path, item.type, item.contentJson, now] })),
        { sql: "INSERT INTO marketplace_events (id, site_id, extension_id, action, actor_user_id, details_json, created_at) VALUES (?, ?, ?, 'uploaded', ?, ?, ?)", args: [crypto.randomUUID(), session.siteId, validated.manifest.id, session.userId, JSON.stringify({ digest: validated.digest, files: validated.files.length }), now] },
        { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'extension.uploaded', 'extension', ?, ?, ?)", args: [crypto.randomUUID(), session.userId, validated.manifest.id, JSON.stringify({ digest: validated.digest }), now] },
      ];
      await db.batch(statements, "immediate");
      return Response.redirect(new URL("/admin/marketplace", request.url), 303);
    }
    return { error: "عملیات درخواستی معتبر نیست." };
  } catch (error) {
    if (error instanceof Response) throw error;
    const message = error instanceof Error ? error.message : "عملیات بازار افزونه‌ها انجام نشد.";
    if (/UNIQUE constraint failed/.test(message)) return { error: "این افزونه قبلاً نصب شده است." };
    return { error: message.slice(0, 240) };
  } finally { db.close(); }
}

export default function AdminMarketplace({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  return <>
    <div className="page-heading"><div><span className="eyebrow">EXTENSION ECOSYSTEM</span><h1>بازار ماژول‌ها</h1><p className="muted">ماژول‌های رسمی را نصب کنید یا بسته Declarative امضاشده را بارگذاری کنید.</p></div></div>
    {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
    <section className="panel list-panel">
      <Form method="get" className="media-search"><input name="q" type="search" maxLength={80} defaultValue={loaderData.search} placeholder="جستجو در نام، توضیحات و شناسه ماژول"/><select name="category" defaultValue={loaderData.category}><option value="all">همه دسته‌ها</option><option value="design">طراحی</option><option value="media">رسانه</option><option value="commerce">تجارت</option><option value="search">جستجو و SEO</option><option value="utilities">ابزارهای کاربردی</option></select><button className="button button-secondary" type="submit">جستجو</button></Form>
    </section>
    <section className="panel extension-upload"><div><h2>نصب بسته ZIP امضاشده</h2><p className="muted">کد اجرایی پذیرفته نمی‌شود. بسته نسخه ۱.۲ فقط شامل Manifest و Schema بلوک‌های JSON امضاشده است.</p>{!loaderData.uploadEnabled && <p className="notice notice-error">EXTENSION_TRUSTED_PUBLIC_KEY تنظیم نشده است؛ نصب ZIP تا تنظیم کلید عمومی ناشر غیرفعال می‌ماند.</p>}</div>
      <Form method="post" encType="multipart/form-data" className="upload-form"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="upload"/><input type="file" name="package" accept=".zip,application/zip" required/><button className="button button-primary" type="submit" disabled={!loaderData.uploadEnabled}>اعتبارسنجی و نصب ZIP</button></Form>
    </section>
    <div className="extension-grid">{loaderData.catalog.map((item) => <article className="panel extension-card" key={item.id}><div className="extension-icon">{item.category === "commerce" ? "▣" : item.category === "media" ? "▧" : item.category === "search" ? "⌕" : item.category === "utilities" ? "⛨" : "▦"}</div><div className="extension-meta"><span>{item.category.toUpperCase()}</span><span>v{item.version}</span></div><h2>{item.name}</h2><p>{item.description}</p><div className="extension-permissions">{item.permissions.map((permission) => <code key={permission}>{permission}</code>)}</div>{item.installed ? <div className="extension-actions"><span className={`status status-${item.installed.status}`}>{item.installed.status === "active" ? "فعال" : item.installed.status === "disabled" ? "غیرفعال" : "نصب‌شده"}</span><Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="extensionId" value={item.id}/><input type="hidden" name="operation" value={item.installed.status === "active" ? "disable" : "enable"}/><button className="mini-action" type="submit">{item.installed.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}</button></Form></div> : <Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="extensionId" value={item.id}/><input type="hidden" name="operation" value="install"/><button className="button button-primary" type="submit">نصب ماژول</button></Form>}</article>)}</div>
    {loaderData.custom.length > 0 && <section className="panel list-panel"><div className="section-title"><h2>افزونه‌های سفارشی نصب‌شده</h2><span className="count-pill">{loaderData.custom.length}</span></div><div className="table-wrap"><table><thead><tr><th>افزونه</th><th>نسخه</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{loaderData.custom.map((item) => <tr key={item.id}><td><strong>{item.manifest.name ?? item.id}</strong><small className="table-slug">{item.id} · {item.manifest.author ?? ""}</small></td><td>{item.version}</td><td>{item.status}</td><td><div className="extension-actions"><Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="extensionId" value={item.id}/><input type="hidden" name="operation" value={item.status === "active" ? "disable" : "enable"}/><button className="mini-action" type="submit">{item.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}</button></Form><Form method="post"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="extensionId" value={item.id}/><input type="hidden" name="operation" value="remove"/><button className="mini-action danger-action" type="submit">حذف</button></Form></div></td></tr>)}</tbody></table></div></section>}
    <p className="creator">Extension execution is restricted by NexaOS Security Engine · Created by Dr.Hamid</p>
  </>;
}
