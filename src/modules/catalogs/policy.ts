import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";

// Offices and roles are global catalogs: only global administrators with the catalog permission edit them.
export function canManageCatalogs(actor: Actor): boolean {
  return actor.role.canManageCatalogs && adminScope(actor)?.all === true;
}

/**
 * Each lodge (symbolic or capitular) has its own offices and informational roles.
 * They are edited by global catalog administrators and by the super admin of that same lodge.
 */
export function canManageLodgeCatalog(actor: Actor, lodgeId: string): boolean {
  if (canManageCatalogs(actor)) return true;
  const scope = adminScope(actor);
  return actor.role.canManageLodges && scope !== null && !scope.all && scope.lodgeId === lodgeId;
}
