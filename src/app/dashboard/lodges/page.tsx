import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { adminScope } from "@/shared/auth/scope";
import { canManageLodges } from "@/modules/lodges";

export const dynamic = "force-dynamic";

/**
 * There is no flat lodge list. Global administrators browse grand bodies first and pick the lodges inside one;
 * an administrator limited to one lodge goes straight to it.
 */
export default async function LodgesPage() {
  const user = await requireUser();
  if (!canManageLodges(user)) redirect("/dashboard");

  const scope = adminScope(user);
  if (scope && !scope.all) redirect(`/dashboard/lodges/${scope.lodgeId}`);
  redirect("/dashboard/grand-bodies");
}
