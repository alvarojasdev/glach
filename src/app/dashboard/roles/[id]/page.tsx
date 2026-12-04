import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, panelClass } from "@/shared/ui/styles";
import { DeleteButton, RoleForm, canManageCatalogs, deleteRoleAction, getRole } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Editar rol · GLACH" };
export const dynamic = "force-dynamic";

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const role = await getRole(user, id);
  if (!role) notFound();

  const scopeLocked = role.isSystem
    ? "El alcance de un rol base no se puede cambiar."
    : role.userCount > 0
      ? "Hay usuarios con este rol: el alcance no se puede cambiar."
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Roles</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{role.name}</h1>
      </div>
      <RoleForm
        id={role.id}
        initial={{ name: role.name, scope: role.scope, sortOrder: role.sortOrder }}
        scopeLocked={scopeLocked}
      />
      <div className={`${panelClass} max-w-2xl p-6`}>
        <h2 className="mb-3 font-serif text-lg font-semibold">Eliminar rol</h2>
        {role.isSystem ? (
          <p className="text-sm text-muted">Los roles base no se pueden eliminar.</p>
        ) : role.inUse ? (
          <p className="text-sm text-muted">Este rol está en uso (usuarios o biblioteca), por lo que no se puede eliminar.</p>
        ) : (
          <DeleteButton action={deleteRoleAction.bind(null, role.id)} label="Eliminar este rol" />
        )}
      </div>
    </div>
  );
}
