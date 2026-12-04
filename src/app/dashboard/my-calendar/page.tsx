import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { eyebrowClass, secondaryButtonClass } from "@/shared/ui/styles";
import {
  EventCalendar,
  currentMonth,
  dateKey,
  formatLodges,
  formatMonth,
  listMemberCalendarEvents,
  parseMonth,
  shiftMonth,
} from "@/modules/agenda";

export const metadata: Metadata = {
  title: "Calendario · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Read-only calendar for members: their lodges' events, general ones and those that name them. */
export default async function MyCalendarPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();

  const params = await searchParams;
  const now = today();
  const month = parseMonth(first(params.month)) ?? currentMonth(now);
  const events = await listMemberCalendarEvents(user, month);

  const query = (target: string) => `/dashboard/my-calendar?${new URLSearchParams({ month: target })}`;

  const rawTitle = new Date(Date.UTC(month.year, month.month - 1, 1)).toLocaleDateString("es-CL", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Agenda</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Calendario</h1>
      </div>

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

      <EventCalendar
        month={month}
        today={dateKey(now)}
        events={events.map((event) => ({
          id: event.id,
          kind: event.kind,
          audience: event.audience,
          title: event.title,
          description: event.description,
          eventDate: event.eventDate,
          startTime: event.startTime,
          location: event.location,
          dateLabel: event.eventDate.toLocaleDateString("es-CL", { dateStyle: "full", timeZone: "UTC" }),
          timeLabel: event.startTime
            ? `${event.startTime.toISOString().slice(11, 16)}${event.endTime ? ` a ${event.endTime.toISOString().slice(11, 16)}` : ""}`
            : "Todo el día",
          audienceLabel:
            event.audience === "EVERYONE"
              ? "Todos los miembros"
              : event.audience === "LODGE"
                ? `Todos los miembros de ${formatLodges(event.lodges, true)}`
                : "Personas específicas",
          participants: [],
        }))}
      />
    </div>
  );
}
