import { ensureDb, queryAll, queryGet } from "./client";
import type { SeriesLike } from "./recurrence";
import type { SeriesRow, TemplateRow } from "./types";
import {
  categoryItem,
  templateBlockItem,
  type BlockRow,
  type CategoryItem,
  type CategoryRow,
  type TemplateBlockItem,
  type TemplateSummary,
} from "./types";

export async function listCategories(): Promise<CategoryItem[]> {
  const db = await ensureDb();
  const rows = await queryAll<CategoryRow>(
    db,
    "SELECT id, name, color, created_at, updated_at FROM categories ORDER BY created_at ASC, id ASC",
  );
  return rows.map(categoryItem);
}

export async function getCategory(id: string): Promise<CategoryItem | null> {
  const db = await ensureDb();
  const row = await queryGet<CategoryRow>(
    db,
    "SELECT id, name, color, created_at, updated_at FROM categories WHERE id = ?",
    id,
  );
  return row ? categoryItem(row) : null;
}

export async function listTemplateSummaries(): Promise<TemplateSummary[]> {
  const db = await ensureDb();
  const rows = await queryAll<{
    id: string;
    name: string;
    created_at: number;
    block_count: number;
    total_minutes: number;
  }>(
    db,
    `SELECT t.id AS id, t.name AS name, t.created_at AS created_at,
            COUNT(b.id) AS block_count,
            COALESCE(SUM(b.end_minutes - b.start_minutes), 0) AS total_minutes
     FROM templates t
     LEFT JOIN blocks b ON b.template_id = t.id
     GROUP BY t.id
     ORDER BY t.created_at ASC, t.id ASC`,
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    blockCount: Number(row.block_count),
    totalMinutes: Number(row.total_minutes),
    createdAt: row.created_at,
  }));
}

export async function listBlocksForTemplate(templateId: string): Promise<TemplateBlockItem[]> {
  const db = await ensureDb();
  const rows = await queryAll<BlockRow>(
    db,
    `SELECT id, template_id, category_id, title, start_minutes, end_minutes, created_at, updated_at
     FROM blocks WHERE template_id = ? ORDER BY start_minutes ASC, created_at ASC, id ASC`,
    templateId,
  );
  return rows.map(templateBlockItem);
}

export async function getTemplate(id: string): Promise<TemplateRow | null> {
  const db = await ensureDb();
  return queryGet<TemplateRow>(
    db,
    "SELECT id, name, created_at, updated_at FROM templates WHERE id = ?",
    id,
  );
}

const SERIES_COLUMNS =
  "id, template_id, start_date, freq, interval, weekday_mask, month_mode, month_weekday, until_date, occurrences, created_at, updated_at";

function seriesFromRow(row: SeriesRow): SeriesLike {
  return {
    id: row.id,
    templateId: row.template_id,
    startDate: row.start_date,
    freq: row.freq as SeriesLike["freq"],
    interval: row.interval,
    weekdayMask: row.weekday_mask,
    monthMode: row.month_mode as SeriesLike["monthMode"],
    monthWeekday: row.month_weekday,
    untilDate: row.until_date,
    occurrences: row.occurrences,
    createdAt: row.created_at,
  };
}

export async function listSeries(): Promise<SeriesLike[]> {
  const db = await ensureDb();
  const rows = await queryAll<SeriesRow>(
    db,
    `SELECT ${SERIES_COLUMNS} FROM schedule_series ORDER BY start_date ASC, created_at ASC, id ASC`,
  );
  return rows.map(seriesFromRow);
}
