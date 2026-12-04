import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { CreateUserForm, NEW_MEMBER_ROLE_CODE, assignableRoles, canManageUsers, listLodgeRoleOptions } from "@/modules/users";
import { listRoleOptions } from "@/modules/catalogs";
import { adminScope } from "@/shared/auth/scope";
import { eyebrowClass } from "@/shared/ui/styles";
import { listLodges } from "@/modules/lodges";

export const metadata: Metadata = {
  title: "Registrar miembro · GLACH",
};

export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  const user = await requireUser();
  if (!canManageUsers(user)) redirect("/dashboard");

  const [lodges, roleOptions, lodgeRoles] = await Promise.all([listLodges(user), listRoleOptions(user), listLodgeRoleOptions(user)]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Cuadro de la logia</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Registrar miembro</h1>
        <p className="mt-1 text-sm text-muted">El miembro podrá ingresar con la contraseña temporal.</p>
      </div>
      <CreateUserForm
        lodgeRoles={lodgeRoles}
        lodges={lodges.map(({ id, name, number, valley, type }) => ({ id, name, number, valley, type }))}
        roles={assignableRoles(user, roleOptions).filter((role) => role.code === NEW_MEMBER_ROLE_CODE).map((role) => ({
          value: role.code,
          label: role.name,
          administersLodge:
            role.scope === "LODGE" &&
            (role.canManageUsers || role.canManageLodges || role.canManageAgenda || role.canManageLibrary || role.canManageCatalogs),
        }))}
        // Only global administrators can create users without a lodge (global roles).
        allowNoLodge={adminScope(user)?.all === true}
      />
    </div>
  );
}
