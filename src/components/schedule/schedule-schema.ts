import { z } from "zod";

// Schedule template form schema. Step 1 collects the name; persistence is
// handled by the template editor (insert/rename via src/db/mutations.ts).
export const scheduleTemplateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60, "Name must be 60 characters or fewer"),
});

export type ScheduleTemplateValues = z.infer<typeof scheduleTemplateSchema>;

export const SCHEDULE_COLORS = [
  "indigo",
  "teal",
  "lime",
  "violet",
  "blue",
  "cyan",
  "orange",
  "gray",
  "pink",
  "yellow",
] as const;

export type ScheduleColorValue = (typeof SCHEDULE_COLORS)[number];

// Preset color choices for the category editor swatch grid, in grid order.
// These are NOT categories — no rows are created from this list; the DB
// starts empty.
export const PRESET_COLORS: ScheduleColorValue[] = [...SCHEDULE_COLORS];

const START_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const END_PATTERN = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

export const blockSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(60, "Title must be 60 characters or fewer"),
    start: z.string().regex(START_PATTERN, "Use HH:MM (24h)"),
    end: z.string().regex(END_PATTERN, "Use HH:MM (24h)"),
    categoryId: z.string().min(1, "Category is required"),
  })
  .refine((value) => value.end > value.start, {
    message: "End must be after start",
    path: ["end"],
  });

export type BlockValues = z.infer<typeof blockSchema>;
