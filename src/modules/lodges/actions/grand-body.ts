"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { readUploadedFile } from "@/shared/uploads";
import { saveGrandBody } from "../services/grand-bodies";
import type { GrandBodyFormState } from "../types";

export async function saveGrandBodyAction(
  id: string | null,
  _previous: GrandBodyFormState,
  formData: FormData,
): Promise<GrandBodyFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = { name: String(formData.get("name") ?? ""), shortName: String(formData.get("shortName") ?? "") };
  const logo = await readUploadedFile(formData.get("logo"));

  let result;
  try {
    result = await saveGrandBody(user, id, values, logo);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { errors: result.errors as Record<string, string>, values };
  redirect(`/dashboard/grand-bodies/${result.id}`);
}
