export const MAX_LODGE_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB

/** Allowed image types. The extension decides the type served back; the file's own bytes are also checked. */
export const LODGE_IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export const LODGE_IMAGE_ACCEPT = Object.values(LODGE_IMAGE_TYPES)
  .filter((type, index, all) => all.indexOf(type) === index)
  .join(",");

/** True when the bytes start like a PNG, JPEG or WebP file, whatever the file name says. */
export function looksLikeImage(data: Uint8Array): boolean {
  const startsWith = (bytes: number[], offset = 0) => bytes.every((byte, index) => data[offset + index] === byte);
  const png = startsWith([0x89, 0x50, 0x4e, 0x47]);
  const jpeg = startsWith([0xff, 0xd8, 0xff]);
  const webp = startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8);
  return png || jpeg || webp;
}

/** Error message for an uploaded lodge image, or null when it is acceptable. */
export function lodgeImageError(extension: string, size: number, data: Uint8Array): string | null {
  if (!(extension in LODGE_IMAGE_TYPES) || !looksLikeImage(data)) return "Sube una imagen PNG, JPG o WebP.";
  if (size > MAX_LODGE_IMAGE_SIZE) return `La imagen es muy pesada (máximo ${MAX_LODGE_IMAGE_SIZE / 1024 / 1024} MB).`;
  return null;
}
