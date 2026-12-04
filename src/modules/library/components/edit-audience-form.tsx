"use client";

import Link from "next/link";
import { useActionState } from "react";
import { primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { updateAudienceAction } from "../actions/update-audience";
import { AudienceFields, useAudience, type AudienceOptions } from "./audience-fields";

export function EditAudienceForm({ fileId, selected, roles, offices }: AudienceOptions & { fileId: string; selected: { roles: string[]; offices: string[] } }) {
  const [state, formAction, isPending] = useActionState(updateAudienceAction.bind(null, fileId), { errors: {}, values: selected });
  const audience = useAudience(state.values);

  return (
    <form action={formAction} className="flex w-full max-w-4xl flex-col gap-6">
      <AudienceFields roles={roles} offices={offices} audience={audience} errors={state.errors} />

      {state.errors.form && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
          {state.errors.form}
        </p>
      )}

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : "Guardar permisos"}
        </button>
        <Link href="/dashboard/library" className={secondaryButtonClass}>
          Cancelar
        </Link>
        <span className="ml-auto text-xs text-muted" aria-live="polite">
          {audience.summary}
        </span>
      </div>
    </form>
  );
}
