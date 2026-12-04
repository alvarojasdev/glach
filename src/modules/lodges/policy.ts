import type { Actor } from "@/shared/auth/types";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";

// Single place that decides who may do what with lodges. It reads the role's permission flags.

/** View lodges: every lodge for global administrators, only their own for a lodge administrator. */
export function canManageLodges(actor: Actor): boolean {
  return actor.role.canManageLodges && adminScope(actor) !== null;
}

/** Edit a lodge's profile: any lodge for global administrators, only their own for a lodge administrator. */
export function canEditLodge(actor: Actor, lodgeId: string): boolean {
  const scope = adminScope(actor);
  return actor.role.canManageLodges && scope !== null && canAccessLodge(scope, lodgeId);
}

/** The number, grand body and status of a lodge are changed by global administrators only. */
export function canEditLodgeRegistration(actor: Actor): boolean {
  return actor.role.canManageLodges && adminScope(actor)?.all === true;
}

/** Creating lodges is for global administrators only. */
export function canCreateLodges(actor: Actor): boolean {
  return actor.role.canManageLodges && adminScope(actor)?.all === true;
}
