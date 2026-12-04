import { prisma } from "@/shared/db/prisma";
import { hashPassword, verifyPassword } from "@/shared/auth/password";
import { loginPortalForRole, type LoginPortal } from "@/shared/auth/roles";
import { createSessionRecord, type SessionMeta } from "@/shared/auth/session-store";

// Used to spend the same time when the email does not exist, so responses do not reveal it.
let dummyHash: Promise<string> | undefined;

/**
 * Checks the credentials and opens a session. Returns null for any failure (unknown email,
 * wrong password, user not active, or the wrong sign-in screen for its role) so callers cannot tell which one it was.
 * The caller decides how to deliver the token (cookie for the web app, JSON for an API).
 */
export async function signIn(email: string, password: string, portal: LoginPortal, meta: SessionMeta = {}) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
    include: { role: { select: { code: true } } },
  });

  if (!user || !user.passwordHash) {
    dummyHash ??= hashPassword("dummy-password");
    await verifyPassword(password, await dummyHash);
    return null;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || user.status !== "ACTIVE") return null;
  // Each account type has its own sign-in screen; using another one fails like a wrong password.
  if (loginPortalForRole(user.role.code) !== portal) return null;

  const { token, expiresAt } = await createSessionRecord(user.id, meta);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  return { user, token, expiresAt };
}
