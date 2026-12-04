import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, goldButtonClass, panelClass, secondaryButtonClass } from "@/shared/ui/styles";
import { canManageCatalogs, listCommonLodgeOffices, listOffices, officeScopeLabels } from "@/modules/catalogs";

export const metadata: Metadata = { title: "Cargos · GLACH" };
export const dynamic = "force-dynamic";

export default async function OfficesPage() {
  const user = await requireUser();
  if (!canManageCatalogs(user)) redirect("/dashboard");

  const [offices, lodgeOffices] = await Promise.all([listOffices(user), listCommonLodgeOffices(user)]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Mantenedores</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Cargos</h1>
          <p className="mt-1 text-sm text-muted">Cargos de la Gran Logia y de las logias. Todas las logias tienen los mismos cargos.</p>
        </div>
        <Link href="/dashboard/offices/new" className={goldButtonClass}>
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          Nuevo cargo de Gran Logia
        </Link>
      </div>

      <section className={panelClass}>
        <h2 className="border-b border-border px-5 py-4 font-serif text-xl font-semibold">{officeScopeLabels.GRAND}</h2>
        {offices.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Sin cargos.</p>
        ) : (
          <ul>
            {offices.map((office) => (
              <li key={office.id} className="flex items-center gap-4 border-b border-border px-5 py-3 last:border-0">
                <span className="w-8 text-sm text-muted">{office.sortOrder}</span>
                <span className="flex-1 font-medium">{office.name}</span>
                {office.inUse && <span className="text-xs text-muted">En uso</span>}
                <Link href={`/dashboard/offices/${office.id}`} className={secondaryButtonClass}>
                  Editar
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-serif text-xl font-semibold">Cargos de logia</h2>
            <p className="text-sm text-muted">Los cambios se aplican en todas las logias.</p>
          </div>
          <Link href="/dashboard/offices/lodge/new" className={goldButtonClass}>
            <span aria-hidden="true" className="text-lg leading-none">+</span>
            Nuevo cargo de logia
          </Link>
        </div>
        {lodgeOffices.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Sin cargos.</p>
        ) : (
          <ul>
            {lodgeOffices.map((office) => (
              <li key={office.id} className="flex items-center gap-4 border-b border-border px-5 py-3 last:border-0">
                <span className="w-8 text-sm text-muted">{office.sortOrder}</span>
                <span className="flex-1 font-medium">{office.name}</span>
                {office.inUse && <span className="text-xs text-muted">En uso</span>}
                <Link href={`/dashboard/offices/lodge/${office.id}`} className={secondaryButtonClass}>
                  Editar
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
