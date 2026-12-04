import { prisma } from "@/shared/db/prisma";
import type { Actor } from "@/shared/auth/types";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";
import { ForbiddenError } from "@/shared/errors";
import { assignableRoles } from "../policy";
import type { CreateUserField } from "../types";

type Errors = Partial<Record<CreateUserField | "form", string>>;

export type AssignmentInput = {
  role: string;
  lodgeId?: string;
  adminLodgeId?: string;
  capitularLodgeIds: string[];
  lodgeRoleIds: number[];
};

/**
 * The rules shared by creating and editing a user: which role the actor may hand out, which lodges they may
 * put the user in (and of which type), who administers what, and that lodge roles belong to the user's lodges.
 * When editing, `existing` lets an unchanged role pass and the user's own lodge keep its administrator.
 */
export async function resolveAssignment(
  actor: Actor,
  data: AssignmentInput,
  existing?: { userId: string; roleCode: string },
): Promise<{ ok: true; role: NonNullable<Awaited<ReturnType<typeof prisma.role.findUnique>>> } | { ok: false; errors: Errors }> {
  const scope = adminScope(actor);
  if (!scope) throw new ForbiddenError();

  const role = await prisma.role.findUnique({ where: { code: data.role } });
  const unchangedRole = existing?.roleCode === data.role;
  if (!role || (!unchangedRole && !assignableRoles(actor, [role]).length)) {
    return { ok: false, errors: { role: "No puedes asignar este rol." } };
  }
  const isAdminRole =
    role.canManageUsers || role.canManageLodges || role.canManageAgenda || role.canManageLibrary || role.canManageCatalogs;

  if (role.scope === "LODGE" && !data.lodgeId && data.capitularLodgeIds.length === 0) {
    return { ok: false, errors: { lodgeId: "Selecciona una logia simbólica o capitular para este rol." } };
  }
  // A member who holds a global role through an office keeps their lodges while the role stays the same.
  if (role.scope === "GLOBAL" && !unchangedRole && (data.lodgeId || data.capitularLodgeIds.length > 0)) {
    return { ok: false, errors: { lodgeId: "Este rol es global; deja las logias vacías." } };
  }
  if (isAdminRole && role.scope === "LODGE" && !data.adminLodgeId) {
    return { ok: false, errors: { adminLodgeId: "Selecciona la logia que administra." } };
  }
  if (data.adminLodgeId && !(isAdminRole && role.scope === "LODGE")) {
    return { ok: false, errors: { adminLodgeId: "Solo los roles de administrador de logia administran una logia." } };
  }

  // A lodge administrator can only work with the lodge they administer.
  const wanted: { field: CreateUserField; lodgeId: string }[] = [
    ...(data.lodgeId ? [{ field: "lodgeId" as const, lodgeId: data.lodgeId }] : []),
    ...data.capitularLodgeIds.map((lodgeId) => ({ field: "capitularLodgeIds" as const, lodgeId })),
    ...(data.adminLodgeId ? [{ field: "adminLodgeId" as const, lodgeId: data.adminLodgeId }] : []),
  ];
  const denied = wanted.find((item) => !canAccessLodge(scope, item.lodgeId));
  if (denied) return { ok: false, errors: { [denied.field]: "No puedes asignar usuarios a esta logia." } };

  // Every assigned lodge must exist and have the right type.
  const found = await prisma.lodge.findMany({
    where: { id: { in: [...new Set(wanted.map((item) => item.lodgeId))] } },
    select: { id: true, type: true },
  });
  const typeOf = new Map(found.map((lodge) => [lodge.id, lodge.type]));
  const required = { lodgeId: "SYMBOLIC", capitularLodgeIds: "CAPITULAR", adminLodgeId: null } as const;
  for (const item of wanted) {
    const type = typeOf.get(item.lodgeId);
    if (!type) return { ok: false, errors: { [item.field]: "Selecciona una logia válida." } };
    const expected = required[item.field as keyof typeof required];
    if (expected && type !== expected) {
      return {
        ok: false,
        errors: { [item.field]: expected === "SYMBOLIC" ? "Selecciona una logia simbólica." : "Selecciona solo logias capitulares." },
      };
    }
  }

  // Informational lodge roles must belong to one of the user's own lodges.
  if (data.lodgeRoleIds.length > 0) {
    const memberLodges = new Set([...(data.lodgeId ? [data.lodgeId] : []), ...data.capitularLodgeIds]);
    const picked = await prisma.lodgeRole.findMany({ where: { id: { in: data.lodgeRoleIds } }, select: { lodgeId: true } });
    if (picked.length !== data.lodgeRoleIds.length || picked.some((item) => !memberLodges.has(item.lodgeId))) {
      return { ok: false, errors: { lodgeRoleIds: "Selecciona roles de las logias del miembro." } };
    }
  }

  if (data.adminLodgeId) {
    const taken = await prisma.user.findUnique({ where: { adminLodgeId: data.adminLodgeId }, select: { id: true } });
    if (taken && taken.id !== existing?.userId) {
      return { ok: false, errors: { adminLodgeId: "Esta logia ya tiene un administrador." } };
    }
  }

  return { ok: true, role };
}
