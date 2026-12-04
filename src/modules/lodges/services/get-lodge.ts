import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { canManageLodges } from "../policy";

/** Returns one lodge's profile, or null when it does not exist. */
export async function getLodge(actor: Actor, id: unknown) {
  if (!canManageLodges(actor)) throw new ForbiddenError();

  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return null;

  // Outside the actor's scope a lodge looks like it does not exist.
  const scope = adminScope(actor);
  if (scope && !scope.all && scope.lodgeId !== parsedId.data) return null;

  return prisma.lodge.findUnique({
    where: { id: parsedId.data },
    select: {
      id: true,
      number: true,
      name: true,
      valley: true,
      type: true,
      imageKey: true,
      status: true,
      foundedAt: true,
      createdAt: true,
      grandBodyId: true,
      grandBody: { select: { name: true } },
      _count: { select: { users: true, capitularMembers: true } },
      administrator: { select: { id: true, firstName: true, lastName: true } },
      // Current office holders (open term) of this lodge.
      userOffices: {
        where: { endDate: null },
        select: {
          id: true,
          office: { select: { name: true } },
          user: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { office: { sortOrder: "asc" } },
      },
    },
  });
}
