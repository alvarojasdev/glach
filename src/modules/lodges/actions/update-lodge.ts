"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { readUploadedFile } from "@/shared/uploads";
import { readLodgeForm } from "../lib/read-lodge-form";
import { updateLodge } from "../services/update-lodge";
import type { CreateLodgeState } from "../types";

export async function updateLodgeAction(lodgeId: string, _previous: CreateLodgeState, formData: FormData): Promise<CreateLodgeState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = readLodgeForm(formData);
  const image = await readUploadedFile(formData.get("image"));

  let result;
  try {
    result = await updateLodge(user, lodgeId, values, image, formData.get("removeImage") === "on");
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values };

  // The lodge name and emblem also appear in the menu.
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/lodges/${lodgeId}`);
}
