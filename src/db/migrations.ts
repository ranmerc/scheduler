// Ordered CREATE statements in a single migration batch. PKs + FKs only;
// no CHECK/UNIQUE (app validates). Applied once, gated by
// `PRAGMA user_version` — bump SCHEMA_VERSION and append statements here
// for future schema changes; existing batches are never re-run.
export const SCHEMA_VERSION = 1;

export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS blocks (
    id TEXT PRIMARY KEY,
    template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    start_minutes INTEGER NOT NULL,
    end_minutes INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS blocks_template_start
    ON blocks (template_id, start_minutes)`,
  `CREATE INDEX IF NOT EXISTS blocks_category ON blocks (category_id)`,
  `CREATE INDEX IF NOT EXISTS categories_created ON categories (created_at)`,
  `CREATE INDEX IF NOT EXISTS templates_created ON templates (created_at)`,
  // Apply layer (template calendar): a series assigns a template from
  // start_date with a recurrence rule. Applying/removing is always
  // series-wise; there are no per-occurrence exceptions. Part of the
  // initial schema — see the header. Dates are local YYYY-MM-DD text.
  `CREATE TABLE IF NOT EXISTS schedule_series (
    id TEXT PRIMARY KEY,
    template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    start_date TEXT NOT NULL,
    freq TEXT NOT NULL,
    interval INTEGER NOT NULL,
    weekday_mask INTEGER,
    month_mode TEXT,
    month_weekday TEXT,
    until_date TEXT,
    occurrences INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS schedule_series_template
    ON schedule_series (template_id, start_date)`,
];
