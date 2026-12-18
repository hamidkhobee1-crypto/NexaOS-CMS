import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { readSession } from "../../../../packages/security/src/session";
import { getMediaObject, mediaObjectBody } from "../../../../packages/platform/src/media/object-store";

interface MediaLookup extends Record<string, unknown> { id: string; object_key: string; mime_type: string; visibility: string; sha256: string; filename: string; }
export async function loader({ request, params, context }: { request: Request; params: { assetId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context);
  const assetId = params.assetId ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(assetId)) throw new Response("Not found", { status: 404 });
  const host = new URL(request.url).hostname.toLowerCase();
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, host);
    if (!site) throw new Response("Not found", { status: 404 });
    const asset = await queryOne<MediaLookup>(db, `SELECT id, object_key, mime_type, visibility, sha256, filename FROM media_assets WHERE id = ? AND site_id = ? AND status = 'active' LIMIT 1`, [assetId, site.id]);
    if (!asset) throw new Response("Not found", { status: 404 });
    if (asset.visibility === "private") {
      const session = await readSession(request, env);
      if (!session || session.siteId !== site.id || !["owner", "administrator", "editor", "author"].includes(session.role)) throw new Response("Not found", { status: 404 });
    }
    const object = await getMediaObject(db, asset.object_key);
    if (!object) throw new Response("Not found", { status: 404 });
    const headers = new Headers({
      "Content-Type": asset.mime_type,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": `inline; filename="${asset.filename.replace(/[^a-zA-Z0-9._-]/g, "-")}"`,
      "ETag": `"${asset.sha256}"`,
      "Cache-Control": asset.visibility === "public" ? "public, max-age=0, must-revalidate" : "private, no-store",
      "Referrer-Policy": "no-referrer",
    });
    if (request.headers.get("If-None-Match") === headers.get("ETag") && asset.visibility === "public") return new Response(null, { status: 304, headers });
    headers.set("Content-Length", String(object.byteSize));
    return new Response(mediaObjectBody(object), { status: 200, headers });
  } finally { db.close(); }
}
