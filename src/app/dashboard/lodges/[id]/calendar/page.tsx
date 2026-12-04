import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import {
  MonthCalendar,
  canManageEvents,
  currentMonth,
  dateKey,
  formatMonth,
  listMonthEvents,
  parseMonth,
  shiftMonth,
} from "@/modules/agenda";

export const metadata: Metadata = {
  title: "Calendar · GLACH Lodge Management",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LodgeCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const { id } = await params;
  const { month: rawMonth } = await searchParams;
  const now = today();
  const month = parseMonth(Array.isArray(rawMonth) ? rawMonth[0] : rawMonth) ?? currentMonth(now);

  const data = await listMonthEvents(user, id, month);
  if (!data) notFound();

  const { lodge, events } = data;
  const title = new Date(Date.UTC(month.year, month.month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const base = `/dashboard/lodges/${lodge.id}/calendar`;
  const defaultDate = formatMonth(month) === formatMonth(currentMonth(now)) ? dateKey(now) : `${formatMonth(month)}-01`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">Calendar</h1>
          <p className="mt-1 text-sm text-muted">
            {lodge.name}
            {lodge.number ? ` No. ${lodge.number}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/lodges/${lodge.id}`} className={secondaryButtonClass}>
            Back
          </Link>
          <Link href={`${base}/new?date=${defaultDate}`} className={primaryButtonClass}>
            Create event
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={`${base}?month=${formatMonth(shiftMonth(month, -1))}`} aria-label="Previous month" className={secondaryButtonClass}>
            ←
          </Link>
          <Link href={`${base}?month=${formatMonth(shiftMonth(month, 1))}`} aria-label="Next month" className={secondaryButtonClass}>
            →
          </Link>
          <Link href={base} className={secondaryButtonClass}>
            Today
          </Link>
          <h2 className="ml-2 text-lg font-medium">{title}</h2>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-accent/10" /> Event
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-accent" /> Activity
          </span>
        </div>
      </div>

      <MonthCalendar
        month={month}
        events={events}
        today={dateKey(now)}
        createHref={(date) => `${base}/new?date=${date}`}
      />
    </div>
  );
}
