"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { deleteCommonLodgeOffice, saveCommonLodgeOffice } from "../services/lodge-offices";
import { deleteOffice, saveOffice } from "../services/offices";
import type { CatalogFormState, DeleteState } from "../types";

export type OfficeKind = "GRAND" | "LODGE";

// Web form adapters: read the form, call the service, map the outcome to state or a redirect.
export async function saveOfficeAction(
  kind: OfficeKind,
  id: number | null,
  _previous: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = {
    name: String(formData.get("name") ?? ""),
    sortOrder: String(formData.get("sortOrder") ?? ""),
  };

  let result;
  try {
    result = await (kind === "LODGE" ? saveCommonLodgeOffice : saveOffice)(user, id, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { errors: result.errors as Record<string, string>, values };
  redirect("/dashboard/offices");
}

export async function deleteOfficeAction(kind: OfficeKind, id: number): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let result;
  try {
    result = await (kind === "LODGE" ? deleteCommonLodgeOffice : deleteOffice)(user, id);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { error: result.error };
  redirect("/dashboard/offices");
}
