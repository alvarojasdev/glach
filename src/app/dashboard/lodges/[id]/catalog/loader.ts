import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { canManageLodgeCatalog } from "@/modules/catalogs";
import { getLodge } from "@/modules/lodges";

/** Shared guard of the lodge catalog pages: signed in, allowed for this lodge, and the lodge exists. */
export async function loadCatalogContext(params: Promise<{ id: string }>) {
  const user = await requireUser();
  const { id } = await params;
  if (!canManageLodgeCatalog(user, id)) redirect("/dashboard");
  const lodge = await getLodge(user, id).catch(() => null);
  if (!lodge) notFound();
  return { user, lodge };
}
