import Link from "next/link";
import { buildMonthGrid, dateKey, type MonthRef } from "../lib/month";
import { eventKindLabels } from "../schemas/event";

export type CalendarEvent = {
  id: string;
  kind: "EVENT" | "ACTIVITY";
  title: string;
  description: string | null;
  eventDate: Date;
  startTime: Date | null;
  location: string | null;
  /** Needed when colouring by audience. */
  audience?: "EVERYONE" | "LODGE" | "SELECTED";
  /** Shown in the tooltip, e.g. the lodges an event is addressed to. */
  subtitle?: string;
  /** Makes the event chip a link. */
  href?: string;
};

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const formatTime = (time: Date) => time.toISOString().slice(11, 16);

const audienceChip: Record<NonNullable<CalendarEvent["audience"]>, string> = {
  EVERYONE: "bg-gold/25 text-[#5c4515]",
  LODGE: "bg-accent/10 text-accent",
  SELECTED: "bg-accent-light/20 text-[#24527a]",
};

function chipClass(event: CalendarEvent, colorBy: "kind" | "audience") {
  if (colorBy === "audience" && event.audience) return audienceChip[event.audience];
  return event.kind === "ACTIVITY" ? "border border-accent text-accent" : "bg-accent/10 text-foreground";
}

/** Visual month grid. A day number links to `createHref(date)` when given; chips link to `event.href`. */
export function MonthCalendar<T extends CalendarEvent>({
  month,
  events,
  today,
  createHref,
  colorBy = "kind",
  onEventClick,
}: {
  month: MonthRef;
  events: T[];
  today: string;
  createHref?: (date: string) => string;
  colorBy?: "kind" | "audience";
  /** When set, chips are buttons that call this instead of navigating. */
  onEventClick?: (event: T) => void;
}) {
  const weeks = buildMonthGrid(month);

  const byDay = new Map<string, T[]>();
  for (const event of events) {
    const key = dateKey(event.eventDate);
    byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <div className="min-w-[44rem]">
        <div className="grid grid-cols-7 border-b border-border text-xs uppercase tracking-widest text-muted">
          {WEEKDAYS.map((day) => (
            <div key={day} className="px-2 py-2.5 text-center font-semibold">
              {day}
            </div>
          ))}
        </div>

        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 border-b border-border last:border-0">
            {week.map(({ date, inMonth }) => {
              const key = dateKey(date);
              const dayEvents = byDay.get(key) ?? [];
              const isToday = key === today;
              const dayClass = `inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs ${
                isToday ? "bg-accent font-medium text-white" : inMonth ? "" : "text-muted"
              }`;

              return (
                <div
                  key={key}
                  className={`min-h-28 border-r border-border p-1.5 last:border-r-0 ${inMonth ? "" : "bg-black/[0.03]"}`}
                >
                  {createHref ? (
                    <Link
                      href={createHref(key)}
                      aria-label={`Agregar un evento el ${key}`}
                      className={`${dayClass} ${isToday ? "hover:bg-accent" : "hover:bg-black/5"}`}
                    >
                      {date.getUTCDate()}
                    </Link>
                  ) : (
                    <span className={dayClass}>{date.getUTCDate()}</span>
                  )}

                  <ul className="mt-1 flex flex-col gap-1">
                    {dayEvents.map((event) => {
                      const content = (
                        <>
                          {event.startTime && <span className="opacity-70">{formatTime(event.startTime)} </span>}
                          {event.title}
                        </>
                      );
                      const className = `block truncate rounded px-1.5 py-0.5 text-xs ${chipClass(event, colorBy)}`;
                      const title = [eventKindLabels[event.kind], event.subtitle, event.location, event.description]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <li key={event.id} title={title}>
                          {onEventClick ? (
                            <button
                              type="button"
                              onClick={() => onEventClick(event)}
                              className={`${className} w-full text-left hover:brightness-95`}
                            >
                              {content}
                            </button>
                          ) : event.href ? (
                            <Link href={event.href} className={`${className} hover:brightness-95`}>
                              {content}
                            </Link>
                          ) : (
                            <span className={className}>{content}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
