-- Lodge emblem/photo: the bytes live in file storage under image_key.
ALTER TABLE "lodges" ADD COLUMN "image_key" TEXT;
