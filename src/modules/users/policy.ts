import type { Actor } from "@/shared/auth/types";
import { SUPER_ADMIN_ROLE_CODE } from "@/shared/auth/roles";
import { adminScope } from "@/shared/auth/scope";
import { isLodgeMasterCode } from "@/shared/offices";

// Single place that decides who may manage users. It reads the role's permission flags.
// Services narrow the result to the actor's scope (all lodges, or only their own).
export function canManageUsers(actor: Actor): boolean {
  return actor.role.canManageUsers && adminScope(actor) !== null;
}

type RoleLike = {
  code: string;
  scope: "GLOBAL" | "LODGE";
  canManageUsers: boolean;
  canManageLodges: boolean;
  canManageAgenda: boolean;
  canManageLibrary: boolean;
  canManageCatalogs: boolean;
};

/**
 * Roles the actor may hand out. The hidden SUPER_ADMIN is never assignable. A lodge administrator only
 * hands out lodge roles that carry no management permission, so they cannot promote anyone to admin.
 */
export function assignableRoles<T extends RoleLike>(actor: Actor, roles: readonly T[]): T[] {
  const scope = adminScope(actor);
  if (!scope) return [];
  const assignable = roles.filter((role) => role.code !== SUPER_ADMIN_ROLE_CODE);
  if (scope.all) return assignable;
  return assignable.filter(
    (role) =>
      role.scope === "LODGE" &&
      !role.canManageUsers &&
      !role.canManageLodges &&
      !role.canManageAgenda &&
      !role.canManageLibrary &&
      !role.canManageCatalogs,
  );
}

/** Apprentices (and the not yet initiated) cannot hold any office. */
export function canHoldOffice(degree: string): boolean {
  return degree !== "APPRENTICE" && degree !== "PROFANE";
}

export type OfficeAccess = "lodge" | "grand" | null;

/**
 * The access holding an office gives: the Venerable Master of a lodge administers it ("lodge"), the Grand Master
 * reaches the whole system ("grand"). Offices are recognised by the code they were created with (names can be edited).
 */
export function officeAccess(office: { code: string; lodgeId: string | null }): OfficeAccess {
  if (office.lodgeId === null) return office.code === "GRAND_MASTER" ? "grand" : null;
  return isLodgeMasterCode(office.code) ? "lodge" : null;
}

/** The only role handed out for now, both when registering and when editing a member. */
export const NEW_MEMBER_ROLE_CODE = "BROTHER";
