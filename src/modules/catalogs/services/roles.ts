import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { recordAudit } from "@/shared/audit/record-audit";
import { ForbiddenError } from "@/shared/errors";
import { fieldErrors } from "@/shared/validation";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import type { Actor } from "@/shared/auth/types";
import { canManageCatalogs } from "../policy";
import { PERMISSIONS, codeFromName, roleSchema } from "../schemas/catalog";
import type { CatalogResult } from "../types";

type RoleField = "name" | "scope" | "sortOrder";

const visible = { code: { not: SUPER_ADMIN_ROLE_CODE } };

export async function listRoles(actor: Actor) {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const roles = await prisma.role.findMany({
    where: visible,
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { users: true, libraryFiles: true } } },
  });
  return roles.map(({ _count, ...role }) => ({ ...role, userCount: _count.users, inUse: _count.users + _count.libraryFiles > 0 }));
}

export async function getRole(actor: Actor, id: number) {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const role = await prisma.role.findFirst({
    where: { id, ...visible },
    include: { _count: { select: { users: true, libraryFiles: true } } },
  });
  if (!role) return null;
  return { ...role, userCount: role._count.users, inUse: role._count.users + role._count.libraryFiles > 0 };
}

/** Roles for selectors (user form, filters, library access). Never includes the hidden SUPER_ADMIN. */
export async function listRoleOptions(actor: Actor) {
  if (!actor.role.canManageUsers && !actor.role.canManageLibrary && !actor.role.canManageCatalogs) {
    throw new ForbiddenError();
  }
  return prisma.role.findMany({ where: visible, orderBy: { sortOrder: "asc" } });
}

/**
 * Creates (id null) or updates a role. Input is untrusted. Permissions are not edited from the screens: a new
 * role has none and an existing one keeps its own.
 */
export async function saveRole(actor: Actor, id: number | null, input: unknown): Promise<CatalogResult<RoleField>> {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();

  const parsed = roleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors<RoleField>(parsed.error) };
  const data = parsed.data;

  if (id === null) {
    const base = codeFromName(data.name);
    let code = base;
    for (let n = 2; await prisma.role.findUnique({ where: { code }, select: { id: true } }); n++) {
      code = `${base.slice(0, 45)}_${n}`;
    }
    const created = await prisma.role.create({ data: { ...data, code } });
    await recordAudit({ actorId: actor.id, action: "role.create", entity: "role", entityId: String(created.id), after: { ...data, code } });
    return { ok: true };
  }

  const current = await prisma.role.findFirst({ where: { id, ...visible } });
  if (!current) return { ok: false, errors: { form: "El rol no existe." } };

  if (current.scope !== data.scope) {
    if (current.isSystem) return { ok: false, errors: { scope: "El alcance de un rol base no se puede cambiar." } };
    const users = await prisma.user.count({ where: { roleId: id } });
    if (users > 0) {
      return { ok: false, errors: { scope: "No puedes cambiar el alcance: hay usuarios con este rol." } };
    }
  }

  // Library and catalog permissions only make sense with global reach.
  const changes = { ...data, ...(data.scope === "LODGE" && { canManageLibrary: false, canManageCatalogs: false }) };
  await prisma.role.update({ where: { id }, data: changes });
  const flags = (role: Record<string, unknown>) => Object.fromEntries(PERMISSIONS.map((p) => [p.key, role[p.key]]));
  await recordAudit({
    actorId: actor.id,
    action: "role.update",
    entity: "role",
    entityId: String(id),
    before: { name: current.name, scope: current.scope, sortOrder: current.sortOrder, ...flags(current) },
    after: changes,
  });
  return { ok: true };
}

export async function deleteRole(actor: Actor, id: number): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!canManageCatalogs(actor)) throw new ForbiddenError();
  const role = await getRole(actor, id);
  if (!role) return { ok: false, error: "El rol no existe." };
  if (role.isSystem) return { ok: false, error: "Los roles base no se pueden eliminar." };
  if (role.inUse) return { ok: false, error: "No se puede eliminar: el rol está en uso (usuarios o biblioteca)." };
  try {
    await prisma.role.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return { ok: false, error: "No se puede eliminar: el rol está en uso." };
    }
    throw error;
  }
  await recordAudit({ actorId: actor.id, action: "role.delete", entity: "role", entityId: String(id), before: { code: role.code, name: role.name } });
  return { ok: true };
}
