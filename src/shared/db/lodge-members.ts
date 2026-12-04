import type { Prisma } from "@prisma/client";

/** Users who belong to a lodge, whether it is their symbolic lodge or one of their capitular lodges. */
export function memberOfLodge(lodgeId: string): Prisma.UserWhereInput {
  return { OR: [{ lodgeId }, { capitularLodges: { some: { lodgeId } } }] };
}
