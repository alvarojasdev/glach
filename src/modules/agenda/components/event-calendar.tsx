"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MonthRef } from "../lib/month";
import { MonthCalendar, type CalendarEvent } from "./month-calendar";

export type DetailedEvent = CalendarEvent & {
  dateLabel: string;
  timeLabel: string;
  audienceLabel: string;
  participants: { id: string; name: string; degree: string }[];
};

/** Month calendar whose events open in a modal, so the visitor never leaves the month they were looking at. */
export function EventCalendar({
  month,
  events,
  today,
  createHrefBase,
}: {
  month: MonthRef;
  events: DetailedEvent[];
  today: string;
  /** URL prefix of the create form; the day (YYYY-MM-DD) is appended. A function cannot cross from server to client. */
  createHrefBase?: string;
}) {
  const [selected, setSelected] = useState<DetailedEvent | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (selected && !element.open) element.showModal();
    if (!selected && element.open) element.close();
  }, [selected]);

  return (
    <>
      <MonthCalendar month={month} events={events} today={today} colorBy="audience" createHref={createHrefBase ? (date) => `${createHrefBase}${date}` : undefined} onEventClick={setSelected} />

      <dialog
        ref={dialog}
        onClose={() => setSelected(null)}
        // A click on the backdrop lands on the dialog element itself, not on its content.
        onClick={(event) => {
          if (event.target === dialog.current) setSelected(null);
        }}
        aria-labelledby="event-modal-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
      >
        {selected && (
          <div className="flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Evento</p>
                <h2 id="event-modal-title" className="mt-1 font-serif text-2xl font-semibold">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Cerrar"
                className="rounded-md border border-border px-2.5 py-1 text-sm text-muted hover:bg-black/5"
              >
                ✕
              </button>
            </div>

            <dl className="grid gap-4 px-6 py-5 sm:grid-cols-2">
              {(
                [
                  ["Fecha", selected.dateLabel],
                  ["Horario", selected.timeLabel],
                  ["Lugar", selected.location ?? "—"],
                  ["Dirigido a", selected.audienceLabel],
                ] as const
              ).map(([term, value]) => (
                <div key={term}>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{term}</dt>
                  <dd className="mt-1 text-sm">{value}</dd>
                </div>
              ))}
            </dl>

            {selected.description && (
              <p className="whitespace-pre-wrap border-t border-border px-6 py-4 text-sm">{selected.description}</p>
            )}

            {selected.participants.length > 0 && (
              <div className="border-t border-border px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
                  Participantes ({selected.participants.length})
                </p>
                <ul className="mt-2 max-h-40 overflow-y-auto">
                  {selected.participants.map((person) => (
                    <li key={person.id} className="flex items-center justify-between gap-3 py-1 text-sm">
                      <span className="font-serif text-base font-semibold">{person.name}</span>
                      <span className="text-muted">{person.degree}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-black/5"
              >
                Cerrar
              </button>
              {selected.href && (
                <Link href={selected.href} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
                  Ver detalle completo
                </Link>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
