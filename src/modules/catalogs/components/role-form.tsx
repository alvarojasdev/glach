"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { saveRoleAction } from "../actions/roles";
import { roleScopeLabels } from "../schemas/catalog";
import { emptyCatalogFormState } from "../types";

type Initial = { name: string; scope: "GLOBAL" | "LODGE"; sortOrder: number };

export function RoleForm({ id, initial, scopeLocked }: { id: number | null; initial: Initial; scopeLocked?: string }) {
  const [state, formAction, isPending] = useActionState(saveRoleAction.bind(null, id), emptyCatalogFormState);
  const { errors, values } = state;
  const has = Object.keys(values).length > 0;

  const err = (name: string) =>
    errors[name] ? (
      <p className="text-xs text-red-600" role="alert">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form action={formAction} className={`${panelClass} flex w-full max-w-2xl flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium">
          Nombre del rol
        </label>
        <input id="name" name="name" required defaultValue={has ? values.name : initial.name} className={inputClass} />
        {err("name")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="scope" className="text-sm font-medium">
            Alcance
          </label>
          <select id="scope" name="scope" defaultValue={has ? values.scope : initial.scope} className={inputClass}>
            {(Object.keys(roleScopeLabels) as (keyof typeof roleScopeLabels)[]).map((scope) => (
              <option key={scope} value={scope}>
                {roleScopeLabels[scope]}
              </option>
            ))}
          </select>
          {scopeLocked && <p className="text-xs text-muted">{scopeLocked}</p>}
          {err("scope")}
        </div>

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
          {err("sortOrder")}
        </div>
      </div>

      {err("form")}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : id === null ? "Crear rol" : "Guardar cambios"}
        </button>
        <Link href="/dashboard/roles" className={secondaryButtonClass}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
