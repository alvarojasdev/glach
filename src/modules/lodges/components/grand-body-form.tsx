"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { saveGrandBodyAction } from "../actions/grand-body";
import { LODGE_IMAGE_ACCEPT, MAX_LODGE_IMAGE_SIZE } from "../schemas/lodge-image";
import { emptyGrandBodyState } from "../types";

/** Create or edit a grand body (GLACH, Gran Logia de Marca...) with its emblem. */
export function GrandBodyForm({
  id,
  initial,
  currentLogoUrl,
}: {
  id: string | null;
  initial: { name: string; shortName: string };
  currentLogoUrl: string | null;
}) {
  const [state, formAction, isPending] = useActionState(saveGrandBodyAction.bind(null, id), emptyGrandBodyState);
  const { errors, values } = state;
  const has = values.name !== "" || values.shortName !== "";

  const [preview, setPreview] = useState<string | null>(null);
  const [clientError, setClientError] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function onPick(file: File | undefined, input: HTMLInputElement) {
    setClientError("");
    if (!file) return setPreview(null);
    if (file.size > MAX_LODGE_IMAGE_SIZE) {
      input.value = "";
      setPreview(null);
      return setClientError(`La imagen es muy pesada (máximo ${MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB).`);
    }
    setPreview(URL.createObjectURL(file));
  }

  const err = (name: string) =>
    errors[name] ? (
      <p className="text-xs text-danger" role="alert">
        {errors[name]}
      </p>
    ) : null;
  const shown = preview ?? currentLogoUrl;
  const logoError = clientError || errors.logo;

  return (
    <form action={formAction} className={`${panelClass} flex w-full max-w-2xl flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium">
          Nombre de la gran logia *
        </label>
        <input id="name" name="name" required defaultValue={has ? values.name : initial.name} className={inputClass} />
        {err("name")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="shortName" className="text-sm font-medium">
          Nombre corto *
        </label>
        <input id="shortName" name="shortName" required maxLength={30} defaultValue={has ? values.shortName : initial.shortName} className={inputClass} />
        <p className="text-xs text-muted">Se muestra bajo el emblema en el menú (por ejemplo, GLACH).</p>
        {err("shortName")}
      </div>

      <div className="flex flex-wrap items-center gap-5">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- authenticated route or local preview
          <img src={shown} alt="Emblema" className="h-24 w-24 shrink-0 rounded-full border border-border bg-white object-contain" />
        ) : (
          <div aria-hidden="true" className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-black/5 text-xs text-muted">
            Sin emblema
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor="logo" className="text-sm font-medium">
            Emblema <span className="font-normal text-muted">(opcional)</span>
          </label>
          <input
            id="logo"
            name="logo"
            type="file"
            accept={LODGE_IMAGE_ACCEPT}
            onChange={(event) => onPick(event.target.files?.[0], event.target)}
            className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm"
          />
          <p className="text-xs text-muted">PNG, JPG o WebP, máximo {MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB.</p>
          {logoError && <p className="text-xs text-danger" role="alert">{logoError}</p>}
        </div>
      </div>

      {err("form")}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : id === null ? "Crear gran logia" : "Guardar cambios"}
        </button>
        <Link href={id ? `/dashboard/grand-bodies/${id}` : "/dashboard/grand-bodies"} className={secondaryButtonClass}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
