import type { Metadata } from "next";
import Link from "next/link";
import { eyebrowClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { canManageCatalogs, listLodgeOffices } from "@/modules/catalogs";
import { loadCatalogContext } from "./loader";

export const metadata: Metadata = { title: "Cargos · GLACH" };
export const dynamic = "force-dynamic";

export default async function LodgeCatalogPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, lodge } = await loadCatalogContext(params);
  const offices = await listLodgeOffices(user, lodge.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>{lodge.name}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Cargos</h1>
          <p className="mt-1 text-sm text-muted">Todas las logias tienen los mismos cargos. Se asignan desde el perfil de cada miembro.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canManageCatalogs(user) && (
            <Link href="/dashboard/offices" className={primaryButtonClass}>
              Editar cargos
            </Link>
          )}
          <Link href={`/dashboard/lodges/${lodge.id}`} className={secondaryButtonClass}>
            Volver a la logia
          </Link>
        </div>
      </div>

      <section className={panelClass}>
        {offices.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Sin cargos.</p>
        ) : (
          <ul>
            {offices.map((office) => (
              <li key={office.id} className="flex items-center gap-4 border-b border-border px-5 py-3 last:border-0">
                <span className="w-8 text-sm text-muted">{office.sortOrder}</span>
                <span className="flex-1 font-medium">{office.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
