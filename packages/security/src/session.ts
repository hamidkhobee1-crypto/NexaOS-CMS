import type { RuntimeEnv } from "../../core/src/env";
import { createDatabase, queryOne } from "../../database/src/client";
import { hmacDigest, randomToken, constantTimeStringEqual } from "./crypto";
import { CSRF_COOKIE, SESSION_COOKIE, readCookie, secureCookie, clearCookie, assertSameOrigin } from "./http";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  email: string;
  displayName: string;
  siteId: string;
  siteName: string;
  role: "owner" | "administrator" | "editor" | "author" | "viewer";
  csrfHash: string;
}

export async function createSession(
  env: RuntimeEnv,
  userId: string,
  siteId: string,
): Promise<string[]> {
  const db = await createDatabase(env);
  const sessionId = crypto.randomUUID();
  const rawSessionToken = randomToken(32);
  const rawCsrfToken = randomToken(32);
  const sessionHash = await hmacDigest(env.SESSION_SECRET, `session:${rawSessionToken}`);
  const csrfHash = await hmacDigest(env.SESSION_SECRET, `csrf:${rawCsrfToken}`);
  const now = Date.now();
  try {
    await db.execute({
      sql: `INSERT INTO sessions
        (id, token_hash, csrf_hash, user_id, site_id, expires_at, created_at, last_seen_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [sessionId, sessionHash, csrfHash, userId, siteId, now + SESSION_TTL_SECONDS * 1000, now, now],
    });
  } finally {
    db.close();
  }
  return [
    secureCookie(SESSION_COOKIE, rawSessionToken, SESSION_TTL_SECONDS),
    secureCookie(CSRF_COOKIE, rawCsrfToken, SESSION_TTL_SECONDS),
  ];
}

export async function readSession(request: Request, env: RuntimeEnv): Promise<AuthenticatedSession | null> {
  const rawToken = readCookie(request, SESSION_COOKIE);
  const rawCsrf = readCookie(request, CSRF_COOKIE);
  if (!rawToken || !rawCsrf) return null;

  const tokenHash = await hmacDigest(env.SESSION_SECRET, `session:${rawToken}`);
  const csrfHash = await hmacDigest(env.SESSION_SECRET, `csrf:${rawCsrf}`);
  const db = await createDatabase(env);
  try {
    const row = await queryOne<AuthenticatedSession>(db, `
      SELECT
        s.id AS sessionId,
        u.id AS userId,
        u.email AS email,
        u.display_name AS displayName,
        si.id AS siteId,
        si.name AS siteName,
        sm.role AS role,
        s.csrf_hash AS csrfHash
      FROM sessions s
      JOIN users u ON u.id = s.user_id AND u.status = 'active'
      JOIN sites si ON si.id = s.site_id AND si.status = 'active'
      JOIN site_memberships sm ON sm.user_id = u.id AND sm.site_id = si.id
      WHERE s.token_hash = ? AND s.expires_at > ?
      LIMIT 1`, [tokenHash, Date.now()]);
    if (!row || !constantTimeStringEqual(row.csrfHash, csrfHash)) return null;
    return row;
  } finally {
    db.close();
  }
}

export function verifyCsrf(request: Request, session: AuthenticatedSession, submittedToken: string): void {
  assertSameOrigin(request);
  const cookieToken = readCookie(request, CSRF_COOKIE);
  if (!cookieToken || !submittedToken || !constantTimeStringEqual(cookieToken, submittedToken)) {
    throw new Response("CSRF validation failed.", { status: 403 });
  }
  // The token is checked against its server-side HMAC in the action using verifyCsrfHash.
}

export async function verifyCsrfHash(
  request: Request,
  session: AuthenticatedSession,
  env: RuntimeEnv,
  submittedToken: string,
): Promise<void> {
  verifyCsrf(request, session, submittedToken);
  const hash = await hmacDigest(env.SESSION_SECRET, `csrf:${submittedToken}`);
  if (!constantTimeStringEqual(hash, session.csrfHash)) {
    throw new Response("CSRF validation failed.", { status: 403 });
  }
}

export async function destroySession(request: Request, env: RuntimeEnv): Promise<string[]> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) {
    const tokenHash = await hmacDigest(env.SESSION_SECRET, `session:${token}`);
    const db = await createDatabase(env);
    try {
      await db.execute({ sql: "DELETE FROM sessions WHERE token_hash = ?", args: [tokenHash] });
    } finally {
      db.close();
    }
  }
  return [clearCookie(SESSION_COOKIE), clearCookie(CSRF_COOKIE)];
}
