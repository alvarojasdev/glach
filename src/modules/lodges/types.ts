export type CreateLodgeTextField = "grandBodyId" | "name" | "number" | "valley" | "type" | "status" | "foundedAt";
export type CreateLodgeField = CreateLodgeTextField | "image";

export type CreateLodgeState = {
  errors: Partial<Record<CreateLodgeField | "form", string>>;
  values: Record<CreateLodgeTextField, string>;
};

export const emptyCreateLodgeState: CreateLodgeState = {
  errors: {},
  values: { grandBodyId: "", name: "", number: "", valley: "", type: "SYMBOLIC", status: "ACTIVE", foundedAt: "" },
};

export type GrandBodyFormState = {
  errors: Record<string, string>;
  values: { name: string; shortName: string };
};

export const emptyGrandBodyState: GrandBodyFormState = { errors: {}, values: { name: "", shortName: "" } };
