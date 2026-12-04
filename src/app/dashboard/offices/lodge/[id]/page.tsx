import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, panelClass } from "@/shared/ui/styles";
import { DeleteButton, OfficeForm, canManageCatalogs, deleteOfficeAction, getCommonLodgeOffice } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Editar cargo de logia · GLACH" };
export const dynamic = "force-dynamic";

export default async function EditLodgeOfficePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const office = await getCommonLodgeOffice(user, id);
  if (!office) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Cargos de logia</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{office.name}</h1>
      </div>
      <OfficeForm kind="LODGE" id={office.id} initial={{ name: office.name, sortOrder: office.sortOrder }} />
      <div className={`${panelClass} max-w-xl p-6`}>
        <h2 className="mb-3 font-serif text-lg font-semibold">Eliminar cargo</h2>
        {office.isMaster ? (
          <p className="text-sm text-muted">El Venerable Maestro no se puede eliminar: da acceso de administrador de logia.</p>
        ) : office.inUse ? (
          <p className="text-sm text-muted">Alguna logia ya usó este cargo (historial o biblioteca), por lo que no se puede eliminar.</p>
        ) : (
          <DeleteButton action={deleteOfficeAction.bind(null, "LODGE", office.id)} label="Eliminar en todas las logias" />
        )}
      </div>
    </div>
  );
}
