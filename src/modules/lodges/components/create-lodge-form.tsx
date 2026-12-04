"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { createLodgeAction } from "../actions/create-lodge";
import { updateLodgeAction } from "../actions/update-lodge";
import { CREATABLE_LODGE_TYPES, LODGE_STATUSES, lodgeStatusLabels, lodgeTypeLabels } from "../schemas/lodge";
import { LODGE_IMAGE_ACCEPT, MAX_LODGE_IMAGE_SIZE } from "../schemas/lodge-image";
import { emptyCreateLodgeState, type CreateLodgeField, type CreateLodgeState } from "../types";

/** Registers a lodge, or edits one when `edit` is given. */
export function CreateLodgeForm({
  grandBodies,
  defaultGrandBodyId,
  edit,
}: {
  grandBodies: { id: string; name: string }[];
  defaultGrandBodyId?: string;
  /** `canEditRegistration`: whether the number, grand body and status can be changed. */
  edit?: { lodgeId: string; values: CreateLodgeState["values"]; hasImage: boolean; canEditRegistration: boolean };
}) {
  const showRegistration = !edit || edit.canEditRegistration;
  const [state, formAction, isPending] = useActionState(
    edit ? updateLodgeAction.bind(null, edit.lodgeId) : createLodgeAction,
    edit ? { errors: {}, values: edit.values } : emptyCreateLodgeState,
  );
  const { errors, values } = state;

  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [clientError, setClientError] = useState("");

  // Release the temporary preview URL when it is replaced or the form closes.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function clearImage() {
    if (fileInput.current) fileInput.current.value = "";
    setPreview(null);
    setFileName("");
    setClientError("");
  }

  function onPickImage(file: File | undefined) {
    if (!file) return clearImage();
    if (file.size > MAX_LODGE_IMAGE_SIZE) {
      clearImage();
      setClientError(`La imagen es muy pesada (máximo ${MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB).`);
      return;
    }
    setClientError("");
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  }

  function error(name: CreateLodgeField) {
    return errors[name] ? (
      <p id={`${name}-error`} className="text-xs text-danger">
        {errors[name]}
      </p>
    ) : null;
  }

  const describedBy = (name: CreateLodgeField) => (errors[name] ? `${name}-error` : undefined);
  const imageError = clientError || errors.image;
  const shownImage = preview ?? (edit?.hasImage ? `/api/lodges/${edit.lodgeId}/image` : null);

  return (
    <form action={formAction} className="flex w-full max-w-3xl flex-col gap-6">
      <section className={`${panelClass} p-6`}>
        <div className="mb-5 border-b border-border pb-4">
          <h2 className="font-serif text-2xl font-semibold text-accent">Datos de la logia</h2>
          <p className="mt-1 text-sm text-muted">
            {showRegistration ? "Nombre, tipo y ubicación." : "El número, la gran logia y el estado solo los cambia un administrador general."}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {showRegistration && (
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="grandBodyId" className="text-sm font-medium">
                Gran logia *
              </label>
              <select
                id="grandBodyId"
                name="grandBodyId"
                required
                defaultValue={values.grandBodyId || defaultGrandBodyId || ""}
                aria-invalid={Boolean(errors.grandBodyId)}
                aria-describedby={describedBy("grandBodyId")}
                className={inputClass}
              >
                <option value="" disabled>
                  Selecciona la gran logia
                </option>
                {grandBodies.map((body) => (
                  <option key={body.id} value={body.id}>
                    {body.name}
                  </option>
                ))}
              </select>
              {error("grandBodyId")}
            </div>
          )}

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="name" className="text-sm font-medium">
              Nombre *
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              defaultValue={values.name}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={describedBy("name")}
              className={inputClass}
            />
            {error("name")}
          </div>

          {!edit && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="type" className="text-sm font-medium">
                Tipo de logia *
              </label>
              <select
                id="type"
                name="type"
                defaultValue={values.type}
                aria-invalid={Boolean(errors.type)}
                aria-describedby={describedBy("type")}
                className={inputClass}
              >
                {CREATABLE_LODGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {lodgeTypeLabels[type]}
                  </option>
                ))}
              </select>
              {error("type")}
            </div>
          )}

          {showRegistration && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="status" className="text-sm font-medium">
                Estado *
              </label>
              <select
                id="status"
                name="status"
                defaultValue={values.status}
                aria-invalid={Boolean(errors.status)}
                aria-describedby={describedBy("status")}
                className={inputClass}
              >
                {LODGE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {lodgeStatusLabels[status]}
                  </option>
                ))}
              </select>
              {error("status")}
            </div>
          )}

          {showRegistration && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="number" className="text-sm font-medium">
                Número <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="number"
                name="number"
                type="number"
                min={1}
                defaultValue={values.number}
                aria-invalid={Boolean(errors.number)}
                aria-describedby={describedBy("number")}
                className={inputClass}
              />
              {error("number")}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="valley" className="text-sm font-medium">
              Valle <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id="valley"
              name="valley"
              type="text"
              defaultValue={values.valley}
              aria-invalid={Boolean(errors.valley)}
              aria-describedby={describedBy("valley")}
              className={inputClass}
            />
            {error("valley")}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="foundedAt" className="text-sm font-medium">
              Fecha de fundación <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id="foundedAt"
              name="foundedAt"
              type="date"
              defaultValue={values.foundedAt}
              aria-invalid={Boolean(errors.foundedAt)}
              aria-describedby={describedBy("foundedAt")}
              className={inputClass}
            />
            {error("foundedAt")}
          </div>
        </div>
      </section>

      <section className={`${panelClass} p-6`}>
        <div className="mb-5 border-b border-border pb-4">
          <h2 className="font-serif text-2xl font-semibold text-accent">Imagen de la logia</h2>
          <p className="mt-1 text-sm text-muted">Emblema o fotografía. Es opcional y se puede cambiar más adelante.</p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          {shownImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview or authenticated route
            <img src={shownImage} alt="Vista previa de la imagen" className="h-28 w-28 shrink-0 rounded-full border border-border bg-white object-cover" />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-black/5 text-xs text-muted"
            >
              Sin imagen
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <input
              ref={fileInput}
              id="image"
              name="image"
              type="file"
              accept={LODGE_IMAGE_ACCEPT}
              onChange={(event) => onPickImage(event.target.files?.[0])}
              aria-invalid={Boolean(imageError)}
              aria-describedby={imageError ? "image-error" : "image-hint"}
              className="sr-only"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="image" className={`${secondaryButtonClass} cursor-pointer`}>
                {shownImage ? "Cambiar imagen" : "Elegir imagen"}
              </label>
              {preview && (
                <button type="button" onClick={clearImage} className="text-sm text-muted hover:text-danger hover:underline">
                  Quitar
                </button>
              )}
            </div>
            {fileName && <p className="truncate text-sm">{fileName}</p>}
            {edit?.hasImage && !preview && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="removeImage" /> Quitar la imagen actual
              </label>
            )}
            <p id="image-hint" className="text-xs text-muted">
              PNG, JPG o WebP, hasta {MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB. Se muestra en un círculo, así que conviene una imagen cuadrada.
            </p>
            {imageError && (
              <p id="image-error" role="alert" className="text-xs text-danger">
                {imageError}
              </p>
            )}
          </div>
        </div>
      </section>

      {errors.form && (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {edit ? (isPending ? "Guardando..." : "Guardar cambios") : isPending ? "Creando..." : "Crear logia"}
        </button>
        <Link href={edit ? `/dashboard/lodges/${edit.lodgeId}` : defaultGrandBodyId ? `/dashboard/grand-bodies/${defaultGrandBodyId}` : "/dashboard/grand-bodies"} className={secondaryButtonClass}>
          Cancelar
        </Link>
        <span className="ml-auto text-xs text-muted">* Campos obligatorios</span>
      </div>
    </form>
  );
}
