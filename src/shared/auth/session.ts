import { cookies, headers } from "next/headers";
import { deleteSessionByToken, findActiveUserByToken, type SessionMeta } from "./session-store";

// Cookie adapter for the web app. Everything session-related that touches Next.js lives here.

export const SESSION_COOKIE = "glach_session";

/** Client details recorded with a new session. */
export async function getRequestMeta(): Promise<SessionMeta> {
  const requestHeaders = await headers();
  return {
    ipAddress: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: requestHeaders.get("user-agent"),
  };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Deletes the current session (if any) and clears the cookie. */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) await deleteSessionByToken(token);
  cookieStore.delete(SESSION_COOKIE);
}

/** Returns the signed-in user, or null when there is no valid session. */
export async function getCurrentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return findActiveUserByToken(token);
}
