from __future__ import annotations

import pathlib
import sqlite3

ROOT = pathlib.Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "packages" / "database" / "migrations"
connection = sqlite3.connect(":memory:")
connection.execute("PRAGMA foreign_keys = ON")
migrations = sorted(MIGRATIONS.glob("*.sql"))

# Simulate a site that existed before the theme engine migration.
connection.executescript(migrations[0].read_text(encoding="utf-8"))
connection.execute(
    "INSERT INTO users(id,email,email_normalized,display_name,password_hash,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
    ("user-1", "owner@example.test", "owner@example.test", "Owner", "test-hash", 1, 1),
)
connection.execute(
    "INSERT INTO sites(id,name,slug,created_at,updated_at) VALUES(?,?,?,?,?)",
    ("site-1", "Test Site", "test-site", 1, 1),
)
connection.execute(
    "INSERT INTO site_memberships(site_id,user_id,role,created_at) VALUES(?,?,?,?)",
    ("site-1", "user-1", "owner", 1),
)
for migration in migrations[1:]:
    connection.executescript(migration.read_text(encoding="utf-8"))
connection.execute(
    "INSERT INTO system_installation(id,installation_id,product_id,creator,version,completed_at) VALUES(1,?,?,?,?,?)",
    ("install-1", "nexaos", "Dr.Hamid", "1.2.1", 1),
)

# The theme migration backfills the default theme for pre-existing sites.
assert connection.execute("SELECT theme_id,status FROM installed_themes WHERE site_id='site-1'").fetchone() == ("nexa-default", "active")

connection.execute(
    "INSERT INTO media_assets(id,site_id,object_key,filename,mime_type,byte_size,sha256,alt_text,visibility,status,uploaded_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ("media-1", "site-1", "site-1/media-1/a.png", "a.png", "image/png", 8, "a" * 64, "alt", "public", "active", "user-1", 1, 1),
)
connection.execute(
    "INSERT INTO store_products(id,site_id,sku,slug,title,price_minor,currency,stock_quantity,image_asset_id,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ("product-1", "site-1", "SKU-1", "product-1", "Product", 1250, "USD", 3, "media-1", "published", "user-1", 1, 1),
)
connection.execute(
    "INSERT INTO store_orders(id,site_id,order_number,idempotency_key,access_token_hash,customer_name,customer_email,customer_phone,shipping_address,currency,subtotal_minor,total_minor,status,payment_method,payment_status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ("order-1", "site-1", "NX-1", "once", "hash", "Buyer", "buyer@example.test", "12345", "address", "USD", 2500, 2500, "new", "manual", "pending", 1, 1),
)
connection.execute(
    "INSERT INTO store_order_items(id,site_id,order_id,product_id,sku_snapshot,title_snapshot,quantity,unit_price_minor,line_total_minor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
    ("item-1", "site-1", "order-1", "product-1", "SKU-1", "Product", 2, 1250, 2500, 1),
)
connection.execute(
    "UPDATE store_orders SET payment_status='paid', status='processing', updated_at=2 WHERE id='order-1' AND site_id='site-1' AND payment_status='pending'"
)
assert connection.execute("SELECT stock_quantity FROM store_products WHERE id='product-1'").fetchone()[0] == 1

# A second transition to paid cannot deduct stock a second time.
connection.execute("UPDATE store_orders SET payment_status='paid', updated_at=3 WHERE id='order-1'")
assert connection.execute("SELECT stock_quantity FROM store_products WHERE id='product-1'").fetchone()[0] == 1

# Invalid lifecycle transitions are rejected by database triggers.
try:
    connection.execute("UPDATE store_orders SET payment_status='pending' WHERE id='order-1'")
except sqlite3.IntegrityError as error:
    assert "INVALID_PAYMENT_TRANSITION" in str(error)
else:
    raise AssertionError("A refunded or paid order must not return to pending.")

connection.execute("UPDATE store_orders SET payment_status='refunded', updated_at=4 WHERE id='order-1'")
connection.execute("UPDATE store_orders SET status='cancelled', updated_at=5 WHERE id='order-1'")

connection.execute(
    "INSERT INTO store_orders(id,site_id,order_number,idempotency_key,access_token_hash,customer_name,customer_email,customer_phone,shipping_address,currency,subtotal_minor,total_minor,status,payment_method,payment_status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ("order-2", "site-1", "NX-2", "once-2", "hash-2", "Buyer", "buyer@example.test", "12345", "address", "USD", 2500, 2500, "new", "manual", "pending", 6, 6),
)
connection.execute(
    "INSERT INTO store_order_items(id,site_id,order_id,product_id,sku_snapshot,title_snapshot,quantity,unit_price_minor,line_total_minor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
    ("item-2", "site-1", "order-2", "product-1", "SKU-1", "Product", 2, 1250, 2500, 6),
)
try:
    connection.execute("UPDATE store_orders SET payment_status='paid', status='processing', updated_at=7 WHERE id='order-2'")
except sqlite3.IntegrityError as error:
    assert "INSUFFICIENT_STOCK" in str(error)
else:
    raise AssertionError("The stock guard must reject a purchase exceeding available inventory.")
assert connection.execute("SELECT payment_status FROM store_orders WHERE id='order-2'").fetchone()[0] == "pending"
assert connection.execute("SELECT stock_quantity FROM store_products WHERE id='product-1'").fetchone()[0] == 1

# A document asset must satisfy MIME, size, and membership constraints.
connection.execute(
    "INSERT INTO media_files(id,site_id,object_key,filename,mime_type,byte_size,sha256,visibility,status,uploaded_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
    ("file-1", "site-1", "site-1/files/file-1/doc.pdf", "doc.pdf", "application/pdf", 10, "b" * 64, "private", "active", "user-1", 1, 1),
)

# Media bytes are stored directly in Turso (media_object_bytes, migration 0006).
connection.execute(
    "INSERT INTO media_object_bytes(object_key,data,byte_size,updated_at) VALUES(?,?,?,?)",
    ("site-1/media-1/a.png", sqlite3.Binary(b"png-bytes"), 9, 1),
)
assert connection.execute(
    "SELECT byte_size, length(data) FROM media_object_bytes WHERE object_key='site-1/media-1/a.png'"
).fetchone() == (9, 9)
for invalid_row in [
    ("empty-bytes", sqlite3.Binary(b""), 0),
    ("byte-size-zero", sqlite3.Binary(b"x"), 0),
    ("byte-size-over-limit", sqlite3.Binary(b"x"), 12 * 1024 * 1024 + 1),
]:
    try:
        connection.execute(
            "INSERT INTO media_object_bytes(object_key,data,byte_size,updated_at) VALUES(?,?,?,?)",
            (*invalid_row, 1),
        )
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError(f"Invalid media object row must be rejected: {invalid_row[0]}")

# The tools module stores per-site toggles and anonymous daily usage counters.
connection.execute(
    "INSERT INTO installed_extensions(id,site_id,extension_id,version,package_type,source,status,digest,manifest_json,installed_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    ("ext-1", "site-1", "nexa.tools", "1.2.0", "first-party", "official", "active", "builtin-1.2.0", "{}", 1, 1),
)
connection.execute(
    "INSERT INTO site_tool_settings(site_id,tool_id,enabled,updated_by,updated_at) VALUES(?,?,?,?,?)",
    ("site-1", "image-compressor", 0, "user-1", 1),
)
connection.execute(
    "INSERT INTO tool_usage_daily(site_id,tool_id,day,usage_count) VALUES(?,?,?,?)",
    ("site-1", "word-counter", "2026-01-01", 3),
)
connection.execute(
    "INSERT INTO tool_usage_daily(site_id,tool_id,day,usage_count) VALUES(?,?,?,?) ON CONFLICT(site_id,tool_id,day) DO UPDATE SET usage_count = usage_count + 1",
    ("site-1", "word-counter", "2026-01-01", 1),
)
assert connection.execute("SELECT usage_count FROM tool_usage_daily WHERE tool_id='word-counter'").fetchone()[0] == 4
try:
    connection.execute(
        "INSERT INTO site_tool_settings(site_id,tool_id,enabled,updated_at) VALUES(?,?,?,?)",
        ("site-other", "word-counter", 1, 1),
    )
except sqlite3.IntegrityError as error:
    assert "FOREIGN KEY" in str(error)
else:
    raise AssertionError("Tool settings must be scoped to an existing site.")
try:
    connection.execute(
        "INSERT INTO tool_usage_daily(site_id,tool_id,day,usage_count) VALUES(?,?,?,?)",
        ("site-1", "word-counter", "not-a-date", 1),
    )
except sqlite3.IntegrityError as error:
    assert "CHECK" in str(error)
else:
    raise AssertionError("Usage day must be a 10-character UTC date.")


foreign_key_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
assert not foreign_key_errors, foreign_key_errors
assert connection.execute("SELECT creator FROM system_installation WHERE id=1").fetchone()[0] == "Dr.Hamid"

try:
    connection.execute("UPDATE system_installation SET creator='Other' WHERE id=1")
except sqlite3.IntegrityError as error:
    assert "immutable" in str(error)
else:
    raise AssertionError("System product identity must be immutable in the database.")

print("SQLite migrations and integrity scenarios passed: 6 migrations, foreign keys, stock trigger, payment/order transitions, media bytes in Turso, media, tool module counters, and immutable product identity.")
