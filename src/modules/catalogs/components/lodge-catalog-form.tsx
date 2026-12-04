"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { saveLodgeCatalogAction, type LodgeCatalogKind } from "../actions/lodge-catalog";
import { emptyCatalogFormState } from "../types";

const copy = {
  role: { label: "Nombre del rol", create: "Crear rol" },
} as const;

/** Create or edit one informational role of a lodge. */
export function LodgeCatalogForm({
  kind,
  lodgeId,
  id,
  initial,
}: {
  kind: LodgeCatalogKind;
  lodgeId: string;
  id: number | null;
  initial: { name: string; sortOrder: number };
}) {
  const [state, formAction, isPending] = useActionState(saveLodgeCatalogAction.bind(null, kind, lodgeId, id), emptyCatalogFormState);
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
          {copy[kind].label}
        </label>
        <input id="name" name="name" required defaultValue={has ? values.name : initial.name} className={inputClass} />
        {err("name")}
      </div>

      <div className="flex flex-col gap-1.5 sm:w-1/2">
        <label htmlFor="sortOrder" className="text-sm font-medium">
          Orden
        </label>
        <input id="sortOrder" name="sortOrder" type="number" min={0} required defaultValue={has ? values.sortOrder : initial.sortOrder} className={inputClass} />
        <p className="text-xs text-muted">Posición en las listas (menor aparece primero).</p>
        {err("sortOrder")}
      </div>

      {err("form")}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : id === null ? copy[kind].create : "Guardar cambios"}
        </button>
        <Link href={`/dashboard/lodges/${lodgeId}/catalog`} className={secondaryButtonClass}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
