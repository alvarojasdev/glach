import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, goldButtonClass, panelClass } from "@/shared/ui/styles";
import { audienceLabels, canManageEvents, formatLodges, listEvents } from "@/modules/agenda";

export const metadata: Metadata = {
  title: "Eventos · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const { show } = await searchParams;
  const when = show === "past" ? "past" : "upcoming";
  const events = await listEvents(user, when);

  const tab = (value: "upcoming" | "past", text: string) => (
    <Link
      href={value === "upcoming" ? "/dashboard/events" : "/dashboard/events?show=past"}
      aria-current={when === value ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 text-sm transition ${
        when === value ? "bg-accent text-white" : "text-muted hover:text-accent"
      }`}
    >
      {text}
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Agenda</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Eventos</h1>
        </div>
        <Link href="/dashboard/events/new" className={goldButtonClass}>
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Crear evento
        </Link>
      </div>

      <div className="flex gap-2">
        {tab("upcoming", "Próximos")}
        {tab("past", "Anteriores")}
      </div>

      {events.length === 0 ? (
        <p className={`${panelClass} p-8 text-center text-sm text-muted`}>
          {when === "upcoming" ? "No hay eventos próximos. Crea el primero." : "No hay eventos anteriores."}
        </p>
      ) : (
        <ul className={panelClass}>
          {events.map((event) => {
            const day = event.eventDate.getUTCDate();
            const month = event.eventDate.toLocaleDateString("es-CL", { month: "short", timeZone: "UTC" }).replace(".", "");
            const audience =
              event.audience === "LODGE" && event.lodges.length > 0
                ? formatLodges(event.lodges)
                : event.audience === "SELECTED"
                  ? event._count.participants === 0
                    ? "Sin participantes asignados"
                    : `${event._count.participants} participante${event._count.participants === 1 ? "" : "s"}`
                  : audienceLabels[event.audience];
            const time = event.startTime
              ? `${event.startTime.toISOString().slice(11, 16)}${event.endTime ? `–${event.endTime.toISOString().slice(11, 16)}` : ""}`
              : null;

            return (
              <li key={event.id} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md bg-gold/20 text-[#6b5320]">
                  <span className="font-serif text-xl font-semibold leading-none">{day}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest">{month}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/dashboard/events/${event.id}`} className="font-serif text-xl font-semibold hover:underline">
                    {event.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {[audience, time, event.location].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
