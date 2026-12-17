import { createRequestHandler, RouterContextProvider } from "react-router";
import { cloudflareRuntimeContext, type RuntimeEnv } from "../packages/core/src/env";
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
      const loadContext = new RouterContextProvider();
      loadContext.set(cloudflareRuntimeContext, { env, ctx });
      const response = await handleRequest(request, loadContext);
      const secured = applySecurityHeaders(response, new URL(request.url).pathname);
      if (new URL(request.url).protocol === "https:") {
        secured.headers.set("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
      }
      return secured;
    } catch {
      return applySecurityHeaders(new Response("Internal server error.", { status: 500 }));
    }
  },
};
