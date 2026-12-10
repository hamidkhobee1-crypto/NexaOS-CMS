import { redirect } from "react-router";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { destroySession, readSession, verifyCsrfHash } from "../../../../packages/security/src/session";
import { assertSameOrigin } from "../../../../packages/security/src/http";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { writeAuditEvent } from "../../../../packages/core/src/audit";

export async function action({ request, context }: { request: Request; context: unknown }) {
  assertSameOrigin(request);
  const form = await readBoundedUrlEncodedForm(request, 8_192);
  const env = getRuntimeEnv(context);
  const session = await readSession(request, env);
  if (session) {
    await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
    await writeAuditEvent(env, { actorUserId: session.userId, action: "session.terminated", targetType: "user", targetId: session.userId });
  }
  const cookies = await destroySession(request, env);
  const headers = new Headers({ Location: "/login" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export async function loader() {
  throw redirect("/login");
}
