import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/shared/db/prisma";

// Framework-agnostic: no cookies or headers here, so a future API can reuse it with bearer tokens.

export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionMeta = { ipAddress?: string | null; userAgent?: string | null };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Stores a new session (only the token hash) and returns the raw token to hand to the client. */
export async function createSessionRecord(userId: string, meta: SessionMeta = {}) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    },
  });

  return { token, expiresAt };
}

/** Returns the active user for a session token, or null. */
export async function findActiveUserByToken(token: string) {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { role: true } } },
  });

  if (!session || session.expiresAt < new Date() || session.user.status !== "ACTIVE") {
    return null;
  }
  return session.user;
}

export async function deleteSessionByToken(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
