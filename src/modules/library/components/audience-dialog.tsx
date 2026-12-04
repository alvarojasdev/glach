"use client";

import { useEffect, useRef, useState } from "react";
import { secondaryButtonClass } from "@/shared/ui/styles";

/** Button that opens a modal listing who can open a library file (roles and offices). */
export function AudienceDialog({
  title,
  roles,
  offices,
  everyone,
}: {
  title: string;
  roles: string[];
  offices: { name: string; lodge: string | null }[];
  /** Shared with the brother role, so every member sees it. */
  everyone: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  const total = roles.length + offices.length;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${secondaryButtonClass} gap-2 whitespace-nowrap`}>
        Ver quién puede verlo
        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">{total}</span>
      </button>

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click on the backdrop (the dialog element itself) closes it.
          if (event.target === dialog.current) setOpen(false);
        }}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Acceso al documento</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight text-accent">{title}</h2>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-md px-2 py-1 text-xl leading-none text-muted hover:bg-black/5">
            ×
          </button>
        </div>

        <div className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto px-6 py-5">
          {everyone && <p className="rounded-md bg-gold/15 px-3 py-2 text-sm">Lo ven todos los miembros, porque está compartido con Hermano.</p>}
          {total === 0 ? (
            <p className="text-sm text-muted">Este documento no tiene roles ni cargos asignados: solo lo ven los superadministradores.</p>
          ) : (
            <>
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Roles ({roles.length})</h3>
                {roles.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Ninguno.</p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {roles.map((name) => (
                      <li key={name} className="rounded-full bg-accent/10 px-3 py-1 text-sm font-medium text-accent ring-1 ring-inset ring-accent/20">
                        {name}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Cargos ({offices.length})</h3>
                {offices.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Ninguno.</p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {offices.map((office) => (
                      <li key={`${office.name}-${office.lodge}`} className="rounded-full bg-gold/15 px-3 py-1 text-sm font-medium text-[#7a5d1c] ring-1 ring-inset ring-gold/30">
                        {office.name}
                        {office.lodge && <span className="font-normal"> · {office.lodge}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
          <p className="border-t border-border pt-4 text-xs text-muted">Los superadministradores siempre pueden ver todos los documentos.</p>
        </div>

        <div className="flex justify-end border-t border-border px-6 py-4">
          <button type="button" onClick={() => setOpen(false)} className={secondaryButtonClass}>
            Cerrar
          </button>
        </div>
      </dialog>
    </>
  );
}
