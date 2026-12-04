import path from "node:path";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { readStoredFile } from "@/shared/storage/file-storage";
import { LODGE_IMAGE_TYPES } from "../schemas/lodge-image";

/** Bytes and type of a lodge's image, or null when the lodge has none. Any signed-in user may see lodge images. */
export async function getLodgeImage(id: unknown) {
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return null;

  const lodge = await prisma.lodge.findUnique({ where: { id: parsedId.data }, select: { imageKey: true } });
  if (!lodge?.imageKey) return null;

  const mimeType = LODGE_IMAGE_TYPES[path.extname(lodge.imageKey).slice(1)];
  if (!mimeType) return null;

  return { mimeType, data: await readStoredFile(lodge.imageKey) };
}
