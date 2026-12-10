import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { readSession } from "../../../../packages/security/src/session";
interface MediaFileRow extends Record<string, unknown> { id: string; object_key: string; mime_type: string; visibility: string; sha256: string; filename: string; }
export async function loader({ request, params, context }: { request: Request; params: { fileId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context);
  const fileId = params.fileId ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(fileId) || !env.MEDIA_BUCKET) throw new Response("Not found", { status: 404 });
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname);
    if (!site) throw new Response("Not found", { status: 404 });
    const file = await queryOne<MediaFileRow>(db, "SELECT id, object_key, mime_type, visibility, sha256, filename FROM media_files WHERE id = ? AND site_id = ? AND status = 'active'", [fileId, site.id]);
    if (!file) throw new Response("Not found", { status: 404 });
    if (file.visibility === "private") {
      const session = await readSession(request, env);
      if (!session || session.siteId !== site.id || !["owner", "administrator", "editor", "author"].includes(session.role)) throw new Response("Not found", { status: 404 });
    }
    const object = await env.MEDIA_BUCKET.get(file.object_key);
    if (!object) throw new Response("Not found", { status: 404 });
    const safeName = file.filename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 120) || "download";
    const headers = new Headers({
      "Content-Type": file.mime_type,
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Content-Length": String(object.size),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": file.visibility === "public" ? "public, max-age=0, must-revalidate" : "private, no-store",
      "Referrer-Policy": "no-referrer",
      "ETag": `"${file.sha256}"`,
    });
    return new Response(object.body, { status: 200, headers });
  } finally { db.close(); }
}
