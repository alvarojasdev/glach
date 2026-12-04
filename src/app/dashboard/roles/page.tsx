import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, goldButtonClass, panelClass, secondaryButtonClass } from "@/shared/ui/styles";
import { PERMISSIONS, canManageCatalogs, listRoles, roleScopeLabels } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Roles · GLACH" };
export const dynamic = "force-dynamic";

export default async function RolesPage() {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const roles = await listRoles(user);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Mantenedores</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Roles</h1>
          <p className="mt-1 text-sm text-muted">Definen qué puede hacer cada usuario del sistema y hasta dónde llega (todas las logias o solo la suya).</p>
        </div>
        <Link href="/dashboard/roles/new" className={goldButtonClass}>
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          Nuevo rol
        </Link>
      </div>

      <section className={panelClass}>
        <ul>
          {roles.map((role) => {
            const granted = PERMISSIONS.filter((permission) => role[permission.key]).map((permission) => permission.label);
            return (
              <li key={role.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-5 py-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {role.name}
                    {role.isSystem && <span className="ml-2 text-xs font-normal text-muted">Base</span>}
                  </p>
                  <p className="text-sm text-muted">
                    {roleScopeLabels[role.scope]} · {role.userCount} {role.userCount === 1 ? "usuario" : "usuarios"}
                  </p>
                  <p className="mt-1 text-xs text-muted">{granted.length ? `Permisos: ${granted.join(", ")}` : "Sin permisos de gestión"}</p>
                </div>
                <Link href={`/dashboard/roles/${role.id}`} className={secondaryButtonClass}>
                  Editar
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
