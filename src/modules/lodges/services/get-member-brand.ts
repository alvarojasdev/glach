import { prisma } from "@/shared/db/prisma";
import type { Actor } from "@/shared/auth/types";

export type Brand = { code: string; name: string; shortName: string; logoUrl: string | null };

const select = { id: true, name: true, shortName: true, logoUrl: true, logoKey: true } as const;

type Row = { id: string; name: string; shortName: string; logoUrl: string | null; logoKey: string | null };

// An uploaded emblem (served by an authenticated route) wins over a public asset path.
const toBrand = (row: Row): Brand => ({
  code: row.id,
  name: row.name,
  shortName: row.shortName,
  logoUrl: row.logoKey ? `/api/grand-bodies/${row.id}/logo` : row.logoUrl,
});

/**
 * The grand body whose name and emblem the menu shows for this user: the one of the lodge they administer,
 * otherwise of their symbolic lodge, otherwise of a capitular lodge. GLACH when they have none.
 * Someone who administers a capitular lodge therefore sees the Gran Logia de Marca instead of GLACH.
 */
export async function getMemberBrand(actor: Actor): Promise<Brand> {
  const user = await prisma.user.findUnique({
    where: { id: actor.id },
    select: {
      adminLodge: { select: { grandBody: { select } } },
      lodge: { select: { grandBody: { select } } },
      capitularLodges: { select: { lodge: { select: { grandBody: { select } } } }, take: 1 },
    },
  });

  const found =
    user?.adminLodge?.grandBody ?? user?.lodge?.grandBody ?? user?.capitularLodges[0]?.lodge.grandBody ?? null;
  if (found) return toBrand(found);

  const fallback = await prisma.grandBody.findUnique({ where: { code: "GLACH" }, select });
  return fallback ? toBrand(fallback) : { code: "GLACH", name: "Gran Logia Autónoma de Chile", shortName: "GLACH", logoUrl: "/assets/logo.svg" };
}
