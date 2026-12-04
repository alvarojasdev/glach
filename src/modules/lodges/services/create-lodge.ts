import { Prisma, type Lodge } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import path from "node:path";
import { removeStoredFile, saveFile } from "@/shared/storage/file-storage";
import { createDefaultLodgeOffices } from "@/modules/catalogs";
import { canCreateLodges } from "../policy";
import { lodgeImageError } from "../schemas/lodge-image";
import { canOpenGrandBody } from "./grand-bodies";
import { CREATABLE_LODGE_TYPES, createLodgeSchema } from "../schemas/lodge";
import type { CreateLodgeField } from "../types";

export type CreateLodgeResult =
  | { ok: true; lodge: Lodge }
  | { ok: false; errors: Partial<Record<CreateLodgeField | "form", string>> };

/**
 * Creates a lodge. Transport-agnostic: the input is untrusted (form or JSON) and is validated here;
 * permissions are enforced here, not in the page or route that calls it.
 */
export type LodgeImageInput = { name: string; size: number; data: Uint8Array };

export async function createLodge(
  actor: Actor,
  input: unknown,
  image: LodgeImageInput | null = null,
): Promise<CreateLodgeResult> {
  if (!canCreateLodges(actor)) throw new ForbiddenError();

  const parsed = createLodgeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors<CreateLodgeField>(parsed.error) };
  }

  const { grandBodyId, name, number, valley, type, status, foundedAt } = parsed.data;

  const grandBody = await prisma.grandBody.findUnique({ where: { id: grandBodyId }, select: { id: true, lodges: { select: { type: true } } } });
  if (!grandBody || !canOpenGrandBody(grandBody.lodges)) return { ok: false, errors: { grandBodyId: "Selecciona una gran logia válida." } };
  if (!CREATABLE_LODGE_TYPES.includes(type)) return { ok: false, errors: { type: "Por ahora solo se pueden crear logias simbólicas." } };

  // The image is optional; when present it must be a small PNG, JPEG or WebP.
  const extension = image ? path.extname(image.name).slice(1).toLowerCase() : "";
  const imageError = image ? lodgeImageError(extension, image.size, image.data) : null;
  if (imageError) return { ok: false, errors: { image: imageError } };

  const imageKey = image ? await saveFile(image.data, extension) : null;

  try {
    const lodge = await prisma.$transaction(async (tx) => {
      const created = await tx.lodge.create({ data: {
          name,
          number,
          valley,
          type,
          status,
          foundedAt,
          imageKey,
          grandBody: { connect: { id: grandBodyId } },
        },
      });
      await createDefaultLodgeOffices(tx, created.id); // each lodge owns its offices from the start
      return created;
    });

    await recordAudit({
      actorId: actor.id,
      lodgeId: lodge.id,
      action: "lodge.create",
      entity: "lodge",
      entityId: lodge.id,
      after: { name, number: number ?? null, valley: valley ?? null, type, status, hasImage: Boolean(imageKey) },
    });

    return { ok: true, lodge };
  } catch (error) {
    // Do not leave an orphan file behind when the database write fails.
    if (imageKey) await removeStoredFile(imageKey);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, errors: { form: "Ya existe una logia con este número y valle." } };
    }
    throw error;
  }
}
