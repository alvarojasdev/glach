import { prisma } from "@/shared/db/prisma";
import type { Actor } from "@/shared/auth/types";
import { visibleFiles } from "./visibility";

/** The files the signed-in actor may see, newest first. */
export async function listLibraryFiles(actor: Actor) {
  return prisma.libraryFile.findMany({
    where: visibleFiles(actor),
    select: {
      id: true,
      title: true,
      description: true,
      originalName: true,
      sizeBytes: true,
      createdAt: true,
      roles: { select: { role: { select: { code: true, name: true } } } },
      offices: { select: { office: { select: { name: true, lodge: { select: { name: true } } } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}
