import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { readStoredFile } from "@/shared/storage/file-storage";
import type { Actor } from "@/shared/auth/types";
import { visibleFiles } from "./visibility";

/**
 * Returns a file's metadata and bytes if the actor may see it (see visibleFiles), otherwise null: the same
 * answer for "missing" and "not allowed", so ids cannot be probed.
 */
export async function getLibraryFileForDownload(actor: Actor, id: unknown) {
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return null;

  const file = await prisma.libraryFile.findFirst({
    where: { id: parsedId.data, ...visibleFiles(actor) },
    select: { originalName: true, mimeType: true, storageKey: true },
  });
  if (!file) return null;

  return { originalName: file.originalName, mimeType: file.mimeType, data: await readStoredFile(file.storageKey) };
}
