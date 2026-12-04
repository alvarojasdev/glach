import { z } from "zod";

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

/** Allowed file types. The extension decides the type served back; the browser-reported type is not trusted. */
export const ALLOWED_FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

export const ALLOWED_EXTENSIONS_LABEL = Object.keys(ALLOWED_FILE_TYPES)
  .map((extension) => extension.toUpperCase())
  .join(", ");

// Forms send "" for empty optional fields; JSON clients send null or omit them.
const blankToUndefined = (value: unknown) =>
  value === null || (typeof value === "string" && value.trim() === "") ? undefined : value;

export const uploadLibraryFileSchema = z.object({
  title: z.string().trim().min(2, "Ingresa un título (mínimo 2 caracteres).").max(150, "El título es muy largo."),
  description: z.preprocess(blankToUndefined, z.string().trim().max(1000, "La descripción es muy larga.").optional()),
  roles: z.array(z.string()).default([]),
  offices: z.array(z.string().regex(/^[A-Z0-9_]{2,60}$/)).default([]),
});
