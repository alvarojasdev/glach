import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { nextAnniversary } from "@/shared/time";
import { canManageLodges } from "../policy";

/** Lodges whose foundation anniversary falls within the next `withinDays` days, soonest first. */
export async function listUpcomingAnniversaries(actor: Actor, withinDays = 60) {
  if (!canManageLodges(actor)) throw new ForbiddenError();

  const scope = adminScope(actor);
  const lodges = await prisma.lodge.findMany({
    where: { foundedAt: { not: null }, ...(scope && !scope.all && { id: scope.lodgeId }) },
    select: { id: true, name: true, number: true, foundedAt: true },
  });

  return lodges
    .map((lodge) => ({ id: lodge.id, name: lodge.name, number: lodge.number, ...nextAnniversary(lodge.foundedAt!) }))
    .filter((lodge) => lodge.days <= withinDays)
    .sort((a, b) => a.days - b.days);
}
