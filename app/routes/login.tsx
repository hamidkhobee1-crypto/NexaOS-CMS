import { Form, Link, redirect } from "react-router";
import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";
import { hmacDigest, verifyPassword } from "../../../../packages/security/src/crypto";
import { createSession, readSession } from "../../../../packages/security/src/session";
import { assertSameOrigin } from "../../../../packages/security/src/http";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";

interface UserRow extends Record<string, unknown> {
  id: string;
  email: string;
  password_hash: string;
  status: string;
  site_id: string;
}

const DUMMY_HASH = "pbkdf2-sha256$600000$ABEiM0RVZneImaq7zN3u_w$1wRcKtYdbvIMcn79gD11-5yrh0X9bqF0Onqjd1xJAIg";

function safeReturnTo(value: string, request: Request): string {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\r\n\0]/.test(value)) return "/admin";
  try {
    const target = new URL(value, request.url);
    if (target.origin !== new URL(request.url).origin) return "/admin";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/admin";
  }
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await readSession(request, env);
  if (session) throw redirect("/admin");
  const returnTo = new URL(request.url).searchParams.get("returnTo") ?? "/admin";
  return { returnTo: safeReturnTo(returnTo, request) };
}

export async function action({ request, context }: { request: Request; context: unknown }) {
  assertSameOrigin(request);
  const env = getRuntimeEnv(context);
  const form = await readBoundedUrlEncodedForm(request, 8_192);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const returnToRaw = String(form.get("returnTo") ?? "/admin");
  const returnTo = safeReturnTo(returnToRaw, request);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 1 || password.length > 256) {
    return { error: "ایمیل یا رمز عبور صحیح نیست." };
  }

  const db = await createDatabase(env);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const principalDigest = await hmacDigest(env.RATE_LIMIT_SECRET, `login-email:${email}`);
  const ipDigest = await hmacDigest(env.RATE_LIMIT_SECRET, `login-ip:${ip}`);
  const now = Date.now();
  const cutoff = now - 15 * 60 * 1000;
  const attemptId = crypto.randomUUID();
  try {
    // Serialize the attempt insert and counter read in one write transaction.
    // Turso's write batch uses BEGIN IMMEDIATE, preventing concurrent requests from all passing a stale count.
    const rateLimitResults = await db.batch([
      {
        sql: "INSERT INTO login_attempts (id, principal_digest, ip_digest, succeeded, created_at) VALUES (?, ?, ?, 0, ?)",
        args: [attemptId, principalDigest, ipDigest, now],
      },
      {
        sql: `SELECT
          SUM(CASE WHEN principal_digest = ? THEN 1 ELSE 0 END) AS principal_count,
          SUM(CASE WHEN ip_digest = ? THEN 1 ELSE 0 END) AS ip_count
          FROM login_attempts WHERE created_at > ? AND succeeded = 0`,
        args: [principalDigest, ipDigest, cutoff],
      },
    ], "immediate");
    const counts = rateLimitResults[1].rows[0] as unknown as { principal_count: number | null; ip_count: number | null } | undefined;
    if (Number(counts?.principal_count ?? 0) >= 8 || Number(counts?.ip_count ?? 0) >= 40) {
      await db.execute({ sql: "DELETE FROM login_attempts WHERE created_at < ?", args: [now - 7 * 24 * 60 * 60 * 1000] });
      return { error: "تعداد تلاش‌ها زیاد است. کمی بعد دوباره تلاش کنید." };
    }

    const result = await db.execute({
      sql: `SELECT u.id, u.email, u.password_hash, u.status, sm.site_id
            FROM users u JOIN site_memberships sm ON sm.user_id = u.id
            JOIN sites s ON s.id = sm.site_id
            WHERE u.email_normalized = ? AND u.status = 'active' AND s.status = 'active'
            ORDER BY CASE sm.role WHEN 'owner' THEN 0 WHEN 'administrator' THEN 1 ELSE 2 END
            LIMIT 1`,
      args: [email],
    });
    const user = result.rows[0] as unknown as UserRow | undefined;
    const passwordValid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
    const succeeded = Boolean(user && user.status === "active" && passwordValid);
    if (!succeeded || !user) {
      await db.execute({ sql: "DELETE FROM login_attempts WHERE created_at < ?", args: [now - 7 * 24 * 60 * 60 * 1000] });
      return { error: "ایمیل یا رمز عبور صحیح نیست." };
    }
    await db.batch([
      { sql: "UPDATE login_attempts SET succeeded = 1 WHERE id = ?", args: [attemptId] },
      { sql: "INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'login.succeeded', 'user', ?, '{}', ?)", args: [crypto.randomUUID(), user.id, user.id, now] },
    ], "immediate");
    await db.execute({ sql: "DELETE FROM login_attempts WHERE created_at < ?", args: [now - 7 * 24 * 60 * 60 * 1000] });
    const headers = await createSession(env, user.id, user.site_id);
    const responseHeaders = new Headers({ Location: returnTo });
    for (const cookie of headers) responseHeaders.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers: responseHeaders });
  } finally {
    db.close();
  }
}

export default function Login({ loaderData, actionData }: {
  loaderData: Awaited<ReturnType<typeof loader>>;
  actionData?: { error?: string };
}) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" to="/"><span className="brand-mark">N</span><span>NexaOS</span></Link>
        <span className="eyebrow">SECURE ADMIN ACCESS</span>
        <h1>ورود به مدیریت</h1>
        <p className="muted">برای ادامه، اطلاعات حساب مدیر را وارد کنید.</p>
        {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
        <Form method="post" className="form-stack">
          <input type="hidden" name="returnTo" value={loaderData.returnTo}/>
          <label>ایمیل<input type="email" name="email" required autoComplete="username" maxLength={254}/></label>
          <label>رمز عبور<input type="password" name="password" required autoComplete="current-password" maxLength={256}/></label>
          <button className="button button-primary button-full" type="submit">ورود امن</button>
        </Form>
        <Link className="text-link" to="/">بازگشت به سایت</Link>
        <p className="creator">Created by {PRODUCT_IDENTITY.creator}</p>
      </section>
    </main>
  );
}
