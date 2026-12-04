import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { OfficeForm, canManageCatalogs, listOffices } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Nuevo cargo · GLACH" };
export const dynamic = "force-dynamic";

export default async function NewOfficePage() {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const offices = await listOffices(user);
  const nextOrder = offices.reduce((max, office) => Math.max(max, office.sortOrder), 0) + 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Cargos</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Nuevo cargo</h1>
      </div>
      <OfficeForm id={null} initial={{ name: "", sortOrder: nextOrder }} />
    </div>
  );
}
