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
];
