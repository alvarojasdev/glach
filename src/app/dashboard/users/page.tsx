import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, goldButtonClass, panelClass, secondaryButtonClass } from "@/shared/ui/styles";
import {
  UserFiltersForm,
  assignableRoles,
  canHoldOffice,
  canManageUsers,
  degreeLabels,
  getMemberOverview,
  listOfficeOptions,
  listUsers,
  userFiltersSchema,
  userStatusLabels,
} from "@/modules/users";
import { listLodges, listUpcomingAnniversaries } from "@/modules/lodges";
import { listRoleOptions } from "@/modules/catalogs";

export const metadata: Metadata = {
  title: "Miembros · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const statusClass: Record<keyof typeof userStatusLabels, string> = {
  ACTIVE: "border-green-700/25 bg-green-50 text-green-800",
  INVITED: "border-accent-light/40 bg-sky-50 text-accent",
  SUSPENDED: "border-amber-700/30 bg-amber-50 text-amber-800",
  DECEASED: "border-border bg-black/5 text-muted",
  DISABLED: "border-red-800/25 bg-red-50 text-danger",
};

function formatDate(date: Date | null) {
  return date ? date.toLocaleDateString("es-CL", { timeZone: "UTC" }) : "—";
}

function inDays(days: number) {
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
}

function DateBadge({ date }: { date: Date }) {
  const day = date.getUTCDate();
  const month = date.toLocaleDateString("es-CL", { month: "short", timeZone: "UTC" }).replace(".", "");
  return (
    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md bg-gold/20 text-[#6b5320]">
      <span className="font-serif text-lg font-semibold leading-none">{day}</span>
      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest">{month}</span>
    </div>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  if (!canManageUsers(user)) redirect("/dashboard");

  // Repeated query params arrive as arrays; use the first value.
  const raw = Object.fromEntries(
    Object.entries(await searchParams).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const filters = userFiltersSchema.parse(raw);
  const hasFilters = Object.values(filters).some(Boolean);

  const [users, lodges, offices, roles, overview, anniversaries] = await Promise.all([
    listUsers(user, filters),
    listLodges(user),
    listOfficeOptions(user),
    listRoleOptions(user),
    getMemberOverview(user, filters),
    listUpcomingAnniversaries(user),
  ]);

  const stats = [
    { label: "Registrados", value: overview.stats.total },
    { label: "Activos", value: overview.stats.active },
    { label: "Suspendidos", value: overview.stats.suspended },
    { label: "Fallecidos", value: overview.stats.deceased },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>{user.role.scope === "LODGE" ? "Cuadro de la logia" : "Cuadro general"}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Miembros</h1>
        </div>
        <Link href="/dashboard/users/new" className={goldButtonClass}>
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Registrar miembro
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={`${panelClass} px-5 py-4`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{stat.label}</p>
            <p className="mt-3 font-serif text-3xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panelClass}>
          <h2 className="border-b border-border px-5 py-4 font-serif text-xl font-semibold">Cumpleaños cercanos</h2>
          {overview.birthdays.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Ningún cumpleaños en los próximos 30 días.</p>
          ) : (
            <ul>
              {overview.birthdays.map((birthday) => (
                <li key={birthday.id} className="flex items-center gap-4 border-b border-border px-5 py-3 last:border-0">
                  <DateBadge date={birthday.date} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/users/${birthday.id}`} className="font-serif text-lg font-semibold hover:underline">
                      {birthday.firstName} {birthday.lastName}
                    </Link>
                    <p className="text-sm text-muted">Cumple {birthday.turns} años</p>
                  </div>
                  <span className="text-sm text-muted">{inDays(birthday.days)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={panelClass}>
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-serif text-xl font-semibold">Próximos aniversarios de logias</h2>
            <Link href="/dashboard/lodges" className="text-sm text-muted hover:text-accent">
              Ver logias
            </Link>
          </div>
          {anniversaries.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Ningún aniversario en los próximos 60 días.</p>
          ) : (
            <ul>
              {anniversaries.map((lodge) => (
                <li key={lodge.id} className="flex items-center gap-4 border-b border-border px-5 py-3 last:border-0">
                  <DateBadge date={lodge.date} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/lodges/${lodge.id}`} className="font-serif text-lg font-semibold hover:underline">
                      {lodge.name}
                      {lodge.number ? ` N° ${lodge.number}` : ""}
                    </Link>
                    <p className="text-sm text-muted">{lodge.years} años de fundación</p>
                  </div>
                  <span className="text-sm text-muted">{inDays(lodge.days)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={panelClass}>
        <UserFiltersForm
          values={filters}
          lodges={lodges.map(({ id, name, number }) => ({ id, name, number }))}
          offices={offices}
          roles={roles.map(({ code, name }) => ({ code, name }))}
        />

        {users.length === 0 ? (
          <p className="border-t border-border p-8 text-center text-sm text-muted">
            {hasFilters ? "Ningún miembro coincide con estos filtros." : "Aún no hay miembros. Registra el primero."}
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-[11px] uppercase tracking-[0.2em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">N°</th>
                  <th className="px-5 py-3 font-semibold">Nombre</th>
                  <th className="px-5 py-3 font-semibold">Grado</th>
                  <th className="px-5 py-3 font-semibold">Cargo vigente</th>
                  <th className="px-5 py-3 font-semibold">Iniciación</th>
                  <th className="px-5 py-3 font-semibold">Estado</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map((row) => (
                  <tr key={row.id} className="border-b border-border last:border-0 hover:bg-black/[0.02]">
                    <td className="px-5 py-4 text-muted">{row.registrationNumber ?? "—"}</td>
                    <td className="px-5 py-4">
                      <Link href={`/dashboard/users/${row.id}`} className="font-serif text-lg font-semibold hover:underline">
                        {row.lastName}, {row.firstName}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <span className="whitespace-nowrap rounded-md border border-gold/50 bg-gold/20 px-2.5 py-1 text-xs font-semibold text-[#6b5320]">
                        {degreeLabels[row.degree]}
                      </span>
                    </td>
                    <td className="px-5 py-4">{row.offices.map((held) => held.office.name).join(", ") || "—"}</td>
                    <td className="px-5 py-4">{formatDate(row.initiationDate)}</td>
                    <td className="px-5 py-4">
                      <span className={`whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold ${statusClass[row.status]}`}>
                        {userStatusLabels[row.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      {/* Same rule as the edit page: you may change a member whose role you could hand out (or yourself). */}
                      {(row.id === user.id || assignableRoles(user, [row.role]).length > 0) && (
                        <span className="flex justify-end gap-2">
                          <Link href={`/dashboard/users/${row.id}/edit`} className={secondaryButtonClass}>
                            Editar
                          </Link>
                          {canHoldOffice(row.degree) && (
                            <Link href={`/dashboard/users/${row.id}#cargos`} className={secondaryButtonClass}>
                              Cargo
                            </Link>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
