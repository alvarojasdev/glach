// "Today" for lodges is the calendar day in their time zone, not in UTC: at 9 pm in Chile the UTC
// date is already tomorrow. Configure with APP_TIMEZONE (IANA name); Chile is the default.
const APP_TIMEZONE = process.env.APP_TIMEZONE ?? "America/Santiago";

/** Today's calendar day in the app time zone, as a Date at UTC midnight (the way DATE columns are handled). */
export function today(now = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  return new Date(`${parts}T00:00:00Z`);
}

const MS_PER_DAY = 86_400_000;

/**
 * Next anniversary of a calendar date (birthday, lodge foundation) on or after `from`,
 * and how many whole days away it is. Both dates are UTC-midnight values, like DATE columns.
 */
export function nextAnniversary(date: Date, from: Date = today()) {
  let year = from.getUTCFullYear();
  let next = new Date(Date.UTC(year, date.getUTCMonth(), date.getUTCDate()));
  if (next < from) {
    year += 1;
    next = new Date(Date.UTC(year, date.getUTCMonth(), date.getUTCDate()));
  }
  return {
    date: next,
    days: Math.round((next.getTime() - from.getTime()) / MS_PER_DAY),
    years: year - date.getUTCFullYear(),
  };
}
