import Link from "next/link";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import type { UserFilters } from "../schemas/user-filters";

type Props = {
  values: UserFilters;
  lodges: { id: string; name: string; number: number | null }[];
  offices: { code: string; name: string; scope: "GRAND" | "LODGE"; lodgeName: string | null }[];
  roles: { code: string; name: string }[];
};

// Plain GET form: filters live in the URL, so results can be bookmarked and shared, and no JS is needed.
export function UserFiltersForm({ values, lodges, offices, roles }: Props) {
  const grandOffices = offices.filter((office) => office.scope === "GRAND");
  const lodgeOffices = offices.filter((office) => office.scope === "LODGE");
  const hasFilters = Boolean(values.lodgeId || values.office || values.role);

  return (
    <form method="get" className="flex flex-col">
      <div className="flex items-center gap-3 px-5 py-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" className="h-5 w-5 shrink-0 text-muted" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <label htmlFor="q" className="sr-only">
          Buscar
        </label>
        <input
          id="q"
          name="q"
          type="search"
          placeholder="Buscar por nombre o N° de registro"
          defaultValue={values.q ?? ""}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
        />
        <button type="submit" className={primaryButtonClass}>
          Buscar
        </button>
      </div>

      <details open={hasFilters} className="border-t border-border px-5 py-3">
        <summary className="cursor-pointer select-none text-sm text-muted">Filtros</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {lodges.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="lodgeId" className="text-sm font-medium">
                Logia
              </label>
              <select id="lodgeId" name="lodgeId" defaultValue={values.lodgeId ?? ""} className={inputClass}>
                <option value="">Todas las logias</option>
                {lodges.map((lodge) => (
                  <option key={lodge.id} value={lodge.id}>
                    {lodge.name}
                    {lodge.number ? ` N° ${lodge.number}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="office" className="text-sm font-medium">
              Cargo
            </label>
            <select id="office" name="office" defaultValue={values.office ?? ""} className={inputClass}>
              <option value="">Todos los cargos</option>
              <optgroup label="Gran Logia">
                {grandOffices.map((office) => (
                  <option key={office.code} value={office.code}>
                    {office.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Logia">
                {lodgeOffices.map((office) => (
                  <option key={office.code} value={office.code}>
                    {office.name}
                    {office.lodgeName ? ` · ${office.lodgeName}` : ""}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="role" className="text-sm font-medium">
              Rol
            </label>
            <select id="role" name="role" defaultValue={values.role ?? ""} className={inputClass}>
              <option value="">Todos los roles</option>
              {roles.map((role) => (
                <option key={role.code} value={role.code}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-3">
            <button type="submit" className={primaryButtonClass}>
              Filtrar
            </button>
            <Link href="/dashboard/users" className={secondaryButtonClass}>
              Limpiar
            </Link>
          </div>
        </div>
      </details>
    </form>
  );
}
