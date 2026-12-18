import { Form, Link, redirect } from "react-router";
import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { assertRuntimeSecrets, getRuntimeEnv } from "../../../../packages/core/src/env";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";
import { hashPassword, constantTimeStringEqual, hmacDigest } from "../../../../packages/security/src/crypto";
import { assertSameOrigin } from "../../../../packages/security/src/http";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";

interface SetupRow extends Record<string, unknown> { id: number }

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  try {
    const db = await createDatabase(env);
    try {
      const row = await queryOne<SetupRow>(db, "SELECT id FROM system_installation WHERE id = 1");
      if (row) throw redirect("/login");
      return { status: "ready" as const, host: new URL(request.url).hostname };
    } finally {
      db.close();
    }
  } catch (error) {
    if (error instanceof Response) throw error;
    return { status: "unavailable" as const, host: new URL(request.url).hostname };
  }
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  assertSameOrigin(request);
  const env = getRuntimeEnv(context);
  assertRuntimeSecrets(env);
  const form = await readBoundedUrlEncodedForm(request, 16_384);
  const installKey = String(form.get("installationKey") ?? "");
  const siteName = String(form.get("siteName") ?? "").trim();
  const displayName = String(form.get("displayName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const siteSlug = String(form.get("siteSlug") ?? "").trim().toLowerCase();
  const locale = String(form.get("locale") ?? "fa-IR");
  const timezone = String(form.get("timezone") ?? "Asia/Tehran");

  if (installKey.length > 256 || !env.INSTALLATION_KEY || !constantTimeStringEqual(installKey, env.INSTALLATION_KEY)) {
    return { error: "کلید نصب معتبر نیست." };
  }
  if (siteName.length < 2 || siteName.length > 80 || displayName.length < 2 || displayName.length > 80) {
    return { error: "نام سایت و مدیر باید بین ۲ تا ۸۰ نویسه باشد." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { error: "ایمیل معتبر وارد کنید." };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(siteSlug) || siteSlug.length > 60) {
    return { error: "شناسه سایت باید با حروف انگلیسی کوچک، عدد و خط تیره باشد." };
  }
  if (!new Set(["fa-IR", "en-US"]).has(locale) || !new Set(["Asia/Tehran", "Europe/Berlin", "UTC"]).has(timezone)) {
    return { error: "زبان یا منطقه زمانی انتخاب‌شده پشتیبانی نمی‌شود." };
  }

  let passwordHash: string;
  try {
    passwordHash = await hashPassword(password);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "رمز عبور نامعتبر است." };
  }

  const db = await createDatabase(env);
  const now = Date.now();
  const userId = crypto.randomUUID();
  const siteId = crypto.randomUUID();
  const installationId = crypto.randomUUID();
  const host = new URL(request.url).hostname.toLowerCase();
  const installKeyDigest = await hmacDigest(env.SESSION_SECRET, `installation:${installKey}`);
  try {
    const existing = await queryOne<SetupRow>(db, "SELECT id FROM system_installation WHERE id = 1");
    if (existing) return redirect("/login");

    await db.batch([
      {
        sql: `INSERT INTO users (id, email, email_normalized, display_name, password_hash, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
        args: [userId, email, email, displayName, passwordHash, now, now],
      },
      {
        sql: `INSERT INTO sites (id, name, slug, default_locale, timezone, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
        args: [siteId, siteName, siteSlug, locale, timezone, now, now],
      },
      {
        sql: `INSERT INTO site_memberships (site_id, user_id, role, created_at)
              VALUES (?, ?, 'owner', ?)`,
        args: [siteId, userId, now],
      },
      {
        sql: `INSERT INTO site_domains (id, site_id, hostname, is_primary, verified_at, created_at)
              VALUES (?, ?, ?, 1, ?, ?)`,
        args: [crypto.randomUUID(), siteId, host, now, now],
      },
      {
        sql: `INSERT INTO site_settings (site_id, setting_key, setting_value, updated_at)
              VALUES (?, 'site.description', '', ?)`,
        args: [siteId, now],
      },
      {
        sql: `INSERT INTO installed_themes (id, site_id, theme_id, version, status, settings_json, installed_at, activated_at)
              VALUES (?, ?, 'nexa-default', '1.2.1', 'active', '{}', ?, ?)`,
        args: [crypto.randomUUID(), siteId, now, now],
      },
      {
        sql: `INSERT INTO installed_extensions (id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at)
              VALUES (?, ?, 'nexa.tools', '1.2.0', 'first-party', 'official', 'active', 'builtin-1.2.0', '{}', ?, ?)`,
        args: [crypto.randomUUID(), siteId, now, now],
      },
      {
        sql: `INSERT INTO installed_extensions (id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at)
              VALUES (?, ?, 'nexa.media-library', '1.2.0', 'first-party', 'official', 'active', 'builtin-1.2.0', '{}', ?, ?)`,
        args: [crypto.randomUUID(), siteId, now, now],
      },
      {
        sql: `INSERT INTO system_installation (id, installation_id, product_id, creator, version, completed_at)
              VALUES (1, ?, ?, ?, '1.2.6', ?)`,
        args: [installationId, PRODUCT_IDENTITY.productId, PRODUCT_IDENTITY.creator, now],
      },
      {
        sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at)
              VALUES (?, ?, 'system.installed', 'system', ?, ?, ?)`,
        args: [crypto.randomUUID(), userId, installationId, JSON.stringify({ creator: PRODUCT_IDENTITY.creator, installKeyDigest }), now],
      },
    ], "immediate");

    const installed = await queryOne<SetupRow>(db, "SELECT id FROM system_installation WHERE id = 1");
    if (!installed) return { error: "نصب تکمیل نشد. وضعیت دیتابیس را بررسی کنید." };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Installation failed.";
    if (/UNIQUE constraint failed: system_installation\.id/i.test(message)) {
      const completed = await queryOne<SetupRow>(db, "SELECT id FROM system_installation WHERE id = 1");
      if (completed) return redirect("/login");
    }
    if (/UNIQUE constraint failed: (users\.email_normalized|users\.email|sites\.slug|site_domains\.hostname)/i.test(message)) {
      return { error: "ایمیل، شناسه سایت یا دامنه قبلاً ثبت شده است. اطلاعات را بررسی کنید." };
    }
    throw error;
  } finally {
    db.close();
  }
  return redirect("/login?installed=1");
}

export default function Setup({ loaderData, actionData }: {
  loaderData: Awaited<ReturnType<typeof loader>>;
  actionData?: { error?: string };
}) {
  return (
    <main className="auth-shell">
      <section className="auth-panel setup-panel">
        <Link className="brand" to="/"><span className="brand-mark">N</span><span>NexaOS</span></Link>
        <div className="step-line"><span className="step-active"/><span/><span/><span/></div>
        <span className="eyebrow">INITIAL INSTALLATION</span>
        <h1>راه‌اندازی NexaOS</h1>
        {loaderData.status === "unavailable" ? (
          <div className="notice notice-error">دیتابیس یا تنظیمات Worker آماده نیست. ابتدا Migration را اجرا و Secrets را ثبت کنید.</div>
        ) : (
          <>
            <p className="muted">اطلاعات نصب اولیه و حساب مالک را وارد کنید. این فرایند فقط یک‌بار انجام می‌شود.</p>
            {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
            <Form method="post" className="form-stack">
              <label>کلید یک‌بارمصرف نصب<input name="installationKey" type="password" autoComplete="off" required minLength={24}/></label>
              <div className="form-divider">مشخصات سایت</div>
              <label>نام سایت<input name="siteName" required minLength={2} maxLength={80} defaultValue="وب‌سایت من"/></label>
              <label>شناسه سایت (انگلیسی)<input name="siteSlug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue="my-site"/></label>
              <div className="field-row">
                <label>زبان<select name="locale" defaultValue="fa-IR"><option value="fa-IR">فارسی</option><option value="en-US">English</option></select></label>
                <label>منطقه زمانی<select name="timezone" defaultValue="Asia/Tehran"><option value="Asia/Tehran">تهران</option><option value="Europe/Berlin">برلین</option><option value="UTC">UTC</option></select></label>
              </div>
              <div className="form-divider">حساب مالک سیستم</div>
              <label>نام نمایشی<input name="displayName" required minLength={2} maxLength={80} autoComplete="name"/></label>
              <label>ایمیل<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
              <label>رمز عبور<input name="password" type="password" required minLength={14} maxLength={256} autoComplete="new-password"/><small>حداقل ۱۴ نویسه؛ از رمز منحصربه‌فرد استفاده کنید.</small></label>
              <button className="button button-primary button-full" type="submit">نصب و ایجاد حساب مالک</button>
            </Form>
          </>
        )}
        <p className="creator">Created by {PRODUCT_IDENTITY.creator}</p>
      </section>
    </main>
  );
}
