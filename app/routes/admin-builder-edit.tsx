import { Form, Link } from "react-router";
import { createDatabase, queryOne, queryRows } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { requireUser } from "../../../../packages/security/src/auth";
import { requireMinimumRole } from "../../../../packages/security/src/authorization";
import { readCookie, CSRF_COOKIE } from "../../../../packages/security/src/http";
import { verifyCsrfHash } from "../../../../packages/security/src/session";
import { readBoundedUrlEncodedForm } from "../../../../packages/security/src/forms";
import { createBlock, createExtensionBlock, parsePageDocument, validatePageDocument, type PageBlock, type BuiltinPageBlockType } from "../../../../packages/platform/src/page-builder/schema";
import { parseExtensionBlockSchema, type ExtensionBlockSchema } from "../../../../packages/platform/src/extensions/block-schema";
import { requireExtensionActive, isExtensionActive } from "../../../../packages/platform/src/marketplace/guards";

interface PageRow extends Record<string, unknown> { id: string; title: string; slug: string; status: string; body: string; document_json: string | null; }
interface SeoRow extends Record<string, unknown> { meta_title: string; meta_description: string; canonical_url: string; robots_index: number; }
interface MediaOption extends Record<string, unknown> { id: string; filename: string; }
interface ExtensionSchemaRow extends Record<string, unknown> { extension_id: string; file_path: string; content_json: string; }
const blockTypes: BuiltinPageBlockType[] = ["hero", "heading", "paragraph", "button", "image", "columns", "quote", "divider", "spacer", "list", "card", "cta", "testimonial"];

async function loadExtensionBlockSchemas(db: Awaited<ReturnType<typeof createDatabase>>, siteId: string): Promise<ExtensionBlockSchema[]> {
  const rows = await queryRows<ExtensionSchemaRow>(db, `SELECT ie.extension_id, ef.file_path, ef.content_json
    FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id
    WHERE ie.site_id = ? AND ie.status = 'active' AND ef.file_type = 'block-schema'
    ORDER BY ie.extension_id, ef.file_path`, [siteId]);
  return rows.map((row) => parseExtensionBlockSchema(row.content_json, row.extension_id, row.file_path));
}

export async function loader({ request, params, context }: { request: Request; params: { contentId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "editor");
  const contentId = params.contentId ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(contentId)) throw new Response("صفحه پیدا نشد.", { status: 404 });
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.page-builder");
    const [seoEnabled, page, media, extensionSchemas] = await Promise.all([
      isExtensionActive(db, session.siteId, "nexa.seo"),
      queryOne<PageRow>(db, `SELECT c.id, c.title, c.slug, c.status, c.body, d.document_json
        FROM content_items c LEFT JOIN page_documents d ON d.site_id = c.site_id AND d.content_id = c.id
        WHERE c.id = ? AND c.site_id = ? AND c.type = 'page' LIMIT 1`, [contentId, session.siteId]),
      queryRows<MediaOption>(db, "SELECT id, filename FROM media_assets WHERE site_id = ? AND status = 'active' AND visibility = 'public' ORDER BY created_at DESC LIMIT 100", [session.siteId]),
      loadExtensionBlockSchemas(db, session.siteId),
    ]);
    if (!page) throw new Response("صفحه پیدا نشد.", { status: 404 });
    const seo = await queryOne<SeoRow>(db, "SELECT meta_title, meta_description, canonical_url, robots_index FROM site_seo WHERE site_id = ? AND content_id = ?", [session.siteId, contentId]);
    return { page, document: parsePageDocument(page.document_json, extensionSchemas), seo, seoEnabled, csrfToken: readCookie(request, CSRF_COOKIE) ?? "", blockTypes, media, extensionSchemas };
  } finally { db.close(); }
}

export async function action({ request, params, context }: { request: Request; params: { contentId?: string }; context: unknown }) {
  const env = getRuntimeEnv(context);
  const session = await requireUser(request, env);
  requireMinimumRole(session, "editor");
  const contentId = params.contentId ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(contentId)) throw new Response("صفحه پیدا نشد.", { status: 404 });
  const form = await readBoundedUrlEncodedForm(request, 32_768);
  await verifyCsrfHash(request, session, env, String(form.get("_csrf") ?? ""));
  const db = await createDatabase(env);
  try {
    await requireExtensionActive(db, session.siteId, "nexa.page-builder");
    const extensionSchemas = await loadExtensionBlockSchemas(db, session.siteId);
    const page = await queryOne<PageRow>(db, `SELECT c.id, c.title, c.slug, c.status, c.body, d.document_json
      FROM content_items c LEFT JOIN page_documents d ON d.site_id = c.site_id AND d.content_id = c.id
      WHERE c.id = ? AND c.site_id = ? AND c.type = 'page' LIMIT 1`, [contentId, session.siteId]);
    if (!page) throw new Response("صفحه پیدا نشد.", { status: 404 });
    const document = parsePageDocument(page.document_json, extensionSchemas);
    const operation = String(form.get("operation") ?? "");
    if (operation === "seo") {
      await requireExtensionActive(db, session.siteId, "nexa.seo");
      const metaTitle = String(form.get("metaTitle") ?? "").trim();
      const metaDescription = String(form.get("metaDescription") ?? "").trim();
      const canonicalUrl = String(form.get("canonicalUrl") ?? "").trim();
      const robotsIndex = form.has("robotsIndex") ? "1" : "0";
      if (metaTitle.length > 70 || metaDescription.length > 170) return { error: "عنوان یا توضیحات SEO بیش از حد مجاز است." };
      if (canonicalUrl) {
        let parsed: URL;
        try { parsed = new URL(canonicalUrl); } catch { return { error: "Canonical URL معتبر نیست." }; }
        if (parsed.protocol !== "https:" || parsed.username || parsed.password || canonicalUrl.length > 500 || /[\s<>]/.test(canonicalUrl)) return { error: "Canonical URL باید یک آدرس HTTPS معتبر و بدون اطلاعات کاربری باشد." };
      }
      const now = Date.now();
      await db.batch([
        { sql: `INSERT INTO site_seo (id, site_id, content_id, meta_title, meta_description, canonical_url, robots_index, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(site_id, content_id) DO UPDATE SET meta_title = excluded.meta_title, meta_description = excluded.meta_description, canonical_url = excluded.canonical_url, robots_index = excluded.robots_index, updated_at = excluded.updated_at`, args: [crypto.randomUUID(), session.siteId, contentId, metaTitle, metaDescription, canonicalUrl, Number(robotsIndex), now] },
        { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'seo.metadata.updated', 'page', ?, '{}', ?)`, args: [crypto.randomUUID(), session.userId, contentId, now] },
      ], "immediate");
      return Response.redirect(new URL(`/admin/builder/${contentId}`, request.url), 303);
    }
    if (operation === "add") {
      const type = String(form.get("blockType") ?? "");
      if (blockTypes.includes(type as BuiltinPageBlockType)) {
        const values: Record<string, unknown> = {};
        if (type === "image") values.assetId = String(form.get("assetId") ?? "");
        document.blocks.push(createBlock(type as BuiltinPageBlockType, values));
      } else {
        const schema = extensionSchemas.find((item) => item.type === type);
        if (!schema) return { error: "بلوک افزونه معتبر یا فعال نیست." };
        document.blocks.push(createExtensionBlock(schema));
      }
    } else if (operation === "remove" || operation === "up" || operation === "down") {
      const blockId = String(form.get("blockId") ?? "");
      const index = document.blocks.findIndex((block) => block.id === blockId);
      if (index < 0) return { error: "بلوک پیدا نشد." };
      if (operation === "remove") document.blocks.splice(index, 1);
      else {
        const target = operation === "up" ? index - 1 : index + 1;
        if (target >= 0 && target < document.blocks.length) [document.blocks[index], document.blocks[target]] = [document.blocks[target], document.blocks[index]];
      }
    } else if (operation === "update") {
      const blockId = String(form.get("blockId") ?? "");
      const block = document.blocks.find((item) => item.id === blockId);
      if (!block) return { error: "بلوک پیدا نشد." };
      const updated: Record<string, unknown> = { ...block.props };
      const fields: Record<string, string> = {
        hero: "title,subtitle,buttonLabel,buttonHref", heading: "text,level", paragraph: "text", quote: "text",
        button: "label,href", image: "assetId,alt", columns: "leftTitle,leftText,rightTitle,rightText", spacer: "height", divider: "",
        list: "items", card: "title,text,assetId,imageAlt,linkLabel,href", cta: "title,text,buttonLabel,buttonHref", testimonial: "quote,person,role",
      };
      const extensionSchema = extensionSchemas.find((item) => item.type === block.type);
      const fieldNames = extensionSchema ? extensionSchema.fields.map((field) => field.name) : (fields[block.type] ?? "").split(",").filter(Boolean);
      if (!extensionSchema && !Object.hasOwn(fields, block.type)) return { error: "افزونه این بلوک غیرفعال است؛ فقط می‌توانید آن را حذف یا جابه‌جا کنید." };
      for (const key of fieldNames) {
        const value = form.get(key);
        if (value !== null) updated[key] = key === "level" || key === "height" ? Number(value) : String(value);
      }
      const validated = validatePageDocument({ schemaVersion: 1, blocks: [{ ...block, props: updated }] }, extensionSchemas).blocks[0];
      document.blocks = document.blocks.map((item) => item.id === blockId ? validated : item);
    } else return { error: "عملیات نامعتبر است." };

    const validated = validatePageDocument(document, extensionSchemas);
    const imageIds = new Set<string>();
    for (const block of validated.blocks) {
      if (block.type === "image") imageIds.add(String(block.props.assetId));
      if (block.type === "card" && block.props.assetId) imageIds.add(String(block.props.assetId));
      const schema = extensionSchemas.find((item) => item.type === block.type);
      for (const field of schema?.fields ?? []) if (field.type === "image" && block.props[field.name]) imageIds.add(String(block.props[field.name]));
    }
    for (const assetId of imageIds) {
      const asset = await queryOne<{ id: string }>(db, "SELECT id FROM media_assets WHERE id = ? AND site_id = ? AND status = 'active' AND visibility = 'public'", [assetId, session.siteId]);
      if (!asset) return { error: "تصویر یکی از بلوک‌ها در کتابخانه رسانه این سایت وجود ندارد." };
    }
    const now = Date.now();
    await db.batch([
      { sql: `INSERT INTO page_documents (id, site_id, content_id, schema_version, document_json, updated_by, created_at, updated_at)
              VALUES (?, ?, ?, 1, ?, ?, ?, ?)
              ON CONFLICT(site_id, content_id) DO UPDATE SET document_json = excluded.document_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
        args: [crypto.randomUUID(), session.siteId, contentId, JSON.stringify(validated), session.userId, now, now] },
      { sql: "UPDATE content_items SET updated_at = ? WHERE id = ? AND site_id = ?", args: [now, contentId, session.siteId] },
      { sql: `INSERT INTO audit_events (id, actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, 'page_builder.saved', 'page', ?, ?, ?)`,
        args: [crypto.randomUUID(), session.userId, contentId, JSON.stringify({ blockCount: validated.blocks.length }), now] },
    ], "immediate");
  } catch (error) {
    if (error instanceof Response) throw error;
    return { error: error instanceof Error ? error.message.slice(0, 240) : "ذخیره صفحه انجام نشد." };
  } finally { db.close(); }
  return Response.redirect(new URL(`/admin/builder/${contentId}`, request.url), 303);
}

function MediaSelect({ name, label, value, media }: { name: string; label: string; value: string; media: MediaOption[] }) {
  return <label>{label}<select name={name} defaultValue={value}><option value="">انتخاب رسانه</option>{media.map((item) => <option value={item.id} key={item.id}>{item.filename} · {item.id.slice(0, 8)}</option>)}</select></label>;
}
function BlockEditor({ block, csrfToken, media, extensionSchemas }: { block: PageBlock; csrfToken: string; media: MediaOption[]; extensionSchemas: ExtensionBlockSchema[] }) {
  const p = block.props;
  const extensionSchema = extensionSchemas.find((item) => item.type === block.type);
  const field = (key: string, label: string, multiline = false) => <label>{label}{multiline ? <textarea name={key} rows={3} defaultValue={String(p[key] ?? "")} maxLength={5000}/> : <input name={key} defaultValue={String(p[key] ?? "")} maxLength={1000}/>}</label>;
  const canEdit = !String(block.type).startsWith("ext:") || Boolean(extensionSchema);
  return <section className="builder-block-card"><div className="builder-block-head"><strong>{extensionSchema?.title ?? block.type}</strong><code>{block.id.slice(0, 8)}</code></div>
    {canEdit ? <Form method="post" className="form-stack builder-block-fields"><input type="hidden" name="_csrf" value={csrfToken}/><input type="hidden" name="operation" value="update"/><input type="hidden" name="blockId" value={block.id}/>
      {block.type === "hero" && <>{field("title", "عنوان")}{field("subtitle", "زیرعنوان", true)}{field("buttonLabel", "متن دکمه")}{field("buttonHref", "پیوند دکمه")}</>}
      {block.type === "heading" && <>{field("text", "عنوان")}{field("level", "سطح تیتر (۲، ۳ یا ۴")}</>}
      {(block.type === "paragraph" || block.type === "quote") && field("text", "متن", true)}
      {block.type === "button" && <>{field("label", "متن دکمه")}{field("href", "پیوند")}</>}
      {block.type === "image" && <><MediaSelect name="assetId" label="تصویر" value={String(p.assetId ?? "")} media={media}/>{field("alt", "متن جایگزین")}</>}
      {block.type === "columns" && <>{field("leftTitle", "عنوان ستون اول")}{field("leftText", "متن ستون اول", true)}{field("rightTitle", "عنوان ستون دوم")}{field("rightText", "متن ستون دوم", true)}</>}
      {block.type === "spacer" && field("height", "ارتفاع فاصله (۸ تا ۲۴۰ پیکسل")}
      {block.type === "list" && field("items", "هر مورد را در یک خط بنویسید", true)}
      {block.type === "card" && <>{field("title", "عنوان کارت")}{field("text", "توضیحات", true)}<MediaSelect name="assetId" label="تصویر" value={String(p.assetId ?? "")} media={media}/>{field("imageAlt", "متن جایگزین تصویر")}{field("linkLabel", "متن پیوند")}{field("href", "پیوند")}</>}
      {block.type === "cta" && <>{field("title", "عنوان")}{field("text", "توضیحات", true)}{field("buttonLabel", "متن دکمه")}{field("buttonHref", "پیوند دکمه")}</>}
      {block.type === "testimonial" && <>{field("quote", "متن نقل‌قول", true)}{field("person", "نام شخص")}{field("role", "سمت یا عنوان")}</>}
      {extensionSchema?.fields.map((item) => item.type === "image"
        ? <MediaSelect key={item.name} name={item.name} label={item.label} value={String(p[item.name] ?? item.defaultValue)} media={media}/>
        : <label key={item.name}>{item.label}{item.type === "textarea" ? <textarea name={item.name} rows={3} maxLength={item.maxLength} defaultValue={String(p[item.name] ?? item.defaultValue)}/> : <input name={item.name} type={item.type === "url" ? "url" : "text"} maxLength={item.maxLength} defaultValue={String(p[item.name] ?? item.defaultValue)}/>}</label>)}
      <button className="button button-secondary" type="submit">ذخیره بلوک</button>
    </Form> : <p className="notice">افزونه مربوط به این بلوک غیرفعال است؛ برای حفظ محتوای صفحه، بلوک فقط قابل جابه‌جایی یا حذف است.</p>}
    <div className="builder-block-actions">{["up", "down", "remove"].map((operation) => <Form method="post" key={operation}><input type="hidden" name="_csrf" value={csrfToken}/><input type="hidden" name="operation" value={operation}/><input type="hidden" name="blockId" value={block.id}/><button className={operation === "remove" ? "mini-action danger-action" : "mini-action"} type="submit">{operation === "up" ? "بالا" : operation === "down" ? "پایین" : "حذف"}</button></Form>)}</div>
  </section>;
}

export default function AdminBuilderEdit({ loaderData, actionData }: { loaderData: Awaited<ReturnType<typeof loader>>; actionData?: { error?: string } }) {
  const options = [...loaderData.blockTypes.map((type) => ({ value: type, label: type })), ...loaderData.extensionSchemas.map((schema) => ({ value: schema.type, label: `${schema.title} · ${schema.extensionId}` }))];
  return <>
    <div className="page-heading"><div><span className="eyebrow">PAGE BUILDER</span><h1>{loaderData.page.title}</h1><p className="muted">/{loaderData.page.slug} · {loaderData.page.status === "published" ? "منتشرشده" : "پیش‌نویس"}</p></div><div className="row-actions"><Link className="button button-secondary" to={`/admin/preview/${loaderData.page.id}`}>پیش‌نمایش</Link><Link className="button button-secondary" to="/admin/builder">بازگشت به صفحات</Link></div></div>
    {actionData?.error && <div className="notice notice-error">{actionData.error}</div>}
    <section className="panel builder-add-panel"><h2>افزودن بلوک</h2><Form method="post" className="builder-add-form"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="add"/><label>نوع بلوک<select name="blockType">{options.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><label>تصویر اولیه بلوک (در صورت انتخاب بلوک تصویر)<select name="assetId"><option value="">انتخاب تصویر</option>{loaderData.media.map((item) => <option value={item.id} key={item.id}>{item.filename}</option>)}</select></label><button className="button button-primary" type="submit">افزودن بلوک</button></Form><p className="muted small-note">بلوک‌ها شامل Hero، تیتر، متن، دکمه، تصویر، ستون، نقل‌قول، فهرست، کارت، CTA و نظر مشتری هستند. HTML و JavaScript دلخواه اجرا نمی‌شود.</p></section>
    <div className="builder-list">{loaderData.document.blocks.length === 0 ? <section className="panel empty-state">هنوز بلوکی وجود ندارد. از بخش بالا یک بلوک اضافه کنید.</section> : loaderData.document.blocks.map((block) => <BlockEditor key={block.id} block={block} csrfToken={loaderData.csrfToken} media={loaderData.media} extensionSchemas={loaderData.extensionSchemas}/>)}</div>
    {loaderData.seoEnabled && <section className="panel seo-editor"><h2>تنظیمات SEO صفحه</h2><Form method="post" className="form-stack"><input type="hidden" name="_csrf" value={loaderData.csrfToken}/><input type="hidden" name="operation" value="seo"/><label>عنوان موتور جستجو<input name="metaTitle" maxLength={70} defaultValue={loaderData.seo?.meta_title ?? loaderData.page.title}/></label><label>توضیحات موتور جستجو<textarea name="metaDescription" rows={3} maxLength={170} defaultValue={loaderData.seo?.meta_description ?? ""}/></label><label>Canonical URL<input name="canonicalUrl" type="url" maxLength={500} defaultValue={loaderData.seo?.canonical_url ?? ""} placeholder="https://example.com/page"/></label><label className="checkbox-label"><input type="checkbox" name="robotsIndex" value="1" defaultChecked={loaderData.seo?.robots_index !== 0}/> اجازه ایندکس توسط موتورهای جستجو</label><button className="button button-secondary" type="submit">ذخیره تنظیمات SEO</button></Form></section>}
  </>;
}
