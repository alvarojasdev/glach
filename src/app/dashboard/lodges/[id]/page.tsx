import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { adminScope } from "@/shared/auth/scope";
import { eyebrowClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { canManageEvents, eventKindLabels, listUpcomingEvents } from "@/modules/agenda";
import { canManageLodgeCatalog, listLodgeOffices } from "@/modules/catalogs";
import { canManageUsers } from "@/modules/users";
import { LodgeEmblem, canEditLodge, canManageLodges, getLodge, lodgeStatusLabels, lodgeTypeLabels } from "@/modules/lodges";

export const metadata: Metadata = {
  title: "Perfil de logia · GLACH",
};

export const dynamic = "force-dynamic";

const pill = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";
const statusStyle = {
  ACTIVE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  SUSPENDED: "bg-red-50 text-red-800 ring-red-200",
  DORMANT: "bg-amber-50 text-amber-800 ring-amber-200",
} as const;
const typeStyle = {
  SYMBOLIC: "bg-accent/10 text-accent ring-accent/20",
  CAPITULAR: "bg-gold/15 text-[#7a5d1c] ring-gold/30",
} as const;

const formatDate = (date: Date | null) => (date ? date.toLocaleDateString("es-CL", { timeZone: "UTC" }) : "—");
const formatEventDate = (date: Date) =>
  date.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const formatTime = (time: Date) => time.toISOString().slice(11, 16);

export default async function LodgeProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireUser();
  if (!canManageLodges(actor)) redirect("/dashboard");

  const { id } = await params;
  const lodge = await getLodge(actor, id);
  if (!lodge) notFound();

  const isGlobal = adminScope(actor)?.all === true;
  const canEditCatalog = canManageLodgeCatalog(actor, lodge.id);
  const [upcomingEvents, lodgeOffices] = await Promise.all([
    canManageEvents(actor) ? listUpcomingEvents(actor, lodge.id) : [],
    canEditCatalog ? listLodgeOffices(actor, lodge.id) : [],
  ]);

  const members = lodge.type === "CAPITULAR" ? lodge._count.capitularMembers : lodge._count.users;

  // Every office of the lodge with who holds it now; without catalog access, only the offices that are held.
  const holders = new Map(lodge.userOffices.map((held) => [held.office.name, held.user]));
  const officers = canEditCatalog
    ? lodgeOffices.map((office) => ({ key: office.id, name: office.name, user: holders.get(office.name) ?? null }))
    : lodge.userOffices.map((held) => ({ key: held.id, name: held.office.name, user: held.user }));
  const filled = officers.filter((officer) => officer.user).length;

  const information: [string, string][] = [
    ["Gran logia", lodge.grandBody.name],
    ["Tipo", lodgeTypeLabels[lodge.type]],
    ["Número", lodge.number ? String(lodge.number) : "—"],
    ["Valle", lodge.valley ?? "—"],
    ["Fundación", formatDate(lodge.foundedAt)],
    ["Registrada en el sistema", formatDate(lodge.createdAt)],
  ];

  const stats = [
    {
      label: members === 1 ? "Miembro" : "Miembros",
      value: members,
      // The member roll filtered to this lodge.
      href: canManageUsers(actor) ? `/dashboard/users?lodgeId=${lodge.id}` : null,
    },
    { label: upcomingEvents.length === 1 ? "Próximo evento" : "Próximos eventos", value: upcomingEvents.length },
    { label: filled === 1 ? "Cargo asignado" : "Cargos asignados", value: filled },
  ];

  return (
    <div className="flex flex-col gap-8">
      {isGlobal && (
        <nav aria-label="Ruta" className="text-sm text-muted">
          <Link href="/dashboard/grand-bodies" className="hover:text-accent hover:underline">
            Grandes logias
          </Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/dashboard/grand-bodies/${lodge.grandBodyId}`} className="hover:text-accent hover:underline">
            {lodge.grandBody.name}
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-foreground">{lodge.name}</span>
        </nav>
      )}

      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <LodgeEmblem id={lodge.id} number={lodge.number} name={lodge.name} hasImage={Boolean(lodge.imageKey)} />
          <div>
            <p className={eyebrowClass}>{lodge.grandBody.name}</p>
            <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">
              {lodge.name}
              {lodge.number ? ` N° ${lodge.number}` : ""}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`${pill} ${typeStyle[lodge.type]}`}>{lodgeTypeLabels[lodge.type]}</span>
              <span className={`${pill} ${statusStyle[lodge.status]}`}>{lodgeStatusLabels[lodge.status]}</span>
              {lodge.valley && <span className="text-sm text-muted">Valle de {lodge.valley}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canEditLodge(actor, lodge.id) && (
            <Link href={`/dashboard/lodges/${lodge.id}/edit`} className={secondaryButtonClass}>
              Editar logia
            </Link>
          )}
          {canEditCatalog && (
            <Link href={`/dashboard/lodges/${lodge.id}/catalog`} className={secondaryButtonClass}>
              Cargos
            </Link>
          )}
          <Link href={`/dashboard/lodges/${lodge.id}/calendar`} className={primaryButtonClass}>
            Ver calendario
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-4 sm:max-w-xl">
        {stats.map((stat) => {
          const content = (
            <>
              <dd className="text-3xl font-semibold text-accent">{stat.value}</dd>
              <dt className="text-sm text-muted">{stat.label}</dt>
              {"href" in stat && stat.href && <p className="mt-1 text-xs font-medium text-accent group-hover:underline">Ver miembros →</p>}
            </>
          );
          return "href" in stat && stat.href ? (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-lg border border-border bg-surface px-5 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
            >
              {content}
            </Link>
          ) : (
            <div key={stat.label} className="rounded-lg border border-border bg-surface px-5 py-4 shadow-sm">
              {content}
            </div>
          );
        })}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <h2 className="border-b border-border pb-3 font-serif text-2xl font-semibold text-accent">Información</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {information.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium">{value}</dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Administrador</dt>
              <dd className="mt-0.5 text-sm font-medium">
                {lodge.administrator ? (
                  `${lodge.administrator.firstName} ${lodge.administrator.lastName}`
                ) : (
                  <span className="font-normal text-muted">Sin administrador asignado</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-serif text-2xl font-semibold text-accent">Próximos eventos</h2>
            <Link href={`/dashboard/lodges/${lodge.id}/calendar`} className="text-sm font-medium text-accent hover:underline">
              Ver calendario →
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No hay eventos próximos.</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-border">
              {upcomingEvents.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{event.title}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {formatEventDate(event.eventDate)}
                      {event.startTime && ` · ${formatTime(event.startTime)}${event.endTime ? `–${formatTime(event.endTime)}` : ""}`}
                      {event.location && ` · ${event.location}`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted">{eventKindLabels[event.kind]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
          <h2 className="font-serif text-2xl font-semibold text-accent">Oficiales</h2>
          {canEditCatalog && (
            <Link href={`/dashboard/lodges/${lodge.id}/catalog`} className="text-sm font-medium text-accent hover:underline">
              Ver cargos →
            </Link>
          )}
        </div>
        {officers.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Aún no hay oficiales asignados.</p>
        ) : (
          <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
            {officers.map((officer) => (
              <div key={officer.key}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{officer.name}</dt>
                <dd className="mt-0.5 text-sm font-medium">
                  {officer.user ? (
                    <Link href={`/dashboard/users/${officer.user.id}`} className="hover:underline">
                      {officer.user.firstName} {officer.user.lastName}
                    </Link>
                  ) : (
                    <span className="font-normal text-muted">Vacante</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}
