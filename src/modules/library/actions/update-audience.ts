"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { updateLibraryFileAudience } from "../services/library-audience";
import type { EditAudienceState } from "../types";

export async function updateAudienceAction(fileId: string, _previous: EditAudienceState, formData: FormData): Promise<EditAudienceState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = { roles: formData.getAll("roles").map(String), offices: formData.getAll("offices").map(String) };
  let result;
  try {
    result = await updateLibraryFileAudience(user, fileId, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { errors: result.errors, values };

  revalidatePath("/dashboard/library");
  redirect("/dashboard/library");
}
