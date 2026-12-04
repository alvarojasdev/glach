import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";

// Single place that decides who may use the agenda. It reads the role's permission flags.
// Services check the lodge against the actor's scope.
export function canManageEvents(actor: Actor): boolean {
  return actor.role.canManageAgenda && adminScope(actor) !== null;
}
