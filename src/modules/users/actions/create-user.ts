"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { readUserForm } from "../lib/read-user-form";
import { createUser } from "../services/create-user";
import { updateUser } from "../services/update-user";
import type { CreateUserState } from "../types";

// Web form adapters: read the form, call the service, map the outcome to state or a redirect.
export async function createUserAction(
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { values, capitularLodgeIds, lodgeRoleIds } = readUserForm(formData);

  let result;
  try {
    result = await createUser(user, { ...values, capitularLodgeIds, lodgeRoleIds });
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  // Never send the temporary password back to the browser.
  if (!result.ok) return { errors: result.errors, values: { ...values, password: "" }, capitularLodgeIds, lodgeRoleIds };

  redirect("/dashboard/users");
}

export async function updateUserAction(
  id: string,
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { values, capitularLodgeIds, lodgeRoleIds } = readUserForm(formData);

  let result;
  try {
    result = await updateUser(user, id, { ...values, capitularLodgeIds, lodgeRoleIds });
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values: { ...values, password: "" }, capitularLodgeIds, lodgeRoleIds };

  redirect(`/dashboard/users/${result.userId}`);
}
