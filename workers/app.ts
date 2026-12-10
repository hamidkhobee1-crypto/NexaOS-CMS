import { createRequestHandler } from "react-router";
import type { RuntimeEnv } from "../packages/core/src/env";
import { applySecurityHeaders } from "../packages/security/src/headers";

interface WorkerBindings extends RuntimeEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const handleRequest = createRequestHandler(() => import("virtual:react-router/server-build"), import.meta.env.MODE);

export default {
  async fetch(request: Request, env: WorkerBindings, ctx: WorkerExecutionContext): Promise<Response> {
    try {
      const response = await handleRequest(request, { cloudflare: { env, ctx } });
      const secured = applySecurityHeaders(response);
      if (new URL(request.url).protocol === "https:") {
        secured.headers.set("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
      }
      return secured;
    } catch {
      return applySecurityHeaders(new Response("Internal server error.", { status: 500 }));
    }
  },
};
