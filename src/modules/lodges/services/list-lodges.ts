import { prisma } from "@/shared/db/prisma";
import { ForbiddenError } from "@/shared/errors";
import type { Actor } from "@/shared/auth/types";
import { adminScope } from "@/shared/auth/scope";
import { canManageLodges } from "../policy";

export async function listLodges(actor: Actor) {
  if (!canManageLodges(actor)) throw new ForbiddenError();

  const scope = adminScope(actor);

  return prisma.lodge.findMany({
    where: scope && !scope.all ? { id: scope.lodgeId } : {},
    include: { grandBody: { select: { name: true, shortName: true } } },
    orderBy: [{ grandBody: { code: "asc" } }, { number: { sort: "asc", nulls: "last" } }, { name: "asc" }],
  });
}
