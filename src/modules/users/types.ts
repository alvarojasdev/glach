export type CreateUserField =
  | "firstName"
  | "lastName"
  | "nationalIdType"
  | "nationalId"
  | "birthDate"
  | "initiationDate"
  | "birthPlace"
  | "nationality"
  | "maritalStatus"
  | "profession"
  | "phone"
  | "email"
  | "city"
  | "address"
  | "notes"
  | "emergencyContactName"
  | "emergencyContactRelationship"
  | "emergencyContactPhone"
  | "emergencyContactEmail"
  | "emergencyContactAddress"
  | "role"
  | "degree"
  | "lodgeId"
  | "capitularLodgeIds"
  | "lodgeRoleIds"
  | "adminLodgeId"
  | "password";

/** Fields held as plain text. `capitularLodgeIds` is a list and lives next to `values`. */
export type CreateUserTextField = Exclude<CreateUserField, "capitularLodgeIds" | "lodgeRoleIds">;

export type CreateUserState = {
  errors: Partial<Record<CreateUserField | "form", string>>;
  values: Record<CreateUserTextField, string>;
  capitularLodgeIds: string[];
  lodgeRoleIds: string[];
};

export const emptyCreateUserState: CreateUserState = {
  errors: {},
  capitularLodgeIds: [],
  lodgeRoleIds: [],
  values: {
    firstName: "",
    lastName: "",
    nationalIdType: "RUT",
    nationalId: "",
    birthDate: "",
    initiationDate: "",
    birthPlace: "",
    nationality: "",
    maritalStatus: "",
    profession: "",
    phone: "",
    email: "",
    city: "",
    address: "",
    notes: "",
    emergencyContactName: "",
    emergencyContactRelationship: "",
    emergencyContactPhone: "",
    emergencyContactEmail: "",
    emergencyContactAddress: "",
    role: "BROTHER",
    degree: "APPRENTICE",
    lodgeId: "",
    adminLodgeId: "",
    password: "",
  },
};

export type OfficeTermState = { error: string | null; saved: boolean };
export const emptyOfficeTermState: OfficeTermState = { error: null, saved: false };
