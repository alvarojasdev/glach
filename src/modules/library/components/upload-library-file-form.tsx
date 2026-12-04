"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { uploadLibraryFileAction } from "../actions/upload-library-file";
import { AudienceFields, useAudience, type AudienceOptions } from "./audience-fields";
import { ALLOWED_EXTENSIONS_LABEL, MAX_FILE_SIZE } from "../schemas/library-file";
import { emptyUploadLibraryFileState, type UploadLibraryFileField } from "../types";

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function UploadLibraryFileForm({ roles, offices }: AudienceOptions) {
  const [state, formAction, isPending] = useActionState(uploadLibraryFileAction, emptyUploadLibraryFileState);
  const { errors, values } = state;

  const [file, setFile] = useState<File | null>(null);
  const audience = useAudience(values);

  function error(name: UploadLibraryFileField) {
    return errors[name] ? (
      <p id={`${name}-error`} className="text-xs text-danger">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <form action={formAction} className="flex w-full max-w-4xl flex-col gap-6">
      <section className={`${panelClass} flex flex-col gap-5 p-6`}>
        <div className="border-b border-border pb-4">
          <h2 className="font-serif text-2xl font-semibold text-accent">Archivo</h2>
          <p className="mt-1 text-sm text-muted">Selecciona el documento y descríbelo.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Documento *</span>
          <label
            htmlFor="file"
            className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-border bg-background px-6 py-8 text-center transition hover:border-gold focus-within:border-gold focus-within:ring-1 focus-within:ring-gold"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8 text-gold" aria-hidden="true">
              <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
            {file ? (
              <>
                <span className="font-serif text-lg font-semibold">{file.name}</span>
                <span className="text-xs text-muted">{formatSize(file.size)} · Haz clic para cambiarlo</span>
              </>
            ) : (
              <>
                <span className="font-serif text-lg font-semibold">Haz clic para seleccionar un archivo</span>
                <span className="text-xs text-muted">
                  {ALLOWED_EXTENSIONS_LABEL}. Máximo {MAX_FILE_SIZE / 1024 / 1024} MB.
                </span>
              </>
            )}
            <input
              id="file"
              name="file"
              type="file"
              required
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              aria-invalid={Boolean(errors.file)}
              aria-describedby={errors.file ? "file-error" : undefined}
              className="sr-only"
            />
          </label>
          {error("file")}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className="text-sm font-medium">
            Título *
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            defaultValue={values.title}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={inputClass}
          />
          {error("title")}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="text-sm font-medium">
            Descripción <span className="font-normal text-muted">(opcional)</span>
          </label>
          <textarea id="description" name="description" rows={3} defaultValue={values.description} className={inputClass} />
          {error("description")}
        </div>
      </section>

      <AudienceFields roles={roles} offices={offices} audience={audience} errors={errors} />

      {errors.form && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
          {errors.form}
        </p>
      )}

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Subiendo..." : "Subir archivo"}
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
