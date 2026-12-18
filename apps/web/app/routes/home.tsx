// FreeKit public home — the tools hub. When the site has a CMS-managed home page it
// still renders exactly as before (page builder content preserved).
import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";
import { parsePageDocument } from "../../../../packages/platform/src/page-builder/schema";
import { parseExtensionBlockSchema, type ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { PageBlocks } from "../components/page-blocks";
import { FreeKitShell } from "../freekit/components/Shell";
import { FreeKitHome } from "../freekit/home";
import { DEMO_SITE, demoToolState } from "../freekit/demo";
import { toolItemsForState } from "../freekit/catalog";
import { enabledTools, loadSiteToolState, toolUsageSnapshot, todayUtc } from "../../../../packages/tools/src/site-tools";
import type { ToolItem } from "../freekit/types";
import { loaderLocale, staticToolItems, freeKitMeta, tFor, FREEKIT_BRAND } from "../freekit/server";

interface HomePage extends Record<string, unknown> { id: string; title: string; body: string; slug: string; document_json: string | null; meta_title: string | null; meta_description: string | null; canonical_url: string | null; robots_index: number | null; }
interface SchemaRow extends Record<string, unknown> { extension_id: string; file_path: string; content_json: string; }

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  const fkMeta = { title: dict.meta.homeTitle, description: dict.meta.homeDescription };

  // Local demo mode (FREEKIT_DEMO=1 in .dev.vars): static registry data, no database.
  const env = getRuntimeEnv(context);
  if (env.FREEKIT_DEMO === "1") {
    return { demo: true, installed: false, siteName: DEMO_SITE.name, brand: FREEKIT_BRAND, locale, fkMeta, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: true, tools: staticToolItems() };
  }

  try {
    const db = await createDatabase(env);
    try {
      const installed = await queryOne<{ id: number }>(db, "SELECT id FROM system_installation WHERE id = 1");
      if (!installed) return { demo: false, installed: false, siteName: null, brand: FREEKIT_BRAND, locale, fkMeta, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false, tools: staticToolItems() };
      const host = new URL(request.url).hostname.toLowerCase();
      const site = await queryOne<{ id: string; name: string }>(db, `SELECT s.id, s.name FROM sites s JOIN site_domains d ON d.site_id = s.id WHERE d.hostname = ? AND d.verified_at IS NOT NULL AND s.status = 'active' LIMIT 1`, [host]);
      if (!site) return { demo: false, installed: true, siteName: null, brand: FREEKIT_BRAND, locale, fkMeta, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false, tools: staticToolItems() };
      const [page, theme, store, toolsModule, toolState, usage] = await Promise.all([
        queryOne<HomePage>(db, `SELECT c.id, c.title, c.body, c.slug, d.document_json, seo.meta_title, seo.meta_description, seo.canonical_url, seo.robots_index FROM content_items c LEFT JOIN page_documents d ON d.site_id = c.site_id AND d.content_id = c.id LEFT JOIN site_seo seo ON seo.site_id = c.site_id AND seo.content_id = c.id WHERE c.site_id = ? AND c.type = 'page' AND c.slug = 'home' AND c.status = 'published' LIMIT 1`, [site.id]),
        resolveActiveTheme(db, site.id),
        queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", [site.id]),
        queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.tools'", [site.id]),
        loadSiteToolState(db, site.id),
        toolUsageSnapshot(db, site.id, todayUtc()),
      ]);
      const schemaRows = await queryRows<SchemaRow>(db, `SELECT ie.extension_id, ef.file_path, ef.content_json FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id WHERE ie.site_id = ? AND ie.status = 'active' AND ef.file_type = 'block-schema'`, [site.id]);
      const extensionSchemas = schemaRows.map((row) => parseExtensionBlockSchema(row.content_json, row.extension_id, row.file_path));
      const tools: ToolItem[] = toolItemsForState(enabledTools(toolState), usage);
      return { demo: false, installed: true, siteName: site.name, brand: site.name || FREEKIT_BRAND, locale, fkMeta, page, document: page ? parsePageDocument(page.document_json, extensionSchemas) : null, extensionSchemas, theme, storeEnabled: store?.status === "active", toolsEnabled: toolsModule?.status === "active", tools };
    } finally { db.close(); }
  } catch {
    return { demo: false, installed: false, siteName: null, brand: FREEKIT_BRAND, locale, fkMeta, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false, tools: staticToolItems() };
  }
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  if (data?.page && data?.siteName) {
    return [
      { title: `${data.page.meta_title?.trim() || data.page.title} | ${data.siteName}` },
      ...(data.page.meta_description ? [{ name: "description", content: data.page.meta_description }] : []),
      ...(data.page.robots_index === 0 ? [{ name: "robots", content: "noindex,nofollow" }] : []),
      ...(data.page.canonical_url ? [{ tagName: "link", rel: "canonical", href: data.page.canonical_url }] : []),
    ];
  }
  return [
    { title: data?.fkMeta.title ?? "FreeKit — Free Online Tools Hub" },
    { name: "description", content: data?.fkMeta.description ?? "Free online tools to make your life easier." },
  ];
}

export default function Home({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  // CMS-managed home page — preserved exactly as before.
  if (loaderData.page && loaderData.siteName && loaderData.document) {
    return <main className={`public-shell page-shell theme-${loaderData.theme}`} data-theme={loaderData.theme}>
      <header className="topbar container"><Link className="brand" to="/"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><nav className="public-nav">{loaderData.storeEnabled && <Link to="/shop">فروشگاه</Link>}<Link to="/login" className="button button-quiet">مدیریت</Link></nav></header>
      <article className="public-article container"><span className="eyebrow">{loaderData.siteName}</span><h1>{loaderData.page.title}</h1>{loaderData.document.blocks.length ? <PageBlocks document={loaderData.document} extensionSchemas={loaderData.extensionSchemas}/> : <div className="article-body">{loaderData.page.body.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<p className="creator">Created by {PRODUCT_IDENTITY.creator} · Powered by NexaOS</p></article>
    </main>;
  }

  // FreeKit hub (default public home).
  return (
    <FreeKitShell brand={loaderData.brand || FREEKIT_BRAND} tools={loaderData.tools}>
      <FreeKitHome tools={loaderData.tools} />
    </FreeKitShell>
  );
}
