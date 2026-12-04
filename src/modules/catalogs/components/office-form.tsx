"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { saveOfficeAction, type OfficeKind } from "../actions/offices";
import { emptyCatalogFormState } from "../types";

type Initial = { name: string; sortOrder: number };

export function OfficeForm({ id, initial, kind = "GRAND" }: { id: number | null; initial: Initial; kind?: OfficeKind }) {
  const [state, formAction, isPending] = useActionState(saveOfficeAction.bind(null, kind, id), emptyCatalogFormState);
  const { errors, values } = state;
  const has = Object.keys(values).length > 0;

  const err = (name: string) =>
    errors[name] ? (
      <p className="text-xs text-red-600" role="alert">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form action={formAction} className={`${panelClass} flex w-full max-w-xl flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium">
          {kind === "LODGE" ? "Nombre del cargo de logia (se aplica en todas)" : "Nombre del cargo de la Gran Logia"}
        </label>
        <input id="name" name="name" required defaultValue={has ? values.name : initial.name} className={inputClass} />
        {err("name")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sortOrder" className="text-sm font-medium">
            Orden
          </label>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            required
            defaultValue={has ? values.sortOrder : initial.sortOrder}
            className={inputClass}
          />
          <p className="text-xs text-muted">Posición en las listas (menor aparece primero).</p>
          {err("sortOrder")}
        </div>
      </div>

      {err("form")}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : id === null ? "Crear cargo" : "Guardar cambios"}
        </button>
        <Link href="/dashboard/offices" className={secondaryButtonClass}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
