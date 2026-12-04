import { prisma } from "@/shared/db/prisma";
import type { Actor } from "@/shared/auth/types";

/** The lodges the actor belongs to: their symbolic lodge first, then any capitular ones. No permission needed: it is their own data. */
export async function getMemberLodges(actor: Actor) {
  const user = await prisma.user.findUnique({
    where: { id: actor.id },
    select: {
      lodge: { select: { id: true, name: true, number: true, type: true, imageKey: true } },
      capitularLodges: {
        select: { lodge: { select: { id: true, name: true, number: true, type: true, imageKey: true } } },
        orderBy: { lodge: { name: "asc" } },
      },
    },
  });
  if (!user) return [];
  return [...(user.lodge ? [user.lodge] : []), ...user.capitularLodges.map((row) => row.lodge)];
}
