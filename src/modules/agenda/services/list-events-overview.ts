import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { memberOfLodge } from "@/shared/db/lodge-members";
import { today } from "@/shared/time";
import { canManageEvents } from "../policy";

/** Events the actor can see: global admins see all; a lodge admin sees their lodge's, general ones, their own, and those naming their members. */
export function visibleTo(actor: Actor): Prisma.LodgeEventWhereInput {
  const scope = adminScope(actor);
  if (!scope || scope.all) return {};
  return {
    OR: [
      { lodges: { some: { lodgeId: scope.lodgeId } } },
      { createdById: actor.id },
      { audience: "EVERYONE" },
      { participants: { some: { user: memberOfLodge(scope.lodgeId) } } },
    ],
  };
}

const eventSelect = {
  id: true,
  title: true,
  description: true,
  audience: true,
  eventDate: true,
  startTime: true,
  endTime: true,
  location: true,
  lodges: { select: { lodge: { select: { name: true, number: true } } }, orderBy: { lodge: { name: "asc" } } },
  _count: { select: { participants: true } },
} satisfies Prisma.LodgeEventSelect;

/** Upcoming (today on, soonest first) or past (latest first) events. */
export async function listEvents(actor: Actor, when: "upcoming" | "past" = "upcoming") {
  if (!canManageEvents(actor)) throw new ForbiddenError();
  const from = today();

  return prisma.lodgeEvent.findMany({
    where: { AND: [visibleTo(actor), { eventDate: when === "upcoming" ? { gte: from } : { lt: from } }] },
    select: eventSelect,
    orderBy:
      when === "upcoming"
        ? [{ eventDate: "asc" }, { startTime: { sort: "asc", nulls: "first" } }]
        : [{ eventDate: "desc" }, { startTime: { sort: "desc", nulls: "last" } }],
    take: 200,
  });
}

/** One event with its participants, or null when it does not exist or is not visible to the actor. */
export async function getEvent(actor: Actor, id: unknown) {
  if (!canManageEvents(actor)) throw new ForbiddenError();
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;

  return prisma.lodgeEvent.findFirst({
    where: { AND: [visibleTo(actor), { id: parsed.data }] },
    select: {
      ...eventSelect,
      participants: {
        select: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              degree: true,
              lodge: { select: { name: true, number: true } },
            },
          },
        },
      },
    },
  });
}
