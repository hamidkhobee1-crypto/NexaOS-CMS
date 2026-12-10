import { redirect } from "react-router";
import type { RuntimeEnv } from "../../core/src/env";
import { readSession, type AuthenticatedSession } from "./session";

export async function requireUser(request: Request, env: RuntimeEnv): Promise<AuthenticatedSession> {
  const session = await readSession(request, env);
  if (!session) {
    const url = new URL(request.url);
    throw redirect(`/login?returnTo=${encodeURIComponent(url.pathname + url.search)}`);
  }
  return session;
}
