// Shared Tailwind class strings so every screen keeps the same look.

export const inputClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-1 focus:ring-accent";

export const primaryButtonClass =
  "inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium transition hover:bg-black/5";

/** Gold call-to-action, used for the main "register" actions. */
export const goldButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-md bg-gold px-4 py-2.5 text-sm font-semibold text-[#1a1f2b] shadow-sm transition hover:brightness-105 disabled:opacity-60";

/** Small uppercase label above titles. */
export const eyebrowClass = "text-xs font-semibold uppercase tracking-[0.2em] text-gold";

export const panelClass = "rounded-lg border border-border bg-surface shadow-sm";
