export interface SiteExportDatabase {
  execute(input: { sql: string; args: Array<string | number | null> }): Promise<{ rows: unknown[] }>;
}

const MAX_ROWS_PER_TABLE = 25_000;

const SITE_TABLES: Array<{ name: string; sql: string }> = [
  { name: "site_domains", sql: "SELECT id, site_id, hostname, is_primary, verified_at, created_at FROM site_domains WHERE site_id = ? ORDER BY created_at, id" },
  { name: "site_memberships", sql: "SELECT site_id, user_id, role, created_at FROM site_memberships WHERE site_id = ? ORDER BY created_at, user_id" },
  { name: "content_items", sql: "SELECT id, site_id, type, title, slug, body, status, created_by, created_at, updated_at FROM content_items WHERE site_id = ? ORDER BY created_at, id" },
  { name: "page_documents", sql: "SELECT id, site_id, content_id, schema_version, document_json, updated_by, created_at, updated_at FROM page_documents WHERE site_id = ? ORDER BY created_at, id" },
  { name: "site_settings", sql: "SELECT site_id, setting_key, setting_value, updated_at FROM site_settings WHERE site_id = ? ORDER BY setting_key" },
  { name: "installed_extensions", sql: "SELECT id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at FROM installed_extensions WHERE site_id = ? ORDER BY installed_at, id" },
  { name: "extension_files", sql: "SELECT ef.id, ef.installed_extension_id, ef.file_path, ef.file_type, ef.content_json, ef.created_at FROM extension_files ef JOIN installed_extensions ie ON ie.id = ef.installed_extension_id WHERE ie.site_id = ? ORDER BY ef.created_at, ef.id" },
  { name: "media_assets", sql: "SELECT id, site_id, object_key, filename, mime_type, byte_size, sha256, alt_text, visibility, status, uploaded_by, created_at, updated_at FROM media_assets WHERE site_id = ? ORDER BY created_at, id" },
  { name: "media_files", sql: "SELECT id, site_id, object_key, filename, mime_type, byte_size, sha256, visibility, status, uploaded_by, created_at, updated_at FROM media_files WHERE site_id = ? ORDER BY created_at, id" },
  { name: "store_products", sql: "SELECT id, site_id, sku, slug, title, description, price_minor, currency, stock_quantity, image_asset_id, status, created_by, created_at, updated_at FROM store_products WHERE site_id = ? ORDER BY created_at, id" },
  { name: "store_orders", sql: "SELECT id, site_id, order_number, idempotency_key, access_token_hash, customer_name, customer_email, customer_phone, shipping_address, currency, subtotal_minor, total_minor, status, payment_method, payment_status, payment_verified_by, customer_note, created_at, updated_at FROM store_orders WHERE site_id = ? ORDER BY created_at, id" },
  { name: "store_order_items", sql: "SELECT id, site_id, order_id, product_id, sku_snapshot, title_snapshot, quantity, unit_price_minor, line_total_minor, created_at FROM store_order_items WHERE site_id = ? ORDER BY created_at, id" },
  { name: "marketplace_events", sql: "SELECT id, site_id, extension_id, action, actor_user_id, details_json, created_at FROM marketplace_events WHERE site_id = ? ORDER BY created_at, id" },
  { name: "site_seo", sql: "SELECT id, site_id, content_id, meta_title, meta_description, canonical_url, robots_index, updated_at FROM site_seo WHERE site_id = ? ORDER BY content_id" },
  { name: "installed_themes", sql: "SELECT id, site_id, theme_id, version, status, settings_json, installed_at, activated_at FROM installed_themes WHERE site_id = ? ORDER BY installed_at, id" },
  { name: "theme_events", sql: "SELECT id, site_id, theme_id, action, actor_user_id, created_at FROM theme_events WHERE site_id = ? ORDER BY created_at, id" },
];

async function boundedRows(db: SiteExportDatabase, sql: string, siteId: string): Promise<unknown[]> {
  const result = await db.execute({ sql: `${sql} LIMIT ${MAX_ROWS_PER_TABLE + 1}`, args: [siteId] });
  if (result.rows.length > MAX_ROWS_PER_TABLE) throw new Error(`Backup row limit exceeded for a table (maximum ${MAX_ROWS_PER_TABLE}).`);
  return result.rows;
}

export async function createSiteExport(db: SiteExportDatabase, siteId: string, generatedAt = new Date().toISOString()) {
  if (!siteId || siteId.length > 128) throw new Error("Invalid site identifier.");
  const siteRows = await boundedRows(db, "SELECT id, name, slug, default_locale, timezone, status, created_at, updated_at FROM sites WHERE id = ?", siteId);
  if (siteRows.length !== 1) throw new Error("Site not found.");

  const tables: Record<string, unknown[]> = {};
  for (const table of SITE_TABLES) tables[table.name] = await boundedRows(db, table.sql, siteId);

  return {
    format: "nexaos-site-export",
    formatVersion: 1,
    generatedAt,
    site: siteRows[0],
    tables,
    exclusions: [
      "Authentication sessions and login-attempt records are excluded.",
      "User password hashes and global installation identity are excluded.",
      "Media object bytes are not included in the metadata-only export; media metadata and object keys are included.",
      "Global audit_events are excluded because the current schema does not associate them directly with a site.",
    ],
  };
}
