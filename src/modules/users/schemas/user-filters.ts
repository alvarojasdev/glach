import { z } from "zod";

// Filters come from the URL, so every value is untrusted: an invalid one is ignored, never an error.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional().catch(undefined));

export const userFiltersSchema = z.object({
  q: optional(z.string().trim().max(100)),
  lodgeId: optional(z.string().uuid()),
  office: optional(z.string().regex(/^[A-Z0-9_]{2,60}$/)),
  role: optional(z.string().regex(/^[A-Z][A-Z0-9_]{1,59}$/)),
});

export type UserFilters = z.infer<typeof userFiltersSchema>;
