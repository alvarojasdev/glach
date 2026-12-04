// Pure calendar helpers. Dates are plain calendar days handled as UTC midnight, so there are no
// time zone shifts: "2026-10-26" is the same day everywhere.

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type MonthRef = { year: number; month: number }; // month 1-12

export function parseMonth(value: unknown): MonthRef | null {
  if (typeof value !== "string") return null;
  const match = MONTH_PATTERN.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
}

export function currentMonth(now = new Date()): MonthRef {
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}

export function formatMonth({ year, month }: MonthRef): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function shiftMonth({ year, month }: MonthRef, delta: number): MonthRef {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Weeks (Monday first) covering the month, including the neighbouring days that fill the first and last week. */
export function buildMonthGrid({ year, month }: MonthRef): { date: Date; inMonth: boolean }[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday = 0
  const start = new Date(Date.UTC(year, month - 1, 1 - offset));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weekCount = Math.ceil((offset + daysInMonth) / 7);

  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + week * 7 + day);
      return { date, inMonth: date.getUTCMonth() === month - 1 };
    }),
  );
}
