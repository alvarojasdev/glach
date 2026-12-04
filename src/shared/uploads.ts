export type UploadedFile = { name: string; size: number; data: Uint8Array };

/**
 * Reads a file field from a submitted form. Returns null when no file was chosen. It checks the value's shape
 * instead of using `instanceof File`, because the global `File` does not exist in older Node versions (18).
 */
export async function readUploadedFile(value: FormDataEntryValue | null): Promise<UploadedFile | null> {
  if (!value || typeof value === "string") return null;
  if (typeof value.arrayBuffer !== "function" || value.size === 0) return null;
  return { name: value.name, size: value.size, data: new Uint8Array(await value.arrayBuffer()) };
}
