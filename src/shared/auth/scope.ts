import type { Actor } from "./types";

/**
 * How much of the system an administrator can reach.
 *  - `all`: every lodge (role scope GLOBAL).
 *  - `lodgeId`: only the lodge the user administers (role scope LODGE).
 * Roles without any management permission have no administrative scope (null). Which actions a role can
 * perform comes from its permission flags (see each module's policy); this only decides the reach.
 */
export type AdminScope = { all: true } | { all: false; lodgeId: string };

export function adminScope(actor: Actor): AdminScope | null {
  const role = actor.role;
  const isAdmin =
    role.canManageUsers ||
    role.canManageLodges ||
    role.canManageAgenda ||
    role.canManageLibrary ||
    role.canManageCatalogs;
  if (!isAdmin) return null;
  if (role.scope === "GLOBAL") return { all: true };
  return actor.adminLodgeId ? { all: false, lodgeId: actor.adminLodgeId } : null;
}

/** True when the scope covers that lodge. */
export function canAccessLodge(scope: AdminScope, lodgeId: string): boolean {
  return scope.all || scope.lodgeId === lodgeId;
}
