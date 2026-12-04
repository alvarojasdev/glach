import type { CreateLodgeState } from "../types";

/** The text fields of the lodge form, as submitted. */
export function readLodgeForm(formData: FormData): CreateLodgeState["values"] {
  const read = (name: string) => String(formData.get(name) ?? "");
  return {
    grandBodyId: read("grandBodyId"),
    name: read("name"),
    number: read("number"),
    valley: read("valley"),
    type: read("type"),
    status: read("status"),
    foundedAt: read("foundedAt"),
  };
}
