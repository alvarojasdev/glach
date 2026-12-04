import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { adminScope } from "@/shared/auth/scope";
import { eyebrowClass } from "@/shared/ui/styles";
import { CreateUserForm, NEW_MEMBER_ROLE_CODE, assignableRoles, canManageUsers, getUserForEdit, listLodgeRoleOptions, toFormValues } from "@/modules/users";
import { listRoleOptions } from "@/modules/catalogs";
import { listLodges } from "@/modules/lodges";

export const metadata: Metadata = { title: "Editar miembro · GLACH" };
export const dynamic = "force-dynamic";

const isAdminRole = (role: { canManageUsers: boolean; canManageLodges: boolean; canManageAgenda: boolean; canManageLibrary: boolean; canManageCatalogs: boolean }) =>
  role.canManageUsers || role.canManageLodges || role.canManageAgenda || role.canManageLibrary || role.canManageCatalogs;

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageUsers(user)) redirect("/dashboard");

  const member = await getUserForEdit(user, (await params).id);
  if (!member) notFound();

  const [lodges, roleOptions, lodgeRoles] = await Promise.all([listLodges(user), listRoleOptions(user), listLodgeRoleOptions(user)]);

  // Only "brother" is offered for now. The member's current role stays selectable so saving does not change it.
  const roles = assignableRoles(user, roleOptions).filter((role) => role.code === NEW_MEMBER_ROLE_CODE);
  const current = roleOptions.find((role) => role.code === member.role.code);
  if (current && !roles.some((role) => role.code === current.code)) roles.unshift(current);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Cuadro de la logia</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">
          Editar a {member.firstName} {member.lastName}
        </h1>
      </div>
      <CreateUserForm
        lodgeRoles={lodgeRoles}
        lodges={lodges.map(({ id, name, number, valley, type }) => ({ id, name, number, valley, type }))}
        roles={roles.map((role) => ({ value: role.code, label: role.name, administersLodge: role.scope === "LODGE" && isAdminRole(role) }))}
        allowNoLodge={adminScope(user)?.all === true}
        edit={{
          userId: member.id,
          initial: {
            errors: {},
            values: toFormValues(member),
            capitularLodgeIds: member.capitularLodges.map((row) => row.lodgeId),
            lodgeRoleIds: member.lodgeRoles.map((row) => String(row.lodgeRoleId)),
          },
        }}
      />
    </div>
  );
}
