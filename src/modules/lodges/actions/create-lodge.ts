"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { readUploadedFile } from "@/shared/uploads";
import { readLodgeForm } from "../lib/read-lodge-form";
import { createLodge } from "../services/create-lodge";
import type { CreateLodgeState } from "../types";

// Web form adapter: reads the form, calls the service, maps the outcome to state or a redirect.
export async function createLodgeAction(
  _previous: CreateLodgeState,
  formData: FormData,
): Promise<CreateLodgeState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values = readLodgeForm(formData);

  const image = await readUploadedFile(formData.get("image"));

  let result;
  try {
    result = await createLodge(user, values, image);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values };

  redirect(`/dashboard/grand-bodies/${values.grandBodyId}`);
}
