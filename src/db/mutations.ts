import { ensureDb, execute, queryGet } from "./client";
import { requestPush } from "./sync";
import {
  blockInputSchema,
  categoryInputSchema,
  nameSchema,
  normalizeHex,
  seriesRuleSchema,
  slugify,
} from "./schema";
import type { CategoryItem } from "./types";
import { getCategory } from "./queries";
import type { SeriesRule } from "./recurrence";

async function uniqueCategoryId(name: string): Promise<string> {
  const db = await ensureDb();
  const base = slugify(name) || "category";
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const existing = await queryGet<{ id: string }>(
      db,
      "SELECT id FROM categories WHERE id = ?",
      candidate,
    );
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function createCategory(input: { name: string; hex: string }): Promise<CategoryItem> {
  const parsed = categoryInputSchema.parse({
    name: input.name,
    color: normalizeHex(input.hex),
  });
  const db = await ensureDb();
  const id = await uniqueCategoryId(parsed.name);
  const now = Date.now();
  await execute(
    db,
    "INSERT INTO categories (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    id,
    parsed.name,
    parsed.color,
    now,
    now,
  );
  void requestPush();
  const created = await getCategory(id);
  if (!created) throw new Error("Category was not created");
  return created;
}

export async function updateCategory(
  id: string,
  input: { name: string; hex: string },
): Promise<CategoryItem> {
  const parsed = categoryInputSchema.parse({
    name: input.name,
    color: normalizeHex(input.hex),
  });
  const db = await ensureDb();
  await execute(
    db,
    "UPDATE categories SET name = ?, color = ?, updated_at = ? WHERE id = ?",
    parsed.name,
    parsed.color,
    Date.now(),
    id,
  );
  void requestPush();
  const updated = await getCategory(id);
  if (!updated) throw new Error("Category not found");
  return updated;
}

export async function createTemplate(name: string): Promise<string> {
  const parsedName = nameSchema.parse(name);
  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = Date.now();
  await execute(
    db,
    "INSERT INTO templates (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)",
    id,
    parsedName,
    now,
    now,
  );
  void requestPush();
  return id;
}

export async function renameTemplate(id: string, name: string): Promise<void> {
  const parsedName = nameSchema.parse(name);
  const db = await ensureDb();
  await execute(
    db,
    "UPDATE templates SET name = ?, updated_at = ? WHERE id = ?",
    parsedName,
    Date.now(),
    id,
  );
  void requestPush();
}

export async function createBlock(
  templateId: string,
  input: { title: string; categoryId: string; startMinutes: number; endMinutes: number },
): Promise<string> {
  const parsed = blockInputSchema.parse(input);
  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = Date.now();
  await execute(
    db,
    `INSERT INTO blocks (id, template_id, category_id, title, start_minutes, end_minutes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    templateId,
    parsed.categoryId,
    parsed.title,
    parsed.startMinutes,
    parsed.endMinutes,
    now,
    now,
  );
  void requestPush();
  return id;
}

export async function updateBlock(
  id: string,
  input: { title: string; categoryId: string; startMinutes: number; endMinutes: number },
): Promise<void> {
  const parsed = blockInputSchema.parse(input);
  const db = await ensureDb();
  await execute(
    db,
    `UPDATE blocks SET category_id = ?, title = ?, start_minutes = ?, end_minutes = ?, updated_at = ?
     WHERE id = ?`,
    parsed.categoryId,
    parsed.title,
    parsed.startMinutes,
    parsed.endMinutes,
    Date.now(),
    id,
  );
  void requestPush();
}

// Apply layer: a series is one template assignment from start_date.
// Removal deletes the whole series (all occurrences); "Change template"
// deletes the occurring series and creates the new one.
export async function createSeries(rule: SeriesRule): Promise<string> {
  const parsed = seriesRuleSchema.parse(rule);
  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = Date.now();
  await execute(
    db,
    `INSERT INTO schedule_series
     (id, template_id, start_date, freq, interval, weekday_mask, month_mode,
      month_weekday, until_date, occurrences, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    parsed.templateId,
    parsed.startDate,
    parsed.freq,
    parsed.interval,
    parsed.weekdayMask,
    parsed.monthMode,
    parsed.monthWeekday,
    parsed.untilDate,
    parsed.occurrences,
    now,
    now,
  );
  void requestPush();
  return id;
}

export async function deleteSeries(id: string): Promise<void> {
  const db = await ensureDb();
  await execute(db, "DELETE FROM schedule_series WHERE id = ?", id);
  void requestPush();
}
