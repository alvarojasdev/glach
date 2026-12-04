"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, destroySession } from "@/shared/auth/session";
import { loginPortalForRole, loginPortalPaths } from "@/shared/auth/roles";

export async function logout(): Promise<void> {
  // Send each account back to its own sign-in screen.
  const user = await getCurrentUser();
  const path = user ? loginPortalPaths[loginPortalForRole(user.role.code)] : "/login";
  await destroySession();
  redirect(path);
}
