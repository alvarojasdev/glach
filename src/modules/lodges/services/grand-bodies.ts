import path from "node:path";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import { readStoredFile, removeStoredFile, saveFile } from "@/shared/storage/file-storage";
import { canCreateLodges } from "../policy";
import { grandBodySchema, type GrandBodyField } from "../schemas/grand-body";
import { OPEN_CAPITULAR_LODGES } from "../schemas/lodge";
import { LODGE_IMAGE_TYPES, MAX_LODGE_IMAGE_SIZE, looksLikeImage } from "../schemas/lodge-image";

export type GrandBodyResult =
  | { ok: true; id: string }
  | { ok: false; errors: Partial<Record<GrandBodyField | "form", string>> };

export type LogoInput = { name: string; size: number; data: Uint8Array };

/** Machine code from a short name: "Gran Logia de Marca" -> "GRAN_LOGIA_DE_MARCA". */
function codeFrom(shortName: string) {
  const code = shortName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return code || "GRAN_LOGIA";
}

/** False for a grand body whose lodges are all capitular, while those are closed. An empty one stays open. */
export function canOpenGrandBody(lodges: readonly { type: string }[]) {
  return OPEN_CAPITULAR_LODGES || lodges.length === 0 || lodges.some((lodge) => lodge.type !== "CAPITULAR");
}

/** Grand bodies are managed by global lodge administrators (the same people who create lodges). */
export function canManageGrandBodies(actor: Actor) {
  return canCreateLodges(actor);
}

export async function listGrandBodies(actor: Actor) {
  if (!canManageGrandBodies(actor)) throw new ForbiddenError();
  const bodies = await prisma.grandBody.findMany({
    orderBy: { code: "asc" },
    include: { lodges: { select: { type: true } } },
  });
  return bodies.map(({ lodges, ...body }) => ({
    ...body,
    canOpen: canOpenGrandBody(lodges),
    lodgeCount: lodges.length,
    symbolicCount: lodges.filter((lodge) => lodge.type === "SYMBOLIC").length,
    capitularCount: lodges.filter((lodge) => lodge.type === "CAPITULAR").length,
  }));
}

export async function getGrandBody(actor: Actor, id: unknown) {
  if (!canManageGrandBodies(actor)) throw new ForbiddenError();
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  return prisma.grandBody.findUnique({
    where: { id: parsed.data },
    include: {
      lodges: {
        orderBy: [{ number: { sort: "asc", nulls: "last" } }, { name: "asc" }],
        include: {
          administrator: { select: { firstName: true, lastName: true } },
          _count: { select: { users: true, capitularMembers: true } },
        },
      },
    },
  });
}

/** Creates (id null) or updates a grand body, with an optional new emblem. Input is untrusted. */
export async function saveGrandBody(
  actor: Actor,
  id: string | null,
  input: unknown,
  logo: LogoInput | null = null,
): Promise<GrandBodyResult> {
  if (!canManageGrandBodies(actor)) throw new ForbiddenError();

  const parsed = grandBodySchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<GrandBodyField>(parsed.error) };
  const { name, shortName } = parsed.data;

  const extension = logo ? path.extname(logo.name).slice(1).toLowerCase() : "";
  if (logo) {
    if (!(extension in LODGE_IMAGE_TYPES) || !looksLikeImage(logo.data)) {
      return { ok: false, errors: { logo: "Sube una imagen PNG, JPG o WebP." } };
    }
    if (logo.size > MAX_LODGE_IMAGE_SIZE) {
      return { ok: false, errors: { logo: `La imagen es muy pesada (máximo ${MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB).` } };
    }
  }

  const current = id ? await prisma.grandBody.findUnique({ where: { id } }) : null;
  if (id && !current) return { ok: false, errors: { form: "La gran logia no existe." } };

  const logoKey = logo ? await saveFile(logo.data, extension) : null;

  try {
    if (!current) {
      const base = codeFrom(shortName);
      let code = base;
      for (let n = 2; await prisma.grandBody.findUnique({ where: { code }, select: { id: true } }); n++) code = `${base}_${n}`;
      const created = await prisma.grandBody.create({ data: { code, name, shortName, logoKey } });
      await recordAudit({ actorId: actor.id, action: "grand_body.create", entity: "grand_body", entityId: created.id, after: { name, shortName, hasLogo: Boolean(logoKey) } });
      return { ok: true, id: created.id };
    }

    await prisma.grandBody.update({ where: { id: current.id }, data: { name, shortName, ...(logoKey && { logoKey }) } });
    // The previous uploaded emblem is no longer referenced.
    if (logoKey && current.logoKey) await removeStoredFile(current.logoKey);
    await recordAudit({
      actorId: actor.id,
      action: "grand_body.update",
      entity: "grand_body",
      entityId: current.id,
      before: { name: current.name, shortName: current.shortName },
      after: { name, shortName, logoChanged: Boolean(logoKey) },
    });
    return { ok: true, id: current.id };
  } catch (error) {
    if (logoKey) await removeStoredFile(logoKey);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, errors: { form: "Ya existe una gran logia con ese nombre corto." } };
    }
    throw error;
  }
}

/** Bytes and type of a grand body's uploaded emblem, or null. Any signed-in user sees emblems (they are branding). */
export async function getGrandBodyLogo(id: unknown) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  const body = await prisma.grandBody.findUnique({ where: { id: parsed.data }, select: { logoKey: true } });
  if (!body?.logoKey) return null;
  const mimeType = LODGE_IMAGE_TYPES[path.extname(body.logoKey).slice(1)];
  if (!mimeType) return null;
  return { mimeType, data: await readStoredFile(body.logoKey) };
}
