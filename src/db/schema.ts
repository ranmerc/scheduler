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
