"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { deleteRole, saveRole } from "../services/roles";
import type { CatalogFormState, DeleteState } from "../types";

export async function saveRoleAction(
  id: number | null,
  _previous: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = {
    name: String(formData.get("name") ?? ""),
    scope: String(formData.get("scope") ?? ""),
    sortOrder: String(formData.get("sortOrder") ?? ""),
  };

  let result;
  try {
    result = await saveRole(user, id, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { errors: result.errors as Record<string, string>, values };
  redirect("/dashboard/roles");
}

export async function deleteRoleAction(id: number): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let result;
  try {
    result = await deleteRole(user, id);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { error: result.error };
  redirect("/dashboard/roles");
}
