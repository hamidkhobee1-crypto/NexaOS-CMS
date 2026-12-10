-- NexaOS feature expansion: visual pages, secure media, declarative extensions and commerce.
-- This migration is forward-only. Never edit after it has been applied.

CREATE UNIQUE INDEX IF NOT EXISTS idx_content_items_site_id_unique ON content_items(site_id, id);

CREATE TABLE IF NOT EXISTS page_documents (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  content_id TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version = 1),
  document_json TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, content_id),
  FOREIGN KEY (site_id, content_id) REFERENCES content_items(site_id, id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, updated_by) REFERENCES site_memberships(site_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_page_documents_site_updated ON page_documents(site_id, updated_at DESC);

CREATE TABLE installed_extensions_v2 (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  extension_id TEXT NOT NULL,
  version TEXT NOT NULL,
  package_type TEXT NOT NULL CHECK (package_type IN ('first-party', 'declarative')),
  source TEXT NOT NULL CHECK (source IN ('official', 'signed-upload')),
  status TEXT NOT NULL CHECK (status IN ('installed', 'active', 'disabled', 'failed')),
  digest TEXT NOT NULL,
  manifest_json TEXT NOT NULL DEFAULT '{}',
  installed_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, extension_id)
);
INSERT INTO installed_extensions_v2 (
  id, site_id, extension_id, version, package_type, source, status, digest, manifest_json, installed_at, updated_at
)
SELECT
  old.id,
  (SELECT id FROM sites ORDER BY created_at LIMIT 1),
  old.extension_id,
  old.version,
  old.package_type,
  'official',
  old.status,
  old.digest,
  '{}',
  old.installed_at,
  old.installed_at
FROM installed_extensions old
WHERE EXISTS (SELECT 1 FROM sites);
DROP TABLE installed_extensions;
ALTER TABLE installed_extensions_v2 RENAME TO installed_extensions;
CREATE INDEX IF NOT EXISTS idx_installed_extensions_site_status ON installed_extensions(site_id, status);

CREATE TABLE IF NOT EXISTS extension_files (
  id TEXT PRIMARY KEY,
  installed_extension_id TEXT NOT NULL REFERENCES installed_extensions(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('block-schema', 'template', 'translation', 'style-token')),
  content_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (installed_extension_id, file_path)
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  object_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 8388608),
  sha256 TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deleting', 'deleted')),
  uploaded_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, id),
  FOREIGN KEY (site_id, uploaded_by) REFERENCES site_memberships(site_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_media_site_created ON media_assets(site_id, created_at DESC);

CREATE TABLE IF NOT EXISTS store_products (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_minor INTEGER NOT NULL CHECK (price_minor >= 0),
  currency TEXT NOT NULL CHECK (length(currency) = 3),
  stock_quantity INTEGER CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  image_asset_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, sku),
  UNIQUE (site_id, slug),
  UNIQUE (site_id, id),
  FOREIGN KEY (site_id, image_asset_id) REFERENCES media_assets(site_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (site_id, created_by) REFERENCES site_memberships(site_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_store_products_public ON store_products(site_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS store_orders (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  access_token_hash TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (length(currency) = 3),
  subtotal_minor INTEGER NOT NULL CHECK (subtotal_minor >= 0),
  total_minor INTEGER NOT NULL CHECK (total_minor >= 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'processing', 'completed', 'cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('manual', 'cod')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  payment_verified_by TEXT,
  customer_note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, order_number),
  UNIQUE (site_id, idempotency_key),
  UNIQUE (site_id, id),
  FOREIGN KEY (site_id, payment_verified_by) REFERENCES site_memberships(site_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_store_orders_site_created ON store_orders(site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_site_status ON store_orders(site_id, status, payment_status);

CREATE TABLE IF NOT EXISTS store_order_items (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  product_id TEXT,
  sku_snapshot TEXT NOT NULL,
  title_snapshot TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0),
  line_total_minor INTEGER NOT NULL CHECK (line_total_minor >= 0),
  created_at INTEGER NOT NULL,
  FOREIGN KEY (site_id, order_id) REFERENCES store_orders(site_id, id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, product_id) REFERENCES store_products(site_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_store_order_items_order ON store_order_items(site_id, order_id);

-- Stock is deducted exactly once, when an administrator confirms payment.
-- The trigger protects against concurrent orders exceeding available stock.
CREATE TRIGGER IF NOT EXISTS trg_store_order_paid_stock_guard
BEFORE UPDATE OF payment_status ON store_orders
WHEN NEW.payment_status = 'paid' AND OLD.payment_status <> 'paid'
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM store_order_items oi
    JOIN store_products p ON p.id = oi.product_id AND p.site_id = oi.site_id
    WHERE oi.site_id = NEW.site_id
      AND oi.order_id = NEW.id
      AND p.stock_quantity IS NOT NULL
      AND p.stock_quantity < oi.quantity
  ) THEN RAISE(ABORT, 'INSUFFICIENT_STOCK') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_store_order_paid_stock_decrement
AFTER UPDATE OF payment_status ON store_orders
WHEN NEW.payment_status = 'paid' AND OLD.payment_status <> 'paid'
BEGIN
  UPDATE store_products
  SET stock_quantity = stock_quantity - (
    SELECT oi.quantity FROM store_order_items oi
    WHERE oi.site_id = NEW.site_id AND oi.order_id = NEW.id AND oi.product_id = store_products.id
  ),
  updated_at = NEW.updated_at
  WHERE site_id = NEW.site_id
    AND stock_quantity IS NOT NULL
    AND id IN (
      SELECT product_id FROM store_order_items
      WHERE site_id = NEW.site_id AND order_id = NEW.id AND product_id IS NOT NULL
    );
END;

CREATE TABLE IF NOT EXISTS marketplace_events (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  extension_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('installed', 'enabled', 'disabled', 'removed', 'uploaded', 'updated')),
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_marketplace_events_site ON marketplace_events(site_id, created_at DESC);

CREATE TABLE IF NOT EXISTS site_seo (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  content_id TEXT NOT NULL,
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL DEFAULT '',
  robots_index INTEGER NOT NULL DEFAULT 1 CHECK (robots_index IN (0, 1)),
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, content_id),
  FOREIGN KEY (site_id, content_id) REFERENCES content_items(site_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_site_seo_content ON site_seo(site_id, content_id);

-- Enforce payment and order lifecycle transitions at the database boundary.
CREATE TRIGGER IF NOT EXISTS trg_store_order_payment_transition_guard
BEFORE UPDATE OF payment_status ON store_orders
WHEN NOT (
  NEW.payment_status = OLD.payment_status OR
  (OLD.payment_status = 'pending' AND NEW.payment_status = 'paid') OR
  (OLD.payment_status = 'paid' AND NEW.payment_status = 'refunded')
)
BEGIN
  SELECT RAISE(ABORT, 'INVALID_PAYMENT_TRANSITION');
END;

CREATE TRIGGER IF NOT EXISTS trg_store_order_status_transition_guard
BEFORE UPDATE OF status ON store_orders
WHEN NOT (
  NEW.status = OLD.status OR
  (OLD.status = 'new' AND NEW.status = 'processing') OR
  (OLD.status = 'new' AND NEW.status = 'cancelled' AND NEW.payment_status IN ('pending', 'refunded')) OR
  (OLD.status = 'processing' AND NEW.status = 'completed' AND NEW.payment_status = 'paid') OR
  (OLD.status = 'processing' AND NEW.status = 'cancelled' AND NEW.payment_status IN ('pending', 'refunded'))
)
BEGIN
  SELECT RAISE(ABORT, 'INVALID_ORDER_TRANSITION');
END;
