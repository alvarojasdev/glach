import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, panelClass, secondaryButtonClass } from "@/shared/ui/styles";
import { audienceLabels, canManageEvents, formatLodges, getEvent } from "@/modules/agenda";
import { degreeLabels } from "@/modules/users";

export const metadata: Metadata = {
  title: "Evento · GLACH",
};

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const { id } = await params;
  const event = await getEvent(user, id);
  if (!event) notFound();

  const time = event.startTime
    ? `${event.startTime.toISOString().slice(11, 16)}${event.endTime ? ` a ${event.endTime.toISOString().slice(11, 16)}` : ""}`
    : "Todo el día";

  const details: [string, string][] = [
    ["Fecha", event.eventDate.toLocaleDateString("es-CL", { dateStyle: "full", timeZone: "UTC" })],
    ["Horario", time],
    ["Lugar", event.location ?? "—"],
    ["Dirigido a", event.audience === "LODGE" && event.lodges.length > 0
        ? `Todos los miembros de ${formatLodges(event.lodges, true)}`
        : audienceLabels[event.audience]],
  ];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Evento</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{event.title}</h1>
        </div>
        <Link href="/dashboard/events" className={secondaryButtonClass}>
          Volver
        </Link>
      </div>

      <section className={`${panelClass} p-6`}>
        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map(([term, value]) => (
            <div key={term}>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{term}</dt>
              <dd className="mt-1 text-sm">{value}</dd>
            </div>
          ))}
        </dl>
        {event.description && <p className="mt-5 whitespace-pre-wrap border-t border-border pt-5 text-sm">{event.description}</p>}
      </section>

      {event.audience === "SELECTED" && (
        <section className={panelClass}>
          <h2 className="border-b border-border px-5 py-4 font-serif text-xl font-semibold">Participantes</h2>
          {event.participants.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Este evento no tiene participantes asignados.</p>
          ) : (
            <ul>
              {event.participants.map(({ user: member }) => (
                <li key={member.id} className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-0">
                  <Link href={`/dashboard/users/${member.id}`} className="font-serif text-lg font-semibold hover:underline">
                    {member.lastName}, {member.firstName}
                  </Link>
                  <span className="text-sm text-muted">
                    {degreeLabels[member.degree]}
                    {member.lodge ? ` · ${member.lodge.name}${member.lodge.number ? ` N° ${member.lodge.number}` : ""}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
