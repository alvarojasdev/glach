import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { UploadLibraryFileForm, canManageLibrary } from "@/modules/library";
import { listOfficeOptions } from "@/modules/users";
import { listRoleOptions } from "@/modules/catalogs";

export const metadata: Metadata = {
  title: "Subir archivo · GLACH",
};

export const dynamic = "force-dynamic";

export default async function UploadLibraryFilePage() {
  const user = await requireUser();
  if (!canManageLibrary(user)) redirect("/dashboard");

  const [offices, roles] = await Promise.all([listOfficeOptions(user), listRoleOptions(user)]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Biblioteca</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Subir archivo</h1>
        <p className="mt-1 text-sm text-muted">Elige el documento y quién puede verlo.</p>
      </div>
      <UploadLibraryFileForm
        roles={roles.map((role) => ({ value: role.code, label: role.name }))}
        offices={offices}
      />
    </div>
  );
}
