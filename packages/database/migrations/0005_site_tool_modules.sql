-- 0005: Site Tools module (nexa.tools)
-- Per-site enable/disable of individual first-party tools and
-- anonymous daily usage counters scoped to the owning site.

CREATE TABLE site_tool_settings (
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  tool_id TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (site_id, tool_id)
);

CREATE TABLE tool_usage_daily (
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  tool_id TEXT NOT NULL,
  day TEXT NOT NULL CHECK (length(day) = 10 AND day = coalesce(strftime('%Y-%m-%d', day), '')),
  usage_count INTEGER NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  PRIMARY KEY (site_id, tool_id, day)
);

CREATE INDEX idx_tool_usage_daily_site_day ON tool_usage_daily (site_id, day);
