import { z } from "zod";
import { HEX_PATTERN, nameSchema, normalizeHex } from "@/db/schema";

// Category create/edit form (hex always #RRGGBB, uppercase).
// Rules live in src/db/schema.ts (single source); re-exported here for
// existing component imports.
export { HEX_PATTERN, normalizeHex };

export const categorySchema = z.object({
  name: nameSchema,
  hex: z.string().regex(HEX_PATTERN, "Use a #RRGGBB hex value"),
});

export type CategoryValues = z.infer<typeof categorySchema>;
