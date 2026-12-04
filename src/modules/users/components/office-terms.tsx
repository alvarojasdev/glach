"use client";

import { useActionState, useState } from "react";
import { inputClass, primaryButtonClass } from "@/shared/ui/styles";
import { assignOfficeAction, endOfficeAction } from "../actions/office-terms";
import type { OfficeAccess } from "../policy";
import { emptyOfficeTermState } from "../types";

type LodgeKind = "SYMBOLIC" | "CAPITULAR" | null; // null = Grand Lodge office

export type TermRow = { id: string; officeName: string; lodgeType: LodgeKind; lodgeName: string | null; startDate: string; endDate: string | null; canEnd: boolean; access: OfficeAccess };
export type OfficeOption = { id: number; name: string; lodgeType: LodgeKind; lodgeName: string | null; access: OfficeAccess };

const accessNotes = {
  lodge: {
    start: "Mientras el período esté vigente, el miembro será administrador de la logia e ingresará por la pantalla de administradores de logia.",
    end: "Perderá el acceso de administrador de la logia.",
  },
  grand: {
    start: "Mientras el período esté vigente, el miembro tendrá acceso de Muy Respetable Gran Maestro a todo el sistema e ingresará por la pantalla de administración general.",
    end: "Perderá el acceso de Muy Respetable Gran Maestro.",
  },
};

const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-CL", { timeZone: "UTC" });

function EndTerm({ term, userId, today }: { term: TermRow; userId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(endOfficeAction.bind(null, term.id, userId), emptyOfficeTermState);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-red-600 hover:underline">
        Terminar período
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <label htmlFor={`end-${term.id}`} className="sr-only">
        Fecha de término
      </label>
      <input id={`end-${term.id}`} name="endDate" type="date" required min={term.startDate} max={today} defaultValue={today} className={`${inputClass} w-44`} />
      <button type="submit" disabled={pending} className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
        {pending ? "Guardando..." : "Confirmar"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:underline">
        Cancelar
      </button>
      {term.access && <p className="w-full text-xs text-muted">{accessNotes[term.access].end}</p>}
      {state.error && (
        <p role="alert" className="w-full text-xs text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}

type Props = { userId: string; terms: TermRow[]; options: OfficeOption[]; today: string; canHold: boolean };

const optionGroups: { type: LodgeKind; label: string }[] = [
  { type: "SYMBOLIC", label: "Logia simbólica" },
  { type: null, label: "Gran Logia" },
];

const badge = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";

function AssignOffice({ userId, options, today }: { userId: string; options: OfficeOption[]; today: string }) {
  const [state, action, pending] = useActionState(assignOfficeAction.bind(null, userId), emptyOfficeTermState);
  const [officeId, setOfficeId] = useState("");
  const access = options.find((option) => String(option.id) === officeId)?.access;

  return (
    <form action={action} className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-black/[0.02] p-4">
      <div className="flex w-full flex-col gap-1.5 sm:w-72">
        <label htmlFor="officeId" className="text-sm font-medium">
          Asignar cargo
        </label>
        <select id="officeId" name="officeId" required value={officeId} onChange={(event) => setOfficeId(event.target.value)} className={inputClass}>
          <option value="" disabled>
            Selecciona un cargo
          </option>
          {optionGroups.map(({ type, label }) => {
            const group = options.filter((option) => option.lodgeType === type);
            return (
              group.length > 0 && (
                <optgroup key={label} label={label}>
                  {group.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                      {option.lodgeName ? ` · ${option.lodgeName}` : " · Gran Logia"}
                    </option>
                  ))}
                </optgroup>
              )
            );
          })}
        </select>
      </div>
      <div className="flex w-full flex-col gap-1.5 sm:w-40">
        <label htmlFor="startDate" className="text-sm font-medium">
          Desde
        </label>
        <input id="startDate" name="startDate" type="date" required max={today} defaultValue={today} className={inputClass} />
      </div>
      <div className="flex w-full flex-col gap-1.5 sm:w-56">
        <label htmlFor="endDate" className="text-sm font-medium">
          Hasta <span className="font-normal text-muted">(vacío si está vigente)</span>
        </label>
        <input id="endDate" name="endDate" type="date" max={today} className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Asignando..." : "Asignar cargo"}
      </button>
      {access && <p className="w-full text-sm text-muted">{accessNotes[access].start}</p>}
      {state.error && (
        <p role="alert" className="w-full text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && <p className="w-full text-sm text-emerald-700">Cargo asignado.</p>}
    </form>
  );
}

/** Office history of a member (symbolic lodge and Grand Lodge), with the form to give them a new office. */
export function OfficeTerms({ userId, terms, options, today, canHold }: Props) {
  // Capitular offices are not shown for now.
  const shownTerms = terms.filter((term) => term.lodgeType !== "CAPITULAR");
  const shownOptions = options.filter((option) => option.lodgeType !== "CAPITULAR");

  return (
    <div className="flex flex-col gap-6">
      {!canHold ? (
        <p className="text-sm text-muted">Un aprendiz no puede tener ningún cargo.</p>
      ) : shownOptions.length === 0 ? (
        <p className="text-sm text-muted">No hay cargos disponibles para asignar.</p>
      ) : (
        <AssignOffice userId={userId} options={shownOptions} today={today} />
      )}

      <section className="flex flex-col gap-3">
        <h3 className="font-serif text-xl font-semibold">Histórico</h3>
        {shownTerms.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted">Sin cargos registrados.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-black/[0.02] text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cargo</th>
                  <th className="px-4 py-3 font-semibold">Desde</th>
                  <th className="px-4 py-3 font-semibold">Hasta</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shownTerms.map((term) => (
                  <tr key={term.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <span className="block font-medium">{term.officeName}</span>
                      <span className="block text-xs text-muted">{term.lodgeName ?? "Gran Logia"}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{fmt(term.startDate)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {term.endDate ? fmt(term.endDate) : <span className={`${badge} bg-emerald-50 text-emerald-800 ring-emerald-200`}>Vigente</span>}
                    </td>
                    <td className="px-4 py-3 text-right">{!term.endDate && term.canEnd && <EndTerm term={term} userId={userId} today={today} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
