"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { assignOffice, endOffice } from "../services/office-terms";
import type { OfficeTermState } from "../types";

// Web form adapters for the office terms of a member.
export async function assignOfficeAction(userId: string, _previous: OfficeTermState, formData: FormData): Promise<OfficeTermState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let result;
  try {
    result = await assignOffice(user, userId, { officeId: formData.get("officeId"), startDate: formData.get("startDate"), endDate: formData.get("endDate") });
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { error: result.error, saved: false };
  revalidatePath(`/dashboard/users/${userId}`);
  return { error: null, saved: true };
}

export async function endOfficeAction(termId: string, userId: string, _previous: OfficeTermState, formData: FormData): Promise<OfficeTermState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let result;
  try {
    result = await endOffice(user, termId, formData.get("endDate"));
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }
  if (!result.ok) return { error: result.error, saved: false };
  revalidatePath(`/dashboard/users/${userId}`);
  return { error: null, saved: true };
}
