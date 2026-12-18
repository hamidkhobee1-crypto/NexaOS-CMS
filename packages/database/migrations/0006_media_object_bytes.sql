-- Media object bytes are stored directly in Turso (BLOB) so that a deployment
-- needs no Cloudflare R2 dependency: one free Turso database holds metadata AND bytes.
-- object_key mirrors media_assets.object_key / media_files.object_key and is
-- written in the same atomic batch as the metadata row, so the two can never diverge.
CREATE TABLE IF NOT EXISTS media_object_bytes (
  object_key TEXT PRIMARY KEY,
  data BLOB NOT NULL CHECK (length(data) > 0),
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 12582912),
  updated_at INTEGER NOT NULL
);
