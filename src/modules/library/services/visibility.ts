import type { Prisma } from "@prisma/client";
import { BROTHER_ROLE_CODE } from "@/shared/auth/roles";
import type { Actor } from "@/shared/auth/types";
import { canManageLibrary } from "../policy";

/**
 * The files the actor may see. Library managers see all of them. Everyone else sees the files shared with
 * the brother role (every member is a brother, whatever their role), with their own role, or with an office
 * they currently hold.
 */
export function visibleFiles(actor: Actor): Prisma.LibraryFileWhereInput {
  if (canManageLibrary(actor)) return {};
  return {
    OR: [
      { roles: { some: { role: { code: BROTHER_ROLE_CODE } } } },
      { roles: { some: { roleId: actor.role.id } } },
      { offices: { some: { office: { userOffices: { some: { userId: actor.id, endDate: null } } } } } },
    ],
  };
}
