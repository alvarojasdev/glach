"use client";

import type { ReactNode } from "react";

/** A selectable card with its own checkbox mark. `partial`: marked in some, not all, of what it stands for. */
export function OptionTile({
  label,
  hint,
  checked,
  partial = false,
  name,
  value,
  onToggle,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  partial?: boolean;
  /** Only for tiles submitted by their own checkbox. */
  name?: string;
  value?: string;
  onToggle: () => void;
}) {
  const active = checked || partial;
  return (
    <label
      className={`relative flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition has-focus-visible:ring-2 has-focus-visible:ring-accent/40 ${
        active ? "border-accent/60 bg-accent/5 shadow-sm" : "border-border bg-surface hover:border-accent/40 hover:bg-black/[0.02]"
      }`}
    >
      <input
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        ref={(input) => {
          if (input) input.indeterminate = partial;
        }}
        onChange={onToggle}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition ${
          active ? "border-accent bg-accent text-white" : "border-muted/40 bg-surface"
        }`}
      >
        {active && (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
            <path d={partial ? "M4 8h8" : "m3.5 8.5 3 3 6-7"} />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block leading-snug ${active ? "font-medium text-accent" : ""}`}>{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

const quietButton = "rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-accent/10 hover:text-accent";

/** Title row of a group of tiles: name, how many are marked, and the "all / none" shortcuts. */
export function GroupHeader({
  title,
  step,
  count,
  onAll,
  onNone,
  children,
}: {
  title: string;
  /** Number shown in a circle, for the groups that are filled in order. */
  step?: number;
  count: number;
  onAll?: () => void;
  onNone?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="flex items-center gap-2.5">
        {step && (
          <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
            {step}
          </span>
        )}
        <h3 className="font-serif text-lg font-semibold">{title}</h3>
        {count > 0 && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-[#6b5320]">{count}</span>}
        {children}
      </div>
      {onAll && onNone && (
        <span className="flex gap-1">
          <button type="button" className={quietButton} onClick={onAll}>
            Todos
          </button>
          <button type="button" className={quietButton} onClick={onNone}>
            Ninguno
          </button>
        </span>
      )}
    </div>
  );
}
