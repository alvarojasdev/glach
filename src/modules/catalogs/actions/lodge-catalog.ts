"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { deleteLodgeRole, saveLodgeRole } from "../services/lodge-catalog";
import type { CatalogFormState, DeleteState } from "../types";

/** Only the informational roles belong to one lodge; offices are common to all (see lodge-offices). */
export type LodgeCatalogKind = "role";

const back = (lodgeId: string) => `/dashboard/lodges/${lodgeId}/catalog`;

export async function saveLodgeCatalogAction(
  kind: LodgeCatalogKind,
  lodgeId: string,
  id: number | null,
  _previous: CatalogFormState,
  formData: FormData,
): Promise<CatalogFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = { name: String(formData.get("name") ?? ""), sortOrder: String(formData.get("sortOrder") ?? "") };

  let result;
  try {
    result = await saveLodgeRole(user, lodgeId, id, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { errors: result.errors as Record<string, string>, values };
  redirect(back(lodgeId));
}

export async function deleteLodgeCatalogAction(kind: LodgeCatalogKind, lodgeId: string, id: number): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let result;
  try {
    result = await deleteLodgeRole(user, lodgeId, id);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { error: result.error };
  redirect(back(lodgeId));
}
