import { Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { parsePageDocument } from "../../../../packages/platform/src/page-builder/schema";
import { parseExtensionBlockSchema, type ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";
import { PageBlocks } from "../components/page-blocks";
interface PreviewPage extends Record<string, unknown> { id: string; title: string; body: string; slug: string; document_json: string | null; }
interface SchemaRow extends Record<string, unknown> { extension_id: string; file_path: string; content_json: string; }
export async function loader({ request, params, context }: { request: Request; params: { contentId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context); const session = await requireUser(request, env); requireMinimumRole(session, "editor");
  const id = params.contentId ?? ""; if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Response("Not found", { status: 404 });
  const db = await createDatabase(env);
  try {
    const page = await queryOne<PreviewPage>(db, "SELECT id, title, body, slug, document_json FROM content_items WHERE id = ? AND site_id = ? AND type = 'page'", [id, session.siteId]);
    if (!page) throw new Response("Not found", { status: 404 });
    const rows = await queryRows<SchemaRow>(db, `SELECT ie.extension_id, ef.file_path, ef.content_json FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id WHERE ie.site_id = ? AND ie.status = 'active' AND ef.file_type = 'block-schema'`, [session.siteId]);
    const extensionSchemas: ExtensionBlockSchema[] = rows.map((row) => parseExtensionBlockSchema(row.content_json, row.extension_id, row.file_path));
    return { page, document: parsePageDocument(page.document_json, extensionSchemas), extensionSchemas };
  } finally { db.close(); }
}
export default function AdminPreview({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return <main className="public-shell page-shell"><header className="topbar container"><Link className="brand" to="/admin/builder"><span className="brand-mark">N</span><span>NexaOS Preview</span></Link><Link className="button button-primary" to={`/admin/builder/${loaderData.page.id}`}>بازگشت به ویرایش</Link></header><article className="public-article container"><span className="eyebrow">PRIVATE PREVIEW · NOT PUBLIC</span><h1>{loaderData.page.title}</h1>{loaderData.document.blocks.length ? <PageBlocks document={loaderData.document} extensionSchemas={loaderData.extensionSchemas}/> : <div className="article-body">{loaderData.page.body.split(/\n{2,}/).map((text, index) => <p key={index}>{text}</p>)}</div>}<p className="creator">Created by Dr.Hamid</p></article></main>;
}
