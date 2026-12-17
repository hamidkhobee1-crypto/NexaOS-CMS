import { createContext, RouterContextProvider } from "react-router";

export interface R2BucketBinding {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: {
    httpMetadata?: { contentType?: string; cacheControl?: string };
    customMetadata?: Record<string, string>;
  }): Promise<unknown>;
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array>;
    size: number;
    httpMetadata?: { contentType?: string; cacheControl?: string };
    etag?: string;
  } | null>;
  delete(key: string): Promise<void>;
}

export interface RuntimeEnv {
  DB_URL: string;
  DB_AUTH_TOKEN: string;
  SESSION_SECRET: string;
  RATE_LIMIT_SECRET: string;
  INSTALLATION_KEY?: string;
  APP_ENV?: string;
  PRODUCT_ID?: string;
  /** Local development only (.dev.vars): serves the FreeKit hub with static demo data, no database. Never set in production. */
  FREEKIT_DEMO?: string;
  MEDIA_BUCKET?: R2BucketBinding;
  EXTENSION_TRUSTED_PUBLIC_KEY?: string;
  EXTENSION_TRUSTED_KEY_ID?: string;
}

export interface AppLoadContext {
  cloudflare: {
    env: RuntimeEnv;
    ctx: {
      waitUntil(promise: Promise<unknown>): void;
      passThroughOnException(): void;
    };
  };
}

export const cloudflareRuntimeContext = createContext<AppLoadContext["cloudflare"]>();

export function getRuntimeEnv(context: unknown): RuntimeEnv {
  if (context instanceof RouterContextProvider) {
    return context.get(cloudflareRuntimeContext).env;
  }
  const candidate = context as Partial<AppLoadContext>;
  const env = candidate.cloudflare?.env;
  if (!env) throw new Error("Cloudflare runtime environment is unavailable.");
  return env;
}

export function assertRuntimeSecrets(env: RuntimeEnv): void {
  const required: Array<keyof RuntimeEnv> = [
    "DB_URL",
    "DB_AUTH_TOKEN",
    "SESSION_SECRET",
    "RATE_LIMIT_SECRET",
  ];
  const missing = required.filter((key) => {
    const value = env[key];
    return typeof value !== "string" || value.trim().length === 0;
  });
  if (missing.length) {
    throw new Error(`Missing required Worker secrets: ${missing.join(", ")}`);
  }
  if (env.SESSION_SECRET.length < 32 || env.RATE_LIMIT_SECRET.length < 32) {
    throw new Error("SESSION_SECRET and RATE_LIMIT_SECRET must contain at least 32 characters.");
  }
}
