import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { RoleForm, canManageCatalogs, listRoles } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Nuevo rol · GLACH" };
export const dynamic = "force-dynamic";

export default async function NewRolePage() {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const roles = await listRoles(user);
  const nextOrder = roles.reduce((max, role) => Math.max(max, role.sortOrder), 0) + 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Roles</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Nuevo rol</h1>
      </div>
      <RoleForm
        id={null}
        initial={{ name: "", scope: "LODGE", sortOrder: nextOrder }}
      />
    </div>
  );
}
