// All Tools — searchable, filterable, sortable catalog of the site's enabled tools.
// Without an installed site (pre-setup / host not registered / database hiccup) the
// public catalog falls back to the static registry so the hub always works.
import { useMemo, useState } from "react";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { enabledTools, loadSiteToolState, toolUsageSnapshot, todayUtc } from "../../../../packages/tools/src/site-tools";
import { FreeKitShell } from "../freekit/components/Shell";
import { ToolsBrowser } from "../freekit/components/ToolsBrowser";
import { DEMO_SITE, demoToolState } from "../freekit/demo";
import { toolItemsForState } from "../freekit/catalog";
import { loaderLocale, staticToolItems, freeKitMeta, tFor, FREEKIT_BRAND } from "../freekit/server";

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  const fkMeta = { title: dict.meta.toolsTitle, description: dict.meta.homeDescription };

  const env = getRuntimeEnv(context);
  if (env.FREEKIT_DEMO === "1") {
    return { demo: true, brand: DEMO_SITE.name, tools: staticToolItems(), fkMeta };
  }
  try {
    const db = await createDatabase(env);
    try {
      const site = await resolveSiteByHost(db, new URL(request.url).hostname.toLowerCase());
      if (!site) return { demo: false, brand: FREEKIT_BRAND, tools: staticToolItems(), fkMeta };
      const state = await loadSiteToolState(db, site.id);
      const usage = state.active ? await toolUsageSnapshot(db, site.id, todayUtc()) : new Map();
      return { demo: false, brand: site.name || FREEKIT_BRAND, tools: toolItemsForState(enabledTools(state), usage), fkMeta };
    } finally { db.close(); }
  } catch {
    return { demo: false, brand: FREEKIT_BRAND, tools: staticToolItems(), fkMeta };
  }
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "All Tools — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "Every FreeKit tool in one place." },
  ];
}

export default function ToolsPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={loaderData.tools}>
      <ToolsBrowser tools={loaderData.tools} />
    </FreeKitShell>
  );
}
