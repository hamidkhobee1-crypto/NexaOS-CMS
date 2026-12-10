-- Non-executable document assets are stored separately from image assets.
CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  object_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'text/plain', 'text/csv')),
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 12582912),
  sha256 TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deleting')),
  uploaded_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (site_id, id),
  FOREIGN KEY (site_id, uploaded_by) REFERENCES site_memberships(site_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_media_files_site_created ON media_files(site_id, created_at DESC);
