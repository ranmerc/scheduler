import { z } from "zod";

// App-level validation (no CHECK/UNIQUE in SQL). See PLAN.md.
// Single source of truth for name/hex rules; UI schemas in
// src/components/schedule/ re-use these.
export const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(60, "Name must be 60 characters or fewer");

export const categoryInputSchema = z.object({
  name: nameSchema,
  color: z.string().regex(HEX_PATTERN, "Use a #RRGGBB hex value"),
});

export const blockInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(60, "Title must be 60 characters or fewer"),
    categoryId: z.string().min(1, "Category is required"),
    startMinutes: z.number().int().min(0).max(1439),
    endMinutes: z.number().int().min(1).max(1440),
  })
  .refine((value) => value.endMinutes > value.startMinutes, {
    message: "End must be after start",
    path: ["endMinutes"],
  });

// Apply-layer series rule (template calendar). Field rules depend on freq:
// weekly needs a non-empty weekday mask; monthly/yearly in weekday mode need
// monthWeekday; exactly one of untilDate/occurrences may bound the series.
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_WEEKDAY_PATTERN = /^(-1|[1-5]):[0-6]$/;

export const seriesRuleSchema = z
  .object({
    templateId: z.string().min(1, "Template is required"),
    startDate: z.string().regex(DATE_PATTERN, "Use YYYY-MM-DD"),
    freq: z.enum(["none", "daily", "weekly", "monthly", "yearly"]),
    interval: z.number().int().min(1).max(999),
    weekdayMask: z.number().int().min(1).max(127).nullable(),
    monthMode: z.enum(["day", "weekday"]).nullable(),
    monthWeekday: z.string().regex(MONTH_WEEKDAY_PATTERN).nullable(),
    untilDate: z.string().regex(DATE_PATTERN).nullable(),
    occurrences: z.number().int().min(1).nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.freq === "weekly" && !value.weekdayMask) {
      ctx.addIssue({
        code: "custom",
        message: "Pick at least one day of the week",
        path: ["weekdayMask"],
      });
    }
    if (
      (value.freq === "monthly" || value.freq === "yearly") &&
      value.monthMode === "weekday" &&
      !value.monthWeekday
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Pick a week of the month",
        path: ["monthWeekday"],
      });
    }
    if (value.untilDate && value.occurrences != null) {
      ctx.addIssue({
        code: "custom",
        message: "Use either an end date or a count, not both",
        path: ["untilDate"],
      });
    }
    if (value.untilDate && value.untilDate < value.startDate) {
      ctx.addIssue({
        code: "custom",
        message: "End date must be on or after the start date",
        path: ["untilDate"],
      });
    }
  });

export function normalizeHex(value: string): string {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return withHash.toUpperCase();
}

export function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function timeToMinutes(value: string): number {
  const [h = 0, m = 0] = value.split(":").map(Number);
  return h * 60 + m;
}
