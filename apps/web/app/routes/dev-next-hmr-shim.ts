// Local-dev absorber for stale "/_next/hmr" polls that a previously-open preview
// tab (from an older Next.js app on this port) keeps sending. Active only when
// FREEKIT_DEMO=1 (.dev.vars, never in production); every other environment —
// including production — answers 404 like any unknown route.
import { getRuntimeEnv } from "../../../../packages/core/src/env";

export async function loader({ context }: { context: unknown }): Promise<Response> {
  const env = getRuntimeEnv(context);
  if (env.FREEKIT_DEMO === "1") {
    return new Response("", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Not found", { status: 404 });
}
