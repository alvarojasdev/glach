import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { adminScope } from "@/shared/auth/scope";
import { eyebrowClass, goldButtonClass, inputClass, secondaryButtonClass } from "@/shared/ui/styles";
import {
  EventCalendar,
  canManageEvents,
  currentMonth,
  dateKey,
  formatLodges,
  formatMonth,
  listCalendarEvents,
  parseMonth,
  shiftMonth,
} from "@/modules/agenda";
import { listLodges } from "@/modules/lodges";
import { degreeLabels } from "@/modules/users";

export const metadata: Metadata = {
  title: "Calendario · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const params = await searchParams;
  const now = today();
  const month = parseMonth(first(params.month)) ?? currentMonth(now);
  const lodgeId = first(params.lodge) || undefined;

  const scope = adminScope(user);
  const lodges = scope?.all ? await listLodges(user) : [];
  const events = await listCalendarEvents(user, month, lodgeId);

  const query = (target: string, lodge = lodgeId) => {
    const search = new URLSearchParams({ month: target });
    if (lodge) search.set("lodge", lodge);
    return `/dashboard/calendar?${search}`;
  };

  const rawTitle = new Date(Date.UTC(month.year, month.month - 1, 1)).toLocaleDateString("es-CL", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  const legend = [
    ["bg-gold/25", "Todos los miembros"],
    ["bg-accent/10", "Una o varias logias"],
    ["bg-accent-light/20", "Personas específicas"],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Agenda</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Calendario</h1>
        </div>
        <Link href="/dashboard/events/new" className={goldButtonClass}>
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Crear evento
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={query(formatMonth(shiftMonth(month, -1)))} aria-label="Mes anterior" className={secondaryButtonClass}>
            ←
          </Link>
          <Link href={query(formatMonth(shiftMonth(month, 1)))} aria-label="Mes siguiente" className={secondaryButtonClass}>
            →
          </Link>
          <Link href={query(formatMonth(currentMonth(now)))} className={secondaryButtonClass}>
            Hoy
          </Link>
          <h2 className="ml-2 font-serif text-2xl font-semibold">{title}</h2>
        </div>

        {lodges.length > 1 && (
          <form method="get" className="flex items-center gap-2">
            <input type="hidden" name="month" value={formatMonth(month)} />
            <label htmlFor="lodge" className="sr-only">
              Filtrar por logia
            </label>
            <select id="lodge" name="lodge" defaultValue={lodgeId ?? ""} className={`${inputClass} sm:w-64`}>
              <option value="">Todas las logias</option>
              {lodges.map((lodge) => (
                <option key={lodge.id} value={lodge.id}>
                  {lodge.name}
                  {lodge.number ? ` N° ${lodge.number}` : ""}
                </option>
              ))}
            </select>
            <button type="submit" className={secondaryButtonClass}>
              Filtrar
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
        {legend.map(([swatch, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded ${swatch}`} /> {label}
          </span>
        ))}
      </div>

      <EventCalendar
        month={month}
        today={dateKey(now)}
        createHrefBase="/dashboard/events/new?date="
        events={events.map((event) => ({
          id: event.id,
          kind: event.kind,
          audience: event.audience,
          title: event.title,
          description: event.description,
          eventDate: event.eventDate,
          startTime: event.startTime,
          location: event.location,
          href: `/dashboard/events/${event.id}`,
          dateLabel: event.eventDate.toLocaleDateString("es-CL", { dateStyle: "full", timeZone: "UTC" }),
          timeLabel: event.startTime
            ? `${event.startTime.toISOString().slice(11, 16)}${event.endTime ? ` a ${event.endTime.toISOString().slice(11, 16)}` : ""}`
            : "Todo el día",
          audienceLabel:
            event.audience === "EVERYONE"
              ? "Todos los miembros"
              : event.audience === "LODGE"
                ? `Todos los miembros de ${formatLodges(event.lodges, true)}`
                : event.participants.length === 0
                  ? "Sin participantes asignados"
                  : "Personas específicas",
          participants: event.participants.map(({ user: person }) => ({
            id: person.id,
            name: `${person.lastName}, ${person.firstName}`,
            degree: degreeLabels[person.degree],
          })),
        }))}
      />
    </div>
  );
}
