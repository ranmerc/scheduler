import { z } from "zod";

// Category create/edit form (hex always #RRGGBB, uppercase).
export const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60, "Name must be 60 characters or fewer"),
  hex: z.string().regex(HEX_PATTERN, "Use a #RRGGBB hex value"),
});

export type CategoryValues = z.infer<typeof categorySchema>;

export function normalizeHex(value: string): string {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return withHash.toUpperCase();
}
