import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { parsePageDocument } from "../../../../packages/platform/src/page-builder/schema";
import { parseExtensionBlockSchema, type ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";
import { PageBlocks } from "../components/page-blocks";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";

interface PageRow extends Record<string, unknown> {
  id: string; title: string; body: string; updated_at: number; document_json: string | null;
  meta_title: string | null; meta_description: string | null; canonical_url: string | null; robots_index: number | null;
}
interface ExtensionSchemaRow extends Record<string, unknown> { extension_id: string; file_path: string; content_json: string; }
export async function loader({ request, params, context }: { request: Request; params: { slug?: string }; context: unknown }) {
  const slug = params.slug ?? "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Response("Not found", { status: 404 });
  const host = new URL(request.url).hostname.toLowerCase();
  const db = await createDatabase(getRuntimeEnv(context));
  try {
    const site = await queryOne<{ id: string; name: string }>(db, `SELECT s.id, s.name FROM sites s
      JOIN site_domains d ON d.site_id = s.id
      WHERE d.hostname = ? AND s.status = 'active' AND d.verified_at IS NOT NULL LIMIT 1`, [host]);
    if (!site) throw new Response("Not found", { status: 404 });
    const page = await queryOne<PageRow>(db, `SELECT c.id, c.title, c.body, c.updated_at, d.document_json,
      seo.meta_title, seo.meta_description, seo.canonical_url, seo.robots_index
      FROM content_items c
      LEFT JOIN page_documents d ON d.site_id = c.site_id AND d.content_id = c.id
      LEFT JOIN site_seo seo ON seo.site_id = c.site_id AND seo.content_id = c.id
      WHERE c.site_id = ? AND c.slug = ? AND c.type = 'page' AND c.status = 'published' LIMIT 1`, [site.id, slug]);
    if (!page) throw new Response("Not found", { status: 404 });
    const schemaRows = await queryRows<ExtensionSchemaRow>(db, `SELECT ie.extension_id, ef.file_path, ef.content_json
      FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id
      WHERE ie.site_id = ? AND ie.status = 'active' AND ef.file_type = 'block-schema'`, [site.id]);
    const extensionSchemas: ExtensionBlockSchema[] = schemaRows.map((row) => parseExtensionBlockSchema(row.content_json, row.extension_id, row.file_path));
    const theme = await resolveActiveTheme(db, site.id);
    return { siteName: site.name, page, document: parsePageDocument(page.document_json, extensionSchemas), extensionSchemas, theme };
  } finally { db.close(); }
}
export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  if (!data) return [{ title: "صفحه پیدا نشد | NexaOS" }];
  const page = data.page;
  const title = page.meta_title?.trim() || page.title;
  const result: Array<Record<string, string>> = [{ title: `${title} | ${data.siteName}` }];
  if (page.meta_description) result.push({ name: "description", content: page.meta_description });
  if (page.robots_index === 0) result.push({ name: "robots", content: "noindex,nofollow" });
  if (page.canonical_url) result.push({ tagName: "link", rel: "canonical", href: page.canonical_url });
  return result;
}
export default function PublicPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { page, document } = loaderData;
  return (
    <main className={`public-shell page-shell theme-${loaderData.theme}`} data-theme={loaderData.theme}>
      <header className="topbar container"><Link to="/" className="brand"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link><Link to="/login" className="button button-quiet">مدیریت</Link></header>
      <article className="public-article container"><span className="eyebrow">PUBLISHED PAGE</span><h1>{page.title}</h1>{document.blocks.length > 0 ? <PageBlocks document={document} extensionSchemas={loaderData.extensionSchemas}/> : <div className="article-body">{page.body.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<p className="creator">Created by Dr.Hamid · Powered by NexaOS</p></article>
    </main>
  );
}
