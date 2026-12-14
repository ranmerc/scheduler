// Row and domain types for the local SQLite database (see PLAN.md).
export type CategoryRow = {
  id: string;
  name: string;
  color: string; // #RRGGBB uppercase
  created_at: number;
  updated_at: number;
};

export type CategoryItem = {
  id: string;
  name: string;
  hex: string;
  createdAt: number;
};

export type TemplateRow = {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
};

export type TemplateSummary = {
  id: string;
  name: string;
  blockCount: number;
  totalMinutes: number;
  createdAt: number;
};

export type BlockRow = {
  id: string;
  template_id: string;
  category_id: string;
  title: string;
  start_minutes: number;
  end_minutes: number;
  created_at: number;
  updated_at: number;
};

export type TemplateBlockItem = {
  id: string;
  templateId: string;
  categoryId: string;
  title: string;
  startMinutes: number;
  endMinutes: number;
};

export function categoryItem(row: CategoryRow): CategoryItem {
  return { id: row.id, name: row.name, hex: row.color, createdAt: row.created_at };
}

export function templateBlockItem(row: BlockRow): TemplateBlockItem {
  return {
    id: row.id,
    templateId: row.template_id,
    categoryId: row.category_id,
    title: row.title,
    startMinutes: row.start_minutes,
    endMinutes: row.end_minutes,
  };
}

// Apply layer row (schedule_series). Dates are local YYYY-MM-DD text.
// Nullable rule columns mirror SeriesRule in ./recurrence (freq drives
// which are meaningful).
export type SeriesRow = {
  id: string;
  template_id: string;
  start_date: string;
  freq: string;
  interval: number;
  weekday_mask: number | null;
  month_mode: string | null;
  month_weekday: string | null;
  until_date: string | null;
  occurrences: number | null;
  created_at: number;
  updated_at: number;
};
