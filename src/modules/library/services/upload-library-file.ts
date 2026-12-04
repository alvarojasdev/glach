import path from "node:path";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { removeStoredFile, saveFile } from "@/shared/storage/file-storage";
import type { Actor } from "@/shared/auth/types";
import { canManageLibrary } from "../policy";
import {
  ALLOWED_EXTENSIONS_LABEL,
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE,
  uploadLibraryFileSchema,
} from "../schemas/library-file";
import type { UploadLibraryFileField } from "../types";
import { resolveAudience } from "./resolve-audience";

export type UploadLibraryFileInput = {
  title: unknown;
  description: unknown;
  roles: unknown;
  offices: unknown;
  file: { name: string; size: number; data: Uint8Array } | null;
};

export type UploadLibraryFileResult =
  | { ok: true; fileId: string }
  | { ok: false; errors: Partial<Record<UploadLibraryFileField | "form", string>> };

/** Stores a file and who may see it. Transport-agnostic: the caller passes the bytes, not a request. */
export async function uploadLibraryFile(actor: Actor, input: UploadLibraryFileInput): Promise<UploadLibraryFileResult> {
  if (!canManageLibrary(actor)) throw new ForbiddenError();

  const parsed = uploadLibraryFileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors<UploadLibraryFileField>(parsed.error) };
  }
  const { title, description, offices: officeCodes } = parsed.data;
  const errors: Partial<Record<UploadLibraryFileField | "form", string>> = {};

  const audience = await resolveAudience(parsed.data.roles, officeCodes);
  Object.assign(errors, audience.errors);

  const file = input.file;
  const extension = file ? path.extname(file.name).slice(1).toLowerCase() : "";
  if (!file || file.size === 0) {
    errors.file = "Selecciona un archivo para subir.";
  } else if (!(extension in ALLOWED_FILE_TYPES)) {
    errors.file = `Este tipo de archivo no está permitido. Usa: ${ALLOWED_EXTENSIONS_LABEL}.`;
  } else if (file.size > MAX_FILE_SIZE) {
    errors.file = `El archivo es muy grande (máximo ${MAX_FILE_SIZE / 1024 / 1024} MB).`;
  }

  if (Object.keys(errors).length > 0 || !file) return { ok: false, errors };

  const storageKey = await saveFile(file.data, extension);
  try {
    const created = await prisma.libraryFile.create({
      data: {
        title,
        description,
        originalName: path.basename(file.name).slice(0, 200),
        mimeType: ALLOWED_FILE_TYPES[extension],
        sizeBytes: file.size,
        storageKey,
        uploadedById: actor.id,
        roles: { create: audience.roleRows.map((role) => ({ roleId: role.id })) },
        offices: { create: audience.officeRows.map((office) => ({ officeId: office.id })) },
      },
    });

    await recordAudit({
      actorId: actor.id,
      action: "library_file.upload",
      entity: "library_file",
      entityId: created.id,
      after: { title, originalName: created.originalName, sizeBytes: file.size, roles: audience.roles, offices: audience.offices },
    });

    return { ok: true, fileId: created.id };
  } catch (error) {
    // Do not leave an orphan file behind when the database write fails.
    await removeStoredFile(storageKey);
    throw error;
  }
}
