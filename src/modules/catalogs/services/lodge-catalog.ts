import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import type { Actor } from "@/shared/auth/types";
import { canManageLodgeCatalog } from "../policy";
import { codeFromName, lodgeCatalogSchema } from "../schemas/catalog";
import type { CatalogResult } from "../types";

type Field = "name" | "sortOrder";
type Deleted = { ok: true } | { ok: false; error: string };

/** The lodge offices to start with when there is no lodge yet to copy them from. */
export const DEFAULT_LODGE_OFFICES = [
  "Venerable Maestro",
  "Primer Vigilante",
  "Segundo Vigilante",
  "Secretario",
  "Tesorero",
  "Maestro de Ceremonias",
  "Primer Diácono",
  "Segundo Diácono",
  "Guarda Interior",
  "Cubridor",
] as const;

const lodgeSuffix = (lodgeId: string) => lodgeId.replace(/-/g, "").slice(0, 8).toUpperCase();
/** The part of a lodge office code shared by every lodge. */
const baseCode = (code: string) => code.replace(/_[0-9A-F]{8}(_[0-9]+)?$/, "");

/** Every lodge has the same offices: gives a new lodge the common list. Called by the lodge-creation service. */
export async function createDefaultLodgeOffices(tx: Prisma.TransactionClient, lodgeId: string) {
  const existing = await tx.office.findMany({
    where: { scope: "LODGE", lodgeId: { not: lodgeId } },
    select: { code: true, name: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  const common = [...new Map(existing.map((office) => [office.name, office])).values()];
  const template = common.length
    ? common.map((office) => ({ base: baseCode(office.code), name: office.name, sortOrder: office.sortOrder }))
    : DEFAULT_LODGE_OFFICES.map((name, index) => ({ base: codeFromName(name), name, sortOrder: index + 1 }));

  const used = new Set<string>();
  const data = template.map(({ base, name, sortOrder }) => {
    let code = `${base}_${lodgeSuffix(lodgeId)}`;
    for (let n = 2; used.has(code); n++) code = `${base}_${lodgeSuffix(lodgeId)}_${n}`;
    used.add(code);
    return { code, name, sortOrder, scope: "LODGE" as const, lodgeId };
  });
  await tx.office.createMany({ data });
}

function assertCanManage(actor: Actor, lodgeId: string) {
  if (!canManageLodgeCatalog(actor, lodgeId)) throw new ForbiddenError();
}

// ---------------------------------------------------------------------------------- offices

export async function listLodgeOffices(actor: Actor, lodgeId: string) {
  assertCanManage(actor, lodgeId);
  const offices = await prisma.office.findMany({
    where: { lodgeId },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { userOffices: true, libraryFiles: true } } },
  });
  return offices.map(({ _count, ...office }) => ({ ...office, inUse: _count.userOffices + _count.libraryFiles > 0 }));
}

// ------------------------------------------------------------------------------------ roles

export async function listLodgeRoles(actor: Actor, lodgeId: string) {
  assertCanManage(actor, lodgeId);
  const roles = await prisma.lodgeRole.findMany({
    where: { lodgeId },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { members: true } } },
  });
  return roles.map(({ _count, ...role }) => ({ ...role, inUse: _count.members > 0 }));
}

export async function getLodgeRole(actor: Actor, lodgeId: string, id: number) {
  assertCanManage(actor, lodgeId);
  const role = await prisma.lodgeRole.findFirst({ where: { id, lodgeId }, include: { _count: { select: { members: true } } } });
  return role ? { ...role, inUse: role._count.members > 0 } : null;
}

export async function saveLodgeRole(
  actor: Actor,
  lodgeId: string,
  id: number | null,
  input: unknown,
): Promise<CatalogResult<Field>> {
  assertCanManage(actor, lodgeId);
  const parsed = lodgeCatalogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<Field>(parsed.error) };
  const data = parsed.data;

  const duplicate = await prisma.lodgeRole.findFirst({
    where: { lodgeId, name: { equals: data.name, mode: "insensitive" }, ...(id !== null && { NOT: { id } }) },
    select: { id: true },
  });
  if (duplicate) return { ok: false, errors: { name: "Ya existe un rol con ese nombre en esta logia." } };

  if (id === null) {
    const created = await prisma.lodgeRole.create({ data: { ...data, lodgeId } });
    await recordAudit({ actorId: actor.id, lodgeId, action: "lodge_role.create", entity: "lodge_role", entityId: String(created.id), after: data });
    return { ok: true };
  }

  const current = await prisma.lodgeRole.findFirst({ where: { id, lodgeId } });
  if (!current) return { ok: false, errors: { form: "El rol no existe." } };
  await prisma.lodgeRole.update({ where: { id }, data });
  await recordAudit({
    actorId: actor.id,
    lodgeId,
    action: "lodge_role.update",
    entity: "lodge_role",
    entityId: String(id),
    before: { name: current.name, sortOrder: current.sortOrder },
    after: data,
  });
  return { ok: true };
}

export async function deleteLodgeRole(actor: Actor, lodgeId: string, id: number): Promise<Deleted> {
  assertCanManage(actor, lodgeId);
  const role = await getLodgeRole(actor, lodgeId, id);
  if (!role) return { ok: false, error: "El rol no existe." };
  if (role.inUse) return { ok: false, error: "No se puede eliminar: hay miembros con este rol." };
  await prisma.lodgeRole.delete({ where: { id } });
  await recordAudit({ actorId: actor.id, lodgeId, action: "lodge_role.delete", entity: "lodge_role", entityId: String(id), before: { name: role.name } });
  return { ok: true };
}
