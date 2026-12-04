import type { ZodError } from "zod";

/** First error message per field. Issues without a path are reported under "form". */
export function fieldErrors<Field extends string>(error: ZodError): Partial<Record<Field | "form", string>> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors as Partial<Record<Field | "form", string>>;
}
