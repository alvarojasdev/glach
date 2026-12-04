import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// File storage behind a small interface (save / read / remove by key), so the modules that store files
// never know where the bytes live. Two drivers, chosen with STORAGE_DRIVER:
//   - "local" (default): a folder on disk (development, or a server with a persistent volume).
//   - "s3": any S3-compatible bucket (AWS S3, Cloudflare R2, DigitalOcean Spaces, MinIO...).

const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR ?? "./storage");

// Keys are generated here (uuid + optional extension); anything else is rejected, which rules out path traversal.
const KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]{1,8})?$/;

function assertKey(key: string): string {
  if (!KEY_PATTERN.test(key)) throw new Error("Invalid storage key.");
  return key;
}

const isS3Driver = () => process.env.STORAGE_DRIVER === "s3";

// ------------------------------------------------------------------------------------- s3

let client: S3Client | undefined;

function s3() {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new Error("Set S3_BUCKET to use STORAGE_DRIVER=s3.");
  client ??= new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    // Only for S3-compatible providers (R2, Spaces, MinIO); leave empty for AWS S3.
    ...(process.env.S3_ENDPOINT && { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true }),
    // Without explicit keys the SDK uses the server's IAM role / default credential chain.
    ...(process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY && {
        credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY },
      }),
  });
  return { client, bucket, prefix: process.env.S3_PREFIX || "" };
}

// ----------------------------------------------------------------------------------- public

/** Stores the bytes under a new random key and returns it. `extension` is lowercase, without the dot. */
export async function saveFile(data: Uint8Array, extension?: string): Promise<string> {
  const key = extension ? `${randomUUID()}.${extension}` : randomUUID();

  if (isS3Driver()) {
    const { client, bucket, prefix } = s3();
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: `${prefix}${key}`, Body: data }));
    return key;
  }

  await mkdir(STORAGE_DIR, { recursive: true });
  await writeFile(path.join(STORAGE_DIR, assertKey(key)), data, { flag: "wx" });
  return key;
}

export async function readStoredFile(key: string): Promise<Buffer> {
  assertKey(key);

  if (isS3Driver()) {
    const { client, bucket, prefix } = s3();
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: `${prefix}${key}` }));
    if (!object.Body) throw new Error("Stored file is empty or missing.");
    return Buffer.from(await object.Body.transformToByteArray());
  }

  return readFile(path.join(STORAGE_DIR, key));
}

export async function removeStoredFile(key: string): Promise<void> {
  assertKey(key);

  if (isS3Driver()) {
    const { client, bucket, prefix } = s3();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: `${prefix}${key}` }));
    return;
  }

  await rm(path.join(STORAGE_DIR, key), { force: true });
}
