import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import { canManageCatalogs } from "../policy";
import { codeFromName, officeSchema } from "../schemas/catalog";
import type { CatalogResult } from "../types";

type OfficeField = "name" | "sortOrder";

export async function listOffices(actor: Actor) {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const offices = await prisma.office.findMany({
    where: { scope: "GRAND" }, // lodge offices are maintained by each lodge
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { userOffices: true, libraryFiles: true } } },
  });
  return offices.map(({ _count, ...office }) => ({ ...office, inUse: _count.userOffices + _count.libraryFiles > 0 }));
}

export async function getOffice(actor: Actor, id: number) {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const office = await prisma.office.findFirst({
    where: { id, scope: "GRAND" },
    include: { _count: { select: { userOffices: true, libraryFiles: true } } },
  });
  if (!office) return null;
  return { ...office, inUse: office._count.userOffices + office._count.libraryFiles > 0 };
}

/** Creates (id null) or updates an office. Input is untrusted. */
export async function saveOffice(actor: Actor, id: number | null, input: unknown): Promise<CatalogResult<OfficeField>> {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();

  const parsed = officeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<OfficeField>(parsed.error) };
  const data = parsed.data;

  if (id === null) {
    const base = codeFromName(data.name);
    let code = base;
    for (let n = 2; await prisma.office.findUnique({ where: { code }, select: { id: true } }); n++) {
      code = `${base.slice(0, 45)}_${n}`;
    }
    const created = await prisma.office.create({ data: { ...data, scope: "GRAND", code } });
    await recordAudit({ actorId: actor.id, action: "office.create", entity: "office", entityId: String(created.id), after: { ...data, code } });
    return { ok: true };
  }

  const current = await prisma.office.findFirst({ where: { id, scope: "GRAND" } });
  if (!current) return { ok: false, errors: { form: "El cargo no existe." } };

  await prisma.office.update({ where: { id }, data: { name: data.name, sortOrder: data.sortOrder } });
  await recordAudit({
    actorId: actor.id,
    action: "office.update",
    entity: "office",
    entityId: String(id),
    before: { name: current.name, scope: current.scope, sortOrder: current.sortOrder },
    after: data,
  });
  return { ok: true };
}

export async function deleteOffice(actor: Actor, id: number): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const office = await getOffice(actor, id);
  if (!office) return { ok: false, error: "El cargo no existe." };
  if (office.inUse) return { ok: false, error: "No se puede eliminar: el cargo está en uso (historial o biblioteca)." };
  try {
    await prisma.office.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return { ok: false, error: "No se puede eliminar: el cargo está en uso." };
    }
    throw error;
  }
  await recordAudit({ actorId: actor.id, action: "office.delete", entity: "office", entityId: String(id), before: { code: office.code, name: office.name } });
  return { ok: true };
}
