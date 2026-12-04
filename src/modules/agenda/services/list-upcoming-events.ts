import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { today } from "@/shared/time";
import { adminScope, canAccessLodge } from "@/shared/auth/scope";
import { canManageEvents } from "../policy";

/** Next events of a lodge from today on (today included), soonest first. */
export async function listUpcomingEvents(actor: Actor, lodgeId: unknown, limit = 5) {
  if (!canManageEvents(actor)) throw new ForbiddenError();

  const id = z.string().uuid().safeParse(lodgeId);
  const scope = adminScope(actor);
  if (!id.success || !scope || !canAccessLodge(scope, id.data)) return [];

  return prisma.lodgeEvent.findMany({
    where: {
      OR: [{ lodges: { some: { lodgeId: id.data } } }, { audience: "EVERYONE" }],
      eventDate: { gte: today() },
    },
    select: {
      id: true,
      kind: true,
      title: true,
      eventDate: true,
      startTime: true,
      endTime: true,
      location: true,
    },
    orderBy: [{ eventDate: "asc" }, { startTime: { sort: "asc", nulls: "first" } }, { title: "asc" }],
    take: Math.min(Math.max(limit, 1), 50),
  });
}
