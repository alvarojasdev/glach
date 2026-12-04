import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { EditAudienceForm, canManageLibrary, getLibraryFileAudience } from "@/modules/library";
import { listOfficeOptions } from "@/modules/users";
import { listRoleOptions } from "@/modules/catalogs";

export const metadata: Metadata = {
  title: "Editar permisos · GLACH",
};

export const dynamic = "force-dynamic";

export default async function LibraryFilePermissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageLibrary(user)) redirect("/dashboard");

  const file = await getLibraryFileAudience(user, (await params).id);
  if (!file) notFound();
  const [offices, roles] = await Promise.all([listOfficeOptions(user), listRoleOptions(user)]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Biblioteca</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Editar permisos</h1>
        <p className="mt-1 text-sm text-muted">Elige quién puede ver «{file.title}».</p>
      </div>
      <EditAudienceForm
        fileId={file.id}
        selected={{ roles: file.roles, offices: file.offices }}
        roles={roles.map((role) => ({ value: role.code, label: role.name }))}
        offices={offices}
      />
    </div>
  );
}
