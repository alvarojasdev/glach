export type CatalogResult<Field extends string> =
  | { ok: true }
  | { ok: false; errors: Partial<Record<Field | "form", string>> };

export type CatalogFormState = {
  errors: Record<string, string>;
  values: Record<string, string>;
};

export const emptyCatalogFormState: CatalogFormState = { errors: {}, values: {} };

export type DeleteState = { error?: string };
