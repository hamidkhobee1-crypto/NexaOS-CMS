import { Form } from "react-router";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { CSRF_COOKIE, readCookie } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedFormData, readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { createSiteExport } from "../../../../packages/platform/src/backup/site-export";
import { createSiteBackupArchive, type BackupObjectBucket } from "../../../../packages/platform/src/backup/archive";
import { getMediaObject } from "../../../../packages/platform/src/media/object-store";
import { validateSiteBackupArchive } from "../../../../packages/platform/src/backup/restore-validation";

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  return { csrfToken: readCookie(request, CSRF_COOKIE) ?? "" };
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "administrator");
  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType === "multipart/form-data") {
    const form = await readBoundedFormData(request, 48 * 1024 * 1024 + 256 * 1024);
    await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
    const uploaded = form.get("backupFile");
    if (!(uploaded instanceof File) || uploaded.size < 1 || uploaded.size > 48 * 1024 * 1024 || !uploaded.name.toLowerCase().endsWith(".zip")) {
      return { error: "فایل ZIP معتبر با حجم حداکثر ۴۸ مگابایت انتخاب کنید." };
    }
    try {
      const preview = await validateSiteBackupArchive(new Uint8Array(await uploaded.arrayBuffer()), session.siteId);
      return { preview };
    } catch (error) {
      return { error: error instanceof Error ? error.message.slice(0, 240) : "اعتبارسنجی فایل پشتیبان انجام نشد." };
    }
  }
  const form = await readBoundedUrlEncodedForm(request, 8_192);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));

  const db = await createDatabase(env);
  try {
    // Media bytes are read straight from Turso and verified (size + SHA-256) before packaging.
    const mediaObjectStore: BackupObjectBucket = {
      async get(key: string) {
        const object = await getMediaObject(db, key);
        if (!object) return null;
        return {
          size: object.byteSize,
          body: new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(object.data); controller.close(); } }),
        };
      },
    };
    const backup = await createSiteExport(db, session.siteId);
    const archive = await createSiteBackupArchive(backup, mediaObjectStore, session.siteId);
    const date = new Date().toISOString().slice(0, 10);
    return new Response(archive.bytes.buffer.slice(archive.bytes.byteOffset, archive.bytes.byteOffset + archive.bytes.byteLength) as ArrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="nexaos-site-${date}.zip"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Backup-Media-Count": String(archive.mediaCount),
        "X-Backup-Media-Bytes": String(archive.mediaBytes),
      },
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    return { error: error instanceof Error ? error.message.slice(0, 240) : "ساخت فایل پشتیبان انجام نشد." };
  } finally {
    db.close();
  }
}

export default function AdminBackup({ loaderData, actionData }: {
  loaderData: Awaited<ReturnType<typeof loader>>;
  actionData?: { error?: string; preview?: { siteName: string; generatedAt: string; tableCounts: Record<string, number>; mediaCount: number; mediaBytes: number; archiveBytes: number } };
}) {
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">DATA PROTECTION</span><h1>پشتیبان‌گیری سایت</h1><p className="muted">بسته ZIP داده‌ها و فایل‌های رسانه سایت فعال</p></div></div>
      {actionData?.error ? <div className="notice notice-error">{actionData.error}</div> : null}
      {actionData?.preview ? <section className="panel settings-panel"><h2>نتیجه اعتبارسنجی پشتیبان</h2><p><strong>{actionData.preview.siteName}</strong> · {new Date(actionData.preview.generatedAt).toLocaleString("fa-IR")}</p><p>جداول: {Object.keys(actionData.preview.tableCounts).length} · رسانه‌ها: {actionData.preview.mediaCount} · حجم رسانه: {(actionData.preview.mediaBytes / 1024 / 1024).toFixed(2)} MB · حجم ZIP: {(actionData.preview.archiveBytes / 1024 / 1024).toFixed(2)} MB</p><p className="notice">فایل از نظر ساختار، تعلق به سایت فعال، CRC و SHA-256 بررسی شد. این مرحله فقط پیش‌نمایش است و هیچ داده‌ای را تغییر نمی‌دهد.</p><ul>{Object.entries(actionData.preview.tableCounts).map(([name, count]) => <li key={name}>{name}: {count.toLocaleString("en-US")}</li>)}</ul></section> : null}
      <section className="panel settings-panel">
        <div className="form-stack">
          <p>فایل ZIP شامل manifest اطلاعات سایت و نسخه باینری فایل‌های رسانه از پایگاه داده Turso است. محتوا، صفحه‌ساز، تنظیمات، قالب‌ها، افزونه‌های declarative و داده‌های فروشگاه در manifest ذخیره می‌شوند.</p>
          <p className="muted">حجم کل رسانه حداکثر ۳۲ مگابایت و تعداد فایل‌ها حداکثر ۵۰۰ مورد است. هر فایل پیش از بسته‌بندی از نظر اندازه و SHA-256 بررسی می‌شود. نشست‌ها، هش رمز عبور و هویت سراسری حذف می‌شوند. این نسخه هنوز عملیات Restore ندارد. خروجی سفارش‌ها حاوی اطلاعات شخصی مشتریان است؛ آن را محرمانه نگه دارید.</p>
          <Form method="post">
            <input type="hidden" name="_csrf" value={loaderData.csrfToken}/>
            <button type="submit" className="button button-primary">ایجاد و دریافت پشتیبان ZIP</button>
          </Form>
          <hr/>
          <h2>اعتبارسنجی فایل پشتیبان برای بازیابی</h2>
          <p className="muted">فایل ZIP فقط بررسی و پیش‌نمایش می‌شود؛ هیچ تغییری در پایگاه داده انجام نمی‌شود. فایل باید متعلق به همین سایت باشد.</p>
          <Form method="post" encType="multipart/form-data" className="form-stack">
            <input type="hidden" name="_csrf" value={loaderData.csrfToken}/>
            <label>فایل پشتیبان ZIP<input type="file" name="backupFile" accept=".zip,application/zip" required/></label>
            <button type="submit" className="button button-secondary">اعتبارسنجی و پیش‌نمایش</button>
          </Form>
        </div>
      </section>
    </>
  );
}
