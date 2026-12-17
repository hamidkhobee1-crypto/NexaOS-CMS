import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";
import { parsePageDocument } from "../../../../packages/platform/src/page-builder/schema";
import { parseExtensionBlockSchema, type ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { PageBlocks } from "../components/page-blocks";

interface HomePage extends Record<string, unknown> { id: string; title: string; body: string; slug: string; document_json: string | null; meta_title: string | null; meta_description: string | null; canonical_url: string | null; robots_index: number | null; }
interface SchemaRow extends Record<string, unknown> { extension_id: string; file_path: string; content_json: string; }
export async function loader({ request, context }: { request: Request; context: unknown }) {
  try {
    const db = await createDatabase(getRuntimeEnv(context));
    try {
      const installed = await queryOne<{ id: number }>(db, "SELECT id FROM system_installation WHERE id = 1");
      if (!installed) return { installed: false, siteName: null, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false };
      const host = new URL(request.url).hostname.toLowerCase();
      const site = await queryOne<{ id: string; name: string }>(db, `SELECT s.id, s.name FROM sites s JOIN site_domains d ON d.site_id = s.id WHERE d.hostname = ? AND d.verified_at IS NOT NULL AND s.status = 'active' LIMIT 1`, [host]);
      if (!site) return { installed: true, siteName: null, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false };
      const [page, theme, store, toolsModule] = await Promise.all([
        queryOne<HomePage>(db, `SELECT c.id, c.title, c.body, c.slug, d.document_json, seo.meta_title, seo.meta_description, seo.canonical_url, seo.robots_index FROM content_items c LEFT JOIN page_documents d ON d.site_id = c.site_id AND d.content_id = c.id LEFT JOIN site_seo seo ON seo.site_id = c.site_id AND seo.content_id = c.id WHERE c.site_id = ? AND c.type = 'page' AND c.slug = 'home' AND c.status = 'published' LIMIT 1`, [site.id]),
        resolveActiveTheme(db, site.id),
        queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.commerce'", [site.id]),
        queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = 'nexa.tools'", [site.id]),
      ]);
      const schemaRows = await queryRows<SchemaRow>(db, `SELECT ie.extension_id, ef.file_path, ef.content_json FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id WHERE ie.site_id = ? AND ie.status = 'active' AND ef.file_type = 'block-schema'`, [site.id]);
      const extensionSchemas = schemaRows.map((row) => parseExtensionBlockSchema(row.content_json, row.extension_id, row.file_path));
      return { installed: true, siteName: site.name, page, document: page ? parsePageDocument(page.document_json, extensionSchemas) : null, extensionSchemas, theme, storeEnabled: store?.status === "active", toolsEnabled: toolsModule?.status === "active" };
    } finally { db.close(); }
  } catch {
    return { installed: false, siteName: null, page: null, document: null, extensionSchemas: [] as ExtensionBlockSchema[], theme: "nexa-default", storeEnabled: false, toolsEnabled: false };
  }
}
export function meta({ data }: { data?: Awaited<ReturnType<typeof loader>> }) {
  if (data?.page) return [{ title: `${data.page.meta_title?.trim() || data.page.title} | ${data.siteName}` }, ...(data.page.meta_description ? [{ name: "description", content: data.page.meta_description }] : []), ...(data.page.robots_index === 0 ? [{ name: "robots", content: "noindex,nofollow" }] : []), ...(data.page.canonical_url ? [{ tagName: "link", rel: "canonical", href: data.page.canonical_url }] : [])];
  return [{ title: `${data?.siteName ?? "NexaOS"} | NexaOS` }];
}
export default function Home({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  if (loaderData.page && loaderData.siteName && loaderData.document) {
    return <main className={`public-shell page-shell theme-${loaderData.theme}`} data-theme={loaderData.theme}>
      <header className="topbar container"><Link className="brand" to="/"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><nav className="public-nav">{loaderData.storeEnabled && <Link to="/shop">فروشگاه</Link>}<Link to="/login" className="button button-quiet">مدیریت</Link></nav></header>
      <article className="public-article container"><span className="eyebrow">{loaderData.siteName}</span><h1>{loaderData.page.title}</h1>{loaderData.document.blocks.length ? <PageBlocks document={loaderData.document} extensionSchemas={loaderData.extensionSchemas}/> : <div className="article-body">{loaderData.page.body.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<p className="creator">Created by {PRODUCT_IDENTITY.creator} · Powered by NexaOS</p></article>
    </main>;
  }
  return <main className="public-shell theme-nexa-default" data-theme="nexa-default">
    <header className="topbar container"><Link to="/" className="brand"><span className="brand-mark">N</span><span>NexaOS</span></Link><div className="top-actions">{loaderData.installed ? <Link className="button button-quiet" to="/login">ورود مدیریت</Link> : <Link className="button button-primary" to="/setup">راه‌اندازی سیستم</Link>}</div></header>
    <section className="hero container"><div className="hero-copy"><span className="eyebrow">MODULAR WEBSITE OPERATING SYSTEM</span><h1>{loaderData.siteName ?? "یک هسته قدرتمند؛ آزادی کامل در توسعه وب‌سایت"}</h1><p>زیرساخت مستقل برای ساخت و مدیریت وب‌سایت‌ها، با هسته ماژولار، صفحه‌ساز بصری، کتابخانه رسانه و فروشگاه قابل توسعه.</p><div className="hero-actions">{loaderData.installed ? <Link className="button button-primary" to="/login">ورود به مدیریت <span>←</span></Link> : <Link className="button button-primary" to="/setup">شروع نصب <span>←</span></Link>}{loaderData.storeEnabled && <Link className="button button-secondary" to="/shop">مشاهده فروشگاه</Link>}</div></div>
      <div className="hero-visual" aria-label="معماری سه‌لایه NexaOS"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="core-card"><span className="core-icon">N</span><strong>NexaOS</strong><small>Independent Core</small></div><div className="orbit-label label-top">CORE</div><div className="orbit-label label-left">PLATFORM</div><div className="orbit-label label-right">ECOSYSTEM</div></div>
    </section>
    <section className="feature-grid container"><article className="feature-card"><span>01</span><h2>هسته مستقل</h2><p>منطق مرکزی از ماژول‌ها جداست و توسعه قابلیت‌ها هسته را تغییر نمی‌دهد.</p></article><article className="feature-card"><span>02</span><h2>صفحه‌ساز بصری</h2><p>ساخت صفحات با بلوک‌های قابل تنظیم، پیش‌نمایش و انتشار کنترل‌شده.</p></article><article className="feature-card"><span>03</span><h2>امنیت افزونه</h2><p>افزونه‌های Declarative بدون اجرای کد ناشناس در Worker نصب می‌شوند.</p></article></section>
    <footer className="site-footer container"><span>{PRODUCT_IDENTITY.product} · Independent deployment</span><strong>Created by {PRODUCT_IDENTITY.creator}</strong></footer>
  </main>;
}
