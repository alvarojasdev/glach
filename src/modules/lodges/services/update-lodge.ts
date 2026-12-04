import path from "node:path";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { removeStoredFile, saveFile } from "@/shared/storage/file-storage";
import type { Actor } from "@/shared/auth/types";
import { canEditLodge, canEditLodgeRegistration } from "../policy";
import { createLodgeSchema } from "../schemas/lodge";
import { lodgeImageError } from "../schemas/lodge-image";
import type { CreateLodgeField, CreateLodgeTextField } from "../types";
import type { LodgeImageInput } from "./create-lodge";
import { canOpenGrandBody } from "./grand-bodies";

// The type of a lodge is fixed when it is created.
const updateLodgeSchema = createLodgeSchema.omit({ type: true });

type Result = { ok: true } | { ok: false; errors: Partial<Record<CreateLodgeField | "form", string>> };

async function findEditable(actor: Actor, id: unknown) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success || !canEditLodge(actor, parsed.data)) return null;
  return prisma.lodge.findUnique({ where: { id: parsed.data } });
}

/** The current data of a lodge as the edit form takes it, or null when the actor cannot edit it. */
export async function getLodgeForEdit(actor: Actor, id: unknown) {
  const lodge = await findEditable(actor, id);
  if (!lodge) return null;
  const values: Record<CreateLodgeTextField, string> = {
    grandBodyId: lodge.grandBodyId,
    name: lodge.name,
    number: lodge.number ? String(lodge.number) : "",
    valley: lodge.valley ?? "",
    type: lodge.type,
    status: lodge.status,
    foundedAt: lodge.foundedAt ? lodge.foundedAt.toISOString().slice(0, 10) : "",
  };
  return { id: lodge.id, name: lodge.name, hasImage: Boolean(lodge.imageKey), values };
}

/** Updates a lodge's profile. Input is untrusted; what each administrator may change is enforced here. */
export async function updateLodge(
  actor: Actor,
  id: unknown,
  input: Record<string, unknown>,
  image: LodgeImageInput | null = null,
  removeImage = false,
): Promise<Result> {
  const current = await findEditable(actor, id);
  if (!current) throw new ForbiddenError();

  // A lodge administrator cannot change the registration data: whatever they send for it is ignored.
  const locked = canEditLodgeRegistration(actor)
    ? {}
    : { grandBodyId: current.grandBodyId, number: current.number, status: current.status };
  const parsed = updateLodgeSchema.safeParse({ ...input, ...locked });
  if (!parsed.success) return { ok: false, errors: fieldErrors<CreateLodgeField>(parsed.error) };
  const { grandBodyId, name, number, valley, status, foundedAt } = parsed.data;

  if (grandBodyId !== current.grandBodyId) {
    const body = await prisma.grandBody.findUnique({ where: { id: grandBodyId }, select: { lodges: { select: { type: true } } } });
    if (!body || !canOpenGrandBody(body.lodges)) return { ok: false, errors: { grandBodyId: "Selecciona una gran logia válida." } };
  }

  const extension = image ? path.extname(image.name).slice(1).toLowerCase() : "";
  const imageError = image ? lodgeImageError(extension, image.size, image.data) : null;
  if (imageError) return { ok: false, errors: { image: imageError } };

  const newKey = image ? await saveFile(image.data, extension) : null;
  const imageKey = newKey ?? (removeImage ? null : current.imageKey);
  const data = { grandBodyId, name, number: number ?? null, valley: valley ?? null, status, foundedAt: foundedAt ?? null, imageKey };

  try {
    await prisma.lodge.update({ where: { id: current.id }, data });
  } catch (error) {
    // Do not leave an orphan file behind when the database write fails.
    if (newKey) await removeStoredFile(newKey);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, errors: { form: "Ya existe una logia con este número y valle." } };
    }
    throw error;
  }
  if (current.imageKey && current.imageKey !== imageKey) await removeStoredFile(current.imageKey);

  const snapshot = (lodge: typeof data) => ({
    grandBodyId: lodge.grandBodyId,
    name: lodge.name,
    number: lodge.number,
    valley: lodge.valley,
    status: lodge.status,
    foundedAt: lodge.foundedAt?.toISOString().slice(0, 10) ?? null,
    hasImage: Boolean(lodge.imageKey),
  });
  await recordAudit({
    actorId: actor.id,
    lodgeId: current.id,
    action: "lodge.update",
    entity: "lodge",
    entityId: current.id,
    before: snapshot(current),
    after: { ...snapshot(data), imageChanged: current.imageKey !== imageKey },
  });
  return { ok: true };
}
