-- Versioned, site-scoped theme installation registry.
-- Theme assets remain part of signed NexaOS release packages in v1.1.
CREATE TABLE IF NOT EXISTS installed_themes (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  theme_id TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'inactive')),
  settings_json TEXT NOT NULL DEFAULT '{}',
  installed_at INTEGER NOT NULL,
  activated_at INTEGER,
  UNIQUE (site_id, theme_id),
  UNIQUE (site_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_installed_themes_one_active
ON installed_themes(site_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_installed_themes_site
ON installed_themes(site_id, installed_at DESC);

-- Backfill the default theme for sites created before the theme engine migration.
INSERT OR IGNORE INTO installed_themes (id, site_id, theme_id, version, status, settings_json, installed_at, activated_at)
SELECT lower(hex(randomblob(16))), id, 'nexa-default', '1.1.0', 'active', '{}', created_at, created_at
FROM sites;

CREATE TABLE IF NOT EXISTS theme_events (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  theme_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('installed', 'activated')),
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_theme_events_site ON theme_events(site_id, created_at DESC);
