import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";

// The library is not tied to a lodge, so only global administrators manage it. It reads the role's
// permission flags.
export function canManageLibrary(actor: Actor): boolean {
  return actor.role.canManageLibrary && adminScope(actor)?.all === true;
}
