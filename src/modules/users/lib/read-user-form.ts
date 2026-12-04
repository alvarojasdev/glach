import type { CreateUserState } from "../types";

/** Reads the member form (create and edit share it): text values plus the two lists. */
export function readUserForm(formData: FormData) {
  const read = (name: string) => String(formData.get(name) ?? "");
  const values: CreateUserState["values"] = {
    firstName: read("firstName"),
    lastName: read("lastName"),
    nationalIdType: read("nationalIdType"),
    nationalId: read("nationalId"),
    birthDate: read("birthDate"),
    initiationDate: read("initiationDate"),
    birthPlace: read("birthPlace"),
    nationality: read("nationality"),
    maritalStatus: read("maritalStatus"),
    profession: read("profession"),
    phone: read("phone"),
    email: read("email"),
    city: read("city"),
    address: read("address"),
    notes: read("notes"),
    emergencyContactName: read("emergencyContactName"),
    emergencyContactRelationship: read("emergencyContactRelationship"),
    emergencyContactPhone: read("emergencyContactPhone"),
    emergencyContactEmail: read("emergencyContactEmail"),
    emergencyContactAddress: read("emergencyContactAddress"),
    role: read("role"),
    degree: read("degree"),
    lodgeId: read("lodgeId"),
    adminLodgeId: read("adminLodgeId"),
    password: read("password"),
  };
  return {
    values,
    capitularLodgeIds: formData.getAll("capitularLodgeIds").map(String),
    lodgeRoleIds: formData.getAll("lodgeRoleIds").map(String),
  };
}
